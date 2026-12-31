// Flap seat of a third-class cabin: a dark board that lets down from a rail on the wall and
// hangs on two thin stays. Folded up, `pose: {seat: 1}`. crew/props/flap-seat-third.md.
//
// How it works: the board turns about its rail; each stay is hooked into an eye on the wall
// and slides through a staple under the board, so that it lies along the board when that is up.
// Axes: x out of the wall, y right, z up; origin on the floor at the wall, under the middle.
import {range, both, box} from '../trades/lower-kit.mjs';
import {board} from './_lower.mjs';

const WOOD = 'store/mahogany-dark-oiled', IRON = 'store/iron-japanned', W = .25, D = .30, Z = .455, HINGE = [.020, 0, Z - .012];
export default {
  name: 'flap-seat-third', label: 'Flap seat of a third-class cabin',
  evidence: 'White Star booklet of Olympic and Titanic, third-class two-berth cabin: a dark wood flap with a back, on two thin stays; sale list of Olympic 1935, lots 2745, 2787, 2788: wall seats', status: 'sister', ship: 'Olympic',
  note: 'The booklet shows one cabin with it; the list has far fewer seats than cabins, so it stands only where the berths leave room. Size by eye.',
  mount: 'floor', budget: 500, wear: 1, solid: false, material: WOOD, foot: [0, -W, D, W],
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 60}},
  look: [D / 2, 0, Z], photos: [{file: 'other/gaps-quarters/img/sp2.jpg', note: 'White Star booklet', light: 'day'}],
  moving: {seat: {how: 'turn', at: HINGE, axis: [0, -1, 0], from: 0, to: 87, rest: 0}},
  draw(g, p) {
    const far = p.with.form === 'far', T = .022; g.step = 9; g.mat(WOOD);
    box(g, 0, -W - .02, Z - .07, .018, W + .02, Z - T, far ? 0 : .003, '-x');
    p.move('seat', () => {
      g.mat(WOOD); if (far) box(g, .022, -W, Z - T, D, W, Z, 0);
      else { const r = .035, arc = (c, a) => range(a, a + Math.PI / 2, 3).map(t => [D - r + r * Math.cos(t), c + r * Math.sin(t)]); board(g, [[.022, -W], ...arc(-W + r, -Math.PI / 2), ...arc(W - r, 0), [.022, W]], [0, 0, Z - T], [1, 0, 0], [0, 1, 0], [0, 0, T], {up: true}); }
      // The stay goes with the board: folded, its upper end lies at the edge of the seat.
      g.mat(IRON); both(k => g.tube([[.27, k * (W + .006), Z - .010], [.045, k * (W + .006), Z + .245]], .0045, far ? 3 : 5, {caps: !far})); if (!far) both(k => box(g, .255, k * (W + .004) - .008, Z - .020, .285, k * (W + .004) + .008, Z + .001, 0));
    });
    g.mat(IRON); if (!far) both(k => box(g, 0, k * (W + .006) - .012, Z + .215, .048, k * (W + .006) + .012, Z + .222, 0));
  },
};
