// All 2,207 who were aboard, each where he belonged at that hour, for renderer.ts. Off unless asked for: ?folk.
// Who they are, their patches and poses come from PromenadeLab by fresh/folk/export.py; where they are from
// fresh/folk/places.mjs; the light there from fresh/folk/light.mjs. All of it lies in public/fresh-people/folk/.
//
// They are drawn as those on deck are (people.ts, people.wgsl), in the same five levels of patches. New here: a person is
// a body, a head and a hat; nearly every pose is of a body fitted for it; only who can be seen from here is posed at all.
// In memory lie the bodies from level 1, the heads from level 2. The finest of a body is fetched, and the two finest
// of a head are made from its maps, for whoever is close.
import drawCode from './people.wgsl?raw';
import armCode from './people-arms.wgsl?raw';
import lightCode from './people-light.wgsl?raw';
import ownDraw from './folk.wgsl?raw';
import poseCode from './folk-pose.wgsl?raw';
import ownLight from './folk-light.wgsl?raw';
import headCode from './folk-head.wgsl?raw';
import {People} from './people';

type V3 = [number, number, number];
type Range = [number, number];
interface Place { room: string; at: V3; face: number; pose: string; seat?: number; why?: string; note?: string; room_?: [number, number] /* from his middle to the boards of his berth, light.mjs */ }
interface Souls { pack: string; hours: string[]; people: ({id: number; home: string; carried?: number} & Record<string, any>)[] }
interface Meta {
  patches: number; fps: number; bodies: {name: string; height: number; levels: Range[]}[]; hats: {name: string; levels: Range[]}[];
  heads: {first: number; stride: number; counts: number[]; names: string[]}; looks: {made: number; eyes: number; count: number};
  people: {id: number; tall: number; sex: string; age: number; rank: string; job: string; head?: number; carried?: boolean; wear: Record<string, [number, number, number]>}[];
  poses: Record<string, Record<string, Range>>;
}
interface Soul { id: number; body: number; head: number; hat: number; look: number; name: string; at: V3; face: number; tall: number; clip: Range; lying: boolean; low: number; high: number; light: Uint32Array; within: boolean; shade: number; phase: number; cover: Cover | null; bed: number; boards: number }
interface Cover { levels: Range[]; edge: number }
interface Beds { patches: number; covers: Record<string, Record<string, Cover>>; of: Record<string, string>; made: Record<string, number[]>; third: Record<string, string>; bedding: {dyes: Record<string, any>} } // fresh/folk/covers.py
const CLASSES = ['first', 'second', 'third', 'crew'];
interface Known { eye: V3; turn: number; seen: Map<Soul, number>; asked: number } // who was seen from where, and in which turn last

const JOINTS = 77, ROW = 32, BLOCK = 128, FAR = 260, MOST = 640, EYE_ROOM = 3_500_000, EYE_IN = 5_200_000, SUN_ROOM = 700_000, JOBS = 60_000, SPLAT = 32, SHADE = 3, WORDS = 20, LIGHT = 14;
const FINE = [480, 320, .9, .00095, .004], NEXT = [192, 128, 1, .0028, .008], HEAD0 = FINE[0] * FINE[1], HEAD1 = NEXT[0] * NEXT[1], SLOTS0 = 12, SLOTS1 = 160, BODIES0 = 6, ROOM0 = 600_000, ASKED = 2400;
const HDR: GPUTextureFormat = 'rgba16float', DEPTH: GPUTextureFormat = 'depth32float';
const swap = (code: string, list: [string, string, boolean?][]) => { for (const [a, b, all] of list) { const n = code.split(a).length - 1; if (!n || n > 1 && !all) throw Error(`Folk: "${a.slice(0, 50)}" is ${n} times in the shader`); code = code.split(a).join(b); } return code; };

/** Room for a few of many, the one longest unused goes first. */
class Slots {
  of = new Map<number, number>(); used = new Map<number, number>(); coming = new Set<number>(); free: number[];
  constructor(n: number) { this.free = Array.from({length: n}, (_, i) => n - 1 - i); }
  has(k: number, now: number) { const s = this.of.get(k); if (s !== undefined) this.used.set(k, now); return s; }
  take(k: number, now: number): number { let s = this.free.pop(); if (s === undefined) { let old = -1, t = Infinity; for (const [q, v] of this.used) if (v < t) { t = v; old = q; } if (old < 0 || t >= now - 1) return -1; s = this.of.get(old)!; this.of.delete(old); this.used.delete(old); } this.of.set(k, s); this.used.set(k, now); return s; }
}

export class Folk extends People {
  static base = '/fresh-people/';
  static patchShard = 0; // When > 0 (e.g. 256 MiB on R2), patches.bin is sharded into patches.0.bin, patches.1.bin, ...
  private static dir() { return Folk.base + 'folk/'; }
  meta!: Meta; souls!: Souls; all: Record<string, Soul[]> = {}; now: Soul[] = []; near: {s: Soul; z: number}[] = []; unplaced: number[] = [];
  private tick = 0; private clock = 0; private geometry!: GPUBuffer; private workBuf!: GPUBuffer; private armsHeader!: Uint32Array;
  private heads0 = new Slots(SLOTS0); private heads1 = new Slots(SLOTS1); private bodies0 = new Slots(BODIES0); private at0 = 0; private at1 = 0; private atB = 0; private ready_ = new Set<string>();
  // On-demand Range-streaming state for patches.bin, poses.bin, arms.bin, covers.bin
  private bodyCoarseReady = new Set<number>(); private bodyCoarseComing = new Set<number>();
  private bodyMidReady = new Set<number>(); private bodyMidComing = new Set<number>();
  private headCoarseReady = new Set<number>(); private headCoarseComing = new Set<number>();
  private hatReady = new Set<number>(); private hatComing = new Set<number>();
  private armReady = new Set<number>(); private armComing = new Set<number>();
  private poseReady = new Set<number>(); private poseComing = new Set<number>();
  private coverReady = new Set<number>(); private coverComing = new Set<number>();
  private streamInFlight = 0;
  private smp!: GPUSampler; private table = new Uint32Array(MOST * WORDS); private data = new Float32Array(MOST * ROW); private under!: GPURenderPipeline; private who: GPUTexture | null = null; private frontWho!: GPURenderPipeline;
  loading = 0; wanting = 0; // how much of those close by is still to come
  still = false; // a finished picture: what is known of who can be seen is kept apart from that of the page's own view
  private beds!: Beds; private atC = 0; // bedclothes, and where their patches begin
  pictured: unknown = null; // who was in the last finished picture, and how fine
  heard: Promise<unknown>= Promise.resolve(); // the last answer of the card for a finished picture
  private known: Known[] = [0, 1].map(() => ({eye: [1e9, 0, 0] as V3, turn: 0, seen: new Map(), asked: 0})); private asking: {k: Known; souls: Soul[]; turn: number} | null = null;
  private quest!: {pipe: GPURenderPipeline; bind: GPUBindGroup; view: GPUBuffer; boxes: GPUBuffer; data: Float32Array; set: GPUQuerySet; told: GPUBuffer; free: GPUBuffer[]};

  private static async range(url: string, start: number, endExclusive: number): Promise<ArrayBuffer> {
    const r = await fetch(url, {headers: {Range: `bytes=${start}-${endExclusive - 1}`}});
    if (!r.ok) throw Error(`Folk: ${url} Range HTTP ${r.status}`);
    const b = await r.arrayBuffer();
    return r.status === 206 ? b : b.slice(start, endExclusive);
  }
  private static async rangePatches(start: number, endExclusive: number): Promise<ArrayBuffer> {
    const S = Folk.patchShard;
    if (!S) return Folk.range(Folk.dir() + 'patches.bin?v=1', start, endExclusive);
    const first = Math.floor(start / S), last = Math.floor((endExclusive - 1) / S);
    if (first === last) return Folk.range(`${Folk.dir()}patches.${first}.bin?v=1`, start - first * S, endExclusive - first * S);
    const parts: Promise<ArrayBuffer>[] = [];
    for (let i = first; i <= last; i++) {
      const a = Math.max(start, i * S) - i * S, b = Math.min(endExclusive, (i + 1) * S) - i * S;
      parts.push(Folk.range(`${Folk.dir()}patches.${i}.bin?v=1`, a, b));
    }
    const bufs = await Promise.all(parts);
    const out = new Uint8Array(endExclusive - start);
    let off = 0;
    for (const buf of bufs) { out.set(new Uint8Array(buf), off); off += buf.byteLength; }
    return out.buffer;
  }

  static async folk(d: GPUDevice, layouts: GPUBindGroupLayout[], scene: string, say: (t: string) => void): Promise<Folk> {
    const p = new Folk(d, MOST), dir = Folk.dir(), stamp = '?v=1';
    // Kept a year by the browser: raise the number of `places` whenever places.json and places.bin are made anew.
    const get = async (n: string) => { const r = await fetch(dir + n + (n.startsWith('places.') ? '?v=2' : stamp)); if (!r.ok || r.headers.get('content-type')?.includes('html')) throw Error(`Folk: ${n} is missing (fresh/folk/export.py, places.mjs, light.mjs)`); return r; };
    const bin = (n: string) => get(n).then(r => r.arrayBuffer());
    say('The people come aboard');
    // Stream-first bootstrap (~20 MB instead of 880 MB): only metadata, looks, 4 KB arms header, and cloth.bin!
    // patches.bin (589 MB), poses.bin (125 MB), arms.bin (111 MB), and covers.bin (34 MB) stream on demand via HTTP Range.
    const [meta, souls, light, looks, armsHeadBuf, cloth, beds] = await Promise.all([
      get('folk.json').then(r => r.json()) as Promise<Meta>,
      get('places.json').then(r => r.json()) as Promise<Souls>,
      bin('places.bin'),
      bin('looks.bin'),
      Folk.range(dir + 'arms.bin' + stamp, 0, 256 * 16),
      fetch(Folk.base + 'cloth.bin' + stamp).then(r => { if (!r.ok) throw Error('Folk: cloth.bin missing'); return r.arrayBuffer(); }),
      get('covers/covers.json').then(r => r.json()) as Promise<Beds>,
    ]);
    for (const g of Object.values(beds.covers)) for (const c of Object.values(g)) if (!Number.isFinite(c.edge)) throw Error('Folk: covers.json does not say where the sheet is turned down');
    p.meta = meta; p.souls = souls; p.beds = beds; p.armsHeader = new Uint32Array(armsHeadBuf);
    const B = GPUBufferUsage; let start = meta.patches; p.at0 = start; start += SLOTS0 * HEAD0; p.at1 = start; start += SLOTS1 * HEAD1; p.atB = start; start += BODIES0 * ROOM0; p.atC = start; start += beds.patches;
    p.geometry = p.buffer(start * 32, B.STORAGE);
    // Compute exact GPU buffer sizes for poses.bin and arms.bin from their metadata/headers
    let posesBytes = 16;
    for (const clips of Object.values(meta.poses)) for (const [f, n] of Object.values(clips)) posesBytes = Math.max(posesBytes, (f + 3 * n * JOINTS) * 16);
    let armsBytes = 4096;
    const u = p.armsHeader;
    for (let who = 0; who < 64; who++) for (let pair = 0; pair < 4; pair++) {
      const o = (who + 64 * pair) * 4, x = u[o], y = u[o + 1];
      if (y > 0) { const K = Math.min(y, 64), perArm = 2 * 896 + 3 * K + Math.floor(K * 896 / 2), cnt = pair < 2 ? 2 : 1; armsBytes = Math.max(armsBytes, (x + perArm * cnt) * 16); }
    }
    const F = new Float32Array(looks), first = (meta.looks.made + meta.looks.eyes * 5) * 4; p.grown = k => F[first + k * 32 + 11];
    p.people(new Uint32Array(light));
    p.pipes(layouts, scene, looks, posesBytes, armsBytes, armsHeadBuf, cloth);
    p.begin(false, 0);
    return p;
  }

  // Everybody, hour by hour: what he wears then, how he holds himself, and where exactly.
  private people(light: Uint32Array) {
    const M = this.meta, by = new Map(M.people.map(p => [p.id, p])), H = this.souls.hours;
    H.forEach((hour, k) => {
      const night = hour === 'night', list: Soul[] = [];
      this.souls.people.forEach((q, i) => {
        const who = by.get(q.id)!, p = q[hour] as Place | undefined; if (who.carried) return; if (!p?.at) { this.unplaced.push(q.id); return; }
        const pose = p.pose.split(/[-:]/)[0], out = !/[a-z]-/.test(p.room) || /promenade|open|deck$|^boat-deck|^docking-bridge|well|forecastle|poop|nest/.test(p.room), l = light.subarray((i * H.length + k) * LIGHT, (i * H.length + k + 1) * LIGHT), sky = Math.max(...[0, 8, 16, 24].map(b => l[12] >>> b & 255), l[13] & 255) > 12; /* a slit of sky through a side light is not out of doors: no sea haze there */
        const wear = pose === 'lie' ? who.wear.bed : pose === 'work' && who.wear.work || /boiler-room|stokehold|bunker/.test(p.room) && who.wear.work || (night && who.rank !== 'crew' ? who.wear.evening : who.wear.day) || who.wear.day, body = M.bodies[wear[1]], clips = M.poses[body.name];
        // A man in his own rooms has his hat off; the crew keep what belongs to their dress.
        const hat = pose === 'lie' || who.sex === 'm' && /divine service/.test(p.why ?? '') || !out && who.rank !== 'crew' && (who.sex === 'm' || q.home === p.room) ? 0 : wear[2], tall = this.grown(wear[0]);
        let clip = clips[pose === 'work' ? 'look' : pose], z = p.at[2];
        const side = pose === 'lie' && !!clips['lie-side'] && (!!p.note || q.id % 3 === 0), aside = side ? .13 * tall : 0; // on his side he is 11 cm shorter: so lie those whose berth is short. The knees go forward: he lies back by that much
        if (pose === 'lie') clip = side ? clips['lie-side'] : clips.lie;
        if (pose === 'sit' || pose === 'write') { // the seat for which he was posed that comes nearest to this one; a child on a grown man's chair lets the legs hang
          const s = p.seat ?? .46, off = (c: string) => Math.abs(+c.slice(4) / 100 * tall - s), best = Object.keys(clips).filter(c => /^sit-\d/.test(c)).sort((a, b) => off(a) - off(b))[0];
          if (clips['sit-hang'] && s > .5 * tall) { clip = clips['sit-hang']; z += s; } else if (pose === 'write' && clips.write) { clip = clips.write; z += s - .46 * tall; } else if (best) { clip = clips[best]; z += s - +best.slice(4) / 100 * tall; }
        }
        const lying = pose === 'lie' && !!clips.lie; if (!clip) clip = clips.calm; // until the pose is made he stands
        list.push({id: q.id, body: wear[1], head: who.head!, hat, look: wear[0], name: body.name, at: [p.at[0] + aside * Math.sin(p.face), p.at[1] - aside * Math.cos(p.face), z], face: lying ? p.face + Math.PI : p.face /* poses.py lies with the feet where he would look */, tall, clip, lying, low: lying ? .1 : .25, high: lying ? .35 : pose === 'sit' ? 1.25 : 1.55 * tall, light: l, within: !sky || !out, shade: lying ? 0 : .36, phase: (q.id * .61803) % 1, cover: lying ? this.beds.covers[this.beds.of[body.name]]?.[side ? 'lie-side' : 'lie'] ?? null : null, bed: /captain|officer|purser|surgeon|engineer|marconi/i.test(who.job ?? '') && who.rank === 'crew' ? 1 : Math.max(0, CLASSES.indexOf(who.rank)) /* officers have white bedding (inferred) */,
          boards: 1 + 100 * Math.round(100 * ((p.room_?.[0] ?? .6) + aside) / tall) + Math.round(100 * ((p.room_?.[1] ?? .6) - aside) / tall)});
      });
      this.all[hour] = list;
    });
  }
  private grown!: (look: number) => number; // how tall he is beside the body he wears, as the shader has it

  begin(night: boolean, time: number) { this.night = night; this.now = this.all[night ? 'night' : 'day'] ?? []; this.last = time; this.clock = time; }
  step(time: number, night: boolean) { if (night !== this.night) this.begin(night, time); this.clock = time; }

  private pipes(layouts: GPUBindGroupLayout[], scene: string, looks: ArrayBuffer, posesBytes: number, armsBytes: number, armsHeader: ArrayBuffer, cloth: ArrayBuffer) {
    this.quests(); const d = this.d, B = GPUBufferUsage, C = GPUShaderStage.COMPUTE, V = GPUShaderStage.VERTEX, S = GPUShaderStage.FRAGMENT, M = this.meta, buffer = this.buffer.bind(this), use = this.use.bind(this), EYES = M.looks.made, LOOKS = EYES + M.looks.eyes * 5;
    const read: GPUBufferBindingLayout = {type: 'read-only-storage'}, store: GPUBufferBindingLayout = {type: 'storage'}, entry = (binding: number, visibility: number, buffer: GPUBufferBindingLayout) => ({binding, visibility, buffer});
    this.common = buffer(32, B.UNIFORM); this.rows = buffer(MOST * ROW * 4, B.STORAGE); const poses = this.poses = buffer(MOST * JOINTS * 64, B.STORAGE | B.COPY_SRC);
    this.workBuf = buffer(posesBytes, B.STORAGE);
    const layPose = d.createBindGroupLayout({entries: [entry(0, C, {}), entry(1, C, read), entry(2, C, read), entry(3, C, store)]}); this.pose = d.createComputePipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layPose]}), compute: {module: d.createShaderModule({code: poseCode}), entryPoint: 'main'}});
    this.bindPose = use(layPose, [this.common, this.rows, this.workBuf, poses]);
    const armsBuf = buffer(armsBytes, B.STORAGE); d.queue.writeBuffer(armsBuf, 0, armsHeader);
    this.sleeves = [armsBuf, buffer(MOST * 6 * 896 * 16, B.STORAGE)]; const layArms = d.createBindGroupLayout({entries: [entry(0, C, {}), entry(1, C, read), entry(2, C, read), entry(3, C, read), entry(4, C, store)]}), armModule = d.createShaderModule({code: swap(armCode, [['HEADS = 24u', 'HEADS = 64u']])}), armLayout = d.createPipelineLayout({bindGroupLayouts: [layArms]});
    this.arms = [1, 0].map(TRUNKS => d.createComputePipeline({layout: armLayout, compute: {module: armModule, entryPoint: 'main', constants: {TRUNKS}}})); this.bindArms = use(layArms, [this.common, this.rows, poses, ...this.sleeves]);

    // What the bedclothes of each class are dyed, over what they were made in: four garments (12 to 15) for each of the four.
    const made = this.beds.made, dye = CLASSES.flatMap(c => ['12', '13', '14', '15'].map(g => { const h = parseInt((c === 'third' ? this.beds.third : this.beds.bedding.dyes[c])[g], 16); return `vec3f(${[16, 8, 0].map((s, i) => ((h >> s & 255) / 255) ** 2.2 / made[g][i]).map(v => v.toFixed(5)).join(', ')})`; }));
    const draw = swap(drawCode, [
      ['coal', 'looks', true], ['model + 24u * pair', 'model + 64u * pair'], ['cut[model + 72u]', 'cut[model + 192u]'],
      ['let e = patches[index]; let p0', 'var e = patches[index]; if (!dressed(&e, job.x >> 24u, (job.x >> 16u) & 255u, job.w)) { return; } let p0'], ['let model = job.x >> 16u;', 'let model = (job.x >> 16u) & 255u;'],
      ['let r0 = unpack2x16float(e.r);', 'let r0 = unpack2x16float(e.r) * tall_;'], ['var world = (joint * vec4f(p0, 1.0)).xyz;', 'var world = (joint * vec4f(p0, 1.0)).xyz; let bed = poses[k + 4u]; let stands = bed[3].xyz; if (bed[2].w > 0.5 && place_ == 0u && (dot(world - stands, bed[2].xyz) > bed[1].w || p0.y < looks[model * 32u].w - 0.44 /* an arm thrown forward: under the cover too */)) { return; } if (place_ == 3u) { let b = bed[2].w - 1.0; let x = dot(world - stands, bed[0].xyz); world += bed[0].xyz * (clamp(x, -0.01 * floor(b / 100.0), 0.01 * (b % 100.0)) - x); } world = stands + tall_ * (world - stands);'],
      ['colour = dyed(colour, id, model, e.joints & 255u, p0);', 'colour = dyedAs(colour, model, job.w & ~HATLESS, poses[k + 1u][1].z < 0.5 /* he lies: asleep */);'],
      ['pack2x16float(slope), pack2x16snorm(oct)', 'leaned(slope, id), pack2x16snorm(oct)'], ['unpack2x16float(s.slope)', 'leaning(s.slope)'],
      ['@location(4) @interpolate(flat) c: vec4f };', '@location(4) @interpolate(flat) c: vec4f, @location(5) @interpolate(flat) who: u32 };'], ['var o: Out; o.q = q;\n', 'var o: Out; o.q = q; o.who = s.slope >> 20u;\n'],
      ['var kind = f32(e.rgba >> 29u) / 7.0;', 'var kind = f32(e.rgba >> 29u) / 7.0 * (1.0 - lidded);']]) + `\nconst EYES = ${EYES}u; const LOOKS = ${LOOKS}u;\nconst BEDDING = array<vec3f, 16>(${dye.join(', ')});\n` + ownDraw;
    const [T, H, W] = [64, 174, 104], half = T * H * W * 8, volume = (at: number) => { const t = d.createTexture({size: [W, H, T], dimension: '3d', format: HDR, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST}); d.queue.writeTexture({texture: t}, cloth, {offset: at, bytesPerRow: W * 8, rowsPerImage: H}, [W, H, T]); return t.createView(); };
    const smp = this.smp = d.createSampler({magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'clamp-to-edge', addressModeW: 'repeat'}), tex: GPUTextureBindingLayout = {viewDimension: '3d'};
    const layLay = d.createBindGroupLayout({entries: [entry(0, C, {}), entry(1, C, read), entry(2, C, read), entry(3, C, read), entry(4, C, store), entry(5, C, store), {binding: 6, visibility: C, texture: tex}, {binding: 7, visibility: C, texture: tex}, {binding: 8, visibility: C, sampler: {}}, entry(9, C, read), entry(10, C, read), entry(11, C, read)]}), module = d.createShaderModule({code: draw});
    const layout = d.createPipelineLayout({bindGroupLayouts: [layLay]}); this.lay = d.createComputePipeline({layout, compute: {module, entryPoint: 'lay'}}); this.close = d.createComputePipeline({layout, compute: {module, entryPoint: 'close'}});
    this.list = new Uint32Array(JOBS * 4); this.jobs = buffer(this.list.byteLength, B.STORAGE); this.eyes = [0, 1].map(() => buffer(144, B.UNIFORM)); this.args = [0, 1].map(() => buffer(16, B.STORAGE | B.INDIRECT | B.COPY_SRC)); this.laid = [EYE_ROOM, SUN_ROOM].map(n => buffer(n * SPLAT, B.STORAGE));
    const a = volume(0), b = volume(half), look = buffer(looks.byteLength, B.STORAGE, looks); this.bindLay = [0, 1].map(i => use(layLay, [this.eyes[i], this.jobs, this.geometry, poses, this.laid[i], this.args[i], a, b, smp, look, ...this.sleeves!]));

    const none = d.createBindGroupLayout({entries: []}), splat = [entry(0, V, {}), entry(1, V, read)]; this.splatLayout = [d.createBindGroupLayout({entries: splat}), d.createBindGroupLayout({entries: [...splat, {binding: 2, visibility: S, texture: {sampleType: 'depth'}}]})]; this.none = d.createBindGroup({layout: none, entries: []});
    const L = this.splatLayout.map(l => d.createPipelineLayout({bindGroupLayouts: [none, l]})), add: GPUBlendState = {color: {srcFactor: 'one', dstFactor: 'one'}, alpha: {srcFactor: 'one', dstFactor: 'one'}}, primitive: GPUPrimitiveState = {topology: 'triangle-list'}; this.bindSplat = [0, 1].map(i => use(this.splatLayout[0], [this.eyes[i], this.laid[i]]));
    this.frontWho = d.createRenderPipeline({layout: L[0], vertex: {module, entryPoint: 'frontAt'}, fragment: {module, entryPoint: 'frontOf', targets: [{format: 'r32uint'}]}, primitive, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater'}});
    this.shade = d.createRenderPipeline({layout: L[0], vertex: {module, entryPoint: 'sunAt'}, fragment: {module, entryPoint: 'front', targets: []}, primitive, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'less'}});
    this.mix = d.createRenderPipeline({layout: L[1], vertex: {module, entryPoint: 'mixAt'}, fragment: {module, entryPoint: 'mixed', targets: [{format: HDR, blend: add}, {format: HDR, blend: add}]}, primitive, depthStencil: {format: DEPTH, depthWriteEnabled: false, depthCompare: 'greater-equal'}});

    this.planLayout = d.createBindGroupLayout({entries: [{binding: 0, visibility: S, texture: {sampleType: 'depth'}}, {binding: 1, visibility: S, texture: {sampleType: 'unfilterable-float'}}, {binding: 2, visibility: S, texture: {sampleType: 'unfilterable-float'}}, entry(3, S, {}), entry(4, V | S, read), {binding: 5, visibility: S, texture: {sampleType: 'uint'}}]});
    const lit = d.createShaderModule({code: scene + lightCode + ownLight}), whole = d.createPipelineLayout({bindGroupLayouts: [layouts[0], layouts[1], this.planLayout]}), multisample = {count: 4};
    this.light = d.createRenderPipeline({layout: whole, vertex: {module: lit, entryPoint: 'vsPeople'}, fragment: {module: lit, entryPoint: 'fsFolk', targets: [{format: HDR}]}, primitive, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater'}, multisample});
    this.under = d.createRenderPipeline({layout: whole, vertex: {module: lit, entryPoint: 'vsUnder'}, fragment: {module: lit, entryPoint: 'fsUnder', targets: [{format: HDR, blend: {color: {srcFactor: 'dst', dstFactor: 'zero'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}}}]}, primitive, depthStencil: {format: DEPTH, depthWriteEnabled: false, depthCompare: 'greater'}, multisample});
    this.sky = buffer(this.table.byteLength, B.STORAGE); this.plan = buffer(48, B.UNIFORM);  }

  // The two finest levels of a head, from its maps.
  private async head(k: number) {
    const r = await fetch(Folk.dir() + 'heads/' + this.meta.heads.names[k] + '.bin'); if (!r.ok) throw Error('Folk: no head ' + this.meta.heads.names[k]); const b = await r.arrayBuffer(), h = new Uint32Array(b, 0, 8), scale = new Float32Array(b, 32, 1)[0], flat = (from: number, n: number) => new Response(new Blob([new Uint8Array(b, from, n)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    const [grid, labels, picture] = await Promise.all([flat(36, h[5]), flat(36 + h[5], h[6]), createImageBitmap(new Blob([new Uint8Array(b, 36 + h[5] + h[6], h[7])], {type: 'image/webp'}), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'})]); return {h: [...h], scale, grid: Float32Array.from(new Uint16Array(grid), v => v * 6e-6), labels, picture};
  }
  private make_(m: Awaited<ReturnType<Folk['head']>>, start: number, [w, h, wide, least, most]: number[], first: GPUTexture | null) {
    const d = this.d, B = GPUBufferUsage, u = new ArrayBuffer(32); new Uint32Array(u).set([w, h, start, m.h[4]]); new Float32Array(u).set([m.scale, wide, least, most], 4); const some = [this.buffer(32, B.UNIFORM, u), this.buffer(m.grid.byteLength, B.STORAGE, m.grid), this.buffer(m.labels.byteLength, B.STORAGE, m.labels)];
    const t = first ?? d.createTexture({size: [m.picture.width, m.picture.height], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT}); if (!first) d.queue.copyExternalImageToTexture({source: m.picture}, {texture: t}, [m.picture.width, m.picture.height]);
    const key = m.h.slice(0, 4).join(), pipe = this.sizes.get(key) ?? d.createComputePipeline({layout: 'auto', compute: {module: this.headModule ??= d.createShaderModule({code: headCode}), entryPoint: 'main', constants: {GW: m.h[0], GH: m.h[1], LW: m.h[2], LH: m.h[3]}}}); this.sizes.set(key, pipe);
    const e = d.createCommandEncoder(), c = e.beginComputePass(); c.setPipeline(pipe); c.setBindGroup(0, d.createBindGroup({layout: pipe.getBindGroupLayout(0), entries: [...some.map((buffer, binding) => ({binding, resource: {buffer}})), {binding: 3, resource: t.createView()}, {binding: 4, resource: this.smp}, {binding: 5, resource: {buffer: this.geometry}}]})); c.dispatchWorkgroups(Math.ceil(w / 16), Math.ceil(h / 16)); c.end(); d.queue.submit([e.finish()]); some.forEach(q => q.destroy()); return t;
  }
  private sizes = new Map<string, GPUComputePipeline>(); private headModule?: GPUShaderModule;
  // On-demand Range-streaming for coarse/mid bodies, heads, hats, arms, poses, and covers.
  private fetchSpan(url: string, start: number, end: number, buf: GPUBuffer, dstOff: number, done: () => void, clean: () => void, isPatches = false) {
    this.streamInFlight++; this.loading++;
    const p = isPatches ? Folk.rangePatches(start, end) : Folk.range(url, start, end);
    this.await_(p.then(b => { this.d.queue.writeBuffer(buf, dstOff, b); done(); }).catch(e => console.error(e)).finally(() => { clean(); this.streamInFlight--; this.loading--; }));
  }
  private fetchBodyCoarse(k: number) {
    if (this.bodyCoarseReady.has(k) || this.bodyCoarseComing.has(k) || this.streamInFlight >= 10) return;
    const lv = this.meta.bodies[k].levels, s = lv[3][0] * 32, e = (lv[4][0] + lv[4][1]) * 32;
    this.bodyCoarseComing.add(k);
    this.fetchSpan('', s, e, this.geometry, s, () => this.bodyCoarseReady.add(k), () => this.bodyCoarseComing.delete(k), true);
  }
  private fetchBodyMid(k: number) {
    if (this.bodyMidReady.has(k) || this.bodyMidComing.has(k) || this.streamInFlight >= 10) return;
    const lv = this.meta.bodies[k].levels, s = lv[1][0] * 32, e = (lv[2][0] + lv[2][1]) * 32;
    this.bodyMidComing.add(k);
    this.fetchSpan('', s, e, this.geometry, s, () => this.bodyMidReady.add(k), () => this.bodyMidComing.delete(k), true);
  }
  private fetchHeadCoarse(k: number) {
    if (this.headCoarseReady.has(k) || this.headCoarseComing.has(k) || this.streamInFlight >= 10) return;
    const H = this.meta.heads, s = (H.first + k * H.stride) * 32, e = s + H.stride * 32;
    this.headCoarseComing.add(k);
    this.fetchSpan('', s, e, this.geometry, s, () => this.headCoarseReady.add(k), () => this.headCoarseComing.delete(k), true);
  }
  private fetchHat(hat: number) {
    if (this.hatReady.has(hat) || this.hatComing.has(hat) || this.streamInFlight >= 10) return;
    const lv = this.meta.hats[hat - 1].levels, s = lv[0][0] * 32, e = (lv[4][0] + lv[4][1]) * 32;
    this.hatComing.add(hat);
    this.fetchSpan('', s, e, this.geometry, s, () => this.hatReady.add(hat), () => this.hatComing.delete(hat), true);
  }
  private fetchPose(clip: Range) {
    const key = clip[0];
    if (this.poseReady.has(key) || this.poseComing.has(key) || this.streamInFlight >= 10) return;
    const s = clip[0] * 16, e = (clip[0] + 3 * clip[1] * JOINTS) * 16;
    this.poseComing.add(key);
    this.fetchSpan(Folk.dir() + 'poses.bin?v=1', s, e, this.workBuf, s, () => this.poseReady.add(key), () => this.poseComing.delete(key));
  }
  private fetchArms(who: number) {
    if (this.armReady.has(who) || this.armComing.has(who) || this.streamInFlight >= 10) return;
    const u = this.armsHeader, spans: [number, number][] = [];
    for (let pair = 0; pair < 4; pair++) {
      const o = (who + 64 * pair) * 4, x = u[o], y = u[o + 1];
      if (y > 0) { const K = Math.min(y, 64), perArm = 2 * 896 + 3 * K + Math.floor(K * 896 / 2), cnt = pair < 2 ? 2 : 1; spans.push([x * 16, (x + perArm * cnt) * 16]); }
    }
    if (!spans.length) { this.armReady.add(who); return; }
    this.armComing.add(who); this.streamInFlight++; this.loading++;
    const url = Folk.dir() + 'arms.bin?v=1', buf = this.sleeves![0];
    this.await_(Promise.all(spans.map(([s, e]) => Folk.range(url, s, e).then(b => this.d.queue.writeBuffer(buf, s, b)))).then(() => { this.armReady.add(who); }).catch(e => console.error(e)).finally(() => { this.armComing.delete(who); this.streamInFlight--; this.loading--; }));
  }
  private fetchCover(c: Cover) {
    const key = c.levels[0][0];
    if (this.coverReady.has(key) || this.coverComing.has(key) || this.streamInFlight >= 10) return;
    const s = c.levels[0][0] * 32, last = c.levels[c.levels.length - 1], e = (last[0] + last[1]) * 32;
    this.coverComing.add(key);
    this.fetchSpan(Folk.dir() + 'covers/covers.bin?v=1', s, e, this.geometry, this.atC * 32 + s, () => this.coverReady.add(key), () => this.coverComing.delete(key));
  }
  // Ask for what is missing of whoever is close; a few at a time.
  private fetchHead(k: number, fine: boolean) {
    const S = fine ? this.heads0 : this.heads1, key = (fine ? 'f' : 'n') + k; if (S.of.has(k) || S.coming.has(k) || this.loading > 10) return; S.coming.add(k); this.loading++;
    this.await_(this.head(k).then(m => { const s = S.take(k, this.tick); if (s < 0) return; this.make_(m, (fine ? this.at0 + s * HEAD0 : this.at1 + s * HEAD1), fine ? FINE : NEXT, null).destroy(); m.picture.close(); this.ready_.add(key); }).catch(e => console.error(e)).finally(() => { S.coming.delete(k); this.loading--; }));
  }
  private fetchBody(k: number) {
    const S = this.bodies0; if (S.of.has(k) || S.coming.has(k) || S.coming.size > 1) return; S.coming.add(k); this.loading++;
    this.await_(fetch(Folk.dir() + 'near/' + this.meta.bodies[k].name + '.bin').then(r => r.arrayBuffer()).then(b => { const s = S.take(k, this.tick); if (s >= 0) this.d.queue.writeBuffer(this.geometry, (this.atB + s * ROOM0) * 32, b); }).catch(e => console.error(e)).finally(() => { S.coming.delete(k); this.loading--; }));
  }
  coming = new Set<Promise<void>>(); private await_(p: Promise<void>) { this.coming.add(p); void p.then(() => this.coming.delete(p)); }

  // Whether any of him can be seen from the eye, the card is asked: a box round everybody who is before the eye is held
  // against the finished depth of the picture, and the answer is there two or three pictures later. Walls, doors as they
  // stand and other people hide him; panes do not. Rays through solid.ts took 1 ms each, and it takes thousands.
  private quests() {
    const d = this.d, B = GPUBufferUsage, layout = d.createBindGroupLayout({entries: [{binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {}}, {binding: 1, visibility: GPUShaderStage.VERTEX, buffer: {type: 'read-only-storage'}}]}), view = this.buffer(64, B.UNIFORM), boxes = this.buffer(ASKED * 32, B.STORAGE), code = `
      struct Box { at: vec4f, size: vec4f }; @group(0) @binding(0) var<uniform> m: mat4x4f; @group(0) @binding(1) var<storage, read> boxes: array<Box>;
      @vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> @builtin(position) vec4f {
        let b = boxes[k]; let c = array<u32, 36>(0,1,3, 0,3,2, 4,6,7, 4,7,5, 0,4,5, 0,5,1, 2,3,7, 2,7,6, 0,2,6, 0,6,4, 1,5,7, 1,7,3)[i]; let q = (vec3f(f32(c & 1u), f32((c >> 1u) & 1u), f32(c >> 2u)) * 2.0 - 1.0) * b.size.xyz; let s = sin(b.at.w); let o = cos(b.at.w);
        return m * vec4f(b.at.xyz + vec3f(q.x * o - q.y * s, q.x * s + q.y * o, q.z), 1.0); }`;
    const pipe = d.createRenderPipeline({layout: d.createPipelineLayout({bindGroupLayouts: [layout]}), vertex: {module: d.createShaderModule({code}), entryPoint: 'vs'}, primitive: {topology: 'triangle-list'}, depthStencil: {format: DEPTH, depthWriteEnabled: false, depthCompare: 'greater'}, multisample: {count: 4}});
    this.quest = {pipe, view, boxes, bind: this.use(layout, [view, boxes]), data: new Float32Array(ASKED * 8), set: d.createQuerySet({type: 'occlusion', count: ASKED}), told: d.createBuffer({size: ASKED * 8, usage: B.QUERY_RESOLVE | B.COPY_SRC}), free: Array.from({length: 4}, () => d.createBuffer({size: ASKED * 8, usage: B.COPY_DST | B.MAP_READ}))};
  }
  /** Once the ship and everybody in it are drawn: `depth` is what the picture has, `m` the way from the ship into it. */
  ask(enc: GPUCommandEncoder, depth: GPUTextureView, m: Float32Array) {
    const a = this.asking, Q = this.quest, own = a?.k === this.known[0]; this.asking = null; if (!a?.souls.length || !own && !Q.free.length) return; const n = a.souls.length, back = Q.free.pop() ?? this.d.createBuffer({size: ASKED * 8, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ});
    this.d.queue.writeBuffer(Q.view, 0, m as Float32Array<ArrayBuffer>); this.d.queue.writeBuffer(Q.boxes, 0, Q.data as Float32Array<ArrayBuffer>, 0, n * 8);
    const p = enc.beginRenderPass({colorAttachments: [], depthStencilAttachment: {view: depth, depthReadOnly: true}, occlusionQuerySet: Q.set}); p.setPipeline(Q.pipe); p.setBindGroup(0, Q.bind); for (let i = 0; i < n; i++) { p.beginOcclusionQuery(i); p.draw(36, 1, 0, i); p.endOcclusionQuery(); } p.end();
    enc.resolveQuerySet(Q.set, 0, n, Q.told, 0); enc.copyBufferToBuffer(Q.told, 0, back, 0, n * 8);
    // The picture is sent off before this turn of the page ends; only then may the answer be asked for.
    const answer = Promise.resolve().then(() => back.mapAsync(GPUMapMode.READ, 0, n * 8)).then(() => { const u = new Uint32Array(back.getMappedRange(0, n * 8)); for (let i = 0; i < n; i++) if (u[i * 2] || u[i * 2 + 1]) a.k.seen.set(a.souls[i], a.turn); a.k.asked = Math.max(a.k.asked, a.turn); back.unmap(); Q.free.push(back); }).catch(e => console.error(e)); if (own) this.heard = answer;
  }

  prepare(...[enc, cam, W, H, up, sun]: Parameters<People['prepare']>): boolean {
    const began = performance.now(), d = this.d, M = this.meta, list = this.list, V = cam.view, P = cam.proj, f = P[5] * H / 2, e = [...cam.eye] as V3, t = ++this.tick; let jobs = 0; this.seen = 0; this.splats = 0;
    const ax = 1 / P[0], ay = 1 / P[5], near = this.near = [] as {s: Soul; z: number}[], ask: {s: Soul; z: number}[] = [];
    for (const s of this.now) {
      const [x, y, zz] = s.at, z = zz + (s.lying ? .1 : .95), u = V[0] * x + V[4] * y + V[8] * z + V[12], v = V[1] * x + V[5] * y + V[9] * z + V[13], w = -(V[2] * x + V[6] * y + V[10] * z + V[14]);
      if (w < -1.2 || w > FAR || Math.abs(u + P[8] * ax * w) > (w + 1.3) * ax + 1.3 || Math.abs(v + P[9] * ay * w) > (w + 1.3) * ay + 1.3) continue; ask.push({s, z: w});
    }
    ask.sort((a, b) => a.z - b.z); 
    // Drawn is whoever was seen in one of the last answers, or stands so close that a box round him would hold the eye. The boxes of the near are
    // larger than they are, so that he who comes into sight round a corner is known before.
    const K = this.known[this.still ? 0 : 1], box = this.quest.data, far = Math.hypot(...e.map((v, i) => v - K.eye[i])) > 6; K.eye = e; K.turn++; if (far) K.seen.clear(); let n_ = 0; const souls: Soul[] = [];
    for (const q of ask) {
      const s = q.s, away = Math.hypot(s.at[0] - e[0], s.at[1] - e[1], s.at[2] + (s.lying ? 0 : .9) - e[2]), close = away < 1.7; if ((close || (K.seen.get(s) ?? -1e9) >= K.asked - 4) && near.length < MOST) near.push(q); if (close || n_ >= ASKED) continue;
      const more = away < 7 ? .15 : .02, sits = !s.lying && s.high === 1.25, ahead = sits ? .2 : 0, tall = s.lying ? .65 : sits ? 1.4 : 1.95 * s.tall, o = n_++ * 8; souls.push(s);
      box[o] = s.at[0] + ahead * Math.cos(s.face); box[o + 1] = s.at[1] + ahead * Math.sin(s.face); box[o + 2] = s.at[2] + tall / 2 - (s.lying ? .15 : 0); box[o + 3] = s.face; box[o + 4] = (s.lying ? 1 : sits ? .5 : .4) * s.tall + more; box[o + 5] = .36 + more; box[o + 6] = tall / 2 + more * .5; box[o + 7] = 0;
    }
    this.asking = {k: K, souls, turn: K.turn};
    // The finest patches within 3 m, then by how large one is in the picture. If that is more than there is room for, all of them coarser.
    const level = (z: number, by: number, i: number) => Math.max(z > 3 * f / 935 || i >= fines ? 1 : 0, Math.min(4, Math.max(0, Math.floor(Math.log2(Math.max(z, .1) * by / (f * .005)))))), heads = M.heads, coarse = [0, heads.counts[0], heads.counts[0] + heads.counts[1]];
    const headAt = (k: number, l: number): Range => { if (l === 0) { const s = this.heads0.has(k, t); if (s !== undefined && this.ready_.has('f' + k)) return [this.at0 + s * HEAD0, HEAD0]; l = 1; } if (l === 1) { const s = this.heads1.has(k, t); if (s !== undefined && this.ready_.has('n' + k)) return [this.at1 + s * HEAD1, HEAD1]; l = 2; } return [heads.first + k * heads.stride + coarse[l - 2], heads.counts[l - 2]]; };
    const bodyAt = (k: number, l: number): Range => { if (l === 0) { const s = this.bodies0.has(k, t); if (s !== undefined) return [this.atB + s * ROOM0, M.bodies[k].levels[0][1]]; l = 1; } return M.bodies[k].levels[l]; };
    // In a crowd first fewer have the finest, and only then are all of them coarser. Half of what goes in turns away from the eye and is not laid.
    let by = 1, fines = 6; for (const [n, k] of [[6, 1], [4, 1], [2, 1], [1, 1], [1, 1.4], [1, 2], [0, 2.8], [0, 4], [0, 5.6], [0, 8], [0, 16]]) { fines = n; by = k; let all = 0; near.forEach(({s, z}, i) => { const l = level(z, by, i); all += M.bodies[s.body].levels[l][1] + [HEAD0, HEAD1, ...heads.counts][l] + (s.hat ? M.hats[s.hat - 1].levels[l][1] : 0) + (s.cover ? s.cover.levels[l][1] : 0); }); if (all < EYE_IN) break; }
    const bodies = new Set<number>(); let fine = 0; this.wanting = 0;
    const ready: {s: Soul; z: number; l: number}[] = [];
    near.forEach(({s, z}, id) => {
      const l = level(z, by, id);
      const hasArm = this.armReady.has(s.body); if (!hasArm) { this.fetchArms(s.body); this.wanting++; }
      const hasPose = this.poseReady.has(s.clip[0]); if (!hasPose) { this.fetchPose(s.clip); this.wanting++; }
      const hasBodyC = this.bodyCoarseReady.has(s.body); if (!hasBodyC) { this.fetchBodyCoarse(s.body); this.wanting++; }
      const hasHeadC = this.headCoarseReady.has(s.head); if (!hasHeadC) { this.fetchHeadCoarse(s.head); this.wanting++; }
      if (l <= 2 && !this.bodyMidReady.has(s.body)) { this.fetchBodyMid(s.body); this.wanting++; }
      if (s.hat && !this.hatReady.has(s.hat)) { this.fetchHat(s.hat); this.wanting++; }
      if (s.cover && !this.coverReady.has(s.cover.levels[0][0])) { this.fetchCover(s.cover); this.wanting++; }
      if (!hasArm || !hasPose || !hasBodyC || !hasHeadC) return;
      if (l === 0 && (bodies.has(s.body) || bodies.size < BODIES0)) { bodies.add(s.body); this.fetchBody(s.body); if (!this.bodies0.of.has(s.body)) this.wanting++; }
      if (l === 0 && fine++ < SLOTS0) { this.fetchHead(s.head, true); if (!this.ready_.has('f' + s.head) || !this.heads0.of.has(s.head)) this.wanting++; }
      if (l < 2) { this.fetchHead(s.head, false); if (!this.heads1.of.has(s.head)) this.wanting++; }
      ready.push({s, z, l: l <= 2 && !this.bodyMidReady.has(s.body) ? 3 : l});
    });
    const putReady = (id: number, body: number, part: number, look: number, [first, n]: Range) => { for (let k = 0; k < n && jobs < JOBS; k += BLOCK) { const o = jobs++ * 4; list[o] = id | body << 16 | part << 24; list[o + 1] = first + k; list[o + 2] = first + n; list[o + 3] = part === 1 && !ready[id].s.hat ? (look | 0x80000000) >>> 0 : look; } this.splats += n; };
    ready.forEach(({s, l}, id) => {
      putReady(id, s.body, 0, s.look, bodyAt(s.body, l));
      putReady(id, s.body, 1, s.look, headAt(s.head, l));
      if (s.hat && this.hatReady.has(s.hat)) putReady(id, s.body, 2, s.look, M.hats[s.hat - 1].levels[l]);
      if (s.cover && this.coverReady.has(s.cover.levels[0][0])) { const [a, n] = s.cover.levels[l]; putReady(id, s.body, 3, s.look | s.bed << 28, [this.atC + a, n]); }
      this.seen++;
      const o = id * ROW, m = s.clip[1], g = this.data; g.fill(0, o, o + ROW); g.set([...s.at, s.face], o); g[o + 16] = s.body; g.set([s.clip[0], ((this.clock * M.fps + s.phase * m) % m + m) % m, m, s.lying ? 1 : 0], o + 20); if (s.cover) g.set([s.cover.edge + .05, s.boards], o + 28);
      const w = id * WORDS, F = new Float32Array(this.table.buffer); this.table.set(s.light, w); this.table[w + 14] = s.within ? 1 : 0; F.set([s.at[0], s.at[1], s.at[2], s.shade], w + 16);
    });
    if (this.still) this.pictured = {seen: ready.length, splats: this.splats, fines, by, near: ready.slice(0, 6).map(q => q.s.id)};
    const eyeJobs = jobs; if (sun) ready.forEach(({s}, id) => { if (s.within || Math.hypot(...s.at.map((v, i) => v - sun.at[i])) > sun.wide + 6) return; putReady(id, s.body, 0, s.look, M.bodies[s.body].levels[SHADE]); putReady(id, s.body, 1, s.look, headAt(s.head, SHADE)); });
    if (!jobs) { if (sun) enc.copyTextureToTexture({texture: sun.map}, {texture: this.shades(sun.map)}, [sun.map.width, sun.map.height]); this.ms = performance.now() - began; return false; }
    const n = ready.length, Q = d.queue, eye = (i: number, view: Float32Array, lens: number[], size: number[], room: number[], push: number[]) => { const u = new Float32Array(36); u.set(view, 0); u.set(lens, 16); u.set(size, 20); new Uint32Array(u.buffer).set(room, 24); u.set(push, 28); Q.writeBuffer(this.eyes[i], 0, u); Q.writeBuffer(this.args[i], 0, new Uint32Array([0, 1, 0, 0])); };
    Q.writeBuffer(this.rows, 0, this.data, 0, n * ROW); Q.writeBuffer(this.sky, 0, this.table, 0, n * WORDS); Q.writeBuffer(this.jobs, 0, list as any, 0, jobs * 4); Q.writeBuffer(this.common, 0, new Float32Array([up[0], up[1], 0, 0])); Q.writeBuffer(this.common, 16, new Uint32Array([n])); Q.writeBuffer(this.plan, 0, new Float32Array([W, H, cam.near ?? .05, 0]));
    eye(0, V, [P[0], P[5], P[8], P[9]], [W, H, f, 0], [EYE_ROOM, 1, 0, eyeJobs], [this.clock % 4096, 0, 0, 0]); if (sun) { const S = sun.map.width; eye(1, sun.m, [1, 1, 0, 0], [S, S, 1, 1], [SUN_ROOM, 0, eyeJobs, jobs - eyeJobs], [-1, 0, .03 / sun.deep, S / 2 / sun.wide]); }
    const c = enc.beginComputePass(); c.setPipeline(this.pose); c.setBindGroup(0, this.bindPose); c.dispatchWorkgroups(n); c.setBindGroup(0, this.bindArms); this.arms!.forEach((q, i) => { c.setPipeline(q); c.dispatchWorkgroups(n, i ? 4 : 2); });
    const run = (i: number, m: number) => { if (!m) return; c.setBindGroup(0, this.bindLay[i]); c.setPipeline(this.lay); if (m <= 16384) c.dispatchWorkgroups(m); else c.dispatchWorkgroups(16384, Math.ceil(m / 16384)); c.setPipeline(this.close); c.dispatchWorkgroups(1); }; run(0, eyeJobs); if (sun) run(1, jobs - eyeJobs); c.end();
    if (sun) { const map = this.shades(sun.map); enc.copyTextureToTexture({texture: sun.map}, {texture: map}, [sun.map.width, sun.map.height]); if (jobs > eyeJobs) { const p = enc.beginRenderPass({colorAttachments: [], depthStencilAttachment: {view: map.createView(), depthLoadOp: 'load', depthStoreOp: 'store'}}); p.setPipeline(this.shade); p.setBindGroup(0, this.none); p.setBindGroup(1, this.bindSplat[1]); p.drawIndirect(this.args[1], 0); p.end(); } }
    const T = this.sized(W, H), depth = T.depth.createView(); let p = enc.beginRenderPass({colorAttachments: [{view: this.who!.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0]}], depthStencilAttachment: {view: depth, depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store'}}); p.setPipeline(this.frontWho); p.setBindGroup(0, this.none); p.setBindGroup(1, this.bindSplat[0]); p.drawIndirect(this.args[0], 0); p.end();
    p = enc.beginRenderPass({colorAttachments: [T.colour, T.way].map(q => ({view: q.createView(), loadOp: 'clear' as const, storeOp: 'store' as const, clearValue: [0, 0, 0, 0]})), depthStencilAttachment: {view: depth, depthReadOnly: true}}); p.setPipeline(this.mix); p.setBindGroup(0, this.none); p.setBindGroup(1, T.mix); p.drawIndirect(this.args[0], 0); p.end();
    this.ms = performance.now() - began; return eyeJobs > 0;
  }
  protected sized(w: number, h: number) {
    if (this.t?.w !== w || this.t.h !== h) { this.who?.destroy(); this.who = this.d.createTexture({size: [w, h], format: 'r32uint', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING}); this.more = [{binding: 5, resource: this.who.createView()}]; } return super.sized(w, h);
  }
  draw(p: GPURenderPassEncoder, a: GPUBindGroup, b: GPUBindGroup) { p.setPipeline(this.under); p.setBindGroup(0, a); p.setBindGroup(1, b); p.setBindGroup(2, this.t!.light); p.draw(6, this.seen); super.draw(p, a, b); }
}
