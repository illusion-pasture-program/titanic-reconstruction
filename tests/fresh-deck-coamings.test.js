// The owner's note 171 (walk-2): "this is a random duct going directly through the floor. I would think there would be
// something visible where it is poking through the floor". 120 trunks in sight went through a floor so, 115 through a ceiling.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {deckZ, headAt} from '../fresh/ship/plan.mjs';
import {COAMING, deckCoaming, deckOpenings} from '../fresh/ship/trades/ventilation.mjs';

const O = deckOpenings(), drawn = (o, above) => { const s = new Ship(); s.part({id: 'x', parent: 'ship', name: 'x', evidence: 'x', status: 'inferred', material: 'passageBand'}, g => deckCoaming(g, o, above)); return s; };

test('every bare trunk that goes through a deck has its coaming above and its bar below', () => {
  assert.ok(O.filter(o => o.over).length > 100, `${O.filter(o => o.over).length} floors`); assert.ok(O.filter(o => o.under).length > 100, `${O.filter(o => o.under).length} ceilings`);
  const his = O.find(o => o.e.id === 'air/duct/CD-foul-234-p38' && o.deck === 'C'); assert.ok(his?.over && his.under, 'the trunk of note 171');
});
test('it stands on the deck, round the trunk, high enough to be seen', () => {
  for (const o of O) for (const above of [true, false]) if (above ? o.over : o.under) {
    const s = drawn(o, above), P = s.parts.at(-1), z = above ? deckZ(o.deck, ...o.at) : headAt(o.low, o.at[0]), [w, h] = [0, 1].map(k => (P.hi[k] - P.lo[k]) / 2), big = Math.max(w, h), small = Math.min(w, h);
    assert.ok(big > Math.max(...o.e.size) / 2 + .02 && small > Math.min(...o.e.size) / 2 + .02, `${o.e.id}: it does not go round`);
    if (above) assert.ok(P.lo[2] > z - .05 && P.lo[2] < z + .02 && P.hi[2] > z + COAMING.high - .03, `${o.e.id} on ${o.deck}: ${P.lo[2]} to ${P.hi[2]}, deck ${z}`); else assert.ok(P.hi[2] < z + .03 && P.lo[2] > z - .06, `${o.e.id} under ${o.deck}`);
  }
});
test('its faces look outward', () => {
  for (const above of [true, false]) { const o = O.find(o => above ? o.over : o.under), s = drawn(o, above), at = i => [0, 1, 2].map(k => s.pos[i * 3 + k]); let good = 0, bad = 0;
    for (let t = 0; t < s.idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => at(s.idx[t + k])), u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-9) continue; const nz = n[2] / l, out = Math.abs(nz) > .5 ? nz * (above ? 1 : -1) : n[0] * (a[0] - o.at[0]) + n[1] * (a[1] - o.at[1]); if (out > 0) good += l; else bad += l; }
    assert.ok(bad < good * .15, `${above ? 'above' : 'below'}: ${good} out, ${bad} in`); }
});
