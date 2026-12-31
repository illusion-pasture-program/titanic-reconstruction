// Streaming runtime: fixed-budget GPU/CPU pools with LRU eviction, spatial cell &
// kind-pack streaming, progressive BC7 texture mip streaming, and screenshot barrier.
import type {Box, Camera, Clear, Group, Package, Probe, Stand} from './renderer';
import type {Vec3} from '../../src/engine/math';
import {BIG, packedOf, type Packed} from './sheets';
import {inLine} from './mirror';
import {multiplyMat4} from '../../src/engine/math';

export interface StreamRange extends Box {
  out: boolean; byDay?: boolean; glass: boolean; as?: Clear; from: number; count: number;
}
export interface StreamCell extends Box {
  id: number; out: boolean; nv: number; ni: number; bytes: number;
  shellFrom: number; shellCount: number; textures: number[]; ranges: StreamRange[];
}
export interface StreamKindPack { id: number; bytes: number; nv: number; ni: number }
export interface StreamTexMeta {
  name: string; width: number; maps: number; colorHighEnd: number; normalHighEnd: number; lowMip: number;
}
export interface StreamManifest {
  format: number; version: string; hasFlood: boolean; floodEnd: number;
  hasHull: boolean; hasLamps: boolean; hasTexLow: boolean; texMeta: StreamTexMeta[];
  shell: {nv: number; ni: number; bytes: number};
  cells: StreamCell[]; kindPacks: StreamKindPack[];
}

export interface DrawItem extends Group { baseVertex: number }
export interface KindSlot { vOff: number; iOff: number; nv: number; ni: number }

const STRIDE = 32, LIGHT_STRIDE = 8, NEAR = 0.05;
const MAX_CONCURRENT = 6;
// Fixed GPU memory budgets (~680 MB total geometry+light, levels off forever):
export const SHIP_POOL_VERTS = 10_000_000, SHIP_POOL_INDICES = 30_000_000;
export const KIND_POOL_VERTS = 7_000_000, KIND_POOL_INDICES = 21_000_000;

export async function gunzip(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw Error(`${url}: HTTP ${r.status}`);
  return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

function unshuffle(src: Uint8Array, dst: Uint8Array, count: number, stride: number) {
  for (let b = 0; b < stride; b++) {
    const off = b * count;
    for (let i = 0; i < count; i++) dst[i * stride + b] = src[off + i];
  }
}

export function decodeCell(buf: ArrayBuffer): {nv: number; ni: number; verts: Uint8Array; lights: Uint8Array; indices: Uint32Array} {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4C4C4543) throw Error('Bad CELL magic');
  const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), flags = dv.getUint32(12, true);
  const useU16 = (flags & 1) !== 0;
  let at = 16;
  const verts = new Uint8Array(nv * STRIDE);
  unshuffle(new Uint8Array(buf, at, nv * STRIDE), verts, nv, STRIDE);
  at += nv * STRIDE;
  const lights = new Uint8Array(nv * LIGHT_STRIDE);
  unshuffle(new Uint8Array(buf, at, nv * LIGHT_STRIDE), lights, nv, LIGHT_STRIDE);
  at += nv * LIGHT_STRIDE;
  let indices: Uint32Array;
  if (useU16) {
    const raw = new Uint8Array(ni * 2);
    unshuffle(new Uint8Array(buf, at, ni * 2), raw, ni, 2);
    const u16 = new Uint16Array(raw.buffer);
    indices = new Uint32Array(ni);
    for (let i = 0; i < ni; i++) indices[i] = u16[i];
  } else {
    const raw = new Uint8Array(ni * 4);
    unshuffle(new Uint8Array(buf, at, ni * 4), raw, ni, 4);
    indices = new Uint32Array(raw.buffer);
  }
  return {nv, ni, verts, lights, indices};
}

export interface DecodedKindPack {
  totalNv: number; totalNi: number;
  verts: Uint8Array; lights: Uint8Array; indices: Uint32Array;
  records: {kindId: number; vOff: number; nv: number; iOff: number; ni: number}[];
}

export function decodeKindPack(buf: ArrayBuffer): DecodedKindPack {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4341504B) throw Error('Bad KPAC magic');
  const nKinds = dv.getUint32(4, true), totalNv = dv.getUint32(8, true), totalNi = dv.getUint32(12, true), flags = dv.getUint32(16, true);
  const useU16 = (flags & 1) !== 0;
  let at = 20;
  const records: DecodedKindPack['records'] = [];
  for (let i = 0; i < nKinds; i++) {
    records.push({
      kindId: dv.getUint32(at, true),
      vOff: dv.getUint32(at + 4, true),
      nv: dv.getUint32(at + 8, true),
      iOff: dv.getUint32(at + 12, true),
      ni: dv.getUint32(at + 16, true),
    });
    at += 20;
  }
  const verts = new Uint8Array(totalNv * STRIDE);
  unshuffle(new Uint8Array(buf, at, totalNv * STRIDE), verts, totalNv, STRIDE);
  at += totalNv * STRIDE;
  const lights = new Uint8Array(totalNv * LIGHT_STRIDE);
  unshuffle(new Uint8Array(buf, at, totalNv * LIGHT_STRIDE), lights, totalNv, LIGHT_STRIDE);
  at += totalNv * LIGHT_STRIDE;
  let indices: Uint32Array;
  if (useU16) {
    const raw = new Uint8Array(totalNi * 2);
    unshuffle(new Uint8Array(buf, at, totalNi * 2), raw, totalNi, 2);
    const u16 = new Uint16Array(raw.buffer);
    indices = new Uint32Array(totalNi);
    for (let i = 0; i < totalNi; i++) indices[i] = u16[i];
  } else {
    const raw = new Uint8Array(totalNi * 4);
    unshuffle(new Uint8Array(buf, at, totalNi * 4), raw, totalNi, 4);
    indices = new Uint32Array(raw.buffer);
  }
  return {totalNv, totalNi, verts, lights, indices, records};
}

export interface LowTexRecord {
  colorHead: Packed; normalHead: Packed;
  colorLow: Uint8Array; normalLow: Uint8Array;
}

export function decodeTexLow(buf: ArrayBuffer): LowTexRecord[] {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x574F4C54) throw Error('Bad TLOW magic');
  const count = dv.getUint32(4, true);
  let at = 8;
  const out: LowTexRecord[] = [];
  const readOne = () => {
    const headBytes = buf.slice(at, at + 64); at += 64;
    const len = dv.getUint32(at, true); at += 4;
    const data = new Uint8Array(buf, at, len); at += len;
    // Construct a minimal Packed header directly from the 64-byte header
    const hv = new DataView(headBytes);
    const width = hv.getUint32(8, true), n = hv.getUint32(12, true), maps = hv.getUint32(16, true) === 1, png = hv.getUint32(20, true);
    const levels: Packed['levels'] = [];
    let o = 64;
    for (let i = 0; i < n; i++) { const size = Math.max(4, width >> i); levels.push({at: o, bytes: size * size, row: size * 4, size}); o += size * size; }
    return {head: {width, height: width, maps, png, levels} as Packed, data};
  };
  for (let i = 0; i < count; i++) {
    const c = readOne(), n = readOne();
    out.push({colorHead: c.head, normalHead: n.head, colorLow: c.data, normalLow: n.data});
  }
  return out;
}

// Simple coalescing free-list allocator for a 1D span [0..capacity)
class FreeList {
  private free: {off: number; len: number}[];
  used = 0;
  constructor(public readonly capacity: number, reserved = 0) {
    this.free = reserved < capacity ? [{off: reserved, len: capacity - reserved}] : [];
    this.used = reserved;
  }
  alloc(len: number): number {
    if (len === 0) return 0;
    for (let i = 0; i < this.free.length; i++) {
      const s = this.free[i];
      if (s.len >= len) {
        const off = s.off;
        if (s.len === len) this.free.splice(i, 1);
        else { s.off += len; s.len -= len; }
        this.used += len;
        return off;
      }
    }
    return -1;
  }
  release(off: number, len: number) {
    if (len === 0) return;
    this.used -= len;
    let i = 0;
    while (i < this.free.length && this.free[i].off < off) i++;
    this.free.splice(i, 0, {off, len});
    if (i + 1 < this.free.length && this.free[i].off + this.free[i].len === this.free[i + 1].off) {
      this.free[i].len += this.free[i + 1].len;
      this.free.splice(i + 1, 1);
    }
    if (i > 0 && this.free[i - 1].off + this.free[i - 1].len === this.free[i].off) {
      this.free[i - 1].len += this.free[i].len;
      this.free.splice(i, 1);
    }
  }
}

const away = (b: Box, p: Vec3) => Math.hypot(...p.map((v, i) => Math.max(b.lo[i] - v, 0, v - b.hi[i])));
function seen(m: Float32Array, b: Box) {
  let left = 0, right = 0, low = 0, high = 0, back = 0;
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? b.hi[0] : b.lo[0], y = i & 2 ? b.hi[1] : b.lo[1], z = i & 4 ? b.hi[2] : b.lo[2];
    const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (X < -W) left++; if (X > W) right++; if (Y < -W) low++; if (Y > W) high++; if (W < NEAR) back++;
  }
  return left < 8 && right < 8 && low < 8 && high < 8 && back < 8;
}

interface CellEntry {
  state: 'unloaded' | 'loading' | 'loaded' | 'failed';
  vOff: number; iOff: number; nv: number; ni: number;
  lastUsed: number; failAt: number;
  draws: DrawItem[] | null;
  shellDraw: DrawItem | null;
  promise?: Promise<void>;
}

interface KindPackEntry {
  state: 'unloaded' | 'loading' | 'loaded' | 'failed';
  vOff: number; iOff: number; nv: number; ni: number;
  lastUsed: number; failAt: number;
  kindNames: string[];
  promise?: Promise<void>;
}

export interface StreamHooks {
  onCellLoad: (cell: StreamCell, verts: Uint8Array, indices: Uint32Array) => void;
  onCellDrop: (id: number) => void;
  onKindLoad: (name: string, verts: Uint8Array, indices: Uint32Array) => void;
  onKindDrop: (name: string) => void;
  onArrive: (box: Box | null, isOut: boolean) => void;
  onTexUpgrade: (texIdx: number, colorMips: ArrayBuffer, normalMips: ArrayBuffer) => void;
}

export class StreamManager {
  readonly meta: StreamManifest;
  readonly ver: string;
  private shipV: FreeList; private shipI: FreeList;
  private kindV: FreeList; private kindI: FreeList;
  private cells: CellEntry[];
  private packs: KindPackEntry[];
  private kindSlots = new Map<string, KindSlot>();
  private kindNamesById: string[] = [];
  private kindPackOf = new Map<string, number>();
  private texState: ('low' | 'loading' | 'high' | 'failed')[];
  private texPromise: (Promise<void> | null)[];
  private frame = 1;
  private inFlight = 0;
  private texInFlight = 0;
  private pinnedCells = new Set<number>();
  private pinnedPacks = new Set<number>();
  private lastEye: Vec3 = [1e9, 0, 0];
  private lastUpdate = 0;
  private metaLoaded = false;
  private metaPromise: Promise<void> | null = null;
  private workers: Worker[] = [];
  private workerNext = 0;
  private reqId = 1;
  private pendingReqs = new Map<number, {resolve: (v: any) => void; reject: (e: Error) => void}>();
  private commitQueue: (() => void)[] = [];
  private immediateCommit = false;
  evictions = 0;
  cellsLoaded = 0;
  kindPacksLoaded = 0;
  texHighLoaded = 0;
  dirty = false;
  get activeDownloads() { return this.inFlight; }
  get pendingCommits() { return this.commitQueue.length; }

  private initWorkers() {
    if (typeof Worker === 'undefined') return;
    for (let i = 0; i < 2; i++) {
      const w = new Worker(new URL('./stream-worker.ts', import.meta.url), {type: 'module'});
      w.onmessage = (ev: MessageEvent) => {
        const {reqId, ok, result, error} = ev.data;
        const p = this.pendingReqs.get(reqId);
        if (!p) return;
        this.pendingReqs.delete(reqId);
        if (ok) p.resolve(result);
        else p.reject(new Error(error));
      };
      w.onerror = err => console.warn('Stream worker error:', err);
      this.workers.push(w);
    }
  }

  private decodeInWorker<T>(kind: 'cell' | 'kind', url: string): Promise<T> {
    if (!this.workers.length) {
      return gunzip(url).then(buf => (kind === 'cell' ? decodeCell(buf) : decodeKindPack(buf)) as unknown as T);
    }
    const absUrl = new URL(url, globalThis.location?.href).href;
    const reqId = this.reqId++;
    const w = this.workers[this.workerNext++ % this.workers.length];
    return new Promise<T>((resolve, reject) => {
      this.pendingReqs.set(reqId, {resolve, reject});
      w.postMessage({reqId, kind, url: absUrl});
    });
  }

  flushCommits(maxPerFrame = 1) {
    let n = 0;
    while (n < maxPerFrame && this.commitQueue.length > 0) {
      const fn = this.commitQueue.shift()!;
      fn();
      n++;
    }
  }

  constructor(
    private device: GPUDevice,
    private base: string,
    private texBase: string,
    private pack: Package,
    private vb: GPUBuffer, private lb: GPUBuffer, private ib: GPUBuffer,
    private kvb: GPUBuffer, private klb: GPUBuffer, private kib: GPUBuffer,
    private hooks: StreamHooks,
    shellNv: number, shellNi: number,
  ) {
    this.meta = (pack as any).stream as StreamManifest;
    this.ver = `?v=${this.meta.version}`;
    this.shipV = new FreeList(SHIP_POOL_VERTS, shellNv);
    this.shipI = new FreeList(SHIP_POOL_INDICES, shellNi);
    this.kindV = new FreeList(KIND_POOL_VERTS, 0);
    this.kindI = new FreeList(KIND_POOL_INDICES, 0);
    this.cells = this.meta.cells.map(c => ({
      state: 'unloaded', vOff: 0, iOff: 0, nv: 0, ni: 0, lastUsed: 0, failAt: 0,
      draws: null,
      shellDraw: c.shellCount > 0 ? {out: c.out, glass: false, from: c.shellFrom, count: c.shellCount, lo: c.lo, hi: c.hi, baseVertex: 0} : null,
    }));
    this.packs = this.meta.kindPacks.map(() => ({state: 'unloaded', vOff: 0, iOff: 0, nv: 0, ni: 0, lastUsed: 0, failAt: 0, kindNames: []}));
    for (const [name, k] of Object.entries(pack.kinds.list) as [string, any][]) {
      this.kindNamesById[k.id] = name;
      this.kindPackOf.set(name, k.pack);
    }
    this.texState = this.meta.texMeta.map(() => 'low');
    this.texPromise = this.meta.texMeta.map(() => null);
    this.initWorkers();
  }

  cellDrawsFor(id: number): DrawItem[] | DrawItem | null {
    const e = this.cells[id];
    if (!e) return null;
    if (e.state === 'loaded') { e.lastUsed = this.frame; return e.draws; }
    return e.shellDraw;
  }

  cellSlot(id: number): {vOff: number; iOff: number} | null {
    const e = this.cells[id];
    if (!e || e.state !== 'loaded') return null;
    e.lastUsed = this.frame;
    return e;
  }

  kindSlot(name: string): KindSlot | null {
    const s = this.kindSlots.get(name);
    if (!s) return null;
    const pid = this.kindPackOf.get(name);
    if (pid !== undefined && this.packs[pid]) this.packs[pid].lastUsed = this.frame;
    return s;
  }

  // Fallback to far form if the requested kind isn't loaded yet
  resolveKind(name: string): {name: string; slot: KindSlot} | null {
    const s = this.kindSlot(name);
    if (s) return {name, slot: s};
    const far = this.pack.kinds.list[name]?.forms?.far?.kind;
    if (far) {
      const fs = this.kindSlot(far);
      if (fs) return {name: far, slot: fs};
    }
    return null;
  }

  // Check if the cell containing p is loaded; if not, request it at high priority.
  // Returns true if loaded OR if it failed / has been waited on too long (shell floor is safe!).
  private doorWait = new Map<number, number>();
  cellReadyAt(p: Vec3): boolean {
    for (const c of this.meta.cells) {
      if (c.out) continue;
      if (p[0] >= c.lo[0] && p[0] <= c.hi[0] && p[1] >= c.lo[1] && p[1] <= c.hi[1] && p[2] >= c.lo[2] && p[2] <= c.hi[2]) {
        const e = this.cells[c.id];
        if (e.state === 'loaded' || e.state === 'failed') { this.doorWait.delete(c.id); return true; }
        const first = this.doorWait.get(c.id) ?? Date.now();
        if (!this.doorWait.has(c.id)) this.doorWait.set(c.id, first);
        if (e.state === 'unloaded') void this.loadCell(c.id);
        return Date.now() - first > 1500; // never trap the visitor if network stalls
      }
    }
    return true;
  }

  // Lazy-load meta.json.gz on first part inspection click
  async ensureMeta(): Promise<void> {
    if (this.metaLoaded) return;
    if (!this.metaPromise) {
      this.metaPromise = gunzip(`${this.base}meta.json.gz${this.ver}`).then(buf => {
        const m = JSON.parse(new TextDecoder().decode(buf));
        this.pack.parts = m.parts;
        this.pack.kinds.parts = m.kindsParts;
        this.metaLoaded = true;
      });
    }
    return this.metaPromise;
  }

  private evictShip(needV: number, needI: number, eye: Vec3): boolean {
    const force = this.pinnedCells.size > 0;
    const cands: {id: number; lastUsed: number; dist: number}[] = [];
    for (let id = 0; id < this.cells.length; id++) {
      const e = this.cells[id];
      if (e.state !== 'loaded' || this.pinnedCells.has(id)) continue;
      if (!force && this.frame - e.lastUsed <= 4) continue;
      const dist = away(this.meta.cells[id], eye);
      if (!force && dist < 18) continue;
      cands.push({id, lastUsed: e.lastUsed, dist});
    }
    cands.sort((a, b) => a.lastUsed - b.lastUsed || b.dist - a.dist);
    for (const c of cands) {
      const e = this.cells[c.id];
      this.shipV.release(e.vOff, e.nv);
      this.shipI.release(e.iOff, e.ni);
      e.state = 'unloaded'; e.nv = 0; e.ni = 0; e.draws = null;
      this.cellsLoaded--; this.evictions++;
      this.hooks.onCellDrop(c.id);
      if (this.shipV.capacity - this.shipV.used >= needV && this.shipI.capacity - this.shipI.used >= needI) {
        return true;
      }
    }
    return cands.length > 0;
  }

  private evictKind(needV: number, needI: number): boolean {
    const force = this.pinnedPacks.size > 0;
    const cands: {id: number; lastUsed: number}[] = [];
    for (let id = 0; id < this.packs.length; id++) {
      const e = this.packs[id];
      if (e.state !== 'loaded' || this.pinnedPacks.has(id)) continue;
      if (!force && this.frame - e.lastUsed <= 4) continue;
      cands.push({id, lastUsed: e.lastUsed});
    }
    cands.sort((a, b) => a.lastUsed - b.lastUsed);
    for (const c of cands) {
      const e = this.packs[c.id];
      this.kindV.release(e.vOff, e.nv);
      this.kindI.release(e.iOff, e.ni);
      for (const name of e.kindNames) {
        this.kindSlots.delete(name);
        this.hooks.onKindDrop(name);
      }
      e.kindNames = [];
      e.state = 'unloaded'; e.nv = 0; e.ni = 0;
      this.kindPacksLoaded--; this.evictions++;
      if (this.kindV.capacity - this.kindV.used >= needV && this.kindI.capacity - this.kindI.used >= needI) return true;
    }
    return cands.length > 0;
  }

  loadCell(id: number, eye: Vec3 = this.lastEye): Promise<void> {
    const e = this.cells[id];
    if (!e) return Promise.resolve();
    if (e.state === 'loaded') { e.lastUsed = this.frame; return Promise.resolve(); }
    if (e.state === 'loading' && e.promise) return e.promise;
    if (e.state === 'failed' && performance.now() - e.failAt < 15000) return Promise.resolve();

    e.state = 'loading';
    this.inFlight++;
    const cell = this.meta.cells[id];
    e.promise = this.decodeInWorker<ReturnType<typeof decodeCell>>('cell', `${this.base}cells/c${id}.bin.gz${this.ver}`).then(dec => {
      const commit = () => {
        let vOff = this.shipV.alloc(dec.nv), iOff = this.shipI.alloc(dec.ni);
        while (vOff < 0 || iOff < 0) {
          if (vOff >= 0) { this.shipV.release(vOff, dec.nv); vOff = -1; }
          if (iOff >= 0) { this.shipI.release(iOff, dec.ni); iOff = -1; }
          if (!this.evictShip(dec.nv, dec.ni, eye)) break;
          vOff = this.shipV.alloc(dec.nv); iOff = this.shipI.alloc(dec.ni);
        }
        if (vOff < 0 || iOff < 0) {
          if (vOff >= 0) this.shipV.release(vOff, dec.nv);
          if (iOff >= 0) this.shipI.release(iOff, dec.ni);
          e.state = 'unloaded';
          return;
        }
        this.device.queue.writeBuffer(this.vb, vOff * STRIDE, dec.verts as any);
        this.device.queue.writeBuffer(this.lb, vOff * LIGHT_STRIDE, dec.lights as any);
        this.device.queue.writeBuffer(this.ib, iOff * 4, dec.indices as any);
        e.vOff = vOff; e.iOff = iOff; e.nv = dec.nv; e.ni = dec.ni;
        e.draws = cell.ranges.map(r => ({...r, from: iOff + r.from, baseVertex: vOff}));
        e.state = 'loaded'; e.lastUsed = this.frame;
        this.cellsLoaded++; this.dirty = true;
        this.hooks.onCellLoad(cell, dec.verts, dec.indices);
        this.hooks.onArrive(cell, cell.out);
      };
      if (this.immediateCommit) commit();
      else {
        this.commitQueue.push(commit);
        this.dirty = true;
      }
    }).catch(err => {
      console.warn(`Cell ${id} failed to load:`, err?.message ?? err);
      e.state = 'failed'; e.failAt = performance.now();
    }).finally(() => {
      this.inFlight--;
      e.promise = undefined;
    });
    return e.promise;
  }

  loadKindPack(packId: number): Promise<void> {
    const e = this.packs[packId];
    if (!e) return Promise.resolve();
    if (e.state === 'loaded') { e.lastUsed = this.frame; return Promise.resolve(); }
    if (e.state === 'loading' && e.promise) return e.promise;
    if (e.state === 'failed' && performance.now() - e.failAt < 15000) return Promise.resolve();

    e.state = 'loading';
    this.inFlight++;
    e.promise = this.decodeInWorker<DecodedKindPack>('kind', `${this.base}kinds/k${packId}.bin.gz${this.ver}`).then(dec => {
      const commit = () => {
        let vOff = this.kindV.alloc(dec.totalNv), iOff = this.kindI.alloc(dec.totalNi);
        while (vOff < 0 || iOff < 0) {
          if (vOff >= 0) { this.kindV.release(vOff, dec.totalNv); vOff = -1; }
          if (iOff >= 0) { this.kindI.release(iOff, dec.totalNi); iOff = -1; }
          if (!this.evictKind(dec.totalNv, dec.totalNi)) break;
          vOff = this.kindV.alloc(dec.totalNv); iOff = this.kindI.alloc(dec.totalNi);
        }
        if (vOff < 0 || iOff < 0) {
          if (vOff >= 0) this.kindV.release(vOff, dec.totalNv);
          if (iOff >= 0) this.kindI.release(iOff, dec.totalNi);
          e.state = 'unloaded';
          return;
        }
        this.device.queue.writeBuffer(this.kvb, vOff * STRIDE, dec.verts as any);
        this.device.queue.writeBuffer(this.klb, vOff * LIGHT_STRIDE, dec.lights as any);
        this.device.queue.writeBuffer(this.kib, iOff * 4, dec.indices as any);
        e.vOff = vOff; e.iOff = iOff; e.nv = dec.totalNv; e.ni = dec.totalNi;
        e.kindNames = [];
        for (const rec of dec.records) {
          const name = this.kindNamesById[rec.kindId];
          if (!name) continue;
          e.kindNames.push(name);
          this.kindSlots.set(name, {vOff: vOff + rec.vOff, iOff: iOff + rec.iOff, nv: rec.nv, ni: rec.ni});
          const kv = dec.verts.subarray(rec.vOff * STRIDE, (rec.vOff + rec.nv) * STRIDE);
          const ki = dec.indices.subarray(rec.iOff, rec.iOff + rec.ni);
          this.hooks.onKindLoad(name, kv, ki);
        }
        e.state = 'loaded'; e.lastUsed = this.frame;
        this.kindPacksLoaded++; this.dirty = true;
        this.hooks.onArrive(null, false);
      };
      if (this.immediateCommit) commit();
      else {
        this.commitQueue.push(commit);
        this.dirty = true;
      }
    }).catch(err => {
      console.warn(`Kind pack ${packId} failed to load:`, err?.message ?? err);
      e.state = 'failed'; e.failAt = performance.now();
    }).finally(() => {
      this.inFlight--;
      e.promise = undefined;
    });
    return e.promise;
  }

  loadTexHigh(texIdx: number): Promise<void> {
    if (texIdx < 0 || texIdx >= this.texState.length) return Promise.resolve();
    if (this.texState[texIdx] === 'high') return Promise.resolve();
    if (this.texState[texIdx] === 'loading' && this.texPromise[texIdx]) return this.texPromise[texIdx]!;
    if (this.texState[texIdx] === 'failed') return Promise.resolve();

    const tm = this.meta.texMeta[texIdx];
    if (!tm || tm.colorHighEnd <= 64) { this.texState[texIdx] = 'high'; return Promise.resolve(); }
    this.texState[texIdx] = 'loading';
    this.inFlight++;
    this.texInFlight++;
    const fetchRange = async (ch: 'color' | 'normal', end: number) => {
      const r = await fetch(`${this.texBase}${tm.name}.${ch}.bin`, {headers: {Range: `bytes=64-${end - 1}`}});
      if (!r.ok) throw Error(`tex ${tm.name}.${ch} HTTP ${r.status}`);
      const buf = await r.arrayBuffer();
      // If a server ignored Range and returned the full file, slice the high mips
      return r.status === 206 ? buf : buf.slice(64, end);
    };
    const p = Promise.all([
      fetchRange('color', tm.colorHighEnd),
      fetchRange('normal', tm.normalHighEnd),
    ]).then(([col, nrm]) => {
      this.hooks.onTexUpgrade(texIdx, col, nrm);
      this.texState[texIdx] = 'high';
      this.texHighLoaded++; this.dirty = true;
    }).catch(err => {
      console.warn(`Tex ${tm.name} high mips failed:`, err?.message ?? err);
      this.texState[texIdx] = 'failed';
    }).finally(() => {
      this.inFlight--;
      this.texInFlight--;
      this.texPromise[texIdx] = null;
    });
    this.texPromise[texIdx] = p;
    return p;
  }

  // Prime the starting view before first step. On the title screen (`exterior=true`),
  // load all 13 exterior cells + exterior far stands (~43 MB) so the whole ship fades in crisp!
  async prime(eye: Vec3, vp?: Float32Array, onStep?: (done: number, total: number, bytesDone: number, bytesTotal: number) => void, exterior = false): Promise<void> {
    this.lastEye = [...eye] as Vec3;
    const K = this.pack.kinds.list as Record<string, any>;
    const jobs: {run: () => Promise<void>; bytes: number}[] = [];
    if (this.meta.texMeta[0]?.name === 'storeWear') jobs.push({run: () => this.loadTexHigh(0), bytes: 4_000_000});
    if (exterior) {
      for (const c of this.meta.cells) if (c.out) jobs.push({run: () => this.loadCell(c.id, eye), bytes: c.bytes || 2_000_000});
      const kpacks = new Set<number>();
      for (const s of this.pack.stands) {
        if (!s.out) continue;
        const k = K[s.kind];
        if (!k) continue;
        const target = k.forms?.far?.kind && K[k.forms.far.kind] ? K[k.forms.far.kind] : k;
        kpacks.add(target.pack);
      }
      for (const pid of kpacks) jobs.push({run: () => this.loadKindPack(pid), bytes: this.meta.kindPacks[pid]?.bytes || 250_000});
    } else {
      const cands = this.meta.cells
        .map(c => ({c, d: away(c, eye), vis: vp ? seen(vp, c) : true}))
        .filter(x => x.d < 18 || (x.c.out && x.vis && x.d < 32))
        .sort((a, b) => (a.d < 6 ? 0 : 1) - (b.d < 6 ? 0 : 1) || a.d - b.d)
        .slice(0, 5);
      const kpacks = new Set<number>();
      for (const s of this.pack.stands) {
        const d = away(s, eye);
        if (d > 18) continue;
        const k = K[s.kind];
        if (!k) continue;
        if (d > 10 && k.forms?.far?.kind && K[k.forms.far.kind]) kpacks.add(K[k.forms.far.kind].pack);
        else kpacks.add(k.pack);
        if (kpacks.size >= 6) break;
      }
      for (const {c} of cands) jobs.push({run: () => this.loadCell(c.id, eye), bytes: c.bytes || 2_000_000});
      for (const pid of kpacks) jobs.push({run: () => this.loadKindPack(pid), bytes: this.meta.kindPacks[pid]?.bytes || 500_000});
    }
    const totalBytes = jobs.reduce((s, j) => s + j.bytes, 0);
    let done = 0, bytesDone = 0, idx = 0;
    this.immediateCommit = true;
    try {
      const worker = async () => {
        while (idx < jobs.length) {
          const j = jobs[idx++];
          try { await j.run(); } finally {
            done++; bytesDone += j.bytes;
            onStep?.(done, jobs.length, bytesDone, totalBytes);
          }
        }
      };
      await Promise.all(Array.from({length: Math.min(8, jobs.length)}, worker));
    } finally {
      this.immediateCommit = false;
    }
  }

  // Called each frame from render() to schedule background streaming & LRU touch
  shouldUpdate(eye: Vec3): boolean {
    const now = performance.now();
    const moved = Math.hypot(eye[0] - this.lastEye[0], eye[1] - this.lastEye[1], eye[2] - this.lastEye[2]);
    return moved >= 2.0 || now - this.lastUpdate >= 280;
  }
  update(cam: Camera, visibleCells: StreamCell[], visibleStands: Stand[], neededKinds: Set<string>) {
    this.frame++;
    const eye = cam.eye;
    const now = performance.now();
    this.lastEye = [...eye] as Vec3;
    this.lastUpdate = now;

    if (this.inFlight >= MAX_CONCURRENT) return;

    const geoQueue: {pri: number; dist: number; run: () => void}[] = [];
    const texQueue: {dist: number; run: () => void}[] = [];
    const queuedPacks = new Set<number>();
    const queuedTex = new Set<number>();

    const visSet = new Set(visibleCells.map(c => c.id));
    for (const c of this.meta.cells) {
      const e = this.cells[c.id];
      if (e.state === 'loaded') {
        if (visSet.has(c.id)) e.lastUsed = this.frame;
        continue;
      }
      if (e.state === 'loading' || (e.state === 'failed' && now - e.failAt < 15000)) continue;
      const d = away(c, eye);
      if (d < 15) geoQueue.push({pri: 0, dist: d, run: () => { void this.loadCell(c.id, eye); }});
      else if (visSet.has(c.id)) geoQueue.push({pri: 1, dist: d, run: () => { void this.loadCell(c.id, eye); }});
    }

    const K = this.pack.kinds.list as Record<string, any>;
    for (const s of visibleStands) {
      const d = away(s, eye);
      const base = K[s.kind];
      if (!base) continue;
      const farName = base.forms?.far?.kind;
      if (farName && K[farName]) {
        const fp = K[farName].pack;
        const pe = this.packs[fp];
        if (pe && pe.state === 'unloaded' && !queuedPacks.has(fp)) {
          queuedPacks.add(fp);
          geoQueue.push({pri: d < 16 ? 0 : 1, dist: d, run: () => { void this.loadKindPack(fp); }});
        }
      }
      for (const name of [s.kind, base.forms?.near?.kind]) {
        if (!name || !neededKinds.has(name)) continue;
        const k = K[name];
        if (!k) continue;
        const pid = k.pack;
        const pe = this.packs[pid];
        if (pe && pe.state === 'unloaded' && !queuedPacks.has(pid)) {
          queuedPacks.add(pid);
          geoQueue.push({pri: d < 14 ? 0 : 1, dist: d, run: () => { void this.loadKindPack(pid); }});
        }
      }
    }

    // High-res textures for loaded visible cells & kinds (interleaved so rooms sharpen immediately)
    for (const c of visibleCells) {
      if (this.cells[c.id].state !== 'loaded') continue;
      const d = away(c, eye);
      for (const ti of c.textures) {
        if (this.texState[ti] === 'low' && !queuedTex.has(ti)) {
          queuedTex.add(ti);
          texQueue.push({dist: d, run: () => { void this.loadTexHigh(ti); }});
        }
      }
    }
    for (const name of neededKinds) {
      const k = K[name];
      if (!k?.textures) continue;
      for (const ti of k.textures) {
        if (this.texState[ti] === 'low' && !queuedTex.has(ti)) {
          queuedTex.add(ti);
          texQueue.push({dist: 10, run: () => { void this.loadTexHigh(ti); }});
        }
      }
    }

    geoQueue.sort((a, b) => a.pri - b.pri || a.dist - b.dist);
    texQueue.sort((a, b) => a.dist - b.dist);
    // Priority 0 geometry (current room & immediate neighbors) ALWAYS goes first!
    for (const item of geoQueue) {
      if (item.pri > 0 || this.inFlight >= MAX_CONCURRENT) break;
      item.run();
    }
    // Priority 1 visible geometry & distant visible stands go BEFORE high-res textures
    // (low-res mips are already loaded, whereas unloaded stands are completely invisible!).
    for (const item of geoQueue) {
      if (item.pri !== 1 || this.inFlight >= MAX_CONCURRENT) continue;
      item.run();
    }
    // Allow high-res texture upgrades in any remaining slots (up to 2 concurrent)
    for (const item of texQueue) {
      if (this.inFlight >= MAX_CONCURRENT || this.texInFlight >= 2) break;
      item.run();
    }
    // Fill any remaining slots with lower-priority items
    for (const item of geoQueue) {
      if (item.pri <= 1) continue;
      if (this.inFlight >= MAX_CONCURRENT) break;
      item.run();
    }
  }

  // Barrier for finished pictures (shots.mjs / renderer.picture): ensures every cell,
  // kind, and high-res texture needed by `cam`, its probes, and its sun shadows is loaded!
  async ensureFor(
    cam: Camera,
    visibleCells: StreamCell[],
    visibleStands: Stand[],
    neededKinds: Set<string>,
    probes: Probe[],
    sunNearAt: Vec3,
  ): Promise<void> {
    this.frame += 10;
    const visCellIds = new Set<number>(visibleCells.map(c => c.id));
    const extraCellIds = new Set<number>();
    const packIds = new Set<number>();
    const texIds = new Set<number>();
    const K = this.pack.kinds.list as Record<string, any>;
    const indoors = probes.length > 0;

    // 1. Extra cells for reflections (probes) and sun shadows (only nearby when indoors so we never overflow the pool)
    for (const c of this.meta.cells) {
      if (visCellIds.has(c.id)) continue;
      if (c.out && (!indoors || away(c, cam.eye) < 55)) { extraCellIds.add(c.id); continue; }
      if (away(c, sunNearAt) < (indoors ? 22 : 35)) { extraCellIds.add(c.id); continue; }
      for (const p of probes) {
        if (away(c, p.probe) < 35 || inLine(p, c)) { extraCellIds.add(c.id); break; }
      }
    }

    // 2. Needed kinds for visible stands + stands near probes & shadows
    for (const name of neededKinds) {
      const k = K[name];
      if (k) { packIds.add(k.pack); for (const ti of k.textures ?? []) texIds.add(ti); }
    }
    for (const s of visibleStands) {
      const k = K[s.kind];
      if (k) { packIds.add(k.pack); for (const ti of k.textures ?? []) texIds.add(ti); }
    }
    for (const s of this.pack.stands) {
      let needFar = false, needBase = false;
      if (s.out && (!indoors || away(s, cam.eye) < 55)) needFar = true;
      else if (away(s, sunNearAt) < 25) needFar = true;
      for (const p of probes) if (away(s, p.probe) < 25) needBase = true;
      if (!needFar && !needBase) continue;
      const k = K[s.kind];
      if (!k) continue;
      const target = needBase ? k : (k.forms?.far?.kind && K[k.forms.far.kind] ? K[k.forms.far.kind] : k);
      packIds.add(target.pack);
      for (const ti of target.textures ?? []) texIds.add(ti);
    }

    // 3. Textures for all required cells + storeWear
    if (this.meta.texMeta[0]?.name === 'storeWear') texIds.add(0);
    for (const cid of visCellIds) for (const ti of this.meta.cells[cid].textures) texIds.add(ti);
    for (const cid of extraCellIds) for (const ti of this.meta.cells[cid].textures) texIds.add(ti);

    const sortedVis = [...visCellIds].sort((a, b) => away(this.meta.cells[a], cam.eye) - away(this.meta.cells[b], cam.eye));
    const sortedExtra = [...extraCellIds].sort((a, b) => away(this.meta.cells[a], cam.eye) - away(this.meta.cells[b], cam.eye));
    const sortedPacks = [...packIds];

    // Pin ONLY visible cells & packs so they ALWAYS win pool space over distant shadow/probe cells!
    this.pinnedCells = visCellIds;
    this.pinnedPacks = packIds;
    this.immediateCommit = true;
    this.flushCommits(1e9);
    try {
      const runBatch = async <T>(items: T[], fn: (x: T) => Promise<void>) => {
        let idx = 0;
        const worker = async () => { while (idx < items.length) await fn(items[idx++]); };
        await Promise.all(Array.from({length: Math.min(8, items.length)}, worker));
      };
      await runBatch(sortedVis, id => this.loadCell(id, cam.eye));
      await runBatch(sortedExtra, id => this.loadCell(id, cam.eye));
      await runBatch(sortedPacks, id => this.loadKindPack(id));
      await runBatch([...texIds], id => this.loadTexHigh(id));
    } finally {
      this.immediateCommit = false;
      this.pinnedCells = new Set();
      this.pinnedPacks = new Set();
    }
  }

  stats() {
    return {
      cells: `${this.cellsLoaded}/${this.cells.length}`,
      kindPacks: `${this.kindPacksLoaded}/${this.packs.length}`,
      texHigh: `${this.texHighLoaded}/${this.texState.length}`,
      shipVertsM: +(this.shipV.used / 1e6).toFixed(2),
      kindVertsM: +(this.kindV.used / 1e6).toFixed(2),
      evictions: this.evictions,
    };
  }
}
