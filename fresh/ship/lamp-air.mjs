// Is there room for a ceiling lamp at a place, among all the cables, pipes and ducts that are laid there?
//
// The lamps of rooms and passages were hung between the beams (bare-steel.mjs, hang) without a look at the
// lists of runs: some 40 had a casing, a duct or a main through the bowl (the owner's note 56). Whoever hangs
// one asks here first. The answer comes from the lists themselves, so it stays right when a run is laid anew.
//
//   airy(x, y, z)   z: where the lamp is screwed on. True if nothing of a list comes through its bowl.
import {entries} from './networks.mjs';
import {work} from './systems.mjs';

export const BOWL = {r: .13, down: .135}, AIR = .025, CASED = .02; // CASED: the wood round a cable in a finished place, cable-casing.mjs
const G = 1; let grid = null;
const key = (i, j) => (i + 60) * 1000 + j + 60;
function index() {
  grid = new Map();
  for (const e of entries()) {
    if (!e.path || e.inside) continue; let line; try { line = work(e).line; } catch { continue; }
    const s = [e.size].flat().filter(Number.isFinite), r = (s.length ? Math.max(...s) : .05) / 2;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], q = {a, b, r}, R = r + BOWL.r + .1;
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / G)), seen = new Set();
      for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; for (let u = Math.floor(x - R); u <= Math.floor(x + R); u++) for (let v = Math.floor(y - R); v <= Math.floor(y + R); v++) seen.add(key(u, v)); }
      for (const k of seen) (grid.get(k) ?? grid.set(k, []).get(k)).push(q);
    }
  }
}
// The place asked for if it is clear, else the nearest clear one within `most`, along or across the ship; the place asked for
// again if there is none. `may(x, y)`: whether a lamp could hang there at all. For rooms that set their lamps out themselves.
export function clearNear(x, y, z, most = .45, may = () => true) {
  if (airy(x, y, z)) return [x, y];
  for (let r = .05; r <= most + 1e-9; r += .05) for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0], [.7, .7], [.7, -.7], [-.7, .7], [-.7, -.7]]) if (may(x + u * r, y + v * r) && airy(x + u * r, y + v * r, z)) return [x + u * r, y + v * r];
  return [x, y];
}
// Does the lamp light what is under it? False where a run passes right below the bowl, within a man's reach: a lamp in the
// clear above a bank of pipes lit the deck over it and left the passage dark (E, 123.94, 4.38).
export function sees(x, y, z, deep = .9) {
  if (!grid) index();
  for (const {a, b, r} of grid.get(key(Math.floor(x), Math.floor(y))) ?? []) {
    if (Math.min(a[2], b[2]) > z - BOWL.down || Math.max(a[2], b[2]) < z - deep) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .03));
    for (let k = 0; k <= n; k++) { const t = k / n, h = a[2] + (b[2] - a[2]) * t; if (h < z - BOWL.down && h > z - deep && Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y) < r + BOWL.r / 2) return false; }
  }
  return true;
}
// The least distance of a stretch from the upright middle line of the bowl, taken at the height where they are nearest.
export function airy(x, y, z) {
  if (!grid) index();
  const lo = z - BOWL.down, hi = z;
  for (const {a, b, r} of grid.get(key(Math.floor(x), Math.floor(y))) ?? []) {
    const air = r + AIR + CASED; if (Math.min(a[2], b[2]) - air > hi || Math.max(a[2], b[2]) + air < lo) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .03));
    for (let k = 0; k <= n; k++) { const t = k / n, h = a[2] + (b[2] - a[2]) * t; if (h + air < lo || h - r > hi + .004 /* above the deck or the board it is screwed to */) continue; if (Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y) < BOWL.r + air) return false; }
  }
  return true;
}
