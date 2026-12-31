// Does a cable of a lit sign lie on something, or does it hang free in the hall?
//
//   node --max-old-space-size=8000 fresh/crew/tools/signs-hang.mjs <pack> [part of an id]     FRESH_SIGNS=<folder>: a trial
//
// Every .05 m of what is drawn is measured to the nearest metal or wood of a built ship: ceiling, beam,
// wall, cornice. Other pipes and cables, and the signs themselves, do not count as a hold. Free is what
// is more than its own half height and 3 cm away. For the maker of the ways (signs-wires.mjs) and the
// test (tests/fresh-signs.test.js).
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {partOf} from '../../app/bits.ts';

export const FREE = .03, CASE = .02 /* half the breadth of the casing */;
const RUNS = /^signs\/|\b(pipes?|ducts?|cables?|wires?|trunks?|tray|leads?|lamps?)\b/i;
// Distance from p to the triangle a, b, c.
export function toTriangle(p, a, b, c) {
  const s = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], t = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const ab = s(b, a), ac = s(c, a), ap = s(p, a), d1 = t(ab, ap), d2 = t(ac, ap), to = (k, l) => Math.hypot(...p.map((v, i) => v - a[i] - k * ab[i] - l * ac[i]));
  if (d1 <= 0 && d2 <= 0) return to(0, 0); const bp = s(p, b), d3 = t(ab, bp), d4 = t(ac, bp); if (d3 >= 0 && d4 <= d3) return to(1, 0);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return to(d1 / (d1 - d3), 0); const cp = s(p, c), d5 = t(ab, cp), d6 = t(ac, cp); if (d6 >= 0 && d5 <= d6) return to(0, 1);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return to(0, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return to(1 - w, w); } const n = 1 / (va + vb + vc); return to(vb * n, vc * n);
}
// The solid surfaces of a built ship in cells of a quarter of a metre, only about the points asked for.
// `whole`: everything in the box round each line, for a search that does not know its way yet.
const read = new Map();
function load(name) {
  if (read.has(name)) return read.get(name); const dir = new URL(`../../../public/${name}/`, import.meta.url), pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), b = readFileSync(new URL('geometry.bin', dir)), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const q = {pack, F: new Float32Array(buf, 0, pack.vertices * 8), U: new Uint32Array(buf, 0, pack.vertices * 8), I: new Uint32Array(buf, pack.vertices * 32, pack.indices)}; read.set(name, q); return q;
}
// The same from the ship while the code builds her, without a pack: give `each` to assemble (ship/modules.mjs).
export function growing(lines, far = .4) {
  const G = grid(lines, far, false), v = new Array(3); let mats = [];
  const each = (s, names) => { mats = names; const P = s.pos, I = s.idx, hold = s.parts.map(p => !RUNS.test(p.id) && !(p.net?.length)); for (let i = 0; i < I.length; i += 3) { if (!hold[s.vpart[I[i]]]) continue; for (let k = 0; k < 3; k++) { const o = I[i + k] * 3; v[k] = [P[o], P[o + 1], P[o + 2]]; } G.take({part: s.parts[s.vpart[I[i]]].id, mat: '', a: [v[0], v[1], v[2]]}); } };
  return {each, near: G.near, get count() { return G.cell.size; }};
}
export function surfaces(name, lines, far = .4, {whole = false} = {}) {
  const {pack, F, U, I} = load(name), G = grid(lines, far, whole), hold = pack.parts.map(p => !RUNS.test(p.id) && !(p.net?.length));
  for (const g of pack.groups) { if (g.glass || !G.boxes.some(q => [0, 1, 2].every(k => g.lo[k] < q[k * 2 + 1] && g.hi[k] > q[k * 2]))) continue;
    for (let i = g.from; i < g.from + g.count; i += 3) { const v = [I[i] * 8, I[i + 1] * 8, I[i + 2] * 8], part = partOf(U[v[0] + 7]); if (hold[part]) G.take({part: pack.parts[part].id, mat: pack.materials[U[v[0] + 6]]?.name, a: v.map(o => [F[o], F[o + 1], F[o + 2]])}); } }
  return {pack, near: G.near, cells: G.cell.size};
}
function grid(lines, far, whole) {
  const C = .25, key = (x, y, z) => (Math.floor(x / C) + 100) * 4e6 + (Math.floor(y / C) + 200) * 2000 + Math.floor(z / C) + 40;
  const want = new Set(), R = Math.ceil(far / C); if (!whole) for (const L of lines) for (let i = 1; i < L.length; i++) { const n = Math.ceil(Math.hypot(...L[i].map((v, k) => v - L[i - 1][k])) / .2) || 1; for (let j = 0; j <= n; j++) { const p = L[i - 1].map((v, k) => v + (L[i][k] - v) * j / n); for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) want.add(key(p[0] + x * C, p[1] + y * C, p[2] + z * C)); } }
  const boxes = lines.map(L => [0, 1, 2].flatMap(k => [Math.min(...L.map(p => p[k])) - far, Math.max(...L.map(p => p[k])) + far])), cell = new Map();
  const take = T => { const [a, b, c] = T.a, lo = [0, 1, 2].map(k => Math.min(a[k], b[k], c[k])), hi = [0, 1, 2].map(k => Math.max(a[k], b[k], c[k]));
    for (const q of boxes) if (lo[0] < q[1] && hi[0] > q[0] && lo[1] < q[3] && hi[1] > q[2] && lo[2] < q[5] && hi[2] > q[4]) for (let x = Math.max(lo[0], q[0]); ; x += C) { const X = Math.min(x, hi[0], q[1]); for (let y = Math.max(lo[1], q[2]); ; y += C) { const Y = Math.min(y, hi[1], q[3]); for (let z = Math.max(lo[2], q[4]); ; z += C) { const Z = Math.min(z, hi[2], q[5]), k = key(X, Y, Z); if (whole || want.has(k)) { const l = cell.get(k) ?? cell.set(k, []).get(k); if (l.at(-1) !== T) l.push(T); } if (Z !== z || z === hi[2]) break; } if (Y !== y || y === hi[1]) break; } if (X !== x || x === hi[0]) break; } };
  const near = (p, far1 = far) => { let best = {far: Infinity}; const r = Math.ceil(far1 / C), seen = new Set(); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) for (const T of cell.get(key(p[0] + x * C, p[1] + y * C, p[2] + z * C)) ?? []) { if (seen.has(T)) continue; seen.add(T); const d = toTriangle(p, ...T.a); if (d < best.far) best = {far: d, part: T.part, mat: T.mat}; } return best; };
  return {boxes, cell, take, near};
}
// The free stretches of a drawn line: [{from, to, long, off, at}]. The last .25 m before the stem goes over to it.
// `up`: a casing that stands that high over its cable, up to the panel between two beams.
export const upTo = (p, near, most = .30) => { for (let h = 0; h <= most + 1e-6; h += .02) if (near([p[0], p[1], p[2] + h], .12).far < .025) return h; return Infinity; };
export function free(line, half, near0, {end = .25, up = 0} = {}) {
  const near = up ? p => { let b = near0(p); for (let h = .04; h <= up + .03 && b.far > half + FREE; h += .04) { const q = near0([p[0], p[1], p[2] + Math.min(h, up)]); if (q.far < b.far) b = q; } return b; } : near0;
  const P = [], out = []; for (let i = 1; i < line.length; i++) { const l = Math.hypot(...line[i].map((v, k) => v - line[i - 1][k])), n = Math.ceil(l / .05) || 1; for (let j = i === 1 ? 0 : 1; j <= n; j++) P.push(line[i - 1].map((v, k) => v + (line[i][k] - v) * j / n)); }
  let s = 0, now = null; const long = P.reduce((n, p, i) => n + (i ? Math.hypot(...p.map((v, k) => v - P[i - 1][k])) : 0), 0);
  P.forEach((p, i) => { if (i) s += Math.hypot(...p.map((v, k) => v - P[i - 1][k])); const q = near(p), bad = q.far > half + FREE && s < long - end; if (bad) { now ??= {from: s, to: s, off: 0, a: p}; now.to = s; now.b = p; if (Math.min(q.far, 9) > now.off) { now.off = Math.min(q.far, 9); now.at = p; } } if ((!bad || i === P.length - 1) && now) { out.push(now); now = null; } });
  return out.map(q => ({...q, long: q.to - q.from})).filter(q => q.long > .1);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {leads} = await import('../../ship/trades/signs.mjs'), {listOf} = await import('../../ship/networks.mjs'), [pack = 'fresh-v6', only] = process.argv.slice(2).filter((a, i, A) => a[0] !== '-' && A[i - 1] !== '--clad');
  const L = leads(listOf).filter(q => !only || q.id.includes(only)), S = surfaces(pack, L.map(q => q.line)), f = p => p.map(v => v.toFixed(2)).join(' '); let n = 0, m = 0;
  // --clad <list>: writes to each cased leg the wood it lies on, so that the casing is grained like it.
  const list = process.argv[process.argv.indexOf('--clad') + 1]; if (process.argv.includes('--clad')) {
    const J = JSON.parse(readFileSync(list, 'utf8')); let n = 0;
    for (const e of J.entries) if (e.path && e.cased) { const clad = {}; for (const i of e.cased) { const a = e.path[i], b = e.path[i + 1], votes = {}; for (const t of [.2, .4, .6, .8]) { const m = S.near(a.map((v, k) => v + (b[k] - v) * t), .1).mat ?? ''; votes[m] = (votes[m] ?? 0) + 1; } const m = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0]; if (/oak|teak|mahog|walnut|pine|sycamore|satinwood/i.test(m)) { clad[i] = m; n++; } } if (Object.keys(clad).length) e.clad = clad; else delete e.clad;
      // A level leg that hangs under the beams has a casing up to the panel, as those of the cabins have (ship/cable-casing.mjs).
      const tall = {}; for (const i of e.cased) { const a = e.path[i], b = e.path[i + 1], l = Math.hypot(...b.map((v, k) => v - a[k])); if (Math.abs(b[2] - a[2]) > .06 * l || !free([a, b], CASE, S.near, {end: 0}).length) continue; const n = Math.ceil(l / .1), H = Array.from({length: n + 1}, (_, m) => upTo(a.map((v, k) => v + (b[k] - v) * m / n), S.near)).filter(Number.isFinite); if (H.length) tall[i] = +Math.max(...H).toFixed(3); } if (Object.keys(tall).length) e.tall = tall; else delete e.tall; }
    writeFileSync(list, JSON.stringify(J, null, 1)); console.log(`${n} legs on wood`);
  }
  for (const q of L) { const F = free(q.line, q.cased ? CASE : .007, S.near, {up: q.up, end: q.last ? .25 : 0}); if (!F.length) continue; n++; for (const w of F) { m += w.long; console.log(`${q.id}${q.cased ? '' : ' (bare)'}: ${w.long.toFixed(2)} m free, up to ${w.off >= 9 ? 'over .40' : w.off.toFixed(2)}, ${f(w.a)} to ${f(w.b)}`); } }
  console.log(`${L.length} cables, ${n} with a free stretch, ${m.toFixed(1)} m`);
}
