// Can one get through every door of the plan? Asked of the plan data alone, without a pack.
//
// tests/fresh-walk.test.js walks through the doors of a built ship, but it only asks for 98.5 in
// a hundred, and sixteen shut doors passed under that. Their causes are asked for one by one here:
// a door into a shaft, an opening too narrow, a round corner in the opening, a piece of furniture
// or a frame of the side before it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {plan} from '../fresh/ship/plan.mjs';
import {ROUNDED} from '../fresh/ship/house-plan.mjs';

const BODY = .52, DEEP = .60; // the walker is .52 across (app/walker.ts); DEEP as in crew/tools/way-in.mjs
const doors = Object.entries(plan.houses).flatMap(([d, H]) => H.walls.filter(w => w.opening?.type === 'door').map(w => {
  const k = Math.abs(w.p[0] - w.q[0]) < Math.abs(w.p[1] - w.q[1]) ? 1 : 0, a = Math.min(w.p[k], w.q[k]), b = Math.max(w.p[k], w.q[k]), rooms = w.shared ?? [w.room];
  return {d, H, w, k, at: (w.p[1 - k] + w.q[1 - k]) / 2, a, b, rooms, straight: Math.abs(w.p[1 - k] - w.q[1 - k]) < .02, name: `${d} ${rooms.join(' / ')} ${(k ? [w.p[0], (a + b) / 2] : [(a + b) / 2, w.p[1]]).map(v => v.toFixed(2))}`};
}));

test('a door is wide enough for a man', () => {
  // The two at x 202.95 on F are drawn so in Plate V, a wall cuts them; ways looks after them.
  // The closets of B-69 and B-70 are reached into, not walked through: White Star's plan draws the
  // bed against that wall and leaves no room for a wider door.
  const known = /f-third-racquet-perimeter-port-outer-aft|cabin-b-(69|70) .*aft-of-private-promenade-observed-wrr-8|aft-of-private-promenade-observed-wrr-8 .*cabin-b-(69|70)/;
  // The end of a partition can cut the record of an opening in two; start and end give the whole.
  assert.deepEqual(doors.filter(o => Math.abs(o.w.opening.end - o.w.opening.start) < BODY + .02 && !known.test(o.name)).map(o => `${o.name}: ${(o.b - o.a).toFixed(3)}`), []);
});

test('no door opens into a ventilation trunk or a lift', () => {
  // A hatch or a lift gate is an opening of type `loading`. Rooms where fans stand have doors.
  const shaft = r => /^(ventilation trunk|food lift enclosure|.*mail (lift|hoist))$/.test(r?.purpose ?? '');
  const bad = doors.filter(o => o.rooms.some(id => shaft(o.H.rooms.find(r => r.id === id)))).map(o => o.name);
  assert.deepEqual(bad, []);
});

test('the round corners of the deck houses stand at corners of rooms and leave the doors free', () => {
  for (const c of ROUNDED.filter(c => c.d === 'A')) {
    const near = Math.min(...plan.houses[c.d].rooms.flatMap(r => r.ring.map(p => Math.hypot(p[0] - c.x, p[1] - c.y))));
    assert.ok(near < .01, `round corner ${c.d} ${c.x}, ${c.y} is ${near.toFixed(3)} from the nearest corner of a room`);
  }
  const bad = [];
  for (const c of ROUNDED) for (const o of doors) if (o.d === c.d && o.straight) { const [on, along] = o.k ? [c.x, c.y] : [c.y, c.x]; if (Math.abs(o.at - on) < .2 && o.a < along + c.r && o.b > along - c.r) bad.push(o.name); }
  assert.deepEqual(bad, []);
});

test('no furniture stands before a door', () => {
  // A box of the furniture within DEEP of the wall, and beside it less than a man needs. Rooms with
  // beds are left out: there the plan gives only a wish, and the rules of the cabins settle the
  // pieces clear of the doors; the walk through the built ship asks for those.
  const bad = [], sleeps = new Set(Object.values(plan.houses).flatMap(H => H.items.filter(i => /^(steerage|cot|bunk|berth|bed|bedstead|suiteBed|singleRack)/.test(i.kind)).map(i => i.parent)));
  for (const o of doors) if (o.straight) for (const i of o.H.items) {
    if (!o.rooms.includes(i.parent) || sleeps.has(i.parent) || /door|curtain|stair/i.test(i.kind)) continue;
    const c = Math.abs(Math.cos(i.angle)), s = Math.abs(Math.sin(i.angle)), h = [(i.length * c + i.breadth * s) / 2, (i.length * s + i.breadth * c) / 2], m = [i.x, i.y];
    const off = Math.abs(m[1 - o.k] - o.at) - h[1 - o.k], p = m[o.k] - h[o.k], q = m[o.k] + h[o.k];
    if (off > DEEP - .15 || q < o.a + .02 || p > o.b - .02) continue;
    if (Math.max(p - o.a, o.b - q) < .30) bad.push(`${o.name}: ${i.id}, ${off.toFixed(2)} off`);
  }
  console.log(`${bad.length} doors with furniture before them`); assert.deepEqual(bad, []);
});

test('the mended doors stand where the plans have them', () => {
  const at = (d, id) => doors.filter(o => o.d === d && o.rooms.includes(id)).map(o => [o.k, +o.at.toFixed(3)].join());
  assert.deepEqual(at('D', 'd-second-wc'), []); assert.deepEqual(at('E', 'e-engineers-office-small-unlabelled-cell'), []);
  // The infectious hospitals are two rooms: "hospitals", with a division and two doors on Plate IV.
  for (const id of ['d-hospital-iso', 'd-hospital-iso-forward']) assert.deepEqual(at('D', id), ['0,-10.66']); assert.deepEqual(at('D', 'd-hospital-attendant'), ['1,71.344']);
  for (let n = 0; n < 4; n++) assert.deepEqual(at('E', 'e-aft-bath-' + n), ['1,53.742']);
  assert.deepEqual(at('F', 'f-hot-air'), ['0,-8.929']); assert.deepEqual(at('F', 'f-chief-engineer-quarters'), ['0,-11.164']); assert.deepEqual(at('F', 'f-chief-engineer-lavatory'), ['1,99.401']);
});
