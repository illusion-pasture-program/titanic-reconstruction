// Takes every note of the owner again, from his place, in a finished build:
//
//   node fresh/crew/retake.mjs <pack> <folder> [55,56|new|old]
//
// into fresh/out/<folder>/<note>-after.png. fresh/out/review is what he is shown first
// (fresh/crew/review.mjs), so look the pictures through before they go there.
import {existsSync, mkdirSync, renameSync} from 'node:fs';
import {join} from 'node:path';
import {shots} from '../shots.mjs';
import {all} from './notes.mjs';
import {viewOf} from './compare.mjs';
import {readFileSync} from 'node:fs';

const root = join(import.meta.dirname, '../..'), [pack, folder, which = 'new'] = process.argv.slice(2); if (!pack || !folder) { console.error('node fresh/crew/retake.mjs <pack> <folder> [55,56|new|old]'); process.exit(2); }
const pairs = JSON.parse(readFileSync(join(root, 'fresh/crew/compare.json'), 'utf8')).pairs, ids = which.split(',').map(Number);
const list = all().filter(n => n.camera && n.kind === 'note' && (which === 'new' ? n.pack !== 'fresh-tour' : which === 'old' ? n.pack === 'fresh-tour' : ids.includes(n.id)));
const jobs = list.map(n => {
  const c = n.camera, p = c.photo && pairs.find(p => p.id === c.photo.id), f = [Math.cos(c.yaw) * Math.cos(c.pitch), Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch)], k = 1600 / Math.max(...c.size);
  return {as: `retake-${pack}-${n.id}`, view: p ? viewOf({camera: p.camera, part: c.photo.piece}) : {eye: c.eye, target: c.eye.map((v, i) => v + f[i] * 5), fov: c.fov}, w: Math.round(c.size[0] * k), h: Math.round(c.size[1] * k), graded: n.look?.grade ?? 1, change: {day: n.look?.day ?? 1, lamp: n.look?.lamp ?? 1, ...(!p && {smoke: true, heat: true, knots: 22.25})}, id: n.id}; // as he walks her: under way (fresh/app/under-way.ts), the fires hot
});
const to = join(root, 'fresh/out', folder); mkdirSync(to, {recursive: true});
const {errors} = await shots(pack, jobs, {say: console.log}); if (errors.length) console.log('the page said:', errors.join(' | ').slice(0, 1500));
let done = 0; for (const j of jobs) { const from = join(root, 'fresh/out', j.as + '.png'); if (existsSync(from)) { renameSync(from, join(to, `${j.id}-after.png`)); done++; } }
console.log(`${done} of ${jobs.length} in fresh/out/${folder}`);
