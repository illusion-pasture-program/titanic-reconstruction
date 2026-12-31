// Lays the cables of the electric winches and of the eight cranes: from a master box to a
// switch and fuse box near them, and from there up through the deck into each machine.
//
//   FRESH_RUNS=<folder with a copy> node --max-old-space-size=8000 fresh/crew/tools/winch-cables.mjs [part of a name] --as winches
//
// First cabin-wires-leads.mjs B-p=1 B-s=1 A-p=1 A-s=1 on the same copy, after the heaters' own
// B-p-5 and B-s-6 are in the list: they become B-p-6, B-s-7, A-p-2 and A-s-2, and the last
// feeder of each master is taken for ours. The after cranes and winches hang on the four master boxes of
// A and the boat deck, whose feeders carried nothing. Writes only to a copy. May run again: what it
// laid before (`laid: winches`) is taken out first; with a name, only what has it.
//
// Every feeder keeps out of sight of the passengers where it can (31 December): for that the fore cargo
// winches go down by the casing to E and along its working passage, and the boxes of the boat winches stand in service rooms.
//
// Sources: The Shipbuilder 1911, p0306 to p0314 (motors of the cranes 40 and 5, 30 and 3 h.p.;
// winches 3 tons and 15 cwt at 100 feet a minute), p0303 and p0304 (feeders, master boxes,
// boxes); British report (boat winches also by change-over switch from the emergency sets).
// The current of the winches is worked out: load times speed over .75 for worm and bearings
// and .88 for the motor. Boxes and ways: inferred. The machines work by turns, so a feeder
// carries what is joined to it at less than full load of all; what is joined is in `amps`.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {argv, writeFileSync} from './runs-lock.mjs';
import * as W from './electrical-route.mjs';
import * as N from './electrical-net.mjs';
import {RUNS_AT, blocked, entries, inWay} from '../../ship/networks.mjs';
import {Ship} from '../../ship/core.mjs';
import {assemble} from '../../ship/modules.mjs';
import {deckZ, headAt, plan, roomAt} from '../../ship/plan.mjs';
import {finishedAt} from '../../ship/finished.mjs';
import {places} from '../../ship/trades/fire-gear.mjs';
import {showsAtPoint} from '../passage-sight.mjs';
import {passes, work} from '../../ship/systems.mjs';
import {clashes} from './runs-clash.mjs';
import {field} from './steel-cross.mjs';
import {cranes, floorAt} from '../../ship/cargo.mjs';
import {WINCHES, inShip} from '../../ship/winch-places.mjs';
import {elAt, pit} from '../../ship/props/_winch.mjs';

const dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const FILE = dir.replace(/[\\/]$/, '') + '/electrical.json', only = argv[2], J = JSON.parse(readFileSync(FILE, 'utf8')), began = Date.now(), say = t => console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(4)} s ${t}`);
const r4 = v => +v.toFixed(4), hyp = Math.hypot, list = v => v == null ? [] : [v].flat(), sub = (a, b) => a.map((v, k) => v - b[k]), PS = s => s > 0 ? 'p' : 's';
const SB = 'Shipbuilder 1911, p0304', BR = 'British report, BOTReport/botRepElec.php', CR = 'Shipbuilder 1911, p0306', WI = 'Shipbuilder 1911, p0314';
// Copper at 1,000 A to the square inch, as electrical-runs.mjs has it: outside of one lead.
const od = a => { const sq = Math.max(a, 6) * .64516, cu = 1.15 * Math.sqrt(4 * sq / Math.PI); return +Math.max(.01, (cu + 8 + 4 * Math.min(1, a / 520)) / 1000).toFixed(4); };
const AMPS = {crane25: Math.round(45 * 746 / 100 / .88), crane15: Math.round(33 * 746 / 100 / .88), cargo: Math.round(3 * 1016 * 9.81 * .508 / .75 / .88 / 100), boat: Math.round(762 * 9.81 * .508 / .75 / .88 / 100)};

// --- the machines ------------------------------------------------------------------------
const FEED = {}; // name -> {at, deck, amps}; at: where it may come up through the deck, each as the points from there to the joint
// Under the hollow bed it may come up anywhere, and goes level to the tube beside the motor.
function ways(w, size) { const j = elAt(size, w.with.hand), [x0, x1, y0, y1] = pit(size), out = [[inShip(w, j, floorAt).map(r4)]]; for (let x = x0; x <= x1 + 1e-6; x += (x1 - x0) / 5) for (let y = y0; y <= y1; y += .12) if (hyp(x - j[0], y - j[1]) > .17) out.push([[x, y, j[2]], j].map(p => inShip(w, p, floorAt).map(r4))); return out.sort((a, b) => hyp(...sub(a[0], a.at(-1))) - hyp(...sub(b[0], b.at(-1)))); }
for (const c of cranes) { const n = 2 * (c.n - 3) + (c.s < 0 ? 2 : 1), ring = [.36, .55, .75].flatMap(r => Array.from({length: 12}, (_, i) => [[c.x + r * Math.cos(i * Math.PI / 6), c.y + r * Math.sin(i * Math.PI / 6), c.z + .06].map(r4)])); FEED[`crane/${n}`] = {id: `el/crane/${n}`, at: ring, d: c.d, amps: c.n === 4 ? AMPS.crane15 : AMPS.crane25, evidence: `${CR}: electric cranes, ${c.n === 4 ? '30 cwt, motors of 30 and 3 h.p.' : '2 1/2 tons, motors of 40 and 5 h.p.'}`, note: `Crane ${c.n} ${c.s < 0 ? 'starboard' : 'port'}, part upper/crane-${c.n}-${c.s < 0 ? 'starboard' : 'port'}. Gland in the deck inside its drum, beside the post; from there to the rings on the post: not known.`}; }
for (const w of WINCHES) { if (w.id.startsWith('steam')) continue; const boat = w.id.startsWith('boat'); FEED[`winch/${w.id}`] = {id: `el/winch/${w.id}`, at: ways(w, boat ? 'boat' : 'cargo'), d: w.d, amps: boat ? AMPS.boat : AMPS.cargo, evidence: boat ? `${WI}: four of 15 cwt; ${BR}: boat winches` : `${WI}: four of 3 tons by the Sunderland Forge & Engineering Co.`, note: `prop/${w.prop}, joint el: the tube up to its controller. Current worked out from load and speed.`}; }
const crane = (n, s) => `crane/${2 * (n - 3) + (s < 0 ? 2 : 1)}`;

// --- the boxes: where, what feeds them, what hangs on them ----------------------------------
const both = f => [1, -1].map(f), BOXES = [
  ...both(s => ({id: `el/box/cargo-fore-${PS(s)}`, d: 'D', by: 'E' /* until 31 December through the saloon, the reception room and the cabin passages of D, 119 m of it in sight and through one lamp */, via: [[78.8, 2.2 * s, 22.8], [78.8, 2.2 * s, 18] /* down the casing beside the trunk of the feeders */, ...[82, 100, 118, 136, 154, 172, 190, 200].map(x => [x, 3.6])] /* the working passage to port, for both: to starboard is the first class's */, near: [205, 4 * s], from: `el/master/B-${PS(s)}` /* the only ones with that much to spare: F lies nearer, but has one feeder and gives the lifts (tests/fresh-lift-feeds.test.js) */, run: [crane(3, s), `winch/cargo-${s < 0 ? 1 : 2}`]})),
  {id: 'el/box/crane-promenade-s', d: 'B', near: [53, -8], from: 'el/master/A-s', run: [crane(4, -1)]},
  ...both(s => ({id: `el/box/cargo-poop-${PS(s)}`, d: 'C', near: [21, 4.5 * s], from: `el/master/A-${PS(s)}` /* not the boat deck's: from there no way leads aft and down */, run: [crane(6, s), ...s > 0 ? ['winch/cargo-4'] : []]})),
  ...both(s => ({id: `el/box/crane-well-${PS(s)}`, d: 'D', near: [36, 6 * s], from: `el/box/cargo-poop-${PS(s)}` /* not from the promenade: that way comes down in the open hall of the second class */, run: [crane(5, s)]})),
  {id: 'el/box/crane-promenade-p', d: 'B', near: [53, 8], from: 'el/box/crane-promenade-s' /* across the deck: from A-p the way aft on B is closed at x 74 since the runs of 26 December. After crane-well-s, whose only way down it would take */, run: [crane(4, 1)]},
  {id: 'el/box/cargo-aft', d: 'D', near: [30, -3], from: 'el/box/cargo-poop-s', run: ['winch/cargo-3']},
  {id: 'el/box/boats-aft', d: 'A', near: [100, -4.5] /* the tank room */, from: 'el/master/B-p', em: ['el/em/cable/B-p-fore', 'el/em/cable/B-s-fore'], run: ['winch/boat-3', 'winch/boat-4']},
  {id: 'el/box/boats-fore', d: 'A', by: 'B' /* along A it lay 30 m in sight */, via: [90, 104, 118, 132, 146, 158].map(x => [x, -3.4]), near: [175, 2] /* the stewards' dressing room, no passengers' passage */, from: 'el/master/B-s', em: ['el/em/cable/B-s-fore', 'el/em/cable/B-p-fore'], run: ['winch/boat-1', 'winch/boat-2']},
];
const load = b => b.run.reduce((n, r) => n + FEED[r].amps, 0) + BOXES.filter(q => q.from === b.id).reduce((n, q) => n + load(q), 0);

// --- what lies there --------------------------------------------------------------------------
const mine = e => e.laid === 'winches' && !/^el\/feeder\/cable\/[A-Za-z]+-[ps]-\d+\//.test(e.id), named = e => !only || BOXES.some(b => b.id.includes(only) && (e.id.endsWith(b.id.slice(7)) || b.run.some(r => e.id.endsWith(r.replace('crane/', 'crane/').replace('winch/', 'winch/')) || e.id.endsWith(r.replace('/', '-')))));
const gone = new Set(J.entries.filter(e => mine(e) && named(e)).map(e => e.id)); J.entries = J.entries.filter(e => !gone.has(e.id));
for (const e of J.entries) for (const k of Object.keys(e.joints ?? {})) if ([...gone].some(id => k === 'winches/' + id.slice(3))) delete e.joints[k];
// The two feeders that cabin-wires-leads.mjs has just added are ours.
for (const b of ['el/master/B-p', 'el/master/B-s', 'el/master/A-p', 'el/master/A-s']) { const m = J.entries.find(e => e.id === b), last = list(m.from).at(-1).replace(/\/\d$/, ''); for (const e of J.entries) if (e.id.startsWith(last + '/')) { e.laid = 'winches'; e.evidence = 'Shipbuilder 1911, p0303: 48 cables from the feeder board, up to 61/12'; e.note = 'Lead and return side by side. For cranes and winches (el/box/cargo-*, crane-*, boats-*): that a cable serves them alone is inferred, as are size and route.'; } }
const rest = entries().filter(e => !gone.has(e.id)), byId = new Map(rest.map(e => [e.id, e])); for (const e of J.entries) byId.set(e.id, e); const all = [...byId.values()], laid = [], steel = field(), lost = [];
{ const there = new Set(W.others.map(e => e.id)); let n = 0; for (const e of all) if (!there.has(e.id)) { if (e.path) { if (!e.inside) try { W.layRun(W.work(e, 'electrical', () => {})); n++; } catch (x) { say(`${e.id} is not laid: ${x.message}`); } } else if (Array.isArray(e.size) && e.size.length === 3) W.layBox([e.at[0] - e.size[0] / 2, e.at[1] - e.size[1] / 2, e.at[2] - e.size[2]], [e.at[0] + e.size[0] / 2, e.at[1] + e.size[1] / 2, e.at[2]], {id: e.id, by: 'electrical'}); } say(`${n} runs of the lists stand beside the ${W.others.length} of the router`); }
// The way of a man on the ladders of the engine and boiler rooms and up the fidleys: no cable crosses it (tests/fresh-networks.test.js).
const ladders = await (async () => { const s = new Ship(); await assemble(s, {only: ['machinery']}); return s.ladders; })(); if (!ladders.length) throw Error('no ladders: were they renamed?');
// Nor does one come through a ceiling lamp of the saloon, the reception room or the restaurant, whose places are those of the
// photographs (tests/fresh-dining-lamps.test.js: half breadth and drop of the widest of them), nor in sight of the passengers in a
// finished place (crew/passage-sight.mjs), but for PASS metres round the box it leaves and the one it goes to.
const bowls = await (async () => { const s = new Ship(); await assemble(s, {only: ['dining', 'restaurant'], mesh: false}); return s.placed.filter(p => /^(dining|restaurant)\/(bowl|lantern|crown|globe|cafe-globe)/.test(p.kind)).map(p => p.p); })(); if (bowls.length < 240) throw Error('the lamps of the saloon are not found');
const atBowl = (x, y, z, r) => bowls.some(l => z + r > l[2] - .3 && z - r < l[2] && Math.hypot(x - l[0], y - l[1]) < .32 + r), PASS = 2.5, sights = new Map();
const seenAt = (x, y, z, r) => { const k = `${Math.round(x * 10)} ${Math.round(y * 10)} ${Math.round(z * 10)}`; let v = sights.get(k); if (v === undefined) { const d = showsAtPoint([x, y, z], r); sights.set(k, v = !!d || finishedRoom(x, y, z)); } return v; };
// A feeder keeps out of the lined and cased rooms too, unless it lies over their ceiling.
function finishedRoom(x, y, z) { for (const d of ['A', 'B', 'C', 'D']) if (z > deckZ(d, x) + .3 && z < headAt(d, x) + .4 && roomAt(d, x, y) && finishedAt(d, x, y)) { const c = W.site.room([x, y, deckZ(d, x, y) + 1.9]); return !(c?.fine && W.kindAt(d, x, y) === W.T.LINED); } return false; }
// Boxes of the fire service, on the walls since before these machines had cables: a switch box keeps clear of them.
const hoses = places.filter(p => p.kind !== 'deck' && p.face), atHose = (d, lo, hi) => hoses.some(p => p.deck === d && p.face[0] > lo[0] - .36 && p.face[0] < hi[0] + .36 && p.face[1] > lo[1] - .36 && p.face[1] < hi[1] + .36);
const add = e => { e.under = .1; /* laid to the present height of the decks: hangLower in runs-steel.mjs leaves it */ laid.push(e); byId.set(e.id, e); return e; };

const near = w => { const lo = [0, 1, 2].map(k => Math.min(...w.line.map(p => p[k])) - .4), hi = [0, 1, 2].map(k => Math.max(...w.line.map(p => p[k])) + .4); return [...all, ...laid].filter(o => { const q = o.path ?? [o.at]; return [0, 1, 2].every(k => Math.min(...q.map(p => p[k])) < hi[k] && Math.max(...q.map(p => p[k])) > lo[k]); }); };
function trouble(e) {
  const w = work(e), set = new Set(near(w)); for (const o of [...set, e]) for (const id of [...list(o.from), ...list(o.to), ...list(o.needs), ...list(o.inside)]) if (byId.has(id)) set.add(byId.get(id));
  return [...w.bad.map(t => ({t})), ...blocked(ladders, [e]).map(b => ({t: `the ladder ${b.ladder}`, at: b.at})), ...clashes([...set, e], {only: new Set([e.id])}).map(c => ({t: `${c.a === e.id ? c.b : c.a}, ${(c.deep * 1000).toFixed(0)} mm`, at: c.at})), ...steel(e, w).map(c => ({t: 'steel ' + (c.steel ?? c.id ?? ''), at: c.at}))];
}
function ends(path, a, b) { // the lattice stands up to .05 from the true ends: taken up by the first leg that runs along it
  const P = path.map(p => [...p]); for (const [from, to, step] of [[0, a, 1], [P.length - 1, b, -1]]) { const off = to.map((v, k) => v - P[from][k]); for (let i = from; i >= 0 && i < P.length; i += step) { if (i !== from) { const v = path[i].map((c, k) => Math.abs(c - path[i - step][k])); for (let k = 0; k < 3; k++) if (v[k] > .09 && v[k] > .9 * Math.max(...v) || Math.max(...v) > 1.5) off[k] = 0; } if (off.every(v => Math.abs(v) < 1e-6)) break; P[i] = P[i].map((v, k) => v + off[k]); } }
  return P.filter((p, i) => !i || hyp(...sub(p, P[i - 1])) > .004).map(p => p.map(r4));
}
// One cable: from any of `starts` to any of `goals`, then on through `tail`. Tried as the tests will try it; where it touches, that spot is barred and the way sought again.
// With `via` in stages, each to a place of the passage it is to follow: over 100 m in one go is more than the search can hold.
function lay(e, o) {
  const via = o.via ?? [], at = [{head: [], starts: o.starts}], shun = via.map(() => []); let turns = 0;
  for (let i = 0; ;) {
    const last = i === via.length, had = lost.length, g = stage(e, {...o, ...at[i], ...(last ? {} : {goals: [{p: via[i], r: 1.4, up: .5, dir: [via[i].dir ?? 0]}], shun: shun[i], part: true})}); if (last && g) return g;
    if (g) { at[++i] = {head: g.e.path.slice(0, -1), starts: [{p: g.e.path.at(-1), dir: [via[i - 1].dir ?? 0], mid: true}]}; continue; }
    // It ended where it cannot go on, close before a beam for instance: the stage before ends somewhere else.
    if (!i || ++turns > 40 || shun[i - 1].length > 9) return null; lost.length = had; shun[i - 1].push([...at[i].starts[0].p, .16]); if (i < via.length) shun[i].length = 0; i--;
  }
}
// No low cable crosses a watertight bulkhead (electrical-runs.mjs feeds F from E for that): one that begins on F goes up to E first, and stays over it at each of them.
const TIGHT = [...new Set(plan.bulkheads.filter(q => /^Bulkhead/.test(q.id) && Math.abs(q.a[0] - q.b[0]) < .01).map(q => +q.a[0].toFixed(2)))];
function stage(e, {starts, goals, free, ref, bend, dry = false, head = [], shun = [], part = false}) {
  // Under a machine the two leads part, so the last corners are turned by the single one.
  let strict = true; const bars = [...shun], why = [], bends = (q, g) => { const n = q.path.length - 2, t = g.tail?.length ?? 0; return t < 2 ? bend : Array.from({length: n}, (_, i) => i >= n - t + 1 ? bend : bend); }; for (let t = 0; t < 120; t++) {
    const open = [...starts.filter(s => !s.mid), ...goals.filter(g => !g.r)].map(g => g.p), bar = (x, y, z) => dry && z < deckZ('E', x) + .05 && TIGHT.some(t => Math.abs(x - t) < .15) || dry && z > deckZ('E', x) && z < deckZ('D', x) && (x > 102 && x < 157 && y > 5.58 || x > 204.7 && y < .35) /* the working passage is drawn as far as these (ship/trades/passage-onward.mjs): beyond, a cable would stop in sight */ || atBowl(x, y, z, e.size / 2) || strict && !open.some(p => hyp(x - p[0], y - p[1]) < PASS) && seenAt(x, y, z, e.size / 2) || ladders.some(l => Math.abs(x - l.foot[0]) < 2 && Math.abs(y - l.foot[1]) < 2 && inWay(l, [x, y, z], e.size / 2 + .02) > 0) || bars.some(q => q.beam ? Math.abs(x - q.at[0]) < .16 && Math.abs(y - q.at[1]) < 4 && Math.abs(z - q.at[2]) < .045 + .02 * q.n : q.girder ? Math.abs(y - q.at[1]) < .12 && Math.abs(x - q.at[0]) < 6 && Math.abs(z - q.at[2]) < .045 + .02 * q.n : hyp(x - q[0], y - q[1], z - q[2]) < q[3]), o = {ref, d: e.size, r: bend, free, bar, dear: (x, y, z) => seenAt(x, y, z, e.size / 2) ? 15 : 1, starts: starts.map(s => ({...s, p: W.snap(s.p, ref)})), goals: goals.map(g => ({p: W.snap(g.p, ref), ...(g.dir && {dir: g.dir}), ...(g.r && {r: g.r, up: g.up}), g}))};
    let r = null; const far = Math.min(...starts.map(s => hyp(s.p[0] - goals[0].p[0], s.p[1] - goals[0].p[1]))) > 60; for (const [greed, most, guide] of [...far ? [] : [[1.6, 5e5, true]], [2.5, 1.5e6, true], [3.5, 2.5e6, true], ...far ? [[6, 2.5e6, true], [10, 2.5e6, true]] : [], [1.8, 1e6, false], [3, 2e6, false]]) { W.route.near = {}; r = W.route({...o, greed, most: most * (far ? 5 : 2) /* longer ways, since what is in sight is barred */, guide}); if (process.env.LOG) say(`${e.id}, greed ${greed}${guide ? ' guided' : ''}: ${r ? r.tries + ' steps' : 'none, ' + JSON.stringify(W.route.near) + ' ' + JSON.stringify(W.route.reach)}`); if (r) break; }
    if (!r && strict) { strict = false; say(`${e.id}: no way out of sight; now with as little in sight as may be`); continue; }
    if (!r) { why.push(`no way, nearest ${JSON.stringify(W.route.near)} ${JSON.stringify(W.route.reach)}`); break; }
    const s = starts[r.start], g = r.end.g, q = {...e, from: [s.id ?? list(e.from)[0], ...list(e.from).slice(1)], path: [...head, ...ends(r.path, s.p, g.r ? r.path.at(-1) : g.p), ...(g.tail ?? [])].map(p => p.map(r4))}; q.bend = bends(q, g); const bad = trouble(q);
    if (part && !bad.length) { say(`  ${e.id} to ${q.path.at(-1)}${strict ? '' : ', partly in sight'}`); return {e: q, s, g}; }
    if (!bad.length) { const w = work(q), holes = passes(w).filter(c => !c.open).map(c => ({what: c.name, at: c.p.map(r4), by: 'steel tube filled with bitumen', d: r4(e.size + .03)})); if (holes.length) q.through = holes; add(q); W.layRun(W.work(q, 'electrical', () => {})); say(`${q.id}: ${w.length.toFixed(1)} m from ${q.from[0]}, ${q.path.length} points${t ? `, try ${t + 1}` : ''}`); return {e: q, s, g}; }
    why.push(bad.slice(0, 4).map(b => b.t + (b.at ? ' at ' + b.at.map(v => v.toFixed(2)).join(' ') : '')).join('; '));
    if (process.env.LOG) say(`  touches ${why.at(-1).slice(0, 260)}`);
    const spots = bad.filter(b => b.at); if (goals.length > 1 && (!spots.length || spots.some(b => hyp(b.at[0] - g.p[0], b.at[1] - g.p[1]) < .3))) { goals = goals.filter(q => q !== g); continue; } if (!spots.length) { // A leg too short for its bends says where it begins: not that corner again.
      const legs = bad.map(b => /the leg from ([-\d.]+), ([-\d.]+), ([-\d.]+)/.exec(b.t)).filter(Boolean).map(m => m.slice(1, 4).map(Number)).filter(c => [s.p, g.p].every(p => hyp(...sub(c, p)) > .05));
      if (legs.length) for (const c of legs) bars.push([...c, Math.min(.05 + .015 * t, .14)]); else bars.push([...q.path[Math.min(2, q.path.length - 1)], .12]);
    } for (const b of spots) if ([s.p, g.p].some(p => hyp(...sub(b.at, p)) < .12)) { if (t) bars.push([...b.at, .03 + .008 * Math.min(t, 6)]); } else if (/^steel (beam|girder)/.test(b.t)) bars.push({[/beam/.test(b.t) ? 'beam' : 'girder']: true, at: b.at, n: t}); else bars.push([...b.at, .06 + .03 * Math.min(t, 4)]);
  }
  lost.push({id: e.id, why: why.slice(-4)}); say(`${e.id}: NO WAY. ${why.slice(-3).join(' | ')}`); return null;
}

// --- a box by a wall, clear of doors and of all that lies there ------------------------------------
function stand(b) {
  const ref = x => headAt(b.d, x), far = .16, spots = N.places(b.d).map(c => ({...c, v: hyp(c.x - b.near[0], c.y - b.near[1]) + (c.kind === 1 ? 1 : 0) + (/bath|-wc|closet|cabin|stateroom|entrance|saloon|dining|lounge|smok|palm|reading|library|restaurant|cafe|gym|stair/.test(c.room) || W.site.room([c.x, c.y, deckZ(b.d, c.x, c.y) + 1.9])?.fine ? 7 : 0) /* rather not in the passengers' fine rooms */ + (showsAtPoint([c.x, c.y, headAt(b.d, c.x) - .3], .036) ? 6 : 0) /* nor where its cables would be in sight */})).filter(c => c.v < 16).sort((p, q) => p.v - q.v);
  for (const c of spots) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const q = W.snap([c.x + i * .1, c.y + j * .1, 0], ref), p = W.snap([q[0], q[1], deckZ(b.d, q[0], q[1]) + 1.9], ref), [wx, wy] = W.wallsAt(b.d, p[0], p[1]), okx = wx > .105 && wx < .055 + far, oky = wy > .105 && wy < .055 + far; if (okx === oky) continue;
    const w = okx ? .95 : .11, h = okx ? .11 : .95, u = okx ? [1, 0, 0] : [0, 1, 0], lo = [p[0] - w / 2, p[1] - h / 2, p[2] - .8], hi = [p[0] + w / 2, p[1] + h / 2, p[2]]; if (b.tried?.some(t => hyp(t[0] - p[0], t[1] - p[1]) < 1.2)) continue;
    if (atHose(b.d, lo, hi) || !W.isFree(lo, hi) || !W.isFree([lo[0], lo[1], p[2]], [hi[0], hi[1], Math.min(p[2] + .35, headAt(b.d, p[0]) - .02)]) || W.inShip(lo.map(v => v + .02), hi.map(v => v - .02))) continue;
    const at = k => [p[0] + u[0] * k, p[1] + u[1] * k, p[2]].map(r4); W.layBox(lo, hi, {id: b.id, by: 'electrical'}); return {p: p.map(r4), size: [w, h, .8], at, room: c.room};
  } return null;
}
// After every box, so that a run cut short loses only the one it was at.
function save() {
  const fresh = new Set(laid.map(e => e.id)), out = [...J.entries.filter(e => !fresh.has(e.id)), ...laid].map(({outs, ...e}) => e), {entries: _, ...top} = J;
  writeFileSync(FILE, `{\n${Object.entries(top).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('')}"entries": [\n${out.map(e => JSON.stringify(e)).join(',\n')}\n]}\n`);
}
// More joined than one feeder carries: said in the list itself, not only here.
const ATONCE = a => `Joined: ${Math.round(a)} A at full load of every machine; the feeder is sized for 520 A, the largest of the board (61/12). Inferred: not all pull at once, at most ${Math.round(52000 / a)} per cent of it together; no source gives the share.`;
const UP = [0, 1, 2, 3, 4], done = new Map();
for (const b of BOXES) {
  if (laid.length) save();
  if (only && !b.id.includes(only)) { const e = byId.get(b.id); if (e) done.set(b.id, e); continue; }
  const src = byId.get(b.from); if (!src) { lost.push({id: b.id, why: [b.from + ' is not there']}); continue; }
  const st = stand(b); if (!st) { lost.push({id: b.id, why: ['no wall for it']}); say(b.id + ': no wall for it'); continue; }
  if (process.env.LOG) say(`${b.id} stands at ${st.p}, ${st.room}`);
  const amps = load(b), name = b.id.slice(7), fed = byId.get(b.from), J0 = fed.what === 'box' && fed.joints?.out ? fed.joints : null, start = J0 ? [(fed.outs ??= [-.35, .35].map(k => fed.at.map((v, q) => r4(v + (q === (fed.size[0] > fed.size[1] ? 0 : 1) ? k : 0))))).pop()] : [.2, -.2].map(k => fed.at.map((v, q) => r4(v + (q === (fed.size[0] > fed.size[1] ? 0 : 1) ? k : 0)))), size = r4(2 * od(Math.min(amps, 520))), low = od(Math.min(amps, 520)), bend = r4(Math.max(.11, 6 * low));
  const box = {id: b.id, sys: 'el', what: 'box', at: st.p, joints: {in: st.p, em: st.at(.2), out: st.at(-.2)}, from: [], fails: ['wet', 'cut'], size: st.size, amps, ways: b.run.length, lamps: 0, room: st.room, deck: b.d, evidence: `${SB} and Fig. 127`, note: `Switch and fuse box for ${b.run.join(', ')}. The users are known; place and feeder inferred.${b.em ? ' Change-over switch to the emergency side: British report.' : ''}${amps > 520 ? ` ${ATONCE(amps)}` : ''}`, status: 'inferred', laid: 'winches', outs: [st.at(-.2), st.at(-.35), st.at(.35)]};
  const base = {sys: 'el', what: 'cable', hold: {by: 'cleat', every: .6, dir: [0, 0, 1], reach: .75}, fails: ['wet', 'cut'], status: 'inferred', laid: 'winches', evidence: `${SB}: cables from the master boxes to distribution boxes`};
  add(box); const at0 = src.what === 'box' ? new Set([src.id, ...[...all, ...laid].filter(o => list(o.from).includes(src.id) || list(o.to).includes(src.id)).map(o => o.id), ...list(src.from)]) : new Set([src.id]);
  // Not out of a master box on the side where its own lead comes in.
  const tray = byId.get(b.from.replace('/master/', '/lead/cable/')), into = tray?.path && b.from.includes('/master/') ? sub(tray.path.at(-1), tray.path.at(-2)).map(v => Math.abs(v) > .02 ? -Math.sign(v) : 0) : null, busy = into ? [W.dirOf(into)] : [];
  if (into && start.length > 1) { const k = fed.size[0] > fed.size[1] ? 0 : 1; if (into[k]) start.splice(0, 2, fed.at.map((v, q) => r4(v - (q === k ? into[k] * .2 : 0)))); }
  // A cable never leaves the ship's inside: its lattice follows the deck of the box.
  // `by`: the deck it runs along, where that is another one.
  const got = lay({...base, id: `el/feeder/cable/${name}`, from: [src.id], size, strand: low, amps, note: `Lead and return bound together. Route and size inferred.${b.by ? ` It goes along deck ${b.by}, where it is out of sight of the passengers.` : ''}` + (amps > 520 ? ' ' + ATONCE(amps) : '')}, {ref: x => headAt(b.by ?? b.d, x), via: b.via?.map(([x, y, z]) => z ? Object.assign([x, y, z], {dir: 5 /* downwards */}) : [x, y, headAt(b.by, x) - .35]), dry: b.by === 'E', bend, starts: start.map(p => ({p, id: src.id, dir: UP.filter(n => !busy.includes(n))})), goals: [{p: st.p, dir: [5]}], free: [{ids: at0, p: start[0], r: .5}, {id: b.id, p: st.p, r: .3}]});
  if (!got) continue; box.from.push(got.e.id); (src.joints ??= {at: src.at} /* where all else meets it */)[`winches/feeder/cable/${name}`] = got.e.path[0]; // where it leaves the box above
  if (b.em) for (const m of b.em) {
    const main = byId.get(m); if (!main) continue; const taps = []; for (let i = 1; i < main.path.length; i++) { const a = main.path[i - 1], v = sub(main.path[i], a), l = hyp(...v), k = [0, 1, 2].find(k => Math.abs(v[k]) > .99 * l); if (k === undefined || k === 2) continue; for (let s = .3; s < l - .3; s += .5) { const p = a.map((c, q) => c + v[q] * s / l); if (hyp(p[0] - st.p[0], p[1] - st.p[1]) < 14) taps.push({p, id: m, dir: k === 0 ? [2, 3, 4, 5] : [0, 1, 4, 5], cost: .02 * i}); } } if (!taps.length) continue;
    const a = b.run.reduce((n, r) => n + FEED[r].amps, 0), g = lay({...base, id: `el/em/cable/${name}`, from: [m], size: r4(2 * od(a)), strand: od(a), amps: a, evidence: `${BR}: boat winches by change-over switch`, note: 'Lead and return together, laid apart from the ordinary side. Route inferred.'}, {ref: x => headAt(b.d, x), bend: r4(Math.max(.11, 6 * od(a))), starts: taps, goals: [{p: st.at(.2), dir: [5]}], free: [{id: m, p: [0, 0, 0], r: 1e9}, {id: b.id, p: st.p, r: .6}]});
    if (g) { box.from.push(g.e.id); break; }
  }
  for (const r of b.run) {
    const f = FEED[r], under = plan.decks ? null : null; void under; const D = ['boat', 'A', 'B', 'C', 'D'], below = D[D.indexOf(f.d) + 1], d1 = r4(2 * od(f.amps)), bend = r4(Math.max(.11, 6 * od(f.amps))), out = box.outs.shift();
    // Only holes where no beam or girder lies under the deck, the six nearest the joint.
    const goals = f.at.map(t => { const p = t[0], top = headAt(below, p[0]) - bend - .12; return {p: [p[0], p[1], top], dir: [0, 1, 2, 3, 4], tail: t, at: t.at(-1)}; }).filter(q => !steel({id: 'try', sys: 'el', what: 'cable', path: [q.p, q.tail[0]], size: d1, bend: 0}).length).sort((p, q) => r.startsWith('crane') ? hyp(p.p[0] - out[0], p.p[1] - out[1]) - hyp(q.p[0] - out[0], q.p[1] - out[1]) : 0).slice(0, 36).flatMap(q => [0, .12, .26].map(low => ({...q, p: [q.p[0], q.p[1], q.p[2] - low]}))); // each at three heights: room to turn under what lies there
    if (!goals.length) { lost.push({id: f.id, why: ['steel under every hole']}); say(f.id + ': steel under every hole'); continue; }
    const g = lay({...base, id: `el/deck/cable/${r.replace('/', '-')}`, from: [b.id], to: [f.id], size: d1, strand: od(f.amps), amps: f.amps, evidence: f.evidence, note: 'Lead and return together, up through the deck in a tube. Way and size inferred.'}, {ref: x => headAt(b.d, x), bend, starts: [{p: out, dir: UP}], goals, free: [{ids: new Set([b.id, ...laid.filter(o => list(o.from).includes(b.id) || list(o.to).includes(b.id)).map(o => o.id), ...box.from]), p: out, r: .5}]});
    if (g) add({id: f.id, sys: 'el', what: 'motor', at: g.g.at, from: [g.e.id], fails: ['wet', 'cut'], amps: f.amps, evidence: f.evidence, note: f.note, status: f.id.includes('crane') ? 'sister' : 'inferred', laid: 'winches'}), box.joints[r.replace('/', '-')] = out;
  }
}
save();
say(`${laid.filter(e => e.what === 'motor').length} machines fed, ${laid.filter(e => e.path).length} cables, ${laid.filter(e => e.path).reduce((n, e) => n + work(e).length, 0).toFixed(0)} m; ${lost.length} without a way`); for (const l of lost) console.log(l.id, JSON.stringify(l.why).slice(0, 900));
