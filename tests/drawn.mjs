// What the page draws of a ship in the making, from one place: forms chosen by
// fresh/app/forms.ts itself, things out of view left out, as in the page.
// Parts have one form only and are counted whole, as though none were hidden,
// so the sum is never below what the page draws.
import {Forms} from '../fresh/app/forms.ts';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => a.map(v => v / Math.hypot(...a));

// The same camera as cameraFor() of renderer.ts: `fov`, or `focal`, `size` and
// `crop` of a photograph; on a screen w by h.
export function camera({eye, forward, target, up = [0, 0, 1], fov = 60, focal, size, crop}, w = 1920, h = 1080) {
  const f = unit(forward ?? target.map((v, i) => v - eye[i])), r = unit(cross(f, up)), u = cross(r, f);
  const view = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1];
  const lens = (l, q, b, t) => { const m = new Array(16).fill(0); m[0] = 2 / (q - l); m[5] = 2 / (t - b); m[8] = (q + l) / (q - l); m[9] = (t + b) / (t - b); m[11] = -1; m[14] = .05; return m; };
  if (focal) { const [W, H] = size, [x, y, cw, ch] = crop ?? [0, 0, W, H]; return {eye, view, proj: lens((x - W / 2) / focal, (x + cw - W / 2) / focal, (H / 2 - y - ch) / focal, (H / 2 - y) / focal), focal: focal * w / cw}; }
  const t = Math.tan(fov * Math.PI / 360), a = t * w / h; return {eye, view, proj: lens(-a, a, -t, t), focal: h / 2 / t};
}

// Of a Ship: a function that says for a camera how many triangles are drawn.
export function counter(s, parts = s.parts) {
  const recs = new Map(s.kinds.parts.filter(p => p.kind).map(p => [p.kind, p])), tris = k => (recs.get(k).to - recs.get(k).from) / 3;
  const list = Object.fromEntries([...recs].map(([k, r]) => [k, {lo: r.lo, hi: r.hi, forms: r.forms, sweep: r.sweep}]));
  const placed = [...s.placed].sort((a, b) => a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0), at = new Float32Array(placed.length * 20), stands = [];
  placed.forEach((p, i) => { at.set([...p.p, p.turn ?? 0, ...(p.scale ?? [1, 1, 1])], i * 20); if (stands.at(-1)?.kind === p.kind) stands.at(-1).count++; else stands.push({kind: p.kind, first: i, count: 1}); });
  const F = new Forms({kinds: {list}}, at.buffer), own = parts.reduce((t, p) => t + (p.to - p.from) / 3, 0);
  return cam => {
    const by = new Map(); for (const r of F.pick(stands, cam, true)) { const o = by.get(r.kind) ?? {n: 0, tris: 0}; o.n += r.count; o.tris += r.count * tris(r.kind); by.set(r.kind, o); }
    return {all: own + [...by.values()].reduce((t, o) => t + o.tris, 0), own, by};
  };
}

// Where a person can stand: a net of points, closer round the things in `close`,
// but not within `free` of the outline of anything `set` down ({p, ring}).
export function standing(net, close, set, foot, free = .3) {
  const near = close.flatMap(f => range2(f.ring).flatMap(([x, y]) => [-.45, 0, .45].flatMap(a => [-.45, 0, .45].map(b => [x + a, y + b]))));
  const inBox = ([x, y], f) => { const xs = f.ring.map(p => p[0]), ys = f.ring.map(p => p[1]); return x > Math.min(...xs) - free && x < Math.max(...xs) + free && y > Math.min(...ys) - free && y < Math.max(...ys) + free; };
  return [...net, ...near].filter(p => !set.some(f => inBox(p, f))).map(([x, y]) => [x, y, foot(x, y) + 1.65]);
}
const range2 = ring => ring.map((p, i) => p.map((v, k) => (v + ring[(i + 1) % ring.length][k]) / 2));

// The worst places to stand: every `step` metres and every 30 degrees, no two
// nearer to each other than `apart`.
export function worst(count, eyes, {many = 5, apart = 12} = {}) {
  const all = eyes.map(eye => { let best = null; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, c = {eye, forward: [Math.cos(a), Math.sin(a), -.12]}, n = count(camera(c)); if (!best || n.all > best.all) best = {eye, way: k * 30, ...n}; } return best; }).sort((a, b) => b.all - a.all), out = [];
  for (const p of all) if (out.length < many && !out.some(q => Math.hypot(q.eye[0] - p.eye[0], q.eye[1] - p.eye[1]) < apart)) out.push(p);
  return out;
}
