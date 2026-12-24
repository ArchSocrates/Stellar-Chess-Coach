import {S, save, reset, today} from './store.js';
import {h, btn, go, back, refresh, screens, header, modal} from './ui.js';
import {Board, loadSprite} from './board.js';
import {speak, stopVoice, voiceAvailable} from './voice.js';
import {tipOfTheDay} from './tips.js';
import {initGlass} from './glass.js';
import {BOTS, botNear} from './bots.js';
import {newGame, tcLabel, category} from './game.js';
import {gameRow, topAdvice} from './review.js';
import {puzzles, recommended, levelName} from './train.js';

const ICON = {bullet: '🚀', blitz: '⚡', rapid: '⏱', daily: '☀️', puzzle: '🧩'};
const tcIcon = tc => ICON[category(tc)] || '♾';
const T = (base, inc = 0, days = 0) => ({base, inc, days});
const m = (n, inc = 0) => T(n * 60, inc);

screens.home = app => {
  const cur = S.current, adv = topAdvice(), rec = adv?.lesson || recommended();
  const playBot = () => newGame({mode: 'bot', botId: botNear(S.ratings[category(S.tc)] || S.ratings.rapid).id, tc: {...S.tc}});
  const preview = h('div');
  const panel = h('aside', {class: 'play'},
    h('h2', {}, 'Play'),
    cur ? btn(`▶ Resume game (${tcLabel(cur.tc)})`, () => go('game'), 'gold wide') : null,
    h('button', {class: 'btn wide select', onclick: () => go('time')}, `${tcIcon(S.tc)} ${tcLabel(S.tc)}`, h('i', {}, '⌄')),
    btn('Start Game', playBot, 'green wide big'),
    btn('🧭 Guided Game', () => newGame({mode: 'guided', botId: botNear(S.ratings.rapid - 150).id}), 'wide'),
    btn('🧑‍🏫 Play Coach', () => newGame({mode: 'coach', botId: botNear(S.ratings.rapid).id}), 'wide'),
    btn('🤖 Play Bots', () => go('bots'), 'wide'),
    btn('👥 Play a Friend', () => newGame({mode: 'friend', color: 'w', tc: {...S.tc, days: 0}}), 'wide'),
    btn('🎛 Custom Game', () => go('custom'), 'wide'));
  const main = h('div', {class: 'feed'},
    h('button', {class: 'banner', onclick: () => go('lesson', rec)}, h('b', {}, adv ? 'COACH’S ADVICE' : 'YOUR NEXT LESSON'), h('span', {}, adv ? adv.text : rec.title), h('small', {}, 'Tap to train')),
    h('button', {class: 'grow tipday', onclick: () => go('tips')}, h('span', {class: 'who'}, h('b', {}, '💡 Tip of the day'), h('small', {}, tipOfTheDay()))),
    h('div', {class: 'cards'},
      h('button', {class: 'card puzzlecard', onclick: () => go('puzzle', {mode: 'rated'})}, h('h3', {}, '🧩 Puzzles'), h('div', {class: 'preview'}, preview), h('div', {class: 'foot'}, h('b', {}, S.ratings.puzzle), h('span', {class: 'btn green'}, 'Solve!'))),
      h('button', {class: 'card', onclick: () => go('puzzle', {mode: 'daily'})}, h('div', {class: 'huge'}, '📅'), h('h3', {}, 'Daily Puzzle'), h('small', {}, today()))),
    h('div', {class: 'sect'}, h('h3', {}, 'Ratings'), btn('✏ Edit', () => go('myRating'), 'link')),
    h('div', {class: 'ratings'}, ['daily', 'rapid', 'blitz', 'bullet'].map(k => h('div', {}, h('b', {}, ICON[k]), h('strong', {}, S.ratings[k]), h('small', {}, k[0].toUpperCase() + k.slice(1))))),
    h('div', {class: 'sect'}, h('h3', {}, `Game History (${S.games.length})`), btn('View all', () => go('history'), 'link')),
    S.games.length ? S.games.slice(0, 6).map(gameRow) : h('p', {class: 'muted'}, 'No games yet. Press Start Game.'));
  app.append(h('header', {class: 'brand'}, h('span', {class: 'streak'}, h('span', {class: 'avatar'}, '🧑'), ` 🔥 ${S.streak.days}`), h('div', {class: 'logo'}, h('img', {src: 'logo.svg', alt: ''}), 'Stellar'), h('span', {class: 'lvl'}, levelName(S.ratings.rapid))),
    h('div', {class: 'home'}, main, panel));
  const b = new Board(preview); b.movable = null;
  puzzles().then(all => { if (preview.isConnected) { const near = all.filter(p => Math.abs(p.r - S.ratings.puzzle) < 200); const p = (near.length ? near : all)[S.solved.length % (near.length || all.length)]; b.orientation = p.f.split(' ')[1]; b.set(p.f, {movable: null}); } });
};

screens.time = app => {
  const choose = tc => { S.tc = tc; save(); back(); };
  const groups = [['bullet', 'Bullet', [m(1), m(1, 1), m(2, 1)], [T(30), T(20, 1)]], ['blitz', 'Blitz', [m(3), m(3, 2), m(5)], [m(5, 3)]],
    ['rapid', 'Rapid', [m(10), m(10, 5), m(15, 10)], [m(20), m(30), m(60)]], ['daily', 'Daily', [T(0, 0, 1), T(0, 0, 3), T(0, 0, 7)], [T(0, 0, 2), T(0, 0, 5), T(0, 0, 14)]]];
  let more = false;
  const body = h('div', {class: 'page times'});
  const same = tc => tc.base === S.tc.base && tc.inc === S.tc.inc && tc.days === S.tc.days;
  const opt = tc => btn(tcLabel(tc), () => choose(tc), same(tc) ? 'sel' : '');
  function draw() {
    body.textContent = '';
    for (const [key, name, base, extra] of groups) body.append(h('h3', {}, `${ICON[key]} ${name}`, key === 'daily' ? h('small', {}, ' (max time per move)') : ''), h('div', {class: 'grid3'}, (more ? base.concat(extra) : base).map(opt)));
    body.append(h('h3', {}, '♾ No clock'), h('div', {class: 'grid3'}, opt(T(0))));
    if (more) {
      const iv = h('b', {}, '10 min'), bv = h('b', {}, '0 sec');
      const i = h('input', {type: 'range', min: 0, max: 120, value: 10}), bt = h('input', {type: 'range', min: 0, max: 60, value: 0});
      i.oninput = () => iv.textContent = i.value + ' min'; bt.oninput = () => bv.textContent = bt.value + ' sec';
      body.append(h('div', {class: 'custom'}, h('h3', {}, '⏱ Custom'), h('p', {}, 'Initial time ', iv), i, h('p', {}, 'Bonus time: ', bv), bt, btn('Select', () => choose(T(i.value * 60, +bt.value)), 'wide')));
    }
    body.append(btn(more ? 'Fewer time controls ⌃' : 'More time controls ⌄', () => { more = !more; draw(); }, 'link'));
  }
  app.append(header('Time'), body); draw();
};

screens.bots = app => {
  let color = 'random', coach = false;
  const colors = h('div', {class: 'seg'});
  const drawColors = () => { colors.textContent = ''; for (const [k, l] of [['w', '⚪ White'], ['random', '🎲 Random'], ['b', '⚫ Black']]) colors.append(btn(l, () => { color = k; drawColors(); }, color === k ? 'sel' : '')); };
  drawColors();
  const box = h('input', {type: 'checkbox', onchange: e => coach = e.target.checked});
  app.append(header('Play Bots'), h('div', {class: 'page'}, colors, h('label', {class: 'opt'}, 'Coach comments on my moves', box),
    h('p', {class: 'muted'}, `Time control: ${tcLabel(S.tc)}. Bot ratings are approximate.`),
    h('div', {class: 'botgrid'}, BOTS.map(b => h('button', {class: 'tile', onclick: () => newGame({mode: coach ? 'coach' : 'bot', botId: b.id, color, tc: {...S.tc}})},
      h('b', {}, b.face), h('span', {}, b.name), h('small', {}, String(b.rating)))))));
};

screens.custom = app => {
  const sel = (opts, value) => h('select', {}, opts.map(([v, l]) => h('option', {value: v, selected: v === value ? '' : false}, l)));
  const bot = sel(BOTS.map(b => [b.id, `${b.face} ${b.name} (${b.rating})`]), botNear(S.ratings.rapid).id);
  const color = sel([['random', 'Random'], ['w', 'White'], ['b', 'Black']], 'random');
  const mode = sel([['bot', 'Normal game'], ['coach', 'With live coaching'], ['guided', 'Guided, move by move'], ['friend', 'Two players, one device']], 'bot');
  const fen = h('input', {placeholder: 'Optional starting position (FEN)'});
  const err = h('p', {class: 'error'});
  app.append(header('Custom Game'), h('div', {class: 'page narrow'},
    h('label', {}, 'Game type', mode), h('label', {}, 'Opponent', bot), h('label', {}, 'Your colour', color), h('label', {}, 'Position', fen),
    btn(`Time: ${tcLabel(S.tc)}`, () => go('time'), 'wide'), err,
    btn('Start', async () => {
      const f = fen.value.trim();
      if (f) { const {validateFen, Chess} = await import('../vendor/chess.js'); if (!validateFen(f).ok) { err.textContent = 'That is not a valid FEN position.'; return; } const c = new Chess(f); const flipped = f.split(' '); flipped[1] = c.turn() === 'w' ? 'b' : 'w'; flipped[3] = '-';
        const o = new Chess(flipped.join(' '), {skipValidation: true}); if (o.inCheck()) { err.textContent = 'The side that is not moving cannot be in check.'; return; } }
      newGame({mode: mode.value, botId: bot.value, color: color.value, tc: {...S.tc}, fen: f || undefined});
    }, 'green wide big')));
};

/** Enter your real rating (for example from Chess.com) in place of the app's guess. */
screens.myRating = (app, opts = {}) => {
  const TYPES = [['rapid', 'Rapid'], ['blitz', 'Blitz'], ['bullet', 'Bullet'], ['daily', 'Daily'], ['puzzle', 'Puzzles']];
  const field = value => h('input', {inputmode: 'numeric', maxlength: 4, value, placeholder: 'e.g. 500'});
  const all = field(''), each = Object.fromEntries(TYPES.map(([k]) => [k, field(opts.first ? '' : S.ratings[k])]));
  all.oninput = () => Object.values(each).forEach(i => i.value = all.value);
  const err = h('p', {class: 'error'});
  app.append(header('My rating'), h('div', {class: 'page narrow'},
    h('p', {}, 'Type your Chess.com rating. Rated games in Stellar start from it and move it up or down.'),
    h('label', {}, 'One rating for everything', all), h('h3', {}, 'Or set each one'), TYPES.map(([k, l]) => h('label', {}, l, each[k])), err,
    btn('Save', () => {
      const values = TYPES.map(([k]) => [k, each[k].value.trim()]).filter(([, v]) => v !== '');
      if (!values.length || values.some(([, v]) => !/^\d+$/.test(v) || +v < 100 || +v > 3500)) { err.textContent = 'Enter a number from 100 to 3500.'; return; }
      const typed = all.value.trim();
      for (const [k] of TYPES) if (opts.first && typed && !each[k].value.trim()) S.ratings[k] = +typed;
      // A known rating needs only small steps afterwards.
      for (const [k, v] of values) if (+v !== S.ratings[k] || opts.first) { S.ratings[k] = +v; S.counts[k] = Math.max(S.counts[k], 15); }
      S.manual = true; S.placed = true; save(); opts.first ? go('home') : back();
    }, 'green wide big')));
};

screens.more = app => {
  const games = S.games.filter(g => g.mode !== 'friend');
  const w = games.filter(g => g.result !== '1/2-1/2' && (g.result === '1-0') === (g.color === 'w')).length;
  const d = games.filter(g => g.result === '1/2-1/2').length;
  const reviewed = games.filter(g => g.accuracy != null);
  const toggle = (key, label) => h('label', {class: 'opt'}, label, h('input', {type: 'checkbox', checked: S.settings[key] ? '' : false, onchange: e => { S.settings[key] = e.target.checked; save(); if (key === 'voice') e.target.checked ? speak('Voiceover on. I will read the instructions to you.') : stopVoice(); if (key === 'calm') document.body.classList.toggle('calm', e.target.checked); }}));
  const theme = h('select', {onchange: e => { S.settings.theme = e.target.value; save(); }}, ['green', 'brown', 'blue'].map(t => h('option', {value: t, selected: t === S.settings.theme ? '' : false}, t)));
  app.append(h('div', {class: 'page'},
    h('h2', {}, S.name), h('p', {class: 'muted'}, 'All data is stored only on this device.'),
    h('div', {class: 'ratings'}, Object.entries(S.ratings).map(([k, v]) => h('div', {}, h('b', {}, ICON[k]), h('strong', {}, v), h('small', {}, k)))),
    btn('✏ Set my Chess.com rating', () => go('myRating'), 'green wide'),
    h('h3', {}, 'Statistics'),
    h('p', {}, `Games ${games.length} · Won ${w} · Lost ${games.length - w - d} · Drawn ${d}`),
    h('p', {}, `Average accuracy ${reviewed.length ? Math.round(reviewed.reduce((s, g) => s + g.accuracy, 0) / reviewed.length) + '%' : '–'} · Puzzles solved ${S.solved.length} · Lessons ${Object.keys(S.lessons).length}`),
    Object.keys(S.weak).length ? h('p', {}, 'Most common slips: ' + Object.entries(S.weak).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k.replace(/([A-Z])/g, ' $1').toLowerCase()} (${v})`).join(', ')) : null,
    h('h3', {}, 'Settings'),
    toggle('sound', 'Sound effects'), toggle('voice', 'Voiceover'),
    h('label', {class: 'opt'}, 'Voice speed', h('select', {onchange: e => { S.settings.voiceRate = +e.target.value; save(); speak('This is how fast I will talk.', true); }},
      [[.85, 'Slow'], [1, 'Normal'], [1.2, 'Fast']].map(([v, l]) => h('option', {value: v, selected: v === S.settings.voiceRate ? '' : false}, l)))),
    voiceAvailable() ? null : h('p', {class: 'error'}, 'No voice engine is ready. In Android settings, search for “Text-to-speech” and install or choose an engine, then reopen the app.'),
    toggle('calm', 'Reduce transparency and motion'), toggle('coords', 'Board coordinates'), toggle('legal', 'Show legal moves'), toggle('autoQueen', 'Always promote to queen'),
    h('label', {class: 'opt'}, 'Board colours', theme),
    btn('Retake the skill test', () => go('welcome'), 'wide'),
    btn('Erase all data', () => modal('Erase everything?', h('p', {}, 'Ratings, games and progress will be deleted from this device.'), [['Erase', reset, 'danger'], ['Cancel']]), 'wide'),
    h('h3', {}, 'About'),
    h('p', {class: 'muted'}, 'Stellar: Chess Coach, version 1.5. Free software under the GNU GPL v3. Engine: Stockfish 18 (GPL v3). Rules: chess.js (BSD-2). Pieces: Cburnett, from Wikimedia Commons (CC BY-SA 3.0). Course: J. R. Capablanca, Chess Fundamentals (1921, public domain), from the Project Gutenberg transcription. Not affiliated with Chess.com.')));
};

window.appBack = back; // called by the Android back button
initGlass();
loadSprite().then(() => go(S.placed ? 'home' : 'welcome'));
