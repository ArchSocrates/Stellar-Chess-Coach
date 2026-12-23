// Spoken instructions. On Android the app's native text-to-speech is used (WebView has no speech of its own).
import {S} from './store.js';
const PIECE = {K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight'};
const SAN = /(?<![A-Za-z])(O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?|[a-h][1-8](?:=[QRBN])?)([+#]*)(?![A-Za-z0-9])/g;
/** Chess notation read the way a person would say it: "Nxc7+" is "knight takes c 7, check". */
export function speakable(text) {
  return String(text).replace(SAN, (_, move, end) => {
    let s;
    if (move === 'O-O') s = 'castles king side';
    else if (move === 'O-O-O') s = 'castles queen side';
    else {
      const [body, promo] = move.split('=');
      const piece = PIECE[body[0]] || '';
      const rest = piece ? body.slice(1) : body;
      const to = rest.slice(-2), from = rest.slice(0, -2).replace('x', '');
      const sq = `${to[0].toUpperCase()} ${to[1]}`;
      s = [piece, from.toUpperCase(), rest.includes('x') ? 'takes' : piece ? 'to' : '', sq].filter(Boolean).join(' ');
      if (promo) s += `, promotes to ${PIECE[promo]}`;
    }
    return s + (end.includes('#') ? ', checkmate' : end ? ', check' : '');
  }).replace(/\b([a-h])([1-8])\b/g, (_, f, r) => `${f.toUpperCase()} ${r}`)
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF]/gu, '').replace(/\n+/g, '. ').replace(/…/g, '.');
}
const native = () => window.StellarVoice;
export const voiceAvailable = () => native() ? native().available() : 'speechSynthesis' in window;
export function stopVoice() { try { native() ? native().stop() : window.speechSynthesis?.cancel(); } catch {} }
export function speak(text, force = false) {
  if (!force && !S.settings.voice) return;
  const t = speakable(text); if (!t.trim()) return;
  try {
    if (native()) return native().speak(t, S.settings.voiceRate || 1);
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = S.settings.voiceRate || 1; speechSynthesis.speak(u);
  } catch {}
}
