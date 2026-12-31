// A-37 and its mirror A-36: crew/photos/a37.json, crew/briefs/cabins-first.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {forgetTakes, untaken} from '../fresh/ship/claims.mjs';
import {flatOf} from '../fresh/ship/overhead.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';
import {SIZES, divide, arris} from '../fresh/ship/trades/cabin-kit.mjs';
import {STEP} from '../fresh/ship/trades/cabin-a37.mjs';

let ship; const built = async () => { if (!ship) { forgetTakes(); ship = new Ship(); await assemble(ship, {only: ['hull', 'cabins', 'stairs', 'first']}); } return ship; };
const points = (s, id) => { const n = s.parts.findIndex(p => p.id === id), out = []; assert.ok(n >= 0, id); s.vpart.forEach((p, i) => { if (p === n) out.push([s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]]); }); return out; };

test('panels fill a wall with one stile between two, and none is too broad', () => {
  for (const l of [.5, 1.3, 2.5, 3.2, 6]) { const P = divide(0, l); assert.ok(P.length); P.forEach(([a, b], i) => { assert.ok(b - a <= SIZES.broad + 1e-9 && b > a, `${l}`); if (i) assert.ok(Math.abs(a - P[i - 1][1] - SIZES.stile) < 1e-9); }); }
  assert.deepEqual(divide(0, .2), []);
});

test('every face of the chamfered corner looks out of the wall', () => {
  const s = new Ship(); s.part({id: 'corner', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => arris(g, 2.6));
  for (let i = 0; i < s.idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => s.pos.slice(s.idx[i + k] * 3, s.idx[i + k] * 3 + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    assert.ok((u[1] * w[2] - u[2] * w[1]) + (u[2] * w[0] - u[0] * w[2]) > 0, `triangle ${i / 3}`);
  }
});

test('the takes meet surfaces, and each doorway has one leaf', async () => {
  const s = await built(); assert.deepEqual(untaken().filter(t => /cabin-a-3[67]/.test(t.what)), []);
  for (const k of [-1, 1]) for (const [x, y, n] of [[92.94, 6.76, 'inner'], [94.005, 7.327, 'bath'], [94.433, 6.193, 'corridor']]) {
    const near = s.leaves.filter(l => Math.hypot((l.a[0] + l.b[0]) / 2 - x, (l.a[1] + l.b[1]) / 2 - k * y) < .2 && Math.abs(l.a[2] - roomOf('cabin-a-37').floor(x)) < .3); if (n === 'corridor') { assert.ok(near.length === 2 && near.every(l => !l.hung), 'the hall draws one face of this leaf, the cabin the other, and neither chooses the hinge'); continue; } assert.equal(near.length, 1, `${n} door, side ${k}: ${near.map(l => s.parts[l.part]?.id ?? l.part)}`);
  }
});

test('walls end at the ceiling that the steel allows, and A-36 is the mirror of A-37', async () => {
  const s = await built(), r = roomOf('cabin-a-37');
  for (const n of ['after', 'walls', 'ceiling']) {
    const a = points(s, `first/a37-${n}`), b = points(s, `first/a36-${n}`); // Rounding may cut a moulding into one length more: so places are compared, not numbers.
    const key = (p, m) => `${p[0].toFixed(3)},${(p[1] * m).toFixed(3)},${p[2].toFixed(3)}`, A = new Set(a.map(p => key(p, 1))), B = new Set(b.map(p => key(p, -1))), odd = [...A].filter(k => !B.has(k)).length; assert.ok(odd < A.size * .03, `${n}: ${odd} of ${A.size} places have no mirror`);
    assert.ok(Math.max(...a.map(p => p[2] - r.floor(p[0]))) < flatOf('cabin-a-37') + .003, n);
  }
});

test('the wall stands forward outboard of the step', async () => {
  const a = points(await built(), 'first/a37-after'), high = a.filter(p => p[2] > 26.4);
  assert.ok(high.filter(p => p[1] < STEP.y - .05).every(p => p[0] > STEP.face - .001)); assert.ok(high.some(p => p[1] > STEP.y + .5 && Math.abs(p[0] - 89.733) < .002));
});
