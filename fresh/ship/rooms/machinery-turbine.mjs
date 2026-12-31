// The turbine engine room: low-pressure turbine, the two main condensers, the
// changeover valves, thrust blocks and pumps.
//
// Places come from the aligned plans. Shapes follow The Shipbuilder 1911:
// Fig. 51 (section), Fig. 58 (turbine casing), Fig. 60 (thrust shaft),
// Fig. 62 (condenser), Figs. 63 and 64 (pumps), and Plates VII and VIII.
import {place, mix} from '../core.mjs';
import {plan, FLOORS} from '../plan.mjs';
import {lineOf} from '../networks.mjs';
import {plates, notches, slope, level} from './machinery-floors.mjs';
import {railing} from '../fittings.mjs';
import {PI, TAU, FIG, PLATE, aim, alongX, alongY, drum, bar, studs, pipe, flange, wheel, valve, limb, lamp, side, skin, deckhead, casing, wells, top, tall, bracket, alone} from './machinery-kit.mjs';
import {gaugeOn, STEAM, VACUUM} from './machinery-gauges.mjs';
import CIRC from '../props/circulating-pump.mjs';
import {turbineShaft} from './machinery-shaft.mjs';
import {shafting} from '../main-engines.mjs';
import {TR_AUX, trPipes, trPumps} from './machinery-aux.mjs';
import {CHANGE_NET, TURBINE_NET, changeover, circulating, laid, turbineRoom as laidTurbineRoom} from './machinery-laid.mjs';
const DRAINS = ['steam/drain-turbine-port', 'steam/drain-turbine-stbd'];

const D = plan.machinery.drive, A = 65.017, B = 81.382, FL = 1.60, AX = 4.41, OLY = 'Olympic';

export function shaftLine(v) {
  const [a, b] = [v.from, v.to], at = x => a.map((k, i) => mix(k, b[i], (x - a[0]) / (b[0] - a[0])));
  return {at, r: v.radius, dir: [b[0] - a[0], b[1] - a[1], b[2] - a[2]]};
}
export {shafting}; // it turns with its screw: main-engines.mjs

const oval = (a, b, r, n = 5) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({length: n + 1}, (_, i) => { const t = (q + i / n) * PI / 2; return [sx * (a - r) + r * Math.cos(t), sy * (b - r) + r * Math.sin(t)]; }));

function turbine(s) {
  s.part({id: 'machinery-turbine', name: 'Exhaust turbine', parent: 'machinery', material: 'machCast', net: DRAINS, evidence: `${FIG('51, 58')}; ${PLATE('VII, VIII')}`, status: 'sister', ship: OLY, note: 'Length and height measured. Flanges, ribs and exhaust box after Fig. 58, Olympic; their number inferred'}, g => {
    g.step = .5; const X = D.turbine.body.x;
    g.at(alongX(X, 0, AX), () => {
      // Casing: exhaust end aft, steam belt forward, joints between.
      g.mat('machCast');
      g.turn([[.52, -3.62], [1.15, -3.60], [1.75, -3.46], [2.25, -3.18], [2.52, -2.85], [2.60, -2.5], [2.60, -1.8], [2.60, -1.0], [2.60, -.30], [2.52, -.18], [2.44, -.12], [2.40, .3], [2.32, .9], [2.24, 1.5], [2.17, 2.0], [2.17, 2.06], [2.42, 2.10], [2.52, 2.24], [2.52, 2.8], [2.42, 2.96], [2.15, 3.02], [1.70, 3.10], [1.25, 3.30], [.95, 3.5], [.52, 3.52]], 52);
      // Ring joints and ribs.
      for (const [z, r] of [[-3.02, 2.52], [-.24, 2.70], [1.02, 2.46], [2.03, 2.34], [3.0, 2.32]]) { g.turn([[r - .22, z - .05], [r, z - .05], [r, z + .05], [r - .22, z + .05]], 52); }
      g.mat('machSteel'); for (const [z, r] of [[-.19, 2.63], [2.08, 2.27]]) studs(g, r, 52, .024, .045, z);
      g.mat('machCast'); for (const [z, r] of [[-2.35, 2.60], [-1.65, 2.60], [-.95, 2.60], [.40, 2.38], [1.5, 2.24], [2.52, 2.52]]) g.turn([[r - .02, z - .022], [r + .09, z - .022], [r + .09, z + .022], [r - .02, z + .022]], 52);
      // Glands.
      for (const [z, d] of [[-3.62, -1], [3.52, 1]]) { g.mat('machBed'); g.at(place(0, 0, z, 0, {tilt: d < 0 ? PI : 0}), () => { g.turn([[.62, 0], [.62, .10], [.52, .12], [.52, .34], [.44, .38], [.28, .40]], 30); studs(g, .57, 14, .02, .035, .10); }); }
    });
    // Steam comes in on either side over the shaft, y 2.46 and z 6.64 (Plate VII). A casting
    // with a dished end takes the pipe and opens inward to the steam belt. Its form is inferred.
    g.mat('machCast'); for (const q of [-1, 1]) {
      const [x, y, z] = lineOf(`steam/turbine-in-${q > 0 ? 'port' : 'stbd'}`).line.at(-1), h = z - AX, R = Math.hypot(y, h), e = [y / R, h / R], u = X + 2.52, ring = d => oval(.40, .78, .30).map(([a, t]) => [u + a, e[0] * d - e[1] * t * q, AX + e[1] * d + e[0] * t * q]);
      g.at(aim([x, y, z], [-1, 0, 0]), () => g.turn([[.82, 0], [.86, 0], [.86, x - u + .42], [.83, x - u + .52], [.70, x - u + .62], [.42, x - u + .70], [0, x - u + .73]], 26)); g.loft([ring(R - .3), ring(2.60), ring(2.54), ring(2.25)], {closeU: true, flip: q < 0});
      g.loft([ring(2.62), ring(2.50)].map(r => { const c = [u, e[0] * 2.56, AX + e[1] * 2.56]; return r.map(p => p.map((v, k) => c[k] + (v - c[k]) * 1.1)); }), {closeU: true, flip: q < 0});
    }
    // Horizontal joint along both sides, with its bolts and lifting lugs.
    g.mat('machCast'); for (const y of [-1, 1]) {
      const edge = [[-3.3, 2.0], [-2.75, 2.60], [-.2, 2.66], [2.0, 2.28], [2.15, 2.62], [2.95, 2.56], [3.35, 1.4]];
      const row = (w, z) => edge.map(([u, r]) => [X + u, y * (r + w), AX + z]);
      g.loft([row(-.2, -.075), row(.16, -.075), row(.16, .075), row(-.2, .075)], {flip: y < 0, creaseRow: [1, 2]});
      g.mat('machSteel'); edge.slice(0, -1).forEach(([u, r], i) => { const [v, q] = edge[i + 1], n = Math.round(Math.hypot(v - u, q - r) / .19); for (let k = 0; k < n; k++) { const t = (k + .5) / n; g.at(place(X + mix(u, v, t), y * (mix(r, q, t) + .08), AX + .075), () => { drum(g, .032, 0, .05, 6); drum(g, .018, .05, .08, 6); }); } }); g.mat('machCast');
    }
    // Feet on a pair of seats.
    g.mat('machBed'); for (const u of [-2.4, 1.5]) for (const y of [-1, 1]) { g.box([X + u - .55, y * 1.15, FL], [X + u + .55, y * 2.45, 2.02], {bevel: .03}); g.mat('machCast'); limb(g, [[2.02, .42, .5, 1.85], [2.5, .36, .42, 1.86], [3.0, .30, .36, 2.05]].map(([z, a, b, w]) => ({c: [X + u, y * w, z], a, b}))); g.mat('machBed'); }
    // Pedestals of the bearings at either end, and the block at the fore end.
    for (const [x0, x1] of [[66.35, 67.75], [76.45, 77.75]]) {
      g.mat('machCast'); for (const y of [-.5, 0, .5]) g.box([x0 + .02, y - .03, 1.86], [x1 - .02, y + .03, 3.95], {step: .6}); for (const z of [2.5, 3.2]) g.box([x0 + .02, -.70, z], [x1 - .02, .70, z + .05], {step: .6});
      limb(g, [[FL, .78, .98], [1.80, .78, .98], [1.86, .62, .82], [3.9, .54, .66], [4.05, .60, .74], [4.36, .60, .74]].map(([z, a, b]) => ({c: [(x0 + x1) / 2, 0, z], a: a * (x1 - x0) / 1.3, b})));
      g.mat('machCast'); const sec = Array.from({length: 13}, (_, i) => { const t = i / 12 * PI; return [.62 * Math.cos(t), AX + .62 * Math.sin(t)]; }), at = x => sec.map(([y, z]) => [x, y, z]);
      g.loft([at(x0 + .06), at(x1 - .06)]); for (const [x, f] of [[x0 + .06, 1], [x1 - .06, 0]]) g.fill(sec, ([y, z]) => [x, y, z], {flip: !!f, step: .4});
      g.mat('machSteel'); for (const x of [x0 + .25, x1 - .25]) for (const y of [-.70, .70]) { g.at(place(x, y, AX - .05), () => { drum(g, .055, 0, .09, 6); drum(g, .032, .09, .16, 8); }); }
      g.mat('brass'); g.at(place((x0 + x1) / 2, 0, AX + .61), () => g.turn([[.09, 0], [.09, .14], [.03, .17], [0, .18]], 14));
    }
    // The rotor where it comes out of the glands, and the shaft on to the electric engine room.
    { const mid = D.driveLines.find(l => !l.s); shafting(g, mid, 66.07, 68.9, [], {radius: .30}); shafting(g, mid, A, 66.2); shafting(g, mid, 75.6, 80.14, [], {z: AX}); }
    // Thrust and adjusting block with the governor gear.
    g.mat('machCast'); limb(g, [[FL, .9, .86], [1.8, .9, .86], [1.86, .74, .7], [4.0, .66, .58], [4.1, .74, .66], [4.35, .74, .66]].map(([z, a, b]) => ({c: [79.0, 0, z], a, b}))); for (const x of [78.5, 79.0, 79.5]) g.box([x - .03, -.74, 1.86], [x + .03, .74, 4.0], {step: .6}); for (const z of [2.5, 3.25]) g.box([78.24, -.72, z], [79.76, .72, z + .05], {step: .6}); g.at(alongX(79.0, 0, AX), () => g.turn([[.28, -.7], [.58, -.68], [.60, -.6], [.60, .6], [.58, .68], [.28, .7]], 30));
    g.mat('machSteel'); g.at(alongX(79.0, 0, AX), () => { studs(g, .46, 10, .025, .05, .69); }); g.mat('machRed'); g.at(alongX(79.95, 0, AX), () => wheel(g, .34, .02, {spokes: 5}));
    for (const id of DRAINS) laid(g, id, {mat: 'machCopper', every: 0});
  });
  s.part({id: 'machinery-eduction', name: 'Exhaust trunks to the condensers', parent: 'machinery-turbine', material: 'machCast', net: ['steam/eduction-port', 'steam/eduction-stbd'], evidence: `${FIG('51, 58')}; ${PLATE('VII')}`, status: 'sister', ship: OLY, note: 'Aslant opening and rise to the hood from Fig. 51; ribs after Fig. 58, Olympic, their spacing inferred. The bend of the trunk between them is inferred'}, g => {
    for (const sg of [1, -1]) g.at(place(70.75, 0, 0, 0, {mirror: sg < 0}), () => {
      // Section along x by the slope; the trunk climbs from the casing.
      const path = [[2.93, 7.14, 1.70, .523], [3.5, 7.9, 1.5, .36], [4.1, 8.55, 1.3, .2], [4.65, 9.05, 1.12, .08], [5.12, 9.375, 1.02, 0]];
      // Box on the casing with its opening set aslant, as in Figs. 51 and 58.
      const box = [[2.5, 4.55], [3.74, 5.62], [2.05, 8.62], [.55, 6.95], [.55, 5.4]], X = 1.86; g.step = .5; g.mat('machCast');
      g.loft([-X, -X / 3, X / 3, X].map(x => box.map(([y, z]) => [x, y, z])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); for (const x of [-X, X]) g.fill(box, ([y, z]) => [x, y, z], {flip: x < 0, step: .5});
      for (const x of [-1.6, -.8, 0, .8, 1.6]) for (const [p, q] of [[box[0], box[1]], [box[2], box[3]]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l * .09, -(q[0] - p[0]) / l * .09], P = [x, p[0], p[1]], d = [0, q[0] - p[0], q[1] - p[1]]; for (const u of [-.02, .02]) g.quad([P[0] + u, P[1], P[2]], d, [0, ...n], {step: .7, back: u > 0}); g.quad([x - .02, p[0] + n[0], p[1] + n[1]], d, [.04, 0, 0], {step: .7}); }
      { const n = [Math.cos(.523), Math.sin(.523)], along = [-Math.sin(.523), Math.cos(.523)], at = (x, v, o) => [x, 2.9 + along[0] * v + n[0] * o, 7.12 + along[1] * v + n[1] * o], rim = (k, o) => oval(X + k, 1.72 + k, .2, 3).map(([p, v]) => at(-p, v, o)); g.loft([rim(-.1, .0), rim(.14, .0), rim(.14, .09), rim(-.1, .09)], {closeU: true, creaseRow: [1, 2]}); g.mat('machSteel'); const R = rim(.08, .09); R.forEach((p, i) => { const q = R[(i + 1) % R.length], m = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / .24)); for (let k = 0; k < m; k++) g.at(aim(p.map((v, d) => mix(v, q[d], k / m)), [0, ...n]), () => drum(g, .028, 0, .045, 6)); }); }
      const rows = path.map(([y, z, h, a]) => { return oval(1.8, h, .28).map(([p, q]) => [-p, y - q * Math.sin(a), z + q * Math.cos(a)]); });
      g.step = .5; g.mat('machCast'); g.loft(rows, {closeU: true});
      for (const t of [.6, 1.6, 2.7, 3.5]) { const i = Math.min(3, Math.floor(t)), f = t - i, r = rows[i].map((p, k) => p.map((v, d) => mix(v, rows[i + 1][k][d], f))), c = r.reduce((q, p) => q.map((v, d) => v + p[d] / r.length), [0, 0, 0]), big = r.map(p => p.map((v, d) => c[d] + (v - c[d]) * (d ? 1.09 : 1.045))), o = big.map(p => [p[0], p[1] + .05, p[2] + .025]); g.loft([r, big, o, r.map(p => [p[0], p[1] + .05, p[2] + .025])], {closeU: true, creaseRow: [1, 2]}); }
      for (const x of [-1.55, -.75, 0, .75, 1.55]) for (const q of [1]) { const line = k => path.map(([y, z, h, a]) => { return [x, y - q * (h + k) * Math.sin(a), z + q * (h + k) * Math.cos(a)]; }); g.loft([line(-.02), line(.10)].map(l => l.map(p => [p[0] - .018, p[1], p[2]])), {both: true}); g.loft([line(-.02), line(.10)].map(l => l.map(p => [p[0] + .018, p[1], p[2]])), {both: true}); g.loft([line(.10).map(p => [p[0] - .018, p[1], p[2]]), line(.10).map(p => [p[0] + .018, p[1], p[2]])], {both: true}); }
    });
  });
}

// Section of a condenser, (outboard, up), anticlockwise.
// The tubes lie in a shield-shaped body under a curved hood: Figs. 51 and 62.
const PEAR = [[6.80, 3.05], [7.36, 3.05], [7.72, 3.28], [8.12, 3.95], [8.5, 4.65], [8.85, 5.35], [9.04, 6.0], [9.08, 6.8], [9.08, 7.6], [9.06, 8.12], [8.9, 8.2], [7.1, 8.2], [5.28, 8.2], [5.12, 8.12], [5.10, 7.6], [5.10, 6.8], [5.14, 6.0], [5.33, 5.35], [5.68, 4.65], [6.05, 3.95], [6.44, 3.28]];
const HOOD = [[5.12, 8.26], [7.1, 8.26], [9.04, 8.26], [9.0, 8.8], [8.82, 9.3], [8.5, 9.75], [8.05, 10.1], [7.45, 10.34], [6.8, 10.46], [6.0, 10.5], [5.12, 10.5]];
const grow = (k, c = [7.09, 6.3], ring = PEAR) => ring.map(([y, z]) => { const l = Math.hypot(y - c[0], z - c[1]); return [y + (y - c[0]) / l * k, z + (z - c[1]) / l * k]; });
function condensers(s) {
  for (const [i, sg] of [1, -1].entries()) s.part({id: `machinery-condenser-${sg > 0 ? 'port' : 'starboard'}`, name: `Main condenser, ${sg > 0 ? 'port' : 'starboard'}`, parent: 'machinery', material: 'machCast', evidence: `${FIG('51, 62')}; ${PLATE('VIII')}`, status: 'sister', ship: OLY, note: 'Plan size measured, shield-shaped section and hood from Figs. 51 and 62. Covers, ribs and seats inferred'}, g => g.at(place(0, 0, 0, 0, {mirror: sg < 0}), () => {
    const c = D.condensers[i], a = c.a + .02, b = c.b - .02, at = (x, k) => grow(k).map(([y, z]) => [x, y, z]); g.step = .5;
    g.mat('machCast'); g.loft(Array.from({length: 8}, (_, k) => at(mix(a + .5, b - .5, k / 7), -.03)), {closeU: true});
    for (const u of [.18, .36, .5, .64, .82]) { const x = mix(a, b, u); g.loft([at(x - .025, -.04), at(x - .025, .06), at(x + .025, .06), at(x + .025, -.04)], {closeU: true, creaseRow: [1, 2]}); }
    for (const [x, d] of [[a + .5, -1], [b - .5, 1]]) {
      const lay = [[.0, -.03], [.0, .08], [.10, .08], [.10, .0], [.28, -.03], [.40, -.14], [.46, -.32]].map(([o, k]) => at(x + d * o, k)); g.mat('machCast'); g.loft(d > 0 ? lay : lay.reverse(), {closeU: true, creaseRow: d > 0 ? [1, 2, 3] : [3, 4, 5]});
      const cap = grow(-.32); g.fill(cap, ([y, z]) => [x + d * .46, y, z], {flip: d < 0, step: .5});
      // Ribs on the covers and the studs of their joint.
      for (const z of [3.9, 4.75, 5.6, 6.5, 7.4]) { const ys = PEAR.map((p, j) => { const q = PEAR[(j + 1) % PEAR.length]; return (p[1] - z) * (q[1] - z) <= 0 && p[1] !== q[1] ? mix(p[0], q[0], (z - p[1]) / (q[1] - p[1])) : null; }).filter(v => v !== null), lo = Math.min(...ys) + .34, hi = Math.max(...ys) - .34; g.box([Math.min(x + d * .45, x + d * .53), lo, z - .025], [Math.max(x + d * .45, x + d * .53), hi, z + .025], {step: .6}); }
      g.mat('machSteel'); const ring = grow(.035); ring.forEach((p, j) => { const q = ring[(j + 1) % ring.length]; for (const t of [.25, .75]) g.at(aim([x + d * .10, mix(p[0], q[0], t), mix(p[1], q[1], t)], [d, 0, 0]), () => drum(g, .024, 0, .04, 6)); });
      g.mat('machBed'); for (const [y, z] of [[7.1, 5.18], [7.1, 6.95]]) g.at(aim([x + d * .46, y, z], [d, 0, 0]), () => { g.turn([[.30, 0], [.30, .05], [.24, .08], [0, .10]], 22); studs(g, .27, 10, .018, .03, .05); });
    }
    g.mat('machBed'); for (const x of [mix(a, b, .22), mix(a, b, .78)]) {
      // Plate girder with lightening holes, and brackets up the sloping sides.
      const web = [[6.0, FL], [9.0, FL], [9.0, 3.3], [8.75, 5.0], [7.9, 3.45], [7.4, 3.0], [6.75, 3.0], [6.3, 3.45], [6.0, 3.3]], hole = [[6.45, 2.0, 7.05, 2.55], [7.3, 2.0, 7.9, 2.55], [8.15, 2.0, 8.75, 2.55]];
      for (const u of [-.14, .14]) g.fill(web, ([y, z]) => [x + u, y, z], {flip: u < 0, step: .5, holes: hole});
      g.loft([web.map(([y, z]) => [x - .14, y, z]), web.map(([y, z]) => [x + .14, y, z])], {closeU: true, creaseCol: web.map((_, k) => k)}); g.box([x - .3, 5.95, FL], [x + .3, 9.05, FL + .05], {step: .7});
    }
    // Hood, bolted down on the body, its mouth towards the turbine.
    const cap = k => grow(k, [7.0, 9.2], HOOD), hd = (x, k) => cap(k).map(([y, z]) => [x, y, z]); g.mat('machCast'); g.loft(Array.from({length: 7}, (_, k) => hd(mix(a + .12, b - .12, k / 6), 0)), {closeU: true, creaseCol: [0, 2, 10]});
    for (const [x, d] of [[a + .12, -1], [b - .12, 1]]) { g.fill(HOOD, ([y, z]) => [x, y, z], {flip: d < 0, step: .5}); g.box([Math.min(x, x + d * .05), 5.2, 9.12], [Math.max(x, x + d * .05), 8.8, 9.18], {step: .7}); g.at(aim([x, 8.0, 8.72], [d, 0, 0]), () => { g.turn([[.2, 0], [.2, .04], [0, .06]], 18); studs(g, .165, 8, .014, .025, .045); }); }
    for (const u of [.2, .4, .6, .8]) { const x = mix(a, b, u); g.loft([hd(x - .022, -.01), hd(x - .022, .08), hd(x + .022, .08), hd(x + .022, -.01)], {closeU: true, creaseRow: [1, 2]}); }
    g.box([a + .02, 5.02, 8.16], [b - .02, 9.16, 8.30], {bevel: .015, step: .6}); g.mat('machSteel'); for (let x = a + .2; x < b - .1; x += .24) for (const y of [5.06, 9.12]) g.at(place(x, y, 8.30), () => drum(g, .026, 0, .04, 6));
    g.mat('brass'); gaugeOn(g, [mix(a, b, .5), 5.05, 7.2], -PI / 2, {...VACUUM, R: .14}); bar(g, [mix(a, b, .43), 5.05, 6.4], [mix(a, b, .43), 5.05, 7.8], .018, 7); for (const z of [6.45, 7.75]) bar(g, [mix(a, b, .43), 5.05, z], [mix(a, b, .43), 5.20, z], .016, 7);
  }));
}

function valves(s) {
  s.part({id: 'machinery-changeover', name: 'Changeover valves and exhaust pipes', parent: 'machinery', material: 'machCast', evidence: `${PLATE('VII, VIII')}; The Shipbuilder 1911, text on the changeover valves`, status: 'sister', ship: OLY, note: 'Places and diameters measured. Outer form of the valve chests inferred', net: CHANGE_NET}, g => {
    for (const sg of [1, -1]) g.at(place(0, 0, 0, 0, {mirror: sg < 0}), () => {
      const x = 79.24, y = 2.54; g.step = .5; g.mat('machCast');
      g.at(place(x, y, 0), () => {
        g.turn([[0, 5.28], [1.0, 5.28], [1.115, 5.4], [1.115, 6.5], [1.115, 7.75], [1.13, 7.95], [1.13, 8.3], /* its leg with the strainer, 2.23 across, goes down to z 5.28: Plate VII */ [1.13, 9.0], [1.13, 9.9], [1.13, 11.0], [1.13, 11.55], [1.28, 11.56], [1.28, 11.66], [1.27, 11.67], [1.27, 11.77], [1.0, 11.80], [.6, 11.95], [.3, 12.0], [.24, 12.2], [0, 12.21]], 40);
        for (const z of [8.65, 9.75, 11.0]) g.turn([[1.12, z - .025], [1.20, z - .025], [1.20, z + .025], [1.12, z + .025]], 40); g.mat('machSteel'); studs(g, 1.20, 30, .024, .045, 11.77); drum(g, .06, 12.2, 13.1, 12); g.mat('machRed'); g.at(place(0, 0, 12.95), () => wheel(g, .34, .02));
        g.mat('machBed'); g.turn([[.16, 12.05], [.30, 12.1], [.30, 12.6], [.16, 12.65]], 16);
      });
      // Strongbacks on the deck, under the foot of its leg.
      g.mat('machPlate'); for (const u of [-.75, .75]) { g.box([x + u - .08, 1.2, 4.98], [x + u + .08, 4.3, 5.28], {step: .7}); for (const w of [1.28, 4.2]) bar(g, [x + u, w, FL], [x + u, w, 4.98], .085, 12, {step: .8}); }
    });
    // From the exhaust pipe of the engine, to the turbine and to the condenser.
    changeover(g, B);
  });
  // Sluice kept between turbine and condenser is not drawn: no picture shows it.
}

function thrust(s) {
  for (const [i, sg] of [1, -1].entries()) s.part({id: `machinery-thrust-${sg > 0 ? 'port' : 'starboard'}`, name: `Thrust block, ${sg > 0 ? 'port' : 'starboard'}`, parent: 'machinery', material: 'machBed', evidence: `${FIG(60)}: two banks of seven collars; ${PLATE('VIII')}`, status: 'sister', ship: OLY, note: 'Collars after Olympic; horseshoes and bed inferred'}, g => {
    const t = D.thrust[i], v = D.driveLines.find(l => l.s === sg), l = shaftLine(v), P = l.at(t.x);
    shafting(g, v, A, B, [66.4, 73.25, 81.05], {collars: t.x}); // the collars turn between the horseshoes
    g.step = .5; g.at(place(P[0], P[1], 0, Math.atan2(l.dir[1], l.dir[0])), () => {
      const z = P[2]; g.mat('machBed'); g.box([-3.6, -.84, FL], [3.6, .84, 1.76], {bevel: .02}); g.box([-3.42, -.80, 1.76], [3.42, -.56, z - .12], {bevel: .03}); g.box([-3.42, .56, 1.76], [3.42, .80, z - .12], {bevel: .03}); g.box([-3.42, -.6, 1.76], [3.42, .6, 2.75], {step: .6});
      for (let u = -3.2; u < 3.3; u += .64) for (const y of [-1, 1]) g.box([u - .02, y * .80, 1.76], [u + .02, y * .90, z - .14], {step: .8});
      g.mat('machCast'); g.box([-3.46, -.90, z - .14], [3.46, -.52, z - .03], {bevel: .015}); g.box([-3.46, .52, z - .14], [3.46, .90, z - .03], {bevel: .015});
      // Horseshoes between the collars, with the side rods and nuts that set them.
      for (const m of [-1.75, 1.75]) {
        for (let k = 0; k < 6; k++) { const u = m + (k - 2.5) * .30, arc = r => Array.from({length: 13}, (_, j) => { const q = j / 12 * PI; return [r * Math.cos(q), r * Math.sin(q)]; }); g.mat('machCast'); g.loft([arc(.37), arc(.68), arc(.68), arc(.37)].map((a, n) => a.map(([y, h]) => [u + (n < 2 ? -.055 : .055), y, z + h])), {creaseRow: [1, 2]}); for (const y of [-1, 1]) g.box([u - .055, y * .62, z - .03], [u + .055, y * .80, z + .14], {bevel: .008}); g.mat('brass'); g.at(place(u, 0, z + .68), () => g.turn([[.03, 0], [.03, .05], [.012, .07], [0, .075]], 8)); }
        g.mat('machSteel'); for (const y of [-.71, .71]) { bar(g, [m - 1.35, y, z + .06], [m + 1.35, y, z + .06], .035, 8); for (let k = 0; k <= 6; k++) g.at(alongX(m + (k - 3) * .30, y, z + .06), () => drum(g, .065, -.045, .045, 6)); }
      }
      // Bearings at the ends and in the middle.
      for (const u of [-3.1, 0, 3.1]) { g.mat('machCast'); g.at(alongX(u, 0, z), () => g.turn([[.34, -.24], [.52, -.23], [.54, -.20], [.54, .20], [.52, .23], [.34, .24]], 28)); g.mat('machSteel'); for (const y of [-.58, .58]) for (const w of [-.12, .12]) g.at(place(u + w, y, z - .03), () => { drum(g, .045, .1, .17, 6); drum(g, .028, 0, .24, 8); }); }
      g.mat('machCopper'); pipe(g, [[-3.1, .50, z + .12], [-3.1, .95, z + .12], [-3.1, .95, z + .8], [3.1, .95, z + .8], [3.1, .95, z + .12], [3.1, .50, z + .12]].map(([u, y, h]) => [u, y * sg, h]), .02, {seg: 6}); /* oil of the two end bearings and the collars between, on the outboard side, fed by oil/to-thrust-* */ for (let k = 0; k < 12; k++) { const u = (k < 6 ? -1.75 + (k - 2.5) * .3 : 1.75 + (k - 8.5) * .3); bar(g, [u, .95 * sg, z + .8], [u, .2 * sg, z + .72], .008, 5); }
    });
  });
}

// Machines of the sides, drawn once each as kinds.
function kinds(s) {
  s.kind('machinery/circulating-pump', {material: 'machGloss', evidence: `${FIG(63)}: circulating pumps with two-cylinder engines`, status: 'sister', ship: OLY, label: 'Circulating pump'}, g => { // along x; volute at -x, its mouth 1.42 abaft the middle; the water comes through the hollow bed
    g.step = .5; g.mat('machBed'); g.box([-2.0, -.56, 0], [2.0, .56, .22], {bevel: .03}); g.box([-1.95, -.48, .2], [1.95, .48, .40], {bevel: .03});
    g.mat('machGloss'); g.at(alongY(-1.05, 0, 1.12), () => { g.turn([[.30, -.36], [.62, -.34], [.86, -.24], [.94, -.1], [.94, .1], [.86, .24], [.62, .34], [.30, .36]], 30); for (const q of [-1, 1]) g.turn([[.0, q * .37 - .01], [.42, q * .37 - .01], [.42, q * .37 + .01], [0, q * .37 + .01]], 24); });
    g.box([-1.75, -.3, .2], [-.4, .3, .55], {bevel: .03}); g.loft([[1.2, .30, .34], [1.7, .34, .37], [2.1, .40, .40], [2.353, .40, .40]].map(([z, a, b]) => Array.from({length: 20}, (_, i) => { const t = i / 20 * TAU; return [-1.42 + a * Math.cos(t), b * Math.sin(t), z]; })), {closeU: true}); // the mouth, tangent to the casing
    g.mat('machSteel'); g.at(alongX(0, 0, .98), () => { drum(g, .07, -.7, 1.95, 12); g.mat('machRed'); g.turn([[.46, -.24], [.55, -.24], [.55, -.12], [.46, -.12], [.46, -.24]], 32); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; bar(g, [.06 * Math.cos(t), .06 * Math.sin(t), -.18], [.48 * Math.cos(t), .48 * Math.sin(t), -.18], .025, 6); } });
    for (const x of [.55, 1.35]) {
      g.mat('machBed'); for (const y of [-1, 1]) for (const u of [-.26, .26]) limb(g, [[.22, .06, .07], [1.2, .05, .06], [1.75, .06, .07]].map(([z, a, b], k) => ({c: [x + u * (1 - k * .15), y * (.40 - k * .08), z], a, b, e: .012})));
      g.mat('machGloss'); g.at(place(x, 0, 0), () => { g.turn([[.10, 1.72], [.36, 1.75], [.36, 1.82], [.30, 1.84], [.30, 2.42], [.36, 2.44], [.36, 2.51], [.22, 2.56], [0, 2.58]], 22); studs(g, .33, 10, .015, .025, 2.51); g.mat('machSteel'); drum(g, .035, 1.2, 1.75, 10); });
      g.mat('machSteel'); bar(g, [x, 0, 1.22], [x + (x > 1 ? .12 : -.12), 0, .98], .045, 8); for (const u of [-.1, .1]) g.box([x + u - .035, -.10, .80], [x + u + .035, .10, 1.16], {bevel: .02});
    }
    g.mat('machGloss'); g.box([.80, -.2, 1.84], [1.10, .2, 2.42], {bevel: .03});
  });
  s.kind('machinery/air-pump', {material: 'machGloss', evidence: `${FIG(64)}: dual air pumps`, status: 'sister', ship: OLY, label: 'Dual air pump'}, g => { // along x, two barrels and a beam
    g.step = .5; g.mat('machBed'); g.box([-1.1, -.55, 0], [1.1, .55, .14], {bevel: .02});
    for (const x of [-.55, .55]) { g.mat('machGloss'); g.at(place(x, 0, 0), () => { g.turn([[.5, .14], [.5, .22], [.43, .24], [.43, 1.18], [.5, 1.2], [.5, 1.28], [.36, 1.34], [.1, 1.4], [.1, 1.5], [0, 1.5]], 26); studs(g, .465, 14, .016, .026, 1.28); g.mat('machSteel'); drum(g, .05, 1.45, x < 0 ? 2.25 : 1.86, 10); bar(g, [0, -.39, 1.78], [0, .39, 1.78], .035, 10); /* the pin that joins the rod to both beams */ }); }
    g.mat('machGloss'); g.at(place(-.55, 0, 0), () => { g.turn([[.08, 2.15], [.30, 2.2], [.30, 2.26], [.25, 2.28], [.25, 2.82], [.30, 2.84], [.30, 2.9], [0, 2.95]], 22); studs(g, .275, 9, .014, .022, 2.9); });
    g.mat('machSteel'); for (const [x, y] of [[-.85, -.3], [-.85, .3], [-.25, -.3], [-.25, .3]]) bar(g, [x, y, 1.28], [x, y, 2.24], .032, 8); g.mat('machBed'); g.box([-.92, -.37, 2.155], [-.18, .37, 2.205], {bevel: .01}); // the plate on the four columns, under the steam cylinder
    g.mat('machBed'); for (const y of [-.34, .34]) { g.box([-.22, y - .06, 1.21], [.22, y + .06, 1.29], {bevel: .01}); /* a bridge across both barrels bears the beam */ limb(g, [[1.28, .12, .035], [1.75, .07, .03]].map(([z, a, b]) => ({c: [0, y, z], a, b, e: .01}))); g.loft([[-.58, .05], [0, .13], [.58, .05]].map(([x, h]) => [[x, y - .03, 1.78 - h], [x, y + .03, 1.78 - h], [x, y + .03, 1.78 + h], [x, y - .03, 1.78 + h]]), {closeU: true, both: true}); } bar(g, [0, -.42, 1.78], [0, .42, 1.78], .05, 10);
    g.mat('machGloss'); g.box([-.2, -.25, .4], [.2, .25, .95], {bevel: .03}); g.box([-1.02, -.2, .42], [-.9, .2, .88], {bevel: .02}); g.box([.9, -.2, .72], [1.0, .2, 1.18], {bevel: .02}); g.box([-.36, -.12, 2.36], [-.26, .12, 2.68], {bevel: .02}); // suction and delivery at the ends, steam chest inboard
  });
  s.kind('machinery/feed-tank', {material: 'machPlate', evidence: PLATE('VIII'), status: 'sister', ship: OLY, note: 'Place and plan size measured; height and form inferred', label: 'Feed tank'}, g => { g.step = .5; g.box([-.885, -1.2, .15], [.885, 1.2, 2.5], {bevel: .02}); for (const z of [.3, 1.0, 1.7, 2.36]) g.box([-.92, -1.235, z], [.92, 1.235, z + .05], {}); for (const x of [-.6, .6]) g.box([x - .08, -1.1, 0], [x + .08, 1.1, .16], {}); g.at(place(.2, .5, 2.5), () => { g.turn([[.27, 0], [.27, .04], [.22, .07], [0, .07]], 18); studs(g, .24, 10, .012, .02, .04); }); g.mat('brass'); bar(g, [-.93, .3, .5], [-.93, .3, 2.2], .012, 6); });
}

function room(s) {
  s.part({id: 'machinery-tr', name: 'Turbine engine room', parent: 'machinery', material: 'machPlate', evidence: PLATE('VII, VIII'), status: 'sister', ship: OLY});
  const part = (key, name, material, evidence, status, note, draw, net) => s.part({id: `machinery-tr-${key}`, name, parent: 'machinery-tr', material, evidence, status, note, ...(status === 'sister' ? {ship: OLY} : {}), ...(net ? {net} : {})}, draw);
  part('floor', 'Turbine-room floor plates', 'machCheck', `${PLATE('VII, VIII')}; ${FIG(51)}: two levels with one tread between`, 'sister', 'Heights measured. Pattern of the plates and the openings round the seats inferred', g => {
    // The floor ends at the after face of bulkhead L; in its doorway lies the sill.
    const [s0, s1] = FLOORS.turbineStep.x, foot = x => side(x, FL) + .03, END = B - .036;
    // Along the turn of the bilge, not straight across it: see the stokeholds.
    const run = Array.from({length: 21}, (_, i) => mix(A + .05, END, i / 20));
    g.mat('cement'); g.fill([...run.map(x => [x, -foot(x)]), ...run.toReversed().map(x => [x, foot(x)])], ([x, y]) => [x, y, FL + .004], {step: 2, holes: notches(B, FL + .01)});
    // Everything heavy stands on the tank top, and the plates are cut round it.
    const X = D.turbine.body.x, holes = [[X - 3.7, -2.55, X + 3.6, 2.55], [66.3, -1.04, 67.8, 1.04], [76.4, -1.04, 77.8, 1.04], [78.05, -.95, 79.95, .95], ...notches(B, FLOORS.turbineForward)];
    for (const c of D.condensers) for (const u of [.22, .78]) { const x = mix(c.a + .02, c.b - .02, u), y = c.y > 0 ? [5.9, 9.1] : [-9.1, -5.9]; holes.push([x - .32, y[0], x + .32, y[1]]); }
    for (const q of [...D.thrust, ...D.circulating, ...D.reaction.airPumps, ...D.feedTanks]) holes.push([q.a - .06, q.lo - .06, q.b + .06, q.hi + .06]);
    // The delivery of each after air pump comes up through the plates beside it.
    for (const n of ['port', 'stbd']) { const [x, y] = lineOf(`fresh/airpump-out-${n}`).path[1]; holes.push([x - .17, y - .17, x + .17, y + .19]); g.mat('machPlate'); for (const [a, b] of [[[x - .21, y - .21], [x - .165, y + .21]], [[x + .165, y - .21], [x + .21, y + .21]], [[x - .21, y - .21], [x + .21, y - .165]], [[x - .21, y + .165], [x + .21, y + .21]]]) g.box([...a, FLOORS.turbineForward - .02], [...b, FLOORS.turbineForward + .012], {}); }
    for (const [a, b, z] of [[A + .05, s0, FLOORS.turbineAft], [s0, s1, FLOORS.turbineStep.z], [s1, END, FLOORS.turbineForward]]) plates(g, a, b, z, {wide: x => side(x, z) - .04, holes, step: .55});
    // Risers of the two steps between the levels.
    g.mat('machPlate'); for (const [x, z0, z1] of [[s0, FLOORS.turbineAft, FLOORS.turbineStep.z], [s1, FLOORS.turbineStep.z, FLOORS.turbineForward]]) { let list = [[-side(x, z0) + .05, side(x, z0) - .05]]; for (const h of holes.filter(h => h[0] < x && h[2] > x)) list = list.flatMap(([p, q]) => h[1] >= q || h[3] <= p ? [[p, q]] : [[p, h[1]], [h[3], q]].filter(k => k[1] - k[0] > .05)); for (const [p, q] of list) { g.quad([x, p, z0], [0, q - p, 0], [0, 0, z1 - z0], {step: .6, back: true}); g.mat('machSteel'); bar(g, [x, p, z1 - .006], [x, q, z1 - .006], .008, 6); g.mat('machPlate'); } }
  });
  part('skin', 'Ship’s side within, turbine room', 'machWhite', 'Hull lines of the aligned plans', 'inferred', 'Frames as usual practice', g => skin(g, A + .05, B - .05, () => FL, x => top('G', x) + .004, {mat: 'machWhite', stringers: [4.6, 6.6]}));
  part('casing', 'Turbine casing within', 'machWhite', 'Openings of the aligned deck plans', 'sister', 'Plating, stiffeners and beams inferred', g => {
    const zG = top('G', 73), w = x => side(x, zG); g.step = .6; deckhead(g, A + .05, B - .05, 0, 0, zG, wells('G', A, B).filter(h => h[2] < 81.3), {wide: w});
    const decks = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'], mine = d => wells(d, A, B).filter(h => h[0] > 64 && h[2] < 81.7);
    let last = zG - .2;
    decks.slice(0, -1).forEach((d, i) => { for (const h of mine(d)) { const x = (h[0] + h[2]) / 2, z1 = top(decks[i + 1], x), nook = plan.cuts.find(c => c.deck === d && c.name === 'Turbine' && c.corner)?.corner;
      if (!nook) casing(g, h[0], h[2], h[1], h[3], last, z1, {every: .9});
      else { // a corner to port is walled off: aft on G, forward higher up, for the round stair of the engineers
        const e = .06, aft = nook.end === 'aft', a = h[0] + e, b = h[2] - e, y0 = h[1] + e, y1 = h[3] - e, u = nook.x + (aft ? e : -e), v = nook.y - e, up = [0, 0, z1 - last], ring = aft ? [[a, v], [a, y0], [b, y0], [b, y1], [u, y1], [u, v], [a, v]] : [[a, y1], [a, y0], [b, y0], [b, v], [u, v], [u, y1], [a, y1]];
        for (let k = 1; k < ring.length; k++) { const [p, q] = [ring[k - 1], ring[k]], way = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(...way), t = way.map(w => w / L), n = [-t[1], t[0]]; g.mat('machWhite'); g.quad([...p, last], [...way, 0], up, {step: .6, back: true}); // the inside is to the left
          for (let w = .45; w < L - .1; w += .9) { const c = [p[0] + t[0] * w, p[1] + t[1] * w], m = [c[0] + n[0] * .075, c[1] + n[1] * .075]; g.box([Math.min(c[0], m[0]) - Math.abs(t[0]) * .006, Math.min(c[1], m[1]) - Math.abs(t[1]) * .006, last], [Math.max(c[0], m[0]) + Math.abs(t[0]) * .006, Math.max(c[1], m[1]) + Math.abs(t[1]) * .006, z1], {step: .9, skip: '-z+z'}); } }
      } last = z1; deckhead(g, h[0] + .06, h[2] - .06, h[1] + .06, h[3] - .06, z1, [...mine(decks[i + 1]), ...nook?.end === 'forward' ? [[nook.x - .06, nook.y - .06, h[2], h[3]]] : [] /* the round stair goes on up there */]); } });
    tall(g, A + .1, B - .1, 1.6, 13.9, 0); if (alone) { g.mat('machWhite'); g.quad([76, -3.2, 27.95], [5.5, 0, 0], [0, 6.4, 0], {step: 1, back: true}); }
  });
  turbineShaft(s, part); // as in the engine casing: note 36
  part('auxiliaries', 'Pumps and tanks of the turbine room', 'machGloss', `${PLATE('VIII')}; ${FIG('63, 64')}`, 'sister', 'Places measured, pipes inferred', g => {
    // The two pumps of a condenser face each other, each on a seat over the turn of the
    // bilge: as wide as Plate VIII draws it, the bed fits within the plating from there up.
    for (const p of circulating()) { const turn = p.way > 0 ? PI : 0, [u0, v0, w0] = CIRC.joints.gauge, k = p.way > 0 ? -1 : 1; g.put('prop/circulating-pump', p.x, p.y, p.z, turn, {with: {rate: p.x < 70.6 ? 176 : 184}}); g.put('prop/engine-gauge', p.x + k * u0, p.y + k * v0, p.z + w0, turn - PI / 2, {with: {...STEAM, R: .09, cock: false}}); g.mat('machPlate'); const q = Math.sign(p.y); for (const u of [-1.9, -.95, 0, .95, 1.9]) { const x = p.x + u, w = z => Math.min(Math.abs(p.y) + .54, side(x, z) - .02), y = z => [q * (Math.abs(p.y) - .54), q * w(z)]; for (const o of [-.02, .02]) g.loft([[x + o, FL], [x + o, mix(FL, p.z, .5)], [x + o, p.z]].map(([k, z]) => y(z).map(v => [k, v, z])), {both: true}); } g.box([p.x - 2, q * (Math.abs(p.y) - .56) - .015, FL], [p.x + 2, q * (Math.abs(p.y) - .56) + .015, p.z], {step: .5}); }
    // The steam barrels of a pair of air pumps stand towards each other.
    D.reaction.airPumps.forEach((p, i) => g.put('prop/air-pump', p.x, p.y, FL, p.x < 70.6 ? PI : 0, {with: {rate: 19 + i % 3}}));
    // Plate VII gives the feed tanks z 2.5 to 6.2; they stand on bearers.
    for (const p of D.feedTanks) { g.put('machinery/feed-tank', p.x, p.y, 2.264, 0, {scale: [1, 1, 1.575]}); g.mat('machPlate'); for (const x of [-.6, .6]) g.box([p.x + x - .1, p.y - 1.12, FL], [p.x + x + .1, p.y + 1.12, 2.27], {bevel: .01}); }
    laidTurbineRoom(g, B, side);
  }, TURBINE_NET);
  part('pumps', 'Duplex pumps, oil coolers and evaporators', 'machGloss', `${PLATE('VIII')}; The Shipbuilder 1911, p. 243 and 254`, 'sister', 'Four pumps and two evaporators measured on the plate; which pump had which duty, the coolers, the oil tank and the feed pump of the evaporators are inferred', trPumps);
  part('pump-pipes', 'Pipes of the pumps and of the auxiliary machines, turbine room', 'machLag', 'The Shipbuilder 1911, p. 243, 254 and 255, for what each did and where its exhaust went', 'inferred', 'No source draws these pipes: their ways are inferred', trPipes, TR_AUX);
  part('galleries', 'Galleries of the turbine room', 'machPlate', PLATE('VII'), 'inferred', 'The plates show gratings at the casing; their outline here is an inference', g => {
    const Z = 6.34; // under the exhaust pipes, whose lower side is at 8.13
    // It lies between the two steam pipes to the turbine, 1.65 across at y 2.46 on Plate VII,
    // and the ladder comes up through it beside the thrust block: outside the gallery it
    // stood within one of them.
    level(g, [76.3, -1.55, 78.0, 1.55], Z, [[76.82, .85, 77.50, 1.45]], {run: 'y'}); const rail = P => railing(g, P.map(([x, y]) => [x, y, Z]), {height: .98, rods: 1, every: 1.3, mat: 'steelBright', r: .015}); for (const x of [76.35, 77.95]) rail([[x, -1.5], [x, 1.5]]);
    for (const y of [-1.45, 1.45]) for (const x of [76.4, 77.9]) { g.mat('machPlate'); bar(g, [x, y, FL], [x, y, Z - .05], .045, 8, {step: .8}); }
    slope(s, g, {id: 'machinery/turbine-gallery', foot: [76.98, 1.15, FLOORS.turbineForward], head: [76.85, 1.15, Z + .004], wide: .4, side: [1, 0], tread: 0, past: .95});
  });
  part('lamps', 'Turbine-room lamps', 'machPlate', 'No picture known', 'inferred', 'Places not recorded', g => {
    for (const x of [67.2, 74.6, 78.4]) for (const q of [-1, 1]) lamp(g, x, q * 10.3, Math.min(top('G', 73), top('G', x)), 8.3, {bulb: 'carbon', power: .5}); for (const q of [-1, 1]) { bracket(g, 78.2, q * 4.2, 4.6, PI, 3); bracket(g, 80.28, q * 4.2, 4.6, 0, 3); bracket(g, 76.4, q * 1.51, 4.4, q * PI / 2, 3); bracket(g, A + .032, q * 5.0, 4.6, 0, 4); bracket(g, A + .032, q * 7.6, 4.6, 0, 4); } // on the plate of M, which is open between the tunnels
    for (const x of [66.4, 73.6, 77.2]) for (const q of [-1, 1]) lamp(g, x, q * 3.55, x > 76 ? 13.617 : 13.638, x > 76 ? 11.0 /* over the exhaust pipe to the condenser */ : 7.0, {bulb: 'carbon'}); // long barrels from the deck over the casing
    lamp(g, 70.4, 0, 13.638, 10.9, {bulb: 'carbon'}); lamp(g, 76.1, 0, 13.623, 10.9, {bulb: 'carbon'}); for (const q of [-1, 1]) { const {line: [a, b], sec} = lineOf(`steam/bypass-${q > 0 ? 'port' : 'stbd'}`), t = (75.4 - a[0]) / (b[0] - a[0]), l = Math.hypot(...a.map((v, k) => b[k] - v)); lamp(g, 75.4, mix(a[1], b[1], t), mix(a[2], b[2], t) - sec.d / 2 * l / Math.hypot(b[0] - a[0], b[1] - a[1]), 6.2, {bulb: 'carbon'}); } // from the exhaust pipe to the condenser
  });
}

export const pumpKinds = kinds; // the engine room sets down two of them as well, smaller
export function turbineRoom(s) { room(s); turbine(s); condensers(s); valves(s); thrust(s); void flange; void valve; }
