// Every hinged door opens one way only, the way it is hung: fresh/ship/door-ways.mjs, fresh/app/doors.ts.
// By hand: node --test tests/fresh-door-ways.test.js     PACK=<name> also asks that pack
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {doorWays} from '../fresh/ship/door-ways.mjs';
import {FIRST_DOORS} from '../fresh/ship/first-doors.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';
import {Doors} from '../fresh/app/doors.ts';

const ways = doorWays(), row = w => [...w.at, ...w.to];
// Which way the free edge of a leaf goes when somebody walks through from either side.
function opens(leaf, list, from) {
  const D = new Doors({leaves: [[leaf], []], ways: list, stands: [], placed: 0, kinds: {list: {}}}, new ArrayBuffer(0)), d = D.list[0], n = [-(leaf.b[1] - leaf.a[1]) / d.long, (leaf.b[0] - leaf.a[0]) / d.long];
  for (let i = 0; i < 90; i++) D.step(1 / 60, [d.mid[0] + n[0] * from, d.mid[1] + n[1] * from, leaf.a[2]], [-n[0] * Math.sign(from), -n[1] * Math.sign(from)]);
  const free = d.hinge[0] === leaf.a[0] && d.hinge[1] === leaf.a[1] ? leaf.b : leaf.a, x = free[0] - d.hinge[0], y = free[1] - d.hinge[1], c = Math.cos(d.angle), s = Math.sin(d.angle);
  assert.ok(Math.abs(d.angle) > 1.5, 'it did not open'); return Math.sign((x * c - y * s) * n[0] + (x * s + y * c) * n[1]);
}

test('a leaf opens to the same side whoever comes, from both hinges and in walls along and across', () => {
  for (const [a, b] of [[[0, 0, 0], [.7, 0, 0]], [[0, .7, 0], [0, 0, 0]], [[.7, 0, 0], [0, 0, 0]]]) for (const hung of ['a', 'b']) for (const to of [1, -1]) {
    const n = [-(b[1] - a[1]) / .7, (b[0] - a[0]) / .7], leaf = {a, b, hung, part: 0}, w = [[(a[0] + b[0]) / 2 + n[0] * .04, (a[1] + b[1]) / 2 + n[1] * .04, .02, n[0] * to, n[1] * to]];
    for (const from of [1, -1]) assert.equal(opens(leaf, w, from), to, `${hung} ${to} from ${from}`);
  }
});
test('without a reading, or with one for another door, it opens away from the walker as before', () => {
  const leaf = {a: [0, 0, 0], b: [.7, 0, 0], hung: 'a', part: 0};
  for (const list of [undefined, [], [[.35, 1.2, 0, 0, 1]], [[.35, 0, 2.7, 0, 1]], [[.35, 0, 0, 1, 0]]]) for (const from of [1, -1]) assert.equal(opens(leaf, list, from), -from);
});
test('the doors that were read open as drawn', () => {
  let asked = 0; const wrong = [];
  for (const d of FIRST_DOORS) {
    if (!d.way) continue; const {k, at} = d.turned ?? d, m = (d.new ?? d.old).reduce((s, v) => s + v, 0) / 2, p = k ? [at, m] : [m, at], w = ways.find(w => w.d === d.deck && Math.hypot(w.at[0] - p[0], w.at[1] - p[1]) < .06); if (!w) continue; asked++;
    // `in`: into the first of its rooms.
    const {ring} = roomOf(d.rooms[0]), q = [p[0] + w.to[0] * .2, p[1] + w.to[1] * .2]; let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, e] = ring[j]; if (b > q[1] !== e > q[1] && q[0] < (c - a) * (q[1] - b) / (e - b) + a) on = !on; }
    if (w.why !== 'read' || on !== (d.way === 'in')) wrong.push(`${d.rooms} ${w.why}`);
  }
  assert.ok(asked >= 400, `${asked}`); assert.deepEqual(wrong, []);
});
test('most of the ship is covered, and no door twice', () => {
  assert.ok(ways.length > 1800, `${ways.length}`); assert.ok(ways.filter(w => w.why === 'read').length >= 400);
  assert.equal(new Set(ways.map(w => w.d + w.at.map(v => v.toFixed(1)))).size, ways.length);
});

const dir = new URL(`../public/${process.env.PACK ?? 'none'}/`, import.meta.url), skip = existsSync(new URL('ship.json', dir)) ? false : 'no pack named';
test('in a pack the leaves of the plan find their way', {skip}, () => {
  const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), b = readFileSync(new URL('spots.bin', dir)); pack.ways ??= ways.map(row);
  const D = new Doors(pack, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), leaves = D.list.filter(d => !d.turning && d.long > .4), n = leaves.filter(d => d.way).length;
  console.log(`${n} of ${leaves.length} leaves turn one way only`); assert.ok(n > .5 * leaves.length);
});
