// keyboard + reduced-motion check for scene 11 (preview on :4311)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [name, vp, rm] of [['d', { width: 1440, height: 900 }, 'no-preference'], ['m', { width: 390, height: 844 }, 'no-preference'], ['d-reduced', { width: 1440, height: 900 }, 'reduce']]) {
    const page = await (await b.newContext({ viewport: vp, reducedMotion: rm })).newPage();
    const logs = [];
    page.on('pageerror', (e) => logs.push(e.message));
    await page.goto('http://localhost:4311/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const s = await page.evaluate(() => window.eliran.director.api.scene('11').start);
    await page.evaluate((p) => window.eliran.seek(p), s + 2);
    await page.waitForTimeout(1800);
    const y0 = await page.evaluate(() => scrollY);
    const seen = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(600);
      seen.push(await page.evaluate(() => {
        const a = document.activeElement;
        const r = a.getBoundingClientRect();
        return (a.textContent || '').trim().slice(0, 14) + '|' + Math.round(r.top) + '-' + Math.round(r.bottom) + '|y' + Math.round(scrollY);
      }));
    }
    console.log(name, 'startY', y0, seen, logs);
    await page.screenshot({ path: process.argv[2] + `/kb-${name}.png` });
  }
  await b.close();
})();
