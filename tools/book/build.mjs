// node tools/book/build.mjs  ->  www/data/book.json
import fs from 'node:fs';
import {Chess, validateFen} from '../../node_modules/chess.js/dist/esm/chess.js';
import {find, clean} from './desc.mjs';
import course from './course.mjs';
import {games} from './games.mjs';
import overrides from './overrides.mjs';
let bad = 0;
const chapters = course.map(([title, lessons]) => ({title, lessons: lessons.map(([id, name, level, steps]) => ({id: 'cf-' + id, title: name, level, cat: 'Capablanca', steps: steps.map(s => {
  const v = validateFen(s.fen); if (!v.ok) { console.log('BADFEN', id, v.error); bad++; }
  if (!s.book) return s;
  const c = new Chess(s.fen), line = [], {book, ...rest} = s;
  for (const tok of book.split(/[;,]/).map(t => t.trim())) {
    const hit = find(c, tok);
    if (hit.length !== 1) { console.log('BADMOVE', id, `"${tok}"`, hit.map(x => x.san).join('/') || 'none', c.fen()); bad++; break; }
    c.move(hit[0].san); line.push(hit[0].san);
  }
  if (/mate|Mate/.test(s.done) && /ch$|^R - B 8$|^R - B 6$|^B x P$/.test(clean(book.split(/[;,]/).pop())) && !c.isCheckmate()) { console.log('NOTMATE', id, c.fen()); bad++; }
  console.log(id, line.join(' '), c.isCheckmate() ? '#' : c.isStalemate() ? 'STALEMATE' : '');
  return {...rest, line};
})}))}));
const g = games(overrides);
if (g.problems.length) { console.log(g.problems.join('\n')); bad += g.problems.length; }
if (!bad) fs.writeFileSync(new URL('../../www/data/book.json', import.meta.url), JSON.stringify({chapters, games: g.games}));
console.log('problems', bad);
process.exit(bad ? 1 : 0);
