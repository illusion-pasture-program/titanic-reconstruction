// How the hatches are closed: coaming, boards, tarpaulin, battens, cleats and wedges. One maker for all of them,
// in the weather (upper.mjs) and below (here). Owner's note 166: orange boards on D, and nothing on the others.
//
// Which decks have a cover, and the heights of the coamings: NARA 5722336, profile, read at 38.4 pixels to the
// metre. Under every hatch it draws a low box with a closed top line where there is a cover, and leaves the trunk
// open where there is none. No. 4, in the wings, is not on it: taken like Nos. 5 and 6, inferred.
// How: Symons q11359 to 11415 (No. 1 on C had its boards and tarpaulin off and one looked down through gratings;
// the next cover was on G, boards and tarpaulin, battened down, with about a foot of room round the coaming for the
// battens); Lee q2735 to 2747; Boxhall, US q13787 to 13790 (wooden hatches laid across beams, coamings, covers
// spread over); Buley (tarpaulin with an iron batten). Practice of the time: Holms, Practical Shipbuilding, 1917,
// articles 453 and 454: battens of flat bar, wooden wedges in cleats riveted to the coaming at most 2 ft apart.
// The only cover of steel is that of No. 1 on the forecastle (ground-tackle/hatch.mjs).
// Width of the boards, sizes of bar and wedge, and the form of the grating are inferred.
import {clamp, mix} from './core.mjs';
import {deckZ, plan} from './plan.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));

export const EVIDENCE = 'NARA 5722336, profile, for place and height; Symons, British inquiry q11359 to 11415; Holms, Practical Shipbuilding, 1917, art. 453 and 454';
// Clear of the walls of its trunk by this much: "about a foot" (Symons q11395).
export const ROUND_IT = .30, EVERY = .60, BOARD = .29;
// Height of the coaming by deck; `open`: the boards are off and a grating lies in it; `trunk`: walls stand round it.
export const COVERS = {
  'No. 1 hatch': {C: {head: .90, open: true}, G: {head: .33, trunk: true}, orlop: {head: .33, trunk: true}, lowerOrlop: {head: .28}},
  'No. 2 hatch': {D: {head: .43}, E: {head: .35, trunk: true}, F: {head: .44, trunk: true}, G: {head: .39, trunk: true}},
  'No. 3 hatch': {D: {head: .63}, E: {head: .48, trunk: true}, F: {head: .30, trunk: true}, G: {head: .30, trunk: true}},
  'No. 4 port': {G: {head: .35, trunk: true, status: 'inferred'}}, 'No. 4 starboard': {G: {head: .35, trunk: true, status: 'inferred'}},
  'No. 5 hatch': {G: {head: .35, trunk: true}}, 'No. 6 hatch': {G: {head: .35, trunk: true}},
};
// Covered by its own maker, or open all the way: hatch 3 on the orlop is level with the deck (trades/ways.mjs).
export const below = () => plan.cargo.hatches.filter(h => !h.upper && COVERS[h.name]?.[h.d]).map(h => { const c = COVERS[h.name][h.d], o = c.trunk ? ROUND_IT : 0; return {...h, ...c, hole: h, a: h.a + o, b: h.b - o, lo: h.lo + o, hi: h.hi - o}; });

const PLATE = .012, SKIRT = -.188, BATTEN = {in: .018, out: .031, lo: -.175, hi: -.110}, JAW = .076;
export function kinds(s) {
  const how = {evidence: 'Holms, Practical Shipbuilding, 1917, art. 454', status: 'inferred'};
  // Frame: x out from the coaming, y along it, z from its top.
  s.kind('hatches/cleat', {label: 'Cleat of a hatch', material: 'iron', ...how}, g => {
    g.mat('iron'); g.box([0, -.035, -.285], [.010, .035, -.193], {bevel: .002}); g.box([0, -.035, -.205], [JAW + .012, .035, -.193], {bevel: .002}); g.box([JAW, -.035, -.193], [JAW + .012, .035, -.105], {bevel: .003});
    for (const y of [-.017, .017]) g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [.010, y, -.245], flip: false}, () => g.turn([[.010, 0], [.008, .005], [0, .007]], 8));
  });
  s.kind('hatches/wedge', {label: 'Wedge of a hatch', material: 'store/deal-weathered', ...how}, g => {
    g.mat('store/deal-weathered'); const thick = y => (JAW - BATTEN.out) * (1 + (y - .02) * 3), at = y => [[BATTEN.out, y, -.178], [BATTEN.out + thick(y), y, -.178], [BATTEN.out + thick(y), y, -.118], [BATTEN.out, y, -.118]], [p, q] = [at(-.085), at(.115)];
    g.loft([p, q], {closeU: true, creaseCol: [0, 1, 2, 3], flip: true}); for (const [r, n] of [[p, true], [q, false]]) g.fill(r.map(v => [v[0], v[2]]), ([x, z]) => [x, r[0][1], z], {step: 1, flip: !n});
  });
}

const corners = ({a, b, lo, hi}) => [[a, lo], [b, lo], [b, hi], [a, hi]];
const out = (h, o) => corners({a: h.a - o, b: h.b + o, lo: h.lo - o, hi: h.hi + o});
// The sides of a hatch, each from corner to corner with its bearing outwards; `short`: a house stands against it.
const sides = h => [['lo', h.a, h.lo, h.b, h.lo, -90], ['b', h.b, h.lo, h.b, h.hi, 0], ['hi', h.b, h.hi, h.a, h.hi, 90], ['a', h.a, h.hi, h.a, h.lo, 180]].filter(([k]) => !(h.short ?? []).includes(k));

export function coaming(g, h, z, zz, mat, {stays = false} = {}) {
  const R = corners(h), I = out(h, -PLATE); g.mat(mat);
  R.forEach((p, i) => { const q = R[(i + 1) % 4]; g.panel(p, q, Math.min(z(p[0]), z(q[0])) - .1, zz, {step: .6}); g.panel(I[(i + 1) % 4], I[i], Math.min(z(p[0]), z(q[0])) - .12, zz, {step: .8}); });
  g.loft([R, I].map(r => r.map(p => [...p, zz])), {closeU: true}); // the edge of the plate
  g.mould([[0, -.31], [.030, -.31], [.030, -.298], [0, -.298]].map(([x, y]) => [x, Math.max(y, z(h.b) - zz + .02)]), R.map(p => [...p, zz]), {closed: true}); // half way up, a flat bar: the stiffener
  if (stays) for (const [k, x0, y0, x1, y1, turn] of sides(h)) { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / .9)), [cx, cy] = [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180)]; void k;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = mix(x0, x1, t), y = mix(y0, y1, t), e = [Math.abs(cy) * .006, Math.abs(cx) * .006], lo = z(x) - .01, top = zz - .315; if (top - lo < .12) continue; g.box([Math.min(x, x + cx * .13) - e[0], Math.min(y, y + cy * .13) - e[1], lo], [Math.max(x, x + cx * .13) + e[0], Math.max(y, y + cy * .13) + e[1], top], {step: 1}); }
  }
}
// The boards, on a fore-and-after that lies on the coaming at both ends.
export function boards(g, h, zz) {
  const o = PLATE + .004, m = (h.lo + h.hi) / 2, n = Math.round((h.b - h.a - 2 * o) / BOARD), w = (h.b - h.a - 2 * o) / n;
  g.mat('steelWhite'); g.box([h.a + PLATE, m - .055, zz - .27], [h.b - PLATE, m + .055, zz - .066], {step: 1});
  for (let i = 0; i < n; i++) for (const [k, [p, q]] of [[h.lo + o, m], [m, h.hi - o]].entries()) { g.mat('store/deal-weathered~' + (1 + (i * 7 + k * 3) % 5)); g.box([h.a + o + i * w, p, zz - .065], [h.a + o + (i + 1) * w - .002, q, zz - .002], {skip: '+z', step: 1}); }
  return n;
}
export function cleats(h) {
  return sides(h).flatMap(([, x0, y0, x1, y1, turn]) => { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil((l - .3) / EVERY); return Array.from({length: n + 1}, (_, i) => { const t = (.15 + (l - .3) * i / n) / l; return {x: mix(x0, x1, t), y: mix(y0, y1, t), turn: turn * Math.PI / 180}; }); });
}
// Boards, tarpaulin over them, its edge tucked behind an iron batten, and wedges driven between that and the cleats.
// `under: false`: upper.mjs draws the boards of those in the weather in a part of their own, seen from below.
export function cover(g, h, zz, {canvas = 'canvas', under = true} = {}) {
  if (under) boards(g, h, zz); const n = Math.round((h.b - h.a - 2 * PLATE - .008) / BOARD), L = h.b - h.a, nx = n * 2, ny = Math.max(6, Math.round((h.hi - h.lo) / .45)), hash = i => { const v = Math.sin(i * 91.7) * 4375.5; return v - Math.floor(v); };
  g.mat(canvas); g.loft([[.013, SKIRT], [.013, -.030], [.010, -.004], [.002, .010]].map(([o, z]) => out(h, o).map(p => [...p, zz + z])), {closeU: true, creaseCol: [0, 1, 2, 3]});
  // One feels the boards through it: each lies a little higher or lower than the next, and the cloth sinks at the joints.
  const lie = (u, v) => { const edge = clamp(12 * Math.min(u * L, L - u * L, v * (h.hi - h.lo), (1 - v) * (h.hi - h.lo)) / 2, 0, 1), i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, half = v < .5 ? 0 : 1; return .010 + edge * (.004 + .008 * hash(i * 2 + half) + .005 * Math.sin(Math.PI * f) + .003 * Math.sin(v * 11 + u * 7)); };
  g.loft(range(0, 1, ny).map(v => range(0, 1, nx).map(u => [mix(h.a - .002, h.b + .002, u), mix(h.lo - .002, h.hi + .002, v), zz + lie(u, v)])));
  g.mat('iron'); for (const [k, x0, y0, x1, y1] of sides(h)) { const x = [Math.min(x0, x1), Math.max(x0, x1)], y = [Math.min(y0, y1), Math.max(y0, y1)], B = BATTEN, E = .01; const [X, Y] = k === 'lo' ? [[x[0] - E, x[1] + E], [h.lo - B.out, h.lo - B.in]] : k === 'hi' ? [[x[0] - E, x[1] + E], [h.hi + B.in, h.hi + B.out]] : k === 'a' ? [[h.a - B.out, h.a - B.in], [y[0] - E, y[1] + E]] : [[h.b + B.in, h.b + B.out], [y[0] - E, y[1] + E]]; g.box([X[0], Y[0], zz + B.lo], [X[1], Y[1], zz + B.hi], {bevel: .002, step: 1}); }
  for (const c of cleats(h)) { g.put('hatches/cleat', c.x, c.y, zz, c.turn); g.put('hatches/wedge', c.x, c.y, zz, c.turn); }
}
// Laid in the coaming while the boards are off, so that nobody falls in: Symons looked down through it.
export const GRID = {bar: .045, hole: .075, deep: .05};
function grating(g, h, zz) {
  const {bar, hole, deep} = GRID, o = PLATE + .006, z1 = zz - .012, z0 = z1 - deep, parts = 3, W = (h.b - h.a - 2 * o) / parts; g.mat('steelWhite'); g.box([h.a + PLATE, h.lo + PLATE, z0 - .03], [h.b - PLATE, h.lo + PLATE + .05, z0], {step: 1}); g.box([h.a + PLATE, h.hi - PLATE - .05, z0 - .03], [h.b - PLATE, h.hi - PLATE, z0], {step: 1});
  for (let i = 0; i < parts; i++) {
    const x0 = h.a + o + i * W + .004, x1 = x0 + W - .008, y0 = h.lo + o, y1 = h.hi - o, nx = Math.round((x1 - x0 - bar) / (bar + hole)), ny = Math.round((y1 - y0 - bar) / (bar + hole)); g.mat('store/deal-weathered~' + (i + 2));
    for (let k = 0; k <= nx; k++) { const x = x0 + (x1 - x0 - bar) * k / nx; g.box([x, y0, z0], [x + bar, y1, z1], {step: 2}); }
    for (let k = 0; k <= ny; k++) { const y = y0 + (y1 - y0 - bar) * k / ny; g.box([x0, y, z0 + .002], [x1, y + bar, z1 - .002], {step: 2, skip: '-x+x'}); }
  }
}

export default function hatches(s) {
  s.part({id: 'hatches', name: 'Hatches below the open decks', parent: 'ship', region: 'inner-ways-hatch', material: 'steelWhite', evidence: EVIDENCE, status: 'measured'});
  for (const h of below()) s.part({id: `hatches/${h.d}-${h.name.replace(/\W+/g, '-')}`, name: `${h.name} on ${h.d === 'lowerOrlop' ? 'the lower orlop' : h.d === 'orlop' ? 'the orlop' : h.d}`, parent: 'hatches', region: 'inner-ways-hatch', material: 'steelWhite', evidence: EVIDENCE, status: h.status ?? 'measured', note: h.open ? 'Height read on the profile. Boards and tarpaulin were off that night and a grating lay in it (Symons q11363 to 11366, 11387). Its form is inferred.' : 'Height read on the profile. Boards, tarpaulin, battens and wedges after testimony and the practice of the time; their sizes are inferred.'}, g => {
    const z = x => deckZ(h.d, x), zz = Math.max(z(h.a), z(h.b)) + h.head; coaming(g, h, z, zz, 'steelWhite', {stays: h.head > .55});
    if (h.trunk) { // the deck goes on from the walls of the trunk to the coaming
      const {a, b, lo, hi} = h.hole; g.mat('steelWhite'); for (const [x0, y0, x1, y1] of [[a, lo, h.a, hi], [h.b, lo, b, hi], [h.a, lo, h.b, h.lo], [h.a, h.hi, h.b, hi]]) for (const flip of [false, true]) g.fill([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ([x, y]) => [x, y, z(x)], {step: .8, flip});
    }
    if (h.open) { grating(g, h, zz); for (const c of cleats(h)) g.put('hatches/cleat', c.x, c.y, zz, c.turn); } else cover(g, h, zz);
  });
}
