// The way through the reciprocating engine room by the page's own walking rules (fresh/app/walker.ts):
// from the plates to the cylinder tops, to the foot and head of the casing's first ladder, to the
// foot of every step ladder, and outboard of both engines to the landing at bulkhead L.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {lampKinds} from '../fresh/ship/rooms/machinery-kit.mjs';
import {engines} from '../fresh/ship/rooms/machinery-engines.mjs';
import {pumpKinds} from '../fresh/ship/rooms/machinery-turbine.mjs';
import {FLOOR, LANDING, LOW, STEPS, TOPS, UPPER} from '../fresh/ship/engine/galleries.mjs';
import {FLIGHTS as CASING} from '../fresh/ship/rooms/machinery-shaft.mjs';
import {Walker} from '../fresh/app/walker.ts';

const was = SETTINGS.mesh; SETTINGS.mesh = true; test.after(() => { SETTINGS.mesh = was; });
const props = await loadProps(), s = new Ship(); s.kinds = new Ship(); s.props = props;
s.part({id: 'machinery', name: 'Machinery', parent: 'ship', region: 'machinery', material: 'machPlate', evidence: 'x', status: 'inferred'}); lampKinds(s); pumpKinds(s); engines(s);

// What the page's Solid answers, out of the model before it is packed: the plain form of each thing.
const S = .5, cells = new Map(), T = [], U = [], V = [];
function take(p) {
  const lo = [0, 1, 2].map(k => Math.min(p[k], p[k + 3], p[k + 6])), hi = [0, 1, 2].map(k => Math.max(p[k], p[k + 3], p[k + 6])); if (hi[0] < 80.5 || lo[0] > 103 || hi[1] < -10.5 || lo[1] > 10.5 || hi[2] < 2 || lo[2] > 16.5) return;
  const n = T.length / 9; for (const v of p) T.push(v); U.push(...lo); V.push(...hi);
  for (let i = Math.floor(lo[0] / S); i <= hi[0] / S; i++) for (let j = Math.floor(lo[1] / S); j <= hi[1] / S; j++) { const k = i * 1000 + j; let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(n); }
}
for (let i = 0; i < s.idx.length; i += 3) take([0, 1, 2].flatMap(k => { const v = s.idx[i + k] * 3; return [s.pos[v], s.pos[v + 1], s.pos[v + 2]]; }));
for (const q of s.placed) {
  const k = s.kinds.byId.get('kind/' + q.kind), c = Math.cos(q.turn ?? 0), n = Math.sin(q.turn ?? 0), Z = q.scale ?? [1, 1, 1]; if (!k || q.p[0] < 78 || q.p[0] > 106) continue;
  for (let i = k.from; i < k.to; i += 3) take([0, 1, 2].flatMap(j => { const v = s.kinds.idx[i + j] * 3, x = s.kinds.pos[v] * Z[0], y = s.kinds.pos[v + 1] * Z[1]; return [q.p[0] + c * x - n * y, q.p[1] + n * x + c * y, q.p[2] + s.kinds.pos[v + 2] * Z[2]]; }));
}
const solid = {
  near(lo, hi) { const seen = new Set(), out = []; for (let i = Math.floor(lo[0] / S); i <= hi[0] / S; i++) for (let j = Math.floor(lo[1] / S); j <= hi[1] / S; j++) for (const n of cells.get(i * 1000 + j) ?? []) { const o = n * 3; if (seen.has(n) || U[o] > hi[0] || V[o] < lo[0] || U[o + 1] > hi[1] || V[o + 1] < lo[1] || U[o + 2] > hi[2] || V[o + 2] < lo[2]) continue; seen.add(n); for (let k = 0; k < 9; k++) out.push(T[n * 9 + k]); } return out; },
  cast(o, d, far = 500) { // only what the walker asks: rays of a few metres
    const e = o.map((v, k) => v + d[k] * far), t9 = this.near(o.map((v, k) => Math.min(v, e[k]) - .01), o.map((v, k) => Math.max(v, e[k]) + .01)); let best = null;
    for (let i = 0; i < t9.length; i += 9) { const u = [0, 1, 2].map(k => t9[i + 3 + k] - t9[i + k]), v = [0, 1, 2].map(k => t9[i + 6 + k] - t9[i + k]), h = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], a = u[0] * h[0] + u[1] * h[1] + u[2] * h[2]; if (Math.abs(a) < 1e-12) continue; const w = [0, 1, 2].map(k => o[k] - t9[i + k]), b = (w[0] * h[0] + w[1] * h[1] + w[2] * h[2]) / a; if (b < 0 || b > 1) continue; const q = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], c = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / a; if (c < 0 || b + c > 1) continue; const t = (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / a; if (t > 0 && t < far && (!best || t < best.t)) best = {t, part: 0}; }
    return best;
  },
};
const DT = 1 / 60;
// Walks from point to point; says where it stuck. The third number is the height that is expected there.
function way(w, points, near = .12) {
  for (const [x, y, z] of points) {
    let ok = false; for (let i = 0; i < 20 / DT; i++) { const dx = x - w.at[0], dy = y - w.at[1], l = Math.hypot(dx, dy); if (l < near) { ok = true; break; } const v = Math.min(1.4, l * 6); w.step(DT, [dx / l * v, dy / l * v]); }
    const at = w.at.map(v => v.toFixed(2)).join(' '); if (!ok) return `stuck at ${at} on the way to ${x}, ${y}`; if (z !== undefined && Math.abs(w.at[2] - z) > .05) return `at ${at} instead of ${z} high`;
  }
  return '';
}
const start = (x, y, z) => { const w = new Walker(solid, s.ladders); assert.ok(w.place([x, y, z + 1.62]), `no floor at ${x}, ${y}`); return w; };
const m = .89, up = .65; // middle of the stairs

for (const [q, side] of [[1, 'port'], [-1, 'starboard']]) {
  test(`${side}: from the plates over both galleries to the cylinder tops, and back`, () => {
    const w = start(92.0, q * m, FLOOR), go = [[91.4, q * m, FLOOR], [88.2, q * m, LOW], [87.8, q * m, LOW], [84.75, q * m, UPPER], [84.6, q * up, UPPER], [82.3, q * up, TOPS], [82.3, 0, TOPS], [86.4, 0, TOPS], [86.45, q * 2.6, TOPS]];
    assert.equal(way(w, go), ''); assert.equal(way(w, go.toReversed()), '');
  });
  test(`${side}: along the guide gallery to its forward end, and to the foot of each step ladder`, () => {
    const w = start(87.6, q * 1.0, LOW); assert.equal(way(w, [[89.0, q * 1.75, LOW], [92.2, q * 1.75, LOW], [93.1, q * 1.1, LOW], [95.3, q * 1.1, LOW], [96.2, q * 1.7, LOW], [98.4, q * 1.6, LOW], [100.6, q * 1.7, LOW], [100.7, q * 1.5, LOW], [101.15, q * 1.48, LOW]]), '');
    // On the stages nobody stands upright: the guides of the crossheads hang 1.24 m over them. The page's
    // walker cannot kneel, so he comes to the foot of each and no farther.
    // At the fifth the shaft of the reversing engine lies 1.38 m over the way: there a man bends, and the
    // walker stops before it.
    for (const l of STEPS.filter((_, i) => i !== 4)) { const x = (l.x[0] + l.x[1]) / 2, v = start(x, q * 1.75, LOW); assert.equal(way(v, [[x, q * 2.85, LOW]]), '', `step ladder at ${x}`); }
  });
  test(`${side}: outboard of the engine, from the plates to the landing at L`, () => {
    const w = start(95.1, q * 8.7, FLOOR), go = [[95.0, q * 7.82, FLOOR], [91.8, q * 7.82, LOW], [91.4, q * 7.7, LOW], [87.0, q * 7.59, LOW], [85.1, q * 7.59, LANDING], [82.0, q * 7.58, LANDING]];
    assert.equal(way(w, go), ''); assert.equal(way(w, go.toReversed()), '');
  });
}
test('along the upper gallery to the ladder of the casing, up it and down again', () => {
  const [y] = CASING[0], w = start(84.6, 0, UPPER), p = [[86.9, 0, UPPER], [87.1, -.8, UPPER], [98.0, -.8, UPPER]];
  assert.equal(way(w, [...p, [99.6, -.5, UPPER], [100.2, .1, UPPER], [99.0, .2, UPPER], [99.05, y, UPPER]]), '');
  const l = s.ladders.find(k => k.id.startsWith('machinery/engine-casing/') && Math.abs(k.foot[2] - UPPER) < .05); assert.ok(l, 'no ladder stands on the upper gallery');
  for (let i = 0; i < 30 / DT && !(w.at[2] > CASING[0][2] - .02 && !w.on); i++) w.step(DT, [-1.2, 0]);
  assert.ok(Math.abs(w.at[2] - CASING[0][2]) < .05, `he gets to ${w.at.map(v => v.toFixed(2))}`);
  assert.equal(way(start(100.3, -.7, UPPER), [[100.8, -.8, UPPER], [100.2, -.6, UPPER], [100.2, .9, UPPER], [100.8, .9, UPPER]]), '', 'to the forward end on both sides of the pipe');
});
