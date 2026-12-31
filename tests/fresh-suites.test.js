// The photographed rooms of B deck: one height, one deck, doors shared by two rooms, and
// nothing that claims to be more than a stand-in. Numbers from out/suites-b/joint.txt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';
import {beamsIn} from '../fresh/ship/rooms/steel-rooms.mjs';
import {caseIn} from '../fresh/ship/overhead.mjs';
import {FLAT} from '../fresh/ship/trades/suite-rooms.mjs';
import {B51} from '../fresh/ship/rooms/parlour-b51.mjs';

const s = new Ship(); await assemble(s, {only: ['hull', 'cabins', 'first', 'restaurant', 'port-linings']});
const part = id => { const p = s.byId.get(id); assert.ok(p, id + ' is not drawn'); return p; };
// Every triangle of a part, as three points.
function* faces(p) { for (let t = p.from; t < p.to; t += 3) yield [0, 1, 2].map(k => { const i = s.idx[t + k] * 3; return [s.pos[i], s.pos[i + 1], s.pos[i + 2]]; }); }
// Heights over the floor at which a plumb line at x, y goes through a part.
function plumb(id, x, y, floor) {
  const out = [];
  for (const [a, b, c] of faces(part(id))) { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) continue; const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (u >= 0 && v >= 0 && u + v <= 1) out.push(a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]) - floor(x)); }
  return out.sort((p, q) => p - q);
}

test('the rooms lie under one deck and have one height, but for the plaster between the beams of B-59 and the cove of B-60', () => {
  assert.equal(FLAT, B51.flat);
  for (const [n, up] of [[57, 2.53], [63, 2.53], [64, 2.53]]) { const r = roomOf('cabin-b-' + n), at = plumb(`first/b${n}-ceiling`, r.mid[0] - .31, r.mid[1] + .17, r.floor); assert.ok(at.some(h => Math.abs(h - up) < .012), `B-${n}: ${at.map(h => h.toFixed(3))}`); }
  // B-51 to B-56: half-way between two beams the plaster, at a beam its case.
  for (let n = 51; n < 57; n++) { const id = 'cabin-b-' + n, r = roomOf(id), X = beamsIn(r.box[0], r.box[2], .3), y = r.mid[1] + .4, p = plumb(`restaurant/${id}-ceiling`, (X[0] + X[1]) / 2 + .2, y, r.floor), q = plumb(`restaurant/${id}-ceiling`, X[1], y, r.floor); assert.ok(p.some(h => Math.abs(h - 2.53) < .004), `${id} plaster ${p}`); assert.ok(Math.abs(Math.min(...q) - 2.53 + caseIn(id, 2.53)) < .004, `${id} beam ${q}`); }
});

test('no ceiling of these rooms lets a beam of the deck through', () => {
  for (let n = 51; n < 57; n++) assert.ok(2.53 - caseIn('cabin-b-' + n, 2.53) > 2.40 && caseIn('cabin-b-' + n, 2.53) > .06);
  const r = roomOf('cabin-b-51'); assert.ok(beamsIn(r.box[0], r.box[2], .3).some(x => Math.abs(x - 154.55) < .03), 'the beam that st0283 shows over the window is no beam of the ship');
});

test('a door seen from two rooms is one opening for both', () => {
  const doors = n => roomOf('cabin-b-' + n).walls.flatMap(w => w.openings.filter(o => o.type === 'door').map(o => { const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], P = t => [w.p[0] + e[0] * t, w.p[1] + e[1] * t]; return {x: w.p[0], along: Math.abs(e[0]), y: [P(o.a)[1], P(o.b)[1]].sort((a, b) => a - b)}; }).filter(o => o.along < .1));
  for (const [a, b] of [[57, 59], [59, 63], [60, 64]]) {
    const A = doors(a), B = doors(b), both = A.flatMap(p => B.filter(q => Math.abs(p.x - q.x) < .15 && Math.abs(p.y[0] - q.y[0]) < .004 && Math.abs(p.y[1] - q.y[1]) < .004)); assert.equal(both.length, 1, `B-${a} and B-${b}: ${JSON.stringify([A, B])}`);
  }
});

test('B-51: what the print shows stands at the height it shows, by the scale of the steel', () => {
  const id = 'restaurant/cabin-b-51-', r = roomOf('cabin-b-51'), top = (n, x0, x1) => { let h = -9; for (const f of faces(part(id + n))) for (const p of f) if (p[0] > x0 && p[0] < x1) h = Math.max(h, p[2] - r.floor(p[0])); return h; };
  assert.ok(Math.abs(B51.shelf - 1.281) < .002 && Math.abs(B51.cap - .675) < .002); assert.ok(top('chimneypiece', 155.0, 155.6) > 2.0);
  let near = 0; for (const f of faces(part(id + 'chimneypiece'))) for (const p of f) if (Math.abs(p[2] - r.floor(p[0]) - B51.shelf) < .002) near++; assert.ok(near > 8, 'no shelf at its height');
});

test('stand-ins say that they are, and nobody calls B-51 H1732 again', () => {
  for (const n of [57, 59, 60, 63, 64]) assert.match(part(`first/b${n}-furniture`).note, /^Stand-ins/);
  for (const p of s.parts) assert.doesNotMatch(`${p.evidence}`, /H1732[^;]*(st0283|B-51)/, p.id);
  for (const f of ['parlour-b51', 'restaurant-suites', 'restaurant-things', 'restaurant']) assert.doesNotMatch(readFileSync(new URL(`../fresh/ship/rooms/${f}.mjs`, import.meta.url), 'utf8'), /H1732 \(st0283\)/, f);
});

test('no photographed room costs more than 60,000 triangles for its shell and stand-ins (board #2755)', () => {
  const cost = {}; for (const p of s.parts) { const m = /^(?:first\/b(57|59|60|63|64)|restaurant\/cabin-b-(51))(?:-|$)/.exec(p.id); if (m) cost[m[1] ?? m[2]] = (cost[m[1] ?? m[2]] ?? 0) + (p.to - p.from) / 3; }
  console.log('triangles', JSON.stringify(cost)); assert.equal(Object.keys(cost).length, 6); for (const [n, c] of Object.entries(cost)) assert.ok(c > 500 && c <= 60000, `B-${n}: ${c}`);
});
