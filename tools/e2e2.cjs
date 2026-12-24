const {chromium} = require('playwright');
process.on('unhandledRejection', e => { console.log(e.message); process.exit(1); });
(async () => {
  const b = await chromium.launch(); const errors = [];
  const p = await b.newPage({viewport: {width: 393, height: 873}});
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const tap = t => p.getByRole('button', {name: t}).first().click();
  const unrated = async () => { const u = p.locator('.modal').getByRole('button', {name: 'Unrated', exact: true}); if (await u.count()) await u.click(); };
  const sq = async s => { const bb = await p.locator('.stage .board').boundingBox();
    const flip = await p.evaluate(() => document.querySelector('.stage .board .sq').dataset.sq === 'h1');
    let x = s.charCodeAt(0) - 97, y = 8 - +s[1]; if (flip) { x = 7 - x; y = 7 - y; }
    await p.mouse.click(bb.x + (x + .5) * bb.width / 8, bb.y + (y + .5) * bb.width / 8); };
  const state = () => p.evaluate(() => JSON.parse(localStorage['stellar.v1']));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(300); await tap('Skip the test');
  // promotion + checkmate from a custom position, two players
  await tap(/Custom Game/); await p.getByLabel('Game type').selectOption('friend'); await p.getByLabel('Position').fill('6k1/P4ppp/8/8/8/8/8/6K1 w - - 0 1'); await tap(/^Start$/); await unrated();
  await sq('a7'); await sq('a8'); await p.locator('.promo button').first().click(); await p.waitForTimeout(400);
  console.log('mate:', (await state()).games[0].sans, (await state()).games[0].result);
  await tap('Close'); await p.locator('.screen-game .back').click(); await p.locator('.screen-custom .back').click();
  // every bot produces a legal reply; rated result updates rating
  for (const name of ['Pip', 'Mira', 'Nova', 'Zenith']) {
    await tap(/Play Bots/); await tap('⚫ Black'); await p.getByRole('button', {name: new RegExp(name)}).click();
    if (await p.getByRole('button', {name: 'Start new game'}).count()) await tap('Start new game');
    await p.locator('.modal').getByRole('button', {name: 'Rated', exact: true}).click();
    await p.waitForTimeout(4000); console.log(name, (await state()).current.sans);
    await p.locator('.screen-game .back').click(); await p.locator('.screen-bots .back').click();
  }
  const before = (await state()).ratings.rapid;
  await tap(/Resume game/); await p.waitForTimeout(500);
  await sq('e7'); await sq('e5'); await p.waitForTimeout(3000); await tap(/Resign/); await p.locator('.modal').getByRole('button', {name: 'Resign'}).click();
  await p.waitForTimeout(300); console.log('rating', before, '->', (await state()).ratings.rapid, (await state()).games[0].reason);
  console.log('errors', errors); await b.close();
})();
