// Cuts a surface where it goes through a wall, if the light on both sides is different.
//
// Light is kept at the corners of triangles. A floor is one sheet from side to side, and walls are
// set down on it; the lining of a passage runs on through the wall at its end. Such a triangle has
// one corner in a lit cabin and one in the dark passage, and between them the light of the cabin
// lay on the floor of the passage as a wedge, from the skirting outwards (walk-2, notes 72, 73, 74,
// and 83, where the open air came in along the walls beside a door). The whole ship had it.
//
// So after the light is known, each such triangle is parted within the wall. Of the two new corners
// that lie in one place, one has the light of the one side and one that of the other; the step
// between them stands inside the wall and nobody sees it. No new light is worked out for it.
//
// Only where the wall crosses the triangle from edge to edge: two of its sides must go through the
// same part. A pipe or a table leg that stands on a floor parts nothing. Nor does a rib or a beam:
// light goes round it, and cut there the plates beside a lamp had teeth. What parts light still
// stands in the way TALL over the surface.
import {LAMPS} from './ship/daylight.mjs';
import {leafOf, partOf} from './app/bits.ts';

/** How much brighter one side must be, how long a side, how far over the surface one looks (metres), and how thick a wall can be. */
export const TIMES = 1.5 /* low: beside a triangle that is cut an uncut one shows as a hard edge */, LEAST = .1, OVER = .012, TALL = .4, THICK = .35;
const C = .5, W = 32, R4 = 8; // boxes of .5 m; a point is 32 bytes, 8 numbers
const n8 = (w, s) => (w << (24 - s) >> 24) / 127;

/** What a corner gives to the eye by day: day, and lamps by their worth beside it. Eight bytes at `i`. */
export function whole(light, i) {
  const f = o => light[o + 3] ? (light[o] + light[o + 1] + light[o + 2]) / 3 * 2 ** (light[o + 3] - 136) : 0;
  return f(i * 8) + LAMPS * f(i * 8 + 4);
}

/**
 * Where to cut. `F`, `U`: the points as numbers and as words; `I`: corners of the triangles;
 * `clear[material]`: glass and lamps, which part no light. Gives [{t, k, u, v}]: the first of
 * the three places in I, which corner stands alone, and how far along its two sides the wall is.
 */
export function crossings({F, U, I, light, clear}) {
  const nv = light.length / 8, L = new Float32Array(nv); for (let i = 0; i < nv; i++) L[i] = whole(light, i);
  const sides = new Map(), list = [], tris = [], key = (a, b) => a < b ? a * nv + b : b * nv + a;
  const far = (a, b) => Math.hypot(F[a * R4] - F[b * R4], F[a * R4 + 1] - F[b * R4 + 1], F[a * R4 + 2] - F[b * R4 + 2]);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2], x = L[a], y = L[b], z = L[c], hi = Math.max(x, y, z), lo = Math.min(x, y, z);
    if (hi < 1e-7 || hi < TIMES * lo || leafOf(U[a * R4 + 7]) || clear[U[a * R4 + 6]]) continue;
    const e = [[a, b], [b, c], [c, a]].map(([p, q]) => { const d = far(p, q); if (d < LEAST) return -1; const k = key(p, q); let j = sides.get(k); if (j === undefined) { sides.set(k, j = list.length); list.push({a: Math.min(p, q), b: Math.max(p, q), d, part: -1, from: 0, to: 0}); } return j; });
    if (e.filter(j => j >= 0).length > 1) tris.push([t, ...e]);
  }
  // The boxes each of these sides goes through, and then every triangle of the ship that reaches into one.
  const box = (x, y, z) => (Math.floor((x + 20) / C) * 200 + Math.floor((y + 40) / C)) * 200 + Math.floor((z + 5) / C), want = new Map();
  // Each side is looked along twice, close over the surface and TALL over it: rays 2j and 2j + 1.
  list.forEach((e, j) => {
    const w = U[e.a * R4 + 3], n = [n8(w, 0), n8(w, 8), n8(w, 16)], r = [0, 1, 2].map(k => F[e.b * R4 + k] - F[e.a * R4 + k]), m = Math.ceil(e.d / (C / 4)); e.rays = [OVER, TALL].map(h => ({p: [0, 1, 2].map(k => F[e.a * R4 + k] + n[k] * h), r, d: e.d, hits: null}));
    e.rays.forEach((q, h) => { for (let i = 0; i <= m; i++) { const c = box(...q.p.map((v, k) => v + r[k] * i / m)), l = want.get(c), own = j * 2 + h; if (!l) want.set(c, [own]); else if (l.at(-1) !== own) l.push(own); } });
  });
  const seen = new Int32Array(list.length * 2).fill(-1);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * R4, b = I[t + 1] * R4, c = I[t + 2] * R4; if (clear[U[a + 6]] || leafOf(U[a + 7])) continue;
    const ax = F[a], ay = F[a + 1], az = F[a + 2], bx = F[b], by = F[b + 1], bz = F[b + 2], cx = F[c], cy = F[c + 1], cz = F[c + 2], part = partOf(U[a + 7]);
    const x1 = Math.floor((Math.max(ax, bx, cx) + 20) / C), y0 = Math.floor((Math.min(ay, by, cy) + 40) / C), y1 = Math.floor((Math.max(ay, by, cy) + 40) / C), z0 = Math.floor((Math.min(az, bz, cz) + 5) / C), z1 = Math.floor((Math.max(az, bz, cz) + 5) / C);
    for (let x = Math.floor((Math.min(ax, bx, cx) + 20) / C); x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const l = want.get((x * 200 + y) * 200 + z); if (l) for (const j of l) {
        if (seen[j] === t) continue; seen[j] = t; const e = list[j >> 1].rays[j & 1], d = e.r, u0 = bx - ax, u1 = by - ay, u2 = bz - az, v0 = cx - ax, v1 = cy - ay, v2 = cz - az;
        const px = d[1] * v2 - d[2] * v1, py = d[2] * v0 - d[0] * v2, pz = d[0] * v1 - d[1] * v0, det = u0 * px + u1 * py + u2 * pz; if (Math.abs(det) < 1e-12) continue;
        const k = 1 / det, tx = e.p[0] - ax, ty = e.p[1] - ay, tz = e.p[2] - az, s = (tx * px + ty * py + tz * pz) * k; if (s < 0 || s > 1) continue;
        const qx = ty * u2 - tz * u1, qy = tz * u0 - tx * u2, qz = tx * u1 - ty * u0, w = (d[0] * qx + d[1] * qy + d[2] * qz) * k; if (w < 0 || s + w > 1) continue;
        const r = (v0 * qx + v1 * qy + v2 * qz) * k; if (r * e.d < .004 || (1 - r) * e.d < .004) continue;
        (e.hits ??= []).push(part, r);
      }
    }
  }
  // Of what goes through both sides of a corner: one part, no thicker than a wall, and the cut in its middle.
  const span = (q, part) => { let lo = 2, hi = -1; for (let i = 0; i < q.hits?.length; i += 2) if (q.hits[i] === part) { lo = Math.min(lo, q.hits[i + 1]); hi = Math.max(hi, q.hits[i + 1]); } return hi < 0 ? null : [lo, hi]; };
  // Higher up it may be another part that stands there, the frame of a door for its wall.
  const through = (e, part) => {
    const a = span(e.rays[0], part), up = e.rays[1].hits; if (!a || !up || (a[1] - a[0]) * e.d > THICK) return -1;
    for (let i = 1; i < up.length; i += 2) if ((up[i] - a[1]) * e.d < .1 && (a[0] - up[i]) * e.d < .1) return (a[0] + a[1]) / 2;
    return -1;
  };
  const cuts = [];
  for (const [t, ...e] of tris) {
    let best = null;
    for (let k = 0; k < 3; k++) { // corner k stands alone between the sides k and k + 2
      const p = e[k], q = e[(k + 2) % 3]; if (p < 0 || q < 0) continue; const near = list[p].rays[0].hits; if (!near) continue; const one = I[t + k], two = I[t + (k + 1) % 3], three = I[t + (k + 2) % 3];
      const x = L[one], rest = [L[two], L[three]], parts = new Set(); for (let i = 0; i < near.length; i += 2) parts.add(near[i]);
      for (const part of parts) {
        const a = through(list[p], part), b = through(list[q], part); if (a < 0 || b < 0) continue;
        const u = list[p].a === one ? a : 1 - a, v = list[q].a === one ? b : 1 - b, by = Math.abs(Math.log((x + 1e-9) / (Math.max(...rest) + 1e-9))); if (!best || by > best.by) best = {t, k, u, v, by};
      }
    }
    if (best) { delete best.by; cuts.push(best); }
  }
  return cuts;
}

/**
 * Makes the cuts: four new points and two new triangles for each. `points`: 32 bytes each,
 * `light`: 8 bytes each; `groups`: [{from, count}], runs of `I` in order. Gives all of it anew.
 */
export function cut({points, light, I, groups}, cuts) {
  const nv = light.length / 8, P = Buffer.alloc(points.length + cuts.length * 4 * W), lit = Buffer.alloc(light.length + cuts.length * 32), out = new Uint32Array(I.length + cuts.length * 6), at = new Map(cuts.map(c => [c.t, c]));
  P.set(points); lit.set(light); let next = nv, o = 0;
  const F = new DataView(P.buffer, P.byteOffset, P.length);
  // A point between two others: place and pattern of the way between, all else (slope, material, part) as at the one whose side it is on.
  const between = (own, other, r) => {
    const n = next++; P.copy(P, n * W, own * W, own * W + W); for (const k of [0, 4, 8, 16, 20]) { const a = F.getFloat32(own * W + k, true), b = F.getFloat32(other * W + k, true); F.setFloat32(n * W + k, a + (b - a) * r, true); }
    lit.copy(lit, n * 8, own * 8, own * 8 + 8); return n;
  };
  const runs = groups.map(g => {
    const from = o;
    for (let t = g.from; t < g.from + g.count; t += 3) {
      const c = at.get(t); if (!c) { out[o++] = I[t]; out[o++] = I[t + 1]; out[o++] = I[t + 2]; continue; }
      const [a, b, d] = [0, 1, 2].map(i => I[t + (c.k + i) % 3]), a1 = between(a, b, c.u), a2 = between(a, d, c.v), b1 = between(b, a, 1 - c.u), d2 = between(d, a, 1 - c.v);
      // The page reads material, part and `indoors` from the first corner of a triangle: a new point, which has those of the old first one.
      for (const i of [a1, a2, b1, d2]) P.copy(P, i * W + 24, I[t] * W + 24, I[t] * W + 32);
      for (const i of [a1, a2, a, d2, b, d, d2, b1, b]) out[o++] = i;
    }
    return {...g, from, count: o - from};
  });
  if (o !== out.length) throw Error(`${cuts.length} cuts, but ${o} corners where ${out.length} were expected: a cut lies in no group`);
  return {points: P, light: lit, I: out, groups: runs, vertices: next};
}
