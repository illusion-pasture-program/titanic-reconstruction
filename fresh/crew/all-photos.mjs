// One package from the place of every photographer whose camera is solved, all in
// one sitting, and sheets with hers beside ours. For looking over a whole build:
// it writes no set's own pictures, which `photos.mjs draw` does.
//
//   node fresh/crew/all-photos.mjs <pack> [set,set,...]
//
// Pictures: fresh/out/whole/<pack>/<set>.png; sheets: fresh/out/whole/<pack>/sheet-<n>.jpg
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, renameSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {camera, every, levelOf, view} from './photos.mjs';

const here = import.meta.dirname, [pack, only] = process.argv.slice(2), LONG = 1100;
if (!pack) throw Error('which package? node fresh/crew/all-photos.mjs <pack> [set,set,...]');
const asked = only?.split(','), sets = every().filter(p => p.camera && p.file && existsSync(p.file) && (!asked || asked.includes(p.set)));
for (const s of asked ?? []) if (!sets.some(p => p.set === s)) console.log(`${s}: no camera, or its photograph is not where its file says`);
const to = join(here, '../out/whole', pack), done = []; mkdirSync(to, {recursive: true});
// The page knows one height of the sea at a time.
for (const [level, group] of Map.groupBy(sets, levelOf)) {
  const shots = await camera(level), jobs = group.map(p => {
    const [w, h] = p.dots, k = Math.min(1, LONG / Math.max(w, h));
    return {as: `whole-${pack}-${p.set}`, view: {...view(p.camera), ...(p.past && {past: p.past})}, w: Math.round(w * k), h: Math.round(h * k), change: p.render, graded: 0};
  });
  // A busy computer takes minutes over the first page, and one group that fails is no reason to lose the others.
  const r = await shots(pack, jobs, {say: t => console.log(t), seconds: 300}).catch(e => ({errors: [`sea at ${level}: ${e.message}`]}));
  for (const e of r.errors) console.log('page:', e.split('\n')[0]);
  for (const p of group) { const from = join(here, '../out', `whole-${pack}-${p.set}.png`); if (!existsSync(from)) { console.log(`${p.set}: not drawn`); continue; } renameSync(from, join(to, p.set + '.png')); done.push({set: p.set, file: p.file}); }
}
done.sort((a, b) => a.set.localeCompare(b.set));
writeFileSync(join(to, 'pairs.json'), JSON.stringify(done, null, 1));
process.stdout.write(execFileSync('python', [join(here, 'all-photos.py'), to], {encoding: 'utf8', maxBuffer: 1e8}));
