// Pipes and cables that lie along a wall in its very face, half in and half out of it: a dark line on
// the panelling that looks like something clipping through (note 184, the cable of the message tubes).
// Square through a wall is no fault, and neither is a pipe that stands clear or is let in whole.
//   node fresh/crew/tools/runs-in-face.mjs <pack> [least length, .15]      the walls of a built pack, read only,
//                                                                          against the live lists or FRESH_RUNS
import {readFileSync} from 'node:fs';
import {entries} from '../../ship/networks.mjs';
import {work} from '../../ship/systems.mjs';
import {partOf} from '../../app/bits.ts';
import {Solid} from '../../app/solid.ts';
import {deckOf} from '../../ship/cable-casing.mjs';
import {deckZ} from '../../ship/plan.mjs';

const CELL = .5, STEP = .04, OUT = .004, PAR = .06; // metres; OUT: what must show; PAR: how far from parallel
const sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = v => Math.hypot(...v);
const key = p => p.map(v => Math.floor(v / CELL)).join();

// `faces`: triangles [a, b, c, name] of upright walls. `runs`: [{id, line, r}].
// Gives {id, long, at, wall, out}: how long it lies in the face, where, and how far it stands out.
export function inFace(faces, runs, least = .15) {
  const grid = new Map(), pts = runs.map(({id, line, r}) => ({id, r, at: line.flatMap((q, i) => { if (!i) return []; const p = line[i - 1], l = len(sub(q, p)), n = Math.max(1, Math.ceil(l / STEP)), d = sub(q, p).map(v => v / (l || 1)); return Array.from({length: n}, (_, k) => ({p: p.map((v, j) => v + (q[j] - v) * (k + .5) / n), d, l: l / n})); })}));
  const near = new Set(); for (const run of pts) for (const {p} of run.at) for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) near.add(key([p[0] + x * CELL, p[1] + y * CELL, p[2] + z * CELL]));
  for (const f of faces) {
    const lo = [0, 1, 2].map(k => Math.floor((Math.min(f[0][k], f[1][k], f[2][k]) - .1) / CELL)), hi = [0, 1, 2].map(k => Math.floor((Math.max(f[0][k], f[1][k], f[2][k]) + .1) / CELL));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = `${x},${y},${z}`; if (near.has(k)) (grid.get(k) ?? grid.set(k, []).get(k)).push(f); }
  }
  const found = [];
  for (const run of pts) {
    const by = new Map();
    for (const {p, d, l} of run.at) for (const [a, b, c, name] of grid.get(key(p)) ?? []) {
      const n = cross(sub(b, a), sub(c, a)), m = len(n); if (m < 1e-4) continue; const N = n.map(v => v / m); if (Math.abs(dot(N, d)) > PAR) continue;
      const h = dot(sub(p, a), N); if (h + run.r < OUT || h > run.r - OUT || h < -run.r) continue; // stands clear, or is let in whole
      const q = p.map((v, k) => v - N[k] * h), s = [[a, b], [b, c], [c, a]].map(([u, v]) => dot(cross(sub(v, u), sub(q, u)), N)); if (s.some(v => v < -1e-6)) continue;
      const e = by.get(name) ?? by.set(name, {long: 0, at: p, out: 0, r: run.r, marks: []}).get(name); e.long += l; e.out = Math.max(e.out, h + run.r); e.marks.push({p, q, N, l}); break;
    }
    for (const [wall, e] of by) if (e.long >= least) found.push({id: run.id, wall, ...e});
  }
  return found.sort((a, b) => b.long - a.long);
}

export const liveRuns = () => entries().filter(e => e.path && !e.inside).map(e => ({id: e.id, what: e.what, line: work(e).line, r: Math.min(...[].concat(e.size)) / 2}));

// The upright faces of the walls of a pack: linings, partitions, panelling.
export const WALLS = /^cabins\/|partition|panel|lining|^stairs\/.*wall|walls?$|front-wall/;
export function wallsOf(name, which = WALLS) {
  const dir = new URL(`../../../public/${name}/`, import.meta.url), pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), b = readFileSync(new URL('geometry.bin', dir)), V = pack.vertices, F = new Float32Array(b.buffer, b.byteOffset, V * 8), U = new Uint32Array(b.buffer, b.byteOffset, V * 8), I = new Uint32Array(b.buffer, b.byteOffset + V * 32, pack.indices), want = pack.parts.map(p => which.test(p.id)), out = [];
  for (let t = 0; t < I.length; t += 3) {
    const part = partOf(U[I[t] * 8 + 7]); if (!want[part]) continue;
    const P = [0, 1, 2].map(k => { const o = I[t + k] * 8; return [F[o], F[o + 1], F[o + 2]]; }), n = cross(sub(P[1], P[0]), sub(P[2], P[0])), m = len(n); if (m < .004 || Math.abs(n[2]) > .1 * m) continue;
    out.push([...P, pack.parts[part].id]);
  }
  return out;
}

// Of those, what a person .7 before the wall sees of it: neither over the ceiling nor within a casing.
export function seen(name, found, least = .15) {
  const dir = new URL(`../../../public/${name}/`, import.meta.url), raw = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, solid = new Solid(JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), raw('geometry.bin'), raw('kinds.bin'), raw('spots.bin'));
  return found.flatMap(e => {
    let long = 0, at = null;
    for (const {p, q, N, l} of e.marks) {
      const d = deckOf(p); if (!d) continue; const eye = [q[0] + N[0] * .7, q[1] + N[1] * .7, deckZ(d, p[0]) + 1.55], v = sub(p, eye), m = len(v), way = v.map(x => x / m), hit = solid.cast(eye, way, m + .1); if (!hit) continue;
      const h = eye.map((x, k) => x + way[k] * hit.t); if (dot(sub(h, q), N) > .002 && len(sub(h, p)) < e.r + .03) { long += l; at ??= p; }
    }
    return long >= least ? [{...e, long, at}] : [];
  }).sort((a, b) => b.long - a.long);
}

if (process.argv[1]?.endsWith('runs-in-face.mjs')) {
  const [name, least] = process.argv.slice(2); if (!name) { console.log('node fresh/crew/tools/runs-in-face.mjs <pack> [least length]'); process.exit(1); }
  const W = wallsOf(name), R = liveRuns(), all = inFace(W, R, least ? +least : undefined), f = seen(name, all, least ? +least : undefined); console.log(`${W.length} faces, ${R.length} runs, ${all.length} lie in a face, ${f.length} of them in sight`);
  for (const e of f) console.log(`${e.long.toFixed(2)} m, ${(e.out * 1000).toFixed(0)} mm out  ${e.id}  in ${e.wall}  at ${e.at.map(v => v.toFixed(2)).join(' ')}`);
}
