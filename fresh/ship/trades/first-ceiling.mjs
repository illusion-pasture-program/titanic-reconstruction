// Ceilings of B-58 and B-60. That of B-58 is read from H1728 laid flat on the
// level 2.50 over the deck with the photographer's camera. From the wall
// inwards: cornice to .25; margin in long panels with a square at each corner,
// a round vent in it at .53; leaf moulding in black at .69; a cyma to .82; reeds
// under a crossed ribbon, .88 to .95; a round moulding with slanting lozenges,
// .97 to 1.03; a dark row at 1.05; the field from 1.12, a dark square in each of
// its corners. In the middle twelve scallops of roses, .435 to .57 in radius,
// round a ring .34 to .44. The two sides seen give the same figures to 4 cm.
import {mix} from '../core.mjs';
import {range} from '../rooms/restaurant-lib.mjs';
import {PI, AT, run} from './first-kit.mjs';

export const TOP = 2.50, HALL = 2.42;

export function ceiling(g, Q, k, fine) {
  const at = Q.at, [X0, Y0, X1, Y1] = [Q.ring[0][0], Q.ring[0][1], Q.ring[4][0], Q.ring[4][1]], E = Q.ring[1][0], F = Q.ring[2][1], O = {closed: true, step: .3}, dark = fine ? k.line : 'firstLine';
  const ring = q => [[X0 + q, Y1 - q], [X1 - q, Y1 - q], [X1 - q, Y0 + q], [X0 + q, Y0 + q]].map(([x, y]) => at(x, y, 0));
  // Outlines are given from the wall; each is laid along a line of its own, so
  // that wide ones meet in a clean mitre.
  const m = (...out) => { const b = out[0][0]; g.mould(out.map(([a, z]) => [a - b, z]), ring(b), O); }, d = (name, a, b, z) => run(g, name, ring(a), [0, z], [b - a, z], O), thin = (a, w, z = TOP) => { g.mat(dark); m([a, z - .0014], [a + w, z - .0014]); };
  const down = (x0, y0, x1, y1, z, step = .22) => g.fill([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ([x, y]) => at(x, y, z), {flip: true, step});

  // Frieze and cornice.
  g.mat(k.wood); m([.0012, 2.387], [.014, 2.393], [.020, 2.404], [.016, 2.413], [.0145, 2.413], [.0145, 2.427], [.016, 2.427], [.030, 2.432], [.034, 2.440]);
  g.mat('firstCeiling'); m([.034, 2.440], [.055, 2.458], [.095, 2.480], [.150, 2.492], [.215, 2.4965]); m([.215, 2.4925], [.232, 2.4925], [.236, 2.4985], [.25, TOP]);
  if (fine) { run(g, 'dash', ring(0), [.0015, 2.279], [.0015, 2.287], O); run(g, 'dash', ring(0), [.0165, 2.414], [.0165, 2.426], O); g.mat(dark); g.mould([[.0145, 2.3795], [.0145, 2.3885]], ring(0), O); }
  if (!fine) { oval(g, at, [X0, Y0, X1, Y1], m, d, down); }
  else {
    g.mat('firstCeiling'); m([.25, TOP], [.67, TOP]); m([.67, TOP], [.675, 2.492], [.678, 2.489]); m([.708, 2.489], [.735, 2.491], [.775, 2.4965], [.80, 2.4975], [.812, 2.4945], [.82, TOP], [.88, TOP]); m([.95, TOP], [.966, TOP], [.970, 2.490]); m([1.030, 2.490], [1.034, TOP], [1.062, TOP], [1.066, 2.493], [1.080, 2.491], [1.096, 2.493], [1.102, TOP], [1.12, TOP]);
    down(X0 + 1.12, Y0 + 1.12, X1 - 1.12, Y1 - 1.12, TOP); d('leafline', .678, .708, 2.489); d('ribbon', .88, .95, TOP - .001); d('lozenge', .970, 1.030, 2.4895); d('dash', 1.042, 1.054, TOP - .001); thin(.868, .006); thin(1.108, .007);
    g.mat('firstDark'); for (const [x, y] of ring(1.115)) down(x + (x < (X0 + X1) / 2 ? 0 : -.036), y + (y < (Y0 + Y1) / 2 ? 0 : -.036), x + (x < (X0 + X1) / 2 ? .036 : 0), y + (y < (Y0 + Y1) / 2 ? .036 : 0), TOP - .0014, 9);
    // Margin: a bead round each panel, dark points in the corners.
    const pane = (x0, y0, x1, y1) => { g.mat('firstCeiling'); g.mould([[0, TOP], [.003, TOP - .006], [.010, TOP - .007], [.016, TOP]], [[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => at(x, y, 0)), O); g.mat(dark); for (const x of [x0 + .026, x1 - .040]) for (const y of [y0 + .026, y1 - .040]) down(x, y, x + .014, y + .014, TOP - .0014, 9); }, A = .43, B = .625, C = .705;
    for (const [x0, x1] of [[X0 + A, X0 + B], [X0 + C, X1 - C], [X1 - B, X1 - A]]) for (const [y0, y1] of [[Y0 + A, Y0 + B], [Y1 - B, Y1 - A]]) pane(x0, y0, x1, y1); for (const [x0, x1] of [[X0 + A, X0 + B], [X1 - B, X1 - A]]) pane(x0, Y0 + C, x1, Y1 - C);
    // Round the bowl. Travelling clockwise from above, `out` is inwards.
    const c = [(X0 + X1) / 2, (Y0 + Y1) / 2], circle = (r, n = 48) => range(2 * PI, 0, n).slice(0, -1).map(t => at(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), 0)), CO = {closed: true, step: 9};
    g.mat(dark); for (const [r, w] of [[.444, .003], [.402, .009], [.349, .009], [.196, .004]]) g.mould([[0, TOP - .0014], [w, TOP - .0014]], circle(r), CO); run(g, 'ring', circle(.390), [0, 2.4935], [.038, 2.4935], CO); g.mat('firstCeiling'); for (const [a, b] of [[.424, .407], [.337, .325], [.217, .202]]) g.mould([[0, TOP], [.004, 2.493], [a - b - .003, 2.493], [a - b, TOP]], circle(a), CO); g.mould([[0, TOP], [.004, 2.4937]], circle(.394), CO); g.mould([[0, 2.4937], [.004, TOP]], circle(.352), CO);
    const N = 12, rope = range(2 * PI, 0, N * 9).slice(0, -1).map(t => { const r = .437 + .133 * Math.abs(Math.cos(t * N / 2)) ** .75; return at(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), 0); }); run(g, 'rope', rope, [-.017, TOP - .0012], [.017, TOP - .0012], CO);
    // Four vents are in the picture; the after half is taken as a mirror.
    for (const x of [X0 + .53, c[0] + .07, X1 - .53]) for (const y of [Y0 + .52, Y1 - .52]) vent(g, at(x, y, TOP - .0018)); for (const x of [X0 + .53, X1 - .53]) vent(g, at(x, c[1] + .08, TOP - .0018));
  }
  // Lintel and the ceiling of the entry, which is dark in H1728 beside the
  // white walls: read as mahogany in panels.
  g.mat(k.wood); g.box([E, Y0 - .10, at(E, 0, 2.352)[2]], [X1, Y0, at(E, 0, TOP + .03)[2]], {bevel: .004, skip: '+z', step: .3});
  g.mat('mahoganyDark'); down(E, F, X1, Y0 - .10, HALL, .3); const hp = [[E, Y0 - .10], [X1, Y0 - .10], [X1, F], [E, F]].map(([x, y]) => at(x, y, 0)); g.mould([[0, HALL - .055], [.010, HALL - .05], [.022, HALL - .03], [.045, HALL - .012], [.05, HALL]], hp, O);
  for (let i = 0; i < 3; i++) { const p = mix(Y0 - .10, F, i / 3) - .07, q = mix(Y0 - .10, F, (i + 1) / 3) + .07; g.mould([[0, HALL], [.006, HALL - .010], [.020, HALL - .012], [.030, HALL - .004], [.034, HALL]], [[E + .12, p], [X1 - .12, p], [X1 - .12, q], [E + .12, q]].map(([x, y]) => at(x, y, 0)), O); }
}
// B-60, H1726: white, a leaf border near the cove, and a large oval of leaves
// between beads. The oval is read by eye; its steps at the ends are left out.
function oval(g, at, [X0, Y0, X1, Y1], m, d, down) {
  g.mat('firstCeiling'); m([.25, TOP], [.30, TOP], [.305, 2.490]); m([.335, 2.490], [.345, TOP]); down(X0 + .345, Y0 + .345, X1 - .345, Y1 - .345, TOP); d('ring', .305, .335, 2.490); g.mat('firstCeiling');
  const c = [(X0 + X1) / 2, (Y0 + Y1) / 2], path = q => range(2 * PI, 0, 64).slice(0, -1).map(t => at(c[0] + (1.24 - q) * Math.cos(t), c[1] + (1.92 - q) * Math.sin(t), 0)), CO = {closed: true, step: 9};
  g.mould([[0, TOP], [.006, 2.484], [.018, 2.480], [.026, 2.484]], path(0), CO); g.mould([[0, 2.484], [.008, 2.478], [.022, 2.480], [.030, TOP]], path(.066), CO); run(g, 'ring', path(.026), [0, 2.483], [.040, 2.483], CO); g.mat('firstCeiling'); g.mould([[0, TOP], [.004, 2.492], [.016, 2.492], [.020, TOP]], path(.20), CO);
}
function vent(g, p) { const {u, v} = AT.vent, r = .0885, n = 24; g.mat('firstOrn'); const mid = g.vertex(p, [0, 0, -1], [mix(...u, .5), mix(...v, .5)]), q = Array.from({length: n}, (_, i) => { const t = i / n * 2 * PI, c = Math.cos(t), s = Math.sin(t); return g.vertex([p[0] + r * c, p[1] + r * s, p[2]], [0, 0, -1], [mix(...u, .5 + .49 * c), mix(...v, .5 + .49 * s)]); }); q.forEach((a, i) => g.tri(mid, q[(i + 1) % n], a)); }
