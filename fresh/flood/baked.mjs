// The baked night as the page draws it, for checks without a graphics card. Says
// the same as app/flood-step.wgsl (`levels`, `pick`) and app/flood.wgsl (`passes`,
// `joined`): change them together. tests/fresh-water.test.js holds the numbers equal.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

export const NONE = 0xfffffffe, SHUT = 0xffffffff, WET = .002, STEP = .1, STEEP = 1.5;
const DIR = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function baked(pack = 'fresh-draft') {
  const dir = fileURLToPath(new URL(`../../public/${pack}/flood/`, import.meta.url)), b = readFileSync(dir + 'flood.bin');
  return night(JSON.parse(readFileSync(dir + 'flood.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
export function night(H, all) {
  const U = k => new Uint32Array(all, H.at[k][0], H.at[k][1] / 4), F = k => new Float32Array(all, H.at[k][0], H.at[k][1] / 4);
  const cells = U('cells'), f = F('cells'), sides = U('sides'), knots = U('knots'), pose = F('pose'), n = H.count;
  // Where two cells stand beside one, over and under a tread, `sides` names one; the other names this cell (app/flood.ts).
  const other = new Uint32Array(n * 4).fill(SHUT); for (let o = 0; o < n; o++) for (let z = 0; z < 4; z++) { const c = sides[o * 4 + z]; if (c < NONE && sides[c * 4 + (z ^ 1)] !== o) other[c * 4 + (z ^ 1)] = o; }
  const w = {
    n, H, sides, other, cells, end: H.end,
    lo: c => f[c * 8], hi: c => f[c * 8 + 1], i: c => cells[c * 8 + 2] & 65535, j: c => cells[c * 8 + 2] >>> 16,
    x: c => H.x0 + ((cells[c * 8 + 2] & 65535) + .5) * H.dx, y: c => H.y0 + ((cells[c * 8 + 2] >>> 16) + .5) * H.dx,
    sill: (c, z) => f[c * 8] + ((cells[c * 8 + 4 + z] >>> 16) & 255) * .02,
    lean(t) { const m = pose.length / 4; let a = 0, b = m - 1; while (b - a > 1) { const k = (a + b) >> 1; if (pose[k * 4] <= t) a = k; else b = k; } const s = Math.max(0, Math.min(1, (t - pose[a * 4]) / Math.max(1e-6, pose[b * 4] - pose[a * 4]))), at = i => pose[a * 4 + i] + (pose[b * 4 + i] - pose[a * 4 + i]) * s; return {level: at(1), trim: at(2), list: at(3)}; },
    // Level, depth and speed of every cell, or of those given.
    at(T, only) {
      const X = new Float32Array(n), D = new Float32Array(n), VX = new Float32Array(n), VY = new Float32Array(n), p = w.lean(T), q = T * 4, s8 = v => (v << 24 >> 24) / 16;
      const one = c => { let a = cells[c * 8 + 3], b = cells[c * 8 + 11] - 1; X[c] = f[c * 8]; if (q <= (knots[a * 2] & 65535)) return; while (b - a > 1) { const m = (a + b) >> 1; if ((knots[m * 2] & 65535) <= q) a = m; else b = m; }
        const g = knots[a * 2], h = knots[b * 2], t = Math.max(0, Math.min(1, (q - (g & 65535)) / Math.max(1, (h & 65535) - (g & 65535)))), u = knots[a * 2 + 1], v = knots[b * 2 + 1];
        D[c] = ((g >>> 16) + ((h >>> 16) - (g >>> 16)) * t) / 1000; X[c] += D[c]; VX[c] = s8(u) + (s8(v) - s8(u)) * t; VY[c] = s8(u >> 8) + (s8(v >> 8) - s8(u >> 8)) * t; };
      if (only) for (const c of only) one(c); else for (let c = 0; c < n; c++) one(c);
      const sea = c => p.level + p.trim * (w.x(c) - H.mid) + p.list * w.y(c);
      const s = {X, D, VX, VY, sea,
        // The cell on this side and the edge between; of two, one over the other, the one whose water is nearer in height.
        by(c, z) { const o = sides[c * 4 + z], m = other[c * 4 + z], own = [o, w.sill(c, z)]; if (m >= NONE || o === NONE || D[m] < WET) return own; return o < NONE && D[o] > WET && Math.abs(X[o] - X[c]) <= Math.abs(X[m] - X[c]) ? own : [m, w.sill(m, z ^ 1)]; },
        passes(c, z) { const [o, sill] = s.by(c, z); if (o === SHUT) return false; if (o === NONE) return X[c] > sill; return Math.max(X[c], D[o] > WET ? X[o] : -99) > sill + .002; },
        joined(c, z) { const [o, sill] = s.by(c, z); if (o >= NONE || !s.passes(c, z) || X[o] > f[o * 8 + 1] - (X[c] > f[o * 8 + 1] + STEP ? .015 : .004)) return -1; const g = Math.abs(X[o] - X[c]); return D[o] < WET || (g > STEP && (g > STEEP || Math.min(X[o], X[c]) < sill + .03)) ? -1 : o; },
        // Is a fall drawn over this side of the cell, and how far down does it go?
        falls(c, z) { if (D[c] < WET) return 0; const o = sides[c * 4 + z]; if (o === SHUT) return 0; const sill = w.sill(c, z), other = o === NONE ? sea(c) : X[o], there = o === NONE ? 9 : D[o]; if (o !== NONE && there > WET && other > f[o * 8 + 1] - .015 && f[o * 8 + 1] > sill + .03) return 0; return X[c] - other > STEP && X[c] > sill + .003 && (X[c] - other > STEEP || there < WET || other < sill + .03) ? X[c] - other : 0; },
        // The flow at a corner of a cell, from the cells round it that share the surface.
        round(c, zx, zy) { let a = s.joined(c, zx), b = s.joined(c, zy), d = -1; if (a >= 0) d = s.joined(a, zy); if (d < 0 && b >= 0) d = s.joined(b, zx); if (d >= 0) { if (a < 0) a = s.joined(d, zy ^ 1); if (b < 0) b = s.joined(d, zx ^ 1); } return [c, a, b, d].filter(o => o >= 0); },
        flow(c, zx, zy) { const l = s.round(c, zx, zy); return [VX, VY].map(V => l.reduce((t, o) => t + V[o], 0) / l.length); }};
      return s;
    },
  };
  return w;
}
export {DIR};
