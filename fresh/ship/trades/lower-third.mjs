// A third-class cabin for four: two pairs of berths face each other, with the
// basin between their heads, opposite the door. After Byron's picture of
// Olympic; what it does not show, after the plate of the White Star booklet
// and Laurentic's cabin (H1359).
//
// Axes: X from the wall of the basin, Y across, from the one pair to the other.
import {place, sub} from '../core.mjs';
import {THIRD, range, both, box, surface, pillow, slab, turned, knob, handed, shape, frameOf, walls, floor, steelwork, lights, beamsOf, vented} from './lower-kit.mjs';

// The luggage rack: battens along x, crosspieces over them, y from the wall. `foot`: how high over its origin
// something `half` thick that comes up at (x, y) meets it, or null where it passes between.
export const LUGGAGE = {slats: range(.06, .56, 5), wide: .056, thick: .020, y: [.02, .60], cross: {x: [.06, .94], wide: .04, high: .022},
  foot(x, y, half) { return this.slats.some(v => Math.abs(y - v) < this.wide / 2 + .004) ? -this.thick : y > this.y[0] && y < this.y[1] && this.cross.x.some(v => Math.abs(x - v) < this.cross.wide / 2 + half) ? 0 : null; }};
const LONG = 1.83, DEEP = .61, DARK = 'mahoganyDark';
const LIKE = {evidence: 'Harland & Wolff H1359, Laurentic, 1909, third-class cabin', status: 'similar', ship: 'Laurentic'};

// Two berths: along +x from the wall with the basin, back y = 0, open to +y.
// Each is a shallow box: a dark board in front, white plates at the ends.
function bunks(g) {
  g.step = 9; const L = LONG, Y = DEEP;
  for (const [z, up] of [[.33, 0], [1.24, 1]]) {
    g.mat(DARK); slab(g, [[.012, z], [L - .012, z], [L - .012, z + .27], [L - .03, z + .285], [.03, z + .285], [.012, z + .27]], [0, Y - .022, 0], [1, 0, 0], [0, 0, 1], [0, .022, 0]);
    // End plates, white, a little higher than the board and hooked over it.
    g.mat('lowerPaint'); for (const x of [0, L - .014]) { slab(g, [[0, z - .035], [Y + .012, z - .035], [Y + .012, z + .012], [Y - .004, z + .03], [Y - .004, z + .275], [Y - .03, z + .315], [0, z + .315]], [x, 0, 0], [0, 1, 0], [0, 0, 1], [.014, 0, 0]); }
    box(g, .014, .004, z + .02, L - .014, Y - .022, z + .032, 0); box(g, .014, 0, z + .02, L - .014, .016, z + .30, 0); box(g, .014, Y - .05, z + .012, L - .014, Y - .022, z + .02, 0);
    g.mat('linen'); box(g, .02, .016, z + .032, L - .02, Y - .026, z + .175, .03);
    // Counterpane, and the sheet turned down over it.
    surface(g, 'counterpane', (s, t) => { const x = .74 + s, y = Y - .026 - t; return [x, y, z + .192 + .010 * Math.sin(x * 6 + up * 2) * Math.sin(y * 9) - .06 * Math.max(0, 1 - t / .05) ** 2 - .05 * Math.max(0, 1 - (.555 - t) / .05) ** 2]; }, L - .765, .555, 9, 7, {flip: true, from: [.1 + up * .2, .05]});
    g.mat('linen'); surface(g, 'linen', (s, t) => { const y = Y - .024 - t, x = .47 + s; return [x, y, z + .200 + .012 * Math.sin(Math.PI * s / .34) + .006 * Math.sin(y * 13 + x * 5) - .05 * Math.max(0, 1 - t / .05) ** 2]; }, .34, .56, 6, 8, {flip: true});
    pillow(g, 'check', .245, .30, z + .165, .39, .54, .13, .3);
  }
  // A hand hold on the upper board. The list counts sixty brass bunk handles.
  for (const x of [.30, L - .30]) { g.mat('brass'); g.tube([[x - .055, Y, 1.40], [x - .055, Y + .028, 1.40], [x + .055, Y + .028, 1.40], [x + .055, Y, 1.40]], .006, 7); both(k => g.at(place(x + k * .055, Y, 1.40, Math.PI / 2), () => turned(g, 0, 0, 0, [[.016, 0], [.014, .003], [.007, .005]], 9))); }
  // Iron uprights at the foot carry the upper berth.
  g.mat('lowerPaint'); g.tube([[L - .045, Y - .035, 0], [L - .045, Y - .035, 1.24]], .013, 8); g.tube([[.045, Y - .035, 0], [.045, Y - .035, .33]], .013, 8); g.at(place(L - .045, Y - .035, 0), () => g.turn([[.034, 0], [.032, .006], [.014, .012]], 10));
}

// Basin with its water tank, on one dark board: front +x, wall x = 0.
function basin(g) {
  g.step = 9; const w = .26; g.mat(DARK);
  const arch = [[-.175, .70], [.175, .70], [.205, 1.02], [w, 1.12], [w, 1.44], ...range(0, 1, 6).map(t => [w - .11 + .11 * Math.cos(t * Math.PI / 2), 1.44 + .11 * Math.sin(t * Math.PI / 2)]), ...range(0, 1, 6).map(t => [-w + .11 - .11 * Math.sin(t * Math.PI / 2), 1.44 + .11 * Math.cos(t * Math.PI / 2)]), [-w, 1.12], [-.205, 1.02]];
  slab(g, arch, [0, 0, 0], [0, 1, 0], [0, 0, 1], [.02, 0, 0]);
  // Tank of white ware: its foot drawn in, its ends canted, moulded over.
  g.mat('china'); const ring = (d, h, z) => [[.02, -h], [.02 + d * .55, -h], [.02 + d, -h + .055], [.02 + d, h - .055], [.02 + d * .55, h], [.02, h]].map(([x, y]) => [x, y, z]);
  g.loft([ring(.105, .175, 1.150), ring(.115, .185, 1.158), ring(.115, .188, 1.172), ring(.15, .222, 1.245), ring(.155, .228, 1.27), ring(.155, .226, 1.345), ring(.150, .222, 1.352), ring(.168, .240, 1.372), ring(.168, .242, 1.392), ring(.155, .228, 1.402)], {creaseCol: [1, 2, 3, 4], creaseRow: [1, 2, 3, 6, 7, 8, 9]});
  g.fill([[.02, -.228], [.105, -.228], [.175, -.173], [.175, .173], [.105, .228], [.02, .228]], ([x, y]) => [x, y, 1.402], {step: 9}); g.fill([[.02, -.175], [.078, -.175], [.125, -.12], [.125, .12], [.078, .175], [.02, .175]], ([x, y]) => [x, y, 1.150], {step: 9, flip: true});
  // Three sockets: the carafe in the middle, a glass with a napkin on each side.
  for (const [y, r] of [[-.145, .043], [0, .055], [.145, .043]]) g.at(place(.092, y, 1.402), () => g.turn([[r, 0], [r + .003, .022], [r, .030], [r - .009, .030], [r - .011, .004], [.0005, .003]], 14));
  g.mat('glass'); g.at(place(.092, 0, 1.408), () => g.turn([[.041, 0], [.048, .03], [.046, .085], [.02, .13], [.016, .165], [.022, .185]], 10));
  both(k => { g.mat('glass'); g.at(place(.092, k * .145, 1.408), () => g.turn([[.027, 0], [.033, .092]], 9)); g.mat('linen');
    // A napkin folded to a fan stands in it.
    g.at(place(.092, k * .145, 1.43), () => surface(g, 'linen', (s, t) => { const a = (s / .5 - .5) * 2.5, r = .012 + t * .95, f = .012 * Math.sin(s / .5 * 7 * Math.PI) * (.3 + t * 5); return [.018 * Math.cos(a * 2) * t * 4 + f, r * Math.sin(a) * .80, r * Math.cos(a) * 1.0]; }, .5, .175, 28, 4, {two: true})); });
  // Pipe with its cock, down to the basin.
  g.mat('brass'); g.tube([[.05, 0, 1.152], [.05, 0, .96], [.055, 0, .885], [.075, 0, .862]], .0065, 7, {caps: true}); g.at(place(.05, 0, 1.035), () => { g.turn([[.007, -.022], [.013, -.012], [.013, .012], [.007, .022]], 8); g.tube([[0, 0, 0], [.028, 0, 0]], .006, 6, {caps: true}); g.tube([[.028, -.026, .004], [.028, 0, 0], [.028, .026, -.004]], .005, 6, {caps: true}); }); turned(g, .02, 0, .985, [[.016, 0], [.015, .003], [.007, .006], [.007, .03]], 8);
  // Basin: a bowed front, a shelf at the back, a hollow in the middle.
  g.mat('china'); const N = 26, out = (k, z, x0 = 0) => Array.from({length: N}, (_, i) => { const t = i / N * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), y = .235 * Math.sign(s) * Math.abs(s) ** .72, x = c > 0 ? .19 + .20 * c ** .85 : .19 + .17 * Math.sign(c) * Math.abs(c) ** .35; return [Math.max(.021, .19 + (x - .19) * k + x0), y * k, z]; }), cup = (k, z) => Array.from({length: N}, (_, i) => { const t = i / N * 2 * Math.PI; return [.225 + .135 * k * Math.cos(t), .185 * k * Math.sin(t), z]; });
  g.loft([out(.42, .60, -.03), out(.56, .635, -.02), out(.86, .690), out(.965, .706), out(.97, .752), out(1, .760), out(1, .776), out(.975, .784), cup(1.0, .782), cup(.96, .768), cup(.80, .705), cup(.48, .668), cup(.02, .660)], {closeU: true, creaseRow: [3, 4, 5, 8]});
  box(g, .021, -.215, .780, .034, .215, .80, .004);
  g.mat('brass'); g.at(place(.225, 0, .662), () => g.turn([[.022, 0], [.018, .004], [.0005, .003]], 10)); g.tube([[.06, .11, .795], [.065, .11, .787], [.11, .10, .780], [.16, .075, .735], [.20, .05, .685]], .003, 5); g.mat('lowerBase'); g.at(place(.205, .045, .672), () => g.turn([[.012, 0], [.016, .016], [.0005, .018]], 8));
  // Waste: a tapered pipe of ware and a cock under it.
  g.mat('china'); g.at(place(.13, 0, 0), () => g.turn([[.032, .455], [.036, .47], [.075, .585], [.088, .60], [.088, .625]], 14)); g.mat('brass'); g.tube([[.13, 0, .462], [.13, 0, .39], [.10, 0, .355], [.0, 0, .345]], .017, 8); both(k => knob(g, .145, k * .018, .43, .010));
}

function things(s) {
  handed(s, 'bunks', {label: 'Two third-class berths', material: DARK, solid: false, ...THIRD, note: 'Iron framing with boards, two feet wide, spring bottoms. The uprights at the foot are inferred: the picture ends before them. Hue of covers inferred.'}, bunks);
  s.kind('lower/basin', {label: 'Basin with water tank', material: 'china', solid: false, ...THIRD, note: 'White ware on one dark board. The tank was filled by hand; no pipe comes to it.', joints: {waste: [0, 0, .345]}}, basin);
  s.kind('lower/glass', {label: 'Looking glass', material: DARK, ...THIRD, note: 'Size and height from Byron’s picture against the tank, .50 wide.'}, g => { g.step = 9; const w = .15, h = .175; g.mat(DARK); for (const [a, b, c, d] of [[-w, -h, w, -h + .02], [-w, h - .02, w, h], [-w, -h + .02, -w + .02, h - .02], [w - .02, -h + .02, w, h - .02]]) box(g, 0, a, b, .02, c, d, .003); g.mat('brass'); box(g, 0, -.008, h - .002, .004, .008, h + .026, 0); g.mat('mirror'); g.quad([.012, -w + .02, -h + .02], [0, 2 * w - .04, 0], [0, 0, 2 * h - .04], {step: 9}); });
  s.kind('lower/coathook', {label: 'Double coat hook', material: 'lowerBase', ...THIRD, note: 'Dark in the picture: japanned or bronzed iron.'}, g => { g.step = 9; g.mat('lowerBase'); slab(g, [[-.018, -.045], [.018, -.045], [.027, .01], [.018, .042], [-.018, .042], [-.027, .01]], [0, 0, 0], [0, 1, 0], [0, 0, 1], [.006, 0, 0]); g.tube([[.005, 0, .015], [.03, 0, .02], [.055, 0, .045], [.062, 0, .07]], .006, 6, {caps: true}); both(k => g.tube([[.005, k * .008, -.018], [.028, k * .016, -.032], [.040, k * .022, -.016]], .0055, 6, {caps: true})); });
  s.kind('lower/shelf', {label: 'Bracket shelf', material: DARK, evidence: 'Sale list of Olympic, 1935, lots 2870 and 2871: mahogany bracket shelves, 2 ft wide', status: 'sister', ship: 'Olympic', note: 'Form inferred.'}, g => { g.step = 9; g.mat(DARK); box(g, 0, -.305, 0, .15, .305, .018, .005); both(k => slab(g, [[0, 0], [.12, 0], [.115, -.02], [.05, -.045], [.022, -.09], [.015, -.13], [0, -.13]], [0, k * .22 - .009, 0], [1, 0, 0], [0, 0, 1], [0, .018, 0])); });
  s.kind('lower/flap', {label: 'Flap seat', material: DARK, solid: false, ...LIKE, note: 'Let down on two thin stays. The list of Olympic counts seven seats on brackets for this section.'}, g => { g.step = 9; g.mat(DARK); box(g, 0, -.25, .43, .30, .25, .455, .006); g.mat('iron'); both(k => { g.tube([[.27, k * .225, .455], [.004, k * .225, .72]], .0045, 5); box(g, 0, k * .225 - .012, .69, .005, k * .225 + .012, .74, 0); }); });
  s.kind('lower/vent', {label: 'Air box at the foot of the wall', material: 'lowerPaint', ...LIKE, note: 'One metre, stretched to its wall. Slots along its face.'}, g => { g.step = 9; g.mat('lowerPaint'); box(g, 0, -.5, 0, .055, .5, .15, .004); g.mat('dark'); for (const y of range(-.45, .45, 12)) g.quad([.0556, y - .026, .06], [0, .052, 0], [0, 0, .022], {step: 9}); });
  s.kind('lower/rack', {label: 'Luggage rack', material: 'lowerPaint', ...THIRD, note: 'Battens under the beams, over the upper berth. One metre of it, stretched.'}, g => { g.step = 9; g.mat('lowerPaint'); const {slats, wide, thick, cross, y: [y0, y1]} = LUGGAGE; for (const y of slats) box(g, 0, y - wide / 2, -thick, 1, y + wide / 2, 0, .003); for (const x of cross.x) box(g, x - cross.wide / 2, y0, 0, x + cross.wide / 2, y1, cross.high, .002); });
}

// `wash` and `berth`: walls behind the basin and behind the first pair.
// `steel`: walls that are the ship's own plating and not joiner's work.
// `knee`: the steel comes round on the wall of the basin, as Byron shows.
// `box`: the raised box under the basin in his picture, in place of the grille.
export const THIRD_ROOMS = {
  // The cabin of BL24990/053. In the picture the beams run along the wall of the basin, so that wall
  // stands across the ship; bare steel begins right of the basin; the glass shows the door opposite; the
  // cabin is about 2.47 broad. A beam stands right before that wall: with the listed flange of .089 the
  // camera puts its web at .12, the flange towards the wall and .03 short of it, where light comes through
  // (out/cabin-third/beamread.py). Of 182 cabins with a basin so placed this one comes nearest
  // (beamwall.mjs): a frame at .16, its flange to the wall, 2.41 broad, the door opposite. In room 18 the
  // frame lies in the wall itself; in room 11 the beams run the other way. Which cabin Byron stood in is not
  // recorded, and she was Olympic: inferred. What the raking steel belongs to is not found on the plan.
  // `off`: the basin beside the middle of the cabin, as in the picture.
  'f-third-no3-room-27': {wash: 1, berth: 2, steel: [], knee: 1, box: true, off: -.138},
  'f-third-no3-room-11': {wash: 0, berth: 1, steel: [3]},   // the bulkhead at 183.79
  'f-third-no3-room-05': {wash: 2, berth: 3, steel: [3], knee: -1},
  // The common kind: of 221 basins on the plan 164 stand like this, on a wall
  // across the ship, so that the beams run along it as in Byron's picture.
  'f-third-no3-room-12': {wash: 3, berth: 0, steel: []},
};
export const before = things;
export function third(s, id, o) {
  const R = shape(id), parent = `cabins/${R.r.d}/${id}`, base = 'lower/' + id, F = frameOf(R, o.wash, o.berth), wide = R.edges[o.wash].l, long = R.edges[o.berth].l, mid = wide / 2 + (o.off ?? 0);
  // A prop at x, y of the cabin, its back to the wall that `out` looks away from.
  const X = [F.at(1, 0)[0] - F.o[0], F.at(1, 0)[1] - F.o[1]], Y = [F.at(0, 1)[0] - F.o[0], F.at(0, 1)[1] - F.o[1]], prop = (g, name, x, y, z, out, more = {}) => { const p = F.at(x, y); g.put('prop/' + name, ...p, R.floor(p[0]) + z, Math.atan2(out[1], out[0]), more); }, back = v => [-v[0], -v[1]];
  // Pillows at the wall of the basin: to the right or left of whoever faces the berths.
  const hand = out => -(X[0] * -out[1] + X[1] * out[0]) > 0 ? 1 : -1;
  const part = (name, title, more, draw) => s.part({id: `${base}/${name}`, name: title, parent, region: 'lower', ...THIRD, ...more}, draw);
  part('walls', 'White boarding and the bulkhead', {material: 'lowerWhite', note: 'Bays with a wide head and a small cornice, after Byron. The bulkhead is bare plate; its bars are inferred.'}, g => {
    const lean = z => .2345 + (z - 1.725) * .180, end = mid + lean(R.steel - .05), keep = o.knee > 0 ? [0, end] : [wide - end, wide];
    // The panels beside the basin where the camera reads them, from the middle of the basin; those hidden by the
    // berths follow at the same distance. The last one's edge leans with the batten in the picture; here it is upright.
    keep.list = [[-1.051, -.924], [-.836, -.552], [-.460, -.188], [-.092, .150]].map(([a, b]) => o.knee > 0 ? [mid + a, mid + b] : [wide - mid - b, wide - mid - a]).map(([a, b]) => [Math.max(a, .035), Math.min(b, wide - .035)]).filter(([a, b]) => b - a > .06).sort((a, b) => a[0] - b[0]);
    walls(g, R, {style: b => o.steel.includes(b.i) ? 'steel' : 'sunk', foot: .10, cornice: .106, keep: o.knee ? {[o.wash]: keep} : {}});
    // Bars and rivets of the bulkhead.
    for (const i of o.steel) { const b = R.edges[i], n = Math.max(2, Math.round(b.l / .76)); g.mat('steelWhite'); for (let k = 1; k < n; k++) { const s = b.l * k / n, c = [b.at(s, 0, 0), b.at(s, 0, .075)]; g.quad(c[0], sub(c[1], c[0]), [0, 0, R.h], {step: .8}); g.quad(c[0], sub(c[1], c[0]), [0, 0, R.h], {step: .8, back: true}); const a = b.at(s, 0, .009), d = b.at(s + .075, 0, .009); g.quad(a, sub(d, a), [0, 0, R.h], {step: .8}); for (const z of range(.12, R.h - .12, 14)) stud(g, b, s + .045, z, .009); } }
    // The steel that comes round behind the basin, with its slanted edge.
    // It leans out by .18 in one from behind the board of the basin, and passes .23 beside
    // the middle at 1.725: camera refitted to BL24990/053 (out/cabin-third/refit.py).
    if (!o.knee) return;
    const b = R.edges[o.wash], t = .019, S = d => o.knee > 0 ? mid + d : b.l - mid - d, P = [[mid, 0], [lean(1), 0], [lean(1), 1], [lean(R.h), R.h], [mid, R.h]].map(([d, z]) => [S(d), z]);
    g.mat('steelWhite'); g.fill(P, ([s, z]) => b.at(s, z, t), {step: .7});
    // An angle runs up the edge with its rivets, and the joiner's bead beside it.
    const strip = (d0, d1, out, mat, z0 = 1, z1 = R.h) => { const q = (d, z, o) => b.at(S(lean(z) + d), z, o), up = sub(q(0, z1, 0), q(0, z0, 0)), face = (p, e) => { for (const back of [false, true]) g.quad(p, e, up, {step: .3, back}); }; g.mat(mat); face(q(d0, z0, out), sub(q(d1, z0, out), q(d0, z0, out))); for (const d of [d0, d1]) face(q(d, z0, 0), sub(q(d, z0, out), q(d, z0, 0))); };
    strip(.002, .113, t + .010, 'steelWhite');   // .111 broad by the camera
    strip(-.046, -.002, .020, 'lowerPaint', 1.5, R.steel - .09); strip(-.034, -.012, .027, 'lowerPaint', 1.5, R.steel - .09);
    // The board of the basin lies over the angle up to 1.55, so no rivet is to be seen there.
    for (let z = 1.165; z < R.h - .05; z += .138) if (z > 1.5 || lean(z) + .069 > .30) stud(g, b, S(lean(z) + .069), z, t + .010); for (let z = .105; z < R.h - .05; z += .128) stud(g, b, S(.79 - .049 * z), z, t);
    for (let i = 1; i < 3; i++) { const [p, q] = [P[i], P[i + 1]], a = b.at(...p, 0); g.quad(a, sub(b.at(...q, 0), a), sub(b.at(...p, t), a), {step: 9}); g.quad(a, sub(b.at(...q, 0), a), sub(b.at(...p, t), a), {step: 9, back: true}); }
  });
  part('floor', 'Plain linoleum', {material: 'linoRed', note: 'Red after the booklet’s plate.'}, g => floor(g, R, 'linoRed'));
  if (o.box) part('box', 'Raised box under the basin', {material: 'linoRed', status: 'sister', note: 'Seen in Byron’s picture between the feet of the lower berths. .28 high and .33 deep by the camera refitted to the picture; it may be off by .03. What it covers is not known, nor its colour.'}, g => { const a = R.edges[o.wash], half = wide / 2 - DEEP - .03, p = (s, z, out) => a.at(wide / 2 + s, z, out), H = .276, D = .326, top = p(-half, H, D); g.mat('linoRed'); g.quad(top, sub(p(half, H, D), top), sub(p(-half, H, 0), top), {step: .3}); const f = p(-half, 0, D - .005); g.quad(f, sub(p(half, 0, D - .005), f), [0, 0, H], {step: .3}); for (const k of [-1, 1]) { const c = p(k * half, 0, 0), d = sub(p(k * half, 0, D - .005), c); g.quad(c, d, [0, 0, H], {step: .4, back: k > 0}); } });
  part('deckhead', 'Beams and rivets overhead', {material: 'deckhead', note: 'Stations by the frame table; depth by section.mjs.'}, g => steelwork(g, R));
  if (R.edges.some(e => e.side)) part('side', 'Side light and its casing', {material: 'lowerPaint', note: 'Form of the casing inferred.'}, g => lights(g, R));
  part('furniture', 'Berths, basin and rack', {material: DARK}, g => {
    for (const [y, out] of [[.016, Y], [wide - .016, back(Y)]]) prop(g, 'berths-third', .012 + LONG / 2, y, 0, out, {with: {hand: hand(out)}}); prop(g, 'basin-third', o.knee ? .013 : .001, mid, 0, X); const l = LONG - .2;
    F.put(g, 'rack', .12, .004, R.steel, {hand: 1, scale: [l, 1, 1]});
    if (o.flap !== false && long - LONG > .3) prop(g, 'flap-seat-third', long - .004, wide - .32, 0, back(X));
  });
  part('fittings', 'Glass, hooks, towels and small things', {material: 'brass', note: 'Hooks about five to a cabin by the sale list. The places of notice, slide and shelf are inferred.'}, g => {
    prop(g, 'mirror-third', .022, mid - .014, 1.713, X); prop(g, 'hook-double-dark', .001, mid - .386, 1.751, X);
    if (!o.box) F.put(g, 'vent', .016, mid, 0, {scale: [1, Math.min(1, wide - 2 * DEEP - .1), 1]});
    const D = R.edges.find(e => e.holes.some(h => h.lo < .1 && !h.port)), d = D.holes.find(h => h.lo < .1), put = (name, s, z) => { const p = D.at(s, z, .002); g.put(name.includes('/') ? name : 'lower/' + name, ...p, Math.atan2(D.n[1], D.n[0])); };
    for (const s of [d.a - .20, d.a - .42, d.b + .20]) if (s > .08 && s < D.l - .08) put('prop/hook-double-dark', s, 1.72); if (d.b + .42 < D.l) put('notice', d.b + .46, 1.60); if (!vented(id)) put('slide', (d.a + d.b) / 2, 2.09); prop(g, 'bracket-shelf', .95, wide - .002, 1.93, back(Y));
  });
  const xs = beamsOf(R).map(x => (x - F.o[0]) * (F.at(0, 1)[0] - F.o[0])).sort((a, b) => a - b), y = xs.reduce((a, b) => Math.abs(b - mid) < Math.abs(a - mid) ? b : a, 9);
  part('lamp', 'Lamp', {material: 'brass', note: 'One bare bulb, as in the booklet’s plate; fifty ceiling lights for the fifty cabins of section J in the sale list.'}, g => { const p = F.at(Math.min(1.25, long * .56), Math.abs(y - mid) < 1 ? y + (y > mid ? -.13 : .13) : mid), z = R.floor(p[0]) + R.h; g.put('lower/bulb', ...p, z, 0); g.lamp([p[0], p[1], z - .10], [1, .72, .42], 1.4, .035, {joint: [p[0], p[1], z]}); });
}
// A rivet standing on a wall.
function stud(g, b, s, z, out) { const p = b.at(s, z, out); g.put('lower/stud', ...p, Math.atan2(b.n[1], b.n[0])); }
export const studs = s => s.kind('lower/stud', {label: 'Rivet', material: 'steelWhite', ...THIRD}, g => { g.step = 9; g.mat('steelWhite'); turned(g, 0, 0, 0, [[.0175, 0], [.0145, .009], [.0005, .0135]], 7); });
