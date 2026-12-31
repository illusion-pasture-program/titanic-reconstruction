// No bare cable of the cabins in a finished hall or passage: there they lie in the painted casing of
// ship/cable-casing.mjs. On 25 December a feeder hung as two black lines across the first-class staircase hall on C,
// 6 m long under the beams, before the enquiry office; another went through the cylinders of the port engine.
// Another folder of lists: FRESH_RUNS=<folder> node --test tests/fresh-cable-casing.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {entries, listOf} from '../fresh/ship/networks.mjs';
import {work} from '../fresh/ship/systems.mjs';
import {casings, deckOf, drawCasing, split} from '../fresh/ship/cable-casing.mjs';
import {finishedAt} from '../fresh/ship/finished.mjs';
import {freeOf} from '../fresh/ship/trades/cabin-wires.mjs';
import {closedAt, inClosed} from '../fresh/crew/tools/casings-closed.mjs';

const {bare, cased} = split(freeOf(listOf('electrical-cabins'))), boxes = casings(cased), f = p => p.map(v => v.toFixed(2)).join(' ');
const points = (line, step = .1) => line.flatMap((b, i) => { if (!i) return [b]; const a = line[i - 1], n = Math.max(1, Math.ceil(Math.hypot(...b.map((v, k) => v - a[k])) / step)); return Array.from({length: n}, (_, k) => a.map((v, j) => v + (b[j] - v) * (k + 1) / n)); });
const metres = l => l.reduce((s, e) => s + e.line.reduce((t, p, i) => i ? t + Math.hypot(...p.map((v, k) => v - e.line[i - 1][k])) : 0, 0), 0), fine = p => { const d = deckOf(p); return !!d && finishedAt(d, p[0], p[1]); };

test('the finish of a place is known: halls and panelled passages, not the working ones', () => {
  for (const [d, x, y, is] of [['C', 159, -7.4, true], ['B', 160, 3.7, true], ['D', 160, -4.7, true], ['C', 120, -7.2, true], ['E', 180, 4.5, false], ['F', 40, 0, false], ['G', 50, 5, false]]) assert.equal(finishedAt(d, x, y), is, `${d} ${x} ${y}`);
});

test('no bare cable of the cabins in a finished place', () => {
  const bad = []; for (const e of bare) { const n = points(e.line, .02).filter(fine).length; if (n > 5) bad.push(`${e.id} ${(n / 50).toFixed(2)} m from ${f(e.line[0])}`); }
  assert.deepEqual(bad, []);
});

test('a working or plain passage keeps its open cables', () => {
  assert.ok(metres(bare) > 300, `${metres(bare).toFixed(0)} m are left bare`);
  const wrong = cased.filter(e => { const P = points(e.line); return P.length > 8 && P.filter(fine).length < P.length / 2; }).map(e => e.id); assert.deepEqual(wrong, []);
});

test('each cable lies inside its casing, and the casing reaches what carries it', () => {
  const inside = (b, p) => { const v = p.map((q, k) => q - b.o[k]), q = [b.X, b.Y, b.Z].map(e => e.reduce((s, c, k) => s + c * v[k], 0)); return q.every((c, k) => c > b.a[k] - .002 && c < b.b[k] + .002); }, by = new Map(); for (const b of boxes) for (const id of b.ids) (by.get(id) ?? by.set(id, []).get(id)).push(b);
  const out = []; for (const e of cased) for (const p of points(e.line)) if (!by.get(e.id)?.some(b => inside(b, p))) out.push(`${e.id} at ${f(p)}`); assert.deepEqual(out.slice(0, 10), []);
  assert.ok(boxes.every(b => b.b.every((v, k) => v > b.a[k] && Number.isFinite(v))));
});

test('it can be drawn, in the paint of the ceiling or in the wood of a wall', () => {
  const s = new Ship(); s.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => { drawCasing(g, boxes.find(b => b.clips.length)); drawCasing(g, boxes[0], {material: 'store/mahogany', clip: 0}); });
  const p = s.parts.find(p => p.id === 'x'); assert.ok(p.to > p.from);
});

test('no cable of the cabins or lifts goes through a casing, hatch or shaft that it does not serve', () => {
  assert.equal(closedAt([90, 5.16, 13.2])?.id, 'engine casing, F', 'the place where the feeder lay is closed'); assert.equal(closedAt([90, 7.4, 15.8]), null, 'the passage beside it is not');
  const bad = []; for (const e of entries()) if (e.path && ['cabins', 'lifts'].includes(e.laid)) for (const c of inClosed(work(e), e.laid === 'lifts' ? ['lift', 'stairs'] : [])) if (c.long > .06) bad.push(`${e.id}: ${c.long.toFixed(1)} m in ${c.id}`);
  assert.deepEqual(bad, []);
});
