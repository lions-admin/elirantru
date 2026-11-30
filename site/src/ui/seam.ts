import type { Director } from '../engine/director';

/**
 * The seam between the film and the paper page (index.html).
 *
 * The paper page overlaps the film's last screen: it starts one stage height above the end of the film's track
 * (CSS: `.film ~ .paper`, margin from --stage-h) and paints above the stage. So when the film reaches its end
 * (p = total) the paper page's first screen (its header and hero) is exactly in place, and from there on the page
 * simply scrolls on: there is no blank screen, no stripe and no jump between the two.
 *
 * Before that the paper page is held out of sight, and during the film's last shot (12·3, after the lens has
 * closed onto the ember point) it is held in place at the top of the screen and revealed through a circle that
 * opens from the ember (the centre of the stage): the ember opens onto the page. Scrubbed by the scroll in both
 * directions. Reduced motion: no circle and no holding; the ember stays alone on black through 12·3 and the paper
 * page fades in (one short fade) once it has reached its place.
 *
 * Called every tick (it never depends on a scene module being active, so a jump from anywhere leaves it right).
 */
export function mountSeam(o: { director: Director; paper: HTMLElement; reduced: boolean }) {
  const { director: d, paper } = o;
  const root = document.documentElement;
  const last = d.frames[d.frames.length - 1];
  /** share of 12·3 over which the circle reaches the corners (the rest is a short hold on the open page) */
  const OPEN = 0.94;
  let mode = '';
  let clip = '';
  let shift = '';

  const set = (m: string, c: string, s: string) => {
    if (m !== mode) {
      mode = m;
      paper.dataset.seam = m;
    }
    if (c !== clip) paper.style.clipPath = clip = c;
    if (s !== shift) paper.style.transform = shift = s;
  };

  const stageH = () => parseFloat(getComputedStyle(root).getPropertyValue('--stage-h')) || innerHeight;

  return {
    /** the stage's height: the overlap of the paper page with the film's last screen */
    resize(h: number) {
      root.style.setProperty('--stage-h', `${h}px`);
    },
    tick() {
      const y = window.scrollY;
      const top = paper.offsetTop;
      // the paper page's first screen has reached its place: it is a page like any other
      if (y >= top - 0.5) return set(o.reduced ? 'cut-in' : 'page', '', '');
      if (d.p < last.start) return set('hidden', 'inset(0 0 100% 0)', '');
      if (o.reduced) return set('cut-out', 'inset(0 0 100% 0)', '');
      // 12·3: held at the top of the screen, opening from the ember
      const u = Math.min(1, (d.p - last.start) / (last.end - last.start));
      const hold = `translate3d(0, ${(y - top).toFixed(1)}px, 0)`;
      const vw = paper.clientWidth;
      const vh = stageH();
      const t = Math.min(1, u / OPEN);
      // slow out of the point, then fast to the corners
      const r = Math.pow(t, 1.7) * (Math.hypot(vw, vh) / 2 + 2);
      set('open', `circle(${r.toFixed(1)}px at 50% ${(vh / 2).toFixed(1)}px)`, hold);
    },
  };
}
