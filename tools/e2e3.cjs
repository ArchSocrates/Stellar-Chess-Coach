const {chromium} = require('playwright');
process.on('unhandledRejection', e => { console.log(e.message); process.exit(1); });
const out = process.env.OUT;
(async () => {
  const b = await chromium.launch(); const errors = [];
  const p = await b.newPage({viewport: {width: 393, height: 873}, deviceScaleFactor: 2});
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  // record what would be spoken, exactly as the Android bridge receives it
  await p.addInitScript(() => { window.said = []; window.StellarVoice = {speak: t => said.push(t), stop() {}, available: () => true}; });
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(600); await p.screenshot({path: out + '/g1.png'});
  await p.getByRole('button', {name: 'Skip the test'}).click(); await p.waitForTimeout(1200); await p.screenshot({path: out + '/g2.png'});
  const nav = await p.locator('#nav').boundingBox(), w = nav.width / 5, y = nav.y + nav.height / 2;
  await p.mouse.move(nav.x + w * .5, y); await p.mouse.down(); await p.mouse.move(nav.x + w * 2.3, y, {steps: 8}); await p.screenshot({path: out + '/g3.png'}); await p.mouse.up(); await p.waitForTimeout(700);
  console.log('after drag:', await p.locator('#app').getAttribute('class')); await p.screenshot({path: out + '/g4.png'});
  await p.locator('#nav button', {hasText: 'Home'}).click(); await p.getByRole('button', {name: /Play Coach/}).click(); await p.getByRole('button', {name: 'Unrated', exact: true}).click(); await p.waitForTimeout(1500); await p.screenshot({path: out + '/g5.png'});
  await p.getByRole('button', {name: /Hint/}).click(); await p.waitForTimeout(2000);
  await p.locator('.screen-game .back').click(); await p.locator('#nav button', {hasText: 'More'}).click(); await p.waitForTimeout(700); await p.screenshot({path: out + '/g6.png'});
  console.log('spoken:', await p.evaluate(() => said));
  console.log(await p.evaluate(async () => { const {speakable} = await import('./js/voice.js'); return ['Nxc7+ wins the rook on a8.', 'Better was exd5.', 'O-O then Raxe1#', 'e8=Q+ and Nbd7'].map(speakable); }));
  // render every sound offline: must be audible and must not clip
  const res = await p.evaluate(async () => {
    const m = await import('./js/sound.js'), rate = 44100, names = Object.keys(m.sound), out = [], all = [];
    for (const n of names) {
      const c = new OfflineAudioContext(1, rate * 1.6, rate); m.setContext(c); m.sound[n]();
      const d = (await c.startRendering()).getChannelData(0); let peak = 0; for (const v of d) peak = Math.max(peak, Math.abs(v));
      let end = d.length; while (end && Math.abs(d[end - 1]) < .002) end--;
      out.push(`${n} ${peak.toFixed(2)}`); all.push(...d.slice(0, end), ...new Array(rate * .5).fill(0));
    }
    const pcm = new Int16Array(all.map(v => Math.max(-1, Math.min(1, v)) * 32767));
    let s = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    return {out, names, b64: btoa(s), rate};
  });
  console.log(res.out.join(' | '));
  const pcm = Buffer.from(res.b64, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(res.rate, 24); h.writeUInt32LE(res.rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  require('fs').writeFileSync(out + '/Stellar-sounds-preview.wav', Buffer.concat([h, pcm]));
  console.log('errors', errors); await b.close();
})();
