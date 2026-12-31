// The large pipes of the engine and turbine rooms, laid on their runs in the ship's
// networks (networks.mjs, crew/runs/machinery.json). No course is typed here.
//
// Board #189 to #192: the drawing had taken main steam over the exhaust, kept the
// exhaust narrow and level, and drawn pipes at the sides that joined nothing. Plates
// VII and VIII and Fig. 53 of The Shipbuilder 1911 were read again on 23 December:
//   main steam comes through K to a stop valve, the separator hangs under it, and the
//   pipe passes UNDER the exhaust to the throttle;
//   the exhaust is wider abaft the second low-pressure cylinder and falls through L;
//   it leaves the changeover valve level for the turbine and slanting for the condenser;
//   each condenser takes water from two pumps that face each other, and sends it
//   overboard by one pipe.
import {add, len, mix, mul, place, sub, unit} from '../core.mjs';
import {frame} from '../main-engines.mjs';
import {entries, entryOf, lineOf, stretch} from '../networks.mjs';
import {FLOORS} from '../plan.mjs';
import {STEAM_NET, EXHAUST_NET, exhausts, mainSteam, receiverNet, receivers} from '../engine/steam.mjs';
import {TAU, aim, drum, studs, wheel} from './machinery-kit.mjs';
import {RIM, bare as iron, barrel, blank, clip, collar, elbow, gland, joint, neck as grown, note, sides} from './machinery-joints.mjs';
import {halfOf, nodes} from '../pipe-nodes.mjs';

const SIDES = [[1, 'port'], [-1, 'stbd']], seg = sides;
const both = f => SIDES.flatMap(([, n]) => f(n));

// Half the width of the pipe in whose side the point p lies, if a run that `e` is joined
// to runs on past it; otherwise 0.
let fed; // run -> the runs that name it as their source or their end
function main(e, p) {
  if (!fed) { fed = new Map(); for (const o of entries()) for (const id of [o.from ?? [], o.to ?? []].flat()) fed.set(id, [...(fed.get(id) ?? []), o.id]); }
  for (const id of [e.from ?? [], e.to ?? [], fed.get(e.id) ?? []].flat()) {
    let o; try { o = lineOf(id); } catch { continue; } if (!o.sec.d) continue; // a thing, or a source
    if ([o.line[0], o.line.at(-1)].some(q => len(sub(q, p)) < .05)) continue;
    for (let i = 1; i < o.line.length; i++) { const a = o.line[i - 1], d = sub(o.line[i], a), l = d.reduce((s, v) => s + v * v, 0), t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l)); if (len(sub(add(a, mul(d, t)), p)) < .02) { main.along = unit(d) /* which way it runs there */; return o.sec.d / 2; } }
  }
  return 0;
}
// One run between two of its places (metres, or points of the ship): the pipe, a joint
// at each end that is asked for, and joints along its straights `every` so many metres.
//
// Where it leaves the side of another there is one casting to the two (pipe-nodes.mjs says which): a
// piece with a flange on each of its arms, the main's too, or for a branch of less than half the
// main a saddle on it. `corners`: the runs of this part, by name. Where the ends of two of them meet
// at an angle, a cast bend with two flanges stands between them, and where three do, a tee.
const cast = new WeakMap(); // the pieces drawn in one part: two branches of one place have one body
const once = (g, key) => { let c = cast.get(g); if (c?.part !== g.current?.id) cast.set(g, c = {part: g.current?.id, had: new Set()}); return !c.had.has(key) && !!c.had.add(key); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], spot = p => p.map(v => Math.round(v * 100)).join();
// How a branch of radius r stands on a main of radius R that runs along A, when it goes off along d.
function stand(R, r, A, d, form) {
  const c = dot(A, d), s = Math.sqrt(Math.max(.09, 1 - c * c)), k = Math.abs(c) < .3 ? 0 : Math.abs(c), w = r * 1.12 + .004, f = Math.min(w * .4, .05), q = form === 'saddle' ? R * 1.01 : Math.max(R * 1.12 + .006, r > R ? w : 0), h = halfOf(R, r), lean = k ? q * k / s + w / s + f + .03 : 0;
  const far = form === 'saddle' ? (R * 1.2 + .06 + r * .4 + RIM(r) * k) / s : k ? (RIM(R) + .05 + RIM(r) * k) / s : form === 'screwed' ? q + r * 1.2 + .012 : q + f + .06;
  return {w, f, q, far, L: [Math.max(h, c < 0 ? lean : 0), Math.max(h, c > 0 ? lean : 0)]};
}
// The meeting of ends in which this end of the run has a share: how far off its flange stands, and the drawing.
function corner(id, end, corners) {
  const n = corners && nodes().meet.get(`${id} ${end}`); if (!n || !n.runs.every(r => corners.has(r.id))) return null;
  const me = n.runs.find(r => r.id === id && r.end === end), key = 'corner ' + spot(n.at); let pair = null; for (const a of n.runs) for (const b of n.runs) if (a !== b && dot(a.dir, b.dir) < (pair ? dot(pair[0].dir, pair[1].dir) : 1)) pair = [a, b];
  const [a, b] = pair; if (n.runs.length === 2) {
    // Straight on into a wider one: a cast cone from the flange of that down to this.
    if (dot(a.dir, b.dir) < -.97) { const o = me === a ? b : a; if (me.r > o.r * .9) return null; const s = (o.r - me.r) * 1.6 + .05; return {s, turn: true, draw: g => { const e = add(n.at, mul(me.dir, s)); g.tube([n.at, add(n.at, mul(me.dir, .03)), add(n.at, mul(me.dir, s - .02)), e], t => mix(o.r, me.r, Math.max(0, Math.min(1, (t * s - .03) / (s - .05)))) * 1.02 + .003, seg(o.r)); iron(g, e, me.dir, me.r); note(g, 'branch', [n.at, e], {r: me.r, main: o.r}); }}; }
    // Where a branch piece stands close by on one of the two, the bend is bolted to its flange.
    const reach = Math.max(a.r, b.r) * 1.6, by = [a, b].map(e => { const t = (nodes().on.get(e.id) ?? []).filter(o => o.form === 'piece').map(o => len(sub(o.at, n.at)) - o.half).sort((x, y) => x - y)[0]; return t > .08 && t < reach + .1 ? t : 0; }), S = by.map(t => t || reach);
    return {s: S[me === a ? 0 : 1], draw: g => once(g, key) && elbow(g, n.at, a.dir, b.dir, a.r, b.r, S, by.map(t => !t))}; }
  if (n.runs.length > 3 || dot(a.dir, b.dir) > -.97) throw Error(`${id}: ${n.runs.length} ends meet at ${n.at.join(', ')}, and no branch piece has that form`);
  const stem = n.runs.find(r => r !== a && r !== b), R = Math.max(a.r, b.r), S = stand(R, stem.r, b.dir, stem.dir, 'piece');
  return {s: me === stem ? S.far : S.L[me === b ? 1 : 0], draw: g => { if (!once(g, key)) return; barrel(g, n.at, b.dir, R, S.q, S.L); grown(g, n.at, b.dir, S.q, stem.dir, S.w, S.far, S.f); const e = add(n.at, mul(stem.dir, S.far)); iron(g, e, stem.dir, stem.r); note(g, 'branch', [n.at, e], {r: stem.r, main: R}); }};
}
// A lagged pipe under its lagging: the bore of the list and a wall of a quarter of an inch (inferred).
export const under = id => { const w = lineOf(id), r = w.sec.d / 2; return Math.min(w.entry.bore ? w.entry.bore / 2 + .006 : r * .8, r - .008); };
// `gaps`: [{at, half}], places on the run where a valve or the like is bolted in. The lagging stops
// `half` metres to either side of each, with a plain end, and the bare pipe goes on to the flanges.
function lagged(g, L, r, id, gaps) {
  const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + len(sub(L[i], L[i - 1]))); const all = S.at(-1), rb = under(id);
  const spotAt = s => { let i = 1; while (i < L.length - 1 && S[i] < s) i++; return L[i - 1].map((v, k) => mix(v, L[i][k], (s - S[i - 1]) / (S[i] - S[i - 1] || 1))); }, between = (s, t) => [spotAt(s), ...L.filter((_, i) => S[i] > s + .004 && S[i] < t - .004), spotAt(t)];
  const cuts = gaps.map(({at, half}) => { let best = [Infinity, 0]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], d = sub(L[i], a), l = len(d); if (l < 1e-6) continue; const t = Math.max(0, Math.min(1, dot(sub(at, a), d) / l / l)), o = len(sub(add(a, mul(d, t)), at)); if (o < best[0]) best = [o, S[i - 1] + t * l]; } if (best[0] > .02) return null; const s = [best[1] - half, best[1] + half]; if (s[0] < .02 || s[1] > all - .02) throw Error(`${id}: no room for a valve at ${at.join(', ')}`); return s; }).filter(Boolean).sort((p, q) => p[0] - q[0]);
  let from = 0; for (const [s, t] of [...cuts, [all, all]]) { if (s <= from) throw Error(`${id}: two valves in one place`); g.tube(between(from, s), r, seg(r)); from = t; }
  const cover = g.material; for (const [s, t] of cuts) {
    for (const [e, k] of [[s, 1], [t, -1]]) { const p = spotAt(e), d = unit(mul(sub(spotAt(e + .01), spotAt(e - .01)), k)); g.at(aim(p, d), () => g.turn([[r, 0], [rb * .97, 0]], seg(r))); }
    g.mat('machBed'); g.tube([spotAt(s - .015), spotAt(s + .01), spotAt(t - .01), spotAt(t + .015)], rb, seg(rb)); note(g, 'bared', [spotAt(s), spotAt(t)], {r: rb}); g.material = cover;
  }
}
export function laid(g, id, {a = 0, b, mat = 'machLag', ends = [1, 1], every = 4.2, step = 1.2, trim = [0, 0], corners = null, gaps = []} = {}) {
  const w = lineOf(id), r = w.sec.d / 2; b ??= w.length; if (typeof a === 'number') a += trim[0]; if (typeof b === 'number') b -= trim[1];
  const {line} = stretch(id, a, b), P = [line[0]];
  for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], n = Math.max(1, Math.ceil(len(sub(q, p)) / step)); for (let k = 1; k <= n; k++) P.push(p.map((v, j) => mix(v, q[j], k / n))); }
  // Lagged thicker than the pipe it leaves: its lagging stops short of the joint, and the
  // bare pipe goes into the other. Else it stood on it like a post on a rail.
  const from = g.idx.length, L = P.slice(), bare = ends.map((want, i) => {
    const p = i ? P.at(-1) : P[0], inner = i ? P.at(-2) : P[1], R = want && mat.startsWith('machLag') ? main(w.entry, p) : 0; if (!R || r <= R * 1.02) return null;
    const b = Math.max(R * .4, Math.min(R * .86, (w.entry.bore ?? r) / 2 + .012)), d = unit(sub(inner, p)), neck = Math.min(stand(R, b, main.along, d, 'saddle').far, Math.max(R * 1.2 + .06 + b * .4, len(sub(inner, p)) * .94 - .14)), stop = neck + .14; if (stop > len(sub(inner, p)) * .95) throw Error(`${id} has no room for a joint on the pipe it meets`);
    L[i ? L.length - 1 : 0] = add(p, mul(d, stop)); return {b, d, neck, stop, p};
  });
  // What stands at each end: where the pipe itself begins, beyond the flange of it.
  const which = p => len(sub(p, w.path[0])) < .05 ? 'start' : len(sub(p, w.path.at(-1))) < .05 ? 'end' : null, stops = [0, 1].map(i => {
    const p = i ? P.at(-1) : P[0], inner = i ? P.at(-2) : P[1], end = which(p), c = end && corner(id, end, corners); if (c) return {...c, turn: true}; if (!ends[i] || bare[i]) return null;
    const R = main(w.entry, p), A = R && main.along; if (!R) return null; const node = nodes().mine.get(`${id} ${end}`), form = node?.form ?? 'saddle', d = unit(sub(inner, p)), S = stand(R, r, A, d, form); return {...S, s: Math.min(S.far, w.length * .45), R, A, d, p, form};
  });
  stops.forEach((e, i) => { if (!e) return; const Q = i ? L.reverse() : L, p = Q[0]; let k = 1; while (k < Q.length - 1 && len(sub(Q[k], p)) < e.s + .03) k++; const d = unit(sub(Q[k], p)); Q.splice(0, k, add(p, mul(d, e.s)), ...(len(sub(Q[k], p)) > e.s + .1 ? [add(p, mul(d, e.s + .05))] : [])); if (i) L.reverse(); });
  g.mat(mat); if (gaps.length) lagged(g, L, r, id, gaps); else g.tube(L, r, seg(r));
  for (const e of bare) if (e) { const o = add(e.p, mul(e.d, e.stop)), Z = mul(e.d, -1), X = unit(Math.abs(Z[2]) > .9 ? [Z[2], 0, -Z[0]] : [Z[1], -Z[0], 0]), Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]]; g.at({X, Y, Z, o, flip: false}, () => g.turn([[r, 0], [e.b * 1.05, .045]], seg(r))); g.mat('machCopper'); g.tube([e.p, add(e.p, mul(e.d, e.stop + .01))], e.b, seg(e.b)); }
  note(g, 'pipe', P, {r: bare.find(Boolean)?.b ?? r, from, run: id, cut: [a, b].map((v, i) => typeof v !== 'number' || Math.abs(v - (i ? w.length : 0)) > .7)});
  g.mat('machBed'); ends.forEach((want, i) => {
    const S = stops[i], lag = mat.startsWith('machLag') ? mat : 'machBed'; if (S?.turn) { g.mat(lag); S.draw(g); g.mat('machBed'); return; }
    if (!want) return; const p = i ? P.at(-1) : P[0], inner = i ? P.at(-2) : P[1], R = main(w.entry, p), A = R && main.along; if (!R) return void (once(g, `end ${spot(p)} ${r}`) && joint(g, p, sub(p, inner), r)); // where two pipes go on into one another, one joint
    if (bare[i]) { const {b, d, neck} = bare[i], e = add(p, mul(d, neck)); grown(g, p, A, R * 1.01, d, b * 1.16, neck); joint(g, e, d, b); return note(g, 'branch', [p, e], {r: b, main: R}); }
    // It leaves the side of a pipe that runs on: a neck as far as a joint clear of that pipe. A
    // piece is lagged between its flanges like the pipes; a saddle is seen as it was cast.
    const {d, s, form} = S, e = add(p, mul(d, s)); if (form !== 'saddle') { if (lag !== 'machBed') g.mat(lag); if (once(g, spot(p))) barrel(g, p, A, R, S.q, S.L, {screwed: form === 'screwed'}); }
    grown(g, p, A, S.q, d, S.w, s, S.f); if (form === 'screwed') g.at(aim(e, d), () => g.turn([[r, -r * .7], [S.w * 1.14, -r * .6], [S.w * 1.14, 0], [r, .001]], seg(r))); else iron(g, e, d, r); note(g, 'branch', [p, e], {r, main: R}); g.mat('machBed');
  });
  const taken = (nodes().on.get(id) ?? []).filter(o => o.form === 'piece'); // no joint of the main in a piece
  if (every) for (let i = 1; i < line.length; i++) { const d = sub(line[i], line[i - 1]), l = len(d), n = Math.floor(l / every); for (let k = 1; k <= n; k++) { const p = add(line[i - 1], mul(d, k / (n + 1))); if (!taken.some(o => len(sub(o.at, p)) < o.half + .06)) joint(g, p, d, r); } }
  return P;
}
const at = (id, x) => { const L = lineOf(id).line; for (let i = 1; i < L.length; i++) if ((L[i - 1][0] - x) * (L[i][0] - x) <= 0 && L[i][0] !== L[i - 1][0]) return {p: L[i - 1].map((v, k) => mix(v, L[i][k], (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))), d: unit(sub(L[i], L[i - 1]))}; throw Error(`${id} does not pass x ${x}`); };
// Bellows of copper between two flanges.
function bellows(g, p, d, r, l = .32) {
  const Z = unit(d), X = unit([Z[1], -Z[0], 0]), Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
  g.mat('machCopper'); g.at({X, Y, Z, o: p, flip: false}, () => g.turn(Array.from({length: 25}, (_, i) => [r * 1.09 + r * .11 * Math.cos(i / 24 * 8 * Math.PI), -l + i / 12 * l]), 28, {crease: 90}));
  g.mat('machBed'); for (const k of [-1, 1]) joint(g, add(p, mul(Z, k * (l + .03))), Z, r);
  note(g, 'bellows', [-1, 1].map(k => add(p, mul(Z, k * l))), {r}); // what it joins: crew/tools/joined.mjs
}

// Main steam from K to the throttles, the receivers and the exhaust: engine/steam.mjs.
export {STEAM_NET, EXHAUST_NET, mainSteam, exhausts};

// What belongs to one engine: its receivers, and the drains of its cylinders, which go to
// the pipe of the hotwell under the plates.
const DRAINS = ['lp2', 'ip', 'hp', 'lp1'];
export const engineNet = n => [...receiverNet(n), ...DRAINS.map(k => `steam/drain-${n}-${k}`)];
export function engineOwn(g, n) {
  receivers(g, n);
  // The drains stand clear of all iron: two clips on the column hold each, and a collar where it goes through the plates.
  const F = frame(n === 'port' ? 1 : -1), cross = (id, z) => { const {line} = lineOf(id), i = line.findIndex((p, j) => j && line[j - 1][2] > z && p[2] <= z), a = line[i - 1], b = line[i], t = (a[2] - z) / (a[2] - b[2]); return a.map((v, j) => mix(v, b[j], t)); };
  for (const k of DRAINS) {
    const id = `steam/drain-${n}-${k}`, r = lineOf(id).sec.d / 2; laid(g, id, {mat: 'machCopper', every: 2.4}); g.mat('machBed'); gland(g, cross(id, FLOORS.engine), [0, 0, 1], r);
    for (const [u, w, z] of HOLD[k]) {
      const p = cross(id, z), iron = [0, 1, 2].map(j => F.o[j] + F.X[j] * u + F.Y[j] * w + F.Z[j] * z), d = unit(sub(iron, p));
      g.at(place(...p), () => g.turn([[r + .001, -.014], [r + .010, -.014], [r + .010, .014], [r + .001, .014]], 12)); g.at(aim(p, d), () => g.box([-.006, -.019, r + .004], [.006, .019, len(sub(iron, p)) + .02], {bevel: .002})); // flat bar
    }
  }
}
// Where those clips are fixed: the nearest iron of the column, u forward and w outboard in the frame of the engine.
const HOLD = {lp2: [[-8.34, 1.84, 8.2], [-8.43, 2.01, 7.1]], ip: [[-3.66, 1.84, 8.2], [-3.82, 2.02, 7.1]], hp: [[3.68, 1.84, 8.2], [3.84, 2.02, 7.1]], lp1: [[8.39, 1.82, 8.2], [8.49, 1.99, 7.1]]};
// Abaft L: into the changeover valve, from there to the turbine and to the condenser.
export const CHANGE_NET = both(n => [`steam/exhaust-${n}-aft`, `steam/turbine-in-${n}`, `steam/bypass-${n}`]);
export function changeover(g, L) {
  for (const [, n] of SIDES) {
    const A = `steam/exhaust-${n}-aft`, T = `steam/turbine-in-${n}`, C = `steam/bypass-${n}`, hole = at(A, L).p, R = lineOf(A).sec.d / 2;
    g.mat('machBed'); gland(g, add(hole, [-.036, 0, 0]), [-1, 0, 0], R, {R: R * 1.29}); laid(g, A, {a: hole, trim: [0, .9], every: 0, ends: [0, 0]});
    // A neck of the valve, 2.23 across, and the joint clear of its body.
    { const {line, sec} = lineOf(T), d = unit(sub(line[1], line[0])), neck = [add(line[0], mul(d, .85)), add(line[0], mul(d, 1.45))], had = g.idx.length; g.mat('machCast'); g.tube(neck, sec.d / 2 * 1.03, 26); note(g, 'pipe', neck, {r: sec.d / 2 * 1.03, from: had, run: T}); note(g, 'valve', [line[0]], {r: sec.d / 2, L: 2.23 / 2}); } laid(g, T, {trim: [1.45, .02], every: 0, step: .22 /* light is worked out at the rings of a tube: with long steps all of them lay under a joint and the pipe was black */}); { const b = at(T, 76.5) /* clear of the gallery */; bellows(g, b.p, b.d, lineOf(T).sec.d / 2, .20); }
    const c = lineOf(C), s = c.line[0], e = c.line.at(-1), d = unit(sub(e, s)); g.mat('machCast'); g.tube([add(s, mul(d, -.5)), s], c.sec.d / 2, 26); g.tube([e, add(e, mul(d, .7))], c.sec.d / 2, 26); laid(g, C, {every: 0}); // necks of the valve and of the hood
  }
}

// Water of the condensers, condensate, and the steam that drives the pumps.
const WATER = ['condensate', 'condensate-pumps', 'airpump-lift', 'airpump-out'].map(k => `fresh/${k}`), DRIVE = ['airpump-steam', 'aux-airpump'].map(k => `steam/${k}`);
export const TURBINE_NET = [...both(n => [...['a', 'b'].flatMap(k => [`salt/circ-${n}-${k}`, `salt/circ-in-${n}-${k}`, `salt/circ-bed-${n}-${k}`, `steam/aux-circ-${k}-${n}`]), ...['', '/a', '/b'].map(k => `salt/circ-out-${n}${k}`), ...[...WATER, ...DRIVE].map(k => `${k}-${n}`), `steam/aux-${n}`, `steam/el-main-${n}`, `steam/el-exhaust-${n}`]), 'steam/dynamo-exhaust', 'el/dynamo-exhaust'], M = 65.017;
// Where a pump of the condensers stands: {x, y, z of the seat, the way its casing looks}.
export const circulating = () => both(n => ['a', 'b'].map(k => { const {joints: j, at: [x, y, z]} = entryOf(`salt/circ-pump-${n}-${k}`), way = Math.sign(x - j.steam[0]); return {x: x - way * 1.42, y, z: z - 1.12, way}; }));
export function turbineRoom(g, L, side) {
  for (const [q, n] of SIDES) {
    for (const k of ['a', 'b']) {
      laid(g, `salt/circ-${n}-${k}`, {mat: 'machBed'});
      // Sea valve at the end of the bed of the pump, its wheel over it: Plate VIII. The
      // water goes on inside the bed.
      const id = `salt/circ-in-${n}-${k}`, w = lineOf(id), v = [w.path[0][0], w.path[0][1]], z = w.path.at(-1)[2], z0 = w.path[0][2] + .04;
      g.mat('machBed'); g.at(place(...v, 0), () => { g.turn([[.42, z0], [.44, 2.1], [.48, z], [.44, z + .36], [.50, z + .37], [.50, z + .44], [.20, z + .50], [.12, z + .62], [.10, z + .72], [0, z + .73]], 24); studs(g, .47, 12, .014, .03, z + .44); g.mat('machSteel'); drum(g, .03, z + .7, z + 1.12, 9); g.mat('machRed'); g.at(place(0, 0, z + 1.06), () => wheel(g, .30, .016)); });
      laid(g, `steam/aux-circ-${k}-${n}`);
    }
    // Overboard. The pipe divides before the side into two abreast (Plate VIII: two valves at
    // y 12.5; photographs of the side: one opening 1.3 broad by .65 high, x 77.9, z 9.75).
    // The casting between is inferred: round at the pipe, broad and low at the two.
    const o = `salt/circ-out-${n}`, w = lineOf(o), e = w.line.at(-1), R = w.sec.d / 2, two = ['a', 'b'].map(k => { const v = lineOf(`${o}/${k}`); return {id: `${o}/${k}`, r: v.sec.d / 2, foot: stretch(`${o}/${k}`, v.path[1]).line[0], end: v.line.at(-1)}; }), [s, t] = two;
    laid(g, o, {mat: 'machBed', ends: [1, 0]}); joint(g, e, [0, q, 0], R);
    const mid = (s.foot[0] + t.foot[0]) / 2, half = (t.foot[0] - s.foot[0]) / 2, far = s.r * 1.04, K = 32, from = g.idx.length;
    const ring = u => Array.from({length: K}, (_, i) => { const a = (i + .5) / K * TAU, c = Math.cos(a), h = Math.sin(a); return [mix(e[0] + R * 1.03 * c, mid + Math.sign(c) * half + far * c, u), mix(e[1], s.foot[1], u), mix(e[2] + R * 1.03 * h, s.foot[2] + far * h, u)]; });
    g.loft([0, .25, .5, .75, 1].map(u => ring(u * u * (3 - 2 * u)).map(p => [p[0], mix(e[1], s.foot[1], u), p[2]])), {closeU: true, both: true}); g.fill(ring(1).map(p => [p[0], p[2]]), ([x, z]) => [x, s.foot[1], z], {step: .5, flip: q > 0});
    note(g, 'tee', [e], {r: R, L: Math.max(...two.map(v => len(sub(v.foot, e)))), from}); // it reaches as far as both feet
    // Each goes on to the side and has a flange on the plating there.
    for (const v of two) { const stop = [v.end[0], q * (Math.abs(v.end[1]) - .07) /* against the plating: `side` is the inner edge of the frames */, v.end[2]]; laid(g, v.id, {mat: 'machBed', a: v.foot, b: stop, ends: [0, 0]}); joint(g, v.foot, [0, q, 0], v.r); note(g, 'branch', [e, v.foot], {r: v.r, main: R}); gland(g, stop, [0, -q, 0], v.r, {R: v.r * 1.44}); }
    for (const k of WATER) laid(g, `${k}-${n}`, {mat: 'machBed'}); for (const k of DRIVE) laid(g, `${k}-${n}`);
    const main = `steam/aux-${n}`; laid(g, main, {a: [L - .05, 8 * q, 10.1], ends: [0, 1]}); g.mat('machBed'); gland(g, [L - .036, 8 * q, 10.1], [-1, 0, 0], lineOf(main).sec.d / 2);
  }
  // What goes to and comes from the dynamo room, through bulkhead M.
  for (const n of ['port', 'stbd']) for (const [id, first] of [[`steam/el-main-${n}`, true], [`steam/el-exhaust-${n}`, false]]) { const p = at(id, M + .036).p; laid(g, id, first ? {b: p, ends: [1, 0]} : {a: p, ends: [0, 1]}); g.mat('machBed'); gland(g, p, [1, 0, 0], lineOf(id).sec.d / 2); }
  laid(g, 'el/dynamo-exhaust', {ends: [0, 0]});
  const id = 'steam/dynamo-exhaust'; laid(g, id, {b: at(id, L - .04).p, ends: [1, 0]}); g.mat('machBed'); gland(g, at(id, L - .036).p, [-1, 0, 0], lineOf(id).sec.d / 2);
}

// Surface feed heater on the after face of K to starboard, y -4.87 to -7.70: a pear in
// section, x 101.06 to 102.30, z 8.0 to 9.64 (Plates VII and VIII; Weir's Uniflux).
function surfaceHeater(g, K) {
  const PEAR = [[101.68, 8.0], [101.98, 8.06], [102.2, 8.24], [102.3, 8.52], [102.27, 8.84], [102.16, 9.16], [102.1, 9.42], [101.98, 9.58], [101.8, 9.64], [101.58, 9.6], [101.42, 9.44], [101.3, 9.16], [101.12, 8.84], [101.06, 8.52], [101.14, 8.24], [101.38, 8.06]].reverse();
  const mid = [101.68, 8.8], ring = (y, k) => PEAR.map(([x, z]) => [mix(mid[0], x, k), y, mix(mid[1], z, k)]), a = -7.62, b = -4.95;
  g.mat('machLag'); g.loft([a, -6.7, -5.8, b].map(y => ring(y, .97)), {closeU: true});
  g.mat('machCast'); for (const [y, s] of [[a, -1], [b, 1]]) { g.loft([ring(y - s * .02, .97), ring(y - s * .02, 1.03), ring(y + s * .05, 1.03), ring(y + s * .08, .9)], {closeU: true, flip: s < 0, creaseRow: [1, 2]}); g.fill(PEAR.map(([x, z]) => [mix(mid[0], x, .9), mix(mid[1], z, .9)]), ([x, z]) => [x, y + s * .08, z], {flip: s < 0, step: .5}); }
  g.mat('machPlate'); for (const y of [-7.1, -5.5]) { g.box([101.2, y - .05, 7.9], [K - .01, y + .05, 8.06], {bevel: .008}); g.box([101.45, y - .008, 7.35], [K - .01, y + .008, 7.9], {step: .5}); }
}
// Feed water in the engine room: hotwell, filters, heaters and feed pumps, with the
// auxiliary steam that drives them. A pipe under the plates is drawn there too.
const BOWS = entries().map(e => e.id).filter(id => id.startsWith('steam/aux-bow-'));
const CHESTS = entries().map(e => e.id).filter(id => /^fresh\/(port|starboard)-(hotwell|feed)-pump-\d-\d-(in|out)$/.test(id)), HEADERS = ['hotwell-out', 'hotwell-draw', 'hotwell-delivery', 'feed-draw', 'feed-delivery', 'filter-feed', 'filter-out'];
const FEED_MAINS = ['fresh/feed-main-port', 'fresh/feed-main-stbd'];
export const FEED_NET = [...CHESTS, ...FEED_MAINS, ...both(n => [...HEADERS, 'hotwell-in', 'hotwell-take', 'filter-in', 'heater-in', 'feed-suction', 'feed-riser', 'feed-range'].map(k => `fresh/${k}-${n}`).concat(['aux', 'aux-range', 'aux-er'].map(k => `steam/${k}-${n}`))), ...BOWS, 'fresh/feed-cross', 'fresh/feed-cold', 'fresh/heater-out', 'fresh/gravity', 'steam/dynamo-exhaust', 'steam/heater-exhaust'];
export function engineFeed(g, L, K, side) {
  for (const id of BOWS) laid(g, id, {every: 0}); for (const id of CHESTS) laid(g, id, {every: 0, mat: 'machBed'});
  for (const [q, n] of SIDES) {
    for (const k of HEADERS) { const id = `fresh/${k}-${n}`, l = lineOf(id).line, open = /draw|delivery/.test(k); laid(g, id, {mat: 'machBed', every: 2.6, ends: open ? [0, 0] : [1, 1]}); if (open) { g.mat('machBed'); blank(g, l[0], [-1, 0, 0], lineOf(id).sec.d / 2); blank(g, l.at(-1), [1, 0, 0], lineOf(id).sec.d / 2); } } // through the cover of feed-delivery comes the pipe of the last pump, half as wide
    for (const k of ['hotwell-in', 'hotwell-take']) laid(g, `fresh/${k}-${n}`, {mat: 'machBed'}); for (const k of ['filter-in', 'heater-in', 'feed-suction']) laid(g, `fresh/${k}-${n}`); laid(g, `fresh/feed-riser-${n}`, {mat: 'machCopper'});
    // The ranges at the side, on angles from the plating; what goes on forward passes K.
    for (const [id, mat] of [[`steam/aux-er-${n}`, 'machLag'], [`fresh/feed-range-${n}`, 'machCopper']]) {
      const w = lineOf(id), r = w.sec.d / 2, S = w.line[0], E = w.line.at(-1), on = E[0] > K - .1; laid(g, id, {mat, every: 2.4, ends: [0, 0], b: on ? at(id, K - .036).p : undefined}); g.mat('machBed');
      blank(g, S, sub(S, w.line[1]), r); if (on) gland(g, at(id, K - .036).p, [-1, 0, 0], r); else blank(g, E, sub(E, w.line.at(-2)), r);
      g.mat('machPlate'); for (let x = 93.4; x < Math.min(E[0], 101.9); x += 2.05) { const [, y, z] = at(id, x).p, w = q * (side(x, z) - .02); clip(g, [x, w, z], [0, -q, 0], Math.abs(w - y), [1, 0, 0], r, {w: .06}); }
    }
    { const w = lineOf(`fresh/hotwell-in-${n}`); g.mat('machBed'); for (const s of [-1, 1]) { const o = at(`fresh/hotwell-in-${n}`, L + s * .036); gland(g, o.p, [s, 0, 0], w.sec.d / 2); } blank(g, w.line.at(-1), [1, 0, 0], w.sec.d / 2); }
    const aux = `steam/aux-${n}`, r = lineOf(aux).sec.d / 2, k = at(aux, K - .036).p; laid(g, aux, {a: k, b: [L + .05, 8 * q, 10.1], ends: [0, 0]}); laid(g, `steam/aux-range-${n}`);
    g.mat('machBed'); gland(g, [L + .036, 8 * q, 10.1], [1, 0, 0], r); gland(g, k, [-1, 0, 0], r);
  }
  for (const id of ['fresh/feed-cross', 'fresh/heater-out', 'fresh/gravity', 'steam/heater-exhaust']) laid(g, id);
  { const id = 'fresh/feed-cold', stop = at(id, K - .036).p; laid(g, id, {mat: 'machCopper', b: stop, ends: [1, 0]}); g.mat('machBed'); gland(g, stop, [-1, 0, 0], lineOf(id).sec.d / 2); const [x, y] = lineOf(id).line[0]; collar(g, [x, y, FLOORS.engine], lineOf(id).sec.d / 2); }
  surfaceHeater(g, K);
  // The two feed mains of the boilers, .22 across on Plate VI, as far as K.
  for (const m of FEED_MAINS) { const p = at(m, K - .036).p; laid(g, m, {b: p, ends: [1, 0]}); g.mat('machBed'); gland(g, p, [-1, 0, 0], lineOf(m).sec.d / 2); }
  const id = 'steam/dynamo-exhaust', p = at(id, L + .036).p; laid(g, id, {a: p, ends: [0, 1]}); g.mat('machBed'); gland(g, p, [1, 0, 0], lineOf(id).sec.d / 2);
}
