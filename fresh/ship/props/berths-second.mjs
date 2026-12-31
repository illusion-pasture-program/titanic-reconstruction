// A pair of mahogany berths with their bedding: second-class cabins E 89 and E 90 of
// Olympic. High ends that sweep down to turned posts, reeded boards, lee boards low at
// the pillow. crew/props/berths-second.md says what is read and what is guessed.
//
// Axes: x out of the wall, y to the RIGHT of whoever faces the berths, z up. Origin on the
// floor at the wall, under the middle of the length. `hand` 1: pillows at the right, -1: left.
import {place, add, sub, mul, cross, dot} from '../core.mjs';
import {range, box, surface, pillow} from '../trades/lower-kit.mjs';

const WOOD = 'store/mahogany', LINEN = 'store/linen-white', QUILT = 'store/cotton-white';
export const LONG = 1.9, DEEP = .70;
const Y = DEEP - .035, T = .026;

// Outline of an end board or a lee board as it goes from height hi to lo between a and b.
const ogee = (y0, y1, hi, lo, n) => { const k = Math.sign(y1 - y0), m = (y0 + y1) / 2, q = (hi + lo) / 2 + .012, a = m - .012 * k, b = m + .012 * k; return [[y0 - .10 * k, hi - .003], ...range(0, 1, n).map(t => [y0 + (a - y0) * Math.sin(t * Math.PI / 2), hi - (hi - q) * (1 - Math.cos(t * Math.PI / 2))]), ...range(0, 1, n).map(t => [b + (y1 - b) * (1 - Math.cos(t * Math.PI / 2)), q - (q - lo) * Math.sin(t * Math.PI / 2)])]; };
const FOOT = [[.030, 0], [.034, .012], [.034, .05], [.027, .062], [.034, .075], [.034, .10], [.028, .112], [.030, .13], [.031, .34], [.028, .40], [.037, .412], [.037, .425], [.030, .435], [.034, .455], [.034, .475], [.029, .487], [.037, .505], [.037, .52], [.030, .53], [.031, .60], [.027, 1.02], [.025, 1.10], [.032, 1.112], [.030, 1.125], [.035, 1.135], [.035, 1.17]];
const HEAD = [[.034, 1.565], [.035, 1.578], [.026, 1.588], [.029, 1.605], [.020, 1.70], [.017, 1.742], [.022, 1.748], [.020, 1.756], [.034, 1.768], [.040, 1.785], [.034, 1.804], [.018, 1.812], [.0005, 1.814]];

export default {
  name: 'berths-second', label: 'Two berths of a second-class cabin',
  evidence: 'Greenwich 20503 (E 89) and 20504 (E 90), Olympic; Olympic sale list 1935, lots 3017 to 3067: a pair of sleeping bunks at the side of the wardrobe', status: 'sister', ship: 'Olympic',
  note: 'Heights, ends, posts, reeds and the sweep of the lee boards are read from E 89 and E 90. Length and breadth are inferred.',
  mount: 'floor', budget: 9000, wear: 1, solid: true, material: WOOD, foot: [0, -LONG / 2, DEEP, LONG / 2],
  options: {form: 'plain', hand: 1},
  forms: {near: {with: {form: 'near'}, at: 1.3, budget: 16000}, far: {with: {form: 'far'}, at: 7, budget: 900}},
  look: [DEEP, 0, 1.0],
  photos: [
    {file: 'other/gaps-quarters/img/cE89.jpg', crop: [0, 700, 480, 1950], note: 'E 89, Olympic: Greenwich 20503', light: 'day'},
    {file: 'other/gaps-quarters/img/cE90.jpg', crop: [0, 640, 560, 2000], note: 'E 90, Olympic: Greenwich 20504', light: 'day'}],

  draw(g, p) {
    const {form, hand} = p.with, draw = form === 'far' ? far : berths;
    // Drawn along x from the head, back at y = 0.
    g.at(hand > 0 ? place(0, LONG / 2, 0, -Math.PI / 2) : place(0, -LONG / 2, 0, Math.PI / 2, {mirror: true}), () => draw(g, form === 'near'));
  },
};

// A board of any outline, its grain along U. U x V looks to the side it is thick on, or away from it.
function slab(g, ring, o, U, V, W, {step}) {
  const left = dot(cross(U, V), W) < 0, area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) ring = [...ring].reverse();
  const L = k => ([u, v]) => add(o, add(mul(U, u), add(mul(V, v), mul(W, k)))), uv = ([u, v]) => [v, u];
  g.fill(ring, L(1), {step, flip: left, uv}); g.fill(ring, L(0), {step, flip: !left, uv});
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], A = L(0)(p); g.quad(A, sub(L(0)(q), A), W, {step, back: left, uv: (s, t) => [t, s]}); });
}

function berths(g, near) {
  const L = LONG, n = near ? 9 : 5, round = near ? 20 : 10, line = v => near ? v : v.filter((_, i) => i % 3 !== 1 || i === v.length - 1);
  g.step = .16;
  for (const x of [.035, L - .035]) { g.mat(WOOD); g.at(place(x, Y, 0), () => { g.turn(line(FOOT), round); box(g, -.034, -.034, 1.165, .034, .034, 1.568, near ? .007 : .005); g.turn(line(HEAD), round); }); }
  // Ends: high at the wall, a sweep down to the post. They stand 5 mm clear of the wall.
  for (const x of [.022, L - .022 - T]) {
    g.mat(WOOD);
    for (const [foot, low, high] of [[1.17, 1.545, 1.733], [.05, .605, .773]]) slab(g, [[.005, foot], [Y - .03, foot], [Y - .03, low], ...ogee(.30, Y - .16, high + .002, low, n).reverse(), [.005, high]], [x, 0, 0], [0, 1, 0], [0, 0, 1], [T, 0, 0], {step: .16});
    for (const z of [1.275, 1.485, .16, .36, .545]) for (const [a, k] of [[x, -1], [x + T, 1]]) for (const o of near ? [-.007, 0, .007] : [0]) { const h = near ? .0025 : .008; box(g, Math.min(a, a + k * .0045), .02, z + o - h, Math.max(a, a + k * .0045), Y - .03, z + o + h, 0); }
  }
  // Fronts. The lee board is low at the pillow and high along the sleeper.
  for (const [z0, lo, hi] of [[1.17, 1.455, 1.585], [.06, .50, .60]]) {
    g.mat(WOOD); slab(g, [[.07, z0], [L - .07, z0], [L - .07, hi], ...ogee(.72, .52, hi, lo, n), [.07, lo]], [0, Y - .013, 0], [1, 0, 0], [0, 0, 1], [0, T, 0], {step: .16});
    const bead = (a, b, z) => box(g, a, Y + .013, z - .0035, b, Y + .0185, z + .0035, 0);
    for (const z of z0 > 1 ? [z0 + .055, z0 + .068] : [.115, .128, .21, .222]) bead(.07, L - .07, z);
    for (const z of [.035, .024]) { bead(.07, .52, lo - z); bead(.74, L - .07, hi - z); }
  }
  for (const [z, up] of [[.37, 0], [1.20, 1]]) {
    // What lies hidden is not drawn: the light of the whole object is asked on its faces (stood.mjs),
    // and a point under the quilt made the bedding of one hand grey.
    g.mat('store/gloss-white'); box(g, .05, .004, z - .012, L - .05, Y - .015, z, 0, '+z');
    g.mat(LINEN); box(g, .055, .012, z, .46, Y - .02, z + .12, .03, '-z'); box(g, .46, .012, z, L - .055, Y - .02, z + .12, 0, '-z+z-x');
    const nx = near ? 26 : 14, ny = near ? 14 : 9;
    g.step = 9; surface(g, QUILT, (s, t) => { const x = .52 + s, y = Y - .026 - t, edge = 1 - Math.min(1, t / .05), back = 1 - Math.min(1, (.60 - t) / .05); return [x, y, z + .136 + .010 * Math.sin(x * 5 + up) * Math.sin(y * 7) + .004 * Math.sin(x * 23 + y * 9) - .09 * edge ** 2 - .06 * back ** 2]; }, L - .60, .60, nx, ny, {flip: true}); g.step = .16;
    // The sheet turned over the quilt, and the pillows: two below, one above, as in E 90.
    g.mat(LINEN); box(g, .43, .016, z + .10, .62, Y - .024, z + .153, .018, '-z');
    pillow(g, LINEN, .245, .32, z + .105, .36, .60, .12, .2); if (!up) pillow(g, LINEN, .235, .32, z + .195, .35, .58, .125, .4);
  }
}

function far(g) {
  const L = LONG; g.step = .5; g.mat(WOOD);
  for (const x of [.035, L - .035]) { box(g, x - .03, Y - .03, 0, x + .03, Y + .03, 1.60, 0); g.at(place(x, Y, 1.6), () => g.turn([[.026, 0], [.018, .14], [.040, .185], [.0005, .214]], 6)); }
  for (const x of [.022, L - .022 - T]) for (const [z, low, high] of [[1.17, 1.545, 1.733], [.05, .605, .773]]) slab(g, [[.005, z], [Y - .03, z], [Y - .03, low], [.46, low + .02], [.36, high - .04], [.24, high], [.005, high]], [x, 0, 0], [0, 1, 0], [0, 0, 1], [T, 0, 0], {step: .5});
  for (const [z, lo, hi] of [[1.17, 1.455, 1.585], [.06, .50, .60]]) slab(g, [[.07, z], [L - .07, z], [L - .07, hi], [.72, hi], [.52, lo], [.07, lo]], [0, Y - .013, 0], [1, 0, 0], [0, 0, 1], [0, T, 0], {step: .5});
  for (const [z, up] of [[.37, 0], [1.20, 1]]) { g.mat(QUILT); box(g, .05, .01, z - .012, L - .05, Y - .02, z + .14, .03, '-z'); g.mat(LINEN); box(g, .07, .03, z + .13, .43, Y - .06, z + (up ? .22 : .31), .04, '-z'); }
}
