// Hatch 3 on the orlop: one stands on its boards before baggage, mails and specie (#3689). The doors open over
// them, as The Shipbuilder's Plate V draws all five leaves, and the water's lid lies where the boards lie.
// By hand: node --test tests/fresh-hatch-3.test.js     PACK=<name> also walks through the doors of that pack
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {doorWays} from '../fresh/ship/door-ways.mjs';
import {HATCH3} from '../fresh/ship/ways-plan.mjs';
import {lids} from '../fresh/flood/openings.mjs';
import {Solid} from '../fresh/app/solid.ts';
import {Walker} from '../fresh/app/walker.ts';
import {Doors} from '../fresh/app/doors.ts';

const h = plan.cargo.hatches.find(h => h.path === HATCH3), mid = [(h.a + h.b) / 2, (h.lo + h.hi) / 2], z = deckZ('orlop', mid[0]);
const three = doorWays().filter(w => w.d === 'orlop' && w.at[0] > h.a - .1 && w.at[0] < h.b + .1 && Math.abs(w.at[1]) < h.hi + .1);

test('baggage, mails and specie open into the trunk, as drawn', () => {
  assert.equal(three.length, 3); for (const w of three) assert.ok((mid[0] - w.at[0]) * w.to[0] + (mid[1] - w.at[1]) * w.to[1] > 0, JSON.stringify(w));
});
test('the water has one lid there, level with the deck, and it still leaks at its joints', () => {
  const l = lids.filter(l => l.what === HATCH3); assert.equal(l.length, 1); assert.ok(Math.abs(l[0].z - z) < .005); assert.ok(l[0].joints > .005);
});
test('no other hatch below the open decks lost its coaming by this', () => {
  for (const o of plan.cargo.hatches) if (o !== h) assert.ok(o.head > .1, o.path);
});

const dir = new URL(`../public/${process.env.PACK ?? 'none'}/`, import.meta.url), skip = existsSync(new URL('ship.json', dir)) ? false : 'no pack named';
test('in a pack one stands on the boards and goes through all three doors both ways, without a drop', {skip}, () => {
  const read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), spots = read('spots.bin'), solid = new Solid(pack, read('geometry.bin'), read('kinds.bin'), spots); solid.warm();
  for (let x = h.a + .2; x < h.b - .1; x += .4) for (let y = h.lo + .2; y < h.hi - .1; y += .4) { const t = solid.cast([x, y, z + 1.2], [0, 0, -1], 5)?.t; assert.ok(t !== undefined && Math.abs(t - 1.2) < .03, `floor at ${x.toFixed(2)} ${y.toFixed(2)}: ${t}`); }
  const doors = new Doors(pack, spots), DT = 1 / 60;
  for (const w of three) for (const k of [1, -1]) {
    const me = new Walker(solid), [n0, n1] = w.to, D = k > 0 ? .9 : .55 /* cases stand .8 within the specie room */, from = [w.at[0] + n0 * D * k, w.at[1] + n1 * D * k], to = [w.at[0] - n0 * .9 * k, w.at[1] - n1 * .9 * k]; assert.ok(me.place([...from, z + 1.62], 2), `no footing at ${from}`);
    let low = 99, high = -99; for (let i = 0; i < 2.5 / DT; i++) { const d = [to[0] - me.at[0], to[1] - me.at[1]], l = Math.hypot(...d); if (l < .15) break; const v = d.map(c => c / l * 1.6); doors.step(DT, me.at, v); me.step(DT, v); low = Math.min(low, me.at[2]); high = Math.max(high, me.at[2]); }
    assert.ok((me.at[0] - w.at[0]) * -n0 * k + (me.at[1] - w.at[1]) * -n1 * k > .3, `door ${w.at} from ${k}: stopped at ${me.at.map(v => v.toFixed(2))}`); assert.ok(low > z - .08 && high < z + .12, `door ${w.at}: floor from ${low.toFixed(2)} to ${high.toFixed(2)}`);
  }
});
