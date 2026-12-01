// Legibility audit of the film's display text: for every shot at rest (and, for scenes 00–03, mid-cut
// at 25/50/75% of each cut), at 1440×900, 390×844 and 390×664 (iPhone Safari's real viewport), measures
// the WCAG contrast of every visible line of display text and sub-line against what is actually under
// and around its glyph strokes.
//
// Method, per capture (GSAP's global timeline and CSS animations frozen, so the three screenshots are
// the same frame):
//   A  the frame as it is
//   B  the same frame with the text hidden (visibility: hidden on the text layer's .tx blocks and on the
//      name while it is the scene-03 hero; nothing else changed)
//   K  the text alone, white on a black key (picture, chrome, grain hidden; no shadow / blend / opacity)
// The glyph mask of each line is K (coverage), cut by the line's box; it is dilated by 2 CSS px. For each
// pixel of the dilated mask the text colour is A at the nearest fully covered glyph pixel (so difference
// blending, opacity and the sub-line's 0.86 are as rendered) and the background is B at that pixel. The
// figure reported is the 10th percentile of the per-pixel contrast (a part of a letter that disappears is
// enough). Thresholds: 4.5:1 under 24px, 3:1 from 24px. Also flagged: lines clipped by the viewport, over a
// face box of the art data, or over the film's chrome (logotype, CTA, bar, sound, skip, hint, progress).
// Lines still entering / leaving (opacity < 0.85) during a cut are listed but not judged.
//
//   node scripts/legibility.cjs <outdir> [port] [sizes: d,m,ms] [scenes: e.g. 00,01,02,03] [cuts: 1|0] [query]
//   node scripts/legibility.cjs <outdir> [port] [sizes] paper      the paper page instead: every line of its text
//     (bands, captions, buttons, header, colophon) screen by screen, against what is under it (grounds, mottle,
//     grain, prints), by the same method (B: the text's colour made transparent; K: the text alone, white on black)
//
// The visitor has answered the consent banner (a record is stored before the page loads), so the film is laid out
// as it is after the choice. LG_FRESH=1: a first visit instead, the banner (past the opening, the strip) left
// waiting: the film's bottom text then stands above it, and a line under it is flagged «over consent».
//
// Writes <outdir>/legibility.json, <outdir>/legibility.md (the table) and <outdir>/fail-*.png (an annotated
// crop per failing line: as rendered on top; under it the same crop with the pixels below the threshold in red).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const out = process.argv[2] || 'legibility';
const port = process.argv[3] || '4351';
const sizes = (process.argv[4] || 'd,m,ms').split(',');
const paperMode = process.argv[5] === 'paper';
const sceneFilter = process.argv[5] && process.argv[5] !== 'all' && !paperMode ? process.argv[5].split(',') : null;
const doCuts = (process.argv[6] ?? '1') !== '0';
const query = process.argv[7] || '';
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DSF = 2;
const VPS = {
  d: { width: 1440, height: 900, mobile: false },
  m: { width: 390, height: 844, mobile: true },
  ms: { width: 390, height: 664, mobile: true },
};
/** rest point in a shot (fraction), as the touch stations rest (step-nav.ts) */
const REST = { '03.1': 0.5, '06.3': 0.9, '12.2': 0.97 };
const STYLE = `
html.lg-freeze *, html.lg-freeze *::before, html.lg-freeze *::after { transition: none !important; }
html.lg-freeze .consent { visibility: hidden !important; }
html.lg-b #text-layer .tx, html.lg-b #text-layer .tx * { visibility: hidden !important; }
html.lg-b #logo [data-lgk], html.lg-b #logo [data-lgk] * { visibility: hidden !important; }
html.lg-k .stage-canvas, html.lg-k .stage-dom, html.lg-k #stage canvas { visibility: hidden !important; }
html.lg-k .stage { background: #000 !important; }
html.lg-k body, html.lg-k html { background: #000 !important; }
html.lg-k #text-layer * { visibility: hidden !important; }
html.lg-k #text-layer .tx { mix-blend-mode: normal !important; text-shadow: none !important; filter: none !important; opacity: 1 !important; }
html.lg-k #text-layer [data-lgk], html.lg-k #text-layer [data-lgk] * { visibility: visible !important; color: #fff !important; text-shadow: none !important; mix-blend-mode: normal !important; }
html.lg-k #chrome > :not(#logo), html.lg-k #logo *, html.lg-k .hint, html.lg-k .progress, html.lg-k .cta-bar, html.lg-k .skip, html.lg-k .film-ctl,
html.lg-k .grain, html.lg-k .snd, html.lg-k .ember, html.lg-k #paper, html.lg-k [class*='consent'], html.lg-k .ec-launcher { visibility: hidden !important; }
html.lg-k #logo { text-shadow: none !important; filter: none !important; opacity: 1 !important; }
html.lg-k #logo [data-lgk], html.lg-k #logo [data-lgk] * { visibility: visible !important; color: #fff !important; opacity: 1 !important; text-shadow: none !important; }
`;

const PAPER_STYLE = `
html.lg-freeze .consent, html.lg-freeze .film { visibility: hidden !important; }
html.lg-freeze *, html.lg-freeze *::before, html.lg-freeze *::after { transition: none !important; animation-play-state: paused !important; }
html.lg-b [data-lgk] { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; }
html.lg-k, html.lg-k body { background: #000 !important; }
html.lg-k * { visibility: hidden !important; opacity: 1 !important; mask: none !important; -webkit-mask: none !important; filter: none !important; }
html.lg-k [data-lgk] { visibility: visible !important; color: #fff !important; -webkit-text-fill-color: #fff !important; background: none !important; border-color: transparent !important; box-shadow: none !important; outline: none !important; text-shadow: none !important; text-decoration-color: transparent !important; }
html.lg-k [data-lgk]::before, html.lg-k [data-lgk]::after, html.lg-k [data-lgk] *:not([data-lgk]) { visibility: hidden !important; }
`;

/** Paper page: every visible line of text fully on screen (one item per line of each element's own text). */
function collectPaper() {
  const vw = innerWidth;
  const vh = innerHeight;
  document.querySelectorAll('[data-lgk]').forEach((e) => e.removeAttribute('data-lgk'));
  const opa = (el) => {
    let o = 1;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    return o;
  };
  const items = [];
  let n = 0;
  const root = document.getElementById('paper');
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const byEl = new Map();
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.textContent.trim()) continue;
    const el = t.parentElement;
    // the sticky header is left out: it slides and changes its ground on scroll between the three captures (its
    // text is charcoal on its own paper, 14.5:1, checked by looking at the paper page's top)
    if (!el || el.closest('.vh, [hidden], script, style, noscript, [aria-hidden="true"] svg, .site-header')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || /rgba\(.*,\s*0\)$|transparent/.test(cs.color)) continue;
    if (!byEl.has(el)) byEl.set(el, []);
    byEl.get(el).push(t);
  }
  for (const [el, nodes] of byEl) {
    const rg = document.createRange();
    const rows = [];
    for (const t of nodes) {
      rg.selectNodeContents(t);
      for (const r of rg.getClientRects()) {
        if (r.width < 2 || r.height < 2) continue;
        const cy = r.top + r.height / 2;
        let row = rows.find((x) => Math.abs(x.cy - cy) < r.height * 0.4);
        if (!row) rows.push((row = { cy, rs: [] }));
        row.rs.push(r);
      }
    }
    const cs = getComputedStyle(el);
    const fsz = parseFloat(cs.fontSize);
    const o = opa(el);
    if (o < 0.05) continue;
    let used = false;
    for (const row of rows) {
      const x0 = Math.min(...row.rs.map((r) => r.left));
      const x1 = Math.max(...row.rs.map((r) => r.right));
      const y0 = Math.min(...row.rs.map((r) => r.top));
      const y1 = Math.max(...row.rs.map((r) => r.bottom));
      if (y0 < 2 || y1 > vh - 2 || x0 < 0 || x1 > vw) continue;
      used = true;
      const txt = nodes.map((t) => t.textContent).join(' ').replace(/\s+/g, ' ').trim();
      items.push({
        id: n++, kind: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''),
        frame: 'paper', blend: false, text: txt.slice(0, 60), rect: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, fs: fsz, op: o,
        weight: cs.fontWeight, family: cs.fontFamily.split(',')[0],
      });
    }
    if (used) el.setAttribute('data-lgk', '');
  }
  return { vw, vh, items, y: scrollY };
}

/* ---------- in the page ---------- */

/** Visible text lines (words grouped by row, sub-lines by their line boxes, the scene-03 hero name) + chrome rects + faces. */
function collect() {
  const vw = innerWidth;
  const vh = innerHeight;
  const opa = (el) => {
    let o = 1;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none') return 0;
      o *= +cs.opacity;
    }
    return o;
  };
  const visible = (el) => getComputedStyle(el).visibility !== 'hidden';
  const R = (r) => ({ x: r.left, y: r.top, w: r.width, h: r.height });
  const union = (rs) => {
    const x0 = Math.min(...rs.map((r) => r.x));
    const y0 = Math.min(...rs.map((r) => r.y));
    const x1 = Math.max(...rs.map((r) => r.x + r.w));
    const y1 = Math.max(...rs.map((r) => r.y + r.h));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  document.querySelectorAll('[data-lgk]').forEach((e) => e.removeAttribute('data-lgk'));
  const items = [];
  let n = 0;
  for (const tx of document.querySelectorAll('#text-layer .tx')) {
    if (!visible(tx)) continue;
    const words = [...tx.querySelectorAll('.w')]
      .map((w) => ({ w, r: R(w.getBoundingClientRect()), o: opa(w) }))
      .filter((x) => x.o > 0.05 && x.r.w > 0 && x.r.y + x.r.h > 0 && x.r.y < vh && x.r.x + x.r.w > 0 && x.r.x < vw);
    const rows = [];
    for (const x of words) {
      const cy = x.r.y + x.r.h / 2;
      const row = rows.find((r) => Math.abs(r.cy - cy) < x.r.h * 0.35);
      if (row) row.ws.push(x);
      else rows.push({ cy, ws: [x] });
    }
    const frame = tx.dataset.frame || tx.dataset.frames || '';
    for (const row of rows) {
      const fsz = parseFloat(getComputedStyle(row.ws[0].w).fontSize);
      // words are right-to-left: order by x descending
      row.ws.sort((a, b) => b.r.x - a.r.x);
      row.ws.forEach((x) => x.w.setAttribute('data-lgk', ''));
      items.push({
        id: n++, kind: 'line', frame, blend: getComputedStyle(tx).mixBlendMode !== 'normal', text: row.ws.map((x) => x.w.textContent).join(' '),
        rect: union(row.ws.map((x) => x.r)), fs: fsz, op: Math.min(...row.ws.map((x) => x.o)),
        weight: getComputedStyle(row.ws[0].w).fontWeight, family: getComputedStyle(row.ws[0].w).fontFamily.split(',')[0],
      });
    }
    const sub = tx.querySelector('.tx-sub');
    if (sub && opa(sub) > 0.05) {
      const node = sub.firstChild;
      const fsz = parseFloat(getComputedStyle(sub).fontSize);
      if (node && node.nodeType === 3) {
        const s = node.textContent;
        const lines = [];
        const rg = document.createRange();
        for (let i = 0; i < s.length; i++) {
          rg.setStart(node, i);
          rg.setEnd(node, i + 1);
          const r = rg.getBoundingClientRect();
          if (!r.width) {
            if (lines.length) lines[lines.length - 1].t += s[i];
            continue;
          }
          const cy = r.top + r.height / 2;
          let L = lines.find((l) => Math.abs(l.cy - cy) < r.height * 0.4);
          if (!L) lines.push((L = { cy, t: '', rs: [] }));
          L.t += s[i];
          L.rs.push(R(r));
        }
        sub.setAttribute('data-lgk', '');
        for (const L of lines)
          items.push({ id: n++, kind: 'sub', frame, blend: getComputedStyle(tx).mixBlendMode !== 'normal', text: L.t.trim(), rect: union(L.rs), fs: fsz, op: opa(sub), weight: getComputedStyle(sub).fontWeight, family: getComputedStyle(sub).fontFamily.split(',')[0] });
      }
    }
  }
  // the name while it is the hero of scene 03 (before it lands in the corner)
  const logo = document.getElementById('logo');
  const name = logo?.querySelector('.film-logo__name');
  if (logo && name && visible(logo) && !logo.classList.contains('is-corner')) {
    const k = parseFloat(getComputedStyle(logo).getPropertyValue('--k')) || 0;
    const lws = [...name.querySelectorAll('.logo-w')];
    const o = Math.min(...lws.map(opa));
    const m = new DOMMatrix(getComputedStyle(logo).transform);
    if (k < 0.5 && o > 0.05 && Math.abs(m.a) > 0.6) {
      const ws = lws.map((w) => R(w.getBoundingClientRect()));
      name.setAttribute('data-lgk', '');
      items.push({ id: n++, kind: 'name', frame: '03', text: name.textContent.trim(), rect: union(ws), fs: parseFloat(getComputedStyle(logo).fontSize) * m.a, op: o * (1 - k), weight: '400', family: 'Bellefair' });
    }
  }
  // the film's chrome on screen
  const h = document.documentElement;
  const chrome = [];
  const add = (key, el) => {
    if (!el) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || opa(el) < 0.05) return;
    const r = R(el.getBoundingClientRect());
    if (r.w > 0 && r.h > 0) chrome.push({ key, rect: r });
  };
  if (logo?.classList.contains('is-corner')) add('logotype', logo.querySelector('.film-logo__corner'));
  if (h.classList.contains('bp-d')) add('cta', document.getElementById('cta'));
  if (h.classList.contains('bp-m') && h.classList.contains('cta-on') && !h.classList.contains('cta-inframe')) add('bar', document.getElementById('cta-bar'));
  add('sound', document.querySelector('.snd'));
  if (!h.classList.contains('film-out')) {
    add('skip', document.getElementById('skip'));
    add('ctl', document.getElementById('film-ctl'));
  }
  if (h.classList.contains('hint-on')) add('hint', document.querySelector('#hint .hint-plate') || document.getElementById('hint'));
  add('progress', document.getElementById('progress'));
  // the consent banner / strip while it waits (hidden for the captures, lg-freeze: its box still counts)
  const ban = document.querySelector('.consent');
  if (ban && !ban.hidden && h.classList.contains('consent-open')) {
    const r = R(ban.getBoundingClientRect());
    if (r.w > 0 && r.h > 0) chrome.push({ key: 'consent', rect: r });
  }
  // face boxes of the current shot (art data, as composed by the engine)
  const d = window.eliran.director;
  const st = d.state();
  const fi = d.frames.findIndex((f) => f.def.id === st.frame);
  let faces = [];
  try {
    faces = d.out(fi).faces.map((f) => ({ x: f.x, y: f.y, w: f.w, h: f.h }));
  } catch {}
  return { vw, vh, frame: st.frame, p: st.p, items, chrome, faces, ink: h.dataset.ink };
}

/** Analysis, in a blank page: A, B, K are PNG data (base64) of the same clip. */
async function analyse({ a, b, k, clip, items, dsf, wantImg }) {
  const load = async (s) => {
    const bin = Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bin], { type: 'image/png' }));
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const g = c.getContext('2d');
    g.drawImage(bmp, 0, 0);
    return { w: bmp.width, h: bmp.height, d: g.getImageData(0, 0, bmp.width, bmp.height).data, bmp };
  };
  const A = await load(a);
  const B = await load(b);
  const K = await load(k);
  const W = A.w;
  const H = A.h;
  const lin = (c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const LUT = new Float32Array(256);
  for (let i = 0; i < 256; i++) LUT[i] = lin(i);
  const L = (d, i) => 0.2126 * LUT[d[i]] + 0.7152 * LUT[d[i + 1]] + 0.0722 * LUT[d[i + 2]];
  const cr = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  // pixel boxes of the items (device px, relative to the clip), slightly inflated vertically for glyph overhang
  const boxes = items.map((it) => {
    const padY = it.rect.h * 0.18;
    const padX = Math.max(2, it.fs * 0.08);
    return {
      x0: Math.max(0, Math.floor((it.rect.x - padX - clip.x) * dsf)),
      y0: Math.max(0, Math.floor((it.rect.y - padY - clip.y) * dsf)),
      x1: Math.min(W, Math.ceil((it.rect.x + it.rect.w + padX - clip.x) * dsf)),
      y1: Math.min(H, Math.ceil((it.rect.y + it.rect.h + padY - clip.y) * dsf)),
      cy: (it.rect.y + it.rect.h / 2 - clip.y) * dsf,
      cx: (it.rect.x + it.rect.w / 2 - clip.x) * dsf,
    };
  });
  // owner of each K pixel: the box that holds it (nearest centre if several)
  const owner = new Int16Array(W * H).fill(-1);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (Math.max(K.d[i], K.d[i + 1], K.d[i + 2]) < 40) continue;
      let best = -1;
      let bd = Infinity;
      boxes.forEach((bx, j) => {
        if (x < bx.x0 || x >= bx.x1 || y < bx.y0 || y >= bx.y1) return;
        const dd = Math.abs(y - bx.cy);
        if (dd < bd) {
          bd = dd;
          best = j;
        }
      });
      owner[y * W + x] = best;
    }
  const R = Math.round(2 * dsf);
  const res = [];
  for (let j = 0; j < items.length; j++) {
    const it = items[j];
    const bx = boxes[j];
    const bw = bx.x1 - bx.x0;
    const bh = bx.y1 - bx.y0;
    if (bw <= 0 || bh <= 0) {
      res.push({ id: it.id, p10: null, note: 'off screen' });
      continue;
    }
    // glyph cores (fully covered) and their nearest-core map over the dilated mask
    const dist = new Float32Array(bw * bh).fill(Infinity);
    const near = new Int32Array(bw * bh).fill(-1);
    // K keeps the text's own opacity (forcing it to 1 changes how Chromium rasterises the glyphs): coverage is
    // relative to the item's brightest key pixel
    let kmax = 1;
    for (let y = bx.y0; y < bx.y1; y++)
      for (let x = bx.x0; x < bx.x1; x++) {
        if (owner[y * W + x] !== j) continue;
        const i = (y * W + x) * 4;
        kmax = Math.max(kmax, K.d[i], K.d[i + 1], K.d[i + 2]);
      }
    // the key and the real text can be rasterised a device pixel apart (sub-pixel positioning in another layer):
    // align the key on the text, by the shift that puts its glyph interiors on the largest A−B difference
    const isCore = (x, y) => {
      if (owner[y * W + x] !== j) return false;
      const i = (y * W + x) * 4;
      return Math.max(K.d[i], K.d[i + 1], K.d[i + 2]) / kmax >= 0.95;
    };
    let sx = 0;
    let sy = 0;
    let bestD = -1;
    for (let oy = -2; oy <= 2; oy++)
      for (let ox = -2; ox <= 2; ox++) {
        let sum = 0;
        for (let y = bx.y0; y < bx.y1; y++)
          for (let x = bx.x0; x < bx.x1; x++) {
            if (!isCore(x, y)) continue;
            const X = x + ox;
            const Y = y + oy;
            if (X < 0 || X >= W || Y < 0 || Y >= H) continue;
            const i = (Y * W + X) * 4;
            sum += Math.abs(L(A.d, i) - L(B.d, i));
          }
        // ties and noise keep the unshifted key
        if (sum > bestD * 1.02 || (ox === 0 && oy === 0 && sum >= bestD)) {
          bestD = sum;
          sx = ox;
          sy = oy;
        }
      }
    let cores = 0;
    let covered = 0;
    for (let y0 = bx.y0; y0 < bx.y1; y0++)
      for (let x0 = bx.x0; x0 < bx.x1; x0++) {
        if (owner[y0 * W + x0] !== j) continue;
        const i = (y0 * W + x0) * 4;
        const cov = Math.max(K.d[i], K.d[i + 1], K.d[i + 2]) / kmax;
        if (cov > 0.3) covered++;
        // glyph interior only: the anti-aliased rim of white-on-black (K) is wider than that of the real text
        if (cov < 0.95) continue;
        const x = x0 + sx;
        const y = y0 + sy;
        if (x < bx.x0 || x >= bx.x1 || y < bx.y0 || y >= bx.y1) continue;
        cores++;
        for (let dy = -R; dy <= R; dy++)
          for (let dx = -R; dx <= R; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < bx.x0 || xx >= bx.x1 || yy < bx.y0 || yy >= bx.y1) continue;
            const dd = dx * dx + dy * dy;
            if (dd > R * R + 0.5) continue;
            const q = (yy - bx.y0) * bw + (xx - bx.x0);
            if (dd < dist[q]) {
              dist[q] = dd;
              near[q] = y * W + x;
            }
          }
      }
    if (!cores) {
      res.push({ id: it.id, p10: null, note: 'no glyph pixels' });
      continue;
    }
    // the text colour: for plain opaque ink one colour for the line (the median of its glyph interiors, grain
    // included); for difference blending or a translucent line, the glyph pixel nearest to each analysed pixel
    let Tl = -1;
    if (!it.blend && it.op >= 0.95) {
      const ls = [];
      for (let q = 0; q < bw * bh; q++) if (dist[q] === 0) ls.push(L(A.d, near[q] * 4));
      ls.sort((p, q) => p - q);
      Tl = ls[Math.floor(ls.length / 2)];
    }
    const vals = [];
    const crs = new Float32Array(bw * bh).fill(-1);
    for (let q = 0; q < bw * bh; q++) {
      if (near[q] < 0) continue;
      const x = bx.x0 + (q % bw);
      const y = bx.y0 + Math.floor(q / bw);
      const c = cr(Tl >= 0 ? Tl : L(A.d, near[q] * 4), L(B.d, (y * W + x) * 4));
      vals.push(c);
      crs[q] = c;
    }
    const sorted = Float32Array.from(vals).sort();
    const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
    const thr = it.fs >= 24 ? 3 : 4.5;
    const below = vals.filter((v) => v < thr).length / vals.length;
    const r = { id: it.id, p10: +pct(0.1).toFixed(2), p50: +pct(0.5).toFixed(2), below: +below.toFixed(3), thr, px: vals.length };
    // annotated crop for a failing line
    if (wantImg && r.p10 < thr) {
      const pad = Math.round(16 * dsf);
      const cx0 = Math.max(0, bx.x0 - pad);
      const cy0 = Math.max(0, bx.y0 - pad);
      const cw = Math.min(W, bx.x1 + pad) - cx0;
      const ch = Math.min(H, bx.y1 + pad) - cy0;
      const scale = Math.min(1, 1100 / cw);
      const c = new OffscreenCanvas(Math.round(cw * scale), Math.round(ch * scale * 3 + 8));
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(A.bmp, cx0, cy0, cw, ch, 0, 0, cw * scale, ch * scale);
      g.drawImage(B.bmp, cx0, cy0, cw, ch, 0, ch * scale + 4, cw * scale, ch * scale);
      // third row: the analysed pixels, green = passes, red = below the threshold, over a dimmed B
      const img = new ImageData(cw, ch);
      for (let y = 0; y < ch; y++)
        for (let x = 0; x < cw; x++) {
          const X = cx0 + x;
          const Y = cy0 + y;
          const o = (y * cw + x) * 4;
          const i = (Y * W + X) * 4;
          img.data[o] = B.d[i] * 0.35;
          img.data[o + 1] = B.d[i + 1] * 0.35;
          img.data[o + 2] = B.d[i + 2] * 0.35;
          img.data[o + 3] = 255;
          if (X >= bx.x0 && X < bx.x1 && Y >= bx.y0 && Y < bx.y1) {
            const v = crs[(Y - bx.y0) * bw + (X - bx.x0)];
            if (v >= 0) {
              if (v < thr) {
                img.data[o] = 255;
                img.data[o + 1] = 40;
                img.data[o + 2] = 40;
              } else {
                img.data[o] = 60;
                img.data[o + 1] = 200;
                img.data[o + 2] = 90;
              }
            }
          }
        }
      const tmp = new OffscreenCanvas(cw, ch);
      tmp.getContext('2d').putImageData(img, 0, 0);
      g.drawImage(tmp, 0, 0, cw, ch, 0, 2 * (ch * scale + 4), cw * scale, ch * scale);
      const blob = await c.convertToBlob({ type: 'image/png' });
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      r.img = btoa(s);
    }
    res.push(r);
  }
  return res;
}

/* ---------- driver ---------- */

const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  const lab = await (await browser.newContext()).newPage();
  for (const sz of sizes) {
    const vp = VPS[sz];
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: DSF,
      isMobile: vp.mobile, hasTouch: vp.mobile,
    });
    if (!process.env.LG_FRESH)
      await ctx.addInitScript(() => {
        if (!localStorage.getItem('eliran.consent'))
          localStorage.setItem('eliran.consent', JSON.stringify({ v: 1, date: new Date().toISOString(), choices: { necessary: true, preferences: false, analytics: false, marketing: false } }));
      });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    let inflight = 0;
    page.on('request', () => inflight++);
    page.on('requestfinished', () => inflight--);
    page.on('requestfailed', () => inflight--);
    await page.goto(`http://localhost:${port}/${query ? `${query}&noauto` : '?noauto'}`, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: STYLE });
    await sleep(3500);
    const frames = await page.evaluate(() => window.eliran.director.frames.map((f) => ({ id: f.def.id, start: f.start, end: f.end, cut: f.def.cut || 'hard', cutMs: f.def.cutMs || 0, porthole: window.eliran.director.shot(window.eliran.director.frames.indexOf(f)).layout === 'porthole' })));
    const G = (fn, arg) => page.evaluate(fn, arg);
    const raf = () => G(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const freeze = () => G(() => {
      const g = window.eliran.director.api.tl.parent;
      g.pause();
      document.documentElement.classList.add('lg-freeze');
      for (const a of document.getAnimations()) a.pause();
      window.eliran.director.invalidate(400);
    });
    const thaw = () => G(() => {
      window.eliran.director.api.tl.parent.resume();
      document.documentElement.classList.remove('lg-freeze', 'lg-b', 'lg-k');
      for (const a of document.getAnimations()) a.play();
    });
    const rest = async (min = 1100, max = 7000) => {
      const t0 = Date.now();
      await sleep(min);
      while (Date.now() - t0 < max) {
        const busy = await G(() => window.eliran.director.api.tl.parent.getChildren(true, true, false).filter((t) => t.isActive() && t.totalDuration() < 30).length);
        if (!busy && inflight <= 0) break;
        await sleep(150);
      }
      await sleep(250);
    };
    /** one capture of the frozen frame: A, B, K, then the analysis */
    const capture = async (shot, label, judgeOpacity) => {
      await G(() => window.eliran.director.invalidate(300));
      await raf();
      const info = await G(collect);
      if (!info.items.length) {
        rows.push({ size: sz, shot, label, frame: info.frame, text: '(no text)', none: true });
        return;
      }
      const ux0 = Math.max(0, Math.min(...info.items.map((i) => i.rect.x)) - 24);
      const uy0 = Math.max(0, Math.min(...info.items.map((i) => i.rect.y)) - 24);
      const ux1 = Math.min(info.vw, Math.max(...info.items.map((i) => i.rect.x + i.rect.w)) + 24);
      const uy1 = Math.min(info.vh, Math.max(...info.items.map((i) => i.rect.y + i.rect.h)) + 24);
      const clip = { x: Math.floor(ux0), y: Math.floor(uy0), width: Math.ceil(ux1 - ux0), height: Math.ceil(uy1 - uy0) };
      const snap = async (cls) => {
        await G((c) => {
          const h = document.documentElement;
          h.classList.remove('lg-b', 'lg-k');
          if (c) h.classList.add(c);
          window.eliran.director.invalidate(200);
        }, cls);
        await raf();
        return (await page.screenshot({ clip, animations: 'disabled' })).toString('base64');
      };
      const a = await snap(null);
      const b = await snap('lg-b');
      const k = await snap('lg-k');
      await G(() => document.documentElement.classList.remove('lg-b', 'lg-k'));
      if (process.env.LG_DEBUG) for (const [n, v] of Object.entries({ a, b, k })) fs.writeFileSync(path.join(out, `dbg-${sz}-${shot.replace(/[^\w.]+/g, '_')}-${label}-${n}.png`), Buffer.from(v, 'base64'));
      const res = await lab.evaluate(analyse, { a, b, k, clip: { x: clip.x, y: clip.y }, items: info.items, dsf: DSF, wantImg: true });
      for (const it of info.items) {
        const r = res.find((x) => x.id === it.id) || {};
        const flags = [];
        const rr = it.rect;
        if (rr.x < 0 || rr.y < 0 || rr.x + rr.w > info.vw || rr.y + rr.h > info.vh) flags.push('clipped');
        // scene 03 on a phone and the 05 gate are composed by their modules (the photo is moved): the data's face boxes do not apply
        const recomposed = (sz !== 'd' && info.frame.startsWith('03.')) || info.frame === '05.2' || info.frame === '05.3';
        for (const f of recomposed ? [] : info.faces) {
          const o = overlap(rr, f);
          if (o > 0) flags.push(`face ${Math.round((100 * o) / (rr.w * rr.h))}%`);
        }
        for (const c of info.chrome) if (overlap(rr, c.rect) > 0) flags.push(`over ${c.key}`);
        const judged = !judgeOpacity || it.op >= 0.85;
        const thr = it.fs >= 24 ? 3 : 4.5;
        const pass = r.p10 == null ? null : r.p10 >= thr;
        const row = {
          size: sz, shot, label, frame: info.frame, kind: it.kind, text: it.text, fs: +it.fs.toFixed(1), op: +it.op.toFixed(2),
          p10: r.p10, p50: r.p50, below: r.below, thr, judged, pass: judged ? pass : null, flags, note: r.note || '',
          rect: { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.w), h: Math.round(rr.h) },
        };
        if (judged && pass === false && r.img) {
          const fn = `fail-${sz}-${shot.replace(/[^\w.]+/g, '_')}-${label}-${it.id}.png`;
          fs.writeFileSync(path.join(out, fn), Buffer.from(r.img, 'base64'));
          row.img = fn;
        }
        rows.push(row);
      }
    };
    if (paperMode) {
      await page.addStyleTag({ content: PAPER_STYLE });
      await G(() => document.getElementById('skip').click());
      await sleep(2500);
      const top = await G(() => window.eliran.nav.paperTop());
      const maxY = await G(() => document.documentElement.scrollHeight - innerHeight);
      const seen = new Set();
      for (let y = top; y <= maxY + 1; y += Math.round(vp.height * 0.6)) {
        await G((y) => window.eliran.scroll.to(y), Math.min(y, maxY));
        await sleep(900);
        while (inflight > 0) await sleep(150);
        await G(() => document.documentElement.classList.add('lg-freeze'));
        await raf();
        const info = await G(collectPaper);
        info.items = info.items.filter((it) => {
          const key = `${it.kind}|${it.text}|${Math.round(it.rect.x)}|${Math.round(it.rect.y + info.y)}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        if (info.items.length) {
          const clip = { x: 0, y: 0, width: info.vw, height: info.vh };
          const snap = async (cls) => {
            await G((c) => {
              const h = document.documentElement;
              h.classList.remove('lg-b', 'lg-k');
              if (c) h.classList.add(c);
            }, cls);
            await raf();
            return (await page.screenshot({ clip, animations: 'disabled' })).toString('base64');
          };
          const a = await snap(null);
          const b = await snap('lg-b');
          const k = await snap('lg-k');
          await G(() => document.documentElement.classList.remove('lg-b', 'lg-k'));
          const res = await lab.evaluate(analyse, { a, b, k, clip: { x: 0, y: 0 }, items: info.items, dsf: DSF, wantImg: true });
          for (const it of info.items) {
            const r = res.find((x) => x.id === it.id) || {};
            const thr = it.fs >= 24 || (it.fs >= 18.66 && +it.weight >= 700) ? 3 : 4.5;
            const pass = r.p10 == null ? null : r.p10 >= thr;
            const row = { size: sz, shot: `paper@${Math.round(info.y - top)}`, label: 'paper', frame: 'paper', kind: it.kind, text: it.text, fs: +it.fs.toFixed(1), op: +it.op.toFixed(2), p10: r.p10, p50: r.p50, thr, judged: true, pass, flags: [], note: r.note || '' };
            if (pass === false && r.img) {
              const fn = `fail-${sz}-paper-${Math.round(info.y - top)}-${it.id}.png`;
              fs.writeFileSync(path.join(out, fn), Buffer.from(r.img, 'base64'));
              row.img = fn;
            }
            rows.push(row);
          }
        }
        await G(() => document.documentElement.classList.remove('lg-freeze'));
      }
      await ctx.close();
      console.log(`done ${sz}`);
      continue;
    }
    const wanted = (id) => !sceneFilter || sceneFilter.includes(id.split('.')[0]);
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      if (!wanted(f.id)) continue;
      const intro = ['00', '01', '02', '03'].includes(f.id.split('.')[0]);
      if (doCuts && intro && i > 0) {
        // mid-cut: from the previous shot at rest, frozen; the cut is triggered, then the timeline is stepped
        const prev = frames[i - 1];
        await G((p) => window.eliran.seek(p), prev.start + (prev.end - prev.start) * 0.62);
        await rest(900);
        const slow = ['fade', 'black', 'open'].includes(f.cut);
        const base = { hard: 0, fade: 600, black: 700, radial: 340, open: 1200, none: 0 }[f.cut] ?? 0;
        const ms = f.cutMs || base;
        const W = ms + (slow ? 0.6 * ms : 0) + 700;
        const t0 = await G(() => {
          const g = window.eliran.director.api.tl.parent;
          g.pause();
          return g.time();
        });
        await G((p) => window.eliran.seek(p), f.start + Math.min(1, (f.end - f.start) * 0.1));
        await raf();
        await raf();
        for (const fr of [0.25, 0.5, 0.75]) {
          await G(({ t }) => {
            const g = window.eliran.director.api.tl.parent;
            g.time(t, false);
            document.documentElement.classList.add('lg-freeze');
            for (const a of document.getAnimations()) a.pause();
            window.eliran.director.invalidate(400);
          }, { t: t0 + (fr * W) / 1000 });
          await raf();
          await capture(`${prev.id}>${f.id}`, `cut${Math.round(fr * 100)}`, true);
        }
        await thaw();
      }
      const fr = REST[f.id] ?? (f.porthole ? 0.97 : 0.62);
      await G((p) => window.eliran.seek(p), f.start + (f.end - f.start) * fr);
      await rest();
      await freeze();
      await raf();
      await capture(f.id, 'rest', false);
      await thaw();
    }
    if (errs.length) console.log(sz, 'page errors', errs);
    await ctx.close();
    console.log(`done ${sz}`);
  }
  await browser.close();
  fs.writeFileSync(path.join(out, 'legibility.json'), JSON.stringify(rows, null, 1));
  // table
  const lines = ['| shot | size | when | line | px | p10 | need | result | flags |', '|---|---|---|---|---|---|---|---|---|'];
  for (const r of rows) {
    if (r.none) continue;
    const res = r.pass === null ? (r.judged ? 'n/a' : 'moving') : r.pass ? 'pass' : '**FAIL**';
    lines.push(`| ${r.shot} | ${r.size} | ${r.label} | ${r.kind}: ${r.text} | ${r.fs} | ${r.p10 ?? '-'} | ${r.thr} | ${res} | ${r.flags.join(', ')} |`);
  }
  const summary = sizes.map((s) => {
    const rs = rows.filter((r) => r.size === s && !r.none);
    return `${s}: ${rs.filter((r) => r.pass === false).length} failing of ${rs.filter((r) => r.pass !== null).length} judged lines; flagged ${rs.filter((r) => r.flags?.length).length}`;
  });
  fs.writeFileSync(path.join(out, 'legibility.md'), [...summary, '', ...lines].join('\n'));
  console.log(summary.join('\n'));
  for (const r of rows.filter((r) => r.pass === false)) console.log(`FAIL ${r.size} ${r.shot} ${r.label} ${r.kind} «${r.text}» ${r.fs}px p10=${r.p10} (need ${r.thr}) ${r.flags.join(', ')}`);
  const fl = rows.filter((r) => r.flags?.length && r.pass !== false);
  for (const r of fl) console.log(`FLAG ${r.size} ${r.shot} ${r.label} ${r.kind} «${r.text}» ${r.flags.join(', ')}`);
})();
