// Painted lockers of the crew: small doors in threes, one over another. `cols` stacks beside
// each other: 1 has three doors on 1 ft 9, 2 has six on 3 ft 7. crew/props/lockers-crew.md.
// Axes: x out of the wall, y right, z up; origin on the floor at the wall, under the middle.
import {range, rim, turned} from '../trades/lower-kit.mjs';
import {plank as box} from './_lower.mjs';

export const COL = .544, DEEP = .40, HIGH = 1.83;
const PAINT = 'store/grey-paint', BRASS = 'store/brass-dull';
export default {
  name: 'lockers-crew', label: 'Lockers of the crew',
  evidence: 'Sale list of Olympic, 1935: painted lockers in the rooms of the crew, lot 2622 (six doors 3 ft 7, three doors 1 ft 9), 2636 to 2664 (up to twenty doors for fourteen men)', status: 'sister', ship: 'Olympic',
  note: 'Breadth and number of doors from the list: 3 ft 7 for six is twice 1 ft 9 for three, so they stand in threes. Height, depth, the order of the doors and the grey are inferred.',
  mount: 'floor', budget: 2600, wear: 3, solid: true, material: PAINT, foot: [0, -COL, DEEP, COL],
  options: {form: 'plain', cols: 2}, forms: {near: {with: {form: 'near'}, at: 1.2, budget: 7000}, far: {with: {form: 'far'}, at: 5, budget: 200}},
  look: [DEEP, 0, 1], photos: [],
  draw(g, p) {
    const {form, cols} = p.with, near = form === 'near', far = form === 'far', w = COL * cols, d = DEEP, h = HIGH; g.step = 9; g.mat(PAINT);
    if (far) { box(g, 0, -w / 2, 0, d, w / 2, h - .02, 0, '-z'); box(g, 0, -w / 2 - .012, h - .02, d + .008, w / 2 + .012, h, 0); }
    else { box(g, 0, -w / 2, .07, d - .018, w / 2, h - .02, .003); box(g, .02, -w / 2 + .01, 0, d - .04, w / 2 - .01, .07, 0, '+z'); box(g, 0, -w / 2 - .012, h - .02, d + .008, w / 2 + .012, h, .005); }
    for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) {
      const a = -w / 2 + COL * i + .012, b = a + COL - .024, lo = .085 + .572 * j, hi = lo + .555;
      if (far) { g.mat(PAINT); box(g, d, a + .02, lo + .02, d + .006, b - .02, hi - .02, 0, '-x'); continue; }
      g.mat(PAINT); box(g, d - .018, a, lo, d, b, hi, .003, '-x'); if (near) rim(g, d, a + .055, lo + .055, b - .055, hi - .055, .014, .007); else for (const [y0, z0, y1, z1] of [[a + .05, lo + .05, b - .05, lo + .062], [a + .05, hi - .062, b - .05, hi - .05], [a + .05, lo + .062, a + .062, hi - .062], [b - .062, lo + .062, b - .05, hi - .062]]) box(g, d, y0, z0, d + .006, y1, z1, 0, '-x');
      g.mat(BRASS); for (const k of [.10, .45]) box(g, d - .010, a - .009, lo + k - .025, d + .003, a + .009, lo + k + .025, 0);
      // Air holes, a hasp, and now and then a padlock.
      g.mat('store/ink-black'); for (const k of [-1, 0, 1]) turned(g, d + .0006, (a + b) / 2 + k * .035, hi - .028, [[.008, 0], [.0005, .0004]], near ? 10 : 5);
      g.mat(BRASS); box(g, d, b - .075, lo + .28, d + .004, b - .010, lo + .302, 0, '-x'); turned(g, d + .003, b - .028, lo + .291, [[.008, 0], [.006, .012], [.0005, .013]], near ? 10 : 5);
      if ((i * 2 + j) % 3 === 0) { box(g, d + .006, b - .044, lo + .238, d + .018, b - .012, lo + .272, near ? .004 : 0); g.mat('store/steel-turned'); g.tube(range(0, Math.PI, near ? 8 : 4).map(t => [d + .012, b - .028 + .011 * Math.cos(t), lo + .272 + .016 * Math.sin(t)]), .0028, near ? 6 : 3); }
    }
  },
};
