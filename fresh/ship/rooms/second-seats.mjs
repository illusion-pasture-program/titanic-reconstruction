// Furniture of the second- and third-class rooms, each piece drawn once.
// Front to +x, foot at z = 0. The plan gives the place and size of most of it.
import {place, mix, range, SB, OLY, fig, pan, hoop, disc, hung, tall} from './second-parts.mjs';
import {hang} from '../pictures.mjs';

const TAU = Math.PI * 2;
// --- helpers ------------------------------------------------------------------
// Rounded rectangle, anticlockwise.
export const rr = (x0, y0, x1, y1, r, n = 4) => [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]].flatMap(([x, y, q]) => range(0, 1, n).map(t => [x + r * Math.cos((q + t) * Math.PI / 2), y + r * Math.sin((q + t) * Math.PI / 2)]));
const shrink = (ring, k, by) => { const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]); return ring.map(p => { const v = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(...v) || 1, q = Math.max(0, 1 - by / l) * k; return [c[0] + v[0] * q, c[1] + v[1] * q]; }); };
// Slab with an eased edge.
export function slab(g, ring, z0, z1, e = .008) {
  const at = (r, z) => r.map(p => [p[0], p[1], z]), i = shrink(ring, 1, e);
  g.loft([at(shrink(ring, 0, 0), z0), at(i, z0)], {closeU: true}); // the underside: without it one looked through from below
  g.loft([at(i, z0), at(ring, z0 + e), at(ring, z1 - e), at(i, z1), at(shrink(ring, .5, 0), z1), at(shrink(ring, 0, 0), z1)], {closeU: true, creaseRow: [1, 2, 3], uv: (a, b) => a > 2 ? [[i, shrink(ring, .5, 0), shrink(ring, 0, 0)][a - 3][b % ring.length][1], [i, shrink(ring, .5, 0), shrink(ring, 0, 0)][a - 3][b % ring.length][0]] : [a * .02, b * .05]});
}
export function cushion(g, ring, z0, z1, puff = .02) {
  const at = (k, by, z) => shrink(ring, k, by).map(p => [p[0], p[1], z]), h = z1 - z0;
  const rows = [at(1, .012, z0), at(1, 0, z0 + h * .3), at(1, 0, z0 + h * .7), at(1, .010, z1 - .004), at(1, .035, z1 + puff * .35), at(.55, 0, z1 + puff * .9), at(0, 0, z1 + puff)];
  g.loft(rows, {closeU: true, uv: (i, j) => i < 3 ? [j * .04, i * .04] : [rows[i][j % ring.length][1], rows[i][j % ring.length][0]]});
}
export function leg(g, x, y, z0, z1, r, {n = 9, square = .22} = {}) {
  const h = z1 - z0, q = t => z0 + h * t;
  g.at(place(x, y, 0), () => g.turn([[r * .5, z0], [r * .75, q(.03)], [r * .75, q(.07)], [r * .5, q(.10)], [r * .72, q(.14)], [r * 1.0, q(.45)], [r * 1.05, q(.60)], [r * .62, q(.68)], [r * 1.15, q(.72)], [r * .7, q(.76)], [r * .9, q(1 - square)]], n));
  g.box([x - r, y - r, q(1 - square)], [x + r, y + r, z1], {skip: '+z'});
}
// Rail with a flat section swept round a path in plan.
export function rail(g, path, w, h, {r = .006} = {}) {
  const o = [[-w / 2 + r, -h / 2], [w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r]];
  const n = path.length, rows = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return o.map(([u, v]) => [p[0] + s[0] * u, p[1] + s[1] * u, p[2] + v]); });
  g.loft(rows, {closeU: true, flip: true, creaseCol: [0, 1, 2, 3, 4, 5, 6, 7]});
  for (const [k, s] of [[0, 1], [n - 1, -1]]) { const c = rows[k], m = c.reduce((a, p) => [a[0] + p[0] / 8, a[1] + p[1] / 8, a[2] + p[2] / 8], [0, 0, 0]), q = path[k ? n - 2 : 1], l = Math.hypot(...m.map((v, i) => v - q[i])), N = m.map((v, i) => (v - q[i]) / l), C = g.vertex(m, N, [0, 0]), V = c.map((p, i) => g.vertex(p, N, [.01 * i, .01])); V.forEach((a, i) => s < 0 ? g.tri(C, V[(i + 1) % 8], a) : g.tri(C, a, V[(i + 1) % 8])); }
}
// Upholstered back that runs round into the arms. U-shaped plan.
function tubShell(g, {w, d, hb, ha, z = .30, seat = .43, t = .06, cloth, wood, nails, squareBack = 0, rake = .10}) {
  const R = w / 2 - .005, N = 26, L = d - R, len = L * 2 + Math.PI * R;
  const at = u => { const s = u * len; if (s < L) return [[d / 2 - s, R], [0, 1]]; if (s > len - L) return [[d / 2 - (len - s), -R], [0, -1]]; const q = (s - L) / R; return [[d / 2 - L - R * Math.sin(q), R * Math.cos(q)], [-Math.sin(q), Math.cos(q)]]; };
  const H = u => { const k = Math.sin(Math.PI * Math.min(1, Math.max(0, (u - .16) / .68))) ** (1.1 - squareBack); return mix(ha, hb, k); };
  const rows = range(0, 1, N).map(u => {
    const [p, n] = at(u), h = H(u), lean = (h - seat) * rake * Math.max(0, -n[0]);
    const q = (o, z, l = 0) => [p[0] - n[0] * o + n[0] * l * -1 * -1, p[1] - n[1] * o + n[1] * l, z];
    return [q(t, seat - .03), q(t + .004, mix(seat, h, .5), lean * .5), q(t, h - .035, lean), q(t * .82, h - .010, lean), q(t * .5, h, lean), q(t * .15, h - .012, lean), q(0, h - .04, lean), q(0, mix(z, h, .45), lean * .4), q(0, z)];
  });
  g.mat(cloth);
  g.loft(rows, {uv: (i, j) => [i / N * len, [0, .2, .42, .45, .48, .51, .54, .8, 1.05][j]]});
  // Arm fronts.
  for (const k of [0, N]) {
    const r = rows[k], c = [d / 2, (r[0][1] + r[8][1]) / 2, mix(z, ha, .5)], C = g.vertex(c, [1, 0, 0], [0, 0]), V = r.map(p => g.vertex(p, [1, 0, 0], [p[1], p[2]]));
    for (let j = 0; j < 8; j++) k ? g.tri(C, V[j], V[j + 1]) : g.tri(C, V[j + 1], V[j]);
    k ? g.tri(C, V[8], V[0]) : g.tri(C, V[0], V[8]);
  }
  g.mat(wood);
  // Seat rail and show-wood at the foot of the back.
  rail(g, range(0, 1, 18).map(u => { const [p, n] = at(u); return [p[0] - n[0] * .012, p[1] - n[1] * .012, z - .012]; }), .035, .05);
  g.box([d / 2 - .035, -R, z - .037], [d / 2 + .004, R, z + .045], {bevel: .006});
  if (nails) { g.mat('brass'); for (const u of range(.012, .988, 40)) { const [p, n] = at(u); g.box([p[0] + n[0] * .003 - .004, p[1] + n[1] * .003 - .004, z + .018], [p[0] + n[0] * .003 + .004, p[1] + n[1] * .003 + .004, z + .026], {}); } }
  g.mat(cloth);
  cushion(g, [[d / 2 + .012, R - t * .7], ...range(0, 1, 10).map(q => [d / 2 - L - (R - t) * Math.sin(q * Math.PI), (R - t) * Math.cos(q * Math.PI)]), [d / 2 + .012, -R + t * .7]].map(p => p), z + .03, seat, .025);
  g.mat(wood);
  for (const s of [-1, 1]) { leg(g, d / 2 - .03, s * (R - .03), 0, z - .01, .021); leg(g, -d / 2 + .075, s * (R - .12), 0, z - .01, .019); }
}

const lathe = (g, x, y, p, n = 12) => g.at(place(x, y, 0), () => g.turn(p, n));
// A cloth over a table top, hanging `drop` in soft folds. One face only: the build gives a
// placed thing its light by the way its faces look, so an inner face, which sees the dark
// under the table, took half the light off the outside of the cloth and turned it olive.
export function clothOn(g, w, l, top, drop) {
  const ring = rr(-w / 2, -l / 2, w / 2, l / 2, .05, 3), dense = [];
  g.quad([-w / 2 + .012, -l / 2 + .012, top], [w - .024, 0, 0], [0, l - .024, 0], {step: .32});
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .11)); for (let k = 0; k < n; k++) dense.push([mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); });
  const row = (z, a, o) => dense.map((p, i) => { const v = [p[0] / (w / 2), p[1] / (l / 2)], e = Math.abs(v[0]) > Math.abs(v[1]) ? [Math.sign(v[0]), 0] : [0, Math.sign(v[1])], k = o + a * Math.sin(i * 2.1 + .6 * Math.sin(i * .37)); return [p[0] + e[0] * k, p[1] + e[1] * k, z]; });
  g.loft([row(top - drop, .009, .010), row(top - drop / 2, .005, .007), row(top - .004, 0, -.002), row(top, 0, -.014)], {closeU: true});
}
const plate = (g, x, y, z, r) => lathe(g, x, y, [[r * .55, z], [r * .62, z + .006], [r, z + .017], [r * .985, z + .020], [r * .64, z + .010], [0, z + .010]], 14);
const glassAt = (g, x, y, z, h = .13, r = .028) => lathe(g, x, y, [[r * .95, z], [r * .9, z + .003], [.004, z + .008], [.004, z + h * .42], [r * .8, z + h * .55], [r, z + h * .78], [r * .85, z + h], [r * .80, z + h], [r * .9, z + h * .78], [0, z + h * .5]], 9);

export function kinds(s) {
  const D = {evidence: `${fig(113)}, second-class dining saloon`, ...OLY, solid: true};

  s.kind('second/swivel', {...D, solid: false, material: 'secondOakDark', note: 'Horseshoe rail, raised carved crest, pierced splats and padded seat from Fig. 113. Foot plate partly hidden there and inferred.'}, g => {
    tall(g); g.turn([[.155, 0], [.155, .012], [.12, .022], [.06, .032], [.042, .06], [.036, .16], [.052, .19], [.036, .22], [.036, .33], [.07, .36], [.12, .385], [.12, .40]], 14);
    const seat = range(0, TAU, 18).slice(0, -1).map(a => [.205 * Math.cos(a) + .01, .205 * Math.sin(a)]);
    slab(g, seat, .395, .435, .008);
    g.mat('secondHide'); cushion(g, seat.map(p => [p[0] * .93, p[1] * .93]), .43, .455, .018);
    g.mat('secondOakDark');
    const R = .222, at = (a, r = R) => [r * Math.cos(a) - .005, r * Math.sin(a)];
    const top = a => .665 + .01 * Math.cos(a);
    rail(g, range(.95, TAU - .95, 20).map(a => [...at(a), top(a)]), .042, .028);
    // Crest with a shell in its middle.
    const cr = range(2.15, TAU - 2.15, 16), H = a => { const k = Math.cos((a - Math.PI) / .99 * Math.PI / 2); return .08 + .125 * Math.max(0, k) ** 1.4 + .018 * Math.cos((a - Math.PI) * 9); };
    g.loft(cr.map(a => [[...at(a, R - .012), .675], [...at(a, R - .004), .675 + H(a)], [...at(a, R + .012), .675 + H(a)], [...at(a, R + .016), .675]]), {creaseCol: [1, 2]});
    for (const k of range(-3, 3, 6)) { const a = Math.PI + k * .085; g.tube([[...at(Math.PI + k * .025, R - .014), .75], [...at(a, R - .018), .80], [...at(a, R - .012), .845]], t => .004 + .006 * Math.sin(Math.min(1, t + .15) * Math.PI * .8), 5); }
    // Splats and arm posts.
    for (const a of [1.12, 1.95, 2.5, Math.PI, TAU - 2.5, TAU - 1.95, TAU - 1.12]) {
      const mid = Math.abs(a - Math.PI) < .1;
      // Flat splats that widen upward, and broad shaped arm supports.
      if (!mid) {
        const arm = a < 1.3 || a > TAU - 1.3, S = arm ? [[.40, .05, .02], [.46, .036, .0], [.54, .026, -.014], [.61, .034, -.004], [.662, .06, .01]] : [[.42, .018, 0], [.50, .017, 0], [.60, .024, 0], [.665, .032, 0]];
        g.at(place(0, 0, 0, a), () => { const f = R - .004; g.loft(S.map(([z, w, o]) => [[f - .022 + o, -w, z], [f + o, -w, z], [f + o, w, z], [f - .022 + o, w, z]]), {closeU: true, creaseCol: [0, 1, 2, 3]}); });
        continue;
      }
      for (const u of [-1, 1]) g.loft([.43, .50, .56, .62, .66].map((z, i) => { const o = [.018, .034, .014, .036, .022][i]; return [[...at(a, R - .02 - i * 0), z], [...at(a, R - .032), z]].map((p, j) => [p[0] + (j ? .012 : 0), u * (o + (j ? .012 : -.012)), z]); }), {flip: u < 0});
    }
  });

  // Tables by the length on the plan. Cloth to a little above the seats.
  for (const [id, l] of [['5', 3.185], ['6', 3.822], ['7', 4.459], ['8', 5.096], ['10', 6.37], ['Head', 3.822]]) s.kind(`second/table${id}`, {...D, material: 'linen', note: 'Pedestals under the cloth are inferred.'}, g => {
    const w = .878, ring = rr(-w / 2, -l / 2, w / 2, l / 2, .05, 3), top = .748;
    g.quad([-w / 2 + .012, -l / 2 + .012, top], [w - .024, 0, 0], [0, l - .024, 0], {step: .32});
    // Cloth hangs in soft folds.
    const dense = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .075)); for (let k = 0; k < n; k++) dense.push([mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); });
    const row = (z, a, o) => dense.map((p, i) => { const v = [p[0] / (w / 2), p[1] / (l / 2)], e = Math.abs(v[0]) > Math.abs(v[1]) ? [Math.sign(v[0]), 0] : [0, Math.sign(v[1])], k = o + a * Math.sin(i * 2.1 + .6 * Math.sin(i * .37)); return [p[0] + e[0] * k, p[1] + e[1] * k, z]; });
    g.loft([row(top - .235, .010, .012), row(top - .12, .006, .008), row(top - .02, .001, .003), row(top - .004, 0, -.002), row(top, 0, -.014)], {closeU: true});
    g.mat('secondOakDark');
    const n = l > 4.6 ? 3 : 2;
    for (let k = 0; k < n; k++) g.at(place(0, mix(-l / 2 + .55, l / 2 - .55, n === 1 ? .5 : k / (n - 1)), 0), () => { g.turn([[.05, .05], [.07, .09], [.045, .16], [.06, .36], [.075, .52], [.045, .62], [.07, .70]], 12); g.box([-.30, -.045, 0], [.30, .045, .06], {bevel: .015}); g.box([-.045, -.2, 0], [.045, .2, .055], {bevel: .012}); });
    g.box([-w / 2 + .02, -l / 2 + .02, .70], [w / 2 - .02, l / 2 - .02, .742], {skip: '+z'}); // the cloth lies on it
  });
  // One place, set for dinner. Front edge of the table at x = 0.
  s.kind('second/cover', {...D, solid: false, material: 'china', note: 'Plate, folded napkin and glasses are visible in Fig. 113. Flatware pattern inferred.'}, g => {
    plate(g, .165, 0, .749, .118);
    g.mat('linen');
    // Napkin folded to two points.
    g.loft([[.052, .760, 0], [.050, .79, 0], [.046, .80, .035], [.040, .80, .085]].map(([r, z, p]) => range(0, 1, 16).map(t => [.165 + r * .62 * Math.cos(t * TAU), r * 1.15 * Math.sin(t * TAU), z + p * Math.abs(Math.sin(t * TAU)) ** 1.3])));
    g.mat('silver');
    for (const [y, l] of [[-.155, .19], [-.178, .18], [.150, .20], [.175, .17]]) { g.box([.075, y - .004, .749], [.075 + l * .6, y + .004, .753], {}); g.box([.075 + l * .6, y - .010, .749], [.075 + l, y + .010, .754], {}); }
    g.mat('glass'); glassAt(g, .325, .135, .749, .145); glassAt(g, .335, .070, .749, .115, .025);
  });
  s.kind('second/cruet', {...D, solid: false, material: 'silver'}, g => {
    g.turn([[.075, .749], [.078, .757], [.07, .762], [0, .762]], 12); g.tube([[0, 0, .76], [0, 0, .93]], .004, 5);
    g.tube(range(0, 1, 10).map(t => [0, .018 * Math.cos(t * TAU), .945 + .018 * Math.sin(t * TAU)]), .003, 4);
    for (const a of range(0, TAU, 4).slice(0, -1)) { g.mat('glass'); lathe(g, .042 * Math.cos(a), .042 * Math.sin(a), [[.017, .763], [.019, .80], [.017, .82], [.007, .84], [.007, .865]], 7); g.mat('silver'); lathe(g, .042 * Math.cos(a), .042 * Math.sin(a), [[.009, .864], [.009, .872], [0, .884]], 6); }
  });
  // The small vases of flowers of Fig. 113 are prop/vase-flowers, set down by second.mjs.

  // --- library ------------------------------------------------------------------
  const L = {evidence: `${fig(115)}, second-class library`, ...OLY, solid: true};
  s.kind('second/shade', {evidence: 'Stands for the bulk of a chair or table while the light is worked out', status: 'inferred', material: 'secondOakDark', solid: true, note: 'Nothing to see: two specks that mark a unit block.'}, g => { g.quad([-.5, -.5, 0], [.0004, 0, 0], [0, .0004, 0]); g.quad([.4996, .4996, 1], [.0004, 0, 0], [0, .0004, 0]); });
  s.kind('second/tub', {...L, solid: false, material: 'secondTrellis', note: 'Flat-topped wrapped back, trellis cover and turned legs that run up to the arms, from Fig. 115.'}, g => {
    tall(g); tubShell(g, {w: .57, d: .55, hb: .96, ha: .655, cloth: 'secondTrellis', wood: 'secondMahogany', squareBack: .72, rake: .17});
    g.mat('secondMahogany'); for (const y of [-1, 1]) g.at(place(.55 / 2 + .004, y * .248, 0), () => g.turn([[.020, .26], [.024, .30], [.024, .34], [.016, .36], [.022, .42], [.026, .50], [.018, .56], [.024, .58], [.024, .60], [.012, .625], [0, .63]], 8));
  });
  s.kind('second/tea', {...L, material: 'secondMahogany', note: 'Round tops on turned legs are visible in Fig. 115. The shelf is inferred.'}, g => {
    slab(g, range(0, TAU, 28).slice(0, -1).map(a => [.34 * Math.cos(a), .34 * Math.sin(a)]), .705, .73, .008);
    g.turn([[.27, .64], [.275, .645], [.275, .70], [.29, .707]], 24);
    for (const a of [.785, .785 + Math.PI / 2]) g.at(place(0, 0, 0, a), () => g.box([-.27, -.012, .645], [.27, .012, .706], {})); // rails from leg to leg
    for (const a of range(0, TAU, 4).slice(0, -1)) leg(g, .20 * Math.cos(a + .785), .20 * Math.sin(a + .785), 0, .66, .022);
    slab(g, range(0, TAU, 20).slice(0, -1).map(a => [.19 * Math.cos(a), .19 * Math.sin(a)]), .20, .22, .005);
  });
  s.kind('second/square', {...L, material: 'secondMahogany', note: 'Size from the plan. Legs match the round tables.'}, g => {
    slab(g, rr(-.35, -.35, .35, .35, .03, 2), .715, .74, .008);
    g.box([-.29, -.29, .635], [.29, .29, .715], {bevel: .008, skip: '+z'});
    for (const x of [-1, 1]) for (const y of [-1, 1]) { leg(g, x * .265, y * .265, 0, .66, .024); g.box([x * .20 - .003, y * .294 - .003, .66], [x * .20 + .003, y * .294 + .003, .69], {}); }
  });
  s.kind('second/writing', {...L, material: 'secondMahogany', note: 'Writing tables: Shipbuilder, p. 99, and the plan. Pigeon-hole back inferred.'}, g => {
    const w = 1.51, d = .66;
    slab(g, rr(-d / 2, -w / 2, d / 2, w / 2, .02, 1), .72, .75, .007);
    g.box([-d / 2 + .03, -w / 2 + .03, .60], [d / 2 - .03, w / 2 - .03, .72], {bevel: .006, skip: '+z'});
    for (const y of [-1, 0, 1]) { g.at(place(d / 2 - .03, y * .47, 0, -Math.PI / 2), () => pan(g, -.2, .625, .2, .70, {wood: 'secondMahogany', flat: true})); g.mat('brass'); g.box([d / 2 - .025, y * .47 - .03, .655], [d / 2 - .005, y * .47 + .03, .667], {bevel: .003}); }
    g.mat('secondMahogany');
    for (const x of [-1, 1]) for (const y of [-1, 1]) leg(g, x * (d / 2 - .06), y * (w / 2 - .06), 0, .62, .026);
    // Back with pigeon holes and a gallery.
    for (const y of range(-w / 2 + .03, w / 2 - .05, 7)) g.box([-d / 2 + .01, y, .75], [-d / 2 + .20, y + .012, 1.06], {});
    g.box([-d / 2 + .005, -w / 2 + .03, .75], [-d / 2 + .012, w / 2 - .038, 1.06], {});
    for (const z of [.90, 1.055]) g.box([-d / 2 + .005, -w / 2 + .02, z], [-d / 2 + .215, w / 2 - .028, z + .014], {bevel: .003});
    g.mat('secondMorocco'); g.quad([-d / 2 + .24, -w / 2 + .08, .7515], [d - .30, 0, 0], [0, w - .16, 0]);
    g.mat('linen'); for (const y of [-.55, -.25, .10, .52]) { g.box([-d / 2 + .05, y, .765], [-d / 2 + .16, y + .13, .80 + Math.abs(y) * .1], {}); }
    g.box([-.05, -.38, .752], [.17, -.22, .754], {}); g.box([-.03, .26, .752], [.19, .41, .754], {});
    g.mat('glass'); g.box([-.08, -.03, .752], [-.03, .03, .79], {bevel: .006}); g.mat('brass'); lathe(g, -.055, 0, [[.014, .79], [.014, .80], [0, .806]], 8);
  });
  s.kind('second/books', {...L, material: 'secondMahogany', note: 'Glazed fronts with small panes over a panelled base, from Fig. 115. One plan bay.'}, g => {
    const w = 1.555, X = .19, h = 2.27;
    // Front follows a slight bow, one bay to each plan rectangle.
    g.box([-.21, -w / 2, 0], [X + .03, w / 2, .10], {bevel: .006, skip: '-z'});
    g.box([-.21, -w / 2, .10], [X, w / 2, .86], {skip: '+z-z-x', grain: 2});
    g.box([-.21, -w / 2 - .0, .86], [X + .03, w / 2, .90], {bevel: .008});
    g.at(place(X, 0, 0, -Math.PI / 2), () => { for (const k of [-1, 1]) pan(g, k * w / 4 - w / 4 + .06, .16, k * w / 4 + w / 4 - .06, .80, {wood: 'secondMahogany', raise: .014}); });
    g.box([-.21, -w / 2, .90], [-.19, w / 2, h - .15], {grain: 2}); for (const y of [-1, 1]) g.box([-.19, y * w / 2 - (y > 0 ? .03 : 0), .90], [X - .02, y * w / 2 + (y > 0 ? 0 : .03), h - .15], {});
    g.box([-.21, -w / 2, h - .15], [X, w / 2, h - .06], {});
    g.mould([[0, 0], [.012, .005], [.02, .03], [.045, .045], [.055, .06], [0, .06]], [[X, -w / 2, h - .06], [X, w / 2, h - .06]]); g.quad([-.21, -w / 2, h], [X + .265, 0, 0], [0, w, 0]);
    g.mat('secondBooks');
    g.quad([-.06, -w / 2 + .03, .90], [0, w - .06, 0], [0, 0, h - 1.05], {uv: (s, t) => [s, t]});
    g.mat('secondMahogany'); for (const z of [1.205, 1.515, 1.825]) g.box([-.19, -w / 2 + .03, z - .012], [X - .06, w / 2 - .03, z + .006], {});
    const fx = X - .025, z0 = .905, z1 = h - .155;
    for (let k = 0; k < 2; k++) {
      const a = -w / 2 + .004 + k * w / 2, b = a + w / 2 - .008, f = .045;
      g.box([fx, a, z0], [X, a + f, z1], {bevel: .004}); g.box([fx, b - f, z0], [X, b, z1], {bevel: .004}); g.box([fx, a + f, z0], [X, b - f, z0 + f], {bevel: .004}); g.box([fx, a + f, z1 - f], [X, b - f, z1], {bevel: .004});
      for (const i of [1, 2]) { const y = mix(a + f, b - f, i / 3); g.box([fx + .004, y - .006, z0 + f], [X - .004, y + .006, z1 - f], {}); }
      for (const i of [1, 2, 3, 4]) { const z = mix(z0 + f, z1 - f, i / 5); g.box([fx + .005, a + f, z - .006], [X - .005, b - f, z + .006], {}); }
      g.mat('glass'); g.quad([fx + .012, a + f, z0 + f], [0, b - a - 2 * f, 0], [0, 0, z1 - z0 - 2 * f]); g.mat('brass'); lathe(g, X + .012, k ? a + .022 : b - .022, [[.012, 1.45], [.014, 1.46], [.004, 1.475]], 8); g.mat('secondMahogany');
    }
  });

  // --- smoking room ---------------------------------------------------------------
  const M = {evidence: `${fig(117)}, second-class smoking room`, ...OLY, solid: true};
  s.kind('second/morocco', {...M, solid: false, material: 'secondMorocco', note: 'Tub chairs in plain leather edged with nails, from Fig. 117.'}, g => void tall(g) ?? tubShell(g, {w: .60, d: .58, hb: 1.0, ha: .68, t: .07, cloth: 'secondMorocco', wood: 'secondSmokeOak', nails: true, squareBack: .35, rake: .15}));
  s.kind('second/elbow', {...M, solid: false, material: 'secondSmokeOak', note: 'High back with a shaped crest, scrolled arms and leather panels, from Fig. 117.'}, g => {
    tall(g);
    const w = .56, d = .54;
    for (const y of [-1, 1]) {
      leg(g, d / 2 - .03, y * (w / 2 - .03), 0, .42, .024);
      g.loft([[-.22, 0], [-.21, .40], [-.225, .75], [-.275, 1.14]].map(([x, z]) => [[-.018, -.018], [.018, -.018], [.018, .018], [-.018, .018]].map(([a, b]) => [x + a, y * (w / 2 - .03) + b, z])), {closeU: true, creaseCol: [0, 1, 2, 3]});
      leg(g, d / 2 - .06, y * (w / 2 - .01), .42, .655, .016, {n: 7, square: .1});
      g.tube([[-.235, y * (w / 2 - .02), .70], [-.05, y * (w / 2), .685], [.14, y * (w / 2 + .01), .665], [.24, y * (w / 2 + .012), .665], [.272, y * (w / 2 + .012), .64], [.258, y * (w / 2 + .012), .615], [.236, y * (w / 2 + .012), .625]], t => .021 - .004 * t, 7, {caps: true});
    }
    g.box([-.23, -w / 2 + .03, .35], [d / 2 - .01, w / 2 - .03, .42], {bevel: .006});
    g.tube([[d / 2 - .03, -w / 2 + .03, .16], [d / 2 - .03, w / 2 - .03, .16]], .014, 6); g.box([-.23, -w / 2 + .03, .15], [-.205, w / 2 - .03, .17], {});
    g.mat('secondMorocco'); cushion(g, rr(-.21, -w / 2 + .02, d / 2 + .005, w / 2 - .02, .03, 2), .42, .455, .022);
    g.loft([.50, .52, .75, .98, 1.0].map((z, i) => { const x = -.195 - (z - .5) * .13; return range(-1, 1, 6).map(t => [x + (i === 0 || i === 4 ? 0 : .022 * (1 - t ** 4)), t * (w / 2 - .055), z]); }), {});
    g.mat('secondSmokeOak');
    for (const [z, h] of [[.475, .035], [1.0, .05]]) g.box([-.215 - (z - .4) * .13 - .012, -w / 2 + .03, z], [-.215 - (z - .4) * .13 + .02, w / 2 - .03, z + h], {bevel: .005});
    g.quad([-.262, w / 2 - .05, .5], [0, -w + .1, 0], [-.05, 0, .5]);
    const top = t => 1.14 + .075 * Math.cos(t * Math.PI / 2) ** 2 + .015 * Math.cos(t * 9);
    g.loft(range(-1, 1, 18).map(t => [[-.268, t * (w / 2 - .012), 1.05], [-.262, t * (w / 2 - .012), top(t)], [-.292, t * (w / 2 - .012), top(t)], [-.290, t * (w / 2 - .012), 1.05]]), {flip: true, creaseCol: [1, 2]});
    for (const k of range(-3, 3, 6)) g.tube([[-.262, k * .012, 1.08], [-.258, k * .024, 1.12], [-.256, k * .030, 1.165]], t => .003 + .006 * t, 5);
  });
  s.kind('second/smokeTable', {...M, material: 'secondSmokeOak', note: 'Small square tables with carafes, from Fig. 117. Match stand inferred.'}, g => {
    slab(g, rr(-.34, -.34, .34, .34, .025, 2), .715, .74, .007); g.box([-.285, -.285, .63], [.285, .285, .715], {bevel: .006, skip: '+z'});
    for (const x of [-1, 1]) for (const y of [-1, 1]) leg(g, x * .255, y * .255, 0, .65, .024);
    g.box([-.255, -.012, .15], [.255, .012, .175], {}); for (const x of [-1, 1]) g.box([x * .255 - .012, -.255, .15], [x * .255 + .012, .255, .175], {});
    g.mat('secondMorocco'); g.quad([-.29, -.29, .7415], [.58, 0, 0], [0, .58, 0]);
    g.mat('glass'); lathe(g, .02, .03, [[.05, .742], [.055, .76], [.05, .81], [.018, .85], [.014, .90], [.022, .925]], 10); glassAt(g, -.10, .07, .742, .10, .03); glassAt(g, .12, -.05, .742, .10, .03);
    g.mat('china'); lathe(g, -.06, -.10, [[.04, .742], [.055, .752], [.058, .775], [.05, .775], [.04, .755], [0, .752]], 12);
  });
  s.kind('second/sofa', {...M, material: 'secondMorocco', note: 'Sofa against the wall in Fig. 117. Length from the plan.'}, g => {
    const w = 1.92, d = .61;
    g.mat('secondSmokeOak'); g.box([-d / 2 + .03, -w / 2 + .03, .24], [d / 2 - .02, w / 2 - .03, .32], {bevel: .008});
    for (const y of [-1, 0, 1]) for (const x of [-1, 1]) leg(g, x * (d / 2 - .05), y * (w / 2 - .06), 0, .26, .026, {square: .3});
    g.mat('secondMorocco');
    for (const k of [-1, 0, 1]) cushion(g, rr(-d / 2 + .09, k * (w - .17) / 3 - (w - .17) / 6 + .003, d / 2 - .005, k * (w - .17) / 3 + (w - .17) / 6 - .003, .03, 2), .32, .44, .022);
    const back = range(-w / 2 + .02, w / 2 - .02, 20), top = y => .93 + .045 * Math.cos(y / w * Math.PI) ** 2;
    g.loft(back.map(y => [[-d / 2 + .16, y, .42], [-d / 2 + .135, y, .62], [-d / 2 + .10, y, top(y) - .05], [-d / 2 + .06, y, top(y)], [-d / 2 + .015, y, top(y) - .02], [-d / 2, y, top(y) - .07], [-d / 2 + .02, y, .30]]), {flip: true});
    for (const e of [-1, 1]) g.at(place(0, e * (w / 2 - .05), 0), () => { g.loft([[-d / 2 + .02], [d / 2 - .06], [d / 2 - .02]].map(([x], i) => range(-.2, Math.PI + .2, 8).map(q => [x, .05 * Math.cos(q) * (i === 2 ? .7 : 1), .62 + .05 * Math.sin(q)])), {flip: false}); g.box([-d / 2 + .02, -.035, .32], [d / 2 - .04, .035, .62], {bevel: .01}); g.mat('secondSmokeOak'); g.at(place(d / 2 - .022, 0, .62, 0, {tilt: Math.PI / 2}), () => g.turn([[.045, 0], [.045, .010], [.03, .016], [.02, .012], [0, .02]], 14)); g.box([d / 2 - .045, -.03, .30], [d / 2 - .02, .03, .59], {bevel: .006}); g.mat('secondMorocco'); });
  });

  // --- third class: chairs, tables and benches are in second-third.mjs --------------
  const G = {evidence: `${fig(119)}, third-class general room`, ...OLY, solid: true};
  s.kind('second/cane', {...G, solid: false, material: 'secondTeak', note: 'Single chairs in Fig. 119 match those of the dining saloon in outline.'}, g => {
    tall(g);
    slab(g, rr(-.19, -.20, .20, .20, .05, 3), .43, .456, .007);
    for (const y of [-1, 1]) { leg(g, .165, y * .165, 0, .435, .019, {n: 8}); g.tube([[-.20, y * .165, 0], [-.18, y * .165, .43], [-.20, y * .175, .70], [-.25, y * .18, .90]], .016, 7, {caps: true}); g.tube([[.165, y * .165, .16], [-.19, y * .165, .16]], .009, 5); }
    g.tube([[0, -.165, .16], [0, .165, .16]], .009, 5);
    g.loft(range(-1, 1, 12).map(t => { const h = .10 + .035 * Math.cos(t * Math.PI / 2), x = -.235 - .028 * (1 - t * t); return [[x + .010, t * .195, .80], [x - .002, t * .195, .80 + h], [x - .02, t * .195, .80 + h], [x - .010, t * .195, .80]]; }), {flip: true, creaseCol: [1, 2]});
    for (const y of range(-.12, .12, 4)) g.tube([[-.175, y, .455], [-.20, y, .62], [-.248, y, .81]], .008, 5);
  });

  // --- lights ----------------------------------------------------------------------
  s.kind('second/lantern', {evidence: 'Greenwich RMG 20499, second-class dining saloon', ...OLY, material: 'store/brass-satin', note: 'Pear of cut glass in a collar of turned-out metal leaves, on a short neck and a round rose. .25 from the ceiling, .13 through. The metal is inferred: it reads lighter than the oak.'}, g => {
    hung(g); g.turn([[.052, -.074], [.056, -.066], [.046, -.056], [.022, -.044], [.018, -.030], [.026, -.020], [.054, -.012], [.060, 0]], 16);
    for (let i = 0; i < 8; i++) g.at(place(0, 0, 0, i / 8 * TAU), () => g.loft([[.050, -.066, .016], [.064, -.082, .024], [.071, -.102, .020], [.080, -.112, .009], [.084, -.108, .001]].map(([x, z, w]) => [[x - .005, -w, z], [x, 0, z], [x - .005, w, z]]), {both: true}));
    // The cutting: facets set round in rings, each ring half a step on.
    g.mat('secondGlobe'); const ring = (k, z, turn) => range(0, 11, 11).map(i => { const a = (i + turn) / 12 * TAU; return [k * Math.cos(a), k * Math.sin(a), z]; });
    g.loft([[.050, -.072], [.061, -.100], [.066, -.130], [.063, -.160], [.053, -.190], [.036, -.218], [.017, -.238], [.001, -.250]].map(([k, z], i) => ring(k, z, i % 2 / 2)), {closeU: true, creaseRow: range(1, 6, 5)});
  });
  s.kind('second/bowl', {evidence: `${fig(117)} and ${fig(112)}`, ...OLY, material: 'brass', note: 'Small bowls close to the ceiling between the beams.'}, g => {
    hung(g); g.turn([[.098, -.028],[.112, -.024], [.118, -.012], [.112, 0]], 22); g.mat('secondGlobe'); g.turn([[0, -.098], [.035, -.094], [.072, -.074], [.093, -.045], [.099, -.024]], 20);
    g.mat('brass'); g.turn([[0, -.112], [.007, -.106], [.012, -.098], [.006, -.092]], 8);
  });
  s.kind('second/bulb', {evidence: 'Harland & Wolff H1601 and H1602; sale catalogue of Olympic 1935, lot 3820: 78 electric ceiling lamps and roses', ...OLY, material: 'white', note: 'White rose in two steps, .13 across, and a bare round globe of .083 under it.'}, g => {
    hung(g); g.turn([[.020, -.066], [.036, -.064], [.042, -.054], [.040, -.040], [.054, -.034], [.058, -.024], [.054, -.016], [.064, -.010], [.066, 0]], 20);
    g.mat('secondGlobe'); g.turn([[0, -.145], [.016, -.142], [.030, -.132], [.039, -.117], [.0415, -.103], [.038, -.087], [.028, -.073], [.018, -.066]], 16);
  });
  s.kind('second/bulkhead', {evidence: `${fig(118)}, third-class dining saloon`, ...OLY, material: 'galvanised', note: 'Plain fitting between the beams. Guard inferred.'}, g => {
    hung(g); g.turn([[.075, -.03],[.082, -.026], [.085, -.004], [.09, 0]], 16); g.mat('secondGlobe'); g.turn([[0, -.115], [.028, -.110], [.050, -.09], [.062, -.055], [.064, -.028]], 14);
    g.mat('galvanised'); for (const a of [0, Math.PI / 2]) g.tube(range(0, Math.PI, 9).map(q => [.072 * Math.cos(q) * Math.cos(a), .072 * Math.cos(q) * Math.sin(a), -.028 - .096 * Math.sin(q)]), .0028, 4);
    g.tube(range(0, TAU, 16).map(q => [.058 * Math.cos(q), .058 * Math.sin(q), -.088]), .0026, 4);
  });

  // --- larger single pieces ----------------------------------------------------------
  const piano = (name, wood, field, evidence, note) => s.kind(name, {evidence, status: 'inferred', solid: true, material: wood, note}, g => {
    const w = 1.48, h = 1.27, d = .62, X = d / 2;
    g.box([-X, -w / 2, 0], [-X + .32, w / 2, h - .03], {step: .5, grain: 2}); g.box([-X - .01, -w / 2 - .02, h - .03], [-X + .35, w / 2 + .02, h], {bevel: .008});
    g.box([-X + .32, -w / 2, .60], [X - .03, w / 2, .68], {bevel: .006}); g.box([-X + .3, -w / 2, 0], [X - .04, w / 2, .09], {bevel: .01});
    for (const e of [-1, 1]) { g.box([-X + .32, e * w / 2 - (e > 0 ? .05 : 0), .68], [X - .03, e * w / 2 + (e > 0 ? 0 : .05), .765], {bevel: .01}); leg(g, X - .08, e * (w / 2 - .05), .09, .60, .032); }
    g.at(place(-X + .32, 0, 0, -Math.PI / 2), () => { for (const [a, b] of [[-w / 2 + .04, -.24], [-.20, .20], [.24, w / 2 - .04]]) pan(g, a, .84, b, h - .08, {wood, field, raise: .008}); for (const [a, b] of [[-w / 2 + .05, -.03], [.03, w / 2 - .05]]) pan(g, a, .14, b, .56, {wood, field}); });
    g.mat('china'); g.box([-X + .40, -w / 2 + .10, .685], [X - .045, w / 2 - .10, .703], {step: 1});
    g.mat('dark'); for (let k = 0; k < 52; k++) { const y = -w / 2 + .10 + (w - .2) * k / 52; g.box([-X + .40, y - .0008, .703], [X - .045, y + .0008, .7036], {step: 1}); if ([0, 1, 3, 4, 5].includes(k % 7) && k) g.box([-X + .40, y - .006, .703], [X - .10, y + .006, .714], {step: 1, skip: '-z'}); }
    g.mat(wood); g.box([-X + .33, -.32, .80], [-X + .36, .32, .82], {}); g.mat('linen'); g.at(place(-X + .345, 0, .82, 0, {tilt: -.12}), () => { g.quad([0, -.22, 0], [0, .22, 0], [0, 0, .29]); g.quad([0, .003, 0], [0, .22, 0], [0, 0, .29]); });
    g.mat('brass'); for (const e of [-1, 1]) { g.tube([[-X + .32, e * .52, .98], [-X + .42, e * .52, .965], [-X + .44, e * .52, 1.0]], .006, 6); g.at(place(-X + .44, e * .52, 1.0), () => g.turn([[.012, 0], [.032, .006], [.012, .012], [.012, .03]], 10)); for (const y of [-.09, .09]) if (e > 0) g.box([-X + .33, y - .02, .06], [-X + .43, y + .02, .075], {bevel: .004}); }
    // Stool.
    g.mat(wood); g.at(place(X + .30, 0, 0), () => { g.turn([[.02, .30], [.035, .33], [.035, .42], [.15, .44]], 12); for (const a of range(0, TAU, 3).slice(0, -1)) g.tube([[.02 * Math.cos(a), .02 * Math.sin(a), .34], [.10 * Math.cos(a), .10 * Math.sin(a), .22], [.17 * Math.cos(a), .17 * Math.sin(a), .02], [.20 * Math.cos(a), .20 * Math.sin(a), .015]], .016, 7, {caps: true}); slab(g, range(0, TAU, 18).slice(0, -1).map(a => [.17 * Math.cos(a), .17 * Math.sin(a)]), .44, .465); g.mat('secondHide'); cushion(g, range(0, TAU, 18).slice(0, -1).map(a => [.155 * Math.cos(a), .155 * Math.sin(a)]), .465, .50, .015); });
  });
  piano('second/pianoOak', 'secondOak', 'secondOakField', `${SB}, p. 95: a piano stood in the second-class dining saloon`, 'No picture shows its case. Upright form, size and place inferred.');
  piano('second/pianoWalnut', 'secondTable', 'secondTeak', `${SB}, p. 101: a piano stood in the third-class general room`, 'No picture shows its case. Upright form, size and place inferred.');

  s.kind('second/sideboard', {evidence: `${SB}, p. 95: sideboard in the second-class dining saloon`, status: 'inferred', solid: true, material: 'secondOak', note: 'The book names it. Form follows the panelling of Fig. 114.'}, g => {
    const w = 2.3, d = .56, X = d / 2, O = {wood: 'secondOak', field: 'secondOakField'};
    g.box([-X, -w / 2, 0], [X - .02, w / 2, .10], {bevel: .008}); g.box([-X, -w / 2 + .01, .10], [X - .04, w / 2 - .01, .90], {step: .5, grain: 2}); g.box([-X, -w / 2 - .02, .90], [X, w / 2 + .02, .94], {bevel: .01});
    g.at(place(X - .04, 0, 0, -Math.PI / 2), () => { for (let k = 0; k < 4; k++) { const a = mix(-w / 2 + .02, w / 2 - .02, k / 4) + .03, b = a + w / 4 - .07; pan(g, a, .72, b, .86, O); pan(g, a, .16, b, .66, {...O, raise: .016}); g.mat('brass'); g.box([(a + b) / 2 - .05, .018, .785], [(a + b) / 2 + .05, .032, .80], {bevel: .004}); g.mat('secondOak'); } });
    // Back with a mirror between colonnettes under a carved head.
    g.box([-X, -w / 2 + .03, .94], [-X + .035, w / 2 - .03, 1.92], {grain: 2}); g.box([-X, -w / 2, 1.92], [-X + .22, w / 2, 1.99], {bevel: .008}); g.mould([[0, 0], [.02, .01], [.03, .04], [.055, .055], [.06, .075], [0, .075]], [[-X + .19, -w / 2, 1.99], [-X + .19, w / 2, 1.99]]); g.quad([-X, -w / 2, 2.065], [.25, 0, 0], [0, w, 0]); g.box([-X, -w / 2, 1.99], [-X + .19, w / 2, 2.064], {skip: '+z'});
    for (const y of [-1, -.42, .42, 1]) g.at(place(-X + .15, y * (w / 2 - .06), 0), () => g.turn([[.035, .94], [.035, .97], [.022, .99], [.03, 1.12], [.024, 1.30], [.024, 1.75], [.032, 1.79], [.022, 1.81], [.036, 1.86], [.036, 1.92]], 12));
    g.mat('mirror'); g.quad([-X + .037, -.42, 1.02], [0, .84, 0], [0, 0, .82]);
    g.at(place(-X + .035, 0, 0, -Math.PI / 2), () => { g.mat('secondOak'); pan(g, -w / 2 + .1, 1.02, -.50, 1.84, O); pan(g, .50, 1.02, w / 2 - .1, 1.84, O); });
    g.mat('secondCarved'); g.quad([-X + .222, -w / 2 + .02, 1.925], [0, w - .04, 0], [0, 0, .06], {uv: (s, t) => [s, t * 4]});
    g.mat('silver'); for (const [y, k] of [[-.85, 1], [-.5, .7], [.55, .8], [.9, 1.1]]) g.at(place(.02, y, 0), () => g.turn([[.05 * k, .94], [.055 * k, .95], [.02 * k, .97], [.075 * k, 1.03], [.085 * k, 1.09], [.05 * k, 1.14], [.02 * k, 1.17], [0, 1.18]], 16));
    g.mat('china'); for (const y of [-.12, .16]) for (let k = 0; k < 6; k++) plate(g, .03, y, .94 + k * .012, .12);
  });

  s.kind('second/wicker', {evidence: `${fig(112)}, second-class entrance`, ...OLY, solid: true, material: 'secondWicker', note: 'White wicker settee with a flat cushion, from Fig. 112. Weave reduced to ribs.'}, g => {
    const w = 1.25, d = .60, R = .10;
    const U = (h, o = 0) => [[d / 2 - .02, w / 2 - o], ...range(0, 1, 4).map(t => [-d / 2 + R - (R - o) * Math.sin(t * Math.PI / 2), w / 2 - R + (R - o) * Math.cos(t * Math.PI / 2)]), ...range(0, 1, 4).map(t => [-d / 2 + R - (R - o) * Math.cos(t * Math.PI / 2), -w / 2 + R - (R - o) * Math.sin(t * Math.PI / 2)]), [d / 2 - .02, -w / 2 + o]].map(p => [p[0], p[1], h]);
    const H = x => mix(.63, .86, Math.max(0, Math.min(1, (d / 2 - .02 - x) / (d * .75))));
    for (const z of range(.40, .80, 8)) g.tube(U(z).map(p => [p[0], p[1], Math.min(p[2], H(p[0]) - .01)]), .008, 5);
    g.tube(U(0).map(p => [p[0], p[1], H(p[0])]), .024, 8, {caps: true});
    for (let i = 0; i <= 44; i++) { const q = U(0), T = i / 44 * (q.length - 1), a = Math.min(q.length - 2, Math.floor(T)), p = [mix(q[a][0], q[a + 1][0], T - a), mix(q[a][1], q[a + 1][1], T - a)]; g.tube([[p[0], p[1], .33], [p[0], p[1], H(p[0])]], .0055, 4); }
    for (const x of [-1, 1]) for (const y of [-1, 0, 1]) g.tube([[x * (d / 2 - .04), y * (w / 2 - .02), 0], [x * (d / 2 - .04), y * (w / 2 - .02), .36]], .017, 7);
    slab(g, rr(-d / 2 + .01, -w / 2 + .01, d / 2, w / 2 - .01, .05, 3), .33, .37); g.box([d / 2 - .03, -w / 2 + .05, .26], [d / 2 - .012, w / 2 - .05, .33], {});
    g.mat('secondSilk'); for (const k of [-1, 1]) cushion(g, rr(-d / 2 + .05, k * .29 - .285, d / 2 - .01, k * .29 + .285, .04, 2), .37, .42, .025);
  });
  s.kind('second/poster', {evidence: `${SB}, p. 101: posters of the companies of the International Mercantile Marine hung in the third-class saloons`, status: 'inferred', material: 'secondTeak', note: 'That there were such bills is documented; these three are invented, painted by Codex and lettered after the manner of the time (crew/art.json).'}, g => {
    // Three bills in one frame, face to +x.
    const w = 1.5, h = 1.0;
    ['emigrants', 'dominion', 'harbour'].forEach((n, i) => hang(g, n, [.012, w * (i / 3 - .5), -h / 2], [0, w / 3, 0], [0, 0, h]));
    g.mat('secondTeak'); g.mould([[0, 0], [0, .024], [-.012, .030], [-.03, .024], [-.034, 0]].map(([a, b]) => [-a, b]).reverse(), [[0, -w / 2, -h / 2], [0, w / 2, -h / 2], [0, w / 2, h / 2], [0, -w / 2, h / 2]], {closed: true, up: [1, 0, 0]});
    for (const k of [-1, 1]) g.box([0, k * w / 6 - .008, -h / 2], [.022, k * w / 6 + .008, h / 2], {});
  });
  s.kind('second/clock', {evidence: `${fig(117)} and ${fig(112)}`, ...OLY, material: 'brass', note: 'Round dial in a moulded case.'}, g => {
    // Face to +y.
    hoop(g, 0, 0, [[.125, .014], [.130, .035], [.145, .042], [.160, .034], [.168, .012], [.170, 0]], 32);
    disc(g, 0, 0, .13, .13, .014, 'china', 32);
    g.mat('dark'); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.at({X: [Math.cos(a), 0, Math.sin(a)], Y: [0, 1, 0], Z: [-Math.sin(a), 0, Math.cos(a)], o: [0, 0, 0], flip: false}, () => g.box([-.004, .0145, .096], [.004, .016, .118], {})); }
    // Its hands move, so they are an object of their own, set down with it: prop/clock-hands.
  });
}
