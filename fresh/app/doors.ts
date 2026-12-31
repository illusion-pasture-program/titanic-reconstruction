// Doors open for whoever walks at them and shut after. Each turns one way only, as it is hung
// (pack.ways); one of which nobody knows the way opens away from the walker.
//
// The table goes to the graphics card as rows of four numbers:
//   0                first row of the kinds, first row of the things set down
//   1 .. n           leaf drawn in place: hinge x, hinge y, angle
//   then two a leaf  leaf of a kind: its two edges; slot, which edge is hung
//   then one each    thing set down: angle of slot 0, of slot 1, edge if free
//   then four a leaf the light on both sides of one drawn in place (lit(), below); the fourth
//                    number of its own row says where they begin, 0 if nobody knows
import type {Package} from './renderer';
import type {Vec3} from '../../src/engine/math';
import type {Solid} from './solid';
import {OPEN, swing} from './leaf.ts';

export interface Leaf { a: Vec3; b: Vec3; hung: string; part: number }
interface Door { a: Vec3; b: Vec3; hinge: [number, number]; mid: [number, number]; long: number; turning: boolean; row: number; slot: number; angle: number; to: number; way: number /* 1 or -1: the only way it turns; 0: away from the walker */ }
export type Way = [number, number, number, number, number]; // the middle of a doorway of the plan and the side its leaf opens to

const REACH = 1.75, CODE: Record<string, number> = {'': 0, a: 1, b: 2, mid: 3};
// A single leaf is drawn from both faces of its wall, sometimes by different
// rooms. All of them must hang it from the same edge.
const first = (a: number[], b: number[]) => a[0] + a[1] * .37 <= b[0] + b[1] * .37;

// The way the free edge of a leaf goes when it begins to turn by a positive angle.
const side = (d: Door): [number, number] => { const f = d.hinge[0] === d.a[0] && d.hinge[1] === d.a[1] ? d.b : d.a; return [-(f[1] - d.hinge[1]) / d.long, (f[0] - d.hinge[0]) / d.long]; };

// How far somebody at X, Y stands from a doorway from a to b, and whether they
// come to go through it: they stand in it, or going straight on they would pass.
export function meets(a: ArrayLike<number>, b: ArrayLike<number>, X: number, Y: number, gx: number, gy: number): {gap: number; wanted: boolean} {
  const ex = b[0] - a[0], ey = b[1] - a[1], px = X - a[0], py = Y - a[1], on = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey))), gap = Math.hypot(px - ex * on, py - ey * on);
  if (gap < .42 || !gx && !gy) return {gap, wanted: gap < .42};
  const den = gx * ey - gy * ex; if (Math.abs(den) < 1e-6) return {gap, wanted: false};
  const t = -(px * ey - py * ex) / den, w = -(px * gy - py * gx) / den; return {gap, wanted: t > 0 && t < REACH && w > -.25 && w < 1.25};
}

export class Doors {
  private solid: Solid | null; table: Float32Array; list: Door[] = []; changed = new Set<number>(); private moving = new Set<Door>();
  // Optional streaming hook: returns false while the room on the far side of a door is still arriving.
  ready: ((p: Vec3) => boolean) | null = null;
  // With the ship's surfaces each leaf stops before the bed, table or wall in its way (leaf.ts);
  // looked for once, when it first opens. Without them every leaf opens as far as it can.
  private known = new Map<Door, {way: number; most: number}>();
  private swing(d: Door, way: number) {
    if (!this.solid) return {way, most: OPEN};
    let s = this.known.get(d); if (!s || !d.way && s.way !== way) this.known.set(d, s = swing(d, this.solid, way)); return s;
  }
  constructor(pack: Package, spots: ArrayBuffer, solid: Solid | null = null) {
    this.solid = solid;
    const [ship, kinds] = pack.leaves ?? [[], []], s = new Float32Array(spots), K = 1 + ship.length, T = K + kinds.length * 2;
    const t = this.table = new Float32Array((T + Math.max(1, pack.placed)) * 4); t[0] = K; t[1] = T;
    const add = (a: Vec3, b: Vec3, hung: string, row: number, slot: number) => {
      const atA = hung === 'a' || hung === '' && first(a, b), mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const hinge: [number, number] = hung === 'mid' ? mid : atA ? [a[0], a[1]] : [b[0], b[1]];
      this.list.push({a, b, hinge, mid, long: Math.hypot(b[0] - a[0], b[1] - a[1]), turning: hung === 'mid', row, slot, angle: 0, to: 0, way: 0});
      return hinge;
    };
    ship.forEach((l, i) => { const h = add(l.a, l.b, l.hung, 1 + i, 2); t[(1 + i) * 4] = h[0]; t[(1 + i) * 4 + 1] = h[1]; });
    const of = new Map<number, Leaf[]>();
    kinds.forEach((l, i) => { t.set([l.a[0], l.a[1], l.b[0], l.b[1], l.hung === 'b' ? 1 : 0, CODE[l.hung]], (K + i * 2) * 4); of.set(l.part, [...of.get(l.part) ?? [], l]); });
    for (const g of pack.stands) for (const l of of.get(pack.kinds.list[g.kind].part) ?? []) for (let n = g.first; n < g.first + g.count; n++) {
      const w = n * 20, c = Math.cos(s[w + 3]), k = Math.sin(s[w + 3]), out = (p: Vec3): Vec3 => { const x = p[0] * s[w + 4], y = p[1] * s[w + 5]; return [s[w] + x * c - y * k, s[w + 1] + x * k + y * c, s[w + 2] + p[2] * s[w + 6]]; };
      const a = out(l.a), b = out(l.b); add(a, b, l.hung, T + n, l.hung === 'b' ? 1 : 0); t[(T + n) * 4 + 2] = first(a, b) ? 0 : 1;
    }
    // Which way each opens (ship/door-ways.mjs): the wall is up to .05 beside the leaf, a pair is a leaf to each side.
    const cells = new Map<string, Way[]>(); for (const w of pack.ways ?? []) { const c = `${Math.floor(w[0])},${Math.floor(w[1])}`; cells.set(c, [...cells.get(c) ?? [], w]); }
    if (cells.size) for (const d of this.list) if (!d.turning) {
      let best: Way | undefined, least = d.long / 2 + .12; const [x, y] = d.mid;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const w of cells.get(`${Math.floor(x) + i},${Math.floor(y) + j}`) ?? []) {
        const off = Math.hypot(w[0] - x, w[1] - y), along = Math.abs((d.b[0] - d.a[0]) * w[3] + (d.b[1] - d.a[1]) * w[4]) / d.long, out = Math.abs((w[0] - x) * w[3] + (w[1] - y) * w[4]);
        if (off < least && along < .1 && out < .12 && Math.abs(w[2] - d.a[2]) < .9) { best = w; least = off; }
      }
      if (best) { const free = d.hinge[0] === d.a[0] && d.hinge[1] === d.a[1] ? d.b : d.a; d.way = (free[0] - d.hinge[0]) * best[4] - (free[1] - d.hinge[1]) * best[3] > 0 ? 1 : -1; }
    }
  }

  // A leaf is baked shut, a face to each side of its wall. Turned, both stand in the room it opens to; yet each
  // took its own light along: the face of a dark passage came into a lit cabin black, that of the open deck
  // orange in the dusk with the sky in its varnish (owner's notes 84 and 98). So the page needs the light of both
  // sides, by day and by lamps, and mixes in that of the room as the leaf turns (vs in scene.wgsl). It is read
  // from the leaf's own two faces, at two thirds of their points in order of light: many lie in a groove or in the frame.
  lit(geo: ArrayBuffer, light: ArrayBuffer, vertices: number, stride = 32) {
    const L = this.list.filter(d => d.slot === 2 && !d.turning), by = new Map<number, Door>(L.map(d => [d.row, d])); if (!L.length) return;
    const w = stride / 4, U = new Uint32Array(geo, 0, vertices * w), N = new Int8Array(geo, 0, vertices * stride), B = new Uint8Array(light), of = new Map<number, number[][]>();
    for (let v = 0; v < vertices; v++) {
      const leaf = U[v * w + 7] >>> 13 & 0x23fff; if (!leaf || leaf >= 0x20000) continue; const d = by.get(leaf); if (!d) continue;
      const e = side(d), o = (N[v * stride + 12] * e[0] + N[v * stride + 13] * e[1]) / 127; if (Math.abs(o) < .9) continue;
      let l = of.get(leaf); if (!l) of.set(leaf, l = [[], []]); l[o > 0 ? 0 : 1].push(v);
    }
    const from = this.table.length / 4, t = new Float32Array((from + of.size * 4) * 4); t.set(this.table); let row = from;
    const at = (v: number, k: number) => { const o = v * 8 + k * 4, m = 2 ** (B[o + 3] - 136); return [B[o] * m, B[o + 1] * m, B[o + 2] * m]; };
    // By day and whether indoors, then by lamps.
    const faces = new Map([...of].map(([leaf, l]) => [leaf, l.map(list => list.length ? [0, 1].flatMap(k => {
      const c = list.map(v => at(v, k)).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]); return [...c[Math.floor((c.length - 1) * .67)], k === 0 && list.filter(v => U[v * w + 7] >>> 31).length * 5 >= list.length ? 1 : 0]; // only the first corner of a triangle bears the mark (within.mjs)
    }) : null)]));
    const cells = new Map<string, number[]>(), cell = (d: Door, i = 0, j = 0) => `${Math.floor(d.mid[0]) + i},${Math.floor(d.mid[1]) + j}`; for (const leaf of of.keys()) { const c = cell(by.get(leaf)!); cells.set(c, [...cells.get(c) ?? [], leaf]); }
    // Where two rooms each drew their own face of one leaf, the other face is that of the twin.
    const twin = (leaf: number, s: number) => {
      const d = by.get(leaf)!, e = side(d);
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of cells.get(cell(d, i, j)) ?? []) {
        const q = by.get(o)!; if (o === leaf || Math.hypot(q.mid[0] - d.mid[0], q.mid[1] - d.mid[1]) > .12 || Math.abs(q.a[2] - d.a[2]) > .5) continue;
        const g = side(q), f = faces.get(o)![g[0] * e[0] + g[1] * e[1] > 0 ? s : 1 - s]; if (f) return f;
      }
      return null;
    };
    for (const leaf of of.keys()) { const l = faces.get(leaf)!.map((f, s) => f ?? twin(leaf, s)); if (!l[0] || !l[1]) continue; t.set([...l[0], ...l[1]], row * 4); t[leaf * 4 + 3] = row; row += 4; }
    this.table = t;
  }

  // Loads the precomputed door-lit table (from door-lit.bin.gz) for streamed packages.
  loadLit(buf: ArrayBuffer) {
    const dv = new DataView(buf), count = dv.getUint32(0, true);
    if (!count) return;
    const from = this.table.length / 4, t = new Float32Array((from + count * 4) * 4);
    t.set(this.table);
    let row = from, at = 4;
    for (let i = 0; i < count; i++) {
      const leaf = dv.getUint32(at, true); at += 4;
      for (let k = 0; k < 16; k++) { t[row * 4 + k] = dv.getFloat32(at, true); at += 4; }
      t[leaf * 4 + 3] = row;
      row += 4;
    }
    this.table = t;
  }

  // Doors that water burst, or that people left standing open, by this time of
  // the night. `null` when it is no longer that night.
  private held = new Map<number, Door>(); private byRow = new Map<number, Door>();
  flood(events: [number, number, string][], time: number | null) {
    if (!this.byRow.size) for (const d of this.list) if (d.slot === 2) this.byRow.set(d.row, d);
    for (const [leaf, at] of events) {
      const d = this.byRow.get(leaf), on = time !== null && at <= time; if (!d || this.held.has(leaf) === on) continue;
      if (on) this.held.set(leaf, d); else this.held.delete(leaf);
      const s = this.swing(d, d.way || (leaf % 2 ? 1 : -1)); d.to = on ? s.way * Math.min(s.most, OPEN * (.75 + .25 * (leaf * .618 % 1))) : 0; this.moving.add(d);
    }
  }

  // `eye` and the way it is going. Returns true while anything moves.
  step(dt: number, feet: Vec3, going: [number, number]): boolean {
    const [X, Y, Z] = feet, l = Math.hypot(...going), gx = l ? going[0] / l : 0, gy = l ? going[1] / l : 0;
    for (const d of this.list) {
      if (this.held.size && this.held.get(d.row) === d) continue;
      if (Math.abs(d.a[2] - Z) > 1.3 || Math.abs(d.mid[0] - X) > 4 || Math.abs(d.mid[1] - Y) > 4) { if (d.to) { d.to = 0; this.moving.add(d); } continue; }
      const {gap, wanted} = meets(d.a, d.b, X, Y, gx, gy);
      if (d.to) { if (gap > 1.5 + d.long * .5) { d.to = 0; this.moving.add(d); } continue; }
      if (!wanted) continue;
      if (this.ready) {
        const dx = d.mid[0] - X, dy = d.mid[1] - Y, dl = Math.hypot(dx, dy) || 1;
        if (!this.ready([d.mid[0] + dx / dl * 1.2, d.mid[1] + dy / dl * 1.2, Z + 1.0])) continue;
      }
      const free = d.hinge[0] === d.a[0] && d.hinge[1] === d.a[1] ? d.b : d.a, side = (free[0] - d.hinge[0]) * (Y - d.hinge[1]) - (free[1] - d.hinge[1]) * (X - d.hinge[0]);
      const s = this.swing(d, d.way || (side > 0 ? -1 : 1)); d.to = s.way * s.most; this.moving.add(d);
    }
    for (const d of this.moving) {
      const gap = d.to - d.angle, k = Math.min(Math.abs(gap), dt * (d.to ? 5.2 : 2.6)); d.angle += Math.sign(gap) * k;
      if (Math.abs(d.to - d.angle) < 1e-4) { d.angle = d.to; this.moving.delete(d); }
      this.table[d.row * 4 + d.slot] = d.angle; this.changed.add(d.row);
    }
    return this.moving.size > 0;
  }
}
