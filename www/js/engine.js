// Stockfish in a web worker. Requests are queued so only one search runs at a time.
let worker, ready, listener = () => {};
const queue = []; let busy = false, current = null;
function start() {
  if (ready) return ready;
  worker = new Worker('vendor/stockfish-18-lite-single.js');
  worker.onmessage = e => String(e.data).split('\n').forEach(l => listener(l));
  ready = new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('engine timeout')), 30000);
    listener = l => { if (l === 'uciok') { clearTimeout(t); res(); } };
    worker.postMessage('uci');
  });
  return ready;
}
function search({fen, depth, movetime, multipv = 1, elo}) {
  return new Promise(resolve => {
    const lines = [];
    listener = l => {
      if (l.startsWith('info ')) {
        const m = l.match(/ multipv (\d+) score (cp|mate) (-?\d+)(?! *(?:lower|upper)bound).* pv (.+)$/);
        if (m) lines[m[1] - 1] = {cp: m[2] === 'cp' ? +m[3] : null, mate: m[2] === 'mate' ? +m[3] : null, pv: m[4].trim().split(' ')};
      } else if (l.startsWith('bestmove')) {
        resolve({best: l.split(' ')[1], lines: lines.filter(Boolean)});
      }
    };
    worker.postMessage('setoption name MultiPV value ' + multipv);
    worker.postMessage('setoption name UCI_LimitStrength value ' + (elo ? 'true' : 'false'));
    if (elo) worker.postMessage('setoption name UCI_Elo value ' + elo);
    worker.postMessage('position fen ' + fen);
    worker.postMessage(movetime ? `go movetime ${movetime}` : `go depth ${depth || 12}`);
  });
}
async function pump() {
  if (busy) return; busy = true;
  while (queue.length) {
    current = queue.shift();
    try { await start(); current.resolve(await search(current.opts)); }
    catch (err) { ready = null; if (worker) worker.terminate(); current.reject(err); }
  }
  current = null; busy = false;
}
export function analyze(opts) {
  return new Promise((resolve, reject) => { queue.push({opts, resolve, reject}); pump(); });
}
/** Score in centipawns from the side to move; mates map to large values. */
export const score = l => !l ? 0 : l.mate !== null ? (l.mate > 0 ? 10000 - l.mate * 10 : -10000 - l.mate * 10) : l.cp;
