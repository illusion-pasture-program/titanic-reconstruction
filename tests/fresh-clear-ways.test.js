// One gets through every passage of the ship: .52 clear, as broad as the walker, between the skirtings,
// the casings of doors and the handles on their leaves (fresh/crew/tools/clear-ways.mjs).
//   node --max-old-space-size=12000 --test tests/fresh-clear-ways.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {NEEDS, drawn, measure, told} from '../fresh/crew/tools/clear-ways.mjs';

// Not ways, or narrower on the plan than anybody is. May only grow shorter.
const KNOWN = [
  {d: 'C', at: [194.38, -3.25], reach: .5, why: 'a pocket of .69 by .44 with a wall on all four sides, no way'},
  {d: 'F', at: [160.4, 3.36], reach: 1.6, why: 'before the electric baths: .50 between our lines, and Plate V has no passage there (fresh/NEEDS-HUMAN-REVIEW.md)'},
];

test('what stands out from a wall is taken off the width', () => {
  const s = new Ship(); s.part({id: 'w', name: 'w', parent: 'ship', material: 'white', evidence: '-', status: 'inferred'}, () => {});
  const S = measure(s, ['G']); assert.ok(S.length > 500, `${S.length} places on G`); assert.ok(S.every(v => Math.abs(v.clear - v.D) < 1e-9), 'with nothing drawn it is the plan');
  // A post of .10 out from the line of the first of them.
  const p = S[0], c = p.p.map((v, i) => v + p.n[i] * .05); s.part({id: 'post', name: 'post', parent: 'ship', material: 'white', evidence: '-', status: 'inferred'}, g => g.box([c[0] - .05, c[1] - .05, p.z], [c[0] + .05, c[1] + .05, p.z + 2]));
  const n = measure(s, ['G'])[0]; assert.ok(Math.abs(n.D - n.clear - .1) < .004, `${n.D} ${n.clear}`); assert.equal(n.left, 'post');
});

test('every passage leaves .52 between whatever stands out furthest', async t => {
  const S = measure(await drawn()); assert.ok(S.length > 90000, `${S.length} places`);
  const known = s => KNOWN.some(k => k.d === s.d && Math.hypot(...k.at.map((v, i) => v - s.p[i] - s.n[i] * s.D / 2)) < k.reach);
  const tight = S.filter(s => !s.shut && !s.side && s.clear < NEEDS); t.diagnostic(`${S.length} places, the narrowest open one ${Math.min(...S.filter(s => !s.shut && !s.side && !known(s)).map(s => s.clear)).toFixed(3)}`);
  assert.deepEqual(told(tight.filter(s => !known(s)), NEEDS), []);
  for (const k of KNOWN) assert.ok(tight.some(s => k.d === s.d && known(s)), `${k.why}: no longer so, take it off the list`);
});
