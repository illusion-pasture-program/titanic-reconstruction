// Saucer lamp under the boat deck, over the promenade of A: a shallow iron dish on
// three feet, a dark ring that swings on a hinge and is held by a wing nut opposite,
// and a deep clear glass in it.
//
// Titanic, st0399 by the camera st0399e, two lamps of two: ring .246 across and .04
// deep, its middle .055 under the plating; glass .183 across. st0399 and st0339 looked at
// again: a flat dark drum up to the deck, the glass shallow, some .045 below the rim (.06 was
// drawn), dark within, and no bulb to be told, not lit: the dish is dark inside and the
// bulb clear. st0374 (Titanic): dark ring with
// lugs, pale glass, feet of a frame over it. Olympic, H1519: the same lamp shut and,
// beside it, one with its ring hanging open, so hinge, lug and the bulb upright in the
// middle can be seen. The feet are shorter here than Olympic's, as the size demands.
import {place} from '../core.mjs';

const R = .123, G = .0915, RING = [-.075, -.036], LOW = -.118, TAU = Math.PI * 2;
const IRON = 'store/iron-japanned~2', PAINT = 'store/gloss-white~1';

export default {
  name: 'deck-ceiling-lamp', label: 'Saucer lamp under the deck',
  evidence: 'st0399 (Titanic) for size and place; st0374 (Titanic); H1519 (Olympic) for hinge, lug and feet', status: 'sister', ship: 'Olympic',
  note: 'Sizes from Titanic. The feet, the hinge and the bulb follow Olympic. Thickness of the metal inferred.',
  mount: 'ceiling', budget: 2000, wear: 1, material: IRON,
  options: {far: false}, forms: {far: {with: {far: true}, at: 10}},
  joints: {wire: [-.10, 0, -.012]}, look: [0, 0, -.08],
  as: ['topside/ceiling-lamp'],
  photos: [{file: 'harland-wolff/H1519.jpg', crop: [370, 50, 510, 180], note: 'Olympic, lounge bay', light: 'day'}],

  draw(g, p) {
    const far = p.with.far, n = far ? 10 : 24;
    // The dish, painted with the deck, open below.
    // Far off the bowl is a solid pale one and the dish over it, a finger's breadth under the deck, is not seen from any side.
    if (!far) { g.mat(PAINT); g.turn([[.001, -.022], [.070, -.022], [.100, -.030], [.108, -.040]].reverse(), n);
      g.mat(IRON); g.turn([[.106, -.041], [.098, -.032], [.070, -.0245], [.001, -.0245]].reverse(), n); }
    g.mat(IRON); g.turn([[.112, -.037], [.112, -.001]], n);
    if (!far) for (let i = 0; i < 3; i++) { const a = (i + .25) / 3 * TAU, x = .082 * Math.cos(a), y = .082 * Math.sin(a); g.tube([[x, y, 0], [x, y, -.027]], .006, 8); g.at(place(x, y, -.004), () => g.turn([[.017, 0], [.017, .004]], 10)); }
    // The ring: a hollow section, its inner lip holding the glass.
    g.mat(IRON);
    const [lo, hi] = RING; g.turn(far ? [[G - .002, lo + .006], [R - .012, lo], [R, lo + .014], [R - .010, hi], [.100, hi + .002]] : [[G - .004, lo + .012], [G, lo + .003], [G + .010, lo], [R - .012, lo + .002], [R - .002, lo + .010], [R, lo + .020], [R - .004, hi - .004], [R - .012, hi], [.100, hi + .002]], n);
    if (!far) {
      g.box([-R - .016, -.017, hi - .022], [-R + .006, .017, hi + .004], {bevel: .003}); g.tube([[-R - .012, -.022, hi - .008], [-R - .012, .022, hi - .008]], .0055, 8, {caps: true});
      g.box([R - .006, -.011, lo + .010], [R + .015, .011, hi], {bevel: .003}); g.tube([[R + .009, 0, lo - .008], [R + .009, 0, hi + .008]], .0045, 8, {caps: true}); g.box([R + .006, -.014, lo - .012], [R + .012, .014, lo - .002], {bevel: .002});
    }
    // The glass, as deep as a soup plate, and the bulb.
    // Clear: in both photographs the dark of the dish shows through it. Far off the bowl
    // itself stands for the bulb, which is too small to be drawn there.
    if (!far) { g.mat('store/brass-dull');g.turn([[.012, -.044], [.012, -.022]], 12); g.mat('store/glass-clear'); g.turn([[.001, -.106], [.012, -.102], [.021, -.090], [.023, -.078], [.017, -.060], [.011, -.044]], 14); }
    g.mat(far ? 'store/lamp-glass' : 'store/glass-clear'); const D = lo + .008 - LOW, arc = far ? [1, .7, 0] : [1, .96, .86, .7, .5, .26, 0];
    g.turn(arc.map(t => [Math.max(.0005, G * t), LOW + D * (1 - Math.sqrt(1 - t * t * .995))]).reverse(), n);
    g.lamp([0, 0, LOW - .02], [1, .72, .42], 1.65, .08);
  },
};
