const {chromium} = require('playwright');
process.on('unhandledRejection', e => { console.log(e.message); process.exit(1); });
const out = process.env.OUT;
(async () => {
  const b = await chromium.launch(); const errors = [];
  const p = await b.newPage({viewport: {width: 393, height: 873}, deviceScaleFactor: 2});
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const tap = t => p.getByRole('button', {name: t}).first().click();
  const unrated = async () => { const u = p.locator('.modal').getByRole('button', {name: 'Unrated', exact: true}); if (await u.count()) await u.click(); };
  const sq = async s => { const bb = await p.locator('.stage .board').boundingBox();
    const flip = await p.evaluate(() => document.querySelector('.stage .board .sq').dataset.sq === 'h1');
    let x = s.charCodeAt(0) - 97, y = 8 - +s[1]; if (flip) { x = 7 - x; y = 7 - y; }
    await p.mouse.click(bb.x + (x + .5) * bb.width / 8, bb.y + (y + .5) * bb.width / 8); };
  const text = async s => (await p.locator(s).first().innerText()).replace(/\n+/g, ' / ');
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(500); await tap('Skip the test'); await p.waitForTimeout(800);
  await p.screenshot({path: out + '/h1.png'});
  await tap(/Guided Game/); await unrated(); await p.waitForTimeout(4000);
  console.log('GUIDE:', await text('.bubble'));
  await p.screenshot({path: out + '/h2.png'});
  // hang a piece on purpose: queen or bishop into a pawn
  const color = await p.evaluate(() => JSON.parse(localStorage['stellar.v1']).current.color);
  const seq = color === 'w' ? [['e2', 'e4'], ['f1', 'a6']] : [['e7', 'e5'], ['f8', 'a3']];
  for (const [a, c] of seq) { await sq(a); await sq(c); await p.waitForTimeout(6000); }
  console.log('AFTER BLUNDER:', await text('.bubble'));
  if (await p.getByRole('button', {name: /Full explanation/}).count()) { await tap(/Full explanation/); await p.waitForTimeout(300); console.log('EXPLAIN:', await text('.explain')); await p.screenshot({path: out + '/h3.png', fullPage: true}); }
  if (await p.getByRole('button', {name: 'Continue'}).count()) { await tap('Continue'); await p.waitForTimeout(6000); console.log('NEXT GUIDE:', (await text('.bubble')).slice(0, 700)); }
  await tap(/Resign|Abort/); await p.locator('.modal').getByRole('button', {name: 'Resign'}).click(); await p.waitForTimeout(400);
  await p.locator('.modal').getByRole('button', {name: 'Game Review'}).click(); await p.waitForTimeout(9000);
  console.log('SUMMARY:', await text('.summary'));
  await tap('▶'); await p.waitForTimeout(100); await tap('▶'); await tap('▶'); await p.waitForTimeout(400);
  console.log('PLY3:', await text('.bubble')); console.log('LINES:', await text('.lines'));
  await p.screenshot({path: out + '/h4.png'}); await p.screenshot({path: out + '/h5.png', fullPage: true});
  await p.locator('.screen-review .back').click(); await p.waitForTimeout(300);
  while (!(await p.locator('#nav').isVisible())) await p.locator('header .back').click();
  await p.locator('#nav button', {hasText: 'Learn'}).click(); await tap(/Tips and tricks/); await p.waitForTimeout(500); await p.screenshot({path: out + '/h6.png'});
  console.log('errors', errors); await b.close();
})();
