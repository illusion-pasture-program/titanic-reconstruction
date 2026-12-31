// The hanging wardrobe that stands at the foot of the berths in a second-class cabin:
// one panelled door, two drawers under it. No picture shows one; the sale list of
// Olympic names and measures them. crew/props/wardrobe-second.md.
//
// Axes: x out of the wall, y to the right of whoever faces it. Origin on the floor at the
// wall, under the middle. `wide` in metres; the list has 1 ft 6 to 3 ft.
import {place} from '../core.mjs';
import {both, box, rim, turned} from '../trades/lower-kit.mjs';

const WOOD = 'store/mahogany', H = 2.03;
export const WIDTHS = [.457, .533, .610, .686, .762, .838, .914];   // 1 ft 6, then by 3 inches to 3 ft
// A knob of the washstand of the same cabins (E 89, E 90).
const KNOB = [[.012, 0], [.007, .006], [.008, .014], [.019, .020], [.017, .027], [.0005, .030]];

export default {
  name: 'wardrobe-second', label: 'Wardrobe of a second-class cabin',
  evidence: 'Olympic sale list 1935, lots 3017 to 3059: mahogany hanging wardrobes, 1 ft 6 to 3 ft, panelled door, two drawers under, two bunks at the side. Mouldings and knobs after the washstand of E 89 and E 90 (Greenwich 20503, 20504)', status: 'sister', ship: 'Olympic',
  note: 'Breadths, door, drawers and wood are in the list. Height, depth, mouldings, lock and hinges are inferred: no picture shows this piece.',
  mount: 'floor', budget: 2600, wear: 1, solid: true, material: WOOD,
  options: {form: 'plain', wide: .686, deep: .66},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 5000}, far: {with: {form: 'far'}, at: 6, budget: 260}},
  look: [.66, 0, 1.2],
  photos: [],
  draw(g, p) {
    const {form, wide: W, deep: D} = p.with, w = W / 2, near = form === 'near', far = form === 'far', bev = far ? 0 : .004; g.step = far ? .7 : .22;
    const over = Math.min(.018, .02); g.mat(WOOD);
    box(g, .004, -w, .06, D - .018, w, H - .06, bev); box(g, .004, -w, 0, D - .036, w, .06, 0);
    // Cornice: a cove under a flat top. It does not pass the sides, where the berths stand.
    box(g, .004, -w, H - .06, D + .006, w, H - .03, bev); box(g, .004, -w, H - .03, D + over, w, H, far ? 0 : .007);
    const x = D - .018, a = -w + .012, b = w - .012;
    if (far) { box(g, x, a, .46, D, b, H - .085, 0); box(g, x, a, .075, D, b, .255, 0); box(g, x, a, .265, D, b, .445, 0); g.mat('store/porcelain'); for (const z of [.165, .355]) both(k => box(g, D, k * W * .27 - .015, z - .015, D + .028, k * W * .27 + .015, z + .015, 0)); return; }
    // The door: stiles and rails round one sunk panel with a raised field.
    const st = Math.min(.085, W * .16), z0 = .46, z1 = H - .085;
    box(g, x, a, z0, D, a + st, z1, .002); box(g, x, b - st, z0, D, b, z1, .002); box(g, x, a + st, z0, D, b - st, z0 + .10, .002); box(g, x, a + st, z1 - .09, D, b - st, z1, .002);
    g.quad([D - .012, a + st, z0 + .10], [0, b - a - 2 * st, 0], [0, 0, z1 - z0 - .19], {step: .22});
    rim(g, D - .012, a + st, z0 + .10, b - st, z1 - .09, .024, .016); if (near) rim(g, D - .012, a + st + .03, z0 + .13, b - st - .03, z1 - .12, .014, .006);
    box(g, D - .012, a + st + .055, z0 + .155, D - .006, b - st - .055, z1 - .145, .005);
    for (const [c, d] of [[.075, .255], [.265, .445]]) {
      g.mat(WOOD); box(g, x, a, c, D, b, d, .003); rim(g, D, a + .028, c + .025, b - .028, d - .025, .012, .006);
      both(k => { g.mat('store/porcelain'); turned(g, D, k * W * .27, (c + d) / 2, KNOB, near ? 16 : 8); });
    }
    // Lock plate with its drop ring at the right, three hinges at the left.
    g.mat('store/brass-polished'); box(g, D, b - st / 2 - .014, 1.09, D + .003, b - st / 2 + .014, 1.20, .001);
    turned(g, D + .003, b - st / 2, 1.165, [[.010, 0], [.006, .004], [.006, .012], [.014, .018], [.012, .028], [.0005, .031]], near ? 14 : 8);
    if (near) { g.mat('store/ink-black'); g.quad([D + .0035, b - st / 2 - .002, 1.108], [0, .004, 0], [0, 0, .014], {step: 9}); g.mat('store/brass-polished'); }
    for (const z of [.62, 1.2, 1.80]) g.at(place(D, a + .001, z - .035), () => g.turn([[.0005, 0], [.005, 0], [.005, .07], [.0005, .07]], near ? 8 : 5));
  },
};
