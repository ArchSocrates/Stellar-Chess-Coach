// All sounds are synthesised on the fly: wooden piece clacks, chimes and glass taps.
import {S} from './store.js';
let ctx, out, noise;
export function setContext(c) { ctx = c; out = noise = null; } // used by the sound preview tool
function audio() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended' && ctx.resume && ctx.constructor.name === 'AudioContext') ctx.resume();
  if (!out) {
    out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6;
    const master = ctx.createGain(); master.gain.value = .65; out.connect(master); master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * .25, ctx.sampleRate);
    const d = noise.getChannelData(0); let seed = 7;
    for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; }
  }
  return ctx;
}
function env(t, vol, dur, attack = .002) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  g.connect(out); return g;
}
function osc(freq, t, dur, vol, type = 'sine', to) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(env(t, vol, dur)); o.start(t); o.stop(t + dur + .02);
}
function burst(freq, q, t, dur, vol) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise;
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  s.connect(f).connect(env(t, vol, dur, .001)); s.start(t); s.stop(t + dur + .02);
}
/** A wooden piece landing on a wooden board. */
function clack(t, pitch = 1, level = 1) {
  const vol = level * 1.7;
  burst(2100 * pitch, 1.4, t, .045, 1.1 * vol);
  burst(620 * pitch, 5, t, .09, 1.2 * vol);
  osc(190 * pitch, t, .085, .45 * vol, 'sine', 120 * pitch);
}
const bell = (f, t, dur = .5, vol = .2) => { osc(f, t, dur, vol); osc(f * 2.76, t, dur * .5, vol * .25); };
const play = fn => (...a) => { if (!S.settings.sound) return; try { fn(audio().currentTime + .005, ...a); } catch {} };

export const sound = {
  move: play((t, mine = true) => clack(t, mine ? 1 : .86)),
  capture: play(t => { clack(t, 1.25, 1.15); clack(t + .045, .8, .9); burst(3800, .8, t, .09, .5); }),
  castle: play(t => { clack(t, 1.05); clack(t + .13, .9); }),
  check: play(t => { clack(t, 1.1); bell(988, t + .03, .28, .22); bell(1319, t + .09, .3, .18); }),
  promote: play(t => { clack(t); [523, 659, 784, 1047].forEach((f, i) => bell(f, t + .06 + i * .06, .35, .15)); }),
  illegal: play(t => { osc(150, t, .09, .3, 'square', 110); osc(150, t + .11, .1, .25, 'square', 100); }),
  good: play(t => { bell(784, t, .3); bell(1175, t + .1, .5); }),
  bad: play(t => { osc(233, t, .18, .25, 'triangle', 200); osc(165, t + .16, .35, .3, 'triangle', 130); }),
  start: play(t => { bell(523, t, .35, .16); bell(784, t + .11, .5, .18); clack(t + .26, .9, .7); }),
  win: play(t => [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, t + i * .1, .7, .18))),
  lose: play(t => [440, 370, 311, 233].forEach((f, i) => bell(f, t + i * .16, .6, .18))),
  draw: play(t => { bell(587, t, .5); bell(587, t + .22, .7); }),
  lowtime: play(t => { bell(1500, t, .12, .3); bell(1500, t + .15, .12, .3); }),
  tap: play(t => { osc(1900, t, .035, .09, 'sine', 1300); }),
  swish: play(t => { osc(500, t, .16, .07, 'sine', 1100); })
};
export function moveSound(m, chess, mine = true) {
  if (chess.inCheck()) sound.check();
  else if (m.promotion) sound.promote();
  else if (m.captured) sound.capture();
  else if (m.san.startsWith('O-O')) sound.castle();
  else sound.move(mine);
}
