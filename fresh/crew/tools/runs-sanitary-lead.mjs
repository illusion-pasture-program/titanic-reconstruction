// Second laying of the pipes at the baths, basins and closets, after runs-sanitary.mjs, which goes round
// the walls by rule and leaves a pipe as it was where the rule finds no room. Here each that is still
// not joined to its fitting is led by a search (runs-lead.mjs):
//
//   supply   from the tap of the fitting to the nearest pipe of the same water, overhead or under the deck
//   waste    from the trap through the deck, between the beams, to its own old way or to the next drain
//   detour   a riser, vent or waste that goes through a fitting, led past it
//   racks    two pipes that lie in each other: the salt pipes have flanges .18 across and stood in racks
//            spaced for bare pipes; the rack is made wider there, with its neighbours and branches
//   doors    a pipe in the way of a leaf (leaves.mjs) goes aside; ROOMS='^$' does this and the racks only
//
// Each new way is held against steel, doorways, stairs, all other runs and the rules of the networks
// before it is kept. So nothing here can make the lists worse, and it may be run again on its own result.
//
//   copy crew/runs to a folder of your own, then
//   FRESH_RUNS=<copy> [ROOMS=<re>] [FIRST=salt/hot] [WHY=1] node fresh/crew/tools/runs-sanitary-lead.mjs     and runs-lock.mjs put
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {RUNS_AT, entries, plain} from '../../ship/networks.mjs';
import {all, floorAt, jointsAt, site, wet} from '../../ship/sanitary.mjs';
import {DECKS, deckZ} from '../../ship/plan.mjs';
import {collar, nameOf, passes, pointAt, resolve, work} from '../../ship/systems.mjs';
import {bitsOf, clashes, counts, flangeBits} from './runs-clash.mjs';
import {bodies, boxOf, field, looked} from './steel-cross.mjs';
import {doorways, through} from './doorways.mjs';
import {CABINS as FIRST} from '../../ship/trades/cabin-first-rule.mjs';
import {CABINS as SECOND} from '../../ship/trades/cabin-second-rule.mjs';
import {answers as third} from '../../ship/trades/cabin-third-rule.mjs';
import {clearSteel} from './runs-steel.mjs';
import {lead} from './runs-lead.mjs';
import {leaves, stopped, stops} from './leaves.mjs';

const r4 = v => Math.round(v * 1e4) / 1e4, L = v => [].concat(v ?? []), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const KEY = {'fresh/cold': 'fc', 'fresh/hot': 'fh', 'salt/cold': 'sc', 'salt/hot': 'sh'}, serviceOf = id => { const s = id.split('/').slice(0, 2).join('/'); return KEY[s] ? s : null; };
const KEPT = ['path', 'from', 'to', 'through', 'laid', 'joints', 'at', 'fitting'], keep = e => { e.was ??= structuredClone(Object.fromEntries(KEPT.filter(k => e[k] !== undefined).map(k => [k, e[k]]))); };
// Depth from the wall, half breadth and height of each fitting: what no pipe goes through.
export const BODY = {'wash-stand-suite': [.55, .36, .85], 'basin-range': [.52, .38, .85], 'basin-plain': [.45, .30, .85], 'washstand-first': [.55, .36, 1.0], 'washstand-second': [.5, .4, 1.0], 'basin-third': [.42, .25, .85], 'wc-first': [.62, .19, .43], 'wc-pacific': [.62, .19, .43], 'slop-sink': [.48, .27, .6], 'bath-plain': [1.68, .37, .6], 'bath-first': [1.68, .37, .6], 'bath-plain-m': [1.68, .37, .6], 'bath-first-m': [1.68, .37, .6]};
const boxAt = (t, z, [x0, x1, y, z0, z1]) => { const c = Math.cos(t.turn), s = Math.sin(t.turn), m = (x0 + x1) / 2; return boxOf([t.at[0] + m * c, t.at[1] + m * s, z + (z0 + z1) / 2], [[c, s, 0], [-s, c, 0], [0, 0, 1]], [(x1 - x0) / 2, y, (z1 - z0) / 2]); };

// --- the lists, and what stands where -----------------------------------------------------------
if (!process.env.FRESH_RUNS) { console.error('Set FRESH_RUNS to a copy of crew/runs'); process.exit(1); }
const file = n => new URL(n, RUNS_AT), F = JSON.parse(readFileSync(file('plumbing-fresh.json'), 'utf8')), W = JSON.parse(readFileSync(file('plumbing-waste.json'), 'utf8')), why = process.env.WHY ? console.log : () => {};
const raw = new Map([...F.entries, ...W.things, ...W.runs].map(e => [e.id, e])), form = new Map(), rest = entries().filter(e => !['plumbing-fresh', 'plumbing-waste'].includes(e.by)); // raw: as written; form: as the checks read it
const inWaste = new Set([...W.things, ...W.runs].map(e => e.id)), formed = e => inWaste.has(e.id) ? {by: 'plumbing-waste', ...plain('plumbing-waste', {...W, things: W.things.includes(e) ? [e] : [], runs: W.things.includes(e) ? [] : [e]})[0]} : {by: 'plumbing-fresh', ...e};
for (const e of raw.values()) form.set(e.id, formed(e)); for (const e of rest) form.set(e.id, e);
const foreign = new Set(rest.flatMap(e => [e.from, e.to, e.needs].flatMap(L)));
const kids = new Map(), link = (e, on) => { for (const id of [e.from, e.to, e.needs].flatMap(L)) { const s = kids.get(id) ?? kids.set(id, new Set()).get(id); on ? s.add(e.id) : s.delete(e.id); } }; for (const e of form.values()) link(e, true);
const cells = new Map(), sq = v => Math.floor(v), num = (x, y, z) => (x + 100) * 1e6 + (y + 100) * 1e3 + z + 100, own = new Map();
const enter = s => { const k = []; for (let x = sq(s.lo[0]); x <= sq(s.hi[0]); x++) for (let y = sq(s.lo[1]); y <= sq(s.hi[1]); y++) for (let z = sq(s.lo[2]); z <= sq(s.hi[2]); z++) { const n = num(x, y, z); (cells.get(n) ?? cells.set(n, new Set()).get(n)).add(s); k.push(n); } return k; };
const lay = e => { if (!counts(e)) return; const w = work(e); own.set(e.id, [...bitsOf(w), ...flangeBits(w)].map(s => { s.id = e.id; return [s, enter(s)]; })); }, lift = id => { for (const [s, k] of own.get(id) ?? []) for (const n of k) cells.get(n).delete(s); own.delete(id); };
for (const e of form.values()) if (e.path) lay(e);
const steel = [...looked(), ...doorways()], cross = field(steel); for (const m of steel) for (const b of bodies(m)) enter(b);
// The room a leaf turns through, as a fan of boards: a new pipe is led round it, and `changed` refuses one that stops a leaf.
for (const f of leaves()) for (let g = .2; g < 1.2; g += .11) { const c = Math.cos(g), s = Math.sin(g), u = [f.e[0] * c + f.n[0] * s, f.e[1] * c + f.n[1] * s, 0], m = (.2 + f.long - .06) / 2; const b = boxOf([f.hinge[0] + u[0] * m, f.hinge[1] + u[1] * m, f.z + .925], [u, [-u[1], u[0], 0], [0, 0, 1]], [m - .2, .012, .825]); b.leaf = true; enter(b); }
const barred = e => new Set(stops(e.path, (e.size?.d ?? e.size) / 2).map(s => s.leaf));
const sites = new Map(); for (const i of all()) { const t = site(i, i.d); if (!t || !BODY[t.prop]) continue; const z = floorAt(t, i), [deep, half, high] = BODY[t.prop], s = boxAt(t, z, [/^bath/.test(t.prop) ? .02 : .06, deep, half, .02, high]); s.fit = i.id; enter(s); sites.set(i.id, {i, t, z, s, J: wet(i) ? jointsAt(t, i) : null}); }
const near = (p, room, up, down) => { const out = new Set(); for (let x = sq(p[0] - room); x <= sq(p[0] + room); x++) for (let y = sq(p[1] - room); y <= sq(p[1] + room); y++) for (let z = sq(p[2] - down); z <= sq(p[2] + up); z++) for (const s of cells.get(num(x, y, z)) ?? []) out.add(s); return [...out]; };

// --- keeping a change, or not ---------------------------------------------------------------------
let leaving = null; // a run that is taken away right after the change: what lies in it does not count
let reason = ''; // why the last change was refused
let cured = null; // the pair of runs a change is to take apart: it is refused if they still touch there; where they touch again farther on is the next turn's
let far = 2; // how far to each side a supply is looked for; what finds none in the first turn may go farther
const told = {}, count = k => { told[k] = (told[k] ?? 0) + 1; };
const about = ids => { const S = new Map(), take = id => { const e = form.get(id); if (e && !S.has(id)) S.set(id, e); return e; }; for (const id of ids) { const e = take(id); for (const n of [e?.from, e?.to, e?.needs].flatMap(L)) take(n); for (const n of kids.get(id) ?? []) take(n); } return S; };
const judge = ids => { const S = about(ids), f = new Set(resolve([...S.values()]).faults.filter(q => !/does not exist|reached by no source|no pump before/.test(q))); return f; };
const pairs = ids => { const S = about(ids); for (const id of ids) for (const [s, k] of own.get(id) ?? []) for (const n of k) for (const o of cells.get(n)) if (o.id && !S.has(o.id)) S.set(o.id, form.get(o.id)); for (const e of [...S.values()]) for (const n of [e.from, e.to, e.needs].flatMap(L)) { const o = form.get(n); if (o && !o.path) S.set(n, o); } return new Map(clashes([...S.values()], {only: new Set(ids)}).map(c => [`${c.a}|${c.b}`, c.at])); };
const holes = e => { // the holes in decks go with the pipe; those in bulkheads stay
  const f = formed(e), crossed = passes(work(f)).filter(c => /^deck/.test(c.name) && !c.open), had = L(f.through), out = had.filter(h => !/^deck/.test(nameOf(h.what))), r = f.size / 2, c0 = collar(r);
  for (const c of crossed) { const old = had.find(h => nameOf(h.what) === c.name); out.push({...(old ?? {d: r4(f.size * 1.35), flange: {d: r4(2 * c0.R), bolts: c0.bolts}}), what: c.name, at: c.p.map(r4)}); } if (out.length) e.through = out; else delete e.through;
};
// Makes the change `f` to the entries `ids`; true if nothing is worse for it, else all is as it was.
// `born`: an entry that comes into being with it, written into the list of the run `like`.
function change(ids, f, born = null, like = null) {
  if (born) { const l = [F.entries, W.things, W.runs].find(l => l.includes(like)); l.push(born); raw.set(born.id, born); if (inWaste.has(like.id)) inWaste.add(born.id); form.set(born.id, formed(born)); link(form.get(born.id), true); lay(form.get(born.id)); ids = [born.id, ...ids];
    if (changed(ids, f)) { delete born.was; return true; } link(form.get(born.id), false); lift(born.id); form.delete(born.id); raw.delete(born.id); l.splice(l.indexOf(born), 1); return false; }
  return changed(ids, f);
}
function changed(ids, f) {
  const old = ids.map(id => structuredClone(raw.get(id))), wide = [...new Set([...ids, ...ids.flatMap(id => [...kids.get(id) ?? []]), ...ids.flatMap(id => [form.get(id).from, form.get(id).to].flatMap(L))])], runs = () => ids.filter(id => form.get(id).path);
  const l0 = new Map(runs().map(id => [id, barred(form.get(id))])), f0 = judge(wide), p0 = pairs(runs()), set = () => { for (const id of ids) { link(form.get(id), false); lift(id); form.set(id, formed(raw.get(id))); link(form.get(id), true); if (form.get(id).path) lay(form.get(id)); } };
  const back = said => { reason = said; why('  no:', said); ids.forEach((id, k) => { const e = raw.get(id); for (const q of Object.keys(e)) delete e[q]; Object.assign(e, old[k]); }); set(); return false; };
  for (const id of ids) keep(raw.get(id)); f(); for (const id of ids) if (raw.get(id).path) holes(raw.get(id)); set();
  for (const id of runs()) { const e = form.get(id), h = cross(e)[0]; if (h) return back(`${id} in ${h.steel}`); const d = through([e])[0]; if (d) return back(`${id} in ${d.door}`); const f = [...barred(e)].find(f => !l0.get(id).has(f)); if (f) return back(`${id} in the swing of the door at ${f.at.join()}`); }
  const mine = new Set([...ids, ...ids.flatMap(id => [...kids.get(id) ?? []])]), bad = [...judge([...wide, ...ids])].find(q => !f0.has(q) && mine.has(q.slice(0, q.indexOf(': ')))); if (bad) return back(bad); const pair = [...pairs(runs())].find(([q, at]) => !p0.has(q) && !(leaving && q.split('|').includes(leaving)) || q === cured?.pair && (cured.whole || cured.at.some(p => dist(at, p) < .5)))?.[0]; if (pair) return back(pair); return true;
}

// --- lines ------------------------------------------------------------------------------------------
const along = (P, p) => { let best = {off: 9}, m = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = dist(a, b), t = l ? Math.max(0, Math.min(1, [0, 1, 2].reduce((s, k) => s + (p[k] - a[k]) * (b[k] - a[k]), 0) / l / l)) : 0, q = a.map((v, k) => v + (b[k] - v) * t), off = dist(p, q); if (off < best.off) best = {off, i, t, m: m + l * t, q}; m += l; } return best; };
// The straight parts of a run, without its bends: from metre `a` on, or up to `b`.
// `own`: the run is to turn off there itself, and has room for two bends: 'on' to its next corner, 'back' from its last.
function straights(e, a = -1, b = 1e9, own = null) {
  const P = e.path, bend = Array.isArray(e.bend) ? Math.max(...e.bend) : e.bend ?? e.size, before = bend * (own === 'back' ? 2.05 : own ? .2 : 1.02), after = bend * (own === 'on' ? 2.05 : own ? .2 : 1.02), out = []; let m = 0;
  for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], l = dist(p, q), lo = Math.max(m + (i > 1 ? before : own === 'back' ? bend * 1.05 : .02), a), hi = Math.min(m + l - (i < P.length - 1 ? after : own === 'on' ? bend * 1.05 : .02), b); if (hi - lo > .07) { const at = s => p.map((v, k) => v + (q[k] - v) * (s - m) / l); out.push({id: e.id, r: e.size / 2, a: at(lo), b: at(hi)}); } m += l; }
  return out;
}
const seats = id => { const e = form.get(id), out = []; for (const k of kids.get(id) ?? []) { const c = form.get(k), ends = c.path ? [L(c.from).includes(id) || L(c.needs).includes(id) ? c.path[0] : null, L(c.to).includes(id) ? c.path.at(-1) : null].filter(Boolean) : c.joints && Object.keys(c.joints).length ? Object.values(c.joints) : [c.at]; let b = null; for (const p of ends) if (p) { const s = along(e.path, p); if (s.off < .075 /* one that joins in a bend lies off the corner */ && (!b || s.off < b.off)) b = {...s, id: k}; } if (b) out.push(b); } return out; };
const below = id => { const out = new Set([id]), todo = [id]; while (todo.length) for (const k of kids.get(todo.pop()) ?? []) if (!out.has(k) && L(form.get(k).from).some(f => out.has(f))) { out.add(k); todo.push(k); } return out; };
const drainsTo = id => { const out = new Set([id]), todo = [id]; while (todo.length) { const n = todo.pop(); for (const k of kids.get(n) ?? []) if (!out.has(k) && L(form.get(k).to).includes(n)) { out.add(k); todo.push(k); } } return out; }; // all that runs into it
const slim = P => P.filter((p, i) => { if (!i || i === P.length - 1) return true; const a = P[i - 1], b = P[i + 1], u = dist(a, p), v = dist(p, b); return u > .004 && (v < 1e-6 || [0, 1, 2].reduce((s, k) => s + (p[k] - a[k]) * (b[k] - p[k]), 0) / u / v < .99995); });
const decksNear = p => { const i = DECKS.findLastIndex(d => deckZ(d, p[0]) < p[2] + .03); return new Set([i - 1, i, i + 1].map(k => 'deck ' + DECKS[k])); };
const free = (list, id, but) => list.filter(s => s.id !== id && s.fit !== but);

// A riser or branch that nobody takes water from at its end stops at the last that does.
function trim(id) {
  const e = raw.get(id); if (!e?.path || inWaste.has(id) || foreign.has(id) || !serviceOf(id) || L(e.to).length || e.tap || /^(?:fresh|salt)\/(?:cold|hot)\/(?:m\d|main|wing|c-|b-)/.test(id)) return;
  const all_ = [...kids.get(id) ?? []], s = seats(id).sort((a, b) => b.m - a.m), up = L(e.from);
  if (!all_.length) { link(form.get(id), false); lift(id); form.delete(id); raw.delete(id); F.entries.splice(F.entries.indexOf(e), 1); count('removed'); up.forEach(trim); return; }
  if (s.length !== all_.length) return; const last = s[0], P = e.path, l = P.slice(1).reduce((n, p, i) => n + dist(P[i], p), 0); if (l - last.m < .009) return;
  const q = [...P.slice(0, last.i), last.q.map(r4)]; if (last.m >= .06 &&!(q.length > 2 && dist(q.at(-1), q.at(-2)) < (e.bend ?? e.size) * 1.02) && change([id], () => { e.path = q; })) { count('trimmed'); return; }
  // It would end in a bend: with only one left on it, the two are one run.
  const c = all_.length === 1 && raw.get(all_[0]); if (!c?.path || inWaste.has(c.id) || !L(c.from).includes(id)) return; const back = R => R.some((p, i) => i && i < R.length - 1 && [0, 1, 2].reduce((n, k) => n + (p[k] - R[i - 1][k]) * (R[i + 1][k] - p[k]), 0) < -.1 * dist(p, R[i - 1]) * dist(p, R[i + 1])); why('  one run:', id, c.id, back([...P.slice(0, last.i), ...c.path]));
  for (const R of [[...P.slice(0, last.i), ...c.path], [...P.slice(0, last.i), ...c.path.slice(1)]].map(slim)) if (leaving = id, !back(R) && change([c.id], () => { c.path = R.map(p => p.map(r4)); c.from = Array.isArray(c.from) ? up : up[0]; })) { leaving = null; count('made one'); trim(id); return; }
  leaving = null;
}

// --- supply -----------------------------------------------------------------------------------------
function supply(id, k, again = false) { // `again`: though it is joined, for its way is no good
  const {J, s, z, t} = sites.get(id), run = `${k}/to/${id}`, e = raw.get(run), tap = raw.get('fresh/tap/' + id), j = J?.[KEY[k]]; if (!e?.path || !j || !tap?.joints?.[KEY[k]] || !again && e.tap && dist(e.path.at(-1), j) < .011) return null;
  const S = j.map(r4), r = e.size / 2, bend = e.bend || e.size * 1.05, gone = below(run), hang = seats(run).filter(q => q.id !== tap.id), from = L(e.from), first = /^bath/.test(t.prop) ? [0, 1, 2, 3, 4, 5] : [5, 0, 1, 2, 3, 4], body = /^bath/.test(t.prop) ? [] : [boxAt(t, z, /^wc/.test(t.prop) ? [.12, .62, .19, 0, .43] : [0, BODY[t.prop][0], BODY[t.prop][1], S[2] - z + .07, BODY[t.prop][2]])];
  const solids = [...free(near(S, far + .2, 3, 3.3), run, id), ...body]; if (/^bath/.test(t.prop)) solids.push(s);
  let goals = hang.length ? straights(e, Math.max(...hang.map(h => h.m)) + .09, 1e9, 'back') : [...form.values()].filter(o => o.path && o.by === 'plumbing-fresh' && serviceOf(o.id) === k && !gone.has(o.id) && o.size >= e.size * .75 && o.path.some((p, i) => i && [0, 1].every(n => Math.min(p[n], o.path[i - 1][n]) < S[n] + far + .2 && Math.max(p[n], o.path[i - 1][n]) > S[n] - far - .2))).flatMap(o => straights(o));
  for (let n = 0; n < 4 && goals.length; n++) {
    const got = lead({S, goals, self: run, r, bend, solids, first, names: decksNear([S[0], S[1], z]), room: far, high: 2.6, deep: 3, most: 12500 * far}); if (!got) { why('  no way', run, goals.length); return false; }
    const back = [...got.path].reverse(), self = got.id === run, at = self ? along(e.path, got.at) : null, path = slim(self ? [...e.path.slice(0, at.i), ...back] : back).map(p => p.map(r4)), drain = W.things.find(o => o.id === id || o.id === `waste/tap/${id}/trap`), ids = [run, tap.id, ...drain?.joints?.tap ? [drain.id] : []];
    if (change(ids, () => { e.path = path; if (!self) e.from = Array.isArray(e.from) ? [got.id] : got.id; delete e.fitting; e.laid = 'sanitary'; e.led = true; e.tap = true; tap.joints = {...tap.joints, [KEY[k]]: S}; tap.at = Object.values(tap.joints)[0]; if (drain?.joints?.tap) drain.joints = {...drain.joints, tap: tap.at}; })) { if (!self) from.forEach(trim); return true; }
    goals = goals.filter(g => g.id !== got.id || [0, 1, 2].some(q => Math.abs((g.a[q] + g.b[q]) / 2 - got.at[q]) > Math.abs(g.a[q] - g.b[q]) / 2 + .02)); // another place
  }
  return false;
}
// The run to a fitting that others take their water from on its way cannot leave its old line. It is made
// two: what serves the others stays where it lies, as `<service>/on/<fitting>`, and the fitting has a branch of its own.
const cut = (e, id, path) => { const n = structuredClone(e); for (const k of ['was', 'tap', 'laid', 'led', 'fitting', 'by']) delete n[k]; n.id = id; n.path = path.map(p => p.map(r4)); return n; };
const renamed = (e, a, b) => { for (const k of ['from', 'to', 'needs']) if (e[k]) e[k] = Array.isArray(e[k]) ? e[k].map(v => v === a ? b : v) : e[k] === a ? b : e[k]; if (e.fitting) e.fitting = L(e.fitting).map(v => v.with === a ? {...v, with: b} : v); };
function shared(id, k, again = false) {
  const {J, s, z, t} = sites.get(id), run = `${k}/to/${id}`, e = raw.get(run), tap = raw.get('fresh/tap/' + id), nid = `${k}/on/${id}`, j = J?.[KEY[k]]; if (!e?.path || !j || !tap?.joints?.[KEY[k]] || foreign.has(run) || raw.has(nid) || !again && e.tap && dist(e.path.at(-1), j) < .011) return null;
  const hang = seats(run).filter(q => q.id !== tap.id), names = [...kids.get(run) ?? []].filter(q => q !== tap.id); if (!hang.length || hang.length !== names.length || names.some(q => !raw.has(q))) return false; const last = hang.reduce((a, b) => b.m > a.m ? b : a), P = e.path, trunk = [...P.slice(0, last.i), last.q]; if (trunk.length > 2 && dist(trunk.at(-2), last.q) < (e.bend || e.size) * 1.02 || last.m < .06) return false;
  const born = cut(e, nid, slim(trunk)), S = j.map(r4), r = e.size / 2, bend = e.bend || e.size * 1.05, nf = {by: 'plumbing-fresh', ...born}, w = work(nf), mine = [...bitsOf(w), ...flangeBits(w)]; for (const q of mine) q.id = nid;
  const bath = /^bath/.test(t.prop), body = bath ? [s] : [boxAt(t, z, /^wc/.test(t.prop) ? [.12, .62, .19, 0, .43] : [0, BODY[t.prop][0], BODY[t.prop][1], S[2] - z + .07, BODY[t.prop][2]])], solids = [...free(near(S, far + .2, 3, 3.3), run, id), ...mine, ...body];
  let goals = [...straights(nf), ...[...form.values()].filter(o => o.path && o.id !== run && o.by === 'plumbing-fresh' && serviceOf(o.id) === k && o.size >= e.size * .75 && o.path.some((p, i) => i && [0, 1].every(n => Math.min(p[n], o.path[i - 1][n]) < S[n] + far + .2 && Math.max(p[n], o.path[i - 1][n]) > S[n] - far - .2))).flatMap(o => straights(o))];
  for (let n = 0; n < 4 && goals.length; n++) {
    const got = lead({S, goals, r, bend, solids, first: bath ? [0, 1, 2, 3, 4, 5] : [5, 0, 1, 2, 3, 4], names: decksNear([S[0], S[1], z]), room: far, high: 2.6, deep: 3, most: 12500 * far}); if (!got) { why('  no way, shared', run, goals.length); return false; }
    const path = [...got.path].reverse(), drain = W.things.find(o => o.id === id || o.id === `waste/tap/${id}/trap`), ids = [run, tap.id, ...drain?.joints?.tap ? [drain.id] : [], ...names];
    if (change([...new Set(ids)], () => { for (const q of names) renamed(raw.get(q), run, nid); e.path = path; e.from = Array.isArray(e.from) ? [got.id] : got.id; delete e.fitting; e.laid = 'sanitary'; e.led = true; e.tap = true; tap.joints = {...tap.joints, [KEY[k]]: S}; tap.at = Object.values(tap.joints)[0]; if (drain?.joints?.tap) drain.joints = {...drain.joints, tap: tap.at}; }, born, e)) { count('made two'); return true; }
    goals = goals.filter(g => g.id !== got.id || [0, 1, 2].some(q => Math.abs((g.a[q] + g.b[q]) / 2 - got.at[q]) > Math.abs(g.a[q] - g.b[q]) / 2 + .02));
  }
  return false;
}
// The place of the water of a closet or bath in the list of its waste.
const seatTap = () => { for (const f of W.things) { const id = f.id.replace(/^waste\/tap\/(.+)\/trap$/, '$1'), e = raw.get('fresh/tap/' + id); if (e?.at && f.joints?.tap && sites.has(id)) { keep(f); f.joints = {...f.joints, tap: e.at}; } } };

// --- waste -------------------------------------------------------------------------------------------
const wasteOf = id => [raw.get(`waste/${id.replaceAll('/', '.')}`), raw.get('waste/tap/' + id)].find(e => e?.path);
// The vent of a waste goes with it: from the foot of its upright pipe to the new way.
function ventTo(v, f, path, solids) {
  const P = v.path, k = P.findIndex((p, i) => i && Math.abs(p[2] - P[i - 1][2]) > .5 && Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) < .06), g = form.get(v.id); if (k < 1 || P[k][2] < P[k - 1][2]) return null;
  const a = P[k - 1], b = P[k], nf = {...f, path}, w = work(nf), mine = [...bitsOf(w), ...flangeBits(w)], bend = Array.isArray(g.bend) ? Math.max(...g.bend) : g.bend || g.size; for (const q of mine) q.id = f.id;
  for (const up of [.12, .25, .45, .8]) { const q = up / (b[2] - a[2]), S = a.map((c, n) => r4(c + (b[n] - c) * q)), got = lead({S, goals: straights(nf), r: g.size / 2, bend, solids: [...solids.filter(o => o.id !== v.id), ...mine], first: [0, 1, 2, 3, 5], names: decksNear(S), room: 1.6, high: .3, deep: 1.4, most: 20000}); if (got) return slim([...[...got.path].reverse(), ...P.slice(k)]).map(p => p.map(r4)); }
  return null;
}
function waste(id, two = false) {
  const {J, t} = sites.get(id), e = wasteOf(id), j = J?.waste; if (!e || !j || e.laid === 'sanitary' && Math.hypot(e.path[0][0] - j[0], e.path[0][1] - j[1]) < .011) return null; const f = form.get(e.id), z = r4(sites.get(id).z), S = [r4(j[0]), r4(j[1]), z], thing = raw.get(L(e.from)[0]), fall = (f.fall ?? .02) * 1.06; if (typeof f.fall !== 'number') return null;
  const r = f.size / 2, bend = f.bend || f.size, into = two ? new Set([e.id]) : drainsTo(e.id), all_ = seats(e.id).filter(q => q.id !== thing?.id), vents = all_.filter(q => /^waste\/vent\//.test(q.id) && L(raw.get(q.id)?.from).includes(e.id)), hang = all_.filter(q => !vents.includes(q)), stop = hang.length ? Math.min(...hang.map(h => h.m)) - .09 : 1e9, solids = free(near(S, 3.2, .3, 2), e.id, id);
  const [deep, half] = BODY[t.prop], under = (x, y) => { const c = Math.cos(t.turn), q = Math.sin(t.turn), a = x - t.at[0], b = y - t.at[1], u = a * c + b * q; return u > -.05 && u < deep + .03 && Math.abs(b * c - a * q) < half + .08; };
  // `two`: what others bring to it further on stays where it lies, as a run of its own, and this one has another way.
  if (two && hang.length) { const m = Math.min(...hang.map(h => h.m)); for (const v of vents.splice(0)) (v.m > m ? hang : vents).push(v); } // a vent beyond the first of them stays with them
  let born = null; const nid = `waste/on/${id.replaceAll('/', '.')}`, names = hang.map(q => q.id); if (two) {
    if (!hang.length || foreign.has(e.id) || raw.has(nid) || [...kids.get(e.id) ?? []].length !== all_.length + (thing && L(thing.to).includes(e.id) ? 1 : 0) || names.some(q => !raw.has(q))) { why('  not to be made two', e.id, hang.length, foreign.has(e.id), all_.length, [...kids.get(e.id) ?? []].filter(k => !all_.some(a => a.id === k)).join()); return false; }
    const h = hang.reduce((a, b) => b.m < a.m ? b : a), P = e.path; if (!L(form.get(h.id).to).includes(e.id)) { why('  first on it is no drain', e.id, h.id); return false; } const rest = P.slice(h.i); if (dist(h.q, rest[0]) < bend * 1.02 && rest.length > 1) { why('  first on it is in a bend', e.id, h.id, dist(h.q, rest[0])); return false; } born = cut(e, nid, slim([h.q, ...rest])); born.from = [h.id]; const nf = {...f, ...born, size: f.size, fall: f.fall}, w = work(nf); for (const q of [...bitsOf(w), ...flangeBits(w)]) { q.id = nid; solids.push(q); }
  }
  let goals = [...two ? straights({...f, path: born.path, id: nid}) : straights(f, .1, stop, 'on'), ...hang.length && !two ? [] :[...form.values()].filter(o => o.path && o.by === 'plumbing-waste' && typeof o.fall === 'number' && !o.outlet && !into.has(o.id) && o.size >= f.size - .001 && o.path.some((p, i) => i && [0, 1].every(n => Math.min(p[n], o.path[i - 1][n]) < S[n] + 3 && Math.max(p[n], o.path[i - 1][n]) > S[n] - 3) && Math.min(p[2], o.path[i - 1][2]) < S[2] && Math.max(p[2], o.path[i - 1][2]) > S[2] - 2)).flatMap(o => straights(o))];
  if (!goals.length) why('  nowhere to go', e.id, two);
  for (let n = 0; n < 5 && goals.length; n++) {
    const ask = {goals, self: e.id, r, bend, fall, solids, names: decksNear(S), room: 3, high: 0, deep: 1.7, most: 25000}; let got = lead({S, ...ask, first: [5]}), up = 0;
    if (!got) { up = r4(r + .025); got = lead({S: [S[0], S[1], z + up], ...ask, solids: solids.filter(s => !s.fit), first: [0, 1, 2, 3], under}); } // a beam under the outlet: it turns above the deck, under the fitting
    if (!got) { why('  no way', e.id, goals.length); return !two && hang.length ? waste(id, true) : false; }
    const self = got.id === e.id, at = self ? along(e.path, got.at) : null, path = slim(self ? [...got.path, ...e.path.slice(at.i)] : got.path).map(p => p.map(r4)), air = vents.map(v => { const q = raw.get(v.id), l = along(path, q.path[0]); return l.off < .009 && l.m > .05 ? [q, q.path] : [q, ventTo(q, f, path, solids)]; }), ids = [e.id, ...thing ? [thing.id] : [], ...vents.map(v => v.id), ...two ? names : []];
    if (air.some(v => !v[1])) why('  its vent finds no way', e.id);
    else if (change(ids, () => { for (const [q, p] of air) q.path = p; if (two) { for (const q of names) renamed(raw.get(q), e.id, nid); const h = raw.get(born.from[0]); h.path = [...h.path.slice(0, -1), born.path[0]]; } /* the first of them now begins the run */ e.path = path; if (!self) e.to = Array.isArray(e.to) ? [got.id] : got.id; delete e.fitting; e.laid = 'sanitary'; e.led = true; if (thing) { thing.at = path[0]; thing.joints = {...thing.joints, drain: path[0]}; } }, born, e)) { if (air.length) count('vents'); if (two) count('wastes made two'); if (up) count('above the deck'); return true; }
    goals = goals.filter(g => g.id !== got.id || [0, 1, 2].some(q => Math.abs((g.a[q] + g.b[q]) / 2 - got.at[q]) > Math.abs(g.a[q] - g.b[q]) / 2 + .02));
  }
  return !two && hang.length ? waste(id, true) : false;
}

// --- detours ------------------------------------------------------------------------------------------
// The upright legs of the small pipes that go through a fitting: [{id, fit, x: metres along where it enters and leaves}].
const OWN = new Set([...FIRST, ...SECOND, ...Object.keys(third())]); // cabins with a maker of their own, who sets the stand elsewhere than sanitary.mjs would
function pierced() {
  const out = []; for (const {i, t, z} of sites.values()) {
    if (OWN.has(t.R.id)) continue;
    const [deep, half, high] = BODY[t.prop], c = Math.cos(t.turn), s = Math.sin(t.turn), seen = new Set();
    for (const o of near([t.at[0] + c * deep / 2, t.at[1] + s * deep / 2, z + .3], 1.1, .5, .3)) { if (!o.id || seen.has(o.id) || !raw.get(o.id)?.path || o.id.endsWith('/to/' + i.id)) continue; seen.add(o.id); const P = raw.get(o.id).path;
      for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], dx = a[0] - t.at[0], dy = a[1] - t.at[1], x = dx * c + dy * s, y = -dx * s + dy * c, lo = Math.min(a[2], b[2]), hi = Math.max(a[2], b[2]); if (hi - lo > .6 && Math.hypot(a[0] - b[0], a[1] - b[1]) < .05 && x > (/^bath/.test(t.prop) ? 0 : .02) && x < deep && Math.abs(y) < half && lo < z + high - .15 && hi > z + high + .05) out.push({id: o.id, fit: i.id, k, z, high}); } }
  } return out;
}
// A branch `id` of the run f, when f gets the way `path`: led to it anew from its own first corner, or from the second.
function reseat(id, f, path, others) {
  const g = form.get(id), into = L(g.to).includes(f.id), P = into ? [...g.path].reverse() : g.path, bend = Array.isArray(g.bend) ? Math.max(...g.bend) : g.bend || g.size, bits = (e, line) => { const w = work({...e, path: line}), l = [...bitsOf(w), ...flangeBits(w)]; for (const q of l) q.id = e.id; return l; }, mine = [...bits(f, path), ...others.flatMap(([q, p]) => bits(form.get(q), p))], skip = new Set([f.id, id, ...others.map(o => o[0])]);
  for (const [i, t] of [[1, .5], [1, 1], [2, .5], [2, 1]]) {
    if (i >= P.length || t === 1 && i === P.length - 1) continue; const a = P[i - 1], b = P[i], l = dist(a, b); if (t < 1 && l < bend * 4.2) continue; const S = a.map((v, n) => r4(v + (b[n] - v) * t)), on = t < 1 ? b : P[i + 1], ahead = on.map((v, n) => v - S[n]), big = [0, 1, 2].reduce((m, n) => Math.abs(ahead[n]) > Math.abs(ahead[m]) ? n : m), along_ = big * 2 + (ahead[big] > 0 ? 1 : 0); // straight on, away from what follows
    const got = lead({S, goals: straights({...f, path}), r: g.size / 2, bend, fall: into && typeof g.fall === 'number' ? g.fall * 1.06 : null, solids: [...near(S, 1.8, 1, 2).filter(o => !skip.has(o.id)), ...mine], first: [along_], names: decksNear(S), room: 1.6, high: .8, deep: 1.6, most: 15000}); if (!got) continue;
    const line = slim([...[...got.path].reverse(), ...P.slice(t < 1 ? i : i + 1)]).map(p => p.map(r4)); return into ? line.reverse() : line;
  }
  return null;
}
function detour({id, fit, k, z, high}) {
  const e = raw.get(id), f = form.get(id); if (!e || typeof f.size !== 'number') return null; const P = e.path, a = P[k - 1], b = P[k], down = a[2] > b[2], r = f.size / 2, bend = Array.isArray(f.bend) ? Math.max(...f.bend) : f.bend || f.size, top = Math.max(a[2], b[2]), low = Math.min(a[2], b[2]), x = a[0], y = a[1];
  const hang = seats(id), l0 = P.slice(1, k).reduce((n, p, i) => n + dist(P[i], p), 0), mAt = h => l0 + Math.abs(a[2] - h);
  for (const h of [z + 2.25, z + 2.05, z + 1.7, z + 1.3, z + high + .25]) {
    if (h > top - (down ? k > 1 : k < P.length - 1) * bend * 2.06 - .02) continue; const S = [x, y, r4(h)], goals = [{id, r, a: [x, y, low + (k > 1 && !down || down && k < P.length - 1 ? bend * 2.06 : .03)], b: [x, y, z - .12]}].filter(g => g.b[2] - g.a[2] > .1); { const g = goals[0]; if (g) for (const q of hang) if (Math.abs(q.q[0] - x) < .03 && Math.abs(q.q[1] - y) < .03 && q.q[2] > g.a[2] - .05 && q.q[2] < z + high) g.a[2] = q.q[2] + .09; if (g && g.b[2] - g.a[2] < .1) goals.pop(); } /* over what others bring there */ if (down && k < P.length - 1) goals.push(...straights(f, mAt(low) + bend, mAt(low) + 2.5)); if (!down && k > 1) goals.push(...straights(f, Math.max(0, mAt(low) - 2.5), mAt(low) - bend)); if (!goals.length) return false;
    const solids = near(S, 1.6, .3, 3.6).filter(s => s.id !== id), got = lead({S, goals, self: id, r, bend, fall: typeof f.fall === 'number' ? f.fall * 1.06 : null, solids, first: [0, 1, 2, 3, 5], names: decksNear([x, y, z]), room: 1.5, high: .05, deep: h - z + 1.2, most: 25000, knee: true}); if (!got) continue;
    const at = along(P, got.at), m = [mAt(h), at.m].sort((p, q) => p - q), lost = hang.filter(q => q.m > m[0] - .03 && q.m < m[1] + .03);
    const way = down ? got.path : [...got.path].reverse(), path = slim(down ? [...P.slice(0, k), ...way, ...P.slice(at.i)] : [...P.slice(0, at.i), ...way, ...P.slice(k)]).map(p => p.map(r4));
    // What others join to it on the way that is given up comes to the new one.
    const moved = []; for (const q of lost) { const p = raw.get(q.id)?.path && !foreign.has(q.id) && moved.length < 5 ? reseat(q.id, f, path, moved) : null; if (!p) { why('  others take from it there', id, q.id); break; } moved.push([q.id, p]); } if (moved.length < lost.length) continue;
    if (change([id, ...moved.map(v => v[0])], () => { e.path = path; e.led = true; for (const [q, p] of moved) raw.get(q).path = p; })) return true;
  }
  return false;
}

// --- all of them ----------------------------------------------------------------------------------------
const first = /observed-bath-1\/|cabin-b-54|beside-unnumbered-port|sixth-officer/, want = process.env.ROOMS ? new RegExp(process.env.ROOMS) : /./, ids = [...sites.keys()].filter(id => sites.get(id).J && want.test(id)).sort((a, b) => first.test(b) - first.test(a)); let t0 = Date.now();
const start = pierced().length; console.log(ids.length, 'fittings;', start, 'legs through fittings');
for (let turn = 1; turn < 5; turn++) {
  const n = {supply: 0, waste: 0, detour: 0}, left = {supply: 0, waste: 0, detour: 0}, say = (k, v) => { if (v === true) n[k]++; else if (v === false) left[k]++; };
  far = turn > 1 || process.env.FIRST ? 3.6 : 2; if (process.env.FIRST) for (const id of ids) say('supply', supply(id, process.env.FIRST)); for (const id of ids) say('waste', waste(id));
  for (const id of ids) for (const k of Object.keys(KEY).sort((a, b) => (b === process.env.FIRST) - (a === process.env.FIRST))) { const got = supply(id, k); say('supply', got === false ? shared(id, k) ?? false : got); }
  for (const p of pierced()) if (want.test(p.fit) && form.get(p.id) && raw.get(p.id).path[p.k]) say('detour', detour(p));
  console.log(`turn ${turn}, ${((Date.now() - t0) / 1000).toFixed(0)} s: laid`, JSON.stringify(n), 'left', JSON.stringify(left), JSON.stringify(told)); if (!n.supply && !n.waste && !n.detour) break;
}
for (const e of [...F.entries]) if (e.path && raw.has(e.id) && !e.tap && serviceOf(e.id) && [...judge([e.id])].some(q => q.startsWith(`${e.id}: its end`))) trim(e.id);
// Two of these lists that lie in each other. First the one rack that can not be made wider.
// The cold salt main of lane M3 aft hangs between two hot ones with .27 from the one to the other, and its flanges
// want .29; a pillar on the one side and the gear of a hand door on the other leave no more. So it hangs .06 lower
// than they do, except at the three places where the hot salt main dips under it.
{
  const id = 'salt/cold/m3a', pair = 'salt/cold/m3a|salt/hot/m3a', c = clashes([...form.values()], {only: new Set([id, 'salt/hot/m3a'])}).find(c => `${c.a}|${c.b}` === pair);
  if (c) { cured = {pair, at: [c.at]}; const old = raw.get(id).path, up = (p, i, l) => p[0] < 76 && [l[i - 1], l[i + 1]].some(o => o && Math.abs(o[0] - p[0]) < .001), P = old.filter((p, i, l) => !up(p, i, l)), aft = p => p[0] < 76.4 && p[1] < 5, dips = [[63.3, 64.5], [44.2, 45.4], [27.5, 29]], dip = x => dips.some(([a, b]) => x > a && x < b), Q = [];
    P.forEach((p, i) => { const o = P[i - 1]; if (i && aft(p) && aft(o) && o[0] - p[0] > 1.5) for (const x of [29.35, 28.95, 27.55, 27.15]) if (x < o[0] - .1 && x > p[0] + .1) Q.push([x, p[1], r4(o[2] + (p[2] - o[2]) * (o[0] - x) / (o[0] - p[0]))]); Q.push(p); });
    const kids_ = [...kids.get(id)].filter(k => raw.has(k) && raw.get(k).path && L(form.get(k).from).includes(id) && raw.get(k).path[0][0] < 76 && aft(raw.get(k).path[0])); // each goes up from it: its first leg grows
    for (const y of [4.336, 4.34, 4.33, 4.345]) { const way = Q.map(p => !aft(p) ? p : [p[0], y, p[2] > 16.2 && p[0] > 76 || dip(p[0]) ? p[2] : r4(p[2] - .06)]);
      if (change([id, ...kids_], () => { raw.get(id).path = way; for (const k of kids_) { const K = aside(raw.get(k).path, 0, 1, y - raw.get(k).path[0][1]); K[0] = along(way, K[0]).q.map(r4); K[1] = Math.abs(K[1][0] - K[0][0]) < .06 ? [K[0][0], K[1][1], K[1][2]] : K[1]; if (K[2] && Math.abs(K[2][0] - K[1][0]) < .06) K[2] = [K[1][0], K[2][1], K[2][2]]; raw.get(k).path = K; } })) { console.log('  hung lower:', id, y); break; } } }
}
// The others: the flange farther along, the rack wider, apart by the mender of runs-steel.mjs, or one round the other.
const given = new Set(), places = new Map(); for (let go = 0; go < 8; go++) for (const c of clashes([...form.values()])) {
  const pair = `${c.a}|${c.b}`; if (!raw.has(c.a) || !raw.has(c.b) || given.has(pair) || !pairs([c.a, c.b]).has(pair)) continue; places.set(pair, [...places.get(pair) ?? [], c.at]); cured = {pair, at: places.get(pair)}; // a place once cleared is not opened again
 if (slide(c)) { console.log('  flange set farther along:', c.a, c.b); continue; }
 if (widen(c)) { console.log('  rack made wider:', c.a, c.b, c.at.map(v => v.toFixed(1)).join(' ')); continue; } const list = structuredClone([...form.values()]), was = new Map(list.map(e => [e.id, JSON.stringify([e.path, e.at])])); clearSteel(list, {only: e => e.id === c.a || e.id === c.b, runs: true, budget: 25000});
  const moved = list.filter(e => JSON.stringify([e.path, e.at]) !== was.get(e.id)), ok = moved.length && moved.every(e => raw.has(e.id)) && change(moved.map(e => e.id), () => { for (const e of moved) { const o = raw.get(e.id); if (e.path) { o.path = e.path; if (e.bend !== undefined) o.bend = e.bend; } else o.at = e.at; } }); const way = ok ? '  apart:' : slide(c) ? '  flange set farther along:' : past(c) ? '  one goes round:' : '  still in each other:'; if (/still/.test(way)) given.add(pair); console.log(way, c.a, c.b);
}
// The cause of most: the salt pipes have flanges, .18 across, and stand in one rack with pipes that have none, at a
// pitch that leaves room for the pipe only. One moves by what is wanting, whoever is then in its way moves on with it,
// and each branch grows or shortens by as much. `aside` moves the stretch of P round its point i that lies at one k.
function aside(P, i, k, s) { let a = i, b = i; while (a > 0 && Math.abs(P[a - 1][k] - P[i][k]) < .03) a--; while (b < P.length - 1 && Math.abs(P[b + 1][k] - P[i][k]) < .03) b++; return P.map((p, n) => n < a || n > b ? p : p.map((v, m) => m === k ? r4(v + s) : v)); }
// Where the two only come near each other for a short way, at a bend or a crossing, the joint of the pipe goes there
// a little farther along or back, as a fitter would cut the length. The places are then given one by one (`at`).
function slide(c) {
  const A = [c.a, c.b].map(id => work(form.get(id))), set = [c.a, c.b].map((id, n) => { const f = form.get(id).flange, w = A[n], o = A[1 - n].line, other = form.get([c.b, c.a][n]).size / 2; if (!f) return null; let any = false;
    const free = m => { const q = pointAt(w, m); return along(o, q.p).off > f.d / 2 + other + .004; }, at = w.flanges.map(g => { if (free(g.at)) return r4(g.at); for (let s = .06; s < 1.9; s += .06) for (const m of [g.at + s, g.at - s]) if (m > .1 && m < w.length - .1 && free(m) && w.flanges.every(h => h === g || Math.abs(h.at - m) > .5)) { any = true; return r4(m); } return r4(g.at); }).sort((a, b) => a - b);
    return any ? at : null; });
  if (!set.some(Boolean)) return false; cured.whole = true;
  const ok = change([c.a, c.b].filter((_, n) => set[n]), () => [c.a, c.b].forEach((id, n) => { if (set[n]) raw.get(id).flange = {...raw.get(id).flange, at: set[n]}; })); cured.whole = false; return ok;
}
// The ways of the stretches `run` ([id, point]) moved by s along k, and of all that is joined to them.
function carry(run, k, s) {
  const ways = new Map(), move = (id, i) => { const P = raw.get(id).path, Q = aside(P, i, k, s); ways.set(id, Q); for (const q of seats(id)) { const g = form.get(q.id); if (ways.has(q.id) || !g?.path || !raw.has(q.id)) continue; const end = L(g.to).includes(id) ? g.path.length - 1 : 0; if (along(P, g.path[end]).off < .012 && along(Q, g.path[end]).off > .006) move(q.id, end); }
    const up = [...L(form.get(id).from), ...L(form.get(id).to)]; for (const end of [0, P.length - 1]) if (Q[end].some((v, m) => Math.abs(v - P[end][m]) > .006)) for (const o of up) { const O = raw.get(o)?.path; if (!O || ways.has(o)) continue; const l = along(O, P[end]), n = along(O, Q[end]), next = Q[end ? end - 1 : 1]; if (n.off > .006 && n.off < .06 && [0, 1].every(m => Math.abs(next[m] - Q[end][m]) < .001)) Q[end] = n.q.map(r4); /* a main that falls: the upright on it is a little longer or shorter */ else if (l.off < .06 && n.off > .006) move(o, l.i); } }; // and what it starts from or ends on
  for (const [id, i] of run) if (!ways.has(id)) move(id, i); return ways;
}
const folded = (P, Q) => P.some((p, i) => i && [0, 1, 2].some(m => Math.abs(p[m] - P[i - 1][m]) > .03 && (p[m] - P[i - 1][m]) * (Q[i][m] - Q[i - 1][m]) < 0)); // a leg that would run back the other way
function widen(c) {
  for (const id of [c.a, c.b]) for (const k of [0, 1, 2]) for (const s of [.015, -.015, .025, -.025, .035, -.035, .05, -.05, .07, -.07]) {
    const l = along(raw.get(id).path, c.at); if (Math.abs(raw.get(id).path[l.i][k] - raw.get(id).path[l.i - 1][k]) > .03) continue; let run = [[id, l.i]];
    for (let n = 0; n < 6; n++) {
      const ways = carry(run, k, s); if (ways.size > 160) break; reason = '';
      if (change([...ways.keys()], () => { for (const [id, Q] of ways) raw.get(id).path = Q; })) return true;
      const pair = /^([^ |]+)\|([^ |]+)$/.exec(reason); if (!pair || reason === cured.pair) break; const next = [pair[1], pair[2]].filter(q => !ways.has(q)); if (next.length !== 1 || !raw.has(next[0]) || !raw.get(next[0]).path) break; const from = ways.has(pair[1]) ? pair[1] : pair[2], P = raw.get(next[0]).path; let best = {d: 9};
      for (let i = 1; i < P.length; i++) for (let j = 1; j < ways.get(from).length; j++) { const Q = ways.get(from); if (Math.abs(P[i][k] - P[i - 1][k]) > .03) continue; const lo = [0, 1, 2].map(m => Math.max(Math.min(P[i][m], P[i - 1][m]), Math.min(Q[j][m], Q[j - 1][m]))), hi = [0, 1, 2].map(m => Math.min(Math.max(P[i][m], P[i - 1][m]), Math.max(Q[j][m], Q[j - 1][m]))), d = Math.hypot(...[0, 1, 2].map(m => Math.max(0, lo[m] - hi[m]))); if (d < best.d) best = {d, i}; }
      if (!best.i) break; run = [...run, [next[0], best.i]];
    }
  }
  return false;
}
// One of the two goes aside with a whole stretch, or steps over, under or beside the other with four bends. What
// branches off there comes to its new way.
function moveTo(id, path) {
  const e = raw.get(id), moved = [], follow = (id, path, deep) => {
    for (const q of seats(id)) { const g = form.get(q.id); if (!g?.path || !raw.has(q.id) || moved.some(m => m[0] === q.id)) continue; const p = L(g.to).includes(id) ? g.path.at(-1) : g.path[0]; if (along(path, p).off < .009 || along(form.get(id).path, p).off > .009) continue; if (moved.length > 60 || !deep) return false; const way = reseat(q.id, {...form.get(id), path}, path, moved); if (!way) return false; moved.push([q.id, way]); if (!follow(q.id, way, deep - 1)) return false; }
    return true; };
  return follow(id, path, 3) && change([id, ...moved.map(v => v[0])], () => { e.path = path; for (const [q, p] of moved) raw.get(q).path = p; });
}
function past(c) {
  for (const id of [c.a, c.b].sort((a, b) => form.get(a).size - form.get(b).size)) {
    const P = raw.get(id).path, l = along(P, c.at); if (l.off > .3) continue;
    for (const by of [.04, .07, .1, .14, .2]) for (const k of [0, 1, 2]) { if (Math.abs(P[l.i][k] - P[l.i - 1][k]) > .03) continue; let i = l.i - 1, j = l.i; while (i > 0 && Math.abs(P[i - 1][k] - P[l.i][k]) < .03) i--; while (j < P.length - 1 && Math.abs(P[j + 1][k] - P[l.i][k]) < .03) j++; for (const s of [by, -by]) if (moveTo(id, P.map((p, n) => n < i || n > j ? p : p.map((v, m) => m === k ? r4(v + s) : v)))) return true; }
  }
  for (const id of [c.a, c.b].sort((a, b) => form.get(a).size - form.get(b).size)) {
    const e = raw.get(id), f = form.get(id), P = e.path, bend = Array.isArray(f.bend) ? Math.max(...f.bend) : f.bend || f.size, l = along(P, c.at); if (l.off > .3) continue; const a = P[l.i - 1], b = P[l.i], u = b.map((v, k) => (v - a[k]) / dist(a, b)), t = dist(a, l.q), whole = dist(a, b), sides = Math.abs(u[2]) > .7 ? [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] : [[0, 0, 1], [0, 0, -1], [-u[1], u[0], 0], [u[1], -u[0], 0]];
    for (const step of [2.08, 2.8, 4]) for (const half of [1.2, 2, 3.5, 6]) for (const w of sides) { const g = bend * step, h = Math.max(bend * half, f.size * 2.2), s = t - h, q = t + h, pre = l.i > 1 ? bend * 2.08 : .06, post = l.i < P.length - 1 ? bend * 2.08 : .06; if (s < pre || q > whole - post) continue; const on = (m, d) => a.map((v, k) => r4(v + u[k] * m + w[k] * d)), path = [...P.slice(0, l.i), on(s, 0), on(s, g), on(q, g), on(q, 0), ...P.slice(l.i)];
      if (moveTo(id, path)) return true; }
  }
  return false;
}
// What is drawn in the swing of a door. A riser goes aside, towards the hinge or past the edge of the leaf, and its
// branches with it; the pipe to a tap is led anew. The door stays.
{
  far = 3.6; const drawn = [...new Set((await stopped()).map(s => s.id))].filter(id => raw.get(id)?.path), bad = id => form.get(id)?.path ? stops(form.get(id).path, form.get(id).size / 2) : [], less = (id, f) => { const n = bad(id).length, old = JSON.stringify(raw.get(id)?.path); return f() && (bad(id).length < n || (why('  still in the swing', id, old), false)); };
  const to = id => /^((?:fresh|salt)\/(?:cold|hot))\/to\/(.+)$/.exec(id), step = id => {
    const e = raw.get(id), P = e.path, up = L(e.from);
    for (const s of bad(id)) { const i = along(P, s.at).i, even = k => P.flatMap((p, n) => [n - 1, n + 1].some(m => P[m] && Math.abs(P[m][k] - P[i][k]) < .03) && Math.abs(p[k] - P[i][k]) > .03 ? [p[k] - P[i][k]] : []); // so far that it lies in one line with the leg before or after it
      const by = [...Array(14)].flatMap((_, n) => [(n + 1) * .05, -(n + 1) * .05]); for (const go of by) for (const k of [0, 1]) for (const w of go === by[0] ? [...even(k), go] : [go]) { if (Math.abs(P[i][k] - P[i - 1][k]) > .03) continue; const Q = slim(aside(P, i, k, w)); if (!stops(Q, form.get(id).size / 2).some(q => q.leaf === s.leaf) && (moveTo(id, Q) || carried(id, i, k, w))) { up.forEach(trim); return true; } } }
    return false; };
  const carried = (id, i, k, w) => { const ways = carry([[id, i]], k, w); return ways.size < 40 && ![...ways].some(([q, Q]) => folded(raw.get(q).path, Q)) && change([...ways.keys()], () => { for (const [q, Q] of ways) raw.get(q).path = slim(Q); }); };
  for (let go = 0; go < 3; go++) for (const id of drawn.sort((a, b) => !!to(a) - !!to(b))) { if (!bad(id).length) continue; const m = to(id), ok = m && sites.has(m[2]) ? less(id, () => supply(m[2], m[1], true) || shared(m[2], m[1], true)) || step(id) : step(id); console.log(ok ? '  out of the swing:' : '  still in the swing:', id, ok ? '' : reason); }
}
seatTap(); console.log(pierced().length, 'legs through fittings now');
const put = (name, j, lists) => writeFileSync(file(name), '{\n' + Object.keys(j).map(k => `${JSON.stringify(k)}: ` + (lists.includes(k) ? '[\n' + j[k].map(e => JSON.stringify(e)).join(',\n') + '\n]' : JSON.stringify(j[k]))).join(',\n') + '\n}\n');
put('plumbing-fresh.json', F, ['entries']); put('plumbing-waste.json', W, ['outlets', 'things', 'runs']);
