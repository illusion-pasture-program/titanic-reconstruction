// Aneroid barometer of the chart room: 8 in, in a brass case on the wall.
//
// Sale of Olympic 1935, lot 27: "aneroid wall barometer in brass case", 8 in, chart room. Hichens took the
// barometer readings on his watch (British inquiry). Face after the common ship's aneroid: 28 to 31 in,
// with the old words of the weather; inferred, and so is the reading, 29.97. The brass hand is set by the
// knob to the last reading, so that one sees whether the glass rises or falls.
// Page: crew/props/bridge-instruments.md.
import {blade, glass, ring, roundCase} from '../bridge/clocks.mjs';
import {screw} from '../bridge/instruments.mjs';
import {BRASS, DIAL, INK, IRON, lathe} from '../bridge/shapes.mjs';
import {face, line, round, tick} from './_engine-letters.mjs';

const R = .084, X = .038, OUT = [1, 0, 0], RAD = Math.PI / 180, deg = v => (v - 29.5) * 100, READS = 29.97; // 100 degrees to the inch
export default {
  name: 'bridge-barometer', label: 'Aneroid barometer of the chart room', evidence: 'Sale of Olympic 1935, lot 27; R. Hichens, British inquiry', status: 'inferred', ship: 'Olympic', note: 'Kind, size and case from the sale list; face and reading inferred', mount: 'wall', up: 1.6, budget: 6000, wear: 1, material: BRASS,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 600}}, look: [X, 0, 0],
  moving: {set: {how: 'turn', at: [X, 0, 0], axis: [-1, 0, 0], from: deg(28.2), to: deg(30.8), rest: deg(READS) - 4}},
  draw(g, p) {
    const far = p.with.form === 'far'; g.step = .3; g.mat(BRASS); roundCase(g, far ? [[.1016, 0], [.1016, .008], [.092, .012], [.092, .048], [R, .048], [R, X]] : [[.1000, 0], [.1016, .0015], [.1016, .0065], [.1000, .0085], [.0940, .0095], [.0920, .0120], [.0920, .0400], [.0945, .0420], [.0945, .0475], [.0920, .0500], [.0870, .0505], [R + .0005, .0475], [R + .0005, X - .001]], far ? 14 : 52);
    g.mat(DIAL); face(g, R, X, {n: far ? 14 : 44, rings: far ? 1 : 4, from: .0}); const x = X + .0005, needle = a => a / 360;
    if (!far) {
      for (let i = 0; i < 3; i++) { const a = i * 120 * RAD; screw(g, .0085, .0968 * Math.sin(a), .0968 * Math.cos(a), .0036, 25 + 50 * i); } g.mat(INK);
      for (let i = 0; i <= 150; i++) { const v = 28 + i * .02, inch = i % 50 === 0, five = i % 25 === 0, one = i % 5 === 0; tick(g, deg(v), R * (inch ? .80 : five ? .83 : one ? .86 : .885), R * .94, inch ? .0012 : one ? .0007 : .0004, x); }
      for (const r of [.94, .97]) ring(g, R * r, .0005, x); for (let v = 28; v <= 31; v++) round(g, String(v), deg(v), R * .685, .0085, x, {weight: .17, low: false}); for (let k = 0; k < 3; k++) for (const [t, d] of [['5', .5]]) round(g, t, deg(28 + k + d), R * .74, .0050, x, {weight: .17, low: false});
      for (const [t, v] of [['STORMY', 28], ['MUCH RAIN', 28.5], ['RAIN', 29], ['CHANGE', 29.5], ['FAIR', 30], ['SET FAIR', 30.5], ['VERY DRY', 31]]) round(g, t, deg(v), R * .56, .0048, x, {weight: .16, low: false, gap: .28}); line(g, 'COMPENSATED', 0, .022, .0040, x, {weight: .15}); line(g, 'ANEROID', 0, -.030, .0060, x, {weight: .16, gap: .4}); line(g, 'BAROMETER', 0, -.039, .0046, x, {weight: .16, gap: .35});
    } else { g.mat(INK); for (let v = 28; v <= 31; v += .5) tick(g, deg(v), R * .74, R * .92, .002, x); }
    blade(g, needle(deg(READS)), [[.0030, -.024], [.0045, -.018], [.0012, -.010], [.0014, .030], [.0030, .036], [.0012, .043], [0, R * .86]], x + .0020, IRON); g.mat(IRON); lathe(g, [x, 0, 0], OUT, [[.0045, .001], [.0045, .0032], [0, .0034]], far ? 6 : 14);
    p.move('set', () => { // drawn upright: its rest turns it to the last reading
      blade(g, 0, [[.0014, -.020], [.0010, 0], [.0010, R * .70], [0, R * .84]], x + .0045, BRASS, .0006); g.mat(BRASS); lathe(g, [x, 0, 0], OUT, far ? [[.006, .003], [.006, .020], [0, .021]] : [[.0024, .0040], [.0055, .0045], [.0055, .0058], [.0020, .0060], [.0020, .0140], [.0072, .0145], [.0080, .0155], [.0080, .0205], [.0068, .0220], [0, .0224]], far ? 6 : 26); });
    glass(g, R + .001, .0475, .0022, far);
  },
};
