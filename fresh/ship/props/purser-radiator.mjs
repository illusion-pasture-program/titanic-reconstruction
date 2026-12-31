// Electric radiator, plated: one of three in the purser's offices (sale of Olympic, November 1935,
// lots 929 to 934: three plated radiators). Drawn as the luminous radiator of the time: a plated
// back that throws the heat forward, four long lamps before it, a guard of rods.
// Axes: wall behind, x into the room, y to the right of who faces it, z up; it stands on the floor.
import {place} from '../core.mjs';
import {range} from '../rooms/stairs-sculpt.mjs';

const N = 'store/nickel-plate', W = .46, H = .56, D = .17, Y = W / 2;

export default {
  name: 'purser-radiator', label: 'Plated electric radiator',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lots of the purser’s offices: three plated radiators; The Shipbuilder 1911: electric heaters in the first-class rooms', status: 'sister', ship: 'Olympic',
  note: 'Plated and three in number: the catalogue. That it had lamps, their count and its size are inferred from makers’ patterns of the time.',
  mount: 'floor', budget: 2800, wear: 1, material: N, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 6, budget: 900}},
  joints: {wire: [.02, Y - .04, .06]}, look: [D, 0, .3], photos: [], moving: {},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 6 : 12; g.step = .4; g.mat(N);
    // Reflector: a hollow sheet, with ends and a rolled frame; feet like small scrolls.
    const arc = range(0, 1, far ? 4 : 10).map(t => [.030 + .070 * (1 - Math.cos((t - .5) * Math.PI)) * .5 + .02 * Math.abs(t - .5), .085 + t * (H - .125)]);
    g.loft(arc.map(([x, z]) => [-Y + .02, 0, Y - .02].map(y => [x, y, z])), {both: true, uv: (i, j) => [i * .05, j * .21]});
    for (const s of [-1, 1]) { const y = s * (Y - .014), ring = [[.012, .070], [D - .030, .070], [D - .020, .090], [D - .040, H - .06], [D - .075, H - .020], [.012, H - .020]]; for (const [v, f] of [[y - .004, true], [y + .004, false]]) g.fill(ring, ([x, z]) => [x, v, z], {flip: !f, step: .5}); g.loft([y - .004, y + .004].map(v => ring.map(([x, z]) => [x, v, z])), {closeU: true, both: true, creaseCol: [0, 1, 2, 3, 4, 5]}); g.tube([[.024, y, .072], [.020, y, .030], [.006, y, .008]], .009, n, {caps: true}); g.tube([[D - .040, y, .072], [D - .026, y, .034], [D - .004, y, .010], [D + .010, y, .018]], t => .010 - .003 * t, n, {caps: true}); }
    g.box([.010, -Y + .010, H - .022], [D - .070, Y - .010, H - .012], {bevel: far ? 0 : .004}); g.box([.010, -Y + .010, .060], [D - .026, Y - .010, .078], {bevel: far ? 0 : .004});
    // Four long lamps of frosted glass on porcelain feet.
    for (let i = 0; i < 4; i++) { const y = (i - 1.5) * .092; g.mat('store/porcelain'); g.at(place(.092, y, .078), () => g.turn([[.022, 0], [.022, .020], [.018, .026]], n)); g.mat('store/glass-obscured'); g.at(place(.092, y, .100), () => g.turn([[.018, 0], [.027, .030], [.028, .180], [.027, .300], [.016, .334], [.0004, .342]], n)); }
    // The guard.
    g.mat(N); for (const z of [.115, .235, .355, .475]) g.tube([[D - .026, -Y + .014, z], [D - .008, 0, z], [D - .026, Y - .014, z]], .0032, far ? 4 : 6); if (!far) for (let i = -2; i <= 2; i++) g.tube([[D - .018, i * .074, .078], [D - .010, i * .074, .30], [D - .066, i * .074, H - .018]], .0026, 5);
    if (!far) { g.mat('store/porcelain'); for (const y of [Y - .05]) g.at(place(.105, y, H - .012), () => g.turn([[.016, 0], [.016, .006], [.006, .008], [.006, .018], [.0004, .020]], 10)); }
  },
};
