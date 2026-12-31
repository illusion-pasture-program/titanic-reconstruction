// The enquiry office and the purser's office of the first class on C deck: walls, front,
// counter, partition, floor, ceiling, and where each object stands. All places and their
// sources are in ship/purser-plan.mjs; what is known and what is not: crew/briefs/purser.md.
import {MATERIALS, addMaterial, place, mix} from '../core.mjs';
import {between} from '../steel.mjs';
import {sheet} from '../sheets.mjs';
import {openings, fill as light} from '../lights-inside.mjs';
import {band, inSlopedWall, raised} from '../rooms/stairs-parts.mjs';
import {range} from '../rooms/stairs-sculpt.mjs';
import {tubeWay} from './purser-tube.mjs';
import {ALONG, UNDERSIDE} from '../purser-tube.mjs';
import BOARD, {BAIZE, PINNED} from '../props/purser-notice-board.mjs';
import {hang} from '../bare-steel.mjs';
import {headAt} from '../plan.mjs';
import {CASE, CHEST, HALL_LAMPS, LAMPS, PAPERS, THINGS,CLEAR, DIVIDE, DOOR, ENQUIRY, FRONT, LINING, LOT, MID, PANEL, PHOTO, PLANS, PURSER, RACK, RETURN, SIDE, STANDS, WALL, X0, X1, Y, at, floor, suite} from '../purser-plan.mjs';

export const rooms = [ENQUIRY, PURSER];
const OAK = 'store/oak', PLAIN = 'store/oak-plain', CARVED = 'store/oak-carved', WARM = [1, .72, .42];
const eye = (a, v, z, b, w, y, fov) => ({eye: at(a, v, z), target: at(b, w, y), fov});
export const views = {
  purserFront: {name: 'Enquiry office from the entrance hall', group: 'B and C decks', ...eye(4.9, 4.0, 1.6, 2.3, -.4, 1.2, 68)},
  purserPhoto: {name: 'Enquiry office, as Olympic’s was photographed', group: 'B and C decks', ...eye(FRONT.a1 + 2.09, 5.84, 1.31, 1.6, 0, 1.12, 38)},
  purserInside: {name: 'Behind the counter', group: 'B and C decks', ...eye(4.4, -3.5, 1.6, 1.6, -.2, 1.1, 78)},
  purserRoom: {name: 'Purser’s office', group: 'B and C decks', ...eye(7.05, -1.15, 1.6, 6.0, -4.1, .85, 70)},
};
const mid = (a, b) => [(a + b) / 2, floor((a + b) / 2)];
// The box of what is mirrored ends at the clerks' face of the front, not at the hall's: the page takes
// it .12 wider all round, and the foot of the hall's floor mirrored the bright office, a white strip by day.
export const probes = Object.fromEntries([[ENQUIRY, X0, MID], [PURSER, MID, X1]].map(([id, a, b]) => { const [x, z] = mid(a, b); return [id, {lo: [a + .05, -14.0, z], hi: [b - .05, Y - .22, z + 2.57], probe: [x, -11.6, z + 1.5]}]; }));

// The inlaid cork linoleum of lot 929 was green, in a pattern of tiles. The two greens and the
// size of the tile are inferred: no picture shows this floor.
const green = (name, tint) => addMaterial(name, {...MATERIALS['store/lino-brown'], tint, store: undefined, known: 'inferred: green by lot 929 of Olympic’s sale; its depth chosen'});

// ---- carving ------------------------------------------------------------------------------
// The corners over the arches are pieces of their own: props/purser-spandrel. `a`: the crown of the
// arch, `way` toward the corner.
const corner = (g, a, way) => g.put('prop/purser-spandrel', a, .001, FRONT.spring, Math.PI / 2, {with: {left: way > 0}});

// ---- the front ----------------------------------------------------------------------------
// The inner edge of each opening, from its left foot over the head to its right foot. The broad
// arch is flat, with corners of the same radius as the round ones.
function opening([a, b], foot) {
  const {ring, spring, r} = FRONT, p = a + ring, q = b - ring, arc = (c, s, e) => range(s, e, 14).map(t => [c + r * Math.cos(t), spring + r * Math.sin(t)]);
  const top = q - p < 2 * r + .01 ? range(Math.PI, 0, 28).map(t => [(p + q) / 2 + r * Math.cos(t), spring + r * Math.sin(t)]) : [...arc(p + r, Math.PI, Math.PI / 2), ...arc(q - r, Math.PI / 2, 0)];
  return [[p, foot], ...top, [q, foot]];
}
// The narrower arch, .055 inside, through which the shutter is seen from both sides: a round head of its own radius.
const inside = (line, foot) => { const p = line[0][0], q = line.at(-1)[0], c = (p + q) / 2, r = (q - p) / 2 - .055; return [[c - r, foot], ...range(Math.PI, 0, 24).map(t => [c + r * Math.cos(t), FRONT.spring - .03 + r * Math.sin(t)]), [c + r, foot]]; };
function front(g) {
  const {a0, a1, arches, ring, spring, deep, ledge, head, counter, narrow} = FRONT, wide = arches[1], L = X1 - X0;
  const holes = arches.map((o, i) => opening(o, i === 1 ? 0 : ledge)); g.step = .3; g.mat(OAK);
  // Behind the raised panels there is no board: a point of it there lies in the dark and the light drew that out round their edges.
  const under = [arches[0], arches[2]].map(([a, b]) => { const p = a + ring + .066, q = b - ring - .066; return [[p, .236], [q, .236], [q, ledge - .136], [p, ledge - .136]]; });
  sheet(g, [[a0, 0], [a1, 0], [a1, head], [a0, head]], {holes: [...holes, ...under], lift: ([a, z]) => [a, 0, z], normal: () => [0, 1, 0], flip: true, step: .35, uv: ([a, z]) => [a, z]});
  // The clerks' side: boarded flat, up to the ceiling, with the same three openings. The rolls of
  // the shutters are behind it.
  const back = -deep - .034, up = Math.min(PANEL(X0 + a0), PANEL(X0 + a1)), rolled = holes.map((h, i) => i === 1 ? h : inside(h, ledge));
  sheet(g, [[a0, 0], [a1, 0], [a1, up], [a0, up]], {holes: rolled, lift: ([a, z]) => [a, back, z], normal: () => [0, -1, 0], step: .35, uv: ([a, z]) => [a, z]});
  for (const h of rolled) g.loft(h.map(([a, z]) => [-deep, back].map(v => [a, v, z])), {both: true, uv: (k, j) => [j * .034, k * .06]});
  // The skirting runs from the walls to the ends of the counter, 3.63 long, that stands in the wide arch.
  const mid = (wide[0] + wide[1]) / 2, end = 3.63 / 2 + .001; for (const [p, q] of [[a0, mid - end], [mid + end, a1]]) g.mould([[0, 0], [.020, 0], [.020, .12], [.012, .135], [0, .145]], [[p, back, 0], [q, back, 0]], {step: .12});
  for (const [i, line] of holes.entries()) {
    // Through the depth of the front: half a metre of plain oak, boarded round the arch.
    g.mat(OAK); g.loft(line.map(([a, z]) => [0, -.02, -deep / 2, -deep].map(v => [a, v, z])), {uv: (k, j) => [[0, .02, deep / 2, deep][j], k * .06], both: true});
    // The band: a round outer edge, a flat, a hollow and a round inner one.
    const arch = line.slice(1, -1).map(([a, z]) => [a, 0, z]), arc = o => g.mould(o, arch, {up: [0, 1, 0], step: .5});
    arc([[ring, 0], [ring, .020], [ring - .004, .027], [ring - .012, .029], [ring - .018, .022], [.036, .018], [.030, .010], [.022, .010], [.018, .018], [.008, .020], [.001, .014], [-.002, 0]]);
    if (i !== 1) shutter(g, line, ledge);
  }
  // Piers: a slim shaft on a plinth under an impost of three members. The two middle ones carry two arches.
  const pier = (a, b) => {
    const m = [[b, 0, 0], [a, 0, 0]], run = o => g.mould(o, m.flatMap(([x], i) => i ? [[x, .012, 0], [x, 0, 0]] : [[x, 0, 0], [x, .012, 0]]), {step: 1});
    g.mat(OAK); g.box([a + .006, 0, .16], [b - .006, .012, spring - .02], {bevel: .002, step: .4});
    g.box([a, 0, 0], [b, .022, .15], {bevel: .004}); run([[.010, .15], [.006, .162], [0, .170]]);
    run([[0, spring - .115], [.007, spring - .110], [.009, spring - .100], [0, spring - .094]]);
    run([[0, spring - .058], [.008, spring - .050], [.012, spring - .034], [.022, spring - .024], [.024, spring - .006], [.018, spring], [-.012, spring]]);
  };
  pier(a0, a0 + ring); pier(a0 + narrow - ring, a0 + narrow + ring); pier(a1 - narrow - ring, a1 - narrow + ring); pier(a1 - ring, a1);
  // Under the round arches: a ledge at the height of the counter and a panel below.
  for (const [a, b] of [arches[0], arches[2]]) { const p = a + ring, q = b - ring; g.mat(OAK); g.box([p, -deep, ledge - .030], [q, .030, ledge], {bevel: .008, step: .3}); raised(g, p + .05, .22, q - .05, ledge - .12, .001, {oak: OAK}); g.box([p, 0, 0], [q, .018, .14], {bevel: .004}); }
  const R = narrow / 2; for (const [i, [a, b]] of arches.entries()) { const [l, r] = i === 1 ? [a + R, b - R] : [(a + b) / 2, (a + b) / 2]; corner(g, l, -1); corner(g, r, 1); }
  // White between the cornice and the panels of the hall's ceiling, as in the photograph.
  // Under the ceiling a white cove, as on the other walls of the hall: its panels end .083 before the
  // wall for it. The cases of the beams end .05 before the front and are carried on to it.
  g.mat('firstCeiling'); const over = a => headAt('C', X0 + a) - .07 - floor(X0 + a), foot = FRONT.top - .001; // the hall's panels hang .10 higher than the office's, its cases end on the cornice
  g.quad([a0 - WALL, .004, FRONT.top - .01], [L, 0, 0], [0, 0, over(L / 2) + .015 - FRONT.top], {back: true, step: .5});
  // Its points of light stand clear of the cases, bay by bay: one that came out in the next bay drew that lamp's light into this one.
  const cased = between(X0, X1).map(b => b.x - X0 + .0445).sort((p, q) => p - q), bays = [a0 - WALL, ...cased.flatMap(c => [c - .055, c + .055]), L];
  const run0 = range(0, bays.length - 2, bays.length / 2 - 1).flatMap(i => { const p = bays[i], q = bays[i + 1]; return q - p > .12 ? [p, p + .04, (p + q) / 2, q - .04, q] : [p, q]; }).reverse().map(a => [a, .004, over(a)]); g.mould([[0, -.080], [.010, -.076], [.016, -.060], [.042, -.028], [.080, -.012], [.100, -.008], [.104, .002]], run0, {step: .5});
  for (const b of between(X0, X1)) { const c = b.x - X0 + .0445; g.box([c - .065, .002, foot], [c + .065, .056, over(c)],{bevel: 0, skip: '+z', step: .1}); } g.mat(OAK);
  // One entablature over the whole breadth of both offices.
  // At the after end it turns out into the hall, over the return of oak (RETURN), and dies in the corner of the passage.
  // It begins at the corner of the passage, against the post there: begun at the inner face of the wall it left a slit .05 broad,
  // through which the lit office shone over the door (note 180).
  const path = [[L, 0, 0], [RETURN.out, 0, 0], [RETURN.out, RETURN.end, 0], [RETURN.turn, RETURN.end, 0], [RETURN.turn, RETURN.end - .06, 0]], run = o => g.mould(o.map(([o, z]) => [o, z + head]), path, {step: .5}), H = FRONT.top - head; g.mat(OAK);
  run([[0, 0], [.012, .003], [.016, .012], [.026, .017], [.026, .030], [.016, .036]]);
  g.mat(CARVED); band(g, 'hall-frieze', path, [.016, head + .036], [.016, head + H - .046]); g.mat(OAK);
  run([[.016, .036], [.016, H - .046], [.028, H - .042], [.034, H - .030], [.052, H - .022], [.060, H - .010], [.072, H - .006], [.072, H], [0, H]]);
}
// Slats of oak that roll up behind the arch. Drawn down, as in the photograph.
function shutter(g, line, ledge) {
  const p = line[0][0], q = line.at(-1)[0], c = (p + q) / 2, r = (q - p) / 2 - .055, S = FRONT.spring, v = -FRONT.deep, inner = inside(line, ledge);
  g.mat(OAK); sheet(g, [[p - .01, ledge], [q + .01, ledge], [q + .01, FRONT.head], [p - .01, FRONT.head]], {holes: [inner], lift: ([a, z]) => [a, v + .004, z], normal: () => [0, 1, 0], flip: true, step: .4, uv: ([a, z]) => [a, z]});
  g.loft(inner.map(([a, z]) => [v + .004, v - .022].map(w => [a, w, z])), {both: true});
  // The curtain is square and runs up behind the round head on both sides.
  g.mat(PLAIN); const w = .040, half = r + .050; for (let z = ledge; z < S + r + .03; z += w) { g.loft([-1, 1].map(k => [[0, 0], [.004, .008], [.007, w / 2], [.004, w - .008], [0, w]].map(([o, u]) => [c + k * half, v - .024 + o, z + u])), {uv: (i, j) => [j * .01 + z, i * 2 * half]}); }
  // The clerks see the same slats from behind, as far as the arch leaves them open. Points of light a hand
  // from the edge, for those at the edge lie in the corner of the boarding. That both sides show slats is inferred.
  const open = z => z < S - .03 ? r : Math.sqrt(Math.max(1e-6, r * r - (z - S + .03) ** 2)), crown = S - .03 + r;
  for (let z = ledge; z < crown - .004; z += w) { const h = Math.min(w, crown - z); g.loft([1, .8, 0, -.8, -1].map(k => [[0, 0], [.003, .006], [.006, h / 2], [.003, h - .006], [0, h]].map(([o, u]) => [c + k * open(z + u), v - .026 - o, z + u])), {uv: (i, j) => [j * .01 + z, i * half / 2]}); }
  g.mat('store/brass-lacquered'); g.box([c - .05, v - .016, ledge + .012], [c + .05, v - .006, ledge + .024], {bevel: .003});
}

// ---- walls --------------------------------------------------------------------------------
// Oak from floor to ceiling: a skirting, low panels under a rail, tall ones above, a moulding
// under the ceiling (lot 3725). The division into panels is that of the oak halls beside it.
export function lining(g, l, H, holes = [], y = 0) {
  const RAIL = .94; g.mat(OAK); g.panel([l, y], [0, y], 0, H, {step: .4, rows: [.02, .16, RAIL - .06, RAIL + .05, H - .12], openings: holes.map(h => ({a: l - h.b, b: l - h.a, lo: h.lo, hi: h.hi}))});
  const free = (lo, hi, by = 0) => { const out = []; let a = 0; for (const h of [...holes].sort((p, q) => p.a - q.a)) if (h.lo < hi && h.hi > lo) { if (h.a - by - a > .02) out.push([a, h.a - by]); a = Math.max(a, h.b + by); } if (l - a > .02) out.push([a, l]); return out; };
  const run = (o, list) => { for (const [a, b] of list) g.mould(o, [[b, y, 0], [a, y, 0]], {step: .6}); };
  run([[.022, 0], [.022, .12], [.014, .135], [.006, .145], [0, .15]], free(0, .15, .09)); run([[0, RAIL - .045], [.012, RAIL - .040], [.018, RAIL - .020], [.032, RAIL - .012], [.034, RAIL], [.022, RAIL + .010], [0, RAIL + .020]], free(RAIL - .05, RAIL + .02, .09));
  run([[0, H - .085], [.010, H - .080], [.014, H - .060], [.034, H - .035], [.050, H - .022], [.054, H - .008], [.054, H]], free(H - .09, H));
  for (const [z0, z1] of [[.21, RAIL - .11], [RAIL + .10, H - .16]]) for (const [a, b] of free(z0, z1, .10)) { if (b - a < .27) continue; /* a joiner leaves so narrow a piece plain */ const n = Math.max(1, Math.round((b - a) / .66)); for (let i = 0; i < n; i++) raised(g, mix(a, b, i / n) + .055, z0, mix(a, b, (i + 1) / n) - .055, z1, y, {oak: OAK, bold: .8}); }
}
// A door of these offices, made after oakDoor() but worked on both faces: one sees each from
// both rooms. The wall is .10 thick; y 0 is its face, the leaf hangs flush with it.
function door(g, w, h) {
  const r = w / 2, T2 = .10, a = -r + .006, b = r - .006, s = .11, m = h * .43, Y0 = -.045, Y1 = -.008, case_ = [[.095, 0], [.085, .022], [.05, .026], [.022, .032], [0, .02], [0, 0]];
  const back = (y, draw) => g.at(place(0, y, 0, Math.PI), draw); g.mat(OAK);
  const trim = () => g.mould(case_, [[-r, 0, 0], [-r, 0, h], [r, 0, h], [r, 0, 0]], {up: [0, 1, 0], step: .6}); trim(); back(-T2, trim);
  for (const x of [-r, r]) g.box([x - .006, -T2 - .004, 0], [x + .006, .004, h], {}); g.box([-r, -T2 - .004, h - .006], [r, .004, h + .006], {});
  for (const x of [-1, 1]) g.box([x > 0 ? r - .018 : -r + .004, -.062, 0], [x > 0 ? r - .004 : -r + .018, -.047, h - .006], {}); g.box([-r + .018, -.062, h - .018], [r - .018, -.047, h - .006], {});   // the stop
  g.leaf([a, 0], [b, 0], '', () => {
    // Each frame of the leaf in two halves that meet in the thickness of the panel, and the panel let 4 mm into it: in one piece the
    // edges of the frame carried the light of the other room round, a bright line about every panel (note 179).
    const bar = (x0, z0, x1, z1) => { for (const [p, q] of [[Y0, (Y0 + Y1) / 2], [(Y0 + Y1) / 2, Y1]]) g.box([x0, p, z0], [x1, q, z1], {bevel: .004, step: .4}); }; g.mat(OAK);
    bar(a, .008, a + s, h - .008); bar(b - s, .008, b, h - .008); bar(a + s, .008, b - s, .22); bar(a + s, m - .06, b - s, m + .06); bar(a + s, h - .13, b - s, h - .008);
    const x = b - .055, face = e => { for (const [z0, z1] of [[.22, m - .06], [m + .06, h - .13]]) raised(g, a + s - .004, z0 - .004, b - s + .004, z1 + .004, (Y0 + Y1) / 2 + .0003, {oak: OAK}); g.mat('store/brass-lacquered'); g.box([e * x - .022, Y1 - .002, m - .02], [e * x + .022, Y1 + .004, m + .13], {bevel: .003}); g.at(place(e * x, Y1 + .004, m + .075), () => g.tube([[0, 0, 0], [0, .028, 0], [0, .042, 0], [0, .056, 0]], t => t < .4 ? .007 : t < .9 ? .024 : .012, 10, {caps: true})); g.mat(OAK); };
    face(1); back(Y0 + Y1, () => face(-1));
  });
}
// The light is screwed to a white plate. In a lined room the joiner boards that up to the brass.
function surround(g, o) {
  const {W, hole: h} = o, d = h.deep - .022, at3 = ([u, z]) => [W.o[0] + W.e[0] * u - W.n[0] * d, W.o[1] + W.e[1] * u - W.n[1] * d, z], round = range(0, 2 * Math.PI, 48).slice(0, -1).map(t => [Math.min(h.b - .004, Math.max(h.a + .004, h.s + .378 * Math.cos(t))), h.z + .404 * Math.sin(t)]);
  g.mat(OAK); const m = .08; /* the box widens toward the ship's side: the board goes on behind its walls */ sheet(g, [[h.a - m, h.lo - m], [h.b + m, h.lo - m], [h.b + m, h.hi + m], [h.a - m, h.hi + m]], {holes: [round], lift: at3, normal: () => [W.n[0], W.n[1], 0], flip: true, step: .4, uv: ([u, z]) => [u, z]});
}
const wall = (g, a0, v0, a1, v1, draw) => { const p = at(a0, v0), q = at(a1, v1); inSlopedWall(g, p, q, floor, l => draw(l)); };

function divide(g) {
  const {a, door, sill, head, windows} = DIVIDE, t = .05, H = PANEL(MID), v0 = LINING;
  for (const e of [-1, 1]) {                          // -1: seen from the enquiry office
    const u = v => e < 0 ? v - v0 : -v, holes = [door, ...windows].map((q, i) => { const [m, n] = q.map(u).sort((x, y) => x - y); return i ? {a: m, b: n, lo: sill, hi: head, glass: true} : {a: m, b: n, lo: 0, hi: DOOR.high, type: 'door'}; });
    wall(g, a + e * t, e < 0 ? v0 : 0, a + e * t, e < 0 ? 0 : v0, l => lining(g, l, H, holes));
  }
}
function sash(g, [v0, v1]) {                           // two panes, one of which slides behind the other
  const {a, sill, head} = DIVIDE, m = (v0 + v1) / 2, bar = .042; g.mat(OAK);
  for (const e of [-1, 1]) { const x = a + e * .05, w = .06, out = e * .018; for (const [p, q, z0, z1] of [[v0 - w, v0, sill - w, head + w], [v1, v1 + w, sill - w, head + w], [v0, v1, head, head + w], [v0, v1, sill - w, sill]]) g.box([Math.min(x, x + out), p, z0], [Math.max(x, x + out), q, z1], {bevel: .004}); }
  for (const [p, q, z0, z1] of [[v0 - .002, v0 + .012, sill, head], [v1 - .012, v1 + .002, sill, head], [v0, v1, sill - .002, sill + .012], [v0, v1, head - .012, head + .002]]) g.box([a - .052, p, z0], [a + .052, q, z1], {});
  for (const [p, q, x] of [[v0 + .012, m + bar / 2, a - .018], [m - bar / 2, v1 - .012, a + .018]]) {
    g.mat(OAK); for (const [r, s, z0, z1] of [[p, p + bar, sill + .012, head - .012], [q - bar, q, sill + .012, head - .012], [p + bar, q - bar, sill + .012, sill + .012 + bar], [p + bar, q - bar, head - .012 - bar, head - .012]]) g.box([x - .014, r, z0], [x + .014, s, z1], {bevel: .003});
    g.mat('store/glass-clear'); g.quad([x, p + bar, sill + bar], [0, q - p - 2 * bar, 0], [0, 0, head - sill - 2 * bar], {step: .4});
  }
  g.mat('store/brass-lacquered'); g.box([a - .040, m - bar / 2 + .012, sill + .35], [a - .030, m - bar / 2 + .028, sill + .47], {bevel: .003});
}

// ---- floor and ceiling --------------------------------------------------------------------
function tiles(g, a0, a1) {
  const T = .305, v0 = LINING, v1 = 0, z = .002, n = Math.ceil((a1 - a0) / T), m = Math.ceil((v1 - v0) / T);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = a0 + i * T, q = v1 - (j + 1) * T, b = Math.min(p + T, a1), c = Math.max(q, v0), edge = !i || i === n - 1 || !j || j === m - 1; g.mat(edge ? 'purserLinoDark' : (i + j) % 2 ? 'purserLino' : 'purserLinoPale'); g.quad([p, c, z], [b - p, 0, 0], [0, q + T - c, 0], {step: 1, uv: (s, t) => [s + i * .37, t + j * .53]}); }
}
function ceiling(g, a0, a1, v0, v1) {
  const beams = between(X0 + a0, X0 + a1).map(b => b.x - X0).filter(a => a > a0 + .09 && a < a1 - .09), half = .065; g.mat('firstCeiling');
  g.fill([[a0, v0], [a1, v0], [a1, v1], [a0, v1]], ([a, v]) => [a, v, PANEL(X0 + a)], {flip: true, step: .45});
  for (const a of beams) { const P = PANEL(X0 + a), D = P - CLEAR(X0 + a), o = [[half + .030, .001], [half + .012, .010], [half, .034], [half, D - .020], [half + .007, D - .014], [half + .007, D], [-half - .007, D], [-half - .007, D - .014], [-half, D - .020], [-half, .034], [-half - .012, .010], [-half - .030, .001]]; g.loft(range(v0, v1, 8).map(v => o.map(([u, d]) => [a + u, v, P - d])), {creaseCol: range(1, 10, 9), uv: (i, j) => [i * .5, j * .05]}); }
  // White moulding round each panel, a hand from the case (lot 3725: white painted panelled ceilings).
  const edges = [a0 + .02, ...beams.flatMap(a => [a - half - .03, a + half + .03]), a1 - .02], rows = Math.max(1, Math.round((v1 - v0) / 1.45));
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > .34) for (let j = 0; j < rows; j++) { const p = edges[i] + .07, q = edges[i + 1] - .07, r = mix(v0, v1, j / rows) + .07, s = mix(v0, v1, (j + 1) / rows) - .07, z = PANEL(X0 + (p + q) / 2); g.mould([[.028, 0], [.024, .006], [.014, .012], [.004, .008], [0, 0]], [[p, r, z], [q, r, z], [q, s, z], [p, s, z]], {closed: true, up: [0, 0, -1], step: 1}); }
}

// Oak case with a door of one pane, .07 deep, baize behind the papers.
function noticeCase(g) {
  const [a, b] = CASE.a, {lo, hi} = CASE, d = .070, w = .062; g.mat('store/baize-green'); g.quad([b - w, .024, lo + w], [a - b + 2 * w, 0, 0], [0, 0, hi - lo - 2 * w], {step: .4});
  g.mat(OAK); for (const [p, q, z0, z1] of [[a, a + w, lo, hi], [b - w, b, lo, hi], [a + w, b - w, lo, lo + w], [a + w, b - w, hi - w, hi]]) g.box([p, .001, z0], [q, d, z1], {bevel: .004, step: .5});
  g.mould([[0, 0], [.010, .003], [.016, .014], [.030, .022], [.032, .034], [0, .034]].map(([o, z]) => [o, z + hi]), [[b, 0, 0], [b, d, 0], [a, d, 0], [a, 0, 0]], {step: 1}); g.box([a - .012, .001, lo - .022], [b + .012, d + .014, lo], {bevel: .005});
  // In the photograph Olympic's case holds sheets and cards close together. What hung in Titanic's is
  // not known; the words of these and their sources: props/_papers.mjs. Seen from the hall, y runs to the left.
  for (const [doc, y, z, askew = 0] of [['information', -.215, .53], ['marconi', .135, .60], ['meals', -.235, .13, .008], ['service', .060, .11], ['surgeon', .285, .20, -.010]]) g.put('prop/paper-print', (a + b) / 2 - y, .0245, lo + z, Math.PI / 2, {with: {doc, askew}});
  g.mat('store/glass-clear'); g.quad([b - w, d - .016, lo + w], [a - b + 2 * w, 0, 0], [0, 0, hi - lo - 2 * w], {step: .5}); g.mat('store/nickel-plate'); g.at(place(a + w / 2, d, (lo + hi) / 2, Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn([[.010, 0], [.010, .002], [.0004, .003]], 12));
}

// A board of baize with its papers. Where the pneumatic tubes pass over it, it hangs lower: a hand's breadth clear of their couplings.
export function boardFoot(a, v, z, t, high = BOARD.options.high) { return Math.abs(Math.sin(t)) < .5 && v > ALONG - Y - 1 ? Math.min(z, UNDERSIDE - floor(X0 + a) - .10 - high) : z; }
function noticeBoard(g, a, v, z, t, {set, ...size} = {}) {
  const foot = boardFoot(a, v, z, t, size.high); g.put('prop/purser-notice-board', a, v, foot, t, {with: size});
  g.at(place(a, v, foot, t), () => { for (const [doc, y, up, askew] of PINNED[set] ?? []) g.put('prop/paper-print', BAIZE, y, up, 0, {with: {doc, askew}}); });
}

export default function purser(s) {
  green('purserLino', [.052, .068, .046]); green('purserLinoPale', [.098, .114, .074]); green('purserLinoDark', [.026, .037, .027]);
  s.kind('purser/lamp', {label: 'Ceiling lamp', material: 'store/lamp-glass', evidence: `${PHOTO}: two bowls on the ceiling before the office`, ...SIDE, note: 'A bowl about .25 across on a flat ring. Its ring is inferred.'}, g => {
    g.mat('store/brass-lacquered'); g.turn([[.108, -.030], [.128, -.024], [.136, -.012], [.138, 0]], 24); g.mat('bulkhead'); g.turn([[.0004, -.118], [.040, -.112], [.080, -.090], [.104, -.056], [.110, -.028]], 24);
  });
  const L = X1 - X0, E =`${PHOTO}; ${LOT} 3725`;
  s.part({id: 'purser', name: 'Enquiry office and purser’s office', parent: s.byId.has('hull') ? 'hull' : 'ship', material: OAK, evidence: `${PLANS}; ${E}`, status: 'measured', region: 'cabins-C', note: 'Place, size and doors from Titanic’s plan. Wood, front and fittings from her sister.'});
  const part = (n, o, draw) => s.part({id: 'purser/' + n, parent: 'purser', material: OAK, evidence: E, ...SIDE, ...o}, g => g.at(suite(), () => { const was = g.step; g.step = .35; draw(g); g.step = was; }));
  const world = (n, o, draw) => s.part({id: 'purser/' + n, parent: 'purser', material: OAK, evidence: E, ...SIDE, ...o}, draw);

  part('front', {name: 'Front of the enquiry office', note: 'One broad flat arch between two round ones, .74, 3.63 and .74 m broad, .51 deep; heights by the solved camera. The leaves of the carving are inferred one by one.'}, front);
  // The short wall at right angles, between the front and the passage.
  world('return', {name: 'Oak return at the after end of the front', evidence: `${PHOTO}, right edge: a dark wall with an upright double moulding, and the frieze carried out over it; length NARA 5722336`, note: RETURN.note}, g => {
    const {long, out, edge, end, turn} = RETURN, head = FRONT.head, over = headAt('C', X0 + .3) - .068 - floor(X0 + .3); g.step = .3;
    wall(g, WALL, long - .09, WALL, edge, l => lining(g, l, head));
    g.at(suite(), () => {
      g.mat(OAK); g.box([.004, 0, 0], [WALL + .002, edge + .002, head], {bevel: 0, step: .3, skip: '-x-y-z'}); g.box([WALL, .024, 0], [WALL + .040, long - .09, .185], {bevel: .004, step: .3}); // over the white skirting of the wall behind
      // Its end: a pilaster cased round the end of the white wall, on a plinth, up to the frieze that returns over it.
      g.box([turn, long - .09, 0], [WALL + .016, end, head], {bevel: .004, step: .3, skip: '-z'}); g.box([turn - .010, long - .105, 0], [WALL + .046, end + .030, .20], {bevel: .005, step: .3, skip: '-z'}); g.box([turn - .006, long - .098, .20], [WALL + .030, end + .014, .222], {bevel: .006, step: .3, skip: '-z'});
      g.box([turn - .004, long - .096, head - .060], [WALL + .026, end + .010, head - .044], {bevel: .004, step: .3});
      g.quad([WALL, 0, head + .001], [0, end, 0], [out - WALL + .012, 0, 0], {step: .2});   // the soffit
      g.mat('firstCeiling'); g.box([.004, .06, FRONT.top - .004], [out, end, over], {bevel: 0, step: .2, skip: '-x-y+z-z'}); g.box([turn, end - .06, FRONT.top - .004], [.004, end, over], {bevel: 0, step: .2, skip: '+x-y+z-z'});
    });
  });
  // Beside the arches the wall of the purser's own office.
  world('front-wall', {name: 'Wall of the purser’s office to the hall', note: 'The door at the forward end: NARA 5722336. The White Star plan has its gap at the after end.'}, g => {
    // The outer face runs from the arches to the passage; the inner one the length of the office.
    const p = at(L, 0), q = at(FRONT.a1, 0), H = FRONT.head;
    inSlopedWall(g, q, p, floor, l => { const u = a => a - FRONT.a1, d = {a: u(DOOR.a[0]), b: u(DOOR.a[1]), lo: 0, hi: DOOR.high}; g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => lining(g, l, H, [d])); g.at(place((d.a + d.b) / 2, 0, 0), () => door(g, d.b - d.a, DOOR.high)); });
    inSlopedWall(g, at(L - WALL, -.10), at(MID - X0 + WALL, -.10), floor, l => { const u = a => L - WALL - a, d = {a: u(DOOR.a[1]), b: u(DOOR.a[0]), lo: 0, hi: DOOR.high}; lining(g, l, PANEL(162), [d]); });
    // The post at the corner of the passage: it takes the end of the panelling and the end of the passage's wall. That
    // wall stands .049 on, and its bare back showed in the slit, white with the day of the passage (walk-2, 179). Inferred.
    g.at(suite(), () => { g.step = .3; g.mat(OAK); g.box([L, -.10, 0], [L + .0485, .056, FRONT.top], {bevel: .004}); g.mat('firstCeiling'); g.box([L, -.10, FRONT.top], [L + .0485, .050, headAt('C', X1) - .07 - floor(X1)], {bevel: .003, skip: '-z'}); });
  });
  world('walls', {name: 'Oak panelling of the two offices', note: 'That it is oak from floor to ceiling is Olympic’s lot. Its division into panels is inferred.'}, g => {
    wall(g, WALL, -FRONT.deep, WALL, LINING, l => lining(g, l, PANEL(X0 + .1)));
    wall(g, L - WALL, LINING, L - WALL, -.10, l => lining(g, l, PANEL(X1 - .1)));
    for (const [a, b] of [[WALL, MID - X0 - WALL], [MID - X0 + WALL, L - WALL]]) { const p = at(a, LINING), q = at(b, LINING), list = openings('C', p, q, [0, 1], floor, {lo: .99, hi: 2.36}); inSlopedWall(g, p, q, floor, l => lining(g, l, PANEL((p[0] + q[0]) / 2), list)); for (const o of list) { light(g, o, {mat: OAK, trim: OAK}); surround(g, o); } }  });
  world('divide', {name: 'Partition between the offices', evidence: `${PLANS}; ${LOT} 3725`, note: DIVIDE.note}, g => { divide(g); g.at(suite(), () => { for (const w of DIVIDE.windows) sash(g, w); }); wall(g, MID - X0 - .05, LINING, MID - X0 - .05, 0, () => { const c = (DIVIDE.door[0] + DIVIDE.door[1]) / 2 - LINING; g.at(place(c, 0, 0), () => door(g, .66, DOOR.high)); }); });
  part('floor', {name: 'Inlaid green cork linoleum', material: 'purserLino', evidence: `${LOT} 929: “inlaid green tile pattern cork linoleum as planned, about 30 square yds”`, note: 'Tile of a foot in two greens with a dark border: size, order and hues are inferred.'}, g => { tiles(g, WALL, MID - X0 - WALL); tiles(g, MID - X0 + WALL, L - WALL); g.mat(OAK); g.box([DIVIDE.a - .05, DIVIDE.door[0], 0], [DIVIDE.a + .05, DIVIDE.door[1], .012], {bevel: .004}); g.box([DOOR.a[0], -.10, 0], [DOOR.a[1], .014, .012], {bevel: .004}); }); // it laps the covering of the hall, which ends 8 mm short: the bare deck shone there as a white line (note 179)
  part('ceiling', {name: 'White ceiling with cased beams', material: 'firstCeiling', note: 'Beams from the list of the steel, one every .9144 m. The photograph shows the cases; the panels are of the lot.'}, g => { ceiling(g, WALL, MID - X0 - WALL, LINING, -FRONT.deep); ceiling(g, MID - X0 + WALL, L - WALL, LINING, -.10); });
  part('lamps', {name: 'Ceiling lamps', material: 'brass', evidence: `${PHOTO}: bowls on the ceiling before the office`, note: 'The catalogue counts sixteen white roses for the suite; how many hung in 1912 is not known. Six in the enquiry office, three in the purser’s; places inferred.'}, g => {
    for (const [a, v] of LAMPS) { const beams = between(X0 + a - .7, X0 + a + .7).map(b => b.x - X0).sort((p, q) => p - q), i = beams.findIndex(b => b > a), c = i > 0 ? (beams[i - 1] + beams[i]) / 2 : a, z = PANEL(X0 + c); g.put('purser/lamp', c, v, z - .002); g.lamp([c, v, z - .16], WARM, 1.6, .06); }
  });
  world('hall-lamps', {name: 'Ceiling lamps before the front', material: 'brass', evidence: `${PHOTO}: two bowls on the ceiling before the front, places by the solved camera`, note: 'The photograph shows the two after ones, two bays apart. The forward one carries the row on: inferred.'}, g => {
    for (const [x, y] of HALL_LAMPS) { const h = hang('C', null, x, y), z = headAt('C', h.x) - h.drop; g.put('purser/lamp', h.x, h.y, z - .002); g.lamp([h.x, h.y, z - .16], WARM, 2.0, .06); }
    // Only for the one comparison with the photograph, never in the ship: the photographer's flash, beside and over his lens.
    if (process.env.FRESH_PURSER_FLASH) g.lamp([162.634 - .22, -3.701 + .15, 21.289 + .15], [1, 1, 1], +process.env.FRESH_PURSER_FLASH, .05);
  });
  part('things', {name: 'Fittings of the offices', note: 'Each object says its own source.'}, g => {
    const put = (n, a, v, z, t, more) => g.put('prop/' + n, a, v, z, t, more);
    put('purser-counter', (FRONT.arches[1][0] + FRONT.arches[1][1]) / 2, FRONT.counter.out, 0, Math.PI / 2);
    // A pale sheet by itself, as the photograph shows it: by the solved camera it hangs on the end of the tall chest.
    put('paper-print', .375, CHEST.v + .7265, 1.27, Math.PI / 2, {with: {doc: 'office'}});
    put('purser-rack', RACK.a, RACK.v, 0, Math.PI / 2); put('clock-hands', RACK.a, RACK.v + .0985, 2.213, Math.PI / 2, {with: {r: .117}}); // at its joint `dial`
    for (const [a, v] of STANDS.at) { put('purser-stand', a, v, 0, Math.PI / 2); put('purser-inkstand', a, v, STANDS.size.high, Math.PI / 2); }
    for (const [n, a, v, z, t, more] of THINGS) if (n === 'purser-notice-board') noticeBoard(g, a, v, z, t, more?.with); else put(n, a, v, z, t, more); for (const [, n, a, v, z, t, more] of PAPERS) put(n, a, v, z, t, more && {with: more});
  });
  part('case', {name: 'Glazed notice case beside the front', note: 'Place and height from the solved camera; the papers in it are those of the reading view.'}, g => noticeCase(g));
  tubeWay(s);
}
