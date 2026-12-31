// What the list lays for the passenger lifts is drawn (ship/hoist/feeds.mjs): both boxes and all four last cables,
// each from its gland on the box to the round box at the foot of its controller, with a plate at every deck it passes.
// Holds for the boxes on A deck and in the entrance, and for those beside the gear, where the end of the feeder is
// drawn too. Another folder of lists: FRESH_RUNS=<folder> node --test tests/fresh-lift-feeds-drawn.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {listOf, lineOf} from '../fresh/ship/networks.mjs';
import {lift} from '../fresh/ship/hoist/numbers.mjs';
import {FEED} from '../fresh/ship/hoist/rest.mjs';
import {meshOf} from '../fresh/ship/hoist/check.mjs';
import {STILL, through} from '../fresh/ship/works.mjs';
import {BOXES, cableOf, coverOf, feederOf, floorAt, holesOf, leadsOf, liftFeeds} from '../fresh/ship/hoist/feeds.mjs';
import {CASE, leadsIn} from '../fresh/ship/props/switch-fuse-box.mjs';

const L = listOf('electrical'), mine = [...L.values()].filter(e => e.laid === 'lifts'), dist = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
const s = new Ship(); s.props = await loadProps({only: ['switch-fuse-box']});
s.part({id: 'ways', name: 'Ways', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'});
for (const n of ['first', 'second']) s.part({id: 'ways/lift-' + n, name: n, parent: 'ways', material: 'white', evidence: 'test', status: 'inferred'});
liftFeeds(s); s.props.finish(s);
const index = new Map(s.parts.map((p, i) => [p.id, i])), points = id => { const i = index.get(id), out = []; for (let v = 0; v < s.vpart.length; v++) if (s.vpart[v] === i) out.push(s.pos.slice(v * 3, v * 3 + 3)); return out; };
const of = re => s.parts.filter(p => re.test(p.id)).flatMap(p => points(p.id)), cable = id => of(new RegExp(`/feed-${id}-`)), feeder = b => of(new RegExp(`lift-${b.of}/feeder-`));
const feedAt = id => { const q = lift(id), f = FEED(q), [x, y, z, t] = q.place, c = Math.cos(t), n = Math.sin(t); return [x + f[0] * c - f[1] * n, y + f[0] * n + f[1] * c, z + f[2]]; };
const boxOf = b => s.placed.find(q => dist(q.p.slice(0, 2), L.get(b.id).at.slice(0, 2)) < .3);

test('every box, last cable and end of the list is drawn, and named by the part that draws it', () => {
  const net = new Set(s.parts.flatMap(p => p.net ?? [])), owed = mine.filter(e => /^el\/(box|deck\/cable|lift)\//.test(e.id)).map(e => e.id);
  assert.equal(owed.length, 10); assert.deepEqual(owed.filter(id => !net.has(id)), []); for (const b of BOXES) assert.ok(b.stands, `${b.id} has no wall`);
  assert.equal(s.placed.length, 2); assert.ok(s.placed.every(p => p.kind.startsWith('prop/switch-fuse-box')));
  assert.deepEqual(s.props.report().stands, []);
});

test('each box stands where the list has it, and has a gland where each of its cables begins or ends', () => {
  for (const b of BOXES) { const e = L.get(b.id), p = boxOf(b); assert.ok(p, b.id);
    const c = Math.cos(b.turn), n = Math.sin(b.turn), off = Math.abs(b.turn === Math.PI ? b.wall - e.at[0] : b.wall - e.at[1]), ship = y => [p.p[0] + off * c - y * n, p.p[1] + off * n + y * c, p.p[2]];
    assert.ok(dist(ship(0), e.at) < 1e-3, `${b.id}: ${ship(0)}`); assert.deepEqual([CASE.d, CASE.h, CASE.w], [...e.size].sort((x, y) => x - y));
    const glands = leadsIn(p.kind.match(/leads=([^,!]*)/)[1], b.ways), ends = [lineOf(feederOf(b)).line.at(-1), ...b.lifts.map(id => lineOf(cableOf(id)).line[0])];
    for (const q of ends) assert.ok(glands.some(l => dist(ship(l[0]), q) < .002), `${b.id}: no gland for ${q}`); assert.equal(glands.length, ends.length); assert.equal(leadsOf(b).length, ends.length);
    for (const [y] of glands) assert.ok(Math.abs(y) < CASE.w / 2 - .04, `${b.id}: a gland over the edge`); }
});

test('each cable is drawn whole, from its box to its controller, and the end of a feeder into its gland', () => {
  const whole = (P, line, name) => { for (let i = 0; i < line.length; i++) assert.ok(P.some(p => dist(p, line[i]) < .045), `${name}: nothing at ${line[i]}`); };
  for (const b of BOXES) for (const id of b.lifts) { const P = cable(id), w = lineOf(cableOf(id)); assert.ok(P.length > 100, id); assert.ok(dist(w.line.at(-1), feedAt(id)) < .01, id); whole(P, w.line, id); }
  for (const b of BOXES) { const P = feeder(b); if (!b.gear) { assert.equal(P.length, 0); continue; } const w = lineOf(feederOf(b)), from = w.line.findLastIndex(p => p[2] < b.rise) + 1; assert.ok(from > 0 && P.length > 100); whole(P, w.line.slice(from), b.id); assert.ok(Math.min(...P.map(p => p[2])) < b.rise + .01); }
});

test('a plate above and below at every deck and at the roof; where nothing is passed, none', () => {
  const plates = (P, H, R, name) => { for (const h of H) for (const z of [h.z0, h.z1]) assert.ok(P.some(p => Math.abs(p[2] - z) < .003 && Math.abs(Math.hypot(p[0] - h.p[0], p[1] - h.p[1]) - R) < .003), `${name}: no plate at ${h.what}, ${z}`); };
  for (const b of BOXES) for (const id of b.lifts) { const H = holesOf(cableOf(id)); assert.equal(H.length, b.gear ? 0 : id === 'second' ? 2 : 1, id); plates(cable(id), H, .075, id); assert.equal(s.parts.filter(p => p.id.includes(`/feed-${id}-`)).length, H.length + 1); }
  for (const b of BOXES) if (b.gear) { const H = holesOf(feederOf(b)); assert.equal(H.length, 1, b.id); plates(feeder(b), H, .055, b.id); }
});

test('a cover lies over the cables where one walks to the first-class box, and no cable runs through it', () => {
  for (const b of BOXES) { const c = coverOf(b), part = index.get(`ways/lift-${b.of}/floor-cover`); assert.equal(part !== undefined, !!c); if (!c) { assert.ok(!b.gear || b.of === 'second'); continue; }
    const tris = []; for (let i = 0; i < s.idx.length; i += 3) if (s.vpart[s.idx[i]] === part) tris.push([0, 1, 2].map(k => s.pos.slice(s.idx[i + k] * 3, s.idx[i + k] * 3 + 3)));
    assert.ok(tris.length > 50 && tris.length < 3000, `${tris.length} triangles`); const P = tris.flat(), low = Math.min(...P.map(p => p[2])), high = Math.max(...P.map(p => p[2])); assert.ok(high - floorAt(c.x1) < .12, `${high - floorAt(c.x1)} high`); for (const p of P) assert.ok(p[2] > floorAt(p[0]) - .009 /* the end plate is level, the deck has sheer */, `under the floor at ${p}`); assert.ok(low < floorAt(c.x1) + .001);
    const sub = (a, b) => a.map((v, k) => v - b[k]), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const hits = (o, d) => tris.some(([A, B, C]) => { const e = sub(B, A), f = sub(C, A), p = cr(d, f), det = dot(e, p); if (Math.abs(det) < 1e-12) return false; const t = sub(o, A), u = dot(t, p) / det, q = cr(t, e), v = dot(d, q) / det, l = dot(f, q) / det; return u >= 0 && v >= 0 && u + v <= 1 && l >= 0 && l <= 1; });
    for (const id of b.lifts) { const w = lineOf(cableOf(id)), r = L.get(cableOf(id)).strand; let over = 0;
      for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], d = sub(w.line[i], a); for (const o of [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r / 2], [0, 0, -r / 2]]) assert.ok(!hits(a.map((v, k) => v + o[k]), d), `${id} runs through the cover near ${a}`);
        // Covered from the wall to where it turns off.
        const m = a.map((v, k) => v + d[k] / 2); if (Math.abs(d[1]) > .3) { over++; for (const t of [.05, .5, .95]) assert.ok(hits(a.map((v, k) => v + d[k] * t), [0, 0, .06]), `${id} lies open at ${m}`); } }
      assert.ok(over, id); } }
});

test('box, cables and feeder stay clear of machine, ropes, weight and car over the whole way', async () => {
  const cut = (a, b, lo, hi) => { let t0 = 0, t1 = 1; for (let k = 0; k < 3; k++) { const d = b[k] - a[k]; if (Math.abs(d) < 1e-9) { if (a[k] < lo[k] || a[k] > hi[k]) return false; continue; } const u = (lo[k] - a[k]) / d, v = (hi[k] - a[k]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 <= t1; };
  for (const b of BOXES) { const runs = [...b.lifts.map(cableOf), ...b.gear ? [feederOf(b)] : []], e = L.get(b.id), half = b.turn === Math.PI ? [CASE.d / 2 + .09, CASE.w / 2] : [CASE.w / 2, CASE.d / 2 + .09], solid = [[e.at[0] - half[0], e.at[1] - half[1], e.at[2] + CASE.head - CASE.h], [e.at[0] + half[0], e.at[1] + half[1], e.at[2] + CASE.head]];
    for (const id of b.lifts) { const q = lift(id), {mesh, works} = await meshOf(id), [x, y, z, t] = q.place, c = Math.cos(t), n = Math.sin(t), ship = p => [x + p[0] * c - p[1] * n, y + p[0] * n + p[1] * c, z + p[2]];
      const segs = runs.flatMap(run => { const w = lineOf(run), r = L.get(run).strand, own = run === cableOf(id); return w.line.slice(1).map((p, i) => [w.line[i], p, r, own && w.along[i + 1] > w.length - .12]).filter(([a, p, , end]) => !end && Math.max(a[2], p[2]) > (b.gear ? b.rise : 0)); });
      // Everything that moves is seen at rest, at the ends of its way and half way.
      const drive = works.drives.main, Ts = [0, .25, .5, .75, 1].map(f => (drive.from ?? 0) + ((drive.to ?? works.end ?? drive.rest) - (drive.from ?? 0)) * f); let hits = 0;
      for (const at of Ts) { const pose = works.pose(works.at(at)), M = [STILL, ...works.names.map(k => pose[k])]; for (let i = 0; i < mesh.idx.length; i += 3) { const T = [0, 1, 2].map(k => { const v = mesh.idx[i + k]; return ship(through(M[mesh.leaf[v] ?? 0], mesh.pos.slice(v * 3, v * 3 + 3))); }), lo = [0, 1, 2].map(k => Math.min(T[0][k], T[1][k], T[2][k])), hi = [0, 1, 2].map(k => Math.max(T[0][k], T[1][k], T[2][k]));
        if ([0, 1, 2].every(k => lo[k] < solid[1][k] && hi[k] > solid[0][k])) hits++; for (const [a, p, r] of segs) if (cut(a, p, lo.map(v => v - r), hi.map(v => v + r))) hits++; } }
      assert.equal(hits, 0, `${id}: ${hits} pieces of the lift in the way of box or cable`);
      // The car itself, from the lowest landing to the highest.
      const half2 = Math.abs(n) > .5 ? [q.car.broad / 2, q.car.long / 2] : [q.car.long / 2, q.car.broad / 2], m = ship([q.car.cu, q.car.cv, 0]); for (const [a, p, r] of segs) assert.ok(!cut(a, p, [m[0] - half2[0] - r, m[1] - half2[1] - r, z + q.low], [m[0] + half2[0] + r, m[1] + half2[1] + r, z + q.high + q.car.high]), `${id}: a cable in the way of the car`); }
  }
});
