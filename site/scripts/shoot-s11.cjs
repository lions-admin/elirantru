// node shoot-s11.cjs <outdir> [d|m|both] [reduced]   (preview on :4311)
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'shots11';
const which = process.argv[3] || 'both';
const reduced = process.argv[4] === 'reduced';
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const vps = { d: { width: 1440, height: 900 }, m: { width: 390, height: 844 } };
  for (const bp of which === 'both' ? ['d', 'm'] : [which]) {
    const ctx = await browser.newContext({
      viewport: vps[bp], deviceScaleFactor: 1, reducedMotion: reduced ? 'reduce' : 'no-preference',
      isMobile: bp === 'm', hasTouch: bp === 'm',
    });
    const page = await ctx.newPage();
    const logs = [];
    page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
    page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
    page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
    await page.goto('http://localhost:4311/', { waitUntil: 'networkidle' });
    await sleep(1500);
    const r = await page.evaluate(() => { const s = window.eliran.director.api.scene('11'); return { start: s.start, end: s.end }; });
    const len = r.end - r.start;
    const pts = [-8, 2, 40, 80, 120, 140, len - 1];
    for (const dp of pts) {
      await page.evaluate((p) => window.eliran.seek(p), r.start + dp);
      await sleep(dp === -8 || dp === 2 ? 1800 : 1200);
      await page.screenshot({ path: `${out}/${bp}-${String(dp).padStart(3, '0')}.png`, clip: { x: 0, y: 0, ...vps[bp] } });
    }
    fs.writeFileSync(`${out}/${bp}-console.txt`, logs.join('\n'));
    console.log(bp, 'console:', logs.length ? '\n' + logs.join('\n') : 'clean');
    await ctx.close();
  }
  await browser.close();
})();
