// What the four compasses showed that night. The ship's turning comes from the one record of it,
// ship/berg-way.mjs; how she lay from ship/bridge/level-log.mjs. Here only what stands between a
// true course and a card: variation, deviation, and the card's own slowness.
//
// Known, British inquiry. True course S 86 W (Boxhall q 15316, 15660; Lightoller q 13498). By the steering
//   compass N 71 W (Hichens q 937 to 941; Rowe q 17590). By the standard compass N 73 W: Lightoller
//   q 13501, "I believe". So N 71 W was never her true course.
// Worked out. Variation 24.9 W at the wreck in April 1912, from the published field of the earth (IGRF-13,
//   between 1910 and 1915; fresh/out/compasses/variation.py; the same sum gives 15.3 W for Greenwich,
//   where 15.4 was observed). What is left of the error is deviation: 1.9 E steering, 3.9 E standard.
// Inferred. That the compass on the open bridge had the deviation of the steering one, 3.8 m abaft it,
//   and that the docking compass, far from the wheelhouse, had none left: nobody said what they showed.
import {turnedAt} from '../berg-way.mjs';

export const TRUE = 266, VARIATION = -24.9; // S 86 W; west is minus
export const SHOWN = {wheelhouse: 289, bridge: 289, standard: 287, docking: 266 + 24.9};
export const deviation = where => TRUE - VARIATION - SHOWN[where]; // east is plus: true = shown + variation + deviation

// The card. Kelvin's was light and slow to swing: "the long free vibrational period" (Encyclopaedia Britannica,
// 1911, Compass, which gives its weight as 200 grains but not the seconds). 36 seconds, and that a swing
// loses half its breadth in two and a half periods to air and cap, are inferred. The air in the bowl goes round with
// the ship and takes the card along a little: so it lags, runs on a degree or so, and settles.
export const PERIOD = 36, DAMP = .044;
const W = 2 * Math.PI / PERIOD, STEP = .125;
export function lagging(turned, from, to) { // [[second, degrees the card has gone round in the ship, clockwise seen from above]]
  const out = []; let x = 0, v = 0; // how far the card itself is off its place in the world, to port
  for (let t = from, k = 0; t <= to + 1e-9; t = from + ++k * STEP) {
    if (k % 8 === 0) out.push([t, +(turned(t) - x).toFixed(3)]);
    const ship = (turned(t + STEP) - turned(t)) / STEP; v += (-W * W * x - 2 * DAMP * W * (v - ship)) * STEP; x += v * STEP;
  }
  return out;
}
export const CARD = (() => { const l = lagging(turnedAt, -40, 259); l.push([260, 0]); return l; })();
