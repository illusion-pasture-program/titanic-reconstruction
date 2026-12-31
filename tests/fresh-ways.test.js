// Stairs and lifts added from the plates: ship/ways-plan.mjs, ship/trades/ways.mjs.
// That one can walk up and down them in the finished ship is tried by fresh/climb.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {plan, deckZ, RAISED} from '../fresh/ship/plan.mjs';
import {casingWalls, drawCasing} from '../fresh/ship/casings.mjs';
import {lampKinds} from '../fresh/ship/rooms/machinery-kit.mjs';
import {entries, lineOf} from '../fresh/ship/networks.mjs';
import {panels} from '../fresh/ship/bare-steel.mjs';
import {DINING as D, FORWARD,SPIRAL as S, spiralSteps, LIFTS, liftAt} from '../fresh/ship/ways-plan.mjs';
import * as rails from '../fresh/ship/ways-rails.mjs';
import {carpet} from '../fresh/ship/trades/first-kit.mjs';
import {holesIn} from '../fresh/ship/trades/cabin-first.mjs';

const ship = new Ship(); await assemble(ship, {modules: {
  // Two kinds that other rooms draw; the rooms themselves are not needed here.
  kinds: async () => ({default: s => { lampKinds(s); for (const k of ['ironPost', 'stanchion']) s.kind('second/' + k, {label: 'Post', material: 'machPlate', evidence: 'test', status: 'inferred'}, g => { g.mat('machPlate'); g.box([-.05, -.05, 0], [.05, .05, 1]); }); }}),
  ways: () => import('../fresh/ship/trades/ways.mjs')}});
const P = i => [0, 1, 2].map(k => ship.pos[ship.idx[i] * 3 + k]);
// Upward faces of one part over a point.
const over = (id, x, y) => {
  const p = ship.byId.get(id), out = [];
  for (let t = p.from; t < p.to; t += 3) {
    const [a, b, c] = [P(t), P(t + 1), P(t + 2)], d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (d < 1e-9) continue;
    const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d;
    if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) out.push(a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
  }
  return out;
};
test('every point that is drawn has a place', () => {
  const bad = new Set(); for (const [s, what] of [[ship, 'part'], [ship.kinds, 'kind']]) if (s) for (let i = 0; i < s.vpart.length; i++) for (let k = 0; k < 3; k++) if (!Number.isFinite(s.pos[i * 3 + k])) bad.add(`${what} ${s.parts[s.vpart[i]].id}`);
  assert.deepEqual([...bad], []);
});

const dining = plan.runs.filter(r => r.id.startsWith('third-dining-')), holes = plan.cuts.filter(c => c.name.startsWith('third dining'));
const steel = JSON.parse(readFileSync(new URL('../fresh/crew/runs/hull.json', import.meta.url), 'utf8')).runs;

test('the dining stair has four lanes, each under its own opening in E', () => {
  assert.equal(dining.length, 4); assert.equal(holes.length, 2);
  for (const r of dining) {
    const f = r.c.flights[0], h = holes.find(c => c.lo < r.y && c.hi > r.y); assert.ok(h, r.id + ' has no opening');
    assert.ok(r.lo >= h.lo - .01 && r.hi <= h.hi + .01 && r.a >= h.a - .01 && r.b <= h.b + .01, r.id + ' reaches under the deck');
    assert.ok(Math.abs(f.lo - deckZ('F', f.start[0])) < .001 && Math.abs(f.hi - deckZ('E', f.finish[0])) < .001, r.id + ' does not end on the decks');
  }
});

test('its steps are really there, one over the other', () => {
  for (const r of dining) { const part = `ways/third-dining/${r.y > 0 ? 'port' : 'starboard'}`; for (const t of r.c.flights[0].treads) { const x = t.polygon.reduce((s, p) => s + p[0], 0) / 4; assert.ok(over(part, x, r.y).some(z => Math.abs(z - t.z) < .02), `${r.id}: no step at x ${x.toFixed(2)}, z ${t.z.toFixed(2)}`); } }
});

test('bulkhead H goes round the stair without a gap and without joining the saloons', () => {
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .01, H = plan.bulkheads.filter(b => b.id === 'Bulkhead H' && b.d === 'F');
  let at = H.find(b => near(b.b, [131.674, -D.side])), n = 0; assert.ok(at, 'no piece ends where the way round begins');
  while (at && !near(at.b, [131.674, D.side]) && n++ < 9) at = H.find(b => b !== at && near(b.a, at.b));
  assert.ok(at && near(at.b, [131.674, D.side]), 'the way round is open'); for (const b of H) assert.ok(b.h0 > deckZ('E', 131.7) - .02, 'a piece stops below E');
});

test('no beam or girder of E and F crosses an opening of the stair', () => {
  for (const h of holes) for (const r of steel) for (let i = 1; i < (r.path?.length ?? 0); i++) {
    const [a, b] = [r.path[i - 1], r.path[i]], z = (a[2] + b[2]) / 2; if (Math.abs(z - deckZ('E', h.a)) > .5) continue;
    for (let k = 1; k < 40; k++) { const x = a[0] + (b[0] - a[0]) * k / 40, y = a[1] + (b[1] - a[1]) * k / 40; assert.ok(!(x > h.a + .02 && x < h.b - .02 && y > h.lo + .02 && y < h.hi - .02), `${r.id} crosses ${h.name} at ${x.toFixed(2)}, ${y.toFixed(2)}`); }
  }
});

test('the forward stairs end on their decks, under openings free of beams, with headroom', () => {
  for (const [id, name] of [['third-forward-inner', 'third forward'], ['third-forward-outer', 'third forward'], ['crew-forward-ED', 'crew forward low'], ['crew-forward-DC', 'crew forward high']]) {
    const r = plan.runs.find(r => r.id === id), h = plan.cuts.find(c => c.name === name), f = r?.c.flights[0]; assert.ok(r && h, id);
    assert.ok(Math.abs(f.lo - deckZ(r.from, f.start[0])) < .001 && Math.abs(f.hi - deckZ(r.to, f.finish[0])) < .001, id + ' does not end on the decks');
    const under = [], over = new Set();
    for (const p of steel) for (let i = 1; i < (p.path?.length ?? 0); i++) { const [a, b] = [p.path[i - 1], p.path[i]]; for (let k = 0; k <= 60; k++) { const [x, y, z] = a.map((v, j) => v + (b[j] - v) * k / 60); if (Math.abs(z - f.hi) < .5 && x > h.a + .03 && x < h.b - .03 && y > h.lo + .03 && y < h.hi - .03) over.add(p.id); } }
    assert.deepEqual([...over], [], id + ': steel across the opening');
    // Where a step lies under the deck and not under the opening, 1.95 m at least.
    for (const t of f.treads) for (const [x, y] of t.polygon) if (!(x > h.a - .01 && x < h.b + .01 && y > h.lo - .01 && y < h.hi + .01) && f.hi - .1 - t.z < 1.95) under.push([x, y, t.z].map(v => v.toFixed(2)).join());
    assert.deepEqual(under, [], id + ': too low under the deck');
  }
});

// Plate V: the bulkhead goes round this stair. Its one door is in the port passage beside the court.
test('bulkhead D goes round the third-class stair from side to side, with one door, in the port passage', () => {
  const T = FORWARD.third, H = plan.bulkheads.filter(b => b.id === 'Bulkhead D' && b.d === 'F'), door = H.filter(b => b.z0 > deckZ('F', b.a[0]) + 1.5); assert.equal(door.length, 1);
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .002, ends = H.flatMap(b => [b.a, b.b]), loose = ends.filter((p, i) => !ends.some((q, j) => i !== j && near(p, q)));
  assert.equal(loose.length, 2, 'a gap in the bulkhead: ' + JSON.stringify(loose)); assert.ok(loose.every(p => Math.abs(p[1]) > 12), 'it does not reach both sides');
  for (const b of H) assert.ok(b.h0 > deckZ('E', b.a[0]) - .02 && b.h1 > deckZ('E', b.b[0]) - .02, 'a piece stops below E');
  const [{a, b}] = door; assert.ok(Math.abs(a[0] - 200.254) < .01 && Math.min(a[1], b[1]) > 3.12 && Math.max(a[1], b[1]) < 4.25, 'the door is not in the passage');
  // From abaft one reaches the foot of the stair without going through the bulkhead.
  const crosses = (p, q) => H.some(({a, b}) => { const o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return o(p, q, a) * o(p, q, b) < 0 && o(a, b, p) * o(a, b, q) < 0; });
  assert.ok(!crosses([199, 6.7], [T.a, 6.7])); assert.ok(crosses([199, 9], [201, 9]) && crosses([203, 6.7], [203, 9]) && crosses([203, 6.7], [206, 6.7]) && crosses([203, 6.7], [203, 5]));
});

// Plate IV and the plan of E in the Baebler collection: STEPS in ways-plan.mjs.
test('bulkheads B and M step on E as the plates draw them, closed from side to side', () => {
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .002, of = id => plan.bulkheads.filter(b => b.id === id && b.d === 'E');
  const cross = (H, p, q) => H.some(({a, b}) => { const o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return o(p, q, a) * o(p, q, b) < 0 && o(a, b, p) * o(a, b, q) < 0; });
  for (const [id, doors] of [['Bulkhead B', 0], ['Bulkhead M', 2]]) {
    const H = of(id), ends = H.flatMap(b => [b.a, b.b]), loose = ends.filter((p, i) => !ends.some((q, j) => i !== j && near(p, q)));
    assert.equal(loose.length, 2, `${id} has a gap: ${JSON.stringify(loose)}`); assert.ok(loose[0][1] * loose[1][1] < 0 && loose.every(p => Math.abs(p[1]) > 8), `${id} does not reach both sides`);
    assert.equal(H.filter(b => b.z0 > deckZ('E', b.a[0]) + 1.5).length, doors, id + ': doors');
    for (const b of H) assert.ok(Math.abs(b.h0 - deckZ('D', b.a[0])) < .02 && Math.abs(b.h1 - deckZ('D', b.b[0])) < .02, id + ': a piece does not end at D');
  }
  // B: all of the firemen's W.C. lies before it, the cabin and the stair behind it.
  const B = of('Bulkhead B'); assert.ok(!cross(B, [230.5, -5], [228.1, -5]) && cross(B, [228.1, -5], [227.7, -5]) && cross(B, [228.6, -5], [228.6, -2]) && cross(B, [230, 0], [228.6, 0]));
  // M: from the potato wash place one reaches store, hoist and the foot of the stair to D, all abaft it.
  const M = of('Bulkhead M'), way = [[60, 9.2], [64.4, 9.2], [64.4, 10.4], [64.9, 10.4]]; for (let i = 1; i < way.length; i++) assert.ok(!cross(M, way[i - 1], way[i]), `closed at ${way[i]}`);
  assert.ok(!cross(M, [60, 9.2], [65.8, 9.1]) && !cross(M, [60, 7], [65.2, 7]));
  // The musicians and waiters lie before it, and can go out to the port passage before it.
  assert.ok(cross(M, [65.8, 9.1], [67, 9.1]) && cross(M, [66, 10.4], [66, 11.5])); const out = [[66, 12], [67.6, 12], [67.6, 6.8], [66, 6.8], [66, 4.6], [70, 4.6]]; for (let i = 1; i < out.length; i++) assert.ok(!cross(M, out[i - 1], out[i]), `closed at ${out[i]}`);
});

test('the stairs of the hospital and of the second-class pantry stand clear, under openings free of steel, with headroom', () => {
  const steel = entries().filter(e => e.path && /^steel\/(beam|girder|pillar)\//.test(e.id)).map(e => ({id: e.id, line: lineOf(e.id).line}));
  for (const [id, cut, deck] of [['hospital-DC', 'hospital', 'C'], ['pantry-ED', 'pantry aft', 'D']]) {
    const r = plan.runs.find(r => r.id === id), c = plan.cuts.find(c => c.name === cut && c.deck === deck), f = r.c.flights[0]; assert.ok(r && c, id);
    assert.ok(Math.abs(f.lo - deckZ(r.from, f.start[0])) < .001 && Math.abs(f.hi - deckZ(deck, f.finish[0])) < .001, id + ' ends on its decks');
    // Every step outside the opening has 1.95 m under the plating of the deck above.
    for (const t of f.treads) { const X = t.polygon.map(p => p[0]), Y = t.polygon.map(p => p[1]), x = (Math.min(...X) + Math.max(...X)) / 2, y = (Math.min(...Y) + Math.max(...Y)) / 2; if (x < c.a || x > c.b || y < c.lo || y > c.hi) assert.ok(deckZ(deck, x) - .1 - t.z > 1.95, `${id}: ${(deckZ(deck, x) - .1 - t.z).toFixed(2)} over a step`); }
    for (const {id: s, line} of steel) for (let i = 1; i < line.length; i++) for (let k = 0; k <= 200; k++) { const [x, y, z] = line[i - 1].map((v, j) => v + (line[i][j] - v) * k / 200); assert.ok(!(x > c.a + .01 && x < c.b - .01 && y > c.lo + .01 && y < c.hi - .01 && z > f.lo + .3 && z < f.hi + 1.9), `${s} stands in ${id}`); }
  }
  // On D the hall's forward wall stands between the well of the hall and that of the pantry stair.
  const hall = plan.houses.D.rooms.find(r => r.id === 'd-second-hall'), well = plan.cuts.find(c => c.deck === 'D' && c.name === 'second' && c.b > 63), next = plan.cuts.find(c => c.name === 'pantry aft'); assert.ok(hall.b > well.b && hall.b < next.a);
});

// The closets on F and the ash places on E have no door on either plate: the ladder is the way in.
test('the four step ladders of the ash places end on their decks, and nothing of any list hangs in their way', () => {
  const all = entries().filter(e => e.path).map(e => ({id: e.id, line: lineOf(e.id).line}));
  for (const n of [1, 2, 3, 4]) {
    const r = plan.runs.find(r => r.id === 'ash-' + n), c = plan.cuts.find(c => c.name === 'ash ladder ' + n && c.deck === 'E'); assert.ok(r && c, 'ladder ' + n);
    const f = r.c.flights[0]; assert.ok(Math.abs(f.lo - deckZ('F', f.start[0])) < .001 && Math.abs(f.hi - deckZ('E', f.finish[0])) < .001, r.id + ' ends on its decks');
    // Foot inboard, head outboard, by the plates.
    assert.ok(Math.abs(f.start[1]) < Math.abs(f.finish[1]), r.id + ' climbs outboard');
    for (const {id, line} of all) for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], m = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / .05));
      for (let k = 0; k <= m; k++) { const [x, y, z] = p.map((v, j) => v + (q[j] - v) * k / m); assert.ok(!(x > c.a + .01 && x < c.b - .01 && y > c.lo + .01 && y < c.hi - .01 && z > f.lo + .1 && z < f.hi + 1.9), `${id} hangs in ${r.id}`); } }
  }
});

// The slicer of the flood found the carpet of C 142 across the shaft of the restaurant lift (fresh-v5).
test('a carpet leaves the openings of the deck free', () => {
  assert.equal(holesIn('cabin-c-142').length, 1); assert.equal(holesIn('cabin-c-102').length, 0);
  const g = {uv: [], material: '', out: [], mat() {}, vertex(p) { this.out.push(p); return p; }, tris: [], tri(...t) { this.tris.push(t); }, fill() {}};
  carpet(g, [[0, 0], [4, 0], [4, 3], [0, 3]], (x, y) => [x, y, 0], {seam: 0, kind: 'carpetPlain', holes: [[[1.03, 1.1], [1.72, 1.1], [1.72, 1.9], [1.03, 1.9]]]});
  const area = g.tris.reduce((s, [a, b, c]) => s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2, 0); assert.ok(Math.abs(area - (12 - .69 * .8)) < 1e-6, area.toFixed(4));
  for (const t of g.tris) { const x = (t[0][0] + t[1][0] + t[2][0]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3; assert.ok(!(x > 1.03 && x < 1.72 && y > 1.1 && y < 1.9), 'carpet over the hole'); }
});

// In fresh-v4 the plating under C, B and the boat deck stood up to .23 m into this well.
test('the plating under the decks keeps clear of the round stair', () => {
  for (const d of ['D', 'B', 'A']) for (const p of panels(d)) for (let i = 0; i <= 20; i++) {
    const t = i / 20, x = p.a + (p.b - p.a) * t, [lo, hi] = [0, 1].map(k => p.at[0][k] + (p.at[1][k] - p.at[0][k]) * t), far = Math.hypot(x - S.x, Math.min(hi, Math.max(lo, S.y)) - S.y);
    assert.ok(hi - lo < .02 || far > S.r + .02, `${d}: plating ${far.toFixed(2)} from the middle of the stair, at x ${x.toFixed(2)}`);
  }
});

// Two of its walls once had a face outwards only, and were black from the steps.
test('the walls of the round stair look to the stair', () => {
  const part = ship.byId.get('ways/round/walls'), z = (deckZ('C', S.x) + deckZ('B', S.x)) / 2, seen = new Set();
  for (let t = part.from; t < part.to; t += 3) {
    const T = [P(t), P(t + 1), P(t + 2)], u = T[1].map((v, j) => v - T[0][j]), w = T[2].map((v, j) => v - T[0][j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    if (l < 1e-9 || Math.abs(n[2]) > .01 * l || Math.min(...T.map(p => p[2])) > z || Math.max(...T.map(p => p[2])) < z) continue;
    const c = [0, 1].map(j => (T[0][j] + T[1][j] + T[2][j]) / 3); if (n[0] * (S.x - c[0]) + n[1] * (S.y - c[1]) > 0) seen.add(Math.abs(n[0]) > Math.abs(n[1]) ? n[0] > 0 ? 'aft' : 'forward' : n[1] > 0 ? 'starboard' : 'port');
  }
  assert.deepEqual([...seen].sort(), ['aft', 'forward', 'port', 'starboard']);
});

test('the engineers’ stair joins its two galleries', () => {
  // The steps are open bars with a clear footing between them, which is what bears a man.
  const f = plan.engineStair.climb.flights[0], part = ship.byId.get('ways/engineers/stair').index, feet = ship.placed.filter(s => s.part === part && s.kind === 'machinery/footing').map(s => s.p[2]).sort((a, b) => a - b);
  assert.equal(feet.length, f.treads.length - 1); let last = f.lo; for (const z of [...feet, f.hi]) { assert.ok(z - last > .15 && z - last < .24, `a rise of ${(z - last).toFixed(3)} to ${z.toFixed(2)}`); last = z; }
});

test('the engine casing stands open at the doors to that stair', () => {
  for (const t of plan.engineStair.gates) {
    const s = new Ship(), wall = casingWalls(t.d).filter(w => Math.abs(w.p[1] - t.y) < .02 && Math.abs(w.q[1] - t.y) < .02 && Math.min(w.p[0], w.q[0]) < t.a && Math.max(w.p[0], w.q[0]) > t.b); assert.ok(wall.length, `no wall of the casing on ${t.d} at y ${t.y}`);
    s.part({id: 'casing', name: 'Casing', parent: 'ship', material: 'machPlate', evidence: 'test', status: 'inferred'}, g => { for (const w of wall) drawCasing(g, t.d, w); });
    const at = i => [0, 2].map(k => s.pos[s.idx[i] * 3 + k]), side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const covered = p => { for (let i = 0; i < s.idx.length; i += 3) { const [a, b, c] = [at(i), at(i + 1), at(i + 2)], q = [side(a, b, p), side(b, c, p), side(c, a, p)]; if (Math.abs(side(a, b, c)) > 1e-7 && (q.every(v => v >= 0) || q.every(v => v <= 0))) return true; } return false; };
    const z = deckZ(t.d, t.x); for (const h of [.3, 1, 1.8]) assert.ok(!covered([t.x, z + h]), `the casing on ${t.d} is closed ${h} over the floor of its door`);
    assert.ok(covered([t.a - .5, z + 1]), 'and closed beside it');
  }
});

const each = (L, see, n = 60) => { const a = liftAt(L, deckZ, 0); for (let i = 0; i <= n; i++) see(liftAt(L, deckZ, a.low + (a.high - a.low) * i / n), i / n, a); };

test('the goods lifts travel as far as The Shipbuilder says', () => {
  const far = id => { const a = liftAt(LIFTS.find(L => L.id === id), deckZ, 0); return a.high - a.low; };
  assert.ok(Math.abs(far('stores') - 33.5 * .3048) < .03, `stores ${far('stores').toFixed(3)}`); assert.ok(Math.abs(far('restaurant') - 19.5 * .3048) < .03, `restaurant ${far('restaurant').toFixed(3)}`);
});

test('each car runs its whole travel: the rope keeps its length, the sheave turns as far as the car rises, and nothing meets', () => {
  for (const L of LIFTS) {
    const [a, lo, b, hi] = L.box; let first, before;
    each(L, (p, t) => {
      const say = why => `${L.id} at ${(t * 100).toFixed(0)} %: ${why}`; first ??= p;
      assert.ok(Math.abs(p.length - first.length) < 1e-6, say(`the rope is ${p.length.toFixed(4)} m, was ${first.length.toFixed(4)}`));
      if (before) assert.ok(Math.abs((p.turn - before.turn) * p.sheave.r - (p.hang - before.hang)) < 1e-6 && Math.abs((p.wTop - before.wTop) + (p.hang - before.hang)) < 1e-6, say('car, weight and sheave do not go together')); before = p;
      const within = q => q[0] > a && q[1] > lo && q[2] < b && q[3] < hi; assert.ok(within(p.carBox) && within(p.weightBox), say('outside the shaft'));
      const [c, w] = [p.carBox, p.weightBox]; assert.ok(p.k ? c[3] < w[1] - .02 : c[2] < w[0] - .02, say('the weight touches the car'));
      const low = p.wheels[0].z - p.wheels[0].r; assert.ok(p.hang + .05 < p.wheels[0].z, say(`the car comes up to the pulley, ${(p.wheels[0].z - p.hang).toFixed(2)} below its axle`)); void low;
      const wheel = p.wheels.at(L.machine === 'head' ? 0 : 2); assert.ok(p.wTop < wheel.z, say('the weight comes up to its pulley')); assert.ok(p.wTop - L.weight[2] - .06 > p.floor + .02, say(`the weight comes down on the floor of the shaft: ${(p.wTop - L.weight[2] - .06 - p.floor).toFixed(2)}`));
    });
    // The ropes leave and meet every wheel without a kink.
    const P = first.path; for (let i = 2; i < P.length; i++) { const u = [P[i - 1][0] - P[i - 2][0], P[i - 1][1] - P[i - 2][1]], v = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]], l = Math.hypot(...u) * Math.hypot(...v); if (l > 1e-9) assert.ok((u[0] * v[0] + u[1] * v[1]) / l > .95, `${L.id}: the rope bends sharply at ${P[i - 1].map(q => q.toFixed(2))}`); }
    assert.ok((first.sheave.wrap ?? Math.PI) > 2.9, L.id + ': too little rope on the sheave');
  }
});

test('each shaft has its hole in every deck it goes through, with no beam across', () => {
  for (const L of LIFTS) for (const d of L.decks.slice(1)) {
    const [a, lo, b, hi] = L.box, z = deckZ(d, (a + b) / 2), hole = plan.cuts.find(c => c.deck === d && c.a <= a + .001 && c.b >= b - .001 && c.lo <= lo + .001 && c.hi >= hi - .001); assert.ok(hole, `${L.id}: no hole in ${d}`);
    for (const r of steel) for (let i = 1; i < (r.path?.length ?? 0); i++) { const [p, q] = [r.path[i - 1], r.path[i]]; if (Math.abs((p[2] + q[2]) / 2 - z) > .5) continue; for (let k = 0; k <= 60; k++) { const x = p[0] + (q[0] - p[0]) * k / 60, y = p[1] + (q[1] - p[1]) * k / 60; assert.ok(!(x > a + .03 && x < b - .03 && y > lo + .03 && y < hi - .03), `${r.id} crosses the ${L.id} lift on ${d}`); } }
  }
});

test('no pipe, duct or cable goes through a shaft', () => {
  const bad = [];
  for (const L of LIFTS) {
    const [a, lo, b, hi] = L.box, last = L.decks.at(-1), z0 = liftAt(L, deckZ, 0).floor, z1 = L.top ? deckZ(last, a) + L.top : deckZ(last, a) + 2.75;
    for (const e of entries()) { if (!e.path || e.sys === 'hull' || /^(steel|rig)\//.test(e.id)) continue; const {line} = lineOf(e.id); hit: for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / .05)); for (let k = 0; k <= n; k++) { const [x, y, z] = p.map((v, j) => v + (q[j] - v) * k / n); if (x > a && x < b && y > lo && y < hi && z > z0 && z < z1) { bad.push(`${L.id}: ${e.id} at ${[x, y, z].map(v => v.toFixed(2))}`); break hit; } } } }
  }
  assert.deepEqual(bad, []);
});

test('every door drawn here hangs over a deck', () => {
  // Four were registered at z 0, in the double bottom, and opened for nobody (#3475).
  const own = ship.leaves.filter(l => ship.parts[l.part]?.id.startsWith('ways/')); assert.ok(own.length >= 4, `only ${own.length} doors`);
  for (const l of own) assert.ok(['F', 'E', 'D', 'C', 'B', 'boat'].some(d => { const z = l.a[2] - deckZ(d, l.a[0]); return z > -.01 && z < .3; }), `door at ${l.a.map(v => v.toFixed(2))}`);
});

test('the stairs of the crew have white rails that leave every head and foot free', () => {
  const crew = plan.runs.filter(r => /^(Stores|Mail|Firemen|Stewards|Service|Aft service|Crew|Hospital)$/.test(r.group));
  // By the forward Grand Staircase, among first class: its rail is another question.
  assert.deepEqual(crew.filter(r => !rails.steel(r)).map(r => r.id), ['beside-grand']);
  assert.deepEqual(Object.keys(rails.OPEN).filter(id => !plan.runs.some(r => r.id === id)), []);
  // Nobody may meet a rail within .5 m of the first or last step of any flight, over its clear breadth.
  const free = plan.runs.filter(r => r.c && !r.drawn).flatMap(r => r.c.flights.flatMap(f => { const L = Math.hypot(f.finish[0] - f.start[0], f.finish[1] - f.start[1]), u = [(f.finish[0] - f.start[0]) / L, (f.finish[1] - f.start[1]) / L]; return [{id: r.id + ' foot', d: r.from, at: f.start, u: [-u[0], -u[1]], w: r.width / 2 - .05}, {id: r.id + ' head', d: r.to, at: f.finish, u, w: r.width / 2 - .05}]; }));
  const bad = [];
  for (const r of crew.filter(rails.steel)) for (const t of rails.pieces(r)) for (const e of free) if (e.d === r.to) for (let i = 0; i <= 40; i++) {
    const x = t.p[0] + (t.q[0] - t.p[0]) * i / 40 - e.at[0], y = t.p[1] + (t.q[1] - t.p[1]) * i / 40 - e.at[1], s = x * e.u[0] + y * e.u[1], v = Math.abs(x * e.u[1] - y * e.u[0]);
    if (s > .02 && s < .5 && v < e.w) { bad.push(`${r.id} ${t.side} before ${e.id}`); break; }
  }
  assert.deepEqual(bad, []);
});

test('the round stair climbs evenly from D to B and the boat deck, with headroom', () => {
  const steps = spiralSteps(deckZ), at = t => [S.x + .42 * Math.cos(t.turn * Math.PI / 180), S.y + .42 * Math.sin(t.turn * Math.PI / 180)];
  assert.ok(Math.abs(steps.find(t => t.level === 'B').z - deckZ('B', S.x)) < .001); assert.ok(Math.abs(steps.at(-1).z - deckZ('boat', S.x) - RAISED) < .001);
  // Level steps lie before their doors.
  for (const t of steps.filter(t => t.level)) { const [x] = at(t), [p, q] = S.door[t.level]; assert.ok(x > p - .02 && x < q + .02, `the step level with ${t.level} lies at x ${x.toFixed(2)}, its door at ${p} to ${q}`); }
  for (const t of steps) {
    assert.ok(t.rise > .18 && t.rise < .215, `step ${t.i} rises ${t.rise.toFixed(3)}`);
    const hit = over('ways/round/steps', ...at(t)); assert.ok(hit.some(z => Math.abs(z - t.z) < .01), `no step ${t.i}`);
    const next = hit.filter(z => z > t.z + .05).sort((a, b) => a - b)[0] ?? 99; assert.ok(next - t.z > 2.0, `only ${(next - t.z).toFixed(2)} over step ${t.i}`);
  }
  // Each deck it passes is open round it.
  for (const d of ['C', 'B', 'A', 'boat']) { const c = plan.cuts.find(c => c.deck === d && c.name === 'steer engineer stair port'); assert.ok(c && c.r > S.r, 'no opening in ' + d); }
});
