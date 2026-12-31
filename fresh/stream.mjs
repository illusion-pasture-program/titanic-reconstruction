// Converts a built ship package (e.g. public/fresh-prof) into a streamed static
// package (e.g. public/fresh-stream) without modifying the source package.
//
//   node fresh/stream.mjs <srcPack> <outPack>
//
// Example:
//   node fresh/stream.mjs fresh-prof fresh-stream
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, linkSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const AS_CODES = {cut: 1, bead: 2, blown: 3, silk: 4, coal: 5, flame: 6, wire: 7};
const CODE_TO_AS = [undefined, 'cut', 'bead', 'blown', 'silk', 'coal', 'flame', 'wire'];

function flagsOf(g) {
  let f = 0;
  if (g.out) f |= 1;
  if (g.byDay) f |= 2;
  if (g.glass) f |= 4;
  if (g.as && AS_CODES[g.as]) f |= (AS_CODES[g.as] << 4);
  return f;
}

function decodeFlags(f) {
  const r = {out: !!(f & 1), glass: !!(f & 4)};
  if (f & 2) r.byDay = true;
  const a = CODE_TO_AS[(f >> 4) & 15];
  if (a) r.as = a;
  return r;
}

function decodeKindFlags(f) {
  const r = {glass: !!(f & 4)};
  const a = CODE_TO_AS[(f >> 4) & 15];
  if (a) r.as = a;
  return r;
}

export function packStream(srcName, outName) {
  const t0 = Date.now();
  const srcDir = join(root, 'public', srcName);
  const outDir = join(root, 'public', outName);
  if (srcDir === outDir) throw Error('Source and output pack must be different folders');
  if (!existsSync(join(srcDir, 'ship.json'))) throw Error(`Missing ${srcDir}/ship.json`);

  // Ensure Rust binary is built
  const exe = join(here, 'stream-pack/target/release/fresh-stream-pack' + (process.platform === 'win32' ? '.exe' : ''));
  if (!existsSync(exe)) {
    const b = spawnSync('cargo', ['build', '--release', '--manifest-path', join(here, 'stream-pack/Cargo.toml')], {stdio: 'inherit'});
    if (b.status !== 0) throw Error('Failed to build fresh-stream-pack');
  }

  mkdirSync(outDir, {recursive: true});
  const pack = JSON.parse(readFileSync(join(srcDir, 'ship.json'), 'utf8'));
  const texIndex = new Map(pack.textures.map((t, i) => [t, i]));

  // 1. Classify kinds into tiers (0=far, 1=base, 2=near) and spatial buckets -> packIds
  const kindNames = Object.keys(pack.kinds?.list ?? {});
  const kindIdxByName = new Map(kindNames.map((n, i) => [n, i]));
  const isFar = new Set(), isNear = new Set();
  for (const k of Object.values(pack.kinds?.list ?? {})) {
    if (k.forms?.far?.kind) isFar.add(k.forms.far.kind);
    if (k.forms?.near?.kind) isNear.add(k.forms.near.kind);
  }
  // Map each kind to its stands to get spatial locality (and inherit from parent kind for near/far forms)
  const kindPos = new Map(); // name -> {out, sumX, sumZ, n}
  const addPos = (name, s) => {
    let p = kindPos.get(name);
    if (!p) kindPos.set(name, p = {out: false, sumX: 0, sumZ: 0, n: 0});
    if (s.out) p.out = true;
    p.sumX += (s.lo[0] + s.hi[0]) * 0.5;
    p.sumZ += (s.lo[2] + s.hi[2]) * 0.5;
    p.n++;
  };
  for (const s of pack.stands ?? []) {
    addPos(s.kind, s);
    const k = pack.kinds.list[s.kind];
    if (k?.forms?.far?.kind) addPos(k.forms.far.kind, s);
    if (k?.forms?.near?.kind) addPos(k.forms.near.kind, s);
  }

  // Group small/medium kinds into ~25k-tri packs by (tier, out, xBand, zBand); large kinds get own pack
  const buckets = new Map();
  const kindPackId = new Int32Array(kindNames.length);
  let nextPackId = 0;
  const LARGE_TRIS = 22000;
  const MAX_PACK_TRIS = 28000;

  for (let i = 0; i < kindNames.length; i++) {
    const name = kindNames[i], k = pack.kinds.list[name];
    const tris = k.ranges.reduce((s, r) => s + r.count, 0) / 3;
    if (tris >= LARGE_TRIS) {
      kindPackId[i] = nextPackId++;
      continue;
    }
    const tier = isFar.has(name) ? 0 : isNear.has(name) ? 2 : 1;
    const pos = kindPos.get(name);
    const out = pos?.out ? 1 : 0;
    const xb = pos ? Math.floor(((pos.sumX / pos.n) + 12) / 36) : 0;
    const zb = pos && !out ? Math.floor(((pos.sumZ / pos.n) + 1) / 6.4) : 0;
    const key = `${tier}:${out}:${xb}:${zb}`;
    let b = buckets.get(key);
    if (!b) buckets.set(key, b = {packId: nextPackId++, tris: 0});
    if (b.tris > 0 && b.tris + tris > MAX_PACK_TRIS) {
      b.packId = nextPackId++;
      b.tris = 0;
    }
    kindPackId[i] = b.packId;
    b.tris += tris;
  }

  // 2. Prepare Doors.lit() leaves spec for Rust
  const firstEdge = (a, b) => a[0] + a[1] * 0.37 <= b[0] + b[1] * 0.37;
  const shipLeaves = (pack.leaves?.[0] ?? []).map((l, i) => {
    if (l.hung === 'mid') return null;
    const atA = l.hung === 'a' || (l.hung === '' && firstEdge(l.a, l.b));
    const hinge = atA ? [l.a[0], l.a[1]] : [l.b[0], l.b[1]];
    const free = atA ? l.b : l.a;
    const long = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]) || 1;
    const side = [-(free[1] - hinge[1]) / long, (free[0] - hinge[0]) / long];
    const mid = [(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2, (l.a[2] + l.b[2]) / 2];
    return {row: 1 + i, mid, side, z: l.a[2]};
  }).filter(Boolean);

  // 3. Write binary plan for Rust
  const totalRanges = kindNames.reduce((n, name) => n + pack.kinds.list[name].ranges.length, 0);
  const planBytes = 20 + pack.groups.length * 12 + 4 + pack.materials.length * 2 + 4 + kindNames.length * 8 + totalRanges * 12 + 4 + shipLeaves.length * 28;
  const planBuf = Buffer.alloc(planBytes);
  let off = 0;
  const wu32 = v => { planBuf.writeUInt32LE(v >>> 0, off); off += 4; };
  const wu16 = v => { planBuf.writeUInt16LE(v & 0xffff, off); off += 2; };
  const wf32 = v => { planBuf.writeFloatLE(v, off); off += 4; };

  wu32(pack.vertices);
  wu32(pack.indices);
  wu32(pack.kinds?.vertices ?? 0);
  wu32(pack.kinds?.indices ?? 0);
  wu32(pack.groups.length);
  for (const g of pack.groups) { wu32(g.from); wu32(g.count); wu32(flagsOf(g)); }
  wu32(pack.materials.length);
  for (const m of pack.materials) { wu16(texIndex.has(m.tex) ? texIndex.get(m.tex) : 0xffff); }
  wu32(kindNames.length);
  for (let i = 0; i < kindNames.length; i++) {
    const k = pack.kinds.list[kindNames[i]];
    wu32(kindPackId[i]);
    wu32(k.ranges.length);
    for (const r of k.ranges) { wu32(r.from); wu32(r.count); wu32(flagsOf(r)); }
  }
  wu32(shipLeaves.length);
  for (const l of shipLeaves) {
    wu32(l.row);
    wf32(l.mid[0]); wf32(l.mid[1]); wf32(l.mid[2]);
    wf32(l.side[0]); wf32(l.side[1]);
    wf32(l.z);
  }

  const planPath = join(outDir, '.pack-plan.bin');
  const resPath = join(outDir, '.pack-res.json');
  writeFileSync(planPath, planBuf);

  // 4. Run Rust fresh-stream-pack
  const r = spawnSync(exe, [srcDir, outDir, planPath, resPath], {stdio: 'inherit'});
  if (r.status !== 0) throw Error('fresh-stream-pack failed');
  const res = JSON.parse(readFileSync(resPath, 'utf8'));
  rmSync(planPath, {force: true});
  rmSync(resPath, {force: true});

  // 5. Pack tex-low.bin.gz (headers + mips <= 64x64 for all BC7 textures)
  const texDir = join(root, 'public/fresh/tex');
  const texMeta = [];
  const lowChunks = [];
  let texOk = true;
  for (const name of pack.textures) {
    const entry = {name, width: 0, maps: 0, colorHighEnd: 0, normalHighEnd: 0, lowMip: 0};
    for (const ch of ['color', 'normal']) {
      const p = join(texDir, `${name}.${ch}.bin`);
      if (!existsSync(p)) { texOk = false; break; }
      const b = readFileSync(p);
      const width = b.readUInt32LE(8), nMips = b.readUInt32LE(12), maps = b.readUInt32LE(16);
      const lowMip = width === 2048 ? 5 : 4; // 64x64 mip level
      let at = 64, lowOff = 64;
      for (let m = 0; m < nMips; m++) {
        const sz = Math.max(4, width >> m);
        if (m === lowMip) lowOff = at;
        at += sz * sz;
      }
      entry.width = width;
      if (ch === 'normal') entry.maps = maps;
      entry.lowMip = lowMip;
      if (ch === 'color') entry.colorHighEnd = lowOff; else entry.normalHighEnd = lowOff;
      const head = b.subarray(0, 64);
      const tail = b.subarray(lowOff);
      const recHead = Buffer.alloc(4);
      recHead.writeUInt32LE(tail.length, 0);
      lowChunks.push(head, recHead, tail);
    }
    if (!texOk) break;
    texMeta.push(entry);
  }
  let texLowBytes = 0;
  if (texOk && lowChunks.length) {
    const hdr = Buffer.alloc(8);
    hdr.writeUInt32LE(0x574F4C54, 0); // "TLOW"
    hdr.writeUInt32LE(pack.textures.length, 4);
    const gz = gzipSync(Buffer.concat([hdr, ...lowChunks]), {level: 6});
    writeFileSync(join(outDir, 'tex-low.bin.gz'), gz);
    texLowBytes = gz.length;
    console.log(`  tex-low.bin.gz: ${(texLowBytes / 1e6).toFixed(2)} MB (${pack.textures.length} textures)`);
  }

  // 6. Gzip global small tables (spots, ends, lamps, hull)
  const gzCopy = (srcRel, outName) => {
    const p = join(srcDir, srcRel);
    if (!existsSync(p)) return 0;
    const gz = gzipSync(readFileSync(p), {level: 6});
    writeFileSync(join(outDir, outName), gz);
    return gz.length;
  };
  const spotsGz = gzCopy('spots.bin', 'spots.bin.gz');
  const endsGz = gzCopy('ends.bin', 'ends.bin.gz');
  const lampsGz = gzCopy('lamps.bin', 'lamps.bin.gz');
  const hullGz = gzCopy('flood/hull.json', 'hull.json.gz');
  console.log(`  tables gz: spots ${(spotsGz / 1e6).toFixed(2)} MB, ends ${(endsGz / 1e6).toFixed(2)} MB, lamps ${(lampsGz / 1e6).toFixed(2)} MB, hull ${(hullGz / 1e6).toFixed(3)} MB`);

  // 7. Link flood/ for lazy on-demand loading (zero extra disk space via hardlink)
  let hasFlood = false, floodEnd = 0;
  if (existsSync(join(srcDir, 'flood/flood.json')) && existsSync(join(srcDir, 'flood/flood.bin'))) {
    const fdir = join(outDir, 'flood');
    mkdirSync(fdir, {recursive: true});
    const fj = JSON.parse(readFileSync(join(srcDir, 'flood/flood.json'), 'utf8'));
    hasFlood = true;
    floodEnd = fj.end ?? 0;
    copyFileSync(join(srcDir, 'flood/flood.json'), join(fdir, 'flood.json'));
    const dstBin = join(fdir, 'flood.bin');
    if (existsSync(dstBin)) rmSync(dstBin, {force: true});
    try { linkSync(join(srcDir, 'flood/flood.bin'), dstBin); } catch { copyFileSync(join(srcDir, 'flood/flood.bin'), dstBin); }
  }

  // 8. Write meta.json.gz (full parts & kinds.parts descriptive metadata, lazy-loaded on click)
  const metaGz = gzipSync(Buffer.from(JSON.stringify({parts: pack.parts, kindsParts: pack.kinds?.parts ?? []})), {level: 6});
  writeFileSync(join(outDir, 'meta.json.gz'), metaGz);

  // 9. Build slimmed kinds.list & kinds.parts & parts for stream.json.gz
  const kindMetaById = new Map(res.kindMeta.map(m => [m.id, m]));
  const slimKindList = {};
  for (let i = 0; i < kindNames.length; i++) {
    const name = kindNames[i], orig = pack.kinds.list[name], km = kindMetaById.get(i);
    slimKindList[name] = {
      id: i,
      part: orig.part,
      lo: orig.lo,
      hi: orig.hi,
      ...(orig.sweep && {sweep: orig.sweep}),
      ...(orig.forms && {forms: orig.forms}),
      pack: km.pack,
      textures: km.textures,
      ranges: km.ranges.map(([fl, fr, co]) => ({...decodeKindFlags(fl), from: fr, count: co})),
    };
  }
  // Keep only runtime-needed fields of parts (flag ids for Cloth) and kinds.parts (works/opens/sweep/name for Works)
  const flagIds = new Set(['flag/ensign', 'flag/house', 'flag/jack']);
  const slimParts = pack.parts.map(p => (p.id && flagIds.has(p.id) ? {id: p.id, name: p.name} : null));
  const slimKindsParts = (pack.kinds?.parts ?? []).map(p =>
    (p.works || p.opens ? {name: p.name, ...(p.works && {works: p.works}), ...(p.opens && {opens: p.opens}), ...(p.sweep && {sweep: p.sweep})} : null)
  );

  // Cells list for stream.json.gz
  const cells = res.cells.map(c => ({
    id: c.id,
    out: c.out,
    lo: c.lo,
    hi: c.hi,
    nv: c.nv,
    ni: c.ni,
    bytes: c.bytes,
    shellFrom: c.shellFrom,
    shellCount: c.shellCount,
    textures: c.textures,
    ranges: c.ranges.map(r => ({...decodeFlags(r.flags), from: r.from, count: r.count, lo: r.lo, hi: r.hi})),
  }));

  const version = `${pack.vertices}-${pack.indices}-${pack.placed}-${Date.now().toString(36)}`;
  const manifest = {
    vertices: pack.vertices,
    indices: pack.indices,
    stride: pack.stride,
    groups: [], // replaced by stream.cells
    textures: pack.textures,
    materials: pack.materials,
    parts: slimParts,
    kinds: {vertices: pack.kinds?.vertices ?? 0, indices: pack.kinds?.indices ?? 0, list: slimKindList, parts: slimKindsParts},
    leaves: pack.leaves,
    ways: pack.ways,
    ladders: pack.ladders,
    worked: pack.worked,
    stands: pack.stands,
    placed: pack.placed,
    ends: pack.ends,
    lamps: pack.lamps,
    daylight: pack.daylight,
    stuart: pack.stuart,
    views: pack.views,
    probes: pack.probes,
    weather: pack.weather,
    waterline: pack.waterline,
    ...(pack.shut && {shut: pack.shut}),
    ...(pack.rooms && {rooms: pack.rooms}),
    ...(pack.plans && {plans: pack.plans}),
    stream: {
      format: 1,
      version,
      hasFlood,
      floodEnd,
      hasHull: hullGz > 0,
      hasLamps: lampsGz > 0,
      hasTexLow: texLowBytes > 0,
      texMeta: texLowBytes > 0 ? texMeta : [],
      shell: res.shell,
      cells,
      kindPacks: res.kindPacks,
    },
  };

  const manifestGz = gzipSync(Buffer.from(JSON.stringify(manifest)), {level: 6});
  writeFileSync(join(outDir, 'stream.json.gz'), manifestGz);

  const coreTotal = manifestGz.length + spotsGz + endsGz + lampsGz + hullGz + res.doorLitBytes + texLowBytes + res.shell.bytes;
  console.log(`\nStreamed package written to public/${outName} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  console.log(`  stream.json.gz: ${(manifestGz.length / 1e6).toFixed(2)} MB | meta.json.gz: ${(metaGz.length / 1e6).toFixed(2)} MB`);
  console.log(`  Core startup payload (manifest + tables + tex-low + shell): ${(coreTotal / 1e6).toFixed(2)} MB`);
}

if (import.meta.url === new URL(process.argv[1] ?? '', 'file:').href || process.argv[1]?.endsWith('stream.mjs')) {
  const [src, out] = process.argv.slice(2);
  if (!src || !out) {
    console.log('Usage: node fresh/stream.mjs <srcPack> <outPack>');
    process.exit(1);
  }
  packStream(src, out);
}
