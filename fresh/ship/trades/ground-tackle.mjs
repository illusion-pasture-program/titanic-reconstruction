// Windlass and capstan gear by Napier Brothers: on deck the drums, cable holders and stands of
// forecastle and poop; on C the engines that drive them, the winch of the centre anchor's
// hawser, steam and exhaust, and the rods from the hand wheels down to what they work.
// Places: ship/ground-tackle/places.mjs; objects: props/capstan, cable-holder, deck-stand,
// windlass-gear, capstan-gear, hawser-winch; runs: crew/tools/runs-ground-tackle.mjs; page with
// sources and doubts: crew/props/ground-tackle.md. The cable itself: cargo.mjs.
import {PASSAGE, deckZ, headAt} from '../plan.mjs';
import {links, floorAt} from '../cargo.mjs';
import {listOf, lineOf} from '../networks.mjs';
import {laid, under} from '../rooms/machinery-laid.mjs';
import {gland, joint} from '../rooms/machinery-joints.mjs';
import {flange, valve} from '../rooms/machinery-kit.mjs';
import {pieces} from '../steel.mjs';
import {place} from '../core.mjs';
import {RAU, SB, NARA, M153, HOLDER} from '../ground-tackle/numbers.mjs';
import {MACHINES, DRUMS, HOLDERS, STANDS, FAIRLEADS, PART, unit} from '../ground-tackle/places.mjs';
import {fairlead} from '../ground-tackle/hatch.mjs';
import {screen} from '../ground-tackle/screen.mjs';
import {SCREEN} from '../crew-fore-plan.mjs';

const IRON = 'store/iron-japanned', BRASS = 'store/brass-dull', UPW = [0, 0, 1], C = x => deckZ('C', x);
let beams; const beamOf = x => { beams ??= pieces('beam', -8, 254).filter(m => m.id.startsWith('steel/beam/B/')).map(m => ({x: m.path[0][0], foot: m.path[0][2] - m.size[1] / 2})); return beams.find(b => Math.abs(b.x - x) < .06); }, ceiling = x => beamOf(x)?.foot ?? headAt('C', x);
// Angle of the first snug: it stands in a link that is on edge as cargo.mjs lays the cable.
export function firstSnug(h) { const on = links(h.side === 'port' ? 1 : -1).filter(l => Math.hypot(l.p[0] - h.x, l.p[1] - h.y) < HOLDER.r + .02 && Math.abs(l.u[2]) < .5); return on.length ? Math.atan2(on[0].p[1] - h.y, on[0].p[0] - h.x) : 0; }

// --- rods of the hand wheels: straight lengths, a box with a pair of bevels at every corner -------
const T = (id, x = 0, y = 0) => { const m = MACHINES.find(q => q.id === id), v = m.ports.valve, top = m.ports.valve[2] + (m.prop === 'windlass-gear' ? .264 : .245); return unit(m, [v[0] + x, v[1] * m.h + y, top]); };
export const RODS = STANDS.map(s => {
  const z = floorAt('B', s.x), top = [s.x, s.y, z + .20], q = s.kind === 'brake' ? null : T(s.to);
  if (s.to.startsWith('holder')) { const h = HOLDERS.find(h => h.side === (s.y > -1 ? 'port' : 'starboard')), k = Math.sign(h.y), lo = deckZ('B', 241.6) - .43, y = s.y > -1 ? .95 : -1.99; return {...s, path: [top, [s.x, s.y, lo], [s.x, y, lo], [241.80, y, lo], [241.80, y, floorAt('B', 241.80) + .06]], end: 'the brake in the box of the cable holder', k}; }
  if (s.kind === 'tall') { const lo = q[2] + .10; return {...s, path: [top, [s.x, s.y, lo], [q[0], s.y, lo], [q[0], q[1], lo], [q[0], q[1], q[2] - .02]], end: 'change valve of the engine'}; }
  const hi = q[2] + .14, lo = deckZ('B', 240.1) - 1.14, /* under the exhaust */ y = Math.sign(q[1]) * 3.62;
  return {...s, path: s.y < -3 ? [top, [s.x, s.y, hi], [q[0], s.y, hi], [q[0], q[1], hi], [q[0], q[1], q[2] - .02]] : [top, [s.x, s.y, lo], [s.x, y, lo], [q[0], y, lo], [q[0], y, hi], [q[0], q[1], hi], [q[0], q[1], q[2] - .02]], end: 'change valve of the engine'};
});
function rods(g) {
  for (const r of RODS) {
    const P = r.path; for (let i = 1; i < P.length; i++) { g.mat('store/steel-oiled'); g.tube([P[i - 1], P[i]], .0145, 8, {caps: true}); }
    g.mat(IRON); g.at(place(P[0][0], P[0][1], deckZ('B', P[0][0])), () => g.turn([[.045, -.02], [.045, -.012], [.028, -.010], [.028, .03], [.0145, .03]], 12)); // gland in the plate
    for (let i = 1; i < P.length - 1; i++) { // the box hangs on two bars from the deck over it
      const [x, y, z] = P[i], up = ceiling(x) + .004; g.mat(IRON); g.box([x - .045, y - .045, z - .045], [x + .045, y + .045, z + .045], {bevel: .008}); g.mat(BRASS); for (const j of [i - 1, i + 1]) { const d = P[j].map((v, k) => v - P[i][k]), l = Math.hypot(...d), t = d.map(v => v / l); g.tube([P[i].map((v, k) => v + t[k] * .04), P[i].map((v, k) => v + t[k] * .068)], .024, 10, {caps: true}); }
      if (P[i - 1][2] - z < .3 && up - z > .06) { g.mat(IRON); for (const k of [-1, 1]) g.box([x + k * .03 - .004, y - .014, z + .04], [x + k * .03 + .004, y + .014, up], {step: 1}); }
    }
    for (let i = 1; i < P.length; i++) if (Math.abs(P[i][2] - P[i - 1][2]) < .02) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), n = Math.floor(l / 1.5); for (let k = 1; k <= n; k++) { const t = k / (n + 1), p = P[i - 1].map((v, j) => v + (P[i][j] - v) * t), up = ceiling(p[0]) + .004; g.mat(IRON); g.box([p[0] - .012, p[1] - .012, p[2] + .012], [p[0] + .012, p[1] + .012, up], {step: 1}); g.mat(BRASS); g.box([p[0] - .022, p[1] - .022, p[2] - .022], [p[0] + .022, p[1] + .022, p[2] + .022], {bevel: .004}); } }
  }
}
// A strap round the pipe on two flat bars, up to the beam or the plate over it.
function hang(g, id, {below = 1.4, square = false /* none on legs that run aslant: the strap would cut into them */} = {}) {
  const w = lineOf(id), r = w.sec.d / 2, {line} = w; g.mat(IRON);
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1], q = line[i], l = Math.hypot(...q.map((v, k) => v - p[k])); if (Math.abs(q[2] - p[2]) > l * .1 || l < .8 || square && Math.min(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) > l * .1) continue; const alongX = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]), n = Math.max(1, Math.round(l / 1.9));
    for (let k = 0; k < n; k++) {
      let t = (k + .5) / n, c = p.map((v, j) => v + (q[j] - v) * t); if (p[2] < C(c[0]) + .9) continue;
      if (alongX) { ceiling(c[0]); const b = beams.reduce((a, b) => Math.abs(b.x - c[0]) < Math.abs(a.x - c[0]) ? b : a); if ((b.x - p[0]) * (b.x - q[0]) < 0) { t = (b.x - p[0]) / (q[0] - p[0]); c = p.map((v, j) => v + (q[j] - v) * t); } }
      const up = ceiling(c[0]) + .004; if (up - c[2] > below || up < c[2]) continue;
      for (const e of [-1, 1]) { const o = e * (r + .004); g.box(alongX ? [c[0] - .018, c[1] + o - .004, c[2]] : [c[0] + o - .004, c[1] - .018, c[2]], alongX ? [c[0] + .018, c[1] + o + .004, up] : [c[0] + o + .004, c[1] + .018, up], {step: 1}); }
      const arc = Array.from({length: 9}, (_, j) => { const a = Math.PI + j / 8 * Math.PI; return [(r + .005) * Math.cos(a), (r + .005) * Math.sin(a)]; }); g.loft([-.018, .018].map(d => arc.map(([a, b]) => alongX ? [c[0] + d, c[1] + a, c[2] + b] : [c[0] + a, c[1] + d, c[2] + b])), {both: true});
    }
  }
}
// The stop valve of each engine, on its own pipe near it: entries steam/stop/* of the list.
function stops(g, runs) {
  for (const e of listOf('machinery').values()) if (e.id.startsWith('steam/stop/') && runs.has([e.from].flat()[0])) { const w = lineOf([e.from].flat()[0]); let d = null; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], l = Math.hypot(...b.map((v, k) => v - a[k])), t = b.reduce((s, v, k) => s + (v - a[k]) * (e.at[k] - a[k]), 0) / l / l; if (t >= -.01 && t <= 1.01 && Math.hypot(...a.map((v, k) => v + (b[k] - v) * t - e.at[k])) < .01) d = b.map((v, k) => (v - a[k]) / l); } if (!d) throw Error(`${e.id} stands beside its pipe`); stop(g, e.at, d, w.entry.id, {up: e.turn, stem: 3}); }
}
// A valve is made for the bare pipe, bolted between two flanges. The lagging ends a bolt's length before
// them, so that the bolts can be drawn: usual practice, inferred. `gapsOf`: the places on a run for laid().
const HALF = r => r * 1.9, BOLT = .10, gapsOf = (id, ...more) => [...[...listOf('machinery').values()].filter(e => e.id.startsWith('steam/stop/') && [e.from].flat()[0] === id).map(e => e.at), ...more].map(at => ({at, half: HALF(under(id)) + BOLT}));
function stop(g, at, d, id, o) { const r = under(id); valve(g, at, d, r, {body: 'store/green-grey-paint', hand: IRON, ...o}); g.mat(IRON); for (const k of [-1, 1]) joint(g, at.map((v, i) => v + d[i] * k * HALF(r)), d, r); }
const FWD = n => ['steam/windlass-header', 'steam/windlass-aft', 'steam/windlass-cross', 'steam/windlass-stbd', 'steam/capstan-fwd-port', 'steam/capstan-fwd-stbd', 'steam/hawser-winch-steam'].filter(() => n), BACK = ['steam/hawser-winch-exhaust','steam/windlass-exhaust-aft', 'steam/windlass-exhaust-port', 'steam/windlass-exhaust-stbd', 'steam/capstan-fwd-exhaust-port', 'steam/capstan-fwd-exhaust-stbd'];
const POOP = ['port', 'stbd'].flatMap(n => ['', '-exhaust'].flatMap(k => [`steam/capstan-aft${k}-${n}`, `steam/capstan-aft${k}-${n}-fore`]));

export default function groundTackle(s) {
  const D = {material: 'store/black-paint-cast', evidence: RAU, status: 'photograph', ship: 'Olympic'}, E = {parent: 'deck/C', material: 'store/green-grey-paint', evidence: `${SB}; ${NARA}; form after ${M153}`, status: 'sister', ship: 'Mauretania'};
  s.part({id: 'ground-tackle', name: 'Windlass and capstan gear', parent: 'hull', ...D, note: 'By Napier Brothers, Glasgow'});
  // --- on deck -------------------------------------------------------------------------------------
  s.part({id: 'ground-tackle/capstans', name: 'Capstans', parent: 'ground-tackle', ...D, note: 'Those of the poop inferred to be like those of the forecastle'}, g => { for (const d of DRUMS) g.put('prop/capstan', d.x, d.y, floorAt('B', d.x), 0, {with: {kind: d.kind}}); });
  s.part({id: 'ground-tackle/cable-holders', name: 'Cable holders', parent: 'ground-tackle', ...D}, g => { for (const h of HOLDERS) g.put('prop/cable-holder', h.x, h.y, floorAt('B', h.x), 0, {with: {side: h.side, first: firstSnug(h)}}); });
  s.part({id: 'ground-tackle/stands', name: 'Hand wheels of the windlass gear', parent: 'ground-tackle', ...D, note: 'Form and place from the plate; what each worked is inferred'}, g => { for (const t of STANDS) g.put('prop/deck-stand', t.x, t.y, floorAt('B', t.x), 0, {with: {kind: t.kind, handle: !!t.handle}}); });
  s.part({id: 'ground-tackle/fairleads', name: 'Roller fairleads of the forecastle', parent: 'ground-tackle', ...D, note: 'Forward pair seen on both sides; the after one to starboard only'}, g => { for (const f of FAIRLEADS) g.at(place(f.x, f.y, floorAt('B', f.x), f.turn), () => fairlead(g)); });
  // --- on C ----------------------------------------------------------------------------------------
  const NAME = {'windlass-port': 'Windlass engine, port', 'windlass-stbd': 'Windlass engine, starboard', 'fwd-port': 'Capstan engine, forward, port', 'fwd-stbd': 'Capstan engine, forward, starboard, with a second drum', 'aft-port': 'Capstan engine, right aft, port, with the fifth drum', 'aft-stbd': 'Capstan engine, right aft, starboard', 'poop-port': 'Capstan engine, aft, port', 'poop-stbd': 'Capstan engine, aft, starboard', winch: 'Winch of the centre anchor’s hawser'};
  for (const m of MACHINES) s.part({id: PART(m), name: NAME[m.id], ...E, ...(m.id === 'winch' ? {evidence: `${NARA}; ${SB}`, status: 'inferred', ship: 'Titanic'} : {})}, g => g.put('prop/' + m.prop, m.x, m.y, m.z, m.turn, {with: {...m.with, ...(m.spindle ? {rise: Math.round((floorAt('B', m.spindle[0]) - m.z) * 1e3) / 1e3} : {})}}));
  s.part({id: 'ground-tackle/controls', name: 'Rods from the hand wheels to valves and brakes', ...E, evidence: `${M153}: hand wheels on deck with rods to the valves`, status: 'inferred', note: 'Ways and what each wheel works inferred', net: [...listOf('machinery').values()].filter(e => e.what === 'rod' && e.part === 'ground-tackle/controls').map(e => e.id)}, rods);
  s.part({id: 'ground-tackle/screen', name: 'Lattice screen before the windlass space', parent: 'deck/C', material: 'steelWhite', evidence: SCREEN.evidence, status: SCREEN.status, ship: 'Titanic', note: 'Place and door from the plan; that it was steel lattice, and its height, inferred. Form after the lift gates of H1528'}, screen);
  // --- steam and exhaust ------------------------------------------------------------------------------
  const L = listOf('machinery'); if (!L.has('steam/windlass-header')) return; // lists from before runs-ground-tackle.mjs: the pipes wait for them
  const N = {parent: 'ground-tackle', material: 'machLag', evidence: SB, status: 'inferred', ship: 'Titanic', note: 'Way inferred: crew/tools/runs-ground-tackle.mjs'}, W = 'steam/windlass', X = 'steam/windlass-exhaust', foot = id => { const {line} = lineOf(id), i = line.findIndex((p, j) => j && p[0] > 235 && (p[2] - C(p[0])) * (line[j - 1][2] - C(p[0])) <= 0 && p[2] !== line[j - 1][2]); return [line[i][0], line[i][1], C(line[i][0])]; };
  s.part({id: 'ground-tackle/pipes', name: 'Steam and exhaust of the windlass and capstan engines, forward', ...N, net: [W, ...FWD(1), X, ...BACK]}, g => {
    const a = foot(W), b = foot(X), corners = new Set([W, X, ...FWD(1), ...BACK]), main = [a[0], a[1], a[2] + 1.15]; laid(g, W, {a, ends: [0, 0], every: 0, corners, gaps: gapsOf(W, main)}); laid(g, X, {b, ends: [1, 0], corners}); g.mat(IRON); flange(g, a, UPW, .13, {n: 8}); flange(g, b, UPW, .11, {n: 8}); hang(g, X);
    const down = lineOf(X).path.find((p, i, A) => i && p[0] < 235 && A[i + 1][2] < p[2] - 5); // where it goes down to the firemen's passage
    laid(g, X, {a: [down[0], down[1], 7.40], ends: [0, 0]}); g.mat(IRON); { const r = lineOf(X).sec.d / 2; gland(g, [down[0], down[1], 7.40], [0, 0, -1], r, {R: Math.min(r * 1.55 + .035, PASSAGE.shaft.a - down[0] - .012)}); } // a full flange stood through the wall of the stair trunk
    for (const id of [...FWD(1), ...BACK]) { laid(g, id, {ends: [1, 1], every: 0, corners, gaps: gapsOf(id)}); hang(g, id); } stops(g, corners);
    stop(g, main, UPW, W, {up: [-1, 0, 0], stem: 1.6}); // stop valve of the whole range, in reach
  });
  s.part({id: 'ground-tackle/pipes-aft', name: 'Steam and exhaust of the capstan engines, aft', ...N, net: POOP}, g => { for (const id of POOP) { laid(g, id, {ends: [1, 1], every: 0, corners: new Set(POOP), gaps: gapsOf(id)}); hang(g, id); } stops(g, new Set(POOP)); });
  // The three steam winches of hatches 1 and 2 (winches.mjs) hang on the same two pipes. On deck their own pipes, with a flange on the planks, go on.
  const WINCH = [1, 2, 3].flatMap(n => ['steam', 'exhaust', 'drain'].map(k => `steam/winch-${n}-${k}`)).filter(id => L.has(id));
  if (WINCH.length) s.part({id: 'ground-tackle/winch-pipes', name: 'Steam, exhaust and drains of the steam winches', ...N, evidence: `${SB}, p0314: three steam winches at hatches 1 and 2`, note: 'That they hang on the pipes of the windlass, and every way, inferred: crew/tools/runs-winch-steam.mjs', net: WINCH}, g => { for (const id of WINCH) {
    const [, k] = /-(steam|exhaust|drain)$/.exec(id), {path} = lineOf(id), top = k === 'steam' ? path.at(-1) : path[0], deck = floorAt('B', top[0]), end = [top[0], top[1], Math.min(top[2], deck) - .03], r = {steam: .030, exhaust: .037, drain: .017}[k];
    laid(g, id, {...(k === 'steam' ? {b: end, ends: [1, 0]} : {a: end, ends: [0, 1]}), every: 0, mat: k === 'drain' ? 'machCopper' : 'machLag'}); hang(g, id, {square: true});
    // The deck slopes and the bed is level: from the planks up to the winch's own flange a bare pipe, with a plate on the planks.
    g.mat(k === 'drain' ? 'machCopper' : 'store/dull-red-paint'); g.tube([end, top], r, 12, {caps: true}); g.mat(IRON); flange(g, [top[0], top[1], deck + .008], UPW, r * 2, {t: .016, n: 0});
  } });
}

const V = (name, eye, target, fov = 60) => ({name, group: 'Windlass and capstans', eye, target, fov});
export const views = {
  'tackle-deck': V('Forecastle: capstans and cable holders', [236.6, 5.6, 28.2], [243.6, -.6, 25.2]),
  'tackle-holder': V('Cable holder, port', [240.2, 3.4, 26.5], [242.5, 1.4, 25.5], 50),
  'tackle-hatch': V('Steel cover of No. 1 hatch', [240.6, 5.4, 27.4], [235.6, .8, 25.0], 50),
  'tackle-worm': V('Worm and wheel of the fore capstan', [246.1, .2, 23.5], [246.7, 1.9, 22.6], 60),
  'tackle-rau': V('Forecastle as in Rau’s plate', [199.12, 13.67, 31.96], [243, -1, 25], 30),
  'tackle-engines': V('Windlass engines on C', [249.0, -.2, 23.75], [242.6, .9, 22.8], 74),
  'tackle-windlass': V('Windlass engine, port', [245.9, 4.4, 23.6], [243.0, 2.0, 22.9], 66),
  'tackle-fwd': V('Capstan engine and lower drum', [242.6, -3.0, 23.5], [238.9, -3.4, 22.6], 70),
  'tackle-winch': V('Winch of the hawser', [248.0, -2.6, 23.9], [250.6, .3, 23.1], 70),
  'tackle-screen': V('Lattice screen on C, from the starboard passage', [234.6, -3.0, 23.5], [237.6, .4, 22.9], 80),
  'tackle-aft': V('Capstan engines right aft, fifth drum', [-6.2, 1.8, 22.5], [-2.6, .6, 21.5], 75),
};
