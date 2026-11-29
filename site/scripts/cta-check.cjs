// Every «לתאם ערב» opens the chat; WhatsApp links stay plain; keyboard: skip link, chat Esc, scene 11 focus.
// node scripts/cta-check.cjs [port]
const { chromium } = require('playwright');
const port = process.argv[2] || '4180';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const bp of ['d', 'm']) {
    const vp = bp === 'd' ? { width: 1440, height: 900 } : { width: 390, height: 844 };
    const ctx = await b.newContext({ viewport: vp, isMobile: bp === 'm', hasTouch: bp === 'm' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
    await sleep(1200);
    const seekTo = async (sc, fi, t) => {
      await page.evaluate(([sc, fi, t]) => {
        const r = window.eliran.director.api.scene(sc);
        const f = r.frames[fi];
        window.eliran.seek(r.start + f.start + (f.end - f.start) * t);
      }, [sc, fi, t]);
      await sleep(2200);
    };
    const open = () => page.evaluate(() => { const r = document.querySelector('.ec-root'); return !!r && !r.hidden; });
    const tryClick = async (name, sel) => {
      const el = await page.$(sel);
      if (!el) return out.push(`${bp} ${name}: NOT FOUND`);
      const vis = await el.isVisible();
      try { await el.click({ timeout: 3000 }); } catch (e) { return out.push(`${bp} ${name}: click failed (${e.message.split('\n')[0]})`); }
      await sleep(900);
      const o = await open();
      const hash = await page.evaluate(() => location.hash);
      out.push(`${bp} ${name}: visible=${vis} chat=${o} hash=${hash}`);
      if (o) {
        await page.keyboard.press('Escape');
        await sleep(500);
        const fo = await page.evaluate(() => document.activeElement?.className || document.activeElement?.id);
        out.push(`${bp}   Esc: chat=${await open()} focus->${fo}`);
      }
    };
    await seekTo('04', 0, 0.5);
    await tryClick('chrome CTA', bp === 'd' ? '#cta' : '#cta-bar');
    await seekTo('06', 3, 0.5);
    await tryClick('06.4 in-frame', '.k47-cta');
    out.push(`${bp}   06.4 cta-inframe=${await page.evaluate(() => document.documentElement.classList.contains('cta-inframe'))}`);
    await seekTo('11', 0, 0.995);
    await tryClick('11 button', '.s11-btn');
    out.push(`${bp}   11 wa href=${await page.$eval('.s11-wa', (a) => a.getAttribute('href'))}`);
    await seekTo('12', 2, 0.6);
    await sleep(1500);
    await tryClick('12.3 button', '.s12-btn');
    const ft = await page.$$eval('#site-footer a', (as) => as.map((a) => `${a.textContent.trim() || a.getAttribute('aria-label')}=>${a.getAttribute('href')}`));
    out.push(`${bp} footer links: ${ft.join(' | ')}`);
    out.push(`${bp} #contact in footer: ${await page.evaluate(() => !!document.querySelector('#site-footer #contact a[href^="https://wa.me"]'))}`);
    // keyboard: reload, Tab to the skip link, Enter
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
    await sleep(1500);
    await page.keyboard.press('Tab');
    const f1 = await page.evaluate(() => document.activeElement?.id);
    await page.keyboard.press('Enter');
    await sleep(2500);
    const st = await page.evaluate(() => ({ s: window.eliran.state().frame, f: document.activeElement?.id || document.activeElement?.className }));
    out.push(`${bp} skip: first Tab=${f1} -> frame ${st.s}, focus ${st.f}`);
    const seq = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      await sleep(400);
      seq.push(await page.evaluate(() => `${document.activeElement?.tagName}.${document.activeElement?.className}:${(document.activeElement?.textContent || '').trim().slice(0, 16)}`));
    }
    out.push(`${bp} tabs after skip: ${seq.join(' / ')}`);
    // the chat by keyboard: focus the s11 button and press Enter
    await page.focus('.s11-btn');
    await sleep(600);
    await page.keyboard.press('Enter');
    await sleep(900);
    out.push(`${bp} s11 button by Enter: chat=${await open()}`);
    await page.keyboard.press('Escape');
    await sleep(400);
    out.push(`${bp} errors: ${errs.length ? errs.join(' ; ') : 'none'}`);
    await ctx.close();
  }
  console.log(out.join('\n'));
  await b.close();
})();
