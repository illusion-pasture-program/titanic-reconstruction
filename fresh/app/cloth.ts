// Draws her three flags, moving: how they hang is cloth-form.ts, worked out by fresh/bake-cloth.py.
// The still flags of the package (ship/flags.mjs) are left out while these are drawn; the ropes
// along their hoists stay. By day only: they were taken in at sunset.
//
// To look at them: ?knots=22 in the page, or `knots` in a shot of film/. At 0 knots they hang.
// A camera with a focal length of its own is a photographer's: it sees them as the photographs
// of 11 April 1912 do, in a light air from ahead, whatever the clock says.
import tableFile from './cloth.bin?url';
import code from './cloth.wgsl?raw';
import {FLAGS, Rounds, TURNS, fields} from './cloth-form';

type V3 = [number, number, number];
interface Box { lo: V3; hi: V3 }
interface Has { parts: {id?: string}[]; materials: {name: string}[]; groups: (Box & {byDay?: boolean; as?: string})[] }
export interface Moment { t: number; wind: number; still: boolean; sun: V3; through: V3 /* sun that comes through the wool, beside the light of the sky */; near: (b: Box) => boolean /* whether a flag, or its shade, can be seen: the others wait */ }
const TILE = 640, FINE = [96, 64, 64], JOB = 44 /* numbers in a Job of cloth.wgsl */, THROUGH = .30; // fine cells along the fly; share of the sun thin wool lets by

export class Cloth {
  private uni: GPUBuffer; private net: GPUBuffer; private vb: GPUBuffer; private lb: GPUBuffer; private ib: GPUBuffer; private moves: GPUBuffer;
  private pipe: GPUComputePipeline; private bind: GPUBindGroup; private copy: GPURenderPipeline; private points = 0; private parts: {from: number; count: number; box: Box}[] = [];
  private jobs: Float32Array; private work: GPUBuffer; private hang: GPUComputePipeline; private bindHang: GPUBindGroup; private key = ''; private laid = ['', '', '']; private layMove: GPUBindGroupLayout;
  private maps: {map: GPUTexture; view: GPUTextureView; keep: GPUTexture; rects: ([number, number, number, number] | null)[]; put: GPUBindGroup; dirty: boolean}[] = [];
  static async load(d: GPUDevice, pack: Has): Promise<Cloth | null> { return FLAGS.every(f => pack.parts.some(p => p?.id === f.id)) ? new Cloth(d, pack, new Rounds(await fetch(tableFile).then(r => { if (!r.ok) throw Error('cloth.bin is missing: python fresh/bake-cloth.py'); return r.arrayBuffer(); }))) : null; }

  constructor(private d: GPUDevice, pack: Has, private rounds: Rounds) {
    const B = GPUBufferUsage, n = rounds.nu * rounds.nv, mat = (name: string) => { const i = pack.materials.findIndex(m => m.name === name); if (i < 0) throw Error('No material ' + name); return i; };
    const list: number[] = [], how: number[] = [], index: number[] = [];
    FLAGS.forEach((f, k) => {
      const nu = FINE[k], nv = nu / 2, part = pack.parts.findIndex(p => p?.id === f.id), W = (f.form ? 2.5 : 3.6) * f.scale / nu, V = (f.form ? 1.3 : 1.8) * f.scale / nv, from = index.length;
      for (const back of [0, 1]) { const had = new Map<string, number>(); for (const {ring, mat: name} of fields(f, nu, nv)) {
        // A corner belongs to the cell its field lies in.
        const mid = [0, 1].map(c => ring.reduce((s, p) => s + p[c], 0) / ring.length), cell = [Math.floor(mid[0] / W), Math.floor(mid[1] / V)], m = mat(name);
        const at = ring.map(([u, v]) => { const key = [m, cell[0], cell[1], u.toFixed(5), v.toFixed(5)].join(); let i = had.get(key); if (i === undefined) { had.set(key, i = this.points++); list.push(u, v, u / W, v / V, cell[0], cell[1], 0, 0, 0, (rounds.nu - 1) / nu); how.push(k | back << 4, m, part); } return i; });
        for (let i = 1; i + 1 < at.length; i++) index.push(at[0], back ? at[i + 1] : at[i], back ? at[i] : at[i + 1]);
      } }
      // Wherever it may come on its rounds.
      const lo: V3 = [9, 9, 9], hi: V3 = [-9, -9, -9]; rounds.reach(f, lo, hi);
      const box = {lo: lo.map((v, i) => v + f.head[i] - .05) as V3, hi: hi.map((v, i) => v + f.head[i] + .05) as V3}; this.parts.push({from, count: index.length - from, box});
      const g = pack.groups.find(g => g.byDay && !g.as && f.head.every((v, i) => v > g.lo[i] - .3 && v < g.hi[i] + .3)); if (g) { g.lo = box.lo; g.hi = box.hi; } // what is drawn, or not, by where the eye looks
    });
    const make = (data: ArrayBufferView, usage: number) => { const b = d.createBuffer({size: data.byteLength, usage: usage | B.COPY_DST}); d.queue.writeBuffer(b, 0, data as any); return b; };
    const F = new Float32Array(list), H = new Uint32Array(F.buffer); for (let i = 0; i < this.points; i++) H.set(how.slice(i * 3, i * 3 + 3), i * 10 + 6);
    this.jobs = new Float32Array(FLAGS.length * JOB); this.work = d.createBuffer({size: this.jobs.byteLength, usage: B.STORAGE | B.COPY_DST}); if (n !== 561) throw Error('cloth.wgsl makes room for 561 points');
    this.uni = d.createBuffer({size: 48, usage: B.UNIFORM | B.COPY_DST}); this.net = d.createBuffer({size: FLAGS.length * n * 32, usage: B.STORAGE | B.COPY_SRC}); this.ib = make(new Uint32Array(index), B.INDEX); const at = make(F, B.STORAGE);
    this.vb = d.createBuffer({size: this.points * 32, usage: B.STORAGE | B.VERTEX}); this.lb = d.createBuffer({size: this.points * 8, usage: B.STORAGE | B.VERTEX}); this.moves = d.createBuffer({size: 256 * 12, usage: B.UNIFORM | B.COPY_DST});
    const module = d.createShaderModule({code}); this.pipe = d.createComputePipeline({layout: 'auto', compute: {module, entryPoint: 'lay'}});
    this.bind = d.createBindGroup({layout: this.pipe.getBindGroupLayout(0), entries: [this.uni, this.net, at, this.vb, this.lb].map((buffer, binding) => ({binding, resource: {buffer}}))});
    const table = make(new Uint8Array(rounds.table, 0, rounds.table.byteLength & ~3), B.STORAGE), [PLACE, OPEN] = rounds.at; this.hang = d.createComputePipeline({layout: 'auto', compute: {module, entryPoint: 'hang', constants: {PLACE: PLACE / 2, OPEN, TURNS}}});
    this.bindHang = d.createBindGroup({layout: this.hang.getBindGroupLayout(0), entries: [table, this.work, this.net].map((buffer, i) => ({binding: 5 + i, resource: {buffer}}))});
    this.layMove = d.createBindGroupLayout({entries: [{binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: {sampleType: 'depth'}}, {binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: {hasDynamicOffset: true, minBindingSize: 16}}]});
    const none = d.createBindGroupLayout({entries: []}); this.copy = d.createRenderPipeline({layout: d.createPipelineLayout({bindGroupLayouts: [none, this.layMove]}), vertex: {module, entryPoint: 'whole'}, fragment: {module, entryPoint: 'copy', targets: []}, depthStencil: {format: 'depth32float', depthWriteEnabled: true, depthCompare: 'always'}});
  }

  // Lays the cloth for this moment, before anything is drawn with it. Nothing is done twice.
  step(m: Moment) {
    const r = this.rounds, {nu, nv} = r, form = m.still ? 'still' : m.t + '/' + m.wind, wanted = this.parts.map((p, k) => form !== this.laid[k] && (!this.laid[k] || m.near(p.box))), news = wanted.some(w => w);
    const key = [...m.sun, ...m.through].map(v => v.toFixed(4)).join(); if (key === this.key && !news) return; this.key = key;
    let count = 0; const F = this.jobs, U = new Uint32Array(F.buffer), enc = this.d.createCommandEncoder(), p = enc.beginComputePass();
    if (news) {
      for (const q of this.maps) q.dirty = true;
      FLAGS.forEach((f, k) => {
        if (!wanted[k]) return; this.laid[k] = form; const o = count++ * JOB, list = r.moments(f, m.t, m.wind, m.still);
        F.set([...f.head, m.still ? 1 : f.scale, (f.form ? 2.5 : 3.6) / (nu - 1), (f.form ? 1.3 : 1.8) / (nv - 1), m.still ? 0 : 1], o); U.set([k, list.length, nu, nv], o + 8); list.forEach(([from, w, sky], i) => { U[o + 12 + i * 4] = from; F[o + 13 + i * 4] = w; F[o + 14 + i * 4] = sky; });
      });
      this.d.queue.writeBuffer(this.work, 0, F as any, 0, count * JOB); p.setPipeline(this.hang); p.setBindGroup(0, this.bindHang); p.dispatchWorkgroups(count);
    }
    const u = new Float32Array(12); u.set(m.sun, 0); u.set(m.through.map(v => v * THROUGH), 4); new Uint32Array(u.buffer).set([nu, nv, this.points, 0], 8); this.d.queue.writeBuffer(this.uni, 0, u);
    p.setPipeline(this.pipe); p.setBindGroup(0, this.bind); p.dispatchWorkgroups(Math.ceil(this.points / 64)); p.end(); this.d.queue.submit([enc.finish()]);
  }

  // The shade map `map` was drawn anew, without flags: keep it where they may throw their shade.
  under(slot: number, map: GPUTexture, m: Float32Array) {
    const d = this.d, S = map.width, group = (texture: GPUTexture) => d.createBindGroup({layout: this.layMove, entries: [{binding: 0, resource: texture.createView()}, {binding: 1, resource: {buffer: this.moves, size: 16}}]});
    let q = this.maps[slot]; if (!q) { const keep = d.createTexture({size: [TILE * FLAGS.length, TILE], format: 'depth32float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING}); q = this.maps[slot] = {map, view: map.createView(), keep, rects: [], put: group(keep), dirty: true}; }
    q.dirty = true; q.rects = this.parts.map(({box: b}) => {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const [x, y, z] = [0, 1, 2].map(c => i >> c & 1 ? b.hi[c] : b.lo[c]), X = (m[0] * x + m[4] * y + m[8] * z + m[12] + 1) / 2 * S, Y = (1 - m[1] * x - m[5] * y - m[9] * z - m[13]) / 2 * S; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(S, Math.ceil(x1), x0 + TILE); y1 = Math.min(S, Math.ceil(y1), y0 + TILE); return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
    });
    q.rects.forEach((r, k) => { if (!r) return; for (const back of [0, 1]) { const s = back ? 1 : -1; d.queue.writeBuffer(this.moves, 256 * (slot * 6 + k * 2 + back), new Int32Array([s * (k * TILE - r[0]), -s * r[1], 0, 0])); } }); if (!q.rects.some(r => r)) return;
    const enc = d.createCommandEncoder(), p = enc.beginRenderPass({colorAttachments: [], depthStencilAttachment: {view: q.keep.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store'}}), take = group(map); p.setPipeline(this.copy); p.setBindGroup(0, this.empty);
    q.rects.forEach((r, k) => { if (!r) return; p.setViewport(k * TILE, 0, r[2], r[3], 0, 1); p.setScissorRect(k * TILE, 0, r[2], r[3]); p.setBindGroup(1, take, [256 * (slot * 6 + k * 2)]); p.draw(3); }); p.end(); d.queue.submit([enc.finish()]);
  }
  private get empty() { return this.nothing ??= this.d.createBindGroup({layout: this.copy.getBindGroupLayout(0), entries: []}); } private nothing?: GPUBindGroup;
  // Their shade at this moment, in every map that holds the place. `shown`: not by night.
  cast(enc: GPUCommandEncoder, pipe: GPURenderPipeline, suns: GPUBindGroup[], shown: boolean) {
    this.maps.forEach((q, slot) => {
      if (!q.dirty && this.shown === shown || !q.rects.some(r => r)) return; q.dirty = false;
      const p = enc.beginRenderPass({colorAttachments: [], depthStencilAttachment: {view: q.view, depthLoadOp: 'load', depthStoreOp: 'store'}}); p.setPipeline(this.copy); p.setBindGroup(0, this.empty);
      q.rects.forEach((r, k) => { if (!r) return; p.setViewport(r[0], r[1], r[2], r[3], 0, 1); p.setScissorRect(...r); p.setBindGroup(1, q.put, [256 * (slot * 6 + k * 2 + 1)]); p.draw(3); });
      if (shown) { const S = q.map.width; p.setViewport(0, 0, S, S, 0, 1); p.setScissorRect(0, 0, S, S); p.setPipeline(pipe); p.setBindGroup(0, suns[slot]); p.setVertexBuffer(0, this.vb); p.setIndexBuffer(this.ib, 'uint32'); q.rects.forEach((r, k) => { if (r) p.drawIndexed(this.parts[k].count, 1, this.parts[k].from); }); }
      p.end();
    });
    this.shown = shown;
  }
  private shown = false;
  // Draws the flag whose place in the package this is; the pipeline for solid things is set. Gives its triangles.
  draw(p: GPURenderPassEncoder, g: Box): number {
    const q = this.parts.find(q => q.box.lo === g.lo) ?? this.parts.find(q => q.box.lo[0] <= g.hi[0] + .5 && q.box.hi[0] >= g.lo[0] - .5 && q.box.lo[1] <= g.hi[1] + .5 && q.box.hi[1] >= g.lo[1] - .5 && q.box.lo[2] <= g.hi[2] + .5 && q.box.hi[2] >= g.lo[2] - .5);
    if (!q) return 0;
    p.setVertexBuffer(0, this.vb); p.setVertexBuffer(1, this.lb); p.setIndexBuffer(this.ib, 'uint32'); p.drawIndexed(q.count, 1, q.from); return q.count / 3;
  }
}
