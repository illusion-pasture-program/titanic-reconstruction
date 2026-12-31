// Every pipe, cable, duct and rod of the ship, from its source to its last
// outlet, as things (`at`) and runs (`path`). See crew/RULES.md, section 5.
//
// Trades enter them with `s.tie({...})`. The build writes them to
// fresh/out/systems/<pack>.json, which the page never loads. Only `g.show(id)`
// draws, and only the stretches marked as in sight.
import {add, sub, mul, dot, cross, len, unit} from './core.mjs';
import {plan, DECKS, deckZ, deckHalf, stripsAt, inside} from './plan.mjs';

export const SYSTEMS = ['el', 'steam', 'fresh', 'salt', 'waste', 'bilge', 'oil', 'air', 'signal', 'door', 'coal', 'rig', 'steel'];
// Where a system may begin or end without another entry. `hand` is a man at a
// key or a wheel.
export const SOURCES = ['boiler', 'tank', 'battery', 'sea', 'open air', 'hand', 'bunker']; // the bunker: where coal ends
const ARC = Math.PI / 12, STRAIGHT = 3 * Math.PI / 180, NEAR = .01;
const list = v => v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v : [v];
const round = v => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : Array.isArray(v) ? v.map(round) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, t]) => [k, round(t)])) : v;

// `v` turned by `a` about the unit vector `k`.
const spin = (v, k, a) => add(add(mul(v, Math.cos(a)), mul(cross(k, v), Math.sin(a))), mul(k, dot(k, v) * (1 - Math.cos(a))));

// The fitting by which a pipe of radius r goes through a bulkhead or a deck: a flange bolted to
// the plate and packed, 1.8 times the pipe across with six bolts (H1598, Olympic, E at
// bulkhead K). A great pipe has a narrower one, .78 on .56 (Shipbuilder 1911, Plate VI), and
// with it more bolts; how it goes from the one to the other is inferred. The least breadth
// leaves room for the bolts. {R: its radius, bolts}.
export const collar = r => ({R: Math.max(r + .03, Math.min(1.8 * r, 1.36 * r + .028)), bolts: r < .2 ? 6 : 12});

// A run worked out: its centreline with the bends in steps of 15 degrees, the
// way of the wide side of a duct, its flanges, supports and stretches in sight.
// What cannot be worked out is told in `bad`, not thrown, so that all faults
// of a build come at once.
export function work(run) {
  const P = run.path, bad = [], n = P.length, dirs = [], legs = [];
  for (let i = 1; i < n; i++) { const d = sub(P[i], P[i - 1]); legs.push(len(d)); dirs.push(unit(d)); if (len(d) < 1e-6) bad.push(`two corners in one place, ${P[i].join(', ')}`); }
  const duct = Array.isArray(run.size), sec = duct ? {w: run.size[0], h: run.size[1]} : {d: run.size};
  let side = null;
  if (duct) {
    if (!run.side) bad.push('a duct needs `side`, the way of its wide side at the start');
    const s = run.side ?? [0, 0, 1], flat = sub(s, mul(dirs[0], dot(s, dirs[0])));
    if (len(flat) < .5 * len(s)) bad.push('`side` runs along the duct'); side = unit(len(flat) > 1e-6 ? flat : cross(dirs[0], [0, 0, 1]));
  }
  const bend = [], line = [P[0]], sides = [side], cut = [0]; // cut: metres of each leg used by its bends
  for (let i = 1; i < n - 1; i++) {
    const u = dirs[i - 1], v = dirs[i], a = Math.acos(Math.max(-1, Math.min(1, dot(u, v))));
    // `mitre`: a trunk riveted up of plates turns at a seam, and has no bend. No pipe does.
    const mitred = duct && run.mitre === true, given = Array.isArray(run.bend) ? run.bend[i - 1] : run.bend, r = mitred || a < STRAIGHT ? 0 : given ?? 0;
    bend.push(r);
    if (a >= STRAIGHT && !mitred && !(given > 0)) bad.push(`turns ${(a * 180 / Math.PI).toFixed(0)} degrees at ${P[i].join(', ')} without a bend`);
    if (len(cross(u, v)) < 1e-6 && dot(u, v) > 0) { cut.push(0); line.push(P[i]); sides.push(side); continue; } // straight on; the angle itself is no test, acos rounds to 1e-8
    const k = len(cross(u, v)) < 1e-9 ? null : unit(cross(u, v));
    if (!k) { bad.push(`turns back on itself at ${P[i].join(', ')}`); cut.push(0); line.push(P[i]); sides.push(side); continue; }
    const t = r * Math.tan(a / 2); cut.push(t);
    if (!r) { line.push(P[i]); side = side && spin(side, k, a); sides.push(side); continue; }
    const from = sub(P[i], mul(u, t)), centre = add(from, mul(cross(k, u), r)), steps = Math.max(1, Math.ceil(a / ARC - 1e-9)), arm = sub(from, centre);
    for (let j = 0; j <= steps; j++) { line.push(add(centre, spin(arm, k, a * j / steps))); sides.push(side && spin(side, k, a * j / steps)); }
    side = side && spin(side, k, a);
  }
  line.push(P[n - 1]); sides.push(side); cut.push(0);
  legs.forEach((l, i) => { if (cut[i] + cut[i + 1] > l + 1e-6) bad.push(`the leg from ${P[i].map(v => +v.toFixed(3)).join(', ')} is ${l.toFixed(3)} m and its bends need ${(cut[i] + cut[i + 1]).toFixed(3)}`); });
  // Points in one place say nothing.
  const keep = line.map((p, i) => !i || len(sub(p, line[i - 1])) > 1e-6), L = line.filter((_, i) => keep[i]), S = sides.filter((_, i) => keep[i]);
  const along = [0]; for (let i = 1; i < L.length; i++) along.push(along[i - 1] + len(sub(L[i], L[i - 1])));
  const length = along.at(-1), at = m => pointAt({line: L, along}, m);
  const marks = (o, half) => !o ? [] : list(o.at).length ? list(o.at) : o.every > 0 ? Array.from({length: Math.max(0, Math.floor((length - 1e-6) / o.every + (half ? .5 : 0)))}, (_, i) => (i + (half ? .5 : 1)) * o.every).filter(m => m < length) : [];
  const flanges = marks(run.flange).map(m => ({at: m, ...at(m), d: run.flange.d, thick: run.flange.thick ?? .04}));
  // The first support stands half a span from the end.
  let held = marks(run.hold, true); if (run.hold && !held.length && !list(run.hold.at).length) held = [length / 2];
  const holds = held.map(m => ({at: m, p: at(m).p, dir: unit(run.hold.dir ?? [0, 0, 1]), reach: run.hold.reach ?? null, by: run.hold.by ?? null}));
  // RMG 20506 (Olympic, F): what goes up and down is held by clips. An upright stretch of a
  // metre on which none of the spaced supports falls has one at its middle.
  if (run.hold && !/tray/.test(run.hold.by ?? '') && !['steel', 'rig'].includes(run.sys)) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], h = Math.abs(b[2] - a[2]); if (h >= 1 && Math.hypot(b[0] - a[0], b[1] - a[1]) <= h * .2 && !held.some(m => m >= along[i - 1] && m <= along[i])) { const m = (along[i - 1] + along[i]) / 2; holds.push({at: m, p: at(m).p, dir: unit(run.hold.dir ?? [0, 0, 1]), reach: run.hold.reach ?? null, by: 'clip'}); } }
  holds.sort((a, b) => a.at - b.at);
  const seen = run.seen === 'all' || run.seen === true ? [[0, length]] : list(run.seen).map(([a, b]) => [Math.max(0, a), Math.min(length, b)]).filter(([a, b]) => b > a);
  return {line: L, along, length, sides: duct ? S : null, sec, bend, flanges, holds, seen, bad};
}

// The place `m` metres along a worked run, and the way it goes there.
export function pointAt({line, along}, m) {
  let i = along.findIndex(v => v >= m - 1e-9); if (i < 0) i = along.length - 1; i = Math.max(1, i);
  const a = line[i - 1], b = line[i], l = along[i] - along[i - 1] || 1, t = Math.max(0, Math.min(1, (m - along[i - 1]) / l));
  return {p: add(a, mul(sub(b, a), t)), dir: unit(sub(b, a)), i, t};
}
// The part of a worked run from `a` to `b` metres, with the ways of its side.
export function stretchOf(w, a, b) {
  const A = pointAt(w, a), B = pointAt(w, b), line = [A.p], sides = w.sides && [w.sides[A.i - 1]];
  for (let i = 0; i < w.line.length; i++) if (w.along[i] > a + 1e-6 && w.along[i] < b - 1e-6) { line.push(w.line[i]); sides?.push(w.sides[i]); }
  line.push(B.p); sides?.push(w.sides[B.i]);
  return {line, sides};
}

// Nearest point of a worked run to `p`.
function nearest(w, p) {
  let best = {off: Infinity};
  for (let i = 1; i < w.line.length; i++) {
    const a = w.line[i - 1], d = sub(w.line[i], a), k = dot(d, d) || 1, t = Math.max(0, Math.min(1, dot(sub(p, a), d) / k)), q = add(a, mul(d, t)), off = len(sub(p, q));
    if (off < best.off) best = {off, at: w.along[i - 1] + (w.along[i] - w.along[i - 1]) * t, p: q};
  }
  return best;
}
// The points at which an entry may be joined.
const pointsOf = e => e.path ? [{end: 'start', at: 0, joint: null, p: e.line[0]}, {end: 'end', at: e.length, joint: null, p: e.line.at(-1)}] : Object.entries(e.joints).map(([joint, p]) => ({end: null, at: 0, joint, p}));
// Where two entries meet: end or joint on end or joint, or on a centreline.
function meet(a, b) {
  let best = null; const see = (off, A, B) => { if (off <= NEAR + 1e-9 && (!best || off < best.off - 1e-9)) best = {off, a: A, b: B}; };
  const pa = pointsOf(a), pb = pointsOf(b);
  for (const p of pa) for (const q of pb) see(len(sub(p.p, q.p)), p, q);
  if (best) return best;
  if (b.path) for (const p of pa) { const q = nearest(b, p.p); see(q.off, p, {end: 'mid', at: q.at, joint: null, p: q.p}); }
  if (a.path) for (const q of pb) { const p = nearest(a, q.p); see(p.off, {end: 'mid', at: p.at, joint: null, p: p.p}, q); }
  return best;
}
// How far apart two entries are, to help whoever must mend it.
function apart(a, b) {
  let off = Infinity;
  for (const p of pointsOf(a)) { for (const q of pointsOf(b)) off = Math.min(off, len(sub(p.p, q.p))); if (b.path) off = Math.min(off, nearest(b, p.p).off); }
  if (a.path) for (const q of pointsOf(b)) off = Math.min(off, nearest(a, q.p).off);
  return off;
}

// All entries in full, in the form of the systems file, and the faults that
// show without any geometry. `parts` are the ids of the drawn parts.
export function resolve(ties, {parts, lamps = [], wired = false} = {}) {
  const faults = [], byId = new Map(), out = [];
  const say = (e, t) => faults.push(`${e.id}: ${t}`);
  for (let t of ties) {
    if (t.path) for (const k of ['size', 'hold']) if (t[k] === undefined && !(k === 'hold' && ['steel', 'rig'].includes(t.sys))) { say(t, `has no \`${k}\``); if (k === 'size') t = {...t, size: .1}; }
    const e = {id: t.id, by: t.by ?? '', sys: t.sys, what: t.what, from: list(t.from), needs: list(t.needs), to: list(t.to), fails: list(t.fails), hot: t.hot ?? t.sys === 'steam', part: t.part ?? null, status: t.status, ship: t.ship ?? (t.status === 'sister' ? 'Olympic' : 'Titanic'), evidence: t.evidence, note: t.note ?? ''};
    if (byId.has(e.id)) { say(e, 'is entered twice'); continue; }
    if (e.part && parts && !parts.has(e.part)) say(e, `stands for a part that is not drawn, ${e.part}`);
    for (const f of e.fails) if (!['wet', 'cut', 'hot'].includes(f)) say(e, `cannot fail by '${f}'`);
    if (t.path) {
      const w = work(t); for (const b of w.bad) say(e, b);
      Object.assign(e, {path: t.path, bend: w.bend, sec: w.sec, bore: t.bore ?? null, line: w.line, along: w.along, length: w.length, sides: w.sides, flanges: w.flanges, holds: w.holds,
        through: list(t.through).map(h => ({part: null, box: null, ...h})), seen: w.seen, lies: list(t.lies), inside: t.inside ?? null, fall: t.fall ?? null, joins: []});
      measure(e, t, say);
    } else Object.assign(e, {at: t.at, joints: t.joints && Object.keys(t.joints).length ? t.joints : {at: t.at}, size: t.size ?? null, joins: []});
    byId.set(e.id, e); out.push(e);
  }
  // Links. A link is a joint.
  for (const e of out) for (const kind of ['from', 'needs', 'to']) for (const id of e[kind]) {
    if (SOURCES.includes(id)) continue;
    const o = byId.get(id); if (!o) { say(e, `${kind} ${id}, which does not exist`); continue; }
    const m = meet(e, o); if (!m) { say(e, `${kind} ${id} is no joint: they are ${apart(e, o).toFixed(3)} m apart`); continue; }
    const note = (p, q, end, other) => { if (!p.joins.some(j => j.to === q.id && Math.abs(j.at - end.at) < .001 && j.joint === (end.joint ?? other.joint))) p.joins.push({end: end.end, at: end.at, to: q.id, joint: end.joint ?? other.joint, p: end.p}); };
    note(e, o, m.a, m.b); note(o, e, m.b, m.a);
  }
  // A pipe from one cylinder of an engine to the next has both its ends on the same thing.
  for (const e of out) if (e.path) for (const id of e.to) if (e.from.includes(id) && byId.get(id)?.joints) for (const [joint, p] of Object.entries(byId.get(id).joints)) for (const [end, q, at] of [['start', e.line[0], 0], ['end', e.line.at(-1), e.length]]) if (len(sub(p, q)) < .0101 && !e.joins.some(j => j.end === end)) e.joins.push({end, at, to: id, joint, p: q});
  const free = e => e.sys === 'steel' || e.sys === 'rig';
  for (const e of out) if (e.path && !free(e)) {
    const open = {start: e.from.some(f => SOURCES.includes(f)), end: e.to.some(f => SOURCES.includes(f))};
    for (const end of ['start', 'end']) if (!open[end] && !e.joins.some(j => j.end === end)) say(e, `its ${end} at ${(end === 'start' ? e.line[0] : e.line.at(-1)).map(v => v.toFixed(2)).join(', ')} meets nothing`);
  }
  // Sources. Any one of `from` is enough, so rings do no harm.
  const reached = new Set(), feeds = new Map(), todo = [];
  for (const e of out) {
    if (e.from.some(f => SOURCES.includes(f)) || SOURCES.includes(e.what) && !e.from.length) { reached.add(e.id); todo.push(e.id); }
    for (const f of e.from) (feeds.get(f) ?? feeds.set(f, []).get(f)).push(e.id);
  }
  while (todo.length) for (const id of feeds.get(todo.pop()) ?? []) if (!reached.has(id)) { reached.add(id); todo.push(id); }
  for (const e of out) if (e.sys !== 'steel' && !reached.has(e.id)) say(e, 'is reached by no source');
  // What must be pumped needs a pump before it.
  const pumped = (e, been = new Set()) => /pump|ejector/.test(e.what) || !been.has(e.id) && (been.add(e.id), e.from.some(f => byId.has(f) && pumped(byId.get(f), been)));
  for (const e of out) if (e.path && e.fall === 'pumped' && !pumped(e)) say(e, 'is pumped, and there is no pump before it');
  if (wired) { const dark = lamps.filter(l => !l.feed || l.feed !== 'flame' && !byId.has(l.feed)); if (dark.length) faults.push(`${dark.length} lamps have no wire, the first in ${dark[0].part}`); }
  return {entries: round(out), faults, byId};
}

// A cast elbow may turn tighter than its width where a drawing or photograph shows it so.
// run.cast: [{corner: index in the path, from: the drawing, read: axis radius read there, m}].
// The bend is no tighter than what was read, and its axis stays outside half the outer width,
// or the inner wall would have no radius at all. That it has a flange at either end is asked of
// the drawing (tests/fresh-engine-steam.test.js); which bends there are, tests/fresh-networks.test.js.
export const castBend = (run, corner, r, d) => list(run.cast).some(c => c.corner === corner && typeof c.from === 'string' && c.from.length > 8 && c.read > 0 && r >= c.read - 1e-6 && r > d / 2 + 1e-6);

// What one run says about itself: bends, fall, and what it passes.
function measure(e, t, say) {
  if (e.sys === 'steel') return;
  // A pipe turning in less than 1.5 of its width is a cast elbow; none is
  // tighter than its width, unless a drawing shows it: `cast` names the corner, the source
  // and the radius read there, and holds for that one bend (`castBend`). A cable takes six times its own width: `strand`, where a run
  // is lead and return bound together. A chain cable is no such cable.
  const {w, h, d} = e.sec, wire = e.sys !== 'rig' && (e.sys === 'el' && e.what !== 'conduit' || e.what === 'cable'), least = r => wire ? 6 * (t.strand ?? r) : r;
  let turn = 0;
  for (let i = 1; i < e.path.length - 1; i++) {
    const r = e.bend[i - 1]; if (!r) continue; turn++;
    if (e.sec.d) { if (r < least(d) - 1e-6 && !(!wire && castBend(t, i, r, d))) say(e, `bends to ${r} at ${e.path[i].join(', ')}; ${least(d).toFixed(3)} is the least for ${d} across`); }
    else {
      const u = unit(sub(e.path[i], e.path[i - 1])), k = unit(cross(u, sub(e.path[i + 1], e.path[i]))), j = e.line.findIndex(p => len(sub(p, e.path[i])) < r * 2) , s = e.sides[Math.max(0, j)], wide = Math.abs(dot(s, k)) > .7 ? h : w;
      if (r < wide / 2 + .05 - 1e-6) say(e, `bends to ${r} at ${e.path[i].join(', ')}; ${(wide / 2 + .05).toFixed(3)} is the least for a duct ${wide} wide there`);
    }
  }
  if (e.what === 'rod' && turn) say(e, 'is a rod and turns between its ends');
  if (e.sys === 'waste' && e.what !== 'vent' && e.fall === null) say(e, 'is waste and gives no `fall`');
  if (typeof e.fall === 'number') for (let i = 1; i < e.line.length; i++) {
    const a = e.line[i - 1], b = e.line[i], flat = Math.hypot(b[0] - a[0], b[1] - a[1]), drop = a[2] - b[2];
    if (drop < e.fall * flat - 1e-4) { say(e, `${drop < 0 ? 'rises' : `falls only ${(drop / (flat || 1)).toFixed(3)} in a metre`} at ${a.map(v => v.toFixed(2)).join(', ')}`); break; }
  }
  if (e.sys === 'rig') return;
  const crossed = passes(e), asked = e.through.map(x => ({x, key: nameOf(x.what)}));
  for (const c of crossed) if (!c.open && !asked.some(a => a.key === c.name && len(sub(a.x.at ?? c.p, c.p)) < .35)) say(e, `goes through ${c.name} at ${c.p.map(v => v.toFixed(2)).join(', ')} and does not say so`);
  for (const a of asked) if (/^(deck|bulkhead|shell)/.test(a.key) && !crossed.some(c => c.name === a.key && (!a.x.at || len(sub(a.x.at, c.p)) < .35))) say(e, `says it goes through ${a.key}${a.x.at ? ' at ' + a.x.at.join(', ') : ''}, and does not`);
  const hw = (d ?? Math.max(w, h)) / 2, outlet = crossed.filter(c => c.name === 'shell');
  for (const p of e.line) { const over = Math.abs(p[1]) + hw - (half(p[0], p[2]) - .12); if (over > .005 && p[2] < roofAt(p[0]) && !outlet.some(o => len(sub(o.p, p)) < 1.2)) { say(e, `stands ${over.toFixed(2)} m outside the plating's frames at ${p.map(v => v.toFixed(2)).join(', ')}`); break; } }
}

// One name for a deck, bulkhead or the shell, however it was written.
export function nameOf(what) {
  const t = String(what), b = /bulkhead ([A-P])\b/i.exec(t); if (/^bulkhead|bulkhead [A-P]$/i.test(t) && b) return 'bulkhead ' + b[1].toUpperCase();
  if (/^shell|ship.s side/i.test(t)) return 'shell';
  if (/tank ?top/i.test(t)) return 'deck tankTop'; if (/lower ?orlop/i.test(t)) return 'deck lowerOrlop'; if (/orlop/i.test(t)) return 'deck orlop'; if (/boat deck|deck boat/i.test(t)) return 'deck boat';
  const k = /^deck ([A-G])\b|^([A-G]) deck\b/i.exec(t); return k ? 'deck ' + (k[1] ?? k[2]).toUpperCase() : t;
}
const H = plan.hull, DZ = H.z[1] - H.z[0], DX = H.x[1] - H.x[0];
// Half-breadth of the plating, plain and quick: the ends need no more here.
export {half as plating};
function half(x, z) {
  const u = Math.max(0, Math.min(H.x.length - 1.001, (x - H.x[0]) / DX)), v = Math.max(0, Math.min(H.z.length - 1.001, z / DZ)), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, g = (a, b) => H.half[a]?.[b] ?? 0;
  return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t;
}
const roofAt = x => H.top[Math.max(0, Math.min(H.top.length - 1, Math.round((x - H.x[0]) / DX)))];
const walls = plan.bulkheads.filter(b => /^(Bulkhead|Sill)/.test(b.id)).map(b => ({...b, name: 'bulkhead ' + b.id.at(-1)}));
const openings = new Map(DECKS.map(d => [d, plan.cuts.filter(c => c.deck === d && c.kind !== 'pool')]));

// The decks, bulkheads and plating that a centreline goes through. `open`
// means it goes through an opening of the plan, which needs no hole.
export function passes({line}) {
  const out = [], see = (name, p, open = false) => { if (!out.some(o => o.name === name && len(sub(o.p, p)) < .3)) out.push({name, p, open}); };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], at = t => add(a, mul(sub(b, a), t));
    for (const d of DECKS) {
      if (!stripsAt(d, a[0]).length && !stripsAt(d, b[0]).length) continue;
      const u = a[2] - deckZ(d, a[0]), v = b[2] - deckZ(d, b[0]); if (u > 0 === v > 0) continue;
      const p = at(u / (u - v)); if (!stripsAt(d, p[0]).length || Math.abs(p[1]) > deckHalf(d, p[0]) + .02) continue;
      see('deck ' + d, p, openings.get(d).some(c => inside(c.outline, p[0], p[1])));
    }
    for (const w of walls) {
      const n = [-(w.b[1] - w.a[1]), w.b[0] - w.a[0]], u = (a[0] - w.a[0]) * n[0] + (a[1] - w.a[1]) * n[1], v = (b[0] - w.a[0]) * n[0] + (b[1] - w.a[1]) * n[1]; if (u > 0 === v > 0) continue;
      const p = at(u / (u - v)), l2 = n[0] ** 2 + n[1] ** 2, s = ((p[0] - w.a[0]) * (w.b[0] - w.a[0]) + (p[1] - w.a[1]) * (w.b[1] - w.a[1])) / l2; if (s < 0 || s > 1) continue;
      if (p[2] > w.z0 + (w.z1 - w.z0) * s && p[2] < w.h0 + (w.h1 - w.h0) * s) see(w.name, p);
    }
    const over = p => Math.abs(p[1]) - half(p[0], p[2]), u = over(a), v = over(b);
    if (u > 0 !== v > 0 && Math.max(Math.min(a[2], b[2]), 0) < roofAt(a[0])) { let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (over(at(m)) > 0 === u > 0) lo = m; else hi = m; } see('shell', at(hi)); }
  }
  return out;
}
