// What the wake counts with, apart from the graphics card so that a test can ask
// (tests/fresh-wake.test.js). way.ts alone says how fast she goes and how far she
// has gone. Everything that floats in the water, ripples, foam and stirred water,
// is drawn at x + run: it goes aft by just the metres run, all of it together. What
// she makes herself, bow wave, crests and edges of foam, stands still beside her.
import {way, KNOT, FULL_KNOTS, type Way} from './way.ts';

export const G = 9.81;
// Metres after which each pattern of the water repeats: three sheets of ripples,
// the lace of the foam near and wide, and its patches.
export const TILES = [223, 41.3, 7.7, 19, 112, 131] as const;
// Where each pattern stands, 0 to 1 of its tile. Kept here in full numbers: after
// an hour she has run 41 km, too far for the card to count centimetres.
export const shifts = (run: number) => TILES.map(t => { const v = run / t; return v - Math.floor(v); });
// From crest to crest of the waves that follow her, metres.
export const waveLength = (knots: number) => 2 * Math.PI * (knots * KNOT) ** 2 / G;

// The two speeds of the map she goes between, and how far she is from the first.
// Under the slowest the waves of that one shrink with the square of the speed.
export function between(knots: number, map: number[]): {a: number; b: number; k: number; worth: number} {
  if (knots >= map[0]) return {a: 0, b: 0, k: 0, worth: Math.min(1.2, (knots / map[0]) ** 2)};
  const last = map.length - 1; if (knots <= map[last]) return {a: last, b: last, k: 0, worth: (knots / map[last]) ** 2};
  const b = map.findIndex(v => v <= knots), k = (map[b - 1] - knots) / (map[b - 1] - map[b]); return {a: b - 1, b, k, worth: 1};
}

// How high the water stands on the plating at the bow, over the still sea. The sum of
// small waves begins at nothing on the stem and peaks 8 m aft; in truth the water is
// stopped there and driven up (by V^2/2g at the most: 2.6 m at 14 knots, 6.7 at 22 1/4)
// and thrown off to both sides as by a plough. MEASURED in Stuart's photograph of her
// at 13 to 14 knots, metres aft of the stem and height, sure to a metre or two along.
// Only the first number is JUDGED: the photograph has 1.6 just on the stem and a small
// spike before it; the owner wants the peak there, so the solid water stands 1.85 and
// `plough` in wake.wgsl sets the spike on it.
export const STUART = [[0, 1.85], [1.5, 1.8], [3.5, 1.7], [7, 1.5], [9, 1.4], [12, 1.2], [14, .85]] as const;
// INFERRED for other speeds, 2.8 m at 22 1/4 knots. Two checks: Noblesse's formula for
// fine bows gives 2.4 to 3.3 m there; and the photograph of the Mauretania "at full speed
// on the measured mile" (about 26 knots; found/sea-way/mauretania-mile.jpg), read with
// her length as the scale, shows a burst of 3 m at the stem, some 2.3 m from there to 12 m
// aft, then a thin band that falls evenly to nothing at 38 to 40 m.
export const bowHigh = (knots: number) => (knots / 14) ** .95, bowLong = (knots: number) => Math.max(.5, (knots / 14) ** .5);
// Farther aft the calculated waves take over: 0 at the stem, 1 from here on.
export const TAKES = [8, 20] as const;
export function bowTop(aft: number, knots: number): number {
  const s = aft / bowLong(knots), S = STUART, i = S.findIndex(p => p[0] > s), high = bowHigh(knots);
  if (s <= 0) return S[0][1] * high; if (i < 0) return Math.max(0, S.at(-1)![1] - (s - S.at(-1)![0]) * .06) * high;
  const t = (s - S[i - 1][0]) / (S[i][0] - S[i - 1][0]); return (S[i - 1][1] + (S[i][1] - S[i - 1][1]) * t) * high;
}
export const BOWSTEP = 1; // metres between the 32 heights the card gets, in the z of `ages`

// How old the water is that lies `s` metres aft of the place where she stirred it,
// and how fast she went then, as a share of 22 1/4 knots: at 32 distances, closer
// near her, up to FAR. While she keeps her speed that is s / speed; on the night she
// lost it, and the foam behind her is older than the distance says.
export const FAR = 6000, STEPS = 32, OLD = 900;
export function ages(now: Way, clock: number, night: number | null, ordered: number, out = new Float32Array(STEPS * 4)): Float32Array {
  for (let i = 0; i < STEPS; i++) {
    const s = (i / (STEPS - 1)) ** 2 * FAR; let age = now.speed > 1e-6 ? s / now.speed : OLD, k = now.knots;
    if (night !== null) {
      let a = 0, b = OLD; const run = (t: number) => way(clock - t, night - t, ordered);
      if (now.run - run(b).run <= s) a = b; else for (let n = 0; n < 24; n++) { const m = (a + b) / 2; if (now.run - run(m).run < s) a = m; else b = m; }
      age = a; k = run(a).knots;
    }
    out.set([Math.min(OLD, age), k / FULL_KNOTS, bowTop(i * BOWSTEP, now.knots), bowLong(now.knots)], i * 4);
  }
  return out;
}

// The near sea is a mesh of squares, 32 cells to a side, small where they would show.
// A square is split while it lies nearer than half its reach; the last stretch of its
// reach it goes over into the next size (`vsNear`), so there is no seam and no jump.
export const FIELD = {x: -960, y: -512, long: 1536, wide: 1024, root: 512, fine: .25, bow: [224, -16, 272, 16] /* here half as fine again */, cells: 32};
export interface Square { x: number; y: number; cell: number }
export function squares(eye: number[], sea: number, reach: number, inView: (x: number, y: number, size: number) => boolean): Square[] {
  const list: Square[] = [], up = eye[2] - sea, go = (x: number, y: number, size: number) => {
    if (!inView(x, y, size)) return;
    const cell = size / FIELD.cells, far = Math.hypot(Math.max(x - eye[0], 0, eye[0] - x - size), Math.max(y - eye[1], 0, eye[1] - y - size), up);
    const [x0, y0, x1, y1] = FIELD.bow, finest = x >= x0 && x + size <= x1 && y >= y0 && y + size <= y1 ? FIELD.fine / 2 : FIELD.fine;
    if (cell > finest && far < cell * reach / 2) { const h = size / 2; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) go(x + i * h, y + j * h, h); } else list.push({x, y, cell});
  };
  for (let x = FIELD.x; x < FIELD.x + FIELD.long; x += FIELD.root) for (let y = FIELD.y; y < FIELD.y + FIELD.wide; y += FIELD.root) go(x, y, FIELD.root);
  return list;
}

// The ripples of the open sea: waves of all lengths, each at the speed its length
// gives it, on tiles that repeat (TILES 0 to 2). A light breeze, about force 3, over
// a low old swell. How steep: Cox and Munk's .003 + .00512 for each metre a second
// of wind, spread evenly over the lengths. x, y: waves to the tile; then rad/s,
// slope, a phase and the sheet.
export const EACH = 56, BREEZE = 4.6;
export function ripples(): Float32Array {
  let seed = 1912; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const f = new Float32Array(EACH * 3 * 8), bands = [[8, 28], [1.5, 8], [.13, 1.5]], steep = (.003 + .00512 * BREEZE) / Math.log(28 / .13), wind = Math.PI - .5; // out of the west, over her port bow
  bands.forEach(([lo, hi], s) => { for (let i = 0; i < EACH; i++) {
    const L = TILES[s], old = s === 0 && i < 3; // the swell first
    const long = old ? [L / 2, L / 2.24, L / 3][i] : hi * (lo / hi) ** ((i + rnd()) / EACH), from = old ? wind + .7 : wind + (rnd() + rnd() + rnd() - 1.5) * (s === 0 ? .9 : 1.5);
    let nx = Math.round(L / long * Math.cos(from)), ny = Math.round(L / long * Math.sin(from)); if (!nx && !ny) nx = -1;
    const k = 2 * Math.PI / L * Math.hypot(nx, ny), slope = old ? .16 * k : Math.sqrt(2 * steep * Math.log(hi / lo) / EACH) * (s === 0 ? Math.exp(-Math.max(0, long - 20) / 9) : 1);
    f.set([nx, ny, Math.sqrt(G * k * (1 + 7.5e-6 * k * k)), slope, rnd() * 2 * Math.PI, 2 * Math.PI / L, 0, 0], (s * EACH + i) * 8);
  } });
  return f;
}
