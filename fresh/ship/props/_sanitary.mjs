// What basins, baths and closets share: oval outlines, taps with a lever, valves with a hand
// wheel, wastes, traps, flanges, clips. Seen on Harland & Wolff H1530, H1537 and H1509 (Olympic),
// on the basin 87/0159 raised from the wreck, and in the frames of the wreck's baths.
// Axes of every piece: x out of the wall, y to the right of whoever faces it, z up.
import {sub, mul, unit, cross} from '../core.mjs';
import {soften} from '../trades/lower-kit.mjs';

export const WARE = 'store/porcelain', IRON = 'store/enamelled-iron', PLATE = 'store/nickel-plate', GUN = 'store/gunmetal', BRASS = 'store/brass-polished', PAINT = 'store/gloss-white', CAST = 'store/gloss-white-cast', RUBBER = 'store/rubber-black', VOID = 'store/void', WATER = 'store/glass-smooth';

// Sides of a round thing in each form.
export const sides = (form, near = 14, plain = 7, far = 4) => form === 'near' ? near : form === 'far' ? far : plain;

// An oval about (cx, cy), counter-clockwise from above. `e`: 2 an ellipse, more is squarer;
// `eb` the same for its back half, where x is less than cx.
export function oval(cx, cy, a, b, z, n, e = 2, eb = e) {
  return Array.from({length: n}, (_, i) => { const t = i / n * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), k = c < 0 ? eb : e; return [cx + a * Math.sign(c) * Math.abs(c) ** (2 / k), cy + b * Math.sign(s) * Math.abs(s) ** (2 / k), z]; });
}
// Turned work about any axis, from a point.
export function lathe(g, o, axis, line, n) {
  const Z = unit(axis), X = unit(cross(Math.abs(Z[2]) > .9 ? [0, 1, 0] : [0, 0, 1], Z)), Y = cross(Z, X);
  g.at({X, Y, Z, o, flip: false}, () => g.turn(line, n));
}
// A pipe whose bends are round. In the far form its corners stay sharp.
export const pipe = (g, pts, r, form, {caps = true, n = sides(form, 12, 7, 3)} = {}) => g.tube(form === 'far' || pts.length < 3 ? pts : bend(pts, Math.max(r * 2.6, .02), form === 'near' ? 4 : 2), r, n, {caps});
// Quarter bends of one radius at the corners of a line, as a fitter makes them.
export function bend(pts, R, k = 3) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = sub(pts[i - 1], p), b = sub(pts[i + 1], p), la = Math.hypot(...a), lb = Math.hypot(...b), d = Math.min(R, la * .48, lb * .48), A = unit(a), B = unit(b);
    for (let j = 0; j <= k; j++) { const t = j / k, u = (1 - t) ** 2, v = t ** 2; out.push(p.map((c, m) => c + A[m] * d * u + B[m] * d * v)); }
  }
  out.push(pts.at(-1)); return out;
}
export {soften};
// A flange that lies on a wall or floor, round its pipe.
export const flange = (g, o, axis, r, form, t = .006) => { if (form !== 'far') lathe(g, o, axis, [[r, 0], [r, t * .6], [r * .86, t], [.0005, t]], sides(form, 20, 10)); };

// Hand wheel of a valve, on its spindle: a rim, a hub and four spokes. The spindle's axis is `axis`,
// `o` the foot of the bonnet; the whole wheel is named, so that it turns.
export const wheelTurns = (o, axis, turns = 1) => ({how: 'turn', at: o, axis: unit(axis), from: 0, to: 360 * turns, rest: 0});
export function wheel(g, p, name, o, axis, r, form, {metal = PLATE, stem = .045} = {}) {
  const n = sides(form, 24, 12, 6), m = sides(form, 7, 4, 3), Z = unit(axis), X = unit(cross(Math.abs(Z[2]) > .9 ? [0, 1, 0] : [0, 0, 1], Z)), Y = cross(Z, X), at = (u, v, w) => o.map((c, i) => c + X[i] * u + Y[i] * v + Z[i] * w), t = r * .15;
  g.mat(metal); if (form !== 'far') lathe(g, o, axis, [[r * .40, 0], [r * .40, stem * .22], [r * .25, stem * .32], [r * .22, stem * .6], [r * .13, stem * .66]], sides(form, 14, 7));
  p.move(name, () => {
    g.mat(metal); g.tube([at(0, 0, form === 'far' ? 0 : stem * .5), at(0, 0, stem)], r * .11, sides(form, 8, 5, 3));
    if (form === 'far') return lathe(g, at(0, 0, stem - t), axis, [[r, 0], [r, t * 2], [.0005, t * 2]], n);
    g.loft(Array.from({length: n + 1}, (_, i) => { const q = i / n * 2 * Math.PI; return Array.from({length: m}, (_, j) => { const w = j / m * 2 * Math.PI, R = r - t + t * Math.cos(w) * (1 + (form === 'near' ? .06 * Math.cos(6 * q) : 0)); return at(R * Math.cos(q), R * Math.sin(q), stem - t * Math.sin(w)); }); }), {closeU: true});
    for (let i = 0; i < 4; i++) { const q = (i + .5) * Math.PI / 2; g.tube([at(r * .12 * Math.cos(q), r * .12 * Math.sin(q), stem), at((r - t) * Math.cos(q), (r - t) * Math.sin(q), stem)], t * .55, sides(form, 6, 4)); }
    lathe(g, at(0, 0, stem - t), axis, [[r * .24, 0], [r * .24, t * 1.5], [r * .14, t * 2.2], [.0005, t * 2.3]], sides(form, 12, 7));
  });
}
// Pillar tap of a basin: a stout body on the slab, a nose over the bowl, and a lever with a handle of
// white ware (H1530; the basin 87/0159) or of dark wood (H1509). `to`: the way its nose looks.
export const leverTurns = (o, k) => ({how: 'turn', at: o, axis: [0, 0, 1], from: 0, to: 85 * k, rest: 0});
export function leverTap(g, p, name, o, k, form, {metal = PLATE, grip = WARE, nose = .085, lever = .075, inward = .35} = {}) {
  const [x, y, z] = o, n = sides(form, 16, 8, 4); g.mat(metal);
  lathe(g, o, [0, 0, 1], form === 'far' ? [[.016, 0], [.014, .062], [.0005, .062]] : [[.024, 0], [.024, .004], [.018, .008], [.0145, .014], [.0145, .034], [.0175, .038], [.0175, .046], [.013, .050], [.012, .060], [.0005, .060]], n);
  if (nose) { const e = [Math.cos(inward), -k * Math.sin(inward)], q = (u, w) => [x + e[0] * u, y + e[1] * u, z + w]; g.tube([q(.008, .030), q(nose * .5, .036), q(nose * .85, .030), q(nose, .012)], .0085, sides(form, 10, 5, 3), {caps: true}); }
  p.move(name, () => {
    const L = [0, k]; g.mat(metal); if (form !== 'far') lathe(g, [x, y, z + .060], [0, 0, 1], [[.011, 0], [.0125, .004], [.0125, .010], [.007, .016], [.0005, .017]], sides(form, 12, 6));
    g.tube([[x, y, z + .066], [x + L[0] * .03, y + L[1] * .03, z + .068]], .0048, sides(form, 8, 4, 3)); g.mat(grip);
    lathe(g, [x, y + k * .026, z + .068], [0, k, .06], form === 'far' ? [[.008, 0], [.008, lever - .03], [.0005, lever - .03]] : [[.0055, 0], [.0085, .004], [.0068, .010], [.0082, lever * .42], [.0098, lever * .60], [.0060, lever * .68], [.0005, lever * .69]], sides(form, 12, 6, 4));
  });
}
// The knob on the slab that lifts the plug of the basin: an oval plate held by two screws, a rod, a
// knob (87/0159). It is the "plug and chain" of the better rooms: no chain was wanted.
export const wasteLifts = (z = .022) => ({how: 'slide', axis: [0, 0, 1], from: 0, to: z, rest: 0});
export function wasteKnob(g, p, name, [x, y, z], form, {metal = PLATE, wide = .031} = {}) {
  g.mat(metal); if (form === 'far') return p.move(name, () => lathe(g, [x, y, z], [0, 0, 1], [[.011, 0], [.011, .026], [.0005, .026]], 4));
  const n = sides(form, 20, 10); g.loft([oval(x, y, .015, wide, z, n), oval(x, y, .014, wide - .001, z + .003, n), oval(x, y, .001, .001, z + .0032, n)], {closeU: true, creaseRow: [1]});
  if (form === 'near') for (const s of [-1, 1]) lathe(g, [x, y + s * wide * .68, z + .003], [0, 0, 1], [[.0036, 0], [.003, .0012], [.0005, .0014]], 8);
  p.move(name, () => lathe(g, [x, y, z + .002], [0, 0, 1], [[.0045, 0], [.0045, .012], [.011, .015], [.0125, .021], [.0095, .027], [.0005, .029]], sides(form, 16, 8)));
}
// The outlet in the floor of a bowl: a plated ring, dark bars under it, and the plug that stands in it.
export function outlet(g, [x, y, z], r, form, {metal = PLATE, plug = true} = {}) {
  if (form === 'far') { g.mat(metal); return lathe(g, [x, y, z], [0, 0, 1], [[r, 0], [.0005, .001]], 5); }
  const n = sides(form, 20, 10); g.mat(metal); lathe(g, [x, y, z - .002], [0, 0, 1], [[r * 1.25, 0], [r * 1.22, .0035], [r, .0042], [r * .92, .001]], n); g.mat(VOID); lathe(g, [x, y, z - .002], [0, 0, 1], [[r * .95, 0], [.0005, .0002]], n);
  g.mat(metal); if (plug) lathe(g, [x, y, z - .001], [0, 0, 1], [[r * .78, 0], [r * .74, .004], [r * .3, .006], [.0005, .0065]], n); else for (const k of [-1, 0, 1]) g.tube([[x - r * .9, y + k * r * .45, z], [x + r * .9, y + k * r * .45, z]], .002, 4);
}
// A trap under a basin: down from the bowl, round the bend with its cleaning cap, and away to `to`.
// White-painted below a white slab (H1530), else bare metal. Every bend is of the pipe's own bore.
export function trap(g, [x, y, z], to, r, form, {mat = PAINT, metal = PLATE, drop = .10, out = 0} = {}) {
  const s = Math.sign(to[1] - y) || 1, w = r * 3.4, side = out ? [w, 0] : [0, s * w], a = [x + side[0], y + side[1]], b = [x + 2 * side[0], y + 2 * side[1]], top = z - drop + r * 2.2;
  const pts = [[x, y, z], [x, y, z - drop - r], [...a, z - drop - r * 3.2], [...b, z - drop - r], [...b, top], ...to[3] ? to[3] : [[b[0], b[1], top]], to.slice(0, 3)].filter((q, i, l) => !i || Math.hypot(...sub(q, l[i - 1])) > 1e-4);
  g.mat(mat); g.tube(form === 'far' ? pts : soften(pts, form === 'near' ? 2 : 1), r, sides(form, 12, 7, 3), {caps: true});
  if (form !== 'far') { g.mat(metal); lathe(g, [...a, z - drop - r * 3.4], [0, 0, 1], [[.0005, 0], [r * .72, .001], [r * .72, r * .5]], sides(form, 12, 6)); lathe(g, [x, y, z - .03], [0, 0, 1], [[r, 0], [r * 1.35, .002], [r * 1.35, .016], [r, .018]], sides(form, 16, 8)); }
}
// A clip that holds a pipe to the wall behind it. `x` is where the wall is.
export function clip(g, [x, y, z], r, along, form, wall = 0, metal = PAINT) {
  if (form !== 'near') return; g.mat(metal); const h = .009; if (along === 'z') { g.box([wall, y - r - .016, z - h], [x + r + .0025, y + r + .016, z + h], {bevel: .002}); } else g.box([wall, y - h, z - r - .016], [x + r + .0025, y + h, z + r + .016], {bevel: .002});
}
