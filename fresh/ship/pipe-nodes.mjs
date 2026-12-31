// Where pipes meet, read from the lists: which branch leaves which main, and where, and what
// casting stands there. rooms/machinery-laid.mjs draws it, crew/tools/pipe-nodes.mjs counts it.
//
// The owner, 25 December, of the steam pipe to the two windlass engines: "a four-way intersection
// for a pipe like this isn't a real thing is it?" International Marine Engineering, January 1910,
// p. 22 and 23 (how the pipes of a ship are arranged) knows branch pieces only, each with one
// branch: of cast iron where the branch has a bore of 2 inches or more; that of a steam piece
// inclined upwards or from its top; that of an exhaust piece inclined, so that the steam goes
// the way of the main flow. But crosses were real, and drawn for these ships. The Shipbuilder 1911:
// Plate VI, plan, room 2, starboard main: one body with a flanged branch on either side (Fig. 44
// agrees); room 1, port main: two opposite branches, of two sizes; Fig. 44, high in room 2: a piece
// with four flanges and rounded crotches, on a pipe that goes up (waste steam, inferred).
// None was found on the pipes of deck machinery. That those have tees set apart is a choice, inferred.
//
// Inferred: the length of a piece, its flanges, its rounded crotch, and that a branch of less than
// half the main stands on a cast saddle, without flanges in the main.
import {entries} from './networks.mjs';
import {work} from './systems.mjs';

const list = v => v == null ? [] : [v].flat(), sub = (a, b) => a.map((v, i) => v - b[i]), len = Math.hypot, off = (p, q) => len(...sub(p, q));
export const RIM = r => r * 1.36 + .028;   // radius of a flange on a pipe of radius r, as machinery-joints.mjs draws it
export const halfOf = (R, r) => Math.max(R * 1.45, RIM(r) + .03); // half the length of a piece along the main
export const SCREWED = .035;               // a pipe up to this radius has screwed tees and no flanges: usual practice
export const APART = (R, a, b) => R <= SCREWED ? (Math.max(R, a) + Math.max(R, b)) * 1.45 + .044 /* two tees and a nipple between */ : halfOf(R, a) + halfOf(R, b) + .10; // from the middle of one piece to the next, with room for a spanner
export const KIND = e => e.sys === 'steam' ? /exhaust|waste|return/.test(e.id) ? 'exhaust' : /drain/.test(e.id) ? 'steam drains' : 'steam' : e.sys;

// Where p lies on the middle line of w: {off, at: metres along it, dir}.
export function near(w, p) {
  let best = {off: Infinity}, s = 0;
  for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], d = sub(w.line[i], a), l = len(...d); if (!l) continue; const t = Math.max(0, Math.min(1, d.reduce((v, x, k) => v + x * (p[k] - a[k]), 0) / l / l)), o = off(a.map((v, k) => v + d[k] * t), p); if (o < best.off) best = {off: o, at: s + t * l, dir: d.map(v => v / l)}; s += l; }
  return {...best, length: s};
}
// Every branch of every round pipe: {run, end, main, at, along, r, R, room, kind}. `room`: from there
// to the nearer end of the main. A run that ends on the end of another goes on there, and is no branch.
export function branches(all = entries()) {
  const runs = all.filter(e => e.path && typeof e.size === 'number' && !['steel', 'rig', 'coal', 'el', 'signal'].includes(e.sys)), by = new Map(runs.map(e => [e.id, e])), W = new Map(), of = id => W.get(id) ?? W.set(id, work(by.get(id))).get(id), kin = new Map(runs.map(e => [e.id, new Set()])), out = [];
  for (const e of runs) for (const id of [...list(e.from), ...list(e.to)]) if (by.has(id)) { kin.get(e.id).add(id); kin.get(id).add(e.id); }
  for (const e of runs) for (const [end, p] of [['start', e.path[0]], ['end', e.path.at(-1)]]) for (const id of kin.get(e.id)) {
    const m = by.get(id), q = near(of(id), p); if (q.off > m.size / 2 + .02 || q.at < .05 || q.length - q.at < .05) continue;
    out.push({run: e.id, end, main: id, at: p, along: q.at, r: e.size / 2, R: m.size / 2, room: Math.min(q.at, q.length - q.at), kind: KIND(m)});
  }
  return out;
}
// Neighbours on one main: at one point (`cross`), or closer than two pieces need (`close`).
export function crowded(all = entries()) {
  const by = new Map(), cross = [], close = []; for (const b of branches(all)) by.set(b.main, [...(by.get(b.main) ?? []), b]);
  for (const L of by.values()) { L.sort((a, b) => a.along - b.along); for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], d = b.along - a.along; if (a.run === b.run) continue; if (d < Math.max(a.r, b.r)) cross.push({a, b, d}); else if (d < APART(a.R, a.r, b.r) - .005) close.push({a, b, d}); } }
  return {cross, close};
}
// Every place where a pipe's end meets the end of another round pipe: [{at, runs: [{id, end, r, dir}]}],
// `dir` away from the place along that run.
export function ends(all = entries()) {
  const at = new Map(), out = [];
  for (const e of all) if (e.path && typeof e.size === 'number' && !['steel', 'rig', 'coal', 'el', 'signal'].includes(e.sys)) for (const [end, p, q] of [['start', e.path[0], e.path[1]], ['end', e.path.at(-1), e.path.at(-2)]]) {
    const kin = new Set([...list(e.from), ...list(e.to)]), d = sub(q, p), l = len(...d) || 1, mine = {id: e.id, end, r: e.size / 2, dir: d.map(v => v / l), kin}, key = p.map(v => Math.round(v * 20)).join(); if (!at.has(key)) at.set(key, []); at.get(key).push({p, mine});
  }
  // Those named by one another, straight or by a third that ends there too.
  for (const L of at.values()) if (L.length > 1) { const on = L.filter(a => L.some(b => b !== a && off(a.p, b.p) < .05 && (a.mine.kin.has(b.mine.id) || b.mine.kin.has(a.mine.id)))); if (on.length > 1) out.push({at: on[0].p, runs: on.map(o => o.mine)}); }
  return out;
}
let made; // of the lists as they are read: [run + end] -> its branch, main -> its branches, run + end -> its meeting
export function nodes() {
  if (made) return made; const mine = new Map(), on = new Map(), meet = new Map();
  for (const b of branches()) { mine.set(`${b.run} ${b.end}`, b); on.set(b.main, [...(on.get(b.main) ?? []), b]); }
  for (const n of ends()) for (const r of n.runs) meet.set(`${r.id} ${r.end}`, n);
  // A piece with flanges in the main where the branch is half as wide as it, and there is room to both sides.
  for (const L of on.values()) { L.sort((a, b) => a.along - b.along); L.forEach((b, i) => { const next = [L[i - 1], L[i + 1]].filter(o => o && o.run !== b.run).map(o => Math.abs(o.along - b.along)).filter(d => d > .02), h = halfOf(b.R, b.r); b.form = b.R <= SCREWED ? 'screwed' : b.r < b.R * .5 || b.room < h || next.some(d => d < h * 2) ? 'saddle' : 'piece'; b.half = h; }); }
  return made = {mine, on, meet};
}
