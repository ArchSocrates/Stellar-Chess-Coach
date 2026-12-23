import {Chess} from '../vendor/chess.js';
import {S} from './store.js';
import {sound} from './sound.js';

let spriteLoaded;
export function loadSprite() {
  return spriteLoaded ||= fetch('vendor/pieces.svg').then(r => r.text()).then(t => {
    const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = t.slice(t.indexOf('<svg')); document.body.prepend(d);
  });
}
export const pieceSVG = (color, type) => `<svg viewBox="0 0 40 40" class="pc"><use href="#${color}${type}"/></svg>`;
const FILES = 'abcdefgh';

/** Interactive board. onMove({from,to,promotion}) is called for legal user moves. */
export class Board {
  constructor(el, {orientation = 'w', onMove = null} = {}) {
    this.el = el; this.orientation = orientation; this.onMove = onMove;
    this.fen = new Chess().fen(); this.sel = null; this.last = null; this.arrows = []; this.marks = {};
    this.movable = 'both'; // 'w' | 'b' | 'both' | null
    el.classList.add('board', 'theme-' + S.settings.theme);
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.move(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', () => { this.drag = null; this.render(); });
    this.render();
  }
  set(fen, {last = null, arrows = [], marks = {}, movable} = {}) {
    const key = last ? last.from + last.to + fen : '';
    this.slide = !!key && key !== this.slid && !this.dropped; this.slid = key; this.dropped = false;
    this.fen = fen; this.last = last; this.arrows = arrows; this.marks = marks;
    if (movable !== undefined) this.movable = movable;
    this.sel = null; this.drag = null; this.closePromo(); this.render();
  }
  xy(sq) {
    const f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
    return this.orientation === 'w' ? [f, 7 - r] : [7 - f, r];
  }
  squareAt(e) {
    const b = this.el.getBoundingClientRect();
    const x = Math.floor((e.clientX - b.left) / b.width * 8), y = Math.floor((e.clientY - b.top) / b.height * 8);
    if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    return this.orientation === 'w' ? FILES[x] + (8 - y) : FILES[7 - x] + (y + 1);
  }
  canPick(sq) {
    const c = new Chess(this.fen, {skipValidation: true}), p = c.get(sq);
    return !!p && !!this.movable && p.color === c.turn() && (this.movable === 'both' || this.movable === p.color);
  }
  targets(from) { return new Chess(this.fen).moves({square: from, verbose: true}); }
  down(e) {
    if (this.promoEl) return;
    const sq = this.squareAt(e); if (!sq) return;
    if (this.sel && sq !== this.sel && this.targets(this.sel).some(m => m.to === sq)) return this.attempt(this.sel, sq);
    if (this.canPick(sq)) {
      const was = this.sel === sq; this.sel = sq; this.drag = {sq, was, x: e.clientX, y: e.clientY, moved: false};
      try { this.el.setPointerCapture(e.pointerId); } catch {}
    } else { if (this.sel && this.sel !== sq) sound.illegal(); this.sel = null; }
    this.render();
  }
  move(e) {
    const d = this.drag; if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
    d.moved = true;
    const node = this.el.querySelector(`[data-p="${d.sq}"]`); if (!node) return;
    const b = this.el.getBoundingClientRect(), s = b.width / 8;
    node.style.left = (e.clientX - b.left - s / 2) / b.width * 100 + '%';
    node.style.top = (e.clientY - b.top - s * .8) / b.height * 100 + '%';
    node.classList.add('dragging');
  }
  up(e) {
    const d = this.drag; if (!d) return; this.drag = null;
    const sq = this.squareAt(e);
    if (d.moved && sq && sq !== d.sq) {
      if (this.targets(d.sq).some(m => m.to === sq)) { this.dropped = true; return this.attempt(d.sq, sq); }
      sound.illegal();
    }
    if (!d.moved && d.was) this.sel = null;
    this.render();
  }
  attempt(from, to) {
    const ms = this.targets(from).filter(m => m.to === to);
    this.sel = null; this.drag = null;
    if (ms.length > 1 && !S.settings.autoQueen) return this.askPromo(from, to, ms[0].color);
    this.render(); this.onMove && this.onMove({from, to, promotion: ms.length > 1 ? 'q' : undefined});
  }
  askPromo(from, to, color) {
    const d = this.promoEl = document.createElement('div'); d.className = 'promo';
    for (const t of 'qrbn') {
      const b = document.createElement('button'); b.innerHTML = pieceSVG(color, t);
      b.onpointerdown = e => { e.stopPropagation(); this.closePromo(); this.onMove && this.onMove({from, to, promotion: t}); };
      d.append(b);
    }
    d.onpointerdown = e => { e.stopPropagation(); this.closePromo(); this.render(); };
    this.el.append(d);
  }
  closePromo() { this.promoEl?.remove(); this.promoEl = null; }
  render() {
    const c = new Chess(this.fen, {skipValidation: true});
    const pos = sq => { const [x, y] = this.xy(sq); return `left:${x * 12.5}%;top:${y * 12.5}%`; };
    let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const f = this.orientation === 'w' ? x : 7 - x, r = this.orientation === 'w' ? 8 - y : y + 1;
      const light = (f + r) % 2 === 0;
      h += `<div class="sq ${light ? 'l' : 'd'}" data-sq="${FILES[f]}${r}" style="left:${x * 12.5}%;top:${y * 12.5}%">`;
      if (S.settings.coords && x === 0) h += `<i class="rank">${r}</i>`;
      if (S.settings.coords && y === 7) h += `<i class="file">${FILES[f]}</i>`;
      h += '</div>';
    }
    for (const sq of [this.last?.from, this.last?.to, this.sel].filter(Boolean)) h += `<div class="hl" style="${pos(sq)}"></div>`;
    for (const [sq, cls] of Object.entries(this.marks)) h += `<div class="mark ${cls}" style="${pos(sq)}"></div>`;
    if (c.inCheck()) {
      const k = c.board().flat().find(p => p && p.type === 'k' && p.color === c.turn());
      if (k) h += `<div class="check" style="${pos(k.square)}"></div>`;
    }
    for (const p of c.board().flat()) if (p) h += `<div class="piece" data-p="${p.square}" style="${pos(p.square)}">${pieceSVG(p.color, p.type)}</div>`;
    if (this.sel && S.settings.legal) for (const m of this.targets(this.sel)) h += `<div class="${m.captured ? 'ring' : 'dot'}" style="${pos(m.to)}"></div>`;
    if (this.arrows.length) {
      h += '<svg class="arrows" viewBox="0 0 8 8">';
      for (const a of this.arrows) {
        const [x1, y1] = this.xy(a.from).map(v => v + .5), [x2, y2] = this.xy(a.to).map(v => v + .5);
        const an = Math.atan2(y2 - y1, x2 - x1), ex = x2 - .35 * Math.cos(an), ey = y2 - .35 * Math.sin(an);
        const head = [[x2, y2], [ex + .25 * Math.sin(an), ey - .25 * Math.cos(an)], [ex - .25 * Math.sin(an), ey + .25 * Math.cos(an)]];
        h += `<g class="${a.color || 'green'}"><line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}"/><polygon points="${head.join(' ')}"/></g>`;
      }
      h += '</svg>';
    }
    if (this.badge) {
      const [x, y] = this.xy(this.badge.sq);
      h += `<i class="badge onboard ${this.badge.cls}" style="left:${Math.min(94, x * 12.5 + 8.5)}%;top:${Math.max(0, y * 12.5 - 2)}%">${this.badge.icon}</i>`;
    }
    this.el.innerHTML = h;
    if (this.slide && this.last) {
      this.slide = false;
      const [x1, y1] = this.xy(this.last.from), [x2, y2] = this.xy(this.last.to);
      this.el.querySelector(`[data-p="${this.last.to}"]`)?.animate(
        [{transform: `translate(${(x1 - x2) * 100}%, ${(y1 - y2) * 100}%)`}, {transform: 'none'}], {duration: 190, easing: 'cubic-bezier(.25,.8,.3,1)'});
    }
  }
}
