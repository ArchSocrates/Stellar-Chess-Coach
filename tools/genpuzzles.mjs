import fs from 'node:fs';
import {Chess} from '../node_modules/chess.js/dist/esm/chess.js';
import {engine, val} from './uci.mjs';
const out = process.argv[2], minutes = +process.argv[3] || 10;
const e = engine(); await e.init(2);
const V = {p:1,n:3,b:3,r:5,q:9,k:100};
const mv = (c,u) => c.move({from:u.slice(0,2), to:u.slice(2,4), promotion:u[4]});
const rnd = a => a[Math.floor(Math.random()*a.length)];
const material = (c,col) => c.board().flat().filter(Boolean).reduce((s,p)=>s+(p.type==='k'?0:V[p.type])*(p.color===col?1:-1),0);
function forks(c, to, col) {
  const me = c.get(to); const enemy = col==='w'?'b':'w';
  let n = 0;
  for (const p of c.board().flat()) if (p && p.color===enemy && (V[p.type]>V[me.type] || (!c.isAttacked(p.square, enemy) && p.type!=='p')))
    if (c.attackers(p.square, col).includes(to)) n++;
  return n >= 2;
}
function pinSkewer(c, to) {
  const me = c.get(to); if (!'brq'.includes(me.type)) return null;
  const dirs = []; if (me.type!=='r') dirs.push([1,1],[1,-1],[-1,1],[-1,-1]); if (me.type!=='b') dirs.push([1,0],[-1,0],[0,1],[0,-1]);
  const f = to.charCodeAt(0)-97, r = +to[1]-1;
  for (const [df,dr] of dirs) {
    const seen = [];
    for (let i=1;i<8 && seen.length<2;i++) { const x=f+df*i,y=r+dr*i; if(x<0||x>7||y<0||y>7) break;
      const p = c.get(String.fromCharCode(97+x)+(y+1)); if (p) { if (p.color===me.color) break; seen.push(p); } }
    if (seen.length===2) { if (seen[1].type==='k'||V[seen[1].type]>V[seen[0].type]) { if (seen[0].type!=='p') return 'pin'; }
      else if (V[seen[0].type]>V[seen[1].type] && seen[1].type!=='p') return 'skewer'; }
  }
  return null;
}
const seen = new Set(); const end = Date.now()+minutes*60000; let count=0;
while (Date.now() < end) {
  const c = new Chess(); let prevEval = 0, last = null;
  for (let ply=0; ply<90 && !c.isGameOver(); ply++) {
    let res = await e.go(c.fen(), ply<8?6:8);
    let pick;
    const blunderP = ply<8 ? 0 : 0.16;
    if (ply<8) pick = rnd(res.filter(Boolean)).pv[0];
    else if (Math.random() < blunderP) { const m = rnd(c.moves({verbose:true})); pick = m.from+m.to+(m.promotion||''); }
    else pick = res[0].pv[0];
    last = mv(c, pick);
    if (ply < 9 || c.isGameOver()) continue;
    let a = await e.go(c.fen(), 8);
    if (!a[0] || val(a[0]) < 180 || (a[1] && val(a[1]) > 120 && !(a[0].mate>0 && !(a[1].mate>0)))) continue;
    a = await e.go(c.fen(), 15);
    const good = x => x[0] && ((x[0].mate>0 && x[0].mate<=4 && !(x[1]&&x[1].mate>0)) || (x[0].mate===null && x[0].cp>=220 && (!x[1] || val(x[1])<=70)));
    if (!good(a)) continue;
    const fen = c.fen(); const key = fen.split(' ')[0];
    if (seen.has(key)) continue; seen.add(key);
    const s = new Chess(fen); const col = s.turn();
    const first = a[0].pv[0];
    if (last.captured && first.slice(2,4)===last.to && V[last.captured]>=V[(s.get(first.slice(0,2))||{type:'p'}).type]-0) continue;
    const startMat = material(s,col);
    const line = []; const themes = new Set(); let cur = a; let solver = 0; let quietFirst=false, sac=false;
    while (solver < 3) {
      const u = cur[0].pv[0]; const m = mv(s,u); line.push(u); solver++;
      if (solver===1) quietFirst = !m.captured && !m.san.includes('+') && !m.promotion;
      if (m.promotion) themes.add('promotion');
      if (s.isCheckmate()) { themes.add('mate'); themes.add('mateIn'+solver); if (s.board()&&m.piece==='n'&&solver>0) {} break; }
      if (forks(s, m.to, col)) themes.add('fork');
      const ps = pinSkewer(s, m.to); if (ps && !m.captured) themes.add(ps);
      if (m.captured && solver===1 && !s.attackers(m.to, col==='w'?'b':'w').length) themes.add('hanging');
      if (s.isGameOver()) break;
      const r = await e.go(s.fen(), 12); if (!r[0]) break;
      const reply = r[0].pv[0]; const s2 = new Chess(s.fen()); mv(s2, reply);
      if (s2.isGameOver()) break;
      const n = await e.go(s2.fen(), 13);
      const mating = n[0]?.mate>0;
      const unique = n[0] && (mating ? !(n[1]&&n[1].mate>0) : (val(n[0])>=220 && (!n[1] || val(n[0])-val(n[1])>=180)));
      const settled = !mating && material(s2,col)-startMat>=2 && !n[0]?.pv[0]?.match(/^$/) && !s2.get(n[0]?.pv[0]?.slice(2,4));
      if (!unique || settled) break;
      mv(s, reply); if (material(s,col) < startMat-1) sac=true; line.push(reply); cur = n;
    }
    if (line.length%2===0) line.pop();
    if (a[0].mate>0 && !themes.has('mate')) continue;
    const sh = await e.go(fen, 3); const hard = sh[0]?.pv[0] !== first;
    const solverMoves = (line.length+1)/2;
    let rating = 550 + 260*(solverMoves-1) + (quietFirst?350:0) + (sac?300:0) + (hard?250:0) + (themes.has('hanging')?-200:0) + (themes.has('mateIn1')?-150:0) + Math.floor(Math.random()*120);
    if (!themes.size) themes.add(quietFirst?'quiet':sac?'sacrifice':'tactic');
    if (sac) themes.add('sacrifice');
    fs.appendFileSync(out, JSON.stringify({f:fen, m:line, t:[...themes], r:Math.max(400,rating)})+'\n'); count++;
    break;
  }
}
e.quit(); console.log('generated', count); process.exit(0);
