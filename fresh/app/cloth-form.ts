// How her three flags hang at a moment: numbers only, no drawing (that is cloth.ts).
//
// The motion was worked out once as cloth in the wind by fresh/bake-cloth.py: for each of eight
// winds from ahead a round of moments that closes on itself. The wind is her own way, for the
// air of that voyage is still (way.ts), the same as for the smoke. Between two winds both rounds
// are mixed and the threads brought back to their length. So the form hangs on the second and
// the wind alone, and a jump in time changes nothing.
type V3 = [number, number, number];

// Where each is held: the upper corner of its hoist, as in ship/flags.mjs (held to it by
// tests/fresh-flags.test.js). `form` 0 stands on the leaning staff, 1 at a mast head. `scale` to
// the size worked out; `lag` puts each at another place of its round, so that none keeps step.
export interface Flag { id: string; form: number; scale: number; head: V3; hoist: number; fly: number; lag: number }
export const FLAGS: Flag[] = [
  {id: 'flags/ensign', form: 0, scale: 1, head: [-11.185, 0, 30.5574], hoist: 1.8, fly: 3.6, lag: 0},
  {id: 'flags/house-flag', form: 1, scale: .96, head: [34.6717, 0, 70.87], hoist: 1.2, fly: 2.4, lag: 1.37},
  {id: 'flags/fore-flag', form: 1, scale: 1, head: [216.4959, 0, 70.595], hoist: 1.3, fly: 2.5, lag: 4.61},
];

export const TURNS = 40; // how often all threads are gone through; cloth.wgsl does the same
export class Rounds {
  // `winds` in metres a second, `rounds` in seconds, `frames` moments in each, `from` the first of them.
  nu: number; nv: number; winds: number[]; rounds: number[]; frames: number[]; private from: number[] = []; private all = 0; private forms: number; private place: Int16Array; private open: Uint8Array;
  at: [number, number]; // where in the table the places and the open sky begin, in bytes
  table: ArrayBuffer;
  constructor(b: ArrayBuffer) {
    this.table = b;
    const [nu, nv, winds, forms, stills] = new Uint32Array(b, 0, 5), f = new Float32Array(b, 20, winds * 3); this.nu = nu; this.nv = nv; this.forms = forms;
    this.winds = [...f.subarray(0, winds)]; this.rounds = [...f.subarray(winds, winds * 2)]; this.frames = [...f.subarray(winds * 2)]; for (const k of this.frames) { this.from.push(this.all); this.all += k; }
    const at = 20 + winds * 12, n = nu * nv * (forms * this.all + stills); this.at = [at, at + n * 6]; this.place = new Int16Array(b, at, n * 3); this.open = new Uint8Array(b, at + n * 6, n * 2);
  }
  // How far a flag comes on any of its rounds, or in the photographs, from its upper corner.
  reach(flag: Flag, lo: V3, hi: V3) {
    const n = this.nu * this.nv * 3, F = this.all, s = flag.scale / 8000, look = (a: number, b: number, k: number) => { for (let i = a; i < b; i++) { const c = i % 3, v = this.place[i] * k; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; } };
    look(flag.form * F * n, (flag.form + 1) * F * n, s); const f = this.forms * F + FLAGS.findIndex(q => q.id === flag.id); look(f * n, (f + 1) * n, 1 / 8000);
  }
  // The two winds to either side and how far it is from the first to the second.
  between(wind: number): [number, number, number] {
    const W = this.winds, last = W.length - 1; if (wind >= W[last] - 1e-3) return [last, last, 0]; if (wind <= W[0]) return [0, 0, 0];
    const i = W.findIndex(w => w > wind) - 1; return [i, i + 1, (wind - W[i]) / (W[i + 1] - W[i])];
  }
  // The moments a form is mixed from: first point in the table, share of the places, share of the
  // open sky before both sides. `still`: as the photographs of 11 April show it, one moment.
  moments(flag: Flag, t: number, wind: number, still = false): [number, number, number][] {
    const n = this.nu * this.nv; if (still) return [[(this.forms * this.all + FLAGS.findIndex(q => q.id === flag.id)) * n, 1, 1]];
    const [a, b, y] = this.between(wind), at = (t + flag.lag) / Math.sqrt(flag.scale), list: [number, number, number][] = [];
    for (const [wind, share] of [[a, 1 - y], [b, y]]) if (share > 0) {
      const F = this.frames[wind], r = at / this.rounds[wind], p = (r - Math.floor(r)) * F, i = Math.min(F - 1, Math.floor(p)), x = p - i, from = flag.form * this.all + this.from[wind];
      // Through four moments, smoothly.
      [-.5 * x + x * x - .5 * x ** 3, 1 - 2.5 * x * x + 1.5 * x ** 3, .5 * x + 2 * x * x - 1.5 * x ** 3, -.5 * x * x + .5 * x ** 3].forEach((w, k) => list.push([(from + (i + k - 1 + F) % F) * n, w * share, (k === 1 ? 1 - x : k === 2 ? x : 0) * share]));
    }
    return list;
  }
  // The form of a flag, in metres from its upper corner: for each point x, y, z and the open sky.
  // cloth.wgsl does the same on the graphics card; this is for the tests, and says what is right.
  pose(flag: Flag, t: number, wind: number, still = false, out = new Float32Array(this.nu * this.nv * 5)): Float32Array {
    const n = this.nu * this.nv, P = this.place, O = this.open, s = still ? 1 : flag.scale; out.fill(0);
    for (const [f, w, sky] of this.moments(flag, t, wind, still)) for (let j = 0, o = 0; j < n; j++, o += 5) { for (let c = 0; c < 3; c++) out[o + c] += P[(f + j) * 3 + c] * w / 8000; for (let q = 0; q < 2; q++) out[o + 3 + q] += O[(f + j) * 2 + q] * sky / 255; }
    if (!still) this.mend(out, flag); if (s !== 1) for (let j = 0; j < n; j++) for (let c = 0; c < 3; c++) out[j * 5 + c] *= s;
    return out;
  }
  // The mean of two forms is shorter than either, and between two moments of a snapping end the
  // way through them swings wide, a fifth too long at 22 knots. Each thread along the fly gets its length back
  // from the hoist on, keeping the way it runs; then whatever is drawn too long is let in. Nothing
  // is pushed: pushed threads crumple.
  private mend(p: Float32Array, flag: Flag) {
    const {nu, nv} = this, H = flag.form ? 1.3 : 1.8, L = flag.form ? 2.5 : 3.6, hu = L / (nu - 1), hv = H / (nv - 1), row = nv * 5;
    for (let j = 0; j < nv; j++) {
      let a = j * 5, x = p[a], y = p[a + 1], z = p[a + 2];
      for (let i = 1; i < nu; i++) { const b = a + row, dx = p[b] - x, dy = p[b + 1] - y, dz = p[b + 2] - z, f = hu / (Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9); x = p[b]; y = p[b + 1]; z = p[b + 2]; p[b] = p[a] + dx * f; p[b + 1] = p[a + 1] + dy * f; p[b + 2] = p[a + 2] + dz * f; a = b; }
    }
    // Along the fly a thread that has become a little short is let out as well, by a part. Every
    // second thread at a time, for so the graphics card can do them at once.
    const tie = (a: number, b: number, l: number, over: number, short: number, held: boolean) => { const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], q = Math.sqrt(x * x + y * y + z * z) / l, h = (q > 1 ? over : short) * (1 - 1 / Math.max(q, .5)), g = held ? 0 : h, k = held ? 2 * h : h; p[a] += x * g; p[a + 1] += y * g; p[a + 2] += z * g; p[b] -= x * k; p[b + 1] -= y * k; p[b + 2] -= z * k; };
    for (let turn = 0; turn < TURNS; turn++) {
      for (const odd of [0, 1]) for (let i = 1; i < nu; i++) for (let j = odd; j + 1 < nv; j += 2) tie(i * row + j * 5, i * row + j * 5 + 5, hv, .65, 0, false);
      for (const odd of [0, 1]) for (let i = odd; i + 1 < nu; i += 2) for (let j = 0; j < nv; j++) tie(i * row + j * 5, (i + 1) * row + j * 5, hu, .5, .3, i === 0);
    }
  }
}

// --- the patterns -------------------------------------------------------------
// A flag is cut into small fields along the lines of its pattern, so that no colour lies over
// another: laid one on the other they came through each other in the folds.
type P2 = [number, number]; type Ring = P2[]; export interface Piece { ring: Ring; mat: string }
const clip = (ring: Ring, a: P2, b: P2, keep: 1 | -1): Ring => {
  const n = [-(b[1] - a[1]), b[0] - a[0]], far = (p: P2) => ((p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]) * keep, out: Ring = [];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], f = far(p), g = far(q); if (f >= -1e-9) out.push(p); if (f > 1e-9 && g < -1e-9 || f < -1e-9 && g > 1e-9) { const s = f / (f - g); out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); } });
  return out;
};
const area = (r: Ring) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
// `over`: rings without a hollow, each laid over what came before; `mat` null cuts away all outside `ring`s of the outline.
const cut = (pieces: Piece[], over: Piece): Piece[] => pieces.flatMap(p => {
  let left = p.ring; const out: Piece[] = [], R = area(over.ring) < 0 ? [...over.ring].reverse() : over.ring;
  for (let i = 0; i < R.length && left.length > 2; i++) { const a = R[i], b = R[(i + 1) % R.length], o = clip(left, a, b, -1); if (o.length > 2 && Math.abs(area(o)) > 1e-8) out.push({ring: o, mat: p.mat}); left = clip(left, a, b, 1); }
  if (left.length < 3 || Math.abs(area(left)) <= 1e-8) return [p]; return [...out, {ring: left, mat: over.mat}];
});
const box = (a: number, b: number, c: number, d: number): Ring => [[a, b], [c, b], [c, d], [a, d]];
const within = (r: Ring, w: number, h: number) => ([[[0, 0], [w, 0]], [[w, 0], [w, h]], [[w, h], [0, h]], [[0, h], [0, 0]]] as [P2, P2][]).reduce((q, [a, b]) => clip(q, a, b, 1), r);

// The outline, in rings without a hollow, and what lies on it. Metres along the fly and down the hoist.
export function pattern(f: Flag): {outline: Piece[]; over: Piece[]} {
  const H = f.hoist, L = f.fly;
  if (f.id === 'flags/ensign') {
    // The Union as it is laid down: with k its height, St Andrew's white k/5 wide, St Patrick's red
    // k/15 on one side of the middle of each arm, below it by the hoist and above it by the fly;
    // St George's red k/5 with a white edge of k/15.
    const w = L / 2, k = H / 2, l = Math.hypot(w, k), m: P2 = [w / 2, k / 2], over: Piece[] = [];
    const arm = (sx: number, sy: number, from: number, to: number, mat: string) => { const d = [sx * w / l, sy * k / l], n = [-d[1], d[0]], up = n[1] > 0 ? 1 : -1, at = (s: number, o: number): P2 => [m[0] + d[0] * s + n[0] * o * up, m[1] + d[1] * s + n[1] * o * up]; over.push({ring: within([at(0, from), at(l, from), at(l, to), at(0, to)], w, k), mat}); }; // o counts downwards
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) arm(x, y, -k / 10, k / 10, 'buntingWhite'); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) arm(x, y, x < 0 ? 0 : -k / 15, x < 0 ? k / 15 : 0, 'buntingRed');
    const a = k / 6, b = k / 10; over.push({ring: box(0, k / 2 - a, w, k / 2 + a), mat: 'buntingWhite'}, {ring: box(w / 2 - a, 0, w / 2 + a, k), mat: 'buntingWhite'}, {ring: box(0, k / 2 - b, w, k / 2 + b), mat: 'buntingRed'}, {ring: box(w / 2 - b, 0, w / 2 + b, k), mat: 'buntingRed'});
    return {outline: [{ring: box(0, 0, L, H), mat: 'buntingBlue'}], over};
  }
  if (f.id === 'flags/house-flag') {
    const t = H * .14, star = Array.from({length: 10}, (_, i): P2 => { const r = (i % 2 ? .382 : 1) * H * .27, q = i * Math.PI / 5; return [L * .3 + r * Math.sin(q), H / 2 - r * Math.cos(q)]; }), mid: P2 = [L * .3, H / 2];
    return {outline: [{ring: [[0, 0], [L, t], [L * .68, H / 2], [0, H / 2]], mat: 'buntingRed'}, {ring: [[0, H / 2], [L * .68, H / 2], [L, H - t], [0, H]], mat: 'buntingRed'}], over: star.map((p, i) => ({ring: [mid, p, star[(i + 1) % 10]], mat: 'buntingWhite'}))};
  }
  return {outline: [{ring: [[0, 0], [L, H * .46], [L, H * .68], [0, H]], mat: 'buntingDark'}], over: []};
}
// All fields of a flag on a net of nu by nv, whose corners alone follow the cloth.
export function fields(f: Flag, nu: number, nv: number): Piece[] {
  const {outline, over} = pattern(f), out: Piece[] = [], S = f.scale, W = (f.form ? 2.5 : 3.6) * S / nu, V = (f.form ? 1.3 : 1.8) * S / nv;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const c = box(i * W, j * V, (i + 1) * W, (j + 1) * V); let list: Piece[] = [];
    for (const o of outline) { const R = area(o.ring) < 0 ? [...o.ring].reverse() : o.ring, r = R.reduce((q, a, k) => q.length > 2 ? clip(q, a, R[(k + 1) % R.length], 1) : q, c); if (r.length > 2 && area(r) > 1e-8) list.push({ring: r, mat: o.mat}); }
    for (const o of over) if (o.ring.some(p => p[0] > c[0][0] - 1) && Math.min(...o.ring.map(p => p[0])) < c[2][0] && Math.max(...o.ring.map(p => p[0])) > c[0][0] && Math.min(...o.ring.map(p => p[1])) < c[2][1] && Math.max(...o.ring.map(p => p[1])) > c[0][1]) list = cut(list, o);
    out.push(...list);
  }
  return out;
}
