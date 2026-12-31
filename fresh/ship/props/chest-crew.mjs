// Chest of three drawers for seamen and petty officers. `wood`: painted grey for the men,
// mahogany for petty officers. crew/props/chest-crew.md.
// Axes: x out of the wall, y right, z up; origin on the floor at the wall, under the middle.
import {both, knob} from '../trades/lower-kit.mjs';
import {plank as box} from './_lower.mjs';

export const WIDE = 1.07, DEEP = .47, HIGH = .84;
export default {
  name: 'chest-crew', label: 'Chest of drawers of the crew',
  evidence: 'Sale list of Olympic, 1935: painted chests 3 ft 6 (lot 2622, two for six quartermasters; 2628, three for the lookout men), mahogany and stained ones of 3 ft 6 for carpenter, boatswain, joiner and lamp trimmer (2623 to 2627)', status: 'sister', ship: 'Olympic',
  note: 'Breadth, finish and owner from the list. Height, depth and three drawers inferred.',
  mount: 'floor', budget: 700, wear: 3, solid: true, material: 'store/grey-paint', foot: [0, -WIDE / 2, DEEP, WIDE / 2],
  options: {form: 'plain', wood: 'paint'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 90}}, look: [DEEP, 0, .5], photos: [],
  draw(g, p) {
    const {form, wood} = p.with, far = form === 'far', M = wood === 'paint' ? 'store/grey-paint' : 'store/mahogany', w = WIDE, d = DEEP, h = HIGH; g.step = 9; g.mat(M);
    box(g, 0, -w / 2, .06, d - .016, w / 2, h - .022, 0); box(g, 0, -w / 2 + .02, 0, d - .05, w / 2 - .02, .06, 0, '+z-z'); box(g, 0, -w / 2 - .012, h - .022, d + .012, w / 2 + .012, h, far ? 0 : .006);
    for (let j = 0; j < 3; j++) { const lo = .075 + j * .248; g.mat(M); box(g, d - .016, -w / 2 + .02, lo, d, w / 2 - .02, lo + .236, far ? 0 : .004, '-x'); if (far) continue; both(k => knob(g, d, k * .30, lo + .125, .017, wood === 'paint' ? 'store/ebonised' : M)); g.mat('store/brass-dull'); box(g, d, -.012, lo + .17, d + .002, .012, lo + .20, 0, '-x'); }
  },
};
