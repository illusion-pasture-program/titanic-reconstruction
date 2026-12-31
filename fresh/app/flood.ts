// Plays back the night the solver worked out (fresh/flood). Holds the baked
// water, finds what of it is in view, and answers what stands where.
//
// Per picture: one pass over all cells to read their level at this moment, one
// over those in view to list what to draw, and the drawing. No water is moved
// here; to jump to any moment costs the same as to go on from the last.
import stepCode from './flood-step.wgsl?raw';
import sceneCode from './scene.wgsl?raw';
import waterCode from './flood.wgsl?raw';
import cutCode from './flood-cut.wgsl?raw';
import foamCode from './flood-foam.wgsl?raw';
import type {Vec3} from '../../src/engine/math';
import type {Camera} from './renderer';

interface Head { dx: number; x0: number; y0: number; mid: number; end: number; count: number; boxes: number; frames: number; at: Record<string, [number, number]>; doors: [number, number, string][] }
export interface Pose { level: number; trim: number; list: number }
const NX = 65536, FLECKS = 98304; // so many flecks of froth at once, 48 bytes each

export class Flood {
  time = 0; end = 0; doors: Head['doors'] = []; pose: Pose = {level: 9.83, trim: 0, list: 0}; megabytes = 0; shown = {boxes: 0, chunks: 0};
  private cells!: Uint32Array; private lo!: Float32Array; private knots!: Uint32Array; private boxes!: Uint32Array; private corner!: Float32Array; private poses!: Float32Array; private byColumn = new Map<number, number[]>();
  private uni!: GPUBuffer; private see!: GPUBuffer; private chunk!: GPUBuffer; private args!: GPUBuffer; private falls!: GPUBuffer;
  private step!: GPUComputePipeline; private pick!: GPUComputePipeline; private froth!: GPUComputePipeline; private bindStep!: GPUBindGroup; private bindPick!: GPUBindGroup; private bindFalls!: GPUBindGroup;
  private pipes: Record<string, GPURenderPipeline> = {}; private drawLayout!: GPUBindGroupLayout; private parts!: {fixed: GPUBindGroupEntry[]; tops: GPUBuffer; falls: GPUBuffer};
  private binds: {key: unknown; tops: GPUBindGroup; falls: GPUBindGroup} | null = null; private list!: Uint32Array; private stepped = '';
  // The froth: where it may be made (also out of the picture, whence it drifts in), its flecks, and how they are drawn.
  private foam!: {make: GPUComputePipeline; bind: GPUBindGroup[]; chunk: GPUBuffer; list: Uint32Array; flecks: GPUBuffer; pipe: GPURenderPipeline; layout: GPUBindGroupLayout; drawn: {key: unknown; bind: GPUBindGroup} | null};
  constructor(private d: GPUDevice, private head: Head) { this.end = head.end; this.doors = head.doors; }

  static async load(d: GPUDevice, base: string, layouts: GPUBindGroupLayout[], format: GPUTextureFormat): Promise<Flood | null> {
    const stamp = '?' + Date.now(), h = await fetch(base + 'flood/flood.json' + stamp); if (!h.ok) return null;
    const f = new Flood(d, await h.json()), b = await fetch(base + 'flood/flood.bin' + stamp); if (!b.ok) return null;
    f.fill(await b.arrayBuffer(), layouts, format); return f;
  }
  private fill(all: ArrayBuffer, layouts: GPUBindGroupLayout[], format: GPUTextureFormat) {
    const d = this.d, H = this.head, S = GPUBufferUsage.STORAGE, part = (k: string) => new Uint32Array(all, H.at[k][0], H.at[k][1] / 4), F = (k: string) => new Float32Array(all, H.at[k][0], H.at[k][1] / 4);
    this.megabytes = all.byteLength / 1e6; this.cells = part('cells'); this.lo = F('cells'); this.knots = part('knots'); this.boxes = part('boxes'); this.corner = F('boxes'); this.poses = F('pose');
    for (let c = 0; c < H.count; c++) { const at = this.cells[c * 8 + 2], key = (at & 65535) + (at >>> 16) * NX, l = this.byColumn.get(key); if (l) l.push(c); else this.byColumn.set(key, [c]); }
    // Beside a cell two may stand, one over the other, as over and under a tread or beside a landing; `sides` names one of them.
    // The other names this cell, and so is found: the second half of the table holds it (`by` in the shaders). Without it
    // the surface ended where only the dry one was named, and there were slits in the water beside stairs and posts.
    const S4 = part('sides'), both = new Uint32Array(H.count * 8).fill(0xffffffff); both.set(S4); for (let o = 0; o < H.count; o++) for (let z = 0; z < 4; z++) { const n = S4[o * 4 + z]; if (n < 0xfffffffe && S4[n * 4 + (z ^ 1)] !== o) both[(H.count + n) * 4 + (z ^ 1)] = o; }
    const send = (a: Uint32Array) => { const b = d.createBuffer({size: a.byteLength, usage: S | GPUBufferUsage.COPY_DST}); d.queue.writeBuffer(b, 0, a as any); return b; }, room = (n: number, usage = S) => d.createBuffer({size: n, usage});
    const cells = send(this.cells), knots = send(this.knots), sides = send(both), state = room(H.count * 16), drift = room(H.count * 16), foam = room(H.count * 4), tops = room(H.count * 4), falls = this.falls = room(H.count * 4);
    let most = 0; for (let k = 0; k < H.boxes; k++) most += Math.ceil(this.boxes[k * 8 + 1] / 64);
    this.list = new Uint32Array(most * 2); this.chunk = room(most * 8, S | GPUBufferUsage.COPY_DST);
    this.uni = room(64, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST); this.see = room(64, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST); this.args = room(64,S | GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST);
    const C = GPUShaderStage.COMPUTE, V = GPUShaderStage.VERTEX, X = GPUShaderStage.FRAGMENT, ro = 'read-only-storage' as const, module = d.createShaderModule({code: stepCode});
    const a = d.createBindGroupLayout({entries: ['uniform', ro, ro, 'storage', ro, ro, 'storage', 'storage'].map((type, binding) => ({binding, visibility: C, buffer: {type: type as GPUBufferBindingType}}))});
    const b = d.createBindGroupLayout({entries: [0, 1].map(binding => ({binding, visibility: C, buffer: {type: 'storage' as const}}))});
    // Two passes, two layouts: eight buffers a stage is all that is promised.
    const small = d.createBindGroupLayout({entries: ([[0, 'uniform'], [1, ro], [2, ro], [3, 'storage'], [8, 'storage']] as const).map(([binding, type]) => ({binding, visibility: C, buffer: {type}}))});
    const large = d.createBindGroupLayout({entries: ([[0, 'uniform'], [1, ro], [3, 'storage'], [4, ro], [5, ro], [6, 'storage'], [7, 'storage']] as const).map(([binding, type]) => ({binding, visibility: C, buffer: {type}}))}); void a;
    this.step = d.createComputePipeline({layout: d.createPipelineLayout({bindGroupLayouts: [small]}), compute: {module, entryPoint: 'levels'}});
    this.pick = d.createComputePipeline({layout: d.createPipelineLayout({bindGroupLayouts: [large, b]}), compute: {module, entryPoint: 'pick'}});
    this.froth = d.createComputePipeline({layout: d.createPipelineLayout({bindGroupLayouts: [large, b]}), compute: {module, entryPoint: 'froth'}});
    const all8 = [this.uni, cells, knots, state, sides, this.chunk, tops, this.args, drift].map((buffer, binding) => ({binding, resource: {buffer}})), of = (...k: number[]) => k.map(i => all8[i]);
    this.bindStep = d.createBindGroup({layout: small, entries: of(0, 1, 2, 3, 8)}); this.bindPick = d.createBindGroup({layout: large, entries: of(0, 1, 3, 4, 5, 6, 7)});
    this.bindFalls = d.createBindGroup({layout: b, entries: [{binding: 0, resource: {buffer: falls}}, {binding: 1, resource: {buffer: foam}}]});
    this.drawLayout = d.createBindGroupLayout({entries: [{binding: 0, visibility: V | X, buffer: {}}, {binding: 1, visibility: V | X, buffer: {}}, ...[2, 3, 4, 5, 6, 10].map(binding => ({binding, visibility: V, buffer: {type: ro}})),
      {binding: 7, visibility: X, texture: {}}, {binding: 8, visibility: X, texture: {sampleType: 'depth' as const, multisampled: true}}, {binding: 9, visibility: X, texture: {}}]});
    this.parts = {tops, falls, fixed: [...[this.uni, this.see, cells, sides, state, foam].map((buffer, binding) => ({binding, resource: {buffer}})), {binding: 10, resource: {buffer: drift}}]};
    const wet = d.createShaderModule({code: sceneCode + waterCode}), layout = d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], this.drawLayout]});
    const blend: GPUBlendState = {color: {srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}};
    const make = (vs: string, fs: string, keeps: boolean, depth = true) => d.createRenderPipeline({layout, vertex: {module: wet, entryPoint: vs}, fragment: {module: wet, entryPoint: fs, targets: [{format, blend}]}, primitive: {topology: vs === 'vsFull' ? 'triangle-list' : 'triangle-strip'},
      depthStencil: depth ? {format: 'depth32float', depthWriteEnabled: keeps, depthCompare: 'greater'} : undefined});
    this.cutWith = [cells, sides, state, layouts, format];
    this.pipes = {top: make('vsTop', 'fsTop', true), fall: make('vsFall', 'fsFall', false), drop: make('vsDrop', 'fsDrop', false), under: make('vsFull', 'fsUnder', false, false)};
    const flecks = room(FLECKS * 48), chunk = room(most * 8 + 8, S | GPUBufferUsage.COPY_DST), own = d.createShaderModule({code: stepCode + foamCode});
    const g0 = d.createBindGroupLayout({entries: ([[0, 'uniform'], [1, ro], [3, 'storage'], [4, ro], [5, ro], [7, 'storage']] as const).map(([binding, type]) => ({binding, visibility: C, buffer: {type}}))}), g1 = d.createBindGroupLayout({entries: [{binding: 2, visibility: C, buffer: {type: 'storage'}}]});
    const lay = d.createBindGroupLayout({entries: [{binding: 1, visibility: V | X, buffer: {}}, {binding: 8, visibility: X, texture: {sampleType: 'depth', multisampled: true}}, {binding: 9, visibility: X, texture: {}}, {binding: 12, visibility: V | X, buffer: {type: ro}}, {binding: 13, visibility: X, texture: {sampleType: 'depth'}}]});
    this.foam = {flecks, chunk, list: new Uint32Array(most * 2 + 2), layout: lay, drawn: null, make: d.createComputePipeline({layout: d.createPipelineLayout({bindGroupLayouts: [g0, g1]}), compute: {module: own, entryPoint: 'fleck'}}),
      bind: [d.createBindGroup({layout: g0, entries: [...of(0, 1, 3, 4, 7), {binding: 5, resource: {buffer: chunk}}]}), d.createBindGroup({layout: g1, entries: [{binding: 2, resource: {buffer: flecks}}]})],
      pipe: d.createRenderPipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], lay]}), vertex: {module: wet, entryPoint: 'vsFleck'}, fragment: {module: wet, entryPoint: 'fsFleck', targets: [{format, blend}]}, primitive: {topology: 'triangle-strip'}})};
  }

  poseAt(t: number): Pose {
    const p = this.poses, n = p.length / 4; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m * 4] <= t) a = m; else b = m; }
    const k = Math.max(0, Math.min(1, (t - p[a * 4]) / Math.max(1e-6, p[b * 4] - p[a * 4]))), at = (i: number) => p[a * 4 + i] + (p[b * 4 + i] - p[a * 4 + i]) * k;
    return {level: at(1), trim: at(2), list: at(3)};
  }
  // Before 0 she has not struck yet: the berg comes towards her (berg.ts).
  seek(t: number) { this.time = Math.max(-600, Math.min(this.end, t)); this.pose = this.poseAt(this.time); }
  // Which way is up, in the ship's own frame.
  up(): Vec3 { const {trim: a, list: b} = this.pose, l = Math.hypot(a, b, 1); return [-a / l, -b / l, 1 / l]; }
  sea(x: number, y: number) { return this.pose.level + this.pose.trim * (x - this.head.mid) + this.pose.list * y; }
  private depth(c: number) {
    const k = this.knots, T = this.time * 4; let a = this.cells[c * 8 + 3], b = this.cells[c * 8 + 11] - 1; if (T <= (k[a * 2] & 65535)) return 0;
    while (b - a > 1) { const m = (a + b) >> 1; if ((k[m * 2] & 65535) <= T) a = m; else b = m; }
    const p = k[a * 2], q = k[b * 2], s = Math.max(0, Math.min(1, (T - (p & 65535)) / Math.max(1, (q & 65535) - (p & 65535)))); return ((p >>> 16) + ((q >>> 16) - (p >>> 16)) * s) / 1000;
  }
  // The water at a point: its surface and its floor, or null where it is dry.
  at(x: number, y: number, z: number): {top: number; floor: number; full: boolean} | null {
    const H = this.head, i = Math.floor((x - H.x0) / H.dx), j = Math.floor((y - H.y0) / H.dx);
    for (const c of this.byColumn.get(i + j * NX) ?? []) { const lo = this.lo[c * 8], hi = this.lo[c * 8 + 1]; if (z < lo - .15 || z > hi) continue; const d = this.depth(c); if (d > .002) return {top: Math.min(hi, lo + d), floor: lo, full: lo + d >= hi - .004}; }
    return null;
  }

  // Each layer of ripples keeps the flow it has at the middle of its life (LIFE in
  // flood.wgsl): with the flow of the moment it slid about whenever that changed, and
  // the film runs the night up to twenty times as fast as its clock. How fast the
  // night goes is seen from the last picture; after a jump, not until the next.
  private clock = -1; private was = 0; private rate = 0;
  private ago(clock: number): [number, number] {
    const LIFE = 5 / 3, dt = clock - this.clock; if (dt) { const r = (this.time - this.was) / dt; this.rate = dt > 0 && dt < .5 && Math.abs(r) < 600 ? r : 0; this.clock = clock; this.was = this.time; } else if (this.was !== this.time) { this.was = this.time; this.rate = 0; }
    const at = (i: number) => { const p = clock / LIFE + i * .5; return -(p - Math.floor(p) - .5) * LIFE * this.rate; }; return [at(0), at(1)];
  }
  // `inView` says whether a box is worth drawing from here; `clock` moves the ripples.
  prepare(enc: GPUCommandEncoder, inView: (lo: Vec3, hi: Vec3) => boolean, clock = 0, eye: Vec3 = [0, 0, -1e3]) {
    const H = this.head, B = this.boxes, G = this.corner, L = this.list; let n = 0; this.shown.boxes = 0;
    for (let k = 0; k < H.boxes; k++) {
      const o = k * 8; if (!inView([G[o + 2], G[o + 3], G[o + 4]], [G[o + 5], G[o + 6], G[o + 7]])) continue;
      this.shown.boxes++; for (let f = B[o], left = B[o + 1]; left > 0; f += 64, left -= 64) { L[n * 2] = f; L[n * 2 + 1] = Math.min(64, left); n++; }
    }
    // Froth lives up to 2.5 s and may come from 12 m off: from beside the picture or from behind the eye.
    const M = this.foam.list, FAR = 34, WAY = 12; let m = 0;
    for (let k = 0; k < H.boxes; k++) {
      const o = k * 8; if (Math.hypot(...eye.map((v, i) => Math.max(0, G[o + 2 + i] - v, v - G[o + 5 + i]))) > FAR || !inView([G[o + 2] - WAY, G[o + 3] - WAY, G[o + 4] - 1], [G[o + 5] + WAY, G[o + 6] + WAY, G[o + 7] + 1])) continue;
      for (let f = B[o], left = B[o + 1]; left > 0; f += 64, left -= 64) { M[m * 2] = f; M[m * 2 + 1] = Math.min(64, left); m++; }
    }
    if (m) this.d.queue.writeBuffer(this.foam.chunk, 0, M as any, 0, m * 2);
    this.shown.chunks = n; const u = new ArrayBuffer(64), f = new Float32Array(u), w = new Uint32Array(u), p = this.pose;
    f.set([this.time, H.dx, H.x0, H.y0, p.level, p.trim, p.list, H.mid]); w[8] = H.count; w[9] = n; const ago = this.ago(clock), step = this.time + ' ' + ago.map(v => (this.time + v).toFixed(1)); f.set(ago, 10); f.set([...eye, clock], 12); this.d.queue.writeBuffer(this.uni, 0, u);
    if (n) this.d.queue.writeBuffer(this.chunk, 0, L as any, 0, n * 2);
    this.d.queue.writeBuffer(this.args, 0, new Uint32Array([4, 0, 0, 0, 12, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0]));
    const c = enc.beginComputePass();
    if (this.stepped !== step) { this.stepped = step; c.setPipeline(this.step); c.setBindGroup(0, this.bindStep); const g = Math.ceil(H.count / 256); c.dispatchWorkgroups(g); }
    if (n) { c.setBindGroup(0, this.bindPick); c.setBindGroup(1, this.bindFalls); for (const pipe of [this.pick, this.froth]) { c.setPipeline(pipe); c.dispatchWorkgroups(Math.min(n, 32768), Math.ceil(n / 32768)); } }
    if (m) { c.setPipeline(this.foam.make); this.foam.bind.forEach((g, i) => c.setBindGroup(i, g)); c.dispatchWorkgroups(Math.min(m, 32768)); }
    c.end();
  }

  // The body of water on the plane she is cut open along. Made ready when it is first asked for.
  private cutWith!: [GPUBuffer, GPUBuffer, GPUBuffer, GPUBindGroupLayout[], GPUTextureFormat]; private cut: {pipe: GPURenderPipeline; layout: GPUBindGroupLayout; faces: GPUBuffer; list: Uint32Array; at: string; n: number} | null = null;
  private face(enc: GPUCommandEncoder, t: any, cam: Camera, near: number, bind0: GPUBindGroup, bind1: GPUBindGroup, colour: GPURenderPassColorAttachment) {
    const d = this.d, H = this.head, V = GPUShaderStage.VERTEX, X = GPUShaderStage.FRAGMENT, [cells, sides, state, layouts, format] = this.cutWith;
    if (!this.cut) {
      const layout = d.createBindGroupLayout({entries: [...[0, 1].map(binding => ({binding, visibility: V | X, buffer: {}})), ...[2, 3, 4, 11].map(binding => ({binding, visibility: V, buffer: {type: 'read-only-storage' as const}})), {binding: 7, visibility: X, texture: {}}, {binding: 8, visibility: X, texture: {sampleType: 'depth' as const, multisampled: true}}]});
      const module = d.createShaderModule({code: sceneCode + waterCode + cutCode});
      this.cut = {layout, pipe: d.createRenderPipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], layout]}), vertex: {module, entryPoint: 'vsCut'}, fragment: {module, entryPoint: 'fsCut', targets: [{format}]}, primitive: {topology: 'triangle-strip'}}),
        faces: d.createBuffer({size: H.count * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST}), list: new Uint32Array(H.count), at: '', n: 0};
    }
    const c = this.cut, w = cam.view, f = [-w[2], -w[6], -w[10]], far = near + .001 + f[0] * cam.eye[0] + f[1] * cam.eye[1] + f[2] * cam.eye[2], at = [...f, far].map(v => v.toFixed(5)).join();
    if (c.at !== at) { // a column and a stretch of height on both sides of the plane; water reaches up to a whole cell, to its wall
      c.at = at; c.n = 0; const r = (Math.abs(f[0]) + Math.abs(f[1])) * H.dx + 1e-4;
      for (let k = 0; k < H.count; k++) { const ij = this.cells[k * 8 + 2], a = far - f[0] * (H.x0 + ((ij & 65535) + .5) * H.dx) - f[1] * (H.y0 + ((ij >>> 16) + .5) * H.dx), p = a - f[2] * this.lo[k * 8], q = a - f[2] * this.lo[k * 8 + 1]; if (Math.min(p, q) <= r && Math.max(p, q) >= -r) c.list[c.n++] = k; }
      if (c.n) d.queue.writeBuffer(c.faces, 0, c.list as any, 0, c.n);
    }
    if (!c.n) return; enc.copyTextureToTexture({texture: t.hdr}, {texture: t.copy}, [t.hdr.width, t.hdr.height]);
    const p = enc.beginRenderPass({colorAttachments: [colour]}); p.setPipeline(c.pipe); p.setBindGroup(0, bind0); p.setBindGroup(1, bind1);
    p.setBindGroup(2, d.createBindGroup({layout: c.layout, entries: [...[this.uni, this.see, cells, sides, state].map((buffer, binding) => ({binding, resource: {buffer}})), {binding: 11, resource: {buffer: c.faces}}, {binding: 7, resource: t.copy.createView()}, {binding: 8, resource: t.depth.createView()}]})); p.draw(4, c.n); p.end();
  }
  // `white`: what comes out as white in the finished picture.
  draw(enc: GPUCommandEncoder, t: any, cam: Camera, focal: number, near: number, bind0: GPUBindGroup, bind1: GPUBindGroup, W: number, H: number, white = 1) {
    const V = cam.view, d = this.d, w = this.at(...cam.eye), o = this.sea(cam.eye[0], cam.eye[1]), under = w ? w.top > cam.eye[2] : false, s = new Float32Array(16);
    s.set([W, H, focal, near, V[0], V[4], V[8], white, V[1], V[5], V[9], 0, -V[2], -V[6], -V[10], w?.full ? 1e3 : w?.top ?? o]); d.queue.writeBuffer(this.see, 0, s);
    if (this.binds?.key !== t) {
      const bind = (b: GPUBuffer) => d.createBindGroup({layout: this.drawLayout, entries: [...this.parts.fixed, {binding: 6, resource: {buffer: b}}, {binding: 7, resource: t.copy.createView()}, {binding: 8, resource: t.depth.createView()}, {binding: 9, resource: t.glow[3].createView()}]});
      this.binds = {key: t, tops: bind(this.parts.tops), falls: bind(this.parts.falls)};
    }
    const B = this.binds!, copy = () => enc.copyTextureToTexture({texture: t.hdr}, {texture: t.copy}, [W, H]), colour: GPURenderPassColorAttachment = {view: t.hdr.createView(), loadOp: 'load', storeOp: 'store'};
    if (this.shown.chunks) {
      copy(); const p = enc.beginRenderPass({colorAttachments: [colour], depthStencilAttachment: {view: t.wet.createView(), depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store'}});
      p.setBindGroup(0, bind0); p.setBindGroup(1, bind1);
      p.setPipeline(this.pipes.top); p.setBindGroup(2, B.tops); p.drawIndirect(this.args, 0); p.end();
      if (!under && !cam.open) {
        const o = this.foam; if (o.drawn?.key !== t) o.drawn = {key: t, bind: d.createBindGroup({layout: o.layout, entries: [{binding: 1, resource: {buffer: this.see}}, {binding: 8, resource: t.depth.createView()}, {binding: 9, resource: t.glow[3].createView()}, {binding: 12, resource: {buffer: o.flecks}}, {binding: 13, resource: t.wet.createView()}]})};
        const q = enc.beginRenderPass({colorAttachments: [colour]}); q.setPipeline(o.pipe); q.setBindGroup(0, bind0); q.setBindGroup(1, bind1); q.setBindGroup(2, o.drawn.bind); q.drawIndirect(this.args, 48); q.end();
      }
      // What is seen through falling water includes the pools behind it.
      copy(); const s = enc.beginRenderPass({colorAttachments: [colour], depthStencilAttachment: {view: t.wet.createView(), depthLoadOp: 'load', depthStoreOp: 'discard'}});
      s.setBindGroup(0, bind0); s.setBindGroup(1, bind1); s.setBindGroup(2, B.falls); s.setPipeline(this.pipes.fall); s.drawIndirect(this.args, 16); s.setPipeline(this.pipes.drop); s.drawIndirect(this.args, 32); s.end();
    }
    if (cam.open) this.face(enc, t, cam, near, bind0, bind1, colour);
    else if (under) { copy(); const p = enc.beginRenderPass({colorAttachments: [colour]}); p.setBindGroup(0, bind0); p.setBindGroup(1, bind1); p.setBindGroup(2, B.tops); p.setPipeline(this.pipes.under); p.draw(3); p.end(); }
  }
}
