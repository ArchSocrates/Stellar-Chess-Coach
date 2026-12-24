import {Chess} from '../vendor/chess.js';
import {S, save, updateRating, touchStreak} from './store.js';
import {h, btn, go, replace, screens, header, onLeave, modal} from './ui.js';
import {Board, pieceSVG} from './board.js';
import {analyze, score} from './engine.js';
import {BOTS, botMove} from './bots.js';
import {judgeLive, hanging, describe, parse, sanLine, LABELS, BAD, NAME, V} from './coach.js';
import {explainToggle} from './explain.js';
import {guidance} from './guide.js';
import {openingName} from './content.js';
import {sound, moveSound} from './sound.js';
import {speak} from './voice.js';

export const category = tc => tc.days ? 'daily' : !tc.base ? null : (tc.base + 40 * tc.inc) < 180 ? 'bullet' : (tc.base + 40 * tc.inc) < 600 ? 'blitz' : 'rapid';
export const tcLabel = tc => tc.days ? `${tc.days} day${tc.days > 1 ? 's' : ''}` : !tc.base && !tc.inc ? 'No clock'
  : tc.base < 60 ? `${tc.base} sec${tc.inc ? ' + ' + tc.inc : ''}` : tc.inc ? `${tc.base / 60} + ${tc.inc}` : `${tc.base / 60} min`;
const clockText = ms => { if (ms < 0) ms = 0; const s = ms / 1000;
  return s < 20 ? s.toFixed(1) : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; };

export const ratingType = tc => category(tc) || 'rapid'; // games without a clock count as rapid
export function newGame({mode, botId, color = 'random', tc = {base: 0, inc: 0, days: 0}, fen, title}) {
  if (color === 'random') color = Math.random() < .5 ? 'w' : 'b';
  const start = (rated, side = color) => {
    forfeit();
    S.current = {mode, botId, color: side, tc, title, startFen: fen || new Chess().fen(), sans: [],
      times: {w: (tc.base || tc.inc) * 1000, b: (tc.base || tc.inc) * 1000},
      rated, deadline: tc.days ? Date.now() + tc.days * 864e5 : 0, date: Date.now()};
    save(); sound.start(); go('game');
  };
  // A game from a set position (practice, lessons, a typed position) is never rated.
  const choose = () => {
    if (fen) return start(false);
    const cat = ratingType(tc), info = `Your ${cat} rating is ${S.ratings[cat]}. A rated game changes it, and has no hints, undo or coach help.`;
    modal('Rated or unrated?', h('p', {}, info + (mode === 'friend' ? ' Your friend is counted as having the same rating.' : '')),
      mode === 'friend' ? [['Rated, I play White', () => start(true, 'w'), 'green'], ['Rated, I play Black', () => start(true, 'b'), 'green'], ['Unrated', () => start(false)]]
        : [['Rated', () => start(true), 'green'], ['Unrated', () => start(false)]]);
  };
  const old = S.current;
  if (old?.sans.length > 1) modal('Start a new game?', h('p', {}, old.rated ? 'Your unfinished rated game will count as a loss.' : 'Your unfinished game will be discarded.'), [['Start new game', choose, 'green'], ['Resume old game', () => go('game')]]);
  else choose();
}
/** Walking away from a rated game in progress loses it, or ratings would only ever go up. */
function forfeit() {
  const g = S.current;
  if (!g?.rated || g.sans.length < 2) return;
  const cat = ratingType(g.tc), mine = S.ratings[cat];
  updateRating(cat, BOTS.find(b => b.id === g.botId && g.mode !== 'friend')?.rating ?? mine, 0);
  S.games.unshift({id: g.date, date: Date.now(), mode: g.mode, botId: g.botId, color: g.color, tc: g.tc, startFen: g.startFen, sans: g.sans, result: g.color === 'w' ? '0-1' : '1-0', reason: 'abandoned', rated: true, myRating: mine});
  S.current = null; save();
}
function replay(g) {
  const c = new Chess(g.startFen);
  for (const s of g.sans) c.move(s);
  return c;
}
export function captured(chess, color) { // pieces `color` has captured
  const full = {p: 8, n: 2, b: 2, r: 2, q: 1}, left = {p: 0, n: 0, b: 0, r: 0, q: 0};
  for (const p of chess.board().flat()) if (p && p.color !== color && p.type !== 'k') left[p.type]++;
  const lead = chess.board().flat().filter(Boolean).reduce((s, p) => s + (p.type === 'k' ? 0 : V[p.type]) * (p.color === color ? 1 : -1), 0);
  let html = '';
  for (const t of 'pnbrq') for (let i = 0; i < full[t] - left[t]; i++) html += pieceSVG(color === 'w' ? 'b' : 'w', t);
  return html + (lead > 0 ? `<em>+${lead}</em>` : '');
}

screens.game = app => {
  const g = S.current;
  if (!g) { replace('home'); return; }
  const chess = replay(g), friend = g.mode === 'friend', me = g.color;
  const bot = BOTS.find(b => b.id === g.botId);
  const guided = !g.rated && g.mode === 'guided', coach = !g.rated && (g.mode === 'coach' || guided);
  let feedback = null, prevLoss = 0;
  const timed = !!(g.tc.base || g.tc.inc) && !g.tc.days;
  let alive = true, over = false, thinking = false, pending = false, hintStage = 0, hintMove = null, last = null, tick = performance.now(), turnId = 0;
  if (g.sans.length) last = chess.history({verbose: true}).at(-1);
  const persist = () => { if (!over) save(); };
  document.addEventListener('visibilitychange', persist);
  onLeave(() => { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', persist); persist(); });

  const boardEl = h('div'), msg = h('div', {class: 'bubble'}), actions = h('div', {class: 'actions'}), moves = h('div', {class: 'moves'});
  const opening = h('div', {class: 'opening'});
  const bar = color => {
    const isBot = !friend && color !== me;
    const name = friend ? (color === 'w' ? 'White' : 'Black') : isBot ? `${bot.name} (${bot.rating})` : `${S.name} (${S.ratings[ratingType(g.tc)]})`;
    return h('div', {class: 'pbar'}, h('div', {class: 'avatar'}, isBot ? bot.face : friend ? (color === 'w' ? '⚪' : '⚫') : '🧑'),
      h('div', {class: 'who'}, h('b', {}, name), h('span', {class: 'caps'})),
      timed ? h('div', {class: 'clock'}) : g.tc.days && color === me ? h('div', {class: 'clock'}) : null);
  };
  let flipped = friend ? false : me === 'b';
  let view = null; // ply being looked back at, or null for the live position
  const viewText = h('span'), navBtn = (label, name, to) => { const b = btn(label, () => look(to())); b.setAttribute('aria-label', name); return b; };
  const shown = () => view ?? g.sans.length;
  const first = navBtn('⏮', 'First move', () => 0), prev = navBtn('◀', 'Previous move', () => shown() - 1);
  const next = navBtn('▶', 'Next move', () => shown() + 1), live = navBtn('⏭', 'Latest move', () => g.sans.length);
  const history = h('div', {class: 'history'}, h('div', {class: 'viewing'}, viewText), h('div', {class: 'movenav'}, first, prev, next, live));
  let topBar, botBar;
  const stage = h('div', {class: 'stage'});
  function bars() {
    const bottom = flipped ? 'b' : 'w';
    topBar = bar(bottom === 'w' ? 'b' : 'w'); botBar = bar(bottom); topBar.dataset.c = bottom === 'w' ? 'b' : 'w'; botBar.dataset.c = bottom;
    stage.textContent = ''; stage.append(topBar, boardEl, botBar, history);
  }
  bars();
  app.append(header((g.rated ? 'Rated · ' : '') + (g.title || (guided ? 'Guided Game' : coach ? 'Play Coach' : friend ? 'Pass & Play' : tcLabel(g.tc)))),
    h('div', {class: 'game'}, stage, h('div', {class: 'side'}, opening, msg, moves, actions)));
  const board = new Board(boardEl, {orientation: flipped ? 'b' : 'w', onMove: userMove});

  const myTurn = () => friend || chess.turn() === me;
  function say(text, extra = [], aloud = coach) { if (aloud) speak(text); msg.textContent = ''; msg.append(h('div', {class: 'avatar'}, coach ? '🧑‍🏫' : friend ? '🤝' : bot.face), h('div', {class: 'text'}, h('button', {class: 'hear', 'aria-label': 'Read aloud', onclick: () => speak(text, true)}, '🔊'), h('p', {}, text), ...extra)); }
  /** Look back through the game without changing it. */
  function look(ply) {
    const was = shown(), to = Math.max(0, Math.min(g.sans.length, ply));
    view = to === g.sans.length ? null : to;
    if (to === was + 1) { const all = chess.history({verbose: true}); moveSound(all[to - 1], new Chess(all[to - 1].after)); }
    paint();
  }
  function paint(opts = {}) {
    if (view !== null && view >= g.sans.length) view = null;
    const all = chess.history({verbose: true}), at = shown(), m = all[at - 1];
    if (view === null) board.set(chess.fen(), {last, movable: over || pending || !myTurn() ? null : chess.turn(), ...opts});
    else board.set(m ? m.after : g.startFen, {last: m || null, movable: null});
    viewText.textContent = view === null ? '' : `${m ? `${Math.ceil(at / 2)}${m.color === 'w' ? '.' : '…'} ${m.san}${m.captured ? `, takes a ${NAME[m.captured]}` : ''}` : 'Starting position'} · ${at}/${g.sans.length}. Press ⏭ to play on.`;
    history.classList.toggle('past', view !== null);
    first.disabled = prev.disabled = at === 0; next.disabled = live.disabled = view === null;
    for (const b of [topBar, botBar]) {
      const c = b.dataset.c; b.querySelector('.caps').innerHTML = captured(view === null ? chess : new Chess(m ? m.after : g.startFen), c);
      const cl = b.querySelector('.clock');
      if (cl) { cl.classList.toggle('on', chess.turn() === c && !over); cl.textContent = timed ? clockText(g.times[c]) : `${Math.max(0, Math.ceil((g.deadline - Date.now()) / 36e5))}h left`; }
    }
    opening.textContent = g.startFen.startsWith('rnbqkbnr') ? openingName(g.sans) : '';
    moves.textContent = '';
    g.sans.forEach((s, i) => { if (i % 2 === 0) moves.append(h('span', {class: 'num'}, `${i / 2 + 1}.`)); moves.append(h('button', {class: i + 1 === shown() ? 'on' : '', onclick: () => look(i + 1)}, s)); });
    if (view === null) moves.scrollLeft = moves.scrollWidth;
    else moves.querySelector('.on')?.scrollIntoView({block: 'nearest', inline: 'center'});
    buttons();
  }
  function buttons() {
    actions.textContent = '';
    if (over) return;
    actions.append(...[
      btn(g.sans.length < 2 ? '✕ Abort' : '⚑ Resign', resign),
      g.rated ? null : btn('↶ Undo', undo),
      friend || g.rated ? null : btn('💡 Hint', hint),
      friend || g.rated ? null : btn('⚠ Threats', threats),
      btn('⇅ Flip', () => { flipped = !flipped; board.orientation = flipped ? 'b' : 'w'; bars(); paint(); })].filter(Boolean));
  }

  function resign() {
    if (g.sans.length < 2) { S.current = null; save(); over = true; replace('home'); return; }
    modal('Resign this game?', h('p', {}, 'It will count as a loss.'), [['Resign', () => finish(friend ? (chess.turn() === 'w' ? '0-1' : '1-0') : me === 'w' ? '0-1' : '1-0', 'resignation'), 'green'], ['Keep playing']]);
  }
  function undo() {
    if (!g.sans.length || thinking) return;
    view = null; pending = false; turnId++;
    let n = friend ? 1 : chess.turn() === me ? 2 : 1;
    while (n-- && g.sans.length) { g.sans.pop(); chess.undo(); }
    last = chess.history({verbose: true}).at(-1) || null; hintStage = 0; feedback = null; prevLoss = 0; save(); paint(); say('Move taken back. Look for checks, captures and threats.', [], !guided);
    if (!friend && chess.turn() !== me) botTurn(); else guide();
  }
  async function hint() {
    if (!myTurn() || over || thinking || pending) return;
    view = null; paint();
    if (hintStage === 0) {
      say('Let me look…');
      const fen = chess.fen(), r = await analyze({fen, depth: 14});
      if (!alive || chess.fen() !== fen) return;
      hintMove = parse(r.best); hintStage = 1;
      const piece = chess.get(hintMove.from);
      paint({marks: {[hintMove.from]: 'hint'}});
      say(`Look at your ${NAME[piece.type]} on ${hintMove.from}. Tap Hint again to see the move.`, [], true);
    } else {
      paint({arrows: [hintMove]});
      const u = hintMove.from + hintMove.to + (hintMove.promotion || '');
      say(`${sanLine(chess.fen(), [u], 1)}: it ${describe(chess.fen(), u)}.`, [], true);
    }
  }
  function threats() {
    if (over || pending) return;
    view = null;
    const turn = chess.turn(), mine = hanging(chess, turn), theirs = hanging(chess, turn === 'w' ? 'b' : 'w');
    const marks = {};
    mine.forEach(p => marks[p.square] = 'danger'); theirs.forEach(p => marks[p.square] = 'target');
    paint({marks});
    const list = a => a.map(p => `${NAME[p.type]} on ${p.square}`).join(', ');
    say([mine.length ? `In danger: your ${list(mine)}.` : 'None of your pieces are loose.',
      theirs.length ? `You may be able to win: ${list(theirs)}. Check before you take.` : ''].join(' '), [], true);
  }
  function apply(move) {
    const before = chess.fen(), m = chess.move(move);
    if (timed) g.times[m.color] += g.tc.inc * 1000;
    g.sans.push(m.san); last = m; hintStage = 0; moveSound(m, chess, friend || m.color === me);
    if (g.tc.days) g.deadline = Date.now() + g.tc.days * 864e5;
    save(); return {m, before};
  }
  function checkEnd() {
    if (chess.isCheckmate()) finish(chess.turn() === 'w' ? '0-1' : '1-0', 'checkmate');
    else if (chess.isStalemate()) finish('1/2-1/2', 'stalemate');
    else if (chess.isThreefoldRepetition()) finish('1/2-1/2', 'repetition');
    else if (chess.isInsufficientMaterial()) finish('1/2-1/2', 'insufficient material');
    else if (chess.isDraw()) finish('1/2-1/2', 'the 50-move rule');
    return over;
  }
  async function userMove(mv) {
    if (over || !myTurn()) return;
    const history = chess.history({verbose: true});
    const {m, before} = apply(mv); touchStreak();
    paint();
    if (checkEnd()) return;
    if (friend) return;
    if (!coach) return botTurn();
    pending = true; const id = ++turnId; paint(); say('Thinking about your move…', [], false);
    let j;
    try { j = await judgeLive(before, {from: m.from, to: m.to, promotion: m.promotion}, history, 13, prevLoss); }
    catch { if (id !== turnId) return; pending = false; return botTurn(); }
    if (!alive || over || id !== turnId) return;
    const [icon, label] = LABELS[j.cls];
    const tag = h('span', {class: 'tag ' + j.cls}, `${icon} ${label}`);
    const more = explainToggle(j.explain);
    if (BAD.includes(j.cls) && j.cls !== 'inaccuracy') {
      sound.bad();
      say(`${m.san}: ${j.why}`, [tag, h('div', {class: 'row'},
        btn('Try again', () => { view = null; pending = false; g.sans.pop(); chess.undo(); last = chess.history({verbose: true}).at(-1) || null; save(); paint(); say('Good. Take your time and find something better.', [], !guided); guide(); }, 'green'),
        btn('Show best', () => { view = null; board.set(before, {arrows: [parse(j.best)], movable: null}); }),
        btn('Continue', () => { pending = false; prevLoss = j.loss; botTurn(); })), more]);
    } else {
      if (['best', 'brilliant', 'great'].includes(j.cls)) sound.good();
      pending = false; prevLoss = j.loss;
      feedback = {text: `${m.san} was ${label.toLowerCase()}. ${j.why}`, tag, more};
      say(`${m.san}: ${j.why}`, [tag, more], !guided); botTurn(true);
    }
  }
  /** Guided games: talk the player through the position before they move. */
  async function guide() {
    if (!guided || over || !alive || !myTurn()) return;
    const fen = chess.fen(), id = turnId;
    let t;
    try { t = await guidance(fen, chess.history({verbose: true})); } catch { return; }
    if (!alive || over || pending || id !== turnId || chess.fen() !== fen) return;
    const before = feedback; feedback = null;
    paint({marks: t.marks, arrows: [t.arrow]});
    say(`${t.phase}. ${t.steps.join('\n')}`, [
      h('p', {class: 'aim'}, t.aim),
      h('div', {class: 'ideas'}, h('b', {}, 'Ideas (tap to see):'), t.ideas.map((x, i) =>
        h('button', {class: 'idea', onclick: () => { view = null; paint({marks: t.marks, arrows: [parse(x.u)]}); speak(`${x.san}. It ${x.text}.`); }},
          h('b', {}, `${i ? '' : '★ '}${x.san}`), ` ${x.text}`, h('small', {}, ` Line: ${x.line}`)))),
      before ? h('div', {class: 'prev'}, before.tag, h('p', {}, before.text), before.more) : null
    ], false);
    speak((before ? before.text + ' ' : '') + t.speech);
  }
  async function botTurn(keepMessage) {
    if (over || !alive) return;
    thinking = true; paint({movable: null});
    if (!keepMessage) say(g.sans.length ? 'Thinking…' : bot.say, [], false);
    const fen = chess.fen(), started = performance.now();
    let mv;
    try { mv = await botMove(fen, bot, timed ? g.times[chess.turn()] : Infinity); }
    catch (e) { thinking = false; say('The engine could not start. ' + e.message, [btn('Retry', () => botTurn())]); return; }
    const wait = timed && g.times[chess.turn()] < 30000 ? 100 : 500 + Math.random() * 700;
    await new Promise(r => setTimeout(r, Math.max(0, wait - (performance.now() - started))));
    if (!alive || over || chess.fen() !== fen) { thinking = false; return; }
    thinking = false;
    const {m} = apply(mv); paint();
    if (checkEnd()) return;
    if (guided) return guide();
    if (!keepMessage) {
      if (coach) say(`${bot.name} played ${m.san}. It ${describe(fen, m.from + m.to + (m.promotion || '')).replace(/your (position|)/g, (s, a) => a ? 'its position' : 'its ')}. What is it threatening?`);
      else say(chess.inCheck() ? 'Check!' : `${m.san}. Your move.`);
    }
  }
  function finish(result, reason) {
    if (over) return;
    over = true; pending = false;
    const myResult = result === '1/2-1/2' ? .5 : (result === '1-0') === (me === 'w') ? 1 : 0;
    (friend ? (myResult === .5 ? sound.draw : sound.win) : myResult === 1 ? sound.win : myResult === 0 ? sound.lose : sound.draw)();
    const cat = ratingType(g.tc), mine = S.ratings[cat];
    const delta = g.rated ? updateRating(cat, friend ? mine : bot.rating, myResult) : null;
    const rec = {id: g.date, date: Date.now(), mode: g.mode, botId: g.botId, color: me, tc: g.tc, startFen: g.startFen, sans: g.sans, result, reason, rated: !!g.rated, myRating: mine};
    if (g.sans.length) S.games.unshift(rec);
    S.games = S.games.slice(0, 300); S.current = null; save();
    paint();
    const title = friend ? (result === '1/2-1/2' ? 'Draw' : result === '1-0' ? 'White wins' : 'Black wins') : myResult === 1 ? 'You won!' : myResult === 0 ? `${bot.name} won` : 'Draw';
    const info = `by ${reason}` + (delta !== null ? ` · ${cat} rating ${S.ratings[cat]} (${delta >= 0 ? '+' : ''}${delta})` : ' · unrated');
    say(`${title} ${info}`, [h('div', {class: 'row'}, g.sans.length ? btn('🔍 Game Review', () => replace('review', rec), 'green') : null,
      btn('Rematch', () => { newGame({mode: g.mode, botId: g.botId, color: friend ? 'w' : me === 'w' ? 'b' : 'w', tc: g.tc, fen: g.mode === 'practice' ? g.startFen : undefined, title: g.title}); }))]);
    modal(title, h('p', {}, info), [...(g.sans.length ? [['Game Review', () => replace('review', rec), 'green']] : []), ['Close']]);
  }
  function flag(color) {
    const other = color === 'w' ? 'b' : 'w';
    const material = chess.board().flat().filter(p => p && p.color === other && p.type !== 'k');
    const lone = !material.length || (material.length === 1 && 'nb'.includes(material[0].type));
    finish(lone ? '1/2-1/2' : other === 'w' ? '1-0' : '0-1', 'time');
  }
  const timer = setInterval(() => {
    const now = performance.now(), dt = now - tick; tick = now;
    if (over || document.hidden) return;
    if (g.tc.days && g.deadline < Date.now() && myTurn()) return flag(chess.turn());
    if (!timed || !g.sans.length || pending) return; // clocks start after the first move and stop while the coach talks
    const c = chess.turn(), had = g.times[c]; g.times[c] -= Math.min(dt, 1000);
    const warn = Math.min(20000, g.tc.base * 100);
    if (had > warn && g.times[c] <= warn && (friend || c === me)) sound.lowtime();
    for (const b of [topBar, botBar]) if (b.dataset.c === c) b.querySelector('.clock').textContent = clockText(g.times[c]);
    if (g.times[c] <= 0) flag(c);
  }, 100);

  paint();
  if (guided) say('I will talk you through every move. First I look at their threat, then your safety, then ideas.', [], !g.sans.length && me === 'b');
  else if (coach) say(g.sans.length ? 'Welcome back. Your move.' : 'I will comment on every move you make. Ask for a Hint or check Threats whenever you like.');
  else if (friend) say('Pass the device after each move.');
  else say(g.sans.length ? 'Game resumed.' : bot.say);
  if (!checkEnd()) { if (!friend && chess.turn() !== me) botTurn(!g.sans.length); else guide(); }
};
