// Where everybody on deck is and what he does: who stands at the rail, who talks with whom, who
// goes for a walk and how he gets there. No browser is needed: people-walk.mjs watches them walk.
//
// HOW THEY GO. A way is found over the squares of people-map.mjs, then drawn tight like an elastic
// band that keeps its distance from walls, davits and people who stand, so it has bends and no
// corners. Whoever faces the wrong way first turns on the spot, in steps, as people do.
// The steps come before the body: every footprint of a way is laid out in advance and the walk of
// the motion model (gait.py in PromenadeLab) is played from print to print. So a foot that stands
// does not slide, in a bend, while turning, or while he sets off and stops.
//
// KNOWN. In a bend people slow down with the third root of its radius: Vieilledent and others,
// Neuroscience Letters 305, 2001; Hicheri and others, Exp. Brain Research 162, 2005. Who goes slower
// takes shorter and fewer steps, both about alike: Grieve, Bio-Medical Engineering 3, 1968.
// CHOSEN. How many walk and how many stand, how long, and that two who meet both keep to the right.

export interface MapFile { cell: number; x0: number; y0: number; nx: number; ny: number; lx: number; ly: number; light: number; decks: {deck: string; z: number; far: number; light: number; rails: number[][]}[] }
export interface Piece { row: number; frames: number; ahead: number; feet: number[][] /* right and left ankle: aside, ahead, turned */ }
export interface Who { name: string; say: string; height: number; woman: boolean; steady: boolean; hands?: number /* rows from a man's hands to those this one has */; levels: number[][]; belt: number[][]; stances: Record<string, [Piece, Piece]> }
export interface Cast { people: Who[]; fps: number; rail: number; cloth: number[]; hands: number /* where in work.bin the hands begin: people-pose.wgsl */ }

export const ROW = 32; // numbers for each person, as `Person` in people-pose.wgsl
const D = .1, SAMPLES = 128, ROWS = 7, STYLES = 4, TAU = Math.PI * 2, BEFORE = .05;
const AHEAD = 24, SOON = .3; // how many moments ahead he looks, and seconds between them
const TURN = .32; // metres of way that a turn on the spot counts for each radian
export const STEWARD = 0, LADY = 1, GENTLEMAN = 2, STOKER = 3, EVENING = 4, YOUNG = 5, VIOLET = 6, SATIN = 7, WALKING = 8, BOWLER = 9, OFFICER = 10;
const DAY = [LADY, GENTLEMAN, GENTLEMAN, WALKING, WALKING, BOWLER, BOWLER, VIOLET, LADY, GENTLEMAN, BOWLER, STEWARD, OFFICER];
const NIGHT = [GENTLEMAN, GENTLEMAN, WALKING, BOWLER, BOWLER, EVENING, YOUNG, SATIN, LADY, VIOLET, STEWARD, STEWARD, OFFICER, STOKER, BOWLER, WALKING];

const wrap = (a: number) => a - TAU * Math.round(a / TAU), clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = (v: number) => { v = clamp(v); return v * v * (3 - 2 * v); };
const dice = (seed: number) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

class Deck {
  z: Float32Array; far: Uint8Array; light: Uint8Array; rails: number[][]; region: Int32Array; busy: Uint8Array; main = 0; sizes: number[] = []; m: MapFile;
  constructor(m: MapFile, bin: ArrayBuffer, k: number) {
    this.m = m; const q = m.decks[k], N = m.nx * m.ny; this.z = new Float32Array(bin, q.z, N).slice(); this.far = new Uint8Array(bin, q.far, N); this.light = new Uint8Array(bin, q.light, m.lx * m.ly * 6); this.rails = q.rails; this.busy = new Uint8Array(N); this.region = new Int32Array(N).fill(-1);
    // Out of doors only: where some side or the top sees the sky or the sea. Then what hangs together.
    const f = m.light / m.cell, out = (c: number) => { const o = (Math.floor(Math.floor(c / m.nx) / f) * m.lx + Math.floor(c % m.nx / f)) * 6; let best = 0; for (let i = 0; i < 5; i++) best = Math.max(best, this.light[o + i]); return best > 38; };
    for (let s = 0; s < N; s++) {
      if (this.region[s] >= 0 || !(this.z[s] === this.z[s]) || !out(s)) continue; const id = this.sizes.length, list = [s]; this.region[s] = id;
      for (let i = 0; i < list.length; i++) for (const d of [1, -1, m.nx, -m.nx]) { const c = list[i] + d; if (c >= 0 && c < N && this.region[c] < 0 && this.z[c] === this.z[c] && Math.abs(this.z[c] - this.z[list[i]]) < .12 && out(c)) { this.region[c] = id; list.push(c); } }
      this.sizes.push(list.length);
    }
    this.main = this.sizes.indexOf(Math.max(...this.sizes));
    // The floor goes on a little under rails and walls, for whoever leans over: the nearest height there is.
    for (let r = 0; r < 3; r++) { const was = this.z.slice(); for (let c = m.nx; c < N - m.nx; c++) if (was[c] !== was[c]) for (const d of [1, -1, m.nx, -m.nx]) if (was[c + d] === was[c + d]) { this.z[c] = was[c + d]; break; } }
  }
  at(x: number, y: number) { const i = Math.round((x - this.m.x0) / this.m.cell), j = Math.round((y - this.m.y0) / this.m.cell); return i < 1 || j < 1 || i >= this.m.nx - 1 || j >= this.m.ny - 1 ? -1 : j * this.m.nx + i; }
  private mixed(a: ArrayLike<number>, x: number, y: number, none: number) {
    const m = this.m, u = (x - m.x0) / m.cell, v = (y - m.y0) / m.cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= m.nx - 1 || j >= m.ny - 1) return none;
    let sum = 0, all = 0; for (let k = 0; k < 4; k++) { const p = k & 1, q = k >> 1, w = (p ? u - i : 1 - u + i) * (q ? v - j : 1 - v + j), h = a[(j + q) * m.nx + i + p]; if (h === h) { sum += h * w; all += w; } } return all > 1e-6 ? sum / all : none;
  }
  height(x: number, y: number) { return this.mixed(this.z, x, y, 0); }
  // Metres from here to the nearest place where nobody can stand.
  room(x: number, y: number) { return this.mixed(this.far, x, y, 0) / 50; }
  // Somebody stands here now, or is on his way to.
  hold(x: number, y: number, on: 1 | -1) { const m = this.m, r = 2; const c = this.at(x, y); if (c < 0) return; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b < 6) { const k = c + b * m.nx + a; if (k >= 0 && k < this.busy.length) this.busy[k] = Math.max(0, this.busy[k] + on); } }
}

interface Spot { x: number; y: number; h: number; ways: string[]; group: number; rail: number /* 0, or the side it lies on */; by: number }
interface Route { x: Float32Array; y: Float32Array; h: Float32Array; length: number; a: Float32Array; m: Float32Array; end: number; from: Piece; to: Piece /* how he stood, and will stand: his first and last prints are where those have his feet */ }
interface Playing { first: number; frames: number; t: number; piece: Piece | null }
const NONE: Playing = {first: 0, frames: 1, t: 0, piece: null};
export interface Person {
  id: number; deck: number; model: number; belt: boolean; style: number; own: number; stride: number; cadence: number; roams: number;
  x: number; y: number; h: number; spot: Spot | null; until: number; change: number; route: Route | null; phi: number; slow: number; wish: number; stands: number;
  now: Playing; was: Playing; mix: number; speed: number; aside: number; halted: boolean /* stopped on his way, to let somebody pass */;
}

export interface Choice { count: number; night: boolean; seed?: number }

export class Crowd {
  people: Person[] = []; decks: Deck[]; clock = 0; data: Float32Array<ArrayBuffer>; count: number; night: boolean; trouble = {lost: 0, planned: 0};
  private spots: Spot[][] = []; private roll: () => number; private groups = 0; private steps: {x0: number; g: Float32Array}[] = []; private tick = 0; private cast: Cast;

  constructor(cast: Cast, map: MapFile, bin: ArrayBuffer, gait: Float32Array, choice: Choice) {
    this.cast = cast; this.roll = dice(choice.seed ?? 1912); this.night = choice.night; this.decks = map.decks.map((_, k) => new Deck(map, bin, k));
    // How a foot goes from one print to the next, 0 to 1, for each way of walking.
    for (let s = 0; s < STYLES; s++) { const at = (i: number) => gait[(STYLES + (s * SAMPLES + i % SAMPLES) * ROWS + 4) * 4], x0 = at(0), g = new Float32Array(SAMPLES + 1); for (let i = 0; i <= SAMPLES; i++) g[i] = i === SAMPLES ? 1 : clamp(at(i) + i / SAMPLES - x0); let still = 0; for (let i = 0; i < SAMPLES * .5; i++) still = Math.max(still, g[i]); for (let i = 0; i <= SAMPLES; i++) g[i] = i < SAMPLES * .5 ? 0 : Math.max(g[i - 1], clamp((g[i] - still) / (1 - still))); this.steps.push({x0, g}); let near = 0; for (let i = 0; i < SAMPLES; i += 8) near += gait[(STYLES + (s * SAMPLES + i) * ROWS + 5) * 4 + 1] * 8 / SAMPLES; this.near.push(near); }
    this.decks.forEach((d, k) => { this.spots[k] = this.places(d); });
    const roll = this.roll, of = this.night ? NIGHT : DAY, share = this.night ? [.62, .38] : [.45, .55];
    for (let id = 0; id < choice.count; id++) {
      const deck = roll() < share[0] ? 0 : 1, model = of[Math.floor(roll() * of.length)], w = cast.people[model], style = w.steady ? 0 : w.woman ? 3 : id * 7 % 3, stride = gait[style * 4] * w.height, pace = (w.woman ? 1.10 : 1.22) * (.92 + .16 * roll());
      const p: Person = {id, deck, model, belt: this.night && roll() < (model === OFFICER ? .5 : .93), style, own: roll(), stride, cadence: pace / stride, roams: this.night ? (roll() < .3 ? 1 : .25) : roll() < .5 ? 1 : .3, x: 0, y: 0, h: 0, spot: null, until: 0, change: 0, route: null, phi: 0, slow: 1, wish: 1, stands: 1, now: {...NONE}, was: {...NONE}, mix: 1, speed: 0, aside: 0, halted: false};
      if (!this.settle(p)) continue; this.people.push(p);
    }
    // Some of them have been under way for a while.
    for (const p of this.people) if (roll() < p.roams * .62) { this.leave(p); if (p.route) { p.phi = BEFORE + (p.route.end - BEFORE) * roll() * .8; p.stands = 0; this.follow(p); } }
    this.count = this.people.length; this.data = new Float32Array(new ArrayBuffer(Math.max(1, this.count) * ROW * 4)); this.write();
  }

  // Everywhere one may stay: along the rails, in groups, before the deck house.
  private places(d: Deck): Spot[] {
    const out: Spot[] = [], m = d.m, roll = this.roll, far = (x: number, y: number, r: number) => out.every(s => Math.hypot(s.x - x, s.y - y) > r), open = (c: number) => c >= 0 && d.region[c] === d.main;
    for (const [x, y, , side, top, wide] of d.rails) { if (Math.abs(y) < 6 || wide < .1 || Math.abs(top - (top > 1.05 ? 1.11 : .985)) > .012) continue; const c = d.at(x, y - side * .5); if (!open(c) || !far(x, y - side * .3, roll() < .3 ? .62 : 1.5)) continue; const k = top > 1.05 ? 'A' : 'B'; out.push({x, y, h: side * Math.PI / 2, ways: roll() < .45 ? ['lean' + k] : ['hold' + k], group: -1, rail: side, by: -1}); }
    const cells: number[] = []; for (let c = 0; c < d.z.length; c++) if (open(c)) cells.push(c); const any = () => { const c = cells[Math.floor(roll() * cells.length)]; return [m.x0 + c % m.nx * m.cell, m.y0 + Math.floor(c / m.nx) * m.cell, d.far[c] / 50]; };
    for (let n = 0, made = 0; n < 9000 && made < 34; n++) {
      const [x, y, r] = any(); if (r < .95 || r > 1.5 || !far(x, y, 2.3)) continue; const many = roll() < .5 ? 2 : roll() < .65 ? 3 : 4, wide = many === 2 ? .47 : many === 3 ? .56 : .66, a0 = roll() * TAU, g = this.groups++; made++;
      for (let i = 0; i < many; i++) { const a = a0 + (i + (roll() - .5) * .22) * TAU / many; out.push({x: x + Math.cos(a) * wide, y: y + Math.sin(a) * wide, h: wrap(a + Math.PI + (roll() - .5) * .3), ways: ['talk'], group: g, rail: 0, by: -1}); }
    }
    for (let n = 0, made = 0; n < 9000 && made < 46; n++) {
      const [x, y, r] = any(); if (r > .52 || Math.abs(y) > 11.5 || !far(x, y, 1.3)) continue; // his back to the house
      let gx = d.room(x + .3, y) - d.room(x - .3, y), gy = d.room(x, y + .3) - d.room(x, y - .3); if (Math.hypot(gx, gy) < .3) continue; made++; out.push({x, y, h: wrap(Math.atan2(gy, gx) + (roll() - .5) * .8), ways: ['alone'], group: -1, rail: 0, by: -1});
    }
    return out;
  }
  private taken(p: Person, s: Spot) { let n = 0; for (const o of this.spots[p.deck]) if (o.group === s.group && o.by >= 0) n++; return n; }
  // How he stands now, for a while: by the place, by the company, by the hour.
  private stance(p: Person): Piece {
    const s = p.spot!, r = this.roll(), w = this.cast.people[p.model]; let name = s.ways[0]; if (p.halted) return w.stances[r < .5 ? 'calm' : 'wait'][+p.belt];
    if (name === 'talk') name = this.taken(p, s) > 1 ? r < .34 ? 'talk' : r < .56 ? 'explain' : r < .76 ? 'calm' : r < .9 ? 'wait' : 'behind' : r < .5 ? 'calm' : 'wait';
    else if (name === 'alone') name = this.night ? r < .34 ? 'cold' : r < .56 ? 'look' : r < .72 ? 'up' : r < .88 ? 'wait' : 'calm' : r < .3 ? 'behind' : r < .55 ? 'calm' : r < .8 ? 'look' : 'wait';
    if (p.model === OFFICER && !s.rail) name = this.night ? r < .4 ? 'point' : r < .7 ? 'behind' : 'explain' : r < .7 ? 'behind' : 'calm';
    if (w.woman && name === 'behind') name = 'calm'; return w.stances[name][+p.belt];
  }
  private play(p: Person, first = false, s = this.stance(p)) { p.was = p.now; p.now = {first: s.row, frames: s.frames, t: this.roll() * s.frames, piece: s}; p.mix = first ? 1 : 0; p.change = this.clock + 7 + 16 * this.roll(); }
  // Where his feet go when he takes this place. At a rail he comes as close as his clothes let him.
  private feet(p: Person, s: Spot): [number, number, number] { if (!s.rail) return [s.x, s.y, s.h]; const a = this.cast.people[p.model].stances[s.ways[0]][+p.belt].ahead; return [s.x, s.y - s.rail * a, s.h]; }
  private free(p: Person, low: number, high: number): Spot | null {
    const list = this.spots[p.deck], ok: Spot[] = []; for (const s of list) { if (s.by >= 0) continue; const r = Math.hypot(s.x - p.x, s.y - p.y); if (r < low || r > high) continue; const n = s.group >= 0 && this.taken(p, s) ? 4 : 1; for (let i = 0; i < n; i++) ok.push(s); } return ok.length ? ok[Math.floor(this.roll() * ok.length)] : null;
  }
  private settle(p: Person) { const s = this.free(p, 0, 1e9); if (!s) return false; s.by = p.id; p.spot = s; [p.x, p.y, p.h] = this.feet(p, s); this.decks[p.deck].hold(p.x, p.y, 1); this.play(p, true); p.until = this.clock + (4 + 50 * this.roll()) / p.roams; return true; }

  // He goes somewhere else, if a way is found. The search goes on over several pictures, a fixed piece of
  // it in each, so that no picture waits for it and a film comes out the same every time.
  private *leaving(p: Person): Generator<void, void> {
    const d = this.decks[p.deck], on = p.halted, long = this.roll() < .75 ? [14, 90] : [4, 14], to = on ? p.spot : this.free(p, long[0], long[1]); p.until = this.clock + (on ? 1.5 : (12 + 45 * this.roll()) / p.roams); if (!to) return;
    if (!on) to.by = p.id; const [x, y, h] = this.feet(p, to), r = yield* this.way(p, x, y, h); this.trouble.planned++; if (!r) { this.trouble.lost++; if (!on) to.by = -1; return; }
    // Not into the arms of somebody who comes by just now.
    for (let n = 0; this.tracks.size; n++) { const phi = p.phi; p.phi = BEFORE; const near = this.least(p, this.ahead(p, r, 1), 1, 18); p.phi = phi; if (near.room > -.12) break; if (n < 60 && near.who?.route) { yield; continue; } if (!on) to.by = -1; p.until = this.clock + 1 + 2 * this.roll(); this.trouble.lost++; return; }
    d.hold(p.x, p.y, -1); if (!on) { p.spot!.by = -1; d.hold(x, y, 1); } p.halted = false; p.spot = to; r.from = p.now.piece!; r.to = this.stance(p); p.route = r; p.phi = BEFORE; p.slow = p.wish = 1; p.aside = 0;
  }
  leave(p: Person) { for (const _ of this.leaving(p)); }

  // --- a way ----------------------------------------------------------------
  private g = new Float32Array(0); private from = new Int32Array(0);
  private *squares(d: Deck, a: number, b: number): Generator<void, number[] | null> {
    const m = d.m, N = m.nx * m.ny; if (this.g.length !== N) { this.g = new Float32Array(N); this.from = new Int32Array(N); } const g = this.g.fill(1e9), from = this.from, bx = b % m.nx, by = Math.floor(b / m.nx);
    const heap: number[] = [], f: number[] = [], push = (c: number, v: number) => { let i = heap.length; heap.push(c); f.push(v); while (i) { const q = i - 1 >> 1; if (f[q] <= v) break; heap[i] = heap[q]; f[i] = f[q]; i = q; } heap[i] = c; f[i] = v; };
    const pop = () => { const top = heap[0], c = heap.pop()!, v = f.pop()!; if (heap.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && f[k + 1] < f[k]) k++; if (f[k] >= v) break; heap[i] = heap[k]; f[i] = f[k]; i = k; } heap[i] = c; f[i] = v; } return top; };
    g[a] = 0; from[a] = -1; push(a, 0); const shut = new Uint8Array(N); let work = 0;
    while (heap.length) {
      if (++work % 2500 === 0) yield; const c = pop(); if (shut[c]) continue; shut[c] = 1; if (c === b) { const out = [b]; for (let k = from[b]; k >= 0; k = from[k]) out.push(k); return out.reverse(); }
      for (let k = 0; k < 8; k++) {
        const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dy = [0, 0, 1, -1, 1, -1, 1, -1][k], n = c + dy * m.nx + dx; if (n < 0 || n >= N || shut[n] || d.region[n] !== d.main) continue;
        // A gap where two cannot pass each other is no way for a crowd; only the last steps to a place may be narrow.
        // Nor is one through somebody who stands there.
        const ends = Math.min(Math.hypot(n % m.nx - bx, Math.floor(n / m.nx) - by), Math.hypot(n % m.nx - a % m.nx, Math.floor(n / m.nx) - Math.floor(a / m.nx))); if (d.far[n] < 23 && ends > 9) continue;
        const fa = n % m.nx - a % m.nx, fb = Math.floor(n / m.nx) - Math.floor(a / m.nx), others = d.busy[n] - (fa * fa + fb * fb < 6 ? 1 : 0); if (others > 0 && Math.hypot(n % m.nx - bx, Math.floor(n / m.nx) - by) > 4) continue; // his own place is not in his way
        const near = Math.max(0, 1 - d.far[n] / 50 / .9), cost = (k > 3 ? Math.SQRT2 : 1) * (1 + 5 * near * near + (d.busy[n] ? 14 : 0)), v = g[c] + cost; if (v >= g[n]) continue; g[n] = v; from[n] = c; push(n, v + Math.hypot(n % m.nx - bx, Math.floor(n / m.nx) - by));
      }
    }
    return null;
  }
  private nearest(d: Deck, x: number, y: number) { const c = d.at(x, y); let best = -1, far = 1e9; if (c < 0) return -1; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const k = c + b * d.m.nx + a, r = a * a + b * b - Math.min(20, d.far[k] ?? 0) * .02; if (k >= 0 && k < d.z.length && d.region[k] === d.main && r < far) { far = r; best = k; } } return best; }
  private *way(p: Person, x: number, y: number, h: number): Generator<void, Route | null> {
    const d = this.decks[p.deck], m = d.m, a = this.nearest(d, p.x, p.y), b = this.nearest(d, x, y); if (a < 0 || b < 0) return null; const cells = yield* this.squares(d, a, b); if (!cells) return null;
    // Every .3 m a point; the band is drawn tight and kept off everything.
    let P: number[][] = [[p.x, p.y], ...cells.slice(1, -1).map(c => [m.x0 + c % m.nx * m.cell, m.y0 + Math.floor(c / m.nx) * m.cell]), [x, y]]; P = this.even(P, .3); const n = P.length, want = .62, crowd = this.people.filter(o => o !== p && o.deck === p.deck && !o.route);
    const stand = this.people.filter(o => o !== p && o.deck === p.deck && o.route && o.spot).map(o => { const [u, v] = this.feet(o, o.spot!); return {x: u, y: v}; }), all = [...crowd, ...stand];
    const first = Math.min(3, n >> 2); let by: {x: number; y: number}[][] = [];
    for (let turn = 0, work = 0; turn < 260; turn++) {
      const bold = turn < 200 ? 1 : .5; if (turn % 40 === 0) by = P.map(q => all.filter(o => Math.abs(o.x - q[0]) < 1.8 && Math.abs(o.y - q[1]) < 1.8)); if ((work += n) > 4500) { work = 0; yield; }
      for (let i = 1; i < n - 1; i++) {
        const q = P[i], u = P[i - 1], v = P[i + 1]; let gx = (u[0] + v[0]) / 2 - q[0], gy = (u[1] + v[1]) / 2 - q[1];
        if (i > 1 && i < n - 2) { const s = P[i - 2], t = P[i + 2]; gx = gx * .5 + .5 * ((4 * (u[0] + v[0]) - s[0] - t[0]) / 6 - q[0]); gy = gy * .5 + .5 * ((4 * (u[1] + v[1]) - s[1] - t[1]) / 6 - q[1]); }
        q[0] += gx * .6; q[1] += gy * .6; const loose = Math.min(1, i / first, (n - 1 - i) / first); // at both ends it may come close
        const r = d.room(q[0], q[1]); if (r < want) { const e = .15, ax = d.room(q[0] + e, q[1]) - d.room(q[0] - e, q[1]), ay = d.room(q[0], q[1] + e) - d.room(q[0], q[1] - e), l = Math.hypot(ax, ay); if (l > 1e-4) { const k = (want - r) * .35 * bold * loose / l; q[0] += ax * k; q[1] += ay * k; } }
        for (const o of by[i]) { const ox = q[0] - o.x, oy = q[1] - o.y, l = Math.hypot(ox, oy); if (l < .85 && l > 1e-3) { const k = (.85 - l) * .4 * bold * loose / l; q[0] += ox * k; q[1] += oy * k; } }
      }
    }
    P = this.even(P, D); const N = P.length; if (N < 8) return null;
    for (let i = 6; i < N - 6; i++) { const c = d.at(P[i][0], P[i][1]); if (c < 0 || d.far[c] === 0) return null; }
    // With the turns on the spot before and after.
    const head = (i: number, j: number) => Math.atan2(P[j][1] - P[i][1], P[j][0] - P[i][0]), set = head(0, Math.min(N - 1, 5)), last = head(Math.max(0, N - 6), N - 1), X: number[] = [], Y: number[] = [], H: number[] = []; let hh = p.h;
    const spin = (to: number, px: number, py: number) => { const by = wrap(to - hh), k = Math.round(Math.abs(by) * TURN / D); if (Math.abs(by) < .3) return; for (let i = 1; i <= k; i++) { X.push(px); Y.push(py); H.push(hh + by * i / k); } hh += by; };
    X.push(P[0][0]); Y.push(P[0][1]); H.push(hh); spin(set, P[0][0], P[0][1]);
    for (let i = 1; i < N; i++) { const t = i < 3 ? set : i > N - 4 ? last : head(i - 2, Math.min(N - 1, i + 2)); hh += wrap(t - hh); X.push(P[i][0]); Y.push(P[i][1]); H.push(hh); }
    spin(h, P[N - 1][0], P[N - 1][1]); hh += wrap(h - hh); H[H.length - 1] = hh; for (let i = 0; i < 4; i++) { X.push(P[N - 1][0]); Y.push(P[N - 1][1]); H.push(hh); }
    const soft = (v: number[], times: number, w: number) => { let q = Float32Array.from(v); const L = v.length; for (let t = 0; t < times; t++) { const o = q.slice(); for (let i = 1; i < L - 1; i++) { let s = 0, k = 0; const r = Math.min(w, i, L - 1 - i); for (let e = -r; e <= r; e++) { s += o[i + e]; k++; } q[i] = s / k; } } return q; };
    return this.pace(p, {x: soft(X, 2, 2), y: soft(Y, 2, 2), h: soft(H, 3, 3)});
  }
  private even(P: number[][], step: number): number[][] { const out = [P[0]]; let left = step; const all = P.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - P[i][0], q[1] - P[i][1]), 0), n = Math.max(2, Math.round(all / step)); step = left = all / n; for (let i = 1; i < P.length; i++) { let [x, y] = P[i - 1]; const [u, v] = P[i]; let l = Math.hypot(u - x, v - y); while (l >= left && out.length < n) { x += (u - x) * left / l; y += (v - y) * left / l; l -= left; out.push([x, y]); left = step; } left -= l; } out.push([...P[P.length - 1]]); return out; }

  // The steps of a way: how far he is after every half stride. Short ones at both ends and in the bends.
  private pace(p: Person, q: {x: Float32Array; y: Float32Array; h: Float32Array}): Route {
    const n = q.x.length, L = (n - 1) * D, most = new Float32Array(n), k = new Float32Array(n), S = p.stride; for (let i = 0; i < n; i++) k[i] = Math.abs(q.h[Math.min(n - 1, i + 3)] - q.h[Math.max(0, i - 3)]) / ((Math.min(n - 1, i + 3) - Math.max(0, i - 3)) * D);
    for (let i = 0; i < n; i++) { let c = 0; for (let e = -4; e <= 6; e++) c = Math.max(c, k[clamp(i + e, 0, n - 1)]); most[i] = Math.min(S * Math.sqrt(Math.min(1, Math.cbrt(.35 / Math.max(c, 1e-6)))), 1.25 / Math.max(c, 1e-6)); }
    let scale = 1, a: number[] = []; for (let round = 0; round < 6; round++) { a = [0]; let s = 0; for (let i = 0; s < L - .02 && i < 4000; i++) { const go = Math.min(most[clamp(Math.round(s / D), 0, n - 1)], S * (.42 + .30 * i), S * .42 + (L - s) * .62) * scale; s += go / 2; a.push(s); } if (Math.abs(s - L) < .01) break; scale *= L / s; }
    const by = L / a[a.length - 1]; const A = Float32Array.from([...a.map(v => v * by), L]), M = new Float32Array(A.length); // and one that closes his feet
    for (let i = 1; i < A.length - 1; i++) { const u = (A[i] - A[i - 1]) * 2, v = (A[i + 1] - A[i]) * 2; M[i] = Math.min((u + v) / 2, 3 * u, 3 * v); }
    return {...q, length: L, a: A, m: M, end: BEFORE + (A.length - 1) / 2, from: p.now.piece!, to: p.now.piece!};
  }
  // How far along his way he is at this moment of his walk, and how fast that grows.
  along(r: Route, phi: number): [number, number] { const u = (phi - BEFORE) * 2, i = Math.floor(u); if (u <= 0) return [0, 0]; if (i >= r.a.length - 1) return [r.length, 0]; const t = u - i, a = r.a[i], b = r.a[i + 1], m = r.m[i] / 2, n = r.m[i + 1] / 2, t2 = t * t, t3 = t2 * t; return [a * (2 * t3 - 3 * t2 + 1) + m * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + n * (t3 - t2), 2 * (a * (6 * t2 - 6 * t) + m * (3 * t2 - 4 * t + 1) + b * (6 * t - 6 * t2) + n * (3 * t2 - 2 * t))]; }
  place(r: Route, s: number): [number, number, number] { const u = clamp(s / D, 0, r.x.length - 1.001), i = Math.floor(u), t = u - i; return [r.x[i] + (r.x[i + 1] - r.x[i]) * t, r.y[i] + (r.y[i + 1] - r.y[i]) * t, r.h[i] + (r.h[i + 1] - r.h[i]) * t]; }
  // Where a foot is: on its print, or on its way to the next.
  foot(p: Person, j: number): number { const {x0, g} = this.steps[p.style], u = p.phi + .5 * j, n = Math.floor(u) - .5 * j, f = (u - Math.floor(u)) * SAMPLES, i = Math.floor(f), k = g[i] + (g[Math.min(SAMPLES, i + 1)] - g[i]) * (f - i), a = this.along(p.route!, n + x0)[0]; return k > 0 ? a + (this.along(p.route!, n + 1 + x0)[0] - a) * k : a; }

  // The print of the walk that puts an ankle where a pose has it, seen from somebody who stands at x, y and looks along h.
  private stood(p: Person, s: Piece, j: number, x: number, y: number, h: number): number[] {
    const [ax, az, turn] = s.feet[j], w = this.cast.people[p.model], aside = (j ? -1 : 1) * (this.near[p.style] * w.height / 1.745 + (w.woman ? .022 : 0)), u = ax - aside * Math.cos(turn), v = az + aside * Math.sin(turn), c = Math.cos(h), q = Math.sin(h);
    return [x + v * c - u * q, y + v * q + u * c, h + turn];
  }
  private near: number[] = []; // for each way of walking how far beside its print an ankle is on the mean, for a man of 1.745
  // Where a foot is, which way it points, and how high it is lifted over the walk's own lift.
  tread(p: Person, j: number): number[] {
    const r = p.route; if (!r) {
      const to = this.stood(p, p.now.piece!, j, p.x, p.y, p.h); if (p.mix >= 1 || !p.was.piece) return [...to, 0];
      // He takes another way of standing: one foot after the other is set to its new place.
      const from = this.stood(p, p.was.piece, j, p.x, p.y, p.h), u = clamp((p.mix - (j ? .5 : .12)) / .36), e = ease(u), far = Math.hypot(to[0] - from[0], to[1] - from[1]) + .1 * Math.abs(wrap(to[2] - from[2]));
      return [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, from[2] + wrap(to[2] - from[2]) * e, Math.sin(Math.PI * u) ** 2 * Math.min(.05, far * .5)];
    }
    const {x0, g} = this.steps[p.style], u = p.phi + .5 * j, n = Math.floor(u) - .5 * j, f = (u - Math.floor(u)) * SAMPLES, i = Math.floor(f), k = g[i] + (g[Math.min(SAMPLES, i + 1)] - g[i]) * (f - i), at = this.place(r, this.foot(p, j)); void x0;
    const first = Math.floor(BEFORE + .5 * j) - .5 * j, last = Math.floor(r.end + .5 * j) - .5 * j, a = n <= first ? 1 - k : 0, b = n >= last ? 1 : n + 1 >= last ? k : 0;
    for (const [w, s, where] of [[a, r.from, 0], [b, r.to, r.length]] as [number, Piece, number][]) if (w > 0) { const q = this.place(r, where), t = this.stood(p, s, j, q[0], q[1], q[2]); at[0] += w * (t[0] - q[0]); at[1] += w * (t[1] - q[1]); at[2] += w * wrap(t[2] - q[2]); }
    return [...at, 0];
  }

  // --- one another ----------------------------------------------------------
  // Everybody knows where the others will be in the next seconds if they go on as they do. Where he would
  // come too near to somebody he tries, in this order: a little slower, a little to the right, to the left,
  // farther, much slower; and if nothing helps he stops and lets the other pass. All of it only beyond the
  // prints that are laid already, so no foot is moved that stands.
  private ahead(p: Person, r: Route | null, slow = p.wish): Float32Array {
    const out = new Float32Array(AHEAD * 2); let phi = p.phi, now = p.slow; for (let i = 0; i < AHEAD; i++) {
      if (!r) { out[2 * i] = p.x; out[2 * i + 1] = p.y; continue; } const [s, v] = this.along(r, phi), q = this.place(r, s); out[2 * i] = q[0]; out[2 * i + 1] = q[1];
      phi += SOON * p.cadence * now * clamp(.62 + .45 * v / p.stride, .74, 1); now += (slow - now) * .5; }
    return out;
  }
  // The nearest he comes to anybody, less what he keeps from him: whoever stands may be passed closer.
  // `bad`: how much too near and how long, all together: who walks close beside another gets away from him by that.
  private least(p: Person, way: Float32Array, first = 0, last = AHEAD): {room: number; when: number; who: Person | null; bad: number} {
    let room = 9, when = 0, who: Person | null = null, bad = 0;
    for (const o of this.people) {
      if (o === p || o.deck !== p.deck || Math.abs(o.x - p.x) > 22) continue; const t = this.tracks.get(o); if (!t) continue; const keep = o.route ? .74 : .58;
      for (let i = first; i < last; i++) { const l = Math.hypot(way[2 * i] - t[2 * i], way[2 * i + 1] - t[2 * i + 1]) - keep; if (l < 0) bad += l * l + .02 * -l; if (l < room) { room = l; when = i; who = o; } }
    }
    return {room, when, who, bad};
  }
  private tracks = new Map<Person, Float32Array>();
  private mind(p: Person) {
    const r = p.route!; let best = this.ahead(p, r, 1), is = this.least(p, best), wish = 1, on = r; if (is.room < 0) {
      const s0 = this.along(r, p.phi)[0], safe = this.along(r, p.phi + 1.75)[0] + .1, at = (i: number) => { let phi = p.phi; for (let k = 0; k < i; k++) phi += SOON * p.cadence * p.slow * clamp(.62 + .45 * this.along(r, phi)[1] / p.stride, .74, 1); return this.along(r, phi)[0]; }, s = at(is.when);
      const tries: (() => [Route | null, number])[] = [() => [r, .84], () => [this.aside(p, r, s, safe, .35), 1], () => [this.aside(p, r, s, safe, .6), 1], () => [this.aside(p, r, s, safe, -.4), 1], () => [r, .68], () => [this.aside(p, r, s, safe, .85), 1], () => [this.aside(p, r, s, safe, -.7), 1], () => [this.aside(p, r, s, safe, .6), .75], () => [this.aside(p, r, s, safe, -1), .8], () => [this.aside(p, r, s, safe, 1.2), .9], () => [r, .55], () => [this.aside(p, r, s, safe, -1.4), .8], () => [this.aside(p, r, s, safe, 1.6), .7], () => [r, 1.12]];
      for (const t of tries) { const [q, slow] = t(); if (!q) continue; const w = this.ahead(p, q, slow), c = this.least(p, w); if (c.bad < is.bad * .8) { is = c; best = w; wish = slow; on = q; } if (c.room >= 0) break; }
      // One of the two stops; if they would otherwise walk into each other, whoever sees it.
      if (is.room < -.12 && (is.room < -.3 || p.id > (is.who?.route ? is.who.id : -1))) { const q = this.stop(p, r, safe); if (q) { const w = this.ahead(p, q, 1), c = this.least(p, w); if (c.bad < is.bad * .7) { best = w; wish = 1; on = q; p.halted = true; } } }
      void s0;
    }
    p.route = on; p.wish = wish; this.tracks.set(p, best);
  }
  // The same way with a bend round what is at `s`. Null if there is no room for it.
  private aside(p: Person, r: Route, s: number, safe: number, amp: number): Route | null {
    if (p.halted) return null; const d = this.decks[p.deck], long = 1.6 + 2.2 * Math.abs(amp), half = Math.min(long, s - safe), after = Math.min(long, r.length - s - .3); if (half < 1.5 * Math.abs(amp) + .5 || after < 1.5 * Math.abs(amp) + .5) return null;
    const X = r.x.slice(), Y = r.y.slice(), H = r.h.slice(); let changed = false;
    for (let i = Math.max(0, Math.ceil((s - half) / D)); i < Math.min(X.length, (s + after) / D); i++) { const u = i * D - s, w = u < 0 ? half : after, c = amp * .5 * (1 + Math.cos(Math.PI * u / w)), sl = -amp * .5 * Math.PI / w * Math.sin(Math.PI * u / w), h = r.h[i]; X[i] += Math.sin(h) * c; Y[i] -= Math.cos(h) * c; H[i] -= Math.atan(sl); if (d.room(X[i], Y[i]) < Math.min(.14, d.room(r.x[i], r.y[i]))) return null; changed = true; }
    return changed ? {...r, x: X, y: Y, h: H} : null;
  }
  // The same way, but it ends as soon as he can stop. He goes on when it is clear: `leaving`.
  private stop(p: Person, r: Route, safe: number): Route | null {
    if (p.halted || r.length - safe < 2) return null; const i = Math.ceil((p.phi + 1.75 - BEFORE) * 2); if (i < 1 || i >= r.a.length - 4) return null; const A = [...r.a.slice(0, i + 1)]; let inc = A[i] - A[i - 1]; for (const k of [.72, .45, .2]) A.push(A[A.length - 1] + inc * k); const L = A[A.length - 1]; A.push(L); inc = 0;
    const a = Float32Array.from(A), m = new Float32Array(a.length); for (let k = 0; k < i; k++) m[k] = r.m[k]; for (let k = i; k < a.length - 1; k++) { const u = (a[k] - a[k - 1]) * 2, v = (a[k + 1] - a[k]) * 2; m[k] = Math.min((u + v) / 2, 3 * u, 3 * v); } // the slope at i-1 stays as it was: he is not there yet, but his next print hangs on it
    return {...r, a, m, length: L, end: BEFORE + (a.length - 1) / 2, to: this.cast.people[p.model].stances[this.roll() < .5 ? 'calm' : 'wait'][+p.belt]};
  }

  // --- time -----------------------------------------------------------------
  private seeking: Generator<void, void> | null = null;
  private follow(p: Person) { const r = p.route!, [s, v] = this.along(r, p.phi); [p.x, p.y, p.h] = this.place(r, s); p.speed = v; }
  step(dt: number) {
    this.clock += dt; this.tick++; const fps = this.cast.fps;
    if (this.tick % 4 === 1) { this.tracks.clear(); for (const p of this.people) this.tracks.set(p, this.ahead(p, p.route)); }
    // One at a time looks for his way.
    if (!this.seeking) { const p = this.people.find(p => !p.route && this.clock > p.until && p.stands >= 1 && p.mix >= 1); if (p) this.seeking = this.leaving(p); }
    if (this.seeking?.next().done) this.seeking = null;
    for (const p of this.people) {
      p.now.t = (p.now.t + dt * fps) % p.now.frames; p.was.t = (p.was.t + dt * fps) % p.was.frames; p.mix = Math.min(1, p.mix + dt / 1.9);
      if (p.route) {
        if (p.stands > 0 && p.phi <= BEFORE) { p.stands = Math.max(0, p.stands - dt / .7); if (p.stands > .25) continue; } // first he lets go of the rail
        else if (p.phi < p.route.end - .45) p.stands = Math.max(0, p.stands - dt / .7);
        if ((this.tick + p.id) % 8 === 0) this.mind(p); p.slow += (p.wish - p.slow) * Math.min(1, dt * 2.2);
        const v = p.speed / p.stride; p.phi += dt * p.cadence * p.slow * clamp(.62 + .45 * v, .74, 1); this.follow(p);
        if (p.phi > p.route.end - .42 && p.stands === 0) { this.play(p, true, p.route.to); p.stands = 1e-3; }
        if (p.phi > p.route.end - .42) p.stands = Math.min(1, p.stands + dt / .9);
        if (p.phi >= p.route.end) { [p.x, p.y, p.h] = this.place(p.route, p.route.length); p.h = wrap(p.h); p.route = null; p.speed = 0; p.until = this.clock + (p.halted ? 1.2 + this.roll() : (12 + 45 * this.roll()) / p.roams); if (p.halted) this.decks[p.deck].hold(p.x, p.y, 1); }
      } else {
        p.stands = Math.min(1, p.stands + dt / .9); if (this.clock > p.change && p.mix >= 1) this.play(p);
      }
    }
    this.write();
  }
  // As `Person` in people-pose.wgsl.
  private write() {
    const o = this.data; this.people.forEach((p, i) => {
      const k = i * ROW, d = this.decks[p.deck], r = p.route; o.set([p.x, p.y, d.height(p.x, p.y), p.h], k); let behind = 0, ahead = 0;
      for (let j = 0; j < 2; j++) { const q = this.tread(p, j); o.set([q[0], q[1], d.height(q[0], q[1]) + q[3], q[2]], k + 4 + j * 4); }
      // Eyes and head go into a bend before the body does (Grasso and others, 1998).
      let look = 0; if (r) { const s = this.along(r, p.phi)[0], q = this.place(r, Math.min(r.length, s + .55)); look = clamp(.8 * wrap(q[2] - p.h), -.75, .75) * (1 - p.stands); } o[k + 30] = look;
      if (r) { const s = this.along(r, p.phi)[0],side = (at: number) => { const q = this.place(r, at); return (-(q[0] - p.x) * Math.sin(p.h) + (q[1] - p.y) * Math.cos(p.h)) / .1225; }; behind = clamp(side(Math.max(0, s - .35)), -1.5, 1.5); ahead = clamp(side(Math.min(r.length, s + .35)), -1.5, 1.5); }
      const go = clamp(p.speed / p.stride * 1.25); o.set([p.phi + p.own * 0, go, behind, ahead], k + 12); o.set([p.model, p.style, +p.belt, p.own], k + 16);
      const w = ease(p.stands), m = ease(p.mix); o.set([p.now.first, p.now.t, p.now.frames, w * m], k + 20); o.set([p.was.first, p.was.t, p.was.frames, w * (1 - m)], k + 24); o[k + 28] = this.clock; o[k + 29] = p.deck;
      // Who has his hands on the rail lies over with the ship, for hands and feet are both on her.
      const holds = (q: Playing) => q.piece && q.piece.ahead > 0 ? 1 : 0; o[k + 31] = w * (m * holds(p.now) + (1 - m) * holds(p.was));
    });
  }
}
