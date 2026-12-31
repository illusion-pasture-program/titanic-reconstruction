// What the owner's notes 2, 5, 17, 22, 31 and 33 found again on the second look at the three
// photographs beside the ship, one test for each cause.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../fresh/ship/front.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {deckZ} from '../fresh/ship/plan.mjs';
import {foreEnd, half} from '../fresh/ship/sheets.mjs';
import {readings} from '../fresh/ship/readings.mjs';
import * as top from '../fresh/ship/topside.mjs';
import * as H from '../fresh/ship/houses.mjs';
import {TRUNKS} from '../fresh/ship/house-plan.mjs';
import {STEM_PIPE, GUY, anchors, cranes} from '../fresh/ship/cargo.mjs';
import {TIE} from '../fresh/ship/props/crane-anchor.mjs';
import {LAP_A, lapA, SWEEPS, WOUND_DOWN} from '../fresh/ship/side.mjs';
import {promenadeWindow} from '../fresh/ship/fittings.mjs';
import {materialIndex} from '../fresh/ship/materials.mjs';
import {head} from '../fresh/ship/hull.mjs';
import {WELLS} from '../fresh/ship/air.mjs';
import {plateWindow, survey} from '../fresh/ship/cabins.mjs';
import {seaForms} from '../fresh/ship/props/_side-light-sea.mjs';
import {MATERIALS} from '../fresh/ship/palette/ship.mjs';
import {rails} from '../fresh/ship/trades/quarters-curtains.mjs';

const s = new Ship(); s.props = await loadProps(); s.step = .6;
for (const id of ['front', 'front/boat-deck', 'front/quarters-roof', 'front/forecastle', 'hull', 'hull/inside', 'hull/black', 'deck/boat', 'deck/A', 'deck/B', 'upper/roofs', 'upper/ladders', 'upper/platforms']) s.part({id, parent: id === 'front' ? 'ship' : 'ship', material: 'white', evidence: 'test', status: 'inferred'}, () => {});
top.frontRoof(s); top.frontRail(s); top.roofGear(s); H.houses(s); anchors(s);
s.part({id: 'lap', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => lapA(g, ...LAP_A.x, () => 14.326, x => deckZ('A', x)));
const tris = id => { const p = s.byId.get(id), out = []; for (let i = p.from; i < p.to; i += 3) out.push([0, 1, 2].map(k => s.pos.slice(s.idx[i + k] * 3, s.idx[i + k] * 3 + 3))); return out; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0);
// How far along a ray the first face of a part lies, or Infinity.
const ray = (T, o, d) => Math.min(Infinity, ...T.map(([a, b, c]) => { const e = sub(b, a), f = sub(c, a), p = cross(d, f), k = dot(e, p); if (Math.abs(k) < 1e-9) return Infinity; const t = sub(o, a), u = dot(t, p) / k, q = cross(t, e), v = dot(d, q) / k, l = dot(f, q) / k; return u >= 0 && v >= 0 && u + v <= 1 && l > 0 ? l : Infinity; }));

test('the light over the forward staircase has one long low row, not a line of small ones', () => {
  const T = tris('upper/grand-dome-light'), glass = T.filter(t => t.every(p => Math.abs(p[1] + 3.15) < .004)), z0 = Math.min(...T.flat().map(p => p[2])) + .08;
  // Along the slot the plate is open but for narrow bars, .5 to .7 over the roof; under the eave it is shut.
  const s0 = 158.86, s1 = 164.42; let shut = 0; const cells = 5, w = (s1 - s0) / cells;
  for (let i = 1; i < cells; i++) { const bar = glass.filter(t => t.every(p => Math.abs(p[0] - (s0 + i * w)) < .05)); shut += bar.length ? 1 : 0; }
  assert.equal(shut, cells - 1, 'bars between the panes');
  assert.ok(Math.max(...T.flat().map(p => p[2])) - z0 > 1.7, 'as high as in st0386');
});

test('the mouths of hood and air trunks are dark: no white post or blade before them (31)', () => {
  const T = tris('front/hood'), xs = T.flat().map(p => p[0]), fore = Math.max(...xs), z0 = Math.min(...T.flat().map(p => p[2])), mats = s.byId.get('front/hood');
  assert.ok(mats);
  // Between the wires one looks .1 deep into it anywhere across the mouth.
  let deep = 0, all = 0; for (let i = 1; i < 40; i++) for (const v of [1.5, 1.62, 1.75]) { all++; if (ray(T, [fore + 1, -4.6 + i * .05, z0 + v], [-1, 0, 0]) > 1.08) deep++; }
  assert.ok(deep / all > .7, `${(deep / all).toFixed(2)} of the mouth is open`);
  const E = tris('houses/entrance-trunks'), M = TRUNKS.mouth, f = top.surface(TRUNKS.a + .3, 2);
  for (const k of [-1, 1]) for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) {
    const d = ray(E, [TRUNKS.a - 1, k * (M.lo + (M.hi - M.lo) * i / 12), f + M.foot + (M.head - M.foot) * j / 12], [1, 0, 0]); assert.ok(d > 1.12, `something stands in the mouth at ${i}, ${j}`);
  }
});

test('the gangway is level, and its lower bar straight (22)', () => {
  const G = H.GANGWAY, T = tris('houses/gangway').flat(), topAt = x => Math.max(...T.filter(p => Math.abs(p[0] - x) < .4).map(p => p[2])), L = [102.5, 104, 105.5, 107, 109].map(topAt);
  assert.ok(Math.max(...L) - Math.min(...L) < .012 /* a plank stands .008 under the bar beside it */, `tops ${L.map(v => v.toFixed(3))}`);
  assert.ok(G.a < G.knee && G.knee < G.b && G.lift < G.drop);
});

test('the breastwork by boat 3 breaks at its shoulder and leans aft to its foot (5)', () => {
  const {a, lean, sweep, drop, h, y} = top.FORE_BREAST, P = tris('front/boat-rail').flat().filter(p => p[1] < 0 && Math.abs(p[1] + y) < .0125), z = deckZ('boat', a);
  const aftAt = v => Math.min(...P.filter(p => Math.abs(p[2] - z - v) < .05).map(p => p[0]));
  assert.ok(Math.abs(aftAt(h - drop) - (a + lean)) < .06, `head at ${aftAt(h - drop)}`); assert.ok(aftAt(.1) < a + .04, 'the foot goes out aft');
  assert.ok(sweep > .8 && sweep < 1.3); const cab = readings.boat.rooms.find(r => r.id === 'starboard-cab'); assert.ok(cab.a > a);
});

test('the lips of the stem pipe swell out of the stem and die into the plating (2)', () => {
  // As Stuart sees it, 40 degrees off the bow: how far the outline stands before the stem bar at each height.
  const T = tris('upper/stem-hawse'), {z, up, down} = STEM_PIPE, way = [.65, .76, 0], P = T.flat(), out = v => Math.max(...P.filter(p => Math.abs(p[2] - z - v) < .035).map(p => dot(sub(p, [foreEnd(p[2]), 0, 0]), way)));
  const most = out(0); assert.ok(most > .15 && most < .25, `stands out ${most.toFixed(3)}`);
  // It begins at a point and grows evenly: at half the way up it has more than half, near the point next to nothing.
  assert.ok(out(up - .02) < .06 && out(-down + .02) < .06, 'no point'); assert.ok(out(up / 2) > .4 * most && out(up / 2) < .85 * most, `a round head: ${out(up / 2).toFixed(3)} of ${most.toFixed(3)}`);
  // Where the lip has run aft into the plating it lies along the plate: no rim that would draw a disc on the side.
  const N = T.map(t => { const n = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(...n); return [n.map(c => c / (l || 1)), t, l]; }).filter(([, t, l]) => l > 1e-5 && t.every(p => Math.abs(p[2] - z) < .3)), aft = Math.min(...N.flatMap(([, t]) => t.map(p => p[0])));
  for (const [n, t] of N) if (Math.min(...t.map(p => p[0])) < aft + .06) { const p = t[0], m = (half(p[0] - .05, p[2]) - half(p[0] + .05, p[2])) / .1, k = Math.sign(p[1]), l = Math.hypot(1, m), c = Math.abs(n[0] * m / l + n[1] * k / l); assert.ok(c > Math.cos(15 * Math.PI / 180), `an edge of ${(Math.acos(c) * 180 / Math.PI).toFixed(0)} degrees at ${p.map(v => v.toFixed(2))}`); }
});

test('what holds the anchor crane is thick enough to be seen from another ship (17)', () => {
  assert.ok(TIE * 2 >= .06, 'the tie'); assert.ok(GUY.apart * 2 + GUY.rope * 2 >= .15, 'the guys under their blocks');
});

test('the plating rounds into the wells as short as in the photographs (#3788)', () => {
  // How far from the end of the well its edge has come down to the level bulwark, but for a hand.
  const [[a, b], [c, d]] = WELLS, level = (x, k) => { const foot = head(x + k * 3); let r = 0; while (head(x + k * r) > foot + .1) r += .01; return r; };
  for (const [name, x, k, lo, hi] of [['poop', a, 1, .4, .8], ['bridge', b, -1, .4, .75], ['fore well, after end', c, 1, .7, 1], ['forecastle', d, -1, .3, .8]] /* with one radius of 1.5 to 1.6 for all, three of the four were longer */) { const r = level(x, k); assert.ok(r > lo && r < hi, `${name}: ${r.toFixed(2)}`); }
});

test('the restaurant’s windows are glazed in the plate, and no window of B in the side is an empty hole (34)', () => {
  const {holes} = survey('B'), side = holes.filter(h => h.o.type === 'window' && Math.abs(h.p[1]) > 13.5 && Math.abs(h.p[1] - h.q[1]) < .02), mine = side.filter(h => plateWindow('B', h));
  assert.equal(mine.length, 10); assert.ok(mine.every(h => h.p[1] > 0 && h.p[0] > 62 && h.q[0] < 76));
  assert.ok(side.length > 60 && side.every(h => plateWindow('B', h) || h.sides.every(t => t.id !== 'b-restaurant')));
});

test('a pane in the white plating mirrors white paint, one in the black plating black (34)', () => {
  const mats = paint => { const out = new Set(), g = {mat: m => out.add(m), vertex: () => 0, tri() {}, loft() {}, box() {}}; for (const L of [{pattern: 'window', w: .4, h: .7}, {pattern: 'pivot', d: .4}]) for (const f of ['plain', 'far']) seaForms(L, paint)[f](g); return out; };
  assert.ok(mats('white').has('portWhite') && !mats('white').has('portOutside')); assert.ok(mats('black').has('portOutside') && !mats('black').has('portWhite'));
  assert.ok(MATERIALS.portWhite.glow > .6 && !MATERIALS.portOutside.glow);
});

test('the windows of the glazed promenade stand wound down to starboard, their frames flush with the plate (4)', () => {
  assert.deepEqual(WOUND_DOWN, {starboard: true, port: false});
  for (const down of [true, false]) {
    const t = new Ship(); t.part({id: 'w', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => promenadeWindow(g, .826, .998, down));
    const mats = new Set(t.vmat), y = t.pos.filter((_, i) => i % 3 === 1); assert.equal(mats.has(materialIndex('glass')), !down);
    assert.ok(Math.min(...y) >= 0 && Math.min(...y) < .006 && Math.max(...y) < .05, 'within the thickness of the plate, flush outside');
  }
});

test('curtains hang in the staterooms at the fore end of A and not in the linen stores between them (4)', () => {
  const R = rails({placed: [], kinds: {byId: new Map()}}).filter(r => r.on === 'front'), at = (y, x = 199.26) => R.some(r => Math.abs(r.at[0] - x) < .1 && Math.abs(r.at[1] - y) < .1);
  for (const k of [-1, 1]) { for (const y of [7.5, 5.83, 2.54, 1.04]) assert.ok(at(k * y), `none at ${k * y}`); assert.ok(!at(k * 3.65), 'one in the store'); }
  for (const r of R) assert.ok(r.with.each * 2 < r.with.wide - .1, 'they meet');
  // Beside the washstand of A-3, which reaches .05 into the full rail, the rail is shorter and the curtains stay.
  const stand = {kind: 'prop/washstand-first', p: [199.26, -6.67, 26.21], turn: Math.PI}, box = {lo: [0, -.42, 0], hi: [.55, .42, 1.90]};
  const Q = rails({placed: [stand], kinds: {byId: new Map([['kind/prop/washstand-first', box]])}}).filter(r => r.on === 'front' && Math.abs(r.at[0] - 199.26) < .1), of = y => Q.find(r => Math.abs(r.at[1] - y) < .1);
  for (const y of [-7.5, -5.83]) { assert.ok(of(y), `none at ${y} beside the washstand`); assert.ok(Math.abs(y + 6.67) - of(y).with.wide / 2 > .42, 'into the washstand'); }
});

test('the trestle of crane 4 has three legs that lean to a head nearer the crane than the plan\'s two marks', () => {
  for (const c of cranes.filter(c => c.n === 4)) {
    const along = c.feet.map(([x, y]) => (x - c.x) * Math.cos(c.turn) + (y - c.y) * Math.sin(c.turn)); assert.equal(c.feet.length, 3);
    assert.ok(along[0] > c.support + .8 && along[1] > c.support + .8 && along[2] < c.support - 1 && c.meets < -.5,`${c.s}: ${along.map(v => v.toFixed(2))} about ${c.support}`);
  }
});

test('the hood of a big fan is a dark band under a thin lid, near and far (S28)', () => {
  for (const n of ['hood', 'hood.far']) {
    const k = s.kinds.byId.get('kind/topside/' + n); assert.ok(k, n + ' is not drawn'); assert.ok(k.hi[2] > 2.6 && k.hi[2] < 2.7, `${n}: lid up to ${k.hi[2]}`);
    const mats = new Set(); for (let i = k.from; i < k.to; i++) mats.add(s.kinds.vmat[s.kinds.idx[i]]); assert.ok(mats.has(materialIndex('store/void')), n + ': no dark band');
  }
});

test('the lap under the windows of A runs from sweep to sweep outside the plate, clear of the panes', () => {
  assert.deepEqual(LAP_A.x, [SWEEPS.aAft.whole, SWEEPS.aFore.whole]);
  for (const p of tris('lap').flat()) assert.ok(-p[1] > 14.326 && -p[1] < 14.335 && Math.abs(p[2] - deckZ('A', p[0]) - LAP_A.over) <= LAP_A.wide / 2 + .01);
  assert.ok(Math.min(...readings.weather.windows.map(w => w.sill)) > LAP_A.over + LAP_A.wide / 2, 'it runs under the sills');
});
