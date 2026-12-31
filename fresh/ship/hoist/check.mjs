// What must hold for the lifts by Waygood, asked of the drawn metal and of the trains (tests/fresh-hoist.test.js).
//
//   node fresh/ship/hoist/check.mjs [lift ...]     all nine, or those named
//
// ropes()     length over the travel; every strand leaves its wheel along the tangent; the drawn rope lies in the groove
// trip()      ratios by the train itself, brake open before the first turn and shut after the last, car against weight
// joined()    every piece of metal is held by another, down to what the ship holds; says which hang free
import {pathToFileURL} from 'node:url';
import {Ship} from '../core.mjs';
import {deckZ} from '../plan.mjs';
import {SETTINGS, loadProps, worksOf} from '../props.mjs';
import {STILL, through} from '../works.mjs';
import {check} from '../works-check.mjs';
import {LIFTS, liftAt} from '../ways-plan.mjs';
import {IDS, ROPE, hoistWorks, leads, lift, trip as record} from './numbers.mjs';

export const PROP = id => id === 'stores' ? 'hoist-stores' : IDS.indexOf(id) < 5 ? 'hoist-service' : 'hoist-passenger';
let props; export async function meshOf(id, form = 'near', more = {}) {
  SETTINGS.mesh = true; SETTINGS.sheets = 'own'; props ??= await loadProps({only: ['hoist-stores', 'hoist-service', 'hoist-passenger']}); const e = props.found.get(PROP(id)); if (e.error) throw e.error;
  const {forms, ...def} = e.def, given = {...more, lift: id, form}; const was = e.def; e.def = {...def, budget: 1e6}; const got = props.make(new Ship(), PROP(id), {with: given}); e.def = was; if (got.error) throw got.error; return {mesh: got.mesh, works: worksOf(def, given), budget: form === 'plain' ? def.budget : forms[form].budget};
}
export const passes = ({mesh, works}) => check(works, {mesh}).filter(f => !f.ok).map(f => `${f.what}: ${f.says}`);

export function ropes(id) {
  const q = lift(id), out = {}, D = q.kind === 'sheave' ? [...q.pulleys, q.D] : [q.D]; if (q.kind === 'sheave') {
    const L = LIFTS.find(l => l.id === id), z = q.place[2], all = Array.from({length: 41}, (_, i) => liftAt(L, deckZ, z + q.low + q.travel * i / 40).length); out.stretch = Math.max(...all) - Math.min(...all);
    // The strands between the wheels: at both ends square to the radius.
    out.kink = 0; const on = p => D.find(w => Math.abs(Math.hypot(p[0] - w.u, p[1] - w.z) - w.r) < 1e-6), P = q.path; for (let i = 1; i < P.length; i++) { const a = on(P[i - 1]), b = on(P[i]); if (a && a === b) continue; const d = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]], l = Math.hypot(...d); for (const [w, p] of [[a, P[i - 1]], [b, P[i]]]) if (w) out.kink = Math.max(out.kink, Math.abs((d[0] * (p[0] - w.u) + d[1] * (p[1] - w.z)) / l / w.r)); }
  } else { // car's rope runs on as the weight's runs off: wound turns are the same at all times, but for the end hanging out of plumb
    const l = leads(q); out.stretch = 0; out.lean = Math.max(...[q.low, q.high].flatMap(c => [Math.abs(l.car(q.high) - l.car(c)) / Math.abs(q.D.z - q.hang - (c - q.rest)), Math.abs(l.weight(q.low) - l.weight(c)) / Math.abs(q.D.z - q.wTop + (c - q.rest))])); out.apart = l.weight(q.low) - l.car(q.low);
  }
  return out;
}
export function trip(id) {
  const q = lift(id), w = hoistWorks({lift: id}), t = record(q), at = s => w.at(s), out = {car: 0, train: 0, early: 0, open: Infinity, shut: 0, pulleys: 0}, full = at(t.T / 2).plunger;
  for (let i = 0; i <= 400; i++) {
    const s = t.end * i / 400, v = at(s), turned = v.motor, a = at(Math.max(0, s - .005)).motor, b = at(Math.min(t.end, s + .005)).motor; out.train = Math.max(out.train, Math.abs(Math.abs(turned) - Math.abs(v.wheel) * q.ratio), Math.abs(Math.abs(v.wheel) * q.D.r - Math.abs(v.car)) * 1000);
    out.car = Math.max(out.car, Math.abs(v.car + v.weight)); if (Math.abs(b - a) > 1e-6) out.open = Math.min(out.open, v.plunger / full); // while it turns, the brake is off
    for (const p of q.pulleys) out.pulleys = Math.max(out.pulleys, Math.abs(Math.abs(v[p.n]) * p.r - Math.abs(v.car)));
  }
  out.shut = Math.max(at(0).plunger, at(t.T + .5).plunger, at(t.end).plunger) / full; out.reaches = Math.abs(at(t.T + .2).car - t.way); out.speed = Math.abs(at(t.T / 2 + .5).car - at(t.T / 2 - .5).car); return out;
}

// Pieces of metal that are one surface, and which of them come within `gap` of one another.
export function joined({mesh, works}, id, gap = .0025) {
  const q = lift(id), n = mesh.idx.length / 3, rest = works.pose(works.at(works.drives.main.rest)), at = [STILL, ...works.names.map(k => rest[k])], pts = [], key = new Map(), of = []; for (let i = 0; i < mesh.idx.length; i++) { const v = mesh.idx[i], p = through(at[mesh.leaf[v] ?? 0], mesh.pos.slice(v * 3, v * 3 + 3)), k = (mesh.leaf[v] ?? 0) + ':' + p.map(c => Math.round(c * 2e4)).join(); let m = key.get(k); if (m === undefined) { key.set(k, m = pts.length); pts.push(p); } of.push(m); }
  const up = pts.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, tie = (a, b) => { up[find(a)] = find(b); }; for (let i = 0; i < n; i++) { tie(of[i * 3], of[i * 3 + 1]); tie(of[i * 3], of[i * 3 + 2]); }
  const shells = new Map(); for (let i = 0; i < n; i++) { const r = find(of[i * 3]); let s = shells.get(r); if (!s) shells.set(r, s = {tri: [], lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9], leaf: mesh.leaf[mesh.idx[i * 3]] ?? 0, mat: mesh.mat[mesh.idx[i * 3]]}); const t = [0, 1, 2].map(k => pts[of[i * 3 + k]]); s.tri.push(t); for (const p of t) for (let k = 0; k < 3; k++) { s.lo[k] = Math.min(s.lo[k], p[k]); s.hi[k] = Math.max(s.hi[k], p[k]); } }
  const S = [...shells.values()], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const near = (p, [a, b, c]) => { // distance of a point from a triangle, squared
    const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return dot(ap, ap); const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return dot(bp, bp); const vc = d1 * d4 - d3 * d2, e = (o, v, t) => { const r = sub(p, [o[0] + v[0] * t, o[1] + v[1] * t, o[2] + v[2] * t]); return dot(r, r); }; if (vc <= 0 && d1 >= 0 && d3 <= 0) return e(a, ab, d1 / (d1 - d3)); const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return dot(cp, cp); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return e(a, ac, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return e(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)); const N = cr(ab, ac), h = dot(ap, N); return h * h / dot(N, N); };
  const cuts = (A, B) => { const N = cr(sub(B[1], B[0]), sub(B[2], B[0])), l = Math.hypot(...N); if (l < 1e-12) return false; const d = A.map(p => dot(sub(p, B[0]), N) / l); for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; if (d[k] * d[j] >= 0) continue; const t = d[k] / (d[k] - d[j]), P = A[k].map((c, i) => c + (A[j][i] - c) * t); if (near(P, B) < 1e-9) return true; } return false; };
  const lies = (x, y) => [0, 1, 2].every(k => x.lo[k] <= y.hi[k] + gap && x.hi[k] >= y.lo[k] - gap), box = t => ({lo: [0, 1, 2].map(k => Math.min(t[0][k], t[1][k], t[2][k])), hi: [0, 1, 2].map(k => Math.max(t[0][k], t[1][k], t[2][k]))});
  // Rope and groove are both drawn with corners: between them up to .004.
  const touch = (x, y) => { const g2 = (/rope/.test(x.mat + y.mat) ? .004 : gap) ** 2, X = x.tri.map(t => ({t, ...box(t)})).filter(t => lies(t, y)), Y = y.tri.map(t => ({t, ...box(t)})).filter(t => lies(t, x)); for (const a of X) for (const b of Y) if (lies(a, b) && (a.t.some(p => near(p, b.t) < g2) || b.t.some(p => near(p, a.t) < g2) || cuts(a.t, b.t) || cuts(b.t, a.t))) return true; return false; };
  // Held by the ship: what stands on the deck, reaches the walls of the shaft, its bottom, or the deck above.
  const [hu, hv] = q.shaft, head = 2.846, held = s => Math.abs(s.lo[2]) < .004 && q.kind !== 'sheave' || q.beside && (Math.abs(s.lo[2]) < .004 || Math.abs(s.hi[2] - head) < .004) || s.lo[2] < q.floor + .02 || s.lo[0] < -hu + .004 || s.hi[0] > hu - .004 && s.lo[0] < hu || s.lo[1] < -hv + .004 && s.lo[0] < hu || s.hi[1] > hv - .004 && s.lo[0] < hu;
  const got = new Set(S.filter(s => s.leaf === 0 && held(s))), todo = [...got], left = new Set(S.filter(s => !got.has(s))); while (todo.length) { const x = todo.pop(); for (const y of left) if (lies(x, y) && touch(x, y)) { left.delete(y); todo.push(y); } }
  return {shells: S.length, held: S.length - left.size, free: [...left].map(s => `${s.leaf ? works.names[s.leaf - 1] : 'frame'} ${s.mat} ${s.lo.map(c => c.toFixed(3)).join(' ')} | ${s.hi.map(c => c.toFixed(3)).join(' ')}`)};
}
void ROPE;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const id of process.argv.length > 2 ? process.argv.slice(2) : IDS) {
  const m = await meshOf(id), j = joined(m, id), q = lift(id), n = f => meshOf(id, f).then(x => x.mesh.idx.length / 3); console.log(id, `1:${q.ratio}, ${q.fpm.toFixed(1)} ft/min, triangles near ${await n('near')}, plain ${await n('plain')}, far ${await n('far')}`); console.log('  ropes', JSON.stringify(ropes(id))); console.log('  trip ', JSON.stringify(trip(id))); for (const t of passes(m)) console.log('  NO', t); console.log(`  ${j.held} of ${j.shells} pieces held`); for (const f of j.free.slice(0, 40)) console.log('   free', f);
}
