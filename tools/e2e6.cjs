// Plays every Capablanca lesson through the UI and steps through all 14 games.
const {chromium} = require('playwright');
process.on('unhandledRejection', e => { console.log(e.message); process.exit(1); });
const out = process.env.OUT;
(async () => {
  const data = require('../www/data/book.json');
  const {Chess} = await import('../node_modules/chess.js/dist/esm/chess.js');
  const b = await chromium.launch(); const errors = [];
  const p = await b.newPage({viewport: {width: 393, height: 873}, deviceScaleFactor: 1});
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const tap = t => p.getByRole('button', {name: t}).first().click();
  const unrated = async () => { const u = p.locator('.modal').getByRole('button', {name: 'Unrated', exact: true}); if (await u.count()) await u.click(); };
  const sq = async s => { const bb = await p.locator('.stage .board').boundingBox();
    const flip = await p.evaluate(() => document.querySelector('.stage .board .sq').dataset.sq === 'h1');
    let x = s.charCodeAt(0) - 97, y = 8 - +s[1]; if (flip) { x = 7 - x; y = 7 - y; }
    await p.mouse.click(bb.x + (x + .5) * bb.width / 8, bb.y + (y + .5) * bb.width / 8); };
  const bubble = async () => (await p.locator('.bubble').first().innerText()).replace(/\n+/g, ' / ');
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(500); await tap('Skip the test'); await p.waitForTimeout(500);
  await p.locator('#nav button', {hasText: 'Learn'}).click(); await p.locator('.bookcard').click(); await p.waitForTimeout(500);
  await p.screenshot({path: out + '/b1.png'});
  let done = 0, total = 0;
  for (const l of data.chapters.flatMap(c => c.lessons)) {
    total++;
    await p.locator('.lesson', {hasText: l.title}).first().click(); await p.waitForTimeout(150);
    for (const [i, s] of l.steps.entries()) {
      if (s.line) {
        const c = new Chess(s.fen), me = s.side || c.turn();
        for (const san of s.line) {
          const mine = c.turn() === me, m = c.move(san);
          if (!mine) continue;
          await p.waitForTimeout(800); await sq(m.from); await sq(m.to);
          if (m.promotion && await p.locator('.promo').count()) await p.locator('.promo button').first().dispatchEvent('pointerdown');
        }
        await p.waitForTimeout(900);
        if (!(await bubble()).includes('Complete')) errors.push(`${l.id} step ${i} not completed: ${await bubble()}`);
        if (l.id === 'cf-combo-long') await p.screenshot({path: out + '/b2.png'});
      }
      await p.getByRole('button', {name: i === l.steps.length - 1 ? /Finish lesson/ : /Next/}).click(); await p.waitForTimeout(150);
    }
    done++;
  }
  console.log('lessons finished', done, 'of', total, 'ticked', await p.locator('.lesson b:text("✓")').count());
  for (const g of data.games) {
    await p.locator('.lesson', {hasText: `${g.n}. ${g.white}`}).click(); await p.waitForTimeout(100);
    for (let i = 0; i < g.moves.length; i++) await p.getByRole('button', {name: 'Next ▶'}).click();
    const counter = await p.locator('header b').last().innerText();
    if (counter !== `${g.moves.length}/${g.moves.length}`) errors.push(`game ${g.n} stopped at ${counter}`);
    if (g.n === 1) await p.screenshot({path: out + '/b3.png'});
    await p.locator('header .back').click(); await p.waitForTimeout(100);
  }
  // guessing mode: a wrong move is refused, the right one is accepted
  const g = data.games[1]; await p.locator('.lesson', {hasText: `${g.n}. ${g.white}`}).click(); await tap('Guess his moves'); await p.waitForTimeout(1500);
  await sq('h7'); await sq('h6'); await p.waitForTimeout(300); console.log('WRONG:', await bubble());
  const c = new Chess(); c.move(g.moves[0]); const m = c.move(g.moves[1]); await sq(m.from); await sq(m.to); await p.waitForTimeout(300);
  console.log('RIGHT:', (await bubble()).slice(0, 120), await p.locator('header b').last().innerText());
  await p.setViewportSize({width: 1280, height: 800}); await p.waitForTimeout(300); await p.screenshot({path: out + '/b4.png'});
  console.log('errors', errors); await b.close();
})();
