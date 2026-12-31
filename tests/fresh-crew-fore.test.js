// C forward of No. 1 hatch as NARA 5722336 has it: ship/crew-fore-plan.mjs and the lattice screen.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plan, roomOf, roomAt, itemsIn, deckZ, headAt} from '../fresh/ship/plan.mjs';
import {SCREEN} from '../fresh/ship/crew-fore-plan.mjs';
import {MACHINES} from '../fresh/ship/ground-tackle/places.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {screen} from '../fresh/ship/ground-tackle/screen.mjs';
import {entries} from '../fresh/ship/networks.mjs';

const toSeg = (p, a, b) => { const u = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2))); return Math.hypot(p[0] - a[0] - u[0] * t, p[1] - a[1] - u[1] * t); };
const ROOMS = ['c-greaser', 'c-seamen', 'c-bread-locker', 'c-lamp-keeper', 'c-deckmen'];

test('no wall of the rooms stands in a worm wheel under the after capstans', () => {
  for (const y of [3.93, -3.93]) for (const w of plan.houses.C.walls) assert.ok(toSeg([238.589, y], w.p, w.q) > .53 + .15, `${w.room} ${w.p} ${w.q}`);
  assert.ok(MACHINES.some(m => m.id === 'fwd-stbd') && MACHINES.some(m => m.id === 'fwd-port'));
});
test('every room there is closed all round, with one door', () => {
  for (const id of ROOMS) { const R = roomOf(id), side = w => Math.abs(w.q[1] - w.p[1]) < Math.abs(w.q[0] - w.p[0]) && Math.abs(w.p[1]) > 6; assert.deepEqual(R.walls.filter(w => !side(w)).flatMap(w => w.open), [], id); assert.equal(R.walls.flatMap(w => w.openings).filter(o => o.type === 'door').length, 1, id); }
});
test('the bread locker lies between passage and mess, and nothing stands in it or in the walls', () => {
  assert.equal(roomAt('C', 235, 4.4).id, 'c-bread-locker'); assert.equal(roomAt('C', 235, 5.2).id, 'c-seamen'); assert.equal(roomAt('C', 235, 3.5), undefined); assert.equal(roomAt('C', 237.7, -4.3), undefined);
  assert.deepEqual(itemsIn('c-bread-locker'), []);
  for (const id of ROOMS) for (const i of itemsIn(id)) { const c = Math.abs(Math.cos(i.angle)), s = Math.abs(Math.sin(i.angle)), h = [(i.length * c + i.breadth * s) / 2, (i.length * s + i.breadth * c) / 2]; for (const w of plan.houses.C.walls) for (let k = 0; k <= 20; k++) { const p = w.p.map((v, n) => v + (w.q[n] - v) * k / 20); assert.ok(!(Math.abs(p[0] - i.x) < h[0] - .02 && Math.abs(p[1] - i.y) < h[1] - .02), `${i.id} in ${w.room}`); } }
});
test('the plan data of the owner are as they were', () => {
  const C = JSON.parse(readFileSync(new URL('../fresh/data/ship.json', import.meta.url), 'utf8')).houses.C, r = C.rooms.find(r => r.id === 'c-greaser');
  assert.deepEqual(r.ring, [[235.478, -3.93], [238.112, -3.93], [238.112, -7.601], [235.478, -8.289]]); assert.ok(!C.rooms.some(r => r.id === 'c-bread-locker'));
});
test('the screen closes the space from wall to wall, and its door lets one through', () => {
  const s = new Ship(); s.part({id: 'screen', name: 'Screen', parent: null, material: 'steelWhite', evidence: 'test', status: 'inferred'}, screen);
  const z = deckZ('C', SCREEN.x), P = []; for (let i = 0; i < s.pos.length; i += 3) P.push([s.pos[i], s.pos[i + 1], s.pos[i + 2], s.vleaf[i / 3]]);
  const lo = k => Math.min(...P.map(p => p[k])), hi = k => Math.max(...P.map(p => p[k])); assert.ok(lo(1) > SCREEN.from && lo(1) < SCREEN.from + .05 && hi(1) < SCREEN.to && hi(1) > SCREEN.to - .05); assert.ok(hi(2) <= headAt('C', SCREEN.x) + 1e-6 && lo(2) >= z);
  assert.equal(s.leaves.length, 1); const {door} = SCREEN; assert.ok(door.to - door.from >= .76);
  // Only the leaf stands in the opening: triangles, not only points.
  const bad = []; for (let t = 0; t < s.idx.length; t += 3) { const v = [0, 1, 2].map(k => P[s.idx[t + k]]); if (v[0][3]) continue; const y0 = Math.min(...v.map(p => p[1])), y1 = Math.max(...v.map(p => p[1])), z0 = Math.min(...v.map(p => p[2])); if (y1 > door.from + .01 && y0 < door.to - .01 && z0 < z + door.high - .01 && z0 > z + .02) bad.push(v); } assert.equal(bad.length, 0);
  assert.ok(s.idx.length / 3 < 9000, `${s.idx.length / 3} triangles`); console.log(`${s.idx.length / 3} triangles`);
});
test('pipes, ducts and cables pass over the screen, clear of the posts of its door', () => {
  const z = deckZ('C', SCREEN.x), {door} = SCREEN; let n = 0;
  for (const e of entries()) for (let i = 1; i < (e.path?.length ?? 0); i++) {
    const [p, q] = [e.path[i - 1], e.path[i]]; if ((p[0] - SCREEN.x) * (q[0] - SCREEN.x) > 0 || Math.abs(p[0] - q[0]) < 1e-6) continue;
    const t = (SCREEN.x - p[0]) / (q[0] - p[0]), y = p[1] + (q[1] - p[1]) * t, h = p[2] + (q[2] - p[2]) * t, size = [e.size].flat().filter(Number.isFinite), r = size.length === 2 ? size[1] / 2 : (size[0] ?? .05) / 2, wide = (size[0] ?? .05) / 2;
    if (Math.abs(y) > SCREEN.to || h < z || h > headAt('C', SCREEN.x)) continue; n++;
    assert.ok(h - r > z + SCREEN.high, `${e.id} at ${y.toFixed(2)} ${(h - z).toFixed(2)} over the deck`); for (const d of [door.from - .015, door.to + .015]) assert.ok(Math.abs(y - d) > wide + .025, `${e.id} in a post`);
  }
  console.log(`${n} runs cross over it`);
});
