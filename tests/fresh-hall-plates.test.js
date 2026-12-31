// No bare plate of an air shaft or a casing stands in a finished hall or on its walls. On 25
// December the after air shafts stood .21 before the oak of the second-class entrance on C, and
// open in the entrance on the boat deck. The working passage on E shows its plates (H1598).
import test from 'node:test';
import assert from 'node:assert/strict';
import {inside, rooms, roomOf, DECKS} from '../fresh/ship/plan.mjs';
import {casingWalls, toEdge} from '../fresh/ship/casings.mjs';
import {listOf} from '../fresh/ship/networks.mjs';
import {shaftCases} from '../fresh/ship/rooms/second.mjs';

const SECOND = ['second-house', 'a-second-entrance', 'b-second-main', 'c-second-entrance', 'd-second-hall', 'b-second-aft', 'c-second-aft', 'c-library', 'b-second-smoke', 'd-second'];
const FIRST = ['grand-entrance', 'a-entrance', 'a-after-entrance', 'b-first-entrance', 'b-reception', 'd-reception', 'd-entry-port', 'd-entry-starboard'];
const HALLS = [...SECOND, ...FIRST].map(id => ({id, d: rooms.find(r => r.id === id).d, R: roomOf(id)})), LINING = .05;
const shafts = () => [...listOf('ventilation').values()].filter(e => /^air\/duct\/v-/.test(e.id) && Array.isArray(e.size));
// Does a point lie in the space that the hall has cased for a shaft?
const cased = ({id, R}, [x, y]) => shaftCases(id, R.height).some(({corner: [fore, mid]}) => x < fore - .02 && y * Math.sign(mid) > Math.abs(mid) + .02);

// Where the plate of a shaft comes through the lining of a hall: [{hall, shaft, out}].
function through(list) {
  const out = new Map();
  for (const e of list) for (let i = 1; i < e.path.length; i++) { const a = e.path[i - 1], b = e.path[i], n = Math.ceil(Math.hypot(...a.map((v, k) => b[k] - v)) / .1);
    for (let j = 0; j <= n; j++) { const p = a.map((v, k) => v + (b[k] - v) * j / n);
      for (const H of HALLS) { const z = H.R.floor(p[0]); if (p[2] < z || p[2] > z + H.R.height) continue;
        for (const u of [-1, 1]) for (const v of [-1, -.5, 0, .5, 1]) { const q = [p[0] + u * e.size[0] / 2, p[1] + v * e.size[1] / 2]; if (!inside(H.R.ring, ...q) || cased(H, q)) continue; const far = toEdge(H.R.ring, q), k = `${H.id} ${e.id}`; if (far > LINING - .01 && far > (out.get(k)?.out ?? 0)) out.set(k, {hall: H.id, shaft: e.id, out: far}); } } } }
  return [...out.values()];
}
test('no air shaft comes through the panelling of a hall', () => {
  assert.ok(shafts().filter(e => e.id.includes('v-aft')).length === 3); assert.deepEqual(through(shafts()), []);
});
test('as the after shafts stood before, the entrance on C is named, and only that', () => {
  const old = shafts().filter(e => e.id.includes('v-aft')).map(e => ({...e, size: [.9, e.size[1]], path: [[56.03, e.path.at(-1)[1], 23.5], [56.03, e.path.at(-1)[1], 8.86]]}));
  const bad = through(old); assert.deepEqual([...new Set(bad.map(b => b.hall))], ['c-second-entrance']); assert.equal(bad.length, 3); for (const b of bad) assert.ok(Math.abs(b.out - .21) < .02, b.out);
});
test('the oak of the boat-deck entrance goes round both shafts, floor to ceiling, clear of doors and the middle windows', () => {
  const R = roomOf('second-house'), C = shaftCases('second-house', R.height - .01); assert.equal(C.length, 2); assert.deepEqual(shaftCases('c-second-entrance', 2), []);
  for (const {corner: [x, y], e, walls} of C) {
    const s = shafts().find(q => q.id === `air/duct/v-aft/side/${e > 0 ? 'p' : 's'}`), [sx, sy] = s.path[0]; assert.ok(x - (sx + s.size[0] / 2) > .03 && Math.abs(sy) - s.size[1] / 2 - Math.abs(y) > .03, 'before the plate');
    for (const W of walls) { assert.equal(W.h, R.height - .01); assert.equal(W.holes.length, 0); const m = [(W.p[0] + W.q[0]) / 2 - W.e[1] * .1, (W.p[1] + W.q[1]) / 2 + W.e[0] * .1]; assert.ok(inside(R.ring, ...m) && !cased({id: 'second-house', R}, m), 'faces the hall'); }
    for (const w of R.walls) for (const o of w.openings) { const u = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], at = t => [w.p[0] + u[0] * t, w.p[1] + u[1] * t], ends = [at(o.a - .09), at(o.b + .09)], hid = ends.some(([a, b]) => a < x && b * e > Math.abs(y)); if (hid) assert.ok(o.type === 'window' && ends.every(([a]) => Math.abs(a - R.box[0]) < .01), 'only the outer windows of the after wall lie behind, where the shafts stand before them'); }
  }
});
test('no bare casing plate faces a hall; in the working passage on E they do stand bare', () => {
  let bare = 0;
  for (const d of DECKS.filter(d => 'ABCDE'.includes(d))) for (const {p, q, name} of casingWalls(d)) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; if (d === 'E' && Math.abs(p[1] - q[1]) < .01 && p[1] > 2) bare += l;
    for (let t = .05; t < l; t += .1) for (const H of HALLS) if (H.d === d) for (const o of [.1, .3]) assert.ok(!inside(H.R.ring, p[0] + (q[0] - p[0]) * t / l + n[0] * o, p[1] + (q[1] - p[1]) * t / l + n[1] * o), `${H.id}: the plate of ${name} at ${p.map(v => v.toFixed(2))}`);
  }
  assert.ok(bare > 40, `${bare.toFixed(1)} m of casing along the passage on E`);
});
