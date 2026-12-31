// Lays the wires of the cabins: from each bell push to an indicator board and its battery, from
// each heater to a distribution box and a feeder of the dynamos, from each switch to the lamp
// box of its passage. Writes crew/runs/electrical-cabins.json, one of the LISTS of
// ship/networks.mjs.
//
//   node --max-old-space-size=8000 fresh/crew/tools/cabin-wires-runs.mjs [out.json]
//
// Run it again after a change of the cabins, of the plan or of another service; it lays all
// afresh round what lies there. Which rooms have what, and where, is in
// ship/trades/cabin-wires-rule.mjs; how a cable finds its way, in cabin-wires-lanes.mjs.
//
// What the sources say, and what is worked out here:
//   * 1,500 pushes; an indicator for every set of cabins, in the passage (Shipbuilder 1911,
//     p. 305; Mauretania, 950 pushes on 40 indicators, so 24 to one). Sections, places of the
//     boards and all ways: inferred.
//   * Heaters by Prometheus, 520 taking over 5,000 A together, so 9.6 A each (p. 305). The
//     feeders that carry them are those of electrical.json, with what they have to spare. Where
//     that is too little, cabin-wires-leads.mjs has first added leads up the trunkways, within
//     the 48 cables that leave the feeder board (p. 303).
//   * 1,000 A to the square inch (Urquhart 1892), as in electrical-runs.mjs.
import {readFileSync} from 'node:fs';
import {argv, writeFileSync} from './runs-lock.mjs';
import {deckZ, plan, roomAt, roomOf, stripsAt} from '../../ship/plan.mjs';
import {WALL} from '../../ship/section.mjs';
import {EACH, FLIGHTS, HEATER, bell, up5, wire} from './cabin-wires-sizes.mjs';
import {LISTS, listOf, overFlights} from '../../ship/networks.mjs';
import {passes, stretchOf, work} from '../../ship/systems.mjs';
import {footOver} from '../../ship/overhead.mjs';
import {finishedAt} from '../../ship/finished.mjs';
import {hidden} from '../../ship/frieze.mjs';
import {closedAt, inClosed} from './casings-closed.mjs';
import {bodies, field as steelField, looked} from './steel-cross.mjs';
import {bitsOf, clashes, counts} from './runs-clash.mjs';
import {ORDER, lanes, sheer} from './cabin-wires-lanes.mjs';
import {shape} from '../../ship/trades/lower-kit.mjs';
import {BARE, CABINS, cls, fittings, onWall} from '../../ship/trades/cabin-wires-rule.mjs';

const BOX = 16,FEEDER = 520, ROOMS = 4, SPAN = 32; // SPAN: metres of passage that one board or box serves
const OWN = 'electrical-cabins', OUT = argv[2] ?? new URL(`../runs/${OWN}.json`, import.meta.url), P305 = 'Shipbuilder 1911, p. 305', r4 = v => +v.toFixed(4), hyp = Math.hypot, far = (p, q) => hyp(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...a);

// --- what the rooms have ------------------------------------------------------------------------
// PLACES=file: the places as kept there, for a trial while the trade of a class is being changed;
// with KEEP=1 they are written there first.
const PLACES = process.env.PLACES, kept = PLACES && !process.env.KEEP ? JSON.parse(readFileSync(PLACES, 'utf8')).map(f => ({...f, R: shape(f.id)})) : null, found = kept ?? [...CABINS.keys()].filter(id => !process.env.CLASS || process.env.CLASS.split(',').includes(cls(id))).map(fittings);
if (PLACES && !kept) { writeFileSync(PLACES, JSON.stringify(found.map(({R, ...f}) => f))); say(`${found.length} rooms kept`, [...BARE].map(q => q.join(': ')).join('; ')); process.exit(0); }
const rooms = found.filter(f => f.switch || f.push.length || f.heater), decks = ORDER.filter(d => rooms.some(f => f.R.r.d === d)), with1 = ORDER.filter((d, i) => decks.includes(d) || decks.includes(ORDER[i - 1]) || decks.includes(ORDER[i + 1]));
const others = LISTS.filter(n => n !== OWN).flatMap(n => [...listOf(n).values()]), N = lanes(with1, others.filter(e => /^el\/tray\/cable\/\w+-[ps]-(fore|aft)$/.test(e.id))), byId = new Map(others.map(e => [e.id, e])), out = [], lost = [];
// ADD=list.json: that list stays as it is, and only the fittings it has no wire for are laid (after
// cabin-wires-prune.mjs, or to try once more). A box that did not reach a room is not tried for it again.
const THESE = process.env.ROOMS ? new Set(process.env.ROOMS.split(',')) : null, ADD = process.env.ADD ? JSON.parse(readFileSync(process.env.ADD, 'utf8')) : null, tried = new Map(), dead = new Set(), wired = id => !!ADD && byId.has(id);
if (ADD) { for (const e of ADD.entries) { others.push(e); byId.set(e.id, e); out.push(e); } for (const t of ADD.lost) { const m = t.match(/^switches (at )?(\S+): (?:no way to (\S+))?/); if (m?.[1]) dead.add(m[2]); else if (m?.[3]) (tried.get(m[3]) ?? tried.set(m[3], new Set()).get(m[3])).add(m[2]); } for (const [id, l] of ADD.tried ?? []) for (const b of l) (tried.get(id) ?? tried.set(id, new Set()).get(id)).add(b); for (const id of ADD.dead ?? []) dead.add(id); }
// The number the next board or box of a deck and side gets.
const last = (re, k) => Math.max(0, ...out.map(e => e.id.match(re)).filter(m => m && m[1] + m[2] === k).map(m => +m[3]));
// The line on which a fitting has its wire: in the hollow behind it, or a strip on the face where the wall is steel.
const strips = new Map(), devices = [];
for (const f of rooms) {
  const lay = (kind, k, at, z = null) => {
    const {b, s} = onWall(f.R, at), h = z ?? at[2] - f.R.floor(at[0]), q = b.at(s, 0, -WALL.face), l = b.side ? null : N.near(f.R.r.d, q[0], q[1], q[0], q[1]).find(l => l.kind === 'wall' && N.offOf(l, q) < .035 && Math.abs(l.e[0] * b.e[0] + l.e[1] * b.e[1]) > .99 && N.sOf(l, q) > .02 && N.sOf(l, q) < l.L - .02);
    let line = l; if (!line) { const key = f.id + '/' + b.i; line = strips.get(key) ?? strips.set(key, N.strip(f.R, b)).get(key); }
    devices.push({f, kind, k, at, h, line, q: l ? q : b.at(s, 0, .010)});
  };
  if (f.switch && !wired(`el/switch/${f.id}`)) lay('switch', 0, f.switch.at); f.push.forEach((p, i) => wired(`signal/bell/push/${f.id}-${i + 1}`) || lay('push', i + 1, p.at)); if (f.heater && !wired(`el/heater/${f.id}`)) lay('heater', 0, f.heater.at, .10);
}
N.ready(); say(`${N.lines.length} walls, ${N.cells} cells, ${strips.size} strips on linings, ${devices.length} fittings in ${rooms.length} rooms`);
for (const m of looked()) for (const B of bodies(m)) N.stamp(B.X || B.tri ? B : B); say('steel');
// RELAY=1 with ADD and ROOMS=none: a wire of the list that goes through a casing of engines, turbine or boilers, or hangs
// lower than a casing under the beams takes in a finished place, is laid again between its own two ends.
// One on which others branch stays if it only hangs low; out of a closed opening it is led round between the branches. RELAY=id,id: these.
const deckIn = p => ORDER.filter(d => stripsAt(d, p[0]).length && deckZ(d, p[0]) < p[2] - .3).at(-1), low = e => { const w = work(e); let n = 0; for (const [a, b] of e.open ?? []) for (let s = a; s < b; s += .1) { const p = stretchOf(w, s, Math.min(b, s + .02)).line[0]; if (inSight(p)) n += .1; } return n; };
// In a finished passage a wire lies in the hollow of a wall, behind the frieze or above the panel: ship/frieze.mjs. Anywhere else it is in sight.
function inSight(p) {
  const d = deckIn(p); if (!d || d === 'boat' || !finishedAt(d, p[0], p[1])) return false; let off = Infinity;
  for (const l of N.near(d, p[0] - .3, p[1] - .3, p[0] + .3, p[1] + .3)) if (l.kind === 'wall' || l.kind === 'outside') { const s = N.sOf(l, p); if (s > -.06 && s < l.L + .06) off = Math.min(off, N.offOf(l, p)); }
  return off > .055 && !hidden(d, p, off - .05);
}
const RELAY = new Map(); if (process.env.RELAY && ADD) { const stem = new Set(out.flatMap(e => e.path ? [e.from].flat() : [])), named = process.env.RELAY === '1' ? null : new Set(process.env.RELAY.split(','));
  for (const e of out) { if (!e.path || e.laid !== 'cabins' || e.seen) continue; const shut = named ? [] : inClosed(work(e)).filter(c => c.long > .06), deep = named ? 0 : low(e); if (named ? !named.has(e.id) : !shut.length && deep < .5) continue; if (stem.has(e.id) && !shut.length && !named && !process.env.STEMS /* STEMS=1: these as well, between their branches */) { say(`${e.id} stays, others branch from it; ${shut.length ? 'in ' + shut[0].id : deep.toFixed(1) + ' m low'}`); continue; } RELAY.set(e.id, {shut: +(shut.length > 0), deep}); } say(`${RELAY.size} to be laid again, ${[...RELAY.values()].filter(v => v.shut).length} of them out of a casing`); }
for (const e of others) if (counts(e) && !e.inside && !RELAY.has(e.id)) N.stampRun(work(e)); say('the other services');
// Kept free for pieces of the ventilation that `air` still adds or moves (25 December, 09:13): [x, y, z] from and to.
for (const [a, b] of [[[41, -9, 19.1], [42.7, -3.7, 19.7]], [[41, -9.1, 19.7], [41.9, -8.2, 21.2]], [[159.2, -10.2, 22.1], [159.9, -9.5, 22.35]], [[162.1, -9.8, 22.1], [162.8, -9.5, 22.4]]]) { const y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2; N.stampRun(work({id: 'kept free', sys: 'air', what: 'duct', path: [[a[0], y, z], [b[0], y, z]], size: [b[1] - a[1], b[2] - a[2]], side: [0, 1, 0]})); }
// The steps that bulkheads B and M get on E (ways, #3370, 25 December): kept free .15 m to each side, from E to D.
for (const ring of [[[229.033, -3.26], [227.915, -3.26], [227.915, 9]], [[64.008, 5.24], [65.473, 5.24], [65.473, 8.54], [66.533, 8.54], [66.533, 9.902], [67.3, 9.902], [67.3, 10.91], [64.008, 10.91]]]) for (let i = 1; i < ring.length; i++) { const [a, b] = [ring[i - 1], ring[i]], l = hyp(b[0] - a[0], b[1] - a[1]), lo = deckZ('E', a[0]), hi = deckZ('D', a[0]), z = (lo + hi) / 2; N.stampRun(work({id: 'kept free', sys: 'steel', what: 'plate', path: [[...a, z], [...b, z]], size: [.30, hi - lo], side: [(b[1] - a[1]) / l, (a[0] - b[0]) / l, 0]})); }
const taken = new Set();
for (const d of devices) {
  const s = N.sOf(d.line, d.q); let best = null; for (const ds of [0, 1, -1]) for (const dh of [0, 1, -1, 2, -2, 3, -3]) { const c = N.cellAt(d.line, s + ds * d.line.L / d.line.n, d.h + dh * .03); if (taken.has(c) || N.clear[c] < .012) continue; const v = Math.abs(ds) * 2 + Math.abs(dh); if (!best || v < best.v) best = {c, v}; }
  if (!best) { lost.push(`${d.kind} ${d.f.id}/${d.k}: the wall behind it is not free`); continue; }
  d.cell = best.c; taken.add(best.c); d.p = N.point(best.c).map(r4);
}
// The part of the walls each hangs on; a board has to stand on the same. The wire of a heater may
// leave the wall anywhere behind the case, so where a pillar shuts in one spot it takes the next.
const PART = N.parts(.0115); for (const d of devices) if (d.kind === 'heater' && (d.cell === undefined || (PART.sizes.get(PART.of(d.cell)) ?? 0) < 4000)) {
  const s = N.sOf(d.line, d.q); let best = null; for (let ds = -8; ds <= 8; ds++) for (let dh = -1; dh <= 6; dh++) { const u = s + ds * .06; if (u < .03 || u > d.line.L - .03) continue; const c = N.cellAt(d.line, u, d.h + dh * .03), v = Math.abs(ds) + Math.abs(dh) * .5; if (taken.has(c) || N.clear[c] < .012 || (PART.sizes.get(PART.of(c)) ?? 0) < 4000 || best && best.v <= v) continue; best = {c, v}; }
  if (best) { if (d.cell === undefined) lost.splice(lost.findIndex(t => t.startsWith(`heater ${d.f.id}/`)), 1); else taken.delete(d.cell); d.cell = best.c; taken.add(best.c); d.p = N.point(best.c).map(r4); } } { const by = new Map(); for (const d of devices) if (d.cell !== undefined) { d.part = PART.of(d.cell); const k = `${d.f.R.r.d}/${d.part}`, m = by.get(k) ?? by.set(k, {n: 0, cells: PART.sizes.get(d.part) ?? 0, of: new Set()}).get(k); m.n++; m.of.add(d.f.id); } const all = [...by].sort((a, b) => b[1].n - a[1].n); say(`${all.length} parts of walls hang together, by fittings:`, all.filter(([, m]) => m.n > 9).map(([k, m]) => `${k.split('/')[0]} ${m.n}`).join(', ')); const small = all.filter(([, m]) => m.n <= 9); say(`${small.reduce((s, [, m]) => s + m.n, 0)} fittings in ${small.length} small parts`, small.slice(0, 40).map(([k, m]) => `${[...m.of].slice(0, 2).join('+')} ${m.n} (${m.cells})`).join(', ')); if (process.env.PARTS) process.exit(0);
  // What is shut in behind pillars belongs to the nearest large part; its wire goes by the deck over or under it.
  const main = d => { const own = by.get(`${d.f.R.r.d}/${d.part}`); return own.n > 9 || !!ADD && own.cells > 20000; }, large = devices.filter(d => d.cell !== undefined && main(d)); for (const d of devices) if (d.cell !== undefined) { d.isle = d.part; if (main(d)) continue; const q = large.filter(e => e.f.R.r.d === d.f.R.r.d).map(e => ({e, v: far(e.p, d.p) + (e.f.cls === d.f.cls ? 0 : 6) + (e.p[1] > 0 === d.p[1] > 0 ? 0 : 6)})).sort((a, b) => a.v - b.v)[0]; if (q) { d.isle = q.e.part; d.shut = true; } } }
// CAUSES=list.json: why each fitting in `lost` of a finished list has no wire, by the walls as they are before any wire is laid.
if (process.env.CAUSES) {
  const by = new Map(), note = (k, t) => (by.get(k) ?? by.set(k, []).get(k)).push(t), at = new Map(devices.map(d => [`${d.f.id} ${d.kind} ${d.k}`, d]));
  for (const t of JSON.parse(readFileSync(process.env.CAUSES, 'utf8')).lost) {
    const m = t.match(/no way to (\S+) (\w+) (\d)/), d = m && at.get(m.slice(1).join(' ')); if (!d) { note(t.includes('master box') ? 'heater box without a feeder' : t.includes('not free') ? 'the wall behind it is taken' : /no wall for|no free hole|no hollow wall/.test(t) ? 'no place for, or no way into, the board or lamp box' : 'other', t); continue; }
    const cells = d.cell === undefined ? 0 : PART.sizes.get(PART.of(d.cell)) ?? 0, {b, s} = onWall(d.f.R, d.at), gap = Math.min(9, ...b.holes.filter(h => h.lo < .1).map(h => Math.min(Math.abs(s - h.a), Math.abs(s - h.b)))), steel = d.line.kind !== 'wall';
    note(d.kind + ', ' + (steel ? 'wall of steel, no hollow behind it' : cells >= 4000 ? 'its wall joins the passage: the lanes are full or the search ended' : gap < .6 ? 'piece of wall cut off, by a door' : 'piece of wall cut off, elsewhere'), `${d.f.id}/${d.k} ${cells}`);
  }
  for (const [k, l] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(l.length, k + ':', l.join(', ')); process.exit(0);
}
// Nobody lays a cable over the gland of another.
const held = new Map(); for (const c of taken) { held.set(c, N.clear[c]); N.clear[c] = 0; }
const live = devices.filter(d => d.cell !== undefined && (!process.env.ONLY || process.env.ONLY.split(',').includes(d.kind)) && (!THESE || THESE.has(d.f.id))); // ONLY=heater: a trial of one kind; ROOMS=cabin-c-15 with ADD: what these rooms lack, and no other wire is touched
// PROBE=1: how far a cable gets from a cell, by deck and kind of line.
const reach = (c, r, lead, name) => { const by = new Map(), keep = N.clear[c]; N.clear[c] = 1; let n = 0; N.search(c, q => { const l = N.lineOf(q), k = l.d + ' ' + l.kind, m = by.get(k) ?? by.set(k, {lines: new Set(), x: [1e3, 0], y: [1e3, -1e3]}).get(k); if (!m.lines.has(l.i)) { m.lines.add(l.i); for (const p of [l.a, l.b]) { m.x = [Math.min(m.x[0], p[0]), Math.max(m.x[1], p[0])]; m.y = [Math.min(m.y[0], p[1]), Math.max(m.y[1], p[1])]; } } n++; return false; }, {r, lead, most: 1.5e6}); N.clear[c] = keep; say('  reach', name, n, [...by].map(([k, m]) => `${k}: ${m.lines.size} x ${m.x.map(v => v.toFixed(1)).join('..')} y ${m.y.map(v => v.toFixed(1)).join('..')}`).join('; ') || 'nothing'); };

// --- entries --------------------------------------------------------------------------------------
const put = e => { e = {...e, laid: 'cabins'}; if (byId.has(e.id)) throw Error('twice ' + e.id); byId.set(e.id, e); out.push(e); return e; };
const CLIP = {by: 'clip', every: .6, dir: [0, 0, 1], reach: .3}, HOLLOW = 'In the hollow of the partitions over the doors, and along a passage under the beams beside the trays. Route inferred.';
// Does a run hang free at p, where it goes the way u? Only along a lane of a passage, on the deck of that lane.
// Where it goes in a partition it does not, though the line of a lane of this or another deck crosses it there.
const BARES = ['tray', 'over', 'under', 'beside'];
const goes = (m, u) => Math.abs(u[2]) > .7 || Math.abs(u[0] * m.e[0] + u[1] * m.e[1]) > .7;
const hangs = (l, p, u) => { const h = p[2] - deckZ(l.d, p[0]); return h >= 0 && h <= l.H + .05 && goes(l, u) && !walled(l.d, p); };
function walled(d, p) {
  const h = p[2] - deckZ(d, p[0]);
  return N.near(d, p[0], p[1], p[0], p[1]).some(m => (m.kind === 'wall' || m.kind === 'outside') && N.offOf(m, p) < WALL.hollow / 2 && N.sOf(m, p) > -.03 && N.sOf(m, p) < m.L + .03 && !m.holes?.some(o => { const s = N.sOf(m, p), a = N.sOf(m, o.p), b = N.sOf(m, o.q); return h > o.lo && h < o.hi && s > Math.min(a, b) && s < Math.max(a, b); }) /* over a door it is still in the wall */);
}
// All lanes a run may lie on, by the box round it.
const bareBy = e => { const X = e.path.map(p => p[0]), Y = e.path.map(p => p[1]); return N.lines.filter(l => BARES.includes(l.kind) && Math.max(l.a[0], l.b[0]) > Math.min(...X) - .1 && Math.min(l.a[0], l.b[0]) < Math.max(...X) + .1 && Math.max(l.a[1], l.b[1]) > Math.min(...Y) - .1 && Math.min(l.a[1], l.b[1]) < Math.max(...Y) + .1); };
// Where a run is on the face of a lining it is seen.
function finish(e, deck) {
  e.path = e.path.map(p => p.map(r4)); const w = work(e), holes = passes(w).filter(c => !c.open).map(c => ({what: c.name, at: c.p.map(r4), by: 'steel tube filled with bitumen', d: r4((w.sec.d ?? Math.max(w.sec.w, w.sec.h)) + .03)})); if (holes.length) e.through = holes;
  const shown = p => { const d = ORDER.filter(d => stripsAt(d, p[0]).length && deckZ(d, p[0]) < p[2]).at(-1), r = d && roomAt(d, p[0], p[1]); return !r || /passage|corridor|companion|lobby|landing|entrance|hall\b/i.test(r.purpose + ' ' + r.name); }; // over a room it lies behind the ceiling
  const along = (lines, edge) => { const seen = []; let on = null; for (let s = 0; s <= w.length + .0251; s += .025) { const m = Math.min(s, w.length); let i = 1; while (i < w.line.length - 1 && w.along[i] < m) i++; const a = w.line[i - 1], b = w.line[i], t = (m - w.along[i - 1]) / (w.along[i] - w.along[i - 1] || 1), p = a.map((v, k) => v + (b[k] - v) * t), here = s <= w.length && lines.some(l => N.offOf(l, p) < .006 && N.sOf(l, p) > edge && N.sOf(l, p) < l.L - edge && (!BARES.includes(l.kind) || hangs(l, p, b.map((v, k) => (v - a[k]) / (hyp(...b.map((q, j) => q - a[j])) || 1))))) && (edge > .055 || shown(p)); if (here && on === null) on = m; if (!here && on !== null) { seen.push([r4(on), r4(m)]); on = null; } } return seen; };
  if (e.strips?.length) { const seen = along(e.strips, .06); if (seen.length) e.seen = seen; }
  if (e.bared?.length) { const open = along(e.bared, WALL.face); if (open.length) e.open = open; } // free under the beams of a passage
  delete e.strips; delete e.bared; known(e, w); if (w.bad.length) lost.push(`${e.id}: ${w.bad[0]}`); return w;
}
// Whatever is laid is tried at once against all that lies there already and against the steel, as the
// tests will: `trouble` gives the places where it would touch, `avoid` takes them out of the lanes.
const listed = v => v == null ? [] : [v].flat(), squares = new Map(), steelHits = steelField(), square = (B, f) => { for (let x = Math.floor(B.lo[0]); x <= Math.floor(B.hi[0]); x++) for (let y = Math.floor(B.lo[1]); y <= Math.floor(B.hi[1]); y++) for (let z = Math.floor(B.lo[2]); z <= Math.floor(B.hi[2]); z++) f(x + '/' + y + '/' + z); };
const known = (e, w = work(e)) => { for (const B of bitsOf(w)) square(B, k => (squares.get(k) ?? squares.set(k, new Set()).get(k)).add(e.id)); }; for (const e of others) if (counts(e) && !RELAY.has(e.id)) known(e);
function trouble(e, all = false) { // `all`: not only the closed openings it goes through, if there are any
  const w = work(e), into = inClosed(w).filter(c => c.long > .06); if (into.length && !all) return into.map(c => c.at); const near = new Set(); for (const B of bitsOf(w)) square(B, k => { for (const id of squares.get(k) ?? []) near.add(id); });
  const set = new Set([...near].map(id => byId.get(id))); for (const o of [...set, e]) for (const id of [...listed(o.from), ...listed(o.to), ...listed(o.needs)]) if (byId.has(id)) set.add(byId.get(id));
  const short = w.bad.map(t => /the leg from (-?[\d.]+), (-?[\d.]+), (-?[\d.]+)/.exec(t)?.slice(1).map(Number)).filter(Boolean); // two bends too near each other
  for (const o of set) if (o.id === e.id) set.delete(o); // itself, as it was
  const found = [...clashes([...set, e], {only: new Set([e.id])}), ...steelHits(e, w), ...overFlights(FLIGHTS, [e])]; trouble.why = found[0] && JSON.stringify(found[0]).slice(0, 260); return [...short, ...found.map(q => q.at)]; // nor in the way of a person on a stair
}
const avoid = (q, r) => N.stamp({a: q, b: q, r, lo: q.map(v => v - r), hi: q.map(v => v + r)}); // wider with each try
const lining = cells => [...new Set(cells.map(c => N.lineOf(c)))].filter(l => l.kind === 'face'), bared = cells => [...new Set(cells.map(c => N.lineOf(c)))].filter(l => ['tray', 'over', 'under', 'beside'].includes(l.kind));

// A tree of cables from `roots` (cells behind a board) to its fittings, the farthest first. Each new
// cable ends on the board (upright, side by side like a comb) or on the side of one that lies there. Returns [{d, up, path, ...}].
function tree(list, roots, {r, bend, heart, name, stub = null /* the clamp from which the first piece leads to the root */, of = null /* id of the board or box */}) {
  let level = null, any = null; const on = new Map(), runs = [], free = new Set(roots); for (const c of roots) { held.has(c) || held.set(c, N.clear[c]); }
  for (const d of [...list].sort((a, b) => far(b.p, heart) - far(a.p, heart))) {
    N.clear[d.cell] = held.get(d.cell); const goal = (c, dir) => free.has(c) && (roots.length < 3 || dir > 1) || on.has(c) && on.get(c).ok, how = {r, lead: bend, about: roots.length > 2 ? .5 : 0, free: c => free.has(c), tail: stub && (c => free.has(c))};
    // First over the doors of its own deck, towards the board; then any way.
    level ??= N.field(roots, r, bend, true); let w = null; for (let t = 0; t < 7; t++) { w = (level(d.cell) === Infinity ? null : N.search(d.cell, goal, {...how, guide: level, greed: 1.15, band: 2.02, home: [d.line.i, N.lineOf(roots[0]).i], flat: true, most: 5e5}) ?? N.search(d.cell, goal, {...how, guide: level, greed: 1.3, flat: true, most: 8e5})) ?? ((any ??= N.field(roots, r, bend))(d.cell) === Infinity ? null : N.search(d.cell, goal, {...how, guide: any, greed: 1.3, most: 1e6})); if (!w) break;
      const bad = trouble({id: 'laid', sys: 'el', what: 'cable', from: free.has(w.end) && of ? [of] : [], path: sheer([...w.path, ...stub && free.has(w.end) ? [stub] : []], d.f.R.r.d, .06), size: 2 * r, bend: bend - .0025}); if (!bad.length) break; w = null; for (const q of bad) avoid(q, .02 + .012 * t); N.clear[d.cell] = held.get(d.cell); } N.clear[d.cell] = 0;
    if (process.env.LOG) say(name, d.f.id, d.kind, d.k, w ? `${w.tried} tried, cost ${w.cost.toFixed(1)}` : 'no way');
    if (!w && process.env.MAP === d.f.id) { // the walls round the board and what they are joined to, as a picture of free cells
      const draw = l => { say(l.kind, l.a.map(v => v.toFixed(2)).join(), 'to', l.b.map(v => v.toFixed(2)).join(), 'arms', l.arms.map(a => `${a.s.toFixed(2)}>${a.to.kind}${a.to.a.map(v => v.toFixed(1))}-${a.to.b.map(v => v.toFixed(1))}`).join(' ')); for (let k = l.rows - 1; k >= 0; k -= 2) console.log(N.Z(k).toFixed(2), Array.from({length: Math.min(l.n, 190)}, (_, j) => { const c = l.at + j * l.rows + k; return free.has(c) ? 'O' : N.clear[c] < 0 ? '#' : N.clear[c] < r + .002 ? 'x' : '.'; }).join('')); };
      const l = N.lineOf(roots[0]); draw(l); for (const a of new Set(l.arms.map(a => a.to))) draw(a); draw(d.line); process.exit(0); }
    if (!w && process.env.REACH) { reach(d.cell, r, bend, `from ${d.f.id} ${N.point(d.cell).map(v => v.toFixed(2))} ${d.line.kind}`); for (const c of [...free].slice(0, 3)) reach(c, r, bend, `from the board ${N.point(c).map(v => v.toFixed(2))}, ${free.size} free`); }
    if (!w) { lost.push(`${name}: no way to ${d.f?.id ?? ''} ${d.kind} ${d.k}`); continue; }
    const up = free.has(w.end) ? null : on.get(w.end).run, run = {d, up, n: 1, path: w.path.slice().reverse(), joint: up ? null : N.point(w.end).map(r4), strips: lining(w.cells), bared: bared(w.cells)}; free.delete(w.end); for (let q = up; q; q = q.up) q.n++; runs.push(run);
    N.stampRun(work({id: 'laid', sys: 'el', what: 'cable', path: w.path, size: 2 * r, bend: bend - .0025})); // as thick as it may become: the next one may end on it, not go through it
    // Others may join it where it lies straight.
    const bends = w.path.slice(1, stub && !up ? undefined : -1); for (const c of w.cells) if (!on.has(c)) { const p = N.point(c); on.set(c, {run, ok: c !== d.cell && far(p, w.path[0]) > .03 && bends.every(b => far(b, p) > bend + .01)}); }
  }
  return runs;
}

// A free place for a flat case on the side of a wall that looks on a passage: {l, s, side}. `wide`, from `lo` to `hi` over the deck.
const cases = []; for (const e of others) if (e.at && Array.isArray(e.size)) cases.push({p: e.at, w: hyp(e.size[0], e.size[1]) / 2}); else if (e.what === 'indicator') cases.push({p: e.at, w: e.cols ? .23 : .40});
function stand(deck, near, {wide, lo, hi, isle, clear = .8 /* share of its breadth from which wires can rise */}, liked = () => 0) {
  let best = null;
  for (const l of N.lines) { if (l.d !== deck || l.kind !== 'wall' || l.L < wide + .1) continue;
    for (let s = wide / 2 + .05; s <= l.L - wide / 2 - .05; s += .12) {
      const x = l.a[0] + l.e[0] * s, y = l.a[1] + l.e[1] * s, dist = hyp(x - near[0], y - near[1]); if (dist > 32 || best && dist - 8 > best.v) continue; if (cases.some(c => Math.abs(c.p[2] - deckZ(deck, x) - 1.9) < 1.2 && hyp(c.p[0] - x, c.p[1] - y) < c.w + wide / 2 + .1)) continue;
      let fine = true; for (let u = -wide / 2; fine && u <= wide / 2 + .01; u += .06) for (let h = lo; h <= hi + .01; h += .06) if (N.clear[N.cellAt(l, s + u, h)] < .012) { fine = false; break; } if (!fine) continue;
      // The wires leave it upward: most of the wall over it must be free up to the lane over the doors.
      let up = 0, of = 0; for (let u = -wide / 2; u <= wide / 2 + .01; u += .06) { of++; let free = true; for (let h = hi; h <= 2.30; h += .03) if (N.clear[N.cellAt(l, s + u, h)] < .012) { free = false; break; } if (free && PART.of(N.cellAt(l, s + u, 2.1)) === isle) up++; } if (up < of * clear) continue;
      for (const side of [1, -1]) { const n = [-l.e[1] * side, l.e[0] * side], at = d => [x + n[0] * d, y + n[1] * d], looks = [-1, 0, 1].map(k => { const p = at(.35); return roomAt(deck, p[0] + l.e[0] * k * wide / 2, p[1] + l.e[1] * k * wide / 2); }), across = at(.75), w = roomAt(deck, ...across);
        if (![...looks, w].every(v => !v || /passage|corridor|companion/i.test(v.purpose + ' ' + v.name) || liked(v) > 0) || w && !looks[1]) continue; // a passage has no room in the plan, or is one by that name
        // The way before it: open for a person, and no stair or well.
        if (plan.cuts.some(c => c.deck === deck && c.outline && within(c.outline, across))) continue;
        const v = dist - liked(w ?? {purpose: '', name: ''}); if (!best || v < best.v) best = {v, l, s, side, n, x, y}; }
    } }
  if (!best) return null; const {l, s, n, x, y} = best, face = [x + n[0] * WALL.face, y + n[1] * WALL.face]; cases.push({p: [x, y, deckZ(deck, x) + 1.9], w: wide / 2}); return {...best, face, turn: r4(Math.atan2(n[1], n[0])), cells: h => { const c = []; for (let u = -wide / 2 + .06; u <= wide / 2 - .05; u += l.L / l.n) { const q = N.cellAt(l, s + u, h); if (!c.includes(q) && !held.has(q) && N.clear[q] > .012) c.push(q); } return c; }};
}
const within = (ring, [x, y]) => { let q = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const p = ring[i], n = ring[j]; if (p[1] > y !== n[1] > y && x < p[0] + (n[0] - p[0]) * (y - p[1]) / (n[1] - p[1])) q = !q; } return q; };
// Rooms into sections that lie together: one deck, side and class, no bulkhead between, `most` to one.
// How many bulkheads lie aft of a point of a deck. A bulkhead may step round a stair or a passage, so
// each counts once, by the plate of this deck that crosses the ship where the point is, or the
// nearest to it: towards the ends the bulkheads are narrower than the hull at the point.
const crossing = d => ['G', 'F', 'E'].includes(d) ? plan.bulkheads.filter(b => { const z = deckZ(d, Math.max(8, Math.min(245, b.a[0]))); return /^Bulkhead/.test(b.id) && Math.abs(b.a[0] - b.b[0]) < .1 && b.h0 > z + 1 && b.z0 < z + 2.3; }) : [], tiers = new Map();
const aftOf = (d, x, y) => { const best = new Map(); for (const b of tiers.get(d) ?? tiers.set(d, crossing(d)).get(d)) { const off = Math.max(Math.min(b.a[1], b.b[1]) - y, y - Math.max(b.a[1], b.b[1]), 0); if (!best.has(b.id) || off < best.get(b.id).off) best.set(b.id, {off, x: b.a[0]}); } return [...best.values()].filter(b => b.x < x).length; };
function sections(list, most, size, span = SPAN) {
  const by = new Map(); for (const d of list) { const r = d.f.R.r, key = [r.d, d.f.cls === 'second' ? 2 : 1, r.mid[1] > 0 ? 'p' : 's', aftOf(r.d, ...r.mid), d.isle].join('/'); (by.get(key) ?? by.set(key, new Map()).get(key)); const m = by.get(key); (m.get(r.id) ?? m.set(r.id, []).get(r.id)).push(d); }
  const res = []; for (const [key, m] of by) { const all = [...m.values()].sort((a, b) => a[0].f.R.r.mid[0] - b[0].f.R.r.mid[0]), total = all.reduce((s, l) => s + size(l), 0), n = Math.ceil(total / most), want = total / n; let now = [], had = 0; const [deck, , side] = key.split('/'); const end = () => { if (now.length) res.push({deck, side, list: now.flat()}); now = []; had = 0; }; const X = l => l[0].f.R.r.mid[0]; for (const l of all) { if (now.length && (had + size(l) > most || had + size(l) / 2 > want || X(l) - X(now[0]) > span)) end(); now.push(l); had += size(l); } end(); }
  return res;
}
const heartOf = l => [0, 1].map(k => l.reduce((s, d) => s + d.p[k], 0) / l.length);
// With ADD a board or box may hang there already with places to spare: `stood` finds it again on its wall,
// as `stand` gave it, and `nearest` gives each fitting the nearest one that has not failed it yet.
function stood(e, wide) {
  const n = [Math.cos(e.turn), Math.sin(e.turn)], c = [e.at[0] - n[0] * WALL.face, e.at[1] - n[1] * WALL.face], l = N.near(e.deck, c[0], c[1], c[0], c[1]).find(l => l.kind === 'wall' && N.offOf(l, c) < .03 && N.sOf(l, c) > .05 && N.sOf(l, c) < l.L - .05); if (!l) return null; const s = N.sOf(l, c);
  return {l, s, cells: h => { const a = []; for (let u = -wide / 2 + .06; u <= wide / 2 - .05; u += l.L / l.n) { if (s + u < .03 || s + u > l.L - .03) continue; const q = N.cellAt(l, s + u, h); if (!a.includes(q) && !taken.has(q) && N.clear[q] > .012) a.push(q); } return a; }};
}
const second = id => cls(id) === 'second', sameWay = (e, room, d) => e.deck === d.f.R.r.d && e.at[1] > 0 === d.f.R.r.mid[1] > 0 && (room === undefined || second(room) === (d.f.cls === 'second')) && aftOf(e.deck, e.at[0], e.at[1]) === aftOf(e.deck, ...d.f.R.r.mid);
const nearest = (list, all, failed, room, reach = 34) => { const by = new Map(); for (const d of list) { const e = all.filter(e => !failed.has(d.f.id + d.k + e.id) && sameWay(e, room(e), d) && hyp(e.at[0] - d.p[0], e.at[1] - d.p[1]) < reach).sort((a, b) => hyp(a.at[0] - d.p[0], a.at[1] - d.p[1]) - hyp(b.at[0] - d.p[0], b.at[1] - d.p[1]))[0]; if (e) (by.get(e) ?? by.set(e, []).get(e)).push(d); } return by; };
// The broad side of a flat feeder stands upright on a level leg. Where its first leg goes up or down, the side lies the way it goes next.
const upright = P => { const a = [0, 1, 2].map(k => P[1][k] - P[0][k]); if (Math.abs(a[2]) < .8 * hyp(...a)) return [0, 0, 1]; for (let i = 2; i < P.length; i++) { const x = P[i][0] - P[i - 1][0], y = P[i][1] - P[i - 1][1], l = hyp(x, y); if (l > .02) return [r4(x / l), r4(y / l), 0]; } return [1, 0, 0]; };
// The next name of a clamp that the board or box has not used.
const clamp = (joints, k) => { let i = 1; while (joints[k + i]) i++; return k + i; };

// --- bells ---------------------------------------------------------------------------------------
const boards = [], layBells = () => { const nth = {};
  // The cables and pushes that `tree` found for the board `name`.
  const hang = (runs, name, deck) => { const idOf = r => `signal/bell/cable/${r.d.f.id}-${r.d.k}`;
    for (const r of runs) { N.stampRun(finish(put({id: idOf(r), sys: 'signal', what: 'cable', from: [r.up ? idOf(r.up) : name], path: sheer(r.path, deck, .05), size: bell(r.n), strand: .008, bend: .048, hold: CLIP, fails: ['wet', 'cut'], serves: r.n, strips: r.strips, bared: r.bared,status: 'inferred', evidence: `${P305}: 1,500 pushes`, note: r.n > 1 ? `Wires of ${r.n} pushes laced together. ${HOLLOW}` : HOLLOW}), deck));
      put({id: `signal/bell/push/${r.d.f.id}-${r.d.k}`, sys: 'signal', what: 'push', at: r.d.at.slice(0, 3).map(r4), joints: {wire: r.d.p}, from: [idOf(r)], fails: ['wet'], room: r.d.f.id, status: 'sister', ship: 'Olympic', evidence: `${P305}: a push within reach of each berth`, note: `For the ${r.d.f.push[r.d.k - 1].for}. Place inferred.`}); } };
  // First the boards that hang there already and have windows to spare. Until 25 December only new boards
  // were tried, and their wall was taken by the old ones: 89 pushes were lost that way.
  let over = live.filter(d => d.kind === 'push'); const old = out.filter(e => e.what === 'indicator'), failed = new Set(), room = e => (e.cols ? EACH / 2 : EACH) - e.windows; let joined = 0;
  for (let t = 0; t < 4; t++) for (const [e, all] of nearest(over, old.filter(e => room(e) > 0), failed, e => e.rooms[0])) {
    const list = all.sort((a, b) => far(a.p, e.at) - far(b.p, e.at)).slice(0, room(e)), q = stood(e, e.cols ? .50 : .84), roots = q?.cells(1.86) ?? []; for (const d of list) failed.add(d.f.id + d.k + e.id); if (!roots.length) continue;
    const mark = lost.length, runs = tree(list, roots, {r: bell(EACH) / 2, bend: .050, heart: [e.at[0], e.at[1], N.point(roots[0])[2]], name: 'bells ' + e.id}); lost.length = mark; if (!runs.length) continue;
    for (const r of runs) if (!r.up) e.joints[clamp(e.joints, 'line')] = r.joint; hang(runs, e.id, e.deck); e.windows += runs.length; e.rooms = [...new Set([...e.rooms, ...runs.map(r => r.d.f.id)])]; over = over.filter(d => !runs.some(r => r.d === d)); joined += runs.length; }
  if (old.length) say(`${joined} pushes on boards that hang there already, ${over.length} left`);
  for (const g of sections(over, EACH, l => l.length, 34)) {
    // A board whose wall is shut in by feeders and ducts reaches nobody: then it hangs elsewhere, 3 m or
    // more away. Those that one board does not reach get another. Where no wall is broad enough, one of
    // half the breadth for twelve pushes; and at last one on the very piece of wall that the pushes are on.
    const key = g.deck + g.side; let left = g.list, why = 'no wall for a board', narrow = false; nth[key] ??= last(/^signal\/bell\/board\/(\w+)-([ps])-(\d+)$/, key); for (let t = 0; t < 7 && left.length; t++) {
    const id = `${g.deck}-${g.side}-${nth[key] + 1}`, liked = r => /pantry|service|steward/i.test(r.purpose + ' ' + r.name) ? 5 : 0, near = heartOf(left); let q = null, wide = .84;
    for (const [w, isle, clear] of t < 4 ? [[.84, left[0].isle, .8], [.84, left[0].isle, .35], [.50, left[0].isle, .5], [.50, left[0].part, .35]] : [[.50, left[0].part, .35], [.50, left[0].isle, .35]]) { q ??= stand(g.deck, near, {wide: wide = w, lo: 1.12, hi: 2.02, isle, clear}, liked); if (q) break; } if (!q) break; why = 'no way to a board'; narrow = wide < .84;
    const z = deckZ(g.deck, q.x), roots = q.cells(1.86), heart = [q.x, q.y, z + 1.86], mark = lost.length, runs = tree(narrow ? [...left].sort((a, b) => far(a.p, heart) - far(b.p, heart)).slice(0, EACH / 2) : left, roots, {r: bell(EACH) / 2, bend: .050, heart, name: 'bells ' + id}); lost.length = mark;
    if (!runs.length) { cases.at(-1).w = 3; continue; } nth[key]++; left = left.filter(d => !runs.some(r => r.d === d)); const name = `signal/bell/board/${id}`, low = q.cells(1.23), foot = q.cells(1.56), k = Math.floor(low.length / 2), c = foot.find(c => N.lineOf(c) === q.l && Math.floor((c - q.l.at) / q.l.rows) === Math.floor((low[k] - q.l.at) / q.l.rows)); const j0 = N.point(low[k]).map(r4), j1 = N.point(c ?? foot[0]).map(r4);
    put({id: `signal/bell/battery/${id}`, sys: 'signal', what: 'battery', at: [r4(q.face[0]), r4(q.face[1]), r4(z + 1.20)], joints: {out: j0}, turn: q.turn, from: ['battery'], fails: ['wet'], status: 'inferred', evidence: `${P305}: electric bells; no source for what fed them`, note: 'Leclanché cells in a case under the board, as was usual for bells ashore. Whether her bells had cells or a tap of the lighting is not known.'});
    finish(put({id: `signal/bell/battery/cable/${id}`, sys: 'signal', what: 'cable', from: [`signal/bell/battery/${id}`], to: [name], path: [j0, j1], size: .008, bend: .048, hold: {...CLIP, every: .3}, fails: ['wet', 'cut'], status: 'inferred', evidence: P305, note: 'Lead and return.'}), g.deck); N.stampRun(work(byId.get(`signal/bell/battery/cable/${id}`)));
    const joints = {battery: j1}; runs.filter(r => !r.up).forEach((r, i) => joints['line' + (i + 1)] = r.joint);
    put({id: name, sys: 'signal', what: 'indicator', at: [r4(q.face[0]), r4(q.face[1]), r4(z + 1.72)], joints, turn: q.turn, from: [`signal/bell/battery/cable/${id}`], fails: ['wet', 'cut'], windows: runs.length, ...narrow && {cols: 3}, rooms: [...new Set(runs.map(r => r.d.f.id))], deck: g.deck, status: 'inferred', evidence: `${P305}: bells to indicators; sale list of Olympic, 1935: bell indicators in the passages and pantries of A to G`, note: 'That each section of cabins had one in its passage: Mauretania, 40 for 950 pushes. Section and place inferred.'});
    hang(runs, name, g.deck); boards.push({id, n: runs.length});
    } for (const d of left) lost.push(`bells ${key}: ${why === 'no wall for a board' ? why + ',' : 'no way to'} ${d.f.id} push ${d.k}`);
  } say(`${boards.length} boards for ${boards.reduce((s, b) => s + b.n, 0)} pushes`); };

// --- switches ---------------------------------------------------------------------------------------
// From the lamp boxes that hang in the passages already: the nearest one on the deck, on this side of the bulkheads.
const laySwitches = () => { const boxes = others.filter(e => /^el\/box\//.test(e.id) && e.lamps && e.deck && e.joints?.out), by = new Map(), room = d => d.f.R.r;
  // On which part of the walls a box can be reached.
  const hangs = new Map(); for (const b of boxes) { const P = b.joints.out, near = N.near(b.deck, P[0] - .4, P[1] - .4, P[0] + .4, P[1] + .4).filter(l => l.kind === 'wall' && N.offOf(l, P) < .45 && N.sOf(l, P) > .05 && N.sOf(l, P) < l.L - .05).sort((l, m) => N.offOf(l, P) - N.offOf(m, P))[0], set = new Set(); if (near) for (const q of [0, 1, -1, 2, -2]) for (const v of [0, 1, -1]) set.add(PART.of(N.cellAt(near, N.sOf(near, P) + q * .06, P[2] - deckZ(b.deck, P[0]) + v * .03))); hangs.set(b, set); }
  // Where one box does not reach a room, the next is asked, four in all.
  let todo = live.filter(d => d.kind === 'switch'); const no = d => tried.get(d.f.id) ?? tried.set(d.f.id, new Set()).get(d.f.id); for (let t = 0; t < 4 && todo.length; t++) { by.clear(); const rest = [];
  for (const d of todo) { const r = room(d), part = p => aftOf(r.d, p[0], p[1]), q = boxes.filter(b => b.deck === r.d && !dead.has(b.id) && !no(d).has(b.id) && hyp(b.at[0] - d.p[0], b.at[1] - d.p[1]) < 45).map(b => ({b, v: hyp(b.at[0] - d.p[0], b.at[1] - d.p[1]) + (part(b.at) !== part(d.p) ? 12 : 0) + (hangs.get(b).has(d.isle) ? 0 : 60)})).sort((a, b) => a.v - b.v)[0]; if (!q) { lost.push(no(d).size ? `switches ${[...no(d)].at(-1)}: no way to ${r.id} switch 0` : `switch ${r.id}: no lamp box within 45 m on the deck`); continue; } (by.get(q.b) ?? by.set(q.b, []).get(q.b)).push(d); }
  for (const [b, list] of by) {
    const P = b.joints.out, near = N.near(b.deck, P[0] - .4, P[1] - .4, P[0] + .4, P[1] + .4).filter(l => l.kind === 'wall').map(l => ({l, off: N.offOf(l, P), s: N.sOf(l, P)})).filter(q => q.off < .45 && q.s > .05 && q.s < q.l.L - .05).sort((a, b) => a.off - b.off)[0]; const shut = () => { dead.add(b.id); rest.push(...list); }; if (!near) { shut(); continue; }
    const h = P[2] - deckZ(b.deck, P[0]), roots = []; for (const q of [0, 1, -1, 2, -2]) for (const v of [0, 1, -1]) { const c = N.cellAt(near.l, near.s + q * .06, h + v * .03); if (!held.has(c) && N.clear[c] > .012) roots.push(c); } if (!roots.length) { shut(); continue; }
    const root = roots.find(c => !trouble({id: 'laid', sys: 'el', what: 'cable', from: [b.id], path: [P, N.point(c)], size: .019}).length); if (root === undefined) { shut(); continue; }
    const mark = lost.length, runs = tree(list, [root], {r: .0095, bend: .06, heart: N.point(root), name: 'switches ' + b.id, stub: P, of: b.id}); lost.length = mark; for (const d of list) if (!runs.some(r => r.d === d)) { no(d).add(b.id); rest.push(d); } const idOf = r => `el/switch/cable/${r.d.f.id}`;
    for (const r of runs) { const a = r.n * 2 * .6, size = up5(2 * wire(Math.max(1, a))); N.stampRun(finish(put({id: idOf(r), sys: 'el', what: 'cable', from: [r.up ? idOf(r.up) : b.id], path: sheer(r.up ? r.path : near.off > .13 ? [P, ...r.path] : [P, ...r.path], b.deck, .06), size: Math.min(.019, size), strand: .0095, bend: .0575, hold: CLIP, fails: ['wet', 'cut'], amps: r4(a), serves: r.n, strips: r.strips, bared: r.bared,status: 'inferred', evidence: 'Shipbuilder 1911, p0304: from the boxes to switches and lamps', note: HOLLOW}), b.deck));
      put({id: `el/switch/${r.d.f.id}`, sys: 'el', what: 'switch', at: r.d.at.slice(0, 3).map(r4), joints: {wire: r.d.p}, from: [idOf(r)], fails: ['wet'], room: r.d.f.id, status: 'sister', ship: 'Olympic', evidence: 'Shipbuilder 1911, Figs 107 to 109; RMG 20503', note: 'By the door. Place inferred.'}); }
  } todo = rest; } for (const d of todo) lost.push(`switches ${[...no(d)].at(-1) ?? 'any box'}: no way to ${d.f.id} switch 0`); say('switches'); };

// --- heaters -----------------------------------------------------------------------------------------
const load = {boxes: 0, amps: 0, by: {}}; {
  const spare = new Map(others.filter(e => /^el\/master\//.test(e.id)).map(m => [m.id, {m, deck: m.id.split('/')[2].split('-')[0], free: [].concat(m.from).length * FEEDER - m.amps - out.filter(e => /^el\/feeder\/cable\/heat-/.test(e.id) && e.from.includes(m.id)).reduce((s, e) => s + e.amps, 0)}])), nth = {}, all = [];
  // "The latter ... feed in turn the distribution boxes" (Shipbuilder 1911, p. 304): a box that has its feeder
  // passes it on to the next, from a clamp beside its own. What lies before it then carries both, and gets
  // thicker, if there is room; what a master box can give stays the limit.
  const before = id => { const l = []; for (let b = byId.get(id); b && /^el\/box\/heat-/.test(b.id);) { const f = byId.get(listed(b.from)[0]); if (!f) return null; l.push(f); b = byId.get(listed(f.from)[0]); } return l; }, first = id => listed(before(id)?.at(-1)?.from)[0];
  const thicker = (id, a) => { const now = before(id), next = now.map(e => { const one = wire(e.amps + a); return {...e, amps: r4(e.amps + a), size: [Math.max(e.size[0], up5(2 * one)), Math.max(e.size[1], up5(one))], ...e.path && {bend: Math.max(e.bend, r4(Math.max(e.size[0], up5(2 * one)) / 2 + .051))}}; }); for (const e of next) byId.set(e.id, e); const fine = next.every(e => !e.path || !trouble(e).length && !work(e).bad.length); for (const e of now) byId.set(e.id, e); return fine ? () => now.forEach((e, i) => { Object.assign(e, next[i]); if (e.path) N.stampRun(work(e)); }) : null; }; // one `owed` has no way as yet: it carries the load, there is nothing to measure
  for (const b of out.filter(e => /^el\/box\/heat-/.test(e.id))) { const root = first(b.id), J = Object.values(b.joints), e = [-Math.sin(b.turn), Math.cos(b.turn)], k = [.07, -.07, .13, -.13, .19, -.19, .25, -.25, .31, -.31].find(k => { const p = [b.joints.in[0] + e[0] * k, b.joints.in[1] + e[1] * k]; return hyp(p[0] - b.at[0], p[1] - b.at[1]) < .43 && J.every(q => hyp(p[0] - q[0], p[1] - q[1]) > .055); }); if (!spare.has(root) || k === undefined) continue;
    spare.set(b.id, {m: {id: b.id, at: [r4(b.joints.in[0] + e[0] * k), r4(b.joints.in[1] + e[1] * k), b.joints.in[2]], size: b.size}, deck: b.deck, box: b, get free() { return spare.get(root).free; }, set free(v) { spare.get(root).free = v; }}); }
  // From a box to its rooms, up to four neighbours to a way: the runs laid. `joints` gets a clamp for each way.
  const waysTo = (rooms, {roots, end, joints, name, deck}) => { const ways = [], list = [...rooms].sort((a, c) => a.p[0] - c.p[0]), done = []; while (list.length) { const way = [list.shift()]; while (way.length < ROOMS) { const k = list.map((c, i) => ({i, v: far(way[0].p, c.p)})).sort((u, v) => u.v - v.v)[0]; if (!k || k.v > 10) break; way.push(...list.splice(k.i, 1)); } ways.push(way); }
    ways.sort((a, c) => far(c[0].p, end) - far(a[0].p, end));
    for (const list of ways) { if (Object.keys(joints).filter(k => /^way/.test(k)).length >= 14) break; const runs = tree(list, roots, {r: up5(2 * wire(list.length * HEATER)) / 2, bend: .06, heart: end, name}); for (const r of runs) if (!r.up) { joints[clamp(joints, 'way')] = r.joint; roots.splice(roots.findIndex(c => far(N.point(c), r.joint) < .001), 1); }
      const idOf = r => `el/heater/cable/${r.d.f.id}`; for (const r of runs) { const a = r.n * HEATER; N.stampRun(finish(put({id: idOf(r), sys: 'el', what: 'cable', from: [r.up ? idOf(r.up) : name], path: sheer(r.path, deck, .06), size: up5(2 * wire(a)), strand: .0095, bend: .0575, hold: CLIP, fails: ['wet', 'cut'], amps: r4(a), serves: r.n, strips: r.strips, bared: r.bared,status: 'inferred', evidence: `${P305}: 520 heaters take over 5,000 A`, note: `Lead and return bound together. ${HOLLOW}`}), deck)); done.push(r);
        put({id: `el/heater/${r.d.f.id}`, sys: 'el', what: 'heater', at: r.d.at.slice(0, 3).map(r4), joints: {wire: r.d.p}, from: [idOf(r)], fails: ['wet'], amps: HEATER, room: r.d.f.id, status: 'sister', ship: 'Olympic', evidence: 'Shipbuilder 1911, p0298 and Fig. 128', note: 'Place inferred.'}); } }
    return done; };
  // First the boxes that hang there already, as far as they have ways, their feeder can grow and the master box can give.
  let cold = live.filter(d => d.kind === 'heater'), joined = 0; const old = out.filter(e => /^el\/box\/heat-/.test(e.id)), failed = new Set(), clamps = e => Object.keys(e.joints).filter(k => /^way/.test(k)).length;
  for (let t = 0; t < 3; t++) for (const [e, near] of nearest(cold, old.filter(e => e.heaters < BOX && clamps(e) < 14), failed, () => undefined, SPAN)) {
    const root = spare.get(first(e.id)), wide = Math.max(e.size[0], e.size[1]); for (const d of near) failed.add(d.f.id + d.k + e.id); if (!root) continue;
    let list = near.sort((a, b) => far(a.p, e.at) - far(b.p, e.at)).slice(0, Math.min(BOX - e.heaters, Math.floor(root.free / HEATER + 1e-6))), grow = null; while (list.length && !(grow = thicker(e.id, list.length * HEATER))) list = list.slice(0, list.length >> 1); if (!list.length) continue;
    const roots = stood(e, wide)?.cells(1.83) ?? []; if (!roots.length) continue; grow(); const mark = lost.length, done = waysTo(list, {roots, end: e.joints.in, joints: e.joints, name: e.id, deck: e.deck}); lost.length = mark;
    for (const f of before(e.id)) f.amps = r4(f.amps - (list.length - done.length) * HEATER); root.free -= done.length * HEATER; e.heaters += done.length; e.amps = r4(e.heaters * HEATER); e.ways = clamps(e); cold = cold.filter(d => !done.some(r => r.d === d)); joined += done.length; }
  if (old.length) say(`${joined} heaters on boxes that hang there already, ${cold.length} left`);
  for (const g of sections(cold, BOX, l => l.length)) {
    const id = `heat-${g.deck}-${g.side}-${nth[g.deck + g.side] = (nth[g.deck + g.side] ?? last(/^el\/box\/heat-(\w+)-([ps])-(\d+)$/, g.deck + g.side)) + 1}`; let q = null, wide = .95; for (const [w, isle, clear] of [[.95, g.list[0].isle, .8], [.60, g.list[0].isle, .5], [.60, g.list[0].part, .35]]) { q = stand(g.deck, heartOf(g.list), {wide: wide = w, lo: 1.08, hi: 1.98, isle, clear}); if (q) break; }
    if (!q) { lost.push(`el/box/${id}: no wall for the box of ${g.list.map(d => d.f.id).join(', ')}; missing: .60 m of free partition on a passage of ${g.deck}, 1.08 to 1.98 over the floor, within 32 m of x ${heartOf(g.list).map(v => v.toFixed(1)).join(', y ')}`); continue; } all.push({g, id, q, wide, amps: g.list.length * HEATER}); }
  if (process.env.MASTERS) { for (const s of spare.values()) { const P = s.m.at; say(s.m.id, P.map(v => v.toFixed(2)).join(), 'free', s.free.toFixed(0), 'A'); for (const l of N.near(s.deck, P[0] - 1.5, P[1] - 1.5, P[0] + 1.5, P[1] + 1.5)) { let n = 0, best = 0; for (let ds = -20; ds <= 20; ds++) for (let dv = -11; dv <= 11; dv++) { const u = N.sOf(l, P) + ds * .06; if (u < .05 || u > l.L - .05) continue; const c = N.cellAt(l, u, P[2] - deckZ(s.deck, P[0]) + dv * .03); if (N.clear[c] > .02) n++; best = Math.max(best, N.clear[c]); } say('  ', l.kind, l.a.map(v => v.toFixed(2)).join(), 'to', l.b.map(v => v.toFixed(2)).join(), 'off', N.offOf(l, P).toFixed(2), 'at', N.sOf(l, P).toFixed(2), 'of', l.L.toFixed(2), 'free cells', n, 'widest', best.toFixed(3)); } } process.exit(); }
  // The feeders before all other wires, as they need the widest lanes; the farthest box first.
  // Each from the nearest master box with enough to spare.
  const pockets = new Set(), off = b => Math.abs(b.q.x - 76); for (const b of all.sort((a, c) => off(c) - off(a))) {
    const {g, id, q} = b, z = deckZ(g.deck, q.x), name = 'el/box/' + id, roots = q.cells(1.83), into = roots.splice(Math.floor(roots.length / 2), 1)[0], end = N.point(into).map(r4), one = wire(b.amps), size = [up5(2 * one), up5(one)], r = size[0] / 2; let way = null, from = null, tries = 0, halt = null /* the nearest that any search came */;
    held.set(into, N.clear[into]); N.clear[into] = 1; const shut = new Set(), bad = new Set([...spare.values()].filter(s => s.box && s.free >= b.amps && !thicker(s.m.id, b.amps))), stubs = new Map(); // stubs: whether the first piece, from the clamp in the box to that cell, is free
    // Where a search comes to a stop the guide was wrong; that corner or deck pass is shut and the guide asked again.
    const stops = []; let idle = 0; for (; tries < 16 + Math.min(8, idle / 3); tries++) { const guide = N.field([into], r, size[0] / 2 + .054, false, 2.02, shut);
    // Cells behind each master box at which the feeder may begin, with the way from there to this box.
    const starts = [...spare.values()].filter(s => s.free >= b.amps && !bad.has(s)).flatMap(s => { const P = s.m.at, res = []; for (const l of N.near(s.deck, P[0] - .6, P[1] - .6, P[0] + .6, P[1] + .6)) { const off = N.offOf(l, P), at = N.sOf(l, P); if (!['wall', 'beside', 'tray'].includes(l.kind) || off > .6 || at < -.6 || at > l.L + .6) continue; for (let ds = -10; ds <= 10; ds++) for (let dv = -11; dv <= 11; dv += 2) { const u = at + ds * .06; if (u < .05 || u > l.L - .05) continue; const c = N.cellAt(l, u, P[2] - deckZ(s.deck, P[0]) + dv * .03), p = N.point(c); if (bad.has(c) || pockets.has(c) ||N.clear[c] < r + .002 || held.has(c) || Math.abs(p[2] - P[2]) > s.m.size[2] / 2) continue; const v = guide(c); if (v < Infinity) res.push({s, c, l, v: v + off + Math.abs(ds) * .02 + Math.abs(dv) * .01}); } } const good = []; for (const q of res.sort((a, c) => a.v - c.v)) { if (!stubs.has(q.c)) stubs.set(q.c, !trouble({id: 'laid', sys: 'el', what: 'cable', from: [s.m.id], path: [P, N.point(q.c)], size, side: [0, 0, 1]}).length); if (stubs.get(q.c) && good.push(q) === 3) break; } return good; }).sort((a, c) => a.v - c.v);
    if (!starts.length) { if (process.env.LOG) { const able = [...spare.values()].filter(s => s.free >= b.amps), P = N.point(into); say(id, `${b.amps.toFixed(0)} A, no master box within reach after`, tries, 'tries; enough to spare', able.length, 'closed', able.filter(s => bad.has(s)).length, 'the guide reaches', able.filter(s => { const p = s.m.at; return N.near(s.deck, p[0] - .6, p[1] - .6, p[0] + .6, p[1] + .6).some(l => { const u = N.sOf(l, p); return u > .05 && u < l.L - .05 && [-6, 0, 6].some(dv => guide(N.cellAt(l, u, p[2] - deckZ(s.deck, p[0]) + dv * .03)) < Infinity); }); }).length, 'box at', P.map(v => v.toFixed(2)).join(), 'r', r.toFixed(3), 'way up', [0, .06, .12, .2, .3].map(h => N.clear[N.cellAt(q.l, q.s, 1.83 + h)].toFixed(3)).join()); if (!tries) { reach(into, r, size[0] / 2 + .054, id); reach(into, .005, .05, id + ' as a bell wire'); } } break; }
    for (const {s, c, l} of starts) { if (bad.has(s)) continue; way = N.search(c, (k, dir) => k === into && dir > 1, {r, lead: size[0] / 2 + .054, guide, greed: 1.35, most: 5e5, band: 2.02, home: [l.i], first: 2});
      if (way) { const bad2 = trouble({id: 'laid', sys: 'el', what: 'cable', from: [s.m.id], path: sheer([s.m.at, ...way.path], g.deck, .09), size, side: upright(sheer([s.m.at, ...way.path], g.deck, .09)), bend: r4(size[0] / 2 + .051)}); if (bad2.length) { if (process.env.LOG) say(id, 'touches', bad2.length, 'things, the first at', bad2[0].map(v => v.toFixed(2)).join()); way = null; for (const q of bad2) if (far(q, N.point(c)) < .35) bad.add(c); else avoid(q, .03 + .01 * tries); break; } }
      if (process.env.LOG) say(id, 'from', s.m.id, N.point(c).map(v => v.toFixed(2)).join(), way ? `${way.tried} tried, cost ${way.cost.toFixed(1)}` : `no way: stops ${N.stuck.v.toFixed(1)} m before it at ${N.lineOf(N.stuck.c).d} ${N.lineOf(N.stuck.c).kind} ${N.point(N.stuck.c).map(v => v.toFixed(2))}, ${N.stuck.n} steps${N.stuck.full ? '' : ', all tried'}`); if (way) { from = s; way.first = s.m.at; break; } if (!halt || N.stuck.v < halt.v) halt = {v: N.stuck.v, d: N.lineOf(N.stuck.c).d, p: N.point(N.stuck.c), from: s.m.id};
      if (!N.stuck.full && N.stuck.n < 1000) { bad.add(c); pockets.add(c); idle++; continue; } // a small pocket, closed for the later boxes too
      if (!N.stuck.full) { bad.add(s); continue; } // all that hangs together with this master box was tried
      if (N.stuck.v > guide(c) - .5) { bad.add(c); if (N.stuck.n < 1000) continue; break; } { const col = N.columnOf(N.stuck.c); if (shut.has(col)) for (let i = -1; i <= 1; i++) (shut.dead ??= new Set()).add(col + i); const at = N.point(N.stuck.c), L0 = N.lineOf(N.stuck.c), wide = 2 << Math.min(6, stops.filter(q => far(q, at) < 4).length); stops.push(at); for (let i = -wide; i <= wide; i++) if (col + i >= L0.col && col + i < L0.col + L0.n) shut.add(col + i); break; } } if (way) break; } // stuck there again: that piece of wall is closed
    if (!way) { N.clear[into] = 0; const all = [...spare.values()].filter(s => !s.box), able = all.filter(s => s.free >= b.amps).sort((s, t) => far(s.m.at, end) - far(t.m.at, end)), at = p => p.map(v => v.toFixed(1)).join(', ');
      lost.push(`${name}: no way for its feeder of ${b.amps.toFixed(0)} A; missing: ${!able.length ? `current, the most a master box can still give is ${Math.max(...all.map(s => s.free)).toFixed(0)} A` : halt ? `a free lane ${(2 * r * 1000).toFixed(0)} mm broad on ${halt.d} at ${at(halt.p)}, where the search from ${halt.from} ends ${halt.v.toFixed(1)} m of way before the box` : `a free lane ${(2 * r * 1000).toFixed(0)} mm broad out of the wall of the box on ${g.deck} at ${at(end)}; it reaches none of the ${able.length} master boxes with enough to spare, the nearest ${able[0].m.id}`}; rooms ${g.list.map(d => d.f.id).join(', ')}`); continue; }
    if (from.box) { thicker(from.m.id, b.amps)(); from.box.joints['next' + (Object.keys(from.box.joints).filter(k => /^next/.test(k)).length + 1)] = way.first; spare.delete(from.m.id); } // one goes on from each box
    N.clear[into] = 0; from.free -= b.amps; const cable = `el/feeder/cable/${id}`, path = [way.first, ...way.path], w = finish(put({id: cable, sys: 'el', what: 'cable', from: [from.m.id], to: [name], path: sheer(path, g.deck, .09), size, side: upright(sheer(path, g.deck, .09)), bend: r4(size[0] / 2 + .051), hold: CLIP, fails: ['wet', 'cut'], amps: r4(b.amps), bared: bared(way.cells), status: 'inferred', evidence: 'Shipbuilder 1911, p0304: ' + (from.box ? 'the circuit cables feed the distribution boxes in turn' : 'from the master boxes to the distribution boxes'), note: `Lead and return, one over the other. ${HOLLOW}`}), g.deck); N.stampRun(w); for (let i = roots.length; i--;) if (N.clear[roots[i]] < .011) roots.splice(i, 1);
    b.fed = {from, roots, end, cable, name, z}; for (const c of roots) { held.set(c, N.clear[c]); N.clear[c] = 0; }
  } say(`${all.filter(b => b.fed).length} of ${all.length} heater boxes have a feeder`); if (process.env.FEEDERS) process.exit(0);
  for (const b of all) if (b.fed) { const {g, id, q} = b, {from, roots, end, cable, name, z} = b.fed; for (const c of roots) N.clear[c] = held.get(c);
    const joints = {in: end}, done = waysTo(g.list, {roots, end, joints, name, deck: g.deck});
    put({id: name, sys: 'el', what: 'box', at: [r4(q.face[0]), r4(q.face[1]), r4(z + 1.90)], joints, turn: q.turn, from: [cable], fails: ['wet', 'cut'], size: Math.abs(q.n[0]) > .7 ? [.11, b.wide, .8] : [b.wide, .11, .8], amps: r4(done.length * HEATER), ways: clamps({joints}), heaters: done.length, deck: g.deck, status: 'inferred', evidence: 'Shipbuilder 1911, p0304 and Fig. 127', note: 'Fig. 127: 12 to 14 switched ways to a box. Up to four cabins to a way, and the place, inferred.'});
    load.boxes++; load.amps += done.length * HEATER; load.by[from.m.id] = r4((load.by[from.m.id] ?? 0) + b.amps);
  } } layBells(); laySwitches(); say(`${load.boxes} heater boxes, ${load.amps.toFixed(0)} A`, load.by);

// --- laid again ---------------------------------------------------------------------------------------
// The farthest first, as the feeders at the start. From the end at the fitting or box to the joint it comes from; where
// a try touches, that spot is barred, as above. One without a new way keeps its old one, if that is still free.
if (RELAY.size) { let done = 0, kept = 0; const todo = out.filter(e => RELAY.has(e.id)).sort((a, b) => RELAY.get(b.id).shut - RELAY.get(a.id).shut || (work(b).length - work(a).length) * (process.env.QUICK ? -1 : 1)); // QUICK: the short ones first, for few of the long find a way
  const cellsBy = (p, r, wide) => { const d = deckIn(p), res = []; for (const l of N.near(d, p[0] - wide, p[1] - wide, p[0] + wide, p[1] + wide)) { if (!['wall', 'beside', 'tray'].includes(l.kind) || N.offOf(l, p) > wide) continue; const u = N.sOf(l, p), h = p[2] - deckZ(d, p[0]); for (let i = -Math.ceil(wide / .06); i <= wide / .06; i++) for (let k = -11; k <= 11; k++) { const s = u + i * .06; if (s < .05 || s > l.L - .05) continue; const c = N.cellAt(l, s, h + k * .03), q = N.point(c); if (Math.abs(q[2] - p[2]) < .4) res.push({c, l, v: far(q, p)}); } } return res.sort((a, b) => a.v - b.v); };
  for (const e of todo) { const feeder = Array.isArray(e.size), r = feeder ? e.size[0] / 2 : e.size / 2, lead = feeder ? e.size[0] / 2 + .054 : .06, Q = e.path.at(-1), end = cellsBy(Q, r, .1)[0], was = work(e).length; let path = null, last = 'no cell at its end';
    // First from the box it hangs on. A feeder that finds no way out there may hang on another master box that can give its current.
    const given = m => m.amps + out.filter(o => o !== e && /^el\/feeder\/cable\//.test(o.id) && o.from.includes(m.id)).reduce((s, o) => s + o.amps, 0) + others.filter(o => o.laid !== 'cabins' && /^el\/feeder\/cable\//.test(o.id) && listed(o.from).includes(m.id)).reduce((s, o) => s + (o.amps ?? 0), 0);
    // QUICK=<minutes>: the short ones first, each only from its own box, and after that time the rest stays as it is.
    if (process.env.QUICK && process.uptime() > process.env.QUICK * 60) { const w = work(e); known(e, w); N.stampRun(w); kept++; continue; }
    const sources = [{P: e.path[0], from: e.from}, ...feeder && !process.env.QUICK && /^el\/master\//.test(e.from[0]) ? others.filter(m => /^el\/master\/[^/]+$/.test(m.id) && !e.from.includes(m.id) && listed(m.from).length * FEEDER - given(m) >= e.amps).sort((a, b) => far(a.at, e.path[0]) - far(b.at, e.path[0])).slice(0, 3).map(m => ({P: m.at, from: [m.id]})) : []];
    // Past its last fault the old way is good, and near its end often the only one: the new way may join it on any straight
    // stretch there, going the same way. `joins`: cell -> {dir, p, tail}.
    const joins = new Map(), faulty = p => { if (closedAt(p, [])) return true; return inSight(p); };
    // Where others branch from it before the fault or after, those stretches stay: `head`, and no joint after the first of these branches.
    // LOWS=keep: a low one stays as it is, unless one laid before it here has taken its place; then it goes round that spot only.
    const spot = process.env.LOWS === 'keep' && !RELAY.get(e.id).shut; if (spot && !trouble(e).length) { const w = work(e); known(e, w); N.stampRun(w); kept++; continue; }
    let head = null, fork = Infinity; const kids = out.filter(o => o !== e && o.path && listed(o.from).includes(e.id)).map(o => o.path[0]);
    { let last = 0, begun = 0, first = Infinity; const legs = e.path.slice(1).map((b, i) => [e.path[i], b]), shutOnly = spot || RELAY.get(e.id).shut || process.env.RELAY !== '1', bad = shutOnly ? p => !!closedAt(p, []) : faulty, hits = trouble(e, true), by =(q, a, b) => { const d = b.map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, q.reduce((s, v, k) => s + (v - a[k]) * d[k], 0) / (d.reduce((s, v) => s + v * v, 0) || 1))); return far(q, a.map((v, k) => v + d[k] * t)); }; legs.forEach(([a, b], i) => { for (const q of hits) if (by(q, a, b) < .1) { last = i + 1; first = Math.min(first, begun + Math.min(far(a, b), far(a, q))); } const n = Math.ceil(far(a, b) / .1); for (let k = 0; k <= n; k++) if (bad(a.map((v, j) => v + (b[j] - v) * k / n))) { last = i + 1; first = Math.min(first, begun + k / n * far(a, b)); } begun += far(a, b); });
      const from0 = legs.map(([a, b], i) => legs.slice(0, i).reduce((s, l) => s + far(...l), 0)), sAt = q => { let best = [Infinity, 0]; legs.forEach(([a, b], i) => { const v = by(q, a, b); if (v < best[0]) best = [v, from0[i] + Math.min(far(a, b), far(a, q))]; }); return best[1]; }, forks = kids.map(sAt), before = Math.max(-1, ...forks.filter(s => s <= first), spot && first > 5 ? first - 5 : -1); fork = Math.min(Infinity, ...forks.filter(s => s > first)); const m = feeder ? .45 : .24;
      if (before >= 0) for (let s = before + .1; s < first && !head; s += .03) { const i = from0.findLastIndex(v => v <= s), [a, b] = legs[i], long = far(a, b), u = s - from0[i]; if (long - u < .06 && i < legs.length - 1 || Math.abs(b[2] - a[2]) > .2 * long || u < lead) continue; const p = a.map((v, j) => v + (b[j] - v) * u / long), q = cellsBy(p, r, .05).find(q => N.offOf(q.l, p) < .004 && N.clear[q.c] >= r + .002); if (q) head = {P: N.point(q.c), by: p[2] - N.point(q.c)[2], way: [b[0] - a[0], b[1] - a[1]].map(v => v / long), path: e.path.slice(0, i + 1)}; }
      if (before >= 0 && !head) last = legs.length;
      for (let i = last; i < legs.length - 1; i++) { const [a, b] = legs[i], long = far(a, b); if (long < 2 * m || Math.abs(b[2] - a[2]) > .2 * long) continue; for (let s = m; s <= long - m; s += 1.5) { if (from0[i] + s + .1 > fork) break; const p = a.map((v, j) => v + (b[j] - v) * s / long), q = cellsBy(p, r, .05).find(q => N.offOf(q.l, p) < .004 && Math.abs(q.l.e[0] * (b[0] - a[0]) + q.l.e[1] * (b[1] - a[1])) > .99 * long); if (!q || N.clear[q.c] < r + .002) continue; joins.set(q.c, {dir: q.l.e[0] * (b[0] - a[0]) + q.l.e[1] * (b[1] - a[1]) > 0 ? 0 : 1, p, tail: e.path.slice(i + 1)}); } } if (process.env.LOG) say(`  ${joins.size} places to join its old way ${e.id}`); }
    // The two leads of a feeder turn with each bend, so a new beginning would bring them tilted into the old end and its holes:
    // the beginning is turned so that they lie there as they did.
    const asOld = (now, was) => { const last = far(was.path.at(-1), was.path.at(-2)) / 2, at = o => { const w = work(o), q = stretchOf(w, w.length - last - .01, w.length - last + .01); return {s: q.sides[0], t: q.line[1].map((v, k) => v - q.line[0][k])}; }, a = at(now), b = at(was), X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], D = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], unit = v => v.map(c => c / hyp(...v));
      const turn = Math.atan2(D(X(a.s, b.s), unit(a.t)), D(a.s, b.s)), u = unit(now.path[1].map((v, k) => v - now.path[0][k])), f = unit(now.side.map((v, k) => v - u[k] * D(now.side, u))), g = X(u, f); return f.map((v, k) => r4(v * Math.cos(turn) + g[k] * Math.sin(turn))); };
    // The way as it is laid: joined to the old one, its last level stretch takes the height of that one.
    const joined = (p, j) => { if (!j) return p; const by = j.p[2] - p.at(-1)[2]; for (let i = p.length - 1; i >= 0; i--) { const q = p[i], up = i && Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) < .01; p[i] = [q[0], q[1], q[2] + by]; if (up) break; } return [...p.slice(0, -1), ...j.tail]; };
    // Led off from its own beginning: the first level stretch takes the height of that one, and no corner stands where there is none.
    const begun = p => { if (!head) return p; let i = 0; for (; i < p.length; i++) { const up = i && Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) < .01; if (up) break; p[i] = [p[i][0], p[i][1], p[i][2] + head.by]; } const x = p[1][0] - p[0][0], y = p[1][1] - p[0][1]; return [...head.path, ...(Math.hypot(x, y) > .01 && (x * head.way[0] + y * head.way[1]) / Math.hypot(x, y) > .999 ? p.slice(1) : p)]; };
    if (head) sources.splice(0, sources.length, {P: head.P, from: e.from});
    if (end && !(kids.length && !head && !joins.size && fork < Infinity)) for (const {P, from} of sources) { if (path) break; const shut = new Set(), bad = new Set(), stops = [], old = [end.c, ...cellsBy(P, r, .1).filter(q => q.v < .02).map(q => q.c)].map(c => [c, N.clear[c]]); for (const [c] of old) N.clear[c] = 1;
      const near = cellsBy(P, r, .6); for (let t = 0; t < (+process.env.TRIES || 20) && !path; t++) { const guide = N.field([...(fork === Infinity ? [end.c] : []), ...joins.keys()], r, lead, false, 2.02, shut), starts = near.filter(q => !bad.has(q.c) && N.clear[q.c] >= r + .002 && guide(q.c) < Infinity).map(q => ({...q, g: guide(q.c) + 3 * q.v})).sort((a, b) => a.g - b.g).filter(q => { if (q.v < .02) return true; const fine = !trouble({...e, from, path: [P, N.point(q.c)], to: undefined}).length; if (!fine) bad.add(q.c); return fine; }).slice(0, 3); last = `no way out of ${P.map(v => v.toFixed(1))}`; if (!starts.length) break;
        for (const s of starts) { const way = N.search(s.c, (k, dir) => k === end.c && fork === Infinity && (!feeder || dir > 1) || joins.get(k)?.dir === dir, {r, lead, guide, greed: 1.35, most: 3e5, band: 2.02, home: [s.l.i, end.l.i], first: s.v < .02 ? 1 : 2}); if (process.env.LOG) say(`  try ${t} from ${N.point(s.c).map(v => v.toFixed(2))}, guide ${s.g.toFixed(1)}: ${way ? way.tried + ' steps' : N.stuck.n + ' steps, stops ' + N.stuck.v.toFixed(1) + ' before, at ' + N.lineOf(N.stuck.c).d + ' ' + N.lineOf(N.stuck.c).kind + ' ' + N.point(N.stuck.c).map(v => v.toFixed(2))} ${e.id}`);
          if (!way) { last = `stops ${N.stuck.v.toFixed(1)} m before the end at ${N.point(N.stuck.c).map(v => v.toFixed(1))}`; if (N.stuck.n < 1000 || !N.stuck.full) { bad.add(s.c); continue; } const col = N.columnOf(N.stuck.c), at = N.point(N.stuck.c), L0 = N.lineOf(N.stuck.c), broad = 2 << Math.min(6, stops.filter(q => far(q, at) < 4).length); if (shut.has(col)) for (let i = -1; i <= 1; i++) (shut.dead ??= new Set()).add(col + i); stops.push(at); for (let i = -broad; i <= broad; i++) if (col + i >= L0.col && col + i < L0.col + L0.n) shut.add(col + i); break; }
          const J = joins.get(way.end), p = joined(sheer([...(s.v < .02 ? [] : [P]), ...way.path.slice(0, -1), J ? N.point(way.end) : Q], deckIn(P), feeder ? .09 : .06), J); if (s.v < .02) p[0] = P; if (head) p.splice(0, p.length, ...begun([...p])); const next = {...e, from, path: p.map(q => q.map(r4)), ...feeder && {side: upright(p)}}; if (J && feeder && e.side) next.side = head ? e.side : asOld(next, e); const hit = trouble(next); if (!hit.length) { path = next; break; }
          last = `touches at ${hit[0].map(v => v.toFixed(2))}`; if (process.env.LOG) say(`    ${last}${J ? `, joined at ${J.p.map(v => v.toFixed(2))}` : ''} ${trouble.why}`);
          if (J) { const legs = [J.p, ...J.tail], onTail = q => legs.some((b, i) => { if (!i) return far(q, b) < .5; const a = legs[i - 1], d = b.map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, q.reduce((s, v, k) => s + (v - a[k]) * d[k], 0) / (d.reduce((s, v) => s + v * v, 0) || 1))); return far(q, a.map((v, k) => v + d[k] * t)) < .1; }), wrong = hit.filter(onTail); if (wrong.length) { for (const [c, j] of joins) if (far(j.p, J.p) < .6 || wrong.some(q => far(q, J.p) > .5) && j.tail.length >= J.tail.length) joins.delete(c); break; } }
          for (const q of hit) if (far(q, N.point(s.c)) < .35) bad.add(s.c); else avoid(q, .03 + .01 * t); break; } }
      for (const [c, v] of old) N.clear[c] = v; }
    if (path) { Object.assign(e, {from: path.from, path: path.path, ...path.side && {side: path.side}}); delete e.through; delete e.open; e.bared = bareBy(e); done++; } else { kept++; const now = trouble(e); lost.push(`${e.id}: no better way, ${last}${now.length ? '; its old one touches at ' + now[0].map(v => v.toFixed(2)) : ''}`); }
    const w = path ? finish(e) : work(e); if (!path) known(e, w); N.stampRun(w); say(e.id, path ? `laid again, ${was.toFixed(1)} m before, ${w.length.toFixed(1)} now, ${low(e).toFixed(1)} m low` : lost.at(-1)); }
  say(`${done} laid again, ${kept} as they were`); }

// --- no detours -------------------------------------------------------------------------------------
// The search is greedy: a cable may run along a wall, change its height and come back beside itself. Where
// both legs lie one over the other in the same wall it changes its height at once instead, if nothing is in
// the way there and no other cable branches off the piece that goes. ONLY=none does this and lays nothing.
{ let turns = 0, saved = 0, left = 0; const v3 = (a, b) => a.map((v, k) => v - b[k]), len = v => hyp(...v), on = (P, q) => P.some((p, i) => { if (!i) return far(p, q) < .012; const s = P[i - 1], w = v3(p, s), t = Math.max(0, Math.min(1, w.reduce((x, y, k) => x + y * (q[k] - s[k]), 0) / (len(w) ** 2 || 1))); return far(s.map((v, k) => v + w[k] * t), q) < .012; }), kids = new Map();
  for (const e of out) if (e.path) for (const id of listed(e.from)) (kids.get(id) ?? kids.set(id, []).get(id)).push(e.path[0]);
  // Points in a straight line go, and the tip of a leg that comes back over itself.
  const neat = P => { const l = [...P]; for (let i = 1; i < l.length - 1;) { const a = v3(l[i], l[i - 1]), b = v3(l[i + 1], l[i]), la = len(a), lb = len(b); if (la > .002 && lb > .002 && Math.abs(a.reduce((s, v, k) => s + v * b[k], 0) / la / lb) < .99995) { i++; continue; } l.splice(i, 1); i = Math.max(1, i - 1); } return l; };
  for (const e of out) { if (!e.path || e.laid !== 'cabins' || e.seen || THESE && !THESE.has(e.id.split('/').at(-1).replace(/-\d$/, '')) && !THESE.has(e.id.split('/').at(-1))) continue; const was = work(e).length; let changed = false; const no = new Set();
    for (let again = true; again;) { again = false; const P = e.path;
      for (let i = 0; i + 3 < P.length; i++) { const a = v3(P[i + 1], P[i]), c = v3(P[i + 2], P[i + 1]), b = v3(P[i + 3], P[i + 2]), la = hyp(a[0], a[1]), lb = hyp(b[0], b[1]), key = P[i].join() + P[i + 3].join();
        if (no.has(key) || la < .04 || lb < .04 || Math.abs(a[2]) > .1 * la || Math.abs(b[2]) > .1 * lb || hyp(c[0], c[1]) > .01 || (a[0] * b[0] + a[1] * b[1]) / la / lb > -.999) continue;
        const mid = (la >= lb ? v3(P[i + 3], c) : P[i].map((v, k) => v + c[k])).map(r4), path = neat([...P.slice(0, i + 1), mid, ...P.slice(i + 3)]), next = {...e, path};
        if (!(kids.get(e.id) ?? []).every(q => on(work(next).line, q)) /* on the bent line: a new corner may cut off the place of a branch */ || work(next).bad.length || trouble(next).length) { no.add(key); left++; continue; }
        e.path = path; changed = again = true; turns++; break; } }
    if (!changed) continue; delete e.through; delete e.open; e.bared = bareBy(e); saved += was - finish(e).length; }
  say(`${turns} detours taken out, ${saved.toFixed(1)} m less; ${left} stay, for a branch or something in the way`); }

// OPEN=1 with ADD: where each run hangs free is asked again, and nothing else of the list is touched.
if (process.env.OPEN) { let n = 0; for (const e of out) if (e.path && e.laid === 'cabins') { const c = {...e, bared: bareBy(e)}; delete c.open; finish(c);
  // What the list had and no partition holds stays: a room may have been changed since, and its lane be gone, but the wire hangs there.
  const w = work(e), is = (l, s) => !!l?.some(([a, b]) => s >= a - 1e-4 && s < b - 1e-4), seen = []; let on = null; for (let s = 0; s <= w.length + .0251; s += .025) { const m = Math.min(s, w.length); let i = 1; while (i < w.line.length - 1 && w.along[i] < m) i++; const a = w.line[i - 1], b = w.line[i], L = w.along[i] - w.along[i - 1] || 1, u = b.map((v, k) => (v - a[k]) / L), p = a.map((v, k) => v + u[k] * (m - w.along[i - 1])), d = ORDER.filter(d => stripsAt(d, p[0]).length && deckZ(d, p[0]) < p[2]).at(-1), here = s <= w.length && (is(c.open, m) || is(e.open, m) && !(d && walled(d, p))); if (here && on === null) on = m; if (!here && on !== null) { seen.push([r4(on), r4(m)]); on = null; } }
  if (seen.length) c.open = seen; else delete c.open; if (JSON.stringify(c.open) === JSON.stringify(e.open)) continue; n++; if (c.open) e.open = c.open; else delete e.open; } say(`${n} runs hang free elsewhere than the list had it`); lost.length = 0; }

const count = re => out.filter(e => re.test(e.id)).length; const sum = {pushes: count(/^signal\/bell\/push\//), boards: count(/^signal\/bell\/board\//), switches: count(/^el\/switch\/(?!cable)/), heaters: count(/^el\/heater\/(?!cable)/), 'heater boxes': count(/^el\/box\/heat-/), entries: out.length, metres: Math.round(out.filter(e => e.path).reduce((s, e) => s + work(e).length, 0))};
for (const d of [...new Set(out.filter(e => e.path && !e.bend && e.path.length > 2).map(e => e.id))]) lost.push(d + ' has no bend');
writeFileSync(OUT, `{"who":"cabin-wires","note":"Bells, switches and heaters of the cabins. Written by crew/tools/cabin-wires-runs.mjs; do not mend it by hand.","sum":${JSON.stringify(sum)},"lost":${JSON.stringify(lost)},"tried":${JSON.stringify([...tried].filter(([, s]) => s.size).map(([id, s]) => [id, [...s]]))},"dead":${JSON.stringify([...dead])},"entries":[\n${out.map(e => JSON.stringify(e)).join(',\n')}\n]}\n`);
say(sum); console.log(lost.length ? `${lost.length} not laid:\n  ` + lost.slice(0, 60).join('\n  ') : 'nothing left out');
