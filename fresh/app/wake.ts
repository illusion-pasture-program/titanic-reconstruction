// The sea as she steams through it: her waves, her foam, the wash of her screws and
// a little spray at the stem. way.ts says how fast she goes; with no way on, nothing
// here is made or drawn and the sea is that of scene.wgsl, to the pixel.
//
// Per picture: the ripples of the open sea on three small tiles (a compute pass), the
// sky and far sea (`fsSkyWay` in place of `fsSky`), and near her a mesh with real
// height, drawn after all that is solid, which hides most of it. Her waves and where
// foam lies come from wake-map.bin, worked out from her lines by fresh/bake-wake.py.
import sceneCode from './scene.wgsl?raw';
import wakeCode from './wake.wgsl?raw';
import iceCode from './berg-sea.wgsl?raw';
import makeCode from './wake-make.wgsl?raw';
import mapFile from './wake-map.bin?url';
import {way, type Way, FULL_KNOTS} from './way';
import {alongSide, type Sides} from './wash';
import {SWELL} from './motion';
import {ages, between, ripples, shifts, squares, EACH, FIELD, STEPS} from './wake-lines';

interface Head { knots: number[]; lace: number; sheets: {x: number; y: number; d: number; w: number; h: number}[]; perMetre: number }
// What it needs of the renderer.
export interface Gear { frame: GPUBuffer; outline: number[]; hull: GPUBuffer; swing: GPUBuffer; stars: GPUBuffer; compare: GPUSampler; soft: GPUSampler; shadow: GPUTexture; near: GPUTexture; sides: GPUTexture; sideDepth: GPUTexture }
const TILE = 256, SPRAY = 9000, MOST = 760;

export class Wake {
  live: Way | null = null; count = 0; reach = 0;
  sides!: Sides; speeds: number[] = []; // her waves along the plating, for wash.ts
  private uni: GPUBuffer; private at: GPUBuffer; private cells: GPUBuffer; private index: GPUBuffer; private jobs: GPUBuffer; private spots = new Float32Array(MOST * 3);
  private pipes = {} as Record<'sky' | 'near' | 'drop', GPURenderPipeline>; private ready: Promise<unknown>; private binds: GPUBindGroup[] = []; private one!: GPUBindGroupLayout; private shade: GPUTextureView | null = null; private ice: GPUTextureView | null = null; private noIce!: {mirror: GPUTextureView; uni: GPUBuffer};
  private step!: GPUComputePipeline; private steps: GPUBindGroup[] = []; private levels = Math.log2(TILE) + 1;

  static async load(d: GPUDevice, gear: Gear, format: GPUTextureFormat, depth: GPUTextureFormat): Promise<Wake> {
    const r = await fetch(mapFile); if (!r.ok) throw Error('wake-map.bin is missing: python fresh/bake-wake.py');
    const all = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(all).getUint32(0, true);
    const w = new Wake(d, gear, format, depth, JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, n))), new Uint8Array(all, 4 + n + (4 - n % 4) % 4)); await w.ready; return w;
  }

  private constructor(private d: GPUDevice, private gear: Gear, format: GPUTextureFormat, depth: GPUTextureFormat, private head: Head, data: Uint8Array) {
    const V = GPUShaderStage.VERTEX, X = GPUShaderStage.FRAGMENT, C = GPUShaderStage.COMPUTE, U = GPUBufferUsage, T = GPUTextureUsage, L = head.knots.length;
    const room = (size: number, usage: number) => d.createBuffer({size, usage: usage | U.COPY_DST});
    this.uni = room(32 * 4 + STEPS * 16 + SWELL.length * 16, U.UNIFORM); this.at = room(MOST * 12, U.VERTEX); this.cells = room(16, U.UNIFORM); this.jobs = room(256 * 256, U.UNIFORM);
    // A square of 32 by 32 cells; its corners are counted row by row.
    const N = FIELD.cells, list = new Uint16Array(N * N * 6); let o = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; list.set([k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1], o); o += 6; }
    this.index = room(list.byteLength, U.INDEX); d.queue.writeBuffer(this.index, 0, list);

    // --- the pictures
    const texture = (format: GPUTextureFormat, size: number[], mips: number) => d.createTexture({format, size, mipLevelCount: mips, usage: T.TEXTURE_BINDING | T.STORAGE_BINDING});
    const mips = (s: {w: number; h: number}) => Math.floor(Math.log2(Math.min(s.w, s.h))) + 1, waves = head.sheets.map(s => texture('rgba16float', [s.w, s.h, L], mips(s))), whites = head.sheets.map(s => texture('rgba8unorm', [s.w, s.h, L], mips(s)));
    const ripple = texture('rgba16float', [TILE, TILE, 3], this.levels), lace = d.createTexture({format: 'rgba8unorm', size: [head.lace, head.lace], mipLevelCount: Math.log2(head.lace) + 1, usage: T.TEXTURE_BINDING | T.COPY_DST});
    const map = head.sheets.reduce((n, s) => n + s.w * s.h * L * 4, 0), points = room(map, U.STORAGE); d.queue.writeBuffer(points, 0, data as any, 0, map);
    this.lacing(lace, data.subarray(map, map + head.lace ** 2 * 4));
    const each = head.sheets.reduce((n, s) => n + s.w * s.h, 0); this.speeds = head.knots; this.sides = alongSide(new Uint32Array(data.buffer, data.byteOffset, map / 4), head.knots.map((_, k) => k * each), head.sheets[0], head.perMetre, gear.outline);
    const module = d.createShaderModule({code: makeCode}), job = {binding: 0, visibility: C, buffer: {hasDynamicOffset: true, minBindingSize: 32}}, write = (binding: number, format: GPUTextureFormat) => ({binding, visibility: C, storageTexture: {format, viewDimension: '2d-array' as const}});
    const layA = d.createBindGroupLayout({entries: [job, {binding: 1, visibility: C, buffer: {type: 'read-only-storage'}}, write(2, 'rgba16float'), write(3, 'rgba8unorm')]});
    const layB = d.createBindGroupLayout({entries: [write(2, 'rgba16float'), write(3, 'rgba8unorm'), {binding: 4, visibility: C, texture: {viewDimension: '2d-array'}}, {binding: 5, visibility: C, texture: {viewDimension: '2d-array'}}]});
    const layC = d.createBindGroupLayout({entries: [job, write(2, 'rgba16float'), {binding: 6, visibility: C, buffer: {type: 'read-only-storage'}}]});
    const pipe = (layout: GPUBindGroupLayout, entryPoint: string) => d.createComputePipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layout]}), compute: {module, entryPoint}});
    const unpack = pipe(layA, 'unpack_'), half = pipe(layB, 'half_'); this.step = pipe(layC, 'ripples');
    const view = (t: GPUTexture, mip: number, layer: number, n = 1) => t.createView({dimension: '2d-array', baseMipLevel: mip, mipLevelCount: 1, baseArrayLayer: layer, arrayLayerCount: n});
    const enc = d.createCommandEncoder(), p = enc.beginComputePass(); let from = 0, slot = 16; // jobs 0 to 15 are the ripples'
    for (let k = 0; k < L; k++) head.sheets.forEach((s, m) => {
      const b = new ArrayBuffer(32); new Uint32Array(b).set([from, s.w, s.h, 0, k]); new Float32Array(b)[3] = s.d; new Float32Array(b)[5] = 1 / head.perMetre; d.queue.writeBuffer(this.jobs, slot * 256, b); from += s.w * s.h;
      p.setPipeline(unpack); p.setBindGroup(0, d.createBindGroup({layout: layA, entries: [{binding: 0, resource: {buffer: this.jobs, size: 32}}, {binding: 1, resource: {buffer: points}}, {binding: 2, resource: view(waves[m], 0, k)}, {binding: 3, resource: view(whites[m], 0, k)}]}), [slot++ * 256]);
      p.dispatchWorkgroups(Math.ceil(s.w / 8), Math.ceil(s.h / 8)); p.setPipeline(half);
      for (let l = 1; l < mips(s); l++) { p.setBindGroup(0, d.createBindGroup({layout: layB, entries: [{binding: 2, resource: view(waves[m], l, k)}, {binding: 3, resource: view(whites[m], l, k)}, {binding: 4, resource: view(waves[m], l - 1, k)}, {binding: 5, resource: view(whites[m], l - 1, k)}]})); p.dispatchWorkgroups(Math.ceil((s.w >> l) / 8), Math.ceil((s.h >> l) / 8)); }
    });
    p.end(); d.queue.submit([enc.finish()]); void d.queue.onSubmittedWorkDone().then(() => points.destroy());
    const sines = ripples(), many = room(sines.byteLength, U.STORAGE); d.queue.writeBuffer(many, 0, sines as any);
    for (let l = 0; l < this.levels; l++) this.steps.push(d.createBindGroup({layout: layC, entries: [{binding: 0, resource: {buffer: this.jobs, size: 32}}, {binding: 2, resource: view(ripple, l, 0, 3)}, {binding: 6, resource: {buffer: many}}]}));

    // --- the drawing. Groups 0 and 1 are those of scene.wgsl with only what the sea
    // asks for: with all of them and its own a card would have to hold 21 pictures at
    // once, and 16 is all that is promised.
    const ro = 'read-only-storage' as const, VX = V | X;
    const zero = d.createBindGroupLayout({entries: [{binding: 0, visibility: VX, buffer: {}}, {binding: 7, visibility: VX, buffer: {type: ro}}, {binding: 8, visibility: VX, buffer: {type: ro}}, {binding: 11, visibility: X, buffer: {type: ro}}]});
    this.one = d.createBindGroupLayout({entries: [{binding: 0, visibility: X, texture: {sampleType: 'depth'}}, {binding: 1, visibility: X, sampler: {type: 'comparison'}}, {binding: 3, visibility: X, sampler: {}}, {binding: 4, visibility: X, texture: {sampleType: 'depth'}}, {binding: 7, visibility: X, texture: {viewDimension: '2d-array'}}, {binding: 8, visibility: X, texture: {sampleType: 'depth', viewDimension: '2d-array'}}, {binding: 9, visibility: X, texture: {}}, {binding: 10, visibility: X, texture: {}}, {binding: 11, visibility: X, buffer: {}}]});
    this.noIce = {mirror: d.createTexture({format, size: [1, 1], usage: T.TEXTURE_BINDING}).createView(), uni: room(1024, U.UNIFORM)}; // until berg.ts brings its own
    const two = d.createBindGroupLayout({entries: [{binding: 0, visibility: VX, buffer: {}}, ...[1, 2, 3, 4, 5, 6, 7].map(binding => ({binding, visibility: VX, texture: {viewDimension: '2d-array' as const}})), {binding: 8, visibility: VX, texture: {}}, {binding: 9, visibility: VX, sampler: {}}, {binding: 10, visibility: VX, sampler: {}}]});
    const smooth = {magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 4} as const, array = (t: GPUTexture) => t.createView({dimension: '2d-array'});
    this.binds[0] = d.createBindGroup({layout: zero, entries: [{binding: 0, resource: {buffer: gear.frame}}, {binding: 7, resource: {buffer: gear.hull}}, {binding: 8, resource: {buffer: gear.swing}}, {binding: 11, resource: {buffer: gear.stars}}]});
    this.binds[2] = d.createBindGroup({layout: two, entries: [{binding: 0, resource: {buffer: this.uni}}, ...waves.map((t, i) => ({binding: 1 + i, resource: array(t)})), ...whites.map((t, i) => ({binding: 4 + i, resource: array(t)})), {binding: 7, resource: array(ripple)}, {binding: 8, resource: lace.createView()},
      {binding: 9, resource: d.createSampler(smooth)}, {binding: 10, resource: d.createSampler({...smooth, addressModeU: 'repeat', addressModeV: 'repeat'})}]});
    const sea = d.createShaderModule({code: sceneCode + iceCode + wakeCode}), layout = d.createPipelineLayout({bindGroupLayouts: [zero, this.one, two]});
    const make = (vs: string, fs: string, buffers: GPUVertexBufferLayout[], over = false) => d.createRenderPipelineAsync({layout, vertex: {module: sea, entryPoint: vs, buffers}, fragment: {module: sea, entryPoint: fs, targets: [{format, blend: over ? {color: {srcFactor: 'one', dstFactor: 'one-minus-src-alpha'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}} : undefined}]},
      primitive: {topology: 'triangle-list'}, depthStencil: {format: depth, depthWriteEnabled: !over, depthCompare: 'greater-equal'}, multisample: {count: 4}});
    this.ready = Promise.all([make('vsFull', 'fsSkyWay', []), make('vsNear', 'fsNear', [{arrayStride: 12, stepMode: 'instance', attributes: [{shaderLocation: 0, offset: 0, format: 'float32x3'}]}]), make('vsDrop', 'fsDrop', [], true)]).then(([sky, near, drop]) => { this.pipes = {sky, near, drop}; });
  }
  // The pattern of the foam and its smaller copies.
  private lacing(t: GPUTexture, a: Uint8Array) {
    let n = this.head.lace, p = new Uint8Array(a);
    for (let l = 0; n >= 1; l++, n >>= 1) {
      this.d.queue.writeTexture({texture: t, mipLevel: l}, p as any, {bytesPerRow: n * 4}, [n, n]); if (n === 1) break;
      const h = n >> 1, q = new Uint8Array(h * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let c = 0; c < 4; c++) { const i = (y * 2 * n + x * 2) * 4 + c; q[(y * h + x) * 4 + c] = (p[i] + p[i + 4] + p[i + n * 4] + p[i + n * 4 + 4] + 2) >> 2; } p = q;
    }
  }

  // `clock`: the renderer's own; `night`: seconds after 23:40 or null; `ordered`: knots
  // by day. False when she has no way on. `inView` says whether a square is worth drawing.
  prepare(enc: GPUCommandEncoder, clock: number, night: number | null, ordered: number, eye: number[], size: [number, number], focal: number, sea: (x: number, y: number) => number, inView: (lo: number[], hi: number[]) => boolean, smoke: GPUTextureView, ice: {mirror: GPUTextureView; uni: GPUBuffer} = this.noIce, swell?: Float32Array): boolean {
    const now = way(clock, night, ordered); this.live = now.knots > 0 ? now : null; if (!this.live) return false;
    const d = this.d, G = this.gear, m = between(now.knots, this.head.knots), level = sea(eye[0], eye[1]), over = eye[2] > level + .02;
    if (this.shade !== smoke || this.ice !== ice.mirror) {
      this.shade = smoke; this.ice = ice.mirror; this.binds[1] = d.createBindGroup({layout: this.one, entries: [{binding: 0, resource: G.shadow.createView()}, {binding: 1, resource: G.compare}, {binding: 3, resource: G.soft}, {binding: 4, resource: G.near.createView()}, {binding: 7, resource: G.sides.createView({dimension: '2d-array'})}, {binding: 8, resource: G.sideDepth.createView({dimension: '2d-array'})}, {binding: 9, resource: smoke}, {binding: 10, resource: ice.mirror}, {binding: 11, resource: {buffer: ice.uni}}]});
    }
    // As fine as shows, about 5 pixels to a cell, unless that were more than MOST squares.
    const see = (x: number, y: number, s: number) => { const c = [sea(x, y), sea(x + s, y), sea(x, y + s), sea(x + s, y + s)]; return inView([x, y, Math.min(...c) - 3], [x + s, y + s, Math.max(...c) + 5]); };
    let list = [] as ReturnType<typeof squares>; this.reach = Math.max(90, focal / 5);
    if (over) for (let n = 0; n < 60; n++) { list = squares(eye, level, this.reach, see); if (list.length <= MOST) break; this.reach *= .93; }
    this.count = Math.min(list.length, MOST); for (let i = 0; i < this.count; i++) { const s = list[i]; this.spots[i * 3] = s.x; this.spots[i * 3 + 1] = s.y; this.spots[i * 3 + 2] = s.cell; }
    if (this.count) d.queue.writeBuffer(this.at, 0, this.spots, 0, this.count * 3);
    const b = new ArrayBuffer(32 * 4 + STEPS * 16 + SWELL.length * 16), f = new Float32Array(b), u = new Uint32Array(b), on = Math.min(1, now.knots / 4);
    f.set([now.speed, now.knots / FULL_KNOTS, on * on * (3 - 2 * on), this.reach], 0); u.set([m.a, m.b], 4); f.set([m.k, m.worth], 6); f.set(shifts(now.run), 8); f.set([clock % 3600, this.count ? 1 : 0], 14);
    this.head.sheets.forEach((s, i) => f.set([s.x, s.y, s.d, [size[0], size[1], focal][i]], 16 + i * 4)); f.set([FIELD.x, FIELD.y, FIELD.long, FIELD.wide], 28); ages(now, clock, night, ordered, f.subarray(32)); if (swell) f.set(swell, 32 + STEPS * 4); /* the long low waves she answers: motion.ts */ d.queue.writeBuffer(this.uni, 0, b);
    const p = enc.beginComputePass(); p.setPipeline(this.step);
    for (let l = 0; l < this.levels; l++) { const n = TILE >> l, j = new ArrayBuffer(32), g = Math.ceil(n / 8); new Uint32Array(j).set([0, EACH, 0, 0, 0, 0, 0, n]); new Float32Array(j)[6] = clock; d.queue.writeBuffer(this.jobs, l * 256, j); p.setBindGroup(0, this.steps[l], [l * 256]); p.dispatchWorkgroups(g, g, 3); }
    p.end(); return true;
  }

  private set(p: GPURenderPassEncoder, name: keyof Wake['pipes']) { p.setPipeline(this.pipes[name]); this.binds.forEach((b, i) => p.setBindGroup(i, b)); }
  sky(p: GPURenderPassEncoder) { this.set(p, 'sky'); p.draw(3); }
  near(p: GPURenderPassEncoder) { if (!this.count) return; this.set(p, 'near'); p.setVertexBuffer(0, this.at); p.setIndexBuffer(this.index, 'uint16'); p.drawIndexed(FIELD.cells ** 2 * 6, this.count); }
  spray(p: GPURenderPassEncoder) { if (!this.count || !this.live || this.live.knots < 5) return; this.set(p, 'drop'); p.draw(6, SPRAY); }
}
