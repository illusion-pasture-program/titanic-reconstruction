// The owner's second walk, forward: rails, strings, hatches, side lights and beams (notes 152 to 172). The makers are
// shared by the whole ship, so every stair, hatch, light and beam is looked at, not the places of the notes alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {plan, deckZ, headAt, roomOf, stripsAt} from '../fresh/ship/plan.mjs';
import * as rails from '../fresh/ship/ways-rails.mjs';
import {stringLine, twoFaces} from '../fresh/ship/cabins.mjs';
import {casingWalls} from '../fresh/ship/casings.mjs';
import hatches, {COVERS, below, cleats, kinds} from '../fresh/ship/hatches.mjs';
import {beamsOver, placeOver, rimOf} from '../fresh/ship/bare-steel.mjs';
import {over} from '../fresh/ship/overhead.mjs';
import {drawKnee, kneeHeads, seat, seatPlate, gapOf} from '../fresh/ship/lights-inside.mjs';
import {CROSS} from '../fresh/ship/crew-fore-plan.mjs';
import openingFrames from '../fresh/ship/opening-frames.mjs';
import {check} from '../fresh/ship/rules.mjs';
import * as spirals from '../fresh/ship/rooms/firemen-spirals.mjs';
import {UNDER_STAIRS, shape, underStairs} from '../fresh/ship/under-stairs.mjs';

const crew = plan.runs.filter(r => rails.steel(r) && r.c && !r.drawn), dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const LEVELS = ['lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A'];

test('every end of a well rail stands on a post or goes into a wall', () => {
  const bad = []; let n = 0;
  for (const r of crew) for (const t of rails.pieces(r)) for (const k of [0, 1]) if (t.wall[k]) {
    n++; const [p, q] = k ? [t.p, t.q] : [t.q, t.p], l = dist(p, q), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], back = [q[0] - u[0] * .1, q[1] - u[1] * .1], gap = rails.faceNear(r.to, back, u, .5);
    if (gap === null || Math.abs(gap - .1) > .05) bad.push(`${r.id} ${q.map(v => v.toFixed(2))} ${gap}`);
  }
  assert.ok(n > 5); assert.deepEqual(bad.filter(b => !/stores-d/.test(b)), []); // stores-d: the front of the lift's shaft takes it, ways-lifts.mjs
});

test('every hand rail is held at its foot, along its way and at its head', () => {
  const bad = []; let n = 0;
  for (const r of crew) for (const f of r.c.flights) for (const k of [-1, 1]) {
    const h = rails.holds(r, f, k); if (!h) continue; n++;
    if (h.head.wall !== undefined) { if (!(h.head.wall > 0 && h.head.wall < .45)) bad.push(r.id + ': its head is ' + h.head.wall + ' from the wall'); }
    else if (h.head.edge !== undefined) { // on the post of the rail round the opening, or on one of its own
      const at = h.world(h.head.x, h.head.edge); if (!h.head.post && !rails.pieces(r).some(t => [t.p, t.q].some((p, i) => !t.wall[i] && dist(p, at) < .03))) bad.push(r.id + ': no post under its head');
    } else if (!h.head.string) bad.push(r.id + ' has nothing at its head');
    if (Math.hypot(h.L, h.H) > 2.8 && !h.mid.length && !/^ash-/.test(r.id)) bad.push(r.id + ' has nothing on its way'); // step ladders have their own stanchions
  }
  assert.ok(n > 20, n + ' rails'); assert.deepEqual(bad, []);
});

test('the strings of a stair begin on the lower deck and end at the upper one', () => {
  for (const r of plan.runs.filter(r => r.c)) for (const f of r.c.flights) {
    const L = dist(f.start, f.finish), H = f.hi - f.lo; if (L < .1 || !(f.n ?? r.n)) continue;
    const z = stringLine({L, H, up: H / (f.n ?? r.n)}).flat(3).filter(Number.isFinite); assert.ok(z.length, r.id);
  }
  const S = stringLine({L: 2.2, H: 2.75, up: .196}), P = S.ring ?? S, Z = P.map(p => p[1]); assert.ok(Math.abs(Math.min(...Z)) < .012, 'foot at ' + Math.min(...Z)); assert.ok(Math.max(...Z) > 2.75 && Math.max(...Z) < 2.80, 'head at ' + Math.max(...Z));
});

test('round each spiral stair of the firemen: no white tube, and a rail with its gap where one steps off', () => {
  assert.equal(spirals.wells().length, 8); const R = spirals.rounds(); assert.deepEqual(R.map(o => o.deck), ['G', 'F', 'E', 'D']);
  for (const d of ['G', 'F', 'E', 'D']) assert.equal(casingWalls(d, {bare: true}).filter(w => /bow stairs/.test(w.name)).length, 0, d);
  for (const o of R) {
    assert.ok(o.gap > .6 && o.gap < 1.05, `${o.deck}: ${o.gap}`); assert.ok(o.r > o.well && o.r < o.well + .1);
    const way = (((o.up + o.down) / 2) % 360 + 360) % 360; assert.ok(Math.abs(way - 180) < 30, `${o.deck}: the way out is aft, not at ${way}`); assert.ok(o.sweep / o.n * Math.PI / 180 * o.r < .27, 'bars no farther apart than in the picture');
  }
});
// Walk-2 note 152: "I find it hard to believe that they'd have these as two separate structures".
test('the rail of the steps and the rail round the well are one: they meet at a post on every deck, both ways', () => {
  const R = spirals.rounds(), F = spirals.flightRails(); assert.equal(F.length, 4); const H = spirals.RAIL.high;
  R.forEach((o, k) => { const end = F[k].line.at(-1); assert.ok(Math.abs(end[0] - o.down) < .01 && Math.abs(end[1] - o.r) < .001 && end[2] > o.z + .3 && end[2] <= o.z + H + .001, `${o.deck}, from below: ${end}`); const next = F[k + 1]?.line[0]; assert.equal(!next, o.head); if (next) assert.ok(Math.abs(next[0] - o.up) < .01 && Math.abs(next[1] - o.r) < .001 && next[2] > o.z + H - .1 && next[2] < o.z + 1.4, `${o.deck}, going up: ${next}`); });
  // No flight has a leap in its rail: at no place steeper than the climb to the post allows.
  for (const f of F) for (let i = 1; i < f.line.length; i++) { const [a, b] = [f.line[i - 1], f.line[i]]; assert.ok(b[2] >= a[2] - 1e-6 && b[2] - a[2] < .05, `${f.deck} at ${a[0]}`); }
  const s = new Ship(); s.part({id: 'x', parent: 'ship', name: 'x', evidence: 'x', status: 'inferred', material: 'steelWhite'}, g => { spirals.drawSpiral(g, 1); }); assert.ok(!s.placed.some(p => p.kind === 'ways/post'), 'no posts of another make'); assert.ok(s.pos.every(Number.isFinite));
});

test('the carlings seen round an opening are one part for each opening, whole and sound', () => {
  const s = new Ship(); s.part({id: 'ceilings', parent: 'ship', name: 'x', evidence: 'x', status: 'inferred', material: 'steelWhite'}); openingFrames(s); const P = s.parts.filter(p => p.id.startsWith('opening-frames/')); assert.ok(P.length > 20, P.length + ' openings');
  for (const p of P) { assert.ok(p.to > p.from, p.id); for (const k of [0, 1]) assert.ok(p.hi[k] - p.lo[k] < 12, `${p.id} is ${(p.hi[k] - p.lo[k]).toFixed(1)} long`); } assert.deepEqual(check(s).filter(t => t.startsWith('opening-frames')), []);
});

test('every deck that the profile gives a cover to a hatch has one, and no other', () => {
  const inner = plan.cargo.hatches.filter(h => !h.upper), have = new Set(below().map(h => h.path));
  assert.equal(have.size, 16);
  const open = inner.filter(h => !have.has(h.path)).map(h => h.path).sort(); // open trunks, and hatch 3 on the orlop, whose boards are ways/hatch-3
  assert.deepEqual(open, ['D/No. 1 hatch', 'E/No. 1 hatch', 'F/No. 1 hatch', 'orlop/No. 2 hatch', 'orlop/No. 3 hatch', ...['C', 'D', 'E', 'F'].flatMap(d => ['No. 4 port', 'No. 4 starboard', ...(d === 'C' ? [] : ['No. 5 hatch', 'No. 6 hatch'])].map(n => `${d}/${n}`))].sort());
  const s = new Ship(); kinds(s); hatches(s);
  for (const h of below()) {
    const at = cleats(h), side = at.filter(c => Math.abs(Math.cos(c.turn)) < .01 && c.y < (h.lo + h.hi) / 2).map(c => c.x).sort((a, b) => a - b); // Holms: at most 2 ft apart
    for (let i = 1; i < side.length; i++) assert.ok(side[i] - side[i - 1] <= .61, h.path); assert.ok(side.length > 2);
    const p = s.parts.find(p => p.id === `hatches/${h.d}-${h.name.replace(/\W+/g, '-')}`); assert.ok(p, h.path);
    if (h.trunk) assert.ok(casingWalls(h.d, {bare: true}).some(w => w.name === h.name), h.path + ' stands in a trunk'); else assert.ok(COVERS[h.name][h.d].head >= .28);
  }
});

test('the plating of a bare wall goes up to the ring of every side light', () => {
  let n = 0; const bad = [];
  for (const p of plan.ports) {
    const s = new Ship(), side = Math.sign(p.y), base = seat(p, true).at[1]; let ring = 0;
    s.part({id: 'x', parent: 'ship', name: 'x', evidence: 'x', status: 'inferred', material: 'steelWhite'}, g => { g.mat('steelWhite'); seatPlate(g, p, side, () => base, () => [0, -side, 0]); });
    const h = gapOf(p); let area = 0, full_ = 0;
    for (let i = 0; i < s.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => { const v = s.idx[i + k] * 3; return [s.pos[v], s.pos[v + 2]]; }), t = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); area += Math.abs(t) / 2; if (Math.abs(t) > 2e-5) { ring += Math.sign(t); full_++; } }
    const full = (h.b - h.a + .008) * (h.hi - h.lo + .008), q = seat(p, true), hole = full - area; n++;
    // What is left open is the hole under the ring: no less than half the square's inner circle, no more than all of it.
    if (!(hole > .02 && hole < q.plate[0] * 2 * (q.plate[2] - q.plate[1])) || ring * side !== full_) bad.push(`${p.d} ${p.x} ${q.L.pattern}: ${hole.toFixed(3)} of ${full.toFixed(3)}, ${ring}/${full_}`); // none turned over
  }
  assert.ok(n > 1200); assert.deepEqual(bad.slice(0, 12), []);
});

test('the edge of every beam knee looks into the room, not at the plate', () => {
  let n = 0; const bad = [];
  for (const side of [1, -1]) for (let x = 40; x < 240; x += .9144) {
    const s = new Ship(); s.part({id: 'x', parent: 'ship', name: 'x', evidence: 'x', status: 'inferred', material: 'steelWhite'}, g => { kneeHeads(g); g.mat('steelWhite'); drawKnee(g, {x, side, d: 'D', top: 21.5, edge: () => 9.3, out: () => 9.5}); });
    for (let i = 0; i < s.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(j => s.pos[3 * s.idx[i + k] + j])); if (Math.max(Math.abs(a[0] - b[0]), Math.abs(a[0] - c[0])) < 1e-4) continue;
      const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); n++; if (u[0] * w[1] - u[1] * w[0] > 1e-7 || (u[2] * w[0] - u[0] * w[2]) * side > 1e-7) bad.push(`${x.toFixed(1)} ${side}`); }
  }
  assert.ok(n > 3000); assert.deepEqual(bad.slice(0, 5), []);
});

test('the heads down a frame follow the frame where it leans', () => {
  for (const side of [1, -1]) {
    const s = new Ship(), edge = z => 9.3 + (z - 21.2) * .45; let n = 0;
    s.part({id: 'x', parent: 'ship', name: 'x', evidence: 'x', status: 'inferred', material: 'steelWhite'}, g => { kneeHeads(g); g.mat('steelWhite'); const put = g.put.bind(g); g.put = (kind, x, y, z, ...more) => { if (kind === 'steel/knee-head') { n++; const out = y * side - edge(z); assert.ok(Math.abs(out - .10) < .001, `${z}: ${out} from the edge`); } return put(kind, x, y, z, ...more); }; drawKnee(g, {x: 229, side, d: 'D', top: 21.5, edge, out: z => edge(z) + .25}); delete g.put; });
    assert.ok(n >= 5);
  }
});

test('a bent bar has no corner to be seen from 1 m', () => {
  for (const o of spirals.rounds()) { const t = o.sweep / Math.ceil(o.sweep / 2.5) / 2 * Math.PI / 180; assert.ok(o.r * (1 - Math.cos(t)) < .0006 && t < .025); }
  for (const f of spirals.flightRails()) for (let i = 1; i < f.line.length; i++) assert.ok(f.line[i][0] - f.line[i - 1][0] < 2.51);
});

test('a bare beam over a room at the ship\'s side goes on to its knee', () => {
  const bad = []; let n = 0;
  for (const d of LEVELS) { const all = over(d, -20, 290).beams;
    const mine = beamsOver(d); for (const b of mine) if (b.shows === 'bare' && b.R) { const o = all.find(o => o.id === b.id && o.x === b.x && o.y0 <= b.y0 + 1e-6 && o.y1 >= b.y1 - 1e-6); if (!o) continue;
      for (const [y, end, s] of [[b.y0, o.y0, 1], [b.y1, o.y1, -1]]) { if (mine.some(c => c !== b && c.id === b.id && c.x === b.x && (s > 0 ? c.y0 < b.y0 : c.y1 > b.y1))) continue; // a piece farther out
        const x = b.x + b.k * .045; let t = end; while (placeOver(d, x, t) === null && Math.abs(t - end) < 4) t += s * .05; if (placeOver(d, x, t) !== b.R || !rimOf(d, x, {R: null, a: Math.min(t, end), b: Math.max(t, end)})) continue; n++; if (Math.abs(y - end) > .01) bad.push(`${d} ${b.R.id} ${b.x} ends ${Math.abs(y - end).toFixed(2)} short`); } } }
  assert.ok(n > 1500, n + ' ends'); assert.deepEqual(bad, []);
});

test('a wall seen from both sides has a face of its own for each, not two in one plane', () => {
  for (const side of [1, -1]) for (const to of [1, -1]) {
    const s = new Ship(), rows = [7, 7.5, 8].map(y => [18, 19, 20].map(z => [230, side * y, z])); let g;
    s.part({id: 'x', parent: 'ship', name: 'x', evidence: 'x', status: 'inferred', material: 'steelWhite'}, h => { g = s; h.mat('steelWhite'); twoFaces(h, rows, to, (i, j) => [i, j]); });
    const seen = new Map(); for (let i = 0; i < g.pos.length; i += 3) { const n = Math.sign(g.nrm[i]), x = +g.pos[i].toFixed(4); seen.set(n, (seen.get(n) ?? new Set()).add(x)); }
    assert.deepEqual([...seen.get(to)], [230]); assert.deepEqual([...seen.get(-to)], [+(230 - to * .003).toFixed(4)]);
  }
});

test('no partition stands across the flight of a stair of the crew', () => {
  // The middle line of each flight, .15 in from its two ends, against the walls of the deck it starts from.
  const bad = [], turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (const r of crew) for (const f of r.c.flights) { const l = dist(f.start, f.finish), at = t => [0, 1].map(k => f.start[k] + (f.finish[k] - f.start[k]) * t / l), [a, b] = [at(.15), at(l - .15)];
    for (const w of plan.houses[r.from]?.walls ?? []) if (w.under !== r.id /* that one ends under the flight: next test */ && turn(a, b, w.p) * turn(a, b, w.q) < 0 && turn(w.p, w.q, a) * turn(w.p, w.q, b) < 0) bad.push(`${r.id}: ${w.room} ${w.p} to ${w.q}`); }
  assert.deepEqual(bad, []);
});

test('a room that runs on under a stair is as broad as on the plate, and its wall and boards stay below the flight', () => {
  const low = Object.entries(plan.houses).flatMap(([d, h]) => (h.walls ?? []).filter(w => w.under).map(w => ({d, w}))); assert.equal(low.length, UNDER_STAIRS.length);
  for (const U of UNDER_STAIRS) {
    const S = shape(U), r = plan.runs.find(r => r.id === U.run), f = r.c.flights[0], L = dist(f.start, f.finish), H = f.hi - f.lo, line = stringLine({L, H, up: H / Math.max(2, Math.round(H / .2)) /* as cabins.mjs draws it */}), w = low.find(l => l.w.under === U.run).w; assert.equal(w.p[0], U.wall); assert.equal(w.q[0], U.wall);
    // The boards touch the foot of the string and never rise into it, from the wall to the head of the flight.
    const [p, q] = [line[1], line[2]], string = x => { const u = Math.abs(x - f.start[0]); return f.lo + p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0]); };
    for (let t = 0; t <= 1; t += .1) { const x = U.wall + (f.finish[0] - U.wall) * t, gap = string(x) - S.low(x); assert.ok(gap > .015 && gap < .03, `${U.run} at ${x}: ${gap}`); }
    // Plate IV: 1.9 to 2.1 from the after wall. The bay beside the flight has full height and is wide enough to stand in.
    const R = roomOf(U.room), broad = U.wall - R.box[0]; assert.ok(broad > 1.9 && broad < 2.3, `${U.room} ${broad}`); assert.ok(Math.abs(S.y) - S.half - Math.abs(S.inner) > .9);
    const s = new Ship(); s.part({id: 'x', parent: 'ship', name: 'x', evidence: 'x', status: 'inferred', material: 'thirdBoards'}, g => underStairs(g, U));
    // Every face looks out of its own board, and nothing of it reaches the steps.
    for (let i = 0; i < s.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(j => s.pos[3 * s.idx[i + k] + j])), u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = [0, 1, 2].map(k => s.nrm[3 * s.idx[i] + k]); if (Math.hypot(...n) > 1e-7) assert.ok(n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0, 'turned over'); }
  }
});

test('the passages of C are closed forward of the well', () => {
  for (const k of [1, -1]) { const W = plan.houses.C.walls.filter(w => w.p[0] === CROSS.x && w.q[0] === CROSS.x && Math.sign(w.p[1]) === k), len = W.reduce((t, w) => t + Math.abs(w.p[1] - w.q[1]), 0); assert.ok(Math.abs(len - (CROSS.out - CROSS.in)) < .001); assert.equal(W.filter(w => w.opening?.type === 'door').length, 1); assert.ok(plan.houses.C.leaves.some(l => l.x === CROSS.x && Math.sign(l.y) === k)); }
  void deckZ; void headAt; void stripsAt;
});
