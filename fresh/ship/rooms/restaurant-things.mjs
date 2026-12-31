// Furniture, table ware and fittings of the restaurant, its reception room,
// the café, the promenades and the suites. Each is drawn once about its own
// middle, facing +x, foot at z = 0.
import {place, mix, clamp} from '../core.mjs';
import {spider} from '../spider.mjs';
import {PALE, PINK, bloom} from '../props/vase-flowers.mjs';
import {PI, range, rect, oval, rounded, frame, frameBand, band, face, plate, basis, pad, hoop, leg, leafAt, husks, seeded, soft, hung, SMALL, BOLD} from './restaurant-lib.mjs';

const F78 = 'The Shipbuilder 1911, Fig. 78 and p. 72', H33 = 'H&W H1733 (st0213): Titanic’s Café Parisien', H31 = 'H&W H1731 (st0230): Titanic’s private promenade', F4 = 'The Shipbuilder April 1912, Fig. 4 and p. 224', H32 = 'H&W, st0283, no number on the print: Titanic’s parlour B-51';
const at = (g, o, zdir, xdir, draw) => g.at(basis(o, zdir, xdir), draw);

// Square tapered leg with flutes suggested by a shallow taper.
const quadLeg = (g, x, y, h, a = .04, b = .024) => g.at(place(x, y, 0), () => { g.turn([[b / 2, 0], [b / 2, .02], [a / 2 * .8, h - .1], [a / 2 * .8, h - .085], [a / 2, h - .08], [a / 2, h]], 4, {square: true}); });
const bar = (g, a, b, r = .012, n = 6) => g.tube([a, b], r, n);

// How tall a piece of `restaurant/ivy` is with its topmost leaf, for whoever stops it under something.
export const IVY = .84;
export function kinds(s) {
  // --- Restaurant ------------------------------------------------------------
  // Things placed in the ship read their light just outside their own box, so a
  // chair drawn up to a table would stand in its dark. Tables and chairs are not
  // solid. This shade, a third narrower, stands under each table for the floor.
  s.kind('restaurant/shade', {label: 'Shade below a table', material: 'dark', evidence: 'None: an aid to the lighting, too small to see', status: 'inferred', solid: true}, g => { for (const [x, z] of [[-.33, .02], [.33, .66]]) g.quad([x, x, z], [2e-5, 0, 0], [0, 2e-5, 0]); });
  s.kind('restaurant/rose', {label: 'Restaurant chair', material: 'restWalnut', evidence: F78, status: 'sister', ship: 'Olympic', solid: false, note: 'Light walnut with Aubusson tapestry in a treillage of roses. Stretcher and splat as in the figure'}, g => {
    g.step = 1;
    for (const y of [-1, 1]) { leg(g, .21, y * .21, .40, .021, 10); quadLeg(g, -.21, y * .18, .40, .036, .026); }
    // Bowed seat rail.
    const rail = [[-.24, -.205], [.10, -.245], [.20, -.225], [.245, -.12], [.255, 0], [.245, .12], [.20, .225], [.10, .245], [-.24, .205]].map(([x, y]) => [x, y, .37]);
    g.mould([[0, 0], [.008, .004], [.008, .03], [.002, .045], [.006, .052], [0, .058], [-.03, .058]], rail); g.mould([[-.03, .058], [-.03, 0], [0, 0]], rail);
    g.box([-.25, -.2, .37], [-.225, .2, .425], {bevel: .004});
    // Crossed stretcher.
    for (const y of [-1, 1]) g.tube([[.21, y * .21, .13], [.08, y * .06, .155], [0, 0, .16], [-.08, -y * .06, .155], [-.21, -y * .18, .13]], .010, 6);
    g.at(place(0, 0, .15), () => g.turn([[0, 0], [.03, .003], [.03, .02], [.012, .03], [.016, .045], [0, .06]], 10));
    g.mat('restTapestry'); g.at(place(.005, 0, .42), () => pad(g, .47, .45, .075, {dome: .5, e: 4.5}));
    // Back: posts, a rounded square pad and the splat that carries it.
    g.mat('restWalnut');
    const lean = .16, B = (x, y, z) => [-.225 - (z - .42) * lean + x, y, z];
    for (const y of [-1, 1]) g.tube([B(0, y * .19, .40), B(0, y * .185, .55), B(0, y * .20, .70)], .013, 6);
    at(g, B(-.004, 0, .755), [1, 0, lean], [0, 1, 0], () => {
      hoop(g, .43, .40, .017, {e: 5, n: 28}); hoop(g, .385, .355, .007, {e: 5, n: 24, seg: 5, z: .012});
      g.mat('restTapestry'); g.at(place(0, 0, .002), () => pad(g, .385, .355, .036, {dome: .55, e: 5}));
      g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0], flip: false}, () => pad(g, .385, .355, .018, {dome: .4, e: 5, n: 16}));
    });
    // Carved splat below the pad, seen from behind.
    for (const y of [-1, -.4, .4, 1]) g.tube([B(0, y * .03, .425), B(0, y * .085, .49), B(0, y * .035, .56)], .007, 5);
    g.box([-.262, -.19, .425], [-.24, .19, .445], {bevel: .004});
    // Padded elbows on scrolled supports.
    for (const y of [-1, 1]) {
      g.tube([B(.005, y * .205, .67), [-.12, y * .245, .665], [.02, y * .262, .65], [.075, y * .262, .635], [.095, y * .262, .60], [.075, y * .258, .565], [.085, y * .25, .50], [.12, y * .243, .43]], t => .013 + .003 * Math.sin(t * PI), 7);
      g.mat('restTapestry'); at(g, [-.05, y * .257, .668], [.08, 0, 1], [1, 0, -.08], () => pad(g, .17, .042, .026, {n: 12, dome: .5, e: 3})); g.mat('restWalnut');
    }
  });

  const cloth = (g, w, l, round, h = .755) => {
    g.step = 1; g.mat('restDamask');
    const n = 48, ring = (k, z, fold) => Array.from({length: n}, (_, i) => {
      const t = i / n * 2 * PI, c = Math.cos(t), q = Math.sin(t), e = round ? 1 : (Math.abs(c) ** 10 + Math.abs(q) ** 10) ** (-.1);
      // A square cloth hangs in four points: at the corners of a square table,
      // on the diagonals of a round one.
      const p = Math.abs(Math.sin(2 * t)) ** 2, drop = z === null ? h - .28 - .20 * p : z, f = 1 + fold * (Math.cos(t * 12) * (1 - p) * .35 + Math.cos(t * 20) * .5) + (z === null ? .03 + .05 * p : 0);
      return [w / 2 * e * c * k * f, l / 2 * e * q * k * f, drop];
    });
    const mid = ring(1.03, null, .025), top = ring(1, h - .012, 0), half = top.map((p, i) => p.map((v, k) => mix(v, mid[i][k], .5)));
    g.loft([mid, half, top, ring(.985, h, 0), ring(.5, h, 0), ring(.001, h, 0)], {closeU: true, both: false, uv: (i, j) => { const r = [mid, half, top, ring(.985, h, 0), ring(.5, h, 0), ring(.001, h, 0)][i][j % n]; return [r[0], r[1] + (i < 3 ? (h - r[2]) : 0)]; }});
    g.mat('restWalnut');
    g.at(place(0, 0, 0), () => g.turn([[.0, .02], [.05, .05], [.045, .2], [.06, .35], [.04, .5], [.07, .72]], 10));
    // The board the cloth lies on.
    if (round) g.turn([[0, h - .035], [w * .485, h - .035], [w * .485, h - .006]], 24); else g.box([-w * .46, -l * .46, h - .035], [w * .46, l * .46, h - .006], {skip: '+z'});
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, r = Math.min(w, l) * .36; g.tube([[0, 0, .16], [Math.cos(a) * r * .5, Math.sin(a) * r * .5, .11], [Math.cos(a) * r, Math.sin(a) * r, .02]], .02, 6, {caps: true}); }
  };
  const cl = {material: 'restDamask', evidence: F78, status: 'sister', ship: 'Olympic', solid: false, note: 'Size from Titanic’s plan'};
  s.kind('restaurant/cloth-round', {...cl, label: 'Round table laid with a cloth'}, g => cloth(g, .9, .9, true));
  s.kind('restaurant/cloth-two', {...cl, label: 'Table for two'}, g => cloth(g, .79, .60, false));
  s.kind('restaurant/cloth-four', {...cl, label: 'Square table'}, g => cloth(g, 1.24, .93, false));

  s.kind('restaurant/place', {label: 'Place setting', material: 'china', evidence: F78, status: 'sister', ship: 'Olympic', note: 'Fold of the napkin as in the figure. China pattern is not drawn'}, g => {
    g.step = 1;
    g.turn([[.0, .002], [.07, .002], [.078, .006], [.122, .018], [.124, .021], [.080, .012], [.0, .010]], 24);
    g.mat('gilt'); g.turn([[.112, .0172], [.118, .0195]], 24);
    // Napkin folded to a peak.
    g.mat('restNapkin');
    const q = [[-.055, -.045, .012], [.055, -.045, .012], [.055, .045, .012], [-.055, .045, .012]], top = [[-.012, -.02, .15], [.016, -.012, .13], [.010, .018, .155], [-.016, .012, .135]];
    g.loft([[...q, q[0]], [...top, top[0]]], {creaseCol: [0, 1, 2, 3, 4], both: false}); g.fill(q.map(p => [p[0], p[1]]), ([x, y]) => [x, y, .012], {step: 1, flip: true});
    g.mat('silver');
    for (const y of [-.155, -.18]) g.box([-.09, y - .005, .001], [.09, y + .005, .005]);
    for (const y of [.155, .18]) { g.box([-.09, y - .004, .001], [.05, y + .004, .005]); g.box([.05, y - .009, .001], [.10, y + .009, .004]); }
    g.mat('restCrystal');
    for (const [x, y, k] of [[.15, .11, 1], [.17, .03, .85]]) g.at(place(x, y, 0), () => g.turn([[.0, 0], [.031 * k, .001], [.030 * k, .004], [.004, .008], [.0035, .075 * k], [.018 * k, .088 * k], [.033 * k, .12 * k], [.031 * k, .165 * k], [.029 * k, .165 * k], [.030 * k, .12 * k], [.0, .092 * k]], 12));
  });
  s.kind('restaurant/lamp', {label: 'Crystal lamp with a rose shade', material: 'restCrystal', evidence: F78, status: 'sister', ship: 'Olympic'}, g => {
    g.turn([[0, 0], [.055, 0], [.055, .012], [.035, .022], [.016, .034], [.022, .05], [.012, .065], [.015, .10], [.020, .14], [.012, .17], [.020, .185], [.010, .20], [.008, .235], [0, .235]], 12);
    g.mat('restGilt'); g.turn([[.057, 0], [.060, .006], [.057, .013]], 14); spider(g, .215, .099);
    // Pleated shade, a straight cone: in Fig. 78 the head is .74 of the foot and the height .50 of it.
    // It had been a bell of three steps and twenty pleats, with corners to be seen at a metre.
    g.mat('restShade');
    const n = 144, ring = (r, z, q = .022) => Array.from({length: n}, (_, i) => { const t = i / n * 2 * PI, k = r * (1 - q * (1 + Math.cos(i * PI / 2)) / 2); return [k * Math.cos(t), k * Math.sin(t), z]; });
    g.loft([ring(.106, .205), ring(.0785, .311, .03)], {closeU: true, both: false});
    g.mat('restGilt'); for (const [r, z] of [[.1055, .205], [.078, .311]]) hoop(g, 2 * r, 2 * r, .003, {e: 2, n: 72, seg: 6, z});
  });
  // Hangs from its origin down a face y = 0.
  for (const [id, n, l] of [['husks', 11, .66], ['husks-long', 14, .84]]) s.kind('restaurant/' + id, {label: 'Drop of husks', material: 'restGilt', evidence: 'Panelling saved from Olympic (ro_restaurant__rest2012-2.jpg); ' + F78, status: 'sister', ship: 'Olympic', note: 'Beside the broad panels, on the piers between windows and on the pilasters of the buffet. Number of husks counted roughly'}, g => husks(g, n, l, .042));
  s.kind('restaurant/waiter',{label: 'Dumb waiter', material: 'restWalnut', evidence: F78, status: 'sister', ship: 'Olympic', solid: true, note: 'Square cabinet with an open shelf and a gilt gallery. Size from Titanic’s plan'}, g => {
    g.step = 1; const a = .29;
    for (const x of [-1, 1]) for (const y of [-1, 1]) g.at(place(x * (a - .02), y * (a - .02), 0), () => g.turn([[.012, 0], [.014, .1], [.02, .12], [.02, .92], [.024, .93]], 8));
    for (const z of [.13, .5, .92]) g.box([-a, -a, z], [a, a, z + .024], {bevel: .005});
    g.mat('restWalnutPanel'); g.box([-a + .025, -a + .025, .154], [a - .025, a - .025, .5]);
    for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * PI / 2), () => { g.at(place(a - .025, 0, 0, -PI / 2), () => { g.mat('restGilt'); frame(g, rect(-a + .06, .18, a - .06, .475, .02), 0, SMALL); }); });
    g.mat('restPeach'); g.box([-a + .01, -a + .01, .944], [a - .01, a - .01, .957], {bevel: .003});
    g.mat('restGilt'); hoop(g, .54, .54, .004, {e: 9, n: 24, seg: 5, z: 1.01}); for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * PI, q = (Math.abs(Math.cos(t)) ** 9 + Math.abs(Math.sin(t)) ** 9) ** (-1 / 9); bar(g, [.27 * q * Math.cos(t), .27 * q * Math.sin(t), .955], [.27 * q * Math.cos(t), .27 * q * Math.sin(t), 1.01], .004, 4); }
    g.mat('china'); for (const [x, y, z, n] of [[-.1, -.1, .524, 7], [.12, .1, .524, 5], [.1, -.12, .957, 4]]) for (let i = 0; i < n; i++) g.at(place(x, y, z + i * .012), () => g.turn([[0, 0], [.06, 0], [.105, .012], [.106, .015], [0, .006]], 16));
    g.mat('restCrystal'); for (const [x, y] of [[-.15, .12], [-.08, .17], [-.17, .03], [-.05, .08], [0, .16]]) g.at(place(x, y, .957), () => g.turn([[0, 0], [.03, 0], [.004, .008], [.004, .06], [.03, .10], [.028, .15], [.026, .15], [.0, .075]], 10));
  });
  s.kind('restaurant/bracket', {label: 'Candle bracket hung from a ribbon', material: 'restGilt', evidence: F78, status: 'sister', ship: 'Olympic'}, g => {
    // Origin on the wall at the nozzle height; the wall is behind, at x = 0.
    g.at(place(.012, 0, 0), () => { g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false}, () => { g.turn([[.036, -.01], [.034, .004], [.020, .012], [.008, .02], [0, .022]], 14); }); });
    for (const y of [-1, 1]) {
      g.tube(range(0, 1, 12).map(t => [.025 + .10 * Math.sin(t * PI * .55), y * (.115 * Math.sin(t * PI * .5) ** .8), -.02 - .075 * Math.sin(t * PI) + .05 * t]), .0065, 6);
      g.at(place(.124, y * .115, .03), () => g.turn([[0, -.012], [.012, -.004], [.026, .004], [.028, .009], [.010, .012], [.010, .024], [0, .024]], 12));
      g.mat('china'); g.at(place(.124, y * .115, .05), () => g.turn([[.0085, 0], [.0085, .075], [0, .078]], 8));
      g.mat('restFlame'); g.at(place(.124, y * .115, .128), () => g.turn([[0, 0], [.011, .012], [.013, .024], [.007, .044], [0, .058]], 8)); g.mat('restGilt');
    }
    // Bow and falling ribbon with husks.
    g.tube([[.014, 0, .02], [.018, .008, .12], [.012, -.004, .22], [.012, 0, .27]], .006, 5);
    for (const y of [-1, 1]) { g.tube(range(0, 1, 10).map(t => [.012, y * .055 * Math.sin(t * PI), .27 + .05 * Math.sin(t * 2 * PI) * .6 + .02]), .006, 5); g.tube([[.012, 0, .27], [.014, y * .03, .22], [.010, y * .045, .16]], .005, 5); }
    for (let i = 0; i < 6; i++) leafAt(g, [.010, 0, -.03 - i * .032], [0, (i % 2 ? .5 : -.5), -.86], [0, .86, i % 2 ? .5 : -.5], .055, .03, [1, 0, 0], false);
    g.at(place(.012, 0, -.24), () => g.turn([[0, -.03], [.008, -.015], [.010, 0], [0, .015]], 8));
  });
  s.kind('restaurant/bowl', {label: 'Crystal bowl light', material: 'restGilt', evidence: F78, status: 'sister', ship: 'Olympic', note: 'Hangs from the ceiling at z = 0'}, g => { hung(g);
    g.at(place(0, 0, -.06), () => g.turn([[0, 0], [.03, .004], [.05, .02], [.055, .045], [.07, .06]], 16));
    for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * PI / 2 + PI / 4), () => g.tube(range(0, 1, 10).map(t => [.04 + .125 * Math.sin(t * PI * .62), 0, -.04 - .05 * Math.sin(t * PI) - .06 * t]), .008, 6));
    g.at(place(0, 0, -.15), () => { g.turn([[.140, 0], [.152, .004], [.155, .016], [.148, .026], [.138, .024]], 28); });
    for (let i = 0; i < 8; i++) { const t = i * PI / 4; g.at(place(.153 * Math.cos(t), .153 * Math.sin(t), -.135), () => g.turn([[0, -.03], [.008, -.015], [.012, 0], [0, .015]], 6)); }
    g.mat('restCrystalLit');
    const n = 32, ring = (r, z) => Array.from({length: n}, (_, i) => { const t = i / n * 2 * PI, k = r * (i % 2 ? 1 : .94); return [k * Math.cos(t), k * Math.sin(t), z]; });
    g.loft([ring(.001, -.262), ring(.05, -.255), ring(.10, -.225), ring(.132, -.18), ring(.140, -.148)], {closeU: true});
    g.mat('restCrystal'); g.at(place(0, 0, -.30), () => g.turn([[0, 0], [.010, .012], [.014, .024], [.006, .036], [.012, .042]], 8));
  });
  s.kind('restaurant/crown', {label: 'Crown of lamps', material: 'restGilt', evidence: F78, status: 'sister', ship: 'Olympic', note: 'Hangs from the ceiling at z = 0. The figure shows the ring and its small crystal lanterns; the number is inferred'}, g => { hung(g);
    g.at(place(0, 0, -.05), () => g.turn([[0, 0], [.05, .01], [.075, .035], [.09, .05]], 18));
    const n = 32; band(g, range(0, 2 * PI, n).slice(0, -1).map(t => [.27 * Math.cos(-t), .27 * Math.sin(-t), -.17]), [0, 0], [0, .055], 1, {closed: true});
    hoop(g, .54, .54, .009, {e: 2, n: 32, seg: 6, z: -.17}); hoop(g, .54, .54, .007, {e: 2, n: 32, seg: 6, z: -.115});
    for (let i = 0; i < 8; i++) { const t = i * PI / 4, c = Math.cos(t), q = Math.sin(t);
      g.mat('restGilt'); bar(g, [.07 * c, .07 * q, -.03], [.265 * c, .265 * q, -.115], .004, 5);
      g.at(place(.275 * c, .275 * q, -.19), () => { g.turn([[.024, -.004], [.026, .006], [.008, .02]], 10); g.mat('restCrystalLit'); g.turn([[0, -.095], [.014, -.085], [.030, -.05], [.028, -.015], [.022, -.002]], 10); });
    }
    g.mat('restCrystal'); for (let i = 0; i < 24; i++) { const t = i * PI / 12; g.at(place(.262 * Math.cos(t), .262 * Math.sin(t), -.205), () => g.turn([[0, -.028], [.006, -.014], [0, .02]], 4)); }
    g.mat('restCrystalLit'); g.at(place(0, 0, -.2), () => g.turn([[0, -.05], [.05, -.035], [.085, 0], [.09, .02]], 20)); g.mat('restGilt'); for (let i = 0; i < 4; i++) bar(g, [.09 * Math.cos(i * PI / 2), .09 * Math.sin(i * PI / 2), -.18], [.06 * Math.cos(i * PI / 2), .06 * Math.sin(i * PI / 2), -.02], .003, 4);
  });
  s.kind('restaurant/dentils', {label: 'Dentils', material: 'restWalnutDeep', evidence: F78, status: 'sister', ship: 'Olympic'}, g => { g.step = 1; for (let i = 0; i < 10; i++) g.box([-.24 + i * .05, 0, 0], [-.21 + i * .05, .018, .026], {skip: '-y+z'}); });

  // --- Café Parisien ---------------------------------------------------------
  const cane = (g, arms, top = arms ? .99 : 1.02, plait = [.74, .14]) => {
    g.step = 1;
    const W = .225, seat = .44, A = arms ? 1.95 : 1.12;
    const plan = (t, z) => { const b = clamp((z - seat) / .55), r = W + .015 * b; return [-.02 - (r - .01) * Math.cos(t) * 1.0 - .085 * b, r * Math.sin(t)]; };
    const head = t => { const u = Math.abs(t) / A; return arms ? mix(.66, top, 1 - clamp((Math.abs(t) - .55) / .75) ** 1.6 * (Math.abs(t) > .55 ? 1 : 0)) : top - .16 * u ** 5; };
    const T = range(-A, A, 24), sheet = (o, k) => T.map(t => { const z = mix(seat - .02, head(t), k), [x, y] = plan(t, z); return [x - o * Math.cos(t), y + o * Math.sin(t), z]; });
    g.mat('restCane');
    const uv = (i, j) => [T[j] * W, i * .1];
    g.loft(range(0, 1, 5).map(k => sheet(0, k)), {uv}); g.loft(range(0, 1, 5).map(k => sheet(.016, k)), {uv, flip: true});
    g.mat('restCaneRod');
    g.tube(T.map(t => { const z = head(t), [x, y] = plan(t, z); return [x - .008 * Math.cos(t), y + .008 * Math.sin(t), z]; }), .015, 7, {caps: true});
    // Diamond worked in the back.
    g.tube([-1, 0, 1, 0, -1].map((u, i) => { const t = u * .34, z = plait[0] + [0, 1, 0, -1, 0][i] * plait[1], [x, y] = plan(t, z); return [x + .008, y, z]; }), .006, 5);
    for (const t of arms ? [-A, -.95, .95, A] : [-A, A]) g.tube([seat - .02, head(t)].map(z => { const [x, y] = plan(t, z); return [x - .008 * Math.cos(t), y + .008 * Math.sin(t), z]; }), .014, 6);
    // Seat.
    g.mat('restCane'); g.at(place(.0, 0, seat - .045), () => pad(g, .46, .46, .06, {dome: .35, e: 3.2, n: 24}));
    g.mat('restCaneRod'); g.at(place(0, 0, seat - .03), () => hoop(g, .47, .47, .014, {e: 3.2, n: 24}));
    if (arms) { g.mat('restCane'); for (const y of [-1, 1]) g.quad([.20, y > 0 ? .215 : -.215, .06], [0, 0, 0], [0, 0, 0]); g.mat('restCaneRod'); for (const y of [-1, 1]) { const [x, yy] = plan(y * A, .66); g.tube([[x, yy, .66], [.17, y * .235, .655], [.215, y * .23, .62], [.21, y * .215, .42]], .015, 7); g.tube([[.1, y * .235, .655], [.06, y * .23, .44]], .010, 6); } }
    // Legs, a hoop and a cross under the seat.
    for (const x of [-1, 1]) for (const y of [-1, 1]) g.tube([[x * .20, y * .20, 0], [x * .185, y * .185, seat - .03]], .015, 7);
    g.at(place(0, 0, .17), () => hoop(g, .40, .40, .011, {e: 5, n: 20}));
    for (const y of [-1, 1]) g.tube([[.19, y * .19, .17], [0, 0, .20], [-.19, -y * .19, .17]], .009, 6);
    for (const [a, b] of [[[1, -1], [1, 1]], [[-1, 1], [-1, -1]], [[1, 1], [-1, 1]], [[-1, -1], [1, -1]]]) g.tube(range(0, 1, 8).map(t => [mix(a[0], b[0], t) * .188, mix(a[1], b[1], t) * .188, .24 + .15 * Math.sin(t * PI)]), .009, 6);
  };
  const w = {material: 'restCane', evidence: H33 + '; The Shipbuilder April 1912, Fig. 3', status: 'photograph', solid: false, note: 'Weave simplified to a tile. Legs partly hidden in the photograph'};
  s.kind('restaurant/cane-side', {...w, label: 'Cane chair'}, g => cane(g, false));
  s.kind('restaurant/cane-arm', {...w, label: 'Cane armchair'}, g => cane(g, true));
  // The café's own: backs .84 m high over H1733's floor. Their true form waits for a maker.
  s.kind('restaurant/cafe-cane-side', {...w, label: 'Cane chair of the café', note: 'Height as photographed; weave and legs are still those of the plain cane chair'}, g => cane(g, false, .84, [.70, .055]));
  s.kind('restaurant/cafe-cane-arm', {...w, label: 'Cane armchair of the café', note: 'Height as photographed; the openwork is not made yet'}, g => cane(g, true, .84, [.70, .055]));
  const cafeTable = (g, round) => {
    g.step = 1; const a = .43, h = .765;
    if (round) { g.turn([[.40, h - .085], [.41, h - .08], [.41, h - .03], [.45, h - .022], [.458, h - .010], [.45, h], [.36, h]], 36); g.mat('restBaize'); g.turn([[.361, h - .001], [.2, h - .001], [0, h - .001]], 36); }
    else { const ring = (k, z) => Array.from({length: 32}, (_, i) => { const t = i / 32 * 2 * PI, c = Math.cos(t), q = Math.sin(t), e = (Math.abs(c) ** 9 + Math.abs(q) ** 9) ** (-1 / 9); return [k * e * c, k * e * q, z]; });
      g.loft([ring(.39, h - .085), ring(.40, h - .03), ring(.43, h - .022), ring(.435, h - .010), ring(.43, h), ring(.35, h)], {closeU: true, creaseRow: [1, 2]}); g.mat('restBaize'); g.loft([ring(.351, h - .001), ring(.18, h - .001), ring(.001, h - .001)], {closeU: true}); }
    g.mat('restOakPale'); const p = round ? .27 : .33;
    for (const x of [-1, 1]) for (const y of [-1, 1]) g.at(place(x * p, y * p, 0), () => g.turn([[0, 0], [.014, 0], [.020, .012], [.016, .03], [.022, .05], [.030, .56], [.036, .575], [.026, .59], [.036, .60], [.036, h - .08]], 10));
    void a;
  };
  const ct = {material: 'restOakPale', evidence: H33, status: 'photograph', solid: false, note: 'Dark inset top in a pale rim. Size from the plan'};
  s.kind('restaurant/cafe-square', {...ct, label: 'Square café table'}, g => cafeTable(g, false));
  s.kind('restaurant/cafe-round', {...ct, label: 'Round café table'}, g => cafeTable(g, true));

  // Trellis. Origin at the middle of the foot, facing +y, on a wall at y = 0.
  const slats = (g, x0, z0, x1, z1, pitch, {diag = true, w = .020, t = .013, y = 0} = {}) => {
    g.step = .3;
    const put = (a, b, up) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); if (l < .02) return; const e = [d[0] / l, d[1] / l], n = [-e[1] * w / 2, e[0] * w / 2], Y = y + t * (up ? 2 : 1), Y0 = y;
      const P = (p, s, yy) => [p[0] + n[0] * s, yy, p[1] + n[1] * s];
      const f = (A, B, C, D) => { const m = [B, D].map(q => q.map((v, k) => v - A[k])); g.quad(A, m[0], m[1]); void C; };
      f(P(b, -1, Y), P(a, -1, Y), 0, P(b, 1, Y)); f(P(a, -1, Y), P(b, -1, Y), 0, P(a, -1, Y0)); f(P(b, 1, Y), P(a, 1, Y), 0, P(b, 1, Y0)); };
    if (!diag) { const nx = Math.round((x1 - x0) / pitch), nz = Math.round((z1 - z0) / pitch); for (let i = 1; i < nx; i++) { const x = mix(x0, x1, i / nx); put([x, z0], [x, z1], true); } for (let i = 1; i < nz; i++) { const z = mix(z0, z1, i / nz); put([x0, z], [x1, z], false); } return; }
    for (const s of [1, -1]) for (let c = -(z1 - z0); c < (x1 - x0) + (z1 - z0); c += pitch * Math.SQRT2) {
      // x = x0 + c + s-side run; clip to the rectangle.
      const X = z => s > 0 ? x0 + c + (z - z0) : x1 - c - (z - z0), Z = x => s > 0 ? z0 + x - x0 - c : z0 + x1 - x - c;
      let za = z0, zb = z1; const lim = [Z(x0), Z(x1)].sort((p, q) => p - q); za = Math.max(za, lim[0]); zb = Math.min(zb, lim[1]); if (zb - za < .01) continue;
      put([X(za), za], [X(zb), zb], s > 0);
    }
  };
  const flatRing = (g, cx, cz, r, w, t, n = 24, y = 0, a0 = 0, a1 = 2 * PI) => { const T = range(a1, a0, n), c = (q, yy) => T.map(a => [cx + q * Math.cos(a), yy, cz + q * Math.sin(a)]);
    g.loft([c(r + w / 2, y), c(r + w / 2, y + t)]); g.loft([c(r + w / 2, y + t), c(r - w / 2, y + t)]); g.loft([c(r - w / 2, y + t), c(r - w / 2, y)]); };
  const tr = {material: 'restIvory', evidence: H33, status: 'photograph'};
  s.kind('restaurant/lattice', {...tr, label: 'Narrow lattice panel', note: 'Unit .30 by 1.70 m'}, g => slats(g, -.15, 0, .15, 1.7, .098));
  s.kind('restaurant/lattice-low', {...tr, label: 'Dado lattice with a rosette', note: 'Unit .80 by .40 m'}, g => {
    slats(g, -.4, 0, .4, .4, .092); for (const r of [.13, .085, .04]) flatRing(g, 0, .2, r, .014, .032, 24);
    for (let i = 0; i < 8; i++) g.at({X: [Math.cos(i * PI / 4), 0, Math.sin(i * PI / 4)], Y: [0, 1, 0], Z: [-Math.sin(i * PI / 4), 0, Math.cos(i * PI / 4)], o: [0, 0, .2], flip: false}, () => g.box([.03, .02, -.005], [.13, .03, .005], {skip: '-y'}));
  });
  s.kind('restaurant/arch', {...tr, label: 'Arched trellis', note: 'Unit .90 by 1.85 m, sprung at 1.43 m'}, g => {
    const W = .45, Z = 1.40;
    slats(g, -W, 0, W, Z, .1125, {diag: false, w: .016});
    for (const r of [.435, .305, .185]) flatRing(g, 0, Z, r, .024, .030, 22, 0, 0, PI);
    for (let i = 0; i <= 10; i++) { const a = i * PI / 10; g.at({X: [Math.cos(a), 0, Math.sin(a)], Y: [0, 1, 0], Z: [-Math.sin(a), 0, Math.cos(a)], o: [0, 0, Z], flip: false}, () => g.box([.19, .004, -.009], [.435, .018, .009], {skip: '-y'})); }
    g.box([-W, 0, Z - .012], [W, .020, Z + .012], {skip: '-y'});
  });
  s.kind('restaurant/circles', {...tr, label: 'Frieze of interlaced circles', note: 'Unit .48 m long, .16 m high'}, g => { for (let i = 0; i < 4; i++) flatRing(g, -.18 + i * .12, .08, .074, .011, i % 2 ? .010 : .016, 18); });
  s.kind('restaurant/ceiling-lattice', {...tr, label: 'Lattice of a ceiling bay', note: 'Unit 1 by .76 m. Hangs face down in the plane z = 0'}, g => { hung(g); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, -.38, 0], flip: false}, () => slats(g, -.5, 0, .5, .76, .118, {w: .026, t: .015})); });
  s.kind('restaurant/girder-lattice', {...tr, label: 'Lattice under the girder', note: 'Unit .90 by .25 m, face down at z = 0'}, g => { hung(g); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, -.125, 0], flip: false}, () => { slats(g, -.45, 0, .45, .25, .10, {w: .018}); for (const z of [0, .24]) g.box([-.45, 0, z], [.45, .022, z + .012], {skip: '-y'}); }); });
  s.kind('restaurant/wheel', {...tr, label: 'Wheel rosette of the ceiling', note: 'Face down at z = 0, .68 m across'}, g => { hung(g); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, 0, 0], flip: false}, () => {
    for (const [r, k] of [[.33, .022], [.285, .012], [.12, .018]]) flatRing(g, 0, 0, r, k, .030, 32);
    for (let i = 0; i < 12; i++) g.at({X: [Math.cos(i * PI / 6), 0, Math.sin(i * PI / 6)], Y: [0, 1, 0], Z: [-Math.sin(i * PI / 6), 0, Math.cos(i * PI / 6)], o: [0, 0, 0], flip: false}, () => g.box([.06, .008, -.007], [.32, .024, .007], {skip: '-y'}));
    flatRing(g, 0, 0, .045, .05, .034, 16);
  }); });
  s.kind('restaurant/globe', {material: 'brass', label: 'Bare lamp in a short holder', evidence: H33 + '; ' + H31, status: 'photograph', note: 'Hangs from z = 0'}, g => { hung(g);
    g.at(place(0, 0, -.075), () => g.turn([[.017, 0], [.022, .006], [.020, .02], [.014, .03], [.018, .045], [.040, .06], [.048, .075]], 14));
    g.mat('restBulb'); g.at(place(0, 0, -.155), () => g.turn([[0, 0], [.016, .004], [.029, .02], [.032, .036], [.026, .056], [.015, .078], [.013, .085]], 14));
  });
  s.kind('restaurant/ivy', {material: 'restIvy', label: 'Ivy', evidence: H33 + '; April 1912, p. 223', status: 'photograph', note: 'Growth is placed by eye. Unit .6 by .7 m on a wall at y = 0'}, g => {
    const r = seeded(7);
    for (let k = 0; k < 5; k++) { let x = (r() - .5) * .3, z = 0; const pts = [[x, .02, 0]]; for (let i = 0; i < 9; i++) { x += (r() - .5) * .12; z += .078; pts.push([x, .02 + r() * .025, z]); }
      g.mat('restCaneRod'); g.tube(pts, .0025, 3);
      for (const p of pts) for (let j = 0; j < 4; j++) { g.mat(r() < .3 ? 'restIvyPale' : 'restIvy'); const a = r() * 2 * PI, tilt = (r() - .5) * .9, n = [tilt, 1, (r() - .2) * .8], l = Math.hypot(...n), N = n.map(v => v / l), A = [Math.cos(a), -(Math.cos(a) * N[0] + Math.sin(a) * N[2]) / N[1], Math.sin(a)], m = Math.hypot(...A), U = A.map(v => v / m), S = [U[1] * N[2] - U[2] * N[1], U[2] * N[0] - U[0] * N[2], U[0] * N[1] - U[1] * N[0]], q = .042 + r() * .03;
        const o = [p[0] + (r() - .5) * .10, p[1] + .008 + r() * .03, p[2] + (r() - .5) * .06]; leafAt(g, o, U, S, q, q * .95, N, true); } }
  });

  // --- Private promenades ----------------------------------------------------
  s.kind('restaurant/recliner', {material: 'restCane', label: 'Cane long chair', evidence: H31, status: 'photograph', solid: true, note: 'Size from the plan'}, g => {
    g.step = 1; const W = .27;
    const P = [[-.62, .98], [-.55, .86], [-.36, .50], [-.26, .40], [.0, .37], [.28, .38], [.34, .40]];
    g.mat('restCane'); g.loft(P.map(([x, z]) => range(-W, W, 6).map(y => [x, y, z])), {both: false, flip: false});
    const Q = [[.34, .385], [.5, .36], [.72, .34]]; g.loft(Q.map(([x, z]) => range(-W, W, 4).map(y => [x, y, z])), {both: false});
    g.mat('restCaneRod');
    for (const y of [-W, W]) { g.tube(P.map(([x, z]) => [x, y, z]), .016, 7, {caps: true}); g.tube(Q.map(([x, z]) => [x, y, z]), .014, 6, {caps: true}); const o = y * 1.13;
      g.tube([[-.47, o, .70], [-.3, o, .665], [.12, o, .64], [.24, o, .62], [.28, o, .56], [.27, o, .38], [.29, o, 0]], .015, 7, {caps: true});
      g.mat('restCane'); for (const s of [1, -1]) g.quad([-.30, o - .002 * s, .40], [.55, 0, 0], [0, 0, .24], {back: s * y > 0}); g.mat('restCaneRod');
      g.tube([[-.36, y, .5], [-.40, o, 0]], .015, 7); g.tube([[.66, y, .34], [.68, y, 0]], .013, 6); g.tube([[-.39, o, .16], [.285, o, .16]], .010, 6); g.tube(range(0, 1, 8).map(t => [mix(-.38, .28, t), o, .18 + .16 * Math.sin(t * PI)]), .009, 5); }
    for (const [x, z] of [[-.62, .98], [.34, .39], [.72, .34], [.285, .16], [-.39, .16], [.68, .12]]) bar(g, [x, -W, z], [x, W, z], .012);
  });
  s.kind('restaurant/planter', {material: 'restIvory', label: 'Palm in a square tub', evidence: H31, status: 'photograph', solid: false, note: 'Fronds are placed by eye'}, g => {
    g.step = 1; g.box([-.17, -.17, .03], [.17, .17, .36], {bevel: .008}); g.mat('restTimber'); for (const z of [0, .33]) g.box([-.185, -.185, z], [.185, .185, z + .045], {bevel: .006}); for (const x of [-1, 1]) for (const y of [-1, 1]) g.box([x * .185, y * .185, .04], [x * .15, y * .15, .34], {bevel: .004});
    g.mat('soot'); g.quad([-.15, -.15, .377], [.3, 0, 0], [0, .3, 0]); palm(g, .37, 15, 1.0, 5);
  });
  s.kind('restaurant/palm', {material: 'restOak', label: 'Palm on a stand', evidence: F4, status: 'photograph', note: 'Stand inferred'}, g => {
    g.step = 1; for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; g.tube([[.13 * Math.cos(a), .13 * Math.sin(a), 0], [.09 * Math.cos(a), .09 * Math.sin(a), .35], [.11 * Math.cos(a), .11 * Math.sin(a), .66]], .013, 6); } g.at(place(0, 0, .65), () => g.turn([[0, 0], [.15, 0], [.16, .012], [.15, .025], [0, .025]], 18)); g.at(place(0, 0, .2), () => g.turn([[0, 0], [.10, 0], [.10, .015], [0, .015]], 14));
    g.mat('brass'); g.at(place(0, 0, .675), () => g.turn([[.09, 0], [.115, .03], [.13, .12], [.125, .16], [.135, .17], [.12, .17], [.11, .14], [0, .14]], 18)); palm(g, .80, 13, .85, 11);
  });
  function palm(g, z0, n, R, seed) {
    const r = seeded(seed);
    for (let k = 0; k < n; k++) { const a = k * 2.399 + r() * .3, l = R * (.55 + .4 * r()), up = .55 + .5 * r(), rib = range(0, 1, 9).map(t => [Math.cos(a) * l * .75 * t ** 1.1, Math.sin(a) * l * .75 * t ** 1.1, z0 + l * up * 1.35 * Math.sin(t * PI * .62)]);
      g.mat('restIvyPale'); g.tube(rib, t => .0055 * (1 - t * .7), 4);
      for (let i = 2; i < rib.length; i++) for (let h = 0; h < 2; h++) for (const s of [-1, 1]) { const q = Math.min(rib.length - 1.01, i - h * .5), j = Math.floor(q), p = rib[j].map((v, c) => mix(v, rib[j + 1]?.[c] ?? v, q - j)), T = rib[Math.min(rib.length - 1, j + 1)].map((v, c) => v - rib[Math.max(0, j)][c]), L = Math.hypot(...T), F = T.map(v => v / L), side = [-Math.sin(a) * s, Math.cos(a) * s, 0], A = [0, 1, 2].map(c => F[c] * .62 + side[c] * .72 + (c === 2 ? -.18 : 0)), m = Math.hypot(...A), U = A.map(v => v / m), N0 = [F[1] * side[2] - F[2] * side[1], F[2] * side[0] - F[0] * side[2], F[0] * side[1] - F[1] * side[0]].map(v => v * s), N = N0[2] < 0 ? N0.map(v => -v) : N0, S = [U[1] * N[2] - U[2] * N[1], U[2] * N[0] - U[0] * N[2], U[0] * N[1] - U[1] * N[0]];
        g.mat(i % 3 ? 'restIvy' : 'restIvyPale'); leafAt(g, p, U, S, l * .26 * Math.sin(Math.min(1, i / 9 + .12) * PI * .85 + .25), .020, N, true); } }
  }
  s.kind('restaurant/flowerbox', {material: 'restIvory', label: 'Flower box', evidence: 'April 1912, Fig. 1 shows plants on the promenade', status: 'inferred', note: 'The box and its flowers are inferred. .8 m long, back at y = 0'}, g => {
    g.step = 1; g.box([-.4, 0, 0], [.4, .17, .17], {bevel: .008}); g.mat('restTimber'); for (const x of [-.4, -.13, .13, .4]) g.box([x - .012, .165, 0], [x + .012, .178, .17]); g.mat('soot'); g.quad([-.38, .02, .171], [.76, 0, 0], [0, .13, 0]);
    const r = seeded(3); for (let i = 0; i < 90; i++) { const x = (r() - .5) * .74, y = .085 + (r() - .5) * .12, z = .17 + r() * .14, a = r() * 6.28; g.mat(i % 3 ? 'restIvyPale' : 'restIvy'); leafAt(g, [x, y, z], [Math.cos(a) * .8, Math.sin(a) * .8, .6], [-Math.sin(a), Math.cos(a), 0], .07, .045, [-Math.cos(a) * .6, -Math.sin(a) * .6, .8], true); }
    for (let i = 0; i < 30; i++) { const x = -.36 + .72 * (i + .8 * r()) / 30, y = .025 + r() * .12, z = .26 + r() * .08, lean = [(r() - .5) * .5, .15 + (r() - .3) * .7, 1]; g.mat('store/leaf-carnation'); g.tube([[x, .085, .17], [x, (y + .085) / 2, z - .05], [x - lean[0] * .018, y - lean[1] * .018, z - .018]], .0014, 4); bloom(g, [x, y, z], lean, .021 + .006 * r(), r, {mat: i % 4 ? PINK : PALE}); }
  });
  s.kind('restaurant/deck-table', {material: 'restCaneRod', label: 'Promenade table', evidence: 'H&W st0282: Titanic’s starboard private promenade', status: 'photograph', solid: true, note: 'Legs inferred. Size from the plan'}, g => {
    g.step = 1; const h = .73; g.mat('restOakPale'); g.box([-.56, -.37, h - .03], [.56, .37, h], {bevel: .008}); g.mat('restCaneRod'); g.box([-.52, -.33, h - .10], [.52, .33, h - .03], {skip: '-z+z'});
    for (const x of [-.48, .48]) for (const y of [-.3, .3]) bar(g, [x, y, 0], [x, y, h - .03], .018, 8); g.at(place(0, 0, .22), () => hoop(g, .97, .60, .012, {e: 12, n: 24})); g.at(place(0, 0, .23), () => { g.mat('restCane'); g.box([-.47, -.29, 0], [.47, .29, .012]); });
  });

  // --- Reception room --------------------------------------------------------
  const bergere = (g, w, silk, wood, {sofa = false, d = .60, hb = .99} = {}) => {
    g.step = 1; const seat = .43, half = w / 2, rows = 7;
    g.mat(wood);
    for (const y of [-1, 1]) leg(g, d / 2 - .05, y * (half - .05), .31, .024, 10); for (const y of [-1, 1]) quadLeg(g, -d / 2 + .06, y * (half - .08), .31, .036, .026); if (sofa) leg(g, d / 2 - .05, 0, .31, .024, 10);
    const N = 32, plan = t => { const e = sofa ? 6 : 3.2, a = t * PI * .5 * 1.0, c = Math.cos(a), q = Math.sin(a), k = (Math.abs(c) ** e + Math.abs(q) ** e) ** (-1 / e); return [-d * .5 * k * c * 1.0 + 0, half * k * q]; };
    // Wrap: across the back and forward along both arms.
    const line = [...range(0, 1, 4).map(t => [mix(d / 2 - .06, 0, t), -half]), ...range(-1, 1, N).map(plan), ...range(0, 1, 4).map(t => [mix(0, d / 2 - .06, t), half])].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .004);
    // High oval back that falls in a long curve to low arms (Fig. 4).
    const top = p => { const u = clamp((p[0] + d * .5) / (d * .62)), c = Math.cos(clamp(p[1] / half, -1, 1) * PI / 2), v = sofa ? .10 : .05; return mix(hb - v + v * c ** .6, .655, u * u * (3 - 2 * u)) - .02 * clamp((p[0] - d * .12) / (d * .3)); };
    const nrm = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    // `line` runs from starboard arm round the back to port arm; inside is on its right.
    const wall = (o, k, z0 = seat - .02) => line.map((p, i) => { const z = mix(z0, top(p) - .02, k), out = .05 * k ** 2 * (p[0] < 0 ? 1 : .3); return [p[0] - nrm[i][0] * (o - out) * -1 * -1, p[1] - nrm[i][1] * (o - out), z]; });
    g.mat(silk);
    g.loft(range(0, 1, rows).map(k => wall(.055 - .02 * Math.sin(k * PI) + .03 * Math.sin(k * PI), k)), {flip: false}); g.loft(range(0, 1, 4).map(k => wall(0, k, .33)), {flip: true});
    g.mat(wood);
    g.tube(line.map((p, i) => { const q = wall(.025, 1)[i]; return [q[0], q[1], top(p) - .012]; }), .021, 8, {caps: true});
    g.mould([[0, 0], [.010, .008], [.010, .05], [0, .06]], [...line].map(([x, y]) => [x, y, .30]), {up: [0, 0, 1]});
    for (const y of [-1, 1]) g.tube([[d / 2 - .055, y * (half - .022), .30], [d / 2 - .06, y * (half - .022), .45], [d / 2 - .07, y * (half - .018), .56], [d / 2 - .06, y * (half - .015), .625]], .019, 8);
    g.box([d / 2 - .06, -half + .01, .30], [d / 2 - .02, half - .01, .36], {bevel: .008});
    // Crest carved at the middle of the back.
    for (const y of sofa ? [-half * .5, 0, half * .5] : [0]) for (let i = -2; i <= 2; i++) leafAt(g, [-d * .5 + .03 - .045, y + i * .012, hb - .012], [.0, i * .32, .9], [0, .9, -i * .32], .055 - Math.abs(i) * .008, .026, [1, 0, 0]);
    g.mat(silk); const c = sofa ? 2 : 1; for (let i = 0; i < c; i++) g.at(place(.02, c === 1 ? 0 : (i - .5) * (w - .14) / 2, .34), () => pad(g, d - .10, (w - .13) / c, .13, {dome: .35, e: 5}));
  };
  const re = {evidence: F4, status: 'photograph', solid: true, note: 'Silk of carmine colour, April 1912, p. 224. The carving is reduced to a crest'};
  s.kind('restaurant/carmine', {...re, material: 'restCarmine', label: 'Carmine armchair'}, g => bergere(g, .60, 'restCarmine', 'restMahogany'));
  s.kind('restaurant/carmine-settee', {...re, material: 'restCarmine', label: 'Carmine settee'}, g => bergere(g, 1.51, 'restCarmine', 'restMahogany', {sofa: true, d: .64}));
  s.kind('restaurant/round-table', {material: 'restMahogany', label: 'Round table', evidence: F4, status: 'photograph', solid: true}, g => {
    g.step = 1; const h = .72; g.turn([[.30, h - .10], [.305, h - .09], [.305, h - .035], [.335, h - .026], [.345, h - .013], [.335, h], [0, h]], 32); g.turn([[0, h - .09], [.302, h - .098]], 24); g.mat('restGilt'); g.turn([[.3065, h - .07], [.310, h - .065], [.3065, h - .06]], 32); g.mat('restMahogany');
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; leg(g, .25 * Math.cos(a), .25 * Math.sin(a), h - .09, .022, 10); } g.at(place(0, 0, .2), () => g.turn([[0, 0], [.17, 0], [.18, .008], [.17, .016], [0, .016]], 20));
  });
  s.kind('restaurant/low-table', {material: 'restMahogany', label: 'Low table', evidence: 'Titanic plan', status: 'inferred', solid: true, note: 'Form follows the round tables of Fig. 4'}, g => { g.step = 1; const h = .55; g.box([-.46, -.23, h - .024], [.46, .23, h], {bevel: .008}); g.box([-.42, -.19, h - .09], [.42, .19, h - .024]); for (const x of [-1, 1]) for (const y of [-1, 1]) quadLeg(g, x * .40, y * .17, h - .024); });
  s.kind('restaurant/dish', {material: 'restGilt', label: 'Shallow cut glass ceiling light', evidence: F4, status: 'photograph', note: 'Set against the ceiling at z = 0'}, g => { hung(g);
    g.at(place(0, 0, -.045), () => g.turn([[.165, 0], [.180, .004], [.190, .018], [.182, .030], [.196, .045]], 32)); g.mat('restCrystalLit');
    const n = 40, ring = (r, z) => Array.from({length: n}, (_, i) => { const t = i / n * 2 * PI, k = r * (i % 2 ? 1 : .955); return [k * Math.cos(t), k * Math.sin(t), z]; }); g.loft([ring(.001, -.115), ring(.06, -.108), ring(.12, -.082), ring(.166, -.045)], {closeU: true}); g.mat('restGilt'); g.at(place(0, 0, -.135), () => g.turn([[0, 0], [.012, .012], [.008, .024], [.014, .03]], 10));
  });

  // --- Suites ----------------------------------------------------------------
  const st = {evidence: H32, status: 'photograph', solid: true};
  s.kind('restaurant/shield', {...st, solid: false, material: 'restMahogany', label: 'Shield-back chair', note: 'Mahogany inferred from its dark tone'}, g => {
    g.step = 1; for (const y of [-1, 1]) { quadLeg(g, .20, y * .215, .42, .04, .024); g.tube([[-.27, y * .19, 0], [-.215, y * .18, .25], [-.20, y * .18, .44], [-.225, y * .10, .55]], .016, 6); }
    g.box([-.22, -.22, .36], [.23, .22, .425], {bevel: .008}); g.mat('restChintz'); g.at(place(.005, 0, .425), () => pad(g, .43, .44, .055, {e: 6})); g.mat('restMahogany');
    at(g, [-.245, 0, .73], [1, 0, .16], [0, 1, 0], () => {
      const R = [[0, .225, 0], [.07, .215, 0], [.13, .168, 0], [.19, .155, 0], [.238, .172, 0], [.236, .08, 0], [.218, -.03, 0], [.175, -.135, 0], [.10, -.21, 0], [0, -.24, 0]], L = R.slice(1, -1).reverse().map(([x, y]) => [-x, y, 0]);
      g.tube(soft([...R, ...L], 4, true), .0135, 7);
      // Pierced splat: ribs that spread from a carved foot.
      for (const u of [-1, -.36, .36, 1]) g.tube(soft([[u * .028, -.225, 0], [u * .045, -.13, .003], [u * .030, -.05, .004], [u * .085, .07, .004], [u * .100, .150 + .055 * (1 - Math.abs(u)), 0]], 4), .0075, 6);
      for (const [y, r] of [[-.045, .030], [.075, .024]]) g.at(place(0, y, .004), () => g.turn([[r, 0], [r * .8, .008], [r * .4, .010], [0, .006]], 12));
    });
    for (const y of [-1, 1]) g.tube(soft([[-.225, y * .225, .69], [-.10, y * .262, .685], [.03, y * .270, .665], [.085, y * .268, .625], [.075, y * .258, .55], [.12, y * .245, .47], [.15, y * .235, .41]], 4), .0135, 7);
  });
  s.kind('restaurant/tapestry-chair', {material: 'restCream', label: 'Louis Seize armchair', evidence: 'The Shipbuilder 1911, Fig. 95', status: 'sister', ship: 'Olympic', solid: false, note: 'Square back and seat in a figured cover'}, g => {
    g.step = 1; g.mat('restSatin'); for (const y of [-1, 1]) { leg(g, .23, y * .24, .36, .023, 10); quadLeg(g, -.22, y * .22, .36, .036, .026); g.tube([[-.22, y * .235, .36], [-.25, y * .235, .98]], .019, 6); g.tube([[-.24, y * .25, .68], [.04, y * .27, .665], [.12, y * .27, .64], [.10, y * .265, .56], [.16, y * .255, .40]], .016, 7); }
    g.box([-.24, -.25, .33], [.26, .25, .39], {bevel: .008}); g.box([-.268, -.24, .95], [-.235, .24, .99], {bevel: .01}); g.mat('restRose'); g.at(place(.01, 0, .38), () => pad(g, .48, .48, .085, {e: 6})); at(g, [-.236, 0, .725], [1, 0, .05], [0, 1, 0], () => pad(g, .43, .42, .04, {e: 8})); at(g, [-.250, 0, .725], [-1, 0, -.05], [0, -1, 0], () => pad(g, .43, .42, .012, {e: 8, n: 12}));
  });
  s.kind('restaurant/high-chair', {material: 'restSatin', label: 'Louis Quatorze chair', evidence: 'The Shipbuilder 1911, Fig. 96', status: 'sister', ship: 'Olympic', solid: false, note: 'High square back in brocade'}, g => {
    g.step = 1; for (const y of [-1, 1]) { g.tube([[.23, y * .23, 0], [.25, y * .24, .03], [.21, y * .23, .2], [.24, y * .235, .38]], .020, 7); quadLeg(g, -.22, y * .22, .38, .036, .03); g.tube([[-.22, y * .23, .38], [-.28, y * .23, 1.10]], .018, 6); g.tube([[-.24, y * .25, .70], [.06, y * .28, .68], [.16, y * .28, .64], [.12, y * .27, .56], [.18, y * .25, .40]], .017, 7); }
    for (const y of [-1, 1]) g.tube([[.22, y * .23, .15], [0, 0, .18], [-.22, -y * .22, .15]], .014, 6); g.box([-.24, -.245, .34], [.26, .245, .40], {bevel: .01}); g.tube(range(-1, 1, 10).map(u => [-.282, u * .235, 1.10 + .035 * Math.cos(u * PI / 2)]), .018, 6); g.mat('restRose'); g.at(place(.01, 0, .39), () => pad(g, .48, .47, .085, {e: 6})); at(g, [-.245, 0, .79], [1, 0, .085], [0, 1, 0], () => pad(g, .43, .56, .04, {e: 8})); at(g, [-.262, 0, .79], [-1, 0, -.085], [0, -1, 0], () => pad(g, .43, .56, .012, {e: 8, n: 12}));
  });
  s.kind('restaurant/settee', {...st, material: 'restChintz', label: 'Settee in a figured cover'}, g => bergere(g, 1.48, 'restChintz', 'restMahogany', {sofa: true, d: .64, hb: .90}));
  s.kind('restaurant/settee-rose', {material: 'restRose', label: 'Settee', evidence: 'The Shipbuilder 1911, Figs. 95 and 96', status: 'sister', ship: 'Olympic', solid: true}, g => bergere(g, 1.48, 'restRose', 'restSatin', {sofa: true, d: .64, hb: .95}));
  s.kind('restaurant/easy', {...st, material: 'restChintz', label: 'Easy chair'}, g => bergere(g, .68, 'restChintz', 'restMahogany', {d: .66, hb: .95}));
  for (const [name, cover, hem] of [['restaurant/parlour-table', 'restGreen', .30], ['restaurant/parlour-table-white', 'restDamask', .52]]) s.kind(name, {...st, solid: false, material: cover, label: 'Round table with a cloth', note: 'Diameter 1.27 m from the plan'}, g => {
    g.step = 1; const h = .74, n = 48, ring = (k, z, f) => Array.from({length: n}, (_, i) => { const t = i / n * 2 * PI, r = .635 * k * (1 + f * Math.cos(t * 12)); return [r * Math.cos(t), r * Math.sin(t), z]; });
    g.mat(cover); g.loft([ring(1.03, h - hem, .03), ring(1.012, h - .12, .012), ring(1, h - .012, 0), ring(.985, h, 0), ring(.5, h, 0), ring(.001, h, 0)], {closeU: true, uv: (i, j) => { const t = j / n * 2 * PI, r = [.95, .77, .65, .62, .32, 0][i]; return [r * Math.cos(t), r * Math.sin(t)]; }});
    g.mat('restMahogany'); g.turn([[0, .1], [.09, .12], [.06, .25], [.08, .4], [.06, h - .035]], 12); g.turn([[0, h - .035], [.61, h - .035], [.61, h - .006]], 24); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; g.tube([[0, 0, .2], [.22 * Math.cos(a), .22 * Math.sin(a), .13], [.42 * Math.cos(a), .42 * Math.sin(a), .025]], .028, 6, {caps: true}); }
    // The flowers are an object of their own, set down with the table: prop/vase-flowers.
  });
  const desk = (g, wood) => { g.step = 1; const h = .76, W = .755, D = .33; g.mat(wood); g.box([-D, -W, h - .025], [D, W, h], {bevel: .008}); g.box([-D + .02, -W + .02, h - .16], [D - .02, W - .02, h - .025], {bevel: .004}); g.mat('restBaize'); g.box([-D + .06, -W + .07, h], [D - .06, W - .07, h + .003]); g.mat(wood);
    for (const x of [-1, 1]) for (const y of [-1, 1]) quadLeg(g, x * (D - .045), y * (W - .045), h - .15, .05, .028); g.at(place(D - .02, 0, 0, -PI / 2), () => { g.mat('brass'); for (const x of [-.48, 0, .48]) { frame(g, rect(x - .22, h - .145, x + .22, h - .04), 0, [[0, 0], [0, .004], [-.006, .004], [-.006, 0]]); g.box([x - .03, 0, h - .098], [x + .03, .014, h - .088]); } });
    g.mat(wood); g.box([-D + .02, -W + .06, h], [-D + .20, W - .06, h + .20], {bevel: .006}); g.at(place(-D + .20, 0, 0, -PI / 2), () => { g.mat('dark'); for (let i = 0; i < 6; i++) face(g, -.66 + i * .222, h + .02, -.66 + i * .222 + .19, h + .18, .002); }); g.mat('restNapkin'); g.box([-.02, -.12, h + .003], [.22, .12, h + .006]); g.mat('brass'); g.at(place(.05, .3, h), () => g.turn([[0, 0], [.04, 0], [.035, .03], [.015, .045], [0, .045]], 12)); };
  s.kind('restaurant/desk', {...st, material: 'restMahogany', label: 'Writing table', note: 'Back of the desk to the wall. Pigeon holes inferred'}, g => desk(g, 'restMahogany'));
  s.kind('restaurant/desk-satin', {material: 'restSatin', label: 'Writing table', evidence: 'The Shipbuilder 1911, Fig. 96', status: 'sister', ship: 'Olympic', solid: true}, g => desk(g, 'restSatin'));
  const cabinet = (g, wood, glazed) => { g.step = 1; const W = .54, D = .25; g.mat(wood); g.box([-D, -W, .07], [D, W, .86], {bevel: .008}); g.box([-D - .005, -W - .02, .86], [D + .02, W + .02, .89], {bevel: .008}); for (const y of [-1, 1]) for (const x of [-1, 1]) g.box([x * D, y * W, 0], [x * (D - .05), y * (W - .05), .07]);
    g.at(place(D, 0, 0, -PI / 2), () => { for (const x of [-1, 1]) { const q = [x < 0 ? -W + .04 : .02, x < 0 ? -.02 : W - .04]; g.mat(glazed ? 'mirror' : wood); face(g, q[0], .12, q[1], .80, .002); g.mat('restGilt'); frame(g, rect(q[0], .12, q[1], .80, .03), .002, SMALL); } }); g.mat('restCrystal'); for (const y of [-.4, .4]) g.at(place(0, y, .89), () => g.turn([[0, 0], [.05, 0], [.025, .03], [.05, .12], [.03, .2], [.045, .24], [0, .235]], 14)); g.mat('china'); g.at(place(0, 0, .89), () => g.turn([[0, 0], [.06, 0], [.10, .06], [.13, .09], [.12, .09], [.08, .05], [0, .03]], 18)); };
  s.kind('restaurant/cabinet', {...st, material: 'restMahogany', label: 'Sideboard cabinet'}, g => cabinet(g, 'restMahogany', true));
  s.kind('restaurant/cabinet-satin', {material: 'restSatin', label: 'Sideboard', evidence: 'The Shipbuilder 1911, Fig. 96', status: 'sister', ship: 'Olympic', solid: true}, g => cabinet(g, 'restSatin', false));
  s.kind('restaurant/lamp-desk', {material: 'brass', label: 'Table lamp', evidence: H32, status: 'photograph'}, g => { g.turn([[0, 0], [.06, 0], [.055, .015], [.015, .03], [.012, .26], [0, .26]], 14); spider(g, .247, .117); g.mat('restCrystalLit'); g.at(place(0, 0, .24), () => { const n = 24, R = (r, z) => Array.from({length: n}, (_, i) => [r * Math.cos(i / n * 2 * PI), r * Math.sin(i / n * 2 * PI), z]); g.loft([R(.12, 0), R(.10, .06), R(.05, .11), R(.02, .12)], {closeU: true, both: false}); }); });
  s.kind('restaurant/sconce', {material: 'restGilt', label: 'Two-light bracket with shades', evidence: H32, status: 'photograph', note: 'Wall at x = 0'}, g => {
    g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false}, () => g.turn([[.04, 0], [.036, .010], [.02, .018], [0, .022]], 14)); g.at(place(.012, 0, 0), () => g.turn([[0, -.10], [.008, -.08], [.012, 0], [.008, .09], [0, .12]], 8));
    for (const y of [-1, 1]) { g.tube(range(0, 1, 10).map(t => [.02 + .08 * Math.sin(t * PI * .55), y * .10 * Math.sin(t * PI * .5), -.05 * Math.sin(t * PI) + .02 * t]), .006, 6); g.at(place(.10, y * .10, .02), () => { g.turn([[0, -.01], [.022, 0], [.022, .005], [.009, .01], [.009, .06], [0, .06]], 10); spider(g, .059, .053, {thick: .0012}); g.mat('restShade'); const n = 20, R = (r, z) => Array.from({length: n}, (_, i) => [r * Math.cos(i / n * 2 * PI), r * Math.sin(i / n * 2 * PI), z]); g.loft([R(.056, .055), R(.026, .125)], {closeU: true, both: false}); g.mat('restGilt'); }); }
  });
  const bed = (g, wide, wood, cover) => { g.step = .5; const L = .985, W = wide / 2; g.mat(wood);
    for (const [x, h] of [[-L, 1.18], [L, .84]]) { const s = x < 0 ? 1 : -1; g.at(place(x, 0, 0, x < 0 ? -PI / 2 : PI / 2), () => { g.at(place(0, 0, 0), () => { plate(g, arched(-W, .22, W, h, .10), .04); const pts = arched(-W, .22, W, h, .10); g.mould([[0, -.0], [.012, .006], [.012, .034], [0, .04]], pts.map(([a, z]) => [a, 0, z]), {closed: true, up: [0, 1, 0]}); g.at(place(0, 0, 0, PI), () => plate(g, arched(-W, .22, W, h, .10), 0)); g.mat('restGilt'); frame(g, arched(-W + .08, .30, W - .08, h - .08, .08), .04, SMALL); frame(g, oval(0, h - .22, .10, .06, 20), .041, SMALL); g.mat(wood); }); }); void s; for (const y of [-1, 1]) g.at(place(x + (x < 0 ? .02 : -.02), y * (W - .01), 0), () => g.turn([[.02, 0], [.028, .03], [.028, h - .10], [.034, h - .09], [.02, h - .06], [.03, h - .03], [0, h]], 10)); }
    for (const y of [-1, 1]) g.box([-L, y * W, .24], [L, y * (W - .03), .40], {bevel: .006}); g.mat('linen'); g.at(place(0, 0, .36), () => pad(g, 1.90, wide - .08, .20, {e: 14, dome: .12, n: 32, round: .04})); g.mat(cover); g.at(place(.18, 0, .385), () => pad(g, 1.56, wide - .045, .20, {e: 14, dome: .15, n: 32, round: .04})); g.mat('linen'); g.at(place(-.70, 0, .53), () => pad(g, .42, wide - .26, .13, {e: 5, dome: .5, n: 24, round: .03})); g.box([-.60, -W + .03, .575], [-.46, W - .03, .592], {bevel: .006}); };
  const arched = (x0, z0, x1, z1, rise) => { const c = (x0 + x1) / 2, w = (x1 - x0) / 2; return [[x0, z0], ...range(PI, 0, 12).map(t => [c + w * Math.cos(t), z1 - rise + rise * Math.sin(t)]), [x1, z0]]; };
  const bd = {evidence: 'The Shipbuilder 1911, Figs. 97 and 98', status: 'sister', ship: 'Olympic', solid: false, note: 'Width from Titanic’s plan. Carving reduced to mouldings'};
  s.kind('restaurant/bed-wide', {...bd, material: 'restMahogany', label: 'Bedstead, 4 ft'}, g => bed(g, 1.219, 'restMahogany', 'restBlue'));
  s.kind('restaurant/bed', {...bd, material: 'restMahogany', label: 'Bedstead, 2 ft 9 in'}, g => bed(g, .84, 'restMahogany', 'restBlue'));
  s.kind('restaurant/bed-wide-white', {...bd, material: 'restCream', label: 'Bedstead, 4 ft'}, g => bed(g, 1.219, 'restCream', 'restRose'));
  s.kind('restaurant/bed-white', {...bd, material: 'restCream', label: 'Bedstead, 2 ft 9 in'}, g => bed(g, .84, 'restCream', 'restRose'));
  s.kind('restaurant/wash', {material: 'restMahogany', label: 'Washstand', evidence: 'Titanic plan; The Shipbuilder 1911, Figs. 97 and 98', status: 'inferred', solid: true, note: 'Marble top with a basin and a mirror over it. Fittings inferred'}, g => {
    g.step = 1; const W = .325, D = .24; g.box([-D, -W, .06], [D, W, .76], {bevel: .008}); g.at(place(D, 0, 0, -PI / 2), () => { g.mat('restGilt'); for (const x of [-1, 1]) frame(g, rect(x < 0 ? -W + .03 : .012, .10, x < 0 ? -.012 : W - .03, .70), .001, SMALL); }); g.mat('marble'); g.box([-D - .005, -W - .01, .76], [D + .015, W + .01, .785], {bevel: .005}); g.box([-D - .005, -W, .785], [-D + .015, W, .93], {bevel: .004});
    g.mat('china'); g.at({...place(.02, 0, .786), X: [.78, 0, 0]}, () => g.turn([[.19, 0], [.195, .006], [.18, .008], [.16, -.0], [.10, .002], [0, .001]], 24)); g.mat('brass'); for (const y of [-.07, .07]) g.at(place(-.17, y, .785), () => { g.turn([[.012, 0], [.010, .05], [.022, .055], [.022, .065], [0, .068]], 8); g.tube([[0, 0, .04], [.06, -y * .3, .045], [.075, -y * .4, .025]], .007, 6); });
    g.mat('restCrystal'); for (const y of [-.24, .24]) g.at(place(-.14, y, .785), () => g.turn([[0, 0], [.03, 0], [.034, .09], [.03, .09], [0, .01]], 10));
  });
  s.kind('restaurant/toilet', {material: 'restMahogany', label: 'Dressing table with a round glass', evidence: 'The Shipbuilder 1911, Fig. 97', status: 'sister', ship: 'Olympic', solid: true}, g => {
    g.step = 1; const W = .435, D = .23, h = .74; g.box([-D, -W, h - .16], [D, W, h], {bevel: .008}); for (const x of [-1, 1]) for (const y of [-1, 1]) quadLeg(g, x * (D - .035), y * (W - .035), h - .15, .045, .026); g.at(place(D, 0, 0, -PI / 2), () => { g.mat('restGilt'); for (const x of [-1, 1]) frame(g, rect(x < 0 ? -W + .03 : .012, h - .14, x < 0 ? -.012 : W - .03, h - .03), .001, SMALL); });
    g.mat('restMahogany'); for (const y of [-1, 1]) g.tube([[-.14, y * .31, h], [-.14, y * .33, h + .25], [-.14, y * .30, h + .42]], .014, 7, {caps: true}); at(g, [-.13, 0, h + .36], [1, 0, .08], [0, 1, 0], () => { g.tube(range(0, 2 * PI, 32).map(t => [.285 * Math.cos(t), .285 * Math.sin(t), 0]), .018, 7); g.mat('mirror'); g.turn([[.28, .004], [.15, .004], [0, .004]], 32); g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0], flip: false}, () => { g.mat('restMahogany'); g.turn([[.28, .004], [0, .004]], 24); }); });
    g.mat('silver'); for (const [x, y] of [[.05, -.22], [.09, -.1], [.04, .2]]) g.at(place(x, y, h), () => g.turn([[0, 0], [.028, 0], [.03, .03], [.02, .045], [0, .05]], 10)); g.box([.07, .05, h], [.10, .22, h + .012], {bevel: .004});
  });
  s.kind('restaurant/wardrobe', {material: 'restMahogany', label: 'Wardrobe', evidence: 'Titanic plan', status: 'inferred', solid: true, note: 'Form inferred'}, g => { g.step = .6; const W = .395, D = .26, h = 2.05; g.box([-D, -W, 0], [D, W, h], {bevel: .008}); g.box([-D, -W - .03, h], [D + .03, W + .03, h + .06], {bevel: .012}); g.at(place(D, 0, 0, -PI / 2), () => { for (const x of [-1, 1]) { const a = x < 0 ? -W + .03 : .012, b = x < 0 ? -.012 : W - .03; g.mat('restMahogany'); frame(g, rect(a, .12, b, .8), .001, SMALL); g.mat('mirror'); face(g, a, .86, b, h - .06, .003); g.mat('restMahogany'); frame(g, rect(a, .86, b, h - .06), .001, SMALL); } g.mat('brass'); g.box([-.035, 0, .95], [-.022, .02, 1.05]); }); });
  s.kind('restaurant/bath', {material: 'enamel', label: 'Bath', evidence: 'Titanic plan', status: 'inferred', solid: false, note: 'Roll-top bath 1.62 m long, as fitted in private bathrooms'}, g => {
    const n = 40, R = (l, b, z, e = 3) => Array.from({length: n}, (_, i) => { const t = i / n * 2 * PI, c = Math.cos(t), q = Math.sin(t), k = (Math.abs(c) ** e + Math.abs(q) ** e) ** (-1 / e); return [l * k * c, b * k * q, z]; });
    g.loft([R(.60, .20, .14), R(.70, .26, .22), R(.765, .295, .45), R(.775, .30, .57), R(.81, .33, .585), R(.812, .332, .605), R(.79, .31, .615), R(.755, .28, .60), R(.74, .27, .45), R(.66, .23, .25), R(.5, .15, .20), R(.001, .001, .195)], {closeU: true}); g.mat('brass'); for (const x of [-.55, .55]) for (const y of [-.17, .17]) g.at(place(x, y, 0), () => g.turn([[.03, 0], [.035, .02], [.018, .06], [.03, .16]], 8)); for (const y of [-.07, .07]) g.tube([[.80, y, 0], [.80, y, .66], [.76, y, .69], [.70, y, .67]], .012, 7, {caps: true}); bar(g, [.80, -.07, .66], [.80, .07, .66], .012);
  });
  s.kind('restaurant/wc', {material: 'china', label: 'Water closet', evidence: 'Titanic plan', status: 'inferred', solid: false, note: 'Fitting inferred'}, g => { const n = 28, R = (l, b, z, x = .05) => Array.from({length: n}, (_, i) => { const t = i / n * 2 * PI; return [x + l * Math.cos(t), b * Math.sin(t), z]; }); g.loft([R(.15, .11, 0, -.05), R(.12, .09, .12, -.04), R(.19, .16, .30), R(.23, .18, .39), R(.22, .17, .40)], {closeU: true}); g.mat('restMahogany'); g.loft([R(.235, .19, .40), R(.24, .195, .425), R(.22, .175, .43), R(.13, .10, .43), R(.12, .09, .41)], {closeU: true}); g.mat('dark'); g.loft([R(.13, .10, .405), R(.001, .001, .40)], {closeU: true}); g.mat('restMahogany'); g.box([-.36, -.23, 1.75], [-.20, .23, 2.0], {bevel: .01}); g.mat('brass'); bar(g, [-.26, 0, .35], [-.26, 0, 1.75], .015, 8); bar(g, [-.22, .16, 1.2], [-.22, .16, 1.78], .003, 4); });
  void BOLD; void rounded; void frameBand;
}
