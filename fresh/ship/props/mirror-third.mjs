// Looking glass of a third-class cabin: a sheet of glass in a thin dark frame, hung from one
// brass eye. crew/props/mirror-third.md. Axes: x out of the wall, y right, z up; origin on the
// wall behind the middle of the glass.
import {plank as box} from './_lower.mjs';

const W = .15, H = .175, F = .020;
export default {
  name: 'mirror-third', label: 'Looking glass over the basin',
  evidence: 'Byron, third-class cabin of Olympic; White Star booklet of Olympic and Titanic; H1359, Laurentic', status: 'sister', ship: 'Olympic',
  note: '.30 by .35 against the tank, .50 wide, in Byron’s picture. The booklet draws it nearly square.',
  mount: 'wall', up: 1.82, budget: 190, wear: 1, solid: false, material: 'store/mahogany-dark-oiled',
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 3, budget: 26}}, look: [0, 0, 0],
  photos: [{file: 'other/gaps-quarters/img/c3cabin.jpg', crop: [400, 300, 560, 440], note: 'Byron, Olympic', light: 'day'}],
  draw(g, p) {
    const far = p.with.form === 'far'; g.step = 9; g.mat('store/mahogany-dark-oiled');
    if (far) box(g, 0, -W, -H, .014, W, H, 0, '-x');
    else { for (const [a, b, c, d] of [[-W, -H, W, -H + F], [-W, H - F, W, H], [-W, -H + F, -W + F, H - F], [W - F, -H + F, W, H - F]]) box(g, 0, a, b, .02, c, d, .003, '-x'); g.mat('store/brass-dull'); box(g, 0, -.008, H - .002, .004, .008, H + .026, 0, '-x'); }
    g.mat('store/mirror'); g.quad([far ? .0155 : .012, -W + F, -H + F], [0, 2 * (W - F), 0], [0, 0, 2 * (H - F)], {step: 9});
  },
};
