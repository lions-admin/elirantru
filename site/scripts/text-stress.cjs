// Stuck-text stress test (touch profile). Random fast swipes forwards and backwards, taps,
// and abrupt scrollTo / seek jumps along the whole site; after each one the page is left to
// come to rest and the DOM must show only the text of the current shot.
//
//   node scripts/text-stress.cjs [port] [rounds] [seed] [query] [reduced]
//
// A visible text element (.tx in the stage) must carry data-frame / data-frames naming the
// shot(s) it belongs to, and one of them must be the current shot. Over the paper page (after the
// film), nothing of the film may show: no stage text, and none of the film's fixed chrome (logotype,
// «לתאם ערב», the mobile bar, sound, hint, progress, grain). Exits 1 on any violation.
// Touch input goes through CDP Input.dispatchTouchEvent (real touchstart/move/end + native
// scrolling in Chromium); Input.synthesizeScrollGesture does not work in this headless build.
const { chromium, devices } = require('playwright');

const port = process.argv[2] || '4321';
const rounds = +(process.argv[3] || 80);
let seed = +(process.argv[4] || 7);
const query = process.argv[5] || '';
const reduced = process.argv[6] === 'reduced';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

async function swipe(cdp, dy, ms, x = 195, y0 = 520) {
  const steps = Math.max(3, Math.round(ms / 16));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 - (dy * i) / steps }] });
    await sleep(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

/** Visible stage text that does not belong to the current shot. */
function audit() {
  const st = window.eliran.state();
  const cur = st.frame;
  const vw = innerWidth;
  const vh = innerHeight;
  const out = [];
  const warn = [];
  const seen = (el) => {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return [];
    return [...el.querySelectorAll('.w, .tx-sub')].filter((w) => {
      const c = getComputedStyle(w);
      if (c.visibility === 'hidden' || +c.opacity < 0.05) return false;
      const r = w.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
    });
  };
  for (const el of document.querySelectorAll('#stage .tx')) {
    const parts = seen(el);
    const own = (el.dataset.frames || el.dataset.frame || '').split(/\s+/).filter(Boolean);
    // a shot's own text that is missing at rest (warning only: some modules reveal it later in the shot)
    if (!parts.length) {
      if (el.dataset.frame === cur) warn.push({ kind: 'missing', text: el.getAttribute('aria-label'), cur });
      continue;
    }
    const text = parts.map((w) => w.textContent).join(' ');
    if (!own.length) out.push({ kind: 'untagged', text, cur });
    else if (!own.includes(cur)) out.push({ kind: 'stuck', text, own: own.join(' '), cur });
  }
  // over the paper page: none of the film's fixed chrome
  const paper = document.getElementById('paper');
  if (paper && paper.getBoundingClientRect().top < vh * 0.5) {
    for (const el of document.querySelectorAll('#logo, #cta, #cta-bar, #sound, #hint, #progress, #grain')) {
      const cs = getComputedStyle(el);
      if (cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05) out.push({ kind: 'film chrome over the paper page', text: el.id, cur });
    }
  }
  return { cur, p: +st.p.toFixed(1), bad: out, warn };
}

/** Wait until the shot has not changed for `still` ms and no step move is running. */
async function rest(page, still = 900, max = 16000) {
  const t0 = Date.now();
  let last = null;
  let since = Date.now();
  while (Date.now() - t0 < max) {
    const s = await page.evaluate(() => ({ f: window.eliran.state().frame, busy: !!window.eliran.nav?.busy() }));
    const key = `${s.f}|${s.busy}`;
    if (key !== last) {
      last = key;
      since = Date.now();
    } else if (!s.busy && Date.now() - since >= still) return;
    await sleep(120);
  }
}

(async () => {
  const b = await chromium.launch();
  const { defaultBrowserType, ...iphone } = devices['iPhone 14'];
  const ctx = await b.newContext({ ...iphone, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const cdp = await ctx.newCDPSession(page);
  await page.goto(`http://localhost:${port}/${query ? `${query}&noauto` : '?noauto'}`, { waitUntil: 'networkidle' });
  await sleep(2500);
  const total = await page.evaluate(() => window.eliran.director.total);
  const fails = [];
  const counts = {};
  for (let i = 0; i < rounds; i++) {
    const r = rnd();
    let what;
    if (r < 0.34) {
      const dy = 250 + rnd() * 350;
      const ms = 40 + rnd() * 120;
      what = `swipe up ${dy | 0}px/${ms | 0}ms`;
      await swipe(cdp, dy, ms);
    } else if (r < 0.56) {
      const dy = 250 + rnd() * 350;
      const ms = 40 + rnd() * 120;
      what = `swipe down ${dy | 0}px/${ms | 0}ms`;
      await swipe(cdp, -dy, ms, 195, 300);
    } else if (r < 0.66) {
      // a burst: several swipes without waiting (mid-transition reversals)
      const n = 2 + Math.floor(rnd() * 4);
      const seq = [];
      for (let k = 0; k < n; k++) {
        const up = rnd() < 0.6;
        seq.push(up ? '+' : '-');
        await swipe(cdp, up ? 320 : -320, 50, 195, up ? 560 : 280);
        await sleep(40 + rnd() * 250);
      }
      what = `burst ${seq.join('')}`;
    } else if (r < 0.84) {
      const p = rnd() * total;
      what = `seek ${p.toFixed(0)}`;
      await page.evaluate((p) => window.eliran.seek(p), p);
    } else {
      const f = rnd();
      what = `scrollTo ${(f * 100).toFixed(0)}%`;
      await page.evaluate((f) => window.scrollTo(0, f * (document.documentElement.scrollHeight - innerHeight)), f);
    }
    // sometimes check in the middle of things too (no rest): only stuck text from before the
    // last cut counts here, so this is reported but not failed
    await rest(page);
    const a = await page.evaluate(audit);
    counts[a.cur] = (counts[a.cur] || 0) + 1;
    const line = `${String(i).padStart(3)} ${what.padEnd(26)} -> ${a.cur} p=${a.p}`;
    if (a.bad.length) {
      fails.push({ i, what, ...a });
      console.log(`${line}  FAIL ${a.bad.map((x) => `[${x.kind} «${x.text}»${x.own ? ` of ${x.own}` : ''}]`).join(' ')}`);
    } else console.log(line + (a.warn.length ? `  (warn: ${a.warn.map((x) => `${x.kind} «${x.text}»`).join(' ')})` : ''));
  }
  console.log(`\nshots visited at rest: ${Object.keys(counts).length}`);
  console.log(`violations: ${fails.length} / ${rounds}`);
  if (errs.length) console.log('page errors:', errs.slice(0, 8));
  await b.close();
  process.exit(fails.length || errs.length ? 1 : 0);
})();
