// Joiner's work that the furniture of the ordinary first-class cabins shares: boards cut to a
// curve, drawers that open, pierced galleries, pale inlaid lines, handles and tapered legs.
// Seen in The Shipbuilder 1911, Figs 108, 110, 111, and Harland & Wolff H1485, all Olympic.
// Axes of every piece: x out of its front, y to the right of whoever faces it, z up.
import {place, add, sub, mul, unit} from '../core.mjs';
import {both, box, rim, turned, range} from '../trades/lower-kit.mjs';

export const WOODS = {mahogany: 'store/mahogany', dark: 'store/mahogany-dark'};
export const LINE = 'store/boxwood', BRASS = 'store/brass-polished', WHITE = 'store/porcelain';

// A quarter of a circle about c, from angle a to b in degrees.
export const arc = (c, r, a, b, n) => range(a, b, n).map(q => [c[0] + r * Math.cos(q * Math.PI / 180), c[1] + r * Math.sin(q * Math.PI / 180)]);
const signed = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const around = r => signed(r) < 0 ? [...r].reverse() : r;

// A board standing in the plane of y and z between x0 and x1, cut to `ring`. `back`: its back is seen too.
export function board(g, ring, x0, x1, {back = false} = {}) {
  ring = around(ring); g.fill(ring, ([y, z]) => [x1, y, z], {step: 9}); if (back) g.fill(ring, ([y, z]) => [x0, y, z], {step: 9, flip: true});
  edges(g, ring, x0, x1);
}
export function edges(g, ring, x0, x1, inward = false) {
  const r = inward ? [...around(ring)].reverse() : around(ring);
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; g.quad([x0, ...p], [0, q[0] - p[0], q[1] - p[1]], [x1 - x0, 0, 0], {step: 9}); });
}
// The same in the plane of x and z, between y0 and y1.
export function cheek(g, ring, y0, y1) {
  ring = around(ring); g.fill(ring, ([x, z]) => [x, y0, z], {step: 9}); g.fill(ring, ([x, z]) => [x, y1, z], {step: 9, flip: true});
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; g.quad([p[0], y0, p[1]], [q[0] - p[0], 0, q[1] - p[1]], [0, y1 - y0, 0], {step: 9}); });
}
// A frame between two outlines of as many points, one inside the other: mirrors, glazed doors.
export function hoop(g, outer, inner, x0, x1) {
  if (outer.length !== inner.length) throw Error('hoop: two outlines of as many points');
  outer.forEach((a, i) => { const j = (i + 1) % outer.length, P = [a, outer[j], inner[j], inner[i]].map(([y, z]) => g.vertex([x1, y, z], [1, 0, 0], [y, z])), w = signed([a, outer[j], inner[j], inner[i]]); if (w > 0) { g.tri(P[0], P[1], P[2]); g.tri(P[0], P[2], P[3]); } else { g.tri(P[0], P[2], P[1]); g.tri(P[0], P[3], P[2]); } });
  edges(g, outer, x0, x1); edges(g, inner, x0, x1, true);
}
// A pale line let into a face that looks along +x.
export function line(g, x, y0, z0, y1, z1, w = .0022) {
  g.mat(LINE); const e = .0004;
  for (const z of [z0, z1 - w]) g.quad([x + e, y0, z], [0, y1 - y0, 0], [0, 0, w], {step: 9, uv: (s, t) => [t, s]});
  for (const y of [y0, y1 - w]) g.quad([x + e, y, z0], [0, w, 0], [0, 0, z1 - z0], {step: 9});
}
// A pierced gallery along a level line from a to b: a foot, a rail, and slim bars between.
export function pierced(g, a, b, h, form, mat = WHITE) {
  const d = sub(b, a), l = Math.hypot(...d), e = unit(d), n = [e[1] * .0014, -e[0] * .0014, 0], strip = (z0, z1) => { for (const k of [1, -1]) { const p = add(k > 0 ? a : b, add(mul(n, k), [0, 0, z0])); g.quad(p, mul(d, k), [0, 0, z1 - z0], {step: 9}); } g.quad(add(sub(a, mul(n, -1)), [0, 0, z1]), d, mul(n, -2), {step: 9}); };
  g.mat(mat); if (form === 'far') return strip(0, h);
  strip(0, h * .26); strip(h * .80, h); const m = Math.max(2, Math.round(l / (form === 'near' ? .0085 : .021))), w = form === 'near' ? .0034 : .0085;
  for (let i = 0; i < m; i++) { const c = add(a, mul(e, (i + .5) * l / m)); for (const k of [1, -1]) g.quad(add(add(c, mul(e, -k * w / 2)), add(mul(n, k * .8), [0, 0, h * .26])), mul(e, k * w), [0, 0, h * .54], {step: 9}); }
}
// A bail handle: two roses and a bow that hangs between them.
export function bail(g, x, y, z, form, wide = .088, mat = BRASS) {
  g.mat(mat); if (form === 'far') { box(g, x, y - wide / 2, z - .018, x + .012, y + wide / 2, z - .008, 0); return; }
  const near = form === 'near'; both(k => turned(g, x, y + k * wide / 2, z, [[.009, 0], [.0085, .002], [.0045, .004], [.0045, .011], [.0055, .013], [.0005, .015]], near ? 14 : 6));
  g.tube([[x + .010, y - wide / 2, z], [x + .014, y - wide * .47, z - .012], [x + .016, y - wide * .27, z - .020], [x + .016, y + wide * .27, z - .020], [x + .014, y + wide * .47, z - .012], [x + .010, y + wide / 2, z]], t => .0026 + .0012 * Math.sin(Math.PI * t), near ? 8 : 4);
}
export const knob = (g, x, y, z, r, form, mat = WHITE) => { g.mat(mat); if (form === 'far') return box(g, x, y - r, z - r, x + r * 1.8, y + r, z + r, 0); turned(g, x, y, z, [[r * .7, 0], [r * .42, r * .25], [r * .42, r * .7], [r, r * 1.15], [r * .92, r * 1.6], [r * .5, r * 1.9], [.0004, r * 1.95]], form === 'near' ? 14 : 7); };

// A drawer, named so that it moves. Its front stands on x, its box runs `deep` back from there.
export function drawer(g, p, name, {x, y0, y1, z0, z1, deep, wood, inlaid = false, form, pull = 'bail', proud = .003}) {
  p.move(name, () => {
    const far = form === 'far', bev = far ? 0 : .0015; g.mat(wood); box(g, x - .016, y0, z0, x + proud, y1, z1, bev);
    const mid = (y0 + y1) / 2, zc = (z0 + z1) / 2;
    if (inlaid) { if (!far) line(g, x + proud, y0 + .014, z0 + .014, y1 - .014, z1 - .014); }
    else if (!far) rim(g, x + proud, y0 + .010, z0 + .010, y1 - .010, z1 - .010, .008, .0028);
    if (pull === 'bail') bail(g, x + proud, mid, zc + .008, form); else if (pull === 'two') both(k => knob(g, x + proud, mid + k * (y1 - y0) * .29, zc, .015, form)); else knob(g, x + proud, mid, zc, .008, form);
    if (far) return;
    // The box behind: bottom, two sides and a back of plain oak, open above.
    g.mat('store/oak-plain'); const a = x - deep, b = x - .016, t = .009, h = z1 - .014;
    box(g, a, y0 + .006, z0 + .006, b, y1 - .006, z0 + .013, 0); box(g, a, y0 + .006, z0 + .013, b, y0 + .006 + t, h, 0); box(g, a, y1 - .006 - t, z0 + .013, b, y1 - .006, h, 0); box(g, a, y0 + .006 + t, z0 + .013, a + t, y1 - .006 - t, h, 0);
  });
}
// A square leg that tapers to the floor; with `collar`, the carved neck of Figs 108 and 111.
export function leg(g, x, y, top, w, foot, form, collar = false) {
  const far = form === 'far', L = (r, z) => [r * Math.SQRT2 / 2, z];
  if (!collar || far) { g.at(place(x, y, 0), () => g.turn([[.0004, 0], L(foot, 0), L(w, top)], 4, {square: true, crease: 20})); return; }
  g.at(place(x, y, 0), () => {
    g.turn([L(w, top - .035), L(w, top)], 4, {square: true}); g.turn([[.0004, 0], L(foot * 1.25, 0), L(foot * 1.25, .045), L(foot, .055), L(w * .78, top - .125)], 4, {square: true, crease: 20});
    const r = w / 2; g.turn([[r * .74, top - .128], [r * 1.02, top - .120], [r * 1.02, top - .112], [r * .70, top - .104], [r * .66, top - .092], [r * .98, top - .064], [r * 1.02, top - .050], [r * .80, top - .042], [r * .98, top - .034]], form === 'near' ? 16 : 8);
  });
}
