// Two iron berths of the crew, one over the other: galvanised tube, angle sides, a bottom of
// wire and chain, straw mattress and blanket. crew/props/berths-crew.md.
//
// Axes: x along the berth, pillows at -x; y across, both sides alike; origin on the floor
// under the middle, for they stand free in blocks as well as by a wall.
import {place} from '../core.mjs';
import {range, both, box, surface, pillow} from '../trades/lower-kit.mjs';

export const LONG = 1.905, WIDE = .62;
const IRON = 'store/galvanised', L = LONG / 2, W = WIDE / 2, r = .0165, TIERS = [[.42, 0], [1.18, 1]];
const TICK = 'store/canvas', RUG = 'store/blanket-brown';

export default {
  name: 'berths-crew', label: 'Two iron berths of the crew',
  evidence: 'Hoskins & Sewell, 1911: metallic berths and mattresses for the crew of Olympic and again for Titanic; sale list of Olympic 1935, iron and wire bunks in every room of the crew (lots 2621 to 2688); form, H1313 (Rotterdam, 1908) and H1199 (Pericles, 1908), Harland & Wolff', status: 'similar', ship: 'Rotterdam',
  note: 'That they were of galvanised iron, in two tiers, is known; the form is that of other ships of the yard. The bedding is inferred: a canvas mattress and one blanket, no counterpane.',
  mount: 'floor', budget: 3000, wear: 3, solid: true, material: IRON, foot: [-L, -W, L, W],
  // slept: how the lower and the upper were left, 0 made, 1 thrown back, 2 rolled up at the head.
  // single: the lower one alone, where the plate has an odd number of men.
  options: {form: 'plain', slept: '01', single: false},
  forms: {near: {with: {form: 'near'}, at: 1.3, budget: 9000}, far: {with: {form: 'far'}, at: 6, budget: 300}},
  look: [0, 0, .9],
  photos: [{file: 'harland-wolff/H1313.jpg', note: 'H1313, Rotterdam, 1908', light: 'day'}],
  draw(g, p) { const {form, slept, single} = p.with, tiers = single ? TIERS.slice(0, 1) : TIERS, H = single ? .82 : 1.58; g.step = 9; if (form === 'far') far(g, slept, tiers, H); else berths(g, form === 'near', slept, tiers, H); },
};

function berths(g, near, slept, tiers, H) {
  const n = near ? 10 : 6;
  g.mat(IRON); for (const x of [-L + r, L - r]) for (const y of [-W + r, W - r]) { g.tube([[x, y, .006], [x, y, H]], r, n);
    g.at(place(x, y, 0), () => { if (near) g.turn([[.036, 0], [.036, .006], [.021, .014], [.018, .03]], 12); g.turn(near ? [[.012, H - .004], [.022, H + .002], [.022, H + .008], [.014, H + .013], [.023, H + .026], [.018, H + .044], [.0005, H + .05]] : [[.017, H - .002], [.024, H + .024], [.0005, H + .05]], n); for (const [z] of tiers) g.turn([[.017, z - .035], [.024, z - .028], [.024, z + .028], [.017, z + .035]], n); }); }
  for (const [i, [z, up]] of tiers.entries()) {
    g.mat(IRON);
    // Angle irons at the sides, rails at head and foot with two flat bars.
    both(k => { const y = k * (W - r); box(g, -L + r, y - .003, z - .022, L - r, y + .003, z + .022, 0); box(g, -L + r, k > 0 ? y - .035 : y, z - .022, L - r, k > 0 ? y : y + .035, z - .017, 0); });
    for (const x of [-L + r, L - r]) { for (const h of [.26, 0]) g.tube([[x, -W + r, z + h], [x, W - r, z + h]], .011, near ? 8 : 4); for (const y of [-.1, .1]) box(g, x - .002, y - .012, z, x + .002, y + .012, z + .26, 0); }
    // Lee rail in front of the upper, bowed down where a man climbs in.
    for (const k of up ? [-1, 1] : []) g.tube([[-L + r, k * (W - r), z + .26], [-.30, k * (W - r), z + .26], [-.18, k * (W - r), z + .14], [.0, k * (W - r), z + .02]], .008, near ? 8 : 4);
    // The bottom: links of wire hung on short springs.
    if (near) { for (const y of range(-W + .07, W - .07, 7)) g.tube([[-L + .06, y, z - .012], [0, y, z - .028], [L - .06, y, z - .012]], .0028, 4); for (const x of range(-L + .08, L - .08, 15)) g.tube([[x, -W + .03, z - .012], [x, 0, z - .026], [x, W - .03, z - .012]], .0024, 3); }
    g.mat(TICK); g.quad([-L + .04, -W + .03, z - .006], [0, 2 * W - .06, 0], [2 * L - .08, 0, 0], {step: 9});
    const how = +slept[i];
    g.mat(TICK); box(g, -L + .045, -W + .026, z, L - .045, W - .026, z + .10, near ? .035 : .022, '-z');
    const nx = near ? 16 : 8, ny = near ? 10 : 5, 
      // The first and the last strip of the blanket hang down outside the mattress.
      B = .76, h = B / ny, side = W - .014, over = t => { const a = Math.min(t, B - t), k = Math.max(0, 1 - a / h), v = k ? .008 * (1 - k) : .008 + (a - h) / (B - 2 * h) * (2 * side - .016); return [t < B / 2 ? side - v : -side + v, k]; };
    if (how === 0) surface(g, RUG, (s, t) => { const x = -.44 + s, [y, k] = over(t); return [x, y, z + .112 + .006 * (1 - k) * Math.sin(x * 9) * Math.sin(y * 8 + 1) - .085 * k]; }, L + .40, B, nx, ny, {flip: true});
    if (how === 1) surface(g, RUG, (s, t) => { const x = -.02 + s, [y, k] = over(t), f = Math.exp(-((s - .10 - .12 * (t / B)) ** 2) / .006); return [x, y, z + .115 + (1 - k) * (.045 * f + .008 * Math.sin(x * 8 + y * 6) * Math.sin(y * 11)) - .085 * k]; }, L - .02, B, nx + 3, ny, {flip: true});
    if (how === 2) { g.mat(RUG); g.at(place(-L + .52, 0, z + .175, 0), () => g.loft([-.27, -.265, .265, .27].map((y, j) => Array.from({length: n + 2}, (_, q) => { const a = q / (n + 2) * 2 * Math.PI, R = (j % 3 ? .078 : .012) * (1 + .05 * Math.sin(3 * a)); return [R * 1.15 * Math.cos(a), y, R * Math.sin(a)]; })), {closeU: true, both: true})); }
    pillow(g, TICK, -L + .23, .01 - .02 * up, z + .085, .34, .50, .10, .5);
  }
}

function far(g, slept, tiers, H) {
  g.mat(IRON); for (const x of [-L + r, L - r]) for (const y of [-W + r, W - r]) g.tube([[x, y, 0], [x, y, H + .04]], .018, 3);
  for (const [i, [z, up]] of tiers.entries()) {
    g.mat(IRON); both(k => { for (const back of [false, true]) g.quad([-L + r, k * (W - r), z - .022], [LONG - 2 * r, 0, 0], [0, 0, .044], {step: 9, back}); });
    for (const x of [-L + r, L - r]) g.tube([[x, -W + r, z + .26], [x, W - r, z + .26]], .012, 3); if (up) both(k => g.tube([[-L + r, k * (W - r), z + .26], [-.24, k * (W - r), z + .22], [0, k * (W - r), z + .02]], .009, 3));
    g.mat(TICK); box(g, -L + .045, -W + .026, z - .006, L - .045, W - .026, z + .10, 0); box(g, -L + .07, -.24, z + .10, -L + .40, .24, z + .175, .03, '-z');
    if (slept[i] !== '2') { g.mat(RUG); box(g, slept[i] === '1' ? .02 : -.42, -W + .018, z + .02, L - .03, W - .018, z + .125, .02, '-z'); }
  }
}
