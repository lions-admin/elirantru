// Timed captures of one cut.  node scripts/probe-04-07.cjs <outdir> <d|m> <port> <frameId> [ms,ms,...] [reduced]
const { chromium } = require('playwright');
const fs = require('fs');
const [out, bp, port, id, list, red] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  const vp = bp === 'm' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: bp === 'm', hasTouch: bp === 'm', reducedMotion: red === 'reduced' ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${port}/?noauto`, { waitUntil: 'networkidle' });
  await sleep(2000);
  const f = await page.evaluate((id) => window.eliran.director.frames.map((f) => ({ id: f.def.id, start: f.start })).find((f) => f.id === id), id);
  await page.evaluate((p) => window.eliran.seek(p), f.start - 2);
  await sleep(2500);
  await page.evaluate((p) => window.eliran.seek(p), f.start + 2);
  const t0 = Date.now();
  for (const ms of (list || '100,400,700,1000,1600').split(',').map(Number)) {
    const w = ms - (Date.now() - t0);
    if (w > 0) await sleep(w);
    await page.screenshot({ path: `${out}/${bp}-${id}-${ms}.jpg`, type: 'jpeg', quality: 60 });
  }
  await browser.close();
})();
