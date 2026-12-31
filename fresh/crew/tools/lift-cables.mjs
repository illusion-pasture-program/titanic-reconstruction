// Lays the cables of the passenger lifts: from a master box to a switch and fuse box near them, and from
// there up through the deck to the controller of each lift engine. The way of laying is winch-cables.mjs's.
//
//   FRESH_RUNS=<folder with a copy> node --max-old-space-size=8000 fresh/crew/tools/lift-cables.mjs [part of a name] --as cabin-wires
//
// Writes only to a copy. May run again: what it laid before (`laid: lifts`) is taken out first; with a
// name, only what has it. FIRST=, SECOND= name another master box.
//
// Known: the lifts are electric, with an enclosed shunt motor of 6 b.h.p. at 500 turns (The Shipbuilder
// 1911); cables from the feeder board end in master boxes on each deck, from which switch and fuse boxes
// are fed (p0303, p0304). Inferred: which master box, the two boxes and their places, the ways, and the
// current, 6 b.h.p. at 100 V over .88 for the motor. The master boxes of A and the boat deck carried
// nothing before, those of B and C have nothing to spare.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {argv, writeFileSync} from './runs-lock.mjs';
import * as W from './electrical-route.mjs';
import * as N from './electrical-net.mjs';
import {RUNS_AT, entries} from '../../ship/networks.mjs';
import {deckZ, headAt, plan} from '../../ship/plan.mjs';
import {passes, work} from '../../ship/systems.mjs';
import {clashes} from './runs-clash.mjs';
import {field} from './steel-cross.mjs';
import {close, inClosed} from './casings-closed.mjs';
import {lift} from '../../ship/hoist/numbers.mjs';
import {FEED as FEEDAT} from '../../ship/hoist/rest.mjs';

const dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const FILE = dir.replace(/[\\/]$/, '') + '/electrical.json', only = argv[2], J = JSON.parse(readFileSync(FILE, 'utf8')), began = Date.now(), say = t => console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(4)} s ${t}`);
const r4 = v => +v.toFixed(4), hyp = Math.hypot, list = v => v == null ? [] : [v].flat(), sub = (a, b) => a.map((v, k) => v - b[k]), PS = s => s > 0 ? 'p' : 's';
const SB = 'Shipbuilder 1911, p0304', BR = 'British report, BOTReport/botRepElec.php';
// Copper at 1,000 A to the square inch, as electrical-runs.mjs has it: outside of one lead.
const od = a => { const sq = Math.max(a, 6) * .64516, cu = 1.15 * Math.sqrt(4 * sq / Math.PI); return +Math.max(.01, (cu + 8 + 4 * Math.min(1, a / 520)) / 1000).toFixed(4); };
const AMPS = Math.round(6 * 746 / 100 / .88);

// --- the machines ------------------------------------------------------------------------
const FEED = {}; // name -> {at, deck, amps}; at: where it may come up through the deck, each as the points from there to the joint
// The panel of the controller stands on the side of the machine away from the shaft: the cable comes up right
// under its box, or beside or before it, and then goes level over the deck to the box.
function ways(q) { const f = FEEDAT(q), [ox, oy, oz, t] = q.place, c = Math.cos(t), n = Math.sin(t), put = (u, v) => [ox + u * c - v * n, oy + u * n + v * c, oz + f[2]].map(r4), j = put(f[0], f[1]), out = [[j]];
  for (const [du, dv] of [[0, -1], [1, 0], [-1, 0]]) for (let d = .2; d < .71; d += .08) out.push([put(f[0] + du * d, f[1] + dv * d), j]);
  // Under the second-class engine the opening of the stairs begins at x 59.6. The cable comes up abaft it, still within
  // the house over the lift (x 58.9 to 62.5: LIFT_HOUSE in house-plan.mjs), clear of its door.
  if (q.id === 'second') for (let d = 1; d < 1.5; d += .1) for (const v of [0, -.1, -.2]) out.push([put(f[0] - d, f[1] + v), ...v ? [put(f[0] - .3, f[1] + v)] : [], j]); return out; }
for (const id of ['first-0', 'first-1', 'first-2', 'second']) FEED['lift/' + id] = {id: 'el/lift/' + id, at: ways(lift(id)), below: id === 'second' ? 'boat' : 'A', amps: AMPS, evidence: lift(id).evidence, note: `prop/hoist-passenger, lift ${id}: the box at the foot of its controller, where the cable of the ship comes in. Fuses and contactors on its slate, and the conduit from there to the motor, are in the object. Current worked out from the printed power.`};

// --- the boxes: where, what feeds them, what hangs on them ----------------------------------
// Both stand beside the engines, and no cable is seen in a room of the passengers (#3707). Each feeder comes over the
// working decks to the foot of a shaft and goes up inside it. `stand`: the middle of the box's top, its size; `lead`: where
// on the top each cable enters, from the middle along x; `goal`: where the router ends, outside the shaft; `tail`: from
// there to the box; `last`: from the box to the controller. On its way to the joint each lies along wall and floor.
const J0 = id => FEED['lift/' + id].at[0][0], Z0 = 28.571; // .115 over the floor of the gear room, the height of the joints
const BOXES = [
  // First class: E, port, the working passage; up behind the car to port, .22 wide between it and the back of the shaft (the
  // weight hangs on its port side), under the boat deck .33 forward into the gear room, which begins there. Port wall: no door.
  {id: 'el/box/lifts-first', d: 'boat', via: 'E', room: 'gear room of the first-class lifts', from: process.env.FIRST ?? 'el/master/F-p', run: ['lift/first-0', 'lift/first-1', 'lift/first-2'],
    stand: {p: [168, 2.89, 30.36], size: [.95, .11, .8]}, lead: {in: -.35, 'lift/first-0': -.1, 'lift/first-1': .125, 'lift/first-2': .35},
    goal: {p: [165.79, 3.4, 16.25], along: [0, -1, 0]}, tail: [[165.79, 2.89, 16.25], [165.79, 2.89, 28], [166.12, 2.89, 28], [166.12, 2.89, 30.64], [167.65, 2.89, 30.64], [167.65, 2.89, 30.36]],
    last: Object.fromEntries([['first-0', 167.9, .37, 168.92], ['first-1', 168.125, .25, 168.77], ['first-2', 168.35, .13, 168.62]].map(([id, x, up, down]) => ['lift/' + id, [[x, 2.89, 30.36], [x, 2.89, 30.36 + up], [down, 2.89, 30.36 + up], [down, 2.89, Z0], [down, J0(id)[1], Z0], J0(id)]]))},
  // Second class: under F to the pit; up in the forward corner of the shaft, behind the weight, into the house over it.
  {id: 'el/box/lift-second', d: 'boat', via: 'G', room: 'house over the second-class lift', from: process.env.SECOND ?? 'el/master/G-p', run: ['lift/second'],
    // Box and way down stand to either side of the round light in that wall, x 60.05 (#3713).
    stand: {p: [59.41, -.9, 32.8], size: [.95, .11, .8]}, lead: {in: 0, 'lift/second': .2},
    goal: {p: [61.72, -.5, 10.6], along: [0, -1, 0]}, tail: [[61.72, -.84, 10.6], [61.72, -.84, 33.12], [59.41, -.9, 33.12], [59.41, -.9, 32.8]],
    last: {'lift/second': [[59.61, -.9, 32.8], [59.61, -.9, 32.93], [60.3, -.9, 32.93], [60.3, -.9, J0('second')[2]], [60.3, J0('second')[1], J0('second')[2]], J0('second')]}},
];
const load = b => b.run.reduce((n, r) => n + FEED[r].amps, 0) + BOXES.filter(q => q.from === b.id).reduce((n, q) => n + load(q), 0);

// --- what lies there --------------------------------------------------------------------------
const mine = e => e.laid === 'lifts', named = e => !only || BOXES.some(b => b.id.includes(only) && (e.id.endsWith(b.id.slice(7)) || b.run.some(r => e.id.endsWith(r) || e.id.endsWith(r.replace('/', '-')))));
const gone = new Set(J.entries.filter(e => mine(e) && named(e)).map(e => e.id)); J.entries = J.entries.filter(e => !gone.has(e.id));
for (const e of J.entries) for (const k of Object.keys(e.joints ?? {})) if ([...gone].some(id => k === 'lifts/' + id.slice(3))) delete e.joints[k];
const rest = entries().filter(e => !gone.has(e.id)), byId = new Map(rest.map(e => [e.id, e])); for (const e of J.entries) byId.set(e.id, e); const all = [...byId.values()], laid = [], steel = field(), lost = [];
{ const there = new Set(W.others.map(e => e.id)); let n = 0; for (const e of all) if (!there.has(e.id)) { if (e.path) { if (!e.inside) try { W.layRun(W.work(e, 'electrical', () => {})); n++; } catch (x) { say(`${e.id} is not laid: ${x.message}`); } } else if (Array.isArray(e.size) && e.size.length === 3) W.layBox([e.at[0] - e.size[0] / 2, e.at[1] - e.size[1] / 2, e.at[2] - e.size[2]], [e.at[0] + e.size[0] / 2, e.at[1] + e.size[1] / 2, e.at[2]], {id: e.id, by: 'electrical'}); } say(`${n} runs of the lists stand beside the ${W.others.length} of the router`); }
// No feeder of a lift through the casings of engines, turbine or boilers: what stands in there is in no list.
close(W);
const add = e => { laid.push(e); byId.set(e.id, e); return e; };

const near = w => { const lo = [0, 1, 2].map(k => Math.min(...w.line.map(p => p[k])) - .4), hi = [0, 1, 2].map(k => Math.max(...w.line.map(p => p[k])) + .4); return [...all, ...laid].filter(o => { const q = o.path ?? [o.at]; return [0, 1, 2].every(k => Math.min(...q.map(p => p[k])) < hi[k] && Math.max(...q.map(p => p[k])) > lo[k]); }); };
function trouble(e) {
  const w = work(e), set = new Set(near(w)); for (const o of [...set, e]) for (const id of [...list(o.from), ...list(o.to), ...list(o.needs), ...list(o.inside)]) if (byId.has(id)) set.add(byId.get(id));
  return [...w.bad.map(t => ({t})), ...inClosed(w, ['lift', 'stairs']) /* it goes up in the shaft it serves */.filter(c => c.long > .06).map(c => ({t: `inside the ${c.id}`, at: c.at})),...clashes([...set, e], {only: new Set([e.id])}).map(c => ({t: `${c.a === e.id ? c.b : c.a}, ${(c.deep * 1000).toFixed(0)} mm`, at: c.at})), ...steel(e, w).map(c => ({t: 'steel ' + (c.steel ?? c.id ?? ''), at: c.at}))];
}
function ends(path, a, b) { // the lattice stands up to .05 from the true ends: taken up by the first leg that runs along it
  const P = path.map(p => [...p]); for (const [from, to, step] of [[0, a, 1], [P.length - 1, b, -1]]) { const off = to.map((v, k) => v - P[from][k]); for (let i = from; i >= 0 && i < P.length; i += step) { if (i !== from) { const v = path[i].map((c, k) => Math.abs(c - path[i - step][k])); for (let k = 0; k < 3; k++) if (v[k] > .09 && v[k] > .9 * Math.max(...v) || Math.max(...v) > 1.5) off[k] = 0; } if (off.every(v => Math.abs(v) < 1e-6)) break; P[i] = P[i].map((v, k) => v + off[k]); } }
  return P.filter((p, i) => !i || hyp(...sub(p, P[i - 1])) > .004).map(p => p.map(r4));
}
// One cable: from any of `starts` to any of `goals`, then on through `tail`. Tried as the tests will try it; where it touches, that spot is barred and the way sought again.
function lay(e, {starts, goals, free, ref, bend}) {
  // Under a machine the two leads part, so the last corners are turned by the single one.
  const bars = [], why = [], bends = (q, g) => { const n = q.path.length - 2, t = g.tail?.length ?? 0; return t < 2 ? bend : Array.from({length: n}, (_, i) => i >= n - t + 1 ? bend : bend); }; for (let t = 0; t < 120; t++) {
    const bar = (x, y, z) => bars.some(q => q.beam ? Math.abs(x - q.at[0]) < .16 && Math.abs(y - q.at[1]) < 4 && Math.abs(z - q.at[2]) < .045 + .02 * q.n : q.girder ? Math.abs(y - q.at[1]) < .12 && Math.abs(x - q.at[0]) < 6 && Math.abs(z - q.at[2]) < .045 + .02 * q.n : hyp(x - q[0], y - q[1], z - q[2]) < q[3]), o = {ref, d: e.size, r: bend, free, bar, starts: starts.map(s => ({...s, p: W.snap(s.p, ref)})), goals: goals.map(g => ({p: W.snap(g.p, ref), ...(g.dir && {dir: g.dir}), g}))};
    let r = null; const far = Math.min(...starts.map(s => hyp(s.p[0] - goals[0].p[0], s.p[1] - goals[0].p[1]))) > 60; for (const [greed, most, guide] of [...far ? [] : [[1.6, 5e5, true]], [2.5, 1.5e6, true], [3.5, 2.5e6, true], [1.8, 1e6, false], [3, 2e6, false]]) { W.route.near = {}; r = W.route({...o, greed, most, guide}); if (process.env.LOG) say(`${e.id}, greed ${greed}${guide ? ' guided' : ''}: ${r ? r.tries + ' steps' : 'none, ' + JSON.stringify(W.route.near) + ' ' + JSON.stringify(W.route.reach)}`); if (r) break; }
    if (!r) { why.push(`no way, nearest ${JSON.stringify(W.route.near)} ${JSON.stringify(W.route.reach)}`); break; }
    const s = starts[r.start], g = r.end.g, q = {...e, from: [s.id ?? list(e.from)[0], ...list(e.from).slice(1)], path: [...ends(r.path, s.p, g.p), ...(g.tail ?? [])].map(p => p.map(r4))}; q.bend = bends(q, g); const bad = trouble(q);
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
  const ref = x => headAt(b.d, x), far = .16, spots = N.places(b.d).map(c => ({...c, v: hyp(c.x - b.near[0], c.y - b.near[1]) + (c.kind === 1 ? 1 : 0) + (/entrance|saloon|dining|lounge|smok|palm|reading|library|restaurant|cafe|gym|stair/.test(c.room) || W.site.room([c.x, c.y, deckZ(b.d, c.x, c.y) + 1.9])?.fine ? 7 : 0) /* rather not in the passengers' fine rooms */})).filter(c => c.v < 16).sort((p, q) => p.v - q.v);
  for (const c of spots) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const q = W.snap([c.x + i * .1, c.y + j * .1, 0], ref), p = W.snap([q[0], q[1], deckZ(b.d, q[0], q[1]) + 1.9], ref), [wx, wy] = W.wallsAt(b.d, p[0], p[1]), okx = wx > .105 && wx < .055 + far, oky = wy > .105 && wy < .055 + far; if (okx === oky) continue;
    const w = okx ? .95 : .11, h = okx ? .11 : .95, u = okx ? [1, 0, 0] : [0, 1, 0], lo = [p[0] - w / 2, p[1] - h / 2, p[2] - .8], hi = [p[0] + w / 2, p[1] + h / 2, p[2]]; if (b.tried?.some(t => hyp(t[0] - p[0], t[1] - p[1]) < 1.2)) continue;
    if (!W.isFree(lo, hi) || !W.isFree([lo[0], lo[1], p[2]], [hi[0], hi[1], Math.min(p[2] + .35, headAt(b.d, p[0]) - .02)]) || W.inShip(lo.map(v => v + .02), hi.map(v => v - .02))) continue;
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
  const st = b.stand ? {...b.stand, room: b.room, at: k => b.stand.p.map((v, i) => r4(v + (i ? 0 : k)))} : stand(b); if (b.stand) W.layBox(st.p.map((v, k) => v - (k === 2 ? st.size[2] : st.size[k] / 2)), st.p.map((v, k) => v + (k === 2 ? 0 : st.size[k] / 2)), {id: b.id, by: 'electrical'}); if (!st) { lost.push({id: b.id, why: ['no wall for it']}); say(b.id + ': no wall for it'); continue; }
  if (process.env.LOG) say(`${b.id} stands at ${st.p}, ${st.room}`);
  const amps = load(b), name = b.id.slice(7), fed = byId.get(b.from), J0 = fed.what === 'box' && fed.joints?.out ? fed.joints : null, start = J0 ? [(fed.outs ??= [-.35, .35].map(k => fed.at.map((v, q) => r4(v + (q === (fed.size[0] > fed.size[1] ? 0 : 1) ? k : 0))))).pop()] : [.2, -.2].map(k => fed.at.map((v, q) => r4(v + (q === (fed.size[0] > fed.size[1] ? 0 : 1) ? k : 0)))), size = r4(2 * od(Math.min(amps, 520))), low = od(Math.min(amps, 520)), bend = r4(Math.max(.11, 6 * low));
  const box = {id: b.id, sys: 'el', what: 'box', at: st.p, joints: b.lead ? {in: st.at(b.lead.in)} : {in: st.p, em: st.at(.2), out: st.at(-.2)}, from: [], fails: ['wet', 'cut'], size: st.size, amps, ways: b.run.length, lamps: 0, room: st.room, deck: b.d, evidence: `${SB} and Fig. 127`, note: `Switch and fuse box for ${b.run.join(', ')}. The users are known; place and feeder inferred.${b.em ? ' Change-over switch to the emergency side: British report.' : ''}${amps > 520 ? ` ${ATONCE(amps)}` : ''}`, status: 'inferred', laid: 'lifts', outs: [st.at(-.2), st.at(-.35), st.at(.35)]};
  const base = {sys: 'el', what: 'cable', hold: {by: 'cleat', every: .6, dir: [0, 0, 1], reach: .75}, fails: ['wet', 'cut'], status: 'inferred', laid: 'lifts', evidence: `${SB}: cables from the master boxes to distribution boxes`};
  add(box); const at0 = src.what === 'box' ? new Set([src.id, ...[...all, ...laid].filter(o => list(o.from).includes(src.id) || list(o.to).includes(src.id)).map(o => o.id), ...list(src.from)]) : new Set([src.id]);
  // Not out of a master box on the side where its own lead comes in.
  const tray = byId.get(b.from.replace('/master/', '/lead/cable/')), into = tray?.path && b.from.includes('/master/') ? sub(tray.path.at(-1), tray.path.at(-2)).map(v => Math.abs(v) > .02 ? -Math.sign(v) : 0) : null, busy = into ? [W.dirOf(into)] : [];
  if (into && start.length > 1) { const k = fed.size[0] > fed.size[1] ? 0 : 1; if (into[k]) start.splice(0, 2, fed.at.map((v, q) => r4(v - (q === k ? into[k] * .2 : 0)))); }
  // A cable never leaves the ship's inside: its lattice follows the deck of the box.
  const got = lay({...base, id: `el/feeder/cable/${name}`, from: [src.id], size, strand: low, amps, note: 'Lead and return bound together. Route and size inferred.' + (amps > 520 ? ' ' + ATONCE(amps) : '')}, {ref: x => headAt(b.via ?? b.d, x), bend, starts: start.map(p => ({p, id: src.id, dir: UP.filter(n => !busy.includes(n))})), goals: b.goal ? [{p: b.goal.p, dir: [W.dirOf(b.goal.along)], tail: b.tail}] : [{p: st.p, dir: [5]}], free: [{ids: at0, p: start[0], r: .5}, {id: b.id, p: st.p, r: .3}]});
  if (!got) continue; box.from.push(got.e.id); (src.joints ??= {at: [...src.at]} /* without a list its place is the joint; with one it has to be named */)[`lifts/feeder/cable/${name}`] = got.e.path[0]; // where it leaves the box above
  if (b.em) for (const m of b.em) {
    const main = byId.get(m); if (!main) continue; const taps = []; for (let i = 1; i < main.path.length; i++) { const a = main.path[i - 1], v = sub(main.path[i], a), l = hyp(...v), k = [0, 1, 2].find(k => Math.abs(v[k]) > .99 * l); if (k === undefined || k === 2) continue; for (let s = .3; s < l - .3; s += .5) { const p = a.map((c, q) => c + v[q] * s / l); if (hyp(p[0] - st.p[0], p[1] - st.p[1]) < 14) taps.push({p, id: m, dir: k === 0 ? [2, 3, 4, 5] : [0, 1, 4, 5], cost: .02 * i}); } } if (!taps.length) continue;
    const a = b.run.reduce((n, r) => n + FEED[r].amps, 0), g = lay({...base, id: `el/em/cable/${name}`, from: [m], size: r4(2 * od(a)), strand: od(a), amps: a, evidence: `${BR}: boat winches by change-over switch`, note: 'Lead and return together, laid apart from the ordinary side. Route inferred.'}, {ref: x => headAt(b.d, x), bend: r4(Math.max(.11, 6 * od(a))), starts: taps, goals: [{p: st.at(.2), dir: [5]}], free: [{id: m, p: [0, 0, 0], r: 1e9}, {id: b.id, p: st.p, r: .6}]});
    if (g) { box.from.push(g.e.id); break; }
  }
  for (const r of b.run) {
    const f = FEED[r], below = f.below, d1 = r4(2 * od(f.amps)), bend = r4(Math.max(.11, 6 * od(f.amps))), out = box.outs.shift();
    if (b.last) { // its way is given: only tried, as every other
      const q = {...base, id: `el/deck/cable/${r.replace('/', '-')}`, from: [b.id], to: [f.id], path: b.last[r].map(p => p.map(r4)), size: d1, strand: od(f.amps), amps: f.amps, evidence: f.evidence, note: 'Lead and return together, along wall and floor to the controller. Way and size inferred.', bend}, bad = trouble(q);
      box.joints[r.replace('/', '-')] = q.path[0]; add(q); add({id: f.id, sys: 'el', what: 'motor', at: q.path.at(-1), from: [q.id], fails: ['wet', 'cut'], amps: f.amps, evidence: f.evidence, note: f.note, status: 'inferred', laid: 'lifts'}); W.layRun(W.work(q, 'electrical', () => {}));
      if (bad.length) { lost.push({id: q.id, why: bad.map(v => v.t + ' at ' + v.at)}); say(`${q.id} touches ${JSON.stringify(bad).slice(0, 400)}`); } else say(`${q.id}: ${work(q).length.toFixed(1)} m`); continue; }
    // Only holes where no beam or girder lies under the deck, the six nearest the joint.
    const goals = f.at.map(t => { const p = t[0], top = headAt(below, p[0]) - bend - .12; return {p: [p[0], p[1], top], dir: [0, 1, 2, 3, 4], tail: t, at: t.at(-1)}; }).filter(q => !steel({id: 'try', sys: 'el', what: 'cable', path: [q.p, q.tail[0]], size: d1, bend: 0}).length).sort((p, q) => r.startsWith('crane') ? hyp(p.p[0] - out[0], p.p[1] - out[1]) - hyp(q.p[0] - out[0], q.p[1] - out[1]) : 0).slice(0, 36).flatMap(q => [0, .12, .26].map(low => ({...q, p: [q.p[0], q.p[1], q.p[2] - low]}))); // each at three heights: room to turn under what lies there
    if (!goals.length) { lost.push({id: f.id, why: ['steel under every hole']}); say(f.id + ': steel under every hole'); continue; }
    const g = lay({...base, id: `el/deck/cable/${r.replace('/', '-')}`, from: [b.id], to: [f.id], size: d1, strand: od(f.amps), amps: f.amps, evidence: f.evidence, note: 'Lead and return together, up through the deck in a tube. Way and size inferred.'}, {ref: x => headAt(b.d, x), bend, starts: [{p: out, dir: UP}], goals, free: [{ids: new Set([b.id, ...laid.filter(o => list(o.from).includes(b.id) || list(o.to).includes(b.id)).map(o => o.id), ...box.from]), p: out, r: .5}]});
    if (g) add({id: f.id, sys: 'el', what: 'motor', at: g.g.at, from: [g.e.id], fails: ['wet', 'cut'], amps: f.amps, evidence: f.evidence, note: f.note, status: 'inferred', laid: 'lifts'}), box.joints[r.replace('/', '-')] = out;
  }
}
save();
say(`${laid.filter(e => e.what === 'motor').length} machines fed, ${laid.filter(e => e.path).length} cables, ${laid.filter(e => e.path).reduce((n, e) => n + work(e).length, 0).toFixed(0)} m; ${lost.length} without a way`); for (const l of lost) console.log(l.id, JSON.stringify(l.why).slice(0, 900));
