// Pieces of a pair at full resolution: the photograph beside ours, through the
// photographer's camera.
//
//   node fresh/crew/tools/houses-piece.mjs <list.json>
//
// The list: [{as, pair, pack, part: [x, y, wide, high], scale}], the part in dots
// of the camera's own size (compare.json). `scale` enlarges both. One sheet for
// each: fresh/out/notes/pieces/<as>.jpg. `packs: [a, b]` instead of `pack` sets
// before | photograph | after.
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pairs, viewOf} from '../compare.mjs';
import {shots} from '../../shots.mjs';

const here = import.meta.dirname, list = JSON.parse(readFileSync(process.argv[2], 'utf8')), all = pairs(), out = join(here, '../../out/notes/pieces');
mkdirSync(out, {recursive: true});
const jobs = {};
for (const e of list) {
  const p = all.find(q => q.id === e.pair), v = viewOf({...p, part: e.part}), k = e.scale ?? 2;
  e.file = p.file; e.wide = p.camera.crop[2];
  for (const pack of e.packs ?? [e.pack]) (jobs[pack] ??= []).push({as: `piece-${pack}-${e.as}`, view: v, w: Math.round(e.part[2] * k), h: Math.round(e.part[3] * k), graded: 0, day: p.day ?? 1});
}
for (const [pack, js] of Object.entries(jobs)) { const o = await shots(pack, js, {say: () => {}}); for (const e of o.errors) console.log('page:', e); }
const plan = join(out, `list-${process.pid}.json`); writeFileSync(plan, JSON.stringify(list));
process.stdout.write(execFileSync('python', [join(here, 'houses-piece.py'), plan], {encoding: 'utf8'}));
process.exit(0);
