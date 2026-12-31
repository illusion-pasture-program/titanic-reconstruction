// The printed curtains of a second-class cabin, drawn back: one at the pillow of the
// berths, caught at the upper and again at the lower mattress; one at each end of the
// sofa berth, down to the seat. E 89 and E 90 of Olympic. crew/props/curtain-second.md.
//
// Axes: y along the rod, x out toward the room, z up from the floor (the rod is 2.235 up).
// Origin on the floor under the rod, at the end the cloth is drawn to; the cloth lies on +y.
// `hand` -1: on -y.
import {place} from '../core.mjs';
import {surface} from '../trades/lower-kit.mjs';

// Rows [height, middle, half breadth, depth of the folds, how far toward the room].
const BERTH = [[2.215, .10, .085, .030], [2.17, .10, .085, .026], [1.80, .115, .105, .030], [1.46, .15, .125, .034], [1.33, .10, .055, .018], [1.27, .095, .045, .014], [1.18, .10, .060, .020], [.86, .12, .085, .028], [.70, .15, .12, .034], [.62, .165, .115, .036]];
const SOFA = [[2.215, .13, .11, .028], [2.17, .13, .11, .026], [1.6, .14, .135, .034], [1.0, .155, .165, .040], [.62, .19, .19, .046], [.45, .20, .19, .040]];
export const RAIL = 2.235;

export default {
  name: 'curtain-second', label: 'Printed curtain, drawn back',
  evidence: 'Greenwich 20503 (E 89) and 20504 (E 90), Olympic: print, folds, where it is caught and how far down it comes', status: 'sister', ship: 'Olympic',
  note: 'The print is redrawn from E 89. Its colours are inferred.',
  mount: 'floor', budget: 2700, wear: 0, solid: false, material: 'lowerCurtain',
  options: {form: 'plain', on: 'berth', hand: 1},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 9000}, far: {with: {form: 'far'}, at: 6, budget: 700}},
  look: [0, .12, 1.4],
  photos: [{file: 'other/gaps-quarters/img/cE90.jpg', crop: [180, 150, 560, 1600], note: 'E 90, at the berths', light: 'day'}],
  draw(g, p) {
    const {form, on, hand} = p.with, rows = on === 'sofa' ? SOFA : BERTH, folds = on === 'sofa' ? 8 : 7, cloth = on === 'sofa' ? 1.15 : 1.05, [across, up] = {near: [9, 26], plain: [5, 13], far: [3, 6]}[form];
    const top = rows[0][0], low = rows.at(-1)[0], at = z => { let i = 1; while (i < rows.length - 1 && rows[i][0] > z) i++; const [a, b] = [rows[i - 1], rows[i]], t = Math.min(1, Math.max(0, (a[0] - z) / (a[0] - b[0]))), k = t * t * (3 - 2 * t); return a.map((v, j) => v + (b[j] - v) * k); };
    g.step = 9;
    g.at(place(0, 0, 0, 0, {mirror: hand < 0}), () => surface(g, 'curtain', (s, t) => { const a = s / cloth, z = low + t, [, m, w, d] = at(z), q = a * folds * 2 * Math.PI, drift = .5 * Math.sin(z * 3.1) + .4 * Math.sin(z * 7 + 1); return [d * (Math.sin(q + drift) + .35 * Math.sin(q * 2.3 + z * 4)), m + w * (2 * a - 1) + d * .35 * Math.cos(q * .5 + z * 2), z]; }, cloth, top - low, folds * across, up, {two: true}));
  },
};
