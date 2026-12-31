// Switch by which the watertight doors were let go from the bridge, with its bell push and notice.
//
// What is told: the notice, word for word (British inquiry, before q3977): press the bell for 10 seconds,
// then move the switch to "on" and keep it there, and the doors cannot be moved by hand while it is on.
// A lever, put over to "on" or "off" (Lightoller q14538 to 14542); near the wheel (Pitman, Hichens). No
// lamps told how the doors stood (Olliver). No picture or maker is known, so the form is inferred: an
// iron watertight switch of the time, its lever .19 long, a quadrant with a stop at each end, a brass
// push, an enamelled plate. The wall is inferred too.
// One record: the lever goes over at the second at which the twelve doors fall (trades/openings.mjs NIGHT;
// tests/fresh-bridge-instruments.test.js compares them). It must be off again when the greasers heave
// doors up at a quarter to one (F. Scott q5584 to 5600), or the magnets would hold them; that second is
// inferred. Page: crew/props/bridge-instruments.md.
import {works} from '../works.mjs';
import {BRASS, DIAL, INK, PI, SATIN, lathe, rod} from '../bridge/shapes.mjs';
import {LEAD, screw} from '../bridge/instruments.mjs';
import {slab} from '../steering/shapes.mjs';
import {line} from './_engine-letters.mjs';

export const ON = 0, OFF = 3780, WAY = 90; // seconds after 23:40; degrees from off to on
const X = .098, C = [X, -.045, -.085], PUSH = [.046, .100, -.085], OUT = [1, 0, 0], FACE = {X: [0, 1, 0], Y: [0, 0, 1], Z: OUT, o: [0, 0, 0], flip: false}, RAD = PI / 180;
const NOTICE = [['WATERTIGHT DOORS', .0098], ['IN CASE OF EMERGENCY, TO CLOSE', .0056], ['WATERTIGHT DOORS ON TANK TOP,', .0056], ['PRESS BELL PUSH FOR 10 SECONDS TO GIVE', .0056], ['ALARM, THEN MOVE SWITCH TO ON POSITION', .0056], ['AND KEEP IT THERE.', .0056], ['NOTE. DOORS CANNOT, HOWEVER, BE OPERATED', .0048], ['MECHANICALLY WHILST SWITCH IS ON.', .0048]];
// A letter font without commas: they are drawn as short strokes.
const write = (g, t, z, h, x) => { const parts = t.split(','), full = parts.join(' '); line(g, full.replace(/ {2,}/g, ' '), 0, z, h, x, {weight: .15, gap: .28}); };
export default {
  name: 'bridge-door-switch', label: 'Switch of the watertight doors', evidence: 'British inquiry: the notice (before q3977), Lightoller q14538 to 14542, Pitman, Hichens, Olliver, F. Scott q5584; The Shipbuilder 1911, p. 121', status: 'inferred', ship: 'Titanic', note: 'Words and handling documented, form inferred', mount: 'wall', up: 1.48, budget: 11000, wear: 1, material: 'store/iron-japanned',
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 900}}, joints: {cable: [.020, -.045, -.340]}, look: [X, 0, -.03],
  works: works({
    driver: {part: 'lever', unit: 'degrees', from: 0, to: WAY, rest: 0, secs: .5, log: [[ON - .5, 0], [ON, WAY], [OFF, WAY], [OFF + .5, 0]], by: 'the officer of the watch'},
    parts: {lever: {turn: [-1, 0, 0], at: C}, push: {slide: [-1, 0, 0]}},
    drives: {bell: {part: 'push', unit: 'metres', from: 0, to: .004, rest: 0, secs: .2, log: [[-10.5, 0], [-10.3, .004], [-.8, .004], [-.6, 0]], by: 'his other hand, ten seconds before'}},
    links: [], touch: [['lever', 'frame', 'the spindle in its gland, and the lever against its two stops', {at: C, r: .11}], ['push', 'frame', 'the button in its cup', {at: PUSH, r: .03}]]}),
  draw(g, p) {
    const far = p.with.form === 'far', n = v => far ? Math.max(6, Math.round(v * .3)) : v; g.step = .3;
    // Teak board, and on it the notice under four screws.
    g.mat('store/teak'); g.box([0, -.160, -.225], [.020, .160, .215], {bevel: far ? 0 : .004}); g.mat(DIAL); g.box([.020, -.145, .055], [.0225, .145, .200], {bevel: 0, step: .3}); g.mat(INK);
    if (far) for (let i = 0; i < 6; i++) g.box([.0225, -.11, .168 - i * .017], [.0228, .11, .173 - i * .017], {step: 1}); else { let z = .184; for (const [t, h] of NOTICE) { z -= h * 1.25; write(g, t, z, h, .0230); z -= h * .85; } for (const y of [-.137, .137]) for (const q of [.063, .192]) screw(g, .0225, y, q, .0040, 500 * y + 300 * q); }
    // Iron case, round, with its lid held by six screws; the lever's gland; a quadrant with two stops.
    g.mat('store/iron-japanned'); const [, y, z] = C; lathe(g, [.020, y, z], OUT, far ? [[.082, 0], [.078, .058], [0, .058]] : [[.0840, 0], [.0850, .002], [.0850, .008], [.0800, .012], [.0780, .018], [.0780, .044], [.0840, .045], [.0855, .047], [.0855, .056], [.0835, .058], [.0300, .0595], [0, .0595]], n(56)); if (!far) { for (let i = 0; i < 6; i++) { const a = (i + .5) * PI / 3; screw(g, .0785, y + .0790 * Math.sin(a), z + .0790 * Math.cos(a), .0045, 25 * i, SATIN); }
      g.mat(BRASS); const arc = [], N = 16; for (let i = 0; i <= N; i++) arc.push((-52 + 104 * i / N) * RAD); g.at({...FACE, o: [.0795, y, z]}, () => slab(g, [...arc.map(a => [.066 * Math.sin(a), .066 * Math.cos(a)]), ...arc.toReversed().map(a => [.040 * Math.sin(a), .040 * Math.cos(a)])].reverse(), 0, .0035, {bevel: .0006}));
      for (const [t, a] of [['OFF', -45], ['ON', 45]]) { g.mat(INK); const q = a * RAD; line(g, t, y + .0535 * Math.sin(q * .72), z + .0535 * Math.cos(q * .72) - .0050, .0095, .0835, {weight: .2}); g.mat(BRASS); const s = (a + Math.sign(a) * 9.2) * RAD; rod(g, [.0790, y + .060 * Math.sin(s), z + .060 * Math.cos(s)], OUT, .0040, 0, .0260, 14); } }
    g.mat(BRASS); lathe(g, [.0790, y, z], OUT, far ? [[.022, 0], [.014, .012]] : [[.0240, 0], [.0240, .004], [.0195, .006], [.0195, .012], [.0170, .014], [.0125, .014]], far ? 6 : 6 * 5);
    // Bell push: a brass cup on the board.
    lathe(g, [.020, PUSH[1], PUSH[2]], OUT, far ? [[.034, 0], [.026, .020], [0, .022]] : [[.0350, 0], [.0350, .004], [.0330, .006], [.0300, .008], [.0280, .018], [.0250, .0225], [.0180, .0225], [.0150, .0200], [.0135, .0150]], n(40)); if (!far) { g.mat(SATIN); g.box([.020, PUSH[1] - .030, PUSH[2] - .062], [.022, PUSH[1] + .030, PUSH[2] - .044], {bevel: .0005}); g.mat(INK); line(g, 'BELL', PUSH[1], PUSH[2] - .0570, .0080, .0224, {weight: .18, gap: .45}); }
    p.move('push', () => { g.mat('store/ebonised'); lathe(g, [.020, PUSH[1], PUSH[2]], OUT, [[.0130, .012], [.0130, .0255], [.0110, .0275], [0, .0285]], n(28)); });
    p.move('lever', () => { // drawn at OFF, up to the left; a boss on the spindle, a flat arm, a wooden grip
      const a = -45 * RAD, d = [0, Math.sin(a), Math.cos(a)], at = (s, x = X) => [x, y + d[1] * s, z + d[2] * s]; g.mat(BRASS); rod(g, [.080, y, z], OUT, .0110, 0, .032, n(20)); lathe(g, [X, y, z], OUT, [[.0110, 0], [.0170, .0005], [.0180, .0020], [.0180, .0120], [.0165, .0140], [.0080, .0145], [.0070, .0175], [0, .0180]], n(28));
      g.at({X: [0, d[2], -d[1]], Y: d, Z: OUT, o: [X + .0025, y, z], flip: false}, () => slab(g, [[-.0095, .010], [.0095, .010], [.0072, .090], [.0060, .112], [-.0060, .112], [-.0072, .090]], 0, .0080, {bevel: far ? 0 : .0015})); g.mat(BRASS); lathe(g, at(.106, X + .0065), d, [[.0075, 0], [.0100, .002], [.0100, .010], [.0085, .012]], n(20)); g.mat('store/ebonised'); lathe(g, at(.106, X + .0065), d, [[.0085, .012], [.0115, .022], [.0140, .042], [.0145, .056], [.0125, .072], [.0080, .081], [0, .084]], n(24)); });
    // Lead-covered cable from the foot of the case down the wall.
    g.mat(BRASS); lathe(g, [.040, y, z - .076], [0, 0, -1], [[.0130, -.004], [.0130, .008], [.0110, .010], [.0085, .014]], far ? 6 : 6 * 4); g.mat(LEAD); g.tube([[.040, y, z - .085], [.038, y, z - .108], [.026, y, z - .150], [.020, y, z - .170], [.020, y, -.340]], .0080, far ? 4 : 10);  },
};
