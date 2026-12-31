// Leads the runs clear of the ship's steel. Called by runs-finish.mjs for every list.
//
// RMG 20506 (Olympic, third-class saloon on F) shows how it was done: a pipe athwart lies in
// the space between two beams and passes over the girder, whose tee hangs below them; a pipe
// along the ship hangs under the beams. No pipe goes through a web. So a straight of a run
// that meets steel is moved to one side of it, up, down or sideways, by the least that will
// do, with every branch that ends on it. Where that asks too much of the rest, the straight
// is led round the one member with four bends.
//
// A move is taken only if afterwards fewer places go through steel, no run comes to lie in
// another that it cleared before, every bend still has its room, a drain keeps its fall, the
// run goes through the same decks and bulkheads, stays within the plating, and over the head
// of a man where it was so. What finds no such way is left as it is and told by
// `networks.mjs --steel`: there the height of a pipe, or of the steel, is wrong.
import {add, sub, mul, dot, unit, len} from '../../ship/core.mjs';
import {work, passes, plating} from '../../ship/systems.mjs';
import {deckZ} from '../../ship/plan.mjs';
import {bodies, field, looked, shoots} from './steel-cross.mjs';
import {doorways, serves} from './doorways.mjs';
import {way} from './runs-way.mjs';
import {bitsOf, flangeBits, beyond, together, counts, half, REACH, caseOf, headOf} from './runs-clash.mjs';

const list = v => v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v : [v], r4 = p => p.map(v => Math.round(v * 1e4) / 1e4), DECKS = ['tankTop', 'lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
const MOST = .5, HEAD = 1.95, STEP = .02, wide = e => typeof e.size === 'number' ? e.size / 2 : Math.hypot(...e.size) / 2, turn = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
const lineAt = (L, p) => { let best = Infinity; for (let i = 1; i < L.length; i++) { const a = L[i - 1], d = sub(L[i], a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1))); best = Math.min(best, len(sub(p, add(a, mul(d, t))))); } return best; };
// Nearest distance of two straight pieces.
function apart(a, b, c, d) {
  const u = sub(b, a), v = sub(d, c), w = sub(a, c), A = dot(u, u) || 1e-12, B = dot(u, v), C = dot(v, v) || 1e-12, D = dot(u, w), E = dot(v, w), q = A * C - B * B, c1 = t => Math.max(0, Math.min(1, t));
  let s = q > 1e-9 ? c1((B * E - C * D) / q) : 0; const t = c1((B * s + E) / C); s = c1((B * t - D) / A); return len(sub(add(a, mul(u, s)), add(c, mul(v, t))));
}

// The straight about leg i of a path: points that only follow the sheer belong to it.
function straight(P, i) {
  const way = k => unit(sub(P[k + 1], P[k])); let a = i, b = i + 1;
  while (a > 0 && turn(way(a - 1), way(a)) < .09) a--; while (b < P.length - 1 && turn(way(b - 1), way(b)) < .09) b++; return [a, b];
}
// The path with its straight a..b moved by d. A leg beside it that runs the same way as the
// move grows or shrinks; one that does not goes along. At an end that has to stay the old
// point is kept and joined to the new; `loose` ends move.
export function moved(P, a, b, d, loose = [false, false]) {
  const D = unit(d), same = (p, q) => Math.abs(dot(unit(sub(q, p)), D)) > .985; let Q = P.map(p => [...p]);
  while (a > 0 && !same(P[a - 1], P[a])) a = straight(P, a - 1)[0]; while (b < P.length - 1 && !same(P[b], P[b + 1])) b = straight(P, b)[1];
  for (let k = a; k <= b; k++) Q[k] = add(P[k], d);
  // A leg turned back on itself.
  if (a > 0 && dot(sub(Q[a], Q[a - 1]), sub(P[a], P[a - 1])) <= 0 || b < P.length - 1 && dot(sub(Q[b + 1], Q[b]), sub(P[b + 1], P[b])) <= 0) return null;
  if (a === 0 && !loose[0]) Q = [P[0], ...Q]; if (b === P.length - 1 && !loose[1]) Q = [...Q, P.at(-1)]; return {path: Q.map(r4), from: a, to: b};
}
// The straight a..b led round the place p of it, m metres to either side.
function round(P, a, b, p, d, m) {
  let i = a, best = Infinity; for (let k = a; k < b; k++) { const o = lineAt([P[k], P[k + 1]], p); if (o < best) { best = o; i = k; } }
  // Points of the sheer near by are passed over.
  let lo = i, hi = i + 1; while (lo > a && len(sub(P[lo], p)) < m + .05) lo--; while (hi < b && len(sub(P[hi], p)) < m + .05) hi++;
  const u = unit(sub(P[hi], P[lo])), s = dot(sub(p, P[lo]), u); if (s - m < .02 || s + m > len(sub(P[hi], P[lo])) - .02) return null;
  const x = add(P[lo], mul(u, s - m)), y = add(P[lo], mul(u, s + m)); return [...P.slice(0, lo + 1), x, add(x, d), add(y, d), y, ...P.slice(hi)].map(r4);
}

// The rest of the path from a place m metres before p on, moved by d: one jog, and the pipe
// goes on in the next bay. For what stands fast at its fixture and is free at its end.
export function onward(P, a, b, p, d, m, fall = 0) {
  if (Math.abs(unit(sub(P[b], P[a]))[2]) > .7) { if (!a) return null; [a, b] = straight(P, a - 1); if (Math.abs(unit(sub(P[b], P[a]))[2]) > .7) return null; p = P[b]; }
  let i = a, best = Infinity; for (let k = a; k < b; k++) { const o = lineAt([P[k], P[k + 1]], p); if (o < best - 1e-9) { best = o; i = k; } }
  const u = unit(sub(P[i + 1], P[i])), s = dot(sub(p, P[i]), u) - m; if (s < .05 || Math.abs(dot(u, unit(d))) > .25) return null;
  const J = add(P[i], mul(u, s)), D = [d[0], d[1], d[2] - fall * Math.hypot(d[0], d[1])]; return {path: [...P.slice(0, i + 1), J, ...(D[2] < -.1 && Math.hypot(D[0], D[1]) > .1 ? [add(J, [0, 0, d[2]])] : []) /* first down, under the beam, then across */, add(J, D), ...P.slice(i + 1).map(q => add(q, D))].map(r4), d: D};
}

// On 23 December the under side of every deck went from .03 to .10 under its walking surface,
// and all the steel with it (board #2472, #2497: RMG 20506). The lists that hang their runs
// under the decks were laid to the old height. One and the same move for all of them: what
// hangs close under a deck goes down by .07, what stands on a wall stays, between the two
// it fades, so that pipes that met still meet and none changes places with another. An entry
// that has been moved, or is laid to the new height, says `under: .10` and is not moved again.
const LOWER = ['electrical', 'plumbing-fresh', 'galleys', 'bridge', 'ventilation'], BY = .07, UNDER = .10, HANGS = ['pull box', 'cap', 'box'];
export const lowered = p => { const d = Math.min(...DECKS.slice(0, -1).map(k => deckZ(k, p[0]) - p[2]).filter(v => v > -.02), 9), w = d < .05 || d > 1.25 ? 0 : d < .13 ? (d - .05) / .08 : d > .75 ? (1.25 - d) / .5 : 1; return [p[0], p[1], Math.round((p[2] - BY * w) * 1e4) / 1e4]; };
export function hangLower(net) {
  let n = 0; for (const l of LOWER) for (const e of net.rows(l)) if (e.laid === 'fire') continue; /* pipes and caps: fire-gear-runs.mjs lays them to the new height */ else if (e.path && e.laid !== 'links' && e.under !== UNDER) { e.under = UNDER; if (e.what === 'rod' || ['measured', 'photograph'].includes(e.status)) continue; const was = JSON.stringify(e.path);
      // An end that sits on a thing that stays, stays.
      const fixed = [...list(e.from), ...list(e.to)].map(id => net.row(id)).filter(o => o?.at && !o.path && !(LOWER.includes(l) && HANGS.includes(o.what))).flatMap(o => [o.at, ...Object.values(o.joints ?? {})]), end = p => fixed.some(q => len(sub(p, q)) < .02);
      e.path = e.path.map((p, i, P) => (i === 0 || i === P.length - 1) && end(p) ? p : lowered(p)); if (JSON.stringify(e.path) !== was) { n++; delete e.through; } }
    // A pull box or a cap is a piece of its run and goes with it, as does a board (what:
    // box), whose place is the joint on its top and is `inferred` in every case.
    else if (HANGS.includes(e.what) && e.at && !e.path && e.laid !== 'links' && e.under !== UNDER) { e.under = UNDER; e.at = lowered(e.at); if (e.joints) for (const k in e.joints) e.joints[k] = lowered(e.joints[k]); }
  return n;
}

// `steel`: what stands in the way, by default the steel, the coal shoots and every doorway.
export function clearSteel(all, {steel = [...looked(), ...doorways()], made, most = MOST, only = () => true, search = true, runs: others = false /* clear of the other runs too, by the measure of runs-clash.mjs */, tell = () => {}, budget = Infinity /* ms of search for one run */} = {}) {
  let until = Infinity;
  const all2 = field(steel, made), meets = (e, w) => serves(e) ? all2(e, w).filter(h => h.what !== 'doorway') : all2(e, w), known = new WeakMap(), solid = (e, w) => known.get(w) ?? known.set(w, meets(e, w)).get(w), hits = (e, w, more) => others ? [...solid(e, w), ...crossed(e, w, more)] : solid(e, w), byId = new Map(all.map(e => [e.id, e])), runs = all.filter(e => e.path && !['steel', 'rig', 'coal'].includes(e.sys)), W = new Map(), workOf = e => W.get(e) ?? W.set(e, work(e)).get(e);
  // Who names whom, either way.
  const kin = new Map(all.map(e => [e, new Set()])); for (const e of all) for (const id of [...list(e.from), ...list(e.to), ...list(e.needs)]) { const o = byId.get(id); if (o && o !== e) { kin.get(e).add(o); kin.get(o).add(e); } }
  // Runs by square of 2 m, to see what lies beside a new way.
  const cells = new Map(), at = v => Math.floor(v / 2);
  const squares = (e, w) => { const out = new Set(), r = wide(e) + (others ? .15 /* flanges */ : 0); for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i]; for (let x = at(Math.min(a[0], b[0]) - r); x <= at(Math.max(a[0], b[0]) + r); x++) for (let y = at(Math.min(a[1], b[1]) - r); y <= at(Math.max(a[1], b[1]) + r); y++) out.add(x * 1000 + y); } return out; };
  const put = e => { for (const k of squares(e, workOf(e))) (cells.get(k) ?? cells.set(k, new Set()).get(k)).add(e); }, away = e => { for (const k of squares(e, workOf(e))) cells.get(k)?.delete(e); }; runs.forEach(put);
  // The runs that e, laid as w, lies in by the measure of runs-clash.mjs, joints and flanges
  // and all: [{what: 'run', id, deep, at}]. `more` holds the new work of those that move with it.
  const parts = new WeakMap(), partsOf = w => parts.get(w) ?? parts.set(w, [...bitsOf(w), ...flangeBits(w)]).get(w), names2 = new Map(), named = e => names2.get(e) ?? names2.set(e, new Set([...list(e.from), ...list(e.to), ...list(e.needs), ...[...kin.get(e)].filter(o => !o.path).map(o => o.id)])).get(e);
  const headsOf = new Map(), joined = (e, w, o, q) => {
    const J = [], tips = v => [v.line[0], v.line.at(-1)]; if (kin.get(e).has(o)) for (const [a, b] of [[w, q], [q, w]]) for (const p of tips(a)) if (lineAt(b.line, p) < .0105) J.push({at: p});
    for (const id of named(e)) if (named(o).has(id)) { const t = byId.get(id), c = t && caseOf(t) && (headsOf.get(id) ?? headsOf.set(id, headOf(t, runs.filter(r => r.what === 'tray' && named(r).has(id)).map(r => [r, workOf(r)]))).get(id)); if (c) J.push({at: t.at, case: c}); if (t) for (const p of tips(w)) for (const r of tips(q)) if (len(sub(p, r)) < .0105 && (!t.path || lineAt(workOf(t).line, p) < .0105)) J.push({at: p}); }
    for (const [a, b] of [[e, o], [o, e]]) for (const f of list(a.fitting)) if (f.with === b.id) J.push(f); return J;
  };
  const crossed = (e, w, more) => {
    if (!counts(e)) return []; const out = [], seen = new Set([e]), P = partsOf(w);
    const look = (o, q) => { if (!counts(o) || together(e, o)) return; let J = null, worst = null; for (const b of partsOf(q)) for (const a of P) { if ([0, 1, 2].some(k => a.lo[k] > b.hi[k] || b.lo[k] > a.hi[k]) || together(e, o, a.flange || b.flange)) continue; for (const d of beyond(a, b, J ??= joined(e, w, o, q), REACH(half(w), half(q)))) if (!worst || d.deep > worst.deep) worst = d; } if (worst) out.push({what: 'run', id: o.id, ...worst}); };
    if (more) for (const [o, q] of more) if (!seen.has(o)) { seen.add(o); look(o, q); }
    // The others by a net of one metre: each pair of pieces once, in the first mesh they share.
    const known = new Map(), worst = new Map(); for (const a of P) meshes(a, (key, x, y, z) => { for (const [o, b] of net.get(key) ?? []) {
      if (seen.has(o) || a.lo[0] > b.hi[0] || b.lo[0] > a.hi[0] || a.lo[1] > b.hi[1] || b.lo[1] > a.hi[1] || a.lo[2] > b.hi[2] || b.lo[2] > a.hi[2]) continue; if (x !== Math.floor(Math.max(a.lo[0], b.lo[0])) || y !== Math.floor(Math.max(a.lo[1], b.lo[1])) || z !== Math.floor(Math.max(a.lo[2], b.lo[2]))) continue;
      if (together(e, o, a.flange || b.flange)) continue; let J = known.get(o); if (!J) known.set(o, J = joined(e, w, o, workOf(o))); for (const d of beyond(a, b, J, REACH(half(w), half(workOf(o))))) if (!worst.has(o) || d.deep > worst.get(o).deep) worst.set(o, d);
    } }); for (const [o, d] of worst) out.push({what: 'run', id: o.id, ...d}); return out;
  };
  const net = new Map(), meshes = (b, f) => { for (let x = Math.floor(b.lo[0]); x <= Math.floor(b.hi[0]); x++) for (let y = Math.floor(b.lo[1]); y <= Math.floor(b.hi[1]); y++) for (let z = Math.floor(b.lo[2]); z <= Math.floor(b.hi[2]); z++) f((x + 100) * 1e6 + (y + 100) * 1e3 + z + 100, x, y, z); };
  const knot = e => { if (others && counts(e)) for (const b of partsOf(workOf(e))) meshes(b, k => (net.get(k) ?? net.set(k, []).get(k)).push([e, b])); }, loose = e => { if (others && counts(e)) for (const b of partsOf(workOf(e))) meshes(b, k => { const l = net.get(k); if (l) net.set(k, l.filter(q => q[0] !== e)); }); }; runs.forEach(knot);
  // Who gives way: cables to pipes, the small pipe to the great one, all to a duct; a drain,
  // that has its fall to keep, only to a duct (brief how-she-was-routed.md, section 4).
  const FIXED = o => ['decks-pipes', 'machinery-drawn'].includes(o.by) || ['measured', 'photograph'].includes(o.status) || o.what === 'rod', rank = o => (FIXED(o) ? 1000 : 0) + (typeof o.fall === 'number' ? 200 : typeof o.size !== 'number' && o.sys !== 'el' ? 300 : ['el', 'signal', 'bells', 'phone'].includes(o.sys) ? 0 : 100) + wide(o) * 10;
  // The runs that e, laid as w, lies in; `not` move with it and are left out.
  const lies = (e, w, not) => {
    if (others) return new Set(crossed(e, w).filter(h => !not.has(byId.get(h.id))).map(h => h.id));
    const out = new Set(), seen = new Set(), r = wide(e);
    for (const k of squares(e, w)) for (const o of cells.get(k) ?? []) {
      if (o === e || seen.has(o) || kin.get(e).has(o) || not.has(o) || o.inside && o.inside === e.inside || o.inside === e.id || e.inside === o.id) continue; seen.add(o); const q = workOf(o), R = r + wide(o) - .004; let hit = false;
      for (let i = 1; i < w.line.length && !hit; i++) for (let j = 1; j < q.line.length; j++) { const a = w.line[i - 1], b = w.line[i], c = q.line[j - 1], d = q.line[j]; if ([0, 1, 2].some(v => Math.min(a[v], b[v]) - R > Math.max(c[v], d[v]) || Math.max(a[v], b[v]) + R < Math.min(c[v], d[v]))) continue; if (apart(a, b, c, d) < R) { hit = true; break; } }
      if (hit) out.add(o.id);
    }
    return out;
  };
  const bad = runs.filter(e => (!others || only(e)) && hits(e, workOf(e)).length), sum = () => (others ? bad : runs).reduce((s, e) => s + hits(e, workOf(e)).length, 0), start = sum(); if (!start) return {start, left: 0, done: 0};
  const names = w => passes(w).map(c => c.name).sort().join(), floor = p => { let z = -9; for (const d of DECKS) { const q = deckZ(d, p[0]); if (q < p[2] - .02 && q > z) z = q; } return z; }, low = w => Math.min(...w.line.map(p => p[2] - floor(p))), over = (e, w) => Math.max(...w.line.map(p => Math.abs(p[1]) + wide(e) - plating(p[0], p[2]) + .12));
  const bendOf = e => Array.isArray(e.bend) ? Math.min(...e.bend.filter(v => v > 0), 9) : e.bend ?? (typeof e.size === 'number' ? e.size : wide(e) + .05), toSea = e => e.outlet || list(e.to).some(id => id === 'sea' || /^waste\/outlet\//.test(id)), sea = e => toSea(e) || list(e.from).includes('sea');
  // How many metres of a cable lie within the breadth and height of its tray.
  const lains = new WeakMap(), lain = (e, w, t) => { const m = lains.get(w); if (m && m.t === t) return m.v; const R = half(t) + .02; let v = 0; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], d = sub(w.line[i], a), l = len(d), n = Math.max(1, Math.ceil(l / .1)); for (let k = 0; k < n; k++) if (lineAt(t.line, add(a, mul(d, (k + .5) / n))) < R) v += l / n; } lains.set(w, {t, v}); return v; };
  // May the run lie so? Measured against how it lies now.
  const laid = (e, path) => work({...e, path, bend: bendOf(e)});
  const fits = (e, path, w = laid(e, path)) => {
    if (w.bad.length) return null; const was = workOf(e);
    // A cable of a tray stays in it: only at the mouths, over a hand's breadth, may it leave sooner.
    if (e.inside && byId.get(e.inside)?.path) { const t = workOf(byId.get(e.inside)), had = lain(e, was, t), has = lain(e, w, t); if (has < had - .3) return null; }
    if (typeof e.fall === 'number') for (let i = 1; i < path.length; i++) { const flat = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (path[i - 1][2] - path[i][2] < e.fall * flat - 1e-4) return null; }
    if (!sea(e) && over(e, w) > Math.max(.004, over(e, was) + 1e-4)) return null; const h = low(was); if (h > .3 && low(w) < Math.min(h, HEAD) - .021) return null; return names(w) === names(was) ? w : null;
  };
  // All that has to move with e, as a list of [entry, what is new of it]; null where
  // something cannot follow.
  function follow(e, path, w, d, seen = new Set([e]), deep = 0) {
    const now = [[e, {path, bend: bendOf(e)}]], old = workOf(e).line, line = w.line;
    for (const o of kin.get(e)) {
      if (seen.has(o)) continue;
      if (!o.path) {
        // The valve on the ship's side goes with the end of its pipe.
        if (o.what === 'outlet' && o.at && len(sub(o.at, old.at(-1))) < .02) { if (len(sub(o.at, line.at(-1))) > .0095) { seen.add(o); now.push([o, {at: r4(line.at(-1)), ...(o.joints ? {joints: Object.fromEntries(Object.entries(o.joints).map(([k, p]) => [k, r4(add(p, sub(line.at(-1), old.at(-1))))]))} : {})}]); } continue; }
        const J = o.joints && Object.keys(o.joints).length ? o.joints : null, on = (J ? Object.values(J) : [o.at]).filter(p => lineAt(old, p) < .0101); if (!on.length || on.every(p => lineAt(line, p) < .0095)) continue; if (o.what !== 'cap' || !o.at) return null;
        seen.add(o); now.push([o, {at: r4(add(o.at, d)), ...(J ? {joints: Object.fromEntries(Object.entries(J).map(([k, p]) => [k, r4(add(p, d))]))} : {})}]); continue;
      }
      let went = false; for (const k of [0, o.path.length - 1]) {
        const p = o.path[k]; if (lineAt(old, p) > .0101 || lineAt(line, p) < .0095) continue; if (deep > 3 || ['decks-pipes', 'machinery-drawn'].includes(o.by)) return null;
        const [a, b] = straight(o.path, k ? k - 1 : 0), m = moved(o.path, a, b, d, [!k, !!k]); if (!m || lineAt(line, m.path.at(k ? -1 : 0)) > .0095) return null;
        const wo = fits(o, m.path); if (!wo) return null; seen.add(o); const more = follow(o, m.path, wo, d, seen, deep + 1); if (!more) return null; now.push(...more); went = true; break;
      }
      // And what this one ends on must still be met.
      if (!went) for (const [p, q] of [[e.path[0], path[0]], [e.path.at(-1), path.at(-1)]]) if (lineAt(workOf(o).line, p) < .0101 && lineAt(workOf(o).line, q) > .0095) return null;
    }
    return now;
  }
  // The two sides of one entry of the ventilation move as one.
  const mirror = new Map(); for (const e of runs) if (e.id.endsWith('/s')) { const p = byId.get(e.id.slice(0, -1) + 'p'); if (p?.path && p.path.length === e.path.length && p.path.every((q, i) => Math.abs(q[0] - e.path[i][0]) + Math.abs(q[1] + e.path[i][1]) + Math.abs(q[2] - e.path[i][2]) < .002)) { mirror.set(p, e); mirror.set(e, p); } }
  const take = plan => { for (const [o, n] of plan) { if (n.path) { away(o); loose(o); } Object.assign(o, n); if (n.path) { W.delete(o); put(o); knot(o); } } }; let done = 0;
  // Where no straight can be moved: a new way for the piece about the place `p`, between the
  // joints on both sides of it, by the search of runs-way.mjs. First a short piece, then longer;
  // last, an end that sits on another run is set elsewhere along that.
  let bodiesOf = null; const boxes = () => bodiesOf ??= steel.flatMap(m => bodies(m));
  function detour(e, w, H, p) {
    if (!w.sec.d && Math.max(w.sec.w, w.sec.h) > .06 || mirror.has(e)) return null;
    const P = e.path, bend = bendOf(e), r = wide(e), at = [0]; for (let i = 1; i < P.length; i++) at.push(at[i - 1] + len(sub(P[i], P[i - 1])));
    const end = at.at(-1), arc = q => { let best = {o: Infinity}; for (let i = 1; i < P.length; i++) { const d = sub(P[i], P[i - 1]), l = at[i] - at[i - 1] || 1, t = Math.max(0, Math.min(1, dot(sub(q, P[i - 1]), d) / (l * l))), o = len(sub(q, add(P[i - 1], mul(d, t)))); if (o < best.o) best = {o, s: at[i - 1] + t * l}; } return best; };
    const point = s => { let i = 1; while (i < P.length - 1 && at[i] < s - 1e-9) i++; return add(P[i - 1], mul(sub(P[i], P[i - 1]), (s - at[i - 1]) / (at[i] - at[i - 1] || 1))); }, legWay = i => unit(sub(P[i + 1], P[i]));
    const joints = [...kin.get(e)].flatMap(o => o.path ? [o.path[0], o.path.at(-1)] : o.joints && Object.keys(o.joints).length ? Object.values(o.joints) : o.at ? [o.at] : []).map(arc).filter(q => q.o < .15).map(q => q.s), here = arc(p).s;
    const lo = Math.max(0, ...joints.filter(s => s < here - .02)), hi = Math.min(end, ...joints.filter(s => s > here + .02)), old = lies(e, w, new Set([e])), h0 = low(w), fall = typeof e.fall === 'number' ? e.fall + .001 : null;
    // The place s metres along: at a corner where one is near, clear of the bend of a joint.
    const snap = (s, k) => { const j = k < 0 ? lo : hi, edge = k < 0 ? 0 : end; if ((s - j) * k >= -1e-6) s = j === edge ? j : j - k * bend * 1.05; if (s === edge) return s; const c = at.findIndex((q, i) => i && i < P.length - 1 && Math.abs(q - s) < 2.1 * bend); if (c > 0 && (at[c] - j) * k < 0) return at[c]; return s; };
    const names2 = new Set(passes(w).map(c => c.name)), done2 = new Set(), skin = Math.min(.116, .12 - over(e, w));
    const attempt = (s, t, S, T, room, slid) => {
      if (Date.now() > until) return null;
      const near = [Math.min(S[0], T[0]) - room - .5, Math.max(S[0], T[0]) + room + .5, Math.min(S[1], T[1]) - room - .5, Math.max(S[1], T[1]) + room + .5, Math.min(S[2], T[2]) - room - 1.5, Math.max(S[2], T[2]) + room + 1.5], sees = b => b.hi[0] > near[0] && b.lo[0] < near[1] && b.hi[1] > near[2] && b.lo[1] < near[3] && b.hi[2] > near[4] && b.lo[2] < near[5];
      const pipes = [], bodies2 = [], met = new Set([e]); if (others) for (let x = at2(near[0]); x <= at2(near[1]); x++) for (let y = at2(near[2]); y <= at2(near[3]); y++) for (const o of cells.get(x * 1000 + y) ?? []) {
        if (met.has(o)) continue; met.add(o); if (!counts(o) || together(e, o)) continue; const q = workOf(o), J = joined(e, w, o, q); if (kin.get(e).has(o)) for (const p of [S, T]) if (lineAt(q.line, p) < .0105) J.push({at: p});
        // Of a run it is joined to, what lies out of reach of the fitting.
        const R = REACH(half(w), half(q)); for (const b of J.length ? [...bitsOf(q, 0, .1), ...flangeBits(q)] : partsOf(q)) { if (!sees(b) || e.inside && e.inside === o.inside && b.flange) continue; const m = mul(add(b.a, b.b), .5); if (J.every(j => j.case ? !j.case[0].every((v, k) => m[k] > v && m[k] < j.case[1][k]) : len(sub(m, j.at)) > R + .06)) bodies2.push({...b, pipe: true}); }
      }
      else for (let x = at2(near[0]); x <= at2(near[1]); x++) for (let y = at2(near[2]); y <= at2(near[3]); y++) for (const o of cells.get(x * 1000 + y) ?? []) { if (o === e ||kin.get(e).has(o) || old.has(o.id) || o.inside && o.inside === e.inside || o.inside === e.id || e.inside === o.id || pipes.some(q => q.o === o)) continue; const q = workOf(o); for (let i = 1; i < q.line.length; i++) pipes.push({o, a: q.line[i - 1], b: q.line[i], r: wide(o)}); }
      const i = at.findIndex((q, n) => n && q >= s - 1e-9) - 1, j = at.findIndex((q, n) => n && q > t + 1e-9) - 1;
      const L = way({S, T, into: s > 0 ? legWay(Math.max(0, i)) : null, out: t < end ? legWay(j < 0 ? P.length - 2 : j) : null, r, bend, fall, solids: [...boxes().filter(sees), ...bodies2], pipes, names: names2, least: h0 > .3 ? Math.min(h0, HEAD) - .02 : null, skin, room}); if (!L) return null;
      const path = [...P.filter((_, n) => at[n] < s - 1e-6), ...L, ...P.filter((_, n) => at[n] > t + 1e-6)].map(r4), Q = path.filter((q, n) => !n || n === path.length - 1 || !(turn(unit(sub(q, path[n - 1])), unit(sub(path[n + 1], q))) < .002));
      const w2 = laid(e, Q); if (w2.bad.length) return null; const h2 = first(e, w2); if (h2.length >= H.length || !fits(e, Q, w2)) return null; const plan = follow(e, Q, w2, [0, 0, 0]); if (!plan || plan.some(([o]) => o !== e && !mayGo(o))) return null; if (others) { const s = weigh(e, w2, plan); return s && s.left < s.had ? {left: s.left, cost: slid, plan} : null; } const group = new Set(plan.map(([o]) => o)); for (const id of lies(e, w2, group)) if (!old.has(id)) return null;
      return {left: h2.length, cost: slid, plan};
    };
    for (const D of [.5, 1, 2, 4, 8]) { const s = snap(here - D, -1), t = snap(here + D, 1); if (t - s < .05 || done2.has(`${s},${t}`)) continue; done2.add(`${s},${t}`); const got = attempt(s, t, point(s), point(t), D > 1 ? 1.4 : 1, 0); if (got) return got; }
    // An end on another run, moved along it.
    for (const k of [0, 1]) if (k ? hi === end : lo === 0) { const q = k ? P.at(-1) : P[0], o = [...kin.get(e)].find(o => o.path && lineAt(workOf(o).line, q) < .0101); if (!o || kin.get(e).size && [...kin.get(e)].some(c => !c.path && c.at && len(sub(c.at, q)) < .02)) continue;
      // First with a short piece, then with all that lies between the joints: a drain that is
      // to end lower on its stack needs its whole length for the fall.
      const M = workOf(o).line, tried = new Set(); for (const D of [2, 99]) for (const m of D > 2 && fall ? [.1, -.1, .2, -.2, .35, -.35, .5, -.5, .8, -.8] : D > 2 ? [.2, -.2, .5, -.5] : [.1, -.1, .2, -.2, .35, -.35, .5, -.5, .8, -.8, 1.2, -1.2]) { const v = slideOn(M, q, m); if (!v) continue; const s = k ? snap(here - D, -1) : 0, t = k ? end : snap(here + D, 1); if (t - s > 14 || tried.has(`${s},${t},${m}`)) continue; tried.add(`${s},${t},${m}`); const got = attempt(s, t, k ? point(s) : v, k ? v : point(t), 1.2, Math.abs(m)); if (got) return got; } }
    return null;
  }
  const mayGo = o => !(['decks-pipes', 'machinery-drawn'].includes(o.by) || ['measured', 'photograph'].includes(o.status)), at2 = v => Math.floor(v / 2);
  // The place m metres along the line L from its point q, on a straight of it.
  const slideOn = (L, q, m) => { let best = Infinity, i = 0; for (let k = 1; k < L.length; k++) { const o = lineAt([L[k - 1], L[k]], q); if (o < best) { best = o; i = k; } } const s = Math.sign(m); let left = Math.abs(m), p = q; for (;;) { const to = s > 0 ? L[i] : L[i - 1]; if (!to) return null; const l = len(sub(to, p)); if (l >= left) return add(p, mul(unit(sub(to, p)), left)); left -= l; p = to; i += s; if (i < 1 || i > L.length - 1) return null; } };
  // The first question to a new way: what it meets, but for its own joints, which may follow.
  const first = (e, w) => others ? hits(e, w).filter(h => h.what !== 'run' || !kin.get(e).has(byId.get(h.id))) : hits(e, w);
  // What a whole plan meets, now and then; null where a run comes to lie in one it cleared before.
  function weigh(e, w2, plan) {
    const more = new Map(plan.filter(([, n]) => n.path).map(([o, n]) => [o, o === e ? w2 : work({...o, ...n})])); let left = 0, had = 0;
    for (const [o, wo] of more) { if (solid(o, wo).length > solid(o, workOf(o)).length) return null; const was = hits(o, workOf(o)), now = hits(o, wo, more), old = new Set(was.filter(h => h.what === 'run').map(h => h.id)); if (now.some(h => h.what === 'run' && !old.has(h.id))) return null; had += was.length; left += now.length; }
    return {left, had};
  }
  let gives = 0; // 0: only the lesser of two gives way, 1: either
  function mend(e) {
    // machinery-drawn is written from what the rooms draw: it is led round there, not here.
    if (['decks-pipes', 'machinery-drawn'].includes(e.by) || ['measured', 'photograph'].includes(e.status) || e.what === 'rod') return false; const w = workOf(e), H = hits(e, w), bend = bendOf(e), P = e.path;
    const tried = new Set(); for (const h of H.sort((a, b) => b.deep - a.deep)) { if (h.what === 'run' && !gives) { const o = byId.get(h.id), d = rank(e) - rank(o); if (d > 1e-9 || Math.abs(d) < 1e-9 && e.id < o.id) continue; }
      let i = 0, best = Infinity; for (let k = 1; k < P.length; k++) { const o = lineAt([P[k - 1], P[k]], h.at); if (o < best) { best = o; i = k - 1; } }
      const [a, b] = straight(P, i), u = unit(sub(P[b], P[a])), axes = [[0, 0, 1], [0, 1, 0], [1, 0, 0]].filter(x => Math.abs(dot(x, u)) < .25), tries = [];
      for (let s = STEP; s <= (h.what === 'coal shoot' ? 1.1 : most) + 1e-9; s += STEP) for (const x of axes) for (const q of [1, -1]) { if (!tried.has(a)) tries.push([s, mul(x, s * q), 0]); if (s >= 2 * bend) { tries.push([s + .35, mul(x, s * q), 1]); if (toSea(e) || !x[2]) tries.push([s + .15, mul(x, s * q), 2], [s + .2, mul(x, s * q), 3]); } }
      // Round a coal shoot into the next bay: the beam between lies in the way, so under it.
      if (h.what === 'coal shoot') for (const x of axes) if (!x[2]) for (let s = Math.max(.24, 2.1 * bend); s <= 1.2; s += .06) for (const q of [1, -1]) for (const v of [.16, .2, .24, .3, .36, .44, .52]) if (v >= 2 * bend) tries.push([s + v + .3, [x[0] * s * q, x[1] * s * q, -v], 3]);
      // And a discharge laid afresh from before the shoot on, in the bay beside it.
      if (h.what === 'coal shoot' && toSea(e)) {
        const q = shoots().find(q => q.id === h.steel), side = Math.sign(h.at[1]), x0 = q.path[0][0] - .01, x1 = q.path[1][0] + .01, face = Math.abs(q.path[0][1]) + q.section[0][0] - .01; let k = -1; for (let j = 1; j < P.length; j++) if (Math.abs(P[j][1] - P[j - 1][1]) > 1 && Math.abs(P[j - 1][1]) < face - .4) k = j;
        const r = wide(e), f = (typeof e.fall === 'number' ? e.fall : .02) + .001;
        if (k > 0) for (const v of [0, .24, .3, .36, .44, .52]) if (!v || v >= 2 * bend) for (let t = r + .02; t < .75; t += .06) for (const [X, w] of [[x0 - t, 1], [x1 + t, 1]]) for (const back of [.15, .45]) {
          const A = P[k - 1], y = side * (face - r - back), l = Math.abs(y - A[1]), z = A[2] - l * f, go = Math.abs(X - A[0]); if (go < 2 * bend) continue; const zb = z - v - go * f, end = Math.abs(plating(X, zb)) + .03;
          tries.push([t + v + go * .3 + 1, X - A[0], 4, [...P.slice(0, k), [A[0], y, z], ...(v ? [[A[0], y, z - v]] : []), [X, y, zb], [X, side * end, zb - (end - Math.abs(y)) * f]].map(r4)]);
        }
      }
      tries.sort((p, q) => p[0] - q[0]); tried.add(a); // the same straight moves alike for every member it meets
      // Where the end lies on another run that goes the way of the move, it slides along that.
      const slide = (p, d) => [...kin.get(e)].some(o => o.path && lineAt(workOf(o).line, p) < .0101 && lineAt(workOf(o).line, add(p, d)) < .0095);
      let pick = null; for (const [cost, d, how, anew] of tries) {
        if (pick && (!pick.left || cost > pick.cost + .12)) break;
        let on = null; if (anew) on = {path: anew, d: [d, 0, 0]}; else if (how > 1) { on = onward(P, a, b, h.at, d, how === 2 ? bend * 1.1 + wide(e) + .06 : 1, typeof e.fall === 'number' ? e.fall + .001 : 0); if (on && toSea(e)) { const q = on.path.at(-1), z = Math.sign(q[1]); q[1] = r4([z * (Math.abs(P.at(-1)[1]) + plating(q[0], q[2]) - plating(P.at(-1)[0], P.at(-1)[2]))])[0]; } }
        const path = how > 1 ? on?.path : how ? round(P, a, b, h.at, d, wide(e) + bend * 2 + .1) : moved(P, a, b, d, [slide(P[0], d), slide(P.at(-1), d)])?.path; if (!path) continue;
        // The steel first: it turns most tries away, and the other questions cost more.
        const w2 = laid(e, path); if (w2.bad.length) continue; if (others && solid(e, w2).length >= H.length) continue; const h2 = first(e, w2); if (h2.length >= H.length || pick && h2.length > pick.left || !fits(e, path, w2)) continue; const plan = follow(e, path, w2, on?.d ?? d); if (!plan) continue;
        const group = new Set(plan.map(([o]) => o)); if (mirror.has(e) ? plan.length > 1 : [...group].some(o => mirror.has(o))) continue;
        let ok = true, left = h2.length, had = H.length;
        if (others) { const s = weigh(e, w2, plan); if (!s) continue; ({left, had} = s); }
        else for (const [o, n] of plan) if (n.path) { const wo = o === e ? w2 : work({...o, ...n}); if (o !== e) { had += hits(o, workOf(o)).length; left += hits(o, wo).length; } const old = lies(o, workOf(o), group); for (const id of lies(o, wo, group)) if (!old.has(id)) { ok = false; break; } if (!ok) break; }
        if (ok && left < had && (!pick || left < pick.left)) pick = {left, cost, plan};
      }
      if (!pick && search) pick = detour(e, w, H, h.at);
      if (!pick) continue; const two = mirror.get(e); take(pick.plan); if (two) take([[two, {path: e.path.map(([x, y, z]) => [x, -y, z]), bend: e.bend}]]); done++; return true;
    }
    return false;
  }
  // What found no way is not tried again: `any` false drops it from the list.
  let todo = bad.filter(e => only(e) && !(mirror.has(e) && e.id.endsWith('/s')));
  if (others) todo.sort((a, b) => rank(a) - rank(b));
  for (let pass = 0; pass < 3 && todo.length; pass++) todo = todo.filter((e, n) => { let any = others && !pass; gives = pass; const was = hits(e, workOf(e)).length, t = Date.now(); until = t + budget; for (let k = 0; k < 12 && hits(e, workOf(e)).length && mend(e); k++) any = true; tell(`${pass} ${n + 1}/${todo.length} ${e.id} ${was} -> ${hits(e, workOf(e)).length} ${Date.now() - t} ms`); return any && hits(e, workOf(e)).length; });
  return {start, left: sum(), done};
}
