// Everything stays on the device (localStorage inside the app's private storage).
const KEY = 'stellar.v1';
const fresh = () => ({
  name: 'Player', placed: false, level: 0,
  ratings: {bullet: 600, blitz: 600, rapid: 600, daily: 600, puzzle: 600},
  counts: {bullet: 0, blitz: 0, rapid: 0, daily: 0, puzzle: 0},
  games: [], current: null, lessons: {}, solved: [], mistakes: [],
  weak: {}, streak: {days: 0, last: ''}, rushBest: 0,
  settings: {sound: true, voice: true, voiceRate: 1, calm: false, theme: 'green', coords: true, legal: true, autoQueen: false},
  tc: {base: 600, inc: 0, days: 0}
});
let data;
try { data = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { data = fresh(); }
data.settings = {...fresh().settings, ...data.settings}; // settings added by newer versions get their defaults
export const S = data;
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { // storage full: drop the oldest games and retry
    S.games = S.games.slice(0, Math.max(20, S.games.length >> 1));
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  }
}
export function reset() { localStorage.removeItem(KEY); location.hash = ''; location.reload(); }
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function touchStreak() {
  const t = today(); if (S.streak.last === t) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  S.streak.days = S.streak.last === today(y) ? S.streak.days + 1 : 1;
  S.streak.last = t; save();
}
export function updateRating(cat, opp, result) {
  const mine = S.ratings[cat], k = S.counts[cat] < 15 ? 48 : 24;
  const exp = 1 / (1 + 10 ** ((opp - mine) / 400));
  S.ratings[cat] = Math.max(100, Math.round(mine + k * (result - exp)));
  S.counts[cat]++; save();
  return S.ratings[cat] - mine;
}
