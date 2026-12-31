// A row of like pieces of moulding: no jump of light at any joint (#1610, #1699).
import assert from 'node:assert/strict';
import test from 'node:test';
import {doorsOf, endsOf, FAR, layOut, longAxis, mend, read, write} from '../fresh/ends.mjs';
import {evenGlass} from '../fresh/even.mjs';

const BAND = {lo: [-.05, -.175, -.05], hi: [.05, .175, .05]}, BOX = {lo: [-.3, -.3, 0], hi: [.3, .3, .5]};
const boxOf = k => k === 'band' ? BAND : BOX;
const piece = (p, turn = 0, part = 1) => ({p, turn, scale: [1, 1, 1], part, kind: 'band'});
const pack = c => { const m = Math.max(...c); if (m < 1e-8) return [0, 0, 0, 0]; const e = Math.floor(Math.log2(m)) + 1; return [...c.map(v => Math.floor(v * 2 ** (8 - e))), e + 128]; };
const value = (b, o) => b[o] * 2 ** (b[o + 3] - 136);
/** What a lamp at `l` gives each point, with nothing in the way. */
const shine = (points, l) => Buffer.from(points.flatMap(([p, e]) => { const d = l.map((v, a) => v - p[a]), r = Math.hypot(...d), c = Math.max(0, d.reduce((s, v, a) => s + v * e[a], 0) / r) / r ** 2; return [...pack([c * .5, c * .5, c * .5]), ...pack([c, c * .8, c * .5])]; }));

test('ten like pieces under one lamp have the same light on both sides of every joint', () => {
  for (const turn of [0, .7, Math.PI / 2]) {
    const along = [-Math.sin(turn), Math.cos(turn)], row = Array.from({length: 10}, (_, k) => piece([5 + along[0] * k * .35, 3 + along[1] * k * .35, 2], turn));
    const {points, long, joints, pairs} = layOut(row, boxOf), lamp = [5 + along[0] * 1.2 + along[1] * .5, 3 + along[1] * 1.2 - along[0] * .5, 2.3], light = shine(points, lamp);
    assert.equal(long.length, 10); assert.equal(joints, 18); assert.equal(points.length, 100);
    mend(light, 10, long, pairs); const ends = endsOf(light, 10, long);
    let steepest = 0;
    for (let k = 0; k < 9; k++) for (let j = 0; j < 4; j++) for (const part of [0, 4]) {
      const side = [0, 1, 4, 5][j]; // the sides that are not ends
      assert.equal(value(ends, k * FAR + j * 8 + part), value(light, ((k + 1) * 6 + side) * 8 + part), `joint ${k}, side ${side}`);
      steepest = Math.max(steepest, Math.abs(value(light, (k * 6 + side) * 8 + part) - value(ends, k * FAR + j * 8 + part)));
    }
    assert.ok(steepest > .5, 'the light does change along the row');
  }
});

test('two pieces that meet round a corner have one light where they meet', () => {
  const {points, long, pairs} = layOut([piece([0, 0, 2]), piece([.175, .175, 2], Math.PI / 2)], boxOf);
  assert.equal(pairs.length, 2, 'top and underside'); // their other sides face apart
  // The first stands in the light, the second against a wall: of its sides only the top is lit.
  const light = Buffer.from(points.flatMap((_, k) => { const c = pack(k < 6 || (k >= 12 && k < 16) ? k % 2 ? [9, 9, 9] : [.2, .2, .2] : [.2, .2, .2]); return [...c, ...c]; }));
  mend(light, 2, long, pairs);
  for (const [a, b] of pairs) for (const part of [0, 4]) assert.equal(value(light, a * 8 + part), value(light, b * 8 + part));
});

test('the faces of a door keep the light of their own rooms', () => {
  const box = {lo: [-.36, -.03, 0], hi: [.36, .03, 2]}, chest = {lo: [-.5, -.3, 0], hi: [.5, .3, 2]}, of = k => k === 'chest' ? chest : box;
  const kinds = {parts: [{}, {kind: 'door'}, {kind: 'chest'}], leaves: [{a: [-.34, 0, 0], b: [.34, 0, 0], part: 1}, {a: [-.48, .3, 0], b: [.48, .3, 0], part: 2}]};
  assert.deepEqual(doorsOf(kinds, of), {door: 1}, 'a cupboard is no door');
  assert.deepEqual(doorsOf({parts: [{}, {kind: 'door', opens: true}, {kind: 'chest', opens: true}], leaves: []}, of), {door: 1}, 'a door with works of its own');
  // One face in a cabin with its port, one in a passage; the edges in the wall, where daylight strays.
  const {points, long, pairs} = layOut([{p: [0, 0, 0], turn: 0, scale: [1, 1, 1], part: 1, kind: 'door'}], of);
  assert.equal(long.length, 1);
  const light = Buffer.from(points.flatMap(([, e]) => { const c = pack(Array(3).fill(e[1] > .5 ? 1 : e[1] < -.5 ? .01 : 8)); return [...c, ...c]; }));
  mend(light, 1, long, pairs, () => 1);
  points.forEach(([, e], k) => { for (const part of [0, 4]) { const want = e[1] > .5 ? 1 : .01; assert.ok(Math.abs(value(light, k * 8 + part) / want - 1) < .02, `point ${k}`); } });
});

test('the way along a piece runs from 0 at one end to 1 at the other', () => {
  const row = [piece([0, 0, 2]), piece([0, .35, 2])], {points, long} = layOut(row, boxOf), light = shine(points, [1, 0, 3]), b = endsOf(light, 2, long), d = new DataView(b.buffer, b.byteOffset, b.length);
  const way = (w, y) => d.getFloat16(w * FAR + 34, true) * y + d.getFloat16(w * FAR + 38, true);
  assert.ok(Math.abs(way(0, .175) - 1) < 2e-3); assert.ok(Math.abs(way(1, -.175)) < 2e-3);
  assert.ok(Math.abs(way(0, -.125)) < 2e-3, 'a free end is read .05 m in');
  assert.equal(d.getFloat16(32, true), 0);
});

test('a compact thing reads its six sides as before, and touches nothing', () => {
  const {points, long} = layOut([{...piece([0, 0, 0]), kind: 'box'}, {...piece([.6, 0, 0]), kind: 'box'}], boxOf);
  assert.equal(points.length, 12); assert.equal(long.length, 0);
  assert.deepEqual(points[0][0].map(v => +v.toFixed(3)), [.36, 0, .25]); assert.equal(longAxis([0, 0, 0], [.5, .4, .1]), -1);
});

test('what hangs under a ceiling is never asked above it (notes 182, 183)', () => {
  // A bead on the ceiling of the hall was asked .06 higher, in the day on the roof, and shone.
  for (const [lo, hi] of [[[-.0365, -.007, -.0065], [.0355, .007, 0]], [[-.2, -.02, -.03], [.2, .02, .01]], [[-.3, -.3, -.8], [.3, .3, 0]]]) {
    const {points, long} = layOut([{p: [0, 0, 3], turn: 0, scale: [1, 1, 1], part: 0, kind: 'k'}], () => ({lo, hi}));
    for (const [p] of points) assert.ok(p[2] <= 3 + Math.max(0, hi[2]), `asked at ${p[2].toFixed(3)} under a ceiling at 3`); assert.ok(long.length < 2);
  }
  const {points} = layOut([{p: [0, 0, 0], turn: 0, scale: [1, 1, 1], part: 0, kind: 'k'}], () => ({lo: [-.2, -.2, 0], hi: [.2, .2, .5]})); assert.ok(points[4][0][2] > .55, 'what stands is asked over its head');
});

test('opal glass shows no shade of what lies behind it, and keeps its light (note 181)', () => {
  // A field of 3 by 3 with bars of shade a metre apart, and beside it a clear pane that must stay.
  const N = 25, pos = [], idx = [], vmat = [], vpart = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { pos.push(i / 8, j / 8, 0); vmat.push(1); vpart.push(0); }
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) { const a = i * N + j; idx.push(a - N - 1, a - 1, a, a - N - 1, a, a - N); }
  pos.push(9, 0, 0); vmat.push(0); vpart.push(1);
  const light = Buffer.alloc((N * N + 1) * 8), of = v => v % 8 < 3 ? .3 : 1; for (let v = 0; v <= N * N; v++) { const l = of(Math.floor(v / N)); write(light, v * 8, [l, l, l]); write(light, v * 8 + 4, [l / 2, l / 4, l / 8]); }
  const was = Buffer.from(light), n = evenGlass({pos, idx, vmat, vpart}, [{}, {spread: true, even: .9}], light); assert.equal(n, N * N);
  const day = Array.from({length: N * N}, (_, v) => read(light, v * 8)[0]), mean = day.reduce((a, b) => a + b) / day.length;
  assert.ok(Math.min(...day) > .85 * Math.max(...day), `${Math.min(...day)} to ${Math.max(...day)}`); assert.ok(Math.abs(mean - .74) < .06, `mean ${mean}`); assert.ok(Math.abs(read(light, 4)[0] / day[0] - .5) < .02, 'the lamps alike');
  assert.deepEqual(light.subarray(N * N * 8), was.subarray(N * N * 8));
});

test('pieces of different parts, or side by side, share no point', () => {
  assert.equal(layOut([piece([0, 0, 2]), piece([0, .35, 2], 0, 2)], boxOf).joints, 0);
  assert.equal(layOut([piece([0, 0, 2]), piece([.1, 0, 2])], boxOf).joints, 0);
});
