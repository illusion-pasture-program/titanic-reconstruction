// The way of the air from the shaft into fan rooms 2 to 6: nothing stands across it (rooms/machinery-way.mjs, machinery-air.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {deckZ, plan} from '../fresh/ship/plan.mjs';
import {MOUTH, mouthOf, openShafts, shaftAt} from '../fresh/ship/rooms/stokehold-room.mjs';
import {WAY6, ways} from '../fresh/ship/rooms/machinery-way.mjs';
import {wells} from '../fresh/ship/rooms/machinery-kit.mjs';

openShafts(plan, deckZ);
const s = new Ship(); s.props = await loadProps(); s.part({id: 'machinery', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}); ways(s);
const part = s.parts.find(p => p.id === 'machinery-boiler-casings'), P = i => [0, 1, 2].map(k => s.pos[s.idx[i] * 3 + k]);
// What a line from a to b meets in the casings.
const meets = (a, b) => {
  const d = b.map((v, k) => v - a[k]), hit = [], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], sub = (p, q) => p.map((v, k) => v - q[k]);
  for (let i = part.from; i < part.to; i += 3) { const A = P(i), u = sub(P(i + 1), A), v = sub(P(i + 2), A), h = cross(d, v), det = dot(u, h); if (Math.abs(det) < 1e-12) continue; const t = sub(a, A), m = dot(t, h) / det, q = cross(t, u), n = dot(d, q) / det, w = dot(v, q) / det; if (m >= 0 && n >= 0 && m + n <= 1 && w > 0 && w < 1) hit.push(a.map((c, k) => +(c + d[k] * w).toFixed(3))); }
  return hit;
};

test('the end wall of the casing is open where the shaft comes in', () => {
  for (const [n, x] of Object.entries(MOUTH.wall)) {
    const [y0, z0, y1, z1] = mouthOf(n, deckZ);
    for (const y of [y0 + .1, -.6, 0, .6, y1 - .1]) for (const z of [z0 + .1, (z0 + z1) / 2, z1 - .1]) assert.deepEqual(meets([x - .35, y, z], [x + .35, y, z]), [], `room ${n} at y ${y}, z ${z.toFixed(2)}`);
  }
});

test('beside the opening the wall still stands, and the door of the stair in room 6 with it', () => {
  for (const [n, x] of Object.entries(MOUTH.wall)) { const z = mouthOf(n, deckZ)[1] + .6; assert.ok(meets([x - .35, -MOUTH.half - .3, z], [x + .35, -MOUTH.half - .3, z]).length, `room ${n}`); }
  assert.ok(WAY6.wallDoor[0] - MOUTH.half > .4); // between the two a strip of wall
  const x = MOUTH.wall[6], z = mouthOf(6, deckZ)[1] + .3; assert.deepEqual(meets([x - .35, 2.6, z], [x + .35, 2.6, z]), []); assert.ok(meets([x - .35, 1.95, z], [x + .35, 1.95, z]).length);
});

test('no black screen lies in a shaft: neither the one over F nor the one over D', () => {
  let seen = 0;
  for (const n of Object.keys(MOUTH.wall)) for (const [d, up] of [['F', 1.35], ['D', .4]]) for (const w of wells(d, 103, 198)) {
    const z = Math.min(d === 'F' ? 12.5 : 99, deckZ(d, (w[0] + w[2]) / 2) - .18 + up), a = shaftAt(n, z, deckZ); if (!a || a[0] < w[0] - .3 || a[1] > w[2] + .3) continue; seen++;
    for (const x of [.15, .5, .85].map(t => a[0] + (a[1] - a[0]) * t)) for (const y of [-1.5, .03, 1.5]) assert.deepEqual(meets([x, y, z - .03], [x, y, z + .03]), [], `room ${n}, ${d}, x ${x.toFixed(2)}, y ${y}`);
  }
  assert.ok(seen >= 8, `${seen} places looked at`);
});

test('beside the shaft the black screen still keeps the dark over the stokehold', () => {
  const w = wells('F', 113, 124)[0], z = Math.min(12.5, deckZ('F', (w[0] + w[2]) / 2) - .18 + 1.35); for (const [x, y] of [[115, 0], [120, 3], [123.3, 3]]) assert.ok(meets([x, y, z - .03], [x, y, z + .03]).length, `${x} ${y}`);
});
