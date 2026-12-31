// The slop sink of a housemaid's or steward's cupboard: a hopper of white ware on a foot, a hinged
// grid of brass for the pail, two bib taps over it. crew/props/slop-sink.md.
// Axes: x out of the wall, y to the right of whoever faces it. Origin on the floor at the wall.
import {both, range} from '../trades/lower-kit.mjs';
import {oval, lathe, pipe, sides, clip, WARE, GUN, PAINT, WATER, VOID} from './_sanitary.mjs';

const Y = .110, Z = .86, H = .46;
export default {
  name: 'slop-sink', label: 'Slop sink', status: 'maker', ship: 'Titanic', mount: 'floor',
  evidence: 'The Shipbuilder 1911, Plate V: "Slop" on F; the catalogues of Doulton, 1904, and Shanks for the form: hopper on a pedestal with a hinged grid (briefs/gaps-wash.md)',
  note: 'No picture of one on Titanic or Olympic is known: form and size are inferred.', budget: 2500, wear: 1, solid: true, material: WARE, options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 1.2, budget: 7000}, far: {with: {form: 'far'}, at: 6, budget: 480}},
  joints: {fh: [.030, -Y, .60], fc: [.030, Y, .60], waste: [.250, 0, 0]}, look: [.2, 0, .5],
  moving: {grid: {how: 'turn', at: [.075, 0, H + .008], axis: [0, 1, 0], from: 0, to: -85, rest: 0}, hot: {how: 'turn', at: [.075, -Y, Z], axis: [0, 0, 1], from: 0, to: 90, rest: 0}, cold: {how: 'turn', at: [.075, Y, Z], axis: [0, 0, 1], from: 0, to: 90, rest: 0}},
  photos: [],
  draw(g, p) {
    const {form} = p.with, far = form === 'far', near = form === 'near', n = near ? 40 : far ? 10 : 22, m = sides(form, 14, 7, 4), o = (cx, a, b, z, e = 6) => oval(cx, 0, a, b, z, n, e); g.step = 9; g.mat(WARE);
    const body = [o(.25, .130, .120, 0, 4), o(.25, .130, .120, .022, 4), o(.25, .092, .088, .045, 3), o(.25, .085, .082, .14, 3), o(.25, .120, .125, .23, 4), o(.250, .205, .215, .32), o(.250, .225, .235, H - .05), o(.250, .234, .244, H - .042), o(.250, .236, .246, H - .012), o(.250, .228, .238, H), o(.250, .204, .214, H), o(.250, .196, .206, H - .010), o(.250, .190, .200, .345), o(.250, .110, .115, .262, 3), o(.250, .052, .052, .225, 2), o(.250, .0006, .0006, .218, 2)];
    g.loft(far ? [0, 3, 5, 8, 10, 12, 14, 15].map(i => body[i]) : body, {closeU: true, creaseRow: far ? [] : [1, 6]}); g.mat(WATER); { const k = o(.25, .098, .098, .252, 3), c = g.vertex([.25, 0, .252], [0, 0, 1], [0, 0]), v = k.map(q => g.vertex(q, [0, 0, 1], [q[0], q[1]])); v.forEach((a, i) => g.tri(c, a, v[(i + 1) % n])); }
    // A slab of ware up the wall behind the taps.
    g.mat(WARE); g.box([.002, -.24, H - .02], [.020, .24, Z + .14], {bevel: far ? 0 : .005, skip: '-x'});
    p.move('grid', () => { g.mat(GUN); const x0 = .075, x1 = .430, w = .180, z = H + .008; g.tube([[x0, -w, z], [x1, -w, z], [x1, w, z], [x0, w, z], [x0, -w, z]], .006, m, {caps: true}); for (const y of range(-w, w, far ? 3 : 8).slice(1, -1)) g.tube([[x0, y, z], [x1, y, z]], .0036, near ? 6 : 3); });
    for (const [name, k] of [['hot', -1], ['cold', 1]]) { const y = k * Y; g.mat(GUN); lathe(g, [.020, y, Z], [1, 0, 0], [[.024, 0], [.024, .005], [.013, .009], [.013, .035]], m); lathe(g, [.075, y, Z - .024], [0, 0, 1], [[.0005, 0], [.016, .002], [.020, .014], [.020, .034], [.014, .044], [.0005, .046]], m); g.tube([[.050, y, Z], [.075, y, Z], [.115, y, Z - .002], [.130, y, Z - .018], [.130, y, Z - .046]], .0105, m, {caps: true}); p.move(name, () => { g.mat(GUN); g.tube([[.075, y, Z + .018], [.075, y, Z + .040]], .006, m); g.tube([[.075, y - .032, Z + .042], [.075, y + .032, Z + .042]], .0062, m, {caps: true}); }); g.mat(PAINT); g.tube([[.030, y, H - .022], [.030, y, .60 - .20], [.030, y, .30]].slice(0, 0).concat([[.030, y, .60], [.030, y, Z - .012]]), .0115, m, {caps: true}); }
    if (!far) { g.mat(GUN); for (const [x, y] of [[.112, .082], [-.112, .082], [.112, -.082], [-.112, -.082]]) lathe(g, [.25 + x * .95, y, .021], [0, 0, 1], [[.011, 0], [.009, .004], [.0005, .007]], near ? 8 : 5); }
  },
};
export {clip, pipe, both, VOID};
