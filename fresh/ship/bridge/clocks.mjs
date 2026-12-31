// Dials, hands and the record of the ship's clocks, for the clocks and round instruments of the bridge.
// Magneta clocks: a master sends a current each half minute from its own magneto, so the dials go on
// without the ship's mains and stop with their master (The Shipbuilder 1911, Fig. 134; The Electrician,
// 4 August 1911, p. 660). Page: crew/props/bridge-instruments.md.
import {BRASS, DIAL, INK, IRON, PI, lathe} from './shapes.mjs';
import {face, facing, line, tick} from '../props/_engine-letters.mjs';

const OUT = [1, 0, 0], TAU = 2 * PI;
// The sea stands in the chart room at the height of the master clocks 9330 s after 23:40, so at
// 02:15:30: read from the baked night with out/bridge-instruments/drown.mjs. Then every dial stops.
export const STOPPED = 9330, STRUCK = 11 + 2 / 3; // the hands are drawn at 23:40, the hour of the blow
// What moves in a clock whose dial has its middle at `c`: the minute hand is driven, the hour hand
// follows 12 to 1 by the motion wheels behind the dial. Those are not seen and not drawn.
export const clockwork = (c, by = 'a current from the master clock each half minute') => ({
  driver: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 43200, log: [[0, 0], [STOPPED, +(STOPPED / 3600).toFixed(5)]], by},
  parts: {minute: {turn: [-1, 0, 0], at: c}, hour: {turn: [-1, 0, 0], at: c}},
  links: [{cam: ['minute', 'hour'], law: [[0, 0], [4320, 360]], name: 'motion wheels behind the dial, not drawn'}],
  ends: {hour: [0, 360, .001]}, touch: [['frame', 'minute', 'the arbor turns in the dial', {at: c, r: .02}], ['frame', 'hour', 'the sleeve turns in the dial', {at: c, r: .02}], ['hour', 'minute', 'the arbor runs in the sleeve', {at: c, r: .02}]],
});
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
// White dial of radius R at height x, with a railway ring of minutes and Roman figures that stand along the radius.
export function romanDial(g, R, x, {far = false, turned = true, h = R * .17} = {}) {
  g.mat(DIAL); face(g, R, x, {n: far ? 14 : 48, rings: far ? 1 : 4}); g.mat(INK); x += .0005;
  if (far) { for (let i = 0; i < 12; i++) tick(g, i * 30, R * .68, R * .88, R * .05, x); return; }
  for (let i = 0; i < 60; i++) tick(g, i * 6, R * (i % 5 ? .915 : .895), R * .955, R * (i % 5 ? .006 : .018), x); for (const r of [.955, .915]) ring(g, R * r, R * .005, x);
  ROMAN.forEach((t, i) => { const a = i / 12 * TAU, r = R * .775; if (!turned) line(g, t, r * Math.sin(a), r * Math.cos(a) - h / 2, h, x, {weight: .13, gap: .2}); else g.at({X: OUT, Y: [0, Math.cos(a), -Math.sin(a)], Z: [0, Math.sin(a), Math.cos(a)], o: [0, r * Math.sin(a), r * Math.cos(a)], flip: false}, () => line(g, t, 0, -h / 2, h, x, {weight: .14, gap: .2})); });
}
export const ring = (g, r, w, x, n = 48) => g.at(facing([x, 0, 0]), () => g.turn([[r + w / 2, 0], [r - w / 2, 1e-6]], n));
// A flat blade from the middle at the origin of the dial, `a` turns clockwise from the top: `edge` is its half outline, [half breadth, height].
export function blade(g, a, edge, x, mat = IRON, thick = .0008) {
  const c = Math.cos(a * TAU), s = Math.sin(a * TAU), pts = [...edge, ...edge.toReversed().filter(([w]) => w > 1e-9).map(([w, z]) => [-w, z])]; g.mat(mat);
  g.at({X: [0, c, -s], Y: [0, s, c], Z: OUT, o: [0, 0, 0], flip: false}, () => { g.fill(pts, ([u, v]) => [u, v, x + thick], {step: 9}); g.fill(pts, ([u, v]) => [u, v, x], {step: 9, flip: true}); g.loft([x, x + thick].map(h => [...pts, pts[0]].map(([u, v]) => [u, v, h])), {both: true}); });
}
const spade = (l, w) => [[w * .4, -l * .20], [w * .4, 0], [w * .4, l * .50], [w * .9, l * .56], [w * 1.7, l * .66], [w * 1.35, l * .75], [w * .45, l * .84], [0, l]];
// The two hands of a clock, drawn at `hour` o'clock on a dial of radius R at height x.
export function clockHands(g, p, R, x, hour = STRUCK, {far = false, bar = false} = {}) { // bar: a plain tapered minute hand, as on the clock of the wheelhouse
  p.move('hour', () => { if (!far) { g.mat(BRASS); lathe(g, [x, 0, 0], OUT, [[R * .040, -.002], [R * .040, .0016], [R * .062, .0016], [R * .062, .0026], [R * .03, .0026]], 14); } blade(g, hour / 12, spade(R * .56, R * .036), x + .0020); });
  p.move('minute', () => { blade(g, hour % 1, bar ? [[R * .026, -R * .02], [R * .026, 0], [R * .032, R * .30], [R * .026, R * .84], [0, R * .88]] : spade(R * .84, R * .024), x + .0040); g.mat(IRON); lathe(g, [x, 0, 0], OUT, far ? [[R * .05, .005], [0, .006]] : [[R * .025, .0028], [R * .050, .0046], [R * .048, .0060], [0, .0068]], far ? 6 : 14); });
}
// A round case on the wall: [[radius, out], ...] from the wall to the glass.
export const roundCase = (g, rows, n) => lathe(g, [0, 0, 0], OUT, rows, n);
export const glass = (g, R, x, rise = .003, far = false) => { g.mat('store/glass-clear'); lathe(g, [x, 0, 0], OUT, [[R, 0], [R * .6, rise * .64], [0, rise]], far ? 10 : 40); };
