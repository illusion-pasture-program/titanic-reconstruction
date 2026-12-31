// Works out the machinery runs, checks them, and writes fresh/crew/runs/machinery.json
import fs from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {held} from './held-courses.mjs';
const R = 'fresh/';
const {half} = await import('file:///' + R + 'ship/sheets.mjs');
const {deckZ} = await import('file:///' + R + 'ship/plan.mjs');
const {plan} = await import('file:///' + R + 'ship/plan.mjs'), DRIVE = plan.machinery.drive, VOLUTE = 1.42, SEAT = 2.12;
// The upright pumps in pairs along the sides of the engine room, as machinery-engines.mjs
// sets them down: {x, y, the bow that feeds the pair, the middle of that bow}.
const PUMPS = s => DRIVE.gear.filter(q => /feed pump|hotwell pump/.test(q.id) && Math.sign(q.y) === s), RANGE = x => 12.55 + (x - 92.6) / 9.6 * .2;
const pumpOf = s => k => { const q = typeof k === 'string' ? PUMPS(s).find(q => q.id.endsWith(k)) : k, y = +(q.y - s * .16).toFixed(3), x = +q.x.toFixed(3), tag = q.id.toLowerCase().replaceAll(' ', '-'); return {x, y, tag, id: `steam/aux-bow-${tag}`, at: [x, y, 6.11]}; };
const SB = 'Shipbuilder 1911', VI = `${SB}, Plate VI`, VII = `${SB}, Plate VII`, VIII = `${SB}, Plate VIII`;
const BH = {M: 65.017, L: 81.382, K: 102.413, J: 113.386, H: 131.674, G: 149.047, F: 166.421, E: 183.794};
const all = [], r3 = v => +v.toFixed(3), P = p => p.map(r3);
const thing = (id, sys, what, at, o) => all.push({id, sys, what, at: P(at), ...o, ...(o.joints ? {joints: Object.fromEntries(Object.entries(o.joints).map(([k, v]) => [k, P(v)]))} : {})});
const run = (id, sys, what, path, size, bore, o) => {
  path = path.map(P); const through = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i], path[i + 1]], at = t => P(a.map((v, k) => v + (b[k] - v) * t));
    for (const [n, x] of Object.entries(BH)) if ((a[0] - x) * (b[0] - x) < 0) through.push({what: `bulkhead ${n}`, at: at((x - a[0]) / (b[0] - a[0])), by: 'flanged piece', d: r3(size * 1.35)});
    for (const d of ['G', 'F', 'E', 'D']) { const f = p => p[2] - deckZ(d, p[0], p[1]), u = f(a), v = f(b); if (u * v < 0) through.push({what: `deck ${d}`, at: at(u / (u - v)), by: 'casing opening or sleeve, to be checked', d: r3(size * 1.35)}); }
  }
  all.push({id, sys, what, path, bend: o.bend ?? r3(size * 1.5), size, bore, flange: {d: r3(size * 1.3), every: o.every ?? 5, thick: .06}, hold: {by: o.by ?? 'hanger', every: 3, dir: o.dir ?? [0, 0, 1], reach: o.reach ?? 2}, through, seen: o.seen ?? 'all', fails: ['cut'], ...Object.fromEntries(Object.entries(o).filter(([k]) => !['bend', 'by', 'dir', 'reach', 'every', 'seen'].includes(k)))});
};
const lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), S = [[1, 'port'], [-1, 'stbd']];

// ---- boiler rooms
const ROOM = {6: 191.749, 5: 175.201, 4: 157.799, 3: 140.675, 2: 121.971}, HX = r => ROOM[r] - 1.45, ACROSS = 7.57;
for (const [s, n] of S) {
  const taper = {6: [.223, .33], 5: [.334, .45], 4: [.417, .54], 3: [.486, .61], 2: [.508, .66]};
  for (const r of [6, 5, 4, 3]) run(`steam/main-${n}-${r}`, 'steam', 'main', [[HX(r), 4.51 * s, 7.84], [HX(r - 1), 4.51 * s, 7.84]], taper[r][1], taper[r][0], {from: [`steam/header-${n}-${r}`, ...(r < 6 ? [`steam/main-${n}-${r + 1}`] : [])], evidence: `${VI}, ${SB}, Fig. 44`, status: r === 3 ? 'sister' : 'inferred', note: 'Line: measured in rooms 1 and 2, y 4.51 to 4.55, z 7.84, carried forward straight. Bore forward of room 3 inferred: the text says only that the pipe grows toward the engine room; here area goes with the boilers served.'});
  const J0 = [HX(2), 4.51 * s, 7.84], J1 = [118.18, 4.29 * s, 7.88], J2 = [BH.J, 3.71 * s, 8.02], EV = [103.14, 2.59 * s, 9.62];
  run(`steam/main-${n}-2`, 'steam', 'main', [J0, J1, J2, EV], .66, .508, {bend: 1.2, from: [`steam/main-${n}-3`, `steam/header-${n}-2`, `steam/riser-${n}-1`], evidence: `${VI}: bare pipe .56, flanges .78; Fig. 44`, status: 'sister', note: 'Measured. Bellows joints each side of J and at x 119.8 to 121. Lagging .05 inferred. Rises aft to clear the exhaust pipes.'});
  for (const r of [6, 5, 4, 3, 2]) {
    const wing = r === 6 ? 7.967 : 10.623;
    // Level from valve to valve at ACROSS, .37 over the crown (Fig. 44), and up into the tee
    // of the main as machinery-joints.mjs `tee` casts its neck: from y on the side k.
    const neck = (y, k) => { const n0 = Math.abs(y - 4.51), reach = n0 < 1.1 ? n0 - .36 : .62; return [[HX(r), y * s, ACROSS], [HX(r), (4.51 + k * Math.min(reach / 2, taper[r][1] / 2 * .9)) * s, ACROSS], [HX(r), 4.51 * s, 7.84]]; };
    const wingwards = r === 6 ? neck(wing, 1) : [[HX(r), wing * s, ACROSS], ...neck(5.311, 1).slice(1)];
    run(`steam/header-${n}-${r}`, 'steam', 'branch', wingwards, .26, .20, {bend: .3,from: [`steam/boiler-${r}-${n}-wing`, ...(r === 6 ? [] : [`steam/boiler-${r}-${n}-inner`])] /* it passes over the valve of the inner boiler and takes its steam too */, evidence: `${VI}; ${SB}, Fig. 44: athwart pipe on the boiler crowns, .28 outside`, status: r === 2 ? 'sister' : 'inferred', note: 'Stop valves on the crowns. Bore inferred.'});
    const inner = r === 6 ? 2.656 : 5.311;
    thing(`steam/boiler-${r}-${n}-wing`, 'steam', 'boiler', [ROOM[r], wing * s, 4.798], {from: ['boiler'], joints: {steam: [HX(r), wing * s, ACROSS]}, evidence: VI, status: 'measured', note: 'Fed from the taps of its room, fresh/feed-tap-*; the last metres from the feed mains to each boiler are not drawn in anything opened, so no joint is given.'});
    thing(`steam/boiler-${r}-${n}-inner`, 'steam', 'boiler', [ROOM[r], inner * s, 4.798], {from: ['boiler'], joints: {steam: [HX(r), inner * s, ACROSS]}, evidence: VI, status: 'measured'});
    if (r === 6) run(`steam/header-${n}-6b`, 'steam', 'branch', neck(2.656, -1), .26, .20, {bend: .3, from: [`steam/boiler-6-${n}-inner`], to: [`steam/main-${n}-6`], evidence: `${SB}, Fig. 44, as room 2`, status: 'inferred'});
    else if (s > 0) {
      thing(`steam/boiler-${r}-centre`, 'steam', 'boiler', [ROOM[r], 0, 4.798], {from: ['boiler'], joints: {steam: [HX(r), 0, ACROSS]}, evidence: VI, status: 'measured'});
      const two = r === 2; // Plate VI draws it in room 2 only: there it goes to the starboard main
      run(`steam/header-${r}-centre`, 'steam', 'branch', neck(0, -1).map(([x, y, z]) => [x, two && y ? -y : y, z]), .26, .20, {bend: .3, from: [`steam/boiler-${r}-centre`], to: [`steam/main-${two ? 'stbd' : n}-${r}`], evidence: two ? `${VI}, plan of room 2: from the valve of the centre boiler to a flange on the starboard main; ${SB}, Fig. 44` : `${SB}, Fig. 44`, status: two ? 'sister' : 'inferred', note: two ? 'Bore inferred.' : 'Which of the two mains takes the centre boiler is not settled in this room; port, as machinery-steam.mjs draws it.'});
    }
  }
  // room 1, single ended
  // The valves stand .87 abaft the middle of the boilers (VI). The main has risen far over
  // them, so one pipe comes up under it from a tee on the line of the valves.
  const X1 = 105.288 - .87, t1 = (BH.J - X1) / (BH.J - 103.14), m1 = lerp(J2, EV, t1), hub = [X1, m1[1], ACROSS];
  run(`steam/header-${n}-1`, 'steam', 'branch', [[X1, 10.623 * s, ACROSS], hub], .26, .16, {from: [`steam/boiler-1-${n}-wing`, `steam/boiler-1-${n}-inner`], evidence: `${VI}; ${SB}, Fig. 44`, status: 'inferred'});
  run(`steam/riser-${n}-1`, 'steam', 'branch', [hub, m1], .26, .20, {from: [`steam/header-${n}-1`, ...(s > 0 ? ['steam/header-1-centre'] : [])], evidence: `${VI}; ${SB}, Fig. 44`, status: 'inferred'});
  thing(`steam/boiler-1-${n}-wing`, 'steam', 'boiler', [105.288, 10.623 * s, 4.798], {from: ['boiler'], joints: {steam: [X1, 10.623 * s, ACROSS]}, evidence: VI, status: 'measured', note: 'Not alight on the voyage (Dillon 3749, 3955).'});
  thing(`steam/boiler-1-${n}-inner`, 'steam', 'boiler', [105.288, 5.311 * s, 4.798], {from: ['boiler'], joints: {steam: [X1, 5.311 * s, ACROSS]}, evidence: VI, status: 'measured'});
  if (s > 0) {
    thing('steam/boiler-1-centre', 'steam', 'boiler', [105.288, 0, 4.798], {from: ['boiler'], joints: {steam: [X1, 0, ACROSS]}, evidence: VI, status: 'measured'});
    run('steam/header-1-centre', 'steam', 'branch', [[X1, 0, ACROSS], hub], .26, .16, {from: ['steam/boiler-1-centre'], evidence: `${VI}; ${SB}, Fig. 44`, status: 'inferred', note: 'To port as in the other rooms: which side is not known.'});
  }
  // K to the engines
  thing(`steam/emergency-stop-${n}`, 'steam', 'valve', EV, {from: [`steam/main-${n}-2`], evidence: `${VI}; text p. 0240`, status: 'sister', note: 'Quick-closing, balanced; forward face of K.'});
  // Read again on the large elevation and plan of the engine room (crew/props/engine-steam.md):
  // steam comes in low through the side of the separator (Plate VI, z 9.45 to 9.62 at K) and
  // leaves above it through the stop valve, level at z 10.48, under the exhaust and over the
  // heads of the columns, to a flange before the throttle, whose casting turns up.
  const SV = [101.5, 2.55 * s, 9.62], HIGH = 10.48, IN = [93.533, 3.152 * s, HIGH], OUT_SV = [100.98, 2.589 * s, HIGH], CR = [101.5, 2.03 * s, HIGH], DR = [101.5, 2.55 * s, 7.56];
  run(`steam/main-${n}-K`, 'steam', 'main', [EV, SV], .66, .508, {from: [`steam/emergency-stop-${n}`], evidence: `${VI}, ${VIII}`, status: 'sister', note: 'Plate VI gives z 9.45 to 9.62 at K: it enters the side of the separator. The height of 10.5 on Plate VII is that of the pipe that leaves above.'});
  thing(`steam/stop-separator-${n}`, 'steam', 'valve', SV, {from: [`steam/main-${n}-K`], needs: [], joints: {in: SV, out: OUT_SV, cross: CR, drain: DR}, evidence: `${VII}, ${VIII}, Fig. 53`, status: 'sister', note: 'Separator .95 across, z 7.56 to 10.1, and on it the stop valve 21 1/2 in, cover at z 10.89. Hand wheel worked from the starting platform.'});
  run(`steam/er-${n}`, 'steam', 'main', [OUT_SV, IN], .62, .508, {from: [`steam/stop-separator-${n}`], to: [`steam/throttle-${n}`], evidence: `${VII}, ${VIII}: .574 outside, axis z 10.50; under the exhaust pipe`, status: 'sister', note: 'Joint with a gland at x 100.3 to 101, flanges at x 97.0 and 93.55. Lagging .023 inferred. .02 lower than read, to clear the exhaust.'});
  // Receivers, outboard (VII, VIII, Fig. 53), and the drains of the cylinders: u forward of
  // the middle of the engine, v outboard of its shaft, as in machinery-engines.mjs.
  const at = (u, v, z) => P([91.834 + u + .0113 * v, s * (5.011 - .0113 * u + v), z]), own = {joints: {}}, from = (k, p) => (own.joints[k] = p), PLAIN = {lp2: -.84, ip: -.84, hp: .84, lp1: 1.25}; // the last clear of the exhaust of the dynamos
  thing(`steam/throttle-${n}`, 'steam', 'valve', at(1.13, -1.67, 11.54), {from: [`steam/er-${n}`], joints: {in: IN, out: from('steam', at(1.13, -1.00, 11.54))}, evidence: `${VII}, ${VIII}`, status: 'sister', note: 'Equilibrium valve bolted to the steam flange of the high-pressure cylinder, .77 across, z 10.9 to 12.2, a cast elbow under it, with a Brown engine.'});
  run(`steam/receiver-${n}-ip`, 'steam', 'main', [from('hpOut', at(.92, 1.26, 11.31)), at(.68, 1.50, 11.31), at(-.28, 1.50, 11.31), from('ipIn', at(-.51, 1.27, 11.31))], .78, .73, {bend: .78, from: [`steam/engine-${n}`], to: [`steam/engine-${n}`], evidence: `${VII}, ${VIII}, Fig. 53; flanges: PORTS in ship/engine/cylinders.mjs`, status: 'sister', note: 'High-pressure cylinder to the intermediate: two half elbows from flanges at 45 degrees, and between them a joint with a gland.'});
  // Out of the two rectangles of Fig. 55 into two pipes, one over the other, to both low-pressure chests.
  for (const [k, j, z, z0] of [['', '', 12.29, 12.505], ['-lower', 'Lower', 10.63, 10.21]]) {
    run(`steam/receiver-${n}-take${k}`, 'steam', 'main', [from('ipOut' + j, at(-1.055, 1.48, z0)), at(-1.055, 2.15, z)], .66, .60, {bend: 0, from: [`steam/engine-${n}`], evidence: `${VII}, ${VIII}, Fig. 53, Fig. 55`, status: 'sister', note: 'Neck of the ribbed casting on the rectangular flange of the intermediate cylinder.'});
    run(`steam/receiver-${n}-lp${k}`, 'steam', 'main', [from('lp2In' + j, at(-5.27, 1.65, z)), at(-5.27, 2.15, z), at(5.35, 2.15, z), from('lp1In' + j, at(5.35, 1.65, z))], .66, .60, {bend: .47, cast: [{corner: 1, from: `${VIII}: outer line .78, inner .12; with Fig. 54`, read: .45}, {corner: 2, from: `${VIII}: outer line .70, inner .08`, read: .39}] /* elbows cast in a mould: tighter than a bent pipe may be */, from: [`steam/receiver-${n}-take${k}`], to: [`steam/engine-${n}/chest-aft`, `steam/engine-${n}/chest-fwd`], evidence: `${VII}, ${VIII}: .65 across, 2.15 outboard, Fig. 53`, status: 'sister', note: 'Intermediate cylinder to both low-pressure cylinders. A joint with a gland at each end, u -4.8 to -4.2 and 4.3 to 4.8.'});
  }
  // What gathers in the separator and in the lower receiver runs to the nearest drain of a cylinder.
  { const fall = (id, path, o) => run(id, 'steam', 'branch', path, .05, .035, {bend: .1, status: 'inferred', evidence: 'usual practice: separators and receivers are drained to the hotwell', ...o});
    fall(`steam/drain-${n}-separator`, [DR, [101.5, 2.55 * s, 7.22], [101.3, 6.6 * s, 7.16], at(9.034, 2.11, 7.10)], {from: [`steam/stop-separator-${n}`], to: [`steam/drain-${n}-lp1`], note: 'Through a steam trap. Way inferred.'});
    for (const [k, u, to, v] of [['aft', -5.2, 'ip', -3.946], ['fwd', 5.28, 'hp', 3.904]]) {
      thing(`steam/receiver-pot-${n}-${k}`, 'steam', 'drain pot', at(u, 2.34, 9.67), {from: [`steam/receiver-${n}-lp-lower`], joints: {in: own.joints[k === 'aft' ? 'lp2InLower' : 'lp1InLower'], out: at(u, 2.34, 9.34)}, evidence: 'Fig. 54: an upright pot with a bolted cover under the lower elbow', status: 'sister', note: 'What it is for is inferred: it takes the water of the receiver.'});
      fall(`steam/drain-${n}-receiver-${k}`, [at(u, 2.34, 9.34), at(u, 2.34, 9.08), at(v, 2.11, 8.98)], {from: [`steam/receiver-pot-${n}-${k}`], to: [`steam/drain-${n}-${to}`], note: 'Way inferred.'});
    } }
  for (const [k, j] of [['aft', 'lp2In'], ['fwd', 'lp1In']]) thing(`steam/engine-${n}/chest-${k}`, 'steam', 'valve chest', own.joints[j], {joints: {in: own.joints[j], lower: own.joints[j + 'Lower']}, from: [`steam/receiver-${n}-lp`, `steam/receiver-${n}-lp-lower`], evidence: `${VII}, ${VIII}`, status: 'sister', note: 'Of a low-pressure cylinder.', part: `machinery-engine-${n === 'port' ? n : 'starboard'}`});
  for (const [k, u] of [['lp2', -7.743], ['ip', -3.106], ['hp', 3.064], ['lp1', 7.784]]) { // Beside the column, out along the flare of its foot, and upright through the plates outside the bed, clear of all iron (crew/props/engine-cylinders.md).
    const y = 8.48, a = u + PLAIN[k] + ({lp1: .2, ip: -.25 /* past steam/refrigerator-2-exhaust */}[k] ?? 0), low = z => { const x = at(a, y - 5.011, z)[0]; return P([x, y * s, z]); }; run(`steam/drain-${n}-${k}`, 'steam', 'branch', [from(`drain-${k}`, at(u + PLAIN[k], .20, 9.87)) /* from the bottom of the cylinder, on the side without a chest, clear of its feet */, at(u + PLAIN[k], 2.11, 9.86) /* outside salt/hot/rise */, at(u + PLAIN[k], 2.11, 6.75), low(4.3), low(2.12)], .04, .03, {bend: .1, from: [`steam/engine-${n}`], to: [`fresh/hotwell-in-${n}`], evidence: 'usual practice: cylinder drains led back to the hotwell', status: 'inferred', note: 'Way inferred.'}); }
  thing(`steam/engine-${n}`, 'steam', 'engine', [91.834, 5.011 * s, 3.685], {from: [`steam/throttle-${n}`], joints: {fwdLP: at(6.70, -1.64, 11.47), aftLP: at(-6.69, -1.64, 11.47), ...own.joints}, evidence: `${VII}, ${VIII}`, status: 'measured', part: `machinery-engine-${n === 'port' ? n : 'starboard'}`});
  // exhaust
  const E1 = [86.3, 2.27 * s, 11.47], OUT = [6.70, -6.69].map(u => at(u, -1.64, 11.47)); // height of the axis: elevation, z 11.47
  run(`steam/exhaust-${n}-fwd`, 'steam', 'main', [OUT[0], [OUT[0][0], 2.2 * s, 11.47], E1], 1.22, 1.067, {bend: .95, cast: [{corner: 1, from: `${VIII}: outer line 1.58, inner .31`, read: .95}], from: [`steam/engine-${n}`], evidence: `${VII} 1.12 outside, ${VIII} 1.26, Fig. 53`, status: 'sister', note: 'Forward low-pressure cylinder only.'});
  run(`steam/exhaust-${n}-aft`, 'steam', 'main', [E1, [85.65, 2.29 * s, 11.47], [81.38, 2.47 * s, 10.2], [79.45, 2.48 * s, 9.9]], 1.65, 1.549, {bend: 2.5, from: [`steam/exhaust-${n}-fwd`, `steam/exhaust-${n}-lp2`], evidence: `${VII}, ${VIII}; text: 61 in`, status: 'sister', note: 'Falls aft through L. Bellows at x 82.1 and 86.2.'});
  run(`steam/exhaust-${n}-lp2`, 'steam', 'branch', [OUT[1], [OUT[1][0], 3.1 * s, 11.47], [OUT[1][0], 2.312 * s, 11.314]], 1.22, 1.067, {from: [`steam/engine-${n}`], evidence: VIII, status: 'sister', note: 'Aft low-pressure cylinder.'});
  thing(`steam/changeover-${n}`, 'steam', 'valve', [79.45, 2.48 * s, 9.9], {from: [`steam/exhaust-${n}-aft`], joints: {in: [79.45, 2.48 * s, 9.9], turbine: [79.45, 2.48 * s, 6.64], condenser: [78.3, 3.3 * s, 9.83]}, evidence: `${VII}, ${VIII}, Fig. 51`, status: 'sister', note: 'Body z 9.10 to 11.76, leg with strainer 2.23 across down to z 5.28, lever pivot z 12.44, Brown engine on L at (80.9, 0, 6.1 to 10.35).'});
  run(`steam/turbine-in-${n}`, 'steam', 'main', [[79.45, 2.48 * s, 6.64], [75.6, 2.46 * s, 6.64]], 1.65, 1.549, {from: [`steam/changeover-${n}`], to: ['steam/turbine'], evidence: VII, status: 'sister', note: 'Bellows at x 78.0.'});
  run(`steam/bypass-${n}`, 'steam', 'main', [[78.3, 3.3 * s, 9.83], [73.5, 6.17 * s, 8.94]], 1.82, 1.7, {from: [`steam/changeover-${n}`], to: [`steam/condenser-${n}`], evidence: `${VII}, ${VIII}`, status: 'sister', note: 'Bore inferred from the outside width.'});
  run(`steam/eduction-${n}`, 'steam', 'main', [[69.8, 2.6 * s, 7.0], [69.8, 5.1 * s, 7.0]], [3.0, 2.6], [2.59, 2.4], {side: [1, 0, 0], bend: .2, from: ['steam/turbine'], evidence: `${VIII}, Fig. 51; text: sluice 8 ft 6 by 10 ft 6`, status: 'sister', note: 'Sluice with electric gear, motor at (73.0, 0, 11.6). In the plates the trunk lies at a slant; the model has the shape.'});
  const F = [72.9, 8.55 * s, 9.1]; // a little inside the shell of the condenser
  const wa = {}, pumps = pumpOf(s);
  // circulating water
  // The two pumps of a condenser face each other (VIII): their casings at x 72.9 and 75.3,
  // the engines and the sea valves at the outer ends. VOLUTE and the heights over SEAT belong to the kind
  // machinery/circulating-pump in machinery-turbine.mjs.
  for (const [k, xi, way, j] of [['a', 69.5, 1, (x, y) => [[x, y, 5.6], [x, 8.6 * s, 5.6]]], ['b', 78.86, -1, (x, y) => [[x, y, 5.6], [x, 8.3 * s, 5.6], [73.0, 6.3 * s, 5.6]]]]) {
    const p = DRIVE.circulating.find(q => Math.sign(q.y) === s && Math.abs(q.x - (way > 0 ? 71.4 : 76.6)) < 1), xp = r3(p.x + way * VOLUTE), yp = r3(p.y), xs = r3(p.x - way * .95), top = [xs, yp, r3(SEAT + 2.42)], y0 = 8 * s, xa = way > 0 ? 66.6 : 78.9, bed = SEAT + .2, up = r3(SEAT + 2.353);
    run(`salt/circ-in-${n}-${k}`, 'salt', 'main', [[xi, yp, 1.55], [xi, yp, 2.9]], .80, .737, {outlet: true, from: ['sea'], evidence: `${VIII}, Fig. 51; text: 29 in`, status: 'inferred', note: 'Place of the sea valves from Plate VIII; heights inferred. The inlet goes on through the double bottom to the shell: hull to place the chest.'});
    run(`salt/circ-bed-${n}-${k}`, 'salt', 'main', [[xi, yp, bed], [xp, yp, bed]], [.88, .30], [.84, .26], {side: [0, 1, 0], seen: [], from: [`salt/circ-in-${n}-${k}`], evidence: VIII, status: 'inferred', note: 'From the sea valve at the outer end of the pump to its casing at the inner end. The plate shows no pipe between them, so the water goes through the bed.'});
    run(`salt/circ-${n}-${k}`, 'salt', 'main', [[xp, yp, up], ...j(xp, yp)], .80, .737, {bend: .8, from: [`salt/circ-pump-${n}-${k}`], to: [`steam/condenser-${n}`], evidence: VIII, status: 'inferred', note: 'Plan from Plate VIII, heights inferred.'}); wa[k] = j(xp, yp).at(-1);
    thing(`salt/circ-pump-${n}-${k}`, 'salt', 'pump', [xp, yp, SEAT + 1.12], {from: [`salt/circ-bed-${n}-${k}`], needs: [`steam/aux-circ-${k}-${n}`], joints: {steam: top, in: [xp, yp, bed], out: [xp, yp, up]}, evidence: `${VIII}, Fig. 63`, status: 'measured', note: 'Plan measured. Its height is inferred: as wide as the plate draws it, the bed clears the turn of the bilge from z 2.12 up.', part: 'machinery-tr-auxiliaries'});
    run(`steam/aux-circ-${k}-${n}`, 'steam', 'branch', [[xa, y0, 10.1], [xa, y0, 7.6], [xa, yp, 7.6], [xs, yp, 7.6], top], .12, .08, {from: [`steam/aux-${n}`], evidence: 'text: steam-driven pumps', status: 'inferred', note: 'Outboard past the end of the condenser and clear of its discharge.'});
  }
  thing(`steam/condenser-${n}`, 'steam', 'condenser', [70.4, 7.1 * s, 5.5], {from: [`steam/eduction-${n}`, `steam/bypass-${n}`], needs: [`salt/circ-${n}-a`], joints: {eduction: [69.8, 5.1 * s, 7.0], bypass: [73.5, 6.17 * s, 8.94], drain: [70.4, 7.08 * s, 3.06], wa: wa.a, wb: wa.b, out: F}, evidence: `${VIII}, Fig. 51`, status: 'measured', part: `machinery-condenser-${n === 'port' ? n : 'starboard'}`});
  run(`salt/circ-out-${n}`, 'salt', 'main', [F, [77.95, 8.55 * s, 9.3], [77.95, (half(77.95, 9.37) - .02) * s, 9.37]], 1.07, .95, {bend: 1.3, from: [`steam/condenser-${n}`], to: ['sea'], outlet: true, evidence: `${VIII}, Fig. 51`, status: 'sister', note: 'Two valves abreast at x 77.45 and 78.44, y 12.5, before the side.'});
  // condensate
  // A stem from the condenser, and a branch to the barrel of each of the two air pumps.
  // The steam barrels stand towards each other, the delivery leaves at the far ends.
  const ya = 4.22 * s, zb = 2.30 /* over the ballast main and the pipe of the fresh-water tanks */, zo = 2.55, zs = 4.25, xp = s > 0 ? 68.98 : 68.92; // at the wall of the steam barrel; the starboard pump stands .07 further aft
  run(`fresh/condensate-${n}`, 'fresh', 'main', [[70.4, 7.08 * s, 3.06], [70.4, 7.08 * s, zb], [70.4, ya, zb]], .40, .33, {bend: .42, from: [`steam/condenser-${n}`], evidence: VIII, status: 'inferred', note: 'One stem to both air pumps.'});
  run(`fresh/condensate-pumps-${n}`, 'fresh', 'branch', [[69.15, ya, zb], [72.05, ya, zb]], .40, .33, {from: [`fresh/condensate-${n}`], evidence: VIII, status: 'inferred'});
  for (const [k, x] of [[1, 68.2], [2, 73.0]]) thing(`fresh/airpump-${n}-${k}`, 'fresh', 'pump', [x, ya, zb], {from: [`fresh/condensate-pumps-${n}`], needs: [`steam/airpump-steam-${n}`], joints: {in: [k === 1 ? 69.15 : 72.05, ya, zb], steam: [k === 1 ? xp : 72.2, ya, zs], out: k === 1 ? [67.22, ya, zo] : [73.55, s > 0 ? 3.82 : -3.88, 2.48] /* inboard, on the wall of the barrel: astern stands the thrust block */}, evidence: `${VIII}, Fig. 64`, status: 'measured', note: 'Weir Dual pump. Places of its joints inferred.', part: 'machinery-tr-auxiliaries'});
  run(`steam/airpump-steam-${n}`, 'steam', 'branch', [[xp, ya, zs], [72.2, ya, zs]], .10, .07, {from: [`steam/aux-airpump-${n}`], evidence: 'text: steam-driven pumps', status: 'inferred'});
  run(`fresh/airpump-lift-${n}`, 'fresh', 'branch', [[67.22, ya, zo], [66.7, ya, zo], [66.7, ya, 5.45], [75.36, ya, 5.45]], .30, .25, {from: [`fresh/airpump-${n}-1`], to: [`fresh/airpump-out-${n}`], evidence: 'Back to the Boilers: air pumps to feed tanks', status: 'inferred'});
  run(`fresh/airpump-out-${n}`, 'fresh', 'main', [[73.55, s > 0 ? 3.82 : -3.88, 2.48], [73.55, 3.34 * s, 2.48] /* under the plates, and up through them */, [73.55, 3.34 * s, 5.45], [74.2, 3.34 * s, 5.45], [75.08, ya, 5.45], [79.9, ya, 5.45], [79.9, 6.6 * s, 5.45]], .30, .25, {from: [`fresh/airpump-${n}-2`], to: [`fresh/feedtank-${n}`], evidence: 'Back to the Boilers: air pumps to feed tanks', status: 'inferred', note: 'Fig. 51 shows a pipe entering the tank by a funnel on top at z 6.4, on the inboard side.'});
  thing(`fresh/feedtank-${n}`, 'fresh', 'tank', [79.93, 7.77 * s, 4.3], {from: [`fresh/airpump-out-${n}`, 'tank'], joints: {in: [79.9, 6.6 * s, 5.45], out: [80.8, 8.2 * s, 2.7]}, evidence: `${VII}, ${VIII}: z 2.5 to 6.2`, status: 'measured', part: 'machinery-tr-auxiliaries'});
  run(`fresh/hotwell-in-${n}`, 'fresh', 'main', [[80.8, 8.2 * s, 2.7], [80.8, 8.48 * s, 2.7], [82.6, 8.48 * s, 2.7], [82.6, 8.48 * s, 2.12], [s > 0 ? 101.395 : 101.4, 8.48 * s, 2.12]] /* outboard of the bed */, .22, .17, {bend: .26, from: [`fresh/feedtank-${n}`], by: 'bracket', dir: [0, 0, -1], evidence: `${VII}, Fig. 53: pipes under the engine-room plates`, status: 'inferred', note: 'Under the engine-room plates, on chairs on the tank top. Goes on to K for the auxiliary feed.'});
  run(`fresh/hotwell-take-${n}`, 'fresh', 'branch', [[94.3, 8.48 * s, 2.12], [94.3, 8.48 * s, 2.7], [94.3, 10.87 * s, 2.7], [94.3, 10.87 * s, 3.53]], .22, .17, {bend: .26, from: [`fresh/hotwell-in-${n}`], to: [`fresh/hotwell-${n}`], by: 'bracket', dir: [0, 0, -1], evidence: `${VII}, Fig. 53`, status: 'inferred', note: 'Up through the plates into the bottom of the tank.'});
  // Every pump of the hotwell and of the feed stands on the plates at z 3.43 with its valve
  // chest inboard: suction low on the chest, delivery high, each from a header along the row.
  const tank = DRIVE.gear.find(q => q.key === 'control' && q.s === s), ZI = 3.74, ZO = 4.12, face = (k, d) => PUMPS(s).filter(q => k.test(q.id)).map(q => ({...pumps(q)})).flatMap(p => [1, 2].map(i => ({p, i, x: r3(p.x + (i === 1 ? -.27 : .27)), y: r3(p.y - s * .31)}))).sort((a, b) => a.x - b.x);
  const group = (k, name, src, yi, yo, dIn, dOut, xo, note) => {
    const l = face(k), ends = [l[0].x, l.at(-1).x];
    run(`fresh/${name}-draw-${n}`, 'fresh', 'main', [[ends[0], yi, ZI], [ends[1], yi, ZI]], dIn, r3(dIn - .04), {from: [src], evidence: `${VIII}: valve chests inboard`, status: 'inferred', note: 'Suction header.'});
    run(`fresh/${name}-delivery-${n}`, 'fresh', 'main', [[ends[0], yo, ZO], [xo ?? ends[1], yo, ZO]], dOut, r3(dOut - .05), {from: l.map(c => `fresh/${c.p.tag}-${c.i}-out`), evidence: `${VIII}: valve chests inboard`, status: 'inferred', note: 'Delivery header.'});
    for (const c of l) {
      const id = `fresh/${c.p.tag}-${c.i}`; run(`${id}-in`, 'fresh', 'branch', [[c.x, yi, ZI], [c.x, c.y, ZI]], .10, .08, {from: [`fresh/${name}-draw-${n}`], to: [id], evidence: VIII, status: 'inferred'});
      thing(id, 'fresh', 'pump', [c.x, c.p.y, 4.3], {from: [`${id}-in`], needs: [`steam/cylinder-${c.p.tag}-${c.i}`], joints: {in: [c.x, c.y, ZI], out: [c.x, c.y, ZO], rod: [c.x, c.p.y, 5.87]}, evidence: `${VIII}, Fig. 53`, status: 'measured', note, part: 'machinery-er-auxiliaries'});
      run(`${id}-out`, 'fresh', 'branch', [[c.x, c.y, ZO], [c.x, yo, ZO]], .10, .08, {from: [id], evidence: VIII, status: 'inferred'});
    }
  };
  const yh = r3(tank.y + s * .58);
  thing(`fresh/hotwell-${n}`, 'fresh', 'tank', [94.3, r3(tank.y), 4.3], {from: [`fresh/hotwell-take-${n}`], joints: {in: [94.3, 10.87 * s, 3.53], out: [94.3, r3(tank.y + s * .44), ZI]}, evidence: VIII, status: 'measured', note: 'Hotwell (control) tank.', part: 'machinery-er-auxiliaries'});
  run(`fresh/hotwell-out-${n}`, 'fresh', 'branch', [[94.3, r3(tank.y + s * .44), ZI], [94.3, yh, ZI]], .22, .17, {from: [`fresh/hotwell-${n}`], evidence: VIII, status: 'inferred'});
  group(/hotwell pump/, 'hotwell', `fresh/hotwell-out-${n}`, yh, yh, .22, .22, null, 'Hotwell pump, 14 by 24 in.');
  // The two filters of a side on their bracket, one header under them and one over them.
  const F2 = DRIVE.gear.filter(q => q.key === 'filter' && q.s === s), ym = r3((F2[0].y + F2[1].y) / 2), xf = r3(F2[0].x), xi = r3(xf - .65), Y2 = F2.map(q => r3(q.y)), fo = [xf, ym, 7.3];
  run(`fresh/filter-in-${n}`, 'fresh', 'main', [[95.14, yh, ZO], [95.14, yh, 5.7], [99.5, yh, 5.7], [99.5, ym, 5.7], [xi, ym, 5.7]], .22, .17 /* all the feed of one engine, as in the pipe from the feed tank: no header on this way is narrower */, {bend: .35, from: [`fresh/hotwell-delivery-${n}`], evidence: 'text, p. 0252', status: 'inferred'});
  run(`fresh/filter-feed-${n}`, 'fresh', 'branch', [[xi, Y2[0], 6.07], [xi, Y2[0], 5.7], [xi, Y2[1], 5.7], [xi, Y2[1], 6.07]], .22, .17, {bend: .17, from: [`fresh/filter-in-${n}`], to: [`fresh/filter-${n}-1`, `fresh/filter-${n}-2`], evidence: VIII, status: 'inferred'});
  F2.forEach((q, i) => thing(`fresh/filter-${n}-${i + 1}`, 'fresh', 'filter', [r3(q.x), Y2[i], 6.43], {from: [`fresh/filter-feed-${n}`], joints: {in: [xi, Y2[i], 6.07], out: [xf, Y2[i], 7.04]}, evidence: `${VII}: on a bracket on K, z 5.92 to 6.94; ${VIII}`, status: 'sister', part: 'machinery-er-auxiliaries'}));
  run(`fresh/filter-out-${n}`, 'fresh', 'branch', [[xf, Y2[0], 7.04], [xf, Y2[0], 7.3], [xf, Y2[1], 7.3], [xf, Y2[1], 7.04]], .24, .20, {bend: .17, from: [`fresh/filter-${n}-1`, `fresh/filter-${n}-2`], evidence: VIII, status: 'inferred'});
  run(`fresh/heater-in-${n}`, 'fresh', 'main', s > 0 ? [fo, [xf, ym, 6.85], [101.65, ym, 6.85] /* clear of the deep stiffeners of K, 101.79 */, [101.65, -4.2, 6.85], [101.65, -4.2, 8.9], [101.65, -4.87, 8.9]] : [fo, [xf, ym, 8.3], [101.65, ym, 8.3] /* under the store on G */, [101.65, -7.7, 8.3]], .24, .20, {bend: .3, from: [`fresh/filter-out-${n}`], to: ['fresh/surface-heater'], evidence: 'Back to the Boilers: filters to surface heater', status: 'inferred', note: s > 0 ? 'Crosses the ship before the after face of K, under the separators and clear of the watertight door and its gear.' : ''});
  // feed pumps
  const yd = 11.48 * s, yo = 11.2 * s;
  run(`fresh/feed-suction-${n}`, 'fresh', 'main', [[100.67, 0, 9.15], [100.67, 4.9 * s, 9.15], [100.67, 4.9 * s, 7.3], [100.67, yd, 7.3], [100.67, yd, ZI]], .30, .25, {from: ['fresh/gravity'], evidence: `${VIII}; text: gravity feed`, status: 'inferred', note: 'Between separators and forward cylinder, over the head room of the guide gallery; down between the columns and on above the filters.'});
  group(/feed pump/, 'feed', `fresh/feed-suction-${n}`, yd, yo, .26, .22, 101.9, 'Feed pump, 14 by 28 in, steam 19 in.');
  // The range over the pumps at the side: a riser from it to a bow over each pair, which
  // takes steam to both. The feed range lies under it and goes through K to room 1.
  run(`steam/aux-er-${n}`, 'steam', 'main', [[92.6, 12.55 * s, 6.65], [102.2, 12.75 * s, 6.65]], .18, .13, {from: [`steam/aux-range-${n}`], evidence: 'text: steam-driven pumps', status: 'inferred', note: 'Both ends blanked.'});
  for (const q of PUMPS(s)) {
    const {x, y, id, tag} = pumps(q); run(`steam/aux-bow-riser-${tag}`, 'steam', 'branch', [[x, RANGE(x) * s, 6.65], [x, y, 6.65], [x, y, 6.11]], .09, .06, {bend: .11, from: [`steam/aux-er-${n}`], evidence: 'text: steam-driven pumps', status: 'inferred'});
    run(id, 'steam', 'branch', [[x - .27, y, 5.87], [x - .27, y, 6.11], [x + .27, y, 6.11], [x + .27, y, 5.87]], .07, .045, {bend: .07, from: [`steam/aux-bow-riser-${tag}`], to: [`steam/cylinder-${tag}-1`, `steam/cylinder-${tag}-2`], evidence: 'text: steam-driven pumps', status: 'inferred'});
    for (const [k, d] of [[1, -.27], [2, .27]]) thing(`steam/cylinder-${tag}-${k}`, 'steam', 'steam cylinder', [x + d, y, 5.87], {from: [id], evidence: VIII, status: 'measured', part: 'machinery-er-auxiliaries'});
  }
  const yf = X => (12.35 + (X - 92.6) / 9.45 * .1969) * s;
  run(`fresh/feed-riser-${n}`, 'fresh', 'branch', [[101.02, yo, ZO], [101.02, yo, 6.2], [101.02, yf(101.02), 6.2]], .11, .08, {bend: .15, from: [`fresh/feed-delivery-${n}`], evidence: 'text: any pump to any main', status: 'inferred'});
  run(`fresh/feed-range-${n}`, 'fresh', 'main', [[92.6, yf(92.6), 6.2], [102.05, yf(102.05), 6.2], ...(s < 0 ? [[102.05, -7.966, 6.2], [102.39, -7.966, 6.2]] : [])], .11, .08, {bend: .14, from: [`fresh/feed-riser-${n}`], evidence: `${VI}: feed lines of boiler room 1 at K, y -7.97`, status: 'inferred', note: s < 0 ? 'Goes on through K to the lines of boiler room 1.' : 'Both ends blanked; port feeds through the cross pipe.'});
  for (const [id, sys, y, z] of [['steam/aux-er', 'steam', 12.55 * s, 6.65], ['fresh/feed-range', 'fresh', yf(92.6), 6.2]]) thing(`${id}-${n}/after-end`, sys, 'cap', [92.6, y, z], {from: [`${id}-${n}`], evidence: 'usual practice', status: 'inferred', note: 'Blank flange past the last pump.', part: 'machinery-er-auxiliaries'});
  if (s < 0) run('fresh/feed-cold', 'fresh', 'main', [[101.4, -8.48, 2.12], [101.4, -8.48, 6.02], [101.4, -7.966, 6.02], [102.39, -7.966, 6.02]], .076, .05, {bend: .09, from: ['fresh/hotwell-in-stbd'], evidence: `${VI}: a third line at K is the auxiliary feed`, status: 'inferred', note: 'Unheated feed for the small lines of the stokeholds.'});
}
// port pumps to the starboard mains
run('fresh/feed-cross', 'fresh', 'main', [[101.65, 11.2, 4.12], [101.65, 11.2, 2.7], [101.65, -12.2, 2.7], [101.65, -12.2, 4.4], [101.65, -13.35, 4.4]] /* clear of the deep stiffeners of K, 101.79 */, .22, .15, {bend: .33, from: ['fresh/feed-delivery-port'], to: ['fresh/feed-main-port'], by: 'bracket', dir: [0, 0, -1], evidence: 'text: any pump to any main', status: 'inferred', seen: [], note: 'Under the engine-room plates forward of the bedplates. A port feed main through K would do as well; Plate VI shows the mains at K to starboard only.'});
for (const [s, n, yk, zk, yb, zb, yr] of [[-1, 'stbd', -12.77, 4.84, -5.03, 4.93, -7.75], [1, 'port', -13.35, 4.4, -5.89, 4.17, -8.2]]) {
  // Before the deep stiffeners of bulkhead K, which begin at x 101.79.
  const p = s < 0 ? [[101.65, -11.2, 4.12], [101.65, -11.2, zk], [101.65, yk, zk]] : [[101.65, yk, zk]];
  p.push([102.9, yk, zk], [102.9, yk, 6.4], [107.75, yk, 6.4], [107.75, yk, zb], [s < 0 ? 108.9 : 108.4, yk, zb], [s < 0 ? 108.9 : 108.4, yb, zb]);
  const d = s < 0 ? 0 : .3;
  for (const r of [2, 3, 4, 5]) { const a = ROOM[r] - 4.3 - d, b = ROOM[r] + 4.3 + d; p.push([a, yb, zb], [a, yr, zb], [a, yr, 6.4], [b, yr, 6.4], [b, yr, zb], [b, yb, zb]); }
  const y6 = s < 0 ? -5.15 : -5.6; p.push([187.4 - d, yb, zb], [187.4 - d, yb, 6.4], [187.4 - d, y6, 6.4], [193, y6, 6.4]);
  const path = p.filter((q, i) => !i || q.some((v, k) => Math.abs(v - p[i - 1][k]) > 1e-6));
  run(`fresh/feed-main-${n}`, 'fresh', 'main', path, .22, .15, {bend: .23, from: [s < 0 ? 'fresh/feed-delivery-stbd' : 'fresh/feed-cross'], evidence: `${VI}: y and z at K, at the bunkers and over the boilers of rooms 1 and 2`, status: 'inferred', note: 'Fixed points measured in rooms 1 and 2 (sister); rooms 3 to 6 repeat them. A third main at K, z 4.5, is the auxiliary feed. Size inferred.'});
  for (const r of [6, 5, 4, 3, 2]) all.push({id: `fresh/feed-tap-${n}-${r}`, sys: 'fresh', what: 'valve', at: P([ROOM[r], r === 6 ? y6 : yr, 6.4]), from: [`fresh/feed-main-${n}`], evidence: VI, status: 'inferred', note: 'Check valves of this room start here; route to each boiler unresolved.'});
}
// heaters
thing('fresh/surface-heater', 'fresh', 'heater', [101.7, -6.3, 8.8], {from: ['fresh/heater-in-port', 'fresh/heater-in-stbd'], needs: ['steam/dynamo-exhaust'], joints: {a: [101.65, -4.87, 8.9], b: [101.65, -7.7, 8.3], out: [102.1, -6.3, 9.34], steam: [101.16, -6.3, 8.3]}, evidence: `${VII}: pear section x 101.06 to 102.30, z 8.0 to 9.64, on a bracket; ${VIII}: y -4.87 to -7.70`, status: 'sister', note: 'Weir Uniflux; starboard side of K also in Halpern, Titanic\u2019s Prime Mover.'});
const D = deckZ('D', 101.5), zc = D + .9;
run('fresh/heater-out', 'fresh', 'main', [[102.1, -6.3, 9.34], [102.1, -6.3, 10.32], [102.1, -1.3, 10.32], [102.1, -1.3, zc], [102.1, -.45, zc]], .26, .22, {bend: .39, from: ['fresh/surface-heater'], to: ['fresh/contact-heater'], evidence: 'Back to the Boilers', status: 'inferred', note: 'Up the engine casing on the after face of K.'});
thing('fresh/contact-heater', 'fresh', 'heater', [101.38, 0, D + 1.6], {from: ['fresh/heater-out'], joints: {in: [102.1, -.45, zc], steam: [101.38, -.83, 18.5], out: [101.38, 0, D]}, needs: ['steam/heater-exhaust'], evidence: `Fig. 53: 1.65 across, from D to .35 above C; ${VIII}: centre (101.38, 0), 1.76 across`, status: 'sister', note: 'Its float regulates the feed pumps. Stands on brackets on K.'});
run('steam/heater-exhaust', 'steam', 'main', [[100.65, -6.9, r3(8.3 - .6 / 3.3 * .35)], [100.65, -6.9, 10.9], [100.65, -1.5, 10.9], [100.65, -1.5, 18.5], [101.38, -1.5, 18.5], [101.38, -.83, 18.5]], .22, .18, {bend: .26, from: ['steam/dynamo-exhaust'], to: ['fresh/contact-heater'], evidence: 'text: exhaust steam heats the feed in both heaters', status: 'inferred', note: 'Up the engine casing beside the feed. A pipe drawn here once left through K and met nothing.'});
run('fresh/gravity', 'fresh', 'main', [[101.38, 0, D], [100.67, 0, 15.5], [100.67, 0, 9.15]], .34, .30, {from: ['fresh/contact-heater'], evidence: 'text: feed falls by gravity to the pumps', status: 'inferred'});
thing('steam/turbine', 'steam', 'turbine', [72.4, 0, 4.41], {from: ['steam/turbine-in-port', 'steam/turbine-in-stbd'], joints: {inPort: [75.6, 2.46, 6.64], inStbd: [75.6, -2.46, 6.64], outPort: [69.8, 2.6, 7], outStbd: [69.8, -2.6, 7], drainPort: [67, .4, 4.9], drainStbd: [67, -.4, 4.9]}, evidence: `${VII}, ${VIII}`, status: 'measured', part: 'machinery-turbine'});
for (const [s, n] of S) run(`steam/drain-turbine-${n}`, 'steam', 'branch', [[67, .4 * s, 4.9], [67, .88 * s, 5], [67, .88 * s, 1.68], [67, 3.7 * s, 1.68], [69.4, 3.7 * s, 1.68], [69.4, 3.7 * s, 2.30], [69.4, 4.22 * s, 2.30]], .044, .03, {bend: .07, from: ['steam/turbine'], to: [`fresh/condensate-pumps-${n}`], evidence: 'usual practice: the turbine casing drains to the suction of the air pumps', status: 'inferred', note: 'Down the after end of the casing and under the plates.'});
run('steam/cross', 'steam', 'main', [[101.5, 2.03, 10.48], [101.5, -2.03, 10.48]], .44, .36, {from: ['steam/stop-separator-port', 'steam/stop-separator-stbd'], evidence: `${VII}: pipe .40, flange .60, at the height of the stop valve; ${VIII}: with a valve at y -1.47; Fig. 53`, status: 'sister', note: 'From valve to valve. Lagging .02 inferred.'});
// auxiliary steam and exhaust
for (const [s, n] of S) {
  run(`steam/aux-${n}`, 'steam', 'main', [[125, 5.89 * s, 8.07], [BH.J, 5.89 * s, 8.23], [103.2, 5.89 * s, 10.1], [101.6, 5.89 * s, 10.1], [101.6, 8.0 * s, 10.1], [65.6, 8.0 * s, 10.1]], .18, .13, {from: ['steam/aux-valve-' + n], evidence: s > 0 ? `${VI}; ${SB}, Fig. 53: a pipe at y 8.0, z 10.3` : 'British report, electrical installation; Halpern', status: 'inferred', note: s > 0 ? 'Forward of K measured on Plate VI (sister). Aft of K inferred: outboard of the receivers, clear of the condensers. Ends at M for the dynamos.' : 'Mirror of port. Takes steam from rooms 1, 2 and 4.'});
  const Y = 8 * s, z0 = 10.1, u = (id, path, d = .12, bore = .08) => run(`steam/aux-${id}-${n}`, 'steam', 'branch', path, d, bore, {from: [`steam/aux-${n}`], evidence: 'text: steam-driven pumps', status: 'inferred'});
  u('range', [[98.9, Y, z0], [98.9, Y, 8.5], [98.9, RANGE(98.9) * s, 8.5], [98.9, RANGE(98.9) * s, 6.65]], .18, .13); // as wide as the range it feeds
  u('airpump', [[71.6, Y, z0], [71.6, 4.85 * s, z0], [71.6, 4.85 * s, 4.25], [71.6, 4.22 * s, 4.25]]);
  thing(`steam/aux-valve-${n}`, 'steam', 'valve', [121.971, 5.89 * s, r3(8.07 + (125 - 121.971) / (125 - BH.J) * .16)], {from: ['boiler'], evidence: VI, status: 'sister', note: 'Auxiliary stop valves of the boilers at x 119.4.'});
}
// Steam for the windlass. Plate V calls the firemen's passage a pipe tunnel too; the only
// large steam user before room 6 is the windlass on the forecastle, whose engines stand
// under it on C. So its pipe leaves the blanked end of the port main and goes that way.
{
  const y = -1.12, z = 5.80 /* over the shaft and beside the raised plate of the watertight doors D */, zc = 21.15, x = 229.2, W = plan.moorings.items.filter(i => i.kind === 'windlass'), xw = r3(W[0].x), INF = {evidence: `Shipbuilder 1911, Plate V: firemen\u2019s passage and pipe tunnel; steam windlass on the forecastle`, status: 'inferred'};
  run('steam/windlass', 'steam', 'main', [[190.299, 4.51, 7.84], [195.95, 4.51, 7.84], [195.95, y, 7.84], [195.95, y, z], [x, y, z], [x, y, zc], [xw, y, zc]], .22, .15, {bend: .4, from: ['steam/main-port-6'], ...INF, seen: 'all', note: 'Drawn in boiler room 6 and in the passage. Its way up from the passage to C, cased in at the after side of bulkhead B, is inferred. Its exhaust is unresolved: no source shows one.'});
  for (const i of W) { const s = i.y > 0 ? 'port' : 'stbd', q = Math.sign(i.y), top = [xw, r3(i.y), 22.6]; if (q > 0) { run('steam/windlass-cross', 'steam', 'branch', [[xw, y, zc], [xw, r3(i.y), zc], top], .16, .10, {bend: .2, from: ['steam/windlass'], to: [`steam/windlass-engine-${s}`], ...INF}); } else run('steam/windlass-stbd', 'steam', 'branch', [[xw - .6, y, zc], [xw - .6, r3(i.y), zc], [xw - .6, r3(i.y), 22.6]], .16, .10, {bend: .2, from: ['steam/windlass'], to: [`steam/windlass-engine-${s}`], ...INF});
    thing(`steam/windlass-engine-${s}`, 'steam', 'engine', [q > 0 ? xw : xw - .6, r3(i.y), 22.6], {from: [q > 0 ? 'steam/windlass-cross' : 'steam/windlass-stbd'], ...INF, note: 'Drives the cable holder over it by a shaft through B. Place on C inferred; not drawn.'}); }
}
run('steam/dynamo-exhaust', 'steam', 'main', [[65.9, -1.05, 5.92], [65.9, -1.05, 7.95], [65.9, -9.6, 7.95], [100.65, -9.6, 7.95], [100.65, -6.3, 8.3], [101.16, -6.3, 8.3]], .40, .33, {bend: .4, from: ['el/dynamo-exhaust'], to: ['fresh/surface-heater'], evidence: 'text: dynamo exhaust, 5 lb, to the surface heater', status: 'inferred', note: 'Joins the stub the model leaves at (64.92, -1.05, 5.92). electrical to confirm that end.'});
// waste steam of room 2, pattern for the rest
run('steam/waste-2', 'steam', 'main', [[121.86, 5.9, 8.5], [121.86, 5.9, 9.44], [121.86, 1.35, 9.44], [121.86, 1.35, 13.5]], .32, .25, {bend: .4, from: ['boiler'], to: ['open air'], evidence: `${VI}; ${SB}, Fig. 44`, status: 'sister', note: 'Safety valves to funnel 3. Above z 13.5 it follows the uptake to the funnel top; not measured. The same in rooms 3 to 6 for funnels 2 and 1.'});

// ---- checks
const by = new Map(all.map(e => [e.id, e])), src = new Set(['boiler', 'tank', 'sea', 'open air', 'battery']); let bad = 0; const say = (...a) => { bad++; console.log(...a); };
if (by.size !== all.length) say('double id');
const seg = (p, a, b) => { const d = b.map((v, k) => v - a[k]), l = d.reduce((s, v) => s + v * v, 0), t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l)); return Math.hypot(...p.map((v, k) => v - a[k] - d[k] * t)); };
const line = (p, e) => Math.min(...e.path.slice(1).map((b, i) => seg(p, e.path[i], b)));
const pts = e => e.path ? [e.path[0], e.path.at(-1)] : Object.values(e.joints ?? {at: e.at});
const joined = (a, b) => Math.min(...pts(a).map(p => b.path ? line(p, b) : Math.min(...pts(b).map(q => Math.hypot(...p.map((v, k) => v - q[k]))))), ...pts(b).map(p => a.path ? line(p, a) : 9));
for (const e of all) for (const k of ['from', 'to', 'needs']) for (const id of e[k] ?? []) {
  if (src.has(id) || id.startsWith('el/')) continue; const o = by.get(id); if (!o) { say('no such id', e.id, k, id); continue; }
  const d = joined(e, o); if (d > .01) say('open joint', e.id, k, id, d.toFixed(3));
}
for (const e of all) if (e.path) e.path.forEach((p, i) => { const w = half(p[0], p[2]) - .12 - (Array.isArray(e.size) ? e.size[0] : e.size) / 2; if (!e.outlet && Math.abs(p[1]) > w) say('outside the shell', e.id, p, w.toFixed(2)); });
const samp = e => { const out = []; e.path.slice(1).forEach((b, i) => { const a = e.path[i], l = Math.hypot(...b.map((v, k) => v - a[k])), n = Math.ceil(l / .05); for (let j = 0; j <= n; j++) out.push(lerp(a, b, j / n)); }); return out; };
const runs = all.filter(e => e.path && !Array.isArray(e.size)), near = e => new Set([...(e.from ?? []), ...(e.to ?? []), ...all.filter(o => ['from', 'to', 'needs'].some(k => o[k]?.includes(e.id))).map(o => o.id)].filter(i => !src.has(i))), linked = (a, b) => { const p = near(a), q = near(b); return p.has(b.id) || q.has(a.id) || [...p].some(i => q.has(i)); };
for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) {
  const [a, b] = [runs[i], runs[j]], need = (a.size + b.size) / 2; if (linked(a, b)) continue; let m = [9]; for (const p of samp(a)) { const d = line(p, b); if (d < m[0]) m = [d, P(p)]; }
  if (m[0] < need && Math.min(...[...pts(a)].map(p => line(p, b)), ...pts(b).map(p => line(p, a))) > .01) say('clash', a.id, b.id, m[0].toFixed(2), '<', need.toFixed(2), m[1]);
}
for (const e of runs) for (const p of samp(e)) for (const [r, x] of Object.entries({...ROOM, 1: 105.288})) for (const y of +r === 6 ? [2.656, 7.967, -2.656, -7.967] : [0, 5.311, 10.623, -5.311, -10.623]) if (Math.abs(p[0] - x) < (+r === 1 ? 1.79 : 3.05) && Math.hypot(p[1] - y, p[2] - 4.798) < 2.4 + e.size / 2) { if (!e.hit) say('in a boiler', e.id, P(p), y); e.hit = 1; }
for (const e of all) delete e.hit;
console.log(all.length, 'entries', runs.length, 'round runs', bad, 'complaints; D at K', D);
if (process.argv[2] === 'write') writeFileSync(R + 'crew/runs/machinery.json', '{\n "role": "machinery",\n "about": ' + JSON.stringify('Closed circuit of steam, exhaust, condensate, feed and circulating water. Axes and shape as RULES section 5. y to port. Stage 2 proposal: joints, shell, boilers and each other checked by script; not checked against decks, columns, floors, fans or other trades. seen "all" means the machinery shows it.') + ',\n "runs": [\n  ' + held('machinery', all).map(e => JSON.stringify(e)).join(',\n  ') + '\n ]\n}\n');
