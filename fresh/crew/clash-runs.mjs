// Hidden runs in one shape, that of fresh/out/systems/<pack>.json (board #961):
// {format, pack, modules, whole, entries}. `readSystems` opens that file;
// `readDrafts` makes the same of the drafts in fresh/crew/runs, and lists
// where each of them departs from RULES.md section 5. Used by clash.mjs.
import {existsSync, readFileSync} from 'node:fs';

export const TRADES = ['hull', 'machinery', 'ventilation', 'electrical', 'bridge', 'deckgear', 'openings', 'stairs', 'plumbing-waste', 'plumbing-pumps', 'plumbing-fresh', 'galleys'];
// Words that stand for a source or an end that is no entry (RULES.md section 5).
export const SOURCES = /^(boiler|tank|battery|sea|open air)$/;
const HOT = /(^|[/-])(hot|flue|chimney|exhaust|feed-main|heater-out)([/-]|$)|chimney|flue/;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, more = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k], list = v => v == null ? [] : Array.isArray(v) ? v : [v];

// The centreline with its bends in steps of 15 degrees.
export function bent(path, bend = 0, say) {
  const line = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const p = path[i], a = sub(p, path[i - 1]), b = sub(path[i + 1], p), la = len(a), lb = len(b); if (la < 1e-6 || lb < 1e-6) continue;
    const u = unit(a), v = unit(b), turn = Math.acos(Math.max(-1, Math.min(1, dot(u, v)))), want = Array.isArray(bend) ? bend[i - 1] ?? 0 : bend ?? 0;
    if (turn < .0524 || !want) { if (turn > .0524) say?.('a corner without a bend'); line.push(p); continue; }
    // Two bends share a leg; the first and last leg have only one.
    const room = Math.min(la / (i > 1 ? 2 : 1), lb / (i < path.length - 2 ? 2 : 1)); let t = want * Math.tan(turn / 2), r = want;
    if (turn > 3.1) { say?.('turns back on itself'); line.push(p); continue; } if (t > room + 1e-4) { say?.('a leg too short for its bends'); r = room / Math.tan(turn / 2); t = room; }
    const from = more(p, u, -t), n = unit(sub(v, u.map(k => k * dot(u, v)))), c = more(from, n, r), steps = Math.max(1, Math.ceil(turn / (Math.PI / 12) - 1e-6));
    for (let k = 0; k <= steps; k++) { const q = turn * k / steps; line.push(more(more(c, n, -r * Math.cos(q)), u, r * Math.sin(q))); }
  }
  line.push(path.at(-1)); return line.filter((p, i) => !i || len(sub(p, line[i - 1])) > 1e-5);
}
// The direction of a duct's width at each point, carried round the bends.
export function sidesOf(line, side, say) {
  const dirs = line.slice(1).map((p, i) => unit(sub(p, line[i]))), flat = d => { const s = cross([0, 0, 1], d); return len(s) > .05 ? unit(s) : [1, 0, 0]; };
  const square = (s, d) => { const q = sub(s, d.map(v => v * dot(s, d))); return len(q) > .1 ? unit(q) : null; };
  const first = dirs.findIndex(d => side && square(side, d)), out = []; if (side && first > 0) say?.('`side` lies along the first leg'); if (!side) say?.('a duct without `side`');
  if (first < 0) dirs.forEach((d, i) => { out[i] = i ? square(out[i - 1], d) ?? flat(d) : flat(d); });
  else { const turn = (s, a, b) => { const w = cross(a, b), l = len(w), c = dot(a, b); if (l < 1e-6) return s; const k = unit(w), kv = cross(k, s), kd = dot(k, s); return s.map((v, j) => v * c + kv[j] * l + k[j] * kd * (1 - c)); };
    out[first] = square(side, dirs[first]); for (let i = first + 1; i < dirs.length; i++) out[i] = square(turn(out[i - 1], dirs[i - 1], dirs[i]), dirs[i]) ?? flat(dirs[i]); for (let i = first - 1; i >= 0; i--) out[i] = square(turn(out[i + 1], dirs[i + 1], dirs[i]), dirs[i]) ?? flat(dirs[i]); }
  out.push(out.at(-1)); return out;
}
export const alongOf = line => { let s = 0; return line.map((p, i) => i ? s += len(sub(p, line[i - 1])) : 0); };
// The place, direction and leg at so many metres along a run.
export function at(run, s) { const {line, along} = run; let i = 1; while (i < line.length - 1 && along[i] < s) i++; const d = unit(sub(line[i], line[i - 1])); return {p: more(line[i - 1], d, Math.max(0, Math.min(along[i] - along[i - 1], s - along[i - 1]))), dir: d, i: i - 1}; }
// The nearest place on a run's centreline to a point.
export function onto(run, p) {
  let best = {gap: Infinity}; const {line, along} = run;
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], e = sub(line[i], a), l = dot(e, e), t = l ? Math.max(0, Math.min(1, dot(sub(p, a), e) / l)) : 0, q = more(a, e, t), g = len(sub(p, q)); if (g < best.gap) best = {gap: g, at: along[i - 1] + Math.sqrt(l) * t, p: q}; }
  return best;
}
export const spaced = (length, every, from = every / 2) => { const out = []; if (every > .05) for (let s = Math.min(from, length / 2); s < length; s += every) out.push(+s.toFixed(4)); return out; };

// One run as its trade wrote it, worked out.
export function work(e, by, say) {
  const many = v => list(v).map(String), base = {id: e.id, by, sys: e.sys, what: e.what, from: many(e.from), needs: many(e.needs), to: many(e.to), fails: list(e.fails), hot: e.hot ?? (e.sys === 'steam' || HOT.test(e.id)), part: e.part ?? null, status: e.status, evidence: e.evidence, note: e.note ?? ''};
  if (!e.path) return {...base, at: e.at, joints: e.joints && Object.keys(e.joints).length ? e.joints : {at: e.at}, size: e.size ?? null, ...e.solid && {solid: e.solid}, joins: []};
  const line = bent(e.path, e.bend, say), along = alongOf(line), length = along.at(-1), z = e.size, sec = typeof z === 'number' ? {d: z} : Array.isArray(z) ? {w: z[0], h: z[1]} : z?.d ? {d: z.d} : {d: .05}; if (z == null) say('no `size`');
  const run = {...base, path: e.path, bend: list(e.bend), sec, line, along, length, sides: sec.d ? null : sidesOf(line, e.side, say), inside: e.inside ?? null, joins: []};
  const f = typeof e.flange === 'number' ? {d: e.flange, every: e.flangeEvery ?? 3} : e.flange; run.flanges = f ? (f.at ?? spaced(length, f.every ?? 3)).map(s => { const q = at(run, s); return {at: s, p: q.p, dir: q.dir, d: f.d, thick: f.thick ?? .05}; }) : [];
  const h = e.hold; run.holds = h ? list(h.at ?? spaced(length, h.every)).map(s => { const q = at(run, s); return {at: s, p: q.p, dir: h.dir ?? null, reach: h.reach ?? .5, by: h.by}; }) : [];
  run.through = list(e.through).map(t => ({what: t.what, at: t.at, by: t.by, d: t.d ?? null, part: t.part ?? null, box: t.box ?? null}));
  run.seen = e.seen === 'all' ? [[0, length]] : list(e.seen).filter(v => v?.length === 2); run.lies = e.lies ?? [];
  return run;
}

// Every link that really meets, seen from both sides, and those that do not.
export function join(entries, near = .01) {
  const by = new Map(), lost = [], twice = []; for (const e of entries) if (by.has(e.id)) twice.push(e.id); else by.set(e.id, e);
  const add = (r, end, s, to, joint, p) => { if (r.line && !r.joins.some(j => j.to === to && Math.abs(j.at - s) < .02)) r.joins.push({end, at: s, to, joint, p}); };
  const ends = r => [['start', 0, r.line[0]], ['end', r.length, r.line.at(-1)]];
  for (const e of entries) for (const [field, names] of [['from', e.from], ['needs', e.needs], ['to', e.to]]) for (const id of names) {
    const o = by.get(id); if (!o) { if (!SOURCES.test(id)) lost.push({id: e.id, by: e.by, field, to: id, why: 'no such entry', gap: null, at: e.at ?? e.line[0]}); continue; }
    if (o === e) continue; let best = {gap: Infinity};
    const try1 = (gap, f) => { if (gap < best.gap) best = {gap, ...f}; }, pts = t => Object.entries(t.joints);
    if (e.line) for (const [end, s, p] of ends(e)) { if (o.line) { const q = onto(o, p); try1(q.gap, {mine: [end, s, p], other: ['mid', q.at, q.p]}); } else for (const [n, j] of pts(o)) try1(len(sub(p, j)), {mine: [end, s, p], joint: n}); }
    if (o.line) for (const [end, s, p] of ends(o)) { if (e.line) { const q = onto(e, p); try1(q.gap, {mine: ['mid', q.at, q.p], other: [end, s, p]}); } else for (const [n, j] of pts(e)) try1(len(sub(p, j)), {other: [end, s, p], joint: n}); }
    if (o.line && !e.line) for (const [n, j] of pts(e)) { const q = onto(o, j); try1(q.gap, {other: ['mid', q.at, q.p], joint: n}); }
    if (e.line && !o.line) for (const [n, j] of pts(o)) { const q = onto(e, j); try1(q.gap, {mine: ['mid', q.at, q.p], joint: n}); }
    if (!e.line && !o.line) for (const [n, p] of pts(e)) for (const [m, q] of pts(o)) try1(len(sub(p, q)), {joint: n + '/' + m});
    // Near enough for the two to be one joint, yet not exact: a fault of links, not a clash.
    if (best.gap > near + 1e-6) { const half = r => r.sec ? r.sec.d ? r.sec.d / 2 : Math.max(r.sec.w, r.sec.h) / 2 : 0, p = best.mine?.[2] ?? best.other?.[2] ?? e.at, q = best.other?.[2] ?? p, corner = [e, o].some(r => r.path?.slice(1, -1).some(c => Math.min(len(sub(c, p)), len(sub(c, q))) < near)), meets = best.gap < Math.max(half(e), half(o)) + .02 || corner && best.gap < .6;
      lost.push({id: e.id, by: e.by, field, to: id, why: !meets ? 'does not meet' : corner ? 'at a corner that the bend cuts off' : 'off the centre, within the section', gap: +best.gap.toFixed(3), at: p}); if (!meets) continue; }
    if (best.mine) add(e, ...best.mine.slice(0, 2), id, best.joint ?? null, best.mine[2]); if (best.other) add(o, ...best.other.slice(0, 2), e.id, best.joint ?? null, best.other[2]);
  }
  // A run's end that no link uses.
  const loose = []; for (const e of entries) if (e.line && e.sys !== 'steel') for (const [end, s, p] of ends(e)) if (!e.joins.some(j => Math.abs(j.at - s) < .03)) { const word = (end === 'start' ? [...e.from, ...e.needs] : e.to).some(n => !by.has(n)); loose.push({id: e.id, by: e.by, end, at: p, said: word}); }
  // Which entries a source reaches. Any `from` is enough, every `needs` must live.
  const live = new Set(), unfed = []; const starts = new Set(entries.filter(e => !e.from.length && !e.needs.length || e.from.some(n => SOURCES.test(n))).map(e => e.id)); let grew = true;
  while (grew) { grew = false; for (const e of entries) if (!live.has(e.id) && (starts.has(e.id) || e.from.some(n => live.has(n)) || !e.from.length) && e.needs.every(n => live.has(n) || SOURCES.test(n))) { live.add(e.id); grew = true; } }
  for (const e of entries) if (!live.has(e.id)) unfed.push({id: e.id, by: e.by, why: [...e.from, ...e.needs].find(n => !by.has(n) && !SOURCES.test(n)) ? 'names what no entry is' : 'its feed has no source'});
  const rootless = entries.filter(e => starts.has(e.id) && !e.from.length && !e.needs.length && !['steel', 'door', 'rig'].includes(e.sys)).map(e => ({id: e.id, by: e.by}));
  return {by, lost, loose, unfed, twice, rootless};
}

export function readSystems(file) {
  if (!existsSync(file)) throw Error(`There is no systems file ${file}. Write it with node fresh/build.mjs --systems`);
  const j = JSON.parse(readFileSync(file, 'utf8')); if (j.format !== 1) throw Error(`${file} has format ${j.format}; this reads 1`); return j;
}
// Boards name a deck or bulkhead in many ways: 'E deck', 'deck E', 'F deck (the step of M)'.
export const named = what => String(what).replace(/^([A-G]|boat|orlop) (deck|flat)\b/, 'deck $1').replace(/^tank top/, 'deck tankTop');

export function readDrafts(dir, trades = TRADES) {
  const entries = [], departs = new Map(), J = n => JSON.parse(readFileSync(new URL(n + '.json', dir), 'utf8'));
  const depart = (by, what, id) => { const k = by + '|' + what, d = departs.get(k) ?? {by, what, n: 0, eg: id}; d.n++; departs.set(k, d); };
  for (const by of trades) {
    const j = J(by), raw = [], put = (e, g = {}) => raw.push({...g, ...e});
    if (Array.isArray(j)) j.forEach(e => put(e));
    else if (by === 'hull') { for (const r of j.runs) put(r, {sys: j.sys, ...j.groups[r.g]}); depart(by, 'evidence, status and note stand on the group; steel has no hold, no bend and no through', 'all'); }
    else if (by === 'plumbing-waste') { for (const t of j.things) put(t); for (const r of j.runs) put(r, j.groups[r.g]); depart(by, 'sys, fall, hold, fails, status and evidence stand on the group; flange is a bare width', 'all'); }
    else if (by === 'ventilation') {
      for (const {entries: list, group, ...g} of j.groups) for (const e of list) { const q = {sys: 'air', ...g, ...e}, both = q.mirror; if (q.casing) q.solid = {lo: q.at.map((v, k) => v - q.casing[k] / 2), hi: q.at.map((v, k) => v + q.casing[k] / 2)}; if (q.path && !q.bend) q.bend = Array.isArray(q.size) ? Math.max(...q.size) / 2 + .05 : q.size;
        if (!both) { put(q); continue; } const flip = p => [p[0], -p[1], p[2]], other = n => typeof n === 'string' && ids(j).has(n) ? n + '/s' : n, own = n => typeof n === 'string' && ids(j).has(n) ? n + '/p' : n, side = (v, f) => v && (Array.isArray(v) ? v.map(f) : f(v));
        put({...q, id: q.id + '/p', from: side(q.from, own), to: side(q.to, own)}); put({...q, id: q.id + '/s', from: side(q.from, other), to: side(q.to, other), ...q.at && {at: flip(q.at)}, ...q.path && {path: q.path.map(flip)}, ...q.joints && {joints: Object.fromEntries(Object.entries(q.joints).map(([k, p]) => [k, flip(p)]))}, ...q.solid && {solid: {lo: [q.solid.lo[0], -q.solid.hi[1], q.solid.lo[2]], hi: [q.solid.hi[0], -q.solid.lo[1], q.solid.hi[2]]}}, ...q.hold?.dir && {hold: {...q.hold, dir: flip(q.hold.dir)}}}); }
      for (const [n, what, x, y] of j.roofFans.list) raw.push({id: 'air/fan/roof-' + n, sys: 'air', what: 'fan', at: [x, y, 31], from: ['open air'], place: true, evidence: j.roofFans.evidence, status: 'inferred', note: what});
      depart(by, 'half the twins are only said (`mirror`), no `through` at all, no `sys`, roof fans are a bare list without height', 'all');
    }
    else if (by === 'stairs') { depart(by, 'flights only, no run: read as space to keep clear, not as entries', 'all'); continue; }
    else if (by === 'galleys') { for (const r of j.runs) put(r); for (const p of j.plant) put({id: p.id, sys: 'plant', what: 'plant', at: p.at, status: p.status, evidence: p.evidence, solid: {lo: [p.at[0] - p.size[0] / 2, p.at[1] - p.size[1] / 2, p.at[2]], hi: [p.at[0] + p.size[0] / 2, p.at[1] + p.size[1] / 2, p.at[2] + p.size[2]]}}); for (const l of j.lifts) put({id: l.id, sys: 'plant', what: 'lift', at: l.box.slice(0, 3), status: l.status, evidence: l.evidence, solid: {lo: l.box.slice(0, 3), hi: l.box.slice(3)}}); depart(by, 'plant and lifts are lists of boxes without joints or links', 'all'); }
    else for (const e of j.runs ?? j.entries) put(e);
    for (const e of raw) {
      const say = w => depart(by, w, e.id); if (by === 'electrical' && e.size?.length === 3) e.solid = {lo: [e.at[0] - e.size[0] / 2, e.at[1] - e.size[1] / 2, e.at[2] - e.size[2]], hi: [e.at[0] + e.size[0] / 2, e.at[1] + e.size[1] / 2, e.at[2]]};
      if (e.path && by !== 'hull') {
        if (e.seen === undefined) say('no `seen`'); if (!e.hold) say('no `hold`'); else if (!e.hold.dir) say('`hold` without `dir`'); if (e.bend === undefined && e.path.length > 2) say('no `bend`'); if (e.seen === 'all') say("`seen` is 'all' and not a stretch");
        if (list(e.through).some(t => /^([A-G]|orlop) (deck|flat)/.test(t.what))) say("decks called 'E deck' where others write 'deck E'");
      }
      if (typeof e.to === 'string') say('`to` is a word and not a list');
      const r = work(e, by, say); if (r.through) for (const t of r.through) t.what = named(t.what); if (e.place) r.place = true; entries.push(r);
    }
  }
  return {format: 1, pack: 'drafts', modules: trades, whole: false, entries, departs: [...departs.values()]};
}
const known = new WeakMap(), ids = j => { let s = known.get(j); if (!s) known.set(j, s = new Set(j.groups.filter(g => g.mirror || g.entries.some(e => e.mirror)).flatMap(g => g.entries.filter(e => g.mirror || e.mirror).map(e => e.id)))); return s; };
