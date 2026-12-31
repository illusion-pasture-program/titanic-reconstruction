// The book safe of the purser's office: Ratner, 5 ft by 4 by 2, two doors with a lock each, 96 metal
// pigeon-holes, a lamp inside that lights itself, on an oak stand, held by two iron stays to the
// ceiling (sale of Olympic, November 1935, lots 929 to 934). Sizes, makers and counts are the
// catalogue's; no picture of it is known, so how it looks and works inside is inferred from
// safes of its kind. crew/props/purser.md.
//
// How it works. The handle on the right leaf turns a disc; a pin on the disc, 22 mm from its
// middle, runs in a slot of the bolt bar and draws three bolts from behind the left leaf. With
// the right leaf open a second handle, inside on the edge of the left leaf, draws the bolts at
// its head and foot. Axes: x out of the front, y to the right of who faces it, z up.
import {place} from '../core.mjs';
import {works} from '../works.mjs';
import {plate} from './_engine-letters.mjs';

const W = 1.219, H = 1.524, D = .610, S = .27, T = .045, X = D / 2, Y = W / 2, Z0 = S, Z1 = S + H, DOOR = .070, GAP = .003, IY = Y - T, LO = Z0 + T, HI = Z1 - T, MID = (LO + HI) / 2;
const COLS = 12, ROWS = 8, CEIL = 2.472 /* PANEL of the plan where it stands */, PIN = .022, IRON = 'store/iron-japanned', STEEL = 'store/steel-dressed', TURNED = 'store/steel-turned', BRASS = 'store/brass-lacquered', OAK = 'store/oak';
// A pin at 45 degrees before the middle of its slot to 45 behind it: the bar goes r(sin 45 - cos(45 + q)).
const PAINT = 'store/engine-bed-paint';   // dark green oil paint like the large safe beside it: chosen, no source names it
const throwOf =(from, sign) => Array.from({length: 19}, (_, i) => { const q = i * 5; return [q, sign * PIN * (Math.SQRT1_2 - Math.cos((45 + q) * Math.PI / 180))]; });
const wide = l => [[-1, l[0][1]], ...l, [l.at(-1)[0] + 1, l.at(-1)[1]]], hand = (to, a, b, v) => ({name: 'hand to ' + to, cam: ['hand', to], law: wide([[0, 0], ...a ? [[a, 0]] : [], [b, v], ...b < 100 ? [[100, v]] : []])});
const KNOB = [X, .085, MID], INNER = [X - DOOR - .012, -.075, MID], HR = [X + .008, IY + .001, 0], HL = [X + .008, -IY - .001, 0], BOLTS = [LO + .22, MID, HI - .22];

export default {
  name: 'purser-safe-book', label: 'Book safe of the purser’s office',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lots 929 to 934: Ratner’s steel book safe, 5 by 4 by 2 ft, two doors and two locks, 96 metal pigeon-holes, automatic light, oak stand, two iron stays to the ceiling', status: 'sister', ship: 'Olympic',
  note: 'Size, maker, doors, pigeon-holes, lamp, stand and stays by the catalogue. That Titanic’s was the same is taken from her sister. No picture is known: thickness, colour, handles and the throw of the bolts are inferred.',
  mount: 'floor', budget: 9500, wear: 1, solid: true, material: IRON, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 6, budget: 1900}},
  joints: {wire: [-X, 0, Z1 - .10], lamp: [.12, 0, HI - .03]}, look: [X, 0, 1.0],
  works: works({
    parts: {
      hand: {turn: [1, 0, 0], at: [0, 0, 0], hidden: true},
      right: {turn: [0, 0, 1], at: HR}, 'handle-right': {turn: [1, 0, 0], at: KNOB, on: 'right'}, 'bolts-right': {slide: [0, 1, 0], on: 'right'},
      left: {turn: [0, 0, 1], at: HL}, 'handle-left': {turn: [1, 0, 0], at: INNER, on: 'left'}, 'bolt-head': {slide: [0, 0, 1], on: 'left'}, 'bolt-foot': {slide: [0, 0, 1], on: 'left'},
    },
    links: [
      hand('handle-right', 0, 12, 90), {name: 'pin of the right disc', cam: ['handle-right', 'bolts-right'], law: wide(throwOf(0, 1))}, hand('right', 12, 50, 108),
      hand('handle-left', 50, 62, 90), {name: 'upper pin of the left disc', cam: ['handle-left', 'bolt-head'], law: wide(throwOf(0, -1))}, {name: 'lower pin of the left disc', cam: ['handle-left', 'bolt-foot'], law: wide(throwOf(0, 1))}, hand('left', 62, 100, -108),
    ],
    touch: [
      ['right', 'frame', 'the pins of its hinges', {at: [HR[0], HR[1], MID], r: .9}], ['left', 'frame', 'the pins of its hinges', {at: [HL[0], HL[1], MID], r: .9}],
      ['handle-right', 'right', 'its spindle in the leaf', {at: KNOB, on: 'right', r: .07}], ['handle-right', 'bolts-right', 'the pin in the slot of the bar', {at: [X - DOOR, KNOB[1], MID], on: 'right', r: .06}],
      ['bolts-right', 'right', 'the bar on the leaf', {at: [X - DOOR, .09, MID], on: 'right', r: .7}], ['handle-left', 'left', 'its spindle in the leaf', {at: INNER, on: 'left', r: .06}],
      ['bolt-head', 'left', 'the bolt in its guides', {at: [X - DOOR, -.075, MID + .35], on: 'left', r: .45}], ['bolt-foot', 'left', 'the bolt in its guides', {at: [X - DOOR, -.075, MID - .35], on: 'left', r: .45}],
      ['bolt-head', 'handle-left', 'the pin in its slot', {at: INNER, on: 'left', r: .07}], ['bolt-foot', 'handle-left', 'the pin in its slot', {at: INNER, on: 'left', r: .07}],
      ['bolt-head', 'frame', 'the bolt in its hole in the head', {at: [X - DOOR - .012, -.075, HI], r: .05}], ['bolt-foot', 'frame', 'the bolt in its hole in the sill', {at: [X - DOOR - .012, -.075, LO], r: .05}],
    ],
    driver: {part: 'hand', unit: 'degrees', from: 0, to: 100, rest: 0, secs: 9, by: 'by hand: right handle, right leaf, then the handle inside and the left leaf; the time is a guess'},
  }),
  draw(g, p) {
    const far = p.with.form === 'far', bev = far ? 0 : .003, box = (a, b, o = {}) => g.box(a, b, {bevel: bev, ...o}), flat = (a, b, o = {}) => g.box(a, b, {bevel: 0, ...o}); g.step = .6;
    // Oak stand: four square legs, a rail round, a board under the safe.
    g.mat(OAK); for (const x of [-1, 1]) for (const y of [-1, 1]) { const a = x * (X - .045), b = y * (Y - .05); box([a - .035, b - .035, 0], [a + .035, b + .035, S - .03]); }
    for (const x of [-1, 1]) box([x * (X - .045) - .014, -Y + .08, S - .13], [x * (X - .045) + .014, Y - .08, S - .03]); for (const y of [-1, 1]) box([-X + .08, y * (Y - .05) - .014, S - .13], [X - .08, y * (Y - .05) + .014, S - .03]); box([-X - .015, -Y - .015, S - .03], [X + .015, Y + .015, S]);
    // The body: five plates.
    g.mat(PAINT); for (const y of [-1, 1]) box([-X, y > 0 ? IY : -Y, Z0], [X, y > 0 ? Y : -IY, Z1], {bevel: far ? 0 : .006}); box([-X, -IY, HI], [X, IY, Z1]); box([-X, -IY, Z0], [X, IY, LO]); box([-X, -IY, LO], [-X + T, IY, HI]);
    // One gold line on each side, like that on the leaves.
    g.mat('store/line-gold'); for (const s of [-1, 1]) { const q = .060, w = .004, a = -X + q, b = X - q, c = Z0 + q, d = Z1 - q, r = (x0, x1, u0, u1) => g.quad([s > 0 ? x1 : x0, s * (Y + .0006), u0], [s > 0 ? x0 - x1 : x1 - x0, 0, 0], [0, 0, u1 - u0], {step: 2}); r(a, b, c, c + w); r(a, b, d - w, d); r(a, a + w, c, d); r(b - w, b, c, d); }
    // Pigeon-holes of thin sheet, twelve by eight.
    const x0 = -X + T, x1 = .160 /* clear of the handle inside the left leaf */, pw = 2 * IY / COLS, ph = (HI - LO) / ROWS; g.mat('store/green-grey-paint');
    for (let i = 1; i < COLS; i++) flat([x0, -IY + i * pw - .001, LO], [x1, -IY + i * pw + .001, HI], {skip: '-x+z-z'}); for (let j = 1; j < ROWS; j++) flat([x0, -IY, LO + j * ph - .001], [x1 + .001, IY, LO + j * ph + .001], {skip: '-x+y-y'});
    if (!far) {
      // Numbers on each hole, and what passengers have handed in: envelopes tied and sealed.
      g.mat('store/ivory-paint'); for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const y = -IY + (i + .5) * pw, z = LO + j * ph; g.quad([x1 + .0016, y - .012, z + .0012], [0, .024, 0], [0, 0, .011]); }
      for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const q = (i * 11 + j * 17 + i * j * 3) % 7; if (q > 2) continue; const y = -IY + (i + .5) * pw, z = LO + j * ph + .0015; g.at(place(.035 + q * .012, y, z, (q - 1) * .03), () => { g.mat(q === 1 ? 'store/paper-cream' : 'store/paper-white'); flat([-.11, -.036, 0], [.11, .036, .012 + q * .008]); g.mat('store/leather-red'); flat([-.012, -.037, -.0002], [-.008, .037, .0128 + q * .008]); }); }
      // The lamp under the head, with its spring button on the frame: the door lets it go.
      g.mat(BRASS); g.at(place(.205, 0, HI, 0, {tilt: Math.PI}), () => g.turn([[.018, 0], [.018, .006], [.011, .010], [.011, .026]], 12)); g.mat('store/glass-obscured'); g.at(place(.205, 0, HI - .026, 0, {tilt: Math.PI}), () => g.turn([[.010, 0], [.018, .014], [.017, .030], [.0004, .042]], 12));
    }
    // Two stays of flat iron from the top to the ceiling, each with a foot at both ends.
    g.mat(IRON); for (const y of [-1, 1]) { const b = y * (Y - .16); box([-.018, b - .004, Z1], [.018, b + .004, CEIL]); for (const [z, s] of [[Z1, 1], [CEIL - .006, 1]]) { box([-.018, Math.min(b, b + y * .07), z], [.018, Math.max(b, b + y * .07), z + .006 * s]); } if (!far) { g.mat('store/steel-nut'); for (const z of [Z1 + .006]) g.at(place(0, b + y * .042, z), () => g.turn([[.010, 0], [.010, .006], [.0004, .007]], 6)); g.mat(IRON); } }
    // Hinges: three knuckles to a leaf, on the edge of the body.
    for (const y of [-1, 1]) for (const z of [LO + .14, MID, HI - .14]) { const h = y > 0 ? HR : HL; g.at(place(h[0] + .006, h[1] + y * .012, z - .045), () => g.turn([[.0004, 0], [.011, 0], [.011, .044], [.0004, .044]], far ? 6 : 12)); }
    for (const [n, s] of [['right', 1], ['left', -1]]) p.move(n, () => {
      const a = s > 0 ? GAP : -IY + GAP, b = s > 0 ? IY - GAP : -GAP, z0 = LO + GAP, z1 = HI - GAP, b0 = X - DOOR; g.mat(PAINT);
      box([X - .014, a, z0], [X, b, z1]); box([b0 + .002, a + .006, z0 + .006], [X - .014, b - .006, z1 - .006], {bevel: 0});
      // Its half of the hinges turns with it.
      for (const z of [LO + .14, MID, HI - .14]) { const h = s > 0 ? HR : HL; g.at(place(h[0] + .006, h[1] + s * .012, z), () => g.turn([[.0004, 0], [.011, 0], [.011, .044], [.0004, .044]], far ? 6 : 12)); flat([X - .001, Math.min(h[1] - s * .05, h[1]), z + .002], [X + .006, Math.max(h[1] - s * .05, h[1]), z + .042]); }
      g.mat('store/line-gold'); if (!far) for (const e of [.045]) for (const [y0, y1, u0, u1] of [[a + e, b - e, z0 + e, z0 + e + .004], [a + e, b - e, z1 - e - .004, z1 - e], [a + e, a + e + .004, z0 + e, z1 - e], [b - e - .004, b - e, z0 + e, z1 - e]]) g.quad([X + .0006, y0, u0], [0, y1 - y0, 0], [0, 0, u1 - u0], {step: 2});
      // Inside, a steel plate over the lock; outside, the drop of the keyhole.
      g.mat(STEEL); flat([b0 - .001, Math.min(s * .035, s * .20), MID - .16], [b0 + .003, Math.max(s * .035, s * .20), MID + .16]);
      if (!far) { const k = [X, s * .085, MID - .14]; g.mat(BRASS); g.at(place(...k, 0, {tilt: Math.PI / 2}), () => g.turn([[.020, 0], [.020, .002], [.0004, .003]], 16)); box([X + .002, k[1] - .009, k[2] - .026], [X + .006, k[1] + .009, k[2] + .008], {bevel: .002}); }
      if (s > 0 && !far) plate(g, 'RATNER', .30, HI - .24, .018, X + .001);
      if (s < 0) { g.mat(STEEL); for (const z of [LO + .10, MID - .30, MID + .30, HI - .10]) flat([b0 - .026, -.097, z - .012], [b0 + .002, -.089, z + .012]), flat([b0 - .026, -.061, z - .012], [b0 + .002, -.053, z + .012]); }
    });
    p.move('handle-right', () => { g.mat('store/nickel-plate'); g.at(place(X, KNOB[1], MID, 0, {tilt: Math.PI / 2}), () => g.turn([[.030, 0], [.030, .004], [.012, .010], [.011, .034], [.016, .040], [.0004, .046]], far ? 8 : 20)); g.tube([[X + .036, KNOB[1], MID - .062], [X + .038, KNOB[1], MID], [X + .036, KNOB[1], MID + .062]], t => .0065 + .003 * Math.abs(2 * t - 1), far ? 5 : 10, {caps: true}); g.mat(TURNED); g.at(place(X - DOOR - .022, KNOB[1], MID, 0, {tilt: Math.PI / 2}), () => g.turn([[.0004, 0], [.030, 0], [.030, .006], [.0004, .006]], far ? 8 : 20)); });
    p.move('bolts-right', () => { const b0 = X - DOOR; g.mat(TURNED); flat([b0 - .014, .044, BOLTS[0] - .03], [b0 - .002, .062, BOLTS[2] + .03]); for (const z of BOLTS) g.tube([[b0 - .015, -.024, z], [b0 - .015, .060, z]], .011, far ? 6 : 12, {caps: true}); });
    p.move('handle-left', () => { g.mat(TURNED); g.at(place(INNER[0] - .022, INNER[1], MID, 0, {tilt: Math.PI / 2}), () => g.turn([[.0004, 0], [.030, 0], [.030, .006], [.008, .008], [.008, .030]], far ? 8 : 20)); g.mat(BRASS); g.tube([[INNER[0] - .024, INNER[1], MID], [INNER[0] - .034, INNER[1] - .012, MID], [INNER[0] - .034, INNER[1] - .070, MID]], .006, far ? 5 : 8, {caps: true}); });
    for (const [n, z0, z1] of [['bolt-head', MID + .034, HI + .024], ['bolt-foot', LO - .024, MID - .034]]) p.move(n, () => { g.mat(TURNED); g.tube([[INNER[0], INNER[1], z0], [INNER[0], INNER[1], z1]], .010, far ? 6 : 12, {caps: true}); });
  },
};
