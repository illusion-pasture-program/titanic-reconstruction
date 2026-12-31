// A coat hook with two arms, dark: a shield plate with two screws, a long arm for the hat
// and a short one below it for the coat. crew/props/hook-double-dark.md.
// Axes: x out of the wall, y to the right, z up; origin on the wall behind the plate.
import {place} from '../core.mjs';
import {range, slab, turned} from '../trades/lower-kit.mjs';

const METAL = 'store/iron-japanned~2';
const UP = [[.002, 0, .006], [.018, 0, .008], [.036, 0, .018], [.050, 0, .036], [.057, 0, .058]], DOWN = [[.002, 0, -.014], [.014, 0, -.026], [.028, 0, -.031], [.039, 0, -.024], [.043, 0, -.010]];

export default {
  name: 'hook-double-dark', label: 'Coat hook with two arms',
  evidence: 'Third-class cabin of the White Star booklet (Olympic) and Harland & Wolff H1359 (Laurentic, 1909): dark two-armed hooks in a row; Olympic sale list 1935, lots 2834 to 2880 and 3017 to 3067; the row by the door in the glass of E 90 (Greenwich 20504)', status: 'sister', ship: 'Olympic',
  note: 'That there are two arms, one over the other, and that they are dark is seen. Every size is by eye; the metal is inferred.',
  mount: 'wall', up: 1.72, budget: 420, wear: 0, solid: false, material: METAL,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: .6, budget: 1300}, far: {with: {form: 'far'}, at: 3, budget: 60}},
  look: [.03, 0, 0], photos: [],
  draw(g, p) {
    const {form} = p.with, near = form === 'near', far = form === 'far', n = near ? 12 : far ? 3 : 6; g.step = 9; g.mat(METAL);
    const half = far ? [[.014, -.040], [.020, .012], [.010, .040]] : [[.004, -.046], [.013, -.040], [.016, -.026], [.013, -.010], [.021, .010], [.018, .030], [.008, .043]];
    slab(g, [...half, ...half.slice().reverse().map(([y, z]) => [-y, z])], [-.001, 0, 0], [0, 1, 0], [0, 0, 1], [.0045, 0, 0]);
    const thin = v => far ? [v[0], v[2], v[4]] : v;
    g.tube(thin(UP), t => .0058 - .0016 * t, n); g.tube(thin(DOWN), t => .0056 - .0014 * t, n);
    if (far) return;
    for (const l of [UP, DOWN]) { const [x, y, z] = l.at(-1); g.at(place(x, y, z - .004), () => g.turn(range(-Math.PI / 2, Math.PI / 2, near ? 8 : 4).map(q => [Math.max(.0002, .0078 * Math.cos(q)), .0078 + .0078 * Math.sin(q)]), near ? 14 : 7)); }
    for (const z of [.032, -.036]) turned(g, .0035, 0, z, [[.0042, 0], [.0034, .0012], [.0004, .0018]], near ? 10 : 5);
  },
};
