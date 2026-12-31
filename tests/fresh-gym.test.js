// The gymnasium on the boat deck: rules read from H1730 and the press pictures of April
// 1912 (sets gym-titanic and gym-machines) that must go on holding.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';
import {rooms as bathRooms} from '../fresh/ship/rooms/baths.mjs';
import {survey, reach} from '../fresh/ship/cabins.mjs';
import {FALSE} from '../fresh/ship/overhead.mjs';
import {walls, wallFace} from '../fresh/ship/rooms/baths-lib.mjs';
import {gymnasium, linings, pilasters, LAMPS} from '../fresh/ship/rooms/baths-gym.mjs';

const BAY = (12.951 - .458) / 13, HALF = .0575;
FALSE.length = 0;
const ship = new Ship();
ship.props = await loadProps(); // the machines have makers of their own: fresh/ship/props/gym-*.mjs
ship.part({id: 'baths', name: 'Baths', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'});
gymnasium(ship);
const named = FALSE.slice();

test('each lamp hangs in the middle of a bay, the middle row in the bays the outer rows leave free', () => {
  assert.equal(LAMPS.length, 19);
  // Eleven lamps read in H1730: x from the after wall, y from the ship's side.
  const seen = [[10.55, 2.6], [8.60, 2.6], [6.61, 2.6], [4.58, 2.6], [9.64, .75], [7.61, .75], [5.83, .75], [9.60, 4.38], [7.66, 4.45], [5.65, 4.50], [1.94, 4.45]];
  for (const [x, y] of seen) assert.ok(LAMPS.some(l => Math.abs(l.x - x) < .25 && Math.abs(l.y - y) < .12), `a lamp at ${x}, ${y}`);
  for (const {x, y} of LAMPS) {
    const bay = (x - .458) / BAY; assert.ok(Math.abs(bay - Math.floor(bay) - .5) < .001, `lamp at ${x} stands in the middle of its bay`);
    assert.equal(Math.floor(bay) % 2 === 0, Math.abs(y - 2.6) < .01, `lamp at ${x}, ${y} is in its own row`);
  }
});

test('no pilaster stands across a window or a door', () => {
  let n = 0;
  for (const w of linings()) for (const x of pilasters(w)) {
    n++;
    for (const h of w.holes.filter(h => h.type === 'window' || h.type === 'door')) assert.ok(x + HALF <= h.a + .001 || x - HALF >= h.b - .001, `${w.side} wall: pilaster at ${x.toFixed(2)} in the ${h.type} ${h.a.toFixed(2)} to ${h.b.toFixed(2)}`);
  }
  assert.ok(n > 20, 'pilasters were looked at');
});

test('the after wall has its five pilasters where H1730 has them', () => {
  const ys = linings().filter(w => w.side === 'after' || w.side === 'box').flatMap(w => pilasters(w).map(a => w.p[1] - a)).sort((a, b) => a - b);
  [.10, 1.24, 2.15, 3.29, 4.95].forEach((y, i) => assert.ok(Math.abs(ys[i] - y) < .05, `${ys[i]} for ${y}`));
  assert.equal(ys.length, 5);
});

test('the lining closes all round, and its after corner stays inside the round wall outside', () => {
  const L = linings();
  L.forEach((w, i) => { const q = L[(i + 1) % L.length].p; assert.ok(Math.hypot(w.q[0] - q[0], w.q[1] - q[1]) < 1e-6, `${w.side} meets the next wall`); });
  const r = .457, thick = .048; // of the plan; the house wall is .05 thick and once stood a centimetre through the lining
  for (const w of L) for (let k = 0; k <= 10; k++) {
    const [x, y] = [0, 1].map(i => w.p[i] + (w.q[i] - w.p[i]) * k / 10);
    if (x < r && y < r) assert.ok(Math.hypot(x - r, y - r) < r - thick, `lining at ${x.toFixed(2)}, ${y.toFixed(2)} stays inside`);
  }
});

test('short pieces of a round wall are drawn edge to edge, a square corner keeps its clearance', () => {
  // Every room of the baths with a wall in short pieces, and what wallFace makes of it.
  const round = bathRooms.filter(id => walls(id).some(w => w.meets[0] && w.meets[1] && w.L < .2));
  assert.ok(round.includes('gymnasium'));
  for (const id of round) for (const w of walls(id)) {
    let lo = 9, hi = -9;
    wallFace({fill: ring => { for (const [x] of ring) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }, quad() {}}, {...w, holes: [], ports: []}, 1, 2);
    assert.ok(Math.abs(lo - (w.meets[0] ? 0 : .002)) < 1e-9 && Math.abs(w.L - hi - (w.meets[1] ? 0 : .002)) < 1e-9, `${id}: piece ${w.i}`);
  }
});

test('outside, the short plates of a round house corner meet: no slit on any house of the boat deck, A or B', () => {
  const FACE = .049; let n = 0;
  for (const d of ['boat', 'A', 'B']) {
    const {faces} = survey(d), short = faces.filter(f => f.air).flatMap(f => f.runs.filter(r => r.b - r.a <= .1).map(r => ({f, r})));
    const end = ({f, r}, v, far) => { const u = far ? v + Math.sign(v - (r.a + r.b) / 2) * reach(faces, f, v, FACE) : v; return [0, 1].map(i => f.base[i] + f.e[i] * u + (far ? f.right[i] * f.k * FACE : 0)); };
    for (const [i, x] of short.entries()) for (const y of short.slice(i + 1)) for (const a of [x.r.a, x.r.b]) for (const b of [y.r.a, y.r.b]) {
      const [p, q] = [end(x, a), end(y, b)]; if (x.f === y.f || Math.hypot(p[0] - q[0], p[1] - q[1]) > .01 || Math.abs(x.f.e[0] * y.f.e[0] + x.f.e[1] * y.f.e[1]) < .8) continue;
      // On the hollow side of a bend the faces cross and nothing opens.
      const away = end(y, y.r.a + y.r.b - b); if (((away[0] - q[0]) * x.f.right[0] + (away[1] - q[1]) * x.f.right[1]) * x.f.k >= 0) continue;
      const [P, Q] = [end(x, a, true), end(y, b, true)], out = (P[0] - Q[0]) * x.f.right[0] * x.f.k + (P[1] - Q[1]) * x.f.right[1] * x.f.k;
      n++; assert.ok(Math.hypot(P[0] - Q[0], P[1] - Q[1]) < .0015 && out < .0015, `deck ${d}: plates part by ${Math.hypot(P[0] - Q[0], P[1] - Q[1]).toFixed(4)} at ${p.map(v => v.toFixed(2))}`);
    }
  }
  assert.ok(n >= 10, `${n} joints looked at`);
});

test('ribs and casings of the ceiling are named as members the steel list does not have', () => {
  assert.equal(named.filter(f => /gymnasium/.test(f.what)).length, 2);
  assert.equal(named.find(f => /ribs/.test(f.what)).at.xs.length, 14);
  assert.ok(roomOf('gymnasium'));
});
