// Tiny DOM helpers and screen navigation.
import {stopVoice} from './voice.js';
import {S, save} from './store.js';
import {updateNav} from './glass.js';
export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith('on')) el[k] = v;
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false));
  return el;
}
export const btn = (label, onclick, cls = '') => h('button', {class: 'btn ' + cls, onclick}, label);
const stack = []; let cleanups = [];
export const onLeave = fn => cleanups.push(fn);
const TABS = [['home', '♟', 'Home'], ['puzzles', '🧩', 'Puzzles'], ['learn', '🎓', 'Learn'], ['history', '🔍', 'Review'], ['more', '☰', 'More']];
export const screens = {};
function show(name, arg) {
  stopVoice(); cleanups.forEach(f => f()); cleanups = [];
  document.querySelectorAll('.modal').forEach(m => m.remove());
  const app = $('#app'); app.className = 'screen-' + name; app.textContent = ''; window.scrollTo(0, 0);
  updateNav(TABS, name, go);
  screens[name](app, arg);
}
export function go(name, arg) {
  if (TABS.some(t => t[0] === name)) stack.length = 0;
  stack.push([name, arg]); show(name, arg);
}
export function replace(name, arg) { stack.pop(); go(name, arg); }
export function refresh() { show(...stack.at(-1)); }
export function back() {
  if (document.querySelector('.modal')) { document.querySelector('.modal').remove(); return true; }
  if (stack.length > 1) { stack.pop(); show(...stack.at(-1)); return true; }
  if (stack[0]?.[0] !== 'home' && stack[0]?.[0] !== 'welcome') { go('home'); return true; }
  return false;
}
/** Mutes or unmutes the spoken instructions. The 🔊 buttons beside a message still read it on demand. */
function muteButton() {
  const paint = () => { b.textContent = S.settings.voice ? '🔊' : '🔇'; b.setAttribute('aria-label', S.settings.voice ? 'Mute voice' : 'Unmute voice'); b.classList.toggle('off', !S.settings.voice); };
  const b = h('button', {class: 'mute', onclick: () => { S.settings.voice = !S.settings.voice; if (!S.settings.voice) stopVoice(); save(); paint(); }});
  paint(); return b;
}
export const header = (title, right) => h('header', {class: 'top'},
  h('button', {class: 'back', onclick: () => back(), 'aria-label': 'Back'}, '←'), h('h1', {}, title), h('div', {class: 'right'}, right || '', muteButton()));
export function modal(title, body, buttons) {
  const m = h('div', {class: 'modal'}, h('div', {class: 'card'}, h('h2', {}, title), body,
    ...buttons.map(([label, fn, cls]) => btn(label, () => { m.remove(); fn && fn(); }, cls))));
  document.body.append(m); return m;
}
