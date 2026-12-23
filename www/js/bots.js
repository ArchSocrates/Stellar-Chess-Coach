import {Chess} from '../vendor/chess.js';
import {analyze, score} from './engine.js';
import {parse, uci} from './coach.js';

export const BOTS = [
  {id: 'pip', name: 'Pip', face: '🐣', rating: 250, say: 'I just learned how the knight moves!'},
  {id: 'bruno', name: 'Bruno', face: '🐻', rating: 400, say: 'I like capturing things.'},
  {id: 'luna', name: 'Luna', face: '🦊', rating: 550, say: 'Watch your pieces!'},
  {id: 'otto', name: 'Otto', face: '🐢', rating: 700, say: 'Slow and steady.'},
  {id: 'mira', name: 'Mira', face: '🦉', rating: 900, say: 'I know a few openings.'},
  {id: 'rex', name: 'Rex', face: '🦖', rating: 1100, say: 'Attack! Always attack.'},
  {id: 'nova', name: 'Nova', face: '🚀', rating: 1350, say: 'Tactics are my thing.'},
  {id: 'kai', name: 'Kai', face: '🐺', rating: 1600, say: 'I punish loose play.'},
  {id: 'sage', name: 'Sage', face: '🧙', rating: 1900, say: 'Patience wins endgames.'},
  {id: 'vega', name: 'Vega', face: '🦅', rating: 2200, say: 'Show me your preparation.'},
  {id: 'orion', name: 'Orion', face: '🌌', rating: 2600, say: 'Good luck.'},
  {id: 'zenith', name: 'Zenith', face: '👑', rating: 3000, say: 'Full strength engine.'}
];
export const botNear = r => BOTS.reduce((a, b) => Math.abs(b.rating - r) < Math.abs(a.rating - r) ? b : a);

/** Pick a move that plays like a human of the bot's level. */
export async function botMove(fen, bot, msLeft = Infinity) {
  const quick = msLeft < 20000, r = bot.rating;
  if (r >= 2900) return parse((await analyze({fen, movetime: quick ? 200 : 1200})).best);
  if (r >= 1350) return parse((await analyze({fen, elo: r, movetime: quick ? 150 : 600})).best);
  const c = new Chess(fen), legal = c.moves({verbose: true});
  // Weak bots sometimes play a random legal move, exactly as beginners overlook things.
  if (Math.random() < Math.max(0, (900 - r) / 1600)) return legal[Math.random() * legal.length | 0];
  const depth = r < 500 ? 2 : r < 900 ? 3 : 5;
  const res = await analyze({fen, depth, multipv: 8});
  if (!res.lines.length) return parse(res.best);
  const temp = 25 + (1350 - r) * .22, top = score(res.lines[0]);
  const w = res.lines.map(l => Math.exp(Math.max(-30, (score(l) - top) / temp)));
  let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((x -= w[i]) <= 0) return parse(res.lines[i].pv[0]);
  return parse(res.lines[0].pv[0]);
}
