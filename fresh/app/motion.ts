// How she moves in the sea: heave, pitch, roll and a trace of yaw, calculated from the
// waves that are drawn and from nothing else. (Cut 4, note 6: "right now it is just on rails".)
//
// The ship stays where she is drawn and the SEA leans, as in the sinking: everything aboard
// keeps its place to the last bit, and what is given out here is where the level of the sea
// lies as seen from her (level, trim, list). A camera out on the water is moved the same way
// (`overSea`), so from there it is she who moves.
//
// All of it is a sum of waves with a fixed answer to each, a function of the clock alone:
// the same second gives the same place, forwards and backwards.
//
// KNOWN. 48,300 tons, GM 2.625 ft, KG 35.70 ft, KB 17.47 ft, draught 32 ft 3 in on 14 April
// (Hackett and Bedford 1996, in S. Halpern, "Stability & Trim"); her waterplane, from the lines
// of the model itself (WIDTH, tests/fresh-motion.test.js compares it). That by day there was a
// long swell which moved her so that one could see it: L. Beesley, "The Loss of the SS.
// Titanic", 1912, chapter II, watched from the boat deck two motions against the horizon, a
// long slow heave and a roll from side to side, both as regular as a clock. That there was none
// left on the evening of the 14th: Lightoller, Boxhall, Beesley.
//
// CALCULATED. The answer to each wave, linear strips: the wave's push summed over her
// waterplane, weakened with depth, with inertia and damping of heave and pitch after Jensen,
// Mansour and Olsen (Ocean Engineering 31, 2004), and one degree of freedom in roll.
//
// CHOSEN, for nobody wrote it down: the swell itself, two old ones that cross, as is usual on the
// North Atlantic. A small one from the north west, some 47 degrees on the starboard bow of her
// course S 86 W, which lifts bow and stern in turn; the greater one from the north, a little abaft
// her starboard beam, 10 to 12 1/2 seconds, which she meets every 12 to 14 and which rolls her. One
// from ahead alone hardly rolls her at all, and Beesley saw both motions. Together 1.15 m from
// trough to crest for the highest third, "low" in the scale of swell (under 2 m); the mean of
// that ocean in April is twice that. So low because everyone speaks of a smooth crossing.
import {ripples, EACH} from './wake-lines.ts';
import {way} from './way.ts';

export interface Pose { level: number; trim: number; list: number }       // of the sea, as the shaders have it: level + trim * (x - MID) + list * y
export interface Ride { heave: number; pitch: number; roll: number; yaw: number } // metres up; radians: bow up, port side up, bow to port
export const STILL: Ride = {heave: 0, pitch: 0, roll: 0, yaw: 0};
export const DRY: Pose = {level: 10.35, trim: 0, list: 0}, MID = 129.54;
const G = 9.81, RAD = Math.PI / 180;

// Width of the waterplane every 9 m from x = -4.
export const FIRST = -4, STEP = 9;
export const WIDTH = [0, 2.41, 8.08, 13.97, 18.91, 22.76, 25.25, 26.69, 27.52, 27.94, 28.01, 28.04, 28.04, 28.04, 28.04, 28.04, 28.04, 28.04, 28.04, 28.04, 27.9, 27.35, 26, 23.58, 20.31, 16.58, 12.61, 8.52, 4.5, .39];
const sum = (f: (x: number, b: number) => number) => WIDTH.reduce((s, b, i) => s + f(FIRST + i * STEP, b) * STEP, 0);
export const HULL = (() => {
  const area = sum((_, b) => b), float = sum((x, b) => x * b) / area, along = sum((x, b) => b * (x - float) ** 2), across = sum((_, b) => b ** 3), draught = 9.83, beam = 28.04;
  // Radius of gyration in roll .38 of the beam, and an eighth more for the water she carries with her: Lewis, Principles of Naval
  // Architecture III, has .35 to .40 for ships with their weight out in the sides and high up, as she had.
  const gm = 2.625 * .3048, gyr = .38 * beam * Math.sqrt(1.125);
  return {area, float, along, across, draught, beam, gm, kg: 35.7 * .3048, turns: 2 * Math.PI * gyr / Math.sqrt(G * gm) /* seconds, over and back */, heaves: 2 * Math.PI * Math.sqrt(2 * draught / G), damp: .08 /* of critical, bilge keels at full speed */, slope: .73 + .6 * (35.7 * .3048 - draught) / draught /* how much of the wave's slope takes hold of her: IMO weather criterion */};
})();

// A wave: how it runs (per metre along her and to port), its own turning in radians a second, half its height, a phase.
export interface Wave { kx: number; ky: number; w: number; a: number; at: number }
// Seconds, degrees on the starboard bow it comes from, metres.
export const SWELL: Wave[] = [[13, 44, .045], [12.2, 51, .065], [11.5, 47, .055], [12.6, 102, .15], [11.8, 107, .22], [11.2, 100, .22], [10.6, 109, .16], [10, 104, .11]].map(([T, from, a], i) => {
  const w = 2 * Math.PI / T, k = w * w / G, to = (180 - from) * RAD;
  return {kx: k * Math.cos(to), ky: k * Math.sin(to), w, a, at: (i * 2.399963 + 1) % (2 * Math.PI)};
});
// The shorter waves of the pattern (the three old ones of 74 to 111 m and those of the breeze), as wake-make.wgsl draws them.
const CHOP: Wave[] = (() => { const f = ripples(); return Array.from({length: EACH}, (_, i) => { const o = i * 8, kx = f[o] * f[o + 5], ky = f[o + 1] * f[o + 5]; return {kx, ky, w: f[o + 2], a: f[o + 3] / Math.hypot(kx, ky), at: f[o + 4]}; }); })();

// How much of the open sea by day there is. The page's daylight is the hour: 1 by day, .12 at sunset, .004 at night. As `calm` of
// moods.ts, but without its walking from place to place: 0 by day, .35 at dusk, .96 by night.
export function rough(day: number): number {
  const h = Math.log(Math.max(day, 1e-4)), to = (a: number, b: number) => Math.max(0, Math.min(1, (h - Math.log(a)) / (Math.log(b) - Math.log(a))));
  return .04 + .61 * to(.012, .12) + .35 * to(.12, 1);
}

// Her answer to a wave one metre high from its middle, at so many metres a second: each as real and imaginary part, on the wave's
// phase at MID on the middle line. A wave is a * sin(phase), so an answer is a * |H| * sin(phase + arg H).
type C = [number, number]; const mul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], over = (a: C, b: C): C => { const n = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n]; };
export interface Answer { we: number; heave: C; pitch: C; roll: C; yaw: C }
export function answer(q: Wave, speed: number): Answer {
  const H = HULL, k = Math.hypot(q.kx, q.ky), we = q.w - q.kx * speed, e = Math.abs(we); // the water goes aft past her: x + run
  // Over her breadth the wave is averaged too, and it weakens with depth (Smith).
  const v = q.ky * H.beam / 2, wide = Math.abs(v) < 1e-4 ? 1 : Math.sin(v) / v, deep = Math.exp(-k * H.draught);
  let hr = 0, hi = 0, pr = 0, pi = 0, rr = 0, ri = 0, yr = 0, yi = 0;
  for (let i = 0; i < WIDTH.length; i++) { const x = FIRST + i * STEP, b = WIDTH[i], c = Math.cos(q.kx * (x - MID)), s = Math.sin(q.kx * (x - MID)), r = x - H.float; hr += b * c; hi += b * s; pr += b * r * c; pi += b * r * s; rr += b ** 3 * c; ri += b ** 3 * s; yr += b * r * c; yi += b * r * s; }
  const A = STEP / H.area, L = STEP / H.along, R = STEP / H.across;
  // Heave and pitch: inertia with as much water again, damping from the waves she makes herself.
  const nat = 2 * H.draught * e * e / G, far = 2 * Math.sin(Math.min(Math.PI / 2, e * e * H.beam / (2 * G))) * Math.exp(-e * e * H.draught / G), damp = e > 0 ? far * far * G / (H.beam * e * e) : 0, turn = Math.sign(we) || 1;
  const push: C = [(1 - k * H.draught) * deep * wide, -damp * deep * wide * turn], free: C = [1 - nat, -damp * turn];
  const own = over(push, free);
  // Roll: the slope of the water across her, i * ky, answered by an oscillator with a period of her own.
  const r = e * H.turns / (2 * Math.PI), rolls = over([0, q.ky * H.slope * Math.exp(-k * H.draught / 2) * wide], [1 - r * r, -2 * H.damp * r * turn]);
  // Yaw: the water under a crest goes to and fro as far as it goes up and down, and takes her ends with it. The man at the wheel
  // and her own keel hold her to her course: half of it is left (JUDGED).
  const to: C = [0, .5 * q.ky / k * Math.exp(-k * H.draught / 2) * (e > 1e-3 ? Math.min(4, (q.w / e) ** 2) : 0)];
  return {we, heave: mul(own, [hr * A, hi * A]), pitch: mul(own, [pr * L, pi * L]), roll: mul(rolls, [rr * R, ri * R]), yaw: mul(to, [yr * L, yi * L])};
}

const known = new Map<number, {swell: Answer[]; chop: Answer[]}>();
function answers(speed: number) {
  let a = known.get(speed); if (!a) { if (known.size > 40) known.clear(); known.set(speed, a = {swell: SWELL.map(q => answer(q, speed)), chop: CHOP.map(q => answer(q, speed))}); } return a;
}
const ease = (v: number) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
// How high the swell runs: 0 to 1. With no way on she lies in harbour or stands for a photograph. On the night the last breath
// of it is taken away in the ten minutes after the blow; from there her trim and list are the flood's alone.
export const swells = (night: number | null, ordered: number, day: number) => night === null ? ordered > 0 ? rough(day) * ease(ordered / 4) : 0 : .04 * (1 - ease(night / 600));
const cycle = (v: number) => v - Math.floor(v / (2 * Math.PI)) * 2 * Math.PI;
// Phase of a swell at MID on the middle line. At night the clock is that night's.
const phase = (q: Wave, T: number, run: number) => cycle(q.kx * run - q.w * T + q.kx * MID + q.at);

// `clock`: the renderer's; `night`: seconds after 23:40 or null; `ordered`: knots by day; `day`: the page's daylight; `heel`:
// degrees she leans to port in a turn (heelAt of ship/berg-way.mjs).
export function rideAt(clock: number, night: number | null, ordered: number, day: number, heel = 0): Ride {
  const s = swells(night, ordered, day); if (s <= 0 && !heel) return STILL;
  const T = night ?? clock, now = way(clock, night, ordered), by = answers(now.speed), o: Ride = {heave: 0, pitch: 0, roll: -heel * RAD, yaw: 0};
  const add = (a: number, p: number, H: Answer) => { const S = a * s * Math.sin(p), K = a * s * Math.cos(p); for (const k of ['heave', 'pitch', 'roll', 'yaw'] as const) o[k] += S * H[k][0] + K * H[k][1]; };
  if (s > 0) {
    SWELL.forEach((q, i) => add(q.a, phase(q, T, now.run), by.swell[i]));
    // By night their clock is not that night's, and there are none to speak of.
    if (night === null) CHOP.forEach((q, i) => add(q.a, phase(q, T, now.run), by.chop[i]));
  }
  return o;
}
// Where the sea lies then as seen from her, on top of what the flood has done.
export const seaFrom = (base: Pose, r: Ride): Pose => r === STILL ? base : ({level: base.level - r.heave + r.pitch * (HULL.float - MID), trim: base.trim - r.pitch, list: base.list - r.roll});

// The swell for the shader and for her plates: along, to port, phase at x = 0, half its height.
export function swellNow(clock: number, night: number | null, ordered: number, day: number, out = new Float32Array(SWELL.length * 4)): Float32Array {
  const s = swells(night, ordered, day), T = night ?? clock, run = way(clock, night, ordered).run;
  SWELL.forEach((q, i) => out.set([q.kx, q.ky, cycle(q.kx * run - q.w * T + q.at), q.a * s], i * 4)); return out;
}
export const swellAt = (f: Float32Array, x: number, y: number) => { let h = 0; for (let i = 0; i < f.length; i += 4) h += f[i + 3] * Math.sin(f[i] * x + f[i + 1] * y + f[i + 2]); return h; };

// --- cameras ------------------------------------------------------------------------
type V3 = [number, number, number];
export const upOf = (p: Pose): V3 => { const l = Math.hypot(p.trim, p.list, 1); return [-p.trim / l, -p.list / l, 1 / l]; };
// A direction named by someone upright, in her axes.
export function leaning(d: number[], pose: Pose, yaw = 0): V3 {
  const u = upOf(pose), l = Math.hypot(1, u[0] / u[2]), x = [1 / l, 0, -u[0] / u[2] / l], y = [u[1] * x[2] - u[2] * x[1], u[2] * x[0] - u[0] * x[2], u[0] * x[1] - u[1] * x[0]], c = Math.cos(yaw), s = Math.sin(yaw), a = d[0] * c + d[1] * s, b = d[1] * c - d[0] * s;
  return [0, 1, 2].map(i => x[i] * a + y[i] * b + u[i] * d[2]) as V3;
}
// The camera that stands out on the water, as seen from her while she moves. She turns about the middle of her waterplane.
export interface Stand { eye: number[]; target?: number[]; forward?: number[]; up?: number[] }
export function overSea<T extends Stand>(v: T, ride: Ride): T {
  const r = part(ride, apart(v.eye)); if (r === STILL) return v;
  const pose = {level: 0, trim: -r.pitch, list: -r.roll}, by = (d: number[]) => leaning(d, pose, r.yaw), at = (p: number[]) => { const q = by([p[0] - HULL.float, p[1], p[2] - DRY.level - r.heave]); return [HULL.float + q[0], q[1], DRY.level + q[2]]; };
  return {...v, eye: at(v.eye), up: by(v.up ?? [0, 0, 1]), ...(v.target && {target: at(v.target)}), ...(v.forward && {forward: by(v.forward)})} as T;
}
// How far a camera belongs to the sea and not to her: 0 on her decks and close beside them, 1 from 12 m off. In between it goes
// over softly, or flying out over the rail would jerk.
export const apart = (p: number[]) => ease((Math.hypot(Math.max(-4 - p[0], 0, p[0] - 266), Math.max(Math.abs(p[1]) - 15, 0), Math.max(p[2] - 62, 0)) - 1) / 11);
export const part = (r: Ride, k: number): Ride => k <= 0 || r === STILL ? STILL : {heave: r.heave * k, pitch: r.pitch * k, roll: r.roll * k, yaw: r.yaw * k};
