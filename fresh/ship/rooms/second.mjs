// Second- and third-class rooms, their stairs, and the galleys.
//
// The Shipbuilder 1911, pp. 95 to 101, describes these rooms. Its Figs. 112 to
// 119 show those of Olympic. Outlines, doors, windows, columns and the places
// of furniture come from the aligned plans: Titanic's own down to C deck, those
// of the class below it.
import {roomOf, itemsIn, plan, inside, deckZ, sheetOf, mastRing} from '../plan.mjs';
import {sheet} from '../sheets.mjs';
import {listOf} from '../networks.mjs';
import {bare, fill, lightsOf, openings} from '../lights-inside.mjs';
import {along, between, middle, linesUnder} from '../steel.mjs';
import {beamsIn, pillarsIn, PILLARS} from './steel-rooms.mjs';
import {caseIn, girderIn, flatOf, GROUND} from '../overhead.mjs';
import {POSTS, BENCH} from '../third-class.mjs';
import {place, mix, range, SB, OLY, fig, lining, onIt, lightsOn, gaps, wallFace, run, SKIRT, RAIL, THIN, CROWN, pan, rowOf, doorway, hoop, panes, reveal, archReveal, wallFrame, floorIn, ceilingIn, spans, beam, moulded, beamsOver, crossAt, FACE, UNDER,holesIn, fluted, ionic, pilaster, dentils, sweep, hung} from './second-parts.mjs';
import * as seats from './second-seats.mjs';
import * as stairs from './second-stairs.mjs';
import * as galley from './second-galley.mjs';
import * as third from './second-third.mjs';
import {drawFrame, framesOver} from '../opening-frames.mjs';
import * as entrance3 from './third-entrance.mjs';

const TAU = Math.PI * 2, ROOT = 'second', planOf = id => sheetOf(roomOf(id).d);
const HALLS = {'second-house': 'boat deck', 'a-second-entrance': 'A deck', 'b-second-main': 'B deck', 'c-second-entrance': 'C deck', 'd-second-hall': 'D deck', 'b-second-aft': 'B deck, aft', 'c-second-aft': 'C deck, aft'};
export const rooms = ['d-second', 'c-library', 'b-second-smoke', ...Object.keys(HALLS), 'f-third-dining-aft', 'f-third-dining-forward', 'c-3general', 'c-3smoke', 'c-3lobby', 'd3-saloon', 'd3-promenade', ...galley.rooms];

const v = (name, group, eye, target, fov = 62) => ({name, group, eye, target, fov});
export const views = {
  'second-dining': v('Second-class dining saloon (Fig. 113)', 'D deck', [44.1, -5.1, 18.36], [62, 4.5, 17.55], 64),
  'second-dining-wall': v('Second-class dining saloon, the side', 'D deck', [58.2, 9.5, 18.25], [54.4, 13.4, 18.0], 60),
  'second-library': v('Second-class library (Fig. 115)', 'B and C decks', [45.0, -4.6, 21.5], [55.2, 3.2, 20.95], 64),
  'second-smoking': v('Second-class smoking room (Fig. 117)', 'B and C decks', [46.2, -3.6, 24.26], [55.6, 2.6, 23.65], 64),
  'second-stairs': v('Second-class entrance, C deck (Fig. 112)', 'B and C decks', [57.0, -7.6, 21.42], [61.6, -1.4, 20.9], 66),
  'second-boat': v('Second-class entrance, boat deck', 'Boat and A decks', [59.4, 2.5, 29.8], [56.4, -1.2, 29.25], 72),
  'second-aftstairs': v('Second-class after entrance, C deck', 'B and C decks', [43.6, -5.6, 21.6], [38.4, 0, 21.0], 66),
  'second-third-dining': v('Third-class dining saloon (Fig. 118)', 'E, F and G decks', [118.5, 9.4, 12.72], [131.4, 11.2, 12.1], 62),
  'second-general': v('Third-class general room (Fig. 119)', 'B and C decks', [8.4, -1.0, 22.1], [17.2, -9.4, 21.3], 64),
  'second-third-smoke': v('Third-class smoking room', 'B and C decks', [17.9, 5.0, 22.0], [9, 8.6, 21.3], 64),
  'second-promenade': v('Third-class covered space, D deck', 'D deck', [206.2, -8.6, 19.35], [222, -4.4, 19.2], 66),
  'second-galley': v('Galley, D deck', 'D deck', [82.1, -.3, 18.05], [91, 2.6, 17.4], 68),
};
export const probes = Object.fromEntries(rooms.map(id => {
  const r = roomOf(id), [x0, y0, x1, y1] = r.box; let c = [(x0 + x1) / 2, (y0 + y1) / 2];
  if (!inside(r.ring, ...c)) c = r.mid;
  if (HALLS[id] && id !== 'c-second-aft' && id !== 'b-second-aft') c[0] = x0 + 1.6;
  if (/aft$/.test(id) && HALLS[id]) c[0] = x1 - 2;
  if (id.startsWith('f-third')) c = [c[0], 10.5];
  return [`second-${id}`, {lo: [x0, y0, r.z - .05], hi: [x1, y1, r.z + r.height], probe: [c[0], c[1], r.z + 1.7]}];
}));

const OAK = {wood: 'secondOak', field: 'secondOakField'};
// Pieces drawn with `tall` cannot block the light themselves, so a plain
// block of their size goes down with them: length, breadth and height.
const SHADE = {'second/squareTeak': [.64, .64, .75], 'second/tub': [.5, .5, .45], 'second/morocco': [.5, .5, .45], 'second/elbow': [.46, .46, .45]};
// `askew` turns the legs of a chair of the third class, `seat` its seat on them, in degrees.
const put = (g, name, i, more = 0, scale, how) => { const a = i.angle + Math.PI / 2 + more + (i.askew ?? 0), z = i.z + .004; g.put(name, i.x, i.y, z, a, {...scale && {scale}, ...i.seat && {pose: {seat: Math.round((.5 + i.seat / 360) * 1e4) / 1e4}}, ...how}); if (SHADE[name]) g.put('second/shade', i.x, i.y, z, a, {scale: SHADE[name]}); };
// Third-class benches: lengths of the plan that touch end to end in one line make one bench.
const benchRows = items => {
  const rows = [];
  for (const i of items) {
    const turn = i.angle + Math.PI / 2, u = [-Math.sin(turn), Math.cos(turn)], s = i.x * u[0] + i.y * u[1], q = i.x * u[1] - i.y * u[0], lo = s - i.length / 2, hi = s + i.length / 2;
    const row = rows.find(r => Math.abs(Math.sin((r.turn - turn) / 2)) < .005 && Math.abs(r.q - q) < .02 && lo < r.hi + .12 && hi > r.lo - .12);
    if (row) { row.lo = Math.min(row.lo, lo); row.hi = Math.max(row.hi, hi); } else rows.push({turn, u, q, lo, hi});
  }
  return rows.map(({turn, u, q, lo, hi}) => { const s = (lo + hi) / 2; return {x: s * u[0] + q * u[1], y: s * u[1] - q * u[0], turn, length: hi - lo}; });
};
// The deck rises along a bench, and its feet with it: `rise` to the right of whoever faces it.
const bench = (g, r, {x, y, turn, length}, more) => {
  const dx = -Math.sin(turn) * length / 2, z = r.floor(x) + .004, rise = +((r.floor(x + dx) - r.floor(x - dx)) / length).toFixed(4);
  g.put('prop/bench-third', x, y, z, turn, {with: {length: +length.toFixed(3), rise, ...more}});
  g.put('second/shade', x, y, z, turn, {scale: [more?.double ? 1.2 : .5, length - .06, .44]});
};
// Rectangle of moulding laid on a ceiling at z.
const onCeiling = (g, x0, y0, x1, y1, z, outline = [[.014, 0], [.012, .010], [-.006, .018], [-.022, .010], [-.022, 0]]) => g.mould(outline,[[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], {closed: true, up: [0, 0, -1], step: .8});

function wallKinds(s) {
  const D = {evidence: `${fig(114)}, second-class dining saloon`, ...OLY, material: 'secondOak'};
  // Colonnette beside a window, .86 m, face to +y.
  s.kind('second/colonnette', {...D, note: 'Round colonnettes stand between the windows in Fig. 114.'}, g => g.at(place(0, .045, 0), () => {
    g.box([-.052, -.045, 0], [.052, .05, .05], {bevel: .005}); g.turn([[.046, .05], [.048, .062], [.036, .074], [.042, .086], [.030, .10], [.033, .28], [.026, .74], [.033, .752], [.026, .762], [.044, .80], [.046, .815]], 14); g.box([-.056, -.045, .815], [.056, .056, .86], {bevel: .006});
    for (const e of [-1, 1]) g.tube(range(0, 1, 9).map(t => { const q = Math.PI / 2 - e * t * 7, k = .021 * (1 - .8 * t); return [e * .040 + k * Math.cos(q), .052, .788 + k * Math.sin(q)]; }), .004, 4);
  }));
  // Console with a leaf and a drop of fruit, top at z = 0, face to +y.
  s.kind('second/console', {...D, note: 'Leaf consoles under the ledge in Fig. 114. Carving simplified.'}, g => {
    const S = [[.13, 0], [.135, -.03], [.12, -.06], [.085, -.095], [.06, -.14], [.055, -.18], [.045, -.21], [.02, -.235], [0, -.24]];
    for (const [w, k] of [[.055, 1], [.034, 1.10], [.014, 1.18]]) g.loft(S.map(([o, z], i) => range(-1, 1, 6).map(t => [-t * w * (1 - i * .035), o * k * (1 - .10 * t * t) + .002 + (k > 1 ? .004 * Math.cos(i * 2) : 0), z])), {flip: true});
    g.fill([[0, 0], ...S], ([o, z]) => [.0555, o, z], {step: 1}); g.fill([[0, 0], ...S], ([o, z]) => [-.0555, o, z], {step: 1, flip: true});
    for (const [x, z, r] of [[0, -.265, .024], [-.018, -.295, .018], [.018, -.297, .018], [0, -.325, .019], [-.008, -.355, .013], [.006, -.378, .009]]) g.at(place(x, .012, z), () => g.turn([[0, -r], [r * .7, -r * .7], [r, 0], [r * .7, r * .7], [0, r]], 7));
  });
  s.kind('second/cartouche', {...D, note: 'Oval bosses in the frieze over the colonnettes, Fig. 114.'}, g => {
    hoop(g, 0, 0, [[.034, .012], [.040, .022], [.050, .020], [.054, 0]], 18, 1.45); g.loft([[.036, .010], [.026, .020], [.012, .026], [0, .027]].map(([r, o]) => range(0, TAU, 14).slice(0, -1).map(a => [r * Math.cos(a), o, r * 1.45 * Math.sin(a)])), {closeU: true, flip: true});
    for (const e of [-1, 1]) for (const t of [-1, 1]) g.tube(range(0, 1, 7).map(q => [e * (.05 + .05 * q), .010 + .006 * Math.sin(q * 3), t * (.012 + .035 * Math.sin(q * 2.6))]), q => .008 - .005 * q, 5);
  });
  s.kind('second/diningColumn', {evidence: `Greenwich RMG 20499; ${fig(113)}`, ...OLY, material: 'secondOak', solid: true, note: 'Plain round shaft, .23 through, under a square carved block between square caps. 2.62 m high. The foot stands behind the tables in the photograph and is inferred.'}, g => {
    g.box([-.15, -.15, 0], [.15, .15, .18], {bevel: .01, skip: '-z'}); g.turn([[.145, .18], [.150, .20], [.150, .225], [.128, .245], [.135, .27], [.133, .29], [.118, .31], [.115, .36], [.115, 1.2], [.108, 2.085], [.118, 2.092], [.118, 2.112], [.108, 2.12], [.108, 2.22], [.135, 2.262]], 22);
    g.box([-.165, -.165, 2.262], [.165, .165, 2.285], {bevel: .006}); g.box([-.14, -.14, 2.285], [.14, .14, 2.345], {bevel: .012});
    // The block swells between its caps; a leaf stands up on each face.
    const sq = (k, z) => [[k, -k, z], [k, k, z], [-k, k, z], [-k, -k, z]];
    g.loft([[.112, 2.345], [.130, 2.375], [.138, 2.42], [.140, 2.47], [.136, 2.53], [.126, 2.57], [.126, 2.62]].map(([k, z]) => sq(k, z)), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
    for (let k = 0; k < 4; k++) g.at(place(0, 0, 0, k * Math.PI / 2), () => { for (const e of [-1, 0, 1]) g.tube(range(0, 1, 6).map(t => [.132 + .012 * Math.sin(t * Math.PI), e * (.03 + .055 * t), 2.37 + .19 * t]), t => .010 - .004 * t, 5); });
  });
  s.kind('second/libraryColumn', {evidence: `${fig(115)}, second-class library`, ...OLY, material: 'secondSycamore', solid: true, note: 'Fluted shaft on a tall panelled pedestal. 2.42 m high.'}, g => {
    g.mat('secondMahogany'); g.box([-.20, -.20, 0], [.20, .20, .12], {bevel: .01, skip: '-z'}); g.box([-.172, -.172, .12], [.172, .172, .90], {skip: '-z+z'}); g.box([-.20, -.20, .90], [.20, .20, .96], {bevel: .012});
    for (let k = 0; k < 4; k++) g.at(place(0, 0, 0, k * Math.PI / 2), () => g.at(place(0, .172, 0), () => pan(g, -.125, .18, .125, .84, {wood: 'secondMahogany', raise: -.004})));
    g.mat('secondSycamore'); g.turn([[.15, .96], [.155, .98], [.13, 1.0], [.138, 1.02], [.118, 1.04]], 20); fluted(g, .115, .098, 1.04, 2.20, 16); g.turn([[.10, 2.20], [.112, 2.21], [.112, 2.23], [.10, 2.24], [.10, 2.28], [.145, 2.34], [.165, 2.35], [.168, 2.38], [.155, 2.39], [.155, 2.42]], 24);
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; g.at(place(.108 * Math.cos(a), .108 * Math.sin(a), 2.26), () => g.turn([[0, -.012], [.011, 0], [0, .012]], 6)); }
  });
  s.kind('second/smokeColumn', {evidence: `${fig(117)}, second-class smoking room`, ...OLY, material: 'secondSmokeOak', solid: true, note: 'H1602, a photograph, shows a fluted round shaft that comes down to the floor, .19 through, under a leaf capital; the plate draws an eight-sided one on a pedestal. 2.42 m high.'}, g => {
    g.box([-.145, -.145, 0], [.145, .145, .05], {bevel: .008, skip: '-z'}); g.turn([[.14, .05], [.142, .07], [.118, .09], [.124, .11], [.102, .13]], 20); fluted(g, .098, .088, .13, 2.20, 16);
    // Leaf capital: a bell, two rings of leaves that bend out at the tip, and a square cap.
    g.turn([[.090, 2.20], [.102, 2.208], [.102, 2.222], [.090, 2.23], [.094, 2.30], [.120, 2.365], [.135, 2.38]], 20); g.box([-.16, -.16, 2.38], [.16, .16, 2.42], {bevel: .006});
    for (const [n, z, l, off] of [[8, 2.228, .075, 0], [8, 2.265, .105, .5]]) for (let i = 0; i < n; i++) g.at(place(0, 0, 0, (i + off) / n * TAU), () => { const c = range(0, 1, 5).map(t => [.094 + .012 * t + .050 * t ** 4, z + l * (t < .85 ? t : .85 - (t - .85) * .8), .030 * Math.sin(Math.PI * (.22 + .70 * t))]); g.loft(c.map(([x, h, w]) => [[x - .004, -w, h], [x + .008, 0, h], [x - .004, w, h]]), {both: true}); });
  });
  s.kind('second/rivetsUp', {evidence: `${fig(118)}, third-class dining saloon`, ...OLY, material: 'secondWhite', note: 'Rivets up a seam of the plating. Half a metre, face to +y.'}, g => { for (let i = 0; i < 6; i++) g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, 0, (i + .5) / 12 - .25], flip: false}, () => g.turn([[.010, 0], [.008, .005], [0, .007]], 5)); });}

// --- second-class dining saloon ----------------------------------------------------
// Strapwork of RMG 20499, in metres from the second girder outward and from the foremost column aft:
// [out, aft]. Lobes by their two ends and their crown; ties by their ends, those that cross in two halves.
const NET = [[0, .975], [-.565, .385]];
const STRAPS = [
  {lobe: [[1.36, .13], [.98, .06], [1.18, .27]]}, {lobe: [[1.36, .62], [.98, .57], [1.17, .45]]}, {lobe: [[1.46, .55], [1.46, .25], [1.64, .40]]}, {lobe: [[1.465, .03], [1.465, -.23], [1.255, -.09]]},
  {tie: [[1.18, .27], [1.18, .45]]}, {tie: [[1.255, -.12], [1.075, -.16]]},
  {tie: [[1.475, .25], [1.475, .14]]}, {tie: [[1.445, .15], [1.445, .03]]}, {tie: [[1.475, .745], [1.475, .64]]}, {tie: [[1.445, .66], [1.445, .55]]},
  {tie: [[1.36, .13], [1.455, .13]]}, {tie: [[1.45, .17], [1.545, .17]]}, {tie: [[1.36, .62], [1.455, .62]]}, {tie: [[1.45, .65], [1.545, .65]]},
];
const lineOfStrap = ({lobe, tie}) => tie ?? (([a, b, c]) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return range(0, Math.PI, 7).map(q => [0, 1].map(i => m[i] + (a[i] - m[i]) * Math.cos(q) + (c[i] - m[i]) * Math.sin(q))); })(lobe);
// Aft in the picture is aft in the ship, outward is to starboard: the camera stood there, looking aft.
// Three reeds side by side, one skin, so that the light runs over them. Cut where `free` ends.
const REEDS = [[-.027, 0], [-.020, .013], [-.011, .008], [0, .019], [.011, .008], [.020, .013], [.027, 0]];
function strapOf(g, e, x, y, z, free) {
  const at = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)], runs = [[]];
  // A long leg with both ends in the room may still cross the trunk of hatch 4: there it is asked every .1 m.
  const P = lineOfStrap(e).map(([o, a]) => [x - a, y - o]).flatMap((p, i, L) => { const q = L[i + 1], n = q ? Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .1) : 0, T = Array.from({length: Math.max(0, n - 1)}, (_, k) => at(p, q, (k + 1) / n)); return T.some(t => !free(t)) ? [p, ...T] : [p]; });
  const edge = (p, q) => { let lo = 0, hi = 1; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (free(at(p, q, m))) lo = m; else hi = m; } return at(p, q, lo); };
  P.forEach((p, i) => { const ok = free(p), was = i && free(P[i - 1]); if (ok && i && !was) runs.at(-1).push(edge(p, P[i - 1])); if (ok) runs.at(-1).push(p); else if (was) { runs.at(-1).push(edge(P[i - 1], p)); runs.push([]); } });
  for (const L of runs) {
    const line = L.filter((p, i) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > .004); if (line.length < 2) continue;
    g.loft(line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; return REEDS.map(([o, u]) => [p[0] + s[0] * o, p[1] + s[1] * o, z(p[0]) - u]); }), {flip: true});
  }
}
const AFTER = [59.436, -7.34];   // the foremost column of the starboard line
function dining(s) {
  // The plaster hangs under the beams as in the first-class saloon beside it (overhead.mjs), not at 3.10.
  const id = 'd-second', r = roomOf(id), h = flatOf(id) + GROUND - .002, key = 'second-dining';
  s.part({id: key, name: 'Second-class dining saloon', parent: ROOT, material: 'secondOak', ...planOf(id)});
  s.part({id: key + '-floor', name: 'Linoleum', parent: key, material: 'secondDining', evidence: fig(113), ...OLY, note: 'Pattern from the plate. Colours inferred.'}, g => floorIn(g, id, 'secondDining', {step: .38}));
  const girders = girdersOf(id), D = .19;
  s.part({id: key + '-ceiling', name: 'Ceiling and girders', parent: key, material: 'plaster', evidence: `Greenwich RMG 20499; ${fig(113)}`, ...OLY, note: 'Strapwork, girders and their depth measured in the photograph. A flat plaster ceiling hides the beams, so its repeat is the plasterer’s own and not the frames’. Girders are cased on those of the ship.'}, g => {
    ceilingIn(g, id, 'plaster', {step: .42, height: h - .004});
    // Oak girder: a plain face .24 wide under a broad moulding that reaches .205 from its middle; a plaster bead follows it on the ceiling.
    g.mat('secondOak'); for (const y of girders) moulded(g, id, 'y', y, [[.205, 0], [.205, .022], [.190, .034], [.174, .062], [.150, .086], [.136, .094], [.136, .112], [.122, .118], [.120, D - .008], [.112, D]], h - .004);
    g.mat('plaster'); for (const y of girders) for (const e of [-1, 1]) moulded(g, id, 'y', y + e * .231, [[.028, 0], [.022, .014], [.008, .020]], h - .004);
    // The net runs on over the whole room and is cut at the mouldings of girders and walls.
    const free = ([x, y]) => girders.every(q => Math.abs(y - q) > .255) && inside(r.ring, x + .06, y) && inside(r.ring, x - .06, y) && inside(r.ring, x, y + .06) && inside(r.ring, x, y - .06), top = x => r.floor(x) + h - .004;
    for (let i = -14; i < 40; i++) for (let k = -30; k < 40; k++) {
      const x = AFTER[0] - k * NET[0][1] - i * NET[1][1], y = AFTER[1] - i * NET[1][0]; if (x < 42 || x > 66 || Math.abs(y) > 16) continue;
      for (const e of STRAPS) strapOf(g, e, x, y, top, free);
    }
  });
  // Heights of the wall, .255 less from the windows up than when the ceiling was at 3.10.
  const z0 = 1.555, z1 = 2.285, E0 = z1;
  s.part({id: key + '-walls', name: 'Oak panelling', parent: key, material: 'secondOak', evidence: `${fig(113)} and ${fig(114)}`, ...OLY, note: 'Order of the panelling from the plates: panels, ledge on consoles, windows between colonnettes, carved entablature. Heights are fitted to the plaster, 2.84 over the floor. Windows stand over the side lights of Titanic.'}, g => {
    for (const W of lining(id, {merge: true, height: h - .01})) onIt(g, W, () => {
      const win = [];
      if (W.shell) for (const l of lightsOn(W, 'D')) { const c = Math.min(W.L - .55, Math.max(.55, l.s)); if (!win.length || c - win.at(-1).s > .98) win.push({s: c, l}); }
      const holes = win.map(w => ({a: w.s - .37, b: w.s + .37, lo: z0 + .02, hi: z1})), F = {...W, holes: [...W.holes, ...holes]};
      wallFace(g, F, 'secondOak'); g.mat('secondOak');
      run(g, W, SKIRT, 0); run(g, W, SKIRT.map(([a, b]) => [a * .7, b * .4]), .14);
      const P = W.shell ? {w: .62} : {w: .66, alt: .5};
      rowOf(g, W, .22, 1.0, {...OAK, ...P, raise: .014}); g.mat('secondOak'); run(g, W, RAIL, 1.06);
      if (W.shell) {
        rowOf(g, W, 1.13, 1.36, {...OAK, w: .62}); g.mat('secondOak'); run(g, W, [[0, -.03], [.03, -.024], [.10, -.01], [.135, 0], [.14, .02], [.13, .032], [0, .034]], z0 - .07);
      } else rowOf(g, W, 1.15, z1 - .08, {...OAK, w: .66, alt: .5, raise: .012});
      // Windows.
      const posts = [];
      for (const [i, w] of win.entries()) {
        const o = holes[i], b = .10, c = .10;
        // A deep recess with a small eight-sided light in its wooden back.
        reveal(g, o, .11, 'secondOakField');
        const L = {a: w.s - .235, b: w.s + .235, lo: mix(o.lo, o.hi, .5) - .29, hi: mix(o.lo, o.hi, .5) + .29};
        const oct = y => [[L.a, L.lo + c], [L.a + c, L.lo], [L.b - c, L.lo], [L.b, L.lo + c], [L.b, L.hi - c], [L.b - c, L.hi], [L.a + c, L.hi], [L.a, L.hi - c]].map(([x, z]) => [x, y, z]);
        // Both rings have a point at each corner, so that the corners fill.
        const inner = oct(-.09).flatMap((p, i, q) => i % 2 ? [p] : [p, p.map((v, k) => (v + q[i + 1][k]) / 2)]), outer = [[o.a, L.lo + c], [o.a, o.lo], [L.a + c, o.lo], [L.b - c, o.lo], [o.b, o.lo], [o.b, L.lo + c], [o.b, L.hi - c], [o.b, o.hi], [L.b - c, o.hi], [L.a + c, o.hi], [o.a, o.hi], [o.a, L.hi - c]].map(([x, z]) => [x, -.09, z]);
        g.mat('secondOakField'); g.loft([outer, inner], {closeU: true, flip: true, uv: (i, j) => { const p = (i ? inner : outer)[j % 12]; return [p[2], p[0]]; }});
        // Its front is its weather side: the daylight of a pane is worked out for that.
        g.mat('secondFrost'); g.quad([L.a, -.105, L.lo], [L.b - L.a, 0, 0], [0, 0, L.hi - L.lo], {step: .25});
        g.mat('secondOak'); g.mould([[0, 0], [0, .03], [.014, .042], [.036, .034], [.05, .016], [.05, 0]].map(([a, u]) => [-a, u]), oct(-.095).reverse(), {closed: true, up: [0, 1, 0]});
        void b; g.port([w.l.s, .03, w.l.z], [0, 1, 0], .24);
        posts.push(w.s - .45, w.s + .45);
      }
      const free = posts.filter((x, i) => !i || x - posts[i - 1] > .13).filter(x => x > .08 && x < W.L - .08);
      for (const x of free) { g.put('second/colonnette', x, 0, z0 - .025, 0, {scale: [1, 1, (z1 + .045 - z0) / .86]}); g.put('second/console', x, 0, z0 - .095, 0); g.put('second/cartouche', x, .012, E0 + .115, 0); }
      if (W.shell) for (const [a, b] of gaps({...W, holes: holes.map(o => ({...o, a: o.a - .15, b: o.b + .15}))}, z0, z1)) if (b - a > .22) {
        // As many as the row below would have there: one panel over 2 m of wall is no joiner's work.
        const n = Math.max(1, Math.round((b - a - .1) / .72)), v = (b - a - .1) / n;
        for (let i = 0; i < n; i++) pan(g, a + .05 + v * i + (i ? .04 : 0), z0 + .03, a + .05 + v * (i + 1) - (i < n - 1 ? .04 : 0), z1 - .06, OAK);
      }
      // Entablature.
      const top = W.h, E = gaps(W, E0 + .06, top);
      g.mat('secondOak'); run(g, W, [[0, 0], [.012, .004], [.018, .02], [.034, .03], [.036, .045], [0, .05]], E0, {list: E});
      g.mat('secondCarved'); for (const [a, b] of E) g.quad([b, .006, E0 + .06], [a - b, 0, 0], [0, 0, .12], {step: .5, uv: (x, z) => [x, z * 2.6]});
      g.mat('secondOak'); run(g, W, [[0, 0], [.02, .004], [.024, .02], [.05, .026], [.052, .04], [0, .042]], E0 + .18, {list: E}); dentils(g, W, E0 + .225, .038, {out: .05, list: E});
      // Upright leaves in the frieze.
      for (const [a, b] of E) { const n = Math.round((b - a) / .17); for (let i = 0; i < n; i++) { const x = mix(a, b, (i + .5) / n); g.box([x - .036, 0, E0 + .285], [x + .036, .022, E0 + .395], {bevel: .012, skip: '-y', step: 1}); } }
      run(g, W, [[0, -.17], [.03, -.165], [.036, -.14], [.06, -.12], [.075, -.08], [.115, -.05], [.13, -.012], [.13, 0]], top, {list: E});
      for (const o of W.holes) doorway(g, o, {...OAK, light: o.b - o.a > 1.3 ? 'secondLeadGlass' : null, head: true});
    });
  });
  s.part({id: key + '-columns', name: 'Columns', parent: key, material: 'secondOakDark', evidence: `Places: ${PILLARS}, after RMG 20499; form: ${fig(113)}`, ...OLY, note: 'The photograph shows five in the outer line, 9 ft apart. No plan of either ship draws them. The frames are inferred.'}, g => { for (const i of pillarsIn(id)) g.put('second/diningColumn', i.x, i.y, r.floor(i.x), 0, {scale: [1, 1, (h - D + .005) / 2.62]}); });
  s.part({id: key + '-tables', name: 'Tables and chairs', parent: key, material: 'secondOakDark', evidence: `Places: ${planOf(id).evidence}; form: ${fig(113)}`, ...OLY, note: '394 seats, as in the book. Chairs are fixed to the deck.'}, g => {
    const T = itemsIn(id).filter(i => i.kind.startsWith('service')), sideY = x => 13.16 + (x - 44.77) / 19.97 * .57 - .2 - .26;
    for (const t of T) {
      put(g, `second/table${t.kind.slice(7)}`, t); const n = Math.max(1, Math.round(t.length / 1.3));
      for (let k = 0; k < n; k++) g.put('second/cruet', t.x + ((k + .5) / n - .5) * t.length, t.y, t.z, k); if (g.props) for (let k = 0; k < n - 1; k++) g.put('prop/vase-flowers', t.x + ((k + 1) / n - .5) * t.length, t.y, t.z + .749, k * 2, {with: {vase: 'glass', seed: 1 + (k + T.indexOf(t)) % 3}});
    }
    for (const c of itemsIn(id).filter(i => i.kind === 'swivel')) {
      const a = c.angle + Math.PI / 2, d = [Math.cos(a), Math.sin(a)], y = Math.sign(c.y) * Math.min(Math.abs(c.y), sideY(c.x));
      g.put('second/swivel', c.x, y, c.z + .004, a);
      const t = T.find(t => Math.abs(c.x + d[0] * .5 - t.x) < t.length / 2 + .05 && Math.abs(c.y + d[1] * .5 - t.y) < t.breadth / 2 + .05); if (!t) continue;
      const e = Math.abs(d[1]) > .5 ? [c.x, t.y - d[1] * t.breadth / 2] : [t.x - d[0] * t.length / 2, c.y]; g.put('second/cover', e[0], e[1], t.z, a);
    }
  });
  s.part({id: key + '-large', name: 'Piano and sideboard', parent: key, material: 'secondOak', evidence: `${SB}, p. 95`, status: 'inferred', note: 'The book names both. Their places are not marked on the plan and are inferred.'}, g => { g.put('second/sideboard', 55.19, 0, r.floor(55.2) + .004, Math.PI); g.put('second/pianoOak', 43.50, 2.42, r.floor(43.5) + .004, 0); });
  s.part({id: key + '-lights', name: 'Lanterns', parent: key, material: 'bronze', evidence: fig(113), ...OLY, note: 'Rows of small lanterns. Spacing estimated.'}, g => {
    // Outer bays as in RMG 20499: rows 1.43 apart, lamps 2.93 apart, each row on by a part of that. The inner rows are inferred.
    const out = [[.566, .033], [1.994, -1.206], [3.42, .512], [4.85, 2.217]].map(([o, a]) => [7.34 + o, AFTER[0] - a, 2.7]), inner = [[5.2, AFTER[0], 5.3], [1.6, AFTER[0] - 1.47, 5.3]];
    for (const [q, x0, power] of [...out, ...inner]) for (const y of [-q, q]) for (let x = x0 - 2.934 * 6; x < 64.5; x += 2.934) if (inside(r.ring, x + .3, y) && inside(r.ring, x - .3, y)) { const z = r.floor(x) + h - .004; g.put('second/lantern', x, y, z, 0); g.lamp([x, y, z - .15], [1, .73, .43], power, .06); }
  });
}

// --- halls -----------------------------------------------------------------------------
// The bare mainmast goes up through the ceiling of the after hall on B: a square
// opening, and a collar of oak that closes it round the raking mast. (On C the
// mast is cased from floor to ceiling.) The collar's form is inferred.
function mastAt(r) {
  const m = plan.poles.main, x = z => m.base - (z - m.z0) * m.rake, c = x(r.floor(m.base) + r.height), k = m.r + .10;
  return {x, r: m.r, c, z: r.floor(c) + r.height - .004, hole: [c - k, -k, c + k, k]};
}
function collar(g, {x, r, c, z, hole}) {
  const n = 32, ring = (rr, dz) => range(0, 1, n).map(t => { const a = (t + .125) * TAU; return [x(z + dz) + rr * Math.cos(a), rr * Math.sin(a), z + dz]; });
  const square = (k, dz) => range(0, 1, n).map(t => { const a = (t + .125) * TAU, q = k / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [c + q * Math.cos(a), q * Math.sin(a), z + dz]; }), k = hole[3];
  g.mat('secondOak'); g.loft([square(k + .05, .01), square(k + .05, -.022), square(k + .035, -.03), ring(r + .06, -.03), ring(r + .06, -.075), ring(r + .045, -.09), ring(r - .01, -.09)], {creaseRow: [1, 3, 4, 5], flip: true});
}
// The girders of the ship over a room. They go on from room to room, beside the stair and
// just clear of it (3.05): saloon, library and smoking room had each a line of its own.
const girdersOf = id => { const r = roomOf(id); return linesUnder({F: 'E', D: 'C', C: 'B', B: 'A'}[r.d], r.box[0] + .5, r.box[2] - .5); };
const GIRDER = Object.fromEntries(['b-second-main', 'c-second-entrance', 'c-second-aft'].map(id => [id, Math.max(...girdersOf(id).filter(y => y < 5))]));
// The two air shafts at the sides of the after ventilator come up through the entrance on the boat
// deck to their trunks on its roof (houses.mjs: st0249, st0331). The plan draws no wall round them
// there: they are cased in the oak of the hall, from the after wall to the ship's side. Inferred.
export function shaftCases(id, h) {
  if (id !== 'second-house') return [];
  const r = roomOf(id), {path: [[x, y]], size: [w, b]} = listOf('ventilation').get('air/duct/v-aft/side/p');
  const aft = r.box[0] + .05, side = r.box[3] - .05, fore = x + w / 2 + .05, mid = y - b / 2 - .05, wall = (p, q) => wallFrame(p, q, r.floor(p[0]), r.floor(q[0]), h, {id, d: r.d});
  return [1, -1].map(e => ({corner: [fore, e * mid], e, walls: e > 0 ? [wall([fore, side], [fore, mid]), wall([fore, mid], [aft, mid])] : [wall([aft, -mid], [fore, -mid]), wall([fore, -mid], [fore, -side])]}));
}
// The post at the free corner of such a case: skirting, rail and cornice end against it.
function casePost(g, {corner: [x, y], e}, z, h) {
  g.mat('secondOak'); const post = (out, lo, hi) => g.box([x - .06, Math.min(y - e * out, y + e * .06), z + lo], [x + out, Math.max(y - e * out, y + e * .06), z + hi], {bevel: .006});
  post(.046, .142, h - .16); post(.056, 0, .15); g.mat('secondOakDark'); post(.108, h - .165, h);
}
function hall(s, id) {
  const r = roomOf(id), h = r.height, key = `second-hall-${id}`, d = r.d;
  s.part({id: key, name: `Second-class entrance, ${HALLS[id]}`, parent: ROOT, material: 'secondOak', ...planOf(id)});
  s.part({id: key + '-floor', name: 'Linoleum', parent: key, material: 'secondHall', evidence: fig(112), ...OLY, note: 'Pattern from the plate. Colours inferred.'}, g => id === 'b-second-aft' ? round(r.floor, .004, holesIn(id, d), 'secondHall', {uv: ([x, y]) => [y, x], step: .34})(g) : floorIn(g, id, 'secondHall', {step: .34}));
  // Floor and ceiling with a round opening for the mast.
  function round(floor, up, holes, mat, more) { return g => { g.mat(mat); sheet(g, r.ring, {holes: [...holes.map(([a, b, c, e]) => [[a, b], [c, b], [c, e], [a, e]]), mastRing(plan.poles.main, floor(43) + up)], lift: ([x, y]) => [x, y, floor(x) + up], ...more}); }; }
  s.part({id: key + '-ceiling', name: 'Ceiling', parent: key, material: 'white', evidence: fig(112), ...OLY, note: 'White beams with dark mouldings, one on every frame: the plate and RMG 20500, a photograph, both show them about .9 to 1 m apart. They run out over a dark oak girder in line with the side of the stair. Where a hall is no wider than its stair, the girder is in the wall.'}, g => {
    const cased = id === 'c-second-aft', H = holesIn(id, d === 'boat' ? null : {A: 'boat', B: 'A', C: 'B', D: 'C'}[d]), mast = id === 'b-second-aft' ? mastAt(r) : null; if (mast) H.push(mast.hole); if (cased) round(r.floor, h - .004, H, 'white', {uv: p => p, step: .36, normal: () => [0, 0, -1], flip: true})(g); else ceilingIn(g, id, 'white', {step: .36, height: h - .004, holes: H});
    if (mast) collar(g, mast);
    const [x0, y0, x1, y1] = r.box, xs = beamsIn(x0, x1, .14), ys = GIRDER[id] ? [-GIRDER[id], GIRDER[id]] : [];
    // Depths from the steel (overhead.mjs). They were .11 and .20, and the beams came out below.
    // The house on the boat deck has a roof with no steel in the list yet: its .11 is a guess.
    g.mat('secondBeam'); for (const x of xs) beam(g, id, 'x', x, {w: .13, d: d === 'boat' ? .11 : caseIn(id, h), cove: .03, holes: H});
    g.mat('secondOakDark'); for (const y of ys) beam(g, id, 'y', y, {w: .18, d: girderIn(id, y, h), cove: .02, holes: H});
    g.mat('secondOak'); const X = [x0, ...xs, x1], Y = [y0, ...ys, y1];
    for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Y.length; j++) { const a = X[i] + .16, b = X[i + 1] - .16, c = Y[j] + .16, e = Y[j + 1] - .16; if (b - a < .3 || ![[a, c], [b, c], [b, e], [a, e]].every(p => inside(r.ring, ...p)) || H.some(q => a < q[2] && b > q[0] && c < q[3] && e > q[1])) continue; onCeiling(g, a, c, b, e, r.floor((a + b) / 2) + h - .006); }
  });
  s.part({id: key + '-walls', name: 'Oak panelling and doors', parent: key, material: 'secondOak', evidence: fig(112), ...OLY, note: 'Dado in two rows, tall panels, short panels under a dark cornice. Set out to the doors and windows of Titanic.'}, g => {
    const cases = shaftCases(id, h - .01); for (const c of cases) casePost(g, c, r.floor(c.corner[0]), h - .01);
    // The side walls end at a case: run on into it, their last points got no light and drew a dark strip.
    const upTo = W => { const x = cases[0]?.corner[0], a = Math.min(W.p[0], W.q[0]); if (!cases.length || Math.abs(W.e[1]) > .1 || a > x) return W; const first = W.p[0] < W.q[0], off = first ? x - a : 0, end = [x, W.p[1]]; return wallFrame(first ? end : W.p, first ? W.q : end, r.floor(first ? x : W.p[0]), r.floor(first ? W.q[0] : x), W.h, {i: W.i, id, d: W.d, shell: W.shell, holes: W.holes.map(o => ({...o, a: o.a - off, b: o.b - off}))}); };
    for (const W of [...lining(id, {height: h - .01}).map(upTo), ...cases.flatMap(c => c.walls)]) onIt(g, W, () => {
      const holes = W.holes.map(o => o.type === 'window' ? {...o, pad: .10} : {...o, pad: .09}), F = {...W, holes}; wallFace(g, W, 'secondOak');
      g.mat('secondOak'); run(g, F, SKIRT, 0); const P = {...OAK, w: .58}, top = W.h;
      rowOf(g, F, .20, .64, P); rowOf(g, F, .71, .89, {...P, raise: .006}); g.mat('secondOak'); run(g, F, RAIL, .95);
      rowOf(g, F, 1.05, top - .72, P); rowOf(g, F, top - .62, top - .24, {...P, raise: .006}); g.mat('secondOak'); run(g, F, THIN, top - .67);
      g.mat('secondOakDark'); run(g, W, CROWN.map(([a, b]) => [a * 1.15, b * 1.2]), top, {list: gaps(W, top - .1, top)});
      for (const o of W.holes) {
        if (o.arched && o.housed) archReveal(g, o, .05, 'secondOak', [[0, 0], [0, .022], [.03, .034], [.07, .026], [.08, 0]].map(([a, b]) => [-a, b]));
        else if (o.type === 'window') { reveal(g, o, .05, 'secondOak'); panes(g, o.a, o.b, o.lo, o.hi, 2, 3, {wood: 'secondOak'}); g.mat('secondOak'); g.mould([[0, 0], [0, .022], [.03, .034], [.07, .026], [.08, 0]].map(([a, b]) => [-a, b]), [[o.a, 0, o.lo], [o.a, 0, o.hi], [o.b, 0, o.hi], [o.b, 0, o.lo]].reverse(), {closed: true, up: [0, 1, 0]}); }
        else doorway(g, o, {...OAK, light: 'secondLeadGlass'});
      }
    });
  });
  s.part({id: key + '-lights', name: 'Ceiling lights', parent: key, material: 'brass', evidence: fig(112), ...OLY, note: 'Small bowls close to the ceiling. Places inferred.'}, g => {
    const [x0, y0, x1, y1] = r.box, H = d === 'boat' ? [] : holesIn(id, {A: 'boat', B: 'A', C: 'B', D: 'C'}[d]), nx = Math.max(2, Math.round((x1 - x0) / 2.6)), ny = Math.max(1, Math.round((y1 - y0) / 3));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = middle(mix(x0, x1, (i + .5) / nx)); let y = mix(y0, y1, (j + .5) / ny); if (Math.abs(Math.abs(y) - (GIRDER[id] ?? 9)) < .35) y += Math.sign(y) * .5; if (!inside(r.ring, x - .3, y) || !inside(r.ring, x + .3, y) || H.some(q => x > q[0] - .15 && x < q[2] + .15 && y > q[1] - .15 && y < q[3] + .15)) continue; const z = r.floor(x) + h; g.put('second/bowl', x, y, z - .004, 0); g.lamp([x, y, z - .15], [1, .74, .45], 5.5, .07); }
  });
  const F = [], f = (k, x, y, a) => F.push([k, x, y, a]);
  if (id === 'c-second-entrance') { f('second/wicker', 61.45, -6.4, Math.PI); f('second/wicker', 61.45, 6.4, Math.PI); for (const e of [-1, 1]) { f('second/tea', 59.6, e * 6.3, 0); f('second/tub', 59.6, e * 7.15, -e * Math.PI / 2); f('second/tub', 58.75, e * 6.3, 0); } }
  if (id === 'b-second-main') { f('second/wicker', 61.45, -5.6, Math.PI); f('second/wicker', 61.45, 5.6, Math.PI); }
  if (id === 'c-second-aft') { f('second/wicker', 43.6, -5.4, Math.PI); f('second/wicker', 43.6, 5.4, Math.PI); }
  if (F.length) s.part({id: key + '-seats', name: 'Settees and chairs', parent: key, material: 'wicker', evidence: fig(112), ...OLY, note: 'The settee is in the plate. Its place here, and the tables and chairs, are inferred.'}, g => { for (const [k, x, y, a] of F) g.put(k, x, y, r.floor(x) + .004, a); });
}

// --- library --------------------------------------------------------------------------------
function curtains(g, a, b, z0, z1, silk) {
  // Valance with a scalloped edge, and a pair tied back at the sides.
  g.mat(silk); const n = 40, V = t => .24 + .05 * Math.abs(Math.sin(t * Math.PI * 4)), y = t => .085 + .008 * Math.sin(t * 50);
  g.loft([0, .5, 1].map(k => range(0, 1, n).map(t => [mix(b, a, t), y(t) + k * .012, z1 - k * V(t)])), {flip: true});
  g.mat('gilt'); g.tube(range(0, 1, n).map(t => [mix(b, a, t), y(t) + .014, z1 - V(t) - .006]), .009, 5); g.tube([[a - .03, .10, z1 + .012], [b + .03, .10, z1 + .012]], .014, 8, {caps: true}); g.mat(silk);
  for (const e of [0, 1]) { const x = e ? b : a, s = e ? -1 : 1, tie = mix(z0, z1, .33); g.loft([z1 - .12, mix(tie, z1, .5), tie + .10, tie, tie - .10, mix(z0, tie, .5), z0 - .25].map((z, i) => range(0, 1, 14).map(t => { const w = [.34, .28, .15, .09, .13, .19, .20][i]; return [x + s * w * t - s * .03, .055 + .016 * Math.sin(t * 24) + (i > 1 && i < 5 ? .014 : 0), z]; })), {flip: e === 1}); g.mat('gilt'); g.tube([[x - s * .035, .04, tie + .03], [x + s * .03, .09, tie], [x + s * .075, .075, tie - .01]], .008, 6); g.mat(silk); }
}
// The beamed ceilings of the library and the smoking room. The girders are those over the
// columns only: H1602 shows the ceiling to 5 m outboard of them and H1601 to 4 m, and neither
// has another. The list of steel says the same since 24 December (#2762).
const PAIR = [-3.14, 3.14], beamed = {
  'c-library': {kind: 'library', side: 8.84, lamps: [4.71, 7.2]},
  // The white panels hang .15 over the feet of the beams, not at the plate: read from the pitch of their corners.
  'b-second-smoke': {kind: 'smoke', side: 9.45, lamps: [4.86, 7.42], panel: 2.59, middle: true},
};
const overBeams = id => { const r = roomOf(id), B = beamed[id], height = B.panel ?? r.height - .004, depth = caseIn(id, r.height) - (r.height - height); return {...B, r, height, depth, girders: PAIR, xs: beamsIn(r.box[0], r.box[2], .14), foot: height - depth - UNDER}; };
// One lamp in the middle of each panel, in every bay.
function bulbs(g, id, tint, power) {
  const {r, height, xs, lamps, middle} = overBeams(id), ys = [...(middle ? [1.6] : [1.57]), ...lamps].flatMap(y => [-y, y]);
  for (let i = 0; i + 1 < xs.length; i++) for (const y of ys) { const x = (xs[i] + xs[i + 1]) / 2, z = r.floor(x) + height; if (!inside(r.ring, x + .3, y) || !inside(r.ring, x - .3, y)) continue; g.put('second/bulb', x, y, z, 0); g.lamp([x, y, z - .15], tint, power, .045); }
}

function library(s) {
  const id = 'c-library', r = roomOf(id), h = r.height, key = 'second-library', SY = {wood: 'secondSycamore', field: 'secondSycamore'}, M = {wood: 'secondMahogany', field: 'secondMahogany'};
  s.part({id: key, name: 'Second-class library', parent: ROOT, material: 'secondSycamore', ...planOf(id)});
  s.part({id: key + '-floor', name: 'Wilton carpet', parent: key, material: 'secondWilton', evidence: `${SB}, p. 99; ${fig(115)}`, ...OLY, note: 'Large flowers and leaves on a dark ground. Drawing simplified and colours inferred.'}, g => floorIn(g, id, 'secondWilton', {step: .36}));
  s.part({id: key + '-ceiling', name: 'Ceiling and beams', parent: key, material: 'white', evidence: `Harland & Wolff H1601; ${fig(115)}`, ...OLY, note: 'Measured in the photograph: a beam on every frame, .17 wide at the foot and .49 with its mouldings at the plaster; a girder over each line of columns, .15 deeper; one short piece between the beams midway to the side.'}, g => {
    ceilingIn(g, id, 'white', {step: .4, height: h - .004}); beamsOver(g, id, 'library', {...overBeams(id), wood: 'secondBeam', lower: 'secondSycamore'});
  });
  s.part({id: key + '-walls', name: 'Mahogany dado and sycamore panelling', parent: key, material: 'secondSycamore', evidence: `${SB}, p. 99; ${fig(115)} and ${fig(116)}`, ...OLY, note: 'Dado, window frames, frieze and curtains from the plates. Carving simplified.'}, g => {
    for (const W of lining(id, {height: h - .01})) onIt(g, W, () => {
      const wins = W.holes.filter(o => o.type === 'window'), pairs = []; for (const w of wins) { const p = pairs.at(-1); if (p && w.a - p.b < .4) p.b = w.b, p.n.push(w); else pairs.push({a: w.a, b: w.b, lo: w.lo, hi: w.hi, n: [w]}); }
      const F = {...W, holes: [...W.holes.filter(o => o.type !== 'window').map(o => ({...o, pad: .09})), ...pairs.map(p => ({...p, pad: .16}))]}, dado = .94;
      wallFace(g, W, 'secondMahogany', {hi: dado}); wallFace(g, W, 'secondSycamore', {lo: dado});
      g.mat('secondMahogany'); run(g, F, SKIRT, 0); rowOf(g, F, .20, .86, {...M, w: .72, raise: .012}); g.mat('secondMahogany'); run(g, F, RAIL.map(([a, b]) => [a * 1.1, b]), dado);
      rowOf(g, F, 1.06, 2.14, {...SY, w: .86, alt: .42, raise: .006}); g.mat('secondSycamore'); const E = gaps(W, 2.42, W.h);
      run(g, F, THIN, 2.21, {list: gaps(F, 2.19, 2.23)});
      g.mat('secondSycamoreCarved'); for (const [a, b] of gaps(F, 2.25, 2.42)) g.quad([b, .005, 2.245], [a - b, 0, 0], [0, 0, .165], {step: .5, uv: (x, z) => [x, z * 2.06]});
      g.mat('secondSycamore'); run(g, W, THIN, 2.43, {list: E}); dentils(g, W, 2.462, .035, {out: .035, pitch: .06, w: .034, list: E}); run(g, W, CROWN, W.h, {list: E});
      for (const p of pairs) {
        const m = (p.a + p.b) / 2; for (const o of p.n) { reveal(g, o, .05, 'secondSycamore'); panes(g, o.a, o.b, o.lo, o.hi, 2, 4, {wood: 'secondSycamore', bar: .018}); }
        // Eared architrave with egg and dart, sill on brackets.
        g.mat('secondSycamore'); const A = .13; g.mould([[0, 0], [0, .022], [.03, .030], [.05, .022], [.10, .040], [A, .034], [A, 0]].map(([a, b]) => [-a, b]), [[p.a, 0, p.lo], [p.a, 0, p.hi], [p.b, 0, p.hi], [p.b, 0, p.lo]].reverse(), {up: [0, 1, 0]});
        for (const x of [p.a - A - .035, p.b + A]) g.box([x, 0, p.hi - .02], [x + .035, .034, p.hi + A], {bevel: .004}); for (let x = p.a; x < p.b; x += .05) g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x + .025, .028, p.hi + .04], flip: false}, () => g.turn([[.017, 0], [.013, .010], [0, .014]], 7));
        g.box([p.a - A - .03, 0, p.lo - .05], [p.b + A + .03, .09, p.lo], {bevel: .010}); g.at(place(m, .025, p.lo), () => g.turn([[.034, 0], [.034, .03], [.022, .045], [.027, .30], [.020, p.hi - p.lo - .10], [.034, p.hi - p.lo - .05], [.034, p.hi - p.lo]], 12));
        curtains(g, p.a - .05, p.b + .05, p.lo, p.hi + .05, 'secondSilk');
      }
      for (const o of W.holes) if (o.type !== 'window') doorway(g, o, {...M, trim: 'secondMahogany', head: true, light: 'secondFrost', bars: [3, 4]});
    });
  });
  s.part({id: key + '-columns', name: 'Columns', parent: key, material: 'secondSycamore', evidence: `Places: ${PILLARS}, after H1601; form: ${fig(115)}`, ...OLY, note: 'The photograph shows three in a line, three beams apart, over those of the dining saloon. The frames are inferred.'}, g => { for (const i of pillarsIn(id)) g.put('second/libraryColumn', i.x, i.y, r.floor(i.x), 0, {scale: [1, 1, (overBeams(id).foot + .01) / 2.42]}); });
  s.part({id: key + '-furniture', name: 'Bookcases, tables and chairs', parent: key, material: 'secondMahogany', evidence: `Places: ${planOf(id).evidence}; form: ${fig(115)}`, ...OLY, note: 'The middle of the bookcase stands forward, where the plate shows a bow. Writing tables: form inferred.'}, g => { for (const i of itemsIn(id)) { const k = {books: 'books', cards: 'square', rose: 'tub', tea: 'tea', writing: 'writing'}[i.kind]; if (k) put(g, `second/${k}`, k === 'books' && Math.abs(i.y) < 1 ? {...i, x: i.x - .13} : i); } });
  s.part({id: key + '-lights', name: 'Ceiling lights', parent: key, material: 'brass', evidence: 'Harland & Wolff H1601; sale catalogue of Olympic, lot 3820: 78 ceiling lamps and roses', ...OLY, note: 'Bare globes on white roses, one in every bay of the row H1601 shows, 1.57 from the columns. The other rows are inferred: six in thirteen bays make the 78 of the sale.'}, g => bulbs(g, id, [1, .75, .47], 2.3));
}

// --- smoking room --------------------------------------------------------------------------------
function smoking(s) {
  const id = 'b-second-smoke', r = roomOf(id), h = r.height, key = 'second-smoking', O = {wood: 'secondSmokeOak', field: 'secondSmokeField'};
  s.part({id: key, name: 'Second-class smoking room', parent: ROOT, material: 'secondSmokeOak', ...planOf(id)});
  s.part({id: key + '-floor', name: 'Linoleum tiles', parent: key, material: 'secondSmokeFloor', evidence: `${SB}, p. 99; ${fig(117)}`, ...OLY, note: 'Pattern from the plate. Colours inferred.'}, g => floorIn(g, id, 'secondSmokeFloor', {step: .36}));
  s.part({id: key + '-ceiling', name: 'Ceiling and beams', parent: key, material: 'white', evidence: `Harland & Wolff H1602; ${fig(117)}`, ...OLY, note: 'Measured in the photograph: an oak beam on every frame, .17 wide and .15 under the white panels; a girder over each line of columns, .15 deeper; one short oak piece between the beams midway to the side. The piece in the middle bay is from the plate.'}, g => {
    const o = overBeams(id), {xs, side, height} = o; ceilingIn(g, id, 'white', {step: .4, height}); beamsOver(g, id, 'smoke', {...o, wood: 'secondBeamOak'});
    // A raised white moulding of two lines borders each panel, close to the oak.
    g.mat('white'); const c = crossAt(3.14, side), G = 3.14 + FACE + .068, E = .075, LINE = [[0, 0], [0, .010], [-.012, .016], [-.022, .010], [-.034, .008], [-.044, .013], [-.056, .010], [-.062, 0]], half = [[.137, 3.14 - FACE - .068], [G, c - .137], [c + .137, side - E]], lanes = [...half, ...half.map(([a, b]) => [-b, -a])];
    for (let i = 0; i + 1 < xs.length; i++) for (const [a, b] of lanes) if (inside(r.ring, xs[i] + .1, a) && inside(r.ring, xs[i] + .1, b)) onCeiling(g, xs[i] + .156, a, xs[i + 1] - .156, b, r.floor((xs[i] + xs[i + 1]) / 2) + height, LINE);
  });
  s.part({id: key + '-walls', name: 'Oak panelling', parent: key, material: 'secondSmokeOak', evidence: `${SB}, p. 99; ${fig(117)}`, ...OLY, note: 'Fluted pilasters, large panels, leaded lights and arched recess from the plate. Spacing set out to the windows of Titanic.'}, g => {
    for (const W of lining(id, {height: h - .01})) onIt(g, W, () => {
      const holes = W.holes.map(o => ({...o, pad: .10})), F = {...W, holes}, big = W.L > 6.2 && !W.holes.length; wallFace(g, W, 'secondSmokeOak');
      const top = 2.26, bays = W.L > 2.2 ? gaps(F, .3, 2.0) : [];
      // Pilasters at the ends of each bay and along the long ones.
      const at = []; for (const [a, b] of bays) { if (b - a < .34) { at.push((a + b) / 2); continue; } const n = Math.max(1, Math.round((b - a) / 1.5)); for (let i = 0; i <= n; i++) at.push(mix(a + .10, b - .10, i / n)); }
      const cut = {...W, holes: [...holes, ...at.map(x => ({a: x - .085, b: x + .085, lo: 0, hi: W.h}))]};
      g.mat('secondSmokeOak'); run(g, cut, SKIRT, 0); rowOf(g, cut, .22, .76, {...O, w: .8, end: .03, stile: .035}); g.mat('secondSmokeOak'); run(g, cut, RAIL, .86);
      if (!big) rowOf(g, cut, .98, top - .10, {...O, w: 1.0, end: .03, stile: .035, raise: .008});
      for (const x of at) if (!big || x < .4 || x > W.L - .4) pilaster(g, x, .15, .0, top, {wood: 'secondSmokeOak'});
      const E = gaps(W, top, W.h); g.mat('secondSmokeOak'); run(g, W, [[0, 0], [.03, .004], [.045, .02], [.05, .04], [0, .045]], top, {list: E}); g.mat('secondSmokeCarved'); for (const [a, b] of E) g.quad([b, .012, top + .045], [a - b, 0, 0], [0, 0, .12], {step: .5, uv: (x, z) => [x, z * 2.6]}); g.mat('secondSmokeOak'); dentils(g, W, top + .17, .035, {out: .05, list: E}); run(g, W, CROWN.map(([a, b]) => [a * 1.3, b * 1.2]), W.h, {list: E});
      for (const o of W.holes) {
        if (o.type === 'window') { reveal(g, o, .05, 'secondSmokeOak'); panes(g, o.a, o.b, o.lo, o.hi, 1, 1, {wood: 'secondSmokeOak', glass: 'secondLeadGlass'}); g.mat('secondSmokeOak'); g.mould([[0, 0], [0, .024], [.03, .034], [.065, .026], [.075, 0]].map(([a, b]) => [-a, b]), [[o.a, 0, o.lo], [o.a, 0, o.hi], [o.b, 0, o.hi], [o.b, 0, o.lo]].reverse(), {closed: true, up: [0, 1, 0]}); }
        else { doorway(g, o, {...O, light: 'secondLeadGlass', head: false}); }
      }
      if (big) {
        // Three arches on colonnettes along the casing of the stair.
        const a0 = .55, w = (W.L - 2 * a0) / 3, z0 = .92, spring = 1.60, R = w / 2 - .10;
        for (let k = 0; k < 3; k++) {
          const c = a0 + w * (k + .5), ry = Math.min(R, .46), arch = range(0, Math.PI, 20).map(q => [c + R * Math.cos(q), spring + ry * Math.sin(q)]);
          g.mat(k === 1 ? 'secondSmokeField' : 'mirror'); g.fill([[c - R, z0], [c + R, z0], ...arch], ([x, z]) => [-x + 2 * c, .006, z], {step: .3, uv: ([x, z]) => [z, x]});
          g.mat('secondSmokeOak'); g.mould([[0, 0], [0, .02], [.02, .04], [.06, .034], [.08, .05], [.09, 0]].map(([a, b]) => [-a, b]), [[c + R, 0, z0], ...arch.map(([x, z]) => [x, 0, z]), [c - R, 0, z0]], {up: [0, 1, 0]});
          if (k === 1) { pan(g, c - .55, 1.0, c + .55, 1.42, O); g.put('second/clock', c, .012, 1.74, 0); if (g.props) g.put('prop/clock-hands', c, .0275, 1.74, Math.PI / 2, {with: {r: .12}}); }
        }
        g.mat('secondSmokeOak'); for (let k = 0; k <= 3; k++) g.at(place(a0 + w * k, .075, 0), () => { g.box([-.07, -.075, .90], [.07, .07, .98], {bevel: .006}); g.turn([[.055, .98], [.055, 1.0], [.038, 1.02], [.042, 1.2], [.034, 1.50], [.045, 1.52], [.034, 1.53], [.058, 1.60]], 14); g.box([-.07, -.075, 1.60], [.07, .07, 1.66], {bevel: .006}); });
        g.box([a0 - .1, 0, .86], [W.L - a0 + .1, .16, .90], {bevel: .01});
      }
    });
  });
  s.part({id: key + '-columns', name: 'Columns', parent: key, material: 'secondSmokeOak', evidence: `Places: ${PILLARS}, after H1602; form: ${fig(117)}`, ...OLY, note: 'H1602 shows two in a line with four beam spaces between them; 87A and 83A fit its camera. The after one so stands a frame abaft that of the library.'}, g => { for (const i of pillarsIn(id)) g.put('second/smokeColumn', i.x, i.y, r.floor(i.x), 0, {scale: [1, 1, (overBeams(id).foot + .01) / 2.42]}); });
  s.part({id: key + '-furniture', name: 'Chairs, tables and sofas', parent: key, material: 'secondMorocco', evidence: `Places: ${planOf(id).evidence}; form: ${fig(117)}`, ...OLY, note: 'Both kinds of chair are in the plate. Which stood where is inferred.'}, g => { let n = 0; for (const i of itemsIn(id)) { const k = {cards: 'smokeTable', morocco: i.x < 47 || n++ % 7 === 3 ? 'elbow' : 'morocco', tea: 'smokeTable', settle: 'sofa'}[i.kind]; if (k) put(g, `second/${k}`, i); } });
  s.part({id: key + '-lights', name: 'Ceiling lights', parent: key, material: 'brass', evidence: 'Harland & Wolff H1602', ...OLY, note: 'Bare globes on white roses, one to a panel in every bay, 1.72 and 4.28 outboard of the columns. The middle rows are inferred.'}, g => bulbs(g, id, [1, .72, .42], 2.5));
}

// --- third class -----------------------------------------------------------------------------------
// A post under the web of its girder, its tongue on the inboard face of the web, either side.
const ironPost = (g, id, i) => { const r = roomOf(id), thin = i.size.d < .1, k = i.size.d / (thin ? .08 : .12); g.put(thin ? 'second/thinPost' : 'second/ironPost',i.x, i.y, r.floor(i.x), i.y < 0 ? Math.PI : 0, {scale: [k, k, (r.height - .024 - third.beamsOver(id).S.deep) / 2.4]}); };
// The two doors through bulkhead H between the third-class dining saloons hang at their inboard edge, port like
// starboard. With no edge named the page took the one of the lower y: inboard to port, outboard to
// starboard, where the leaf struck the stiffener beside it (tests/fresh-door-steel.test.js). Either side of
// the wall draws half of the same leaf, so both must say the same. Which edge it was is INFERRED.
const inboard = (W, o) => Math.abs(W.p[0] - W.q[0]) < .05 && Math.abs(W.p[0] - roomOf('f-third-dining-forward').box[0]) < .1 ? Math.abs(W.p[1] + W.e[1] * o.a) < Math.abs(W.p[1] + W.e[1] * o.b) ? 'a' : 'b' : '';
// Painted plating with exposed beams and round side lights.
function plated(s, id, key, {name, note, posts = 'secondWhite', evidence, posters = [], lamps = 3.4, extra, walls = a => a, wall}) {
  const r = roomOf(id), h = r.height, ship = pillarsIn(id), [x0, , x1] = r.box, y0 = Math.min(...r.ring.map(p => p[1])), y1 = Math.max(...r.ring.map(p => p[1]));
  s.part({id: key, name, parent: ROOT, material: 'secondWhite', ...planOf(id)});
  s.part({id: key + '-shell', name: 'Plating, floor and beams', parent: key, material: 'secondWhite', evidence, ...OLY, note}, g => {
    floorIn(g, id, 'secondThirdFloor', {step: .42}); ceilingIn(g, id, 'secondWhite', {step: .46, height: h - .004});
    third.overhead(g, id); third.girders(g, id);
    // Where a stair cuts the beams they end on a carling, as in all other places: here they ended in the air (note 164). Inferred.
    // Not in the dining saloons: there RMG 20506 says what is to be seen.
    if (id === 'd3-promenade') for (const q of framesOver(r.d)) drawFrame(g, q, {id, mat: 'secondWhite', top: x => r.floor(x) + h - .004});
    // At the ship's side the plate itself with its frames, brackets and lights, as RMG 20506
    // shows it, each frame under the beam of the same number: lights-inside.mjs.
    const all = walls(lining(id, {height: h - .01})), n = all.length;
    all.forEach((W, i) => {
      if (W.shell) { const [p, q] = [W.p, W.q], y = x => Math.abs(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])), side = Math.sign(p[1]), wall = k => !all[(i + k + n) % n].shell;
        bare(g, {d: r.d, side, a: p[0], b: q[0], foot: x => r.floor(x), head: x => r.floor(x) + h - .004, lights: lightsOf(r.d, side, p[0], q[0]), ends: [wall(-1), wall(1)], ring: y, mat: 'secondWhite', id}); }
    });
    for (const W of all) if (!W.shell) onIt(g, W, () => {
      wallFace(g, W, 'secondWhite', {step: .42}); g.mat('secondWhite'); run(g, W, [[.02, 0], [.02, .13], [.012, .145], [0, .15]], 0);
      const blocked = x => W.holes.some(o => x > o.a - .12 && x < o.b + .12);
      if (!wall?.(g, W)) {
        for (let x = .9; x < W.L - .3; x += 1.35) { if (blocked(x)) continue; g.box([x - .05, 0, .15], [x + .05, .008, W.h - .05], {step: .5}); for (let z = .42; z < W.h - .3; z += .5) for (const e of [-.028, .028]) g.put('second/rivetsUp', x + e, .008, z, 0); }
        run(g, W, THIN, 1.02);
      }
      for (const o of W.holes) if (o.round) third.portRing(g, o, 'secondWhite');
      else if (o.type === 'window') { reveal(g, o, .05, 'secondWhite'); panes(g, o.a, o.b, o.lo, o.hi, 2, 2); } else doorway(g, o, {wood: 'secondWhite', field: 'secondWhite', trim: 'secondWhite', arch: .065, hinge: inboard(W, o)});
    });
    if (extra) extra(g, r);
  });
  if (ship.length) s.part({id: key + '-posts', name: 'Posts', parent: key, material: posts, ...(id === 'd3-promenade' ? {evidence: `${PILLARS}: line and spacing of ${SB}, p. 213 and Fig. 14; form: RMG 20506`, status: 'inferred', note: 'No source shows posts here. A deck this broad needs a line, and it follows those abaft and below: every third frame, over the girder under this deck'}
    : {evidence: `Places: ${PILLARS}, after RMG 20506; form: RMG 20506`, ...OLY, note: 'One line a side under the girder, on every second frame, as photographed'})}, g => { for (const i of ship) ironPost(g, id, i); });
  if (posters.length) s.part({id: key + '-posters', name: 'Posters', parent: key, material: 'secondPoster', evidence: `${SB}, p. 101`, status: 'inferred', note: 'The book says that posters hung here. Pictures and places are inferred.'}, g => { for (const [x, y, a] of posters) g.put('second/poster', x, y, r.floor(x) + 1.62, a); });
  s.part({id: key + '-lights', name: 'Lamps', parent: key, material: 'galvanised', evidence: fig(118), ...OLY, note: 'Between the beams. Number estimated.'}, g => {
    const nx = Math.max(1, Math.round((x1 - x0) / lamps)), ny = Math.max(1, Math.round((y1 - y0) / 2.9)), H = holesIn(id, {F: 'E', C: 'B', D: 'C'}[r.d], ['stairs', 'lift', 'cargo']);
    for (let i = 0; i < nx; i++) { const x = middle(mix(x0, x1, (i + .5) / nx)); if (id === 'f-third-dining-forward' && x < 134) continue; /* plain deck there in RMG 20506 */ for (let j = 0; j < ny; j++) { const y = mix(y0, y1, (j + .5) / ny); if (!spans(id, 'x', x, H, .3).some(([a, b]) => y > a && y < b)) continue; const z = r.floor(x) + h - .004; g.put('second/bulkhead', x, y, z, 0); g.lamp([x, y, z - .18], [1, .77, .49], 5.6, .06); } }
  });
}
function thirdDining(s, id, end) {
  const key = `second-third-dining-${end}`, fore = end === 'forward', r = roomOf(id);
  // The forward bulkhead is boarded; the after wall of the casing is plate with one seam, where the bend begins.
  // Along the casing the plate is smooth.
  const wall = fore ? (g, W) => { const at = W.p[0]; if (Math.abs(W.e[0]) > .1) return Math.min(at, W.q[0]) > 134.5; if (at > 148) { third.boarded(g, W, .15, W.h, 'secondWhite'); return true; } if (Math.abs(at - third.CORNER.x) > .05) return false;
    // The seam is a fine plain line in RMG 20506, u 484: an edge of one plate over the other, no rivet to be seen.
    const x = W.p[1] < 0 ? .107 : W.L - .107; g.box([x - .05, 0, .15], [x + .05, .004, W.h], {step: .5}); return true; } : undefined;
  plated(s, id, key, {name: `Third-class dining saloon, ${end}`, evidence: `RMG 20506; ${fig(118)}`, note: fore ? 'Beams, girders, posts, the bend of the casing and the boarded bulkhead by the photograph, to starboard; port is its mirror (inferred). The two trunks with sloping feet at the ship’s side in the photograph are coal shoots (coaling.mjs), in the same places here; their feet slope on Olympic after her refit of 1912 to 1913 and are straight on Titanic. Not drawn: the flat riveted plate athwart at 15F, seen on Olympic after the refit only. Floor colour inferred.' : 'No picture shows this saloon. Steel and plating follow the forward one. Floor colour inferred.', wall, ...(fore ? {walls: third.roundCorner, extra: g => third.cornerPlate(g, id, 'secondThirdFloor')} : {}),
    posters: fore ? [[131.73, 6.6, 0], [131.73, -8.0, 0]] : [[117.79, 11.2, 0], [117.79, -11.2, 0], [131.61, 8.0, Math.PI], [131.61, -8.0, Math.PI], [129.83, -1.6, Math.PI] /* beside the foot of the stair: ways-plan.mjs */, [121, 6.33, Math.PI / 2], [121, -6.33, -Math.PI / 2]]});
  if (fore) {
    if (third.hasAir) s.part({id: key + '-air', name: 'Air trunk', parent: key, material: 'secondWhite', evidence: 'RMG 20506', ...OLY, note: 'Flat box of plate, .64 by .22, bolted to the casing of the fan room, with a half-round end and a round mouth below. Starboard within .03; port is its mirror (inferred). Taken to blow, from the stokehold fan behind the wall: inferred. crew/runs/ventilation.json, air/duct/third-saloon-forward.', net: ['air/duct/third-saloon-forward/p', 'air/duct/third-saloon-forward/s']}, g => third.airTrunk(g, id));
    s.part({id: key + '/pipe/lagged', name: 'Lagged wastes of the baths and closets above', parent: key, material: 'store/canvas-painted', evidence: 'RMG 20506', ...OLY, net: third.SEEN.pipe, note: 'Place, height and thickness by the photograph, starboard only. That it is the waste of the baths on E is inferred. The drops from the two baths come straight down on it.'}, g => third.lagged(g, id));
    s.part({id: key + '/cable/fans', name: 'Cables to the fan room', parent: key, material: 'store/rubber-black', evidence: 'RMG 20506', ...OLY, net: third.SEEN.cable, note: 'Feeder of the two stokehold fans, lead and return. The photograph shows about a dozen cables here; only these two are traced.'}, g => third.fanCables(g, id));
    s.part({id: key + '-switch', name: 'Switch on the casing', parent: key, material: 'store/brass-dull', evidence: 'RMG 20506', ...OLY, net: third.SEEN.switch, note: 'Place by the photograph, form a stand-in. Wired from behind through the plate; that it works the lights of the fan room is inferred.'}, g => third.fanSwitch(g));
    s.part({id: key + '-strap', name: 'Strap under the deck', parent: key, material: 'secondWhite', evidence: 'RMG 20506', ...OLY, note: `Riveted plate fore and aft from the bulkhead to beam 5F. Port is the mirror (inferred).`}, g => third.deckStrap(g, id));
    for (const [y, side, how] of [[-1, 'starboard', OLY], [1, 'port', {status: 'inferred'}]]) s.part({id: `${key}-fittings-${side}`, name: `Door, hooks and framed prints, ${side}`, parent: key, material: 'secondWhite', evidence: 'RMG 20506', ...how, note: `${y < 0 ? 'Places within .03 by the photograph.' : 'Mirror of what the photograph shows to starboard.'} The prints are stand-ins with the words that can be read. No door is drawn on Titanic’s plan in that wall, so this one is shut and leads nowhere here. The long black plate over its lock is unexplained.`}, g => third.saloonWalls(g, id, y));
  }
  s.part({id: key + '-tables', name: 'Tables and chairs', parent: key, material: 'store/teak-dark', evidence: `Places and form: RMG 20506, forward saloon to starboard; number of seats, 473 in both: ${SB}, p. 101`, ...OLY,
    note: `Athwart the ship, as photographed: tables of four a side beside the casing, a gangway with the posts, longer ones from there to the ship's side, and one fore and aft in the corner of the casing. ${end === 'aft' ? 'No picture shows this saloon: it mirrors the forward one, as far as its length allows (inferred).' : 'Port mirrors starboard (inferred).'} No plan of either ship draws a table here. Within .2.`}, g => { for (const i of itemsIn(id)) if (/^(refectory|spindle)/.test(i.kind)) put(g, `second/${i.kind}`, i); });
}

// General room and smoking room, a pair divided by the middle line.
function social(s, id, {key, name, wood, field, dark, evidence, note, status}) {
  const r = roomOf(id), h = r.height, e = id === 'c-3general' ? -1 : 1, O = {wood, field, dark}, white = e < 0, {TIER: T, BAY, COVE} = third, foot = h - .004 - third.beamsOver(id).S.deep;
  s.part({id: key, name, parent: ROOT, material: wood, ...planOf(id)});
  s.part({id: key + '-floor', name: 'Linoleum in squares', parent: key, material: 'secondLino', evidence: 'RMG 20507, smoking room', ...OLY, note: `Squares of 9 in, light and dark by turns, laid cornerwise to the ship: size and figure by the solved camera. Hue inferred.${white ? ` ${fig(119)}, a drawing, shows this floor plain and dark; the photograph of the room beside it was followed.` : ''}`}, g => floorIn(g, id, 'secondLino', {step: .38, uv: ([x, y]) => [(x + y) * Math.SQRT1_2, (y - x) * Math.SQRT1_2]}));
  s.part({id: key + '-ceiling', name: 'Deck, beams and girders', parent: key, material: 'secondWhite', evidence: `RMG 20507; ${fig(119)}`, ...OLY, note: `Bare steel painted white: channels 9 in deep on every frame, their flanges looking forward, the upper one riveted to the deck. ${white ? 'The girders stand uncased here, the heads of the posts against them, as in Fig. 119.' : 'The girders are cased in oak below the beams, boxed in white between them.'}`}, g => { ceilingIn(g, id, 'secondWhite', {step: .42, height: h - .004}); third.overhead(g, id); third.lapped(g, id); third.makersWords(g, id); if (white) third.girders(g, id); else third.casedGirder(g, id, dark); });
  s.part({id: key + '-walls', name: 'Panelling and brackets', parent: key, material: wood, evidence, ...status, note}, g => {
    for (const W of lining(id, {height: h - .01, merge: true}).map(w => w.shell ? third.sideWall(w) : w)) onIt(g, W, () => {
      const at = o => (o.x - W.p[0]) * W.e[0] + (o.y - W.p[1]) * W.e[1], bay = o => [Math.max(.02, at(o) - BAY.half), Math.min(W.L - .02, at(o) + BAY.half)];
      const lights = W.shell ? openings(W.d, W.p, W.q, [-W.e[1], W.e[0]], r.floor, {bay, back: W.back, lo: BAY.sill, hi: BAY.head}) : [], F = {...W, holes: [...W.holes, ...lights]}, pad = W.holes.map(o => ({...o, pad: .085}));
      wallFace(g, F, wood, {hi: T.crown}); wallFace(g, F, 'secondWhite', {lo: T.crown}); g.mat(wood); run(g, W, SKIRT, 0);
      // Upright boards below, framed panels above.
      // In Fig. 119 the boards are at 110 of 255 beside white at 220: the tone of oak. Wood inferred.
      third.boarded(g, W, .143, T.rail, white ? 'store/oak-plain' : field, {holes: pad});
      for (const o of W.holes) if (o.type === 'window') { reveal(g, o, .05, wood); panes(g, o.a, o.b, o.lo, o.hi, 1, 1, {wood: 'store/teak-dark'}); third.archBoard(g, o, 'store/teak-dark'); } else doorway(g, o, {wood, field, trim: wood});
      if (W.shell) {
        // Light and bracket by turns along the ship's side.
        const coves = third.covesOf(W.L, lights); g.mat(wood); run(g, W, third.RAILING, T.rail);
        for (const o of lights) { fill(g, o, {mat: 'secondWhite', trim: null, recess: true}); g.mat(wood); g.box([o.a - .01, 0, o.lo - .045], [o.b + .01, .034, o.lo], {bevel: .008, skip: '-y'}); pan(g, o.a + .04, T.foot + .02, o.b - .04, o.lo - .06, {...O, flat: true}); }
        for (const [a, b] of coves) pan(g, a + .04, T.foot + .02, b - .04, COVE.foot - .05, {...O, flat: true});
        third.brackets(g, W, coves, foot, O); third.tipRail(g, W, foot); return;
      }
      const after = Math.abs(W.p[0] - W.q[0]) < .01 && W.p[0] < 8, s0 = v => Math.abs(v - Math.abs(W.p[1])), caps = after && !white ? third.PILASTERS.map(s0) : [];
      third.framed(g, W, {...O, holes: pad, ...(after ? {marks: [...third.AFTER, ...third.PILASTERS].map(s0).sort((a, b) => a - b), skip: x => caps.includes(x)} : {})}); for (const x of caps) third.girderEnd(g, x, foot - third.CASING.deep, dark);
      // The dark frame with an arched glass beside the door in Fig. 119 is the window to the
      // entrance, which RMG 20508 shows from the other side (plan.mjs, THIRD_ENTRANCE). It was a mirror.
    });
    // Panelled box on the middle line at the after wall: .87 to port, front at 9.03 to 9.10 (RMG 20507, from the
    // outer girder at 7.04); .85 on the plan.
    const Bx = 9.06, By = .85; for (const [p, q] of e > 0 ? [[[7.696, By], [Bx, By]], [[Bx, By], [Bx, .05]]] : [[[Bx, -.05], [Bx, -By]], [[Bx, -By], [7.696, -By]]]) { const W = wallFrame(p, q, r.floor(p[0]), r.floor(q[0]), h - .01, {d: r.d}); onIt(g, W, () => { wallFace(g, W, wood, {hi: T.crown}); wallFace(g, W, 'secondWhite', {lo: T.crown}); g.mat(wood); run(g, W, SKIRT, 0); third.boarded(g, W, .143, T.rail, white ? 'store/oak-plain' : field); third.framed(g, W, O); }); }
  });
  s.part({id: key + '-posts', name: 'Posts', parent: key, material: white ? 'secondWhite' : 'store/steel-worn', evidence: `Places: ${PILLARS}, after RMG 20507 and ${fig(119)}; form: ${white ? fig(119) + ' and RMG 20506' : 'RMG 20507'}`, ...OLY, note: `Four under the outer girder and three under the inner, three beams apart, on the frames where RMG 20507 has them: 126A, 129A, 132A and 135A. Diameter .07 by that photograph. ${white ? 'White here, the head on the side of the girder, as the drawing has it.' : ''} The plan of Titanic draws none.`}, g => { for (const i of pillarsIn(id)) if (white) ironPost(g, id, i); else g.put('second/capPost', i.x, i.y, r.floor(i.x), 0, {scale: [1, 1, (foot - third.CASING.deep) / 2.32]}); });
  s.part({id: key + '-furniture', name: 'Benches, tables and chairs', parent: key, material: 'store/teak-dark', evidence: `Places: RMG 20507, the smoking room, and ${fig(119)}, the general room; form: the same`, ...OLY,
    note: white ? 'Double bench under each girder, benches along the walls. The tables stand as in the smoking room, which mirrors this one (inferred)' : 'Double bench under each girder, benches along the walls, square tables between. Places of the tables within .3'}, g => {
    const all = itemsIn(id), lines = [POSTS.inner, POSTS.outer].map(p => p.y), under = i => lines.some(y => Math.abs(Math.abs(i.y) - y) < BENCH.half + .01);
    for (const i of all) { const k = {cards: 'squareTeak', spindle: 'smokeChair'}[i.kind]; if (k) put(g, `second/${k}`, i, 0, undefined, i.kind === 'spindle' && {with: {plate: false}}); } // no plate on the chairs here: RMG 20507
    // Every row is one bench of its whole length, as RMG 20507 shows them.
    for (const b of benchRows(all.filter(i => i.kind === 'settle' && !under(i)))) {
      // In the after corner the bench at the ship's side runs through to the wall and into the one
      // that stands there, with no arm at that end (RMG 20507). u: which way the row counts.
      const side = Math.abs(b.y) > 9.6 && Math.abs(Math.sin(b.turn)) > .9, u = [-Math.sin(b.turn), Math.cos(b.turn)], more = .55, k = -Math.sign(u[0]);
      side ? bench(g, r, {...b, x: b.x + u[0] * k * more / 2, y: b.y + u[1] * k * more / 2, length: b.length + more}, {arms: k < 0 ? 'left' : 'right'}) : bench(g, r, b);
    }
    for (const y of lines) { const [a, b] = BENCH[y]; bench(g, r, {x: (a + b) / 2, y: e * y, turn: -Math.PI / 2, length: b - a}, {double: true, boards: 'both', casing: !white}); }
  });
  s.part({id: key + '-posters', name: 'Framed prints', parent: key, material: 'store/teak-dark', ...(white ? {evidence: `${SB}, p. 101: posters hung here`, status: 'inferred', note: 'Where they hung is not known: placed as in the smoking room.'} : {evidence: 'RMG 20507', ...OLY, note: 'Two framed prints, a clock and a glazed notice on the after wall, a print on the middle one, within .03. What they show is mostly inferred, painted by Codex after the manner of the time (crew/art.json).'})}, g => {
    const z = (x, up) => r.floor(x) + up, F = 7.70; third.picture(g, [F + .026 /* on the stile behind it, RMG 20507 */, e * 3.97, z(F, 1.85)], [1, 0], .645, .56, 'steamer'); third.picture(g, [12.05, e * .05, z(12, 1.84)], [0, e], .52, .55, 'sail');
    if (!white) { third.picture(g, [F, 5.60, z(F, 1.848)], [1, 0], .475, .275, 'night', {rim: .035}); g.put('second/clock', F, 5.60, z(F, 2.16), -Math.PI / 2, {scale: .62}); if (g.props) g.put('prop/clock-hands', F + .0097, 5.60, z(F, 2.16), 0, {with: {r: .075}}); third.notice(g, [F, 8.20, z(F, 1.865)], .705, .53); }
  });
  if (white) s.part({id: key + '-piano', name: 'Piano', parent: key, material: 'secondTable', evidence: `${SB}, p. 101`, status: 'inferred', note: 'The book names it. Its place is inferred.'}, g => g.put('second/pianoWalnut', 8.05, -3.3, r.floor(8) + .004, 0));
  s.part({id: key + '-lights', name: 'Lamps', parent: key, material: 'store/enamel-white', evidence: `RMG 20507; ${fig(119)}`, ...OLY, note: 'Bare bulbs in white holders between the beams, as in the entrance (RMG 20508). They were glass bowls. Number estimated.'}, g => { for (let i = 0; i < 5; i++) for (const y of [1.7, 5.0, 8.7]) { const x = middle(9.67 + 1.83 * i), z = r.floor(x) + h - .004; if (!inside(r.ring, x + .3, e * y) || !inside(r.ring, x - .3, e * y) || x > 18.2) continue; g.put('second/bulb', x, e * y, z, 0); g.lamp([x, e * y, z - .15], [1, .75, .47], 5.5, .07); } });
}

export default function second(s) {
  s.part({id: ROOT, name: 'Second- and third-class rooms', parent: 'ship', region: 'second', material: 'secondOak', evidence: `NARA 5722336 down to C deck; ${SB}, Plates IV and V, below it`, ...OLY});
  wallKinds(s); seats.kinds(s); third.kinds(s); entrance3.kinds(s); stairs.kinds(s); galley.kinds(s);
  dining(s); library(s); smoking(s);
  for (const id of Object.keys(HALLS)) hall(s, id);
  stairs.draw(s, ROOT);
  thirdDining(s, 'f-third-dining-aft', 'aft'); thirdDining(s, 'f-third-dining-forward', 'forward');
  social(s, 'c-3general', {key: 'second-general', name: 'Third-class general room', wood: 'secondWhite', field: 'secondWhiteField', dark: 'secondWhite', evidence: `${SB}, p. 101; ${fig(119)}`, status: OLY, note: 'Pine finished in white enamel, boarded below. Wide and narrow panels by turns, brackets between the lights, dark frames with an arched glass, all in the plate; measures from the smoking room beside it (RMG 20507). Three such frames are on the forward wall of the plate, two windows on Titanic’s plan: these were followed.'});
  social(s, 'c-3smoke', {key: 'second-thirdsmoke', name: 'Third-class smoking room', wood: 'secondSmokeOak', field: 'secondSmokeField', dark: 'secondOakDark', evidence: `${SB}, p. 101: panelled and framed in oak with teak furniture; RMG 20507`, status: OLY, note: 'After wall within .03 by the photograph; the walls behind the camera go on in the same step (inferred). At the side the lights stand where Titanic has them, 1.35 to 1.51 apart and once 2.20; the brackets fill what is between, about .70 broad and .57 deep as photographed.'});
  entrance3.entrance(s, ROOT);
  plated(s, 'd3-saloon', 'second-saloon', {name: 'Third-class after entrance, D deck', evidence: fig(118), note: 'No picture of this space was found. Finish follows the dining saloon.', lamps: 2.7});
  plated(s, 'd3-promenade', 'second-promenade', {name: 'Third-class covered space, D deck', evidence: fig(118), note: 'No picture of this space was found. Finish follows the dining saloon.', lamps: 3.6});
  // The hatches of this space: ../hatches.mjs, with all the others below.
  s.part({id: 'second-promenade-seats', name: 'Benches', parent: 'second-promenade', material: 'secondTeak', evidence: `Places: ${planOf('d3-promenade').evidence}; form: ${fig(119)}`, ...OLY}, g => { for (const i of itemsIn('d3-promenade')) if (i.kind === 'settle') bench(g, roomOf('d3-promenade'), {x: i.x, y: i.y, turn: i.angle + Math.PI / 2, length: i.length}); });
  galley.draw(s, ROOT);
  void deckZ;
}
