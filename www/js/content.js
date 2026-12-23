// Lessons. A step either shows a position (`text`) or asks for moves (`line`).
// In `line`, moves are SAN; the learner plays the first, third, … and the reply is automatic.
const O = (id, title, side, intro, line, notes) => ({id, title, cat: 'Openings', side, level: notes.level || 1,
  steps: [{text: intro}, {line: line.split(' '), prompt: `Play the ${title} as ${side === 'w' ? 'White' : 'Black'}.`, notes: notes.moves || {}, done: notes.done}]});
const P = (fen, prompt, line, done, extra = {}) => ({fen, prompt, line: line.split(' '), done, ...extra});
const L = (id, title, cat, level, ...steps) => ({id, title, cat, level, steps});

export const LESSONS = [
  L('pieces', 'How to win material', 'Basics', 0,
    {text: 'Every piece has a value: pawn 1, knight 3, bishop 3, rook 5, queen 9. Before each move ask: what can be captured, by me and by my opponent?'},
    P('4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1', 'Black left a rook undefended. Take it.', 'Qxd5', 'Free pieces are the most common way games are decided.'),
    P('4k3/8/8/3n4/4P3/8/8/4K3 w - - 0 1', 'The cheapest attacker is usually the best one. Win the knight.', 'exd5', 'A pawn captured a piece worth three pawns.')),
  L('mate1', 'Checkmate basics', 'Basics', 0,
    {text: 'Checkmate means the king is attacked and cannot move, block, or capture the attacker.'},
    P('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', 'The back rank is weak. Mate in one.', 'Re8#', 'The king is boxed in by its own pawns.'),
    P('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'The famous Scholar\u2019s Mate. Finish it.', 'Qxf7#', 'f7 is only defended by the king at the start of a game.'),
    P('7k/8/6K1/8/8/8/8/1Q6 w - - 0 1', 'King and queen working together. Mate in one.', 'Qb8#', 'Your king takes away the escape squares.')),

  O('italian', 'Italian Game', 'w', 'Develop quickly and aim your bishop at f7, Black\u2019s weakest square.', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', {moves: {e4: 'Grab the centre and free the bishop and queen.', Nf3: 'Develop with a threat on e5.', Bc4: 'Eyes on f7.', c3: 'Prepares d4.', d3: 'Solid: protects e4.', 'O-O': 'King safe, rook ready.'}, done: 'This calm setup is called the Giuoco Pianissimo.'}),
  O('ruy', 'Ruy Lopez', 'w', 'Put pressure on the knight that defends e5.', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O', {level: 2, moves: {Bb5: 'Pins down the defender of e5.', Ba4: 'Keep the pressure.', Re1: 'Now e4 is protected and Bxc6 becomes a real threat.', c3: 'Builds toward d4.'}}),
  O('qg', 'Queen\u2019s Gambit', 'w', 'Offer the c-pawn to pull Black\u2019s d-pawn away from the centre.', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4', {level: 2, moves: {c4: 'Not a true gambit: you can win the pawn back.', Bg5: 'Pins the knight.', e3: 'Opens the bishop and supports d4.'}}),
  O('london', 'London System', 'w', 'One reliable setup you can play against almost anything.', 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3', {moves: {Bf4: 'Bishop out before closing it in with e3.', c3: 'The pawn triangle c3-d4-e3.', Bg3: 'Keep your good bishop.'}}),
  O('sicilian', 'Sicilian Defence', 'b', 'Fight for d4 from the side and create an unbalanced game.', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', {level: 2, moves: {c5: 'Controls d4 without copying White.', cxd4: 'Trade a wing pawn for a centre pawn.', a6: 'The Najdorf: stops pieces landing on b5.'}}),
  O('french', 'French Defence', 'b', 'Build a solid chain, then hit White\u2019s centre with c5.', 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6', {moves: {e6: 'Prepares d5.', c5: 'Attack the base of the pawn chain.', Qb6: 'More pressure on d4 and b2.'}}),
  O('caro', 'Caro-Kann Defence', 'b', 'As solid as the French, but your light bishop gets out.', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6', {moves: {c6: 'Supports d5.', Bf5: 'The bishop escapes before e6.'}}),
  O('kid', 'King\u2019s Indian Defence', 'b', 'Let White take the centre, then strike it.', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5', {level: 2, moves: {Bg7: 'The bishop rakes the long diagonal.', e5: 'The counter-strike.'}}),

  L('fork', 'The fork', 'Tactics', 1,
    {text: 'A fork attacks two or more things at once. Your opponent can only save one. Knights are the best forkers.'},
    P('r3k3/pp3ppp/8/3N4/8/8/PP3PPP/4K3 w - - 0 1', 'Fork the king and rook.', 'Nc7+ Kd7 Nxa8', 'Check first: the king has to move, then you collect.'),
    P('4k3/8/8/3r1n2/8/5P2/4P3/4K3 w - - 0 1', 'Even a pawn can fork.', 'e4 Rd4 exf5', 'The pawn hit both, and only one could escape.')),
  L('pin', 'The pin', 'Tactics', 1,
    {text: 'A pinned piece cannot move without exposing something more valuable behind it. Attack pinned pieces again and again.'},
    P('4k3/p7/2n5/8/3P4/8/P7/4KB2 w - - 0 1', 'Pin the knight to the king.', 'Bb5', 'The knight is frozen. Next comes the capture.'),
    P('3qk3/pp3ppp/5n2/6B1/4P3/2N5/PP3PPP/3QK3 w - - 0 1', 'The knight is pinned to the queen. Attack it with a pawn.', 'e5', 'A pinned piece cannot run away.')),
  L('skewer', 'The skewer', 'Tactics', 1,
    {text: 'A skewer is a pin in reverse: the valuable piece is in front and must move, leaving the one behind.'},
    P('4q3/8/8/4k3/8/8/8/R4K2 w - - 0 1', 'Skewer the king and queen.', 'Re1+ Kd5 Rxe8', 'The king stepped aside and the queen fell.')),
  L('discovered', 'Discovered attack', 'Tactics', 2,
    {text: 'Move one piece to uncover an attack from another. Two threats appear with one move.'},
    P('3q2k1/6pp/8/8/8/3B4/8/3R2K1 w - - 0 1', 'Move the bishop with check and win the queen.', 'Bxh7+ Kxh7 Rxd8', 'Look at what stands behind your pieces.')),
  L('backrank', 'Back rank mate', 'Tactics', 1,
    {text: 'A castled king with unmoved pawns has no way off the last row. Watch both your own and your opponent\u2019s.'},
    P('3r2k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1', 'Two attackers, one defender. Mate in two.', 'Qe8+ Rxe8 Rxe8#', 'Sacrificing the queen pulled the defender away.')),
  L('smother', 'Smothered mate', 'Tactics', 2,
    {text: 'A king surrounded by its own pieces can be mated by a single knight. This pattern is called Philidor\u2019s Legacy.'},
    P('5rk1/5Npp/8/8/2Q5/8/8/6K1 w - - 0 1', 'Find the whole sequence.', 'Nh6+ Kh8 Qg8+ Rxg8 Nf7#', 'Double check, queen sacrifice, smothered mate.')),
  L('deflect', 'Removing the defender', 'Tactics', 2,
    {text: 'If a piece is defended only once, chase away or capture the defender.'},
    P('3r2k1/5ppp/5n2/8/8/8/3Q1PPP/3R2K1 w - - 0 1', 'Two of your pieces aim at d8. Win material.', 'Qxd8+', 'Count attackers and defenders.')),

  L('legal', 'Trap: Legal\u2019s Mate', 'Plays', 1,
    {text: 'A pinned knight can sometimes move anyway, if the mate is worth more than the queen.'},
    {line: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#'.split(' '), prompt: 'Play White and spring the trap.', side: 'w', done: 'Three minor pieces beat a queen.'}),
  L('fried', 'Attack: Fried Liver', 'Plays', 2,
    {text: 'A fierce attack on f7 from the Italian Game. Black should answer d5 with Na5 instead.'},
    {line: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+'.split(' '), prompt: 'Play the attack.', side: 'w', done: 'The knight sacrifice drags the king into the open.'}),
  L('stopscholar', 'Defend: Scholar\u2019s Mate', 'Plays', 0,
    {text: 'Many beginners try Qh5 and Bc4. Defend calmly and you come out ahead.'},
    {line: 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6'.split(' '), prompt: 'Play Black and stop the mate.', side: 'b', done: 'Now their queen is a target and you are ahead in development.'}),
  L('noah', 'Trap: Noah\u2019s Ark', 'Plays', 2,
    {text: 'In the Ruy Lopez, White\u2019s bishop can be buried alive by queenside pawns.'},
    {line: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 d4 b5 Bb3 Nxd4 Nxd4 exd4 Qxd4 c5 Qd5 Be6 Qc6+ Bd7 Qd5 c4'.split(' '), prompt: 'Play Black and trap the bishop.', side: 'b', done: 'The b3 bishop has no squares left.'}),

  L('principles', 'Opening principles', 'Strategy', 0,
    {text: '1. Put a pawn in the centre.\n2. Develop knights and bishops.\n3. Castle early.\n4. Do not move one piece twice or bring the queen out early.\n5. Connect your rooks.'},
    {line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 Nc3 O-O'.split(' '), prompt: 'Follow the principles as White.', side: 'w', done: 'All minor pieces are moving and your king is safe.'}),
  L('habit', 'The thinking habit', 'Strategy', 0,
    {text: 'Before every move, run this checklist:\n\n1. What did their last move threaten?\n2. Checks, captures and threats for both sides.\n3. After my move, is anything of mine left undefended?\n\nThis habit alone is worth hundreds of rating points.'}),
  L('pawns', 'Pawn structure', 'Strategy', 2,
    {text: 'Pawns cannot go backwards.\n\nIsolated pawns have no neighbour to protect them. Doubled pawns block each other. A passed pawn has no enemy pawn able to stop it: push it, and support it with a rook from behind.', fen: '6k1/pp3ppp/8/3P4/8/8/PP3PPP/3R2K1 w - - 0 1'}),
  L('pieceplay', 'Active pieces', 'Strategy', 2,
    {text: 'Rooks belong on open files and the seventh rank. Knights love protected central squares (outposts). Bishops want long diagonals. When unsure, improve your worst piece.', fen: '2r3k1/pp3ppp/4p3/3nN3/3P4/8/PP3PPP/2R3K1 w - - 0 1'}),

  L('ladder', 'Ladder mate', 'Endgames', 0,
    {text: 'Two rooks push the king to the edge one rank at a time.'},
    P('8/4k3/R7/1R6/8/8/8/6K1 w - - 0 1', 'Climb the ladder.', 'Rb7+ Ke8 Ra8#', 'One rook holds a rank, the other checks.')),
  L('kq', 'King and queen vs king', 'Endgames', 0,
    {text: 'Use the queen a knight\u2019s move away from the enemy king to shrink its box. Then bring your king. Beware of stalemate!', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', practice: true}),
  L('kr', 'King and rook vs king', 'Endgames', 1,
    {text: 'Cut the king off with the rook, walk your king opposite theirs, then check to push them back a rank.', fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1', practice: true}),
  L('opposition', 'Opposition', 'Endgames', 1,
    {text: 'When kings face each other with one square between, the side NOT to move has the opposition. It decides king and pawn endings.'},
    P('4k3/8/8/4K3/4P3/8/8/8 w - - 0 1', 'Keep your king ahead of the pawn.', 'Ke6 Kd8 Kf7', 'Now the pawn walks to e8 under escort.'),
    {text: 'Now win it yourself against the engine.', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', practice: true}),
  L('lucena', 'Lucena: build a bridge', 'Endgames', 3,
    {text: 'Your pawn is on the seventh and your king in front of it. Put your rook on the fourth rank, step out, and block the checks with the rook.', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1'},
    P('1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', 'First drive the enemy king further away.', 'Rd1+ Ke7 Rd4', 'The rook on the fourth rank will shelter your king: the bridge.'),
    {text: 'Try converting it against the engine.', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', practice: true}),
  L('philidor', 'Philidor defence', 'Endgames', 3,
    {text: 'Defending rook vs rook and pawn: keep your rook on your third rank. When the pawn advances there, drop back and check from behind.', fen: '4k3/R7/7r/4PK2/8/8/8/8 b - - 0 1'})
];
export const CATS = ['Basics', 'Openings', 'Tactics', 'Plays', 'Strategy', 'Endgames'];

// Named openings for move lists and the review screen (longest prefix wins).
export const BOOK = Object.entries({
  'e4': 'King\u2019s Pawn', 'd4': 'Queen\u2019s Pawn', 'c4': 'English Opening', 'Nf3': 'R\u00e9ti Opening', 'e4 e5': 'Open Game',
  'e4 e5 Nf3 Nc6 Bc4': 'Italian Game', 'e4 e5 Nf3 Nc6 Bc4 Nf6': 'Two Knights Defence', 'e4 e5 Nf3 Nc6 Bc4 Bc5': 'Giuoco Piano',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 b4': 'Evans Gambit', 'e4 e5 Nf3 Nc6 Bb5': 'Ruy Lopez', 'e4 e5 Nf3 Nc6 Bb5 a6': 'Ruy Lopez: Morphy Defence',
  'e4 e5 Nf3 Nc6 d4': 'Scotch Game', 'e4 e5 Nf3 Nf6': 'Petrov Defence', 'e4 e5 Nf3 d6': 'Philidor Defence', 'e4 e5 f4': 'King\u2019s Gambit',
  'e4 e5 Nc3': 'Vienna Game', 'e4 e5 Bc4': 'Bishop\u2019s Opening', 'e4 e5 Nf3 Nc6 Nc3 Nf6': 'Four Knights Game',
  'e4 c5': 'Sicilian Defence', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6': 'Sicilian: Najdorf', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6': 'Sicilian: Dragon',
  'e4 c5 c3': 'Sicilian: Alapin', 'e4 e6': 'French Defence', 'e4 c6': 'Caro-Kann Defence', 'e4 d5': 'Scandinavian Defence',
  'e4 d6': 'Pirc Defence', 'e4 Nf6': 'Alekhine Defence', 'e4 g6': 'Modern Defence',
  'd4 d5 c4': 'Queen\u2019s Gambit', 'd4 d5 c4 e6': 'Queen\u2019s Gambit Declined', 'd4 d5 c4 dxc4': 'Queen\u2019s Gambit Accepted',
  'd4 d5 c4 c6': 'Slav Defence', 'd4 d5 Bf4': 'London System', 'd4 Nf6 Bf4': 'London System', 'd4 d5 Nf3 Nf6 Bf4': 'London System',
  'd4 Nf6 c4 g6': 'King\u2019s Indian Defence', 'd4 Nf6 c4 g6 Nc3 d5': 'Gr\u00fcnfeld Defence', 'd4 Nf6 c4 e6 Nc3 Bb4': 'Nimzo-Indian Defence',
  'd4 Nf6 c4 e6 Nf3 b6': 'Queen\u2019s Indian Defence', 'd4 f5': 'Dutch Defence', 'd4 Nf6 c4 c5': 'Benoni Defence'
}).sort((a, b) => b[0].length - a[0].length);
export const openingName = sans => { const s = sans.join(' ') + ' '; return BOOK.find(([k]) => s.startsWith(k + ' '))?.[1] || ''; };
export const inBook = sans => { const s = sans.join(' ') + ' '; return BOOK.some(([k]) => (k + ' ').startsWith(s)); };

// Placement test. `q` = knowledge question, `fen` = find the move. `r` = difficulty rating.
export const TEST = [
  {r: 150, q: 'Which piece can jump over other pieces?', a: ['Bishop', 'Knight', 'Rook', 'Queen'], ok: 1},
  {r: 250, q: 'Your king is attacked and there is no way to escape, block or capture. This is…', a: ['Check', 'Stalemate', 'Checkmate', 'A draw'], ok: 2},
  {r: 350, q: 'Which is usually worth the most?', a: ['Two knights', 'One rook', 'One queen', 'Three pawns'], ok: 2},
  {r: 450, q: 'It is your turn, you are not in check, but you have no legal move. The result is…', a: ['You lose', 'You win', 'Draw by stalemate', 'Skip your turn'], ok: 2},
  {r: 400, fen: '4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1', p: 'White to move. Win material.', m: ['Rxd5']},
  {r: 550, fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', p: 'White to move. Mate in one.', m: ['Rd8#']},
  {r: 650, q: 'Which is the best first aim in the opening?', a: ['Attack with the queen', 'Control the centre and develop', 'Push the side pawns', 'Move one knight many times'], ok: 1},
  {r: 700, fen: 'r3k3/pp3ppp/8/1N6/8/8/PP3PPP/4K3 w - - 0 1', p: 'White to move. Win the rook.', m: ['Nc7+']},
  {r: 800, fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', p: 'White to move.', m: ['Qxf7#']},
  {r: 900, fen: '4q3/8/8/4k3/8/8/8/R4K2 w - - 0 1', p: 'White to move. Win the queen.', m: ['Re1+']},
  {r: 1050, fen: '3r2k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1', p: 'White to move. Find the forcing win.', m: ['Qe8+']},
  {r: 1200, fen: '3qk3/pp3ppp/5n2/6B1/4P3/2N5/PP3PPP/3QK3 w - - 0 1', p: 'White to move. Win a piece.', m: ['e5', 'Qxd8+']},
  {r: 1250, fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1', p: 'White to move. Only one plan wins easily: which king move?', m: ['Ke6', 'Kd6', 'Kf6']},
  {r: 1400, fen: '3q2k1/6pp/8/8/8/3B4/8/3R2K1 w - - 0 1', p: 'White to move. Win the queen.', m: ['Bxh7+', 'Bc4+']},
  {r: 1550, fen: '5rk1/5Npp/8/8/2Q5/8/8/6K1 w - - 0 1', p: 'White to move. Start a forced mate.', m: ['Nh6+']},
  {r: 1750, fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', p: 'White to move and win this rook ending.', m: ['Rd1+', 'Rc4']}
];
