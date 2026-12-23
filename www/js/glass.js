// Liquid glass behaviour: a lens that flows between tabs, light that follows your finger, soft taps.
import {S} from './store.js';
import {sound} from './sound.js';
const calm = () => S.settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
let nav, lens, tabs, current = -1, open;

export function updateNav(TABS, name, go) {
  nav = document.getElementById('nav'); tabs = TABS; open = go;
  const i = TABS.findIndex(t => t[0] === name);
  nav.hidden = i < 0; if (i < 0) return;
  if (!lens) build();
  nav.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
  const from = current; current = i;
  lens.style.transform = `translateX(${i * 100}%)`;
  if (from >= 0 && from !== i && !calm()) {
    const mid = (from + i) / 2, stretch = 1 + Math.min(.9, Math.abs(i - from) * .32);
    lens.classList.add('moving');
    lens.animate([
      {transform: `translateX(${from * 100}%) scale(1,1)`},
      {transform: `translateX(${mid * 100}%) scale(${stretch},.82)`, offset: .42},
      {transform: `translateX(${i * 100}%) scale(.92,1.1)`, offset: .78},
      {transform: `translateX(${i * 100}%) scale(1,1)`}
    ], {duration: 480, easing: 'cubic-bezier(.3,.7,.3,1)'}).onfinish = () => lens.classList.remove('moving');
  }
}
function build() {
  nav.textContent = '';
  lens = document.createElement('i'); lens.className = 'lens';
  nav.append(...tabs.map(([id, icon, label]) => {
    const b = document.createElement('button');
    b.innerHTML = `<b>${icon}</b><span>${label}</span>`;
    b.onclick = () => { if (dragged) return; sound.swish(); open(id); };
    return b;
  }), lens);
  // Hold and slide along the bar: the lens follows your finger like a drop of liquid.
  let start = null, lastX = 0, dragged = false;
  const at = e => { const r = nav.getBoundingClientRect(), w = (r.width - 12) / tabs.length; return Math.max(0, Math.min(tabs.length - 1, (e.clientX - r.left - 6) / w - .5)); };
  nav.addEventListener('pointerdown', e => { start = lastX = e.clientX; dragged = false; });
  nav.addEventListener('pointermove', e => {
    if (start === null || (!dragged && Math.abs(e.clientX - start) < 12)) return;
    if (!dragged) { dragged = true; try { nav.setPointerCapture(e.pointerId); } catch {} lens.classList.add('moving', 'held'); }
    const speed = Math.min(.45, Math.abs(e.clientX - lastX) / 40); lastX = e.clientX;
    lens.style.transform = `translateX(${at(e) * 100}%) scale(${1.12 + speed},${1.22 - speed / 2})`;
  });
  const end = e => {
    if (start === null) return; start = null;
    if (!dragged) return;
    const i = Math.round(at(e)); lens.classList.remove('moving', 'held'); current = i;
    sound.swish(); open(tabs[i][0]);
    setTimeout(() => dragged = false, 0);
  };
  nav.addEventListener('pointerup', end); nav.addEventListener('pointercancel', end);
}

/** A rounded-lens displacement map: pixels near the rim bend inwards, like the edge of thick glass. */
function lensMap(size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = x / (size - 1) * 2 - 1, ny = y / (size - 1) * 2 - 1;
    const d = Math.min(1, (nx ** 4 + ny ** 4) ** .25), bend = d ** 5, i = (y * size + x) * 4;
    img.data[i] = 128 - nx * bend * 127; img.data[i + 1] = 128 - ny * bend * 127; img.data[i + 2] = 128; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c.toDataURL();
}
export function initGlass() {
  document.body.classList.toggle('calm', !!S.settings.calm);
  const holder = document.createElement('div'); holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  holder.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><filter id="liquid" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
    <feImage href="${lensMap()}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map"/>
    <feDisplacementMap in="SourceGraphic" in2="map" scale="0.45" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  document.body.append(holder);
  // Light gathers where the glass is touched, and every button answers with a soft tap.
  addEventListener('pointerdown', e => {
    const el = e.target.closest?.('.btn, .tile, .lesson, .banner, .cards .card, .grow');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--x', `${e.clientX - r.left}px`); el.style.setProperty('--y', `${e.clientY - r.top}px`);
    sound.tap();
  }, true);
}
