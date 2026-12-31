// How far a door's leaf turns before it meets something. Used by the page (doors.ts), which lets
// it stop there, and by crew/door-swing.mjs, which goes round the ship and names what it met.
import type {Solid} from './solid';
import type {Vec3} from '../../src/engine/math';

export interface Hung { a: Vec3; b: Vec3; hinge: [number, number]; long: number }
export interface Met { angle: number; t: number; h: number; x: number; y: number } // radians; from the hinge; over the sill; where

export const OPEN = 1.62, SHORT = .06;             // .06 rad: the breadth of a finger between leaf and thing
// Shut, the last .06 of a leaf lies in its frame; once it has turned FREE it is out of that, and counts too. It was left
// out all the way round, and two leaves stopped "before" a bed with their edge 5 to 7 cm in it (owner's notes 84 and 98).
const FRAME = .06, FREE = .45, TIP = .004;
const HEIGHTS =[.12, .3, .5, .7, .9, 1.1, 1.3, 1.5, 1.7];

// The first thing in the way of the leaf turned to `side` (1 or -1), or null if it goes all the way.
// What lies within .20 of the hinge is the frame it hangs in, and so is, until it is FREE, the last .06 at its edge.
// Every surface in reach is cut at each height, and the least angle along the cuts is taken.
export function met(d: Hung, solid: Solid, side: number, most = OPEN): Met | null {
  const at = d.hinge[0] === d.a[0] && d.hinge[1] === d.a[1] ? d.b : d.a, ex = (at[0] - d.hinge[0]) / d.long, ey = (at[1] - d.hinge[1]) / d.long;
  const [X, Y] = d.hinge, z = d.a[2], R = d.long - TIP, T = solid.near([X - R, Y - R, z + .1], [X + R, Y + R, z + 1.75]); let best: Met | null = null;
  for (let i = 0; i < T.length; i += 9) {
    const lo = Math.min(T[i + 2], T[i + 5], T[i + 8]), hi = Math.max(T[i + 2], T[i + 5], T[i + 8]);
    for (const h of HEIGHTS) {
      const H = z + h; if (H < lo || H > hi) continue; const cut: number[] = [];
      for (let k = 0; k < 3; k++) { const a = i + k * 3, b = i + (k + 1) % 3 * 3, u = T[a + 2] - H, v = T[b + 2] - H; if (u * v < 0) { const t = u / (u - v); cut.push(T[a] + (T[b] - T[a]) * t - X, T[a + 1] + (T[b + 1] - T[a + 1]) * t - Y); } }
      if (cut.length < 4) continue; const [px, py, qx, qy] = cut, dx = qx - px, dy = qy - py, l = Math.hypot(dx, dy);
      // The stretch of the cut within the circle that the edge of the leaf goes round.
      let t0 = 0, t1 = 1; if (l > .02) { const b = (px * dx + py * dy) / (l * l), D = b * b - (px * px + py * py - R * R) / (l * l); if (D < 0) continue; t0 = Math.max(0, -b - Math.sqrt(D)); t1 = Math.min(1, -b + Math.sqrt(D)); if (t1 < t0) continue; }
      const n = Math.max(1, Math.ceil((t1 - t0) * l / .02));
      for (let k = 0; k <= n; k++) { const t = t0 + (t1 - t0) * k / n, x = px + dx * t, y = py + dy * t, r = Math.hypot(x, y); if (r < .20 || r > R + 1e-6) continue; const g = Math.atan2((ex * y - ey * x) * side, ex * x + ey * y); if (r > d.long - FRAME && g < FREE) continue; if (g > .14 && g < most && (!best || g < best.angle)) best = {angle: g, t: r, h, x: X + x, y: Y + y}; }
    }
  }
  return best;
}

// Which way a leaf goes, and how far. The way it is hung, if it opens far enough to go through
// that way; if not, and it is free on the other side, that way: better than through a stove.
export const ENOUGH = .63; // 36 degrees
export function swing(d: Hung, solid: Solid, way: number): {way: number; most: number} {
  const reach = (s: number) => { const m = met(d, solid, s); return m ? m.angle - SHORT : OPEN; }, own = reach(way); if (own >= ENOUGH) return {way, most: own};
  const other = reach(-way); return other >= ENOUGH ? {way: -way, most: other} : {way, most: OPEN};
}
