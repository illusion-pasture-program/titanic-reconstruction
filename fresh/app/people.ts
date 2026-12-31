// The people on her open decks, for renderer.ts. Off unless asked for: ?people, or ?people=<how many>.
// Who they are and how they stand comes from PromenadeLab (to_ship.py there writes public/fresh-people/);
// where they are and where they go from crowd.ts; how it is drawn from people-pose.wgsl and people.wgsl.
import poseCode from './people-pose.wgsl?raw';
import armCode from './people-arms.wgsl?raw';
import drawCode from './people.wgsl?raw';
import lightCode from './people-light.wgsl?raw';
import {Crowd, ROW, type Cast, type MapFile} from './crowd';

type V3 = [number, number, number];
interface Seen { view: Float32Array; proj: Float32Array; eye: number[]; focal: number; near?: number }
const JOINTS = 77, BLOCK = 128, FAR = 260, EYE_ROOM = 3_500_000, SUN_ROOM = 700_000, JOBS = 40_000, SPLAT = 32, SHADE = 3; // splats kept for the eye and for the sun; the level that throws shade
const HDR: GPUTextureFormat = 'rgba16float', DEPTH: GPUTextureFormat = 'depth32float';

export class People {
  // Protected and not private, for the crew of the boiler room is drawn the same way: crew.ts.
  on = false; crowd!: Crowd; seen = 0; splats = 0; ms = 0; count: number; protected night = false; protected last = NaN; protected dyes = true;
  protected pose!: GPUComputePipeline; protected lay!: GPUComputePipeline; protected close!: GPUComputePipeline; protected front!: GPURenderPipeline; protected mix!: GPURenderPipeline; protected shade!: GPURenderPipeline; protected light!: GPURenderPipeline;
  protected rows!: GPUBuffer; protected common!: GPUBuffer; protected eyes!: GPUBuffer[]; protected jobs!: GPUBuffer; protected args!: GPUBuffer[]; protected plan!: GPUBuffer; protected sky!: GPUBuffer;
  protected bindPose!: GPUBindGroup; protected bindLay!: GPUBindGroup[]; protected bindSplat!: GPUBindGroup[]; protected splatLayout!: GPUBindGroupLayout[]; protected planLayout!: GPUBindGroupLayout; protected laid!: GPUBuffer[]; protected more: GPUBindGroupEntry[] = [];
  protected t: {w: number; h: number; depth: GPUTexture; colour: GPUTexture; way: GPUTexture; mix: GPUBindGroup; light: GPUBindGroup} | null = null; protected shadow: GPUTexture | null = null;
  protected list = new Uint32Array(JOBS * 4); protected cast!: Cast; protected gait!: Float32Array; protected map!: {file: MapFile; bin: ArrayBuffer};
  protected d: GPUDevice;
  constructor(d: GPUDevice, count: number) { this.d = d; this.count = count; }

  static async load(d: GPUDevice, layouts: GPUBindGroupLayout[], scene: string, pack: string, count: number): Promise<People> {
    const p = new People(d, count), dir = '/fresh-people/', stamp = '?' + Date.now(), get = async (n: string) => { const r = await fetch(dir + n + stamp); if (!r.ok) throw Error(`People: ${n} is missing (PromenadeLab: py -3.12 -B to_ship.py; here: node fresh/people-map.mjs ${pack})`); return r; }, bin = (n: string) => get(n).then(r => r.arrayBuffer());
    const glow = bin(pack + '.glow.bin').catch(() => { throw Error(`People: ${pack}.glow.bin is missing (node fresh/people-light.mjs ${pack})`); });
    const arms = bin('arms.bin'), [cast, file, map, gait, work, cloth, patches] = await Promise.all([get('people.json').then(r => r.json()) as Promise<Cast>, get(pack + '.map.json').then(r => r.json()) as Promise<MapFile>, bin(pack + '.map.bin'), bin('gait.bin'), bin('work.bin'), bin('cloth.bin'), bin('patches.bin')]);
    p.cast = cast; p.gait = new Float32Array(gait); p.map = {file, bin: map}; p.make(layouts, scene, work, cloth, patches, new Uint32Array(await glow), await arms); return p;
  }

  // A new crowd, the same every time for the same hour: a film begins with it.
  begin(night: boolean, time: number) {
    this.night = night; this.crowd = new Crowd(this.cast, this.map.file, this.map.bin, this.gait, {count: this.count, night}); this.last = time;
    for (let i = 0; i < 160; i++) this.crowd.step(1 / 20); // the first ways are laid, and whoever would run into another has seen it
  }
  // On to this moment of the ship's clock. A jump of it is not walked through.
  step(time: number, night: boolean) {
    if (!this.crowd || night !== this.night) this.begin(night, time); let dt = time - this.last; this.last = time; if (!(dt > 0) || dt > 1.5) return;
    while (dt > 1e-6) { const s = Math.min(dt, 1 / 24); this.crowd.step(s); dt -= s; }
  }

  protected buffer(size: number, usage: number, data?: ArrayBuffer | ArrayBufferView) { const b = this.d.createBuffer({size: Math.ceil(size / 16) * 16, usage: usage | GPUBufferUsage.COPY_DST}); if (data) this.d.queue.writeBuffer(b, 0, data as any); return b; }
  protected use(layout: GPUBindGroupLayout, list: (GPUBuffer | GPUTextureView | GPUSampler)[]) { return this.d.createBindGroup({layout, entries: list.map((q, binding) => ({binding, resource: q instanceof GPUBuffer ? {buffer: q} : q}))}); }

  private make(layouts: GPUBindGroupLayout[], scene: string, work: ArrayBuffer, cloth: ArrayBuffer, patches: ArrayBuffer, glow: Uint32Array, arms: ArrayBuffer) {
    const d = this.d, B = GPUBufferUsage, C = GPUShaderStage.COMPUTE, buffer = this.buffer.bind(this), use = this.use.bind(this);
    const most = this.count, n = this.cast.people.length, styles = 4, samples = 128, rows = 7;
    // The tables of the stride, and after them the mean of every row.
    const gait = new Float32Array(this.gait.length + styles * rows * 4); gait.set(this.gait); for (let s = 0; s < styles; s++) for (let r = 0; r < rows; r++) for (let c = 0; c < 4; c++) { let sum = 0; for (let i = 0; i < samples; i++) sum += this.gait[(styles + (s * samples + i) * rows + r) * 4 + c]; gait[this.gait.length + (s * rows + r) * 4 + c] = sum / samples; }
    this.common = buffer(16 + 16 + 24 * 16, B.UNIFORM); const bodies = new Float32Array(24 * 4); this.cast.people.forEach((p, i) => bodies.set([p.height, +p.woman, p.hands ?? 0, 0], i * 4)); d.queue.writeBuffer(this.common, 32, bodies); d.queue.writeBuffer(this.common, 16, new Uint32Array([0, this.gait.length / 4, n, this.cast.hands]));
    this.rows = buffer(most * ROW * 4, B.STORAGE); const poses = buffer(most * JOINTS * 64, B.STORAGE | B.COPY_SRC); this.poses = poses;
    const read: GPUBufferBindingLayout = {type: 'read-only-storage'}, store: GPUBufferBindingLayout = {type: 'storage'}, entry = (binding: number, visibility: number, buffer: GPUBufferBindingLayout) => ({binding, visibility, buffer});
    const layPose = d.createBindGroupLayout({entries: [entry(0, C, {}), entry(1, C, read), entry(2, C, read), entry(3, C, read), entry(4, C, store)]}), poseModule = d.createShaderModule({code: poseCode});
    this.pose = d.createComputePipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layPose]}), compute: {module: poseModule, entryPoint: 'main'}});
    this.bindPose = use(layPose, [this.common, this.rows, buffer(gait.byteLength, B.STORAGE, gait), buffer(work.byteLength, B.STORAGE, work), poses]);
    // Clothes over a solid body: 896 places for each arm, each leg, the trunk and a skirt.
    this.sleeves = [buffer(arms.byteLength, B.STORAGE, arms), buffer(most * 6 * 896 * 16, B.STORAGE)]; const layArms = d.createBindGroupLayout({entries: [entry(0, C, {}), entry(1, C, read), entry(2, C, read), entry(3, C, read), entry(4, C, store)]});
    const armModule = d.createShaderModule({code: armCode}), armLayout = d.createPipelineLayout({bindGroupLayouts: [layArms]}); this.arms = [1, 0].map(TRUNKS => d.createComputePipeline({layout: armLayout, compute: {module: armModule, entryPoint: 'main', constants: {TRUNKS}}})); this.bindArms = use(layArms, [this.common, this.rows, poses, ...this.sleeves]);

    // Recorded cloth: moment, place down, place round.
    const [T, H, W] = this.cast.cloth, half = T * H * W * 8, volume = (at: number) => { const t = d.createTexture({size: [W, H, T], dimension: '3d', format: HDR, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST}); d.queue.writeTexture({texture: t}, cloth, {offset: at, bytesPerRow: W * 8, rowsPerImage: H}, [W, H, T]); return t.createView(); };
    this.paint(layouts, poses, buffer(patches.byteLength, B.STORAGE, patches), volume(0), volume(half), buffer(32, B.STORAGE), scene + lightCode, 'fsPeople');
    // What of the sky is seen from every square metre of both decks, and how high the boat deck lies along her length.
    const m = this.map.file, N = m.lx * m.ly, sky = new Uint32Array(m.lx + N * 4 + glow.length), f = new Float32Array(sky.buffer), boat = m.decks[0], z = new Float32Array(this.map.bin, boat.z, m.nx * m.ny), per = Math.round(m.light / m.cell); let had = 28;
    for (let i = 0; i < m.lx; i++) { let sum = 0, all = 0; for (let j = 0; j < m.ny; j++) for (let k = 0; k < per; k++) { const v = z[j * m.nx + i * per + k]; if (v === v) { sum += v; all++; } } if (all) had = sum / all; f[i] = had; }
    [m.decks[1], boat].forEach((q, k) => { const s = new Uint8Array(this.map.bin, q.light, N * 6); for (let i = 0; i < N; i++) { const o = i * 6; sky[m.lx + (k * N + i) * 2] = (s[o] | s[o + 1] << 8 | s[o + 2] << 16 | s[o + 3] << 24) >>> 0; sky[m.lx + (k * N + i) * 2 + 1] = s[o + 4] | s[o + 5] << 8; } });
    sky.set(glow, m.lx + N * 4); this.sky = buffer(sky.byteLength, B.STORAGE, sky); this.plan = buffer(48, B.UNIFORM); d.queue.writeBuffer(this.plan, 16, new Float32Array([m.x0, m.y0, 1 / m.light, 0])); d.queue.writeBuffer(this.plan, 32, new Uint32Array([m.lx, m.ly, m.lx, m.lx + N * 2]));
  }

  // All that follows on the poses: the patches carried along, their two pictures, and the light in them.
  protected paint(layouts: GPUBindGroupLayout[], poses: GPUBuffer, geometry: GPUBuffer, a: GPUTextureView, b: GPUTextureView, coal: GPUBuffer, lights: string, entryPoint: string, more: GPUBindGroupLayoutEntry[] = []) {
    const d = this.d, B = GPUBufferUsage, C = GPUShaderStage.COMPUTE, V = GPUShaderStage.VERTEX, S = GPUShaderStage.FRAGMENT, buffer = this.buffer.bind(this), use = this.use.bind(this);
    const read: GPUBufferBindingLayout = {type: 'read-only-storage'}, store: GPUBufferBindingLayout = {type: 'storage'}, entry = (binding: number, visibility: number, buffer: GPUBufferBindingLayout) => ({binding, visibility, buffer});
    const smp = d.createSampler({magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'clamp-to-edge', addressModeW: 'repeat'}), tex: GPUTextureBindingLayout = {viewDimension: '3d'};
    const layLay = d.createBindGroupLayout({entries: [entry(0, C, {}), entry(1, C, read), entry(2, C, read), entry(3, C, read), entry(4, C, store), entry(5, C, store), {binding: 6, visibility: C, texture: tex}, {binding: 7, visibility: C, texture: tex}, {binding: 8, visibility: C, sampler: {}}, entry(9, C, read), entry(10, C, read), entry(11, C, read)]}), module = d.createShaderModule({code: drawCode});
    const layout = d.createPipelineLayout({bindGroupLayouts: [layLay]}); this.lay = d.createComputePipeline({layout, compute: {module, entryPoint: 'lay'}}); this.close = d.createComputePipeline({layout, compute: {module, entryPoint: 'close'}});
    this.jobs = buffer(this.list.byteLength, B.STORAGE); this.eyes = [0, 1].map(() => buffer(144, B.UNIFORM)); this.args = [0, 1].map(() => buffer(16, B.STORAGE | B.INDIRECT | B.COPY_SRC)); this.laid = [EYE_ROOM, SUN_ROOM].map(n => buffer(n * SPLAT, B.STORAGE));
    const sleeves = this.sleeves ?? [0, 1].map(() => buffer(32, B.STORAGE)); // men at work have theirs recorded
    this.bindLay = [0, 1].map(i => use(layLay, [this.eyes[i], this.jobs, geometry, poses, this.laid[i], this.args[i], a, b, smp, coal, ...sleeves]));

    const none = d.createBindGroupLayout({entries: []}), splat = [entry(0, V, {}), entry(1, V, read)]; this.splatLayout = [d.createBindGroupLayout({entries: splat}), d.createBindGroupLayout({entries: [...splat, {binding: 2, visibility: S, texture: {sampleType: 'depth'}}]})];
    const L = this.splatLayout.map(l => d.createPipelineLayout({bindGroupLayouts: [none, l]})), add: GPUBlendState = {color: {srcFactor: 'one', dstFactor: 'one'}, alpha: {srcFactor: 'one', dstFactor: 'one'}}; this.none = d.createBindGroup({layout: none, entries: []});
    this.bindSplat = [0, 1].map(i => use(this.splatLayout[0], [this.eyes[i], this.laid[i]]));
    this.front = d.createRenderPipeline({layout: L[0], vertex: {module, entryPoint: 'frontAt'}, fragment: {module, entryPoint: 'front', targets: []}, primitive: {topology: 'triangle-list'}, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater'}});
    this.shade = d.createRenderPipeline({layout: L[0], vertex: {module, entryPoint: 'sunAt'}, fragment: {module, entryPoint: 'front', targets: []}, primitive: {topology: 'triangle-list'}, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'less'}});
    this.mix = d.createRenderPipeline({layout: L[1], vertex: {module, entryPoint: 'mixAt'}, fragment: {module, entryPoint: 'mixed', targets: [{format: HDR, blend: add}, {format: HDR, blend: add}]}, primitive: {topology: 'triangle-list'}, depthStencil: {format: DEPTH, depthWriteEnabled: false, depthCompare: 'greater-equal'}});

    this.planLayout = d.createBindGroupLayout({entries: [{binding: 0, visibility: S, texture: {sampleType: 'depth'}}, {binding: 1, visibility: S, texture: {sampleType: 'unfilterable-float'}}, {binding: 2, visibility: S, texture: {sampleType: 'unfilterable-float'}}, entry(3, S, {}), entry(4, S, read), ...more]});
    const lit = this.lit = d.createShaderModule({code: lights}); this.light = d.createRenderPipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], this.planLayout]}), vertex: {module: lit, entryPoint: 'vsPeople'}, fragment: {module: lit, entryPoint, targets: [{format: HDR}]}, primitive: {topology: 'triangle-list'}, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater'}, multisample: {count: 4}});
  }
  protected sleeves?: GPUBuffer[]; protected arms?: GPUComputePipeline[] /* trunks and skirts, which come first; arms and legs */; protected bindArms!: GPUBindGroup; protected none!: GPUBindGroup; protected poses!: GPUBuffer; protected lit!: GPUShaderModule;

  protected sized(w: number, h: number) {
    if (this.t?.w === w && this.t.h === h) return this.t; if (this.t) { this.t.depth.destroy(); this.t.colour.destroy(); this.t.way.destroy(); }
    const d = this.d, make = (format: GPUTextureFormat) => d.createTexture({size: [w, h], format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING}), depth = make(DEPTH), colour = make(HDR), way = make(HDR);
    return this.t = {w, h, depth, colour, way,
      mix: d.createBindGroup({layout: this.splatLayout[1], entries: [{binding: 0, resource: {buffer: this.eyes[0]}}, {binding: 1, resource: {buffer: this.laid[0]}}, {binding: 2, resource: depth.createView()}]}),
      light: d.createBindGroup({layout: this.planLayout, entries: [{binding: 0, resource: depth.createView()}, {binding: 1, resource: colour.createView()}, {binding: 2, resource: way.createView()}, {binding: 3, resource: {buffer: this.plan}}, {binding: 4, resource: {buffer: this.sky}}, ...this.more]})};
  }

  // The near map of the sun's shade with everybody in it: a copy, the ship's own is left as it is.
  shades(near: GPUTexture) { this.shadow ??= this.d.createTexture({size: [near.width, near.height], format: DEPTH, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST}); return this.shadow; }

  // Everything before the ship's own picture. False: nobody is in sight.
  prepare(enc: GPUCommandEncoder, cam: Seen, W: number, H: number, up: number[], sun: {m: Float32Array; at: V3; map: GPUTexture; wide: number; deep: number} | null): boolean {
    const began = performance.now(), d = this.d, {data, count} = this.crowd, list = this.list, V = cam.view, P = cam.proj, f = P[5] * H / 2, who = this.cast.people; let jobs = 0; this.seen = 0; this.splats = 0;
    const put = (id: number, model: number, [first, n]: number[]) => { for (let k = 0; k < n && jobs < JOBS; k += BLOCK) { const o = jobs++ * 4; list[o] = id | model << 16; list[o + 1] = first + k; list[o + 2] = first + n; list[o + 3] = 0; } this.splats += n; };
    const near: {id: number; z: number}[] = [], ax = 1 / P[0], ay = 1 / P[5];
    for (let id = 0; id < count; id++) {
      const o = id * ROW, x = data[o], y = data[o + 1], z = data[o + 2] + .95, u = V[0] * x + V[4] * y + V[8] * z + V[12], v = V[1] * x + V[5] * y + V[9] * z + V[13], w = -(V[2] * x + V[6] * y + V[10] * z + V[14]);
      if (w < -1.2 || w > FAR || Math.abs(u + P[8] * ax * w) > (w + 1.3) * ax + 1.3 || Math.abs(v + P[9] * ay * w) > (w + 1.3) * ay + 1.3) continue; near.push({id, z: w});
    }
    near.sort((a, b) => a.z - b.z);
    // The finest patches within 3 m, then by how large one is in the picture. If that is more than there is room for, all of them coarser.
    const level = (z: number, by: number) => Math.max(z > 3 * f / 935 ? 1 : 0, Math.min(4, Math.max(0, Math.floor(Math.log2(Math.max(z, .1) * by / (f * .005))))));
    let by = 1; for (let turn = 0; turn < 5; turn++) { let all = 0; for (const {id, z} of near) { const w = who[data[id * ROW + 16]], l = level(z, by); all += w.levels[l][1] + (data[id * ROW + 18] > .5 ? w.belt[l][1] : 0); } if (all < EYE_ROOM * .97) break; by *= 1.6; }
    for (const {id, z} of near) { const m = data[id * ROW + 16], l = level(z, by); put(id, m, who[m].levels[l]); if (data[id * ROW + 18] > .5) put(id, m, who[m].belt[l]); this.seen++; }
    const eyeJobs = jobs; if (sun) for (let id = 0; id < count; id++) { const o = id * ROW; if (Math.hypot(data[o] - sun.at[0], data[o + 1] - sun.at[1], data[o + 2] - sun.at[2]) > sun.wide + 6) continue; const m = data[o + 16]; put(id, m, who[m].levels[SHADE]); if (data[o + 18] > .5) put(id, m, who[m].belt[SHADE]); }
    if (!jobs) { if (sun) enc.copyTextureToTexture({texture: sun.map}, {texture: this.shades(sun.map)}, [sun.map.width, sun.map.height]); this.ms = performance.now() - began; return false; }
    const Q = d.queue, eye = (i: number, view: Float32Array, lens: number[], size: number[], room: number[], push: number[]) => { const u = new Float32Array(36); u.set(view, 0); u.set(lens, 16); u.set(size, 20); new Uint32Array(u.buffer).set(room, 24); u.set(push, 28); Q.writeBuffer(this.eyes[i], 0, u); Q.writeBuffer(this.args[i], 0, new Uint32Array([0, 1, 0, 0])); };
    Q.writeBuffer(this.rows, 0, data as any); Q.writeBuffer(this.jobs, 0, list as any, 0, jobs * 4); Q.writeBuffer(this.common, 0, new Float32Array([up[0], up[1], 0, 0])); Q.writeBuffer(this.common, 16, new Uint32Array([count])); Q.writeBuffer(this.plan, 0, new Float32Array([W, H, cam.near ?? .05, 0]));
    eye(0, V, [P[0], P[5], P[8], P[9]], [W, H, P[5] * H / 2, 0], [EYE_ROOM, +this.dyes, 0, eyeJobs], [0, 0, 0, 0]); if (sun) { const S = sun.map.width; eye(1, sun.m, [1, 1, 0, 0], [S, S, 1, 1], [SUN_ROOM, 0, eyeJobs, jobs - eyeJobs], [-1, 0, .03 / sun.deep, S / 2 / sun.wide]); }
    const c = enc.beginComputePass(); c.setPipeline(this.pose); c.setBindGroup(0, this.bindPose); c.dispatchWorkgroups(Math.ceil(count / 16)); if (this.arms) { c.setBindGroup(0, this.bindArms); this.arms.forEach((q, i) => { c.setPipeline(q); c.dispatchWorkgroups(count, i ? 4 : 2); }); }
    const run = (i: number, n: number) => { if (!n) return; c.setBindGroup(0, this.bindLay[i]); c.setPipeline(this.lay); if (n <= 16384) c.dispatchWorkgroups(n); else c.dispatchWorkgroups(16384, Math.ceil(n / 16384)); c.setPipeline(this.close); c.dispatchWorkgroups(1); };
    run(0, eyeJobs); if (sun) run(1, jobs - eyeJobs); c.end();
    if (sun) {
      const map = this.shades(sun.map); enc.copyTextureToTexture({texture: sun.map}, {texture: map}, [sun.map.width, sun.map.height]);
      const p = enc.beginRenderPass({colorAttachments: [], depthStencilAttachment: {view: map.createView(), depthLoadOp: 'load', depthStoreOp: 'store'}}); if (jobs > eyeJobs) { p.setPipeline(this.shade); p.setBindGroup(0, this.none); p.setBindGroup(1, this.bindSplat[1]); p.drawIndirect(this.args[1], 0); } p.end();
    }
    if (eyeJobs) {
      const t = this.sized(W, H), depth = t.depth.createView(); let p = enc.beginRenderPass({colorAttachments: [], depthStencilAttachment: {view: depth, depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store'}}); p.setPipeline(this.front); p.setBindGroup(0, this.none); p.setBindGroup(1, this.bindSplat[0]); p.drawIndirect(this.args[0], 0); p.end();
      p = enc.beginRenderPass({colorAttachments: [t.colour, t.way].map(q => ({view: q.createView(), loadOp: 'clear' as const, storeOp: 'store' as const, clearValue: [0, 0, 0, 0]})), depthStencilAttachment: {view: depth, depthReadOnly: true}}); p.setPipeline(this.mix); p.setBindGroup(0, this.none); p.setBindGroup(1, t.mix); p.drawIndirect(this.args[0], 0); p.end();
    }
    this.ms = performance.now() - began; return eyeJobs > 0;
  }
  // Into the ship's picture, after all that is solid.
  draw(p: GPURenderPassEncoder, a: GPUBindGroup, b: GPUBindGroup) { p.setPipeline(this.light); p.setBindGroup(0, a); p.setBindGroup(1, b); p.setBindGroup(2, this.t!.light); p.draw(3); }

  // For checks: how everybody holds himself now, 40 joints of 16 numbers each, as people-pose.wgsl has it.
  async held(): Promise<Float32Array> {
    const d = this.d, n = this.crowd.count * JOINTS * 64, to = d.createBuffer({size: n, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ}), enc = d.createCommandEncoder(), c = enc.beginComputePass(); d.queue.writeBuffer(this.rows, 0, this.crowd.data as any); d.queue.writeBuffer(this.common, 16, new Uint32Array([this.crowd.count])); d.queue.writeBuffer(this.common, 0, new Float32Array(4));
    c.setPipeline(this.pose); c.setBindGroup(0, this.bindPose); c.dispatchWorkgroups(Math.ceil(this.crowd.count / 16)); c.end(); enc.copyBufferToBuffer(this.poses, 0, to, 0, n); d.queue.submit([enc.finish()]); await to.mapAsync(GPUMapMode.READ); const out = new Float32Array(to.getMappedRange()).slice(); to.destroy(); return out;
  }
}
