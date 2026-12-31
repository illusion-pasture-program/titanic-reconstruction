// Boiler rooms 1 to 6: twenty-nine boilers, their uptakes, the main steam
// pipes and the passages through the bunkers. The stokeholds themselves are in
// machinery-stokehold.mjs, the casings and the ways down in machinery-way.mjs.
//
// Positions, shells, uptake lines, bunker faces and doors come from the
// aligned plans. Shapes follow The Shipbuilder 1911: Fig. 44 (section), Fig. 45
// (boilers of Olympic in the shop), Fig. 46 (uptakes), Plate VI (elevation and
// plan of the after boiler rooms).
import {place, mix} from '../core.mjs';
import {plan, FLOORS} from '../plan.mjs';
import {sheet} from '../sheets.mjs';
import {PI, TAU, FIG, PLATE, aim, alongX, drum, bar, studs, rivet, pipe, flange, wheel} from './machinery-kit.mjs';
import {chairKind} from './machinery-floors.mjs';
import {instruments, tools} from './machinery-fittings.mjs';
import {stokehold} from './machinery-stokehold.mjs';
import {ways} from './machinery-way.mjs';
import {mains, MAINS} from './machinery-steam.mjs';
import {passages} from './machinery-passages.mjs';
import {air} from './machinery-air.mjs';
export {MAINS};

const M = plan.machinery, P = M.plant;
export const AXIS = 4.798, R = 2.40;
const half = 6.096 / 2, short = 3.581 / 2;
export const BANKS = P.banks;
export const extents = {1: [102.413, 109.37], 2: [116.08, 127.61], 3: [134.46, 146.17], 4: [151.94, 163.34], 5: [169.91, 181.21], 6: [186.35, 197.394]};
// Furnaces of one firing end: across, height from the axis of the shell. Read
// off Fig. 44 by the maker of the furnace front (#1374) and once more here.
export const FURNACES = [[0, -1.616], [1.245, -1.026], [-1.245, -1.026]];
// Radius of the hole round each in the end plate. The flat of the plate ends at
// 2.26, so .64 is the most that fits under the lower one. Whatever stands in it
// covers the edge: the stand-in to .675, the front of its maker to .74.
export const HOLE = .64;

// The shells were lagged. The 1911 number does not say so of Olympic, but the
// same journal has it of the boilers of Mauretania: Newall's magnesia
// coverings; and of the evaporators of Olympic: hair felt under galvanised
// sheet iron. So there are no rivets, seams or butt straps to see along a
// shell, only sheet iron in bands. The turned ends with their double row of
// rivets stay bare, as the lagging must be taken off there for the survey.
export const LAG = .055, BARE = .39;
// The end of a shell after Fig. 45, as distances from the face of the end plate:
// the flange of that plate turns back through a quarter round, the shell plate
// ends on it at EDGE with a dark joint, and two staggered rows of rivets follow,
// 27 to a quarter of the circle, heads .57 of their pitch across.
export const EDGE = .14, ROWS = [.215, .30], ROUND = 108, HEAD = .040, TURN = .12, PITCH = TAU * R / ROUND;
const SIDES = 48; // shell and end plates alike, or slits stay between them
// Turned shape whose sheet lies true: g.turn() measures each ring by its own
// girth, so on a cone or a flange the sheet is dragged out slantwise, up to .7 m
// round a boiler, and any pattern becomes wood grain. Here all rings share one
// girth. `v` gives the measure along the profile where its length will not do,
// `shift` turns the sheet.
export function turned(g, p, {crease = 40, girth = TAU * R, v = null, shift = 0} = {}) {
  const sharp = [], s = [0], dir = i => Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]);
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  for (let i = 1; i < p.length - 1; i++) { const d = dir(i) - dir(i - 1); if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > crease * PI / 180) sharp.push(i); }
  g.loft(p.map(([r, z]) => Array.from({length: SIDES}, (_, j) => [r * Math.cos(j / SIDES * TAU), r * Math.sin(j / SIDES * TAU), z])), {closeU: true, creaseRow: sharp, uv: (i, j) => [j / SIDES * girth + shift, v ? v(p[i]) : s[i]]});
}
// Round head of a shell rivet, on local z.
const head = g => g.turn([[HEAD, 0], [HEAD * .92, HEAD * .34], [HEAD * .56, HEAD * .62], [0, HEAD * .74]], 8, {crease: 90});
// Drawn in place, so that lamplight falls off along and round it.
export function body(g, h) {
  // The sheet knows the rivets: `v` is the distance from the end plate, and the
  // rows change places between the two ends.
  g.mat('machShell'); for (const f of [-1, 1]) {
    const p = [[R - TURN / 2, EDGE], [R - .012, EDGE], [R, EDGE + .010], [R, ROWS[0]], [R, ROWS[1]], [R, BARE + .06]].map(([r, d]) => [r, f * (h - d)]);
    turned(g, f < 0 ? p : p.reverse(), {v: ([r, z]) => h - Math.abs(z) - (R - r), shift: f < 0 ? PITCH / 2 : 0});
  }
  const L = h - BARE, n = Math.ceil(2 * L / .75), r = R + LAG;
  g.mat('machClad'); turned(g, [[R - .01, -L], [r - .012, -L], [r, -L + .012], ...Array.from({length: n - 1}, (_, k) => [r, mix(-L, L, (k + 1) / n)]), [r, L - .012], [r - .012, L], [R - .01, L]]);
  // Bands of flat iron that hold the sheets.
  g.mat('store/iron-sooted'); const m = Math.round(2 * L / 1.12); for (let k = 0; k <= m; k++) { const x = mix(-L + .05, L - .05, k / m); g.turn([[r - .002, x - .025], [r + .003, x - .025], [r + .003, x + .025], [r - .002, x + .025]], SIDES, {crease: 30}); }
  // Coal dust lies thick along the crown, where nobody wipes.
  g.mat('machDust'); const w = i => .20 + .07 * Math.sin(i * 2.3) + .05 * Math.sin(i * 5.1), N = Math.ceil(2 * L / .35);
  g.loft([-1, -.6, 0, .6, 1].map((e, j) => Array.from({length: N + 1}, (_, i) => { const t = e * w(i + (j > 2 ? 40 : 0)), q = r + (j === 0 || j === 4 ? .0055 : .0095), x = mix(-L + .03, L - .03, i / N); return [q * Math.cos(t + CROWN), q * Math.sin(t + CROWN), x]; })), {both: true});
}
// Up, in the frame of alongX().
const CROWN = (() => { const m = alongX(0, 0, 0), up = v => v[2]; return Math.atan2(up(m.Y), up(m.X)); })();
// Flat of an end plate with room behind each furnace front, and its flange: a
// quarter round of TURN that runs back into the shell. The girth of its sheet is
// nine widths of machFront, so that the sheet closes on itself.
export function endPlate(g, fired) {
  const out = R - .040, mid = out - TURN; // inside a shell plate of 40 mm
  g.at(alongX(0, 0, 0), () => turned(g, [[out, -EDGE - .03], [out, -TURN], ...[67.5, 45, 22.5].map(a => { const t = a * PI / 180; return [mid + TURN * Math.sin(t), -TURN + TURN * Math.cos(t)]; }), [2.26, .002]], {girth: 9 * 1.6}));
  // Mud doors low down between the furnaces, an oval lid with its crossbar and bolt.
  if (fired) for (const y of [-.98, .98]) g.at(aim([.002, y, -1.80], [1, 0, 0]), () => { g.turn([[.082, 0], [.078, .014], [0, .016]], 12); g.box([-.014, -.105, .010], [.014, .105, .040], {bevel: .004}); drum(g, .017, .016, .066, 6); drum(g, .010, .066, .080, 6); });
  const round = (y, z, r, n) => Array.from({length: n}, (_, i) => [y + r * Math.cos(i / n * TAU), z + r * Math.sin(i / n * TAU)]);
  sheet(g, round(0, 0, 2.26, 48), {lift: ([y, z]) => [.002, y, z], normal: () => [1, 0, 0], uv: p => p, step: .5, holes: fired ? FURNACES.map(([y, z]) => round(y, z, HOLE, 24)) : []});
}

// --- the shells ----------------------------------------------------------------------
function kinds(s) {
  const boiler = {material: 'machShell', evidence: `${FIG('44, 45')}; ${PLATE('VI')}; text pp. 44-47`, status: 'sister', ship: 'Olympic'};
  // Shell along x about the ship's own height, so that z = 0 is the keel line.
  const shell = (g, h) => {
    g.step = .5;
    // Auxiliary stop valve, twin safety valves and a manhole on the crown. The
    // lagging is cut round their flanges.
    const crown = AXIS + R + .03;
    g.mat('machBed');
    // Where Plate VI has them, seen from above: the auxiliary valve 2.42 abaft the
    // middle of a double-ended boiler, its safety valves in the middle; on a
    // single-ended one .1 and 1.1 before it. The main stop valve: machinery-steam.mjs.
    const two = h > 2;
    g.at(place(two ? -2.42 : .1, 0, crown - .03), () => { drum(g, .16, 0, .05, 16); studs(g, .13, 8, .012, .018, .05); drum(g, .085, .05, .2, 12); g.at(place(0, 0, .2), () => g.turn([[.085, -.03], [.14, .02], [.15, .08], [.14, .14], [.09, .18], [.09, .22], [0, .23]], 14)); g.mat('machSteel'); drum(g, .014, .2, .44, 7); g.mat('machRed'); g.at(place(0, 0, .43), () => wheel(g, .11, .010)); });
    g.mat('machBed');
    for (const y of [-.17, .17]) g.at(place(two ? 0 : 1.1, y, crown - .03), () => { g.turn([[.13, 0], [.13, .05], [.09, .06], [.1, .26], [.13, .3], [.13, .34], [.07, .35], [.07, .6], [.09, .61], [.09, .64], [0, .66]], 16); });
    g.at(place(two ? 1.6 : .62, 0, crown - .03, 0), () => { g.turn([[.27, 0], [.27, .055], [.22, .065], [.2, .09], [0, .1]], 20); studs(g, .245, 12, .014, .02, .055); bar(g, [-.2, 0, .13], [.2, 0, .13], .022, 6); });
  };
  s.kind('machinery/boiler-double', {...boiler, label: 'Double-ended boiler', note: 'Diameter and length from the text. Lagging after Mauretania (The Shipbuilder: magnesia coverings), its cover of sheet iron after the evaporators of Olympic: both inferred here. Fittings on the crown inferred'}, g => shell(g, half));
  s.kind('machinery/boiler-single', {...boiler, label: 'Single-ended boiler', note: 'Size from the text. Lagging and fittings on the crown inferred, as on the double-ended'}, g => shell(g, short));

  // Rivets round a shell come in twelfths, so that each stretch reads the light
  // where it lies. Double rows at the ends, all that the lagging leaves bare.
  for (let k = 0; k < 12; k++) {
    const mid = (k + .5) / 12 * TAU, m = ROUND / 12, r = R, half = (ROWS[1] - ROWS[0]) / 2;
    s.kind(`machinery/rivets-end-${k}`, {...boiler, label: 'Shell rivets', note: 'Number and size counted off Fig. 45: 108 to the circle, heads 80 mm across'}, g => {
      for (const [x, o] of [[-half, 0], [half, .5]]) for (let i = 0; i < m; i++) { const t = (k * m + i + o) / ROUND * TAU; g.at(aim([x, r * (Math.cos(t) - Math.cos(mid)), r * (Math.sin(t) - Math.sin(mid))], [0, Math.cos(t), Math.sin(t)]), () => head(g)); }
    });
  }
  // End of a butt strap, which joins the shell plate to itself along the boiler:
  // Fig. 45 has one on the flank, its corners clipped at the flange. The rest lies
  // under the lagging. Drawn for the port flank, `-a` at a forward end, `-f` at an
  // after end; half a turn serves the other flank. Origin on the shell at the end.
  for (const [key, e] of [['a', 1], ['f', -1]]) s.kind(`machinery/strap-${key}`, {...boiler, label: 'Butt strap', note: 'Width off Fig. 45. That each boiler had one on both flanks is inferred'}, g => {
    const T = .034, at = (d, t, r) => [-e * d, r * Math.cos(t) - R, r * Math.sin(t)], rows = [[EDGE + .004, .095], [ROWS[0], .15], [ROWS[1], .15], [BARE + .02, .15]], N = 6;
    const row = (r, k = 0) => rows.map(([d, w]) => Array.from({length: N + 1}, (_, i) => at(d, (i / N * 2 - 1) * (w - k), r))), o = {flip: e > 0, uv: (i, j) => [j * .12 - .36, rows[i][0]]}, top = row(R + T, .002), foot = row(R - .002);
    g.loft(top, {...o, creaseRow: [1]}); g.loft([foot[0], top[0]], {flip: e > 0}); for (const j of [0, N]) g.loft([top.map(q => q[j]), foot.map(q => q[j])], {flip: (j > 0) === (e > 0), creaseCol: [1]});
    for (const [d, list] of [[ROWS[0], [-1.5, -.5, .5, 1.5]], [ROWS[1], [-2, -1, 0, 1, 2]]]) for (const i of list) { const t = i / ROUND * TAU; g.at(aim(at(d, t, R + T), [0, Math.cos(t), Math.sin(t)]), () => head(g)); }
  });

  // Back of a single-ended boiler: stays and a manhole, as on the fronts of Fig. 45.
  s.kind('machinery/stays', {material: 'machBed', evidence: `${FIG(45)}: stay nuts and washers in the steam space, manholes`, status: 'sister', ship: 'Olympic', label: 'Boiler stays'}, g => {
    for (const [z, n] of [[2.0, 3], [1.62, 5], [1.24, 6], [.86, 7]]) for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * .37; g.at(aim([0, y, z], [1, 0, 0]), () => { drum(g, .095, 0, .018, 14, {edge: .004}); drum(g, .052, .018, .065, 6); drum(g, .032, .065, .1, 8); }); }
    for (const [y, z] of [[0, -.35], [-1.35, -1.3], [1.35, -1.3]]) g.at(aim([0, y, z], [1, 0, 0]), () => { g.turn([[.26, 0], [.26, .03], [.21, .04], [.19, .02], [0, .02]], 20); drum(g, .02, .02, .12, 6); });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) if (Math.abs(j - 4) > .5 || i > 1) rivet(g, aim([0, (j - 4) * .2, -.05 - i * .2 - .3], [1, 0, 0]), .02);
  });
}

// --- uptakes ---------------------------------------------------------------------------
// Section of an uptake with points along its sides.
const corners = q => { const a = q.reduce((s, p, i) => { const n = q[(i + 1) % 4]; return s + p[0] * n[1] - n[0] * p[1]; }, 0); return a < 0 ? [...q].reverse() : q; };
const split = (q, long) => q.flatMap((p, i) => { const n = q[(i + 1) % 4], k = Math.abs(n[1] - p[1]) > Math.abs(n[0] - p[0]) ? long : 2; return Array.from({length: k}, (_, j) => [0, 1, 2].map(c => mix(p[c], n[c], j / k))); });
const marks = (q, long) => { const m = [0]; q.forEach((p, i) => { const n = q[(i + 1) % 4]; m.push(m.at(-1) + (Math.abs(n[1] - p[1]) > Math.abs(n[0] - p[0]) ? long : 2)); }); return m; };
function duct(g, rings, long = 6) {
  const list = rings.map(corners), rows = [];
  for (let i = 0; i < list.length; i++) {
    if (i) { const d = Math.abs(list[i][0][2] - list[i - 1][0][2]), k = Math.ceil(d / .7); for (let j = 1; j < k; j++) rows.push(list[i].map((p, c) => p.map((v, a) => mix(list[i - 1][c][a], v, j / k)))); }
    rows.push(list[i]);
  }
  g.loft(rows.map(q => split(q, long)), {closeU: true, creaseCol: marks(rows[0], long)});
  return rows;
}
// Flat hoop of angle bar round a section.
function hoop(g, q, out = .05, high = .07) {
  q = corners(q); const c = [0, 1].map(k => q.reduce((s, p) => s + p[k], 0) / 4);
  const at = (o, z) => q.map(p => [p[0] + Math.sign(p[0] - c[0]) * o, p[1] + Math.sign(p[1] - c[1]) * o, p[2] + z]);
  g.loft([at(0, 0), at(out, 0), at(out, high), at(0, high)].map(r => split(r, 3)), {closeU: true, creaseRow: [1, 2], creaseCol: marks(q, 3)});
}
// Points of an outline at even angles about its middle.
function round(ring, n = 56) {
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], z = ring.reduce((s, p) => s + p[2], 0) / ring.length;
  return Array.from({length: n}, (_, i) => {
    const t = i / n * TAU, d = [Math.cos(t), Math.sin(t)]; let best = 0;
    ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length], a = [p[0] - c[0], p[1] - c[1]], e = [q[0] - p[0], q[1] - p[1]], det = d[0] * -e[1] + e[0] * d[1]; if (Math.abs(det) < 1e-9) return; const s = (a[0] * -e[1] + e[0] * a[1]) / det, u = (d[0] * a[1] - d[1] * a[0]) / det; if (s > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, s); });
    return [c[0] + d[0] * best, c[1] + d[1] * best, z];
  });
}
// Where the main steam pipes run past the uptakes. Fig. 44 draws them clear:
// the smokebox of the second and fourth boilers leans outboard and joins the
// uptake of the outer boiler, which passes over the pipe. The plan data carries
// each of those runs up by itself, straight through the pipe (#188, #489). So
// they are bent here to the drawing. Rooms 3 to 5 follow the same form, and
// room 6, with four boilers, keeps its own runs drawn aside at the pipe.
const LEAN = [[5.729, 3.0, 7.62], [6.25, 3.18, 7.62], [6.7, 3.75, 7.66], [7.1, 4.75, 7.9], [7.46, 5.25, 8.3], [8.0, 5.9, 8.75], [8.6, 6.5, 8.6]];
const ASIDE = [[7.5, 4.86], [8.12, 4.86], [8.6, 4.15]];
export function uptakeRuns(b) {
  const at = (rings, z) => { const h = q => q.reduce((s, p) => s + p[2], 0) / q.length; let i = 1; while (i < rings.length - 1 && h(rings[i]) < z) i++; const [p, q] = [rings[i - 1], rings[i]].map(corners), t = Math.min(1, Math.max(0, (z - h(p)) / (h(q) - h(p)))); return p.map((v, k) => [0, 1, 2].map(c => c === 2 ? z : mix(v[c], q[k][c], t))); };
  const across = (q, lo, hi) => { const s = Math.sign(q.reduce((t, p) => t + p[1], 0)), m = q.map(p => Math.abs(p[1])), mid = (Math.min(...m) + Math.max(...m)) / 2; return q.map((p, k) => [p[0], s * (m[k] < mid ? lo : hi), p[2]]); };
  const size = q => { const m = q.map(p => Math.abs(p[1])); return [Math.min(...m), Math.max(...m)]; };
  if (b.runs.length === 5) return b.runs.map((r, i) => i === 1 || i === 3 ? {rings: LEAN.map(([z, lo, hi]) => { const q = across(at(r.rings, z), lo, hi), m = q.reduce((s, p) => s + p[0], 0) / q.length; return q.map(p => [p[0] + Math.sign(m - p[0]) * .008 /* within the plating of the one it joins, not in its plane */, p[1], p[2]]); }), joins: true} : {rings: r.rings});
  return b.runs.map((r, i) => {
    if (i !== 0 && i !== b.runs.length - 1) return {rings: r.rings};
    const rings = r.rings.filter(q => q[0][2] < 7.3 || q[0][2] > 8.8), k = rings.findIndex(q => q[0][2] > 7.3);
    return {rings: [...rings.slice(0, k), ...ASIDE.map(([z, lo]) => { const q = at(r.rings, z); return across(q, Math.max(lo, size(q)[0]), size(q)[1]); }), ...rings.slice(k)]};
  });
}

// The foot of the uptake over a firing end, in the frame of that end: [x0, y0, x1, y1]. The
// smokebox closes on it (owner's notes 109, 110): in room 2 it stands .90 before the boiler and
// the box .80, so that one looked up into it through a slit as long as the box.
export function uptakeOver(f) {
  const c = Math.round(Math.cos(f.angle)), boxes = P.ducts.flatMap(d => d.branches.flatMap(b => uptakeRuns(b).map(r => r.rings[0]))).map(q => { const x = q.map(p => c * (p[0] - f.x)), y = q.map(p => c * (p[1] - f.y)); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; });
  return boxes.find(b => b[0] > -.4 && b[0] < .6 && b[1] < 0 && b[3] > 0) ?? null;
}

// The boxes in which the runs of each room meet, up to where they join under the funnel: the end
// of the runs of a room (x0, x1, z) and the sections of its box from there up.
const BREADTH = 2.42, LOW = 16.39;
export function meetings(d) {
  const ends = d.branches.map(b => { const L = uptakeRuns(b).filter(r => !r.joins).map(r => r.rings.at(-1)).flat(), x = L.map(p => p[0]), z = L.map(p => p[2]);
    return {x0: Math.min(...x), x1: Math.max(...x), z: Math.max(...z), zs: q => { const near = L.filter(p => Math.abs(p[0] - q) < .5); return near.reduce((t, p) => t + p[2], 0) / near.length; }}; });
  ends.sort((a, b) => a.x0 - b.x0);
  const X0 = Math.min(...d.rim.map(p => p[0])), X1 = Math.max(...d.rim.map(p => p[0])), Y = BREADTH, W = ends.reduce((t, e) => t + e.x1 - e.x0, 0), box = (x0, x1, za, zb) => [[x0, -Y, za], [x1, -Y, zb], [x1, Y, zb], [x0, Y, za]];
  let at = X0;
  return ends.map(e => { const w = (e.x1 - e.x0) / W * (X1 - X0), list = [box(e.x0 - .02, e.x1 + .02, e.zs(e.x0) - .12, e.zs(e.x1) - .12), box(mix(e.x0, at, .5), mix(e.x1, at + w, .5), mix(e.z, LOW, .5), mix(e.z, LOW, .5)), box(at, at + w, LOW, LOW)]; at += w; return list; });
}
// The rings of the trunk under a funnel, from the boxes to its pipe.
const headOf = d => { const X = d.rim.map(p => p[0]), [X0, X1] = [Math.min(...X), Math.max(...X)], A = round([[X0, -BREADTH, LOW], [X1, -BREADTH, LOW], [X1, BREADTH, LOW], [X0, BREADTH, LOW]]), B = round(d.rim), C = round(d.pipe.ring), mid = (p, q, t) => p.map((v, i) => [0, 1, 2].map(k => mix(v[k], q[i][k], t)));
  return [A, mid(A, B, .5), B, ...[.2, .4, .6, .8].map(t => mid(B, C, t)), C]; };
// The outline of every uptake at a height, without its hoops.
export function uptakesAt(z) {
  return P.ducts.flatMap(d => [...d.branches.flatMap(b => uptakeRuns(b).map(r => r.rings.map(corners))), ...meetings(d), headOf(d)]).flatMap(list => {
    const ring = list[0].map((_, k) => { for (let i = 1; i < list.length; i++) { const [p, q] = [list[i - 1][k], list[i][k]]; if (q[2] > p[2] && z >= p[2] - .15 && z <= q[2]) return [0, 1].map(c => mix(p[c], q[c], Math.max(0, (z - p[2]) / (q[2] - p[2])))); } return null; });
    return ring.includes(null) ? [] : [ring];
  });
}

function uptakes(s) {
  for (const d of P.ducts) {
    const id = `machinery-uptake-${d.n}`, known = d.n === 3;
    s.part({id, name: `Uptakes of funnel ${d.n}`, parent: 'machinery', material: 'machUptake', evidence: `${PLATE('VI')}; ${FIG('44, 46')}`, ...(known ? {status: 'sister', ship: 'Olympic'} : {status: 'inferred'}), note: known ? 'Seams and stiffeners after Fig. 46. The uptakes of the second and fourth boilers join those of the outer boilers over the steam pipe, as Fig. 44 draws them' : 'Lines carried over from the after group, whose drawing survives'}, g => {
      for (const b of d.branches) {
        const runs = uptakeRuns(b);
        for (const r of runs) {
          duct(g, r.rings);
          const n = r.rings.length;
          for (const k of r.joins ? [1, 3] : n > 12 ? [1, 9, 12, 13, 14, 15] : [1, 2, 3, 4, 5]) if (r.rings[k]) hoop(g, r.rings[k]);
        }
      }
      // The runs of each room meet in one box, and the boxes meet under the funnel.
      for (const list of meetings(d)) { duct(g, list, 8); for (const q of list) hoop(g, q, .06, .08); }
      const head = headOf(d), B = head[2], C = head.at(-1), mid = t => B.map((p, i) => [0, 1, 2].map(k => mix(p[k], C[i][k], t)));
      g.loft(head, {closeU: true});
      for (const r of [B, mid(.25), mid(.5), mid(.75)]) g.tube([...r, r[0]], .045, 6);
    });
  }
}

export function boilers(s) {
  instruments(s); tools(s); kinds(s); chairKind(s, R, AXIS - 1.6);
  for (const b of P.banks) stokehold(s, b);
  passages(s); mains(s); air(s, extents); uptakes(s); ways(s);
  void FLOORS;
}
