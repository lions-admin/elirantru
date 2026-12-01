// Capture scenes 04–07.  node scripts/shoot-04-07.cjs <outdir> [d|m|both] [port] [reduced] [only-frame-prefix]
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'shots-04-07';
const which = process.argv[3] || 'both';
const port = process.argv[4] || '4317';
const reduced = process.argv[5] === 'reduced';
const only = process.argv[6] || '';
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
    await page.goto(`http://localhost:${port}/?noauto`, { waitUntil: 'networkidle' });
    await sleep(2500);
    const frames = await page.evaluate(() => window.eliran.director.frames.map((f) => ({ id: f.def.id, start: f.start, end: f.end })));
    const shoot = async (name) => page.screenshot({ path: `${out}/${bp}-${name}.png`, clip: { x: 0, y: 0, ...vps[bp] } });
    const seek = (p) => page.evaluate((p) => window.eliran.seek(p), p);
    const fr = (id) => frames.find((f) => f.id === id);
    // walk in from the previous frame so cuts and text run as they would when scrolling
    const extra = { '04.1': [0.2, 0.8], '05.1': [0.5], '05.2': [0.2, 0.9], '05.3': [0.5], '06.1': [0.1, 0.9], '06.3': [0.1, 0.5, 0.62, 0.9], '07.1': [0.2, 0.9] };
    for (const f of frames) {
      const n = +f.id.split('.')[0];
      if (n < 4 || n > 7) continue;
      if (only && !f.id.startsWith(only)) continue;
      for (const t of extra[f.id] || [0.5]) {
        await seek(f.start - 3);
        await sleep(300);
        await seek(f.start + (f.end - f.start) * t);
        await sleep(2600);
        const st = await page.evaluate(() => window.eliran.state());
        if (st.frame !== f.id) logs.push(`!! expected ${f.id} got ${st.frame} p=${st.p}`);
        await shoot(`${f.id}-${Math.round(t * 100)}`);
      }
    }
    if (!only) {
      // mid-cut moments
      const mid = async (id, ms, name) => {
        await seek(fr(id).start - 2);
        await sleep(800);
        await seek(fr(id).start + 2);
        await sleep(ms);
        await page.screenshot({ path: `${out}/${bp}-${name}.jpg`, type: 'jpeg', quality: 70, clip: { x: 0, y: 0, ...vps[bp] } });
      };
      await mid('05.3', 150, 'cut-05.3-open-a');
      await mid('05.3', 550, 'cut-05.3-open-b');
      await mid('07.2', 450, 'cut-07.2-open');
      await mid('04.1', 1200, 'cut-04.1-in');
      await mid('06.1', 300, 'cut-06.1-in');
      // the 06·3 flip mid-dissolve and settled
      await seek(fr('06.3').start + (fr('06.3').end - fr('06.3').start) * 0.4);
      await sleep(1500);
      await seek(fr('06.3').start + (fr('06.3').end - fr('06.3').start) * 0.6);
      await sleep(90);
      await page.screenshot({ path: `${out}/${bp}-seq-mid.jpg`, type: 'jpeg', quality: 70, clip: { x: 0, y: 0, ...vps[bp] } });
      if (frames.some((f) => f.id === '08.1')) await mid('08.1', 120, 'cut-08.1-in');
    }
    fs.writeFileSync(`${out}/${bp}-console.txt`, logs.join('\n'));
    console.log(bp, 'console:', logs.length ? '\n' + logs.join('\n') : 'clean');
    await ctx.close();
  }
  await browser.close();
})();
