// Worker thread for parallel ship module assembly (fresh/ship/parallel.mjs).
import {parentPort, workerData} from 'node:worker_threads';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Ship, addMaterial, lateMaterials} from './core.mjs';
import {MATERIALS} from './materials.mjs';
import {OUTSIDE, claimed, keepTakes} from './claims.mjs';
import {roomOf} from './plan.mjs';
import {loadProps} from './props.mjs';
import {MODULES} from './modules.mjs';

const {names, allNames} = workerData;

// Recursively collect local .mjs/.json dependencies of a set of entry URLs so the
// per-bucket disk cache invalidates accurately when any imported file changes.
function collectDeps(entryUrls) {
  const seen = new Set();
  const queue = [...entryUrls];
  const re = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g;
  while (queue.length) {
    const url = queue.pop();
    if (seen.has(url)) continue;
    seen.add(url);
    let src;
    try { src = readFileSync(fileURLToPath(url), 'utf8'); } catch { continue; }
    let m;
    // Data that is read, not imported: readFileSync(new URL('../crew/runs/shell.json', ...)).
    for (const [, q] of src.matchAll(/['"`]([^'"`\n${}]+\.(?:json|bin|gz))['"`]/g)) { try { seen.add(new URL(q, url).href); } catch {} }
    while ((m = re.exec(src))) {
      const rel = m[1] || m[2];
      try {
        const next = new URL(rel, url).href;
        if (next.endsWith('.mjs') || next.endsWith('.js') || next.endsWith('.json')) queue.push(next);
      } catch {}
    }
  }
  // What no line names: networks.mjs reads the lists of pipes and cables by the name of their system, and loadProps
  // takes whatever object lies in its folder. The folder itself stands for files added or taken away.
  for (const dir of ['../crew/runs/', './props/', './palette/']) {
    const at = new URL(dir, import.meta.url); seen.add(at.href);
    for (const f of readdirSync(at, {recursive: true})) if (/\.(mjs|json|bin|gz)$/.test(f)) seen.add(new URL(f.replaceAll('\\', '/'), at).href);
  }
  const out = [];
  for (const url of seen) {
    const p = fileURLToPath(url);
    const st = statSync(p, {throwIfNoEntry: false});
    if (st) out.push([p, st.size, Math.floor(st.mtimeMs)]);
  }
  return out;
}

OUTSIDE.inside++;
const s = new Ship();
const loaded = new Map();
for (const name of allNames) {
  const m = await MODULES[name]();
  loaded.set(name, m);
  for (const id of m.rooms ?? []) { roomOf(id); claimed.add(id); }
}
s.props = await loadProps();
for (const name of allNames) {
  const m = loaded.get(name);
  s.by = name;
  m.before?.(s);
}

const stubIds = new Set();
if (!names.includes('hull') && !s.byId.has('hull')) {
  s.part({id: 'hull', name: 'Hull', parent: 'ship', material: 'steelWhite', evidence: 'stub', status: 'measured'});
  stubIds.add('hull');
}

// Snapshot counts after before() so we only transfer what our assigned modules added.
const base = {
  parts: s.parts.length,
  v: s.pos.length / 3,
  idx: s.idx.length,
  leaves: s.leaves.length,
  ladders: s.ladders.length,
  lamps: s.lamps.length,
  placed: s.placed.length,
  ports: s.ports.length,
  ghosts: s.ghosts.length,
  taken: s.taken.length,
  laidOver: s.laidOver.length,
  ties: s.ties.length,
  holes: (s.holes ?? []).length,
  kParts: s.kinds ? s.kinds.parts.length : 0,
  kV: s.kinds ? s.kinds.pos.length / 3 : 0,
  kIdx: s.kinds ? s.kinds.idx.length : 0,
  kLeaves: s.kinds ? s.kinds.leaves.length : 0,
};

// Track per-module slices so the main thread can merge in exact canonical module order.
const perMod = [];
for (const name of names) {
  const m = loaded.get(name);
  const start = {
    parts: s.parts.length,
    v: s.pos.length / 3,
    idx: s.idx.length,
    leaves: s.leaves.length,
    ladders: s.ladders.length,
    lamps: s.lamps.length,
    placed: s.placed.length,
    ports: s.ports.length,
    ghosts: s.ghosts.length,
    taken: s.taken.length,
    laidOver: s.laidOver.length,
    ties: s.ties.length,
    holes: (s.holes ?? []).length,
  };
  s.by = name;
  m.default(s);
  perMod.push({
    name,
    start,
    end: {
      parts: s.parts.length,
      v: s.pos.length / 3,
      idx: s.idx.length,
      leaves: s.leaves.length,
      ladders: s.ladders.length,
      lamps: s.lamps.length,
      placed: s.placed.length,
      ports: s.ports.length,
      ghosts: s.ghosts.length,
      taken: s.taken.length,
      laidOver: s.laidOver.length,
      ties: s.ties.length,
      holes: (s.holes ?? []).length,
    },
  });
}

// Pack ship geometry delta into Transferable TypedArrays (zero-copy postMessage).
const nv = s.pos.length / 3 - base.v;
const ni = s.idx.length - base.idx;
const pos = new Float64Array(nv * 3);
const nrm = new Float64Array(nv * 3);
const uv = new Float64Array(nv * 2);
const vmat = new Int32Array(nv);
const vpart = new Int32Array(nv);
const vleaf = new Int32Array(nv);
const idx = new Uint32Array(ni);

const v3 = base.v * 3, v2 = base.v * 2;
for (let i = 0; i < nv * 3; i++) { pos[i] = s.pos[v3 + i]; nrm[i] = s.nrm[v3 + i]; }
for (let i = 0; i < nv * 2; i++) uv[i] = s.uv[v2 + i];
for (let i = 0; i < nv; i++) { vmat[i] = s.vmat[base.v + i]; vpart[i] = s.vpart[base.v + i]; vleaf[i] = s.vleaf[base.v + i]; }
for (let i = 0; i < ni; i++) idx[i] = s.idx[base.idx + i] - base.v;

// Build part index -> part id map for the worker so main thread can remap vpart & placed.part & leaves.part
const partIdByIdx = s.parts.map(p => p.id);
const transfer = [pos.buffer, nrm.buffer, uv.buffer, vmat.buffer, vpart.buffer, vleaf.buffer, idx.buffer];

// Pack any new kinds added by these modules (after before()).
let kindsDelta = null;
if (s.kinds && s.kinds.parts.length > base.kParts) {
  const K = s.kinds;
  const knv = K.pos.length / 3 - base.kV;
  const kni = K.idx.length - base.kIdx;
  const kpos = new Float64Array(knv * 3);
  const knrm = new Float64Array(knv * 3);
  const kuv = new Float64Array(knv * 2);
  const kvmat = new Int32Array(knv);
  const kvpart = new Int32Array(knv);
  const kvleaf = new Int32Array(knv);
  const kidx = new Uint32Array(kni);
  const kv3 = base.kV * 3, kv2 = base.kV * 2;
  for (let i = 0; i < knv * 3; i++) { kpos[i] = K.pos[kv3 + i]; knrm[i] = K.nrm[kv3 + i]; }
  for (let i = 0; i < knv * 2; i++) kuv[i] = K.uv[kv2 + i];
  for (let i = 0; i < knv; i++) { kvmat[i] = K.vmat[base.kV + i]; kvpart[i] = K.vpart[base.kV + i]; kvleaf[i] = K.vleaf[base.kV + i]; }
  for (let i = 0; i < kni; i++) kidx[i] = K.idx[base.kIdx + i] - base.kV;
  transfer.push(kpos.buffer, knrm.buffer, kuv.buffer, kvmat.buffer, kvpart.buffer, kvleaf.buffer, kidx.buffer);
  const kparts = K.parts.slice(base.kParts).map(p => p.works ? {...p, works: null, _hasWorks: true} : p);
  kindsDelta = {
    baseV: base.kV,
    baseIdx: base.kIdx,
    baseLeaves: base.kLeaves,
    partIdByIdx: K.parts.map(p => p.id),
    parts: kparts,
    leaves: K.leaves.slice(base.kLeaves),
    pos: kpos, nrm: knrm, uv: kuv, vmat: kvmat, vpart: kvpart, vleaf: kvleaf, idx: kidx,
  };
}

// Strip functions from holes (e.g. `within`) if any — none of the parallel modules emit holes with closures,
// and we guard just in case.
const holes = (s.holes ?? []).slice(base.holes);

const stripFns = (v, seen = new WeakMap()) => {
  if (typeof v === 'function') return undefined;
  if (!v || typeof v !== 'object') return v;
  if (seen.has(v)) return seen.get(v);
  if (v instanceof Map) { const m = new Map(); seen.set(v, m); for (const [k, val] of v) m.set(k, stripFns(val, seen)); return m; }
  if (v instanceof Set) { const s = new Set(); seen.set(v, s); for (const val of v) s.add(stripFns(val, seen)); return s; }
  if (Array.isArray(v)) { const a = []; seen.set(v, a); for (let i = 0; i < v.length; i++) a.push(stripFns(v[i], seen)); return a; }
  if (ArrayBuffer.isView(v)) return v;
  const o = {}; seen.set(v, o);
  for (const [k, val] of Object.entries(v)) if (typeof val !== 'function') o[k] = stripFns(val, seen);
  return o;
};
const PROPS_KEYS = ['made', 'stands', 'uses', 'warnings', 'later', 'deep'];
const propsDelta = s.props ? Object.fromEntries(PROPS_KEYS.map(k => [k, stripFns(s.props[k])])) : null;

// Compute exact file dependencies for this bucket: its own modules + core/before modules.
const modPath = n => {
  if (['stairs', 'lounge', 'dining', 'restaurant', 'baths', 'machinery', 'second'].includes(n)) return `./rooms/${n}.mjs`;
  if (['front', 'smoking', 'hull', 'upper', 'cabins'].includes(n)) return `./${n}.mjs`;
  return `./trades/${n}.mjs`;
};
const depEntries = [
  import.meta.url,
  new URL('./modules.mjs', import.meta.url).href,
  ...names.map(n => new URL(modPath(n), import.meta.url).href),
  ...allNames.filter(n => loaded.get(n)?.before).map(n => new URL(modPath(n), import.meta.url).href),
];
const depFiles = collectDeps(depEntries);

parentPort.postMessage({
  base,
  perMod,
  depFiles,
  matNames: Object.keys(MATERIALS),
  lateMats: lateMaterials().map(k => [k, MATERIALS[k]]),
  propsDelta,
  partIdByIdx,
  parts: s.parts.slice(base.parts),
  leaves: s.leaves.slice(base.leaves),
  ladders: s.ladders.slice(base.ladders),
  lamps: s.lamps.slice(base.lamps),
  placed: s.placed.slice(base.placed),
  ports: s.ports.slice(base.ports),
  ghosts: s.ghosts.slice(base.ghosts),
  taken: s.taken.slice(base.taken),
  laidOver: s.laidOver.slice(base.laidOver),
  ties: s.ties.slice(base.ties),
  holes,
  pos, nrm, uv, vmat, vpart, vleaf, idx,
  kindsDelta,
  takes: keepTakes(),
}, transfer);
