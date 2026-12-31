// Letters and dials for the instruments of the engine rooms: engine-telegraph,
// engine-gauge, engine-clock, engine-counter, engine-levers.
//
// The strokes are those of rooms/machinery-fittings.mjs, with the letters it does
// not have. x stands out of the face, y to the right of the reader, z up.
import {place} from '../core.mjs';
import {FONT as BASE, bands} from '../rooms/machinery-fittings.mjs';

const PI = Math.PI, TAU = 2 * PI;
const arc = (x, y, a, b, r0, r1, n = 8) => Array.from({length: n + 1}, (_, i) => { const t = (r0 + (r1 - r0) * i / n) * PI; return [x + a * Math.cos(t), y + b * Math.sin(t)]; });
export const FONT = {...BASE,
  D: [[[0, 0], [0, 1], [.26, 1], ...arc(.26, .5, .36, .5, .5, -.5, 8), [0, 0]]],
  K: [[[0, 0], [0, 1]], [[.6, 1], [.02, .42]], [[.2, .6], [.62, 0]]],
  J: [[[.4, 1], [.4, .26], ...arc(.2, .26, .2, .26, 0, -1, 7)]],
  X: [[[0, 1], [.62, 0]], [[.62, 1], [0, 0]]], Q: [arc(.38, .5, .38, .5, 0, 2, 14), [[.45, .28], [.75, -.04]]], Z: [[[0, 1], [.6, 1], [0, 0], [.6, 0]]],
  '&': [[[.68, 0], [.16, .66], ...arc(.29, .8, .16, .2, 1.1, -.4, 7), [.06, .36], ...arc(.26, .25, .24, .25, .9, 1.9, 7), [.62, .42]]],
  '.': [[[.0, .02], [.0, .16]]], '-': [[[0, .5], [.4, .5]]],
  // The signs of a typewriter (purser-typewriter).
  ',': [[[.08, .14], [0, -.14]]], ';': [[[.08, .14], [0, -.14]], [[.08, .5], [.08, .66]]], ':': [[[0, .02], [0, .16]], [[0, .5], [0, .66]]], '”': [[[0, 1], [0, .7]], [[.22, 1], [.22, .7]]], '_': [[[0, 0], [.6, 0]]], '(': [arc(.42, .5, .42, .62, .72, 1.28, 6)], ')': [arc(-.12, .5, .42, .62, .28, -.28, 6)],
  '?': [[...arc(.27, .72, .27, .28, .95, -.42, 8), [.27, .42], [.27, .28]], [[.27, .02], [.27, .14]]], '%': [[[.62, 1], [.06, 0]], [arc(.14, .78, .14, .2, 0, 2, 8)][0], [arc(.56, .22, .14, .2, 0, 2, 8)][0]], '£': [[...arc(.36, .74, .22, .26, .05, 1, 7), [.2, .1], [.02, 0], [.62, 0]], [[.04, .48], [.46, .48]]],
  '@': [arc(.4, .48, .4, .5, -.25, -1.9, 14), arc(.4, .48, .17, .22, 0, 2, 8), [[.57, .7], [.57, .3], [.78, .34]]], '½': [[[.1, 1], [.1, .56]], [[.72, 1], [0, 0]], [[.5, .36], [.62, .44], [.74, .34], [.5, 0], [.78, 0]]], '¼': [[[.1, 1], [.1, .56]], [[.72, 1], [0, 0]], [[.7, 0], [.7, .44], [.46, .14], [.8, .14]]], '¾': [[[0, 1], [.24, 1], [.12, .82], [.24, .68], [.1, .56], [0, .6]], [[.76, 1], [.06, 0]], [[.76, 0], [.76, .44], [.52, .14], [.86, .14]]],
};
const wideOf = c => { const l = FONT[c]; return l ? Math.max(...l.flat().map(p => p[0])) : .4; };
export const measure = (t, gap = .3) => [...t].reduce((s, c) => s + wideOf(c) + gap, -gap);

// `at(u, v)`: from metres along the line and over its foot to [y, z].
export function word(g, text, h, x, at, {weight = .15, gap = .3} = {}) {
  let u = -measure(text, gap) / 2; const cuts = h > .03 ? 2 : 1;
  for (const c of text) {
    if (c !== ' ' && !FONT[c]) throw Error(`no letter ${c}`);
    for (const line of FONT[c] ?? []) for (const band of bands(line, cuts, weight, 0, .45)) {
      const v = band.map(side => side.map(([s, t]) => { const [y, z] = at((u + s) * h, t * h); return g.vertex([x, y, z], [1, 0, 0], [y, z]); }));
      for (let i = 1; i < v.length; i++) { g.tri(v[i - 1][0], v[i][0], v[i][1]); g.tri(v[i - 1][0], v[i][1], v[i - 1][1]); }
    }
    u += wideOf(c) + gap;
  }
}
// Level writing with its middle at y, its foot at z.
export const line = (g, text, y, z, h, x, more) => word(g, text, h, x, (u, v) => [y + u, z + v], more);
// Round a middle: `a` clockwise from the top, in degrees, foot of the letters at
// `r`. In the lower half it turns over, so that nobody has to stand on his head.
export function round(g, text, a, r, h, x, {low = Math.abs(a) > 100, ...more} = {}) {
  const t = a * PI / 180; word(g, text, h, x, (u, v) => { const q = low ? r + h - v : r + v, k = t + (low ? -1 : 1) * u / (r + h / 2); return [q * Math.sin(k), q * Math.cos(k)]; }, more);
}
// A round face with open rings, or it bakes dark behind its rim (#1616).
export function face(g, R, x, {from = 0, n = 40, rings = 5} = {}) { g.at(facing([x, 0, 0]), () => g.turn(Array.from({length: rings + 1}, (_, i) => [from + (R - from) * (rings - i) / rings, i * 1e-6]), n)); }
// Local z out of the face, so that turned work lies on it.
export const facing = ([x, y, z]) => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false});
// A stroke of the scale from r0 to r1 at `a` degrees clockwise from the top.
export function tick(g, a, r0, r1, wide, x) {
  const t = a * PI / 180, d = [Math.sin(t), Math.cos(t)], e = [d[1] * wide / 2, -d[0] * wide / 2], v = [[r0, -1], [r0, 1], [r1, 1], [r1, -1]].map(([r, s]) => g.vertex([x, d[0] * r + e[0] * s, d[1] * r + e[1] * s], [1, 0, 0], [r, s * wide]));
  g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]);
}
// A flat hand standing straight up: `line` is its right-hand edge as [half breadth, height].
export function hand(g, edge, x, thick = .0015) {
  const ring = [...edge.map(([w, z]) => [w, z]), ...edge.toReversed().filter(([w]) => w > 0).map(([w, z]) => [-w, z])];
  g.fill(ring, ([y, z]) => [x + thick, y, z], {step: 9}); g.fill(ring, ([y, z]) => [x, y, z], {step: 9, flip: true});
  g.loft([x, x + thick].map(k => [...ring, ring[0]].map(([y, z]) => [k, y, z])), {both: true});
}
// A plate with a name cut in it, held by two screws. Middle at y, z.
export function plate(g, text, y, z, h, x, {metal = 'store/brass-satin', ink = 'store/ink-black', wide = measure(text) * h + h * 2.6, lines = [text]} = {}) {
  const tall = h * (1.1 + 1.5 * lines.length); g.mat(metal); g.box([x, y - wide / 2, z - tall / 2], [x + .002, y + wide / 2, z + tall / 2], {skip: '-x', step: .2});
  for (const s of [-1, 1]) g.at(facing([x + .002, y + s * (wide / 2 - h * .55), z]), () => g.turn([[h * .26, 0], [h * .2, .001], [0, .0012]], 8));
  g.mat(ink); lines.forEach((t, i) => line(g, t, y, z + tall / 2 - h * (1.8 + 1.5 * i), h, x + .0026));
}
void place; void TAU;
