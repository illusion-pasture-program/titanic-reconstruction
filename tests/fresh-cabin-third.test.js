// The cabins of third class and the rooms of the crew: what each has, that a person can live
// in it, and that nothing stands in anything else. The rule is
// fresh/ship/trades/cabin-third-rule.mjs. This asks the rule and needs no build; with a build
// (PACK=<pack>, else fresh-draft) it also counts what was drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAIN, chainRing, deckZ, inside, itemsIn, roomOf, rooms} from '../fresh/ship/plan.mjs';
import {THIRD_PANELS, fit} from '../fresh/ship/panels.mjs';
import {CABINS, MEN, SINGLE, TABLE_FROM, THIRD, answers, breadth, heldIn, men, pass, plan, question, reached, tabled} from '../fresh/ship/trades/cabin-third-rule.mjs';
import {permanentThird} from '../fresh/ship/trades/cabin-second-rule.mjs';
import {THIRD_ROOMS} from '../fresh/ship/trades/lower-third.mjs';
import {CREW_ROOMS} from '../fresh/ship/trades/lower-crew.mjs';
import {furnish} from '../fresh/ship/trades/cabin-third.mjs';
import {over} from '../fresh/ship/overhead.mjs';
import {meet, outline, room} from '../fresh/ship/trades/cabin-fit.mjs';
import {PACK, packed, standing} from '../fresh/crew/owed.mjs';

const count = (P, n) => P.set.filter(c => c.name === n).length, names = id => [...furnish(id).put, ...furnish(id).hung].map(p => p.name), third = THIRD.map(plan), crew = MEN.map(plan), all = [...third, ...crew];

test('every cabin of the third class and the 23 to port on E are furnished; the photographed ones stay', () => {
  const port = rooms.filter(permanentThird); assert.equal(port.length, 23);
  for (const r of port) assert.ok(THIRD.includes(r.id), r.id);
  for (const id of [...Object.keys(THIRD_ROOMS), ...Object.keys(CREW_ROOMS)]) assert.ok(!CABINS.includes(id), id);
  // 292 cabins, of which lower-third.mjs has the photographed one and those like it (room 27 joined them).
  assert.equal(THIRD.length + Object.keys(THIRD_ROOMS).length, 289 + 3); assert.equal(THIRD.length, 288); assert.equal(MEN.length, 45); assert.equal(SINGLE.length, 52); assert.equal(new Set(CABINS).size, CABINS.length);
});
test('the answers kept belong to the rule and the plan of today', () => {
  const old = CABINS.filter(id => answers()[id]?.of !== question(id));
  assert.equal(old.length, 0, `node fresh/crew/tools/cabins-third.mjs: ${old.slice(0, 8).join(' ')}`);
});
// The slanting side leaves 1.66 m of wall for a berth of 1.83 m.
const SHORT = new Set(['g-forward-CB-14']);
test('as many berths as the plates draw, and every basin', () => {
  for (const P of third) { const l = itemsIn(P.id), beds = l.filter(i => /^(cot|steerage|bunk|berth|bed)$/.test(i.kind)).length, wash = l.filter(i => i.kind === 'wash').length; assert.equal(count(P, 'berths'), beds - SHORT.has(P.id), P.id); assert.equal(count(P, 'basin'), wash, `${P.id}: basin`); }
  for (const P of crew) assert.equal(count(P, 'iron'), itemsIn(P.id).filter(i => /^(steerage|cot|bunk|singleRack)$/.test(i.kind)).length, P.id);
});
// The plan data mark the places of berths that no plate draws: those the rule may lay anew.
const guessed = id => { const l = (rooms.find(r => r.id === id).arrangement ?? []).filter(q => /^(cot|steerage|bunk|berth|bed)$/.test(q.kind)); return l.length > 0 && l.every(q => q.inferred); };
test('no berth is far from where the plate draws it', () => {
  for (const P of all) for (const i of itemsIn(P.id)) { if (guessed(P.id) && MEN.includes(P.id)) continue; if (!/^(cot|steerage|bunk)$/.test(i.kind) || SHORT.has(P.id)) continue; const d = Math.min(...P.set.filter(c => /berths|iron/.test(c.name)).map(c => Math.hypot(c.poly.reduce((s, p) => s + p[0], 0) / 4 - i.x, c.poly.reduce((s, p) => s + p[1], 0) / 4 - i.y))); assert.ok(d < 1.25, `${P.id}: ${d.toFixed(2)}`); }
});
test('a cabin has a glass, hooks and a shelf; the men have hooks, a glass, lockers, a seat', () => {
  for (const id of THIRD) for (const k of [/mirror-third/, /hook/, /bracket-shelf/, /berths-third/]) assert.ok(names(id).some(n => k.test(n)), `${id}: ${k}`);
  for (const id of MEN) for (const k of [/mirror-crew/, /hook/]) assert.ok(names(id).some(n => k.test(n)), `${id}: ${k}`);
  // Too full for one: known, and no more than these.
  const full = MEN.filter(id => !names(id).some(n => /form|chair|flap/.test(n))), bare = MEN.filter(id => !names(id).some(n => /lockers/.test(n))), table = MEN.filter(id => men(id) >= TABLE_FROM && !names(id).some(n => /table/.test(n)));
  assert.ok(full.length <= 2, `no seat: ${full.join(' ')}`); assert.ok(bare.length <= 6, `no locker: ${bare.join(' ')}`); assert.ok(table.length <= 10, `no table: ${table.join(' ')}`);
  for (const id of THIRD) assert.ok(!names(id).some(n => /crew|chair|sofa|wardrobe|curtain/.test(n)), `${id} has what third class had not`);
});
test('nothing stands in anything else, in a wall, or in the swing of the door', () => {
  for (const {id, R, set} of all) {
    for (const [i, a] of set.entries()) for (const b of set.slice(i + 1)) assert.ok(!((a.foot ?? 0) < b.top && (b.foot ?? 0) < a.top && meet(a.poly, b.poly, .013)), `${id}: ${a.name} in ${b.name}`);
    for (const c of set) for (const [x, y] of c.poly.map((p, i, l) => p.map((v, k) => v + (l[(i + 2) % 4][k] - v) * .01))) assert.ok(inside(R.ring, x, y), `${id}: ${c.name} in a wall`);
    for (const D of room(R).doors) for (const c of set) assert.ok(!meet(c.poly, D.sector), `${id}: the door strikes the ${c.name}`);
  }
});
test('a person walks in on a way of .60 m, and gets to every berth', () => {
  const tight = [], cut = [];
  for (const {id, walk, set} of third) { if (!walk.through) tight.push(id); if (!set.filter(c => c.name === 'berths').every(c => walk.cells((x, y) => { const q = c.poly; return Math.min(...q.map(([a, b], i) => { const [u, v] = q[(i + 1) % 4], l = (u - a) ** 2 + (v - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (u - a) + (y - b) * (v - b)) / l)); return Math.hypot(x - a - (u - a) * t, y - b - (v - b) * t); })) < .66; }))) cut.push(id); }
  assert.ok(tight.length <= 8, `third class, no way in: ${tight.join(' ')}`); assert.ok(cut.length <= 12, `berth out of reach: ${cut.join(' ')}`);
  // Between the berths of some large rooms there is less, with so many men in them: there it is
  // enough that what was added blocks nobody.
  for (const id of [...MEN, ...SINGLE]) { const P = plan(id), beds = MEN.includes(id) ? P.set.filter(c => /iron|plain|pipe/.test(c.name)) : heldIn(id), h = breadth(P.R, beds), a = pass(P.R, beds, h), b = pass(P.R, [...beds, ...P.set.filter(c => !beds.includes(c))], h); assert.ok(b.through || !a.through, `${id}: the door is blocked`); for (const c of beds) if (reached(a, c)) assert.ok(reached(b, c), `${id}: a berth is cut off`); }
});
test('nothing stands in the casings of the chain pipes, and one can stand on both sides of them', () => {
  const seen = []; for (const id of MEN) { const P = plan(id), d = P.R.r.d; if (!CHAIN[d] || !/[DE]/.test(d)) continue; for (const side of [1, -1]) {
    // Two outlines: at the floor, and where it leans to at 1.6 m, the height of a berth.
    const up = {D: 'C', E: 'D'}[d], low = CHAIN[d][side], t = 1.6 / (deckZ(up, low[0][0]) - deckZ(d, low[0][0])), high = low.map((p, i) => p.map((v, k) => v + (CHAIN[up][side][i][k] - v) * t)); if (!inside(P.R.ring, ...low[0])) continue; seen.push(id);
    for (const c of P.set) if (c.name !== 'pipe') for (const r of [low, high]) assert.ok(!meet(c.poly, chainRing(r, CHAIN.r + .075)), `${id}: ${c.name} in the chain pipe`); } }
  assert.deepEqual(seen.length, 4, seen.join(' '));
});
test('a table where the sale list names one', () => {
  const lack = CABINS.filter(id => tabled(roomOf(id)) && ![...names(id), ...itemsIn(id).map(i => i.kind)].some(n => /table|desk/.test(n)));
  // No room is left in these two; they stay on the list of what is owed.
  assert.deepEqual(lack.filter(id => !/e-carpenter-and-joiner|f-three-junior-engineers/.test(id)), []);
});
test('panels stand whole between corners and doors, all of one breadth on a wall', () => {
  for (const [l, holes] of [[2.1, []], [2.6, [{a: .9, b: 1.6}]], [.5, []], [.2, []]]) { const f = fit(l, holes, THIRD_PANELS); for (const [a, b] of f) { assert.ok(a > .05 && b < l - .05 && b - a > .149); assert.ok(!holes.some(o => a < o.b && b > o.a)); } for (let i = 1; i < f.length; i++) assert.ok(f[i][0] - f[i - 1][1] > .09); }
  assert.equal(fit(2.1, [], THIRD_PANELS).length, 5); assert.equal(fit(.2, [], THIRD_PANELS).length, 0);
});
test('things on the walls hang clear of furniture, doors, ports and one another', () => {
  const size = {'prop/hook-double-dark': [.09, 1.60, 1.84], 'lower/crewhook': [.09, 1.60, 1.84], 'prop/mirror-third': [.28, 1.65, 2.0, .025], 'prop/mirror-crew': [.30, 1.38, 1.82, .025], 'lower/notice': [.22, 1.45, 1.79, .025]};
  for (const id of CABINS) {
    const {R, set, hung} = furnish(id), seen = [];
    for (const h of hung) { const z = size[h.name]; if (!z || h.name === 'prop/mirror-third' && Math.abs(h.at[2] - R.floor(h.at[0]) - 1.82) > .05) continue;
      const [x, y, , t] = h.at, n = [Math.cos(t), Math.sin(t)], e = [-n[1], n[0]], w = z[0] / 2, out = z[3] ?? .08, poly = [[-w, 0], [w, 0], [w, out], [-w, out]].map(([s, d]) => [x + e[0] * s + n[0] * d, y + e[1] * s + n[1] * d]);
      for (const c of set) assert.ok(!(c.top > z[1] && (c.foot ?? 0) < z[2] && meet(c.poly, poly)), `${id}: ${h.name} in the ${c.name}`);
      for (const o of seen) assert.ok(!(o.z[1] < z[2] && o.z[2] > z[1] && meet(o.poly, poly)), `${id}: ${h.name} on ${o.name}`);
      for (const b of R.edges) for (const q of b.holes) assert.ok(!(q.lo < z[2] && q.hi > z[1] && meet(outline(b, q.a, q.b, 0, .05), poly)), `${id}: ${h.name} before an opening`);
      seen.push({name: h.name, z, poly}); }
  }
});
test('racks hang under the listed beams, and what stands stands on the floor under it', () => {
  let n = 0;
  for (const id of CABINS) { const {R, put, hung} = furnish(id);
    for (const h of hung.filter(h => h.name === 'lower/rack')) { const [x, y, z, t] = h.at, c = Math.cos(t), s = Math.sin(t), P = [[0, .02], [1, .02], [1, .6], [0, .6]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]), [X, Y] = [0, 1].map(k => P.map(p => p[k])); n++;
      for (const b of over(R.r.d, Math.min(...X) - .06, Math.max(...X) + .06).beams) if (b.y0 < Math.max(...Y) && b.y1 > Math.min(...Y)) assert.ok(z + .022 < b.foot + .001, `${id}: rack ${(z + .022 - b.foot).toFixed(3)} into a beam`); }
    for (const p of put) if (!p.item) assert.ok(Math.abs(p.at[2] - R.floor(p.at[0])) < .006, `${id}: ${p.name} ${(p.at[2] - R.floor(p.at[0])).toFixed(3)} off the floor`); }
  assert.ok(n > 100, `${n} racks`);
});
test('the places kept for others are given; no push is invented', () => {
  for (const id of [...THIRD, ...MEN]) { const {free} = furnish(id); assert.ok(free.number && free.belts.length, id); assert.equal(free.push, null, id); assert.equal(free.bell, null, id); }
});
test('drawn as planned', {skip: packed ? false : `${PACK} is not built`}, t => {
  const {count: kinds, byId} = standing(); if (!kinds.get('prop/berths-third')) return t.skip(`${PACK} has no such cabins yet`);
  for (const id of [...THIRD, ...MEN]) { const m = byId.get(id).things, want = {}; for (const {name, item} of furnish(id).put) if (!item) want[name] = (want[name] ?? 0) + 1; for (const [k, v] of Object.entries(want)) assert.ok((m.get(k) ?? 0) >= v, `${id}: ${k} ${m.get(k) ?? 0} of ${v}`); assert.ok(![...m.keys()].some(k => /furnish\/(cot|steerage)\b/.test(k)), `${id} keeps an old berth`); assert.ok(byId.get(id).lamps, `${id} is dark`); }
  void roomOf;
});
