// The reciprocating engine room.
//
// Two four-crank triple-expansion engines, cylinders 54, 84, 97 and 97 in by
// 75 in stroke. Lines, bores, crank angles, galleries and auxiliaries come from
// the aligned plans. Shapes follow The Shipbuilder 1911: Fig. 53 (section),
// Figs. 52, 54, 55 (cylinders and an engine of Olympic erected), Fig. 59
// (crankshaft) and folding Plates VII and VIII.
import {place, mix, sub} from '../core.mjs';
import {plan, deckZ, FLOORS} from '../plan.mjs';
import {LIFT_RAILS, nearest} from '../steel.mjs';
import {railing} from '../fittings.mjs';
import {CUTS, plates, notches, coaming, rail, slope} from './machinery-floors.mjs';
import {pierced} from './machinery-way.mjs';
import {shaft} from './machinery-shaft.mjs';
import {boardKind, boards, gaugeOn} from './machinery-gauges.mjs';
import {regulators} from './machinery-stoking.mjs';
import {regulatorKind} from './machinery-fittings.mjs';
import {blank, gland, tee} from './machinery-joints.mjs';
import {STEAM_NET, EXHAUST_NET, FEED_NET, engineNet, engineOwn, laid, mainSteam, exhausts, engineFeed} from './machinery-laid.mjs';
import COLD from '../props/refrigerating-engine.mjs';
import {ER_AUX, auxKinds, erPipes, erPumps} from './machinery-aux.mjs';
import {entryOf, lineOf, named} from '../networks.mjs';
import {BELOW, DIAL_WIRES, wiresToDial} from '../bridge/telegraph-lines.mjs';
import {BROWN, GEAR, XM, ZS, frame, moving} from '../main-engines.mjs';
import {turner} from '../engine/crank.mjs';
import {PI, TAU, FIG, PLATE, aim, alongX, drum, bar, studs, rivet, pipe, wheel, valve, limb, stiffeners, stairs, lamp, bracket, side, skin, deckhead, casing, wells, top, tall, alone} from './machinery-kit.mjs';
import {BEARINGS, PAD, drawBed} from '../engine/bed.mjs';
import {columns, half as columnHalf} from '../engine/columns.mjs';
import {cylinders} from '../engine/cylinders.mjs';
import {UPPER, galleries, doorSteps} from '../engine/galleries.mjs';

// What of the engines moves, their stations and their sources: ../main-engines.mjs.
const D = plan.machinery.drive, E = D.room, BED = 1.905;
const A = 81.382, B = 102.413, COLD_NET = named('galleys', /^salt\/brine-/);
// The three pillars between the engines. The plan data has them .11 to .14 abaft
// frames 46A, 41A and 36A; the Elevation of the engine rooms stands each under the
// deep beam of its frame, whose lower edge is at 15.98.
export const HEAD = 15.98, PILLARS = E.columns.map(c => { const f = nearest(c.x + .12); return {...c, frame: f.x, x: f.x + .006}; });
// The box in the port side of the casing by which the wires of the telegraphs come in under E: two corners. INFERRED.
// The plate stands at y 6.843 and a stiffener at x 99.59 to 99.66, so the box is as deep as both.
export const WIRE_BOX = [[99.575, 6.735, 15.552], [99.945, 6.862, 15.652]];
// Lamps that hang under the bars of the upper gallery, x and distance from the middle.
const UNDER = [...[83.05, 88.2, 93.2, 98.6].map(x => [x, x < 85 ? 1.12 : 1.3]), [89.9, .55], [94.4, .55], [97.6, 1.0], [100.3, 1.0]];

function kinds(s) {
  const pump = {material: 'machGloss', evidence: `${FIG(67)}: Weir feed pumps`, status: 'sister', ship: 'Olympic'};
  // Vertical direct-acting pump, foot at z = 0, face to +x.
  s.kind('machinery/pump', {...pump, label: 'Vertical steam pump'}, g => {
    g.mat('machBed'); g.box([-.30, -.40, 0], [.30, .40, .08], {bevel: .015}); g.step = .4;
    g.turn([[.24, .08], [.24, .14], [.19, .16], [.19, .92], [.25, .94], [.25, 1.0], [.06, 1.02], [.06, 1.1], [0, 1.1]], 18); studs(g, .215, 8, .014, .02, 1.0);
    g.box([.10, -.17, .22], [.36, .17, .82], {bevel: .04}); for (const y of [-1, 1]) g.at(aim([.36, y * .08, .52], [1, 0, 0]), () => drum(g, .065, 0, .03, 12));
    g.mat('machSteel'); for (const [x, y] of [[-.15, -.15], [-.15, .15], [.15, -.15], [.15, .15]]) bar(g, [x, y, 1.0], [x, y, 1.78], .026, 8);
    drum(g, .034, 1.0, 1.8, 10); g.mat('machBed'); g.box([-.07, -.07, 1.34], [.07, .07, 1.5], {bevel: .012}); bar(g, [0, 0, 1.42], [.24, 0, 1.42], .018, 6); bar(g, [.24, 0, 1.2], [.24, 0, 2.2], .014, 6);
    g.mat('machGloss'); g.turn([[.05, 1.72], [.24, 1.76], [.24, 1.83], [.205, 1.85], [.205, 2.42], [.24, 2.44], [.24, 2.5], [.12, 2.55], [0, 2.56]], 20);
    g.mat('brass'); for (const z of [1.93, 2.36]) g.turn([[.206, z], [.212, z + .005], [.212, z + .03], [.206, z + .035]], 20); g.mat('machBed'); studs(g, .218, 10, .013, .02, 2.5);
    g.box([.16, -.13, 1.95], [.34, .13, 2.34], {bevel: .03}); g.mat('brass'); g.at(place(.25, 0, 2.34), () => g.turn([[.05, 0], [.05, .1], [.02, .12], [0, .12]], 10)); g.at(place(-.1, .1, 2.54), () => g.turn([[.02, 0], [.02, .05], [.035, .06], [.035, .12], [0, .14]], 10));
  });
  s.kind('machinery/filter', {material: 'machGloss', evidence: `${FIG(65)}: feed-water filters, the covers lettered S.S. TITANIC`, status: 'photograph', note: 'Lettering is left out', label: 'Feed-water filter'}, g => { // along x
    g.step = .4; g.at(alongX(0, 0, .82), () => { g.turn([[0, -.93], [.2, -.91], [.33, -.84], [.40, -.80], [.40, -.74], [.34, -.72], [.34, .72], [.40, .74], [.40, .80], [.33, .84], [.2, .91], [0, .93]], 22); for (const q of [-1, 1]) for (let i = 0; i < 14; i++) { const t = i / 14 * TAU; g.at(place(.37 * Math.cos(t), .37 * Math.sin(t), q * .80 - (q < 0 ? .02 : 0)), () => drum(g, .018, 0, .035, 6)); } });
    g.mat('machBed'); for (const x of [-.5, .5]) { g.box([x - .05, -.3, 0], [x + .05, .3, .52], {bevel: .012}); g.box([x - .1, -.34, 0], [x + .1, .34, .035], {}); }
    g.at(place(0, 0, 1.12), () => g.turn([[.16, 0], [.13, .12], [.19, .14], [.19, .19], [.05, .2], [.05, .32], [0, .33]], 16)); valve(g, [.45, 0, 1.24], [0, 1, 0], .06); valve(g, [-.45, 0, 1.24], [0, 1, 0], .06);
    g.mat('machCopper'); g.tube([[-.04, 0, 1.4], [-.08, .1, 1.55], [-.2, .2, 1.55], [-.3, .3, 1.2]], .012, 6);
  });
  s.kind('machinery/hotwell', {material: 'machPlate', evidence: PLATE('VII, VIII'), status: 'sister', ship: 'Olympic', note: 'Place and plan size measured, form inferred', label: 'Hotwell tank'}, g => { g.step = .5; for (const x of [-.45, 0, .45]) g.box([x - .05, -.42, 0], [x + .05, .42, .11], {}); /* bearers */ g.box([-.595, -.44, .1], [.595, .44, 1.75], {bevel: .015}); for (const z of [.2, .95, 1.66]) g.box([-.63, -.47, z], [.63, .47, z + .05], {}); for (let i = 0; i < 9; i++) for (const y of [-.45, .45]) rivet(g, aim([-.52 + i * .13, y, .6], [0, y, 0]), .014); g.mat('brass'); bar(g, [.62, .1, .4], [.62, .1, 1.5], .012, 6); g.box([.595, .07, .38], [.65, .13, .44], {}); g.box([.595, .07, 1.46], [.65, .13, 1.52], {}); });
  s.kind('machinery/evaporator', {material: 'machGloss', evidence: `${FIG(68)}: evaporators`, status: 'photograph', label: 'Evaporator'}, g => {
    g.step = .5; g.turn([[.38, 0], [.38, .1], [.34, .12], [.40, .3], [.44, .4], [.44, 1.9], [.50, 1.92], [.50, 1.99], [.38, 2.14], [.2, 2.24], [.1, 2.26], [.1, 2.4], [.15, 2.41], [.15, 2.46], [.10, 2.462], [.10, 2.50], [0, 2.50]], 24); studs(g, .47, 16, .014, .022, 1.99);
    g.at(aim([.38, 0, .95], [1, 0, 0]), () => { g.turn([[.34, 0], [.34, .10], [.38, .11], [.38, .15], [.2, .2], [0, .21]], 20); studs(g, .355, 14, .014, .022, .15); }); g.mat('brass'); /* its gauge is set on it: trPumps in machinery-aux.mjs */ bar(g, [.42, -.22, 1.35], [.42, -.22, 1.85], .012, 6); valve(g, [0, 0, 2.62], [0, 0, 1], .07, {up: [1, 0, 0]});
  });
  s.kind('machinery/condenser-small', {material: 'machGloss', evidence: PLATE('VIII'), status: 'sister', ship: 'Olympic', note: 'Form inferred', label: 'Auxiliary condenser'}, g => { g.step = .5; g.at(alongX(0, 0, 1.0), () => { g.turn([[0, -1.54], [.45, -1.5], [.6, -1.38], [.68, -1.36], [.68, -1.28], [.6, -1.27], [.6, 1.27], [.68, 1.28], [.68, 1.36], [.6, 1.38], [.45, 1.5], [0, 1.54]], 26); for (const z of [-.6, 0, .6]) g.turn([[.6, z - .03], [.625, z - .025], [.625, z + .025], [.6, z + .03]], 26); }); g.mat('machBed'); for (const x of [-.8, .8]) g.box([x - .08, -.5, 0], [x + .08, .5, .62], {bevel: .015}); g.at(place(.3, 0, 1.5), () => g.turn([[.3, 0], [.26, .3], [.34, .31], [.34, .38], [0, .38]], 18)); });

  // Duplex steam-driven carbonic machine; its length along x.
  s.kind('machinery/refrigerator', {material: 'machGloss', evidence: `${FIG(72)}: J. and E. Hall refrigerating machine`, status: 'photograph', note: 'Simplified', label: 'Refrigerating engine'}, g => {
    g.step = .6; g.mat('machBed'); g.box([-2.25, -1.02, 0], [2.25, 1.02, .42], {bevel: .03}); g.box([-2.3, -1.08, 0], [2.3, 1.08, .06], {});
    for (const y of [-.55, .55]) {
      g.mat('machGloss'); g.at(alongX(0, y, .88), () => { g.turn([[0, -2.2], [.30, -2.2], [.30, -2.13], [.25, -2.12], [.25, -1.42], [.30, -1.41], [.30, -1.34], [.08, -1.33], [.08, -1.2]], 20); g.turn([[.0, -.55], [.22, -.55], [.22, -.48], [.15, -.47], [.15, .1], [.22, .11], [.22, .18], [0, .18]], 18); });
      g.box([-2.0, y + .2 * Math.sign(y), .65], [-1.5, y + .42 * Math.sign(y), 1.12], {bevel: .03}); g.box([-2.1, y - .22, .4], [-1.45, y + .22, .68], {bevel: .02}); g.box([-.5, y - .2, .4], [.1, y + .2, .75], {bevel: .02});
      g.mat('machSteel'); g.at(alongX(0, y, .88), () => { drum(g, .04, -1.35, -.5, 10); drum(g, .055, .1, .62, 10); }); bar(g, [.6, y, .88], [1.42, y, 1.08], .055, 10); g.mat('machGloss'); g.box([-1.05, y - .1, .74], [-.88, y + .1, 1.02], {bevel: .02});
      g.box([1.2, y - .34, .4], [1.7, y - .2, .92], {bevel: .02}); g.box([1.2, y + .2, .4], [1.7, y + .34, .92], {bevel: .02}); g.mat('machSteel'); g.at(place(1.45, y, 1.0), () => { g.box([-.13, -.12, -.2], [.13, -.05, .24], {bevel: .03}); g.box([-.13, .05, -.2], [.13, .12, .24], {bevel: .03}); });
    }
    g.mat('machSteel'); bar(g, [1.45, -1.0, .92], [1.45, 1.0, .92], .075, 12); g.mat('machRed'); g.at(aim([1.45, 0, .92], [0, 1, 0]), () => { g.turn([[.66, -.09], [.76, -.09], [.76, .09], [.66, .09], [.66, -.09]], 36); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; bar(g, [.07 * Math.cos(t), .07 * Math.sin(t), 0], [.68 * Math.cos(t), .68 * Math.sin(t), 0], .035, 8); } drum(g, .13, -.1, .1, 16); });
    /* steam and exhaust on the four chests, and the sea water at the bed: machinery-aux.mjs */ g.mat('machBed'); bar(g, [-.24, 0, .42], [-.24, 0, 1.25], .03); g.box([-.25, -.36, 1.2], [-.2, .36, 1.52], {bevel: .01});
  });

  regulatorKind(s); boardKind(s); // instruments of the starting platform: machinery-gauges.mjs and props/engine-*.mjs
}

// --- one main engine, u forward along its shaft, w outboard, z up ------------------
function engine(s, sg) {
  const name = sg > 0 ? 'port' : 'starboard', id = `machinery-engine-${name}`, F = frame(sg);
  s.part({id, name: `Main engine, ${name}`, parent: 'machinery', material: 'machCast', evidence: `${FIG('53, 54')}; ${PLATE('VII, VIII')}`, status: 'sister', ship: 'Olympic'});
  const part = (key, label, material, evidence, status, note, draw, ship) => s.part({id: `${id}-${key}`, name: `${label}, ${name} engine`, parent: id, material, evidence, status, note, ...(status === 'sister' ? {ship: ship ?? 'Olympic'} : {})}, g => g.at(F, () => draw(g)));

  part('bed', 'Bedplate', 'machBed', `${FIG(53)}; ${PLATE('VII')}`, 'sister', 'Outline, ends, joints, bearings and pads measured in section and elevation; thickness of the metal, small radii, bolts of the flanges, oil boxes, trays and troughs inferred', drawBed);

  part('columns', 'Columns', 'store/engine-enamel', `${FIG('53, 54')}; ${PLATE('VII')}`, 'sister', 'Outline, rake, joints and slides measured in section and elevation; where the girders between the heads are joined, covers, oil boxes, irons and sizes of bolts inferred', g => columns(g, sg));

  part('cylinders', 'Cylinders', 'store/planished-sheet', `${FIG('52 to 55')}; ${PLATE('VII, VIII')}`, 'sister', 'Outlines, heights, covers, feet and flanges measured in elevation, plan and section; bottom, glands, small valves and joints of the sheet inferred', g => cylinders(g, sg));

  part('shaft', 'Crankshaft', 'machForged', `${FIG(59)}: built crankshaft with pear-shaped webs; crank angles from docs/drive.md`, 'sister', 'Couplings placed between the crank lengths. The angles of the cranks are those recorded', g => moving(g, name, 'shaft'), 'Olympic');

  part('gear', 'Cranks, connecting rods and pistons', 'machSteel', `${FIG(53)}; ${PLATE('VII')}`, 'sister', 'Length of the rods inferred from the heights of shaft and cylinders', g => moving(g, name, 'gear'));

  part('valves', 'Valve gear', 'machSteel', `${FIG(53)}; ${PLATE('VII, VIII')}: weigh shaft on the inboard side below the cylinders`, 'sister', 'Stephenson’s link motion is recorded, the weigh shaft measured; the lengths of rods and angles of the eccentrics are inferred', g => {
    moving(g, name, 'valves'); // guides, bearings and the reversing engine too: engine/valves.mjs
  });

  s.part({id: `${id}-pipes`, name: `Receiver pipes and drains, ${name} engine`, parent: id, material: 'machLag', evidence: `${FIG(53)}; ${PLATE('VII, VIII')}: receivers outboard`, status: 'sister', ship: 'Olympic', note: 'Diameters scaled from the plates; joints and the way of the drains inferred. The exhaust: machinery-er-exhaust', net: engineNet(sg > 0 ? 'port' : 'stbd')}, g => engineOwn(g, sg > 0 ? 'port' : 'stbd'));

  part('turning', 'Turning gear', 'machCast', `${FIG(54)}; ${PLATE('VII')}: toothed wheel at the after end`, 'sister', 'Place and outline of the turning engine and of its worm wheel measured; its small parts after Fig. 54, sizes of the teeth inferred', g => {
    // The wheel is on the crankshaft (main-engines.mjs). Here is what turns it in port: a small engine
    // of two cylinders and two worms, one after the other. At sea the great worm stands .087 m clear.
    turner(g, columnHalf.LP);
  });
}

// --- the room round them ---------------------------------------------------------------
function room(s) {
  s.part({id: 'machinery-er', name: 'Reciprocating engine room', parent: 'machinery', material: 'machPlate', evidence: PLATE('VII, VIII'), status: 'sister', ship: 'Olympic'});
  const part = (key, name, material, evidence, status, note, draw, net) => s.part({id: `machinery-er-${key}`, name, parent: 'machinery-er', material, evidence, status, note, ...(status === 'sister' ? {ship: 'Olympic'} : {}), ...(net ? {net} : {})}, draw);
  const tank = x => deckZ('tankTop', x), FL = FLOORS.engine;
  part('floor', 'Engine-room floor plates', 'machCheck', `${PLATE('VII, VIII')}; ${FIG(53)}: plates 1.83 over the tank top, on a level with the starting platform`, 'sister', 'Height measured. Pattern of the plates and rails round the crank pits inferred', g => {
    const x0 = A + .05, x1 = B - .05, wide = x => side(x, FL) - .04, foot = x => side(x, tank(x)) + .03;
    // Along the turn of the bilge, not straight across it: see the stokeholds.
    const run = Array.from({length: 25}, (_, i) => mix(x0, x1, i / 24));
    g.mat('cement'); g.fill([...run.map(x => [x, -foot(x)]), ...run.toReversed().map(x => [x, foot(x)])], ([x, y]) => [x, y, tank(x) + .004], {step: 2, holes: notches(B, 1.61)});
    // Open over the cranks of both engines, with a coaming and a rail.
    // It takes in the turning wheel at the after end, 3 m across, and the last coupling forward.
    // Aft it is L-shaped: only as wide as the wheel (from 3.49 out) does it reach to x0 + .36. Inboard
    // it stops at x0 + .77 and leaves a man room at the hand gear of watertight door L. Both sides alike.
    const AFT = x0 + .36, DOOR = x0 + .77, TONGUE = 3.38, box = (q, a, b, c, d) => [a, Math.min(q * c, q * d), b, Math.max(q * c, q * d)];
    const mains = [-1, 1].map(q => box(q, DOOR, x1 - .72, 2.72, 7.25)), pits = [-1, 1].map(q => box(q, AFT, DOOR + .01, TONGUE, 7.25));
    // Abaft it a slot in the plates for the shaft and its last coupling: they lie too high to go under.
    const slots = pits.map(p => { const y = Math.sign(p[1]) * 5.119; return [x0 - .01, y - .70, p[0] + .01, y + .70]; });
    // The pedestals of the beds stand through the plates, which end 15 mm from the casting (Fig. 53).
    // At this height a pedestal is .33 either way along the shaft, .40 where the large curve toward the
    // crank begins, and 2.66 out. `cuts`: along the edge of the opening, plate and coaming are cut there;
    // `gaps`: rails end a hand's breadth from the pads, which are wider and .55 higher.
    const cuts = BEARINGS.map(b => [XM + b.u - (b.q > 0 ? .415 : .345), XM + b.u + (b.q < 0 ? .415 : .345), 5.011 - .01129 * b.u]), gaps = BEARINGS.map(b => [XM + b.u - PAD.half - .09, XM + b.u + PAD.half + .09]);
    const between = (a, b, l) => { const out = []; let at = a; for (const [c, d] of l) { if (c > at) out.push([at, Math.min(c, b)]); at = Math.max(at, d); } if (at < b) out.push([at, b]); return out; };
    const stands = [-1, 1].flatMap(q => cuts.flatMap(([a, b, y]) => [box(q, a, b, y - 2.675, 2.73), box(q, a, b, 7.24, y + 2.675)]));
    plates(g, x0, x1, FL, {wide, holes: [...mains, ...pits, ...slots, ...stands, ...notches(B, FL)], step: .5}); // round the uprights of bulkhead K
    for (const q of slots) coaming(g, q, FL, .10, {skip: '+x-x'});
    pits.forEach((p, i) => { for (const [a, b] of [[p[1] - .012, slots[i][1] - .012], [slots[i][3] + .012, p[3] + .012]]) g.box([p[0] - .012, a, FL - .1], [p[0], b, FL + .10], {step: .9}); });
    for (const q of [-1, 1]) {
      const p = mains[(q + 1) / 2], fore = p[2], wall = (a, b, c, d) => { const [l, m, h, n] = box(q, a, b, c, d); g.box([l, m, FL - .1], [h, n, FL + .10], {step: .9}); };
      coaming(g, p, FL, .10, {skip: '-x-y+y'}); for (const [a, b] of between(DOOR, fore, cuts)) wall(a, b, 2.708, 2.72); for (const [a, b] of between(AFT, fore, cuts)) wall(a, b, 7.25, 7.262); wall(AFT - .012, DOOR, TONGUE - .012, TONGUE); wall(DOOR - .012, DOOR, 2.708, TONGUE - .012);
      const along = (from, y) => { for (const [a, b] of between(from, fore + .06, [...gaps, ...CUTS.map(c => [c - .01, c + .01])].sort((m, n) => m[0] - n[0]))) rail(g, [[a, q * y], [b, q * y]], FL); };
      along(DOOR - .06, 2.66); along(AFT - .06, 7.31); rail(g, [[fore + .06, p[1] - .06], [fore + .06, p[3] + .06]], FL);
      // Aft on either side of the shaft, which goes on to the bulkhead over the plates.
      const x = AFT - .06, y = 5.011 + .01129 * (XM - x), t = TONGUE - .06;
      rail(g, [[DOOR - .06, q * 2.66], [DOOR - .06, q * t], [x, q * t], [x, q * (y - .76)], [x0 + .05, q * (y - .76)]], FL); rail(g, [[x, q * 7.31], [x, q * (y + .76)], [x0 + .05, q * (y + .76)]], FL);
    }
  });
  part('skin', 'Ship’s side within, engine room', 'machWhite', 'Hull lines of the aligned plans', 'inferred', 'Frames as usual practice', g => skin(g, A + .05, B - .05, () => FL, x => top('G', x) + .004, {mat: 'machWhite', stringers: [4.6, 6.6]}));
  part('casing', 'Engine casing within', 'machWhite', `Openings of the aligned deck plans; ${PLATE('VII')}`, 'sister', 'Plating, stiffeners and beams inferred. Of the doors to the decks only the two of the engineers’ stair, on F and E, are open', g => {
    const zG = top('G', 92), w = x => side(x, zG); g.step = .6; deckhead(g, A + .05, B - .05, 0, 0, zG, wells('G', A, B), {wide: w});
    const decks = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
    let last = zG - .2; // each length stands on the one below
    decks.slice(0, -1).forEach((d, i) => { for (const h of wells(d, A, B).filter(h => h[0] > 81 && h[2] > 100)) { const x = (h[0] + h[2]) / 2, z1 = top(decks[i + 1], x), ways = plan.engineStair.gates.filter(t => t.d === d && Math.abs(t.y - h[1]) < .05);
      if (!ways.length) casing(g, h[0], h[2], h[1], h[3], last, z1, {every: .9});
      else { // open at the door to the engineers' stair, trades/ways.mjs
        const [a, b, lo, hi] = [h[0] + .06, h[2] - .06, h[1] + .06, h[3] - .06], o = {mat: 'machWhite', every: .9, step: .95};
        pierced(g, 'y', lo, a, b, last, z1, ways.map(t => [t.a, deckZ(d, t.x) + .02, t.b, deckZ(d, t.x) + 2.06]), {...o, face: 1}); pierced(g, 'y', hi, a, b, last, z1, [], {...o, face: -1}); pierced(g, 'x', a, lo, hi, last, z1, [], {...o, face: 1}); pierced(g, 'x', b, lo, hi, last, z1, [], {...o, face: -1});
      }
      last = z1; deckhead(g, h[0] + .06, h[2] - .06, h[1] + .06, h[3] - .06, z1, wells(decks[i + 1], h[0], h[2]).filter(k => k[0] > 81 && k[2] > 100)); } });
    tall(g, A + .1, B - .1, 1.6, 16.6, 0);
    void alone;
  });
  shaft(s, part); // from the cylinder tops to the skylight: note 36
  part('galleries', 'Platforms, galleries and ladders', 'machPlate', `${PLATE('VII, VIII')}`, 'sister', 'Heights, ends, flights and step ladders measured in the elevation. No drawing shows how far across the ship they lie: that, bars, brackets and rails are inferred', g => {
    // Measured heights, ends and flights, and why the plan data is not followed: engine/galleries.mjs.
    // The starting platform of the plan data is the floor itself: Plates VI to VIII and Fig. 53 (#994).
    galleries(g, {pillars: PILLARS, head: HEAD, tank, lamps: UNDER});
  });
  part('controls', 'Starting platform', 'brass', PLATE('VII, VIII'), 'sister', 'Places measured; the patterns of the instruments inferred', g => {
    // Four dials: one and an emergency one for each engine (British inquiry, 5522).
    // They face aft, to the men at the levers; the place of the second pair is inferred.
    for (const q of [-1, 1]) {
      const name = q > 0 ? 'PORT' : 'STARBOARD';
      for (const [y, says] of [[1.83, `${name} ENGINE`], [1.05, `${name} EMERGENCY`]]) {
        const t = g.put('prop/engine-telegraph', 99.15, q * y, FL, PI, {with: {says}});
        // Four wires from the head of each, two of the order and two of the answer, up to E and under it to
        // their hole in bulkhead K. How they lie to each other: bridge/telegraph-lines.mjs.
        void t; { const w = lineOf(`signal/telegraph/${y > 1.5 ? 'main' : 'emergency'}-${q > 0 ? 'port' : 'starboard'}`).line, i = w.findIndex(p => p[0] < 102.41 && p[2] < 16.2 /* at K they lie up to .33 higher than abaft it */), K = [102.41, w[i][1], w[i][2]], abaft = w.find(p => p[0] < 101.72 && p[2] < 15.8)[1], wires = wiresToDial(`${y > 1.5 ? 'main' : 'emergency'}-${q > 0 ? 'port' : 'starboard'}`, [K, ...w.slice(i)]);
          g.mat('store/wire-rope'); for (const [, way] of wires) g.tube(way, .002, 5, {caps: true});
          // Where they pass the two guide plates between the pulleys and the dial, each in a bush of brass.
          g.mat('store/brass-dull'); for (const z of [6.2, 7.9]) for (const [, way] of wires) { const [x, y] = way.at(-2); g.at(place(x, y, z - .006), () => g.turn([[.002, 0], [.0038, 0], [.0038, .042], [.002, .042]], 8)); }
          // A guide pulley in its box at each corner under E, on a foot under the beams (`turn` of the run).
          g.mat('machCast'); for (const c of [abaft, w.findLast(p => p[2] > 15.5)[1]]) { const x = w.find(p => Math.abs(p[1] - c) > .3 && p[2] > 15.5 && p[0] < 100)[0], s = Math.sign(abaft - c) || 1; g.box([x - .055, c - .055, 15.565], [x + .055, c + .055, 15.645], {bevel: .006}); g.box([x - .02, c + s * .02 - .02, 15.64], [x + .02, c + s * .02 + .02, 15.80], {}); } } g.mat('machPlate'); for (const z of [6.2, 7.9]) g.box([99.128, q * y - .075, z], [99.172, q * y + .075, z + .03], {bevel: .004});
          // Where they turn aft, a bar across both pairs, hung from the edge of the upper gallery.
          // From it an arm to the place where they turn up again, with a pulley in its box at each corner.
          { const far = Math.max(...lineOf(`signal/telegraph/${y > 1.5 ? 'main' : 'emergency'}-${q > 0 ? 'port' : 'starboard'}`).line.filter(p => Math.abs(p[2] - 9.45) < .06).map(p => p[0])); g.box([99.16, q * y - .012, 9.405], [far + .03, q * y + .012, 9.425], {step: .5}); g.mat('machCast'); for (const x of [99.15, far]) g.box([x - .045, q * y - .045, 9.425], [x + .045, q * y + .045, 9.485], {bevel: .006}); g.mat('machPlate'); }
          if (y > 1.48) { g.box([99.135, Math.min(q * .975, q * 1.905), 9.40], [99.165, Math.max(q * .975, q * 1.905), 9.43], {bevel: .004}); g.box([99.142, q * 1.464 - .02, 9.43], [99.158, q * 1.464 + .02, UPPER - .127], {}); g.box([99.09, q * 1.464 - .02, UPPER - .137], [99.21, q * 1.464 + .02, UPPER - .127], {}); }
      }
      g.put(q > 0 ? 'prop/engine-levers' : 'prop/engine-levers-starboard', 97.54, q * 1.86, FL, -q * PI / 2);
    }
    // Where all sixteen wires go through the side of the casing, one iron box let into plate and stiffener, with a bush to each line.
    { const [lo, hi] = WIRE_BOX; g.mat('machCast'); g.box(lo, hi, {bevel: .006});
      // Over the lifting rail at y 5.20 they rise and come down again: at each corner pulleys, four lines in one box, hung from
      // the beam at x 99.62 and, at the other end, from the plating of E.
      for (const y of [5.65, 4.75]) { g.mat('machCast'); g.box([99.592, y - .055, 15.560], [99.938, y + .055, 15.655], {bevel: .006}); g.box([99.592, y - .055, 15.940], [99.938, y + .055, 16.037], {bevel: .006}); g.mat('machPlate'); g.box([99.586, y - .025, 15.575], [99.593, y + .025, 16.036], {}); g.box([99.937, y - .025, 15.575], [99.944, y + .025, 16.291], {}); }
      g.mat('store/brass-dull'); for (const k of Object.keys(BELOW)) { const [x, , z] = lineOf(`signal/telegraph/${k}`).line.find(p => p[0] < 100 && p[1] < 6.7); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, lo[1], z], flip: false}, () => g.turn([[.034, 0], [.034, .008], [.031, .012], [.020, .012], [.020, -.001]], 14)); } }
    boards(g, PILLARS.at(-1).x, FL);
  }, Object.keys(BELOW).flatMap(k => ['', ...Object.keys(DIAL_WIRES).map(w => '/' + w)].map(w => `signal/telegraph/${k}${w}`)));
  part('stoking', 'Regulators of the stoking indicators', 'machCast', 'Thomas Andrews’ notebook, in L. O. Fredriksen, Kilroy’s Stoking Indicator, p. 33: 2 regulators in Engine Room', 'inferred', 'Two is recorded; their place on bulkhead K, the switch box and the tubes are inferred from the makers’ rule: within reach, away from heat and vibration (the same work, p. 21)', g => regulators(g, B - .03, FL), ['signal/stokehold/regulators', 'signal/stokehold/main']);
  part('steam', 'Main steam pipes', 'machLag', PLATE('VI, VII, VIII'), 'sister', 'Two ranges through the forward bulkhead, a separator hung under the stop valve of each, and the pipes that pass under the exhaust to the throttles', g => {
    mainSteam(g, B);
    // Overhead rails for lifting. Their blocks: machinery-shaft.mjs.
    g.mat('machPlate'); for (const {path: [a, b], section} of LIFT_RAILS) for (const [u0, v0, u1, v1] of section) g.box([a[0], a[1] + u0, a[2] + v0], [b[0], a[1] + u1, a[2] + v1], {step: 1});
  }, STEAM_NET);
  part('exhaust', 'Exhaust pipes of the engines', 'machLag', `${FIG(53)}; ${PLATE('VII, VIII')}: exhaust inboard of the cylinders, wider abaft the second low-pressure cylinder, with a fall through bulkhead L`, 'sister', 'Diameters and course scaled from the plates; joints inferred', g => exhausts(g, A), EXHAUST_NET);
  part('feed', 'Feed pipes, feed heater and auxiliary steam', 'machLag', `${PLATE('VI, VII, VIII')}; ${FIG(53)}; The Shipbuilder 1911, text on the feed`, 'inferred', 'Machines and the lines at bulkhead K measured on the plates of Olympic. The ways between are inferred', g => engineFeed(g, A, B, side), FEED_NET);
  part('auxiliaries', 'Pumps and tanks at the sides', 'machGloss', `${PLATE('VIII')}; ${FIG('64-68, 72')}`, 'sister', 'Places measured. Forms after the figures; their pipes are inferred', g => {
    // Plate VIII gives the machines on plan, Fig. 53 has them on the plates.
    const base = q => Math.max(q.base, FL);
    for (const q of D.gear) {
      const inward = q.y > 0 ? -PI / 2 : PI / 2;
      // auxiliary-0 to -7 and what belongs to the auxiliary condenser: machinery-aux.mjs.
      if (/feed pump|hotwell pump/.test(q.id)) { for (const d of [-.27, .27]) g.put('prop/feed-pump', q.x + d, q.y - Math.sign(q.y) * .16, base(q), inward, {scale: [.86, .62, .97], with: {rate: (/hotwell/.test(q.id) ? 16 : 13) + (d > 0 ? 1 : 0) + (q.y > 0 ? .5 : 0)}}); } // their pipes: machinery-laid.mjs
      else if (/hotwell tank/.test(q.id)) g.put('machinery/hotwell', q.x, q.y, base(q), 0);
      // On a bracket on K, z 5.92 to 6.94: Plate VII.
      else if (/feed filter/.test(q.id)) { g.put('machinery/filter', q.x, q.y, 5.61, 0, {scale: [.96, .92, 1]}); g.mat('machPlate'); for (const v of [-.28, .28]) { g.box([q.x - .75, q.y + v - .04, 5.49], [B - .02, q.y + v + .04, 5.61], {bevel: .008}); g.loft([[q.y + v - .008], [q.y + v + .008]].map(([y]) => [[q.x - .1, y, 5.5], [B - .02, y, 5.5], [B - .02, y, 4.5]]), {closeU: true, both: true}); } }
      else if (/^Refrigerating/.test(q.id)) { g.put('prop/refrigerating-engine', q.x, q.y, base(q), 0, {with: {rate: q.x > D.gear.find(o => /^Refrigerating/.test(o.id)).x ? 72 : 68}}); for (const [k, more] of [['evaporator', {of: 'cold', says: 'EVAPORATOR', hi: 600, by: 100, value: 330}], ['condenser', {of: 'warm', says: 'CONDENSER', hi: 1500, by: 250, value: 900}]]) { const [u, v, w] = COLD.joints[k]; gaugeOn(g, [q.x + u, q.y + v, base(q) + w], 0, {R: .10, lo: 0, ...more}); } /* carbonic acid */ }
    }
    // Chairs on the tank top under the pipe from the feed tanks.
    g.mat('machPlate'); for (const q of [-1, 1]) for (let x = 83.2; x < 102; x += 2.3) g.box([x - .05, q * 8.2 - .10, tank(x)], [x + .05, q * 8.2 + .10, 2.03], {});
  });
  part('pumps', 'Bilge, ballast, sanitary, fire and fresh-water pumps, auxiliary condenser', 'machGloss', `${PLATE('VIII')}; The Shipbuilder 1911, p. 243`, 'sister', 'Places and form on plan measured. Which pump had which duty is inferred', erPumps);
  part('pump-pipes', 'Pipes of the pumps and of the auxiliary machines, engine room', 'machLag', 'The Shipbuilder 1911, p. 243, 254 and 255, for what each did and where its exhaust went', 'inferred', 'No source draws these pipes: their ways are inferred', erPipes, ER_AUX);
  part('cold', 'Refrigeration flat', 'machPlate', `${PLATE('VII, VIII')}; ${FIG(72)}`, 'sister', 'Evaporator casings and brine pumps simplified', g => {
    const c = D.cold, hi = Math.min(c.hi, side(c.a, c.z - .2) - .02, side(c.b, c.z - .2) - .02); g.mat('machCheck'); g.quad([c.a, c.lo, c.z], [c.b - c.a, 0, 0], [0, hi - c.lo, 0], {step: .4}); g.mat('machPlate'); g.quad([c.a, c.lo, c.z - .02], [c.b - c.a, 0, 0], [0, hi - c.lo, 0], {step: .6, back: true});
    g.box([c.a, c.lo, c.z - .22], [c.b, c.lo + .015, c.z], {step: .7}); for (let x = c.a; x <= c.b; x += .91) g.box([x, c.lo, c.z - .18], [x + .012, hi, c.z - .02], {step: .8}); for (const x of [c.a + .3, (c.a + c.b) / 2, c.b - .3]) bar(g, [x, c.lo + .1, FL], [x, c.lo + .1, c.z - .02], .06, 10);
    railing(g, [[c.a + .05, c.lo + .05, c.z], [c.b - .05, c.lo + .05, c.z], [c.b - .05, hi - .5, c.z]], {height: .98, rods: 1, every: 1.5, mat: 'steelBright', r: .015});
    g.step = .5; for (const u of c.units) { const [x, y] = u.evaporator; g.mat('machLag'); g.at(place(x, y, c.z), () => { drum(g, .62, .02, 1.75, 24, {edge: .03}); g.mat('machBed'); for (const z of [.3, .9, 1.5]) g.turn([[.62, z - .03], [.635, z - .025], [.635, z + .025], [.62, z + .03]], 24); gland(g, [0, -1.2, 0], [0, 0, 1], .035); }); }
    // Brine, from the tank on G through the evaporators to the pumps and to the chambers.
    for (const id of COLD_NET) { const main = /flow|return/.test(id); laid(g, id, {mat: main ? 'machLag' : 'machCopper', ends: id.endsWith('return') ? [0, 1] : id.endsWith('flow') ? [1, 0] : [1, 1], every: main ? 3 : 0,...(id.endsWith('return') ? {a: [A + .036, 10.5, 8.168]} : id.endsWith('flow') ? {b: [A + .036, 10.2, 8.168]} : {})}); if (main) { g.mat('machBed'); gland(g, [A + .036, id.endsWith('flow') ? 10.2 : 10.5, 8.168], [1, 0, 0], .1, {R: .145}); } }
    // Up through G, beside the tank: bolted to the plate above it and below.
    g.mat('machBed'); for (const t of entryOf('salt/brine-return').through ?? []) if (t.what === 'deck G' && t.at[0] > A) for (const s of [-1, 1]) gland(g, [t.at[0] - s * .05, t.at[1], t.at[2] + (s > 0 ? .004 : -.104)], [0, 0, s], .1);
    for (const id of ['salt/brine-suction', 'salt/brine-delivery']) { const {line, sec} = lineOf(id); for (const [p, q] of [[line[0], line[1]], [line.at(-1), line.at(-2)]]) blank(g, p, sub(p, q), sec.d / 2); }
    c.pumps.forEach(([x, y, z], i) => g.put('prop/feed-pump', x, y, z, PI, {scale: [.7, .7, .62], with: {rate: 20 + i, duty: 'sea'}}));
    slope(s, g, {id: 'machinery/cold-flat', foot: [c.b - .5, c.lo - .19, FL], head: [c.b - .5, c.lo - .02, c.z], wide: .4, side: [0, -1], tread: 0, past: .95, rung: .25});
  }, COLD_NET);
  // Steps through the doorways: down forward at K, down aft at L.
  part('steps', 'Steps at the doors K and L', 'machCheck', PLATE('VI, VII'), 'sister', 'Heights and lengths of the treads scaled from the plates', g => {
    doorSteps(g);
  });
  part('lamps', 'Engine-room lamps', 'machPlate', 'No picture known', 'inferred', 'Electric lamps are recorded; their places are not', g => {
    // Under the upper gallery, under G between its beams, on long barrels over the
    // plates, under the deck over the casing, and on the plating of the casing.
    const G = x => Math.min(top('G', 92), top('G', x)), up = UPPER - .045, near = {bulb: 'carbon'};
    for (const q of [-1, 1]) {
      for (const x of [83.05, 88.2, 93.2, 98.6]) lamp(g, x, q * (x < 85 ? 1.12 : 1.3), up, up - .07, {...near, power: .75}); for (const x of [82.8, 88.2, 92.8, 98.27]) { const flat = q > 0 && x < 90; /* over the platform of the cold plant: 1.95 m for heads */ lamp(g, x, q > 0 ? 9.7 : -9.1 /* inboard of the exhaust of the dynamos */, G(x), G(x) - (flat ? .03 : .3), {...near, power: flat ? .25 : .45}); } // close to white plates, which burn out sooner
      for (const [x, y, z, power] of [[89.9, .55, 6.6, .75], [94.4, .55, 6.6, .75], [97.6, 1.0, 6.3, .75], [100.3, 1.0, 6.0, .45]]) lamp(g, x, q * y, up, z, {...near, power}); for (const x of [86.5, 90.07, 97.38]) lamp(g, x, q * 8.75, G(x), 5.85, {...near, power: .75}); // 2 m over the platform
      for (const x of [83.67, 90.07, 97.38]) { lamp(g, x, q * 3.35, 16.29, 15.3, near); bracket(g, x, q * 7.927, 10.9, -q * PI / 2); }
    }
  });
}

export function engines(s) {
  kinds(s); auxKinds(s); room(s); engine(s, 1); engine(s, -1);
  void stiffeners; void bracket;
}
