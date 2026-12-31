// The coving of the first-class passages is hollow. Beside a door, or where no neighbour went on, its end stood open, and
// the straps over its seams were so dark that they were taken for such gaps (26 December, passages of A and D).
import test from 'node:test';
import assert from 'node:assert/strict';
import {drawFrieze, UNDER_LINING} from '../fresh/ship/frieze.mjs';

// What drawFrieze asks of the drawing board, and nothing else. The wall runs along x, the passage lies at -y, as P of trim() in cabins.mjs has it.
const P = (u, out, up) => [u, -out, up];
function draw(l, turn, holes, k) {
  const V = [], T = [], M = new Set(), g = {material: 'white', mat(m) { g.material = m; }, vertex(p, n) { V.push({p, n}); return V.length - 1; }, tri(...t) { M.add(g.material); if (g.material === 'white') T.push(t.map(i => V[i])); }};
  drawFrieze(g, P, l, 2.3, k === 1 ? .09 : .002, turn, holes, k); return {T, M, top: 2.3 + (k === 1 ? .09 : .002)};
}
const CASES = {'a plain length': [4, [false, false], []], 'round two outer corners': [3, [true, true], []], 'one corner': [1.2, [true, false], []], 'a short one': [.3, [false, false], []], 'cut by a tall door': [6, [false, true], [{a: 2, b: 2.9, lo: 0, hi: 2.28}]]};
for (const [name, [l, turn, holes]] of Object.entries(CASES)) for (const k of [1, UNDER_LINING]) test(`the coving is closed at its ends: ${name}${k < 1 ? ', under the lining' : ''}`, () => {
  const {T, top} = draw(l, turn, holes, k), E = new Map(), id = p => p.map(v => Math.round(v * 1e5)).join(',');
  for (const t of T) for (let i = 0; i < 3; i++) { const e = [t[i].p, t[(i + 1) % 3].p], q = e.map(id).sort().join('|'); if (q.split('|')[0] !== q.split('|')[1]) E.set(q, {n: (E.get(q)?.n ?? 0) + 1, e}); }
  // Open it may be only against the wall, up to the thickness of its foot, and against the ceiling. The underside of the
  // foot is level: there cap and face lie edge to edge in one line, in pieces of other lengths.
  const low = Math.min(...T.flat().map(v => v.p[2])), open = [...E.values()].filter(({n, e}) => n % 2 && !(e.every(p => p[2] < low + 1e-6) && Math.abs(e[0][0] - e[1][0]) < .04) &&!e.every(p => -p[1] < .013) && !e.every(p => p[2] > top - 1e-4)).map(({e}) => e.map(id).join(' to '));
  assert.ok(T.length > 40); assert.deepEqual(open, []);
});
test('every face of it looks the way its light is reckoned', () => {
  const {T} = draw(...CASES['cut by a tall door'], 1); let bad = 0;
  for (const [a, b, c] of T) { const u = b.p.map((v, i) => v - a.p[i]), w = c.p.map((v, i) => v - a.p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...n) > 1e-9 && n.reduce((s, v, i) => s + v * (a.n[i] + b.n[i] + c.n[i]), 0) <= 0) bad++; }
  assert.equal(bad, 0);
});
test('the straps are bright brass', () => assert.deepEqual([...draw(5, [false, false], [], 1).M].sort(), ['store/brass-satin', 'white']));
