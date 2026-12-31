// The ship as something to touch: rays, and the surfaces near a point. It reads
// the same triangles that are drawn. They come in runs of 64 with a box round
// each run, so a question looks at a few hundred triangles and not at millions.
import type {Package, Box} from './renderer';
import type {Vec3} from '../../src/engine/math';
import {LEAF_BITS as LEAF, WORK, leafOf, partOf} from './bits.ts'; // WORK: a part of a machine, works.ts

export interface Hit { t: number; part: number; kind?: string }
interface Mesh { f: Float32Array; u: Uint32Array; i: Uint32Array; boxes: Map<number, Float32Array> }

const S = 8, SPOT = 20, RUN = 64 * 3;

export class Solid {
  private ship: Mesh; private things: Mesh; private s: Float32Array; private su: Uint32Array; private clear: Uint8Array; private soft: Uint8Array;
  private best = 0; private got = -1; pack: Package;
  // Streaming mode: per-cell meshes, whole-ship shell fallback, and per-kind meshes.
  streaming = false;
  private shellMesh: Mesh | null = null;
  private streamCells: {id: number; lo: Vec3; hi: Vec3; shellFrom: number; shellCount: number; ranges: {glass: boolean; from: number; count: number; lo: Vec3; hi: Vec3}[]}[] = [];
  private cellMeshes = new Map<number, Mesh>();
  private kindMeshes = new Map<string, Mesh>();
  private lastMesh: Mesh | null = null;
  corner = -1; // first index of the triangle the last ray met: what.mjs names it
  leaves = true; // whether rays meet the moving leaves of doors
  front = true; // whether the last ray met its face from before: from behind the page draws none
  carried = (_n: number): {t: Float32Array; row: number; gives?: boolean} | null => null; // where the parts of a machine are now; `gives`: a door, open for the walker

  constructor(pack: Package, geometry: ArrayBuffer, kinds: ArrayBuffer, spots: ArrayBuffer) {
    const mesh = (b: ArrayBuffer, nv: number, ni: number): Mesh => ({f: new Float32Array(b, 0, nv * S), u: new Uint32Array(b, 0, nv * S), i: new Uint32Array(b, nv * 32, ni), boxes: new Map()});
    const some = pack.placed > 0;
    this.pack = pack;
    this.streaming = !!(pack as any).stream && geometry.byteLength === 0;
    this.ship = this.streaming ? mesh(new ArrayBuffer(0), 0, 0) : mesh(geometry, pack.vertices, pack.indices);
    this.things = !this.streaming && some ? mesh(kinds, pack.kinds.vertices, pack.kinds.indices) : mesh(new ArrayBuffer(0), 0, 0);
    this.s = new Float32Array(spots); this.su = new Uint32Array(spots);
    this.clear = Uint8Array.from(pack.materials, (m: any) => m.kind === 'glass' ? 1 : 0);
    this.soft = Uint8Array.from(pack.materials, (m: any) => m.soft ? 1 : 0); // cloth that hangs in a doorway
  }

  setShell(verts: Uint8Array, indices: Uint32Array, cells: Solid['streamCells']) {
    const f = new Float32Array(verts.buffer, verts.byteOffset, verts.byteLength >> 2);
    const u = new Uint32Array(verts.buffer, verts.byteOffset, verts.byteLength >> 2);
    this.shellMesh = {f, u, i: indices, boxes: new Map()};
    this.streamCells = cells;
  }
  setCell(id: number, verts: Uint8Array, indices: Uint32Array) {
    const f = new Float32Array(verts.buffer, verts.byteOffset, verts.byteLength >> 2);
    const u = new Uint32Array(verts.buffer, verts.byteOffset, verts.byteLength >> 2);
    this.cellMeshes.set(id, {f, u, i: indices, boxes: new Map()});
  }
  dropCell(id: number) { this.cellMeshes.delete(id); }
  setKind(name: string, verts: Uint8Array, indices: Uint32Array) {
    // Only copy slice if this is a sub-view of a multi-kind pack so evicted packs release cleanly
    const vb = verts.byteOffset === 0 && verts.byteLength === verts.buffer.byteLength ? verts : verts.slice();
    const ib = indices.byteOffset === 0 && indices.byteLength === indices.buffer.byteLength ? indices : indices.slice();
    const f = new Float32Array(vb.buffer, vb.byteOffset, vb.byteLength >> 2);
    const u = new Uint32Array(vb.buffer, vb.byteOffset, vb.byteLength >> 2);
    this.kindMeshes.set(name, {f, u, i: ib, boxes: new Map()});
  }
  dropKind(name: string) { this.kindMeshes.delete(name); }

  // Warm boxes lazily in idle slices so startup isn't blocked scanning 25M+ triangles.
  // `boxes()` already builds any chunk on demand in <2 ms on first access.
  warm() {
    if (this.streaming) return;
    const jobs: [Mesh, number, number][] = [];
    for (const g of this.pack.groups) jobs.push([this.ship, g.from, g.count]);
    for (const k of Object.values(this.pack.kinds.list)) for (const r of k.ranges) jobs.push([this.things, r.from, r.count]);
    let idx = 0;
    const step = () => {
      const end = performance.now() + 6;
      while (idx < jobs.length && performance.now() < end) {
        const [m, from, count] = jobs[idx++];
        this.boxes(m, from, count);
      }
      if (idx < jobs.length) {
        if (typeof requestIdleCallback === 'function') requestIdleCallback(step);
        else setTimeout(step, 16);
      }
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(step);
    else setTimeout(step, 16);
  }
  private boxes(m: Mesh, from: number, count: number) {
    let b = m.boxes.get(from); if (b) return b;
    const n = Math.ceil(count / RUN), F = m.f, I = m.i; b = new Float32Array(n * 6);
    for (let c = 0; c < n; c++) {
      let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let i = from + c * RUN, e = Math.min(from + count, i + RUN); i < e; i++) {
        const v = I[i] * S, x = F[v], y = F[v + 1], z = F[v + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      b[c * 6] = x0; b[c * 6 + 1] = y0; b[c * 6 + 2] = z0; b[c * 6 + 3] = x1; b[c * 6 + 4] = y1; b[c * 6 + 5] = z1;
    }
    m.boxes.set(from, b);
    return b;
  }

  // Does the ray enter the box before the best hit so far?
  private meets(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, o: number[], q: number[]) {
    let a = 0, b = this.best, u = (x0 - o[0]) * q[0], v = (x1 - o[0]) * q[0];
    a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v));
    u = (y0 - o[1]) * q[1]; v = (y1 - o[1]) * q[1]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v));
    u = (z0 - o[2]) * q[2]; v = (z1 - o[2]) * q[2]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v));
    return a <= b;
  }
  private run(m: Mesh, from: number, count: number, o: number[], d: number[], q: number[]) {
    const B = this.boxes(m, from, count), F = m.f, U = m.u, I = m.i; let found = false;
    for (let c = 0, n = B.length / 6; c < n; c++) {
      const w = c * 6; if (!this.meets(B[w], B[w + 1], B[w + 2], B[w + 3], B[w + 4], B[w + 5], o, q)) continue;
      for (let i = from + c * RUN, end = Math.min(from + count, i + RUN); i < end; i += 3) {
        const a = I[i] * S, b = I[i + 1] * S, e = I[i + 2] * S;
        const ax = F[a], ay = F[a + 1], az = F[a + 2], ux = F[b] - ax, uy = F[b + 1] - ay, uz = F[b + 2] - az, vx = F[e] - ax, vy = F[e + 1] - ay, vz = F[e + 2] - az;
        const px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-12) continue;
        const k = 1 / det, tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az, s = (tx * px + ty * py + tz * pz) * k;
        if (s < 0 || s > 1) continue;
        const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, t = (d[0] * qx + d[1] * qy + d[2] * qz) * k;
        if (t < 0 || s + t > 1) continue;
        const l = (vx * qx + vy * qy + vz * qz) * k;
        if (l > .03 && l < this.best && !this.clear[U[a + 6]] && (this.leaves || !(U[a + 7] & LEAF))) { this.best = l; this.got = partOf(U[a + 7]); this.corner = i; this.lastMesh = m; this.front = det > 0; found = true; }
      }
    }
    return found;
  }

  // First thing a ray meets. Clear glass lets it through.
  cast(o: Vec3, d: Vec3, far = 500, things = true): Hit | null {
    const over = (d: number[]) => [1 / (d[0] || 1e-12), 1 / (d[1] || 1e-12), 1 / (d[2] || 1e-12)], q = over(d), P = this.pack, s = this.s;
    this.best = far; let part = -1, kind: string | undefined;
    if (this.streaming) {
      for (const c of this.streamCells) {
        if (!this.meets(c.lo[0], c.lo[1], c.lo[2], c.hi[0], c.hi[1], c.hi[2], o, q)) continue;
        const m = this.cellMeshes.get(c.id);
        if (m) {
          for (const g of c.ranges) if (!g.glass && this.meets(g.lo[0], g.lo[1], g.lo[2], g.hi[0], g.hi[1], g.hi[2], o, q) && this.run(m, g.from, g.count, o, d, q)) { part = this.got; kind = undefined; }
        } else if (this.shellMesh && c.shellCount > 0) {
          if (this.run(this.shellMesh, c.shellFrom, c.shellCount, o, d, q)) { part = this.got; kind = undefined; }
        }
      }
      if (things) for (const g of P.stands) if (this.meets(g.lo[0], g.lo[1], g.lo[2], g.hi[0], g.hi[1], g.hi[2], o, q)) {
        const baseK = P.kinds.list[g.kind];
        let kName = g.kind, km = this.kindMeshes.get(kName);
        if (!km && baseK.forms?.far?.kind) { kName = baseK.forms.far.kind; km = this.kindMeshes.get(kName); }
        if (!km) continue;
        const K = P.kinds.list[kName], R = Math.hypot(Math.max(-K.lo[0], K.hi[0]), Math.max(-K.lo[1], K.hi[1]));
        for (let n = g.first; n < g.first + g.count; n++) {
          const w = n * SPOT, r = R * Math.max(s[w + 4], s[w + 5]);
          if (!this.meets(s[w] - r, s[w + 1] - r, s[w + 2] + K.lo[2] * s[w + 6], s[w] + r, s[w + 1] + r, s[w + 2] + K.hi[2] * s[w + 6], o, q)) continue;
          const c = Math.cos(s[w + 3]), k = Math.sin(s[w + 3]), back = (x: number, y: number, z: number) => [(x * c + y * k) / s[w + 4], (y * c - x * k) / s[w + 5], z / s[w + 6]];
          const oo = back(o[0] - s[w], o[1] - s[w + 1], o[2] - s[w + 2]), dd = back(d[0], d[1], d[2]), qq = over(dd);
          for (const a of K.ranges) if ((!a.glass || a.as && a.as !== 'flame') && this.run(km, a.from, a.count, oo, dd, qq)) { part = partOf(this.su[w + 7]); kind = g.kind; }
        }
      }
      return part < 0 ? null : {t: this.best, part, kind};
    }
    for (const g of P.groups) if (!g.glass && this.meets(g.lo[0], g.lo[1], g.lo[2], g.hi[0], g.hi[1], g.hi[2], o, q) && this.run(this.ship, g.from, g.count, o, d, q)) { part = this.got; kind = undefined; }
    if (things) for (const g of P.stands) if (this.meets(g.lo[0], g.lo[1], g.lo[2], g.hi[0], g.hi[1], g.hi[2], o, q)) {
      const K = P.kinds.list[g.kind], R = Math.hypot(Math.max(-K.lo[0], K.hi[0]), Math.max(-K.lo[1], K.hi[1]));
      for (let n = g.first; n < g.first + g.count; n++) {
        const w = n * SPOT, r = R * Math.max(s[w + 4], s[w + 5]);
        if (!this.meets(s[w] - r, s[w + 1] - r, s[w + 2] + K.lo[2] * s[w + 6], s[w] + r, s[w + 1] + r, s[w + 2] + K.hi[2] * s[w + 6], o, q)) continue;
        const c = Math.cos(s[w + 3]), k = Math.sin(s[w + 3]), back = (x: number, y: number, z: number) => [(x * c + y * k) / s[w + 4], (y * c - x * k) / s[w + 5], z / s[w + 6]];
        const oo = back(o[0] - s[w], o[1] - s[w + 1], o[2] - s[w + 2]), dd = back(d[0], d[1], d[2]), qq = over(dd);
        for (const a of K.ranges) if ((!a.glass || a.as && a.as !== 'flame') && this.run(this.things, a.from, a.count, oo, dd, qq)) { part = partOf(this.su[w + 7]); kind = g.kind; }
      }
    }
    return part < 0 ? null : {t: this.best, part, kind};
  }

  // What the last ray met is made of. `kind` as the hit names it.
  material(kind?: string): string { const m = this.streaming ? this.lastMesh : (kind ? this.things : this.ship); return !m || this.corner < 0 ? '' : (this.pack.materials as any[])[m.u[m.i[this.corner] * S + 6]]?.name ?? ''; }

  // Corners of every triangle that reaches into the box, nine numbers each.
  // Panes count. The moving leaves of doors do not: they give way.
  near(lo: Vec3, hi: Vec3): number[] {
    const out: number[] = [], P = this.pack, s = this.s, apart = (b: Box) => b.lo[0] > hi[0] || b.hi[0] < lo[0] || b.lo[1] > hi[1] || b.hi[1] < lo[1] || b.lo[2] > hi[2] || b.hi[2] < lo[2];
    let carried: {t: Float32Array; row: number; gives?: boolean} | null = null, opens = false; const parts = (P as any).kinds?.parts;
    const take = (m: Mesh, from: number, count: number, a: number[], b: number[], put: (x: number, y: number, z: number) => void) => {
      const B = this.boxes(m, from, count), F = m.f, I = m.i;
      for (let c = 0, n = B.length / 6; c < n; c++) {
        const w = c * 6; if (B[w] > b[0] || B[w + 3] < a[0] || B[w + 1] > b[1] || B[w + 4] < a[1] || B[w + 2] > b[2] || B[w + 5] < a[2]) continue;
        for (let i = from + c * RUN, end = Math.min(from + count, i + RUN); i < end; i += 3) {
          const p = I[i] * S, q = I[i + 1] * S, r = I[i + 2] * S;
          if (this.soft[m.u[p + 6]]) continue; // a curtain gives way as well
          const l = m.u[p + 7]; if (l & LEAF && (carried || opens || !(l & WORK))) continue; // a machine at rest is solid, but for a door the page opens
          if (F[p] > b[0] && F[q] > b[0] && F[r] > b[0] || F[p] < a[0] && F[q] < a[0] && F[r] < a[0] || F[p + 1] > b[1] && F[q + 1] > b[1] && F[r + 1] > b[1] || F[p + 1] < a[1] && F[q + 1] < a[1] && F[r + 1] < a[1] || F[p + 2] > b[2] && F[q + 2] > b[2] && F[r + 2] > b[2] || F[p + 2] < a[2] && F[q + 2] < a[2] && F[r + 2] < a[2]) continue;
          put(F[p], F[p + 1], F[p + 2]); put(F[q], F[q + 1], F[q + 2]); put(F[r], F[r + 1], F[r + 2]);
        }
      }
    };
    if (this.streaming) {
      for (const c of this.streamCells) {
        if (apart(c)) continue;
        const m = this.cellMeshes.get(c.id);
        if (m) {
          for (const g of c.ranges) if (!apart(g)) take(m, g.from, g.count, lo, hi, (x, y, z) => { out.push(x, y, z); });
        } else if (this.shellMesh && c.shellCount > 0) {
          take(this.shellMesh, c.shellFrom, c.shellCount, lo, hi, (x, y, z) => { out.push(x, y, z); });
        }
      }
    } else {
      for (const g of P.groups) if (!apart(g)) take(this.ship, g.from, g.count, lo, hi, (x, y, z) => { out.push(x, y, z); });
    }
    for (const g of P.stands) if (!apart(g)) {
      const baseKind = P.kinds.list[g.kind];
      let kName = g.kind, km = this.streaming ? this.kindMeshes.get(kName) : this.things;
      if (this.streaming && !km && baseKind.forms?.far?.kind) { kName = baseKind.forms.far.kind; km = this.kindMeshes.get(kName); }
      if (!km) continue;
      const kind = P.kinds.list[kName], K = kind.sweep ?? kind, R = Math.hypot(Math.max(-K.lo[0], K.hi[0]), Math.max(-K.lo[1], K.hi[1])); opens = !!parts?.[kind.part]?.opens;
      for (let n = g.first; n < g.first + g.count; n++) {
        const w = n * SPOT, sx = s[w + 4], sy = s[w + 5], sz = s[w + 6], r = R * Math.max(sx, sy), x = s[w], y = s[w + 1], z = s[w + 2];
        if (x - r > hi[0] || x + r < lo[0] || y - r > hi[1] || y + r < lo[1] || z + K.lo[2] * sz > hi[2] || z + K.hi[2] * sz < lo[2]) continue;
        const c = Math.cos(s[w + 3]), k = Math.sin(s[w + 3]), mx = (lo[0] + hi[0]) / 2 - x, my = (lo[1] + hi[1]) / 2 - y, ex = (hi[0] - lo[0]) / 2, ey = (hi[1] - lo[1]) / 2;
        const X = mx * c + my * k, Y = my * c - mx * k, rx = ex * Math.abs(c) + ey * Math.abs(k), ry = ex * Math.abs(k) + ey * Math.abs(c);
        const a = [(X - rx) / sx, (Y - ry) / sy, (lo[2] - z) / sz], b = [(X + rx) / sx, (Y + ry) / sy, (hi[2] - z) / sz];
        const put = (u: number, v: number, h: number) => { u *= sx; v *= sy; out.push(x + u * c - v * k, y + u * k + v * c, z + h * sz); };
        carried = this.carried(n); for (const q of kind.ranges) take(km, q.from, q.count, a, b, put);
        if (!carried || carried.gives) continue;
        // One that has left its place: its parts where they are now.
        const {t, row} = carried, F = km.f, U = km.u, I = km.i, e = new Float64Array(9);
        for (const q of kind.ranges) for (let i = q.from; i < q.from + q.count; i += 3) {
          const l = U[I[i] * S + 7]; if (!(l & WORK)) continue; const o = (row + leafOf(l) % (1 << 17) * 3) * 4;
          for (let j = 0; j < 3; j++) { const m = I[i + j] * S; for (let d = 0; d < 3; d++) e[j * 3 + d] = t[o + d * 4] * F[m] + t[o + d * 4 + 1] * F[m + 1] + t[o + d * 4 + 2] * F[m + 2] + t[o + d * 4 + 3]; }
          if ([0, 1, 2].some(d => Math.min(e[d], e[d + 3], e[d + 6]) > b[d] || Math.max(e[d], e[d + 3], e[d + 6]) < a[d])) continue;
          for (let j = 0; j < 9; j += 3) put(e[j], e[j + 1], e[j + 2]);
        }
      }
      carried = null;
    }
    return out;
  }
}
