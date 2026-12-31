// Mahogany bracket shelf, 2 ft wide: one board on two cut brackets, or two boards for the crew
// (`tiers: 2`). crew/props/bracket-shelf.md. Axes: x out of the wall, y right, z up; origin on
// the wall at the under side of the lower board.
import {both} from '../trades/lower-kit.mjs';
import {board, plank as box} from './_lower.mjs';

export default {
  name: 'bracket-shelf', label: 'Bracket shelf',
  evidence: 'Sale list of Olympic, 1935, lots 2870 and 2871: fifty mahogany bracket shelves, 2 ft wide, for the fifty cabins E112 to E140 and beside them; lot 2622, a two-tier bracket for the quartermasters', status: 'sister', ship: 'Olympic',
  note: 'Wood, width and number from the list, one to a cabin. Form and depth inferred.',
  mount: 'wall', up: 1.90, budget: 320, wear: 1, solid: false, material: 'store/mahogany',
  options: {form: 'plain', tiers: 1}, forms: {far: {with: {form: 'far'}, at: 3.5, budget: 52}}, look: [0, 0, 0], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', two = p.with.tiers > 1, W = two ? .26 : .305, D = two ? .13 : .15; g.step = 9; g.mat('store/mahogany');
    for (const z of two ? [0, .24] : [0]) box(g, 0, -W, z, D, W, z + .016, far ? 0 : .004, '-x');
    both(k => { const y = k * (W - .075) - .007;
      if (far) { box(g, 0, y, two ? -.04 : -.11, two ? .10 : .05, y + .014, two ? .24 : 0, 0, '-x+z'); return; }
      board(g, two ? [[0, -.05], [.03, -.03], [.115, 0], [.12, .02], [.06, .10], [.10, .22], [.11, .255], [.03, .30], [0, .34]] : [[0, 0], [.12, 0], [.115, -.02], [.05, -.045], [.022, -.09], [.015, -.13], [0, -.13]], [0, y, 0], [1, 0, 0], [0, 0, 1], [0, .014, 0], {up: true}); });
  },
};
