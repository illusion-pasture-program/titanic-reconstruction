// Which pipes, ducts and cables lie in each other: the lists alone, drawn or not.
//
//   node fresh/crew/tools/runs-clash.mjs              how many pairs, and the fifty deepest
//   node fresh/crew/tools/runs-clash.mjs --list [re]  every pair, or those with `re`
//   node fresh/crew/tools/runs-clash.mjs --sorts      how many, by the two services
//   node fresh/crew/tools/runs-clash.mjs --joints [re]  the joints it knows, with their fittings
//
// Every run is a body along its line as systems.mjs works it out, lagging and all: a round one
// is a rod, a duct, a tray or a trunk a box of its own breadth and height. Its flanges stand
// out from it and count as well. DEEP is touching.
//
// Two runs may lie in each other only at a JOINT, and only as far as the fitting there reaches:
//
//   flange    the end of one on the end of the other
//   tee       the end of one on the side of the other
//   breeches  three or more ends in one place
//   valve     what ends at a valve that sits on a run: its branch, or its rod
//   box       cables that end in one box: let off inside its case only (`caseOf`), or where two
//             end in one gland
//
// A joint has to be declared: one of the two names the other in `from`, `to` or `needs`, and
// its end really lies there; or both end in one place on a third that both name; or, where
// the lists say more than a link can, the run has `fitting: [{with, at, what}]`. A link alone
// lets nothing off: a branch that goes on inside its main, or comes back to it, is told.
// A cable in its tray is in it, and lies beside the others there: `inside`.
import {pathToFileURL} from 'node:url';
import {entries} from '../../ship/networks.mjs';
import {work, SOURCES} from '../../ship/systems.mjs';
import {gap, overlap, boxOf} from './steel-cross.mjs';
import {add, sub, mul, dot, cross, unit, len} from '../../ship/core.mjs';
import {hasRust, rustRunsClash} from '../fast.mjs';

export const DEEP = .005; // as for steel: closer than this is only touching
const NEAR = .0105, L = v => [].concat(v ?? []), one = v => Math.max(0, Math.min(1, v)), BIT = .5, FINE = .05;
export const counts = e => e.path && !['steel', 'rig', 'coal', 'door'].includes(e.sys);

// Least distance of two straight pieces, and where on each.
export function apart(p, q) {
  const d1 = sub(p.b, p.a), d2 = sub(q.b, q.a), r = sub(p.a, q.a), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b;
  let s = den > 1e-12 ? one((b * f - c * e) / den) : 0, t = e > 1e-12 ? (b * s + f) / e : 0;
  if (t < 0) { t = 0; s = one(-c / (a || 1)); } else if (t > 1) { t = 1; s = one((b - c) / (a || 1)); }
  const x = add(p.a, mul(d1, s)), y = add(q.a, mul(d2, t)); return {off: len(sub(x, y)), x, y, s, t};
}

// --- bodies -------------------------------------------------------------------------------
// The straight pieces of a run, none longer than BIT: {i, a, b, r} or a box as in steel-cross.
// `ends`: this piece is the first or last, and its cut face is flat.
export function bitsOf(w, i = 0, most = BIT) {
  const out = [], n = w.line.length;
  for (let k = 1; k < n; k++) {
    const a = w.line[k - 1], b = w.line[k], l = len(sub(b, a)); if (l < 1e-6) continue; const m = Math.max(1, Math.ceil(l / most)), W = unit(sub(b, a));
    for (let j = 0; j < m; j++) out.push(piece(w, i, k, add(a, mul(W, l * j / m)), add(a, mul(W, l * (j + 1) / m)), W, [k === 1 && !j, k === n - 1 && j === m - 1]));
  }
  return out;
}
function piece(w, i, k, a, b, W, ends) {
  if (w.sec.d) { const r = w.sec.d / 2; return {i, k, a, b, r, W, ends, lo: a.map((v, q) => Math.min(v, b[q]) - r), hi: a.map((v, q) => Math.max(v, b[q]) + r)}; }
  const s = w.sides[k - 1] ?? w.sides[k], X = unit(sub(s, mul(W, dot(s, W)))), Y = cross(W, X), B = boxOf(mul(add(a, b), .5), [X, Y, W], [w.sec.w / 2, w.sec.h / 2, len(sub(b, a)) / 2]);
  return {i, k, a, b, W, ends, ...B};
}
// How deep two pieces lie in each other, and where. Round ends are cut flat.
export function depth(p, q) {
  for (let k = 0; k < 3; k++) if (p.lo[k] > q.hi[k] || q.lo[k] > p.hi[k]) return null;
  if (!p.X && !q.X) {
    const g = apart(p, q), deep = p.r + q.r - g.off; if (deep < DEEP) return null;
    for (const [m, n, s, x, y] of [[p, q, g.s, g.x, g.y], [q, p, g.t, g.y, g.x]]) if (m.ends[0] && s < 1e-6 || m.ends[1] && s > 1 - 1e-6) { const out = mul(m.W, s < .5 ? -1 : 1), beyond = dot(sub(y, x), out), reach = n.r * Math.sqrt(Math.max(0, 1 - dot(n.W, out) ** 2)); if (beyond > 0 && reach - beyond < DEEP) return null; }
    return {deep, at: mul(add(g.x, g.y), .5)};
  }
  if (p.X && q.X) { const deep = overlap(p, q); return deep < DEEP ? null : {deep, at: mul(add(p.o, q.o), .5)}; }
  const [box, rod] = p.X ? [p, q] : [q, p], g = gap(rod.a, rod.b, box, rod.r); return rod.r - g.off < DEEP ? null : {deep: rod.r - g.off, at: g.p};
}

// --- joints -------------------------------------------------------------------------------
const onto = (line, p) => { let best = {off: Infinity}; for (let k = 1; k < line.length; k++) { const a = line[k - 1], d = sub(line[k], a), t = one(dot(sub(p, a), d) / (dot(d, d) || 1)), q = add(a, mul(d, t)), off = len(sub(p, q)); if (off < best.off) best = {off, p: q}; } return best; };
export const half = w => w.sec.d ? w.sec.d / 2 : Math.hypot(w.sec.w, w.sec.h) / 2;
// How far from its middle a fitting reaches: the neck of a tee clears the main and has its
// flange; a branch that leaves aslant, or a breeches piece, is longer. Measured along the
// straightest that a joint of the lists leaves: 2.2 times both halves.
export const REACH = (a, b) => Math.max(.06, 2.2 * (a + b));
// The case of a box of the electric plant, about its place, which is on its top: the box and
// the head over it, in which the cables spread to their ways. [least, greatest] corner.
export const caseOf = t => { if (t.path || t.sys !== 'el' || !t.at || !['box', 'pull box'].includes(t.what)) return null; const h = t.what === 'pull box' ? [.3, .3, .2] /* a hand beyond the trunkway, .46 wide, on each side */ : Array.isArray(t.size) ? [Math.max(.1, t.size[0] / 2), Math.max(.1, t.size[1] / 2), .2] : [.2, .2, .2]; return [t.at.map((v, k) => v - h[k]), t.at.map((v, k) => v + h[k])]; };
// The head over a deck box is as broad as the widest tray that comes to it: `trays` are
// [run, work(run)] of those that end there.
export const headOf = (t, trays) => { const c = caseOf(t); if (!c) return null; for (const [e, w] of trays) if (e.what === 'tray' && w.sides) for (const [p, s] of [[w.line[0], w.sides[0]], [w.line.at(-1), w.sides.at(-1)]]) if (len(sub(p, t.at)) < .05) for (let k = 0; k < 3; k++) { const h = Math.abs(s[k]) * w.sec.w / 2 + .01; c[0][k] = Math.min(c[0][k], t.at[k] - h); c[1][k] = Math.max(c[1][k], t.at[k] + h); } return c; };
const within = (c, p) => c[0].every((v, k) => p[k] > v - .001 && p[k] < c[1][k] + .001);
// Every joint, as {a, b, at, what}: found from the links, ends and fittings of the lists.
export function joints(all, W) {
  const byId = new Map(all.map(e => [e.id, e])), out = new Map(), put = (a, b, at, what) => { const k = a < b ? a + ' | ' + b : b + ' | ' + a; const l = out.get(k) ?? out.set(k, []).get(k); if (!l.some(j => len(sub(j.at, at)) < NEAR)) l.push({at, what}); };
  const ends = new Map(), ask = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v), tips = e => e.path ? [W.get(e.id).line[0], W.get(e.id).line.at(-1)] : [];
  for (const e of all) for (const id of [...L(e.from), ...L(e.to), ...L(e.needs)]) {
    const o = byId.get(id); if (!o || SOURCES.includes(id)) continue;
    // Thing or run, it is the place `id` for all that name it and end there.
    if (e.path) for (const p of tips(e)) if (o.path ? onto(W.get(id).line, p).off < NEAR : (o.joints && Object.keys(o.joints).length ? Object.values(o.joints) : [o.at]).some(q => len(sub(p, q)) < NEAR)) ask(ends, id, {e, p, thing: !o.path});
    // A thing may name the run that comes to it.
    if (!e.path && o.path) for (const p of tips(o)) if ((e.joints && Object.keys(e.joints).length ? Object.values(e.joints) : [e.at]).some(q => len(sub(p, q)) < NEAR)) ask(ends, e.id, {e: o, p, thing: true});
    if (!e.path || !o.path) continue;
    const a = W.get(e.id).line, b = W.get(id).line;
    for (const [m, n] of [[a, b], [b, a]]) for (const p of [m[0], m.at(-1)]) if (onto(n, p).off < NEAR) put(e.id, id, p, [n[0], n.at(-1)].some(q => len(sub(p, q)) < NEAR) ? 'flange' : 'tee');
  }
  // What ends at a valve that sits on a run is joined to that run there: the branch from the
  // valve, or the rod that turns its spindle.
  for (const e of all) if (e.path) for (const id of [...L(e.from), ...L(e.to), ...L(e.needs)]) { const t = byId.get(id); if (!t || t.path || t.what !== 'valve' || !t.at) continue; for (const p of tips(e)) if (len(sub(p, t.at)) < NEAR) for (const o of [...L(t.from), ...L(t.to), ...L(t.needs)].map(k => byId.get(k))) if (o?.path && o !== e && onto(W.get(o.id).line, p).off < NEAR) put(e.id, o.id, p, 'valve'); }
  // Two that are each joined to a third, end to end, in one place: a breeches piece.
  { const by = new Map(); for (const [k, l] of out) for (const j of l) if (j.what === 'flange') for (const [a, b] of [k.split(' | '), k.split(' | ').reverse()]) ask(by, a, {b, at: j.at}); for (const l of by.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (l[i].b !== l[j].b && len(sub(l[i].at, l[j].at)) < NEAR) put(l[i].b, l[j].b, l[i].at, 'breeches'); }
  // Both end in one place on a third.
  for (const list of ends.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const p = list[i], q = list[j]; if (p.e !== q.e && len(sub(p.p, q.p)) < NEAR) put(p.e.id, q.e.id, p.p, p.thing && p.e.sys === 'el' ? 'box' : 'breeches'); }
  // All that ends in one case, cables and their trays: inside it they are its bars and cores.
  const heads = new Map(), comes = (t, e) => { const h = heads.get(t.id) ?? heads.set(t.id, new Set()).get(t.id); h.add(e.id); };
  for (const e of all) for (const id of [...L(e.from), ...L(e.to), ...L(e.needs)]) { const o = byId.get(id); if (!o) continue; if (caseOf(o) && e.path) comes(o, e); if (caseOf(e) && o.path) comes(e, o); }
  for (const [id, set] of heads) { const t = byId.get(id), l = [...set], c = headOf(t, l.map(k => [byId.get(k), W.get(k)])); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const k = l[i] < l[j] ? l[i] + ' | ' + l[j] : l[j] + ' | ' + l[i]; (out.get(k) ?? out.set(k, []).get(k)).push({at: t.at, what: 'box', case: c}); } }
  for (const e of all) for (const f of L(e.fitting)) if (byId.has(f.with)) put(e.id, f.with, f.at, f.what);
  return out;
}

// A flange as a body of its own.
export const flangeBits = (w, i = 0) => w.flanges.map(f => { const h = mul(f.dir, f.thick), a = sub(f.p, h), b = add(f.p, h), r = f.d / 2, out = f.dir.map(v => r * Math.sqrt(Math.max(0, 1 - v * v))); return {i, a, b, r, W: f.dir, ends: [true, true], flange: true, lo: a.map((v, k) => Math.min(v, b[k]) - out[k]), hi: a.map((v, k) => Math.max(v, b[k]) + out[k])}; });
const mid = s => mul(add(s.a, s.b), .5);
const fine = s => { if (s.flange) return [s]; const l = len(sub(s.b, s.a)), k = Math.max(1, Math.ceil(l / FINE)); return Array.from({length: k}, (_, t) => { const a = add(s.a, mul(s.W, l * t / k)), b = add(s.a, mul(s.W, l * (t + 1) / k)), e = [s.ends[0] && !t, s.ends[1] && t === k - 1]; if (!s.X) return {...s, a, b, ends: e, lo: a.map((v, z) => Math.min(v, b[z]) - s.r), hi: a.map((v, z) => Math.max(v, b[z]) + s.r)}; return {...s, a, b, ends: e, ...boxOf(mul(add(a, b), .5), s.X, [s.half[0], s.half[1], l / k / 2])}; }); };
// The places where two pieces lie in each other beyond their joints `near`; `reach` is REACH of the two runs.
export function beyond(p, q, near, reach) {
  const d = depth(p, q); if (!d) return []; if (!near?.length) return [d];
  const R = reach + (p.flange || q.flange ? .1 : 0); if (near.some(j => j.case ? [p.a, p.b, q.a, q.b].every(v => within(j.case, v)) : Math.max(...[p.a, p.b, q.a, q.b].map(v => len(sub(v, j.at)))) < R)) return [];
  // Beside a joint: only what lies out of reach of its fitting.
  const out = s => near.every(j => j.case ? !within(j.case, mid(s)) : len(sub(mid(s), j.at)) > R), Q = fine(q), found = [];
  for (const s of fine(p)) for (const t of Q) if (out(s) || out(t)) { const e = depth(s, t); if (e) found.push(e); }
  return found;
}
// Whether two runs are let off altogether: a cable and the tray it lies in.
export const together = (A, B, flange) => A.inside === B.id || B.inside === A.id || flange && !!A.inside && A.inside === B.inside;

// [{a, b, deep, at, flange}], the deepest first.
export function clashes(runs = entries(), {only = null /* ids: pairs with one of these */} = {}) {
  const all = runs.filter(counts), W = new Map(runs.filter(e => e.path).map(e => [e.id, work(e)])), J = joints(runs, W);
  if (hasRust()) return rustRunsClash(all, W, J, bitsOf, flangeBits, half, only);
  const cells = new Map(), bits = [], best = new Map(), sq = v => Math.floor(v);
  const into = b => { const n = bits.push(b) - 1; for (let x = sq(b.lo[0]); x <= sq(b.hi[0]); x++) for (let y = sq(b.lo[1]); y <= sq(b.hi[1]); y++) for (let z = sq(b.lo[2]); z <= sq(b.hi[2]); z++) { const c = (x + 100) * 1e6 + (y + 100) * 1e3 + z + 100; (cells.get(c) ?? cells.set(c, []).get(c)).push(n); } };
  all.forEach((e, i) => { const w = W.get(e.id); bitsOf(w, i).forEach(into); flangeBits(w, i).forEach(into); });
  const take = (A, B, d, flange) => { const k = A.id < B.id ? A.id + ' | ' + B.id : B.id + ' | ' + A.id, was = best.get(k); if (!was || was.flange && !flange || was.flange === flange && d.deep > was.deep) best.set(k, {a: A.id < B.id ? A.id : B.id, b: A.id < B.id ? B.id : A.id, deep: d.deep, at: d.at, flange}); };
  for (const list of cells.values()) for (let m = 0; m < list.length; m++) for (let n = m + 1; n < list.length; n++) {
    const p = bits[list[m]], q = bits[list[n]]; if (p.i === q.i) continue; const A = all[p.i], B = all[q.i]; if (only && !only.has(A.id) && !only.has(B.id)) continue;
    const flange = !!(p.flange || q.flange); if (together(A, B, flange)) continue;
    for (const d of beyond(p, q, J.get(A.id < B.id ? A.id + ' | ' + B.id : B.id + ' | ' + A.id), REACH(half(W.get(A.id)), half(W.get(B.id))))) take(A, B, d, flange);
  }
  return [...best.values()].sort((p, q) => q.deep - p.deep);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const has = k => process.argv.includes(k), re = k => { const i = process.argv.indexOf(k), v = process.argv[i + 1]; return i < 0 ? null : new RegExp(v && !v.startsWith('--') ? v : '.'); };
  if (has('--joints')) { const all = entries(), J = joints(all, new Map(all.filter(e => e.path).map(e => [e.id, work(e)]))), n = {}; for (const [k, l] of J) for (const j of l) { n[j.what] = (n[j.what] ?? 0) + 1; if (process.argv[process.argv.indexOf('--joints') + 1] && re('--joints').test(k)) console.log(`${j.what.padEnd(8)} ${j.at.map(v => v.toFixed(2)).join(' ')}  ${k}`); } console.log(n); process.exit(0); }
  const all = clashes(), r = re('--list'), sort = id => id.split('/').slice(0, 2).join('/');
  if (has('--sorts')) { const n = new Map(); for (const c of all) { const k = [sort(c.a), sort(c.b)].sort().join(' x ') + (c.flange ? '  (flange)' : ''); n.set(k, (n.get(k) ?? 0) + 1); } for (const [k, v] of [...n].sort((a, b) => b[1] - a[1])) console.log(String(v).padStart(4), k); }
  else for (const c of r ? all.filter(c => r.test(c.a) || r.test(c.b)) : all.slice(0, 50)) console.log(`${(c.deep * 1000).toFixed(0).padStart(4)} mm  ${c.at.map(v => v.toFixed(2)).join(' ')}  ${c.a}  ${c.b}${c.flange ? '  (flange)' : ''}`);
  const f = all.filter(c => c.flange).length; console.log(`${all.length} pairs of runs lie in each other${f ? `, ${f} of them only by a flange` : ''}`); process.exit(all.length ? 1 : 0);
}
