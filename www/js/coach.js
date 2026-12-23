// Turns engine numbers into plain-language coaching.
import {Chess} from '../vendor/chess.js';
import {analyze, score} from './engine.js';

export const V = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 100};
export const NAME = {p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king'};
export const uci = m => m.from + m.to + (m.promotion || '');
export const parse = u => ({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]});
const other = c => c === 'w' ? 'b' : 'w';
export const winPct = cp => 100 / (1 + Math.exp(-0.00368208 * Math.max(-2000, Math.min(2000, cp))));
export const moveAccuracy = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
export function sanLine(fen, pv, n = 4) {
  const c = new Chess(fen), out = [];
  for (const u of pv.slice(0, n)) { try { out.push(c.move(parse(u)).san); } catch { break; } }
  return out.join(' ');
}
/** Pieces of `color` that can be won: attacked and undefended, or attacked by something cheaper. */
export function hanging(chess, color) {
  const res = [];
  for (const p of chess.board().flat()) {
    if (!p || p.color !== color || p.type === 'k') continue;
    const att = chess.attackers(p.square, other(color)); if (!att.length) continue;
    const cheapest = Math.min(...att.map(s => V[chess.get(s).type]));
    const defended = chess.attackers(p.square, color).length > 0;
    if ((!defended && cheapest < 100) || (!defended && att.length) || cheapest < V[p.type]) res.push(p);
  }
  return res.sort((a, b) => V[b.type] - V[a.type]);
}
/** What does this move do? Returns a short phrase. */
export function describe(fen, u) {
  const c = new Chess(fen); let m; try { m = c.move(parse(u)); } catch { return ''; }
  const me = m.color, bits = [];
  if (c.isCheckmate()) return 'delivers checkmate';
  if (m.san.startsWith('O-O')) return 'castles, tucking the king away and activating a rook';
  if (m.promotion) bits.push('promotes to a ' + NAME[m.promotion]);
  const safe = c.attackers(m.to, other(me)).length === 0;
  if (m.captured) bits.push(`${safe ? 'wins' : 'takes'} the ${NAME[m.captured]} on ${m.to}`);
  const hit = c.board().flat().filter(p => p && p.color !== me && c.attackers(p.square, me).includes(m.to)
    && (p.type === 'k' || V[p.type] > V[m.piece] || (p.type !== 'p' && !c.isAttacked(p.square, p.color))));
  if (hit.length >= 2) bits.push('forks the ' + hit.map(p => NAME[p.type]).join(' and the '));
  else if (c.inCheck()) bits.push('gives check');
  else if (hit.length) bits.push('attacks the ' + NAME[hit[0].type]);
  if (!bits.length) {
    const before = new Chess(fen), saved = hanging(before, me).find(p => p.square === m.from);
    const home = me === 'w' ? '1' : '8';
    if (saved) bits.push(`moves your ${NAME[saved.type]} out of danger`);
    else if ('nb'.includes(m.piece) && m.from[1] === home) bits.push('develops a piece toward the centre');
    else if (m.piece === 'p' && /[de][45]/.test(m.to)) bits.push('claims space in the centre');
    else if (m.piece === 'r' && !c.board().flat().some(p => p && p.type === 'p' && p.square[0] === m.to[0])) bits.push('puts the rook on an open file');
    else if (m.piece === 'k') bits.push('improves the king');
    else bits.push('improves your position');
  }
  return bits.join(' and ');
}
export const LABELS = {
  brilliant: ['!!', 'Brilliant'], great: ['!', 'Great'], best: ['★', 'Best'], excellent: ['👍', 'Excellent'], good: ['✓', 'Good'],
  book: ['📖', 'Book'], forced: ['→', 'Forced'], inaccuracy: ['?!', 'Inaccuracy'], mistake: ['?', 'Mistake'], miss: ['✗', 'Miss'], blunder: ['??', 'Blunder']
};
export const BAD = ['inaccuracy', 'mistake', 'miss', 'blunder'];
function principle(fen, m, history) {
  const ply = history.length;
  if (ply > 20) return '';
  if (m.piece === 'q' && ply < 10 && !m.captured) return 'Opening tip: bringing the queen out early lets the opponent develop while chasing it.';
  if (m.piece === 'n' && /^[ah]/.test(m.to) && !m.captured) return 'Opening tip: a knight on the rim controls few squares.';
  if (m.piece === 'k' && !m.san.startsWith('O-O') && /[kq]/.test(fen.split(' ')[2].replace(/[KQ]/g, m.color === 'w' ? 'k' : '')) && m.from[0] === 'e')
    return 'Opening tip: moving the king by hand gives up castling.';
  if ('nbr'.includes(m.piece) && history.some((h, i) => i % 2 === ply % 2 && h.to === m.from) && !m.captured)
    return 'Opening tip: try not to move the same piece twice before the others are developed.';
  return '';
}
/**
 * Judge a move. `before`/`after` are engine results for the positions before and after it.
 * history = verbose moves played before this one.
 */
export function judge(fen, move, before, after, history = [], prevLoss = 0) {
  const c = new Chess(fen), m = c.move(move), played = uci(m);
  const best = before.lines[0], bestU = best?.pv[0] || before.best;
  const bestScore = score(best);
  const myScore = c.isCheckmate() ? 10000 : c.isDraw() ? 0 : -score(after.lines[0]);
  const loss = played === bestU ? 0 : Math.max(0, winPct(bestScore) - winPct(myScore));
  let cls = played === bestU ? 'best' : loss < 2 ? 'excellent' : loss < 7 ? 'good' : loss < 14 ? 'inaccuracy' : loss < 25 ? 'mistake' : 'blunder';
  const reply = after.lines[0]?.pv[0];
  const second = before.lines[1], legal = new Chess(fen).moves().length, last = history.at(-1);
  const sacrifice = m.piece !== 'p' && V[m.piece] > V[m.captured || 'p'] && reply && reply.slice(2, 4) === m.to;
  if (legal === 1) cls = 'forced';
  else if (loss < 2 && sacrifice && myScore >= -50 && bestScore < 700) cls = 'brilliant';
  else if (played === bestU && second && winPct(bestScore) - winPct(score(second)) >= 12 && !(last?.captured && last.to === m.to)) cls = 'great';
  // A "miss" is failing to punish the opponent's error.
  else if (prevLoss >= 14 && loss >= 10 && winPct(myScore) >= 35) cls = 'miss';
  let why = '', tag = '';
  const bad = BAD.includes(cls);
  if (bad) {
    const am = after.lines[0]?.mate;
    if (am > 0) { why = `This allows mate in ${am}: ${sanLine(c.fen(), after.lines[0].pv, am * 2)}.`; tag = 'allowedMate'; }
    else if (best?.mate > 0) { why = `You missed a forced mate in ${best.mate}.`; tag = 'missedMate'; }
    else if (reply) {
      const r = new Chess(c.fen()), rm = r.move(parse(reply));
      const loose = hanging(c, m.color)[0];
      if (rm.captured && (loose?.square === rm.to || V[rm.captured] > V[rm.piece])) {
        why = `It leaves your ${NAME[rm.captured]} on ${rm.to} to be taken (${rm.san}).`; tag = 'hanging';
      } else {
        const d = describe(c.fen(), reply);
        why = `Your opponent can answer ${rm.san}, which ${d}.`;
        tag = /forks/.test(d) ? 'fork' : /wins|takes/.test(d) ? 'hanging' : 'positional';
      }
    }
    const bd = describe(fen, bestU);
    why += ` Better was ${sanLine(fen, [bestU], 1)}, which ${bd}.`;
    if (tag === 'positional' && /wins|forks/.test(bd)) tag = 'missedTactic';
  } else {
    why = `It ${describe(fen, played)}.`;
    if (cls === 'great') why += ' It was the only move that kept your position this good.';
    if (cls === 'brilliant') why += ' You gave up material and still come out well.';
    if (cls === 'forced') why = 'It was your only legal move.';
    if (cls === 'good') why += ` ${sanLine(fen, [bestU], 1)} was a bit stronger.`;
  }
  const tip = principle(fen, m, history);
  if (tip) { why += ' ' + tip; if (!tag && bad) tag = 'opening'; }
  if (bad && history.length > 60) tag = tag || 'endgame';
  return {cls, loss, why, tag, best: bestU, explain: explain(fen, played, before, after, cls),  bestSan: sanLine(fen, [bestU], 1), evalAfter: m.color === 'w' ? myScore : -myScore, san: m.san};
}
export async function judgeLive(fen, move, history, depth = 13, prevLoss = 0) {
  const before = await analyze({fen, depth, multipv: 2});
  const c = new Chess(fen); c.move(move);
  const after = c.isGameOver() ? {lines: []} : await analyze({fen: c.fen(), depth});
  return judge(fen, move, before, after, history, prevLoss);
}

/* ---------- Full explanations ---------- */
const its = s => s.replace(/your position/g, 'the position').replace(/your /g, 'its ');
/** Play out an engine line, describing each move and counting the material that changes hands. */
function walk(fen, pv, mover, plies = 6) {
  const c = new Chess(fen), steps = []; let net = 0, quiet = 0;
  for (const u of pv.slice(0, plies)) {
    const before = c.fen(); let m; try { m = c.move(parse(u)); } catch { break; }
    const mine = m.color === mover;
    let gain = m.captured ? V[m.captured] : 0; if (m.promotion) gain += V[m.promotion] - 1;
    net += mine ? gain : -gain;
    steps.push({who: mine ? 'You' : 'Opponent', san: m.san, text: its(describe(before, u))});
    quiet = gain || c.inCheck() ? 0 : quiet + 1;
    if (quiet >= 2) break;
  }
  // A line that stops in the middle of an exchange would give a misleading count.
  const last = c.history({verbose: true}).at(-1);
  const unsettled = !!last?.captured && c.moves({verbose: true}).some(x => x.to === last.to);
  return {steps, net: unsettled ? null : net};
}
const worth = n => n === null ? '' : n === 0 ? 'Material stays level.' : `${n > 0 ? 'You come out' : 'You end up'} ${Math.abs(n)} point${Math.abs(n) > 1 ? 's' : ''} ${n > 0 ? 'ahead' : 'behind'} in material.`;
/** A thinking method that would have led to the best move. */
export function howToFind(fen, u) {
  const c = new Chess(fen), me = c.turn(), them = other(me);
  const danger = hanging(c, me), loose = hanging(c, them);
  const after = new Chess(fen); let m; try { m = after.move(parse(u)); } catch { return []; }
  const d = describe(fen, u), tips = [];
  if (after.isCheckmate()) tips.push('Look at every check first. For each one ask: can the king move, can the check be blocked, can the checker be taken?');
  else if (after.inCheck()) tips.push('Checks come first. They limit the replies, so they are the easiest moves to calculate to the end.');
  if (m.captured) {
    if (loose.some(p => p.square === m.to)) tips.push(`Scan for loose enemy pieces before anything else. The ${NAME[m.captured]} on ${m.to} could be won.`);
    else tips.push('For every capture, count attackers and defenders on the square, then add up the points traded.');
  }
  if (/forks/.test(d)) tips.push('Hunt for forks: find two enemy targets, then ask which of your pieces could attack both from one square. Kings and undefended pieces make the best targets.');
  if (danger.some(p => p.square === m.from) || danger.length) tips.push(`Ask what their last move attacks. Here your ${NAME[danger[0]?.type || m.piece]} on ${danger[0]?.square || m.from} needed attention.`);
  if (!tips.length) {
    if (m.san.startsWith('O-O')) tips.push('When nothing is forcing, check whether your king is safe. Castle before starting an attack.');
    else if ('nb'.includes(m.piece) && m.from[1] === (me === 'w' ? '1' : '8')) tips.push('In the opening, ask which piece is still asleep on the back rank, and bring it toward the centre.');
    else if (m.piece === 'p') tips.push('Look for pawn moves that gain space or challenge the centre. Remember pawns cannot go back.');
    else tips.push('In quiet positions, find your worst-placed piece and move it to a better square.');
  }
  tips.push('Before you play it, picture the board after your move and look for their checks, captures and threats.');
  return tips;
}
/** Why the played move falls short (or works), what was best, and how to spot it. */
export function explain(fen, played, before, after, cls) {
  const c = new Chess(fen), mover = c.turn();
  const bestU = before.lines[0]?.pv[0] || before.best;
  const isBest = played === bestU, fine = !BAD.includes(cls) && cls !== 'good';
  const sections = [];
  const mine = new Chess(fen), m = mine.move(parse(played));
  const reply = after.lines[0];
  if (!fine) {
    const line = walk(mine.fen(), reply?.pv || [], mover);
    const net = line.net === null ? null : line.net + (m.captured ? V[m.captured] : 0);
    const head = reply?.mate > 0 ? `After ${m.san} your opponent can force checkmate in ${reply.mate}.`
      : !BAD.includes(cls) ? `${m.san} is playable, but there was something a bit stronger. This is the likely reply.`
      : net < 0 ? `${m.san} does not work because it loses material. Watch the reply.`
      : `${m.san} does not lose material straight away, but it lets your chance slip or leaves you worse. This is the likely reply.`;
    sections.push({title: 'Why your move falls short', text: head, steps: line.steps, result: reply?.mate > 0 ? '' : worth(net)});
  } else sections.push({title: 'Why your move works', text: `${m.san} ${its(describe(fen, played))}.`});
  const pv = before.lines[0]?.pv || [bestU], line = walk(fen, pv, mover);
  const san = line.steps[0]?.san || '';
  const mate = before.lines[0]?.mate;
  if (!isBest) {
    sections.push({title: 'What was best', text: `${san} ${its(describe(fen, bestU))}.` + (mate > 0 ? ` It forces mate in ${mate}.` : ''), steps: line.steps, result: worth(line.net)});
    const drop = Math.round(winPct(score(before.lines[0])) - winPct(c.isGameOver() ? 0 : mine.isCheckmate() ? 10000 : mine.isDraw() ? 0 : -score(reply)));
    if (drop >= 3) sections.push({title: 'Why it is better', text: `${san} keeps about ${drop}% more winning chances than ${m.san}.`});
  }
  sections.push({title: isBest ? 'How to keep finding moves like this' : 'How to find it next time', list: howToFind(fen, bestU)});
  return sections;
}
export const explainText = sections => sections.map(s => [s.title + '.', s.text, ...(s.steps || []).map(x => `${x.who} play${x.who === 'You' ? '' : 's'} ${x.san}.`), s.result, ...(s.list || [])].filter(Boolean).join(' ')).join(' ');
