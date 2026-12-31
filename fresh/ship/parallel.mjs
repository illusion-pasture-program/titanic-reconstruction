// Parallel multi-threaded module runner for assemble() using Node worker_threads,
// with per-bucket disk caching under fresh/out/drawn/buckets/.
import {Worker} from 'node:worker_threads';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {serialize, deserialize} from 'node:v8';
import {Ship, addMaterial} from './core.mjs';
import {MATERIALS, materialIndex} from './materials.mjs';
import {putTakes} from './claims.mjs';
import {worksOf} from './props.mjs';

const BUCKET_DIR = join(fileURLToPath(new URL('../out/drawn/buckets', import.meta.url)));

// Balanced buckets of 100% independent heavy modules (no cross-module ship geometry reads,
// only depend on 'ship' or 'hull' as parent part).
export const PARALLEL_BUCKETS = [
  ['cabins'],
  ['machinery'],
  ['stairs', 'baths', 'dining'],
  ['hull', 'front', 'upper'],
  ['ceilings', 'second'],
  ['restaurant', 'lounge', 'smoking'],
];
export const PARALLEL_SET = new Set(PARALLEL_BUCKETS.flat());

function envTag() {
  return Object.entries(process.env)
    .filter(([k]) => /^FRESH_/.test(k) && !/^FRESH_(NO_BUCKET_CACHE|SERIAL|DRAWN|NO_STORE|TYPED|NO_RUST)/.test(k))
    .sort()
    .map(([k, v]) => `${k}=${v}`)
    .join(';');
}

function tryLoadBucket(names, allNames, tag) {
  if (process.env.FRESH_NO_BUCKET_CACHE === '1') return null;
  const id = names.join('+');
  const metaPath = join(BUCKET_DIR, `${id}.meta.json`);
  const binPath = join(BUCKET_DIR, `${id}.v8`);
  if (!existsSync(metaPath) || !existsSync(binPath)) return null;
  try {
    const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
    if (meta.tag !== tag || meta.allNames.join(',') !== allNames.join(',')) return null;
    for (const [p, size, mtime] of meta.depFiles) {
      const st = statSync(p, {throwIfNoEntry: false});
      if (!st || st.size !== size || Math.floor(st.mtimeMs) !== mtime) return null;
    }
    return deserialize(readFileSync(binPath));
  } catch {
    return null;
  }
}

function saveBucket(names, allNames, tag, msg) {
  if (process.env.FRESH_NO_BUCKET_CACHE === '1' || !msg.depFiles) return;
  try {
    mkdirSync(BUCKET_DIR, {recursive: true});
    const id = names.join('+');
    writeFileSync(join(BUCKET_DIR, `${id}.v8`), serialize(msg));
    writeFileSync(join(BUCKET_DIR, `${id}.meta.json`), JSON.stringify({tag, allNames, depFiles: msg.depFiles}));
  } catch {}
}

function runWorker(names, allNames) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./parallel-worker.mjs', import.meta.url), {
      workerData: {names, allNames},
    });
    w.once('message', msg => { w.terminate(); resolve(msg); });
    w.once('error', reject);
    w.once('exit', code => { if (code !== 0) reject(new Error(`parallel-worker [${names.join(',')}] exited ${code}`)); });
  });
}

export async function runParallelModules(allNames) {
  const active = new Set(allNames);
  const tag = envTag();
  const buckets = PARALLEL_BUCKETS.map(b => b.filter(n => active.has(n))).filter(b => b.length);
  const results = await Promise.all(buckets.map(async b => {
    const cached = tryLoadBucket(b, allNames, tag);
    if (cached) return cached;
    const msg = await runWorker(b, allNames);
    saveBucket(b, allNames, tag, msg);
    return msg;
  }));
  // Index by module name -> {msg, slice}
  const byMod = new Map();
  for (const msg of results) {
    for (const slice of msg.perMod) byMod.set(slice.name, {msg, slice});
  }
  return {byMod, results};
}

function buildMatMap(msg) {
  if (msg._matMap) return msg._matMap;
  const late = new Map(msg.lateMats ?? []);
  const keys = Object.keys(MATERIALS);
  const idxByName = new Map(keys.map((k, i) => [k, i]));
  const map = new Int32Array(msg.matNames.length);
  for (let i = 0; i < msg.matNames.length; i++) {
    const name = msg.matNames[i];
    let idx = idxByName.get(name);
    if (idx === undefined) {
      addMaterial(name, late.get(name));
      idx = Object.keys(MATERIALS).length - 1;
      idxByName.set(name, idx);
    }
    map[i] = idx;
  }
  return msg._matMap = map;
}

function mergeKinds(dst, kd, matMap) {
  if (!kd) return;
  dst.kinds ??= new Ship();
  const K = dst.kinds;
  const partMap = new Int32Array(kd.partIdByIdx.length).fill(-1);
  for (let i = 0; i < kd.partIdByIdx.length; i++) {
    const existing = K.byId.get(kd.partIdByIdx[i]);
    if (existing) partMap[i] = existing.index;
  }
  // Only copy kinds that don't already exist in dst.kinds (first-defined wins).
  const newParts = kd.parts.filter(p => !K.byId.has(p.id));
  if (!newParts.length) return;

  const vOff = K.pos.length / 3;
  const iOff = K.idx.length;
  const leafOff = K.leaves.length;

  for (const p of newParts) {
    const oldIdx = p.index;
    const {_hasWorks, ...rest} = p;
    const np = {...rest, index: K.parts.length, from: iOff + (p.from - kd.baseIdx), to: iOff + (p.to - kd.baseIdx)};
    if (_hasWorks && np.prop && dst.props?.found?.has(np.prop)) {
      np.works = worksOf(dst.props.found.get(np.prop).def, np.options);
    }
    K.parts.push(np);
    K.byId.set(np.id, np);
    partMap[oldIdx] = np.index;
  }
  for (const l of kd.leaves) {
    K.leaves.push({...l, part: partMap[l.part] >= 0 ? partMap[l.part] : l.part});
  }
  const nv = kd.vmat.length;
  const P = K.pos, N = K.nrm, U = K.uv, VM = K.vmat, VP = K.vpart, VL = K.vleaf, I = K.idx;
  for (let i = 0; i < nv * 3; i++) { P.push(kd.pos[i]); N.push(kd.nrm[i]); }
  for (let i = 0; i < nv * 2; i++) U.push(kd.uv[i]);
  for (let i = 0; i < nv; i++) {
    VM.push(matMap[kd.vmat[i]]);
    const mp = partMap[kd.vpart[i]];
    VP.push(mp >= 0 ? mp : 0);
    const lv = kd.vleaf[i];
    VL.push(lv > 0 ? lv - kd.baseLeaves + leafOff : 0);
  }
  for (let i = 0; i < kd.idx.length; i++) I.push(kd.idx[i] + vOff);
}

export function mergeModule(dst, entry) {
  const {msg, slice} = entry;
  const {base} = msg;
  const {start, end} = slice;
  const matMap = buildMatMap(msg);

  // Merge any new kinds & props state once per worker message.
  if (!msg._kindsMerged) {
    mergeKinds(dst, msg.kindsDelta, matMap);
    putTakes(msg.takes);
    if (dst.props && msg.propsDelta) {
      const pd = msg.propsDelta, dp = dst.props;
      if (pd.made && dp.made) for (const [k, v] of pd.made) if (!dp.made.has(k)) dp.made.set(k, v);
      if (pd.stands && dp.stands) for (const [k, v] of pd.stands) if (!dp.stands.has(k)) dp.stands.set(k, v);
      if (pd.later && dp.later) for (const [k, v] of pd.later) if (!dp.later.has(k)) dp.later.set(k, v);
      if (pd.deep && dp.deep) for (const [k, v] of pd.deep) if (!dp.deep.has(k)) dp.deep.set(k, v);
      if (pd.uses && dp.uses) for (const u of pd.uses) dp.uses.push(u);
      if (pd.warnings && dp.warnings) for (const w of pd.warnings) if (!dp.warnings.includes(w)) dp.warnings.push(w);
    }
    msg._kindsMerged = true;
  }

  const vOff = dst.pos.length / 3;
  const iOff = dst.idx.length;
  const leafOff = dst.leaves.length;

  // Build local-to-dst part index map.
  const partMap = new Int32Array(msg.partIdByIdx.length).fill(-1);
  for (let i = 0; i < msg.partIdByIdx.length; i++) {
    const existing = dst.byId.get(msg.partIdByIdx[i]);
    if (existing) partMap[i] = existing.index;
  }

  const pStart = start.parts - base.parts, pEnd = end.parts - base.parts;
  const idxBase = start.idx;
  for (let k = pStart; k < pEnd; k++) {
    const p = msg.parts[k];
    const oldIdx = p.index;
    const np = {...p, index: dst.parts.length, from: iOff + (p.from - idxBase), to: iOff + (p.to - idxBase)};
    dst.parts.push(np);
    dst.byId.set(np.id, np);
    partMap[oldIdx] = np.index;
  }

  // Leaves
  const lStart = start.leaves - base.leaves, lEnd = end.leaves - base.leaves;
  for (let k = lStart; k < lEnd; k++) {
    const l = msg.leaves[k];
    dst.leaves.push({...l, part: partMap[l.part]});
  }

  // Geometry slice
  const vStart = start.v - base.v, vEnd = end.v - base.v;
  const P = dst.pos, N = dst.nrm, U = dst.uv, VM = dst.vmat, VP = dst.vpart, VL = dst.vleaf, I = dst.idx;
  for (let i = vStart * 3; i < vEnd * 3; i++) { P.push(msg.pos[i]); N.push(msg.nrm[i]); }
  for (let i = vStart * 2; i < vEnd * 2; i++) U.push(msg.uv[i]);
  for (let i = vStart; i < vEnd; i++) {
    VM.push(matMap[msg.vmat[i]]);
    VP.push(partMap[msg.vpart[i]]);
    const lv = msg.vleaf[i];
    VL.push(lv > 0 ? lv - start.leaves + leafOff : 0);
  }
  const iStart = start.idx - base.idx, iEnd = end.idx - base.idx;
  const vShift = vOff - vStart;
  for (let i = iStart; i < iEnd; i++) I.push(msg.idx[i] + vShift);

  // Placed objects (remap part index)
  const plStart = start.placed - base.placed, plEnd = end.placed - base.placed;
  for (let k = plStart; k < plEnd; k++) {
    const pl = msg.placed[k];
    dst.placed.push({...pl, part: partMap[pl.part]});
  }

  // Simple list slices
  const copySlice = (key) => {
    const a = start[key] - base[key], b = end[key] - base[key];
    const src = msg[key], out = dst[key];
    for (let k = a; k < b; k++) out.push(src[k]);
  };
  for (const key of ['ladders', 'lamps', 'ports', 'ghosts', 'taken', 'laidOver']) copySlice(key);
  const tStart = start.ties - base.ties, tEnd = end.ties - base.ties;
  for (let k = tStart; k < tEnd; k++) { const e = msg.ties[k]; dst.ties.push(e); dst.tied.set(e.id, e); }
  const hStart = start.holes - base.holes, hEnd = end.holes - base.holes;
  if (hEnd > hStart) {
    dst.holes ??= [];
    for (let k = hStart; k < hEnd; k++) dst.holes.push(msg.holes[k]);
  }
}
