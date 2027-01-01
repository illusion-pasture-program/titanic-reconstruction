// WebGPU renderer for the fresh build. Reads the ship package and draws it
// from a camera. It holds no knowledge of the ship itself.
import sceneCode from './scene.wgsl?raw';
import {farSeen} from './afar';
import glassCode from './glass.wgsl?raw';
import {Forms, type Memory, decked, present, shut, inReach, MOST, type Closed, type Run} from './forms';
import postCode from './post.wgsl?raw';
import {Solid, type Hit} from './solid';
import {Doors, type Leaf, type Way} from './doors';
import {Works} from './works';
import {Flood} from './flood';
import {Plume, type Wires} from './plume';
import {Wake} from './wake';
import {Berg} from './berg';
import {DeckIce} from './deck-ice';
import {turnedAt} from '../ship/berg-way.mjs';
import {Cloth} from './cloth';
import {People} from './people'; import {Folk} from './folk'; import {Crew, readied} from './crew'; import {Bodies} from './bodies'; // people: and those of the boiler room
import {wash} from './wash';
import {way} from './way';
import * as heat from './heat';
import * as bergWay from '../ship/berg-way.mjs';
import {rideAt, seaFrom, swellNow, overSea, STILL, DRY, MID, type Pose, type Ride} from './motion';
import {SIDE, sideCamera} from './sides';
import {AT, HANDS, SMALL, choose, everyRoom, inLine, keeper, reachOf, roomAt, write as writeMirrors} from './mirror';
import {sheetOf, packedOf, layers, BIG, type Sheet, type Packed} from './sheets';
import type {Ladder} from './walker';
import {Moods, boxRooms, moodFrom, type Mood} from './moods';
import {starTable, skyTurn, sunAt} from './stars';
import {nearest, readTable} from './lamps';
import {Lanterns, type Lantern} from './lanterns';
import {Airs, shares, worthOf} from './air-lamps';
import {HAZE, LAMPS} from '../ship/daylight.mjs';
import {invertMat4, multiplyMat4, orthoZO, lookAtZUp, type Vec3} from '../../src/engine/math';
import {StreamManager, SHIP_POOL_VERTS, SHIP_POOL_INDICES, KIND_POOL_VERTS, KIND_POOL_INDICES, gunzip, decodeCell, decodeTexLow, type DrawItem, type StreamCell, type StreamManifest, type LowTexRecord} from './stream';

export interface Box { lo: Vec3; hi: Vec3 }
// `glass`: laid over what is behind it, last. `as`: glass one looks into, which
// has pipes of its own (glass.wgsl); of these only the blown is laid over.
export type Clear = 'cut' | 'bead' | 'blown' | 'silk' | 'coal' | 'flame' | 'wire'; // passes.mjs says what each is
export interface Group extends Box { out: boolean; byDay?: boolean /* flags: taken in at sunset */; glass: boolean; as?: Clear; from: number; count: number }
export interface Stand extends Box { kind: string; out: boolean; first: number; count: number }
export interface Part { id: string; name: string; parent: string | null; material: string; evidence: string; status: string; ship: string; note?: string; region: string; index: number }
// `forms`: other kinds of the list that stand for this one when it is larger or
// smaller on the screen than so many pixels.
export interface Kind extends Box { part: number; sweep?: Box /* on all its ways, for a machine */; ranges: {glass: boolean; as?: Clear; from: number; count: number}[]; forms?: {near?: {kind: string; px: number}; far?: {kind: string; px: number}} }
export interface View { name: string; group?: string; region?: string; eye: Vec3; forward?: Vec3; up?: Vec3; target?: Vec3; fov?: number; focal?: number; past?: number; section?: number /* how far from the eye she is cut open */; size?: number[]; crop?: number[]; sun?: Vec3; exposure?: number; day?: number; lamp?: number; grey?: boolean; contrast?: number; haze?: number; grade?: number; mood?: string; night?: number /* seconds since she struck */; knots?: number /* the way she makes, by day */; clock?: number /* seconds on the clock of the sea */; works?: [string, string, number] /* machines of this name, at this place of this drive */; hand?: string /* a lamp of trades/hold-lamps.mjs that burns in it */ }
export interface Probe extends Box { probe: Vec3 }
export interface Room extends Box { id: string; d: string; name: string; purpose: string; ring: [number, number][]; at: Vec3; eye: Vec3; target: Vec3; shaft?: boolean }
export interface Package {
  vertices: number; indices: number; stride: number; groups: Group[]; textures: string[]; materials: any[]; parts: Part[];
  kinds: {vertices: number; indices: number; list: Record<string, Kind>; parts: Part[]}; stands: Stand[]; placed: number; ends?: boolean;
  lamps: {p: Vec3; color: Vec3; power: number; hand?: {id: string; name: string; at: Vec3; lo: Vec3; hi: Vec3; back: number}}[]; daylight: Record<string, Vec3>; stuart: any; views: Record<string, View>;
  probes: Record<string, Probe>; weather?: number[]; shut?: Closed[]; rooms?: Room[]; plans?: Record<string, any>; leaves?: [Leaf[], Leaf[]]; ways?: Way[]; ladders?: Ladder[];
}
export interface Look { exposure: number; auto: boolean; day: number; lamp: number; grey: boolean; contrast: number; haze: number; shade: number; glow: number; grade: number /* 0 plain, 1 the light and grade of the film; grey turns it off */; mood: string /* a place of moods.ts to take instead of where the eye is */; sun?: Vec3 | null /* where it stood for a photograph, instead of the sun of the pack */ }
export interface Camera { eye: Vec3; view: Float32Array; proj: Float32Array; focal: number; near?: number; still?: boolean /* a photographer's: her flags hang as his picture has them */; open?: boolean /* she is cut open: all that is nearer than `near` is left away, and what lay behind it is drawn */ }

const HDR: GPUTextureFormat = 'rgba16float', DEPTH: GPUTextureFormat = 'depth32float', SHADOW = 4096, PROBE = 512, NEAR = .05;
const FAR_R = 138, NEAR_R = 26, SPOT = 80, ENDS = 40;
const norm = (a: Vec3): Vec3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const inside = (b: Box, p: Vec3, by = 0) => p.every((v, i) => v > b.lo[i] - by && v < b.hi[i] + by);
const away = (b: Box, p: Vec3) => Math.hypot(...p.map((v, i) => Math.max(b.lo[i] - v, 0, v - b.hi[i])));

export function viewMatrix(eye: Vec3, forward: Vec3, up: Vec3): Float32Array {
  const f = norm(forward), r = norm(cross(f, up)), u = cross(r, f), m = new Float32Array(16);
  [r, u, [-f[0], -f[1], -f[2]] as Vec3].forEach((a, i) => { m[i] = a[0]; m[4 + i] = a[1]; m[8 + i] = a[2]; m[12 + i] = -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]); });
  m[15] = 1;
  return m;
}
// Depth runs from 1 at the near plane to 0 at infinity, which keeps thin
// parts apart at two hundred metres. l, r, b, t are at distance 1.
export function lens(l: number, r: number, b: number, t: number, near = NEAR): Float32Array {
  const m = new Float32Array(16);
  m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[8] = (r + l) / (r - l); m[9] = (t + b) / (t - b); m[11] = -1; m[14] = near;
  return m;
}
export function cameraFor(v: View, w: number, h: number): Camera {
  const forward = v.forward ?? norm([v.target![0] - v.eye[0], v.target![1] - v.eye[1], v.target![2] - v.eye[2]]);
  const view = viewMatrix(v.eye, forward, v.up ?? [0, 0, 1]);
  if (v.focal && v.size) {
    const [W, H] = v.size, [x, y, cw, ch] = v.crop ?? [0, 0, W, H];
    // `past`: draw nothing nearer than this, for a photographer who stood where ours has a wall.
    const near = Math.max(NEAR, v.past ?? 0);
    return {eye: v.eye, view, proj: lens((x - W / 2) / v.focal, (x + cw - W / 2) / v.focal, (H / 2 - y - ch) / v.focal, (H / 2 - y) / v.focal, near), focal: v.focal * w / cw, near, still: true};
  }
  const t = Math.tan((v.fov ?? 60) * Math.PI / 360), a = t * w / h;
  // Cut open along a plane of her own: the picture lies parallel to that plane (`forward` square to it), and the lens is
  // shifted so that `target` still stands in the middle. So the cut stays where it is in her however she heels or trims.
  if (v.section && v.forward && v.target) {
    const d = v.target.map((q, i) => q - v.eye[i]), of = (k: number) => view[k] * d[0] + view[4 + k] * d[1] + view[8 + k] * d[2], x = of(0) / -of(2), y = of(1) / -of(2);
    return {eye: v.eye, view, proj: lens(x - a, x + a, y - t, y + t, v.section), focal: h / 2 / t, near: v.section, open: true};
  }
  if (v.section) return {eye: v.eye, view, proj: lens(-a, a, -t, t, v.section), focal: h / 2 / t, near: v.section, open: true};
  return {eye: v.eye, view, proj: lens(-a, a, -t, t), focal: h / 2 / t};
}

// Is a box in front of the eye? Tests its corners against each side.
function seen(m: Float32Array, b: Box, ortho = false) {
  let left = 0, right = 0, low = 0, high = 0, back = 0;
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? b.hi[0] : b.lo[0], y = i & 2 ? b.hi[1] : b.lo[1], z = i & 4 ? b.hi[2] : b.lo[2];
    const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = ortho ? 1 : m[3] * x + m[7] * y + m[11] * z + m[15];
    if (X < -W) left++; if (X > W) right++; if (Y < -W) low++; if (Y > W) high++; if (W < NEAR) back++;
  }
  return left < 8 && right < 8 && low < 8 && high < 8 && back < 8;
}
// Eye within the hull or a deckhouse, where the rest of the ship is hidden.
// A promenade under a deck is no room of the plan and no passage either: whoever
// sees far out to a quarter of the horizon stands in the open air.
// Twelve rays take 6 ms, so the answer is kept for each metre.
const airy = new Map<string, boolean>();
export const open = (solid: {cast: Solid['cast']}, p: Vec3) => {
  const k = p.map(Math.round).join(), had = airy.get(k); if (had !== undefined) return had;
  let far = 0; for (let i = 0; i < 12 && far < 3; i++) { const a = (i * 5 % 12 + .5) * Math.PI / 6; if (!solid.cast(p, [Math.cos(a), Math.sin(a), .02], 90)) far++; }
  if (airy.size > 4000) airy.clear(); airy.set(k, far >= 3); return far >= 3;
};
const aboard = (p: Vec3, weather?: number[]) => p[0] > -8 && p[0] < 258 && Math.abs(p[1]) < 14.4 && p[2] < (weather?.[Math.round((p[0] + 10) / 2)] ?? 19.8);

interface Draws { groups: DrawItem[]; stands: Stand[]; cells?: StreamCell[] }
interface Job { name: string; look: string; face: number; unit: number;cube: GPUTexture; depth: GPUTexture; near: Draws }
// Rooms close by get their reflections before one walks in. This many are kept.
const AHEAD = 12, KEPT = 14;

export class Renderer {
  device!: GPUDevice; context!: GPUCanvasContext; format!: GPUTextureFormat; pack!: Package;
  drowned = 0; // the fires forward of this x are out; 0: all of them burn
  look: Look = {exposure: 1, auto: true, day: 1, lamp: 1, grey: false, contrast: 1.06, haze: HAZE, shade: .8, glow: .05, grade: 0, mood: ''};
  // The unit a frame is drawn in. By day a room lit by lamps alone holds a ten
  // thousandth of the light on deck, too little for half floats and for what the
  // meter and the moods were set by. So everything is drawn times `unit`, and
  // the exposure is divided by it: 1 out of doors and by night, 1 / LAMPS where
  // only lamps shine. look.exposure is always counted from the open deck at noon.
  unit = 1; taken = {exposure: 1, mean: .5, unit: 1}; // of the last finished picture
  private taking = false; private sun: {dir: Vec3; left: number} = {dir: [0, 0, 1], left: 1};
  // The film's mood where the eye is, and what its lamps leave in the air.
  moods!: Moods; mood: Mood | null = null; private mean = .5; private lit = new Map<number, {now: number; want: number; from: Vec3}>(); private turn = 0; private frames = 0;
  // Where the packed surfaces lie. Empty: read the PNGs, to compare the two.
  static packed = '/fresh/tex/';
  blocks = false; // whether they were used
  // The night she sank, if it has been worked out for this package.
  flood: Flood | null = null; flooding = false;
  hasFlood = false; floodEnd = 0;
  stream: StreamManager | null = null;
  private basePath = ''; private floodPromise: Promise<void> | null = null; private clothPromise: Promise<void> | null = null; private wakePromise: Promise<void> | null = null; private wakeArgs: any = null;
  private matsBuf!: GPUBuffer; private matsData!: Float32Array;
  private texArrays!: {colours: GPUTexture; normals: GPUTexture; bigColours: GPUTexture; bigNormals: GPUTexture; slot: number[]; lowRecs: LowTexRecord[]};
  private sunFarStale = false; private streamEnvDirty = false; private streamEnvAt = 0;
  streamStats() { return this.stream ? this.stream.stats() : null; }
  async ensureMeta() { if (this.stream) await this.stream.ensureMeta(); }
  async ensureFlood() {
    if (this.flood || !this.hasFlood) return;
    if (!this.floodPromise) {
      const d = this.device;
      this.floodPromise = Promise.all([
        Flood.load(d, this.basePath, this.layouts, HDR).catch(e => { console.error(e); return null; }),
        Berg.load(d, this.layouts, HDR, DEPTH).catch(e => { console.error(e); return null; }),
        DeckIce.load(d, this.layouts, HDR, DEPTH).catch(e => { console.error(e); return null; }),
      ]).then(([flood, berg, deckIce]) => {
        this.flood = flood;
        this.berg = flood ? berg : null;
        this.deckIce = this.berg ? deckIce : null;
      });
    }
    return this.floodPromise;
  }
  // Smoke of her funnels and her steam: plume.ts. Off, nothing of it is made or drawn.
  ordered = 0; // knots she makes by day, for way.ts: the sea, the wake and the smoke
  // The people on her open decks: people.ts. Without them nothing of it is loaded or drawn.
  people: People | null = null; private peopled = false; // whether anybody is in this picture
  async crowd(count: number, pack: string) { this.people = await People.load(this.device, this.layouts, sceneCode, pack, count); this.people.on = true; }
  // Everybody aboard, each in his own room or at his work: folk.ts.
  async folk(say: (t: string) => void) { this.people = await Folk.folk(this.device, this.layouts, sceneCode, say); this.people.on = true; }
  static crewed = false; // people: the watch works in boiler room 6: crew.ts. To be said before start()
  static solidMen = false; // people: and is our own human, undressed grey bodies: bodies.ts
  async watch() { const s = (this.solid as any).ship; this.people = await (Renderer.solidMen ? Bodies : Crew).crew(this.device, this.layouts, sceneCode, this.pack as any, {vb: this.vb, lb: this.lb, f: s.f, u: s.u, i: s.i}); this.people.on = true; }
  flags: Cloth | null = null; // her flags in the wind of her way, by day: cloth.ts
  private lanterns: Lanterns | null = null; // masthead and side lights from afar: lanterns.ts
  berg: Berg | null = null;// the iceberg, a minute and a half before the blow and some minutes after: berg.ts
  deckIce: DeckIce | null = null; // what of it fell on her decks and stayed there: deck-ice.ts
  wake: Wake | null = null; private steaming = false; // her waves and foam: wake.ts. Whether she has way on in this picture
  smoke = false; plume: Plume | null = null; private clearSky!: GPUTextureView;
  private gas = false; private wiresIn: ((p: GPURenderPassEncoder) => void) | null = null; private wires!: Wires;
  private smoking() { return !this.smoke ? null : this.plume ??= new Plume(this.device, this.layouts, sceneCode, HDR, this.pack.lamps, (a, b) => { const v = b.map((q, i) => q - a[i]) as Vec3, l = Math.hypot(...v), h = this.solid.cast(a, v.map(q => q / l) as Vec3, l, true); return !h || h.t > l - .6; }, this.wires); }
  solid!: Solid; doors!: Doors; private swing!: GPUBuffer;
  works!: Works; private layoutSwing!: GPUBindGroupLayout; private bindSwing!: GPUBindGroup; private shaded = 0; // machines, and when their shadow was last drawn
  private ends!: Uint8Array; private eb!: GPUBuffer; private partEnds!: GPUBuffer; private changed = new Uint8Array(MOST * ENDS); // light at the far ends of long pieces
  forms!: Forms; private part!: GPUBuffer; // near and far forms, and the rows of those that change
  private pipes: Record<string, GPURenderPipeline> = {};
  private vb!: GPUBuffer; private lb!: GPUBuffer; private ib!: GPUBuffer; private kvb!: GPUBuffer; private klb!: GPUBuffer; private kib!: GPUBuffer; private sb!: GPUBuffer;
  private frame!: GPUBuffer; private postU!: GPUBuffer; private sunU!: GPUBuffer;
  private bind0!: GPUBindGroup; private bindSun!: GPUBindGroup[]; private bindRoom!: GPUBindGroup; private smp!: GPUSampler;
  private shadow!: GPUTexture; private shadowNear!: GPUTexture; private shadowRoom!: GPUTexture; private targets: any = null;
  private sunFar = new Float32Array(16); private sunNear = new Float32Array(16); private sunRoom = new Float32Array(16); private nearAt: Vec3 = [1e9, 0, 0];
  private cubes = new Map<string, {layer: number; look: string; unit: number}>(); private pictures!: GPUTexture; private rooms: string[] = []; private keep!: ReturnType<typeof keeper>; private second!: (last: {hdrLast: GPUTexture; depthLast: GPUTexture}, near?: GPUTexture, smoke?: GPUTextureView) => GPUBindGroup;
  private job: Job | null = null; latency = 0;
  waiting = 0; // pictures asked for and not yet finished
  queue = 1;   // the most that may wait: each one more is a frame of delay for the hand
  private layouts: GPUBindGroupLayout[] = []; private grid = {lo: [0, 0, 0] as Vec3, dim: [1, 1, 1], cell: 4};
  filming: number | null = null; // seconds between two pictures of a film: lamps and moods then come and go softly although each picture is drawn whole; null: a single picture
  stirring = false; // fire close by in the last picture
  shimmer = false; private hots: heat.Hot[] = []; // hot air at the open fire doors: heat.ts. The page asks for it, a film or a finished picture only if it says so
  time = 0; frameMs = 0; triangles = 0; private metering = false; private wanted = 1; private last = 0;

  async waitReady() { await this.device?.queue.onSubmittedWorkDone(); }

  async start(canvas: HTMLCanvasElement, base: string, say: (t: string) => void, initialHash = '', onProgress?: (frac: number, detail?: string) => void, isTitle = false) {
    this.basePath = base;
    const adapter = await navigator.gpu?.requestAdapter({powerPreference: 'high-performance'});
    if (!adapter) throw Error('This browser has no WebGPU');
    const max = Math.min(adapter.limits.maxBufferSize, 2 ** 31);
    const bc7 = !!Renderer.packed && adapter.features.has('texture-compression-bc');
    const d = this.device = await adapter.requestDevice({requiredFeatures: bc7 ? ['texture-compression-bc'] : [], requiredLimits: {maxBufferSize: max, maxStorageBufferBindingSize: Math.min(adapter.limits.maxStorageBufferBindingSize, max), maxTextureArrayLayers: 256, maxSampledTexturesPerShaderStage: Math.min(adapter.limits.maxSampledTexturesPerShaderStage, 20) /* folk.ts reads 17 */}});
    d.lost.then(i => console.error('GPU lost: ' + i.message));
    d.addEventListener('uncapturederror', e => console.error('GPU: ' + (e as GPUUncapturedErrorEvent).error.message));
    this.context = canvas.getContext('webgpu')!;
    this.format = navigator.gpu.getPreferredCanvasFormat();
    this.context.configure({device: d, format: this.format, alphaMode: 'opaque'});
    const tStart = performance.now();
    say('Reading the ship');

    // Check for streamed manifest (stream.json.gz) first; fall back to monolithic ship.json.
    let pack!: Package;
    let isStream = false;
    const streamRes = await fetch(base + 'stream.json.gz?' + Date.now());
    if (streamRes.ok && !streamRes.headers.get('content-type')?.includes('text/html')) {
      const buf = await new Response(streamRes.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      pack = this.pack = JSON.parse(new TextDecoder().decode(buf)) as Package;
      isStream = !!(pack as any).stream;
    } else {
      const shipRes = await fetch(base + 'ship.json?' + Date.now());
      if (!shipRes.ok) throw Error('ship.json is missing. Build the ship first.');
      pack = this.pack = await shipRes.json() as Package;
    }
    const tJson = performance.now();
    onProgress?.(0.12);
    const sm = isStream ? (pack as any).stream as StreamManifest : null;
    const ver = isStream ? `?v=${sm!.version}` : `?v=${pack.vertices}-${pack.indices}-${pack.placed}`;
    const file = async (n: string) => { const r = await fetch(base + n + ver); if (!r.ok) throw Error(`${n} is missing. Build the ship first.`); return r; };
    const none = Promise.resolve(new ArrayBuffer(0)), some = pack.placed > 0, bin = (n: string) => file(n).then(r => r.arrayBuffer());

    // Start shader compilation, binary fetches, AND texture fetches in parallel immediately.
    const checkTex = new URLSearchParams(location.search).has('checktex');
    type Picture = Sheet & {blob?: Blob; data?: ArrayBuffer; levels?: Packed['levels']};
    const loadTex = async <T extends Picture>(one: (file: string) => Promise<T>) => Promise.all(pack.textures.map(async name => {
      const [color, normal] = await Promise.all(['color', 'normal'].map(k => one(`${name}.${k}`))); return {name, color, normal};
    }));
    const blocks = async (file: string): Promise<Picture> => {
      const data = await fetch(`${Renderer.packed}${file}.bin`).then(r => r.ok ? r.arrayBuffer() : null);
      const p = data && packedOf(data);
      if (!p) throw Error(`${file} is not packed since it was drawn`);
      if (checkTex) {
        const png = await fetch(`/fresh/tex/${file}.png`, {method: 'HEAD'});
        if (png.ok && +(png.headers.get('content-length') ?? p.png) !== p.png) throw Error(`${file} is not packed since it was drawn`);
      }
      return {data: data!, ...p};
    };
    const plain = async (file: string): Promise<Picture> => {
      const r = await fetch(`${Renderer.packed || '/fresh/tex/'}${file}.png`); if (!r.ok) throw Error(`The surface ${file}.png is missing`);
      const blob = await r.blob(); return {blob, ...sheetOf(new Uint8Array(await blob.slice(0, 4096).arrayBuffer()))};
    };

    const useTexLow = isStream && bc7 && !!sm!.hasTexLow;
    const texLowP = useTexLow ? gunzip(base + 'tex-low.bin.gz' + ver).then(decodeTexLow) : Promise.resolve(null);
    const sheetsP = useTexLow ? Promise.resolve(null) : (bc7 ? loadTex(blocks).catch(e => { console.warn(`Surfaces take four times the memory: ${e.message}. Run node fresh/pack.mjs`); return loadTex(plain); }) : loadTex(plain));
    const endsP = isStream
      ? (some && pack.ends ? gunzip(base + 'ends.bin.gz' + ver) : Promise.resolve(new ArrayBuffer(pack.placed * ENDS)))
      : (some && pack.ends ? bin('ends.bin') : Promise.resolve(new ArrayBuffer(pack.placed * ENDS)));
    const lampsP = isStream
      ? (sm!.hasLamps ? gunzip(base + 'lamps.bin.gz' + ver).catch(() => null) : Promise.resolve(null))
      : fetch(base + 'lamps.bin' + ver).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
    const hullP = isStream
      ? (sm!.hasHull ? gunzip(base + 'hull.json.gz' + ver).then(b => JSON.parse(new TextDecoder().decode(b)) as number[]).catch(() => null) : Promise.resolve(null))
      : fetch(base + 'flood/hull.json' + ver).then(r => r.ok ? r.json() as Promise<number[]> : null).catch(() => null);
    const doorLitP = isStream ? gunzip(base + 'door-lit.bin.gz' + ver).catch(() => null) : Promise.resolve(null);
    const shellP = isStream ? gunzip(base + 'shell.bin.gz' + ver).then(decodeCell) : Promise.resolve(null);
    const binsP = isStream
      ? Promise.all([none, none, none, none, some ? gunzip(base + 'spots.bin.gz' + ver) : none])
      : Promise.all([bin('geometry.bin'), bin('light.bin'), some ? bin('kinds.bin') : none, some ? bin('kinds-light.bin') : none, some ? bin('spots.bin') : none]);

    // Compile WebGPU render pipelines asynchronously in parallel while the network downloads binaries & textures.
    const pipesP = this.makePipes();
    const tPipes = performance.now();

    const [[geo, light, kgeo, klight, spots], ends, looked, hullJson, doorLit, shellDec] = await Promise.all([binsP, endsP, lampsP, hullP, doorLitP, shellP]);
    await pipesP;
    const tBins = performance.now();
    onProgress?.(isStream ? 0.45 : 0.65);
    if (Renderer.crewed) await readied(pack as any, spots); // people: their furnaces stand open
    // Outline of the hull at every height. An older package has it at one.
    const line = (pack as any).waterline as number[] ?? [0, 0], outline = hullJson
      ?? Array.from({length: 69 * 280}, (_, i) => { const x = i % 280 / 5, k = Math.floor(x); return (line[k] ?? 0) + ((line[k + 1] ?? 0) - (line[k] ?? 0)) * (x - k); });
    this.moods = new Moods(pack.rooms?.length ? pack.rooms : boxRooms(pack.probes), p => aboard(p as Vec3, pack.weather) && !(p[2] > 17 && open(this.solid, p as Vec3)),
      p => p[2] < 28.6 /* over that hang only boats */ && !!this.solid.cast(p as Vec3, [0, 0, 1], 4));
    pack.probes = everyRoom(pack.probes, pack.rooms) as Record<string, Probe>;
    this.solid = new Solid(pack, geo, kgeo, spots); this.doors = new Doors(pack, spots, this.solid);
    if (isStream) {
      if (doorLit) this.doors.loadLit(doorLit);
      if (shellDec) this.solid.setShell(shellDec.verts, shellDec.indices, sm!.cells);
    } else {
      if (light.byteLength !== pack.vertices * 8) throw Error('The light does not belong to this geometry. Build again.');
      this.doors.lit(geo, light, pack.vertices, pack.stride);
    }
    this.works = new Works(pack, spots, this.doors); this.solid.carried = n => this.works.rows(n); // it lengthens the table of the doors
    const buffer = (data: ArrayBuffer | ArrayBufferView, usage: number) => {
      const b = d.createBuffer({size: Math.max(16, Math.ceil(data.byteLength / 4) * 4), usage: usage | GPUBufferUsage.COPY_DST});
      if (data.byteLength) d.queue.writeBuffer(b, 0, data as any);
      return b;
    };
    if (isStream) {
      const alloc = (bytes: number, usage: number) => d.createBuffer({size: Math.max(16, bytes), usage: usage | GPUBufferUsage.COPY_DST});
      this.vb = alloc(SHIP_POOL_VERTS * 32, GPUBufferUsage.VERTEX);
      this.ib = alloc(SHIP_POOL_INDICES * 4, GPUBufferUsage.INDEX);
      this.lb = alloc(SHIP_POOL_VERTS * 8, GPUBufferUsage.VERTEX);
      this.kvb = alloc(KIND_POOL_VERTS * 32, GPUBufferUsage.VERTEX);
      this.kib = alloc(KIND_POOL_INDICES * 4, GPUBufferUsage.INDEX);
      this.klb = alloc(KIND_POOL_VERTS * 8, GPUBufferUsage.VERTEX);
      if (shellDec && shellDec.nv > 0) {
        d.queue.writeBuffer(this.vb, 0, shellDec.verts as any);
        d.queue.writeBuffer(this.lb, 0, shellDec.lights as any);
        d.queue.writeBuffer(this.ib, 0, shellDec.indices as any);
      }
    } else {
      const vbytes = pack.vertices * pack.stride, kbytes = pack.kinds.vertices * pack.stride;
      this.vb = buffer(new Uint8Array(geo, 0, vbytes), GPUBufferUsage.VERTEX); this.ib = buffer(new Uint8Array(geo, vbytes), GPUBufferUsage.INDEX); this.lb = buffer(light, GPUBufferUsage.VERTEX);
      this.kvb = buffer(new Uint8Array(kgeo, 0, some ? kbytes : 0), GPUBufferUsage.VERTEX); this.kib = buffer(new Uint8Array(kgeo, some ? kbytes : 0), GPUBufferUsage.INDEX); this.klb = buffer(klight, GPUBufferUsage.VERTEX);
    }
    // Long pieces have light at both ends: fresh/ends.mjs. An older package has none, and nothing but zeros means so.
    if (ends.byteLength !== pack.placed * ENDS) throw Error('ends.bin does not belong to this ship. Build again.');
    this.ends = new Uint8Array(ends); this.eb = buffer(ends, GPUBufferUsage.VERTEX); this.partEnds = buffer(this.changed, GPUBufferUsage.VERTEX);
    this.hots = heat.hots(pack, new Float32Array(spots));
    this.sb = buffer(spots, GPUBufferUsage.VERTEX); { const t = new Float32Array(this.doors.table.length + MOST * 4); t.set(this.doors.table); this.swing = buffer(t, GPUBufferUsage.STORAGE); } // at its end a row for each thing that changes its form: vsPart in glass.wgsl
    this.forms = new Forms(pack, spots); this.forms.where = n => this.works.where(n); this.part = buffer(new Uint8Array(this.forms.changing.buffer), GPUBufferUsage.VERTEX);
    const kinds: Record<string, number> = {glass: 1, lead: 2, lamp: 3, coal: 3 /* with glow below 0 */, portOutside: 4, view: 5, cut: 6, bead: 7, blown: 8, flame: 9};
    const lamps = new Float32Array(Math.max(1, pack.lamps.length) * 8);
    // Which lamps a surface may shine from: lamps.ts. A package without that file draws as before.
    const table = looked && readTable(looked, pack.lamps) || nearest(pack.lamps); this.grid = table;
    const eyes = table.sight ?? {width: 1, height: 1, data: new Uint8Array([255])}, sight = d.createTexture({size: [eyes.width, eyes.height], format: 'r8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST});
    this.sight = sight.createView(); d.queue.writeTexture({texture: sight}, eyes.data as Uint8Array<ArrayBuffer>, {bytesPerRow: eyes.width}, [eyes.width, eyes.height]);
    pack.lamps.forEach((l: any, i: number) => lamps.set([...l.p, 1 / Math.max(1e-6, table.reach[i] ** 2), ...l.color.map((c: number) => l.hand ? 0 : c * l.power), 0], i * 8));
    say('Loading surfaces');
    const [lowRecs, sheets] = await Promise.all([texLowP, sheetsP]);
    const tTex = performance.now();
    let colours!: GPUTexture, normals!: GPUTexture, bigColours!: GPUTexture, bigNormals!: GPUTexture, slot!: number[];
    const array = (N: number, n: number) => d.createTexture({size: n ? [N, N, n] : [1, 1, 1], format: n && this.blocks ? 'bc7-rgba-unorm' : 'rgba8unorm', mipLevelCount: n ? Math.log2(N) + 1 : 1, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | (n && this.blocks ? 0 : GPUTextureUsage.RENDER_ATTACHMENT)});
    const texMapsFlag: boolean[] = [];
    if (lowRecs) {
      this.blocks = true;
      const metaList = lowRecs.map((r, i) => ({name: pack.textures[i], color: r.colorHead, normal: r.normalHead}));
      const L = layers(metaList); slot = L.slot;
      colours = array(1024, L.small.length); normals = array(1024, L.small.length);
      bigColours = array(2048, L.big.length); bigNormals = array(2048, L.big.length);
      for (let i = 0; i < lowRecs.length; i++) {
        const rec = lowRecs[i], at = slot[i], large = at >= BIG, origin = [0, 0, large ? at - BIG : at];
        const lowMip = sm!.texMeta[i].lowMip;
        texMapsFlag[i] = rec.normalHead.maps;
        for (const [k, head, data] of [['color', rec.colorHead, rec.colorLow], ['normal', rec.normalHead, rec.normalLow]] as const) {
          const texture = k === 'color' ? (large ? bigColours : colours) : (large ? bigNormals : normals);
          let off = 0;
          for (let m = lowMip; m < head.levels.length; m++) {
            const l = head.levels[m];
            d.queue.writeTexture({texture, mipLevel: m, origin}, data.subarray(off, off + l.bytes) as any, {bytesPerRow: l.row}, [l.size, l.size]);
            off += l.bytes;
          }
        }
      }
      this.texArrays = {colours, normals, bigColours, bigNormals, slot, lowRecs};
    } else {
      this.blocks = sheets!.some(s => s.color.data);
      const L = layers(sheets!); slot = L.slot;
      colours = array(1024, L.small.length); normals = array(1024, L.small.length);
      bigColours = array(2048, L.big.length); bigNormals = array(2048, L.big.length);
      await Promise.all(sheets!.flatMap((s, i) => (['color', 'normal'] as const).map(async k => {
        const p: Picture = s[k], at = slot[i], large = at >= BIG, texture = k === 'color' ? large ? bigColours : colours : large ? bigNormals : normals, origin = [0, 0, large ? at - BIG : at];
        if (k === 'normal') texMapsFlag[i] = !!p.maps;
        if (p.data) { p.levels!.forEach((l, mipLevel) => d.queue.writeTexture({texture, mipLevel, origin}, p.data!, {offset: l.at, bytesPerRow: l.row}, [l.size, l.size])); p.data = undefined; return; }
        const bm = await createImageBitmap(p.blob!, {premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
        d.queue.copyExternalImageToTexture({source: bm}, {texture, origin, premultipliedAlpha: false}, [bm.width, bm.height]);
        bm.close();
      })));
      if (!this.blocks) for (const t of [colours, normals, bigColours, bigNormals]) this.mips(t, 'rgba8unorm');
    }
    const mats = this.matsData = new Float32Array(pack.materials.length * 12);
    pack.materials.forEach((m: any, i: number) => {
      const t = pack.textures.indexOf(m.tex);
      const baseFlags = (texMapsFlag[t] ? 1 : 0) + (m.silk ? 2 : 0) + (m.tex === 'rivets' ? 4 : 0) + (m.dull ? 8 : 0);
      const minLod = lowRecs && t >= 0 ? sm!.texMeta[t].lowMip : 0;
      mats.set([...m.tint, slot[t] ?? 0, m.size, m.rough, m.metal ?? 0, m.bump ?? 0, m.coat ?? 0, kinds[m.kind] ?? 0, m.glow ?? (m.kind === 'lamp' ? +/shade$/i.test(m.name.replace(/^shade$/, '').replace(/~.*/, '')) /* silk or pleats round a lamp */ : !kinds[m.kind] && pack.textures[0] === 'storeWear' ? m.wear ?? 0 : 0) /* a plain stuff has no glow: there it says how worn it is */, baseFlags + minLod * 256], i * 12);
    });
    this.matsBuf = buffer(mats, GPUBufferUsage.STORAGE);
    this.smp = d.createSampler({magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat', maxAnisotropy: 16});
    const U = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
    this.frame = d.createBuffer({size: AT.end * 4, usage: U}); this.postU = d.createBuffer({size: 1024, usage: U}); this.sunU = d.createBuffer({size: 768, usage: U});
    const deep = () => d.createTexture({size: [SHADOW, SHADOW], format: DEPTH, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC /* people.ts adds to a copy */});
    this.shadow = deep(); this.shadowNear = deep(); this.shadowRoom = deep();
    const blank = d.createTexture({size: [1, 1], format: HDR, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST});
    const compare = d.createSampler({compare: 'less-equal', magFilter: 'linear', minFilter: 'linear'}), soft = d.createSampler({magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear'});
    const hull = buffer(new Float32Array(outline), GPUBufferUsage.STORAGE), stars = buffer(starTable(), GPUBufferUsage.STORAGE); // the wake asks for them too
    this.bind0 = d.createBindGroup({layout: this.layouts[0], entries: [
      {binding: 0, resource: {buffer: this.frame}}, {binding: 1, resource: {buffer: this.matsBuf}}, {binding: 2, resource: {buffer: this.lampRows = buffer(lamps, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)}},
      {binding: 3, resource: colours.createView({dimension: '2d-array'})}, {binding: 4, resource: normals.createView({dimension: '2d-array'})}, {binding: 5, resource: this.smp},
      {binding: 6, resource: {buffer: buffer(table.grid, GPUBufferUsage.STORAGE)}}, {binding: 12, resource: sight.createView()}, {binding: 7, resource: {buffer: hull}}, {binding: 8, resource: {buffer: this.swing}},
      {binding: 9, resource: bigColours.createView({dimension: '2d-array'})}, {binding: 10, resource: bigNormals.createView({dimension: '2d-array'})},
      {binding: 11, resource: {buffer: stars}}]});
    this.bindSun = [0, 256, 512].map(offset => d.createBindGroup({layout: this.layouts[2], entries: [{binding: 0, resource: {buffer: this.sunU, offset, size: 64}}]}));
    this.bindSwing = d.createBindGroup({layout: this.layoutSwing, entries: [{binding: 0, resource: {buffer: this.swing}}]});
    this.pictures = d.createTexture({size: [PROBE, PROBE, KEPT * 6], format: HDR, mipLevelCount: 8, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST});
    const white = d.createTexture({size: [1, 1], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST}); d.queue.writeTexture({texture: white}, new Uint8Array([255, 255, 255, 255]), {}, [1, 1]); this.clearSky = white.createView();
    this.second = (last, near = this.shadowNear, smoke = this.clearSky) => d.createBindGroup({layout: this.layouts[1], entries: [{binding: 9, resource: smoke},
      {binding: 0, resource: this.shadow.createView()}, {binding: 1, resource: compare}, {binding: 2, resource: this.pictures.createView({dimension: 'cube-array'})}, {binding: 3, resource: soft}, {binding: 4, resource: near.createView()},
      {binding: 5, resource: last.hdrLast.createView()}, {binding: 6, resource: last.depthLast.createView()}, {binding: 7, resource: (last.hdrLast === blank ? blank : this.flanks).createView({dimension: '2d-array'})}, {binding: 8, resource: (last.hdrLast === blank ? noDepth : this.flankDepth).createView({dimension: '2d-array'})}]});
    const flat = (size: number[]) => d.createTexture({size, format: DEPTH, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING}), noDepth = flat([1, 1]); this.flankDepth = flat([SIDE.w, SIDE.h, 2]);
    this.flanks = d.createTexture({size: [SIDE.w, SIDE.h, 2], format: HDR, mipLevelCount: SIDE.mips, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING});
    this.bindRoom = this.second({hdrLast: blank, depthLast: d.createTexture({size: [1, 1], format: SMALL, usage: GPUTextureUsage.TEXTURE_BINDING})}, this.shadowRoom); this.keep = keeper(d);
    this.sun = {dir: norm(pack.daylight.sun), left: 1};
    say('Reading the water');
    if (isStream) {
      this.hasFlood = sm!.hasFlood;
      this.floodEnd = sm!.floodEnd;
      this.stream = new StreamManager(d, base, Renderer.packed || '/fresh/tex/', pack, this.vb, this.lb, this.ib, this.kvb, this.klb, this.kib, {
        onCellLoad: (cell, verts, indices) => this.solid.setCell(cell.id, verts, indices),
        onCellDrop: id => this.solid.dropCell(id),
        onKindLoad: (name, verts, indices) => this.solid.setKind(name, verts, indices),
        onKindDrop: name => this.solid.dropKind(name),
        onArrive: (_box, isOut) => {
          if (isOut) this.sunFarStale = true;
          this.streamEnvDirty = true;
        },
        onTexUpgrade: (texIdx, colBuf, nrmBuf) => {
          const ta = this.texArrays;
          const at = ta.slot[texIdx], large = at >= BIG, origin = [0, 0, large ? at - BIG : at];
          const rec = ta.lowRecs[texIdx], lowMip = sm!.texMeta[texIdx].lowMip;
          for (const [k, head, data] of [['color', rec.colorHead, colBuf], ['normal', rec.normalHead, nrmBuf]] as const) {
            const texture = k === 'color' ? (large ? ta.bigColours : ta.colours) : (large ? ta.bigNormals : ta.normals);
            let off = 0;
            for (let m = 0; m < lowMip; m++) {
              const l = head.levels[m];
              d.queue.writeTexture({texture, mipLevel: m, origin}, data, {offset: off, bytesPerRow: l.row}, [l.size, l.size]);
              off += l.bytes;
            }
          }
          // Clear minLod for all materials referencing this texture in one GPU write
          const tname = pack.textures[texIdx];
          let changed = false;
          for (let i = 0; i < pack.materials.length; i++) {
            if (pack.materials[i].tex !== tname) continue;
            const idx = i * 12 + 11;
            this.matsData[idx] = this.matsData[idx] % 256;
            changed = true;
          }
          if (changed) d.queue.writeBuffer(this.matsBuf, 0, this.matsData as any);
        },
      }, shellDec?.nv ?? 0, shellDec?.ni ?? 0);
      this.doors.ready = p => this.stream!.cellReadyAt(p);
      // Determine starting view for priming before first step
      const startView = (initialHash && pack.views[initialHash]) || (initialHash === 'stuart' && pack.stuart) || pack.views.boatdeck || Object.values(pack.views)[0];
      const startCam = startView ? cameraFor(startView, 1280, 720) : null;
      const startVp = startCam ? multiplyMat4(startCam.proj, startCam.view) as Float32Array : undefined;
      const startEye: Vec3 = startView?.eye ?? [130, 0, 29];
      say(isTitle ? 'Building the hull and decks' : 'Loading nearby decks');
      await this.stream.prime(startEye, startVp, (done, total, bytesDone, bytesTotal) => {
        const frac = 0.40 + 0.50 * (bytesTotal > 0 ? bytesDone / bytesTotal : done / Math.max(1, total));
        const elapsed = Math.max(0.2, (performance.now() - tStart) / 1000);
        const estLoaded = 18_000_000 + bytesDone;
        const estTotal = 18_000_000 + bytesTotal;
        const rate = estLoaded / elapsed;
        const remSec = Math.max(1, Math.ceil((estTotal - estLoaded) / Math.max(200_000, rate) + 1.5));
        const detail = done >= total
          ? 'Almost ready — warming up graphics…'
          : `~${Math.round(estLoaded / 1048576)} / ${Math.round(estTotal / 1048576)} MB · about ${remSec} s left`;
        onProgress?.(frac, detail);
      }, isTitle);
      onProgress?.(0.92, 'Almost ready — warming up graphics…');
      // Lazy-load wake (11.8 MB + compute shaders) ONLY when steaming or sinking, so startup/walking never stalls!
      this.wakeArgs = {frame: this.frame, outline, hull, stars, swing: this.swing, compare, soft, shadow: this.shadow, near: this.shadowNear, sides: this.flanks, sideDepth: this.flankDepth};
      // Lazy-load cloth flags after a short delay so initial frames stay 60fps
      this.clothPromise = new Promise(r => setTimeout(r, 1500)).then(() => Cloth.load(d, pack).then(f => { this.flags = f; })).catch(e => { console.error(e); });
    } else {
      const [wake, flood, berg, deckIce, flags] = await Promise.all([
        Wake.load(d, {frame: this.frame, outline, hull, stars, swing: this.swing, compare, soft, shadow: this.shadow, near: this.shadowNear, sides: this.flanks, sideDepth: this.flankDepth}, HDR, DEPTH).catch(e => { console.error(e); return null; }),
        Flood.load(d, base, this.layouts, HDR).catch(e => { console.error(e); return null; }),
        Berg.load(d, this.layouts, HDR, DEPTH).catch(e => { console.error(e); return null; }),
        DeckIce.load(d, this.layouts, HDR, DEPTH).catch(e => { console.error(e); return null; }),
        Cloth.load(d, pack).catch(e => { console.error(e); return null; }),
      ]);
      this.wake = wake; this.flood = flood; this.hasFlood = !!flood; this.floodEnd = flood?.end ?? 0; this.berg = flood ? berg : null; this.deckIce = this.berg ? deckIce : null; this.flags = flags;
    }
    this.sunMap('far');
    this.solid.warm();
    await d.queue.onSubmittedWorkDone();
    onProgress?.(1, 'Ready');
    console.log(`fresh load (${isStream ? 'stream' : 'full'}): json ${(tJson - tStart).toFixed(0)}ms | pipes ${(tPipes - tJson).toFixed(0)}ms | bins ${(tBins - tPipes).toFixed(0)}ms | tex ${(tTex - tBins).toFixed(0)}ms | total ${(performance.now() - tStart).toFixed(0)}ms`);
  }

  private mips(tex: GPUTexture, format: GPUTextureFormat) {
    const d = this.device, module = d.createShaderModule({code: `
      @group(0) @binding(0) var t: texture_2d<f32>; @group(0) @binding(1) var s: sampler;
      struct O { @builtin(position) p: vec4f, @location(0) uv: vec2f };
      @vertex fn vs(@builtin(vertex_index) i: u32) -> O { let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return O(vec4f(p * 2.0 - 1.0, 0.0, 1.0), vec2f(p.x, 1.0 - p.y)); }
      @fragment fn fs(o: O) -> @location(0) vec4f { return textureSample(t, s, o.uv); }`});
    const pipe = d.createRenderPipeline({layout: 'auto', vertex: {module}, fragment: {module, targets: [{format}]}});
    const s = d.createSampler({magFilter: 'linear', minFilter: 'linear'}), enc = d.createCommandEncoder();
    for (let layer = 0; layer < tex.depthOrArrayLayers; layer++) for (let m = 1; m < tex.mipLevelCount; m++) {
      const view = (l: number) => tex.createView({dimension: '2d', baseArrayLayer: layer, arrayLayerCount: 1, baseMipLevel: l, mipLevelCount: 1});
      const p = enc.beginRenderPass({colorAttachments: [{view: view(m), loadOp: 'clear', storeOp: 'store'}]});
      p.setPipeline(pipe); p.setBindGroup(0, d.createBindGroup({layout: pipe.getBindGroupLayout(0), entries: [{binding: 0, resource: view(m - 1)}, {binding: 1, resource: s}]})); p.draw(3); p.end();
    }
    d.queue.submit([enc.finish()]);
  }

  // The three softest levels of a room's picture, which all dull stuffs look up.
  // `mips` makes them face by face: over an edge of the cube two neighbours held the
  // means of two different sides of the room, here a window, there a dark wall, and
  // that edge lay as a hard-rimmed pale patch on cheeks, arms and thighs of every
  // carving (#2455). So each point is worked out anew as the mean of what lies about
  // it on the whole sphere, as wide as the level was: 5, 10 and 20 degrees. The outer
  // points lie on the edge itself, so both faces hold the same there.
  private soft?: GPURenderPipeline;
  private soften(cube: GPUTexture) {
    const d = this.device;
    if (!this.soft) {
      const module = d.createShaderModule({code: `
        @group(0) @binding(0) var t: texture_cube<f32>; @group(0) @binding(1) var s: sampler;
        struct O { @builtin(position) p: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) job: u32 };
        @vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) job: u32) -> O { let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return O(vec4f(p * 2.0 - 1.0, 0.0, 1.0), vec2f(p.x, 1.0 - p.y), job); }
        @fragment fn fs(o: O) -> @location(0) vec4f {
          let level = o.job / 6u; let n = f32(${PROBE}u >> level); let c = clamp((floor(o.uv * n) / (n - 1.0)) * 2.0 - 1.0, vec2f(-1.0), vec2f(1.0));
          var a = vec3f(1.0, -c.y, -c.x);
          switch (o.job % 6u) { case 1u: { a = vec3f(-1.0, -c.y, c.x); } case 2u: { a = vec3f(c.x, 1.0, c.y); } case 3u: { a = vec3f(c.x, -1.0, -c.y); } case 4u: { a = vec3f(c.x, -c.y, 1.0); } case 5u: { a = vec3f(-c.x, -c.y, -1.0); } default: {} }
          a = normalize(a); let u = normalize(cross(a, select(vec3f(0.0, 0.0, 1.0), vec3f(1.0, 0.0, 0.0), abs(a.z) > 0.7))); let v = cross(a, u);
          let wide = 0.35 / f32(1u << (7u - level)); var sum = vec3f(0.0);
          for (var i = 0; i < 96; i++) {
            let r = wide * sqrt(-2.0 * log(1.0 - (f32(i) + 0.5) / 96.0)); let w = f32(i) * 2.399963;
            sum += textureSampleLevel(t, s, a * cos(r) + (u * cos(w) + v * sin(w)) * sin(r), 0.0).rgb;
          }
          return vec4f(sum / 96.0, 1.0);
        }`});
      this.soft = d.createRenderPipeline({layout: 'auto', vertex: {module}, fragment: {module, targets: [{format: HDR}]}});
    }
    const pipe = this.soft, s = d.createSampler({magFilter: 'linear', minFilter: 'linear'}), enc = d.createCommandEncoder();
    // The softest first: each is taken from the level two below it, as `mips` left it.
    for (const level of [7, 6, 5]) for (let face = 0; face < 6; face++) {
      const p = enc.beginRenderPass({colorAttachments: [{view: cube.createView({dimension: '2d', baseArrayLayer: face, arrayLayerCount: 1, baseMipLevel: level, mipLevelCount: 1}), loadOp: 'clear', storeOp: 'store'}]});
      p.setPipeline(pipe); p.setBindGroup(0, d.createBindGroup({layout: pipe.getBindGroupLayout(0), entries: [{binding: 0, resource: cube.createView({dimension: 'cube', baseMipLevel: level - 2, mipLevelCount: 1})}, {binding: 1, resource: s}]})); p.draw(3, 1, 0, level * 6 + face); p.end();
    }
    d.queue.submit([enc.finish()]);
  }

  private async makePipes() {
    const d = this.device, V = GPUShaderStage.VERTEX, S = GPUShaderStage.FRAGMENT;
    const jobs: Promise<void>[] = [];
    const addPipe = (key: string, desc: GPURenderPipelineDescriptor) => { jobs.push(d.createRenderPipelineAsync(desc).then(p => { this.pipes[key] = p; })); };
    const a = d.createBindGroupLayout({entries: [
      {binding: 0, visibility: V | S, buffer: {}}, {binding: 1, visibility: S, buffer: {type: 'read-only-storage'}}, {binding: 2, visibility: S, buffer: {type: 'read-only-storage'}},
      {binding: 3, visibility: S, texture: {viewDimension: '2d-array'}}, {binding: 4, visibility: S, texture: {viewDimension: '2d-array'}}, {binding: 5, visibility: S, sampler: {}}, {binding: 6, visibility: S, buffer: {type: 'read-only-storage'}}, {binding: 7, visibility: V | S, buffer: {type: 'read-only-storage'}}, {binding: 8, visibility: V | S, buffer: {type: 'read-only-storage'}},
      {binding: 9, visibility: S, texture: {viewDimension: '2d-array'}}, {binding: 10, visibility: S, texture: {viewDimension: '2d-array'}}, {binding: 11, visibility: S, buffer: {type: 'read-only-storage'}}, {binding: 12, visibility: S, texture: {}}]});
    const b = d.createBindGroupLayout({entries: [
      {binding: 0, visibility: S, texture: {sampleType: 'depth'}}, {binding: 1, visibility: S, sampler: {type: 'comparison'}}, {binding: 2, visibility: S, texture: {viewDimension: 'cube-array'}}, {binding: 3, visibility: S, sampler: {}}, {binding: 4, visibility: S, texture: {sampleType: 'depth'}},
      {binding: 5, visibility: S, texture: {}}, {binding: 6, visibility: S, texture: {sampleType: 'unfilterable-float'}}, {binding: 7, visibility: S, texture: {viewDimension: '2d-array'}}, {binding: 8, visibility: S, texture: {sampleType: 'depth', viewDimension: '2d-array'}}, {binding: 9, visibility: S, texture: {}}]});
    const c = d.createBindGroupLayout({entries: [{binding: 0, visibility: V, buffer: {}}]});
    this.layouts = [a, b, c];
    const layout = d.createPipelineLayout({bindGroupLayouts: [a, b]}), module = d.createShaderModule({code: sceneCode}), clear = d.createShaderModule({code: sceneCode + glassCode});
    const buffers: GPUVertexBufferLayout[] = [
      {arrayStride: 32, attributes: [{shaderLocation: 0, offset: 0, format: 'float32x3'}, {shaderLocation: 1, offset: 12, format: 'snorm8x4'}, {shaderLocation: 2, offset: 16, format: 'float32x2'}, {shaderLocation: 3, offset: 24, format: 'uint32'}, {shaderLocation: 4, offset: 28, format: 'uint32'}]},
      {arrayStride: 8, attributes: [{shaderLocation: 5, offset: 0, format: 'unorm8x4'}, {shaderLocation: 6, offset: 4, format: 'unorm8x4'}]}];
    const spot: GPUVertexBufferLayout = {arrayStride: SPOT, stepMode: 'instance', attributes: [{shaderLocation: 7, offset: 0, format: 'float32x4'}, {shaderLocation: 8, offset: 16, format: 'float32x3'}, {shaderLocation: 9, offset: 28, format: 'uint32'},
      {shaderLocation: 10, offset: 32, format: 'uint32x4'}, {shaderLocation: 11, offset: 48, format: 'uint32x4'}, {shaderLocation: 12, offset: 64, format: 'uint32x4'}]};
    // With these all 16 attributes a card must have are in use: there is none left.
    const ends: GPUVertexBufferLayout = {arrayStride: ENDS, stepMode: 'instance', attributes: [{shaderLocation: 13, offset: 0, format: 'uint32x4'}, {shaderLocation: 14, offset: 16, format: 'uint32x4'}, {shaderLocation: 15, offset: 32, format: 'float16x4'}]};
    const blend: GPUBlendState = {color: {srcFactor: 'one', dstFactor: 'one-minus-src-alpha'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}};
    // In the picture for the eye glass takes from the alpha what it covers: post.wgsl, solidAt. The pictures of her sides keep there what is ship.
    const pane: GPUBlendState = {...blend, alpha: {srcFactor: 'zero', dstFactor: 'one-minus-src-alpha'}};
    for (const count of [1, 4]) {
      // The pictures of rooms (1) are drawn mirrored, which turns the corners of
      // a triangle the other way: without this every face there showed its back,
      // the sun fell on the wrong sides and side lights were black.
      const primitive: GPUPrimitiveState = {topology: 'triangle-list', frontFace: count === 1 ? 'cw' : 'ccw'};
      const make = (vs: string, fs: string, glass: boolean) => ({layout, vertex: {module, entryPoint: vs, buffers: vs === 'vs' ? buffers : [...buffers, spot, ends]}, fragment: {module, entryPoint: fs, targets: [{format: HDR, blend: glass ? count === 4 ? pane : blend : undefined}]},
        primitive, depthStencil: {format: DEPTH, depthWriteEnabled: !glass, depthCompare: 'greater-equal'}, multisample: {count}});
      addPipe('solid' + count, make('vs', 'fs', false));
      addPipe('glass' + count, make('vs', 'fsGlass', true));
      addPipe('solidMany' + count, make('vsMany', 'fs', false));
      addPipe('glassMany' + count, make('vsMany', 'fsGlass', true));
      // Glass one looks into, and by itself the half of an object that comes or
      // goes when it changes its form (`Part`).
      const see = (name: string, vs: string, fs: string, over = false, mixed = over, constants?: Record<string, number>) => { addPipe(name + count, {layout, vertex: {module: /Many|Part/.test(vs) || vs === 'vsBead' ? clear : module, entryPoint: vs, buffers: /Many|Part/.test(vs) ? [...buffers, spot, ends] : buffers}, fragment: {module: clear, entryPoint: fs, constants, targets: [{format: HDR, blend: mixed ? count === 4 ? pane : blend : undefined}]},
        primitive, depthStencil: {format: DEPTH, depthWriteEnabled: !over, depthCompare: 'greater-equal'}, multisample: {count}}); };
      const bead = count === 4 ? 'fsBead' : 'fsBeadOne';
      see('cut', 'vs', 'fsCut', false, true); see('cutMany', 'vsMany', 'fsCut', false, true); see('blown', 'vs', 'fsBlown', true); see('blownMany', 'vsMany', 'fsBlown', true); see('bead', 'vsBead', bead); see('beadMany', 'vsBeadMany', bead);
      const silk = {SILK: 1}; see('silk', 'vs', 'fs', false, false, silk); see('silkMany', 'vsMany', 'fs', false, false, silk); if (count === 4) see('silkPart', 'vsPart', 'fsPart', false, false, silk);
      const coal = {COAL: 1}; see('coal', 'vs', 'fs', false, false, coal); see('coalMany', 'vsMany', 'fs', false, false, coal); see('flame', 'vs', 'fsFlame', true); see('flameMany', 'vsMany', 'fsFlame', true);
      if (count === 4) { see('coalPart', 'vsPart', 'fsPart', false, false, coal); see('flamePart', 'vsPart', 'fsFlamePart', true); see('wirePart', 'vsPart', 'fsPart'); }
      // A wire is laid over what is behind it, for it may be thinner than a pixel.
      // Only its side towards the eye, or it would count twice.
      const wire: Wires['make'] = (module, layout, many, entryPoint, blend) => d.createRenderPipeline({layout, vertex: {module, entryPoint: many ? 'vsWireMany' : 'vsWire', buffers: many ? [...buffers, spot, ends] : buffers}, fragment: {module, entryPoint, targets: [{format: HDR, blend}]},
        primitive: {...primitive, cullMode: 'back'}, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater-equal'}, multisample: {count}});
      for (const many of [false, true]) addPipe((many ? 'wireMany' : 'wire') + count, {layout, vertex: {module: clear, entryPoint: many ? 'vsWireMany' : 'vsWire', buffers: many ? [...buffers, spot, ends] : buffers}, fragment: {module: clear, entryPoint: 'fsWire', targets: [{format: HDR, blend}]},
        primitive: {...primitive, cullMode: 'back'}, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater-equal'}, multisample: {count}});
      if (count === 4) this.wires = {code: glassCode, make: wire};
      if (count === 4) { see('solidPart','vsPart', 'fsPart'); see('glassPart', 'vsPart', 'fsGlassPart', true); see('cutPart', 'vsPart', 'fsCutPart', false, true); see('blownPart', 'vsPart', 'fsBlownPart', true); see('beadPart', 'vsBeadMany', bead); }
      addPipe('sky' + count, {layout, vertex: {module, entryPoint: 'vsFull'}, fragment: {module, entryPoint: 'fsSky', targets: [{format: HDR}]}, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater-equal'}, multisample: {count}});
      if (count === 4) this.lanterns = new Lanterns(d, this.pack.lamps as Lantern[], layout, module, HDR, DEPTH);
    }
    const e = this.layoutSwing = d.createBindGroupLayout({entries: [{binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {type: 'read-only-storage'}}]});
    const only = (many: boolean) => d.createPipelineLayout({bindGroupLayouts: many ? [c, e] : [c]}), sun = d.createShaderModule({code: `
      @group(0) @binding(0) var<uniform> M: mat4x4f;
      @group(1) @binding(0) var<storage, read> swing: array<vec4f>; // parts of machines, as in scene.wgsl
      @vertex fn one(@location(0) p: vec3f) -> @builtin(position) vec4f { return M * vec4f(p, 1.0); }
      @vertex fn many(@location(0) p: vec3f, @location(1) part: u32, @location(7) at: vec4f, @location(8) k: vec3f, @builtin(instance_index) which: u32) -> @builtin(position) vec4f {
        var q = p * k; let leaf = (part >> 13u) & 0x23fffu;
        if (leaf >= 0x20000u) { let f = swing[u32(swing[0].y) + which].w; let r = u32(f) + (leaf - 0x20000u) * 3u; let h = vec4f(p, 1.0); if (f > 0.0) { q = vec3f(dot(swing[r], h), dot(swing[r + 1u], h), dot(swing[r + 2u], h)) * k; } }
        let c = cos(at.w); let s = sin(at.w);
        return M * vec4f(at.xyz + vec3f(q.x * c - q.y * s, q.x * s + q.y * c, q.z), 1.0); }`});
    const place: GPUVertexBufferLayout = {arrayStride: 32, attributes: [{shaderLocation: 0, offset: 0, format: 'float32x3'}]};
    const placeMany: GPUVertexBufferLayout = {arrayStride: 32, attributes: [...place.attributes, {shaderLocation: 1, offset: 28, format: 'uint32'}]};
    for (const many of [false, true]) addPipe(many ? 'shadowMany' : 'shadow', {layout: only(many), vertex: {module: sun, entryPoint: many ? 'many' : 'one', buffers: many ? [placeMany, {arrayStride: SPOT, stepMode: 'instance', attributes: [...spot.attributes].slice(0, 2)} as GPUVertexBufferLayout] : [place]},
      primitive: {topology: 'triangle-list'}, depthStencil: {format: DEPTH, depthWriteEnabled: true, depthCompare: 'less', depthBias: 1, depthBiasSlopeScale: .75}});
    const post = d.createShaderModule({code: postCode});
    const full = (key: string, fs: string, format: GPUTextureFormat, blend?: GPUBlendState) => addPipe(key, {layout: 'auto', vertex: {module: post, entryPoint: 'vs'}, fragment: {module: post, entryPoint: fs, targets: [{format, blend}]}});
    full('ao', 'fsAo', 'r8unorm');
    full('down', 'fsDown', HDR);
    full('downFirst', 'fsDownFirst', HDR);
    full('up', 'fsUp', HDR, {color: {srcFactor: 'constant', dstFactor: 'one-minus-constant'}, alpha: {srcFactor: 'constant', dstFactor: 'one-minus-constant'}});
    full('air', 'fsAir', HDR);
    full('airOn', 'fsAirOn', HDR, {color: {srcFactor: 'one', dstFactor: 'one-minus-src-alpha'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}});
    full('tone', 'fsTone', this.format);
    full('toneFile', 'fsTone', 'rgba8unorm');
    await Promise.all(jobs);
  }

  // How far the grade is on, and how far the night she sank has gone.
  private get film() { return this.look.grey ? 0 : this.look.grade; }
  private get sunk() { const k = this.flooding && this.flood ? Math.max(0, Math.min(1, (this.flood.time - 2400) / 4800)) : 0; return Math.round(k * 8) / 8; }
  // What lamps are worth beside daylight: LAMPS at noon, and all of it from
  // sunset on, where the page's daylight is a wish for the eye and no measure.
  private get worth() { return LAMPS ** Math.max(0, Math.min(1, Math.log(Math.max(this.look.day, 1e-4) / .12) / -Math.log(.12))); }
  // Her motion in the sea (motion.ts), by the clock alone. A picture set beside a photograph and a ship cut open have
  // none of it, nor have the pictures she is mirrored by: those are taken once and kept.
  rides = true;
  private rideFor(cam?: {still?: boolean; open?: boolean}): Ride {
    if (!this.rides || cam?.still || cam?.open) return STILL; const night = this.flooding && this.flood ? this.flood.time : null;
    return rideAt(this.time, night, this.ordered, this.look.day, night === null ? 0 : (bergWay as {heelAt?: (t: number) => number}).heelAt?.(night) ?? 0);
  }
  private seaFor(cam?: {still?: boolean; open?: boolean}): Pose { return seaFrom(this.flooding && this.flood ? this.flood.pose : DRY, this.rideFor(cam)); }
  // A view from out on the water stays over the water while she moves; one from her decks goes with her.
  onSea<T extends {eye: number[]; target?: number[]; forward?: number[]; up?: number[]}>(v: T): T { const q = v as {focal?: number; size?: unknown; section?: number}; return overSea(v, this.rideFor({still: !!(q.focal && q.size), open: !!q.section})); }
  private uniforms(cam: Camera, probe: Probe | null, sunNear = this.sunNear, m = this.mood, unit = this.unit) {
    const f = new Float32Array(AT.end), D = this.pack.daylight, L = this.look, vp = multiplyMat4(cam.proj, cam.view), {dir: sun, left} = this.sun;
    const g = m ? this.film : 0, to = (v: number, w: number) => g ? v + (w - v) * g : v, by = (c: number[], w: number[]) => g ? c.map((v, i) => v * to(1, w[i])) : c;
    f.set(vp, 0); f.set(this.sunFar, 16); f.set(invertMat4(vp), 32);
    f.set([...cam.eye, this.time], 48); f.set([...sun, L.lamp * this.worth * unit], 52); f.set([...by(D.sunColor, m ? m.day.map((v, i) => v * m.sun * m.ray[i] * left) : []), (m ? to(L.day, Math.max(L.day * m.lit, m.fill)) : L.day) * unit], 56);
    f.set([...by(D.zenith, m?.sky!), m ? to(L.haze, Math.max(L.haze, m.far)) : L.haze], 60); f.set([...by(D.horizon, m?.sky!), this.pack.lamps.length], 64); f.set([...by(D.sea, m?.sky!), probe ? 1 : 0], 68);
    f.fill(1, 112, 123); f[123] = f[124] = 0;
    if (m && g) {
      f.set(by([1, 1, 1], m.lamp), 112); f[115] = to(1, (sunNear === this.sunRoom ? .6 : m.glass) /* mirrors have the glint of lamps by itself: here it would lie over all polish as a fog */ * Math.min(1, (m.lamp[0] + m.lamp[1] + m.lamp[2]) / 3)); f.set(by([1, 1, 1], m.day), 116); f[119] = to(1, m.cloud);
      f.set(by([1, 1, 1], m.sky), 120); f[123] = g * m.stars * 1.8; f.set([g * m.stars * L.lamp, g * m.fire, g * m.calm, g * m.rim], 124);
      f.set([...m.low, g * m.even], 128); f[132] = g;
      skyTurn(this.flooding && this.flood ? this.flood.time : 0, this.flooding && this.flood ? turnedAt(this.flood.time) : 0).forEach((v, i) => f.set(v, 136 + i * 4));
    }
    f[139] = this.drowned;
    // Only the picture the eye sees mirrors: a room's own picture is made without.
    const own = sunNear !== this.sunRoom, t = this.targets;
    writeMirrors(f, own ? this.rooms : [], this.pack.probes, n => this.cubes.get(n), this.doors.list, cam.eye, unit);
    if (own && t?.seen) { f.set(t.seen, AT.last); f.set([t.w, t.h, 1], AT.size); f[133] = unit / t.unit; }
    if (own && this.flankLook[1]) f[135] = unit;
    if (probe) { f.set(probe.lo, 72); f.set(probe.hi, 76); f.set([...probe.probe, 7], 80); }
    f.set(sunNear, 84); f.set([...this.grid.lo, 2 / (cam.proj[5] * (own && t ? t.h : PROBE)) /* width of a pixel a metre away */], 100); f.set([...this.grid.dim, this.grid.cell], 104);
    const view = own ? cam : {still: true}, at = this.seaFor(view); f.set([at.level, at.trim, at.list, MID], 108);
    const late = this.flooding && this.flood ? this.flood.time : null; // how the sea stands on her side: wash.ts
    // What the sea reached a while ago is still wet: the heel of the turn counts there, the last hand's breadth of swell does not.
    const before = (t: number) => { const h = view.still || cam.open || !this.rides ? 0 : (bergWay as {heelAt?: (t: number) => number}).heelAt?.(t) ?? 0, p = this.flood!.poseAt(t); return h ? {...p, list: p.list + h * Math.PI / 180} : p; };
    wash(f, AT.wash, way(this.time, late, this.ordered), this.time, late, f[126], this.wake?.speeds ?? [], this.wake?.sides ?? null, before, view.still || cam.open || !this.rides ? null : swellNow(this.time, late, this.ordered, L.day));
    f[AT.wash + 6] = this.rideFor(view).yaw;
    this.burning.forEach((i, k) => { const h = this.pack.lamps[i].hand!; f.set([...h.lo, i + 1, ...h.hi, h.back], AT.hands + k * 8); });
    this.device.queue.writeBuffer(this.frame, 0, f);
  }

  // Lamps that a visitor switches (ship/trades/hold-lamps.mjs): numbers of those that
  // burn, two at the most, the last one switched on first.
  burning: number[] = []; private lampRows!: GPUBuffer;
  burn(list: number[]) {
    const now = list.slice(0, HANDS); if (now.length === this.burning.length && now.every((v, i) => v === this.burning[i])) return;
    for (const i of new Set([...this.burning, ...now])) { const l = this.pack.lamps[i]; this.device.queue.writeBuffer(this.lampRows, i * 32 + 16, new Float32Array(now.includes(i) ? l.color.map(c => c * l.power) : [0, 0, 0])); }
    this.burning = now;
  }

  // What the last pass and the air need to know of the mood.
  private graded(u: Float32Array, cam: Camera, m: Mood, whole: boolean, dt: number) {
    const g = this.film, L = this.look, D = this.pack.daylight, V = cam.view, to = (v: number, w: number) => v + (w - v) * g;
    u.set([g, whole ? 0 : this.frames++ % 97 * 13, m.edge * g, m.grain * g], 32); u.set([to(1, m.slope), m.pivot, to(1, m.white), to(0, m.black)], 36);
    [m.dark, m.mid, m.light].forEach((t, i) => u.set([t[0] * g, t[1] * g, to(1, t[2]), 0], 40 + i * 4)); u.set([to(L.glow, m.glow), m.red * g, m.turn * g * Math.PI / 180, m.deep * g], 52);
    const day = Math.max(L.day * m.lit, m.fill) * this.unit, thick = m.thick * g;
    u.set([...m.air.map(v => v * this.mean * this.unit * 1.6), thick], 56);
    u.set([V[0], V[4], V[8], 0, V[1], V[5], V[9], 0, V[2], V[6], V[10], m.beam * thick * day], 64);
    u.set([...this.sun.dir, 0], 76); u.set([...D.sunColor.map((v, i) => v * m.day[i] * m.sun * m.ray[i] * this.sun.left), m.smoke * g], 80); u.set(this.sunNear, 84);
    // The lamps that count most from here, if nothing stands before them. They
    // come and go softly.
    const roll = whole ? this.filming : null, once = whole && roll === null;
    const e = cam.eye, S = this.pack.lamps, near: [number, number][] = [], worth = new Map<number, number>(), halo = m.halo * thick * L.lamp * this.worth * this.unit;
    if (halo > 0) for (let i = 0; i < S.length; i++) {
      if (S[i].hand && !this.burning.includes(i)) continue; // switched off
      const p = S[i].p, x = p[0] - e[0], y = p[1] - e[1], z = p[2] - e[2], d2 = x * x + y * y + z * z; if (d2 > 900) continue;
      const c = S[i].color, w = worthOf(S[i].power * (c[0] + c[1] + c[2]), Math.sqrt(d2), -(V[2] * x + V[6] * y + V[10] * z)); if (w > 0) { near.push([w, i]); worth.set(i, w); }
    }
    near.sort((a, b) => b[0] - a[0]); near.length = Math.min(near.length, 40); this.lamping = false;
    const live = new Set(near.map(n => n[1])); for (const [i, l] of this.lit) if (!live.has(i)) { l.want = 0; if (once || l.now < .02) this.lit.delete(i); }
    const airs = this.airs ??= new Airs(i => S[i].p, (o, d, far) => this.solid.cast(o, d, far, true));
    // A look costs a third of a millisecond: two in every other picture, for the
    // one longest due, and none while the eye keeps still.
    let due = -1, most = 0; const from = (l?: {from: Vec3}) => l ? Math.hypot(l.from[0] - e[0], l.from[1] - e[1], l.from[2] - e[2]) : 1e3;
    for (const [w, i] of near) { const far = from(this.lit.get(i)); if (whole) this.lit.set(i, {now: once ? 0 : this.lit.get(i)?.now ?? 0, want: airs.see(i, e)!, from: [...e] as Vec3}); else if (far > .3) { this.lamping = true; if (far + w * 1e-6 > most) { most = far + w * 1e-6; due = i; } } }
    if (due >= 0 && this.turn++ % 2 === 0) { const l = this.lit.get(due), want = airs.see(due, e, 2); if (want !== null) this.lit.set(due, {now: l?.now ?? 0, want, from: [...e] as Vec3}); }
    const k = once ? 1 : 1 - Math.exp(-(roll ?? dt) * 4), all: {i: number; w: number}[] = [];
    for (const [i, l] of this.lit) { l.now += (l.want - l.now) * k; if (Math.abs(l.want - l.now) > .02) this.lamping = true; if (l.now >= .01) all.push({i, w: (worth.get(i) ?? 0) * l.now}); }
    const counted = shares(all);
    counted.forEach(({i, share}, n) => u.set([...S[i].p, 0, ...S[i].color.map((c, q) => c * S[i].power * m.lamp[q] * halo * this.lit.get(i)!.now * share * .16), i], 100 + n * 8));
    u.set([...e, counted.length], 60);
  }
  private lamping = false; private airs?: Airs; private sight!: GPUTextureView;

  // Convert visible stream cells into DrawItems using pre-cached arrays (zero per-frame allocs).
  private cellDraws(cells: StreamCell[], filter?: (g: Group) => boolean): DrawItem[] {
    const out: DrawItem[] = [], S = this.stream!;
    for (const c of cells) {
      const d = S.cellDrawsFor(c.id);
      if (!d) continue;
      if (Array.isArray(d)) {
        for (const r of d) if (!filter || filter(r)) out.push(r);
      } else if (!filter || filter(d)) {
        out.push(d);
      }
    }
    return out;
  }

  // Sharp sun shadows: one map of the whole ship, one of what is near, and one
  // round the room whose reflections are being drawn.
  private sunMap(which: 'far' | 'near' | 'room', c: Vec3 = [126, 0, 22]) {
    const d = this.device, D = this.sun.dir, far = which === 'far', R = far ? FAR_R : NEAR_R, back = far ? 260 : 120;
    const view = lookAtZUp([c[0] + D[0] * back, c[1] + D[1] * back, c[2] + D[2] * back], c);
    const m = new Float32Array(multiplyMat4(orthoZO(-R, R, -R, R, far ? 60 : 20, far ? 460 : 230), view));
    const slot = far ? 0 : which === 'near' ? 1 : 2;
    if (far) this.sunFar = m; else if (slot === 2) this.sunRoom = m; else { this.sunNear = m; this.nearAt = c; }
    d.queue.writeBuffer(this.sunU, slot * 256, m);
    const enc = d.createCommandEncoder();
    const p = enc.beginRenderPass({colorAttachments: [], depthStencilAttachment: {view: [this.shadow, this.shadowNear, this.shadowRoom][slot].createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store'}});
    p.setBindGroup(0, this.bindSun[slot]); p.setPipeline(this.pipes.shadow); p.setVertexBuffer(0, this.vb); p.setIndexBuffer(this.ib, 'uint32');
    const near = (b: Box) => far || away(b, c) < 60;
    if (this.stream) {
      const cells = this.stream.meta.cells.filter(g => (g.out || !far) && near(g) && seen(m, g, true));
      for (const g of this.cellDraws(cells, r => !r.glass && !(this.flags && r.byDay && !r.as))) p.drawIndexed(g.count, 1, g.from, g.baseVertex);
    } else {
      for (const g of this.pack.groups) if (!g.glass && !(this.flags && g.byDay && !g.as) && (g.out || !far) && near(g) && seen(m, g, true)) p.drawIndexed(g.count, 1, g.from);
    }
    if (this.pack.placed) {
      p.setPipeline(this.pipes.shadowMany); p.setBindGroup(1, this.bindSwing); p.setVertexBuffer(0, this.kvb); p.setVertexBuffer(1, this.sb); p.setIndexBuffer(this.kib, 'uint32');
      // A point of the map of the whole ship is 7 cm and more: the form for afar throws the same shadow there, and beyond 14 m in the others.
      const K = this.pack.kinds.list, formName = (s: Stand) => ((far || away(s, c) > 14) && K[s.kind].forms?.far?.kind) || s.kind;
      for (const s of this.pack.stands) if ((s.out || !far) && near(s) && !shut(s, c, this.pack.shut) && seen(m, s, true)) {
        const want = formName(s);
        if (this.stream) {
          const got = this.stream.resolveKind(want); if (!got) continue;
          for (const [first, count] of present(s, n => this.works.where(n))) for (const r of K[got.name].ranges) if (!r.glass) p.drawIndexed(r.count, count, got.slot.iOff + r.from, got.slot.vOff, first);
        } else {
          for (const [first, count] of present(s, n => this.works.where(n))) for (const r of K[want].ranges) if (!r.glass) p.drawIndexed(r.count, count, r.from, 0, first);
        }
      }
    }
    p.end(); d.queue.submit([enc.finish()]); if (slot < 2) this.flags?.under(slot, far ? this.shadow : this.shadowNear, m);
  }

  // What is worth drawing from here. Below the boat deck the plating hides
  // the cabins from outside, and the cabins hide each other from inside.
  private choose(cam: Camera): Draws {
    const m = multiplyMat4(cam.proj, cam.view) as Float32Array, e = cam.eye, within = aboard(e, this.pack.weather);
    // In a house or a casing on the boat deck one stands above the open deck and yet indoors. Who
    // looks down a fidley there sees the stokehold: its floor was left out, and the bare bottom shone (note 67).
    const housed = !within && !cam.open && e[2] > 21.5 && e[2] < 34 && Math.abs(e[1]) < 14.4 && !open(this.solid, e);
    const large =(b: Box, far: number) => Math.hypot(...b.hi.map((v, i) => v - b.lo[i])) * cam.focal > 2 * far; // two pixels and more
    const keep = (b: Box & {out: boolean}, small: number) => {
      if (!seen(m, b)) return false;
      const far = away(b, e); if (cam.open) return large(b, far); // cut open: nothing hides anything
      if (b.out) return far < small * 6 || large(b, far); // or the whole ship is gone at 660 m
      if (within) return far < small && inReach(b, e);
      return far < small && (b.hi[2] > 21.5 || housed && Math.hypot(...[0, 1].map(k => Math.max(b.lo[k] - e[k], 0, e[k] - b.hi[k]))) < 6);
    };
    // Nearest first, so that what lies behind is hidden before it is painted.
    const order = <T extends Box>(list: T[]) => list.map(b => ({b, far: away(b, e)})).sort((p, q) => p.far - q.far).map(p => p.b);
    // On the open deck an object is drawn from any distance at which it is two
    // pixels large: from the sea the gear of the funnels was gone at 360 m (#1576).
    const K = this.pack.kinds.list, plain = (s: Stand) => s.out && seen(m, s) && large(K[s.kind], away(s, e));
    const stands = order(this.pack.stands.filter(s => (keep(s, within ? 48 : 60) || plain(s)) && !(!cam.open && shut(s, e, this.pack.shut)) && !(s.out && !within && !cam.open && decked(s, e, this.pack.weather))));
    if (this.stream) {
      const cells = order(this.stream.meta.cells.filter(c => keep(c, within ? 75 : 110)));
      const groups = order(this.cellDraws(cells, g => !(g.byDay && this.look.day < .1) && seen(m, g)));
      return {groups, stands, cells};
    }
    return {groups: order(this.pack.groups.filter(g => !(g.byDay && this.look.day < .1) && keep(g, within ? 75 : 110))).map(g => ({...g, baseVertex: 0})), stands};
  }

  private draw(enc: GPUCommandEncoder, attach: GPURenderPassDescriptor, count: 1 | 4, what: Draws, bind: GPUBindGroup, cam: Camera) {
    // An object with several forms is drawn in the one that suits its size on
    // the screen; in the picture of a room there is no change, only a choice.
    // For the eye and for a film a change of form takes its time, by the clock of each (`turning`).
    const T = count === 4 ? this.turning : null;
    let {groups} = what, runs: Run[] = this.forms.pick(what.stands, cam, T?.clock, T?.mem, T?.keeps);
    if (this.forms.rows) {
      this.device.queue.writeBuffer(this.part, 0, this.forms.changing, 0, this.forms.rows * SPOT / 4);
      for (let r = 0; r < this.forms.rows; r++) { const o = this.forms.from[r] * ENDS; this.changed.set(this.ends.subarray(o, o + ENDS), r * ENDS); }
      this.device.queue.writeBuffer(this.partEnds, 0, this.changed, 0, this.forms.rows * ENDS);
      const D = this.doors.table, T = D[1], stands = new Float32Array(this.forms.rows * 4); for (let r = 0; r < this.forms.rows; r++) stands.set(D.subarray((T + this.forms.from[r]) * 4, (T + this.forms.from[r]) * 4 + 4), r * 4);
      this.device.queue.writeBuffer(this.swing, D.byteLength, stands);
    }
    const p = enc.beginRenderPass(attach), K = this.pack.kinds.list;
    p.setBindGroup(0, this.bind0); p.setBindGroup(1, bind);
    // Under way the sea is wake.ts's: sky and far sea first, near her the mesh after all that is solid.
    const steams = count === 4 && this.steaming, ours = () => { p.setBindGroup(0, this.bind0); p.setBindGroup(1, bind); };
    if (steams) { this.wake!.sky(p); ours(); } else { p.setPipeline(this.pipes['sky' + count]); p.draw(3); }
    let tris = 0, pipe = '';
    const use = (name: string) => { if (name !== pipe) p.setPipeline(this.pipes[(pipe = name) + count]); };
    // Glass one looks into waits for all that is solid, to spare work that gets
    // hidden. Silk and coal do not: drawn late, they would themselves cover what
    // was painted behind them (.45 ms at an open furnace).
    const late = (as?: Clear) => as === 'cut' || as === 'bead';
    // Wires come between: over all that is solid, for it shows through them,
    // and before the panes. The farthest first.
    // Where smoke is they wait until it is drawn: plume-wire.wgsl.
    const gas = count === 4 && this.gas ? this.plume! : null;
    const wires = (p: GPURenderPassEncoder, last = false) => {
      const use = (name: string) => { const own = gas?.wire[name + (last ? 'In' : 'Out')]; if (own) { p.setPipeline(own); pipe = ''; } else if (name !== pipe) p.setPipeline(this.pipes[(pipe = name) + count]); };
      if (gas) gas.bindWires(p);
      p.setVertexBuffer(0, this.vb); p.setVertexBuffer(1, this.lb); p.setIndexBuffer(this.ib, 'uint32');
      for (const g of groups) if (g.as === 'wire') { use('wire'); p.drawIndexed(g.count, 1, g.from, g.baseVertex); tris += g.count / 3; }
      if (!runs.length) return;
      p.setVertexBuffer(0, this.kvb); p.setVertexBuffer(1, this.klb); p.setIndexBuffer(this.kib, 'uint32');
      for (const part of this.forms.rows ? [false, true] : [false]) {
        p.setVertexBuffer(2, part ? this.part : this.sb); p.setVertexBuffer(3, part ? this.partEnds : this.eb);
        for (const s of runs) if (!!s.part === part) {
          if (this.stream) {
            const got = this.stream.resolveKind(s.kind); if (!got) continue;
            for (const r of K[got.name].ranges) if (r.as === 'wire' && !(last && part)) { use(part ? 'wirePart' : 'wireMany'); p.drawIndexed(r.count, s.count, got.slot.iOff + r.from, got.slot.vOff, s.first); tris += r.count / 3 * s.count; }
          } else {
            for (const r of K[s.kind].ranges) if (r.as === 'wire' && !(last && part)) { use(part ? 'wirePart' : 'wireMany'); p.drawIndexed(r.count, s.count, r.from, 0, s.first); tris += r.count / 3 * s.count; }
          }
        }
      }
    };
    for (const glass of [false, true]) {
      if (glass && count === 4 && this.peopled) { this.people!.draw(p, this.bind0, bind); ours(); pipe = ''; }
      // Panes go on from the farthest to the nearest.
      if (glass && count === 4 && this.berg?.on) { this.berg.draw(p, this.bind0, bind); ours(); pipe = ''; }
      if (glass && count === 4 && this.deckIce?.on) { this.deckIce.draw(p, this.bind0, bind); ours(); pipe = ''; }
      if (glass && steams) { this.wake!.near(p); ours(); pipe = ''; }
      if (glass) { groups = [...groups].reverse(); runs = [...runs].reverse(); wires(p); if (gas) this.wiresIn = p => wires(p, true); }
      const base = glass ? 'glass' : 'solid'; let seen = 0;
      p.setVertexBuffer(0, this.vb); p.setVertexBuffer(1, this.lb); p.setIndexBuffer(this.ib, 'uint32');
      for (const g of groups) if (g.glass === glass && g.as !== 'wire') { if (late(g.as)) { seen++; continue; } use(g.as ?? base); if (this.flags && g.byDay && !g.as) { tris += this.flags.draw(p, g); p.setVertexBuffer(0, this.vb); p.setVertexBuffer(1, this.lb); p.setIndexBuffer(this.ib, 'uint32'); continue; } p.drawIndexed(g.count, 1, g.from, g.baseVertex); tris += g.count / 3; }
      if (seen) for (const g of groups) if (late(g.as)) { use(g.as); p.drawIndexed(g.count, 1, g.from, g.baseVertex); tris += g.count / 3; }
      if (!runs.length) continue;
      p.setVertexBuffer(0, this.kvb); p.setVertexBuffer(1, this.klb); p.setVertexBuffer(2, this.sb); p.setIndexBuffer(this.kib, 'uint32');
      // What is whole first, then the few that change, from a table of their own.
      for (const clear of glass ? [false] : [false, true]) for (const part of [false, true]) {
        if (part && !this.forms.rows) continue;
        p.setVertexBuffer(2, part ? this.part : this.sb); p.setVertexBuffer(3, part ? this.partEnds : this.eb);
        for (const s of runs) if (!!s.part === part) {
          if (this.stream) {
            const got = this.stream.resolveKind(s.kind); if (!got) continue;
            for (const r of K[got.name].ranges) if (r.glass === glass && (glass || late(r.as) === clear) && r.as !== 'wire') { use((r.as ?? base) + (part ? 'Part' : 'Many')); p.drawIndexed(r.count, s.count, got.slot.iOff + r.from, got.slot.vOff, s.first); tris += r.count / 3 * s.count; }
          } else {
            for (const r of K[s.kind].ranges) if (r.glass === glass && (glass || late(r.as) === clear) && r.as !== 'wire') { use((r.as ?? base) + (part ? 'Part' : 'Many')); p.drawIndexed(r.count, s.count, r.from, 0, s.first); tris += r.count / 3 * s.count; }
          }
        }
      }
    }
    if (steams) this.wake!.spray(p);
    if (count === 4 && this.berg?.on) this.berg.spray(p, this.bind0, bind);
    if (count === 4) { ours(); this.lanterns?.draw(p); }
    p.end();
    // Fire close by never keeps still, nor does a flag, so the page must go on drawing.
    const burns = (r: {as?: Clear}) => r.as === 'coal' || r.as === 'flame';
    if (count === 4) this.stirring = groups.some(g => burns(g) && away(g, cam.eye) < 9 || this.flags && !cam.still && g.byDay && away(g, cam.eye) < 80) || what.stands.some(s => away(s, cam.eye) < 9 && K[s.kind].ranges.some(burns));
    if (count === 4 && this.peopled) this.stirring = true; // nor do people
    this.triangles = tris;
  }

  // Picture of a room from its middle, for polished surfaces to mirror.
  // A side is drawn each frame, so that walking about does not stall. `whole`
  // finishes it at once, for a finished picture or a room jumped into.
  private lookNow() { return (this.burning.length ? 'hand ' + this.burning.join(' ') + '/' : '') + this.look.day.toFixed(2) + '/' + this.look.lamp.toFixed(2) + (this.film ? '/' + this.film.toFixed(2) + '/' + this.sunk + this.look.mood : ''); }
  private begin(name: string) {
    const d = this.device, room = this.pack.probes[name];
    this.job?.cube.destroy(); this.job?.depth.destroy();
    this.sunMap('room', room.probe);
    this.job = {name, look: this.lookNow(), face: 0, unit: this.unit,
      cube: d.createTexture({size: [PROBE, PROBE, 6], format: HDR, mipLevelCount: 8, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC}),
      depth: d.createTexture({size: [PROBE, PROBE], format: DEPTH, usage: GPUTextureUsage.RENDER_ATTACHMENT}),
      near: {
        groups: this.stream
          ? this.cellDraws(this.stream.meta.cells.filter(c => away(c, room.probe) < 40 || inLine(room, c)))
          : this.pack.groups.filter(g => away(g, room.probe) < 40 || inLine(room, g)).map(g => ({...g, baseVertex: 0})),
        stands: this.pack.stands.filter(s => away(s, room.probe) < 25),
      }};
  }
  private side() {
    const j = this.job!, d = this.device, eye = this.pack.probes[j.name].probe;
    if (j.face < 6) {
      const [f, u] = ([[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, -1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]] as [Vec3, Vec3][])[j.face];
      // Cube faces are left-handed, so each is taken mirrored.
      const cam = {eye, view: viewMatrix(eye, f, u), proj: lens(1, -1, -1, 1), focal: PROBE / 2}, m = multiplyMat4(cam.proj, cam.view) as Float32Array;
      // A mirror shows its room in the mood of that room, wherever one stands.
      this.uniforms(cam, null, this.sunRoom, this.film ? moodFrom(this.moods.at(eye, this.look.day, this.sunk)) : null, j.unit);
      const enc = d.createCommandEncoder();
      this.draw(enc, {colorAttachments: [{view: j.cube.createView({dimension: '2d', baseArrayLayer: j.face, arrayLayerCount: 1, baseMipLevel: 0, mipLevelCount: 1}), loadOp: 'clear', storeOp: 'store'}], depthStencilAttachment: {view: j.depth.createView(), depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'discard'}}, 1,
        {groups: j.near.groups.filter(g => seen(m, g)), stands: j.near.stands.filter(s => seen(m, s))}, this.bindRoom, cam);
      d.queue.submit([enc.finish()]); j.face++;
      return;
    }
    this.mips(j.cube, HDR); this.soften(j.cube); j.depth.destroy();
    // All rooms lie in one array, so that each surface may ask for its own. The
    // map keeps the order they were made or last mirrored in: the oldest gives way.
    let layer = this.cubes.get(j.name)?.layer ?? this.cubes.size; this.cubes.delete(j.name);
    if (layer >= KEPT) { const [old, c] = this.cubes.entries().next().value!; layer = c.layer; this.cubes.delete(old); }
    const enc = d.createCommandEncoder();
    for (let mipLevel = 0, n = PROBE; mipLevel < 8; mipLevel++, n >>= 1) enc.copyTextureToTexture({texture: j.cube, mipLevel}, {texture: this.pictures, mipLevel, origin: [0, 0, layer * 6]}, [n, n, 6]);
    d.queue.submit([enc.finish()]); j.cube.destroy();
    this.cubes.set(j.name, {layer, look: j.look, unit: j.unit}); this.job = null;
  }
  // Sees to it that the rooms mirrored from here have their pictures, and names them.
  private mirrorOf(name: string | undefined, eye: Vec3, whole: boolean): string[] {
    const look = this.lookNow(), fresh = (n: string) => this.cubes.get(n)?.look === look, P = this.pack.probes, rooms = choose(P, this.doors.list, eye, name, AHEAD);
    const now = (n: string) => { if (this.job?.name !== n || this.job.look !== look) this.begin(n); while (this.job) this.side(); };
    if (whole) for (const n of rooms) { if (!fresh(n)) now(n); }
    else if (name && !this.cubes.has(name)) now(name);
    else if (this.job) this.side();
    else {
      const next = [...rooms, ...Object.keys(P).filter(n => away(P[n], eye) < reachOf(P[n], AHEAD)).sort((a, b) => away(P[a], eye) - away(P[b], eye)).slice(0, 8)].find(n => !fresh(n));
      if (next) this.begin(next);
    }
    for (const n of rooms) { const c = this.cubes.get(n); if (c) { this.cubes.delete(n); this.cubes.set(n, c); } }
    return rooms;
  }
  busy() { return !!this.job || !!this.mine?.mixing || !!this.stream?.dirty || (this.people instanceof Folk && this.people.loading > 0); }
  // Forms of things that change by time: the page's eye by the clock on the wall, a film by its own.
  // A still, and whatever is drawn beside the page, has neither: one form each, by size alone.
  private mine?: Memory; private reel?: Memory; private reelAt = 0; private turning: {clock: number; mem: Memory; keeps?: boolean} | null = null;
  newReel() { this.reel = undefined; this.reelAt = 0; this.people?.begin(this.look.day < .1, this.time); }

  // Her sides for the sea to mirror (sides.ts). Taken anew when the light has
  // changed, one side in a frame and not oftener than every half second.
  private flanks!: GPUTexture; private flankDepth!: GPUTexture; private flankLook = ['', '']; private flankAt = 0;
  private herSides(whole: boolean, now: number) {
    const look = this.lookNow() + this.works.shape, d = this.device;
    for (const i of [0, 1]) {
      if (this.flankLook[i] === look || (!whole && this.flankLook[i] && now - this.flankAt < 500)) continue;
      const s = sideCamera(i), cam: Camera = {eye: s.eye, view: viewMatrix(s.eye, s.forward, [0, 0, 1]), proj: lens(-s.across, s.across, -s.up, s.up), focal: s.focal};
      this.uniforms(cam, null, this.sunRoom, this.film ? moodFrom(this.moods.at([130, -40, 15], this.look.day, this.sunk)) : null, 1);
      // No haze on the way, the width of a pixel here, and no sea or sky.
      d.queue.writeBuffer(this.frame, 63 * 4, new Float32Array([0])); d.queue.writeBuffer(this.frame, 103 * 4, new Float32Array([2 / (cam.proj[5] * SIDE.h)])); d.queue.writeBuffer(this.frame, 134 * 4, new Float32Array([1]));
      const enc = d.createCommandEncoder(), depth = this.flankDepth.createView({dimension: '2d', baseArrayLayer: i, arrayLayerCount: 1});
      this.draw(enc, {colorAttachments: [{view: this.flanks.createView({dimension: '2d', baseArrayLayer: i, arrayLayerCount: 1, baseMipLevel: 0, mipLevelCount: 1}), loadOp: 'clear', storeOp: 'store'}], depthStencilAttachment: {view: depth, depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store'}}, 1, this.choose(cam), this.bindRoom, cam);
      d.queue.submit([enc.finish()]); this.mips(this.flanks, HDR);
      this.flankLook[i] = look; this.flankAt = now; if (!whole) return;
    }
  }

  private sized(w: number, h: number) {
    if (this.targets?.w === w && this.targets?.h === h) return this.targets;
    for (const t of this.targets?.all ?? []) t.destroy();
    const d = this.device, R = GPUTextureUsage.RENDER_ATTACHMENT, B = GPUTextureUsage.TEXTURE_BINDING;
    const make = (format: GPUTextureFormat, size: number[], sampleCount = 1, usage = R | B) => d.createTexture({format, size, sampleCount, usage});
    const t: any = {w, h, ms: make(HDR, [w, h], 4, R), depth: make(DEPTH, [w, h], 4), hdr: make(HDR, [w, h], 1, R | B | GPUTextureUsage.COPY_SRC), copy: make(HDR, [w, h], 1, B | GPUTextureUsage.COPY_DST), wet: make(DEPTH, [w, h], 1, R | B), ao: make('r8unorm', [w, h])};
    t.glow = Array.from({length: 6}, (_, i) => make(HDR, [Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))], 1, R | B | GPUTextureUsage.COPY_SRC));
    t.air = make(HDR, [Math.max(2, w >> 1), Math.max(2, h >> 1)]);
    // The last frame, for what polish mirrors: its picture, which changes places with `hdr`, and its depth made small.
    t.hdrLast = make(HDR, [w, h], 1, R | B | GPUTextureUsage.COPY_SRC); t.depthLast = make(SMALL, [Math.max(1, w >> 1), Math.max(1, h >> 1)]);
    t.all = [t.ms, t.depth, t.hdr, t.copy, t.wet,t.ao, t.air, t.hdrLast, t.depthLast, ...t.glow];
    return this.targets = t;
  }

  // Read the brightness of the last picture, as an eye would, and settle
  // towards an exposure that suits it.
  private async meter(tex: GPUTexture) {
    if (this.metering) return;
    // Of the picture just drawn: the page may draw another before this is read.
    const m = this.mood, g = this.film, unit = this.unit, most = 1 / this.worth;
    this.metering = true;
    const d = this.device, row = Math.ceil(tex.width * 8 / 256) * 256, buf = d.createBuffer({size: row * tex.height, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ});
    try {
      const enc = d.createCommandEncoder(); enc.copyTextureToBuffer({texture: tex}, {buffer: buf, bytesPerRow: row}, [tex.width, tex.height]); d.queue.submit([enc.finish()]);
      await buf.mapAsync(GPUMapMode.READ);
      const u = new Uint16Array(buf.getMappedRange()), half = (v: number) => { const e = v >> 10 & 31, m = v & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : m / 1024 * 2 ** -14; };
      const all: number[] = [];
      for (let y = 0; y < tex.height; y++) for (let x = 0; x < tex.width; x++) { const i = y * row / 2 + x * 4; all.push(half(u[i]) * .24 + half(u[i + 1]) * .66 + half(u[i + 2]) * .1); }
      all.sort((a, b) => a - b);
      // Leave out the darkest corners and the lamps themselves.
      const mid = all.slice(Math.floor(all.length * .12), Math.ceil(all.length * .94)); this.mean = Math.exp(mid.reduce((s, v) => s + Math.log(v + 1e-4), 0) / mid.length) / unit;
      // An eye forgets how light it was elsewhere. From a room lit by lamps alone
      // (up to 1 in their own unit) to the open deck (.3 and more) the unit goes
      // over evenly, so that what follows sees 1 to .3 all the way.
      const own = this.unit = most > 1 ? most ** (1 - Math.max(0, Math.min(1, Math.log(this.mean * most) / Math.log(.3 * most)))) : 1, mean = this.mean * own;
      this.wanted = Math.min(9, Math.max(.2, .56 / Math.pow(mean, .82)));
      // The film keeps dark places dark: the eye makes up for a part only.
      if (m && g) this.wanted *= (Math.min(m.most, Math.max(.04, m.key / Math.pow(mean, m.adapt))) / this.wanted) ** g;
      this.wanted *= own;
    } finally { buf.destroy(); this.metering = false; }
  }
  settled() { if (this.film && (!this.moods.still || this.lamping)) return false; return !this.look.auto || Math.abs(Math.log(this.look.exposure / this.wanted)) < .01; }

  // After a cut to another place the eye does not walk there: for the next few
  // pictures the light is taken as it is found.
  private fresh = 0; cut() { this.fresh = 20; this.mine?.forget(); }
  // `film`: seconds of a film whose picture this is, else null.
  render(cam: Camera, w: number, h: number, scale = 1, target?: GPUTextureView, whole = !!target, film: number | null = null) {
    this.turning = film !== null ? {clock: film, mem: this.reel ??= this.forms.memory(), keeps: true} : target ? null : {clock: performance.now() / 1000, mem: this.mine ??= this.forms.memory()};
    const d = this.device, W = w * scale, H = h * scale, t = this.sized(W, H), began = performance.now();
    const cut = !target && this.fresh > 0; if (cut) this.fresh--;
    if (this.look.auto && !target) { const k = cut ? 1 : 1 - Math.exp(-Math.min(.1, (began - this.last) / 1000) * 5); this.look.exposure *= (this.wanted / this.look.exposure) ** k; }
    this.unit = Math.max(1, Math.min(1 / this.worth, this.look.auto ? this.unit : this.look.exposure / 2)); // 1 by night, whatever it was by day
    this.moods.as = this.look.mood;
    const dt = Math.min(.1, (began - this.last) / 1000), m = this.mood = this.film ? this.moods.walk(cam.eye, this.look.day, this.sunk, whole ? this.filming ?? undefined : cut ? undefined : dt) : null;
    this.last = began;
    const what = this.choose(cam); this.works.show(what.stands, cam.eye, cam.focal);
    if (this.stream) {
      this.stream.flushCommits(1);
      this.stream.dirty = this.stream.pendingCommits > 0;
      // Throttle shadow/probe refreshes to at most once every 3s (or when a streaming burst settles)
      // so arriving chunks never cause back-to-back 4096x4096 shadow + cubemap stalls!
      if (this.streamEnvDirty && (began - this.streamEnvAt > 3000 || (this.stream.activeDownloads === 0 && this.stream.pendingCommits === 0 && began - this.streamEnvAt > 800))) {
        this.streamEnvDirty = false;
        this.streamEnvAt = began;
        if (this.sunFarStale) { this.sunMap('far'); this.sunFarStale = false; this.flankLook = ['', '']; }
        this.nearAt = [1e9, 0, 0];
        for (const c of this.cubes.values()) c.look = '';
      }
      if (this.stream.shouldUpdate(cam.eye)) {
        const needed = new Set<string>();
        for (const run of this.forms.pick(what.stands, cam)) needed.add(run.kind);
        this.stream.update(cam, what.cells!, what.stands, needed);
      }
    }
    for (const row of this.doors.changed) d.queue.writeBuffer(this.swing, row * 16, this.doors.table as any, row * 4, 4);
    this.doors.changed.clear();
    // The film has a lower sun, and one that sets; the shade it throws is drawn anew when it moves.
    const noon = norm(cam.still && this.look.sun || this.pack.daylight.sun), sun = m ? sunAt(this.look.day, noon) : {dir: noon, left: 1}, moved = Math.hypot(...sun.dir.map((v, i) => v - this.sun.dir[i])) > .003;
    this.sun = moved ? sun : {dir: this.sun.dir, left: sun.left}; if (moved) { this.sunMap('far'); this.nearAt = [1e9, 0, 0]; }
    // A machine at work throws its shade anew ten times a second close by, and
    // into the wide map when it has stopped. By night too: the light of the sky
    // throws one, and boat 7 left hers hanging on the plating as she went down.
    if (this.works.stale && (whole || began - this.shaded > 100)) { this.shaded = began; this.nearAt = [1e9, 0, 0]; if (whole || !this.works.busy) { if (!moved) this.sunMap('far'); this.works.stale = false; } }
    const flying = !!this.flags && this.look.day >= .1; // by night they are taken in, as choose() has it
    if (flying) { const g = m ? this.film : 0, view = multiplyMat4(cam.proj, cam.view) as Float32Array; this.flags!.step({t: this.time, wind: way(this.time, this.flooding && this.flood ? this.flood.time : null, this.ordered).speed, still: !!cam.still, sun: this.sun.dir, through: this.pack.daylight.sunColor.map((v, i) => v * (1 + (m ? m.sun * m.ray[i] * this.sun.left - 1 : 0) * g)) as Vec3, near: b => away(b, cam.eye) < 60 || seen(view, b as Box)}); }
    const name = roomAt(this.pack.probes, cam.eye); this.rooms = this.mirrorOf(name, cam.eye, whole);
    if (!name) this.herSides(whole, began); // from a room the sea is a strip far off: the last picture will do
    const plume = this.smoking(), below = aboard(cam.eye, this.pack.weather) && cam.eye[2] < 17, shaded = plume?.shades(this.sun, this.look.day, below);
    const people = this.people?.on && !cam.still && !cam.open && !this.flooding ? this.people : null, sunny = !!people && this.look.day >= .1, shadeNear = sunny ? people!.shades(this.shadowNear) : this.shadowNear;
    [t.hdr, t.hdrLast] = [t.hdrLast, t.hdr]; const bind = shaded ? this.second(t, shadeNear, plume!.shade) : this.second(t, shadeNear);
    // Keep the fine shadow map a little ahead of the eye; for an eye far off, on what fills the middle of
    // its picture. It lay in empty air there, and the wide map, 7 cm a point, loses the shade of a pipe .2
    // from its wall and breaks that of a wire into dots (funnel 3 in st0386: owner's notes 21, 27, 30).
    const V = cam.view, look: Vec3 = [-V[2], -V[6], -V[10]], far = aboard(cam.eye, this.pack.weather) ? null : farSeen(cam, (o, d) => this.cast(o, d, 900)?.t), c = far ?? cam.eye.map((v, i) => v + look[i] * 14) as Vec3;
    if (Math.hypot(...c.map((v, i) => v - this.nearAt[i])) > (far && !whole ? 10 : 4)) this.sunMap('near', c);
    this.uniforms(cam, name ? this.pack.probes[name] : null); t.seen = multiplyMat4(cam.proj, cam.view); t.unit = this.unit;
    const hot = this.shimmer && !cam.still ? heat.near(this.hots, cam.eye, V, this.flooding && this.flood ? this.flood.time : null, this.drowned, p => { const q = this.flooding && this.flood ? this.flood.at(...p) : null; return !q || q.top < p[2]; }) : [];
    const L = this.look, u = new Float32Array(m || hot.length ? 256 : 36);
    u.set([W, H, w, h], 16); u.set([L.exposure / this.unit, L.shade, L.glow, L.grey ? 1 : 0], 20); u.set([cam.near ?? NEAR, cam.focal * scale, Math.max(0, Math.min(1, Math.log(L.exposure / 60) / Math.log(10))) /* decks settle at .5 to 6, the wheelhouse at 50, rooms in lamplight at 500 and more */, L.contrast], 24);
    if (m) { u[28] = this.time; this.graded(u, cam, m, whole, dt); }
    if (hot.length) { u.set([this.time, hot.length, V[8], V[9]], 28); hot.forEach((q, i) => u.set(q, heat.ROW + i * 4)); }
    d.queue.writeBuffer(this.postU, 0, u);
    const enc = d.createCommandEncoder(); this.flags?.cast(enc, this.pipes.shadow, this.bindSun, flying);
    if (people) { people.step(this.time, this.look.day < .1); const s = this.seaFor(cam); this.peopled = people.prepare(enc, cam, W, H, [-s.trim, -s.list], sunny ? {m: this.sunNear, at: this.nearAt, map: this.shadowNear, wide: NEAR_R, deep: 210} : null); } else this.peopled = false;
    const gas = plume?.prepare(enc, cam, W, H, {t: this.flooding && this.flood ? this.flood.time : this.time, night: this.flooding && !!this.flood, ordered: this.ordered}, this.seaFor(cam), this.sun, this.look.day, below); this.gas = !!gas;
    const night = this.flooding ? this.flood : null, all = t.seen as Float32Array, lies = this.seaFor(cam), sea = (x: number, y: number) => lies.level + lies.trim * (x - MID) + lies.list * y;
    this.lanterns?.prepare(cam.eye, cam.focal * scale, [W, H]);
    const berg = this.berg; if (berg) { berg.prepare(night ? night.time : null, cam.eye, cam.focal * scale, [W, H], lies, sea, (lo, hi) => seen(all, {lo, hi} as Box)); berg.reflect(enc, this.bind0, bind); }
    this.deckIce?.prepare(night ? night.time : null, cam.eye, sea, (lo, hi) => seen(all, {lo, hi} as Box));
    if ((this.ordered > 0 || this.flooding) && !this.wake && this.wakeArgs && !this.wakePromise) {
      this.wakePromise = Wake.load(this.device, this.wakeArgs, HDR, DEPTH).then(w => { this.wake = w; }).catch(e => { console.error(e); });
    }
    this.steaming = !!this.wake?.prepare(enc, this.time, night ? night.time : null, this.ordered, cam.eye, [W, H], cam.focal * scale, sea, (lo, hi) => seen(all, {lo, hi} as Box), shaded ? plume!.shade : this.clearSky, berg ?? undefined, cam.still || cam.open || !this.rides ? undefined : swellNow(this.time, night ? night.time : null, this.ordered, this.look.day));
    this.draw(enc, {colorAttachments: [{view: t.ms.createView(), resolveTarget: t.hdr.createView(), loadOp: 'clear', storeOp: 'discard'}], depthStencilAttachment: {view: t.depth.createView(), depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store'}}, 4, what, bind, cam);
    if (people instanceof Folk) people.ask(enc, t.depth.createView(), multiplyMat4(cam.proj, cam.view) as Float32Array);
    const pass =(pipe: string, view: GPUTextureView, use: Record<number, GPUBindingResource>, load: GPULoadOp = 'clear') => {
      const p = enc.beginRenderPass({colorAttachments: [{view, loadOp: load, storeOp: 'store'}]}), P = this.pipes[pipe];
      p.setPipeline(P); p.setBlendConstant([.62, .62, .62, .62]) /* fsUp */; p.setBindGroup(0, d.createBindGroup({layout: P.getBindGroupLayout(0), entries: Object.entries(use).map(([k, resource]) => ({binding: +k, resource}))})); p.draw(3); p.end();
    };
    const U = {buffer: this.postU}, S = this.linear ??= d.createSampler({magFilter: 'linear', minFilter: 'linear'});
    pass('ao', t.ao.createView(), {0: U, 2: t.depth.createView()});
    const down = (n: number) => { for (let i = 0; i < n; i++) if (i) pass('down', t.glow[i].createView(), {1: t.glow[i - 1].createView(), 5: S}); else pass('downFirst', t.glow[0].createView(), {0: U, 1: t.hdr.createView(), 2: t.depth.createView()}); };
    if (this.flooding && this.flood) {
      const m = multiplyMat4(cam.proj, cam.view) as Float32Array, e = cam.eye, within = aboard(e, this.pack.weather);
      this.flood.prepare(enc, (lo, hi) => { const b = {lo, hi}, far = away(b, e); if (cam.open) return seen(m, b); return far < (within ? 75 : 170) && (!within || Math.max(lo[2] - e[2], e[2] - hi[2]) < 9) && (within || hi[2] > 17) && seen(m, b); }, this.time, e);
      // The picture made small tells the water how light it is round about.
      down(4); this.flood.draw(enc, t, cam, cam.focal * scale, cam.near ?? NEAR, this.bind0, bind, W, H, this.unit / L.exposure);
    }
    if (gas) plume!.draw(enc, t, this.bind0, bind, this.wiresIn);
    this.gas = false; this.wiresIn = null;
    if (m && m.thick * this.film > 1e-5) {
      pass('air', t.air.createView(), {0: U, 2: t.depth.createView(), 5: S, 6: this.shadowNear.createView(), 7: this.sight});
      pass('airOn', t.hdr.createView(), {0: U, 1: t.air.createView(), 2: t.depth.createView()}, 'load');
    }
    down(t.glow.length); this.keep(enc, t.depth, t.depthLast);
    for (let i = t.glow.length - 1; i > 0; i--) pass('up', t.glow[i - 1].createView(), {1: t.glow[i].createView(), 5: S}, 'load');
    pass(target ? 'toneFile' : 'tone', target ?? this.context.getCurrentTexture().createView(), {0: U, 1: t.hdr.createView(), 2: t.depth.createView(), 3: t.ao.createView(), 4: t.glow[0].createView(), 5: S});
    d.queue.submit([enc.finish()]);
    this.lastGlow = t.glow[5];
    // From here until the graphics card has finished, for the page to judge by.
    if (!target) { this.waiting++; void d.queue.onSubmittedWorkDone().then(() => { this.waiting--; this.latency = performance.now() - began; }); }
    if (this.look.auto && !target && !this.taking) void this.meter(t.glow[5]);
    this.frameMs = performance.now() - began;
  }
  private linear?: GPUSampler; private lastGlow?: GPUTexture;

  // A finished picture as PNG, whatever the size of the window. `film`: its second in a film (film.ts),
  // or it follows from `filming`.
  async picture(cam: Camera, w: number, h: number, scale = 2, film: number | null = this.filming === null ? null : this.reelAt += this.filming): Promise<Blob> {
    const d = this.device, row = Math.ceil(w * 4 / 256) * 256;
    const tex = d.createTexture({size: [w, h], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC}), buf = d.createBuffer({size: row * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ});
    // The page goes on drawing its own view meanwhile, but must not measure it: the finished picture would get the light of the other.
    this.taking = true;
    try {
    if (this.stream) {
      if (this.clothPromise && this.look.day >= .1) await this.clothPromise;
      if ((this.ordered > 0 || this.flooding) && !this.wake && this.wakeArgs) {
        this.wakePromise ??= Wake.load(this.device, this.wakeArgs, HDR, DEPTH).then(w => { this.wake = w; }).catch(e => { console.error(e); });
        await this.wakePromise;
      }
      const what = this.choose(cam);
      const needed = new Set<string>();
      for (const run of this.forms.pick(what.stands, cam)) needed.add(run.kind);
      const name = roomAt(this.pack.probes, cam.eye);
      const probeNames = choose(this.pack.probes, this.doors.list, cam.eye, name, AHEAD);
      const probeObjs = probeNames.map(n => this.pack.probes[n]).filter(Boolean);
      const V = cam.view, lookDir: Vec3 = [-V[2], -V[6], -V[10]];
      const nearC = cam.eye.map((v, i) => v + lookDir[i] * 14) as Vec3;
      await this.stream.ensureFor(cam, what.cells!, what.stands, needed, probeObjs, nearC);
      this.sunMap('far'); this.nearAt = [1e9, 0, 0]; this.sunFarStale = false;
      this.cubes.clear(); this.flankLook = ['', ''];
    }
    // Twice, the first without a last frame: what polish mirrors must not hang on what was drawn before.
    const folk = this.people instanceof Folk ? this.people : null, once = () => { if (folk) folk.still = true; try { this.render(cam, w, h, scale, tex.createView(), true, film); } finally { if (folk) folk.still = false; } };
    if (folk) { once(); for (let n = 0; (n < 3 || folk.coming.size) && n < 60; n++) { await folk.heard; await Promise.all(folk.coming); once(); } }
    if (this.targets) this.targets.seen = null; once(); once();
    if (this.look.auto) { while (this.metering) await new Promise(r => setTimeout(r, 5)); once(); await this.meter(this.lastGlow!); this.look.exposure = this.wanted; once();
      // The air of the film is as bright as the room was measured, and is itself measured: again until it stands, or a picture would depend on what was drawn before it. So is the unit by day.
      for (let n = 0; (this.film || this.worth < 1) && n < 12; n++) { const was = this.mean; await this.meter(this.lastGlow!); this.look.exposure = this.wanted; once(); if (Math.abs(Math.log(this.mean / was)) < .004) break; } }
    this.taken = {exposure: this.look.exposure, mean: this.mean, unit: this.unit};
    } finally { this.taking = false; }
    const enc = d.createCommandEncoder(); enc.copyTextureToBuffer({texture: tex}, {buffer: buf, bytesPerRow: row}, [w, h]); d.queue.submit([enc.finish()]);
    await buf.mapAsync(GPUMapMode.READ);
    const src = new Uint8Array(buf.getMappedRange()), img = new ImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(src.subarray(y * row, y * row + w * 4), y * w * 4);
    buf.destroy(); tex.destroy();
    const c = new OffscreenCanvas(w, h); c.getContext('2d')!.putImageData(img, 0, 0);
    return c.convertToBlob({type: 'image/png'});
  }

  // First thing a ray meets. Agrees with the picture: it reads the same data.
  cast(o: Vec3, d: Vec3, far = 500, things = true): Hit | null { return this.solid.cast(o, d, far, things); }
}
