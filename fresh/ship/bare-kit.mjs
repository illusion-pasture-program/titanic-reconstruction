// Parts of bare steel and of what hangs on it, for any room, each driven by sizes: a room
// says where, never how. Where runs lie is ship/lay.mjs; the pictures behind each form are
// in crew/briefs/how-she-was-routed.md. All in the ship's metres; `g.mat` is the caller's.
//
//   rivet(g, at, out, r)              a head on a face that looks to `out`
//   tee(g, {y, line, half, deep})     the girder: table up, web down; line: [[x, top], ...]
//   lug(g, {x, y, foot, look, half})  holds a beam to the table; on the face that looks to `look`
//   standing(g, {y, a, b, z0, z1})    plate over the girder between two beams, with its holes
//   strap(g, {at, r, up, w})          flat bar round a pipe that lies athwart, up to the deck
//   clip(g, {at, r, along, out})      collar with an ear on each side: riser, or pipe under a beam
//   wallFlange(g, {at, d, out})       round bolted plate where a pipe goes through a wall
//   passing(g, [[at, r], ...], out)   the same for pipes of the lists, sized by one rule
//   coupling(g, {at, r, along})       collar over the joint of two lengths
import {unit, cross} from './core.mjs';
import {sheet} from './sheets.mjs';
import {collar} from './systems.mjs';
import {note} from './rooms/machinery-joints.mjs';

// Read on H1550 (bath) and RMG 20506 (third-class saloon), Olympic, both F deck.
export const SIZE = {web: .0127, lug: {high: .080, thick: .011}, plate: .010, hole: .055, strap: {w: .04, t: .004}, clip: {w: .035, t: .005, ear: .035}, flange: {over: 1.7, thick: .016, bolts: 6}};
const TAU = Math.PI * 2, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
// A frame at o whose third axis is n.
export const facingTo = (o, n) => { const Z = unit(n), X = unit(cross(Math.abs(Z[2]) > .9 ? [1, 0, 0] : [0, 0, 1], Z)); return {X, Y: cross(Z, X), Z, o, flip: false}; };
export const rivet = (g, at, out, r = .014, n = 7) => g.at(facingTo(at, out), () => g.turn([[r, 0], [r * .82, r * .55], [r * .4, r * .82], [0, r * .88]], n));
const bolt = (g, at, out, r = .013) => g.at(facingTo(at, out), () => g.turn([[r, 0], [r, r * .8], [r * .6, r * 1.1], [0, r * 1.1]], 6));
// A flat bar along points, `n` its face at each, `side` its breadth.
function bar(g, P, N, side, w, t) {
  const ring = P.map((p, i) => [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]].map(([s, o]) => add(add(p, side, s * w), N[i], o * t)));
  g.loft(ring, {closeU: true, creaseCol: [0, 1, 2, 3, 4], both: true});
}

export function tee(g, {y, line, half, deep}) {
  const w = SIZE.web, S = [[-half, 0], [half, 0], [half, -w], [w / 2, -w], [w / 2, -deep], [-w / 2, -deep], [-w / 2, -w], [-half, -w]];
  g.loft(line.map(([x, z]) => S.map(([v, u]) => [x, y + v, z + u])), {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5, 6, 7, 8], both: true});
  for (const [x, z] of [line[0], line.at(-1)]) for (const [y0, y1, z0, z1] of [[-half, half, -w, 0], [-w / 2, w / 2, -deep, -w]]) g.loft([[[x, y + y0, z + z0], [x, y + y1, z + z0]], [[x, y + y0, z + z1], [x, y + y1, z + z1]]], {both: true});
}
export function lug(g, {x, y, foot, look, half}) {
  const {high, thick: t} = SIZE.lug, f = x + look * t; g.box([Math.min(x, f), y - half, foot], [Math.max(x, f), y + half, foot + high], {bevel: .002, step: 1});
  // At .085 and -.015 inboard of the girder's web: y -9.015 and -9.115 in RMG 20506.
  for (const v of [.085, -.015]) rivet(g, [f, y - Math.sign(y) * v, foot + .045], [look, 0, 0], .019);
}
// Two round holes in the upper half, as RMG 20508 and H1550 have them. Their edges are thin.
export function standing(g, {y, a, b, z0, z1}) {
  const t = SIZE.plate / 2, r = SIZE.hole / 2, h = z1 - z0, C = b - a > .3 ? [.28, .72].map(k => [a + (b - a) * k, z0 + h * .62]) : [], ring = [[a, z0], [b, z0], [b, z1], [a, z1]];
  const holes = C.map(([x, z]) => Array.from({length: 14}, (_, i) => [x + r * Math.cos(i / 14 * TAU), z + r * Math.sin(i / 14 * TAU)]));
  for (const e of [-1, 1]) sheet(g, ring, {holes, lift: ([x, z]) => [x, y + e * t, z], normal: () => [0, e, 0], uv: q => q, flip: e > 0});
  g.box([b - .001, y - t, z0], [b, y + t, z1], {step: 1});
  for (const H of holes) g.loft([-1, 1].map(e => H.map(([x, z]) => [x, y + e * t, z])), {closeU: true, both: true});
}
// Up both sides of the pipe; its ends turned over on the deck.
export function strap(g, {at: [x, y, z], r, up, w = SIZE.strap.w}) {
  const {t} = SIZE.strap, n = 10, A = Array.from({length: n + 1}, (_, i) => Math.PI * i / n), P = [[x + r, y, up], ...A.map(a => [x + r * Math.cos(a), y, z - r * Math.sin(a)]), [x - r, y, up]], N = [[1, 0, 0], ...A.map(a => [Math.cos(a), 0, -Math.sin(a)]), [-1, 0, 0]];
  bar(g, P, N, [0, 1, 0], w, t);
  for (const e of [-1, 1]) { const u = x + e * (r + t); g.box([Math.min(u, u + e * .05), y - w / 2, up - t], [Math.max(u, u + e * .05), y + w / 2, up], {step: 1}); rivet(g, [u + e * .028, y, up - t], [0, 0, -1], .010, 6); }
}
// Half round the pipe on the side away from what it is fast to, which lies `out` of it.
export function clip(g, {at, r, along, out, reach = r}) {
  const {w, t, ear} = SIZE.clip, T = unit(along), O = unit(out), S = unit(cross(T, O)), n = 8, on = (s, o) => add(add(at, S, s), O, o), A = Array.from({length: n + 1}, (_, i) => Math.PI * i / n);
  bar(g, [on(r, reach - t), ...A.map(a => on(r * Math.cos(a), -r * Math.sin(a))), on(-r, reach - t)], [S, ...A.map(a => add(S.map(v => v * Math.cos(a)), O, -Math.sin(a))), S.map(v => -v)], T, w, t);
  for (const e of [-1, 1]) { bar(g, [on(e * r, reach), on(e * (r + t + ear), reach)], [O, O].map(v => v.map(q => -q)), T, w, t); rivet(g, on(e * (r + t + ear * .55), reach - t), O.map(v => -v), .009, 6); }
}
export function wallFlange(g, {at, d, out, R = d * SIZE.flange.over / 2, bolts = SIZE.flange.bolts}) {
  const {thick: t} = SIZE.flange; g.at(facingTo(at, out), () => g.turn([[R, 0], [R, t], [d / 2 + .012, t], [d / 2 + .006, t + .012], [d / 2, t + .014]], d < .04 ? 10 : d < .08 ? 14 : 24));
  const F = facingTo(at, out); for (let i = 0; i < bolts; i++) { const a = (i + .5) / bolts * TAU, k = (R + d / 2 + .010) / 2; bolt(g, add(add(add(at, F.X, k * Math.cos(a)), F.Y, k * Math.sin(a)), F.Z, t), out, Math.min(.013, (R - d / 2) * .32)); }
}
// The same fitting for a pipe of the lists, by the one rule for its size (systems.mjs, collar).
// `pipes`: [[place, radius], ...]. Two that stand closer than their flanges are broad share an
// oblong plate, as a fitter would cut it (inferred). `out` is up or down for a deck.
export function passing(g, pipes, out) {
  const left = pipes.map(([at, r]) => ({at, r, ...collar(r)})), from = g.idx.length;
  while (left.length) {
    const a = left.shift(), k = left.findIndex(b => Math.hypot(...a.at.map((v, q) => v - b.at[q])) < a.R + b.R + .004);
    if (k < 0) { wallFlange(g, {at: a.at, d: 2 * a.r, out, R: a.R, bolts: a.bolts}); note(g, 'gland', [a.at], {r: a.r, from}); continue; }
    const [b] = left.splice(k, 1), S = unit(b.at.map((v, q) => v - a.at[q])), O = unit(out), T = cross(O, S), W = Math.max(a.R, b.R), t = .012, L = Math.hypot(...a.at.map((v, q) => v - b.at[q]));
    // The plate: a half circle round each pipe.
    const half = (c, s) => Array.from({length: 7}, (_, i) => { const q = -Math.PI / 2 + Math.PI * i / 6; return add(add(c, S, s * W * Math.cos(q)), T, s * W * Math.sin(q)); }), rim = [...half(b.at, 1), ...half(a.at, -1)], up = rim.map(p => add(p, O, t));
    g.loft([rim, up], {closeU: true, both: true}); g.loft([up, up.map(() => add(add(a.at, S, L / 2), O, t))], {closeU: true, both: true});
    for (const c of [a, b]) { g.at(facingTo(add(c.at, O, t), O), () => g.turn([[c.r + .012, 0], [c.r + .006, .010], [c.r, .012]], 8)); note(g, 'gland', [c.at], {r: c.r, from}); }
    for (const [c, s] of [[a, -1], [b, 1]]) for (const q of [-1, 0, 1]) { const w = q * .9, k = (W + c.r + .010) / 2; bolt(g, add(add(add(c.at, S, s * k * Math.cos(w)), T, k * Math.sin(w)), O, t), O, Math.min(.010, (W - c.r) * .3)); }
  }
}
export const coupling = (g, {at, r, along, long = .08}) => g.tube([add(at, unit(along), -long / 2), add(at, unit(along), long / 2)], r + .003, 16, {caps: true});
