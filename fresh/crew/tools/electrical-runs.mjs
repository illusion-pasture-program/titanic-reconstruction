// Lays every main cable of the ship from the dynamos to the boxes, checks the
// network, and works out the order of failure.
//
//   node --max-old-space-size=8000 fresh/crew/tools/electrical-built.mjs    once for each build of the ship
//   node --max-old-space-size=8000 fresh/crew/tools/electrical-runs.mjs     writes runs/electrical.json and runs/electrical-lamps.json
//   ... electrical-runs.mjs <copy.json>                                     the same into a copy
//   ... electrical-runs.mjs --renew "^el/feeder/"                            these may be laid anew, whoever has mended them
//
// Others have added to both lists and mended them. What it has not laid itself is carried over; where
// an entry of its own now stands otherwise it stops and writes nothing (runs-carry.mjs). Into a copy it
// writes all the same, and says what the live lists would lose.
//
// No source gives a route but for the passage of the emergency steam pipe and
// the two trunkways, so the rest is inferred. Every run is laid by
// electrical-route.mjs, one after the other, each clear of all that lies there
// already. The order is that of RULES.md section 4 and then by size: steam,
// trunkways, trays, emergency mains, branches, stokeholds, drop doors.
import fs from 'fs';
import {argv as given, isLive, writeFileSync} from './runs-lock.mjs';
import {carry, verdict} from './runs-carry.mjs';
import {createHash} from 'node:crypto';
import * as N from './electrical-net.mjs';
import * as W from './electrical-route.mjs';
import {at as along, bent, join, sidesOf} from '../clash-runs.mjs';
import {FLOORS, raisedAt} from '../../ship/plan.mjs';
const {P, deckZ, plan, roomAt, headAt, live, elec, clock, wetAt} = N, {S, SZ, layRun, layBox, isFree, inShip, route, snap, site, dirOf} = W;
const at0 = given.indexOf('--renew'), RENEW = at0 > 0 ? new RegExp(given[at0 + 1]) : null, argv = given.filter((a, i) => at0 < 0 || i !== at0 && i !== at0 + 1);
const OUT = argv[2] ?? new URL('../runs/electrical.json', import.meta.url), LAMPS = argv[2]?.replace(/\.json$/, '-lamps.json') ?? new URL('../runs/electrical-lamps.json', import.meta.url);
const E4 = 'Shipbuilder 1911, p0304', E1 = 'Shipbuilder 1911, p0301', E3 = 'Shipbuilder 1911, p0303', F122 = 'Shipbuilder 1911, Fig. 122', BR = 'British report, BOTReport/botRepElec.php', OWN = 'No source: worked out so that it fits';
const began = Date.now(), all = [], byId = new Map(), failed = [], gave = [], len = v => Math.hypot(...v), sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0), more = (p, d, k) => p.map((v, q) => v + d[q] * k), unit = v => { const l = len(v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sum = p => p.slice(1).reduce((a, q, i) => a + len(sub(q, p[i])), 0), refOf = d => x => headAt(d, x);

// ---- copper. 1,000 A a square inch (Urquhart 1892); outside from the feeder of the ship: .52 sq in is about 36 mm over all.
const od = a => { const sq = Math.max(a, 6) * .64516, cu = 1.15 * Math.sqrt(4 * sq / Math.PI); return +Math.max(.01, (cu + 8 + 4 * Math.min(1, a / 520)) / 1000).toFixed(4); };
const amps = b => b.amps ?? Math.round(b.lamps.length * (10000 / 4080) * .35), rnd = (a, n = 4) => +a.toFixed(n);
const bendOf = d => rnd(Math.max(.11, 6 * d), 3);

// ---- what a run goes through, and where it is in sight
const CASING = {Turbine: 'turbine casing', 'Uptake 1': 'boiler casing 1', 'Uptake 2': 'boiler casing 2', 'Uptake 3': 'boiler casing 3', 'engine casing': 'engine casing'}, wells = plan.cuts.filter(c => c.kind === 'well');
function openings(run, how) {
  const L = run.line, d = rnd((run.sec.d ?? Math.max(run.sec.w, run.sec.h)) + .06, 3), out = [], say = (what, p, by) => { if (!out.some(t => t.what === what && len(sub(t.at, p)) < .3)) out.push({what, at: P(...p), by, d}); };
  for (let i = 1; i < L.length; i++) {
    for (const c of site.crossings(L[i - 1], L[i])) say(c.what, c.p, c.what.startsWith('deck') ? how.deck : how.wall);
    const a = L[i - 1], b = L[i]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .01) continue;
    for (const c of wells) { const z = (a[2] + b[2]) / 2, z0 = deckZ(c.deck, c.a + .1); if (z < z0 - .05 || z > headAt(c.deck, c.a + .1) + .12) continue;
      c.outline.forEach((p, k) => { const q = c.outline[(k + 1) % c.outline.length], X = Math.abs(p[0] - q[0]) < .03, Y = Math.abs(p[1] - q[1]) < .03; if (X === Y) return; const n = X ? 0 : 1, m = 1 - n, u = a[n] - p[n], v = b[n] - p[n]; if (u * v > 0 || u === v) return; const t = u / (u - v), r = more(a, sub(b, a), t); if (r[m] > Math.min(p[m], q[m]) - .02 && r[m] < Math.max(p[m], q[m]) + .02) say(CASING[c.name] ?? c.name, r, how.wall === 'flanged piece' ? 'flanged piece' : 'gland'); }); }
  }
  return out;
}
// In sight: working, crew and third-class spaces without a lining (RULES.md section 4).
function sight(run) {
  const out = []; let from = null; const R = (run.sec.d ?? run.sec.h) / 2;
  for (let s = .125; s < run.length + .25; s += .25) { const p = along(run, Math.min(s, run.length)).p, r = site.room(p), on = s < run.length && r && !r.hollow && !r.fine && !r.hidden(p, R); if (on && from === null) from = Math.max(0, s - .125); if (!on && from !== null) { out.push([rnd(from, 2), rnd(Math.min(run.length, s - .125), 2)]); from = null; } }
  return out;
}
// What the clash check found in the built ship and the plan cannot show (electrical-learn.mjs): spots to keep clear of, and casing plates to be drilled.
const LEARNT = new URL('../../out/electrical-learnt.json', import.meta.url), learnt = fs.existsSync(LEARNT) ? JSON.parse(fs.readFileSync(LEARNT, 'utf8')) : {avoid: [], cut: []}; for (const q of learnt.avoid) layBox(q.lo, q.hi, {id: 'learnt', by: 'space'});
function drilled(run, has) { const d = rnd((run.sec.d ?? Math.max(run.sec.w, run.sec.h)) + .06, 3); for (const c of learnt.cut) { if (has.some(t => len(sub(t.at, c.at)) < .3)) continue; const L = run.line; for (let i = 1; i < L.length; i++) { const v = sub(L[i], L[i - 1]), l = len(v), t = Math.max(0, Math.min(l, dot(sub(c.at, L[i - 1]), v) / (l || 1))), p = more(L[i - 1], v, t / (l || 1)); if (len(sub(p, c.at)) < .06 + d / 2) { has.push({what: c.what, at: P(...p), by: run.sys === 'steam' ? 'flanged piece' : 'gland', d}); break; } } } return has; }
const CABLE = {deck:'steel tube filled with bitumen', wall: 'steel tube filled with bitumen'}, PIPE = {deck: 'flanged piece', wall: 'flanged piece'};
function add(e, o = {}) {
  e = {...e, evidence: e.evidence ?? OWN, status: e.status ?? 'inferred'}; if (byId.has(e.id)) throw Error('twice ' + e.id);
  if (e.path) { const run = W.work(e, 'electrical', () => {}); e.through ??= drilled(run, openings(run, e.sys === 'steam' ? PIPE : CABLE)); e.seen ??= sight(run); e.run = run; if (!e.inside && !o.ghost) layRun(run); }
  else if (e.size?.length === 3) layBox([e.at[0] - e.size[0] / 2, e.at[1] - e.size[1] / 2, e.at[2] - e.size[2]], [e.at[0] + e.size[0] / 2, e.at[1] + e.size[1] / 2, e.at[2]], {id: e.id, by: 'electrical'});
  all.push(e); byId.set(e.id, e); return e;
}
const HANG = {by: 'hanger', every: 1.2, dir: [0, 0, 1], reach: .75}, CLEAT = {by: 'cleat', every: .6, dir: [0, 0, 1], reach: .75};
// Cables outrank nothing that is laid but lamps and furniture. Where all is shut, first plumbing-fresh gives way, for it is laid again after this; then whatever is said in the report.
// Ways found before are kept in fresh/out and used again where they are still clear. Each is tried afresh against all that is known, so a new build of the ship needs no new start. FORGET='regex' lays the ways of that name again; ADOPT='regex' takes those of that name even if a rule was reworded, when you know that it still says the same.
const FORGET = process.env.FORGET ? new RegExp(process.env.FORGET) : null, ADOPT = process.env.ADOPT ? new RegExp(process.env.ADOPT) : null;
const KEEP = new URL('../../out/electrical-ways.json', import.meta.url), kept = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, 'utf8')) : {}, keep = () => { const part = new URL(KEEP.href + '.part'); writeFileSync(part, JSON.stringify(kept)); fs.renameSync(part, KEEP); }; let again = 0; // written after every way found, in one stroke, so that a run cut short loses nothing
function seek(name, o) {
  // A way may be used again as long as its size and rules are the same and it still begins and ends at a place that is offered, even if the other places on offer have moved.
  const key = createHash('sha1').update(JSON.stringify([o.d, o.w, o.h, o.r, o.hot, String(o.lane), String(o.bar)])).digest('hex'), old = kept[name], R = old?.r, off = (a, b) => len(sub(a, b));
  let why = 'its size or rules changed', s = -1; if (old && (old.key === key || ADOPT?.test(name))) { why = 'its start has moved'; let best = .076; o.starts.forEach((q, n) => { const g = off(q.p, R.path[0]); if (g < best && (q.dir == null || [].concat(q.dir).includes(R.dirs[0]))) { best = g; s = n; } });
    if (s >= 0) { const z = R.path.at(-1), end = (o.goals ?? [o.goal]).find(g => (g.r ? Math.hypot(g.p[0] - z[0], g.p[1] - z[1]) < g.r + .08 && Math.abs(g.p[2] - z[2]) < (g.up ?? 0) + .08 : off(g.p, z) < .076) && (g.dir == null || [].concat(g.dir).includes(R.dirs[1]))); why = !end ? 'its end has moved' : FORGET?.test(name) ? 'asked for' : !W.isLevel(R.path, o) ? 'it leaned over' : o.bar && barred(R.path, o.bar) ? 'it goes where it may not' : !W.stillClear(R.path, o) ? 'something stands in it now' : ''; if (!why) { again++; if (old.key !== key) { old.key = key; keep(); } const path = R.path.map(p => [...p]); path[0] = [...o.starts[s].p]; return {...R, path, start: s, end}; } } }
  if (process.env.LOG && old) console.log(`${name} is laid again: ${why}`);
  const r = search(name, o); if (r && !r.how) { kept[name] = {key, r: structuredClone(r) /* the caller moves the ends */}; keep(); } else delete kept[name]; return r;
}
// The places of the lattice on a kept way, but for its first, against the rule that bars places.
function barred(path, bar) { for (let i = 1; i < path.length; i++) { const a = path[i - 1], v = sub(path[i], a), n = Math.max(1, Math.round(Math.max(Math.abs(v[0]) / S, Math.abs(v[1]) / S, Math.abs(v[2]) / SZ / 2))); for (let q = 1; q <= n; q++) if (bar(...more(a, v, q / n))) return true; } return false; }
function search(name, o) {
  // First a careful search with a small budget, then ones that press on harder. Only one that has tried all there is may stop early.
  const t = Date.now(), most = o.most ?? 1.6e6, q0 = (o.goals ?? [o.goal])[0].p, long = Math.min(...o.starts.map(s => Math.hypot(s.p[0] - q0[0], s.p[1] - q0[1]))) > (o.w ? 4 : 3.5), plan = [...long ? [[1.15, .06, true], [1.6, .15, true], [3.5, .3, true]] : [[1.25, .15]], [1.8, .25], [3, .3]];
  const hard = q => { let r = null; for (const [greed, m, guide] of plan) { route.near = {}; r = route({...q, greed, guide, most: Math.round(most * m)}); if (r || !guide && !route.near.open) break; } return r; }; let r = o.starts.length ? hard(o) : null, how = '';
  const near = r ? null : JSON.stringify(route.near) + (long ? ' flat ' + JSON.stringify(route.reach) : '');
  if (!r && o.clean) { console.log(`${name} finds no clean way, ${((Date.now() - t) / 1000).toFixed(0)} s, ${near}`); return null; }
  if (!r && o.starts.length) { r = hard({...o, soft: b => b.by === 'plumbing-fresh' ? 3 : 0}); how = 'through plumbing-fresh'; }
  if (!r && o.starts.length) { r = hard({...o, soft: b => ['space', 'electrical', 'hull'].includes(b.by) ? 0 : b.by === 'plumbing-fresh' ? 3 : 30}); how = 'through another trade'; }
  if (!r && o.starts.length) { r = hard({...o, soft: b => b.by === 'space' ? 120 : b.by === 'plumbing-fresh' ? 3 : 40}); how = 'through anything'; } if (how) how += ' ' + near;
  if (r && how) { gave.push(`${name}: ${how}`); r.how = how; } if (!r) failed.push(`${name} stops at ${JSON.stringify(route.near)}`); if (process.env.LOG || Date.now() - t > 8000) console.log(`${name} took ${((Date.now() - t) / 1000).toFixed(0)} s, ${r?.tries} tries ${how}`); return r;
}
// Lattice points on the straight legs of a run, where a branch may leave it.
function taps(e, {clear = .3, dirs = true, z0 = -1, z1 = 99, away = 0} = {}) {
  const out = [], q = e.path; let s0 = 0; const turn = i => i > 0 && i < q.length - 1 && dot(unit(sub(q[i], q[i - 1])), unit(sub(q[i + 1], q[i]))) < .998;
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], d = unit(sub(b, a)), l = len(sub(b, a)), ax = [0, 1, 2].find(k => Math.abs(d[k]) > .99); if (ax !== undefined) {
      const lo = turn(i - 1) ? clear : i === 1 ? away : 0, hi = turn(i) ? l - clear : l - (i === q.length - 1 ? .02 : 0), step = ax === 2 ? SZ : S;
      for (let k = Math.ceil(lo / step - 1e-6); k * step <= hi + 1e-6; k++) { const p = more(a, d, k * step); if (p[2] >= z0 && p[2] <= z1) out.push({p, s: s0 + k * step, d, ax}); }
    } s0 += l;
  } return out;
}
const side4 = {0: [2, 3, 4, 5], 1: [0, 1, 4, 5], 2: [0, 1, 2, 3]};

// ---- a cable inside a tray or trunk: its place in the section kept all along
function within(tray, slot, s0, s1, d, exit) {
  const Q = tray.path, S0 = [0]; for (let i = 1; i < Q.length; i++) S0.push(S0[i - 1] + len(sub(Q[i], Q[i - 1]))); s1 ??= S0.at(-1);
  const dirs = Q.slice(1).map((p, i) => unit(sub(p, Q[i]))), Ws = sidesOf(Q, tray.side), Hs = dirs.map((q, i) => cross(q, Ws[i])), [a, b] = slot, off = (i, x = a, y = b) => Ws[i].map((v, k) => v * x + Hs[i][k] * y), legAt = s => { let i = 1; while (i < Q.length - 1 && S0[i] < s - 1e-9) i++; return i - 1; }, pt = (s, i = legAt(s)) => more(Q[i], dirs[i], s - S0[i]);
  const real = i => i > 0 && i < Q.length - 1 && dot(dirs[i - 1], dirs[i]) < .998, first = S0.find((s, i) => real(i) && s > s0 + .01) ?? s1, last = [...S0.keys()].reverse().find(i => real(i) && S0[i] < s1 - .01), l0 = Math.min(.35, (s1 - s0) / 3, Math.max(.02, (first - s0) * .6)), l1 = Math.min(.35, (s1 - s0) / 3, last === undefined ? 9 : Math.max(.02, (s1 - S0[last]) * .6));
  const base = Math.max(.05, Math.min(.11, 6 * d)), out = [pt(s0)], bends = []; const put = (p, r) => { if (len(sub(p, out.at(-1))) < .015) return; out.push(p); bends.push(r); };
  put(more(pt(s0 + l0), off(legAt(s0 + l0)), 1), base);
  for (let i = 1; i < Q.length - 1; i++) { if (S0[i] < s0 + l0 + .01 || S0[i] > s1 - l1 - .01) continue; const d1 = dirs[i - 1], d2 = dirs[i], A = more(Q[i], off(i - 1), 1), B = more(Q[i], off(i), 1), c = dot(d1, d2); let p = B, r = 0; if (c < .9999) { const w = sub(A, B), D = 1 - c * c, u = (c * dot(d2, w) - dot(d1, w)) / D, v = (dot(d2, w) - c * dot(d1, w)) / D; p = more(more(A, d1, u), sub(more(B, d2, v), more(A, d1, u)), .5); r = Math.max(.05, (tray.bend ?? 0) - dot(off(i), unit(sub(d2, d1)))); if (c > .998) r = 0; } put(p, r); }
  if (exit) { put(more(pt(s1 - l1), off(legAt(s1 - l1)), 1), base); const k = legAt(s1), m = more(pt(s1, k), off(k, a, 0), 1); put(m, Math.max(.03, Math.min(base, len(sub(exit, m)) - .005))); out.push(exit); }
  else { put(more(pt(s1 - l1), off(legAt(s1 - l1)), 1), base); if (len(sub(pt(s1), out.at(-1))) < .015) { out.pop(); bends.pop(); } out.push(pt(s1)); }
  return {path: out.map(p => p.map(v => rnd(v))), bend: bends.map(v => rnd(v, 3)), length: s1 - s0};
}
// Lays pairs flat, lead beside return, in rows. The first in the list, those that go farthest, lie in the middle.
function pack(items, w, h) {
  const iw = w - .01, ih = h - .01, rows = []; let left = [...items], y = 0;
  while (left.length) { const rh = Math.max(...left.map(i => i.d)); if (y + rh > ih + 1e-9) return null; let L = 0, R = 0, first = true; const rest = []; for (const it of left) { const u = it.d * 2; if (first) { it.x = 0; L = R = u / 2; if (u > iw) return null; first = false; } else { const l = it.sign < 0 ? L <= R + 2 * u : L < R - 2 * u; if (l && L + u <= iw / 2) { it.x = -(L + u / 2); L += u; } else if (R + u <= iw / 2) { it.x = R + u / 2; R += u; } else if (L + u <= iw / 2) { it.x = -(L + u / 2); L += u; } else { rest.push(it); continue; } } it.y = y + it.d / 2; it.rh = rh; } rows.push(rh); y += rh; left = rest; }
  const k = (ih - y) / 2; return items.map(i => ({...i, slot: [i.x, i.y + k - ih / 2]}));
}
// The size was chosen before the sides were known. If the best order (last to leave in the middle) does not go in, another cable takes the middle, then the thick ones go first.
const packAny = (items, w, h) => { for (const o of [items, ...items.map((m, n) => [m, ...items.filter((_, k) => k !== n)]), [...items].sort((a, b) => b.d - a.d)]) { const c = o.map(i => ({...i})), got = pack(c, w, h); if (got) return got; } return null; };
const area = items => items.reduce((s, i) => s + 2 * Math.PI * (i.d / 2) ** 2, 0), fill = (items, w, h) => rnd(area(items) / (w * h), 3);
const TRAYS = [[.06, .05], [.10, .05], [.16, .05], [.20, .06], [.24, .06], [.24, .12], [.24, .16], [.24, .20], [.30, .08], [.30, .10], [.30, .12], [.30, .16], [.30, .20], [.40, .10], [.40, .12]];
const trayFor = (items, wide) => { for (const [w, h] of TRAYS) if ((!wide || wide(w)) && fill(items, w, h) <= .55 && pack(items.map(i => ({...i})), w, h)) return [w, h]; return null; };

// ---- plant
const G0 = 6.337, floor = deckZ('tankTop', 55), sets = [[1, 52.7, -3], [2, 60.0, -3], [3, 52.7, 3], [4, 60.0, 3]], dref = () => G0;
const PIL = [[1, 61.4, -3.14], [2, 61.4, -1.34], [3, 61.4, .36], [4, 61.4, 2.16]], BX = 64.3, /* clear of the drop doors at M on E and F */ UPP = {p: [64.5, 4.96], s: [64.5, -4.84]},BOARD = P(BX, -.74, G0 + .3);
const boardJ = {in: BOARD, p: P(...UPP.p, G0 + 2.2), s: P(...UPP.s, G0 + 2.2), fixed: P(BX, -5.24, G0 + 2.2)}; for (const [n, , y] of PIL) boardJ['in' + n] = P(BX, y, G0 + .3);
add({id: 'el/board', sys: 'el', what: 'board', at: BOARD, joints: boardJ, from: sets.flatMap(s => ['a', 'b', 'c'].map(k => `el/pillar/cable/${s[0]}-out-${k}`)), fails: ['wet', 'cut'], part: 'cabins/orlop/orlop-switchboard', evidence: `${E3}, ${F122} and 126`, status: 'sister', note: '25 slate panels, two ways a panel, 48 cables. The plan data has 25 panels at x 64.55, .537 apart, y -7.16 to 5.73; Fig. 122 puts the face near x 63.7. Which cable is which: inferred. Each pillar has its own inlet, opposite to it.'});
for (const [n, sg] of [['p', 1], ['s', -1]]) {
  const out = P(74.0, sg > 0 ? 1.56 : -1.54, deckZ('D', 74) + .6);
  add({id: `el/emergency-dynamo-${n}`, sys: 'el', what: 'dynamo', at: P(73.977, sg * 2.391, deckZ('D', 73.977)), joints: {steam: P(74.9, sg * 2.391, deckZ('D', 74.9) + .9), out}, needs: [`steam/emergency-set-${n}`], fails: ['wet', 'cut'], part: 'cabins/D/d-emergency', evidence: `${E1}; ${BR}; plan item d-emergency`, status: 'measured', note: '30 kW, 300 A. Room and place from the plan; joints inferred.'});
  add({id: `el/cable/emergency-dynamo-${n}`, sys: 'el', what: 'cable', from: [`el/emergency-dynamo-${n}`], path: [out, P(73.4, out[1], out[2]), P(73.4, .06, out[2])], bend: .24, size: rnd(2 * od(300)), hold: {by: 'cleat', every: .4, dir: [-1, 0, 0], reach: .3}, fails: ['wet'], evidence: `${E1}: two 30 kW sets`, note: 'Lead and return, 300 A. Route inferred.'});
}
const EMB = P(73.4, .06, deckZ('D', 74) + .6);

// ---- steam to the sets, from where machinery ends (board #206), and their exhaust
const EXT = {'steam/aux-port': [65.6, 8, 10.1], 'steam/aux-stbd': [65.6, -8, 10.1]};
for (const [n, sg] of [['port', 1], ['stbd', -1]]) {
  add({id: `steam/el-main-${n}`, sys: 'steam', what: 'main', from: [`steam/aux-${n}`], path: [P(65.6, sg * 8, 10.1), P(65.6, sg * 8, 9.3), P(66.2, sg * 8, 9.3), P(66.2, sg * 8, 5.4), P(66.2, sg * 4.9, 5.4), P(52.7, sg * 4.9, 5.4)] /* a step forward, clear of machinery's exhaust at x 65.4, z 7.95 */, bend: .27, size: .18, bore: .13, flange: {d: .25, every: 3.6}, hold: {by: 'hanger', every: 2.4, dir: [0, 0, 1], reach: 1}, fails: ['cut'], evidence: `${F122}: steam main outboard of the sets, |y| about 4.9`, status: 'sister', note: 'Line along the sets measured on Fig. 122; heights and the drop ahead of M inferred.'});
  add({id: `steam/el-exhaust-${n}`, sys: 'steam', what: 'main', from: sets.filter(s => Math.sign(s[2]) === sg).map(s => `steam/el-exhaust-set-${s[0]}`), to: ['el/dynamo-exhaust'], path: [P(52.7, sg * 4.2, 5.0), P(62.6, sg * 4.2, 5.0), P(62.6, -1.05, 5.0)], bend: .45, size: .30, bore: .24, hold: {by: 'hanger', every: 2.4, dir: [0, 0, 1], reach: 1.4}, fails: ['cut'], evidence: `${F122}: exhaust at |y| about 4.2, joined at the forward end`, status: 'sister', note: 'Heights and the joint inferred.'});
}
add({id: 'el/dynamo-exhaust', sys: 'steam', what: 'main', from: ['steam/el-exhaust-port', 'steam/el-exhaust-stbd'], to: ['steam/dynamo-exhaust'], path: [P(62.6, -1.05, 5.0), P(64.4, -1.05, 5.0), P(64.4, -1.05, 5.92), P(65.4, -1.05, 5.92)], bend: .45, size: .40, bore: .33, hold: {by: 'saddle', at: [1.5], dir: [0, 0, 1], reach: 1}, fails: ['cut'], evidence: `${F122}: joined at the forward end; ${E1}: to the surface heater or the auxiliary condenser`, note: 'Meets steam/dynamo-exhaust of machinery at (65.4, -1.05, 5.92). Route inferred.'});
for (const [n, x, y] of sets) { const sg = Math.sign(y), s = sg > 0 ? 'port' : 'stbd';
  add({id: `steam/el-set-${n}`, sys: 'steam', what: 'branch', from: [`steam/el-main-${s}`], path: [P(x, sg * 4.9, 5.4), P(x, sg * 4.9, floor + 2.6)], size: .14, bore: .09, bend: 0, hold: {by: 'set', at: [1.1], dir: [0, -sg, 0], reach: 1}, fails: ['wet'], evidence: F122, status: 'sister', note: 'Stop valve at its foot.'});
  add({id: `steam/el-exhaust-set-${n}`, sys: 'steam', what: 'branch', from: [`el/dynamo-${n}`], to: [`steam/el-exhaust-${s}`], path: [P(x, sg * 4.2, floor + .9), P(x, sg * 4.2, 5.0)], size: .22, bore: .16, bend: 0, hold: {by: 'set', at: [.2], dir: [0, -sg, 0], reach: 1}, fails: ['wet'], evidence: F122, status: 'sister', note: 'Height inferred.'});
}
// The pipe of the emergency sets: the source names the passage and the rooms, the rest is laid here for machinery to take over. The lead's decision #1050 puts it at y 4.70.
{
  const E = refOf('E'), zj = deckZ('D', 74.9) + .9, d = .12, lane = (i, j, z) => Math.abs(W.py(j) - 4.66) < .02 && W.px(i) > 104 && W.px(i) < 215;
  const xs = [[5, 180.1], [3, 144.6], [2, 117.2]], a = snap([180.1, 4.66, E(180.1) - .38], E), g = snap([74.9, .96, zj], E);
  const r = seek('steam/emergency', {ref: E, d, r: .18, hot: true, lane, bar: (x, y, z) => x > 81.2 && z > E(x) + .1, starts: [{p: a, dir: 1}], goal: {p: g, dir: 4}, most: 4e6, free: []});
  if (!r) { console.log(failed.join('\n')); process.exit(1); }
  // On the lattice the lane is 4.66; the decision says 4.70, so the straight stretch is set there.
  const path = r.path.map(p => Math.abs(p[1] - 4.66) < .001 ? [p[0], 4.70, p[2]] : p);
  add({id: 'steam/emergency', sys: 'steam', what: 'main', from: xs.map(q => `steam/emergency-riser-${q[0]}`), path, bend: .18, size: d, bore: .07, hold: {by: 'hanger', every: 2.4, dir: [0, 0, 1], reach: .75}, fails: ['cut'], evidence: `${BR}: separate steam pipe along the working passage above E deck, from boiler rooms 2, 3 and 5`, note: 'That it ran there is measured; this line and size are inferred, y 4.70 by the lead (#1050). machinery may take it over.'});
  const main = byId.get('steam/emergency'), end = path.at(-1);
  for (const sg of [1, -1]) add({id: `steam/emergency-set-${sg > 0 ? 'p' : 's'}`, sys: 'steam', what: 'branch', from: ['steam/emergency'], path: [end, P(end[0], sg * 2.391, end[2])], size: .10, bore: .06, bend: 0, hold: {by: 'set', at: [1], dir: [-1, 0, 0], reach: 1}, fails: ['cut'], note: 'Route inferred. To the stop valve of the set.'});
  byId.get('el/emergency-dynamo-p').joints.steam = P(end[0], 2.391, end[2]); byId.get('el/emergency-dynamo-s').joints.steam = P(end[0], -2.391, end[2]);
  for (const [n, x] of xs) {
    const t = taps(main).filter(q => q.ax === 0 && Math.abs(q.p[0] - x) < (n === 3 ? 3.6 : 2.6) && q.p[0] < 180), lat = t.map(q => ({p: [q.p[0], 4.66, q.p[2]], q})), s = seek(`steam/emergency-riser-${n}`, {ref: E, d, r: .14, hot: true, bar: (x, y, z) => x > 106 && Math.abs(y - 4.26) < .33 && z > deckZ('E', x) + 1.7 && z < deckZ('E', x) + 2.44 /* the line of the port tray, 2.05 over the deck, and .15 from the hot pipe */, starts: n === 5 ? [{p: a, dir: [2, 3, 4], free: 1}] : lat.map(q => ({p: q.p, dir: [3, 4]})), goals: [0, .3, -.3, .6, -.6, 1, -1, ...n === 3 ? [2, -2, 2.5, -2.5, 3, -3] /* the uptake fills the middle there */ : []].flatMap(k => [1.96, 2.26, 2.56, 1.66, 3.06, 3.56, 4.06, 4.56, 5.06, 5.56].map(y => ({p: snap([x + k, y, 8.2], E), dir: 5}))), free: [{id: 'steam/emergency', p: [x, 4.7, main.path[0][2]], r: 3}], most: 3e6});
    if (!s) continue; const q = s.path.map(p => [...p]); q[0] = [q[0][0], 4.70, q[0][2]]; for (let i = 1; i < q.length && Math.abs(q[i][1] - 4.66) < .001; i++) q[i][1] = 4.70; q.reverse();
    add({id: `steam/emergency-riser-${n}`, sys: 'steam', what: 'riser', from: ['boiler'], path: q, bend: .14, size: d, bore: .07, hold: {by: 'clip', every: 2, dir: [0, 1, 0], reach: 1.3}, fails: ['cut'], evidence: BR, note: `From boiler room ${n}, inside the casing. That this room fed it is measured. Route inferred; its lower end is for machinery to join.`});
  }
}

// ---- dynamos to pillars and board
for (const [n, x, y] of sets) {
  const sg = Math.sign(y), i = PIL[n - 1], out = snap([x, sg * 5.2, floor + .9], dref), foot = P(i[1], i[2], rnd(G0 + .3)), dc = .057, slots = [-1, 0, 1].flatMap(c => [-1, 1].map(r => [c * .062, r * .031]));
  add({id: `el/dynamo-${n}`, sys: 'el', what: 'dynamo', at: P(x, y, floor), joints: {steam: P(x, sg * 4.9, floor + 2.6), exhaust: P(x, sg * 4.2, floor + .9), out}, needs: [`steam/el-set-${n}`], fails: ['wet'], part: `machinery-el-set-${n}`, evidence: `${E1}, ${F122} to 124`, status: 'sister', note: '400 kW, 100 V, 4,000 A. Place of terminals and steam joint inferred. The cross-connection of the two mains is not laid.'});
  const r = seek(`el/tray/cable/dynamo-${n}`, {ref: dref, w: .20, h: .13, r: .36, /* straight up from the set, then overhead */ bar: (px, py, z) => z < floor + 2.15 && Math.abs(px - x) > .45, starts: [{p: out, dir: [4, 18]}], goal: {p: foot, dir: [0, 4, 18, 5, 19]}}); if (!r) continue;
  const t = add({id: `el/tray/cable/dynamo-${n}`, sys: 'el', what: 'tray', from: [`el/dynamo-${n}`], to: [`el/pillar-${n}`], path: r.path, bend: .36, size: [.20, .13], side: [1, 0, 0], carries: '6 cables of 2 1/4 in: 3 out, 3 back', fill: rnd(6 * Math.PI * (dc / 2) ** 2 / .026, 3), hold: {by: 'iron cleat', every: .9, dir: [0, 0, 1], reach: .5}, fails: ['cut'], evidence: `${E1}: rubber, each 1.5 sq in, 2 1/4 in outside`, note: 'Cable size sister. Six to a set follows from 4,000 A at 900 A a square inch; number and route inferred. Fig. 122 shows round sections on the side walls near y 5.8. The bend is that of six separate cables laid flat.'});
  const t2 = add({id: `el/tray/cable/pillar-${n}`, sys: 'el', what: 'tray', from: [`el/pillar-${n}`], path: [foot, boardJ['in' + n]], bend: 0, size: [.20, .13], side: [0, 1, 0], carries: '6 cables of 2 1/4 in', fill: t.fill, fails: ['cut'], hold: {by: 'gallery framing', every: 1, dir: [0, 0, -1], reach: .4}, evidence: `${E3}: insulated cables below the gallery to the feeder board`, note: 'Under the gallery grating, straight to its own inlet. Route inferred.'});
  add({id: `el/pillar-${n}`, sys: 'el', what: 'board', at: foot, from: ['a', 'b', 'c'].map(k => `el/dynamo/cable/${n}-out-${k}`), fails: ['wet'], evidence: `${E1} and Fig. 125`, status: 'sister', note: 'Control pillar with five hand levers. The deck plan has four controllers at x 61.77; Fig. 122 shows them at 61.1 to 61.8.'});
  slots.forEach((s, k) => { const w = (k < 3 ? 'out-' : 'back-') + 'abc'[k % 3], base = {sys: 'el', what: 'cable', size: dc, fails: ['wet', 'cut'], hold: null, evidence: `${E1}: rubber, each 1.5 sq in, 2 1/4 in outside`, note: 'Size sister, number and route inferred.'}; const A = within(t, s, 0, undefined, dc / 3), B = within(t2, s, 0, undefined, dc / 3); delete base.hold; add({...base, id: `el/dynamo/cable/${n}-${w}`, from: [`el/dynamo-${n}`], to: [`el/pillar-${n}`], inside: t.id, path: A.path, bend: A.bend, hold: {by: 'in the tray', every: 0}}); add({...base, id: `el/pillar/cable/${n}-${w}`, from: [`el/pillar-${n}`], inside: t2.id, path: B.path, bend: B.bend, hold: {by: 'in the tray', every: 0}}); });
}
const zoneD = refOf('D');
add({id: 'el/emergency-board', sys: 'el', what: 'board', at: EMB, joints: {in: EMB, out: EMB}, from: ['el/cable/emergency-dynamo-p', 'el/cable/emergency-dynamo-s'], fails: ['wet', 'cut'], evidence: `${BR}: change-over switches`, note: 'That a board stood here is inferred; the report only says that some circuits could be changed over.'});

// ---- boxes. By a wall and clear of doors, near the middle of what they serve
// G and F hang on the trays of E, so that no low cable crosses a bulkhead. A and the boat deck hang on those of B: on A the lounge and the smoking room take the whole width and their raised roofs leave no hollow for a tray, on the boat deck the houses stand apart in the open.
const kindOf = d => ['F', 'G'].includes(d) ? 'E' : ['A', 'boat'].includes(d) ? 'B' : d;
function place({d, near, span, size, top, low = 0, ref, dy = 99, tried = null, loose = false, more = []}) {
  const far = loose ? .45 : .16;
  const list = [...N.places(d), ...more].filter(c => c.x > span[0] && c.x < span[1] && Math.abs(c.y - near[1]) < dy).map(c => ({...c, v: Math.hypot(c.x - near[0], c.y - near[1]) + (c.kind === 1 ? low : 0)})).sort((a, b) => a.v - b.v); let second = null;
  for (const c of list) { let best = null; if (tried?.some((q, n) => Math.hypot(q[0] - c.x, q[1] - c.y) < (n < 2 ? 1.1 : 3))) continue;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const q = snap([c.x + i * .1, c.y + j * .1, 0], ref), z0 = deckZ(d, q[0], q[1]) + raisedAt(d, q[0], q[1]), p = snap([q[0], q[1], typeof top === 'number' ? z0 + top : top(q[0])], ref), [wx, wy] = W.wallsAt(d, p[0], p[1]), okx = wx > size[1] / 2 + .05 && wx < size[1] / 2 + far, oky = wy > size[1] / 2 + .05 && wy < size[1] / 2 + far; if (!okx && !oky) continue;
      const w = okx ? size[0] : size[1], h = okx ? size[1] : size[0], lo = [p[0] - w / 2, p[1] - h / 2, p[2] - size[2]], hi = [p[0] + w / 2, p[1] + h / 2, p[2]]; if (!isFree(lo, hi) || !isFree([p[0] - .05, p[1] - .05, p[2]], [p[0] + .05, p[1] + .05, Math.min(p[2] + .5, headAt(d, p[0]) - .02)])) continue;
      if (!loose && (roomAt(d, p[0], p[1])?.id ?? 'passage') !== c.room) continue; const hit = inShip(lo.map(v => v + .02), hi.map(v => v - .02)), v = Math.min(okx ? wx : 9, oky ? wy : 9) + (hit ? 1 : 0); if (!best || v < best.v) best = {p, size: [rnd(w, 2), rnd(h, 2), size[2]], along: okx ? 0 : 1, room: c.room, v, hit};
    }
    if (best && !best.hit) return best; if (best && !second) second = best; if (second && c.v > list[0].v + 6) break; }
  return second;
}
const masters = new Map();
// The trunkways stand first, so that no box is put into them.
for (const side of ['p', 's']) { const [x, y] = UPP[side]; layBox([x - .15, y - .23, G0 + 2.2], [x + .15, y + .23, headAt('E', x) - .33], {id: `el/trunk/low-${side}`, by: 'electrical'}); }
for (const side of ['p', 's']) for (const d of ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat']) {
  const low = 'GFE'.includes(d), sg = side === 'p' ? 1 : -1, near = low ? [UPP[side][0] - 1.2, UPP[side][1] + sg * .8] : [75.9, sg * 3.5], b = place({d, near, span: low ? [47, 64.8] : [66, 88], size: [.6, .2, .7], top: x => headAt(d, x) - .35, low: .8, ref: refOf(d), dy: 6});
  if (!b) { failed.push(`master ${d}-${side}`); continue; } masters.set(d + side, {...b, d, side, id: `el/master/${d}-${side}`});
  layBox([b.p[0] - b.size[0] / 2, b.p[1] - b.size[1] / 2, b.p[2] - b.size[2]], [b.p[0] + b.size[0] / 2, b.p[1] + b.size[1] / 2, b.p[2]], {id: `el/master/${d}-${side}`, by: 'electrical'});
}
const release = (b, ks = [-.2, -.3, -.4, .2, .3]) => { for (const k of ks) W.takeAway(`${b.id}/top${k}`); };
// `tried`: places that no cable could reach; the box then stands a little farther on.
function stand(b, tried) {
  const wd = kindOf(b.at_deck), o = {d: b.at_deck, near: b.near, span: b.span, size: [.95, .11, .8], top: 1.9, low: 9, ref: refOf(wd), tried, more: b.more}, q = place(o) ?? place({...o, span: [b.span[0] - 15, b.span[1] + 15], loose: true}) /* no wall fit for it where its lamps are: the nearest one */; if (!q) return false;
  Object.assign(b, {at: q.p, size: q.size, room: q.room, wd, bay: N.sec(q.p[0])}); const u = q.along === 0 ? [1, 0, 0] : [0, 1, 0]; b.em = P(...more(q.p, u, .2)); b.out = P(...more(q.p, u, -.2));
  layBox([q.p[0] - q.size[0] / 2, q.p[1] - q.size[1] / 2, q.p[2] - .8], [q.p[0] + q.size[0] / 2, q.p[1] + q.size[1] / 2, q.p[2]], {id: b.id, by: 'electrical'});
  // Room over the top of a stokehold's box and of the bridge's for each cable that will come in or go out there: kept until that cable is laid.
  if (b.deck === 'low' || b.id === 'el/box/bridge') for (const k of [-.2, -.3, .2, .3, ...b.deck === 'low' ? [] : [-.4]]) { if (k > 0 && b.deck === 'low' && !b.lamps.some(l => l.em)) continue; const p = more(q.p, u, k); layBox([p[0] - .03, p[1] - .03, p[2] + .01], [p[0] + .03, p[1] + .03, p[2] + .3], {id: `${b.id}/top${k}`, by: 'electrical'}); }
  b.d = od(amps(b)); b.n = 1; if (amps(b) > 520) { b.n = 2; b.d = od(amps(b) / 2); } b.wet = wetAt(...b.at); return true;
}
for (const b of live) { b.tried = kept['@' + b.id] ?? []; if (!stand(b, b.tried)) failed.push('box ' + b.id); }

// ---- trays and their loads: from each master one forward and one aft
const mains = []; let master;
for (const m of masters.values()) { const mine = live.filter(b => b.at && b.wd === m.d && b.side === m.side); for (const b of mine) b.master = m; m.amps = mine.reduce((a, b) => a + amps(b), 0); m.boxes = mine.length; m.feeders = Math.max(1, Math.ceil(m.amps / 520));
  for (const way of ['fore', 'aft']) { const list = mine.filter(b => (b.at[0] >= m.p[0]) === (way === 'fore')); if (list.length < 2) { for (const b of list) b.main = null; continue; } const items = list.flatMap(b => Array(b.n).fill({d: b.d, sign: 1})), wide = m.d === 'E' ? m.side === 's' && way === 'fore' ? w => w === .4 : way === 'fore' ? w => w <= .24 /* between the air duct at 4.10 and the steam pipe */ : w => w <= .3 : null; mains.push({m, way, list, size: trayFor(items, wide), need: area(items)}); } }
// ---- trunkways
const pairs = n => Array.from({length: n}, () => ({d: od(520), sign: 1})), lowOf = s => ['G', 'F', 'E'].reduce((a, d) => a + (masters.get(d + s)?.feeders ?? 0), 0), upOf = s => ['D', 'C', 'B', 'A', 'boat'].reduce((a, d) => a + (masters.get(d + s)?.feeders ?? 0), 0);
const trunks = {};
// A way out of a trunk starts at its face, not on its middle line, so that what goes on inside is not cut. half: from the middle to the face, along x and y.
const tee = (id, axis, face, from) => add({id, sys: 'el', what: 'pull box', at: P(...axis), joints: {in: P(...axis), out: P(...face)}, from, fails: ['cut'], evidence: OWN, note: 'Where cables leave a trunkway: from its middle to its face. Drawn as part of it.'});
const doors4 = (q, half, E, dirs) => dirs.map(n => { const v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]][n], h = half[n < 2 ? 0 : 1]; return {p: snap(more(q.p, v, Math.ceil((h + .02) / S - 1e-6) * S), E), dir: n, axis: q.p, face: h, v}; });
const fromFace = (r, s) => { const path = r.path.map(p => [...p]), z = path[0][2]; path[0] = [s.axis[0] + s.v[0] * s.face, s.axis[1] + s.v[1] * s.face, z]; return {path: path.map(p => P(...p)), axis: [s.axis[0], s.axis[1], z]}; };
for (const side of ['p', 's']) {
  const E = refOf('E'), sg = side === 'p' ? 1 : -1, a = boardJ[side], mE = masters.get('E' + side), top = snap([a[0], a[1], mE.p[2]], E), foot = [a[0], a[1], a[2]];
  const low = add({id: `el/trunk/low-${side}`, sys: 'el', what: 'trunk', from: ['el/board'], path: [P(...foot), P(...top)], size: [.46, .30], side: [0, 1, 0], bore: [.45, .29], bend: 0, carries: `${lowOf(side) + upOf(side)} feeders and returns laid; room for 24`, fill: fill(pairs(lowOf(side) + upOf(side)), .45, .29), hold: {by: 'angle lug', every: 1.2, dir: [1, 0, 0], reach: .7}, fails: ['cut'], evidence: E4, note: 'Two steel trunkways, port and starboard: sister. Place and size inferred. The plan is free of rooms, stairs and doors at this point on G, F and E.'});
  // Through the open top of the turbine room to its casing, then up inside that to the boat deck.
  const boat = masters.get('boat' + side).p[2], g = snap([77.1, sg * 2.16, boat], E), starts = taps(low, {z0: deckZ('F', 64.3) + .6, z1: deckZ('E', 64.3) - .3}).flatMap(q => doors4(q, [.15, .23], E, [0]).map(s => ({...s, cost: Math.abs(q.p[2] - (deckZ('E', 64.3) - 1.1)) * .5})));
  const r = seek(`el/trunk/up-${side}`, {ref: E, w: .40, h: .22, r: .30, starts, goals: [0, .1, -.1, .2, -.2, .3, .5].flatMap(k => [0, .1, -.1, .2, -.2, .3, -.3, .5].map(m => ({p: snap([77.1 + k, sg * (2.16 + m), boat], E), dir: [4, 18]}))), free: [], most: 4e6}); if (!r) continue;
  const u = fromFace(r, starts[r.start]), t0 = tee(`el/trunk/tee-up-${side}`, u.axis, u.path[0], [low.id]);
  const up = add({id: `el/trunk/up-${side}`, sys: 'el', what: 'trunk', from: [t0.id], path: u.path, size: [.40, .22], side: [0, 1, 0], bore: [.39, .21], bend: .30, carries: `${upOf(side)} feeders and returns at the foot, ${masters.get('boat' + side).feeders} at the head`, fill: fill(pairs(upOf(side)), .39, .21), hold: {by: 'angle lug', every: 1.2, dir: [-1, 0, 0], reach: .6}, fails: ['cut'], evidence: `${E4}: two trunkways, cables end in master fuse boxes at each deck`, note: 'Under E through the open top of the turbine room, then up inside the turbine casing: no passage, stair or room is cut from E to the boat deck. Place inferred.'});
  trunks[side] = {low, up, t0};
}
// ---- masters, their leads, and the feeders one by one
for (const m of masters.values()) {
  const T = trunks[m.side], low = 'GFE'.includes(m.d), trunk = low ? T?.low : T?.up; if (!trunk) continue; const E = refOf(m.d), items = pairs(m.feeders), [w, h] = trayFor(items), tt = taps(trunk, {clear: .35}).filter(q => q.ax === 2 && q.p[2] > m.p[2] - 1 && q.p[2] < m.p[2] + .45);
  const outs = tt.flatMap(q => doors4(q, low ? [.15, .23] : [.11, .20], E, [0, 1, 2, 3]).map(s => ({...s, cost: .3 * Math.abs(q.p[2] - m.p[2])}))).filter(s => isFree(s.p.map(v => v - .03), s.p.map(v => v + .03)));
  const r = seek(`el/lead/cable/${m.d}-${m.side}`, {ref: E, w, h, r: .22, starts: outs, goal: {p: m.p, dir: [0, 1, 2, 3, 5, 19] /* level, or down on to its top */}, free: [{id: m.id, p: m.p, r: .5}]}); if (!r) continue;
  // Where the lead comes in, nothing goes out again.
  m.busy = [r.dirs[1] ^ 1]; const f = fromFace(r, outs[r.start]), path = f.path, t1 = tee(`el/trunk/tee-${m.d}-${m.side}`, f.axis, path[0], [trunk.id]), t0 = low ? null : T.t0;
  const lead = add({id: `el/lead/cable/${m.d}-${m.side}`, sys: 'el', what: 'tray', from: [t1.id], to: [m.id], path, size: [w, h], side: Math.abs(path[1][0] - path[0][0]) > .01 ? [0, 1, 0] : [1, 0, 0], bend: .22, carries: `${m.feeders} feeders and returns`, fill: fill(items, w, h), hold: HANG, fails: ['cut'], evidence: `${E4}: cables end in master fuse boxes at each deck`, note: 'Route inferred.'});
  const sOf = (e, p) => { let s = 0, best = [9, 0]; for (let i = 1; i < e.path.length; i++) { const a = e.path[i - 1], v = sub(e.path[i], a), l = len(v), t = Math.max(0, Math.min(l, dot(sub(p, a), v) / l)), g = len(sub(p, more(a, v, t / l))); if (g < best[0] - 1e-6) best = [g, s + t]; s += l; } return best[1]; };
  m.from = [];
  for (let k = 0; k < m.feeders; k++) {
    const d = od(520), base = {sys: 'el', what: 'cable', size: [rnd(2 * d), d], hold: {by: 'in the tray', every: 0}, fails: ['wet', 'cut'], serves: m.id, evidence: `${E3}: feeders of up to 61 strands of No 12`, note: 'Lead and return side by side. Number for this box: its load over 520 A. Outside size and route inferred.'}, col = k => [((k % 5) - 2) * .074, (Math.floor(k / 5) - 1) * .04]; let prev = 'el/board';
    const hop = (tray, s0, s1, slot, n, ends, exit) => { const q = within(tray, slot, s0, s1, d, exit), id = `el/feeder/cable/${m.id.slice(10)}-${k + 1}/${n}`; add({...base, id, from: [prev], inside: tray.id, path: q.path, bend: q.bend, side: tray.side, ...ends}); prev = id; };
    const nth = [...masters.values()].filter(q => q.side === m.side).slice(0, [...masters.values()].filter(q => q.side === m.side).indexOf(m)).reduce((a, q) => a + q.feeders, 0) + k;
    // Those that go up lie in front, where they leave for the casing; those of G, F and E behind them.
    const row = Math.max(0, lowOf(m.side) + upOf(m.side) - 1 - nth) % 15;
    if (low) { hop(T.low, 0, sOf(T.low, f.axis), col(row), 1, {to: [t1.id]}, path[0]); }
    else { hop(T.low, 0, sOf(T.low, t0.at), col(row), 1, {to: [t0.id]}, T.up.path[0]); hop(T.up, 0, sOf(T.up, f.axis), [((nth % 5) - 2) * .074, (Math.floor(nth / 5) % 3 - 1) * .04], 2, {needs: [t0.id], to: [t1.id]}, path[0]); }
    const pk = pack(items.map(i => ({...i})), w, h); hop(lead, 0, undefined, pk[k].slot, low ? 2 : 3, {needs: [t1.id], to: [m.id]}); m.from.push(prev);
  }
}
for (const m of masters.values()) if (m.from) { const e = {id: m.id, sys: 'el', what: 'box', at: m.p, from: m.from, fails: ['wet', 'cut'], size: m.size, amps: m.amps, feeds: m.boxes, evidence: `${E4}: cables end in master fuse boxes at each deck`, note: `One at each deck and side: sister. Place inferred, by the wall nearest the trunkway. \`at\` is the joint on top.${m.boxes ? '' : m.d === 'boat' || m.d === 'A' ? ' The boxes of this deck are fed from the trays of B: the raised roofs of the lounge and the smoking room leave no hollow on A, and the houses of the boat deck stand apart in the open. This one is a spare.' : ' The boxes of this deck are fed from E, so that no low cable crosses a bulkhead; this one is a spare.'}`, status: 'inferred'}; all.push(e); byId.set(e.id, e); }

// ---- the trays
const reach = (m, list, way) => list.reduce((a, b) => (way === 'fore' ? b.at[0] > a.at[0] : b.at[0] < a.at[0]) ? b : a);
mains.sort((a, b) => b.need - a.need);
for (const t of mains) {
  const {m, way, list} = t, ref = refOf(m.d), far = reach(m, list, way), id = `el/tray/cable/${m.d}-${m.side}-${way}`; if (!t.size) { failed.push(id + ' has no size'); continue; } const [w, h] = t.size, fore = m.d === 'E' && way === 'fore', port = m.side === 'p';
  // The lead's decision #1050: port at y 4.26, starboard one tray in the starboard passage. Neither changes sides.
  const lane = !fore ? null : port ? (i, j) => W.px(i) > 104 && W.px(i) < 214 && Math.abs(W.py(j) - 4.26) < .02 : (i, j) => W.px(i) > 104 && W.px(i) < 158 && Math.abs(W.py(j) + 6.04) < .02, bar = !fore ? null : port ? (x, y) => x > 104 && x < 214 && y < 2.6 || x > 106.5 && x < 212 && y > 5.05 /* it stays in the passage; `passage` has built to it */ : (x, y) => x > 104 && x < 214 && y > -2.6;
  const near = [m.id, ...[...byId.keys()].filter(k => k === `el/lead/cable/${m.d}-${m.side}`), ...['fore', 'aft'].map(q => `el/tray/cable/${m.d}-${m.side}-${q}`)].map(k => ({id: k, p: m.p, r: .55}));
  const dirs = [0, 1, 2, 3].filter(n => !m.busy?.includes(n));
  const r = seek(id, {ref, w, h, r: rnd(w / 2 + .11, 3), lane, bar, starts: [{p: m.p, dir: dirs}], goal: far.at[0] > 236 && m.d === 'E' ? {p: snap([236, m.side === 'p' ? 4.26 : -4.24, ref(236) - .4], ref), r: 2.5, up: .3} /* the hull is too narrow for it farther on */ : {p: snap([far.at[0], far.at[1], ref(far.at[0]) - .4], ref), r: 1.6, up: .3}, free: near, most: 5e6}); if (!r) continue; (m.busy ??= []).push(r.dirs[0]);
  t.e = add({id, sys: 'el', what: 'tray', from: [m.id], path: r.path, size: [w, h], side: Math.abs(r.path[1][0] - r.path[0][0]) > .01 ? [0, 1, 0] : [1, 0, 0], bend: rnd(w / 2 + .11, 3), hold: HANG, fails: ['cut'], evidence: `${E4}: circuit cables along the main passages to distribution boxes`, note: 'One tray for all bays on this side. Route and size inferred.'}); t.taken = [];
  add({id: id.replace('el/tray', 'el/cap'), sys: 'el', what: 'cap', at: r.path.at(-1), from: [id], fails: [], note: 'End of the tray.'});
}

// ---- emergency side: a cable of its own from the board on D, up and down the turbine casing, then beside the tray on each deck
const emA = b => b.emOnly ? b.amps : Math.max(1, Math.round(b.lamps.filter(l => l.em).length * (10000 / 4080) * .35)), wants = live.filter(b => b.at && (b.emOnly || b.lamps.some(l => l.em))), size2 = a => rnd(Math.max(.02, 2 * od(a))), EMN = 'Lead and return together. A circuit of its own, laid apart from the tray. Route inferred.', EMH = {...CLEAT, every: .45};
const emTot = s => wants.filter(b => b.side === s).reduce((a, b) => a + emA(b), 0), rises = {};
for (const side of ['p', 's']) {
  const E = refOf('E'), sg = side === 'p' ? 1 : -1, at = snap(EMB, E), goalz = masters.get('boat' + side).p[2], r = seek(`el/em/cable/rise-${side}`, {ref: E, d: size2(emTot(side)), r: .2, starts: [{p: at}], goals: [0, .2, -.2, .4, -.4, .6].flatMap(k => [1.76, 1.56, 1.36, 1.16, 2.56].map(y => ({p: snap([77.1 + k, sg * y, goalz], E), dir: 4}))), free: [{ids: new Set(['el/cable/emergency-dynamo-p', 'el/cable/emergency-dynamo-s', 'el/em/cable/rise-p']), p: EMB, r: .35}], most: 4e6}); if (!r) continue;
  r.path[0] = EMB; const up = add({id: `el/em/cable/rise-${side}`, sys: 'el', what: 'cable', from: ['el/emergency-board'], path: r.path, size: size2(emTot(side)), bend: .2, hold: {...EMH, dir: [-1, 0, 0]}, fails: ['wet', 'cut'], evidence: `${BR}: distinct circuits`, amps: emTot(side), note: EMN}), t = taps(up).filter(q => q.ax === 2 || q.p[2] > deckZ('D', 74) + 1.5);
  const mE = masters.get('E' + side).p, g = snap([mE[0] + 2, mE[1], headAt('E', mE[0]) - .4], E), dn = seek(`el/em/cable/drop-${side}`, {ref: E, d: size2(emTot(side) / 2), r: .2, bar: apart([up], size2(emTot(side) / 2)), starts: t.map(q => ({p: snap(q.p, E), dir: side4[q.ax]})), goal: {p: g, r: 2.5, up: .3}, free: [{id: up.id, p: [77.1, sg * 1.7, deckZ('D', 77)], r: 5}], most: 4e6}); rises[side] = {up};
  if (dn) rises[side].drop = add({id: `el/em/cable/drop-${side}`, sys: 'el', what: 'cable', from: [up.id], path: dn.path, size: size2(emTot(side) / 2), bend: .2, hold: {...EMH, dir: [-1, 0, 0]}, fails: ['wet', 'cut'], evidence: BR, note: EMN});
}
// A branch leaves its main once and does not go back through it.
function apart(es, d, bar) { const L = es.flatMap(e => e.path.slice(1).map((b, i) => ({a: e.path[i], v: sub(b, e.path[i]), r: e.size / 2 + d / 2 + .003}))); return (x, y, z) => !!bar?.(x, y, z) || L.some(({a, v, r}) => { if (Math.abs(x - a[0] - v[0] / 2) > Math.abs(v[0]) / 2 + r || Math.abs(y - a[1] - v[1] / 2) > Math.abs(v[1]) / 2 + r || Math.abs(z - a[2] - v[2] / 2) > Math.abs(v[2]) / 2 + r) return false; const w = [x - a[0], y - a[1], z - a[2]], t = Math.max(0, Math.min(1, dot(w, v) / dot(v, v))); return len(sub(w, v.map(q => q * t))) < r; }); }
const emMains = new Map();
for (const m of masters.values()) for (const way of ['fore', 'aft']) {
  const list = wants.filter(b => b.master === m && (b.at[0] >= m.p[0]) === (way === 'fore')), src = m.d === 'E' ? rises[m.side]?.drop : rises[m.side]?.up; if (!list.length || !src) continue;
  const ref = refOf(m.d), far = reach(m, list, way), a = list.reduce((s, b) => s + emA(b), 0), d = size2(a), id = `el/em/cable/${m.d}-${m.side}-${way}`, tray = mains.find(t => t.m === m && t.way === way)?.e, beside = new Set();
  if (tray) { const n = Math.ceil((tray.size[0] / 2 + d / 2 + .02) / S); for (const q of taps(tray, {clear: 0})) { const i = Math.round((q.p[0] - W.X0) / S), j = Math.round((q.p[1] - W.Y0) / S); for (const s of [n, -n]) beside.add(q.ax === 0 ? i * W.NJ + j + s : (i + s) * W.NJ + j); } }
  // It may leave the riser of the other side too, if that is the only way clear.
  const st = [src, m.d === 'E' ? rises[m.side === 'p' ? 's' : 'p']?.drop : rises[m.side === 'p' ? 's' : 'p']?.up].filter(Boolean).flatMap((e, n) => taps(e).filter(q => m.d === 'E' ? q.p[2] > deckZ('E', q.p[0]) + 1.9 : q.p[2] > deckZ(m.d, q.p[0]) + 1.6 && q.p[2] < headAt(m.d, q.p[0]) - .05).map(q => ({...q, src: e, far: n * 6}))), other = `el/em/cable/${m.d}-${m.side}-fore`;
  const r = seek(id, {ref, d, r: bendOf(d / 2), bar: apart([...new Set(st.map(q => q.src))], d), lane: tray ? (i, j) => beside.has(i * W.NJ + j) : null, starts: st.map(q => ({p: snap(q.p, ref), dir: side4[q.ax], cost: q.far, q})), goal: {p: snap([far.em[0], far.em[1], ref(far.em[0]) - .4], ref), r: 1.6, up: .3}, free: [src, st.at(-1)?.src].filter(Boolean).map(e => { const l = st.filter(q => q.src === e); return {ids: new Set([e.id, other]), p: l[l.length >> 1]?.p ?? m.p, r: m.d === 'E' ? 3 : 1.4}; }), most: 4e6}); if (!r) continue;
  emMains.set(m.id + way, add({id, sys: 'el', what: 'cable', from: [st[r.start].src.id], path: r.path, size: d, bend: bendOf(d / 2), hold: EMH, fails: ['wet', 'cut'], amps: a, evidence: `${BR}: 500 lamps on distinct circuits; some users by change-over switch`, note: EMN}));
}

// ---- from tray to box, one cable for each
const order = live.filter(b => b.at && b.master).sort((a, b) => b.d - a.d || Math.abs(b.at[0] - 70) - Math.abs(a.at[0] - 70)), low2 = new Set(['F', 'G']), DN = [5, 0, 1, 2, 3];
for (const b of order) {
  const m = b.master, t = mains.find(t => t.list.includes(b)), ref = refOf(m.d), id0 = b.id.replace('el/box', 'el/feeder/cable'); let moves = 0; const bar = low2.has(b.at_deck) ? (x, y, z) => z < deckZ('E', x) && N.sec(x) !== b.bay : null; b.runs = []; b.last = [];
  for (let k = 0; k < b.n; k++) {
    const id = id0 + (k ? '-2' : ''), d = rnd(2 * b.d), r0 = bendOf(b.d), j = k ? P(...more(b.at, b.size[0] > .5 ? [1, 0, 0] : [0, 1, 0], .1)) : b.at; let starts, free = [{id: b.id, p: b.at, r: .3}];
    if (t?.e) { const w = t.size[0], n = Math.ceil((w / 2 + d / 2 + .06) / S), path = t.e.path;
      starts = taps(t.e, {clear: w / 2 + .35, away: .7}).filter(q => q.ax < 2).flatMap(q => [1, -1].map(sg => { const u = q.ax === 0 ? [0, 1, 0] : [1, 0, 0], p = snap(more(q.p, u, sg * n * S), ref), e = more(q.p, u, sg * (w / 2 + .012)), lo = p.map((v, k) => Math.min(v, e[k]) - (k === q.ax || k === 2 ? d / 2 : 0)), hi = p.map((v, k) => Math.max(v, e[k]) + (k === q.ax || k === 2 ? d / 2 : 0)); return {p, dir: q.ax === 0 ? sg > 0 ? 2 : 3 : sg > 0 ? 0 : 1, cost: .25 * q.s, q, sg, u, lo, hi}; })).filter(s => isFree(s.lo, s.hi, [{id: t.e.id, p: s.q.p, r: 1}]) && !inShip(s.lo, s.hi)); void path; }
    else { starts = [{p: m.p, dir: [0, 1, 2, 3, 4].filter(n => !m.busy?.includes(n))}]; free.push(...[m.id, `el/lead/cable/${m.d}-${m.side}`, `el/tray/cable/${m.d}-${m.side}-fore`, `el/tray/cable/${m.d}-${m.side}-aft`, id0].map(q => ({id: q, p: m.p, r: .5}))); }
    const r = seek(id, {ref, d, r: r0, bar, starts, goal: {p: snap(j, ref), dir: DN}, free, most: moves === 0 || moves === 5 ? 6e6 : 1.6e6, clean: k === 0 && moves < 5});
    if (!r && k === 0 && moves < 5) { moves++; const was = b.at; W.takeAway(b.id); release(b); b.tried.push([b.at[0], b.at[1]]); if (!stand(b, b.tried)) { b.tried.length = 0; stand(b, b.tried); moves = 5; } kept['@' + b.id] = b.tried; keep(); console.log(`${b.id} moved from ${was} to ${b.at}`); k--; continue; }
    if (!r) continue;
    const base = {sys: 'el', what: 'cable', bend: r0, fails: ['wet', 'cut'], amps: rnd(amps(b) / b.n, 0), evidence: `${E4}: circuit cables along the main passages to distribution boxes`}; r.path[r.path.length - 1] = P(...j);
    const e = add({...base, id, from: [t?.e ? id.replace('/cable/', '/cable-in-tray/') : m.id], path: r.path, size: d, hold: CLEAT, note: 'Lead and return bound together. Route and size inferred.'}); b.last.push(e.id); if (t?.e) t.taken.push({b, d: b.d, id: id.replace('/cable/', '/cable-in-tray/'), s: starts[r.start].q.s, sign: starts[r.start].sg, exit: r.path[0], q: starts[r.start].q, base});
    if (t?.e) layBox(starts[r.start].lo, starts[r.start].hi, {id: id + '/tail', by: 'electrical', cable: true});
  }
}
for (const t of mains) { if (!t.e) continue; const [w, h] = t.size, items = t.taken.sort((a, b) => b.s - a.s); for (const i of items) { const sides = sidesOf(t.e.path, t.e.side), q = t.e.path; let s = 0, k = 1; while (k < q.length - 1 && s + len(sub(q[k], q[k - 1])) < i.s - 1e-6) { s += len(sub(q[k], q[k - 1])); k++; } i.sign = Math.sign(dot(sub(i.exit, i.q.p), sides[k - 1])); }
  const got = packAny(items, w, h); if (!got) { failed.push(`${t.e.id} cannot be packed: ${items.map(i => `${i.d}${i.sign < 0 ? '-' : '+'}`).join(' ')}`); continue; } t.e.fill = fill(items, w, h); t.e.carries = `${items.length} pairs, ${items.reduce((a, i) => a + i.base.amps, 0)} A if all burn; ${(t.e.fill * 100).toFixed(0)}% full at its root`; if (t.e.fill > .6) failed.push(t.e.id + ' over full');
  for (const i of got) { const p = within(t.e, i.slot, 0, i.s, i.d, i.exit); add({...i.base, id: i.id, from: [t.m.id], inside: t.e.id, path: p.path, bend: p.bend, size: [rnd(2 * i.d), i.d], side: t.e.side, hold: {by: 'in the tray', every: 0}, serves: i.b.id, note: 'Lead and return side by side, in one place of the tray from the master box to where it leaves. Route inferred.'}); } }

// ---- emergency branches
for (const b of [...wants].sort((a, c) => emA(c) - emA(a))) {
  const m = b.master; if (!m) continue; const way = b.at[0] >= m.p[0] ? 'fore' : 'aft', over = Math.abs(b.at[1]) > 2.5 && Math.sign(b.at[1]) !== Math.sign(m.p[1]), /* a box over on the other side takes the emergency main of the side where it stands */ main = over && emMains.get(m.id.replace(/[ps]$/, q => q === 'p' ? 's' : 'p') + way) || emMains.get(m.id + way); if (!main) { failed.push('emergency main for ' + b.id); continue; }
  const ref = refOf(m.d), d = size2(emA(b)), id = b.id.replace('el/box', 'el/em/cable'), bar = low2.has(b.at_deck) ? (x, y, z) => z < deckZ('E', x) && N.sec(x) !== b.bay : null, tt = taps(main, {clear: .2});
  release(b, b.id === 'el/box/bridge' ? [.2] : [.2, .3]);
  // Anywhere along the top of the box but where the ordinary cable, a stokehold pipe or a branch of the bridge comes in.
  const axis = b.size[0] > .5 ? [1, 0, 0] : [0, 1, 0], ins = [.2, .3, .4, -.3, -.4, -.2].filter(k => !(b.deck === 'low' || b.emOnly) || k > 0).map(k => P(...more(b.at, axis, k))), r = seek(id, {ref, d, r: .11, bar: apart([main], d, bar), starts: tt.map(q => ({p: snap(q.p, ref), dir: side4[q.ax], cost: .1 * q.s})), goals: ins.map(p => ({p: snap(p, ref), dir: DN})), free: [{id: b.id, p: b.at, r: .6}, {id: main.id, p: [0, 0, 0], r: 1e9}], most: 6e6}); if (!r) continue; b.em = ins.reduce((a, p) => len(sub(p, r.path.at(-1))) < len(sub(a, r.path.at(-1))) ? p : a); r.path[r.path.length - 1] = b.em;
  b.emRun = add({id, sys: 'el', what: 'cable', from: [main.id], path: r.path, size: d, bend: .11, hold: EMH, fails: ['wet', 'cut'], amps: emA(b), serves: b.emOnly ? b.id : b.lamps.filter(l => l.em).length, evidence: `${BR}: 500 lamps on distinct circuits; some users by change-over switch`, note: EMN}).id;
}
for (const b of live) {
  if (!b.at) continue; const use = b.emOnly && b.emRun ? [b.emRun] : [];
  all.push({id: b.id, sys: 'el', what: 'box', at: b.at, joints: {in: b.at, ...(b.n > 1 ? {in2: P(...more(b.at, b.size[0] > .5 ? [1, 0, 0] : [0, 1, 0], .1))} : {}), em: b.em, out: b.out}, from: [...(b.last ?? []), ...use], fails: ['wet', 'cut'], size: b.size, amps: amps(b), ways: b.ways.length, lamps: b.lamps.length, room: b.room, deck: b.at_deck, evidence: `${E4} and Fig. 127`, note: b.power ? `Switch and fuse box of a power or special circuit. The user is known; place and feeder inferred.${use.length ? ' Change-over switch to the emergency side: British report.' : ''}` : 'Fig. 127: 12 to 14 switched ways to a box. Number and place of boxes inferred. `at` is the joint on top.', status: 'inferred'}); byId.set(b.id, all.at(-1));
  if (b.emRun && !b.emOnly) { const e = {id: b.id.replace('el/box', 'el/em/box'), sys: 'el', what: 'box', at: b.em, from: [b.emRun], fails: ['wet', 'cut'], lamps: b.lamps.filter(l => l.em).length, room: b.room, deck: b.at_deck, evidence: `${BR}: about 500 lamps on circuits of their own`, note: 'Fuses of the emergency lamps, in a compartment of the box beside it. Inferred.', status: 'inferred'}; all.push(e); byId.set(e.id, e); }
}

// Places along the top of a box where one more cable may go out; `out` moves to the one that was used.
const spots = (b, ks = [-.2, -.3, -.4, -.1]) => ks.map(k => P(...more(b.at, b.size[0] > .5 ? [1, 0, 0] : [0, 1, 0], k))), leave = (b, E, ks) => spots(b, ks).map(p => ({p: snap(p, E), dir: [0, 1, 2, 3, 4], cost: .05, true: p})), went = (b, r, starts) => { const p = starts[r.start].true; r.path[0] = p; b.out = p; byId.get(b.id).joints.out = p; };
// ---- from the E boxes down to the stokeholds, inside the casing
const ROOM = {'K-J': [1, 108.2], 'J-H': [2, 117.5], 'H-G': [3, 144.2], 'G-F': [4, 153.2], 'F-E': [5, 179.7], 'E-D': [6, 188.7]};
for (const b of live.filter(b => b.at && b.deck === 'low' && ROOM[N.NAME[b.s]])) {
  release(b); const [n, x] = ROOM[N.NAME[b.s]], E = refOf('E'), id = `el/stoke/cable/br${n}-${b.side}`, from = leave(b, E), r = seek(id, {ref: E, d: .05, r: .3, bar: (px, y, z) => z < deckZ('E', px) && N.sec(px) !== b.s, starts: from, goals: [0, .2, -.2, .4, -.4, .7, -.7, 1, -1, 1.4, -1.4, 1.8, -2.2, 2.4, -2.8, 3].flatMap(k => [2.36, 2.16, 2.56, 1.96, 2.76, 1.76, 3.06, 3.46, 3.96, 4.46, 4.96, 5.46].map(y => ({p: snap([x + k, y, 6.7], E), dir: 5}))), free: [{id: b.id, p: b.at, r: .7}], most: 5e6}); if (!r) continue; went(b, r, from);
  add({id, sys: 'el', what: 'cable', from: [b.id], path: r.path, size: .05, bore: .043, bend: .30, carries: `${b.ways.length} lamp circuits and the stokehold signals`, hold: {by: 'clip', every: 1, dir: [0, 1, 0], reach: 1.2}, fails: ['wet', 'hot'], evidence: `${E4}: steel pipes in the boiler rooms; British inquiry q2001 to 2006 Barrett and q4222 Cavell: stokehold dark while the alleyway on E stayed lit`, note: 'That stokehold and alleyway had different circuits: shown by the testimony. Route inferred. Ends .4 m over the lowest stokehold lamps.'});
}
// ---- current for what other trades laid: a cable from my box or board to their joint
const O = JSON.parse(fs.readFileSync(new URL('../runs/openings.json', import.meta.url), 'utf8')), D12 = Object.values(O).filter(e => /^door\//.test(e.id ?? '') && e.joints?.signal), BRI = new Map(JSON.parse(fs.readFileSync(new URL('../runs/bridge.json', import.meta.url), 'utf8')).map(e => [e.id, e]));
// Cells .3 or .4 from a joint that is not on the lattice; the last leg goes straight to it.
const around = (J, ref, k = .4) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => ({p: snap(more(J, v, k), ref), dir: dirOf(v.map(q => q ? -q : 0))}));
const own = live.find(b => b.id === 'el/box/bridge');
add({id: 'signal/wt-doors', sys: 'signal', what: 'board', at: own.out, from: ['el/box/bridge'], fails: ['wet', 'cut'], evidence: 'British inquiry q15352 Boxhall; board #98', status: 'inferred', note: 'Bell push and door switch on the bridge. That they existed is measured; current from the bridge box, and its change-over to the emergency sets, inferred. The owner of the switch itself is bridge.'});
const door = [], DOOR = {sys: 'signal', what: 'cable', hold: {by: 'clip', every: .6, dir: [0, 0, 1], reach: .75}, fails: ['wet', 'cut', 'hot']};
// The forward boiler casing goes from the boat deck to the stokehold: the cable goes down in it, by its walls and corners, clear of the uptake.
{ release(own, [-.2]); const E = refOf('E'), from = leave(own, E, [-.2, -.1]), cols = [185, 186, 187, 188, 189, 190].flatMap(x => [3, 2.7, 2.4, -2.4, -2.7, -3].map(y => ({p: snap([x, y, headAt('E', x) - .4], E), dir: 5}))), r = seek('signal/doors/cable/bridge', {ref: E, d: .025, r: .15, starts: from, goals: cols, free: [{id: own.id, p: own.at, r: .7}], most: 7e6}); if (r) { went(own, r, from); byId.get('signal/wt-doors').at = own.out; door.push(add({...DOOR, id: 'signal/doors/cable/bridge', from: ['signal/wt-doors'], path: r.path, size: .025, bend: .15, note: 'From the bridge down the forward boiler casing to E. Route inferred.'})); } }
// In the machinery spaces it stays over men's heads, 2.05 m above the plates, but for the last metre to the door.
const plates = x => x > 102.41 ? FLOORS.stokehold : x > 81.38 ? FLOORS.engine : x > 65 ? FLOORS.turbineForward : deckZ('tankTop', x);
// The last .4 m goes straight to the joint and is not searched: only from a side where that leg is clear, so not through the leaf or its frame.
const toDoor = (J, E) => { const all = around(J, E), clear = all.filter(g => { const d = unit(sub(g.p, J)), a = more(J, d, .16), lo = a.map((v, k) => Math.min(v, g.p[k]) - .008), hi = a.map((v, k) => Math.max(v, g.p[k]) + .008); return isFree(lo, hi, [{ids: new Set(door.map(q => q.id)), p: J, r: 1}]); }); return clear.length ? clear : all; };
for (const e of D12.sort((a, b) => Math.abs(a.at[0] - 188) - Math.abs(b.at[0] - 188))) {
  const J = e.joints.signal, E = refOf('E'), name = e.id.slice(5), id = 'signal/doors/cable/' + name, r = seek(id, {ref: E, d: .02, r: .12, bar: (x, y, z) => z < plates(x) + 2.05 && Math.hypot(x - J[0], y - J[1]) > 1.3, starts: door.flatMap(q => taps(q, {clear: .2, z0: 0}).filter(t => t.p[2] > deckZ('E', t.p[0]) + 1.6 && t.p[2] < headAt('E', t.p[0])).map(t => ({p: snap(t.p, E), dir: side4[t.ax]}))), goals: toDoor(J, E), free: [{ids: new Set(door.map(q => q.id)), p: [0, 0, 0], r: 1e9}], greed: 1.25, most: 7e6}); if (!r) continue;
  const p0 = r.path[0], src = door.find(q => taps(q, {clear: .1}).some(t => len(sub(t.p, p0)) < .02)); door.push(add({...DOOR, id, from: [src?.id ?? door[0].id], path: [...r.path, P(...J)], size: .02, bend: .12, serves: e.id, evidence: 'Joint at the door: runs/openings.json', note: 'Route inferred.'}));
}
const give = (id, from, start, target, a, o = {}) => { const E = refOf(o.deck ?? 'E'), J = o.joint ?? target.at, d = size2(a), r = seek(id, {ref: E, d, r: .12, starts: [{p: snap(start, E), dir: o.dir}], goals: around(J, E, .3), free: [{id: from, p: start, r: .5}, {ids: new Set([target.id]), p: J, r: .6}], greed: 1.25, most: 7e6}); if (!r) return; r.path[0] = P(...start); add({id, sys: 'el', what: 'cable', from: [from], path: [...r.path, P(...J)], size: d, bend: .12, amps: a, serves: target.id, hold: CLEAT, fails: ['wet', 'cut'], evidence: `Joint: runs/bridge.json, ${target.id}`, note: `${o.why ?? 'Supply agreed with bridge (#387, #456).'} Route inferred.`}); };
if (own) { const side = own.size[0] > .5 ? [1, 0, 0] : [0, 1, 0], at = k => P(...more(own.at, side, k)), J = byId.get(own.id).joints; [['el/navigation-lights', -.3, 12], ['el/bridge-phones', .3, 6], ['signal/whistle-switch', -.4, 4]].forEach(([id, k, a]) => { const t = BRI.get(id); if (t) { release(own, [k]); J[id.split('/')[1]] = at(k); give(`el/bridge/cable/${id.split('/')[1]}`, own.id, at(k), t, a, {deck: 'boat', dir: [0, 1, 2, 3, 4]}); } }); }
{ const w = byId.get('el/box/wireless'), t = BRI.get('el/marconi'), b = live.find(b => b.id === 'el/box/wireless'); if (w && t) give('el/bridge/cable/marconi', w.id, b.out, t, 70, {deck: 'boat', joint: t.joints.in, dir: [0, 1, 2, 3, 4]}); }
{ const t = BRI.get('signal/engine-room-board'); if (t) give('el/fixed/cable/engine-room-board', 'el/board', boardJ.fixed, t, 10, {why: 'A fixed feed from the main board, as I promised in #456.'}); }

keep(); console.log('ways used again', again);
// ---- checks
const bad = [], ids = new Map(all.map(e => [e.id, e])); if (ids.size !== all.length) bad.push('duplicate ids');
for (const e of all) { for (const n of [...e.from ?? [], ...e.needs ?? [], ...[].concat(e.to ?? [])]) if (!ids.has(n) && n !== 'boiler' && !EXT[n] && n !== 'steam/dynamo-exhaust') bad.push(`${e.id} names ${n}`); if (e.path?.flat().some(v => !Number.isFinite(v))) bad.push(e.id + ' not a number'); }
// Every lamp and motor back to a dynamo that has steam: any one of `from`, all of `needs`.
const memo = new Map(); function chain(id, kill, trail = new Set()) { if (id === 'boiler' || EXT[id]) return [id]; if (memo.has(id)) return memo.get(id); if (trail.has(id)) return null; trail.add(id); const e = ids.get(id); let r = null; if (e && !kill?.(e)) { const up = (e.from ?? []).map(f => chain(f, kill, trail)).find(Boolean), need = (e.needs ?? []).map(n => chain(n, kill, trail)); if (need.every(Boolean) && (up || !(e.from ?? []).length && need.length)) r = [id, ...(up ?? need[0])]; } trail.delete(id); memo.set(id, r); return r; }
const table = live.map(b => ({box: b.id, em: b.emRun && !b.emOnly ? b.id.replace('el/box', 'el/em/box') : null, ways: b.ways.map(w => ({use: w.use, lamps: w.lamps.map(l => l.i), em: w.lamps.filter(l => l.em).map(l => l.i)}))}));
const served = new Set(), emServed = new Set(); let motors = 0; for (const b of live) { const c = chain(b.id), ok = c?.some(k => /^el\/dynamo-\d/.test(k)); if (!ok) bad.push(b.id + ' has no way back to a dynamo'); else { for (const w of b.ways) for (const l of w.lamps) served.add(l.i); if (b.power) motors++; } if (b.lamps.some(l => l.em)) { const q = chain(b.id.replace('el/box', 'el/em/box')); if (!q?.some(k => /^el\/emergency-dynamo/.test(k))) bad.push(b.id + ': emergency lamps have no way back'); else for (const l of b.lamps) if (l.em) emServed.add(l.i); } }
const lost = elec.filter(l => !served.has(l.i)); console.log(`lamps with a way back to a dynamo ${served.size} of ${elec.length}; emergency lamps to an emergency set ${emServed.size} of ${N.em.length}; power and special boxes ${motors} of ${live.filter(b => b.power).length}; doors ${D12.filter(e => chain('signal/doors/cable/' + e.id.slice(5))).length} of ${D12.length}`); if (lost.length) bad.push(lost.length + ' lamps without a feed');
// Links with the worked-out lines, as clash.mjs judges them.
const worked = all.map(e => e.run ?? W.work(e, 'electrical', () => {})), J2 = join([...W.others.map(e => ({...e, joins: []})), ...worked]), mine = l => l.filter(q => q.by === 'electrical'); for (const q of mine(J2.lost)) bad.push(`link ${q.id} -> ${q.to}: ${q.why} ${q.gap}`); for (const q of mine(J2.unfed)) bad.push(`${q.id} unfed: ${q.why}`);
let short = 0; for (const e of all) if (e.path) bent(e.path, e.bend, w => { if (/short/.test(w)) { short++; } });
const runs = all.filter(e => e.path); console.log('entries', all.length, 'runs', runs.length, 'points', runs.reduce((a, e) => a + e.path.length, 0), 'legs too short for a bend', short, 'loose ends', mine(J2.loose).length, 'metres', rnd(runs.filter(e => !e.inside).reduce((a, e) => a + sum(e.path), 0), 0), 'in trays', rnd(runs.filter(e => e.inside).reduce((a, e) => a + sum(e.path), 0), 0), 'boxes', live.filter(b => b.at).length, 'ways', N.nway);
console.log('failed', failed.length, failed.join('\n  ')); console.log('gave way', gave.length, gave.join('\n  ')); console.log('bad', bad.length, bad.slice(0, 40).join('\n  '));
for (const t of mains) console.log(t.e?.id, t.size?.join(' x '), t.e?.carries); for (const m of masters.values()) console.log(m.id, m.p.join(), 'boxes', m.boxes, 'A', m.amps, 'feeders', m.feeders);

// ---- order of failure
if (!process.env.QUICK) {
  const step = 600, own1 = new Map(), wet = e => { if (own1.has(e.id)) return own1.get(e.id); const t = !e.fails?.includes('wet') ? Infinity : e.path ? Math.min(...e.path.map(p => wetAt(...p, 2))) : wetAt(...e.at); own1.set(e.id, t); return t; }, dies = new Map();
  const death = id => { if (dies.has(id)) return dies.get(id); dies.set(id, Infinity); const e = ids.get(id); if (!e) return Infinity; let t = /^el\/(board|dynamo|pillar)/.test(id) ? Infinity : wet(e); const up = (e.from ?? []).map(death); if (up.length) t = Math.min(t, Math.max(...up)); for (const n of e.needs ?? []) t = Math.min(t, death(n)); dies.set(id, t); return t; };
  for (const b of live) for (const w of b.ways) for (const l of w.lamps) l.dead = Math.min(w.wet, death(b.id)); const DK = ['low', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
  console.log('share burning, water alone\ntime  all  ' + DK.join('  ')); for (let t = 0; t <= 10200; t += step) console.log(clock(t), (100 * elec.filter(l => l.dead > t).length / elec.length).toFixed(0).padStart(4), DK.map(d => { const g = elec.filter(l => N.deckOf(l) === d); return (100 * g.filter(l => l.dead > t).length / g.length).toFixed(0).padStart(4); }).join(''));
  for (const t of [9000, 9300, 9450]) console.log(clock(t), 'alive', elec.filter(l => l.dead > t).length, 'aft of x 98.3', elec.filter(l => l.dead > t && l.p[0] < 98.3).length, 'emergency aft', N.em.filter(l => l.dead > t && l.p[0] < 98.3).length);
}
const clean = ({run, ...e}) => e; if (all.some(e => /undefined/.test(JSON.stringify(e.path ?? 0)))) throw Error('hole in a path');
// Before anything is written: what would the live lists lose?
const standing = (name, key) => JSON.parse(fs.readFileSync(new URL('../runs/' + name, import.meta.url), 'utf8'))[key], kept1 = carry(all.map(e => JSON.parse(JSON.stringify(clean(e)))), standing('electrical.json', 'entries'), {renew: RENEW, external: Object.keys(EXT)}), row = b => ({id: b.box, ...b}), kept2 = carry(table.map(row), standing('electrical-lamps.json', 'boxes').map(row), {renew: RENEW});
for (const [name, k] of [['electrical.json', kept1], ['electrical-lamps.json', kept2]]) { const v = verdict(k); console.log(`${name}: ${v.text}`); if (v.stop && (!argv[2] || isLive(argv[2]))) { console.error('Nothing written.'); process.exit(4); } }
writeFileSync(OUT, '{"who":"electrical","note":"Main runs and boxes, RULES.md section 5. Laid by electrical-runs.mjs against every other draft, hull\'s steel, the plan and the built ship. A cable with `inside` lies in the tray so named, each in its own place; `fill` is the share of the section filled by copper and rubber. Extra words for people: carries, fill, serves, amps, ways, lamps, room, deck.","external":' + JSON.stringify(Object.keys(EXT)) + ',"entries":[\n' + kept1.entries.map(e => JSON.stringify(e)).join(',\n') + '\n]}\n');
writeFileSync(LAMPS, '{"who":"electrical","note":"Box and way of every electric lamp, by its number in the lamps of public/fresh/ship.json (build of 22 December 2026). `em`: lamps on the emergency side too. Fires and the 59 lamps in coal bunkers have none.","boxes":[\n' + kept2.entries.map(({id, ...b}) => JSON.stringify(b)).join(',\n') + '\n]}\n');
console.log(((Date.now() - began) / 1000).toFixed(0) + ' s');
