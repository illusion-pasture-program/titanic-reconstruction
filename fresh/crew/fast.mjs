// Bridge to the multi-threaded Rust analytic engine (fresh/fast).
// Set FRESH_NO_RUST=1 to force the JS fallback for A/B verification.
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const BIN = join(HERE, '../fast/target/release', process.platform === 'win32' ? 'fresh-fast.exe' : 'fresh-fast');

export const hasRust = () => process.env.FRESH_NO_RUST !== '1' && existsSync(BIN);

function runBin(cmd, input) {
  return execFileSync(BIN, [cmd], {input, maxBuffer: 256 * 1024 * 1024});
}

// Growable binary writer
class Writer {
  constructor(cap = 65536) { this.buf = Buffer.allocUnsafe(cap); this.pos = 0; }
  ensure(n) {
    if (this.pos + n <= this.buf.length) return;
    let c = this.buf.length; while (c < this.pos + n) c *= 2;
    const next = Buffer.allocUnsafe(c); this.buf.copy(next, 0, 0, this.pos); this.buf = next;
  }
  u8(v) { this.ensure(1); this.buf[this.pos++] = v; }
  u32(v) { this.ensure(4); this.buf.writeUInt32LE(v >>> 0, this.pos); this.pos += 4; }
  i32(v) { this.ensure(4); this.buf.writeInt32LE(v | 0, this.pos); this.pos += 4; }
  f32(v) { this.ensure(4); this.buf.writeFloatLE(v, this.pos); this.pos += 4; }
  f64(v) { this.ensure(8); this.buf.writeDoubleLE(v, this.pos); this.pos += 8; }
  f32Arr(a) {
    this.u32(a.length);
    const bytes = a.length * 4; this.ensure(bytes);
    if (a instanceof Float32Array) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(this.buf, this.pos); this.pos += bytes; }
    else { for (let i = 0; i < a.length; i++) { this.buf.writeFloatLE(a[i], this.pos); this.pos += 4; } }
  }
  u32Arr(a) {
    this.u32(a.length);
    const bytes = a.length * 4; this.ensure(bytes);
    if (a instanceof Uint32Array || a instanceof Int32Array) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(this.buf, this.pos); this.pos += bytes; }
    else { for (let i = 0; i < a.length; i++) { this.buf.writeUInt32LE(a[i] >>> 0, this.pos); this.pos += 4; } }
  }
  v3(p) { this.ensure(24); this.buf.writeDoubleLE(p[0], this.pos); this.buf.writeDoubleLE(p[1], this.pos + 8); this.buf.writeDoubleLE(p[2], this.pos + 16); this.pos += 24; }
  finish() { return this.buf.subarray(0, this.pos); }
}

export function rustSteelCross(runs, steel, bodiesFn, workFn, made) {
  const w = new Writer(2 * 1024 * 1024);
  w.u32(steel.length);
  for (const m of steel) {
    const parts = bodiesFn(m);
    w.u32(parts.length);
    for (const p of parts) {
      if (p.X) {
        w.u8(0); w.v3(p.o); w.v3(p.X[0]); w.v3(p.X[1]); w.v3(p.X[2]); w.v3(p.half);
      } else if (p.tri) {
        w.u8(2); w.v3(p.tri[0]); w.v3(p.tri[1]); w.v3(p.tri[2]);
      } else {
        w.u8(1); w.v3(p.a); w.v3(p.b); w.f64(p.r);
      }
    }
  }
  const active = [];
  for (const e of runs) if (e.path && !['steel', 'rig', 'coal'].includes(e.sys)) active.push(e);
  w.u32(active.length);
  for (let i = 0; i < active.length; i++) {
    const e = active[i], wk = workFn(e);
    w.u32(i);
    const isRound = !!wk.sec.d;
    w.u8(isRound ? 1 : 0);
    w.f64(isRound ? wk.sec.d / 2 : 0);
    w.f64(isRound ? 0 : wk.sec.w);
    w.f64(isRound ? 0 : wk.sec.h);
    w.u32(wk.line.length);
    for (const p of wk.line) w.v3(p);
    const sides = wk.sides ?? [];
    w.u32(sides.length);
    for (const s of sides) w.v3(s);
  }
  const res = runBin('steel-cross', w.finish());
  const cnt = res.readUInt32LE(0), out = [];
  let off = 4;
  for (let k = 0; k < cnt; k++) {
    const ri = res.readUInt32LE(off), mi = res.readUInt32LE(off + 4);
    const deep = res.readDoubleLE(off + 8);
    const p = [res.readDoubleLE(off + 16), res.readDoubleLE(off + 24), res.readDoubleLE(off + 32)];
    const r = res.readDoubleLE(off + 40);
    off += 48;
    const e = active[ri], m = steel[mi];
    const holes = made.get(m.id);
    if (holes?.some(h => h.run === e.id && h.evidence && Math.hypot(h.at[0] - p[0], h.at[1] - p[1], h.at[2] - p[2]) < .3 && h.d >= 2 * r - .001)) continue;
    out.push({run: e.id, sys: e.sys, by: e.by, steel: m.id, what: m.what, deep, at: p, r});
  }
  return out;
}

export function rustRunsClash(all, W, J, bitsOfFn, flangeBitsFn, halfFn, only) {
  const idToIdx = new Map();
  for (let i = 0; i < all.length; i++) idToIdx.set(all[i].id, i);
  const w = new Writer(4 * 1024 * 1024);
  w.u32(all.length);
  w.u8(only ? 1 : 0);
  for (let i = 0; i < all.length; i++) {
    const e = all[i];
    w.f64(halfFn(W.get(e.id)));
    w.i32(e.inside && idToIdx.has(e.inside) ? idToIdx.get(e.inside) : -1);
    w.u8(!only || only.has(e.id) ? 1 : 0);
  }
  // Pack joints whose both endpoints are in `all`
  const jPairs = [];
  for (const [k, list] of J) {
    const sep = k.indexOf(' | '), aId = k.slice(0, sep), bId = k.slice(sep + 3);
    const ai = idToIdx.get(aId), bi = idToIdx.get(bId);
    if (ai === undefined || bi === undefined) continue;
    jPairs.push([ai, bi, list]);
  }
  w.u32(jPairs.length);
  for (const [ai, bi, list] of jPairs) {
    w.u32(ai); w.u32(bi); w.u32(list.length);
    for (const j of list) {
      w.u8(j.case ? 1 : 0);
      w.v3(j.at);
      if (j.case) { w.v3(j.case[0]); w.v3(j.case[1]); }
    }
  }
  // Pack pieces
  const pieces = [];
  for (let i = 0; i < all.length; i++) {
    const wk = W.get(all[i].id);
    for (const b of bitsOfFn(wk, i)) pieces.push(b);
    for (const b of flangeBitsFn(wk, i)) pieces.push(b);
  }
  w.u32(pieces.length);
  for (const p of pieces) {
    w.u32(p.i);
    const flags = (p.X ? 1 : 0) | (p.flange ? 2 : 0) | (p.ends[0] ? 4 : 0) | (p.ends[1] ? 8 : 0);
    w.u8(flags);
    w.v3(p.a); w.v3(p.b); w.v3(p.W);
    w.f64(p.X ? 0 : p.r);
    if (p.X) {
      w.v3(p.o); w.v3(p.X[0]); w.v3(p.X[1]); w.v3(p.X[2]); w.v3(p.half);
    } else {
      w.v3(p.lo); w.v3(p.hi);
    }
  }
  const res = runBin('runs-clash', w.finish());
  const cnt = res.readUInt32LE(0), out = [];
  let off = 4;
  for (let k = 0; k < cnt; k++) {
    const ai = res.readUInt32LE(off), bi = res.readUInt32LE(off + 4);
    const deep = res.readDoubleLE(off + 8);
    const at = [res.readDoubleLE(off + 16), res.readDoubleLE(off + 24), res.readDoubleLE(off + 32)];
    const flange = res[off + 40] !== 0;
    off += 41;
    const A = all[ai].id, B = all[bi].id;
    out.push({a: A < B ? A : B, b: A < B ? B : A, deep, at, flange});
  }
  return out;
}

// Zero-allocation per-part AABB-pruned raycaster for Ship meshes in tests.
// Replaces brute-force generator scans like `first(a, b, re)` and `crosses(s, of, p, q)`.
export function makeRaycaster(ship) {
  const P = ship.pos, I = ship.idx;
  const parts = ship.parts.map(p => {
    let lx = Infinity, ly = Infinity, lz = Infinity, hx = -Infinity, hy = -Infinity, hz = -Infinity;
    for (let t = p.from; t < p.to; t++) {
      const v = I[t] * 3, x = P[v], y = P[v + 1], z = P[v + 2];
      if (x < lx) lx = x; if (x > hx) hx = x;
      if (y < ly) ly = y; if (y > hy) hy = y;
      if (z < lz) lz = z; if (z > hz) hz = z;
    }
    return {id: p.id, from: p.from, to: p.to, lx, ly, lz, hx, hy, hz};
  });

  function first(a, b, re = null) {
    const ax = a[0], ay = a[1], az = a[2];
    const dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az;
    const rlx = dx < 0 ? ax + dx : ax, rhx = dx < 0 ? ax : ax + dx;
    const rly = dy < 0 ? ay + dy : ay, rhy = dy < 0 ? ay : ay + dy;
    const rlz = dz < 0 ? az + dz : az, rhz = dz < 0 ? az : az + dz;
    let bestT = Infinity, bestId = null;
    for (let pi = 0; pi < parts.length; pi++) {
      const p = parts[pi];
      if (p.hx < rlx || p.lx > rhx || p.hy < rly || p.ly > rhy || p.hz < rlz || p.lz > rhz) continue;
      if (re && !re.test(p.id)) continue;
      for (let t = p.from; t < p.to; t += 3) {
        const i0 = I[t] * 3, i1 = I[t + 1] * 3, i2 = I[t + 2] * 3;
        const p0x = P[i0], p0y = P[i0 + 1], p0z = P[i0 + 2];
        const p1x = P[i1], p1y = P[i1 + 1], p1z = P[i1 + 2];
        const p2x = P[i2], p2y = P[i2 + 1], p2z = P[i2 + 2];
        // Fast triangle AABB reject
        if (p0x < rlx && p1x < rlx && p2x < rlx || p0x > rhx && p1x > rhx && p2x > rhx) continue;
        if (p0y < rly && p1y < rly && p2y < rly || p0y > rhy && p1y > rhy && p2y > rhy) continue;
        if (p0z < rlz && p1z < rlz && p2z < rlz || p0z > rhz && p1z > rhz && p2z > rhz) continue;
        const e1x = p1x - p0x, e1y = p1y - p0y, e1z = p1z - p0z;
        const e2x = p2x - p0x, e2y = p2y - p0y, e2z = p2z - p0z;
        const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x;
        const det = e1x * hx + e1y * hy + e1z * hz;
        if (det > -1e-12 && det < 1e-12) continue;
        const inv = 1 / det;
        const sx = ax - p0x, sy = ay - p0y, sz = az - p0z;
        const u = (sx * hx + sy * hy + sz * hz) * inv;
        if (u < 0 || u > 1) continue;
        const wx = sy * e1z - sz * e1y, wy = sz * e1x - sx * e1z, wz = sx * e1y - sy * e1x;
        const v = (dx * wx + dy * wy + dz * wz) * inv;
        if (v < 0 || u + v > 1) continue;
        const hitT = (e2x * wx + e2y * wy + e2z * wz) * inv;
        if (hitT >= 0 && hitT <= 1 && hitT < bestT) { bestT = hitT; bestId = p.id; }
      }
    }
    return bestId === null ? null : {id: bestId, t: bestT};
  }

  return {first, crosses: (re, a, b) => first(a, b, re)?.id ?? ''};
}

export function rustOpenEnds(places, {chunks, kinds}, placed) {
  if (!places.length) return [];
  const w = new Writer(8 * 1024 * 1024);
  w.u32(places.length);
  for (const q of places) {
    w.v3(q.p); w.v3(q.d); w.f64(q.r);
    w.u32(q.skip.length);
    for (const s of q.skip) { w.i32(s[0]); w.u32(s[1]); w.u32(s[2]); }
  }
  w.u32(chunks.length);
  for (const {pos, idx} of chunks) { w.f32Arr(pos); w.u32Arr(idx); }
  const kindNames = [...kinds.keys()], kindIdx = new Map(kindNames.map((n, i) => [n, i]));
  w.u32(kindNames.length);
  for (const n of kindNames) {
    const list = kinds.get(n) ?? [];
    w.u32(list.length);
    for (const {pos, idx} of list) { w.f32Arr(pos); w.u32Arr(idx); }
  }
  const activePlaced = placed.filter(q => kindIdx.has(q.kind) && kinds.get(q.kind)?.length);
  w.u32(activePlaced.length);
  for (const q of activePlaced) {
    w.u32(kindIdx.get(q.kind));
    w.v3(q.p); w.v3(q.scale); w.f64(q.turn);
  }
  const res = runBin('open-ends', w.finish());
  const cnt = res.readUInt32LE(0), out = [];
  for (let i = 0; i < cnt; i++) out.push(places[res.readUInt32LE(4 + i * 4)]);
  return out;
}

function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

export function rustRoute({o, refs, decks, deckIndex, floors, boxes, builtPath, starts, ends}) {
  const w = new Writer(8 * 1024 * 1024);
  const flat = !!o.w, hw = flat ? o.w / 2 : o.d / 2, hh = flat ? o.h / 2 : o.d / 2;
  const flags = (flat ? 1 : 0) | (o.hot ? 2 : 0) | (o.blind ? 4 : 0) | (o.guide ? 8 : 0);
  w.u8(flags);
  w.f64(hw); w.f64(hh); w.f64(o.r ?? .15); w.f64(o.greed ?? 1.15);
  w.u32(o.most ?? 1_600_000);
  const bp = Buffer.from(builtPath || '', 'utf8');
  w.u32(bp.length); w.ensure(bp.length); bp.copy(w.buf, w.pos); w.pos += bp.length;
  // refs[NI]
  for (let i = 0; i < refs.length; i++) w.f64(refs[i]);
  // decks
  w.u32(decks.length);
  for (const d of decks) {
    w.u8(d.isTankTop ? 1 : 0);
    w.ensure(d.type.length); Buffer.from(d.type.buffer, d.type.byteOffset, d.type.byteLength).copy(w.buf, w.pos); w.pos += d.type.length;
    for (const arr of [d.wx, d.wy, d.below]) {
      const bytes = arr.byteLength; w.ensure(bytes);
      Buffer.from(arr.buffer, arr.byteOffset, bytes).copy(w.buf, w.pos); w.pos += bytes;
    }
  }
  // floors[NI]
  for (let i = 0; i < floors.length; i++) {
    const col = floors[i];
    w.u8(col.length);
    for (const f of col) { w.u8(deckIndex.get(f.d)); w.f64(f.z); }
  }
  // boxes (only active)
  const activeBoxes = boxes.filter(b => !b.off);
  w.u32(activeBoxes.length);
  for (const b of activeBoxes) {
    w.v3(b.lo); w.v3(b.hi);
    w.u32(b.id ? hashStr(b.id) : 0);
    w.u8(b.cable ? 1 : 0);
  }
  // free zones
  const free = o.free ?? [];
  w.u32(free.length);
  for (const f of free) {
    w.v3(f.p); w.f64(f.r);
    const ids = [];
    if (f.id) ids.push(hashStr(f.id));
    if (f.ids) for (const id of f.ids) ids.push(hashStr(id));
    w.u32(ids.length);
    for (const h of ids) w.u32(h);
  }
  // starts
  w.u32(starts.length);
  for (const s of starts) {
    w.i32(s.i); w.i32(s.j); w.i32(s.k);
    let mask = 0;
    if (s.dir != null) for (const d of [].concat(s.dir)) mask |= 1 << d;
    w.u32(mask);
    w.f64(s.cost ?? 0);
  }
  // goals
  w.u32(ends.length);
  for (const e of ends) {
    w.i32(e.i); w.i32(e.j); w.i32(e.k);
    let mask = 0;
    if (e.dir != null) for (const d of [].concat(e.dir)) mask |= 1 << d;
    w.u32(mask);
    w.f64(e.r ?? 0); w.f64(e.up ?? 0);
  }
  const res = runBin('route', w.finish());
  if (!res.length || res[0] === 0) return null;
  let off = 1;
  const cost = res.readDoubleLE(off); off += 8;
  const startIdx = res.readUInt32LE(off); off += 4;
  const endIdx = res.readUInt32LE(off); off += 4;
  const dir0 = res.readUInt32LE(off); off += 4;
  const dir1 = res.readUInt32LE(off); off += 4;
  const tries = res.readUInt32LE(off); off += 4;
  const nPts = res.readUInt32LE(off); off += 4;
  const pts = [];
  for (let p = 0; p < nPts; p++) {
    pts.push([res.readInt32LE(off), res.readInt32LE(off + 4), res.readInt32LE(off + 8)]);
    off += 12;
  }
  return {cost, start: startIdx, end: ends[endIdx].g, dirs: [dir0, dir1], tries, pts};
}

export function rustFiner(ship, lamps, things, {REACH, LEAST, SHARE, THIN, FOOT}) {
  const {pos: P, nrm: N, uv: U, vmat, vpart, vleaf, idx, parts} = ship;
  const nv = P.length / 3, nt = idx.length / 3;
  const totalBytes = 24 + 40 + nv * 3 * 8 + nv * 3 * 4 + nt * 3 * 4 + lamps.length * 24 + things.length * 32 + parts.length * 8;
  const ab = new ArrayBuffer(totalBytes);
  const dv = new DataView(ab);
  let off = 0;
  dv.setUint32(off, nv, true); off += 4;
  dv.setUint32(off, nt, true); off += 4;
  dv.setUint32(off, lamps.length, true); off += 4;
  dv.setUint32(off, things.length, true); off += 4;
  dv.setUint32(off, parts.length, true); off += 4;
  dv.setUint32(off, 0, true); off += 4;
  dv.setFloat64(off, REACH, true); off += 8;
  dv.setFloat64(off, LEAST, true); off += 8;
  dv.setFloat64(off, SHARE, true); off += 8;
  dv.setFloat64(off, THIN, true); off += 8;
  dv.setFloat64(off, FOOT, true); off += 8;

  const posF64 = new Float64Array(ab, off, nv * 3);
  for (let i = 0; i < nv * 3; i++) posF64[i] = P[i];
  off += nv * 3 * 8;
  const nrmF32 = new Float32Array(ab, off, nv * 3);
  for (let i = 0; i < nv * 3; i++) nrmF32[i] = N[i];
  off += nv * 3 * 4;
  const idxU32 = new Uint32Array(ab, off, nt * 3);
  for (let i = 0; i < nt * 3; i++) idxU32[i] = idx[i];
  off += nt * 3 * 4;
  // One by one: with an odd number of vertices and triangles together this does not begin on a multiple of 8, which a
  // Float64Array refuses. The Rust side reads the numbers without a gap.
  for (const l of lamps) for (let k = 0; k < 3; k++) { dv.setFloat64(off, l[k], true); off += 8; }
  for (const t of things) for (let k = 0; k < 4; k++) { dv.setFloat64(off, t[k], true); off += 8; }
  const partU32 = new Uint32Array(ab, off, parts.length * 2);
  for (let i = 0; i < parts.length; i++) { partU32[i * 2] = parts[i].from; partU32[i * 2 + 1] = parts[i].to; }

  const stamp = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const inPath = join(tmpdir(), `fresh-finer-in-${stamp}.bin`);
  const outPath = join(tmpdir(), `fresh-finer-out-${stamp}.bin`);
  try {
    writeFileSync(inPath, Buffer.from(ab));
    const r = spawnSync(BIN, ['finer', inPath, outPath], {stdio: 'inherit'});
    if (r.error || r.status !== 0) throw Error(`fresh-fast finer failed: ${r.error?.message ?? 'exit ' + r.status}`);
    const outBuf = readFileSync(outPath);
    const odv = new DataView(outBuf.buffer, outBuf.byteOffset, outBuf.byteLength);
    let roff = 0;
    const touched1 = odv.getUint32(roff, true); roff += 4;
    const more1 = odv.getUint32(roff, true); roff += 4;
    const touched2 = odv.getUint32(roff, true); roff += 4;
    const more2 = odv.getUint32(roff, true); roff += 4;
    const nMids = odv.getUint32(roff, true); roff += 4;
    const newNt = odv.getUint32(roff, true); roff += 4;

    // Append newly created midpoint vertices directly onto ship arrays (exact same math as finer.mjs).
    for (let m = 0; m < nMids; m++) {
      const a = odv.getUint32(roff, true), b = odv.getUint32(roff + 4, true), c = odv.getUint32(roff + 8, true);
      roff += 12;
      const a3 = a * 3, b3 = b * 3, c3 = c * 3;
      P.push((P[a3] + P[b3]) / 2, (P[a3 + 1] + P[b3 + 1]) / 2, (P[a3 + 2] + P[b3 + 2]) / 2);
      let nx = N[a3] + N[b3], ny = N[a3 + 1] + N[b3 + 1], nz = N[a3 + 2] + N[b3 + 2];
      if (Math.hypot(nx, ny, nz) < 1e-3) {
        const ux = P[b3] - P[a3], uy = P[b3 + 1] - P[a3 + 1], uz = P[b3 + 2] - P[a3 + 2];
        const vx = P[c3] - P[a3], vy = P[c3 + 1] - P[a3 + 1], vz = P[c3 + 2] - P[a3 + 2];
        const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
        if (Math.hypot(fx, fy, fz) > 1e-9) { nx = fx; ny = fy; nz = fz; }
        else { nx = N[a3]; ny = N[a3 + 1]; nz = N[a3 + 2]; }
      }
      const nl = Math.hypot(nx, ny, nz);
      N.push(nx / nl, ny / nl, nz / nl);
      U.push((U[a * 2] + U[b * 2]) / 2, (U[a * 2 + 1] + U[b * 2 + 1]) / 2);
      vmat.push(vmat[a]); vpart.push(vpart[a]); vleaf.push(vleaf[a]);
    }
    for (let i = 0; i < parts.length; i++) {
      parts[i].from = odv.getUint32(roff, true); roff += 4;
      parts[i].to = odv.getUint32(roff, true); roff += 4;
    }
    const newNi = newNt * 3;
    const newIdx = new Array(newNi);
    for (let i = 0; i < newNi; i++) { newIdx[i] = odv.getUint32(roff, true); roff += 4; }
    ship.idx = newIdx;
    return {touched: touched1 + touched2, more: more1 + more2, feet: more2, walls: 0};
  } finally {
    rmSync(inPath, {force: true});
    rmSync(outPath, {force: true});
  }
}
