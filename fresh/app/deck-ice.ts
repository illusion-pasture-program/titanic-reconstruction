// The ice that came down on her decks as the berg went by, and lay there through the night.
// Every piece's way is worked out beforehand (bake-ice.mjs, into deck-ice.bin): where it is at
// a given second is read from that, so the same second gives the same picture. When the sea
// has come up over it a piece floats. Nothing of this is drawn before the blow or by day.
//
// `loose` lists the pieces fit for a hand or a foot, for later: who picks one up takes its row
// out of the hands of the clock with `take(row, place)`, and gives it back with `take(row, null)`.
import sceneCode from './scene.wgsl?raw';
import bergCode from './berg.wgsl?raw';
import code from './deck-ice.wgsl?raw';
import file from './deck-ice.bin?url';

export interface Loose { row: number; p: number[]; long: number; kg: number } // place of its middle at 23.41, longest side in metres, weight
interface Head { from: number; settled: number; stirs: number; pieces: number; keys: number; corners: number; triangles: number; lumps: number; runs: [number, number, number][]; light: number[]; origin: number[]; reach: number; loose: Loose[] }
const ROW = 20, FAR = 60; // floats a piece; beyond so many metres its crumbs are finer than a pixel

export class DeckIce {
  on = false; loose: Loose[]; private pipes: GPURenderPipeline[] = []; private ready: Promise<unknown>; private corners: GPUBuffer; private index: GPUBuffer; private place: GPUBuffer; private out: Float32Array; private rows: Float32Array; private rowsU: Uint32Array; private lie: Int16Array;
  private shone: Float32Array; // light baked on the planks, of the sky and of the lamps
  private times: Float32Array; private keys: Int16Array; private last = NaN; private crumbs = false; private held = new Map<number, {p: number[]; q: number[]}>(); private dirty = true; private wasWet = false; private still: Float64Array;

  static async load(d: GPUDevice, layouts: GPUBindGroupLayout[], format: GPUTextureFormat, depth: GPUTextureFormat): Promise<DeckIce> {
    const r = await fetch(file); if (!r.ok) throw Error('deck-ice.bin is missing: node fresh/bake-ice.mjs');
    const all = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(all).getUint32(0, true);
    const i = new DeckIce(d, layouts, format, depth, JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, n))), all, 4 + n); await i.ready; return i;
  }
  private constructor(private d: GPUDevice, layouts: GPUBindGroupLayout[], format: GPUTextureFormat, depth: GPUTextureFormat, private head: Head, all: ArrayBuffer, at: number) {
    const U = GPUBufferUsage, H = head, room = (size: number, usage: number) => d.createBuffer({size, usage: usage | U.COPY_DST}); this.loose = H.loose;
    this.rows = new Float32Array(all, at, H.pieces * 8); this.rowsU = new Uint32Array(all, at, H.pieces * 8); this.lie = new Int16Array(all, at, H.pieces * 16); at += H.pieces * 32;
    this.times = new Float32Array(all, at, H.keys); at += H.keys * 4; this.keys = new Int16Array(all, at, H.keys * 8); at += H.keys * 16;
    this.corners = room(H.corners * 12, U.VERTEX); d.queue.writeBuffer(this.corners, 0, all, at, H.corners * 12); at += H.corners * 12;
    this.index = room(H.triangles * 12, U.INDEX); d.queue.writeBuffer(this.index, 0, all, at, H.triangles * 12);
    at += H.triangles * 12; this.shone = new Float32Array(all, at, H.light[3] * H.light[4] * 6);
    this.still = new Float64Array(H.pieces * 2).fill(NaN); this.out = new Float32Array(H.pieces * ROW * 2); this.place = room(this.out.byteLength, U.VERTEX); // the pieces, then the wet under them
    const noise = 'fn hash3' + bergCode.split('fn hash3')[1].split('// The light of her side')[0], module = d.createShaderModule({code: sceneCode + noise + code}), layout = d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1]]});
    const each: GPUVertexBufferLayout = {arrayStride: ROW * 4, stepMode: 'instance', attributes: [0, 1, 2, 3, 4].map(i => ({shaderLocation: 2 + i, offset: i * 16, format: 'float32x4' as const}))}, corner: GPUVertexBufferLayout = {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: 'snorm16x4'}, {shaderLocation: 1, offset: 8, format: 'snorm8x4'}]};
    const make = (vs: string, fs: string, buffers: GPUVertexBufferLayout[], wet: boolean) => d.createRenderPipelineAsync({layout, vertex: {module, entryPoint: vs, buffers}, fragment: {module, entryPoint: fs, targets: [{format, ...(wet ? {blend: {color: {srcFactor: 'one', dstFactor: 'src-alpha'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}}} : {})}]}, primitive: {topology: 'triangle-list'}, multisample: {count: 4}, depthStencil: {format: depth, depthWriteEnabled: !wet, depthCompare: 'greater-equal', ...(wet ? {depthBias: 2, depthBiasSlopeScale: 1} : {})}});
    this.ready = Promise.all([make('vsLump', 'fsLump', [corner, each], false), make('vsWet', 'fsWet', [each], true)]).then(p => { this.pipes = p; });
  }

  // Someone has picked piece `row` up, or put it down again (null: it lies where the clock has it).
  take(row: number, at: {p: number[]; q: number[]} | null) { if (at) this.held.set(row, at); else this.held.delete(row); this.dirty = true; }

  // `night`: seconds after 23.40, or null when it is not that night.
  prepare(night: number | null, eye: number[], sea: (x: number, y: number) => number, inView: (lo: number[], hi: number[]) => boolean) {
    const H = this.head; let t = night ?? 0; this.on = night !== null && t >= H.from; if (!this.on) return;
    const deep = Math.max(0, sea(212, 0) - 21); // the sea over the well deck, and the ice with it
    this.on = deep < 7 && inView([203, -22, t < H.settled ? 10 : 20.5], [239, 13, t < H.settled ? 33 : 24.6 + deep]); if (!this.on) return;
    this.crumbs = Math.hypot(eye[0] - Math.max(204, Math.min(238, eye[0])), eye[1] + 10, eye[2] - 21) < FAR;
    const wet = sea(238, 0) > 20.5 || sea(204, 0) > 20.5, calm = H.settled + 9;
    if (t > calm && t < H.stirs && !wet) t = Math.max(calm, Math.floor(t / 20) * 20); // nothing stirs: only the wet spreads, in steps of twenty seconds, the same whichever second is asked for first
    if (!this.dirty && t === this.last && wet === this.wasWet) return; this.last = t;
    if (this.dirty || wet || this.wasWet) this.still.fill(NaN); this.dirty = false; this.wasWet = wet; const still = this.still; let changed = false; // from when to when each piece stays as it was last set down here
    const o = this.out, R = this.rows, U = this.rowsU, T = this.times, K = this.keys, S = H.reach / 32767, [ox, oy, oz] = H.origin, [x0, y0, grid, lx, ly] = H.light, many = H.pieces;
    for (let i = 0; i < many; i++) {
      if (t >= still[i * 2] && t < still[i * 2 + 1]) continue; changed = true; still[i * 2] = NaN;
      const r = i * 8, a = i * ROW, w = (many + i) * ROW, from = U[r], n = U[r + 1], size = R[r + 2]; o[a + 3] = 0; o[w + 11] = 0;
      if (T[from] > t) { still[i * 2] = -Infinity; still[i * 2 + 1] = T[from]; continue; } if (R[r + 5] <= t) { still[i * 2] = R[r + 5]; still[i * 2 + 1] = Infinity; continue; }
      let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[from + m] <= t) lo = m; else hi = m; }
      const p = (from + lo) * 8, q = (from + Math.min(hi, n - 1)) * 8, t0 = T[from + lo], t1 = T[from + hi]; let k = t >= t1 ? 1 : (t - t0) / (t1 - t0 || 1), s = 0;
      let rest = t >= t1 ? t1 : Infinity, until = Infinity; if (t < t1 && t1 - t0 > 20) { rest = t0; until = t1; for (let j = 0; j < 8; j++) if (Math.abs(K[p + j] - K[q + j]) > (j < 4 ? 8 : 1500)) rest = Infinity; if (rest === t0) k = 1; } // since when it lies there, and until when
      if (t >= rest + 601 && t < until) { still[i * 2] = rest + 601; still[i * 2 + 1] = until; } // the wet round it spreads for ten minutes
      for (let j = 4; j < 8; j++) s += K[p + j] * K[q + j]; const g = s < 0 ? -k : k;
      let x = ox + (K[p] + (K[q] - K[p]) * k) * S, y = oy + (K[p + 1] + (K[q + 1] - K[p + 1]) * k) * S, z = oz + (K[p + 2] + (K[q + 2] - K[p + 2]) * k) * S, l = 0;
      for (let j = 0; j < 4; j++) { const v = K[p + 4 + j] * (1 - k) + K[q + 4 + j] * g; o[a + 4 + j] = v; l += v * v; } l = 1 / Math.sqrt(l || 1); for (let j = 4; j < 8; j++) o[a + j] *= l;
      const hand = this.held.get(i); if (hand) { [x, y, z] = hand.p; o.set(hand.q, a + 4); }
      // The planks under it: known for where it comes to rest; as long as it is far over them, those of the well deck.
      const lies = R[r + 5] > 1e8, deck = 20.9 + (x - 205) * .0286, own = z - R[r + 7], ground = lies && (own < deck + .35 || x > 220.9 && own < 24.5) ? own : deck; let afloat = false; if (lies && wet) { const top = sea(x, y) + size * .12 - size * .55; if (top > z) { z = top; afloat = true; } }
      o[a] = x; o[a + 1] = y; o[a + 2] = z; o[a + 3] = size; o[a + 8] = R[r + 3]; o[a + 9] = R[r + 4]; o[a + 10] = ground; o[a + 11] = 0;
      const u = Math.max(0, Math.min(lx - 1.001, (x - x0) / grid - .5)), v = Math.max(0, Math.min(ly - 1.001, (Math.max(y, -12.1 + Math.max(0, x - 206) * .115) /* never from outside her rail, where the net looks down her lit side */ - y0) / grid - .5)), iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, L = this.shone, c = (iv * lx + iu) * 6, e = c + lx * 6;
      for (let j = 0; j < 6; j++) o[a + 12 + j + (j > 2 ? 1 : 0)] = (L[c + j] * (1 - fu) + L[c + 6 + j] * fu) * (1 - fv) + (L[e + j] * (1 - fu) + L[e + 6 + j] * fu) * fv;
      // Wet planks round what lies still. At a degree of frost ice hardly melts: the pool is what came with it, and spreads for ten minutes.
      if (lies && !hand && !afloat && size > .012 && this.lie[i * 16 + 12] !== -32768 && t >= rest) { const age = t - rest; o.set([x, y, z, size, this.lie[i * 16 + 12] / 65534, this.lie[i * 16 + 13] / 65534, 0, 0, R[r + 3], R[r + 4], ground, Math.min(1, .02 + .48 * Math.min(1, age / 8) + .5 * Math.min(1, Math.max(0, age) / 600))], w); for (let j = 12; j < 19; j++) o[w + j] = o[a + j]; }
    }
    if (changed) this.d.queue.writeBuffer(this.place, 0, o as any);
  }

  draw(p: GPURenderPassEncoder, bind0: GPUBindGroup, bind1: GPUBindGroup) {
    if (!this.on) return; const H = this.head; p.setBindGroup(0, bind0); p.setBindGroup(1, bind1);
    if (this.crumbs) { p.setPipeline(this.pipes[1]); p.setVertexBuffer(0, this.place, H.pieces * ROW * 4); p.draw(6, H.pieces); }
    p.setPipeline(this.pipes[0]); p.setVertexBuffer(0, this.corners); p.setVertexBuffer(1, this.place); p.setIndexBuffer(this.index, 'uint32');
    let first = 0; for (const [i, [from, count, n]] of H.runs.entries()) { if (n && (i < H.lumps || this.crumbs)) p.drawIndexed(count, n, from, 0, first); first += n; }
  }
}
