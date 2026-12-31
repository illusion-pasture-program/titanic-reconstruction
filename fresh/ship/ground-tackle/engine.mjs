// The two-cylinder steam engine that every machine of the windlass gear has: upright cylinders on
// four columns each, cranks at right angles, piston valves at either end, one change valve before
// them with its hand wheel. Form after Fig. 153 (Mauretania, same maker); measures: numbers.mjs.
// Drawn with y along the shaft, in the mirror where the machine is; `E` is WE or CE.
import {pinAt, headAt, eccAt, eyeAt, heights, mirrored, RAD} from './numbers.mjs';
import {place, add, PI, TAU, aim, drum, studs, slab, side, box, lathe, shaftW, rodTo, hex, onRod, ring, soft, SIDE, CAST, DARK, BRIGHT, OILED, FORGED, NUT, BRONZE, BRASS} from '../steering/shapes.mjs';

export const LOOK = p => ({far: p.with.form === 'far', near: p.with.form === 'near', n: p.with.form === 'near' ? 22 : p.with.form === 'far' ? 6 : 12});
// Where steam comes in and exhaust goes out: flanges on the change valve, before the cylinders.
export const PORTS = E => { const H = heights(E), y = (E.cyl[0] + E.cyl[1]) / 2, x = E.x + H.R + .19 * E.k, z = (H.cyl0 + H.cyl1) / 2; return {valve: [x, y, z], steam: [x + .20 * E.k, y, z + .13 * E.k], exhaust: [x + .20 * E.k, y, z - .13 * E.k], wheel: [x, y, E.z + .52]}; };

// Main bearing: pedestal with sole, brasses in two halves, cap with two bolts and an oil box.
// `slim`: beside a worm wheel, which runs close by at the height of the shaft.
export const fan = (n, f) => Array.from({length: n + 1}, (_, i) => f(i / n));
export function pedestal(g, x, y, z, r, {far, n, foot = .10, w = .07, axis = 'y', slim = false} = {}) {
  const draw = () => {
    const R = r + (slim ? .038 : .055), a = R + (slim ? .03 : .045), sh = slim ? z - .12 : z - .004;
    g.mat(CAST);
    const lug = slim ? .002 : .02;
    side(g, far ? [[-a, foot], [a, foot], [R, z], [-R, z]] : soft([[-a - .05, foot], [a + .05, foot], [a + .05, foot + .03], [R + .035, foot + .045], [R + lug + (slim ? .02 : .002), sh - .02], [R + lug, sh], ...(slim ? [[R + lug, z - .004], [-R - lug, z - .004]] : [[-R - lug, sh]]), ...(slim ? [[-R - lug, sh]] : []), [-R - lug - (slim ? .02 : .002), sh - .02], [-R - .035, foot + .045], [-a - .05, foot + .03]], 0), -w / 2, w / 2, {step: 1});
    const arch = fan(far ? 3 : 8, t => [(r + .032) * Math.cos(t * PI), z + .004 + (r + .032) * Math.sin(t * PI)]);
    side(g, [[R + lug, z + .004], [R + lug, z + .03], ...arch.slice(1, -1), [-R - lug, z + .03], [-R - lug, z + .004]], -w / 2 + .004, w / 2 - .004, {step: 1});
    if (far) return;
    g.mat(BRONZE); lathe(g, 0, z, [[r + .001, -w / 2 - .009], [r + .021, -w / 2 - .009], [r + .021, w / 2 + .009], [r + .001, w / 2 + .009]], n);
    g.mat(NUT); for (const s of [1, -1]) { hex(g, [s * (R + (slim ? -.014 : .002)), 0, z + .03], [0, 0, 1], slim ? .010 : .014, .018); hex(g, [s * (a + .028), 0, foot + .03], [0, 0, 1], .013, .016); }
    g.mat(BRASS); g.at(place(0, 0, z + r + .040), () => { g.turn([[.010, -.004], [.010, .014], [.021, .014], [.021, .046], [.018, .050], [0, .052]], 10); });
  };
  g.at(axis === 'y' ? place(x, y, 0) : place(x, y, 0, PI / 2), draw);
}

export function drawEngine(g, p, E, h, {foot = -.07, sole} = {}) {
  const {far, near, n} = LOOK(p), H = heights(E), k = E.k, [y0, y1] = E.cyl, [e0, e1] = E.ecc, e = far ? 0 : .006, X = E.x;
  g.at(mirrored(h), () => {
    // Sole plate, open under the cranks, on packing down to the deck.
    const a = .43 * k, lo = sole?.[0] ?? e0 - .12, hi = sole?.[1] ?? e1 + .12; g.mat('store/teak-worn'); box(g, [X - a + .02, lo + .02, foot], [X + a - .02, hi - .02, -.01], 0);
    g.mat(CAST); for (const [q, r] of [[-a, -a + .17 * k], [a - .17 * k, a]]) box(g, [X + q, lo, -.012], [X + r, hi, .10], e);
    for (const y of [...E.bearings, lo + .05, hi - .05]) box(g, [X - a + .16 * k, y - .055, -.012], [X + a - .16 * k, y + .055, .10], e);
    if (!far) { g.mat(NUT); for (const s of [1, -1]) for (let y = lo + .10; y < hi; y += .34) hex(g, [X + s * (a - .035), y, .10], [0, 0, 1], .016, .02); }
    for (const y of E.bearings) pedestal(g, X, y, E.z, E.shaft, {far, n});
    // Columns: cast ones behind, which carry the guides, turned pillars before.
    for (const y of E.cyl) for (const s of [1, -1]) {
      const c = y + s * .205 * k; g.mat(CAST);
      g.loft([[-.345, .10, .055, .045], [-.345, .13, .05, .04], [-.315, .55, .036, .032], [-.285, H.foot - .05, .036, .032], [-.285, H.foot, .055, .045]].map(([u, z, q, w]) => [[u * k + X - q * k, c - w * k, z], [u * k + X + q * k, c - w * k, z], [u * k + X + q * k, c + w * k, z], [u * k + X - q * k, c + w * k, z]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
      g.mat(BRIGHT); g.at(place(X + .30 * k, c, 0), () => far ? drum(g, .022 * k, .10, H.foot, 5) : g.turn([[.045, .10], [.045, .125], [.026, .14], [.022, .2], [.021, (H.foot + .1) / 2], [.022, H.foot - .06], [.045, H.foot - .025], [.045, H.foot]].map(([r, z]) => [r * k, z]), near ? 14 : 8));
      if (!far) { g.mat(NUT); hex(g, [X + .30 * k, c + s * .001, .125], [0, 0, 1], .03 * k, .024); }
    }
    for (const y of E.cyl) {
      const z0 = H.head - E.throw - .10, z1 = Math.min(H.head + E.throw + .10, H.foot - .01); g.mat(CAST);
      box(g, [X - .300 * k, y - .24 * k, z0 + .03], [X - .262 * k, y + .24 * k, z0 + .10], e); box(g, [X - .300 * k, y - .24 * k, z1 - .09], [X - .262 * k, y + .24 * k, z1 - .03], e);
      g.mat(OILED); box(g, [X - .264 * k, y - .085 * k, z0], [X - .222 * k, y + .085 * k, z1], e / 2);
    }
    // The plate that ties the columns together and carries cylinders and glands.
    g.mat(CAST); box(g, [X - .345 * k, e0 - .11 * k - .03, H.foot], [X + .345 * k, e1 + .11 * k + .03, H.cyl0 - .001], e);
    for (const y of [...E.cyl, ...E.ecc]) { // glands under it, the rods run in them
      const r = E.cyl.includes(y) ? .030 * k : .017 * k, R = r + .036; g.mat(CAST); g.at(place(X, y, H.foot), () => far ? drum(g, R, -.03, .002, 6) : g.turn([[r + .002, -.040], [r + .014, -.044], [R - .012, -.044], [R - .012, -.030], [R, -.030], [R, -.014], [R - .006, -.012], [R - .006, .002]], n));
      if (near) { g.mat(NUT); for (const s of [1, -1]) hex(g, [X, y + s * (R - .006), H.foot - .030], [0, 0, -1], .008, .010); }
    }
    const len = H.cyl1 - H.cyl0;
    for (const y of E.cyl) g.at(place(X, y, H.cyl0), () => {
      // Lagged between its flanges, with bright bands; cover with its ring of nuts.
      const R = H.R; g.mat(CAST); g.turn([[R + .032, 0], [R + .032, .028], [R + .003, .032]], far ? 12 : n + 8);
      g.mat('store/teak-worn'); g.turn([[R, .03], [R, len / 2], [R, len - .03]], far ? 12 : n + 8); if (!far) { g.mat(BRASS); for (const z of [.075, len - .085]) g.turn([[R + .0005, z], [R + .004, z], [R + .004, z + .022], [R + .0005, z + .022]], n + 8); }
      g.mat(CAST); g.turn([[R + .003, len - .032], [R + .032, len - .028], [R + .032, len], [R + .026, len + .001], [R + .026, len + .026], [R * .62, len + .034], [R * .58, len + .050], [0, len + .054]], far ? 12 : n + 8);
      if (!far) { g.mat(NUT); studs(g, R + .010, near ? 14 : 10, .013, .018, len + .026); g.mat(BRASS); for (const z of [.055, len - .06]) g.at(aim([R * .72, (y === y0 ? -1 : 1) * R * .70, z], [.72, (y === y0 ? -1 : 1) * .70, 0]), () => { drum(g, .012, -.01, .05, 8); drum(g, .018, .02, .036, 8); }); } // drain cocks
    });
    // Valve chests, round for a piston valve, each joined to its cylinder.
    const RC = .105 * k;
    for (const [i, y] of E.ecc.entries()) {
      const c = E.cyl[i], s = Math.sign(c - y); g.mat(CAST); g.at(place(X, y, H.cyl0), () => { g.turn([[RC + .018, 0], [RC + .018, .022], [RC, .026], [RC, len - .026], [RC + .018, len - .022], [RC + .018, len], [RC + .012, len + .002], [RC + .012, len + .02], [.03, len + .026], [.03, len + .06], [0, len + .064]], n); if (!far) { g.mat(NUT); studs(g, RC + .002, 6, .009, .012, len + .02); } });
      g.mat(CAST); for (const z of [.075, len - .075]) box(g, [X - .07 * k, Math.min(y + s * RC * .7, c - s * H.R * .93), H.cyl0 + z - .045], [X + .07 * k, Math.max(y + s * RC * .7, c - s * H.R * .93), H.cyl0 + z + .045], e);
    }
    // Change valve before the cylinders: two pipes to either chest, steam in one, exhaust in the other,
    // and the other way about when its spindle is moved.
    const P = PORTS(E), [vx, vy, vz] = P.valve; g.mat(CAST);
    g.at(place(vx, vy, 0), () => { g.turn([[.085, vz - .25], [.085, vz - .23], [.066, vz - .226], [.066, vz + .226], [.085, vz + .23], [.085, vz + .25], [.03, vz + .262], [0, vz + .264]].map(([r, z]) => [r * k, vz + (z - vz) * k]), n); if (!far) { g.mat(NUT); studs(g, .074 * k, 6, .008, .011, vz + .25 * k); } });
    for (const dz of [.075, -.075]) for (const i of [0, 1]) {
      const y = E.ecc[i], z = vz + dz * k, s = Math.sign(y - vy); g.mat('store/copper-dull'); g.tube([[vx, vy + s * .05 * k, z], ...(far ? [] : [[vx, y - s * .08, z], [vx - .02, y - s * .02, z]]), [far ? vx : vx - .08, y, z], [X + RC * .9, y, z]], .032 * k, far ? 5 : n / 2 + 2);
      if (!far) { g.mat(BRASS); g.at(aim([X + RC + .012, y, z], [1, 0, 0]), () => drum(g, .060 * k, 0, .018, n)); g.at(aim([vx, vy + s * .085 * k, z], [0, s, 0]), () => drum(g, .056 * k, 0, .016, n)); }
    }
    for (const q of [P.steam, P.exhaust]) { const r = (q === P.steam ? .05 : .065) * k; g.mat(CAST); g.at(aim([vx, vy, q[2]], [1, 0, 0]), () => { g.turn([[r, .04], [r, .18 * k], [r + .035, .18 * k], [r + .035, .20 * k], [0, .20 * k]], n); if (!far) { g.mat(NUT); g.at(place(0, 0, .18 * k - .012), () => studs(g, r + .022, 6, .007, .012)); } }); }
    // Its spindle and hand wheel, within reach; a bracket on the pillar holds it.
    const zw = P.wheel[2]; g.mat(BRIGHT); rodTo(g, [vx, vy, zw - .02], [vx, vy, vz - .24 * k], .012, far ? 5 : 10);
    g.mat(CAST); if (!far) { box(g, [vx - .02, vy - .02, zw + .22], [vx + .02, vy + .02, zw + .26], .004); box(g, [X + .30 * k, vy - .012, zw + .228], [vx - .015, vy + .012, zw + .252], .003); box(g, [X + .285 * k, y0 + .205 * k - .01, zw + .225], [X + .325 * k, y1 - .205 * k + .01, zw + .255], .004); }
    g.mat(DARK); g.at(place(vx, vy, zw), () => { g.tube(fan(far ? 8 : n, t => [.125 * Math.cos(t * TAU), .125 * Math.sin(t * TAU), 0]), .011, far ? 4 : 7); for (let i = 0; i < 4; i++) rodTo(g, [0, 0, 0], [.125 * Math.cos(i * PI / 2), .125 * Math.sin(i * PI / 2), 0], .008, far ? 3 : 6); drum(g, .024, -.016, .016, far ? 5 : 10); });
  });
}

// The crankshaft; the wheels on it are drawn by whoever has them. Local axes as above, drawn at rest.
const WEB = .070, HALF = .128;
export function drawCrank(g, p, E, h) {
  const {far, near, n} = LOOK(p), k = E.k, r = E.shaft;
  g.at(mirrored(h), () => {
    let from = E.from; g.mat(OILED); for (const c of E.cyl) { shaftW(g, E.x, E.z, r, from, c - WEB * k, n); from = c + WEB * k; } shaftW(g, E.x, E.z, r, from, E.ends[1], n);
    E.cyl.forEach((c, i) => {
      const [u, , z] = pinAt(E, i), a = E.phase[i] * RAD, T = E.throw; g.mat(OILED); shaftW(g, u, z, r, c - HALF * k + .004, c + HALF * k - .004, n);
      const m = far ? 3 : 8, arc = (R, c0, s) => Array.from({length: m + 1}, (_, q) => { const t = s * PI / 2 - PI * q / m; return [R * Math.sin(t), c0 + R * Math.cos(t)]; }), out = [...arc(r + .034, T, 1), ...arc(r + .042, 0, 3)].map(([x, y]) => [E.x + x * Math.cos(a) + y * Math.sin(a), E.z - x * Math.sin(a) + y * Math.cos(a)]);
      g.mat(FORGED); for (const s of [1, -1]) side(g, out, ...[c + s * WEB * k, c + s * HALF * k].sort((q, w) => q - w), {bevel: far ? 0 : .005, step: 1});
    });
    for (const i of [0, 1]) { const [u, y, z] = eccAt(E, i), q = .098 * k; g.mat(FORGED); lathe(g, u, z, far ? [[0, y - .022], [q, y - .022], [q, y + .022], [0, y + .022]] : [[r * .6, y - .032], [q + .010, y - .032], [q + .010, y - .021], [q, y - .021], [q, y + .021], [q + .010, y + .021], [q + .010, y + .032], [r * .6, y + .032]], n + 4); }
    // Disc at the end with holes for a bar, by which the engine is turned by hand.
    const y = E.ends[1]; g.mat(CAST); lathe(g, E.x, E.z, [[0, y - .012], [.15 * k, y - .012], [.155 * k, y - .006], [.155 * k, y + .040], [.15 * k, y + .046], [r + .02, y + .046], [r, y + .056], [0, y + .056]], n + 4);
    if (near) { g.mat(DARK); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; g.at(aim([E.x + .1555 * k * Math.cos(t), y + .017, E.z + .1555 * k * Math.sin(t)], [Math.cos(t), 0, Math.sin(t)]), () => g.turn([[.012, 0], [0, .0004]], 8)); } }
  });
}

// Rods, crossheads, straps and valve rods, each drawn by `move`.
export function drawRods(g, p, E, h, move) {
  const {far, near, n} = LOOK(p), M = mirrored(h), k = E.k, r = E.shaft, H = heights(E);
  for (const i of [0, 1]) {
    const N = i + 1, P = pinAt(E, i), C = headAt(E, i), Q = eccAt(E, i), Y = eyeAt(E, i), L = E.rod, w = .062 * k, R0 = r + .001;
    move('rod' + N, () => g.at(M, () => g.at(onRod(P, C), () => {
      g.mat(FORGED); g.loft([[.050, r + .036], [.044, r + .065], [.030, r + .12], [.024, L - .11], [.028, L - .055]].map(([q, z]) => ring(q * k, far ? 5 : n).map(([x, y]) => [x, y, z])), {closeU: true});
      g.mat(OILED); if (far) { box(g, [-r - .04, -w, -r - .03], [r + .04, w, r + .045], 0); box(g, [-.04, -.035, L - .05], [.04, .035, L + .045], 0); return; }
      const a = r + .055, b = r + .032, arc = s => Array.from({length: 7}, (_, q) => { const t = q / 6 * PI; return [-s * R0 * Math.cos(t), s * (.003 + R0 * Math.sin(t))]; }).slice(1, -1);
      for (const s of [1, -1]) g.at(SIDE(), () => slab(g, [[-s * a, s * .003], [-s * R0, s * .003], ...arc(s), [s * R0, s * .003], [s * a, s * .003], [s * a, s * (b - .025)], [s * (r + .01), s * (b + .012)], [-s * (r + .01), s * (b + .012)], [-s * a, s * (b - .025)]], -w, w, {bevel: .004, step: 1}));
      g.mat(NUT); for (const x of [-1, 1]) g.at(place(x * (r + .032), 0, 0), () => { drum(g, .0115, -b - .012, b + .016, 8, {step: 1}); hex(g, [0, 0, b - .004], [0, 0, 1], .019, .022); hex(g, [0, 0, -b + .004], [0, 0, -1], .019, .022); });
      g.mat(OILED); g.at(place(0, 0, L), () => g.at(SIDE(), () => slab(g, ring(.062 * k, n), -.040 * k, .040 * k, {holes: [ring(.036 * k, 14)], bevel: .004})));
    })));
    move('head' + N, () => g.at(M, () => g.at(place(...C), () => {
      g.mat(OILED); for (const s of [1, -1]) side(g, soft([[-.10, -.075], [.055, -.075], [.075, .05], [.045, .10], [-.10, .10]].map(([x, z]) => [x * k, z * k]), far ? 0 : .015, 2), ...[s * .044 * k, s * .080 * k].sort((a, b) => a - b), {step: 1});
      box(g, [-.10 * k, -.080 * k, .074 * k], [.05 * k, .080 * k, .118 * k], far ? 0 : .005); shaftW(g, 0, 0, .035 * k, -.094 * k, .094 * k, far ? 6 : 14);
      g.mat(BRONZE); box(g, [-.220 * k, -.095 * k, -.10 * k], [-.190 * k, .095 * k, .115 * k], far ? 0 : .004); g.mat(OILED); box(g, [-.191 * k, -.08 * k, -.085 * k], [-.098 * k, .08 * k, .10 * k], far ? 0 : .004);
      g.mat(BRIGHT); drum(g, .030 * k, .112 * k, 2 * E.throw + .26 * k, far ? 6 : n, {step: 1}); if (!far) { g.mat(NUT); g.turn([[.052, .117], [.052, .150], [.044, .154], [.030, .154]].map(([q, z]) => [q * k, z * k]), 6); }
    })));
    const RE = .098 * k + .001, rw = .0125;
    if (far) { move('strap' + N, () => g.at(M, () => { g.mat(OILED); rodTo(g, Q, Y, .014, 4); })); move('valve' + N, () => g.at(M, () => { g.mat(BRIGHT); rodTo(g, Y, add(Y, [0, 0, .3]), .016 * k, 4); })); continue; }
    move('strap' + N, () => g.at(M, () => g.at(onRod(Q, Y), () => {
      const LL = E.eccRod; g.mat(BRONZE); g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [0, 0, 0], flip: false}, () => g.turn([[RE, -.019], [RE + .024, -.019], [RE + .024, .019], [RE, .019], [RE, -.019]], n + 6));
      g.mat(OILED); for (const s of [1, -1]) box(g, [s * (RE + .022) - .018, -.018, -.024], [s * (RE + .022) + .018, .018, .024], .003); g.mat(NUT); for (const s of [1, -1]) for (const q of [1, -1]) hex(g, [s * (RE + .026), 0, q * .024], [0, 0, q], .010, .012);
      g.mat(FORGED); g.loft([[.040, RE + .014], [.040, RE + .036], [.019, RE + .065], [rw, LL - .05], [.017, LL - .015]].map(([x, z]) => [[x, -.013], [x, .013], [-x, .013], [-x, -.013]].map(([a, b]) => [a, b, z])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
      g.mat(OILED); g.at(place(0, 0, LL), () => g.at(SIDE(), () => slab(g, ring(.029, 14), -.013, .013, {holes: [ring(.0165, 10)]})));
    })));
    move('valve' + N, () => g.at(M, () => g.at(place(...Y), () => {
      g.mat(OILED); for (const s of [1, -1]) box(g, [-.024, s > 0 ? .015 : -.027, -.024], [.024, s > 0 ? .027 : -.015, .042], .002); box(g, [-.024, -.027, .038], [.024, .027, .056], .003); shaftW(g, 0, 0, .0155, -.034, .034, 10);
      g.mat(BRIGHT); drum(g, .017 * k, .054, H.cyl0 + .16 - Y[2], 10, {step: 1});
    })));
  }
}
