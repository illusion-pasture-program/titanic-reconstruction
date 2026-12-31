// Steam cargo winch: three, at hatches 1 and 2 (The Shipbuilder 1911, p0314: "hatches 1 and 2 ... three steam winches").
//
// Axes: x from the cylinders to the main shaft, y to the right of who faces the main
// shaft, z up. Two cylinders drive a cranked shaft; its pinion drives the large wheel on
// the main shaft, under a sheet guard; that shaft carries the two large whipping drums,
// the crankshaft two small ones for light and quick hoisting.
//
// Rau's picture of Olympic's fore deck, read at full size (fresh/out/winches/fitrau3.py):
// - main shaft low, .71 over the deck, in THREE bearings: one at each side, one close beside the
//   large wheel; splayed standards with an arched hole, on a bed hardly .1 high;
// - crankshaft .58 behind it, in two bearings, all of it .12 toward -y: drums, bearings and
//   wheel lie even about that line;
// - two broad rims, smooth and pale: the fly wheel, and beside it, not in its plane, the
//   guard of the large wheel, which ends behind the top in a lug; webs black, with oval holes;
// - all four drums rubbed bright, their hollow ends black; manila on the outer one.
// Hidden there and inferred: cylinders (a common pair of 7 by 12 inches), valve gear, pipes, counts
// of teeth, brake. The cranks stand outside the two bearings of their shaft, for between them the
// wheels leave no room.
import {sub} from '../core.mjs';
import {works} from '../works.mjs';
import {FORM, PAINT, STEEL, BRIGHT, OIL, IRON, BRASS, WORN, SPEED, TAU, onto, rod, ring, hex, slab, arc, range, drum, farDrum} from './_winch.mjs';

const RAD = Math.PI / 180, Z = .71, MAIN = 1.10, CR = .52, THROW = .1525, LONG = .75, ECC = .03, VALVE = .85;
const YC = -.12, YW = .036, BED = .10, SIDE = .635, ENDS = [-1.20, 1.56]; // middle of the crankshaft, middle of the teeth, height of the bed, its long sides and its ends
const TEETH = [20, 70], MODULE = .58 / 45;
export const DRUM = {at: .885, long: .437, inner: .33, outer: .33, waist: .22, hub: .085, hubTo: .42, worn: 'all'}, SMALL = {at: .515, long: .34, inner: .25, outer: .235, waist: .155, hub: .065, hubTo: .24, worn: 'all'};
export const AXIS = [MAIN, Z];
// The bed on its deck, for the seatings and the platform of winches.mjs.
export const FOOT = {ends: ENDS, side: [SIDE - .075, SIDE + .075]};
const CYL = {bore: .089, out: .132, x: [-1.04, -.52]}, FLY = {r: .485, y: [-.280, -.060]}, GUARD = {r: .482, y: [-.049, .121], from: -40, to: 125};
// Bearings: middle, half breadth, half length of the cap, half of the foot before and behind, half breadth of the arched hole.
const STANDS = [
  {x: MAIN, y: SIDE + .015, t: .042, cap: .125, fore: .42, aft: .42, hole: .095}, {x: MAIN, y: -SIDE - .015, t: .042, cap: .125, fore: .42, aft: .42, hole: .095},
  {x: MAIN, y: -.097, t: .036, cap: .084, fore: .36, aft: .30, mid: true}, // slender behind: the fly wheel passes there
  {x: CR, y: YC + .265, t: .036, cap: .110, fore: .32, aft: .32, hole: .07}, {x: CR, y: YC - .265, t: .036, cap: .110, fore: .32, aft: .32, hole: .07},
];
const PIPES = -1.60; // where steam and exhaust come up: at -1.42 a beam of B lies under those of hatch 2 (105F at x 224.18)
const TIES = [-1.14, -.90, -.66, -.02, .25, .79, 1.42], PEDAL = {y: -.21, at: [1.16, .19]};
// The two engines: middle, where the eccentric runs, angle of the crank at rest; the cranks stand at right angles.
const ENGINES = [{n: 'a', y: YC - .385, v: YC - .480, at: 135}, {n: 'b', y: YC + .385, v: YC + .480, at: 45}].map(e => {
  const c = Math.cos(e.at * RAD), s = Math.sin(e.at * RAD), pin = [CR + THROW * c, e.y, Z + THROW * s], head = [pin[0] - Math.sqrt(LONG ** 2 - (THROW * s) ** 2), e.y, Z];
  const t = (e.at + 120) * RAD, ecc = [CR + ECC * Math.cos(t), e.v, Z + ECC * Math.sin(t)], stem = [ecc[0] - Math.sqrt(VALVE ** 2 - (ECC * Math.sin(t)) ** 2), e.v, Z];
  return {...e, pin, head, ecc, stem};
});

const drive = (() => {
  const Y = [0, 1, 0], X = [1, 0, 0], parts = {crank: {turn: Y, at: [CR, YW, Z]}, main: {turn: Y, at: [MAIN, YW, Z]}, load: {slide: [0, 0, 1], hidden: true}, throttle: {turn: [0, 0, 1], at: [-1.24, .19, Z + .31]}, pedal: {turn: Y, at: [PEDAL.at[0], PEDAL.y, PEDAL.at[1]]}}, links = [
    {name: 'spur', gear: ['crank', 'main'], teeth: TEETH, module: MODULE, width: .10},
    {name: 'haul', rope: ['main', 'load'], radius: DRUM.waist, winds: 1},
  ], touch = [['crank', 'frame', 'bearings'], ['main', 'frame', 'bearings'], ['throttle', 'frame', 'spindle of the valve'], ['pedal', 'frame', 'pin, and the strut to the brake band']];
  for (const e of ENGINES) {
    const {n} = e; parts['head-' + n] = {slide: X}; parts['valve-' + n] = {slide: X};
    parts['rod-' + n] = {rod: [['crank', e.pin], ['head-' + n, e.head]]}; parts['ecc-' + n] = {rod: [['crank', e.ecc], ['valve-' + n, e.stem]]};
    links.push({name: 'crank ' + n, rod: ['crank', 'head-' + n], pins: [e.pin, e.head]}, {name: 'eccentric ' + n, rod: ['crank', 'valve-' + n], pins: [e.ecc, e.stem]});
    touch.push(['crank', 'rod-' + n, 'crank pin'], ['rod-' + n, 'head-' + n, 'gudgeon pin'], ['head-' + n, 'frame', 'slides between its bars, and in the gland'], ['crank', 'ecc-' + n, 'sheave in its strap'], ['ecc-' + n, 'valve-' + n, 'pin'], ['valve-' + n, 'frame', 'gland and guide']);
  }
  const metres = 8, turns = metres / DRUM.waist / TAU * TEETH[1] / TEETH[0];
  return works({driver: {part: 'crank', unit: 'turns', from: 0, to: turns, rest: 0, secs: metres / SPEED, also: {throttle: [[0, 0], [1.2, 200]]}, by: `steam, ${(SPEED / DRUM.waist / TAU * TEETH[1] / TEETH[0] * 60).toFixed(0)} turns a minute; the speed of the rope is taken from the electric winches`},
    parts, links, touch, drives: {brake: {part: 'pedal', unit: 'degrees', from: 0, to: 3, rest: 0, after: 'main', secs: .6, by: 'a foot on the lever of the band brake'}}});
})();

// Rope on the big drum at y > 0 (side 1) or y < 0: turns, and where it leaves. `leave`: degrees
// about the shaft, 90 on top, 0 toward +x.
export const onDrum = (side, leave, thick = .016) => ({r: DRUM.waist + thick * .6, y: side * (DRUM.at + DRUM.long / 2 + 2 * thick), at: leave});
// The manila of Rau's outer drum: four turns of rope 36 mm thick, the end to a coil on deck.
export const MANILA = {thick: .036, pitch: .038, turns: 4, leave: 180, r: DRUM.waist + .020, y: s => s * (DRUM.at + DRUM.long / 2 - .055)};

export default {
  name: 'winch-steam', label: 'Steam cargo winch',
  evidence: 'found/decks/rau-fore-deck-loc-master.tif, Olympic 1911, the two winches at hatch 2; The Shipbuilder 1911, p0314: three steam winches for hatches 1 and 2; NARA 5722336 for place, outline and platform',
  status: 'sister', ship: 'Olympic',
  note: 'Maker unknown. Seen: shafts, five bearings, standards, low bed, drums, both rims, wear, ropes. Inferred: cylinders, valve gear, pipes, teeth, brake. Lengths from the plan (3.74 m with its pipes, 2.6 m over the drums).',
  mount: 'floor', budget: 60000, wear: 4, material: 'store/black-paint',
  // rope: the wire of the derrick on the drum at +y (1) or -y (-1); manila: the same for a manila rope.
  options: {form: 'plain', rope: 0, leave: 90, manila: 0},
  forms: {near: {with: {form: 'near'}, at: 7}, far: {with: {form: 'far'}, at: 34}},
  joints: {steam: [PIPES, .19, .02], exhaust: [PIPES, -.03, .02], drain: [-.80, -.12, .02]},
  look: [.3, 0, .55],
  works: drive,
  photos: [{file: 'found/decks/rau-fore-deck-loc-master.tif', crop: [8000, 6350, 9500, 7300], note: 'Olympic, 1911, starboard winch at hatch 2', light: 'day',
    // Camera and sizes fitted together (fresh/out/winches/fitrau3.py) on wheels, drums, bearings, standards, bed and the
    // rail before them, 52 readings, all within 25 of 13364 px (5 cm); the port winch, 2.96 m off by the plan, is the
    // yardstick. The eye comes out in the ship at 195.2, 14.0, 31.1: a man on the port wing of the bridge, which the fit was not told.
    // Found: axis .708 +-.06, shafts .579 +-.14 apart, crankshaft .055 +-.05 higher (drawn level), fly wheel from -.274 +-.09, r .50 +-.04, guard from -.049 +-.03, r .475 +-.03.
    eye: [27.575, -15.457, 6.677], target: [1.10, -.012, .561], up: [-.1645, .1063, .9806], fov: 3.582}],

  draw(g, p) {
    const F = FORM[p.with.form] ?? FORM.plain, S = F.small, E = F.bevel, W = drive;
    if (F.form === 'far') return outline(g, p);
    frame(g, F, S, E);
    // --- main shaft ---------------------------------------------------------------
    p.move('main', () => {
      g.mat(BRIGHT); rod(g, [MAIN, -1.34, Z], [MAIN, 1.34, Z], .048, S * 2);
      g.mat(PAINT); for (const s of [1, -1]) lying(g, s, MAIN, DRUM, F);
      if (F.bolts) { g.mat(STEEL); for (const s of [1, -1]) g.box([MAIN - .011, s * 1.24, Z + .036], [MAIN + .011, s * 1.325, Z + .060], {}); }
      g.mat(IRON); const w = F.teeth ? W.teeth(g, 'main', {width: .10, rim: .022}) : null, r = w?.inner ?? TEETH[1] * MODULE / 2 - .03;
      if (!w) ring(g, [MAIN, YW - .05, Z], [0, 1, 0], [[r - .02, 0], [r + .03, 0], [r + .03, .10], [r - .02, .10], [r - .02, 0]], F.arc);
      ring(g, [MAIN, YW - .064, Z], [0, 1, 0], [[.048, 0], [.095, 0], [.10, .006], [.10, .128], [.095, .134], [.048, .134]], S * 2);
      web(g, MAIN, YW - .014, YW + .014, .092, r + .006, F);
      if (p.with.rope) for (const s of p.with.rope === 2 ? [1, -1] : [p.with.rope]) {
        const o = onDrum(s, p.with.leave), n = F.form === 'near' ? 16 : 9, turns = (180 - p.with.leave + 1080) / 360; g.mat('store/wire-rope'); // three turns and what is left to where it drops to the deck
        turned(g, o.r, .008, p.with.leave, turns, n, o.y, -s * .0162, F.form === 'near' ? 6 : 4);
      }
      if (p.with.manila) { const s = p.with.manila, M = MANILA; g.mat('store/rope-manila'); turned(g, M.r, M.thick / 2, M.leave, M.turns, F.form === 'near' ? 18 : 9, M.y(s), s * M.pitch, F.form === 'near' ? 7 : 5); }
    });
    // --- cranked shaft ---------------------------------------------------------------
    p.move('crank', () => {
      g.mat(BRIGHT); const cuts = [YC - .87, ...ENGINES.flatMap(e => [e.y - .036, e.y + .036]), YC + .87]; for (let i = 0; i < cuts.length; i += 2) rod(g, [CR, cuts[i], Z], [CR, cuts[i + 1], Z], .042, S * 2);
      for (const e of ENGINES) {
        g.mat(BRIGHT); rod(g, [e.pin[0], e.y - .06, e.pin[2]], [e.pin[0], e.y + .06, e.pin[2]], .036, S * 2);
        g.mat(STEEL); for (const y of [e.y - .072, e.y + .036]) slab(g, 'y', [...arc([CR, Z], .066, e.at + 90, e.at + 270, S / 2), ...arc([e.pin[0], e.pin[2]], .056, e.at - 90, e.at + 90, S / 2)], y, y + .036);
        g.mat(BRIGHT); ring(g, [e.ecc[0], e.v - .018, e.ecc[2]], [0, 1, 0], [[.0005, 0], [.082, 0], [.082, .036], [.0005, .036]], S * 2);
      }
      g.mat(PAINT); for (const s of [1, -1]) lying(g, s, CR, SMALL, F, YC);
      // Fly wheel, which is also the wheel of the brake: the far one of the two rims in Rau, its rim rubbed bright.
      const [y0, y1] = FLY.y, b = y1 - y0, R = FLY.r, o = [CR, y0, Z]; ring(g, o, [0, 1, 0], [[R - .004, b], [R - .041, b], [R - .041, 0], [R - .004, 0]], F.arc); g.mat(WORN); ring(g, o, [0, 1, 0], [[R - .004, 0], [R, .004], [R, b - .004], [R - .004, b]], F.arc);
      g.mat(PAINT); ring(g, [CR, y0 + .025, Z], [0, 1, 0], [[.042, 0], [.090, 0], [.095, .006], [.095, .164], [.090, .17], [.042, .17]], S * 2);
      web(g, CR, y0 + .037, y0 + .063, .088, R - .036, F);
      g.mat(OIL); if (F.teeth) W.teeth(g, 'crank', {width: .11, rim: .02}); else ring(g, [CR, YW - .055, Z], [0, 1, 0], [[.04, 0], [TEETH[0] * MODULE / 2, 0], [TEETH[0] * MODULE / 2, .11], [.04, .11]], S); ring(g, [CR, YW - .062, Z], [0, 1, 0], [[.042, 0], [.085, 0], [.085, .124], [.042, .124]], S);
    });
    // --- the two engines ---------------------------------------------------------------
    for (const e of ENGINES) {
      const {n} = e;
      p.move('rod-' + n, () => { // connecting rod: split big end with bolts, flat shank, round small end
        const d = sub(e.head, e.pin); onto(g, e.pin, d, () => {
          g.mat(STEEL); slab(g, 'y', [[-.050, -.072], [.050, -.072], [.050, .078], [.030, .10], [-.030, .10], [-.050, .078]], -.030, .030); rod(g, [0, 0, .09], [0, 0, LONG - .04], .020, S); g.mat('store/gunmetal'); rod(g, [0, -.033, 0], [0, .033, 0], .046, S * 2); g.mat(STEEL); rod(g, [0, -.024, LONG], [0, .024, LONG], .034, S);
          if (F.bolts) for (const x of [-.040, .040]) { rod(g, [x, 0, -.088], [x, 0, .095], .008, 6); hex(g, [x, 0, -.072], [0, 0, -1], .012); }
        }, [0, 1, 0]);
      });
      p.move('head-' + n, () => { // crosshead with its slippers, and the piston rod
        const [x, y] = e.head; g.mat(STEEL); for (const s of [1, -1]) g.box([x - .055, y + s * .034, Z - .084], [x + .045, y + s * .048, Z + .084], {bevel: E && .003}); g.box([x - .078, y - .048, Z - .084], [x - .044, y + .048, Z + .084], {bevel: E && .003}); rod(g, [x, y - .050, Z], [x, y + .050, Z], .016, S);
        g.mat('store/gunmetal'); for (const s of [1, -1]) for (const k of [1, -1]) g.box([x - .070, y + k * .034, Z + s * .084], [x + .060, y + k * .049, Z + s * .100], {}); g.mat(BRIGHT); rod(g, [x - .06, y, Z], [-.62, y, Z], .019, S); ring(g, [x - .078, y, Z], [-1, 0, 0], [[.019, 0], [.032, 0], [.032, .020], [.019, .020]], 6);
      });
      p.move('ecc-' + n, () => { const d = sub(e.stem, e.ecc); onto(g, e.ecc, d, () => {
        g.mat('store/gunmetal'); ring(g, [0, -.015, 0], [0, 1, 0], [[.0825, 0], [.100, 0], [.100, .030], [.0825, .030], [.0825, 0]], F.arc / 2 | 0); g.mat(STEEL); if (F.bolts) for (const x of [1, -1]) { g.box([x * .098, -.012, -.020], [x * .122, .012, .020], {bevel: .003}); hex(g, [x * .110, 0, .020], [0, 0, 1], .008); }
        g.box([-.020, -.011, .098], [.020, .011, .125], {}); rod(g, [0, 0, .12], [0, 0, VALVE - .02], .011, S); rod(g, [0, -.012, VALVE], [0, .012, VALVE], .020, S); }, [0, 1, 0]); });
      p.move('valve-' + n, () => { const [x, y] = e.stem; g.mat(BRIGHT); for (const s of [1, -1]) g.box([x - .025, y + s * .014, Z - .016], [x + .022, y + s * .023, Z + .016], {}); g.box([x - .036, y - .023, Z - .016], [x - .022, y + .023, Z + .016], {}); rod(g, [x, y - .026, Z], [x, y + .026, Z], .008, S); rod(g, [x - .03, y, Z], [-.62, y, Z], .010, S); });
    }
    p.move('throttle', () => { g.mat(BRASS); rod(g, [-1.24, .19, Z + .15], [-1.24, .19, Z + .32], .010, S); g.mat(IRON); const c = [-1.24, .19, Z + .31]; g.tube(range(0, TAU, S * 2).map(t => [c[0] + .095 * Math.cos(t), c[1] + .095 * Math.sin(t), c[2]]), .010, 6); for (const t of [0, 1, 2]) rod(g, [c[0] + .095 * Math.cos(t * TAU / 3), c[1] + .095 * Math.sin(t * TAU / 3), c[2]], c, .007, 6); });
    // Foot lever: the pad down lifts its other end, and with it the free end of the band.
    p.move('pedal', () => { g.mat(PAINT); const {y, at: [x, z]} = PEDAL; slab(g, 'y', [[.985, z - .012], [x, z - .020], [1.54, z - .010], [1.54, z + .010], [x, z + .022], [.985, z + .010]], y - .012, y + .012); g.box([1.40, y - .07, z + .010], [1.54, y + .07, z + .022], {bevel: E && .003}); rod(g, [x, y - .05, z], [x, y + .05, z], .016, S); });
  },
};

// Turns of rope about the main shaft from the angle `leave` on, along y.
const turned = (g, r, half, leave, turns, n, y, pitch, sides) => g.tube(range(0, turns * n, Math.ceil(turns * n)).map(i => { const a = leave * RAD + i / n * TAU; return [MAIN + r * Math.cos(a), y + pitch * i / n, Z + r * Math.sin(a)]; }), half, sides, {caps: true});

// The web of a wheel with oval holes, as in Rau: from r0 to r1, y0 to y1, about (x, Z).
function web(g, x, y0, y1, r0, r1, F, n = F.form === 'near' ? 8 : 6) {
  const M = F.form === 'near' ? 6 : 2, rm = (r0 + r1) / 2 + .06, a = .062, b = .036, side = range(-1, 1, M).slice(0, -1), edge = [...side.map(t => [t, -1]), ...side.map(t => [1, t]), ...side.map(t => [-t, 1]), ...side.map(t => [-1, -t])];
  for (let i = 0; i < n; i++) {
    const t0 = i / n * TAU, polar = (r, t, y) => [x + r * Math.cos(t0 + t), y, Z + r * Math.sin(t0 + t)];
    const cell = y => edge.map(([u, v]) => polar(r0 + (r1 - r0) * (u + 1) / 2, v * Math.PI / n, y)), hole = y => edge.map(([u, v]) => { const l = Math.hypot(u, v); return polar(rm + a * u / l, b * v / l / rm, y); });
    g.loft([hole(y0), cell(y0)], {closeU: true}); g.loft([cell(y1), hole(y1)], {closeU: true}); g.loft([hole(y1), hole(y0)], {closeU: true});
  }
}
// A drum of a shaft that lies along y; `y0` its middle.
const lying = (g, s, x, d, F, y0 = 0) => g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [x, y0, 0], flip: false}, () => drum(g, [s * d.at, 0, Z], s, d, F));

// A cast standard: splayed, with an arched hole, drawn as two halves that meet in the middle.
function standard(g, {x, y, t, cap, fore, aft, hole, mid}, F) {
  const top = Z - .045, h0 = .24, h1 = .52, n = F.form === 'near' ? 6 : 3;
  for (const [s, foot] of [[1, fore], [-1, aft]]) {
    const out = [[0, BED], [foot, BED], [foot, BED + .035], ...(mid && s < 0 ? [[.10, .50]] : []), [cap - .010, top], [0, top]];
    const hl = hole ? [...range(90, 0, n).map(a => [hole * Math.cos(a * RAD), h1 - hole + hole * Math.sin(a * RAD)]), [hole, h0 + .02], [hole - .02, h0], [0, h0]] : [];
    slab(g, 'y', [...out, ...hl].map(([u, z]) => [x + s * u, z]), y - t, y + t);
  }
}

// From 34 m and farther: the masses that make its outline, in the same places.
function outline(g, p) {
  const C = {skip: '-z'}, disc = (x, y, r, wide) => { g.mat(PAINT); ring(g, [x, y, Z], [0, 1, 0], [[r, wide], [r - .035, wide], [r - .035, .075], [.0005, .075]], 16); ring(g, [x, y, Z], [0, 1, 0], [[.0005, .05], [r - .035, .05], [r - .035, 0], [r, 0]], 16); g.mat(WORN); ring(g, [x, y, Z], [0, 1, 0], [[r, 0], [r, wide]], 16); g.mat(PAINT); };
  g.mat(PAINT); for (const s of [1, -1]) g.box([ENDS[0], s * SIDE - .07, 0], [ENDS[1], s * SIDE + .07, BED], C); for (const x of [-1.14, -.66, .25, .79, 1.42]) g.box([x - .05, -SIDE, 0], [x + .05, SIDE, BED], C);
  for (const {x, y, t, cap, fore, aft} of STANDS) slab(g, 'y', [[x - aft, BED], [x + fore, BED], [x + cap - .02, Z + .07], [x - cap + .02, Z + .07]], y - t, y + t);
  p.move('main', () => { g.mat(BRIGHT); rod(g, [MAIN, -1.34, Z], [MAIN, 1.34, Z], .048, 6); g.mat(PAINT); for (const s of [1, -1]) farDrum(g, [MAIN, s * DRUM.at, Z], [0, s, 0], DRUM); disc(MAIN, YW - .05, TEETH[1] * MODULE / 2 + .01, .10); });
  p.move('crank', () => { g.mat(BRIGHT); rod(g, [CR, YC - .87, Z], [CR, YC + .87, Z], .042, 6); g.mat(PAINT); for (const s of [1, -1]) farDrum(g, [CR, YC + s * SMALL.at, Z], [0, s, 0], SMALL); disc(CR, FLY.y[0], FLY.r, FLY.y[1] - FLY.y[0]); });
  g.mat(WORN); slab(g, 'y', [...arc([MAIN, Z], GUARD.r, GUARD.from, GUARD.to, 7), ...arc([MAIN, Z], GUARD.r - .008, GUARD.to, GUARD.from, 7)], ...GUARD.y); g.mat(PAINT);
  for (const e of ENGINES) { const [x0, x1] = CYL.x; ring(g, [x0 - .03, e.y, Z], [1, 0, 0], [[.0005, 0], [CYL.out + .02, 0], [CYL.out + .02, x1 - x0 + .05], [.0005, x1 - x0 + .06]], 10); g.box([x0 + .07, Math.min(e.v - .055, e.y), Z - .08], [x1 - .06, Math.max(e.v + .055, e.y), Z + .08], {}); g.box([x0 + .07, e.y - .085, BED], [x1 - .07, e.y + .085, Z - .11], C); g.box([x1, e.y - .05, Z - .12], [.005, e.y + .05, Z + .12], {}); }
  // Each moving part as one bar, where it lies.
  const bar = (n, a, b, r, mat = STEEL) => p.move(n, () => { g.mat(mat); rod(g, a, b, r, 4); });
  for (const e of ENGINES) { bar('rod-' + e.n, e.pin, e.head, .024); bar('head-' + e.n, e.head, [CYL.x[1] - .02, e.y, Z], .022); bar('ecc-' + e.n, e.ecc, e.stem, .014); bar('valve-' + e.n, e.stem, [CYL.x[1] - .05, e.v, Z], .012); }
  bar('throttle', [-1.24, .19, Z + .15], [-1.24, .19, Z + .32], .03, PAINT); bar('pedal', [.99, PEDAL.y, PEDAL.at[1]], [1.54, PEDAL.y, PEDAL.at[1]], .016, PAINT);
  g.mat('store/dull-red-paint'); for (const [y, r, z] of [[.19, .030, Z + .055], [-.03, .037, Z - .11]]) g.tube([[PIPES, y, .02], [PIPES, y, z - .05], [PIPES + .05, y, z], [-1.15, y, z]], r, 5); g.tube([[-1.15, ENGINES[0].v, Z + .055], [-1.15, ENGINES[1].v, Z + .055]], .03, 5);
}

function frame(g, F, S, E) {
  g.mat(PAINT);
  // Bed: two long sides of channel section laid low, tied across under every foot; the platform is the ship's (winches.mjs).
  const [e0, e1] = ENDS, w = .075;
  for (const s of [1, -1]) { const y = s * SIDE; g.box([e0, y - w, 0], [e1, y + w, .018], {bevel: E && .004, skip: '-z'}); g.box([e0 + .02, y - .012, .018], [e1 - .02, y + .012, BED - .018], {}); g.box([e0, y - w, BED - .018], [e1, y + w, BED], {bevel: E && .004});
    if (F.bolts) for (const x of [-1.02, -.45, .10, .52, 1.28]) for (const k of [-.045, .045]) hex(g, [x, y + k, BED], [0, 0, 1], .015, .010); }
  for (const x of TIES) g.box([x - .06, -SIDE + w - .004, .004], [x + .06, SIDE - w + .004, BED - .001], {});
  for (const st of STANDS) {
    const {x, y, t, cap, fore, aft} = st, R = x === MAIN ? .048 : .042, u0 = cap - .022; g.mat(PAINT); standard(g, st, F);
    g.box([x - cap, y - t - .004, Z - .045], [x + cap, y + t + .004, Z - .003], {bevel: E});
    // Cap: a flat pad stands on its crown, pale in Rau where the light falls on it.
    slab(g, 'y', [[x - cap, Z + .003], [x + cap, Z + .003], [x + cap, Z + .028], ...arc([x, Z], .078, 24, 60, S / 2 | 0), [x + .030, Z + .100], [x - .030, Z + .100], ...arc([x, Z], .078, 120, 156, S / 2 | 0), [x - cap, Z + .028]], y - t, y + t);
    g.mat('store/gunmetal'); ring(g, [x, y - t - .006, Z], [0, 1, 0], [[R, 0], [.060, 0], [.060, 2 * t + .012], [R, 2 * t + .012]], S * 2); g.mat(PAINT);
    if (F.bolts) { const v = t * .55, r = Math.min(.013, cap * .14); for (const u of [-u0, u0]) for (const k of [-v, v]) hex(g, [x + u, y + k, Z + .028], [0, 0, 1], r, .030); for (const u of [-aft + .035, fore - .035]) hex(g, [x + u, y, BED + .035], [0, 0, 1], .015, .012); g.mat(BRASS); ring(g, [x, y, Z + .098], [0, 0, 1], [[.009, 0], [.009, .010], [.019, .014], [.019, .036], [.0005, .040]], S); g.mat(PAINT); }
  }
  // Guard of the large wheel: a smooth sheet close round its rim, bright like the fly wheel; behind the top, before the pinion, it ends in a lug.
  { const {r, y: [y0, y1], from: a0, to: a1} = GUARD, n = F.form === 'near' ? 28 : 14, c = [MAIN, Z]; g.mat(WORN); slab(g, 'y', [...arc(c, r, a0, a1, n), ...arc(c, r - .006, a1, a0, n)], y0, y1); g.mat(PAINT); for (const y of [y0, y1 - .008]) slab(g, 'y', [...arc(c, r - .002, a0, a1, n), ...arc(c, r - .034, a1, a0, n)], y - .001, y + .009);
    const lug = a => [arc(c, r - .008, a, a, 1)[0], arc(c, r + .045, a, a, 1)[0]], [p0, p1] = lug(a1), [q0, q1] = lug(a1 - 6); slab(g, 'y', [q0, q1, p1, p0], y0, y1); if (F.bolts) for (const y of [y0 + .03, y1 - .03]) hex(g, [(p0[0] + p1[0]) / 2, y, (p0[1] + p1[1]) / 2], [Math.cos((a1 + 90) * RAD), 0, Math.sin((a1 + 90) * RAD)], .012, .008);
    // Held in front by two feet on the last tie, behind by a flat stay to the middle bearing.
    const [fx, fz] = arc(c, r - .012, a0 + 3, a0 + 3, 1)[0]; for (const y of [y0 + .006, y1 - .006]) g.tube([[fx, y, fz], [fx + .004, y, .25], [1.465, y, BED - .004]], .011, 6);
    const [bx, bz] = arc(c, r - .012, a1 - 3, a1 - 3, 1)[0]; slab(g, 'y', [[bx - .014, bz - .008], [bx + .014, bz + .008], [MAIN - .035, Z + .080], [MAIN - .065, Z + .055]], y0 - .007, y0 - .001); }
  // Brake band round the lower half of the fly wheel: one end held on the bed, the other pushed up by the foot lever.
  { const c = [CR, Z], r = FLY.r + .003, y = PEDAL.y; slab(g, 'y', [...arc(c, r + .006, 190, 350, 20), ...arc(c, r, 350, 190, 20)], y - .055, y + .055); const [x, z] = arc(c, r, 190, 190, 1)[0]; g.tube([[x - .003, y, z], [-.02, y, z - .10], [-.02, y, BED - .004]], .012, 6); const [u, v] = arc(c, r, 350, 350, 1)[0]; rod(g, [u + .012, y, v + .02], [u + .012, y, PEDAL.at[1] + .008], .011, 6); g.box([u - .001, y - .03, v - .006], [u + .024, y + .03, v + .030], {bevel: E && .003});
    for (const k of [-1, 1]) slab(g, 'y', [[PEDAL.at[0] - .05, .017], [PEDAL.at[0] + .05, .017], [PEDAL.at[0] + .022, PEDAL.at[1] + .02], [PEDAL.at[0] - .022, PEDAL.at[1] + .02]], y + k * .030, y + k * .042); g.box([.79, y - .06, .004], [1.42, y + .06, .018], {}); }
  // Cylinders with their valve chests, the bars of the crossheads, pipes.
  for (const e of ENGINES) {
    const y = e.y, [x0, x1] = CYL.x, R = CYL.out, sv = Math.sign(e.v - y);
    ring(g, [x0, y, Z], [1, 0, 0], [[.0005, -.034], [.085, -.034], [.092, -.026], [R + .022, -.024], [R + .026, -.018], [R + .026, .024], [R, .030], [R, x1 - x0 - .030], [R + .026, x1 - x0 - .024], [R + .026, x1 - x0 + .018], [R + .020, x1 - x0 + .024], [.060, x1 - x0 + .026], [.052, x1 - x0 + .060], [.052, x1 - x0 + .072], [.019, x1 - x0 + .074]], F.arc);
    g.box([x0 + .07, Math.min(e.v - .055, y), Z - .080], [x1 - .06, Math.max(e.v + .055, y), Z + .080], {bevel: E}); g.box([x0 + .085, e.v + sv * .055, Z - .070], [x1 - .075, e.v + sv * .066, Z + .070], {bevel: E && .003}); ring(g, [x1 - .062, e.v, Z], [1, 0, 0], [[.0105, 0], [.040, 0], [.040, .014], [.024, .018], [.024, .055], [.0105, .057]], S);
    slab(g, 'y', [[x0 + .06, BED - .002], [x1 - .06, BED - .002], [x1 - .10, Z - R + .03], [x0 + .10, Z - R + .03]], y - .085, y + .085);
    // Bars above and below the crosshead, from the cover of the cylinder to a yoke on the bed.
    const g0 = x1 + .020, g1 = .005; for (const s of [1, -1]) g.box([g0, y - .049, Z + s * .101], [g1, y + .049, Z + s * .123], {bevel: E && .003});
    for (const s of [1, -1]) g.box([g1 - .036, y + s * .076, BED - .005], [g1, y + s * .054, Z + .123], {}); for (const s of [1, -1]) g.box([g1 - .036, y - .076, Z + s * .123], [g1, y + .076, Z + s * .145], {});
    if (F.bolts) { for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * TAU, v = [y + (R + .008) * Math.cos(t), Z + (R + .008) * Math.sin(t)]; hex(g, [x0 - .024, ...v], [-1, 0, 0], .011, .006); hex(g, [x1 + .024, ...v], [1, 0, 0], .011, .006); }
      for (const x of range(x0 + .10, x1 - .09, 3)) for (const z of [-.058, .058]) hex(g, [x, e.v + sv * .066, Z + z], [0, sv, 0], .009, .005);
      g.mat(BRASS); for (const x of [x0 + .05, x1 - .05]) { rod(g, [x, y - .10, Z - .10], [x, y - .135, Z - .155], .010, 6); rod(g, [x - .018, y - .135, Z - .155], [x + .018, y - .135, Z - .155], .006, 6); } ring(g, [(x0 + x1) / 2, y, Z + R - .004], [0, 0, 1], [[.010, 0], [.010, .020], [.026, .028], [.026, .062], [.018, .070], [.018, .078], [.0005, .082]], S); g.mat(PAINT); }
  }
  // Steam comes up behind through a stop valve to both chests; the exhaust goes down beside it.
  const r = .030, x = PIPES, flange = (p, d) => ring(g, p, d, [[r, 0], [.062, 0], [.062, .024], [r, .024]], S), z = Z + .055, u = Z - .11;
  g.mat('store/dull-red-paint'); const chest = ENGINES.map(e => e.v), back = CYL.x[0] + .072;
  g.tube([[x, .19, .02], [x, .19, z - .06], [x + .018, .19, z - .018], [x + .06, .19, z], [-1.30, .19, z]], r, S); g.tube([[-1.18, .19, z], [-1.15, .19, z]], r, S); g.tube([[-1.15, chest[0], z], [-1.15, chest[1], z]], r, S, {caps: true}); for (const y of chest) g.tube([[-1.15, y, z], [back, y, z]], r * .8, S);
  g.tube([[x, -.03, .02], [x, -.03, u - .12], [x + .02, -.03, u - .04], [x + .07, -.03, u - .005], [-1.15, -.03, u]], r * 1.25, S); g.tube([[-1.15, chest[0], u], [-1.15, chest[1], u]], r * 1.25, S, {caps: true}); g.mat(PAINT); for (const y of chest) g.tube([[-1.15, y, u], [back - .03, y, u + .032], [back, y, u + .045]], r, S);
  g.mat(IRON); ring(g, [-1.24, .19, z - .075], [0, 0, 1], [[.0005, 0], [.040, .006], [.060, .040], [.060, .110], [.040, .135], [.040, .150], [.058, .152], [.058, .170], [.020, .176], [.020, .215], [.011, .217]], S * 2); flange([-1.312, .19, z], [1, 0, 0]); flange([-1.196, .19, z], [1, 0, 0]); for (const y of [.19, -.03]) flange([x, y, 0], [0, 0, 1]);
  // Drains of the four cocks into one pipe to the deck, between the engines.
  const dz = Z - .175; g.tube([[-.80, ENGINES[0].y - .135, dz], [-.80, ENGINES[1].y - .135, dz]], .011, 6, {caps: true}); g.tube([[-.80, -.12, .02], [-.80, -.12, dz]], .011, 6, {caps: true});
}
