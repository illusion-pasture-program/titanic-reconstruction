// The engine telegraph of the starting platform, one to each main engine.
//
// The bridge moves the black hand by chain and wire and the gong rings. The man
// at the levers turns the brass handle in the middle until the red hand lies
// over the black one: that answers, and rings on the bridge.
//
// What is known: Olympic's telegraphs by Ray of Liverpool stood on brass
// pedestals, and her reserve one had dials of 24 in (sale of 1935, lots 4077 to
// 4083 and 4279). No picture of the dial of Olympic or Titanic is known. Its words
// and fields are those of the bridge, out of the one table bridge/orders.mjs: the
// wire turns both ends alike, so a field must lie at the same angle on both.
// Black on white stays as it was; the bridge has white on black.
import {place} from '../core.mjs';
import {works} from '../works.mjs';
import {ANSWERED, EMERGENCY_ANSWERED, EMERGENCY_RUNG, ENGINE, RUNG, TRAVEL, UNDER_WAY} from '../bridge/orders.mjs';
import {dial} from '../bridge/dial.mjs';
import {DIAL_WIRES} from '../bridge/telegraph-lines.mjs';
import {facing, hand, plate} from './_engine-letters.mjs';

const Z = 1.28, R = .305, CASE = .338, FRONT = .10, BACK = -.10, D = FRONT + .003, PI = Math.PI;
export const SECTORS = ENGINE;
const BRASS = 'store/brass-polished', INK = 'store/ink-black';
// Both hands stand by day where the bridge's stand, and in the night follow the same log. The room names the
// dial by its plate, so the plate says which log it is.
const AXIS = [-1, 0, 0], made = {}, emergency = o => /EMERGENCY/.test(o.says ?? '');
const train = o => made[emergency(o)] ??= (() => { const e = emergency(o), part = {turn: AXIS, at: [0, 0, Z], zero: UNDER_WAY, limits: [-TRAVEL.engine - 1, TRAVEL.engine + 1]}, drive = {unit: 'degrees', from: -TRAVEL.engine, to: TRAVEL.engine, rest: UNDER_WAY, secs: 4};
  return works({driver: {...drive, part: 'order', log: e ? EMERGENCY_RUNG : RUNG, by: 'the wires from the bridge'}, drives: {reply: {...drive, part: 'reply', log: e ? EMERGENCY_ANSWERED : ANSWERED, by: 'the man at the levers'}}, parts: {order: part, reply: {...part}}, links: [], touch: [['order', 'reply', 'one shaft inside the other', {at: [D, 0, Z], r: .06}], ['order', 'frame', 'shaft through the dial', {at: [D, 0, Z], r: .06}], ['reply', 'frame', 'shaft through the dial', {at: [D, 0, Z], r: .06}]]}); })();

export default {
  name: 'engine-telegraph', label: 'Engine telegraph on the starting platform',
  evidence: 'Sale of the fittings of Olympic, 1935, lots 4077-4083 and 4279: Ray of Liverpool, brass pedestals, dials of 24 in. Words and fields: as the bridge, after Oceanic’s dial by Ray (bridge/orders.mjs)',
  status: 'sister', ship: 'Olympic',
  note: 'Maker, metal and breadth of the dial from the sale. Words and angles are those of the bridge. The repeaters of Aquitania, 1914, had STOP, SLOW, HALF, FULL alone. Inferred: that this dial had the bridge’s eleven fields, black on white, the profile, the handle, the place of the gong, AHEAD on the right.',
  mount: 'floor', budget: 12000, wear: 2, material: BRASS,
  options: {form: 'plain', says: 'PORT ENGINE'}, forms: {far: {with: {form: 'far'}, at: 9, budget: 3400}},
  joints: DIAL_WIRES, look: [FRONT, 0, Z],
  works: train,
  photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 20 : 44;
    g.mat(BRASS); g.step = .3;
    // Pedestal: foot with its bolts, a waisted column, a cap that takes the case.
    g.turn([[.235, 0], [.235, .022], [.215, .034], [.15, .048], [.105, .085], [.082, .15], [.07, .28], [.062, .55], [.06, .74], [.068, .80], [.09, .815], [.094, .83], [.09, .845], [.07, .86], [.075, .90], [.11, .945], [.12, .96]], far ? 14 : 28);
    if (!far) for (let i = 0; i < 6; i++) { const t = (i + .5) / 6 * 2 * PI; g.at(place(.20 * Math.cos(t), .20 * Math.sin(t), .036, t), () => g.turn([[.014, -.004], [.014, .010], [.011, .012], [.006, .012], [.006, .018], [0, .019]], 6)); }
    // Case: a shallow drum on edge. Its bezel is screwed on in front.
    const drum = [[0, BACK], [.30, BACK], [CASE - .012, BACK + .006], [CASE, BACK + .02], [CASE, FRONT - .012], [CASE + .010, FRONT - .010], [CASE + .010, FRONT + .012], [CASE - .004, FRONT + .020], [R + .012, FRONT + .018], [R, FRONT + .008], [R, FRONT]];
    g.at(facing([0, 0, Z]), () => g.turn(drum, n));
    if (!far) for (let i = 0; i < 12; i++) { const t = (i + .5) / 12 * 2 * PI; g.at(facing([FRONT + .019, (R + .021) * Math.sin(t), Z + (R + .021) * Math.cos(t)]), () => { g.mat(BRASS); g.turn([[.0065, -.002], [.006, .002], [0, .003]], 8); }); }
    // The box over the case through which the four wires come, two of the order and two of the answer, each with its stuffing.
    g.box([-.045, -.095, Z + CASE - .012], [.045, .095, Z + CASE + .028], {bevel: .006}); for (const [x, y] of Object.values(DIAL_WIRES)) g.at(place(x, y, Z + CASE + .028), () => g.turn([[.017, 0], [.017, .014], [.010, .018], [.010, .026], [.002, .026]], far ? 8 : 12));
    // The dial.
    g.at(place(0, 0, Z), () => dial(g, {kind: 'engine', side: 'S', ahead: 1, R, x: D, hole: .012, ink: INK, ground: 'store/enamel-white', far, n}));
    // Both hands are drawn upright, at STOP, and stand by day where the order has turned them.
    const t0 = UNDER_WAY * PI / 180, set = {X: [1, 0, 0], Y: [0, Math.cos(t0), -Math.sin(t0)], Z: [0, Math.sin(t0), Math.cos(t0)], o: [0, 0, 0], flip: false}, stood = draw => g.at(place(0, 0, Z), () => g.at(set, draw));
    p.move('order', () => { stood(() => { g.mat(INK); hand(g, [[.0, -.075], [.014, -.070], [.007, -.02], [.007, .115], [.021, .118], [0, .172]], D + .006); }); });
    p.move('reply', () => stood(() => {
      g.mat('store/red-paint'); hand(g, [[.004, 0], [.004, .092], [.013, .095], [0, .122]], D + .011);
      g.mat(BRASS); g.at(facing([D + .010, 0, 0]), () => g.turn([[.026, 0], [.026, .012], [.020, .020], [.013, .023], [.013, .040], [0, .041]], far ? 10 : 20));
      // The handle, that he takes in his fist.
      g.tube([[D + .042, 0, -.045], [D + .042, 0, .070]], .009, 10, {caps: true}); g.mat('store/ebonised'); g.at(place(D + .042, 0, .066, 0, {tilt: PI / 2}), () => g.turn([[.009, 0], [.015, .010], [.018, .035], [.015, .062], [.007, .070], [0, .070]], far ? 8 : 14));
    }));
    // Which engine it speaks for, on the front of the case over the dial's foot.
    if (!far) { g.mat(BRASS); g.box([.05, -.05, .888], [.103, .05, .922], {bevel: .003}); plate(g, p.with.says, 0, .905, .012, .1032); }
    // The gong, on the column under the dial, and its hammer.
    g.mat('store/gunmetal'); g.at(facing([.075, 0, .70]), () => { g.turn([[.012, -.02], [.012, .012]], 10); g.turn([[.068, .008], [.069, .012], [.064, .024], [.050, .034], [.028, .040], [0, .042]], far ? 14 : 26); g.turn([[0, .038], [.027, .036], [.048, .030], [.061, .021], [.066, .008]], far ? 14 : 26); });
    g.mat('store/steel-forged'); g.tube([[.060, .080, .83], [.085, .083, .775], [.090, .080, .745]], .004, 6, {caps: true}); g.at(place(.090, .0785, .735), () => g.turn([[0, -.012], [.009, -.007], [.011, 0], [.009, .007], [0, .012]], 10));
  },
};
