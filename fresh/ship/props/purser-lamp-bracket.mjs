// Jointed brass lamp bracket over a desk: one of three in the purser's offices (sale of Olympic,
// November 1935, lots 929 to 934). A wall plate, two arms that fold at two joints, and a lamp
// under a green-cased shade. Axes: wall behind, x into the room, z up; origin on the wall at the arm.
import {place} from '../core.mjs';

const B = 'store/brass-lacquered', A = .040, L1 = .235, L2 = .220, J1 = [A, 0, 0], J2 = [A + L1, 0, 0], J3 = [A + L1 + L2, 0, .012];

export default {
  name: 'purser-lamp-bracket', label: 'Jointed brass bracket lamp',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lots of the purser’s offices: three jointed brass brackets', status: 'sister', ship: 'Olympic',
  note: 'Brass, jointed, three of them: the catalogue. Length of the arms and the shade are inferred.',
  mount: 'wall', up: 1.42, budget: 2600, wear: 1, material: B, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 700}},
  joints: {lamp: [J3[0], 0, -.075], wire: [0, 0, 0]}, look: [.25, 0, 0], photos: [],
  moving: {arms: {how: 'turn', at: J1, axis: [0, 0, 1], from: -80, to: 80, rest: 0}},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 8 : 18, up = (x, y, z, o) => g.at(place(x, y, z), () => g.turn(o, n)); g.step = .4; g.mat(B);
    g.at(place(0, 0, 0, 0, {tilt: Math.PI / 2}), () => g.turn([[.042, 0], [.042, .004], [.036, .009], [.016, .013], [.012, .026]], n));
    up(...J1.map((v, i) => i === 2 ? v - .022 : v), [[.0004, 0], [.010, 0], [.013, .006], [.013, .038], [.010, .044], [.0004, .044]]);
    p.move('arms', () => {
      g.mat(B); g.tube([J1, J2], .0065, far ? 5 : 10); up(J2[0], 0, -.016, [[.0004, 0], [.009, 0], [.012, .005], [.012, .037], [.009, .042], [.005, .046], [.0004, .052]]); g.tube([[J2[0], 0, .012], J3], .0060, far ? 5 : 10);
      up(J3[0], 0, -.032, [[.0004, 0], [.017, 0], [.019, .004], [.019, .030], [.010, .038], [.009, .052], [.0004, .058]]);
      // Shade: green outside, white within; the glass of the lamp shows under it.
      g.mat('store/enamel-white'); up(J3[0], 0, -.112, [[.095, 0], [.090, .024], [.066, .058], [.030, .080], [.018, .084]].reverse()); g.mat('store/green-paint'); up(J3[0], 0, -.112, [[.0965, 0], [.0925, .025], [.068, .0605], [.031, .083], [.019, .087]]);
      g.mat('bulkhead'); up(J3[0], 0, -.104, [[.0004, 0], [.017, .006], [.027, .022], [.026, .040], [.014, .058], [.012, .070]]);
      if (!far) { g.mat(B); g.tube([[J3[0] + .017, 0, -.018], [J3[0] + .030, 0, -.018]], .003, 6, {caps: true}); }
    });
  },
};
