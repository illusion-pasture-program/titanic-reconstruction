// Receiver of the Submarine Signal Company: by its two telephones one listened to the microphones in
// the tanks of the fore hold, port and starboard in turn, and heard on which side a bell was louder.
//
// The Shipbuilder 1911, Fig. 145, shows this pattern. Its camera was fitted to eight corners of box and
// flange (out/bridge-instruments/sub-fit.py): the writing then stands even on both sides of the middle,
// which nothing had told it. All measures are in heights of the box, `H`. How large H was is not said:
// .25 m gives telephones of .16 m, the length of hand receivers of the time; inferred.
// The front is grey beside bright knobs and screws, with black letters: brass left dull, inferred.
// Lever, disc and window: the word in the window changes with the lever; the link inside is inferred.
// Page: crew/props/bridge-instruments.md. x out of the wall, y to the reader's right.
import {place} from '../core.mjs';
import {works} from '../works.mjs';
import {BRASS, INK, PI, curve, lathe, rod} from '../bridge/shapes.mjs';
import {ahead, slab} from '../steering/shapes.mjs';
import {round, tick, word} from './_engine-letters.mjs';

const H = .25, W = .676 * H, T = .02 * H, D = .415 * H, OUT = [1, 0, 0], IRON = 'store/black-paint-cast', PLATE = 'store/brass-dull';
const LEVER = [D, -.182 * H, -.062 * H], KNOB = [D, .185 * H, -.064 * H], WIN = [0, .153 * H], RW = .20 * H, HW = .043 * H, SPAN = .30; // the disc turns about WIN; window: middle radius, half its height, half its angle
const FACE = {X: [0, 1, 0], Y: [0, 0, 1], Z: OUT, o: [0, 0, 0], flip: false}, REST = 27; // the lever hangs 27 degrees off the plumb line on PORT
const train = works({driver: {part: 'lever', unit: 'degrees', from: 0, to: 54, rest: 0, secs: .5, by: 'the officer who listens'}, parts: {lever: {turn: [1, 0, 0], at: LEVER}, disc: {turn: [1, 0, 0], at: [D, ...WIN]}, knob: {turn: [-1, 0, 0], at: KNOB}},
  drives: {set: {part: 'knob', unit: 'degrees', from: 0, to: 79, rest: 0, secs: .5, by: 'the officer: one set of telephones or the other'}},
  links: [{cam: ['lever', 'disc'], law: [[0, 0], [54, 72]], name: 'link inside the case'}], touch: [['lever', 'frame', 'spindle in the case', {at: LEVER, r: .02}], ['knob', 'frame', 'spindle in the case', {at: KNOB, r: .02}]]});
export default {
  name: 'bridge-submarine', label: 'Receiver for submarine bells', evidence: 'The Shipbuilder 1911, Fig. 145 and p. 331', status: 'maker', ship: 'Olympic', note: 'Size inferred from its telephones; the inside and the tint of the plate inferred', mount: 'wall', up: 1.35, budget: 13000, wear: 1, material: IRON,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 1500}}, joints: {port: [.02, -.05, -H / 2 - .001], starboard: [.02, .05, -H / 2 - .001]}, look: [D, 0, 0],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0331_fig_145.jpg', note: 'Fig. 145', light: 'day', shift: true, points: [[D, -W / 2, H / 2, 266, 98], [D, W / 2, H / 2, 898, 62], [D, W / 2, -H / 2, 900, 1160], [D, -W / 2, -H / 2, 264, 1142], [T, W / 2, H / 2, 1093, 97], [T, W / 2, -H / 2, 1093, 1192], [D, -.199 * H, -.335 * H, 390, 982], [D, .302 * H, .199 * H, 866, 392], [...LEVER, 408, 688], [...KNOB, 752, 682]]}], works: train,
  draw(g, p) {
    const far = p.with.form === 'far', n = v => far ? Math.max(6, Math.round(v * .3)) : v, y1 = W / 2, z1 = H / 2; g.step = .2;
    const corner = (y, z, r, k) => [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([a, b, from]) => Array.from({length: k + 1}, (_, i) => { const t = (from + 90 * i / k) * PI / 180; return [a * (y - r) + r * Math.cos(t), b * (z - r) + r * Math.sin(t)]; }));
    // Back plate with round corners, box, and the front plate with the window cut in it.
    const f = .068 * H; g.mat(IRON); g.at(FACE, () => slab(g, corner(y1 + f, z1 + f, .045 * H, far ? 1 : 5), 0, T, {bevel: far ? 0 : .0012})); g.box([T, -y1 + .0008, -z1 + .0008], [D - .012, y1 - .0008, z1 - .0008], {bevel: far ? 0 : .0012, skip: '-x'});
    const at = (r, t) => [WIN[0] + r * Math.sin(t), WIN[1] + r * Math.cos(t)], m = far ? 2 : 10, cap = far ? 1 : 6, A = Array.from({length: m + 1}, (_, i) => -SPAN + 2 * SPAN * i / m), end = s => Array.from({length: cap - 1}, (_, i) => { const t = (i + 1) / cap * PI, c = at(RW, s * SPAN); return [c[0] + HW * (s * Math.cos(t) * Math.sin(s * SPAN) + s * Math.sin(t) * Math.cos(SPAN)), c[1] + HW * (s * Math.cos(t) * Math.cos(SPAN) - Math.sin(t) * Math.sin(SPAN))]; });
    const hole = [...A.map(a => at(RW + HW, a)), ...end(1), ...A.toReversed().map(a => at(RW - HW, a)), ...end(-1)];
    g.mat(PLATE); ahead(g, [[-y1, -z1], [y1, -z1], [y1, z1], [-y1, z1]], D - .0022, D, {holes: [hole]});
    g.mat(IRON); for (const e of [-1, 1]) { g.box([D - .012, e > 0 ? y1 - .004 : -y1 + .0008, -z1 + .0008], [D - .0022, e > 0 ? y1 - .0008 : -y1 + .004, z1 - .0008], {step: 1}); g.box([D - .012, -y1 + .004, e > 0 ? z1 - .004 : -z1 + .0008], [D - .0022, y1 - .004, e > 0 ? z1 - .0008 : -z1 + .004], {step: 1}); }
    if (!far) {
      const screw = (x, y, z, r, a) => { g.mat(BRASS); lathe(g, [x, y, z], OUT, [[r, -.0005], [r, .0006], [r * .8, r * .32], [r * .4, r * .46], [0, r * .5]], 18); g.mat(INK); g.at(place(0, y, z), () => tick(g, a, -r * .72, r * .72, r * .2, x + r * .47)); };
      for (const [y, z, a] of [[-.314, .469, 20], [.306, .469, 10], [-.314, -.487 + .02, 15], [.314, -.467, 5]]) screw(D, y * H, z * H, .0042, a); for (const e of [-1, 1]) for (const s of [-1, 1]) screw(T, e * (y1 + f * .32), s * (z1 + f * .32), .0054, 20 * e + 5 * s);
      const ink = (t, y, z, h, wide) => word(g, t, h * H, D + .0003, (a, b) => [y * H + a * wide, z * H + b], {weight: .16}); g.mat(INK);
      ink('DIRECTION', -.170, .184, .033, .97); ink('INDICATOR', .172, .184, .033, .97); ink('SUBMARINE SIGNAL CO', .001, -.352, .029, .82); ink('FRIARS HOUSE NEW BROAD ST LONDON EC', .001, -.410, .016, .86); ink('TYPE J', -.009, -.168, .016, .9);
      g.at(place(0, KNOB[1], KNOB[2]), () => { round(g, 'A SET', -38, .117 * H, .024 * H, D + .0003, {weight: .16, low: false}); round(g, 'B SET', 45, .117 * H, .024 * H, D + .0003, {weight: .16, low: false}); });
    }
    g.mat(BRASS); lathe(g, LEVER, OUT, [[.062 * H, 0], [.062 * H, .006 * H], [.055 * H, .012 * H], [.034 * H, .012 * H]], n(28)); lathe(g, KNOB, OUT, [[.054 * H, 0], [.054 * H, .006 * H], [.047 * H, .012 * H], [.034 * H, .012 * H]], n(28));
    // The two telephones, each between the two prongs of a fork, and their cords: from the top of
    // the telephone over and down in a long loop, and up into the foot of the box.
    for (const e of [-1, 1]) {
      const y = e * .475 * H, x = D / 2, z = v => v * H; g.mat('store/ebonised');
      if (far) g.at(place(x, y, 0), () => g.turn([[0, z(-.340)], [.137 * H, z(-.340)], [.184 * H, z(-.302)], [.184 * H, z(-.260)], [.115 * H, z(-.150)], [.078 * H, z(.150)], [.100 * H, z(.262)], [0, z(.299)]], 9)); else g.at(place(x, y, 0), () => g.turn([[0, z(-.340)], [.135 * H, z(-.340)], [.140 * H, z(-.332)], [.142 * H, z(-.312)], [.180 * H, z(-.308)], [.184 * H, z(-.302)], [.184 * H, z(-.264)], [.180 * H, z(-.256)], [.158 * H, z(-.252)], [.140 * H, z(-.215)], [.115 * H, z(-.150)], [.094 * H, z(-.060)], [.082 * H, z(.040)], [.077 * H, z(.150)], [.078 * H, z(.205)], [.092 * H, z(.235)], [.100 * H, z(.255)], [.100 * H, z(.270)], [.088 * H, z(.286)], [.055 * H, z(.296)], [0, z(.299)]], n(36)));
      for (const s of [-1, 1]) { const o = x + s * .118 * H, ya = e * (y1 - .001), yb = e * .517 * H; g.mat(BRASS); g.box([o - .012 * H, Math.min(ya, yb), z(.193)], [o + .012 * H, Math.max(ya, yb), z(.223)], {bevel: far ? 0 : .0008}); lathe(g, [o + s * .012 * H, yb, z(.235)], [0, e, 0], far ? [[.047 * H, 0], [.047 * H, .016 * H], [0, .026 * H]] : [[0, 0], [.044 * H, 0], [.048 * H, .006 * H], [.046 * H, .016 * H], [.030 * H, .024 * H], [0, .026 * H]], n(24)); }
      const yc = e * .20 * H, low = z(-1.36), r = .0150 * H, b = x - .02 * H, pts = [[x, y, z(.290)], [x - .01 * H, y + e * .03 * H, z(.345)], [x - .06 * H, y + e * .10 * H, z(.350)], [x - .10 * H, y + e * .185 * H, z(.24)], [b - .05 * H, y + e * .205 * H, z(-.10)], [b, y + e * .19 * H, z(-.60)], [b, y + e * .20 * H, z(-1.02)], [b, y + e * .13 * H, z(-1.27)], [b, (y + yc) / 2 + e * .02 * H, low], [b, yc - e * .04 * H, z(-1.25)], [b, yc - e * .07 * H, z(-1.05)], [b, yc - e * .03 * H, z(-.78)], [x, yc, z(-.60)], [x, yc, z(-.50)]];
      g.mat('store/rubber-black'); g.tube(curve(pts, far ? 1 : 5), r, far ? 4 : 10); g.mat(BRASS); lathe(g, [x, yc, -z1], [0, 0, -1], far ? [[.045 * H, 0], [.045 * H, .024 * H], [.02 * H, .036 * H]] : [[.052 * H, -.001], [.052 * H, .010 * H], [.040 * H, .014 * H], [.040 * H, .024 * H], [.028 * H, .034 * H], [r * 1.1, .036 * H]], n(20));
    }
    p.move('lever', () => {
      g.mat(BRASS); rod(g, LEVER, OUT, .034 * H, -.004, .150 * H, n(26), .0008); const o = [D + .108 * H, LEVER[1], LEVER[2]], d = [0, Math.sin(REST * PI / 180), -Math.cos(REST * PI / 180)];
      if (!far) lathe(g, [D + .108 * H, LEVER[1], LEVER[2]], OUT, [[.0342 * H, -.020 * H], [.037 * H, -.018 * H], [.037 * H, .018 * H], [.0342 * H, .020 * H]], 26);
      lathe(g, o, d, far ? [[.018 * H, .02 * H], [.032 * H, .18 * H], [0, .229 * H]] : [[.018 * H, .028 * H],[.018 * H, .052 * H], [.026 * H, .056 * H], [.026 * H, .066 * H], [.018 * H, .072 * H], [.021 * H, .100 * H], [.030 * H, .150 * H], [.033 * H, .185 * H], [.028 * H, .213 * H], [.014 * H, .226 * H], [0, .229 * H]], n(18)); });
    p.move('disc', () => { const x = D - .0044, S = Array.from({length: far ? 5 : 29}, (_, i, L = far ? 4 : 28) => (-32 + 134 * i / L) * PI / 180); g.mat('store/enamelled-iron'); g.loft([RW - HW - .003, RW + HW + .003].map(r => S.map(a => [x, WIN[0] - r * Math.sin(a), WIN[1] + r * Math.cos(a)])), {both: true});
      if (!far) { g.mat(PLATE); lathe(g, [x - .0016, ...WIN], OUT, [[RW - HW - .0025, 0], [RW - HW - .0025, .0012], [0, .0012]], 24); }
      g.mat(INK); for (const [t, a, h, w] of [['PORT', 0, .050, .86], ['STARBD', -72 * PI / 180, .042, .70]]) if (!far) word(g, t, h * H, x + .0004, (u, v) => { const r = RW - h * H / 2 + v, k = a + u * w / RW; return [WIN[0] + r * Math.sin(k), WIN[1] + r * Math.cos(k)]; }, {weight: .2}); else if (!a) g.box([x + .0003, -.055 * H, WIN[1] + RW - .018 * H], [x + .0005, .055 * H, WIN[1] + RW + .018 * H], {step: 1}); });
    p.move('knob', () => { g.mat(BRASS); rod(g, KNOB, OUT, .034 * H, -.004, .135 * H, n(26), .0008); lathe(g, KNOB, OUT, far ? [[.034 * H, .12 * H], [.071 * H, .12 * H], [.071 * H, .19 * H], [0, .195 * H]] : [[.034 * H, .118 * H], [.066 * H, .120 * H], [.070 * H, .126 * H], [.070 * H, .146 * H], [.066 * H, .150 * H], [.066 * H, .154 * H], [.072 * H, .158 * H], [.072 * H, .184 * H], [.066 * H, .194 * H], [.058 * H, .196 * H], [.056 * H, .194 * H], [0, .195 * H]], n(40)); if (!far) { g.mat(INK); const a = -38 * PI / 180, x = D + .062 * H, r = .0345 * H; g.box([x - .05 * H, KNOB[1] + r * Math.sin(a) - .001, KNOB[2] + r * Math.cos(a) - .001], [x + .05 * H, KNOB[1] + r * Math.sin(a) + .001, KNOB[2] + r * Math.cos(a) + .0004], {step: 1}); } });
  },
};
