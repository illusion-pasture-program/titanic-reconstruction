// First-class dining saloon, reception room and the two gangway entrances,
// D deck.
//
// Plan: walls and doors from Plate IV, of the class; tables and chairs from
// White Star's plan of 1912; side lights from Titanic's photographs. What stands
// on the walls: The Shipbuilder 1911, Plate II and Figs. 75 to 77, which show
// Olympic. The starboard half is drawn and mirrored.
import {place, mix} from '../core.mjs';
import {plan, roomOf, itemsIn, deckHalf} from '../plan.mjs';
import {bare, lightsOf} from '../lights-inside.mjs';
import {freeEdge} from '../free-edge.mjs';
import {linesUnder} from '../steel.mjs';
import {both} from '../front.mjs';
import {picture, face} from '../joinery.mjs';
import {hang} from '../pictures.mjs';
import {F, H, DADO, FOOT, LIGHT, Z, range, frame, inWall, along, sheet, lower, crown, course, bent, pilaster, panel, niche, leaded, holeOf, archedLight, arcade, archHole, archivolt, spandrels, surround, wall, friezed, rib, wreath, overhead, cove, onCove, COVE, girder, GIRDER} from './dining-walls.mjs';
import {SALOON, RECESS, pen, frame as strapFrame, boss, squares, between, springing, curls, cornered, pointed} from '../plaster.mjs';
import {kinds, cloth, foot, piano, TOP} from './dining-things.mjs';

const SB = 'The Shipbuilder 1911, ', P2 = SB + 'Plate II', F75 = SB + 'Fig. 75', F76 = SB + 'Fig. 76', F77 = SB + 'Fig. 77', YARD = 'Harland & Wolff H1544, the saloon in the yard';
const PLAN = 'The Shipbuilder 1911, Plate IV, class of 1911', WSL = 'White Star Line plan of 1912';
const OLY = {status: 'sister', ship: 'Olympic'}, TAU = 2 * Math.PI;
export const rooms = ['d-dining', 'd-reception', 'd-entry-starboard', 'd-entry-port'];

// Ends of the saloon and reception room, their casings and their columns.
const AFT = 112.471, MID = 147.218, FORE = 163.678, END = 172.822, SHELL = 14.021, LINE = 13.77, BACK = 13.985;
const CAS_A = 121.149, CAS_F = 140.323, CY = 3.194, CX = 155.701, IN = 3.135, BAY = 2.743;
// The outer line of columns with its girder is the ship's: 8.88, in line with the screens (#2762).
const OUT = Math.max(...linesUnder('C', 125, 135));
const T1 = 124.36, T2 = 135.33, TY = 8.88, PILLARS = 121.615;
const eye = (x, y, up) => [x, y, Z(x) + up];

export const views = {
  dining: {name: 'Dining saloon (Plate II)', group: 'D deck', eye: eye(122.6, 7.3, 1.6), target: eye(136, -2.6, 1.55), fov: 50},
  'dining-bay': {name: 'Dining saloon bay (Fig. 75)', group: 'D deck', eye: eye(114.1, -10.35, 1.55), target: eye(118.2, -13.9, 1.45), fov: 52},
  'dining-middle': {name: 'Dining saloon, looking forward', group: 'D deck', eye: eye(122.2, 1.2, 1.62), target: eye(140, -.6, 1.55), fov: 62},
  'dining-reception': {name: 'Reception room (Fig. 77)', group: 'D deck', eye: eye(162.6, 7.6, 1.6), target: eye(152.6, .4, 1.35), fov: 52},
  'dining-reception-stairs': {name: 'Reception room, looking to the stairs', group: 'D deck', eye: eye(149.4, -6.6, 1.62), target: eye(162.5, -1.2, 1.6), fov: 60},
};
const box = (x0, x1, y0, y1) => ({lo: [x0, y0, Z(x0)], hi: [x1, y1, Z(x1) + H]});
export const probes = {
  'dining-saloon': {...box(AFT, MID, -LINE, LINE), probe: eye(130, 5.9, 1.9)},
  'dining-reception': {...box(MID, END, -LINE, LINE), probe: eye(157.8, 4.6, 1.9)},
  'dining-entry-starboard': {...box(FORE, END, -LINE, -5.5), probe: eye(168, -11.2, 1.8)},
  'dining-entry-port': {...box(FORE, END, 5.5, LINE), probe: eye(168, 11.2, 1.8)},
};

export default function dining(s) {
  s.step = .35;
  kinds(s);
  s.part({id: 'dining', name: 'First-class dining saloon', parent: 'ship', material: 'jacobean', evidence: `${PLAN}; ${P2}`, region: 'dining', ...OLY,
    note: 'Titanic was fitted as Olympic was, by the text of the same number. No photograph of her own saloon is known here.'});
  saloonShell(s); saloonSides(s); screens(s); saloonEnds(s); oakEnds(s); saloonCeiling(s); saloonTables(s);
  reception(s);
  entrances(s);
}

// Painted plate with the side lights between two stations, both sides of the ship. It
// stands behind the leaded windows (lights-inside.mjs). Its frames are not drawn: what is
// seen of it through the leading is the bay between two of them.
function sidelights(g, x0, x1) {
  for (const side of [-1, 1]) bare(g, {d: 'D', side, a: x0, b: x1, foot: Z, head: x => Z(x) + H, lights: lightsOf('D', side, x0, x1), mat: 'white', frames: false});
}

function saloonShell(s) {
  const r = roomOf('d-dining');
  s.part({id: 'dining/floor', name: 'Floor of linoleum tiles', parent: 'dining', material: 'diningFloor', evidence: `${P2}; text p. 70`, ...OLY, note: 'The figure is read from the plate. Its hues are inferred.'}, g => g.fill(r.ring, ([x, y]) => [x, y, Z(x) + .003], {step: .35, uv: ([x, y]) => [y, x]}));
  s.part({id: 'dining/ceiling', name: 'Plaster ceiling', parent: 'dining', material: 'jacobeanCeiling', evidence: `${P2}; text p. 69`, ...OLY}, g => g.fill(r.ring, ([x, y]) => [x, y, Z(x) + H], {step: .4, flip: true}));
  s.part({id: 'dining/sidelights', name: 'Side lights behind the leaded windows', parent: 'dining', material: 'white', evidence: 'Titanic’s hull photographs, read into the plan', status: 'measured', note: 'In groups of three pairs and two pairs, as the text on p. 69 says.'}, g => sidelights(g, AFT + .05, MID - .05));
}

// One of the long bays with a bow window between two cupboards, Fig. 75.
function bowBay(g, x0, x1) {
  const c = (x0 + x1) / 2, y = -LINE, bow = [[c - 1.72, y], [c - .58, y + .20], [c + .58, y + .20], [c + 1.72, y]];
  for (const e of [-1, 1]) {
    const p = e < 0 ? [x0, y] : bow[3], q = e < 0 ? bow[0] : [x1, y];
    inWall(g, p, q, L => {
      const at = d => e < 0 ? c - d - x0 : d - 1.72, lights = [at(4.572), at(3.658)], n = at(2.51), w = 1.07;
      sheet(g, 0, L, [...lights.map(x => holeOf(x)), {a: n - w / 2, b: n + w / 2, lo: DADO, hi: 2.02 + w / 2 - .09}]);
      lower(g, L, [], {panels: false});
      for (const x of lights) leaded(g, x, {handle: x === lights[0] ? 1 : -1});
      const u = Math.min(...lights) - .42, v = Math.max(...lights) + .42;
      for (const i of [0, 1]) panel(g, mix(u, v, i / 2) + .06, FOOT + .1, mix(u, v, (i + 1) / 2) - .06, .73);
      for (const f of [-1, 1]) panel(g, n + (f < 0 ? -w / 2 + .05 : .12), FOOT + .1, n + (f < 0 ? -.12 : w / 2 - .05), .73);
      niche(g, n, w);
      for (const d of [3.16, 1.86]) pilaster(g, at(d), .20);
      pilaster(g, at(5.62), .20);
    });
  }
  for (let i = 0; i < 3; i++) inWall(g, bow[i], bow[i + 1], L => {
    sheet(g, i ? 0 : -.0, L, [holeOf(L / 2)]); leaded(g, L / 2, {handle: i === 2 ? -1 : 1});
    panel(g, .10, FOOT + .10, L - .10, .73);
  });
  const line = [[x0, y], ...bow, [x1, y]].map(([x, v]) => [x, v + F]);
  bent(g, line, 'foot'); bent(g, line, 'rail'); bent(g, line, 'crown');
}
// The middle bay has flat windows and rounded corners, Fig. 76.
function flatBay(g, x0, x1) {
  const c = (x0 + x1) / 2, y = -LINE, R = .62, corner = (e, n) => range(0, 1, n).map(t => { const a = t * Math.PI / 2; return [e < 0 ? x0 + R - R * Math.cos(a) : x1 - R + R * Math.sin(a), e < 0 ? y + R - R * Math.sin(a) : y + R - R * Math.cos(a)]; });
  inWall(g, [x0 + R, y], [x1 - R, y], L => {
    const m = L / 2, list = [-4.115, -3.2, -2.286, -.457, .457, 2.286, 3.2, 4.115].map(d => m + d);
    sheet(g, 0, L, list.map(x => holeOf(x)));
    list.forEach((x, i) => leaded(g, x, {handle: i % 2 ? -1 : 1}));
    for (const [a, b, n] of [[-4.55, -1.86, 3], [-.90, .90, 2], [1.86, 4.55, 3]]) for (let i = 0; i < n; i++) panel(g, m + mix(a, b, i / n) + .07, FOOT + .10, m + mix(a, b, (i + 1) / n) - .07, .73);
    for (const e of [-1, 1]) { pilaster(g, m + e * 1.73, .20); pilaster(g, m + e * 1.03, .20); panel(g, m + (e < 0 ? -1.58 : 1.18), DADO + .10, m + (e < 0 ? -1.18 : 1.58), 2.5); pilaster(g, m + e * (L / 2 - .10), .16); }
  });
  for (const e of [-1, 1]) {
    const p = corner(e, 8); g.mat('jacobean');
    g.loft(range(0, H, 8).map(z => p.map(([x, v]) => { const n = e < 0 ? [x - (x0 + R), v - (y + R)] : [x - (x1 - R), v - (y + R)]; return [x - n[0] / R * F, v - n[1] / R * F, Z(x) + z]; })), {flip: true});
  }
  const line = [...corner(-1, 6), ...corner(1, 6)].map(([x, v], i) => { const n = i < 7 ? [x - (x0 + R), v - (y + R)] : [x - (x1 - R), v - (y + R)]; return [x - n[0] / R * F, v - n[1] / R * F]; });
  bent(g, line, 'foot'); bent(g, line, 'rail'); bent(g, line, 'crown');
}
function saloonSides(s) {
  s.part({id: 'dining/sides', name: 'Bays with leaded windows and cupboards', parent: 'dining', material: 'jacobean', evidence: `${F75}; ${F76} for the bows; ${P2} for the flat windows`, ...OLY,
    note: 'Fig. 75 shows one bow window beside one cupboard. The rest of each bay is laid out from the side lights and the small sideboards on Fig. 76.'}, g => both(s, k => {
    bowBay(k, AFT + .05, T1 - .05); flatBay(k, T1 + .05, T2 - .05); bowBay(k, T2 + .05, MID - .05);
  }));
}

// Partitions that make the recessed bays: a leg out to the side and a head
// along the line of columns, with arches in it.
function screens(s) {
  s.part({id: 'dining/screens', name: 'Partitions of the recessed bays', parent: 'dining', material: 'jacobean', evidence: `${WSL} for place; ${F75} and ${P2} for form`, ...OLY, note: 'Two arches each side of the leg are read from the far side of Plate II.'}, g => both(s, k => {
    for (const x of [T1, T2]) {
      for (const [p, q] of [[[x, -TY], [x, -LINE]], [[x, -LINE], [x, -TY]]]) inWall(k, p, q, L => wall(k, L, {pitch: .86}));
      const a = x - BAY - .02, b = x + BAY + .02;
      const arches = [.72, 1.80].flatMap(d => [BAY + .02 - d, BAY + .02 + d]), opt = {r: .37, z0: DADO + .04, z: 1.80};
      const side = (p, q, leg) => inWall(k, p, q, L => {
        sheet(k, 0, L, arches.map(v => archHole(v, opt))); lower(k, L, leg ? [{a: L / 2 - F, b: L / 2 + F, lo: 0, hi: H}] : [], {pitch: 1.08});
        arcade(k, arches, opt); crown(k, L);
        for (const v of [.10, 1.48, L / 2 - 1.27 + .02, L / 2 + 1.27 - .02, L - 1.48, L - .10]) if (Math.abs(v - 1.48) < .01 || Math.abs(v - L + 1.48) < .01 || v < .2 || v > L - .2) pilaster(k, v, .16);
        if (!leg) { pilaster(k, L / 2 - .16, .16); pilaster(k, L / 2 + .16, .16); }
      });
      side([b, -TY], [a, -TY], true); side([a, -TY], [b, -TY], false);
      for (const [e, v] of [[-1, a], [1, b]]) k.at(place(v, -TY, Z(v)), () => { k.mat('jacobean'); k.box([-.09, -.09, 0], [.09, .09, H], {bevel: .012}); k.box([-.11, -.11, 0], [.11, .11, .16], {bevel: .01}); k.box([-.11, -.11, .82], [.11, .11, DADO + .01], {bevel: .01}); k.box([-.12, -.12, GIRDER - .06], [.12, .12, GIRDER], {bevel: .012}); void e; });
    }
  }));
}

const DOORS_F = {a: 10.857 - 1.771, b: 10.857 - .281, lo: 0, hi: 2.37};
const FARCHES = [0, 1, 2, 3, 4, 5].map(k => 8.06 - 1.42 * k + .02);       // from the side of the ship inward
function saloonEnds(s) {
  s.part({id: 'dining/fore-wall', name: 'Forward wall with arches to the reception room', parent: 'dining', material: 'jacobean', evidence: `${PLAN} for the doors; ${P2} for the arches, frieze and doors`, ...OLY,
    note: 'Two arches show beside the door on the plate. The other four on each side continue their spacing. The arches are drawn as clear glass.'}, g => both(s, k => {
    inWall(k, [MID, -SHELL], [MID, -3.164], L => {
      const arches = FARCHES.filter(v => v > .7);
      sheet(k, 0, L + F, [DOORS_F, ...arches.map(v => archHole(v))]);
      lower(k, L, [DOORS_F], {pitch: 1.42}); surround(k, DOORS_F.a, DOORS_F.b, 2.30, F, .11);
      arcade(k, arches); for (const v of arches) pilaster(k, v - .71, .17, {top: 2.375, crownTo: false}); pilaster(k, arches[0] + .69, .15, {top: 2.375, crownTo: false});
      friezed(k, 0, L + F);
    });
  }));
  s.part({id: 'dining/fore-glass', name: 'Glass in the arches', parent: 'dining/fore-wall', material: 'glass', evidence: P2 + ': the reception room is seen through them', ...OLY}, g => both(s, k => inWall(k, [MID, -SHELL], [MID, -3.164], () => {
    for (const v of FARCHES.filter(v => v > .7)) { k.mat('glass'); const z = 1.76, r = .43, ring = [[v + r, .94], ...range(0, Math.PI, 14).map(q => [v + r * Math.cos(q), z + r * Math.sin(q)]), [v - r, .94]]; k.fill(ring.map(p => [-p[0], p[1]]), ([a, b]) => [-a, 0, b], {step: 1}); k.mat('jacobean'); k.box([v - .014, -.015, .94], [v + .014, .015, z + r], {step: 1}); k.box([v - r, -.015, z - .014], [v + r, .015, z + .014], {step: 1}); }
  })));
  s.part({id: 'dining/fore-doors', name: 'Doors to the reception room', parent: 'dining/fore-wall', material: 'diningOak', evidence: `${PLAN}; ${P2}`, ...OLY, note: 'Two leaves with scrolled metal over glass. The scrolls are inferred beyond their outline.'}, g => both(s, k => inWall(k, [MID, -SHELL], [MID, -3.164], () => k.at(place((DOORS_F.a + DOORS_F.b) / 2, 0, 0), () => grilleDoors(k, 1.49, 2.33)))));
  s.part({id: 'dining/after-wall', name: 'After wall and pantry doors', parent: 'dining', material: 'jacobean', evidence: PLAN, ...OLY, note: 'Its panelling repeats the forward wall, with the arches blind.'}, g => both(s, k => {
    inWall(k, [AFT, -3.194], [AFT, -SHELL], L => {
      const doors = [{a: .361, b: 1.721, lo: 0, hi: 2.28}, {a: 4.706, b: 6.806, lo: 0, hi: 2.28}], arches = [2.42, 3.22 + .72, 7.62, 8.98].map(v => v), opt = {open: false, back: true};
      sheet(k, -F, L, [...doors, ...arches.map(v => archHole(v))]); lower(k, L, doors, {pitch: 1.3});
      for (const d of doors) surround(k, d.a, d.b, d.hi, F, .09);
      arcade(k, arches, opt); for (const v of [3.18, 8.30, 9.70]) pilaster(k, v, .17, {top: 2.375, crownTo: false});
      friezed(k, -F, L);
      for (const d of doors) k.at(place((d.a + d.b) / 2, 0, 0), () => pantryDoors(k, d.b - d.a, 2.26));
    });
  }));
  s.part({id: 'dining/casings', name: 'White panelling along the casings', parent: 'dining', material: 'jacobean', evidence: P2 + ': tall arched panels between slim pilasters', ...OLY}, g => both(s, k => {
    for (const [p, q] of [[[CAS_A, -CY], [AFT, -CY]], [[MID, -3.164], [CAS_F, -3.164]]]) inWall(k, p, q, L => {
      const n = Math.round(L / .86), xs = range(0, n - 1, n - 1).map(i => (i + .5) * L / n), opt = {r: .29, z0: DADO + .06, z: 1.99, open: false};
      // The panelling ends under the girder that runs along it.
      sheet(k, -F, L + F, xs.map(v => archHole(v, opt)), {hi: GIRDER + .20}); lower(k, L, [], {pitch: .86}); arcade(k, xs, opt);
      for (let i = 1; i < n; i++) pilaster(k, i * L / n, .13, {top: GIRDER, crownTo: false}); for (const v of [.09, L - .09]) pilaster(k, v, .13, {top: GIRDER, crownTo: false});
    });
  }));
}

// Double doors: dark frames, glass, and scrolled work on both faces.
function grilleDoors(g, w, h) {
  for (const e of [-1, 1]) {
    const a = e < 0 ? -w / 2 + .01 : .003, b = e < 0 ? -.003 : w / 2 - .01, c = (a + b) / 2, st = .085, bev = {bevel: .005, step: .5};
    g.leaf([a, 0], [b, 0], e < 0 ? 'a' : 'b', () => {
    g.mat('diningOak');
    for (const x of [a, b - st]) g.box([x, -.024, .01], [x + st, .024, h], bev);
    for (const [u, v] of [[.01, .20], [.62, .72], [h - .10, h]]) g.box([a + st, -.024, u], [b - st, .024, v], bev);
    g.box([a + st, -.012, .20], [b - st, .012, .62], {step: .5});
    for (const f of [-1, 1]) g.at(place(c, 0, 0, f < 0 ? Math.PI : 0), () => picture(g, -.22, .25, .22, .57, .012, [[.02, 0], [.02, .008], [.006, .014], [0, 0], [.02, 0]]));
    g.mat('glass'); g.quad([a + st, .001, .72], [b - a - 2 * st, 0, 0], [0, 0, h - .82], {step: 1});
    g.mat('gilt');
    const z = (h - .10 + .72) / 2, H2 = (h - .82) / 2, W2 = (b - a) / 2 - st;
    const loop = (rx, rz, n = 26) => g.tube(range(0, 1, n).map(t => [c + rx * Math.cos(t * TAU), 0, z + rz * Math.sin(t * TAU)]), .010, 5);
    loop(W2 * .62, H2 * .46); loop(W2 * .40, H2 * .28);
    for (const f of [-1, 1]) for (const k of [-1, 1]) {
      const spiral = (x0, z0, r, turn, start) => g.tube(range(0, 1, 18).map(t => { const q = start + turn * t * 8, m = r * (1 - .82 * t); return [c + x0 + m * Math.cos(q), 0, z + z0 + m * Math.sin(q)]; }), .008, 5);
      spiral(k * W2 * .56, f * H2 * .76, W2 * .36, k * f, -f * Math.PI / 2); spiral(k * W2 * .74, f * H2 * .40, W2 * .22, -k * f, f * Math.PI / 2); spiral(k * W2 * .16, f * H2 * .62, W2 * .15, k * f, 0); spiral(k * W2 * .17, f * H2 * .12, W2 * .14, -k * f, 1);
    }
    for (const f of [-1, 1]) g.tube([[c, 0, z + f * H2 * .46], [c, 0, z + f * H2]], .008, 5);
    for (const q of [-1, 1]) { const x = e < 0 ? b - .04 : a + .04; g.mat('brass'); g.tube([[x, q * .024, .95], [x, q * .06, .97], [x, q * .06, 1.20], [x, q * .024, 1.22]], .009, 6, {caps: true}); }
    });
  }
}
// White swing doors with an oval pane and a brass foot.
function pantryDoors(g, w, h) {
  for (const e of [-1, 1]) {
    const a = e < 0 ? -w / 2 + .01 : .004, b = e < 0 ? -.004 : w / 2 - .01, c = (a + b) / 2;
    g.leaf([a, 0], [b, 0], e < 0 ? 'a' : 'b', () => {
    g.mat('jacobean'); g.box([a, -.02, .01], [b, .02, h], {bevel: .005, step: .5});
    panel(g, a + .1, .36, b - .1, .92, .02); panel(g, a + .1, 1.06, b - .1, h - .14, .02);
    const r = Math.min(.17, (b - a) / 2 - .16), ring = (k, y) => range(0, 23, 23).map(i => [c + (r + k) * Math.cos(-i / 24 * TAU), y, 1.60 + (r * 1.45 + k) * Math.sin(-i / 24 * TAU)]);
    g.mat('brass'); g.loft([ring(.028, .02), ring(.024, .036), ring(0, .034), ring(-.006, .022)], {closeU: true, flip: true});
    g.mat('linen'); const o = g.vertex([c, .024, 1.6], [0, 1, 0], [0, 0]), v = ring(0, .024).map(p => g.vertex(p, [0, 1, 0], [p[0], p[2]])); v.forEach((p, i) => g.tri(o, p, v[(i + 1) % 24]));
    g.mat('brass'); g.box([a + .02, .018, .03], [b - .02, .024, .27], {bevel: .003}); g.box([e < 0 ? b - .10 : a + .03, .018, 1.02], [e < 0 ? b - .03 : a + .10, .025, 1.30], {bevel: .003});
    });
  }
}

// Dark oak fronts at the ends of the casings, Plate II: three shallow arches
// between turned columns under a carved frieze. The middle one holds the
// piano forward and a sideboard aft.
function oakEnds(s) {
  const front = (g, p, q, middle) => inWall(g, p, q, L => {
    const D = .42, m = L / 2, w = L / 2 + .03, oak = 'diningOak', cx = [-3.0, -1.12, 1.12, 3.0], b = {bevel: .008, step: .4};
    g.step = .28;
    sheet(g, -F, L + F, [], {mat: oak, y: F});
    // Returns to the sides, frieze and cornice.
    g.mat(oak);
    for (const e of [-1, 1]) g.box([m + e * w - (e > 0 ? .06 : 0), F, 0], [m + e * w + (e > 0 ? 0 : .06), D - .06, H - .02], {bevel: .006, step: .4});
    g.box([m - w, F, 2.44], [m + w, D, H], {step: .4, bevel: .004});
    g.mat('diningOakCarved'); const nf = 14; for (let i = 0; i < nf; i++) face(g, m - w + 2 * w * i / nf, 2.50, m - w + 2 * w * (i + 1) / nf, 2.66, D + .004, (a, c) => [c / .16, a / (2 * w / nf)]);
    course(g, [[0, 2.42], [.02, 2.42], [.03, 2.45], [.05, 2.46], [.05, 2.485], [0, 2.50]], [[m - w, m + w]], D, oak); course(g, [[0, 2.66], [.02, 2.66], [.035, 2.68], [.07, 2.695], [.09, 2.735], [.12, 2.76], [.13, 2.80], [.13, H]], [[m - w, m + w]], D, oak);
    // Turned columns on pedestals.
    for (const x of cx) {
      g.mat(oak); g.box([m + x - .11, D - .20, 0], [m + x + .11, D + .02, .16], b); g.box([m + x - .09, D - .18, .16], [m + x + .09, D, .84], b); g.box([m + x - .115, D - .205, .84], [m + x + .115, D + .025, .92], b);
      picture(g, m + x - .06, .24, m + x + .06, .76, D, [[.014, 0], [.012, .008], [0, .010], [-.004, 0], [.014, 0]]);
      g.at(place(m + x, D - .09, .92), () => g.turn([[.085, 0], [.085, .03], [.055, .05], [.050, .07], [.085, .13], [.095, .21], [.080, .29], [.048, .33], [.062, .345], [.062, .365], [.044, .38], [.050, .40], [.042, .75], [.036, 1.20], [.050, 1.215], [.050, 1.24], [.038, 1.26], [.045, 1.32], [.085, 1.38], [.09, 1.40]], 18));
      g.box([m + x - .10, D - .19, 2.32], [m + x + .10, D + .01, 2.44], b);
    }
    // Flat four-centred arches and carved backs.
    for (let i = 0; i < 3; i++) {
      const a = m + cx[i] + .10, c = m + cx[i + 1] - .10, o = (a + c) / 2, r = (c - a) / 2, tudor = t => { const k = Math.abs(t); return 2.14 + .24 * (k > .72 ? (1 - ((k - .72) / .28) ** 2) * .55 : .55 + .45 * (1 - k / .72)); };
      g.mat(oak);
      const pts = range(-1, 1, 24).map(t => [o + r * t, tudor(t)]);
      g.loft([pts.map(([x, z]) => [x, D - .04, z]), pts.map(([x]) => [x, D - .04, 2.45])], {flip: true});
      g.loft([pts.map(([x, z]) => [x, D - .12, z]), pts.map(([x, z]) => [x, D - .04, z])], {flip: true});
      g.mould([[0, 0], [0, .016], [.025, .022], [.045, .010], [.045, 0], [0, 0]], pts.map(([x, z]) => [x, D - .04, z]), {up: [0, 1, 0], step: .5});
      const n = i === 1 ? 3 : 2;
      for (let j = 0; j < n; j++) {
        const u = mix(a, c, j / n) + .07, v = mix(a, c, (j + 1) / n) - .07;
        for (const [z0, z1] of i === 1 ? [[1.30, 2.14]] : [[.98, 2.14], [.20, .84]]) { g.mat('diningOakCarved'); face(g, u, z0, v, z1, F + .012, (x, z) => [x / (v - u), z / (z1 - z0)]); g.mat(oak); picture(g, u, z0, v, z1, F, [[.035, 0], [.035, .018], [.015, .030], [0, .018], [-.008, .010], [-.008, 0], [.035, 0]]); }
      }
      if (i !== 1) { g.mat(oak); g.box([a - .02, F, .86], [c + .02, F + .05, .92], {bevel: .008}); }
    }
    g.mat('jacobeanFoot'); g.box([m - w, F, 0], [m + w, F + .02, .15], {});
    middle(g, m);
  });
  const lampBowls = g => { void g; };
  s.part({id: 'dining/oak-forward', name: 'Oak front with the piano', parent: 'dining', material: 'diningOak', evidence: `${P2}; ${F76} for the recess and stool`, ...OLY, note: 'The plate is dark here. The piano is read from its long ledge and carved base, and from the stool on the plan.'}, g => {
    front(g, [CAS_F, -3.164], [CAS_F, 3.164].map((v, i) => i ? 3.164 : v), (k, m) => upright(k, m)); lampBowls(g);
  });
  s.part({id: 'dining/oak-after', name: 'Oak front with the sideboard', parent: 'dining', material: 'diningOak', evidence: `${F76} for its depth; style from ${P2}`, status: 'inferred'}, g => front(g, [CAS_A, 3.194], [CAS_A, -3.194], (k, m) => sideboard(k, m)));
}
function upright(g, m) {
  const y = .10, b = {bevel: .01, step: .4};
  g.mat('diningOak');
  g.box([m - .80, y, .08], [m + .80, y + .30, 1.26], b); g.box([m - .84, y - .02, 1.26], [m + .84, y + .35, 1.31], {bevel: .012, step: .4});
  g.box([m - .80, y + .28, .60], [m + .80, y + .60, .70], b);
  for (const e of [-1, 1]) { g.box([m + e * .80 - (e > 0 ? .07 : 0), y + .28, .70], [m + e * .80 + (e > 0 ? 0 : .07), y + .58, .82], {bevel: .018}); g.at(place(m + e * .73, y + .52, 0), () => g.turn([[.045, 0], [.05, .05], [.03, .09], [.06, .22], [.045, .32], [.028, .36], [.045, .40], [.03, .46], [.05, .60]], 12)); g.box([m + e * .74 - .05, y + .28, 0], [m + e * .74 + .05, y + .60, .06], b); }
  g.mat('diningOakCarved');
  for (const [u, v] of [[-.74, -.26], [-.24, .24], [.26, .74]]) face(g, m + u, .86, m + v, 1.22, y + .305, (x, z) => [x / (v - u), z / .36]);
  face(g, m - .66, .14, m + .66, .56, y + .305, (x, z) => [z / .42, x / 1.32]);
  g.mat('china'); g.box([m - .70, y + .42, .70], [m + .70, y + .565, .725], {bevel: .003});
  g.mat('dark'); for (let i = 0; i < 51; i++) if (![2, 6].includes(i % 7)) g.box([m - .685 + i * .0269, y + .42, .725], [m - .672 + i * .0269, y + .515, .737], {step: 1});
  g.mat('diningOak'); g.box([m - .73, y + .30, .70], [m + .73, y + .425, .84], b);
  // Long stool, as marked on Fig. 76.
  g.box([m - .42, y + .80, .40], [m + .42, y + 1.12, .45], b); for (const [i, j] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) g.at(place(m + i * .37, y + .84 + j * .24, 0), () => g.turn([[.02, 0], [.026, .03], [.018, .07], [.032, .20], [.018, .33], [.028, .40]], 9));
  g.mat('diningHide'); g.box([m - .42, y + .80, .45], [m + .42, y + 1.12, .50], {bevel: .02});
}
function sideboard(g, m) {
  const y = F, b = {bevel: .01, step: .4};
  g.mat('diningOak');
  g.box([m - .98, y, .06], [m + .98, y + .48, .92], b); g.box([m - 1.0, y, 0], [m + 1.0, y + .50, .09], b); g.box([m - 1.02, y, .92], [m + 1.02, y + .54, .97], {bevel: .012, step: .4});
  for (const x of [-.98, -.33, .33, .98]) g.at(place(m + x - Math.sign(x) * (Math.abs(x) > .5 ? .06 : 0), y + .50, .10), () => g.turn([[.035, 0], [.035, .03], [.022, .06], [.042, .28], [.035, .45], [.02, .50], [.035, .54], [.022, .60], [.035, .80]], 12));
  for (const [u, v] of [[-.86, -.40], [-.26, .26], [.40, .86]]) { g.mat('diningOakCarved'); face(g, m + u, .16, m + v, .66, y + .485, (x, z) => [x / (v - u), z / .5]); g.mat('diningOak'); picture(g, m + u, .16, m + v, .66, y + .48, [[.02, 0], [.02, .012], [.006, .018], [0, 0], [.02, 0]]); picture(g, m + u, .72, m + v, .86, y + .48, [[.016, 0], [.012, .010], [0, .008], [0, 0], [.016, 0]]); g.mat('brass'); g.at(place(m + (u + v) / 2, y + .50, .79), () => g.turn([[0, -.016], [.014, -.008], [.016, 0], [.014, .008], [0, .016]], 8)); }
  // Mirror behind and plate on top.
  g.mat('mirror'); face(g, m - .86, 1.10, m + .86, 1.26, y + .02);
  g.mat('silver');
  for (const [x, k] of [[-.62, 1], [.62, 1], [0, 1.25]]) g.at(place(m + x, y + .25, .97), () => g.turn([[.09, 0], [.095, .012], [.035, .03], [.025, .07], [.09, .13], [.13, .19], [.128, .195], [.03, .14], [0, .135]].map(([r, z]) => [r * k, z * k]), 20));
  for (const x of [-.34, .34]) g.at(place(m + x, y + .22, .97), () => { g.mat('silver'); g.turn([[.055, 0], [.055, .012], [.018, .03], [.014, .22], [.03, .25]], 12); for (const q of [-1, 0, 1]) { g.tube(range(0, 1, 6).map(t => [q * .09 * t, 0, .22 - .03 * Math.sin(t * Math.PI) + .06 * t]), .006, 5); g.mat('china'); g.at(place(q * .09, 0, .27), () => g.turn([[.010, 0], [.010, .09], [0, .092]], 7)); g.mat('silver'); } });
}

function saloonCeiling(s) {
  const span = (g, x0, x1, draw) => { const n = Math.max(1, Math.round((x1 - x0) / 5.5)); for (let i = 0; i < n; i++) along(g, mix(x0, x1, i / n), mix(x0, x1, (i + 1) / n), L => draw(L)); };
  // The squares hang one to a bay, .235 of it forward of a column: H1544 gives .255 +- .018,
  // Titanic's st0377 .216. They were drawn halfway between two columns until December 2026.
  const PAST = .235, m = BAY / 2, list = (a, b, off = 0, clear = .6) => range(-4, 12, 16).map(k => PILLARS + BAY * (k + PAST) + off).filter(x => x > a + clear && x < b - clear);
  // Strips of ceiling between two girders: ends, sides, and which of the sides has a cove.
  const STRIPS = [...[-1, 1].map(e => ({a: AFT, b: MID, lo: e < 0 ? -OUT : IN, hi: e < 0 ? -IN : OUT})), {a: CAS_A + .3, b: CAS_F - .3, lo: -IN, hi: IN}];
  const flat = (x, y) => [x, y, H], half = t => (t.hi - t.lo) / 2 - SALOON.row, mid = t => (t.lo + t.hi) / 2;
  // Recessed bays between the partitions, their lamps even about the middle of each. The rows are
  // measured from the ship's side in H1545; that they stand even about the middle is inferred.
  const RECESSES = [[AFT, T1], [T1, T2], [T2, MID]], ROWS = [0, 1, 2].map(k => LINE - .70 - RECESS.b * k);
  const spots = RECESSES.flatMap(([a, b]) => ROWS.flatMap((y, r) => (r === 1 ? [-2, 0, 2] : [-3, -1, 1, 3]).map(k => ({x: (a + b) / 2 + k * RECESS.a, y, kind: r === 1 ? 'pointed' : 'cornered', a, b}))));
  s.part({id: 'dining/girders', name: 'Cased girders', parent: 'dining/ceiling', material: 'jacobean', evidence: `${P2}; four lines from the builder’s text, p. 22`, ...OLY}, g => both(s, k => {
    span(k, AFT + .05, MID - .05, L => girder(k, L, -OUT, {crown: -1})); span(k, CAS_A, CAS_F, L => girder(k, L, -IN));
    span(k, AFT + .05, CAS_A, L => girder(k, L, -IN, {sides: [-1]})); span(k, CAS_F, MID - .05, L => girder(k, L, -IN, {sides: [-1]}));
  }));
  s.part({id: 'dining/coves', name: 'Coves with interlaced ribs', parent: 'dining/ceiling', material: 'jacobeanCeiling', evidence: `${YARD}; photograph st0377`, status: 'photograph', note: 'The same loops show in both pictures.'}, g => {
    both(s, k => { span(k, AFT + .05, MID - .05, L => { cove(k, L, -OUT, 1); cove(k, L, -IN, -1); }); span(k, CAS_A + .4, CAS_F - .4, L => cove(k, L, -IN, 1)); });
    for (const t of STRIPS) for (const [y, e] of [[t.lo, 1], [t.hi, -1]]) {
      for (const x of list(t.a, t.b)) along(g, x - .5, x + .5, () => springing(pen(g, onCove(y, e), undefined, [.5, 0]), SALOON.row - SALOON.half + onCove(y, e).more));
      for (const x of list(t.a, t.b, m, .95)) along(g, x - .5, x + .5, () => curls(pen(g, onCove(y, e), undefined, [.5, 0]), SALOON.row - SALOON.across + onCove(y, e).more));
    }
  });
  s.part({id: 'dining/strapwork', name: 'Plaster strapwork', parent: 'dining/ceiling', material: 'jacobeanCeiling', evidence: `${YARD}; photograph st0377`, status: 'photograph', note: 'Beaded straps, squares and four-lobed figures laid out from the two pictures. The four lobes are drawn closer athwart in the side strips, because the outer girder still lies about .1 nearer than those pictures have it.'}, g => {
    for (const t of STRIPS) { for (const x of list(t.a, t.b)) along(g, x - .5, x + .5, () => squares(pen(g, flat, undefined, [.5, mid(t)]), half(t))); for (const x of list(t.a, t.b, m, .95)) along(g, x - .5, x + .5, () => between(pen(g, flat, undefined, [.5, mid(t)]), half(t), m)); }
  });
  s.part({id: 'dining/squares', name: 'Raised squares with a wreath', parent: 'dining/strapwork', material: 'jacobeanCeiling', evidence: `${YARD}; photograph st0377`, status: 'photograph'}, g => {
    for (const t of STRIPS) for (const x of list(t.a, t.b)) for (const e of [-1, 1]) along(g, x - .5, x + .5, () => {
      const y = mid(t) + e * half(t), h = SALOON.half, d = .035, on = (a, b) => [a, b, H - d], q = r => [[.5 - r, y - r], [.5 + r, y - r], [.5 + r, y + r], [.5 - r, y + r]];
      g.mat('jacobeanCeiling');
      g.loft([[h, H], [h, H - d - .004]].map(([r, z]) => [...q(r), q(r)[0]].map(p => [...p, z])), {creaseCol: [1, 2, 3], flip: true});
      strapFrame(g, q(h - .024), on, {w: .048});
      boss(g, 'wreath', [.5, y], 2 * h - .09, 0, on);
    });
  });
  s.part({id: 'dining/recess-plaster', name: 'Interlaced ribbons over the recessed bays', parent: 'dining/ceiling', material: 'jacobeanCeiling', evidence: 'Harland & Wolff H1545', ...OLY, note: 'Ribbons, rosettes and buds laid out from the picture. That the pattern stands even about each bay is inferred.'}, g => {
    for (const t of spots) for (const e of [-1, 1]) along(g, t.x - .5, t.x + .5, () => (t.kind === 'pointed' ? pointed : cornered)(pen(g, flat, [t.a + .22 - t.x + .5, e < 0 ? -LINE + .22 : OUT + .30, t.b - .22 - t.x + .5, e < 0 ? -OUT - .30 : LINE - .22], [.5, e * t.y])));
  });
  s.part({id: 'dining/columns', name: 'Columns', parent: 'dining/floor', material: 'jacobean', evidence: `${SB}p. 22 for 9 ft spacing; ${P2} and st0377 for form`, status: 'photograph', note: 'Four places on each outer line are unresolved on the plan and are left without a column. The outer line stands with the screens and the girder, as in H1545; the plan has its marks .27 nearer the middle, inside the round tables.'}, g => { for (const i of itemsIn('d-dining')) if (i.kind === 'fluted') g.put('dining/post', i.x, Math.abs(i.y) > 6 ? Math.sign(i.y) * OUT : i.y, Z(i.x), 0); });
  s.part({id: 'dining/lamps', name: 'Ceiling lamps', parent: 'dining/ceiling', material: 'diningBowl', evidence: `${YARD}; Harland & Wolff H1545 for the bays; photograph st0377`, status: 'photograph', note: 'A bowl under every square and a small lantern at every knot of the bays. The third row of bowls drawn before stands in no picture. Their light together is kept as it was.'}, g => {
    const hang = (kind, x, y, up, power) => { g.put(kind, x, y, Z(x) + H - up, 0); g.lamp([x, y, Z(x) + H - .24], [1, .80, .56], power, .16); };
    for (const t of STRIPS) for (const x of list(t.a, t.b)) for (const e of [-1, 1]) hang('dining/bowl-small', x, mid(t) + e * half(t), .035, 2.25);
    for (const t of spots) for (const e of [-1, 1]) hang('dining/lantern', t.x, e * t.y, 0, 1.05);
  });
  // Plate II is a drawing. It has small lamps under the girders and a third row of bowls, which
  // neither H1544, H1545 nor Titanic's st0377 shows: they are not drawn.
  s.part({id: 'dining/wall-lamps', name: 'Wall lamps', parent: 'dining/sides', material: 'gilt', evidence: P2 + ': between the flat windows', ...OLY}, g => {
    const x0 = (T1 + T2) / 2; for (const e of [-1, 1]) for (const d of [-1.38, 1.38]) { const y = e * (LINE - F - .004); g.put('dining/bracket', x0 + d, y, Z(x0) + 1.92, e < 0 ? Math.PI / 2 : -Math.PI / 2); g.lamp([x0 + d, y - e * .22, Z(x0) + 1.84], [1, .76, .50], 1.6, .06); }
  });
}

// The plan marks seats up to the middle line of a wall. Panelling takes some of
// that depth, so a seat that would cut into it moves forward the difference.
function clear(i, ring, back, room = .16, side = Infinity) {
  const a = i.angle + Math.PI / 2, d = [Math.cos(a), Math.sin(a)], p = [i.x - d[0] * back, i.y - d[1] * back];
  let inside = false, near = Infinity;
  for (let k = 0; k < ring.length; k++) {
    const [u, v] = [ring[k], ring[(k + 1) % ring.length]], e = [v[0] - u[0], v[1] - u[1]], t = Math.max(0, Math.min(1, ((p[0] - u[0]) * e[0] + (p[1] - u[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2 || 1)));
    near = Math.min(near, Math.hypot(p[0] - u[0] - e[0] * t, p[1] - u[1] - e[1] * t));
    if ((u[1] > p[1]) !== (v[1] > p[1]) && p[0] < u[0] + (p[1] - u[1]) / (v[1] - u[1]) * (v[0] - u[0])) inside = !inside;
  }
  const s = Math.min(inside ? near : -near, side - Math.abs(p[1])), move = Math.max(0, Math.min(.45, room - s));
  return {...i, x: i.x + d[0] * move, y: i.y + d[1] * move};
}
const DINERS = ['host'], ROUND = ['ring8', 'oval10', 'oval12'];
function saloonTables(s) {
  const all = itemsIn('d-dining'), seats = all.filter(i => DINERS.includes(i.kind)).map(i => clear(i, roomOf('d-dining').ring, .27, .13, LINE)), tables = all.filter(i => !['host', 'fluted'].includes(i.kind));
  for (const t of new Map(tables.map(t => [t.kind, t])).values()) {
    s.kind('dining/table-' + t.kind, {material: 'linen', evidence: `${WSL} for size; ${P2} for the cloth`, ...OLY, label: 'Table with its cloth'}, g => cloth(g, t.length, t.breadth, ROUND.includes(t.kind)));
    s.kind('dining/foot-' + t.kind, {material: 'diningOak', evidence: P2 + ': feet show below the cloths', ...OLY, solid: true, label: 'Pillar of a table'}, g => foot(g, t.length, t.breadth, ROUND.includes(t.kind)));
  }
  s.part({id: 'dining/tables', name: 'Tables', parent: 'dining/floor', material: 'linen', evidence: WSL, status: 'measured', note: '115 tables.'}, g => { for (const t of tables) { for (const k of ['table-', 'foot-']) g.put('dining/' + k + t.kind, t.x, t.y, Z(t.x) + .004, t.angle); g.put('dining/table-lamp', t.x, t.y, Z(t.x) + .004 + TOP, t.x * 3); } });
  s.part({id: 'dining/chairs', name: 'Dining chairs', parent: 'dining/floor', material: 'diningOak', evidence: `${WSL} for place; ${P2} for form`, status: 'measured', note: '554 chairs. Those whose mark reaches into the panelling stand a little forward of it.'}, g => { for (const c of seats) for (const k of ['chair', 'chair-seat']) g.put('dining/' + k, c.x, c.y, Z(c.x) + .004, c.angle + Math.PI / 2); });
  s.part({id: 'dining/settings', name: 'Plates, napkins, glass and silver', parent: 'dining/tables', material: 'china', evidence: P2, ...OLY, note: 'One for every chair.'}, g => {
    for (const c of seats) {
      const a = c.angle + Math.PI / 2, d = [Math.cos(a), Math.sin(a)];
      const near = tables.map(t => ({t, d: Math.hypot(c.x - t.x, c.y - t.y) - (t.length + t.breadth) / 4})).sort((p, q) => p.d - q.d)[0].t;
      const u = Math.cos(near.angle), v = Math.sin(near.angle), within = k => { const x = c.x + d[0] * k - near.x, y = c.y + d[1] * k - near.y, p = (x * u + y * v) / (near.length / 2), q = (-x * v + y * u) / (near.breadth / 2); return ROUND.includes(near.kind) ? p * p + q * q < 1 : Math.abs(p) < 1 && Math.abs(q) < 1; };
      let k = 0; while (k < 1.4 && !within(k)) k += .01;
      if (k >= 1.4) continue;
      k += .145;
      g.put('dining/setting', c.x + d[0] * k, c.y + d[1] * k, Z(c.x) + .004 + TOP, a);
    }
  });
}

// --- reception room -------------------------------------------------------------
const WELL = {a: 160.45, b: 165.628, y: 3.02}, LIFT = {a: 165.628, b: 167.88, y: 3.02}, SERVICE = {a: 165.80, b: 168.86, lo: 5.70, hi: 7.02};
function reception(s) {
  const r = roomOf('d-reception'), R = 'dining/reception';
  s.part({id: R, name: 'First-class reception room', parent: 'dining', material: 'jacobean', evidence: `${PLAN}; ${F77}`, ...OLY});
  s.part({id: R + '/carpet', name: 'Axminster carpet', parent: R, material: 'receptionCarpet', evidence: `${F77}; text p. 70`, ...OLY, note: 'Dark and richly coloured, by the text. Figure and hues are inferred.'}, g => g.fill(r.ring, ([x, y]) => [x, y, Z(x) + .010], {step: .4, uv: ([x, y]) => [y, x], holes: [[161.11, -WELL.y, LIFT.b, WELL.y], [165.93, 5.82, 168.08, 6.9]]}));
  s.part({id: R + '/rug', name: 'Rug at the foot of the stairs', parent: R + '/carpet', material: 'receptionRug', evidence: F77, ...OLY}, g => { const a = 157.35, b = 160.15, w = 1.95; g.mat('receptionRug'); g.quad([b, -w, Z(b) + .018], [0, 2 * w, 0], [a - b, 0, Z(a) - Z(b)], {step: .35, uv: (u, v) => [u / (2 * w), v / (b - a)]}); g.mould([[0, 0], [.004, .010], [0, .010]], [[a, -w, Z(a) + .004], [b, -w, Z(b) + .004], [b, w, Z(b) + .004], [a, w, Z(a) + .004]], {closed: true}); });
  s.part({id: R + '/ceiling', name: 'Plaster ceiling', parent: R, material: 'jacobeanCeiling', evidence: F77, ...OLY}, g => {
    g.fill(r.ring, ([x, y]) => [x, y, Z(x) + H], {step: .4, flip: true, holes: [[WELL.a, -WELL.y, LIFT.b, WELL.y]]});
    // The edge of the well is bowed over the lowest steps.
    const brow = plan.cuts.find(c => c.deck === 'C' && c.name === 'grand').brow.map(([x, y]) => [x, y]);
    for (const e of [-1, 1]) for (let i = 1; i < brow.length; i++) { const [p, q] = [brow[i - 1], brow[i]]; g.quad([WELL.a, e > 0 ? p[1] : -q[1], Z(WELL.a) + H], [0, q[1] - p[1], 0], [(p[0] + q[0]) / 2 - WELL.a + .001, 0, 0]); }
    for (const e of [-1, 1]) g.quad([WELL.a, e > 0 ? brow.at(-1)[1] : -WELL.y, Z(WELL.a) + H], [0, WELL.y - brow.at(-1)[1], 0], [brow.at(-1)[0] - WELL.a, 0, 0]);
  });
  s.part({id: R + '/sidelights', name: 'Side lights behind the windows', parent: R, material: 'white', evidence: 'Titanic’s hull photographs, read into the plan', status: 'measured'}, g => sidelights(g, MID + .05, FORE - .05));
  s.part({id: R + '/sides', name: 'Side walls with arched windows', parent: R, material: 'jacobean', evidence: `${F77}: arched windows between panels in the distance`, ...OLY, note: 'Window centres follow Titanic’s side lights. The glass repeats the saloon.'}, g => both(s, k => inWall(k, [MID, -LINE], [FORE, -LINE], L => {
    const xs = [148.59, 150.42, 152.25, 154.08, 156.82, 158.65, 160.48, 162.31].map(x => x - MID), r0 = .36, lo = 1.06, z = 2.06;
    sheet(k, 0, L, xs.map(x => ({a: x - r0, b: x + r0, lo, hi: z + r0}))); lower(k, L, [], {pitch: .915}); crown(k, L);
    xs.forEach(x => archedLight(k, x, r0, lo, z));
    const posts = [.12, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), L - .12];
    posts.forEach((x, i) => { if (i === 4) { for (const e of [-1, 1]) pilaster(k, x + e * .46, .18); panel(k, x - .34, DADO + .1, x + .34, 2.5, F, true); } else pilaster(k, x, .20); });
  })));
  // Walls round the room, starboard half.
  s.part({id: R + '/after-wall', name: 'After wall with arches to the saloon', parent: R, material: 'jacobean', evidence: `${PLAN}; ${P2} and ${F77} for the arches`, ...OLY}, g => both(s, k => inWall(k, [MID, -3.164], [MID, -SHELL], L => {
    const door = {a: .281, b: 1.771, lo: 0, hi: 2.37}, arches = FARCHES.filter(v => v > .7).map(v => L - v);
    sheet(k, -F, L, [door, ...arches.map(v => archHole(v))]); lower(k, L, [door], {pitch: 1.42}); surround(k, door.a, door.b, 2.30, F, .11);
    arcade(k, arches); for (const v of arches) pilaster(k, v + .71, .17, {top: 2.375, crownTo: false}); pilaster(k, arches[0] - .69, .15, {top: 2.375, crownTo: false});
    friezed(k, -F, L);
  })));
  s.part({id: R + '/casing', name: 'Panelling of the casing', parent: R, material: 'jacobean', evidence: F77, ...OLY}, g => {
    both(s, k => inWall(k, [CX, -3.164], [MID, -3.164], L => wall(k, L, {ext: [F, F], pitch: .95})));
    inWall(g, [CX, 3.164], [CX, -3.164], L => {
      // Panel, arch, tapestry, arch, panel: Fig. 77.
      const m = L / 2, arches = [m - 1.98, m + 1.98], opt = {r: .37, z0: DADO + .06, z: 2.03, open: false, back: true};
      sheet(g, -F, L + F, arches.map(v => archHole(v, opt))); lower(g, L, [], {pitch: .9}); arcade(g, arches, opt); crown(g, L + F, F, -F);
      for (const v of [.10, m - 1.98 - .60, m - 1.98 + .60, m + 1.98 - .60, m + 1.98 + .60, L - .10]) pilaster(g, v, .15);
      for (const e of [-1, 1]) { const a = m + e * 3.05, b = m + e * 2.70; panel(g, Math.min(a, b) + .02, DADO + .12, Math.max(a, b) - .02, 2.48); }
      panel(g, m - 1.25, DADO + .10, m + 1.25, 2.52);
    });
  });
  s.part({id: R + '/tapestry', name: 'Tapestry facing the staircase', parent: R + '/casing', material: 'artTapestry', evidence: `${F77}; text p. 70`, ...OLY, note: 'Painted anew by Codex for the Aubusson panel after the “Chasses de Guise”: the tree, huntsmen, hounds and border follow the plate, the rest and all hues are inferred.'}, g => inWall(g, [CX, 3.164], [CX, -3.164], L => {
    const m = L / 2, w = 1.12, z0 = 1.10, z1 = 2.46; hang(g, 'tapestry', [m + w, F + .02, z0], [-2 * w, 0, 0], [0, 0, z1 - z0], {step: .2});
    g.mat('mahogany'); picture(g, m - w, z0, m + w, z1, F, [[-.004, 0], [-.004, .024], [.012, .030], [.024, .022], [.024, 0], [-.004, 0]]);
  }));
  s.part({id: R + '/fore-walls', name: 'Walls beside and ahead of the staircase', parent: R, material: 'jacobean', evidence: PLAN, ...OLY, note: 'Panelled like the rest. No picture shows them.'}, g => {
    both(s, k => {
      inWall(k, [FORE, -SHELL], [FORE, -8.85], L => wall(k, L, {ext: [0, F]}));
      inWall(k, [FORE, -8.85], [168.911, -8.85], L => wall(k, L, {ext: [F, 0], holes: [{a: 1.37, b: 2.65, lo: 0, hi: 2.27}]}));
      inWall(k, [168.911, -8.85], [168.911, -5.5], L => wall(k, L, {ext: [0, F]}));
      inWall(k, [168.911, -5.5], [END, -5.5], L => wall(k, L, {ext: [F, 0], holes: [{a: .685, b: 3.225, lo: 0, hi: 2.37}]}));
    });
    inWall(g, [END, -5.5], [END, 5.5], L => wall(g, L, {}));
  });
  s.part({id: R + '/service-stair', name: 'Enclosure of the service stair', parent: R, material: 'jacobean', evidence: 'The Shipbuilder 1911, Plate IV, D and E: the flight, its foot aft beside a door on E', status: 'inferred', note: 'Plate IV shows the stair free in the first-class entrance, whose walls stood elsewhere than on Titanic. Here it comes up in the corner of the reception room. The panelled casing with a door at its head is inferred: it keeps the well safe.'}, g => {
    // The flight climbs forward (Plate IV, E: door aft of its foot), so one steps off at x 168.08.
    // The casing goes on to the wall of the entrance and has its door there, to the room (#106).
    const {a, b, lo, hi} = SERVICE, t = F;
    for (const [p, q, holes] of [[[b, lo], [a, lo], [{a: .08, b: .74, lo: 0, hi: 2.05}]], [[a, lo], [a, hi], []], [[a, hi], [b, hi], []]]) inWall(g, p, q, L => {
      const from = holes[0]?.b ?? 0, l = L - from; // the panels stand beside the door
      sheet(g, -t, L + t, holes); lower(g, L, holes, {pitch: .8}); crown(g, L); { const n = Math.max(1, Math.round(l / .85)); for (let i = 0; i < n; i++) panel(g, from + mix(0, l, i / n) + .08, 1.0, from + mix(0, l, (i + 1) / n) - .08, 2.5, F); }
      // Plain boards inside, which cover the backs of the mouldings.
      g.mat('white'); for (const [u, v, z] of holes.length ? [[0, holes[0].a, 0], [holes[0].a, holes[0].b, holes[0].hi], [holes[0].b, L, 0]] : [[0, L, 0]]) g.quad([u, -.024, z], [v - u, 0, 0], [0, 0, H - z], {step: .4});
      for (const h of holes) { surround(g, h.a, h.b, h.hi, F, .07); g.leaf([h.a, 0], [h.b, 0], '', () => { g.mat('jacobean'); g.box([h.a, -.02, .01], [h.b, .02, h.hi], {bevel: .004}); panel(g, h.a + .1, .2, h.b - .1, .9, .02); panel(g, h.a + .1, 1.05, h.b - .1, 1.95, .02); g.mat('brass'); g.at(place(freeEdge(g, h.a, h.b, 0) === h.a ? h.a + .06 : h.b - .06, .045, 1.0), () => g.turn([[0, -.022], [.02, -.012], [.024, 0], [.02, .012], [0, .022]], 10)); }); }
    });
    // Bare lino round the head of the stair, in place of the carpet of the room.
    const c = plan.cuts.find(c => c.deck === 'D' && c.name === 'beside-grand'); g.mat('lino'); for (const [x0, x1, y0, y1] of [[a, c.a, lo, hi], [c.b, b, lo, hi], [c.a, c.b, lo, c.lo], [c.a, c.b, c.hi, hi]]) g.quad([x0, y0, Z(x0) + .014], [x1 - x0, 0, Z(x1) - Z(x0)], [0, y1 - y0, 0], {step: .4});
  });
  receptionCeiling(s, R); receptionThings(s, R);
}

function receptionCeiling(s, R) {
  const Y = Math.max(...linesUnder('C', 152, 160)), stations = [0, 1, 2, 3, 4].map(k => 149.504 + BAY * k);
  s.part({id: R + '/beams', name: 'Cased beams', parent: R + '/ceiling', material: 'jacobean', evidence: F77 + ': flat beams over the columns', ...OLY}, g => {
    // Hangs as low as the girders of the saloon, of the same steel.
    const prof = [[-.12, H], [-.12, .23], [-.145, .21], [-.145, .17], [-.12, .15], [-.12, .03], [-.10, 0], [.10, 0], [.12, .03], [.12, .15], [.145, .17], [.145, .21], [.12, .23], [.12, H]].map(([o, u]) => [o, u === H ? H : GIRDER + u]);
    // To port the beam ends on the casing of the service stair.
    for (const e of [-1, 1]) { const end = e > 0 ? SERVICE.a : 168.911; for (let i = 0; i < 4; i++) along(g, mix(MID, end, i / 4), mix(MID, end, (i + 1) / 4), L => overhead(g, L, e * Y, prof)); }
    // The stairs module cases the edge of the well.
  });
  // Turned square round a wreath, broken lines, and an oval each side: Fig. 77.
  const diamond = (g, x, y, v, next) => {
    g.mat('jacobeanCeiling'); const a = .78, b = .68, at = l => l.map(([p, q]) => [x + p, y + q]);
    for (const k of [1, .86]) rib(g, at([[-a * k, 0], [0, -b * k], [a * k, 0], [0, b * k]]), true);
    wreath(g, x, y, .37);
    // A square that stands alone sends out broken lines to panels beside it.
    if (!next && v > 1) for (const f of [-1, 1]) { rib(g, at([[f * a, 0], [f * (a + .22), 0]])); rib(g, at([[f * (a + .22), -.17], [f * (a + .22), .17], [f * (a + .60), .17], [f * (a + .60), -.17]]), true); for (const e of [-1, 1]) rib(g, at([[f * .62, e * v * .62], [f * (a + .3), e * v * .62], [f * (a + .41), e * .17]])); }
    for (const e of [-1, 1]) if (v > 1) { rib(g, range(0, 25, 25).map(i => [x + .62 * Math.cos(i / 26 * TAU), y + e * (v * .62) + (v - .56) * .30 * Math.sin(i / 26 * TAU)]), true); }
    if (next) { const m = BAY / 2; rib(g, at([[a, 0], [m - .34, 0]])); rib(g, at([[m + .34, 0], [2 * m - a, 0]])); rib(g, at([[m - .34, 0], [m - .18, .30], [m + .18, .30], [m + .34, 0], [m + .18, -.30], [m - .18, -.30]]), true); if (v > 1) for (const e of [-1, 1]) rib(g, at([[.62, e * v * .62], [m - .3, e * v * .62], [m, e * v * .78], [m + .3, e * v * .62], [2 * m - .62, e * v * .62]])); }
  };
  s.part({id: R + '/strapwork', name: 'Plaster strapwork', parent: R + '/ceiling', material: 'jacobeanCeiling', evidence: F77, ...OLY, note: 'The turned squares with a lamp and their ovals follow the figure. Spacing is inferred.'}, g => {
    const draw = (k, list, y, v) => list.forEach((x, i) => along(k, x - .5, x + .5, () => diamond(k, .5, y, v, i < list.length - 1 && list[i + 1] - x < BAY * 1.01)));
    both(s, k => { draw(k, stations, -7.75, 1.9); draw(k, stations, -11.75, 1.9); draw(k, stations.slice(0, 3), -4.45, .9); draw(k, [163.6, 166.3], -7.3, 1.2); });
    draw(g, [157.73], 0, 1.9); draw(g, [157.73], -3.4, .9); draw(g, [157.73], 3.4, .9); for (const y of [-2.75, 0, 2.75]) draw(g, [170.4], y, 1.2);
  });
  s.part({id: R + '/lamps', name: 'Ceiling lamps', parent: R + '/ceiling', material: 'diningBowl', evidence: F77, ...OLY}, g => {
    const hang = (x, y, p = 2.2) => { g.put('dining/bowl', x, y, Z(x) + H, 0); g.lamp([x, y, Z(x) + H - .30], [1, .78, .52], p, .22); };
    for (const e of [-1, 1]) { for (const x of stations) for (const y of [7.75, 11.75]) hang(x, e * y); for (const x of stations.slice(0, 3)) hang(x, e * 4.45, 1.7); hang(163.6, e * 7.3); hang(157.73, e * 3.4, 1.7); }
    hang(157.73, 0); hang(166.3, -7.3, 1.7); for (const y of [-2.75, 0, 2.75]) hang(170.4, y, 1.7);
  });
}

function receptionThings(s, R) {
  const all = itemsIn('d-reception').map(i => ['carmine', 'silk'].includes(i.kind) ? clear(i, roomOf('d-reception').ring, i.kind === 'silk' ? .31 : .38, .18, LINE) : i), of = k => all.filter(i => i.kind === k), z = x => Z(x) + .011;
  s.part({id: R + '/columns', name: 'Columns', parent: R + '/carpet', material: 'jacobean', evidence: `${F77} for form; ${SB}p. 22 for spacing`, ...OLY}, g => { for (const i of of('fluted')) g.put('dining/reception-post', i.x, i.y, Z(i.x)); });
  s.part({id: R + '/chairs', name: 'Cane chairs', parent: R + '/carpet', material: 'wicker', evidence: `${WSL} for place; ${F77} for form`, status: 'measured', note: 'Those whose mark reaches into the panelling stand a little forward of it.'}, g => { for (const i of of('carmine')) for (const k of ['cane-chair', 'cane-seat']) g.put('dining/' + k, i.x, i.y, z(i.x), i.angle + Math.PI / 2); });
  s.part({id: R + '/settees', name: 'Chesterfields', parent: R + '/carpet', material: 'receptionDamask', evidence: `${WSL} for place; ${F77} for form`, status: 'measured'}, g => { for (const i of of('silk')) for (const k of ['settee', 'settee-seat']) g.put('dining/' + k, i.x, i.y, z(i.x), i.angle + Math.PI / 2); });
  s.part({id: R + '/tea-tables', name: 'Tea tables', parent: R + '/carpet', material: 'wicker', evidence: `${WSL} for place; ${F77} for form`, status: 'measured'}, g => of('tea').forEach((i, n) => g.put(n % 3 === 1 ? 'dining/tea-table-laid' : 'dining/tea-table', i.x, i.y, z(i.x), n * 1.3)));
  s.part({id: R + '/palms', name: 'Palms', parent: R + '/carpet', material: 'leaf', evidence: WSL, status: 'measured', note: 'Marked as small rounds in groups of three. That they are plants is inferred.'}, g => of('posy').forEach((i, n) => g.put('dining/palm', i.x, i.y, z(i.x), n * 2.1, {scale: .92 + .06 * (n % 4)})));
  s.part({id: R + '/piano', name: 'Grand piano', parent: R + '/carpet', material: 'mahoganyDark', evidence: `${WSL} for place; text p. 70`, status: 'measured', note: 'Its case is inferred.'}, g => { const i = of('piano')[0]; g.at(place(i.x - .1, i.y + .25, z(i.x), i.angle + Math.PI, {scale: .86}), () => piano(g)); });
}

// --- gangway entrances ------------------------------------------------------------
function entrances(s) {
  const R = 'dining/entrances', GATES = plan.gangways.doors.filter(d => d.d === 'D' && d.side < 0 && d.x > FORE && d.x < END);
  s.part({id: R, name: 'First-class gangway entrances', parent: 'dining', material: 'jacobean', evidence: PLAN, ...OLY, note: 'No picture of them is known here. Finishes follow the reception room and the lift hall of Fig. 74.'});
  s.part({id: R + '/floors', name: 'Floors of linoleum tiles', parent: R, material: 'linoCheck', evidence: SB + 'Fig. 74 for the halls', status: 'inferred'}, g => { for (const id of rooms.slice(2)) g.fill(roomOf(id).ring, ([x, y]) => [x, y, Z(x) + .003], {step: .4, uv: ([x, y]) => [y, x]}); });
  s.part({id: R + '/ceilings', name: 'Plaster ceilings', parent: R, material: 'jacobeanCeiling', evidence: SB + 'Fig. 74: plain ribs in long panels', status: 'inferred'}, g => {
    for (const id of rooms.slice(2)) g.fill(roomOf(id).ring, ([x, y]) => [x, y, Z(x) + H], {step: .4, flip: true});
    both(s, k => { for (const [a, b, c, d] of [[FORE + .5, 168.6, -13.3, -9.4], [169.3, END - .5, -13.3, -6.1]]) along(k, a, b, L => { k.mat('jacobeanCeiling'); for (const o of [0, .16]) { const u = .34; k.mat('jacobeanCeiling'); rib(k, [[o + u, c + o], [L - o - u, c + o], [L - o - u, c + o + u], [L - o, c + o + u], [L - o, d - o - u], [L - o - u, d - o - u], [L - o - u, d - o], [o + u, d - o], [o + u, d - o - u], [o, d - o - u], [o, c + o + u], [o + u, c + o + u]], true); } }); });
  });
  s.part({id: R + '/lamps', name: 'Ceiling lamps', parent: R + '/ceilings', material: 'diningBowl', evidence: SB + 'Fig. 74', status: 'inferred'}, g => { for (const e of [-1, 1]) for (const [x, y] of [[166.3, 11.35], [171.0, 11.4], [171.0, 7.9]]) { g.put('dining/bowl', x, e * y, Z(x) + H); g.lamp([x, e * y, Z(x) + H - .3], [1, .78, .52], 1.9, .22); } });
  s.part({id: R + '/walls', name: 'White panelling', parent: R, material: 'jacobean', evidence: PLAN + ' for walls and doors', ...OLY}, g => both(s, k => {
    inWall(k, [END, -SHELL], [END, -5.5], L => wall(k, L, {holes: [{a: L - 1.03, b: L - .07, lo: 0, hi: 2.13}]}));
    inWall(k, [END, -5.5], [168.911, -5.5], L => wall(k, L, {ext: [0, F], holes: [{a: .686, b: 3.226, lo: 0, hi: 2.37}]}));
    inWall(k, [168.911, -5.5], [168.911, -8.85], L => wall(k, L, {ext: [F, 0]}));
    inWall(k, [168.911, -8.85], [FORE, -8.85], L => wall(k, L, {holes: [{a: 2.583, b: 3.863, lo: 0, hi: 2.27}]}));
    inWall(k, [FORE, -8.85], [FORE, -SHELL], L => wall(k, L, {}));
    // Lining of the side with a deep recess for each gangway door.
    const holes = GATES.map(d => ({a: d.x - FORE - d.w / 2 - .02, b: d.x - FORE + d.w / 2 + .02, lo: 0, hi: d.sill + d.h + .04}));
    inWall(k, [FORE, -LINE], [END, -LINE], L => wall(k, L, {holes}));
  }));
  s.part({id: R + '/gangway-doors', name: 'Gangway doors in the shell', parent: R + '/walls', material: 'white', evidence: 'Photograph st0406; plan', status: 'photograph', note: 'The outside is seen in the photograph. The inside, with its bars and clips, is inferred.'}, g => both(s, k => { for (const d of GATES) {
    const half = Math.min(SHELL, deckHalf('D', d.x)) - .045, w = d.w / 2 + .02, h = d.sill + d.h + .04;
    inWall(k, [d.x - w, -half], [d.x + w, -half], L => {
      const deep = half - LINE + F; k.mat('jacobean');
      for (const [x, e] of [[0, 1], [L, -1]]) k.quad([x, e > 0 ? 0 : deep, 0], [0, e > 0 ? deep : -deep, 0], [0, 0, h], {step: .5, back: false});
      k.quad([0, 0, h], [L, 0, 0], [0, deep, 0], {back: true}); k.mat('steelGrey'); k.quad([0, 0, d.sill], [L, 0, 0], [0, deep, 0]); k.quad([L, deep, 0], [-L, 0, 0], [0, 0, d.sill]);
      // Two steel leaves with a framed light high in each.
      k.mat('white'); face(k, 0, d.sill, L, h, .005);
      for (const e of [0, 1]) {
        const a = mix(0, L, e / 2) + .03, b = mix(0, L, (e + 1) / 2) - .03, c = (a + b) / 2; k.mat('white');
        k.box([a, .005, d.sill + .02], [b, .035, h - .03], {bevel: .008}); for (const z of [.55, 1.15]) k.box([a + .03, .035, d.sill + z], [b - .03, .06, d.sill + z + .06], {bevel: .008});
        k.mat('brass'); picture(k, c - .13, 1.62, c + .13, 1.96, .035, [[0, 0], [0, .018], [.03, .022], [.035, 0], [0, 0]]);
        k.mat('portInside'); face(k, c - .13, 1.62, c + .13, 1.96, .037); k.port([c, .05, 1.79], [0, 1, 0], .14);
        k.mat('steelGrey'); for (const z of [.35, .95, 1.5, 2.05]) k.box([e ? a - .01 : b - .10, .035, d.sill + z], [e ? a + .10 : b + .01, .065, d.sill + z + .04], {bevel: .006});
      }
    });
  } }));
  s.part({id: R + '/doors', name: 'Doors of the entrances', parent: R + '/walls', material: 'diningOak', evidence: PLAN, ...OLY, note: 'The pair to the reception room follows the saloon doors. The wide opening is left clear.'}, g => both(s, k => {
    inWall(k, [168.911, -8.85], [FORE, -8.85], () => k.at(place(3.223, 0, 0), () => grilleDoors(k, 1.28, 2.25)));
    // None in the way to the forward entrance passage: The Shipbuilder and the White Star plan draw it open. A shut one stood here.
  }));
}
void [TAU, archivolt, spandrels, frame, LIGHT, COVE];
