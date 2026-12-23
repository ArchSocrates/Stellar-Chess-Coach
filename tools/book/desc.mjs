// Reads the English descriptive notation used in Chess Fundamentals ("Kt - K B 3", "R x P ch").
const FILE = {QR: 'a', QKT: 'b', QB: 'c', Q: 'd', K: 'e', KB: 'f', KKT: 'g', KR: 'h', R: 'ah', KT: 'bg', B: 'cf'};
const TYPE = {K: 'k', Q: 'q', R: 'r', B: 'b', KT: 'n', P: 'p'};
export const clean = s => s.replace(/dis\.?\s*ch|dbl\.?\s*ch|ch\b|mate|[!?.,;]/gi, ' ').replace(/\s+/g, ' ').trim();

export function find(chess, token) {
  const check = /\bch\b|mate/i.test(token);
  let s = clean(token).replace(/\bbest\b/i, '').trim();
  const moves = chess.moves({verbose: true}), me = chess.turn();
  let list;
  if (/^(O\s*-\s*O\s*-\s*O|Castles\s*\(?Q)/i.test(s)) list = moves.filter(m => m.san.startsWith('O-O-O'));
  else if (/^(O\s*-\s*O|Castles)/i.test(s)) list = moves.filter(m => /^O-O(?!-O)/.test(m.san));
  else {
    const promo = s.match(/\(\s*(Q|R|B|Kt)\s*\)\s*$/i)?.[1]; if (promo) s = s.replace(/\([^)]*\)\s*$/, '');
    let from = '';
    s = s.replace(/\(([^)]*)\)/, (_, q) => { from = q; return ''; }).toUpperCase().replace(/\s+/g, '');
    const m = s.match(/^([QK]?)([QK]?(?:R|KT|B)P|KT|K|Q|R|B|P)(-|X)(.+)$/) || s.match(/^()(KT|K|Q|R|B|P)(-|X)(.+)$/);
    if (!m) return [];
    let [, side, piece, op, dest] = m;
    let pawnFile = '';
    if (piece.length > 1 && piece.endsWith('P')) { pawnFile = piece.slice(0, -1); piece = 'P'; }
    else if (side && piece === 'P') { pawnFile = side; side = ''; }
    if (!TYPE[piece]) return [];
    list = moves.filter(x => x.piece === TYPE[piece]);
    if (pawnFile) list = list.filter(x => (FILE[pawnFile] || '').includes(x.from[0]));
    if (op === '-') {
      const d = dest.match(/^([A-Z]*?)([1-8])$/); if (!d || !FILE[d[1]]) return [];
      const rank = me === 'w' ? +d[2] : 9 - +d[2];
      list = list.filter(x => !x.captured && FILE[d[1]].includes(x.to[0]) && +x.to[1] === rank);
    } else {
      const t = dest.match(/^([QK]?(?:R|KT|B)?)(KT|K|Q|R|B|P)$/) || dest.match(/^()(KT|K|Q|R|B|P)$/);
      if (!t) return [];
      const [, q, victim] = t;
      list = list.filter(x => x.captured === TYPE[victim]);
      if (q) { const f = list.filter(x => (FILE[q] || (q === 'Q' ? 'abcd' : 'efgh')).includes(x.to[0])); list = f; }
    }
    if (promo) list = list.filter(x => x.promotion === TYPE[promo.toUpperCase()]);
    else list = list.filter(x => !x.promotion || x.promotion === 'q');
    const sideFiles = q => q === 'Q' ? 'abcd' : 'efgh';
    if (list.length > 1 && from) { const q = from.toUpperCase().replace(/\s+/g, ''), f = list.filter(x => FILE[q]?.includes(x.from[0]) || q.endsWith(x.from[1])); if (f.length) list = f; }
    if (list.length > 1 && side) { const f = list.filter(x => sideFiles(side).includes(x.from[0])); if (f.length) list = f; }
  }
  if (list.length > 1) { const f = list.filter(x => /[+#]/.test(x.san) === check); if (f.length) list = f; }
  return list;
}
