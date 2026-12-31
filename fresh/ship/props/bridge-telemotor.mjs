// The steering wheel in the wheelhouse on the telemotor of Brown Brothers, Edinburgh.
//
// The wheel turns a pinion, that a large wheel, that a pinion on a rack; the rack carries a
// piston up or down a barrel full of liquid and drives it through two copper pipes to the
// cylinder aft (steering-telemotor), which goes just as far. Train and sources:
// ship/bridge/steer.mjs. Page: crew/props/bridge-telemotor.md.
//
// Its front, +x, is where the helmsman stands. `open`: casing cut on the middle plane, as in the maker's section.
import {place} from '../core.mjs';
import {STROKE} from '../steering/numbers.mjs';
import {A, DIALC, E, floorAt, MITRE, RACK, ROD, SMALL, SPUR, SWING, WHEEL, WORM, X, Z, dirOf, rD, rM, rS, train} from '../bridge/steer.mjs';
import {handWheel} from '../bridge/hand-wheel.mjs';
import {BRASS, COPPER, DIAL, GUN, INK, IRON, NUT, PI, SATIN, STEEL, TAU, add, aim, bush, handwheel, lathe, mul, nut, part, pipe, ringOf, rod, union} from '../bridge/shapes.mjs';
import {ahead, slab} from '../steering/shapes.mjs';
import {facing, plate, round, tick} from './_engine-letters.mjs';

const UP = [0, 0, 1], FWD = [-1, 0, 0], AFT = [1, 0, 0], BORE = .034, own = ['wheel', 'spur', 'rack', 'rod', 'pointer', 'leanA'];
// The standard round the upright shaft: inferred. The column behind it is full of liquid and lets no shaft through.
const slim = (g, n, far) => g.at(place(X.take, 0, floorAt(X.take)), () => { const h = Z.hub - floorAt(X.take) - .100; g.mat(BRASS); g.turn([[.052, 0], [.052, .007], [.048, .010], [.030, .013], [.023, .030], [.019, .060], [.019, h - .03], [.023, h - .022], [.023, h], [.0128, h]], n); if (!far) for (const [x, y] of ringOf(4, .041, PI / 4)) nut(g, [x, y, .0105], [0, 0, 1], .0045, .005); });
export const PIPES = {a: [-.18, -.07, .012], b: [-.18, .07, .012]}; // where the two pipes to the stern begin, on the deck
export default {
  name: 'bridge-telemotor', label: 'Steering wheel and telemotor',
  evidence: 'Sothern, Verbal Notes and Sketches, Sketch 66; Practical marine engineering, Figs 487 to 490: Brown’s telemotor. Sale of Olympic, 1935: teak wheel of 3 ft 6 on it',
  status: 'maker', ship: 'Olympic', note: 'Size by the scale of the maker’s drawing; whether hers was of this size is inferred. Teeth, and the take-off to the outside wheel, inferred',
  mount: 'floor', budget: 60000, wear: 2, material: GUN, options: {form: 'plain', open: false},
  forms: {far: {with: {form: 'far'}, at: 6, budget: 5200}}, joints: PIPES, look: [.1, 0, .8],
  photos: [{file: 'found/bridge-gear/p1008.jpg', crop: [820, 580, 1380, 1500], note: 'Brown’s bridge telemotor, Fig. 490', light: 'day', /* the wheel is left out: hers stands farther off, to make room for the take-off */ points: [[0, 0, .02, 1166, 1427], [0, 0, 1.095, 1200, 714], [-.158, .142, .58, 1320, 1077], [0, .088, .826, 1192, 900], [-.232, .172, 1.137, 1268, 711], [.142, .206, 1.157, 1152, 657], [.09, .055, .452, 1135, 1185]]}],
  works: () => train(own),
  draw(g, p) {
    const far = p.with.form === 'far', open = p.with.open, W = p.works, k = far ? .45 : 1, n = v => Math.max(8, Math.round(v * k)); g.step = .4;
    if (far) { // across the bridge: its outline, and only the wheel goes round to the eye
      g.mat(GUN); g.turn([[.158, 0], [.158, .02], [.108, .03], [.070, .34], [.058, .50], [.058, .79], [.064, .80], [.064, .86], [.048, .87], [.048, 1.06], [.074, 1.065], [.074, 1.09], [0, 1.09]], 12); const c = [0, E[1], E[2]];
      lathe(g, c, AFT, [[.05, -.093], [.05, .05]], 10); lathe(g, c, FWD, [[0, .093], [.05, .093]], 10); lathe(g, [.158, .01, .625], AFT, [[0, 0], [.135, 0], [.135, .079], [0, .079]], 18); lathe(g, [0, 0, Z.hub], AFT, [[.03, .05], [.03, .30], [0, .30]], 8);
      lathe(g, [.09, 0, Z.scale], AFT, [[0, 0], [.158, 0], [.158, .06], [.150, .06], [.150, .057], [0, .057]], 18); for (const e of [-1, 1]) lathe(g, [.14, e * .132, 1.157], [0, e, 0], [[.036, 0], [.036, .055], [0, .057]], 8);
      g.mat(SATIN); g.box([-.232, -.172, .862], [-.084, .172, 1.137], {step: 1}); g.mat(COPPER); for (const q of Object.values(PIPES)) g.tube([[-.158, q[1] * .3, .54], [-.17, q[1], .24], q], .0075, 5); g.mat(DIAL); lathe(g, [.148, 0, Z.scale], AFT, [[.147, 0], [.100, .001]], 18);
      p.move('wheel', () => { g.mat(STEEL); rod(g, [0, 0, Z.hub], AFT, .015, .29, X.wheel, 6); handWheel(g, [X.wheel, 0, Z.hub], WHEEL.inside, {far}); }); slim(g, 8, true); p.move('leanA', () => { g.mat(BRASS); rod(g, A.top, dirOf(A), .012, .02, A.top[2] - A.foot[2] - .02, 6); });
      p.move('rod', () => { g.mat(STEEL); g.tube([ROD.from, add(ROD.from, mul(ROD.dir, ROD.worm))], .006, 4); }); p.move('pointer', () => { g.mat(INK); g.box([.158, -.004, Z.scale - .02], [.160, .004, Z.scale + .134], {step: 1}); });
      for (const k of ['spur', 'rack']) p.move(k, () => { g.mat(GUN); g.box([-.01, .02, .57], [.01, .03, .58], {step: 1}); }); return; // both inside the casing
    }
    const cut = open ? [PI, TAU] : [0, TAU], Y = Array.from({length: 6}, (_, i) => i), at = place(0, 0, 0);
    // --- column: one casting with its barrel, full of liquid ------------------------------------------
    g.mat(GUN);
    const bz = [E[2] - .042, E[2] + .042]; // between these the body widens to a chamber for the pinion on the rack
    part(g, at, [[.052, .030], [.108, .030], [.094, .10], [.080, .22], [.069, .34], [.062, .44], [.058, bz[0]], [.046, bz[0]], [.046, .43], [.050, .30], [.052, .06]], n(40), ...cut); // pedestal
    part(g, at, [[.046, bz[1]], [.058, bz[1]], [.058, .72], [.053, .785], [.046, .785]], n(40), ...cut); // body
    { // the chamber: floor and roof with the bore through them, two walls with the second shaft through them, two sides
      const y0 = -.054, y1 = open ? .001 : .078, r = .0465, hole = [[0, 0, r]].map(() => ringOf(n(28), r)), rim = [[-.052, y0], [.052, y0], [.052, .078], [-.052, .078]];
      if (!open) for (const [a, b] of [[bz[0] - .006, bz[0] + .001], [bz[1] - .001, bz[1] + .006]]) slab(g, rim, a, b, {holes: hole});
      else { const H2 = [[-.052, y0], [.052, y0], [.052, 0], ...Array.from({length: 15}, (_, i) => [r * Math.cos(-PI * i / 14), r * Math.sin(-PI * i / 14)]), [-.052, 0]]; for (const [a, b] of [[bz[0] - .006, bz[0] + .001], [bz[1] - .001, bz[1] + .006]]) slab(g, H2, a, b); }
      for (const [a, b] of [[-.052, -.0465], [.0465, .052]]) { const q = [[y0, bz[0]], [y1, bz[0]], [y1, bz[1]], [y0, bz[1]]]; ahead(g, q, a, b, open ? {} : {holes: [ringOf(n(22), .0145).map(([y, z]) => [y + E[1], z + E[2]])]}); }
      g.box([-.052, y0 - .001, bz[0]], [.052, y0 + .005, bz[1]], {step: .5}); if (!open) g.box([-.052, .072, bz[0]], [.052, .079, bz[1]], {step: .5});
    }
    part(g, at, [[BORE, .785], [.066, .785], [.066, .793], [.064, .796], [.064, .856], [.066, .859], [.066, .867], [.048, .872], [.048, Z.top - .016], [.060, Z.top - .013], [.072, Z.top - .012], [.072, Z.top], [BORE, Z.top]], n(40), ...cut); // belt of the by-pass, barrel, upper flange
    part(g, at, [[.001, Z.top + .001], [.074, Z.top + .001], [.074, Z.top + .013], [.070, Z.top + .016], [.040, Z.top + .016], [.036, Z.top + .013], [.001, Z.top + .013]], n(40), ...cut); // cover
    part(g, at, [[.052, 0], [.158, 0], [.158, .017], [.154, .020], [.115, .022], [.108, .030], [.052, .030]], n(44), ...cut);
    if (!far) {
      nut(g, [0, 0, Z.top + .013], UP, .011, .012, BRASS); for (const [x, y] of ringOf(6, .063, .5)) if (!open || y < 0) nut(g, [x, y, Z.top + .016], UP, .0068, .008);
      for (const [x, y] of ringOf(6, .138, PI / 6)) if (!open || y < 0) nut(g, [x, y, .020], UP, .009, .010);
      for (const e of open ? [-1] : [-1, 1]) { g.mat(GUN); lathe(g, [0, 0, Z.belt], [0, e, 0], [[.036, .050], [.036, .078], [.030, .086], [.020, .088], [0, .088]], n(26)); } nut(g, [-.060, 0, Z.belt], FWD, .012, .014, BRASS); // the by-pass runs across in this boss: Fig. 490
      g.mat(BRASS); lathe(g, [-.068, -.068, .062], [-.7, -.7, 0], [[.016, -.01], [.016, .012], [.012, .016], [.012, .026], [0, .026]], 6); // drain
      part(g, at, [[.001, .010], [.0515, .010], [.0515, .028], [.001, .028]], 24, ...cut);
    }
    // Four webs from the foot to the body, and ribs up the barrel.
    g.mat(GUN); const web = [[.056, .53], [.066, .53], [.078, .40], [.150, .020], [.10, .020]], rib = [[.044, .872], [.060, .872], [.060, Z.top - .014], [.044, Z.top - .014]], thin = .006;
    for (const [i, a] of [PI, PI / 2, 1.5 * PI, 0].entries()) { if (i === 3 || open && i === 1) continue; /* none towards the wheel: Fig. 490 */ g.at(place(0, 0, 0, a), () => { for (const [q, t] of i === 3 ? [[web.map(([x, z]) => [x, Math.min(z, .37)]).slice(1).concat([[.066, .37]]), thin]] : [[web, thin], [rib, .005]]) { for (const s of [-1, 1]) g.fill(q, ([x, z]) => [x, s * t, z], {step: 1, flip: s < 0 ? false : true}); const c = [...q, q[0]]; g.loft([-t, t].map(y => c.map(([x, z]) => [x, y, z])), {creaseCol: c.map((_, j) => j), both: true}); } }); }
    // --- cross boss for the second shaft: stuffing box towards the wheel, cover forward ------------------
    const ez = [0, E[1], E[2]];
    g.mat(GUN); bush(g, ez, AFT, .0165, .040, .048, .078, n(28)); bush(g, ez, FWD, .0165, .050, .040, .076, n(30));
    if (!open || !far) { g.mat(BRASS); bush(g, ez, AFT, .0135, .030, .080, .088, n(6), .002); bush(g, ez, AFT, .0135, .021, .088, .098, n(20)); }
    g.mat(GUN); lathe(g, ez, FWD, [[.066, .077], [.066, .090], [.062, .093], [0, .093]], n(32)); lathe(g, ez, FWD, [[0, .077], [.066, .077]], n(32));
    if (!far) for (const [a, b] of ringOf(6, .055, .3)) nut(g, [-.093, E[1] + a, E[2] + b], FWD, .0055, .007);
    // --- gear case: a pan bolted to the column, its cover with the two outer bearings --------------------
    const c = [0, E[1], E[2]], R = SPUR.teeth[1] * SPUR.module / 2 + .014, x0 = .158, x1 = .232, ring = (r, x) => ringOf(n(56), r).map(([y, z]) => [x, c[1] + y, c[2] + z]);
    // Outline: round the large wheel and up over the small one.
    const hull = (d, m = n(64)) => { const big = R + d, sm = .046 + d, dz = Z.hub - c[2], dy = -c[1], L = Math.hypot(dy, dz), th = Math.atan2(dz, dy), al = Math.acos((big - sm) / L), out = []; const arc = (cy, cz, r, a, b, q) => { for (let i = 0; i <= q; i++) { const t = a + (b - a) * i / q; out.push([cy + r * Math.cos(t), cz + r * Math.sin(t)]); } }; arc(c[1], c[2], big, th + al, th - al + TAU, Math.round(m * .75)); arc(0, Z.hub, sm, th - al, th + al, Math.round(m * .25)); return out; };
    g.mat(GUN); const H = hull(0), h = hull(-.006), F = hull(.012), Q = [...H.keys()].filter(i => !open || H[i][0] < 0), seg = (rows, o = {}) => { if (!open) return g.loft(rows, {closeU: true, ...o}); const run = []; for (const i of Q) { if (run.length && i !== run.at(-1).at(-1) + 1) run.push([]); if (!run.length) run.push([]); run.at(-1).push(i); } for (const q of run) if (q.length > 1) g.loft(rows.map(r => q.map(i => r[i])), o); };
    const P = (o, x) => o.map(([y, z]) => [x, y, z]);
    // Back plate and cover with holes for both shafts; between them the wall and its flange.
    const eye = (y, z, r) => ringOf(n(22), r).map(([a, b]) => [y + a, z + b]);
    ahead(g, H, x0, x0 + .005, {holes: [eye(c[1], c[2], .0145), eye(0, Z.hub, .0165)]}); if (!open) ahead(g, F, x1, x1 + .005, {holes: [eye(c[1], c[2], .0145), eye(0, Z.hub, .0165)], bevel: .0015});
    seg([P(h, x0 + .005), P(h, x1)], {flip: true}); seg([P(H, x0 + .005), P(H, x1 - .012), P(F, x1 - .012), P(F, x1), P(h, x1)], {creaseRow: [1, 2, 3], flip: false});
    if (!far) for (const i of [.06, .2, .33, .47, .6, .72, .84, .95]) { const q = F[Math.floor(i * F.length)], d = [q[0] - c[1], q[1] - c[2]], L = Math.hypot(...d), y = q[0] - d[0] / L * .0075, z = q[1] - d[1] / L * .0075; if (!open || y < 0) nut(g, [x1, y, z], AFT, .0048, .006); }
    // Arms from the pan to the column: two above, two below, each with its bolt (Fig. 489).
    g.mat(GUN); for (const [y, z] of [[-.055, .690], [.055, .690], [-.055, .452], [.055, .452]]) if (!open || y < 0) { rod(g, [.02, y, z], AFT, .013, 0, x0 - .02, n(12)); if (!far) nut(g, [.02, y, z], FWD, .0085, .009); }
    // Bearings on the cover: the wheel shaft's stands out far, the other is blind.
    g.mat(GUN); bush(g, [0, 0, Z.hub], AFT, .0155, .032, x1 + .002, .298, n(26)); if (!far) { g.mat(BRASS); bush(g, [0, 0, Z.hub], AFT, .0153, .027, .298, .306, n(24)); }
    g.mat(GUN); lathe(g, c, AFT, [[.034, x1 + .002], [.034, .272], [.028, .280], [0, .280]], n(24)); if (open || !far) bush(g, c, AFT, .0135, .030, x1 - .012, .279, n(24));
    bush(g, [0, 0, Z.hub], AFT, .0155, .030, .057, .084, n(26)); // the bearing of the column
    if (!far) for (const [x, y, z] of [[.268, 0, Z.hub + .031], [.250, c[1], c[2] + .033]]) { g.mat(BRASS); lathe(g, [x, y, z], UP, [[.006, 0], [.006, .006], [.011, .008], [.011, .022], [.0125, .022], [.0125, .027], [0, .028]], 12); } // oil cups
    // --- neck for the indicator rod, bracket and scale -----------------------------------------------------
    g.mat(GUN); const on = q => add(ROD.from, mul(ROD.dir, q)); bush(g, ROD.from, ROD.dir, .0066, .013, .042, .068, n(18)); g.box([X.rod + .012, .000, on(.055)[2] - .009], [x0 + .002, .016, on(.055)[2] + .009], {bevel: .002});
    const s = Z.scale, half = PI / 2 + .1, D = .148, face = X.dial + .012;
    // Over the scale a hood of half a drum, open to the helmsman, a lamp in a case at either end of it (Figs 489, 490).
    { const r0 = .158, x2 = face + .058, xb = face - .040, arc = (r, x) => Array.from({length: n(40) + 1}, (_, i) => { const t = -.18 + (PI + .36) * i / n(40); return [x, -r * Math.cos(t), s + r * Math.sin(t)]; });
      g.loft([arc(r0, xb), arc(r0, x2 - .004), arc(r0 + .003, x2 - .004), arc(r0 + .003, x2), arc(r0 - .004, x2), arc(r0 - .004, xb)], {creaseRow: [1, 2, 3, 4], flip: true});
      for (const e of [-1, 1]) {
        const o = [face - .004, e * .132, s + .098]; g.mat(GUN); lathe(g, o, [0, e, 0], [[.036, 0], [.036, .044], [.038, .046], [.038, .054], [.034, .057], [.014, .059], [.014, .070], [.010, .074], [0, .074]], n(24));
        if (!far) { g.mat(BRASS); lathe(g, add(o, [0, e * .074, 0]), [0, e, 0], [[.008, -.002], [.008, .008], [.005, .011], [0, .011]], 8); }
        if (!far) { g.mat(BRASS); g.box([face + .001, e * .118 - .006, s + .074], [face + .024, e * .118 + .006, s + .080], {bevel: .001}); g.mat('store/lamp-glass'); lathe(g, [face + .020, e * .112, s + .088], [0, 0, 1], [[0, -.010], [.006, -.007], [.008, 0], [.006, .007], [0, .010]], 10); g.lamp([face + .032, e * .104, s + .088], [1, .72, .42], .12, .008); }
      } g.mat(GUN); }
    // A back plate of half a disc, its rim, and the arm to the top of the column.
    const disc = r => Array.from({length: n(40) + 1}, (_, i) => { const t = PI - PI * i / n(40); return [r * Math.cos(t), r * Math.sin(t)]; }), plateOf = [...disc(D), [D, -.030], [-D, -.030]], ring2 = [...plateOf].reverse();
    const hole = [-.05, -.03, .055, .042]; // behind it runs the small wheel
    g.fill(ring2, ([y, z]) => [face, y, s + z], {step: .05, holes: []}); g.fill(ring2, ([y, z]) => [face - .003, y, s + z], {step: .05, flip: true}); void hole;
    { const o = [...ring2, ring2[0]]; g.mat(BRASS); g.loft([[0, -.003], [.006, -.003], [.006, .010], [0, .010]].map(([d, x]) => o.map(([y, z]) => { const L = Math.hypot(y, z), u = z < 0 ? [y + Math.sign(y) * d, z - (Math.abs(y) < .147 ? 0 : 0) - (z <= -.03 ? d : 0)] : [y * (1 + d / L), z * (1 + d / L)]; return [face + x, u[0], s + u[1]]; })), {creaseRow: [1, 2], creaseCol: [0, 1, 2, o.length - 1], both: true}); }
    g.mat(DIAL); { const N = n(48), a = r => Array.from({length: N + 1}, (_, i) => { const t = (-half + .06) + 2 * (half - .06) * i / N; return [face + .001, r * Math.sin(t), s + r * Math.cos(t)]; }); g.loft([a(.100), a(.144)], {flip: true}); }
    g.at(place(0, 0, s), () => { const q = face + .0018; g.mat(INK); for (let d = -40; d <= 40; d += far ? 10 : 1) tick(g, d / 40 * SWING, d % 5 ? .137 : d % 10 ? .132 : .128, .143, d % 10 ? .0009 : .0016, q); if (!far) { for (let d = -40; d <= 40; d += 10) round(g, String(Math.abs(d)), d / 40 * SWING, .113, .011, q, {weight: .17}); round(g, 'PORT', -20.5 / 40 * SWING, .102, .0075, q, {weight: .18}); round(g, 'STARBD', 20.5 / 40 * SWING, .102, .0075, q, {weight: .18}); } });
    g.mat(GUN); for (const y of [-.034, .034]) g.box([.040, y - .006, s - .028], [face - .003, y + .006, s - .012], {bevel: .002}); bush(g, DIALC, AFT, .0052, .013, .014, .030, n(16)); if (!far) bush(g, DIALC, FWD, .0052, .013, .012, .044, n(16));
    g.box([.046, -.013, s - .010], [.080, .013, s + .010], {bevel: .002});
    bush(g, ROD.from, ROD.dir, .0062, .013, ROD.worm - .040, ROD.worm - .026, n(14)); bush(g, ROD.from, ROD.dir, .0062, .013, ROD.worm + .026, ROD.worm + .038, n(14)); g.mat(BRASS); lathe(g, ROD.from, ROD.dir, [[.013, ROD.worm + .038], [.011, ROD.worm + .044], [0, ROD.worm + .046]], n(14));
    g.mat(GUN); for (const q of [ROD.worm - .033, ROD.worm + .032]) { const v = on(q); g.box([v[0] + .010, v[1] - .010, v[2] - .006], [face - .002, v[1] + .010, v[2] + .006], {bevel: .001}); }
    if (!far) plate(g, 'x', 0, s - .017, .006, face + .0002, {lines: ['BROWN BROS & CO LD', 'ROSEBANK EDINBURGH'].map(t => t), wide: .125});
    // --- tank, gauge glass and cock -------------------------------------------------------------------------
    g.mat(SATIN); g.box([-.232, -.172, .862], [-.084, .172, 1.137], {bevel: .004}); if (!far) { g.box([-.236, -.176, 1.131], [-.080, .176, 1.140], {bevel: .003}); lathe(g, [-.158, .06, 1.140], UP, [[.026, 0], [.026, .008], [.022, .012], [.008, .012], [.008, .018], [0, .019]], 18); }
    g.mat(GUN); for (const z of [.90, 1.03]) g.box([-.086, -.030, z - .012], [-.044, .030, z + .012], {bevel: .002});
    if (!far) {
      g.mat(BRASS); for (const z of [.895, 1.105]) { rod(g, [-.158, .172, z], [0, 1, 0], .008, 0, .022, 10); lathe(g, [-.158, .200, z], UP, [[0, -.014], [.010, -.014], [.010, .012], [.007, .014], [0, .014]], 6); } g.mat('store/glass-clear'); g.tube([[-.158, .200, .905], [-.158, .200, 1.095]], .0055, 10);
      g.mat(BRASS); rod(g, [-.158, .206, .895], [0, 1, 0], .004, 0, .022, 8); handwheel(g, [-.158, .230, .895], [0, 1, 0], .016, {n: 14});
    }
    // --- pipes and valves: by-pass and relief at the belt, stop valve on the cover of the cross boss -----------
    const vx = -.158, block = [vx, E[1], E[2]];
    g.mat(GUN); rod(g, block, FWD, .030, -.070, .030, n(22)); lathe(g, block, [0, 0, 1], [[0, -.044], [.024, -.044], [.024, .044], [0, .044]], n(18)); lathe(g, block, [0, 1, 0], [[0, -.036], [.022, -.036], [.022, .046], [.016, .050], [.016, .062], [0, .062]], n(18));
    g.mat(STEEL); rod(g, block, [0, 1, 0], .006, .060, .105, 8); if (!far) handwheel(g, add(block, [0, .108, 0]), [0, 1, 0], .042);
    const box = [vx + .012, -.045, Z.belt]; g.mat(GUN); if (!far) { rod(g, [-.060, -.018, Z.belt], [-1, -.32, 0], .011, 0, .085, 12); lathe(g, box, UP, [[0, -.036], [.019, -.036], [.021, -.030], [.021, .012], [.027, .014], [.027, .024], [.018, .026], [.018, .030], [0, .030]], 18); }
    g.mat(COPPER); const tube = .0075;
    pipe(g, [[-.045, -.02, 1.052], [-.066, -.02, 1.052], [-.066, -.190, 1.052], [vx, -.190, 1.052], [vx, -.190, .70], [vx, E[1], .68], [vx, E[1], E[2] + .046]], tube, {n: n(12), bend: .025}); // from over the piston, round the tank, down to the stop valve
    pipe(g, [[vx, E[1] - .010, E[2] - .040], [vx, E[1] - .010, .30], [PIPES.a[0], PIPES.a[1], .22], PIPES.a], tube, {n: n(12), bend: .04}); pipe(g, [[vx - .010, E[1] + .012, E[2] - .040], [vx - .010, E[1] + .012, .34], [PIPES.b[0], PIPES.b[1], .26], PIPES.b], tube, {n: n(12), bend: .04});
    if (!far) {
      pipe(g, [[-.150, .05, .862], [-.150, .05, .80], [box[0], .012, .775], [box[0], box[1], .770], [box[0], box[1], .792]], .0055, {n: 9, bend: .014}); g.mat(BRASS); lathe(g, [-.150, .05, .836], UP, [[0, -.018], [.011, -.018], [.011, .018], [0, .018]], 12); rod(g, [-.150, .05, .836], [0, 1, 0], .0045, 0, .024, 8); g.box([-.154, .072, .802], [-.146, .078, .840], {bevel: .002}); // cock under the tank
      union(g, [-.052, -.02, 1.052], FWD, tube); union(g, [vx, E[1], E[2] + .050], UP, tube); union(g, [vx, E[1] - .010, E[2] - .050], [0, 0, -1], tube); union(g, [vx - .010, E[1] + .012, E[2] - .050], [0, 0, -1], tube); g.mat(BRASS); for (const q of Object.values(PIPES)) lathe(g, [q[0], q[1], 0], UP, [[.0078, 0], [.022, 0], [.022, .006], [.012, .012], [.0078, .012]], 16);
    }
    // --- take-off to the outside wheel: a slim brass standard close before the machine, the shaft upright in it ------
    const dA = dirOf(A), Lq = A.top[2] - A.foot[2], f0 = floorAt(X.take); slim(g, n(24), far);
    g.mat(GUN); bush(g, A.top, dA, .0125, .022, .072, .100, n(18)); g.box([x1 - .004, -.012, Z.hub - .099], [X.take - .019, .012, Z.hub - .075], {bevel: .002}); void f0;
    // What hangs under the deck is drawn with the long shaft: props/bridge-wheel.mjs.

    // === what moves =================================================================================================
    p.move('wheel', () => {
      g.mat(STEEL); rod(g, [0, 0, Z.hub], AFT, .015, .060, X.wheel + .030, n(18)); handWheel(g, [X.wheel, 0, Z.hub], WHEEL.inside, {far});
      if (!far) { W.teeth(g, 'wheel', {link: 'pinion and spur wheel', rim: .012}); g.mat(BRASS); W.teeth(g, 'wheel', {link: 'mitre of the indicator', rim: .006}); g.mat(BRASS); bush(g, [X.rod, 0, Z.hub], AFT, .0148, .020, rS + .0002, rS + .008, 18); }
      g.mat(BRASS); W.teeth(g, 'wheel', {link: 'mitre at the inside wheel', far, rim: .012}); bush(g, A.top, FWD, .0148, .026, rM + .0002, rM + .014, n(20));
    });
    p.move('spur', () => {
      g.mat(STEEL); rod(g, c, AFT, .013, -.088, .272, n(16)); if (far && !open) return; g.mat(STEEL); W.teeth(g, 'spur', {link: 'pinion and rack', far, rim: .010});
      g.mat(GUN); W.teeth(g, 'spur', {link: 'pinion and spur wheel', far, rim: .012}); const r = SPUR.teeth[1] * SPUR.module / 2 - .0165, b = .009;
      bush(g, [SPUR.x, c[1], c[2]], AFT, .0128, .027, -.015, .015, n(20)); for (const [y, z] of ringOf(5, 1)) g.at({X: AFT, Y: [0, -z, y], Z: [0, y, z], o: [SPUR.x, c[1], c[2]], flip: false}, () => g.box([-b / 2, -.009, .022], [b / 2, .009, r + .002], {bevel: .002}));
    });
    p.move('rack', () => {
      // Rack: a round bar flattened on the side of the pinion. Its piston has two cup leathers on a screwed spindle.
      const low = E[2] - .172, high = Z.belt - .038, yl = E[1] - rD - 1.157 * RACK.module - .003, r = .0315, a = Math.asin(yl / r), arc = Array.from({length: n(18) + 1}, (_, i) => { const t = PI - a + (PI + 2 * a) * i / n(18); return [r * Math.cos(t), r * Math.sin(t)]; });
      g.mat(STEEL); const o = [...arc, arc[0]]; g.loft([low, high].map(z => o.map(([x, y]) => [x, y, z])), {creaseCol: [0, arc.length - 1, arc.length]}); for (const [z, f] of [[low, true], [high, false]]) g.fill(arc, ([x, y]) => [x, y, z], {step: 9, flip: f});
      if (!far || open) W.teeth(g, 'rack', {link: 'pinion and rack', from: -.165, to: .165, rim: .004});
      g.mat(GUN); lathe(g, [0, 0, 0], UP, [[0, high], [.0325, high], [.0325, Z.belt - .004], [.020, Z.belt - .004], [.020, Z.belt + .004], [.0325, Z.belt + .004], [.0325, Z.belt + .022], [0, Z.belt + .022]], n(24));
      g.mat('store/leather-dark'); for (const [z, u] of [[Z.belt - .005, -1], [Z.belt + .005, 1]]) lathe(g, [0, 0, z], [0, 0, u], [[.018, -.004], [.0335, -.004], [.0338, 0], [.0338, .016], [.031, .016], [.031, 0], [.018, 0]], n(24)); nut(g, [0, 0, Z.belt + .022], UP, .012, .014, BRASS);
    });
    p.move('rod', () => {
      g.mat(STEEL); rod(g, ROD.from, ROD.dir, .006, rS - .002, ROD.worm + .036, n(12)); if (far) return;
      g.mat(BRASS); W.teeth(g, 'rod', {link: 'mitre of the indicator', rim: .007}); bush(g, ROD.from, ROD.dir, .0058, .014, rS + .0002, rS + .010, 16); W.thread(g, 'rod', {link: 'worm of the indicator', from: -.018, to: .018});
    });
    p.move('pointer', () => {
      g.mat(STEEL); rod(g, DIALC, AFT, .005, -.042, .040, n(10)); if (!far) { g.mat(BRASS); W.teeth(g, 'pointer', {link: 'worm of the indicator', rim: .008}); g.at(aim(DIALC, AFT), () => { for (const [x, y] of ringOf(4, 1, .4)) g.tube([[x * .006, y * .006, 0], [x * .028, y * .028, 0]], .0035, 6); }); bush(g, DIALC, AFT, .0048, .010, -.006, .006, 14); }
      g.mat(INK); g.at(place(X.rod + .036, 0, Z.scale), () => { const q = [[-.004, -.022], [.004, -.022], [.005, 0], [.0035, .085], [.008, .096], [.0012, .134], [-.0012, .134], [-.008, .096], [-.0035, .085], [-.005, 0]]; g.fill(q, ([y, z]) => [.002, y, z], {step: 9}); g.fill(q, ([y, z]) => [0, y, z], {step: 9, flip: true}); g.loft([0, .002].map(x => [...q, q[0]].map(([y, z]) => [x, y, z])), {both: true}); }); g.mat(BRASS); lathe(g, [X.rod + .038, 0, Z.scale], AFT, [[.010, 0], [.010, .005], [.006, .008], [0, .009]], n(14));
    });
    p.move('leanA', () => {
      g.mat(BRASS); rod(g, A.top, dA, .012, rM - .004, Lq - rM + .004, n(16)); W.teeth(g, 'leanA', {link: 'mitre at the inside wheel', far, rim: .014}); W.teeth(g, 'leanA', {link: 'mitre at the inside foot', far, rim: .014});
      bush(g, A.top, dA, .0118, .024, rM + .0002, rM + .012, n(18)); bush(g, A.top, dA, .0118, .024, Lq - rM - .012, Lq - rM - .0002, n(18));
    });
    void [Y, ring, SMALL, MITRE, WORM, STROKE, IRON, NUT, facing];
  },
};
