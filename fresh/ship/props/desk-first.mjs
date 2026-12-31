// The writing table that the White Star plan of December 1911 marks in six of the larger cabins on C.
// No picture of one in an ordinary cabin is known. Its joinery is that of the dressing table of the
// same cabins (Fig. 111), its leather, rack and drawers are inferred. crew/props/desk-first.md.
// Axes: x out of the wall, y to the right, origin on the floor at the wall.
import {both, box} from '../trades/lower-kit.mjs';
import {WOODS, drawer, leg, line, pierced} from './_first-joinery.mjs';

const W = 1.02, D = .56, TOP = .755, T = .024;
export default {
  name: 'desk-first', label: 'Writing table, first class',
  evidence: 'White Star plan of December 1911: "WRITING TABLE" in six cabins on C, place and length; joinery after the dressing table of The Shipbuilder 1911, Fig. 111', status: 'inferred', ship: 'Titanic',
  note: 'Only its place and length are known. Legs, drawers, handles, lines and gallery are those of the dressing table of the same rooms. Leather, rack for paper and height are inferred.',
  mount: 'floor', budget: 2300, wear: 1, solid: true, material: WOODS.dark,
  options: {form: 'plain', style: 'inlaid'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 6500}, far: {with: {form: 'far'}, at: 6, budget: 330}},
  moving: {'drawer-left': {how: 'slide', axis: [1, 0, 0], from: 0, to: .26, rest: 0}, 'drawer-right': {how: 'slide', axis: [1, 0, 0], from: 0, to: .26, rest: 0}},
  look: [.3, 0, .8], photos: [],
  draw(g, p) {
    const {form, style} = p.with, far = form === 'far', inlaid = style === 'inlaid', wood = inlaid ? WOODS.dark : WOODS.mahogany, w = W / 2, X = D - .022, a = w - .020; g.step = 9; g.mat(wood);
    box(g, .004, -w, TOP - T, D, w, TOP, far ? 0 : .006); both(s => box(g, .012, s > 0 ? a - .018 : -a, .610, X, s > 0 ? a : -a + .018, TOP - T, 0)); box(g, .012, -a + .018, .610, .026, a - .018, TOP - T, 0);
    box(g, X - .018, -a + .018, .610, X, a - .018, .624, 0); box(g, X - .018, -.012, .624, X, .012, TOP - T, 0); box(g, X - .018, -a + .018, TOP - T - .010, X, a - .018, TOP - T, 0);
    both(s => both(k => leg(g, k > 0 ? X - .021 : .034, s * (a - .021), .640, .042, .024, form, k > 0)));
    for (const [n, y0, y1] of [['drawer-left', -a + .042, -.014], ['drawer-right', .014, a - .042]]) drawer(g, p, n, {x: X, y0, y1, z0: .626, z1: TOP - T - .012, deep: .42, wood, inlaid, form});
    // A skiver of leather let into the top, with a tooled line.
    g.mat('store/leather-green'); g.quad([.20, -w + .055, TOP + .0005], [D - .255, 0, 0], [0, W - .11, 0], {step: 9});
    if (!far) { g.mat('store/gilt-dull'); const x0 = .206, x1 = D - .061, y = w - .061, z = TOP + .0009; for (const x of [x0, x1]) g.quad([x, -y, z], [.0018, 0, 0], [0, 2 * y, 0], {step: 9}); both(s => g.quad([x0, s * y, z], [x1 - x0, 0, 0], [0, .0018, 0], {step: 9})); }
    // The rack for paper at the back: five boards under a shelf with a gallery.
    g.mat(wood); const h = TOP + .215, r = .30; box(g, .010, -r, TOP, .020, r, h, 0); box(g, .010, -r - .008, h, .165, r + .008, h + .010, far ? 0 : .003); for (const y of far ? [-r, r - .010] : [-r, -.105, .095, r - .010]) box(g, .020, y, TOP, .150, y + .010, h, 0); if (!far) { box(g, .020, -.095, TOP + .10, .145, .095, TOP + .107, 0); }
    if (inlaid) pierced(g, [.158, -r, h + .010], [.158, r, h + .010], .018, form); if (inlaid && !far) line(g, .165, -r, h + .002, r, h + .008, .001);
  },
};
