// Galleys: plant with what each piece needs, lift shafts, flues, steam, returns
// and brine as ship coordinates. Checks them and writes fresh/crew/runs/galleys.json
//   node fresh/crew/tools/galleys-runs.mjs
// Heights come from deckZ, so it can run again when decks move (#66, #184).
import fs from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
const R = 'fresh/';
const {deckZ, rooms, roomOf} = await import('file:///' + R + 'ship/plan.mjs');
const mach = JSON.parse(fs.readFileSync(R + 'crew/runs/machinery.json', 'utf8')).runs;

const r3 = v => +v.toFixed(3), P = p => p.map(r3);
const PIV = 'Shipbuilder 1911, Plate IV D', PV = 'Shipbuilder 1911, Plate V', LEE = 'Paul Lee, annotated D deck plan (modern)', LEEB = 'Paul Lee, annotated B deck plan (modern)', LEEF = 'Paul Lee, annotated F deck plan (modern)', LEEC = 'Paul Lee, annotated C deck plan (modern)';
const T295 = 'Shipbuilder 1911 p0295', T297 = 'Shipbuilder 1911 p0297', T307 = 'Shipbuilder 1911 p0307, Fig. 131';
const up = (d, x, y, h) => [x, y, deckZ(d, x, y) + h];          // h above deck d (minus: below it)

// ---- plant: [id, kind, room, deck, x, y, long, deep, high, needs, drain, evidence, note]
// x, y are centres, scaled from the plan, about .3 m either way.
const plant = [], add = (id, kind, room, d, x, y, size, needs, drain, evidence, note) => plant.push({id: `galley/${id}`, kind, room, deck: d, at: P(up(d, x, y, 0)), size, needs, drain, status: 'inferred', evidence, ...(note ? {note} : {})});
const HC = ['freshHot', 'freshCold'], ST = ['steam', 'exhaust'];
const G = 'd-galley';
add('range-1', 'range, double front, coal', G, 'D', 86.55, 0, [2.5, 6.4, .85], ['flue', 'coal'], null, `${T295}: two ranges, 96 ft of front, 19 ovens, Henry Wilson & Co.; place ${LEE}`, 'long in y');
add('range-2', 'range, single front, coal', G, 'D', 94.6, .25, [1.2, 6.7, .85], ['flue', 'coal'], null, `as range-1; place ${LEE}`, 'The two fronts as Lee draws them add to about 19.5 m, not the 29.3 m of the text');
for (const s of [1, -1]) add(`bainmarie-1-${s > 0 ? 'p' : 's'}`, 'bain-marie', G, 'D', 86.55, 3.6 * s, [2.5, .8, .85], [...ST, 'freshCold'], 'waste', LEE);
add('roaster-p', 'roaster', G, 'D', 81.9, 6, [1, 1, 1.6], ['flue', 'el'], null, `${T295} large roasters; p0301 lists electric roasters`, 'Coal, or electric drive with a coal fire: not settled');
add('roaster-s', 'roaster, double', G, 'D', 82.5, -5.3, [1.4, 1.8, 1.6], ['flue', 'el'], null, `${T295}; ${LEE}`);
add('grill-p', 'silver grill, double, coal', G, 'D', 81.85, 4.7, [.9, 1.4, 1.3], ['flue', 'coal'], null, `${T295}: four silver grills; ${LEE}`);
add('grill-s', 'silver grill, double, coal', G, 'D', 82.35, -2.8, [.9, 1.4, 1.3], ['flue', 'coal'], null, `${T295}; ${LEE}`);
for (const [n, x, y] of [[1, 82.2, 1.8], [2, 82.8, -8], [3, 90.1, 4.5], [4, 90.9, 4.5], [5, 90.1, -4.4], [6, 90.9, -4.4]]) add(`stockpot-${n}`, 'steam stockpot, about 30 gal', G, 'D', x, y, [.7, .7, 1], [...ST, 'freshCold'], 'waste', `${T295}; ${LEE}`);
for (const s of [1, -1]) add(`ovens-${s > 0 ? 'p' : 's'}`, 'steam ovens and hot press', G, 'D', 90.55, 2.7 * s, [1.7, 2.6, 1.7], ST, 'waste', `${T295}: ranges of steam ovens, hot closets; ${LEE}`);
add('producer-p', 'clean steam producer', G, 'D', 94.1, 4.6, [.6, .6, 1.6], [...ST, 'freshCold'], 'waste', LEE, 'plumbing stack S38 has a boiler hereabouts');
add('producer-s', 'clean steam producer', G, 'D', 94.1, -6.3, [.6, .6, 1.6], [...ST, 'freshCold'], 'waste', LEE, 'plumbing stack S39');
add('sinks-p', 'two sinks', G, 'D', 86.55, 13.5, [1.9, .7, .9], HC, 'waste', LEE);
add('machines', 'electric triturator, slicer, mincer, whisk, potato peeler, freezer', G, 'D', 87.5, 9.7, [2.4, 1, .85], ['el', 'freshCold'], 'waste', T295, 'Named in the text, not placed on any plan; put on and by the table at x 86.3 to 88.7');
add('veg-sink', 'vegetable sink', 'd-veg', 'D', 82.95, -13.2, [1.4, .7, .9], HC, 'waste', LEE);
for (const x of [86.5, 88.2, 89.2]) add(`scour-${x}`, 'scullery sink, steam boiled', 'd-scour', 'D', x, -13.5, [.9, .7, .9], [...HC, 'steam'], 'waste', LEE);
add('bake-perkins', 'steam-tube oven', 'd-bake', 'D', 78.05, 6.05, [2.7, 1.3, 1.9], ['flue', 'coke'], null, `${T295}: water-tube ovens; "Perkin's" ${LEE}`);
add('bake-tube', 'water-tube oven for Vienna bread', 'd-bake', 'D', 78.05, 4.1, [2.7, 1.4, 1.9], ['flue', 'coke', 'steam'], null, `${T295}; ${LEE}`);
add('bake-range', 'pastry range and oven', 'd-bake', 'D', 80.8, 5.4, [1, 1.6, .9], ['flue', 'coal'], null, LEE);
add('dough', 'electric dough mixer with line shaft', 'd-bakers', 'D', 75.6, 12, [1.4, 1, 1.4], ['el', ...HC], 'waste', `${T295}, p0301; ${LEE}`);
add('prover', 'prover', 'd-bakers', 'D', 80.85, 9.7, [.7, 1.2, 1.9], ['steam'], 'waste', LEE);
add('butcher-sinks', 'two sinks', 'd-butchers', 'D', 71, 13.4, [1.8, .7, .9], HC, 'waste', LEE);
add('butcher-cold', 'four insulated lockers', 'd-butchers', 'D', 73.15, 11.2, [1.1, 4.4, 2], ['brine'], 'waste', LEE);
const P1 = 'd-pantry1-port', P2 = 'd-pantry1-starboard';
add('p1-press-p', 'hot press, bain-marie, carving tops', P1, 'D', 104.8, 6.05, [9.8, .9, 1], ST, 'waste', `${T297}; ${LEE}`);
add('p1-press-s', 'hot press, bain-marie, carving tops', P2, 'D', 105.85, -6.1, [7.7, 1, 1], ST, 'waste', `${T297}; ${LEE}`);
for (const s of [1, -1]) {
  add(`p1-casing-press-${s > 0 ? 'p' : 's'}`, 'hot press against the casing', s > 0 ? P1 : P2, 'D', 100.85, 3.5 * s, [2.9, .8, 1], ST, 'waste', LEE);
  add(`p1-sinks-${s > 0 ? 'p' : 's'}`, 'wash-up sinks along the side', s > 0 ? P1 : P2, 'D', 103, 13.4 * s, [3.6, .7, .9], HC, 'waste', `${T297}; ${LEE}`);
  add(`p1-cold-${s > 0 ? 'p' : 's'}`, 'dresser over cold lockers', s > 0 ? P1 : P2, 'D', s > 0 ? 102.5 : 104.9, 10.85 * s, [5, .8, .95], ['brine'], 'waste', LEE);
}
add('p1-urns', 'silver coffee and milk urns, egg boilers', P1, 'D', 102.8, 0, [.8, 4, 1.5], [...ST, 'freshCold'], 'waste', `${T297}; ${LEE}`);
add('p1-plates', 'electric hot plates', P1, 'D', 104.8, 6.05, [1.2, .6, .1], ['el'], null, `${T297}, p0301`, 'stand on the hot press');
add('p2-press', 'hot press with bain-marie', 'd-pantry2', 'D', 68.1, -.4, [.8, 10.8, 1], ST, 'waste', LEE);
add('p2-sinks', 'sinks', 'd-pantry2', 'D', 73.9, 2.5, [.7, 3, .9], HC, 'waste', LEE);
const B = 'b-restaurant-galley';
add('b-range', 'range, coal', B, 'B', 81.95, .5, [.7, 6.4, .85], ['flue', 'coal'], null, `${T297}; ${LEEB}`);
add('b-grill', 'grill', B, 'B', 81.95, 4.2, [.7, .6, 1.3], ['flue', 'coal'], null, LEEB);
add('b-press', 'hot press', B, 'B', 81.95, 5.55, [.7, 1.7, 1], ST, 'waste', LEEB);
add('b-oven', 'electric oven, confectionery', B, 'B', 80.4, 10.3, [1, .9, 1.6], ['el'], null, LEEB, 'the plan has a confectionery room here, x 79.4 to 82, y 8.2 to 10.9; the model has none');
add('b-conf-sink', 'sink, confectionery', B, 'B', 81.4, 8.7, [.8, .6, .9], HC, 'waste', LEEB);
add('b-pantry-sinks', 'two sinks and copper wash-ups', 'b-restaurant-pantry', 'B', 77.4, 12.9, [2.4, .7, .9], [...HC, 'steam'], 'waste', LEEB);
add('b-pantry-press', 'hot press', 'b-restaurant-pantry', 'B', 78.8, 7.5, [.7, 2, 1], ST, 'waste', LEEB);
add('b-scullery', 'two sinks', 'b-restaurant-scullery', 'B', 81, 13.3, [2, .7, .9], HC, 'waste', LEEB, 'with a slop chute through the side');
add('b-fish', 'fish tank', 'b-restaurant-fish-store', 'B', 86.8, 9.5, [1, .7, .8], ['salt', 'brine'], 'waste', LEEB);
const F = 'f-third-galley';
add('f-range', 'range, coal', F, 'F', 107.8, -12, [1.2, 3.3, .85], ['flue', 'coal'], null, `${T297}; ${LEEF}`);
for (const y of [-8.35, -9.65]) add(`f-oven${y}`, 'oven', F, 'F', 107.8, y, [1.2, 1.1, 1.7], ['flue', 'coal'], null, LEEF, 'steam or coal: not said');
for (const y of [-8.1, -9.8, -10.9, -11.9]) add(`f-boiler${y}`, 'steam boiler, 60 or 80 gal', F, 'F', 112.8, y, [.9, .9, 1.1], [...ST, 'freshCold'], 'waste', LEEF);
add('f-sinks', 'sinks', F, 'F', 110, -13.5, [2.4, .7, .9], HC, 'waste', LEEF);
add('f-potato', 'potato washing sink and peeler', 'f-potato-washing-place', 'F', 104.6, -13.4, [2.2, .8, 1], ['freshCold', 'salt', 'el'], 'waste', `${PV}; ${LEEF}`);
add('f-dough', 'two dough machines', 'f-bakery', 'F', 104, -5.5, [2.2, 1, 1.4], ['el', ...HC], 'waste', LEEF, 'Lee draws no oven here; the text says large bakery');
for (const s of [1, -1]) {
  const q = s > 0 ? 'f-third-class-pantry-port' : 'f-third-class-pantry-starboard', n = s > 0 ? 'p' : 's';
  add(`f-press-${n}`, 'hot press and urns', q, 'F', 116.9, 9.8 * s, [.8, 3.6, 1], [...ST, 'freshCold'], 'waste', LEEF);
  // To starboard the corner by the side is the ash place of Plate V (ship/ways-plan.mjs): one sink, at the forward wall, where the plan data has it.
  if (s > 0) add(`f-sinks-${n}`, 'wash-up sinks', q, 'F', 115.5, 13.4 * s, [3, .7, .9], HC, 'waste', LEEF);
  else add(`f-sinks-${n}`, 'wash-up sink', q, 'F', 117.309, -12.924, [.7, 1.5, .9], HC, 'waste', `Shipbuilder 1911, Plate V: the corner by the side is the ash place; the sink of the plan data at the forward wall. ${LEEF}`);
}
const C = 'c-crew-galley';
add('c-range', 'range, coal', C, 'C', 224.3, 7.4, [.9, 3, .85], ['flue', 'coal'], null, LEEC);
add('c-oven', 'steam oven', C, 'C', 224.3, 5, [.8, .8, 1.6], ST, 'waste', LEEC, 'steam from what pipe is not known');
for (const y of [5.2, 6.4, 7.6]) add(`c-boiler${y}`, 'boiler', C, 'C', 229.2, y, [.9, .9, 1.1], [...ST, 'freshCold'], 'waste', LEEC);
add('c-sink', 'sink', C, 'C', 227, 9.4, [1.6, .7, .9], HC, 'waste', LEEC);
add('e-potato', 'potato washer and sink', 'e-potato-washing-space', 'E', 61.5, 13, [2.4, .8, 1], ['freshCold', 'salt', 'el'], 'waste', 'Shipbuilder 1911, Plate IV E');
add('g-thaw', 'thawing room sink and floor drain', 'g-thawing', 'G', 52, -5.4, [1.4, .7, .9], HC, 'waste, pumped', `${PV} G; Paul Lee G deck`, 'below the water: needs a tank and pump');
add('g-ice', 'ice-making tanks', 'g-ice-making', 'G', 60.5, 6.3, [3, 1.6, 1.2], ['brine', 'freshCold', 'el'], 'waste, pumped', `${PV} G; Shipbuilder 1911 p0258`);
for (const p of plant) if (!rooms.some(r => r.id === p.room)) throw Error('no room ' + p.room);

// ---- lift shafts, inside sizes from the plans
const lift = (id, x0, x1, y0, y1, from, to, head, cwt, status, evidence, note) => { const x = (x0 + x1) / 2, y = (y0 + y1) / 2; return {id, load_cwt: cwt, box: P([x0, y0, deckZ(from, x, y), x1, y1, deckZ(to, x, y) + head]), rise_m: r3(deckZ(to, x, y) - deckZ(from, x, y)), status, evidence, note}; };
const lifts = [
  lift('galley/lift/stores', 64.1, 65.9, 8.4, 9.8, 'orlop', 'D', 3, 10, 'photograph', `${T307}; H on ${PIV}, HOIST on ${PV} G, boxes on E, F and orlop`, 'Text: 33 ft 6 in = 10.21 m. Lattice gate, enamel sign HOIST, push buttons; winding gear with drum, motor and caged resistance on a platform beside the shaft, against the ship\'s side with a round window'),
  lift('galley/lift/restaurant', 83.95, 84.8, 5.8, 6.6, 'D', 'B', 2.5, 3, 'sister', `${T307}; box on ${PIV}; H in C 142 on NARA C; ${LEEB} puts H at x 84.5 to 85`, 'Text: 19 ft 6 in = 5.94 m; cage 1 ft 7 x 2 ft 2 x 2 ft 6'),
  lift('galley/lift/engineers', 83.95, 84.9, 10.7, 11.6, 'E', 'D', 2.2, 3, 'inferred', `H on ${PIV}; box on Plate IV E in the engineers' office, against the pantry`, 'Purpose worked out from place. The text does not list it'),
  lift('galley/lift/officers', 107.75, 108.4, -3, -2.1, 'D', 'boat', 2.4, 3, 'inferred', `${T307}: lift in the officers' pantry; HOIST GEAR on NARA boat, x 106.3 to 107.8, y -3.7 to -1.7; small box on ${PIV}, lettered like a V; H on Lee D, C and A`, 'NARA A, B and C show no box here: the shaft may instead use the starboard V cell, x 106.1 to 107.7')
];

// ---- runs
const BH = {M: 65.017, L: 81.382, K: 102.413, J: 113.386}, DK = ['orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
const runs = [], byId = {}, err = [];
const run = (id, sys, what, path, size, o) => {
  path = path.map(P); const through = [], seg = path.slice(1).map((b, i) => [path[i], b]);
  for (const [a, b] of seg) {
    const at = t => P(a.map((v, k) => v + (b[k] - v) * t));
    for (const [n, x] of Object.entries(BH)) if ((a[0] - x) * (b[0] - x) < 0) { const q = at((x - a[0]) / (b[0] - a[0])); if (q[2] < deckZ(n === 'J' ? 'E' : 'D', q[0], q[1])) through.push({what: `bulkhead ${n}`, at: q, by: 'flanged piece', d: r3(size * 1.35)}); }
    for (const d of DK) { const f = p => p[2] - deckZ(d, p[0], p[1]), u = f(a), v = f(b); if (u * v < 0 && Math.abs(a[2] - b[2]) > .4) through.push({what: `deck ${d}`, at: at(u / (u - v)), by: 'sleeve with coaming, or casing opening', d: r3(size * 1.2)}); }
  }
  const bend = o.bend ?? r3(size * 1.5), len = seg.map(([a, b]) => Math.hypot(...a.map((v, k) => v - b[k])));
  const turn = path.slice(1, -1).map((p, i) => { const u = p.map((v, k) => v - path[i][k]), w = path[i + 2].map((v, k) => v - p[k]), c = u.reduce((s, v, k) => s + v * w[k], 0) / Math.hypot(...u) / Math.hypot(...w); return Math.tan(Math.acos(Math.max(-1, Math.min(1, c))) / 2) * bend; });
  len.forEach((l, i) => { const need = (turn[i - 1] ?? 0) + (turn[i] ?? 0); if (l + 1e-6 < need) err.push(`${id}: leg ${i} is ${l.toFixed(2)}, bends need ${need.toFixed(2)}`); });
  const e = {id, sys, what, path, bend, size, hold: {by: o.by ?? 'hanger', every: o.every ?? 2.4, dir: [0, 0, 1], reach: 1.2}, through, seen: o.seen ?? [], fails: ['cut'], length: r3(len.reduce((a, b) => a + b, 0)), ...Object.fromEntries(Object.entries(o).filter(([k]) => !['bend', 'by', 'every', 'seen'].includes(k)))};
  runs.push(e); byId[id] = e;
};
const BR = 'British report, general page: the galley funnels were led up the fourth funnel';
const FL = {status: 'inferred', to: ['galley/flue/main'], evidence: `${T295}: all flues below the deck; ${BR}`};
const low = (x, y) => up('D', x, y, -.83), lo2 = (x, y) => up('D', x, y, -.83);

// Flues. Main 1.05 as ventilation read it from Fig. 47.
// It hangs .8 lower than the branches and at y -1.9: at y -.5 the girder and the pillars of the engine
// galleries stand in the way. The uptakes stand between beams, drains and cables, tried on the drawn ship.
const xr = 82.1, yr = -.5, xv = 78.4, ym = -1.9, zm = 14.7, x2 = 94.39;
run('galley/flue/main', 'air', 'duct', [[x2, ym, zm], [83.5, ym, zm], [xr, yr, zm], up('D', xr, yr, 1.57), up('D', xv, yr, 1.57), up('boat', xv, yr, 4.5), [75, 0, 51]], 1.05, {bend: .8, from: ['galley/flue/range-2-s'], to: ['open air'], by: 'bracket on the casing', status: 'inferred', evidence: `${FL.evidence}; Plate IV D has a box at x 81 to 82.8, y -2.2 to 1.2; Fig. 47 one pipe of about 1.05 m in a last funnel`, note: 'Runs aft under D inside the engine casing, rises through D just forward of L so that the bulkhead stays whole, enters the turbine casing above D. Lee takes the box for a dresser. The way between galley and funnel is not recorded.'});
for (const [n, x, d] of [[1, 86.5, .5], [2, x2, .36]]) {
  run(`galley/flue/range-${n}-s`, 'air', 'duct', [up('D', x, ym, .2), [x, ym, zm]], d, {...FL, bend: d, from: [`galley/range-${n}`]});
  run(`galley/flue/range-${n}-p`, 'air', 'duct', [up('D', x, 1.8, .2), lo2(x, 1.8), [x, ym, lo2(x, 1.8)[2]]], d, {...FL, bend: d, from: [`galley/range-${n}`], to: [`galley/flue/range-${n}-s`]});
}
run('galley/flue/grills-s', 'air', 'duct', [up('D', 81.75, -5.6, .2), [81.75, -5.6, 15.3], [84.6, -5.6, 15.3], [84.6, ym, 15.3], [84.6, ym, zm]], .35, {...FL, bend: .35, from: ['galley/roaster-s']});
run('galley/flue/grill-s2', 'air', 'duct', [up('D', 81.87, -2.45, .2), [81.87, -2.45, 15.3], [84.6, -2.45, 15.3]] /* clear of girder D/si-1, y -2.87 */, .3, {...FL, bend: .3, from: ['galley/grill-s'], to: ['galley/flue/grills-s']});
run('galley/flue/grills-p', 'air', 'duct', [up('D', 81.88, 6, .2), [81.88, 6, 15.35], [85.3, 6, 15.35], [85.3, ym, 15.35], [85.3, ym, zm]], .35, {...FL, bend: .35, from: ['galley/roaster-p']});
run('galley/flue/grill-p2', 'air', 'duct', [up('D', 81.85, 4.7, .2), [81.85, 4.7, 15.35], [85.3, 4.7, 15.35]], .3, {...FL, bend: .3, from: ['galley/grill-p'], to: ['galley/flue/grills-p']});
// Its foot is where the breeches of the ovens meet (galley-branches-runs.mjs).
run('galley/flue/bake', 'air', 'duct', [[xv, 5.1, 18.47], up('C', xv, 5.1, -.5), up('C', xv, yr, -.5)], .35, {...FL, bend: .35, from: ['galley/flue/bake-perkins', 'galley/flue/bake-tube', 'galley/flue/bake-range'], evidence: `${BR}; the bakehouse stands against the turbine casing on ${PIV}`, note: 'Through the casing wall at the deckhead. Under D it would lie in the signal way (#398).'});
run('galley/flue/restaurant', 'air', 'duct', [up('B', 81.95, -1.6, .2), up('B', 81.95, -1.6, -.48), up('B', xv, -1.6, -.48), up('B', xv, yr, -.48)], .4, {...FL, bend: .4, from: ['galley/b-range', 'galley/b-grill'], evidence: `${BR}; ${LEEB}`, note: 'Below B, because on B two light and air shafts and the spiral stand between the range and the casing.'});

// Steam from the auxiliary mains of machinery (y 8 each side, z 10.1)
const aux = s => `steam/aux-${s > 0 ? 'port' : 'stbd'}`;
for (const s of [1, -1]) {
  const n = s > 0 ? 'p' : 's', y = 6.3 * s, m = mach.find(e => e.id === aux(s)), z = m.path.at(-1)[2], u = (x, q = y) => up('D', x, q, -.38);
  // Up outboard of the receivers, and in only over the heads of the cylinders, clear of their covers
  // as they are lifted (crew/props/engine-steam.md). To starboard past the water mains at x 92.2.
  const X = s > 0 ? 93.6 : 91.5, on = s > 0 ? [[X, 6.75, 15.45]] : [[X, -6.75, 15.2], [93.35, -6.75, 15.45]];
  run(`steam/galley-${n}`, 'steam', 'main', [[X, 8 * s, z], [X, 7.78 * s, z + .5], [X, 7.78 * s, 13.0], [X, 6.75 * s, 13.0], ...on, u(93.6)], .16, {bend: .25, bore: .076, from: [aux(s)], status: 'inferred', evidence: 'fresh/crew/runs/machinery.json, auxiliary main', note: 'Up inside the engine casing, clear of the cylinders. Stop and reducing valve at the foot.'});
  run(`steam/galley-${n}-fwd`, 'steam', 'main', [u(93.6), u(102.41), u(108.6)], .14, {bend: .25, bore: .064, from: [`steam/galley-${n}`], status: 'inferred', evidence: `${T297}; ${LEE}`, note: 'First-class pantry: a riser through D at each hot press.'});
  run(`steam/galley-${n}-aft`, 'steam', 'main', [u(93.6), u(83.4)], .14, {bend: .25, bore: .064, from: [`steam/galley-${n}`], status: 'inferred', evidence: `${T295}; ${LEE}`});
  run(`steam/galley-${n}-block`, 'steam', 'branch', [u(90.55), up('D', 90.55, y, -.13), up('D', 90.55, 2.7 * s, -.13), up('D', 90.55, 2.7 * s, .2)], .1, {bend: .11, bore: .038, from: [`steam/galley-${n}-aft`], to: [`galley/ovens-${n}`], status: 'inferred', evidence: LEE, note: 'Between the beams, over the flue.'});
}
run('steam/galley-2nd', 'steam', 'main', [up('D', 83.4, 6.3, -.38), up('D', 83.4, 5.2, -.38), up('D', 75, 5.2, -.38), up('D', 68.1, 5.2, -.38), up('D', 68.1, 5.2, .2)], .12, {bend: .2, bore: .05, from: ['steam/galley-p-aft'], to: ['galley/p2-press'], status: 'inferred', evidence: LEE, note: 'E passage aft, just outboard of water main M2.'});
run('steam/galley-restaurant', 'steam', 'riser', [up('D', 77.8, 5.2, -.38), up('D', 77.8, 5.2, -.13), up('D', 77.8, 2.65, -.13), up('B', 77.8, 2.65, -.42), up('B', 77.8, 3.6, -.42), up('B', 81.95, 3.6, -.42), up('B', 81.95, 5.55, -.42), up('B', 81.95, 5.55, .2)], .12, {bend: .12, bore: .038, from: ['steam/galley-2nd'], to: ['galley/b-press'], status: 'inferred', evidence: LEEB, note: 'Crosses M2 and the signal way between the beams, over both; the box of #398 is an envelope of the sheer and reaches above D. Up the turbine casing, clear of the electrical trunk at x 76.9 to 77.3 and of the spiral.'});
{ const m = mach.find(e => e.id === 'steam/aux-stbd').path, [a, b] = [m[1], m[2]], x = 108.6, z = a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]);
  run('steam/galley-third', 'steam', 'main', [[x, a[1], z], [x, -9.8, z], up('F', x, -9.8, -.38), up('F', 112.8, -9.8, -.38), up('F', 112.8, -9.8, .2)], .14, {bend: .22, bore: .064, from: ['steam/aux-stbd'], to: ['galley/f-boiler-9.8'], status: 'inferred', evidence: `${T297}; ${LEEF}`, note: 'Close to the stokehold air duct of room 1: ventilation to say if it clears. On to both pantries through J under F.'}); }
// Condensed steam back to the surface heater
const hx = mach.find(e => e.id === 'fresh/surface-heater').at, ur = (x, y) => up('D', x, y, -.62);
run('steam/galley-return', 'steam', 'main', [ur(83.4, -6), ur(98, -6), ur(100.95, -6), [100.95, -6, hx[2]] /* clear of the forward cylinder by .2 */, hx], .09, {bend: .15, bore: .05, from: ['galley/stockpot-2', 'galley/ovens-s'], to: ['fresh/surface-heater'], status: 'inferred', evidence: 'Shipbuilder 1911 p0252 for the heater; way worked out', note: 'Exhaust and drains by steam traps. Port side joins by a cross pipe at x 92.'});
run('steam/galley-return-p', 'steam', 'branch', [ur(84.3, 5.7), ur(92, 5.7), up('D', 92, 5.7, -.13), up('D', 92, -6, -.13), ur(92, -6)], .08, {bend: .1, bore: .038, from: ['galley/stockpot-1', 'galley/ovens-p'], to: ['steam/galley-return'], status: 'inferred', evidence: 'way worked out'});
// Brine, open return: flow and return from the evaporators to the chambers
for (const [n, dy, k] of [['flow', 0, 1], ['return', .3, -1]]) {
  const y = 10.2 + dy, x = 63.55 - dy, q = 4 + dy, zl = (X, Y) => up('G', X, Y, -.5);
  run(`salt/brine-${n}`, 'salt', 'main', [zl(84, y), zl(74, y), zl(x, y), up('F', x, y, -.4), up('F', x, q, -.4), up('F', 54, q, -.4), up('F', 45.6, q, -.4)], .2, {bend: .3, bore: .076, from: [n === 'flow' ? 'galley/brine-pumps' : 'galley/chambers'], to: [n === 'flow' ? 'galley/chambers' : 'galley/brine-tanks'], status: 'inferred', evidence: 'Shipbuilder 1911 p0258: three brine pumps, return tanks on G, a flow and a return for every circuit, galvanized', note: 'A bundle drawn as one size. Lagged. Inside the chambers grids on walls and ceiling, circuits interlaced.'});
}

// ---- checks: links on a centreline, and boxes other roles have reserved
const seg = (p, a, b) => { const d = b.map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / d.reduce((s, v) => s + v * v, 0))); return Math.hypot(...p.map((v, k) => v - a[k] - d[k] * t)); };
const dist = (p, e) => Math.min(...e.path.slice(1).map((b, i) => seg(p, e.path[i], b)), ...(e.at ? [Math.hypot(...p.map((v, k) => v - e.at[k]))] : []));
for (const e of runs) for (const [k, end] of [['from', e.path[0]], ['to', e.path.at(-1)]]) for (const id of e[k] ?? []) {
  const o = byId[id] ?? mach.find(m => m.id === id); if (!o) continue;
  const d = o.path ? dist(end, o) : Math.hypot(...end.map((v, i) => v - o.at[i])); const back = byId[id] && k === 'from' ? Math.min(d, dist(o.path.at(-1), e)) : d;
  if (back > .011) err.push(`${e.id} ${k} ${id}: ${back.toFixed(3)} m apart`);
}
const KEEP = {'#121 spiral': [79.95, 1.45, 16.4, 81.32, 2.82, 30.1], '#474 trunk port': [76.9, 1.65, 13.15, 77.3, 2.4, 30.5], '#475 trunk starboard': [76.9, -2.4, 13.15, 77.3, -1.65, 30.5], 'light shafts A, B': [79.72, -2.5, 22.45, 81.43, .9, 28], '#175 light and air': [85.15, -2.25, 19.4, 86.15, 2.25, 31], '#214 contact heater': [100.4, -1.5, 16, 102.4, 1.6, 19.7], '#235 water M2': [72, 4.03, 15.84, 81, 4.43, 16.142], '#236 water M3': [80.8, 8.6, 13.055, 92.8, 9, 13.348], '#396 signal way': [80.3, 6.95, 15.5, 105.2, 7.65, 16.2], '#397 telegraph drops': [98.8, -1.9, 4.5, 100, 1.9, 16.2], '#398 signal way aft': [20.7, 3.15, 15.6, 80.9, 3.75, 16.6], '#353 trunk low port': [64.09, 4.5, 8.4, 64.41, 5, 16.3], '#262 pipe rise': [107.75, -3.02, 16, 108.63, -2.2, 28.2], 'stores lift': lifts[0].box, 'restaurant lift': lifts[1].box};
const clash = [];
const near = (p, b, r) => Math.hypot(...[0, 1, 2].map(k => Math.max(b[k] - p[k], 0, p[k] - b[k + 3]))) < r - .005;
for (const e of [...runs]) for (const [n, b] of Object.entries(KEEP)) for (let i = 1, hit = false; i < e.path.length && !hit; i++) for (let t = 0; t <= 1; t += .01) if (near(e.path[i - 1].map((v, k) => v + (e.path[i][k] - v) * t), b, e.size / 2)) { clash.push(`${e.id} meets ${n}`); hit = true; break; }
for (const l of lifts) for (const [n, b] of Object.entries(KEEP)) if (b !== l.box && [0, 1, 2].every(k => l.box[k] < b[k + 3] - .005 && b[k] < l.box[k + 3] - .005)) clash.push(`${l.id} meets ${n}`);
for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) {
  const [a, b] = [runs[i], runs[j]]; if ([...(a.from ?? []), ...(a.to ?? [])].includes(b.id) || [...(b.from ?? []), ...(b.to ?? [])].includes(a.id)) continue;
  if ((a.to ?? []).some(t => byId[t] && (b.to ?? []).includes(t)) || (a.from ?? []).some(t => byId[t] && (b.from ?? []).includes(t))) continue;   // both joined to one main, meeting there
  let m = 9; for (let k = 1; k < a.path.length; k++) for (let t = 0; t <= 1; t += .01) m = Math.min(m, dist(a.path[k - 1].map((v, q) => v + (a.path[k][q] - v) * t), b));
  if (m < (a.size + b.size) / 2) clash.push(`${a.id} meets ${b.id}: ${m.toFixed(2)} m between centres`);
}
const count = {}; for (const p of plant) for (const n of [...p.needs, ...(p.drain ? ['drain'] : [])]) count[n] = (count[n] ?? 0) + 1;
writeFileSync(R + 'crew/runs/galleys.json', JSON.stringify({role: 'galleys', about: 'Made by fresh/crew/tools/galleys-runs.mjs; do not edit. plant: at = centre of the foot, size = along x, along y, high. needs: flue, coal, coke, steam, exhaust, freshHot, freshCold, salt, brine, el. Places scaled from plans to about .3 m; all inferred for Titanic.', count, clash, lifts, plant, runs}, null, 1));
console.log(`${plant.length} plant, ${lifts.length} lifts, ${runs.length} runs, ${runs.reduce((s, e) => s + e.length, 0).toFixed(0)} m`, count);
console.log('errors', err.length, err.join('\n')); console.log('clashes', clash.length, clash.join('\n'));
for (const l of lifts) console.log(l.id, l.box.join(' '), 'rise', l.rise_m);
const m = byId['galley/flue/main']; console.log('main flue', JSON.stringify(m.path), JSON.stringify(m.through.map(t => [t.what, t.at])));
