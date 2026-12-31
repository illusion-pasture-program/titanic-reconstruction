// The sheet of swatches: builds them, takes the pictures, lays them out.
//
//   node fresh/store.mjs [--rays 512]     all of it: fresh/out/stage3/store-sheet.jpg
//   node fresh/store.mjs --pictures       no building, when only colours changed on the page
//   node fresh/store.mjs --list           writes the table in crew/props/STORE.md anew
//   fresh.html?pack=fresh-store          to walk along them
//
// Like relief.mjs it adds its module in memory, so it is never in the ship.
import {spawnSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {place, shots} from './shots.mjs';

const args = process.argv.slice(2), here = import.meta.dirname, pack = 'fresh-store', pictures = args.includes('--pictures');
if (args.includes('--list')) {
  // The table in crew/props/STORE.md, between its two marks.
  const {CLASS, COLOUR, SOURCE, PREFIX, toLab} = await import('./ship/palette/store.mjs'), {readFileSync} = await import('node:fs'), file = join(here, 'crew/props/STORE.md'), text = readFileSync(file, 'utf8'), n = v => v.map(x => x.toFixed(2).replace('0.', '.')).join(' ');
  const rows = [...new Set(Object.values(CLASS))].flatMap(k => [`\n### ${k[0].toUpperCase() + k.slice(1)}\n`, '| `store/` | Linear r g b | L a b | Rough | Figure, m | Known | From |', '|---|---|---|---|---|---|---|', ...Object.keys(CLASS).filter(m => CLASS[m] === k).map(m => `| ${m} | ${n(COLOUR[m].colour)} | ${toLab(COLOUR[m].colour).map(v => v.toFixed(0)).join(' ')} | ${COLOUR[m].rough.toFixed(2)}${COLOUR[m].metal > .5 ? ', metal' : ''} | ${SOURCE[m].layer === 'plain' ? '' : +SOURCE[m].size.toFixed(2)} | ${SOURCE[m].basis} | ${SOURCE[m].source.replaceAll('|', '/')} |`)]);
  const [a, b] = ['<!-- table -->', '<!-- end of table -->'], i = text.indexOf(a), j = text.indexOf(b); if (i < 0 || j < i) throw Error('STORE.md has lost its marks');
  writeFileSync(file, text.slice(0, i + a.length) + '\n' + rows.join('\n') + '\n\n' + text.slice(j)); console.log(`${Object.keys(CLASS).length} stuffs listed in ${file}`); process.exit(0);
}
const {addMaterial} = await import('./ship/core.mjs'), {MODULES} = await import('./ship/modules.mjs'), S = await import('./ship/trades/store.mjs');
for (const [k, v] of [['wall', .42], ['ground', .30]]) addMaterial('store/' + k, {tint: [v, v, v], tex: 'plain', size: 1, rough: .8, known: 'Neutral grey of the swatches'});
if (!pictures) {
  MODULES.store = async () => S;
  const free = await place('bake', 4, console.log), i = args.indexOf('--rays');
  process.argv = [...process.argv.slice(0, 2), '--only', 'store', '--out', pack, '--rays', i < 0 ? '512' : args[i + 1]];
  await import('./build.mjs'); free();
}
const W = 1320, list = Object.keys(S.LIST).flatMap(r => ['lamp', 'day', 'white'].map(l => ({as: `store-${r}-${l}`, view: `${r}-${l}`, w: W, h: W, graded: 0})));
const r = await shots(pack, list, {say: console.log}); for (const e of r.errors) console.warn('The page: ' + e.split('\n')[0]);
const dir = join(here, 'out/stage3'); mkdirSync(dir, {recursive: true});
const {SOURCE} = await import('./ship/palette/store.mjs'), Z = 2.08 - 3 * S.CELL, names = Object.keys(S.LIST);
const px = (r, n) => { const [y, z] = S.cellAt(r, n), mid = [0, 0]; mid[0] = S.cellAt(r, 0)[0] + (S.COLUMNS - 1) / 2 * S.CELL; return [W / 2 + (y - mid[0]) / S.SPAN * W, W / 2 - (z - Z) / S.SPAN * W]; };
writeFileSync(join(dir, 'store-sheet.json'), JSON.stringify({cell: S.CELL / S.SPAN * W, racks: names.map(r => ({name: r, cells: S.LIST[r].map((n, i) => ({name: n, at: px(r, i), basis: SOURCE[n.split('~')[0]].basis}))}))}));
const p = spawnSync('python', [join(here, 'store.py'), dir], {encoding: 'utf8'}); console.log(p.stdout.trim()); if (p.status) { console.error(p.stderr); process.exit(1); }
process.exit(0);
