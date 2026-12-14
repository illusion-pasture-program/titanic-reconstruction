// Standalone walkthrough. Keep the drawing editors and their write APIs local.
import {build} from 'vite';
import {copyFile, mkdir} from 'node:fs/promises';
import {dirname, join} from 'node:path';

const outDir = 'dist/aboard';
await build({
  configFile: false,
  publicDir: false,
  base: './',
  build: {outDir, rolldownOptions: {input: 'walk.html'}}
});
await copyFile(join(outDir, 'walk.html'), join(outDir, 'index.html'));

// These are fetched on demand. Preserve the plan filenames used by the atlas.
const decks = ['boat','A','B','C','D','E','F','G','orlop','lowerOrlop','tankTop'];
const files = [
  'data/evidence/reconcile-spec.json', 'data/walk-grid.gz',
  ...decks.map(d => 'evidence/plans/' + d + '.jpg'),
  ...['boat','a','b','c'].map(d => 'alignment/nara-' + d + '.jpg'),
  'evidence/plans/plateVI.png',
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
