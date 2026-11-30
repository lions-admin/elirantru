/**
 * Prints (styles/components/print.css): if any layer file of a print fails to load, the whole print is
 * removed from view (a half print would misstate the photograph). The HTML is complete without JS;
 * this only guards against missing files.
 */
export function initPrints(root: ParentNode = document): void {
  for (const print of root.querySelectorAll<HTMLElement>('.print')) {
    const layers = print.querySelectorAll<HTMLImageElement>('.print__layer');
    if (!layers.length) {
      print.hidden = true;
      continue;
    }
    for (const img of layers) {
      const fail = () => {
        print.hidden = true;
        print.dispatchEvent(new CustomEvent('print:missing', { bubbles: true }));
      };
      if (img.complete && img.naturalWidth === 0 && img.currentSrc) fail();
      else img.addEventListener('error', fail, { once: true });
    }
  }
}
