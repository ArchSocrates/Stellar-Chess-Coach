const {chromium} = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(500);
  console.log(await p.evaluate(async () => {
    const {judgeLive, explainText} = await import('./js/coach.js');
    const cases = [
      ['hang queen', 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'Nxe5'],
      ['miss fork', 'r3k3/pp3ppp/8/3N4/8/8/PP3PPP/4K3 w - - 0 1', 'a3'],
      ['allow mate', 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2', 'g4'],
      ['mate found', '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', 'Re8#']];
    const out = [];
    for (const [n, f, m] of cases) { const j = await judgeLive(f, m, []); out.push(`== ${n}: ${j.cls}\n${explainText(j.explain)}`); }
    return out.join('\n');
  }));
  await b.close();
})();
