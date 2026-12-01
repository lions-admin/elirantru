// Consent walk: the film on a first visit (no consent record), the banner left unanswered. Steps through every
// station (phones: real touch swipes that start above the banner, as a visitor's thumb would; desktop: the step
// navigation's own move to the next station), screenshots each one at rest (and the montage words while they play), and measures every visible line of
// film text against the banner / strip and the chrome: a line under the banner is a failure, and so is the sound
// toggle touching the skip chip, the hint, the progress line, the banner or a line of text.
//
//   node scripts/consent-walk.cjs <outdir> [port] [sizes: ms,s,m,d] [shots: 1|0]
//
//   ms 390×664 (iPhone Safari's real viewport)   s 320×568   m 390×844   d 1440×900
// Writes <outdir>/<size>-NN-<station>.png and <outdir>/consent-walk.json; prints the clearances.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const out = process.argv[2] || 'consent-walk';
const port = process.argv[3] || '4361';
const sizes = (process.argv[4] || 'ms,s,m,d').split(',');
const shots = (process.argv[5] ?? '1') !== '0';
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VPS = {
  ms: { width: 390, height: 664, mobile: true },
  s: { width: 320, height: 568, mobile: true },
  m: { width: 390, height: 844, mobile: true },
  d: { width: 1440, height: 900, mobile: false },
};

/** In the page: text lines, the banner, the chrome. */
function measure() {
  const vw = innerWidth;
  const vh = innerHeight;
  const h = document.documentElement;
  const R = (r) => ({ x: r.left, y: r.top, w: r.width, h: r.height });
  const opa = (el) => {
    let o = 1;
    for (let e = el; e && e !== h; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none') return 0;
      o *= +cs.opacity;
    }
    return o;
  };
  const shown = (el) => el && getComputedStyle(el).visibility !== 'hidden' && opa(el) > 0.05;
  const union = (rs) => {
    const x0 = Math.min(...rs.map((r) => r.x));
    const y0 = Math.min(...rs.map((r) => r.y));
    return { x: x0, y: y0, w: Math.max(...rs.map((r) => r.x + r.w)) - x0, h: Math.max(...rs.map((r) => r.y + r.h)) - y0 };
  };
  const lines = [];
  for (const tx of document.querySelectorAll('#text-layer .tx')) {
    if (getComputedStyle(tx).visibility === 'hidden') continue;
    const ws = [...tx.querySelectorAll('.w')].map((w) => ({ w, r: R(w.getBoundingClientRect()), o: opa(w) })).filter((x) => x.o > 0.05 && x.r.w > 0 && x.r.y < vh && x.r.y + x.r.h > 0);
    const rows = [];
    for (const x of ws) {
      const cy = x.r.y + x.r.h / 2;
      const row = rows.find((r) => Math.abs(r.cy - cy) < x.r.h * 0.35);
      if (row) row.ws.push(x);
      else rows.push({ cy, ws: [x] });
    }
    for (const row of rows) {
      row.ws.sort((a, b) => b.r.x - a.r.x);
      lines.push({ text: row.ws.map((x) => x.w.textContent).join(' '), rect: union(row.ws.map((x) => x.r)), op: Math.min(...row.ws.map((x) => x.o)) });
    }
    const sub = tx.querySelector('.tx-sub');
    if (sub && opa(sub) > 0.05) {
      const node = sub.firstChild;
      if (node && node.nodeType === 3) {
        const s = node.textContent;
        const rg = document.createRange();
        const ls = [];
        for (let i = 0; i < s.length; i++) {
          rg.setStart(node, i);
          rg.setEnd(node, i + 1);
          const r = rg.getBoundingClientRect();
          if (!r.width) continue;
          const cy = r.top + r.height / 2;
          let L = ls.find((l) => Math.abs(l.cy - cy) < r.height * 0.4);
          if (!L) ls.push((L = { cy, t: '', rs: [] }));
          L.t += s[i];
          L.rs.push(R(r));
        }
        for (const L of ls) lines.push({ text: L.t.trim(), rect: union(L.rs), op: opa(sub) });
      }
    }
    for (const c of tx.querySelectorAll('.k47-cta')) if (shown(c)) lines.push({ text: c.textContent.trim(), rect: R(c.getBoundingClientRect()), op: opa(c) });
  }
  const logo = document.getElementById('logo');
  const name = logo?.querySelector('.film-logo__name');
  if (logo && name && shown(logo) && !logo.classList.contains('is-corner')) {
    const lws = [...name.querySelectorAll('.logo-w')].filter((w) => opa(w) > 0.05);
    if (lws.length) lines.push({ text: name.textContent.trim(), rect: union(lws.map((w) => R(w.getBoundingClientRect()))), op: Math.min(...lws.map(opa)) });
  }
  const chrome = {};
  const add = (k, el) => {
    if (!shown(el)) return;
    const r = R(el.getBoundingClientRect());
    if (r.w > 0 && r.h > 0) chrome[k] = r;
  };
  const ban = document.querySelector('.consent');
  if (ban && !ban.hidden) add('banner', ban);
  if (!h.classList.contains('film-out')) {
    add('skip', document.getElementById('skip'));
    add('ctl', document.getElementById('film-ctl'));
  }
  add('sound', document.querySelector('.snd'));
  if (h.classList.contains('hint-on')) add('hint', document.getElementById('hint'));
  add('progress', document.getElementById('progress'));
  if (h.classList.contains('bp-m') && h.classList.contains('cta-on') && !h.classList.contains('cta-inframe')) add('bar', document.getElementById('cta-bar'));
  if (logo?.classList.contains('is-corner')) add('logo', logo.querySelector('.film-logo__corner'));
  if (h.classList.contains('bp-d')) add('cta', document.getElementById('cta'));
  const st = window.eliran.state();
  const n = window.eliran.nav;
  return {
    vw, vh, frame: st.frame, k: n.where(), id: n.stations[n.where()].id, kind: n.stations[n.where()].kind, busy: n.busy(),
    lines: lines.map((l) => ({ ...l, rect: { x: Math.round(l.rect.x), y: Math.round(l.rect.y), w: Math.round(l.rect.w), h: Math.round(l.rect.h) } })),
    chrome, compact: !!ban?.classList.contains('consent--compact'), consentH: getComputedStyle(h).getPropertyValue('--consent-h').trim(),
  };
}

const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const hov = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0;

async function swipe(cdp, vw, vh) {
  // from the upper middle of the picture (above any banner), finger up 40% of the screen in 140ms
  const x = Math.round(vw / 2);
  const y0 = Math.round(vh * 0.5);
  const dy = Math.round(vh * 0.4);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let i = 1; i <= 9; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 - (dy * i) / 9 }] });
    await sleep(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

(async () => {
  const b = await chromium.launch();
  const report = [];
  const problems = [];
  for (const sz of sizes) {
    const vp = VPS[sz];
    const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, isMobile: vp.mobile, hasTouch: vp.mobile });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    const cdp = vp.mobile ? await ctx.newCDPSession(page) : null;
    await page.goto(`http://localhost:${port}/?noauto`, { waitUntil: 'networkidle' });
    const M = () => page.evaluate(measure);
    const settle = async (still = 700, max = 20000) => {
      const t0 = Date.now();
      let last = '';
      let since = Date.now();
      let s;
      while (Date.now() - t0 < max) {
        s = await page.evaluate(() => ({ f: window.eliran.state().frame, y: Math.round(scrollY), busy: window.eliran.nav.busy() }));
        const key = `${s.f}|${s.y}|${s.busy}`;
        if (key !== last) {
          last = key;
          since = Date.now();
        } else if (!s.busy && Date.now() - since >= still) break;
        await sleep(100);
      }
      await sleep(500); // transitions of the banner / chips
    };
    const judge = (m, tag, when) => {
      const ban = m.chrome.banner;
      let minGap = Infinity;
      for (const l of m.lines) {
        if (l.op < 0.5) continue;
        if (ban) {
          if (ov(l.rect, ban) > 0) problems.push(`${sz} ${tag} ${when}: «${l.text}» under the banner (line ${l.rect.y}–${l.rect.y + l.rect.h}, banner top ${Math.round(ban.y)})`);
          else if (hov(l.rect, ban) && l.rect.y < ban.y) minGap = Math.min(minGap, ban.y - (l.rect.y + l.rect.h));
        }
        for (const k of ['skip', 'ctl', 'sound', 'bar']) if (m.chrome[k] && ov(l.rect, m.chrome[k]) > 0) problems.push(`${sz} ${tag} ${when}: «${l.text}» over ${k}`);
      }
      const snd = m.chrome.sound;
      if (snd) for (const k of ['skip', 'ctl', 'hint', 'progress', 'banner', 'logo']) if (m.chrome[k] && ov(snd, m.chrome[k]) > 0) problems.push(`${sz} ${tag} ${when}: sound toggle touches ${k}`);
      return minGap;
    };
    await settle(900);
    let m = await M();
    let i = 0;
    const rec = async (when = 'rest') => {
      const tag = `${String(i).padStart(2, '0')}-${m.id.replace('.', '_')}`;
      const gap = judge(m, tag, when);
      const row = { size: sz, tag, when, frame: m.frame, compact: m.compact, consentH: m.consentH, banner: m.chrome.banner && { top: Math.round(m.chrome.banner.y), h: Math.round(m.chrome.banner.h) }, minGap: gap === Infinity ? null : Math.round(gap), lines: m.lines.filter((l) => l.op >= 0.5).map((l) => `${l.text} [${l.rect.y}–${l.rect.y + l.rect.h}] x${l.rect.x}–${l.rect.x + l.rect.w}`), chrome: Object.fromEntries(Object.entries(m.chrome).map(([k, r]) => [k, [Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h)]])) };
      report.push(row);
      console.log(`${sz} ${tag} ${when} ${m.frame} banner=${row.banner ? `${row.banner.top}+${row.banner.h}${m.compact ? ' strip' : ''}` : '-'} gap=${row.minGap ?? '-'} | ${row.lines.join(' / ')}`);
      if (shots) await page.screenshot({ path: path.join(out, `${sz}-${tag}${when === 'rest' ? '' : '-' + when}.png`) });
    };
    await rec();
    let guard = 0;
    while (m.kind !== 'paper' && guard++ < 80) {
      i++;
      if (cdp) await swipe(cdp, vp.width, vp.height);
      else await page.evaluate(() => window.eliran.nav.step(1)); // desktop scrolls freely: one station at a time
      // a montage plays by itself: catch each word
      for (let w = 0; w < 14; w++) {
        await sleep(450);
        const p = await M();
        if (!p.busy) break;
        if (p.kind === 'timed' && p.lines.some((l) => l.op > 0.85)) {
          m = p;
          await rec(`play${String(w).padStart(2, '0')}`);
        }
      }
      await settle();
      m = await M();
      await rec();
    }
    if (errs.length) problems.push(`${sz}: page errors ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(out, 'consent-walk.json'), JSON.stringify({ report, problems }, null, 1));
  for (const sz of sizes) {
    const rs = report.filter((r) => r.size === sz && r.minGap !== null);
    if (rs.length) {
      const min = rs.reduce((a, r) => (r.minGap < a.minGap ? r : a));
      console.log(`${sz}: smallest gap between a line of text and the banner: ${min.minGap}px (${min.tag} ${min.when})`);
    }
  }
  console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'no line of text under the banner; the sound toggle clear of the chrome');
  process.exit(problems.length ? 1 : 0);
})();
