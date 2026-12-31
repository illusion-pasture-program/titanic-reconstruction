// The sofa of B-58: a chaise longue, stuffed all over and covered in the trellis
// silk of the chairs, on a dark frame with square legs, and one loose cushion in
// a white flowered silk that leans on the wall behind it. See
// crew/props/sofa-trellis.md.
//
// Metres. MEASURED in H1728 (7200 pixels) with the room's own camera, by the
// crossings of the trellis, whose repeat runs unbroken over top, brow and front:
//   SEC     cross-section of the seat, each row of crossings alike to 3 mm
//   gimp    foot .234; show wood below it to .190
//   foot    front corner of the end at y 11.415; its leg meets the carpet there
//   cushion its four corners
// From H1604 (Olympic, the same piece whole; camera fitted to 3 pixels of 1200,
// so to about 30 mm): arm on the wall side .45 long and .61 to .64 high, on the
// room side only a stub of .2 (its room is the other hand to this one), head .90 high and .26
// deep, leaning.
// INFERRED: how far the head stands from the foot (whole length 1.76), everything
// behind and below, the legs at the head.
//
// Axes: x out of the front, y to the right, to the head; origin on the floor,
// .815 from the foot end. In B-58 that is x 137.575, y 12.230.
import {addMaterial, add, sub, mul, dot, cross, unit, len} from '../core.mjs';
import {along, through, repeat, stick, frame, gimp, under, smooth} from './_chair-b58.mjs';

const LINE = 'store/boxwood', PI = Math.PI, Z = [0, 0, 1], lerp = (a, b, t) => a + (b - a) * t;
const X = .265, FOOT = -.815, TAIL = .800, D = 102.6, L = 75.4;
const WOODEN = [.190, .2285];                       // the gimp covers the joint, .2285 to .2405
const ARM = {wall: .125, room: .375, wide: .112, front: .614, back: .640};
// Lattice of the cover: a crossing at this y; n counts half repeats across (see SEC).
const Y0 = 11.6036 - 12.230;
// Section of the seat: [half repeats of the cloth from the middle of the seat, x, z].
const SEC = [[-4.7, -.263, .372], [-4.2, -.246, .396], [-3.6, -.210, .410], [-3, -.168, .415], [-2, -.117, .420], [-1, -.060, .424], [0, -.003, .428], [1, .053, .430], [2, .111, .429], [3, .165, .425], [3.6, .197, .4155], [4, .216, .402], [4.5, .238, .3815], [5, .2575, .358], [5.4, .2650, .337], [6, .2655, .311], [7, .2650, .258], [7.55, .2640, .2285]];
const TOPX = SEC.filter(s => s[2] > .35).map(([n, x, z]) => [x, [n, z]]);
const topAt = x => along(TOPX, x);                  // [n, z] of the seat at x
const cloth = (n, y) => [n * D / 2, (y - Y0) * 1000];

export default {
  name: 'sofa-trellis', label: 'Chaise longue in trellis silk, with a loose cushion',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912) for its foot, cloth and cushion; H1604 (Olympic, the same piece whole) for head and arms; H1726 (Titanic, B-60) for one of the kind', status: 'photograph',
  note: 'Only the low end stands in the picture of B-58; there seat, front, cloth and cushion are measured. Head and arms are taken from Olympic’s. Inferred: the length of 1.76 m, mahogany, the old gold of the cover, the hues of the cushion, back and underside.',
  mount: 'floor', budget: 12000, wear: 1, material: 'store/mahogany-dark',
  options: {form: 'plain', cushion: true},
  forms: {near: {with: {form: 'near'}, at: 1.6}, far: {with: {form: 'far'}, at: 9}},
  look: [.1, -.25, .42],
  photos: [
    {file: 'harland-wolff/H1728.jpg', crop: [860, 590, 1200, 900], note: 'B-58, 1912', light: 'day', shift: true, points: [
      // Crossings of the trellis on top and front, corners of the cushion, foot of the leg: H1728 at a sixth.
      [-.168, -.5888, .4103, 1027.7, 742.7], [-.168, -.5135, .4132, 1050, 750.5], [-.060, -.5135, .4222, 1030.5, 757.8], [-.003, -.4758, .4272, 1032, 766.7], [.053, -.4382, .4297, 1033.8, 775.8], [.165, -.3628, .425, 1038, 799.5],
      [.216, -.3252, .402, 1040.5, 820], [.2575, -.5135, .358, 966.7, 811.3], [.2655, -.7017, .311, 909.2, 802], [.2655, -.5511, .311, 953.7, 822], [.265, -.7393, .258, 900, 813],
      [.245, -.755, 0, 898.8, 894.2], [-.6085, -.862, .682, 1023.3, 615.3], [-.6085, -.425, .725, 1148.3, 633]]},
    {file: 'harland-wolff/H1604.jpg', crop: [395, 500, 690, 720], note: 'The same piece, Olympic, of the other hand', light: 'day'},
    {file: 'harland-wolff/H1726.jpg', crop: [790, 500, 1200, 780], note: 'Its fellow in B-60', light: 'day'}],
  // first/sofa stands at 137.195, 11.99, against the wall.
  as: {'first/sofa': {at: [.380, .240, 0]}},

  draw(g, p) {
    const {form} = p.with, q = {near: form === 'near', far: form === 'far'}; q.k = q.near ? 2 : q.far ? .5 : 1;
    // All of a sheet is silk or none of it, so the cover takes it as a material of its own (#1412).
    const s = p.sheet('cloth'), name = s.mat + '~silk'; addMaterial(name, {...s.material, silk: true});
    const silk = {...s, mat: name}, tape = p.sheet('gimp');
    seat(g, silk, tape, q); head(g, silk, tape, q); for (const side of [1, -1]) arm(g, silk, tape, q, side);
    wood(g, q);
    if (p.with.cushion) cushion(g, p.sheet('cushion'), p.sheet('braid'), q);
  },
};

// Rows of points {p, t}, each as long as the next: smooth light, cut along the drawing.
// Several such patches at once share the light where their points meet, though
// their cloth may be cut there. Outside is along x up; `flip` turns it over.
function skin(g, sheet, patches, {flip = false} = {}) {
  const light = new Map(), key = p => p.map(v => Math.round(v * 2e4)).join(), tris = [];
  const put = (a, b, c) => {
    const n = mul(cross(sub(b.p, a.p), sub(c.p, a.p)), flip ? -1 : 1); if (len(n) < 1e-10) return;
    for (const v of [a, b, c]) light.set(key(v.p), add(light.get(key(v.p)) ?? [0, 0, 0], n)); tris.push([a, b, c]);
  };
  for (const rows of patches) for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < rows[0].length - 1; i++) { const A = rows[k][i], B = rows[k][i + 1], C = rows[k + 1][i + 1], E = rows[k + 1][i]; if ((k + i) % 2) { put(A, B, C); put(A, C, E); } else { put(A, B, E); put(B, C, E); } }
  repeat(g, sheet, tris.map(t => t.map(v => ({...v, n: unit(light.get(key(v.p)))}))));
}

// --- the seat ------------------------------------------------------------------
// Its top is one crowned skin along the whole length. Before the foot it goes
// over a brow like that of the front. A soft roll runs under the brow, where
// H1728 has a long light; between the ties the cloth draws in a little.
function seat(g, silk, tape, q) {
  // Levels from the gimp up over the brow: [n, x, z] of front and back, [inset, z]
  // of the end, round of the corner seen from above. Each level is one ring.
  const FRONT = SEC.slice(8).reverse();
  const BACK = [[-7.58, -.2640, .2285], [-7, -.265, .258], [-6.24, -.2655, .297], [-5.6, -.265, .330], [-5.17, -.2645, .352], [-4.68, -.2605, .379], [-4.2, -.2475, .4035], [-3.6, -.212, .4155], [-3, -.168, .418], [-2, -.117, .420]];
  const END = [[.001, .2285], [0, .258], [-.0005, .305], [0, .332], [.0075, .354], [.026, .378], [.048, .398], [.067, .4105], [.099, .4185], [.153, .4235]];
  const ROUND = [.010, .015, .024, .030, .036, .038, .034, .026, .014, .002];
  let L = END.map((e, i) => [...FRONT[i], ...BACK[i], ...e, ROUND[i]]); if (q.near) L = through(L, 2); if (q.far) L = L.filter((_, i) => [0, 2, 4, 6, 9].includes(i));
  const flatY = FOOT + END.at(-1)[0], M = L.length - 1;
  const run = L.map((_, i) => { let s = 0; for (let j = i; j < M; j++) s += Math.hypot(L[j + 1][6] - L[j][6], L[j + 1][7] - L[j][7]); return s; });
  const STEP = q.far ? .56 : q.near ? .056 : .112, count = Math.round((.60 - flatY) / STEP), ys = Array.from({length: count + 1}, (_, i) => lerp(flatY, .60, i / count));
  const xs = SEC.slice(4, 9).filter((_, i) => !q.far || i % 2 === 0).flatMap((s, i, a) => q.near && i < a.length - 1 ? [s[1], (s[1] + a[i + 1][1]) / 2] : [s[1]]);
  const slack = (x, y) => { // horsehair is never quite even; a shallow place where people sit
    const w = Math.max(0, 1 - (x / .13) ** 2); return -.0055 * w * Math.exp(-(((y - .02) / .24) ** 2)) + .0016 * w * Math.sin(y * 17 + x * 9) * Math.cos(x * 23 - y * 5);
  };
  const fall = y => .0065 * Math.exp(-(((y - flatY) / .13) ** 2)), nAt = x => topAt(x)[0];
  // Between the ties the cloth draws in a little under the brow.
  const tie = (s, k) => q.far ? 0 : .0011 * Math.sin(s * 74 + Math.sin(s * 19)) * Math.max(0, 1 - Math.abs(k / M - .28) / .28);
  const side = (n, x, z, way) => L.map((l, k) => { const y0 = FOOT + l[6] + l[8]; return (way < 0 ? [...ys].reverse() : ys).map((y, i, a) => { const e = i === (way < 0 ? a.length - 1 : 0), yy = e ? y0 : y; return {p: [l[x] + (e ? 0 : way * tie(yy, k)), yy, l[z] - (k > M * .6 ? fall(yy) * Math.min(1, (k / M - .6) / .4) : 0)], t: cloth(l[n], yy)}; }); });
  const front = side(0, 1, 2, 1), back = side(3, 4, 5, -1);
  // Corner: from the end's plane to the side's, the cloth cut on the mitre and laid in one pleat.
  const TURN = q.far ? [0, .5, 1] : q.near ? [0, .16, .32, .44, .475, .5, .525, .56, .68, .84, 1] : [0, .25, .46, .5, .54, .75, 1];
  const corner = s => L.map((l, k) => {
    const [n, x, z] = s > 0 ? l.slice(0, 3) : l.slice(3, 6), r = l[8], cx = x - s * r, cy = FOOT + l[6] + r, zf = z - (k > M * .6 ? fall(cy) * Math.min(1, (k / M - .6) / .4) : 0);
    return TURN.map(t => { const a = t * PI / 2, deep = t === .5 && !q.far ? .0032 * Math.min(1, 1.4 * (1 - k / M)) : 0, R = Math.max(0, r - deep); return {p: [cx + s * R * Math.sin(a), cy - R * Math.cos(a), lerp(l[7], zf, t)], end: cloth(nAt(xs[s > 0 ? xs.length - 1 : 0]) + (cx + s * R * Math.sin(a) - xs[s > 0 ? xs.length - 1 : 0]) * 1000 / (D / 2), flatY - run[k]), long: cloth(n, cy - R * Math.cos(a))}; });
  });
  const mid = TURN.indexOf(.5), patch = (rows, a, b, which, turn) => rows.map(r => { const c = r.slice(a, b + 1).map(v => ({p: v.p, t: v[which]})); return turn ? c.reverse() : c; });
  const R = corner(1), B = corner(-1);
  const end = L.map((l, k) => [l[4] + l[8], ...xs, l[1] - l[8]].map(x => ({p: [x, FOOT + l[6] + (x === l[1] - l[8] || x === l[4] + l[8] ? 0 : -tie(x, k)), l[7]], t: cloth((x < xs[0] ? nAt(xs[0]) + (x - xs[0]) * 1000 / (D / 2) : x > xs.at(-1) ? nAt(xs.at(-1)) + (x - xs.at(-1)) * 1000 / (D / 2) : nAt(x)), flatY - run[k])})));
  // The flat of the top. Along its rim it takes the heights of the rings.
  const flat = ys.map((y, j) => xs.map((x, i) => { const rim = i === 0 || i === xs.length - 1, z = i === 0 ? L[M][5] : rim ? L[M][2] : topAt(x)[1]; return {p: [x, y, j === 0 ? L[M][7] : z - fall(y) + (rim ? 0 : slack(x, y))], t: cloth(nAt(x), y)}; }));
  skin(g, silk, [front, back, end, patch(R, 0, mid, 'end'), patch(R, mid, TURN.length - 1, 'long'), patch(B, 0, mid, 'end', 1), patch(B, mid, TURN.length - 1, 'long', 1), flat]);
  // Gimp all round the frame, over the joint of cloth and wood.
  const ring = outline(X + .0006, FOOT - .0006, TAIL + .0126), o = out(ring), line = [...ring, ring[0]].map((r, i) => ({p: [r[0], r[1], .2345], n: [o[i % ring.length][0], o[i % ring.length][1], .05], up: Z}));
  if (!q.far) gimp(g, tape, line, {high: .012, rise: .0018});
}
function outline(x, y0, y1, r = .010, n = 3) {
  const c = [[x - r, y0 + r, -PI / 2], [x - r, y1 - r, 0], [-x + r, y1 - r, PI / 2], [-x + r, y0 + r, PI]];
  return c.flatMap(([a, b, t]) => Array.from({length: n + 1}, (_, i) => { const w = t + i / n * PI / 2; return [a + r * Math.cos(w), b + r * Math.sin(w)]; }));
}
const out = ring => ring.map((_, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], d = unit([b[0] - a[0], b[1] - a[1], 0]); return [d[1], -d[0]]; });

// --- the head --------------------------------------------------------------------
// A wedge of stuffing that leans back, its top a soft roll with round corners.
// Rows by height: [z, front y, back y, half breadth, crown of the front].
// H1604 looks at its front and its outer side: the side is .26 deep, the top
// falls .045 towards the back.
const HEADROWS = [[.2285, .520, .8125, .2652, 0], [.330, .505, .8135, .2652, .004], [.420, .470, .8180, .2654, .012], [.500, .490, .8280, .2660, .020], [.580, .520, .8420, .2680, .025], [.660, .557, .8620, .2710, .027], [.735, .598, .8850, .2750, .026], [.795, .634, .9110, .2790, .023], [.840, .664, .9310, .2790, .018], [.870, .690, .9390, .2710, .013], [.889, .713, .9330, .2540, .009], [.8985, .738, .9150, .2280, .004], [.9015, .766, .8880, .1920, 0]];
const slope = (z, y, f, b) => z - .045 * smooth(Math.min(1, Math.max(0, (z - .66) / .24))) * (y - f) / (b - f);
function head(g, silk, tape, q) {
  const H = q.far ? HEADROWS.filter((_, i) => [0, 3, 7, 10, 12].includes(i)) : q.near ? through(HEADROWS, 2) : HEADROWS, n = q.far ? 3 : q.near ? 12 : 7;
  let v = ((HEADROWS[2][1] - Y0) * 1000); const vs = H.map(() => 0), i2 = H.findIndex(h => h[0] >= .4199); vs[i2] = v;
  for (let i = i2 + 1; i < H.length; i++) vs[i] = vs[i - 1] + Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1]) * 1000; for (let i = i2 - 1; i >= 0; i--) vs[i] = vs[i + 1] - Math.hypot(H[i][0] - H[i + 1][0], H[i][1] - H[i + 1][1]) * 1000;
  // Round a row: from the middle of the back, by the right side, front, left side, back again.
  const rows = H.map(([z, f, b, a, crown], k) => {
    const h = (b - f) / 2, r = Math.min(h * .92, .050), P = [];
    const arcs = (cx, cy, t0, t1, c) => { for (let i = 0; i <= c; i++) { const t = lerp(t0, t1, i / c); P.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } }, c = q.far ? 1 : q.near ? 5 : 3;
    P.push([0, b]); arcs(-a + r, b - r, PI / 2, PI, c); arcs(-a + r, f + r, PI, 1.5 * PI, c);
    for (let i = 1; i < n; i++) { const x = lerp(-a + r, a - r, i / n), u = x / a; P.push([x, f - crown * (1 - u * u)]); }
    arcs(a - r, f + r, -PI / 2, 0, c); arcs(a - r, b - r, 0, PI / 2, c); P.push([0, b]);
    // Cloth: from the middle of the front both ways.
    const run = [0]; for (let i = 1; i < P.length; i++) run.push(run[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const half = run.at(-1) / 2;
    // A pull of the cloth towards the lower corners, and a hollow where backs have lain.
    return P.map(([x, y], i) => { const dent = y < (f + b) / 2 ? .006 * Math.exp(-((x / .15) ** 2) - ((z - .64) / .10) ** 2) : 0; return {p: [x, y + dent, slope(z, y, f, b)], t: [(run[i] - half) * 1000, vs[k]]}; });
  });
  skin(g, silk, [rows]);
  // The top closes in a flat of a hand's breadth.
  const R = rows.at(-1), c = {p: [0, .827, slope(.9035, .827, .766, .888)], n: unit([0, .37, 1]), t: [0, vs.at(-1) + 61]}, tris = [], top = r => ({...r, n: unit([r.p[0] * .5, .37 + (r.p[1] - .827) * 4, 1])}); for (let i = 0; i < R.length - 1; i++) tris.push([top(R[i]), top(R[i + 1]), c]); repeat(g, silk, tris);
  // The back is covered by itself; a gimp hides the seam round it. H1604 does not show it: inferred.
  if (q.near) { const I = HEADROWS.slice(0, 11), way = [...I.map(([z, f, b, a]) => [a - .050, b + .0008, slope(z, b, f, b)]), ...[...I].reverse().map(([z, f, b, a]) => [-a + .050, b + .0008, slope(z, b, f, b)])]; gimp(g, tape, way.map(p => ({p, n: [0, 1, 0], up: unit([-p[0], 0, p[2] > .83 ? -.2 : 0])})), {high: .010, rise: .0016}); }
}

// --- an arm ---------------------------------------------------------------------
// Short, stuffed, rolled over outward at the top; its flat front has a gimp round it.
function arm(g, silk, tape, q, s) {
  const lean = z => .055 * (z - .2285) / .38;          // the front leans back a little, H1604
  // The arm towards the room is a stub with a soft nose, that of the wall a full
  // arm: so in H1604, and B-60's has the same stub in H1726.
  const from = s > 0 ? ARM.room : ARM.wall, y1 = .62, N = q.far ? 2 : q.near ? 7 : 4, w = ARM.wide;
  // Section seen from the front: [inward from the outer face, height by share, more above]. Inner foot first, over the top, outer foot last.
  const SECT = [[.106, .400, 0], [.107, .455, 0], [.109, .510, 0], [.112, .545, .2], [.108, .575, .6], [.092, .594, .95], [.066, .602, 1], [.036, .599, 1], [.010, .586, .8], [-.006, .564, .5], [-.009, .540, .3], [-.004, .512, .1], [0, .470, 0], [0, .350, 0], [0, .2285, 0]];
  const sec = q.near ? through(SECT.map(([a, z, k]) => [a, z, k]), 2) : q.far ? [0, 2, 5, 7, 10, 12, 14].map(i => SECT[i]) : SECT;
  const len0 = [0]; for (let i = 1; i < sec.length; i++) len0.push(len0[i - 1] + Math.hypot(sec[i][0] - sec[i - 1][0], sec[i][1] - sec[i - 1][1]));
  const at = (i, y) => { const [a0, z, k] = sec[i], t = (y - from) / (y1 - from), a = a0 < 0 ? a0 * (1 - smooth(Math.max(0, (t - .6) / .4))) : a0, puff = 1 + .05 * Math.sin(PI * Math.min(1, t * 1.15)); return [s * (X + .0015 - a * puff), y + lean(z) * (1 - t), z + k * (.012 + (ARM.back - ARM.front) * t)]; };
  // The front edge is drawn over a small round.
  const nose = s > 0 ? [[from, .026], [from + .007, .013], [from + .022, .004], [from + .045, 0]] : [[from, .006], [from + .004, .0015], [from + .012, 0]], y0 = nose.at(-1)[0];
  const Y = [...nose, ...Array.from({length: N}, (_, i) => [lerp(y0, y1, (i + 1) / N), 0])], mx = X - w / 2;
  const rows = (q.far ? [Y[0], ...Y.slice(nose.length)] : Y).map(([y, most]) => sec.map((c, i) => { const inn = most * (.25 + .75 * Math.min(1, c[2] + .15)), p = at(i, y), m = [s * mx, y, .47], d = unit([p[0] - m[0], 0, p[2] - m[2]]); if (inn && c[1] > .25) { p[0] -= d[0] * inn; p[2] -= d[2] * inn; } return {p, t: [-s * (y - Y0) * 1000, len0[i] * 1000 + 400]}; }));
  skin(g, silk, [rows], {flip: s < 0});
  // The front: a flat of the same cloth, upright.
  const F = rows[0], c = [s * mx, from + lean(.43), .43], n = unit([0, -1, .145]), tris = [], T = p => [p[0] * 1000, p[2] * 1000 + 20];
  for (let i = 0; i < F.length - 1; i++) tris.push([F[i].p, F[i + 1].p, c].map(p => ({p, n, t: T(p)}))); { const a = F[0].p, b = F.at(-1).p; tris.push([a, b, c].map(p => ({p, n, t: T(p)}))); } repeat(g, silk, tris);
  if (!q.far) { const way = F.map(({p}, i) => { const a = F[Math.max(0, i - 1)].p, b = F[Math.min(F.length - 1, i + 1)].p, d = unit(sub(b, a)), u = unit(cross([0, -1, 0], d)); const inw = dot(u, sub(c, p)) > 0 ? u : mul(u, -1); return {p: add(p, add(mul(inw, .0052), [0, -.0004, 0])), n: [0, -1, 0], up: inw}; }); gimp(g, tape, way, {high: .010, rise: .0016}); }
}

// --- the frame -------------------------------------------------------------------
function wood(g, q) {
  const [lo, hi] = WOODEN, r = outline(X - .001, FOOT + .001, TAIL + .0115, .010, q.far ? 1 : 3);
  frame(g, {ring: r, sec: q.far ? [[0, lo], [0, hi + .006], [-.024, hi + .006], [-.024, lo]] : [[-.0014, lo], [0, lo + .0014], [0, hi + .002], [-.006, hi + .006], [-.026, hi + .006], [-.026, lo]]});
  // Legs: a block with a pale line above and below, then a square taper. H1728
  // shows the one at the foot: block from the rail to .147, corner on the front plane.
  for (const [x, y, sx, sy] of [[X - .0275, FOOT + .0275, 1, -1], [-X + .0275, FOOT + .0275, -1, -1], [X - .0275, TAIL - .015, 1, 1], [-X + .0275, TAIL - .015, -1, 1]]) {
    const back = sy > 0 ? .045 : 0, S = (z, w) => { const k = Math.max(0, (.147 - z) / .147), px = x + sx * (.0262 - w / 2) * .9, py = y + sy * ((.0262 - w / 2) * .9 + back * k * k); return {p: [px, py - sy * 0 + w / 2 * (sy > 0 ? 1 : -1), z], a: [sy > 0 ? -1 : 1, 0, 0], b: [0, sy, 0], w, d: w}; };
    const line = q.far ? '' : 'fr fl br bl';
    stick(g, [S(0, .036), S(.05, .0395), S(.147, .0462)], {ends: 's', c: .0014, line, white: LINE, wide: .0014});
    if (!q.far) { stick(g, [S(.1462, .0524), S(.1490, .0524)], {wood: LINE, ends: 'se', c: .0008}); stick(g, [S(.1862, .0524), S(.1890, .0524)], {wood: LINE, ends: 'se', c: .0008}); }
    stick(g, [S(.149, .0512), S(.1905, .0512)], {c: .0012, ends: q.far ? 's' : ''});
  }
  if (q.far) { g.mat('store/sacking'); g.quad([-X + .02, TAIL - .01, .200], [2 * X - .04, 0, 0], [0, FOOT - TAIL + .02, 0]); return; }
  const inner = outline(X - .026, FOOT + .026, TAIL - .013, .004, 1);
  under(g, {ring: inner, z: .212, x: [-X + .025, X - .025], y: [FOOT + .025, TAIL - .013], nx: 3, ny: 7, blocks: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ({p: [a * (X - .026), b > 0 ? TAIL - .013 : FOOT + .026], sx: -a, sy: -b, lo: .192, hi: .211}))});
}

// --- the cushion ------------------------------------------------------------------
// Corners from the plate, in the order: head of the wall side left, right, foot
// right, left, as one looks at its face. The upper edge touches the wall.
const CORNER = [[-.6085, -.862, .682], [-.6085, -.425, .725], [-.2425, -.344, .4178], [-.2325, -.7376, .4076]];
const Wm = 430, Hm = 450;
function cushion(g, sheet, braid, q) {
  const N = q.far ? 4 : q.near ? 22 : 12, [TL, TR, BR, BL] = CORNER, ease = i => { const t = i / N * 2 - 1; return Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.35); };
  const nrm = unit(cross(sub(BR, BL), sub(TL, BL)));
  const flat = (u, v) => { // u, v from -1 to 1; the sides are drawn in between the corners
    const a = 1 - .055 * (1 - v * v) ** 1.2 * Math.abs(u) ** 3, b = 1 - (v > 0 ? .045 : 0) * (1 - u * u) ** 1.2 * Math.abs(v) ** 3, s = (u * a + 1) / 2, t = (v * b + 1) / 2;
    const sag = v < 0 ? .004 * (1 - u ** 4) * v * v : 0;   // its weight lies on the seat along the foot
    // The seam is not straight: it wanders to and fro between the corners.
    const roam = q.far ? 0 : (.0065 * Math.sin(u * 5.2 + v * 2) * (1 - u * u) * v * v + .0060 * Math.sin(v * 4.6 + u * 1.3 + .6) * (1 - v * v) * u * u);
    return BL.map((_, k) => lerp(lerp(BL[k], BR[k], s), lerp(TL[k], TR[k], s), t) - (k === 2 ? sag : 0) + nrm[k] * roam);
  };
  // Down inside: full in the middle, sunk towards the foot, a dent where the hand set it down.
  const fat = (u, v) => { const e = Math.max(0, (1 - Math.abs(u) ** 2.3) * (1 - Math.abs(v) ** 2.3)); return e ** .62; };
  const folds = (u, v) => .0052 * Math.exp(-(((u + .78) / .16) ** 2)) * Math.sin((v * 1.1 - u * .5) * 13) * (1 - Math.abs(v)) ** .3 + .0050 * Math.exp(-(((v + .80) / .17) ** 2)) * Math.sin((u * 1.25 + v * .55) * 12.5) * (1 - Math.abs(u)) ** .4 + .0028 * Math.exp(-(((v - .86) / .13) ** 2)) * Math.sin((u + v * .8) * 11) * (1 - Math.abs(u)) ** .3;
  const face = side => Array.from({length: N + 1}, (_, j) => Array.from({length: N + 1}, (_, i) => {
    const u = ease(i), v = ease(j), h = side > 0 ? .062 : -.062, f = fat(u, v);
    let d = h * f * (1 - .10 * v) + (side > 0 && f > 0 && !q.far ? folds(u, v) * Math.min(1, f * 1.6) : 0); if (side > 0) d -= .009 * Math.exp(-((u - .1) ** 2 + (v - .25) ** 2) / .16);
    if (Math.abs(u) === 1 || Math.abs(v) === 1) d = 0;
    // The bows were read on a flat between the corners; the fullness lifts them in
    // the photographer's eye by up to 52 mm, so the cloth lies that much lower.
    const low = 52 * ((1 - u * u) * (1 - v * v)) ** .6;
    return {p: add(flat(u, v), mul(nrm, d)), t: [Math.min(Wm, Math.max(0, (u + 1) / 2 * Wm)), Math.min(Hm, Math.max(0, (v + 1) / 2 * Hm + low))]};
  }));
  const A = face(1), B = face(-1);
  for (const [F, flip] of [[A, false], [B, true]]) lay(g, sheet, F, flip);
  // Round the seam: braid on the face side, a row of cut loops outside it.
  const rim = []; for (let i = 0; i < N; i++) rim.push([0, i]); for (let j = 0; j < N; j++) rim.push([j, N]); for (let i = N; i > 0; i--) rim.push([N, i]); for (let j = N; j > 0; j--) rim.push([j, 0]);
  const E = rim.map(([j, i]) => A[j][i].p), mid = mul(CORNER.reduce(add), .25), M = E.length;
  const outer = E.map((p, i) => { const d = unit(sub(E[(i + 1) % M], E[(i + M - 1) % M])), o = unit(cross(d, nrm)); return dot(o, sub(p, mid)) > 0 ? o : mul(o, -1); });
  if (q.far) return;
  gimp(g, braid, [...E, E[0]].map((p, i) => ({p: add(p, mul(outer[i % M], .0010)), n: unit(add(mul(nrm, .75), mul(outer[i % M], .65))), up: unit(add(mul(outer[i % M], .75), mul(nrm, -.65)))})), {high: .0105, rise: .0022});
  // Loops: small leaves of silk standing off the seam, a tuft at each corner.
  g.mat('store/linen-white'); let run = 0, next = 0; const step = q.near ? .0036 : .0080, tall = .0062;
  const loop = (p, o, d, w, h, sway) => { const a = add(p, mul(d, -w / 2)), b = add(p, mul(d, w / 2)), c = add(add(p, mul(o, h)), add(mul(d, sway * w), mul(nrm, sway * .003))); for (const f of [1, -1]) { const n = mul(unit(add(nrm, mul(d, .5 * sway))), f), v = [a, b, c].map((x, i) => g.vertex(x, n, [[0, 0], [w, 0], [w / 2, h]][i])); dot(cross(sub(b, a), sub(c, a)), n) > 0 ? g.tri(v[0], v[1], v[2]) : g.tri(v[0], v[2], v[1]); } };
  for (let i = 0; i < M; i++) { const a = E[i], b = E[(i + 1) % M], l = len(sub(b, a)), d = unit(sub(b, a)); while (next < run + l) { const t = (next - run) / l, w = (Math.sin(next * 911) * 43758.5) % 1; loop(add(a, mul(sub(b, a), t)), unit(add(mul(outer[i], 1 - t), mul(outer[(i + 1) % M], t))), d, step * 1.25, tall * (1 + .35 * w), w * .5); next += step; } run += l; }
  for (const c of CORNER) { const o = unit(sub(c, mid)), d = unit(cross(nrm, o)); for (let k = 0; k < (q.near ? 26 : 12); k++) { const a = (k / (q.near ? 26 : 12) - .5) * 2.6 + .1 * Math.sin(k * 7), up = .45 * Math.sin(k * 2.4), w = unit(add(add(mul(o, Math.cos(a)), mul(d, Math.sin(a))), mul(nrm, up))), s = unit(cross(nrm, w)); loop(add(c, mul(o, -.004)), w, s, .0075, .019 + .004 * Math.sin(k * 5), .4 * Math.sin(k * 3)); } }
}
// One whole piece on a grid.
function lay(g, sheet, F, flip) {
  g.mat(sheet.mat); const N = F.length - 1, P = (j, i) => F[Math.min(N, Math.max(0, j))][Math.min(N, Math.max(0, i))].p;
  const id = F.map((r, j) => r.map((v, i) => { const c = unit(cross(sub(P(j, i + 1), P(j, i - 1)), sub(P(j + 1, i), P(j - 1, i)))); return g.vertex(v.p, flip ? mul(c, -1) : c, sheet.uv(...v.t)); }));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [a, b, c, d] = [id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]]; for (const [x, y, z] of (i < N / 2) === (j < N / 2) ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]]) flip ? g.tri(x, z, y) : g.tri(x, y, z); }
}
