import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * The paper page's markup lives once, in src/print/page.html. A page includes it with a marker comment:
 *   <!-- paper-page -->        print.html: the paper page alone (review)
 *   <!-- paper-page film -->   index.html: the paper page after the film. The hero picture there is not the
 *                              page's first screen, so it is lazy (main.ts preloads it as the film nears its end).
 */
const PAPER = resolve(import.meta.dirname, 'src/print/page.html');
const MARK = /<!--\s*paper-page(\s+film)?\s*-->/;

function paperPage(): Plugin {
  return {
    name: 'paper-page',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const m = html.match(MARK);
        if (!m) return html;
        let part = readFileSync(PAPER, 'utf8');
        if (m[1]) {
          const hero = 'loading="eager" fetchpriority="high"';
          if (!part.includes(hero)) throw new Error('paper-page: the hero picture lost its eager loading attributes');
          part = part.replace(hero, 'loading="lazy" data-hero-img');
        }
        return html.replace(MARK, () => part);
      },
    },
    configureServer(server) {
      server.watcher.add(PAPER);
      server.watcher.on('change', (f) => {
        if (resolve(f) === PAPER) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [paperPage()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    cssCodeSplit: true,
    reportCompressedSize: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        print: resolve(import.meta.dirname, 'print.html'),
        privacy: resolve(import.meta.dirname, 'privacy.html'),
        specimen: resolve(import.meta.dirname, 'specimen.html'),
      },
    },
  },
  server: { host: true },
});
