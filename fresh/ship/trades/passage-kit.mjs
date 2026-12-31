// Makers for the working passages: pressed steel wall, matchboard, riveted
// casing, doors, fittings, pipes. They take places and sizes, so the pattern
// of trades/passage.mjs can be carried on over the whole length of the way.
//
// A wall is drawn in a frame of its own: the viewer looks along +y, x runs to
// his right, the face is y = 0 and what stands out of it has y < 0. `floor(x)`
// gives the height of the deck there, so long walls follow the sheer.
import {readFileSync} from 'node:fs';
import {place, sub, add, mul, unit, cross} from '../core.mjs';
import {note} from '../rooms/machinery-joints.mjs';

export const S = JSON.parse(readFileSync(new URL('../../textures/passage.json', import.meta.url), 'utf8'));
const {wall: W, door: D, at: AT} = S;
export const HIGH = {wall: W.h / 1000, beam: 2.389, plate: 2.543, frame: 2.09, foot: .019};
const STEP = .36, H = Math.PI / 2, flat = () => 0;
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
// Same picture every time: a number from 0 to 1 for a place.
export const chance = (x, k = 0) => { const v = Math.sin(x * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

const uvOf = name => { const p = AT[name], [x0, y0, x1, y1] = p.box, [u0, u1] = p.u, [v0, v1] = p.v;
  return p.turn ? (x, y) => [u1 - (y - y0) / (y1 - y0) * (u1 - u0), v0 + (x - x0) / (x1 - x0) * (v1 - v0)] : (x, y) => [u0 + (x - x0) / (x1 - x0) * (u1 - u0), v0 + (y - y0) / (y1 - y0) * (v1 - v0)]; };
// Rectangle of a drawn piece, `box` in mm of its sheet, laid from (a, lo) to (b, hi).
function drawn(g, name, a, b, lo, hi, floor = flat, y = 0, box = AT[name].box, step = STEP) {
  const f = uvOf(name), l = Math.hypot(b - a, floor(b) - floor(a)), k = (box[2] - box[0]) / l, m = (box[3] - box[1]) / (hi - lo);
  g.mat(AT[name].layer); g.quad([a, y, floor(a) + lo], [b - a, 0, floor(b) - floor(a)], [0, 0, hi - lo], {step, uv: (s, t) => f(box[0] + s * k, box[1] + t * m)});
}
const face = (g, a, b, lo, hi, floor = flat, y = 0, o = {}) => { if (b - a > .002 && hi - lo > .002) g.quad([a, y, floor(a) + lo], [b - a, 0, floor(b) - floor(a)], [0, 0, hi - lo], {step: STEP, ...o}); };
// Turned work standing out of the wall. Profile [[radius, out], ...].
export const round = (g, x, y, z, line, n = 12) => g.at(place(x, y, z, -H, {tilt: H}), () => g.turn(line, n));
const pin = (g, x, y, z, r, h, n = 8) => round(g, x, y, z, [[r, 0], [r * .8, h * .7], [0, h]], n);

// Stretches of wall between the openings, and what is left over them.
function stretches(x0, x1, holes) {
  const out = []; let at = x0;
  for (const h of [...holes].sort((p, q) => p.a - q.a)) { if (h.b < x0 || h.a > x1) continue; if (h.a > at + .003) out.push([at, h.a]); at = Math.max(at, h.b); }
  if (x1 > at + .003) out.push([at, x1]);
  return out;
}
// Openings are {a, b, hi}: along the wall and up from the floor, frame and all.
// `back` draws the far side too, where the model has no wall behind.
function overDoors(g, x0, x1, holes, floor) { g.mat('passagePaint'); let done = x0; for (const h of [...holes].sort((p, q) => p.a - q.a)) { const a = Math.max(done, h.a), b = Math.min(x1, h.b); if (b > a) { face(g, a, b, h.hi, HIGH.wall, floor); done = b; } } } // two that overlap: once
function backs(g, back, holes, floor) {
  g.mat('passagePaint');
  for (const [a, b, y] of back) { for (const [p, q] of stretches(a, b, holes)) face(g, p, q, 0, HIGH.plate, floor, y, {back: true}); for (const h of holes) face(g, Math.max(a, h.a), Math.min(b, h.b), h.hi, HIGH.plate, floor, y, {back: true}); }
}

// Pressed steel: H1598.
// One mesh for each length between doors, so that the light runs through it. The
// sheet holds the lower half; the upper half is the same turned over. The
// margins of a panel, .165 below and .115 above, are kept by the rows.
const HALF = HIGH.wall / 2, TILE = W.pitch * W.of / 1000, EDGE = W.panel[1] / 1000, TOP = HIGH.wall - W.panel[3] / 1000;
const up = (t, edge) => t <= edge ? t / edge * EDGE : t <= .45 ? EDGE + (t - edge) / (.45 - edge) * (.45 - EDGE) : .45 + (t - .45) / (HALF - .45) * (TILE - .45);
const wallV = t => (t <= HALF ? up(t, EDGE) : up(HIGH.wall - t, TOP)) / TILE;
export function steelWall(g, x0, x1, {holes = [], floor = flat, back = [], scuffs = 0} = {}) {
  for (const [a, b] of stretches(x0, x1, holes)) {
    const l = b - a, n = Math.round(l / (W.pitch / 1000)), bare = n < 1 || l / Math.max(1, n) > .52 || l < .22, m = Math.max(1, n) / W.of / l;
    g.mat(bare ? 'passagePaint' : 'passageWall');
    g.fill([[a, 0], [b, 0], [b, HIGH.wall], [a, HIGH.wall]], ([x, t]) => [x, 0, floor(x) + t], {step: .2, rows: [.04, EDGE, .45, HALF, HIGH.wall - .45, HIGH.wall - TOP], uv: ([x, t]) => bare ? [x, t] : [(x - a) * m, wallV(t)]});
    if (scuffs) scuffed(g, a, b, floor, scuffs);
  }
  overDoors(g, x0, x1, holes, floor); backs(g, back, holes, floor);
}
// Where trolleys and boxes went by, at the height of the shin, knee and hip:
// short level rubs in the paint. She was days old: few. `n` to a metre.
export function scuffed(g, a, b, floor, n) {
  g.mat('passageRub');
  for (let i = 0; i < (b - a) * n; i++) { const r = k => chance(a + i * .731, k), x = a + .06 + (b - a - .2) * r(1), l = .025 + .10 * r(2) ** 2, h = [.31, .52, .84][Math.floor(r(3) ** 1.6 * 3)] + .07 * (r(4) - .5), w = .0012 + .0022 * r(5), s = .006 * (r(6) - .5); if (x + l < b) g.quad([x, -.0006, floor(x) + h], [l, 0, s], [0, 0, w], {step: 1}); }
}
// Painted matchboard: lot 2630.
export function boardWall(g, x0, x1, {holes = [], floor = flat, back = []} = {}) {
  g.mat('passageBoards'); for (const [a, b] of stretches(x0, x1, holes)) g.fill([[a, 0], [b, 0], [b, HIGH.wall], [a, HIGH.wall]], ([x, t]) => [x, 0, floor(x) + t], {step: .3, rows: [.04], uv: ([x, t]) => [x / .8, t / HIGH.wall]});
  for (const h of holes) if (h.b > x0 + .01 && h.a < x1 - .01) g.quad([Math.max(x0, h.a), 0, floor(h.a) + h.hi], [Math.min(x1, h.b) - Math.max(x0, h.a), 0, floor(h.b) - floor(h.a)], [0, 0, HIGH.wall - h.hi], {step: STEP, uv: (s, t) => [(h.a + s) / .8, (h.hi + t) / HIGH.wall]});
  backs(g, back, holes, floor);
}
// Riveted plating of a casing: strakes between laps, an angle along the foot.
export function plateWall(g, x0, x1, {holes = [], floor = flat, back = [], every = 1.83} = {}) {
  const w = .15, n = Math.max(1, Math.round((x1 - x0) / every)), laps = range(x0, x1, n).slice(1, -1).map(x => { const h = holes.find(h => x + w > h.a && x - w < h.b); return h ? (x < (h.a + h.b) / 2 ? h.a - w - .03 : h.b + .03) : x; });
  // Every other plate lies .010 before its neighbours, and holds both laps.
  const edges = [x0, ...laps.map((x, i) => i % 2 ? x + w : x), x1], T = .010;
  for (let i = 1; i < edges.length; i++) {
    const [a, b, y] = [edges[i - 1], edges[i], i % 2 ? 0 : -T], mine = holes.filter(h => h.b > a + .01 && h.a < b - .01);
    g.mat('passagePlate'); g.fill([[a, 0], [b, 0], [b, HIGH.wall], [a, HIGH.wall]], ([x, t]) => [x, y, floor(x) + t], {step: .23, rows: [.08], holes: mine.map(h => [h.a, 0, h.b, h.hi])});
    if (y) { g.mat('passagePaint'); g.quad([a, -T, floor(a)], [0, T, 0], [0, 0, HIGH.wall], {step: .5, back: true}); g.quad([b, -T, floor(b)], [0, T, 0], [0, 0, HIGH.wall], {step: .5}); }
  }
  g.mat('passagePaint'); laps.forEach((x, i) => { const u = i % 2 ? [x + w - .038, x + w - .084] : [x + .038, x + .084]; for (let k = 0; k < 27; k++) u.forEach((v, j) => { const z = .11 + (k + j * .5) * .079; if (z < HIGH.wall - .03) round(g, v, -T, floor(v) + z, [[.0125, 0], [.0095, .0065], [0, .009]], 6); }); });
  // Angle bar at the foot, with its rivets.
  for (const [a, b] of stretches(x0, x1, holes)) {
    g.mat('passagePaint'); g.at(place(0, 0, 0), () => { const z = x => floor(x);
      g.quad([a, -.012, z(a)], [b - a, 0, z(b) - z(a)], [0, 0, .075], {step: .5}); g.quad([a, -.012, z(a) + .075], [b - a, 0, z(b) - z(a)], [0, .012, 0], {step: .8}); });
    for (let x = a + .09; x < b - .05; x += .152) pin(g, x, -.012, floor(x) + .043, .013, .009, 6);
  }
  overDoors(g, x0, x1, [], floor); backs(g, back, holes, floor);
}

// The reeded cover that leans out from the wall to the beams, H1598, and the
// plain strip behind the beams. `bare` leaves the cover out where a duct is.
const REEDS = 5, RISE = HIGH.beam - HIGH.wall, LEAN = .062;
const COVER = [[0, 0], [.010, .001], ...Array.from({length: REEDS}, (_, i) => { const a = i / REEDS, b = (i + .84) / REEDS, p = t => [.010 + LEAN * t, RISE * t]; return [p(a), [p(a)[0] + .004, p(a)[1] - .001], [p(b)[0] + .004, p(b)[1] - .002], p(b)]; }).flat(), [.010 + LEAN, RISE]];
export function coverMould(g, x0, x1, floor = flat, bare = false) {
  const n = Math.max(1, Math.round((x1 - x0) / 3)), xs = range(x0, x1, n);
  g.mat('passagePaint'); if (!bare) g.mould(COVER, xs.map(x => [x, 0, floor(x) + HIGH.wall]), {step: .6});
  for (let i = 1; i <= n; i++) face(g, xs[i - 1], xs[i], HIGH.wall, HIGH.plate, floor, 0, {step: .5});
}
// The floor covering worked up against the wall in a round cove of two inches,
// ending in a thin square lip. One sheet, so its light turns without a break.
const COVE = .051, LIP = .004;
export function cove(g, x0, x1, {floor = flat, holes = [], mat = 'passageCove', foot = HIGH.foot} = {}) {
  const arc = range(0, H, 7).map(t => [LIP + COVE * (1 - Math.sin(t)), foot - .0006 + COVE * (1 - Math.cos(t))]), top = arc.at(-1)[1] + .008, line = [...arc, [LIP, top]];
  g.mat(mat); for (const [a, b] of stretches(x0, x1, holes)) {
    const xs = range(a, b, Math.max(1, Math.ceil((b - a) / .45)));
    g.loft(xs.map(x => line.map(([o, u]) => [x, -o, floor(x) + u])), {flip: true, uv: (i, j) => [xs[i], j * .0115]});
    g.loft(xs.map(x => [[x, -LIP, floor(x) + top], [x, 0, floor(x) + top]]), {flip: true, uv: (i, j) => [xs[i], .1 + j * .004]});
  }
}

// --- doors -------------------------------------------------------------------
// `x` is the middle of the opening. hand 1: hinges on the left. `deep` is how
// far the lining of the opening goes back, `leaf` whether it opens.
// H1598 shows hardly any frame: a narrow flat edge round the leaf.
export const FRAME = .036;
export const hole = (x, w, h = 2.02) => ({a: x - w / 2 - FRAME + .004, b: x + w / 2 + FRAME - .004, hi: h + FRAME - .004});
export function doorFrame(g, x, z, w, {h = 2.02, deep = .12, room = true, mat = 'passagePaint'} = {}) {
  const line = [[FRAME, .004], [FRAME, -.005], [FRAME - .005, -.009], [.005, -.009], [0, -.005], [0, 0]], R = .055;
  const path = [[w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0]].map(([u, v]) => [x + u, 0, z + v]);
  // out points to the right of travel seen from the front.
  g.mat(mat); g.mould(line.map(([o, u]) => [o, -u]), path, {up: [0, -1, 0], step: .7});
  g.quad([x - w / 2, 0, z], [0, deep, 0], [0, 0, h], {step: .7}); g.quad([x + w / 2, deep, z], [0, -deep, 0], [0, 0, h], {step: .7});
  g.quad([x + w / 2, 0, z + h], [0, deep, 0], [-w, 0, 0], {step: .7, back: true});
  // The frame on the far side stands S behind the reveal: in one plane with it the two flickered.
  const S = .0015; if (room) for (const [a, b, lo, hi] of [[-w / 2 - R, -w / 2 - S, 0, h + R], [w / 2 + S, w / 2 + R, 0, h + R], [-w / 2 - S, w / 2 + S, h + S, h + R]]) g.box([x + a, deep - .012, z + lo], [x + b, deep + .008, z + hi], {bevel: .004, skip: '-y', step: .7});
  // A bright strip on the sill, worn by feet.
  g.mat('passageBrass'); g.box([x - w / 2, .004, z], [x + w / 2, Math.min(deep, .1), z + .012], {bevel: .003, skip: '-z', step: .5});
}
export function word(g, name, x, y, z) {
  const b = S.plates[S.words.indexOf(name)]; if (!b) throw Error(`No plate says ${name}`);
  const w = S.plate.w / 1000, h = S.plate.h / 1000;
  g.mat('passageBrass'); g.box([x - w / 2, y - .0045, z - h / 2], [x + w / 2, y, z + h / 2], {skip: '+y-y'});
  drawn(g, 'plates', x - w / 2, x + w / 2, z - h / 2, z + h / 2, flat, y - .0045, b);
  for (const s of [-1, 1]) pin(g, x + s * (w / 2 - .006), y - .0045, z, .004, .003, 6);
}
const slat = (g, a, b, c, d) => { const u = sub(b, a), v = sub(d, a); g.quad(a, u, v, {step: .5}); g.quad(add(a, mul(unit(cross(u, v)), -.0015)), u, v, {step: .5, back: true}); void c; };
// The louvred steel door of H1598.
export function louvredLeaf(g, x, z, w, {h = 2.02, hand = 1, y = .012, opens = true, foot = .012} = {}) {
  const k = (w - .012) / (D.w / 1000), m = (h - foot - .008) / (D.h / 1000), X = v => x + hand * (v - D.w / 2) / 1000 * k, Z = v => z + foot + v / 1000 * m, T = .034;
  const draw = () => {
    const sheetOf = (name, holes) => { const f = uvOf(name), b = AT[name].box; g.mat(AT[name].layer); g.fill([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], ([u, v]) => [X(u), y, Z(v)], {holes, step: 330, flip: hand < 0, uv: ([u, v]) => f(u, v)}); };
    sheetOf('doorLow', [D.grille]); sheetOf('doorUp', [D.slats]);
    g.mat('passagePaint');
    // The far face, plain, with the same two holes.
    g.fill([[0, 0], [D.w, 0], [D.w, D.h], [0, D.h]], ([u, v]) => [X(u), y + T, Z(v)], {holes: [D.grille, D.slats], step: 500, flip: hand > 0});
    const e = [X(0), X(D.w)].sort((p, q) => p - q);
    g.quad([e[0], y, Z(0)], [0, T, 0], [0, 0, Z(D.h) - Z(0)], {step: .7, back: true}); g.quad([e[1], y, Z(0)], [0, T, 0], [0, 0, Z(D.h) - Z(0)], {step: .7}); g.quad([e[0], y, Z(D.h)], [e[1] - e[0], 0, 0], [0, T, 0], {step: 1}); g.quad([e[0], y, Z(0)], [e[1] - e[0], 0, 0], [0, T, 0], {step: 1, back: true});
    for (const [a, b, c, d] of [D.slats, D.grille]) for (const [p, q, r, t] of [[a, b, a, d], [c, b, c, d], [a, b, c, b], [a, d, c, d]]) slat(g, [X(p), y, Z(q)], [X(r), y, Z(t)], 0, [X(p), y + T, Z(q)]);
    // Upright slats, each leaning behind the next; three level ones at the foot.
    { const [a, b, c, d] = D.slats, q = (c - a) / D.n; for (let i = 0; i < D.n; i++) { const p = [X(a + i * q - 5), y + .026, Z(b)], r = [X(a + (i + 1) * q), y + .006, Z(b)]; slat(g, p, r, 0, [p[0], p[1], Z(d)]); g.quad(r, [0, .004, 0], [0, 0, Z(d) - Z(b)], {step: .6, back: hand < 0}); } }
    { const [a, b, c, d] = D.grille, q = (d - b) / 3; for (let i = 0; i < 3; i++) { const p = [X(a), y + .004, Z(b + i * q)], r = [X(a), y + .028, Z(b + (i + 1) * q + 8)]; slat(g, p, [X(c), p[1], p[2]], 0, r); } }
    g.mat('passageBrass');
    for (const s of [-1, 1]) g.at(place(X(D.knob[0]), s < 0 ? y : y + T, Z(D.knob[1]), -s * -H, {tilt: H}), () => g.turn([[.021, 0], [.020, .004], [.009, .007], [.008, .026], [.016, .032], [.025, .043], [.0255, .052], [.019, .062], [0, .066]], 14));
    pin(g, X(D.bolt[0]), y - .002, Z(D.bolt[1]), .009, .012, 10);
    g.mat('passagePaint'); for (const v of [210, 980, 1750]) g.tube([[X(-3), y - .004, Z(v)], [X(-3), y - .004, Z(v + 90)]], .008, 8, {caps: true});
  };
  if (opens) g.leaf([X(0), y + T / 2, z], [X(D.w), y + T / 2, z], 'a', draw); else draw();
}
// Iron door of the boiler casing: plate in a frame of angle, two hinge straps,
// a lever. Pattern inferred.
export function ironLeaf(g, x, z, w, {h = 2.0, hand = 1, y = .004, opens = true} = {}) {
  const o = w / 2 - .006, X = v => x + hand * v, b = (p, q, u, v, s, t, bevel = .003) => g.box([Math.min(X(p), X(q)), y + u, z + s], [Math.max(X(p), X(q)), y + v, z + t], {bevel, step: .4});
  const draw = () => {
    g.mat('passagePlate'); b(-o, o, 0, .008, .015, h - .008, 0); g.mat('passagePaint');
    for (const [p, q, s, t] of [[-o, -o + .05, .015, h - .008], [o - .05, o, .015, h - .008], [-o + .05, o - .05, .015, .065], [-o + .05, o - .05, h - .058, h - .008], [-o + .05, o - .05, 1.0, 1.05]]) { b(p, q, -.008, 0, s, t); b(p, q, .008, .016, s, t); }
    for (const v of [.34, 1.66]) { b(-o - .02, o - .12, -.018, -.008, v, v + .055, .004); g.tube([[X(-o - .012), y - .018, z + v - .015], [X(-o - .012), y - .018, z + v + .07]], .012, 8, {caps: true}); for (const u of [-.2, -.02, .16]) pin(g, X(u), y - .018, z + v + .027, .013, .009, 6); }
    for (let v = .12; v < h - .05; v += .155) for (const u of [-o + .025, o - .025]) pin(g, X(u), y - .008, z + v, .011, .007, 6);
    g.mat('passageBrass'); round(g, X(o - .085), y - .008, z + 1.12, [[.032, 0], [.030, .006], [.012, .010], [.012, .030], [0, .032]], 12); g.tube([[X(o - .085), y - .034, z + 1.12], [X(o - .15), y - .040, z + 1.118], [X(o - .21), y - .036, z + 1.112]], .009, 8, {caps: true});
    g.tube([[X(o - .085), y + .016, z + 1.12], [X(o - .085), y + .045, z + 1.12], [X(o - .2), y + .045, z + 1.115]], .009, 8, {caps: true});
  };
  if (opens) g.leaf([X(-o), y + .004, z], [X(o), y + .004, z], 'a', draw); else draw();
}

// The bolted frame of a watertight door, H1598, by the sizes of the trial in
// textures/relief.json (mm). x is the middle of the opening. None stands in the
// stretch built now; the pattern will meet the first at bulkhead K.
const F = JSON.parse(readFileSync(new URL('../../textures/relief.json', import.meta.url), 'utf8')).frame;
export function boltedFrame(g, x, z, {deep = .11} = {}) {
  const m = (F.a + F.b) / 2, P = (u, v, out = 0) => [x + (u - m) / 1000, -out / 1000, z + v / 1000], r = F.r, e = 6;
  const arc = (k, d) => range(0, H, 5).map(q => { const s = k ? 1 : -1, cx = k ? F.b - r : F.a + r, t = k ? H - q : q; return P(cx + s * (r + d) * Math.cos(t), F.top - r + (r + d) * Math.sin(t)); });
  const path = d => [P(F.a - d, 0), ...arc(0, d), ...arc(1, d), P(F.b + d, 0)], shift = (l, o) => l.map(p => [p[0], p[1] - o / 1000, p[2]]);
  g.mat('passagePaint');
  g.loft([shift(path(0), -deep * 1000), ...range(0, H, 4).map(q => shift(path(e - e * Math.cos(q)), -e + e * Math.sin(q)))], {creaseRow: [1]});
  // The plate round it: from the rounded edge out to a rectangle.
  const o = 30, near = path(e), far = near.map(p => { const u = (p[0] - x) * 1000 + m, v = (p[2] - z) * 1000; return P(u < F.a + r ? F.a - o : u > F.b - r ? F.b + o : u, v > F.top - r ? F.top + o : v); });
  far[0] = P(F.a - o, 0); far[far.length - 1] = P(F.b + o, 0); g.loft([near, far], {});
  g.fill([[0, 0], [F.w, 0], [F.w, F.h], [0, F.h]], ([u, v]) => P(u, v), {holes: [[F.a - o, 0, F.b + o, F.top + o]], step: 160, uv: ([u, v]) => [u / 1000, v / 1000]});
  g.box(P(0, F.strip, 0), P(F.w, F.h, 2), {step: .4, bevel: .0008}); for (const [u, v] of F.screws) pin(g, ...P(u, v, 2), .0045, .0025, 6);
  const R = F.flats / 2000 / Math.cos(Math.PI / 6), h = F.head / 1000;
  [...F.left, ...F.right, ...F.over].forEach(([u, v], k) => { const [px, , pz] = P(u, v), hex = (q, y) => Array.from({length: 6}, (_, i) => { const a = k * .37 + i * Math.PI / 3; return [px + q * Math.cos(a), -y, pz + q * Math.sin(a)]; }), a = hex(R, 0), b = hex(R, h - .003), c = hex(R * .86, h);
    g.loft([a, b, c], {closeU: true, creaseRow: [1], creaseCol: [0, 1, 2, 3, 4, 5]}); const n = [0, -1, 0], q = g.vertex([px, -h, pz], n, [0, 0]), w = c.map(p => g.vertex(p, n, [0, 0])); w.forEach((p, i) => g.tri(q, p, w[(i + 1) % 6])); pin(g, px, -h, pz, .0095, .006, 8); });
}

// --- fittings --------------------------------------------------------------------
// Stand-ins for objects that are to have makers of their own (crew/PROPS.md).
// Front +x, origin on the wall behind the middle. The drawings below look out
// of the wall along +y, those of doors and plates along -y: both are turned.
const onWall = (s, name, o, draw) => s.kind(name, o, g => g.at(place(0, 0, 0, -H), () => draw(g)));
export const FRONT = -H;                       // turn for `put` in the frame of a wall
export function leafKind(s, {iron, w, h, hand, shut, y, evidence, note}) {
  const name = `passage/leaf-${iron ? 'iron' : 'louvred'}-${w}-${h}-${hand}${shut ? '-shut' : ''}-${y}`;
  s.kind(name, {label: iron ? 'Iron door of the boiler casing' : 'Louvred door', material: iron ? 'passagePlate' : 'passageParts', evidence, status: 'sister', ship: 'Olympic', note}, g => g.at(place(0, 0, -h / 2, H), () => (iron ? ironLeaf : louvredLeaf)(g, 0, 0, w, {h, hand, opens: !shut, y})));
  return name;
}
export function plateKind(s, says) { const name = 'passage/plate-' + says.toLowerCase().replaceAll(' ', '-'); s.kind(name, {label: `Plate, ${says}`, material: 'passageBrass', evidence: 'H1528: brass plate HOIST over a door', status: 'sister', ship: 'Olympic', note: 'Words inferred from the name of the room.'}, g => g.at(place(0, 0, 0, H), () => word(g, says, 0, 0, 0))); return name; }
export function noticeKind(s, i) { const name = 'passage/notice-' + i; s.kind(name, {label: 'Framed notice', material: 'passageParts', evidence: 'Lot 2710 of 1935: framed notices in the corridor on E port', status: 'sister', ship: 'Olympic', note: 'What it said is not known: only lines are drawn.'}, g => g.at(place(0, 0, 0, H), () => framed(g, i, 0, 0, 0))); return name; }
export function kinds(s) {
  const H1528 = {evidence: 'H1528 (Harland & Wolff), Olympic: jar glass in a cage on a round block; lot 2707 of 1935: wall fittings and guards in the port passage on E', status: 'sister', ship: 'Olympic', note: 'That it hung from a bracket on the wall is inferred.'};
  onWall(s, 'passage/jar',{label: 'Wall lamp with its guard', material: 'passageBrass', ...H1528}, g => {
    g.step = 1; const out = (y, z, line, n) => g.at(place(0, y, z, H, {tilt: H}), () => g.turn(line, n));
    g.mat('teakTrim'); out(0, 0, [[.085, 0], [.084, .018], [.076, .026], [0, .026]], 18);
    g.mat('passageBrass'); out(.026, 0, [[.056, 0], [.054, .008], [.022, .014], [.018, .024], [0, .026]], 16);
    g.tube([[0, .045, 0], [0, .085, .006], [0, .112, -.004], [0, .12, -.03]], .012, 8);
    const hang = (line, n) => g.at(place(0, .12, -.03), () => g.turn([...line].reverse(), n));
    hang([[.014, .012], [.036, .002], [.044, -.012], [.046, -.036], [.040, -.038]], 16);
    g.mat('bulkhead'); hang([[.036, -.034], [.041, -.060], [.041, -.120], [.034, -.142], [.018, -.153], [0, -.156]], 14);
    // The guard: five bars and two rings of brass.
    g.mat('passageBrass'); const bar = [[.047, -.03], [.056, -.06], [.056, -.125], [.045, -.155], [.022, -.171], [0, -.174]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI; g.tube(bar.map(([r, z]) => [r * Math.cos(a), .12 + r * Math.sin(a), -.03 + z]), .0022, 5); }
    for (const [r, z] of [[.057, -.075], [.057, -.12]]) g.tube(range(0, 2 * Math.PI, 14).map(a => [r * Math.cos(a), .12 + r * Math.sin(a), -.03 + z]), .0022, 5);
    for (const a of [.8, 2.9, 5]) g.at(place(.066 * Math.cos(a), .026, .066 * Math.sin(a), H, {tilt: H}), () => g.turn([[.005, 0], [.003, .003], [0, .0035]], 6));
  });
  onWall(s, 'passage/bell',{label: 'Brass bell', material: 'passageBrass', evidence: 'Lot 2705 of 1935: large brass bells in the corridor on E port', status: 'sister', ship: 'Olympic', note: 'Shape and size inferred.'}, g => {
    g.step = 1; g.mat('teakTrim'); g.box([-.10, 0, -.17], [.10, .022, .19], {bevel: .008, skip: '-y'}); g.mat('passageIron'); g.box([-.02, .022, .11], [.02, .15, .13], {bevel: .004}); g.tube([[0, .03, .0], [0, .09, .07], [0, .14, .112]], .008, 6);
    g.mat('passageBrass'); g.at(place(0, .15, -.09), () => g.turn([[.118, 0], [.125, .006], [.110, .028], [.088, .07], [.076, .12], [.066, .158], [.040, .180], [.016, .188], [.016, .204], [0, .206]], 24)); g.at(place(0, .15, -.09), () => g.turn([[0, .150], [.060, .140], [.072, .10], [.100, .03], [.118, 0]], 24)); g.at(place(0, .15, -.115), () => g.turn([[0, 0], [.018, .008], [.021, .022], [.014, .036], [.005, .045], [.005, .16]], 10));
  });
  onWall(s, 'passage/fuses',{label: 'Fuse box', material: 'passageIron', evidence: 'Lot 2709 of 1935: fuse boxes in the corridor on E port; Shipbuilder 1911, Fig. 127', status: 'sister', ship: 'Olympic', note: 'Pattern after Fig. 127, size for four ways inferred.'}, g => {
    g.step = 1; g.mat('teakTrim'); g.box([-.21, 0, -.27], [.21, .02, .27], {bevel: .006, skip: '-y'}); g.mat('passageIron'); g.box([-.175, .02, -.235], [.175, .115, .235], {bevel: .008, skip: '-y'}); g.box([-.165, .115, -.225], [.165, .124, .225], {bevel: .004, skip: '-y'});
    g.mat('passageBrass'); for (const z of [-.15, .15]) g.tube([[-.178, .112, z - .03], [-.178, .112, z + .03]], .008, 8, {caps: true}); g.box([.13, .124, -.03], [.15, .134, .03], {bevel: .003}); g.box([-.07, .124, .13], [.07, .127, .17], {bevel: .001});
  });
  // A canvas hose hung in bights on its red cradle.
  onWall(s, 'passage/hose', {label: 'Canvas hose with nozzle', material: 'passageRed', evidence: 'Lot 2708 of 1935: canvas fire hoses and nozzles, and red painted fitments, in the corridor on E port', status: 'sister', ship: 'Olympic', note: 'Cradle and place inferred.'}, g => {
    g.step = 1; g.mat('passageRed'); g.box([-.06, 0, .02], [.06, .010, .16], {bevel: .003, skip: '-y'}); const arm = range(0, Math.PI, 10).map(a => [-.13 * Math.cos(a), .085, .02 + .13 * Math.sin(a)]); g.loft([arm, arm.map(p => [p[0], p[1] + .11, p[2]])], {both: true}); g.box([-.012, .01, .10], [.012, .19, .125], {bevel: .003});
    g.mat('passageHose'); for (let i = 0; i < 4; i++) { const r = .138 + i * .012, y = .10 + i * .004, d = .42 + i * .055, path = [...range(0, 1, 4).map(t => [-r, 0, -d + (d + .02) * t]), ...range(0, Math.PI, 10).slice(1, -1).map(a => [-r * Math.cos(a), 0, .02 + r * Math.sin(a)]), ...range(0, 1, 4).map(t => [r, 0, .02 - (d + .02) * t]), ...range(0, Math.PI, 8).slice(1, -1).map(a => [r * Math.cos(a), 0, -d - r * .8 * Math.sin(a)])];
      const rows = [...path, path[0]].map((p, j, q) => { const a = q[(j - 1 + q.length) % q.length], b = q[(j + 1) % q.length], t = unit(sub(j === q.length - 1 ? q[1] : b, j ? a : q[q.length - 2])), n = [t[2], 0, -t[0]]; return [[y, 5], [y, -5], [y + .078, -5], [y + .078, 5]].map(([v, o]) => add([p[0], v, p[2]], mul(n, -o / 1000))); }); g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); }
    g.mat('passageBrass'); g.at(place(-.245, .14, -.42), () => g.turn([[.012, 0], [.013, .02], [.020, .16], [.031, .27], [.033, .30], [.040, .302], [.040, .345], [.03, .35]], 14)); g.tube([[-.245, .14, -.07], [-.24, .135, .03], [-.20, .13, .10], [-.13, .13, .09]], .03, 10);
  });
  // Valve on the drop from the salt main, its axis .075 from the wall.
  onWall(s, 'passage/valve', {label: 'Hydrant valve', material: 'passageBrass', evidence: 'Runs of plumbing-fresh: hydrants on the salt main; no picture known', status: 'inferred'}, g => g.at(place(-.30, 0, -.10), () => {
    g.step = 1; g.mat('passageBrass'); g.at(place(.30, .075, .10), () => g.turn([[.022, -.09], [.040, -.085], [.040, -.07], [.028, -.06], [.034, -.03], [.045, 0], [.034, .03], [.028, .06], [.045, .07], [.045, .085], [.03, .087], [0, .087] /* the pipe stands on it */], 14)); g.tube([[.30, .075, .10], [.30, .165, .10]], .02, 10, {caps: true}); g.tube([[.30, .075, .01], [.30, .085, -.05], [.30, .12, -.085]], .024, 10, {caps: true});
    g.mat('passageRed'); g.tube(range(0, 2 * Math.PI, 16).map(a => [.30 + .055 * Math.cos(a), .172, .10 + .055 * Math.sin(a)]), .007, 6); for (const a of [0, 1.05, 2.1]) g.tube([[.30 + .055 * Math.cos(a), .172, .10 + .055 * Math.sin(a)], [.30 - .055 * Math.cos(a), .172, .10 - .055 * Math.sin(a)]], .005, 5);
  }));
  // Brass plate in the deck over the spindle of a valve below.
  s.kind('passage/deck-plate', {label: 'Deck plate of a valve rod', material: 'passageBrass', evidence: 'Runs of plumbing-pumps: rods from E deck to the valves below', status: 'inferred'}, g => { g.step = 1; g.turn([[.075, 0], [.074, .006], [.068, .0085], [.042, .0085], [.041, .006], [.038, .006], [.037, .008], [0, .008]], 20); g.mat('passageIron'); g.box([-.022, -.004, .0078], [.022, .004, .0095], {}); });
  s.kind('passage/scupper', {label: 'Scupper', material: 'passageBrass', evidence: 'British inquiry q6323, Joughin: a scupper in the passage; runs of plumbing-waste for the place', status: 'inferred'}, g => { g.step = 1; g.mat('dark'); g.box([-.07, -.07, .001], [.07, .07, .003], {}); g.mat('passageBrass'); for (const [a, b, c, d] of [[-.085, -.085, .085, -.065], [-.085, .065, .085, .085], [-.085, -.065, -.065, .065], [.065, -.065, .085, .065]]) g.box([a, b, 0], [c, d, .009], {bevel: .002}); for (let i = -2; i <= 2; i++) g.box([i * .022 - .004, -.065, .002], [i * .022 + .004, .065, .008], {bevel: .001}); });
}
export function framed(g, i, x, y, z) {
  const w = S.notice.w / 1000, h = S.notice.h / 1000;
  g.mat('teakTrim'); g.box([x - w / 2, y - .012, z - h / 2], [x + w / 2, y, z + h / 2], {skip: '+y-y', step: .5}); drawn(g, 'notice' + i, x - w / 2, x + w / 2, z - h / 2, z + h / 2, flat, y - .012);
}
// A lead in its painted wood casing on the wall.
export function lead(g, x, z0, z1, w = .042, t = .018) { g.mat('passagePaint'); g.box([x - w / 2, -t, z0], [x + w / 2, .006, z1], {bevel: .004, skip: '+y', step: .5}); g.mat('passageShade'); for (const s of [-1, 1]) g.quad([x + s * w * .24 - .0012, -t - .0003, z0 + .004], [.0024, 0, 0], [0, 0, z1 - z0 - .008], {step: .8}); }

// --- overhead -----------------------------------------------------------------------
// A channel beam from y0 to y1 at x: upper flange under the plating, web, lower flange.
export function beam(g, x, y0, y1, top, {deep = .154, flange = .09, t = .011} = {}) {
  const l = y1 - y0, q = (a, da, c, dc) => g.quad([x + a, y0, top - c], [0, l, 0], [da, 0, -dc], {step: .45}), z = deep, f = flange / 2;
  g.mat('passageHead');
  q(-f, 0, 0, z); g.quad([x - f + t, y0, top - t], [0, l, 0], [0, 0, -(z - 2 * t)], {step: .45, back: true});
  g.quad([x - f, y0, top - z], [flange, 0, 0], [0, l, 0], {step: .45, back: true}); g.quad([x - f + t, y0, top - z + t], [flange - t, 0, 0], [0, l, 0], {step: .45});
  g.quad([x + f, y0, top - z], [0, l, 0], [0, 0, t], {step: .45}); g.quad([x - f + t, y0, top - t], [flange - t, 0, 0], [0, l, 0], {step: .45, back: true}); g.quad([x + f, y0, top - t], [0, l, 0], [0, 0, t], {step: .45});
}
// Two flanges and six bolts, H1598, about a pipe at p that runs along x, turned.
// Part of the mesh, not a thing set down: a thing set down reads its light at
// points beside its middle, and these lie inside the pipe.
export function flange(g, p, turn, k) {
  const from = g.idx.length;
  g.mat('passagePaint'); const c = .072 * k, b = .0095 * Math.sqrt(k);
  g.at(place(...p, turn, {tilt: H}), () => {
    const rim = [[.09, .001], [.09, .017], [.05, .017]]; // the broken edge of 2 mm is not to be seen from the floor
    g.turn(rim.map(([r, z]) => [r * k, z]), 14); g.turn(rim.map(([r, z]) => [r * k, -z]).reverse(), 14);
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 2 * Math.PI, hex = z => Array.from({length: 6}, (_, j) => [c * Math.cos(a) + b * Math.cos(j * Math.PI / 3), c * Math.sin(a) + b * Math.sin(j * Math.PI / 3), z]);
      for (const [lo, hi] of [[.017, .028], [-.028, -.017]]) { g.loft([hex(lo), hex(hi)], {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5]}); const z = lo > 0 ? hi : lo, n = [0, 0, Math.sign(z)], v = hex(z).map(t => g.vertex(t, n, [0, 0])); for (let j = 1; j < 5; j++) lo > 0 ? g.tri(v[0], v[j], v[j + 1]) : g.tri(v[0], v[j + 1], v[j]); } }
  });
  note(g, 'joint', [p], {r: .05 * k, R: .09 * k, from});
}
// Snap heads in the upper flange of a beam, H1528. Pitch inferred.
export function rivets(g, x, y0, y1, z, pitch = .115) { for (let y = y0; y < y1; y += pitch) g.at(place(x, y, z, 0, {tilt: Math.PI}), () => g.turn([[.0135, 0], [.010, .007], [0, .0095]], 5)); }
// Pipe through points, with bands of the lagging and flanges set along it.
export function pipe(g, line, r, {mat = 'passagePaint', n = r < .025 ? 6 : r < .075 ? 10 : 12, bands = 0, from = .4, flanges = 0, first = 1, thick = r, caps = true, tip = null} = {}) { // `tip`: 0 or -1, the end that is worked off to nearly nothing
  g.mat(mat); g.tube(line, tip === null ? r : u => u === (tip ? 1 : 0) ? r * .25 : r, n, {caps});
  if (!bands && !flanges) return;
  const far = [0]; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(...sub(line[i], line[i - 1])));
  const at = v => { let i = 1; while (i < far.length - 1 && far[i] < v) i++; const t = (v - far[i - 1]) / (far[i] - far[i - 1]), d = unit(sub(line[i], line[i - 1])); return [add(line[i - 1], mul(sub(line[i], line[i - 1]), t)), d]; };
  if (bands) { g.mat('passageBand'); for (let v = from; v < far.at(-1) - .1; v += bands) { const [p, d] = at(v); g.tube([sub(p, mul(d, .013)), sub(p, mul(d, .012)), add(p, mul(d, .012)), add(p, mul(d, .013))], u => u > .2 && u < .8 ? r + .003 : r - .001, n); } }
  if (flanges) for (let v = first; v < far.at(-1) - .1; v += flanges) { const [p, d] = at(v), k = (thick + .034) / .09; flange(g, p, Math.atan2(d[1], d[0]), k); }
}
// Sheet-iron duct along x with raised seams: [y0, y1], its top at top(x).
export function duct(g, xs, y0, y1, top, high, {mat = 'passageDuct', seams = 1.22} = {}) {
  const r = .022, ring = x => { const t = top(x), b = t - high, c = [[y1, t, 0], [y0, t, H], [y0, b, Math.PI], [y1, b, 3 * H]]; return c.flatMap(([y, z, q]) => range(q, q + H, 3).map(a => [x, y + (y === y1 ? -r : r) + r * Math.cos(a), z + (z === t ? -r : r) + r * Math.sin(a)])); };
  // Extra points across the flat bottom, where the light changes.
  const rows = xs.map(ring); g.mat(mat); g.loft(rows, {closeU: true});
  g.mat('passageShade'); for (let x = xs[0] + seams / 2; x < xs.at(-1) - .1; x += seams) { const o = v => ring(x + v).map(([a, y, z]) => [a, y + Math.sign(y - (y0 + y1) / 2) * .004, z + Math.sign(z - top(x) + high / 2) * .004]); g.loft([ring(x - .007), o(-.005), o(.005), ring(x + .007)], {closeU: true, creaseRow: [1, 2]}); }
}
