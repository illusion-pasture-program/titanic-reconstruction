// What one stands on in every room of the built ship, read from its triangles.
//
//   node fresh/crew/tools/flooring-audit.mjs [pack]      writes fresh/out/flooring-audit.json
//
// For up to 25 points in each room it lists the upward faces near the deck of
// the plan: material, part and height. From that follow holes in the floor,
// two floors in one plane, floors drawn at another height than the deck data
// and rooms with more than one floor. Things set down (chairs, rugs that are
// kinds) are not looked at. Takes a few seconds.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {roomOf, roomAt, deckZ, deckHalf, raisedAt, inside, plan} from '../../ship/plan.mjs';
import {classAt, exposed} from '../../ship/air.mjs';
import {partOf} from '../../app/bits.ts';

const name = process.argv[2] ?? 'fresh', dir = new URL(`../../../public/${name}/`, import.meta.url);
const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), raw = readFileSync(new URL('geometry.bin', dir));
const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), S = 8, nv = pack.vertices;
const f = new Float32Array(buf, 0, nv * S), dv = new DataView(buf), idx = new Uint32Array(buf, nv * 32, pack.indices);
// Material and part as vertices() in build.mjs packs them.
const partAt = i => partOf(dv.getUint32(i * 32 + 28, true)), matAt = i => dv.getUint32(i * 32 + 24, true);

const CELL = 1, cells = new Map(), key = (i, j) => i * 1000 + j + 500;
for (let t = 0; t < idx.length; t += 3) {
  const [a, b, c] = [idx[t] * S, idx[t + 1] * S, idx[t + 2] * S];
  const ux = f[b] - f[a], uy = f[b + 1] - f[a + 1], uz = f[b + 2] - f[a + 2], vx = f[c] - f[a], vy = f[c + 1] - f[a + 1], vz = f[c + 2] - f[a + 2];
  const nz = ux * vy - uy * vx, l = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, nz); if (l < 1e-9 || nz / l < .7) continue;
  const x0 = Math.min(f[a], f[b], f[c]), x1 = Math.max(f[a], f[b], f[c]), y0 = Math.min(f[a + 1], f[b + 1], f[c + 1]), y1 = Math.max(f[a + 1], f[b + 1], f[c + 1]);
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
}
function faces(x, y, lo, hi) {
  const out = [];
  for (const t of cells.get(key(Math.floor(x / CELL), Math.floor(y / CELL))) ?? []) {
    const [a, b, c] = [idx[t] * S, idx[t + 1] * S, idx[t + 2] * S], d = (f[b] - f[a]) * (f[c + 1] - f[a + 1]) - (f[b + 1] - f[a + 1]) * (f[c] - f[a]);
    const u = ((x - f[a]) * (f[c + 1] - f[a + 1]) - (y - f[a + 1]) * (f[c] - f[a])) / d, v = ((f[b] - f[a]) * (y - f[a + 1]) - (f[b + 1] - f[a + 1]) * (x - f[a])) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const z = f[a + 2] + u * (f[b + 2] - f[a + 2]) + v * (f[c + 2] - f[a + 2]); if (z < lo || z > hi) continue;
    const e = {z, part: pack.parts[partAt(idx[t])]?.id ?? '?', mat: pack.materials[matAt(idx[t])]?.name ?? '?'};
    if (!out.some(o => Math.abs(o.z - e.z) < 1e-6 && o.part === e.part && o.mat === e.mat)) out.push(e);
  }
  return out.sort((p, q) => p.z - q.z);
}
export {faces, pack};

const holesOn = {}; for (const c of plan.cuts) (holesOn[c.deck] ??= []).push(c.outline);
const out = [];
for (const r of pack.rooms) {
  const R = roomOf(r.id), [x0, y0, x1, y1] = R.box, pts = [], n = 6;
  for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
    const x = x0 + (x1 - x0) * i / n + .013, y = y0 + (y1 - y0) * j / n + .017;
    if (![[.12, 0], [-.12, 0], [0, .12], [0, -.12]].every(([a, b]) => inside(R.ring, x + a, y + b)) || (holesOn[r.d] ?? []).some(o => inside(o, x, y))) continue;
    pts.push([x, y]);
  }
  const e = {id: r.id, d: r.d, area: +R.area.toFixed(1), points: pts.length, mats: {}, parts: {}, none: 0, twin: 0, off: []};
  for (const [x, y] of pts) {
    const z = deckZ(r.d, x, 0) + raisedAt(r.d, ...R.mid), l = faces(x, y, z - .25, z + .9), near = l.filter(q => Math.abs(q.z - z) < .06), top = near.at(-1) ?? l[0];
    if (!top) { e.none++; continue; }
    e.mats[top.mat] = (e.mats[top.mat] ?? 0) + 1; e.parts[top.part] = (e.parts[top.part] ?? 0) + 1; e.off.push(top.z - z);
    if (near.some(q => q !== top && top.z - q.z < .0002 && q.mat !== top.mat)) { e.twin++; e.with = near.filter(q => q !== top).at(-1).part; }
  }
  if (e.off.length) { e.off.sort((a, b) => a - b); e.off = +e.off[e.off.length >> 1].toFixed(3); } else e.off = null;
  out.push(e);
}
// Passages and open decks: every half metre where there is no room.
const ways = {}, twins = {}, bare = {};
for (const d of ['orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat']) for (let x = -9; x < 258; x += .5) {
  const w = deckHalf(d, x) - .25; if (w < .5) continue;
  for (let y = -Math.floor(w / .5) * .5 + .013; y < w; y += .5) {
    if ((holesOn[d] ?? []).some(o => inside(o, x, y)) || roomAt(d, x, y)) continue;
    const z = deckZ(d, x, 0), l = faces(x + .007, y, z - .25, z + .3), near = l.filter(q => Math.abs(q.z - z) < .06), top = near.at(-1) ?? l[0], k = `${d} ${exposed(d, x, y) ? 'open' : classAt(d, x)} ${top?.mat ?? 'NOTHING'}`;
    ways[k] = (ways[k] ?? 0) + .25;
    if (!top) (bare[d] ??= []).push([x, +y.toFixed(1)]);
    const q = near.find(q => q !== top && top.z - q.z < .0002 && q.mat !== top.mat); if (q) { const n = `${top.part}/${top.mat} & ${q.part}/${q.mat}`; twins[n] ??= [0, x, x, y, y]; const t = twins[n]; t[0]++; t[1] = Math.min(t[1], x); t[2] = Math.max(t[2], x); t[3] = Math.min(t[3], y); t[4] = Math.max(t[4], y); }
  }
}
mkdirSync(new URL('../../out/', import.meta.url), {recursive: true});
writeFileSync(new URL('../../out/flooring-audit.json', import.meta.url), JSON.stringify(out, null, 0));
const sum = (l, g) => { const t = {}; for (const e of l) { const k = g(e); if (k == null) continue; t[k] ??= [0, 0]; t[k][0]++; t[k][1] += e.area; } return Object.entries(t).sort((a, b) => b[1][1] - a[1][1]).map(([k, v]) => `${k} ${v[0]} rooms ${v[1].toFixed(0)} m2`); };
const main = e => Object.entries(e.mats).sort((a, b) => b[1] - a[1])[0]?.[0] ?? (e.points ? 'NO FLOOR' : null);
console.log(out.length, 'rooms;', out.filter(e => !e.points).length, 'too small or all opening');
console.log('MATERIAL\n ' + sum(out, main).join('\n '));
console.log('HOLES in part of the floor:', out.filter(e => e.none && e.points > e.none).length, out.filter(e => e.none && e.points > e.none).slice(0, 40).map(e => `${e.id} ${e.none}/${e.points}`).join(', '));
console.log('NO FLOOR:', out.filter(e => e.points && e.none === e.points).map(e => `${e.id}(${e.d})`).join(', '));
console.log('TWO IN ONE PLANE:', out.filter(e => e.twin).map(e => `${e.id} ${e.twin}/${e.points} ${Object.keys(e.parts)[0]} & ${e.with}`).join('\n  '));
console.log('OFF THE DECK by over .02:', out.filter(e => e.off != null && Math.abs(e.off) > .02).map(e => `${e.id} ${e.off} ${Object.keys(e.parts)[0]}`).join('\n  '));
console.log('MORE THAN ONE MATERIAL:', out.filter(e => Object.keys(e.mats).length > 1).map(e => `${e.id} ${JSON.stringify(e.mats)}`).slice(0, 90).join('\n  '));
console.log('OUTSIDE ROOMS, m2:\n  ' + Object.entries(ways).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}`).join('\n  '));
console.log('IN ONE PLANE OUTSIDE ROOMS:\n  ' + Object.entries(twins).map(([k, t]) => `${k} ${t[0]} points x ${t[1]} to ${t[2]} y ${t[3].toFixed(1)} to ${t[4].toFixed(1)}`).join('\n  '));
console.log('NOTHING UNDERFOOT:\n  ' + Object.entries(bare).map(([d, l]) => `${d} ${l.length}: ${l.slice(0, 25).map(p => p.join()).join(' ')}`).join('\n  '));
