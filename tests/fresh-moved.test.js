// Raise A deck and rebuild the smoking room: what stands on it must follow.
// This file is separate because the readings are changed before the room loads.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readings} from '../fresh/ship/readings.mjs';
import {Ship} from '../fresh/ship/core.mjs';

test('the room and its furniture follow the deck they stand on', async () => {
  const lift = .25, before = JSON.parse(JSON.stringify(readings.heights.A));
  const load = async tag => { const m = await import(`../fresh/ship/smoking.mjs?${tag}`), s = new Ship(); m.smoking(s); return s; };
  const a = await load('as-read');
  for (const p of readings.heights.A) p[1] += lift;
  const b = await load('raised');
  readings.heights.A.forEach((p, i) => { p[1] = before[i][1]; });
  assert.equal(a.parts.length, b.parts.length);
  const ids = a.parts.filter(p => p.to > p.from && /floor|furniture|chimneypiece|grate|clock|fender|columns|painting/.test(p.id + p.parent)).map(p => p.id);
  assert.ok(ids.length > 100, `only ${ids.length} parts looked at`);
  for (const id of ids) {
    const p = a.byId.get(id), q = b.byId.get(id);
    assert.ok(Math.abs(q.lo[2] - p.lo[2] - lift) < 1e-6, `${id} rose ${(q.lo[2] - p.lo[2]).toFixed(3)} m`);
    assert.ok(Math.abs(q.lo[0] - p.lo[0]) < 1e-6 && Math.abs(q.lo[1] - p.lo[1]) < 1e-6, `${id} slid`);
  }
});
