// Girders at the steps of the deck and at the watertight bulkheads; the line over the bath.
// Boards #2521, #2540, #2541: H1550 (Olympic) and st0279 (Titanic) show the end at bulkhead E.
import test from 'node:test';
import assert from 'node:assert/strict';
import {items} from '../fresh/ship/structure/list.mjs';
import {plan, deckZ, DROP, UNDER} from '../fresh/ship/plan.mjs';

const L = items(), of = w => L.filter(m => m.what === w), G = of('girder'), below = {A: 'B', B: 'C', C: 'D', D: 'E', E: 'F', F: 'G'};
const hi = (m, k) => Math.max(...m.section.map(r => r[k + 2])), lo = (m, k) => Math.min(...m.section.map(r => r[k]));
const zAt = (P, x) => { const i = Math.max(1, P.findIndex(p => p[0] >= x - 1e-6)), [a, b] = [P[i - 1], P[i]]; return a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]); };

test('no girder goes through a watertight bulkhead or across a step of its deck', () => {
  let ends = 0;
  for (const g of G) {
    const a = g.path[0][0], b = g.path.at(-1)[0], y = g.path[0][1];
    for (const w of plan.bulkheads) if (w.d === below[g.deck] && Math.abs(w.a[0] - w.b[0]) < .01 && (w.a[1] - y) * (w.b[1] - y) <= 0) { const x = w.a[0]; assert.ok(!(x > a + .001 && x < b - .001), `${g.id} through ${w.id} at ${x}`); if (Math.abs(x - a) < .04 || Math.abs(x - b) < .04) ends++; }
    if (DROP[g.deck]) for (const x of [DROP[g.deck].a, DROP[g.deck].b]) assert.ok(!(x > a && x < b), `${g.id} over the step at ${x}`);
  }
  assert.ok(ends > 40, `${ends} ends on bulkheads`);
});

test('along its whole length the table keeps to the beams of its own deck', () => {
  for (const g of G) for (const m of of('beam')) if (m.deck === g.deck && m.x > g.path[0][0] && m.x < g.path.at(-1)[0] && m.path.length === 2 && m.path[0][1] < g.path[0][1] && m.path[1][1] > g.path[0][1]) assert.ok(Math.abs(m.path[0][2] + lo(m, 1) - zAt(g.path, m.x) - hi(g, 1)) < .005, `${g.id} ${m.id}`);
});

test('over the bath: line, height and depth as in the photographs', () => {
  const g = G.find(m => m.deck === 'E' && m.path[0][1] < -8 && m.path[0][0] < 175.5 && m.path.at(-1)[0] > 175.6), z = zAt(g.path, 175.565), F = deckZ('F', 175.565);
  assert.ok(Math.abs(g.path[0][1] + 8.355) < .03); assert.ok(Math.abs(z + hi(g, 1) - F - 2.710) < .03, `table ${(z + hi(g, 1) - F).toFixed(3)}`); assert.ok(Math.abs(z + lo(g, 1) - F - 2.599) < .03, `web ${(z + lo(g, 1) - F).toFixed(3)}`); assert.equal(UNDER, .10);
  const X = of('pillar').filter(m => m.deck === 'F' || /pillar\/F\//.test(m.id)).filter(m => Math.abs(m.path[0][1] + 8.355) < .02 && m.x > 173).map(m => m.x); assert.equal(X.length, 5); assert.ok(Math.max(...X) < 181.1);
  const k = L.find(m => m.what === 'girder bracket' && m.id.includes(g.id.slice(7))); assert.ok(k, 'bracket on bulkhead E');
});

// RMG 20508, Olympic, with a camera solved from the frame spacing. Board #2563.
test('over the third-class entrance on C: one light girder on the middle line, two posts, beams of 10 in', () => {
  const M = G.filter(m => m.deck === 'B' && Math.abs(m.path[0][1]) < 6 && m.path[0][0] < 23 && m.path.at(-1)[0] > 16.4); assert.equal(M.length, 1); assert.equal(M[0].path[0][1], 0); assert.ok(hi(M[0], 1) - lo(M[0], 1) < .08);
  assert.deepEqual(of('pillar').filter(m => m.path[0][1] === 0 && /pillar\/C\//.test(m.id)).map(m => m.x.toFixed(2)).sort(), ['18.59', '20.88']);
  const D = of('beam').filter(m => m.deck === 'B' && m.x > 16.5 && m.x < 22); assert.ok(D.length > 5); for (const m of D) assert.ok(Math.abs(hi(m, 1) - lo(m, 1) - .254) < .002, m.id);
});
