// The deck bench: three open castings of scrolls and leaves, painted black, and
// ten slats of oak, 7 ft 6 long. See crew/props/deck-bench.md.
//
// The casting is traced from Rau's picture of Olympic (1911), laid flat with a
// camera solved from the bench itself: three equal castings, a second bench on
// the same deck, and the length in lot 4233 of 1935. Titanic's own end, on the
// sea bed in 1986, laid over it, is the same pattern leaf for leaf.
// Millimetres in the tables: x out of the front, z up; the third number is the
// width of the bar as seen from the side.
import {unit, sub, place} from '../core.mjs';

const L = 2.286, T = .034, WEB = .015;       // length over all: lot 4233. T: rim 34.6 mm in Rau, second bench. WEB inferred
const END = L / 2 - T;                       // the slats stop at the inner side of the end castings
const WOOD = 'store/oak-plain', IRON = 'store/black-paint';

// The line of the front of back and seat, from the crest down, forward and round the nose.
const FRONT = [[-326, 738], [-318, 757], [-298, 768], [-270, 765], [-242, 748], [-213, 716], [-189, 680], [-170, 638], [-153, 595], [-141, 555], [-131, 515], [-122, 475], [-113, 437], [-97, 405], [-70, 387], [-35, 377], [5, 373], [50, 375], [95, 382], [140, 392], [185, 404], [220, 411], [252, 412], [284, 403], [308, 385], [323, 362], [328, 338], [323, 312], [309, 293]];

// Stile and hind leg in one, rolled over at the top.
const STILE = [[-318, 746, 20], [-298, 755, 25], [-272, 750, 29], [-250, 734, 30], [-225, 706, 31], [-204, 672, 32], [-186, 632, 33], [-171, 592, 33], [-158, 555, 33], [-148, 515, 33], [-139, 475, 33], [-130, 435, 33], [-121, 395, 30], [-111, 350, 24], [-104, 305, 22], [-100, 260, 21], [-101, 215, 21], [-108, 178, 23], [-124, 145, 28], [-140, 118, 34], [-149, 92, 42], [-149, 65, 50], [-145, 42, 58], [-142, 22, 66]];
// Seat rail, its nose, and the scroll it ends in.
const RAIL = [[-132, 448, 14], [-119, 418, 26], [-97, 389, 32], [-70, 368, 36], [-35, 358, 37], [5, 354, 37], [50, 356, 37], [95, 363, 36], [140, 374, 35], [185, 386, 34], [220, 394, 34], [252, 395, 34], [280, 387, 34], [300, 370, 34], [311, 344, 34], [307, 316, 32], [292, 298, 28], [272, 293, 25], [254, 299, 23], [244, 313, 21], [246, 328, 18]];
const FORE = [[298, 308, 20], [270, 285, 24], [244, 266, 23], [222, 243, 22], [208, 216, 22], [200, 185, 22], [195, 150, 25], [195, 116, 27], [203, 86, 33], [218, 61, 43], [234, 40, 58], [243, 22, 72]];
const ARM = [[-168, 596, 10], [-146, 570, 17], [-114, 547, 19], [-75, 534, 20], [-38, 528, 20], [4, 526, 20], [45, 531, 20], [90, 540, 20], [130, 547, 20], [165, 549, 20], [200, 543, 20], [230, 527, 21], [253, 501, 22], [263, 470, 22], [259, 440, 21], [244, 416, 20], [220, 401, 20], [193, 397, 20], [167, 404, 20], [149, 422, 21], [141, 446, 22], [147, 468, 22], [164, 480, 20], [182, 477, 18], [194, 463, 16], [193, 448, 15]];
// Thin bars: [points, small]. `small` are left out from afar.
const LOW = [
  // the great ring: leaf at its head, down the front, under, up again into the small scroll
  [[[180, 384, 14], [172, 362, 24], [181, 338, 24], [192, 312, 18], [198, 270, 18], [196, 232, 20], [187, 199, 22], [168, 173, 23], [143, 156, 23], [108, 147, 24], [73, 145, 24], [38, 151, 22], [8, 163, 20], [-17, 182, 19], [-34, 207, 18], [-39, 233, 18], [-31, 254, 17], [-14, 266, 16], [8, 266, 16], [24, 255, 15], [30, 239, 14], [22, 227, 11], [11, 230, 8]], false],
  // the great scroll inside it
  [[[194, 300, 12], [184, 318, 17], [163, 334, 18], [134, 341, 18], [104, 340, 20], [76, 330, 22], [55, 311, 22], [46, 285, 22], [49, 259, 23], [64, 239, 25], [88, 230, 25], [111, 235, 23], [125, 251, 20], [124, 271, 17], [112, 285, 14], [99, 286, 12]], false],
  // the vine from under it to the stile
  [[[72, 332, 16], [38, 306, 17], [-4, 292, 18], [-44, 295, 18], [-72, 309, 17], [-88, 330, 14], [-97, 352, 11]], false],
  [[[-14, 292, 16], [-26, 277, 17], [-22, 262, 14]], false],
  // two sprays to the stile, the bow between leg and ring
  [[[-98, 285, 7], [-74, 277, 10], [-56, 257, 11], [-48, 232, 12], [-42, 212, 12]], false],
  [[[-98, 219, 7], [-70, 216, 10], [-52, 201, 12], [-36, 180, 14], [-18, 166, 14]], false],
  [[[-124, 138, 16], [-106, 156, 15], [-82, 167, 14], [-54, 170, 15], [-24, 167, 18], [4, 158, 18]], false],
  // the small curls
  [[[-6, 168, 14], [-17, 184, 12], [-17, 201, 10], [-3, 208, 10], [10, 199, 9], [8, 188, 6]], true],
  [[[-45, 296, 13], [-54, 316, 12], [-44, 333, 13], [-28, 334, 12], [-22, 326, 6]], true],
  [[[104, 290, 10], [90, 304, 13], [82, 320, 14], [74, 330, 12]], true],
  [[[104, 322, 8], [100, 312, 5]], true],
  [[[178, 345, 12], [196, 358, 13], [220, 362, 13], [240, 352, 11], [243, 344, 5]], true],
  [[[165, 366, 9], [168, 344, 13], [163, 331, 5]], true], [[[186, 322, 12], [200, 318, 10], [204, 306, 4]], true],
  [[[-101, 340, 10], [-88, 352, 10], [-84, 362, 6]], true],
  // cusps under the ring and the scroll: a leaf laid along each
  [[[22, 146, 10], [34, 135, 9], [44, 133, 3]], true], [[[52, 137, 12], [66, 129, 11], [78, 128, 3]], true], [[[84, 136, 12], [100, 130, 11], [111, 131, 3]], true], [[[116, 140, 12], [130, 136, 10], [140, 141, 3]], true],
  [[[60, 232, 10], [50, 226, 9], [46, 236, 3]], true], [[[116, 240, 10], [132, 244, 9], [137, 255, 3]], true], [[[34, 246, 9], [41, 236, 8], [36, 228, 3]], true],
];
const HIGH = [
  // the scroll under the arm, from the knot on the seat rail
  [[[150, 412, 15], [128, 416, 15], [100, 415, 14], [65, 413, 14], [30, 412, 14], [0, 417, 15], [-22, 429, 16], [-35, 448, 17], [-37, 472, 18], [-29, 494, 19], [-9, 505, 19], [14, 503, 18], [30, 489, 16], [33, 471, 14], [23, 458, 12]], false],
  [[[-16, 500, 22], [-10, 518, 30], [-8, 527, 34]], false], [[[20, 500, 14], [28, 512, 16], [36, 524, 12]], true],
  [[[9, 462, 12], [5, 444, 11], [4, 428, 12], [16, 414, 12]], true],
  [[[-18, 424, 13], [-44, 424, 14], [-64, 416, 15], [-72, 402, 14]], false], [[[-70, 410, 10], [-86, 405, 8], [-92, 400, 3]], true],
  [[[-36, 446, 13], [-50, 464, 10], [-64, 480, 6], [-76, 489, 3]], true], [[[-34, 478, 10], [-45, 489, 9], [-46, 498, 3]], true],
  [[[84, 412, 12], [68, 426, 11], [60, 441, 10], [66, 453, 9], [77, 451, 6]], true],
  [[[80, 416, 20], [78, 398, 22], [76, 378, 20]], false], [[[76, 402, 14], [54, 386, 12], [24, 376, 6]], false], [[[82, 404, 14], [96, 394, 14], [98, 384, 8]], true],
  [[[142, 432, 15], [126, 446, 13], [118, 462, 8], [117, 470, 3]], true], [[[150, 472, 13], [160, 488, 9], [166, 492, 3]], true],
  [[[121, 546, 26], [120, 532, 20]], true],
];
const LOBES_LOW = [[250, 326, 15, .022], // the first numbers: x, z, radius in mm; the last the thickness in metres
 [98, 276, 17, .024], [-20, 146, 16, .024], [12, 234, 8, .018], [6, 192, 7, .018]], LOBES_HIGH = [[182, 452, 20, .026], [9, 469, 16, .024], [-66, 402, 13, .022], [120, 522, 13, .024], [80, 452, 6, .018], [66, 390, 9, .02], [94, 390, 9, .02]];
// Leaves on the knees and feet, laid on the leg.
const FEET = [[[204, 104, 18], [228, 74, 20], [250, 58, 17], [262, 57, 9]], [[222, 66, 24], [252, 45, 22], [274, 36, 15], [286, 37, 8]], [[-136, 80, 16], [-128, 58, 18], [-117, 40, 16], [-110, 28, 12]], [[192, 104, 12], [190, 80, 13], [197, 58, 14], [208, 40, 16]]];
// The crest is rolled over a round end: Rau, near end, and the wreck.
const CREST = [-304, 739, 23, .034];

// The slats: where each begins and ends along FRONT, by [axis, value] there; thickness; how far under the rim.
// Back: mean of the far end of bench 1 and the front of bench 2, within 8 mm. Seat: gaps at 15 and 280 measured. The
// rise of the front hides what lies between, but the sun draws four lines through the seat on the deck under bench 2:
// four gaps, so three boards there. Their steps are 70 to 80 mm on the deck, ours 88: open.
const SLATS = [
  {from: ['x', -312], to: ['z', 731], thick: 22}, {from: ['z', 717], to: ['z', 676], thick: 20}, {from: ['z', 658], to: ['z', 610], thick: 20}, {from: ['z', 589], to: ['z', 538], thick: 20}, {from: ['z', 518], to: ['z', 467], thick: 20}, {from: ['z', 447], to: ['z', 400], thick: 20},
  {from: ['x', -57], to: ['x', 11], thick: 20}, ...[0, 1, 2].map(i => ({from: ['x', 20.5 + i * 88.5], to: ['x', 99.5 + i * 88.5], thick: 20})),
  {from: ['x', 286], to: ['z', 359], thick: 24}, {from: ['z', 335], to: ['z', 294], thick: 18},
];
const UNDER = .004;

// ---------------------------------------------------------------- the means
const M = .001;
const curve = (pts, n) => {              // a smooth line through points, n steps to each
  if (n < 2) return pts;
  const at = i => pts[Math.max(0, Math.min(pts.length - 1, i))], out = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
  }
  out.push(pts.at(-1)); return out;
};
const side = (pts, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
// Sections, as shares of half width and half thickness. `fluted`: two ribs with a hollow between, on both cheeks.
const half = {
  plain: [[1, -.5], [.62, -1], [-.62, -1], [-1, -.5]], thin: [[1, 0], [.6, -1], [-.6, -1]], round: [[1, -.42], [.72, -.86], [.3, -1], [-.3, -1], [-.72, -.86], [-1, -.42]],
  fluted: [[1, -.5], [.9, -.86], [.7, -1], [.48, -.92], [.34, -.76], [-.34, -.76], [-.48, -.92], [-.7, -1], [-.9, -.86], [-1, -.5]], four: [[1, -1], [-1, -1]],
};
const ring = k => [...half[k], ...half[k].map(([u, y]) => [-u, -y])];
// A bar along points [x, z, width] in the plane y, `t` thick.
function bar(g, pts, y, t, kind, n) {
  const line = curve(pts, n), R = ring(kind);
  const rows = line.map((p, i) => { const [nx, nz] = side(line, i), h = Math.max(1.2, p[2] / 2); return R.map(([u, v]) => [(p[0] + nx * u * h) * M, y + v * t / 2, (p[1] + nz * u * h) * M]); });
  g.loft(rows, {closeU: true, creaseCol: kind === 'four' ? [0, 1, 2, 3, 4] : []});
  for (const k of [0, rows.length - 1]) {           // ends are closed: most are buried, some are leaf tips
    const o = k ? rows.length - 2 : 1, c = [line[k][0] * M, y, line[k][1] * M], d = unit(sub(c, [line[k ? line.length - 2 : 1][0] * M, y, line[k ? line.length - 2 : 1][1] * M]));
    if (line[k][2] < (kind === 'four' ? 20 : 6)) continue;
    const m = g.vertex(c, d, [0, 0]), v = rows[k].map(q => g.vertex(q, d, [0, 0]));
    v.forEach((a, j) => { const b = v[(j + 1) % v.length]; k ? g.tri(m, b, a) : g.tri(m, a, b); });
  }
}
// The boss in the eye of a scroll.
function boss(g, [x, z, r, t], y, n, rows) {
  const P = rows > 3 ? [[0, -1], [.45, -.94], [.8, -.7], [1, -.3], [1, .3], [.8, .7], [.45, .94], [0, 1]] : [[0, -1], [.85, -.6], [.85, .6], [0, 1]];
  g.loft(P.map(([a, b]) => Array.from({length: n}, (_, j) => { const q = j / n * 2 * Math.PI; return [(x + r * a * Math.sin(q)) * M, y + b * t / 2, (z + r * a * Math.cos(q)) * M]; })), {closeU: true});
}
// FRONT as a line with lengths.
const F = curve(FRONT, 6), S = [0]; for (let i = 1; i < F.length; i++) S.push(S[i - 1] + Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1]));
const on = s => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), n = side(F, i); return {p: [F[i - 1][0] + (F[i][0] - F[i - 1][0]) * t, F[i - 1][1] + (F[i][1] - F[i - 1][1]) * t], n}; };
const find = ([axis, v], from = 0) => { const k = axis === 'x' ? 0 : 1; for (let i = 1; i < F.length; i++) if (S[i] > from && (F[i - 1][k] - v) * (F[i][k] - v) <= 0) return S[i - 1] + (S[i] - S[i - 1]) * (v - F[i - 1][k]) / (F[i][k] - F[i - 1][k] || 1); throw Error(`deck-bench: no ${axis} ${v} on the front`); };
const SPANS = (() => { let last = 0; return SLATS.map(q => { const a = find(q.from, last), b = find(q.to, a); last = b; return {a, b, thick: q.thick}; }); })();
// A piece of FRONT, `deep` under it, as a line for bar().
const under = (a, b, deep, wide, n) => Array.from({length: n + 1}, (_, i) => { const {p, n: q} = on(a + (b - a) * i / n); return [p[0] - q[0] * deep, p[1] - q[1] * deep, wide]; });

function slat(g, {a, b, thick}, form) {
  const w = b - a, e = form === 'far' ? 0 : 3.5, bent = Math.abs(Math.atan2(...on(a + 3).n) - Math.atan2(...on(b - 3).n)) > .25, k = form === 'far' ? (bent ? 2 : 1) : bent ? (form === 'near' ? 8 : 5) : 2, face = [], back = [];
  const at = (s, d) => { const {p, n} = on(s); return [(p[0] - n[0] * d) * M, (p[1] - n[1] * d) * M]; }, u = UNDER / M;
  for (let i = 0; i <= k; i++) { const s = a + e + (w - 2 * e) * i / k; face.push(at(s, u)); back.unshift(at(s, u + thick)); }
  const loop = e ? [at(a, u + e), ...face, at(b, u + e), at(b, u + thick - e), ...back, at(a, u + thick - e)] : [...face, ...back];
  const N = form === 'far' ? 1 : form === 'near' ? 10 : 5, rows = Array.from({length: N + 1}, (_, i) => loop.map(([x, z]) => [x, -END + 2 * END * i / N, z]));
  g.loft(rows, {closeU: true, creaseCol: e ? [] : [0, k, k + 1, 2 * k + 1, 2 * k + 2]});
}

// One casting in the plane y. `inward`: +1 or -1, the side the slats lie on; 0 is the middle one, without arms.
function casting(g, y, inward, form) {
  // n: steps between points of the rims, w: of the thin bars. The tables are close enough for the plain form as they stand.
  const far = form === 'far', near = form === 'near', n = far ? 1 : 2, w = near ? 2 : 1, rim = far ? 'four' : near ? 'fluted' : 'plain', web = far ? 'four' : near ? 'plain' : 'thin';
  const thin = pts => far ? pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1) : pts, some = list => list.filter(([, small]) => !far || !small);
  const end = SPANS.at(-1).b, eye = q => { if (!far || q[2] > 15) boss(g, q, y, far ? 5 : near ? 14 : 8, near ? 8 : 3); };
  if (inward) {
    bar(g, thin(STILE), y, T, rim, near ? 2 : 1); eye(CREST); bar(g, thin(RAIL), y, T, rim, n); bar(g, thin(ARM), y, T - .004, near ? 'round' : far ? 'four' : 'plain', near ? 2 : 1);
    for (const [q] of some(HIGH)) bar(g, thin(q), y, WEB, web, w); LOBES_HIGH.forEach(eye);
    // The ledge that carries the slats: 22 mm in Rau, second bench.
    bar(g, under(SPANS[0].a, end, 28, 7, far ? 8 : near ? 48 : 24), y + inward * (T / 2 + .010), .024, 'four', 1);
  } else {
    // The slats run over it: its front lies behind them, with a flange 50 mm broad.
    const m = far ? 8 : near ? 48 : 26; bar(g, under(SPANS[0].a, end, 28, 7, m), y, .050, 'four', 1); bar(g, under(SPANS[0].a + 12, end - 4, 40, 20, m), y, .018, web, 1);
    bar(g, thin(STILE.filter(([, z]) => z < 440).map(([x, z, w]) => z > 380 ? [x - 6, z, w * .7] : [x, z, w])), y, T, rim, near ? 2 : 1); bar(g, thin(RAIL.slice(15)), y, .026, web, n);
  }
  bar(g, thin(FORE), y, T, rim, near ? 2 : 1);
  for (const [q] of some(LOW)) bar(g, thin(q), y, WEB + .002, web, w); LOBES_LOW.forEach(eye);
  if (!far) for (const q of FEET) bar(g, q, y, .040, web, w);
  // Feet: a ledge under each leg, a flat bar between them clear of the deck, and under each foot a flat plate 54 mm broad.
  const b = near ? .002 : 0, box = (lo, hi) => g.box(lo, hi, {bevel: b, step: 1});
  box([-.190, y - .021, .009], [-.098, y + .021, .022]); box([.188, y - .021, .009], [.304, y + .021, .022]);
  box([-.100, y - .012, .011], [.190, y + .012, .024]);
  for (const [x0, x1] of [[-.236, -.090], [.178, .330]]) box([x0, y - .027, 0], [x1, y + .027, .009]);
  // Heads of screws: inferred, and seen from near only.
  if (near) for (const x of [-.220, .317]) for (const s of [-1, 1]) g.at(place(x, y + s * .015, .009), () => g.turn([[.006, 0], [.006, .0006], [.0045, .0018], [0, .0022]], 10));
}

// Solved from 34 points of two benches (the bench's page): the photographer's eye 4.65 before it, 9.45 to its left, 1.55 up.
const N = -L / 2 + .018, FAR = L / 2 - .018;
export default {
  name: 'deck-bench', label: 'Deck bench of oak slats on black scrolled castings',
  evidence: 'Titanic: a bench end on the wreck, WHOI 1986; st0393, st0394, st0402 (11 April 1912). Olympic: W. Rau, 1911; sale of 1935, lot 4233', status: 'photograph',
  note: 'Pattern seen on Titanic, sizes measured on Olympic and scaled by the 7 ft 6 of 1935. Oak and painted brass by the sale list; the black is seen only as dark. Inferred: width of the three hidden boards of the seat, thickness of slats and thin bars, screws of the feet.',
  mount: 'floor', budget: 14000, wear: 1, material: IRON,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.6}, far: {with: {form: 'far'}, at: 10.5}},
  look: [0, -.5, .45],
  photos: [
    {file: 'found/stairs/rau-olympic-boat-deck.jpg', crop: [600, 2300, 1260, 2740], note: 'Olympic, 1911, W. Rau', light: 'day', points: [
      [.183, N, .449, 812, 2529], [.183, FAR, .449, 1187, 2433], [.007, N, .468, 746, 2519], [.007, FAR, .468, 1132, 2427], [.120, N, .516, 789, 2501], [.120, FAR, .516, 1168, 2409],
      [-.027, N, .137, 729, 2661], [-.027, FAR, .137, 1117, 2538], [-.027, 0, .137, 945, 2594], [.207, N, .239, 819, 2620], [.207, FAR, .239, 1191, 2505], [-.236, 0, .008, 872, 2642], [.324, 0, .008, 1064, 2646], [-.294, N, .757, 636, 2397], [-.294, FAR, .757, 1043, 2328]]},
    {file: 'found/deck-bench/whoi-1986-bench-frame.jpg', crop: [270, 95, 500, 335], note: 'Titanic, the wreck, 1986 (WHOI)', light: 'day'},
    {file: 'found/stairs/rau-olympic-boat-deck.jpg', crop: [1820, 2260, 2580, 2560], note: 'Olympic, 1911, from the front', light: 'day'},
    {file: 'evidence/video-every-picture/sources/st0394__commons.jpg', crop: [3180, 1050, 3499, 1476], note: 'Titanic, 11 April 1912', light: 'day'},
  ],

  draw(g, p) {
    const form = p.with.form;
    g.mat(IRON); casting(g, -L / 2 + T / 2, 1, form); casting(g, 0, 0, form); casting(g, L / 2 - T / 2, -1, form);
    g.mat(WOOD); for (const q of SPANS) slat(g, q, form);
  },
};
