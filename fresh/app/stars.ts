// The stars over the ship on the night she sank, and where the sun stands at
// each hour of the page. The page draws them in the film's light only; the
// photographs keep the sun of the light baker.
import sky from './stars.json' with {type: 'json'};

type V3 = [number, number, number];
const D = Math.PI / 180;
export const LATITUDE = 41.77, WEST = 50.23, HEADING = 266; // where she lay, and her course by true north: S 86 W
export const BRIGHTEST = 1.15;
const CELLS = 80, SPAN = 2.55; // the sky from the pole down to 48 south, laid flat, in cells

// For the shader: how many cells and how wide, then where each cell begins,
// then six numbers a star: direction, brightness, warmth, a spare.
export function starTable(): Float32Array<ArrayBuffer> {
  const s = sky.stars, cells: number[][] = Array.from({length: CELLS * CELLS}, () => []);
  for (let i = 0; i < s.length; i += 4) {
    const a = s[i] / 100 * D, d = s[i + 1] / 100 * D, e: V3 = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
    const c = [0, 1].map(k => Math.floor((e[k] / (1 + e[2]) / SPAN * .5 + .5) * CELLS)); if (c.some(v => v < 0 || v >= CELLS)) continue;
    // Film and eye both draw bright and faint nearer together than they are. Much over 1 a star would
    // burn out to a disc: that holds Jupiter to a point a little larger than Arcturus (1.03), the
    // brightest star of that night. Only Venus and Sirius are held besides, and both had set.
    cells[c[1] * CELLS + c[0]].push(...e, Math.min(BRIGHTEST, 10 ** (-.29 * s[i + 2] / 100)), s[i + 3] / 10, 0);
  }
  const head = 2 + cells.length + 1, out = new Float32Array(head + cells.reduce((n, c) => n + c.length, 0)); out[0] = CELLS; out[1] = SPAN;
  let at = head; cells.forEach((c, i) => { out[2 + i] = at; out.set(c, at); at += c.length; }); out[head - 1] = at;
  return out;
}
// Bow, port and up of the ship among the stars, `s` seconds after 11.40. `turned`: degrees
// she has swung to port of her course to clear the berg (ship/berg-way.mjs).
export function skyTurn(s = 0, turned = 0): [V3, V3, V3] {
  const jd = Date.UTC(1912, 3, 15, 2, 38) / 864e5 + 2440587.5 + s / 86400, t = (280.46061837 + 360.98564736629 * (jd - 2451545) - WEST) * D, f = LATITUDE * D, h = (HEADING - turned) * D;
  const up: V3 = [Math.cos(f) * Math.cos(t), Math.cos(f) * Math.sin(t), Math.sin(f)], east: V3 = [-Math.sin(t), Math.cos(t), 0], north: V3 = [-Math.sin(f) * Math.cos(t), -Math.sin(f) * Math.sin(t), Math.cos(f)];
  return [north.map((n, i) => n * Math.cos(h) + east[i] * Math.sin(h)) as V3, north.map((n, i) => n * Math.sin(h) - east[i] * Math.cos(h)) as V3, up];
}

const step = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// Where the sun stands and how much of it is left. `day`: 1 by day, .12 at
// sunset, .004 at night. By day it keeps the side it was baked from, but lower,
// so that it rakes along decks and houses. On 14 April it set 17 degrees to
// starboard of the bow. By night there was no moon: what is left then is the
// soft light from high up that the film lends its night.
export function sunAt(day: number, baked: V3): {dir: V3; left: number} {
  const h = Math.log(Math.max(day, 1e-4)), noon = step(Math.log(.12), Math.log(.7), h), dark = h < Math.log(.03), side = Math.atan2(baked[1], baked[0]);
  const high = dark ? 52 * D : (5.5 + 18.5 * noon) * D, to = dark ? side : -17 * D + (side + 17 * D) * noon;
  return {dir: [Math.cos(high) * Math.cos(to), Math.cos(high) * Math.sin(to), Math.sin(high)], left: dark ? step(Math.log(.03), Math.log(.012), h) : step(Math.log(.03), Math.log(.1), h)};
}
