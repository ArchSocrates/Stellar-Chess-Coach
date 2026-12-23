import {Chess} from '../vendor/chess.js';
import {S, save} from './store.js';
import {h, btn, go, screens, header, onLeave} from './ui.js';
import {Board} from './board.js';
import {analyze} from './engine.js';
import {BOTS} from './bots.js';
import {judge, parse, winPct, moveAccuracy, LABELS} from './coach.js';
import {openingName, inBook, LESSONS} from './content.js';
import {tcLabel, newGame} from './game.js';
import {speak} from './voice.js';
import {moveSound} from './sound.js';

export const gameName = g => g.mode === 'friend' ? 'Pass & Play' : g.mode === 'practice' ? 'Practice' : BOTS.find(b => b.id === g.botId)?.name || 'Game';
export function gameRow(g) {
  const won = g.result === '1/2-1/2' ? null : (g.result === '1-0') === (g.color === 'w');
  const bot = BOTS.find(b => b.id === g.botId);
  return h('button', {class: 'grow', onclick: () => go('review', g)},
    h('span', {class: 'avatar'}, bot?.face || '🤝'),
    h('span', {class: 'who'}, h('b', {}, gameName(g)), h('small', {}, `${tcLabel(g.tc)} · ${new Date(g.date).toLocaleDateString()} · ${Math.ceil(g.sans.length / 2)} moves`)),
    g.accuracy != null ? h('span', {class: 'acc'}, g.accuracy + '%') : h('span', {class: 'acc muted'}, 'Review'),
    h('span', {class: 'res ' + (won === null ? 'draw' : won ? 'win' : 'loss')}, won === null ? '=' : won ? '+' : '−'));
}
screens.history = app => {
  app.append(h('div', {class: 'page'}, h('h2', {}, 'Game Review'),
    S.games.length ? h('div', {}, S.games.map(gameRow)) : h('p', {class: 'muted'}, 'Finish a game and it will appear here with a full analysis.')));
};
const ADVICE = {hanging: ['You are leaving pieces undefended.', 'pieces'], allowedMate: ['Watch your king: you allowed a mating attack.', 'backrank'],
  missedMate: ['You missed a checkmate. Always look at checks first.', 'mate1'], fork: ['You walked into a fork.', 'fork'],
  missedTactic: ['You missed a chance to win material.', 'fork'], opening: ['Your opening play needs work.', 'principles'],
  endgame: ['Endgames are costing you points.', 'kq'], positional: ['Before moving, ask what your opponent wants to do.', 'habit']};
export function topAdvice() {
  const e = Object.entries(S.weak).sort((a, b) => b[1] - a[1])[0];
  if (!e) return null;
  const [text, id] = ADVICE[e[0]] || ADVICE.positional;
  return {text, lesson: LESSONS.find(l => l.id === id)};
}

screens.review = (app, game) => {
  let alive = true; onLeave(() => alive = false);
  const chess = new Chess(game.startFen), fens = [chess.fen()], verbose = [];
  for (const s of game.sans) { verbose.push(chess.move(s)); fens.push(chess.fen()); }
  const me = game.color, both = game.mode === 'friend';
  let at = 0, res = null;

  const boardEl = h('div'), evalFill = h('i'), evalText = h('span');
  const info = h('div', {class: 'bubble'}), summary = h('div', {class: 'summary'}), graph = h('div', {class: 'graph'}), list = h('div', {class: 'moves wrap'});
  const nav = h('div', {class: 'actions'}, btn('⏮', () => show(0)), btn('◀', () => show(at - 1)), btn('▶', () => show(at + 1)), btn('⏭', () => show(game.sans.length)),
    btn('▶ Play from here', () => newGame({mode: 'practice', botId: game.botId || 'mira', color: new Chess(fens[at]).turn(), fen: fens[at], title: 'Practice position'})));
  app.append(header('Game Review'), h('div', {class: 'game'},
    h('div', {class: 'stage'}, h('div', {class: 'evalbar'}, evalFill, evalText), boardEl),
    h('div', {class: 'side'}, summary, info, graph, nav, list)));
  const board = new Board(boardEl, {orientation: me === 'b' && !both ? 'b' : 'w'});
  board.movable = null;

  function show(i) {
    const was = at;
    at = Math.max(0, Math.min(game.sans.length, i));
    if (at === was + 1) { const after = new Chess(fens[at]); moveSound(verbose[at - 1], after); }
    const j = res && at ? res.moves[at - 1] : null, m = verbose[at - 1];
    board.set(fens[at], {last: m, arrows: j && !['best', 'book', 'brilliant'].includes(j.cls) ? [parse(j.best)] : [], movable: null});
    if (res) {
      const e = res.evals[at], p = winPct(e);
      evalFill.style.width = p + '%';
      evalText.textContent = Math.abs(e) > 9000 ? 'Mate' : (e > 0 ? '+' : '') + (e / 100).toFixed(1);
    }
    info.textContent = '';
    if (!res) return;
    if (!j) info.append(h('div', {class: 'text'}, h('p', {}, 'Step through the game with ◀ ▶, or tap a move. The green arrow shows the better move.')));
    else {
      const [icon, label] = LABELS[j.cls];
      const retry = ['mistake', 'blunder', 'inaccuracy'].includes(j.cls) ? btn('Retry this move', () => go('puzzle', {mode: 'single', puzzle: {f: fens[at - 1], m: [j.best], t: ['mistake'], r: S.ratings.puzzle}}), 'green') : null;
      speak(j.why);
      info.append(h('div', {class: 'avatar'}, '🧑‍🏫'), h('div', {class: 'text'}, h('button', {class: 'hear', 'aria-label': 'Read aloud', onclick: () => speak(j.why, true)}, '🔊'), h('span', {class: 'tag ' + j.cls}, `${icon} ${m.san} · ${label}`), h('p', {}, j.why), retry));
    }
    list.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === at - 1));
    graph.querySelector('line')?.setAttribute('x1', at); graph.querySelector('line')?.setAttribute('x2', at);
  }
  function renderAll() {
    const sides = {w: [], b: []}, counts = {w: {}, b: {}};
    res.moves.forEach((j, i) => { const c = verbose[i].color; sides[c].push(j.cls === 'book' ? 100 : moveAccuracy(j.loss)); counts[c][j.cls] = (counts[c][j.cls] || 0) + 1; });
    const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : 100;
    const acc = {w: avg(sides.w), b: avg(sides.b)};
    summary.textContent = '';
    const col = c => h('div', {}, h('small', {}, both ? (c === 'w' ? 'White' : 'Black') : c === me ? 'You' : gameName(game)), h('b', {}, acc[c] + '%'));
    summary.append(h('div', {class: 'accs'}, col('w'), h('span', {}, 'Accuracy'), col('b')),
      h('div', {class: 'counts'}, Object.entries(LABELS).filter(([k]) => counts.w[k] || counts.b[k]).map(([k, [icon, label]]) =>
        h('div', {}, h('b', {}, counts.w[k] || 0), h('span', {class: 'tag ' + k}, `${icon} ${label}`), h('b', {}, counts.b[k] || 0)))),
      h('small', {class: 'muted'}, openingName(game.sans) || ''));
    const pts = res.evals.map((e, i) => `${i},${100 - winPct(e)}`).join(' ');
    const n = Math.max(1, game.sans.length);
    graph.innerHTML = `<svg viewBox="0 0 ${n} 100" preserveAspectRatio="none"><polygon points="0,100 ${pts} ${n},100"/><line y1="0" y2="100" x1="0" x2="0"/></svg>`;
    graph.onclick = e => { const b = graph.getBoundingClientRect(); show(Math.round((e.clientX - b.left) / b.width * n)); };
    list.textContent = '';
    verbose.forEach((m, i) => list.append(h('button', {class: res.moves[i].cls, onclick: () => show(i + 1)}, `${m.color === 'w' ? Math.floor(i / 2) + 1 + '. ' : ''}${m.san} ${['blunder', 'mistake', 'inaccuracy', 'brilliant'].includes(res.moves[i].cls) ? LABELS[res.moves[i].cls][0] : ''}`)));
    const mine = acc[me];
    if (!both && game.accuracy !== mine) { game.accuracy = mine; }
    show(at);
  }
  async function run() {
    const results = [];
    for (let i = 0; i < fens.length; i++) {
      const c = new Chess(fens[i]);
      results.push(c.isGameOver() ? {lines: [{cp: c.isCheckmate() ? null : 0, mate: c.isCheckmate() ? 0 : null, pv: []}]} : await analyze({fen: fens[i], depth: 12}));
      if (!alive) return;
      info.textContent = `Analysing your game… ${Math.round((i + 1) / fens.length * 100)}%`;
    }
    const moves = [], evals = [];
    for (let i = 0; i < fens.length; i++) {
      const c = new Chess(fens[i]), l = results[i].lines[0];
      const s = c.isCheckmate() ? -10000 : !l ? 0 : l.mate !== null ? (l.mate > 0 ? 10000 : -10000) : l.cp;
      evals.push(c.turn() === 'w' ? s : -s);
    }
    for (let i = 0; i < verbose.length; i++) {
      const m = verbose[i];
      const j = judge(fens[i], {from: m.from, to: m.to, promotion: m.promotion}, results[i], results[i + 1], verbose.slice(0, i));
      if (game.startFen.startsWith('rnbqkbnr') && inBook(game.sans.slice(0, i + 1)) && j.loss < 7) { j.cls = 'book'; j.why = `A known opening move${openingName(game.sans.slice(0, i + 1)) ? ': ' + openingName(game.sans.slice(0, i + 1)) : ''}.`; }
      moves.push(j);
    }
    res = {moves, evals};
    if (!game.reviewed && !both) { // learn from your own games
      moves.forEach((j, i) => {
        if (verbose[i].color !== me || !['mistake', 'blunder'].includes(j.cls)) return;
        if (j.tag) S.weak[j.tag] = (S.weak[j.tag] || 0) + 1;
        if (!S.mistakes.some(p => p.f === fens[i])) S.mistakes.unshift({f: fens[i], m: [j.best], t: ['mistake'], r: S.ratings.puzzle});
      });
      S.mistakes = S.mistakes.slice(0, 100); game.reviewed = true;
    }
    renderAll();
    const stored = S.games.find(g => g.id === game.id);
    if (stored) { stored.accuracy = game.accuracy; stored.reviewed = game.reviewed; save(); }
  }
  show(0);
  info.textContent = 'Analysing your game…';
  run().catch(e => info.textContent = 'Analysis failed: ' + e.message);
};
