// Coal range of a ship's galley: blackleaded iron on a course of brick, ovens and fires in turn,
// a plate of loose tops, a bright guard rail round it and a fiddle on ball posts, against the sea.
// crew/props/galley-plant.md. The flue goes down through the deck: Shipbuilder 1911, p. 101.
import {thing, WILSON, IRON, STEEL, BRICK, FIRE, bx, lathe, ovenDoor, guard, knob, pull, pan, turned, range}from './_galley.mjs';

const H = .85;
function side(g, x, L, bays, n) {
  const m = L / bays;
  for (let i = 0; i < bays; i++) {
    const y = -L / 2 + m * (i + .5), w = Math.min(.60, m * .60), a = y - m / 2 + .03 + w / 2, f = y + m / 2 - .03 - (m - w - .09) / 2, q = (m - w - .09) / 2;
    g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x, 0, 0], flip: false}, () => {
      ovenDoor(g, a, .22, w, .46, n, {hinge: i % 2 ? 1 : -1});
      // The fire between two ovens: its door, the bars, and the ash drawer under them.
      g.mat(IRON); bx(g, 0, f - q, .52, .024, f + q, .70, .005, '-x'); g.mat(STEEL); bx(g, .024, f - q, .60, .031, f + q * .3, .622, 0, '-x'); pull(g, .024, f + q * .55, .61, .07, n, {out: .03});
      g.mat(FIRE); g.quad([.002, f - q + .01, .39], [0, 2 * q - .02, 0], [0, 0, .11]); g.mat(IRON); for (const t of range(-1, 1, n > 1 ? 7 : 4)) bx(g, .002, f + t * (q - .012) - .006, .38, .016, f + t * (q - .012) + .006, .51, 0, '-x-z+z');
      g.mat(IRON); bx(g, 0, f - q, .20, .020, f + q, .36, .005, '-x'); pull(g, .02, f, .30, .10, n, {flat: true, out: .03});
      // The knob of the damper over each fire; the smoke goes down behind the ovens. A soot door in the course at every other bay. Both inferred.
      knob(g, .002, f, .755, .014, STEEL, 5); if (n > 1) { g.mat(STEEL); bx(g, .002, f - .05, .745, .006, f + .05, .765, 0, '-x'); }
      if (i % 2 === 0) { g.mat(IRON); bx(g, .028, a - .11, .018, .040, a + .11, .088, .003, '-x'); pull(g, .040, a, .053, .06, n, {flat: true, out: .02}); }
    });
  }
}
export default thing({
  name: 'galley-range', label: 'Coal range of the galley', ...WILSON, material: IRON, budget: 9500, least: 60, away: 13, solid: true,
  note: 'Two ranges with 96 feet of front and 19 ovens stood in the galley on D (Shipbuilder 1911, p. 101). Bays, rail and fiddle as in the pictures of Wilson’s ranges; the widths of ovens and fires are inferred.',
  options: {long: 6.4, deep: 2.5, bays: 6, two: true, pots: true, open: false}, joints: {flue: [0, 0, 0]}, look: [.4, 0, .6],
  photos: [{file: 'greenwich/RMG-20570.jpg', note: 'Aquitania, 1914; Wilson’s plate on the rack'}, {file: 'greenwich/RMG-20344.jpg', note: 'Balmoral Castle, 1910'}],
  body(g, {long: L, deep: D, bays, two, pots, open}, n) {
    const x1 = D / 2 - .12, x0 = two ? -x1 : -D / 2 + .01, l = L / 2 - (open ? 0 : .10);
    g.mat(BRICK); bx(g, x0 - (two ? .03 : 0), -l - .03, 0, x1 + .03, l + .03, .10, .01);
    g.mat(IRON); bx(g, x0, -l, .10, x1, l, H - .05, .004, '-z+z');
    // The edge of the plate, dressed bright by use, then the loose tops with their joints.
    g.mat(STEEL); bx(g, x0 - (two ? .03 : 0), -l - .03, H - .05, x1 + .03, l + .03, H, .012, '-z');
    const cols = two ? 2 : 1, rows = bays * 2, wx = (x1 - x0) / cols, wy = 2 * l / rows; g.mat(IRON);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const a = x0 + c * wx + .03, b = a + wx - .06, u = -l + r * wy + .008, v = u + wy - .016; bx(g, a, u, H - .001, b, v, H + .006, 0, '-z');
      if (r % 2 === 0) { const cx = two ? (c ? b - .30 : a + .30) : (a + b) / 2 + .1, R = Math.min(.17, wy * .38, (b - a) * .4); lathe(g, cx, (u + v) / 2, H + .006, n > 1 ? [[R, 0], [R - .003, .004], [R * .66, .004], [R * .64, .001], [R * .62, .004], [.03, .004], [.0005, .001]] : [[R, 0], [R - .003, .004], [.0005, .004]], n > 1 ? 20 : 12); }
    }
    side(g, x1, 2 * l, bays, n); if (two) turned(g, Math.PI, () => side(g, x1, 2 * l, bays, n));
    // Rail round the front, and round the end where it is free.
    const X = x1 + .10, Y = l + (open ? 0 : .08), z = H - .035, put = [], c = .06;
    for (const y of range(-l + .25, l - .25, bays)) { put.push([[x1 + .02, y, z], [X, y, z]]); if (two) put.push([[-x1 - .02, y, z], [-X, y, z]]); }
    if (open) { guard(g, [[X, -l, z], [X, l, z]], put.slice(0), .019, n); if (two) guard(g, [[-X, -l, z], [-X, l, z]], [], .019, n); }
    else { const end = two ? -X : x0; guard(g, two ? [[X, 0, z], [X, Y - c, z], [X - c, Y, z], [end + c, Y, z], [end, Y - c, z], [end, -Y + c, z], [end + c, -Y, z], [X - c, -Y, z], [X, -Y + c, z], [X, 0, z]] : [[end, Y, z], [X - c, Y, z], [X, Y - c, z], [X, -Y + c, z], [X - c, -Y, z], [end, -Y, z]], put, .019, n); }
    // Fiddle: flat bars on short turned posts, with one across the middle.
    const P = range(-l + .06, l - .06, Math.max(2, Math.round(bays / 1.5))); g.mat(STEEL);
    for (const x of two ? [x1 - .05, 0, -x1 + .05] : [x1 - .05]) { bx(g, x - .005, -l + .06, H + .05, x + .005, l - .06, H + .095, 0, ''); for (const y of P) lathe(g, x, y, H, n > 1 ? [[.026, 0], [.026, .01], [.014, .025], [.02, .05], [.02, .09], [.024, .10], [.022, .12], [.0005, .13]] : [[.022, 0], [.018, .10], [.0005, .125]], n > 1 ? 10 : 5); }
    for (const y of two ? [-l + .06, l - .06] : []) bx(g, -x1 + .05, y - .005, H + .05, x1 - .05, y + .005, H + .095, 0, '');
    if (pots) { const S = [[.17, .20, 2, 1], [.14, .16, 1, 0], [.20, .26, 2, 1], [.11, .12, 1, 0], [.16, .13, 2, 0], [.13, .19, 2, 1], [.19, .15, 2, 0]];
      for (let r = 0, k = 0; r < rows; r++) for (let c = 0; c < cols; c++, k++) { if ((k * 5 + 1) % 7 > 3) continue; const [a, h, handles, lid] = S[k % 7], s = Math.min(1, wy * .42 / a); pan(g, two ? (c ? .52 + .12 * (k % 3) : -.52 - .1 * (k % 2)) * D / 2.5 : (x0 + x1) / 2 + .05, -l + (r + .5) * wy, H + .012, a * s, h * s, {handles, lid: !!lid, a: k * 1.3, n}); } }
  },
  far(g, {long: L, deep: D, two, open}) {
    const x1 = D / 2 - .12, x0 = two ? -x1 : -D / 2 + .01, l = L / 2 - (open ? 0 : .10); g.mat(IRON); bx(g, x0, -l, 0, x1, l, H - .05, 0, '-z+z'); g.mat(STEEL); bx(g, x0, -l, H - .05, x1 + .03, l, H, 0); g.mat(IRON); bx(g, x0 + .06, -l + .05, H, x1 - .03, l - .05, H + .006, 0);
    g.mat(STEEL); bx(g, x1 + .085, -l, H - .05, x1 + .115, l, H - .02, 0, '-x-y+y');
  },
});
