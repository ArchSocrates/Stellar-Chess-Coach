import {Chess, validateFen} from '../node_modules/chess.js/dist/esm/chess.js';
import {engine, val} from './uci.mjs';
import {LESSONS, TEST} from '../www/js/content.js';
const e = engine(); await e.init(3);
const show = (c, r) => r.map(x => { const d = new Chess(c.fen()); return d.move({from:x.pv[0].slice(0,2),to:x.pv[0].slice(2,4),promotion:x.pv[0][4]}).san + (x.mate!==null?' #'+x.mate:' '+x.cp); }).join(' | ');
let bad = 0;
for (const l of LESSONS) for (const [i, s] of l.steps.entries()) {
  if (s.fen) { const v = validateFen(s.fen); if (!v.ok) { console.log('BADFEN', l.id, v.error); bad++; continue; } }
  if (!s.line) continue;
  const c = new Chess(s.fen); const side = c.turn();
  const learner = l.cat === 'Openings' ? l.side : (s.side || side);
  for (const san of s.line) {
    const turn = c.turn(); let res = null;
    if (turn === learner && l.cat !== 'Openings') res = await e.go(c.fen(), 16);
    let m; try { m = c.move(san); } catch { console.log('ILLEGAL', l.id, i, san, c.fen()); bad++; break; }
    if (m.san !== san) { console.log('SAN', l.id, san, '->', m.san); bad++; }
    if (res) console.log(l.id, i, 'play', san, ' engine:', show(new Chess(m.before), res));
  }
}
console.log('--- TEST');
for (const t of TEST) if (t.fen) {
  const c = new Chess(t.fen); const r = await e.go(t.fen, 18);
  for (const m of t.m) { try { const d = new Chess(t.fen); if (d.move(m).san !== m) console.log('SAN', m); } catch { console.log('ILLEGAL', m, t.fen); bad++; } }
  console.log(t.r, t.m.join('/'), ' engine:', show(c, r));
}
console.log('problems', bad); e.quit(); process.exit(0);
