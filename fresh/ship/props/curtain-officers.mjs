// Red repp curtains on a mahogany rail, for the windows and the beds of the officers' quarters.
//
// Sale list of Olympic, 1935 (Knight, Frank & Rutley): First and Second Officer, three curtain rods and hooks
// each, and eight red repp curtains for the rooms of that corridor (lots 91, 92, 100); Third A and B, "three
// mahogany curtain rails, hooks and brackets, three red repp curtains" (106, 112); Fourth, three rails and four
// curtains (119); Fifth and Sixth, six rails and five curtains (141). The Chief had a rod named as that of the
// bed, one at the door and two more, with printed linen (169). So: a rail at the window and one at the bed.
// The third, at the door, is not fitted. Inferred: thickness of rail, brackets, folds, how far down they come.
//
// Axes: y along the rail, x out into the room, z up; origin on the wall (window) or on the middle of the rail (bed).
import {place} from '../core.mjs';
import {surface} from '../trades/lower-kit.mjs';

const WOOD = 'store/mahogany', BRASS = 'store/brass-lacquered', CLOTH = 'store/rep-red', TAU = Math.PI * 2;
export const OUT = .062, R = .011;
const lathe = (g, o, X, Y, Z, prof, n) => g.at({X, Y, Z, o, flip: false}, () => g.turn(prof, n));
const alongY = (g, o, prof, n) => lathe(g, o, [0, 0, 1], [1, 0, 0], [0, 1, 0], prof, n), outX = (g, o, prof, n) => lathe(g, o, [0, 1, 0], [0, 0, 1], [1, 0, 0], prof, n), upZ = (g, o, prof, n) => lathe(g, o, [1, 0, 0], [0, 1, 0], [0, 0, 1], prof, n);

export default {
  name: 'curtain-officers', label: 'Curtain of red repp on a mahogany rail', evidence: 'Sale list of Olympic, 1935, lots 91, 92, 100, 106, 112, 119, 141, 169', status: 'sister', ship: 'Olympic',
  note: 'Stuff, rails and their number are of 1935 and of Olympic; that Titanic had them in 1912, which rail hung where, and the form are inferred.',
  mount: 'wall', up: 2.19, budget: 9000, wear: 1, solid: false, material: CLOTH,
  // wide: length of the rail. drop: how far down the cloth comes. hand: one curtain, drawn to the end 1 (+y) or -1; 0, one at each end.
  // stem: length of the stay from the rail up to the deckhead at the other end, 0 for a flange on a wall there.
  // cloth: of the store. each: how far one curtain of a window reaches from its end of the rail, 0 for drawn well aside.
  // free: a bed's rail that ends short of the wall by the pillow too, on a stay like the other end.
  options: {form: 'plain', on: 'window', wide: .80, drop: 1.12, hand: 0, stem: 0, free: false, cloth: CLOTH, each: 0},
  forms: {far: {with: {form: 'far'}, at: 5, budget: 1500}}, look: [.06, 0, -.5], photos: [],
  draw(g, p) {
    const {form, on, wide, drop, hand, stem} = p.with, far = form === 'far', n = far ? 6 : 12, bed = on === 'bed', x = bed ? 0 : OUT, h = wide / 2; g.step = 9;
    g.mat(WOOD); alongY(g, [x, 0, 0], [[0, -h], [R, -h], [R, h], [0, h]], n);
    if (!bed) for (const s of [-1, 1]) {
      // Turned knob at the end, and a bracket: a brass rose on the wall, an arm and an eye round the rail.
      const e = s * h; if (!far) { g.mat(WOOD); alongY(g, [x, e, 0], s > 0 ? [[R, -.002], [.016, 0], [.016, .005], [.010, .008], [.017, .018], [.014, .030], [0, .035]] : [[0, -.035], [.014, -.030], [.017, -.018], [.010, -.008], [.016, -.005], [.016, 0], [R, .002]], 14); }
      const b = s * (h - .030); g.mat(BRASS); outX(g, [0, b, 0], [[.019, 0], [.019, .003], [.012, .006], [.005, .009], [.005, x - R]], n); alongY(g, [x, b, 0], [[R, -.007], [R + .004, -.006], [R + .004, .006], [R, .007]], n);
    } else for (const s of [-1, 1]) {
      g.mat(BRASS); if (s === hand && !p.with.free || !stem) alongY(g, [0, s * h, 0], s > 0 ? [[R, -.018], [R + .004, -.016], [R + .005, -.006], [.024, -.004], [.024, 0], [0, 0]] : [[0, 0], [.024, 0], [.024, .004], [R + .005, .006], [R + .004, .016], [R, .018]], n);
      else { const y = s * (h - .02); upZ(g, [0, y, 0], [[.0045, R], [.0045, stem - .012], [.010, stem - .008], [.022, stem - .004], [.022, stem]], n); alongY(g, [0, y, 0], [[R, -.008], [R + .004, -.007], [R + .004, .007], [R, .008]], n); g.mat(WOOD); alongY(g, [0, s * h, 0], s > 0 ? [[R, -.002], [.016, 0], [.017, .014], [0, .022]] : [[0, -.022], [.017, -.014], [.016, 0], [R, .002]], n); }
    }
    // Each curtain is drawn aside and hangs in folds from brass rings, narrowed a little under the rail.
    const full = bed ? .34 : p.with.each || Math.min(.17, wide * .21), sides = hand ? [hand] : [-1, 1], folds = bed ? 9 : 5, cloth = full * 2.6, top = -R - .020;
    for (const s of sides) {
      const outer = h - (bed ? .035 : .055), turn = s > 0 ? 1.3 : 0, at = (a, z) => { const t = (top - z) / (drop + top), w = full * (.86 + .10 * t + .08 * Math.sin(t * 5 + turn)), q = a * folds * TAU, d = (.013 + .010 * Math.min(1, t * 4)) * (bed ? 1.2 : 1), v = .5 * Math.sin(z * 4.2 + turn) + .3 * Math.sin(z * 9 + 2 * turn); return [x + d * (Math.sin(q + v) + .28 * Math.sin(q * 2.3 + z * 5)), s * (outer - w * a) + d * .3 * Math.cos(q * .5 + z * 3), z]; };
      surface(g, p.with.cloth,(u, v) => at(u / cloth, -drop + v), cloth, drop + top, folds * (far ? 3 : 9), far ? 3 : 14, {two: true});
      if (!far) { g.mat(BRASS); for (let i = 0; i <= folds; i++) { const [, y] = at(i / folds, top); g.tube(Array.from({length: 11}, (_, k) => [x + (R + .006) * Math.sin(k / 10 * TAU), y, (R + .006) * Math.cos(k / 10 * TAU) - .005]), .0014, 4); g.tube([[x, y, -R - .011], [x, y, top - .006]], .0014, 4); } }
    }
  },
};
