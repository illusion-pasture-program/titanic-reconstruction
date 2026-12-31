// Lays the bilge and ballast pipes, tests them, and with `write` saves fresh/crew/runs/plumbing-pumps.json
//   node fresh/crew/tools/plumbing-pumps-runs.mjs [write]
// Heights come from the plan data, so the runs move with the decks (#184).
// Plate VI is measured in boiler rooms 1 and 2 only. Rooms 3 to 6 repeat room 2.
import fs from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {held} from './held-courses.mjs';
import {pitOf, PLATES} from '../../ship/rooms/machinery-ash.mjs';
import {jointsOf} from '../../ship/props/ash-ejector.mjs';
const R = 'fresh/';
const {half} = await import('file:///' + R + 'ship/sheets.mjs');
const {deckZ, plan} = await import('file:///' + R + 'ship/plan.mjs');
const {auxOf, mouths} = await import('file:///' + R + 'ship/auxplan.mjs'); // the auxiliary pumps of Plate VIII and the joints of each
const M = plan.machinery;
const PUMP = 'BOTReport/botRepPumping.php', MACH = 'BOTReport/botRepMach.php', VI = 'Shipbuilder 1911, Plate VI', VIII = 'Shipbuilder 1911, Plate VIII', WIL = 'British inquiry, Wilding q20465-20472, 20682-20685';
const BH = {P: 10.973, O: 28.346, N: 44.806, M: 65.017, L: 81.382, K: 102.413, J: 113.386, H: 131.674, G: 149.047, F: 166.421, E: 183.794, D: 200.254, C: 215.798, B: 231.343, A: 245.059};
const C = {2: 121.971, 3: 140.675, 4: 157.799, 5: 175.201, 6: 191.749}, AFT = {2: 'J', 3: 'H', 4: 'G', 5: 'F', 6: 'E'}, FWD = {2: 'H', 3: 'G', 4: 'F', 5: 'E', 6: 'D'};
const IN = .0254, r3 = v => +v.toFixed(3), P = p => p.map(r3), tt = (x, y = 0) => deckZ('tankTop', x, y);
const OUT = {10: .305, 8: .245, 6: .195, 5: .165, 4.5: .14, 4: .13, 3.5: .109, 3: .096, 18: .5}; // outside; 10, 5 and 3 in measured on Plate VI
const fl = d => r3(d < .2 ? d + .085 : d + .089);
const all = [];
const thing = (id, sys, what, at, o) => all.push({id, sys, what, at: P(at), fails: ['cut'], ...o, ...(o.joints ? {joints: Object.fromEntries(Object.entries(o.joints).map(([k, v]) => [k, P(v)]))} : {})});
const run = (id, sys, what, path, inch, o = {}) => {
  const size = o.size ?? OUT[inch], through = []; path = path.map(P).filter((p, i, a) => !i || p.some((v, k) => Math.abs(v - a[i - 1][k]) > 1e-6));
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i], path[i + 1]], at = t => P(a.map((v, k) => v + (b[k] - v) * t)), cut = (f, what, by) => { const u = f(a), v = f(b); if (u * v < 0) through.push({what, at: at(u / (u - v)), by, d: fl(size)}); };
    for (const [n, x] of Object.entries(BH)) cut(p => p[0] - x, 'bulkhead ' + n, sys === 'signal' ? 'gland' : 'flanged piece, stop valve beside it');
    cut(p => p[2] - tt(p[0], p[1]), 'tank top', 'flanged piece');
    if (o.wing) for (const s of [-1, 1]) cut(p => p[1] - s * 9.144, 'side division of the double bottom', 'flanged piece');
    for (const d of ['orlop', 'G', 'F', 'E', 'D']) if (Math.max(a[2], b[2]) > 5) cut(p => p[2] - deckZ(d, p[0], p[1]), 'deck ' + d, sys === 'signal' ? 'gland' : 'sleeve, to be checked');
    if (Math.min(a[0], b[0]) > 200.3 && Math.max(a[0], b[0]) < 229.6) for (const s of [-1, 1]) cut(p => p[1] - s * 1.35, 'wall of the firemen\u2019s passage', 'flanged piece');
  }
  const {wing, ...rest} = o;
  all.push({id, sys, what, path, bend: r3(o.bend ?? (sys === 'signal' ? 0 : size * 1)), size, bore: r3(o.bore ?? inch * IN), flange: sys === 'signal' ? undefined : {d: fl(size), every: 3.6, thick: .05}, hold: {by: o.by ?? 'chair on the tank top', every: 2.4, dir: o.dir ?? [0, 0, -1], reach: .6}, through, seen: o.seen ?? [], fails: ['cut'], ...Object.fromEntries(Object.entries(rest).filter(([k]) => !['bend', 'by', 'dir', 'seen', 'size', 'bore'].includes(k)))});
};
const INF = {status: 'inferred'}, mid = x => 128.931 + .9144 * (Math.floor((x - 128.931) / .9144) + .5);
const count = {}; // suctions by room and bore, summed against the report
const suction = (room, inch, id, path, o = {}) => { // path from the strum box to the main
  ((count[room] ??= {})[inch] ??= 0); count[room][inch]++;
  run('bilge/suction/' + id, 'bilge', 'suction', path, inch, {evidence: `${PUMP}: number and bore; ${WIL}: each branch has a valve and ends in a strum box`, status: 'inferred', note: 'Number and bore measured. Place and way inferred.', from: ['bilge/strum/' + id], ...o});
  thing('bilge/strum/' + id, 'bilge', 'strum box', path[0], {from: ['sea'], evidence: WIL, status: 'inferred', note: 'Source is the water that comes in. Box .35 x .33 x .5 drawn at the forward bunkers on Plate VI.'});
};

// ---- the ballast main, 10 in. Built forward to aft; water may flow either way.
const zb = 1.92, zl = 2.19, main = [], bil = [], fw = [], ash = {};
const zK = 2.275;
main.push([228.4, .98, 1.95], [199.2, .98, 1.95], [197.4, 0, zb]);
{ const c = C[6]; main.push([c - 3.2, 0, zb], [c - 4.77, -2.38, zb]); }
for (const r of [5, 4, 3, 2]) { const c = C[r]; main.push([c + 5.03, -2.38, zb], [c + 4.08, -1.8, zb], [c + 4.08, 2, zb], [c + 2.83, 2.62, zb], [c - 2.47, 2.62, zb], [c - 3.37, 1.3, zb], [c - 3.97, -1, zb], [c - 4.77, -2.36, zb]); }
// Aft of K between the beds of the two engines, then between the thrust blocks and under the turbine: the makers' drawings leave room nowhere else.
main.push([109.8, -2.36, zb], [108.5, -2.31, zb], [107.4, -2.71, zb], [105.6, -2.71, zb], [104.8, -1.9, 1.95], [104.4, -1.9, 1.98], [103.5, -1.135, 2.09], [102.6, -1.135, 2.225], [99, -1.2, 2.225], [98.4, -1.2, 2.85], [97.4, 1.2, 2.85], [96.8, 1.2, 2.225], [81.3, 1.2, 2.225], [80.9, 1.2, 2.17], [79, 3.2, zb], [68.6, 3.2, zb], [67.5, 2.3, zb], [66.2, 2.3, zb], [65, 1.09, zb], [47, 1.09, zb], [45.4, 3.42, zb], [44.3, 3.42, zb], [40.5, 2.5, zb]);
run('bilge/ballast-main', 'bilge', 'main', main, 10, {from: ['bilge/tank/1-port', 'bilge/tank/2-port', 'bilge/tank/3-port', 'bilge/tank/4-stbd', 'bilge/tank/5-stbd'].slice(1), evidence: `${MACH}: a 10 in main fore and aft with a connection to each tank; ${VI}: line, height and flanges in rooms 1 and 2`, status: 'inferred', note: 'x 102.4 to 131.7 measured on the class plate (sister). The rest inferred: rooms 3 to 5 repeat room 2, room 6 takes the gap on the centre line, forward it lies in the firemen\u2019s passage.'});

// ---- the bilge main: single from room 5 to room 2, double forward and aft of that.
const port6 = [], c6 = C[6];
bil.push([229.2, -1.08, 1.92], [199.4, -1.08, 1.92], [197.2, -5.15, 1.92], [c6 - 3.3, -5.15, 1.92], [c6 - 5.2, -3.4, 1.92]);
port6.push([229.2, 1.08, 2.36], [199.6, 1.08, 2.36], [198.9, 2.3, 1.92], [197, 5.31, 1.92], [c6 - 3.3, 5.31, 1.92], [c6 - 5.1, 3.6, 1.92], [c6 - 5.1, 3.6, 2.25], [c6 - 5.1, -2.8, 2.25] /* clear of the flanges of the ballast main */, [c6 - 5.1, -3.4 - .1 * 1.75 / 1.9, 1.92]);
for (const r of [5, 4, 3, 2]) { const c = C[r]; bil.push([c + 5.2, -3.4, 1.92], [c + 3.6, -2.41, 1.92], [c - 3.9, -2.41, 1.92], [c - 5.2, -3.4, 1.92]); }
const zr = x => tt(x) + .2, aftA = [[110.6, -3.4, 1.92], [110.6, -2.9, 2.17], [110.6, 2.4, 2.17], [110.6, 2.78, zr(110)], [107, 2.78, zr(107)], [105.4, 2.78, 1.88], [103.8, 1.26, 2.01], [102.6, 1.26, 2.105], [100.1, 1.26, 2.105], [97.5, -1.21, 2.105], [81.3, -1.21, 2.105], [80.9, -1.21, 2.06], [79.3, -2.75, 1.82], [68.9, -2.75, 1.82], [67.6, -2.5, 1.84], [66.4, -2.5, 1.84], [64.75, -.85, 1.82], [46.7, -.85, 1.82], [45.4, -3.42, 1.82], [44.3, -3.42, 1.82], [31, -1.55, 1.82], [30.2, -1.35, 3.9], [27.6, -1.2, 3.9]];
const aftB = [[110.0, -3.4, 1.92], [110.0, -2.9, 2.17], [110.0, 1.48, 2.17], [110.0, 1.9, zr(110)], [107, 1.9, zr(107)], [104.9, 1.9, 1.91], [103.9, 1.01, 2.0], [102.6, 1.01, 2.105], [100.4, 1.01, 2.105], [97.9, -1.47, 2.105], [81.6, -1.47, 2.1], [81.6, -9.32, 2.1], [80.95, -9.32, 2.06], [79.6, -9.32, 1.82], [66.7, -9.32, 1.82], [66.7, -3.17, 1.82], [64.8, -1.27, 1.82], [47.3, -1.27, 1.82], [45.4, -4.18, 1.82], [43.8, -3.95, 2.12], [31.4, -1.546, 2.12], [30.8, -1.46, 4.2], [27.6, -1.2, 4.2]];
bil.push([110.0, -3.4, 1.92]);
const BN = 'The report gives two systems of 10 in mains; Plate VI draws this second pipe .165 outside, which is 5 in. Bore unresolved, 5 in laid. ';
run('bilge/main', 'bilge', 'main', bil, 5, {from: ['bilge/suction/hold1-stbd'], evidence: `${PUMP}; ${MACH}: single between rooms 5 and 1; ${VI}`, status: 'unresolved', note: BN + 'Line in room 2 measured (sister), forward of H inferred. The starboard one of the two lines in room 6 and the passage.'});
run('bilge/main-fwd-port', 'bilge', 'main', port6, 5, {from: ['bilge/suction/hold1-port'], to: ['bilge/main'], evidence: `${MACH}: a double line of bilge main forward of No. 5`, status: 'unresolved', note: BN + 'Way inferred.'});
run('bilge/main-aft-a', 'bilge', 'main', aftA, 5, {from: ['bilge/main'], evidence: `${MACH}: a double line aft of No. 1`, status: 'unresolved', note: BN + 'Way inferred.'});
run('bilge/main-aft-b', 'bilge', 'main', aftB, 5, {from: ['bilge/main'], evidence: `${MACH}: a double line aft of No. 1`, status: 'unresolved', note: BN + 'Way inferred.'});

// ---- 4 in line of the six fresh-water tanks
{
  const f = [[230.0, -.95, 2.3], [229.4, -1.08, 2.3], [199.6, -1.08, 2.3], [198.0, -5.5, 2.3], [197.4, -5.5, 1.92], [c6 - 3.3, -5.5, 1.92], [c6 - 5.2, -3.95, 1.92]];
  for (const r of [5, 4, 3, 2]) { const c = C[r]; f.push([c + 4.9, -3.95, 1.92], [c + 3.5, -2.93, 1.92], [c - 3.3, -2.93, 1.92], [c - 4.6, -3.95, 1.92]); }
  f.push([109.2, -3.95, 1.92], [109.2, -3.95, 2.19], [109.2, 2.6, 2.19], [107, 2.6, zr(107) + .22], [105.4, 2.6, 2.14], [103.1, .38, 2.24], [102.6, .38, 2.31], [99.4, .38, 2.32], [98, -.98, 2.32], [81.6, -.98, 2.36], [81.6, -8.86, 2.36]);
  run('fresh/tank-suction-fwd', 'fresh', 'main', f, 4, {from: ['fresh/tank/1'], to: ['fresh/tank-suction-chest'], evidence: 'British inquiry, Wilding q20472: 4 in suctions to the fresh-water pumps', status: 'inferred', note: 'Bore measured, way inferred. Laid so that plumbing-fresh meets a pipe already clear of these.'});
  thing('fresh/tank-suction-chest', 'fresh', 'valve chest', [81.6, -8.86, 2.36], {from: ['fresh/tank-suction-fwd', 'fresh/tank-suction-aft'], evidence: WIL, status: 'inferred', note: 'The two lines meet here.'});
  run('fresh/pump-suction', 'fresh', 'branch', [[81.6, -8.86, 2.36], [98.2, -8.86, 2.36]], 4, {from: ['fresh/tank-suction-chest'], evidence: `${VIII}: three small pumps at x 95.7, 96.7, 97.6, y -9.1`, status: 'inferred', note: 'Under the plates past the three pumps. Way inferred.'});
  // The pump of the drinking water is in the list of plumbing-fresh.
  for (const [id, branch] of [['fresh/drink/pump', 'fresh/pump-in-drink'], ['fresh/pumps', 'fresh/pump-in-1'], ['fresh/pump-2', 'fresh/pump-in-2']]) {
    const {x, y, z, label} = auxOf(id), {in: a, out} = mouths(id), xr = a[0] + .12;
    run(branch, 'fresh', 'branch', [[xr, -8.86, 2.36], [xr, a[1], 2.36], [xr, a[1], a[2]], a], 3, {size: .08, bore: .063, from: ['fresh/pump-suction'], to: [id], by: 'floor', evidence: VIII, status: 'inferred', note: 'Way inferred.'});
    if (id === 'fresh/drink/pump') continue;
    const xo = out[0] - .12; run(branch.replace('-in-', '-out-'), 'fresh', 'branch', [out, [xo, out[1], out[2]], [xo, out[1], 3.1], [xo, -8.55, 3.1]], 3, {size: .08, bore: .063, from: [id], by: 'floor', evidence: VIII, status: 'inferred', note: 'Way inferred.'});
    thing(id, 'fresh', 'pump', [x, y, z + .6], {from: [branch], joints: {in: a, out}, part: 'machinery-er-pumps', evidence: `${VIII}; Shipbuilder 1911 p0255: three Weir fresh-water pumps, 5,100 gallons an hour`, status: 'inferred', note: `${label}. Pump and place on the plate, its duty inferred.`});
  }
  run('fresh/pump-delivery', 'fresh', 'branch', [[96.08, -8.55, 3.1], [97.48, -8.55, 3.1]], 4, {from: ['fresh/pump-out-1', 'fresh/pump-out-2'], by: 'floor', evidence: VIII, status: 'inferred', note: 'Joins both pumps to the riser. Way inferred.'});
  run('fresh/tank-suction-aft', 'fresh', 'main', [[25.0, -.98, 4.5], [27.6, -1.2, 4.5], [31.3, -1.53, 4.5], [31.9, -1.606, 2.4], [44.2, -2.66, 2.4], [44.9, -2.66, 2.4], [45.4, -2.66, 2.14], [46.6, -1.06, 2.08], [64.8, -1.06, 2.08], [66.7, -2.96, 2.08], [66.7, -9.32, 2.08], [79.6, -9.32, 2.08], [80.95, -9.32, 2.33], [81.6, -9.32, 2.36], [81.6, -8.86, 2.36]], 4, {from: ['fresh/tank/6'], to: ['fresh/tank-suction-chest'], evidence: 'British inquiry, Wilding q20472', status: 'inferred', note: 'Bore measured, way inferred.'});
}

// ---- boiler rooms
const along = (path, x) => { for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], u = (x - a[0]) / (b[0] - a[0]); if (Math.abs(b[0] - a[0]) > .05 && u >= 0 && u <= 1) return a.map((v, k) => v + (b[k] - v) * u); } };
const POT = {2: 250, 3: 250, 5: 250, 4: 150, 6: 150};
for (const r of [2, 3, 4, 5, 6]) {
  const c = C[r], xb = BH[AFT[r]], own = POT[r] === 250, big = r === 6 || r === 4 ? 4.5 : 5, SIS = r === 2 ? 'sister' : 'inferred', as = r === 2 ? '' : ' Room 2 repeated.';
  const pump = `bilge/pump-${r}`, jx = xb + .97;
  thing(pump, 'bilge', 'pump', [xb + .72, -.25, 3.4], {from: [`bilge/pump-${r}-main`, `bilge/pump-${r}-bilge`, `bilge/suction/${r}-direct`, `salt/sea-${r}`].filter(i => own || i !== `bilge/pump-${r}-main`), needs: ['steam/pump-' + r], rate: POT[r], joints: {main: [jx, -.7, 3], bilge: [jx, -.7, 3.5], direct: [jx, -.4, 3.05], sea: [jx, .3, 2.45], out: [xb + .5, .35, 4.3], steam: [xb + .5, -.25, 4.55]}, part: `pumps/room-${r}`, evidence: `${VI}: upright duplex pump in the pump room; ${MACH}; ${WIL}`, status: SIS, note: (own ? 'Ballast and bilge pump, 250 tons an hour. The report puts three in boiler rooms; rooms 5, 3 and 2 follow from Wilding on rooms 3 and 4 and from the 5 in suctions.' : 'Ash ejector pump, about 150 tons an hour, connected to the bilges.') + as + ' Joints inferred. Steam line is machinery\u2019s: not laid.'});
  if (own) run(`bilge/pump-${r}-main`, 'bilge', 'branch', [along(main, xb + 2), [xb + 2, -1.6, zb], [xb + 2, -1.6, 3], [jx, -1.6, 3], [jx, -.7, 3]], 8, {from: ['bilge/ballast-main'], to: [pump], seen: [[1, 4]], evidence: `${VI}: strainer and two-valve chest at (115.4, -1.75), joined to the main at y -2.2`, status: SIS, note: 'Bore inferred.' + as});
  run(`bilge/pump-${r}-bilge`, 'bilge', 'branch', [[xb + 1.45, -3.4, 1.92], [xb + 1.45, -2.9, 2.17], [xb + 1.45, -1.95, 2.17], [xb + 1.45, -1.95, 3.5], [jx, -1.95, 3.5], [jx, -.7, 3.5]], 5, {from: ['bilge/main'], to: [pump], seen: [[1.7, 5]], evidence: `${MACH}: a direct bilge suction and a connection to the main bilge pipe`, status: 'inferred', note: 'Way inferred.'});
  suction(r, big, `${r}-direct`, [[c - 4.5, -.4, tt(c) + .09], [c - 4.5, -.4, zb], [xb + 1.6, -.4, zb], [xb + 1.6, -.4, 3.05], [jx, -.4, 3.05]], {to: [pump], note: 'Number and bore measured. That the large one is the pump\u2019s own direct suction is inferred.'});
  // sea
  const xs = c - 5.32, zs = y => tt(xs, y) + .3, hs = half(xs, zs(13)) - .32;
  run(`salt/sea-${r}`, 'salt', 'branch', [[xs, hs, zs(hs)], [xs, 9.3, zs(9.3)], [xs, 8.6, zb], [xs, .3, zb], [xb + 1.6, .3, zb], [xb + 1.6, .3, 2.45], [jx, .3, 2.45]], 8, {from: ['sea'], to: [pump], outlet: 'sea valve on the shell', evidence: `${VI}: pipe .22 to .25 across from a sea valve at (117.35, 13.8)`, status: SIS, note: 'Ends of the plate moved .2 to fit the pump. Through the chest it also fills the tanks.' + as});
  // delivery overboard, under the deep load line
  { const x = xb + .5, xo = mid(xb + 1.4), z = 9.7, h = half(xo, z); run(`bilge/overboard-${r}`, 'bilge', 'branch', [[x, .35, 4.3], [x, .35, 6.9], [xo, .35, 6.9], [xo, h - .75, 6.9], [xo, h - .75, z], [xo, h - .1, z]], own ? 8 : 5, {from: [pump], to: ['sea'], outlet: 'discharge valve on the shell, port', by: 'bulkhead', dir: [-1, 0, 0], evidence: `${MACH}: pump discharges stood below the deep load line and above the light line`, status: 'inferred', note: 'Side and place inferred.'}); }
  // ash ejector pressure main
  const xa = c - 4.87, xe = r === 4 ? c + 5.75 : c - 5.87;
  run(`salt/ash-stem-${r}`, 'salt', 'branch', [[xb + 1.2, -1.1, 2.75], [xb + 1.2, -1.1, zb], [xa, -1.1, zb], [xa, -1.1, 2.2]], 3, {size: .11, from: [`salt/ash-chest-${r}`], evidence: `${VI}: three-valve chest at (114.6, -1.1)`, status: SIS, note: 'Height inferred.' + as});
  thing(`salt/ash-chest-${r}`, 'salt', 'valve chest', [xb + 1.2, -1.1, 2.75], {from: [own ? `salt/ash-out-${r}` : `bilge/pump-${r}-ash`], evidence: VI, status: SIS, note: 'Delivers at 150 lb to the ejectors.'});
  if (own) { thing(`salt/ash-pump-${r}`, 'salt', 'pump', [xb + 1.4, .75, 3.2], {from: [`salt/sea-${r}-ash`], joints: {in: [xb + 1.6, .6, 2.9], out: [xb + 1.2, .6, 2.75]}, evidence: `${MACH}: one in each large boiler room; Wilding q20683: two pumps in room 3`, status: 'inferred', note: 'Not told apart on Plate VI. Not on the bilge main in this room.'}); run(`salt/sea-${r}-ash`, 'salt', 'branch', [[xb + 1.6, .3, 2.2], [xb + 1.6, .6, 2.2], [xb + 1.6, .6, 2.9]], 5, {from: [`salt/sea-${r}`], to: [`salt/ash-pump-${r}`], evidence: MACH, status: 'inferred'}); }
  if (own) run(`salt/ash-out-${r}`, 'salt', 'branch', [[xb + 1.2, .6, 2.75], [xb + 1.2, -1.1, 2.75]], 3, {size: .11, from: [`salt/ash-pump-${r}`], to: [`salt/ash-chest-${r}`], evidence: VI, status: 'inferred'});
  else run(`bilge/pump-${r}-ash`, 'salt', 'branch', [[xb + .5, .35, 4.3], [xb + 1.2, .35, 4.3], [xb + 1.2, -1.1, 4.3], [xb + 1.2, -1.1, 2.75]], 3, {size: .11, from: [pump], to: [`salt/ash-chest-${r}`], evidence: MACH, status: 'inferred'});
  // The ejector stands in the recess of its bunker (ship/rooms/machinery-ash.mjs, Plates V and VI); its
  // water comes up through the plates inboard of it and goes in at the inner end.
  const ej = s => { const p = pitOf(r, s), [x, yin, z] = p.inlet('flange'); return {x, y: p.y, z, yin, yup: p.inlet('bend')[1], out: jointsOf({lean: p.lean, jut: p.jut, hand: p.f * p.q}).out.map((v, k) => k < 2 ? [p.x, p.y][k] + p.f * v : PLATES + v)}; };
  for (const s of [1, -1]) run(`salt/ash-${r}-${s > 0 ? 'port' : 'stbd'}`, 'salt', 'branch', (e => [...(r === 4 ? [[c + 4.45, -3.05, 2.2], [c + 4.45, e.yup, 2.2]] : [[xa, -1.1, 2.2], ...(r === 2 && s > 0 ? [[xa, 6.15, 2.2], [e.x, 6.15, 2.2]] /* round the end of the suction 2-aft-port, which lies at the same height as far as y 5.9 */ : [[xa, e.yup, 2.2]])]), [e.x, e.yup, 2.2], [e.x, e.yup, e.z], [e.x, e.yin, e.z]])(ej(s)), 3, {size: .11, from: [r === 4 ? 'salt/ash-main-4' : `salt/ash-stem-${r}`], to: ['salt/ejector-' + r + (s > 0 ? '-port' : '-stbd')], evidence: `${VI}: .11 outside, to valves at (116.1, 6.6) each side`, status: SIS, note: r === 4 ? 'The ejectors of room 4 stand at its forward bunker.' : as.trim()});
  for (const s of [1, -1]) thing('salt/ejector-' + r + (s > 0 ? '-port' : '-stbd'), 'salt', 'ejector', (e => [e.x, e.y, e.z])(ej(s)), {joints: (e => ({in: [e.x, e.yin, e.z], out: e.out}))(ej(s)), from: [`salt/ash-${r}-${s > 0 ? 'port' : 'stbd'}`], evidence: VI, status: SIS, part: 'machinery'});
  if (r < 6) { const n = r + 1, cn = C[n]; run(`salt/ash-main-${r}`, 'salt', 'main', [...(r === 4 ? [[xa, -1.1, 2.2]] : []), [xa, -3.2, 2.2], [c - 3.3, -2.69, 2.2], [c + 3.5, -2.69, 2.2], [c + 4.45, -3.05, 2.2], [c + 5.2, -3.33, 2.2], [cn - 4.87, -3.2, 2.2]], 3, {size: .11, from: [r === 4 ? 'salt/ash-stem-4' : `salt/ash-${r}-stbd`], to: [n === 4 ? 'salt/ash-main-4' : `salt/ash-${n}-stbd`], evidence: `${VI}: goes on forward through H`, status: SIS, note: 'Lets one ash pump serve the next room.' + as}); }
  // cross connection of the two mains
  if (r < 6) run(`bilge/cross-${r}`, 'bilge', 'branch', [[c - 4.77, r === 2 ? -2.36 : -2.36, zb], [c - 4.77, -3.4 + .43 * .99 / 1.3, 1.92]], 5, {from: ['bilge/ballast-main', 'bilge/main'], evidence: `${PUMP}: two systems with cross connections; ${VI}: branch piece at (117.35, -2.36)`, status: SIS, note: 'Shut valve, worked by a rod from E deck.'});
  else run('bilge/cross-6', 'bilge', 'branch', [[c - 4.84, -2.38, zb], [c - 4.84, -3.4 - .36 * 1.75 / 1.9, 1.92]], 5, {from: ['bilge/ballast-main', 'bilge/main'], evidence: PUMP, status: 'inferred', note: 'Shut valve, worked by a rod from E deck.'});
  // bilge suctions
  const up = (x, s, y) => s > 0 ? [[x, y, tt(x, y) + .09], [x, y, zl], [x, -2.9, zl], [x, -2.9, 1.92], [x, -3.4, 1.92]] : [[x, -y, tt(x, -y) + .09], [x, -y, zl], [x, -3.69, zl], [x, -3.69, 1.92], [x, -3.4, 1.92]];
  suction(r, 3.5, `${r}-aft-port`, up(c - 5.62, 1, 5.9), {to: ['bilge/main']});
  suction(r, 3.5, `${r}-aft-stbd`, up(c - 5.78, -1, 5.9), {to: ['bilge/main']});
  if (r === 6) {
    suction(r, 3.5, '6-fwd-centre', [[196.4, -.8, tt(196.4) + .09], [196.4, -.8, zl], [196.4, -5.15, zl], [196.4, -5.15, 1.92]], {to: ['bilge/main']});
    suction(r, 3, '6-fwd-port', [[196.2, 8.2, tt(196.2, 8.2) + .09], [196.2, 8.2, zl], [196.2, 5.31, zl], [196.2, 5.31, 1.92]], {to: ['bilge/main-fwd-port']});
    suction(r, 3, '6-fwd-stbd', [[196.0, -8.2, tt(196, 8.2) + .09], [196.0, -8.2, zl], [196.0, -5.15, zl], [196.0, -5.15, 1.92]], {to: ['bilge/main']});
  } else {
    suction(r, 3.5, `${r}-fwd-centre`, [[c + 5.35, -1.2, tt(c) + .09], [c + 5.35, -1.2, zl], [c + 5.35, -2.95, zl], [c + 5.35, -2.95, 1.92], [c + 5.35, -3.4, 1.92]], {to: ['bilge/main']});
    suction(r, 3, `${r}-fwd-port`, up(c + 5.55, 1, 6.2), {to: ['bilge/main']}); suction(r, 3, `${r}-fwd-stbd`, up(c + 5.55, -1, 6.2), {to: ['bilge/main']});
  }
}
// room 1
suction(1, 5, '1-direct', [[111.9, -1.3, 1.69], [111.9, -1.3, 1.92], [111.9, -2.36, 1.92]], {to: ['bilge/ballast-main'], note: 'Number and bore measured. Room 1 had no pump, so its large suction is taken to the ballast main. Inferred.'});
suction(1, 3.5, '1-port', [[108.0, 5.9, tt(108) + .09], [108.0, 5.9, 2.1], [108.0, 2.78, 2.1], [108.0, 2.78, zr(108)]], {to: ['bilge/main-aft-a']});
suction(1, 3.5, '1-stbd', [[111.4, -5.9, 1.69], [111.4, -5.9, zl], [111.4, -3.69, zl], [111.4, -3.69, 1.92], [111.4, -3.4, 1.92]], {to: ['bilge/main']});
suction(1, 3, '1-aft-port', [[107.6, 7.4, tt(107.6) + .09], [107.6, 7.4, 2.1], [107.6, 2.78, 2.1], [107.6, 2.78, zr(107.6)]], {to: ['bilge/main-aft-a']});
suction(1, 3, '1-aft-stbd', [[111.1, -7.4, 1.69], [111.1, -7.4, zl], [111.1, -3.69, zl], [111.1, -3.69, 1.92], [111.1, -3.4, 1.92]], {to: ['bilge/main']});
run('bilge/cross-1', 'bilge', 'branch', [[112.6, -2.36, zb], [112.6, -3.4, 1.92]], 5, {from: ['bilge/ballast-main', 'bilge/main'], evidence: PUMP, status: 'inferred', note: 'Shut valve.'});

// ---- reciprocating engine room: two ballast pumps to port, two bilge pumps to starboard [duty inferred]
run('bilge/ballast-er', 'bilge', 'branch', [[81.6, 1.2, 2.225], [81.6, 8.85, 2.25], [97.1, 8.85, 2.25]], 10, {from: ['bilge/ballast-main'], evidence: `${MACH}: two ballast pumps in this room`, status: 'inferred', note: 'Under the floor at z 3.36.'});
run('bilge/bilge-er', 'bilge', 'branch', [[81.6, -8.86, 2.1], [87.12, -8.86, 2.1]], 5, {from: ['bilge/main-aft-b'], evidence: `${MACH}: two bilge pumps in this room`, status: 'inferred', note: 'Under the floor.'});
run('bilge/cross-er', 'bilge', 'branch', [[90, -1.21, 2.105], [90, -1.47, 2.1024]], 5, {from: ['bilge/main-aft-a', 'bilge/main-aft-b'], evidence: PUMP, status: 'inferred', note: 'Joins the two bilge lines.'});
run('bilge/cross-er-ballast', 'bilge', 'branch', [[91, 1.2, 2.225], [91, .7, 2.105], [91, -1.21, 2.105]], 5, {from: ['bilge/ballast-main', 'bilge/main-aft-a'], evidence: PUMP, status: 'inferred', note: 'Joins ballast and bilge.'});
// Water in and out at the two ends of the chest, ship/auxplan.mjs: down through the plates
// to the main on one side, up to a frame and overboard on the other. The direct suction
// joins the riser under the plates, with a valve of its own.
const DUTY = 'Pump and place on the plate; that this one had this duty is inferred.';
const erPump = (n, rate, src, o) => {
  const id = 'bilge/' + n, {x, y, z, label} = auxOf(id), {in: a, out: b} = mouths(id), s = Math.sign(y), w = Math.sign(a[0] - b[0]), xr = r3(a[0] + w * o.off), xs = r3(xr + o.strum[0]), size = rate > 200 ? 8 : 5;
  thing(id, 'bilge', 'pump', [x, y, z + .6], {from: [`bilge/${n}-in`], rate, joints: {in: a, out: b}, part: 'machinery-er-pumps', evidence: `${VIII}: auxiliary pump at (${x}, ${y})`, status: 'inferred', note: `${label}. ${DUTY}`});
  run(`bilge/${n}-in`, 'bilge', 'branch', [[xr, o.head[0], o.head[1]], [xr, a[1], o.head[1]], [xr, a[1], a[2]], a], size, {from: [src], to: [id], by: 'floor', evidence: MACH, status: 'inferred'});
  suction('er', o.inch, 'er-' + n, [[xs, o.strum[1], tt(xs, o.strum[1]) + .09], [xs, o.strum[1], o.strum[2]], [xs, a[1], o.strum[2]], [xr, a[1], o.strum[2]]], {to: [`bilge/${n}-in`]});
  const h = half(o.xo, 9.7); run(`bilge/${n}-out`, 'bilge', 'branch', [b, [o.xo, b[1], b[2]], [o.xo, b[1], o.up], [o.xo, s * 13.1, o.up], [o.xo, s * 13.1, 9.7], [o.xo, s * (h - .1), 9.7]], size, {from: [id], to: ['sea'], outlet: 'discharge valve on the shell', by: 'frame', dir: [0, s, 0], evidence: MACH, status: 'inferred', note: 'Place of the outlet inferred: in the middle of a frame space.'});
};
erPump('ballast-1', 250, 'bilge/ballast-er', {off: .353, head: [8.85, 2.25], strum: [0, 10.1, 3.0], inch: 5, xo: 94.641, up: 7.3});
erPump('ballast-2', 250, 'bilge/ballast-er', {off: .353, head: [8.85, 2.25], strum: [0, 10.1, 3.0], inch: 5, xo: 99.21, up: 7.3});
erPump('bilge-1', 150, 'bilge/bilge-er', {off: .27, head: [-8.86, 2.1], strum: [-.746, -9.1, 2.9], inch: 3.5, xo: 81.84, up: 5.2});
erPump('bilge-2', 150, 'bilge/bilge-er', {off: .27, head: [-8.86, 2.1], strum: [-.746, -9.1, 2.9], inch: 3.5, xo: 84.583, up: 5.2});
// sea inlet of the sanitary and fire pumps, points of delivery as plumbing-fresh asks in #453
{ const x = 90.2, h = half(x, 2.75) - .32; run('salt/sea-er', 'salt', 'main', [[x, -h, 2.75], [x, -10.35, 2.75]], 8, {from: ['sea'], outlet: 'sea valve on the shell', evidence: 'Shipbuilder 1911 p0235: sanitary pumps stood in the wings of this room', status: 'inferred', note: 'Bore, side and way inferred.'});
  // A pair for the sanitary main and a pair for the fire main, one of each in use. All draw
  // on one line from the sea and deliver into one, with a valve between the two services.
  run('salt/sea-er-line', 'salt', 'main', [[83.65, -10.35, 2.75], [93.3, -10.35, 2.75]], 8, {from: ['salt/sea-er'], by: 'chair on the tank top', evidence: VIII, status: 'inferred', note: 'Along the four pumps under the plates. Way inferred.'});
  for (const n of ['fire', 'sanitary', 'fire-2', 'sanitary-2']) {
    const id = `salt/${n.replace('-2', '')}-pump${n.endsWith('-2') ? '-2' : ''}`, {x: px, y, z, label} = auxOf(id), {in: a, out: b} = mouths(id), xr = r3(a[0] + (n === 'fire' || n === 'sanitary' ? .27 : .272)), xo = r3(b[0] - (n === 'fire-2' ? .149 /* clear of the bilge suction at L */ : .275));
    run('salt/sea-er-' + n, 'salt', 'branch', [[xr, -10.35, 2.75], [xr, a[1], 2.75], [xr, a[1], a[2]], a], 6, {from: ['salt/sea-er-line'], to: [id], by: 'floor', evidence: VIII, status: 'inferred'});
    run('salt/pump-out-' + n, 'salt', 'branch', [b, [xo, b[1], b[2]], [xo, b[1], 3.08], [xo, -9.85, 3.08]], 4, {from: [id], by: 'floor', evidence: VIII, status: 'inferred'});
    thing(id, 'salt', 'pump', [px, y, z + .6], {from: ['salt/sea-er-' + n], joints: {in: a, out: b}, part: 'machinery-er-pumps', evidence: VIII + ': auxiliary pump here, without a name', status: 'inferred', note: `${label}. Which pump served which main is not recorded.`});
  }
  run('salt/pump-delivery', 'salt', 'main', [[82.12, -9.85, 3.08], [91.48, -9.85, 3.08]], 4, {from: ['fire', 'sanitary', 'fire-2', 'sanitary-2'].map(n => 'salt/pump-out-' + n), by: 'floor', evidence: VIII, status: 'inferred', note: 'Both risers leave it: salt/fire/rise and salt/cold/rise of plumbing-fresh.'}); }
for (const [i, x] of [[1, 85.5], [2, 92.2], [3, 99.8]]) {
  suction('er', 3, `er-well-${i}-stbd`, [[x, -.5, tt(x) + .09], [x, -.5, 2.105], [x, i === 3 ? .415 : -1.21, 2.105]], {to: ['bilge/main-aft-' + (i === 3 ? 'b' : 'a')]});
  suction('er', 3, `er-well-${i}-port`, i === 3 ? [[x + .4, .5, tt(x) + .09], [x + .4, .5, 2.105], [x + .4, .812, 2.105]] : [[x + .4, .5, tt(x) + .09], [x + .4, .5, 2.105], ...(i === 2 ? [[x + .55, .3, 2.105], [x + .55, -1.21, 2.105]] : [[x + .4, -1.21, 2.105]])], {to: ['bilge/main-aft-' + (i === 3 ? 'b' : 'a')]});
}
// The line across the ship of each circulating pump, from the list of the machinery.
const machinery = JSON.parse(fs.readFileSync(R + 'crew/runs/machinery.json', 'utf8')).runs, circ = (n, k) => machinery.find(e => e.id === `salt/circ-in-${n}-${k}`).path[0][1];
for (const s of [1, -1]) {
  const n = s > 0 ? 'port' : 'stbd';
  suction('er', 18, 'er-circ-' + n, [[82.05, circ(n, 'b'), 2.3], [82.05, circ(n, 'b'), 2.9], [78.86, circ(n, 'b'), 2.9]], {to: ['salt/circ-in-' + n + '-b'], evidence: `${MACH}: 18 in direct bilge suction of a circulating pump`, bend: .5, note: 'Joins the sea suction of the forward circulating pump. Way inferred. Tail stands .25 off the tank top.'});
  suction('turbine', 18, 'turbine-circ-' + n, [[68.1, s * 9.75, 2.15], [68.1, s * 9.75, 2.9], [69.5, circ(n, 'a'), 2.9]], {to: ['salt/circ-in-' + n + '-a'], evidence: `${MACH}: 18 in direct bilge suction of a circulating pump`, bend: .5, note: 'Way inferred.'});
}
// ---- turbine room: one bilge pump, and the hot salt-water pump with its emergency connection
{
  const id = 'bilge/turbine-pump', {x, y, z, label} = auxOf(id), {in: a, out: b} = mouths(id), xr = 78.2, xo = 76.353;
  thing(id, 'bilge', 'pump', [x, y, z + .5], {from: [id + '-in'], rate: 150, joints: {in: a, out: b}, part: 'machinery-tr-pumps', evidence: `${VIII}: duplex pump at (${x}, ${y})`, status: 'inferred', note: `${label}: the third bilge pump, 150 tons an hour. Which of the four pumps it was is inferred.`});
  run(id + '-in', 'bilge', 'branch', [[xr, -9.32, 1.82], [xr, a[1], 1.82], [xr, a[1], a[2]], a], 5, {from: ['bilge/main-aft-b'], to: [id], evidence: MACH, status: 'inferred'});
  suction('turbine', 5, 'turbine-direct-1', [[77.5, -7.6, tt(77.5, -7.6) + .09], [77.5, -7.6, 2.35], [77.5, a[1], 2.35], [xr, a[1], 2.35]], {to: [id + '-in']});
  run(id + '-out', 'bilge', 'branch', [b, [xo, b[1], b[2]], [xo, b[1], 6.3], [xo, -13.1, 6.3], [xo, -13.1, 9.7], [xo, -half(xo, 9.7) + .1, 9.7]], 5, {from: [id], to: ['sea'], outlet: 'discharge valve on the shell', by: 'frame', dir: [0, -1, 0], evidence: MACH, status: 'inferred', note: 'Place of the outlet inferred: in the middle of a frame space.'});
}
{
  // Warm water from the overflow of the starboard condenser: 'hot salt water' for the baths
  // was what the condensers had warmed. The connection from the bilge main is recorded.
  const id = 'salt/hot-salt-pump', {x, y, z, label} = auxOf(id), {in: a, out: b} = mouths(id);
  thing(id, 'salt', 'pump', [x, y, z + .5], {from: [id + '-in'], joints: {in: a, out: b}, part: 'machinery-tr-pumps', evidence: `${VIII}: duplex pump at (${x}, ${y}); ${MACH}: a hot salt-water pump with an emergency suction from the bilge main`, status: 'inferred', note: `${label}. Rate not recorded: not in the sum.`});
  run(id + '-in', 'salt', 'branch', [[76.1, -8.55, 9.2266], [76.1, a[1], 9.2266], [76.1, a[1], a[2]], a], 5, {from: ['salt/circ-out-stbd'], to: [id], by: 'floor', evidence: VIII, status: 'inferred', note: 'From the overflow of the condenser. That the hot salt water was taken there is inferred.'});
  run(id + '-bilge', 'bilge', 'branch', [[76.45, -9.32, 1.82], [76.45, a[1], 1.82], [76.45, a[1], a[2]]], 5, {from: ['bilge/main-aft-b'], to: [id + '-in'], evidence: MACH, status: 'inferred', note: 'The emergency suction, its valve shut.'});
}
suction('turbine', 5, 'turbine-direct-2', [[74.8, 7.4, tt(74.8) + .09], [74.8, 7.4, 1.92], [73.1, 7.4, 1.92], [73.1, 5.35, 1.92], [71.25, 5.35, 1.92], [71.25, 3.2, 1.92]], {to: ['bilge/ballast-main']});
suction('turbine', 4, 'turbine-4in', [[73.6, -7.5, tt(73.6) + .09], [73.6, -7.5, 1.82], [73.6, -9.32, 1.82]], {to: ['bilge/main-aft-b']});
for (const [i, x, inch] of [[1, 79.0, 3.5], [2, 66.9, 3.5], [3, 75.6, 3]]) suction('turbine', inch, 'turbine-' + i, [[x, -2.2 - (i === 1) * 1.7, tt(x) + .09], [x, -2.2 - (i === 1) * 1.7, i === 2 ? 1.84 : 1.82], [x, i === 2 ? -2.5 : -2.75, i === 2 ? 1.84 : 1.82]], {to: ['bilge/main-aft-a']});
suction('turbine', 3, 'turbine-4', [[72.5, -5.2, tt(72.5) + .09], [72.5, -5.2, 1.82], [71.25, -5.2, 1.82], [71.25, -2.75, 1.82]], {to: ['bilge/main-aft-a']});
suction('turbine', 3, 'turbine-5', [[78.4, -7.2, tt(78.4) + .09], [78.4, -7.2, 1.82], [78.4, -9.32, 1.82]], {to: ['bilge/main-aft-b']});
// ---- electric engine room
// Both mains lie on the middle line here, clear of the beds of the generating sets.
suction('electric', 3.5, 'electric-1-stbd', [[47.9, -4.6, 1.69], [47.5, -4.56, 1.69], [46, -4.56, 1.69], [46, -3.7, 1.69], [46, -3.261, 1.82]], {to: ['bilge/main-aft-b']});
suction('electric', 3.5, 'electric-1-port', [[48.3, 4.6, 1.69], [47.9, 4.49, 1.69], [45.9, 4.49, 1.69], [45.9, -2, 1.69], [45.9, -2.4315, 1.82]], {to: ['bilge/main-aft-a']});
suction('electric', 3.5, 'electric-2-stbd', [[63.4, -4.6, 1.69], [63.4, -4.6, 1.82], [63.4, -1.27, 1.82]], {to: ['bilge/main-aft-b']});
suction('electric', 3.5, 'electric-2-port', [[63.8, 4.6, 1.69], [63.4, 4.6, 1.69], [63.4, -.5, 1.69], [63.4, -.85, 1.82]], {to: ['bilge/main-aft-a']});
suction('stores', 3, 'stores', [[46.2, -5.0, deckZ('orlop', 46.2) + .09], [46.2, -5.0, 5.9], [46.2, -3.968, 5.9], [46.2, -3.968, 2.15], [46.2, -1.8385, 2.15], [46.2, -1.8385, 1.82]], {to: ['bilge/main-aft-a'], by: 'bulkhead N', dir: [-1, 0, 0], note: 'Compartment over the electric engine room. Place inferred.'});
// ---- tunnels
const yA = x => x > 31 ? -3 + (45.2 - x) / 14.2 * 1.45 : 0, yB = x => -3.05 + (44.4 - x) / 13.4 * 1.55;
suction('tunnel', 3.5, 'tunnel-fwd', [[42.6, -2.1, 1.69], [42.6, -2.1, 1.82], [42.6, yA(42.6), 1.82]], {to: ['bilge/main-aft-a']});
suction('tunnel', 3.5, 'tunnel-aft', [[31.6, -1.0, 1.69], [31.6, -1.0, 1.82], [31.6, yA(31.6), 1.82]], {to: ['bilge/main-aft-a']});
suction('aftTunnel', 3.5, 'aft-tunnel-1', [[27.6, -.95, 1.69], [27.6, -.95, 3.9], [27.6, -1.2, 3.9]], {to: ['bilge/main-aft-a'], by: 'tunnel wall', dir: [0, -1, 0]});
suction('aftTunnel', 3.5, 'aft-tunnel-2', [[18.2, -.42, 1.69], [18.2, -.42, 4.2], [27.6, -1.2, 4.2]], {to: ['bilge/main-aft-b'], by: 'tunnel wall', dir: [0, -1, 0]});
for (const [room, n, x, z0, y, to] of [['tunnelFlat', 'flat-n', 38, 2.112, yB(38), 'b'], ['aftTunnelFlat', 'flat-o', 27.6, 4.2, -1.2, 'b']]) for (const s of [-1, 1]) {
  const zo = deckZ('orlop', x), xx = room === 'tunnelFlat' ? x + (s > 0) * .5 : x, y0 = room === 'tunnelFlat' ? yB(xx) : y, zz = zo - .55 - (s > 0) * .2;
  if (room === 'tunnelFlat') suction(room, 3, `${n}-${s > 0 ? 'port' : 'stbd'}`, [[xx, s * 4.6, zo + .09], [xx, s * 4.6, zz], [xx, y0 + .3, zz], [xx, y0 + .3, 2.12 - (xx - 31) / 13.4 * .02], [xx, y0, 2.12 - (xx - 31) / 13.4 * .02]], {to: ['bilge/main-aft-b'], by: 'deck', dir: [0, 0, 1], note: 'Drains the flat over the tunnel. Goes through the tunnel side with a flanged piece. Place inferred.'});
  else suction(room, 3, `${n}-${s > 0 ? 'port' : 'stbd'}`, [[xx - .3 * (s > 0), s * 3.4, zo + .09], [xx - .3 * (s > 0), s * 3.4, zz], [xx - .3 * (s > 0), -.9, zz], [xx - .3 * (s > 0), -.9, 4.2], [xx - .3 * (s > 0), -1.2 + .3 * (s > 0) * .083, 4.2]], {to: [s > 0 ? 'bilge/suction/aft-tunnel-2' : 'bilge/main-aft-b'], by: 'deck', dir: [0, 0, 1], note: 'Drains the flat over the after tunnel. Place inferred.'});
}
// ---- holds, from valves in the firemen's passage
const fromPass = (room, inch, id, x, s, y, dn) => suction(room, inch, id, s > 0 ? [[x, y, tt(x, y) + .09], [x, y, 2.36], [x, 1.08, 2.36]] : [[x, -y, tt(x, -y) + .09], [x, -y, 1.92], [x, -1.08, 1.92]], {to: [s > 0 ? 'bilge/main-fwd-port' : 'bilge/main'], note: 'Number and bore measured. Valve in the passage, as the report says. Place inferred.'});
for (const s of [1, -1]) { const n = s > 0 ? 'port' : 'stbd'; fromPass('bunkerHold', 3.5, 'hold3-aft-' + n, 201.6, s, 6.5); fromPass('bunkerHold', 3, 'hold3-fwd-' + n, 212.6, s, 4.5); fromPass('no2', 3.5, 'hold2-aft-' + n, 217.2, s, 4.6); fromPass('no2', 3, 'hold2-fwd-' + n, 228.0, s, 2.6); }
for (const s of [1, -1]) { const n = s > 0 ? 'port' : 'stbd', zm = s > 0 ? 2.36 : 1.92, x1 = 232.6; suction('no1', 3.5, 'hold1-' + n, [[x1, s * 1.5, tt(x1) + .09], [x1, s * 1.5, zm], [x1, s * 1.08, zm], [229.2, s * 1.08, zm]], {to: [s > 0 ? 'bilge/main-fwd-port' : 'bilge/main'], note: 'Number and bore measured. Valve in the passage abaft bulkhead B. Place inferred.'}); }
suction('passage', 3, 'passage-aft', [[201.0, -.45, 1.69], [201.0, -.45, 1.92], [201.0, -1.08, 1.92]], {to: ['bilge/main']});
suction('passage', 3, 'passage-fwd', [[228.6, -.45, 1.69], [228.6, -.45, 1.92], [228.6, -1.08, 1.92]], {to: ['bilge/main']});
suction('passage', 3.5, 'passage-special', [[227.2, .3, 1.69], [227.2, .3, 2.6], [227.2, 1.08, 2.6], [227.2, 1.08, 2.36]], {to: ['bilge/main-fwd-port'], note: 'The special suction whose valve was worked by a rod from the lower deck, above the load line. Place inferred.'});
run('bilge/cross-passage', 'bilge', 'branch', [[203, .98, 1.95], [203, .5, 1.95], [203, -.6, 1.92], [203, -1.08, 1.92]], 5, {from: ['bilge/ballast-main', 'bilge/main'], evidence: PUMP, status: 'inferred', note: 'Under the walking plates of the passage. Shut valve.'});

// ---- the 46 tanks: 40 to the ballast main, 6 fresh only
const tank = {8: 0, 6: 0, 5: 0, fresh: 0};
const ZL = p => { const m = all.find(e => e.id === 'bilge/ballast-main').path; for (let i = 0; i + 1 < m.length; i++) { const [a, b] = [m[i], m[i + 1]], u = (p - a[0]) / (b[0] - a[0]); if (Math.abs(b[0] - a[0]) > .05 && u >= 0 && u <= 1) return a.map((v, k) => v + (b[k] - v) * u); } };
const ballast = (id, x, y, inch, o = {}) => {
  tank[inch]++; const q = ZL(x); if (Math.abs(y - q[1]) < .6) y = q[1]; const end = [x, y, Math.max(.3, o.z ?? .3)], low = .95, yd = o.yd ?? q[1];
  run('bilge/ballast/' + id, 'bilge', 'branch', [[x, y, end[2]], [x, y, low], [x, yd, low], [x, yd, q[2]], [...q]].filter((p, i, a) => i !== 2 || Math.abs(y - yd) > 1e-6), inch, {wing: true, from: ['bilge/tank/' + id], to: ['bilge/ballast-main'], by: 'floors of the double bottom', evidence: `${PUMP}: 14 tanks with 8 in, 23 with 6 in, 3 with 5 in suctions`, status: 'inferred', note: 'Numbers and bores measured. Which tank had which is inferred: large ones amidships near the middle. The branch crosses inside the double bottom between two frames, so it meets no solid floor. Valve on the main.'});
  thing('bilge/tank/' + id, 'bilge', 'tank', end, {from: ['sea'], evidence: 'NARA profile 5722336 by hull (#69); ' + PUMP, status: 'inferred', note: 'Suction mouth in this tank.'});
};
const span = (n, xs, eight) => { const k = [['centre-stbd', -2.6], ['centre-port', 2.6], ['wing-stbd', -1], ['wing-port', 1]]; k.forEach(([q, y], i) => { const x = mid(xs[i]), w = i > 1, yy = w ? y * Math.min(10.6, half(x, .62) - .4) : y; ballast(`${n}-${q}`, x, yy, w ? 6 : eight ? 8 : 6, {z: w ? .62 : .3}); }); };
span('turbine', [68.6, 70.6, 72.4, 76], true);
span('er-aft', [84.5, 86.4, 88.2, 90.1], true);
span('er-fwd', [94.2, 95.2, 100.2, 101.05], false);
span('room-1', [104.6, 105.6, 106.5, 111.3], false);
for (const r of [2, 3, 4, 5]) { const b = BH[AFT[r]], n = BH[FWD[r]]; span('room-' + r, [b + 2.7, n - 1.4, b + .75, n - 2.4], true); }
span('room-6', [185.0, 196.6, 195.7, 187.7], true);
// tanks outside the machinery: one fresh in each hold [Wilding], the other ballast
const ho = [['3-port', 206.4, 3.1, 6], ['2-port', 222.0, 1.8, 5]];
for (const [id, x, y, inch] of ho) ballast(id, mid(x), y, inch, {z: .5});
ballast('4-port', mid(55), 3.2, 5, {}); ballast('5-port', mid(41.8), 1.6, 5, {});
{ const m = all.find(e => e.id === 'bilge/ballast-main'); m.from = ['bilge/ballast/3-port', 'bilge/ballast/2-port', 'bilge/ballast/4-port', 'bilge/ballast/5-port']; }
const FW = [['1', 230.0, -.95, 2.3, 'fwd', 238.0], ['2', 219.4, -1.08, 2.3, 'fwd'], ['3', 209.0, -1.08, 2.3, 'fwd'], ['4', 57.0, -5.5, 2.02, 'aft'], ['5', 36.2, null, 2.4, 'aft'], ['6', 25.0, -.98, 4.5, 'aft']];
for (const [h, x0, y0, z, l] of FW) {
  const x = h === '1' || h === '6' ? x0 : mid(x0), y = y0 ?? -1.56 - (x - 31.5) / 12.9 * 1.49; tank.fresh++;
  // hold 1 lies ahead of the watertight floor at B
  const path = h === '1' ? [[mid(232.3), -.95, .9], [mid(232.3), -.95, 2.3], [x, y, z]] : h === '4' ? [[x - .14, y, .6], [x, y, .6], [x, -1.06, .6], [x, -1.06, 2.08]] : [[x, y + .3, .6], [x, y + .3, z], [x, y, z]];
  run('fresh/tank-branch/' + h, 'fresh', 'branch', path, 4, {from: ['fresh/tank/' + h], to: ['fresh/tank-suction-' + l], evidence: 'Wilding q20472: six tanks under holds 1, 2, 3 and 4, 5, 6 for fresh water only', status: 'inferred', note: 'Taken as one tank under each hold.'});
  thing('fresh/tank/' + h, 'fresh', 'tank', path[0], {from: ['tank'], evidence: 'Wilding q20472; ' + PUMP, status: 'inferred', note: 'hull counts ten tanks outside the machinery; one from each hold makes the six.'});
}
{ const m = all.find(e => e.id === 'fresh/tank-suction-fwd'); m.from = ['fresh/tank-branch/1']; all.find(e => e.id === 'fresh/tank-suction-aft').from = ['fresh/tank-branch/6']; }

// ---- valve rods to E deck, at bulkhead faces. The wheels stand in the working passage, port side.
const rods = [];
for (const [n, x, ys] of [['E', BH.E + .3, [-2.38, -3.4]], ['F', BH.F + .3, [-2.38, -3.4]], ['G', BH.G + .3, [-2.38, -3.4]], ['H', BH.H + .3, [-2.38, -3.4]], ['J', BH.J + .3, [-2.36, -3.4]]]) ys.forEach((y0, i) => {
  // under the plates to port, clear of the bunker passage and the pump room; up; over to the passage under E (at H under F, clear of the dining stair); up
  const xx = x + i * .25, y = along(i ? bil : main, xx)[1], id = `signal/rod-${n}-${i ? 'bilge' : 'ballast'}`, zu = i ? 2.109 : 2.22, yu = 1.3 + i * .2, zt = n === 'H' ? deckZ('F', x, 0) - .95 : deckZ('E', x, 0) - .95, yw = 3.45, zE = deckZ('E', xx, yw), ev = {evidence: `${PUMP}: valves worked by rods and wheels at the level of the bulkhead deck`, status: 'inferred'};
  thing(id + '-valve', 'signal', 'valve', [xx, y, 1.92], {from: [i ? 'bilge/main' : 'bilge/ballast-main'], ...ev, note: 'Stop valve beside the bulkhead.'});
  const q = [[xx, yw, zE + .02], [xx, yw, zt], [xx, yu, zt], [xx, yu, zu], [xx, y, zu], [xx, y, 1.92]], node = i => i === 0 ? id + '-wheel' : i === 5 ? id + '-valve' : id + '-bevel-' + i;
  for (let i = 1; i < 5; i++) thing(node(i), 'signal', 'bevel gear', q[i], {from: [id + '-' + i], ...ev});
  for (let i = 1; i < 6; i++) run(id + '-' + i, 'signal', 'rod', [q[i - 1], q[i]], 0, {size: .038, bore: 0, from: [node(i - 1)], to: [node(i)], by: 'bracket on the bulkhead', dir: [-1, 0, 0], ...ev, note: 'That rods and wheels were there is measured, their way is inferred. Not tested against walls and ducts between the plates and E.'});
  thing(id + '-wheel', 'signal', 'deck plate', [xx, yw, zE + .02], {from: ['tank'], ...ev, note: 'Brass plate in the floor, .2 across, for a key or wheel. Source "tank" stands for a man\u2019s hand.'}); rods.push([id, r3(xx), yw, r3(zE)]);
});
{ // the special suction of the passage: rod to the lower deck, above the load line
  const x = 227.2, y = 1.08, z = deckZ('G', x, y) + .02, ev = {evidence: PUMP + ': special 3\u00bd in suction with a valve rod led up to the lower deck above the load line', status: 'inferred', note: 'The rod is measured, its place inferred.'};
  thing('signal/rod-passage-wheel', 'signal', 'deck plate', [x, y, z], {from: ['tank'], ...ev}); thing('signal/rod-passage-valve', 'signal', 'valve', [x, y, 2.6], {from: ['bilge/suction/passage-special'], ...ev});
  run('signal/rod-passage', 'signal', 'rod', [[x, y, z], [x, y, 2.6]], 0, {size: .038, bore: 0, from: ['signal/rod-passage-wheel'], to: ['signal/rod-passage-valve'], by: 'bracket', dir: [0, 1, 0], ...ev}); rods.push(['signal/rod-passage (G deck)', x, y, r3(z)]);
}
// ---- the leather hose
thing('bilge/leather-hose', 'bilge', 'portable suction', [33.5, 1.15, 2.0], {from: ['tank'], part: 'pumps/leather-hose', evidence: 'British inquiry, Scott q5600-5602: carried by four men from the tunnel; report: 10 in leather special suction', status: 'measured', note: 'Kept in the tunnel, last but one aft. Outside .30; length unknown, two pieces of 3 m drawn. Place in the tunnel inferred.'});

// Blank flanges past the last branch of what lies along a row of pumps.
for (const [id, both] of [['bilge/ballast-er'], ['bilge/bilge-er'], ['fresh/pump-suction'], ['fresh/pump-delivery', 1], ['salt/sea-er-line', 1], ['salt/pump-delivery', 1]]) { const e = all.find(e => e.id === id); for (const i of both ? [0, 1] : [1]) thing(`${id}/${i ? 'fore' : 'after'}-end`, e.sys, 'cap', i ? e.path.at(-1) : e.path[0], {from: [id], evidence: 'The run goes no farther', status: 'inferred', note: 'Blank flange behind the last branch.'}); }

// ---- checks
const by =new Map(all.map(e => [e.id, e])), src = new Set(['boiler', 'tank', 'sea', 'open air', 'battery']), J = f => JSON.parse(fs.readFileSync(R + 'crew/runs/' + f + '.json', 'utf8'));
const mach = J('machinery').runs, other = new Map(mach.map(e => [e.id, e])); let bad = 0; const tally = {}; const say = (k, ...a) => { bad++; tally[k] = (tally[k] ?? 0) + 1; console.log(k, ...a); };
if (by.size !== all.length) { const s = new Set(); for (const e of all) { if (s.has(e.id)) say('double id', e.id); s.add(e.id); } }
const D = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
const seg = (p, a, b) => { const d = b.map((v, k) => v - a[k]), l = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l)); return D(p, a.map((v, k) => v + d[k] * t)); };
const line = (p, e) => Math.min(...e.path.slice(1).map((b, i) => seg(p, e.path[i], b))), pts = e => e.path ? [e.path[0], e.path.at(-1)] : Object.values(e.joints ?? {at: e.at});
const joined = (a, b) => Math.min(...pts(a).map(p => b.path ? line(p, b) : Math.min(...pts(b).map(q => D(p, q)))), ...pts(b).map(p => a.path ? line(p, a) : 9));
for (const e of all) for (const k of ['from', 'to', 'needs']) for (const id of e[k] ?? []) { if (src.has(id) || id.startsWith('steam/') || id === 'fresh/drink/pump' /* in the list of plumbing-fresh */) continue; const o = by.get(id) ?? other.get(id); if (!o) { say('no such id', e.id, k, id); continue; } const d = joined(e, o); if (d > .01) say('open joint', e.id, k, id, d.toFixed(3)); }
const runs = all.filter(e => e.path), samp = (e, st = .06) => { const o = []; e.path.slice(1).forEach((b, i) => { const a = e.path[i], n = Math.ceil(D(a, b) / st); for (let j = 0; j <= n; j++) o.push(a.map((v, k) => v + (b[k] - v) * j / n)); }); return o; };
const S = new Map(runs.map(e => [e.id, samp(e)])), box = e => [0, 1, 2].map(k => [Math.min(...e.path.map(p => p[k])) - .4, Math.max(...e.path.map(p => p[k])) + .4]), hits = (a, b) => a.every((v, k) => v[0] < b[k][1] && v[1] > b[k][0]);
for (const e of all) e.box = e.path && box(e);
const near = e => new Set([...(e.from ?? []), ...(e.to ?? []), ...all.filter(o => ['from', 'to', 'needs'].some(k => o[k]?.includes(e.id))).map(o => o.id)].filter(i => !src.has(i)));
const N = new Map(all.map(e => [e.id, near(e)])), linked = (a, b) => N.get(a.id)?.has(b.id) || N.get(b.id)?.has(a.id);
const nearest = (a, b) => { let m = [9]; for (const p of S.get(a.id)) { const d = line(p, b); if (d < m[0]) m = [d, P(p)]; } return m; };
// a) shell, b) each other, c) machinery's runs
for (const e of runs) if (!e.outlet) for (const p of S.get(e.id)) if (Math.abs(p[1]) > half(p[0], p[2]) - .12 - e.size / 2) { say('outside the shell', e.id, P(p), half(p[0], p[2]).toFixed(2)); break; }
for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) { const a = runs[i], b = runs[j]; if (linked(a, b) || !hits(a.box, b.box)) continue; const m = nearest(a, b), need = (a.size + b.size) / 2; if (m[0] < need - .001) { const shared = [...N.get(a.id)].some(k => N.get(b.id).has(k)) && Math.min(...[...pts(a), ...pts(b)].map(p => D(p, m[1]))) < .25; if (!shared) say('clash', a.id, '|', b.id, m[0].toFixed(3), '<', need.toFixed(3), m[1]); } }
for (const a of runs) for (const b of mach) if (b.path && hits(a.box, box(b))) { const w = Array.isArray(b.size) ? Math.max(...b.size) : b.size, m = nearest(a, b); if (m[0] < (a.size + w) / 2 && !(a.to ?? []).includes(b.id)) say('machinery', a.id, '|', b.id, m[0].toFixed(3), '<', ((a.size + w) / 2).toFixed(3), m[1]); }
// d) boilers, their saddles, height under the plates, e) gear, f) framing, g) doors, h) reserves
for (const e of runs) { const h = {}; for (const p of S.get(e.id)) {
  for (const g of M.gear) { if (g.feet) { if (p[0] > g.a && p[0] < g.b && Math.hypot(p[1] - g.y, p[2] - g.axis) < g.radius + e.size / 2) h[g.id] ??= p; for (const f of g.feet) if (Math.abs(p[0] - f.x) < .12 + e.size / 2 && Math.abs(p[1] - g.y) > .54 - e.size / 2 && Math.abs(p[1] - g.y) < 2.25 + e.size / 2 && p[2] < 2.6 && p[2] > 1.6) h['saddle ' + g.id] ??= p; } else if (g.id && p[0] > 82 && p[0] < 102.4 && p[2] > 1.8 && p[2] < 3.3 && /Main engine/.test(g.id) && p[0] > g.a - e.size / 2 && p[0] < g.b + e.size / 2 && p[1] > g.lo - e.size / 2 && p[1] < g.hi + e.size / 2) h[g.id] ??= p; }
  if (p[0] > 103.5 && p[0] < 197.4 && p[2] > 1.6 && p[2] < 2.36 && p[2] + e.size / 2 > 2.262 && !/pump-|sea-|ash-|direct|overboard|rod/.test(e.id)) h['bearers'] ??= p;
  for (const o of M.doors) if (Math.abs(p[0] - o.x) < .35 && Math.abs(p[1] - o.y) < Math.min(1.2, o.width) / 2 + e.size / 2 && p[2] + e.size / 2 > Math.max(o.base, 2.3 * (o.x > 100)) && p[2] < o.base + o.height) h['door ' + o.ref] ??= p;
} for (const [k, p] of Object.entries(h)) say('meets', e.id, k, P(p)); }
const steel = J('hull').runs.filter(r => r.path && !/^(floor|floor-wt|long|long-wt)$/.test(r.g));
for (const e of runs) for (const r of steel) if (hits(e.box, box(r))) { const w = Array.isArray(r.size) ? r.size : [r.size?.d ?? r.size, r.size?.d ?? r.size]; const m = nearest(e, r), need = e.size / 2 + Math.min(...w) / 2; if (m[0] < need) say('steel', e.id, r.id, m[0].toFixed(3), '<', need.toFixed(3), m[1]); }
const {execFileSync} = await import('node:child_process'), res = JSON.parse(execFileSync(process.execPath, [R + 'crew/board.mjs', 'read', '--kind', 'reserve', '--limit', '5000', '--json'], {encoding: 'utf8', maxBuffer: 1 << 26}));
for (const q of res) if (q.box && q.who !== 'plumbing-pumps' && q.id !== 403 && !/B[1-5][ps]/.test(q.topic)) for (const e of runs) if (hits(e.box, [0, 1, 2].map(k => [q.box[k], q.box[k + 3]]))) { const p = S.get(e.id).find(p => p.every((v, k) => v > q.box[k] - e.size / 2 && v < q.box[k + 3] + e.size / 2)); if (p) say(/B[1-5][ps]/.test(q.topic) ? 'own lane' : 'reserve', e.id, '#' + (q.id ?? q.n), q.who, q.topic?.slice(0, 50), P(p)); }
// legs too short for their bends at one outside diameter: these need a double-bend casting, not two elbows
const tight = []; for (const e of runs) if (e.sys !== 'signal') { const T = e.path.map((p, i) => { if (!i || i === e.path.length - 1) return 0; const u = p.map((v, k) => v - e.path[i - 1][k]), w = e.path[i + 1].map((v, k) => v - p[k]), c = u.reduce((s, v, k) => s + v * w[k], 0) / Math.hypot(...u) / Math.hypot(...w), a = Math.acos(Math.max(-1, Math.min(1, c))); return a < .052 ? 0 : e.bend * Math.tan(a / 2); }); if (e.path.slice(1).some((b, i) => D(b, e.path[i]) < T[i] + T[i + 1] - .001)) tight.push(e.id); }
// i) sums
const WANT = {no1: {3.5: 2}, no2: {3.5: 2, 3: 2}, bunkerHold: {3.5: 2, 3: 2}, passage: {3: 2, 3.5: 1}, 6: {3.5: 3, 4.5: 1, 3: 2}, 5: {3.5: 3, 5: 1, 3: 2}, 4: {3.5: 3, 4.5: 1, 3: 2}, 3: {3.5: 3, 5: 1, 3: 2}, 2: {3.5: 3, 5: 1, 3: 2}, 1: {3.5: 2, 5: 1, 3: 2}, er: {3.5: 2, 3: 6, 18: 2, 5: 2}, turbine: {3.5: 2, 3: 3, 18: 2, 5: 2, 4: 1}, electric: {3.5: 4}, stores: {3: 1}, tunnel: {3.5: 2}, tunnelFlat: {3: 2}, aftTunnel: {3.5: 2}, aftTunnelFlat: {3: 2}};
for (const [r, w] of Object.entries(WANT)) for (const b of new Set([...Object.keys(w), ...Object.keys(count[r] ?? {})])) if ((w[b] ?? 0) !== (count[r]?.[b] ?? 0)) say('sum', r, b + ' in', 'report', w[b] ?? 0, 'laid', count[r]?.[b] ?? 0);
if (tank[8] !== 14 || tank[6] !== 23 || tank[5] !== 3 || tank.fresh !== 6) say('sum', 'tanks', tank);
const rate = all.filter(e => e.what === 'pump' && e.rate).map(e => e.rate), t = rate.reduce((a, b) => a + b, 0);
for (const e of all) delete e.box;
console.log(all.length, 'entries', runs.length, 'runs', runs.reduce((s, e) => s + e.path.slice(1).reduce((q, b, i) => q + D(b, e.path[i]), 0), 0).toFixed(0), 'm;', 'suctions', Object.values(count).flatMap(Object.values).reduce((a, b) => a + b, 0), 'tanks', JSON.stringify(tank), 'pumps', t, 'tons an hour;', bad, 'complaints', JSON.stringify(tally));
console.log(tight.length, 'runs with a leg too short for elbows of one diameter:', tight.join(' '));
if (process.argv[2] === 'rods') for (const r of rods) console.log(...r);
// lifting plates for flooring (#568): over each strum box and each valve, those within .45 m of another share it
const lift = [], plate = (p, what) => { if (p[0] < BH.N || p[0] > 199.5 || p[2] > 3.4) return; const o = lift.find(o => Math.hypot(o.at[0] - p[0], o.at[1] - p[1]) < .45); if (o) o.what.push(what); else lift.push({at: [r3(p[0]), r3(p[1])], under: p[0] > BH.K ? 'stokehold plates' : p[0] > BH.L ? 'engine-room floor' : p[0] > BH.M ? 'turbine-room floor' : 'dynamo-room floor', what: [what]}); };
for (const e of runs) { if (e.what === 'suction' && e.id !== 'bilge/suction/stores') { plate(e.path[0], 'strum ' + e.id.slice(14)); plate(e.path.at(-1), 'valve ' + e.id.slice(14)); } if (/^bilge\/(ballast|cross)[/-]/.test(e.id) && !/main|er$|out|in$/.test(e.id)) plate(e.path.at(-1), 'valve ' + e.id.slice(6)); }
console.log(lift.length, 'lifting plates');
if (process.argv[2] === 'write') writeFileSync(R + 'crew/runs/plumbing-pumps.json', JSON.stringify({role: 'plumbing-pumps', about: 'Bilge, ballast, ash-ejector and tank suction pipes, never to be drawn except where "seen" says. Axes and shape as RULES section 5. Stage 2 proposal. Tested by the script against joints, shell, each other, boilers, saddles, bearers, engine beds, doors, hull framing except floors and longitudinals, machinery runs and the reserves. Not tested against fan trunks, stairs, rooms above the plates, or the runs of other trades. "rate" is tons an hour.', complaints: tally, tight, rods, lift, runs: []}, null, 1).replace(/"runs": \[\]/, () => '"runs": [\n' + held('plumbing-pumps', all).map(e => JSON.stringify(e)).join(',\n') +'\n]') + '\n');
