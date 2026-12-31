// The third-class rooms by RMG 20506, 20507 and 20508. Data only: no ship is drawn.
//
// 24 December: the owner saw a flat wall in the smoking room where the photograph has one that
// leans. The hull was right; every lining at the ship's side had been drawn plumb.
import test from 'node:test';
import assert from 'node:assert/strict';
import {roomOf, itemsIn, plan, deckZ, THIRD_ENTRANCE as E} from '../fresh/ship/plan.mjs';
import {facing} from '../fresh/ship/steel.mjs';
import {half} from '../fresh/ship/sheets.mjs';
import {sideAt, SIDE} from '../fresh/ship/third-class.mjs';

test('the side of the smoking and general rooms leans with the plating behind it', () => {
  for (let x = 8; x < 18.5; x += .5) {
    const s = sideAt(x), z = deckZ('C', x) + SIDE.rail, gap = half(x, z) - (s.y + s.lean * SIDE.rail);
    assert.ok(s.lean >= .07 && s.lean <= .16, `at ${x} it leans ${s.lean.toFixed(3)}`);
    assert.ok(Math.abs(gap - SIDE.in) < .1, `at ${x} it stands ${gap.toFixed(2)} inside the plating`);
  }
});

test('beams under the poop and over the entrance look forward, those of the saloons as before', () => {
  for (const x of [9, 14.021, 18.593, 22]) assert.equal(facing(x, 'B'), 1);
  assert.equal(facing(50, 'E'), -1); assert.equal(facing(140, 'E'), 1);
});

test('the entrance on C is a plain box with two windows between its after doors', () => {
  const r = roomOf('c-3lobby'); assert.equal(r.ring.length, 4);
  const aft = r.walls.filter(w => Math.abs(w.p[0] - E.wall) < .01 && Math.abs(w.q[0] - E.wall) < .01), open = aft.flatMap(w => w.openings.map(o => o.type)).sort();
  assert.deepEqual(open, ['door', 'door', 'window', 'window']);
  for (const id of ['c-3smoke', 'c-3general']) assert.ok(roomOf(id).walls.some(w => Math.abs(w.p[0] - E.wall) < .01 && w.openings.some(o => o.type === 'window')), id + ' has the other side of the window');
});

test('one passes upright under the lid of the well', () => {
  const x = E.wall + E.lid.out, z0 = deckZ('D', E.foot), z1 = deckZ('C', E.well), step = z0 + (z1 - z0) * (x - E.foot) / (E.well - E.foot);
  assert.ok(deckZ('C', x) + E.lid.hang - step > 1.85, `${(deckZ('C', x) + E.lid.hang - step).toFixed(2)} m`);
  for (const [d, a] of [['C', x], ['D', E.foot]]) assert.ok(Math.abs(plan.cuts.find(c => c.deck === d && c.name === 'aft-third').a - a) < .002, d);
});

test('chairs of the saloon stand .65 apart and no two neighbours are turned alike', () => {
  const row = itemsIn('f-third-dining-forward').filter(i => i.kind === 'spindle' && Math.abs(i.x - 133.65) < .1 && i.y < -6).sort((a, b) => b.y - a.y);
  assert.equal(row.length, 4); [-6.762, -7.420, -8.066].forEach((y, k) => assert.ok(Math.abs(row[k].y - y) < .08, `${row[k].y} beside ${y}`));
  for (let k = 1; k < row.length; k++) assert.ok(Math.abs(row[k].askew - row[k - 1].askew) > .03 || row[k].seat !== row[k - 1].seat);
});
