// The watch at work in the after stokehold of boiler room 6, for renderer.ts. Off unless asked for: ?crew=1.
// Who they are, what they do and where comes from PromenadeLab (crew_ship.py there writes public/fresh-people/crew/).
// They are drawn as the people on deck are (people.ts), each at a recorded job; the light in the room is in
// crew-light.wgsl. The ship's package is left as it is: what they change in the room is changed in memory (`readied`).
import poseCode from './crew-pose.wgsl?raw';
import peopleLight from './people-light.wgsl?raw';
import crewLight from './crew-light.wgsl?raw';
import {ROW} from './crowd';
import {People} from './people';

interface Man { name: string; job: number; x: number; y: number; z: number; h: number; mirror: boolean; phase: number; levels: [number, number][] }
interface Job { name: string; frames: number; fps: number; row: number; cloth: number; moments: number; coal: number }
interface File { light: {lamps: number; grid: number[]; lo: number[]; hi: number[]}; men: Man[]; jobs: Job[]; cloth: number[]; coal: number[]; stage: number; open: {x: number; y: number; z: number}[] }
interface Stand { kind: string; first: number; count: number; lo: number[]; hi: number[] }
export interface Pack { stands: Stand[]; kinds: {list: Record<string, unknown>}; groups: {from: number; count: number; glass: boolean; lo: number[]; hi: number[]}[]; lamps: {p: number[]}[] }
/** The ship's own corners, for the room is drawn once more over itself. */
export interface Hull { vb: GPUBuffer; lb: GPUBuffer; f: Float32Array; u: Uint32Array; i: Uint32Array }

const DIR = '/fresh-people/crew/', HDR: GPUTextureFormat = 'rgba16float', DEPTH: GPUTextureFormat = 'depth32float', BARS = 14, SPOT = 20, stamp = '?' + Date.now();
// A page server that was started before these files were written answers with a page; under /public it has them.
export const get = async (n: string, dir = DIR, by = 'crew_ship.py') => { const none = (r: Response) => !r.ok || r.headers.get('content-type')?.includes('html'); let r = await fetch(dir + n + stamp); if (none(r)) r = await fetch('/public' + dir + n + stamp); if (none(r)) throw Error(`Crew: ${n} is missing (PromenadeLab: py -3.12 -B ${by})`); return r; };
const ROOM = {lo: [186.2, -11.6, 2.2], hi: [189.4, 11.6, 6.6]}; // what of the ship their shadows and fires can reach

/** Before anything is made of the package: the furnaces they work at stand open, and the shovels they hold no longer lie about. */
export async function readied(pack: Pack, spots: ArrayBuffer) {
  const file = await get('crew.json').then(r => r.json()) as File, s = new Float32Array(spots), at = (n: number) => [s[n * SPOT], s[n * SPOT + 1], s[n * SPOT + 2]], near = (n: number, q: {x: number; y: number; z: number}) => { const p = at(n); return Math.hypot(p[0] - q.x, p[1] - q.y, p[2] - q.z) < .12; };
  const inside = (n: number) => at(n).every((v, k) => v > ROOM.lo[k] && v < ROOM.hi[k]), bucket = (n: number) => file.men.some(m => Math.hypot(at(n)[0] - m.x, at(n)[1] - m.y) < (/^stoking/.test(file.jobs[m.job].name) ? 1 : .45)); let opened = 0; // who swings a shovel has cleared the floor about him
  pack.stands = pack.stands.flatMap(w => {
    const front = /^prop\/furnace-front@.*fire=bright$/.test(w.kind), lies = w.kind === 'machinery/shovel', stands = w.kind === 'machinery/bucket' || w.kind === 'machinery/irons'; if (!front && !lies && !stands) return [w]; const out: Stand[] = [];
    for (let n = w.first; n < w.first + w.count; n++) {
      if ((lies || stands && bucket(n)) && inside(n)) continue; const opens = front && file.open.some(q => near(n, q)), kind = opens ? w.kind + '!door=1' : w.kind; if (opens) { opened++; if (!pack.kinds.list[kind]) throw Error(`Crew: the ship has no ${kind}`); }
      const last = out[out.length - 1]; if (last && last.kind === kind && last.first + last.count === n) last.count++; else out.push({...w, kind, first: n, count: 1});
    }
    return out;
  });
  if (opened !== file.open.length) console.error(`Crew: ${opened} of ${file.open.length} furnaces found to open`);
}

export class Crew extends People {
  // Protected and not private, for the solid men of bodies.ts stand in the same room.
  protected file!: File; private room!: GPURenderPipeline; private stage!: GPURenderPipeline; private own!: GPUBuffer; private ownCount = 0; private things!: GPUBuffer; protected hull!: Hull; private there = false;

  static async crew(d: GPUDevice, layouts: GPUBindGroupLayout[], scene: string, pack: Pack, hull: Hull): Promise<Crew> {
    const bin = (n: string) => get(n).then(r => r.arrayBuffer()), file = await get('crew.json').then(r => r.json()) as File, c = new Crew(d, file.men.length); c.file = file; c.hull = hull; c.dyes = false;
    c.ready(layouts, scene, pack, await Promise.all(['work.bin', 'moved.bin', 'turned.bin', 'coal.bin', 'patches.bin', 'stage.bin', 'light.bin'].map(bin))); return c;
  }

  begin(_night: boolean, time: number) { this.last = time; this.step(time); }
  // Where in his work each of them is. The clock alone says so: the same second gives the same picture.
  step(time: number) {
    const o = this.crowd.data; this.file.men.forEach((m, i) => { const j = this.file.jobs[m.job], u = time * j.fps / j.frames + m.phase, t = (u - Math.floor(u)) * j.frames; o.set([j.row, t, j.frames, m.mirror ? -1 : 1, j.cloth + t / j.frames * j.moments, j.coal, 0, 0], i * ROW + 20); });
  }

  protected ready(layouts: GPUBindGroupLayout[], scene: string, pack: Pack, [work, moved, turned, coal, patches, stage, light]: ArrayBuffer[]) {
    const d = this.d, B = GPUBufferUsage, C = GPUShaderStage.COMPUTE, S = GPUShaderStage.FRAGMENT, men = this.file.men, L = this.file.light;
    const data = new Float32Array(men.length * ROW); men.forEach((m, i) => { data.set([m.x, m.y, m.z, m.h], i * ROW); data[i * ROW + 16] = i; });
    this.crowd = {data, count: men.length, people: [], decks: []} as unknown as People['crowd']; this.cast = {people: men} as unknown as People['cast']; this.step(0);
    this.common = this.buffer(16 + 16 + 24 * 16, B.UNIFORM); this.rows = this.buffer(data.byteLength, B.STORAGE); this.poses = this.buffer(men.length * 77 * 64, B.STORAGE | B.COPY_SRC); const bars = this.buffer(8 * BARS * 32, B.STORAGE | B.UNIFORM); if (men.length > 8) throw Error('Crew: room for eight (bars in crew-light.wgsl)');
    const read: GPUBufferBindingLayout = {type: 'read-only-storage'}, store: GPUBufferBindingLayout = {type: 'storage'}, layPose = d.createBindGroupLayout({entries: [{}, read, read, store, store].map((buffer, binding) => ({binding, visibility: C, buffer}))});
    this.pose = d.createComputePipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layPose]}), compute: {module: d.createShaderModule({code: poseCode}), entryPoint: 'main'}});
    this.bindPose = this.use(layPose, [this.common, this.rows, this.buffer(work.byteLength, B.STORAGE, work), this.poses, bars]);
    const [T, H, W] = this.file.cloth, volume = (format: GPUTextureFormat, from: ArrayBuffer, each: number) => { const t = d.createTexture({size: [W, H, T], dimension: '3d', format, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST}); d.queue.writeTexture({texture: t}, from, {bytesPerRow: W * each, rowsPerImage: H}, [W, H, T]); return t.createView(); };

    // The light: which lamp of the ship's own list each of them is, for she knows how far that sees.
    const lit = new Float32Array(light), place = new Float32Array(12 + lit.length); place.set([L.lamps, men.length, L.grid[2], 0, ...L.lo, L.grid[0], ...L.hi, L.grid[1]]); place.set(lit, 12);
    for (let i = 0; i < L.lamps; i++) { const o = 12 + i * 8, fire = place[o + 3] > .5; let k = 0; if (!fire) { k = pack.lamps.findIndex(l => Math.hypot(l.p[0] - place[o], l.p[1] - place[o + 1], l.p[2] - place[o + 2]) < .2) + 1; if (k) place.set(pack.lamps[k - 1].p, o); } place[o + 3] = k + (fire ? .5 : 0); }
    this.sky = this.buffer(32, B.STORAGE); this.plan = this.buffer(48, B.UNIFORM); this.more = [{binding: 5, resource: {buffer: bars}}, {binding: 6, resource: {buffer: this.buffer(place.byteLength, B.STORAGE, place)}}];
    this.paint(layouts, this.poses, this.buffer(patches.byteLength, B.STORAGE, patches), volume(HDR, moved, 8), volume('rgba8snorm', turned, 4), this.buffer(coal.byteLength, B.STORAGE, coal), scene + peopleLight + crewLight, 'fsCrew', [{binding: 5, visibility: S, buffer: {}}, {binding: 6, visibility: S, buffer: read}]);

    // The room's own triangles, but for leaves and panes.
    const {f, u, i} = this.hull, own: number[] = [], within = (v: number) => [0, 1, 2].every(k => f[v * 8 + k] > ROOM.lo[k] && f[v * 8 + k] < ROOM.hi[k]);
    for (const g of pack.groups) if (!g.glass && [0, 1, 2].every(k => g.lo[k] < ROOM.hi[k] && g.hi[k] > ROOM.lo[k])) for (let n = g.from; n < g.from + g.count; n += 3) { const a = i[n], b = i[n + 1], c = i[n + 2]; if ((within(a) || within(b) || within(c)) && !(u[a * 8 + 7] >>> 13 & 0x23fff)) own.push(a, b, c); }
    this.ownCount = own.length; this.own = this.buffer(own.length * 4, B.INDEX, new Uint32Array(own)); this.things = this.buffer(stage.byteLength, B.VERTEX, stage);
    const layout = d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], this.planLayout]}), module = this.lit, multisample = {count: 4};
    this.room = d.createRenderPipeline({layout, vertex: {module, entryPoint: 'vs', buffers: [
      {arrayStride: 32, attributes: [{shaderLocation: 0, offset: 0, format: 'float32x3'}, {shaderLocation: 1, offset: 12, format: 'snorm8x4'}, {shaderLocation: 2, offset: 16, format: 'float32x2'}, {shaderLocation: 3, offset: 24, format: 'uint32'}, {shaderLocation: 4, offset: 28, format: 'uint32'}]},
      {arrayStride: 8, attributes: [{shaderLocation: 5, offset: 0, format: 'unorm8x4'}, {shaderLocation: 6, offset: 4, format: 'unorm8x4'}]}]},
      fragment: {module, entryPoint: 'fsRoom', targets: [{format: HDR, blend: {color: {srcFactor: 'one', dstFactor: 'src-alpha'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}}}]}, primitive: {topology: 'triangle-list'}, depthStencil: {format: DEPTH, depthWriteEnabled: false, depthCompare: 'equal'}, multisample});
    this.stage = d.createRenderPipeline({layout, vertex: {module, entryPoint: 'vsStage', buffers: [{arrayStride: SPOT, attributes: [{shaderLocation: 0, offset: 0, format: 'float32x3'}, {shaderLocation: 1, offset: 12, format: 'snorm8x4'}, {shaderLocation: 2, offset: 16, format: 'unorm8x4'}]}]},
      fragment: {module, entryPoint: 'fsStage', targets: [{format: HDR}]}, primitive: {topology: 'triangle-list'}, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater'}, multisample});
  }

  // From elsewhere in the ship nothing of them is seen, and nothing is done.
  prepare(...a: Parameters<People['prepare']>): boolean {
    const [enc, cam, W, H, up] = a, e = cam.eye; this.there = false; if (e[0] < 183 || e[0] > 192 || Math.abs(e[1]) > 13 || e[2] < 2 || e[2] > 9) { this.seen = 0; return false; }
    this.sized(W, H); this.there = super.prepare(enc, cam, W, H, up, null); return true;
  }
  draw(p: GPURenderPassEncoder, a: GPUBindGroup, b: GPUBindGroup) {
    p.setPipeline(this.room); p.setBindGroup(0, a); p.setBindGroup(1, b); p.setBindGroup(2, this.t!.light); p.setVertexBuffer(0, this.hull.vb); p.setVertexBuffer(1, this.hull.lb); p.setIndexBuffer(this.own, 'uint32'); p.drawIndexed(this.ownCount);
    p.setPipeline(this.stage); p.setVertexBuffer(0, this.things); p.draw(this.file.stage); if (this.there) super.draw(p, a, b);
  }
}
