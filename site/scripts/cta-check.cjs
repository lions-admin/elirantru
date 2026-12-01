// Every «לתאם ערב» opens the chat, in the film and in the paper page; Esc closes it and returns focus to the
// link that opened it; WhatsApp links stay plain; the skip link lands on the paper page's top with focus on its main.
// node scripts/cta-check.cjs [port]
const { chromium } = require('playwright');
const port = process.argv[2] || '4180';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch();
  const out = [];
  let fails = 0;
  for (const bp of ['d', 'm']) {
    const vp = bp === 'd' ? { width: 1440, height: 900 } : { width: 390, height: 844 };
    const ctx = await b.newContext({ viewport: vp, isMobile: bp === 'm', hasTouch: bp === 'm' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await page.goto(`http://localhost:${port}/?noauto`, { waitUntil: 'networkidle' });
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
    const tryClick = async (name, sel, { scroll = false } = {}) => {
      const el = await page.$(sel);
      if (!el) {
        fails++;
        return out.push(`${bp} ${name}: NOT FOUND`);
      }
      if (scroll) {
        await page.evaluate((s) => {
          const e = document.querySelector(s);
          window.eliran.scroll.to(e.getBoundingClientRect().top + scrollY - innerHeight * 0.4);
        }, sel);
        await sleep(900);
      }
      const vis = await el.isVisible();
      try { await el.click({ timeout: 3000 }); } catch (e) { fails++; return out.push(`${bp} ${name}: click failed (${e.message.split('\n')[0]})`); }
      await sleep(1100);
      const o = await open();
      const hash = await page.evaluate(() => location.hash);
      if (!o) fails++;
      let line = `${bp} ${name}: visible=${vis} chat=${o} hash=${hash || '-'}`;
      if (o) {
        await page.keyboard.press('Escape');
        await sleep(600);
        const back = await page.evaluate((s) => document.activeElement === document.querySelector(s), sel);
        const still = await open();
        if (!back || still) fails++;
        line += ` · Esc: chat=${still} focus back=${back}`;
      }
      out.push(line);
    };
    // the film
    await seekTo('04', 0, 0.5);
    await tryClick('film CTA', bp === 'd' ? '#cta' : '#cta-bar-btn');
    await seekTo('06', 3, 0.5);
    await tryClick('06.4 in-frame', '.k47-cta');
    out.push(`${bp}   06.4 cta-inframe=${await page.evaluate(() => document.documentElement.classList.contains('cta-inframe'))}`);
    await seekTo('12', 0, 0.6);
    await tryClick('12.1 film CTA', bp === 'd' ? '#cta' : '#cta-bar-btn');
    // the paper page (arrived at from the film)
    await page.evaluate(() => window.eliran.scroll.to(window.eliran.nav.paperTop()));
    await sleep(1500);
    out.push(`${bp}   at the paper page: film-out=${await page.evaluate(() => document.documentElement.classList.contains('film-out'))}`);
    await tryClick('header action', '.site-header__action');
    await tryClick('hero primary', '.hero .btn--primary');
    await tryClick('index primary', '.index-band__action .btn--primary', { scroll: true });
    await tryClick('closing primary', '.closing .btn--primary', { scroll: true });
    const wa = await page.$$eval('#paper a[href^="https://wa.me"]', (as) => as.length);
    out.push(`${bp} WhatsApp links (plain): ${wa}`);
    out.push(`${bp} #contact in the colophon: ${await page.evaluate(() => !!document.querySelector('.colophon #contact a[href^="https://wa.me"]'))}`);
    const ctas = await page.$$eval('a[href="#contact"]', (as) => as.map((a) => a.textContent.trim()));
    out.push(`${bp} every a[href="#contact"] reads: ${[...new Set(ctas)].join(' | ')} (${ctas.length})`);
    // keyboard: reload, Tab to the skip link, Enter
    await page.goto(`http://localhost:${port}/?noauto`, { waitUntil: 'networkidle' });
    await sleep(1500);
    await page.keyboard.press('Tab');
    const f1 = await page.evaluate(() => document.activeElement?.id);
    await page.keyboard.press('Enter');
    await sleep(1500);
    const st = await page.evaluate(() => ({
      y: Math.round(scrollY), top: Math.round(window.eliran.nav.paperTop()), f: document.activeElement?.id || document.activeElement?.className,
      out: document.documentElement.classList.contains('film-out'),
    }));
    if (f1 !== 'skip' || Math.abs(st.y - st.top) > 2 || st.f !== 'main') fails++;
    out.push(`${bp} skip: first Tab=${f1} -> y=${st.y} (paper top ${st.top}), focus ${st.f}, film-out=${st.out}`);
    await page.screenshot({ path: `${process.env.SHOTS || '/tmp'}/cta-${bp}-after-skip.png` });
    const seq = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      await sleep(300);
      seq.push(await page.evaluate(() => `${document.activeElement?.tagName}.${document.activeElement?.className}:${(document.activeElement?.textContent || '').trim().slice(0, 16)}`));
    }
    out.push(`${bp} tabs after skip: ${seq.join(' / ')}`);
    // the chat by keyboard from the paper page: focus the hero primary and press Enter
    await page.focus('.hero .btn--primary');
    await page.keyboard.press('Enter');
    await sleep(1100);
    const kb = await open();
    if (!kb) fails++;
    out.push(`${bp} hero primary by Enter: chat=${kb}`);
    await page.keyboard.press('Escape');
    await sleep(400);
    out.push(`${bp} errors: ${errs.length ? errs.join(' ; ') : 'none'}`);
    if (errs.length) fails++;
    await ctx.close();
  }
  console.log(out.join('\n'));
  console.log(fails ? `\n${fails} problem(s)` : '\nall good');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
