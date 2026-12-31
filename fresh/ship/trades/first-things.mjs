// What stands and hangs in the first-class cabins. Each is drawn once: x to its
// front, foot at z = 0; what hangs on a wall has the wall at x = 0.
import {place, mix, unit, sub, cross} from '../core.mjs';
import {range, rect, frame, face, plate, arched, pad, soft, hung, basis, SMALL, oval} from '../rooms/restaurant-lib.mjs';
import {AT, PI} from './first-kit.mjs';

const P = 'H1728 (Harland & Wolff), Titanic B-58', SALE = 'Sale list of 1935, lots 605 to 1262 (board #976)';
const onX = (g, x, y, z, draw) => g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false}, draw);      // turned work coming out of the wall
const bar = (g, a, b, w, t = w) => { const d = unit(sub(b, a)), s = unit(cross(d, Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), u = cross(d, s), R = p => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => p.map((v, k) => v + s[k] * i * w / 2 + u[k] * j * t / 2)); g.loft([R(a), R(b)], {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); };
// Trellis cover: the pattern lies on the lower part of its sheet, .45 m high.
const L = AT.lattice, cover = (x, y) => { const t = Math.abs(((y / .394 + 100) % 2) - 1); return [x / .9, mix(L.v[0], L.v[1], t)]; };
function cushion(g, w, d, h, {n = 28, e = 7, dome = .5} = {}) {
  const ring = k => Array.from({length: n}, (_, i) => { const t = i / n * 2 * PI, c = Math.cos(t), s = Math.sin(t), q = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e); return [w / 2 * q * c * k, d / 2 * q * s * k]; });
  const K = [[.97, 0], [1, h * .12], [1, h * (1 - dome) - .008], [.97, h * (1 - dome)], [.86, h * (1 - dome * .62)], [.66, h * (1 - dome * .26)], [.36, h * (1 - dome * .06)], [.001, h]];
  g.loft(K.map(([k, z]) => ring(k).map(([x, y]) => [x, y, z])), {closeU: true, uv: (i, j) => { const [x, y] = ring(K[i][0])[j % n]; return cover(y + (i < 2 ? .02 : 0), x + .2 + (i < 2 ? .02 : 0)); }});
}
const turned = (g, x, y, z, prof, n = 12) => g.at(place(x, y, z), () => g.turn(prof, n));

// --- chairs -------------------------------------------------------------------
// H1728: square tapered legs, square back with a splat of five ribs and an
// eight-sided boss, stuffed seat in the trellis cover.
function chair(g, wood, {arms = false, w = .43, d = .43} = {}) {
  g.step = 1; const h = .43, B = -d / 2, F = d / 2, top = arms ? .90 : .91, bw = arms ? .40 : .36, rake = z => B - .02 - (z - h) * .19; g.mat(wood);
  for (const s of [-1, 1]) {
    g.loft([[0, .013], [h - .06, .021], [h, .021]].map(([z, r]) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [F - .021 + i * r, s * (w / 2 - .021) + j * r, z])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
    bar(g, [B - .045, s * (bw / 2 - .01), 0], [B - .005, s * (bw / 2 - .008), h - .04], .030); bar(g, [B - .005, s * (bw / 2 - .008), h - .06], [rake(top), s * (bw / 2), top], .032, .026);
    bar(g, [F - .02, s * (w / 2 - .012), h - .035], [B, s * (bw / 2 - .005), h - .035], .022, .06);
    if (arms) { g.tube(soft([[rake(.70), s * bw / 2, .70], [-.06, s * (w / 2 + .015), .685], [.05, s * (w / 2 + .03), .665], [F - .06, s * (w / 2 + .012), .64]], 5), .0135, 8, {caps: true}); bar(g, [F - .065, s * (w / 2 + .010), .645], [F - .045, s * (w / 2 - .010), h - .06], .024); turned(g, F - .063, s * (w / 2 + .012), .645, [[.017, -.012], [.019, 0], [.014, .012], [0, .015]], 10); }
  }
  bar(g, [F - .015, -w / 2 + .02, h - .035], [F - .015, w / 2 - .02, h - .035], .022, .06); bar(g, [B, -bw / 2, h - .035], [B, bw / 2, h - .035], .022, .06);
  // Head, lower rail and splat, in the slope of the back.
  const pt = (y, z, o = 0) => [rake(z) + o, y, z], mid = arms ? .60 : .575;
  bar(g, pt(-bw / 2 - .012, top - .012), pt(bw / 2 + .012, top - .012), .024, .044); bar(g, pt(-bw * .22, top + .012), pt(bw * .22, top + .012), .022, .016); bar(g, pt(-bw / 2, mid), pt(bw / 2, mid), .020, .032);
  for (let i = -2; i <= 2; i++) bar(g, pt(i * .021 * .85, mid), pt(i * .021, top - .02), .011, .009);
  const c = (mid + top) / 2 + .012, e = basis([rake(c) + .002, 0, c], [1, 0, .19], [0, 1, 0]); g.at(e, () => { for (const k of [1, -1]) g.at(k > 0 ? place(0, 0, 0) : {X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0], flip: false}, () => g.turn([[.043, 0], [.042, .010], [.036, .013], [0, .014]], 8)); });
  bar(g, pt(-.055, mid + .02), pt(.055, mid + .02), .013, .02); bar(g, pt(-.058, top - .038), pt(.058, top - .038), .013, .02);
  g.mat('firstCover'); g.at(place(.002, 0, h - .012), () => cushion(g, d - .012, w - .012, .075, {e: 12, dome: .34}));
}
// B-60, H1726: a hooped back with one shaped splat.
function splatChair(g, wood) {
  g.step = 1; g.mat(wood); const h = .43, W = .22, rake = z => -.21 - (z - h) * .18;
  for (const s of [-1, 1]) { g.tube(soft([[.20, s * .19, 0], [.215, s * .20, .03], [.185, s * .19, .16], [.205, s * .20, .33], [.195, s * .195, h - .02]], 4), t => .012 + .013 * t, 8); bar(g, [-.25, s * .17, 0], [-.205, s * .175, h], .032); bar(g, [.2, s * .2, h - .03], [-.2, s * .175, h - .03], .022, .055); }
  bar(g, [.205, -.2, h - .03], [.205, .2, h - .03], .022, .055); bar(g, [-.205, -.18, h - .03], [-.205, .18, h - .03], .022, .055);
  const hoop = soft([[-.175, h - .02], [-.17, .6], [-.185, .78], [-.165, .90], [-.09, .935], [0, .93], [.09, .935], [.165, .90], [.185, .78], [.17, .6], [.175, h - .02]], 4); g.tube(hoop.map(([y, z]) => [rake(z), y, z]), .014, 8);
  const S = [[h + .02, .06], [.52, .045], [.60, .03], [.68, .055], [.76, .075], [.83, .05], [.93, .062]]; g.loft(S.map(([z, y]) => [[rake(z) + .008, -y, z], [rake(z) + .011, 0, z], [rake(z) + .008, y, z]])); g.loft(S.map(([z, y]) => [[rake(z) - .006, -y, z], [rake(z) - .006, 0, z], [rake(z) - .006, y, z]]), {flip: true});
  bar(g, [rake(.5), -.17, .47], [rake(.5), .17, .47], .018, .03);
  g.mat('firstCover'); g.at(place(0, 0, h - .012), () => cushion(g, .41, .41, .07, {e: 9})); void W;
}

// --- beds -----------------------------------------------------------------------
// H1728. Head at -x. White square posts and flat bars, two carved strips, dark
// urns on the posts, dark lee boards, a frill to the floor.
function ironBed(g, wide, long, {high = 1.02, single = false} = {}) {
  g.step = .4; const X = long / 2, Y = wide / 2, q = .038;
  const urn = (x, y, z) => { g.mat('firstLock'); turned(g, x, y, z, [[.018, 0], [.018, .006], [.007, .012], [.007, .022], [.020, .034], [.0285, .052], [.0285, .066], [.022, .072], [.012, .078], [0, .080]], 14); g.mat('firstEnamel'); };
  const end = (x, h) => {
    g.mat('firstEnamel'); for (const s of [-1, 1]) { g.box([x - q / 2, s * Y - q / 2, .03], [x + q / 2, s * Y + q / 2, h], {bevel: .003}); g.box([x - q / 2 - .011, s * Y - q / 2 - .011, 0], [x + q / 2 + .011, s * Y + q / 2 + .011, .026], {bevel: .004}); g.box([x - q / 2 - .006, s * Y - q / 2 - .006, h], [x + q / 2 + .006, s * Y + q / 2 + .006, h + .010], {bevel: .003}); urn(x, s * Y, h + .010); }
    const flat = (z, t) => g.box([x - .010, -Y + q / 2, z - t / 2], [x + .010, Y - q / 2, z + t / 2], {bevel: .002}), up = (y, z0, z1, w = .014) => g.box([x - .008, y - w / 2, z0], [x + .008, y + w / 2, z1], {bevel: .002, skip: '-z+z'});
    flat(h - .065, .030); flat(h - .165, .020); flat(.40, .022); flat(.30, .026); const n = Math.round(wide / .066), at = i => mix(-Y + q / 2, Y - q / 2, i / n);
    for (let i = 1; i < n; i++) up(at(i), i % 3 === 1 ? .30 : .40, i % 3 ? h - .165 : h - .065, i % 3 ? .013 : .020);
    // Cast ornament between the two upper rails: ribs by turns with leaves.
    g.mat('firstLock'); for (let i = 0; i < n; i += 3) { const a = at(i) + .014, b = at(Math.min(n, i + 3)) - .014, m = (a + b) / 2; if ((i / 3) % 2) for (let j = 0; j < 5; j++) { const y = mix(a, b, (j + .5) / 5); g.tube([[x, y, h - .154], [x, y, h - .115], [x, y, h - .082]], t => .0055 - .003 * Math.abs(t - .5) * 2, 6); } else for (const s of [-1, 1]) for (const v of [-1, 1]) g.at(place(x, m + s * (b - a) * .24, h - .118 + v * .012), () => onX(g, 0, 0, 0, () => g.turn([[.024, -.004], [.026, 0], [.016, .006], [0, .008]], 8))); }
    g.mat('firstLine'); for (let i = 1; i < n; i++) if (i % 3 === 0) for (const z of [h - .165, .40]) onX(g, x + .010, at(i), z, () => g.turn([[.008, 0], [.007, .004], [0, .005]], 8));
  };
  end(-X, high + .07); end(X, high);
  g.mat('firstEnamel'); for (const s of [-1, 1]) g.box([-X, s * (Y - .040) - .008, .33], [X, s * (Y - .040) + .008, .39], {bevel: .003});
  // Mattress and sheet.
  g.mat('linen'); g.at(place(0, 0, .38), () => pad(g, long - .07, wide - .06, .25, {e: 16, dome: .10, n: 36, round: .045}));
  // Lee boards: a whole one at the wall, a short one at the head in front.
  g.mat('mahogany'); const board = (y, pts) => { for (const s of [1, -1]) g.fill(pts, ([x, z]) => [x, y + s * .011, z], {flip: s > 0, step: .3}); g.mould([[0, .011], [.004, .006], [.004, -.006], [0, -.011]], pts.map(([x, z]) => [x, y, z]), {closed: true, up: [0, 1, 0]}); };
  board(-Y + .018, [[-X + .03, .42], [-X + .03, .80], [-X + .30, .80], [-X + .5, .765], [X - .03, .765], [X - .03, .42]]); board(Y - .010, [[-X + .03, .43], [-X + .03, .73], ...soft([[-X + .36, .73], [-X + .52, .715], [-X + .62, .66], [-X + .70, .56], [-X + .80, .465]], 4), [-X + .80, .43]]);
  // Pillows, two and two.
  g.mat('linen'); for (const [x, z, tilt] of [[-X + .30, .60, .10], [-X + .27, .73, -.24]]) for (const s of single ? [0] : [-1, 1]) g.at(place(x, s * wide * .235, z, 0, {tilt}), () => pillow(g, .44, single ? wide - .14 : wide * .485, .20));
  // Eiderdown: puffs between lines of stitching, drawn in at its edge.
  g.mat('firstSatin'); const A = long - .72, W = wide + (single ? .02 : -.04), nx = 44, ny = 34, S = (u, v) => { const e = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9), r = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)), cx = u * A / .155, cy = v * W / .155, p = Math.abs(Math.sin(PI * (cx + cy) / 1)) * Math.abs(Math.sin(PI * (cx - cy) / 1)), c = 1 - Math.min(1, Math.hypot((cx % 1) - .5, (cy % 1) - .5) * 3); return [X - .05 - A + u * A + .012 * Math.sin(v * 21) * (1 - r), (v - .5) * W + .012 * Math.sin(u * 27) * (1 - r), .615 + .085 * r + .036 * p * r - .010 * c * r + .035 * Math.sin(v * PI)]; };
  g.loft(range(0, 1, ny).map(v => range(0, 1, nx).map(u => S(u, v))));
  // Frill in box pleats on the open side and at the foot.
  g.mat('firstValance'); const frill = (p0, p1, out) => { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.round(l / .085), at = (i, z, k) => { const t = i / (n * 4), f = [.0, .017, .021, .003][i % 4] * k + .004 * Math.sin(i * 2.4) * k; return [mix(p0[0], p1[0], t) + out[0] * f, mix(p0[1], p1[1], t) + out[1] * f, z]; }; g.loft([[.045, 1], [.20, .9], [.36, .6], [.44, .3]].map(([z, k]) => Array.from({length: n * 4 + 1}, (_, i) => at(i, z + (z < .1 ? .006 * Math.sin(i * 1.3) : 0), k))), {creaseCol: []}); };
  frill([X - .04, Y - .012], [-X + .04, Y - .012], [0, 1]); if (single) return; frill([-X + .04, -Y + .012], [X - .04, -Y + .012], [0, -1]);
}
function pillow(g, d, w, h) {
  const n = 32, m = 12, pt = (u, v, s) => { const a = 2 * u - 1, b = 2 * v - 1, k = Math.max(0, (1 - a ** 4) * (1 - b ** 4)) ** .5; return [a * d / 2 * (1 - .05 * b * b), b * w / 2 * (1 - .05 * a * a), s * h / 2 * k + .006 * Math.sin(b * 9 + a * 3) * k]; };
  g.loft(range(0, 1, m).map(v => range(0, 1, n / 2).map(u => pt(u, v, 1)))); g.loft(range(0, 1, m / 2).map(v => range(0, 1, n / 4).map(u => pt(u, v, -1))), {flip: true});
}
// Plain bed: rails or panels at the ends, oak (1935).
function woodBed(g, wide, wood) {
  g.step = .5; const X = .985, Y = wide / 2;
  for (const [x, h] of [[-X, 1.10], [X, .82]]) { g.mat(wood); for (const s of [-1, 1]) { g.box([x - .024, s * Y - .024, .02], [x + .024, s * Y + .024, h], {bevel: .004}); g.box([x - .029, s * Y - .029, h], [x + .029, s * Y + .029, h + .018], {bevel: .008}); }
    for (const [z, t] of [[h - .045, .07], [.37, .09]]) g.box([x - .014, -Y + .024, z - t / 2], [x + .014, Y - .024, z + t / 2], {bevel: .004}); g.box([x - .006, -Y + .024, .41], [x + .006, Y - .024, h - .08], {}); for (const s of [1, -1]) g.at(place(x + s * .006, 0, 0, s > 0 ? -PI / 2 : PI / 2), () => { const n = Math.max(2, Math.round(wide / .4)); for (let i = 0; i < n; i++) frame(g, rect(mix(-Y + .03, Y - .03, i / n) + .02, .44, mix(-Y + .03, Y - .03, (i + 1) / n) - .02, h - .10), 0, SMALL); }); }
  g.mat(wood); for (const s of [-1, 1]) g.box([-X, s * (Y - .012) - .012, .30], [X, s * (Y - .012) + .012, .44], {bevel: .004});
  g.mat('linen'); g.at(place(0, 0, .40), () => pad(g, 1.90, wide - .07, .19, {e: 16, dome: .12, n: 36, round: .045})); g.mat('quilt'); g.at(place(.17, 0, .42), () => pad(g, 1.58, wide - .035, .195, {e: 16, dome: .14, n: 36, round: .04})); g.mat('linen'); g.at(place(-.72, 0, .66, 0, {tilt: -.12}), () => pillow(g, .42, wide - .12, .17));
}

// --- tables and cupboards -------------------------------------------------------
function table(g, wood) {      // small oval table with a low shelf, H1728
  g.step = 1; const h = .74, a = .27, b = .225, n = 40, R = (k, z) => range(0, 2 * PI, n).slice(0, -1).map(t => [a * k * Math.cos(t), b * k * Math.sin(t), z]); g.mat(wood);
  g.loft([R(.82, h - .085), R(.82, h - .028), R(.93, h - .024), R(1, h - .017), R(1.0, h - .008), R(.96, h), R(.5, h), R(.001, h)], {closeU: true, creaseRow: [1], uv: (i, j) => { const t = j / n * 2 * PI, k = [1.1, 1, .93, 1, 1, .96, .5, 0][i]; return [a * k * Math.sin(t), b * k * Math.cos(t)]; }});
  for (const t of [.62, PI - .62, PI + .62, -.62]) { const x = a * .74 * Math.cos(t), y = b * .74 * Math.sin(t); g.loft([[0, .010], [h - .08, .018]].map(([z, r]) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [x * (z ? 1 : 1.05) + i * r, y * (z ? 1 : 1.05) + j * r, z])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); }
  g.loft([R(.62, .19), R(.66, .195), R(.66, .205), R(.62, .21), R(.001, .21)], {closeU: true});
}
function wardrobe(g, wood, w = .79, d = .52, h = 1.98) {      // 3 ft, a glass in the door, a drawer under it
  g.step = .6; const X = d / 2, Y = w / 2; g.mat(wood); g.box([-X, -Y, .06], [X, Y, h - .06], {bevel: .004}); g.box([-X, -Y - .012, 0], [X + .012, Y + .012, .075], {bevel: .005}); g.mould([[0, 0], [.012, .004], [.016, .02], [.04, .045], [.045, .06], [0, .06]], [[-X, -Y, h - .08], [X, -Y, h - .08], [X, Y, h - .08], [-X, Y, h - .08]]); g.quad([-X, -Y - .04, h - .02], [d + .04, 0, 0], [0, w + .08, 0]);
  g.at(place(X, 0, 0, -PI / 2), () => { const drawer = rect(-Y + .04, .11, Y - .04, .36), door = rect(-Y + .04, .40, Y - .04, h - .13); frame(g, drawer, 0, SMALL); frame(g, door, 0, [[0, 0], [0, .014], [-.045, .014], [-.055, .004]]); g.mat('mirror'); face(g, -Y + .095, .455, Y - .095, h - .185, .004); knob(g, -Y + .06, 1.05); for (const x of [-.2, .2]) cup(g, x * w / .79, .235); });
}
const knob = (g, x, z, m = 'brass', y = .014) => { g.mat(m); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x, y, z], flip: false}, () => g.turn([[.010, 0], [.006, .006], [.013, .016], [.012, .024], [0, .027]], 10)); };
const cup = (g, x, z) => { g.mat('brass'); g.box([x - .045, 0, z - .012], [x + .045, .003, z + .016], {bevel: .001}); g.tube(range(0, PI, 8).map(t => [x - .035 * Math.cos(t), .004 + .012 * Math.sin(t), z - .014 * Math.sin(t)]), .004, 5); };
function dressing(g, wood, w = .86, d = .48) {      // chest with a glass that swings
  g.step = .6; const X = d / 2, Y = w / 2, h = .78; g.mat(wood); g.box([-X, -Y, .10], [X, Y, h - .022], {bevel: .004}); g.box([-X, -Y - .014, h - .022], [X + .016, Y + .014, h], {bevel: .007}); for (const s of [-1, 1]) for (const x of [-X + .025, X - .025]) g.box([x - .022, s * (Y - .025) - .022, 0], [x + .022, s * (Y - .025) + .022, .10], {});
  g.at(place(X, 0, 0, -PI / 2), () => { for (const [x0, z0, x1, z1] of [[-Y + .03, .13, Y - .03, .33], [-Y + .03, .35, Y - .03, .55], [-Y + .03, .57, -.008, .735], [.008, .57, Y - .03, .735]]) { g.mat(wood); frame(g, rect(x0, z0, x1, z1), 0, SMALL); for (const x of x1 - x0 > .5 ? [mix(x0, x1, .22), mix(x0, x1, .78)] : [(x0 + x1) / 2]) cup(g, x, (z0 + z1) / 2); } });
  g.mat(wood); for (const s of [-1, 1]) { g.tube([[-.13, s * .30, h], [-.13, s * .30, h + .42]], .014, 8); turned(g, -.13, s * .30, h + .42, [[.018, 0], [.02, .012], [.008, .02], [.014, .034], [0, .046]], 10); g.box([-.21, s * .30 - .018, h], [-.02, s * .30 + .018, h + .022], {bevel: .006}); }
  const e = basis([-.125, 0, h + .33], [1, 0, .10], [0, 1, 0]); g.at(e, () => { g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, 1, 0], o: [0, 0, 0], flip: true}, () => { const o = arched(-.265, -.29, .265, .30, .07); g.mat('mirror'); plate(g, o, .010); g.mat(wood); frame(g, o, -.006, [[.028, 0], [.028, .018], [.012, .024], [-.002, .016]]); plate(g, arched(-.28, -.305, .28, .315, .07), -.008); }); });
  g.mat('linen'); g.box([-.16, -.27, h], [X - .03, .27, h + .003], {}); g.mat('firstIvory'); g.box([.05, -.2, h + .003], [.09, -.02, h + .022], {bevel: .008});
}
function wash(g, wood, w = .72, d = .48) {      // 2 ft 4: marble top and back, basin, glass cupboard over it
  g.step = .6; const X = d / 2, Y = w / 2, h = .78; g.mat(wood); g.box([-X, -Y, .07], [X, Y, h], {bevel: .004}); g.box([-X, -Y, 0], [X - .04, Y, .07], {}); g.at(place(X, 0, 0, -PI / 2), () => { for (const s of [-1, 1]) { g.mat(wood); frame(g, rect(s < 0 ? -Y + .035 : .012, .12, s < 0 ? -.012 : Y - .035, h - .05), 0, SMALL); knob(g, s * .035, .52, 'brass', .001); } });
  g.mat('marble'); g.box([-X, -Y - .012, h], [X + .02, Y + .012, h + .024], {bevel: .005}); g.box([-X, -Y, h + .024], [-X + .02, Y, h + .30], {bevel: .004});
  g.mat('china'); g.at({...place(.03, 0, h + .025), Y: [0, 1.25, 0]}, () => g.turn([[0, -.004], [.07, -.003], [.13, .0008], [.150, .006], [.158, .009], [.170, .007], [.174, 0]].reverse(), 28)); g.mat('brass'); for (const s of [-1, 1]) turned(g, -X + .07, s * .11, h + .024, [[.018, 0], [.016, .01], [.010, .02], [.010, .05], [.024, .055], [.024, .066], [0, .07]], 10); g.tube([[-X + .07, 0, h + .024], [-X + .07, 0, h + .085], [-X + .10, 0, h + .10], [-X + .15, 0, h + .085]], .009, 8);
  g.mat(wood); g.box([-X, -Y + .04, 1.22], [-X + .15, Y - .04, 1.78], {bevel: .005}); g.mould([[0, 0], [.02, .012], [.022, .024], [0, .024]], [[-X, -Y + .04, 1.78], [-X + .15, -Y + .04, 1.78], [-X + .15, Y - .04, 1.78], [-X, Y - .04, 1.78]]); g.at(place(-X + .15, 0, 0, -PI / 2), () => { g.mat('mirror'); face(g, -Y + .085, 1.265, Y - .085, 1.735, .003); g.mat(wood); frame(g, rect(-Y + .085, 1.265, Y - .085, 1.735), 0, [[.008, 0], [.006, .010], [0, .006]]); });
  g.mat('linen'); for (const s of [-1, 1]) g.box([X + .006, s * .22 - .10, .36], [X + .02, s * .22 + .10, .70], {bevel: .005}); g.mat('brass'); g.tube([[X + .012, -.34, .705], [X + .012, .34, .705]], .006, 7, {caps: true});
}
function sofa(g, wood, w, back = .80, d = .60) {      // a low divan against the wall, H1728; its back is hidden there
  g.step = .5; const X = d / 2, Y = w / 2; g.mat(wood); for (const s of [-1, 1]) for (const x of [-X + .04, X - .04]) turned(g, x, s * (Y - .05), 0, [[.012, 0], [.020, .02], [.026, .11], [.026, .14]], 10); g.box([-X, -Y, .13], [X, Y, .17], {bevel: .006});
  g.mat('firstCover'); const uv = (s, t) => cover(s, t + .1); g.quad([X - .004, -Y, .16], [0, w, 0], [0, 0, .20], {uv, step: .3}); for (const s of [-1, 1]) g.quad([s > 0 ? X : -X, s * Y, .16], [s > 0 ? -d : d, 0, 0], [0, 0, .20], {uv, step: .3}); g.at(place(0, 0, .30), () => cushion(g, d, w, .15, {e: 18, dome: .35, n: 40}));
  if (back) g.at(place(-X + .10, 0, .40, 0, {tilt: PI / 2 - .16}), () => g.at(place(-(back - .40) / 2, 0, -.05), () => cushion(g, back - .40, w - .02, .13, {e: 16, dome: .4, n: 36})));
}
function settee(g, wood, w) {      // 6 ft 6, open wooden ends (1935)
  g.step = .5; const X = .33, Y = w / 2; g.mat(wood); for (const s of [-1, 1]) { for (const x of [-X + .03, X - .03]) g.box([x - .024, s * (Y - .024) - .024, 0], [x + .024, s * (Y - .024) + .024, x > 0 ? .60 : .92], {bevel: .004}); g.box([-X, s * (Y - .024) - .032, .60], [X + .015, s * (Y - .024) + .032, .63], {bevel: .008}); for (const x of [-.12, 0, .12]) g.box([x - .012, s * (Y - .024) - .01, .30], [x + .012, s * (Y - .024) + .01, .60], {}); g.box([-X, s * (Y - .024) - .014, .24], [X, s * (Y - .024) + .014, .32], {}); }
  for (const x of [-X + .02, X - .02]) g.box([x - .014, -Y + .04, .23], [x + .014, Y - .04, .32], {bevel: .003}); g.box([-X + .01, -Y + .04, .88], [-X + .045, Y - .04, .93], {bevel: .006});
  g.mat('firstCover'); g.at(place(.02, 0, .30), () => cushion(g, .58, w - .10, .16, {e: 18, dome: .3, n: 40})); g.at(place(-X + .07, 0, .64, 0, {tilt: PI / 2 - .10}), () => g.at(place(0, 0, -.04), () => cushion(g, .46, w - .12, .12, {e: 16, dome: .4, n: 36})));
}

// --- lamps and small gear -------------------------------------------------------------
const pleat = (g, r0, r1, z0, z1, n = 26) => { const R = (r, z) => Array.from({length: n * 2}, (_, i) => { const t = i / n * PI, k = r * (i % 2 ? 1 : .955); return [k * Math.cos(t), k * Math.sin(t), z]; }); g.loft([R(r0, z0), R(mix(r0, r1, .5), (z0 + z1) / 2), R(r1, z1)], {closeU: true}); };
function bracket(g) {      // H1728: a turned stem with a drop, two arms, two pleated shades hanging
  g.mat('firstLine'); onX(g, 0, 0, .06, () => g.turn([[.036, 0], [.034, .008], [.024, .013], [.012, .022], [0, .024]], 16)); g.at(place(.020, 0, 0), () => g.turn([[0, -.20], [.007, -.19], [.012, -.17], [.005, -.155], [.010, -.12], [.016, -.09], [.009, -.06], [.013, 0], [.020, .03], [.020, .075], [.012, .10], [.007, .13], [.013, .145], [.008, .165], [0, .175]], 12));
  for (const s of [-1, 1]) { g.mat('firstLine'); g.tube(soft([[.03, 0, .05], [.055, s * .03, .11], [.075, s * .065, .125], [.085, s * .088, .09], [.085, s * .09, .055]], 5), .006, 7); g.at(place(.085, s * .09, 0), () => g.turn([[.017, .022], [.019, .034], [.012, .045], [.006, .062]], 10)); g.mat('firstShade'); g.at(place(.085, s * .09, 0), () => pleat(g, .064, .026, -.062, .030)); }
}
function bowl(g, r, deep) {      // cut-glass bowl under a pierced rim, a small cone at the foot
  hung(g, 1.2); g.mat('firstLine'); g.at(place(0, 0, -.055), () => g.turn([[r * .97, 0], [r * 1.05, .006], [r * 1.10, .018], [r * 1.06, .030], [r * 1.16, .046], [r * 1.12, .055]], 32)); const n = 40;
  for (let i = 0; i < n; i += 2) { const t = i / n * 2 * PI; turned(g, r * 1.12 * Math.cos(t), r * 1.12 * Math.sin(t), -.038, [[.006, 0], [.009, .012], [.004, .026]], 5); }
  // Diamonds: points in and out by turns, each row half a step on.
  g.mat('firstCut'); const m = 9, row = j => { const q = j / m * PI / 2, R = r * Math.cos(q) ** .55, z = -.052 - deep * Math.sin(q); return Array.from({length: n}, (_, i) => { const t = (i + (j % 2) / 2) / n * 2 * PI, k = R * (1 + (i % 2 ? .035 : 0)); return [k * Math.cos(t), k * Math.sin(t), z]; }); }; const K = range(0, m - .3, m).map(row);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = K[j][i], b = K[j][(i + 1) % n], c = K[j + 1][(i + 1) % n], d = K[j + 1][i], N = unit(cross(sub(c, a), sub(b, a))), v = [a, b, c, d].map(p => g.vertex(p, N[2] > .2 ? N.map(v => -v) : N, [0, 0])); g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]); }
  g.mat('firstLine'); g.at(place(0, 0, -.052 - deep - .022), () => g.turn([[0, -.020], [.008, -.010], [.013, .004], [.010, .014], [.024, .020], [.030, .028]], 12));
}
function tableLamp(g) {      // glass jug of a lamp with a handle each side, on a moulded foot; its flex goes to the wall
  g.mat('firstIvory'); g.turn([[0, 0], [.050, 0], [.052, .008], [.044, .016], [.046, .026], [.030, .036], [.016, .050], [.014, .066], [.024, .078], [.040, .10], [.045, .125], [.040, .15], [.026, .175], [.017, .195], [.017, .215], [.026, .235], [0, .236]], 20); for (const s of [-1, 1]) g.tube(soft([[0, s * .022, .222], [0, s * .046, .205], [0, s * .062, .16], [0, s * .060, .115], [0, s * .034, .083]], 5), .0045, 7);
  g.mat('brass'); g.at(place(0, 0, .235), () => g.turn([[.012, 0], [.010, .02], [.010, .05], [0, .05]], 10)); g.mat('firstShade'); pleat(g, .102, .066, .232, .375, 34);
}
const hook = (g, m = 'firstLock') => { g.mat(m); onX(g, 0, 0, 0, () => g.turn([[.020, 0], [.018, .005], [.008, .008], [0, .009]], 12)); for (const s of [-1, 1]) g.tube(soft([[.006, 0, 0], [.030, s * .018, -.012], [.050, s * .032, .004], [.050, s * .034, .024]], 4), .0042, 6, {caps: true}); g.tube(soft([[.006, 0, .006], [.035, 0, .025], [.050, 0, .05]], 4), .0042, 6, {caps: true}); };

export function kinds(s) {
  const ph = {evidence: P, status: 'photograph', solid: false}, wood = 'Mahogany inferred from its dark tone. ', K = (n, o, f) => s.kind('first/' + n, o, f), list = {evidence: SALE, status: 'sister', ship: 'Olympic', solid: true};
  K('chair', {...ph, label: 'Side chair', material: 'mahogany', note: wood + 'Cover: tone and trellis from the picture, hue inferred'}, g => chair(g, 'mahogany'));
  K('armchair', {...ph, label: 'Armchair', material: 'mahogany', note: wood + 'Cover as the side chair'}, g => chair(g, 'mahogany', {arms: true, w: .47, d: .46}));
  K('chair-splat', {evidence: 'H1726 (Harland & Wolff), Titanic B-60; H1728, through the door', status: 'photograph', solid: false, label: 'Chair with a shaped splat', material: 'mahogany', note: wood}, g => splatChair(g, 'mahogany'));
  K('chair-oak', {...list, solid: false, label: 'Side chair', material: 'firstOakUp', note: 'Form of the chair in H1728. The cane chairs of the list are later likely'}, g => chair(g, 'firstOakUp'));
  K('bed', {...ph, label: 'White iron bedstead', material: 'firstEnamel', note: '1.34 by 2.04 m between post centres, read with the photographer’s camera; the plan draws 1.22 by 1.97. That the dark urns are oxidised metal is inferred'}, g => ironBed(g, 1.32, 2.02));
  K('bed-single', {evidence: 'Form of the bed in ' + P + '; place and width from the plan', status: 'inferred', solid: false, label: 'White iron bedstead, 2 ft 9 in', material: 'firstEnamel'}, g => ironBed(g, .84, 1.93, {single: true}));
  K('bed-panel', {evidence: 'H1726 (Harland & Wolff), Titanic B-60', status: 'photograph', solid: false, label: 'Mahogany bedstead', material: 'mahoganyDark', note: 'Stand-in: square ends, where the picture has shaped ones'}, g => woodBed(g, 1.32, 'mahoganyDark'));
  for (const [n, w] of [['bed-oak-wide', 1.219], ['bed-oak', .84]]) K(n, {...list, solid: false, label: `Oak bedstead, ${w > 1 ? '4 ft' : '2 ft 9 in'}`, material: 'firstOakUp', note: 'Panelled ends as the list says; widths from Titanic’s plan'}, g => woodBed(g, w, 'firstOakUp'));
  K('table', {...ph, label: 'Small oval table', material: 'mahogany', note: wood + '.54 by .45 m, height .74 assumed'}, g => table(g, 'mahogany'));
  K('sofa', {...ph, solid: true, label: 'Sofa in a trellis cover', material: 'firstCover', note: 'Its foot, back and far end are hidden: inferred'}, g => sofa(g, 'mahogany', 1.633, 0, .52));      // the rail of the wall shows over it: it has no back
  K('cushion', {...ph, label: 'Square cushion', material: 'firstCover'}, g => { g.mat('firstCover'); g.at(place(0, 0, .23, 0, {tilt: PI / 2 - .30}), () => { cushion(g, .46, .46, .075, {dome: .85}); g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0], flip: false}, () => cushion(g, .46, .46, .055, {dome: .85})); }); });
  K('settee-oak', {...list, label: 'Settee', material: 'firstOakUp', note: 'Open ends inferred'}, g => settee(g, 'firstOakUp', 1.73));
  for (const [n, m, t] of [['', 'mahogany', {evidence: 'Titanic plan for its place; sale list of 1935 for its form', status: 'inferred', solid: true}], ['-oak', 'firstOakUp', list]]) {
    K('wardrobe' + n, {...t, label: 'Wardrobe with a glass', material: m}, g => wardrobe(g, m)); K('dressing' + n, {...t, label: 'Dressing table', material: m}, g => dressing(g, m)); K('wash' + n, {...t, label: 'Washstand', material: m, note: 'Marble top and back, glass cupboard over it. Taps inferred'}, g => wash(g, m));
  }
  K('bracket', {...ph, label: 'Bracket lamp with two shades', material: 'firstLine', note: 'Metal dark in the picture, gilt or bronze inferred'}, bracket);
  K('bowl', {...ph, label: 'Cut-glass bowl', material: 'firstLine'}, g => bowl(g, .132, .128)); K('bowl-small', {...ph, label: 'Small cut-glass bowl', material: 'firstLine'}, g => bowl(g, .075, .075));
  K('lamp-table', {...ph, label: 'Table lamp', material: 'firstIvory', note: 'Pale jug with two handles; glass or china'}, tableLamp);
  K('hook', {...ph, label: 'Triple hook', material: 'firstLock'}, g => hook(g)); K('hook-plated', {...list, solid: false, label: 'Triple hook, plated', material: 'firstNickel'}, g => hook(g, 'firstNickel'));
  K('push', {...ph, label: 'Bell push', material: 'firstIvory'}, g => { g.mat('firstLine'); onX(g, 0, 0, 0, () => g.turn([[.024, 0], [.022, .006], [.012, .008]], 14)); g.mat('firstIvory'); onX(g, .006, 0, 0, () => g.turn([[.012, 0], [.010, .006], [0, .007]], 10)); });
  K('pocket', {...ph, label: 'Net pocket', material: 'firstLock', note: 'A dark net on a rim over the bed; mesh inferred'}, g => { g.mat('firstLock'); const at = (u, v) => { const t = PI * u; return [.004 + .055 * Math.sin(t) * (.35 + .65 * v), .12 * Math.cos(t) * (.8 + .2 * v), -.13 * (1 - v)]; }; g.tube(range(0, 1, 14).map(u => at(u, 1)), .0035, 6); g.tube([at(0, 1), at(1, 1)], .003, 5); for (let i = -6; i < 14; i++) for (const s of [-1, 1]) { const line = range(0, 1, 6).map(v => [s > 0 ? i / 14 + v * .4 : 1 - i / 14 - v * .4, v]).filter(([u]) => u >= 0 && u <= 1).map(q => at(...q)); if (line.length > 1) g.tube(line, .0009, 3); } onX(g, 0, 0, .05, () => g.turn([[.012, 0], [.009, .01], [0, .014]], 8)); });
  K('notice', {evidence: SALE + '; fittings brief', status: 'sister', ship: 'Olympic', label: 'Framed notice', material: 'firstNickel', note: 'Its text is not known and is left as grey lines'}, g => g.at(place(0, 0, 0, -PI / 2), () => { g.mat('firstNickel'); frame(g, rect(-.10, -.13, .10, .13), 0, [[0, 0], [0, .009], [-.010, .009], [-.012, .004]]); g.mat('linen'); face(g, -.09, -.12, .09, .12, .003); g.mat('firstLine'); for (let i = 0; i < 13; i++) face(g, -.07 + (i ? 0 : .03), .085 - i * .014, .07 - (i ? (i * 7 % 5) * .006 : .03), .0895 - i * .014, .0036); }));
  K('heater', {evidence: 'The Shipbuilder 1911, Fig. 128; fittings brief', status: 'sister', ship: 'Olympic', solid: true, label: 'Electric heater', material: 'firstLine', note: '.65 by .22 by .90. Place inferred'}, g => { g.step = 1; g.mat('firstLine'); g.box([-.0, -.325, .06], [.20, .325, .10], {bevel: .008}); g.box([0, -.325, .80], [.20, .325, .86], {bevel: .012}); g.box([-.0, -.34, .86], [.215, .34, .88], {bevel: .008}); for (const s of [-1, 1]) { g.box([0, s * .325 - (s > 0 ? .05 : 0), .10], [.20, s * .325 + (s > 0 ? 0 : .05), .80], {bevel: .006}); for (const x of [.03, .17]) turned(g, x, s * .28, 0, [[.012, 0], [.022, .02], [.018, .06]], 8); } g.mat('dark'); g.quad([.10, -.275, .10], [0, .55, 0], [0, 0, .70]); g.mat('brass'); for (let i = 0; i < 15; i++) g.tube([[.185, -.262 + i * .0375, .10], [.185, -.262 + i * .0375, .80]], .005, 6); });
  K('rack', {...list, solid: false, label: 'Luggage rack', material: 'firstNickel', note: '.9 m wide. Mesh inferred'}, g => { g.mat('firstNickel'); const W = .45, D = .30; for (const [a, b] of [[[0, -W, 0], [D, -W, .03]], [[0, W, 0], [D, W, .03]], [[D, -W, .03], [D, W, .03]], [[0, -W, -.14], [D, -W, .03]], [[0, W, -.14], [D, W, .03]], [[.01, -W, 0], [.01, W, 0]]]) g.tube([a, b], .007, 6); for (let i = 1; i < 18; i++) g.tube([[0, mix(-W, W, i / 18), .0], [D, mix(-W, W, i / 18), .03]], .0012, 3); for (let i = 1; i < 6; i++) g.tube([[D * i / 6, -W, .005 * i], [D * i / 6, W, .005 * i]], .0012, 3); });
  K('glasses', {...list, solid: false, label: 'Holder for bottle and glasses', material: 'firstNickel'}, g => { g.mat('firstNickel'); g.box([0, -.15, -.006], [.006, .15, .05], {bevel: .002}); for (const [y, r] of [[-.095, .036], [0, .046], [.095, .036]]) { g.tube(range(0, 2 * PI, 16).map(t => [.012 + r + r * Math.cos(t), y + r * Math.sin(t), .03]), .0035, 5); g.mat(y ? 'restCrystal' : 'restCrystal'); g.at(place(.012 + r, y, -.035), () => g.turn(y ? [[0, 0], [.026, 0], [.032, .10], [.030, .10], [.024, .006], [0, .006]] : [[0, 0], [.038, 0], [.042, .11], [.018, .16], [.017, .21], [0, .21]], 14)); g.mat('firstNickel'); } });
  void oval;
}
