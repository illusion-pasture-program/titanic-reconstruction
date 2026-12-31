// Cameras fitted by steel-cam.py for the deck photographs, written as pairs for compare.json,
// and ours drawn through them.
//   node fresh/crew/tools/decks-pairs.mjs                       writes fresh/crew/runs/decks-pairs.json
//   node fresh/crew/tools/decks-pairs.mjs draw <pack> id[,id]   sheets: fresh/out/decks-close/pair-<id>.jpg
// What is known of a picture (title, credit, differs) stands in fresh/crew/runs/decks-about.json by the
// name of the shot; its camera comes from fresh/out/decks-close/shots/<shot>.cam.json.
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {join} from 'node:path';
const here = import.meta.dirname, fresh = join(here, '../..'), out = join(fresh, 'out/decks-close'), about = JSON.parse(readFileSync(join(fresh, 'crew/runs/decks-about.json'), 'utf8'));
const r = (v, n = 6) => +v.toFixed(n), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function camera(q, W, H) {
  const [a, b, t] = q.slice(3, 6), f = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)], n = Math.hypot(f[0], f[1]), x = [f[1] / n, -f[0] / n, 0], y = cross(x, f);
  return {eye: q.slice(0, 3).map(v => r(v, 3)), forward: f.map(v => r(v)), up: y.map((v, i) => r(v * Math.cos(t) - x[i] * Math.sin(t))), focal: r(Math.exp(q[6]) * W, 1), size: [r(W * (1 + 2 * q[7]), 1), r(H + 2 * q[8] * W, 1)], crop: [0, 0, W, H]};
}
const pairs = [];
for (const [id, p] of Object.entries(about)) {
  const made = join(out, 'shots', (p.shot ?? id) + '.pair.json');      // carried over to a larger copy by decks-scale.py
  if (existsSync(made)) { const {shot: _, ...rest} = p, {file, camera: c} = JSON.parse(readFileSync(made, 'utf8')); pairs.push({id, ...rest, file, camera: c}); continue; }
  const f = join(out, 'shots', (p.shot ?? id) + '.cam.json'); if (!existsSync(f)) { console.log(id, 'no camera'); continue; }
  const shot = JSON.parse(readFileSync(f.replace('.cam', ''), 'utf8')), [W, H] = execFileSync('python', ['-c', 'import sys,PIL.Image as I; I.MAX_IMAGE_PIXELS=None; print(*I.open(sys.argv[1]).size)', shot.picture], {encoding: 'utf8'}).split(' ').map(Number);
  const {shot: _, ...rest} = p; pairs.push({id, ...rest, file: shot.picture, camera: camera(JSON.parse(readFileSync(f, 'utf8')).q, W, H)});
}
if (process.argv[2] !== 'draw') { writeFileSync(join(fresh, 'crew/runs/decks-pairs.json'), JSON.stringify({pairs}, null, 1) + '\n'); console.log(pairs.length, 'pairs'); }
else {
  const [, , , pack, ids] = process.argv, {shots} = await import('../../shots.mjs');
  for (const p of pairs.filter(p => ids.split(',').includes(p.id))) {
    const c = p.camera, [x, y, w, h] = p.part ?? c.crop, s = 1300 / Math.max(w, h), view = {name: 'From the photographer’s place', eye: c.eye, forward: c.forward, up: c.up, focal: c.focal, size: c.size, crop: [x, y, w, h]};
    const o = await shots(pack, [{as: 'decks-pair-' + p.id, view, w: Math.round(w * s), h: Math.round(h * s), graded: 0, day: p.day ?? 1}], {say: () => {}}); for (const e of o.errors) console.log('page:', e);
    process.stdout.write(execFileSync('python', [join(here, 'decks-sheet.py'), p.file, [x, y, w, h].join(), join(fresh, 'out/decks-pair-' + p.id + '.png'), join(out, 'pair-' + p.id + '.jpg')], {encoding: 'utf8'}));
  }
  process.exit(0);
}
