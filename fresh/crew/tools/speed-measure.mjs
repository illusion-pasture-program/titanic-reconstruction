// Measures the page without touching its code. Loaded by hand in a blank page of
// the same server, so that it can ask the card for its own clock before the
// renderer starts:
//
//   http://localhost:5229/fresh-save (opens no file: a page that closes early
//   leaves its file open in the server), then in the console
//   const m = await import('/fresh/crew/tools/speed-measure.mjs'); await m.open(); await m.run('boatdeck')
//
// The card's clock is read at the start and end of every pass. Names of passes
// come from the first pipeline each one uses.
const S = {on: false, names: new Map(), set: null, n: 0, tags: [], buffers: 0, textures: 0, twin: new Map(), bind0: null, texDesc: []};
export const state = S;
const MOST = 4096;

function patch() {
  if (S.patched) return; S.patched = true;
  const A = GPUAdapter.prototype, D = GPUDevice.prototype, E = GPUCommandEncoder.prototype, req = A.requestDevice;
  A.requestDevice = function (o = {}) { S.info = {vendor: this.info?.vendor, architecture: this.info?.architecture, description: this.info?.description}; S.clock = this.features.has('timestamp-query'); return req.call(this, {...o, requiredFeatures: [...(o.requiredFeatures ?? []), ...(S.clock ? ['timestamp-query'] : [])]}); };
  const cb = D.createBuffer; D.createBuffer = function (o) { const b = cb.call(this, o); S.buffers += o.size; const k = b.destroy.bind(b); b.destroy = () => { S.buffers -= o.size; k(); }; return b; };
  const bytes = {rgba8unorm: 4, rgba16float: 8, depth32float: 4, r8unorm: 1, bgra8unorm: 4, r16float: 2, 'bc7-rgba-unorm': 1};
  const ct = D.createTexture; D.createTexture = function (o) {
    if (o.mipLevelCount === 11) o = {...o, usage: o.usage | GPUTextureUsage.COPY_SRC};
    const t = ct.call(this, o), n = t.width * t.height * t.depthOrArrayLayers * (o.sampleCount ?? 1) * (bytes[o.format] ?? 4) * (t.mipLevelCount > 1 ? 4 / 3 : 1); S.textures += n;
    if (o.mipLevelCount === 11) S.texDesc.push(t);
    const k = t.destroy.bind(t); t.destroy = () => { S.textures -= n; k(); }; return t;
  };
  const cp = D.createRenderPipeline; D.createRenderPipeline = function (o) {
    const p = cp.call(this, o);
    if (o.depthStencil?.depthCompare === 'greater-equal' && o.multisample?.count === 4 && o.fragment?.targets[0] && !o.fragment.targets[0].blend) S.twin.set(p, () => cp.call(this, {...o, depthStencil: {...o.depthStencil, depthCompare: 'greater'}}));
    return p;
  };
  const cg = D.createBindGroup; D.createBindGroup = function (o) { if (o.entries.length >= 9 && !S.bind0) S.bind0 = o; return cg.call(this, o); };
  const mark = pass => {
    if (!S.on || S.n + 2 > MOST) return {};
    const i = S.n; S.n += 2; S.tags.push({i, pass, name: ''}); return {timestampWrites: {querySet: S.set, beginningOfPassWriteIndex: i, endOfPassWriteIndex: i + 1}};
  };
  const wrap = (kind, begin) => function (o) {
    const p = begin.call(this, {...o, ...mark(kind)}); if (!S.on) return p;
    const tag = S.tags.at(-1), sp = p.setPipeline.bind(p); p.setPipeline = q => { if (!tag.name) tag.name = S.names.get(q) ?? 'depth kept, mips'; sp(q); }; return p;
  };
  E.beginRenderPass = wrap('render', E.beginRenderPass); E.beginComputePass = wrap('compute', E.beginComputePass);
}

// `packed`: folder of the packed surfaces, '' for the PNGs. Left out: as the page.
// A copy of the page's code under trial: set globalThis.APP to its folder first.
const app = () => globalThis.APP ?? '/fresh/app/';
export async function open(pack = 'fresh', say = () => {}, packed) {
  patch(); S.buffers = S.textures = 0; S.bind0 = null; S.texDesc = [];
  const {Renderer} = await import(app() + 'renderer.ts'); if (packed !== undefined) Renderer.packed = packed; const {Walker} = await import(app() + 'walker.ts');
  const canvas = S.canvas ??= Object.assign(document.createElement('canvas'), {width: 1920, height: 1080}), r = S.r = new Renderer(), laps = [], t0 = performance.now();
  performance.clearResourceTimings(); performance.setResourceTimingBufferSize(2000);
  await r.start(canvas, `/${pack}/`, t => { laps.push([t, Math.round(performance.now() - t0)]); say(t); });
  laps.push(['ready', Math.round(performance.now() - t0)]);
  const net = {}; for (const e of performance.getEntriesByType('resource')) { const u = new URL(e.name).pathname, k = u.includes('/tex/') ? 'textures' : u.split('/').pop(); if (!/bin|json|textures/.test(k)) continue; const q = net[k] ??= {from: 1e9, to: 0, n: 0}; q.from = Math.min(q.from, e.startTime - t0); q.to = Math.max(q.to, e.responseEnd - t0); q.n++; }
  for (const q of Object.values(net)) { q.from = Math.round(q.from); q.to = Math.round(q.to); }
  names(); S.walker = new Walker(r.solid);
  S.set ??= r.device.createQuerySet({type: 'timestamp', count: MOST});
  S.res = r.device.createBuffer({size: MOST * 8, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC});
  S.out = {tex: r.device.createTexture({size: [1920, 1080], format: 'rgba8unorm', usage: 16}), w: 1920, h: 1080};
  // Keep what was loaded, to put back after a trial.
  S.was = {groups: r.pack.groups, list: r.pack.kinds.list, vb: r.vb, lb: r.lb, ib: r.ib, kvb: r.kvb, klb: r.klb, kib: r.kib, bind0: r.bind0, pipes: {...r.pipes}, lamps: r.pack.lamps, choose: r.choose};
  views();
  return {laps, net, MB: {buffers: Math.round(S.buffers / 1e6), textures: Math.round(S.textures / 1e6)}, clock: S.clock, info: S.info, seen: document.visibilityState, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6)};
}
function names() {
  const r = S.r, F = r.flood; S.names = new Map();
  for (const [k, p] of Object.entries(r.pipes)) S.names.set(p, k === 'sky4' ? 'scene' : k === 'sky1' ? 'mirror side' : k === 'down' || k === 'up' ? 'glow' : k === 'toneFile' ? 'tone' : k === 'shadowMany' ? 'shadow' : k);
  if (F) { S.names.set(F.step, 'water levels'); S.names.set(F.pick, 'water list'); for (const [k, p] of Object.entries(F.pipes)) S.names.set(p, k === 'top' ? 'water tops' : k === 'under' ? 'under water' : 'water falls'); }
}
export const V = {};
function views() {
  const r = S.r, P = r.pack.views, foot = (x, y, z) => { const h = r.cast([x, y, z], [0, 0, -1], 4, false); return z - (h?.t ?? 0) + 1.62; };
  Object.assign(V, {
    boatdeck: P.boatdeck, stairs: P.stairs, pouring: {...P.stairs, flood: 9699, day: .004}, saloon: P.dining,
    passageE: {eye: [168, -6.45, foot(168, -6.45, 15.6)], target: [120, -6.45, foot(168, -6.45, 15.6) - .3], fov: 75, group: 'E'},
    boilers: P.stokehold, engines: P.engines, outside: P.quarter,
  });
  // A draft holds some rooms only: leave out the views it does not have.
  for (const [k, v] of Object.entries(V)) if (v?.eye) v.fov ??= 60; else delete V[k];
  return V;
}
function use(name) {
  const r = S.r, v = typeof name === 'string' ? V[name] ?? r.pack.views[name] : name;
  Object.assign(r.look, {auto: false, exposure: v.exposure ?? 1, day: v.day ?? 1, lamp: 1, grey: false, haze: v.haze ?? 6e-5 /* HAZE of ship/daylight.mjs */});
  r.flooding = v.flood !== undefined; if (r.flooding) r.flood.seek(v.flood);
  return v;
}
const mid = (l, q = .5) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; };
const f2 = v => +v.toFixed(2);

async function times() {
  const d = S.r.device, n = S.n; if (!n) return [];
  const back = d.createBuffer({size: n * 8, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ}), e = d.createCommandEncoder();
  e.resolveQuerySet(S.set, 0, n, S.res, 0); e.copyBufferToBuffer(S.res, 0, back, 0, n * 8); d.queue.submit([e.finish()]);
  await back.mapAsync(GPUMapMode.READ); const t = new BigUint64Array(back.getMappedRange().slice(0)); back.destroy();
  return S.tags.map(g => ({name: g.name, a: Number(t[g.i]) / 1e6, b: Number(t[g.i + 1]) / 1e6}));
}
// `frames` pictures of one view. The shadow map near the eye and the pictures of
// rooms are finished first; `again` names what is drawn anew every time.
export async function run(name, {frames = 40, w = 1920, h = 1080, again = '', running = false} = {}) {
  const {cameraFor} = await import(app() + 'renderer.ts'), r = S.r, d = r.device, v = use(name), cam = cameraFor(v, w, h);
  if (S.out.w !== w) { S.out.tex.destroy(); S.out = {tex: d.createTexture({size: [w, h], format: 'rgba8unorm', usage: 16}), w, h}; }
  const view = S.out.tex.createView(), cpu = [], all = [], per = {}, span = [], sums = [];
  for (let i = 0; i < 4; i++) r.render(cam, w, h, 1, view, true);
  // One side of a room's picture is drawn a frame, and up to twelve rooms near by
  // are drawn ahead, with a frame between two of them: wait until none is due.
  let more = 0; for (let idle = 0; idle < 3 && more < 200; more++) { r.render(cam, w, h, 1, view, false); idle = r.job ? 0 : idle + 1; }
  // `mirrorOf` gives the names of the rooms mirrored from here.
  const job = r.mirrorOf; if (!again.includes('mirror')) r.mirrorOf = function () { return this.rooms; };
  await d.queue.onSubmittedWorkDone();
  for (let i = 0; i < frames; i++) {
    if (again.includes('shadow')) r.nearAt = [1e9, 0, 0];
    if (running && r.flooding) r.flood.seek(v.flood + i / 60);
    S.n = 0; S.tags = []; S.on = S.clock; const a = performance.now(); r.render(cam, w, h, 1, view, false); const b = performance.now(); S.on = false;
    await d.queue.onSubmittedWorkDone(); all.push(performance.now() - a); cpu.push(b - a);
    const t = await times(), one = {}; for (const p of t) one[p.name] = (one[p.name] ?? 0) + Math.max(0, p.b - p.a);
    for (const [k, x] of Object.entries(one)) (per[k] ??= []).push(x);
    sums.push(Object.values(one).reduce((s, x) => s + x, 0)); if (t.length) span.push(Math.max(...t.map(p => p.b)) - Math.min(...t.map(p => p.a)));
  }
  r.mirrorOf = job;
  return {view: typeof name === 'string' ? name : 'own', size: w + 'x' + h, warm: more, gpu: f2(mid(sums)), low: f2(mid(sums, .1)), high: f2(mid(sums, .9)), span: f2(mid(span)), wait: f2(mid(all)), cpu: f2(mid(cpu)), cpuHigh: f2(mid(cpu, .9)), mtri: f2(r.triangles / 1e6), passes: Object.fromEntries(Object.entries(per).map(([k, l]) => [k, f2(mid(l))]))};
}

// --- trials ------------------------------------------------------------------
export function back() { const r = S.r, w = S.was; Object.assign(r, {vb: w.vb, lb: w.lb, ib: w.ib, kvb: w.kvb, klb: w.klb, kib: w.kib, bind0: w.bind0}); r.pack.groups = w.groups; r.pack.kinds.list = w.list; r.pack.lamps = w.lamps; Object.assign(r.pipes, w.pipes); delete r.choose; if (S.extra) { for (const b of S.extra) b.destroy(); S.extra = null; } names(); }

// Every triangle cut in two, so that the picture stays the same and only the
// number of triangles and points grows.
export async function halve() {
  back(); const r = S.r, d = r.device, bin = n => fetch('/fresh/' + n + '?' + Date.now()).then(q => q.arrayBuffer()), P = r.pack;
  const [geo, light, kgeo, klight] = await Promise.all(['geometry.bin', 'light.bin', 'kinds.bin', 'kinds-light.bin'].map(bin)); S.extra = [];
  const cut = (g, l, nv, ni) => {
    const nt = ni / 3, V = new Uint32Array(d2(g, 0, nv * 8)), I = new Uint32Array(d2(g, nv * 32, ni)), L = new Uint32Array(l), F = new Float32Array(V.buffer, V.byteOffset, V.length);
    const vb = d.createBuffer({size: (nv + nt) * 32, usage: 32 | 8, mappedAtCreation: true}), lb = d.createBuffer({size: (nv + nt) * 8, usage: 32 | 8, mappedAtCreation: true}), ib = d.createBuffer({size: nt * 24, usage: 16 | 8, mappedAtCreation: true});
    const W = new Uint32Array(vb.getMappedRange()), WF = new Float32Array(W.buffer), WL = new Uint32Array(lb.getMappedRange()), J = new Uint32Array(ib.getMappedRange()); 
    // Points are laid down in the order they are first used, as the build does:
    // midpoints all at the end would cost the card three times as much.
    const at = new Int32Array(nv).fill(-1); let top = 0;
    const put = v => { if (at[v] < 0) { at[v] = top; W.set(V.subarray(v * 8, v * 8 + 8), top * 8); WL[top * 2] = L[v * 2]; WL[top * 2 + 1] = L[v * 2 + 1]; top++; } return at[v]; };
    for (let t = 0; t < nt; t++) {
      let a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2]; const len = (p, q) => (F[p * 8] - F[q * 8]) ** 2 + (F[p * 8 + 1] - F[q * 8 + 1]) ** 2 + (F[p * 8 + 2] - F[q * 8 + 2]) ** 2, ab = len(a, b), bc = len(b, c), ca = len(c, a);
      if (bc >= ab && bc >= ca) [a, b, c] = [b, c, a]; else if (ca >= ab) [a, b, c] = [c, a, b];
      const na = put(a), m = top++, nc = put(c), nb = put(b), o = m * 8; for (const k of [0, 1, 2, 4, 5]) WF[o + k] = (F[a * 8 + k] + F[b * 8 + k]) / 2; W[o + 3] = V[a * 8 + 3]; W[o + 6] = V[a * 8 + 6]; W[o + 7] = V[a * 8 + 7]; WL[m * 2] = L[a * 2]; WL[m * 2 + 1] = L[a * 2 + 1];
      J.set([na, m, nc, m, nb, nc], t * 6);
    }
    for (const x of [vb, lb, ib]) { x.unmap(); S.extra.push(x); } return [vb, lb, ib];
  };
  [r.vb, r.lb, r.ib] = cut(geo, light, P.vertices, P.indices); [r.kvb, r.klb, r.kib] = cut(kgeo, klight, P.kinds.vertices, P.kinds.indices);
  P.groups = S.was.groups.map(g => ({...g, from: g.from * 2, count: g.count * 2})); P.kinds.list = Object.fromEntries(Object.entries(S.was.list).map(([k, v]) => [k, {...v, ranges: v.ranges.map(q => ({...q, from: q.from * 2, count: q.count * 2}))}]));
}
const d2 = (g, o, n) => new Uint32Array(g, o, n);

// The same things drawn `times` over, the copies hidden behind the first.
export function hidden(times) {
  back(); const r = S.r; for (const k of ['solid4', 'solidMany4']) r.pipes[k] = S.twin.get(S.was.pipes[k])(); names();
  if (times > 1) r.choose = cam => { const c = S.was.choose.call(r, cam), n = l => Array.from({length: times}, () => l).flat(); return {groups: n(c.groups), stands: n(c.stands)}; };
}
// `times` as many lamps, set beside those there are. 0: none.
export function lamps(times) {
  back(); const r = S.r, d = r.device, L = S.was.lamps, many = []; for (let i = 0; i < Math.round(L.length * times); i++) { const l = L[i % L.length], k = Math.floor(i / L.length) * .4; many.push({...l, p: [l.p[0] + k, l.p[1] + k, l.p[2]]}); }
  r.pack.lamps = many; const a = new Float32Array(Math.max(1, many.length) * 8); many.forEach((l, i) => a.set([...l.p, 0, ...l.color.map(c => c * l.power), 0], i * 8));
  const t = performance.now(), grid = r.lampGrid(), took = performance.now() - t; S.extra = [a, grid].map(q => { const b = d.createBuffer({size: Math.max(16, q.byteLength), usage: 128 | 8}); d.queue.writeBuffer(b, 0, q); return b; });
  r.bind0 = d.createBindGroup({...S.bind0, entries: S.bind0.entries.map(e => e.binding === 2 ? {binding: 2, resource: {buffer: S.extra[0]}} : e.binding === 6 ? {binding: 6, resource: {buffer: S.extra[1]}} : e)});
  return {lamps: many.length, gridMs: Math.round(took), gridMB: f2(grid.byteLength / 1e6)};
}
// Surfaces dealt out over copies: `small` sheets of 1,024 and `big` of 2,048 in
// place of those loaded, all of them in use, in the form they were loaded in.
export function sheets(small, big = 0) {
  textures(S.r.pack.textures.length); const r = S.r, d = r.device, P = r.pack, from = S.texDesc.slice(0, 2), have = from[0].depthOrArrayLayers, e = d.createCommandEncoder();
  const block = from[0].format.startsWith('bc') ? 4 : 1, array = (t, N, n) => { const q = d.createTexture({size: [N, N, n], format: t.format, mipLevelCount: Math.log2(N) + 1, usage: 4 | 2}); S.extra.push(q); return q; };
  const [a, b, A, B] = [...from.map(t => array(t, 1024, small)), ...from.map(t => array(t, 2048, Math.max(1, big)))];
  from.forEach((t, k) => {
    const put = (to, l, m, src, at = [0, 0]) => { const s = Math.max(block, 1024 >> src); e.copyTextureToTexture({texture: t, mipLevel: src, origin: [0, 0, l % have]}, {texture: to, mipLevel: m, origin: [...at, l]}, [s, s, 1]); };
    for (let l = 0; l < small; l++) for (let m = 0; m < 11; m++) put([a, b][k], l, m, m);
    for (let l = 0; l < big; l++) { for (const at of [[0, 0], [1024, 0], [0, 1024], [1024, 1024]]) put([A, B][k], l, 0, 0, at); for (let m = 1; m < 12; m++) put([A, B][k], l, m, m - 1); }
  }); d.queue.submit([e.finish()]);
  const kinds = {glass: 1, lead: 2, lamp: 3, portOutside: 4, view: 5}, mats = new Float32Array(P.materials.length * 12);
  P.materials.forEach((m, i) => { const at = i % (small + big); mats.set([...m.tint, at < small ? at : 1000 + at - small, m.size, m.rough, m.metal ?? 0, m.bump ?? 0, m.coat ?? 0, kinds[m.kind] ?? 0, m.glow ?? 0, 0], i * 12); });
  const list = d.createBuffer({size: mats.byteLength, usage: 128 | 8}); d.queue.writeBuffer(list, 0, mats); S.extra.push(list);
  const view = {3: a, 4: b, 9: A, 10: B};
  r.bind0 = d.createBindGroup({...S.bind0, entries: S.bind0.entries.map(q => q.binding === 1 ? {binding: 1, resource: {buffer: list}} : view[q.binding] ? {binding: q.binding, resource: view[q.binding].createView({dimension: '2d-array'})} : q)});
  return {small, big, MB: Math.round(S.textures / 1e6), materials: P.materials.length};
}
// Surfaces dealt out over `count` textures. More than there are: copies.
export function textures(count) {
  back(); const r = S.r, d = r.device, P = r.pack, have = P.textures.length, all = S.texDesc.slice(0, 2); S.extra = [];
  const kinds = {glass: 1, lead: 2, lamp: 3, portOutside: 4, view: 5}, mats = new Float32Array(P.materials.length * 12);
  P.materials.forEach((m, i) => mats.set([...m.tint, count === have ? P.textures.indexOf(m.tex) : i % count, m.size, m.rough, m.metal ?? 0, m.bump ?? 0, m.coat ?? 0, kinds[m.kind] ?? 0, m.glow ?? 0, 0], i * 12));
  const b = d.createBuffer({size: mats.byteLength, usage: 128 | 8}); d.queue.writeBuffer(b, 0, mats); S.extra.push(b); let two = all;
  if (count > have) { const e = d.createCommandEncoder(); two = all.map(t => { const n = d.createTexture({size: [1024, 1024, count], format: 'rgba8unorm', mipLevelCount: 11, usage: 4 | 2}); for (let l = 0; l < count; l++) for (let m = 0; m < 11; m++) e.copyTextureToTexture({texture: t, mipLevel: m, origin: [0, 0, l % have]}, {texture: n, mipLevel: m, origin: [0, 0, l]}, [1024 >> m, 1024 >> m, 1]); S.extra.push(n); return n; }); d.queue.submit([e.finish()]); }
  r.bind0 = d.createBindGroup({...S.bind0, entries: S.bind0.entries.map(e => e.binding === 1 ? {binding: 1, resource: {buffer: b}} : e.binding === 3 ? {binding: 3, resource: two[0].createView({dimension: '2d-array'})} : e.binding === 4 ? {binding: 4, resource: two[1].createView({dimension: '2d-array'})} : e)});
}
// Asks the card which of the drawn pieces show at least one sample, then draws
// only those: the most that hiding by room and door could ever save with the
// pieces the ship is cut into today.
export async function shown(name, w = 1920, h = 1080) {
  back(); const {cameraFor} = await import('/fresh/app/renderer.ts'), r = S.r, d = r.device, v = use(name), cam = cameraFor(v, w, h);
  if (S.out.w !== w) { S.out.tex.destroy(); S.out = {tex: d.createTexture({size: [w, h], format: 'rgba8unorm', usage: 16}), w, h}; }
  const c = S.was.choose.call(r, cam); r.render(cam, w, h, 1, S.out.tex.createView(), true);
  const K = r.pack.kinds.list, list = [...c.groups.map(g => ({g})), ...c.stands.map(s => ({s}))], set = d.createQuerySet({type: 'occlusion', count: Math.max(1, list.length)});
  const e = d.createCommandEncoder(), p = e.beginRenderPass({occlusionQuerySet: set, colorAttachments: [{view: r.targets.ms.createView(), loadOp: 'clear', storeOp: 'discard'}], depthStencilAttachment: {view: r.targets.depth.createView(), depthLoadOp: 'load', depthStoreOp: 'store'}});
  p.setBindGroup(0, r.bind0); p.setBindGroup(1, r.bindRoom); const tri = [];
  list.forEach((x, i) => {
    p.beginOcclusionQuery(i); let n = 0;
    if (x.g) { p.setPipeline(r.pipes[x.g.glass ? 'glass4' : 'solid4']); p.setVertexBuffer(0, r.vb); p.setVertexBuffer(1, r.lb); p.setIndexBuffer(r.ib, 'uint32'); p.drawIndexed(x.g.count, 1, x.g.from); n = x.g.count / 3; }
    else { p.setVertexBuffer(0, r.kvb); p.setVertexBuffer(1, r.klb); p.setVertexBuffer(2, r.sb); p.setIndexBuffer(r.kib, 'uint32'); for (const q of K[x.s.kind].ranges) { p.setPipeline(r.pipes[q.glass ? 'glassMany4' : 'solidMany4']); p.drawIndexed(q.count, x.s.count, q.from, 0, x.s.first); n += q.count / 3 * x.s.count; } }
    p.endOcclusionQuery(); tri.push(n);
  }); p.end();
  const res = d.createBuffer({size: list.length * 8, usage: GPUBufferUsage.QUERY_RESOLVE | 4}), rd = d.createBuffer({size: list.length * 8, usage: 8 | 1}); e.resolveQuerySet(set, 0, list.length, res, 0); e.copyBufferToBuffer(res, 0, rd, 0, list.length * 8); d.queue.submit([e.finish()]);
  await rd.mapAsync(1); const got = new BigUint64Array(rd.getMappedRange()), keep = new Set(list.filter((_, i) => got[i] > 0n).map(x => x.g ?? x.s)), total = tri.reduce((a, b) => a + b, 0), vis = tri.reduce((a, b, i) => a + (got[i] > 0n ? b : 0), 0);
  for (const b of [res, rd]) b.destroy(); set.destroy();
  r.choose = cam => { const q = S.was.choose.call(r, cam); return {groups: q.groups.filter(g => keep.has(g)), stands: q.stands.filter(s => keep.has(s))}; };
  return {pieces: list.length, shown: keep.size, mtri: f2(total / 1e6), shownMtri: f2(vis / 1e6)};
}
// Processor alone: choosing what to draw, walking, doors.
export function hands(name, n = 200) {
  const r = S.r, v = use(name), w = S.walker, t = (f, k = n) => { const l = []; for (let i = 0; i < k; i++) { const a = performance.now(); f(i); l.push(performance.now() - a); } return [f2(l.reduce((s, x) => s + x, 0) / k), f2(Math.max(...l))]; }, ok = w.place([...v.eye]);
  return {choose: t(() => S.was.choose.call(r, S.cam ??= {eye: v.eye, view: new Float32Array(16), proj: new Float32Array(16)})), walks: ok, walk: ok ? t(i => w.step(1 / 60, [Math.cos(i / 30) * 2.3, Math.sin(i / 30) * 2.3])) : null, doors: t(i => r.doors.step(1 / 60, [v.eye[0] + i / 50, v.eye[1], v.eye[2] - 1.62], [1, 0]))};
}
export async function save(name, as, w = 1920, h = 1080) { const {cameraFor} = await import('/fresh/app/renderer.ts'), r = S.r, v = use(name); r.look.auto = v.exposure === undefined; const b = await r.picture(cameraFor(v, w, h), w, h, 1); return (await fetch('/fresh-save?name=' + as, {method: 'POST', body: b})).text(); }
export function close() { S.r?.device.destroy(); }
