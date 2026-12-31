// The bedstead of C 15 in The Shipbuilder's Fig. 111: ends of square brass bars, a top rail, a band
// of lattice (crossed diagonals with an oval boss) and slim uprights below; square posts with a
// pyramid cap and an urn; on the open side a panelled mahogany board hung outside the posts, which
// sweeps down to a low rail. It is not a wooden bed: the ends are nearly white on the right-hand
// bed and nearly black against the wall on the left-hand one, while both boards stay dark. Only
// bright metal does that.
//
// Measured with the camera that cabin-walls fitted to Fig. 111. Sizes, sources, what is inferred
// and what is open: crew/props/bed-lattice.md. It takes the place of `bed-scroll`: same axes, same
// origin, same length, the options `hand`, `wide` and `slope` as there. The plates of the caps stand 12 mm out beyond the posts all round.
//
// Axes: +x to the foot, the head at -x, z up; origin on the carpet under the middle. `hand` is the
// open side: -1 is -y, the left of whoever stands at the foot.
import {place, add, sub, unit} from '../core.mjs';
import {board, facing} from './_bed-b58.mjs';

export const LONG = 1.981, POST = .038;              // over the posts; a post is 38 square, as in B-58
const X = LONG / 2 - POST / 2, H = POST / 2;
const BRASS = 'store/brass-lacquered', WOOD = 'store/mahogany-dark', LINE = 'store/boxwood', IRON = 'store/iron-japanned', LATH = 'store/galvanised';
// Heights at the head. The foot has all of them DROP lower: inferred, from Fig. 107 and B-58.
export const Z = {top: 1.127, rail: [1.065, 1.085], low: [.930, .945], boss: 1.007}, DROP = .150;
const FOOT_RAIL = [.445, .460];                       // where the uprights end, under the mattress: inferred
const STILE = .020, SLAT = .016, PAIR = .0245, BAR = .0050;  // squares; half the space of a pair of slats; half a diagonal

// The urn on its cap: [radius, height over the post]. Read at eleven heights on the left-hand bed.
const URN = [[.0070, .0215], [.0056, .0250], [.0056, .0330], [.0080, .0352], [.0080, .0376], [.0062, .0398], [.0085, .0430], [.0122, .0480], [.0158, .0560], [.0180, .0660], [.0190, .0760], [.0192, .0835], [.0212, .0850], [.0212, .0880], [.0190, .0893], [.0120, .0925], [.0078, .0965], [.0066, .1000], [.0090, .1030], [.0090, .1062], [.0060, .1090], [.0050, .1130], [.0072, .1160], [.0078, .1195], [.0060, .1240], [.0030, .1275], [.0001, .1290]];
const URN_FAR = [0, 2, 6, 10, 12, 15, 19, 26].map(i => URN[i]), URN_PLAIN = URN.filter((_, i) => ![1, 4, 8, 13, 16, 22, 24].includes(i));

function post(g, y, top, form) {
  const far = form === 'far', near = form === 'near', c = .0305; g.mat(BRASS);
  g.box([-H, y - H, .010], [H, y + H, top], {bevel: far ? 0 : .0022, skip: '-z'});
  // A square foot on the carpet: hidden by the frill, form inferred from B-58.
  g.box([-.029, y - .029, 0], [.029, y + .029, .0105], {bevel: far ? 0 : .003, skip: '-z'});
  // The cap: a thin square plate that stands out, and a low pyramid on it.
  const ring = (r, z) => [[r, r], [-r, r], [-r, -r], [r, -r]].map(([i, j]) => [i, y + j, top + z]);
  const S = far ? [[H, 0], [c, .003], [c, .008], [.0070, .0225]] : [[H, -.0002], [.0215, .0002], [.0235, .0025], [c - .001, .0030], [c, .0040], [c, .0072], [c - .0012, .0084], [.0245, .0100], [.0110, .0205], [.0070, .0225]];
  g.loft(S.map(([r, z]) => ring(r, z)), {closeU: true, creaseRow: S.map((_, i) => i), creaseCol: [0, 1, 2, 3, 4]});
  g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, y, top], flip: false}, () => g.turn(far ? URN_FAR : near ? URN : URN_PLAIN, near ? 28 : far ? 6 : 12, {crease: 40}));
}

// A diagonal: a flat bar on edge, let into the frame at both ends.
function bar(g, a, b) {
  const d = unit(sub(b, a)), o = [0, -d[2] * BAR, d[1] * BAR], e = [.0045, 0, 0];
  g.loft([a, b].map(p => [add(add(p, o), e), add(sub(p, o), e), sub(sub(p, o), e), sub(add(p, o), e)]), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true});
}
// The boss: 87 by 40, a raised rim and a low swelling within it; the same on both faces.
function boss(g, y, z, form) {
  const far = form === 'far', P = far ? [[.0200, 0], [.0170, .0090], [.0001, .0100]] : form === 'near' ? [[.0200, 0], [.0200, .0055], [.0190, .0078], [.0172, .0085], [.0155, .0076], [.0143, .0058], [.0120, .0062], [.0070, .0088], [.0001, .0098]] : [[.0200, 0], [.0198, .0062], [.0172, .0085], [.0143, .0058], [.0070, .0088], [.0001, .0098]];
  for (const s of [1, -1]) facing(g, 'x', s, [0, y, z], () => g.turn(P, far ? 8 : form === 'near' ? 40 : 18, {crease: 50}), 2.17);
}

// One end in the plane x = 0.
function end(g, half, rise, form) {
  const far = form === 'far', b = far ? 0 : .0018, h = z => z + rise, y1 = half - H, pitch = 2 * half / 3, [r0, r1] = Z.rail, [l0, l1] = Z.low;
  for (const s of [-1, 1]) post(g, s * half, h(Z.top), form);
  g.mat(BRASS); const rod = (z0, z1, d) => g.box([-d / 2, -y1 - .001, z0], [d / 2, y1 + .001, z1], {bevel: b, skip: '-y+y'});
  rod(h(r0), h(r1), .020); rod(h(l0), h(l1), .018); rod(...FOOT_RAIL, .016);
  const up = (y, w, z0, z1) => g.box([-w / 2, y - w / 2, z0 - .001], [w / 2, y + w / 2, z1 + .001], {bevel: far ? 0 : .0016, skip: '-z+z'});
  for (const y of [-pitch / 2, pitch / 2]) { up(y, STILE, h(l1), h(r0)); up(y, STILE, FOOT_RAIL[1], h(l0)); }
  for (const k of [-1, 0, 1]) {
    const c = k * pitch, zc = h((l1 + r0) / 2);
    for (const s of [-1, 1]) up(c + s * PAIR, SLAT, FOOT_RAIL[1], h(l0));
    // The diagonals run into the corners of the panel. The outer ones end at a post, which is broader.
    const a = c - (k === -1 ? pitch / 2 - H : pitch / 2 - STILE / 2), d = c + (k === 1 ? pitch / 2 - H : pitch / 2 - STILE / 2), m = (a + d) / 2;
    for (const [p, q] of [[l1, r0], [r0, l1]]) bar(g, [0, a - .002, h(p)], [0, d + .002, h(q)]);
    boss(g, m, zc, form);
  }
}

// The open side. Along from the head end of the board, and up: read at sixteen points of the left-hand
// bed and nine of the right-hand one. What stands against the bedding there is the inner edge of the
// board, 18 mm behind its face. Below .65 the cover hides the sweep, and the low rail is seen for 1.4 m
// only: how the one runs into the other, and the rail beyond, are inferred.
const LOW = .505, HIGH = .810, RAIL = .556, OVER = .020; // the board reaches this far beyond the post
const SWEEP = [[.690, HIGH], [.735, .8065], [.775, .799], [.810, .787], [.840, .773], [.866, .754], [.888, .735], [.906, .713], [.922, .692], [.939, .671], [.954, .647], [.968, .621], [.988, .595], [1.015, .573], [1.048, .560], [1.080, RAIL]];
const T = .018, FIELDS = [[.100, .425], [.495, .770]], FIELD = [.585, .752];

function open(g, half, s, form) {
  const far = form === 'far', a = -X - H - OVER, L = X + H, y = s * (half + H + .004 + T / 2), W = far ? SWEEP.filter((_, i) => i % 3 === 0 || i === SWEEP.length - 1) : SWEEP;
  board(g, WOOD, y, T, [[a, LOW], [L, LOW], [L, RAIL], ...[...W].reverse().map(([u, z]) => [a + u, z]), [a + .010, HIGH], [a, HIGH - .012]], form);
  // A pale line round each field, as on the wardrobe and the dressing table of the same room.
  const w = far ? .0028 : .0016, o = y + s * (T / 2 + .0003); g.mat(LINE);
  const strip = (x0, x1, z0, z1) => s > 0 ? g.quad([x1, o, z0], [x0 - x1, 0, 0], [0, 0, z1 - z0], {step: 9}) : g.quad([x0, o, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], {step: 9});
  for (const [p, q] of FIELDS) { const [x0, x1, [z0, z1]] = [a + p, a + q, FIELD]; strip(x0, x1, z1 - w, z1); strip(x0, x1, z0, z0 + w); strip(x0, x0 + w, z0 + w, z1 - w); strip(x1 - w, x1, z0 + w, z1 - w); }
  if (far) return;
  // Brass plates between post and board, screwed to both. The maker's cot of 1911 has hinged ones; form inferred.
  g.mat(BRASS); for (const [x, z] of [[-X, .560], [-X, .770], [X, .533]]) g.box([x - .013, s * (half + H - .001), z - .016], [x + .013, s * (half + H + .0045), z + .016], {skip: '-y+y'});
}

// "Lath springs": side irons and steel laths, under the bedding. Form after bed-iron-b58, inferred.
function bottom(g, half, form) {
  const far = form === 'far', near = form === 'near', a = half + .004, z = .515, L = X - H; g.mat(IRON);
  for (const s of [-1, 1]) { g.box([-L, s * a - .0025, .448], [L, s * a + .0025, z], {skip: '-x+x', bevel: near ? .0008 : 0}); if (!far) g.box([-L, s * a - s * .036, z - .005], [L, s * a - s * .002, z], {skip: '-x+x'}); }
  if (far) return;
  for (const e of [-1, 1]) g.box([e * (L - .030) - .015, -a + .036, z - .012], [e * (L - .030) + .015, a - .036, z - .006], {skip: '-y+y'});
  g.mat(LATH); const n = near ? 11 : 9, m = near ? 7 : 5, w = a - .060;
  for (let i = 0; i < n; i++) { const y = -w + 2 * w * i / (n - 1); for (const back of [false, true]) g.quad([-L + .03, y - .011, z - (back ? .0055 : .0045)], [2 * L - .06, 0, 0], [0, .022, 0], {back, step: 9}); }
  for (let i = 0; i < m; i++) { const x = -L + .20 + (2 * L - .40) * i / (m - 1); g.quad([x - .011, -a + .036, z - .0062], [.022, 0, 0], [0, 2 * a - .072, 0], {back: true, step: 9}); }
}

// Points of the right-hand bed of Fig. 111, whose open side is at -y: [x, y, z, pixel, pixel].
const half = .381 - H, a = -X - H - OVER, at = (y, z, px, py) => [-X, y, z, px, py], P = 2 * half / 3;
export default {
  name: 'bed-lattice', label: 'Brass bedstead with lattice ends and mahogany side boards',
  evidence: 'The Shipbuilder 1911, Fig. 111, C 15 (Olympic): the head end twice, urn, boards; Fig. 107, a cabin on A (Olympic): a bed of the same make with a lower foot; advertisement of Hoskins & Sewell in the same number: "seven special designs of brass cot berths"; 1935 sale list of Olympic, lots 272, 301, 319, 1028: metal bedsteads 2 ft 6 wide with mahogany side boards',
  status: 'sister', ship: 'Olympic',
  note: 'Head end and open board measured in Fig. 111. Inferred: that the metal is brass, the foot end (150 mm lower, same pattern), the wall board, the low rail beyond 1.4 m, irons, laths and feet.',
  mount: 'floor', budget: 7000, wear: 1, solid: false, material: BRASS,
  // wide: over the posts; .762 (2 ft 6) is what the photograph gives. slope: rise of the deck toward the foot.
  options: {form: 'plain', hand: -1, wide: .762, slope: 0},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 18000}, far: {with: {form: 'far'}, at: 9, budget: 1900}},
  look: [-X, 0, .98],
  photos: [
    {file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_111.jpg', crop: [2440, 1090, 2985, 2220], note: 'Olympic, C 15, right-hand bed', light: 'day', points: [
      at(-half, Z.top + .129, 2548.3, 1120), at(-P / 2, Z.rail[1], 2741.7, 1281.7), at(-P / 2, Z.low[0], 2741.7, 1431.7), at(P / 2, Z.rail[1], 2932.3, 1281), at(P / 2, Z.low[0], 2932.3, 1431), at(-P, Z.boss, 2652.7, 1360),
      [a, -half - H - .022, HIGH - .012, 2455, 1526], [a, -half - H - .022, LOW, 2453, 1786], [a + FIELDS[0][1], -half - H - .022, FIELD[1], 2756, 1726], [a + FIELDS[0][1], -half - H - .022, FIELD[0], 2752, 1900], [a + FIELDS[1][0], -half - H - .022, FIELD[1], 2818, 1756]]},
    {file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_111.jpg', crop: [20, 1040, 680, 2230], note: 'Olympic, C 15, left-hand bed', light: 'day'},
    {file: '../cleanTitanic2/evidence/magazine/figures/p0288_fig_107.jpg', crop: [1440, 1560, 2285, 3000], note: 'Olympic, a cabin on A: same make, foot lower', light: 'day'}],

  draw(g, p) {
    const {form, hand, wide, slope} = p.with, half = wide / 2 - H; g.step = 9;
    g.at(place(0, 0, 0, 0, {tilt: -slope}), () => {
      g.at(place(-X, 0, 0), () => end(g, half, 0, form)); g.at(place(X, 0, 0), () => end(g, half, -DROP, form));
      open(g, half, hand, form);
      // Toward the wall a plain board between the posts, from end to end, as in B-58: inferred.
      const L = X - H - .003, y = -hand * (half + .005); board(g, WOOD, y, T, [[-L, LOW], [L, LOW], [L, HIGH], [-L, HIGH]], form);
      bottom(g, half, form);
    });
  },
};
