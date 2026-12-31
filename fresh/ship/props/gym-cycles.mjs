// The two racing cycles of the gymnasium with their drive to the dial, and the hands of the dial.
//
// How the force goes: pedals -> cranks and chain ring -> chain -> small ring on the axle of the
// weighted wheel -> at the after end of the axle a worm, under it a wheel on a shaft to the wall ->
// grooved pulley -> cord -> pulley behind the board -> second cord -> large disc on the arbor of
// the hand. White hand and white pulley are the first cycle, black ones the second. A brake band
// round the wheel sets how hard it goes: on the first drawn tight by a turnbuckle and wing screws,
// on the second hung on a spring balance, which reads the pull.
//
// They are not a pair (H1730): the first has a chain case and sloping tubes, the second an open
// chain, a level tube bent from its rear post, a post under that and the balance.
//
// Axes: x forward, y inboard with the wall at 0, z up from the deck; x = 0 between the machines.
// Each cycle is drawn in a frame of its own: u towards the wall from the axle, v aft, w up.
import {works} from '../works.mjs';
import {FINE, TAU, BLACK, BRIGHT, STEEL, HIDE, DARK, ASH, range, mix, sides, onY, onX, toward, turnY, bar, nut, slab, course, belt, strap, place} from './_gym.mjs';

export const RACE = {x: 11.195, wall: 5.244, dial: [11.50, 1.50], cycles: [10.82, 11.57]};
export const TRAIN = {ring: 48, small: 16, worm: 14, starts: 2, groove: .028, back: .070, less: .012, disc: .144};
// Turns of the cranks to one round of the hand, which is 440 yards by the figures of the dial.
export const LAP = TRAIN.disc / TRAIN.less * TRAIN.back / TRAIN.groove * TRAIN.worm / TRAIN.starts * TRAIN.small / TRAIN.ring;
const PITCH = .0127, chain = z => PITCH / 2 / Math.sin(Math.PI / z), AXLE = 4.33 - RACE.wall, W = {z: .325, R: .212}, DROP = .024, SH = .085; // half inch chain
const M = {module: .0022}, WORM = DROP - TRAIN.worm * M.module / 2, CORD = {y: -.125, z: W.z - DROP}, D = [RACE.dial[0] - RACE.x, RACE.dial[1]];
export const CYCLES = {
  a: {x: RACE.cycles[0] - RACE.x, B: [-.365, .315], rear: -.555, seat: .930, back: [D[0] - .24, 1.0], y: [-.030, -.016], hand: {q: 2.40, l: .62, out: .045, mat: 'store/gloss-white', r: .0095}},
  b: {x: RACE.cycles[1] - RACE.x, B: [-.260, .310], rear: -.555, seat: .975, back: [D[0] + .16, 1.0], y: [-.040, -.052], hand: {q: .12, l: .60, out: .030, mat: BLACK, r: .0055}},
};
const frame = C => ({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [C.x, AXLE, 0], flip: false}), to = (C, [u, v, w]) => [C.x - v, AXLE + u, w];

export const drive = works((() => {
  const parts = {}, links = [], touch = [], f = [-1, 0, 0], y = [0, 1, 0], turns = {}, drives = {};
  for (const [k, C] of Object.entries(CYCLES)) {
    const n = s => s + k.toUpperCase(), sh = C.x - SH;
    Object.assign(parts, {
      [n('crank')]: {turn: f, at: to(C, [C.B[0], 0, C.B[1]])}, [n('wheel')]: {turn: f, at: to(C, [0, 0, W.z])}, [n('shaft')]: {turn: y, at: [sh, 0, CORD.z]},
      [n('back')]: {turn: y, at: [C.back[0], 0, C.back[1]]}, [n('hand')]: {turn: y, at: [D[0], 0, D[1]]},
    });
    links.push(
      {name: n('chain'), belt: [n('crank'), n('wheel')], sprockets: [TRAIN.ring, TRAIN.small]},
      {name: n('worm'), worm: [n('wheel'), n('shaft')], teeth: TRAIN.worm, module: M.module, radius: WORM, starts: TRAIN.starts, hand: 'left', width: .012, angle: 20, play: .24},
      {name: n('cord'), belt: [n('shaft'), n('back')], radii: [TRAIN.groove, TRAIN.back]}, {name: n('second'), belt: [n('back'), n('hand')], radii: [TRAIN.less, TRAIN.disc]});
    const t = (a, b, why, at, r) => touch.push([n(a), b, why, {at, r}]);
    t('crank', 'frame', 'its axle in the bracket', to(C, [C.B[0], 0, C.B[1]]), .045); for (const v of [-.055, .055]) t('wheel', 'frame', 'its axle in the lugs of the fork', to(C, [.012, v, W.z]), .034);
    t('shaft', 'frame', 'its bearing in the clamp on the fork', [sh, AXLE + .038, CORD.z], .032); t('shaft', 'frame', 'its bearing on the post before the wall', [sh, CORD.y - .030, CORD.z], .022);
    t('back', 'frame', 'its pin in the plate behind the board', [C.back[0], -.008, C.back[1]], .014); t('hand', 'frame', 'the arbor in the plate behind the board', [D[0], -.008, D[1]], .020);
    t('shaft', 'frame', 'the cord in the groove of its pulley', [sh, CORD.y, CORD.z], .038); t('back', 'frame', 'the cord in the groove of its pulley', [C.back[0], C.y[0], C.back[1]], .078); t('back', 'frame', 'the second cord in its groove', [C.back[0], C.y[1], C.back[1]], .018); t('hand', 'frame', 'the second cord in the groove of the disc', [D[0], C.y[1], D[1]], .152);
    if (k === 'a') { t('crank', 'frame', 'the axle goes into the chain case', to(C, [C.B[0], -.078, C.B[1]]), .030); t('wheel', 'frame', 'the axle goes into the chain case', to(C, [0, -.078, W.z]), .030); }
    else { t('crank', 'frame', 'the chain lies on its ring', to(C, [C.B[0], -.078, C.B[1]]), .108); t('wheel', 'frame', 'the chain lies on its ring', to(C, [0, -.078, W.z]), .042); }
    turns[n('hand')] = [1, .001]; drives[k] = {part: n('crank'), unit: 'turns', from: 0, to: LAP, rest: 0, secs: LAP / 60 * 60, by: 'the rider on the pedals, one round of the dial'};
  }
  touch.push(['handA', 'handB', 'one arbor runs in the other', {at: [D[0], -.07, D[1]], r: .080}]);
  delete turns.handB; return {parts, links, touch, driver: drives.a, drives: {second: drives.b}, turns};
})());

// --- pieces ------------------------------------------------------------------------
const tube = (g, F, P, r, n = 12) => g.tube(P, r, sides(F, n), {caps: true});
// A rounded path through points, for bent tubes.
const bent = (P, m) => range(0, P.length - 1, (P.length - 1) * m).map(t => { const i = Math.min(P.length - 2, Math.floor(t)), q = t - i, [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; return b.map((_, k) => b[k] + .5 * q * (c[k] - a[k] + q * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + q * (3 * (b[k] - c[k]) + d[k] - a[k])))); });
const flange = (g, F, u, v, r = .017) => { if (F.far) return; const z = .062; g.mat(BRIGHT); g.at(place(u, v, z), () => g.turn([[.036, 0], [.036, .004], [r + .005, .006], [r + .004, .016], [r, .018]], sides(F, 22))); if (!F.far) for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + .5; nut(g, F, [u + .028 * Math.cos(q), v + .028 * Math.sin(q), z + .004], [0, 0, 1], .005); } g.mat(BLACK); };
const collar = (g, F, a, b, r) => { if (F.far) return; g.mat(BRIGHT); tube(g, F, [a, b], r, 18); g.mat(BLACK); };
// Toothed ring for a roller chain, in the u-w plane.
function sprocket(g, F, [u, w], z, v0, v1) {
  const r = chain(z), P = F.near ? range(0, z - 1, z - 1).flatMap(i => [[-.24, .0040], [-.10, .0045], [.10, .0045], [.24, .0040], [.38, -.0034], [.62, -.0034]].map(([k, d]) => { const a = (i + k) / z * TAU; return [u + (r + d) * Math.cos(a), w + (r + d) * Math.sin(a)]; })) : range(0, TAU, F.far ? 10 : 24).slice(1).map(a => [u + r * Math.cos(a), w + r * Math.sin(a)]);
  slab(g, P, v0, v1);
}
// The chain: links with plates and rollers near, a band farther off.
function links(g, F, a, za, b, zb, v) {
  const C = course(a, chain(za), b, chain(zb), F.near ? 24 : 10); g.mat(STEEL); if (!F.near) { belt(g, C, v - .004, v + .004, .008); return; }
  const L = [0]; C.forEach((p, i) => { const q = C[(i + 1) % C.length]; L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }); const N = Math.round(L.at(-1) / PITCH), at = s => { s = (s % L.at(-1) + L.at(-1)) % L.at(-1); let i = 0; while (L[i + 1] < s) i++; const p = C[i], q = C[(i + 1) % C.length], t = (s - L[i]) / (L[i + 1] - L[i] || 1); return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; };
  for (let i = 0; i < N; i++) { const p = at(i / N * L.at(-1)), q = at((i + 1) / N * L.at(-1)), d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), e = [d[0] / l, d[1] / l], o = i % 2 ? .0046 : .0034; for (const s of [1, -1]) g.at({X: [e[0], 0, e[1]], Y: [0, 1, 0], Z: [-e[1], 0, e[0]], o: [p[0], v + s * o, p[1]], flip: false}, () => g.box([-.0035, -.0005, -.0038], [l + .0035, .0005, .0038], {})); turnY(g, p[0], p[1], [[.0035, v - .0028], [.0035, v + .0028]], 6); }
}
// Pull of a band round a wheel: from a point in space to where it leaves the rim.
const leaves = (p, r, side) => { const d = Math.hypot(p[0], p[1] - W.z), a = Math.atan2(p[1] - W.z, p[0]) + side * Math.acos(r / d); return a; };
function saddle(g, F, C) {
  // Hide over a frame of wire on two coil springs, with a clip on its pillar; the nose towards the wall.
  const S = C.seat, u0 = C.rear - .195, L = .300, M = F.far ? 3 : F.near ? 14 : 8, T = F.far ? 2 : F.near ? 8 : 4, half = t => t < .08 ? .070 + .016 * Math.sin(t / .08 * Math.PI / 2) : .018 + .068 * (1 - (t - .08) / .92) ** 1.9; g.mat(HIDE);
  const rows = range(0, 1, M).map(t => range(-1, 1, T).map(s => [u0 + L * t - .012 * (1 - s * s) * (t < .02 ? 1 : 0), half(t) * s, S + .014 - .024 * Math.abs(s) ** 2.6 - .016 * Math.sin(Math.min(1, t * 1.15) * Math.PI) - .010 * t])), skirt = t => .020 + .022 * t; g.loft(rows, {flip: true}); g.loft(rows.map(r => r.map(p => [p[0], p[1] * .97, p[2] - .004])));
  for (const e of [0, T]) g.loft([rows.map(r => r[e]), rows.map((r, i) => [r[e][0], r[e][1] * .97, r[e][2] - skirt(i / M)])], {flip: e === 0}); g.loft([rows[0], rows[0].map(p => [p[0] + .004, p[1] * .97, p[2] - .024])]); g.loft([rows[M], rows[M].map(p => [p[0] - .004, p[1] * .97, p[2] - .038])], {flip: true});
  const pu = C.rear + .035; g.mat(BRIGHT); if (!F.far) {
    for (const s of [1, -1]) { const v = s * .052; if (F.near) g.tube(range(0, 1, 45).map(t => [u0 + .035 + .0135 * Math.cos(t * TAU * 5), v + .0135 * Math.sin(t * TAU * 5), S - .072 + .062 * t]), .0021, 5); else g.at(place(u0 + .035, v, S - .072), () => g.turn([[.0145, 0], [.0145, .062]], 8)); g.at(place(u0 + .035, v, S - .076), () => g.turn([[0, 0], [.016, 0], [.016, .004], [0, .004]], sides(F, 12))); tube(g, F, bent([[u0 + .035, v, S - .076], [u0 + .10, v * .55, S - .082], [pu, s * .016, S - .066], [u0 + .24, s * .010, S - .040], [u0 + .285, s * .004, S - .026]], F.near ? 5 : 2), .0032, 7); } bar(g, [u0 + .035, -.056, S - .078], [u0 + .035, .056, S - .078], .0035, 7);
    g.box([pu - .015, -.024, S - .082], [pu + .015, .024, S - .054], {bevel: .003}); nut(g, F, [pu, .024, S - .068], [0, 1, 0], .009); nut(g, F, [pu, -.024, S - .068], [0, -1, 0], .009);
  } return pu;
}
function bars(g, F, S, z) {
  // Stem with its collar and the bar, which drops a little and comes back and up to the rider.
  g.mat(BRIGHT); tube(g, F, [[S, 0, z - .020], [S, 0, z + .018]], .019, 18); if (!F.far) { g.at(place(S, 0, z + .018), () => g.turn([[.019, 0], [.012, .006], [.007, .018], [0, .019]], sides(F, 14))); nut(g, F, [S - .018, 0, z], [-1, 0, 0], .008); }
  const half = [[S, 0, z], [S, .10, z - .001], [S - .012, .185, z - .008], [S - .070, .232, z + .004], [S - .150, .240, z + .040], [S - .235, .240, z + .060]], P = [...half.slice(1).reverse().map(([a, b, c]) => [a, -b, c]), ...half]; g.tube(bent(P, F.far ? 1 : F.near ? 7 : 3), .0115, sides(F, 14));
  g.mat(DARK); for (const s of [1, -1]) g.tube(range(0, 1, F.far ? 1 : 6).map(t => [S - .215 - .135 * t, s * .240, z + .056 + .020 * t]), t => .0145 + .0045 * Math.sin(t * Math.PI), sides(F, 14), {caps: true});
}
function board(g, F) { // black board on two pale cross pieces with round ends (st0292, H1730)
  g.mat(BLACK); g.box([-.790, -.14, .035], [.210, .14, .062], {bevel: .004}); g.mat(ASH); for (const u of [-.715, .135]) { g.box([u - .035, -.130, 0], [u + .035, .130, .0352], {}); for (const s of [1, -1]) { const q = range(0, Math.PI, F.far ? 2 : 8), ring = q.map(a => [u + .035 * Math.cos(a), s * (.130 + .030 * Math.sin(a))]); g.loft([ring.map(p => [...p, 0]), ring.map(p => [...p, .0352])], {both: true}); g.fill(s > 0 ? ring : [...ring].reverse(), ([a, b]) => [a, b, .0352], {step: 9}); } }
}
// Fork: two posts from the board that arch together over the wheel into the stem.
function fork(g, F, S, z1) {
  g.mat(BLACK); const N = F.far ? 1 : F.near ? 6 : 3; for (const s of [1, -1]) { tube(g, F, bent([[S, s * .055, .062], [S, s * .055, .30], [S, s * .055, .56], [S, s * .050, .625], [S, s * .030, .678], [S, s * .006, .712]], N), .0145, 14); flange(g, F, S, s * .055, .0145);
    slab(g, [[-.018, W.z - .018], [S + .004, W.z - .020], [S + .004, W.z + .020], [-.018, W.z + .018]], s * .055 - .005, s * .055 + .005); }
  tube(g, F, [[S, 0, .700], [S, 0, z1 - .27]], .0185, 16); collar(g, F, [S, 0, .706], [S, 0, .722], .0215); collar(g, F, [S, 0, z1 - .285], [S, 0, z1 - .262], .0225); tube(g, F, [[S, 0, z1 - .27], [S, 0, z1 - .018]], .0150, 16);
}
function band(g, F, P, a0, a1, Q, w = .018) { // brake band: from P round the rim from angle a0 to a1 and on to Q
  const R = W.R + .0032, arc = range(a0, a1, F.far ? 6 : F.near ? 30 : 14).map(a => [R * Math.cos(a), 0, W.z + R * Math.sin(a)]); g.mat(DARK); strap(g, [[P[0], 0, P[1]], ...arc, [Q[0], 0, Q[1]]], [0, 1, 0], w, .003);
}
const eyeBolt = (g, F, u, w = .062) => { g.mat(BRIGHT); g.tube(range(0, 1, F.near ? 14 : 8).map(t => [u + .010 * Math.sin(t * TAU), 0, w + .014 - .010 * Math.cos(t * TAU)]), .0028, F.near ? 7 : 5); g.at(place(u, 0, w), () => g.turn([[.012, 0], [.012, .003], [.004, .005]], sides(F, 14))); };
const buckle = (g, F, p, q) => { const d = [q[0] - p[0], 0, q[2] - p[2]], l = Math.hypot(...d), e = d.map(v => v / l), at = s => [p[0] + e[0] * s, 0, p[2] + e[2] * s]; g.mat(BRIGHT); for (const s of [1, -1]) bar(g, [at(.012)[0], s * .009, at(.012)[2]], [at(l - .012)[0], s * .009, at(l - .012)[2]], .0026, 6); for (const s of [.010, l - .010]) g.at(toward(at(s), e), () => g.turn([[0, -.006], [.012, -.006], [.012, .006], [0, .006]], 6, {crease: 20})); bar(g, at(-.022), at(.022), .0032, 6); bar(g, at(l - .022), at(l + .022), .0032, 6); };

function still(g, F, k, C) {
  const [bu, bw] = C.B, S = .035, top = k === 'a' ? 1.170 : 1.178, R = W.R + .0032; board(g, F); fork(g, F, S, top); bars(g, F, S, top); const pu = saddle(g, F, C); g.mat(BLACK);
  const N = F.far ? 1 : F.near ? 6 : 3;
  if (k === 'a') {
    // Rear post, bent forward at its head to the clip of the pillar; seat tube down to the bracket.
    tube(g, F, bent([[C.rear, 0, .062], [C.rear, 0, .35], [C.rear, 0, .64], [C.rear + .006, 0, .690], [C.rear + .030, 0, .728]], N), .0165, 14); flange(g, F, C.rear, 0, .0165);
    tube(g, F, bent([[pu - .008, 0, .745], [pu + .045, 0, .600], [pu + .090, 0, .478], [bu - .020, 0, .420], [bu, 0, bw + .030]], N), .0155, 14); collar(g, F, [pu + .002, 0, .722], [pu - .010, 0, .772], .0215); nut(g, F, [pu + .016, 0, .752], [1, 0, 0], .009); g.mat(BRIGHT); tube(g, F, [[pu - .004, 0, .740], [pu, 0, C.seat - .054]], .0115, 12); g.mat(BLACK);
    tube(g, F, [[S - .008, 0, top - .300], [bu + .018, 0, bw + .022]], .0165, 14);
    // Bracket on its own short post.
    tube(g, F, [[bu, 0, .062], [bu, 0, bw - .018]], .0165, 14); flange(g, F, bu, 0, .0165);
    // Chain case with a round edge and the plate of its maker; what is written there cannot be read.
    if (true) { const r = .114, q = .050, d = -bu, a = Math.acos((r - q) / d) + 0, tilt = Math.atan2(W.z - bw, d), P = [...range(tilt + a, tilt + TAU - a, F.far ? 5 : F.near ? 26 : 12).map(t => [bu + r * Math.cos(t), bw + r * Math.sin(t)]), ...range(tilt - a, tilt + a, F.far ? 3 : F.near ? 14 : 7).map(t => [q * Math.cos(t), W.z + q * Math.sin(t)])], ring = P => [...P, P[0]];
      const c = [bu * .62, bw + .004], sm = P.map(([x, y]) => [c[0] + (x - c[0]) * .972, c[1] + (y - c[1]) * .972]); g.mat(BLACK); g.loft([ring(P).map(p => [p[0], -.090, p[1]]), ring(P).map(p => [p[0], -.066, p[1]])], {both: true}); g.fill(P, ([x, y]) => [x, -.090, y], {step: 9}); g.fill(P, ([x, y]) => [x, -.066, y], {step: 9, flip: true, holes: []}); void sm;
      if (!F.far) { g.mat(BRIGHT); g.tube(ring(P).map(p => [p[0], -.090, p[1]]), .0022, F.near ? 6 : 4); g.box([-.175, -.0915, W.z - .042], [-.095, -.0900, W.z - .018], {}); for (const [x, y] of [[bu - .07, bw + .06], [bu - .07, bw - .06], [-.03, W.z + .032]]) nut(g, F, [x, -.090, y], [0, -1, 0], .005); } }
    // Brake: clip with wing screws on the stem, an arm with an eye, the band, a turnbuckle and an eye on the board.
    const E = [.128, .646], a0 = leaves(E, R, -1), Q = [-.060, .096]; g.mat(BRIGHT); g.box([S - .022, -.074, .636], [S + .022, .074, .656], {bevel: .003}); if (!F.far) for (const s of [1, -1]) { bar(g, [S - .018, s * .064, .646], [S - .045, s * .064, .646], .003, 6); g.box([S - .052, s * .064 - .013, .643], [S - .042, s * .064 + .013, .649], {bevel: .0015}); }
    tube(g, F, bent([[S + .018, 0, .646], [S + .055, 0, .650], [E[0] - .004, 0, .652]], N), .0032, 6); if (!F.far) g.tube(range(0, 1, 10).map(t => [E[0] + .009 * Math.sin(t * TAU), 0, E[1] + .009 * Math.cos(t * TAU) - .002]), .0025, 5);
    band(g, F, E, a0, leaves(Q, R, 1), Q); buckle(g, F, [-.085, 0, .091], [-.175, 0, .079]); eyeBolt(g, F, -.215); bar(g, [Q[0] - .002, 0, Q[1]], [-.085, 0, .091], .0032, 6);
  } else {
    // Rear post bent into a level tube that runs to the stem; the pillar passes a clip at the bend.
    tube(g, F, bent([[C.rear, 0, .062], [C.rear, 0, .40], [C.rear, 0, .725], [C.rear + .022, 0, .785], [C.rear + .075, 0, .812], [-.20, 0, .816], [S - .012, 0, .818]], N), .0175, 14); flange(g, F, C.rear, 0, .0175);
    const pv = .031; tube(g, F, [[pu, 0, C.seat - .066], [pu, pv, C.seat - .078]], .009, 8); g.mat(BRIGHT); tube(g, F, [[pu, pv, .575], [pu, pv, C.seat - .066]], .0105, 12); g.box([pu - .017, .010, .795], [pu + .017, pv + .017, .823], {bevel: .003}); nut(g, F, [pu, pv + .017, .809], [0, 1, 0], .009); g.mat(BLACK);
    const mu = -.325; tube(g, F, [[mu, 0, .062], [mu, 0, .800]], .0165, 14); flange(g, F, mu, 0, .0165); collar(g, F, [mu, 0, .772], [mu, 0, .800], .0205); collar(g, F, [mu - .024, 0, .8155], [mu + .024, 0, .8160], .0215); tube(g, F, [[mu, 0, bw], [bu, 0, bw]], .0150, 12); tube(g, F, [[mu + .008, 0, bw + .002], [mu - .001, 0, bw]], .021, 14);
    // Spring balance: hook over the tube, tube with its scale, hook to the band. The band goes under the wheel to an eye.
    const h = -R, Q = [.110, .088]; g.mat(BRIGHT); g.tube(range(0, 1, F.near ? 14 : 7).map(t => [h, .0215 * Math.cos(t * Math.PI), .817 + .0215 * Math.sin(t * Math.PI)]), .0030, 6, {caps: true}); for (const s of [1, -1]) bar(g, [h, s * .0215, .818], [h, s * .003, .770], .0028, 6); bar(g, [h, 0, .772], [h, 0, .690], .0036, 6);
    g.mat('store/brass-polished'); g.box([h - .010, -.013, .585], [h + .010, .013, .692], {bevel: .002}); g.mat(BLACK); if (!F.far) { g.box([h - .0106, -.0025, .600], [h - .0098, .0025, .680], {}); if (F.near) for (let i = 0; i <= 10; i++) g.box([h - .0106, .004, .6035 + i * .0073], [h - .0098, i % 5 ? .0075 : .010, .6041 + i * .0073], {}); } g.mat(BRIGHT); bar(g, [h, 0, .586], [h, 0, .552], .0034, 6); g.box([h - .003, -.011, .540], [h + .003, .011, .556], {bevel: .001});
    band(g, F, [h, .548], Math.PI, leaves(Q, R, -1) + TAU, Q); buckle(g, F, [.135, 0, .084], [.200, 0, .077]); bar(g, [Q[0], 0, Q[1]], [.135, 0, .084], .0032, 6); eyeBolt(g, F, .236); links(g, F, C.B, TRAIN.ring, [0, W.z], TRAIN.small, -.078);
  }
  // Bracket shell; bearings of the axle; the clamp in which the shaft to the wall runs.
  g.mat(BLACK); turnY(g, bu, bw, [[.0085, -.036], [.022, -.036], [.0235, -.032], [.0235, .032], [.022, .036], [.0085, .036]], sides(F, 20));
  g.mat(BRIGHT); if (!F.far) for (const s of [1, -1]) turnY(g, 0, W.z, [[.0066, s * .055 - .0065], [.017, s * .055 - .0065], [.017, s * .055 + .0065], [.0066, s * .055 + .0065]], sides(F, 18));
  const z = CORD.z; g.box([S - .018, .038, z - .013], [S + .022, .070, z + .013], {bevel: .003}); g.at(onX(S - .016, SH, z), () => g.turn([[.0068, 0], [.013, .001], [.013, .034], [.0068, .035]], sides(F, 16))); g.box([S - .010, .066, z - .009], [S + .012, .078, z + .009], {});
}
function crank(g, F, k, C) {
  const [bu, bw] = C.B, L = .165, q = k === 'a' ? .72 : 1.05; g.mat(STEEL); turnY(g, bu, bw, [[0, -.118], [.0082, -.117], [.0082, .102], [0, .103]], sides(F, 14));
  // Ring on five arms, open on the second cycle.
  g.mat(BRIGHT); const r = chain(TRAIN.ring), v = -.078; if (k === 'b' && !F.far) { const P = m => range(0, TAU, m).slice(1); g.mat(STEEL); if (F.near) { const m = TRAIN.ring, o = range(0, m - 1, m - 1).flatMap(i => [[-.22, .0040], [.22, .0040], [.38, -.0034], [.62, -.0034]].map(([e, d]) => { const a = (i + e) / m * TAU; return [bu + (r + d) * Math.cos(a), bw + (r + d) * Math.sin(a)]; })), inn = o.map((_, i) => { const a = Math.atan2(o[i][1] - bw, o[i][0] - bu); return [bu + (r - .014) * Math.cos(a), bw + (r - .014) * Math.sin(a)]; }), L4 = [[inn, v - .001], [o, v - .001], [o, v + .001], [inn, v + .001], [inn, v - .001]]; g.loft(L4.map(([R, y]) => R.map(p => [p[0], y, p[1]])), {closeU: true, both: true}); } else turnY(g, bu, bw, [[r - .014, v - .001], [r, v - .001], [r, v + .001], [r - .014, v + .001], [r - .014, v - .001]], 24); void P;
    g.mat(BRIGHT); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + q, w = [Math.cos(a), Math.sin(a)]; g.tube([[bu + w[0] * .012, v, bw + w[1] * .012], [bu + w[0] * (r - .012), v, bw + w[1] * (r - .012)]], t => .006 - .002 * t, F.near ? 8 : 5); nut(g, F, [bu + w[0] * (r - .009), v - .001, bw + w[1] * (r - .009)], [0, -1, 0], .005); } } else sprocket(g, F, C.B, TRAIN.ring, v - .001, v + .001);
  turnY(g, bu, bw, [[.0083, v - .005], [.017, v - .005], [.017, v + .005], [.0083, v + .005]], sides(F, 18));
  // Cranks with their cotters, and pedals: a spindle, two end plates and two toothed plates.
  g.mat(BRIGHT); for (const [s, v0] of [[-1, -.108], [1, .094]]) { const e = [Math.cos(q) * -s, Math.sin(q) * -s], P = [bu + e[0] * L, bw + e[1] * L], n = [-e[1], e[0]], at = (t, h) => [bu + e[0] * t + n[0] * h, bw + e[1] * t + n[1] * h], N = F.far ? 2 : 8, a = Math.atan2(e[1], e[0]);
    slab(g, [...range(a + 1.7, a + TAU - 1.7, N).map(t => [bu + .0155 * Math.cos(t), bw + .0155 * Math.sin(t)]), ...range(a - 1.45, a + 1.45, N).map(t => [P[0] + .0115 * Math.cos(t), P[1] + .0115 * Math.sin(t)])], v0 - .006, v0 + .006); void at; if (!F.far) bar(g, [bu + n[0] * .017 + e[0] * .009, v0, bw + n[1] * .017 + e[1] * .009], [bu - n[0] * .017 + e[0] * .009, v0, bw - n[1] * .017 + e[1] * .009], .0036, 6);
    const a0 = v0 + s * .006, a1 = v0 + s * .104, lo = Math.min(a0, a1), hi = Math.max(a0, a1); turnY(g, ...P, [[0, lo], [.0068, lo], [.0068, hi], [0, hi]], sides(F, 12)); if (!F.far) { turnY(g, ...P, [[.0069, (lo + hi) / 2 - .036], [.012, (lo + hi) / 2 - .036], [.012, (lo + hi) / 2 + .036], [.0069, (lo + hi) / 2 + .036]], sides(F, 14)); for (const y of [v0 + s * .014, v0 + s * .100]) g.box([P[0] - .034, y - .0012, P[1] - .011], [P[0] + .034, y + .0012, P[1] + .011], {}); }
    for (const o of [-.032, .032]) { const y0 = Math.min(v0 + s * .014, v0 + s * .100), y1 = Math.max(v0 + s * .014, v0 + s * .100), m = F.near ? 12 : 1; if (F.near) slab4(g, P[0] + o, P[1], y0, y1, m); else g.box([P[0] + o - .001, y0, P[1] - .011], [P[0] + o + .001, y1, P[1] + .011], {}); } }
}
// Pedal plate with its row of teeth.
function slab4(g, u, w, y0, y1, m) { const T = range(0, m, m).flatMap(i => i < m ? [[mix(y0, y1, i / m), .010], [mix(y0, y1, (i + .5) / m), .014]] : [[y1, .010]]), R = [...T, ...[...T].reverse().map(([y, z]) => [y, -z])]; for (const s of [1, -1]) g.fill(R, ([y, z]) => [u + s * .0009, y, w + z], {step: 9, flip: s > 0}); g.loft([-1, 1].map(s => [...R, R[0]].map(([y, z]) => [u + s * .0009, y, w + z])), {both: true}); }
function wheel(g, F, k, C) {
  const n = m => sides(F, m), z = W.z, R = W.R - (F.far ? .008 : 0); // the band has few corners far off
  if (F.far) { g.mat(BLACK); turnY(g, 0, z, [[R - .012, -.010], [R, -.010], [R, .010], [R - .012, .010]], 16); g.mat(k === 'a' ? 'store/gloss-white' : BLACK); turnY(g, 0, z, [[0, -.012], [R - .012, -.005]], 16); turnY(g, 0, z, [[R - .012, .005], [0, .012]], 16); g.mat(STEEL); turnY(g, 0, z, [[0, -.081], [.007, -.081], [.007, .114], [0, .114]], 5); return; }
  g.mat(STEEL); turnY(g, 0, z, [[0, -.082], [.0062, -.081], [.0062, .100], [0, .101]], n(14));
  // Disc of sheet, dished to the hub, in a heavy round rim. White on the first, black on the second.
  g.mat(BLACK); turnY(g, 0, z, [[R - .020, -.007], [R - .014, -.012], [R - .004, -.012], [R, -.009], [R, .009], [R - .004, .012], [R - .014, .012], [R - .020, .007], [R - .020, -.007]], n(72)); g.mat(k === 'a' ? 'store/gloss-white' : BLACK); turnY(g, 0, z, [[.020, -.014], [.075, -.010], [R - .018, -.004]], n(56)); turnY(g, 0, z, [[R - .018, .004], [.075, .010], [.020, .014]], n(56));
  g.mat(BRIGHT); turnY(g, 0, z, [[.0063, -.034], [.015, -.033], [.018, -.026], [.018, -.016], [.030, -.0148], [.030, .0148], [.018, .016], [.018, .026], [.015, .033], [.0063, .034]], n(20)); if (F.near) for (let i = 0; i < 6; i++) for (const s of [1, -1]) nut(g, F, [.025 * Math.cos(i / 6 * TAU), s * .0148, z + .025 * Math.sin(i / 6 * TAU)], [0, s, 0], .0035);
  sprocket(g, F, [0, z], TRAIN.small, -.079, -.077); turnY(g, 0, z, [[.0063, -.0815], [.020, -.0815], [.022, -.079], [.022, -.0745], [.0063, -.0740]], n(18));
  // Round nut with lobes at the end of the axle (st0292).
  if (!F.far) { g.mat(BRIGHT); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .6; g.tube([[.006 * Math.cos(a), .107, z + .006 * Math.sin(a)], [.021 * Math.cos(a), .107, z + .021 * Math.sin(a)]], .0052, F.near ? 8 : 5, {caps: true}); } turnY(g, 0, z, [[.0063, .1008], [.012, .1008], [.012, .112], [.007, .115], [0, .1155]], n(16)); }
}

export default {
  name: 'gym-cycles', label: 'Two racing cycles and the hands of their dial',
  evidence: 'H1730 (Titanic, before 1912 April) and st0292 (Titanic, April 1912), each through its fitted camera; st0231, Titanic', status: 'photograph',
  note: 'Seen: frames, wheels, chain case and open chain, cranks, saddles, bars, brake bands with turnbuckle and spring balance, the clamp and crossed drive at the hub, shafts, pulleys, cords, hands. Inferred: teeth of chain and worm, the pulleys behind the board, and that white belongs to the first cycle; they are chosen so that seventy turns of the cranks are 440 yards. The chain is drawn at rest and the pedals keep to their cranks.',
  mount: 'floor', budget: 20000, wear: 1, material: BLACK, solid: true, options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 2.4, budget: 54000}, far: {with: {form: 'far'}, at: 14, budget: 5300}},
  look: [0, -.8, .7], works: drive, photos: [{file: 'harland-wolff/H1730.jpg', crop: [720, 440, 1200, 906], note: 'Titanic, before the dial was moved', light: 'day'}],
  draw(g, p) {
    const F = FINE[p.with.form] ?? FINE.plain, n = m => sides(F, m); g.step = .4;
    // Plate behind the board, on which the pulleys and the arbor stand.
    g.mat(BLACK); const px = Object.values(CYCLES).map(C => C.back[0]); g.box([Math.min(...px) - .05, -.010, .95], [Math.max(...px) + .05, 0, 1.05], {}); g.box([D[0] - .03, -.010, 1.04], [D[0] + .03, 0, D[1] + .04], {});
    for (const [k, C] of Object.entries(CYCLES)) {
      const N = s => s + k.toUpperCase(), A = frame(C), sh = C.x - SH, [bx, bz] = C.back, [y1, y2] = C.y, H = C.hand, pale = k === 'a';
      g.at(A, () => still(g, F, k, C)); p.move(N('crank'), () => g.at(A, () => crank(g, F, k, C))); p.move(N('wheel'), () => { g.at(A, () => wheel(g, F, k, C)); g.mat(STEEL); if (F.near) drive.teeth(g, N('wheel'), {link: N('worm'), long: .020}); else g.at(onX(sh, AXLE, W.z), () => g.turn([[.0062, -.011], [WORM + .001, -.010], [WORM + .001, .010], [.0062, .011]], n(12))); });
      // Shaft to the wall with its wheel at the axle and the grooved pulley; its post before the wall.
      const z = CORD.z; p.move(N('shaft'), () => { g.mat(BLACK); turnY(g, sh, z, [[0, AXLE - .016], [.0066, AXLE - .015], [.0066, CORD.y + .016], [0, CORD.y + .017]], n(12)); g.mat('store/bronze-bearing'); if (F.near) { const {inner} = drive.teeth(g, N('shaft'), {link: N('worm'), width: .012, rim: .002, points: 3}); turnY(g, sh, z, [[.0067, AXLE - .008], [inner + .0003, AXLE - .008], [inner + .0003, AXLE + .008], [.0067, AXLE + .008]], 16); } else turnY(g, sh, z, [[.0067, AXLE - .006], [.0150, AXLE - .006], [.0150, AXLE + .006], [.0067, AXLE + .006]], n(16));
        g.mat(pale ? 'store/gloss-white' : BLACK); const G = TRAIN.groove, c = CORD.y; turnY(g, sh, z, [[.0067, c - .012], [G + .005, c - .010], [G + .005, c - .006], [G - .002, c - .001], [G - .002, c + .001], [G + .005, c + .006], [G + .005, c + .010], [.0067, c + .012]], n(26)); g.mat(BRIGHT); if (!F.far) turnY(g, sh, z, [[.0067, c - .052], [.012, c - .052], [.012, c - .044], [.0067, c - .044]], n(14)); });
      const v = CORD.y - .030; g.mat(BLACK); bar(g, [sh, v, .004], [sh, v, z - .010], .0085, n(12)); turnY(g, sh, z, [[.0068, v - .011], [.0135, v - .011], [.0135, v + .011], [.0068, v + .011]], n(16)); g.at(place(sh, v, 0), () => g.turn([[.040, 0], [.040, .007], [.014, .012], [.0085, .014]], n(20))); for (let i = 0; i < 3; i++) nut(g, F, [sh + .028 * Math.cos(.5 + i * TAU / 3), v + .028 * Math.sin(.5 + i * TAU / 3), .007], [0, 0, 1], .005);
      // Cords: round the pulley, spreading up behind the board to the second one; from its boss to the disc of the arbor.
      g.mat(DARK); const loop = (a, ra, ya, b, rb, yb, m) => { const c = course(a, ra, b, rb, F.far ? 3 : F.near ? 16 : 8), l = Math.hypot(b[0] - a[0], b[1] - a[1]), P = c.map(([s, t]) => [s, mix(ya, yb, Math.min(1, Math.max(0, ((s - a[0]) * (b[0] - a[0]) + (t - a[1]) * (b[1] - a[1])) / l / l))), t]); void m; g.tube([...P, P[0]], .0024, F.far ? 3 : 5); }; loop([sh, z], TRAIN.groove + .0010, CORD.y, C.back, TRAIN.back + .0010, y1); if (!F.far) loop(C.back, TRAIN.less + .0010, y2, D, TRAIN.disc + .0010, y2);
      const groove = (x, zz, R, y, r0, m) => turnY(g, x, zz, [[r0, y - .005], [R + .003, y - .005], [R - .0022, y], [R + .003, y + .005], [r0, y + .005]], n(m));
      p.move(N('back'), () => { g.mat(STEEL); turnY(g, bx, bz, [[0, Math.min(y1, y2) - .007], [.004, Math.min(y1, y2) - .007], [.004, -.004], [0, -.004]], n(10)); g.mat(BLACK); groove(bx, bz, TRAIN.back, y1, .0041, 26); groove(bx, bz, TRAIN.less, y2, .0041, 14); });
      // Hand: arbor, large disc behind the board, boss, rod and disc before it.
      p.move(N('hand'), () => { const f = -.062 - H.out, e = [D[0] - H.l * Math.cos(H.q), f, D[1] + H.l * Math.sin(H.q)], r = H.r, hole = pale ? r - .003 : 0; g.mat(STEEL); if (hole) turnY(g, ...D, [[hole, -.112], [r, -.112], [r, -.013], [hole, -.013]].map(([a, b]) => [a, b]), n(14)); else turnY(g, ...D, [[0, -.115], [r, -.115], [r, -.004], [0, -.004]], n(12)); g.mat(BLACK); if (!F.far) groove(...D, TRAIN.disc, y2, r + .0001, 40); g.mat('store/brass-polished'); turnY(g, ...D, [[r + .0001, f - .005], [.016, f - .005], [.016, f + .005], [r + .0001, f + .005]], n(16)); g.mat(H.mat); const d = [e[0] - D[0], 0, e[2] - D[1]].map(q => q / H.l); g.tube([[D[0] + d[0] * .015, f, D[1] + d[2] * .015], e], q => .0055 - .0015 * q, n(8)); g.mat('store/gloss-white'); g.at(onY(...e), () => g.turn([[0, -.003], [.065, -.003], [.065, .003], [0, .003]], n(32))); });
    }
  },
};
