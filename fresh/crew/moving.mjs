// Moving pictures for the owner's notes, where only movement shows the repair: taken picture by
// picture in the page's own look, from his place, and put together as an animated WebP that runs
// round and round.
//
//   node fresh/crew/moving.mjs <pack> <folder> <id>[,<id>] [--still <second>]
//
// into fresh/out/<folder>/<note>-after.webp; with --still only the one picture of that second, as
// <note>-still.png, to look at first. Engines, gauges and doors do here what they do in the page.
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {shots} from '../shots.mjs';

const root = join(import.meta.dirname, '../..'), PY = process.env.FRESH_PYTHON ?? 'python';
const a = process.argv.slice(2), at = a.indexOf('--still'), still = at < 0 ? null : +a.splice(at, 2)[1], [pack, folder, which] = a;
if (!pack || !folder || !which) { console.error('node fresh/crew/moving.mjs <pack> <folder> <ids> [--still <second>]'); process.exit(2); }

const soft = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
// A leaf that stands shut, opens, waits, and shuts: how far of its way at second t of 5.
const swing = t => soft((t - .5) / 1.3) - soft((t - 3.5) / 1.2);
// secs: how long it lasts; for an engine a whole number of its turns, so that the end meets the beginning.
export const CLIPS = {
  // From across the room and higher than he stood: from his own place the open leaf hides the bed.
  84: {secs: 5, fps: 15, door: [178.33, 5.38], open: swing, view: {eye: [178.10, 6.12, 30.72], target: [177.56, 4.98, 29.25], fov: 78}},
  98: {secs: 5, fps: 15, door: [193.83, -1.95], open: swing, view: {eye: [192.55, -1.05, 30.95], target: [193.18, -2.36, 29.55], fov: 74}},
  101: {secs: 6, fps: 15},                                             // the pump he pointed at makes 20 double strokes a minute: two of them
  104: {secs: 4, fps: 12},
  134: {secs: 4, fps: 15},                                             // 75 turns a minute: five turns
  96: {secs: 6, fps: 10, clock: 100}, 112: {secs: 4, fps: 15, clock: 100},
};
// What the page is told before each picture. Finished pictures show every machine at rest (hold() in
// app/works.ts); here the engines and counters stand as the clock of the page would have them.
const before = (t, c) => `(() => {
  const W = fresh.r.works, D = fresh.r.doors; window.movingAt = ${t};
  if (!W.heldStill) { W.heldStill = W.hold; W.hold = function (show, time) { const back = W.heldStill(show, time ?? null); if (time === null) { for (const m of W.list) if (m.runs && !W.clocks.has(m) && !W.gauges.has(m) && !m.sent) W.put(m, m.W.turned(window.movingAt, null)); W.gauges.again(window.movingAt); } return back; }; }
  ${c.door ? `for (const d of D.list) if (Math.hypot(d.mid[0] - ${c.door[0]}, d.mid[1] - ${c.door[1]}) < .1) { const s = D.swing(d, d.way || 1); d.angle = s.way * s.most * ${c.open(t)}; D.table[d.row * 4 + d.slot] = d.angle; D.changed.add(d.row); }` : ''}
})()`;

const to = join(root, 'fresh/out', folder); mkdirSync(to, {recursive: true});
// All of them on one page: to load the ship takes longer than a clip.
const all = which.split(',').map(Number).map(id => {
  const c = CLIPS[id], n = JSON.parse(readFileSync(join(root, `fresh/crew/feedback/${String(id).padStart(4, '0')}.json`), 'utf8')), q = n.camera; if (!c) throw Error(`no clip is written for note ${id}`);
  const f = [Math.cos(q.yaw) * Math.cos(q.pitch), Math.sin(q.yaw) * Math.cos(q.pitch), Math.sin(q.pitch)], view = c.view ?? {eye: q.eye, target: q.eye.map((v, i) => v + f[i] * 5), fov: q.fov};
  const times = still !== null ? [still] : Array.from({length: Math.round(c.secs * c.fps)}, (_, i) => i / c.fps), w = still !== null ? 1600 : 960, h = still !== null ? 900 : 540;
  const jobs = times.map((t, i) => ({as: `moving-${id}-${String(i).padStart(3, '0')}`, view, w, h, graded: 1, first: before(t, c), change: {day: 1, lamp: 1, smoke: true, heat: true, knots: 22.25, clock: (c.clock ?? 100) + t}}));
  return {id, c, jobs};
});
const {errors, done: told} = await shots(pack, all.flatMap(q => q.jobs), {say: console.log}); if (errors.length) console.log('the page said:', errors.join(' | ').slice(0, 900));
for (const {id, c, jobs} of all) {
  const done = told.filter(d => jobs.some(j => j.as === d.as)); console.log(id, 'exposure', done.map(d => +(d.said.match(/exposure ([\d.]+)/)?.[1] ?? 0)).filter((_, i, l) => i % Math.ceil(l.length / 12) === 0).join(' '));
  const files = jobs.map(j => join(root, 'fresh/out', j.as + '.png')); if (files.some(p => !existsSync(p))) throw Error(`${id}: pictures are missing`);
  if (still !== null) { renameSync(files[0], join(to, `${id}-still.png`)); continue; }
  const r = spawnSync(PY, [join(import.meta.dirname, 'moving.py'), join(to, `${id}-after.webp`), String(1000 / c.fps), ...files], {encoding: 'utf8'}); if (r.status) throw Error(r.stderr);
  console.log(r.stdout.trim()); for (const p of files) rmSync(p);
}
