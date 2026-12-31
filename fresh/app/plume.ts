// Draws the smoke and the steam. What they do is worked out in smoke.ts, where steam comes
// from is listed in steam-places.ts, how they look is in plume.wgsl and plume-draw.wgsl.
// Made when it is first wanted: without it the renderer does nothing it did not do before.
import gasCode from './plume.wgsl?raw';
import workCode from './plume-work.wgsl?raw';
import drawCode from './plume-draw.wgsl?raw';
import wireCode from './plume-wire.wgsl?raw';
import {HISTORY, KNOTS, gone, line, sideOf, sources, type Clock, type Knot, type Source} from './smoke';
import {before} from './in-view';
import {invertMat4, multiplyMat4} from '../../src/engine/math';

type V3 = [number, number, number];
interface Cam { eye: V3; view: Float32Array; proj: Float32Array; near?: number }
interface Pose { level: number; trim: number; list: number }
export interface Lit { p: V3; color: V3; power: number; part?: string }
export const OPEN = /dome|funnel(-\d)?-light$|wall-lamps/; // lamps under the open sky: domes of the stairs, lights at the funnels, walls of the boat deck
// How the renderer draws a wire: the text of its shader, and the pipeline with another last word.
export interface Wires { code: string; make: (module: GPUShaderModule, layout: GPUPipelineLayout, many: boolean, entry: string, blend: GPUBlendState) => GPURenderPipeline }
const TILE = 8, ONE = 4 + KNOTS * 4 + HISTORY / 4, MOST = 8, SHADE = [512, 128], BILLOWS = 96;
const seed = (id: string) => [...id].reduce((h, x) => (h * 31 + x.charCodeAt(0)) % 997, 7) / 997;

export class Plume {
  strength = 1;                         // how thick the smoke is, for the hand of who films
  whistle: [number, number][] = [];     // [second it is blown, for how long], on the page's clock or the night's
  names: string[] = [];                 // what was drawn last
  shade: GPUTextureView; private work: Record<string, GPUComputePipeline> = {}; private pipes: Record<string, GPURenderPipeline> = {};
  private uni: GPUBuffer; private table: GPUBuffer; private tiles: GPUBuffer | null = null; private data = new Float32Array(MOST * ONE * 4); private u = new Float32Array(16 + 5 * 4 + 32);
  private billows: GPUTexture; private smp: GPUSampler; private layWork: GPUBindGroupLayout; private layDraw: GPUBindGroupLayout; private layOver: GPUBindGroupLayout;private t: any = null; private half: any = null; private bindWork!: GPUBindGroup; private bindDraw!: GPUBindGroup; private bindOver!: GPUBindGroup;
  readonly wire: Record<string, GPURenderPipeline> = {}; private layWire: GPUBindGroupLayout; private layIn: GPUBindGroupLayout; private bindIn!: GPUBindGroup; private last = false; private layOn: GPUBindGroupLayout; private bindWire!: GPUBindGroup; private bindOn!: GPUBindGroup;
  private count = 0; private glow = new Map<string, V3>();

  constructor(private d: GPUDevice, layouts: GPUBindGroupLayout[], sceneCode: string, private hdr: GPUTextureFormat, private lamps: Lit[], private sees: (a: V3, b: V3) => boolean, wires: Wires) {
    const X = GPUShaderStage.FRAGMENT, C = GPUShaderStage.COMPUTE, B = GPUBufferUsage, T = GPUTextureUsage;
    this.uni = d.createBuffer({size: this.u.byteLength, usage: B.UNIFORM | B.COPY_DST}); this.table = d.createBuffer({size: this.data.byteLength, usage: B.STORAGE | B.COPY_DST});
    this.billows = d.createTexture({size: [BILLOWS, BILLOWS, BILLOWS], dimension: '3d', format: 'rgba8unorm', usage: T.STORAGE_BINDING | T.TEXTURE_BINDING});
    this.smp = d.createSampler({magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat'});
    this.shade = d.createTexture({size: SHADE, format: 'rgba8unorm', usage: T.STORAGE_BINDING | T.TEXTURE_BINDING}).createView();
    const shared = (v: number): GPUBindGroupLayoutEntry[] => [{binding: 0, visibility: v, buffer: {}}, {binding: 1, visibility: v, buffer: {type: 'read-only-storage'}}, {binding: 2, visibility: v, texture: {viewDimension: '3d'}}, {binding: 3, visibility: v, sampler: {}}];
    this.layWork = d.createBindGroupLayout({entries: [...shared(C), {binding: 4, visibility: C, buffer: {type: 'storage'}}, {binding: 5, visibility: C, storageTexture: {format: 'rgba8unorm'}}]});
    // Two sets: with the scene's 13 pictures no more than three may be added, or a small card refuses.
    const deep: GPUBindGroupLayoutEntry = {binding: 5, visibility: X, texture: {sampleType: 'depth', multisampled: true}};
    this.layDraw = d.createBindGroupLayout({entries: [...shared(X), {binding: 4, visibility: X, buffer: {type: 'read-only-storage'}}, deep]});
    this.layOver = d.createBindGroupLayout({entries: [shared(X)[0], deep, ...[6, 7].map(binding => ({binding, visibility: X, texture: {sampleType: 'unfilterable-float' as const}}))]});
    // The same text stands in both, with its tables in group 2 beside the scene and in group 0 alone.
    const module = d.createShaderModule({code: (gasCode + workCode).replaceAll('@group(2)', '@group(0)')}), layout = d.createPipelineLayout({bindGroupLayouts: [this.layWork]});
    for (const entryPoint of ['inTiles', 'shadeMap']) this.work[entryPoint] = d.createComputePipeline({layout, compute: {module, entryPoint}});
    const seen = d.createShaderModule({code: sceneCode + gasCode + drawCode}), full = (entryPoint: string, targets: GPUColorTargetState[]) => d.createRenderPipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], entryPoint === 'fsOver' ? this.layOver : this.layDraw]}),vertex: {module: seen, entryPoint: 'vsFull'}, fragment: {module: seen, entryPoint, targets}});
    const over: GPUBlendState = {color: {srcFactor: 'one', dstFactor: 'one-minus-src-alpha'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}}, apart: GPUBlendState = {...over, alpha: over.color};
    this.pipes.half = full('fsPlume', [{format: hdr}, {format: 'rgba32float'}]); this.pipes.over = full('fsOver', [{format: hdr, blend: over}]);
    // Wires in smoke, plume-wire.wgsl: `Out` in the scene, where there is none, `In` after it, where there is.
    // The first asks only whether there is smoke; the second takes what the halves have found, as `over` does.
    const smoky: GPUBindGroupLayoutEntry[] = [shared(X)[0], {binding: 4, visibility: X, buffer: {type: 'read-only-storage'}}], found = [6, 7].map(binding => ({binding, visibility: X, texture: {sampleType: 'unfilterable-float' as const}}));
    this.layWire = d.createBindGroupLayout({entries: smoky}); this.layIn = d.createBindGroupLayout({entries: [...smoky, ...found]}); const layOn = this.layOn = d.createBindGroupLayout({entries: [{binding: 6, visibility: X, texture: {sampleType: 'unfilterable-float'}}]});
    const wired = d.createShaderModule({code: sceneCode + wires.code + gasCode + drawCode + wireCode}), [layIn, layOut] = [this.layIn, this.layWire].map(l => d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], l]}));
    for (const many of [false, true]) for (const last of [false, true]) this.wire[(many ? 'wireMany' : 'wire') + (last ? 'In' : 'Out')] = wires.make(wired, last ? layIn : layOut, many, last ? 'fsWireIn' : 'fsWireOut', last ? apart : over);
    this.pipes.on = d.createRenderPipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], layOn]}), vertex: {module: wired, entryPoint: 'vsFull'}, fragment: {module: wired, entryPoint: 'fsWireOn', targets: [{format: hdr, blend: over}]}});
    // The billows, once.
    const make = d.createComputePipeline({layout: 'auto', compute: {module, entryPoint: 'makeBillows'}}), enc = d.createCommandEncoder(), p = enc.beginComputePass();
    p.setPipeline(make); p.setBindGroup(0, d.createBindGroup({layout: make.getBindGroupLayout(0), entries: [{binding: 6, resource: this.billows.createView()}]})); p.dispatchWorkgroups(BILLOWS / 4, BILLOWS / 4, BILLOWS / 4); p.end(); d.queue.submit([enc.finish()]);
  }

  // Light of the lamps that stand open round a place, by night on deck or in a room. On the steam over
  // the ship only those shine that have no deck above them: OPEN. The line of sight alone lets others
  // through. Their reach is shorter than the truth, for the film: see the roar in steam-places.ts.
  private lampsRound(key: string, at: V3, inside: boolean): V3 {
    const had = this.glow.get(key); if (had) return had; const sum: V3 = [0, 0, 0], reach = inside ? 14 : 60;
    const near = this.lamps.map(l => ({l, r: Math.hypot(l.p[0] - at[0], l.p[1] - at[1], l.p[2] - at[2])})).filter(q => q.r < reach && (inside || OPEN.test(q.l.part ?? ''))).sort((a, b) => b.l.power / (b.r ** 2 + 1) - a.l.power / (a.r ** 2 + 1)).slice(0, inside ? 24 : 40);
    for (const {l, r} of near) if (this.sees(at, l.p)) { const k = l.power * (inside ? 1.2 : 2) * (1 - (r / reach) ** 2) ** 2 / (r * r + 1.5); l.color.forEach((c, i) => { sum[i] += c * k; }); }
    this.glow.set(key, sum); return sum;
  }

  // Over the ship the light is known at corners 12 m apart and goes over evenly between them.
  private lampsAt(p: V3): V3 {
    const sum: V3 = [0, 0, 0]; if (p[0] < -60 || p[0] > 330 || p[2] > 140) return sum;
    const x = p[0] / 12, z = p[2] / 12, i = Math.floor(x), j = Math.floor(z);
    for (let n = 0; n < 4; n++) {
      const a = i + (n & 1), b = j + (n >> 1), w = (1 - Math.abs(x - a)) * (1 - Math.abs(z - b)), key = a * 4096 + b; let l = this.corners.get(key);
      if (!l) this.corners.set(key, l = this.lampsRound(`${a},${b}`, [a * 12, 0, b * 12], false)); sum[0] += l[0] * w; sum[1] += l[1] * w; sum[2] += l[2] * w;
    }
    return sum;
  }
  private corners = new Map<number, V3>();

  // Where that light comes from, for steam that rises from `at`: the middle of the lamps that shine on
  // it, each by what it gives there. The side of a billow turned to it is light, the other in shade.
  private from = new Map<string, V3>();
  private lampsFrom(id: string, at: V3): V3 {
    const had = this.from.get(id); if (had) return had; const sum: V3 = [0, 0, 0]; let all = 0;
    for (const l of this.lamps) { const r2 = l.p.reduce((s, v, i) => s + (v - at[i]) ** 2, 0); if (r2 < 3600 && OPEN.test(l.part ?? '') && this.sees(at, l.p)) { const k = l.power * (1 - r2 / 3600) ** 2 / (r2 + 1.5); all += k; l.p.forEach((v, i) => { sum[i] += v * k; }); } }
    const mid = (all ? sum.map(v => v / all) : [0, 0, 0]) as V3; this.from.set(id, mid); return mid;
  }

  // What cannot have changed since the last picture is not worked out again. Nothing drawn hangs
  // on it: each entry is a function of its key alone, so a jump in time gives the same numbers.
  private lines = new Map<string, {key: string; K: Knot[]}>(); private puffs = new Map<string, {key: string; first: number; list: Float32Array}>();
  private lineOf(s: Source, c: Clock, U: V3): Knot[] {
    if (!s.steady) return line(s, c, U); const key = [c.ordered, s.hides, s.life, ...U].join(), had = this.lines.get(s.id); if (had?.key === key) return had.K;
    const K = line(s, c, U); this.lines.set(s.id, {key, K}); return K;
  }
  private puffsOf(s: Source, c: Clock, every: number, first: number): Float32Array {
    const key = [c.night, c.ordered, every, JSON.stringify(this.whistle)].join(); let had = this.puffs.get(s.id); if (had?.key !== key) this.puffs.set(s.id, had = {key, first: NaN, list: new Float32Array(HISTORY)});
    const on = first - had.first, near = on >= 0 && on < HISTORY, fresh = near ? on : HISTORY; if (near && on) had.list.copyWithin(on, 0, HISTORY - on);
    for (let i = 0; i < fresh; i++) had.list[i] = s.puff((first - i) * every); had.first = first; return had.list;
  }

  // Before the picture: the lines of all plumes, and the shade they throw. False when there is nothing.
  prepare(enc: GPUCommandEncoder, cam: Cam, W: number, H: number, c: Clock, pose: Pose, sun: {dir: V3; left: number}, day: number, inside: boolean): boolean {
    const up = [-pose.trim, -pose.list, 1], l = Math.hypot(...up), U = up.map(v => v / l) as V3, all = sources(c, cam.eye, {strength: this.strength, whistle: this.whistle, inside}).slice(0, MOST), D = this.data; D.fill(0);
    this.count = all.length; this.names = all.map(s => s.id); if (!all.length) return false;
    const M = multiplyMat4(cam.proj, cam.view), sea = [134, 0, pose.level + pose.trim * (134 - 129.54)] as V3; let met = false; // is any of it before the eye, or mirrored in the sea there?
    all.forEach((s, n) => {
      const o = n * ONE * 4, every = 2 ** Math.ceil(Math.log2(Math.min(s.life, s.kind ? 1e9 : 1000) / (HISTORY - 6))), first = Math.ceil(c.t / every + 1e-6), K = this.lineOf(s, c, U), dry = s.kind ? 1 / gone(s.air) : 0;
      D.set([...s.colour, s.kind, ...sideOf(s), seed(s.id), every, first * every - c.t, s.life, s.kind ? s.puff(c.t - s.life) : s.flow(c.t - 1000), s.inside ? 1 : 0, ...(s.kind && c.night && !s.inside ? this.lampsFrom(s.id, s.at.map((v, i) => v + s.dir[i] * 6) as V3) : [0, 0, 0])], o);
      for (let i = 1; i < K.length && !met; i++) met = before(M, cam.eye, K[i - 1], K[i]) || !inside && before(M, cam.eye, K[i - 1], K[i], U, sea);
      K.forEach((k, i) => {
        const a = o + 16 + i * 16, light = s.inside ? this.lampsRound(s.id, [0, 1, 2].map(j => s.at[j] + s.dir[j] * .3) as V3, true) : this.lampsAt(k.at);
        // Kilograms of air to one of steam by now, over what the air can hold. While there is little air it is still clear gas.
        const kg = s.kg, air = 353 / s.air.warm * Math.PI * k.R * k.R * k.speed, S = kg > 0 ? air / kg : 0;
        D.set([...k.at, k.R, ...k.to, k.thick, k.age, dry ? S * dry * 1 : 0, Math.max(-13, Math.min(15, Math.log2(k.R / k.speed))), s.kind ? Math.max(0, Math.min(1, (S - 1.2) / 3)) * (s.inside && K[0].R > .5 ? Math.max(0, Math.min(1, k.age / 2.5)) : 1) : 1, ...light, 0], a); // off a broad face of hot water it gathers, it does not begin at an edge
      });
      D.set(this.puffsOf(s, c, every, first), o + 16 + KNOTS * 16);
    });
    this.d.queue.writeBuffer(this.table, 0, D as any, 0, all.length * ONE * 4);
    const w = Math.max(2, W >> 1), h = Math.max(2, H >> 1), u = this.u; u.set(invertMat4(multiplyMat4(cam.proj, cam.view)), 0);
    u.set([...cam.eye, cam.near ?? .05, pose.level, pose.trim, pose.list, 129.54, w, h, Math.ceil(w / TILE), all.length, ...sun.dir, sun.left, TILE * 1.5 / (cam.proj[5] * h), inside ? 0 : 1, 1, 0], 16);
    for (let i = 0; i < 32; i++) { const v = c.t / 2 ** (i - 14); u[36 + i] = v - Math.floor(v / 5) * 5; }
    this.d.queue.writeBuffer(this.uni, 0, u as any);
    const across = Math.ceil(w / TILE), down = Math.ceil(h / TILE), size = across * down * MOST * 16;
    if (!this.tiles || this.tiles.size < size) { this.tiles?.destroy(); this.tiles = this.d.createBuffer({size, usage: GPUBufferUsage.STORAGE}); this.t = null;
      this.bindWork = this.d.createBindGroup({layout: this.layWork, entries: [...this.shared(), {binding: 4, resource: {buffer: this.tiles}}, {binding: 5, resource: this.shade}]}); this.bindWire = this.d.createBindGroup({layout: this.layWire, entries: [this.shared()[0], {binding: 4, resource: {buffer: this.tiles}}]}); }
    // Nothing of it in the picture: only its shade on the ship is wanted. The passes over the whole picture cost 4 to 7 ms on 26 December.
    const shade = this.shades(sun, day, inside); if (!met) this.count = 0; if (!met && !shade) return false;
    const p = enc.beginComputePass(); p.setBindGroup(0, this.bindWork); if (met) { p.setPipeline(this.work.inTiles); p.dispatchWorkgroups(Math.ceil(across / 8), Math.ceil(down / 8)); }
    if (shade) { p.setPipeline(this.work.shadeMap); p.dispatchWorkgroups(SHADE[0] / 8, SHADE[1] / 8); } p.end();
    return met;
  }
  // Whether the smoke throws a shade on her: with the sun up, and seen from out of doors.
  shades(sun: {dir: V3}, day: number, inside: boolean) { return !inside && day > .05 && sun.dir[2] > .06; }
  private shared(): GPUBindGroupEntry[] { return [{binding: 0, resource: {buffer: this.uni}}, {binding: 1, resource: {buffer: this.table}}, {binding: 2, resource: this.billows.createView()}, {binding: 3, resource: this.smp}]; }

  // For the pass that draws wires: their set of tables, beside the scene's two.
  bindWires(p: GPURenderPassEncoder) { p.setBindGroup(2, this.last ? this.bindIn : this.bindWire); }
  // Over the finished scene, before its air and its glow. `wires` draws those left out of it.
  draw(enc: GPUCommandEncoder, t: any, bind0: GPUBindGroup, bind1: GPUBindGroup, wires: ((p: GPURenderPassEncoder) => void) | null = null) {
    if (!this.count) return; const d = this.d;
    if (this.t !== t) {
      this.t = t; for (const x of Object.values(this.half ?? {}) as GPUTexture[]) x.destroy(); const make = (format: GPUTextureFormat) => d.createTexture({size: [Math.max(2, t.w >> 1), Math.max(2, t.h >> 1)], format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING});
      this.half = {c: make(this.hdr), at: make('rgba32float'), wires: d.createTexture({size: [t.w, t.h], format: this.hdr, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING})};
      this.bindOn = d.createBindGroup({layout: this.layOn, entries: [{binding: 6, resource: this.half.wires.createView()}]});
      const deep = {binding: 5, resource: t.depth.createView()};
      this.bindDraw = d.createBindGroup({layout: this.layDraw, entries: [...this.shared(), {binding: 4, resource: {buffer: this.tiles!}}, deep]});
      const found = [{binding: 6, resource: this.half.c.createView()}, {binding: 7, resource: this.half.at.createView()}]; this.bindOver = d.createBindGroup({layout: this.layOver, entries: [this.shared()[0], deep, ...found]});
      this.bindIn = d.createBindGroup({layout: this.layIn, entries: [this.shared()[0], {binding: 4, resource: {buffer: this.tiles!}}, ...found]});
    }
    const pass = (pipe: string, bind: GPUBindGroup, views: GPUTexture[], loadOp: GPULoadOp) => { const p = enc.beginRenderPass({colorAttachments: views.map(v => ({view: v.createView(), loadOp, storeOp: 'store' as const}))}); p.setBindGroup(0, bind0); p.setBindGroup(1, bind1); p.setBindGroup(2, bind); p.setPipeline(this.pipes[pipe]); p.draw(3); p.end(); };
    pass('half', this.bindDraw, [this.half.c, this.half.at], 'clear'); pass('over', this.bindOver, [t.hdr], 'load');
    if (!wires) return;
    // With the depth of all that is solid, and into it: what comes later finds them there as ever.
    const p = enc.beginRenderPass({colorAttachments: [{view: t.ms.createView(), resolveTarget: this.half.wires.createView(), loadOp: 'clear', clearValue: [0, 0, 0, 0], storeOp: 'discard'}], depthStencilAttachment: {view: t.depth.createView(), depthLoadOp: 'load', depthStoreOp: 'store'}});
    p.setBindGroup(0, bind0); p.setBindGroup(1, bind1); this.last = true; this.bindWires(p); wires(p); this.last = false; p.end(); pass('on', this.bindOn, [t.hdr], 'load');
  }
}
