// The Prometheus electric heater of the first-class cabins, read off Fig. 128: an upright metal
// case with leaf mouldings, two fields of level glass tubes over one broad dark field, a low
// hipped lid of pierced metal that stands over on all sides, a dark plinth with round corners.
// crew/props/heater-cabin.md. `wide` is the wall it is given: .62 takes the usual size, .34 the
// small one. Axes: x out of the wall, y to the right, z up; origin on the floor at the wall.
import {box, range} from '../trades/lower-kit.mjs';
import {rounded} from './_cabin-electric.mjs';
import {slab} from '../trades/lower-kit.mjs';

const CASE = 'store/nickel-plate', DARK = 'store/iron-japanned';
export const SIZE = wide => wide > .5 ? {W: .42, H: .613, D: .175} : {W: .32, H: .467, D: .150};
export default {
  name: 'heater-cabin', label: 'Electric heater of a cabin',
  evidence: 'Shipbuilder 1911, Fig. 128 and p. 305: heaters of the Prometheus type, Olympic. p. 298: one in each first-class cabin. Sale list of Olympic, 1935: plated electric heaters in the cabins', status: 'sister', ship: 'Olympic',
  note: 'Read off Fig. 128, in shares of the breadth of the case: height 1.46, lid over it on both sides .05, plinth .10 high, upper fields two thirds of the front with eleven tubes, the lower with five. Inferred: the true breadth, .42; depth; the small size; that the plating was nickel.',
  mount: 'floor', budget: 2600, wear: 0, solid: true, material: CASE,
  options: {wide: .62, form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.3, budget: 9000}, far: {with: {form: 'far'}, at: 4, budget: 60}},
  look: [.17, 0, .3], photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0306_fig_128.jpg', crop: [0, 0, 1650, 2341], note: 'Olympic, Fig. 128', light: 'day'}],
  draw(g, p) {
    const {wide, form} = p.with, near = form === 'near', far = form === 'far', {W, H, D} = SIZE(wide), w = W / 2, u = W / .42, F = D - .012, z0 = .046 * u, lid = H - .052 * u, top = lid - .030 * u, split = z0 + (top - z0) * .335, in0 = .034 * u; g.step = 9;
    if (far) {
      g.mat(CASE); box(g, .004, -w, 0, F, w, lid, 0); box(g, 0, -w - .02, lid, F + .02, w + .02, H, 0);
      g.mat('store/glass-solid'); g.quad([F + .001, -w + in0, split], [0, W - 2 * in0, 0], [0, 0, top - split], {step: 9}); g.mat(DARK); g.quad([F + .001, -w + in0, z0 + .02], [0, W - 2 * in0, 0], [0, 0, split - z0 - .03], {step: 9}); return;
    }
    // Plinth, back, ends and corner posts.
    g.mat(DARK); const P = rounded(W + .020 * u, D, .022 * u, near ? 5 : 2).map(([y, x]) => [y, x]); slab(g, P, [D / 2, 0, 0], [0, 1, 0], [-1, 0, 0], [0, 0, z0 * .82]);
    g.mat(CASE); box(g, .004, -w, z0 * .82, F + .004, w, z0, .003); box(g, .004, -w, z0, .010, w, lid, 0);
    for (const s of [-1, 1]) { box(g, .010, s > 0 ? w - .006 : -w, z0, F, s > 0 ? w : -w + .006, lid, .001); box(g, F - .030, s > 0 ? w - in0 : -w, z0, F, s > 0 ? w : -w + in0, lid, .003); }
    const rail = (a, b, y0 = -w + in0, y1 = w - in0) => box(g, F - .016, y0, a, F, y1, b, .002);
    rail(top, lid); rail(z0, z0 + .020 * u); rail(split - .010 * u, split + .010 * u); rail(split + .010 * u, top, -.011 * u, .011 * u);
    g.mat(DARK); g.quad([F - .060, -w + .006, z0], [0, W - .012, 0], [0, 0, top - z0 + .02], {step: 9});
    // The tubes: clear ones above, dark ones below, each going into the posts at its ends.
    const n = near ? 8 : 6, a = -w + in0 - .003, m = .011 * u + .003, A = split + .010 * u, B = z0 + .020 * u, dz = (top - A) / 11, dl = (split - .010 * u - B) / 5;
    const tube = (y0, y1, z, r) => g.tube([[F - .024, y0, z], [F - .024, y1, z]], r, n);
    g.mat('store/glass-obscured'); for (let i = 0; i < 11; i++) { const z = A + dz * (i + .5); tube(a, -m + .006, z, dz * .40); tube(m - .006, -a, z, dz * .40); }
    g.mat('store/glass-solid'); if (near) for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const z = A + dz * (i + .5); g.mat(DARK); g.tube([[F - .024, s * (w - in0 - .001), z], [F - .024, s * (w - in0 - .016 * u), z]], dz * .43, 8); }
    g.mat('store/slate-black'); for (let i = 0; i < 5; i++) tube(a, -a, B + dl * (i + .5), dl * .36);
    // Leaf mouldings: on both posts, down the middle, along every rail; twined, thick as a finger.
    g.mat(CASE); const leaf = (Q, R, r) => {
      const l = Math.hypot(R[1] - Q[1], R[2] - Q[2]), up = Math.abs(R[2] - Q[2]) > l / 2; if (!near) { g.tube([Q, R], r, 5); return; }
      const k = Math.round(l / (r * 3.7)); g.tube(range(0, 1, k * 2).map(t => [Q[0], Q[1] + (R[1] - Q[1]) * t, Q[2] + (R[2] - Q[2]) * t]), t => r * (.62 + .38 * Math.abs(Math.sin(t * k * Math.PI))), 5);
      g.tube(range(0, 1, k * 3).map(t => { const q = t * k * Math.PI, v = r * .52; return [Q[0] + v * Math.cos(q), Q[1] + (R[1] - Q[1]) * t + (up ? v * Math.sin(q) : 0), Q[2] + (R[2] - Q[2]) * t + (up ? 0 : v * Math.sin(q))]; }), r * .55, 3);
    };
    const X = F + .001, y1 = w - .024 * u, r = .0062 * u; for (const s of [-1, 1]) { leaf([X, s * y1, z0 + .010], [X, s * y1, top + .010], r); leaf([X - .002, s * (w - .004), z0], [X - .002, s * (w - .004), lid - .004], r); }
    leaf([X, -y1, top + .008 * u], [X, y1, top + .008 * u], r); leaf([X, -y1, split], [X, y1, split], r); leaf([X, 0, split + .006], [X, 0, top + .004], r); leaf([X, -y1, z0 + .011 * u], [X, y1, z0 + .011 * u], r); leaf([X + .004, -w, z0 - .001], [X + .004, w, z0 - .001], r * .8);
    // The lid: a small cornice with teeth, a flat rim and the hipped pierced top.
    const o = .022 * u; g.mould([[0, 0], [.006 * u, .002], [.010 * u, .010 * u], [o, .016 * u], [o, .024 * u]], [[.004, -w, lid], [F, -w, lid], [F, w, lid], [.004, w, lid]]);
    if (near) for (const y of range(-w + .008, w - .008, 24)) box(g, F + .002, y - .0035, lid + .002, F + .012 * u, y + .0035, lid + .010 * u, 0);
    const z2 = lid + .024 * u, b = .060 * u, y0 = w + o, x1 = F + o, T = [[.004, -y0, z2], [x1, -y0, z2], [x1, y0, z2], [.004, y0, z2]], C = [[.004, -y0 + b, H], [x1 - b, -y0 + b, H], [x1 - b, y0 - b, H], [.004, y0 - b, H]], sub = (q, v) => q.map((e, i) => e - v[i]), mix = (q, v, t) => q.map((e, i) => e + (v[i] - e) * t);
    // Each hip: dark below, bars over it. A strip between two lines, split in steps so that it is flat.
    const hip = (q0, q1, c0, c1, bars) => {
      const lie = (s, t, up = 0) => { const v = mix(mix(q0, q1, s), mix(c0, c1, s), t); return [v[0], v[1], v[2] + up]; }, face = (s0, s1, t0, t1, up) => { const v = lie(s0, t0, up); slab(g, [[0, 0], [1, 0], [1, 1], [0, 1]], v, sub(lie(s1, t0, up), v), sub(lie(s0, t1, up), v), [0, 0, .0008]); };
      g.mat(DARK); const k = 5; for (let i = 0; i < k; i++) face(i / k, (i + 1) / k, 0, 1, -.002); g.mat(CASE); face(0, 1, 0, .16, 0); face(.02, .98, .84, 1, 0); for (let i = 0; i <= bars; i++) { const s = i / bars; face(Math.max(0, s - .18 / bars), Math.min(1, s + .18 / bars), .12, .9, 0); }
    };
    hip(T[1], T[2], C[1], C[2], near ? 30 : 12); hip(T[0], T[1], C[0], C[1], near ? 10 : 4); hip(T[2], T[3], C[2], C[3], near ? 10 : 4);
    g.mat(CASE); g.quad(C[0], sub(C[1], C[0]), sub(C[3], C[0]), {step: 9}); box(g, .004, -y0, z2 - .004, x1, y0, z2 - .001, 0);
  },
};
