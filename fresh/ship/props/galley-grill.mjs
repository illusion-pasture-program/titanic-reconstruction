// Grill for the silver-grill menu: an iron case with bowed cheeks edged bright, two gridirons with
// long handles before the fire, a balanced hood, doors with brass hinges above and below.
// crew/props/galley-plant.md.
import {thing, CASTLE, IRON, STEEL, BRASS, FIRE, WHITE, bx, lying, bar, knob, pull, range, both} from './_galley.mjs';

export default thing({
  name: 'galley-grill', label: 'Grill', ...CASTLE, material: IRON, budget: 4400, solid: true,
  note: 'Four silver grills stood in the galley on D (Shipbuilder 1911, p. 101). Form after the grill at the right in RMG 20344; Mauretania’s were lined with white enamel (The Shipbuilder, 1907).',
  options: {long: .9, deep: .8, tall: 1.9}, joints: {flue: [-.3, 0, 1.9]}, look: [.3, 0, 1.0],
  photos: [{file: 'greenwich/RMG-20344.jpg', crop: [900, 180, 1280, 1060], note: 'Balmoral Castle, 1910'}],
  body(g, {long: L, deep: D, tall: T}, n) {
    const l = L / 2, x0 = -D / 2, x1 = D / 2 - .06, b = x1 - .26, zc = .92, zt = 1.36, N = n > 1 ? 10 : 5;
    // The cheek seen from the side: upright, bowed back over the fire, upright again.
    const line = [[x1, 0], [x1, zc - .06], ...range(0, 1, N).map(t => [x1 - (x1 - b) * (1 - Math.cos(t * Math.PI / 2)), zc + (zt - zc) * Math.sin(t * Math.PI / 2)]), [b, T - .10]];
    const out = [[x0, 0], ...line, [x0, T - .10]];
    for (const [y, f] of [[-l, true], [l, false], [-l + .03, false], [l - .03, true]]) { g.mat(Math.abs(y) < l - .01 ? WHITE : IRON); g.fill(out, ([x, z]) => [x, y, z], {flip: !f}); }
    g.mat(STEEL); both(k => { const y = k * (l - .015), a = .018; for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i]; g.quad([p[0], y - a, p[1]], [0, 2 * a, 0], [q[0] - p[0], 0, q[1] - p[1]]); } });
    g.mat(IRON); bx(g, x0, -l, .0, x0 + .02, l, T - .10, 0, '-z+z'); g.quad([x1 - .052, -l + .03, 0], [0, 2 * l - .06, 0], [0, 0, .86]); g.quad([b - .022, -l + .03, zt + .05], [0, 2 * l - .06, 0], [0, 0, T - zt - .14]); bx(g, x0 + .02, -l + .03, .84, x1 - .05, l - .03, .88, 0, '-x-y+y');
    // Below: two doors over two drawers; above the fire the hood, and over it two doors.
    for (const k of [-1, 1]) { const y = k * (l - .03) / 2, w = (l - .05) / 2; g.mat(IRON); bx(g, x1 - .05, y - w, .10, x1 - .02, y + w, .62, .006, '-x'); bx(g, x1 - .05, y - w, .66, x1 - .02, y + w, .82, .006, '-x'); g.mat(STEEL); for (const z of [.18, .54]) bx(g, x1 - .02, y + k * w - (k > 0 ? .20 : 0), z - .02, x1 - .012, y + k * w + (k > 0 ? 0 : .20), z + .02, .003 * (n - 1), '-x'); pull(g, x1 - .02, y - k * (w - .05), .38, .11, n); knob(g, x1 - .02, y, .74, .015, BRASS, 5 + n);
      g.mat(IRON); bx(g, b - .02, y - w, zt + .12, b + .012, y + w, T - .14, .006, '-x'); g.mat(BRASS); for (const z of [zt + .18, T - .20]) { bx(g, b + .012, y + k * w - (k > 0 ? .17 : 0), z - .016, b + .018, y + k * w + (k > 0 ? 0 : .17), z + .016, .002, '-x'); if (n > 1) lying(g, b + .012, y + k * (w - .17), z, [[.026, 0], [.026, .006], [.0005, .007]], 10); } knob(g, b + .012, y - k * (w - .06), zt + .28, .016, BRASS, 5 + n); }
    g.mat(IRON); g.loft(range(.30, .80, 4).map(t => { const a = t * Math.PI / 2; return [-l + .035, l - .035].map(y => [x1 - (x1 - b) * (1 - Math.cos(a)) - .02 + .0, y, zc + (zt - zc) * Math.sin(a) + .22 * (t - .3)]); }), {both: true}); for (const y of [-.12, .12]) pull(g, b + .16, y, 1.22, .10, n, {flat: true, mat: BRASS, out: .05});
    g.mat(IRON); bx(g, b - .02, -l + .03, zt, b + .005, l - .03, zt + .12, 0, '-x-y+y');
    // The fire at the back behind its bars, and the two gridirons in front of it.
    g.mat(FIRE); g.quad([x0 + .14, -l + .04, .90], [0, 2 * l - .08, 0], [0, 0, .30]); g.mat(STEEL); for (const y of range(-l + .07, l - .07, n > 1 ? 14 : 7)) bx(g, x0 + .15, y - .006, .89, x0 + .165, y + .006, 1.22, 0, '-z+z-x');
    for (const [z, d] of [[.95, 0], [1.05, .07]]) { const a = x0 + .20, c = x1 - .10 - d; g.mat(STEEL); for (const y of range(-l + .08, l - .08, n > 1 ? 15 : 8)) g.quad([a, y - .008, z], [c - a, 0, -.02], [0, .016, 0]); bx(g, c - .01, -l + .028, z - .034, c + .008, l - .028, z - .006, 0, ''); /* it slides in the cheeks */ g.mat(WHITE); bar(g, [[c, .1 - d * 3, z - .02], [c + .28, .1 - d * 3, z - .03]], .014, 5 + n); }
    // Cornice.
    g.mat(IRON); bx(g, x0, -l - .01, T - .10, b + .03, l + .01, T - .06, .004, ''); bx(g, x0, -l - .035, T - .06, b + .06, l + .035, T, .012, '');
  },
  far(g, {long: L, deep: D, tall: T}) { const l = L / 2, x0 = -D / 2, x1 = D / 2 - .06; g.mat(IRON); bx(g, x0, -l, 0, x1, l, .88, 0); bx(g, x0, -l, .88, x1 - .4, l, 1.30, 0, '-z+z'); bx(g, x0, -l, 1.30, x1 - .24, l, T, 0, ''); g.mat(STEEL); g.quad([x1 - .4, -l + .05, .96], [.32, 0, 0], [0, 2 * l - .1, 0]); both(k => g.quad([x1 + .002, k > 0 ? l - .03 : -l, 0], [0, .03, 0], [0, 0, .88])); },
});
