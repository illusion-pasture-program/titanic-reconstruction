// Where the sea stands on her side, for the wet plates and the wash along them
// (`damp` in scene.wgsl). Per picture the card gets, metre by metre along her, how high
// the water stands over the still sea on both sides, and where the sea stood at a few
// earlier times of that night: what has come up out of it since is wet and still runs.
// All of it follows from the clock: the same second gives the same picture.
//
// CALCULATED: the height on the plating (wake-map.bin, `plough` in wake.wgsl). JUDGED by
// eye: how far the small waves run up (.2 to .6 m under way), and how fast steel dries.
import {between, bowLong, bowTop, EACH, ripples, shifts, TAKES, TILES} from './wake-lines.ts';
import {FULL_KNOTS, type Way} from './way.ts';
import type {Pose} from './flood';
import {swellAt} from './motion.ts';

export const FROM = -6, LONG = 272, STEM = 258.55;
// Seconds ago. In still air at the freezing point plates drain in some minutes.
export const AGO = [0, 20, 60, 150, 330, 700] as const;
export const SIZE = 8 + AGO.length * 4 + LONG * 2; // floats: `wash`, `kept`, `leans`, `beside` of Frame
const step = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// The waves along the plating for each speed of the map, from its finest sheet, whose
// numbers lie `from[k]` numbers into `map`: height in the lower 16 bits.
export interface Sheet { x: number; y: number; d: number; w: number; h: number }
export interface Sides { heights: Float32Array[]; half: Float32Array } // for each speed; half her width
export function alongSide(map: Uint32Array, from: number[], s: Sheet, perMetre: number, outline: ArrayLike<number>): Sides {
  const row = outline.length / 69, half = Float32Array.from({length: LONG}, (_, n) => { const v = FROM + n + 10, i = Math.floor(v); return i < 0 || i > row - 2 ? 0 : outline[21 * row + i] + (outline[21 * row + i + 1] - outline[21 * row + i]) * (v - i); }); // 10.5 m up
  return {half, heights: from.map(at => Float32Array.from({length: LONG}, (_, n) => {
    const u = (FROM + n - s.x) / s.d, v = (half[n] - s.y) / s.d, i = Math.max(0, Math.min(s.w - 2, Math.floor(u))), j = Math.max(0, Math.min(s.h - 2, Math.floor(v))), a = Math.max(0, Math.min(1, u - i)), b = Math.max(0, Math.min(1, v - j));
    const h = (p: number, q: number) => (map[at + q * s.w + p] << 16 >> 16) / perMetre;
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
  }))};
}
// As `real` and `plough` of wake.wgsl have it on the plating itself.
export function standing(x: number, h: number, knots: number, on: number): number {
  h *= (1 - (.4 + .1 * step(226, 240, x)) * step(4, 24, x) * step(0, .5, -h)) * Math.exp(-Math.max(x - 258.4, 0) / 2.5);
  const come = STEM - x; if (come < -2 || come > 30 || on <= 0) return h;
  const base = h * .45, top = bowTop(Math.max(0, come), knots) * on, made = base + Math.max(top - base, 0), k = step(TAKES[0], TAKES[1], come / bowLong(knots));
  return h + (made - h) * (1 - k) * Math.exp(-((Math.max(-come - .4, 0) / .45) ** 2));
}
// The longer waves of the open sea at a place, as `ripples` in wake-make.wgsl makes them: they pass along her side too.
const long = ripples().subarray(0, EACH * 8), high = Float32Array.from({length: EACH}, (_, i) => long[i * 8 + 3] / (Math.hypot(long[i * 8], long[i * 8 + 1]) * long[i * 8 + 5]));
export function chop(x: number, y: number, run: number, clock: number): number {
  const u = x / TILES[0] + run, v = y / TILES[0]; let h = 0;
  for (let i = 0; i < EACH; i++) { const o = i * 8; h += high[i] * Math.sin((long[o] * u + long[o + 1] * v) * 2 * Math.PI - long[o + 2] * clock + long[o + 4]); }
  return h;
}

// Fills the last SIZE numbers of the frame. `sides`: from `alongSide`, or null while the
// map is loading; `night`: seconds after 23:40, or null; `calm`: 1 for the sea of that night.
export function wash(f: Float32Array, at: number, now: Way, clock: number, night: number | null, calm: number, map: number[], sides: Sides | null, pose: (t: number) => Pose, swell: Float32Array | null = null) {
  const share = now.knots / FULL_KNOTS, o = Math.min(1, now.knots / 4), on = o * o * (3 - 2 * o), run = shifts(now.run)[0], breeze = on * (1 - calm);
  f.set([run, (night ?? clock) % 3600, share, .07 - .035 * calm + .30 * share], at);
  f.set([night === null ? 0 : AGO.length, calm, 0, 0], at + 4);
  AGO.forEach((ago, i) => { const p = night === null ? {level: 10.35, trim: 0, list: 0} : pose(Math.max(0, night - ago)); f.set([p.level, p.trim, p.list, ago], at + 8 + i * 4); });
  const to = at + 8 + AGO.length * 4; f.fill(0, to, to + LONG * 2); if (!sides || now.knots <= 0) return;
  const m = between(now.knots, map);
  for (let i = 0; i < LONG; i++) f[to + i] = f[to + LONG + i] = standing(FROM + i, (sides.heights[m.a][i] * (1 - m.k) + sides.heights[m.b][i] * m.k) * m.worth, now.knots, on);
  // Starboard first, then port. The shortest of these waves is 8 m: every other metre is enough.
  if (breeze > .05) for (const s of [0, 1]) for (let i = 0, last = 0; i < LONG; i += 2) {
    const h = chop(FROM + i, sides.half[i] * (s ? 1 : -1), run, clock) * breeze, b = to + s * LONG + i; f[b] += h; if (i) f[b - 1] += (h + last) / 2; if (i === LONG - 2) f[b + 1] += h; last = h;
  }
  // The swell passes along her too, and she does not follow all of it (motion.ts). It is long: every eighth metre is enough.
  if (swell) for (const s of [0, 1]) for (let i = 0, b = to + s * LONG; i < LONG; i += 8) { const h = (n: number) => swellAt(swell, FROM + n, sides.half[Math.min(n, LONG - 1)] * (s ? 1 : -1)), h0 = h(i), h1 = h(i + 8); for (let n = 0; n < 8; n++) f[b + i + n] += h0 + (h1 - h0) * n / 8; }
}
