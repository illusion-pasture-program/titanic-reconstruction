// Basins that hang on a wall: a slab with an oval bowl under it, its taps, its waste, and the stays or
// legs that carry it. The marble stand of the private bathrooms (H1530), one place of the marble range in
// a public lavatory (H1509), both Olympic, and one of the dark range of the plain washplaces (Lapland).
// Axes: x out of the wall, y to the right of whoever faces it, z up. Origin on the floor at the wall.
import {both, range} from '../trades/lower-kit.mjs';
import {oval, lathe, pipe, sides, clip, leverTap, leverTurns, wasteKnob, wasteLifts, outlet, wheel, wheelTurns, WARE, PLATE, GUN, PAINT, VOID} from './_sanitary.mjs';
import {board} from './_first-joinery.mjs';

// A plate cut to `ring` in the plane of x and z, given clockwise as seen from the right, from y0 to y1.
function cheek(g, ring, y0, y1) {
  const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) ring = [...ring].reverse();
  g.fill(ring, ([x, z]) => [x, y0, z], {step: 9}); g.fill(ring, ([x, z]) => [x, y1, z], {step: 9, flip: true});
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; g.quad([p[0], y1, p[1]], [q[0] - p[0], 0, q[1] - p[1]], [0, y0 - y1, 0], {step: 9}); });
}

// Points where rays from c, at the angles A, meet a rectangle.
const box4 = (c, [x0, y0, x1, y1], A) => A.map(t => { const u = Math.cos(t), v = Math.sin(t), k = Math.min(u > 1e-9 ? (x1 - c[0]) / u : u < -1e-9 ? (x0 - c[0]) / u : 1e9, v > 1e-9 ? (y1 - c[1]) / v : v < -1e-9 ? (y0 - c[1]) / v : 1e9); return [c[0] + u * k, c[1] + v * k]; });
const turn = t => (t + 2 * Math.PI) % (2 * Math.PI);

// The slab: its top with a hole and, `sunk`, a field let in 3 mm so that water stays on it; the front
// edge and both ends rounded (`nose` their radius). Then the bowl under it, seen from both sides.
export function slab(g, form, {x1, w, z, t, stone, hole: H, nose = .010, sunk = .003, field = .040, deep = .165, bowl = WARE}) {
  const near = form === 'near', far = form === 'far', n = near ? 40 : far ? 12 : 24, c = [H.x, 0], x0 = .002, R = [x0, -w, x1, w], corners = [[x0, -w], [x1, -w], [x1, w], [x0, w]].map(p => turn(Math.atan2(p[1], p[0] - c[0])));
  const A = [...Array.from({length: n}, (_, i) => i / n * 2 * Math.PI).filter(q => corners.every(s => Math.abs(s - q) > Math.PI / n * .6)), ...corners].sort((a, b) => a - b), N = A.length, by = (d, h) => box4(c, [x0, -w + d, x1 - d, w - d], A).map(p => [...p, h]), inn = (d, h) => A.map(q => { const r = 1 / Math.hypot(Math.cos(q) / (H.a + d), Math.sin(q) / (H.b + d)); return [c[0] + r * Math.cos(q), r * Math.sin(q), h]; });
  g.mat(stone); const flat = rows => g.loft(rows, {closeU: true, creaseRow: range(1, rows.length - 1, rows.length - 2), uv: (i, j) => { const p = rows[i][j % N]; return [p[1], p[0] + (z - p[2])]; }});
  const top = far ? [by(0, z), inn(0, z)] : [by(nose, z), by(field - .004, z), by(field, z - sunk), inn(.008, z - sunk), inn(.002, z - sunk - .003), inn(0, z - sunk - .010), inn(0, z - t)]; flat(top);
  if (!far) { const q = near ? 5 : 2, edge = Array.from({length: q + 1}, (_, i) => { const a = i / q * Math.PI / 2; return by(nose * (1 - Math.sin(a)), z - nose + nose * Math.cos(a)); }).reverse(); g.loft([by(0, z - t), ...edge], {closeU: true, creaseCol: corners.map(s => A.indexOf(s)).flatMap(i => i ? [i] : [0, N])}); g.loft([inn(0, z - t), by(0, z - t)], {closeU: true}); }
  else g.box([x0, -w, z - t], [x1, w, z], {bevel: 0, skip: '+z-z'});
  // The bowl. Its rim is clamped up under the stone.
  const zb = z - deep, cx = H.x - .012, e = (k, h, m = n) => oval(H.x + (cx - H.x) * (1 - k), 0, H.a * k, H.b * k, h, m), rz = far ? z - .001 : z - t + .001;
  g.mat(bowl); const m = near ? 36 : far ? 10 : 20, prof = [[1.02, rz], [.985, rz - .030], [.90, z - deep * .58], [.74, z - deep * .80], [.50, z - deep * .94], [.28, zb], [.10, zb - .002]].map(([k, h]) => e(k, h, m)), end = Array.from({length: m}, () => [cx, 0, zb - .003]);
  g.loft([...(far ? [prof[0], prof[2], prof[4]] : prof), end], {closeU: true, both: far});
  if (!far) g.loft([[...end].map(([x, y, h]) => [x, y, h - .012]), e(.30, zb - .012, m), e(.54, z - deep * .94 - .010, m), e(.79, z - deep * .80 - .009, m), e(.95, z - deep * .58 - .006, m), e(1.04, rz - .030, m), e(1.10, rz - .003, m)], {closeU: true});
  outlet(g, [cx, 0, zb + .001], .021, form, {metal: stone.includes('marble') ? PLATE : GUN});
  // Four upright slots, the overflow, in the back of the bowl (the basin 87/0159).
  if (!far) { g.mat(VOID); for (const i of [-1.5, -.5, .5, 1.5]) { const y = i * .012, k = Math.sqrt(1 - (y / H.b) ** 2), at = (kk, h) => H.x + (cx - H.x) * (1 - kk) - H.a * Math.sqrt(kk ** 2 - (y / H.b) ** 2) + .0012, zt = rz - .036, zl = zt - .026; g.quad([at(.965, zt), y - .0026, zt], [0, .0052, 0], [at(.93, zl) - at(.965, zt), 0, zl - zt], {step: 9, back: true}); } }
  return [cx, zb - .013];
}
// The waste of a basin: down, round the bend, over, and through the deck. Its foot is a joint.
const BORE = .021;
export const foot = (x, k, w = .125) => [x, k * w, 0];
export function wasteAway(g, form, [x, z], to, metal = PLATE) {
  const r = BORE, k = Math.sign(to[1]), y1 = k * r * 2.6, low = z - .175, up = z - .085; g.mat(metal); if (form !== 'far') lathe(g, [x, 0, z - .045], [0, 0, 1], [[r, 0], [r * 1.5, .002], [r * 1.5, .018], [r * 1.2, .022], [r * 1.2, .046]], sides(form, 8, 8));
  g.mat(PAINT); const y2 = to[1]; pipe(g, [[x, 0, z - .03], [x, 0, low], [x, (y1 + 0) , low], [x, y1, up], [x, y2, up], [x, y2, 0]], r, form, {n: sides(form, 14, 8, 3)});
  if (form !== 'far') { g.mat(metal); lathe(g, [x, y1 / 2, low - r - .010], [0, 0, 1], [[.0005, 0], [.012, .001], [.012, .012]], sides(form, 6, 6)); g.mat(PAINT); lathe(g, [x, y2, 0], [0, 0, 1], [[r * 1.9, 0], [r * 1.9, .004], [r * 1.05, .008]], sides(form, 18, 9)); }
}
// The two supplies of a basin, from its taps down behind the bowl. Hot on the left hand.
export const supplies = (y, x = .040, z = .45) => ({fh: [x, -y, z], fc: [x, y, z]});
function feeds(g, form, J, tx, zt) {
  for (const [x, y, z] of Object.values(J)) { g.mat(PAINT); pipe(g, [[tx, y, zt], [tx, y, zt - .10], [x, y, zt - .15], [x, y, z]], .0115, form, {n: sides(form, 12, 7, 3)}); clip(g, [x, y, z + .06], .0115, 'z', form); }
}
// A white screw head of brass, sunk: marble was held by them (H1530).
const screw = (g, form, p, d = [1, 0, 0]) => { if (form !== 'far') { g.mat(PLATE); lathe(g, p, d, [[.0065, 0], [.0055, .0018], [.0005, .0024]], form === 'near' ? 12 : 6); } };

// ---------------------------------------------------------------- the stand of a private bathroom
const SW = .38, SD = .530, ST = .800, SY = .125, SJ = supplies(SY), SF = foot(.265, 1);
export const suite = {
  name: 'wash-stand-suite', label: 'Marble washstand of a private bathroom', status: 'sister', ship: 'Olympic', mount: 'floor',
  evidence: 'Harland & Wolff H1530 (Olympic, bathroom of a suite); the basin 87/0159 raised from the wreck, marked Doulton & Co., Lambeth, London (titanic-references/other/gaps-wash/basin.jpg)',
  note: 'Seen in H1530: slab, apron with cut ends on two stays, marble back with pilasters, two shelves and a mirror, spout with a knob between two taps with white levers, soap dish, sponge tray, tumbler holder, towel rail, white waste pipe through the deck. Overflow slots from 87/0159. Width .76 as H1509; the other sizes by proportion.',
  budget: 7600, wear: 0, solid: true, material: 'store/marble-white', options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 1.2, budget: 22000}, far: {with: {form: 'far'}, at: 6, budget: 1300}},
  joints: {...SJ, waste: SF, tumbler: [.085, .215, 1.095]}, look: [.25, 0, 1.0],
  moving: {hot: leverTurns([.085, -SY, ST], -1), cold: leverTurns([.085, SY, ST], 1), waste: wasteLifts(.020)},
  photos: [{file: 'harland-wolff/H1530.jpg', crop: [20, 420, 560, 1200], note: 'Olympic, H1530', light: 'day'}, {file: 'other/gaps-wash/basin.jpg', note: 'Titanic, 87/0159', light: 'day'}],
  draw(g, p) {
    const {form} = p.with, far = form === 'far', near = form === 'near', S = 'store/marble-white', w = SW, z = ST, t = .030, n = sides(form, 16, 8, 4); g.step = 9;
    const out = slab(g, form, {x1: SD, w, z, t, stone: S, nose: .012, hole: {x: .310, a: .150, b: .205}});
    // Apron: a front with cut-out ends, two sides, on two raking stays.
    g.mat(S); const a = z - t, h = .150, cut = [[-w + .012, a], [-w + .012, a - h], [-w + .085, a - h], [-w + .095, a - h + .012], [-w + .118, a - h + .040], [-w + .135, a - h + .048], [w - .135, a - h + .048], [w - .118, a - h + .040], [w - .095, a - h + .012], [w - .085, a - h], [w - .012, a - h], [w - .012, a]];
    board(g, far ? [cut[0], cut[1], cut[2], cut[5], cut[6], cut[9], cut[10], cut[11]] : cut, SD - .040, SD - .016, {back: true}); both(k => cheek(g, [[.004, a], [.004, a - h], [SD - .040, a - h], [SD - .040, a]], ...(k > 0 ? [w - .034, w - .012] : [-w + .012, -w + .034])));
    g.mat(PLATE); both(k => { const y = k * (w - .075); g.tube([[.006, y, .335], [SD - .060, y, a - .045], [SD - .060, y, a - .002]], .0095, n, {caps: true}); if (!far) { g.box([.0, y - .022, .295], [.007, y + .022, .375], {bevel: .002}); screw(g, form, [.007, y, .309]); screw(g, form, [.007, y, .361]); } });
    // Back: a painted board, the marble on it, two pilasters, a shelf, the glass, a cornice.
    const X = .022, b = .300, pw = .060, z1 = z + .375, z2 = z1 + .055, z3 = z2 + .375, z4 = z3 + .060; g.mat('store/gloss-white'); g.box([0, -w + .010, z], [.010, w - .010, z4 + .075], {bevel: far ? 0 : .003, skip: '-x-z'});
    // The marble behind has corners of its own between the pilasters: the light is kept at corners, and those behind a pilaster are dark.
    g.mat(S); { const v = b - .050; for (const [lo, hi] of [[z, z1 - .012], [z1 + .010, z2]]) g.quad([X, -v, lo], [0, 2 * v, 0], [0, 0, hi - lo], {step: far ? 9 : near ? .05 : .09}); } g.box([.010, -b, z3], [X, b, z4], {bevel: 0, skip: '-x'}); { const top = far ? 2 : near ? 12 : 6, crest = [[-b, z4], [b, z4], [b, z4 + .034], [b - .055, z4 + .034], ...range(b - .062, -b + .062, top).map(y => [y, z4 + .026 + .036 * Math.cos(y / b * 1.45)]), [-b + .055, z4 + .034], [-b, z4 + .034]]; board(g, crest, .010, X); }
    both(k => { const y = k * (b - pw / 2 + .012); g.mat(S); g.box([.010, y - pw / 2, z + .030], [X + .020, y + pw / 2, z1 - .030], {bevel: far ? 0 : .003, skip: '-x'}); g.box([.010, y - pw / 2, z1 + .012], [X + .016, y + pw / 2, z3 + .02], {bevel: far ? 0 : .003, skip: '-x'}); if (!far) { g.box([.010, y - pw / 2 - .012, z], [X + .034, y + pw / 2 + .012, z + .022], {bevel: .005, skip: '-x-z'}); g.box([.010, y - pw / 2 - .006, z + .022], [X + .026, y + pw / 2 + .006, z + .032], {bevel: .003, skip: '-x'}); g.box([.010, y - pw / 2 - .006, z1 - .034], [X + .026, y + pw / 2 + .006, z1 - .012], {bevel: .004, skip: '-x'}); } });
    const shelf = (zz, y, d, th) => { g.mat(S); if (far) return g.box([.010, -y, zz - th], [d, y, zz], {bevel: 0, skip: '-x'}); const h = th * .52; g.box([.010, -y, zz - h], [d, y, zz], {bevel: near ? .0045 : .003, skip: '-x'}); g.box([.010, -y + .012, zz - th], [d - .012, y - .012, zz - h], {bevel: near ? .004 : 0, skip: '-x+z'}); };
    shelf(z1 + .010, b + .060, .125, .022); shelf(z4 + .004, b + .055, .095, .026);
    g.mat('store/mirror'); const m = b - pw + .010; if (near) { g.quad([X + .003, -m + .018, z2 + .018], [0, 2 * m - .036, 0], [0, 0, z3 - z2 - .036], {step: 9}); for (const [q, u, v] of [[[X, -m, z2], [0, 2 * m, 0], 1], [[X, -m, z3], [0, 2 * m, 0], -1]]) g.loft([[q, [q[0], q[1] + 2 * m, q[2]]], [[X + .003, -m + .018, q[2] + v * .018], [X + .003, m - .018, q[2] + v * .018]]], {flip: v < 0}); both(k => g.loft([[[X, k * m, z2], [X, k * m, z3]], [[X + .003, k * (m - .018), z2 + .018], [X + .003, k * (m - .018), z3 - .018]]], {flip: k < 0})); } else g.quad([X + .002, -m, z2], [0, 2 * m, 0], [0, 0, z3 - z2], {step: 9});
    both(k => { screw(g, form, [X, k * .150, z1 - .040]); screw(g, form, [X, k * .150, z4 - .015]); });
    // Spout with the knob of the waste, and two taps.
    const sx = .085; g.mat(PLATE); lathe(g, [sx, 0, z], [0, 0, 1], far ? [[.028, 0], [.022, .04], [.0005, .045]] : [[.036, 0], [.036, .005], [.030, .010], [.032, .024], [.029, .034], [.018, .040], [.011, .043], [.010, .048], [.0005, .048]], sides(form, 24, 11)); g.tube([[sx + .018, 0, z + .022], [sx + .060, 0, z + .024], [sx + .085, 0, z + .014], [sx + .092, 0, z - .006]], t => .013 - .002 * t, n, {caps: true});
    p.move('waste', () => { g.mat(PLATE); lathe(g, [sx, 0, z + .046], [0, 0, 1], far ? [[.011, 0], [.011, .036], [.0005, .038]] : [[.006, 0], [.006, .010], [.008, .013], [.0065, .018], [.0115, .026], [.0125, .031], [.0095, .038], [.0005, .041]], n); });
    leverTap(g, p, 'hot', [sx, -SY, z], -1, form, {nose: 0}); leverTap(g, p, 'cold', [sx, SY, z], 1, form, {nose: 0});
    // On the marble: a soap dish, a wire tray for the sponge, a holder with its tumbler.
    const dish = z + .215; g.mat(PLATE); lathe(g, [X, -.165, dish], [1, 0, 0], [[.017, 0], [.016, .004], [.007, .010], [.0065, .026]], n); lathe(g, [X + .055, -.165, dish + .006], [0, 0, 1], [[.0005, -.012], [.020, -.010], [.046, .002], [.056, .016], [.053, .0165], [.044, .006], [.0005, -.004]], sides(form, 22, 11, 5));
    if (!far) { for (const [xx, zz] of [[X + .004, dish + .035], [X + .060, dish + .015]]) g.tube([[xx, -.070, zz], [xx, .070, zz]], .0022, near ? 6 : 4); for (const y of range(-.070, .070, near ? 10 : 5)) g.tube([[X + .004, y, dish + .035], [X + .012, y, dish + .012], [X + .056, y, dish + .008], [X + .060, y, dish + .015]], .0016, near ? 5 : 3); both(k => lathe(g, [X, k * .055, dish + .035], [1, 0, 0], [[.009, 0], [.008, .004], [.0005, .007]], near ? 10 : 6)); }
    g.mat(PLATE); lathe(g, [X, .190, dish - .01], [1, 0, 0], [[.017, 0], [.016, .004], [.007, .010], [.0065, .026]], n); if (!far) { for (const [r, zz] of [[.034, dish + .022], [.028, dish - .012]]) g.tube(Array.from({length: near ? 21 : 11}, (_, i, q = i / (near ? 20 : 10) * 2 * Math.PI) => [X + .060 + r * Math.cos(q), .190 + r * Math.sin(q), zz]), .0024, near ? 6 : 4); for (const q of [.8, 2.4, 3.9, 5.5]) g.tube([[X + .060 + .028 * Math.cos(q), .190 + .028 * Math.sin(q), dish - .012], [X + .060 + .034 * Math.cos(q), .190 + .034 * Math.sin(q), dish + .022]], .0018, 4); g.mat('store/glass-blown'); lathe(g, [X + .060, .190, dish - .010], [0, 0, 1], [[.0005, 0], [.026, 0], [.032, .090], [.0305, .090], [.0245, .006], [.0005, .005]], near ? 24 : 12); }
    // Towel rail on the left side of the slab.
    g.mat(PLATE); const rx = [.090, .400], ry = -w - .060, rz = z - .070; g.tube([[rx[0] - .02, ry, rz], [rx[1] + .02, ry, rz]], .0095, n, {caps: true}); for (const x of rx) { lathe(g, [x, -w + .012, rz], [0, -1, 0], [[.018, 0], [.018, .004], [.0075, .010], [.007, .040], [.0135, .055], [.0145, .062], [.0145, .074], [.0005, .086]], n); }
    if (!far) for (const x of [rx[0] - .02, rx[1] + .02]) lathe(g, [x - .008, ry, rz], [1, 0, 0], [[.0005, 0], [.013, .003], [.013, .013], [.0005, .016]], n);
    feeds(g, form, SJ, sx, z - t); wasteAway(g, form, out, SF);
  },
};

// ---------------------------------------------------------------- one place of the range in a lavatory
const RW = .40, RD = .560, RT = .780, RY = .115, RJ = supplies(RY), RF = foot(.290, 1);
export const place1 = {
  name: 'basin-range', label: 'Marble basin of a public lavatory', status: 'sister', ship: 'Olympic', mount: 'floor',
  evidence: 'Harland & Wolff H1509 (Olympic, first-class lavatory): a range of marble with a basin every .80 m; the basin 87/0159 of the wreck',
  note: 'Seen: slab, back .20 high, apron of rosettes and flutes, two taps with dark levers and a waste knob between, soap shell, white waste through the deck. One place of the range: the plans of this ship set the basins singly. The brackets that carry it are not seen in H1509 and are inferred. Plain apron for the second class, inferred.',
  budget: 5600, wear: 0, solid: true, material: 'store/marble-white', options: {form: 'plain', carved: true}, forms: {near: {with: {form: 'near'}, at: 1.2, budget: 16500}, far: {with: {form: 'far'}, at: 6, budget: 1000}},
  joints: {...RJ, waste: RF}, look: [.28, 0, .75], moving: {hot: leverTurns([.095, -RY, RT], -1), cold: leverTurns([.095, RY, RT], 1), waste: wasteLifts(.020)},
  photos: [{file: 'harland-wolff/H1509.jpg', crop: [420, 440, 1200, 904], note: 'Olympic, H1509', light: 'day'}, {file: 'other/gaps-wash/basin.jpg', note: 'Titanic, 87/0159', light: 'day'}],
  draw(g, p) {
    const {form, carved} = p.with, far = form === 'far', near = form === 'near', S = 'store/marble-white', w = RW, z = RT, t = .032; g.step = 9;
    const out = slab(g, form, {x1: RD, w, z, t, stone: S, nose: .009, hole: {x: .325, a: .150, b: .195}}), a = z - t, h = .125, X = RD - .018;
    g.mat(S); g.box([.004, -w, z], [.026, w, z + .200], {bevel: far ? 0 : .004, skip: '-x-z'}); g.box([X - .024, -w + .010, a - h], [X, w - .010, a], {bevel: far ? 0 : .003, skip: '+z'}); both(k => g.box([.004, k > 0 ? w - .032 : -w + .010, a - h], [X - .024, k > 0 ? w - .010 : -w + .032, a], {bevel: far ? 0 : .002, skip: '+z+x'}));
    // Three rosettes to a place, and flutes between them, under a small fillet.
    if (carved && !far) {
      g.box([X, -w + .010, a - .014], [X + .006, w - .010, a], {bevel: .002, skip: '-x+z'}); g.box([X, -w + .010, a - h], [X + .006, w - .010, a - h + .012], {bevel: .002, skip: '-x'}); const zc = a - h / 2 - .001, R = .034, at = [-.265, 0, .265], petals = near ? 10 : 5;
      for (const y of at) { lathe(g, [X, y, zc], [1, 0, 0], [[R, 0], [R, .003], [R * .92, .004], [R * .88, .0015], [.0005, .0015]], near ? 24 : 12); lathe(g, [X, y, zc], [1, 0, 0], [[R * .30, .001], [R * .26, .006], [.0005, .008]], near ? 12 : 6); for (let i = 0; i < petals; i++) { const q = i / petals * 2 * Math.PI, u = [Math.cos(q), Math.sin(q)], v = [-u[1], u[0]], P = (r, s, x) => [X + x, y + u[0] * r + v[0] * s, zc + u[1] * r + v[1] * s]; const b = R * (near ? .20 : .34); g.loft([[P(R * .28, -b * .4, .001), P(R * .28, 0, .004), P(R * .28, b * .4, .001)], [P(R * .62, -b, .001), P(R * .62, 0, .0052), P(R * .62, b, .001)], [P(R * .86, -b * .5, .001), P(R * .86, 0, .003), P(R * .86, b * .5, .001)]], {flip: true}); } }
      const step = near ? .0165 : .033; for (const [y0, y1] of [[-w + .018, -.265 - R - .006], [-.265 + R + .006, -R - .006], [R + .006, .265 - R - .006], [.265 + R + .006, w - .018]]) { const m = Math.max(1, Math.round((y1 - y0) / step)), s = (y1 - y0) / m; for (let i = 0; i < m; i++) { const c = y0 + (i + .5) * s; g.box([X, c - s * .28, zc - .032], [X + .0045, c + s * .28, zc + .032], {bevel: near ? .0018 : 0, skip: '-x'}); } }
    }
    // Two iron brackets, white, from the wall.
    g.mat('store/gloss-white-cast'); both(k => { const y = k * (w - .085); cheek(g, [[.002, a - .002], [.002, a - .300], [.030, a - .300], [.050, a - .180], [.180, a - .070], [X - .030, a - .030], [X - .030, a - .002]], y - .008, y + .008); if (!far) { g.box([.002, y - .026, a - .320], [.010, y + .026, a - .004], {bevel: .002}); screw(g, form, [.010, y + k * .016, a - .305]); screw(g, form, [.010, y + k * .016, a - .190]); } });
    leverTap(g, p, 'hot', [.095, -RY, z], -1, form, {grip: 'store/ebonised', nose: .105, inward: .20}); leverTap(g, p, 'cold', [.095, RY, z], 1, form, {grip: 'store/ebonised', nose: .105, inward: .20}); wasteKnob(g, p, 'waste', [.095, 0, z], form);
    // A shell of plate for the soap, on the wall over the back.
    if (!far) { const m = near ? 14 : 8, Y = .235, Z = z + .225; g.mat(PLATE); g.loft([[.026, .066, .052], [.030, .070, .030], [.060, .068, .004], [.078, .052, -.004]].map(([x, b, h1], i) => range(-1, 1, m).map((u, j) => [i < 2 ? .004 : x, Y + b * u, Z + h1 - (i < 2 ? .022 * u * u : .0) + (i > 1 ? .014 * u * u : 0) + (near && i < 2 ? .003 * (j % 2) : 0)])), {both: true}); }
    feeds(g, form, RJ, .095, z - t); wasteAway(g, form, out, RF);
  },
};

// ---------------------------------------------------------------- one place of a plain dark range
const PW = .33, PD = .500, PT = .780, PJ = {fh: [.040, -.110, .60], fc: [.040, .110, .60]}, PF = foot(.265, 1), PV = [.030, .060];
export const dark = {
  name: 'basin-plain', label: 'Basin of a plain washplace', status: 'similar', ship: 'Lapland', mount: 'floor',
  evidence: 'Washplace of Lapland, 1909 (titanic-references/other/gaps-wash/lap.png) and of Gothland, 1911 (goth.png), both by Harland & Wolff: white bowls in a dark slab on legs of white pipe, taps on the back',
  note: 'For the crew, the third class and the working rooms. That Titanic had the same there is inferred: no picture of hers or of Olympic’s is known. Two taps, hot and cold, from the list of the ship’s water; Lapland shows one. A plug on a chain instead of a knob, inferred.',
  budget: 4000, wear: 1, solid: true, material: 'store/slate-black', options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 1.2, budget: 11500}, far: {with: {form: 'far'}, at: 6, budget: 760}},
  joints: {...PJ, waste: PF}, look: [.25, 0, .72], moving: {hot: wheelTurns([.030 + .034, -.110, PT + .130], [1, 0, 0]), cold: wheelTurns([.030 + .034, .110, PT + .130], [1, 0, 0])},
  photos: [{file: 'other/gaps-wash/lap.png', crop: [900, 480, 1500, 867], note: 'Lapland, 1909', light: 'day'}, {file: 'other/gaps-wash/goth.png', note: 'Gothland, 1911', light: 'day'}],
  draw(g, p) {
    const {form} = p.with, far = form === 'far', near = form === 'near', S = 'store/slate-black', w = PW, z = PT, t = .030, n = sides(form, 12, 7, 3); g.step = 9;
    const out = slab(g, form, {x1: PD, w, z, t, stone: S, nose: .007, field: .030, sunk: .0025, deep: .150, hole: {x: .285, a: .145, b: .185}, bowl: 'store/enamelled-iron'});
    g.mat(S); g.box([.002, -w, z], [.024, w, z + .180], {bevel: far ? 0 : .003, skip: '-x-z'});
    // Two legs of pipe with flanges, tied to the wall under the slab.
    g.mat(PAINT); both(k => { const y = k * (w - .055), x = PD - .070; pipe(g, [[x, y, 0], [x, y, z - t - .030], [.004, y, z - t - .030]], .0165, form); if (!far) { lathe(g, [x, y, 0], [0, 0, 1], [[.040, 0], [.040, .005], [.022, .009], [.0175, .022]], near ? 18 : 9); lathe(g, [.002, y, z - t - .030], [1, 0, 0], [[.036, 0], [.036, .005], [.0175, .009]], near ? 18 : 9); g.box([x - .020, y - .020, z - t - .015], [x + .020, y + .020, z - t], {bevel: 0}); } });
    // Two taps through the back, with small wheels and bent noses.
    const zt = PT + .130; for (const [name, k] of [['hot', -1], ['cold', 1]]) { const y = k * .110; g.mat(GUN); lathe(g, [.022, y, zt], [1, 0, 0], far ? [[.016, 0], [.013, .042]] : [[.022, 0], [.022, .004], [.013, .007], [.013, .020], [.017, .024], [.017, .036], [.012, .042]], sides(form, 14, 8, 4)); wheel(g, p, name, [.064, y, zt], [1, 0, 0], .022, form, {metal: GUN, stem: .034}); g.mat(GUN); g.tube([[.052, y, zt - .008], [.056, y, zt - .034], [.082, y - k * .012, zt - .040], [.122, y - k * .026, zt - .032], [.142, y - k * .032, zt - .056]].map((q, i) => i ? q : [.052, y, zt]), .0088, n, {caps: true}); g.mat(PAINT); g.tube([[PJ.fc[0], y, z - t], [PJ.fc[0], y, PJ.fc[2]]], .0115, n, {caps: true}); }
    // The plug hangs on its chain from a pin in the back.
    if (!far) { g.mat(GUN); lathe(g, [.024, PV[1] - .06, z + .060], [1, 0, 0], [[.008, 0], [.004, .003], [.004, .010], [.007, .013], [.0005, .015]], near ? 10 : 5); const chain = t => { const a = [.034, 0, z + .060], b = [.165, .0, z - .010]; return [a[0] + (b[0] - a[0]) * t, .02 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t - .050 * Math.sin(t * Math.PI)]; }; if (near) for (let i = 0; i < 26; i++) lathe(g, chain((i + .5) / 26), [1, 0, 0], [[.0005, -.0026], [.0024, 0], [.0005, .0026]], 6); else g.tube(range(0, 1, 6).map(chain), .0016, 3); g.mat('store/rubber-black'); lathe(g, [.170, 0, z - .006], [.35, 0, .94], [[.0005, 0], [.017, .001], [.021, .013], [.008, .015], [.0005, .018]], near ? 16 : 8); }
    wasteAway(g, form, out, PF, GUN);
  },
};
