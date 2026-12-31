// Near and far forms of one object. Which of them is drawn follows from how
// large the object is on the screen, so a long lens brings the fine one too.
// When that changes, both are drawn for a quarter of a second, each in its share
// of the samples of every pixel, so that nothing jumps; then one alone. Until 25
// December the share hung on the size: who stood still at the limit saw the two
// mixed for ever, stripes over the compass in the wheelhouse.
import type {Camera, Package, Stand} from './renderer';

// So many of one kind, from `first` of the table; `part`: of the rows that change.
export interface Run { kind: string; first: number; count: number; part?: boolean }
export const PLAY = 1.06, SPAN = .25, MOST = 1024, ROW = 20; // MOST: rows for what changes at one time, CHANGING in glass.wgsl; PLAY: by how much a size must pass the limit before the form changes back

// Which form at a size: 1 near, 2 its own, 3 far. `held`: the one it has now, 0 none yet.
interface Limits { near?: {px: number}; far?: {px: number} }
export const formAt = (px: number, F: Limits, held = 0) => {
  const near = F.near ? F.near.px * (held === 1 ? 1 / PLAY : held ? PLAY : 1) : Infinity, far = F.far ? F.far.px * (held === 3 ? PLAY : held ? 1 / PLAY : 1) : 0;
  return px >= near ? 1 : px < far ? 3 : 2;
};
// Share of the form that comes, so many seconds after the change began.
export const shareOf = (gone: number) => { const t = gone / SPAN; return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); };
// Which form each thing had when last drawn, for one eye. The page has one, a film its own.
export class Memory {
  now = -Infinity; before = -Infinity; mixing = false; // mixing: a change is not over, so another picture is needed
  held: Uint8Array; was: Uint8Array; since: Float64Array; at: Float64Array;
  done = new Map<number, {out: Run[]; rows: Float32Array; from: Uint32Array}>(); // film: a picture is drawn several times over, and others in between
  constructor(n: number) { this.held = new Uint8Array(n); this.was = new Uint8Array(n); this.since = new Float64Array(n); this.at = new Float64Array(n).fill(-Infinity); }
  // After a cut nothing has been seen yet.
  forget() { this.now = this.before = -Infinity; this.at.fill(-Infinity); this.done.clear(); this.mixing = false; }
}
// What glass.wgsl reads as `keep`: eight bits of share and one for the half that goes.
export const keepBits = (share: number, goes: boolean) => ((goes ? 256 : 0) | Math.max(1, Math.min(254, Math.round(share * 255)))) << 16;
// Is a ball wholly beyond the left or right (lower or upper) side of the view?
// a and b are the lens: x on the screen = (a X + b Z) / -Z.
const beyond = (a: number, b: number, X: number, Z: number, R: number) => { const x = a * X + b * Z; return x + Z > R * Math.hypot(a, b + 1) || -x + Z > R * Math.hypot(a, b - 1); };

// Aboard, decks more than 6 m above or below the eye are hidden, but for wells:
// casings, hatches and stairs, down which one sees what lies near to the side.
// Without that last limit every view would pay for decks nobody sees.
interface Box { lo: number[]; hi: number[] }
export const inReach = (b: Box, e: number[]) => Math.max(b.lo[2] - e[2], e[2] - b.hi[2]) < 6 || b.hi[2] - b.lo[2] > 5
  || Math.hypot(Math.max(b.lo[0] - e[0], 0, e[0] - b.hi[0]), Math.max(b.lo[1] - e[1], 0, e[1] - b.hi[1])) < 14;

// A compartment shut off by whole walls: what is set down in it is drawn only for an eye within it, or
// near one of its doors or skylights. The steering gear, 220,000 triangles, was drawn from the
// third-class rooms before it and from the sea. `ways`: door or skylight and how near.
// The holds and stores with their goods come with the ship (`shut` in ship.json, written by
// ship/trades/stowage.mjs). `ring`: the walls, where the room is no plain box. `kind`: only things
// whose name begins so, for a box about a room with corners holds pieces of its neighbours too.
export interface Closed { lo: number[]; hi: number[]; ways: number[][]; ring?: number[][]; kind?: string }
const SHUT: Closed[] = [{lo: [-9.4, -11, 20.3], hi: [7.68, 11, 24.2], ways: [[7.65, 1.68, 21.8, 7], [4.6, 3.1, 24.5, 7], [4.6, -3.1, 24.5, 7]]}];
const within = (r: Closed, p: number[]) => {
  if (!r.lo.every((v, i) => p[i] > v && p[i] < r.hi[i])) return false; if (!r.ring) return true;
  let odd = false; for (let i = 0, j = r.ring.length - 1; i < r.ring.length; j = i++) { const [x, y] = r.ring[i], [u, v] = r.ring[j]; if (y > p[1] !== v > p[1] && p[0] < (u - x) * (p[1] - y) / (v - y) + x) odd = !odd; } return odd;
};
export const shut = (b: Box & {out?: boolean; kind?: string}, e: number[], more?: Closed[]) => {
  if (b.out) return false; const hides = (r: Closed) => (!r.kind || !!b.kind?.startsWith(r.kind)) && within(r, [0, 1, 2].map(i => (b.lo[i] + b.hi[i]) / 2)) && !within(r, e) && !r.ways.some(([x, y, z, near]) => Math.hypot(e[0] - x, e[1] - y, e[2] - z) < near);
  return SHUT.some(hides) || !!more && more.some(hides);
};

/** Those of one kind that are there now, as runs [first, how many]. What is not there throws no shadow: the coils of
 *  the boats' falls lie on deck in the night only, and their rings of shade lay there by day (note 88). */
export function present(s: {first: number; count: number}, where: (n: number) => number[] | false | null): [number, number][] {
  const out: [number, number][] = []; let from = s.first;
  for (let n = s.first; n < s.first + s.count; n++) if (where(n) === false) { if (n > from) out.push([from, n - from]); from = n + 1; }
  if (s.first + s.count > from) out.push([from, s.first + s.count - from]); return out;
}

// The open deck hides what stands in the air below it, the chairs of the
// promenade, from whoever is above it and inboard of the rail (#2062). `weather`:
// the height of the open deck at every 2 m, from 10 m abaft the perpendicular.
export function decked(b: Box, e: number[], weather?: number[]): boolean {
  if (!weather || b.lo[1] < -13.9 || b.hi[1] > 13.9 || Math.abs(e[1]) > 13.6) return false; // from the rail one looks down her side
  const at = (x: number) => Math.round((x + 10) / 2), from = at(Math.min(b.lo[0], e[0])), to = at(Math.max(b.hi[0], e[0])), top = weather[at((b.lo[0] + b.hi[0]) / 2)];
  if (!(e[2] > top + .5) || b.hi[2] > top - .5) return false;
  for (let i = from; i <= to; i++) if (!(weather[i] > top - .5)) return false; // over a well one looks in under the deck
  return true;
}

export class Forms {
  changing = new Float32Array(MOST * ROW); rows = 0;
  from = new Uint32Array(MOST); // which thing each of these rows is
  private bits = new Uint32Array(this.changing.buffer);
  private at: Float32Array; private size = new Map<string, {mid: number; r: number; all: number}>();

  private pack: Package;
  where = (_n: number): number[] | false | null => null; // of what has left its place altogether, a boat on the sea: its new one, or false if it is not there now (works.ts)

  constructor(pack: Package, spots: ArrayBuffer) {
    this.pack = pack; this.at = new Float32Array(spots);
    for (const [name, k] of Object.entries(pack.kinds.list)) if (k.forms) {
      for (const f of Object.values(k.forms)) if (!pack.kinds.list[f.kind]) throw Error(`${name} has a form ${f.kind} that was not drawn`);
      const mid = (k.lo[2] + k.hi[2]) / 2, w = k.sweep; // `all`: how far a machine reaches on its ways
      this.size.set(name, {mid, r: Math.hypot(k.hi[0] - k.lo[0], k.hi[1] - k.lo[1], k.hi[2] - k.lo[2]) / 2, all: w ? Math.hypot(Math.max(-w.lo[0], w.hi[0]), Math.max(-w.lo[1], w.hi[1]), Math.max(mid - w.lo[2], w.hi[2] - mid)) : 0});
    }
  }

  // The things to draw, in the same order. Those with several forms are looked
  // at one by one, and left out where they are not in view. `mem` and `clock`, in
  // seconds: the eye that moves about, whose changes take their time. Without
  // them (a still, the picture of a room, her sides) the size alone decides.
  // A film keeps its last pictures (`keeps`), for each is drawn several times.
  memory = () => new Memory(this.at.length / ROW);
  pick(stands: Stand[], cam: Camera, clock = 0, mem: Memory | null = null, keeps = false): Run[] {
    this.rows = 0; if (!this.size.size) return stands;
    if (mem) {
      const old = keeps && mem.done.get(clock); if (old) { this.changing.set(old.rows); this.from.set(old.from); this.rows = old.from.length; return old.out; }
      if (clock < mem.now) mem.forget(); if (clock > mem.now) { mem.before = mem.now; mem.now = clock; } mem.mixing = false;
    }
    const out: Run[] = [], K = this.pack.kinds.list, V = cam.view, P = cam.proj, e = cam.eye, A = this.at;
    for (const s of stands) {
      const F = K[s.kind].forms, z = this.size.get(s.kind); if (!F || !z) { out.push(s); continue; }
      let run: Run | null = null;
      const add = (kind: string, i: number) => { if (run && run.kind === kind && run.first + run.count === i) run.count++; else out.push(run = {kind, first: i, count: 1}); };
      const half = (kind: string, i: number, share: number, goes: boolean) => {
        const o = this.rows * ROW; this.changing.set(A.subarray(i * ROW, i * ROW + ROW), o); this.bits[o + 7] = (this.bits[o + 7] & 0xb8001fff | keepBits(share, goes)) >>> 0;
        this.from[this.rows] = i; out.push({kind, first: this.rows++, count: 1, part: true});
      };
      for (let i = s.first; i < s.first + s.count; i++) {
        const w = this.where(i); if (w === false) continue;
        const o = i * ROW, k = Math.max(A[o + 4], A[o + 5], A[o + 6]), x = (w ? w[0] : A[o]) - e[0], y = (w ? w[1] : A[o + 1]) - e[1], h = (w ? w[2] : A[o + 2]) + z.mid * A[o + 6] - e[2];
        const X = V[0] * x + V[4] * y + V[8] * h, Y = V[1] * x + V[5] * y + V[9] * h, Z = V[2] * x + V[6] * y + V[10] * h; // Z < 0 in front
        const r = z.r * k, R = Math.max(r * 1.5, z.all * k); // a thing may stand to one side of its origin
        if (Z > R || beyond(P[0], P[8], X, Z, R) || beyond(P[5], P[9], Y, Z, R)) continue;
        const px = 2 * r * cam.focal / Math.max(1e-3, Math.hypot(x, y, h)), kind = (f: number) => f === 1 ? F.near!.kind : f === 3 ? F.far!.kind : s.kind;
        if (!mem) { add(kind(formAt(px, F)), i); continue; }
        // Not in the last picture: first sight, no change. A change once begun is finished before the next.
        const held = mem.at[i] >= mem.before && mem.at[i] > -Infinity ? mem.held[i] : 0; mem.at[i] = clock; if (!held) mem.since[i] = -Infinity;
        if (!held || clock - mem.since[i] >= SPAN) { const f = formAt(px, F, held); if (f !== held) { mem.was[i] = held; mem.since[i] = held ? clock : -Infinity; mem.held[i] = f; } }
        const t = shareOf(clock - mem.since[i]);
        if (t < 1 && this.rows + 2 > MOST) mem.since[i] = -Infinity; // no room for both: at once
        else if (t < 1) { mem.mixing = true; if (t === 0) { add(kind(mem.was[i]), i); continue; } half(kind(mem.held[i]), i, t, false); half(kind(mem.was[i]), i, t, true); run = null; continue; }
        add(kind(mem.held[i]), i);
      }
    }
    if (mem && keeps) { mem.done.set(clock, {out, rows: this.changing.slice(0, this.rows * ROW), from: this.from.slice(0, this.rows)}); if (mem.done.size > 24) mem.done.delete(mem.done.keys().next().value!); }
    return out;
  }
}
