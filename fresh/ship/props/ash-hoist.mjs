// Steam ash hoist, Railton, Campbell and Crawford: The Shipbuilder 1911, Fig. 48, sections and
// front with every part named. Four of them, "for use when the vessel is in port"; at sea the
// ejectors throw the ash out, so here it stands still, its bag on the plates.
//
// The large upright "pipe" of the owner's note 116 is its steam cylinder. It really ends over the
// floor: its foot is a closed cover, and the bulkhead carries it on two feet. The piston is pushed
// down, its rod draws the travelling block away from the fixed one, and the rope between their
// sheaves takes the bag up five times as far on either side.
//
// Sizes: off the figure, from the one the room leaves it: 3.25 m under the air box. Origin on the
// plates at the wall seats, x out of the wall. `deep`: how far the wall lies behind the origin.
//
// Owner's note 115: the chest stood .145 from the cylinder where the figure has .22, so both red
// wheels stood in its flange, one of them in the bracket of the lever too. Measured again off
// Fig. 48: chest .22 out, valves .127 to either side, wheels small and under the lever. The valves
// stand .16 out here, so that there is room for a hand round each wheel (inferred).
import {place} from '../core.mjs';
import {RIM} from '../rooms/machinery-joints.mjs';
import {PI, TAU, aim, bar, studs, valve} from '../rooms/machinery-kit.mjs';

const X = .17, SHEAVE = .095, LOW = 1.62, HIGH = 2.86, AWAY = .435, CHEST = [.390, 1.165], VALVE = .160, MOUTH = .230, BAG = AWAY + SHEAVE;
const nut = (g, at, dir, r = .011) => g.at(aim(at, dir), () => g.turn([[r, 0], [r, r], [0, r * 1.05]], 6));
// A sheave on a pin along x.
const sheave = (g, x, y, z) => g.at(aim([x, y, z], [1, 0, 0]), () => g.turn([[0, -.007], [.022, -.007], [.022, -.005], [SHEAVE - .012, -.005], [SHEAVE, -.008], [SHEAVE + .003, -.006], [SHEAVE - .005, 0], [SHEAVE + .003, .006], [SHEAVE, .008], [SHEAVE - .012, .005], [.022, .005], [.022, .007], [0, .007]], 26));
const falls = n => Array.from({length: n}, (_, i) => X + (i - (n - 1) / 2) * .022);
const stop = s => g => {
  // Steam in to the right, exhaust out to the left. The bar is 2 mm more than the pipe that comes to it: with twelve sides its flats must still cover the inner edge of the flange, which is lit black in a slit.
  const [cx, cz] = CHEST; g.mat('machBed'); bar(g, [cx, s * .062, cz], [cx, s * (MOUTH - .003), cz], s < 0 ? .030 : .026, 12); valve(g, [cx, s * VALVE, cz], [0, 1, 0], .021, {stem: 3.5, least: .044}); g.mat('machBed');
  g.at(aim([cx, s * (MOUTH - .003), cz], [0, -s, 0]), () => { const R = RIM(s < 0 ? .028 : .024) + .0015; g.turn([[.022, 0], [R, 0], [R, .018], [R - .002, .020], [.022, .020]], 18); }); // the valve's own flange, over the near half of the joint that the pipe brings: that half got no light at its inner edge
};

// The column that the bag, its sling and hooks take on their way up to the side pulley, and the wheels
// with the middle of each: what tests/fresh-ash-gear.test.js keeps free.
export const COLUMN = {x: X, y: BAG, r: .190, top: HIGH - SHEAVE - .05};
export const WHEELS = [[CHEST[0], VALVE, CHEST[1] + .021 * 5.5, .044], [CHEST[0], -VALVE, CHEST[1] + .021 * 5.5, .044], [X, -.200, .345 + .013 * 7, .044]].map(([x, y, z, R]) => ({at: [x, y, z], R: R + .009}));
export const LEVER = {at: [CHEST[0], .055, 1.387], swing: 10}; // degrees up and down, enough for a slide of 40 mm

// One entry to each part. The test draws them one by one; TOUCH names those that are joined.
export const PARTS = {
  // Closed cover below, belt at half height, gland above. One casting to the eye. With its two feet, the lowest wide as the cover.
  cylinder(g) {
    g.mat('machBed'); g.at(place(X, 0, 0), () => {
      g.turn([[0, .195], [.050, .200], [.075, .226], [.142, .230], [.145, .233], [.145, .262], [.143, .264], [.145, .266], [.145, .300], [.142, .303], [.106, .310], [.100, .330], [.100, .610], [.108, .616], [.108, .672], [.100, .678], [.100, 1.270], [.106, 1.288], [.132, 1.292], [.135, 1.295], [.135, 1.336], [.132, 1.340], [.050, 1.343], [.046, 1.348], [.046, 1.384], [.062, 1.388], [.062, 1.408], [.018, 1.414]], 28);
      studs(g, .125, 10, .010, .013, .303); studs(g, .118, 10, .010, .013, 1.340, .3, .3 + TAU); g.at(place(0, 0, .230, 0, {tilt: PI}), () => studs(g, .125, 10, .010, .012)); for (const y of [-.052, .052]) nut(g, [0, y, 1.408], [0, 0, 1], .008);
    });
    for (const [a, b, w] of FEET) g.box([.010, -w + .03, a], [X - .06, w - .03, b], {bevel: .008});
  },
  // On seats that stand out to the bunker plate.
  seats(g, p) { const D = p.with.deep; for (const [a, b, w] of FEET) { g.mat('machBed'); g.box([0, -w - .03, a - .02], [.016, w + .03, b + .02], {bevel: .004}); for (const s of [-1, 1]) for (const z of [a + .012, b - .012]) nut(g, [.016, s * (w + .008), z], [1, 0, 0]); g.mat('machPlate'); g.box([-D, -w - .03, a - .02], [0, -w - .02, b + .02], {}); g.box([-D, w + .02, a - .02], [0, w + .03, b + .02], {}); g.box([-.010, -w - .03, a - .02], [0, w + .03, b + .02], {}); } },
  // Slide-valve chest, and the cock and open pipe that drain it.
  chest(g) {
    const [cx] = CHEST; g.mat('machBed'); g.box([X + .08, -.050, 1.075], [cx - .044, .050, 1.240], {bevel: .006}); g.box([cx - .048, -.066, 1.060], [cx + .040, .066, 1.250], {bevel: .006}); g.box([cx + .040, -.058, 1.068], [cx + .052, .058, 1.242], {bevel: .003}); for (const y of [-.046, .046]) for (const z of [1.082, 1.155, 1.228]) nut(g, [cx + .052, y, z], [1, 0, 0], .007);
    g.mat('store/brass-polished'); g.at(place(cx, 0, 1.012), () => g.turn([[0, -.004], [.012, 0], [.015, .014], [.010, .030], [.010, .050]], 10)); bar(g, [cx, 0, 1.028], [cx, .040, 1.028], .005, 6); bar(g, [cx, .040, 1.028], [cx, .045, .972], .006, 6); g.mat('machCopper'); g.tube([[cx, 0, 1.014], [cx, 0, .930], [cx - .010, 0, .880]], .007, 7);
  },
  steam: stop(1), exhaust: stop(-1),
  // Spindle of the slide valve and the bracket on which the lever turns.
  spindle(g) { const [cx] = CHEST, py = LEVER.at[1]; g.mat('store/steel-turned'); bar(g, [cx, 0, 1.250], [cx, 0, 1.385], .009, 8); for (const x of [-.014, .014]) g.box([cx + x - .003, -.010, 1.340], [cx + x + .003, .010, 1.402], {bevel: .002}); g.mat('machBed'); g.at(place(cx, 0, 1.250), () => g.turn([[.022, 0], [.022, .018], [.012, .022]], 12)); for (const x of [-.014, .014]) g.box([cx + x - .004, py - .010, 1.248], [cx + x + .004, py + .010, 1.402], {bevel: .002}); g.mat('store/steel-turned'); for (const y of [0, py]) for (const s of [-1, 1]) nut(g, [cx + s * .018, y, 1.387], [s, 0, 0], .009); },
  lever(g, p, tilt = 0) { const [cx, py, pz] = LEVER.at; g.at(aim([cx, py, pz], [1, 0, 0]), () => g.at(place(0, 0, 0, tilt), () => g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [0, 0, 0], flip: false}, () => {
    const y = v => v - py; g.mat('store/steel-turned'); g.box([-.009, y(-.270), -.013], [.009, y(.160), .013], {bevel: .003}); g.mat('store/steel-worn'); bar(g, [0, y(.155), 0], [0, y(.285), 0], .014, 10); bar(g, [0, y(-.265), 0], [0, y(-.390), 0], .013, 10);
  }))); },
  // At the foot: the stop valve of the drain with its pipe through the plates, and the valve that lets air in.
  drain(g) { g.mat('machBed'); bar(g, [X, -.09, .345], [X, -.190, .345], .014, 9); valve(g, [X, -.200, .345], [0, 1, 0], .013, {stem: 5, least: .044}); g.mat('machCopper'); g.tube([[X, -.224, .345], [X, -.243, .342], [X, -.250, .325], [X, -.250, .10], [X, -.250, -.05]], .010, 8); g.mat('machPlate'); g.at(place(X, -.250, 0), () => g.turn([[.032, 0], [.032, .010], [.012, .014]], 12)); },
  breather(g) { g.mat('machBed'); g.tube([[X, .09, .345], [X, .165, .345], [X, .190, .335], [X, .195, .310], [X, .195, .285]], .020, 10); g.at(place(X, .195, .195), () => g.turn([[0, 0], [.022, 0], [.024, .030], [.034, .034], [.034, .080], [.027, .090], [0, .092]], 14)); nut(g, [X, .229, .250], [0, 1, 0], .016); },
  // Piston rod to the travelling block, which runs on two guides.
  block(g) { g.mat('store/steel-turned'); bar(g, [X, 0, 1.40], [X, 0, 1.485], .014, 10); g.mat('machBed'); g.at(place(X, 0, 1.470), () => g.turn([[.016, 0], [.026, 0], [.026, .022], [.040, .034]], 14)); g.box([X - .073, -.028, 1.500], [X + .073, .028, 1.516], {bevel: .004}); for (const s of [-1, 1]) g.box([X + s * .068 - .006, -.030, 1.505], [X + s * .068 + .006, .030, 1.742], {bevel: .003}); g.box([X - .130, -.022, 1.735], [X + .130, .022, 1.750], {bevel: .003}); for (const s of [-1, 1]) g.at(place(X + s * .110, 0, 1.720), () => g.turn([[.013, 0], [.021, 0], [.021, .045], [.013, .045]], 12)); g.mat('store/steel-turned'); bar(g, [X - .086, 0, LOW], [X + .086, 0, LOW], .013, 10); for (const x of falls(5)) sheave(g, x, 0, LOW); },
  guides(g) { g.mat('store/steel-turned'); for (const s of [-1, 1]) { const x = X + s * .110; bar(g, [x, 0, 1.330], [x, 0, 2.665], .012, 10); for (const [z, d] of [[2.656, 1], [2.616, -1]]) nut(g, [x, 0, z], [0, 0, d], .018); } },
  // The fixed block in its casing on the wall, and the bar that holds the heads of the guides.
  casing(g, p) {
    const D = p.with.deep; g.mat('machBed'); g.box([.010, -.024, 2.622], [X + .136, .024, 2.652], {bevel: .004}); g.box([0, -.115, 2.570], [.014, .115, 3.030], {bevel: .004}); for (const s of [-1, 1]) for (const z of [2.595, 2.80, 3.005]) nut(g, [.014, s * .095, z], [1, 0, 0]);
    g.box([.010, -.112, 3.006], [X + .096, .112, 3.020], {bevel: .004}); g.box([X + .082, -.112, 2.690], [X + .096, .112, 3.008], {bevel: .004}); g.box([.075, -.030, 2.780], [.089, .030, 3.008], {bevel: .003}); g.box([.010, -.024, 2.840], [.080, .024, 2.880], {bevel: .004});
    g.mat('store/steel-turned'); bar(g, [.070, 0, HIGH], [X + .125, 0, HIGH], .014, 10); for (const x of falls(6)) sheave(g, x, 0, HIGH); g.mat('store/brass-polished'); g.at(aim([X + .096, 0, HIGH], [1, 0, 0]), () => g.turn([[.026, 0], [.026, .020], [.018, .030], [0, .031]], 14));
    g.mat('machPlate'); for (const y of [-.10, .10]) g.box([-D, y - .005, 2.60], [0, y + .005, 3.00], {step: .5}); g.box([-.008, -.11, 2.60], [0, .11, 3.00], {}); g.mat('store/steel-turned'); bar(g, [0, 0, 3.165], [.055, 0, 3.170], .007, 6);
  },
  // The pulley at the side, over which the rope goes down to the bag.
  pulley(g, p) { const D = p.with.deep; g.mat('machPlate'); g.box([0, AWAY - .055, HIGH - .10], [.014, AWAY + .055, HIGH + .10], {bevel: .004}); for (const s of [-1, 1]) for (const e of [-1, 1]) nut(g, [.014, AWAY + s * .036, HIGH + e * .078], [1, 0, 0]); g.box([-D, AWAY - .05, HIGH - .09], [0, AWAY - .04, HIGH + .09], {}); g.box([-D, AWAY + .04, HIGH - .09], [0, AWAY + .05, HIGH + .09], {}); g.box([.010, AWAY - .020, HIGH - .022], [X - .020, AWAY + .020, HIGH + .022], {bevel: .004}); g.box([.012, AWAY - .006, HIGH - .09], [.090, AWAY + .006, HIGH - .02], {}); g.mat('store/steel-turned'); bar(g, [X - .025, AWAY, HIGH], [X + .024, AWAY, HIGH], .013, 10); sheave(g, X, AWAY, HIGH); nut(g, [X + .010, AWAY, HIGH], [1, 0, 0], .020); },
  // Rope: five parts up and five down between the blocks, out to the side, down to the bag. Its spare end hangs coiled over the casing.
  rope(g) {
    g.mat('store/wire-rope'); const ups = falls(5), tops = falls(6); ups.forEach((x, i) => { bar(g, [x, -SHEAVE, LOW], [tops[i], -SHEAVE, HIGH], .0042, 5, {step: .6}); bar(g, [x, SHEAVE, LOW], [tops[i + 1], SHEAVE, HIGH], .0042, 5, {step: .6}); });
    const r = SHEAVE + .001; g.tube([[tops[0], -.03, HIGH + r * .95], [tops[0], 0, HIGH + r], [X, AWAY, HIGH + r], ...[30, 60, 90].map(a => [X, AWAY + r * Math.sin(a / 180 * PI), HIGH + r * Math.cos(a / 180 * PI)]), [X, BAG, 1.9], [X, BAG, .915]], .0042, 6);
    for (const [x, d] of [[.022, 0], [.031, .004], [.040, -.003]]) g.tube(Array.from({length: 19}, (_, i) => { const t = i / 18 * TAU; return [x, (.066 + d) * Math.sin(t), 3.103 + (.066 + d) * Math.cos(t)]; }), .0042, 5);
  },
  // Rubber buffer, ring, sling with two hooks, and the bag, black from its work.
  bag(g) {
    g.mat('store/rubber-black'); g.at(place(X, BAG, .885), () => g.turn([[0, 0], [.064, 0], [.074, .006], [.074, .024], [.064, .030], [0, .030]], 20));
    g.mat('store/steel-worn'); g.tube(Array.from({length: 13}, (_, i) => { const t = i / 12 * TAU; return [X, BAG + .024 * Math.sin(t), .856 + .024 * Math.cos(t)]; }), .007, 6);
    for (const s of [-1, 1]) { bar(g, [X, BAG + s * .010, .836], [X, BAG + s * .158, .540], .010, 8); g.tube([[X, BAG + s * .158, .546], [X, BAG + s * .176, .520], [X, BAG + s * .172, .494], [X, BAG + s * .155, .492], [X, BAG + s * .150, .508]], .008, 6); } bar(g, [X, BAG - .150, .550], [X, BAG + .150, .550], .008, 7);
    g.mat('store/iron-sooted'); g.at(place(X, BAG, 0), () => { g.turn([[0, .004], [.130, .004], [.160, .020], [.170, .050], [.170, .455], [.176, .460], [.176, .480], [.164, .480], [.163, .060], [0, .050]], 26); }); for (const s of [-1, 1]) g.tube([[X, BAG + s * .172, .440], [X, BAG + s * .182, .470], [X, BAG + s * .180, .505], [X, BAG + s * .166, .505], [X, BAG + s * .164, .470]], .007, 6);
    g.mat('machAsh'); g.at(place(X, BAG, 0), () => g.turn([[.163, .150], [.110, .185], [.050, .215], [0, .222]], 16));
  },
};
const FEET = [[.335, .455, .120], [1.120, 1.245, .105]];
export const TOUCH = [['cylinder', 'seats'], ['cylinder', 'chest'], ['cylinder', 'drain'], ['cylinder', 'breather'], ['cylinder', 'guides'], ['chest', 'steam'], ['chest', 'exhaust'], ['chest', 'spindle'], ['spindle', 'lever'], ['block', 'guides'], ['block', 'rope'], ['guides', 'casing'], ['casing', 'rope'], ['pulley', 'rope']];

export default {
  name: 'ash-hoist', label: 'Steam ash hoist',
  evidence: 'The Shipbuilder 1911, Fig. 48: section, front and plan; "four of Railton, Campbell and Crawford’s steam ash hoists, for use when the vessel is in port"', status: 'maker',
  note: 'Scale inferred from the height left under the air box. Bolts, the bracket of the side pulley and 3 cm more to each stop valve inferred', mount: 'floor', budget: 20000 /* eleven sheaves; four in the ship */, look: [0, 0, 1.3], photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0240_fig_48.jpg', note: 'Fig. 48', light: 'day'}], wear: 3, material: 'machBed', as: ['machinery/ash-hoist'],
  options: {deep: .125}, // the uprights of the bunker reach .100 out: the bag goes up before them, not in one
  joints: {steam: [CHEST[0], MOUTH, CHEST[1]], exhaust: [CHEST[0], -MOUTH, CHEST[1]], drain: [X, -.250, 0]},
  draw(g, p) { g.step = .4; for (const part of Object.values(PARTS)) part(g, p); },
};
