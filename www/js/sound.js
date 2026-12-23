import {S} from './store.js';
let ctx;
function tone(freq, dur, type = 'triangle', vol = .25, when = 0) {
  if (!S.settings.sound) return;
  try {
    ctx = ctx || new AudioContext(); ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + when;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  } catch {}
}
export const sound = {
  move: () => tone(210, .08),
  capture: () => { tone(160, .1, 'square', .15); tone(320, .06); },
  check: () => tone(660, .15, 'square', .12),
  good: () => { tone(520, .12); tone(780, .18, 'triangle', .25, .1); },
  bad: () => tone(130, .25, 'sawtooth', .15),
  end: () => { tone(440, .15); tone(330, .15, 'triangle', .25, .15); tone(220, .3, 'triangle', .25, .3); }
};
export function moveSound(m, chess) { chess.inCheck() ? sound.check() : m.captured ? sound.capture() : sound.move(); }
