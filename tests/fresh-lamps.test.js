// Highlights of lamps stay on their side of a wall (#2117): fresh/lamps.mjs, fresh/app/lamps.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ALL, CELL, FAR, LIFT, MOST, NEAR, REACH, SIDE, SLANT, SOFT, pack, seen, sumOf, table, unfold} from '../fresh/lamps.mjs';
import {ACROSS, nearest, readTable, tiles, sumOf as sumThere} from '../fresh/app/lamps.ts';

const open = Infinity, bytesOf = d => d >= FAR ? 255 : Math.floor(d / FAR * 255);
// Maps of lamps in a world that is asked how far one sees from p along d.
const mapsOf = (lamps, far) => { const m = new Uint8Array(lamps.length * SIDE * SIDE); lamps.forEach((l, i) => { for (let t = 0; t < SIDE * SIDE; t++) m[i * SIDE * SIDE + t] = bytesOf(far(l.p, unfold((t % SIDE + .5) / SIDE, (Math.floor(t / SIDE) + .5) / SIDE))); }); return m; };
// A wall across the ship at x = 5; `door`: open between y -.5 and .5.
const wall = door => (p, d) => { const t = (5 - p[0]) / d[0]; if (!(t > 0)) return open; const y = p[1] + d[1] * t; return door && Math.abs(y) < .5 ? open : t; };
const random = seed => () => (seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0, (seed >>> 0) / 2 ** 32);
const lamp = (...p) => ({p, power: 1});

test('a wall stops a lamp, and is lit itself', () => {
  const l = [lamp(3, 0, 0)], m = mapsOf(l, wall(false));
  for (const y of [-3, -1, 0, .7, 2.5]) {
    assert.ok(seen(m, 0, 5 - 3 - LIFT, y, .4) > .97, `the wall's own side at y ${y}`);
    assert.equal(seen(m, 0, 5 - 3 + .9, y, .4), 0, `behind it at y ${y}`);
  }
  assert.equal(seen(m, 0, -6, 1, 0), 1);
});
test('a doorway lets it through, and not the wall beside the doorway', () => {
  const m = mapsOf([lamp(3, 0, 0)], wall(true));
  assert.ok(seen(m, 0, 4, 0, 0) > .97); assert.equal(seen(m, 0, 4, 4, 0), 0);
});
test('a lamp under a deck does not shine on the foot of the wall above', () => {
  // The crew's room of 23 December: deckhead .22 m over the lamp, the wall .61 m beside it.
  const m = mapsOf([lamp(0, 0, 0)], (p, d) => d[2] > 0 ? .22 / d[2] : open);
  for (const up of [.34, .4, .6, 1]) assert.ok(seen(m, 0, .05, .53, up) < .03,`${up} m over the lamp`);
  assert.ok(seen(m, 0, .05, .53, .05) > .97, 'its own room sees it'); for (const [x, y] of [[.3, .1], [1, .4], [1.5, .4], [-2, 1], [0, 3]]) assert.ok(seen(m, 0, x, y, .14) > .75, `and so does its own deckhead, ${x}, ${y} aside: ${seen(m, 0, x, y, .14).toFixed(2)}`);
});
test('a box that sees a lamp from everywhere says so, and only then', () => {
  const l = [lamp(3, 0, 0)], m = mapsOf(l, wall(true)), t = table(l, m), mark = p => { const c = p.map((v, k) => Math.floor((v - t.lo[k]) / CELL[k])), s = t.starts[(c[2] * t.dim[1] + c[1]) * t.dim[0] + c[0]]; return s & 255 ? t.list[s >> 8] & ALL : null; };
  assert.equal(mark([0, 0, 0]), ALL); assert.equal(mark([5, .8, 0]), 0);
});
test('a draft asks only the lamps near its boxes', () => {
  const l = [lamp(3, 0, 0), lamp(60, 0, 0)], m = mapsOf(l, wall(true)), t = table(l, m, {near: [[0, -2, -2, 4, 2, 2]]});
  assert.ok(t.list.length && t.list.every(v => (v & ~ALL) === 0)); assert.ok(t.dim[0] < 15);
});
test('every lamp a place sees is in the list of its box, so nothing breaks at a border', () => {
  const r = random(7), l = Array.from({length: 60}, () => lamp(r() * 10, r() * 12 - 6, r() * 5)), m = mapsOf(l, wall(true)), t = table(l, m); let tried = 0;
  for (let n = 0; n < 6000; n++) {
    const p = [r() * 14 - 2, r() * 16 - 8, r() * 7 - 1], c = p.map((v, k) => Math.floor((v - t.lo[k]) / CELL[k])), at = t.starts[(c[2] * t.dim[1] + c[1]) * t.dim[0] + c[0]], here = [...t.list.subarray(at >> 8, (at >> 8) + (at & 255))].map(v => v & ~ALL);
    assert.ok(here.length <= MOST);
    l.forEach((q, i) => {
      const v = p.map((a, k) => a - q.p[k]), d = Math.hypot(...v), worth = seen(m, i, ...v) * Math.max(0, 1 - (d / t.reach[i]) ** 2);
      if (here.includes(i)) return; tried++; assert.ok(worth < .06, `lamp ${i} at ${p.map(a => a.toFixed(2))}: ${worth.toFixed(3)}`);
    });
  }
  assert.ok(tried > 1000);
});
test('where too many lamps meet, the faint and far reach less, and to nothing at the border of the box', () => {
  const r = random(3), l = Array.from({length: 300}, () => ({p: [r() * 12, r() * 12, r() * 2], power: r() < .5 ? 1 : .2})), m = new Uint8Array(l.length * SIDE * SIDE).fill(255), t = table(l, m);
  assert.ok(t.before > MOST && Math.max(...[...t.starts].map(v => v & 255)) <= MOST);
  const mean = p => { const q = l.map((v, i) => [v.power, t.reach[i]]).filter(v => v[0] === p); return q.reduce((s, v) => s + v[1], 0) / q.length; };
  assert.ok(mean(1) > mean(.2)); assert.ok(Math.max(...t.reach) <= Math.fround(REACH));
});
test('the page reads what the build wrote, and refuses a table of other lamps', () => {
  const r = random(5), l = Array.from({length: 250}, () => lamp(r() * 30, r() * 9, r() * 5)), m = mapsOf(l, wall(true)), t = table(l, m), b = pack(l, m, t), file = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), got = readTable(file, l), cells = t.starts.length;
  assert.deepEqual([...got.reach], [...t.reach]); assert.deepEqual(got.dim, t.dim); assert.equal(got.cell, CELL[0]); assert.equal(CELL[2], CELL[0] * .75, 'the page takes a box to be three quarters as high as wide');
  for (let c = 0; c < cells; c += 7) { const g = got.grid[c], s = t.starts[c]; assert.deepEqual([...got.grid.subarray(g >>> 8, (g >>> 8) + (g & 255))], [...t.list.subarray(s >> 8, (s >> 8) + (s & 255))]); }
  assert.equal(sumOf(l), sumThere(l)); assert.equal(readTable(file, l.map((v, i) => i ? v : lamp(9, 9, 9))), null); assert.equal(readTable(file.slice(0, -4), l), null); assert.equal(readTable(new ArrayBuffer(8), l), null);
});
test('a tile goes on over its rim as the folded sphere does', () => {
  // A map that holds only the way it looks: its rim must hold nearly the same.
  const value = d => Math.round(110 + 60 * d[0] + 50 * d[1] * d[2]), m = new Uint8Array(SIDE * SIDE * 2); for (let t = 0; t < SIDE * SIDE; t++) m[SIDE * SIDE + t] = value(unfold((t % SIDE + .5) / SIDE, (Math.floor(t / SIDE) + .5) / SIDE));
  const s = tiles(m, 2, SIDE), T = SIDE + 2, at = (x, y) => s.data[(y + 1) * s.width + T + x + 1]; assert.equal(s.width, ACROSS * T);
  for (let k = 0; k < SIDE; k++) for (const [a, b] of [[[-1, k], [0, k]], [[SIDE, k], [SIDE - 1, k]], [[k, -1], [k, 0]], [[k, SIDE], [k, SIDE - 1]]]) assert.ok(Math.abs(at(...a) - at(...b)) < 14, `${a}`);
});
test('a package without the table draws as before: twelve nearest, boxes of 4 x 4 x 3 m', () => {
  const r = random(11), l = Array.from({length: 90}, () => lamp(r() * 20, r() * 9, r() * 3)), t = nearest(l); assert.equal(t.cell, 4); assert.equal(t.sight, null); assert.ok(t.reach.every(v => Math.abs(v - Math.sqrt(90)) < 1e-5));
  const n = t.dim[0] * t.dim[1] * t.dim[2]; let most = 0; for (let c = 0; c < n; c++) { const k = t.grid[c] & 255; most = Math.max(most, k); assert.ok((t.grid[c] >>> 8) + k <= t.grid.length); } assert.equal(most, 12);
  assert.ok(nearest([]).grid.length);
});
test('page and build agree on the numbers', () => {
  const s = readFileSync(new URL('../fresh/app/scene.wgsl', import.meta.url), 'utf8');
  assert.ok(s.includes('smoothstep(vec4f(0.0), vec4f(min(0.35, 0.05 + 0.1 * l)), l * 0.94 - 0.03 - far * 10.0)') && NEAR === .03 && SLANT === .06 && SOFT === .35); assert.match(s, /sees\(k, gn \* 0\.08 - d\)/);
  for (const f of ['scene', 'glass', 'flood']) assert.doesNotMatch(readFileSync(new URL(`../fresh/app/${f}.wgsl`, import.meta.url), 'utf8'), /\* 13u/, 'one lookup for all: lampsAt');
});
