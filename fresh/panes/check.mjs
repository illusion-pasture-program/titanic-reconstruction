// The method against forty real panes and against plates worked by hand.
//
//   node fresh/panes/check.mjs
//
// Beason 1980, tables III, VI, VII and XIV: window glass 7/32 in thick, twenty years in a building, blown out in about
// a minute; loads as for 60 s. 20 panes of 28.5 x 60.5 in failed at 79 lb/sq ft on average (spread 18.4), 20 of
// 28.5 x 28.5 in at 168 (37.5). His own formula gives 76.2 and 177.5 when each is foretold from the other's flaws.
import {CASES, breaks, flaws, pull, NU} from './glass.mjs';

const IN = .0254, PSF = 47.8803, US = .0254 ** 10 / 4.44822 ** 6, mean = (s, t, c) => { let m = 0; for (let i = 0; i < 200; i++) m += breaks((i + .5) / 200, s, t, c) / 200; return m / PSF; };
const long = {w: 28.5 * IN, h: 60.5 * IN}, square = {w: 28.5 * IN, h: 28.5 * IN}, t = 7 / 32 * IN, B = (k, m = 6) => ({m, k: k * US, by: 1});
export const TESTS = [
  ['long panes, from the flaws of the square ones', mean(long, t, B(4.97e-25)), 79, 76.2],
  ['long panes, from their own', mean(long, t, B(3.83e-25)), 79],
  ['square panes, from the flaws of the long ones', mean(square, t, B(3.83e-25)), 168, 177.5],
  ['square panes, from their own', mean(square, t, B(4.97e-25)), 168],
  ['long panes, E1300', mean(long, t, CASES.strong), 79], ['square panes, E1300', mean(square, t, CASES.strong), 168],
];
// ASTM E1300-04, the worked examples of annex A2 (read off its charts there, 3 s, 8 broken in 1000; 6 mm glass counts as
// 5.56) and of appendix X3 (60 s, thickness as measured). [what, ours, printed]
const nfl = (w, h) => breaks(.008, {w, h}, .00556, CASES.strong, 'polished', 3) / 1000;
export const PRINTED = [
  ['example 1: 1200 x 1500 x 6 mm, kPa', nfl(1.2, 1.5), 2.5], ['example 2: 50 x 60 x 1/4 in, kPa', nfl(50 * IN, 60 * IN), 2.4], ['example 3: 1000 x 1500 x 6 mm, kPa', nfl(1, 1.5), 2.7],
  ['example 10: 50 x 60 x .220 in under 45 lb/sq ft, share broken', 1 - Math.exp(-flaws(45 * PSF, {w: 50 * IN, h: 60 * IN}, .22 * IN, CASES.strong)), .017],
];
if (import.meta.filename === process.argv[1]) {
  for (const [n, got, want] of PRINTED) console.log(`E1300 ${n}: ${got.toPrecision(3)}, printed ${want}`);
  for (const [n, got, test, his] of TESTS) console.log(`${n}: ${got.toFixed(0)} lb/sq ft, tested ${test}${his ? `, Beason's own ${his}` : ''}  (${((got / test - 1) * 100).toFixed(0)} %)`);
  // Thin plates that hardly bend, Timoshenko's table for a plate on four edges, Poisson .3 turned into .22: largest pull beta q a2 / t2.
  for (const [r, mx, my] of [[1, .0479, .0479], [1.5, .0812, .0498], [2, .1017, .0464]]) { const k = (mx - .3 * my) / .91, l = (my - .3 * mx) / .91, want = 6 * (k + NU * l), got = pull(100, {w: .5, h: .5 * r}, .02) / (100 * (.5 / .02) ** 2); console.log(`plate 1 : ${r}, small load: ${got.toFixed(4)}, handbook ${want.toFixed(4)}`); }
  console.log(`disc: ${(pull(1000, {w: .3, h: .3, round: true}, .01) / 1000).toFixed(1)}, handbook ${(3 * (3 + NU) / 8 * 225).toFixed(1)}`);
}
