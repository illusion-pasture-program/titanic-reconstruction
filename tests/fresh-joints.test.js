// Girders and what holds them to the beams: board #2500. Seen on RMG 20506, H1550, RMG 20508.
import test from 'node:test';
import assert from 'node:assert/strict';
import {items, solid, volume} from '../fresh/ship/structure/list.mjs';

const L = items(), of = w => L.filter(m => m.what === w), girders = of('girder'), by = new Map(L.map(m => [m.id, m]));
const lo = (m, k) => Math.min(...m.section.map(r => r[k])), hi = (m, k) => Math.max(...m.section.map(r => r[k + 2]));
const at = (P, x) => { let i = P.findIndex(p => p[0] >= x - 1e-6); i = i < 0 ? P.length - 1 : Math.max(1, i); const [a, b] = [P[i - 1], P[i]]; return a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]); };

test('the broad part of every girder is at the top, in the body as in the section', () => {
  assert.ok(girders.length > 80);
  for (const g of girders) { const {pos} = solid(g), P = pos.filter(p => Math.abs(p[0] - g.path[0][0]) < .06), wide = z => { const Y = P.filter(p => Math.abs(p[2] - z) < .004).map(p => p[1]); return Math.max(...Y) - Math.min(...Y); }, Z = P.map(p => p[2]); assert.ok(wide(Math.max(...Z)) > 5 * wide(Math.min(...Z)), g.id); }
});

test('its table lies against the beams and every post head reaches its web', () => {
  let beams = 0, posts = 0;
  for (const g of girders) for (const t of g.to) {
    const m = by.get(t.id);
    if (m.what === 'beam') { beams++; const gap = m.path[0][2] + lo(m, 1) - at(g.path, m.x) - hi(g, 1); assert.ok(Math.abs(gap) < .005 || m.path.length > 2, `${g.id} ${m.id} ${gap.toFixed(3)}`); }
    if (m.what === 'pillar' && t.how === 'head') { posts++; const h = m.path.reduce((p, q) => q[2] > p[2] ? q : p); assert.ok(Math.abs(h[2] - at(g.path, m.x) - lo(g, 1)) < .005 && Math.abs(h[1] - g.path[0][1]) < .02, `${m.id} under ${g.id}`); }
  }
  assert.ok(beams > 2000 && posts > 600, `${beams} ${posts}`);
});

test('a lug to each crossing, a plate to each bay, fast to beam and girder', () => {
  const lugs = of('lug'), plates = of('plate over girder'); assert.ok(lugs.length > 2000 && plates.length > 1800, `${lugs.length} ${plates.length}`);
  assert.equal(new Set(L.map(m => m.id)).size, L.length, 'two pieces with one name');
  for (const m of [...lugs, ...plates]) { assert.deepEqual(m.to.map(t => by.get(t.id).what).sort(), ['beam', 'girder'], m.id); assert.ok(volume(solid(m)) > 0, m.id); }
  // The plate goes through neither lug nor beam, and leaves the fore part of the bay open.
  const box = m => solid(m).pos.reduce(([a, b], p) => [a.map((v, k) => Math.min(v, p[k])), b.map((v, k) => Math.max(v, p[k]))], [[9e9, 9e9, 9e9], [-9e9, -9e9, -9e9]]);
  for (const p of plates.filter((_, i) => i % 9 === 0)) { const b = by.get(p.to.find(t => t.id.startsWith('beam/')).id), z = b.path[0][2], x1 = box(p)[1][0]; assert.ok(x1 - p.x < .56 * 1.05 && x1 > p.x + .3, p.id); for (const [u, v] of p.ring) for (const [a, c, d, e] of b.section) assert.ok(!(u - b.x > a + 1e-6 && u - b.x < d - 1e-6 && v - z > c + 1e-6 && v - z < e - 1e-6), `${p.id} cuts ${b.id}`); }
});
