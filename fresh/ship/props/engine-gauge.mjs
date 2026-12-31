// A Bourdon gauge of the engine rooms: brass case with a flange screwed to its
// board, white dial, blued hand, union and stop cock under it. Every one says
// what it measures and in what.
//
// Form: the round white gauges with heavy rims, each with a cock and a pipe
// below it, on the starting platform of Aquitania, 1914. No picture of the
// gauges of Olympic or Titanic is known. Scales are chosen for the pressures
// recorded: boilers at 215 lb, 9 lb absolute to the turbine, vacuum 28 1/2 in.
//
// Origin on the board behind the middle of the dial.
import {place} from '../core.mjs';
import {line, face, facing, tick, hand, measure} from './_engine-letters.mjs';
import {works} from '../works.mjs';

const PI = Math.PI, TAU = 2 * PI, OUT = .072, SWEEP = 270;
const BRASS = 'store/brass-polished', INK = 'store/ink-black';
// Where a value stands, in degrees clockwise from the top. A compound gauge has
// inches of vacuum to the left of nought and pounds to the right.
export function angle(o, v) { return -SWEEP / 2 + SWEEP * (v - o.lo) / (o.hi - o.lo); }

export default {
  name: 'engine-gauge', label: 'Pressure gauge',
  evidence: 'Starting platform of Aquitania, 1914: round white gauges with heavy rims, a cock and a pipe under each. Working pressures: The Shipbuilder 1911', status: 'similar', ship: 'Aquitania',
  note: 'Scale and hand after the recorded pressures. The case, the maker (left out) and the division of the scale are inferred.',
  mount: 'wall', up: 1.7, budget: 5200, wear: 1, material: BRASS,
  // lo, hi: ends of the scale; by: a figure at every so many; parts: strokes between
  // two figures; value: where the hand stands; red: the pressure not to be passed.
  // `of`: what it measures, a quantity of ship/engine-state.mjs. By that the page turns the hand
  // at every moment (app/gauges.ts); `value` is only where it is drawn.
  works: ({of, lo, hi, value}) => { const rest = Math.max(0, Math.min(SWEEP, SWEEP * (value - lo) / (hi - lo))); return works({driver: {part: 'hand', unit: 'degrees', from: 0, to: SWEEP, rest, secs: 4, by: 'the pressure in its tube'}, parts: {hand: {turn: [-1, 0, 0], at: [OUT - .009, 0, 0], zero: rest, limits: [0, SWEEP]}}, links: [], gauge: {of, lo, hi, sweep: SWEEP}, touch: [['frame', 'hand', 'the arbor in the dial', {at: [OUT - .009, 0, 0], r: .02}]]}); },
  options: {form: 'plain', of: 'boiler', R: .125, says: 'STEAM', unit: 'LB PER SQ. IN.', lo: 0, hi: 300, by: 50, parts: 5, value: 210, red: '', cock: true},
  forms: {far: {with: {form: 'far'}, at: 6, budget: 1500}},
  joints: {pipe: [OUT * .5, 0, -.24]}, look: [OUT, 0, 0], photos: [],
  draw(g, p) {
    const o = p.with, {R} = o, far = o.form === 'far', n = far ? 18 : 36; g.step = .3; g.mat(BRASS);
    // Flange on the board, case, rim. The glass is left out: it would show the lamp only.
    g.at(facing([0, 0, 0]), () => g.turn([[R * 1.26, 0], [R * 1.26, .006], [R * 1.22, .008], [R * 1.10, .009], [R * 1.08, .014], [R * 1.08, OUT - .020], [R * 1.13, OUT - .017], [R * 1.15, OUT - .008], [R * 1.12, OUT + .002], [R * 1.05, OUT + .004], [R, OUT - .002], [R, OUT - .010]], n));
    if (!far) for (let i = 0; i < 6; i++) { const t = (i + .5) / 6 * TAU; g.at(facing([.008, R * 1.18 * Math.sin(t), R * 1.18 * Math.cos(t)]), () => g.turn([[.006, 0], [.0055, .003], [0, .0042]], 8)); }
    const D = OUT - .009, X = D + .0006; g.mat('store/enamel-white'); face(g, R, D, {n, rings: 5});
    g.mat(INK); const steps = Math.round((o.hi - o.lo) / o.by);
    for (let i = 0; i <= steps; i++) {
      const v = o.lo + i * o.by, a = angle(o, v), t = a * PI / 180, h = R * .125, s = String(Math.abs(v)); tick(g, a, R * .80, R * .95, R * .022, X);
      const r = R * .80 - h * (.75 + .30 * Math.abs(Math.sin(t)) * (s.length - 1)) - R * .02; line(g, s, r * Math.sin(t), r * Math.cos(t) - h / 2, h, X, {weight: .16, gap: .24});
      if (!far && i < steps) for (let k = 1; k < o.parts; k++) tick(g, angle(o, v + o.by * k / o.parts), R * .87, R * .95, R * .010, X);
    }
    const thin = {weight: .15}, fit = (t, h, w) => Math.min(h, w / measure(t));
    line(g, o.says, 0, R * .22, fit(o.says, R * .115, R * .92), X, {weight: .19});
    if (!far) { const [a, b] = o.unit.split('|'); if (b) { line(g, a, -R * .34, -R * .36, fit(a, R * .065, R * .56), X, thin); line(g, b, R * .34, -R * .36, fit(b, R * .065, R * .56), X, thin); } else line(g, a, 0, -R * .30, fit(a, R * .07, R * .74), X, thin); }
    if (o.red !== '') { g.mat('store/red-paint'); tick(g, angle(o, o.red), R * .78, R * .96, R * .026, X + .0004); }
    // The hand, turned to its place: which value stands there is said in `value`.
    p.move('hand', () => {
      const t = -angle(o, o.value) * PI / 180, c = Math.cos(t), s = Math.sin(t); g.mat('store/iron-japanned');
      g.at({X: [1, 0, 0], Y: [0, c, s], Z: [0, -s, c], o: [0, 0, 0], flip: false}, () => hand(g, [[R * .035, -R * .26], [R * .05, -R * .2], [R * .022, -R * .05], [R * .026, R * .1], [0, R * .84]], D + .004, .001));
      g.at(facing([D + .003, 0, 0]), () => g.turn([[R * .06, 0], [R * .055, .004], [0, .005]], 12));
    });
    if (!o.cock) return;
    // Union, plug cock with its lever along the pipe (open), and the pipe that goes back into the board.
    const m = OUT * .5, z0 = -R * 1.07; g.mat(BRASS); g.at(place(m, 0, 0), () => { g.turn([[.0105, z0 - .040], [.0105, z0 + .004]], 10); if (!far) g.turn([[.010, z0 - .024], [.016, z0 - .022], [.016, z0 - .008], [.010, z0 - .006]], 6, {crease: 10}); g.turn([[.009, z0 - .086], [.014, z0 - .080], [.0165, z0 - .062], [.014, z0 - .044], [.009, z0 - .038]], far ? 8 : 12); });
    g.at(facing([m, 0, z0 - .062]), () => g.turn([[.010, .008], [.011, .024], [.006, .026], [.006, .031], [0, .032]], far ? 8 : 12)); g.box([m + .025, -.0045, z0 - .112], [m + .030, .0045, z0 - .055], {bevel: .0015});
    g.mat('store/copper-dull'); const e = z0 - .084; g.tube([[m, 0, e], [m, 0, e - .012], [m * .85, 0, e - .024], [m * .5, 0, e - .030], [0, 0, e - .030]], .0065, far ? 6 : 9); g.mat(BRASS); g.at(facing([0, 0, e - .030]), () => g.turn([[.015, 0], [.015, .004], [.007, .006]], 10));
  },
};
