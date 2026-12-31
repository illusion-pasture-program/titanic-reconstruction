// The auxiliary pumps of the engine and turbine rooms and every pipe that goes to them.
//
// The Shipbuilder 1911, Plate VIII, draws each pump as two cylinders side by side with a
// chest along one side and a flange at both ends of it. What each was, and where its
// joints lie: ship/auxplan.mjs. The pipes lie where crew/tools/runs-aux.mjs and
// plumbing-pumps-runs.mjs lay them; none is typed here. A stretch under the plates is
// not drawn: the pipe goes down through a gland in the floor. Where it passes a
// bulkhead, a deck or the side of the casing, there is a gland on either face.
import {add, len, mul, place, sub, unit} from '../core.mjs';
import {FLOORS, deckZ, half as breadth} from '../plan.mjs';
import {entries, entryOf, lineOf} from '../networks.mjs';
import {AUX, COOLERS, EVAPORATORS, FORM, OIL_TANK, SMALL} from '../auxplan.mjs';
import {PI, TAU, aim, alongX, bar, drum, studs, top, wells} from './machinery-kit.mjs';
import {blank, collar, gland, saddle} from './machinery-joints.mjs';
import {gaugeOn} from './machinery-gauges.mjs';
import CIRC from '../props/circulating-pump.mjs';
import {laid} from './machinery-laid.mjs';

const L = 81.382, FACE = .036, ER = [L + FACE, 102.413 - FACE], TR = [65.017 + FACE, L - FACE];
const plates = x => x > L ? FLOORS.engine : x > 69.48 ? FLOORS.turbineForward : FLOORS.turbineAft;
const has = re => entries().filter(e => e.path && re.test(e.id)).map(e => e.id);

// --- where a pipe can be seen -----------------------------------------------------------
// The room under G, the flats beside the casing on G, and the casing from there to the
// boat deck. Not within the thickness of a deck, nor in the plates of the casing.
const DECKS = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'], holes = {}, WALL = .075;
const holesOf = (d, [a, b]) => holes[d + a] ??= wells(d, a, b).filter(h => a > L - 1 ? h[0] > 81 && h[2] > 100 : h[2] > 80);
const inHole = (h, x, y, m) => x > h[0] + m && x < h[2] - m && y > h[1] + m && y < h[3] - m;
function open(room, p) {
  const [x, y, z] = p; if (x < room[0] || x > room[1]) return false;
  for (let i = DECKS.length - 1; i >= 0; i--) {
    const d = DECKS[i]; if (z < top(d, x)) continue; const h = holesOf(d, room);
    if (h.some(h => inHole(h, x, y, z > deckZ(d, x) ? WALL : 0))) return true;
    return d === 'G' && z > top('G', x) + .025 /* the plate of G, whose upper side lies at top() */ && z < top('F', x) && !h.some(h => inHole(h, x, y, .045)); // the plate of the casing stands .06 inside the hole
  }
  return true;
}

// What lies in either room. A run that passes L is drawn in both, each to its own face.
const RISERS = ['fresh/cold/rise', 'fresh/drink/rise', 'salt/cold/rise', 'salt/fire/rise', 'salt/hot/rise'];
const inRoom = room => id => lineOf(id).line.some(p => p[2] > plates(p[0]) && open(room, p));
const CAPS = new Map(); for (const e of entries()) if (e.what === 'cap' && e.at) for (const id of [e.from ?? []].flat()) CAPS.set(id, [...CAPS.get(id) ?? [], e.at]);
const ALL = has(/^steam\/(pumps?-|exhaust-bow-|exhaust-(port|starboard)-(hotwell|feed)|aux-condenser|aux-exhaust|refrigerator|brine-pumps|circ-exhaust|airpump-exhaust|evaporator|steering(-exhaust)?$)|^bilge\/((ballast|bilge)-[12]-|turbine-pump-)|^salt\/(sea-er|pump-out|pump-delivery|cold-|warm-|aux-|hot-salt-pump-|oil-water-|evaporator-)|^fresh\/(pump-|aux-)|^oil\//).concat(RISERS);
// The brine mains to the cold chambers go on abaft L along the port side of the turbine
// room and rise through G in the after corner of the electric engine room.
export const BRINE = ['salt/brine-flow', 'salt/brine-return'];
export const ER_AUX = ALL.filter(inRoom(ER)), TR_AUX = ALL.concat(BRINE).filter(inRoom(TR));

export function auxKinds(s) {
  s.kind('machinery/duplex-pump', {material: 'machGloss', evidence: 'The Shipbuilder 1911, Plate VIII: two cylinders side by side, a chest with a flange at each end; Fig. 67 for the make of such pumps', status: 'sister', ship: 'Olympic', note: 'Plan measured on the plate, heights and details after the feed pumps of Fig. 67', label: 'Duplex steam pump'}, g => {
    const X = -.12, [sx, sy, sz] = FORM.steam, F = FORM.flange; g.step = .4;
    g.mat('machBed'); g.box([-.42, -.58, 0], [.45, .58, .08], {bevel: .015});
    for (const y of [-.29, .29]) g.at(place(X, y, 0), () => {
      g.mat('machGloss'); g.turn([[.25, .08], [.25, .13], [.2, .15], [.2, .94], [.25, .96], [.25, 1.02], [.07, 1.04], [.07, 1.12], [0, 1.12]], 20); studs(g, .225, 8, .013, .02, 1.02);
      g.mat('machSteel'); for (const [u, v] of [[-.15, -.15], [-.15, .15], [.15, -.15], [.15, .15]]) bar(g, [u, v, 1.0], [u, v, 1.8], .024, 8); drum(g, .032, 1.05, 1.8, 10); g.mat('machBed'); g.box([-.06, -.06, 1.36], [.06, .06, 1.5], {bevel: .012});
      g.mat('machGloss'); g.turn([[.05, 1.74], [.25, 1.78], [.25, 1.85], [.21, 1.87], [.21, 2.4], [.25, 2.42], [.25, 2.48], [.12, 2.53], [0, 2.54]], 22); studs(g, .23, 10, .012, .02, 2.48);
      g.mat('brass'); for (const z of [1.94, 2.33]) g.turn([[.211, z], [.217, z + .005], [.217, z + .03], [.211, z + .035]], 22);
    });
    // The valves of either pump are worked from the rod of the other: a lever across.
    g.mat('machSteel'); for (const q of [-1, 1]) { bar(g, [X, q * .29, 1.43], [.13, q * .29, 1.43], .016, 6); bar(g, [.13, q * .29, 1.43], [.13, -q * .10, 1.62 + q * .04], .014, 6); bar(g, [.13, -q * .10, 1.62 + q * .04], [.13, -q * .10, 1.94], .014, 6); }
    // Water chest with its four covers, and a neck and flange at each end.
    g.mat('machGloss'); g.box([.05, -.49, .16], [.42, .49, .84], {bevel: .035}); for (const y of [-.29, .29]) g.box([-.02, y - .13, .22], [.08, y + .13, .8], {bevel: .02});
    for (const y of [-.24, .24]) for (const z of [.33, .66]) g.at(aim([.42, y, z], [1, 0, 0]), () => { g.turn([[.115, 0], [.115, .028], [.07, .04], [0, .042]], 16); studs(g, .095, 6, .01, .016, .028); });
    for (const q of [-1, 1]) g.at(aim([FORM.chest, q * .47, F], [0, q, 0]), () => { g.turn([[.10, 0], [.10, .08], [.155, .085], [.155, FORM.half - .47], [0, FORM.half - .47]], 20); });
    // Steam chest between the cylinders, steam in on one stub and out by the other.
    g.box([.0, -.25, 1.93], [.3, .25, 2.34], {bevel: .03}); g.box([-.05, -.2, 2.0], [.02, .2, 2.28], {}); for (const q of [-1, 1]) g.at(place(sx, q * sy, 2.33), () => g.turn([[.04, 0], [.04, .075], [.066, .08], [.066, sz - 2.33], [0, sz - 2.33]], 14));
    g.mat('brass'); for (const y of [-.29, .29]) g.at(aim([X - .21, y, 2.0], [-1, 0, 0]), () => g.turn([[.018, 0], [.018, .05], [.03, .055], [.03, .09], [0, .1]], 9)); // drain cocks
  });
  // Shell and tubes of an oil cooler, along x.
  s.kind('machinery/oil-cooler', {material: 'machGloss', evidence: 'The Shipbuilder 1911, p. 243: "two oil coolers"', status: 'inferred', note: 'No picture known. Form of a small surface condenser of the time', label: 'Oil cooler'}, g => {
    const {r, half} = COOLERS[0]; g.step = .5; g.at(alongX(0, 0, 0), () => g.turn([[0, -half], [r * .5, -half], [r * .92, -half + .05], [r * .92, -half + .1], [r * 1.25, -half + .102], [r * 1.25, -half + .15], [r, -half + .152], [r, half - .152], [r * 1.25, half - .15], [r * 1.25, half - .102], [r * .92, half - .1], [r * .92, half - .05], [r * .5, half], [0, half]], 24));
    g.mat('machBed'); for (const x of [-.32, .32]) g.box([x - .03, -.15, -.382], [x + .03, .15, -.12], {bevel: .01}); for (const x of [-.4, .4]) g.at(place(x, 0, r - .02), () => g.turn([[.045, 0], [.045, .0], [.07, .005], [.07, .02], [0, .02]], 12));
  });
}

// A pipe as far as it can be seen. The oil pipes run in the open pits under the turbine
// and its bearings as well and are drawn whole.
function drawn(g, id, room, {mat, every = 3}) {
  const w = lineOf(id), P = w.line, r = w.sec.d / 2, last = P.length - 1, along = [0]; for (let i = 1; i <= last; i++) along.push(along[i - 1] + len(sub(P[i], P[i - 1])));
  // Through the ship's side: as far as the plating, where the sea valve is bolted on.
  const beyond = p => !!w.entry.outlet && Math.abs(p[1]) > breadth(p[0], p[2]) - .012;
  const whole = id.startsWith('oil/'), inside = p => open(room, p) && (whole || p[2] > plates(p[0]) - .02) && !beyond(p), cuts = [], at = m => { let i = 1; while (i < last && along[i] < m) i++; const t = (m - along[i - 1]) / (along[i] - along[i - 1]); return {p: add(P[i - 1], mul(sub(P[i], P[i - 1]), t)), d: unit(sub(P[i], P[i - 1]))}; };
  let from = inside(P[0]) ? 0 : null; const total = along[last], n = Math.ceil(total / .02), edge = (u, v) => { const up = inside(at(u).p); for (let k = 0; k < 24; k++) { const m = (u + v) / 2; if (inside(at(m).p) === up) u = m; else v = m; } return (u + v) / 2; };
  for (let i = 1; i <= n; i++) { const u = (i - 1) / n * total, v = i / n * total, x = inside(at(u).p), y = inside(at(v).p); if (x !== y) { const m = edge(u, v); if (y) from = m; else { cuts.push([from, m]); from = null; } } }
  if (from !== null) cuts.push([from, total]);
  const caps = CAPS.get(id) ?? [], capped = p => caps.some(q => len(sub(p, q)) < .02);
  for (const [u, v] of cuts) {
    if (v - u < .05) continue; const start = u < 1e-6, end = v > total - 1e-6;
    laid(g, id, {a: u, b: v, mat, every, ends: [start && !capped(P[0]) ? 1 : 0, end && !capped(P[last]) ? 1 : 0]});
    g.mat('machBed'); for (const [m, was, s] of [[u, start, 1], [v, end, -1]]) {
      const {p, d} = at(m); if (was) { if (capped(p)) blank(g, p, mul(d, -s), r); continue; }
      if (!whole && Math.abs(d[2]) > .7 && p[2] < plates(p[0]) + .02) { collar(g, [p[0], p[1], plates(p[0])], r); continue; }
      gland(g, p, Math.abs(d[2]) > .7 ? [0, 0, Math.sign(d[2]) * s] : mul(d, s), r);
    }
  }
  // An oil pipe that comes up through the plates, not in one of the pits.
  if (whole) for (let i = 1; i <= last; i++) { const p = P[i - 1], q = P[i], z = plates(p[0]); if ((p[2] - z) * (q[2] - z) < 0 && Math.abs(p[1]) > 2.6 && Math.abs(Math.abs(p[1]) - 5.2) > 1.05) { g.mat('machBed'); gland(g, [p[0], p[1], z], [0, 0, 1], r); } }
  // Onto the oil pipe along a thrust block.
  if (id.startsWith('oil/to-thrust')) { g.mat('machCopper'); saddle(g, P[last], [1, 0, 0], .02, [0, 0, 1], .02); }
}
const matOf = id => id.startsWith('steam/') || id.startsWith('salt/brine') ? 'machLag' : /^(oil|fresh)\//.test(id) ? 'machCopper' : 'machBed';
const pumps = (g, [a, b]) => { for (const {x, y, z, f, k = 1, kz = 1, rate, duty = 'sea'} of AUX) if (x > a && x < b) g.put('prop/duplex-pump', x, y, z, f * PI / 2, {scale: [k, k, kz], with: {rate, duty}}); };
const nets = (g, room, ids) => { for (const id of ids) drawn(g, id, room, {mat: matOf(id)}); };

export const erPumps = g => {
  pumps(g, ER);
  // The two small pumps of the auxiliary condenser. The casting between the mouth of the
  // circulating pump, which is no circle at this scale, and its pipe; and the box that
  // takes the suction at the after end of the bed.
  const {circ: c, air: a, condenser: d} = SMALL, z = c.z; g.put('prop/circulating-pump', c.x, c.y, c.z, 0, {scale: c.k, with: {rate: 230}}); { const [u, v, w] = CIRC.joints.gauge; gaugeOn(g, [c.x + u * c.k[0], c.y + v * c.k[1], c.z + w * c.k[2]], -PI / 2, {of: 'auxiliary', says: 'STEAM', lo: 0, hi: 200, by: 50, value: 100, red: 120, R: .06}); } g.put('prop/air-pump', a.x, a.y, a.z, 0, {scale: a.k, with: {rate: 26}}); g.put('machinery/condenser-small', d.x, d.y, d.z, 0);
  g.mat('machGloss'); const m = entryOf('salt/aux-circ-pump').joints, [ax, ay] = [.40 * c.k[0], .40 * c.k[1]]; g.loft([[-.03, ax, ay], [0, ax, ay], [.07, .1, .1], [.10, .1, .1]].map(([h, p, q]) => Array.from({length: 24}, (_, i) => [m.out[0] + p * Math.cos(i / 24 * TAU), m.out[1] + q * Math.sin(i / 24 * TAU), m.out[2] - .03 + h * .3])), {closeU: true});
  g.box([m.in[0], c.y - .17, z], [m.in[0] + .26, c.y + .17, z + .34], {bevel: .02});
};
export const erPipes = g => nets(g, ER, ER_AUX);
export const trPumps = g => {
  pumps(g, TR); for (const c of COOLERS) g.put('machinery/oil-cooler', c.x, c.y, c.z, 0);
  for (const [x, y, z] of EVAPORATORS) { g.put('machinery/evaporator', x, y, z, 0); gaugeOn(g, [x + .43, y, z + 1.65], 0, {of: 'evaporator', R: .10, says: 'EVAPORATOR', lo: 0, hi: 60, by: 10, value: 15}); }
  const {x, y, z} = OIL_TANK; g.mat('machPlate'); g.box([x[0], y[0], z[0]], [x[1], y[1], z[1]], {bevel: .01});
};
export const trPipes = g => nets(g, TR, TR_AUX);
// Between bulkhead M and the under side of G.
export const elBrine = g => {
  const M = 65.017 - FACE; for (const id of BRINE) {
    const w = lineOf(id), r = w.sec.d / 2, seen = p => p[0] < M && p[0] > 60 && p[2] < top('G', p[0]); let from = null, to = null, m = 0;
    for (let i = 1; i < w.line.length; i++) { const p = w.line[i - 1], d = sub(w.line[i], p), l = len(d), n = Math.max(1, Math.ceil(l / .005)); for (let k = 0; k <= n; k++) if (seen(add(p, mul(d, k / n)))) { from ??= m + l * k / n; to = m + l * k / n; } m += l; }
    if (from === null) continue; const P = laid(g, id, {a: from, b: to, mat: 'machLag', every: 3, ends: [0, 0]}); g.mat('machBed');
    for (const p of [P[0], P.at(-1)]) gland(g, p, p[0] > M - .1 ? [-1, 0, 0] : [0, 0, -1], r);
  }
};
