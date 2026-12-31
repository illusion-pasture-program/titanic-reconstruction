// Does a pipe go through steel? Every run of every service, with its lagging and bends,
// against every member of the ship's steel (ship/structure/list.mjs), as rolled: a pipe may
// lie between the flanges of a channel and over a girder, not through its web.
//
//   node fresh/crew/tools/networks.mjs --steel               counts, by member and service
//   node fresh/crew/tools/networks.mjs --steel --list [re]   every crossing, or those with `re`
//
// Called by networks.mjs. The ship is cut by length into as many parts as there are hands.
//
// Let off is only a member with a hole made for that run: in crew/runs/hull.json the piece
// has `through: [{run, at, d, evidence}]`, the hole no narrower than the run. The hole has to
// be drawn too, which the test asks of whoever writes one.
//
// Not looked at, and why: plates of decks and bulkheads, which have a list of holes of their
// own (`through` of the run, resolve() in ship/systems.mjs); the floors and girders of the
// double bottom, where plumbing-pumps-runs.mjs leads the suctions through the oval holes;
// ropes and chains (`rig`).
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {add, sub, mul, dot, cross, unit, len} from '../../ship/core.mjs';
import {work} from '../../ship/systems.mjs';
import {entries} from '../../ship/networks.mjs';
import {HULL_AT, LIFT_RAILS} from '../../ship/steel.mjs';
import {items, solid} from '../../ship/structure/list.mjs';
import {SHOOTS} from '../../ship/plan.mjs';
import {room} from '../../ship/coaling.mjs';
import {hasRust, rustSteelCross} from '../fast.mjs';

export const DEEP = .005; // closer than this to the face of the steel is only touching it
export const CARRY = ['girder', 'beam', 'strong beam', 'side stringer', 'pillar', 'carling', 'trunk carling', 'trunk coaming', 'arched web', 'stanchion'];
export const FRAME = ['frame', 'web frame', 'bulkhead stiffener'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// --- bodies ------------------------------------------------------------------------------
export const boxOf = (o, X, half) => { const e = [0, 1, 2].map(k => X.reduce((s, a, i) => s + Math.abs(a[k]) * half[i], 0)); return {o, X, half, lo: o.map((v, k) => v - e[k]), hi: o.map((v, k) => v + e[k])}; };
// A member as boxes, round bars or, where it is a plate cut to a shape, triangles.
export function bodies(m) {
  if (m.ring) { const {pos, idx} = solid(m); return idx.map(t => { const T = t.map(i => pos[i]); return {tri: T, lo: [0, 1, 2].map(k => Math.min(...T.map(p => p[k]))), hi: [0, 1, 2].map(k => Math.max(...T.map(p => p[k])))}; }); }
  const out = []; for (let i = 1; i < m.path.length; i++) {
    const a = m.path[i - 1], b = m.path[i], d = sub(b, a), l = len(d); if (l < 1e-6) continue; const W = unit(d);
    if (m.section.d) { const r = m.section.d / 2; out.push({a, b, r, lo: a.map((v, k) => Math.min(v, b[k]) - r), hi: a.map((v, k) => Math.max(v, b[k]) + r)}); continue; }
    const s = m.side, U = unit(sub(s, mul(W, dot(s, W)))); let V = cross(W, U);
    // The second axis is up for what runs level, inboard for what stands.
    if (Math.abs(W[2]) < .7 ? V[2] < 0 : V[1] * (a[1] + b[1]) > 0) V = mul(V, -1);
    const mid = mul(add(a, b), .5); for (const [u0, v0, u1, v1] of m.section) out.push(boxOf(add(mid, add(mul(U, (u0 + u1) / 2), mul(V, (v0 + v1) / 2))), [U, V, W], [Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, l / 2]));
  }
  return out;
}
const toBox = (p, B) => { const d = sub(p, B.o); let s = 0; for (let i = 0; i < 3; i++) { const v = Math.abs(dot(d, B.X[i])) - B.half[i]; if (v > 0) s += v * v; } return Math.sqrt(s); };
const toBar = (p, a, b) => { const d = sub(b, a); return len(sub(p, add(a, mul(d, clamp(dot(sub(p, a), d) / (dot(d, d) || 1), 0, 1))))); };
const toTri = (p, [a, b, c]) => { const u = sub(b, a), v = sub(c, a), n = cross(u, v), l = dot(n, n); if (l > 1e-18) { const w = sub(p, a), s = dot(cross(w, v), n) / l, t = dot(cross(u, w), n) / l; if (s >= 0 && t >= 0 && s + t <= 1) return Math.abs(dot(w, n)) / Math.sqrt(l); } return Math.min(toBar(p, a, b), toBar(p, b, c), toBar(p, c, a)); };
// The nearest a straight piece comes to a body. The distance from a convex body to a point
// that goes along a line falls and rises once.
export function gap(a, b, S, far = Infinity) {
  const d = sub(b, a), l = len(d), f = t => { const p = add(a, mul(d, t)); return S.tri ? toTri(p, S.tri) : S.X ? toBox(p, S) : toBar(p, S.a, S.b) - S.r; }; let u = 0, v = 1;
  // From the middle no point of the piece is farther than half of it; and to .1 mm is near enough.
  if (f(.5) - l / 2 > far) return {off: Infinity, p: a};
  while ((v - u) * l > 1e-4) { const s = u + (v - u) * .382, t = u + (v - u) * .618; if (f(s) < f(t)) v = t; else u = s; } const t = (u + v) / 2, best = [0, t, 1].reduce((m, q) => f(q) < f(m) ? q : m);
  return {off: f(best), p: add(a, mul(d, best))};
}
// How deep two boxes lie in each other; 0 or less where a plane goes between them.
export function overlap(A, B) {
  let least = Infinity; const d = sub(B.o, A.o), reach = (S, n) => S.X.reduce((s, x, i) => s + Math.abs(dot(x, n)) * S.half[i], 0), axes = [...A.X, ...B.X]; for (const x of A.X) for (const y of B.X) { const n = cross(x, y); if (len(n) > .01) axes.push(unit(n)); }
  for (const n of axes) { const o = reach(A, n) + reach(B, n) - Math.abs(dot(d, n)); if (o <= 0) return o; least = Math.min(least, o); } return least;
}

// How deep the run goes into the member, and where. Without a side to it a square duct is
// given the side that work() gives it.
export function into(w, S, box) {
  let best = {deep: 0};
  for (let i = 1; i < w.line.length; i++) {
    const a = w.line[i - 1], b = w.line[i], r = w.sec.d ? w.sec.d / 2 : Math.hypot(w.sec.w, w.sec.h) / 2; if ([0, 1, 2].some(k => Math.min(a[k], b[k]) - r > box.hi[k] || Math.max(a[k], b[k]) + r < box.lo[k])) continue;
    for (const s of S) {
      if ([0, 1, 2].some(k => Math.min(a[k], b[k]) - r > s.hi[k] || Math.max(a[k], b[k]) + r < s.lo[k])) continue;
      if (w.sec.d) { const {off, p} = gap(a, b, s, r - best.deep), deep = r - off; if (deep > best.deep) best = {deep, at: p}; continue; }
      const Z = unit(sub(b, a)), side = w.sides[i - 1] ?? w.sides[i], X = unit(sub(side, mul(Z, dot(side, Z)))), Y = cross(Z, X), duct = boxOf(mul(add(a, b), .5), [X, Y, Z], [w.sec.w / 2, w.sec.h / 2, len(sub(b, a)) / 2]);
      const body = s.X ? s : s.tri ? null : boxOf(mul(add(s.a, s.b), .5), (n => { const u = unit(cross(Math.abs(n[0]) > .9 ? [0, 1, 0] : [1, 0, 0], n)); return [u, cross(n, u), n]; })(unit(sub(s.b, s.a))), [s.r, s.r, len(sub(s.b, s.a)) / 2]);
      const deep = body ? overlap(duct, body) : Math.min(...['x'].map(() => s.tri.some(p => toBox(p, duct) < 1e-6) ? 1 : [0, 1, 2].some(k => { const q = s.tri[k], n = s.tri[(k + 1) % 3]; return gap(q, n, duct).off < 1e-6; }) ? 1 : 0)); if (deep > best.deep) best = {deep, at: body ? gap(a, b, body).p : s.tri[0]};
    }
  }
  return best;
}

const holes = () => { const H = new Map(); for (const r of JSON.parse(readFileSync(HULL_AT, 'utf8')).runs) if (r.through) H.set(r.id.replace(/^steel\//, ''), r.through); return H; };
// The coal shoots on F stand in the way like any steel: a plated box, full of coal at sea.
export const shoots = () => SHOOTS.map(q => { const r = room(q, (q.top + q.z0) / 2), y = (r.y1 - r.y0) / 2 - .01, z = (r.z1 - r.z0) / 2 - .02; return {id: `coal-shoot/${q.side > 0 ? 'port' : 'starboard'}-${q.x.toFixed(1)}`, what: 'coal shoot', path: [[r.x0 + .01, (r.y0 + r.y1) / 2, (r.z0 + r.z1) / 2], [r.x1 - .01, (r.y0 + r.y1) / 2, (r.z0 + r.z1) / 2]], side: [0, 1, 0], section: [[-y, -z, y, z]]}; });
export const looked = () => [...items().filter(m => CARRY.includes(m.what) || FRAME.includes(m.what)), ...shoots(), ...LIFT_RAILS];
// The crossings between runs and members. `only`: [part, of], for one hand of several.
export function crossings(runs = entries(), steel = looked(), {only = null, made = holes()} = {}) {
  if (!only && hasRust()) return rustSteelCross(runs, steel, bodies, work, made);
  const hits = field(steel, made), out = []; let n = 0;
  for (const e of runs) if (e.path && !['steel', 'rig', 'coal' /* a shoot is plating riveted to the frames */].includes(e.sys) && !(only && n++ % only[1] !== only[0])) out.push(...hits(e));
  return out;
}
// field(steel)(run): what one run goes through. For whoever asks many times.
export function field(steel = looked(), made = holes()) {
  const S = steel.map(m => { const parts = bodies(m); return {m, parts, lo: [0, 1, 2].map(k => Math.min(...parts.map(p => p.lo[k]))), hi: [0, 1, 2].map(k => Math.max(...parts.map(p => p.hi[k])))}; });
  const cells = new Map(), at = v => Math.floor(v / 2); S.forEach((s, i) => { for (let x = at(s.lo[0]); x <= at(s.hi[0]); x++) for (let y = at(s.lo[1]); y <= at(s.hi[1]); y++) { const k = x * 1000 + y; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); } });
  return (e, w = work(e)) => {
    const out = [], r = (w.sec.d ?? Math.hypot(w.sec.w, w.sec.h)) / 2, near = new Set();
    for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i]; for (let x = at(Math.min(a[0], b[0]) - r); x <= at(Math.max(a[0], b[0]) + r); x++) for (let y = at(Math.min(a[1], b[1]) - r); y <= at(Math.max(a[1], b[1]) + r); y++) for (const k of cells.get(x * 1000 + y) ?? []) near.add(k); }
    for (const k of near) {
      const s = S[k], {deep, at: p} = into(w, s.parts, s); if (deep <= DEEP) continue;
      const hole = made.get(s.m.id)?.find(h => h.run === e.id && h.evidence && len(sub(h.at, p)) < .3 && h.d >= 2 * r - .001); if (hole) continue;
      out.push({run: e.id, sys: e.sys, by: e.by, steel: s.m.id, what: s.m.what, deep, at: p, r});
    }
    return out;
  };
}
// The same by several hands at once.
export async function all(hands = Math.min(8, Math.max(1, availableParallelism() - 4))) {
  if (hasRust()) return crossings();
  const file = fileURLToPath(import.meta.url), parts = await Promise.all(Array.from({length: hands}, (_, i) => new Promise((ok, no) => { const w = new Worker(file, {workerData: {steelPart: [i, hands]}}); w.once('message', ok); w.once('error', no); })));
  return parts.flat();
}
export function table(list) {
  const T = {}; for (const f of list) { const t = T[f.what] ??= {}; t[f.sys] = (t[f.sys] ?? 0) + 1; t.all = (t.all ?? 0) + 1; } return T;
}
if (!isMainThread && workerData?.steelPart) parentPort.postMessage(crossings(undefined, undefined, {only: workerData.steelPart}));
