// The slatted bench of the third-class smoking room and general room of Olympic
// and Titanic: twenty-four teak slats of one breadth in one fair curve from the cap
// down the back and over the hollow of the seat, a round rail in front, long arms
// rolled over at the end on turned balusters, turned feet, solid boards at the ends
// of a double bench.
//
// Sizes: six supports and the end board of the long double bench in RMG 20507,
// fitted together with her camera. crew/props/bench-third.md has the table and says
// what is inferred.
//
// Axes: x out of the front, y to the right of whoever faces it, z up. A single
// bench stands with its back in the plane x = -DEPTH / 2, its origin in the middle of its depth;
// a double one has its origin under the middle of the cap. Two singles .72 apart, back
// to back, stand where the two halves of a double stand.
import {place, add, sub, mul, dot, cross, unit, len} from '../core.mjs';
import {lerp, mix, along, through} from './_chair-b58.mjs';

const WOOD = 'store/teak-worn', IRON = 'store/galvanised', RUBBED = 'store/teak-dark';
const TAU = Math.PI * 2, DEG = Math.PI / 180, Z = [0, 0, 1];
const span = (a, b, n) => Array.from({length: n + 1}, (_, i) => lerp(a, b, i / n));

// --- the bench in numbers, metres ------------------------------------------------
// All sections are written [a, z]: a from the middle of a double bench, z over the deck.
export const WALL = .054;                  // where a single bench is cut off: at the inner edge of the roll of its cap
const FRONT = .668;
export const DEPTH = FRONT - WALL, MID = (FRONT + WALL) / 2; // .614 deep; a of the origin of a single one
export const BAY = 1.355, INSET = .055;    // from arm to arm; from the outer face of the end to the axis of the arm
const BOARD = .022, ARM = .057, PLATE = .078;
const POLE = .567, FOOT = .577;            // axis of the baluster and of the foot
// The face of the slats, between them, from under the cap to the last gap.
const FACE = [[.1051, .9443], [.1235, .912], [.141, .878], [.1624, .8069], [.175, .7329], [.1847, .6577], [.1973, .5833], [.2187, .5115], [.2546, .4467], [.3106, .4055], [.3831, .3966], [.4588, .4116], [.533, .4337], [.6045, .4440]];
const SLATS = 24, GAP = .008, THICK = .0145;
// The edge of the end board, from the crown to the nose, a few millimetres proud of the slats.
const RIM = [[.065, .985], [.0845, .972], [.099, .944], [.127, .899], [.148, .849], [.164, .798], [.177, .745], [.186, .691], [.196, .638], [.206, .586], [.219, .534], [.237, .482], [.264, .437], [.305, .406], [.359, .394], [.415, .396], [.467, .410], [.516, .428], [.568, .442], [.600, .4455], [.624, .440], [.646, .430], [.661, .414], [.668, .397], [.664, .379], [.650, .364]];
const UNDER = [[.622, .350], [.541, .345], [.541, .326], [.513, .306]]; // from the nose back to its foot
const ROLL = {a: .610, z: .6425, r: .0265};
// The arm, top and underside in pairs from the heel on the slats to the scroll.
const ARMS = [[.1655, .792, .1675, .780], [.172, .765, .176, .735], [.181, .741, .1865, .690], [.201, .713, .200, .659], [.236, .687, .236, .635], [.272, .669, .280, .617], [.306, .660, .320, .609], [.342, .656, .355, .607], [.378, .656, .386, .609], [.429, .661, .432, .614], [.479, .669, .478, .621], [.529, .6745, .529, .625], [.562, .6735, .560, .622], [.590, .6695, .588, .622], [.606, .6692, .604, .632]];
const BALUSTER = [[.012, .4470], [.0300, .4470], [.0318, .4500], [.0300, .4530], [.0245, .4550], [.0245, .4575], [.0275, .4600], [.0262, .4640], [.0200, .4690], [.0205, .4730], [.0265, .4810], [.0308, .4915], [.0318, .5025], [.0300, .5150], [.0240, .5380], [.0185, .5580], [.0145, .5750], [.0133, .5880], [.0140, .5925], [.0172, .5955], [.0175, .5990], [.0145, .6020], [.0145, .6050], [.0195, .6080], [.0208, .6125], [.0195, .6170], [.0140, .6215]];
const LEG = [[.0150, 0], [.0170, .0040], [.0205, .0580], [.0212, .0620], [.0290, .0670], [.0333, .0750], [.0335, .0820], [.0300, .0910], [.0235, .0970], [.0212, .1010], [.0212, .1120], [.0235, .1500], [.0283, .1830], [.0335, .2160], [.0365, .2350], [.0366, .2430], [.0340, .2540], [.0300, .2610], [.0285, .2640], [.0290, .2680], [.0262, .2740], [.0255, .2800], [.0310, .2835], [.0335, .2880], [.0315, .2925], [.0262, .2960]];

// --- lines and skins ----------------------------------------------------------------
const run = pts => { const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return l; };
const LINE = through(FACE, 8), LONG = run(LINE), ALL = LONG.at(-1);
// A place on the face of the slats, `h` out towards the sitter.
function face(l, h = 0) {
  let i = 1; while (i < LINE.length - 1 && LONG[i] < l) i++;
  const at = k => { let j = 1; while (j < LINE.length - 1 && LONG[j] < k) j++; const t = (k - LONG[j - 1]) / (LONG[j] - LONG[j - 1]); return [lerp(LINE[j - 1][0], LINE[j][0], t), lerp(LINE[j - 1][1], LINE[j][1], t)]; };
  const p = at(l), q = at(l - .004), r = at(l + .004), d = Math.hypot(r[0] - q[0], r[1] - q[1]), e = [(r[0] - q[0]) / d, (r[1] - q[1]) / d];
  return {p: [p[0] - e[1] * h, p[1] + e[0] * h], e, n: [-e[1], e[0]]};
}
// A skin through rows, looking away from the middle of its rows, or along `way`.
function skin(g, rows, {way, ...o} = {}) {
  let s = 0; for (let i = 0; i + 1 < rows.length; i++) { const R = rows[i], c = mul(R.reduce(add), 1 / R.length); for (let j = 0; j + 1 < R.length; j++) s += dot(cross(sub(R[j + 1], R[j]), sub(rows[i + 1][j], R[j])), way ?? sub(mul(add(R[j], R[j + 1]), .5), c)); }
  g.loft(rows, {...o, flip: s < 0});
}
// A flat piece without hollows, a fan from its first corner.
function flat(g, ring, n, uv = p => [p[1], p[0]]) {
  const v = ring.map(p => g.vertex(p, n, uv(p))), up = dot(ring.reduce((s, p, i) => add(s, cross(sub(p, ring[0]), sub(ring[(i + 1) % ring.length], ring[0]))), [0, 0, 0]), n) > 0;
  for (let i = 1; i + 1 < v.length; i++) up ? g.tri(v[0], v[i], v[i + 1]) : g.tri(v[0], v[i + 1], v[i]);
}
// A bar of one section [a, z] along the bench, from y0 to y1, rising with the deck.
function bar(g, b, section, y0, y1, {crease, step, ends = '', closed = true, grow = 0} = {}) {
  const round = run([...section, section[0]]), ys = span(y0, y1, Math.max(1, Math.round((y1 - y0) / step))), rows = ys.map(y => section.map(([a, z]) => [a, y, z + b.rise * y]));
  skin(g, rows, {closeU: closed, creaseCol: crease ?? [], uv: (i, j) => [grow + round[j], ys[i]]});
  for (const [k, y, s] of [['s', y0, -1], ['e', y1, 1]]) if (ends.includes(k)) flat(g, section.map(([a, z]) => [a, y, z + b.rise * y]), [0, s, 0], p => [p[0], p[2]]);
}
// A low carved ridge that winds in on a face, looking along u x v.
function volute(g, o, u, v, r0, r1, turns, n, wide, high, start) {
  const N = unit(cross(u, v)), P = (r, a, h) => add(o, add(add(mul(u, r * Math.cos(a)), mul(v, r * Math.sin(a))), mul(N, h)));
  skin(g, span(0, 1, n).map(t => { const a = start - t * turns * TAU, r = lerp(r0, r1, t ** .85), w = wide / 2 * (1 - .4 * t); return [P(r + w, a, 0), P(r, a, high), P(r - w, a, 0)]; }), {way: N, creaseCol: [1]});
}

// --- slats, cap and front rail ----------------------------------------------------------
function slats(g, b) {
  const {near, far, y0, y1, step, ends} = b, PITCH = ALL / SLATS, w = (PITCH - GAP) / 2;
  const sec = far ? [[-w, -.0035], [.1 * w, .0026], [w, -.0035]] : near ? [[-w, -THICK], [-w, -.0040], [-w + .0012, -.0018], [-w * .72, .0009], [-w * .36, .0023], [0, .0027], [w * .36, .0023], [w * .72, .0009], [w - .0012, -.0018], [w, -.0040], [w, -THICK]] : [[-w, -THICK], [-w, -.0038], [-w * .84, -.0002], [-w * .44, .0020], [0, .0027], [w * .44, .0020], [w * .84, -.0002], [w, -.0038], [w, -THICK]];
  g.mat(WOOD);
  for (let i = 0; i < SLATS; i++) {
    const {p, e, n} = face((i + .5) * PITCH); // the grain of each comes from another place
    bar(g, b, sec.map(([u, h]) => [p[0] + e[0] * u + n[0] * h, p[1] + e[1] * u + n[1] * h]), y0, y1, {step, ends, closed: !far, crease: far ? [] : [0, sec.length - 1], grow: i * .173});
  }
  // A narrow strip fills up to the front rail.
  { const {p, e, n} = face(ALL + GAP / 2 + .0072), v = .0072; bar(g, b, (far ? [[-v, -.002], [v, -.002]] : [[-v, -THICK], [-v, -.003], [-v * .5, 0], [v * .5, 0], [v, -.003], [v, -THICK]]).map(([u, h]) => [p[0] + e[0] * u + n[0] * h, p[1] + e[1] * u + n[1] * h]), y0, y1, {step, ends, closed: !far, crease: far ? [] : [0, 5], grow: 4.3}); }
  // The front rail, round above and in front, with the plain apron set back below it.
  const nose = far ? [[.628, .425], [.629, .441], [.652, .427], [.6665, .397], [.652, .362], [.614, .360]] : near ? [[.628, .425], [.6282, .4400], [.6300, .4412], [.637, .4385], [.645, .4338], [.6525, .4275], [.6590, .4192], [.6640, .4095], [.6662, .3990], [.6660, .3885], [.6630, .3785], [.6575, .3700], [.6500, .3640], [.6420, .3612], [.6140, .3600]] : [[.628, .425], [.629, .4410], [.641, .4362], [.6525, .4275], [.6620, .4140], [.6665, .3980], [.6640, .3810], [.6555, .3678], [.6420, .3612], [.6140, .3600]];
  bar(g, b, nose, y0, y1, {step, ends, crease: far ? [0, 1, 4, 5] : [0, 1, nose.length - 2, nose.length - 1], grow: 5.1});
  bar(g, b, far ? [[.614, .362], [.614, .322], [.590, .322]] : [[.592, .400], [.614, .400], [.614, .3235], [.6125, .322], [.592, .322]], y0, y1, {step, ends: far ? '' : ends, closed: !far, crease: far ? [1] : [0, 1, 4], grow: 6.7});
  // The cap: a roll over the first slat.
  const cap = far ? [[WALL, .962], [WALL, .979], [.080, .977], [.1030, .949], [.088, .944]] : near ? [[WALL, .950], [WALL, .9775], [.0556, .9793], [.0650, .9803], [.0745, .9787], [.0835, .9740], [.0910, .9670], [.0975, .9580], [.1025, .9495], [.1030, .9460], [.1000, .9430], [.0880, .9440]] : [[WALL, .950], [WALL, .9775], [.0650, .9800], [.0800, .9762], [.0920, .9658], [.1015, .9510], [.1005, .9435], [.0880, .9440]];
  bar(g, b, cap, y0, y1, {step, ends, crease: near ? [0, 1, 10, 11] : far ? [0, 1, 3, 4] : [0, 1, 6, 7], grow: 7.9});
}
// Between the rolls of a double cap lies a flat strip, a little lower. The posts come up through it.
function ridge(g, b) { g.mat(WOOD); bar(g, b, [[-WALL, .950], [-WALL, .9752], [WALL, .9752], [WALL, .950]], b.y0, b.y1, {step: b.step, closed: false, crease: [1, 2], grow: 9.7}); }

// --- what carries them ------------------------------------------------------------------
// Everything at one support stands upright on the deck at `y`.
function support(g, b, y, {arm = true, shut = false} = {}) {
  const {near, far} = b, up = b.rise * y, at = (a, dy, z) => [a, y + dy, z + up];
  if (arm) armOf(g, b, at);
  lathe(g, b, LEG, FOOT, at, far ? [0, 4, 6, 10, 15, 21, 25] : null);
  g.mat(WOOD); g.box(at(FOOT - .027, -.027, .2955), at(FOOT + .027, .027, .362), {bevel: far ? 0 : .0012, skip: far ? '+z' : ''});
  if (far) return;
  // The bearer behind and under the slats: its form is inferred, all that shows is its end at the foot.
  const W = .014, ls = near ? span(.004, ALL - .02, 24) : span(.004, ALL - .02, 11), S = ls.map(l => { const f = face(l, -THICK - .004), k = Math.min(1, Math.max(0, (l - .40) / .12)), inn = [Math.max(WALL + .001, f.p[0] - f.n[0] * .050), f.p[1] - f.n[1] * .050]; return [f.p, [lerp(inn[0], Math.max(f.p[0], .12), k * k * (3 - 2 * k)), lerp(inn[1], .326, k * k * (3 - 2 * k))]]; });
  skin(g, S.map(([p, q]) => [at(p[0], -W, p[1]), at(p[0], W, p[1]), at(q[0], W, q[1]), at(q[0], -W, q[1])]), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
  if (!shut) strap(g, b, y); // beside an end board no bar shows: there the slats are screwed to the board
}
// The flat bar right behind the slats, seen as a row of bright spots in the gaps, at each
// support and half way between two; each slat is screwed to it.
function strap(g, b, y) {
  const {near, far} = b; if (far) return; const up = b.rise * y, W = .013, ls = near ? span(-.006, ALL + .002, 26) : span(-.006, ALL + .002, 12);
  g.mat(IRON); skin(g, ls.map(l => { const f = face(l, -THICK), h = face(l, -THICK - .004); return [[h.p[0], y - W, h.p[1] + up], [f.p[0], y - W, f.p[1] + up], [f.p[0], y + W, f.p[1] + up], [h.p[0], y + W, h.p[1] + up]]; }), {creaseCol: [1, 2]});
  // A second pale mark stands .035 to .067 behind it in the upper gaps: an upright bar, its form inferred.
  g.box([.070, y - W, .600 + up], [.075, y + W, .950 + up], {skip: '+z-x'});
  if (!near) return;
  g.mat('store/steel-worn'); for (let i = 0; i < SLATS; i++) { const {p, n, e} = face((i + .5) * ALL / SLATS, .0024); g.at({X: [e[0], 0, e[1]], Y: [0, 1, 0], Z: [n[0], 0, n[1]], o: [p[0], y, p[1] + up], flip: dot(cross([e[0], 0, e[1]], [0, 1, 0]), [n[0], 0, n[1]]) < 0}, () => g.turn([[.0038, 0], [.0034, .0007], [0, .0009]], 8)); }
}
function lathe(g, b, profile, a, at, few) {
  const p = few ? few.map(i => profile[i]) : profile; g.mat(WOOD);
  g.at({X: [1, 0, 0], Y: [0, 1, 0], Z, o: at(a, 0, 0), flip: false}, () => g.turn(p, b.far ? 5 : b.near ? 24 : 14, {crease: 50}));
}
function armOf(g, b, at) {
  const {near, far} = b, B = ARM / 2, C = near ? .0036 : .0032, c = [ROLL.a, ROLL.z];
  // The base: a square plate on the slats, then the baluster.
  g.mat(WOOD); { const l = Math.hypot(1, .146), X = [1 / l, 0, .146 / l], N = [-.146 / l, 0, 1 / l], h = PLATE / 2; g.at({X, Y: [0, 1, 0], Z: N, o: at(POLE, 0, .4395), flip: false}, () => g.box([-h, -h, 0], [h, h, .0085], {bevel: far ? 0 : .0015, skip: '-z'})); }
  lathe(g, b, BALUSTER, POLE, at, far ? [1, 7, 12, 17, 25] : null);
  const S = far ? [0, 3, 6, 9, 12, 14].map(i => ARMS[i]) : near ? through(ARMS, 3) : ARMS;
  g.mat(WOOD);
  skin(g, S.map(([ta, tz, ua, uz]) => {
    const d = unit([ta - ua, 0, tz - uz]), deep = Math.hypot(ta - ua, tz - uz), k = Math.min(C, deep * .25), P = (y, h) => at(ua + d[0] * h, y, uz + d[2] * h);
    if (far) return [P(-B, deep), P(B, deep), P(B, 0), P(-B, 0)];
    // Its upper arrises are rounded and take the light in one line; the top is a little full.
    if (near) return [P(-B + k, deep), P(0, deep + .0008), P(B - k, deep), P(B - k * .3, deep - k * .3), P(B, deep - k), P(B, k), P(B - k * .3, k * .3), P(B - k, 0), P(-B + k, 0), P(-B + k * .3, k * .3), P(-B, k), P(-B, deep - k), P(-B + k * .3, deep - k * .3)];
    return [P(-B + k, deep), P(B - k, deep), P(B, deep - k), P(B, k * .6), P(B - k * .6, 0), P(-B + k * .6, 0), P(-B, k * .6), P(-B, deep - k)];
  }), {closeU: true, creaseCol: far ? [0, 1, 2, 3, 4] : near ? [] : [0, 1, 2, 3, 4, 5, 6, 7, 8]});
  // The scroll, as wide as the arm; the top of the arm runs into it.
  const R = ROLL.r, H = B + .0003, n = far ? 6 : near ? 36 : 14, E = far ? 0 : .0030, as = span(128, -190, n).map(v => v * DEG), Q = (r, a, y) => at(c[0] + r * Math.cos(a), y, c[1] + r * Math.sin(a));
  const over = far ? [[R, -H], [R, H]] : near ? [[R - E, -H], [R - E * .3, -H + E * .3], [R, -H + E], [R, H - E], [R - E * .3, H - E * .3], [R - E, H]] : [[R - E, -H], [R, -H + E], [R, H - E], [R - E, H]];
  { const rows = as.map(a => over.map(([r, y]) => Q(r, a, y))); let s = 0; for (let i = 0; i < n; i++) { const [p, q, t] = [rows[i][0], rows[i].at(-1), rows[i + 1][0]], o = Q(0, 0, 0); s += dot(cross(sub(q, p), sub(t, p)), sub(p, [o[0], p[1], o[2]])); } g.loft(rows, {flip: s < 0}); }
  for (const s of [-1, 1]) {
    const N = [0, s, 0], m = far ? 7 : near ? 36 : 14; flat(g, Array.from({length: m}, (_, i) => Q(R - E, i / m * TAU, s * H)), N, p => [p[2], p[0]]);
    // On both faces the edge of the arm winds in once and ends in a round eye.
    if (!far) { const o = Q(0, 0, s * H), u = cross(Z, N); volute(g, o, u, Z, R - .0055, .0070, 1.35 * Math.sign(u[0]), near ? 40 : 14, .0050, .0019, Math.PI / 2); g.at({X: Z, Y: cross(N, Z), Z: N, o, flip: false}, () => g.turn([[.0058, 0], [.0050, .0016], [.0026, .0025], [0, .0028]], near ? 16 : 7)); }
  }
}

// --- the end board --------------------------------------------------------------------------
// Two boards deep: one upright from the cap to the seat, one lying under it from nose to nose.
// `s` says which way it looks, y its outer face.
function board(g, b, y, s, double) {
  const {near, far} = b, up = b.rise * y, T = far ? .02 : BOARD, C = far ? 0 : .0028;
  const rim = far ? [0, 2, 4, 6, 9, 11, 13, 14, 16, 18, 20, 22, 23, 25].map(i => RIM[i]) : near ? through(RIM, [1, 2, ...Array(19).fill(1), 2, 2, 2, 1]) : RIM, half = [...rim, ...(far ? [[.541, .345], [.513, .306]] : UNDER)];
  const ring = double ? [...half, ...half.slice().reverse().map(([a, z]) => [-a, z])] : [...half, [WALL, .306], [WALL, .985]], N = ring.length;
  const turn = ring.reduce((t, p, i) => { const q = ring[(i + 1) % N]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
  const inset = ring.map((p, i) => { const o = ring[(i + N - 1) % N], q = ring[(i + 1) % N], d = unit([p[0] - o[0], p[1] - o[1], 0]), e = unit([q[0] - p[0], q[1] - p[1], 0]), m = [-(d[1] + e[1]) / 2, (d[0] + e[0]) / 2], l = Math.max(.45, m[0] * m[0] + m[1] * m[1]); return [p[0] + turn * m[0] / l * C, p[1] + turn * m[1] / l * C]; });
  const at = (h, p) => [p[0], y - s * h, p[1] + up]; g.mat(WOOD);
  for (const [h, r, k] of [[0, inset, s], ...(far ? [] : [[T, ring, -s]])]) g.fill(r, p => at(h, p), {step: far ? 1 : .22, flip: (turn > 0) !== (k < 0), uv: p => p[1] > .446 ? [p[0], p[1]] : [p[1] + .7, p[0]]});
  const rows = [...ring, ring[0]].map((p, i) => { const q = inset[i % N]; return far ? [at(0, p), at(T, p)] : near ? [at(0, q), at(C * .3, mix(p, q, .3)), at(C, p), at(T, p)] : [at(0, q), at(C, p), at(T, p)]; });
  const sharp = ring.map((p, i) => { const o = ring[(i + N - 1) % N], q = ring[(i + 1) % N], d = unit([p[0] - o[0], p[1] - o[1], 0]), e = unit([q[0] - p[0], q[1] - p[1], 0]); return dot(d, e) < .75 ? i : -1; }).filter(i => i >= 0);
  let v = 0; for (let i = 0; i < N; i++) { const p = ring[i], q = ring[(i + 1) % N], n = [(q[1] - p[1]) * turn, 0, -(q[0] - p[0]) * turn]; v += dot(cross(sub(rows[i][far ? 1 : 2], rows[i].at(far ? 0 : -1)), sub(rows[i + 1][0], rows[i][0])), n) * (far ? -1 : 1); }
  g.loft(rows, {creaseRow: sharp, flip: v < 0 ? false : true});
  if (far) return;
  // The joints of its boards show as fine rubbed lines.
  g.mat(RUBBED); const line = (p, q) => { const d = unit([q[0] - p[0], 0, q[1] - p[1]]), w = [-d[2] * .00055, d[0] * .00055]; flat(g, [[p[0] + w[0], p[1] + w[1]], [q[0] + w[0], q[1] + w[1]], [q[0] - w[0], q[1] - w[1]], [p[0] - w[0], p[1] - w[1]]].map(r => add(at(0, r), [0, s * .0002, 0])), [0, s, 0], p => [p[2], p[0]]); };
  for (const k of double ? [1, -1] : [1]) { line([k * .238, .446], [k * .2585, .462]); line([k * .243, .443], [k * .243, .3095]); }
  line([double ? -.238 : WALL + .003, .446], [.238, .446]);
}
// Between the two halves of the double bench in RMG 20507 stands a boarded casing down to the
// floor: under the end board its face shows about .03 from the middle, with an open joint
// .19 up, and no light comes through the slats anywhere. The posts of the ship, .07 thick,
// stand inside it, so its faces are set just clear of them. Under the end board stands a flat
// leg, flush with it. Fig. 119 has no casing: the posts themselves show pale below the seat.
function divide(g, b) {
  g.mat(WOOD); const F = .042, I = .0355;
  for (const s of b.far ? [] : [-1, 1]) for (const [z0, z1] of [[0, .1865], [.1905, .950]]) bar(g, b, [[s * I, z0], [s * I, z1], [s * F, z1], [s * F, z0]], b.y0 + b.leg[0], b.y1 - b.leg[1], {step: b.step, crease: [0, 1, 2, 3, 4], ends: b.ends, grow: 11.3 + z0});
  if (b.far) bar(g, b, [[-F, .950], [-F, 0], [0, 0], [F, 0], [F, .950]], b.y0, b.y1, {step: b.step, crease: [1, 3], closed: false});
}
function endLeg(g, b, y, s) { g.mat(WOOD); const z = b.rise * y, w = .054; g.box([-w, Math.min(y, y - s * .033), z], [w, Math.max(y, y - s * .033), z + .3055], {bevel: b.far ? 0 : .0015, skip: '-z+z'}); }

// Where the arms stand on a bench of a given length: .055 in from its ends, and between
// them in equal bays as near to 1.355 as they go.
export function places(length, bays) { const L = length / 2 - INSET, n = bays || Math.max(1, Math.round(2 * L / BAY)); return span(-L, L, n); }

export default {
  name: 'bench-third', label: 'Slatted bench of third class', ship: 'Olympic',
  evidence: 'RMG 20507, smoking room, Olympic; Shipbuilder 1911, Fig. 119, general room, and p. 101: the furniture is of teak',
  status: 'sister',
  note: 'Twenty-four slats and a narrow strip, counted in two bays of RMG 20507. The bearers behind the slats, the upper part of the casing between the two backs and the stuff of the bars that hold the slats are inferred. A single one has no legs behind: it is fixed to its wall (inferred). No surviving bench was found.',
  mount: 'floor', budget: 12500, wear: 2, material: WOOD,
  // length: over all. double: back to back, as under the girders. boards: solid boards at both
  // ends, at the left or right one, or none, as against a wall. arms: which supports carry one: 'all', or none at the 'left', 'right' or
  // 'ends', where the next length or a corner has it. bays: 0 finds the number. rise: of the deck, metres to a metre, to the right.
  // casing: boards between the halves of a double one, as in the smoking room; the general room has none.
  options: {form: 'plain', length: 1.8, double: false, boards: 'none', arms: 'all', bays: 0, rise: 0, casing: true},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 36000}, far: {with: {form: 'far'}, at: 9, budget: 950}},
  look: [.10, -.4, .62],
  photos: [
    {file: 'greenwich/RMG-20507.jpg', note: 'Olympic, smoking room', light: 'day', shift: true, crop: [12, 540, 780, 1048], 
      // For the whole row: node fresh/bench.mjs bench-third --with length=6.868,double=true,boards=both,rise=.019
      // The camera of the fit, handed over as twelve places of its space: worked out, not read,
      // so how well they agree says nothing; the overlay does.
      points: [[.07, -3.434, .9147, 98.8, 694.2], [.668, -3.434, .3327, 268.6, 964.4], [.22, -3.434, .4647, 138.5, 874.2], [-.07, -3.434, .9147, 64.2, 689.1], [.577, -2.015, -.0383, 534.6, 875.7], [.61, -2.015, .6017, 543.6, 716.8], [.577, -.641, -.0122, 660.1, 772.4], [.61, -.641, .6278, 667.4, 656.8], [.17, 2.019, .8184, 729.7, 583.1], [.07, 3.332, 1.0433, 757.9, 551.0], [.6, -2.768, .3874, 421.7, 837.4], [0, .032, .9756, 616.9, 579.8]]},
  ],
  draw(g, p) {
    const w = p.with, L = w.length, near = w.form === 'near', far = w.form === 'far', D = w.double, left = w.boards === 'both' || w.boards === 'left', right = w.boards === 'both' || w.boards === 'right';
    const half = (rise, l, r, first, last) => {
      const b = {near, far, rise, leg: [l ? .0115 : 0, r ? .0115 : 0], step: far ? 1.2 : near ? .36 : .46, y0: -L / 2 + (l ? BOARD : 0), y1: L / 2 - (r ? BOARD : 0), ends: far ? '' : (l ? '' : 's') + (r ? '' : 'e')}, ys = places(L, w.bays);
      slats(g, b);
      ys.forEach((y, i) => { support(g, b, y, {arm: !(i === 0 && !first || i === ys.length - 1 && !last), shut: l && i === 0 || r && i === ys.length - 1}); if (i) strap(g, b, (y + ys[i - 1]) / 2); });
      return b;
    };
    const first = !['left', 'ends'].includes(w.arms), last = !['right', 'ends'].includes(w.arms);
    const draw = () => {
      const b = half(w.rise, left, right, first, last);
      if (D) { g.at(place(0, 0, 0, Math.PI), () => half(-w.rise, right, left, last, first)); ridge(g, b); if (w.casing) divide(g, b); if (left) endLeg(g, b, -L / 2, -1); if (right) endLeg(g, b, L / 2, 1); }
      if (left) board(g, b, -L / 2, -1, D); if (right) board(g, b, L / 2, 1, D);
    };
    if (D) draw(); else g.at(place(-MID, 0, 0), draw);
  },
};
