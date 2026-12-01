// node shoot.cjs <outdir> [d|m|both] [extraQuery] [reduced]
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'shots';
const which = process.argv[3] || 'both';
const q = process.argv[4] || '';
const reduced = process.argv[5] === 'reduced';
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
    await page.goto(`http://localhost:4173/${q ? `${q}&noauto` : '?noauto'}`, { waitUntil: 'networkidle' });
    await sleep(3200);
    await page.screenshot({ path: `${out}/${bp}-00.0-load.png`, clip: { x: 0, y: 0, ...vps[bp] } });
    const frames = await page.evaluate(() => window.eliran.director.frames.map((f) => ({ id: f.def.id, start: f.start, end: f.end })));
    const extra = { '01.3': [0.06, 0.5, 0.95], '01.1': [0.25, 0.9], '01.2': [0.6], '03.1': [0.4], '03.2': [0.3, 0.95] };
    for (const f of frames) {
      if (+f.id.split('.')[0] > 3) continue;
      const ts = extra[f.id] || [0.5];
      for (const t of ts) {
        const p = f.start + (f.end - f.start) * t;
        await page.evaluate((p) => window.eliran.seek(p), p);
        await sleep(f.id.startsWith('02') ? 1100 : 2200);
        const st = await page.evaluate(() => window.eliran.state());
        await page.screenshot({ path: `${out}/${bp}-${f.id}-${Math.round(t * 100)}.png`, clip: { x: 0, y: 0, ...vps[bp] } });
        if (st.frame !== f.id) logs.push(`!! expected ${f.id} got ${st.frame} p=${st.p}`);
      }
    }
    // smoke mid-pass at the 01→02 boundary
    const b = frames.find((f) => f.id === '02.1').start;
    for (const dp of [-12, -4, 2]) {
      await page.evaluate((p) => window.eliran.seek(p), b + dp);
      await sleep(dp > 0 ? 350 : 200);
      await page.screenshot({ path: `${out}/${bp}-smoke${dp}.png`, clip: { x: 0, y: 0, ...vps[bp] } });
    }
    // end of page
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await sleep(1500);
    await page.screenshot({ path: `${out}/${bp}-zz-end.png`, clip: { x: 0, y: 0, ...vps[bp] } });
    fs.writeFileSync(`${out}/${bp}-console.txt`, logs.join('\n'));
    console.log(bp, 'console:', logs.length ? '\n' + logs.join('\n') : 'clean');
    await ctx.close();
  }
  await browser.close();
})();
