import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const SF = process.env.SF || path.join(here, '../node_modules/stockfish/bin/stockfish-18-lite-single.js');
export function engine() {
  const p = spawn('node', [SF]);
  let buf = '', waiter = null, lines = [];
  p.stdout.on('data', d => {
    buf += d; let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); lines.push(l);
      if (waiter && waiter.re.test(l)) { const w = waiter; waiter = null; const out = lines; lines = []; w.res(out); }
    }
  });
  const wait = re => new Promise(res => { waiter = {re, res}; });
  const send = s => p.stdin.write(s + '\n');
  return {
    async init(mpv = 2) { const w = wait(/^uciok/); send('uci'); await w; send(`setoption name MultiPV value ${mpv}`); },
    async go(fen, depth) {
      const w = wait(/^bestmove/); send('position fen ' + fen); send('go depth ' + depth);
      const out = await w; const res = [];
      for (const l of out) {
        const m = l.match(/ depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+)( lowerbound| upperbound)? .* pv (.+)$/);
        if (m) res[m[2] - 1] = {cp: m[3] === 'cp' ? +m[4] : null, mate: m[3] === 'mate' ? +m[4] : null, pv: m[6].split(' ')};
      }
      return res;
    },
    quit() { send('quit'); }
  };
}
export const val = r => r.mate !== null && r.mate !== undefined ? (r.mate > 0 ? 10000 - r.mate : -10000 - r.mate) : r.cp;
