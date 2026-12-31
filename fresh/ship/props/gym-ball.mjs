// Punch ball of the gymnasium: a leather pear on a cord, from a swivel under the beam.
//
// A blow swings it on the ring of the swivel, to any side; the swivel lets the cord untwist.
// Axes: z up; the origin on the underside of the beam. It hangs down.
import {works} from '../works.mjs';
import {FINE, TAU, BRIGHT, STEEL, HIDE, DARK, range, sides, bar, nut, place} from './_gym.mjs';

const EYE = -.062, NECK = -.440, LOW = -.970;
export const drive = works({
  parts: {twist: {turn: [0, 0, 1], at: [0, 0, 0]}, tip: {turn: [0, 1, 0], at: [0, 0, EYE], on: 'twist'}}, links: [],
  touch: [['twist', 'frame', 'the pin of the swivel in its plate', {at: [0, 0, -.018], r: .030}], ['tip', 'twist', 'the loop of the cord in the ring of the swivel', {at: [0, 0, EYE], r: .030, on: 'twist'}]],
  driver: {part: 'tip', unit: 'degrees', from: -55, to: 55, rest: 0, secs: 1.1, by: 'a blow of the fist'}, drives: {turn: {part: 'twist', unit: 'turns', from: 0, to: 1, rest: 0, secs: 3, by: 'the cord, which untwists'}},
});
// Half the outline of the pear, from below: radius, height. Read from st0231.
const PEAR = [[0, 0], [.070, .008], [.128, .038], [.170, .088], [.193, .150], [.193, .205], [.172, .275], [.137, .345], [.098, .412], [.062, .468], [.034, .506], [.026, .524], [.026, .536], [0, .538]];

export default {
  name: 'gym-ball', label: 'Punch ball', evidence: 'st0231 (Titanic, April 1912), by its fitted camera', status: 'photograph', note: 'Its outline and height are read under the taking that it hangs under the inboard beam; it is out of focus. Swivel, seams and lacing inferred; colour dark in the picture, brown inferred.',
  mount: 'ceiling', budget: 3200, wear: 1, material: DARK, options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 1.8, budget: 6000}, far: {with: {form: 'far'}, at: 8, budget: 500}}, look: [0, 0, -.7], works: drive,
  photos: [{file: '../cleanTitanic2/evidence/video-every-picture/stills/st0231.png', crop: [1100, 0, 1450, 340], note: 'Titanic, 1912', light: 'day'}],
  draw(g, p) {
    const F = FINE[p.with.form] ?? FINE.plain, n = v => sides(F, v); g.step = .4;
    g.mat(BRIGHT); g.turn([[.036, 0], [.036, -.003], [.032, -.006], [.0056, -.006]], n(26)); for (const x of [-.026, .026]) nut(g, F, [x, 0, -.006], [0, 0, -1], .005);
    p.move('twist', () => { g.mat(STEEL); g.turn([[0, -.046], [.009, -.045], [.012, -.038], [.012, -.026], [.0050, -.022], [.0050, -.002], [0, -.001]], n(16)); g.tube(range(0, 1, F.far ? 5 : 16).map(t => [.0145 * Math.sin(t * TAU), 0, EYE + .0045 + .0145 * Math.cos(t * TAU)]), .0026, F.far ? 3 : 6); });
    p.move('tip', () => {
      g.mat('store/rope-tarred'); g.tube(range(0, 1, F.far ? 4 : 12).map(t => [0, .0085 * Math.sin(t * TAU), EYE - .022 + .0155 * Math.cos(t * TAU) + .0]), .0030, F.far ? 3 : 6); bar(g, [0, 0, EYE - .036], [0, 0, NECK + .004], .0042, n(9)); if (!F.far) g.at(place(0, 0, EYE - .050), () => g.turn([[.0044, 0], [.0075, .003], [.0075, .016], [.0044, .019]].map(([r, z]) => [r, z - .010]), n(10)));
      const fine = F.far ? PEAR.filter((_, i) => i % 2 === 0 || i === 13) : PEAR.flatMap((q, i) => i === PEAR.length - 1 || !F.near && i % 2 ? [q] : [q, i < 10 ? [0, 1].map(k => (-(PEAR[i - 1] ?? [-PEAR[1][0], PEAR[1][1]])[k] + 9 * q[k] + 9 * PEAR[i + 1][k] - PEAR[i + 2][k]) / 16) : [0, 1].map(k => (q[k] + PEAR[i + 1][k]) / 2)]); g.mat(DARK); g.at(place(0, 0, LOW), () => {
        g.turn(fine, n(48)); if (F.far) return; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.tube(fine.slice(1, -3).map(([r, z]) => [r * Math.cos(a), r * Math.sin(a), z]), .0016, 4); } // seams between eight pieces
        g.mat(HIDE); g.turn([[.027, .508], [.034, .511], [.034, .524], [.027, .527]], n(20)); for (let i = 0; i < 5; i++) { const z = .410 + i * .020, r = (.098 + (z - .412) * -.643) + .0015; bar(g, [r, -.011, z], [r - .0004, .011, z + .010], .0018, 4); }
      });
    });
  },
};
