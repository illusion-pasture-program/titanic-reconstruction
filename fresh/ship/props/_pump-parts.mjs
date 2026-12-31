// Parts that the steam pumps of the engine rooms have in common. No object of its own.
//
// A forked end on a rocking arm: two flats with a slot between, in which a pin slides. It lies
// along x at y, from the boss at `from` to `to`; `gap` is half the slot and `h` the thickness of
// a flat over it.
export function fork(g, y, from, to, gap, h, {solid = .6, wide = .009} = {}) {
  const a = y - wide, b = y + wide, k = Math.sign(to - from), box = (x0, x1, z0, z1, o) => g.box([Math.min(x0, x1), a, z0], [Math.max(x0, x1), b, z1], {bevel: .003, step: .2, ...o});
  g.box([Math.min(-.02, from), a - .005, -.028], [Math.max(.02, from), b + .005, .028], {bevel: .006});                // the boss on its shaft
  for (const q of [1, -1]) box(from, to, q > 0 ? gap : -gap - h, q > 0 ? gap + h : -gap);
  box(to - k * .008, to, -gap - h, gap + h); if (solid) box(from, from + (to - from) * solid, -gap - h, gap + h);     // its end, and where it is one bar
}
// The axes of an arm that stands `deg` over the level, turning about y through (x, 0, z).
export const tilted = (x, z, deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return {X: [c, 0, -s], Y: [0, 1, 0], Z: [s, 0, c], o: [x, 0, z], flip: false}; };
