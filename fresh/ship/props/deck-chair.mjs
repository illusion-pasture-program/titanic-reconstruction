// The folding deck chair of the promenade and the boat deck: beech, a slatted
// back and leg rest, a caned seat, brass bolts, a star cut in the head board.
//
// How it works. Seven frames on five pairs of pivots. The seat rails run on
// aft and down as the rear legs; the stiles of the back run on down and forward
// as the middle legs; the front legs run up past the seat and carry the arms.
// Seat, back, arm and front leg are a chain of four bars, so one movement folds
// all four, and a cleat across the seat rails, behind the stiles, stops the
// back when it is open. The leg rest hangs on two hinges at the front rail; its
// own legs turn between its outer bars.
//
// Sizes: the survivor sold at RR Auction in 2012. Length and breadth, 54 and
// 22.5 in, are published; all else is read from its photograph, the camera
// solved from both sides of the chair. crew/props/deck-chair.md has it all.
//
// Axes: x out of the front, y to the RIGHT of whoever faces it, z up. The
// origin is on the deck, in the middle, under the hindmost point: chairs stand
// with their backs to a wall. Folded, it stands on end over the origin.
import {add, sub, mul, dot, cross, unit, len} from '../core.mjs';
import {works, through as put} from '../works.mjs';
import {through, along} from './_chair-b58.mjs';

// The cane was varnished with the chair: on the survivor it reads lab 42 7 18, next to her wood,
// not the 73 of new cane. The store has no such cane; its walnut has the colour. Far off, the
// strands and the dark of the holes are one tone.
const WOOD = 'store/beech-varnished', CANE = 'store/walnut', CANEFAR = 'store/walnut-dark', BRASS = 'store/brass-dull', PLATE = 'store/brass-satin', IRON = 'store/brass-dull';
const X0 = .03, at = L => L.map(([x, z]) => [x + X0, z]);

// --- the chair in numbers, metres, side view [x, z] -------------------------
// Middle lines, traced on the photograph and laid on the plane of each frame.
const SEAT = at([[.0, .0], [.030, .046], [.069, .100], [.144, .176], [.233, .231], [.316, .260], [.392, .270], [.482, .284], [.573, .302], [.659, .321], [.717, .341], [.772, .361], [.830, .376], [.880, .382]]);
const BACK = at([[.116, .905], [.124, .872], [.132, .840], [.146, .784], [.168, .709], [.198, .637], [.228, .565], [.283, .486], [.325, .420], [.356, .357], [.380, .299], [.411, .231], [.455, .170], [.505, .100], [.548, .030], [.562, .0]]);
// The foot of the front leg stands .05 farther forward than the survivor's (.875): so in both
// near groups of st0399 and in st0312, against the front rail over it.
const PROP = at([[.559, .568], [.567, .558], [.599, .510], [.623, .444], [.651, .388], [.698, .334], [.756, .284], [.811, .229], [.856, .160], [.893, .086], [.925, .0]]);
// The leg rest of the ships is longer than the survivor's: from hinge to foot board .50
// against .42, in eleven chairs of four photographs fitted together. Folded or let down, it
// cannot be read otherwise. Her curve is kept, 1.19 times as long, and its legs move with it.
const REST = at([[.962, .379], [1.0825, .3695], [1.191, .3528], [1.291, .3218], [1.363, .2886]]);
const LEG = at([[1.317, .334], [1.327, .306], [1.350, .243], [1.365, .181], [1.376, .112], [1.388, .057], [1.401, .0]]);
// The front leg is cut off along the arm; its hinge has the pin at the back
// edge of the cut, as the star chair shows, so arm and leg close on each other.
// Four bars fold flat only if back + arm = seat + leg between their pins. So the
// top of the leg is put 9 mm farther forward than read, which makes the sums
// .596 and .597.
const CUT = at([[.575, .5760], [.5405, .5650]]), TOP = .888;
// The legs of the leg rest end in wedges, which stand up between its bars.
const WEDGE = at([[1.332, .3354], [1.3093, .3124]]);
const [SB, A, SF, H, K, L] = at([[.388, .270], [.254, .552], [.698, .334], [.5380, .5650], [.921, .364], [1.327, .306]]).map(([x, z]) => [x, 0, z]);
// The arm: its upper and its lower edge, round the scroll at its end.
const ARMT = at([[.2355, .557], [.243, .568], [.258, .571], [.300, .566], [.353, .560], [.449, .573], [.544, .598], [.628, .623], [.685, .632], [.715, .628], [.733, .614], [.737, .595], [.724, .579], [.706, .578]]);
const ARMB = at([[.2355, .547], [.243, .536], [.258, .533], [.300, .532], [.353, .532], [.449, .545], [.544, .570], [.628, .594], [.672, .601], [.688, .600], [.695, .597], [.697, .592], [.697, .587], [.699, .582]]);
// Half breadths, from the middle out: stile, seat rail, front leg.
const YB = [.179, .210], YS = [.213, .241], YP = [.248, .278], YR = [.190, .216], YL = [.155, .185], WIDE = .2858, PITCH = .0655, RP = .0677;
const DEEP = .038;
const SLAT = .032 / 2, BAR = .2325, FOOT = .200; // half breadths: slat (.030 in Olympic's print, broader in Titanic's), bar across the middle legs, foot board
// Head board: outline of its right half, across and up from the head of the slats.
const HEAD = [[0, .0716], [.10, .0675], [.17, .058], [.22, .044], [.255, .024], [.278, .003], [WIDE, -.017], [.279, -.035], [.262, -.046], [.244, -.043], [.234, -.031], [.225, -.027], [.20, -.0205], [.15, -.0116], [.10, -.005], [0, 0]];
const bow = u => .016 * ((u / .1945) ** 2 - 1);    // the back is hollow: head and lower rail bend round the sitter
const RAILZ = .447;                                 // lower rail of the back

// --- how it folds --------------------------------------------------------------
// The seat stops at 87 degrees, where the scrolls of the arms meet the wings of the head
// board. The leg rest folds in until it lies along the seat, between the front legs: at 146
// it meets the bar between them. The pictures ask for 142 to 169. Stood on end, the seat is
// upright, as Olympic's chairs stood along the house: 89 degrees. LEAN: how much farther
// back the nests of st0394 lie, one on the other: 108.
export const FOLD = 87, STAND = 8, HANG = 144, LEGS = 109, LEAN = 19;
const tipOf = L => [L[0], 0, L[1]], FEET = {seat: edges(SEAT, .032)[0], lift: edges(BACK, .034).at(-1), prop: edges(PROP, .036).at(-1)};
const parts = lower => ({
  away: {slide: [1, 0, 0], hidden: true}, down: {slide: [0, 0, 1], on: 'away', hidden: true},
  whole: {turn: [0, 1, 0], at: [.55, 0, 0], on: 'down', hidden: true},
  lift: {slide: [0, 0, 1], on: 'whole'},
  seat: {turn: [0, -1, 0], at: SB, on: 'lift'}, prop: {turn: [0, 1, 0], at: SF, on: 'seat'}, arm: {rod: [['lift', A], ['prop', H]]},
  rest: {turn: [0, 1, 0], at: K, on: 'seat'}, legs: {turn: [0, 1, 0], at: L, on: 'rest'},
});
const spec = (lift, down, away) => ({
  driver: {part: 'legs', unit: 'degrees', from: 0, to: LEGS, rest: 0, secs: 1, also: {rest: [[0, 0], [.12, -3.5], [.6, -3.5], [1, 0]]}, by: 'two hands: one lifts the leg rest a little, one turns its legs in'},
  drives: {
    chair: {part: 'seat', unit: 'degrees', from: 0, to: FOLD, rest: 0, secs: 2, after: 'main', also: {lift}, by: 'two hands: the front of the seat is lifted against the back'},
    stand: {part: 'whole', unit: 'degrees', from: 0, to: STAND, rest: 0, secs: 1, after: 'chair', also: {down, away}, by: 'two hands: it is stood on end'},
    rest: {part: 'rest', unit: 'degrees', from: 0, to: HANG, rest: 0, secs: 1, after: 'stand', by: 'its own weight: the leg rest falls against the chair'},
  },
  parts: parts(),
  links: [{name: 'arm holds front leg', rod: ['lift', 'prop'], pins: [A, H]}],
  touch: [
    ...[-1, 1].flatMap(s => [['seat', 'lift', 'the bolt', {at: [SB[0], s * YB[1], SB[2]], r: .035}], ['seat', 'prop', 'the bolt', {at: [SF[0], s * YP[0], SF[2]], r: .035}], ['arm', 'lift', 'the bolt', {at: [A[0], s * YB[1], A[2]], r: .035}], ['arm', 'prop', 'the hinge', {at: [H[0], s * .263, H[2]], r: .022}],
['rest', 'seat', 'the hinges', {at: [K[0], s * .15, K[2]], r: .04}], ['legs', 'rest', 'the pivot', {at: [L[0], s * YL[1], L[2]], r: .035}]]),
  ],
});
// The hands that fold it keep it on the deck: how far it goes up or down is
// read from its feet, against the time of the movement (2 s and 1 s).
const W = (() => {
  const flat = [[0, 0], [9, 0]], step = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
  const low = (w, v) => Math.min(...Object.entries(FEET).flatMap(([n, ps]) => ps.map(p => put(w.place(v, n), tipOf(p))[2])));
  const all = (w, v) => ['lift', 'seat', 'prop'].flatMap(n => ({lift: BACK, seat: SEAT, prop: PROP})[n].map(p => put(w.place(v, n), tipOf(p))[0]));
  let w = works(spec(flat, flat, flat)); const lift = step(0, FOLD, 38).map(q => [2 * q / FOLD, -low(w, w.at(q, {drive: 'chair', start: w.rest}))]);
  w = works(spec(lift, flat, flat)); const start = w.at(FOLD, {drive: 'chair', start: w.rest}), turned = step(0, STAND, 12).map(q => [q, w.at(q, {drive: 'stand', start})]), xs = all(w, turned.at(-1)[1]), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  return works(spec(lift, turned.map(([q, v]) => [q / STAND, -low(w, v)]), turned.map(([q]) => [q / STAND, -mid * q / STAND])));
})();
export const drive = W;
// Everything folded, and stood on end.
export const stowed = () => { let v = W.rest; for (const k of ['main', 'chair', 'stand', 'rest']) v = W.at(W.drives[k].to, {drive: k, start: v}); return v; };
// Leaned back by so many degrees over the feet, and set down on the deck again.
export const leaned = deg => {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), m = {X: [c, 0, s], Y: [0, 1, 0], Z: [-s, 0, c], o: [0, 0, 0], flip: false}, v = stowed();
  m.o = [0, 0, -Math.min(...Object.entries(FEET).flatMap(([n, ps]) => ps.map(p => put(m, put(W.place(v, n), tipOf(p)))[2])))]; return m;
};

// Legs turned in and the leg rest let down until its end stands on the deck: so all the
// chairs waiting along the house stood on 10 and 11 April (st0312, st0399), none on its legs.
const TOE = {q: Math.atan2(REST[4][1] - REST[3][1], REST[4][0] - REST[3][0]), at: [REST[4][0] + .0185, REST[4][1] - .0100], w: .045, t: .024}; // the foot board
const BOARD = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [TOE.at[0] + a * TOE.w / 2 * Math.cos(TOE.q) - b * TOE.t / 2 * Math.sin(TOE.q), TOE.at[1] + a * TOE.w / 2 * Math.sin(TOE.q) + b * TOE.t / 2 * Math.cos(TOE.q)]);
export const letDown = (() => {
  const start = W.at(LEGS, {drive: 'main', start: W.rest}), at = q => W.at(q, {drive: 'rest', start}), low = v => Math.min(...BOARD.map(p => put(W.place(v, 'rest'), tipOf(p))[2]), ...edges(LEG, .034).flat().map(p => put(W.place(v, 'legs'), tipOf(p))[2]));
  let a = 0, b = 100; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (low(at(m)) > .002) a = m; else b = m; }
  return {turn: a, state: at(a), low: low(at(a))};
})();

// --- the joiner's means ----------------------------------------------------------
let seed = 0;
function face(g, p, n, uv) {
  const v = p.map((q, i) => g.vertex(q, n[i], uv[i])), N = n.reduce(add), turn = (i, j, k) => dot(cross(sub(p[j], p[i]), sub(p[k], p[i])), N);
  for (const [i, j, k] of p.length > 3 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]) { const w = turn(i, j, k); if (Math.abs(w) < 1e-12) continue; w > 0 ? g.tri(v[i], v[j], v[k]) : g.tri(v[i], v[k], v[j]); }
}
// A stick through sections of four corners, going round. Long arrises are taken
// off by c; figure runs along it. `skip`: long faces not drawn. Ends closed.
function beam(g, S, {c = .002, ends = 'se', skip = ''} = {}) {
  const N = S.length, mid = S.map(q => mul(q.reduce(add), .25)), run = [0]; for (let i = 1; i < N; i++) run.push(run[i - 1] + len(sub(mid[i], mid[i - 1])));
  const o = (seed = (seed * 1.37 + .173) % 1), M = S.map(q => q.flatMap((p, k) => { if (!c) return [p]; const back = sub(q[(k + 3) % 4], p), on = sub(q[(k + 1) % 4], p), cut = v => mul(v, Math.min(c, len(v) * .42) / (len(v) || 1)); return [add(p, cut(back)), add(p, cut(on))]; })), m = M[0].length;
  const wide = c ? k => k % 2 : () => true, before = (i, k) => sub(M[Math.min(N - 1, i + 1)][k], M[Math.max(0, i - 1)][k]);
  const out = (i, k) => { const j = (k + 1) % m, n = unit(cross(add(before(i, k), before(i, j)), sub(M[i][j], M[i][k]))), way = sub(mul(add(M[i][k], M[i][j]), .5), mid[i]); return dot(n, way) < 0 ? mul(n, -1) : n; };
  let across = o;
  for (let k = 0; k < m; k++) {
    const j = (k + 1) % m, w = len(sub(M[0][j], M[0][k])), side = c ? (k - 1) / 2 : k; if (wide(k) && skip.includes(side)) { across += w; continue; }
    // A taken-off arris shares the light of the faces beside it, so it reads as round.
    const n = i => wide(k) ? [out(i, k), out(i, k)] : [out(i, (k + m - 1) % m), out(i, j)];
    for (let i = 0; i < N - 1; i++) { const a = n(i), b = n(i + 1); face(g, [M[i][k], M[i][j], M[i + 1][j], M[i + 1][k]], [a[0], a[1], b[1], b[0]], [[across, run[i] + o], [across + w, run[i] + o], [across + w, run[i + 1] + o], [across, run[i + 1] + o]]); }
    across += w;
  }
  for (const [e, i, j] of [['s', 0, 1], ['e', N - 1, N - 2]]) if (ends.includes(e)) {
    const n = (v => { const q = unit(cross(sub(M[i][m >> 2], M[i][0]), sub(M[i][m >> 1], M[i][0]))); return dot(q, v) < 0 ? mul(q, -1) : q; })(sub(mid[i], mid[j])), u = unit(sub(M[i][1], M[i][0])), w = cross(n, u);
    for (let k = 1; k < m - 1; k++) face(g, [M[i][0], M[i][k], M[i][k + 1]], [n, n, n], [0, k, k + 1].map(t => [dot(M[i][t], u) + o, dot(M[i][t], w) + o]));
  }
}
const smoothed = (L, n) => n > 1 ? through(L, n) : L;
// The upper and lower edge of a bar of depth d along a middle line; an end that
// stands on the deck is cut level with it.
function edges(L, d) {
  const deep = typeof d === 'function' ? d : () => d;
  const E = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], h = deep(i / (L.length - 1)) / 2; return [[p[0] + n[0] * h, p[1] + n[1] * h], [p[0] - n[0] * h, p[1] - n[1] * h]]; });
  for (const [i, j] of [[0, 1], [E.length - 1, E.length - 2]]) if (Math.abs(L[i][1]) < 1e-6) for (const k of [0, 1]) { const p = E[i][k], q = [L[i][0] - L[j][0], L[i][1] - L[j][1]], t = p[1] / q[1]; E[i][k] = [p[0] - q[0] * t, 0]; }
  return E;
}
// A bar that lies in a frame at one side of the chair.
const bar = (g, L, d, [y0, y1], s, {cut, ...o} = {}) => beam(g, edges(L, d).map((e, i) => cut && !i ? cut : e).map(([t, b]) => [[t[0], s * y0, t[1]], [t[0], s * y1, t[1]], [b[0], s * y1, b[1]], [b[0], s * y0, b[1]]]), o);
// A piece across the chair: section in the side view about [x, z], along its
// slope `q` it is `w` broad and square to that `t` thick; bent by `f`(y).
function cross_(g, [x, z], q, w, t, half, {f = () => 0, n = 1, ...o} = {}) {
  const u = [Math.cos(q), 0, Math.sin(q)], v = [-Math.sin(q), 0, Math.cos(q)], c = [x, 0, z];
  beam(g, Array.from({length: n + 1}, (_, i) => { const y = -half + 2 * half * i / n, m = add(add(c, [0, y, 0]), mul(v, f(y))); return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => add(m, add(mul(u, a * w / 2), mul(v, b * t / 2)))); }), o);
}
// A bolt with a slotted head on the outer side, a nut on the inner one.
function bolt(g, [x, , z], y0, y1, s, near, far) {
  if (far) return; g.mat(BRASS); const r = near ? .0075 : .0072, n = near ? 14 : 6;
  g.tube([[x, s * y1, z], [x, s * (y1 + .0022), z]], r, n, {caps: true}); if (y0 !== null) g.tube([[x, s * (y0 - .004), z], [x, s * y0, z]], .006, 6, {caps: true});
  if (near) { g.mat('store/black-paint'); g.box([x - .0062, s * (y1 + .0022), z - .0006], [x + .0062, s * (y1 + .0026), z + .0006]); }
  g.mat(WOOD);
}
const slope = (P, k) => { const a = along(P, k - .01), b = along(P, k + .01); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
const byX = L => L.map(p => [p[0], p]), byZ = L => [...L].sort((a, b) => a[1] - b[1]).map(p => [p[1], p]);

// In a row of chairs seen nearly end on, the lit face of a slat, its dark side and the gap are
// each thinner than a dot from some 8 m, and the back broke up into white dashes, worst with
// white wall or sunlit deck in the gaps. In the photographs the gaps are dark. So the far form
// has a dark ground in them, 2 mm under the faces of the slats before and behind: along the
// row face and ground then lie in one plane and shine alike. P: middle line of the slats;
// `bend`(y): how far they are bent out of the plane.
function ground(g, P, half, bend = null) {
  g.mat('store/teak-worn'); const run = [0], ys = bend ? [-half, -half / 2, 0, half / 2, half] : [-half, half]; for (let i = 1; i < P.length; i++) run.push(run[i - 1] + len(sub(P[i], P[i - 1])));
  // One normal to each point, or a slit of light opens where two strips meet at an angle.
  const N = P.map((_, i) => unit(cross([0, 1, 0], sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]))));
  for (let i = 0; i + 1 < P.length; i++) for (const s of [1, -1]) for (let k = 0; k + 1 < ys.length; k++) { const [a, b] = [ys[k], ys[k + 1]], at = (j, y) => add(add(P[j], [0, y, 0]), mul(N[j], (bend ? bend(y) : 0) + s * .004)), [n, m] = [mul(N[i], s), mul(N[i + 1], s)]; face(g, [at(i, a), at(i, b), at(i + 1, b), at(i + 1, a)], [n, n, m, m], [[a, run[i]], [b, run[i]], [b, run[i + 1]], [a, run[i + 1]]]); }
  g.mat(WOOD);
}

// --- the back, with the middle legs ------------------------------------------------
function back(g, q) {
  const {near, far} = q, c = far ? 0 : near ? .003 : .0025, B = smoothed(BACK, near ? 2 : 1), Z = byZ(smoothed(BACK, 4)); g.mat(WOOD);
  for (const s of [-1, 1]) { bar(g, far ? [0, 5, 9, 12, 15].map(i => BACK[i]) : B, t => t > .9 ? .034 : DEEP, YB, s, {c}); }
  // Frame of the back at a height: forward is square to the stile.
  const frame = z => { const p = along(Z, z), a = along(Z, z - .02), b = along(Z, z + .02), up = unit([b[0] - a[0], 0, b[1] - a[1]]); return {o: [p[0], 0, p[1]], up, fwd: cross([0, 1, 0], up)}; };
  const top = frame(TOP), O = add(top.o, mul(top.up, .0225)), on = (u, v, t = 0) => add(add(O, [0, u, 0]), add(mul(top.up, v), mul(top.fwd, bow(u) + t)));
  // Slats, let into head board and rail.
  const low = frame(RAILZ), n = far ? 2 : near ? 10 : 5;
  for (const i of [-2, -1, 0, 1, 2]) {
    const y = i * PITCH, S = Array.from({length: n + 1}, (_, k) => { const t = k / n, z = RAILZ + .010 + (TOP + .032 - RAILZ - .010) * t, f = frame(Math.min(z, TOP)), m = z > TOP ? add(f.o, mul(f.up, z - TOP)) : f.o; return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => add(add(m, [0, y + a * SLAT, 0]), mul(f.fwd, bow(y) + b * .006))); });
    beam(g, S, {c: far ? 0 : .0015, ends: '', skip: far ? '13' : ''});
  }
  if (far) ground(g, [0, 1, 2].map(k => { const z = RAILZ + .010 + (TOP + .022 - RAILZ) * k / 2, f = frame(Math.min(z, TOP)); return z > TOP ? add(f.o, mul(f.up, z - TOP)) : f.o; }), YB[0], bow);
  { const m = far ? 1 : near ? 10 : 4, sec = y => { const p = add(low.o, [0, y, 0]); return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => add(p, add(mul(low.up, a * .0175), mul(low.fwd, bow(y) + b * .010)))); }; beam(g, Array.from({length: m + 1}, (_, i) => sec(-YB[0] + 2 * YB[0] * i / m)), {c: far ? 0 : .002, ends: ''}); }
  // The bar across the front of the middle legs, under the seat, screwed on.
  { const f = frame(.206), p = add(f.o, mul(f.fwd, DEEP / 2 + .0095)), t = Math.atan2(f.up[2], f.up[0]); cross_(g, [p[0], p[2]], t, .040, .019, BAR, {c: far ? 0 : .002}); if (!far) for (const s of [-1, 1]) screw(g, add(add(p, [0, s * .194, 0]), mul(f.fwd, .0096)), f.fwd, near); }
  head(g, q, on, top);
  for (const s of [-1, 1]) { bolt(g, A, YB[0], .244, s, near, far); }
}
function screw(g, p, n, near) { g.mat(BRASS); g.tube([p, add(p, mul(n, .0012))], .0045, near ? 10 : 5, {caps: true}); g.mat(WOOD); }

const T = .0145; // half the thickness of the head board
function head(g, {near, far, maker, card}, on, top) {
  const half = far ? [0, 2, 4, 6, 8, 11, 15].map(i => HEAD[i]) : near ? through(HEAD, 3) : HEAD, ring = [...half, ...half.slice(1, -1).reverse().map(([u, v]) => [-u, v])], N = ring.length, C = far ? 0 : .004;
  const inn = ring.map((p, i) => { const a = ring[(i + N - 1) % N], b = ring[(i + 1) % N], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return [p[0] + d[1] / l * C, p[1] - d[0] / l * C]; });
  const uv = (u, v) => [v + .31, u + .4], dirs = ring.map((p, i) => { const a = ring[(i + N - 1) % N], b = ring[(i + 1) % N], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return add(mul([0, 1, 0], -d[1] / l), mul(top.up, d[0] / l)); });
  const F = u => unit(add(top.fwd, [0, -.032 * u / .1945 ** 2, 0]));
  // The edge all round, with its arrises taken off.
  const rows = far ? [[ring, -T, 1], [ring, T, 1]] : [[inn, -T, 0], [ring, -T + C, 1], [ring, T - C, 1], [inn, T, 0]], star = maker === 'british' && !far;
  g.mat(WOOD);
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, [a, ta, ka] = rows[r], [b, tb, kb] = rows[r + 1], nn = (k, t, e) => k ? dirs[e] : mul(F(ring[e][0]), Math.sign(t)), run = Math.abs(ring[i][0] + ring[i][1]);
    face(g, [on(...a[i], ta), on(...a[j], ta), on(...b[j], tb), on(...b[i], tb)], [nn(ka, ta, i), nn(ka, ta, j), nn(kb, tb, j), nn(kb, tb, i)], [[ta, run], [ta, run + .03], [tb, run + .03], [tb, run]]);
  }
  // Front and back, in upright strips so that they follow the bend.
  const S = .0225, us = [...new Set(inn.map(p => +Math.abs(p[0]).toFixed(5)))].sort((a, b) => a - b), keys = [...us.map(u => -u).reverse(), ...us].filter((u, i, a) => !i || u - a[i - 1] > 1e-5), hit = u => { const v = []; for (let i = 0; i < N; i++) { const a = inn[i], b = inn[(i + 1) % N]; if ((a[0] - u) * (b[0] - u) <= 0 && Math.abs(a[0] - b[0]) > 1e-9) v.push(a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])); else if (Math.abs(a[0] - u) < 1e-9) v.push(a[1]); } return [Math.min(...v), Math.max(...v)]; };
  const cols = star ? [...keys.filter(u => Math.abs(u) > S + .001), -S, S].sort((a, b) => a - b) : keys;
  for (const t of [-T, T]) for (let i = 0; i + 1 < cols.length; i++) {
    const [a, b] = [cols[i], cols[i + 1]], e = 2e-5, p = hit(a + (a < 0 ? e : -e) * (Math.abs(a) > .2 ? 1 : 0)), r = hit(b + (b > 0 ? -e : e) * (Math.abs(b) > .2 ? 1 : 0)), n = u => mul(F(u), Math.sign(t)), quad = (v0, v1, w0, w1) => face(g, [on(a, v0, t), on(b, w0, t), on(b, w1, t), on(a, v1, t)], [n(a), n(b), n(b), n(a)], [uv(a, v0), uv(b, w0), uv(b, w1), uv(a, v1)]);
    if (star && t > 0 && a === -S) { const m = .036; quad(p[0], m - S, r[0], m - S); quad(m + S, p[1], m + S, r[1]); cut(g, on, F(0), uv, m, S); } else quad(p[0], p[1], r[0], r[1]);
  }
  if (far) return;
  if (star) { frame(g, (u, v, d = 0) => on(-u, v, -T - d), mul(top.fwd, -1), .0, .034, near, card); return; }
  // Holman's: no star, the frame for the card on the front, to the sitter's right.
  frame(g, (u, v, d = 0) => on(u, v, T + d), top.fwd, -.199, .022, near, card, .19);
}
// The star of the line, cut with a chisel: five points, each with a ridge
// falling to the middle. The field round it is drawn in one with it.
function cut(g, on, n, uv, m, S) {
  const R = .0175, r = .0070, deep = .0024, P = Array.from({length: 10}, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r : R; return [k * Math.cos(a), k * Math.sin(a) - .001]; });
  const box = P.map(([x, y]) => { const k = S / Math.max(Math.abs(x), Math.abs(y)); return [x * k, y * k]; }), corner = (a, b) => Math.abs(Math.abs(a[0]) - S) < 1e-9 !== Math.abs(Math.abs(b[0]) - S) < 1e-9 ? [Math.sign(a[0] + b[0]) * S, Math.sign(a[1] + b[1]) * S] : null, at_ = ([x, y], d = 0) => on(x, m + y, T - d), w = ([x, y]) => uv(x, m + y);
  for (let i = 0; i < 10; i++) {
    const j = (i + 1) % 10, k = corner(box[i], box[j]); g.mat(WOOD);
    face(g, [at_(P[i]), at_(P[j]), at_(box[j]), at_(box[i])], [n, n, n, n], [P[i], P[j], box[j], box[i]].map(w)); if (k) face(g, [at_(box[i]), at_(box[j]), at_(k)], [n, n, n], [box[i], box[j], k].map(w));
    const a = at_(P[i]), b = at_(P[j]), c = at_([0, -.001], deep); let q = unit(cross(sub(b, a), sub(c, a))); if (dot(q, n) < 0) q = mul(q, -1); g.mat('store/teak-dark'); face(g, [a, b, c], [q, q, q], [P[i], P[j], [0, 0]].map(w));
  }
  g.mat(WOOD);
}
// Brass frame for a card, open at the top: .083 by .062, four screws.
function frame(g, on, n, u, v, near, card, lean = 0) {
  const w = .0415, h = .029, b = .0055, P = (x, y, d) => on(u + x * Math.cos(lean) - y * Math.sin(lean), v + x * Math.sin(lean) + y * Math.cos(lean), d);
  g.mat(PLATE);
  const strip = (x0, y0, x1, y1) => { const q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], f = q.map(([x, y]) => P(x, y, .0022)), z = q.map(([x, y]) => P(x, y, 0)), mid = mul(f.reduce(add), .25); face(g, f, [n, n, n, n], q); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, o = unit(sub(mul(add(f[i], f[j]), .5), mid)); face(g, [z[i], z[j], f[j], f[i]], [o, o, o, o], [[0, 0], [.03, 0], [.03, .002], [0, .002]]); } };
  strip(-w, -h, w, -h + b); strip(-w, h - b, w, h); strip(-w, -h + b, -w + b, h - b); strip(w - b, -h + b, w, h - b);
  if (near) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = P(x * (w - .002), y * (h + .0005), 0); g.mat(PLATE); g.tube([p, add(p, mul(n, .0024))], .0062, 12, {caps: true}); g.mat(BRASS); g.tube([add(p, mul(n, .0024)), add(p, mul(n, .0032))], .003, 10, {caps: true}); }
  if (card) { g.mat('store/paper-cream'); const q = [[-w + b, -h + b], [w - b, -h + b], [w - b, h - b], [-w + b, h - b]]; face(g, q.map(([x, y]) => P(x, y, .0007)), [n, n, n, n], q); }
  g.mat(WOOD);
}

// --- the seat, with the rear legs ------------------------------------------------------
const FR = [.400 + X0, .828 + X0, .134]; // the opening for the cane: from, to, half its breadth
function seat(g, {near, far}) {
  const c = far ? 0 : near ? .003 : .0025, P = byX(smoothed(SEAT, 4)); g.mat(WOOD);
  for (const s of [-1, 1]) bar(g, far ? [0, 3, 6, 10, 13].map(i => SEAT[i]) : smoothed(SEAT, near ? 2 : 1), t => t < .1 ? .032 : DEEP, YS, s, {c});
  const x1 = .8955 + X0, q1 = .05; cross_(g, [x1, .3815], q1, .044, .027, .241, {c: far ? 0 : .003});
  cross_(g, [.329 + X0, .2985], .06, .044, .024, .241, {c: far ? 0 : .003});              // the cleat that stops the back
  cross_(g, [.050 + X0, .0735], .93, .032, .017, YS[0], {c: far ? 0 : .002, ends: ''});    // between the rear feet
  // The caned frame between the rails, .022 thick, dished as they are.
  const up = .005, line = (a, b, n) => Array.from({length: n + 1}, (_, i) => { const p = along(P, a + (b - a) * i / n); return [p[0], p[1] + up]; });
  for (const s of [-1, 1]) bar(g, line(.362 + X0, .874 + X0, far ? 2 : near ? 12 : 6), .022, [FR[2], .173], s, {c: far ? 0 : .0015, ends: ''});
  for (const [a, b] of [[.362 + X0, FR[0]], [FR[1], .874 + X0]]) { const m = (a + b) / 2, p = along(P, m); cross_(g, [m, p[1] + up], slope(P, m), b - a, .0216, FR[2], {c: 0, ends: ''}); }
  if (!far) for (const s of [-1, 1]) { bolt(g, SB, YB[0], YS[1], s, near); bolt(g, SF, YS[0], YP[1], s, near); }
  weave(g, P, up + .0085, near, far);
}
// Six-way cane: pairs of strands both ways and one strand on each slant, as on
// the survivor. Seen from farther off a pair is one strand of the same breadth.
function weave(g, P, up, near, far) {
  const [a, b, h] = FR, sag = (x, y) => (near ? .006 : .002) * (1 - ((2 * x - a - b) / (b - a)) ** 2) * (1 - (y / h) ** 2), on = (x, y, d = 0) => { const p = along(P, x); return [p[0], y, p[1] + up - sag(x, y) + d]; }, Nup = [0, 0, 1];
  if (far) { g.mat(CANEFAR); for (const s of [1, -1]) face(g, [on(a, -h), on(b, -h), on(b, h), on(a, h)], Array(4).fill(mul(Nup, s)), [[0, 0], [0, b - a], [2 * h, b - a], [2 * h, 0]]); return; }
  g.mat(CANE); const e = near ? .0127 : .0127, line = (p, q, w, n, lift) => {
    const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), o = [-d[1] / l * w / 2, d[0] / l * w / 2];
    for (let i = 0; i < n; i++) { const A = i / n, B = (i + 1) / n, at = (t, k) => { const x = Math.min(b, Math.max(a, p[0] + d[0] * t + k * o[0])), y = Math.min(h, Math.max(-h, p[1] + d[1] * t + k * o[1])); return on(x, y, lift); }, q4 = [at(A, -1), at(B, -1), at(B, 1), at(A, 1)], t4 = [[0, A * l], [0, B * l], [w, B * l], [w, A * l]]; face(g, q4, Array(4).fill(Nup), t4); face(g, q4.map(p => add(p, [0, 0, -.0008])), Array(4).fill([0, 0, -1]), t4); }
  };
  const nx = Math.round((b - a) / e), ny = Math.round(2 * h / e), off = near ? [-.0016, .0016] : [0], w = near ? .0024 : .0044;
  for (let i = 0; i < ny; i++) for (const o of off) line([a, -h + (i + .5) * 2 * h / ny + o], [b, -h + (i + .5) * 2 * h / ny + o], w, near ? 6 : 1, 0);
  for (let i = 0; i < nx; i++) for (const o of off) line([a + (i + .5) * (b - a) / nx + o, -h], [a + (i + .5) * (b - a) / nx + o, h], w, near ? 4 : 1, .0006);
  // The slants go through the corners between the pairs.
  const dx = (b - a) / nx, dy = 2 * h / ny; for (const k of [1, -1]) for (let i = -ny + 1; i < nx; i++) { const t0 = Math.max(0, -i), t1 = Math.min(ny, nx - i); if (t1 - t0 < 1) continue; line([a + (i + t0) * dx, k * (-h + t0 * dy)], [a + (i + t1) * dx, k * (-h + t1 * dy)], near ? .0028 : .0030, near ? 4 : 1, .0011 + (k > 0 ? .0005 : 0)); }
  // The strip that hides the holes.
  const z = .0022, R = [[a, -h], [b, -h], [b, h], [a, h]]; for (let i = 0; i < 4; i++) line(R[i], R[(i + 1) % 4], .006, near ? 8 : 3, z);
}

// --- front legs, arms ----------------------------------------------------------------------
function prop(g, {near, far}) {
  g.mat(WOOD); for (const s of [-1, 1]) bar(g, far ? [0, 3, 5, 7, 10].map(i => PROP[i]) : smoothed(PROP, near ? 3 : 1), t => .036 + .003 * Math.sin(Math.PI * t), YP, s, {cut: CUT, c: far ? 0 : near ? .003 : .0025});
  const p = along(byZ(PROP), .185); cross_(g, p, -1.2, .036, .019, YP[0], {c: far ? 0 : .002, ends: ''});
  // The hinge under the arm: knuckle, and the leaf let on to the back of the leg.
  if (!far) { g.mat(BRASS); for (const s of [-1, 1]) { const [y0, y1] = [s * (YP[0] + .003), s * (YP[1] - .003)], [x, , z] = H, d = [.0245, -.0315]; g.tube([[x, y0, z], [x, y1, z]], .0028, near ? 8 : 4, {caps: true}); beam(g, [[x + .001, z - .001], [x + d[0], z + d[1]]].map(([a, b]) => [[a + .0016, y0, b + .0012], [a + .0016, y1, b + .0012], [a - .0002, y1, b - .0002], [a - .0002, y0, b - .0002]]), {c: 0}); } g.mat(WOOD); }
}
function arm(g, {near, far}) {
  const ids = far ? [0, 2, 4, 6, 8, 10, 13] : ARMT.map((_, i) => i), t = ids.map(i => ARMT[i]), b = ids.map(i => ARMB[i]), k = near ? 3 : 1, tt = smoothed(t, k), bb = smoothed(b, k), y0 = [[.275 + X0, .2115], [.353 + X0, .2435]], y1 = [[.262 + X0, .2415], [.353 + X0, .278], [.52 + X0, .2835], [.74 + X0, WIDE]]; // bent outward past the seat rail, which comes up inside it
  g.mat(WOOD); for (const s of [-1, 1]) beam(g, tt.map((p, i) => { const q = bb[i], m = (p[0] + q[0]) / 2, a = s * along(y0, m), c = s * along(y1, m); return [[p[0], a, p[1]], [p[0], c, p[1]], [q[0], c, q[1]], [q[0], a, q[1]]]; }), {c: far ? 0 : near ? .0045 : .004});
}

// --- the leg rest -----------------------------------------------------------------------------
function rest(g, {near, far}) {
  const c = far ? 0 : .002, D = .030, L_ = smoothed(REST, near ? 4 : 1), P = far ? [REST[0], REST[2], REST[4]] : L_; g.mat(WOOD);
  cross_(g, [.946 + X0, .3810], -.03, .041, .027, .241, {c: far ? 0 : .003});
  cross_(g, TOE.at, TOE.q, TOE.w, TOE.t, FOOT, {c: far ? 0 : .004});
  for (const s of [-1, 1]) bar(g, P, D, YR, s, {c, ends: ''});
  // The slats lie flush on top and are thinner, which leaves room for the legs.
  const up = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * (D / 2 - .0065), p[1] + (b[0] - a[0]) / l * (D / 2 - .0065)]; });
  for (const i of [-2, -1, 0, 1, 2]) bar(g, up, .013, [i * RP - SLAT, i * RP + SLAT], 1, {c: far ? 0 : .0015, ends: '', skip: far ? '13' : ''});
  if (far) { ground(g, up.map(([x, z]) => [x, 0, z]), YR[0]); return; }
  for (const s of [-1, 1]) bolt(g, L, null, YR[1], s, near);
  g.mat(BRASS); for (const s of [-1, 1]) g.tube([[K[0], s * .15 - .025, K[2]], [K[0], s * .15 + .025, K[2]]], .0038, near ? 10 : 5, {caps: true}); g.mat(WOOD);
}
function legs(g, {near, far}) {
  g.mat(WOOD); for (const s of [-1, 1]) bar(g, far ? [0, 3, 6].map(i => LEG[i]) : smoothed(LEG, near ? 3 : 1), .029, YL, s, {cut: WEDGE, c: far ? 0 : .002});
  cross_(g, along(byZ(LEG), .125), -1.45, .028, .013, YL[0], {c: far ? 0 : .0015, ends: ''});
}

// --- what the deck steward brings ---------------------------------------------------------------
// A travelling rug laid across the leg rest, short of the wedges and the foot
// board, hanging down at both sides; drawn on both faces.
function rug(g, near, far) {
  g.mat('store/blanket-brown'); const m = far ? 2 : near ? 8 : 4, P = byX(REST), E = .232;
  const ys = far ? [-.40, -E, E, .40] : near ? [-.40, -.36, -.32, -.28, -.25, -E, -.21, -.1, 0, .1, .21, E, .25, .28, .32, .36, .40] : [-.40, -.30, -.245, -E, E, .245, .30, .40];
  const rows = Array.from({length: m + 1}, (_, i) => { const t = i / m, p = along(P, .985 + X0 + .235 * t); return ys.map(y => { const a = Math.abs(y), h = Math.max(0, a - E), wave = far ? 0 : .007 * Math.sin(3 * Math.PI * t + (y > 0 ? 1 : 0)) * Math.min(1, h / .08); return [p[0], Math.sign(y) * (Math.min(a, E) + Math.min(h, .013) + wave), p[1] + .019 - Math.max(0, h - .006)]; }); });
  g.loft(rows, {both: true});
}
// A pillow against the head of the back: two bellied faces sewn together.
function cushion(g, near, far) {
  g.mat('store/rep-green'); const n = far ? 2 : near ? 9 : 5, m = far ? 2 : near ? 6 : 4, [p, a, b] = [.76, .73, .79].map(z => along(byZ(BACK), z)), up = unit([b[0] - a[0], 0, b[1] - a[1]]), f = cross([0, 1, 0], up), O = add([p[0], 0, p[1]], mul(f, .042));
  const at = (i, k, s) => { const u = 2 * i / n - 1, v = 2 * k / m - 1, w = .19 * u * (1 - .06 * (1 - v * v)), h = .125 * v * (1 - .07 * (1 - u * u)), t = Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4))); return add(O, add([0, w, 0], add(mul(up, h), mul(f, s * .05 * t)))); };
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const c = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]], nn = ([i, k]) => { const q = unit(cross(sub(at(Math.min(n, i + .5), k, s), at(Math.max(0, i - .5), k, s)), sub(at(i, Math.min(m, k + .5), s), at(i, Math.max(0, k - .5), s)))); return dot(q, f) * s < 0 ? mul(q, -1) : q; };
    face(g, c.map(([i, k]) => at(i, k, s)), c.map(nn), c.map(([i, k]) => [.38 * i / n, .25 * k / m]));
  }
}

const DRAW = {lift: back, seat, prop, arm, rest, legs};
export default {
  name: 'deck-chair', label: 'Folding deck chair',
  evidence: 'The chair of the Mackay-Bennett by R. Holman & Co., RR Auction 2012; the chair of the Mackay-Bennett sold by Aldridge in 2015; on Titanic: st0312, 10 April, st0394 and st0399, 11 April 1912',
  status: 'photograph',
  note: 'Beech, by the catalogue of the survivor; varnished, by the shine and dark tone on board. Length and breadth as published, 54 x 22.5 inches; the rest from its photograph, to about 20 mm. Its height is published as 959 mm; the photograph asks for 980 to 1000, and we have 978. The way it folds follows from its pivots and agrees with the stacks in st0394. Thickness of the pieces, rug and cushion are inferred.',
  mount: 'floor', budget: 5000, wear: 2, material: WOOD,
  // british: a star in the head board, the card frame behind; holman: no star,
  // the frame in front. folded: stowed on end; lean: degrees farther back, as in a nest.
  // rest 'down': the leg rest hangs to the deck, its legs turned in, as they waited along
  // the house. rug: with rug and cushion.
  options: {form: 'plain', folded: false, lean: 0, rest: 'up', maker: 'british', card: false, rug: false},
  forms: {near: {with: {form: 'near'}, at: 1.3}, far: {with: {form: 'far'}, at: 7}}, // sooner than the size of a gap asks: see ground()
  works: W, look: [.45, 0, .5], foot: [0, -.286, 1.46, .286],
  photos: [
    {file: 'found/deck-chair/rr-2012-1.jpg', note: 'Survivor, R. Holman & Co., Boston', light: 'day', shift: true, crop: [0, 150, 850, 720],
      points: [[A[0], -.246, A[2], 133, 421], [SF[0], -YP[1], SF[2], 350.5, 520], [SB[0], -YS[1], SB[2], 228, 553], [.875 + X0, -.263, 0, 484.5, 696], [.875 + X0, .263, 0, 580.5, 575], [X0, -.227, 0, 122.5, 667], [.562 + X0, -.1945, 0, 342, 670], [1.342 + X0, -.17, 0, 798, 680], [1.342 + X0, .17, 0, 833, 605], [.966 + X0, -.241, .394, 502, 470], [.966 + X0, .241, .394, 577, 400], [.168, -.262, .868, 34.3, 273.6], [.168, .262, .868, 187, 214]]},
    {file: 'found/deck-chair/aldridge-2015-265948_81_36120_NKFDMuEUe.jpg', note: 'Survivor with the star', light: 'day'},
    {file: 'found/deck-chair/liveauctioneers-136263507.jpg', note: 'White Star chair, ship not known', light: 'day'},
  ],
  draw(g, p) {
    const q = {...p.with, near: p.with.form === 'near', far: p.with.form === 'far'}; seed = .1;
    if (q.folded || q.rest === 'down') { const v = q.folded ? stowed() : letDown.state, all = () => { for (const [n, f] of Object.entries(DRAW)) { p.move(n, () => {}); g.at(W.place(v, n), () => f(g, q)); } }; if (q.folded && q.lean) g.at(leaned(q.lean), all); else all(); return; }
    for (const [n, f] of Object.entries(DRAW)) p.move(n, () => { f(g, q); if (q.rug && n === 'rest') rug(g, q.near, q.far); if (q.rug && n === 'lift') cushion(g, q.near, q.far); });
  },
};
