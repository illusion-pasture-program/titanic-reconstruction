// What every gauge and counter of the engines and boilers reads at any moment, from one source:
// the turns of the engines (engine-log.mjs) and the steam behind them. Owner's note 104:
// "is this counting the total number of revolutions? if so, this should be live. in general,
// all of these gauges need to be live."
//
// It is. A counter adds one at each turn of its engine, ahead or astern, and is never set back
// at sea; the engineers wrote the difference into the log at each watch.
//
// The page reads this file (app/gauges.ts), so it imports nothing that reads files.
//
// KNOWN: 215 lb in the boilers and 9 lb absolute between the engines and the turbine, 28 1/2 in
// of vacuum (The Shipbuilder 1911); the orders and the turns of that night (engine-log.mjs); that
// steam roared from the pipes after she stopped, so the boilers stood at the valves' pressure.
// INFERRED: the pressures between the cylinders, the way each goes with the turns, how fast the
// steam went as the fires were drawn, and the small unrest of every hand.
import {FULL, LIGHTS_OUT, MAIN} from './engine-log.mjs';

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), END = 9600;
const at = (T, t) => { if (t <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (t <= T[i][0]) return mix(T[i - 1][1], T[i][1], (t - T[i - 1][0]) / (T[i][0] - T[i - 1][0] || 1)); return T.at(-1)[1]; };
// Turns a minute of the main engines: by day FULL, in the night by the log.
export const rpm = night => night === null ? FULL : at(MAIN, night);

// Whole and broken turns since second 0 of the night. By day `clock` counts back from there.
const steps = MAIN.map((p, i, T) => i ? (p[0] - T[i - 1][0]) * (Math.abs(p[1]) + Math.abs(T[i - 1][1])) / 120 : 0);
function turnsBy(night) { let n = 0; for (let i = 1; i < MAIN.length; i++) { const [a, u] = MAIN[i - 1], [b, v] = MAIN[i]; if (night >= b) { n += steps[i]; continue; } if (night > a) { const w = mix(u, v, (night - a) / (b - a)); n += (night - a) * (Math.abs(u) + Math.abs(w)) / 120; } break; } return n; }
// What stood on the counters at 23:40. Queenstown was left at 13.30 on the 11th, 13.55 by
// Greenwich; 23.40 on the 14th by the ship is 2.38 of the 15th by Greenwich (ships-time.mjs), so
// she had run 84 h 43 min. At 73 turns, the mean of 70 to 75 (The British report), that makes
// 371,059. Reckoned, not recorded; that the counters were set to nought there is inferred.
export const SINCE = 84 * 60 + 43, MEAN = 73, STRUCK_AT = {starboard: SINCE * MEAN, port: SINCE * MEAN - 22};
// `ago`: seconds by which the moment lies before 23:40, for the views by day.
export const count = (of, {night = null, ago = 0, clock = 0} = {}) => STRUCK_AT[of] + (night === null ? -(ago - clock) * FULL / 60 : turnsBy(night));

// How far each drum of a counter has turned, in figures, 0 to 10, the last one first. The lever
// moves the last drum on during an eighth of its turn, and a spring holds it on its figure; a drum that goes from 9 to 0 takes the next along.
export function drums(n, k = 6) {
  const whole = Math.floor(n), part = n - whole, out = []; let x = whole + clamp((part - .5) * 8, 0, 1);
  for (let i = 0; i < k; i++) { out.push(((x % 10) + 10) % 10); const low = ((x % 10) + 10) % 10; x = Math.floor(x / 10 + 1e-9) + Math.max(0, low - 9); }
  return out;
}

// --- pressures ------------------------------------------------------------------------------
// Before any delay: `f` the turns as a part of full, `s` the steam in the boilers.
const STEAM = [[0, 210], [90, 210], [150, 214], [1500, 214], [3600, 175], [7200, 120], [LIGHTS_OUT, 80], [LIGHTS_OUT + 120, 20], [END, 5]];
const drive = [[0, 1], [LIGHTS_OUT, 1], [LIGHTS_OUT + 20, 0]];                // what the steam of the pumps drives
const f = t => t === null ? 1 : Math.abs(rpm(t)) / FULL, on = t => t === null ? 1 : at(drive, t), boiler = t => t === null ? 210 : at(STEAM, t);
// [the value aimed at, seconds it lags behind, how far the hand is never at rest, by what it is shaken]
const Q = {
  boiler: [boiler, 8, 1.3, 'slow'], main: [t => boiler(t) - 4 * f(t) ** 2, 6, 1.6, 'slow'],
  hp: [t => (boiler(t) - 8) * f(t) ** 1.2, 5, 3.0, 'turn'], ip: [t => 78 * f(t) ** 1.3, 9, 1.6, 'turn'], lp: [t => mix(-6, 10, f(t) ** 1.4), 12, .7, 'turn'], exhaust: [t => mix(2.4, 9, f(t) ** 1.6), 14, .25, 'turn'],
  turbine: [t => mix(2.2, 9, clamp((f(t) - .5) * 2, 0, 1)), 14, .22, 'turn'], vacuum: [t => mix(2, 28.5, on(t)), 60, .12, 'slow'],
  auxiliary: [t => Math.min(100, boiler(t)) * mix(.3, 1, on(t)), 10, 1.4, 'beat'], heater: [t => 5 * mix(.25, 1, f(t)) * on(t), 40, .22, 'slow'],
  feed: [t => (boiler(t) + mix(5, 15, f(t))) * on(t), 6, 4.5, 'beat'], ejector: [t => 150 * on(t), 6, 3.5, 'beat'],
  evaporator: [t => 15 * on(t), 30, .5, 'slow'], cold: [t => mix(500, 330, on(t)), 200, 6, 'cold'], warm: [t => mix(500, 900, on(t)), 200, 14, 'cold'],
  dynamo: [t => 100 * mix(.05, 1, on(t)), 8, 1.1, 'slow'], oil: [t => 15 * on(t), 5, .25, 'slow'],
};
export const QUANTITIES = Object.keys(Q);
const kept = new Map();
// The value aimed at, followed as a gauge follows: the steam between has to fill or to go.
function followed(name, t) {
  if (!kept.has(name)) { const [aim, lag] = Q[name], T = new Float32Array(END + 1); T[0] = aim(0); for (let i = 1; i <= END; i++) T[i] = T[i - 1] + (aim(i) - T[i - 1]) * (1 - Math.exp(-1 / lag)); kept.set(name, T); }
  const T = kept.get(name), c = clamp(t, 0, END), i = Math.min(END - 1, Math.floor(c)); return mix(T[i], T[i + 1], c - i);
}
const TAU = 2 * Math.PI, wave = (t, every, phase) => Math.sin(TAU * (t / every + phase));
// What a gauge of this quantity shows. `clock`: seconds the page has run, for the views by day;
// `phase`, 0 to 1: its own place in the unrest, so that no two hands shake alike.
export function reads(name, {night = null, clock = 0, phase = 0} = {}) {
  const q = Q[name]; if (!q) throw Error(`no quantity called ${name}: ${QUANTITIES.join(', ')}`);
  const [aim, , far, by] = q, t = night ?? clock, v = night === null ? aim(null) : followed(name, night), full = aim(null) || 1, live = Math.min(1, Math.abs(v / full)), n = night === null ? 1 : f(night);
  // Slow: the stokers' firing and the valves. Turn: two strokes of a piston in each turn. Beat: the strokes of a pump.
  const slow = .6 * wave(t, 11.3, phase) + .4 * wave(t, 4.7, phase * 3.1), turns = night === null ? clock * FULL / 60 : turnsBy(night);
  const shake = by === 'turn' ? (.55 * Math.sin(TAU * (2 * turns + phase)) + .45 * slow) * Math.sqrt(n) : by === 'beat' ? .6 * wave(t, 60 / 28, phase) + .4 * slow : by === 'cold' ? .5 * wave(t, 60 / 140, phase) + .5 * slow : slow;
  return v + far * shake * live * (name === 'lp' ? Math.sqrt(n) : 1);
}
