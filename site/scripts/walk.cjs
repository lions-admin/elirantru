// Whole-film QA walk: every frame, inside every scene boundary, positions in 12 (the lens closing,
// the ember opening onto the paper page), the seam into the paper page and the colophon, then the
// whole film backwards. Records the photo IDs drawn per frame (and the paper page's photographs).
// node scripts/walk.cjs <outdir> [d|m|both] [query] [reduced] [port] [fwd|back|both]
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2] || 'walk';
const which = process.argv[3] || 'both';
const q = process.argv[4] || '';
const reduced = process.argv[5] === 'reduced';
const port = process.argv[6] || '4180';
const dirs = process.argv[7] || 'both';
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const EXTRA = {
  '01.1': [0.3, 0.9], '01.3': [0.1, 0.9], '03.1': [0.4, 0.9], '03.2': [0.3, 0.95],
  '04.1': [0.6], '04.2': [0.6], '04.3': [0.6],
  '06.3': [0.2, 0.8], '09.1': [0.1, 0.5, 0.9], '10.4': [0.3, 0.9],
  '12.1': [0.3, 0.8], '12.2': [0.2, 0.5, 0.8, 0.97], '12.3': [0.15, 0.4, 0.7, 0.97],
};

(async () => {
  const browser = await chromium.launch();
  const vps = { d: { width: 1440, height: 900 }, m: { width: 390, height: 844 } };
  const report = {};
  for (const bp of which === 'both' ? ['d', 'm'] : [which]) {
    const ctx = await browser.newContext({
      viewport: vps[bp], deviceScaleFactor: 1, reducedMotion: reduced ? 'reduce' : 'no-preference',
      isMobile: bp === 'm', hasTouch: bp === 'm',
    });
    const page = await ctx.newPage();
    const logs = [];
    let bytes = 0;
    const imgs = new Map();
    page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
    page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
    page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
    page.on('response', async (r) => {
      const u = r.url();
      if (!/\/(img|gfx)\//.test(u)) return;
      try {
        const b = await r.body();
        bytes += b.length;
        imgs.set(u.replace(/^.*\/(img|gfx)\//, '$1/'), b.length);
      } catch {}
    });
    await page.goto(`http://localhost:${port}/${q ? `${q}&noauto` : '?noauto'}`, { waitUntil: 'networkidle' });
    await sleep(2500);
    // record the assets of every render while a capture is armed
    await page.evaluate(() => {
      const d = window.eliran.director;
      window.__cap = null;
      const wrap = () => {
        const r = d.renderer;
        if (r.__wrapped) return;
        const orig = r.render.bind(r);
        r.render = (L) => {
          if (window.__cap) for (const l of L) if (l.asset && l.opacity > 0.03) window.__cap.add(l.asset);
          orig(L);
        };
        r.__wrapped = true;
      };
      wrap();
      setInterval(wrap, 500);
    });
    const frames = await page.evaluate(() => window.eliran.director.frames.map((f) => ({ id: f.def.id, start: f.start, end: f.end })));
    const total = await page.evaluate(() => window.eliran.director.total);
    const shot = async (name) => {
      await page.screenshot({ path: `${out}/${bp}-${name}.png`, clip: { x: 0, y: 0, ...vps[bp] } });
    };
    /** visible stage text + the paper page's photographs on screen + chrome state */
    const probe = () =>
      page.evaluate(() => {
        const st = window.eliran.state();
        const vis = (el) => {
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || cs.display === 'none') return false;
          let o = 1;
          for (let e = el; e && e !== document.body; e = e.parentElement) o *= +getComputedStyle(e).opacity;
          const r = el.getBoundingClientRect();
          if (!(o > 0.05 && r.bottom > 0 && r.top < innerHeight && r.width > 0)) return false;
          // split text: the words carry the opacity
          const ws = el.classList.contains('tx') ? [...el.querySelectorAll('.w, .tx-sub')] : [];
          return !ws.length || ws.some((w) => +getComputedStyle(w).opacity > 0.05);
        };
        const texts = [...document.querySelectorAll('#text-layer .tx, #text-layer .k47-cta')]
          .filter(vis)
          .map((el) => ({ frame: el.dataset.frame || el.className.split(' ').slice(0, 2).join('.'), text: el.textContent.trim().replace(/\s+/g, ' ') }));
        const dom = [...document.querySelectorAll('#paper .plate img')].filter(vis).map((i) => (i.currentSrc.match(/(?:img|plates)\/(?:\d\d-)?([^-]+)-/) || [])[1]).filter(Boolean);
        const h = document.documentElement;
        return {
          ...st,
          ink: h.dataset.ink,
          cta: h.classList.contains('cta-on'),
          filmOut: h.classList.contains('film-out'),
          inframe: h.classList.contains('cta-inframe'),
          texts,
          dom,
          brackets: /[\[\]]/.test(document.body.innerText),
        };
      });
    const capture = async (name, p, wait) => {
      await page.evaluate(() => (window.__cap = new Set()));
      if (p !== null) await page.evaluate((p) => window.eliran.seek(p), p);
      await sleep(wait);
      const assets = await page.evaluate(() => {
        const a = [...window.__cap];
        window.__cap = new Set();
        window.eliran.director.invalidate(250);
        return a;
      });
      await sleep(120);
      const a2 = await page.evaluate(() => [...window.__cap]);
      const pr = await probe();
      await shot(name);
      // the assets of the last renders (what is on screen now); a still frame may not re-render
      pr.assets = a2.length ? a2 : assets;
      pr.name = name;
      report[bp] ??= [];
      report[bp].push(pr);
      return pr;
    };
    const sceneOf = (id) => id.split('.')[0];
    if (dirs !== 'back') {
      let k = 0;
      for (let i = 0; i < frames.length; i++) {
        const f = frames[i];
        const prev = frames[i - 1];
        // inside the cut into this frame when it starts a scene: approach, then step over
        if (prev && sceneOf(prev.id) !== sceneOf(f.id)) {
          await page.evaluate((p) => window.eliran.seek(p), f.start - 1.5);
          await sleep(1800);
          await page.evaluate((p) => window.eliran.seek(p), f.start + 1);
          for (const [ms, tag] of [[90, 'a'], [260, 'b'], [600, 'c']]) {
            await sleep(ms - (tag === 'a' ? 0 : tag === 'b' ? 90 : 260));
            await shot(`${String(k).padStart(3, '0')}-cut-${prev.id}-${f.id}-${tag}`);
          }
          k++;
        }
        for (const t of EXTRA[f.id] || [0.5]) {
          const p = f.start + (f.end - f.start) * t;
          const wait = f.id.startsWith('02') ? 1200 : f.id === '12.2' ? 900 : 2400;
          const pr = await capture(`${String(k).padStart(3, '0')}-${f.id}-${Math.round(t * 100)}`, p, wait);
          if (pr.frame !== f.id) logs.push(`!! expected ${f.id} got ${pr.frame} p=${pr.p}`);
          k++;
        }
      }
      // past the film: the paper page's first screen in place, then down through the page to the colophon
      const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      const top = await page.evaluate(() => window.eliran.nav.paperTop());
      for (const [dy, tag] of [[0, 'paper-top'], [0.08, 'paper1'], [0.3, 'paper2'], [0.55, 'paper3'], [0.8, 'paper4'], [1, 'colophon']]) {
        const y = top + (H - top) * dy;
        await page.evaluate((y) => window.eliran.scroll.to(y), y);
        await sleep(1500);
        const pr = await probe();
        pr.name = `zz-${tag}`;
        report[bp].push(pr);
        await shot(`${String(k++).padStart(3, '0')}-zz-${tag}`);
      }
    }
    if (dirs !== 'fwd') {
      // backwards: from the end, step over each scene boundary in reverse
      await page.evaluate((p) => window.eliran.seek(p), total - 1);
      await sleep(2000);
      let k = 0;
      for (let i = frames.length - 1; i > 0; i--) {
        const f = frames[i];
        const prev = frames[i - 1];
        await page.evaluate((p) => window.eliran.seek(p), f.start + 1.5);
        await sleep(i > 40 ? 900 : 600);
        await page.evaluate((p) => window.eliran.seek(p), f.start - 1);
        await sleep(sceneOf(prev.id) !== sceneOf(f.id) ? 260 : 120);
        await shot(`back-${String(k).padStart(3, '0')}-${f.id}-to-${prev.id}-a`);
        if (sceneOf(prev.id) !== sceneOf(f.id)) {
          await sleep(1400);
          const pr = await probe();
          pr.name = `back-${f.id}-to-${prev.id}`;
          (report[bp + '-back'] ??= []).push(pr);
          await shot(`back-${String(k).padStart(3, '0')}-${f.id}-to-${prev.id}-b`);
        }
        k++;
      }
    }
    fs.writeFileSync(`${out}/${bp}-console.txt`, logs.join('\n'));
    fs.writeFileSync(`${out}/${bp}-bytes.json`, JSON.stringify({ total: bytes, files: Object.fromEntries(imgs) }, null, 1));
    console.log(bp, 'image bytes', bytes, 'files', imgs.size, 'console:', logs.length ? '\n' + logs.join('\n') : 'clean');
    await ctx.close();
  }
  fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
  await browser.close();
})();
