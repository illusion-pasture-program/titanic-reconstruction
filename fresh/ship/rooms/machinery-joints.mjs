// How one pipe is joined to another, and to what it passes through.
//
// The owner's notes 39, 41 to 43 and 54: pipes stopped in the air, branches ran
// into a main without a fitting, flanges had no partner. So nothing here is a
// flange by itself. Plate VI of The Shipbuilder 1911 (elevation and plan of boiler
// rooms 1 and 2) draws every joint of the steam pipes as two flanges face to
// face, a short casting with a flange at each of its mouths where a branch comes
// in, and a sleeve with a gland where the pipe must be free to grow. How many bolts
// a joint has is not drawn there: usual practice, inferred.
//
// Each fitting tells LOG where it is and what it closes. crew/tools/joined.mjs
// reads that, and holds it against the pipes of machinery-kit.mjs.
import {place, mix, add, sub, mul, unit, len, cross} from '../core.mjs';

const PI = Math.PI, TAU = 2 * PI;
// The record of what is drawn, in the ship's own metres. Off unless asked for.
export const LOG = {on: false, list: []};
const out = (g, p) => { for (let i = g.stack.length - 1; i >= 0; i--) { const m = g.stack[i]; p = [0, 1, 2].map(k => m.o[k] + m.X[k] * p[0] + m.Y[k] * p[1] + m.Z[k] * p[2]); } return p; };
// `from`: g.idx.length before the thing was drawn, so that its own triangles are known.
export function note(g, what, at, more = {}) {
  if (!LOG.on) return;
  LOG.list.push({what, part: g.current?.id ?? '?', at: at.map(p => out(g, p)), to: g.idx.length, ...more});
}
const aim = (o, dir) => { const Z = unit(dir), X = unit(cross(Math.abs(Z[2]) > .95 ? [0, 1, 0] : [0, 0, 1], Z)), Y = cross(Z, X); return {X, Y, Z, o, flip: false}; };
const nut = (g, r, h) => g.turn([[r, 0], [r, h], [0, h * 1.05]], 6);
// Bolts through a joint, a nut on either side. `half` is half its thickness.
function bolts(g, R, n, r, half, from = 0) {
  for (let i = 0; i < n; i++) { const t = (i + from) / n * TAU; for (const k of [0, 1]) g.at(place(R * Math.cos(t), R * Math.sin(t), k ? -half : half, t, k ? {tilt: PI} : {}), () => nut(g, r, r * 1.25)); }
}
// How many sides a round thing has, by its radius: the one rule of the machinery
// spaces. machinery.mjs gives it to the ship, which then draws no turned thing and no
// pipe there with fewer, whatever the maker of it wrote. Under .6 m across only the
// joints and pipes of this file and machinery-laid.mjs ask for it themselves.
export const sides = r => r < .06 ? 9 : r < .11 ? 12 : r < .16 ? 18 : r < .22 ? 24 : r < .3 ? 32 : Math.min(96, 48 + 4 * Math.max(0, Math.ceil((r - 1) * 8)));
export const roundBig = r => r < .3 ? 0 : sides(r);
const segs = r => sides(RIM(r));
export const RIM = r => r * 1.36 + .028;       // radius of a flange on a pipe of radius r: .39 on the main of .54, as drawn

// Two flanges bolted face to face, the joint between them seen as a groove.
export function joint(g, o, dir, r, {R = RIM(r), t = .014 + r * .11, n = null} = {}) {
  const from = g.idx.length, e = .003, c = Math.min(.006, t * .3), k = n ?? (R < .075 ? 0 : R < .13 ? 4 : R < .24 ? 8 : 12);
  g.at(aim(o, dir), () => {
    g.turn([[r * .97, -t - e], [R - c, -t - e], [R, -t - e + c], [R, -e], [R - .012, -e], [R - .012, e], [R, e], [R, t + e - c], [R - c, t + e], [r * .97, t + e]], segs(r));
    if (k) bolts(g, (R + r) / 2 + .004, k, Math.min(.020, .007 + r * .035), t + e, .5);
  });
  note(g, 'joint', [o], {r, R, from});
}
// Blank flange on the end of a line.
export function blank(g, o, dir, r, {R = RIM(r), t = .014 + r * .11} = {}) {
  joint(g, o, dir, r, {R, t}); g.at(aim(o, dir), () => g.turn([[r * 1.02, t], [r * .8, t + r * .12], [0, t + r * .16]], segs(r))); note(g, 'blank', [o], {r});
}
// Ring round a pipe where it goes through a plate that lies at o, `dir` out of the
// plate towards the eye: bolted to the plate, packed round the pipe.
export function gland(g, o, dir, r, {R = r * 1.55 + .035, both = false} = {}) {
  const from = g.idx.length;
  for (const s of both ? [1, -1] : [1]) g.at(aim(o, mul(dir, s)), () => { g.turn([[R, 0], [R, .016], [R - .006, .022], [r * 1.22 + .012, .022], [r * 1.22 + .012, .055], [r * .98, .060]], segs(r)); const n = r < .05 ? 4 : r < .2 ? 6 : 12; for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU, q = (R + r * 1.22 + .012) / 2; g.at(place(q * Math.cos(t), q * Math.sin(t), .022, t), () => nut(g, Math.min(.016, .006 + r * .03), .012)); } });
  note(g, 'gland', [o], {r, from});
}
// Collar of a pipe that goes through the floor plates at `o`: the gland on top, and the
// thimble under it that fills the hole, as far as below the plates and their angles.
export function collar(g, o, r, deep = .1) {
  gland(g, o, [0, 0, 1], r); g.at(aim(o, [0, 0, 1]), () => g.turn([[r * .98, -deep], [r * 1.08 + .006, -deep], [r * 1.08 + .006, 0]], segs(r)));
}
// Casting with a joint at each end of the main and one at each branch. A branch is
// {to, r}: the middle of its joint, where the pipe goes on straight away from `o`
// along `way`. `L` is half its length along the main.
export function tee(g, o, dir, r, branches, {L = r * 1.45, ends = [1, 1], mat = null} = {}) {
  if (mat) g.mat(mat); const d = unit(dir), q = r * 1.12 + .006;
  g.at(aim(o, dir), () => g.turn([[r * .98, -L], [q, -L + r * .16], [q, L - r * .16], [r * .98, L]], segs(r)));
  [-1, 1].forEach((k, i) => { if (ends[i]) joint(g, add(o, mul(d, k * L)), dir, r); });
  for (const b of branches) {
    // A neck that leaves the body square and comes to lie in the line of the branch.
    const way = unit(b.way), far = sub(b.to, o), along = far[0] * way[0] + far[1] * way[1] + far[2] * way[2], root = sub(b.to, mul(way, along)), bent = len(sub(root, o)) > .02;
    const knee = bent ? add(root, mul(way, Math.min(along * .5, r * .9))) : null, w = b.r * 1.16, P = knee ? Array.from({length: 7}, (_, i) => { const t = i / 6; return [0, 1, 2].map(k => (1 - t) ** 2 * o[k] + 2 * t * (1 - t) * knee[k] + t * t * mix(knee[k], b.to[k], .55)); }) : [o, add(o, mul(way, along * .5))];
    g.tube([...P, b.to], w, segs(b.r)); joint(g, b.to, way, b.r);
    note(g, 'branch', [o, b.to], {r: b.r, main: r});
  }
  note(g, 'tee', [o], {r, L});
}
// A neck that grows out of a round body with a hollow crotch, as a casting has it: from the side
// of the body, radius q round `axis` through `o`, along `way` to a mouth `far` from o. `w` is
// its own radius, `f` that of the hollow. Works for a neck that leans, too. No ring of it lies in
// the body or under the flange at its mouth: light is worked out at the rings, and there it is dark.
export function neck(g, o, axis, q, way, w, far, f = Math.min(w * .4, .05)) {
  const A = unit(axis), Z = unit(way), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], Y = unit(cross(Z, A)), X = cross(Y, Z), n = segs(w), rows = [], hold = (v, m) => Math.max(-m, Math.min(m, v));
  // How far out along the neck its line at (u, v) leaves the body.
  const skin = (u, v) => { const p = add(mul(X, u), mul(Y, v)), P = sub(p, mul(A, dot(p, A))), D = sub(Z, mul(A, dot(Z, A))), a = dot(D, D), b = dot(P, D), c = dot(P, P) - q * q; return (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a; };
  const wide = Math.max(q * .985, w), ring = (r, more) => Array.from({length: n}, (_, i) => { const t = i / n * TAU, u = r * Math.cos(t), v = hold(r * Math.sin(t), wide) /* the hollow is no broader than the body */, s = more === null ? far : Math.min(skin(u, hold(v, q * .985)) + more, far); return add(o, add(add(mul(X, u), mul(Y, v)), mul(Z, s))); });
  for (const k of [0, 1, 2, 3]) { const a = k / 3 * PI / 2; rows.push(ring(w + f * (1 - Math.sin(a)), f * (1 - Math.cos(a)) - (k ? 0 : .002))); }
  const lip = far - .012 - w * .13; if (lip > Math.max(...rows.at(-1).map(p => dot(sub(p, o), Z))) + .01) rows.push(Array.from({length: n}, (_, i) => { const t = i / n * TAU; return add(o, add(add(mul(X, w * Math.cos(t)), mul(Y, w * Math.sin(t))), mul(Z, lip))); }));
  rows.push(ring(w, null)); g.loft(rows, {closeU: true}); note(g, 'cast', [o, add(o, mul(Z, far))], {r: w}); // crew/tools/networks.mjs takes it as what closes the end of the pipe
}
// The flanges of a lagged casting: bare iron, that they can be got at.
export function bare(g, ...a) { const m = g.material; g.mat('machBed'); joint(g, ...a); g.material = m; }
// The body of a branch piece along its main: a little stouter than the pipe `R`, drawn in to it at the
// flanges. `L`: from the middle to the flange before and behind along `dir`; 0 where the body is closed.
export function barrel(g, o, dir, R, q, L, {screwed = false} = {}) {
  const d = unit(dir), [a, b] = L, h = Math.min(.03, (a + b) * .12), end = (l, s) => l ? [[R * .99, s * l], [Math.max(R * 1.02, q - h * .6), s * (l - .012 - R * .12)], [q, s * (l - .012 - R * .12 - h)]] : [[0, s * q], [q * .5, s * q * .87], [q * .87, s * q * .5]];
  g.at(aim(o, d), () => g.turn([...end(a, -1), [q, 0], ...end(b, 1).reverse()], segs(R)));
  if (screwed) for (const [l, s] of [[a, -1], [b, 1]]) { if (l) g.at(aim(add(o, mul(d, s * l)), mul(d, s)), () => g.turn([[R, -R * .7], [q * 1.12, -R * .6], [q * 1.12, 0], [R, .001]], segs(R))); }
  else { if (a) bare(g, add(o, mul(d, -a)), d, R); if (b) bare(g, add(o, mul(d, b)), d, R); }
  note(g, 'tee', [o], {r: R, L: Math.max(a, b), body: true}); note(g, 'cast', [add(o, mul(d, -a)), add(o, mul(d, b))], {r: R});
}
// A cast bend from the end of one pipe to that of another, with a flange on both. `a` and `b` look
// away from the corner `o` along the two pipes; s is how far from it their flanges stand.
// `on`: whether there is a joint to draw on either side; not where it is bolted to the flange of a tee.
export function elbow(g, o, a, b, ra, rb, [sa, sb], on = [true, true]) {
  const N = 9, A = unit(a), B = unit(b), P = [add(o, mul(A, sa)), add(o, mul(A, sa * .93)), ...Array.from({length: N}, (_, i) => { const t = (i + .5) / N; return add(o, add(mul(A, sa * .86 * (1 - t) ** 2), mul(B, sb * .86 * t * t))); }), add(o, mul(B, sb * .93)), add(o, mul(B, sb))];
  note(g, 'bend', [o], {r: Math.max(ra, rb), from: g.idx.length}); g.tube(P, t => mix(ra, rb, t * t * (3 - 2 * t)) * 1.12 + .004, segs(Math.max(ra, rb))); if (on[0]) bare(g, P[0], A, ra); if (on[1]) bare(g, P.at(-1), B, rb);
  note(g, 'tee', [o], {r: Math.max(ra, rb), L: Math.max(sa, sb), body: true});
}
// Small branch off a line that runs on: a clamp round it with a flanged neck.
export function saddle(g, o, dir, r, way, rb, {far = r * 1.2 + .09} = {}) {
  const q = r * 1.16 + .004, L = Math.max(rb * 1.5, r * .9), end = add(o, mul(unit(way), far));
  g.at(aim(o, dir), () => g.turn([[r * .98, -L], [q + .012, -L], [q + .012, -L + .022], [q, -L + .024], [q, L - .024], [q + .012, L - .022], [q + .012, L], [r * .98, L]], segs(r)));
  g.tube([o, end], rb * 1.18, segs(rb)); joint(g, end, way, rb);
  note(g, 'tee', [o], {r, L}); note(g, 'branch', [o, end], {r: rb, main: r}); return end;
}
// Sleeve with a gland, in which the pipe slides as it warms: Plate VI, plan, beside
// the tee of each room. A flange, the wide sleeve, the gland on long studs.
export function expansion(g, o, dir, r, {L = r * 1.7} = {}) {
  const q = r * 1.22 + .01, R = RIM(r), t = .014 + r * .11, d = unit(dir);
  g.at(aim(o, dir), () => {
    g.turn([[r * .98, -L], [q, -L + r * .3], [q, L * .30], [R, L * .30], [R, L * .30 + t], [q * .9, L * .30 + t]], segs(r));
    g.turn([[r * 1.12, L * .30 + t], [r * 1.12, L * .62], [R, L * .62], [R, L * .62 + t], [r * .98, L * .62 + t]], segs(r));
    const n = 12, m = (R + q) / 2 + .01; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, p = [m * Math.cos(a), m * Math.sin(a)], s = .012 + r * .012; g.tube([[...p, L * .28], [...p, L * .62 + t + .05]], s * .7, 6, {caps: true}); g.at(place(...p, L * .62 + t, a), () => nut(g, s * 1.5, s * 1.6)); }
  });
  joint(g, add(o, mul(d, -L)), dir, r); note(g, 'expansion', [o], {r, L});
}
// Strap under a pipe, two rods, and a foot on the steel over it at height `up`; if
// the steel lies below, a stool on it.
export function hanger(g, [x, y, z], r, up, {wide = .06} = {}) {
  const q = r + .004, w = wide / 2;
  if (up < z - r) { // stool: two cheeks and a cradle
    const arc = v => Array.from({length: 9}, (_, i) => { const t = -PI + .55 + i / 8 * (PI - 1.1); return [x + v, y + q * Math.cos(t), z + q * Math.sin(t)]; }); g.loft([arc(-w), arc(w)], {both: true});
    for (const k of [-1, 1]) g.box([x - w, Math.min(y + k * r * .55, y + k * (r * .55 + .014)), up + .010], [x + w, Math.max(y + k * r * .55, y + k * (r * .55 + .014)), z - r * .80], {step: .8}); g.box([x - w - .03, y - r * .75, up + .004], [x + w + .03, y + r * .75, up + .020], {step: .8});
  } else {
    const arc = v => Array.from({length: 13}, (_, i) => { const t = -PI + i / 12 * PI; return [x + v, y + q * Math.cos(t), z + q * Math.sin(t)]; }); g.loft([arc(-w), arc(w)], {both: true});
    for (const k of [-1, 1]) { g.box([x - w, y + k * q - .006, z], [x + w, y + k * q + .006, Math.max(z + .02, up - .012)], {step: .8}); g.box([x - w - .02, y + k * q - .05, up - .014], [x + w + .02, y + k * q + .05, up + .002], {step: .8}); for (const e of [-1, 1]) g.at(place(x, y + k * q + e * .032, up - .014, 0, {tilt: PI}), () => nut(g, .012, .013)); }
    // The strap is closed over the pipe: its two ends are drawn together by a bolt.
    if (up > z + r + .06) { const c = z + r + .022; g.box([x - w, y - q, c - .006], [x + w, y + q, c + .006], {}); for (const k of [-1, 1]) g.at(aim([x, y + k * (q + .006), c], [0, k, 0]), () => nut(g, .011, .012)); }
  }
  note(g, 'hanger', [[x, y, z]], {r});
}
// --- what holds a pipe to a wall (owner's note 113) ---------------------------------------
// The feed lines of the stokeholds once lay on bare bars that touched neither pipe nor wall.
// Everything here ends on both: a clamp of two halves bolted round the pipe, and a foot
// bolted to the plate. Forms: usual practice of the date, inferred; no drawing shows them.
const bolt = (g, at, dir, r = .012) => g.at(aim(at, dir), () => nut(g, r, r * 1.1));
const span = (a, b) => [0, 1, 2].map(k => Math.min(a[k], b[k])), over = (a, b) => [0, 1, 2].map(k => Math.max(a[k], b[k])), slab = (g, a, b, o = {}) => g.box(span(a, b), over(a, b), o);
const footOf = (g, y, z) => { g.box([0, -y, -z], [.012, y, z], {bevel: .003}); for (const s of [-1, 1]) for (const t of [-1, 1]) bolt(g, [.012, s * (y - .024), t * (z - .026)], [1, 0, 0]); };
// One pipe, `off` before the wall. `o` lies on the wall opposite the pipe, `out` looks from the
// wall to the pipe, `dir` is the way the pipe runs there.
export function clip(g, o, out, off, dir, r, {w = .05} = {}) {
  const X = unit(out), Z = unit(dir), Y = cross(Z, X), h = w / 2, half = s => [r * .995, r + .009].map(q => Array.from({length: 9}, (_, i) => { const t = s * (.10 + i / 8 * (PI - .20)); return [off + q * Math.cos(t), q * Math.sin(t)]; }));
  g.at({X, Y, Z, o, flip: false}, () => {
    for (const s of [-1, 1]) { const [i, e] = half(s); g.loft([i.map(p => [...p, -h]), e.map(p => [...p, -h]), e.map(p => [...p, h]), i.map(p => [...p, h])], {closeU: false, both: true, creaseRow: [1, 2]}); slab(g, [off + r * .985, s * .005, -h], [off + r + .045, s * .013, h]); slab(g, [off - r * .985, s * .006, -h], [off - r - .055, s * .014, h]); bolt(g, [off + r + .027, s * .013, 0], [0, s, 0]); bolt(g, [off - r - .032, s * .014, 0], [0, s, 0]); }
    slab(g, [.006, -.006, -h], [off - r - .010, .006, h]); footOf(g, .055, h + .055);
    // Two knees where the arm stands on its foot.
    if (off - r > .12) for (const s of [-1, 1]) for (const f of [false, true]) g.quad([.010, 0, s * (h - .001)], [.060, 0, 0], [0, 0, s * .045], {back: f});
  });
  note(g, 'hanger', [add(o, mul(X, off))], {r});
}
// Two pipes or more, one over the other, on an arm from the wall: the arm on a bolted foot, with a
// stay under it; two uprights on the arm take the pipes between them, each on its own cross bar.
// The highest is held down by a cap, the others by U-bolts. `o` [x, y] on the wall, `pipes` {z, r},
// all `off` before it; `arm` the height of the arm, under the lowest unless something is in the way.
export function carrier(g, o, out, off, pipes, {arm = null, stay = .42, w = .06} = {}) {
  const X = unit([...out.slice(0, 2), 0]), Y = cross([0, 0, 1], X), list = [...pipes].sort((a, b) => a.z - b.z), R = Math.max(...list.map(p => p.r)), a = R + .010, h = w / 2, zA = arm ?? list[0].z - list[0].r, top = list.at(-1), end = off + a + .060;
  g.at({X, Y, Z: [0, 0, 1], o: [o[0], o[1], 0], flip: false}, () => {
    g.box([.006, -h, zA - .010], [end, h, zA], {step: .5}); g.box([.006, -h, zA - .060], [end, -h + .010, zA - .009], {step: .5});
    g.at(place(0, 0, zA - .045), () => footOf(g, .075, .12)); g.at(place(0, 0, zA - stay), () => footOf(g, .055, .070));
    g.tube([[.008, 0, zA - stay], [off * .70, 0, zA - .034]], .013, 7); bolt(g, [off * .70, -h - .001, zA - .034], [0, -1, 0]);
    for (const s of [-1, 1]) {
      const u = off + s * a; slab(g, [u, -h, zA - .001], [u + s * .010, h, top.z]); slab(g, [u + s * .004, -h, zA], [u + s * .052, h, zA + .009]); bolt(g, [u + s * .033, 0, zA + .009], [0, 0, 1]); bolt(g, [u + s * .033, 0, zA - .010], [0, 0, -1]);
      slab(g, [u + s * .004, -h, top.z - .009], [u + s * .052, h, top.z]); slab(g, [off + s * top.r * .99, -h, top.z], [u + s * .052, h, top.z + .009]); bolt(g, [u + s * .033, 0, top.z + .009], [0, 0, 1]); bolt(g, [u + s * .033, 0, top.z - .009], [0, 0, -1]);
    }
    for (const p of list) {
      const z = p.z - p.r; if (z - zA > .012) g.box([off - a, -h, z - .012], [off + a, h, z], {});
      if (p === top) { const arc = q => Array.from({length: 11}, (_, i) => { const t = i / 10 * PI; return [off + q * Math.cos(t), p.z + q * Math.sin(t)]; }), [i, e] = [arc(p.r * .995), arc(p.r + .008)]; g.loft([i.map(([x, z]) => [x, -h, z]), e.map(([x, z]) => [x, -h, z]), e.map(([x, z]) => [x, h, z]), i.map(([x, z]) => [x, h, z])], {both: true, creaseRow: [1, 2]}); }
      else { const q = p.r + .005; g.tube([[off - q, 0, z - .030], [off - q, 0, p.z], ...Array.from({length: 7}, (_, i) => { const t = PI - (i + 1) / 8 * PI; return [off + q * Math.cos(t), 0, p.z + q * Math.sin(t)]; }), [off + q, 0, p.z], [off + q, 0, z - .030]], .006, 6, {caps: true}); for (const s of [-1, 1]) bolt(g, [off + s * q, 0, z - .012], [0, 0, -1], .010); }
    }
  });
  for (const p of list) note(g, 'hanger', [[o[0] + X[0] * off, o[1] + X[1] * off, p.z]], {r: p.r});
}
// A pipe that hangs on one rod from the steel over it, whose under side lies at `up`: a clamp of two
// halves with an eye, the rod, and a plate bolted on above.
export function rodHanger(g, [x, y, z], dir, r, up, {w = .05} = {}) {
  const Z = unit(dir), Y = [0, 0, 1], X = cross(Y, Z), h = w / 2;
  g.at({X, Y, Z, o: [x, y, z], flip: false}, () => {
    g.turn([[r * .995, -h], [r + .009, -h], [r + .009, h], [r * .995, h]], Math.max(16, segs(r)));
    for (const s of [-1, 1]) { slab(g, [s * .005, r * .98, -h], [s * .013, r + .055, h]); bolt(g, [s * .013, r + .034, 0], [s, 0, 0]); slab(g, [s * .0005, -r * .98, -h], [s * .009, -r - .040, h]); bolt(g, [s * .009, -r - .022, 0], [s, 0, 0]); }
    g.tube([[0, r + .015, 0], [0, up - z - .008, 0]], .010, 7); slab(g, [-.045, up - z - .012, -.045], [.045, up - z + .001, .045]); for (const s of [-1, 1]) bolt(g, [s * .029, up - z - .012, s * .029], [0, -1, 0]); bolt(g, [0, up - z - .012, 0], [0, -1, 0], .016);
  });
  note(g, 'hanger', [[x, y, z]], {r});
}
// Balanced emergency stop valve: chest with a mouth fore and aft, its spindle
// across, yoke and wheel on the side `hand` (1 to port).
export function emergencyValve(g, o, dir, r, hand, {body = 'machBed'} = {}) {
  const q = r * 1.75, L = r * 1.9; g.mat(body);
  g.at(aim(o, dir), () => g.turn([[r * 1.02, -L], [r * 1.08, -L * .8], [r * 1.45, -L * .5], [q, 0], [r * 1.45, L * .5], [r * 1.08, L * .8], [r * 1.02, L]], 22)); const d = unit(dir); for (const k of [-1, 1]) joint(g, add(o, mul(d, k * L)), dir, r);
  g.at(aim(o, [0, hand, 0]), () => {
    g.turn([[r * 1.2, 0], [r * 1.2, q + .04], [r * 1.45, q + .05], [r * 1.45, q + .10], [r * .5, q + .12], [r * .42, q + .26], [r * .3, q + .28], [0, q + .29]], 20); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.at(place(r * 1.32 * Math.cos(a), r * 1.32 * Math.sin(a), q + .10, a), () => nut(g, .016, .02)); }
    for (const k of [-1, 1]) g.tube([[0, k * r * .75, q + .10], [0, k * r * .75, q + .52]], .018, 7, {caps: true}); g.box([-.035, -r * .85, q + .50], [.035, r * .85, q + .55], {bevel: .008});
    g.mat('machSteel'); g.tube([[0, 0, q + .2], [0, 0, q + .70]], .024, 9, {caps: true}); g.mat('machRed');
    g.at(place(0, 0, q + .66), () => { const n = 44, W = .29, w = .015; g.loft(Array.from({length: n + 1}, (_, i) => { const t = i / n * TAU; return Array.from({length: 7}, (_, j) => { const a = j / 7 * TAU, k = W + w * Math.cos(a); return [k * Math.cos(t), k * Math.sin(t), w * Math.sin(a)]; }); }), {closeU: true, flip: true}); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU; g.tube([[0, 0, 0], [W * Math.cos(t), W * Math.sin(t), 0]], .011, 5); } g.turn([[.05, -.03], [.05, .03], [0, .035]], 10); });
  });
  g.at(aim(o, [0, -hand, 0]), () => { g.mat(body); g.turn([[r * 1.2, 0], [r * 1.2, q + .02], [r * 1.4, q + .03], [r * 1.4, q + .08], [r * .5, q + .11], [0, q + .12]], 20); });
  note(g, 'valve', [o, add(o, mul(d, -L)), add(o, mul(d, L))], {r, L}); // its middle and its two mouths
}
