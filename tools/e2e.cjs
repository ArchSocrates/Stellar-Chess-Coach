const {chromium} = require('playwright');
process.on('unhandledRejection', e => { console.log(e.message); process.exit(1); });
(async () => {
  const b = await chromium.launch(); const errors = [];
  const ctx = await b.newContext({viewport: {width: 393, height: 873}, hasTouch: true});
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const shot = n => p.screenshot({path: `tools/shots/${n}.png`});
  const tap = t => p.getByRole('button', {name: t}).first().click();
  const unrated = async () => { const u = p.locator('.modal').getByRole('button', {name: 'Unrated', exact: true}); if (await u.count()) await u.click(); };
  const sq = async s => { const bb = await p.locator('.screen-game .board, .screen-puzzle .board, .screen-lesson .board, .screen-test .board').first().boundingBox();
    const flip = await p.evaluate(() => document.querySelector('.stage .board .sq').dataset.sq === 'h1');
    let x = s.charCodeAt(0) - 97, y = 8 - +s[1]; if (flip) { x = 7 - x; y = 7 - y; }
    await p.mouse.click(bb.x + (x + .5) * bb.width / 8, bb.y + (y + .5) * bb.width / 8); };
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(500); await shot('01-welcome');
  await tap('I know the rules');
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(700); if (i === 0) await shot('02-test'); await tap(/I don.t know/); }
  await p.waitForTimeout(700); await shot('03-result'); await tap('Go to home'); await p.waitForTimeout(1200); await shot('04-home');
  await tap(/Play Coach/); await unrated(); await p.waitForTimeout(1500);
  const color = await p.evaluate(() => JSON.parse(localStorage['stellar.v1']).current.color);
  for (const mv of color === 'w' ? ['e2e4', 'd1h5'] : ['e7e5', 'd8h4']) { await p.waitForTimeout(2500); await sq(mv.slice(0, 2)); await sq(mv.slice(2)); await p.waitForTimeout(3500);
    if (await p.getByRole('button', {name: 'Continue'}).count()) await tap('Continue'); }
  await p.waitForTimeout(2000); await shot('05-coach'); await tap(/Hint/); await p.waitForTimeout(2000); await tap(/Threats/); await shot('06-threats');
  await shot('06b'); await tap(/Resign|Abort/); await p.locator('.modal').getByRole('button', {name: 'Resign'}).click(); await p.waitForTimeout(300);
  await p.locator('.modal').getByRole('button', {name: 'Game Review'}).click(); await p.waitForTimeout(5000); await tap('▶'); await tap('▶'); await tap('▶'); await shot('07-review');
  await p.evaluate(() => window.appBack()); await p.waitForTimeout(200);
  await p.evaluate(() => window.appBack());
  await p.locator('#nav button', {hasText: 'Puzzles'}).click(); await shot('08-puzzles'); await tap('Solve rated puzzles'); await p.waitForTimeout(800); await tap('Show solution'); await p.waitForTimeout(4000); await shot('09-puzzle');
  await p.evaluate(() => window.appBack()); await tap(/Puzzle Rush/); await p.waitForTimeout(800); await p.evaluate(() => window.appBack());
  await p.locator('#nav button', {hasText: 'Learn'}).click(); await shot('10-learn'); await tap(/Italian Game/); await tap(/Next/); 
  for (const mv of ['e2e4', 'g1f3', 'f1c4', 'c2c3', 'd2d3', 'e1g1']) { await sq(mv.slice(0, 2)); await sq(mv.slice(2)); await p.waitForTimeout(900); }
  await shot('11-lesson');
  await p.locator('.screen-lesson .back').click(); await p.locator('#nav button', {hasText: 'Home'}).click();
  await p.locator('.select').click(); await tap(/More time controls/); await shot('12-time'); await tap('3 min'); 
  await tap('Start Game'); if (await p.getByRole('button', {name: 'Start new game'}).count()) await tap('Start new game'); await unrated(); await p.waitForTimeout(2500); await shot('13-timed');
  await p.locator('.screen-game .back').click(); await p.locator('#nav button', {hasText: 'More'}).click(); await shot('14-more');
  await p.locator('#nav button', {hasText: 'Home'}).click(); await tap(/Play Bots/); await shot('15-bots');
  for (const [n, w, h] of [['pad-portrait', 1000, 1500], ['pad-landscape', 1500, 1000]]) {
    await p.setViewportSize({width: w, height: h}); await p.reload(); await p.waitForTimeout(1500); await shot(n + '-home');
    await tap(/Resume game|Start Game/); await p.waitForTimeout(1500); await shot(n + '-game'); await p.locator('.screen-game .back').click();
  }
  console.log('errors', errors); await b.close();
})();
