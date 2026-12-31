// Where to put a visitor who asks for a place on a deck where there may be no floor: a shaft, an uptake,
// a hatch, or beyond the ship's side. No browser needed, so tests can ask too.
import type {Vec3} from '../../src/engine/math';
import {EYE, type Walker} from './walker.ts';

export type Ring = [number, number][];
export const within = (ring: Ring, x: number, y: number) => { let q = false; ring.forEach((p, i) => { const n = ring[(i + 1) % ring.length]; if ((p[1] > y) !== (n[1] > y) && x < p[0] + (n[0] - p[0]) * (y - p[1]) / (n[1] - p[1])) q = !q; }); return q; };

// The nearest floor of this deck to a point of the plan, `z` the height of the deck there. `shafts` are outlines
// in which nobody is put, though a ledge may lie at the right height. Leaves the walker there, or gives false.
// Decks rise towards the ends and to the middle, so the height may differ by `slack`.
export function beside(w: Walker, [x, y, z]: Vec3, shafts: Ring[] = [], {reach = 16, slack = .6} = {}): boolean {
  const good = (X: number, Y: number) => {
    if (shafts.some(q => within(q, X, Y)) || !w.place([X, Y, z + EYE], 2.4)) return false;
    const [a, b, c] = w.at;
    if (Math.abs(c - z) > slack || Math.hypot(a - X, b - Y) > .5 || shafts.some(q => within(q, a, b))) return false;
    // Firm all round, and no beam or coaming one would step off.
    return [[.3, 0], [-.3, 0], [0, .3], [0, -.3]].every(([i, j]) => { const h = w.solid.cast([a + i, b + j, c + .5], [0, 0, -1], .9, true); return !!h && Math.abs(h.t - .5) < .35; });
  };
  if (good(x, y)) return true;
  for (let r = .3; r <= reach; r += .3) {
    const n = Math.max(8, Math.round(2 * Math.PI * r / .45));
    for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; if (good(x + r * Math.cos(a), y + r * Math.sin(a))) return true; }
  }
  return false;
}
