// The iron bath of both kinds: a tub with a rolled rim on four cast legs screwed to the deck, an outlet
// in its floor, a waste that stands outside at the corner with a knob to lift, and an overflow.
// Harland & Wolff H1530 and H1537 (Olympic); a first-class public bath of Olympic, 1912 (ms-11, a copy
// redrawn by computer, for the form only); the bath of Captain Smith in the wreck (noaa.jpg).
// Axes: x along the bath from its tap end, y to the right of whoever stands at the foot and looks at
// the taps, z up. Origin on the floor under the outer edge of the rim at the tap end, in the middle.
// The long wall is on the right, y > 0. `mirror` makes the one for a wall on the left: name-m.
import {oval, lathe, pipe, bend, flange, sides, clip, outlet, wheel, wheelTurns, IRON, PLATE, GUN, CAST, PAINT, RUBBER, VOID} from './_sanitary.mjs';
import {both} from '../trades/lower-kit.mjs';
import {board} from './_first-joinery.mjs';

// `long`: the plan has bathrooms where one of 1.70 does not go in; makers had them from 4 ft 6 up by the half foot.
export const LONG = 1.70, B = .72, RIM = .605, FLOOR = .180, WALL = B / 2 + .06, DRAIN = [.27, 0, FLOOR];
export const WASTE = [.075, -(B / 2 + .065)];             // the standing waste, outside the tub
export const waste = {waste: [...WASTE, 0]};

// Everything named is drawn after the still parts, so that a mirrored bath turns its wheels rightly.
const M = {X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: true}, y_ = ([x, y, z]) => [x, -y, z];
export function hand(def, mirror) {
  if (!mirror) return def;
  const moving = Object.fromEntries(Object.entries(def.moving).map(([k, m]) => [k, m.how === 'turn' ? {...m, at: y_(m.at), axis: y_(m.axis), from: -m.from || 0, to: -m.to, rest: -m.rest || 0} : {...m, axis: y_(m.axis)}]));
  return {...def, name: def.name + '-m', label: def.label + ', wall on the left', moving, joints: Object.fromEntries(Object.entries(def.joints).map(([k, v]) => [k, y_(v)])), look: y_(def.look),
    draw(g, p) { const later = [], q = {...p, with: p.with, move: (name, draw) => later.push([name, draw, g.material])}; g.at(M, () => def.draw(g, q)); for (const [name, draw] of later) p.move(name, () => g.at(M, draw)); }};
}

// The tub: squarer at the taps, round at the foot, where its floor rises to lean against.
export function tub(g, form, {outside = CAST, long: L = LONG} = {}) {
  const near = form === 'near', far = form === 'far', n = near ? 64 : far ? 14 : 32, ring = (i0, i1, s, z, e = 3.0, eb = 6) => oval((i0 + L - i1) / 2, 0, (L - i1 - i0) / 2, B / 2 - s, z, n, e, eb); g.step = 9;
  const under = [ring(.40, .52, .27, FLOOR - .022), ring(.16, .31, .145, FLOOR - .020), ring(.095, .215, .088, FLOOR + .014), ring(.072, .135, .066, FLOOR + .10), ring(.048, .062, .042, RIM - .10), ring(.036, .036, .036, RIM - .052)];
  g.mat(outside); const u = far ? [under[1], under[2], under[4], under[5]] : under; g.loft(u, {closeU: true}); g.loft([ring(.80, .85, .3595, FLOOR - .022), u[0]], {closeU: true});
  g.mat(IRON); const roll = [[.036, RIM - .052], [.022, RIM - .054], [.006, RIM - .044], [0, RIM - .027], [.005, RIM - .009], [.020, RIM - .0005], [.036, RIM - .003], [.048, RIM - .013]], rim = (far ? [0, 3, 5, 7] : near ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 3, 4, 5, 7]).map(i => { const [k, z] = roll[i]; return ring(k, k, k, z); });
  const [x, , zd] = DRAIN, floor = [ring(.054, .068, .053, RIM - .06), ring(.060, .105, .060, RIM - .16), ring(.078, .200, .078, FLOOR + .12), ring(.100, .270, .100, FLOOR + .042), ring(.150, .350, .150, FLOOR + .010), ring(.200, .620, .230, FLOOR + .0045, 2.6, 3), oval(x, 0, .085, .085, FLOOR + .001, n), oval(x, 0, .030, .030, zd - .004, n), oval(x, 0, .0004, .0004, zd - .004, n)];
  g.loft([...rim, ...(far ? [floor[1], floor[3], floor[4], floor[8]] : floor)], {closeU: true, creaseRow: far ? [3] : []});
  outlet(g, [x, 0, zd], .026, form, {metal: PLATE, plug: false});
  // The overflow in its end, a plated rose with holes.
  if (!far) { g.mat(PLATE); lathe(g, [.059, 0, RIM - .125], [1, 0, .06], [[.036, 0], [.034, .004], [.028, .006], [.0005, .006]], sides(form, 24, 12)); g.mat(VOID); for (let i = 0; i < (near ? 9 : 4); i++) { const q = i * Math.PI * 2 / (near ? 8 : 4), r = i === 8 ? 0 : .019; lathe(g, [.0655, r * Math.cos(q), RIM - .1255 + r * Math.sin(q)], [1, 0, .06], [[.0042, 0], [.0005, .0004]], near ? 8 : 5); } }
  // Four legs, cast: broad under the tub, a slim ankle, a pad with a screw through it into the deck.
  for (const [lx, dir] of [[.30, -1], [L - .56, 1]]) both(k => {
    const y = k * (B / 2 - (dir < 0 ? .172 : .200)), m = far ? 4 : near ? 14 : 8, row = (dx, dy, z, a, b, e = 3) => oval(lx + dir * dx, y + k * dy, a, b, z, m, e); g.mat(outside);
    const rows = [row(.022, .070, 0, .040, .034, 2), row(.022, .070, .010, .040, .034, 2), row(.018, .062, .018, .028, .026, 2), row(.008, .046, .050, .021, .017), row(.0, .036, .090, .027, .017), row(-.004, .036, .135, .048, .020), row(-.004, .040, FLOOR - .004, .062, .018)]; // under the floor of the tub, not through it
    g.loft(far ? [rows[0], rows[3], rows[6]] : rows, {closeU: true, creaseRow: far ? [] : [1]}); if (!far) { g.mat(GUN); lathe(g, [lx + dir * .038, y + k * .080, .0155], [0, 0, 1], [[.0095, 0], [.0085, .003], [.0005, .0045]], near ? 10 : 6); }
  });
}
// The standing waste. Lift the knob and a plug comes off its seat at the bottom; the tube itself is
// the overflow of last resort. The outlet of the tub runs to it under the tub.
export const lifts = {waste: {how: 'slide', axis: [0, 0, 1], from: 0, to: .045, rest: 0}};
export function standing(g, p, form, {metal = PLATE, mat = 'store/gunmetal'} = {}) {
  const [x, y] = WASTE, n = sides(form, 22, 12, 6), top = RIM + .035, far = form === 'far', z = .078; g.mat(mat);
  pipe(g, [[DRAIN[0], 0, FLOOR - .012], [DRAIN[0], 0, z], [DRAIN[0], y * .55, z], [x + .03, y, z]].filter((_, i) => i !== 2), .024, form); if (!far) { lathe(g, [DRAIN[0], 0, FLOOR - .050], [0, 0, 1], [[.024, 0], [.034, .002], [.034, .022], [.030, .030]], sides(form, 8, 8)); const e = [x + .03 - DRAIN[0], y, 0], l = Math.hypot(...e); lathe(g, [x + .03 - e[0] / l * .03, y - e[1] / l * .03, z], e, [[.024, 0], [.035, .002], [.035, .026], [.028, .028]], sides(form, 8, 8)); }
  lathe(g, [x, y, 0], [0, 0, 1], far ? [[.040, 0], [.036, .15], [.036, top], [.0005, top]] : [[.062, 0], [.062, .010], [.047, .013], [.044, .020], [.046, .050], [.046, .105], [.043, .112], [.043, .122], [.0365, .126], [.0365, top - .02]], n);
  if (!far) for (let i = 0; i < 4; i++) { const q = (i + .5) * Math.PI / 2; lathe(g, [x + .053 * Math.cos(q), y + .053 * Math.sin(q), .010], [0, 0, 1], [[.006, 0], [.006, .004], [.0005, .005]], 6); }
  g.mat(metal); if (!far) lathe(g, [x, y, top - .024], [0, 0, 1], [[.0365, 0], [.044, .003], [.046, .010], [.041, .016], [.040, .021], [.030, .028], [.012, .032], [.009, .036], [.0005, .036]], n);
  p.move('waste', () => { g.mat(metal); lathe(g, [x, y, top], [0, 0, 1], far ? [[.016, 0], [.016, .035], [.0005, .04]] : [[.0055, 0], [.0055, .024], [.014, .028], [.019, .034], [.019, .039], [.013, .045], [.0005, .047]], sides(form, 16, 9, 5)); });
}
// The rail on the long wall by which one helps oneself up: dark wood between plated ends (H1537).
export function rail(g, form, {x0 = .62, x1 = 1.50, z = RIM + .30, wood = 'store/mahogany-dark', metal = PLATE} = {}) {
  const y = WALL, n = sides(form, 14, 8, 4); g.mat(wood); g.tube([[x0, y - .062, z], [x1, y - .062, z]], .0135, n); g.mat(metal);
  for (const x of [x0, x1]) { lathe(g, [x, y, z], [0, -1, 0], form === 'far' ? [[.016, 0], [.014, .07], [.0005, .075]] : [[.026, 0], [.026, .004], [.015, .009], [.009, .020], [.009, .040], [.018, .050], [.021, .062], [.018, .074], [.0005, .082]], n); if (form !== 'far') { const s = x === x0 ? 1 : -1; lathe(g, [x + s * .012, y - .062, z], [s, 0, 0], [[.0165, 0], [.0165, .016], [.0135, .018]], n); } }
}
// A soap basket of plated wire that hangs on the rim.
export function basket(g, form, x = .95) {
  if (form === 'far') return; const y = B / 2 - .052, z = RIM - .05, n = form === 'near' ? 6 : 4, w = .075, d = .085; g.mat(PLATE);
  both(k => g.tube([[x + k * w, y + .070, z + .035], [x + k * w, y + .045, z + .056], [x + k * w, y + .008, z + .050], [x + k * w, y, z + .012], [x + k * w, y, z - .018], [x + k * w, y - d, z - .018], [x + k * w, y - d, z + .012]], .0022, n));
  for (const [a, b] of [[y - d, z + .012], [y, z + .012], [y - d, z - .018], [y, z - .018]]) g.tube([[x - w, a, b], [x + w, a, b]], .0022, n);
  for (let i = 1; i < (form === 'near' ? 8 : 4); i++) { const v = x - w + 2 * w * i / (form === 'near' ? 8 : 4); g.tube([[v, y, z - .018], [v, y - d, z - .018]], .0014, 3); }
}

// The bath of a private bathroom. A white casing over the tap end holds the valves: two small wheels for
// the shower, two large for the bath (H1530). Four pipes enter it behind.
const FACE = .175, WX = -.020, SMALL = [1.140, 1.040], BIG = [.925, .765], OUT = [1, 0, 0];
export const PIPES = {fc: [-.045, -.075, .87], fh: [-.045, -.005, .87], sh: [-.045, .070, .87], sc: [-.045, .150, .87]};
export const first = {
  name: 'bath-first', label: 'Bath of a private bathroom, first class', status: 'sister', ship: 'Olympic', mount: 'floor',
  evidence: 'Harland & Wolff H1530 (Olympic, bathroom of a suite): casing with four wheels, pipes, standing waste, cast leg; H1537: rail and soap basket; the bath of the captain in the wreck for its rounded foot (noaa.jpg)',
  note: 'Seen: every part but the inside of the casing, the spout and the rose of the shower, of which H1530 shows only the pipe. Sizes from the washstand beside it, .76 wide. In the picture the four pipes come from overhead.',
  budget: 7200, wear: 0, solid: true, material: IRON, options: {form: 'plain', shower: true, long: LONG}, forms: {near: {with: {form: 'near'}, at: 1.4, budget: 21000}, far: {with: {form: 'far'}, at: 7, budget: 1400}},
  joints: {...PIPES, ...waste}, look: [.8, 0, .5],
  moving: {...lifts, 'shower-hot': wheelTurns([FACE + .006, WX, SMALL[0]], OUT), 'shower-cold': wheelTurns([FACE + .006, WX, SMALL[1]], OUT), hot: wheelTurns([FACE + .010, WX, BIG[0]], OUT), cold: wheelTurns([FACE + .010, WX, BIG[1]], OUT)},
  photos: [{file: 'harland-wolff/H1530.jpg', crop: [500, 420, 909, 1200], note: 'Olympic, H1530', light: 'day'}, {file: 'harland-wolff/H1537.jpg', note: 'Olympic, H1537', light: 'day'}, {file: 'other/gaps-wash/noaa.jpg', note: 'Titanic, the wreck', light: 'day'}],
  draw(g, p) {
    const {form, shower, long} = p.with, far = form === 'far', near = form === 'near'; tub(g, form, {long}); standing(g, p, form, {mat: PLATE}); rail(g, form, {x1: long - .20}); basket(g, form, long * .56);
    // --- the casing: painted sheet, its top swept up to the wall
    const y0 = -.150, y1 = WALL, x0 = -.030, sweep = far ? 2 : near ? 9 : 5, lid = Array.from({length: sweep + 1}, (_, i) => { const t = i / sweep; return [y0 + (y1 - .02 - y0) * t, 1.235 + .115 * t ** 2.4]; }), ring = [[y0, RIM + .004], [y1 - .02, RIM + .004], ...[...lid].reverse()];
    g.mat(PAINT); board(g, ring, x0, FACE, {back: true}); g.box([x0, y1 - .021, RIM + .004], [FACE - .006, y1, 1.37], {bevel: 0});
    if (!far) { g.mat('store/gunmetal'); lathe(g, [FACE - .030, y0, .985], [0, -1, 0], [[.008, 0], [.007, .0015], [.0005, .002]], 8); for (const t of [.35, .62, .88]) for (const x of [.0, FACE - .02]) { const y = y0 + (y1 - .02 - y0) * t; lathe(g, [x, y, 1.235 + .115 * t ** 2.4], [0, -.4, 1], [[.0055, 0], [.004, .0015], [.0005, .002]], near ? 8 : 5); } }
    // Its two plates and four wheels.
    g.mat(PLATE); const m = near ? 32 : far ? 8 : 16, plate = (zc, a, b, t) => g.loft([[0, FACE], [0, FACE + t * .6], [.006, FACE + t]].map(([d, x]) => oval(0, 0, a - d, b - d, 0, m, 4).map(([u, v]) => [x, WX + u, zc + v])).concat([Array.from({length: m}, () => [FACE + t, WX, zc])]), {closeU: true, creaseRow: [1, 2]});
    plate((SMALL[0] + SMALL[1]) / 2, .034, .088, .006); plate((BIG[0] + BIG[1]) / 2, .052, .150, .010);
    ['shower-hot', 'shower-cold'].forEach((k, i) => wheel(g, p, k, [FACE + .006, WX, SMALL[i]], OUT, .030, form, {stem: .070})); ['hot', 'cold'].forEach((k, i) => wheel(g, p, k, [FACE + .010, WX, BIG[i]], OUT, .044, form, {stem: .085}));
    if (!far) { g.mat(PLATE); g.tube([[FACE + .004, WX, 1.09], [FACE + .045, WX, 1.09]], .005, near ? 8 : 5, {caps: true}); }
    // The mouth under the casing that fills the bath.
    g.mat(PLATE); pipe(g, [[.120, WX, RIM + .02], [.120, WX, RIM - .02], [.150, WX, RIM - .055]], .017, form, {caps: true}); g.mat(VOID); if (!far) lathe(g, [.1505, WX, RIM - .0556], [.65, 0, -.76], [[.014, 0], [.0005, .0003]], 8);
    // From its overflow outside the end, down and into the pipe below: the dark pipe in H1530.
    g.mat('store/gunmetal'); pipe(g, [[.040, -.17, RIM - .10], [-.010, -.17, RIM - .12], [-.010, -.17, .26], [.09, -.17, .23]], .020, form);
    if (shower) { const x = .020, y = WALL - .040, z = 2.02; g.mat(PLATE); pipe(g, [[x, y, 1.33], [x, y, z], [x + .42, y - .28, z + .02], [x + .44, y - .30, z - .02]], .0105, form); if (!far) for (const h of [1.52, 1.88]) { g.box([x - .008, y, h - .006], [x + .008, WALL, h + .006], {bevel: .001}); } lathe(g, [x + .44, y - .30, z - .085], [0, 0, 1], [[.0005, 0], [.082, .001], [.084, .006], [.060, .030], [.016, .050], [.013, .070]], sides(form, 26, 12, 6)); }
    // The four pipes, from behind.
    g.mat(PAINT); for (const [k, [x, y, z]] of Object.entries(PIPES)) { const r = k[0] === 's' ? .017 : .013; g.tube([[x, y, z], [x0 + .01, y, z]], r, sides(form, 12, 7, 3)); }
  },
};
// The bath of the public bathrooms: valves with flanges on one pipe over the tap end, a spout with a
// hose, and the waste tube painted dark.
const VZ = RIM + .105, VX = .035, VY = {sc: -.255, sh: -.125, fh: .125, fc: .255}, FEET = Object.fromEntries(Object.entries(VY).map(([k, y]) => [k, [-.045, y, VZ]]));
export const plain = {
  name: 'bath-plain', label: 'Bath of a public bathroom', status: 'sister', ship: 'Olympic', mount: 'floor',
  evidence: 'A first-class public bath of Olympic, 1912 (ms-11, redrawn by computer: for the form only): valves with flanges and hand wheels, spout with a hose, standing waste on a bolted foot, rail; H1537 (Olympic): tub, rail; Aragon, 1905, H902: two valves on the wall pipes',
  note: 'Seen: two valves. The other pair is inferred from The Shipbuilder 1911, which gives the baths fresh and salt water, each hot and cold. That second and third class and crew had the same bath is inferred too. In the picture the pipes come from overhead.',
  budget: 6800, wear: 1, solid: true, material: IRON, options: {form: 'plain', long: LONG}, forms: {near: {with: {form: 'near'}, at: 1.4, budget: 20000}, far: {with: {form: 'far'}, at: 7, budget: 1250}},
  joints: {...FEET, ...waste}, look: [.8, 0, .4],
  moving: {...lifts, ...Object.fromEntries(Object.entries(VY).map(([k, y]) => [k, wheelTurns([VX, y, VZ + .052], [0, 0, 1])]))},
  photos: [{file: 'other/gaps-wash/ms-11-RMSOlympic-FirstClassPublicBath-1912.jpg', note: 'Olympic, 1912; redrawn by computer', light: 'day'}, {file: 'harland-wolff/H1537.jpg', note: 'Olympic, H1537', light: 'day'}],
  draw(g, p) {
    const {form, long} = p.with, far = form === 'far', near = form === 'near', n = sides(form, 16, 8, 4); tub(g, form, {long}); standing(g, p, form, {metal: GUN, mat: 'store/black-paint'}); rail(g, form, {metal: GUN, x1: long - .20});
    g.mat(GUN); g.tube([[VX, -.300, VZ], [VX, .300, VZ]], .015, n, {caps: true});
    for (const [k, y] of Object.entries(VY)) {
      g.mat(GUN); lathe(g, [VX, y - .034, VZ], [0, 1, 0], far ? [[.024, 0], [.024, .068]] : [[.017, 0], [.024, .008], [.029, .022], [.030, .034], [.029, .046], [.024, .060], [.017, .068]], n);
      lathe(g, [VX, y, VZ + .018], [0, 0, 1], far ? [[.018, 0], [.012, .034]] : [[.020, 0], [.020, .012], [.024, .014], [.024, .024], [.016, .027], [.015, .034]], sides(form, 8, 8, 4)); wheel(g, p, k, [VX, y, VZ + .052], [0, 0, 1], .034, form, {metal: GUN, stem: .046});
      // Its inlet behind, with a pair of flanges.
      g.mat(GUN); g.tube([[VX, y, VZ], [-.012, y, VZ]], .015, n); if (!far) { lathe(g, [-.020, y, VZ], [1, 0, 0], [[.015, 0], [.031, .001], [.031, .008], [.0305, .0085], [.031, .009], [.031, .017], [.015, .018]], near ? 20 : 10); if (near) for (let i = 0; i < 4; i++) { const q = (i + .5) * Math.PI / 2; lathe(g, [-.024, y + .023 * Math.cos(q), VZ + .023 * Math.sin(q)], [1, 0, 0], [[.0005, 0], [.0045, .0005], [.0045, .025], [.0005, .0255]], 6); } }
      g.mat(PAINT); g.tube([[-.045, y, VZ], [-.018, y, VZ]], .0145, sides(form, 12, 7, 3), {caps: true});
    }
    g.mat(GUN); g.tube(far ? [[VX, 0, VZ], [VX + .08, 0, VZ - .10]] : bend([[VX, 0, VZ], [VX + .060, 0, VZ - .006], [VX + .085, 0, VZ - .085]], .05, near ? 5 : 3), .017, n, {caps: true}); g.box([VX - .008, -.010, VZ + .012], [VX + .008, .010, VZ + .050], {bevel: .002});
    if (!far) { lathe(g, [VX + .080, 0, VZ - .070], [.3, 0, -.95], [[.019, 0], [.022, .003], [.022, .016], [.018, .020]], n); }
    g.mat(RUBBER); g.tube([[VX + .083, 0, VZ - .080], [VX + .094, 0, VZ - .16], [VX + .092, .004, FLOOR + .20], [VX + .100, .010, FLOOR + .12]], .0150, n, {caps: true});
    // Its two brackets on the end of the tub.
    g.mat(GUN); both(k => g.box([VX - .010, k * .19 - .013, RIM - .004], [VX + .010, k * .19 + .013, VZ - .010], {bevel: far ? 0 : .002}));
  },
};
export {clip, flange};
