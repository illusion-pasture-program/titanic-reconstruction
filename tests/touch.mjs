// Whether a machine meets a wall anywhere on its way, quickly: for tests.
//
//   const w = wall(triangles);                       each three points of the ship
//   const d = drawn(mesh, works);                    the object once, as at rest
//   const {hits, least, step} = travel(w, d, spots, {most: 20})
//
// The wall lies in slots of .25 m along x and y, so a triangle meets a handful of
// it. The object is drawn once; a step only moves the points of the parts that its
// works move, and the parts that stay are tried in the first step alone.
import {STILL} from '../fresh/ship/works.mjs';

const CELL = .25, NEAR = .05; // slot; how far the least distance is looked for

export function wall(tris) {
  const T = new Float64Array(tris.length * 9), slots = new Map(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], B = new Float64Array(tris.length * 6);
  tris.forEach((t, i) => {
    for (let k = 0; k < 3; k++) { const v = [t[0][k], t[1][k], t[2][k]]; for (let j = 0; j < 3; j++) T[i * 9 + j * 3 + k] = v[j]; B[i * 6 + k] = Math.min(...v); B[i * 6 + 3 + k] = Math.max(...v); lo[k] = Math.min(lo[k], ...v); hi[k] = Math.max(hi[k], ...v); }
    for (let a = Math.floor((B[i * 6] - NEAR) / CELL); a <= Math.floor((B[i * 6 + 3] + NEAR) / CELL); a++) for (let b = Math.floor((B[i * 6 + 1] - NEAR) / CELL); b <= Math.floor((B[i * 6 + 4] + NEAR) / CELL); b++) { const k = a * 65536 + b; if (!slots.has(k)) slots.set(k, []); slots.get(k).push(i); }
  });
  return {T, B, slots, lo, hi, stamp: new Int32Array(tris.length), turn: 0};
}

export function drawn({pos, idx, leaf: parts}, works) {
  const leaf = works ? parts : null, n = idx.length / 3, fixed = [], moves = [];
  for (let i = 0; i < n; i++) (leaf && (leaf[idx[i * 3]] || leaf[idx[i * 3 + 1]] || leaf[idx[i * 3 + 2]]) ? moves : fixed).push(i);
  return {pos: Float64Array.from(pos), idx: Uint32Array.from(idx), leaf: leaf ? Uint16Array.from(leaf) : new Uint16Array(pos.length / 3), fixed: Uint32Array.from(fixed), moves: Uint32Array.from(moves), works, P: new Float64Array(pos.length)};
}

// `spots`: each step as {at: [x, y, z], turn, v}, v the readings of the works.
// Without works the whole object moves, and all of it is tried at every step.
export function travel(w, d, spots, {most = 20} = {}) {
  const hits = [], {pos, idx, leaf, P} = d, {T, B, slots, lo, hi} = w; let least = NEAR, step = -1;
  for (let s = 0; s < spots.length; s++) {
    const {at, turn, v} = spots[s], c = Math.cos(turn), q = Math.sin(turn), pose = d.works ? d.works.pose(v) : null, M = [STILL, ...(d.works?.names ?? []).map(n => pose[n])];
    for (let i = 0; i < leaf.length; i++) {
      if (s && d.works && !leaf[i]) continue;
      const m = M[leaf[i]], x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], X = m.o[0] + m.X[0] * x + m.Y[0] * y + m.Z[0] * z, Y = m.o[1] + m.X[1] * x + m.Y[1] * y + m.Z[1] * z;
      P[i * 3] = at[0] + X * c - Y * q; P[i * 3 + 1] = at[1] + X * q + Y * c; P[i * 3 + 2] = at[2] + m.o[2] + m.X[2] * x + m.Y[2] * y + m.Z[2] * z;
    }
    for (const list of s && d.works ? [d.moves] : [d.fixed, d.moves]) for (let n = 0; n < list.length; n++) {
      const i = list[n] * 3, a = idx[i] * 3, b = idx[i + 1] * 3, e = idx[i + 2] * 3;
      const y0 = Math.min(P[a + 1], P[b + 1], P[e + 1]); if (y0 > hi[1] + NEAR) continue; const y1 = Math.max(P[a + 1], P[b + 1], P[e + 1]); if (y1 < lo[1] - NEAR) continue;
      const x0 = Math.min(P[a], P[b], P[e]); if (x0 > hi[0] + NEAR) continue; const x1 = Math.max(P[a], P[b], P[e]); if (x1 < lo[0] - NEAR) continue;
      const z0 = Math.min(P[a + 2], P[b + 2], P[e + 2]); if (z0 > hi[2] + NEAR) continue; const z1 = Math.max(P[a + 2], P[b + 2], P[e + 2]); if (z1 < lo[2] - NEAR) continue;
      w.turn++;
      for (let u = Math.floor(x0 / CELL); u <= Math.floor(x1 / CELL); u++) for (let r = Math.floor(y0 / CELL); r <= Math.floor(y1 / CELL); r++) for (const k of slots.get(u * 65536 + r) ?? []) {
        if (w.stamp[k] === w.turn) continue; w.stamp[k] = w.turn; const o = k * 6;
        const gap = Math.max(x0 - B[o + 3], B[o] - x1, y0 - B[o + 4], B[o + 1] - y1, z0 - B[o + 5], B[o + 2] - z1);
        if (gap > 0) { if (gap < least) { least = gap; step = s; } } else if (through(P, a, b, e, T, k * 9)) { hits.push({step: s, p: [P[a], P[a + 1], P[a + 2]]}); if (hits.length >= most) return {hits, least: 0, step: s}; }
      }
    }
  }
  return {hits, least: hits.length ? 0 : least, step};
}

// Whether an edge of one triangle goes through the other.
const through = (P, a, b, c, T, o) => pierce(P, a, b, T, o, o + 3, o + 6) || pierce(P, b, c, T, o, o + 3, o + 6) || pierce(P, c, a, T, o, o + 3, o + 6) || pierce(T, o, o + 3, P, a, b, c) || pierce(T, o + 3, o + 6, P, a, b, c) || pierce(T, o + 6, o, P, a, b, c);
function pierce(L, p, q, T, A, B, C) {
  const d0 = L[q] - L[p], d1 = L[q + 1] - L[p + 1], d2 = L[q + 2] - L[p + 2], e0 = T[B] - T[A], e1 = T[B + 1] - T[A + 1], e2 = T[B + 2] - T[A + 2], g0 = T[C] - T[A], g1 = T[C + 1] - T[A + 1], g2 = T[C + 2] - T[A + 2];
  const h0 = d1 * g2 - d2 * g1, h1 = d2 * g0 - d0 * g2, h2 = d0 * g1 - d1 * g0, det = e0 * h0 + e1 * h1 + e2 * h2; if (Math.abs(det) < 1e-14) return false;
  const o0 = L[p] - T[A], o1 = L[p + 1] - T[A + 1], o2 = L[p + 2] - T[A + 2], u = (o0 * h0 + o1 * h1 + o2 * h2) / det; if (!(u >= 0 && u <= 1)) return false;
  const n0 = o1 * e2 - o2 * e1, n1 = o2 * e0 - o0 * e2, n2 = o0 * e1 - o1 * e0, v = (d0 * n0 + d1 * n1 + d2 * n2) / det; if (!(v >= 0 && u + v <= 1)) return false;
  const l = (g0 * n0 + g1 * n1 + g2 * n2) / det; return l >= 0 && l <= 1;
}
