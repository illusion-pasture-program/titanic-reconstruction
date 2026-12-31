// The iceberg: drawn between FIRST and LAST of that night (ship/berg-way.mjs) and at no
// other time or view. Its form and stuff come from berg.bin, worked out by bake-berg.py;
// where it stands comes from the clock alone, so the same second gives the same picture.
//
// Per picture: one picture of it upside down, half as large, for the sea to mirror
// (berg-sea.wgsl, which wake.ts lays before its own shader), then the ice itself among
// the solid things. Its net comes in five sizes, and each corner knows its place on the
// next coarser one: it slides there before the change, so nothing jumps.
import sceneCode from './scene.wgsl?raw';
import seaCode from './berg-sea.wgsl?raw';
import iceCode from './berg.wgsl?raw';
import file from './berg.bin?url';
import {bergAt, inSight, placed} from '../ship/berg-way.mjs';

interface Head { sizes: number[]; corners: number; runs: [number, number][]; low: [number, number]; unit: number; line: number[]; middle: [number, number]; box: [number[], number[]] }
const LINE = 180, SIZE = 32 + LINE, ROW = 24, FINE = 3.2, SPRAY = 70000; // floats of the uniform: see `Ice` in berg-sea.wgsl; bytes a corner; pixels to a cube of the net

export class Berg {
  on = false; mirror: GPUTextureView; uni: GPUBuffer; // the sea's shader reads both, always
  private pipes: GPURenderPipeline[] = []; private ready: Promise<unknown>; private group: GPUBindGroup; private corners: GPUBuffer; private index: GPUBuffer;
  private flip: {tex: GPUTexture; depth: GPUTexture} | null = null; private none: GPUTextureView; private step = 0; private data = new Float32Array(SIZE);

  static async load(d: GPUDevice, layouts: GPUBindGroupLayout[], format: GPUTextureFormat, depth: GPUTextureFormat): Promise<Berg> {
    const r = await fetch(file); if (!r.ok) throw Error('berg.bin is missing: python fresh/bake-berg.py');
    const all = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(all).getUint32(0, true);
    const b = new Berg(d, layouts, format, depth, JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, n))), all, 4 + n); await b.ready; return b;
  }
  private constructor(private d: GPUDevice, layouts: GPUBindGroupLayout[], private format: GPUTextureFormat, private depth: GPUTextureFormat, private head: Head, all: ArrayBuffer, at: number) {
    const V = GPUShaderStage.VERTEX, X = GPUShaderStage.FRAGMENT, U = GPUBufferUsage, many = head.runs.reduce((n, r) => n + r[1], 0) * 4, room = (size: number, usage: number) => d.createBuffer({size, usage: usage | U.COPY_DST});
    this.uni = room(SIZE * 4, U.UNIFORM); this.corners = room(head.corners * ROW, U.VERTEX); this.index = room(many, U.INDEX);
    d.queue.writeBuffer(this.corners, 0, all, at, head.corners * ROW); d.queue.writeBuffer(this.index, 0, all, at + head.corners * ROW, many);
    for (let i = 0; i < LINE; i++) this.data[32 + i] = head.line[Math.round(i * head.line.length / LINE)];
    const own = d.createBindGroupLayout({entries: [{binding: 0, visibility: V | X, buffer: {}}]}); this.group = d.createBindGroup({layout: own, entries: [{binding: 0, resource: {buffer: this.uni}}]});
    this.none = d.createTexture({format, size: [1, 1], usage: GPUTextureUsage.TEXTURE_BINDING}).createView(); this.mirror = this.none;
    const module = d.createShaderModule({code: sceneCode + seaCode.split('@group(1)')[0] /* the shape of the uniform only */ + iceCode}), layout = d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], own]});
    // Twice the same: here, and on the next coarser net. Place; white and fresh behind it; which way it faces, and how open it lies.
    const attributes = [0, 12].flatMap((o, i) => [{shaderLocation: i * 3, offset: o, format: 'snorm16x4'}, {shaderLocation: i * 3 + 1, offset: o + 4, format: 'unorm8x4'}, {shaderLocation: i * 3 + 2, offset: o + 8, format: 'snorm8x4'}]) as GPUVertexAttribute[];
    const make = (vs: string, fs: string, count: number) => d.createRenderPipelineAsync({layout, vertex: {module, entryPoint: vs, buffers: [{arrayStride: ROW, attributes}]}, fragment: {module, entryPoint: fs, targets: [{format: this.format}]}, primitive: {topology: 'triangle-list', cullMode: vs === 'vsIce' ? 'back' : 'front'}, depthStencil: {format: this.depth, depthWriteEnabled: true, depthCompare: 'greater-equal'}, multisample: {count}});
    const spray = d.createRenderPipelineAsync({layout, vertex: {module, entryPoint: 'vsSpray'}, fragment: {module, entryPoint: 'fsSpray', targets: [{format, blend: {color: {srcFactor: 'one', dstFactor: 'one-minus-src-alpha'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}}}]}, primitive: {topology: 'triangle-list'}, depthStencil: {format: depth, depthWriteEnabled: false, depthCompare: 'greater-equal'}, multisample: {count: 4}});
    this.ready = Promise.all([make('vsIce', 'fsIce', 4), make('vsFlip', 'fsFlip', 1), spray]).then(p => { this.pipes = p; });
  }

  // Before the sea's own `prepare`, which asks for `mirror`. `night`: seconds after 23:40, or
  // null when it is not that night. `inView` says whether a box of the ship's space is seen.
  prepare(night: number | null, eye: number[], focal: number, size: [number, number], pose: {level: number; trim: number; list: number}, sea: (x: number, y: number) => number, inView: (lo: number[], hi: number[]) => boolean) {
    const was = this.on, t = night ?? 0; this.on = inSight(night); let b = null as ReturnType<typeof bergAt> | null;
    if (this.on) { b = bergAt(t); const z = sea(b.x, b.y); this.on = inView([b.x - 36, b.y - 36, z - 26], [b.x + 36, b.y + 36, z + 26]); }
    if (!this.on || !b) { this.mirror = this.none; if (was) { this.data[3] = 0; this.d.queue.writeBuffer(this.uni, 0, this.data, 0, 32); } return; }
    const z = sea(b.x, b.y), at = (p: number[]) => placed(b!, p, z), o = at([0, 0, 0]), f = this.data, sizes = this.head.sizes;
    // It stands upright on a sea that leans in the ship's own frame.
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((e, i) => { const q = at(e).map((v, k) => v - o[k]); f.set([q[0] - pose.trim * q[2], q[1] - pose.list * q[2], q[2] + pose.trim * q[0] + pose.list * q[1]], 4 + i * 4); });
    const far = Math.max(4, Math.hypot(eye[0] - b.x, eye[1] - b.y, eye[2] - z - 8) - 24), lod = Math.max(0, Math.min(sizes.length - 1.001, Math.log2(FINE * far / (sizes[0] * focal))));
    this.step = Math.floor(lod); f.set(o, 0); f[3] = 1; const k = Math.max(0, Math.min(1, (lod - this.step - .5) / .45)); f.set([this.head.unit * 32767, k * k * (3 - 2 * k), 0, 0], 16); f.set([t, focal, this.head.middle[0], this.head.middle[1]], 20); f.set([...size, 0, 0], 24);
    this.d.queue.writeBuffer(this.uni, 0, f);
    const w = Math.max(1, size[0] >> 1), h = Math.max(1, size[1] >> 1);
    if (this.flip?.tex.width !== w || this.flip.tex.height !== h) {
      this.flip?.tex.destroy(); this.flip?.depth.destroy(); const make = (format: GPUTextureFormat, usage: number) => this.d.createTexture({format, size: [w, h], usage: usage | GPUTextureUsage.RENDER_ATTACHMENT});
      const tex = make(this.format, GPUTextureUsage.TEXTURE_BINDING); this.flip = {tex, depth: make(this.depth, 0)}; this.flipView = tex.createView();
    }
    this.mirror = this.flipView;
  }
  private flipView!: GPUTextureView;
  private set(p: GPURenderPassEncoder, which: number, bind0: GPUBindGroup, bind1: GPUBindGroup, step: number) {
    const [from, count] = this.head.runs[step]; p.setPipeline(this.pipes[which]); p.setBindGroup(0, bind0); p.setBindGroup(1, bind1); p.setBindGroup(2, this.group); p.setVertexBuffer(0, this.corners); p.setIndexBuffer(this.index, 'uint32'); p.drawIndexed(count, 1, from);
  }
  // Upside down, for the sea.
  reflect(enc: GPUCommandEncoder, bind0: GPUBindGroup, bind1: GPUBindGroup) {
    if (!this.on || !this.flip) return;
    const p = enc.beginRenderPass({colorAttachments: [{view: this.mirror, loadOp: 'clear', storeOp: 'store'}], depthStencilAttachment: {view: this.flip.depth.createView(), depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'discard'}});
    this.set(p, 1, bind0, bind1, Math.min(this.head.sizes.length - 1, this.step + 1)); p.end();
  }
  draw(p: GPURenderPassEncoder, bind0: GPUBindGroup, bind1: GPUBindGroup) { if (this.on) this.set(p, 0, bind0, bind1, this.step); }
  // What the blow throws up, after the sea is drawn. Nothing before it or ten seconds after.
  spray(p: GPURenderPassEncoder, bind0: GPUBindGroup, bind1: GPUBindGroup) {
    const t = this.data[20]; if (!this.on || t < -.2 || t > 10) return;
    p.setPipeline(this.pipes[2]); p.setBindGroup(0, bind0); p.setBindGroup(1, bind1); p.setBindGroup(2, this.group);
    // Those born in the last 2.6 seconds; `born` of the shader, turned about. None flies longer.
    const at = (born: number) => Math.max(0, Math.min(1, Math.sqrt(.25 + 2 * Math.max(0, born + .15) / 7.5) - .5)), a = at(t - 2.6), b = at(t);
    for (const [from, count, each] of [[0, 900, 1], [900, (SPRAY - 900) / 100, 100]]) { const i = Math.max(0, Math.floor((a - .018) * count) - 1), k = Math.min(count, Math.ceil(b * count) + 1); if (k > i) p.draw(6, (k - i) * each, 0, from + i * each); }
  }
}
