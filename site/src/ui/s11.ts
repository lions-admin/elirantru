import './s11.css';
import { CONFIG } from '../data/config';
import { S11_FACTS, S11_FAQ, S11_TESTIMONIALS } from '../data/s11-content';
import assets from '../data/assets.json';

/**
 * Scene 11 · "איך זה עובד" — the DOM of the one ordinary-interface section.
 * Pure construction + image placement; the scroll timeline lives in scenes/s11-how.ts.
 *
 * Optional blocks (facts strip, testimonials, FAQ) are driven by data/s11-content.ts and
 * render nothing when their array is empty.
 */

type Dim = { w: number; h: number };
const dims = assets as unknown as Record<string, Dim>;

/** Image windows. `c` = centre as fractions of the original, `w` = window width as a fraction of the original width. */
interface Win { c: [number, number]; w: number }
/** Cover region: the picture may show any part of this box (fractions of the original), centred on `focal`. */
interface Region { box: [number, number, number, number]; focal: [number, number] }

/**
 * Crops. 528322: bottles stand on the table below y≈0.72, so no crop of it goes lower.
 * Lenses are square windows (the circle is cut from them).
 */
export const CROPS = {
  hero: {
    d: { box: [0.04, 0.0, 0.84, 0.72], focal: [0.43, 0.34] } as Region,
    m: { box: [0.0, 0.05, 1.0, 0.64], focal: [0.43, 0.34] } as Region,
  },
  lens: {
    '0795': { c: [0.52, 0.34], w: 0.78 } as Win,
    '528070': { c: [0.55, 0.35], w: 0.9 } as Win,
    '527817': { c: [0.3, 0.78], w: 0.62 } as Win,
  } as Record<string, Win>,
};

const STEPS = [
  { id: '0795', title: 'שיחה על הערב', text: 'תאריך, אורחים, מקום. מדברים על הערב שאתם רוצים.', alt: 'אלירן מחייך ליד שולחן מוכן בחוץ, וירק בידיו' },
  { id: '528070', title: 'תפריט לערב', text: 'תפריט שנבנה לאורחים שלכם, מדגים, מירקות ומבשר.', alt: 'אלירן מתבל צלחות עם פרוסות דג על שולחן בטבע' },
  { id: '527817', title: 'אש מול האורחים', text: 'אלירן מגיע עם החצובה, העצים והאוכל, ומבשל מול האורחים.', alt: 'אלירן ליד חצובה בוערת, ודגים, תירס וגזר תלויים מעל האש' },
];

const DOES = [
  { icon: 'icon-table', title: 'ארוחה פרטית', text: 'שולחן אחד, אש אחת, האורחים שלכם.' },
  { icon: 'icon-glass', title: 'אירוע אישי', text: 'יום הולדת, ערב משפחתי, חגיגה קטנה.' },
  { icon: 'icon-oak', title: 'סדנה בטבע', text: 'בישול על חצובה וגחלים.' },
];

export const WA_TEXT = 'שלום אלירן, אשמח לתאם ערב.';
export const waHref = () => `https://wa.me/${CONFIG.contact.whatsapp}?text=${encodeURIComponent(WA_TEXT)}`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** A <picture> whose sources are armed later (the scene loads itself only when it is near). */
function picture(id: string, sizes: string, alt: string): { pic: HTMLPictureElement; img: HTMLImageElement; arm: () => void } {
  const pic = document.createElement('picture');
  const mk = (type: string, ext: string) => {
    const s = document.createElement('source');
    s.type = type;
    s.sizes = sizes;
    s.dataset.srcset = `/img/${id}-720.${ext} 720w, /img/${id}-1200.${ext} 1200w`;
    return s;
  };
  const sources = [mk('image/avif', 'avif'), mk('image/webp', 'webp')];
  const img = document.createElement('img');
  img.alt = alt;
  img.decoding = 'async';
  img.draggable = false;
  pic.append(...sources, img);
  let armed = false;
  return {
    pic,
    img,
    arm() {
      if (armed) return;
      armed = true;
      for (const s of sources) s.srcset = s.dataset.srcset!;
      img.src = `/img/${id}-720.webp`;
    },
  };
}

export interface Placed {
  img: HTMLImageElement;
  id: string;
  host: HTMLElement;
  mode: { kind: 'win'; win: Win } | { kind: 'region'; region: Region };
}

/** Position an <img> inside its host so that the window / region covers the host, centred as asked. */
export function placeImage(p: Placed) {
  const { w: cw, h: ch } = { w: p.host.clientWidth, h: p.host.clientHeight };
  if (!cw || !ch) return;
  const d = dims[p.id];
  const nW = d.w;
  const nH = d.h;
  let scale: number;
  let cx: number;
  let cy: number;
  if (p.mode.kind === 'win') {
    const win = p.mode.win;
    scale = cw / (win.w * nW);
    // a square host shows a square window
    const wh = ch / scale;
    cx = win.c[0] * nW;
    cy = win.c[1] * nH;
    cx = Math.min(Math.max(cx, cw / scale / 2), nW - cw / scale / 2);
    cy = Math.min(Math.max(cy, wh / 2), nH - wh / 2);
  } else {
    const [x0, y0, x1, y1] = p.mode.region.box;
    const rw = (x1 - x0) * nW;
    const rh = (y1 - y0) * nH;
    scale = Math.max(cw / rw, ch / rh);
    const ww = cw / scale;
    const wh = ch / scale;
    const place = (focal: number, lo: number, hi: number, win: number) => {
      const a = lo + win / 2;
      const b = hi - win / 2;
      return a > b ? (lo + hi) / 2 : Math.min(Math.max(focal, a), b);
    };
    cx = place(p.mode.region.focal[0] * nW, x0 * nW, x1 * nW, ww);
    cy = place(p.mode.region.focal[1] * nH, y0 * nH, y1 * nH, wh);
  }
  const s = p.img.style;
  s.width = `${nW * scale}px`;
  s.height = `${nH * scale}px`;
  s.left = `${cw / 2 - cx * scale}px`;
  s.top = `${ch / 2 - cy * scale}px`;
}

export interface S11Dom {
  root: HTMLElement;
  photo: HTMLElement;
  view: HTMLElement;
  track: HTMLElement;
  /** Blocks that enter with scroll (fade + a few px of travel). */
  blocks: HTMLElement[];
  placed: Placed[];
  heroPlaced: Placed;
  arm: () => void;
  /** Re-fit the hero crop for the current breakpoint, then every lens. */
  fit: (bp: 'd' | 'm') => void;
}

export function buildS11(): S11Dom {
  const root = el('section', 's11');
  root.setAttribute('aria-labelledby', 's11-h');
  root.dataset.scene = '11';
  root.id = 'how';
  // the skip link «דלג לתוכן» lands here (main.ts)
  root.tabIndex = -1;

  const armers: (() => void)[] = [];
  const placed: Placed[] = [];

  /* ---- the photo ---- */
  const photo = el('figure', 's11-photo');
  const hero = picture('528322', '(min-width: 900px) 40vw, 100vw', 'אלירן סמראי מחייך אל המצלמה, בסינר ועם ידיים על המותניים');
  photo.appendChild(hero.pic);
  armers.push(hero.arm);
  const heroPlaced: Placed = { img: hero.img, id: '528322', host: photo, mode: { kind: 'region', region: CROPS.hero.d } };

  /* ---- content ---- */
  const view = el('div', 's11-view');
  const track = el('div', 's11-track');
  view.appendChild(track);
  const blocks: HTMLElement[] = [];
  const block = <T extends HTMLElement>(node: T): T => {
    node.classList.add('s11-b');
    blocks.push(node);
    return node;
  };

  const h2 = block(el('h2', 's11-h'));
  h2.id = 's11-h';
  for (const w of ['שיחה.', 'תפריט.', 'אש.']) h2.appendChild(el('span', 's11-hw', w));
  track.appendChild(h2);

  // 1 · three steps
  const ol = el('ol', 's11-steps');
  STEPS.forEach((s, i) => {
    const li = block(el('li', 's11-step'));
    const lens = el('div', 's11-lens');
    lens.setAttribute('role', 'presentation');
    const disc = el('div', 's11-disc');
    const p = picture(s.id, '160px', s.alt);
    disc.appendChild(p.pic);
    lens.append(disc, el('i', 's11-ring'));
    armers.push(p.arm);
    placed.push({ img: p.img, id: s.id, host: disc, mode: { kind: 'win', win: CROPS.lens[s.id] } });
    const body = el('div', 's11-step-body');
    body.append(el('span', 's11-num', String(i + 1)), el('h3', 's11-step-h', s.title), el('p', 's11-p', s.text));
    li.append(lens, body);
    ol.appendChild(li);
  });
  track.appendChild(ol);

  // 2 · what he does
  const does = block(el('div', 's11-does'));
  const dh = el('h3', 's11-label', 'מה אלירן עושה');
  dh.id = 's11-does-h';
  const ul = el('ul', 's11-does-list');
  ul.setAttribute('aria-labelledby', 's11-does-h');
  for (const d of DOES) {
    const li = el('li', 's11-do');
    const ic = el('i', 's11-icon');
    ic.style.setProperty('--m', `url(/gfx/${d.icon}.webp)`);
    ic.setAttribute('aria-hidden', 'true');
    ic.dataset.icon = d.icon;
    const t = el('div', 's11-do-t');
    t.append(el('h4', 's11-do-h', d.title), el('p', 's11-p', d.text));
    li.append(ic, t);
    ul.appendChild(li);
  }
  does.append(dh, ul);
  track.appendChild(does);

  // 3 · facts strip (client data; nothing when empty)
  if (S11_FACTS.length) {
    const f = block(el('dl', 's11-facts'));
    for (const x of S11_FACTS) {
      const c = el('div', 's11-fact');
      const dd = el('dd', 's11-fact-v', x.value);
      const dt = el('dt', 's11-fact-l', x.label);
      c.append(dt, dd);
      f.appendChild(c);
    }
    track.appendChild(f);
  }

  // 4 · testimonials (client data; nothing when empty)
  if (S11_TESTIMONIALS.length) {
    const t = block(el('div', 's11-quotes'));
    const th = el('h3', 's11-label', 'מה אומרים');
    th.id = 's11-quotes-h';
    const list = el('ul', 's11-quote-list');
    list.setAttribute('aria-labelledby', 's11-quotes-h');
    for (const q of S11_TESTIMONIALS) {
      const li = el('li', 's11-quote');
      const bq = el('blockquote');
      bq.appendChild(el('p', 's11-p s11-quote-t', q.quote));
      const cap = el('footer', 's11-quote-by', [q.name, q.occasion, q.when].filter(Boolean).join(' · '));
      bq.appendChild(cap);
      if (q.photo && dims[q.photo]) {
        const lens = el('div', 's11-lens s11-lens-sm');
        const disc = el('div', 's11-disc');
        const p = picture(q.photo, '96px', q.name);
        disc.appendChild(p.pic);
        lens.append(disc, el('i', 's11-ring'));
        armers.push(p.arm);
        placed.push({ img: p.img, id: q.photo, host: disc, mode: { kind: 'win', win: { c: [0.5, 0.3], w: 0.6 } } });
        li.appendChild(lens);
      }
      li.appendChild(bq);
      list.appendChild(li);
    }
    t.append(th, list);
    track.appendChild(t);
  }

  // 5 · FAQ (client data; nothing when empty)
  if (S11_FAQ.length) {
    const f = block(el('div', 's11-faq'));
    const fh = el('h3', 's11-label', 'שאלות');
    f.appendChild(fh);
    for (const x of S11_FAQ) {
      const d = el('details', 's11-q');
      d.append(el('summary', 's11-q-s', x.q), el('p', 's11-p', x.a));
      f.appendChild(d);
    }
    track.appendChild(f);
  }

  // 6 · call to action
  const cta = block(el('div', 's11-cta'));
  const main = el('a', 's11-btn', CONFIG.cta.label);
  main.href = CONFIG.cta.href;
  main.dataset.cta = 'contact';
  const wa = el('a', 's11-wa', 'או לכתוב בוואטסאפ');
  wa.href = waHref();
  wa.target = '_blank';
  wa.rel = 'noopener noreferrer';
  wa.dataset.cta = 'whatsapp';
  cta.append(main, wa);
  track.appendChild(cta);

  root.append(photo, view);
  placed.unshift(heroPlaced);

  return {
    root,
    photo,
    view,
    track,
    blocks,
    placed,
    heroPlaced,
    arm: () => {
      root.dataset.armed = '';
      armers.forEach((f) => f());
    },
    fit(bp) {
      heroPlaced.mode = { kind: 'region', region: CROPS.hero[bp] };
      for (const p of placed) placeImage(p);
    },
  };
}
