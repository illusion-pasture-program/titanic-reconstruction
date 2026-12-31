// Lead of a boat's fall: a grooved iron sheave on a cast standard bolted to the deck.
// Two stand inboard of each davit frame, one to either hand, so that the fall can be
// led along the deck to more men or to the boat winch.
//
// Axes: x along the ship, the way the rope runs; y outboard; z up. The origin is on
// the deck under the middle of the sheave. Rau's plate is sharp here, 830 dots to the
// metre: sheave .265 across and .08 thick, its middle .175 up, .31 high over all; the
// standard on its outboard side, a round web that spreads into a flat foot.
import {place} from '../core.mjs';

export const SHEAVE = {r: .133, z: .175, half: .04};
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), TAU = Math.PI * 2;

export default {
  name: 'deck-lead', label: 'Lead for a boat’s fall',
  evidence: 'Rau, Olympic, June 1911: two abaft the first davit, sharp. st0393 and st0394, Titanic, 11 April 1912: low black ironwork with rollers on both sides of the foot of the frame',
  status: 'photograph',
  note: 'Form and size are Olympic’s in Rau; Titanic’s two prints bear out place, colour and rollers. The inboard cheek is hidden and taken as open.',
  mount: 'floor', budget: 900, wear: 2, material: 'store/black-paint',
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 14, budget: 90}},
  look: [-1.2, -1.0, .8],
  draw(g, p) {
    const far = p.with.form === 'far', {r, z, half} = SHEAVE, n = far ? 8 : 22;
    g.mat('store/black-paint');
    // The sheave, its axle athwart: two cheeks and the groove between.
    g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [0, 0, z], flip: false}, () => g.turn(far ? [[0, -half], [r, -half], [r, half], [0, half]] : [[0, -half * .55], [.030, -half * .55], [.034, -half * .4], [r - .030, -half * .55], [r - .006, -half], [r, -half * .8], [r - .030, -.010], [r - .030, .010], [r, half * .8], [r - .006, half], [r - .030, half * .55], [.034, half * .4], [.030, half * .55], [0, half * .55]], n));
    if (far) { g.box([-.05, .045, 0], [.05, .085, .26], {skip: '-z', step: 3}); g.box([-.16, -.04, 0], [.16, .15, .02], {skip: '-z', step: 3}); return; }
    // The standard: from the boss down it narrows, then runs out into the foot.
    const web = [[.060, z + .075], [.066, z], [.050, z - .060], [.052, .075], [.085, .040], [.145, .022]], head = range(0, Math.PI, 7).slice(1, -1).map(t => [.060 * Math.cos(t), z + .075 + .058 * Math.sin(t)]);
    const ring = [...[...web].reverse(), ...head, ...web.map(([w, h]) => [-w, h])];
    for (const [y, flip] of [[.048, false], [.082, true]]) g.fill(ring, ([x, h]) => [x, y, h], {step: 1, flip});
    g.loft([.048, .082].map(y => ring.map(([x, h]) => [x, y, h])), {closeU: true, both: true});
    // Boss of the axle, and the flat foot with its four bolts.
    g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [0, 0, z], flip: false}, () => { g.turn([[.036, -.10], [.036, -.08]], 12); g.turn([[0, -.104], [.034, -.10]], 12); });
    g.box([-.165, -.045, 0], [.165, .155, .022], {bevel: .008, skip: '-z'});
    for (const x of [-.135, .135]) for (const y of [-.015, .125]) g.at(place(x, y, .020), () => g.turn([[.014, 0], [.014, .012], [.001, .013]], 6));
  },
};
