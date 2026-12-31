// people: our own human, one solid body after his own bones, in the places of the watch of crew.ts. Off unless asked for: ?crew=own.
// PromenadeLab hands him over (own_ship.py there writes public/fresh-people/own/); the room, its light and its opened
// furnaces are those of crew.ts. Every moment comes from the clock alone, so a film can be taken again.
import peopleLight from './people-light.wgsl?raw';
import crewLight from './crew-light.wgsl?raw';
import code from './bodies.wgsl?raw';
import {Crew, get, type Hull, type Pack} from './crew';
import type {People} from './people';

interface Man { job: number; x: number; y: number; z: number; h: number; mirror: boolean; phase: number }
interface Job { name: string; frames: number; first: number; tool: number; coal: number; lumps?: number; sizes?: number[] }
interface File { points: number; faces: number; bones: number; fps: number; men: Man[]; jobs: Job[]; parts: [number, number][] }
interface Now { m: Man; j: Job; a: number; b: number; u: number; to: number[] /* his x, y, z and his place, in the ship */ }

// On smooth skin one sees where a limb begins to shade what lies beside it: here it does so little by little, for clothes it is as crew-light.wgsl has it.
const softly = (code: string) => ([
  ['if (own && passes(p, p + vec3f(0.0, 0.0, 1e-3), b.a.xyz, b.b.xyz).x < r + 0.055) { continue; }', 'let part = select(1.0, smoothstep(r + 0.03, r + 0.13, passes(p, p + vec3f(0.0, 0.0, 1e-3), b.a.xyz, b.b.xyz).x), own); if (part <= 0.0) { continue; }'],
  ['free *= smoothstep(r - edge, r + edge, h.x) * 0.97 + 0.03;', 'free *= mix(1.0, smoothstep(r - edge, r + edge, h.x) * 0.97 + 0.03, part);'],
  ['if (own && l < b.a.w + 0.055) { continue; } free *= 1.0 - select(0.85, 0.6, own) *', 'free *= 1.0 - select(0.85, 0.6 * smoothstep(b.a.w + 0.03, b.a.w + 0.13, l), own) *'],
] as const).reduce((s, [a, b]) => { if (!s.includes(a)) throw Error('Bodies: crew-light.wgsl is no longer as it was: ' + a); return s.replace(a, b); }, code);

const HDR: GPUTextureFormat = 'rgba16float', DEPTH: GPUTextureFormat = 'depth32float', BARS = 14, SHAPES = 12, ROW = 12;

export class Bodies extends Crew {
  private own_!: File; private now: Now[] = []; private bonesAt!: Float32Array; private barsAt!: Float32Array; private hold!: Float32Array; private lumps!: Float32Array;
  private bend!: GPUComputePipeline; private rowsOf: GPUBuffer[] = []; private bends: GPUBindGroup[] = []; private skin!: GPUBuffer; private faces!: GPUBuffer; private tools!: GPUBuffer; private placed!: GPUBuffer; private rows_!: Float32Array; private runs: [number, number, number][] = [];
  private body!: GPURenderPipeline; private held_!: GPURenderPipeline; private bars!: GPUBuffer;

  static async crew(d: GPUDevice, layouts: GPUBindGroupLayout[], scene: string, pack: Pack, hull: Hull): Promise<Bodies> {
    const from = (n: string) => get(n, '/fresh-people/own/', 'own_ship.py'), bin = (n: string) => from(n).then(r => r.arrayBuffer()), room = (n: string) => get(n).then(r => r.arrayBuffer());
    const [own, file, stage, light, body, bones, bars, tools, hold, coal] = await Promise.all([from('own.json').then(r => r.json()) as Promise<File>, get('crew.json').then(r => r.json()), room('stage.bin'), room('light.bin'), bin('body.bin'), bin('bones.bin'), bin('bars.bin'), bin('tools.bin'), bin('hold.bin'), bin('coal.bin')]);
    const c = new Bodies(d, own.men.length), none = () => new ArrayBuffer(64); c.own_ = own; c.hull = hull; c.dyes = false;
    c.bonesAt = new Float32Array(bones); c.barsAt = new Float32Array(bars); c.hold = new Float32Array(hold); c.lumps = new Float32Array(coal);
    // Of the dressed men only the room, its light and the box are wanted: no patches, no cloth.
    c.file = {...file, men: own.men, jobs: [], cloth: [1, 1, 1]}; c.ready(layouts, scene, pack, [none(), none(), none(), none(), none(), stage, light]); c.made(layouts, scene, body, tools); return c;
  }

  step(time: number) {
    if (!this.own_) return; const {men, jobs, fps} = this.own_;
    this.now = men.map(m => {
      const j = jobs[m.job], u = time * fps / j.frames + m.phase, t = (u - Math.floor(u)) * j.frames, a = Math.min(j.frames - 1, Math.floor(t)), c = Math.cos(m.h), s = Math.sin(m.h), k = m.mirror ? -1 : 1;
      return {m, j, a, b: (a + 1) % j.frames, u: t - a, to: [-s * k, c * k, 0, 0, 0, 1, c, s, 0, m.x, m.y, m.z]}; // as `course` in crew-pose.wgsl
    });
  }

  private made(layouts: GPUBindGroupLayout[], scene: string, body: ArrayBuffer, tools: ArrayBuffer) {
    const d = this.d, B = GPUBufferUsage, C = GPUShaderStage.COMPUTE, {points: n, faces, men, jobs} = this.own_, [, bend, draw] = code.split('//CUT');
    const read: GPUBufferBindingLayout = {type: 'read-only-storage'}, lay = d.createBindGroupLayout({entries: [{}, read, read, read, {type: 'storage' as const}].map((buffer, binding) => ({binding, visibility: C, buffer}))});
    this.bend = d.createComputePipeline({layout: d.createPipelineLayout({bindGroupLayouts: [lay]}), compute: {module: d.createShaderModule({code: bend}), entryPoint: 'main'}});
    const rest = this.buffer(n * 24, B.STORAGE, new Uint8Array(body, 0, n * 24)), held = this.buffer(n * 16, B.STORAGE, new Uint8Array(body, n * 24, n * 16)), bones = this.buffer(this.bonesAt.byteLength, B.STORAGE, this.bonesAt);
    this.faces = this.buffer(faces * 12, B.INDEX, new Uint8Array(body, n * 40, faces * 12)); this.skin = this.buffer(men.length * n * 24, B.STORAGE | B.VERTEX);
    this.rowsOf = men.map(() => this.buffer(80, B.UNIFORM)); this.bends = this.rowsOf.map(r => this.use(lay, [r, rest, held, bones, this.skin]));
    this.tools = this.buffer(tools.byteLength, B.VERTEX, tools); const most = men.reduce((q, m) => q + 1 + (jobs[m.job].lumps ?? 0), 0); this.rows_ = new Float32Array(most * ROW); this.placed = this.buffer(this.rows_.byteLength, B.VERTEX);
    this.bars = (this.more[0].resource as GPUBufferBinding).buffer;

    const module = d.createShaderModule({code: scene + peopleLight + softly(crewLight) + draw}), layout = d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], this.planLayout]}), corner: GPUVertexAttribute[] = [{shaderLocation: 0, offset: 0, format: 'float32x3'}];
    const pipe = (entryPoint: string, buffers: GPUVertexBufferLayout[]) => d.createRenderPipeline({layout, vertex: {module, entryPoint, buffers}, fragment: {module, entryPoint: 'fsBody', targets: [{format: HDR}]}, primitive: {topology: 'triangle-list'}, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater'}, multisample: {count: 4}});
    this.body = pipe('vsBody', [{arrayStride: 24, attributes: [...corner, {shaderLocation: 1, offset: 12, format: 'snorm16x4'}, {shaderLocation: 2, offset: 20, format: 'unorm8x4'}]}]);
    this.held_ = pipe('vsHeld', [{arrayStride: 20, attributes: [...corner, {shaderLocation: 1, offset: 12, format: 'snorm8x4'}, {shaderLocation: 2, offset: 16, format: 'unorm8x4'}]}, {arrayStride: ROW * 4, stepMode: 'instance', attributes: [0, 1, 2].map(k => ({shaderLocation: 3 + k, offset: k * 16, format: 'float32x4' as const}))}]);
  }

  // Tools and coal of this moment: a row for each, those of one shape one after the other.
  private laid_() {
    const by: number[][] = this.own_.parts.map(() => []), H = this.hold, L = this.lumps;
    for (const {j, a, b, u, to: M} of this.now) {
      const at = (p: number[]) => [0, 1, 2].map(k => M[k] * p[0] + M[3 + k] * p[1] + M[6 + k] * p[2]), put = (part: number, x: number[], y: number[], z: number[], o: number[]) => { const [X, Y, Z, O] = [at(x), at(y), at(z), at(o)]; for (let k = 0; k < 3; k++) by[part].push(X[k], Y[k], Z[k], O[k] + M[9 + k]); };
      const p = (j.first + a) * 9, q = (j.first + b) * 9, h = Array.from({length: 9}, (_, k) => H[p + k] * (1 - u) + H[q + k] * u), g = h.slice(0, 3), unit = (v: number[]) => { const l = Math.hypot(...v); return v.map(k => k / l); }, s = unit(h.slice(3, 6)), dot = s[0] * h[6] + s[1] * h[7] + s[2] * h[8], x = unit([0, 1, 2].map(k => h[6 + k] - s[k] * dot));
      put(j.tool, s, x, [s[1] * x[2] - s[2] * x[1], s[2] * x[0] - s[0] * x[2], s[0] * x[1] - s[1] * x[0]], g);
      for (let k = 0; k < (j.lumps ?? 0); k++) {
        const e = (j.coal + a * j.lumps! + k) * 8, f = (j.coal + b * j.lumps! + k) * 8; if (L[e + 3] < .5) continue; const on = L[f + 3] > .5 && Math.hypot(L[f] - L[e], L[f + 1] - L[e + 1], L[f + 2] - L[e + 2]) < .5 ? u : 0, r = j.sizes![k], [X, Y, Z, W] = [L[e + 4], L[e + 5], L[e + 6], L[e + 7]];
        put(3 + k % SHAPES, [r * (1 - 2 * (Y * Y + Z * Z)), r * 2 * (X * Y + Z * W), r * 2 * (X * Z - Y * W)], [r * 2 * (X * Y - Z * W), r * (1 - 2 * (X * X + Z * Z)), r * 2 * (Y * Z + X * W)], [r * 2 * (X * Z + Y * W), r * 2 * (Y * Z - X * W), r * (1 - 2 * (X * X + Y * Y))], [0, 1, 2].map(i => L[e + i] * (1 - on) + L[f + i] * on));
      }
    }
    let n = 0; this.runs = []; by.forEach((v, part) => { if (!v.length) return; this.rows_.set(v, n * ROW); this.runs.push([part, n, v.length / ROW]); n += v.length / ROW; }); this.d.queue.writeBuffer(this.placed, 0, this.rows_ as any, 0, n * ROW);
  }

  prepare(...a: Parameters<People['prepare']>): boolean {
    const [enc, cam, W, H] = a, e = cam.eye; if (e[0] < 183 || e[0] > 192 || Math.abs(e[1]) > 13 || e[2] < 2 || e[2] > 9) { this.seen = 0; return false; }
    const Q = this.d.queue, {points: n, bones} = this.own_, bars = new Float32Array(this.now.length * BARS * 8); this.sized(W, H); this.seen = this.now.length; this.laid_();
    this.now.forEach(({j, a, b, u, to: M}, i) => {
      const r = new Float32Array(20); r.set([M[0], M[1], M[2], 0, M[3], M[4], M[5], 0, M[6], M[7], M[8], 0, M[9], M[10], M[11], u]); new Uint32Array(r.buffer).set([(j.first + a) * bones * 2, (j.first + b) * bones * 2, n, i], 16); Q.writeBuffer(this.rowsOf[i], 0, r);
      for (let k = 0; k < BARS * 2; k++) { const p = ((j.first + a) * BARS * 2 + k) * 4, q = ((j.first + b) * BARS * 2 + k) * 4, v = [0, 1, 2, 3].map(c => this.barsAt[p + c] * (1 - u) + this.barsAt[q + c] * u), o = (i * BARS * 2 + k) * 4; for (let c = 0; c < 3; c++) bars[o + c] = M[c] * v[0] + M[3 + c] * v[1] + M[6 + c] * v[2] + M[9 + c]; bars[o + 3] = v[3]; }
    });
    Q.writeBuffer(this.bars, 0, bars); const c = enc.beginComputePass(); c.setPipeline(this.bend); for (const g of this.bends) { c.setBindGroup(0, g); c.dispatchWorkgroups(Math.ceil(n / 64)); } c.end(); return true;
  }
  draw(p: GPURenderPassEncoder, a: GPUBindGroup, b: GPUBindGroup) {
    super.draw(p, a, b); const {points, faces, parts} = this.own_; // the room, the box and the coal that lies there; `there` is false: no dressed men
    p.setPipeline(this.body); p.setVertexBuffer(0, this.skin); p.setIndexBuffer(this.faces, 'uint32'); for (let i = 0; i < this.now.length; i++) p.drawIndexed(faces * 3, 1, 0, i * points);
    p.setPipeline(this.held_); p.setVertexBuffer(0, this.tools); p.setVertexBuffer(1, this.placed); for (const [part, first, count] of this.runs) p.draw(parts[part][1], count, parts[part][0], first);
  }
}
