// Finds where the parts of a built ship do not fit together.
//
//   node fresh/crew/clash.mjs [pack] [filters]     pack is a folder of public/, by default fresh
//
//   --check cross,float,door,way,gap,flat,short,end   some of the checks (all of them by default)
//   --deck E    --box x0,y0,z0,x1,y1,z1            where to look
//   --room text                                    rooms whose id or name holds this
//   --part machinery-er,second/                    faults that touch a part or kind so named
//   --over fresh                                   lay the pack, a draft, over this one: its modules take the place of theirs
//   --min 2     --limit 60     --all               least weight, lines shown, every single fault
//   --json file                                    write everything found
//   --threads 4     --times                        side by side, never more than four; time of each part
//   --runs regex                                   part ids that name a pipe or cable, instead of the usual words
//   --systems name                                 check `fit` of the hidden runs in fresh/out/systems/<name>.json,
//                                                  or `drafts`: those in fresh/crew/runs. --by role,role keeps what touches a trade
//
//   cross  things that pass through each other, or through a wall, floor or ceiling
//   float  things that touch nothing that is held up
//   door   leaves that meet something before they are open
//   way    doorways with something standing in them
//   gap    slits beside walls, floors and ceilings, and rooms with a piece of floor or ceiling missing
//   flat   two faces in one plane, which flicker: of two materials, or of one in different light
//   short  columns, capitals, posts and beams that end short of what they carry or stand on
//   end    pipes, ducts and cables that stop in the air
//   fit    hidden runs: against each other, steel, the ship, doors, stairs, rooms and heads (only with --systems)
//
// Weights: 3 wrong or in the way, 2 plain to see, 1 trifle. The method, the
// tolerances and how far to trust each check are in briefs/clash.md.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {leafOf, partOf} from '../app/bits.ts';
import {Doors} from '../app/doors.ts';
import {Solid} from '../app/solid.ts';
import {against, alone, between, siteOf, told} from './clash-fit.mjs';
import {join, readDrafts, readSystems} from './clash-runs.mjs';
import {flats, shorts} from './clash-flat.mjs';

export const CHECKS = ['cross', 'float', 'door', 'way', 'gap', 'flat', 'short', 'end'];
export const TOL = {
  touch: .012,   // closer than this counts as touching
  deep: .03,     // things may sink this far into each other, as feet into a carpet or a rail into its post
  hidden: .12,   // and this far into a wall or floor where no one can see it
  set: .06,      // a thing sunk less than this into a deck or ceiling is set into it
  skirt: .08,    // furniture may sink this far into the edge of a wall's own mouldings
  slit: .004,    // narrowest slit looked for
  wide: .16,     // a wider opening is taken as meant, unless nothing lies behind it
  past: .15,     // how far beyond the edge one must see for it to be a slit
  swing: 76,    // degrees a leaf must be able to turn
  way: .5,       // least clear width of a doorway
  end: .03,      // a pipe's end this near to something is joined to it
};
const SOFT = /ivy|palm|flower|growth|spray|bud$|carmine$|plant|lump|coal$|curtain|drape|portiere|flag|ensign|cloth|foliage|posy|\/bay$/i;
const RUN = /pipe|duct|cable|conduit|mains\b|wiring|wires|steam|exhaust|drain|soil|waste|scupper|trunking|supply|circuit/i;
const LET_IN = /door|window|light|port-|bulkhead$|gate|lattice|grille|ventilator/i; // made to stand in a hole in a wall
const S = 8, SPOT = 20, EPS = 1e-9;
const f2 = v => v.toFixed(2), hyp = Math.hypot;

// --- the pack -----------------------------------------------------------------
export function load(name, shared = false) {
  const dir = new URL(`../../public/${name}/`, import.meta.url);
  const read = n => { const u = new URL(n, dir); if (!existsSync(u)) return new ArrayBuffer(0); const b = readFileSync(u); if (!shared) return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); const s = new SharedArrayBuffer(b.byteLength); new Uint8Array(s).set(b); return s; };
  if (!existsSync(new URL('ship.json', dir))) throw Error(`There is no built ship in public/${name}`);
  return {name, pack: JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), geometry: read('geometry.bin'), kinds: read('kinds.bin'), spots: read('spots.bin'), light: read('light.bin')};
}
// One pack to look at. `drop` names modules that another pack replaces.
function model(files, drop = new Set()) {
  const {pack, geometry, kinds, spots} = files;
  const mesh = (b, nv, ni) => ({f: new Float32Array(b, 0, nv * S), u: new Uint32Array(b, 0, nv * S), n: new Int8Array(b, 0, nv * 32), i: new Uint32Array(b, nv * 32, ni)});
  const gone = Uint8Array.from(pack.parts, p => drop.has(p.id.split('/')[0]) ? 1 : 0);
  // What is not there by day: the open boats and coils of the night (ship/launch.mjs, #2072).
  const later = new Set((pack.worked ?? []).filter(([, did]) => ['night', 'coil'].includes(did[0]?.launch?.what)).map(([n]) => n));
  return {files, pack, gone, later, light: files.light?.byteLength >= pack.vertices * 8 ? new Uint8Array(files.light) : null, ship: mesh(geometry, pack.vertices, pack.indices), things: pack.placed ? mesh(kinds, pack.kinds.vertices, pack.kinds.indices) : null, s: new Float32Array(spots), su: new Uint32Array(spots), spots,
    clear: Uint8Array.from(pack.materials, m => m.kind === 'glass' ? 1 : 0), shapes: new Map()};
}

// --- small geometry -------------------------------------------------------------
// Nearest distance between two triangles given as nine numbers each.
export function pointTri(px, py, pz, T, o) {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az, wx = px - ax, wy = py - ay, wz = pz - az;
  const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, D = uu * vv - uv * uv;
  if (D > 1e-18) { const s = (vv * wu - uv * wv) / D, t = (uu * wv - uv * wu) / D; if (s >= 0 && t >= 0 && s + t <= 1) return hyp(wx - ux * s - vx * t, wy - uy * s - vy * t, wz - uz * s - vz * t); }
  let best = 1e9; // else the nearest edge
  for (let k = 0; k < 3; k++) { const a = o + k * 3, b = o + (k + 1) % 3 * 3, ex = T[b] - T[a], ey = T[b + 1] - T[a + 1], ez = T[b + 2] - T[a + 2], l = ex * ex + ey * ey + ez * ez, q = l > 0 ? Math.max(0, Math.min(1, ((px - T[a]) * ex + (py - T[a + 1]) * ey + (pz - T[a + 2]) * ez) / l)) : 0; best = Math.min(best, hyp(px - T[a] - ex * q, py - T[a + 1] - ey * q, pz - T[a + 2] - ez * q)); }
  return best;
}
export function edgeEdge(A, a, b, B, c, d) {
  const ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2], vx = B[d] - B[c], vy = B[d + 1] - B[c + 1], vz = B[d + 2] - B[c + 2], wx = A[a] - B[c], wy = A[a + 1] - B[c + 1], wz = A[a + 2] - B[c + 2];
  const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, uw = ux * wx + uy * wy + uz * wz, vw = vx * wx + vy * wy + vz * wz, D = uu * vv - uv * uv; if (uu < 1e-14 || vv < 1e-14) return 1e9;
  let s = D > 1e-16 ? Math.max(0, Math.min(1, (uv * vw - vv * uw) / D)) : 0, t = (uv * s + vw) / vv;
  if (t < 0 || t > 1) { t = Math.max(0, Math.min(1, t)); s = Math.max(0, Math.min(1, (uv * t - uw) / uu)); }
  return hyp(wx + ux * s - vx * t, wy + uy * s - vy * t, wz + uz * s - vz * t);
}
export function triGap(A, a, B, b, enough = 0) {
  let g = 1e9;
  for (let k = 0; k < 3; k++) { g = Math.min(g, pointTri(A[a + k * 3], A[a + k * 3 + 1], A[a + k * 3 + 2], B, b), pointTri(B[b + k * 3], B[b + k * 3 + 1], B[b + k * 3 + 2], A, a)); if (g <= enough) return g; }
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { g = Math.min(g, edgeEdge(A, a + k * 3, a + (k + 1) % 3 * 3, B, b + j * 3, b + (j + 1) % 3 * 3)); if (g <= enough) return g; }
  return triCross(A, a, B, b, 0) ? 0 : g;
}
// Points where the edges of one triangle go through the other, or null. Both
// must reach at least `least` to either side of the other's plane.
const NA = new Float64Array(4), NB = new Float64Array(4), DA = new Float64Array(3), DB = new Float64Array(3);
function plane(T, o, N) {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az;
  let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = hyp(x, y, z); if (l < 1e-12) return false; x /= l; y /= l; z /= l; N[0] = x; N[1] = y; N[2] = z; N[3] = x * ax + y * ay + z * az; return true;
}
export function triCross(A, a, B, b, least) {
  if (!plane(B, b, NB)) return null;
  let lo = 1e9, hi = -1e9;
  for (let k = 0; k < 3; k++) { const d = DA[k] = A[a + k * 3] * NB[0] + A[a + k * 3 + 1] * NB[1] + A[a + k * 3 + 2] * NB[2] - NB[3]; if (d < lo) lo = d; if (d > hi) hi = d; }
  if (lo > -least || hi < least || lo === 0 && hi === 0) return null;
  if (!plane(A, a, NA)) return null; lo = 1e9; hi = -1e9;
  for (let k = 0; k < 3; k++) { const d = DB[k] = B[b + k * 3] * NA[0] + B[b + k * 3 + 1] * NA[1] + B[b + k * 3 + 2] * NA[2] - NA[3]; if (d < lo) lo = d; if (d > hi) hi = d; }
  if (lo > -least || hi < least) return null;
  let out = null;
  const edges = (P, p, D, Q, q) => { for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; if (D[k] * D[j] > 0 || D[k] === D[j]) continue; const t = D[k] / (D[k] - D[j]), x = P[p + k * 3] + (P[p + j * 3] - P[p + k * 3]) * t, y = P[p + k * 3 + 1] + (P[p + j * 3 + 1] - P[p + k * 3 + 1]) * t, z = P[p + k * 3 + 2] + (P[p + j * 3 + 2] - P[p + k * 3 + 2]) * t; if (within(x, y, z, Q, q)) (out ??= []).push(x, y, z); } };
  edges(A, a, DA, B, b); edges(B, b, DB, A, a);
  return out;
}
function within(px, py, pz, T, o) {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az, wx = px - ax, wy = py - ay, wz = pz - az;
  const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, D = uu * vv - uv * uv; if (D < 1e-18) return false;
  const s = (vv * wu - uv * wv) / D, t = (uu * wv - uv * wu) / D; return s >= -1e-6 && t >= -1e-6 && s + t <= 1 + 1e-6;
}
// Area two triangles of one plane have in common, and its middle.
function overlap(A, a, B, b, n) {
  const k = Math.abs(n[0]) > Math.abs(n[1]) ? Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2 : Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2, u = (k + 1) % 3, v = (k + 2) % 3;
  let poly = [0, 3, 6].map(i => [A[a + i + u], A[a + i + v]]); const c = [0, 3, 6].map(i => [B[b + i + u], B[b + i + v]]);
  const area = r => { let s = 0; for (let i = 0; i < r.length; i++) { const q = r[(i + 1) % r.length]; s += r[i][0] * q[1] - q[0] * r[i][1]; } return s / 2; };
  if (area(c) < 0) c.reverse();
  for (let i = 0; i < 3 && poly.length; i++) { const p = c[i], q = c[(i + 1) % 3], side = r => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), out = []; for (let j = 0; j < poly.length; j++) { const r = poly[j], t = poly[(j + 1) % poly.length], d = side(r), e = side(t); if (d >= 0) out.push(r); if (d > 0 && e < 0 || d < 0 && e > 0) { const w = d / (d - e); out.push([r[0] + (t[0] - r[0]) * w, r[1] + (t[1] - r[1]) * w]); } } poly = out; }
  if (poly.length < 3) return null; const s = Math.abs(area(poly)) / Math.abs(n[k]); if (s < 1e-7) return null;
  const m = [0, 0, 0]; m[u] = poly.reduce((q, p) => q + p[0], 0) / poly.length; m[v] = poly.reduce((q, p) => q + p[1], 0) / poly.length; m[k] = (n[0] * A[a] + n[1] * A[a + 1] + n[2] * A[a + 2] - n[u] * m[u] - n[v] * m[v]) / n[k];
  return {area: s, at: m};
}

// --- triangles in a tree of boxes -------------------------------------------------
class Tree {
  constructor(T, n) {
    this.T = T; const O = this.order = new Uint32Array(n), C = [0, 1, 2].map(() => new Float32Array(n)); this.n = n;
    for (let i = 0; i < n; i++) { O[i] = i; for (let k = 0; k < 3; k++) C[k][i] = T[i * 9 + k] + T[i * 9 + 3 + k] + T[i * 9 + 6 + k]; }
    const most = Math.max(1, 4 * Math.ceil(n / 4) + 8), B = this.box = new Float32Array(most * 6), L = this.link = new Int32Array(most), N = this.count = new Int32Array(most); let used = 1; const todo = [[0, 0, n]];
    while (todo.length) {
      const [at, from, to] = todo.pop(), w = at * 6; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, c0 = 1e9, c1 = 1e9, c2 = 1e9, d0 = -1e9, d1 = -1e9, d2 = -1e9;
      for (let i = from; i < to; i++) {
        const t = O[i], o = t * 9; for (let k = 0; k < 9; k += 3) { const x = T[o + k], y = T[o + k + 1], z = T[o + k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        const a = C[0][t], b = C[1][t], c = C[2][t]; if (a < c0) c0 = a; if (a > d0) d0 = a; if (b < c1) c1 = b; if (b > d1) d1 = b; if (c < c2) c2 = c; if (c > d2) d2 = c;
      }
      B[w] = x0; B[w + 1] = y0; B[w + 2] = z0; B[w + 3] = x1; B[w + 4] = y1; B[w + 5] = z1;
      if (to - from <= 6) { L[at] = from; N[at] = to - from; continue; }
      const e = [d0 - c0, d1 - c1, d2 - c2], k = e[0] > e[1] ? e[0] > e[2] ? 0 : 2 : e[1] > e[2] ? 1 : 2, K = C[k], m = (from + to) >> 1; let lo = from, hi = to - 1;
      while (lo < hi) { const p = K[O[(lo + hi) >> 1]]; let i = lo, j = hi; while (i <= j) { while (K[O[i]] < p) i++; while (K[O[j]] > p) j--; if (i <= j) { const t = O[i]; O[i] = O[j]; O[j] = t; i++; j--; } } if (m <= j) hi = j; else if (m >= i) lo = i; else break; }
      L[at] = used; N[at] = 0; todo.push([used, from, m], [used + 1, m, to]); used += 2;
    }
    this.stack = new Int32Array(256); this.hit = -1; this.back = false;
  }
  // Calls `f` with every triangle whose box may meet this one. `f` may return true to stop.
  near(x0, y0, z0, x1, y1, z1, f) {
    if (!this.n) return; const B = this.box, L = this.link, N = this.count, O = this.order, T = this.T, st = new Int32Array(96); let p = 0; st[p++] = 0;
    while (p) {
      const a = st[--p], w = a * 6; if (B[w] > x1 || B[w + 3] < x0 || B[w + 1] > y1 || B[w + 4] < y0 || B[w + 2] > z1 || B[w + 5] < z0) continue;
      if (!N[a]) { st[p++] = L[a]; st[p++] = L[a] + 1; continue; }
      for (let i = L[a], e = i + N[a]; i < e; i++) {
        const o = O[i] * 9;
        if (T[o] > x1 && T[o + 3] > x1 && T[o + 6] > x1 || T[o] < x0 && T[o + 3] < x0 && T[o + 6] < x0 || T[o + 1] > y1 && T[o + 4] > y1 && T[o + 7] > y1 || T[o + 1] < y0 && T[o + 4] < y0 && T[o + 7] < y0 || T[o + 2] > z1 && T[o + 5] > z1 && T[o + 8] > z1 || T[o + 2] < z0 && T[o + 5] < z0 && T[o + 8] < z0) continue;
        if (f(O[i])) return;
      }
    }
  }
  // Distance to the first triangle for which `ok` holds, or Infinity. The
  // triangle is left in `hit`.
  cast(ox, oy, oz, dx, dy, dz, far, ok) {
    this.hit = -1; if (!this.n) return Infinity; const B = this.box, L = this.link, N = this.count, O = this.order, T = this.T, st = this.stack, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let best = far, p = 0;
    const enter = a => { const w = a * 6; let u = (B[w] - ox) * ix, v = (B[w + 3] - ox) * ix, lo = Math.min(u, v), hi = Math.max(u, v); u = (B[w + 1] - oy) * iy; v = (B[w + 4] - oy) * iy; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); u = (B[w + 2] - oz) * iz; v = (B[w + 5] - oz) * iz; lo = Math.max(lo, Math.min(u, v), 0); hi = Math.min(hi, Math.max(u, v)); return lo <= hi * (1 + 1e-6) + 1e-7 && lo < best ? lo : Infinity; };
    st[p++] = 0;
    while (p) {
      const a = st[--p]; if (enter(a) === Infinity) continue;
      if (!N[a]) { const l = L[a], u = enter(l), v = enter(l + 1); if (u < v) { if (v < Infinity) st[p++] = l + 1; st[p++] = l; } else { if (u < Infinity) st[p++] = l; if (v < Infinity) st[p++] = l + 1; } continue; }
      for (let i = L[a], e = i + N[a]; i < e; i++) {
        const o = O[i] * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az, px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-13) continue; const k = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, s = (tx * px + ty * py + tz * pz) * k; if (s < -1e-6 || s > 1 + 1e-6) continue;
        const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, t = (dx * qx + dy * qy + dz * qz) * k; if (t < -1e-6 || s + t > 1 + 1e-6) continue;
        const l = (vx * qx + vy * qy + vz * qz) * k; if (l > 1e-4 && l < best && (!ok || ok(O[i]))) { best = l; this.hit = O[i]; }
      }
    }
    return this.hit < 0 ? Infinity : best;
  }
}

// Points at the same place get the same number.
class Weld {
  constructor(most, step = 5e-4) { let n = 1024; while (n < most * 2) n *= 2; this.mask = n - 1; this.head = new Int32Array(n).fill(-1); this.key = new Int32Array(most * 4); this.used = 0; this.k = 1 / step; }
  id(g, x, y, z) {
    const a = Math.round(x * this.k), b = Math.round(y * this.k), c = Math.round(z * this.k); let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791) ^ Math.imul(g, 2654435761)) & this.mask; const K = this.key;
    for (;;) { const e = this.head[h]; if (e < 0) { const n = this.used++; this.head[h] = n; K[n * 4] = g; K[n * 4 + 1] = a; K[n * 4 + 2] = b; K[n * 4 + 3] = c; return n; } if (K[e * 4] === g && K[e * 4 + 1] === a && K[e * 4 + 2] === b && K[e * 4 + 3] === c) return e; h = (h + 1) & this.mask; }
  }
}
const group = n => { const up = new Int32Array(n).map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; return {find, join: (a, b) => { a = find(a); b = find(b); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); }}; };

// The shape of a kind: its triangles, sorted so that pieces that touch lie together.
function shape(m, name) {
  let k = m.shapes.get(name); if (k) return k; const K = m.pack.kinds.list[name], {f, u, n: nor, i: I} = m.things, tri = [];
  for (const r of K.ranges) for (let i = r.from; i < r.from + r.count; i += 3) tri.push(i);
  const n = tri.length, T = new Float32Array(n * 9), w = new Weld(n * 3), at = new Int32Array(n * 3), flip = new Uint8Array(n);
  tri.forEach((i, t) => { for (let q = 0; q < 3; q++) { const v = I[i + q] * S; for (let c = 0; c < 3; c++) T[t * 9 + q * 3 + c] = f[v + c]; at[t * 3 + q] = w.id(0, f[v], f[v + 1], f[v + 2]); } flip[t] = facing(T, t * 9, nor, I[i] * 32 + 12) ? 0 : 1; });
  const g = group(w.used); for (let t = 0; t < n; t++) { g.join(at[t * 3], at[t * 3 + 1]); g.join(at[t * 3], at[t * 3 + 2]); }
  const tree = new Tree(T, n), e = TOL.touch;
  for (let t = 0; t < n; t++) { const o = t * 9; tree.near(Math.min(T[o], T[o + 3], T[o + 6]) - e, Math.min(T[o + 1], T[o + 4], T[o + 7]) - e, Math.min(T[o + 2], T[o + 5], T[o + 8]) - e, Math.max(T[o], T[o + 3], T[o + 6]) + e, Math.max(T[o + 1], T[o + 4], T[o + 7]) + e, Math.max(T[o + 2], T[o + 5], T[o + 8]) + e, c => { if (c > t && g.find(at[c * 3]) !== g.find(at[t * 3]) && triGap(T, o, T, c * 9, e) <= e) g.join(at[c * 3], at[t * 3]); }); }
  const order = tri.map((_, t) => t).sort((a, b) => g.find(at[a * 3]) - g.find(at[b * 3]) || a - b), clusters = [];
  order.forEach((t, i) => { const c = g.find(at[t * 3]); if (clusters.at(-1)?.c !== c) clusters.push({c, from: i, to: i}); clusters.at(-1).to = i + 1; });
  const sorted = new Float32Array(n * 9), mat = new Uint16Array(n), leaf = new Uint8Array(n), fl = new Uint8Array(n);
  order.forEach((t, i) => { sorted.set(T.subarray(t * 9, t * 9 + 9), i * 9); const v = I[tri[t]] * S; mat[i] = u[v + 6]; leaf[i] = leafOf(u[v + 7]) ? 1 : 0; fl[i] = flip[t]; });
  m.shapes.set(name, k = {T: sorted, n, mat, leaf, flip: fl, clusters, lo: K.lo, hi: K.hi, get tree() { const t = new Tree(sorted, n); Object.defineProperty(this, 'tree', {value: t}); return t; }}); return k;
}
// Does the winding agree with the direction the surface is lit from?
function facing(T, o, N, a) { const ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2]; return (uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2] >= 0; }

// --- everything within a box ---------------------------------------------------------
// Triangles come in units: one connected piece of a part, or one thing set
// down (or a loose piece of it). `held` ones are walls, floors and the like.
export class Region {
  constructor(models, box, margin = 2.6, runs = RUN) {
    this.models = models; this.core = box; const lo = [0, 1, 2].map(k => box[k] - margin), hi = [3, 4, 5].map(k => box[k] + margin); this.lo = lo; this.hi = hi;
    const apart = g => g.lo[0] > hi[0] || g.hi[0] < lo[0] || g.lo[1] > hi[1] || g.hi[1] < lo[1] || g.lo[2] > hi[2] || g.hi[2] < lo[2];
    let most = 1 << 16, n = 0, T = new Float32Array(most * 9), M = new Uint16Array(most), F = new Uint8Array(most), U = new Int32Array(most), L = new Int32Array(most); // L: its first corner in the pack, -1 for a thing
    const room = k => { if (n + k <= most) return; while (n + k > most) most *= 2; const l = new Int32Array(most); l.set(L.subarray(0, n)); L = l; const a = new Float32Array(most * 9), b = new Uint16Array(most), c = new Uint8Array(most), d = new Int32Array(most); a.set(T.subarray(0, n * 9)); b.set(M.subarray(0, n)); c.set(F.subarray(0, n)); d.set(U.subarray(0, n)); T = a; M = b; F = c; U = d; };
    const units = this.units = [];
    models.forEach((m, mi) => {
      const {f, u, n: nor, i: I} = m.ship, list = [];
      for (const g of m.pack.groups) if (!apart(g)) for (let i = g.from; i < g.from + g.count; i += 3) {
        const a = I[i] * S, b = I[i + 1] * S, c = I[i + 2] * S; if (m.gone[partOf(u[a + 7])]) continue;
        if (f[a] > hi[0] && f[b] > hi[0] && f[c] > hi[0] || f[a] < lo[0] && f[b] < lo[0] && f[c] < lo[0] || f[a + 1] > hi[1] && f[b + 1] > hi[1] && f[c + 1] > hi[1] || f[a + 1] < lo[1] && f[b + 1] < lo[1] && f[c + 1] < lo[1] || f[a + 2] > hi[2] && f[b + 2] > hi[2] && f[c + 2] > hi[2] || f[a + 2] < lo[2] && f[b + 2] < lo[2] && f[c + 2] < lo[2]) continue;
        list.push(i);
      }
      const w = new Weld(list.length * 3 + 1), at = new Int32Array(list.length); let g; { const ids = new Int32Array(list.length * 3); list.forEach((i, t) => { for (let q = 0; q < 3; q++) { const v = I[i + q] * S; ids[t * 3 + q] = w.id(u[v + 7] & 0x7fffffff, f[v], f[v + 1], f[v + 2]); } }); g = group(w.used); for (let t = 0; t < list.length; t++) { g.join(ids[t * 3], ids[t * 3 + 1]); g.join(ids[t * 3], ids[t * 3 + 2]); } for (let t = 0; t < list.length; t++) at[t] = g.find(ids[t * 3]); }
      const count = new Int32Array(w.used + 1); for (const c of at) count[c + 1]++; for (let i = 0; i < w.used; i++) count[i + 1] += count[i];
      const start = count.slice(), order = new Int32Array(list.length); at.forEach((c, t) => { order[start[c]++] = t; }); room(list.length); let last = -1, un = null;
      for (const t of order) {
        const i = list[t], v = I[i] * S; if (at[t] !== last) { last = at[t]; const p = m.pack.parts[partOf(u[v + 7])]; un = {i: units.length, m: mi, part: p, name: p.id, from: n, to: n, leaf: !!leafOf(u[v + 7])}; units.push(un); }
        const o = n * 9; for (let q = 0; q < 3; q++) { const p = I[i + q] * S; T[o + q * 3] = f[p]; T[o + q * 3 + 1] = f[p + 1]; T[o + q * 3 + 2] = f[p + 2]; }
        M[n] = u[v + 6]; F[n] = (facing(T, o, nor, I[i] * 32 + 12) ? 0 : 1) | (m.clear[u[v + 6]] ? 2 : 0) | (un.leaf ? 4 : 0); U[n] = un.i; L[n] = i; un.to = ++n;
      }
      if (m.things) for (const g of m.pack.stands) if (!apart(g)) {
        const K = shape(m, g.kind), R = hyp(Math.max(-K.lo[0], K.hi[0]), Math.max(-K.lo[1], K.hi[1])), s = m.s;
        for (let j = g.first; j < g.first + g.count; j++) {
          if (m.later.has(j)) continue;
          const w = j * SPOT, sx = s[w + 4], sy = s[w + 5], sz = s[w + 6], r = R * Math.max(sx, sy), x = s[w], y = s[w + 1], z = s[w + 2], p = partOf(m.su[w + 7]);
          if (m.gone[p] || x - r > hi[0] || x + r < lo[0] || y - r > hi[1] || y + r < lo[1] || z + K.lo[2] * sz > hi[2] || z + K.hi[2] * sz < lo[2]) continue;
          const c = Math.cos(s[w + 3]), k = Math.sin(s[w + 3]); room(K.n);
          for (const cl of K.clusters) {
            un = {i: units.length, m: mi, part: m.pack.parts[p], name: g.kind, kind: g.kind, spot: j, whole: K.clusters.length === 1, from: n, to: n, pose: [x, y, z, s[w + 3]], size: [sx, sy, sz]}; units.push(un);
            for (let t = cl.from; t < cl.to; t++) { const o = n * 9, a = t * 9; for (let q = 0; q < 9; q += 3) { const u = K.T[a + q] * sx, v = K.T[a + q + 1] * sy; T[o + q] = x + u * c - v * k; T[o + q + 1] = y + u * k + v * c; T[o + q + 2] = z + K.T[a + q + 2] * sz; } M[n] = K.mat[t]; F[n] = K.flip[t] | (m.clear[K.mat[t]] ? 2 : 0) | (K.leaf[t] ? 4 : 0); U[n] = un.i; L[n] = -1; n++; }
            un.to = n;
          }
        }
      }
    });
    this.T = T; this.M = M; this.F = F; this.U = U; this.L = L; this.n = n; const N = this.N = new Float32Array(n * 3), P = new Float64Array(4);
    for (let t = 0; t < n; t++) { if (!plane(T, t * 9, P)) continue; const s = F[t] & 1 ? -1 : 1; N[t * 3] = P[0] * s; N[t * 3 + 1] = P[1] * s; N[t * 3 + 2] = P[2] * s; }
    for (const q of units) {
      const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let o = q.from * 9; o < q.to * 9; o++) { const v = T[o], k = o % 3; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; }
      q.lo = a; q.hi = b; q.cut = [0, 1, 2].some(k => a[k] < lo[k] + .01 || b[k] > hi[k] - .01); q.soft = SOFT.test(q.name); q.run = !q.kind && !/^cabins\//.test(q.part.id) && runs.test(q.part.id); // a room for soiled linen is no soil pipe
      if (!q.kind) q.sheet = /^(hull|deck)\//.test(q.name) || largest(T, N, q) > (q.run ? 1e9 : 1.5);
    }
    this.tree = new Tree(T, n); this.rooms = models.flatMap(m => m.pack.rooms ?? []);
  }
  name(t) { return this.units[this.U[t]].name; }
  place(p) {
    let best = null; for (const r of this.rooms) if (p[0] > r.lo[0] - .1 && p[0] < r.hi[0] + .1 && p[1] > r.lo[1] - .1 && p[1] < r.hi[1] + .1 && p[2] > r.lo[2] - .35 && p[2] < r.hi[2] + .1) { const s = (inside(r.ring, p[0], p[1]) ? 0 : 1e4) + (r.hi[0] - r.lo[0]) * (r.hi[1] - r.lo[1]); if (!best || s < best.s) best = {s, r}; }
    if (best) return {room: best.r.id, deck: best.r.d, label: best.r.name};
    let deck = ''; for (const r of this.rooms) if (Math.abs(r.at[0] - p[0]) < 14 && p[2] > r.lo[2] - .3 && p[2] < r.lo[2] + 2.6) { deck = r.d; break; } return {room: '', deck, label: 'no room of the plan'};
  }
  // Everywhere one could stand, on a lattice .7 m apart and in every room, by
  // the height of the eye. Only what can be seen from one of them is a fault.
  eyes() {
    if (this.stand) return this.stand; const {tree, N, U, F, units, lo, hi} = this, by = new Map(), ok = c => !(F[c] & 6); this.stand = by;
    const add = (x, y, z) => { const k = Math.floor(x / 2) + ',' + Math.floor(y / 2); (by.get(k) ?? by.set(k, []).get(k)).push([x, y, z]); };
    const drop = (x, y, from, to) => { let z = from; for (let i = 0; i < 80 && z > to; i++) { const t = tree.cast(x, y, z, 0, 0, -1, z - to, ok), c = tree.hit; if (c < 0) return; z -= t; const floor = N[c * 3 + 2] > .7 && !units[U[c]].kind; if (floor) { const up = tree.cast(x, y, z + .02, 0, 0, 1, 3, ok); if ((tree.hit < 0 || up > 1.7 && N[tree.hit * 3 + 2] < 0) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const t = tree.cast(x, y, z + 1.6, a, b, 0, 40, ok), h = tree.hit; return h < 0 || t > .1 && N[h * 3] * a + N[h * 3 + 1] * b < 0; })) add(x, y, z + 1.6); } z -= .03; } };
    for (let x = Math.ceil(lo[0] / .7) * .7; x < hi[0]; x += .7) for (let y = Math.ceil(lo[1] / .7) * .7 + .05; y < hi[1]; y += .7) drop(x, y, hi[2], lo[2]);
    for (const r of this.rooms) if (r.at[0] > lo[0] && r.at[0] < hi[0] && r.at[1] > lo[1] && r.at[1] < hi[1] && r.lo[2] > lo[2] - 1 && r.lo[2] < hi[2]) { drop(r.at[0], r.at[1], r.lo[2] + 1.75, r.lo[2] - .5); if (r.eye) drop(r.eye[0], r.eye[1], r.lo[2] + 1.75, r.lo[2] - .5); }
    return by;
  }
  // The eyes near a point, nearest first; undefined if no one can come near.
  round(p, reach = 4) {
    const by = this.eyes(), list = [], c = [p[0], p[1]].map(v => Math.floor(v / 2)), k = Math.ceil(reach / 2);
    for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) for (const e of by.get((c[0] + i) + ',' + (c[1] + j)) ?? []) { const d = hyp(e[0] - p[0], e[1] - p[1], e[2] - p[2]); if (d < reach) list.push([d, e]); }
    return list.length ? list.sort((a, b) => a[0] - b[0]).map(v => v[1]) : undefined;
  }
  // An eye that sees the point, null if none does, undefined if none is near.
  sight(p, own, side, reach = 4, slack = .015) {
    let l = this.round(p, reach); if (!l) return undefined; if (side) l = l.filter(e => (e[0] - p[0]) * side[0] + (e[1] - p[1]) * side[1] + (e[2] - p[2]) * side[2] > .04); if (l.length > 24) { const k = l.length / 14; l = [...l.slice(0, 10), ...Array.from({length: 14}, (_, i) => l[Math.floor(i * k)])]; }
    const {tree, F, U} = this; for (const e of l) { const d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], r = hyp(...d); if (r < .05) return e; const t = tree.cast(...e, d[0] / r, d[1] / r, d[2] / r, r, c => !(F[c] & 2) && !own?.(U[c])); if (tree.hit < 0 || t > r - slack) return e; } return null;
  }
  // Nothing at all that way, in the whole ship and not only in this box.
  void(o, d) { return this.models.every(m => { m.solid ??= new Solid(m.pack, m.files.geometry, m.files.kinds, m.files.spots); return !m.solid.cast(o, d, 400); }); }
  mine(p) { const b = this.core; return p[0] >= b[0] && p[0] < b[3] && p[1] >= b[1] && p[1] < b[4] && p[2] >= b[2] && p[2] < b[5]; }
}
export const inside = (ring, x, y) => { let q = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const p = ring[i], n = ring[j]; if ((p[1] > y) !== (n[1] > y) && x < p[0] + (n[0] - p[0]) * (y - p[1]) / (n[1] - p[1])) q = !q; } return q; };
// Largest area a unit has in one upright or level plane.
function largest(T, N, q) {
  const by = new Map(); let best = 0; if (Math.max(q.hi[0] - q.lo[0], q.hi[1] - q.lo[1], q.hi[2] - q.lo[2]) < 1) return 0;
  for (let t = q.from; t < q.to; t++) { const o = t * 9, a = N[t * 3], b = N[t * 3 + 1], c = N[t * 3 + 2]; const s = hyp((T[o + 4] - T[o + 1]) * (T[o + 8] - T[o + 2]) - (T[o + 5] - T[o + 2]) * (T[o + 7] - T[o + 1]), (T[o + 5] - T[o + 2]) * (T[o + 6] - T[o]) - (T[o + 3] - T[o]) * (T[o + 8] - T[o + 2]), (T[o + 3] - T[o]) * (T[o + 7] - T[o + 1]) - (T[o + 4] - T[o + 1]) * (T[o + 6] - T[o])) / 2, k = `${Math.round(a * 4)},${Math.round(b * 4)},${Math.round(c * 4)},${Math.round((a * T[o] + b * T[o + 1] + c * T[o + 2]) * 4)}`, v = (by.get(k) ?? 0) + s; by.set(k, v); if (v > best) best = v; }
  return best;
}

// --- the checks ---------------------------------------------------------------------
const about = u => u.kind ? `${u.kind} in ${u.part.id}` : u.name;
export function examine(R, checks = CHECKS) {
  const out = [], {T, N, F, U, M, units, tree} = R, want = new Set(checks);
  const say = (check, weight, at, a, b, text, more = {}) => { if (R.mine(at)) out.push({check, weight, at: at.map(v => +v.toFixed(3)), a, b, text, ...R.place(more.stand ?? at), ...more, stand: undefined}); };
  const box = (t, e) => { const o = t * 9; return [Math.min(T[o], T[o + 3], T[o + 6]) - e, Math.min(T[o + 1], T[o + 4], T[o + 7]) - e, Math.min(T[o + 2], T[o + 5], T[o + 8]) - e, Math.max(T[o], T[o + 3], T[o + 6]) + e, Math.max(T[o + 1], T[o + 4], T[o + 7]) + e, Math.max(T[o + 2], T[o + 5], T[o + 8]) + e]; };
  const solid = t => !(F[t] & 6), back = (t, d) => N[t * 3] * d[0] + N[t * 3 + 1] * d[1] + N[t * 3 + 2] * d[2] > 0;
  // Is there open space on this side of a point, or the inside of something?
  const opens = (p, d, skip = -1, least = .02) => { const t = tree.cast(p[0] + d[0] * 5e-4, p[1] + d[1] * 5e-4, p[2] + d[2] * 5e-4, d[0], d[1], d[2], 60, c => !(F[c] & 2) && U[c] !== skip); return tree.hit < 0 ? true : t > least && !back(tree.hit, d); };
  const points = (u, most) => { const n = (u.to - u.from) * 3, k = Math.max(1, Math.floor(n / most)), list = []; for (let i = 0; i < n; i += k) { const o = u.from * 9 + i * 3; list.push([T[o], T[o + 1], T[o + 2]]); } return list; };
  const ends = new Map(), endsOf = u => { let e = ends.get(u.i); if (!e) ends.set(u.i, e = stops(T, u)); return e; };
  const under = new Map(), meets = u => [0, 1, 2].every(k => u.lo[k] < R.core[k + 3] && u.hi[k] >= R.core[k]);

  if (want.has('flat')) flats(R, say, {opens, overlap, shape, about});
  if (want.has('short')) shorts(R, say, {triGap, about});
  if (want.has('cross')) {
    const pairs = new Map(), full = units.length;
    for (const A of units) {
      if (!meets(A) || A.sheet || A.soft) continue;
      for (let t = A.from; t < A.to; t++) {
        if (F[t] & 2) continue; const o = t * 9;
        tree.near(...box(t, 1e-4), c => {
          if (c === t || F[c] & 2) return; const B = units[U[c]];
          if (A === B || F[t] & 4 || F[c] & 4 || B.soft || !B.sheet && B.i < A.i && !B.soft && meets(B) || !A.kind && !B.kind && A.part === B.part || A.kind && A.spot === B.spot && A.m === B.m) return;
          const k = A.i * full + B.i; let w = pairs.get(k); if (w && w.n > 400) return;
          const p = triCross(T, o, T, c * 9, .0015); if (!p) return;
          if (!w) pairs.set(k, w = {A, B, n: 0, pts: [], tri: 0});
          let up = 0, dn = 0; for (const d of DA) { up = Math.max(up, d); dn = Math.max(dn, -d); } w.tri = Math.max(w.tri, Math.min(up, dn)); w.n++; if (w.pts.length < 60) w.pts.push([p[0], p[1], p[2]]); else w.pts[w.n * 7 % 60] = [p[0], p[1], p[2]];
        });
      }
    }
    for (const w of pairs.values()) (w.B.sheet ? throughSheet : throughSolid)(w);
  }
  function throughSheet({A, B, pts, tri}) {
    if (LET_IN.test(A.name) || A.run) { if (A.run) grazes(A, B, pts); return; }
    if (!A.kind) return drawnThrough(A, B, pts);
    let deep = 0, tip = null, dir = null; const only = c => U[c] === B.i, mid = [0, 1, 2].map(k => (A.lo[k] + A.hi[k]) / 2);
    for (const v of points(A, 240)) {
      const d = v.map((x, k) => x - mid[k]), l = hyp(...d); if (l < .01) continue; const e = d.map(x => x / l), at = tree.cast(...mid, ...e, l, only); if (at >= l) continue;
      const c = tree.hit, s = N[c * 3] * e[0] + N[c * 3 + 1] * e[1] + N[c * 3 + 2] * e[2], h = Math.abs(s) * (l - at); if (h <= deep) continue;
      // The place must be one where the surfaces really cross, not round a corner.
      const q = mid.map((x, k) => x + e[k] * at); if (!pts.some(p => hyp(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .45)) continue;
      deep = h; tip = v; dir = [0, 1, 2].map(k => N[c * 3 + k] * Math.sign(s));
    }
    if (deep < TOL.deep) return; const seen = opens(tip, dir, A.i, .03) && R.sight(tip), n = pts.length, at = [0, 1, 2].map(k => pts.reduce((s, p) => s + p[k], 0) / n); if (!seen && deep < TOL.hidden) return;
    say('cross', seen && !(deep < TOL.set && Math.abs(dir[2]) > .7) ? deep > .1 ? 3 : 2 : 1, at, about(A), about(B), `${(deep * 100).toFixed(0)} cm through${seen ? '' : ', hidden behind it'}`, {size: deep, tip: tip.map(v => +v.toFixed(3)), stand: mid, own: A.name.split(/[/-]/)[0] === B.name.split(/[/-]/)[0]});
  }
  // A drawn piece through a sheet: a fault where it comes out on the far side
  // and shows on both. One that goes on for half a metre each way is perhaps
  // meant, as a shaft through a bulkhead is, and weighs less.
  function drawnThrough(A, B, pts) {
    const all = points(A, 900), only = c => U[c] === B.i, tried = []; let best = null;
    for (const p of pts) {
      if (tried.length > 7) break; if (tried.some(q => hyp(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .5)) continue; tried.push(p);
      let c = -1, least = .01; tree.near(p[0] - .01, p[1] - .01, p[2] - .01, p[0] + .01, p[1] + .01, p[2] + .01, t => { if (U[t] === B.i) { const d = pointTri(...p, T, t * 9); if (d < least) { least = d; c = t; } } }); if (c < 0) continue;
      const n = [N[c * 3], N[c * 3 + 1], N[c * 3 + 2]], far = [0, 0], tips = [null, null];
      for (const v of all) { const d = v.map((x, k) => x - p[k]); if (hyp(...d) > 1.2) continue; const h = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], s = h > 0 ? 0 : 1; if (Math.abs(h) <= far[s] || Math.abs(h) < .004) continue; if (tree.cast(...v, ...n.map(x => s ? x : -x), Math.abs(h) + .05, only) === Infinity) continue; far[s] = Math.abs(h); tips[s] = v; }
      const deep = Math.min(...far); if (deep < TOL.deep || best && best.deep >= deep) continue; if (tips.some(t => !R.sight(t))) continue; best = {deep, p, n, tip: tips[far[0] < far[1] ? 0 : 1]};
    }
    if (!best) return; const own = A.name.split(/[/-]/)[0] === B.name.split(/[/-]/)[0], on = best.deep > .5;
    // A stair or a casing let into the edge of its opening is a joint.
    const rim = best.deep < .25 && Math.abs(best.n[2]) > .7 && [[.3, 0], [-.3, 0], [0, .3], [0, -.3]].some(([x, y]) => tree.cast(best.p[0] + x, best.p[1] + y, best.p[2] + .3, 0, 0, -1, .6, only) === Infinity);
    const edge = /^deck\/|roof/.test(B.name) && Math.abs(best.n[2]) < .3; // met on the thickness of the deck, not on its face
    say('cross', on || own || rim || edge || best.deep < TOL.set ? 1 : best.deep > .1 ? 3 : 2, best.p, about(A), about(B), on ? 'goes right through' : `${(best.deep * 100).toFixed(0)} cm through`, {size: Math.min(best.deep, .5), tip: best.tip.map(v => +v.toFixed(3))});
  }
  // A pipe may go through a wall or deck. It may not run along inside one.
  function grazes(A, B, pts) {
    const ext = [0, 1, 2].map(k => Math.max(...pts.map(p => p[k])) - Math.min(...pts.map(p => p[k]))), long = Math.max(...ext), r = Math.min(...[0, 1, 2].map(k => A.hi[k] - A.lo[k])) / 2; if (long < Math.max(.35, r * 5) || pts.length < 6) return;
    let far = 0; for (const p of pts) { let g = 1e9; for (const q of pts) if (p !== q) g = Math.min(g, hyp(p[0] - q[0], p[1] - q[1], p[2] - q[2])); far = Math.max(far, g); } if (far > .7) return; // two separate holes
    const at = pts[pts.length >> 1]; const stem = s => s.replace(/[-/][^-/]*$/, ''), kin = A.name.startsWith(B.name) || /[-/].*[-/]/.test(A.name) && stem(A.name) === stem(B.name); // an engine's own pipes on its own cylinders
    say('cross', kin ? 1 : 2, at, about(A), about(B), `runs ${long.toFixed(1)} m along inside the surface`, {size: long});
  }
  function depth(A, B) { // how far a point of A lies within B
    let deep = 0, tip = null; const only = c => U[c] === B.i, D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const v of points(A, 160)) {
      if ([0, 1, 2].some(k => v[k] < B.lo[k] + deep || v[k] > B.hi[k] - deep)) continue; let least = 1e9, held = 0;
      for (const d of D) { const t = tree.cast(...v, ...d, 30, only); if (tree.hit < 0) continue; if (!back(tree.hit, d)) { held = -9; break; } held++; least = Math.min(least, t); if (least <= deep) { held = -9; break; } }
      if (held >= 5 && least > deep) { deep = least; tip = v; }
    }
    return {deep, tip};
  }
  function throughSolid({A, B, pts}) {
    // Two kinds set down on one spot are one thing drawn in two pieces.
    const P = A.pose, Q = B.pose, both = P && Q; if (A.leaf || B.leaf || both && hyp(P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]) < .01 && Math.cos(P[3] - Q[3]) > .999) return; const n = pts.length, at = [0, 1, 2].map(k => pts.reduce((s, p) => s + p[k], 0) / n);
    // The end of a pipe let into another, or into a machine, is a joint.
    for (const u of [A, B]) if (u.run && endsOf(u).some(e => pts.some(p => hyp(p[0] - e.at[0], p[1] - e.at[1], p[2] - e.at[2]) < e.r * 2.5 + .06))) return;
    const D = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.707, .707, 0], [.707, -.707, 0], [.707, 0, .707], [.707, 0, -.707], [0, .707, .707], [0, .707, -.707], [.577, .577, .577], [.577, -.577, .577], [.577, .577, -.577], [-.577, .577, .577]];
    let thin = 1e9; for (const d of D) { let a = 1e9, b = -1e9; for (const p of pts) { const v = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; a = Math.min(a, v); b = Math.max(b, v); } thin = Math.min(thin, b - a); }
    const p = depth(A, B), q = depth(B, A), deep = Math.max(p.deep, q.deep, thin); if (deep < TOL.deep) return; if (pts.every((p, i) => i % 6 || R.sight(p, u => u === A.i || u === B.i) === null)) return;
    // Pieces of one module's own drawing that run together are mostly joints.
    const own = A.name.split(/[/-]/)[0] === B.name.split(/[/-]/)[0], w = deep > .08 ? 3 : 2; if (!both && !own && deep < TOL.skirt) return; // a skirting behind a wardrobe
    const lie = both && [Math.cos(P[3]) * (Q[0] - P[0]) + Math.sin(P[3]) * (Q[1] - P[1]), Math.cos(P[3]) * (Q[1] - P[1]) - Math.sin(P[3]) * (Q[0] - P[0]), Q[2] - P[2], (Q[3] - P[3] + 12.566) % 6.283].map(v => Math.round(v * 40)).join();
    say('cross', own && !both ? 1 : w, at, about(A), about(B), `${(deep * 100).toFixed(0)} cm into each other`, {size: deep, own, lie: both ? lie : ''});
  }

  if (want.has('float')) {
    const g = group(units.length + 1), held = units.length, e = TOL.touch, root = units.map(u => u.sheet || u.cut), all = () => {};
    void all; units.forEach((u, i) => { if (root[i]) g.join(i, held); });
    const H = () => g.find(held);
    for (const u of units) {
      if (g.find(u.i) === H()) continue;
      for (let t = u.from; t < u.to; t++) { let done = false; tree.near(...box(t, e), c => { if (U[c] === u.i || g.find(U[c]) === g.find(u.i)) return; if (triGap(T, t * 9, T, c * 9, e) <= e) { g.join(u.i, U[c]); done = g.find(u.i) === H(); return done; } }); if (done) break; }
    }
    const loose = new Map(); for (const u of units) { const r = g.find(u.i); if (r !== H()) (loose.get(r) ?? loose.set(r, []).get(r)).push(u); }
    for (const l of loose.values()) {
      const lo = [0, 1, 2].map(k => Math.min(...l.map(u => u.lo[k]))), hi = [0, 1, 2].map(k => Math.max(...l.map(u => u.hi[k]))), at = lo.map((v, k) => (v + hi[k]) / 2); if (!R.mine(at)) continue;
      const own = new Set(l.map(u => u.i)), size = hyp(...hi.map((v, k) => v - lo[k])); if (size < .02 || l.every(u => u.soft)) continue; let gap = 1e9, to = -1; const pts = l.flatMap(u => points(u, Math.ceil(120 / l.length)));
      for (const w of [.05, .15, .5, 1.5]) { for (const p of pts) tree.near(p[0] - w, p[1] - w, p[2] - w, p[0] + w, p[1] + w, p[2] + w, c => { if (own.has(U[c])) return; const d = pointTri(...p, T, c * 9); if (d < gap) { gap = d; to = c; } }); if (gap <= w) break; }
      // Something shut up inside another thing cannot be seen.
      let shut = 0; for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) { const v = pts[0]; tree.cast(...v, ...d, 40, c => !own.has(U[c]) && !(F[c] & 2)); if (tree.hit >= 0 && back(tree.hit, d)) shut++; } if (shut >= 4) continue;
      const mine = u => own.has(u); if (pts.filter((_, i) => i % Math.ceil(pts.length / 6) === 0).every(p => R.sight(p, mine) === null)) continue;
      if (size < .05 && gap < .03) continue; // buttons and studs a hair off their cushion
      const A = l.sort((p, q) => (q.to - q.from) - (p.to - p.from))[0]; say('float', gap > .05 && size > .1 ? 3 : gap > .025 ? 2 : 1, at, about(A) + (A.kind && !A.whole ? ' (a loose piece of it)' : ''), to < 0 ? 'nothing' : about(units[U[to]]), `${to < 0 ? 'more than 1.5 m' : (gap * 100).toFixed(1) + ' cm'} from the nearest thing, ${(size * 100).toFixed(0)} cm across${l.length > 1 ? `, ${l.length} pieces` : ''}`, {size: to < 0 ? 1.5 : gap});
    }
  }

  if (want.has('door') || want.has('way')) R.models.forEach((m, mi) => {
    for (const d of new Doors(m.pack, m.spots).list) {
      const z = d.a[2], at = [...d.mid, z + 1]; if (d.turning || !R.mine(at) || d.long < .35) continue; const own = d.slot === 2 ? null : units.find(u => u.kind && u.m === mi && hyp(u.pose[0] - d.mid[0], u.pose[1] - d.mid[1]) < .8 && /door|gate/i.test(u.name) && Math.abs(u.pose[2] - z) < .3);
      const part = d.slot === 2 ? m.pack.parts[m.pack.leaves[0][d.row - 1].part] : own?.part; if (part && m.gone[part.index ?? -1]) continue; const name = own ? about(own) : part?.id ?? 'door';
      const free = d.hinge[0] === d.a[0] && d.hinge[1] === d.a[1] ? d.b : d.a, e = [(free[0] - d.hinge[0]) / d.long, (free[1] - d.hinge[1]) / d.long], ok = c => !(F[c] & 4) && !(own && units[U[c]].spot === own.spot && units[U[c]].m === mi);
      if (want.has('door')) {
        const sides = [1, -1].map(s => { for (let a = 12; a <= TOL.swing; a += 4) { const c = Math.cos(a * Math.PI / 180), k = Math.sin(a * Math.PI / 180) * s, x = e[0] * c - e[1] * k, y = e[0] * k + e[1] * c; for (const h of [.12, .3, .5, .75, 1, 1.3, 1.6, 1.85]) { const t = tree.cast(d.hinge[0] + x * .12, d.hinge[1] + y * .12, z + h, x, y, 0, d.long - .16, ok); if (tree.hit >= 0 && (t > .13 || a < 68)) return {a, t: t + .12, h, by: about(units[U[tree.hit]]), dir: [x, y]}; } } return null; }), hit = sides.filter(Boolean);
        if (hit.length) { const w = hit.sort((a, b) => a.a - b.a)[0], both = hit.length > 1; say('door', both ? hit[1].a < 60 ? 3 : 2 : w.a < 46 ? 2 : 1, [d.hinge[0] + w.dir[0] * w.t, d.hinge[1] + w.dir[1] * w.t, z + w.h], name, w.by, `leaf of ${d.long.toFixed(2)} m stops at ${w.a}°, ${w.t.toFixed(2)} m from its hinge${both ? `; the other way at ${hit[1].a}° by ${hit[1].by}` : '; it opens the other way'}`, {size: (90 - w.a) / 90 + (both ? 1 : 0), stand: at, hinge: [...d.hinge, z]}); }
      }
      if (want.has('way')) {
        const n = [-e[1], e[0]], by = new Map(); let run = 0, best = 0; const k = Math.max(2, Math.round((d.long - .08) / .05)), w = (d.long - .08) / k;
        for (let i = 0; i < k; i++) { const u = .04 + w * (i + .5), x = d.hinge[0] + e[0] * u, y = d.hinge[1] + e[1] * u; let stop = false; for (const h of [.45, .8, 1.15, 1.5]) for (const s of [1, -1]) { tree.cast(x - n[0] * .4 * s, y - n[1] * .4 * s, z + h, n[0] * s, n[1] * s, 0, .8, ok); if (tree.hit >= 0) { stop = true; const b = about(units[U[tree.hit]]); by.set(b, (by.get(b) ?? 0) + 1); } } run = stop ? 0 : run + w; best = Math.max(best, run); }
        // A pair opens both leaves; half of it may be shut.
        if (best < Math.min(TOL.way, d.long * .75)) say('way', best < .3 ? 3 : 2, at, name, [...by].sort((p, q) => q[1] - p[1])[0]?.[0] ?? '', `${best.toFixed(2)} m clear of ${d.long.toFixed(2)}, with ${[...by].map(([b, c]) => b + ' ×' + c).slice(0, 4).join(', ')}`, {size: d.long - best});
      }
    }
  });

  if (want.has('gap')) { slits(); holes(); }
  function slits() {
    const w = new Weld(R.n * 3 + 1), edges = new Map(), id = new Int32Array(R.n * 3);
    for (const u of units) { if (!u.sheet || u.leaf || /^(hull|front|upper)/.test(u.name) && !/inside|bulkheads/.test(u.name)) continue; for (let t = u.from; t < u.to; t++) { if (F[t] & 2) continue; for (let q = 0; q < 3; q++) id[t * 3 + q] = w.id(0, T[t * 9 + q * 3], T[t * 9 + q * 3 + 1], T[t * 9 + q * 3 + 2]); for (let q = 0; q < 3; q++) { const a = id[t * 3 + q], b = id[t * 3 + (q + 1) % 3]; if (a === b) continue; const k = Math.min(a, b) * 67108864 + Math.max(a, b); edges.set(k, edges.has(k) ? -1 : t * 3 + q); } } }
    const seen = new Set(), ok = c => !(F[c] & 2), W = [.004, .008, .014, .024, .04, .07, .11, .16, .26];
    for (const v of edges.values()) {
      if (v < 0) continue; const t = Math.floor(v / 3), q = v % 3, o = t * 9, a = o + q * 3, b = o + (q + 1) % 3 * 3, c = o + (q + 2) % 3 * 3, l = hyp(T[b] - T[a], T[b + 1] - T[a + 1], T[b + 2] - T[a + 2]); if (l < .06) continue;
      const e = [0, 1, 2].map(k => (T[b + k] - T[a + k]) / l), n = [N[t * 3], N[t * 3 + 1], N[t * 3 + 2]]; let off = [0, 1, 2].map(k => T[a + k] - T[c + k]); const s = off[0] * e[0] + off[1] * e[1] + off[2] * e[2]; off = off.map((x, k) => x - s * e[k]); const m = hyp(...off); if (m < .02) continue; off = off.map(x => x / m);
      const many = Math.max(1, Math.round(l / .3));
      for (let i = 0; i < many; i++) {
        const p = [0, 1, 2].map(k => T[a + k] + (T[b + k] - T[a + k]) * (i + .5) / many); if (!R.mine(p)) continue; const key = p.map(x => Math.round(x / .15)).join(); if (seen.has(key)) continue;
        let found = null;
        for (const eye of [R.sight(p.map((x, k) => x - off[k] * .012), null, n), R.sight(p.map((x, k) => x - off[k] * .012 + n[k] * .002), null, n, 1.6)]) {
          if (!eye) break; const look = g => { const d = p.map((x, k) => x + off[k] * g - eye[k]), r = hyp(...d), h = tree.cast(...eye, ...d.map(x => x / r), 400, ok); return {past: h - r, far: h, hit: tree.hit, d: d.map(x => x / r)}; };
          if (Math.abs(look(-.012).past) > .03) continue; // this spot does not see the edge
          let open = 0, last = null; for (const g of W) { const r = look(g); if (r.past < TOL.past) break; open = g; last = r; }
          found = {open, last, eye}; break;
        }
        if (!found?.open) continue; const {open, last, eye} = found, none = last.hit < 0 && R.void(eye, last.d), inner = last.hit >= 0 && back(last.hit, last.d);
        if (open >= TOL.wide && !(none || inner) || none && !indoors(eye)) continue; // a doorway, a stair, the open deck
        tree.cast(...eye, ...last.d, 12, c => F[c] & 2); if (tree.hit >= 0 && open >= .04) continue; // a window
        seen.add(key); if (last.hit >= 0 && !(inner && open < TOL.wide) && plain(eye, last, p, n, off)) continue;
        const u = units[U[t]], room = R.place(eye); if (!room.room) continue;
        say('gap', open >= .024 && (none || inner && open < TOL.wide) ? 3 : open >= .014 ? 2 : 1, p, about(u), none ? 'nothing' : last.hit < 0 ? 'something far off' : (inner ? 'the back of ' : '') + about(units[U[last.hit]]), `${open >= .26 ? 'over 26' : (open * 100).toFixed(1)} cm open beside ${Math.abs(n[2]) > .7 ? n[2] > 0 ? 'the floor' : 'the ceiling' : 'a wall'}, ${none ? 'nothing behind' : 'seen ' + (last.past < 100 ? last.past.toFixed(1) + ' m' : 'far') + ' beyond'}`, {size: open, stand: eye, eye: eye.map(x => +x.toFixed(2)), n: n.map(x => +x.toFixed(2)), off: off.map(x => +x.toFixed(2)), long: l / many});
      }
    }
  }
  // What shows past an edge is no secret if one can see it from other places
  // as well: then it is a ledge or a step and not a slit.
  function plain(eye, {far, d}, p, n0, off) {
    const q = eye.map((v, k) => v + d[k] * (far - .004)), slant = e => Math.atan2((e[0] - p[0]) * n0[0] + (e[1] - p[1]) * n0[1] + (e[2] - p[2]) * n0[2], (e[0] - p[0]) * off[0] + (e[1] - p[1]) * off[1] + (e[2] - p[2]) * off[2]), mine = slant(eye); let n = 0, i = 0;
    // Eyes in one plane with the slit all look through it, so they do not count.
    for (const e of R.round(q, 5) ?? []) { if (Math.abs(slant(e) - mine) < .2) continue; if (i++ > 24) break; const w = q.map((v, k) => v - e[k]), r = hyp(...w), t = tree.cast(...e, ...w.map(v => v / r), r, c => !(F[c] & 2)); if ((tree.hit < 0 || t > r - .01) && ++n > 2) return true; }
    return false;
  }
  // A roof over the eye and walls or glass on most sides of it.
  function indoors(eye) {
    const k = eye.join(), had = under.get(k); if (had !== undefined) return had; let n = 0; const up = tree.cast(...eye, 0, 0, 1, 9, null); if (up < 9) for (let i = 0; i < 12; i++) { tree.cast(...eye, Math.cos(i * Math.PI / 6 + .1), Math.sin(i * Math.PI / 6 + .1), .05, 60, null); if (tree.hit >= 0 || !R.void(eye, [Math.cos(i * Math.PI / 6 + .1), Math.sin(i * Math.PI / 6 + .1), .05])) n++; }
    const v = n >= 10; under.set(k, v); return v;
  }
  // Rooms seen from inside, square by square, for floor or ceiling that is not there.
  function holes() {
    for (const r of R.rooms) {
      if (/casing|uptake|shaft|\blifts?\b|hatch|landing|cargo|receiving/i.test(r.name)) continue; // open from deck to deck by intent
      if (!R.mine([r.at[0], r.at[1], r.at[2] + 1])) continue; const w = r.hi[0] - r.lo[0], h = r.hi[1] - r.lo[1], step = Math.max(.25, Math.sqrt(w * h / 400)), miss = {up: [], down: []}; let all = 0;
      for (let x = r.lo[0] + step / 2; x < r.hi[0]; x += step) for (let y = r.lo[1] + step / 2; y < r.hi[1]; y += step) {
        if (![[.12, 0], [-.12, 0], [0, .12], [0, -.12]].every(([a, b]) => inside(r.ring, x + a, y + b))) continue; all++; const z = r.lo[2] + 1.3;
        for (const [k, d] of [['up', 1], ['down', -1]]) { const t = tree.cast(x, y, z, 0, 0, d, 60, c => !(F[c] & 2)), over = k === 'up' ? t - (r.hi[2] - z) : t - 1.3; if (tree.hit < 0 || back(tree.hit, [0, 0, d]) && over > .25) miss[k].push([x, y, tree.hit < 0]); }
      }
      for (const k of ['up', 'down']) { const l = miss[k], part = l.length / all; if (!l.length || part * w * h < .15) continue; const c = l[l.length >> 1], open = l.filter(p => p[2]).length; if (k === 'up' && open / l.length > .5 && /promenade|deck|well|bridge|open|hatch/i.test(r.name + r.purpose)) continue;
        say('gap', part > .1 ? 3 : 2, [c[0], c[1], k === 'up' ? r.hi[2] : r.lo[2]], r.id, open ? 'nothing' : 'the back of a deck', `${k === 'up' ? 'ceiling' : 'floor'} missing over ${(part * 100).toFixed(0)}% of the room`, {size: part, stand: r.at.map((v, i) => i === 2 ? v + 1 : v), hole: k}); }
    }
  }

  if (want.has('end')) for (const u of units) {
    if (!u.run || !meets(u) || u.sheet) continue;
    for (const e of endsOf(u)) {
      if (e.at.some((v, k) => v < R.lo[k] + e.r + .1 || v > R.hi[k] - e.r - .1) || !R.mine(e.at)) continue;
      const near = (own, p, r) => { let g = 1e9, w = -1; tree.near(p[0] - r, p[1] - r, p[2] - r, p[0] + r, p[1] + r, p[2] + r, c => { if (own.has(U[c]) || F[c] & 2) return; const d = pointTri(...p, T, c * 9); if (d < g) { g = d; w = c; } }); return [g, w]; };
      const own = new Set([u.i]); let [g, w] = near(own, e.at, e.r + TOL.end), hops = 0;
      // A flange or a cap is part of the pipe: look for what holds the flange.
      while (w >= 0 && hops++ < 3) { const f = units[U[w]], big = Math.max(...f.hi.map((v, k) => v - f.lo[k])); if (f.kind || f.sheet || f.part !== u.part || big > e.r * 5 + .05 || f.run && endsOf(f).length) break; own.add(f.i); const c = f.lo.map((v, k) => (v + f.hi[k]) / 2); [g, w] = near(own, c, big / 2 + TOL.end); if (w < 0) [g, w] = near(own, e.at, e.r + big + TOL.end); }
      if (w >= 0) continue; // joined, or let into something
      tree.cast(...e.at, ...e.out, 40, c => !own.has(U[c]) && !(F[c] & 2)); if (tree.hit >= 0 && back(tree.hit, e.out)) continue;
      let next = 1e9, to = -1; tree.near(...e.at.map(v => v - .6), ...e.at.map(v => v + .6), c => { if (own.has(U[c])) return; const d = pointTri(...e.at, T, c * 9); if (d < next) { next = d; to = c; } });
      // One that points at the open sky is a vent, as the pipes beside a funnel are.
      const vent = e.out[2] > .7 && R.void(e.at, [0, 0, 1]);
      say('end', vent ? 1 : e.r > .03 ? 3 : 2, e.at, about(u), to < 0 ? 'nothing' : about(units[U[to]]), `end of ${(e.r * 200).toFixed(0)} cm, ${to < 0 ? 'nothing within 60 cm' : (Math.max(0, next - e.r) * 100).toFixed(0) + ' cm from the nearest thing'}${e.open ? ', open' : ''}`, {size: e.r, out: e.out.map(v => +v.toFixed(2))});
    }
  }
  return out;
}

// Where a tube or long box stops: middle, half width and the way it points.
export function stops(T, u) {
  const n = u.to - u.from, w = new Weld(n * 3 + 1), P = [], id = new Int32Array(n * 3), edge = new Map(), out = [], long = Math.max(...u.hi.map((v, k) => v - u.lo[k])); if (n > 60000) return out;
  for (let t = 0; t < n; t++) for (let q = 0; q < 3; q++) { const o = (u.from + t) * 9 + q * 3, i = id[t * 3 + q] = w.id(0, T[o], T[o + 1], T[o + 2]); P[i] ??= [T[o], T[o + 1], T[o + 2]]; }
  for (let t = 0; t < n; t++) for (let q = 0; q < 3; q++) { const a = id[t * 3 + q], b = id[t * 3 + (q + 1) % 3]; if (a === b) continue; const k = Math.min(a, b) * 67108864 + Math.max(a, b); edge.set(k, edge.has(k) ? null : [a, b, t]); }
  const ring = (list, open, inner) => {
    const at = [0, 1, 2].map(k => list.reduce((s, i) => s + P[i][k], 0) / list.length), r = list.map(i => hyp(...P[i].map((v, k) => v - at[k]))), m = r.reduce((a, b) => a + b, 0) / r.length; if (m < .004 || m > 1.2 || Math.max(...r) > m * 1.5 || Math.min(...r) < m * .6 || long < m * 3) return;
    let nx = 0, ny = 0, nz = 0; list.forEach((i, j) => { const a = P[i], b = P[list[(j + 1) % list.length]]; nx += (a[1] - at[1]) * (b[2] - at[2]) - (a[2] - at[2]) * (b[1] - at[1]); ny += (a[2] - at[2]) * (b[0] - at[0]) - (a[0] - at[0]) * (b[2] - at[2]); nz += (a[0] - at[0]) * (b[1] - at[1]) - (a[1] - at[1]) * (b[0] - at[0]); }); const l = hyp(nx, ny, nz); if (l < 1e-9) return; let d = [nx / l, ny / l, nz / l];
    if (list.some(i => Math.abs(P[i].reduce((s, v, k) => s + (v - at[k]) * d[k], 0)) > m * .3)) return; const s = inner.reduce((q, v, k) => q + (v - at[k]) * d[k], 0); if (s > 0) d = d.map(v => -v); out.push({at, r: m, out: d, open});
  };
  // Open ends: loops of edges with one triangle.
  const next = new Map(); for (const e of edge.values()) if (e) next.set(e[0], e); const used = new Set();
  for (const [a] of next) { if (used.has(a)) continue; const list = [], c = [0, 0, 0]; let i = a, tri = 0; while (next.has(i) && !used.has(i)) { used.add(i); list.push(i); const e = next.get(i); for (let q = 0; q < 3; q++) for (let k = 0; k < 3; k++) c[k] += P[id[e[2] * 3 + q]][k] / 3; tri++; i = e[1]; } if (i === a && list.length >= 4) ring(list, true, c.map(v => v / tri)); }
  // Capped ends: a point in the middle of a flat fan, with a sharp rim.
  const fans = new Map(); for (let t = 0; t < n; t++) for (let q = 0; q < 3; q++) { const i = id[t * 3 + q]; (fans.get(i) ?? fans.set(i, []).get(i)).push(t * 3 + q); }
  const all = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / P.length), A = new Float64Array(4), B = new Float64Array(4);
  for (const [, l] of fans) { if (l.length < 5 || l.length > 48) continue; const go = new Map(l.map(v => { const t = Math.floor(v / 3), q = v % 3; return [id[t * 3 + (q + 1) % 3], id[t * 3 + (q + 2) % 3]]; })), first = go.keys().next().value, list = []; let i = first; while (go.has(i) && list.length <= l.length) { list.push(i); i = go.get(i); if (i === first) break; } if (i !== first || list.length !== l.length) continue; if (!plane(T, (u.from + Math.floor(l[0] / 3)) * 9, A)) continue; if (l.some(v => !plane(T, (u.from + Math.floor(v / 3)) * 9, B) || Math.abs(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]) < .995)) continue;
    // Flat patches in the side of something have flat neighbours too.
    const mine = new Set(l.map(v => Math.floor(v / 3))), rim = new Set(list); let sharp = 0, seen = 0; for (const j of rim) for (const v of fans.get(j)) { const t = Math.floor(v / 3); if (mine.has(t)) continue; seen++; if (plane(T, (u.from + t) * 9, B) && Math.abs(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]) < .7) sharp++; } if (sharp > seen * .7) ring(list, false, all); }
  // A plain box: its two ends along the longest side.
  if (!out.length && n <= 400 && ![...edge.values()].some(Boolean)) { const s = u.hi.map((v, k) => v - u.lo[k]), k = s.indexOf(long), r = Math.max(...s.filter((_, j) => j !== k)) / 2; if (long > r * 6) for (const d of [-1, 1]) { const at = u.lo.map((v, j) => (v + u.hi[j]) / 2), o = [0, 0, 0]; at[k] = d > 0 ? u.hi[k] : u.lo[k]; o[k] = d; const face = P.some(p => Math.abs(p[k] - at[k]) < .002); if (face) out.push({at, r, out: o, open: false}); } }
  return out;
}

// The same two things of one module that meet in the same way again and again
// were drawn to do so: a dial on a smoke door, a furnace in its boiler.
export function settle(list) {
  const by = new Map(), key = f => f.check === 'cross' && f.own ? [f.a.split(' in ')[0], f.b.split(' in ')[0].replace(/\d+/g, ''), f.lie ?? ''].join('|') : '';
  for (const f of list) { const k = key(f); if (k) by.set(k, (by.get(k) ?? 0) + 1); }
  for (const f of list) { const k = key(f); if (k && by.get(k) > 5 && f.weight > 1) { f.weight = 1; f.text += ', as in ' + (by.get(k) - 1) + ' other places'; } }
  return list;
}
// Faults of one sort between the same things, as one line.
export function gather(list) {
  const by = new Map(), base = s => s.replace(/ in cabins\/.*/, ' in cabins').replace(/^cabins\/([^/]+)\/.*/, 'cabins/$1');
  for (const f of list) { const k = [f.check, base(f.a), base(f.b), f.check === 'gap' ? f.room + (f.hole ?? '') : ''].join('|'), g = by.get(k) ?? {check: f.check, weight: 0, a: base(f.a), b: base(f.b), n: 0, long: 0, list: []}; g.n++; g.weight = Math.max(g.weight, f.weight); g.long += f.long ?? 0; g.list.push(f); by.set(k, g); }
  for (const g of by.values()) g.list.sort((a, b) => b.weight - a.weight || b.size - a.size);
  return [...by.values()].sort((a, b) => b.weight - a.weight || b.list[0].size * Math.sqrt(b.n) - a.list[0].size * Math.sqrt(a.n));
}

// --- the command -----------------------------------------------------------------------
const DECK = {tankTop: [-1, 4], lowerOrlop: [3.4, 6.4], orlop: [5.6, 8.9], G: [7.6, 11.6], F: [10.2, 14.1], E: [12.9, 17.1], D: [15.4, 20.4], C: [18.4, 23.5], B: [21.2, 26.3], A: [24.4, 29], boat: [27.2, 60]};
function tasks(models, o) {
  let box = o.box ?? [-12, -16, -1, 262, 16, 75]; const rooms = models.flatMap(m => m.pack.rooms ?? []);
  if (o.deck) { const d = DECK[o.deck]; if (!d) throw Error('Decks are ' + Object.keys(DECK).join(', ')); box = [box[0], box[1], Math.max(box[2], d[0]), box[3], box[4], Math.min(box[5], d[1])]; }
  if (o.room) { const l = rooms.filter(r => (r.id + ' ' + r.name).toLowerCase().includes(o.room.toLowerCase())); if (!l.length) throw Error('No room is called ' + o.room); return l.slice(0, 200).map(r => ({box: [r.lo[0] - .2, r.lo[1] - .2, r.lo[2] - .3, r.hi[0] + .2, r.hi[1] + .2, r.hi[2] + .15], size: 1})); }
  // Slices along the ship, no heavier than about two million triangles.
  const heavy = (a, b) => { let n = 0; for (const m of models) { for (const g of m.pack.groups) if (g.hi[2] > box[2] && g.lo[2] < box[5]) n += g.count / 3 * Math.max(0, Math.min(b, g.hi[0]) - Math.max(a, g.lo[0])) / Math.max(.1, g.hi[0] - g.lo[0]); for (const g of m.pack.stands) if (g.hi[2] > box[2] && g.lo[2] < box[5] && (g.lo[0] + g.hi[0]) / 2 >= a && (g.lo[0] + g.hi[0]) / 2 < b) n += g.count * m.pack.kinds.list[g.kind].ranges.reduce((s, r) => s + r.count / 3, 0); } return n; };
  const out = [], cut = (a, b) => { const n = heavy(a, b); if (n > 2e6 && b - a > 6) { cut(a, (a + b) / 2); cut((a + b) / 2, b); } else if (n) out.push({box: [a, box[1], box[2], b, box[4], box[5]], size: n}); }; cut(box[0], box[3]);
  return out.sort((a, b) => b.size - a.size);
}
export const setup = packs => { if (packs.length < 2) return [model(packs[0])]; const mine = new Set(packs[0].pack.parts.map(p => p.id.split('/')[0])); mine.delete('ship'); return [model(packs[0]), model(packs[1], mine)]; };
export const run = (packs, o = {}) => { const m = setup(packs); return settle(tasks(m, o).flatMap(t => examine(new Region(m, t.box), o.checks))); };

if (!isMainThread && workerData?.clash) {
  const m = setup(workerData.packs), runs = workerData.runs ? new RegExp(workerData.runs, 'i') : RUN;
  parentPort.on('message', t => { const began = Date.now(), only = !workerData.checks.length, R = new Region(m, t.box, only ? .7 : undefined, runs), hidden = workerData.hidden ? against(R, workerData.hidden) : {out: [], pass: []}; parentPort.postMessage({list: only ? [] : examine(R, workerData.checks), hidden, box: t.box, n: R.n, time: (Date.now() - began) / 1000}); });
} else if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), o = {}, names = []; for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); o[k] = ['all', 'times'].includes(k) ? true : args[++i]; } else names.push(args[i]);
  if (o.help !== undefined || names.length > 1) { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm, '')); process.exit(0); }
  const asked = o.check?.split(',') ?? (o.systems ? ['fit'] : CHECKS), checks = asked.filter(c => c !== 'fit'), odd = checks.find(c => !CHECKS.includes(c)); if (odd) throw Error(`There is no check called ${odd}. They are ${CHECKS.join(', ')}, and fit with --systems`);
  const fit = asked.includes('fit'); if (fit && !o.systems) throw Error('fit needs --systems <name> or --systems drafts'); if (fit && o.room) throw Error('fit takes --deck and --box, not --room');
  const began = Date.now(), packs = [load(names[0] ?? 'fresh', true), ...(o.over ? [load(o.over, true)] : [])], box = o.box?.split(',').map(Number), jobs = tasks(setup(packs), {box, deck: o.deck, room: o.room}), all = [], seen = new Set();
  let hidden = null, found = [], passed = [], sys = null, links = null, site = null; const lap = s => { if (o.times) console.log(`${s}: ${((Date.now() - began) / 1000).toFixed(1)} s from the start`); };
  if (fit) {
    sys = o.systems === 'drafts' ? readDrafts(new URL('./runs/', import.meta.url)) : readSystems(new URL(`../out/systems/${o.systems}.json`, import.meta.url)); links = join(sys.entries);
    const P = await import('../ship/plan.mjs'), ceilings = new URL('./runs/ceilings.json', import.meta.url); site = siteOf(P, existsSync(ceilings) ? JSON.parse(readFileSync(ceilings, 'utf8')).rooms : []);
    const d = o.deck && DECK[o.deck], area = box ?? (d ? [-12, -16, d[0], 262, 16, d[1]] : undefined), b = area && [...area]; if (box && d) { b[2] = Math.max(b[2], d[0]); b[5] = Math.min(b[5], d[1]); }
    found = [...between(sys.entries, links.by, site, {box: b}), ...alone(sys.entries, site, {box: b}).out]; lap('runs against runs and plan');
    hidden = sys.entries.filter(e => e.line).map(({id, by, sys, what, sec, line, along, length, sides, holds, through, joins, part}) => ({id, by, sys, what, sec, line, along, length, sides, holds, through, joins, part}));
  }
  if (jobs.length) await new Promise((done, fail) => {
    let busy = 0; const many = Math.min(4, +(o.threads ?? 4), jobs.length);
    for (let i = 0; i < many; i++) { const w = new Worker(fileURLToPath(import.meta.url), {workerData: {clash: true, packs, checks, runs: o.runs, hidden},resourceLimits: {maxOldGenerationSizeMb: 6000}}), next = () => { const j = jobs.shift(); if (j) { busy++; w.postMessage(j); } else { w.terminate(); if (!busy) done(); } }; w.on('error', fail); w.on('message', r => { busy--; if (o.times) console.log(`x ${r.box[0].toFixed(0)} to ${r.box[3].toFixed(0)}: ${(r.n / 1e6).toFixed(2)}M triangles, ${r.time.toFixed(1)} s, ${r.list.length + r.hidden.out.length} found`); found.push(...r.hidden.out); passed.push(...r.hidden.pass); for (const f of r.list) { const k = f.check + f.a + f.b + f.at.map(v => v.toFixed(2)); if (!seen.has(k)) { seen.add(k); all.push(f); } } next(); }); next(); }
  });
  const want = o.part?.split(','), list = settle(all).filter(f => f.weight >= +(o.min ?? 1) && (!want || want.some(p => f.a.startsWith(p) || f.b.replace('the back of ', '').startsWith(p) || (f.a + ' ' + f.b).includes(' in ' + p)))), groups = gather(list);
  for (const c of CHECKS) if (checks.includes(c)) { const l = list.filter(f => f.check === c); console.log(`${c.padEnd(6)} ${String(l.length).padStart(6)} found, in ${groups.filter(g => g.check === c).length} sorts; weight 3: ${l.filter(f => f.weight === 3).length}, 2: ${l.filter(f => f.weight === 2).length}, 1: ${l.filter(f => f.weight === 1).length}`); }
  const line = f => `${f.at.map(f2).join()} ${f.deck || '-'}/${f.label}: ${f.text}`;
  if (o.all) for (const f of list.sort((a, b) => b.weight - a.weight || b.size - a.size).slice(0, +(o.limit ?? 1e9))) console.log(`${f.weight} ${f.check} [${f.a}] <> [${f.b}] ${line(f)}`);
  else for (const g of groups.slice(0, +(o.limit ?? 60))) { console.log(`${g.weight} ${g.check} ×${g.n} [${g.a}] <> [${g.b}]${g.long ? ` ${g.long.toFixed(1)} m in all` : ''}`); for (const f of g.list.slice(0, 2)) console.log('      ' + line(f)); }
  if (o.json && checks.length) writeFileSync(o.json, JSON.stringify(list));
  if (fit) {
    const once = new Set(), roles = o.by?.split(','); found = found.filter(f => { const k = [f.kind, f.a, f.b, ...f.at.map(v => v.toFixed(1))].join('|'); if (once.has(k) || roles && !roles.includes(f.by) && !roles.includes(f.with) || want && !want.some(p => f.a.startsWith(p) || f.b.startsWith(p))) return false; once.add(k); return true; });
    for (const f of found) Object.assign(f, site.place(f.at)); const out = new URL('../out/systems/', import.meta.url); mkdirSync(out, {recursive: true});
    const {by: _, ...rest} = links, whole = !box && !o.deck && !roles && !want, file = o.json ?? fileURLToPath(new URL(`${sys.pack}${whole ? '' : '-part'}.fit.json`, out)); writeFileSync(file, JSON.stringify({format: 1, pack: packs[0].name, systems: sys.pack, whole, box: box ?? null, deck: o.deck ?? null, found, passed, links: rest, departs: sys.departs ?? []}));
    console.log(told(found, passed, links, +(o.limit ?? 20), +(o.min ?? 1)).join('\n')); console.log('Written to ' + file);
  }
  console.log(`${((Date.now() - began) / 1000).toFixed(0)} s`);
}
