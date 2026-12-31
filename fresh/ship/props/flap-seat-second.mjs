// A seat of mahogany that lets down from the wall on two stays, for second-class cabins
// too small for the sofa berth. Folded, it stands flat against the wall: `pose: {seat: 1}`.
// crew/props/flap-seat-second.md.
// Axes: x out of the wall, y to the right; origin on the floor at the wall, under the middle.
import {both, box, slab, range} from '../trades/lower-kit.mjs';

const WOOD = 'store/mahogany', METAL = 'store/brass-browned~0', W = .23, D = .32, Z = .445, HINGE = [.026, 0, Z];

export default {
  name: 'flap-seat-second', label: 'Seat that folds to the wall',
  evidence: 'Olympic sale list 1935, lots 3017 to 3067: mahogany wall seats, four among three to seven cabins; form after the flap seats of third-class cabins (H1359, Laurentic, 1909)', status: 'similar', ship: 'Laurentic',
  note: 'That such seats were in these cabins is in the list. Form and size are taken from another ship, by eye. That it hangs on two brackets that fold with it is inferred.',
  mount: 'floor', budget: 700, wear: 1, solid: false, material: WOOD, foot: [0, -W, D, W],
  options: {form: 'plain'},
  forms: {far: {with: {form: 'far'}, at: 5, budget: 130}},
  look: [D / 2, 0, Z], photos: [],
  moving: {seat: {how: 'turn', at: HINGE, axis: [0, -1, 0], from: 0, to: 88, rest: 0}},
  draw(g, p) {
    const far = p.with.form === 'far'; g.step = .3; g.mat(WOOD);
    // Rail on the wall, with a foot under each hinge that carries the seat.
    box(g, 0, -W - .02, Z - .075, .024, W + .02, Z - .024, far ? 0 : .003);
    g.mat(METAL); both(k => { const y = k * W * .72; box(g, .024, y - .011, Z - .072, .030, y + .011, Z - .026, 0); });
    p.move('seat', () => {
      g.mat(WOOD);
      // A flat arm under the seat on each side goes up with it.
      if (!far) { g.mat(METAL); both(k => box(g, .030, k * W * .72 - .010, Z - .030, .26, k * W * .72 + .010, Z - .021, 0)); g.mat(WOOD); }
      if (far) box(g, .028, -W, Z - .022, D, W, Z, 0);
      else { const r = .05, ring = [[.028, -W], ...range(-Math.PI / 2, 0, 5).map(t => [D - r + r * Math.cos(t), -W + r + r * Math.sin(t)]), ...range(0, Math.PI / 2, 5).map(t => [D - r + r * Math.cos(t), W - r + r * Math.sin(t)]), [.028, W]]; slab(g, ring, [0, 0, Z - .022], [1, 0, 0], [0, 1, 0], [0, 0, .022]); g.mat(METAL); both(k => box(g, .030, k * W * .72 - .018, Z, .075, k * W * .72 + .018, Z + .002, 0)); }
    });
  },
};
