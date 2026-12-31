// The bell indicator of a section of cabins: a glazed mahogany case with a window for each push,
// the bell under it, and below that the case of its cells. crew/props/bell-board.md.
// `rows` and `cols` of windows; `tell` [column, row] the window whose flag has dropped.
// Axes: x out of the wall, y to the right, z up; origin on the wall at the middle of the glass.
import {place} from '../core.mjs';
import {box, range, rim} from '../trades/lower-kit.mjs';
import {screw, sides} from './_cabin-electric.mjs';

const D = .095, WOOD = 'store/mahogany', BRASS = 'store/brass-polished';
export default {
  name: 'bell-board', label: 'Bell indicator',
  evidence: 'Sale list of Olympic, 1935: electric bell indicators in the passages, pantries and service rooms of decks A to G, of mahogany and one of oak. Shipbuilder 1911, p. 305: electric bells with indicators', status: 'sister', ship: 'Olympic',
  note: 'That there were such boards, where, and their wood is known. No picture of one of hers is known: the glazed case, the windows in rows with a dropping flag and the bell below are the common pattern of the makers of 1905 to 1912, so inferred.',
  mount: 'wall', up: 1.72, budget: 1300, wear: 0, solid: true, material: WOOD,
  options: {cols: 6, rows: 4, tell: null, cells: true, form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.4, budget: 5200}, far: {with: {form: 'far'}, at: 4, budget: 60}},
  look: [D, 0, -.1], photos: [],
  draw(g, p) {
    const {cols, rows, tell, cells, form} = p.with, near = form === 'near', far = form === 'far', w = cols === 6 ? .38 : .046 + cols * .0557 /* a board of three columns, for up to twelve pushes: .43 broad */, h = .20, X = D - .018; g.step = 9; g.mat(WOOD);
    if (far) { box(g, 0, -w, -h, D, w, h, 0); g.mat('store/slate-black'); g.quad([D + .001, -w + .04, -h + .04], [0, 2 * w - .08, 0], [0, 0, 2 * h - .08], {step: 9}); if (cells) { g.mat(WOOD); box(g, 0, -.20, -.61, .14, .20, -.43, 0); } return; }
    // Case with a cornice and a door frame.
    box(g, 0, -w, -h, .012, w, h, 0); for (const s of [-1, 1]) box(g, .012, s > 0 ? w - .014 : -w, -h, X, s > 0 ? w : -w + .014, h, .001); box(g, .012, -w + .014, h - .014, X, w - .014, h, 0); box(g, .012, -w + .014, -h, X, w - .014, -h + .014, 0);
    box(g, 0, -w - .012, h, D + .010, w + .012, h + .018, .005); box(g, 0, -w - .008, -h - .014, D + .006, w + .008, -h, .004);
    g.mat(WOOD); rim(g, X, -w, -h, w, h, .038, D - X);
    // Black glass with clear windows; behind each a white flag that drops, and its number plate.
    const Y0 = -w + .046, Y1 = w - .046, Z0 = -h + .046, Z1 = h - .046, dy = (Y1 - Y0) / cols, dz = (Z1 - Z0) / rows, face = D - .010;
    g.mat('store/slate-black'); g.quad([face, Y0 - .009, Z0 - .009], [0, Y1 - Y0 + .018, 0], [0, 0, Z1 - Z0 + .018], {step: 9});
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const y = Y0 + dy * (i + .5), z = Z1 - dz * (j + .5), a = dy * .36, b = dz * .24, on = tell && tell[0] === i && tell[1] === j;
      g.mat('store/china'); g.quad([face + .0008, y - a, z - dz * .40], [0, 2 * a, 0], [0, 0, dz * .16], {step: 9}); // the number of the cabin on a strip
      g.mat(on ? 'store/china' : 'store/iron-japanned'); g.quad([face + .0008, y - a, z - b * .5], [0, 2 * a, 0], [0, 0, 2 * b], {step: 9});
      if (near) { g.mat(BRASS); const r = .0012; for (const [p0, p1] of [[[y - a, z - b * .5], [y + a, z - b * .5]], [[y - a, z + b * 1.5], [y + a, z + b * 1.5]], [[y - a, z - b * .5], [y - a, z + b * 1.5]], [[y + a, z - b * .5], [y + a, z + b * 1.5]]]) g.box([face + .0006, Math.min(p0[0], p1[0]) - r, Math.min(p0[1], p1[1]) - r], [face + .0024, Math.max(p0[0], p1[0]) + r, Math.max(p0[1], p1[1]) + r], {bevel: 0, skip: '-x'}); }
    }
    // The bell: gong, hammer and the box of its coils on a back board. A knob sets the flags back.
    const zb = -h - .075; g.mat(WOOD); box(g, 0, -.115, zb - .055, .014, .115, -h - .014, .003); g.mat(BRASS); g.at(place(.014, .045, zb, 0, {tilt: Math.PI / 2}), () => g.turn([[.046, .020], [.045, .026], [.036, .036], [.018, .042], [.006, .0435], [.005, .048], [.0002, .049]], sides(form, 24, 12, 5))); g.mat('store/iron-japanned'); g.at(place(.014, .045, zb, 0, {tilt: Math.PI / 2}), () => g.turn([[.006, 0], [.006, .036]], 6));
    g.mat(WOOD); box(g, .014, -.100, zb - .034, .056, -.030, zb + .034, .003); g.mat('store/steel-turned'); g.tube([[.036, -.032, zb], [.036, -.008, zb + .010]], .0016, 4); g.at(place(.036, -.006, zb + .006), () => g.turn(range(-Math.PI / 2, Math.PI / 2, 4).map(q => [Math.max(.0002, .006 * Math.cos(q)), .006 + .006 * Math.sin(q)]), near ? 10 : 6));
    g.mat(BRASS); g.tube([[.080, w, -.10], [.080, w + .022, -.10]], .006, near ? 10 : 6, {caps: true});
    if (cells) { g.mat(WOOD); box(g, 0, -.20, -.61, .14, .20, -.43, .003); box(g, 0, -.208, -.43, .150, .208, -.418, .003); if (near) for (const s of [-1, 1]) screw(g, BRASS, .14, s * .17, -.52, .005, 10, s); }
    if (near) for (const [y, z] of [[-w + .019, h - .019], [w - .019, h - .019], [-w + .019, -h + .019], [w - .019, -h + .019]]) screw(g, BRASS, D, y, z, .0032, 8, y * 9);
  },
};
