// One of the two clocks on the after wall of the operating room: a round ship's clock with
// a white dial in a dark case that stands .07 off the wall. One kept the ship's time, the
// other New York's (Bride, US inquiry). The retouched copy of the plate has only one.
//
// Dial .20 across and case .25, from the plate; the fellow clocks in the sister room
// (AWA Review 25, Fig. 3) have Roman figures, a bright inner ring and a flange on the wall.
// Hands by true wheels: 12 into 36, 12 into 48.
import {works} from '../works.mjs';
import {line, face, facing, tick} from './_engine-letters.mjs';
import {BRASS, INK, screw, out, TAU} from './_marconi.mjs';

const R = .098, X = .056, A = .0192, WAY = [-1, 0, 0], on = (x, y = 0) => [x, y, 0];
const W = works({
  driver: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 43200, by: 'its own clockwork, eight days'},
  parts: {minute: {turn: WAY, at: on(.040)}, between: {turn: WAY, at: on(.045, A)}, hour: {turn: WAY, at: on(.045)}},
  links: [{gear: ['minute', 'between'], name: 'first', teeth: [12, 36], module: .0008, form: 'cycloid', width: .003}, {gear: ['between', 'hour'], name: 'second', teeth: [12, 48], module: .00064, form: 'cycloid', width: .003}],
  ends: {hour: [0, 360, .001]}, turns: {hour: [1, 1e-6], minute: [12, 1e-6]},
  touch: [['frame', 'minute', 'the arbor turns in the dial', {at: [.053, 0, 0], r: .014}], ['frame', 'hour', 'the sleeve of the hour hand turns in the dial', {at: [.053, 0, 0], r: .014}], ['hour', 'minute', 'the arbor of the minute hand runs in that sleeve', {at: [.058, 0, 0], r: .016}]],
});
const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

export default {
  name: 'marconi-clock', label: 'Clock of the wireless room',
  evidence: 'st0378 uncropped, AWA Review 25 (2012), Fig. 1: two clocks side by side; Fig. 3 for the pattern; H. Bride, US inquiry, on the two clocks', status: 'photograph',
  note: 'Diameters and standing off the wall from the plate within a tenth. Roman figures and the form of the case from the sister room. The clockwork behind the motion wheels is not drawn.',
  mount: 'wall', up: 2.17, budget: 7500, wear: 1, material: 'store/bronze-dark',
  options: {hour: 10.05}, joints: {}, look: [X, 0, 0], works: W,
  photos: [{file: 'evidence/video-every-picture/sources/st0378__commons.jpg', crop: [690, 0, 890, 140], note: 'Titanic, st0378', light: 'day'}],
  draw(g, p) {
    g.step = .3; g.mat('store/bronze-dark'); g.at(facing([0, 0, 0]), () => g.turn([[.126, 0], [.126, .005], [.123, .008], [.112, .010], [.109, .014], [.109, .050], [.112, .054], [.112, .062], [.108, .068], [.103, .069]], 48));
    g.mat(BRASS); g.at(facing([0, 0, 0]), () => g.turn([[.1035, .0685], [.1005, .0695], [R, .066], [R, X - .001]], 48)); for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU; screw(g, out(.0085, .1185 * Math.sin(a), .1185 * Math.cos(a)), .0036, a); }
    g.mat('store/enamelled-iron'); face(g, R, X - .003, {n: 48, rings: 4}); const x = X - .0024; g.mat(INK);
    for (let i = 0; i < 60; i++) tick(g, i * 6, R * (i % 5 ? .92 : .89), R * .955, i % 5 ? .0007 : .0020, x);
    ROMAN.forEach((t, i) => { const a = i / 12 * TAU, h = .017; line(g, t, R * .755 * Math.sin(a), R * .755 * Math.cos(a) - h / 2, h, x, {weight: .13, gap: .20}); });
    const cut = {far: true, points: 4, rim: .002}, about = (y, t, draw) => { const c = Math.cos(t * TAU), s = Math.sin(t * TAU); g.at({X: [0, c, -s], Y: [0, s, c], Z: [1, 0, 0], o: [0, y, 0], flip: false}, draw); };
    const blade = (z, l, w) => { g.mat('store/iron-japanned'); const q = [[-w * .35, -l * .16], [w * .35, -l * .16], [w * .5, l * .55], [w * 1.25, l * .72], [0, l], [-w * 1.25, l * .72], [-w * .5, l * .55]]; g.fill(q, ([u, v]) => [u, v, z], {step: 1}); g.loft([z - .0008, z].map(h => q.map(([u, v]) => [u, v, h])), {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5, 6]}); };
    const h = p.with.hour;
    p.move('hour', () => { about(0, 0, () => { g.mat(BRASS); g.turn([[.0032, .043], [.0032, X + .0015], [.0060, X + .0015], [.0060, X + .0025]], 10); }); W.teeth(g, 'hour', cut); about(0, h / 12, () => blade(X + .0028, .058, .0055)); });
    p.move('minute', () => { about(0, 0, () => { g.mat(BRASS); g.turn([[.0020, .034], [.0020, X + .0050], [.0048, X + .0052], [.0040, X + .0070], [0, X + .0073]], 10); }); W.teeth(g, 'minute', {...cut, rim: .0014}); about(0, h % 1, () => blade(X + .0048, .083, .0042)); });
    p.move('between', () => { about(A, 0, () => { g.mat(BRASS); g.turn([[.0016, .035], [.0016, .049]], 8); }); W.teeth(g, 'between', {...cut, link: 'first'}); W.teeth(g, 'between', {...cut, link: 'second', rim: .0009}); });
    g.mat('store/glass-clear'); g.at(facing([.0655, 0, 0]), () => g.turn([[R, 0], [R * .6, .0010], [0, .0016]], 40));
  },
};
