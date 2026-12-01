// Touch walk: load → through the film → the paper page (native scrolling down to the colophon and back
// up) → back into the film → back to the top, with real touch events (iPhone 14 profile).
// Screenshots the opening on its own clock, every station at rest, the montage while it plays,
// the paper page while it scrolls, and checks that each swipe in the film advances exactly one
// station, that the paper page scrolls natively (no trap, no pull back into the film), that a
// fling up the paper page stops at its top, that one swipe down at its top re-enters the film's
// last station, and that no stray text is on screen.
//
//   node scripts/touch-walk.cjs <outdir> [port] [query] [reduced]
//
// Swipes are the slow 380px / 140ms gesture that used to cross 55vh and skip montage shots.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'touch-walk';
const port = process.argv[3] || '4321';
const query = process.argv[4] || '';
const reduced = process.argv[5] === 'reduced';
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function swipe(cdp, dy, ms = 140, x = 195) {
  const y0 = dy > 0 ? 600 : 260;
  const steps = Math.max(3, Math.round(ms / 16));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 - (dy * i) / steps }] });
    await sleep(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
async function tap(cdp, x = 195, y = 420) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await sleep(60);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

const state = (page) =>
  page.evaluate(() => {
    const s = window.eliran.state();
    const n = window.eliran.nav;
    const k = n.where();
    const vh = innerHeight;
    // visible stage text that is not the current shot's
    const stray = [];
    for (const el of document.querySelectorAll('#stage .tx')) {
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden') continue;
      const on = [...el.querySelectorAll('.w, .tx-sub')].some((w) => {
        const r = w.getBoundingClientRect();
        return +getComputedStyle(w).opacity > 0.05 && r.bottom > 0 && r.top < vh;
      });
      if (!on) continue;
      const own = (el.dataset.frames || el.dataset.frame || '').split(/\s+/);
      if (!own.includes(s.frame)) stray.push(el.getAttribute('aria-label'));
    }
    return { frame: s.frame, p: +s.p.toFixed(1), y: Math.round(scrollY), k, id: n.stations[k].id, kind: n.stations[k].kind, busy: n.busy(), n: n.stations.length, stray };
  });

async function settle(page, still = 700, max = 20000) {
  const t0 = Date.now();
  let last = '';
  let since = Date.now();
  let s;
  while (Date.now() - t0 < max) {
    s = await state(page);
    const key = `${s.frame}|${s.y}|${s.busy}`;
    if (key !== last) {
      last = key;
      since = Date.now();
    } else if (!s.busy && Date.now() - since >= still) return s;
    await sleep(100);
  }
  return s;
}

(async () => {
  const b = await chromium.launch();
  const { defaultBrowserType, ...iphone } = devices['iPhone 14'];
  const ctx = await b.newContext({ ...iphone, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  // the consent banner (src/consent) is answered beforehand: its swipes are ignored by design, and this walk
  // swipes from y=600, which is on the banner at this viewport. Banner gestures: scratch test, not here.
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('eliran.consent'))
      localStorage.setItem('eliran.consent', JSON.stringify({ v: 1, date: new Date().toISOString(), choices: { necessary: true, preferences: false, analytics: false, marketing: false } }));
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const cdp = await ctx.newCDPSession(page);
  const shot = (name) => page.screenshot({ path: `${out}/${name}.png` });
  await page.goto(`http://localhost:${port}/${query ? `${query}&noauto` : '?noauto'}`, { waitUntil: 'domcontentloaded' });
  // the opening on its own clock, no input
  const t0 = Date.now();
  for (const t of [300, 1000, 1600, 2200, 3200]) {
    await sleep(Math.max(0, t - (Date.now() - t0)));
    await shot(`a-open-${String(t).padStart(4, '0')}ms`);
    const s = await state(page);
    console.log(`open +${t}ms ${s.frame} p=${s.p}`, await page.evaluate(() => document.documentElement.classList.contains('hint-on') ? 'hint' : ''));
  }
  let s = await settle(page);
  const log = [];
  const bad = [];
  let i = 0;
  const rec = async (tag, prev) => {
    log.push(`${tag} ${s.id} (${s.kind}) frame=${s.frame} p=${s.p}`);
    console.log(log[log.length - 1], s.stray.length ? `STRAY ${s.stray.join(' | ')}` : '');
    if (s.stray.length) bad.push(`${tag}: stray text ${s.stray.join(' | ')}`);
    await shot(`${tag}-${s.id.replace('.', '_')}`);
  };
  await rec('b00', null);
  // forward through the film to the paper page
  let guard = 0;
  while (s.kind !== 'paper' && guard++ < 80) {
    const before = s;
    i++;
    const tag = `b${String(i).padStart(2, '0')}`;
    if (i === 3) await tap(cdp);
    else await swipe(cdp, 380, 140);
    if (before.kind === 'timed' || (before.k + 1 < before.n && (await page.evaluate((k) => window.eliran.nav.stations[k].kind, before.k + 1)) === 'timed')) {
      // the montage plays by itself: catch each word
      for (let w = 0; w < 12; w++) {
        await sleep(560);
        const m = await state(page);
        if (!m.busy) break;
        await shot(`${tag}-play-${String(w).padStart(2, '0')}-${m.frame.replace('.', '_')}`);
        if (m.stray.length) {
          // the word of the shot just left may still be playing its exit: only a word that stays is stuck
          await sleep(650);
          const m2 = await state(page);
          if (m2.frame === m.frame && m2.stray.length) bad.push(`${tag} montage ${m.frame}: stray ${m2.stray.join(' | ')}`);
        }
      }
    }
    s = await settle(page);
    if (s.k !== before.k + 1) bad.push(`${tag}: ${before.id} -> ${s.id} (expected station ${before.k + 1})`);
    await rec(tag);
  }
  // the paper page: at rest its first screen is in place (the film's end), then it scrolls natively
  const top = await page.evaluate(() => window.eliran.nav.paperTop());
  if (Math.abs(s.y - top) > 2) bad.push(`paper: rests at y=${s.y}, its top is ${top}`);
  const lock = () => page.evaluate(() => document.documentElement.classList.contains('nav-lock'));
  if (await lock()) bad.push('paper: still locked at its top');
  const maxY = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  let n = 0;
  let lastY = s.y;
  while (s.y < maxY - 4 && n++ < 60) {
    await swipe(cdp, 420, 160);
    s = await settle(page, 500);
    if (s.y <= lastY) {
      bad.push(`paper down ${n}: did not scroll (y=${s.y})`);
      break;
    }
    if (s.kind !== 'paper') bad.push(`paper down ${n}: station ${s.id}`);
    lastY = s.y;
    if (n % 3 === 1) await shot(`p-down-${String(n).padStart(2, '0')}`);
  }
  await shot('p-down-end');
  console.log(`paper: ${n} swipes down to y=${s.y} of ${maxY}`);
  if (s.y < maxY - 4) bad.push(`paper: did not reach the colophon (y=${s.y} of ${maxY})`);
  // a hard fling up from the colophon region: native momentum, which must stop at the paper page's top
  for (let f = 0; f < 40; f++) {
    await swipe(cdp, -700, 60);
    await sleep(120);
    const y = await page.evaluate(() => scrollY);
    if (y <= top + 2) break;
  }
  s = await settle(page, 900);
  await shot('p-up-top');
  console.log(`paper: back up, rests at y=${s.y} (top ${top}) station ${s.id}`);
  if (s.kind !== 'paper' || Math.abs(s.y - top) > 2) bad.push(`paper up: rests at ${s.id} y=${s.y}, expected the paper page's top ${top}`);
  if (s.stray.length) bad.push(`paper up: stray text ${s.stray.join(' | ')}`);
  // and back up to the top
  guard = 0;
  let j = 0;
  while (!(s.k === 0) && guard++ < 80) {
    const before = s;
    j++;
    const tag = `c${String(j).padStart(2, '0')}`;
    await swipe(cdp, -380, 140);
    s = await settle(page);
    if (s.k !== before.k - 1) bad.push(`${tag}: ${before.id} -> ${s.id} (expected station ${before.k - 1})`);
    await rec(tag);
  }
  fs.writeFileSync(`${out}/log.txt`, [...log, '', ...bad, ...errs.map((e) => `[error] ${e}`)].join('\n'));
  console.log(`\n${bad.length ? 'PROBLEMS:\n' + bad.join('\n') : 'every swipe advanced exactly one station; the paper page scrolled natively and released into the film at its top; no stray text'}`);
  if (errs.length) console.log('page errors:', errs);
  await b.close();
  process.exit(bad.length || errs.length ? 1 : 0);
})();
