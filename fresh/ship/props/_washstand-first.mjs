// The fixed washstand of a first-class cabin, with one basin or two: a marble slab with the basins
// let into it, a dark cupboard under it, and over it a shelf and a glass with an arched head for
// each basin. The Shipbuilder 1911, Fig. 110 (two basins, C 117) and Fig. 108 (one), Olympic.
// The plan of December 1911 gives length and place. crew/props/washstand-first.md.
// Height of the slab: 2 ft 6. In st0375 (A-37) the camera lay on it; with the front edge .55 from the
// wall the blurred edge reads .757 over the floor (camera of crew/photos/a37.json, good to about .05).
//
// Axes: x out of the wall, y to the right of whoever faces it. Origin on the floor at the wall, under the middle.
import {place} from '../core.mjs';
import {both, box, rim, range} from '../trades/lower-kit.mjs';
import {hoop, knob, pierced} from './_first-joinery.mjs';

const WOOD = 'store/mahogany-dark', PLATE = 'store/nickel-plate', WARE = 'store/porcelain', D = .55, TOP = .762, T = .028, HEAD = 1.900;
const BOWL = {x: .300, a: .168, b: .208};   // middle from the wall, half depth, half breadth

// The basin as one sees it from above: straight along its back, round in front, by the angle q.
const reach = q => { const c = Math.cos(q), s = Math.sin(q), n = c > 0 ? 2.3 : 5; return (Math.abs(c / BOWL.a) ** n + Math.abs(s / BOWL.b) ** n) ** (-1 / n); };

export default function washstand(bowls, W) {
  const w = W / 2, bay = W / bowls, at = bowls === 2 ? [-bay / 2, bay / 2] : [0], pairs = at.map((_, i) => i ? 'b' : 'a');
  // The two doors of the short one meet in the middle, 3 mm apart.
  const hinge = w - .035, door = W > 1 ? .46 : hinge + .0005, X = D - .045;
  const moving = {
    'door-left': {how: 'turn', at: [X + .018, -hinge, 0], axis: [0, 0, 1], from: 0, to: -95, rest: 0},
    'door-right': {how: 'turn', at: [X + .018, hinge, 0], axis: [0, 0, 1], from: 0, to: 95, rest: 0},
  };
  at.forEach((y, i) => { for (const [n, k] of [['hot', -1], ['cold', 1]]) moving[`${n}-${pairs[i]}`] = {how: 'turn', at: [.085, y + k * .115, 0], axis: [0, 0, 1], from: 0, to: k * -80, rest: 0}; });
  return {
    label: bowls === 2 ? 'Washstand with two basins, first class' : 'Washstand with one basin, first class',
    evidence: 'The Shipbuilder 1911, Fig. 110 (two basins) and Fig. 108 (one basin), Olympic; White Star plan of first-class accommodation, December 1911: "W.B.", fixed, with length and number of basins', status: 'sister', ship: 'Olympic',
    note: 'Seen: marble slab, basins straight behind and round in front, plated taps with a lever, dark frame, arched glass, shelf. Length and depth from the plan. Inferred: heights, the cupboard below, the second tap of each basin, the waste.',
    mount: 'floor', budget: bowls === 2 ? 5200 : 3600, wear: 1, solid: true, material: WOOD,
    options: {form: 'plain', marble: 'grey'},   // grey: Fig. 110; white: Fig. 108
    forms: {near: {with: {form: 'near'}, at: 1.2, budget: bowls === 2 ? 14000 : 9000}, far: {with: {form: 'far'}, at: 6, budget: bowls === 2 ? 900 : 560}},
    moving, look: [.30, at[0], .9],
    // Where the ship's water and waste meet it, inside the cupboard; and where a glass may stand.
    joints: {water: [.03, 0, .30], waste: [.03, .10, .22], tumbler: [.09, at[0], 1.066]},
    photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_110.jpg', crop: [0, 0, 900, 1922], note: 'Olympic, Fig. 110', light: 'day'}, {file: '../cleanTitanic2/evidence/magazine/figures/p0289_fig_108.jpg', crop: [2100, 1500, 3000, 1951], note: 'Olympic, Fig. 108', light: 'day'}],
    draw(g, p) {
      const {form, marble} = p.with, near = form === 'near', far = form === 'far', n = near ? 48 : far ? 12 : 26; g.step = 9;
      // --- the cupboard
      g.mat(WOOD); box(g, .004, -w + .02, .07, X, w - .02, TOP - T, 0, '+x+z'); box(g, .004, -w + .035, 0, X - .035, w - .035, .07, 0);
      const st = w - .02, f0 = .100, f1 = TOP - T - .075;
      box(g, X, -st, .07, X + .020, st, f0, 0); box(g, X, -st, f1, X + .020, st, TOP - T, 0); both(s => box(g, X, s > 0 ? hinge : -st, f0, X + .020, s > 0 ? st : -hinge, f1, 0));
      if (!far) { rim(g, X + .020, -st + .02, f1 + .016, st - .02, TOP - T - .016, .010, .004); }
      both(s => p.move(s < 0 ? 'door-left' : 'door-right', () => {
        const [a, b] = s < 0 ? [-hinge + .001, -hinge + door - .002] : [hinge - door + .002, hinge - .001], r = .062; g.mat(WOOD);
        if (far) box(g, X, a, f0 + .002, X + .020, b, f1 - .002, 0); else {
          box(g, X, a, f0 + .002, X + .020, a + r, f1 - .002, .001); box(g, X, b - r, f0 + .002, X + .020, b, f1 - .002, .001); box(g, X, a + r, f0 + .002, X + .020, b - r, f0 + r, 0); box(g, X, a + r, f1 - r, X + .020, b - r, f1 - .002, 0);
          box(g, X + .001, a + r, f0 + r, X + .008, b - r, f1 - r, 0); rim(g, X + .008, a + r, f0 + r, b - r, f1 - r, .016, .012);
        }
        knob(g, X + .020, s < 0 ? b - .030 : a + .030, .47, .012, form, PLATE);
      }));
      // Between the doors of the long one: three drawers' fronts in the figure of the rest, fixed.
      if (W > 1) { const c = hinge - door; g.mat(WOOD); box(g, X, -c, f0, X + .019, c, f1, 0); if (!far) for (const [z0, z1] of [[f0 + .01, .29], [.30, .49], [.50, f1 - .01]]) { g.mat(WOOD); rim(g, X + .019, -c + .02, z0, c - .02, z1, .012, .005); both(k => knob(g, X + .019, k * c * .5, (z0 + z1) / 2, .011, form, PLATE)); } }
      if (!far) { g.mat('store/void'); g.quad([X - .004, -hinge, f0], [0, 2 * hinge, 0], [0, 0, f1 - f0], {step: 9}); }
      // --- the slab, with a hole for each basin
      const STONE = marble === 'white' ? 'store/marble-white' : 'store/marble-grey', z = TOP;
      g.mat(STONE); const x0 = .002, x1 = D, lip = far ? 0 : .006;
      for (const [i, y] of at.entries()) {
        const [ya, yb] = [i ? 0 : -w, bowls === 2 && !i ? 0 : w], [ea, eb] = [ya + (ya === -w ? lip : 0), yb - (yb === w ? lip : 0)], corners = [[x0, ea], [x1 - lip, ea], [x1 - lip, eb], [x0, eb]].map(([a, b]) => Math.atan2(b - y, a - BOWL.x)), Q = [...range(0, 2 * Math.PI, n).slice(0, -1).map(q => Math.atan2(Math.sin(q), Math.cos(q))), ...corners].sort((a, b) => a - b).filter((q, j, l) => !j || q - l[j - 1] > 1e-3);
        const edge = q => { const c = Math.cos(q), s = Math.sin(q); return Math.min(c > 1e-9 ? (x1 - lip - BOWL.x) / c : c < -1e-9 ? (x0 - BOWL.x) / c : 9, s > 1e-9 ? (yb - (yb === w ? lip : 0) - y) / s : s < -1e-9 ? (ya + (ya === -w ? lip : 0) - y) / s : 9); };
        const P = (q, r, h) => g.vertex([BOWL.x + r * Math.cos(q), y + r * Math.sin(q), h], [0, 0, 1], [BOWL.x + r * Math.cos(q), y + r * Math.sin(q)]);
        const hole = Q.map(q => P(q, reach(q), z)), rimmed = Q.map(q => P(q, edge(q), z));
        Q.forEach((_, j) => { const k = (j + 1) % Q.length; g.tri(hole[j], rimmed[j], rimmed[k]); g.tri(hole[j], rimmed[k], hole[k]); });
        // The basin itself, from the edge of the stone down to the waste.
        g.mat(WARE); const rows = (far ? [[1, 0], [.80, .10], [.10, .145]] : [[1, 0], [1, .024], [.985, .030], [.965, .050], [.925, .085], [.84, .115], [.66, .136], [.40, .146], [.10, .150]]).map(([k, d]) => range(0, 2 * Math.PI, n).slice(0, -1).map(q => [BOWL.x - (1 - k) * .03 + reach(q) * k * Math.cos(q), y + reach(q) * k * Math.sin(q), z - d]));
        g.loft(rows, {closeU: true}); g.mat(PLATE); g.at(place(BOWL.x - .027, y, z - .152), () => g.turn([[.024, 0], [.024, .004], [.017, .004], [.015, .001], [.0004, .001]], far ? 6 : 14));
        g.mat(STONE);
      }
      // Its rounded front and ends, and the upstand at the wall.
      if (!far) { const o = [[-lip, 0], [-.002, -.002], [0, -lip], [0, -T + .004], [-.004, -T]].reverse(); g.mould(o, [[x0, -w, z], [x1, -w, z], [x1, w, z], [x0, w, z]]); for (const [a, b, c, d] of [[X - .02, -w + .003, x1 - .003, w - .003], [x0, -w + .003, X - .02, -w + .03], [x0, w - .03, X - .02, w - .003]]) g.quad([a, b, z - T], [0, d - b, 0], [c - a, 0, 0], {step: 9}); box(g, .002, -w, z, .022, w, z + .110, .003); }
      else { box(g, x0, -w, z - T, x1, w, z - .0002, 0, '+z'); box(g, .002, -w, z, .022, w, z + .11, 0); }
      // --- taps: two pillars to a basin, each with a drooping spout and a lever
      at.forEach((y, i) => both(k => {
        const yy = y + k * .115, h = 8; g.mat(PLATE);
        if (!far) { g.at(place(.085, yy, z), () => g.turn([[.024, 0], [.024, .004], [.015, .010], [.011, .020], [.011, .050], [.014, .056], [.014, .066], [.009, .072]], near ? 16 : h)); g.tube([[.090, yy, z + .046], [.120, yy, z + .064], [.150, yy, z + .066], [.172, yy, z + .052], [.178, yy, z + .036]], t => .0088 - .0015 * t, near ? 12 : 6, {caps: true}); }
        p.move(`${k < 0 ? 'hot' : 'cold'}-${pairs[i]}`, () => { g.mat(PLATE); if (far) return box(g, .078, yy - .007, z, .150, yy + .007, z + .075, 0); g.at(place(.085, yy, z + .072), () => g.turn([[.008, 0], [.011, .004], [.011, .012], [.006, .018], [.0004, .020]], near ? 14 : 7)); g.tube([[.085, yy, z + .080], [.115, yy + k * .004, z + .088], [.135, yy + k * .006, z + .090]], t => .0042 - .001 * t, near ? 10 : 5, {caps: true}); g.mat(WARE); g.at(place(.142, yy + k * .007, z + .083), () => g.turn([[.0004, 0], [.006, .002], [.008, .007], [.006, .012], [.0004, .014]], near ? 12 : 6)); });
      }));
      // A soap dish between the taps, in the ware of the basins.
      if (!far) for (const y of at) { g.mat(WARE); const c = [.062, y, z]; g.loft([[.034, .001], [.040, .016], [.041, .019], [.037, .019], [.028, .008], [.002, .007]].map(([r, h]) => range(0, 2 * Math.PI, near ? 24 : 12).slice(0, -1).map(q => [c[0] + r * .8 * Math.cos(q), c[1] + r * 1.25 * Math.sin(q), z + h])), {closeU: true}); }
      // --- over it: back, shelf, one arched glass to a basin, cornice
      const z0 = z + .110; g.mat(WOOD); box(g, .002, -w, z0, .018, w, 1.062, 0);
      box(g, .002, -w, 1.050, .135, w, 1.066, far ? 0 : .003); if (!far) for (const y of bowls === 2 ? [-w + .03, 0, w - .03] : [-w + .03, w - .03]) { g.mat(WOOD); const r = [[.018, .955], [.030, .960], [.045, .990], [.090, 1.022], [.120, 1.050], [.018, 1.050]]; r.forEach((q, j) => { const e = r[(j + 1) % r.length]; g.quad([q[0], y - .009, q[1]], [e[0] - q[0], 0, e[1] - q[1]], [0, .018, 0], {step: 9}); }); g.fill(r, ([x, u]) => [x, y - .009, u], {step: 9}); g.fill(r, ([x, u]) => [x, y + .009, u], {step: 9, flip: true}); }
      if (!far) pierced(g, [.130, -w + .01, 1.066], [.130, w - .01, 1.066], .022, form, WOOD);
      const m = far ? 8 : near ? 32 : 20, zb = 1.110, zs = 1.560, za = 1.720, zt = 1.800, half = bay / 2, gl = half - .085;
      for (const y of at) {
        // From the left foot round to the left springing: as many points outside as in.
        const A = range(0, 1, m), inner = [[-gl, zb], [gl, zb], ...A.map(t => [gl * Math.cos(t * Math.PI), zs + (za - zs) * Math.sin(t * Math.PI)])], ray = t => t <= .25 ? [half, zs + (zt - zs) * t * 4] : t < .75 ? [half * (2 - 4 * t), zt] : [-half, zt - (zt - zs) * (t - .75) * 4], outer = [[-half, 1.066], [half, 1.066], ...A.map(ray)];
        const S = l => l.map(([a, b]) => [y + a, b]); g.mat(WOOD); hoop(g, S(outer), S(inner), .002, .032);
        if (!far) { g.mould([[.018, 0], [.012, .010], [.004, .010], [0, 0]], S(inner).map(q => [.032, ...q]), {closed: true, up: [1, 0, 0]}); both(s => { g.at(place(.034, y + s * (half - .036), 1.075), () => g.turn([[.018, 0], [.018, .03], [.012, .036], [.015, .046], [.010, .10], [.013, .24], [.011, .60], [.015, .64], [.012, .65], [.018, .66], [.018, .70]], near ? 14 : 7)); }); }
        g.mat('store/mirror'); g.fill(S(inner), ([a, b]) => [.020, a, b], {step: 9});
      }
      g.mat(WOOD); if (far) box(g, .002, -w - .02, zt, .085, w + .02, HEAD, 0);
      else { box(g, .002, -w, zt, .046, w, HEAD - .035, 0); g.mould([[0, 0], [.006, .004], [.012, .020], [.030, .040], [.034, .052], [.040, .054], [.040, .070], [0, .070]], [[.002, -w, HEAD - .070], [.046, -w, HEAD - .070], [.046, w, HEAD - .070], [.002, w, HEAD - .070]]); g.quad([.002, -w - .038, HEAD], [.082, 0, 0], [0, W + .076, 0], {step: 9}); }
    },
  };
}
