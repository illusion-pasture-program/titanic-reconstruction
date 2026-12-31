// What all steam pumps of the engine rooms have in common: how a direct-acting pump moves,
// how fast, and when that night. Owner's note 101: "why are the steam pump stationary?"
//
// A direct-acting pump has no crank. Steam shoves the piston over at an even speed; it stops at
// the end of its stroke until its valve is thrown, and goes back. In a duplex pump each side
// throws the valve of the other, so B follows A by a quarter of the double stroke and there is
// always one of the two that moves: the usual working of Worthington's and Weir's duplex pumps.
//
// Strokes known, of the makers and the time: The Shipbuilder 1911 gives the Weir feed pumps of
// Mauretania 30 in, her Weir duplex fire and sanitary pumps 10 in. How many double strokes a
// minute is in none of the sources: INFERRED from the usual speed of such pistons, 40 to 60
// feet (12 to 18 m) a minute.
import {LIGHTS_OUT, mains} from './engine-log.mjs';

// Where a piston stands, in metres from the middle of its stroke, for every 10 degrees of the
// double stroke. `h`: half the stroke; `late`: by how many degrees it follows.
export function strokes(h, late = 0, {go = 150, ease = .12} = {}) {
  const s = u => { const v = 1 / (1 - ease); return u < ease ? v * u * u / (2 * ease) : u > 1 - ease ? 1 - v * (1 - u) ** 2 / (2 * ease) : v * (u - ease / 2); };
  const at = a => { a = ((a - late) % 360 + 360) % 360; return a < go ? -h + 2 * h * s(a / go) : a < 180 ? h : a < 180 + go ? h - 2 * h * s((a - 180) / go) : -h; };
  return Array.from({length: 37}, (_, i) => [i * 10, +at(i * 10 % 360).toFixed(5)]);
}
// A pin that slides straight, in the slot of an arm that turns: degrees of the arm for metres of
// the pin, and metres for degrees. `arm`: from the pivot to the line of the pin.
export const swung = (arm, h, n = 16) => Array.from({length: n + 1}, (_, i) => { const d = -h + 2 * h * i / n; return [+d.toFixed(5), +(Math.atan(d / arm) * 180 / Math.PI).toFixed(4)]; });
export const slid = (arm, a, sign = 1, n = 16) => Array.from({length: n + 1}, (_, i) => { const d = -a + 2 * a * i / n; return [+d.toFixed(4), +(sign * arm * Math.tan(d * Math.PI / 180)).toFixed(5)]; });

// When each works. `sea`: day and night, until the steam goes with the lights. `feed`: slower
// once the engines have stopped and the boilers make little steam for them. `flood`: it stands
// by at sea and is started for the water in the ship. `idle`: it stands by and is not wanted.
// The engineers had the pumps at work soon after she struck (British report, evidence of Barrett
// and Scott); at which minute each began is INFERRED.
export const STARTS = 540;
export const duty = (what, rate) => ({
  sea: {runs: rate, log: mains(rate)},
  feed: {runs: rate, log: [[0, rate], [100, rate], [300, rate * .3], [LIGHTS_OUT, rate * .3], [LIGHTS_OUT + 25, 0], [LIGHTS_OUT + 26, 0]]},
  flood: {runs: rate, day: 0, log: [[0, 0], [STARTS, 0], [STARTS + 60, rate], [LIGHTS_OUT, rate], [LIGHTS_OUT + 25, 0], [LIGHTS_OUT + 26, 0]]},
  idle: {runs: rate, day: 0, log: [[0, 0], [1, 0]]},
})[what] ?? (() => { throw Error(`no duty of a pump called ${what}`); })();
