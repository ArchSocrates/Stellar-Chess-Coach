// The coach who talks you through each move before you make it.
import {Chess} from '../vendor/chess.js';
import {analyze, score} from './engine.js';
import {hanging, describe, parse, sanLine, winPct, NAME} from './coach.js';

const its = s => s.replace(/your position/g, 'the position').replace(/your /g, 'its ');
const list = a => a.map(p => `${NAME[p.type]} on ${p.square}`).join(' and ');
function phase(c, ply) {
  const heavy = c.board().flat().filter(p => p && !'pk'.includes(p.type)).length;
  if (ply < 20 && heavy > 10) return ['Opening', 'Aim: hold the centre, develop knights and bishops, then castle.'];
  if (heavy <= 6) return ['Endgame', 'Aim: bring your king into the game and push passed pawns.'];
  return ['Middlegame', 'Aim: improve your worst piece, watch both kings, and look for loose pieces.'];
}
/** Everything the coach wants to say before the player moves. */
export async function guidance(fen, history) {
  const c = new Chess(fen), me = c.turn(), them = me === 'w' ? 'b' : 'w';
  const res = await analyze({fen, depth: 12, multipv: 3});
  const [name, aim] = phase(c, history.length);
  const steps = [];
  const last = history.at(-1);
  if (c.inCheck()) steps.push('You are in check. You must move the king, block, or take the checking piece.');
  else if (last) steps.push(`Their last move, ${last.san}, ${its(describe(last.before, last.from + last.to + (last.promotion || '')))}. Always ask why they played it.`);
  const danger = hanging(c, me), loose = hanging(c, them);
  steps.push(danger.length ? `Safety first: your ${list(danger.slice(0, 2))} can be taken. Deal with that.` : 'Safety check: none of your pieces are loose right now.');
  if (loose.length) steps.push(`Opportunity: look hard at their ${list(loose.slice(0, 2))}.`);
  const top = score(res.lines[0]);
  const ideas = res.lines.filter(l => winPct(top) - winPct(score(l)) < 10).map(l => ({
    u: l.pv[0], san: sanLine(fen, [l.pv[0]], 1), text: its(describe(fen, l.pv[0])), line: sanLine(fen, l.pv, 4)
  }));
  const best = ideas[0];
  return {
    phase: name, aim, steps, ideas,
    speech: `${steps.join(' ')} ${aim} I suggest ${best.san}. It ${best.text}.`,
    marks: Object.fromEntries([...danger.map(p => [p.square, 'danger']), ...loose.map(p => [p.square, 'target'])]),
    arrow: parse(best.u)
  };
}
