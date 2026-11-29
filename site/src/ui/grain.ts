/**
 * Shared 35mm-style grain above everything (images, text, chrome).
 * One generated noise tile; animated at 24fps by stepping its offset
 * (static under prefers-reduced-motion). Works with or without WebGL.
 */
export function mountGrain(el: HTMLElement, reduced: boolean) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (!g) return;
  const img = g.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    // gaussian-ish luminance noise, soft alpha
    const n = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
    const v = n > 0 ? 255 : 0;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = Math.min(255, Math.abs(n) * 2 * 255 * 0.5);
  }
  g.putImageData(img, 0, 0);
  c.toBlob((b) => {
    if (!b) return;
    const url = URL.createObjectURL(b);
    el.style.backgroundImage = `url(${url})`;
    el.classList.add('on');
    if (!reduced) el.classList.add('anim');
  }, 'image/png');
}
