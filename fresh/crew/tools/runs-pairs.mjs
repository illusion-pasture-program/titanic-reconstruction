// Pairs of runs that lay in one place (tests/fresh-runs-clash.test.js), taken apart by their cause in the
// lists as they stand. Of 46 on 26 December:
//   trunks    the cables of D and C stood behind those of B to port, and what left the lower trunk brushed
//             the column beside it: their places in the trunkways, runs-lanes.mjs
//   level     a cable that leaves its tray sloped at once, through the one beside it: it now leaves level,
//             and slopes outside the tray
//   aside     a tray with all its cables a hand's breadth aside where a duct, a pipe or a box stands
//   places    single runs: the corners where two of one kind crossed at one height or began at one point
//   apart     what is left, by the mender of runs-steel.mjs: along its own way, 2 cm to a side
//   branches  steam and exhaust branches so close on their main that their flanges met, and the centre boiler
//             of room 2, whose steam goes to starboard
// Fresh and salt water, and waste, are laid by runs-sanitary.mjs and plumbing-*-runs.mjs and are not touched.
//
//   copy crew/runs to a folder of your own, then
//   FRESH_RUNS=<copy> node fresh/crew/tools/runs-pairs.mjs      and runs-lock.mjs put
//   FRESH_RUNS=<copy> node fresh/crew/tools/switchboard-runs.mjs   between the two, for the feet of the trunkways
//
// Run it after the makers of the lists. A second run changes nothing. All ways stay `inferred`.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {isLive, writeFileSync} from './runs-lock.mjs';

const dir = process.env.FRESH_RUNS; if (!dir || isLive(join(dir, 'x.json'))) { console.error('Name a copy: FRESH_RUNS=<folder>'); process.exit(2); }
const {entries} = await import('../../ship/networks.mjs'), {work} = await import('../../ship/systems.mjs'), {trunks, bends} = await import('./runs-lanes.mjs'), {clashes} = await import('./runs-clash.mjs'), {clearSteel} = await import('./runs-steel.mjs');
const NAMES = ['electrical', 'plumbing-pumps', 'bridge', 'machinery', 'machinery-drawn', 'galley-branches'], files = new Map(NAMES.map(n => [n, JSON.parse(readFileSync(join(dir, n + '.json'), 'utf8'))])), rowsOf = n => { const j = files.get(n); return Array.isArray(j) ? j : [...j.entries ?? [], ...j.plant ?? [], ...j.things ?? [], ...j.runs ?? []]; };
const mine = new Map(NAMES.flatMap(n => rowsOf(n).map(e => [e.id, e]))), was = new Map([...mine].map(([id, e]) => [id, JSON.stringify(e)])), row = id => { const e = mine.get(id); if (!e) throw Error('no ' + id); return e; };
const L = v => [].concat(v ?? []), len = Math.hypot, off = (p, q) => len(...p.map((v, k) => v - q[k])), r4 = p => p.map(v => Math.round(v * 1e4) / 1e4), changed = e => JSON.stringify(e) !== was.get(e.id), all = () => entries().map(e => mine.has(e.id) ? {by: e.by, ...mine.get(e.id)} : e), near = (p, q, d = .02) => off(p, q) < d;
// Bends as they were, or each as wide as its two legs let it be.
const fit = (e, path, r = Math.max(...L(e.bend))) => { const P = path.filter((p, i) => !i || off(p, path[i - 1]) > .003); let bad; for (const bend of [...P.length === e.path.length || !Array.isArray(e.bend) ? [e.bend] : [], P.length > 2 ? bends(P, r) : r]) { bad = work({...e, path: P, bend}).bad; if (!bad.length) { e.path = P; e.bend = bend; delete e.through; return; } } throw Error(`${e.id}: ${bad[0]}`); };

// --- the trunkways
trunks({names: ['electrical'], rows: () => [...files.get('electrical').entries], row: id => mine.get(id)}, t => console.log('  ' + t), id => /^el\/feeder\/cable\/(([GFE]-[ps]-\d|[DC]-p-1)\/1|[DC]-p-1\/2)$/.test(id));

// --- trays with their cables, aside
const aside = (tray, on, d, done) => { if (done(row(tray).path)) return; for (const e of mine.values()) if ((e.id === tray || e.inside === tray) && e.path) { let n = 0; const P = e.path.map((p, i) => i && on(p) && ++n ? r4(p.map((v, k) => v + d[k])) : p); if (n) fit(e, P); } };
// Before the elbow of the fire main at the foot of deck E, and before the corner of the after air duct of room 3.
aside('el/tray/cable/E-s-fore', p => p[0] > 104.2 && p[0] < 106.15, [0, -.03, 0], P => P.some(p => near(p, [105.7, -7.27, 15.763])));
aside('el/tray/cable/E-s-fore', p => p[0] > 141.2 && p[0] < 141.75 && p[1] < -2.9 && p[1] > -5.3, [-.03, 0, 0], P => P.some(p => near(p, [141.37, -4.84, 16.183])));
// Out of the box of deck B, past the cables that come into it.
aside('el/tray/cable/B-s-aft', p => p[0] > 75.3 && p[1] < -3.55, [0, -.06, 0], P => P.some(p => near(p, [75.4, -3.70, 24.638])));
aside('el/tray/cable/B-s-aft', p => p[0] > 75.05 && p[0] < 75.2 && p[1] < -3.55, [0, -.015, 0], P => P.some(p => near(p, [75.1, -3.655, 24.639], .005)));

// --- single places
const swap = (id, from, to, bend) => { const e = row(id), P = e.path, i = P.findIndex((p, k) => from.every((q, n) => P[k + n] && near(P[k + n], q))); if (i < 0) return; fit(e, [...P.slice(0, i), ...to, ...P.slice(i + from.length)].map(r4), bend); };
// One lead from the bridge brings current to the doors J, L and N. L left it where N does and crossed N:
// what goes farther out leaves first.
swap('signal/doors/cable/L', [[179.25, 1.5, 15.98], [179.45, 1.5, 15.98]], [[179.25, 1.2, 15.9796], [179.45, 1.2, 15.9796]]);
swap('signal/doors/cable/N', [[179.25, 1.5, 15.98], [179.425, 1.41, 15.98]], [[179.25, 1.5, 15.9796], [179.425, 1.5, 15.9798]]); row('signal/doors/cable/N').from = L(row('signal/doors/cable/N').from).map(f => f === 'signal/doors/cable/L' ? 'signal/doors/cable/J' : f);
// The telemotor pipes cross on the deck beside the steering engine: b on the higher clip, as to starboard.
{ const e = row('signal/telemotor-pipe/b'), k = e.path.findIndex(p => near(p, [1.2, .36, 20.7038], .004)); if (k > 0) fit(e, e.path.map((p, i) => i >= k - 3 && p[2] < 20.75 ? r4([p[0], p[1], p[2] + .02]) : p)); }
// The second bilge main goes over the ballast main clear of its flanges: port6 in plumbing-pumps-runs.mjs.
{ const e = row('bilge/main-fwd-port'); if (e.path.some(p => p[2] === 2.17)) fit(e, e.path.map(p => p[2] === 2.17 ? [p[0], p[1], 2.25] : p)); }
// The heaters of the private promenades: the second cable begins at the first heater, not over it.
for (const s of ['p', 's']) { const e = row(`el/heater/cable/promenade-${s}-2`), a = row(`el/heater/promenade-${s}-1`).at; if (!near(e.path[0], a, .001)) e.path = [a, ...e.path.slice(1)]; }
// The cable of the fan over the after shaft goes over the edge of the shaft, not through its side.
swap('el/fan/cable/a-fans-1', [[54.59, .25, 27.826], [56.03, .25, 27.84], [56.03, .25, 28]], [[54.59, .25, 27.826], [55.40, .25, 27.826], [55.40, .25, 28.2], [56.03, .25, 28.2], [56.03, .25, 28.0085]]);
// To the box of A before the first-class entrance, round the emergency box beside it.
swap('el/feeder/cable/A-E-D-s', [[192.5, -4.64, 28.0035], [192.5, -5.04, 28.0035]], [[192.44, -4.64, 28.0035], [192.44, -5.04, 28.0035]]);
// This one leaves downwards: heating cables lie on both sides of the tray. So the tray has a hole there.
{ const e = row('el/feeder/cable/D-N-M-s'); e.fitting ??= [{with: 'el/tray/cable/D-s-aft', at: e.path[0], what: 'bushed hole in the bottom of the tray'}]; }

// --- steam: the centre boiler of room 2
// Plate VI draws its pipe from the valve on the crown to a flange on the starboard main, over against the
// branch of the wing boilers; nothing goes to port. Rooms 3 to 5 are not drawn: they stay as they were.
{ const e = row('steam/header-2-centre'); if (e.path.at(-1)[1] > 0) { e.path = e.path.map(([x, y, z]) => [x, y ? -y : 0, z]); Object.assign(e, {to: ['steam/main-stbd-2'], evidence: 'Shipbuilder 1911, Plate VI, plan of room 2: from the valve of the centre boiler to a flange on the starboard main; Fig. 44', status: 'sister', note: 'Bore inferred.'}); } }

// --- branches with room for their flanges and a spanner between them (APART in ship/pipe-nodes.mjs)
// [run, which points, along which axis, where to]. An exhaust slants the way of the main flow, forward to
// the heaters, where there is room for it: International Marine Engineering, January 1910, p. 22.
for (const [id, pts, k, v] of [
  ['steam/pump-turbine-exhaust', [-1], 0, 78], ['steam/pump-oil-water-exhaust', [-1], 0, 77.98], ['steam/pump-fire-2-exhaust', [1, 2, 3], 0, 82.671], ['steam/pump-sanitary-2-exhaust', [-1], 0, 86.26],
  ['steam/pump-sanitary-exhaust', [-1], 0, 91.99], ['steam/pump-fresh-1-exhaust', [-1], 0, 96.845], ['steam/heater-exhaust', [0, 1, 2], 0, 99], ['steam/exhaust-starboard-feed-pump-4', [2, 3, 4], 0, 99.48],
  ['steam/pump-ballast-1-exhaust', [-1], 0, 93.06], ['steam/exhaust-port-feed-pump-4', [2, 3, 4], 0, 99.31],
  ['steam/pump-fire-2', [0], 0, 83.03], ['steam/pump-sanitary-2', [0], 0, 86.41], ['steam/aux-condenser-circ', [0], 0, 89.63], ['steam/aux-circ-a-port', [0, 1, 2], 0, 66.92],
  ['steam/plant/steam/stockpot-6', [0, 1], 1, -3.82], ['steam/plant/return/f-press-s', [-2, -1], 1, -9.61],
]) { const e = row(id), P = e.path.map(p => [...p]); for (const i of pts) P.at(i)[k] = v; if (JSON.stringify(P) !== JSON.stringify(e.path)) fit(e, P); }
// The hoist of room 4 beside the branch of the Turkish bath: off the main farther aft, and forward over the boiler front.
swap('steam/ash-hoist-4', [[152.18, -4.51, 7.84], [152.18, -4.88, 7.84], [152.18, -8.85, 7.84], [152.18, -8.85, 7.42], [152.011, -8.85, 7.3]], [[151.1, -4.51, 7.84], [151.1, -4.88, 7.84], [151.1, -8.85, 7.84], [152.011, -8.85, 7.84]]);

// --- out of the tray level
{ const now = clashes(all()), end = (e, p) => e.inside && off(e.path.at(-1), p) < .4;
  for (const c of now) { const [a, b] = [mine.get(c.a), mine.get(c.b)]; if (!a?.inside || a.inside !== b?.inside) continue; for (const e of [a, b]) if (end(e, c.at)) { const P = e.path, z = P.at(-2)[2], E = P.at(-1), kid = [...mine.values()].find(k => k.path && L(k.from).includes(e.id) && near(k.path[0], E)); if (!kid || Math.abs(E[2] - z) < .002 || Math.abs(E[2] - z) > .15) continue; const Q = [E[0], E[1], z], only = new Set([e.id, kid.id]), n = clashes(all(), {only}).length, kept = [e, kid].map(o => ({...o})); fit(e, [...P.slice(0, -1), Q]); fit(kid, [Q, ...kid.path.slice(1)]);
    // Where something else stands beside the tray at that height it stays as it was, for the last step.
    if (clashes(all(), {only}).length < n) console.log(`  level: ${e.id}`); else [e, kid].forEach((o, i) => Object.assign(o, kept[i])); } } }

// --- and what is left
{ const list = structuredClone(all()), mild = c => [c.a, c.b].every(id => mine.has(id)), left = clashes(list), ids = new Set(left.filter(mild).flatMap(c => [c.a, c.b]).filter(id => !/^el\/(tray|trunk|lead)\//.test(id))), before = new Map(list.map(e => [e.id, JSON.stringify([e.path, e.at])]));
  if (ids.size) clearSteel(list, {only: e => ids.has(e.id), runs: true, budget: 25000, tell: t => console.log('  apart: ' + t)});
  for (const e of list) if (JSON.stringify([e.path, e.at]) !== before.get(e.id)) { const o = mine.get(e.id); if (!o) { console.log('  not taken, of another list:', e.id); continue; } if (e.path) { o.path = e.path; o.bend = e.bend; delete o.through; } else o.at = e.at; } }

// --- holes where the ways now go, and the lists back, every other line as it was
{ const {holes} = await import('./runs-finish.mjs'), L2 = [...mine.values()].filter(e => changed(e) && e.path); for (const e of L2) { const old = JSON.parse(was.get(e.id)).through; if (old) e.through = old; } holes(L2); }
for (const n of NAMES) { const file = join(dir, n + '.json'); let text = readFileSync(file, 'utf8'), k = 0; for (const e of rowsOf(n)) if (changed(e)) { const old = was.get(e.id), at = text.indexOf(old); if (at < 0) { text = null; break; } text = text.slice(0, at) + JSON.stringify(e) + text.slice(at + old.length); k++; } if (text === null) { writeFileSync(file, JSON.stringify(files.get(n), null, 1) + '\n'); console.log('wrote', n, 'whole'); } else if (k) { writeFileSync(file, text); console.log('wrote', n, k, 'entries'); } }
for (const c of clashes(all())) console.log(`left ${(c.deep * 1000).toFixed(0)} mm ${c.at.map(v => v.toFixed(2)).join(' ')} ${c.a} ${c.b}`);
