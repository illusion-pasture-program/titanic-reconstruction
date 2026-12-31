// The ship's networks: every pipe, duct, cable, drain and rod, from its source to
// its last outlet, as one set. The owner, 23 December: no pipe or duct is ever
// decoration; each is part of the networks of the whole ship.
//
//   lineOf(id)      the worked centreline and section of a run. A drawing takes its
//                   course from here and never types one of its own
//   stretch(id, a, b)   the points of that line between two places: metres along it,
//                   or points of the ship, which are taken to the nearest place on it
//   enter(ship)     gives every entry to `ship.tie`, for the build and the checks
//   entries()       all of them, in the form of crew/RULES.md, section 5
//
// The lists are written by the generators crew/tools/*-runs.mjs. A part that draws
// a run names it: `net: ['steam/main-port-6']`. Whether it really lies on that run is
// watched by crew/tools/networks.mjs.
import {existsSync, readFileSync} from 'node:fs';
import {resolve as resolvePath} from 'node:path';
import {pathToFileURL} from 'node:url';
import {pointAt, stretchOf, work} from './systems.mjs';

export const LISTS = ['machinery', 'machinery-drawn', 'electrical', 'electrical-cabins', 'plumbing-pumps', 'plumbing-fresh', 'plumbing-waste', 'ventilation', 'galleys', 'galley-branches', 'bridge', 'bridge-doors', 'openings', 'deckgear', 'decks-pipes', 'purser', 'signs-wires'];
// Where the runs of a system are looked for first. So a drawing hangs on the one or
// two lists it takes a line from, and not on all of them.
const FIRST = {steam: ['machinery', 'electrical', 'galleys', 'bridge'], bilge: ['plumbing-pumps'], salt: ['machinery', 'plumbing-pumps', 'plumbing-fresh'], fresh: ['machinery', 'plumbing-fresh', 'plumbing-pumps'], waste: ['plumbing-waste'], el: ['electrical'], air: ['ventilation'], galley: ['galleys'], signal: ['bridge', 'bridge-doors', 'plumbing-pumps', 'electrical'], door: ['openings'], rig: ['deckgear', 'bridge']};
// FRESH_RUNS names another folder of lists: a copy, to try a change on before it goes to all.
export const RUNS_AT = process.env.FRESH_RUNS ? pathToFileURL(resolvePath(process.env.FRESH_RUNS) + '/') : new URL('../crew/runs/', import.meta.url);
const file = name => new URL(`${name}.json`, RUNS_AT);
const kept = new Map(), worked = new Map();

// --- the lists in one form -------------------------------------------------------
const flip = p => [p[0], -p[1], p[2]], some = (v, f) => Array.isArray(v) ? v.map(f) : v == null ? v : f(v);
// Waste is written short: what a group has in common stands on the group.
const waste = j => [...j.things, ...j.runs.map(({g, flange, ...r}) => { const {flangeEvery, ...group} = j.groups[g]; return {...group, ...r, size: r.size?.d ?? r.size, ...(typeof flange === 'number' ? {flange: {d: flange, every: flangeEvery}} : flange && {flange})}; })];
// So is ventilation, and there a twin on the other side is only said: `mirror`.
function air(j) {
  const out = [], ids = new Set(j.groups.flatMap(g => g.entries.map(e => e.id))), twins = {has: n => typeof n === 'string' && (two.has(n) || ids.has(n + '/p'))}, two = new Set(j.groups.flatMap(g => g.entries.filter(e => e.mirror ?? g.mirror).map(e => e.id)));
  for (const {entries, group, ...g} of j.groups) for (const e of entries) {
    const {mirror, ...q} = {sys: 'air', ...g, ...e}, to = side => n => twins.has(n) ? `${n}/${side}` : typeof n === 'string' ? n.replace('{side}', side) : n; // {side}: one of a pair that lies in another list
    if (!mirror) { out.push(q); continue; }
    out.push({...q, id: q.id + '/p', from: some(q.from, to('p')), needs: some(q.needs, to('p')), to: some(q.to, to('p'))});
    out.push({...q, id: q.id + '/s', from: some(q.from, to('s')), needs: some(q.needs, to('s')), to: some(q.to, to('s')), ...q.at && {at: flip(q.at)}, ...q.path && {path: q.path.map(flip)}, ...q.joints && {joints: Object.fromEntries(Object.entries(q.joints).map(([k, p]) => [k, flip(p)]))},
      ...q.side && {side: flip(q.side)}, ...q.through && {through: q.through.map(t => t.at ? {...t, at: flip(t.at)} : t)}, ...q.hold?.dir && {hold: {...q.hold, dir: flip(q.hold.dir)}}});
  }
  return out;
}
export const plain = (name, j) => Array.isArray(j) ? j : name === 'plumbing-waste' ? waste(j) : name === 'ventilation' ? air(j) : j.entries ?? j.runs;
// One list, as entries of RULES.md section 5. An empty one where it is not written yet.
export function listOf(name) {
  if (!kept.has(name)) {
    const all = existsSync(file(name)) ? plain(name, JSON.parse(readFileSync(file(name), 'utf8'))) : [];
    kept.set(name, new Map(all.map(e => [e.id, {by: name, ...e}])));
    if (kept.get(name).size !== all.length) { const seen = new Set(), two = all.find(e => seen.has(e.id) || !seen.add(e.id)); throw Error(`${two.id} stands twice in crew/runs/${name}.json`); }
  }
  return kept.get(name);
}
export const entries = () => LISTS.flatMap(n => [...listOf(n).values()]);
// The runs of one list whose names fit, for the `net` of a part that draws a whole set.
export const named = (list, re) => [...listOf(list).values()].filter(e => e.path && re.test(e.id)).map(e => e.id);
export function entryOf(id) {
  const first = FIRST[id.split('/')[0]] ?? [];
  for (const n of [...first, ...LISTS.filter(n => !first.includes(n))]) { const e = listOf(n).get(id); if (e) return e; }
  throw Error(`There is no ${id} in the ship's networks (crew/runs)`);
}

// --- lines -----------------------------------------------------------------------
// {line, along, length, sec, sides, path, bend, flanges, holds, entry}. `sec` is {d}
// or {w, h}, lagging included; `entry.bore` is the inside.
export function lineOf(id) {
  if (!worked.has(id)) { const e = entryOf(id); if (!e.path) throw Error(`${id} is a thing and has no line`); worked.set(id, {...work(e), path: e.path, entry: e}); }
  return worked.get(id);
}
// The nearest place on a run to a point of the ship: {at: metres along, off, p}.
export function placeOn(id, p) {
  const w = lineOf(id); let best = {off: Infinity};
  for (let i = 1; i < w.line.length; i++) {
    const a = w.line[i - 1], d = w.line[i].map((v, k) => v - a[k]), l2 = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l2)), q = a.map((v, k) => v + d[k] * t), off = Math.hypot(...q.map((v, k) => v - p[k]));
    if (off < best.off) best = {off, at: w.along[i - 1] + (w.along[i] - w.along[i - 1]) * t, p: q};
  }
  return best;
}
export function stretch(id, a = 0, b) {
  const w = lineOf(id), m = v => Array.isArray(v) ? placeOn(id, v).at : v; b ??= w.length;
  const [u, v] = [m(a), m(b)]; if (Math.abs(u - v) < 1e-6) throw Error(`${id}: a stretch from ${u.toFixed(3)} to ${v.toFixed(3)} has no length`);
  const {line, sides} = stretchOf(w, Math.min(u, v), Math.max(u, v)); return u < v ? {line, sides, sec: w.sec} : {line: line.reverse(), sides: sides?.reverse() ?? null, sec: w.sec};
}
export const on = (id, metres) => pointAt(lineOf(id), metres);

// --- the way of a climber ----------------------------------------------------------
// Along every ladder, from the rungs out to `out` on the side of the man and `across` to
// each hand, and `over` its head where he stands up, there is no run of any service.
// How deep the point p, with something of radius r round it, is in that way: 0 is outside.
export const CLIMBER = {out: .5, across: .2, over: 1.75};
export function inWay(ladder, p, r = 0) {
  const {foot, head, side: [x, y]} = ladder, h = Math.max(0, Math.min(1, (p[2] - foot[2]) / (head[2] - foot[2]))), dx = p[0] - foot[0] - (head[0] - foot[0]) * h, dy = p[1] - foot[1] - (head[1] - foot[1]) * h, out = dx * x + dy * y, across = Math.abs(dy * x - dx * y);
  return Math.max(0, r + Math.min(out, CLIMBER.out - out, CLIMBER.across - across, p[2] - foot[2] - .1, head[2] + CLIMBER.over - p[2]));
}
// Every run of the lists that comes into the way on one of these ladders, by the deepest place.
export function blocked(ladders, all = entries()) {
  const found = [], near = ladders.map(l => ({l, lo: l.foot.map((v, k) => Math.min(v, l.head[k]) - 1), hi: l.foot.map((v, k) => Math.max(v, l.head[k]) + (k === 2 ? 2.8 : 1))}));
  for (const e of all) if (e.path && e.sys !== 'steel') {
    const box = [0, 1, 2].map(k => [Math.min(...e.path.map(p => p[k])), Math.max(...e.path.map(p => p[k]))]), mine = near.filter(n => box.every(([a, b], k) => b > n.lo[k] && a < n.hi[k])); if (!mine.length) continue;
    const w = work(e), r = w.sec.d ? w.sec.d / 2 : Math.min(w.sec.w, w.sec.h) / 2;
    for (const {l} of mine) { let worst = 0, at; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], n = Math.max(1, Math.ceil(Math.hypot(...a.map((v, k) => b[k] - v)) / .04)); for (let j = 0; j <= n; j++) { const p = a.map((v, k) => v + (b[k] - v) * j / n), d = inWay(l, p, r); if (d > worst) { worst = d; at = p; } } } if (worst > .005) found.push({run: e.id, by: e.by, ladder: l.id, deep: worst, at}); }
  }
  return found;
}

// The same over the flights of the stairs and deck ladders ({id, start, finish, lo, hi} of
// plan.runs and plan.halls): from .15 over the line of the treads to the head of a man,
// `across` to each hand, no run of any service. A flight that is wider has more room than that.
export const WALKER = {over: .15, head: 1.85, across: .25};
export function overFlights(flights, all = entries()) {
  const found = [];
  for (const e of all) if (e.path && e.sys !== 'steel') {
    const box = [0, 1, 2].map(k => [Math.min(...e.path.map(p => p[k])), Math.max(...e.path.map(p => p[k]))]);
    for (const f of flights) {
      const [x0, y0] = f.start, dx = f.finish[0] - x0, dy = f.finish[1] - y0, l = Math.hypot(dx, dy), lo = [Math.min(x0, x0 + dx) - 1, Math.min(y0, y0 + dy) - 1, f.lo - .5], hi = [Math.max(x0, x0 + dx) + 1, Math.max(y0, y0 + dy) + 1, f.hi + 2.5]; if (!box.every(([a, b], k) => b > lo[k] && a < hi[k])) continue;
      const w = work(e), r = w.sec.d ? w.sec.d / 2 : Math.min(w.sec.w, w.sec.h) / 2; let worst = 0, at;
      for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], n = Math.max(1, Math.ceil(Math.hypot(...a.map((v, k) => b[k] - v)) / .04)); for (let j = 0; j <= n; j++) {
        const p = a.map((v, k) => v + (b[k] - v) * j / n), t = ((p[0] - x0) * dx + (p[1] - y0) * dy) / l, across = Math.abs((p[0] - x0) * dy - (p[1] - y0) * dx) / l, up = p[2] - f.lo - (f.hi - f.lo) * t / l;
        const d = Math.min(t, l - t) < 0 ? 0 : r + Math.min(WALKER.across - across, up - WALKER.over, WALKER.head - up); if (d > worst) { worst = d; at = p; }
      } }
      if (worst > .01) found.push({run: e.id, flight: f.id, at, deep: worst});
    }
  }
  return found;
}

// All entries into a ship, or those of some lists.
export function enter(ship, lists = LISTS) {
  for (const n of lists) for (const e of listOf(n).values()) if (!ship.tied.has(e.id)) ship.tie(e);
  return ship.ties.length;
}
