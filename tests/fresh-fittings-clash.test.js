// No fitting goes through another one, or through a lamp: what the owner found on 26 December (notes 56, 71, 78 to 81,
// 100), asked of every cabin. The sweep itself is fresh/crew/clash-fittings.mjs; the counts here are what is still left,
// so that none is added. The rooms are assembled here with the shapes of their fittings: about two minutes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import * as C from '../fresh/crew/clash-fittings.mjs';
import {hidden, under, FACE} from '../fresh/ship/frieze.mjs';
import {airy, sees} from '../fresh/ship/lamp-air.mjs';
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {FRONT, byFront} from '../fresh/ship/house-fronts.mjs';
import {hung} from '../fresh/ship/trades/quarters-curtains.mjs';

// Lamps that find no free place within two bays: a run has to move there, not the lamp. Hung blind, as before 26 December, 422 of
// 2,573 had a run in them, and 503 a run right under them.
const PINNED = 42, SHADED = 70;

const s = new Ship(); await assemble(s, {only: ['hull', 'cabins', 'furniture', 'first', 'lower', 'passage', 'lifebelts', 'deck-windows', 'quarters-curtains'], mesh: true});
const found = C.sweep(C.sceneOf(s)), kinds = f => [C.bare(f.a.kind), C.bare(f.b?.kind ?? 'panel')];
const of = (...re) => found.filter(f => { const k = kinds(f); return re.every(r => k.some(q => r.test(q))); });
const show = l => l.slice(0, 8).map(f => `${kinds(f).join(' <> ')} at ${f.a.p.map(v => v.toFixed(2)).join(',')}`).join('; ');

test('78: no pillow lies in the head of a bed', () => { const l = found.filter(f => f.check === 'pillow' || kinds(f).some(k => /bedding/.test(k)) && kinds(f).some(k => /bed-(scroll|lattice)/.test(k))); assert.equal(l.length, 0, show(l)); });
test('80: no strap of a lifebelt rack goes through a lamp or a luggage rack', () => { const l = of(/^lifebelts\/strap/, /lamp|bulb|^lower\/(rack|grab)/); assert.equal(l.length, 0, show(l)); });
test('56: no cable, pipe or duct comes through a ceiling lamp', () => { const lamps = s.placed.filter(p => p.kind === 'cabins/lamp'), l = lamps.filter(p => !airy(...p.p)); assert.ok(lamps.length > 1000); assert.ok(l.length <= PINNED, `${l.length} of ${lamps.length}: ${l.slice(0, 40).map(p => p.p.map(v => v.toFixed(2)).join(',')).join('; ')}`); });
test('56: a lamp moved clear of the runs does not hang above them, where it lights the deck and not the passage', () => { const l = s.placed.filter(p => p.kind === 'cabins/lamp' && !sees(...p.p)); assert.ok(l.length <= SHADED, `${l.length}: ${l.slice(0, 40).map(p => p.p.map(v => v.toFixed(2)).join(',')).join('; ')}`); });
test('79: hooks are screwed to flat wood, but where a room has none left', () => { const l = found.filter(f => f.check === 'edge' && /^prop\/hook/.test(C.bare(f.a.kind))); assert.ok(l.length <= 75, `${l.length}, of 447 before: ${show(l)}`); });
test('81: the officers’ curtains hang clear of their furniture', () => { /* those of the staterooms on A are another trade's: z under 28.6 at the rail's foot */ const l = of(/curtain-officers/).filter(f => Math.max(f.a.p[2], f.b?.p[2] ?? 0) > 28.9); const all = s.placed.filter(p => /curtain-officers/.test(p.kind) && p.p[2] > 29.5); assert.ok(all.length >= 25, `only ${all.length} hang`); assert.equal(l.length, 0, show(l)); });
test('79: nothing that hangs on the front of a house stands in its lining', () => { // hooks, bells, pockets: 35 mm deep, all of them
  const bad = []; let n = 0; for (const p of s.placed) {
    if (!/^prop\/(hook-|bell|pocket|notice|rack-)/.test(p.kind)) continue; const d = ['A', 'B', 'boat'].find(d => p.p[2] - deckZ(d, p.p[0]) > .3 && p.p[2] - deckZ(d, p.p[0]) < 2.4); if (!d) continue;
    for (const w of plan.houses[d].walls) { const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]); if (l < .2 || !byFront(d, w.p, w.q)) continue; const e = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l], v = [p.p[0] - w.p[0], p.p[1] - w.p[1]], t = v[0] * e[0] + v[1] * e[1], off = Math.abs(v[0] * e[1] - v[1] * e[0]); if (t < 0 || t > l || off > .12 || Math.abs(Math.cos(p.turn) * e[0] + Math.sin(p.turn) * e[1]) > .3) continue; n++; if (off < FRONT - .003) bad.push(`${C.bare(p.kind)} at ${p.p.map(v => v.toFixed(2))}: ${off.toFixed(3)}`); break; }
  }
  assert.ok(n > 100, `${n} looked at`); assert.deepEqual(bad.slice(0, 12), [], `${bad.length} of ${n}`);
});
test('81: the rail of a bed ends clear of the curtain of a window', () => {
  const ends = h => [-1, 1].map(k => [h.at[0] - Math.sin(h.turn) * k * h.with.wide / 2, h.at[1] + Math.cos(h.turn) * k * h.with.wide / 2]), W = hung.filter(h => h.on === 'window'), B = hung.filter(h => h.on === 'bed'); assert.ok(W.length > 15 && B.length > 5);
  for (const b of B) for (const w of W) if (b.id === w.id) for (let i = 0; i <= 40; i++) { const [p, q] = ends(b), x = p[0] + (q[0] - p[0]) * i / 40 - w.at[0], y = p[1] + (q[1] - p[1]) * i / 40 - w.at[1], out = x * Math.cos(w.turn) + y * Math.sin(w.turn), side = Math.abs(y * Math.cos(w.turn) - x * Math.sin(w.turn)); assert.ok(out > .15 || side > w.with.wide / 2 + .10, `${b.id}: ${out.toFixed(3)} before the window`); }
});
test('no curtain of any cabin hangs in a piece of furniture', () => { // three of the staterooms on A did: their wardrobes stood under a height below which nothing was looked at
  const all = s.placed.filter(p => /curtain/.test(p.kind)), l = of(/curtain/, /wardrobe|washstand|wash$|sofa|settee|desk|dressing|bed-|berth|table|chair|chest|ladder/); assert.ok(all.length > 400, `only ${all.length} hang`); assert.equal(l.length, 0, show(l));
});
test('a second-class curtain is not drawn into the washstand', () => { const l = of(/curtain-second/, /washstand/); assert.equal(l.length, 0, show(l)); });
test('the frieze covers the room it claims for the cables', () => {
  // At each distance from the wall the face lies lower than what `under` promises.
  for (let u = .035; u <= .205; u += .005) { const i = FACE.findIndex(([o], k) => k > 4 && o >= u), [a, b] = [FACE[i - 1], FACE[i]], low = a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); assert.ok(low > under(u) - 1e-6, `${u.toFixed(3)}: ${low.toFixed(3)} against ${under(u).toFixed(3)}`); }
  assert.equal(typeof hidden, 'function');
});
