// The plan readings, with the small functions that turn them into heights
// and widths at any station. Nothing here is a design decision.
import {readFileSync} from 'node:fs';

import {fit} from './side.mjs';
import {plan, plumb} from './plan.mjs';

export const readings = JSON.parse(readFileSync(new URL('../data/readings.json', import.meta.url), 'utf8'));
fit(readings, readings.B.walls);
readings.ports = plan.ports; // one list of side lights: this file held a second copy, which stayed behind
const lerpAt = (rows, x, k) => {
  if (x <= rows[0][0]) return rows[0][k];
  for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) {
    const a = rows[i - 1], b = rows[i], t = (x - a[0]) / Math.max(1e-9, b[0] - a[0]);
    return a[k] + (b[k] - a[k]) * t;
  }
  return rows.at(-1)[k];
};
// Deck surface on the centreline. Past the end of a deck it runs on level
// with its own slope, which is what a deckhouse top needs.
export const deckZ = (d, x) => lerpAt(readings.heights[d], x, 1);
export const deckHalf = (d, x) => {
  const s = readings.decks[d].find(s => x >= s.a - 1e-6 && x <= s.b + 1e-6);
  return s ? lerpAt(s.at, x, 1) : 0;
};
const {hull} = readings;
export const hullTop = x => lerpAt(hull.x.map((v, i) => [v, hull.top[i]]), x, 1);
const cols = hull.z.length;
export const hullHalf = (x, z) => plumb(x, z, table); // plumb over the paint line of the forecastle, as `half`
function table(x, z) {
  const u = Math.min(hull.x.length - 1.0001, Math.max(0, (x - hull.x[0]) / (hull.x[1] - hull.x[0])));
  const v = Math.min(cols - 1.0001, Math.max(0, (z - hull.z[0]) / (hull.z[1] - hull.z[0])));
  const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, h = hull.half;
  const g = (a, b) => h[a][b] ?? 0;
  return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t;
}
export const waterline = 10.35;

// The camera fitted to the Stuart departure photograph (5000 x 3677).
// Every tool and the page take it from here; type its numbers nowhere else.
// By architect, 23 December 2026 (board #1883), from marks that were not read in
// Stuart before: stem at her known length, lights of D, E and F from the plans,
// masts, funnels, the water at her recorded draught with the ship upright. The
// cameras before it were fitted to our own readings of the same picture and so
// confirmed our errors. Held out as checks: the knuckle of the counter falls within
// a pixel, the edges of A and the boat deck .15 under their decks, as printed.
// Known faults: amidships things come up to .35 m too far forward. Forward of
// x 225 the camera of #1882 lies closer to the forecastle lights.
export const stuart = {eye: [418.817, -135.21, 12.812], forward: [-.872133, .484591, .067495], up: [.042911, -.061662, .997174],
  focal: 10895.7, size: [5000, 3677], crop: [2300, 1600, 1200, 675]};
