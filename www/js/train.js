// Puzzles, lessons and the placement test.
import {Chess} from '../vendor/chess.js';
import {S, save, today, touchStreak, updateRating} from './store.js';
import {h, btn, go, back, replace, screens, header, onLeave} from './ui.js';
import {Board} from './board.js';
import {parse, uci, describe} from './coach.js';
import {LESSONS, CATS, TEST} from './content.js';
import {TIPS} from './tips.js';
import {newGame} from './game.js';
import {sound, moveSound} from './sound.js';
import {speak} from './voice.js';

let PUZZLES;
export async function puzzles() { return PUZZLES ||= (await (await fetch('data/puzzles.json')).json()).map((p, i) => ({...p, id: i})); }
export const THEMES = {fork: 'Forks', pin: 'Pins', skewer: 'Skewers', mateIn1: 'Mate in 1', mate: 'Checkmates', hanging: 'Loose pieces', sacrifice: 'Sacrifices', promotion: 'Promotion', quiet: 'Quiet moves'};
function pick(list, rating) {
  const done = new Set(S.solved);
  let pool = list.filter(p => !done.has(p.id));
  if (!pool.length) pool = list; // everything seen: go round again
  for (let w = 120; ; w *= 2) {
    const near = pool.filter(p => Math.abs(p.r - rating) <= w);
    if (near.length >= Math.min(8, pool.length)) return near[Math.random() * near.length | 0];
  }
}
function layout(app, title, right) {
  const boardEl = h('div'), msg = h('div', {class: 'bubble'}), actions = h('div', {class: 'actions'}), extra = h('div');
  app.append(header(title, right), h('div', {class: 'game'}, h('div', {class: 'stage'}, boardEl), h('div', {class: 'side'}, extra, msg, actions)));
  const say = (text, cls, aloud = true) => { if (aloud) speak(text); msg.textContent = ''; msg.append(h('div', {class: 'avatar'}, '🧑‍🏫'), h('div', {class: 'text'}, h('button', {class: 'hear', 'aria-label': 'Read aloud', onclick: () => speak(text, true)}, '🔊'), cls ? h('span', {class: 'tag ' + cls[0]}, cls[1]) : '', h('p', {}, text))); };
  return {boardEl, actions, extra, say};
}

screens.puzzles = app => {
  const page = h('div', {class: 'page'},
    h('h2', {}, 'Puzzles'), h('div', {class: 'hero'}, h('b', {}, S.ratings.puzzle), h('span', {}, 'puzzle rating'), btn('Solve rated puzzles', () => go('puzzle', {mode: 'rated'}), 'green')),
    h('div', {class: 'tiles'},
      tile('📅', 'Daily Puzzle', today(), () => go('puzzle', {mode: 'daily'})),
      tile('⏱', 'Puzzle Rush', 'Best ' + S.rushBest, () => go('puzzle', {mode: 'rush'})),
      tile('🩹', 'Your mistakes', S.mistakes.length + ' positions', () => S.mistakes.length && go('puzzle', {mode: 'mistakes'}))),
    h('h3', {}, 'Practise a theme'),
    h('div', {class: 'tiles'}, Object.entries(THEMES).map(([k, v]) => tile('♞', v, '', () => go('puzzle', {mode: 'theme', theme: k})))));
  app.append(page);
};
export const tile = (icon, title, sub, onclick) => h('button', {class: 'tile', onclick}, h('b', {}, icon), h('span', {}, title), h('small', {}, sub));

screens.puzzle = async (app, opts) => {
  let alive = true, timer; onLeave(() => { alive = false; clearInterval(timer); clearTimeout(auto); });
  let auto;
  const all = await puzzles(); if (!alive) return;
  const rush = opts.mode === 'rush';
  let score = 0, strikes = 0, left = 180, p, chess, step, failed, mi = 0;
  const title = {rated: 'Puzzles', daily: 'Daily Puzzle', rush: 'Puzzle Rush', mistakes: 'Your mistakes', theme: THEMES[opts.theme], single: 'Retry'}[opts.mode];
  const status = h('b');
  const ui = layout(app, title, status);
  const board = new Board(ui.boardEl, {onMove: tryMove});

  function next() {
    if (rush && (strikes >= 3 || left <= 0)) return done();
    if (opts.mode === 'daily') { let x = 0; for (const c of today()) x = (x * 31 + c.charCodeAt(0)) >>> 0; p = all[x % all.length]; }
    else if (opts.mode === 'mistakes') p = S.mistakes[mi++ % S.mistakes.length];
    else if (opts.mode === 'single') p = opts.puzzle;
    else if (opts.mode === 'theme') { const l = all.filter(q => q.t.includes(opts.theme)); p = pick(l.length ? l : all, S.ratings.puzzle); }
    else p = pick(all, rush ? 450 + score * 70 : S.ratings.puzzle);
    reset(); failed = false;
    ui.say(`${chess.turn() === 'w' ? 'White' : 'Black'} to move. Find the best move.`, null, !rush);
    if (!rush) status.textContent = opts.mode === 'rated' ? `★ ${S.ratings.puzzle}` : '';
    ui.actions.textContent = '';
    if (!rush) ui.actions.append(btn('💡 Hint', () => { fail(); board.set(chess.fen(), {marks: {[p.m[step].slice(0, 2)]: 'hint'}, movable: chess.turn()}); }),
      btn('Show solution', solution), btn('Skip ⏭', () => opts.mode === 'single' ? back() : next()));
  }
  function reset() { chess = new Chess(p.f); step = 0; board.orientation = chess.turn(); board.set(chess.fen(), {movable: chess.turn()}); }
  function fail() {
    if (failed) return; failed = true;
    if (rush) strikes++;
    else if (opts.mode === 'rated') updateRating('puzzle', p.r, 0);
  }
  function tryMove(mv) {
    const before = chess.fen(), m = chess.move(mv), want = p.m[step];
    // Any immediate mate is as good as the stored one.
    if (uci(m) !== want && !chess.isCheckmate()) {
      sound.bad(); fail(); board.set(chess.fen(), {last: m, marks: {[m.to]: 'danger'}, movable: null});
      chess.undo();
      if (rush) { ui.say('Not quite.', ['blunder', '✗ Wrong'], false); update(); auto = setTimeout(next, 700); }
      else { ui.say(`${m.san} is not the move. Think about checks, captures and threats.`, ['mistake', '✗ Try again']); auto = setTimeout(() => board.set(chess.fen(), {movable: chess.turn()}), 700); }
      return;
    }
    step++; moveSound(m, chess); board.set(chess.fen(), {last: m, movable: null});
    if (step >= p.m.length || chess.isGameOver()) return solved(before, m);
    ui.say('Good! Keep going.', ['best', '✓'], !rush);
    auto = setTimeout(() => { const r = chess.move(parse(p.m[step++])); moveSound(r, chess, false); board.set(chess.fen(), {last: r, movable: chess.turn()}); }, 450);
  }
  function solved(before, m) {
    sound.good(); touchStreak();
    let extra = '';
    if (!failed && opts.mode === 'rated') { const d = updateRating('puzzle', p.r, 1); extra = ` Rating +${Math.max(0, d)}.`; status.textContent = `★ ${S.ratings.puzzle}`; }
    if (p.id !== undefined && !S.solved.includes(p.id)) S.solved.push(p.id);
    if (opts.mode === 'mistakes' && !failed) S.mistakes = S.mistakes.filter(x => x.f !== p.f), mi = Math.max(0, mi - 1);
    save();
    if (rush) { if (!failed) score++; update(); auto = setTimeout(next, 500); return; }
    ui.say(`${m.san} ${describe(before, uci(m))}.${extra}`, ['best', '✓ Solved']);
    ui.actions.textContent = '';
    const more = opts.mode === 'rated' || opts.mode === 'theme' || (opts.mode === 'mistakes' && S.mistakes.length);
    ui.actions.append(btn('Retry', reset), more ? btn('Next puzzle ▶', next, 'green') : btn('Done', back, 'green'));
  }
  function solution() {
    fail(); reset(); board.movable = null; let i = 0; const sans = [];
    const play = () => {
      if (i >= p.m.length) { ui.say('Solution: ' + sans.join(' ')); board.movable = null; ui.actions.textContent = ''; ui.actions.append(btn('Retry', reset), btn('Next ▶', () => opts.mode === 'single' || opts.mode === 'daily' ? back() : next(), 'green')); return; }
      const r = chess.move(parse(p.m[i++])); sans.push(r.san); moveSound(r, chess); board.set(chess.fen(), {last: r, movable: null}); auto = setTimeout(play, 800);
    };
    auto = setTimeout(play, 300);
  }
  const update = () => status.textContent = `✓ ${score}   ✗ ${strikes}/3   ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  function done() {
    clearInterval(timer); S.rushBest = Math.max(S.rushBest, score); save(); board.set(chess.fen(), {movable: null});
    ui.say(`Time! You solved ${score}. Best: ${S.rushBest}.`);
    ui.actions.textContent = ''; ui.actions.append(btn('Play again', () => replace('puzzle', opts), 'green'));
  }
  next();
  if (rush) { update(); timer = setInterval(() => { if (document.hidden) return; left--; update(); if (left <= 0) { clearTimeout(auto); done(); } }, 1000); }
};

let BOOK_DATA;
const book = async () => BOOK_DATA ||= await (await fetch('data/book.json')).json();
screens.learn = app => {
  app.append(h('div', {class: 'page'}, h('h2', {}, 'Learn'),
    h('button', {class: 'tip bookcard', onclick: () => go('book')}, h('span', {}, h('b', {}, '📖 Chess Fundamentals'), h('small', {}, 'Capablanca’s 1921 course, played out on the board')), h('b', {}, '›')),
    btn('💡 Tips and tricks', () => go('tips'), 'wide'), CATS.map(cat => [h('h3', {}, cat), h('div', {class: 'lessons'},
    LESSONS.filter(l => l.cat === cat).map(l => h('button', {class: 'lesson', onclick: () => go('lesson', l)},
      h('span', {}, l.title), h('small', {}, ['Beginner', 'Easy', 'Intermediate', 'Advanced'][l.level]), h('b', {}, S.lessons[l.id] ? '✓' : '›'))))])));
};
const row = (title, sub, mark, onclick) => h('button', {class: 'lesson', onclick}, h('span', {}, title), h('small', {}, sub), h('b', {}, mark));
screens.book = async app => {
  let alive = true; onLeave(() => { alive = false; });
  const data = await book(); if (!alive) return;
  app.append(header('Chess Fundamentals'), h('div', {class: 'page'},
    h('p', {}, 'J. R. Capablanca, world champion 1921 to 1927. His ideas in plain words, his positions on your board, and his 14 annotated games.'),
    data.chapters.map(ch => [h('h3', {}, ch.title), h('div', {class: 'lessons'}, ch.lessons.map(l =>
      row(l.title, ['Beginner', 'Easy', 'Intermediate', 'Advanced'][l.level], S.lessons[l.id] ? '✓' : '›', () => go('lesson', l))))]),
    h('h3', {}, 'His games, with his notes (Part II)'), h('div', {class: 'lessons'}, data.games.map(g =>
      row(`${g.n}. ${g.white} – ${g.black}`, `${titleCase(g.opening)}, ${g.event}`, S.lessons['cf-game-' + g.n] ? '✓' : '›', () => go('bookGame', g))))));
};
const titleCase = s => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
screens.bookGame = (app, g) => {
  let timer; onLeave(() => clearTimeout(timer));
  const hero = /Capablanca/.test(g.white) ? 'w' : 'b';
  let i = 0, guess = false, tries = 0, chess = new Chess();
  const progress = h('b');
  const ui = layout(app, `Game ${g.n}`, progress);
  const board = new Board(ui.boardEl, {orientation: hero, onMove: tryMove});
  const label = n => `${(n >> 1) + 1}${n % 2 ? '…' : '.'} ${g.moves[n]}`;
  const myTurn = () => guess && i < g.moves.length && chess.turn() === hero;
  function position(n) {
    chess = new Chess(); let last = null;
    for (i = 0; i < n; i++) last = chess.move(g.moves[i]);
    return last;
  }
  function show(last, spoken = true) {
    progress.textContent = `${i}/${g.moves.length}`;
    board.set(chess.fen(), {last, movable: myTurn() ? hero : null});
    if (!i) ui.say(`${g.white} against ${g.black}, ${g.event}. Step through with Next, or turn on guessing and find Capablanca’s moves yourself. His notes use the old notation: Kt means knight, and K 4 is your king’s file, fourth rank.`, null, spoken);
    else {
      const note = g.notes[i - 1], end = i === g.moves.length ? ' The game ends here.' : '';
      ui.say((note || (myTurn() ? 'Your move. What did Capablanca play?' : 'No note on this move.')) + end, ['best', label(i - 1)], spoken && !!(note || end));
      if (end) { S.lessons['cf-game-' + g.n] = 1; touchStreak(); save(); }
    }
    controls();
  }
  function controls() {
    ui.actions.textContent = '';
    ui.actions.append(btn('⏮', () => { clearTimeout(timer); show(position(0)); }), btn('◀ Back', () => { clearTimeout(timer); show(position(Math.max(0, i - 1)), false); }),
      btn('Next ▶', () => { clearTimeout(timer); step(); }, 'green'), btn(guess ? 'Guessing: on' : 'Guess his moves', () => { clearTimeout(timer); guess = !guess; show(position(i), false); if (guess) auto(); }, guess ? 'gold' : ''));
  }
  function step() {
    if (i >= g.moves.length) return;
    const m = chess.move(g.moves[i++]); tries = 0; moveSound(m, chess); show(m);
    if (guess) auto();
  }
  // In guessing mode the opponent replies by itself.
  function auto() { if (i < g.moves.length && chess.turn() !== hero) timer = setTimeout(step, g.notes[i - 1] ? 2500 : 700); }
  function tryMove(mv) {
    const m = chess.move(mv);
    if (m.san === g.moves[i]) { chess.undo(); return step(); }
    chess.undo(); sound.bad(); tries++;
    const want = chess.move(g.moves[i]); chess.undo();
    ui.say(tries > 1 ? `He played ${want.san}. Follow the arrow.` : `${m.san} is not what he played. Look again.`);
    board.set(chess.fen(), {arrows: tries > 1 ? [want] : [], movable: hero});
  }
  show(null);
};
screens.tips = app => {
  app.append(header('Tips and tricks'), h('div', {class: 'page'}, Object.entries(TIPS).map(([name, tips]) =>
    [h('h3', {}, name), tips.map(t => h('button', {class: 'tip', onclick: () => speak(t, true)}, h('span', {}, t), h('b', {}, '🔊')))])));
};
export function recommended() {
  const level = S.ratings.rapid < 500 ? 0 : S.ratings.rapid < 900 ? 1 : S.ratings.rapid < 1400 ? 2 : 3;
  return LESSONS.find(l => !S.lessons[l.id] && l.level >= level) || LESSONS.find(l => !S.lessons[l.id]) || LESSONS[0];
}

screens.lesson = (app, lesson) => {
  let timer; onLeave(() => clearTimeout(timer));
  let i = 0, chess, k, tries;
  const progress = h('b');
  const ui = layout(app, lesson.title, progress);
  const board = new Board(ui.boardEl, {onMove: tryMove});
  const step = () => lesson.steps[i];
  const learner = () => step().side || lesson.side || new Chess(step().fen || undefined).turn();
  function load() {
    const s = step(); progress.textContent = `${i + 1}/${lesson.steps.length}`;
    chess = new Chess(s.fen || undefined); k = 0; tries = 0;
    board.orientation = s.line ? learner() : s.orient || (chess.turn() === 'b' ? 'b' : 'w');
    board.set(chess.fen(), {movable: s.line ? learner() : null});
    ui.actions.textContent = '';
    if (s.line) {
      ui.say(s.prompt);
      ui.actions.append(btn('↺ Restart', load), btn('💡 Show move', showMove));
      if (chess.turn() !== learner()) timer = setTimeout(reply, 500);
    } else {
      ui.say(s.text);
      if (s.practice) ui.actions.append(btn('Practise vs engine', () => newGame({mode: 'practice', botId: 'orion', color: chess.turn(), fen: s.fen, title: lesson.title}), 'green'));
      ui.actions.append(nextButton(s.practice ? '' : 'green'));
    }
  }
  function nextButton(cls = 'green') {
    const lastStep = i === lesson.steps.length - 1;
    return btn(lastStep ? 'Finish lesson ✓' : 'Next ▶', () => {
      if (!lastStep) { i++; load(); return; }
      S.lessons[lesson.id] = 1; touchStreak(); save(); lesson.cat === 'Capablanca' ? back() : go('learn');
    }, cls);
  }
  function showMove() {
    const want = step().line[k]; if (!want || chess.turn() !== learner()) return;
    const m = chess.move(want); chess.undo();
    board.set(chess.fen(), {arrows: [m], movable: learner()});
  }
  function note(san) { return step().notes?.[san]; }
  function tryMove(mv) {
    const m = chess.move(mv), want = step().line[k];
    if (m.san !== want && !chess.isCheckmate()) {
      chess.undo(); sound.bad(); tries++;
      ui.say(tries > 1 ? 'Here is the move. Play it along the arrow.' : `${m.san} is playable chess, but not the idea of this lesson. Try again.`);
      board.set(chess.fen(), {movable: learner()});
      if (tries > 1) showMove();
      return;
    }
    k++; tries = 0; moveSound(m, chess); board.set(chess.fen(), {last: m, movable: null});
    ui.say(note(m.san) || `${m.san}. Good!`, ['best', '✓']);
    if (k >= step().line.length || chess.isGameOver()) return finish();
    timer = setTimeout(reply, 600);
  }
  function reply() {
    const m = chess.move(step().line[k++]); moveSound(m, chess, false);
    board.set(chess.fen(), {last: m, movable: learner()});
    if (k >= step().line.length) finish();
  }
  function finish() {
    sound.good(); board.set(chess.fen(), {movable: null});
    ui.say(step().done || 'Well done. You know the line now. Repeat it until it feels natural.', ['best', '✓ Complete']);
    ui.actions.textContent = ''; ui.actions.append(btn('↺ Practise again', load));
    if (lesson.cat === 'Openings') { const fen = chess.fen(); ui.actions.append(btn('Play from here', () => { S.lessons[lesson.id] = 1; newGame({mode: 'practice', botId: 'mira', color: lesson.side, fen, title: lesson.title}); })); }
    ui.actions.append(nextButton());
  }
  load();
};

export const levelName = r => r < 500 ? 'New player' : r < 800 ? 'Beginner' : r < 1100 ? 'Improver' : r < 1400 ? 'Intermediate' : 'Advanced';
screens.welcome = app => {
  const name = h('input', {placeholder: 'Your name', maxlength: 20, value: S.name === 'Player' ? '' : S.name});
  const start = r => { S.name = name.value.trim() || 'Player'; save(); go('test', r); };
  speak('Welcome to Stellar. First, a short test so your coach can match the lessons and opponents to you. How much chess have you played?');
  app.append(h('div', {class: 'page narrow'}, h('div', {class: 'logo big', html: '<img src="logo.svg" alt="">'}), h('h2', {}, 'Stellar: Chess Coach'),
    h('p', {}, 'First, a short test (about 3 minutes) so your coach can match the lessons and opponents to you.'), name,
    btn('I know my Chess.com rating', () => { S.name = name.value.trim() || 'Player'; save(); go('myRating', {first: true}); }, 'green wide'),
    h('h3', {}, 'How much chess have you played?'),
    btn('I am new to chess', () => start(300), 'wide'), btn('I know the rules and play sometimes', () => start(600), 'wide'),
    btn('I play often', () => start(950), 'wide'), btn('I am a club player', () => start(1350), 'wide'),
    btn('Skip the test', () => { S.name = name.value.trim() || 'Player'; S.placed = true; save(); go('home'); }, 'link')));
};
screens.test = (app, startRating) => {
  let timer; onLeave(() => clearTimeout(timer));
  let est = startRating, n = 0, right = 0, item; const used = new Set(), TOTAL = 12;
  const body = h('div', {class: 'testbody'});
  const count = h('b');
  app.append(header('Skill test', count), body);
  function next() {
    if (n >= TOTAL) return result();
    item = TEST.map((t, i) => [t, i]).filter(([, i]) => !used.has(i)).sort((a, b) => Math.abs(a[0].r - est) - Math.abs(b[0].r - est))[0];
    used.add(item[1]); item = item[0]; count.textContent = `${n + 1}/${TOTAL}`; body.textContent = '';
    if (item.q) {
      speak(item.q);
      body.append(h('div', {class: 'page narrow'}, h('h2', {}, item.q), item.a.map((a, i) => btn(a, () => answer(i === item.ok), 'wide')), btn('I don’t know', () => answer(false), 'link')));
    } else {
      const boardEl = h('div');
      body.append(h('div', {class: 'game'}, h('div', {class: 'stage'}, boardEl), h('div', {class: 'side'}, h('div', {class: 'bubble'}, h('p', {}, item.p)), h('div', {class: 'actions'}, btn('I don’t know', () => answer(false))))));
      const c = new Chess(item.fen);
      const b = new Board(boardEl, {orientation: c.turn(), onMove: mv => { const m = c.move(mv); b.set(c.fen(), {last: m, movable: null}); moveSound(m, c); answer(item.m.includes(m.san) || c.isCheckmate()); }});
      b.set(item.fen, {movable: c.turn()}); speak(item.p);
    }
  }
  function answer(ok) {
    if (body.dataset.locked) return; body.dataset.locked = 1;
    const k = 260 - n * 14, exp = 1 / (1 + 10 ** ((item.r - est) / 400));
    est = Math.max(150, Math.min(1700, est + k * ((ok ? 1 : 0) - exp)));
    n++; if (ok) right++;
    timer = setTimeout(() => { delete body.dataset.locked; next(); }, item.fen ? 500 : 120);
  }
  function result() {
    const r = Math.round(est / 10) * 10;
    if (!S.manual) for (const k of Object.keys(S.ratings)) S.ratings[k] = r; // a rating you typed in stays
    S.placed = true; S.level = r; save();
    const rec = recommended();
    sound.win(); speak(`Your starting level is ${levelName(r)}. Your coach suggests starting with ${rec.title}.`);
    body.textContent = ''; count.textContent = '';
    body.append(h('div', {class: 'page narrow center'}, h('h2', {}, levelName(r)), h('div', {class: 'hero'}, h('b', {}, r), h('span', {}, S.manual ? 'test estimate (your typed rating is kept)' : 'starting rating')),
      h('p', {}, `You answered ${right} of ${TOTAL} correctly. This is an estimate; it will adjust as you play.`),
      h('p', {}, `Your coach suggests starting with “${rec.title}”.`),
      btn('Start that lesson', () => { go('home'); go('lesson', rec); }, 'green wide'), btn('Go to home', () => go('home'), 'wide')));
  }
  next();
};
