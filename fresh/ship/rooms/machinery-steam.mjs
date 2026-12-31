// Main steam: from the stop valve on each boiler to bulkhead K, joint by joint.
//
// The Shipbuilder 1911, Plate VI (elevation and plan of boiler rooms 1 and 2) and
// Fig. 44 (sections). Read there, for the owner's notes 41, 42 and 43:
//   the stop valve stands on the crown 1.35 to 1.45 m abaft the middle of a
//   double-ended boiler, .87 abaft that of a single-ended one; its mouths lie level;
//   the pipe of an outer boiler runs into the valve chest of the next one inboard,
//   and that chest is bolted to the tee of the main: one pipe, not one from each;
//   beside every tee the main has a sleeve with a gland; it is flanged at both faces
//   of each bunker; before K stands the emergency stop valve, its wheel outboard.
// The other four rooms follow the same pattern: inferred.
import {place, mix, sub, mul, add, unit, len} from '../core.mjs';
import {plan} from '../plan.mjs';
import {lineOf, named} from '../networks.mjs';
import {laid} from './machinery-laid.mjs';
import {FIG, PLATE, drum, pipe, studs, strongs, top, wells, wheel} from './machinery-kit.mjs';
import {blank, emergencyValve, expansion, gland, hanger, joint, note, tee} from './machinery-joints.mjs';

const M = plan.machinery, P = M.plant, CROWN = 4.798 + 2.40;
// The two ranges as fresh/crew/runs/machinery.json has them, port side:
// [points, diameter over the lagging].
export const MAINS = [
  [[[190.299, 4.51, 7.84], [173.751, 4.51, 7.84]], .33], [[[173.751, 4.51, 7.84], [156.349, 4.51, 7.84]], .45], [[[156.349, 4.51, 7.84], [139.225, 4.51, 7.84]], .54],
  [[[139.225, 4.51, 7.84], [120.521, 4.51, 7.84]], .61], [[[120.521, 4.51, 7.84], [118.18, 4.29, 7.77], [113.386, 3.71, 7.91], [105.3, 2.826, 9.283], [103.14, 2.59, 9.62]] /* .1 under the reading of the plate: clear of the strong beams 11A and 14A (runs-links.mjs) */, .66], [[[103.14, 2.59, 9.62], [101.5, 2.55, 9.62]], .66]];
// Height of the pipes that run across from valve to valve: Fig. 44, .37 over the crown,
// a quarter of a metre lower than the main.
export const ACROSS = 7.57, BRANCH = .13, MOUTH = .37;
export const valveX = b => b.x - (b.short ? .87 : 1.45);
const EMERGENCY = 103.14;

// The main at x: its middle on the side q, the way it runs aft, and its radius there.
export function mainAt(x, q = 1) {
  for (const [pts, size] of MAINS) for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; if (x <= a[0] + 1e-6 && x >= b[0] - 1e-6) { const t = (a[0] - x) / (a[0] - b[0]), s = p => [p[0], q * p[1], p[2]]; return {p: s(a.map((v, k) => mix(v, b[k], t))), d: unit(sub(s(a), s(b))), r: size / 2}; } }
  return null;
}
// Every casting on one range: tees, sleeves, joints. Each [x, what, half length].
export function stations(q) {
  const out = [], rows = P.banks.map(b => { const mine = P.shells.filter(s => s.room === b.room); return {room: b.room, short: mine[0].short, x: valveX(mine[0]), mine}; });
  for (const r of rows) {
    // The pipe grows at each tee: the casting has the size of the length abaft it.
    const {r: R} = mainAt(r.x - .01), L = Math.max(.34, R * 1.2); out.push({x: r.x, what: 'tee', half: L, row: r});
    if (r.room < 6) out.push({x: r.x + L + R * 1.7 + (r.room === 1 ? .1 : .02), what: 'expansion', half: R * 1.7 + .05});
  }
  // Where it goes through the plating of the bunkers and through the bulkheads.
  for (const t of M.throats) for (const [x, k] of [[t.a, -1], [t.b, 1], [t.x, 0]]) out.push({x, what: 'gland', half: .26, face: k});
  // And through the after wall of the casing over room 1, which it meets as it rises.
  out.push({x: wells('G', 103, 109)[0][0] + .06, what: 'gland', half: .26, face: 1});
  out.push({x: EMERGENCY, what: 'emergency', half: .66});
  return out.sort((a, b) => b.x - a.x);
}

// Stop valve on the crown of a boiler, its mouths `ways` (1 and -1) along y.
function stopValve(g, x, y, ways) {
  g.mat('machBed');
  g.at(place(x, y, CROWN), () => {
    g.turn([[.26, -.03], [.26, .035], [.165, .05], [.15, .12], [.185, .22], [.225, MOUTH - .06], [.225, MOUTH + .06], [.185, .52], [.17, .56], [.215, .57], [.215, .61], [.10, .63], [.085, .70], [.05, .71], [0, .71]], 18);
    studs(g, .225, 10, .014, .022, .035); studs(g, .19, 8, .012, .020, .61);
    for (const k of [-1, 1]) g.tube([[k * .11, 0, .62], [k * .11, 0, .90]], .013, 6); g.box([-.135, -.03, .89], [.135, .03, .925], {bevel: .006});
    g.mat('machSteel'); drum(g, .018, .66, 1.00, 8); g.mat('machRed'); g.at(place(0, 0, .975), () => wheel(g, .19, .013));
  });
  g.mat('machBed'); for (const k of ways) g.tube([[x, y, ACROSS], [x, y + k * .345, ACROSS]], .15, 14);
  note(g, 'valve', [[x, y, ACROSS], ...ways.map(k => [x, y + k * .36, ACROSS])], {r: .15, L: .36});
}

// Steam for the windlass, from the fore end of the port main through the firemen's passage.
export function windlassPipe(s) {
  s.part({id: 'machinery-steam-pipe-windlass', name: 'Steam pipe to the windlass', parent: 'machinery', material: 'machLagSooty', net: ['steam/windlass'], evidence: `${PLATE('V')}: the firemen’s passage is a pipe tunnel too; the windlass on the forecastle was driven by steam`, status: 'inferred', note: 'Course, size and joints inferred'}, g => {
    const id = 'steam/windlass', w = lineOf(id), r = w.sec.d / 2, main = mainAt(190.29).r, up = w.path.find((p, i, A) => i && p[0] > 225 && A[i + 1][2] > p[2] + 5) /* where it leaves the passage */, from = Math.max(.34, main * 1.2) + .02; /* From the joint at the end of the last tee a casting narrows to this pipe. */ const cast = [[190.299 + from - .01, 4.51, 7.84], [190.299 + from + .24, 4.51, 7.84]], had = g.idx.length; g.mat('machBed'); g.tube(cast, t => mix(main, r, t), 16); note(g, 'pipe', cast, {r, ends: [main, r], from: had, run: id}); joint(g, [190.299 + from + .24, 4.51, 7.84], [1, 0, 0], r);
    laid(g, id, {a: from + .24,b: [up[0], up[1], 7.40], mat: 'machLagSooty', ends: [0, 0]});
    g.mat('machBed'); gland(g, [up[0], up[1], 7.40], [0, 0, -1], r); // up through the orlop
    // Its flanges at bulkhead D and at the roof of the passage: machinery-passage.mjs, with those of every other pipe there.
    g.mat('machPlate'); hanger(g, [193.5, 4.51, 7.84], r, top('G', 193.5) - .381);
  });
}

export function mains(s) {
  windlassPipe(s);
  const G = P.banks.map(b => ({b, up: top('G', b.space.x)})); // the deckhead as machinery-stokehold.mjs lays it
  for (const q of [1, -1]) s.part({id: `machinery-steam-pipe-${q > 0 ? 'port' : 'starboard'}`, name: `Main steam pipe, ${q > 0 ? 'port' : 'starboard'}`, parent: 'machinery', material: 'machLagSooty', net: named('machinery', new RegExp(`^steam/(main|header|riser)-${q > 0 ? 'port-|^steam/header-[13-6]-centre' : 'stbd-|^steam/header-2-centre'}`)), evidence: `${PLATE('VI')}: bare pipe .56, flanges .78, y 4.51 to 4.55, z 7.84, rising aft of room 2, tees, sleeves with glands, flanges at the bunkers, emergency stop valve; ${FIG(44)}: pipes across from valve to valve`, status: 'sister', ship: 'Olympic', note: 'Measured in rooms 1 and 2 and carried forward straight. Diameters forward of room 3 inferred from the boilers served; lagging, bolts and hangers inferred'}, g => {
    const list = stations(q), at = x => mainAt(x, q);
    g.mat('machLagSooty'); for (const [pts, size] of MAINS) pipe(g, pts.map(([x, y, z]) => x < 102 ? at(102.395).p /* in K; abaft it machinery-laid.mjs draws the same pipe */ : [x, q * y, z]), size / 2, {seg: size > .5 ? 16 : 14, bend: 1.2, step: 1.3});
    g.mat('machBed');
    // Plain joints between the castings, never more than 5 m apart, clear of a strong beam.
    const beams = P.banks.flatMap(b => strongs(...[P.shells.filter(v => v.room === b.room)[0].x].flatMap(x => [x - 6.2, x + 6.2]))), free = x => { for (const d of [0, .3, -.3, .5, -.5]) if (beams.every(v => Math.abs(x + d - v - .05) > .2)) return x + d; return x; };
    for (let i = 1; i < list.length; i++) { const a = list[i - 1].x - list[i - 1].half, b = list[i].x + list[i].half, n = Math.floor((a - b) / 4.6); for (let k = 1; k <= n; k++) { const x = free(mix(a, b, k / (n + 1))), {p, d, r} = at(x); joint(g, p, d, r); } }
    for (const c of list) {
      const {p, d, r} = at(c.what === 'tee' ? c.x - .001 : c.x);
      if (c.what === 'expansion') { g.mat('machBed'); expansion(g, p, d, r); }
      // On a bunker the ring lies on the face that is seen; a bulkhead has one on either
      // face. Beside it the joint by which this length is taken out.
      if (c.what === 'gland') { g.mat('machBed'); const w = r / Math.abs(d[0]); if (c.face) { gland(g, add(p, [c.face * .037, 0, 0]), [c.face, 0, 0], w, {R: w * 1.45 + .05}); joint(g, at(c.x + c.face * .22).p, d, r); } else for (const k of [-1, 1]) gland(g, add(p, [k * .031, 0, 0]), [k, 0, 0], w, {R: w * 1.45 + .05}); }
      if (c.what === 'emergency') emergencyValve(g, p, [1, 0, 0], r * .86, q);
      if (c.what !== 'tee') continue;
      // Who feeds in here: the boilers of this side by their distance from the main. The
      // middle one of five goes to starboard in room 2 (Plate VI), elsewhere to port: there it is not drawn.
      const {row} = c, x = c.x, ym = p[1], ours = row.mine.filter(b => b.y === 0 ? q === Math.sign(lineOf(`steam/header-${row.room}-centre`).path.at(-1)[1]) : Math.sign(b.y) === q).map(b => b.y), low = row.short, sides = [q, -q].map(k => ({k, ys: ours.filter(y => (y - ym) * k > 0).sort((a, b) => Math.abs(a - ym) - Math.abs(b - ym))})).filter(v => v.ys.length), near = k => Math.abs(sides.find(v => v.k === k).ys[0] - ym), reach = k => near(k) < 1.1 ? near(k) - .36 : .62, R = BRANCH;
      // In room 1 the main has risen far over the boilers: there a pipe comes up under it
      // from a tee of its own, on the line of the valves.
      const hub = low ? [x, ym, ACROSS] : p, mouths = sides.map(({k}) => ({k, to: [x, ym + k * reach(k), ACROSS]}));
      g.mat('machBed');
      if (low) {
        // The riser steps forward of the strong beam 28A, as crew/runs/machinery.json has it.
        const X = lineOf(`steam/riser-${q > 0 ? 'port' : 'stbd'}-1`).path.at(-1)[0], P1 = at(X).p, under = [X, P1[1], P1[2] - r - .16]; tee(g, P1, d, r, [{to: under, r: R, way: [0, 0, -1]}], {L: c.half});
        tee(g, hub, [0, 1, 0], R, [{to: [x, ym, ACROSS + .34], r: R, way: [0, 0, 1]}], {L: .30, ends: [-1, 1].map(k => mouths.some(m => m.k === k) ? 1 : 0)}); for (const k of [-1, 1]) if (!mouths.some(m => m.k === k)) blank(g, [x, ym + k * .30, ACROSS], [0, k, 0], R);
        g.mat('machLagSooty'); pipe(g, [[x, ym, ACROSS + .34], [X, ym, ACROSS + .51], under], R, {seg: 12}); for (const m of mouths) m.to = [x, ym + m.k * .30, ACROSS];
      } else tee(g, p, d, r, mouths.map(m => ({to: m.to, r: R, way: [0, m.k, 0]})), {L: c.half});
      // To port the pipe of the windlass goes on from here; to starboard it ends.
      if (row.room === 6) { g.mat('machBed'); if (q > 0) joint(g, add(p, mul(d, c.half + .02)), d, r); else blank(g, add(p, mul(d, c.half + .02)), d, r); }
      for (const {k, ys} of sides) {
        let from = mouths.find(m => m.k === k).to;
        ys.forEach((y, i) => {
          stopValve(g, x, y, i < ys.length - 1 ? [-k, k] : [-k]);
          const to = [x, y - k * .36, ACROSS]; if (Math.abs(to[1] - from[1]) > .03) {
            g.mat('machLagSooty'); pipe(g, [from, to], R, {seg: 12, step: 1.6}); g.mat('machBed'); joint(g, to, [0, 1, 0], R); if (i) joint(g, from, [0, 1, 0], R);
            const l = Math.abs(to[1] - from[1]); if (l > 3) joint(g, [x, (to[1] + from[1]) / 2, ACROSS], [0, 1, 0], R);
          }
          from = [x, y + k * .36, ACROSS];
        });
      }
    }
    // It hangs from the strong beams of each room, or stands on them where it has
    // risen over the deck.
    g.mat('machPlate'); for (const {b, up} of G) for (const x of strongs(b.a - 3, b.b + 3)) {
      const m = at(x + .05); if (!m) continue; const c = list.find(v => Math.abs(v.x - x - .05) < v.half + .04), r = m.r * (c ? c.what === 'tee' ? 1.13 : 1.24 : 1) + (c ? .008 : 0); if (c?.what === 'emergency') continue;
      hanger(g, [x + .053 /* its feet not in one plane with the web */, m.p[1], m.p[2]], r, m.p[2] - r > up ? up : up - .381);
    }
    void len;
  });
}
