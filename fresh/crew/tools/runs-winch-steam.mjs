// Steam, exhaust and drain of the three steam winches at hatches 1 and 2 (#421), in machinery.json.
//
//   FRESH_RUNS=<folder with a copy> node --max-old-space-size=8000 fresh/crew/tools/runs-winch-steam.mjs --as winches [--dry]
//
// Nearest source: the steam pipe of the windlass (runs-ground-tackle.mjs), which comes up out of the
// firemen's passage at x 229.26 and goes forward under deck C; its exhaust lies beside it. The first
// winch hangs on those two, the others on the first where that is nearer. Each drain falls into
// the exhaust of its own winch under the deck: the windlass and the capstans have no drains of
// their own in the list either. That the winches were supplied from there, and every way, size
// and joint, is inferred: no source shows it. Three steam winches at hatches 1 and 2: The
// Shipbuilder 1911, p0314.
//
// Writes only to a copy. To lay anew, run it twice: the first call only takes out what
// it laid before (`laid: winches`).
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve, join} from 'node:path';
import {argv, writeFileSync} from './runs-lock.mjs';
import * as W from './electrical-route.mjs';
import {entries} from '../../ship/networks.mjs';
import {headAt} from '../../ship/plan.mjs';
import {work} from '../../ship/systems.mjs';
import {clashes} from './runs-clash.mjs';
import {field} from './steel-cross.mjs';
import {holes} from './runs-finish.mjs';
import {WINCHES, inShip} from '../../ship/winch-places.mjs';
import {floor} from '../../ship/winches.mjs';
import winch from '../../ship/props/winch-steam.mjs';

const DIR = process.env.FRESH_RUNS, own = fileURLToPath(new URL('../runs/', import.meta.url)); if (!DIR || resolve(DIR) === resolve(own)) { console.error('Name a copy of crew/runs in FRESH_RUNS'); process.exit(2); }
const FILE = join(DIR, 'machinery.json'), text = readFileSync(FILE, 'utf8'), L = JSON.parse(text).runs.filter(e => e.laid !== 'winches'), t0 = Date.now(), say = t => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s ${t}`);
const list = v => v == null ? [] : [v].flat(), sub = (a, b) => a.map((v, k) => v - b[k]), hyp = Math.hypot, r4 = v => Math.round(v * 1e4) / 1e4;
if (JSON.parse(text).runs.length > L.length) { writeFileSync(FILE, text.slice(0, text.indexOf('"runs"')) + '"runs": [\n' + L.map(e => '  ' + JSON.stringify(e)).join(',\n') + '\n ]\n}\n'); console.log('Taken out what it laid before, for the router had read it as standing in the way. Run it once more.'); process.exit(0); }
const byId = new Map(entries().filter(e => e.laid !== 'winches' || !e.id.startsWith('steam/')).map(e => [e.id, e])); for (const e of L) byId.set(e.id, e); const all = [...byId.values()], laid = [], steel = field(), lost = [];
{ const there = new Set(W.others.map(e => e.id)); let n = 0; for (const e of all) if (!there.has(e.id) && e.path && !e.inside) try { W.layRun(W.work(e, 'electrical', () => {})); n++; } catch { /* what cannot be drawn is not in the way */ } say(`${n} runs of the lists stand beside the ${W.others.length} of the router`); }

const near = w => { const lo = [0, 1, 2].map(k => Math.min(...w.line.map(p => p[k])) - .4), hi = [0, 1, 2].map(k => Math.max(...w.line.map(p => p[k])) + .4); return [...all, ...laid].filter(o => { const q = o.path ?? [o.at]; return q[0] && [0, 1, 2].every(k => Math.min(...q.map(p => p[k])) < hi[k] && Math.max(...q.map(p => p[k])) > lo[k]); }); };
function trouble(e) {
  const w = work(e), set = new Set(near(w)); for (const o of [...set, e]) for (const id of [...list(o.from), ...list(o.to)]) if (byId.has(id)) set.add(byId.get(id));
  return [...w.bad.map(t => ({t})), ...clashes([...set, e], {only: new Set([e.id])}).map(c => ({t: `${c.a === e.id ? c.b : c.a}, ${(c.deep * 1000).toFixed(0)} mm`, at: c.at})), ...steel(e, w).map(c => ({t: 'steel ' + (c.steel ?? c.id ?? ''), at: c.at}))];
}
function ends(path, a, b) { // the lattice stands up to .05 from the true ends: taken up by the first leg that runs along it
  const P = path.map(p => [...p]); for (const [from, to, step] of [[0, a, 1], [P.length - 1, b, -1]]) { const off = to.map((v, k) => v - P[from][k]); for (let i = from; i >= 0 && i < P.length; i += step) { if (i !== from) { const v = path[i].map((c, k) => Math.abs(c - path[i - step][k])); for (let k = 0; k < 3; k++) if (v[k] > .09 && v[k] > .9 * Math.max(...v) || Math.max(...v) > 1.5) off[k] = 0; } if (off.every(v => Math.abs(v) < 1e-6)) break; P[i] = P[i].map((v, k) => v + off[k]); } }
  return P.filter((p, i) => !i || hyp(...sub(p, P[i - 1])) > .004).map(p => p.map(r4));
}
// Where a branch may leave a pipe: every .2 m along its straight legs, away from its corners, square to it.
function taps(id, box) {
  const e = byId.get(id), out = []; if (!e) throw Error('No run called ' + id);
  for (let i = 1; i < e.path.length; i++) { const a = e.path[i - 1], v = sub(e.path[i], a), l = hyp(...v), k = [0, 1, 2].find(k => Math.abs(v[k]) > .98 * l); if (k == null) continue; for (let t = .35; t < l - .3; t += .2) { const p = a.map((c, q) => r4(c + v[q] * t / l)); if (box.every(([lo, hi], q) => p[q] > lo && p[q] < hi)) out.push({p, id, dir: [0, 1, 2, 3, 4, 5].filter(n => Math.floor(n / 2) !== k)}); } }
  return out;
}
function lay(e, {starts, goals, free, bend, deck = 'C'}) {
  const ref = x => headAt(deck, x) /* the lattice reaches 17 m up and down from here */, bars = [], why = [];
  for (let t = 0; t < 60; t++) {
    const bar = (x, y, z) => bars.some(q => q.beam ? Math.abs(x - q.at[0]) < .16 && Math.abs(y - q.at[1]) < 4 && Math.abs(z - q.at[2]) < .045 + .02 * q.n : hyp(x - q[0], y - q[1], z - q[2]) < q[3]), o = {ref, d: e.size, r: bend, free, bar, hot: e.hot, starts: starts.map(s => ({...s, p: W.snap(s.p, ref)})), goals: goals.map(g => ({p: W.snap(g.p, ref), dir: g.dir, g}))};
    let r = null; for (const [greed, most, guide] of [[1.6, 5e5, false], [2.5, 1.5e6, false], [3.5, 2.5e6, false]]) { W.route.near = {}; r = W.route({...o, greed, most, guide}); if (r) break; }
    if (!r) { why.push(`no way, nearest ${JSON.stringify(W.route.near)}`); break; }
    const s = starts[r.start], g = r.end.g, q = {...e, ...(e.down ? {to: [...list(e.to)]} : {}), path: [...ends(r.path, s.p, g.p), ...(g.tail ?? [])].map(p => p.map(r4)), bend}; delete q.down; if (e.down) { q.path.reverse(); q.to = [s.id]; } else q.from = [s.id];
    // The last upright leg and the tail are one.
    q.path = q.path.filter((p, i, P) => !i || i === P.length - 1 || hyp(...[0, 1, 2].map(k => { const a = sub(p, P[i - 1]), b = sub(P[i + 1], p); return a[(k + 1) % 3] * b[(k + 2) % 3] - a[(k + 2) % 3] * b[(k + 1) % 3]; })) > 1e-5);
    const bad = trouble(q); if (!bad.length) { if (typeof holes === 'function') holes([q]); laid.push(q); byId.set(q.id, q); W.layRun(W.work(q, 'electrical', () => {})); say(`${q.id}: ${work(q).length.toFixed(1)} m, ${JSON.stringify(q.from)} to ${JSON.stringify(q.to)}, ${q.path.map(p => p.map(v => v.toFixed(2)).join(' ')).join('  ')}${t ? `, try ${t + 1}` : ''}`); return q; }
    why.push(bad.slice(0, 4).map(b => b.t + (b.at ? ' at ' + b.at.map(v => v.toFixed(2)).join(' ') : '')).join('; ')); if (process.env.LOG) say('  touches ' + why.at(-1).slice(0, 260));
    const spots = bad.filter(b => b.at), foot = g.p; if (goals.length > 1 && (spots.some(b => hyp(b.at[0] - foot[0], b.at[1] - foot[1]) < .3 && b.at[2] > foot[2] - .3) || !spots.length && g.tail.length > 1)) { goals = goals.filter(q => q !== g); continue; } if (starts.length > 1 && (!spots.length || spots.some(b => hyp(...sub(b.at, s.p)) < .3))) { starts = starts.filter(q => q !== s); continue; }
    if (!spots.length) bars.push([...q.path[Math.min(2, q.path.length - 2)], .12]); for (const b of spots) if (/^steel (beam|girder)/.test(b.t)) bars.push({beam: true, at: b.at, n: t}); else bars.push([...b.at, .06 + .03 * Math.min(t, 4)]);
  }
  lost.push(e.id); say(`${e.id}: NO WAY. ${why.slice(-3).join(' | ')}`); return null;
}

const EV = {evidence: 'The Shipbuilder 1911, p0314: three steam winches at hatches 1 and 2; places NARA 5722336', status: 'inferred', part: 'upper/winches', laid: 'winches'};
const pipe = (id, size, o) => ({id, sys: 'steam', what: 'branch', size, bore: r4(size - .04), hold: {by: 'hanger', every: 2, dir: [0, 0, 1], reach: 1.6}, fails: ['cut'], hot: true, ...EV, part: 'ground-tackle/winch-pipes' /* drawn by trades/ground-tackle.mjs */, ...o});
const NEAR = [[221, 238], [-6, 6], [18, 24.3]], done = [];
for (const id of (process.env.ORDER ?? '1,2,3').split(',').map(n => 'steam-' + n)) { // the narrowest place first
  const w = WINCHES.find(w => w.id === id), J = Object.fromEntries(Object.entries(winch.joints).map(([k, v]) => [k, inShip(w, v, floor).map(r4)])), n = id.slice(-1), name = k => `steam/winch-${n}${k ? '-' + k : ''}`;
  // Upright through the deck; or, where something lies under the joint, with a step aside between two beams of B.
  const goal = (p, size) => { const z = headAt('C', p[0]); return [[0, 0], ...[.3, .4, .5, -.3, .6, .8, 1].flatMap(v => [[0, v], [0, -v], ...(Math.abs(v) < .55 ? [[v, 0]] : [])]), ...[.3, .5].flatMap(v => [[.5, v], [.5, -v]])].filter(([u, v]) => Object.values(J).every(o => o === p || [0, .25, .5, .75, 1].every(t => hyp(p[0] + u * t - o[0], p[1] + v * t - o[1]) > .15))) /* never under the winch's next pipe */.map(([u, v]) => { if (!u && !v) return {p: [p[0], p[1], z - .20], dir: [4], tail: [p]}; const h = z - .03 - size / 2, q = [p[0] + u, p[1] + v]; return {p: [...q, h - .35], dir: [4], tail: [[...q, h], [p[0], p[1], h], p]}; }); }, thing = {id: name(), sys: 'steam', what: 'engine', at: inShip(w, [-.80, 0, .71], floor).map(r4), joints: J, from: [], ...EV, note: `Steam cargo winch at hatch ${w.hatch}, prop/winch-steam; two cylinders`};
  laid.push(thing); byId.set(thing.id, thing);
  const ask = (key, size, bend, mains, o) => { const starts = mains.flatMap(m => taps(m, NEAR)); return lay(pipe(name(key), size, o), {starts, goals: goal(J[key], size), free: starts.map(s => ({id: s.id, p: s.p, r: .32})), bend}); };
  const s = ask('steam', .09, .12, ['steam/windlass', ...done.filter(d => /-steam$/.test(d))], {to: [thing.id], note: 'From the steam pipe of the windlass. That it is fed from there, way and size: inferred.'}); if (s) { thing.from.push(s.id); done.push(s.id); }
  const x = ask('exhaust', .11, .14, ['steam/windlass-exhaust', ...done.filter(d => /-exhaust$/.test(d))], {down: true, from: [thing.id], note: 'Into the exhaust pipe of the windlass. Way and size inferred.'}); if (x) done.push(x.id);
  if (!x) { lost.push(name('drain')); continue; } const starts = taps(x.id, NEAR);
  const d = lay({...pipe(name('drain'), .034, {down: true, from: [thing.id], note: 'From the cocks of both cylinders into the winch\u2019s own exhaust pipe below the deck. Way, size and end inferred.'}), bore: .022, hold: {by: 'clip', every: 1.5, dir: [0, 0, 1], reach: 1.6}}, {starts, goals: goal(J.drain, .034), free: starts.map(s => ({id: s.id, p: s.p, r: .32})), bend: .07}); if (d) done.push(d.id);
}
if (!process.argv.includes('--dry') && !lost.length) writeFileSync(FILE, text.slice(0, text.indexOf('"runs"')) + '"runs": [\n' + [...L, ...laid].map(e => '  ' + JSON.stringify(e)).join(',\n') + '\n ]\n}\n');
void argv; say(`${laid.length - lost.length} entries for three winches; ${lost.length} without a way${lost.length ? ': ' + lost.join(', ') : ''}`);
