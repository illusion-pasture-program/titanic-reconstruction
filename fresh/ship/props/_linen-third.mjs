// The linen of a third-class cabin: napkins opened to a fan in their glasses, towels by the
// basin, checked pillows with a frill, sheet and cover. Traced from Byron's picture of Olympic
// (BL24990/053, 992 x 1200) by the camera refitted to it. The picture gives every outline seen
// from the front; how far a fold stands out of the wall is inferred from its light and shade.
import {range, surface} from '../trades/lower-kit.mjs';

const LINEN = 'store/linen-white', mix = (a, b, t) => a + (b - a) * t, lerp = (p, q, t) => p.map((v, k) => mix(v, q[k], t)), clamp = v => Math.max(0, Math.min(1, v));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
// Along a line of points, by its number: 0 at the first, 1 at the last.
const along = (l, t) => { const u = clamp(t) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(u)); return lerp(l[i], l[i + 1], u - i); };

// --- napkins -----------------------------------------------------------------------
// Rays of a fan from the neck to its edge, in dots of the enlarged picture (2,160 to the metre
// at the glasses; the neck, `at`, one hundredth of a metre higher than read, to clear the rim of
// our glass), and how far out of the wall each ends, in mm from the middle of the glass.
// A fourth number marks a sharp fold; at the others the cloth bends softly. The folds make the
// panels light and dark by turns. `hood`: the half behind, and `over`, how much of each ray is
// turned over towards the front; `fan`: the half in front.
const DOTS = 2160;
const NAPKINS = {
  [-1]: {neck: [-.139, 1.494], at: [430, 458], lean: .002,
    hood: [[172, 432, -20], [88, 335, -36], [58, 235, -20], [112, 168, -34], [225, 122, -14], [318, 94, -34], [408, 66, -26, 1], [470, 56, -2], [548, 80, -20], [604, 168, -4, 1], [656, 262, -30], [622, 400, -34]],
    over: [.03, .03, .04, .10, .16, .10, .22, .36, .30, .34, .16, .03],
    fan: [[272, 545, 6], [196, 470, 22], [240, 335, 8, 1], [310, 270, 36, 1], [338, 160, -6, 1], [418, 116, 22], [516, 236, -2, 1], [546, 240, 34, 1], [596, 312, 2], [650, 384, 36, 1], [610, 462, 24], [542, 526, 34]],
    // Corners turned over: from the edge between two rays, back towards the neck.
    turned: [[[196, 470, 24], [240, 335, 8], [262, 402, 36]], [[540, 244, 32], [516, 236, 6], [436, 262, 26]]]},
  [1]: {neck: [.150, 1.496], at: [1058, 485], lean: .004,
    hood: [[720, 330, -36], [660, 212, -34], [735, 162, -40], [832, 134, -20], [960, 124, -30], [1092, 126, 0, 1], [1165, 158, -30, 1], [1252, 218, -10], [1352, 296, -26], [1440, 406, -6], [1404, 512, -24], [1350, 582, -8]],
    over: [.03, .05, .24, .30, .38, .16, .05, .30, .26, .36, .16, .03],
    fan: [[858, 572, 10], [836, 470, 26], [928, 288, 4, 1], [974, 258, 34, 1], [1052, 240, 22], [1108, 254, -4, 1], [1186, 292, 34, 1], [1244, 338, 24], [1326, 424, -2, 1], [1314, 505, 32, 1], [1282, 606, 6]],
    turned: [[[836, 470, 27], [928, 288, 5], [890, 402, 40]], [[1092, 126, 2], [1165, 158, -26], [1138, 256, 14]]]},
};
// One half: rays from the gathered neck. It rises in the glass, opens over its rim and hangs
// from there, the more the lower its edge lies. Both faces are drawn, 2 mm apart in the middle
// and joined at the edge: in one plane each would shade the other.
function half(g, q, rays, {neck, at, lean, over}, back, near) {
  const tips = rays.map(([a, b, d]) => [d / 1000, (a - at[0]) / DOTS, (at[1] - b) / DOTS]), n = tips.length - 1, cols = range(0, n, n * (near ? 3 : 1)), top = .74, rows = near ? back ? [0, .18, .38, .58, .69, .76, .86, 1] : [0, .14, .32, .54, .78, 1] : back ? [0, .40, top, 1] : [0, .40, 1], sharp = j => !!rays[j]?.[3];
  const one = (j, t) => {
    const [x, y, z] = tips[j], w = j / n - .5, long = Math.min(1, Math.hypot(y, z) / .12), fall = Math.max(0, .02 - z);
    const foot = (back ? -.005 : .005) + (j % 2 ? .004 : -.004);
    if (!back) { const p = t ** 1.1, arch = Math.sin(Math.PI * t); return [mix(foot, x, t ** 1.3) + .010 * arch * long + lean * t, w * .026 * (1 - t) + y * p, z * p + (fall * .30 + .008) * arch]; }
    // The hood rises to its edge as one sees it, bends round there and comes down before itself.
    const o = over[j], r = Math.min(1, t / top), p = r * (1.55 - .55 * r * r) / (1 + .02 * r), e = clamp((t - top) / (1 - top)), down = p * (1 - o * e ** 1.5);
    return [mix(foot, x, r ** 1.3) - .012 * Math.sin(Math.PI * r) * long + lean * r + Math.min(.022, .09 * o) * Math.sin(e * 2.2), w * .026 * (1 - r) + y * Math.min(1, down), z * Math.min(1, down) + (fall * .30 + .006) * Math.sin(Math.PI * r)]; };
  // Across, a smooth line through the rays, broken at the sharp ones.
  const ray = (c, t) => { const i = Math.min(n - 1, Math.floor(c)), k = c - i, b = one(i, t), d = one(i + 1, t); if (!k) return b; if (k === 1) return d; const a = i && !sharp(i) ? one(i - 1, t) : null, e = i < n - 1 && !sharp(i + 1) ? one(i + 2, t) : null, k2 = k * k, k3 = k2 * k;
    return b.map((v, m) => { const w = d[m], s = a ? (w - a[m]) / 2 : w - v, r = e ? (e[m] - v) / 2 : w - v; return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * s + (3 * k2 - 2 * k3) * w + (k3 - k2) * r; }); };
  for (const face of [1, -1]) g.loft(rows.map((t, j) => cols.map((c, i) => { const v = ray(c, t), edge = i === 0 || i === cols.length - 1 || j === rows.length - 1; return [q + v[0] + (edge ? 0 : face * .001), neck[0] + v[1], neck[1] + v[2]]; })), {flip: face < 0, creaseRow: back && !near ? [2] : [], creaseCol: cols.flatMap((c, i) => Number.isInteger(c) && sharp(c) ? [i] : [])});
}
// `q`: the middle of the glass, out of the wall; `foot`: where the cloth stands in it.
export function napkin(g, k, q, foot, near) {
  const N = NAPKINS[k], n = near ? 14 : 8; g.mat(LINEN);
  // In the glass: gathered into folds as sharp as those above.
  const mid = k * .145, stem = (near ? [[0, .014], [.12, .021], [.5, .020], [.8, .017], [1, .014]] : [[0, .020], [1, .015]]).map(([t, r]) => Array.from({length: n}, (_, i) => { const a = i / n * 2 * Math.PI, e = r * (i % 2 ? 1 : .62); return [q + e * Math.cos(a), mix(mid, N.neck[0], t) + e * Math.sin(a), mix(foot, N.neck[1] + .004, t)]; }));
  g.loft(stem, {closeU: true, creaseCol: range(0, n - 1, n - 1)});
  half(g, q, N.hood, N, true, near); half(g, q, N.fan, N, false, near);
  for (const t of N.turned) { const [a, b, c] = t.map(([u, v, d]) => [q + d / 1000 + N.lean + .003, N.neck[0] + (u - N.at[0]) / DOTS, N.neck[1] + (N.at[1] - v) / DOTS]), e = lerp(a, b, .5); e[0] += .006;
    for (const [p, r] of [[a, e], [e, b]]) for (const [P, o] of [[[p, r, c], .0015], [[p, c, r], 0]]) leaf(g, P.map(([x, y, z]) => [x + o, y, z])); }
}
// One flat face, turned to the room or away from it by the order of its corners.
function leaf(g, P) { const [u, v] = [1, 2].map(i => P[i].map((q, k) => q - P[0][k])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); g.tri(...P.map(p => g.vertex(p, n.map(q => q / l), [p[1], p[2]]))); }
// From afar: the outline of both halves with every other fold, one sheet each.
export function napkinFar(g, k, q) {
  const N = NAPKINS[k]; g.mat(LINEN);
  const tip = ([a, b, d]) => [q + d / 1000, N.neck[0] + (a - N.at[0]) / DOTS, N.neck[1] + (N.at[1] - b) / DOTS], pick = (l, n) => range(0, l.length - 1, n).map(i => l[Math.round(i)]);
  for (const [l, n] of [[N.hood, 7], [N.fan, 6]]) { const t = pick(l, n).map(tip); g.loft([t.map((_, i) => [q + (i % 2 ? .006 : -.006), N.neck[0] + (i / n - .5) * .03, N.neck[1]]), t], {creaseCol: range(0, n, n)}); }
  g.loft([[-.014, .014], [-.020, .020]].map(([a, b], j) => [[q, k * .145 + a, 1.425 + j * .064], [q + .018, k * .145, 1.425 + j * .064], [q, k * .145 + b, 1.425 + j * .064]]));
}

// --- towels ------------------------------------------------------------------------
// Each hangs double from one point at the edge of the board. y and z of its edges, from the top
// down, read at .04 from the wall: the side at the basin, the side in the room, the lower edge of
// the front half and that of the half behind, from the basin outwards. Where the basin hides an
// edge it goes straight on: inferred. The two are not alike.
const TOWELS = {
  [-1]: {inner: [[-.241, 1.088], [-.233, 1.016], [-.219, .902], [-.213, .800], [-.211, .69], [-.190, .575], [-.180, .458]], outer: [[-.246, 1.088], [-.252, 1.022], [-.276, .913], [-.306, .786], [-.332, .675], [-.346, .568], [-.345, .505]],
    hem: [[-.180, .458], [-.225, .462], [-.277, .487], [-.312, .490], [-.345, .505]], foot: [[-.168, .373], [-.225, .405], [-.281, .442], [-.322, .470], [-.351, .495]], folds: [[.18, .20, 1], [.58, .20, .85], [.90, .12, .7]]},
  [1]: {inner: [[.250, 1.084], [.243, .970], [.236, .846], [.226, .777], [.216, .69], [.212, .590], [.218, .482]], outer: [[.256, 1.084], [.279, 1.002], [.323, .878], [.350, .780], [.370, .700], [.386, .640], [.401, .590]],
    hem: [[.218, .482], [.262, .488], [.300, .520], [.345, .556], [.401, .590]], foot: [[.187, .445], [.262, .357], [.296, .386], [.336, .396], [.386, .500]], folds: [[.36, .36, .9], [.88, .16, .7]]},
};
function cloth(k, foot, x0, deep) {
  const T = TOWELS[k], end = foot ? T.foot : T.hem, a1 = T.inner.at(-1), b1 = T.outer.at(-1);
  return (u, t) => {
    const a = along(T.inner, t), b = along(T.outer, t), p = lerp(a, b, u), e = along(end, u), s = foot ? smooth((t - .55) / .45) : smooth((t - .70) / .30), c = lerp(a1, b1, u); p[0] += (e[0] - c[0]) * s; p[1] += (e[1] - c[1]) * s;
    // Folds round in front, with a narrow groove between them; they run a little aslant and open
    // downwards. At the top all is one bunch.
    let out = 0; for (const [m, w, h] of T.folds) { const d = (u - m + .03 * (.6 - t)) / w; out = Math.max(out, h * Math.max(0, 1 - d * d) ** .7); }
    return [mix(.023, x0 + deep * out * mix(.55, 1, smooth(t * 1.6)) + .004 * (1 - t) ** 3 + .002 * t * Math.sin(u * 9 + t * 5 + k), smooth(t * 14)), p[0], p[1]];
  };
}
export function towel(g, k, near) {
  const F = cloth(k, false, .033, .026), B = cloth(k, true, .024, .009), n = near ? 20 : 9, turn = k < 0; g.mat(LINEN);
  const lay = (P, us, ts, flip) => g.loft(ts.map(t => us.map(u => P(u, t))), {flip});
  // Rows run down, columns outwards: on the right hand that looks at the wall, on the left into the room.
  lay(F, range(0, 1, n), near ? [0, .06, .14, .24, .35, .46, .57, .68, .78, .87, .94, 1] : [0, .12, .32, .55, .78, 1], !turn);
  lay(B, range(0, 1, near ? 8 : 4), near ? range(0, 1, 6) : [0, .4, .75, 1], turn);
  // The half behind, where it comes out below, and the hem of the front half that closes on it.
  lay((u, t) => { const p = B(u, t); return [p[0] + .0015 * (1 - (t - .8) / .2), p[1], p[2]]; }, range(0, 1, near ? 12 : 4), near ? [.80, .87, .94, 1] : [.80, 1], !turn);
  if (near) { const e = range(0, 1, 20); g.loft([e.map(u => F(u, 1)), e.map(u => { const p = F(u, 1); return [p[0] - .003, p[1], p[2] + .001]; })], {flip: !turn}); }
}
export function towelFar(g, k) { const B = cloth(k, true, .030, .012); g.mat(LINEN); g.loft([0, .5, 1].map(t => [0, .5, 1].map(u => B(u, t))), {flip: k > 0}); }

// --- the bed --------------------------------------------------------------------------
// x from the head, y from the wall, z over the foot of the board, which is .242 high. Read at
// the upper edge of the board: the sheet comes out from under the pillow at .37 to .40 and ends
// on the cover at .58 to .60; the pillow stands .38 high at its crest, its corner over the board.
// The beds are crowned: over the upper board the sheet is seen to stand up by .07.
const BED = .222, SHEET = [.395, .595], CROWN = [.036, .078];
const PIL = {x: .212, y: .306, a: .196, b: .284, seam: .256, frill: .025};
const crown = t => Math.sin(Math.PI * clamp(t / .556)) ** .55, swell = (x, up) => CROWN[up] * mix(1, .45, smooth((x - .55) / .9)); // towards the foot, outside the picture: inferred
// Height of a pillow over its seam, -1 to 1 along and across. A head's dent, off the middle, and
// feathers that have gone to the ends; the two of a pair are not alike.
const puff = (a, b, up) => { const e = 1 - Math.abs(a) ** 2.6, f = 1 - Math.abs(b) ** (b < 0 ? 5 : 2.8), q = Math.max(0, e * f) ** .5, s = up ? 1 : -1;
  return q * ((up ? .132 : .112) - .026 * Math.exp(-((a - .15) ** 2) / .22 - ((b + s * .12) ** 2) / .16) + .008 * Math.sin(b * 4.1 + s) * (1 - a * .4) + .007 * Math.sin(a * 5 + b * 3 * s)); };
// Creases run in from the corners, where the case is gathered to its frill.
const crease = (a, b, fine) => { let h = 0; for (const [i, j] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { const u = i - a, v = j - b, d = Math.hypot(u, v), t = Math.atan2(v * j, u * i); h += Math.sin(t * 14 + i + j * 2) * Math.max(0, 1 - d / 1.15) * Math.min(1, d * 4) * Math.min(1, 6 * (1 - Math.max(Math.abs(a), Math.abs(b)))); } return h * (fine ? .0075 : .004); };
// The seam: drawn in between the corners. It rests on the edge of the board, its corner at the
// head stands up over it, and against the wall it leans up.
const seam = (a, b) => [PIL.x + PIL.a * a * (1 - .05 * (1 - b * b)), PIL.y + PIL.b * b * (1 - .035 * (1 - a * a)), PIL.seam + .046 * ((1 - a) / 2) ** 2.5 * ((1 + b) / 2) ** 3 + .034 * ((1 - b) / 2) ** 2 - .014 * (a + 1) / 2];
export const pillowTop = (x, y, up) => { const a = (x - PIL.x) / PIL.a, b = (y - PIL.y) / PIL.b; return Math.abs(a) >= 1 || Math.abs(b) >= 1 ? 0 : seam(a, b)[2] + puff(a, b, up); };
export function pillow(g, z, up, near) {
  const w = 2 * PIL.a, d = 2 * PIL.b, ab = (s, t) => [Math.max(-1, Math.min(1, s / w * 2 - 1)), Math.max(-1, Math.min(1, t / d * 2 - 1))];
  surface(g, 'check', (s, t) => { const [a, b] = ab(s, t), p = seam(a, b); return [p[0], p[1], z + p[2] + puff(a, b, up) + crease(a, b, near)]; }, w, d, near ? 22 : 8, near ? 28 : 10);
  surface(g, 'check', (s, t) => { const [a, b] = ab(s, t), p = seam(a, b), q = Math.max(0, (1 - a ** 4) * (1 - b ** 4)) ** .5; return [p[0], p[1], z + p[2] - .045 * q]; }, w, d, near ? 6 : 3, near ? 6 : 3, {flip: true});
  // The frill, round the head and the two ends: gathered, so its outer edge runs in waves.
  // The side towards the foot lies under the sheet.
  const path = [[1, -1], [-1, -1], [-1, 1], [1, 1]], len = [w, d, w];
  path.slice(0, 3).forEach((p, i) => {
    const q = path[i + 1], out = i === 0 ? [0, -1] : i === 1 ? [-1, 0] : [0, 1], L = len[i], wave = near ? .044 : .080;
    for (const k of [1, -1]) surface(g, 'check', (s, t) => {
      const c = s / L, [a, b] = [mix(p[0], q[0], c), mix(p[1], q[1], c)], o = seam(a, b), v = t / PIL.frill, e = Math.sin(s / wave * 2 * Math.PI + i) * (near ? 1 : .8), corner = Math.max(0, 1 - Math.min(s, L - s) / .035), more = corner * (c < .5 ? -1 : 1), side = [q[0] - p[0], q[1] - p[1]].map(n => Math.sign(n));
      const less = smooth((1.02 - a) / .35), r = t * mix(.05, 1, less);
      return [Math.max(.016, o[0] + out[0] * r + side[0] * more * r * less), Math.max(.018, o[1] + out[1] * r + side[1] * more * r), z + o[2] + (.0045 * e + .003) * v * less + k * .0012 * (1 - v)];
    }, L, PIL.frill, Math.round(L / (near ? .0075 : .040)), 1, {flip: k < 0, from: [0, .01]});
  });
}

// Sheet and cover. `hand` tells the two upper berths of the picture apart: on its left (1) the
// sheet ends at .60 and the cover lies rumpled before it, on its right (-1) the sheet is still
// seen at .69, where the picture ends.
export function covers(g, z, L, Y, up, hand, near) {
  const messy = up && hand > 0, front = Y - .026, W = .556, edge = t => { const v = t / W; return messy ? SHEET[1] + .005 + .045 * smooth(v * 1.15) : up ? .70 + .02 * v : SHEET[1] + .014 * Math.sin(v * 5) - .012 * v; };
  const tuck = t => -.045 * Math.max(0, 1 - t / .024) ** 2 - .05 * Math.max(0, 1 - (W - t) / .05) ** 2;
  const bed = (x, t) => BED + swell(x, up) * crown(t) + .006 * Math.sin(x * 7 + up * 2 + t * 5) * crown(t);
  // The rumples of the cover in the upper berth on the left.
  const lump = (x, t) => messy ? crown(t) * Math.exp(-(((x - .86) / .20) ** 2)) * (.012 + .013 * Math.sin(x * 33 + t * 15) + .006 * Math.sin(x * 19 - t * 34)) : 0;
  const fold = (x, t) => .004 * Math.sin(x * 23 - t * 9 + up) * crown(t) + (near ? .0022 * Math.sin(x * 47 + t * 21) * crown(t) : 0), x0 = .55;
  surface(g, 'counterpane', (s, t) => { const x = x0 + s; return [x, front - t, z + bed(x, t) + lump(x, t) + fold(x, t) + tuck(t)]; }, L - .025 - x0, W, near ? 26 : 11, near ? 14 : 7, {flip: true, from: [.1 + up * .2, .05]});
  // The sheet: up over the foot of the pillow, flat over the bed, its edge a soft roll on the cover.
  const nx = near ? 16 : 6, ny = near ? 18 : 7, roll = .010;
  const S = (v, t) => { const w = clamp(t / W), a = SHEET[0] + .004 * Math.sin(w * 6) - .022 * Math.sin(Math.PI * w), b = edge(t), x = mix(a, b, v), e = clamp((b - x) / .012), low = z + bed(x, t) + lump(x, t) + fold(x, t) + tuck(t) + .003, lie = roll * Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)), over = pillowTop(x, front - t, up);
    // Two slack creases aslant, as on the lower berth at the right.
    const slack = (.0045 * Math.exp(-(((x - .47 - .22 * t) / .018) ** 2)) - .003 * Math.exp(-(((x - .53 + .10 * t) / .02) ** 2))) * crown(t);
    return [x, front - t, Math.max(low + lie + slack, z + over + .004 * (over > 0))]; };
  surface(g, LINEN, (s, t) => S(s, t), 1, W, nx, ny, {flip: true});
}
export function bedFar(g, z, L, Y, up, hand) {
  const f = Y - .026, end = up ? hand > 0 ? .625 : .71 : SHEET[1], H = (x, t) => z + BED + .008 + swell(x, up) * crown(t);
  surface(g, LINEN, (s, t) => [SHEET[0] - .02 + s, f - t, H(SHEET[0] + s, t) + .004], end - SHEET[0] + .02, .555, 1, 2, {flip: true});
  surface(g, 'counterpane', (s, t) => [end + s, f - t, H(end + s, t)], L - .02 - end, .555, 1, 2, {flip: true, from: [0, 0]});
  const w = 2 * PIL.a, d = 2 * PIL.b; surface(g, 'check', (s, t) => { const a = s / w * 2 - 1, b = t / d * 2 - 1, p = seam(a, b); return [p[0] + PIL.frill * .5 * Math.min(0, a), p[1] + PIL.frill * .7 * Math.max(0, b), z + p[2] + 1.05 * puff(a, b, up)]; }, w, d, 2, 2);
}
