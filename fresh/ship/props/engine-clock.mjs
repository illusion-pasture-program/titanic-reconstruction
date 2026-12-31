// The clock over the gauges of the starting platform: a plain ship's dial in a
// screwed brass case, with a seconds hand. By it the orders of the bridge were
// written into the book. That one hung there is known from the starting platform
// of Aquitania, 1914; its form and place here are inferred.
//
// Origin on the wall behind the middle. Hands rest at `time`, in hours.
import {place} from '../core.mjs';
import {round, face, facing, tick, hand} from './_engine-letters.mjs';

import {works} from '../works.mjs';

const PI = Math.PI, OUT = .085, R = .19, D = OUT - .012, SECONDS = -R * .36;
export default {
  name: 'engine-clock', label: 'Engine-room clock', evidence: 'A clock among the gauges of the starting platform of Aquitania, 1914', status: 'similar', ship: 'Aquitania',
  note: 'Dial, breadth and figures inferred', mount: 'wall', up: 1.8, budget: 5200, wear: 1, material: 'store/brass-polished',
  works: works({
    driver: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 43200, by: 'its own spring, wound by the engineers: inferred'},
    parts: {minute: {turn: [-1, 0, 0], at: [D, 0, 0]}, hour: {turn: [-1, 0, 0], at: [D, 0, 0]}, second: {turn: [-1, 0, 0], at: [D, 0, SECONDS]}},
    links: [{cam: ['minute', 'hour'], law: [[0, 0], [4320, 360]], name: 'motion wheels behind the dial, not drawn'}, {cam: ['minute', 'second'], law: [[0, 0], [4320, 259200]], name: 'seconds wheel, not drawn'}],
    ends: {hour: [0, 360, .001]}, touch: [['hour', 'minute', 'the arbor runs in the sleeve', {at: [D, 0, 0], r: .02}], ['frame', 'minute', 'the arbor turns in the dial', {at: [D, 0, 0], r: .02}]],
  }),
  options: {form: 'plain', time: 11.3}, forms: {far: {with: {form: 'far'}, at: 7, budget: 1300}}, look: [OUT, 0, 0], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 20 : 44, X = D + .0006; g.step = .3; g.mat('store/brass-polished');
    g.at(facing([0, 0, 0]), () => g.turn([[R * 1.24, 0], [R * 1.24, .007], [R * 1.20, .010], [R * 1.09, .012], [R * 1.08, OUT - .024], [R * 1.13, OUT - .020], [R * 1.15, OUT - .008], [R * 1.12, OUT + .002], [R * 1.04, OUT + .004], [R, OUT - .003], [R, OUT - .013]], n));
    if (!far) for (let i = 0; i < 4; i++) { const t = (i + .5) / 4 * 2 * PI; g.at(facing([.010, R * 1.17 * Math.sin(t), R * 1.17 * Math.cos(t)]), () => g.turn([[.008, 0], [.007, .004], [0, .005]], 8)); }
    g.mat('store/enamel-white'); face(g, R, D, {n, rings: 5}); g.mat('store/ink-black');
    for (let i = 0; i < 60; i++) if (!far || i % 5 === 0) tick(g, i * 6, R * .90, R * .97, i % 5 ? .0014 : .0042, X);
    // Figures stand upright on the hour lines, as Roman ones do, foot to the middle.
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => round(g, t, i * 30, R * .66, R * .19, X, {weight: .17, gap: .2, low: false}));
    const at = (turn, draw) => { const t = -turn * 2 * PI, c = Math.cos(t), s = Math.sin(t); g.at({X: [1, 0, 0], Y: [0, c, s], Z: [0, -s, c], o: [0, 0, 0], flip: false}, draw); }, h = p.with.time;
    // The small seconds dial, between the middle and the VI.
    if (!far) g.at(place(0, 0, SECONDS), () => { g.mat('store/ink-black'); for (let i = 0; i < 12; i++) tick(g, i * 30, R * .17, R * .21, .0011, X); g.at(facing([X, 0, 0]), () => g.turn([[R * .213, 0], [R * .207, 1e-6]], 28)); });
    p.move('hour', () => { g.mat('store/ink-black'); at(h / 12, () => hand(g, [[.004, -.03], [.0055, .05], [.012, .078], [0, R * .60]], D + .004, .0012)); });
    p.move('minute', () => { g.mat('store/ink-black'); at(h % 1, () => hand(g, [[.003, -.035], [.004, .06], [.0075, .11], [0, R * .90]], D + .007, .0012)); g.at(facing([D + .003, 0, 0]), () => g.turn([[.011, 0], [.010, .007], [0, .009]], 12)); });
    p.move('second', () => g.at(place(0, 0, SECONDS), () => { g.mat('store/ink-black'); at(h * 60 % 1, () => hand(g, [[.0012, -.010], [.0012, R * .12], [0, R * .19]], D + .002, .0008)); }));
  },
};
