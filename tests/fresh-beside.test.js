// A click on a shaft in the page's deck plan puts the visitor on the nearest floor beside it (fresh/app/beside.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {Solid} from '../fresh/app/solid.ts';
import {Walker, EYE} from '../fresh/app/walker.ts';
import {beside, within} from '../fresh/app/beside.ts';
import {shaftOf} from '../fresh/eyes.mjs';
import {rooms} from '../fresh/ship/plan.mjs';

const SHAFTS = ['uptake-1', 'uptake-2', 'uptake-3', 'engine-top', 'turbine-top', 'boat-smoke-light', 'boat-galley-light', 'a-first-lifts', 'a-galley-light', 'b-galley-light', 'g-mail-hoist', 'orlop-no3'];
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

test('the shafts are known, and a stair hall with a landing is none', () => {
  const found = rooms.filter(r => shaftOf(r.id)).map(r => r.id);
  for (const id of SHAFTS) assert.ok(found.includes(id), id + ' is a shaft');
  for (const id of ['a-second-entrance', 'f-third-class-pantry-starboard', 'd-galley']) assert.ok(!found.includes(id), id + ' has a floor');
});

test('over a hole one comes to the nearest edge, not to the bottom and not on a ledge in the shaft', () => {
  // A deck at 10 with a hole 4 by 4, a ledge in it at the same height, and a floor 3 m down.
  const hole = box(-2, -2, 2, 2), ledge = box(-.6, -.6, .6, .6);
  const high = (x, y) => within(ledge, x, y) || !within(hole, x, y) ? 10 : 7, flat = z => [-30, -30, z, 30, -30, z, 30, 30, z, -30, -30, z, 30, 30, z, -30, 30, z];
  let under = 10;
  const solid = {near: () => flat(under), cast: (o, d, far) => { if (d[2] >= 0) return null; under = high(o[0], o[1]); const t = o[2] - under; return t > 0 && t < far ? {t} : null; }};
  const w = new Walker(solid, []);
  assert.ok(beside(w, [1, 0, 10], [hole])); assert.ok(Math.abs(w.at[2] - 10) < .05); assert.ok(!within(hole, w.at[0], w.at[1]));
  assert.ok(Math.hypot(w.at[0] - 1, w.at[1]) < 1.6, 'the nearest edge, 1 m off');
  assert.ok(beside(w, [5, 5, 10], [hole])); assert.ok(Math.hypot(w.at[0] - 5, w.at[1] - 5) < .01, 'on whole deck one stays where one clicked');
  assert.equal(beside(w, [0, 0, 10], [box(-30, -30, 30, 30)], {reach: 4}), false, 'no floor, no place');
});

// PACK=fresh-ways5 asks a draft instead. A pack of before this rule has no `shaft`; its shafts are told by the plan.
const dir = new URL(`../public/${process.env.PACK ?? 'fresh'}/`, import.meta.url), skip = existsSync(new URL('geometry.bin', dir)) ? false : 'the ship has not been built';
test('every shaft of the built ship has a floor beside it', {skip}, () => {
  const read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), solid = new Solid(pack, read('geometry.bin'), read('kinds.bin'), read('spots.bin')), w = new Walker(solid);
  const shafts = pack.rooms.filter(m => m.shaft ?? shaftOf(m.id, m.eye)), bad = [];
  assert.ok(shafts.length >= SHAFTS.length);
  for (const m of shafts) {
    const rings = shafts.filter(n => n.d === m.d).map(n => n.ring);
    if (!beside(w, m.at, rings)) { bad.push(m.id + ': no floor'); continue; }
    const [x, y, z] = w.at, far = Math.hypot(x - m.at[0], y - m.at[1]); for (let i = 0; i < 60; i++) w.step(1 / 60, [0, 0]);
    if (Math.abs(w.at[2] - z) > .3) bad.push(`${m.id}: falls from ${z.toFixed(2)} to ${w.at[2].toFixed(2)}`);
    console.log(`${m.d} ${m.id}: ${far.toFixed(1)} m off, in ${pack.rooms.find(n => n.d === m.d && within(n.ring, x, y))?.name ?? 'no named room'}, ${(z - m.at[2]).toFixed(2)} m from the height of the deck`);
  }
  assert.deepEqual(bad, []); assert.ok(EYE > 1.5);
});
