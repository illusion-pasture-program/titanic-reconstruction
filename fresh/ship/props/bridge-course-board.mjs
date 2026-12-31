// Board with the course to steer, and the small lamp over it, on the front wall before the wheel.
//
// Hichens: the course stood on a board with a small light, "north 71 west" by the compass (British
// inquiry q941, q1005). Its form is inferred: a black board in a teak frame, narrow as the wall between
// door and window, its figures on slips that slide in grooves so that they can be changed, and a hooded lamp
// that throws its light only on the words. Page: crew/props/bridge-instruments.md.
import {BRASS, DIAL, INK, TEAK, lathe} from '../bridge/shapes.mjs';
import {LEAD, screw} from '../bridge/instruments.mjs';
import {place} from '../core.mjs';
import {line} from './_engine-letters.mjs';

const OUT = [1, 0, 0], W = .080, H = .115, X = .016; // half breadth and half height of the board, face of the black
const SLIPS = [['N', -.0455, .034], ['71', -.0025, .042], ['W', .0435, .040]];
export default {
  name: 'bridge-course-board', label: 'Course board with its lamp', evidence: 'R. Hichens, British inquiry q941 and q1005', status: 'inferred', ship: 'Titanic', note: 'Board, lamp and course documented, form inferred', mount: 'wall', up: 1.62, budget: 5000, wear: 1, material: TEAK,
  options: {form: 'plain', lit: true}, forms: {far: {with: {form: 'far'}, at: 4, budget: 500}}, joints: {cable: [.012, 0, H + .080]}, look: [X, 0, 0],
  moving: Object.fromEntries(SLIPS.map(([t]) => ['slip-' + t.toLowerCase(), {how: 'slide', axis: [0, 0, 1], from: 0, to: .012, rest: 0}])),
  draw(g, p) {
    const {form, lit} = p.with, far = form === 'far', n = v => far ? 7 : v; g.step = .3; g.mat(TEAK);
    for (const s of [-1, 1]) { g.box([0, s > 0 ? W - .012 : -W, -H], [X + .008, s > 0 ? W : -W + .012, H], {bevel: far ? 0 : .003}); g.box([0, -W + .011, s > 0 ? H - .012 : -H], [X + .008, W - .011, s > 0 ? H : -H + .012], {bevel: far ? 0 : .003}); } g.mat('store/slate-black'); g.box([0, -W + .010, -H + .010], [X, W - .010, H - .010], {step: .3});
    if (!far) { for (const y of [-1, 1]) for (const z of [-1, 1]) screw(g, X + .008, y * (W - .006), z * (H - .006), .0034, 30 * y + 20 * z); g.mat(DIAL); line(g, 'COURSE', 0, .066, .0150, X + .0005, {weight: .14, gap: .4}); line(g, 'BY COMPASS', 0, -.078, .0095, X + .0005, {weight: .14, gap: .35}); }
    // Two brass grooves, and in them the slips: white, with black letters.
    g.mat(BRASS); for (const z of [-.036, .036]) g.box([X, -.066, z - .003], [X + .006, .066, z + .003], {bevel: far ? 0 : .0008, step: 1});
    for (const [t, y, b] of SLIPS) p.move('slip-' + t.toLowerCase(), () => { g.mat(DIAL); g.box([X + .0012, y - b / 2 - .002, -.0325], [X + .0032, y + b / 2 + .002, .0325], {bevel: 0, step: 1}); g.mat(INK); line(g, t, y, -.0145, .0290, X + .0037, {weight: .16, gap: .22}); });
    // Lamp: a brass hood on a bent pipe; within a small bulb that is seen only from below.
    const z = H + .030; g.mat(BRASS); lathe(g, [0, 0, H + .040], OUT, far ? [[.020, 0], [.016, .006], [.007, .010]] : [[.0210, 0], [.0210, .003], [.0180, .006], [.0100, .0080], [.0065, .012]], n(28)); g.tube([[.008, 0, H + .040], [.040, 0, H + .042], [.060, 0, H + .040], [.068, 0, H + .030]], .0055, far ? 5 : 10); g.at(place(.068, 0, z), () => g.turn(far ? [[.0320, -.030], [.0200, .000], [.0080, .010]] : [[.0310, -.0300], [.0325, -.0305], [.0325, -.0285], [.0290, -.0160], [.0220, -.0030], [.0130, .0040], [.0095, .0060], [.0095, .0120], [.0060, .0135], [0, .0138]], n(36)));
    if (!far) { g.mat(DIAL); g.at(place(.068, 0, z), () => g.turn([[.0100, .0020], [.0210, -.0045], [.0280, -.0165], [.0308, -.0295]], 36)); } g.mat(lit ? 'store/lamp-glass' : 'store/porcelain'); g.at(place(.068, 0, z), () => g.turn([[0, -.0240], [.0070, -.0220], [.0105, -.0150], [.0095, -.0080], [.0055, .0000], [.0055, .0040]], n(20))); if (lit) g.lamp([.068, 0, z - .026], [1, .74, .45], .08, .010);
    g.mat(LEAD); g.tube([[.012, 0, H + .058], [.012, 0, H + .080]], .0060, far ? 4 : 9); g.mat(BRASS); lathe(g, [.012, 0, H + .056], [0, 0, 1], [[.0095, -.004], [.0095, .004], [.0066, .008]], n(14));  },
};
