// What stands around the rooms of a draft.
//
// A draft (`build.mjs --only ...`) has none of the rooms next to its own. So the
// open sky stood behind every ceiling, wall and floor, a thousand times brighter
// than the lamps. Whatever touches a lining or passes through it by a few
// millimetres (head of a rivet, foot of a beam, back edge of a skirting, a hook)
// has points behind it; they took the light of the sky, and the page draws it from
// point to point out into the room: white seams, glowing rivets. In the whole ship
// the same points lie in the dark between two rooms. Daylight also came in at every
// open doorway. And the picture of the room that floors, glasses and varnish mirror
// had the sky in it wherever a wall belongs to a module left out: grey, cold wood
// with pale rims (#2527).
//
// So the rest of the ship is kept, as triangles without her furniture, each with
// the module that drew it. A draft takes from it what it does not draw itself:
//   up to SHOW metres off    goes into the package, roughly lit, under its own part
//                            names, marked `around`: what one sees and mirrors
//   up to NEAR metres        stands there while the light is worked out, and no more:
//                            throws shade, sends light on
//   farther off              the same, but only in its large forms: points are drawn
//                            together on a net of COARSE metres. Triangles are not left
//                            out by their size, for walls are drawn in small squares
//                            and through the hole the sky would look in again
//   up to LIGHTS metres      her lamps and side lights
//
//   node fresh/around.mjs     draws the whole ship and keeps it (4 minutes, no
//                             light, 9 GB: one at a time). A whole build does it too.
//
// The store is fresh/out/around. `build.mjs --alone` does without it.
import {closeSync, existsSync, fstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export const DIR = join(import.meta.dirname, 'out/around'), CELL = 2, SHOW = 3, NEAR = 8, LAP = 3, LIGHTS = 10, COARSE = .5, TINY = .02;
/** Makes the boxes of --near fit the rooms, in place. Outside them the light is rough, and a single point
 * that found a window by chance is a pale patch, a hexagon of six triangles: the tank of the swimming bath had
 * coloured ones all over because the box ended above its floor (out/pool/before-after-bath.jpg). So a room that a
 * box covers for the most part is taken whole, and of two boxes one over the other, as in a well of stairs, also
 * what lies between them, up to 7 m. `rooms`: [{lo, hi}]. */
export function wholeRooms(boxes, rooms) {
  const over = (b, lo, hi, k) => Math.max(0, Math.min(b[k + 3], hi[k]) - Math.max(b[k], lo[k]));
  for (const b of boxes) for (const {lo, hi} of rooms) if ([0, 1, 2].reduce((s, k) => s * over(b, lo, hi, k) / (hi[k] - lo[k]), 1) > .4) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], lo[k] - .3); b[k + 3] = Math.max(b[k + 3], hi[k] + .3); }
  for (const a of [...boxes]) for (const b of [...boxes]) {
    const lo = [0, 1].map(k => Math.max(a[k], b[k])), hi = [0, 1].map(k => Math.min(a[k + 3], b[k + 3])), gap = b[2] - a[5];
    if (gap > 0 && gap < 7 && lo.every((v, k) => hi[k] > v)) boxes.push([...lo, a[5], ...hi, b[2]]);
  }
  return boxes;
}
const FORMAT = 3;
// The lists of the file in their order: numbers to a point, of the fine points only?
const LISTS = [['points', Float32Array, 3, false], ['mats', Uint16Array, 1, false], ['parts', Uint16Array, 1, true], ['nrm', Int8Array, 3, true], ['uv', Float32Array, 2, true]];

/** The kept form of a ship: groups of triangles by box of CELL metres and module, fine and coarse.
 * `ends`: [{name, parts, ports}] how many parts and side lights there were when each module was done. */
export function gather(ship, ends, {materials, taken = [], rooms = []}) {
  if (ends.length > 64) throw Error('more modules than around.mjs has numbers for');
  const {pos: P, idx: I, vmat: M, vpart, nrm: N, uv: U} = ship, nt = I.length / 3, moduleOf = new Uint8Array(ship.parts.length), portOf = i => Math.max(0, ends.findIndex(e => i < e.ports));
  for (let i = 0, k = 0; i < moduleOf.length; i++) { while (k < ends.length - 1 && i >= ends[k].parts) k++; moduleOf[i] = k; }
  const key = (p, m) => ((Math.floor(p[0] / CELL) + 64) * 256 + Math.floor(p[1] / CELL) + 128) * 256 * 64 + (Math.floor(p[2] / CELL) + 64) * 64 + m;
  const fine = new Float64Array(nt).fill(-1), all = new Float64Array(nt), q = [0, 0, 0];
  for (let t = 0; t < nt; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3; let most = 0;
    for (const [u, v] of [[a, b], [b, c], [c, a]]) most = Math.max(most, (P[u] - P[v]) ** 2 + (P[u + 1] - P[v + 1]) ** 2 + (P[u + 2] - P[v + 2]) ** 2);
    for (let k = 0; k < 3; k++) q[k] = (P[a + k] + P[b + k] + P[c + k]) / 3;
    all[t] = key(q, moduleOf[vpart[a / 3]]); if (most > TINY * TINY) fine[t] = all[t];
  }
  // One place stands for all points in one box of the net.
  const net = new Map(), stands = new Uint32Array(P.length / 3);
  for (let i = 0; i < stands.length; i++) { const k = (Math.round(P[i * 3] / COARSE) + 4096) * 2 ** 26 + (Math.round(P[i * 3 + 1] / COARSE) + 4096) * 2 ** 13 + Math.round(P[i * 3 + 2] / COARSE) + 4096; let f = net.get(k); if (f === undefined) net.set(k, f = i); stands[i] = f; }
  const groups = [], pts = [], mats = [], parts = [], nrm = [], uv = [], idx = [], local = new Int32Array(stands.length).fill(-1);
  const put = (level, keys, of) => {
    const order = new Uint32Array(nt); let n = 0; for (let t = 0; t < nt; t++) if (keys[t] >= 0) order[n++] = t;
    const list = order.subarray(0, n).sort((a, b) => keys[a] - keys[b] || a - b), seen = new Set(); let last = -1, g = null, own = [];
    const close = () => { for (const i of own) local[i] = -1; own = []; if (g) { g.points = mats.length - g.point; g.count = idx.length - g.from; if (!g.count) groups.pop(); } seen.clear(); };
    for (const t of list) {
      const v = [of(I[t * 3]), of(I[t * 3 + 1]), of(I[t * 3 + 2])]; if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
      if (keys[t] !== last) { close(); last = keys[t]; g = {level, module: last % 64, cell: [Math.floor(last / 64 / 256 / 256) - 64, Math.floor(last / 64 / 256) % 256 - 128, Math.floor(last / 64) % 256 - 64], from: idx.length, point: mats.length}; groups.push(g); }
      if (level) { const s = [...v].sort((a, b) => a - b).join(); if (seen.has(s)) continue; seen.add(s); }
      const m = M[I[t * 3]];
      for (const i of v) {
        if (local[i] < 0) {
          local[i] = mats.length - g.point; own.push(i); pts.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); mats.push(level ? m : M[i]);
          if (!level) { parts.push(vpart[i]); for (let k = 0; k < 3; k++) nrm.push(Math.round(Math.max(-1, Math.min(1, N[i * 3 + k])) * 127)); uv.push(U[i * 2], U[i * 2 + 1]); }
        }
        idx.push(local[i]);
      }
    }
    close();
  };
  put(0, fine, i => i); put(1, all, i => stands[i]);
  return {
    head: {format: FORMAT, at: new Date().toISOString(), modules: ends.map(e => e.name), materials, taken, rooms, points: mats.length, finePoints: parts.length, indices: idx.length,
      parts: ship.parts.map(({from, to, lo, hi, index, ...p}) => p),
      lamps: ship.lamps.map(l => ({p: l.p, color: l.color, power: l.power, radius: l.radius, module: moduleOf[ship.byId.get(l.part)?.index ?? 0]})),
      ports: ship.ports.map((p, i) => ({p: p.p, n: p.n, radius: p.radius, module: portOf(i)})), groups},
    idx: Uint32Array.from(idx), points: Float32Array.from(pts), mats: Uint16Array.from(mats), parts: Uint16Array.from(parts), nrm: Int8Array.from(nrm), uv: Float32Array.from(uv),
  };
}

/** What a ship needs beside its triangles to be kept. `modules`: the list of ship/modules.mjs. */
export async function besides(ship, ends, modules, materials) {
  const rooms = []; for (const {name} of ends) for (const id of (await modules[name]()).rooms ?? []) rooms.push([id, name]);
  return {materials, rooms, taken: [...ship.taken, ...ship.laidOver ?? []].map(t => ({id: t.id.split('#')[0], by: t.by, lo: t.lo, hi: t.hi}))};
}

const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
export function save(kept, dir = DIR) {
  mkdirSync(dir, {recursive: true}); const bin = `ship-${Date.now()}.bin`, aside = join(dir, `head.${process.pid}`);
  writeFileSync(join(dir, bin), Buffer.concat([bytes(kept.idx), ...LISTS.map(([n]) => bytes(kept[n]))])); writeFileSync(aside, JSON.stringify({...kept.head, bin})); renameSync(aside, join(dir, 'ship.json'));
  for (const f of readdirSync(dir)) if (/^ship-\d+\.bin$/.test(f) && f !== bin) try { rmSync(join(dir, f)); } catch { /* somebody reads it; the next one takes it away */ }
}

const away = (b, lo, hi) => Math.hypot(...lo.map((v, k) => Math.max(b[k] - hi[k], 0, v - b[k + 3])));
/** What stands round `boxes` and is not of the modules `own`, or null if nothing is kept. To a point: points, mats and,
 * where `fine`, parts, nrm, uv; to a triangle: idx, module, fine (0 coarse, 1 fine, 2 to be shown). */
export function around(boxes, own, {dir = DIR} = {}) {
  const file = join(dir, 'ship.json');
  for (let turn = 0; ; turn++) {
    if (!existsSync(file)) return null; const head = JSON.parse(readFileSync(file, 'utf8')); if (head.format !== FORMAT) return null;
    let f; try { f = openSync(join(dir, head.bin), 'r'); } catch (e) { if (turn > 3) throw e; continue; } // just replaced by a newer one
    try {
      const mine = head.modules.map(m => own.includes(m)), some = [], how = [];
      for (const g of head.groups) { if (mine[g.module]) continue; const lo = g.cell.map(c => c * CELL), d = Math.min(...boxes.map(b => away(b, lo, lo.map(v => v + CELL)))); if (g.level ? d > NEAR - LAP : d <= NEAR) { some.push(g); how.push(g.level ? 0 : d <= SHOW ? 2 : 1); } }
      const count = some.reduce((n, g) => n + g.points, 0), idx = new Uint32Array(some.reduce((n, g) => n + g.count, 0)), module = new Uint8Array(idx.length / 3), fine = new Uint8Array(idx.length / 3), out = {head, idx, module, fine};
      if (fstatSync(f).size !== head.indices * 4 + LISTS.reduce((n, [, A, each, part]) => n + A.BYTES_PER_ELEMENT * each * (part ? head.finePoints : head.points), 0)) throw Error('fresh/out/around is damaged: node fresh/around.mjs makes it anew');
      // Groups that follow each other in the file are read at one go.
      const read = (to, list, from, size, base, each) => { for (let i = 0, at = 0; i < list.length;) { let n = 0, j = i; while (j < list.length && (j === i || from(list[j]) === from(list[j - 1]) + size(list[j - 1]))) n += size(list[j++]); readSync(f, to, at * each, n * each, base + from(list[i]) * each); at += n; i = j; } };
      read(bytes(idx), some, g => g.from, g => g.count, 0, 4); let base = head.indices * 4;
      for (const [n, A, each, part] of LISTS) { const e = A.BYTES_PER_ELEMENT * each; out[n] = new A(count * each); read(bytes(out[n]), part ? some.filter(g => !g.level) : some, g => g.point, g => g.points, base, e); base += e * (part ? head.finePoints : head.points); } // the fine groups come first, here as there
      let p = 0, t = 0; some.forEach((g, i) => { for (let j = t; j < t + g.count; j++) idx[j] += p; module.fill(g.module, t / 3, (t + g.count) / 3); fine.fill(how[i], t / 3, (t + g.count) / 3); p += g.points; t += g.count; });
      const reach = l => boxes.some(b => away(b, l.p, l.p) < LIGHTS) && !mine[l.module];
      return Object.assign(out, {lamps: head.lamps.filter(reach), ports: head.ports.filter(reach)});
    } finally { closeSync(f); }
  }
}

// In the whole ship a trade takes a surface over: its carpet lies where the bare
// floor of the room was. A draft without that trade shows the bare floor, and the
// kept carpet would lie on it and make it black. So what lies close before such a
// surface is taken off again, and the lamps that replaced those of the room go too.
// So it is with the wood of the open decks: with it the sheet under it is drawn .05 lower
// (`s.planked`, trades/deck-wood.mjs), without it at the height of the planks, and both lay
// in one plane and showed in rags (board #3610). `laidOver` of the ship names those sheets.
const FRONT = .12, BESIDE = .3;
/** Takes from `kept` what covers surfaces that the draft shows and the whole ship does not. Returns how many triangles.
 * `rooms`: [{by, lo, hi}] rooms that a module of the whole ship draws in its own way, and the draft plain. */
export function uncover(kept, ship, rooms = []) {
  const modules = new Map(kept.head.modules.map((m, i) => [m, i])), here = new Set(kept.module);
  const list = [...kept.head.taken.filter(t => ship.byId.has(t.id)).map(t => ({part: ship.byId.get(t.id).index, by: modules.get(t.by), lo: t.lo, hi: t.hi})), ...rooms].filter(t => here.has(t.by) && t.lo.every(Number.isFinite));
  if (!list.length) return 0;
  const byPart = new Map(), boxes = list.filter(t => t.part === undefined); for (const t of list) if (t.part !== undefined) { if (!byPart.has(t.part)) byPart.set(t.part, new Set()); byPart.get(t.part).add(t.by); }
  const cells = new Map(), key = (x, y, z) => (Math.floor(x / BESIDE) + 4096) * 2 ** 26 + (Math.floor(y / BESIDE) + 4096) * 2 ** 13 + Math.floor(z / BESIDE) + 4096, {pos: P, idx: I, vpart} = ship;
  const inBox = (t, p, more) => p.every((v, k) => v > t.lo[k] - more && v < t.hi[k] + more), flat = (a, b, c) => { const e = b.map((v, k) => v - a[k]), f = c.map((v, k) => v - a[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); return l > 1e-10 ? n.map(v => v / l) : null; };
  // Only where something is kept that could be taken off, in cubes of 2 m: asked all
  // over the ship, a draft of the cabins took 15 s for it.
  const whose = new Set(list.map(t => t.by)), spots = new Set(), cube = (x, y, z) => (Math.floor(x / 2) + 512) * 2 ** 20 + (Math.floor(y / 2) + 512) * 2 ** 10 + Math.floor(z / 2) + 512;
  for (let t = 0; t < kept.fine.length; t++) if (kept.fine[t] && whose.has(kept.module[t])) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) { const v = kept.points[kept.idx[t * 3 + k] * 3 + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
    for (let x = lo[0] - .3; x < hi[0] + 2.3; x += 2) for (let y = lo[1] - .3; y < hi[1] + 2.3; y += 2) for (let z = lo[2] - .3; z < hi[2] + 2.3; z += 2) spots.add(cube(Math.min(x, hi[0] + .3), Math.min(y, hi[1] + .3), Math.min(z, hi[2] + .3)));
  }
  const apart = i => { // no cube of a small triangle's corners is asked; a large one is always looked at
    const c = [0, 1, 2].map(k => I[i + k] * 3), wide = Math.max(...[0, 1, 2].map(a => Math.max(P[c[0] + a], P[c[1] + a], P[c[2] + a]) - Math.min(P[c[0] + a], P[c[1] + a], P[c[2] + a])));
    return wide < 2 && !c.some(j => spots.has(cube(P[j], P[j + 1], P[j + 2])));
  };
  for (let i = 0; i < I.length; i += 3) {
    const by = byPart.get(vpart[I[i]]); if (!by && !boxes.length || apart(i)) continue;
    const p =[0, 1, 2].map(k => { const j = I[i + k] * 3; return [P[j], P[j + 1], P[j + 2]]; }), m = [0, 1, 2].map(k => (p[0][k] + p[1][k] + p[2][k]) / 3), of = [...by ?? []]; for (const t of boxes) if (inBox(t, m, .02)) of.push(t.by);
    if (!of.length) continue; const n = flat(...p); if (!n) continue;
    const steps = Math.min(64, Math.max(1, Math.ceil(Math.max(...[0, 1, 2].map(k => Math.hypot(...p[k].map((c, a) => c - p[(k + 1) % 3][a])))) / (BESIDE * .7))));
    for (let a = 0; a <= steps; a++) for (let b = 0; b <= steps - a; b++) {
      const q = [0, 1, 2].map(k => p[0][k] + (p[1][k] - p[0][k]) * a / steps + (p[2][k] - p[0][k]) * b / steps), c = key(...q); let l = cells.get(c); if (!l) cells.set(c, l = []);
      // One of each plane is enough for a box.
      for (const t of of) if (!l.some(s => s[6] === t && s[3] * n[0] + s[4] * n[1] + s[5] * n[2] > .99 && Math.abs((q[0] - s[0]) * s[3] + (q[1] - s[1]) * s[4] + (q[2] - s[2]) * s[5]) < .004 && Math.hypot(q[0] - s[0], q[1] - s[1], q[2] - s[2]) < BESIDE / 2)) l.push([...q, ...n, t]);
    }
  }
  const {points: Q, idx: K} = kept, covers = (x, y, z, n, by) => {
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const l = cells.get(key(x + i * BESIDE, y + j * BESIDE, z + k * BESIDE)); if (l) for (const s of l) {
      if (s[6] !== by || Math.abs(s[3] * n[0] + s[4] * n[1] + s[5] * n[2]) < .9) continue; const d = [x - s[0], y - s[1], z - s[2]], h = d[0] * s[3] + d[1] * s[4] + d[2] * s[5]; if (h > -.003 && h < FRONT && d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - h * h < BESIDE * BESIDE) return true;
    } }
    return false;
  };
  const who = new Set(list.map(t => t.by)); let w = 0, gone = 0;
  for (let t = 0; t < K.length / 3; t++) {
    let off = false;
    if (kept.fine[t] && who.has(kept.module[t])) {
      const p = [0, 1, 2].map(k => { const i = K[t * 3 + k] * 3; return [Q[i], Q[i + 1], Q[i + 2]]; }), m = [0, 1, 2].map(k => (p[0][k] + p[1][k] + p[2][k]) / 3), n = flat(...p);
      off = !!n && [m, ...p.map(c => c.map((v, k) => v * .8 + m[k] * .2))].some(c => covers(...c, n, kept.module[t]));
    }
    if (off) { gone++; continue; } if (w !== t) { K.copyWithin(w * 3, t * 3, t * 3 + 3); kept.module[w] = kept.module[t]; kept.fine[w] = kept.fine[t]; } w++;
  }
  for (const n of ['module', 'fine']) kept[n] = kept[n].subarray(0, w); kept.idx = K.subarray(0, w * 3);
  kept.lamps = kept.lamps.filter(l => !list.some(t => t.by === l.module && inBox(t, l.p, .3)));
  return gone;
}
/** Lamps of the draft that a kept lamp repeats are not lit twice. */
export const single = (lamps, own) => lamps.filter(l => !own.some(o => Math.hypot(...o.p.map((v, k) => v - l.p[k])) < .25));

/** Draws what is to be shown into the ship, and gives back the rest: {points, mats, idx} for the baker alone. */
export function show(kept, ship) {
  const {idx, fine, points, mats} = kept, to = new Int32Array(mats.length).fill(-1), part = new Map(), rest = {points: [], mats: [], idx: new Uint32Array(idx.length)}; let r = 0, n = 0;
  for (let t = 0; t < fine.length; t++) if (fine[t] === 2) for (let k = 0; k < 3; k++) {
    const i = idx[t * 3 + k];
    if (to[i] < 0) {
      to[i] = ship.pos.length / 3; ship.pos.push(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]); ship.nrm.push(kept.nrm[i * 3] / 127, kept.nrm[i * 3 + 1] / 127, kept.nrm[i * 3 + 2] / 127); ship.uv.push(kept.uv[i * 2], kept.uv[i * 2 + 1]); ship.vmat.push(mats[i]); ship.vleaf.push(0);
      let p = part.get(kept.parts[i]); if (p === undefined) { const own = kept.head.parts[kept.parts[i]]; part.set(kept.parts[i], p = ship.parts.length); ship.parts.push({...own, around: true, index: p, from: 0, to: 0, lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity]}); }
      ship.vpart.push(p); const q = ship.parts[p]; for (let a = 0; a < 3; a++) { q.lo[a] = Math.min(q.lo[a], points[i * 3 + a]); q.hi[a] = Math.max(q.hi[a], points[i * 3 + a]); }
    }
    ship.idx.push(to[i]); n++;
  }
  const own = new Int32Array(mats.length).fill(-1);
  for (let t = 0; t < fine.length; t++) if (fine[t] !== 2) for (let k = 0; k < 3; k++) { const i = idx[t * 3 + k]; if (own[i] < 0) { own[i] = rest.mats.length; rest.points.push(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]); rest.mats.push(mats[i]); } rest.idx[r++] = own[i]; }
  rest.idx = rest.idx.subarray(0, r); return {...rest, shown: n / 3, lamps: kept.lamps, ports: kept.ports};
}

/** How old the store is, in words. */
export const age = head => { const h = (Date.now() - Date.parse(head.at)) / 36e5; return h < 1 ? `${Math.round(h * 60)} minutes` : `${h.toFixed(h < 10 ? 1 : 0)} hours`; };

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const {place} = await import('./shots.mjs'); await place('whole', 1, t => console.log(`${t}. Somebody builds the whole ship; this starts by itself.`));
  const {Ship, MATERIALS} = await import('./ship/core.mjs'), {assemble, MODULES} = await import('./ship/modules.mjs'), {tuck} = await import('./ship/sheets.mjs'), t = Date.now(), ship = new Ship(), ends = [];
  await assemble(ship, {each: name => ends.push({name, parts: ship.parts.length, ports: ship.ports.length})}); tuck(ship); console.log(`drawn in ${((Date.now() - t) / 1000).toFixed(0)}s`);
  save(gather(ship, ends, await besides(ship, ends, MODULES, Object.keys(MATERIALS))));
  const f = statSync(join(DIR, JSON.parse(readFileSync(join(DIR, 'ship.json'), 'utf8')).bin)); console.log(`${(ship.idx.length / 3e6).toFixed(1)}M triangles kept as ${(f.size / 1e6).toFixed(0)} MB, ${((Date.now() - t) / 1000).toFixed(0)}s`); process.exit(0);
}
