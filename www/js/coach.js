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
  brilliant: ['!!', 'Brilliant'], best: ['★', 'Best'], excellent: ['👍', 'Excellent'], good: ['✓', 'Good'],
  book: ['📖', 'Book'], inaccuracy: ['?!', 'Inaccuracy'], mistake: ['?', 'Mistake'], blunder: ['??', 'Blunder']
};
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
export function judge(fen, move, before, after, history = []) {
  const c = new Chess(fen), m = c.move(move), played = uci(m);
  const best = before.lines[0], bestU = best?.pv[0] || before.best;
  const bestScore = score(best);
  const myScore = c.isCheckmate() ? 10000 : c.isDraw() ? 0 : -score(after.lines[0]);
  const loss = played === bestU ? 0 : Math.max(0, winPct(bestScore) - winPct(myScore));
  let cls = played === bestU ? 'best' : loss < 2 ? 'excellent' : loss < 7 ? 'good' : loss < 14 ? 'inaccuracy' : loss < 25 ? 'mistake' : 'blunder';
  const reply = after.lines[0]?.pv[0];
  if (cls === 'best' && reply && V[m.piece] > V[m.captured || 'p'] && m.piece !== 'p' && reply.slice(2, 4) === m.to && myScore > 100) cls = 'brilliant';
  let why = '', tag = '';
  const bad = ['inaccuracy', 'mistake', 'blunder'].includes(cls);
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
    if (cls === 'good') why += ` ${sanLine(fen, [bestU], 1)} was a bit stronger.`;
  }
  const tip = principle(fen, m, history);
  if (tip) { why += ' ' + tip; if (!tag && bad) tag = 'opening'; }
  if (bad && history.length > 60) tag = tag || 'endgame';
  return {cls, loss, why, tag, best: bestU, bestSan: sanLine(fen, [bestU], 1), evalAfter: m.color === 'w' ? myScore : -myScore, san: m.san};
}
export async function judgeLive(fen, move, history, depth = 12) {
  const before = await analyze({fen, depth});
  const c = new Chess(fen); c.move(move);
  const after = c.isGameOver() ? {lines: []} : await analyze({fen: c.fen(), depth});
  return judge(fen, move, before, after, history);
}
