// Her own motion in the sea: fresh/app/motion.ts. How large it is and how long it takes, that the
// clock alone decides it, that nothing aboard moves against her, and that a still sea gives none.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {rideAt, seaFrom, overSea, answer, apart, part, swellNow, swellAt, swells, leaning, upOf, SWELL, WIDTH, FIRST, STEP, HULL, STILL, DRY, MID} from '../fresh/app/motion.ts';
import {way, KNOT} from '../fresh/app/way.ts';
import {heelAt, HELM, LEVEL} from '../fresh/ship/berg-way.mjs';
import {wash, AGO, LONG, SIZE} from '../fresh/app/wash.ts';

const D = 180 / Math.PI, KEYS = ['heave', 'pitch', 'roll', 'yaw'], FULL = 22.25, text = f => readFileSync(new URL('../fresh/' + f, import.meta.url), 'utf8');
const near = (a, b, e, why) => assert.ok(Math.abs(a - b) <= e, `${why}: ${a}, not ${b}`);
// An hour of it: mean size (root of the mean square), the most, and seconds from one rise to the next.
function hour(ride) {
  const o = Object.fromEntries(KEYS.map(k => [k, {rms: 0, most: 0, ups: 0, last: 0}])), n = 14400;
  for (let i = 0; i < n; i++) { const r = ride(i / 4); for (const k of KEYS) { const v = r[k] * (k === 'heave' ? 1 : D), q = o[k]; q.rms += v * v / n; q.most = Math.max(q.most, Math.abs(v)); if (q.last < 0 && v >= 0) q.ups++; q.last = v; } }
  for (const k of KEYS) { o[k].rms = Math.sqrt(o[k].rms); o[k].period = n / 4 / o[k].ups; } return o;
}

test('on a fine day she moves by tenths of a degree and by hand\'s breadths, slowly', () => {
  const o = hour(t => rideAt(100 + t, null, FULL, 1));
  assert.ok(o.roll.rms > .06 && o.roll.most < .5, `roll ${o.roll.rms}, at most ${o.roll.most} degrees`); assert.ok(o.pitch.rms > .05 && o.pitch.most < .5, `pitch ${o.pitch.rms}, at most ${o.pitch.most}`);
  assert.ok(o.heave.rms > .05 && o.heave.most < .9, `heave ${o.heave.rms}, at most ${o.heave.most} m`); assert.ok(o.yaw.rms < .1 && o.yaw.most < .3, `yaw ${o.yaw.rms}, at most ${o.yaw.most}`);
  assert.ok(o.roll.period > 12 && o.roll.period < 17, `she rolls in ${o.roll.period} s`); assert.ok(o.pitch.period > 8 && o.pitch.period < 14, `she pitches in ${o.pitch.period} s`);
});

test('her measures are those of the ship', () => {
  near(HULL.area, 5564, 60, 'square metres of waterplane, Halpern 59,894 square feet'); near(HULL.turns, 25, 1.5, 'seconds of her own roll at a GM of 2.625 feet'); near(HULL.heaves, 8.9, .3, 'seconds of her own heave');
  const file = new URL('../public/fresh-v3/flood/hull.json', import.meta.url); if (!existsSync(file)) return;
  const line = JSON.parse(readFileSync(file, 'utf8')), row = line.length / 69, at = (x, k) => { const v = x + 10, i = Math.floor(v); return line[k * row + i] + ((line[k * row + i + 1] ?? 0) - line[k * row + i]) * (v - i); };
  WIDTH.forEach((w, i) => { const x = FIRST + i * STEP; near(w, 2 * (at(x, 20) * .3 + at(x, 21) * .7), .15, `metres wide at ${x}`); });
});

test('a wave far longer than she is carries her like a cork, and a short one not at all', () => {
  const wave = (long, to) => { const k = 2 * Math.PI / long; return {kx: k * Math.cos(to), ky: k * Math.sin(to), w: Math.sqrt(9.81 * k), a: 1, at: 0}; };
  const q = wave(20000, 2.4), a = answer(q, 0); near(a.heave[0], 1, .01, 'she goes up with it'); near(a.pitch[1] / q.kx, 1, .02, 'her keel follows its slope'); near(a.roll[1] / (q.ky * HULL.slope), 1, .05, 'so do her decks');
  const s = answer(wave(40, Math.PI), FULL * KNOT); for (const k of KEYS) assert.ok(Math.hypot(...s[k]) < (k === 'heave' ? .03 : .0006), `${k} in a wave of 40 m`);
});

test('the same second gives the same place, forwards, backwards and after a jump', () => {
  const times = Array.from({length: 200}, (_, i) => 100 + i / 24), one = times.map(t => rideAt(t, null, FULL, 1)), back = [...times].reverse().map(t => rideAt(t, null, FULL, 1)).reverse(); assert.deepEqual(one, back);
  rideAt(4e4, null, 13, .5); assert.deepEqual(rideAt(times[7], null, FULL, 1), one[7]);
  // And by night the clock of the page does not matter.
  assert.deepEqual(rideAt(5, -60, 0, .004), rideAt(5000, -60, 0, .004));
  // From one picture of the film to the next she goes by millimetres.
  for (let i = 1; i < one.length; i++) { near(one[i].heave, one[i - 1].heave, .02, 'metres in a picture'); near(one[i].roll * D, one[i - 1].roll * D, .01, 'degrees in a picture'); }
});

test('no way on, no waves, no turn: she lies still, to the bit', () => {
  assert.equal(rideAt(123, null, 0, 1), STILL); assert.equal(rideAt(123, 600, 0, .004), STILL); assert.equal(rideAt(1, 9000, 0, .004), STILL);
  assert.equal(seaFrom(DRY, STILL), DRY); const v = {eye: [297, -44, 14], target: [243, 0, 17]}; assert.equal(overSea(v, STILL), v);
  assert.ok(swellNow(1, 700, 0, .004).every((q, i) => i % 4 < 3 || q === 0));
});

test('on the night of the 14th next to nothing, and it fades out after the blow without a step', () => {
  const o = hour(t => rideAt(0, t - 3600, 0, .004)); assert.ok(o.roll.most < .03 && o.pitch.most < .03 && o.heave.most < .05, JSON.stringify(o)); assert.ok(o.heave.most > 0);
  near(swells(-.01, 0, .004), swells(0, 0, .004), 1e-9, 'at the blow'); near(swells(null, FULL, .004), swells(-1, 0, .004), 1e-9, 'evening and night');
  let last = rideAt(0, -20, 0, .004); for (let t = -20; t < 640; t += .25) { const r = rideAt(0, t, 0, .004); near(r.heave, last.heave, .01, `heave at ${t}`); near(r.roll * D, last.roll * D, .005, `roll at ${t}`); last = r; }
  assert.equal(rideAt(0, 601, 0, .004), STILL);
});

test('leaning in a turn: plus is to port, and the sea stands higher there', () => {
  const p = seaFrom({level: 9.83, trim: .001, list: -.002}, rideAt(0, 900, 0, .004, 2)); near(p.list, -.002 + 2 / D, 1e-9, 'list'); assert.equal(p.trim, .001); near(p.level, 9.83, 1e-12, 'level');
});

test('the lean of that night comes from berg-way.mjs, begins with the helm and leaves nothing behind', () => {
  assert.equal(heelAt(HELM), 0); assert.equal(heelAt(LEVEL), 0); assert.equal(heelAt(3000), 0); assert.match(text('app/renderer.ts'), /heelAt\?\.\(night\)/);
  // Two pictures of the film apart she turns by hundredths of a degree: over the blow as well.
  let last = 0; for (let t = HELM - 1; t < LEVEL + 1; t += 1 / 24) { const list = seaFrom(DRY, rideAt(0, t, 0, .004, heelAt(t))).list * D; near(list, last, .04, `degrees at ${t}`); last = list; }
  // Her head goes to port, so she leans out of the turn, to starboard; there the sea stands higher.
  assert.ok(seaFrom(DRY, rideAt(0, 10, 0, .004, heelAt(10))).list < 0);
});

test('what is given to the sea is just what she does', () => {
  for (const t of [3, 77.7, 912]) {
    const r = rideAt(t, null, FULL, 1), p = seaFrom(DRY, r), sea = (x, y) => p.level + p.trim * (x - MID) + p.list * y;
    near(sea(HULL.float, 0), DRY.level - r.heave, 1e-9, 'lifted out by her heave'); assert.ok((sea(250, 0) - sea(0, 0)) * r.pitch <= 0, 'bow up, sea down there'); assert.ok((sea(100, 10) - sea(100, -10)) * r.roll <= 0, 'port up, sea down there');
    // A camera out on the water stays at its height over it and keeps the horizon level.
    const v = overSea({eye: [297, -44, 14.2], target: [243, 0, 17.5]}, r), up = upOf(p), over = (q, u) => (q[2] - sea(q[0], q[1])) * u[2]; near(over(v.eye, up), 14.2 - DRY.level, .002, 'metres over the sea'); near(over(v.target, up), 17.5 - DRY.level, .002, 'its aim');
    near(v.up[0] * up[0] + v.up[1] * up[1] + v.up[2] * up[2], 1, 1e-9, 'upright'); near(Math.hypot(...v.eye.map((q, i) => q - v.target[i])), Math.hypot(54, 44, 3.3), 1e-9, 'as far away as before');
  }
});

test('nothing aboard moves against her', () => {
  const r = rideAt(47, null, FULL, 1);
  for (const eye of [[160, 0, 27], [90, -4, 5], [196, 12.6, 30.6], [224, 0, 37], [40, -14.5, 24]]) { const v = {eye, target: [0, 0, 0]}; assert.equal(apart(eye), 0); assert.equal(overSea(v, r), v, 'her decks and rooms: the very same view'); }
  assert.equal(apart([150, -34, 14]), 1); assert.equal(apart([-90, 0, 20]), 1);
  let last = 0; for (let y = 15; y < 32; y += .1) { const k = apart([100, y, 20]); assert.ok(k >= last && k - last < .03); last = k; } assert.equal(part(r, 0), STILL);
  // Only the sea is told: no place, light, door or shadow of the ship asks for it.
  for (const f of ['doors.ts', 'walker.ts', 'solid.ts', 'works.ts', 'forms.ts', 'flood.ts', 'mirror.ts']) assert.doesNotMatch(text('app/' + f), /motion(\.ts)?'/, f);
  const code = text('app/renderer.ts'); assert.match(code, /own \? cam : \{still: true\}/, 'the pictures she is mirrored by are taken at rest');
});

test('she answers the swell that is drawn', () => {
  // The shader has room for as many waves as there are, and the plates get the same height.
  const n = +text('app/wake.wgsl').match(/swell: array<vec4f, (\d+)>/)[1]; assert.equal(SWELL.length, n); assert.match(text('app/wake.wgsl'), new RegExp(`i < ${n}; i\\+\\+\\) \\{ let q = W\\.swell`));
  const s = swellNow(200, null, FULL, 1), f = new Float32Array(SIZE), g = new Float32Array(SIZE), sides = {half: new Float32Array(LONG).fill(14), heights: [new Float32Array(LONG)]}, now = way(200, null, FULL);
  wash(f, 0, now, 200, null, 0, [FULL], sides, () => DRY, s); wash(g, 0, now, 200, null, 0, [FULL], sides, () => DRY); const at = 8 + AGO.length * 4;
  for (const [side, y] of [[0, -14], [1, 14]]) for (const x of [2, 66, 130, 210]) near(f[at + side * LONG + x + 6] - g[at + side * LONG + x + 6], swellAt(s, x, y), .01, `at ${x}, ${y}`);
  // It goes aft past her as fast as she runs, less its own way: a crest is found again.
  const q = SWELL[4], k = Math.hypot(q.kx, q.ky), t = 2, run = way(202, null, FULL).run - now.run, later = swellNow(202, null, FULL, 1), i = 16, x = 50 - run + q.w / k * t * q.kx / k, y = q.w / k * t * q.ky / k;
  near(Math.sin(s[i] * 50 + s[i + 2]), Math.sin(later[i] * x + later[i + 1] * y + later[i + 2]), .001, 'the same crest two seconds later');
  // Low as it is: under two metres for the highest third.
  const high = 4 * Math.sqrt(SWELL.reduce((h, q) => h + q.a * q.a / 2, 0)); assert.ok(high > .5 && high < 2, `${high} m`);
});

test('a direction goes to her axes and back', () => { const p = {level: 0, trim: .004, list: -.003}, d = leaning([0, 0, 1], p, .01), u = upOf(p); d.forEach((v, i) => near(v, u[i], 1e-12, 'up')); });
