// Layout (no overlap or clipping), the mute button and looking back during a game, at tablet and phone sizes.
const {chromium} = require('playwright');
process.on('unhandledRejection', e => { console.log(e.message); process.exit(1); });
const out = process.env.OUT;
(async () => {
  const b = await chromium.launch(); const errors = [];
  for (const [name, width, height] of [['pad', 1370, 850], ['phone', 393, 873]]) {
    const p = await b.newPage({viewport: {width, height}});
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
    const tap = t => p.getByRole('button', {name: t}).first().click();
    const unrated = async () => { const u = p.locator('.modal').getByRole('button', {name: 'Unrated', exact: true}); if (await u.count()) await u.click(); };
  const sq = async s => { const bb = await p.locator('.stage .board').boundingBox();
      const flip = await p.evaluate(() => document.querySelector('.stage .board .sq').dataset.sq === 'h1');
      let x = s.charCodeAt(0) - 97, y = 8 - +s[1]; if (flip) { x = 7 - x; y = 7 - y; }
      await p.mouse.click(bb.x + (x + .5) * bb.width / 8, bb.y + (y + .5) * bb.width / 8); };
    const layout = () => p.evaluate(() => {
      const kids = [...document.querySelectorAll('.side>*')].filter(e => e.offsetHeight).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      const bad = [];
      kids.forEach((e, i) => {
        if (e.scrollHeight > e.clientHeight + 2) bad.push('squeezed ' + e.className);
        if (i && e.getBoundingClientRect().top < kids[i - 1].getBoundingClientRect().bottom - 1) bad.push('overlap ' + e.className);
      });
      const nav = document.querySelector('.stage .movenav')?.getBoundingClientRect();
      return {bad, pageScrolls: document.documentElement.scrollHeight > innerHeight + 1, navVisible: nav ? nav.bottom <= innerHeight : null};
    });
    await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(500); await tap('Skip the test'); await p.waitForTimeout(500);
    await p.evaluate(() => go => 0);
    await tap(/Play Coach/); await unrated(); await p.waitForTimeout(3000);
    const color = await p.evaluate(() => JSON.parse(localStorage['stellar.v1']).current.color);
    for (const [from, to] of color === 'w' ? [['e2', 'e4'], ['b1', 'c3']] : [['e7', 'e6'], ['b8', 'c6']]) {
      await sq(from); await sq(to); await p.waitForTimeout(5000);
      if (await p.getByRole('button', {name: 'Continue'}).count()) { await tap('Continue'); await p.waitForTimeout(4000); }
    }
    const pieces = () => p.evaluate(() => [...document.querySelectorAll('.stage .piece')].map(e => e.dataset.p).sort().join());
    const now = await pieces(), saved = () => p.evaluate(() => JSON.parse(localStorage['stellar.v1']).current.sans.join(' '));
    const sans = await saved();
    await tap('First move'); console.log(name, 'start:', await p.locator('.viewing').innerText());
    await tap('Next move'); await tap('Next move'); console.log(name, 'two on:', await p.locator('.viewing').innerText());
    await p.screenshot({path: `${out}/${name}-look.png`});
    await tap('Latest move');
    if (await pieces() !== now || await saved() !== sans) errors.push(name + ': looking back changed the game');
    await tap('Mute voice'); if (await p.evaluate(() => JSON.parse(localStorage['stellar.v1']).settings.voice)) errors.push('not muted'); await tap('Unmute voice');
    console.log(name, 'game', JSON.stringify(await layout()));
    await tap(/Resign|Abort/); await p.locator('.modal').getByRole('button', {name: 'Resign'}).click(); await p.waitForTimeout(400);
    await p.locator('.modal').getByRole('button', {name: 'Game Review'}).click(); await p.waitForTimeout(9000);
    console.log(name, 'review summary', JSON.stringify(await layout()));
    await p.screenshot({path: `${out}/${name}-review0.png`});
    await tap('▶'); await tap('▶'); await p.waitForTimeout(700);
    console.log(name, 'review move', JSON.stringify(await layout()));
    await p.screenshot({path: `${out}/${name}-review.png`});
    await p.close();
  }
  console.log('errors', errors); await b.close();
})();
