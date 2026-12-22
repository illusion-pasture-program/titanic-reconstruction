// Standalone walkthrough. Keep the drawing editors and their write APIs local.
import {build} from 'vite';
import {copyFile, mkdir, cp} from 'node:fs/promises';
import {dirname, join} from 'node:path';

const outDir = 'dist/aboard';
await build({
  configFile: false,
  publicDir: false,
  base: './',
  build: {outDir, rolldownOptions: {input: ['walk.html', 'engines.html']}}
});
await copyFile(join(outDir, 'walk.html'), join(outDir, 'index.html'));

await cp('public/models', join(outDir, 'models'), {recursive: true});

// These are fetched on demand. Preserve the plan filenames used by the atlas.
const decks = ['boat','A','B','C','D','E','F','G','orlop','lowerOrlop','tankTop'];
const files = [
  'public/water-licenses.txt', 'public/sky-credits.txt',
  'data/evidence/reconcile-spec.json', 'data/walk-grid.gz',
  ...decks.map(d => 'evidence/plans/' + d + '.jpg'),
  ...['boat','a','b','c'].map(d => 'alignment/nara-' + d + '.jpg'),
  'evidence/plans/plateVI.png',
  'evidence/magazine/pages_full/p0324.jpg',
  'evidence/magazine/figures/p0243_fig_52.jpg',
  'evidence/magazine/figures/p0244_fig_53.jpg',
  'evidence/magazine/figures/p0245_fig_54.jpg',
  'evidence/magazine/figures/p0246_fig_55.jpg',
  'evidence/magazine/figures/p0248_fig_57.jpg',
  'evidence/magazine/figures/p0249_fig_58.jpg',
  'evidence/magazine/figures/p0250_fig_59.jpg',
  'evidence/magazine/figures/p0250_fig_60.jpg',
  'evidence/magazine/figures/p0252_fig_62.jpg',
  'evidence/magazine/figures/p0253_fig_63.jpg',
  'evidence/magazine/figures/p0254_fig_64.jpg',
  'evidence/magazine/figures/p0255_fig_65.jpg',
  'evidence/magazine/figures/p0256_fig_66.jpg',
  'evidence/magazine/figures/p0256_fig_67.jpg',
  'evidence/magazine/figures/p0258_fig_72.jpg',
  'evidence/magazine/pages_full/p0326.jpg',
  'evidence/magazine/figures/p0264_fig_76.jpg',
  'evidence/magazine/figures/p0289_fig_108.jpg',
  'evidence/magazine/figures/p0289_fig_109.jpg',
  'evidence/shipbuilder-volumes/figures/v6_p0237_fig_2.jpg',
  'evidence/shipbuilder-volumes/figures/v6_p0238_fig_2.jpg'
];
for (const file of files) {
  const dest = join(outDir, file);
  await mkdir(dirname(dest), {recursive: true});
  await copyFile(file, dest);
}
