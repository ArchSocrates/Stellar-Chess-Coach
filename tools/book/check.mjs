// Engine sanity check: what each line's final position is worth, seen from the learner's side.
import fs from 'node:fs';
import {Chess} from '../../node_modules/chess.js/dist/esm/chess.js';
import {engine} from '../uci.mjs';
const data = JSON.parse(fs.readFileSync(new URL('../../www/data/book.json', import.meta.url)));
const e = engine(); await e.init(1);
for (const ch of data.chapters) for (const l of ch.lessons) for (const s of l.steps) {
  if (!s.line) continue;
  const c = new Chess(s.fen), side = s.side || c.turn(); for (const m of s.line) c.move(m);
  if (c.isGameOver()) { console.log(l.id, side, c.isCheckmate() ? 'mate' : 'drawn'); continue; }
  const [r] = await e.go(c.fen(), 20), sign = c.turn() === side ? 1 : -1;
  console.log(l.id, side, r.mate !== null ? 'mate ' + r.mate * sign : 'eval ' + (r.cp * sign / 100).toFixed(2));
}
e.quit(); process.exit(0);
