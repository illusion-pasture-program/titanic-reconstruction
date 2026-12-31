// The Café Parisien: what must stay true of its places, whoever moves something near it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {plan, roomOf, itemsIn} from '../fresh/ship/plan.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {AFT, FORE, LINE, SIDE, SCREEN, BOW, TRIOS, ARCHES, wallAt} from '../fresh/ship/cafe-places.mjs';
import {FALSE, caseIn} from '../fresh/ship/overhead.mjs';
import {beamsIn} from '../fresh/ship/rooms/steel-rooms.mjs';
import {RECESS, GIRDER} from '../fresh/ship/rooms/restaurant-cafe.mjs';

const near = (a, b, t = .003) => Math.abs(a - b) <= t;
// Openings of a room on the wall it shares with the café, as [middle x, breadth, foot, head, type].
const holes = (id, on) => roomOf(id).walls.flatMap(w => w.openings.filter(o => on(w, o)).map(o => {
  const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), m = (o.a + o.b) / 2 / l;
  return [w.p[0] + (w.q[0] - w.p[0]) * m, o.b - o.a, o.lo ?? 0, o.hi, o.type];
})).sort((a, b) => a[0] - b[0]);
const port = w => [w.p, w.q].every(p => p[1] <= LINE + .01 && p[1] > -10.2 && p[0] > AFT - .01) && Math.abs(w.q[0] - w.p[0]) > .2;

test('the port wall has the same openings seen from the café and from the rooms behind it', () => {
  const cafe = holes('b-cafe', port), behind = [...holes('b-restaurant', port), ...holes('b-reception', port)].sort((a, b) => a[0] - b[0]);
  assert.equal(cafe.length, 3 + 3 * TRIOS.length + ARCHES.x.length + 2, 'the bow, two groups of three, four arched windows, two doors');
  assert.equal(behind.length, cafe.length);
  cafe.forEach((c, i) => { for (let k = 0; k < 4; k++) assert.ok(near(c[k], behind[i][k]), `opening ${i} at x ${c[0].toFixed(2)}: ${c} and ${behind[i]}`); assert.equal(c[4], behind[i][4]); });
});

test('every window of the ship’s side has a recess of its own, and a pier on either hand', () => {
  const w = holes('b-cafe', w => [w.p, w.q].every(p => near(p[1], SIDE, .01)));
  assert.equal(w.length, 17);
  for (const [i, o] of w.entries()) {
    assert.ok(o[1] < RECESS.w, 'the light goes into its recess');
    if (i) assert.ok(o[0] - w[i - 1][0] - RECESS.w > .28, `pier before x ${o[0].toFixed(2)}`);
  }
});

test('the café’s girder is on steel, or says that it is a casing and why', () => {
  const s = new Ship(); FALSE.length = 0;
  return import('../fresh/ship/modules.mjs').then(async () => {
    const {cafeKinds} = await import('../fresh/ship/rooms/restaurant-cafe-things.mjs'), {kinds} = await import('../fresh/ship/rooms/restaurant-things.mjs'), {cafe} = await import('../fresh/ship/rooms/restaurant-cafe.mjs');
    s.part({id: 'restaurant', parent: 'ship', material: 'white', evidence: 'test', status: 'measured'}); kinds(s); cafeKinds(s); cafe(s);
    assert.ok(FALSE.some(f => /girder of the café/.test(JSON.stringify(f))), 'no girder of the list runs there, so it must be declared false');
    // A beam case on every frame, on both sides of the girder, and none across it.
    const p = s.byId.get('restaurant/cafe-ceiling'), H = roomOf('b-cafe'), top = [];
    for (let i = 0; i < s.pos.length / 3; i++) if (s.vpart[i] === p.index) top.push([s.pos[3 * i], s.pos[3 * i + 1]]);
    for (const x of beamsIn(61.94, 87.56)) for (const y of [-13.55, GIRDER.y - GIRDER.half - .02]) assert.ok(top.some(q => Math.abs(q[0] - x) < .11 && Math.abs(q[1] - y) < .03), `beam case at x ${x.toFixed(2)}, y ${y}`);
    assert.ok(H && caseIn('b-cafe', 2.6) > .1);
  });
});

test('no table or chair of the café stands in a wall, in another table or in the restaurant', () => {
  const items = itemsIn('b-cafe').filter(i => i.kind !== 'cafeStand');
  assert.ok(items.length > 80);
  for (const i of items) { const half = /wicker/.test(i.kind) ? .22 : Math.min(i.length, i.breadth) / 2; assert.ok(i.y + half < wallAt(i.x) - .04, `${i.id} at ${i.x}, ${i.y} is in the port wall (${wallAt(i.x).toFixed(2)})`); assert.ok(i.y - half > SIDE + .1, `${i.id} is in the ship’s side`); assert.ok(i.x - half > AFT && i.x + half < FORE, i.id); }
  const tops = items.filter(i => /^cafe/.test(i.kind)); for (const a of tops) for (const b of tops) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > .95, `${a.id} and ${b.id}`);
  const deep = BOW.x; assert.ok(wallAt(deep) < LINE - 1, 'the bow comes into the café'); assert.ok(SCREEN > TRIOS.at(-1)); assert.ok(plan.houses.B.rooms.length);
  for (const i of itemsIn('b-restaurant')) assert.ok(i.y > wallAt(i.x) - .02, `${i.id} of the restaurant stands in the café`);
});
