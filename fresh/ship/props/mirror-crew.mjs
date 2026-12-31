// Framed mirror of the crew's rooms. crew/props/mirror-crew.md. Axes: x out of the wall, y
// right, z up; origin on the wall behind the middle of the glass.
import {plank as box} from './_lower.mjs';

const W = .16, H = .22, F = .028;
export default {
  name: 'mirror-crew', label: 'Framed mirror of the crew',
  evidence: 'Sale list of Olympic, 1935: framed mirrors in every room of the crew, two for six quartermasters (lot 2622), three or four for twenty stewards (2645, 2663)', status: 'sister', ship: 'Olympic',
  note: 'Number from the list, wood after lots 2645 and 2668 (mahogany). Size inferred.',
  mount: 'wall', up: 1.60, budget: 190, wear: 3, solid: false, material: 'store/mahogany',
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 26}}, look: [0, 0, 0], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far'; g.step = 9; g.mat('store/mahogany');
    if (far) box(g, 0, -W, -H, .012, W, H, 0, '-x');
    else for (const [a, b, c, d] of [[-W, -H, W, -H + F], [-W, H - F, W, H], [-W, -H + F, -W + F, H - F], [W - F, -H + F, W, H - F]]) box(g, 0, a, b, .018, c, d, .004, '-x');
    g.mat('store/mirror'); g.quad([far ? .0135 : .010, -W + F, -H + F], [0, 2 * (W - F), 0], [0, 0, 2 * (H - F)], {step: 9});
  },
};
