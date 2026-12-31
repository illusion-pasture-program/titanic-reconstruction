// Many rays through the fixed parts of the ship, quickly: a tree over the runs of 64 triangles that solid.ts has in a row.
// The answers are those of Solid.cast(o, d, far, false): panes let a ray through.
//   const tree = grow(pack, geometry);  const rays = new Rays(pack, geometry, tree);  rays.cast(o, d, far) -> metres or Infinity
// `tree` lies in shared memory: grown once, used by every thread.
import {LEAF_BITS as LEAF} from '../app/bits.ts';

const S = 8, RUN = 64 * 3, FEW = 2;
export function grow(pack, geometry) {
  const F = new Float32Array(geometry, 0, pack.vertices * S), I = new Uint32Array(geometry, pack.vertices * 32, pack.indices), runs = []; for (const g of pack.groups) if (!g.glass) for (let i = g.from; i < g.from + g.count; i += RUN) runs.push(i, Math.min(g.from + g.count, i + RUN));
  const n = runs.length / 2, box = new Float32Array(n * 6), mid = new Float32Array(n * 3);
  for (let r = 0; r < n; r++) {
    const o = r * 6; box[o] = box[o + 1] = box[o + 2] = 1e9; box[o + 3] = box[o + 4] = box[o + 5] = -1e9;
    for (let i = runs[r * 2]; i < runs[r * 2 + 1]; i++) { const v = I[i] * S; for (let k = 0; k < 3; k++) { const x = F[v + k]; if (x < box[o + k]) box[o + k] = x; if (x > box[o + 3 + k]) box[o + 3 + k] = x; } }
    for (let k = 0; k < 3; k++) mid[r * 3 + k] = (box[o + k] + box[o + 3 + k]) / 2;
  }
  // A node: its box (6), then either the first of two children and 0, or the first run and how many.
  const order = Uint32Array.from({length: n}, (_, i) => i), nodes = new Float32Array(n * 2 * 6), link = new Uint32Array(n * 2 * 2); let used = 1; const todo = [[0, 0, n]];
  while (todo.length) {
    const [at, from, to] = todo.pop(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (let i = from; i < to; i++) { const r = order[i]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], box[r * 6 + k]); hi[k] = Math.max(hi[k], box[r * 6 + 3 + k]); const m = mid[r * 3 + k]; a[k] = Math.min(a[k], m); b[k] = Math.max(b[k], m); } }
    nodes.set([...lo, ...hi], at * 6); if (to - from <= FEW) { link[at * 2] = from; link[at * 2 + 1] = to - from; continue; }
    // Where the two halves have the least surface, tried in 12 places along each axis.
    let best = Infinity, axis = 0, cut = 0; const BINS = 12;
    for (let k = 0; k < 3; k++) {
      const w = b[k] - a[k]; if (w < 1e-6) continue; const N = new Uint32Array(BINS), B = Array.from({length: BINS}, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]), put = (q, p) => { for (let j = 0; j < 3; j++) { q[j] = Math.min(q[j], p[j]); q[j + 3] = Math.max(q[j + 3], p[j + 3]); } };
      for (let i = from; i < to; i++) { const r = order[i], j = Math.min(BINS - 1, Math.floor((mid[r * 3 + k] - a[k]) / w * BINS)); N[j]++; put(B[j], box.subarray(r * 6, r * 6 + 6)); }
      const area = q => { const [x, y, z] = [q[3] - q[0], q[4] - q[1], q[5] - q[2]]; return x * y + y * z + z * x; }, right = []; let q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], m = 0; for (let j = BINS - 1; j > 0; j--) { put(q, B[j]); m += N[j]; right[j] = m ? m * area(q) : Infinity; }
      q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; m = 0; for (let j = 0; j < BINS - 1; j++) { put(q, B[j]); m += N[j]; const c = m ? m * area(q) + right[j + 1] : Infinity; if (c < best) { best = c; axis = k; cut = a[k] + w * (j + 1) / BINS; } }
    }
    let half = from; for (let i = from; i < to; i++) if (mid[order[i] * 3 + axis] < cut) { const t = order[i]; order[i] = order[half]; order[half++] = t; } if (half === from || half === to) half = from + to >> 1;
    const c = used; used += 2; link[at * 2] = c; link[at * 2 + 1] = 0; todo.push([c, from, half], [c + 1, half, to]);
  }
  const share = (A, from) => { const o = new A(new SharedArrayBuffer(from.length * 4)); o.set(from); return o; }; return {nodes: share(Float32Array, nodes.subarray(0, used * 6)), link: share(Uint32Array, link.subarray(0, used * 2)), runs: share(Uint32Array, Uint32Array.from({length: n * 2}, (_, i) => runs[order[i >> 1] * 2 + (i & 1)]))};
}
export class Rays {
  corner = -1; // first index of the triangle the last ray met
  leaves = true; // whether rays meet the moving leaves of doors
  constructor(pack, geometry, tree) { Object.assign(this, tree); this.F = new Float32Array(geometry, 0, pack.vertices * S); this.U = new Uint32Array(geometry, 0, pack.vertices * S); this.I = new Uint32Array(geometry, pack.vertices * 32, pack.indices); this.clear = Uint8Array.from(pack.materials, m => m.kind === 'glass' ? 1 : 0); this.stack = new Uint32Array(128); this.when = new Float64Array(128); }
  /** How far the ray goes before it meets something, or Infinity. `any`: whether it meets anything will do. */
  cast(o, d, far, any = false) {
    const {nodes: N, link: L, runs: R, F, U, I, clear, stack: T, when: W} = this, [ox, oy, oz] = o, [dx, dy, dz] = d, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let best = far, top = 1; this.corner = -1; T[0] = 0; W[0] = 0;
    const enter = n => { const w = n * 6; let u = (N[w] - ox) * ix, v = (N[w + 3] - ox) * ix, a = Math.min(u, v), b = Math.max(u, v); u = (N[w + 1] - oy) * iy; v = (N[w + 4] - oy) * iy; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); u = (N[w + 2] - oz) * iz; v = (N[w + 5] - oz) * iz; a = Math.max(a, Math.min(u, v), 0); b = Math.min(b, Math.max(u, v)); return a <= b ? a : Infinity; };
    while (top) {
      const n = T[--top]; if (W[top] > best) continue; const c = L[n * 2], many = L[n * 2 + 1];
      if (!many) { const p = enter(c), q = enter(c + 1), first = p <= q; const [a, ta, b, tb] = first ? [c + 1, q, c, p] : [c, p, c + 1, q]; if (ta < best) { T[top] = a; W[top++] = ta; } if (tb < best) { T[top] = b; W[top++] = tb; } continue; }
      for (let r = c; r < c + many; r++) for (let i = R[r * 2], end = R[r * 2 + 1]; i < end; i += 3) {
        const a = I[i] * S, b = I[i + 1] * S, e = I[i + 2] * S, ax = F[a], ay = F[a + 1], az = F[a + 2], ux = F[b] - ax, uy = F[b + 1] - ay, uz = F[b + 2] - az, vx = F[e] - ax, vy = F[e + 1] - ay, vz = F[e + 2] - az;
        const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-12) continue; const k = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, s = (tx * px + ty * py + tz * pz) * k; if (s < 0 || s > 1) continue;
        const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, t = (dx * qx + dy * qy + dz * qz) * k; if (t < 0 || s + t > 1) continue; const l = (vx * qx + vy * qy + vz * qz) * k; if (l > .03 && l < best && !clear[U[a + 6]] && (this.leaves || !(U[a + 7] & LEAF))) { best = l; this.corner = i; if (any) return l; }
      }
    }
    return this.corner < 0 ? Infinity : best;
  }
}
