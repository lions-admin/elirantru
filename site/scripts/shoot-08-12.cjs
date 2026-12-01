// node shoot.cjs <outdir> [d|m|both] [extraQuery] [reduced] [port] [onlyFramesPrefixCsv]
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'shots';
const which = process.argv[3] || 'both';
const q = process.argv[4] || '';
const reduced = process.argv[5] === 'reduced';
const port = process.argv[6] || '4318';
const only = (process.argv[7] || '08,09,10,12').split(',');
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
    await page.goto(`http://localhost:${port}/${q ? `${q}&noauto` : '?noauto'}`, { waitUntil: 'networkidle' });
    await sleep(1500);
    const frames = await page.evaluate(() => window.eliran.director.frames.map((f) => ({ id: f.def.id, start: f.start, end: f.end })));
    const extra = {
      '09.1': [0.1, 0.5, 0.9], '10.1': [0.5], '10.4': [0.6],
      '12.1': [0.6], '12.2': [0.15, 0.35, 0.5, 0.65, 0.8, 0.95], '12.3': [0.5],
    };
    // approach scene 08 from the previous scene so the loader has the scene
    const first = frames.find((f) => only.some((o) => f.id.startsWith(o + '.')));
    await page.evaluate((p) => window.eliran.seek(p), first.start - 2);
    await sleep(1500);
    for (const f of frames) {
      if (!only.some((o) => f.id.startsWith(o + '.'))) continue;
      const ts = extra[f.id] || [0.5];
      for (const t of ts) {
        const p = f.start + (f.end - f.start) * t;
        await page.evaluate((p) => window.eliran.seek(p), p);
        await sleep(f.id === '12.2' ? 700 : 2600);
        const st = await page.evaluate(() => window.eliran.state());
        await page.screenshot({ path: `${out}/${bp}-${f.id}-${Math.round(t * 100)}.png`, clip: { x: 0, y: 0, ...vps[bp] } });
        if (st.frame !== f.id) logs.push(`!! expected ${f.id} got ${st.frame} p=${st.p}`);
      }
    }
    // end of page: footer
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await sleep(1800);
    await page.screenshot({ path: `${out}/${bp}-zz-end.png`, clip: { x: 0, y: 0, ...vps[bp] } });
    fs.writeFileSync(`${out}/${bp}-console.txt`, logs.join('\n'));
    console.log(bp, 'console:', logs.length ? '\n' + logs.join('\n') : 'clean');
    await ctx.close();
  }
  await browser.close();
})();
