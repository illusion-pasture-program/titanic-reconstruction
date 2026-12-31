// Shapes the steering gear is made of: plates cut to an outline, turned work, wheels with
// double helical teeth.
import {place, add, sub, mul, mix, unit, cross, len, area} from '../core.mjs';
import {PI, TAU, aim, drum, studs} from '../rooms/machinery-kit.mjs';
export {place, add, sub, mul, mix, unit, cross, len, PI, TAU, aim, drum, studs};

// Paint and metal. Tone after Fig. 140: castings dark, columns and shafts bright. No hue is known.
export const CAST = 'store/green-grey-paint', DARK = 'store/engine-bed-paint', BRIGHT = 'store/steel-turned~1', OILED = 'store/steel-oiled', FORGED = 'store/steel-forged', NUT = 'store/steel-nut', BRONZE = 'store/bronze-bearing', TEETH = 'store/steel-dressed', BRASS = 'store/brass-dull';

// Frames in which an outline lies: seen from the side (u, z), from ahead (w, z).
export const SIDE = (w = 0) => ({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [0, w, 0], flip: false});
export const AHEAD = (u = 0) => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [u, 0, 0], flip: false});
export const ALONG_W = (u, w, z) => ({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [u, w, z], flip: false});
export const ring = (r, n, c = [0, 0], from = 0) => Array.from({length: n}, (_, i) => [c[0] + r * Math.cos(from + i / n * TAU), c[1] + r * Math.sin(from + i / n * TAU)]);

// Rounds the corners of an outline: `r` one radius or one to each corner.
export function soft(pts, r, n = 4) {
  return pts.flatMap((p, i) => {
    const R = Array.isArray(r) ? r[i] : r; if (!R) return [p]; const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], e = d => { const l = Math.hypot(d[0], d[1]); return [d[0] / l, d[1] / l, l]; }, u = e([a[0] - p[0], a[1] - p[1]]), v = e([b[0] - p[0], b[1] - p[1]]), k = Math.min(R, u[2] * .48, v[2] * .48);
    return Array.from({length: n + 1}, (_, j) => { const t = j / n; return [0, 1].map(q => (1 - t) ** 2 * (p[q] + u[q] * k) + 2 * t * (1 - t) * p[q] + t * t * (p[q] + v[q] * k)); });
  });
}
const sharp = pts => pts.flatMap((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > .5 ? [i] : []; });
// Plate or casting of one outline, from a to b along local z.
export function slab(g, pts, a, b, {holes = [], step = .7, bevel = 0} = {}) {
  if (area(pts) < 0) pts = [...pts].reverse(); const inset = bevel ? shrink(pts, bevel) : pts;
  if (!holes.length) { g.fill(inset, ([x, y]) => [x, y, b], {step}); g.fill(inset, ([x, y]) => [x, y, a], {step, flip: true}); }
  else {
    const {pts: P, tris} = clip(inset, holes); for (const [z, n] of [[b, 1], [a, -1]]) { const v = P.map(([x, y]) => g.vertex([x, y, z], [0, 0, n], [x, y])); for (const [i, j, k] of tris) n > 0 ? g.tri(v[i], v[j], v[k]) : g.tri(v[i], v[k], v[j]); }
  }
  const c = sharp(pts), close = c.includes(0) ? [...c, pts.length] : c, rows = bevel ? [inset.map(p => [...p, a]), pts.map(p => [...p, a + bevel]), pts.map(p => [...p, b - bevel]), inset.map(p => [...p, b])] : [pts.map(p => [...p, a]), pts.map(p => [...p, b])];
  g.loft(rows, {closeU: true, creaseCol: close, creaseRow: bevel ? [1, 2] : []});
  for (let h of holes) { if (area(h) > 0) h = [...h].reverse(); const k = sharp(h); g.loft([h.map(p => [...p, a]), h.map(p => [...p, b])], {closeU: true, creaseCol: k.includes(0) ? [...k, h.length] : k}); }
}
// An outline with holes of any shape in triangles: each hole is joined to the outline by a
// cut, then ears are taken off. No points are added, so edges stay as they were given.
function clip(outer, holes) {
  const P = [], put = r => r.map(p => P.push(p) - 1), D = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
  let L = put(outer); const H = holes.map(h => put(area(h) > 0 ? [...h].reverse() : h)).sort((a, b) => Math.max(...b.map(i => P[i][0])) - Math.max(...a.map(i => P[i][0])));
  const same = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) < 1e-9, crosses = (a, b, c, d) => !same(a, c) && !same(a, d) && !same(b, c) && !same(b, d) && D(a, b, c) * D(a, b, d) < 0 && D(c, d, a) * D(c, d, b) < 0;
  for (const h of H) {
    const all = [L, ...H], pairs = []; L.forEach((o, i) => h.forEach((q, j) => pairs.push([Math.hypot(P[o][0] - P[q][0], P[o][1] - P[q][1]), i, j]))); pairs.sort((a, b) => a[0] - b[0]);
    const [, i, j] = pairs.find(([, i, j]) => all.every(r => r.every((p, k) => !crosses(L[i], h[j], p, r[(k + 1) % r.length]))));
    L = [...L.slice(0, i + 1), ...h.slice(j), ...h.slice(0, j + 1), ...L.slice(i)];
  }
  const tris = []; let i = 0, idle = 0;
  while (L.length > 3 && idle < 2 * L.length) {
    const n = L.length, a = L[(i + n - 1) % n], b = L[i % n], c = L[(i + 1) % n], d = D(a, b, c);
    const ear = d > 1e-14 && L.every(p => same(p, a) || same(p, b) || same(p, c) || !(D(a, b, p) >= -1e-14 && D(b, c, p) >= -1e-14 && D(c, a, p) >= -1e-14));
    if (ear || Math.abs(d) <= 1e-14) { if (ear) tris.push([a, b, c]); L.splice(i % n, 1); idle = 0; i = (i + 1) % L.length; } else { i = (i + 1) % n; idle++; }
  }
  if (L.length === 3) tris.push(L); else if (L.length > 3) throw Error('steering: an outline that cannot be cut into triangles');
  return {pts: P, tris};
}
function shrink(pts, d) {
  return pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], n = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; }, m = n(a, p), k = n(p, b), s = Math.max(.35, 1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + d * (m[0] + k[0]) / s, p[1] + d * (m[1] + k[1]) / s]; });
}
export const side = (g, pts, w0, w1, o) => g.at(SIDE(), () => slab(g, pts, -w1, -w0, o));
export const ahead = (g, pts, u0, u1, o) => g.at(AHEAD(), () => slab(g, pts, u0, u1, o));
export const box = (g, a, b, bevel = .006) => g.box(a, b, {bevel});
// Turned work along the shafts, which lie athwart; [r, w] from a to b.
export const lathe = (g, u, z, profile, seg = 20) => g.at(ALONG_W(u, 0, z), () => g.turn(profile, seg));
export const shaftW = (g, u, z, r, w0, w1, seg = 20) => lathe(g, u, z, [[0, w0], [r - .004, w0], [r, w0 + .004], ...(w1 - w0 > 1.4 ? [[r, (w0 + w1) / 2]] : []), [r, w1 - .004], [r - .004, w1], [0, w1]], seg);
export const rodTo = (g, p, q, r, seg = 10) => g.at(aim(p, sub(q, p)), () => drum(g, r, 0, len(sub(q, p)), seg, {step: 1}));
export const hex = (g, o, dir, r, h) => g.at(aim(o, dir), () => g.turn([[r * 1.25, 0], [r * 1.25, h * .1], [r, h * .1], [r, h], [r * .85, h + .003], [r * .5, h + .003], [r * .5, h * 1.45], [0, h * 1.45]], 6));
// A frame on a rod between two points with local y along the shafts.
export function onRod(p, q) { const Z = unit(sub(q, p)), Y = [0, 1, 0], X = cross(Y, Z); return {X, Y, Z, o: p, flip: false}; }

// Teeth that slant one way over half the face and back over the other: Citroën's, in Fig. 140.
// `slant` in degrees. Along the pitch line both wheels of a pair shift alike, so what meshes in
// the middle of the face meshes all over it.
export function chevron(g, w, part, link, {far = false, slant = 27, rim, points = 4, width, shroud = 0} = {}) {
  const l = w.links.find(l => l.name === link), i = l.b === part ? 1 : 0, W = l.wheel[i], b = width ?? l.width, M = l.form.module, C = W.cone, F = w.frameOf(l, i), low = W.r - 1.157 * M, inner = low - (rim ?? 1.6 * M);
  if (far) { w.teeth(g, part, {link, far: true, rim: rim ?? 1.6 * M}); return {low, inner, F, W, b}; }
  const q = w.outline(l, i, {points}), N = q.ring.length, sg = Math.sign(F.Y[0] * l.t[0] + F.Y[1] * l.t[1] + F.Y[2] * l.t[2]), k = Math.tan(slant * PI / 180);
  const at = (r, a, v) => { // v from -1 to 1 over the face
    if (C === undefined) { const t = a + sg * Math.abs(v) * b / 2 * k / W.r; return [r * Math.cos(t), r * Math.sin(t), v * b / 2]; }
    const s = 1 - b / W.long * (1 - (v + 1) / 2), t = a + sg * Math.abs(v) * b / 2 * k / (W.r * s), h = r - W.r, x = (W.r + h * Math.cos(C)) * s, z = (W.r / Math.tan(C) - h * Math.sin(C)) * s; return [x * Math.cos(t), x * Math.sin(t), z];
  };
  const V = [-1, 0, 1]; void (w.drawn ??= {});
  g.at(F, () => {
    g.loft(V.map(v => q.ring.map(([r, a]) => at(r, a, v))), {closeU: true, creaseCol: q.sharp, creaseRow: [1]});
    const m = 48, back = Array.from({length: m}, (_, j) => j / m * TAU); g.loft([-1, 1].map(v => back.map(a => at(inner, a, v))), {closeU: true, flip: true});
    for (const v of [-1, 1]) {
      const n = C === undefined ? () => [0, 0, v] : a => mul([Math.sin(C) * Math.cos(a), Math.sin(C) * Math.sin(a), Math.cos(C)], v), t = sg * b / 2 * k / (C === undefined ? W.r : W.r * (v > 0 ? 1 : 1 - b / W.long));
      const P = q.ring.map(([r, a]) => [g.vertex(at(r, a, v), n(a), [r * Math.cos(a), r * Math.sin(a)]), g.vertex(at(inner, a, v), n(a), [inner * Math.cos(a), inner * Math.sin(a)])]); void t;
      for (let j = 0; j < N; j++) { const [p, c] = P[j], [r, d] = P[(j + 1) % N]; if (v > 0) { g.tri(c, p, r); g.tri(c, r, d); } else { g.tri(c, r, p); g.tri(c, d, r); } }
    }
    // Shrouds: a disc at each end of the teeth, as high as the pitch line.
    if (shroud) for (const v of [-1, 1]) {
      const s = v > 0 ? 1 : 1 - b / W.long, e = v * shroud / W.long, R = W.r - .0015, p = (r, d) => { const h = r - W.r, x = (W.r + h * Math.cos(C)) * (s + d), z = (W.r / Math.tan(C) - h * Math.sin(C)) * (s + d); return [x, z]; };
      const c = v > 0 ? [p(inner, 0), p(R, 0), p(R, e), p(inner, e)] : [p(inner, e), p(R, e), p(R, 0), p(inner, 0)]; g.loft([...c, c[0]].map(([x, z]) => back.map(a => [x * Math.cos(a), x * Math.sin(a), z])), {closeU: true, creaseRow: [0, 1, 2, 3, 4]});
    }
  });
  return {low, inner, F, W, b};
}
