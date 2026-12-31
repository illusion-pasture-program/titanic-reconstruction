// See's ash ejector: the hopper on the stokehold floor into which the ash was shovelled, with the
// jet of water under it that threw the ash up a pipe and over the side.
//
// Horace See's own drawing (US patent 674,021 of 1901, Figs. 1 to 4): hopper, elbow and lid are iron
// castings. The lid is one piece, with a raised edge, ribs across it and two heavy arms that turn on
// a bolt at the back; a ring of rubber in a groove of its under side, and three bolts that swing up from
// the hopper into forks of the lid, each with a nut that has handles. So it was shut tight when
// the water was on. Zimmer (1916, p. 262) shows the same with a grid in the mouth, a gauge and an air tap.
// Plate VI of The Shipbuilder gives the plan of those of room 2: hopper .56 across, hinge to the back.
//
// Before 26 December the lid was a cut of bunker plate, two sheets with a riveted strip and no edge
// (owner's note 118).
//
// Frame: origin on the plates under the middle of the hopper, x to the man who stands before it, y
// outboard, z up. `hand` -1 mirrors it. `lean`: how far the discharge pipe goes out for a metre up.
// `jut`: how far the hopper stands before the plane of its pipes (room 4). Inferred: sizes other than
// the breadth, the foot, the place of the valve and of the gauge.
import {place} from '../core.mjs';
import {FOOT, INLET, PIPE} from '../rooms/machinery-ash.mjs';
import {RIM} from '../rooms/machinery-joints.mjs';
import {TAU, aim, bar, drum, valve} from '../rooms/machinery-kit.mjs';

export const RIM_Z = .82, HINGE = [-.285, .85], OPEN = 97; // degrees the lid is thrown back: it rests on a heel between its lugs
const A = .275, B = .245, JOINT = .47, W = .055;           // half breadths of the rim along y and x; height of the first joint of the pipe; radius of the water pipe
export const GAUGE = [.026, -.375, .90], STOP = {y: -.46, stem: 5.5, least: .09};
const nut = (g, at, dir, r) => g.at(aim(at, dir), () => g.turn([[r, 0], [r, r], [0, r * 1.05]], 6));
// Rings of an oval: [half along y, half along x, z] each, upward on the outside.
// The figure of the stuff lies flat on what is level, and is wound round what stands.
const oval = (g, rows, n = 36) => { let s = 0; const flat = rows.every(([a, , z], i) => !i || Math.abs(z - rows[i - 1][2]) <= Math.abs(a - rows[i - 1][0]) + .03), R = Math.max(...rows.map(r => (r[0] + r[1]) / 2)), run = rows.map((r, i) => s += i ? Math.hypot(r[0] - rows[i - 1][0], r[2] - rows[i - 1][2]) : 0), P = rows.map(([a, b, z]) => Array.from({length: n}, (_, i) => { const t = i / n * TAU; return [b * Math.cos(t), a * Math.sin(t), z]; })); g.loft(P, {closeU: true, creaseRow: rows.map((_, i) => i).slice(1, -1), uv: flat ? (i, j) => [P[i][j % n][0], P[i][j % n][1]] : (i, j) => [run[i], j / n * TAU * R]}); };
const lineOf = p => { const {lean, jut} = p.with, k = Math.hypot(1, lean); return {D: [0, lean / k, 1 / k], at: z => [-jut, FOOT.u + lean * (z - FOOT.z), z], k}; };
// Where the pipes of the room are bolted to it.
export const jointsOf = ({lean, jut, hand}) => { const [x, y, z] = lineOf({with: {lean, jut}}).at(JOINT); return {in: [-jut, hand * INLET.flange, INLET.z], out: [x, hand * y, z]}; };
// The bolts of the lid: at the front and to both sides of it.
const BOLTS = [-62, 0, 62].map(d => d / 180 * Math.PI);
const about = (deg, draw) => (g, p) => { const t = deg(p) / 180 * Math.PI, c = Math.cos(t), s = Math.sin(t); g.at({X: [c, 0, s], Y: [0, 1, 0], Z: [-s, 0, c], o: [HINGE[0], 0, HINGE[1]], flip: false}, () => g.at(place(-HINGE[0], 0, -HINGE[1]), () => draw(g, p))); };

// One entry to a part that a fitter would hold in his hand. tests/fresh-ash-gear.test.js draws each by
// itself and holds it against the others; TOUCH names those that are bolted or cast together.
export const PARTS = {
  hopper(g) {
    g.mat('machBed'); oval(g, [[.100, .100, .49], [.110, .108, .55], [.170, .152, .64], [.222, .195, .74], [.243, .213, .785], [A, B, .789], [A, B, RIM_Z], [.243, .213, RIM_Z], [.238, .208, .802], [.226, .196, .798]]);
    g.mat('store/iron-sooted'); oval(g, [[.226, .196, .798], [.205, .178, .73], [.155, .137, .64], [.096, .094, .55], [.086, .086, .49]]); g.mat('store/soot'); oval(g, [[.087, .087, .494], [0, 0, .492]]);
    g.mat('machBed'); for (const s of [-1, 1]) for (const k of [-1, 1]) { const y = s * .10 + k * .024; g.box([-.303, y - .006, .790], [-.262, y + .006, .868], {bevel: .003}); g.box([-.262, y - .006, .790], [-B + .010, y + .006, .816], {bevel: .002}); }
    for (const s of [-1, 1]) g.box([-.303, s * .10 - .018, .792], [-.275, s * .10 + .018, .812], {}); // the stop for the heel
    g.mat('store/steel-turned'); bar(g, [HINGE[0], -.150, HINGE[1]], [HINGE[0], .150, HINGE[1]], .0105, 10); for (const s of [-1, 1]) nut(g, [HINGE[0], s * .134, HINGE[1]], [0, s, 0], .018);
    // Ears in which the swinging bolts hang.
    g.mat('machBed'); for (const t of BOLTS) g.at(place((B - .002) * Math.cos(t), (A - .002) * Math.sin(t), .803, Math.atan2(Math.sin(t) / A, Math.cos(t) / B)), () => { for (const s of [-1, 1]) g.box([-.004, s * .017 - .005, -.013], [.034, s * .017 + .005, .013], {bevel: .002}); });
  },
  grid(g) {
    // Bars that hold back what would choke the pipe.
    g.mat('store/steel-worn'); for (let i = -3; i <= 3; i++) { const y = i * .058, x = .203 * Math.sqrt(1 - (y / .235) ** 2); bar(g, [-x, y, .800], [x, y, .800], .0085, 6); } for (const x of [-.085, .085]) bar(g, [x, -.21, .786], [x, .21, .786], .0075, 6);
  },
  lid: about(p => p.with.lid, g => {
    // One casting: a flat plate with its edge raised to twice its depth, a cross of ribs, and the arms.
    g.mat('store/iron-cast~3'); const e = .010; oval(g, [[A - .035, B - .035, .8245], [A + e - .004, B + e - .004, .8245], [A + e, B + e, .828], [A + e, B + e, .859], [A + e - .004, B + e - .004, .863], [A - .008, B - .008, .863], [A - .014, B - .014, .840], [0, 0, .841]]);
    oval(g, [[0, 0, .8275], [A - .075, B - .075, .8275], [A - .068, B - .068, .8245], [A - .052, B - .052, .8245]]); // the raised boss of its under side, and the lip of the groove
    g.box([-.226, -.008, .836], [.226, .008, .857], {bevel: .003}); g.box([-.008, -.255, .836], [.008, .255, .857], {bevel: .003});
    for (const s of [-1, 1]) { g.box([HINGE[0] + .012, s * .10 - .013, .8435], [-.040, s * .10 + .013, .866], {bevel: .005}); g.at(aim([HINGE[0], s * .10 - .0155, HINGE[1]], [0, 1, 0]), () => g.turn([[.0108, 0], [.022, 0], [.022, .031], [.0108, .031]], 14)); g.box([HINGE[0] - .034, s * .10 - .012, HINGE[1] - .009], [HINGE[0] - .014, s * .10 + .012, HINGE[1] + .009], {bevel: .002}); }
    // Forks that take the three bolts.
    for (const t of BOLTS) g.at(place((B + e - .003) * Math.cos(t), (A + e - .003) * Math.sin(t), .844, Math.atan2(Math.sin(t) / A, Math.cos(t) / B)), () => { for (const s of [-1, 1]) g.box([0, s * .0195 - .0075, -.016], [.036, s * .0195 + .0075, .017], {bevel: .003}); });
    // The ring of rubber in its groove.
    g.mat('store/rubber-black'); oval(g, [[A - .052, B - .052, .826], [A - .050, B - .050, .8215], [A - .037, B - .037, .8215], [A - .035, B - .035, .826]]);
    // A bow of round iron to lift it by, wide enough to stand clear of the front bolt.
    g.mat('store/steel-worn'); g.tube([[.228, -.088, .850], [.262, -.088, .872], [.318, -.088, .874], [.335, -.070, .874], [.335, .070, .874], [.318, .088, .874], [.262, .088, .872], [.228, .088, .850]], .0095, 9, {caps: true}); g.mat('store/iron-cast~3'); for (const s of [-1, 1]) g.box([.205, s * .088 - .015, .838], [.246, s * .088 + .015, .864], {bevel: .004});
  }),
  bolts(g, p) {
    for (const t of BOLTS) g.at(place((B + .020) * Math.cos(t), (A + .020) * Math.sin(t), .803, Math.atan2(Math.sin(t) / A, Math.cos(t) / B)), () => {
      g.mat('store/steel-turned'); bar(g, [0, -.026, 0], [0, .026, 0], .006, 8); g.at(p.with.lid > 1 ? place(0, 0, 0) : place(0, 0, 0, 0, {tilt: Math.PI}), () => {
        // Hanging while the lid is open; swung up into the fork when it is shut.
        g.at(aim([0, -.009, 0], [0, 1, 0]), () => g.turn([[.0062, 0], [.0115, 0], [.0115, .018], [.0062, .018]], 10)); bar(g, [0, 0, -.009], [0, 0, -.128], .0072, 8);
        const z = p.with.lid > 1 ? -.098 : -.074; g.mat('store/iron-cast~3'); g.at(place(0, 0, z), () => g.turn([[.0072, -.012], [.017, -.012], [.017, .010], [.0072, .010]], 12)); for (const s of [-1, 1]) g.tube([[0, s * .013, z], [0, s * .034, z - .005], [0, s * .050, z - .012]], .0065, 7, {caps: true});
      });
    });
  },
  elbow(g, p) {
    const {jut} = p.with, L = lineOf(p), end = L.at(.33), far = (JOINT - FOOT.z) * L.k, c = [0, 0, .31], P = [[0, 0, .50], [0, 0, .46], ...Array.from({length: 9}, (_, i) => { const t = i / 8; return [0, 1, 2].map(k => (1 - t) ** 2 * [0, 0, .42][k] + 2 * t * (1 - t) * c[k] + t * t * end[k]); })];
    g.mat('machBed'); g.tube(P, .100, 20); drum0(g, [0, 0, .488], [0, 0, 1], .128, .020);
    g.at(aim(L.at(FOOT.z), L.D), () => g.turn([[0, -.082], [.076, -.082], [.082, -.074], [.082, .010], [.112, .080], [.112, far - .055], [.107, far - .025], [.107, far]], 24));
    // Its foot: two cheeks on a plate, bolted to the floor.
    const m = jut ? -.030 : 0, w = jut ? .052 : .070; for (const s of [-1, 1]) g.box([m + s * w - .008, -.035, .016], [m + s * w + .008, .115, .300], {bevel: .003}); g.box([m - w - .048 + (jut ? .035 : 0), -.075, 0], [m + w + .048, .155, .018], {bevel: .004}); for (const s of jut ? [1] : [-1, 1]) for (const y of [-.050, .130]) nut(g, [m + s * (w + .027), y, .018], [0, 0, 1], .013);
  },
  water(g, p) {
    // The feed of the jet goes under the hopper into the foot of the pipe: the nozzle lies in its line.
    const x = -p.with.jut, z = FOOT.z; g.mat('machBed'); g.at(aim([x, STOP.y + W * 1.9 - .001, z], [0, 1, 0]), () => g.turn([[W * .98, 0], [RIM(W), 0], [RIM(W), .020], [W + .006, .022], [W + .004, .034], [W + .004, FOOT.u - STOP.y - W * 1.9 - .02]], 18));
  },
  stop(g, p) { valve(g, [-p.with.jut, STOP.y, FOOT.z], [0, 1, 0], W, {stem: STOP.stem, least: STOP.least}); },
  tap(g) {
    // Lets air into the pipe when the water is shut off, so that no sea water is drawn back.
    g.mat('store/brass-satin'); bar(g, [.080, 0, .440], [.128, 0, .440], .0085, 8); drum0(g, [.128, 0, .440], [1, 0, 0], .015, .024); bar(g, [.140, 0, .440], [.140, 0, .470], .006, 7); bar(g, [.140, -.026, .470], [.140, .026, .470], .005, 7); bar(g, [.140, 0, .426], [.140, 0, .410], .006, 7);
  },
  bracket(g, p) {
    // A flat iron from the rim that carries the gauge, and the pipe of the gauge from the feed.
    const [x, y, z] = GAUGE, w = W * .9; g.mat('machBed'); g.box([-.006, y - .030, .792], [x - .008, -A + .012, .804], {bevel: .002}); g.box([x - .008, y - .032, .792], [x, y + .032, z + .020], {bevel: .002}); g.mat('machCopper'); g.tube([[x + .010, y, z - .050], [x + .012, y + .010, .800], [x + .012, y + .072, .740], [.000, y + .082, .640], [-p.with.jut, y + .085, .420], [-p.with.jut, y + .085, FOOT.z + w]], .0065, 7);
  },
};
function drum0(g, o, dir, r, t) { g.at(aim(o, dir), () => drum(g, r, -t / 2, t / 2, 20, {edge: .002})); }
export const TOUCH = [['hopper', 'grid'], ['hopper', 'bolts'], ['hopper', 'elbow'], ['hopper', 'bracket'], ['elbow', 'water'], ['elbow', 'tap'], ['water', 'stop'], ['water', 'bracket']];

export default {
  name: 'ash-ejector', label: 'See’s ash ejector',
  evidence: 'H. See, US patent 674,021 of 1901, Figs. 1 to 4; The Shipbuilder 1911, Plate VI for breadth, hinge and valves, Fig. 44 and p. 238; Zimmer, The Mechanical Handling and Storing of Material, 1916, p. 262', status: 'maker',
  note: 'Sizes scaled from the plan; height, foot, places of valve, gauge and tap inferred. That the lids are open is inferred', mount: 'floor', budget: 22000 /* ten in the ship */, look: [0, 0, .7], photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0236_fig_44.jpg', note: 'Fig. 44', light: 'day'}], wear: 3, material: 'machBed', as: ['machinery/ejector'],
  options: {lean: .36, jut: 0, hand: 1, lid: OPEN},
  joints: jointsOf({lean: .36, jut: 0, hand: 1}),
  draw(g, p) {
    const h = p.with.hand; g.step = .4; g.at({X: [1, 0, 0], Y: [0, h, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: h < 0}, () => { for (const part of Object.values(PARTS)) part(g, p); });
  },
};
void PIPE;
