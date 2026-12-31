// Table of the crew's rooms: scrubbed deal top with a ledge against the roll, painted legs.
// crew/props/table-crew.md. Axes: x across, y along, z up; origin on the floor under the middle.
import {both} from '../trades/lower-kit.mjs';
import {plank as box} from './_lower.mjs';

export const HALF = .29, HIGH = .745;
export default {
  name: 'table-crew', label: 'Table of the crew',
  evidence: 'Sale list of Olympic, 1935: painted table 4 ft 6 (lot 2622, quartermasters), 5 ft (2663, stewards), 5 ft 9 (2638); deal tables for the greasers (2819)', status: 'sister', ship: 'Olympic',
  note: 'Length from the list. The list says painted: painted legs under a scrubbed top, the breadth and the ledge are inferred.',
  mount: 'floor', budget: 700, wear: 3, solid: false, material: 'store/pine-scrubbed', foot: [-HALF, -.69, HALF, .69],
  options: {form: 'plain', long: 1.37}, forms: {far: {with: {form: 'far'}, at: 5, budget: 120}}, look: [0, 0, .7], photos: [],
  draw(g, p) {
    const {form, long} = p.with, far = form === 'far', w = long / 2, b = HALF, h = HIGH; g.step = 9; g.mat('store/pine-scrubbed');
    if (far) box(g, -b, -w, h - .028, b, w, h, 0); else for (const k of [-1, 0, 1]) box(g, -b + (k + 1) * 2 * b / 3 + .001, -w, h - .028, -b + (k + 2) * 2 * b / 3 - .001, w, h, .003);
    if (!far) for (const x of [-b - .004, b - .008]) box(g, x, -w, h - .028, x + .012, w, h + .018, .003);
    g.mat('store/grey-paint');
    for (const x of [-1, 1]) { box(g, x * (b - .05) - .011, -w + .06, h - .125, x * (b - .05) + .011, w - .06, h - .028, 0); for (const y of [-1, 1]) box(g, x * (b - .05) - .027, y * (w - .07) - .027, 0, x * (b - .05) + .027, y * (w - .07) + .027, h - .028, far ? 0 : .004, '+z'); }
    if (!far) both(k => box(g, -b + .06, k * (w - .07) - .011, h - .125, b - .06, k * (w - .07) + .011, h - .028, 0));
  },
};
