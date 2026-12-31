// The owner's notes seen again in another build, from the very same place.
//
//   node fresh/crew/again.mjs fresh-bow 2,3,10          these notes
//   node fresh/crew/again.mjs fresh-tour open           every open note
//
// Each picture: the photograph (where the note was made before one), what the owner
// saw, what the build shows now; the spot of the note is ringed in all three. They go
// to fresh/out/notes/again/<n>.jpg. Nothing about the note itself is changed.
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {shots} from '../shots.mjs';
import {viewOf} from './compare.mjs';
import {all} from './notes.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)), [pack, which] = process.argv.slice(2);
if (!pack || !which) { console.error('node fresh/crew/again.mjs <pack> <note,note|open>'); process.exit(2); }
const pairs = JSON.parse(readFileSync(join(root, 'fresh/crew/compare.json'), 'utf8')).pairs, ids = which.split(',').map(Number);
const list = all().filter(n => n.camera && (which === 'open' ? n.state === 'open' : ids.includes(n.id)));
export const placeOf = ({camera: c}) => {
  const p = c.photo && pairs.find(p => p.id === c.photo.id);
  if (p) return {view: viewOf({camera: p.camera, part: c.photo.piece}), pair: p};
  const f = [Math.cos(c.yaw) * Math.cos(c.pitch), Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch)];
  return {view: {eye: c.eye, target: c.eye.map((v, i) => v + f[i] * 5), fov: c.fov}};
};
const jobs = list.map(n => {
  const {view, pair} = placeOf(n), [w, h] = n.camera.size, k = 1100 / Math.max(w, h);
  return {n, pair, job: {as: `again-${pack}-${n.id}`, view, w: Math.round(w * k), h: Math.round(h * k), day: n.look?.day ?? 1, lamp: n.look?.lamp ?? 1}};
});
const out = join(root, 'fresh/out/notes/again'); mkdirSync(out, {recursive: true});
await shots(pack, jobs.map(j => j.job), {say: console.log});
const todo = jobs.map(({n, pair, job}) => ({id: n.id, text: n.text, aim: n.camera.aim ?? [.5, .5], before: join(process.env.CREW_NOTES ?? join(root, 'fresh/crew/feedback'), n.picture ?? ''), now: join(root, 'fresh/out', job.as + '.png'), out: join(out, n.id + '.jpg'),
  photo: pair && {file: join(root, 'fresh/crew/tour', pair.id + '.jpg'), wide: pair.camera.size[0], piece: n.camera.photo.piece}}));
const table = join(out, 'table.json'); writeFileSync(table, JSON.stringify(todo));
const r = spawnSync('python', [join(root, 'fresh/crew/again.py'), table], {encoding: 'utf8'}); process.stdout.write(r.stdout ?? ''); if (r.status) { console.error(r.stderr); process.exit(1); }
