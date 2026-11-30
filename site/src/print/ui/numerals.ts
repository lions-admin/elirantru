/**
 * Cut numerals (styles/components/numerals.css, template 6.6): every `.numeral[data-n]` is type-set in the
 * HTML (the fallback, also without JS). Here the hand-cut digits (/print/num/D.svg, traced from a printed
 * specimen, one shared scale: viewBox height 100) are loaded; only when every digit a numeral needs has
 * loaded does it switch to `.numeral--cut`: a block of --numeral ink masked by the digits, with the same
 * digits' outlines (/print/num/line-D.svg) in --key, out of register, behind it. A digit that fails to load
 * leaves its numerals type-set. Width of each digit = its file's own aspect ratio.
 */
const BASE = '/print/num/';

function load(src: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => (img.naturalHeight ? resolve(img.naturalWidth / img.naturalHeight) : reject(new Error(src)));
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

export function initNumerals(root: ParentNode = document): void {
  const els = [...root.querySelectorAll<HTMLElement>('.numeral[data-n]')].filter((el) => /^\d{1,2}$/.test(el.dataset.n ?? ''));
  if (!els.length) return;
  const digits = new Set(els.flatMap((el) => [...(el.dataset.n as string)]));
  const ratios = new Map<string, Promise<number | null>>();
  for (const d of digits) {
    ratios.set(
      d,
      Promise.all([load(`${BASE}${d}.svg`), load(`${BASE}line-${d}.svg`)]).then(
        ([r]) => r,
        () => null,
      ),
    );
  }
  for (const el of els) {
    const ds = [...(el.dataset.n as string)];
    Promise.all(ds.map((d) => ratios.get(d) as Promise<number | null>)).then((rs) => {
      if (rs.some((r) => r === null)) return; // keep the type-set numeral
      const s = el.style;
      s.setProperty('--cut-ar', String((rs as number[]).reduce((a, b) => a + b, 0)));
      s.setProperty('--d1', `url("${BASE}${ds[0]}.svg")`);
      s.setProperty('--l1', `url("${BASE}line-${ds[0]}.svg")`);
      s.setProperty('--d2', ds[1] ? `url("${BASE}${ds[1]}.svg")` : 'none');
      s.setProperty('--l2', ds[1] ? `url("${BASE}line-${ds[1]}.svg")` : 'none');
      el.classList.add('numeral--cut');
    });
  }
}
