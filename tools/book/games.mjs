// Turns Part II of the book (14 annotated games) into SAN move lists with Capablanca's notes.
import fs from 'node:fs';
import {Chess} from '../../node_modules/chess.js/dist/esm/chess.js';
import {find} from './desc.mjs';
export function games(overrides = {}) {
  const txt = fs.readFileSync(new URL('chess-fundamentals-1921.txt', import.meta.url), 'utf8').replace(/\r/g, '');
  const part = '\n' + txt;
  const out = [], problems = [];
  for (const chunk of part.split(/\n(?=GAME \d+\. )/).slice(1)) {
    const [, n, opening] = chunk.match(/^GAME (\d+)\. (.+)/);
    const event = chunk.match(/^\((.+)\)$/m)?.[1] || '';
    const [, white, black] = chunk.match(/White:\s*(.+?)\.?\s+Black:\s*(.+?)\.?\n/);
    const c = new Chess(), moves = [], notes = [];
    let stopped = null, note = [];
    const flush = () => { if (note.length && moves.length) notes[moves.length - 1] = ((notes[moves.length - 1] || '') + ' ' + note.join(' ')).trim(); note = []; };
    for (const block of chunk.replace(/\{\d+\}[ \t]*\/\*/g, '').replace(/[ \t]*\*\//g, '').replace(/\/\*/g, '').replace(/^( *)(\d+\. .+?\S)( {3,})(\d+\. )/gm, '$1$2\n        $4').split(/\n\s*\n/).slice(3)) {
      const isMoves = /^\n* {4,}\d+\.? +(\.{3,}|[A-Z])/.test(block);
      if (!isMoves) {
        const t = block.replace(/\[Illustration\]|\{\d+\}|\[\d+\]/g, '').replace(/\s+/g, ' ').replace(/_/g, '').trim();
        if (t && !/^\*|^Footnote|^\[/.test(t) && !/^White: /.test(t)) note.push(t);
        continue;
      }
      if (stopped) continue;
      for (const line of block.split('\n')) {
        const m = line.match(/^\s*(\d+)\.? +(.+)$/); if (!m || stopped) continue;
        const cols = m[2].trim().split(/\s{2,}/);
        const toks = cols.length === 1 ? cols[0].split(/(?<=[1-8]|ch) (?=(?:Kt|K|Q|R|B|P) (?:\(|-|x))/) : [cols[0], cols.slice(1).join(' ')];
        for (let tok of toks) {
          if (/^\.{3,}/.test(tok)) continue;
          if (/^(Resigns|Drawn|And )/i.test(tok)) continue;
          flush();
          const key = `${n}:${moves.length}`;
          const hit = overrides[key] ? c.moves({verbose: true}).filter(x => x.san === overrides[key]) : find(c, tok);
          if (hit.length !== 1) { stopped = `game ${n} ply ${moves.length} move ${m[1]} "${tok}" -> ${hit.map(x => x.san).join('/') || 'none'} fen ${c.fen()}`; break; }
          c.move(hit[0].san); moves.push(hit[0].san);
        }
      }
    }
    flush();
    if (stopped) problems.push(stopped);
    out.push({n: +n, opening, event, white, black, moves, notes: moves.map((_, i) => notes[i] || '')});
  }
  return {games: out, problems};
}
