// Titanic's Turkish bath: ship/turkish-plan.mjs, ship/rooms/baths-turkish.mjs.
// Plate V of The Shipbuilder shows Olympic's. Hers had the cooling room inboard, along the
// casing, with mock windows; one electric bath, and that to starboard.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {plan, roomOf, itemsIn} from '../fresh/ship/plan.mjs';
import {nearest, pillarsOn} from '../fresh/ship/steel.mjs';
import {caseIn} from '../fresh/ship/overhead.mjs';
import {COOLING, ELECTRIC, NEW} from '../fresh/ship/turkish-plan.mjs';
import {turkishRooms, electricRooms, cells} from '../fresh/ship/rooms/baths-turkish.mjs';
import {walls} from '../fresh/ship/rooms/baths-lib.mjs';

const s = new Ship(); await assemble(s, {only: ['baths']});
const set = JSON.parse(readFileSync(new URL('../fresh/crew/photos/turkish.json', import.meta.url), 'utf8')), found = set.camera.found;
const near = (a, [b, sure], what) => assert.ok(Math.abs(a - b) <= 2 * sure, `${what}: ours ${a.toFixed(3)}, st0278 ${b} +-${sure}`);

test('the room fits st0278: walls that its camera was not told', () => {
  const ws = walls(COOLING), at = (k, v) => ws.find(w => Math.abs(w.p[k] - v) < .15 && Math.abs(w.q[k] - v) < .15)?.p[k];
  near(at(0, 156.38), found.e, 'end wall'); near(at(0, 159.91), found.px, 'after wall'); near(at(1, -8.95), found.wy, 'outboard wall'); near(at(1, -6.29), found.py, 'pier');
});

test('the photographer stood inside the room, with nothing cut away before him', () => {
  const [x, y] = set.camera.eye, r = roomOf(COOLING); assert.ok(x > r.box[0] && x < r.box[2] && y > r.box[1] && y < r.box[3]); assert.equal(set.past, undefined);
});

test('no side light in the cooling room, and each at the ship’s side falls in a room', () => {
  assert.equal(walls(COOLING).reduce((n, w) => n + w.ports.length, 0), 0);
  for (const id of ['f-turkish-shampoo-aft', 'f-turkish-shampoo-forward', ELECTRIC]) assert.equal(walls(id).reduce((n, w) => n + w.ports.length, 0), 2, id);
});

test('cased columns stand on the pillars of the ship, and no pillar stands free in the room', () => {
  const r = roomOf(COOLING), cased = s.placed.filter(p => p.kind === 'baths/moor-column').map(p => p.p), P = pillarsOn('F', r.box[0], r.box[2]).filter(p => p.y < -4 && p.y > r.box[1]);
  assert.equal(cased.map(p => nearest(p[0]).name).join(' '), '32F 34F 36F 38F');
  for (const c of cased) assert.ok(P.some(p => Math.hypot(p.x - c[0], p.y - c[1]) < .02));
  // The last one is boxed into the corner of the entrance.
  for (const p of P) assert.ok(p.y < r.box[1] + .15, `${nearest(p.x).name} stands ${(p.y - r.box[1]).toFixed(2)} into the room`);
});

test('the screens hang a frame from the pillars, where st0278 has the two that it shows', () => {
  const xs = [...new Set(s.placed.filter(p => p.kind === 'baths/lattice' && p.p[1] < -8).map(p => +p.p[0].toFixed(3)))].sort((a, b) => a - b);
  assert.equal(xs.map(x => nearest(x).name).join(' '), '33F 35F 37F 39F'); near(xs[1], [(found.wa[0] + found.wb[0]) / 2, .043], 'forward screen');
});

test('tongues all round the bays, one bay between every two beams, and a lamp in each', () => {
  const c = cells(), r = roomOf(COOLING); assert.ok(caseIn(COOLING, r.height - .02) > .2);
  for (const b of c) assert.ok(b.x1 > b.x0 && b.y1 > b.y0 && b.open.length < 2);
  const lamps = s.placed.filter(p => p.kind === 'baths/lantern').map(p => p.p);
  for (const l of lamps) assert.equal(c.filter(b => l[0] > b.x0 && l[0] < b.x1 && l[1] > b.y0 && l[1] < b.y1).length, 1, `lamp at ${l.map(v => v.toFixed(2))}`);
});

test('one electric bath, to starboard; Olympic’s rooms are gone', () => {
  assert.deepEqual(electricRooms, [ELECTRIC]); assert.ok(roomOf(ELECTRIC).mid[1] < 0);
  assert.equal(plan.houses.F.items.filter(i => /^cabinet(Open|Closed)$/.test(i.kind)).length, 1);
  for (const r of plan.houses.F.rooms) assert.doesNotMatch(r.id, /below-shampoo$/);
  for (const id of NEW) assert.ok([...turkishRooms, ...electricRooms].includes(id), id + ' is drawn by no one');
});

test('nothing stands in a wall or in another thing', () => {
  for (const id of [COOLING, ELECTRIC, 'f-turkish-shampoo-aft', 'f-turkish-shampoo-forward']) {
    const r = roomOf(id), B = itemsIn(id).filter(i => i.kind !== 'bathScreens').map(i => { const c = Math.abs(Math.cos(i.angle)), n = Math.abs(Math.sin(i.angle)), a = (i.length * c + i.breadth * n) / 2, b = (i.length * n + i.breadth * c) / 2; return {i, x0: i.x - a, x1: i.x + a, y0: i.y - b, y1: i.y + b}; });
    for (const b of B) assert.ok(b.x0 > r.box[0] && b.x1 < r.box[2] && b.y0 > r.box[1] && b.y1 < r.box[3], `${b.i.id} stands in a wall`);
    B.forEach((a, k) => B.slice(k + 1).forEach(b => assert.ok(Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) < .06 || Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < .06, `${a.i.id} and ${b.i.id} stand in one another`)));
  }
});
