// Deal form: a bench without a back, as in every crew room of the sale list.
// crew/props/form-deal.md. Axes: x across, y along, z up; origin on the floor under the middle.
import {place} from '../core.mjs';
import {both} from '../trades/lower-kit.mjs';
import {board, plank as box} from './_lower.mjs';

export const HALF = .125;
export default {
  name: 'form-deal', label: 'Deal form',
  evidence: 'Sale list of Olympic, 1935: deal forms in the rooms of the crew, three for six quartermasters (lot 2622), one of 6 ft for twenty stewards (2663), one for six firemen (2212), eight for the greasers (2829)', status: 'sister', ship: 'Olympic',
  note: 'Wood, number and one length (6 ft) from the list. Shape, height and the other lengths inferred.',
  mount: 'floor', budget: 420, wear: 3, solid: false, material: 'store/pine-scrubbed', foot: [-HALF, -.62, HALF, .62],
  options: {form: 'plain', long: 1.24}, forms: {far: {with: {form: 'far'}, at: 5, budget: 50}}, look: [0, 0, .4], photos: [],
  draw(g, p) {
    const {form, long} = p.with, far = form === 'far', w = long / 2, h = .445; g.step = 9; g.mat('store/pine-scrubbed');
    box(g, -HALF, -w, h - .032, HALF, w, h, far ? 0 : .006);
    if (far) { both(k => box(g, -.10, k * (w - .13) - .014, 0, .10, k * (w - .13) + .014, h - .032, 0, '+z')); return; }
    both(k => g.at(place(0, k * (w - .13), 0), () => board(g, [[-.115, 0], [-.055, 0], [0, .07], [.055, 0], [.115, 0], [.10, h - .032], [-.10, h - .032]], [0, -.014, 0], [1, 0, 0], [0, 0, 1], [0, .028, 0], {up: true})));
    box(g, -.012, -w + .12, h - .10, .012, w - .12, h - .032, .002);
  },
};
