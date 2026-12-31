// A duplex steam pump of the wings, at work: two steam cylinders over two pumps, each
// piston rod throwing the steam valve of the other side by a lever on a rocking shaft.
//
// Plan and joints: The Shipbuilder 1911, Plate VIII (two cylinders side by side, a chest with a
// flange at each end; auxplan.mjs, FORM). Heights and make after the Weir pumps of Fig. 67. The
// levers of a duplex pump and its quarter beat: usual working, ship/pump-gear.mjs.
//
// Origin on the plates under the middle; +x towards the water chest, the two sides at y -.29 and
// +.29. Drawn at the start of a double stroke: side A down, side B on its way down.
import {place} from '../core.mjs';
import {FORM} from '../auxplan.mjs';
import {duty, slid, strokes, swung} from '../pump-gear.mjs';
import {works} from '../works.mjs';
import {aim, bar, studs} from '../rooms/machinery-kit.mjs';
import {fork, tilted} from './_pump-parts.mjs';

const X = -.12, MID = 1.43, HALF = .14, PIVOT = .13, OUT = .19, UP = .06, SIDES = [['a', -1, 0], ['b', 1, 90]];
const ARM = PIVOT - X, SHORT = OUT - PIVOT, SWING = Math.atan(HALF / ARM) * 180 / Math.PI;
// Where the rod, the rocker (degrees) and the valve of a side stand as drawn.
const rests = late => { const rod = strokes(HALF, late)[0][1], turn = Math.atan(rod / ARM) * 180 / Math.PI; return {rod, turn, valve: -SHORT * Math.tan(turn * Math.PI / 180)}; };
const zOf = q => MID + q * UP; // height of each rocking shaft: they pass over each other

function gear({rate, duty: what}) {
  const parts = {beat: {turn: [1, 0, 0], at: [X, 0, MID], hidden: true}}, links = [], touch = [];
  for (const [n, q, late] of SIDES) {
    const r = rests(late), z = zOf(q);
    parts[`rod-${n}`] = {slide: [0, 0, 1], zero: r.rod}; parts[`rocker-${n}`] = {turn: [0, 1, 0], at: [PIVOT, 0, z], zero: r.turn}; parts[`valve-${n}`] = {slide: [0, 0, 1], zero: r.valve};
    links.push({cam: ['beat', `rod-${n}`], law: strokes(HALF, late), round: true, name: `steam on piston ${n}`}, {cam: [`rod-${n}`, `rocker-${n}`], law: swung(ARM, HALF), name: `pin of crosshead ${n} in the fork of its lever`}, {cam: [`rocker-${n}`, `valve-${n}`], law: slid(SHORT, SWING, -1), name: `short arm ${n} on the valve rod of the other side`});
    touch.push(['frame', `rod-${n}`, 'the rod in its two glands', {at: [X, q * .29, MID], r: .8}], ['frame', `rocker-${n}`, 'the shaft in its bearings', {at: [PIVOT, 0, z], r: .2}], ['frame', `valve-${n}`, 'the valve rod in its gland', {at: [OUT, -q * .10, 1.95], r: .16}], [`rod-${n}`, `rocker-${n}`, 'the pin in the fork', {at: [X, q * .20, z], r: .24}], [`rocker-${n}`, `valve-${n}`, 'the pin in the fork', {at: [OUT, -q * .10, z], r: .08}]);
  }
  return works({driver: {part: 'beat', unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / rate, ...duty(what, rate), by: 'steam'}, parts, links, touch});
}

export default {
  name: 'duplex-pump', label: 'Duplex steam pump', evidence: 'The Shipbuilder 1911, Plate VIII: two cylinders side by side, a chest with a flange at each end; Fig. 67 for the make of such pumps', status: 'sister', ship: 'Olympic',
  note: 'Plan measured on the plate, heights and details after the feed pumps of Fig. 67. Stroke after the 10 in of such pumps in Mauretania; the levers of the valves and the number of strokes are inferred',
  mount: 'floor', budget: 9000, wear: 2, material: 'machGloss', as: ['machinery/duplex-pump'], works: gear,
  // rate: double strokes a minute; duty: when it works, pump-gear.mjs.
  options: {form: 'plain', rate: 22, duty: 'sea'}, forms: {far: {with: {form: 'far'}, at: 11, budget: 2600}},
  joints: {steam: [FORM.steam[0], FORM.steam[1], FORM.steam[2]], exhaust: [FORM.steam[0], -FORM.steam[1], FORM.steam[2]], fore: [FORM.chest, FORM.half, FORM.flange], aft: [FORM.chest, -FORM.half, FORM.flange]}, look: [0, 0, 1.3], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', N = n => far ? Math.max(6, Math.round(n * .5)) : n, [sx, sy, sz] = FORM.steam, F = FORM.flange, nuts = (...a) => { if (!far) studs(g, ...a); }; g.step = .4;
    g.mat('machBed'); g.box([-.42, -.58, 0], [.45, .58, .08], {bevel: .015});
    for (const y of [-.29, .29]) g.at(place(X, y, 0), () => {
      g.mat('machGloss'); g.turn([[.25, .08], [.25, .13], [.2, .15], [.2, .92], [.25, .94], [.25, 1.0], [.07, 1.02], [.07, 1.10], [.034, 1.10]], N(20)); nuts(.225, 8, .013, .02, 1.0);
      g.mat('machSteel'); for (const [u, v] of [[-.15, -.15], [-.15, .15], [.15, -.15], [.15, .15]]) bar(g, [u, v, .98], [u, v, 1.8], .024, N(8));
      g.mat('machGloss'); g.turn([[.034, 1.74], [.06, 1.74], [.07, 1.76], [.25, 1.78], [.25, 1.85], [.21, 1.87], [.21, 2.4], [.25, 2.42], [.25, 2.48], [.12, 2.53], [0, 2.54]], N(22)); nuts(.23, 10, .012, .02, 2.48);
      g.mat('brass'); if (!far) for (const z of [1.94, 2.33]) g.turn([[.211, z], [.217, z + .005], [.217, z + .03], [.211, z + .035]], 22);
    });
    // Water chest with its four covers, and a neck and flange at each end.
    g.mat('machGloss'); g.box([.05, -.49, .16], [.42, .49, .84], {bevel: .035}); for (const y of [-.29, .29]) g.box([-.02, y - .13, .22], [.08, y + .13, .8], {bevel: .02});
    for (const y of [-.24, .24]) for (const z of [.33, .66]) g.at(aim([.42, y, z], [1, 0, 0]), () => { g.turn([[.115, 0], [.115, .028], [.07, .04], [0, .042]], N(16)); nuts(.095, 6, .01, .016, .028); });
    for (const q of [-1, 1]) g.at(aim([FORM.chest, q * .47, F], [0, q, 0]), () => g.turn([[.10, 0], [.10, .08], [.155, .085], [.155, FORM.half - .47], [0, FORM.half - .47]], N(20)));
    // Steam chest between the cylinders, steam in on one stub and out by the other.
    g.box([.0, -.25, 1.97], [.3, .25, 2.34], {bevel: .03}); g.box([-.05, -.2, 2.0], [.02, .2, 2.28], {}); for (const q of [-1, 1]) { g.at(place(sx, q * sy, 2.33), () => g.turn([[.04, 0], [.04, .075], [.066, .08], [.066, sz - 2.33], [0, sz - 2.33]], N(14))); g.at(place(OUT, q * .10, 0), () => g.turn([[.014, 1.90], [.030, 1.90], [.030, 1.935], [.045, 1.94], [.045, 1.975]], N(12))); }
    g.mat('brass'); if (!far) for (const y of [-.29, .29]) g.at(aim([X - .21, y, 2.0], [-1, 0, 0]), () => g.turn([[.018, 0], [.018, .05], [.03, .055], [.03, .09], [0, .1]], 9)); // drain cocks
    // The two rocking shafts lie in bearings on the inner columns of either side.
    g.mat('machBed'); for (const y of [-.14, .14]) for (const q of [-1, 1]) { const z = zOf(q); g.box([X + .13, y - .013, z - .03], [PIVOT + .028, y + .013, z + .03], {bevel: .006}); }
    for (const [n, q, late] of SIDES) {
      const r = rests(late), z = zOf(q), y = q * .29, Z = MID + r.rod;
      p.move(`rod-${n}`, () => { g.mat('machSteel'); bar(g, [X, y, Z - .56], [X, y, Z + .56], .030, N(12)); g.mat('machBed'); g.box([X - .06, y - .06, Z - .10], [X + .06, y + .06, Z + .10], {bevel: .012}); g.mat('machSteel'); bar(g, [X, q * .235, Z + q * UP], [X, q * .172, Z + q * UP], .014, N(9)); });
      p.move(`rocker-${n}`, () => {
        const c = Math.cos(r.turn * Math.PI / 180); g.at(tilted(PIVOT, z, r.turn), () => {
          g.mat('machSteel'); bar(g, [0, q * .225, 0], [0, -q * .165, 0], .015, N(10)); g.mat('machBed');
          fork(g, q * .19, -.018, -ARM / Math.cos(SWING * Math.PI / 180) - .02, .0155, .013); fork(g, -q * .10, .018, SHORT / c + .026, .0105, .010, {solid: 0});
        });
      });
      p.move(`valve-${n}`, () => { const v = z + r.valve, y0 = -q * .10; g.mat('machSteel'); bar(g, [OUT, y0 - .026, v], [OUT, y0 + .012, v], .0095, N(8)); bar(g, [OUT, y0 - .026, v - .015], [OUT, y0 - .026, 1.86], .011, N(8)); g.box([OUT - .011, y0 - .036, 1.845], [OUT + .011, y0 + .011, 1.867], {bevel: .003}); bar(g, [OUT, y0, 1.856], [OUT, y0, 2.02], .012, N(8)); });
    }
  },
};
