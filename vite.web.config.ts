// Production web build for Cloudflare Pages (opentitanic.org).
// Bundles fresh.html + JS/WGSL/assets into dist-web/ without copying public/.
//
//   VITE_ASSET_BASE=https://assets.opentitanic.org VITE_DEFAULT_PACK=fresh-stream npx vite build --config vite.web.config.ts
import {defineConfig} from 'vite';
import {copyFileSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';

export default defineConfig({
  base: '/',
  publicDir: false,
  build: {
    outDir: 'dist-web',
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        fresh: resolve(import.meta.dirname, 'fresh.html'),
      },
    },
  },
  plugins: [{
    name: 'index-html-alias',
    closeBundle() {
      const out = resolve(import.meta.dirname, 'dist-web');
      const src = join(out, 'fresh.html');
      if (existsSync(src)) copyFileSync(src, join(out, 'index.html'));
    },
  }],
});
