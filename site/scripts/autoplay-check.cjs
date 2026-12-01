// Autoplay check (src/engine/autoplay.ts): a fresh visit plays the film by itself, station after station, to the
// paper page in a bounded time; input hands it to the visitor at once; the pause button holds it; idle resumes it.
//
//   node scripts/autoplay-check.cjs [port] [m|d|both] [maxSeconds]
//
// m: iPhone 14 profile at 390×664 (touch, step navigation); d: 1440×900 (mouse, Lenis). Exits 1 on a failure.
const { chromium, devices } = require('playwright');
const port = process.argv[2] || '4371';
const which = process.argv[3] || 'both';
const maxS = +(process.argv[4] || 200);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const ok = (c, msg) => {
  console.log(`${c ? 'ok  ' : 'FAIL'} ${msg}`);
  if (!c) fails++;
};

async function open(b, mode) {
  const vp = mode === 'm' ? { width: 390, height: 664 } : { width: 1440, height: 900 };
  const ctx = await b.newContext(mode === 'm' ? { ...devices['iPhone 14'], viewport: vp } : { viewport: vp });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.eliran && window.eliran.autoplay);
  const cdp = mode === 'm' ? await ctx.newCDPSession(page) : null;
  return { ctx, page, cdp, errors };
}
const st = (page) =>
  page.evaluate(() => ({
    ...window.eliran.autoplay.state(),
    y: scrollY,
    paperTop: window.eliran.nav.paperTop(),
    busy: window.eliran.nav.busy(),
    out: document.documentElement.classList.contains('film-out'),
    n: window.eliran.nav.stations.length,
    label: document.querySelector('#auto .auto__label').textContent,
  }));
async function swipe(cdp, dy) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 520 }] });
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: 520 - (dy * i) / 8 }] });
    await sleep(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function fullRun(b, mode) {
  const { ctx, page, errors } = await open(b, mode);
  const t0 = Date.now();
  let s = await st(page);
  ok(s.state === 'play' && s.label === 'השהיה', `${mode}: autoplay on at load, the button reads «השהיה»`);
  ok(await page.evaluate(() => getComputedStyle(document.getElementById('film-skip')).visibility === 'visible'), `${mode}: the skip chip is visible from the start`);
  let ys = [];
  while (Date.now() - t0 < maxS * 1000) {
    await sleep(250);
    s = await st(page);
    ys.push(s.y);
    if (s.state === 'done' && s.y >= s.paperTop - 2 && !s.busy) break;
  }
  const secs = (Date.now() - t0) / 1000;
  ok(s.state === 'done' && s.y >= s.paperTop - 2 && s.out, `${mode}: reached the paper page's top by itself in ${secs.toFixed(1)}s (limit ${maxS}s)`);
  const back = ys.some((y, i) => i && y < ys[i - 1] - 2);
  ok(!back, `${mode}: the film never moved backwards`);
  const visited = await page.evaluate(() => window.eliran.autoplay.visited());
  const order = visited.map((v) => v.k);
  const expect = Array.from({ length: s.n - 1 }, (_, i) => i);
  ok(JSON.stringify(order) === JSON.stringify(expect), `${mode}: every station visited once, in order (${order.length}/${s.n - 1})`);
  const short = visited.filter((v, i) => i + 1 < visited.length && visited[i + 1].t - v.t < v.dwell);
  ok(!short.length, `${mode}: every station held at least its dwell${short.length ? ` (short: ${short.map((v) => v.id)})` : ''}`);
  await sleep(2500);
  const s2 = await st(page);
  ok(Math.abs(s2.y - s.y) < 2, `${mode}: it stays at the paper page's top (no further move)`);
  ok(!errors.length, `${mode}: no page errors${errors.length ? `: ${errors[0]}` : ''}`);
  console.log(`  ${mode}: ${visited.map((v) => `${v.id}:${(v.dwell / 1000).toFixed(1)}`).join(' ')}`);
  await ctx.close();
}

async function input(b, mode) {
  const { ctx, page, cdp } = await open(b, mode);
  // wait for the film to be under way (past the montage), between moves or in one
  await page.waitForFunction(() => window.eliran.nav.where() >= 4, null, { timeout: 60000 });
  await sleep(700);
  const k0 = await page.evaluate(() => window.eliran.nav.where());
  if (mode === 'm') await swipe(cdp, 300);
  else await page.mouse.wheel(0, 240);
  await sleep(120);
  let s = await st(page);
  ok(s.state === 'handed', `${mode}: input hands the film over at once (${s.state})`);
  await sleep(1500);
  const k1 = await page.evaluate(() => window.eliran.nav.where());
  ok(mode === 'm' ? k1 === k0 + 1 : k1 >= k0, `${mode}: the input itself moved the film as by hand (station ${k0} → ${k1})`);
  const y1 = (await st(page)).y;
  await sleep(2000);
  s = await st(page);
  ok(s.state === 'handed' && Math.abs(s.y - y1) < 2 && s.label === 'ניגון', `${mode}: no move of its own after the hand-over; the button reads «ניגון»`);
  // idle on a film shot: it plays on by itself (5s, then the line for ~1s)
  await page.waitForFunction(() => window.eliran.autoplay.state().state === 'play', null, { timeout: 9000 }).catch(() => {});
  s = await st(page);
  ok(s.state === 'play', `${mode}: idle on a film shot, autoplay plays on`);
  const yr = s.y;
  await sleep(2500);
  const k2 = await page.evaluate(() => window.eliran.nav.where());
  const y2 = (await st(page)).y;
  // left between two rests (a wheel), it first settles on the rest of the shot on screen, then moves on
  ok(k2 > k1 || y2 > yr + 2, `${mode}: …and moves on (station ${k1} → ${k2}, y ${Math.round(yr)} → ${Math.round(y2)})`);

  // pause: the film holds, even inside a move; play: on again
  await page.click('#auto');
  s = await st(page);
  ok(s.state === 'paused' && s.label === 'ניגון', `${mode}: the pause button pauses (${s.state})`);
  const yp = s.y;
  await sleep(3000);
  s = await st(page);
  ok(Math.abs(s.y - yp) < 2, `${mode}: paused, nothing moves for 3s`);
  await sleep(4000);
  ok((await st(page)).state === 'paused', `${mode}: a pause is not undone by idleness`);
  await page.focus('#auto');
  await page.keyboard.press('Enter');
  s = await st(page);
  ok(s.state === 'play', `${mode}: the button plays again from the keyboard`);
  await sleep(6000);
  ok((await st(page)).y > yp + 2, `${mode}: …and the film moves on`);

  // the skip chip: straight to the paper page, autoplay stopped
  await page.click('#film-skip');
  await sleep(600);
  s = await st(page);
  ok(s.state === 'done' && Math.abs(s.y - s.paperTop) < 3, `${mode}: the skip chip lands on the paper page and ends autoplay`);
  ok(await page.evaluate(() => getComputedStyle(document.getElementById('film-ctl')).visibility === 'hidden'), `${mode}: the playback controls are gone over the paper page`);
  await ctx.close();
}

async function holds(b) {
  // 1. consent settings dialog holds autoplay; closing it lets it play on
  {
    const { ctx, page } = await open(b, 'd');
    await page.waitForSelector('.consent button', { timeout: 10000 });
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('.consent button')).find((el) => el.textContent.includes('התאמה'));
      btn?.click();
    });
    await page.waitForFunction(() => document.documentElement.classList.contains('consent-dialog-open'), null, { timeout: 5000 });
    const y0 = (await st(page)).y;
    await sleep(4000);
    const y1 = (await st(page)).y;
    ok(Math.abs(y1 - y0) < 2, `hold: consent settings dialog freezes autoplay (y ${Math.round(y0)} → ${Math.round(y1)})`);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.documentElement.classList.contains('consent-dialog-open'), null, { timeout: 5000 });
    await page.waitForFunction((y) => scrollY > y + 2, y1, { timeout: 8000 }).catch(() => {});
    ok((await st(page)).y > y1 + 2, `hold: closing consent settings lets autoplay continue`);
    await ctx.close();
  }
  // 2. chat open holds autoplay; Esc closes it and autoplay plays on
  {
    const { ctx, page } = await open(b, 'd');
    // wait until the CTA is visible (scene 03.2)
    await page.waitForFunction(() => document.documentElement.classList.contains('cta-on'), null, { timeout: 45000 });
    await page.click('#cta');
    await page.waitForFunction(() => document.documentElement.classList.contains('ec-open'), null, { timeout: 10000 });
    const y0 = (await st(page)).y;
    await sleep(4500);
    const y1 = (await st(page)).y;
    ok(Math.abs(y1 - y0) < 2, `hold: open chat freezes autoplay (y ${Math.round(y0)} → ${Math.round(y1)})`);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.documentElement.classList.contains('ec-open'), null, { timeout: 5000 });
    await page.waitForFunction((y) => scrollY > y + 2, y1, { timeout: 8000 }).catch(() => {});
    ok((await st(page)).y > y1 + 2, `hold: closing chat lets autoplay continue`);
    await ctx.close();
  }
  // 3. reduced motion: starts off («ניגון»); pressing the button starts it
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.eliran && window.eliran.autoplay);
    await sleep(3200);
    let s = await st(page);
    ok(s.state === 'off' && s.label === 'ניגון', `reduced: autoplay starts off, button reads «ניגון» (${s.state})`);
    const y0 = s.y;
    await page.click('#auto');
    s = await st(page);
    ok(s.state === 'play' && s.label === 'השהיה', `reduced: clicking the button starts autoplay (${s.state})`);
    await page.waitForFunction((y) => scrollY > y + 2, y0, { timeout: 8000 }).catch(() => {});
    ok((await st(page)).y > y0 + 2, `reduced: …and advances the film`);
    await ctx.close();
  }
}

(async () => {
  const b = await chromium.launch();
  const modes = which === 'both' ? ['m', 'd'] : [which];
  if (which === 'holds') {
    await holds(b);
  } else {
    await Promise.all(modes.map((m) => fullRun(b, m)));
    await Promise.all(modes.map((m) => input(b, m)));
    await holds(b);
  }
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'all ok');
  process.exit(fails ? 1 : 0);
})();
