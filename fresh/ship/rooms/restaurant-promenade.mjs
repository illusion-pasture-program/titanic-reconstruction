// The two private promenades of B, half-timbered. Port after Harland & Wolff H1731 (st0230,
// looking aft, camera of crew/photos/b-promenade.json, rms .4 dots), with st0380 and st0281 of
// the same room furnished; starboard after st0282 (looking aft through the doors), and for the
// rest the mirror of port: the plan gives both the same length, doors and windows.
//
// Every height in this file is over the laid floor, which is raised (promenade-windows.mjs).
// The beams are those of A deck, cased: overhead.mjs says how low they hang.
import {place, mix} from '../core.mjs';
import {itemsIn, roomOf} from '../plan.mjs';
import {turned} from '../door-back.mjs';
import {freeEdge} from '../free-edge.mjs';
import {RAISED} from '../promenade-windows.mjs';
import {flatOf, CASE} from '../overhead.mjs';
import {beamsIn, baysOf} from './steel-rooms.mjs';
import {PI, range, facesOf, sheet, face, rounded, plate, free, reveal} from './restaurant-lib.mjs';
import {besideWalls} from '../plant-room.mjs';
import {IVY} from './restaurant-things.mjs';

const H31 = 'H&W H1731 (st0230): Titanic’s port private promenade';
// One on every frame, 13 to 29 forward.
const BEAMS = beamsIn(140.68, 155.5, .04), BEAM = .125, PURLIN = 12.0;
// Plaster field of the ceiling, face and head of the rails, foot of the white fields (H1731).
const FIELD = 2.32, TOP = [2.01, 2.143], MID = [.84, .94], STRIP = [2.115, 2.195], POST = .12, PROUD = .032;
// Heaters by their middle: under the single panel forward and under the fourth of the five.
const HEAT = [150.20, 144.67], HOOD = 146.84;
// The room behind one cut corner of .32 m, which the plan has and H1731 has not: the after
// wall runs square to the side and a post stands in the corner.
function squared(id) {
  const r = roomOf(id), x = r.box[0], out = p => Math.abs(p[1]) > 13.7, cut = r.ring.filter(p => p[0] < x + .2 && Math.abs(p[1]) > 13), corner = cut.length === 2 && [x, cut.find(out)[1]]; if (!corner) return r;
  const walls = r.walls.filter(w => !(cut.includes(w.p) && cut.includes(w.q))).map(w => { const p = cut.includes(w.p) ? corner : w.p, q = cut.includes(w.q) ? corner : w.q, move = p === w.p ? 0 : Math.hypot(p[0] - w.p[0], p[1] - w.p[1]) * (out(w.p) && out(w.q) ? 1 : 0); return {...w, p, q, length: Math.hypot(q[0] - p[0], q[1] - p[1]), openings: w.openings.map(o => ({...o, a: o.a + move, b: o.b + move}))}; });
  return {...r, walls, ring: walls.map(w => w.p)};
}
const isShell = w => Math.abs(w.p[1]) > 13.5 && Math.abs(w.q[1]) > 13.5, isEnd = w => Math.abs(w.p[0] - w.q[0]) < .1;

export function promenades(s, ids) {
  ids.forEach((id, k) => {
    const port = k === 0, sg = port ? 1 : -1, F = facesOf(id, w => Math.abs(w.p[1]) > 13.7 && Math.abs(w.q[1]) > 13.7 ? .19 : .05, squared(id)), base = 'restaurant/promenade-' + (port ? 'port' : 'starboard');
    const at = (x, y, up) => F.at(x, y, RAISED + up), foot = flatOf(id) - CASE - RAISED;
    // Walls in the same terms: their foot on the raised floor, their openings counted from it.
    const walls = F.walls.map(w => ({...w, m: {...w.m, o: [w.m.o[0], w.m.o[1], w.m.o[2] + RAISED]}, ops: w.ops.map(o => ({...o, lo: Math.max(0, o.lo - RAISED), hi: o.hi - RAISED}))}));
    const P = (n, o) => ({parent: base, status: 'photograph', evidence: port ? H31 : 'H&W st0282; ' + H31, material: 'restTimber', id: base + '-' + n, ...o});
    s.part({id: base, name: port ? 'Private promenade, port' : 'Private promenade, starboard', parent: 'restaurant', material: 'restTimber', evidence: 'General arrangement, B deck', status: 'measured'});
    s.part(P('deck', {name: 'Laid deck', material: 'teakDeck', note: 'A raised floor, 9 in over the deck of B. That it is raised is read from the heights of beams, doors and windows; how it is borne is not known'}), g => floor(g, F, at, sg));
    s.part(P('ceiling', {name: 'Plaster and beams of the ceiling', material: 'restPlaster', note: 'One cased beam to each frame, each bay a coffer'}), g => ceiling(g, F, at, foot, sg));
    s.part(P('walls', {name: 'Half-timbering', note: port ? undefined : 'Mirrors the port side with its own openings'}), g => { for (const w of walls) g.at(w.m, () => isShell(w) ? side(g, w) : isEnd(w) ? end(g, w) : inner(g, w, port)); });
    s.part(P('heaters', {name: 'Heaters', note: 'Two, in the places of H1731. That they are steam heaters, and what feeds them through the slotted casing, is inferred'}), g => { const w = walls.find(w => !isShell(w) && !isEnd(w)); g.at(w.m, () => { for (const x of HEAT) heater(g, Math.abs(x - w.p[0])); }); });
    // Inner row in every second bay, outer row in every fourth: nine lamps of H1731 by their
    // plates, within .16 of these places. Those forward of x 153 are behind the camera.
    s.part(P('lights', {name: 'Bare lamps', material: 'brass'}), g => { const X = baysOf(BEAMS[0], BEAMS.at(-1), BEAMS.slice(1, -1)).map(([a, b]) => (a + b) / 2); X.forEach((x, i) => { for (const [y, on] of [[11.0, i % 2 === 0], [12.74, i % 4 === 1]]) if (on) { g.put('restaurant/globe', ...at(x, sg * y, FIELD - .002)); g.lamp(at(x, sg * y, FIELD - .20), [1, .74, .46], 3.6, .05); } }); });
    s.part({id: base + '-seats', name: 'Cane furniture', parent: base, material: 'restCane', evidence: port ? H31 : 'General arrangement, B deck. Forms from ' + H31, status: port ? 'photograph' : 'measured', note: port ? 'Places from the photograph, taken before she was furnished for the voyage. The plan has a table with three chairs at the after end' : 'Places from the plan'}, g => {
      if (port) { for (const [n, x, y, a] of SEATS) { const set = g.put('restaurant/' + n, ...at(x, y, 0), a); if (n === 'planter') besideWalls(g, set, F.ring); } return; }
      for (const i of itemsIn(id)) { const p = at(i.x, i.y, 0), a = i.angle + PI / 2;
        if (i.kind === 'recliner') g.put('restaurant/recliner', ...p, a); else if (i.kind === 'wickerArm') g.put('restaurant/cane-arm', ...p, a); else if (i.kind === 'wickerSide') g.put('restaurant/cane-side', ...p, a); else if (i.kind === 'promTable') g.put('restaurant/deck-table', ...p, i.angle); else if (i.kind === 'plant') besideWalls(g, g.put('restaurant/planter', ...p, i.angle), F.ring); }
    });
    // H1731 shows no climbers on the port side; st0282 shows them thick on the
    // inner wall to starboard.
    if (!port) s.part({id: base + '-plants', name: 'Climbing plants', parent: base, material: 'restIvy', evidence: 'H&W st0282', status: 'photograph', note: 'Growth is placed by eye. The boxes at the foot are inferred'}, g => {
      const w = walls.find(w => !isShell(w) && !isEnd(w)), hot = HEAT.map(x => { const c = Math.abs(x - w.p[0]); return {a: c - .32, b: c + .32, lo: 0, hi: 1}; }); let k = 0;
      g.at(w.m, () => { for (const [a, b] of free(w.l, [...w.ops, ...hot].sort((p, q) => p.a - q.a), [.1, 1.95], .16)) { if (b - a < .75) continue; const n = Math.floor((b - a) / .75); for (let i = 0; i < n; i++) { const x = mix(a, b, (i + .5) / n); g.put('restaurant/flowerbox', x, .125, 0, 0, {scale: [(b - a) / n / .8 * .98, 1, 1]}); for (let z = .17; z < 1.8; z += .52) { k++; /* the last one stops under the beams */ g.put('restaurant/ivy', x + .12 * Math.sin(k * 2.3), .074, z, 0, {scale: [1.05 + .2 * Math.sin(k), 1.1, Math.min(.95, (foot - .02 - z) / IVY)]}); } } } });
    });
  });
}
// H1731: backs to the inner wall, feet straight outboard; one armchair before the after wall.
const SEATS = [['cane-arm', 151.1, 10.72, PI / 2], ['recliner', 149.5, 10.98, PI / 2], ['recliner', 147.9, 10.98, PI / 2], ['cane-arm', 146.8, 10.72, PI / 2], ['recliner', 145.4, 10.98, PI / 2], ['cane-arm', 141.9, 12.0, 0], ['planter', 141.45, 10.75, 0], ['planter', 141.72, 13.02, PI / 6]];

// --- floor --------------------------------------------------------------------
// Planks, an open seam, then along the dado a flat strip with one row of slots. The slots end
// at the hood; abaft it the strip is whole. They let the water into a gutter under the floor.
function floor(g, F, at, sg) {
  const x0 = 140.62, x1 = 155.51, Y = y => sg * y, lane = (a, b, up, from = x0, to = x1) => g.fill(sg > 0 ? [[from, Y(a)], [to, Y(a)], [to, Y(b)], [from, Y(b)]] : [[from, Y(b)], [to, Y(b)], [to, Y(a)], [from, Y(a)]], ([x, y]) => at(x, y, up), {step: .5, uv: ([x, y]) => [y, x]});
  g.fill(F.ring, ([x, y]) => at(x, y, 0), {step: .45, uv: ([x, y]) => [y, x]});
  g.mat('soot'); lane(13.402, 13.417, .002); g.mat('teakDeck'); lane(13.42, 13.53, .004);
  g.mat('soot'); for (let x = HOOD + .10; x < x1 - .1; x += .075) lane(13.460, 13.492, .006, x, x + .022);
  // The hood, seen in H1731 with its light round edge towards the camera.
  const q = [[13.55, 0], [13.43, 0], [13.43, .13], ...range(0, PI / 2, 6).slice(1).map(t => [13.55 - .12 * Math.cos(t), .13 + .105 * Math.sin(t)])], a = HOOD - .22;
  g.mat('restCream'); g.loft(q.slice(1).map(([y, z]) => [at(HOOD, Y(y), z), at(a, Y(y), z)]), {both: true});
  g.fill(q, ([y, z]) => at(a, Y(y), z), {flip: true, step: .06}); g.mat('dark'); g.fill(q, ([y, z]) => at(HOOD - .004, Y(y), z), {step: .06});
}

// --- ceiling --------------------------------------------------------------------
function ceiling(g, F, at, foot, sg) {
  const D = FIELD - foot, y0 = 10.10, y1 = 13.585, bays = baysOf(140.62, 155.51, BEAMS), Y = y => sg * y;
  g.fill(F.ring, ([x, y]) => at(x, y, FIELD), {flip: true, step: .45});
  // Case of a beam: cover board, two beads, plain cheek, soffit (H1731, beams 1 and 2).
  const B = (p, q, w = BEAM) => { const h = w / 2; g.mould([[-h - .050, 0], [-h - .048, -.026], [-h - .034, -.030], [-h - .030, -.042], [-h - .018, -.046], [-h - .014, -.060], [-h, -.066], [-h, -D + .008], [-h + .008, -D], [h - .008, -D], [h, -D + .008], [h, -.066], [h + .014, -.060], [h + .018, -.046], [h + .030, -.042], [h + .034, -.030], [h + .048, -.026], [h + .050, 0]], [p, q], {step: .16}); };
  const row = (a, b, up, mat) => { g.mat(mat); for (const [p, q] of bays) if (q - p > .03) g.fill(sg > 0 ? [[p, Y(a)], [q, Y(a)], [q, Y(b)], [p, Y(b)]] : [[p, Y(b)], [q, Y(b)], [q, Y(a)], [p, Y(a)]], ([x, y]) => at(x, y, up), {flip: true, step: .4}); };
  g.mat('restTimber'); const c = BEAM / 2 - .002;
  for (const x of BEAMS) B(at(x, Y(y0), FIELD), at(x, Y(y1), FIELD));
  // Between the beams: the fore and aft one, and half a beam along both walls. The room edge
  // of the inner one stands .20 from the wall, and plaster goes on under it to its edge; the
  // outer one fills the corner: her plaster ends at y 13.47 in the second and third bay.
  for (const [p, q] of bays) { const a = p > 140.7 ? p + c : p, b = q < 155.45 ? q - c : q; if (b - a < .2) continue; for (const [y, w] of [[PURLIN, .10], [10.24, .10], [13.57, .10]]) B(at(a, Y(y), FIELD), at(b, Y(y), FIELD), w); }
  row(y0 - .006, 10.286, foot - .004, 'restPlaster');
  // Brackets at the ship's side, under every second beam: lit edges in H1731 under the 1st, 3rd,
  // 4th or 5th, 7th and 9th it shows, of which the first is on 25F. Forward of that, inferred.
  const X = BEAMS.filter((_, i) => (BEAMS.length - 1 - i) % 2 === 0), e = 13.588;
  const f = [[0, -.19], [-.022, -.19], [-.05, -.145], [-.11, -.100], [-.17, -.072], [-.208, -.048], [-.230, -.032], [-.232, 0], [0, 0]].map(([u, v]) => [Y(e + u), foot + v]);
  g.mat('restTimber'); for (const x of X) { for (const s of [-1, 1]) g.fill(f, ([y, z]) => at(x + s * .03, y, z), {flip: s < 0, step: .06}); g.loft(f.slice(0, 8).map(([y, z]) => [at(x - .03, y, z), at(x + .03, y, z)]), {both: true}); }
}

// --- boards ------------------------------------------------------------------------
const box = (g, x0, z0, x1, z1, t = PROUD, y = 0) => x1 - x0 > .004 && z1 - z0 > .004 && g.box([x0, y, z0], [x1, y + t, z1], {bevel: .004, skip: '-y', grain: z1 - z0 > x1 - x0 ? 2 : 0});
// A board sawn to a shape: its face and its square edge. Up the left side and over.
function slab(g, pts, t = .022) { plate(g, pts, t); const c = [...pts, pts[0]]; g.loft([c.map(([x, z]) => [x, 0, z]), c.map(([x, z]) => [x, t, z])], {both: true}); }
const flipped = (pts, c) => pts.map(([x, z]) => [2 * c - x, z]).reverse();
// Round heads, .022 across, with a light on each.
const bolt = (g, x, z, y = PROUD) => g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x, y, z], flip: false}, () => g.turn([[.011, 0], [.009, .006], [0, .009]], 6));
const bolts = (g, x, zs, y) => { for (const z of zs) for (const e of [-.035, .035]) bolt(g, x + e, z, y); };
function post(g, x, top = TOP[1], w = POST, z0 = 0) { g.mat('restTimber'); box(g, x - w / 2, z0, x + w / 2, top); bolts(g, x, [TOP[0] + .035, TOP[0] + .10, MID[0] + .02, MID[1] - .015].filter(z => z < top && z > z0)); bolt(g, x - .035, 1.46); if (z0 < .1) bolts(g, x, [.28, .07]); }
// Two braces from post to rail: straight above, cut in steps and hollows below, a light triangle
// left over each; and a bracket in each corner at the foot. Read on the panel beside the
// window of B-52, .95 broad: [from the post, under the rail].
const BRACE = [[0, -.435], [.035, -.39], [.075, -.345], [.125, -.32], [.125, -.29], [.17, -.26], [.225, -.21], [.25, -.16], [.28, -.125], [.325, -.095], [.375, -.085], [.375, -.055], [.41, -.055], [.41, 0], [.27, 0], [0, -.24]];
const CORNER = [[0, 0], [0, .21], [.03, .21], [.03, .165], [.05, .115], [.09, .075], [.15, .045], [.17, .04], [.17, .015], [.21, 0]];
function braced(g, u, v, z0 = MID[1], z1 = TOP[0]) {
  const c = (u + v) / 2, k = Math.min(1.05, (v - u) / .95), kz = Math.min(1, (z1 - z0) / 1.07), A = BRACE.map(([s, z]) => [u + s * k, z1 + z * kz]).reverse(), C = CORNER.map(([s, z]) => [u + s * k, z0 + z * kz]);
  g.mat('restDaub'); face(g, u, z0, v, z1, .002); g.mat('restTimber'); for (const p of [A, C]) { slab(g, p); slab(g, flipped(p, c)); }
  for (const s of [.30, .36]) for (const e of [-1, 1]) if (s === .30) bolt(g, c + e * (v - u) / 2 - e * s * k, z1 + .03, .022);
}
// The four cut corners of the end walls: [from the side, under the head].
const CUT = [[0, 0], [0, -.13], [.045, -.125], [.055, -.09], [.08, -.055], [.12, -.035], [.155, -.03], [.155, 0]];
function cut(g, u, v, z0 = MID[1], z1 = TOP[0]) {
  const c = (u + v) / 2, a = CUT.map(([s, z]) => [u + s, z1 + z]), b = CUT.map(([s, z]) => [u + s, z0 - z]).reverse();
  g.mat('restDaub'); face(g, u, z0, v, z1, .002); g.mat('restTimber'); for (const p of [a, b]) { slab(g, p); slab(g, flipped(p, c)); }
}
// Pebble-dash of the dado: a big round at the head with one step over it, a double curve below.
function pebble(g, u, v, z0 = .11, z1 = .825) {
  const c = (u + v) / 2, w = (v - u) / 2, r = Math.min(.29, w * .62), f = Math.min(.20, w * .44), R = [
    [w - f, z0], [w - f, z0 + .03], [w - f * .85, z0 + .075], [w - f * .5, z0 + .10], [w - f * .2, z0 + .13], [w - .035, z0 + .20], [w - .035, z0 + .235], [w, z0 + .235],
    ...range(0, PI / 2, 6).map(t => [w - r + r * Math.cos(t), z1 - .035 - .26 + .26 * Math.sin(t)]), [w - r, z1]];
  g.mat('restPebble'); plate(g, [...R.map(([x, z]) => [c - x, z]), ...R.map(([x, z]) => [c + x, z]).reverse()], .024);
}
// What lies behind the boards: plaster over the middle rail, timber under it.
const ground = (g, l, ops, top = TOP[1]) => { g.mat('restTimber'); sheet(g, l, MID[0], ops, {rows: [.1, .45]}); g.mat('restDaub'); g.at(place(0, 0, MID[0]), () => sheet(g, l, top - MID[0], ops.filter(o => o.hi > MID[0]).map(o => ({...o, lo: Math.max(0, o.lo - MID[0]), hi: o.hi - MID[0]})), {rows: [.1, .5, .9]})); };
const rails = (g, l, doors) => { g.mat('restTimber'); for (const [a, b] of free(l, doors, [0, 1], .0)) { box(g, a, MID[0], b, MID[1], .022); box(g, a, .02, b, .105, .026); } };

// --- the wall of the cabins ----------------------------------------------------------
function inner(g, w, port) {
  const l = w.l, doors = w.ops.filter(o => o.type === 'door'), wins = w.ops.filter(o => o.type !== 'door'), F = .055, U = x => Math.abs(x - w.p[0]); ground(g, l, w.ops);
  rails(g, l, doors); for (const [a, b] of [[0, l]]) box(g, a, TOP[0], b, TOP[1], .022); g.mat('restPlaster'); face(g, 0, TOP[1], l, 2.20, .001);
  for (const o of doors) { g.mat('restTimber'); box(g, o.a - .09, 0, o.a, TOP[0]); box(g, o.b, 0, o.b + .09, TOP[0]); box(g, o.a, o.hi, o.b, TOP[0], .024); suiteDoor(g, o); }
  // A post stands on each side of every window, and between two windows of a pair both.
  const at = wins.flatMap(o => [o.a - F - POST / 2 + .012, o.b + F + POST / 2 - .012]).concat([.05, l - .05]).filter(x => doors.every(o => x < o.a - .14 || x > o.b + .14)), posts = [...at];
  const taken = [...wins.map(o => ({...o, a: o.a - F, b: o.b + F})), ...doors.map(o => ({...o, a: o.a - .09, b: o.b + .09}))].sort((a, b) => a.a - b.a), hot = HEAT.map(U);
  for (const [p, q] of free(l, taken, [MID[1], TOP[0]])) {
    const a = at.find(x => x > p - .02 && x < p + POST) ?? p, b = at.findLast(x => x < q + .02 && x > q - POST) ?? q; if (b - a < .3) continue;
    // One frame space to a panel, near enough: .94 between the two pairs.
    const n = Math.max(1, Math.round((b - a) / .94)); for (let i = 1; i < n; i++) posts.push(mix(a, b, i / n));
    for (let i = 0; i < n; i++) { const has = x => at.includes(x) || (x !== a && x !== b), A = mix(a, b, i / n), B = mix(a, b, (i + 1) / n), u = A + (i || has(a) ? POST / 2 : 0), v = B - (i < n - 1 || has(b) ? POST / 2 : 0); braced(g, u, v); if (!hot.some(x => x > u && x < v)) pebble(g, u, v); }
  }
  for (const x of posts) post(g, x);
  for (const o of wins) { light(g, o); pebble(g, o.a - F + .01, o.b + F - .01); }
  // Casing with a ledge and upright slots, from one heater to the other. It is seen from
  // 149.7 to 148.4; how far it goes on behind the chairs is inferred.
  const [s, e] = [U(149.88), U(144.99)].sort((a, b) => a - b); g.mat('restTimber'); box(g, s, 0, e, .095, .085); box(g, s, .095, e, .117, .105); g.mat('soot'); for (let x = s + .06; x < e - .05; x += .062) face(g, x, .022, x + .038, .080, .0862);
  void port;
}
// Light of a cabin: flat white frame up to the rail, round only at the foot; in its head a low
// arch with level slats; two sashes with a broad pale rail where they meet.
function light(g, o) {
  const {a, b, lo, hi} = o, F = .055, t = .014, zb = lo - .06, d = .045; g.mat('restCream'); reveal(g, o, d);
  slab(g, [...rounded(a - F, zb, b + F, zb + .3, .055).filter(p => p[1] < lo - .001), [b + F, lo], [a - F, lo]].sort((p, q) => order(p, (a + b) / 2, lo) - order(q, (a + b) / 2, lo)), t);
  box(g, a - F, lo, a, TOP[0], t); box(g, b, lo, b + F, TOP[0], t); box(g, a, hi, b, TOP[0], t);
  const c = (a + b) / 2, r = (b - a) / 2 - .012, z = hi + .022, h = .10, arc = range(PI, 0, 14).map(k => [c + r * Math.cos(k), t, z + h * Math.sin(k)]); g.mould([[.005, 0], [.003, .006], [-.003, .006], [-.005, 0]], arc, {up: [0, 1, 0]});
  for (const [i, q] of [.012, .036, .060].entries()) { const s = r * Math.sqrt(1 - ((q + .008) / h) ** 2) - .012; g.box([c - s, t, z + q], [c + s, t + .006 + .001 * i, z + q + .012], {bevel: .003, skip: '-y'}); }
  g.mat('restTimber'); const Y = -d, m = lo + .36; for (const [p, q] of [[a, a + .016], [b - .016, b]]) g.box([p, Y, lo], [q, Y + .03, hi], {skip: '-y'}); g.box([a, Y, lo], [b, Y + .032, lo + .02], {skip: '-y'}); g.box([a, Y, hi - .016], [b, Y + .03, hi], {skip: '-y'});
  g.box([a + .016, Y, m], [b - .016, Y + .026, m + .078], {skip: '-y', bevel: .003}); g.mat('glass'); for (const [p, q] of [[lo + .02, m], [m + .078, hi - .016]]) g.quad([a + .016, Y + .010, p], [b - a - .032, 0, 0], [0, 0, q - p]);
}
// Order of points round a foot board: from its upper left corner down, along and up.
const order = ([x, z], c, top) => { const t = Math.atan2(top + .02 - z, c - x); return t < 0 ? t + 2 * PI : t; };
// Leaf between suite and promenade, st0281: a tall panel of rough light stuff, a narrow
// plain one under it, a third at the foot.
function suiteDoor(g, o) {
  const d = .05, Y = -d, T = .026, {a, b, hi} = o, s = .085, bx = {bevel: .003, skip: '-y'}; g.mat('restTimber'); reveal(g, o, d); step(g, o);
  g.leaf([a, Y], [b, Y], '', () => { const l = a + .004, r = b - .004, R = [[.008, .11], [.52, .60], [.76, .84], [hi - .09, hi - .004]]; g.mat('restTimber'); g.box([l, Y, .008], [l + s, Y + T, hi - .004], bx); g.box([r - s, Y, .008], [r, Y + T, hi - .004], bx); for (const [u, v] of R) g.box([l + s, Y, u], [r - s, Y + T, v], bx);
    for (const [i, m] of ['restDaub', 'restTimber', 'restDaub'].entries()) { g.mat(m); face(g, l + s, R[i][1], r - s, R[i + 1][0], Y + .010); } knob(g, freeEdge(g, a, b, Y) === a ? l + .045 : r - .045, Y + T); });
}
const knob = (g, x, y) => { g.mat('restCream'); g.at(place(x, y, .88), () => g.tube([[0, 0, 0], [0, .03, 0], [0, .052, 0]], t => t < .4 ? .010 : .024, 8, {caps: true})); };
// The step from the deck up to the raised floor lies in the opening.
const step = (g, o) => { g.mat('teakDeck'); g.box([o.a, -.044, -RAISED], [o.b, .012, .002], {bevel: .004}); };

// --- forward and after wall ------------------------------------------------------------
function end(g, w) {
  const l = w.l, doors = w.ops.filter(o => o.type === 'door'), C = .085; ground(g, l, w.ops, FIELD); rails(g, l, doors);
  g.mat('restTimber'); box(g, 0, TOP[0], l, STRIP[0], .022); box(g, 0, STRIP[1], l, FIELD, .022); for (const o of doors) box(g, o.a - C, o.hi, o.b + C, STRIP[1], .024);
  for (const [p, q] of free(l, doors.map(o => ({...o, a: o.a - C, b: o.b + C})), [0, 2])) {
    const a = p < .01 ? .065 : p - POST / 2 + .02, b = q > l - .01 ? l - .07 : q + POST / 2 - .02, n = doors.length ? 1 : Math.max(1, Math.round((b - a) / .84)), first = p < .01 ? 0 : 1, last = q > l - .01 ? n : n - 1;
    for (let i = first; i <= last; i++) post(g, mix(a, b, i / n), STRIP[1]);
    for (let i = 0; i < n; i++) { const u = mix(a, b, i / n) + POST / 2, v = mix(a, b, (i + 1) / n) - POST / 2; cut(g, u, v); pebble(g, u, v);
      g.mat('restPlaster'); face(g, u, STRIP[0], v, STRIP[1], .003); g.mat('restTimber'); const inboard = Math.abs(w.p[1]) < Math.abs(w.q[1]) ? 2 / 3 : 1 / 3, x = mix(u, v, inboard); box(g, x - .008, STRIP[0], x + .008, STRIP[1], .012); }
  }
  for (const o of doors) { g.mat('restTimber'); box(g, o.a - C, 0, o.a, o.hi + .01, .04); box(g, o.b, 0, o.b + C, o.hi + .01, .04); reveal(g, o, .05); step(g, o); for (const k of [0, 1]) deckLeaf(g, mix(o.a, o.b, k / 2) + .004, mix(o.a, o.b, (k + 1) / 2) - .004, o.hi, k); }
}
// One of the pair, st0282: a clear lozenge in a frame of one piece with the bars, four panes
// round it, two of hammered glass below. Sizes over a leaf .61 broad.
function deckLeaf(g, a, b, hi, k) {
  const s = .095, Y = -.05, T = .026, c = (a + b) / 2, z = 1.31, bx = {bevel: .003, skip: '-y'};
  const half = back => {
    g.mat('restTimber'); g.box([a, Y, .008], [a + s, Y + T, hi - .004], bx); g.box([b - s, Y, .008], [b, Y + T, hi - .004], bx); for (const [u, v] of [[.008, .21], [.80, .91], [hi - .10, hi - .004]]) g.box([a + s, Y, u], [b - s, Y + T, v], bx);
    g.box([c - .038, Y, .21], [c + .038, Y + T, .80], bx);
    const I = [[-.058, 0], [0, .155], [.058, 0], [0, -.155]], O = [[-.13, 0], [0, .30], [.13, 0], [0, -.30]]; g.at(place(0, Y + .004, 0), () => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; slab(g, [O[i], O[j], I[j], I[i]].map(([x, v]) => [c + x, z + v]), T - .004); } });
    for (const [p, q] of [[a + s, c - .115], [c + .115, b - s]]) g.box([p, Y, z - .038], [q, Y + T, z + .038], bx); for (const [p, q] of [[.91, z - .255], [z + .255, hi - .10]]) g.box([c - .035, Y, p], [c + .035, Y + T, q], bx);
    g.mat('restObscure'); face(g, a + s, .21, b - s, .80, Y + .008); g.mat('glass'); g.quad([a + s, Y + .008, .91], [b - a - 2 * s, 0, 0], [0, 0, hi - 1.01]); if (k) knob(g, back ? b - .045 : a + .045, Y + T);
  };
  g.leaf([a, Y], [b, Y], 'ab'[k], () => { half(false); turned(g, a, b, Y, () => half(true)); }); // one sees both sides of it
}

// --- the ship's side --------------------------------------------------------------------
// Window after window, each clear from sill to head, in a splayed white lining: H1731 has it
// .90 broad in the room where the hole in the side is .78. Between two a pier of plain board with a
// narrower strip on its after edge and a stopped hollow down its face. The holes stand where
// side.mjs has them from outside; from here they read about .1 lower (board #2723).
const SPLAY = {side: .06, foot: .09, deep: .15};
function side(g, w) {
  const l = w.l, L = w.ops.map(o => ({...o, a: o.a - SPLAY.side, b: o.b + SPLAY.side, lo: o.lo - SPLAY.foot})), sill = Math.min(...L.map(o => o.lo)), head = Math.max(...L.map(o => o.hi)), r1 = Math.max(TOP[0], head + .05), s1 = Math.max(2.10, r1 + .06);
  g.mat('restPebble'); sheet(g, l, .815, [], {rows: [.1, .45]}); g.mat('restTimber'); g.at(place(0, 0, .815), () => sheet(g, l, FIELD - .815, L.map(o => ({...o, lo: o.lo - .815, hi: o.hi - .815})), {rows: [.1, .6, 1.1]}));
  // Deep rail with its joint, uprights under it.
  box(g, 0, .815, l, .8895, .034); box(g, 0, .8905, l, sill, .034); box(g, 0, 0, l, .09, .03); const n = Math.round(l / .305); for (let i = 0; i <= n; i++) { const x = mix(.03, l - .03, i / n); box(g, x - .03, .09, x + .03, .815, .028); }
  box(g, 0, head, l, r1, .024); box(g, 0, s1, l, FIELD, .024); const aft = w.p[0] < w.q[0] ? -1 : 1; // side of the wall that lies aft
  for (const [a, b] of free(l, L, [sill, head])) {
    if (b - a > 1) { const m = Math.max(1, Math.round((b - a) / 1)); for (let i = 0; i <= m; i++) post(g, mix(a + POST / 2, b - POST / 2, i / m), r1, POST, sill); for (let i = 0; i < m; i++) braced(g, mix(a + POST / 2, b - POST / 2, i / m) + POST / 2, mix(a + POST / 2, b - POST / 2, (i + 1) / m) - POST / 2, sill, head); continue; }
    const e = Math.min(.10, (b - a) / 3), [p, q] = aft < 0 ? [a + e, b] : [a, b - e], [u, v] = aft < 0 ? [a, a + e] : [b - e, b], c = (p + q) / 2; g.mat('restTimber'); box(g, p + .002, sill, q, s1); box(g, u, sill, v - .002, s1, .020);
    if (q - p > .2) { g.mat('dark'); plate(g, rounded(c - .014, 1.10, c + .014, 1.80, .0135), PROUD + .001); g.mat('restTimber'); } for (const z of [sill + .03, sill + .10, head + .02]) for (const x of [p + .04, q - .04]) bolt(g, x, z);
  }
  for (const [i, o] of L.entries()) {
    const h = w.ops[i], Y = -SPLAY.deep; g.mat('restPlaster'); face(g, o.a + .01, r1, o.b - .01, s1, .003);
    const near = [[o.a, o.lo], [o.a, o.hi], [o.b, o.hi], [o.b, o.lo], [o.a, o.lo]].map(([x, z]) => [x, 0, z]), far = [[h.a, h.lo], [h.a, h.hi], [h.b, h.hi], [h.b, h.lo], [h.a, h.lo]].map(([x, z]) => [x, Y, z]);
    g.mat('restCream'); for (let k = 0; k < 4; k++) g.loft([[near[k], near[k + 1]], [far[k], far[k + 1]]], {both: true});
    for (const [p, q] of [[h.a, h.a + .035], [h.b - .035, h.b]]) g.box([p, Y, h.lo], [q, Y + .03, h.hi], {skip: '-y'}); for (const [p, q] of [[h.lo, h.lo + .035], [h.hi - .035, h.hi]]) g.box([h.a, Y, p], [h.b, Y + .03, q], {skip: '-y'}); g.mat('glass'); g.quad([h.a + .03, Y + .012, h.lo + .03], [h.b - h.a - .06, 0, 0], [0, 0, h.hi - h.lo - .06]);
  }
}

// --- heater -------------------------------------------------------------------------------
// Case about .60 broad with a flaring cap, a stud at each corner, a pale grille of close links;
// behind it a plain plate with round shoulders up over the rail. Until its maker has made it.
function heater(g, c) {
  const W = .29, D = .16, u = c - W, v = c + W; g.mat('restTimber'); plate(g, [[u - .02, .5], ...rounded(u - .02, .5, v + .02, .955, .05).filter(p => p[1] > .8), [v + .02, .5]], .036);
  g.box([u, 0, 0], [v, D - .02, .80], {bevel: .006, skip: '-y'}); g.mould([[0, .80], [.012, .806], [.020, .825], [.032, .835], [.034, .85], [0, .852]], [[v, 0, 0], [v, D - .02, 0], [u, D - .02, 0], [u, 0, 0]]); g.quad([u - .034, 0, .851], [2 * W + .068, 0, 0], [0, D + .014, 0]);
  for (const x of [u + .012, v - .012]) g.at(place(x, D - .012, .851), () => g.turn([[.012, 0], [.014, .008], [.008, .014], [.012, .024], [0, .032]], 8));
  g.at(place(0, D - .02, 0), () => { for (const [p, q, r, s] of [[u + .02, .08, c - .19, .78], [c + .19, .08, v - .02, .78], [c - .19, .08, c + .19, .30], [c - .19, .73, c + .19, .78]]) g.box([p, 0, q], [r, .018, s], {bevel: .004, skip: '-y'});
    g.mat('soot'); face(g, c - .19, .30, c + .19, .73, .001); g.mat('restCream'); const n = 15, m = 17; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = mix(c - .19, c + .19, (i + .5) / n), z = mix(.30, .73, (j + .5) / m), k = (i + j) % 2; g.box(k ? [x - .012, .001, z - .0045] : [x - .0045, .001, z - .012], k ? [x + .012, .008, z + .0045] : [x + .0045, .008, z + .012], {skip: '-y'}); } });
}
