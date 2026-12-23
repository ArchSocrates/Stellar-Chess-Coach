// Tiny DOM helpers and screen navigation.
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
  cleanups.forEach(f => f()); cleanups = [];
  document.querySelectorAll('.modal').forEach(m => m.remove());
  const app = $('#app'); app.className = 'screen-' + name; app.textContent = ''; window.scrollTo(0, 0);
  const nav = $('#nav'); nav.hidden = !TABS.some(t => t[0] === name);
  nav.textContent = ''; nav.append(...TABS.map(([id, icon, label]) =>
    h('button', {class: id === name ? 'on' : '', onclick: () => go(id)}, h('b', {}, icon), h('span', {}, label))));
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
export const header = (title, right) => h('header', {class: 'top'},
  h('button', {class: 'back', onclick: () => back(), 'aria-label': 'Back'}, '←'), h('h1', {}, title), h('div', {class: 'right'}, right || ''));
export function modal(title, body, buttons) {
  const m = h('div', {class: 'modal'}, h('div', {class: 'card'}, h('h2', {}, title), body,
    ...buttons.map(([label, fn, cls]) => btn(label, () => { m.remove(); fn && fn(); }, cls))));
  document.body.append(m); return m;
}
