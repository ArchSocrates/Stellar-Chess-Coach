// Typing your own rating, the rated or unrated choice, and what each does to the rating.
const {chromium} = require('playwright');
process.on('unhandledRejection', e => { console.log(e.message); process.exit(1); });
const out = process.env.OUT;
(async () => {
  const b = await chromium.launch(); const errors = [];
  const p = await b.newPage({viewport: {width: 393, height: 873}});
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const check = (ok, what) => { if (!ok) errors.push(what); };
  const tap = t => p.getByRole('button', {name: t}).first().click();
  const pick = t => p.locator('.modal').getByRole('button', {name: t, exact: true}).click();
  const sq = async s => { const bb = await p.locator('.stage .board').boundingBox();
    const flip = await p.evaluate(() => document.querySelector('.stage .board .sq').dataset.sq === 'h1');
    let x = s.charCodeAt(0) - 97, y = 8 - +s[1]; if (flip) { x = 7 - x; y = 7 - y; }
    await p.mouse.click(bb.x + (x + .5) * bb.width / 8, bb.y + (y + .5) * bb.width / 8); };
  const state = () => p.evaluate(() => JSON.parse(localStorage['stellar.v1']));
  const home = async () => { while (!(await p.locator('#nav').isVisible())) await p.locator('header .back').click(); await p.locator('#nav button', {hasText: 'Home'}).click(); };
  const move = async () => { const g = (await state()).current; const [a, c] = g.color === 'w' ? ['e2', 'e4'] : ['e7', 'e6']; await sq(a); await sq(c); await p.waitForTimeout(3500); };
  const resign = async () => { await tap(/Resign/); await p.locator('.modal').getByRole('button', {name: 'Resign'}).click(); await p.waitForTimeout(400); };
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(500);
  await tap('I know my Chess.com rating'); await tap('Save');
  check((await p.locator('.error').innerText()).includes('100'), 'empty rating accepted');
  await p.getByLabel('One rating for everything').fill('500'); await p.screenshot({path: out + '/r1.png'}); await tap('Save'); await p.waitForTimeout(600);
  let s = await state(); check(Object.values(s.ratings).every(v => v === 500) && s.manual && s.placed, 'typed rating not saved ' + JSON.stringify(s.ratings));
  await p.screenshot({path: out + '/r2.png'});
  // unrated: choice shown, rating untouched, help available
  await tap('Start Game'); await p.waitForTimeout(800); await p.screenshot({path: out + '/r3.png'}); await pick('Unrated'); await p.waitForTimeout(3000);
  check(await p.getByRole('button', {name: /Undo/}).count() === 1, 'no undo in unrated');
  await move(); await resign(); await pick('Close'); check((await state()).ratings.rapid === 500, 'unrated changed rating');
  // rated, even against the coach: no help, and a loss lowers the rating
  await home(); await tap(/Play Coach/); await pick('Rated'); await p.waitForTimeout(3000);
  for (const n of [/Undo/, /Hint/, /Threats/]) check(await p.getByRole('button', {name: n}).count() === 0, 'help shown in rated game ' + n);
  check(!(await p.locator('.side').innerText()).includes('null'), 'null printed'); await move(); await p.screenshot({path: out + '/r4.png'});
  await resign(); await pick('Close'); s = await state(); console.log('after rated loss', s.ratings.rapid, s.games[0].rated);
  check(s.ratings.rapid < 500 && s.ratings.rapid > 470, 'rated loss: ' + s.ratings.rapid);
  // abandoning a rated game counts as a loss
  await home(); await tap('Start Game'); await pick('Rated'); await p.waitForTimeout(3000); await move();
  await home(); const before = (await state()).ratings.rapid; await tap('Start Game'); await pick('Start new game'); await pick('Unrated'); await p.waitForTimeout(2500);
  s = await state(); console.log('abandon', before, '->', s.ratings.rapid, s.games[0].reason); check(s.ratings.rapid < before && s.games[0].reason === 'abandoned', 'abandon not counted');
  // two players
  await home(); await tap(/Play a Friend/); if (await p.getByRole('button', {name: 'Start new game'}).count()) await pick('Start new game'); await pick('Rated, I play Black');
  s = await state(); check(s.current.color === 'b' && s.current.rated, 'friend rated side');
  // editing later
  await home(); await tap('✏ Edit'); await p.getByLabel('Blitz').fill('650'); await tap('Save'); s = await state(); check(s.ratings.blitz === 650, 'edit: ' + s.ratings.blitz);
  console.log('errors', errors); await b.close();
})();
