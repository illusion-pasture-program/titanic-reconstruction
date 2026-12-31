// The large safe of the purser's office. That there was one is told by those who asked for their
// valuables after the collision; its maker is given as Ratner by one writer and Milner by another,
// neither with a source. So it bears no name, and its size and works are those of safes of the
// time. crew/briefs/purser.md, chapter 4.
//
// How it works. The handle turns a disc behind the door; a pin on the disc, 22 mm from its middle,
// runs in a slot of the bolt bar and draws five bolts out of the frame. A quarter turn is the whole
// throw, 31 mm. Then the door swings on two pivots. Axes: x out of the front, y to the right of who
// faces it, z up; hinges at the right.
import {place} from '../core.mjs';
import {works} from '../works.mjs';

const W = .92, H = 1.62, D = .72, T = .075, FOOT = .08, X = D / 2, Y = W / 2, Z0 = FOOT, Z1 = H, IY = Y - T, LO = Z0 + T, HI = Z1 - T, MID = (LO + HI) / 2, DOOR = .105, GAP = .0025;
const PIN = .022, IRON = 'store/engine-bed-paint' /* dark green oil paint: the colour is chosen, no source names it */, STEEL = 'store/steel-dressed', TURNED = 'store/steel-turned', BRASS = 'store/brass-lacquered', OAK = 'store/oak';
// The pin from 45 degrees before the middle of its slot to 45 behind it; the bar goes toward the hinges.
const THROW = Array.from({length: 19}, (_, i) => { const q = i * 5; return [q, PIN * (Math.SQRT1_2 - Math.cos((45 + q) * Math.PI / 180))]; });
const HINGE = [X + .004, IY + .001, 0], KNOB = [X, -.10, MID], KEY = [X, -.10, MID + .17], BOLTS = [-2, -1, 0, 1, 2].map(i => MID + i * .30), BACK = X - DOOR;

export default {
  name: 'purser-safe', label: 'Large safe of the purser’s office',
  evidence: 'Survivors who asked the purser for their valuables after the collision; the White Star Line’s own terms: “in the Purser’s safe”', status: 'inferred',
  note: 'That it stood here is told; its maker is reported two ways without a source, so it has no name. Size, colour, handle, bolts and inside are those of fire-resisting safes of the time.',
  mount: 'floor', budget: 4200, wear: 1, solid: true, material: IRON, options: {form: 'plain', emptied: false}, forms: {far: {with: {form: 'far'}, at: 6, budget: 900}},
  joints: {}, look: [X, 0, 1.0],
  works: works({
    parts: {
      hand: {turn: [1, 0, 0], at: [0, 0, 0], hidden: true},
      door: {turn: [0, 0, 1], at: HINGE}, handle: {turn: [1, 0, 0], at: KNOB, on: 'door'}, bolts: {slide: [0, 1, 0], on: 'door'},
    },
    links: [
      {name: 'hand to the handle', cam: ['hand', 'handle'], law: [[-1, 0], [0, 0], [22, 90], [101, 90]]},
      {name: 'pin of the disc', cam: ['handle', 'bolts'], law: [[-1, THROW[0][1]], ...THROW, [91, THROW.at(-1)[1]]]},
      {name: 'hand to the door', cam: ['hand', 'door'], law: [[-1, 0], [22, 0], [100, 112], [101, 112]]},
    ],
    touch: [
      ['door', 'frame', 'its two pivots', {at: [HINGE[0], HINGE[1], MID], r: .95}],
      ['handle', 'door', 'its spindle in the door', {at: KNOB, on: 'door', r: .09}], ['handle', 'bolts', 'the pin in the slot of the bar', {at: [BACK, KNOB[1], MID], on: 'door', r: .07}],
      ['bolts', 'door', 'the bar in its guides', {at: [BACK, -.2, MID], on: 'door', r: .9}], ['bolts', 'frame', 'the bolts in their holes', {at: [BACK - .015, -IY, MID], r: .75}],
    ],
    driver: {part: 'hand', unit: 'degrees', from: 0, to: 100, rest: 0, secs: 7, by: 'by hand: a quarter turn of the handle, then the door; the time is a guess'},
  }),
  draw(g, p) {
    const far = p.with.form === 'far', box = (a, b, o = {}) => g.box(a, b, {bevel: far ? 0 : .004, ...o}), flat = (a, b, o = {}) => g.box(a, b, {bevel: 0, ...o}); g.step = .6;
    // An iron plinth, then the body: thick walls, as they are filled against fire.
    g.mat('store/iron-japanned'); box([-X + .03, -Y + .03, 0], [X - .03, Y - .03, Z0]);
    // A gold line on each side like that of the door.
    g.mat('store/line-gold'); for (const s of [-1, 1]) for (const [q, w] of far ? [[.070, .006]] : [[.070, .005], [.083, .0018]]) { const a = -X + q, b = X - q, c = Z0 + q, d = Z1 - q, r = (x0, x1, u0, u1) => g.quad([s > 0 ? x1 : x0, s * (Y + .0006), u0], [s > 0 ? x0 - x1 : x1 - x0, 0, 0], [0, 0, u1 - u0], {step: 2}); r(a, b, c, c + w); r(a, b, d - w, d); r(a, a + w, c, d); r(b - w, b, c, d); }
    g.mat(IRON);
    for (const y of [-1, 1]) box([-X, y > 0 ? IY : -Y, Z0], [X, y > 0 ? Y : -IY, Z1], {bevel: far ? 0 : .012}); box([-X, -IY, HI], [X, IY, Z1]); box([-X, -IY, Z0], [X, IY, LO]); box([-X, -IY, LO], [-X + T, IY, HI]);
    // Inside: oak drawers at the head, two shelves below.
    const x0 = -X + T, x1 = BACK - .055; g.mat(OAK); for (const z of [LO + .42, LO + .80, HI - .24]) flat([x0, -IY, z], [x1, IY, z + .018]); flat([x0, -.009, HI - .222], [x1, .009, HI]);
    if (!far) {
      for (const s of [-1, 1]) { const a = s > 0 ? .012 : -IY + .003, b = s > 0 ? IY - .003 : -.012; box([x1 - .02, a, HI - .218], [x1 + .001, b, HI - .004]); g.mat(BRASS); g.at(place(x1 + .001, (a + b) / 2, HI - .11, 0, {tilt: Math.PI / 2}), () => g.turn([[.009, 0], [.006, .006], [.006, .012], [.012, .018], [.010, .024], [.0004, .026]], 14)); g.mat(OAK); }
      // What was handed in: envelopes sealed with red wax, small boxes, the money in its bags.
      if (!p.with.emptied) {
        for (const [y, z, k] of [[-.27, LO + .818, 0], [-.06, LO + .818, 2], [.16, LO + .818, 1], [.27, LO + .438, 0]]) g.at(place(.02 + k * .01, y, z, k * .05 - .04), () => { for (let i = 0; i <= k + 1; i++) { g.mat(i % 2 ? 'store/paper-white' : 'store/paper-cream'); flat([-.12, -.05 - i * .002, i * .013], [.12, .05 - i * .001, i * .013 + .012]); } g.mat('store/leather-red'); g.at(place(.03, 0, (k + 2) * .013 - .001), () => g.turn([[.012, 0], [.010, .002], [.0004, .0024]], 10)); });
        g.mat('store/leather-green'); box([-.08, -.32, LO + .438], [.09, -.12, LO + .52]); g.mat('store/leather-brown'); box([-.06, -.08, LO + .438], [.08, .07, LO + .50]);
        g.mat('store/canvas'); for (const [y, x] of [[-.24, 0], [-.07, .02], [.11, -.01]]) g.at(place(x, y, LO), () => { g.turn([[.0004, 0], [.055, .002], [.070, .030], [.064, .085], [.030, .118], [.018, .128], [.030, .150], [.026, .152], [.0004, .140]], 14); });
      }
    }
    p.move('door', () => {
      const a = -IY + GAP, b = IY - GAP, z0 = LO + GAP, z1 = HI - GAP; g.mat(IRON); box([X - .018, a, z0], [X, b, z1]); flat([BACK, a + .007, z0 + .007], [X - .018, b - .012, z1 - .007]);
      // A pivot at head and foot with its strap, and the drop over the keyhole.
      for (const z of [LO + .09, HI - .15]) { g.at(place(HINGE[0], HINGE[1], z), () => g.turn([[.0004, 0], [.015, .001], [.017, .008], [.017, .054], [.015, .061], [.0004, .062]], far ? 6 : 16)); flat([X - .001, HINGE[1] - .10, z + .006], [X + .005, HINGE[1], z + .056]); }
      if (far) return;
      g.mat('store/line-gold'); const e = .055, r = (y0, y1, u0, u1) => g.quad([X + .0006, y0, u0], [0, y1 - y0, 0], [0, 0, u1 - u0], {step: 2}); for (const [q, w] of [[e, .005], [e + .013, .0018]]) { r(a + q, b - q, z0 + q, z0 + q + w); r(a + q, b - q, z1 - q - w, z1 - q); r(a + q, a + q + w, z0 + q, z1 - q); r(b - q - w, b - q, z0 + q, z1 - q); }
      g.mat(BRASS); g.at(place(...KEY, 0, {tilt: Math.PI / 2}), () => g.turn([[.024, 0], [.024, .002], [.0004, .003]], 20)); box([X + .002, KEY[1] - .010, KEY[2] - .036], [X + .007, KEY[1] + .010, KEY[2] + .010], {bevel: .002});
      // Behind: the plate over the lock and the guides of the bolts.
      g.mat(STEEL); flat([BACK - .001, KNOB[1] - .11, MID - .22], [BACK + .002, KNOB[1] + .13, MID + .24]); for (const z of BOLTS) flat([BACK - .034, -.30, z - .020], [BACK + .002, -.286, z + .020]);
    });
    p.move('handle', () => {
      g.mat('store/nickel-plate'); g.at(place(X, KNOB[1], MID, 0, {tilt: Math.PI / 2}), () => g.turn([[.036, 0], [.036, .004], [.014, .011], [.013, .040], [.020, .047], [.018, .056], [.0004, .058]], far ? 8 : 22));
      g.tube([[X + .046, KNOB[1], MID - .080], [X + .049, KNOB[1], MID], [X + .046, KNOB[1], MID + .080]], t => .007 + .004 * Math.abs(2 * t - 1), far ? 5 : 12, {caps: true}); g.mat(TURNED); g.at(place(BACK - .026, KNOB[1], MID, 0, {tilt: Math.PI / 2}), () => g.turn([[.0004, 0], [.032, 0], [.032, .007], [.0004, .007]], far ? 8 : 22));
    });
    p.move('bolts', () => { g.mat(TURNED); flat([BACK - .018, -.262, BOLTS[0] - .03], [BACK - .003, -.236, BOLTS[4] + .03]); flat([BACK - .018, -.236, MID - .012], [BACK - .003, KNOB[1] + .02, MID + .012]); for (const z of BOLTS) g.tube([[BACK - .018, -IY - .030, z], [BACK - .018, -.24, z]], .013, far ? 6 : 12, {caps: true}); });
  },
};
