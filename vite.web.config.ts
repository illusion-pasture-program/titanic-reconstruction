// Production web build for Cloudflare Pages (opentitanic.org).
// Bundles index.html (lightweight landing page) + fresh.html (3D WebGPU ship)
// into dist-web/ without copying the gigabytes in public/.
import {defineConfig} from 'vite';
import {copyFileSync, existsSync, mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';

const LANDING_PICTURES = ['hero.jpg', 'stairs.jpg', 'turkish.jpg', 'lounge.jpg', 'smoking.jpg', 'engines.jpg', 'engines.mp4', 'sinking.jpg', 'people.jpg', 'gears.jpg', 'pipes.jpg', 'steel.jpg', 'flood-stairs.jpg', 'flood-stairs.mp4', 'flood-passage.jpg', 'flood-passage.mp4'];
const LANDING_LOGOS = ['opentitanic-logo-dark.svg', 'opentitanic-icon.svg'];

export default defineConfig({
  base: '/',
  publicDir: false,
  build: {
    outDir: 'dist-web',
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        fresh: resolve(import.meta.dirname, 'fresh.html'),
      },
    },
  },
  plugins: [{
    name: 'copy-landing-assets',
    closeBundle() {
      const root = import.meta.dirname;
      const out = resolve(root, 'dist-web');
      mkdirSync(join(out, 'pictures'), {recursive: true});
      mkdirSync(join(out, 'logo'), {recursive: true});
      for (const f of LANDING_PICTURES) {
        const src = join(root, 'docs/pictures', f);
        if (existsSync(src)) copyFileSync(src, join(out, 'pictures', f));
      }
      for (const f of LANDING_LOGOS) {
        const src = join(root, 'fresh/logo', f);
        if (existsSync(src)) copyFileSync(src, join(out, 'logo', f));
      }
    },
  }],
});
