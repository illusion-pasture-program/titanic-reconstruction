// Utley's ventilating side light, F deck aft: air comes in while the sea stays out.
// After the section of the maker, read off at 1.72 mm to the pixel (its hole = .381).
// Page: crew/props/side-light.md.
//
// How it works. The port glass at the ship's side is taken out in fair weather. Spray
// that comes in rises in the hood and lifts two weighted floats, one above the other,
// against their seats; the cabin stays dry. Air goes past them and out at the cover in
// front, which a ring-nut bolt holds. The sloping glass lets the daylight through.
//
// The section gives heights and depths. Widths, the shape of the sloping glass and how
// its frame is held are inferred.
import {works} from '../works.mjs';
import {sizes, whole, tilted, about, stem, ringNut, FINE, DARK, IRON, RUBBER, LEAD, TURNS} from './_side-light.mjs';
const c = sizes('vent', .381); c.lugs = [];
const W = .205, V = .150, T = .008;                       // half widths: hood, valve chamber
const FOOT = [.129, -.190], HEAD = [.344, .253], TOP = .270; // the slope of the inner glass
const BACK = .079, FRONT = .329, CROWN = .640;            // valve chamber
const SEATS = [.372, .530], FLOAT = .090, LIFT = .022;    // under each diaphragm a float
const PIN = [.350, .497], BOLT_Z = .668, PLATE_X = .3425; // inlet cover: hinge at its foot, bolt at its head
const hand = (to, law) => ({name: 'hand to ' + to, cam: ['hand', to], law: [[-1, law[0][1]], ...law, [101, law.at(-1)[1]]]});
const lift = i => ({name: 'water to float ' + i, cam: ['water', 'float-' + i], law: [[-1, 0], [i * 50, 0], [i * 50 + 50, LIFT], [101, LIFT]]});
const links = [hand('nut', [[0, 0], [35, 360 * TURNS]]), hand('run', [[0, 0], [35, TURNS * LEAD]]), hand('bolt', [[35, 0], [50, 80]]), hand('cover', [[50, 0], [100, 120]])], rise = [0, 1].map(lift);
export default {
  name: 'side-light-vent', label: 'Ventilating side light, Utley',
  evidence: 'Section of the patent Utley port; United States patent 743599 of 1903; Mark Chirnside for their use on F deck of Olympic', status: 'maker',
  note: 'Heights and depths by the section. Widths, the shape of the sloping glass and which lights of F had it are inferred.',
  mount: 'wall', up: 1.5, budget: 4800, wear: 2, material: IRON, look: [.17, 0, .2],
  options: {form: 'plain', sea: false, room: false, lean: 0},
  forms: {near: {with: {form: 'near'}, at: 1.6, budget: 9000}, far: {with: {form: 'far'}, at: 8, budget: 1000}},
  photos: [{file: 'side-lights/utley-ventilating-section.jpg', note: 'Section by the maker'}],
  works: works({
    parts: {
      hand: {turn: [1, 0, 0], at: [0, 0, 0], hidden: true}, water: {turn: [1, 0, 0], at: [0, 0, 0], hidden: true},
      bolt: {turn: about(90).Z, at: [.349, 0, BOLT_Z]}, run: {slide: [1, 0, 0], on: 'bolt', hidden: true}, nut: {turn: [1, 0, 0], at: [0, 0, BOLT_Z], on: 'run'},
      cover: {turn: [0, 1, 0], at: [PIN[0], 0, PIN[1]]}, 'float-0': {slide: [0, 0, 1]}, 'float-1': {slide: [0, 0, 1]},
    },
    links: [...links, ...rise],
    touch: [['bolt', 'frame', 'its pin in the cheeks', {at: [.349, 0, BOLT_Z], r: .020}], ['bolt', 'nut', 'thread', {at: [.388, 0, BOLT_Z], on: 'bolt', r: .032}], ['cover', 'frame', 'the pin of its hinge', {at: [PIN[0], 0, PIN[1]], r: .070}]],
    driver: {part: 'hand', unit: 'degrees', from: 0, to: 100, rest: 0, secs: 8, without: rise.map(l => l.name), by: 'by hand: ring nut, bolt, then the inlet cover; the time is a guess'},
    drives: {water: {part: 'water', unit: 'degrees', from: 0, to: 100, rest: 0, secs: 2, without: links.map(l => l.name), by: 'a sea that rises in the hood: the lower float shuts first'}},
  }),
  draw(g, p) { tilted(g, p, () => light(g, p)); },
};
function light(g, p) {
    const F = FINE[p.with.form], far = p.with.form === 'far', bevel = far ? 0 : .002;
    // At the ship's side a fixed ring with the port glass in it.
    whole(g, {with: {...p.with, paint: false}, move: (n, d) => d()}, c);
    g.mat(IRON);
    // Hood: two cheeks, floor, roof, and flanges on the plate.
    const P = [[.0005, FOOT[1]], FOOT, HEAD, [HEAD[0], TOP], [.0005, TOP]], n = P.length;
    for (const s of [-1, 1]) {
      const at = [s * W, s * (W - T)], face = (y, o) => { const v = P.map(([x, z]) => g.vertex([x, y, z], [0, o, 0], [x, z])); for (let i = 2; i < n; i++) if (o < 0) g.tri(v[0], v[i - 1], v[i]); else g.tri(v[0], v[i], v[i - 1]); };
      face(at[0], s); face(at[1], -s);
      const y = [s * (W - .002), s * (W + .038)].sort((a, b) => a - b); g.box([.0005, y[0], FOOT[1]], [.0145, y[1], TOP], {bevel});
      if (!far) for (let i = 0; i < 4; i++) g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [.0143, s * (W + .021), FOOT[1] + .05 + i * .12], flip: false}, () => g.turn([[.0098, 0], [.009, .009], [.0003, .010]], 6));
    }
    g.box([.0005, -W, FOOT[1] - T], [FOOT[0], W, FOOT[1]]); g.box([.0005, -W - .038, TOP], [BACK, W + .038, TOP + .012], {bevel});
    // Roof of the hood, open under the chamber: here the water rises to the floats.
    g.box([BACK, -W, TOP], [.106, W, TOP + T]); g.box([.302, -W, TOP], [HEAD[0], W, TOP + T]); for (const s of [-1, 1]) { const y = [s * .098, s * W].sort((a, b) => a - b); g.box([.106, y[0], TOP], [.302, y[1], TOP + T]); }
    g.box([HEAD[0] - .010, -W, HEAD[1] - .008], [HEAD[0], W, TOP]); // lintel over the glass
    // The sloping glass in its frame. Local x up the slope, y across, z into the cabin.
    const l = Math.hypot(HEAD[0] - FOOT[0], HEAD[1] - FOOT[1]), u = [(HEAD[0] - FOOT[0]) / l, 0, (HEAD[1] - FOOT[1]) / l], sash = {X: u, Y: [0, 1, 0], Z: [u[2], 0, -u[0]], o: [FOOT[0], 0, FOOT[1]], flip: true};
    g.at(sash, () => {
      g.mat(DARK); const b = .045, z = [.0005, .0145];
      for (const [q, r] of [[[-.040, -W], [b, W]], [[l - b, -W], [l, W]], [[b, -W], [l - b, -W + b]], [[b, W - b], [l - b, W]]]) g.box([q[0], q[1], z[0]], [r[0], r[1], z[1]], {bevel: far ? 0 : .0015});
      if (!far) for (const y of [-W + .02, W - .02]) for (let i = 0; i < 5; i++) g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [.02 + i * (l - .04) / 4, y, .0143], flip: false}, () => g.turn([[.006, 0], [.005, .002], [.0003, .0025]], 6));
      g.mat('store/glass-clear'); const G = [b - .002, -W + b - .002, l - 2 * b + .004, 2 * W - 2 * b + .004];
      g.quad([G[0], G[1], .011], [G[2], 0, 0], [0, G[3], 0], {}); g.quad([G[0], G[1] + G[3], .003], [G[2], 0, 0], [0, -G[3], 0], {});
    });
    // Valve chamber: back, sides, crown, front with the air inlet.
    g.mat(IRON); const lo = TOP + T, inlet = [.532, .612, .105];
    g.box([BACK, -V, lo], [BACK + T, V, CROWN]); for (const s of [-1, 1]) { const y = [s * (V - T), s * V].sort((a, b) => a - b); g.box([BACK + T, y[0], lo], [FRONT, y[1], CROWN]); }
    g.box([BACK - .006, -V - .006, CROWN], [FRONT + .012, V + .006, CROWN + .012], {bevel});
    g.box([FRONT, -V, lo], [FRONT + .012, V, inlet[0]]); g.box([FRONT, -V, inlet[1]], [FRONT + .012, V, CROWN]); for (const s of [-1, 1]) { const y = [s * inlet[2], s * V].sort((a, b) => a - b); g.box([FRONT, y[0], inlet[0]], [FRONT + .012, y[1], inlet[1]]); }
    const cx = (BACK + FRONT) / 2, up = z => ({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [cx, 0, z], flip: false});
    if (!far) {
      // Diaphragms with a round way in the middle; floats of lead hang under them.
      for (const z of SEATS) for (const s of [-1, 1]) { const x = [s * .045, s * .117].sort((a, b) => a - b), y = [s * .045, s * (V - T)].sort((a, b) => a - b); g.box([cx + x[0], -V + T, z], [cx + x[1], V - T, z + .006]); g.box([cx - .045, y[0], z], [cx + .045, y[1], z + .006]); }
      g.at(up(CROWN + .0118), () => g.turn([[.016, 0], [.016, .012], [.0003, .014]], 6));
    }
    SEATS.forEach((z, i) => p.move('float-' + i, () => { if (far) return; g.mat(RUBBER); g.at(up(z - LIFT - .0005 - FLOAT), () => g.turn([[.0003, 0], [.086, 0], [.086, .062], [.074, .070], [.090, .080], [.090, .086], [.060, FLOAT], [.0003, FLOAT]], F.n)); }));
    // The cover over the inlet, hinged at its foot, and its bolt.
    const cheek = (y, z0, z1, x0, x1) => g.box([x0, y - .005, z0], [x1, y + .005, z1]);
    if (!far) { for (const y of [-.044, .044]) cheek(y, PIN[1] - .010, PIN[1] + .010, FRONT + .0115, PIN[0] + .008); g.mat(DARK); g.tube([[PIN[0], -.062, PIN[1]], [PIN[0], .062, PIN[1]]], .005, F.t, {caps: true}); g.mat(IRON); for (const y of [-.0145, .0145]) cheek(y, BOLT_Z - .011, BOLT_Z + .011, FRONT + .004, .357); g.box([FRONT + .002, -.0195, CROWN + .008], [FRONT + .008, .0195, BOLT_Z + .011]); }
    p.move('cover', () => {
      g.mat(IRON); g.box([PLATE_X, -.125, PIN[1] + .018], [PLATE_X + .010, .125, .626], {bevel});
      for (const y of [-.056, .056]) g.box([PIN[0] - .006, y - .006, PIN[1] - .008], [PIN[0] + .006, y + .006, PIN[1] + .020]);
      for (const s of [-1, 1]) { const y = [s * .0092, s * .021].sort((a, b) => a - b); g.box([PLATE_X + .016, y[0], .612], [PLATE_X + .026, y[1], BOLT_Z + .013]); } g.box([PLATE_X + .009, -.021, .605], [PLATE_X + .026, .021, .626]);
    });
    const lug = about(90, BOLT_Z), nut = PLATE_X + .0263;
    p.move('bolt', () => { if (!far) { g.mat(DARK); g.at(lug, () => stem(g, .349, .060, F)); } });
    p.move('nut', () => { g.mat(DARK); g.at(lug, () => far ? g.box([nut, -.017, -.006], [nut + .045, .017, .006]) : ringNut(g, nut, F)); });
}
