// The Capablanca course. Plain-English explanations are ours; quotes and moves are from the 1921 text.
// Positions are copied from the book's diagrams; moves stay in the book's own notation and are converted by build.mjs.
const show = (fen, text, extra = {}) => ({fen, text, ...extra});
const play = (fen, book, prompt, done, extra = {}) => ({fen, book, prompt, done, ...extra});
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export default [
['Mates and pawns (Ch. I)', [
 ['rook-mate', 'Mate with king and rook', 0, [
  show('7k/8/8/8/8/8/8/R6K w - - 0 1', 'Capablanca says the first thing to learn is the power of the pieces, by practising simple mates. His principle here: “drive the opposing King to the last line on any side of the board.” The rook fences the king in, and your own king must come to help.'),
  play('7k/8/8/8/8/8/8/R6K w - - 0 1', 'R - R 7, K - Kt 1; K - Kt 2, K - B 1; K - B 3, K - K 1; K - K 4, K - Q 1; K - Q 5, K - B 1; K - Q 6, K - Kt 1; R - QB 7, K - R 1; K - B 6, K - Kt 1; K - Kt 6, K - R 1; R - B 8',
   'Mate in ten, as in the book. Start by locking the black king on the last rank with the rook.', 'Ten moves. Remember: rook makes the fence, king walks up, then the rook gives the last check.'),
  show('8/8/8/4k3/8/8/8/4K2R w - - 0 1', 'Now try it from the middle of the board on your own. Bring your king forward, to one side of the enemy king, and use the rook to shrink its space. Capablanca believes it should always take under twenty moves.', {practice: true})]],
 ['rook-mate-2', 'Rook mate from the centre', 1, [
  play('8/8/8/4k3/8/8/8/4K2R w - - 0 1', 'K - K 2, K - Q 4; K - K 3, K - B 5; R - R 5, K - B 6; R - R 4, K - B 7; R - B 4 ch, K - Kt 6; K - Q 3, K - Kt 7; R - Kt 4 ch, K - R 6; K - B 3, K - R 7; R - R 4 ch, K - Kt 8; R - R 5, K - B 8; R - R 1',
   'The black king is in the centre. Advance your own king first.', 'Notice how often your king stood next to the rook: that protects it and takes squares from the enemy king.', {side: 'w'})]],
 ['two-bishops', 'Mate with two bishops', 2, [
  show('7k/8/8/8/8/8/8/2B1KB2 w - - 0 1', 'With two bishops the king must be driven to the edge and then into a corner. Your king has to reach the sixth rank near that corner. Always leave the lone king a move until it is mate, or it is stalemate.'),
  play('7k/8/8/8/8/8/8/2B1KB2 w - - 0 1', 'B - Q 3, K - Kt 2; B - K Kt 5, K - B 2; B - B 5, K - Kt 2; K - B 2, K - B 2; K - Kt 3, K - Kt 2; K - R 4, K - B 2; K - R 5, K - Kt 2; B - Kt 6, K - Kt 1; K - R 6, K - B 1; B - R 5, K - Kt 1; B - K 7, K - R 1; B - K Kt 4, K - Kt 1; B - K 6 ch, K - R 1; B - B 6',
   'Restrict the king with both bishops, then march your king up.', 'Fourteen moves. In the book’s words, care must be taken not to drift into a stalemate.')]],
 ['queen-mate', 'Mate with king and queen', 0, [
  play('8/8/8/4k3/8/8/8/4K2Q w - - 0 1', 'Q - B 6, K - Q 5; K - Q 2, K - K 4; K - K 3, K - B 4; Q - Q 6, K - Kt 4; Q - K 6, K - R 5; Q - K Kt 6, K - R 6; K - B 3',
   'The easiest mate. First use the queen to limit the black king, then bring your king up.', 'Black has only a move left and the queen mates next. In all three basic mates the king must help.'),
  show('8/8/8/4k3/8/8/8/4K2Q w - - 0 1', 'Finish one yourself. Aim for under ten moves, and watch out for stalemate.', {practice: true})]],
 ['pawn-draw', 'King and pawn: holding the draw', 1, [
  show('8/8/8/8/4k3/8/3KP3/8 w - - 0 1', 'If the defending king stands directly in front of the pawn, the game cannot be won. You are Black here. Keep your king in front of the pawn; when you cannot, keep it in front of the white king.', {orient: 'b'}),
  play('8/8/8/8/4k3/8/3KP3/8 w - - 0 1', 'P - K 3, K - K 4; K - Q 3, K - Q 4; P - K 4 ch, K - K 4; K - K 3, K - K 3; K - B 4, K - B 3; P - K 5 ch, K - K 3; K - K 4, K - K 2; K - Q 5, K - Q 2; P - K 6 ch, K - K 2; K - K 5, K - K 1; K - Q 6, K - Q 1',
   'Defend as Black.', 'Drawn. If the pawn advances now you step in front of it, and White must give it up or stalemate you.', {side: 'b'})]],
 ['pawn-win', 'King and pawn: winning', 1, [
  show('8/8/5k2/8/5K2/8/4P3/8 w - - 0 1', 'The rule: “the King should be in front of his Pawn, with at least one intervening square.” Advance the king as far as is safe for the pawn, and do not push the pawn until you must.'),
  play('8/8/5k2/8/5K2/8/4P3/8 w - - 0 1', 'K - K 4, K - K 3; P - K 3, K - B 3; K - Q 5, K - K 2; K - K 5, K - Q 2; K - B 6, K - K 1; P - K 4, K - Q 2; P - K 5, K - K 1; K - K 6, K - B 1; K - Q 7',
   'Lead with your king.', 'The pawn now walks to e8 and becomes a queen.'),
  show('8/8/5k2/8/5K2/8/4P3/8 w - - 0 1', 'Now win it against the engine, which will defend as well as it can.', {practice: true})]],
 ['two-pawns', 'Two pawns against one', 2, [
  play('5k2/6p1/4K1P1/5P2/8/8/8/8 w - - 0 1', 'K - Q 7, K - Kt 1; K - K 7, K - R 1; P - B 6, P x P; K - B 7, P - B 4; P - Kt 7 ch, K - R 2; P - Kt 8 (Q) ch, K - R 3; Q - Kt 6',
   'Pushing f6 at once only draws. Use the king first.', 'Capablanca: nobody learns from a book alone. Set such endings up and work them out yourself.')]],
]],
['Attacking patterns (Ch. I)', [
 ['combo-rook', 'The rook-lift mate', 2, [
  play('5rk1/1b3p1p/ppq3p1/2p5/8/1P1P1R1Q/PBP3PP/7K b - - 0 1', 'R - K 1; Q x P ch, K x Q; R - R 3 ch, K - Kt 1; R - R 8',
   'Black plays Re8, threatening mate. You are White and your threat is stronger.', 'Queen sacrifice, rook swings to the h-file, mate. The long diagonal bishop made it work.', {side: 'w'})]],
 ['combo-regain', 'Winning the piece back', 3, [
  play('5rk1/1bq1bp1p/p1n3p1/1p6/3N4/1P1PR2Q/PBP3PP/7K w - - 0 1', 'Kt x Kt, B - Kt 4; Kt - K 7 ch, Q x Kt; R x Q, B x R; Q - Q 7',
   'You are a piece behind. Use the threat of mate on h7 and h8 to win it back.', 'White wins one of the bishops. Capablanca: these examples show the danger of advancing the g-pawn one square after castling.')]],
 ['combo-knight', 'Knight check, queen, bishop', 2, [
  play('2q2rk1/1b3ppp/pp6/2p5/2P1N3/PP1Q4/1B3PPP/6K1 w - - 0 1', 'Kt - B 6 ch, P x Kt; Q - Kt 3 ch, K - R 1; B x P',
   'You have a knight for a rook. There is a forced mate.', 'The knight opened both the g-file and the long diagonal.')]],
 ['combo-deflect', 'Remove the defender first', 2, [
  play('2q1rrk1/1bpn1ppp/pp1p4/1B6/4N3/1P1QR3/PBP2PPP/6K1 w - - 0 1', 'B x Kt, Q x B; Kt - B 6 ch, P x Kt; R - Kt 3 ch, K - R 1; B x P',
   'The same mate, but one defender stands in the way.', 'Take the defender, then the familiar pattern works.')]],
 ['combo-h7', 'Bishop sacrifice on h7', 2, [
  play('r3qrk1/1pp2ppp/p1np4/3Q4/8/P2B1N2/1PP2PPP/3R2K1 w - - 0 1', 'B x P ch, K x B; Q - R 5 ch, K - Kt 1; Kt - Kt 5',
   'You are behind in material, but the black king is short of defenders.', 'Black cannot stop mate on h7 without giving up the queen.')]],
 ['combo-long', 'A long combination', 3, [
  play('2nb1rk1/1pqrnppp/p2p4/2pQ1N2/6P1/1P1B1N1P/P3RP2/3R2K1 w - - 0 1', 'Kt x Kt ch, B x Kt; R x B, Kt x R; B x P ch, K x B; Q - R 5 ch, K - Kt 1; Kt - Kt 5, R - B 1; Q - R 7 ch, K - B 1; Q - R 8 ch, Kt - Kt 1; Kt - R 7 ch, K - K 2; R - K 1 ch, K - Q 1; Q x Kt',
   'Clear the way for your bishop first.', 'Too long to see at first. Knowing the type of attack is what lets you try it: all the pieces aim at one weak point.')]],
]],
['Openings and ideas (Ch. I)', [
 ['values', 'What the pieces are worth', 0, [
  show(START, 'Capablanca treats bishop and knight as equal in general, though he prefers the bishop, and says two bishops are almost always better than two knights.'),
  show(START, 'A rook is worth a knight or bishop and two pawns. Two rooks are slightly stronger than a queen. A bishop is often worth more than three pawns, a knight seldom.'),
  show(START, 'The king is a defender in the middlegame and an attacker in the endgame. Once the pieces come off, bring it out.')]],
 ['opening-plan', 'General plan of the opening', 0, [
  show(START, '“The main thing is to develop the pieces quickly.” One of e4 or d4 opens lines for the queen and a bishop. Bring out knights before bishops.'),
  play(START, 'P - K 4, P - K 4; Kt - K B 3, Kt - Q B 3; Kt - B 3, Kt - B 3; B - Kt 5, B - Kt 5; O - O, O - O; P - Q 3, P - Q 3; B - Kt 5',
   'Play White and develop as the book does.', 'Seven moves and development is complete. Before it is, move no piece twice unless you win material or gain freedom.', {side: 'w'})]],
 ['centre', 'Control of the centre', 1, [
  show(START, 'The four centre squares are e4, d4, e5 and d5. No violent attack can succeed without controlling at least two of them.'),
  play(START, 'P - K 4, P - K 4; Kt - K B 3, P - Q 3; P - Q 4, Kt - Q 2; B - Q B 4, P - K R 3; Kt - B 3, K Kt - B 3; B - K 3, B - K 2; Q - K 2, P - B 3; R - Q 1, Q - B 2; O - O',
   'Black plays a timid defence. Take the centre and develop everything before castling.', 'White has no weak spots and can choose how to attack. Sometimes it pays to delay castling.', {side: 'w'})]],
 ['traps', 'Two opening traps', 1, [
  play('r2qkbnr/ppp2pp1/2np3p/4p3/2BPP1b1/2N2N2/PPP2PPP/R1BQK2R w KQkq - 0 1', 'P x P, Kt x P; Kt x Kt, B x Q; B x P ch, K - K 2; Kt - Q 5',
   'Black’s bishop pins your knight. Offer your queen.', 'This is Legal’s mate. Black should have recaptured with the pawn.'),
  play('rn1qkbnr/ppp1pppp/8/8/2B3b1/2N2N2/PPPP1PPP/R1BQK2R b KQkq - 0 1', 'Kt - K B 3; B x P ch, K x B; Kt - K 5 ch, K - Kt 1; Kt x B',
   'Black develops carelessly. Punish it.', 'You won a pawn and have the better position. A beginner should never miss such a chance.', {side: 'w'})]],
]],
['Endgame principles (Ch. II)', [
 ['one-holds-two', 'A unit that holds two', 2, [
  show('8/p5p1/7p/6k1/8/7K/PP5P/8 w - - 0 1', 'One of the cardinal principles of high strategy, in Capablanca’s words: “A unit that holds two.” Here a single pawn or king that ties down two enemy pawns gives you, in effect, an extra man elsewhere. White’s natural advance a4 is a mistake.', {orient: 'b'}),
  play('8/p5p1/7p/6k1/8/7K/PP5P/8 w - - 0 1', 'P - Q R 4, P - Q R 4; K - Kt 2, K - B 5; P - Kt 4, P x P; P - R 5, P - Kt 6; P - R 6, P - Kt 7; P - R 7, P - Kt 8 (Q); P - R 8 (Q), Q - K 5 ch; Q x Q, K x Q',
   'You are Black. Stop two pawns with one.', 'The queens come off and the king ending is won for Black.', {side: 'b'})]],
 ['classical', 'A classical king and pawn ending', 3, [
  show('8/6p1/7p/8/4k3/8/6KP/8 w - - 0 1', 'Split the job into three parts: bring your king to h3 without moving your pawns, then advance the h-pawn, then time the g-pawn.', {orient: 'b'}),
  play('8/6p1/7p/8/4k3/8/6KP/8 w - - 0 1', 'K - Kt 3, K - K 6; K - Kt 2, K - B 5; K - B 2, K - Kt 5; K - Kt 2, K - R 5; K - Kt 1, K - R 6; K - R 1, P - R 4; K - Kt 1, P - R 5; K - R 1, P - Kt 4; K - Kt 1, P - Kt 5; K - R 1, P - Kt 6; P x P, P x P; K - Kt 1, P - Kt 7; K - B 2, K - R 7',
   'Win it as Black, stage by stage.', 'This is how to study: break a position into stages and understand each one.', {side: 'b'})]],
 ['passed-pawn', 'Making a passed pawn', 2, [
  play('8/ppp4k/8/PPP5/8/8/8/7K w - - 0 1', 'P - Kt 6, R P x P; P - B 6, P x B P; P - R 6',
   'Three pawns face three. Push the middle one.', 'The a-pawn cannot be caught. If it had been Black’s move, ...b6 would have prevented this.')]],
 ['race', 'Which pawn queens first?', 2, [
  play('8/p5kp/8/1P6/8/1K6/P7/8 w - - 0 1', 'P - R 4, P - K R 4; P - R 5, P - R 5; P - Kt 6, P x P; P - R 6, P - R 6; P - R 7, P - R 7; P - R 8 (Q)',
   'Neither king can stop the runners. Count before you push.', 'You queen first and your new queen guards the square where Black wanted to queen.')]],
 ['opposition', 'The opposition', 2, [
  show('8/8/4k3/1p5p/1P2K2P/8/8/8 w - - 0 1', 'Two kings face each other with one square between them. The player who just moved there has the opposition: the other king must give way. It works the same along a rank, a file or a diagonal.'),
  play('4k3/8/8/1p5p/1P5P/8/8/4K3 w - - 0 1', 'K - K 2, K - K 2; K - K 3, K - K 3; K - K 4, K - B 3; K - B 4, K - Kt 3; K - K 5, K - Kt 2',
   'The position looks level, but whoever moves first wins. Walk straight up and keep the opposition.', 'Now White collects the b-pawn and wins.')]],
 ['distant', 'Distant opposition: saving a draw', 3, [
  play('8/8/8/4p1p1/8/5P2/6K1/3k4 w - - 0 1', 'K - R 1, K - Q 7; K - R 2, K - Q 6; K - R 3, K - K 7; K - Kt 2, K - K 6; K - Kt 3, K - Q 5; K - Kt 4',
   'You are a pawn down and seem lost. Step back to h1.', 'Black is forced back and you keep the opposition: a draw.')]],
 ['knights', 'Two knights against a pawn', 3, [
  show('k7/8/1K1N4/7p/7N/8/8/8 w - - 0 1', 'Two knights cannot force mate against a bare king. But if the defender has a pawn that can move, there is no stalemate to save them.'),
  play('k7/8/1K1N4/7p/7N/8/8/8 w - - 0 1', 'Kt - Kt 6, P - R 5; Kt - K 5, P - R 6; Kt - B 6, P - R 7; Kt - Kt 5, P - R 8 (Q); Kt - B 7',
   'Let the pawn run. It is what allows the mate.', 'Black queens, and is mated on the same turn.')]],
 ['wrong-bishop', 'The wrong-coloured bishop', 1, [
  show('7k/8/8/6K1/8/3B4/7P/8 w - - 0 1', 'You are a bishop and a pawn ahead, yet this is a draw. The h-pawn queens on a square your bishop cannot reach, so Black simply keeps the king near the corner.'),
  show('7k/8/8/6K1/8/3B4/7P/8 w - - 0 1', 'Try to win it, and see why it cannot be done.', {practice: true})]],
]],
['Winning the middlegame (Ch. III)', [
 ['no-knights', 'Attacking with rooks and bishops', 3, [
  play('2kr4/ppp1qp2/4bQ2/8/3P2r1/N1P5/PP4P1/R1B2RK1 b - - 0 1', 'Q R - Kt 1; R - B 2, R x P ch; K - B 1, B - B 5 ch; Kt x B, R - Kt 8',
   'You are Black, a knight and a pawn down. You must win quickly.', 'Rooks, bishop and queen worked together on the g-file.')]],
 ['mate-three', 'Do not rely on a perpetual', 2, [
  play('kr2r3/pRp3pp/Q1P5/5R2/Pp1q4/3pp2P/6PK/8 w - - 0 1', 'R x P ch, Q x R; R - Q R 5',
   'Black hopes for perpetual check. You have something more forceful.', 'The queen is pinned in front of the king, and mate follows.')]],
 ['material-first', 'Cashing in an attack', 3, [
  play('3q1kn1/r5p1/1ppr1pQn/p2ppP2/P3P2R/1BPPB3/1P3PK1/7R w - - 0 1', 'R x Kt, P x R; B x P ch, K - K 2; Q - R 7 ch, K - K 1; Q x Kt ch, K - Q 2; Q - R 7 ch, Q - K 2; B - B 8, Q x Q; R x Q ch, K - K 1; R x R',
   'Your position is beautiful. Win material before Black reorganises.', 'Black resigns. A good position should be turned into something you can keep.')]],
 ['greek-gift', 'The classic bishop sacrifice', 2, [
  play('r1bq1rk1/pp2nppp/4p3/2n5/8/2NBPN2/PP3PPP/R2Q1RK1 w - - 0 1', 'B x P ch, K x B; Kt - Kt 5 ch, K - Kt 3; Q - Kt 4, P - B 4; Q - Kt 3, K - R 3',
   'The chance for this sacrifice comes up often. Start it.', 'White finally won. Watch for it: bishop on the h7 diagonal, knight ready for g5, queen ready to follow.')]],
]],
['General theory (Ch. IV to VI)', [
 ['initiative', 'The initiative', 2, [
  show(START, 'White moves first, so White starts with the initiative. Keep it as long as you can, and give it up only for something real: material or a lasting advantage in position.'),
  show(START, 'Attack the king with everything only when you are certain it works, because failure in such cases means disaster.')]],
 ['threat', 'The force of the threat', 3, [
  show(START, 'It is good to threaten something, but carry out the threat only when you gain something at once. While you hold it, your opponent must keep pieces ready against it, and may miss a blow elsewhere.'),
  show(START, 'Make a demonstration on one side to draw the enemy pieces there, then swing your own, more mobile pieces to the other side.'),
  show(START, 'A bishop or knight cut off from the action is as good as missing: you are then playing with one more piece.')]],
 ['safety', 'The danger of a “safe” position', 2, [
  show(START, 'Capablanca shows a master losing a won ending because he felt so sure of it that he stopped looking. A pawn ahead is not the moment to relax: before every capture, ask if there is something better, and what the other side threatens.'),
  show(START, 'He calls endings with rooks and pawns about the most common of all, and says few have mastered them thoroughly. They reward study.')]],
 ['holes', 'Pawn weaknesses and holes', 2, [
  show(START, 'A backward pawn on an open file is a target. A square your pawns can never defend again is a “hole”: an enemy piece posted there cannot be driven away.'),
  show(START, 'Think before every pawn move. Unlike a piece, a pawn can never go back to cover what it left.')]],
]],
];
