// Every sheet of falling water the page draws, all over the ship and all night, and
// what makes the edge it falls from. Water that stands higher on one side than on
// the other needs something to hold it: a floor that ends, a sill, a tread, a door,
// an opening. A sheet with nothing at its upper edge is a fault.
//
//   node fresh/flood/falls.mjs [pack] [pack of the slices] [list]
//
// `list` names the places. Reads flood.bin, cells.bin and why.bin (src/main.rs).
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {existsSync, readFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {fileURLToPath} from 'node:url';
import {baked, NONE, SHUT} from './baked.mjs';
import {load} from './tight.mjs';

export const REAL = {side: 'the ship\'s side, a port or a rail', floor: 'a floor, a tread or something drawn that ends there', sill: 'a sill that is drawn', door: 'a door', opening: 'something drawn narrows the way'};
export const FAULT = {cargo: 'a stack of cargo that nobody sees', hidden: 'a wall that nobody sees', open: 'nothing: open floor'};
const LOW = .1, SILL = .04, DRAWN = 1, UNSEEN = 2, BESIDE = 4, CARGO = 4;

// What makes the edge from cell a over to cell b. `lo` floors, `made` what they are of,
// link: {sill, door, why}. b is null beyond the ship's side.
export function edge({lo, made, over, sill, door, why}) {
  if (over === null) return 'side'; if (door) return 'door';
  if (made === CARGO && sill > over + LOW) return 'cargo';
  if (sill - lo > SILL) return why & DRAWN ? 'sill' : why & UNSEEN ? 'hidden' : over > lo + SILL ? 'floor' : why & BESIDE ? 'opening' : 'open';
  return lo - over > SILL ? 'floor' : why & BESIDE ? 'opening' : 'open';
}

// The slices belonging to every baked cell, and for each side its widest link, as bake.rs takes it.
function matched(w, s, why) {
  const at = new Map(), key = (i, j) => j * s.nx + i, cell = new Int32Array(w.n).fill(-1); for (let c = 0; c < s.n; c++) { const k = s.col[c], l = at.get(k); if (l) l.push(c); else at.set(k, [c]); }
  for (let c = 0; c < w.n; c++) for (const q of at.get(key(w.i(c), w.j(c))) ?? []) if (Math.abs(s.lo[q] - w.lo(c)) < 2e-3) cell[c] = q;
  const back = new Int32Array(s.n).fill(-1); cell.forEach((q, c) => { if (q >= 0) back[q] = c; }); const link = new Int32Array(w.n * 4).fill(-1);
  for (let l = 0; l < s.m; l++) { const d = (s.door[l] & 1) * 2, tall = s.head[l] - s.sill[l]; for (const [p, z] of [[s.a[l], d + 1], [s.b[l], d]]) { const c = back[p]; if (c < 0) continue; const o = link[c * 4 + z]; if (o < 0 || tall > s.head[o] - s.sill[o]) link[c * 4 + z] = l; } }
  // The kind of every edge does not change with the night.
  const kinds = [...Object.keys(REAL), ...Object.keys(FAULT)], kind = new Uint8Array(w.n * 4).fill(255);
  for (let c = 0; c < w.n; c++) for (let z = 0; z < 4; z++) { const o = w.sides[c * 4 + z], l = link[c * 4 + z]; if (o === SHUT || cell[c] < 0 || l < 0) continue;
    kind[c * 4 + z] = kinds.indexOf(edge({lo: w.lo(c), made: why[cell[c]], over: o === NONE ? null : w.lo(o), sill: s.sill[l], door: s.door[l] >> 1, why: why[s.n + l]})); }
  return {kinds, kind};
}

if (!isMainThread) {
  const {pack, slices, times} = workerData, w = baked(pack), {kinds, kind} = matched(w, load(slices), readFileSync(fileURLToPath(new URL(`../../public/${slices}/flood/why.bin`, import.meta.url))));
  const seen = new Map(), all = kinds.map(() => 0); let lost = 0;
  for (const [T, dt] of times) { const s = w.at(T);
    for (let c = 0; c < w.n; c++) { if (s.D[c] < .002) continue; for (let z = 0; z < 4; z++) { const drop = s.falls(c, z); if (!drop) continue; const k = kind[c * 4 + z]; if (k === 255) { lost++; continue; } all[k] += dt; const id = c * 4 + z, o = seen.get(id); if (o) { o.t += dt; if (drop > o.drop) { o.drop = drop; o.at = T; } o.from = Math.min(o.from, T); } else seen.set(id, {k, t: dt, drop, at: T, from: T}); } } }
  parentPort.postMessage({all, lost, seen: [...seen]});
} else if (import.meta.filename === process.argv[1]) {
  const [pack = 'fresh-draft', slices = pack, list] = process.argv.slice(2), {tally} = await check(pack, slices);
  for (const [k, v] of Object.entries(tally.kinds)) console.log(`${k in FAULT ? 'FAULT' : '     '} ${k.padEnd(8)} ${String(v.edges).padStart(7)} edges ${(v.seconds / 60).toFixed(0).padStart(8)} edge-minutes  ${REAL[k] ?? FAULT[k]}`);
  console.log(`${tally.faults} faults at ${tally.places.length} places; ${tally.lost} without a slice; ${tally.took.toFixed(0)} s`);
  if (list) for (const p of tally.places.slice(0, +list || 60)) console.log(`${p.kind.padEnd(7)} ${p.room.padEnd(34)} x ${p.x.map(v => v.toFixed(1)).join('..')} y ${p.y.map(v => v.toFixed(1)).join('..')} z ${p.z.toFixed(1)}  ${p.edges} edges, from ${p.from.toFixed(0)} s, highest ${p.drop.toFixed(2)} m at ${p.at.toFixed(0)} s, ${(p.t / 60).toFixed(1)} edge-minutes`);
}

export async function check(pack, slices = pack) {
  const t0 = Date.now(), w = baked(pack), times = []; for (let t = 0; t < w.end; t += t < 8700 ? 10 : 3) times.push([t, t < 8700 ? 10 : 3]);
  const n = Math.max(2, Math.min(10, availableParallelism() - 4)), parts = Array.from({length: n}, (_, k) => times.filter((_, i) => i % n === k));
  const got = await Promise.all(parts.map(times => new Promise((yes, no) => { const q = new Worker(new URL(import.meta.url), {workerData: {pack, slices, times}}); q.once('message', yes); q.once('error', no); })));
  const seen = new Map(), names = [...Object.keys(REAL), ...Object.keys(FAULT)]; for (const g of got) for (const [id, o] of g.seen) { const p = seen.get(id); if (!p) seen.set(id, {...o}); else { p.t += o.t; p.from = Math.min(p.from, o.from); if (o.drop > p.drop) { p.drop = o.drop; p.at = o.at; } } }
  const kinds = Object.fromEntries(names.map((k, i) => [k, {edges: [...seen.values()].filter(o => o.k === i).length, seconds: got.reduce((a, g) => a + g.all[i], 0)}]));
  // Faults that lie together, by room.
  const {roomAt, DECKS, deckZ} = await import('../ship/plan.mjs'), deckOf = (x, z) => DECKS.filter(d => deckZ(d, x) < z + .6).at(-1) ?? 'tankTop', where = new Map(); let faults = 0;
  for (const [id, o] of seen) { if (!(names[o.k] in FAULT)) continue; faults++; const c = id >> 2, x = w.x(c), y = w.y(c), z = w.lo(c), d = deckOf(x, z), r = roomAt(d, x, y)?.id ?? `${d}, x ${Math.round(x / 5) * 5}`, k = names[o.k] + r, p = where.get(k);
    if (!p) where.set(k, {kind: names[o.k], room: r, x: [x, x], y: [y, y], z, edges: 1, t: o.t, from: o.from, drop: o.drop, at: o.at, worst: [c, id & 3]}); else { p.edges++; p.t += o.t; p.from = Math.min(p.from, o.from); if (o.drop > p.drop) { p.drop = o.drop; p.at = o.at; p.worst = [c, id & 3]; } p.x = [Math.min(p.x[0], x), Math.max(p.x[1], x)]; p.y = [Math.min(p.y[0], y), Math.max(p.y[1], y)]; } }
  const places = [...where.values()].sort((a, b) => b.t - a.t); return {tally: {kinds, faults, places, lost: got.reduce((a, g) => a + g.lost, 0), took: (Date.now() - t0) / 1000}, seen, names, w};
}
void existsSync;
