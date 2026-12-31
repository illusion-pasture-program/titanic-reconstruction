// Finds seats, tops and other flat faces of wood on which the grain runs in a ring: a loft or a turned
// profile measures its sheet round the rim, and on a flat face that draws a spiral (the owner's note 71,
// the wireless operator's chair). A board is sawn from a plank, so its grain runs one way.
//
//   node fresh/crew/grain-rings.mjs [pack]      (grain.mjs measures long pieces and walls)
//
// Per kind and per level: `even` is 1 where all the grain runs one way and 0 where it runs in every direction.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

export const WOOD = /mahogany|oak|teak|walnut|sycamore|satinwood|maple|birch|beech|\bash\b|elm|pine|deal|rosewood/i, LEAST = {area: .02, even: .7};
// `tri(i)` gives {v: the numbers of three corners, p: where they are, t: their places on the sheet [across the grain, along it], mat}; `n` of them.
export function rings(n, tri) {
  const by = new Map(), root = new Map(), find = v => { while (root.has(v) && root.get(v) !== v) v = root.get(v); return v; }; // faces that share a corner are one board: a frame of rails has grain both ways and is right
  const flat = ({p: [a, b, c]}) => { const e = b.map((v, k) => v - a[k]), f = c.map((v, k) => v - a[k]), z = e[0] * f[1] - e[1] * f[0], l = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], z); return l > 1e-9 && Math.abs(z) / l > .94; };
  for (let i = 0; i < n; i++) { const q = tri(i); if (WOOD.test(q.mat) && flat(q)) for (const v of q.v) { const r = find(q.v[0]), o = find(v); root.set(r, r); if (o !== r) root.set(o, r); } }
  for (let i = 0; i < n; i++) {
    const {p: [a, b, c], t: [s, t, u], mat, v: [corner]} = tri(i); if (!WOOD.test(mat)) continue;
    const e = b.map((v, k) => v - a[k]), f = c.map((v, k) => v - a[k]), z = e[0] * f[1] - e[1] * f[0], l = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], z); if (l < 1e-9 || Math.abs(z) / l < .94) continue;
    const du = t[0] - s[0], dv = t[1] - s[1], eu = u[0] - s[0], ev = u[1] - s[1], det = du * ev - dv * eu; if (Math.abs(det) < 1e-12) continue;
    // The way on the face that leaves the first of the two where it is: along the grain.
    const x = (-eu * e[0] + du * f[0]) / det, y = (-eu * e[1] + du * f[1]) / det, w = 2 * Math.atan2(y, x), key = find(corner), m = by.get(key) ?? by.set(key, {mat, z: a[2], area: 0, c: 0, s: 0}).get(key), A = l / 2; m.area += A; m.c += A * Math.cos(w); m.s += A * Math.sin(w);
  }
  return [...by.values()].map(m => ({...m, even: Math.hypot(m.c, m.s) / m.area})).filter(m => m.area > LEAST.area && m.even < LEAST.even);
}
export function inPack(name) {
  const at = f => new URL(`../../public/${name}/${f}`, import.meta.url), pack = JSON.parse(readFileSync(at('ship.json'), 'utf8')), b = readFileSync(at('kinds.bin')), kb = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), F = new Float32Array(kb, 0, pack.kinds.vertices * 8), U = new Uint32Array(kb, 0, pack.kinds.vertices * 8), I = new Uint32Array(kb, pack.kinds.vertices * 32, pack.kinds.indices), stood = new Map(), out = [];
  for (const g of pack.stands) stood.set(g.kind, (stood.get(g.kind) ?? 0) + g.count);
  for (const [kind, k] of Object.entries(pack.kinds.list)) { const ids = k.ranges.flatMap(r => Array.from({length: r.count / 3}, (_, i) => r.from + i * 3)); for (const m of rings(ids.length, i => { const v = [0, 1, 2].map(j => I[ids[i] + j] * 8); return {v, p: v.map(o => [F[o], F[o + 1], F[o + 2]]), t: v.map(o => [F[o + 4], F[o + 5]]), mat: pack.materials[U[v[0] + 6] & 0xffff]?.name ?? ''}; })) out.push({kind, n: stood.get(kind) ?? 0, ...m}); }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const l = inPack(process.argv[2] ?? 'fresh-v7').sort((a, b) => b.n - a.n); for (const m of l) console.log(String(m.n).padStart(5), m.even.toFixed(2), m.area.toFixed(3) + ' m2', 'z ' + m.z.toFixed(2), m.kind, m.mat); console.log(`${new Set(l.map(m => m.kind)).size} kinds, ${l.reduce((s, m) => s + m.n, 0)} faces`);
}
