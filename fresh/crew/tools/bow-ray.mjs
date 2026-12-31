// From a point in a photograph to a place on the ship, and back, by the cameras of compare.json.
//
//   node fresh/crew/tools/bow-ray.mjs <pair> shell|x=<v>|y=<v>|z=<v> <px,py> ...
//
// `shell` is the ship's side on the near side. Prints x, y, z.
import {pairs} from '../compare.mjs';
import {half} from '../../ship/sheets.mjs';

const dot = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
const axes = c => { const f = unit(c.forward), r = unit(cross(f, c.up)); return {f, r, u: cross(r, f), F: c.focal, m: [c.size[0] / 2, c.size[1] / 2], eye: c.eye}; };
export const camera = id => axes(pairs().find(p => p.id === id).camera);
export const ray = ({f, r, u, F, m}, [px, py]) => unit(f.map((v, i) => v + r[i] * (px - m[0]) / F - u[i] * (py - m[1]) / F));
export const project = ({f, r, u, F, m, eye}, p) => { const d = p.map((v, i) => v - eye[i]), w = dot(d, f); return [m[0] + F * dot(d, r) / w, m[1] - F * dot(d, u) / w]; };
export const onPlane = (c, px, axis, v) => { const d = ray(c, px), t = (v - c.eye[axis]) / d[axis]; return c.eye.map((e, i) => e + t * d[i]); };
export function onShell(c, px) {
  const d = ray(c, px), side = Math.sign(c.eye[1]), at = t => c.eye.map((e, i) => e + t * d[i]), out = t => { const p = at(t); return side * p[1] - (p[0] > 259.9 || p[0] < -9 ? -9 : half(p[0], p[2])); };
  let a = 0; while (out(a + .5) > 0) { a += .5; if (a > 700) return null; }
  let b = a + .5; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; out(m) > 0 ? a = m : b = m; } return at(a);
}
// The place nearest to two rays, and how far they pass each other.
export function meet(c1, p1, c2, p2) {
  const a = ray(c1, p1), b = ray(c2, p2), w = c1.eye.map((v, i) => v - c2.eye[i]), ab = dot(a, b), k = 1 - ab * ab, s = (ab * dot(b, w) - dot(a, w)) / k, t = (dot(b, w) - ab * dot(a, w)) / k, P = c1.eye.map((v, i) => v + s * a[i]), Q = c2.eye.map((v, i) => v + t * b[i]);
  return {at: P.map((v, i) => (v + Q[i]) / 2), gap: Math.hypot(...P.map((v, i) => v - Q[i]))};
}
if (import.meta.url.endsWith('/' + (process.argv[1] ?? '').replaceAll('\\', '/').split('/').at(-1))) {
  const [id, where, ...list] = process.argv.slice(2), c = camera(id);
  for (const t of list) { const px = t.split(',').map(Number), p = where === 'shell' ? onShell(c, px) : onPlane(c, px, 'xyz'.indexOf(where[0]), +where.slice(2)); console.log(t.padEnd(16), p ? p.map(v => v.toFixed(3)).join('  ') : 'misses'); }
}
