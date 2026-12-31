// Gymnasium, boat deck.
//
// Drawn from H&W H1730 (st0217). Its camera, recovered in docs/gymnasium.md,
// turns a point of the picture into a place in the room, and every length
// below marked "H1730" was read that way. Distances in this file are from the
// after wall (x), inboard from the starboard side (y) and up from the floor.
//
// The room is drawn as she sailed in April 1912. H1730 was taken in the yard before
// that. Its floor squares are the squares of the press picture st0292, and with them
// both cycles stand in both pictures at the same place (board from x 10.66). What was
// changed between the two days: the dial, from 10.99 to 11.50, with its cords and the
// wall ends of the shafts; the weight machine, the ball, the hooks, the locker and the
// level bar came. fresh/crew/runs/photo-gym-b.json has the table of places.
import {roomOf} from '../plan.mjs';
import {falsely} from '../overhead.mjs';
import {door} from '../fittings.mjs';
import {MOTOR} from '../props/gym-rides.mjs';
import {RACE} from '../props/gym-cycles.mjs';
import {AT as WEIGHTS} from '../props/gym-weights.mjs';
import {AT as FRICTION} from '../props/gym-friction.mjs';
import {AT as CIRCLER} from '../props/gym-circler.mjs';
import {OARS, lie as lying} from '../props/gym-oar.mjs';
import {place, mix, range, TAU, inRoom, walls, onto, slab, flat, wallFace, floorIn, ceilIn, rail, bar, between, field, drum, rod, lie, along, plate} from './baths-lib.mjs';

const ID = 'gymnasium', H1730 = 'H&W H1730 (st0217)', PLAN = 'NARA boat deck plan';
const X0 = 141.539, Y0 = -8.382;
const CEIL = 2.876, DADO = .85;
const OUTER = 1.684, INNER = 3.298, RIBS = range(.458, 12.951, 13);
const POSTS = [2.909, 6.567, 10.225];
const CASE = {a: 5.10, b: 9.82, y: 4.897, back: 5.244};
const DIAL = {x: 11.50, z: 1.50, half: .72}, LOCKER = {a: 12.50, b: 13.44, deep: .39};
// One lamp to a bay: the middle row in the first, third ... bay from aft, the two outer
// rows in the bays between (eleven lamps read in H1730, st0218 at the after end).
export const LAMPS = Array.from({length: 13}, (_, i) => i).flatMap(i => (i % 2 ? [.745, 4.45] : [2.60]).map(y => ({x: (RIBS[i] + RIBS[i + 1]) / 2, y})));
// Pilasters and panels of the white field, by wall, in the room's own measures: y on the
// end walls, x on the long ones. After wall and inboard wall by H1730, forward wall by
// st0292 as far as y 4.06, the rest of it like the after wall.
// The back corner of the box keeps within .407 of the middle of the curve: the house wall is .05 thick.
const BOXED = {x: .42, y0: .05, y1: .180, mid: .115, back: .170, from: .65};
export const PILASTERS = {after: [1.232, 2.141, 3.293, 4.941], box: [BOXED.mid], forward: [1.55, 3.293, 5.06], inboard: [.10, 2.05, 3.85, 11.08, 13.87], starboard: []};
const PANELS = {box: [], askew: [[.234, .597]], forward: [[3.45, 3.96], [4.06, 4.51], [4.61, 4.96]], inboard: [[.25, .60], [.70, 1.45], [1.55, 1.90], [2.19, 2.57], [2.645, 3.265], [3.34, 3.72], [3.995, 4.355], [4.43, 5.01], [9.95, 10.44], [10.56, 10.90]], round: []};
// Lining of the room, wall by wall, in the room's measures. Outside, the after corner is round
// with .457, which is an estimate; H1730 has a flat panel from y .234 and a pilaster at the ship's
// side, more than such a curve leaves room for. Until the radius is measured outside, three flats
// stand before the curve: one for that panel, a little askew, and a narrow box with the pilaster.
export function linings(ws = walls(ID)) {
  const at = p => [p[0] - X0, p[1] - Y0], out = [], make = (p, q, side, o = {}) => ({holes: [], ports: [], kind: 'wall', meets: [true, true], ...o, p, q, side, L: Math.hypot(q[0] - p[0], q[1] - p[1])});
  for (const w of ws) {
    if (w.L < .2) continue; const q = {...w, p: at(w.p), q: at(w.q)}, side = sideOf(q);
    if (side === 'after') { const x = q.p[0], a =[x, BOXED.from], b = [BOXED.back, BOXED.y1], c = [BOXED.x, BOXED.y1], d = [BOXED.x, BOXED.y0];
      // In a corner that opens to the room the edges keep their clearance: drawn to the very edge
      // their light is measured inside the next wall, and a bright strip stands there.
      out.push(make(q.p, a, side, {holes: q.holes, meets: [false, true]}), make(a, b, 'askew', {meets: [true, false]}), make(b, c, 'round', {meets: [false, true]}), make(c, d, 'box', {meets: [true, false]})); continue; }
    if (side === 'starboard') { const k = q.p[0] - BOXED.x; out.push(make([BOXED.x, q.p[1]], q.q, side, {holes: q.holes.map(h => ({...h, a: h.a + k, b: h.b + k})), meets: [false, false]})); continue; }
    out.push({...q, side});
  }
  return out;
}
const here = (g, draw) => inRoom(g, ID, r => g.at(place(X0, Y0, 0), () => draw(r)));

export const gymViews = r => {
  const at = (x, y, z) => [X0 + x, Y0 + y, r.floor(X0 + x) + z], eye = [13.236, .940, 1.504], d = [-.87973, .47500, .0210];
  return {
    gymnasium: {name: 'Gymnasium (H1730)', group: 'Boat and A decks', eye: at(...eye), target: at(...eye.map((v, i) => v + d[i] * 6)), fov: 54.6},
    'gymnasium-aft': {name: 'Gymnasium, looking forward', group: 'Boat and A decks', eye: at(.9, 2.2, 1.6), target: at(8, 3.0, 1.25), fov: 66},
    'gymnasium-windows': {name: 'Gymnasium windows', group: 'Boat and A decks', eye: at(8.2, 4.5, 1.6), target: at(4.2, .3, 1.35), fov: 64},
  };
};

export function gymnasium(s) {
  const r = roomOf(ID), ws = walls(ID), inner = ws.find(w => w.L > 13.5 && !w.holes.length);
  const from = inner.p[0] - X0; // this wall runs aft
  inner.holes = [{a: from - DIAL.x - .65, b: from - DIAL.x + .65, lo: .90, hi: 2.18, type: 'dial'}, {a: from - CASE.b + .02, b: from - CASE.a - .02, lo: -1, hi: 2.62, type: 'case'}];
  const part = (id, name, material, evidence, status, note, draw, parent = 'baths/gym') =>
    s.part({id: 'baths/gym/' + id, name, parent, material, evidence, status, note}, g => { g.step = .3; here(g, () => draw(g)); });
  s.part({id: 'baths/gym', name: 'First-class gymnasium', parent: 'baths', material: 'bathsGymWhite', evidence: PLAN + '; ' + H1730, status: 'measured'});
  part('floor', 'Linoleum with a square each foot', 'bathsLino', H1730 + '; docs/gymnasium.md for the repeat of 30.7 cm', 'photograph', 'Colour inferred.', g => {
    const ring = ws.map(w => [w.p[0] - X0, w.p[1] - Y0]);
    floorIn(g, ring, {uv: ([x, y]) => [(x - .123) * .305 / .3065 + .1525, (y - .088) * .305 / .3065 + .1525]});
  });
  ceiling(part);
  wallsOfGym(part, s, ws);
  pictures(part);
  kinds(s);
  machines(part);
  s.part({id: 'baths/gym/columns', name: 'Three fluted columns', parent: 'baths/gym/floor', material: 'bathsGymOak', evidence: H1730, status: 'photograph', note: 'Carving of the capitals simplified.'}, g => inRoom(g, ID, () => { for (const x of POSTS) g.put('baths/gym-column', X0 + x, Y0 + INNER, 0, 0); }));
  s.part({id: 'baths/gym/lamps', name: 'Bulbs between the ribs', parent: 'baths/gym/ceiling', material: 'china', evidence: H1730 + ', twelve seen', status: 'photograph', note: 'The rest continue the same three rows.'}, g => here(g, () => {
    for (const {x, y} of LAMPS) { g.put('baths/gym-lamp', x, y, CEIL, 0); g.lamp([x, y, CEIL - .125], [1, .82, .58], 1.5, .04); }
  }));
}

// --- ceiling -------------------------------------------------------------------
function ceiling(part) {
  part('ceiling', 'Ribbed ceiling', 'bathsGymWhite', H1730 + '; clear height 2.876 m from NARA and the 1911 text', 'photograph', '', g => {
    const ws = walls(ID), ring = ws.map(w => [w.p[0] - X0, w.p[1] - Y0]);
    g.step = .4;
    ceilIn(g, ring, CEIL);
    // Shallow members across the room, then the two deep casings along it. H1730: a rib is
    // upright at the side and round at the foot, and dies square against the upright upper
    // part of the casing. Under the ribs the casing has three fine beads, a sloping plain
    // face with one groove, and a flat soffit with a bead at its edge.
    const both = half => [...half, ...half.toReversed().map(([o, u]) => [-o, u])];
    const cross = both([[-.052, 0], [-.052, -.100], [-.049, -.120], [-.038, -.135], [-.016, -.142]]);
    const deep = both([[-.100, 0], [-.100, -.144], [-.106, -.147], [-.106, -.151], [-.101, -.153], [-.106, -.156], [-.106, -.160], [-.101, -.162], [-.106, -.165], [-.106, -.169], [-.100, -.172], [-.106, -.205], [-.101, -.207], [-.101, -.211], [-.107, -.213], [-.112, -.248], [-.120, -.251], [-.123, -.258], [-.119, -.265], [-.108, -.266], [-.104, -.261]]);
    falsely('ribs of the gymnasium', 'H1730: ribs .961 apart, the beams of the boat deck below are .914 apart, and the steel list has no roof beams over this house', {d: 'boat', xs: RIBS.map(x => X0 + x)});
    falsely('two deep casings of the gymnasium', 'H1730: one over the three columns, one over the middle of the after window. The steel list has no girder over this house; that there was one is likely, for the columns carry it', {d: 'boat', ys: [OUTER, INNER].map(y => Y0 + y)});
    for (const x of RIBS) bar(g, cross, [x, x < .5 ? .3 : .06, CEIL], [x, 5.24, CEIL], {step: .3});
    for (const y of [OUTER, INNER]) bar(g, deep, [.06, y, CEIL], [13.98, y, CEIL], {step: .3});
    // Three beads run round every bay at the ceiling and mitre in its corners.
    const xs = [-.0, ...RIBS, 14.03], bead = [[0, -.036], [.006, -.034], [.010, -.026], [.017, -.024], [.021, -.015], [.028, -.013], [.032, -.003], [.032, 0]];
    for (let i = 1; i + 1 < xs.length - 1; i++) for (const [y0, y1] of [[.19, OUTER - .10], [OUTER + .10, INNER - .10], [INNER + .10, 5.105]]) {
      const [a, b] = [xs[i] + .052, xs[i + 1] - .052];
      g.mould(bead, [[a, y0, CEIL], [a, y1, CEIL], [b, y1, CEIL], [b, y0, CEIL]], {closed: true, step: .45});
    }
  });
}

// --- walls -----------------------------------------------------------------------
const SKIRT = [[0, 0], [.02, 0], [.02, .02]], CAPR = [[0, -.055], [.012, -.05], [.018, -.03], [.034, -.022], [.04, -.004], [.036, .004], [.008, .012], [0, .02]];
// Foot of the cornice at 2.655, H1730.
const CORN = [[0, -.221], [.012, -.217], [.016, -.194], [.03, -.187], [.034, -.154], [.05, -.144], [.058, -.114], [.085, -.094], [.092, -.067], [.12, -.050], [.128, -.020], [.14, -.013], [.14, 0]], FOOT = CEIL - .221;
const W = {w: .756, lo: .797, hi: 2.386};
const PW = .115;
// Which wall this is, and a place on it from a measure of the room.
export const sideOf = w => { const [dx, dy] = [w.q[0] - w.p[0], w.q[1] - w.p[1]]; return w.side ?? (w.L < .2 ? 'round' : Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'starboard' : 'inboard' : dy > 0 ? 'forward' : 'after'); };
const onWall = (w, v) => ({after: w.p[1] - v, box: w.p[1] - v, askew: (w.p[1] - v) * w.L / (w.p[1] - w.q[1]), forward: v - w.p[1], inboard: w.p[0] - v, starboard: v - w.p[0]})[sideOf(w)];
const holesOf = (w, type) => w.holes.filter(h => h.type === type);
// A pilaster touches the surround of the window on each side; the rest stand by the table.
export function pilasters(w) {
  const own = [...PILASTERS[sideOf(w)] ?? []].map(v => onWall(w, v));
  if (sideOf(w) === 'starboard') for (const h of holesOf(w, 'window')) own.push(h.a - .077, h.b + .077);
  return own.sort((a, b) => a - b);
}
// Panels: by the table where one can count them, else of one width, .38, with stiles of .11.
function panels(w) {
  const side = sideOf(w), t = PANELS[side]; if (t) return t.map(p => p.map(v => onWall(w, v)).sort((a, b) => a - b));
  const gaps = [...pilasters(w).map(x => ({a: x - PW / 2, b: x + PW / 2})), ...w.holes.map(h => h.type === 'window' ? h : {a: h.a - .1, b: h.b + .1})];
  return between(w.L, gaps).flatMap(([a, b]) => { const l = b - a; if (l < .3) return []; const n = Math.max(1, Math.round((l - .06) / .485)), k = (l - .17 - .11 * (n - 1)) / n; return range(0, n - 1, Math.max(1, n - 1)).slice(0, n).map(i => [a + .085 + i * (k + .11), a + .085 + i * (k + .11) + k]); });
}

// Where the box meets its neighbours a slit of .004 stays between the two faces, and light stands
// behind it: a narrow angle stands behind the joint, out of sight.
function stop(g, w, z0, z1) {
  // At the start of the wall along the box, and where the box ends at the ship's side.
  if (w.side !== 'round' && w.side !== 'box') return; const [u, k] = w.side === 'round' ? [0, 1] : [w.L, -1];
  for (const back of [false, true]) { g.quad([u - k * .02, -.006, z0], [k * .05, 0, 0], [0, 0, z1 - z0], {back}); g.quad([u - k * .02, -.006, z0], [0, .04, 0], [0, 0, z1 - z0], {back}); }
}
function wallsOfGym(part, s, ws) {
  const inside = (g, draw) => { for (const w of linings(ws)) onto(g, w, () => draw(w)); };
  part('walls', 'White panelling', 'bathsGymWhite', H1730 + '; st0292 (Titanic) for the forward wall', 'photograph', 'Forward wall abaft y 4.06 and the inboard wall abaft x 2.05 are inferred from the parts beside them.', g => {
    inside(g, w => {
      wallFace(g, w, DADO, CEIL, {step: .11, rows: holesOf(w, 'dial').length ? [2.29, 2.36] : undefined}); stop(g, w, DADO, CEIL);
      upper(g, w);
    });
    // Cornice round the whole room; in the round corner it goes on behind the box, along the line
    // of the askew panel. A point close by the box on each side, or the dark behind it spreads.
    const askew = linings(ws).find(w => w.side === 'askew'), along = y => [mix(askew.p[0], askew.q[0], (askew.p[1] - y) / (askew.p[1] - askew.q[1])), y, CEIL];
    g.mould(CORN, linings(ws).filter(w => w.side !== 'round' && w.side !== 'box').flatMap(w => w.side === 'starboard' ? [along(BOXED.y1 + .02), along(w.p[1]), [BOXED.x + .02, w.p[1], CEIL]] : [[...w.p, CEIL]]).reverse(), {closed: true, step: .5});
  }, 'baths/gym');
  part('dado', 'Dark dado', 'bathsGymOak', H1730 + '; st0292, st0295', 'photograph', 'Species of wood inferred.', g => {
    inside(g, w => {
      // A row just over the ledge, or the dark behind the grille climbs the wall as black wedges.
      wallFace(g, w, 0, DADO, {step: .11, rows: [.246, .28]}); stop(g, w, 0, DADO);
      if (w.side === 'round') { rail(g, 0, w.L, DADO, CAPR); return; }
      const own = pilasters(w).filter(x => x > .02 && x < w.L - .02);
      for (const [a, b] of between(w.L, w.holes, 0, DADO - .06)) {
        const mine = own.filter(x => x > a && x < b);
        // Under every pilaster an upright strip breaks the cap; its foot is a block that parts the grilles.
        for (const [u, v] of between(w.L, [{a: -1, b: a}, ...mine.map(x => ({a: x - PW / 2, b: x + PW / 2})), {a: b, b: 99}])) rail(g, u, v, DADO, CAPR);
        for (const x of mine) strip(g, x);
        for (const [u, v] of feet(a, b, mine)) lining(g, u, v);
      }
      for (const [a, b] of panels(w)) if (!w.holes.some(h => (h.lo ?? 0) < DADO - .06 && a < h.b && b > h.a)) field(g, a, .285, b, DADO - .13);
    });  });
  part('grilles', 'Grilles along the foot of the walls', 'bathsGrille', H1730 + '; st0292 and st0295 (Titanic)', 'photograph', 'Four upright slots, one oval, and so on; the sloping top is pierced. What they let out, warm air or the heat of a pipe, no source says, and no run is laid to them yet.', g => inside(g, w => {
    if (w.side === 'round') return; const own = pilasters(w);
    for (const [a, b] of between(w.L, w.holes, 0, DADO - .06)) for (const [u, v] of feet(a, b, own.filter(x => x > a && x < b))) grille(g, u, v);
  }), 'baths/gym/dado');
  part('windows', 'Arched windows', 'bathsGymWhite', PLAN + '; H1730; The Shipbuilder 1911, Fig. 121, Olympic, for the bars', 'photograph', 'Figured glass follows Olympic.', g => inside(g, w => { for (const h of w.holes) if (h.type === 'window') arched(g, (h.a + h.b) / 2); }));
  part('doors', 'Doors', 'bathsGymWhite', PLAN, 'measured', 'Form of the leaves inferred.', g => inside(g, w => { for (const h of w.holes) if (h.type === 'door') {
    const l = h.b - h.a;
    // The one to the open deck stands open, outside: trades/deck-windows.mjs.
    if (!h.leafed) g.at(place((h.a + h.b) / 2, 0, 0, Math.PI), () => door(g, l - .1, h.hi - .05, {wood: 'bathsGymOak'}));
    g.mat('bathsGymWhite');
    g.mould([[.095, 0], [.09, .02], [.07, .028], [.02, .036], [0, .03], [0, 0]], [[h.a, 0, 0], [h.a, 0, h.hi], [h.b, 0, h.hi], [h.b, 0, 0]].map(p => p), {up: [0, 1, 0], step: .5});
  } }));
}
// Lengths between the foot blocks under the pilasters.
const feet = (a, b, own, k = .105) => between(99, [{a: -1, b: a}, ...own.map(x => ({a: x - k, b: x + k})), {a: b, b: 100}]).filter(([u, v]) => v - u > .1);
function strip(g, x, w = PW) {
  const h = w / 2, k = Math.min(.105, h + .048), o = .092;
  g.box([x - h, 0, .20], [x + h, .034, DADO + .021], {bevel: .004, skip: '-y'});
  g.box([x - h - .008, 0, DADO + .004], [x + h + .008, .046, DADO + .021], {bevel: .003, skip: '-y'});
  g.box([x - k, 0, 0], [x + k, o, .168], {bevel: .004, skip: '-y'});
  g.loft([[k, o, .168], [h + .004, .036, .240]].map(([u, y, z]) => [[x + u, 0, z], [x + u, y, z], [x - u, y, z], [x - u, 0, z]]), {creaseCol: [1, 2]});
}
// Skirting under a grille and the ledge over it.
function lining(g, a, b) {
  rail(g, a, b, 0, [[.082, 0], [.082, .014], [.074, .024], [.068, .026]]);
  rail(g, a, b, .235, [[.004, -.012], [.012, -.008], [.012, .006], [0, .012]]);
}
// Face .03 to .16 up, .066 out; from it the pierced top slopes back to the wall at .23.
function grille(g, a, b, y = 0) {
  const P = .15, n = Math.max(1, Math.floor((b - a - .03) / P)), at = (a + b - n * P) / 2;
  rail(g, a, b, 0, [[.066, .024], [.066, .152], [.062, .160], [.054, .163]], y);
  g.mat('dark'); rail(g, a, b, 0, [[.054, .1628], [.004, .228]], y);
  const slot = (x, w) => g.quad([x + w / 2, y + .0664, .056], [-w, 0, 0], [0, 0, .072], {step: 1});
  for (let i = 0; i < n; i++) {
    const x = at + i * P;
    for (let k = 0; k < 4; k++) slot(x + .018 + k * .0185, .008);
    const c = x + .116, ring = range(0, TAU, 12).slice(0, 12).map(q => [c + .0165 * Math.cos(q), .092 + .036 * Math.sin(q)]);
    g.fill(ring, ([s, t]) => [s, y + .0664, t], {flip: true, step: 1});
  }
  g.mat('bathsGrille');
  for (let i = 0; i < n; i++) { const c = at + i * P + .116; g.quad([c + .0165, y + .0672, .0895], [-.033, 0, 0], [0, 0, .005], {step: 1}); g.quad([c + .0025, y + .0672, .056], [-.005, 0, 0], [0, 0, .072], {step: 1}); }
  // Lattice of the top: bars across the slope and one along it.
  const lift = (t, o) => [mix(.054, .004, t) + o * .79, mix(.1628, .228, t) + o * .61];
  for (let x = a + .012; x < b - .012; x += .024) { const [y0, z0] = lift(.02, .002), [y1, z1] = lift(.98, .002); g.quad([x + .004, y + y0, z0], [-.008, 0, 0], [0, y1 - y0, z1 - z0], {step: 1}); }
  for (const t of [.0, .46, .92]) { const [y0, z0] = lift(t, .0025), [y1, z1] = lift(t + .08, .0025); g.quad([b, y + y0, z0], [a - b, 0, 0], [0, y1 - y0, z1 - z0], {step: .4}); }
}

// White field above the dado: low panel, tall panel, fluted pilasters under
// scrolled brackets.
function upper(g, w) {
  for (const x of pilasters(w)) pilaster(g, x, PW, DADO + .02, FOOT);
  for (const [a, b] of panels(w)) { field(g, a, .95, b, 1.19); field(g, a, 1.295, b, 2.495); }
  for (const h of holesOf(w, 'door')) field(g, h.a + .03, h.hi + .14, h.b - .03, 2.495);
  rail(g, 0, w.L, FOOT - .012, [[0, -.02], [.008, -.018], [.012, 0], [0, .004]]);
}
function pilaster(g, x, w, z0, z1) {
  const h = w / 2, p = .028, cap = z1 - .068, con = .352;
  g.box([x - h - .012, 0, z0], [x + h + .012, p + .012, z0 + .06], {bevel: .004, skip: '-y'});
  g.box([x - h, 0, 1.22], [x + h, p + .004, 1.26], {bevel: .004, skip: '-y'});
  g.box([x - h, 0, z0 + .06], [x + h, p, 1.22], {bevel: .003, skip: '-y'});
  // Reeded shaft.
  const n = 5, f = (w - .012) / n, sect = [[x + h, 0], [x + h, p]];
  for (let i = n - 1; i >= 0; i--) { const c = x - h + .006 + f * (i + .5); for (const q of range(0, Math.PI, 4)) sect.push([c + f * .4 * Math.cos(q), p - f * .34 * Math.sin(q)]); }
  sect.push([x - h, p], [x - h, 0]);
  const za = 1.26, zb = cap - con;
  g.loft([za, mix(za, zb, .5), zb].map(z => sect.map(q => [q[0], q[1], z])), {creaseCol: range(1, sect.length - 2, sect.length - 3)});
  g.box([x - h - .012, 0, zb], [x + h + .012, p + .014, zb + .022], {bevel: .004, skip: '-y'});
  // Bracket: a scroll that swells towards the cornice.
  g.box([x - h - .006, 0, cap + .022], [x + h + .006, .074, z1 + .004], {bevel: .004, skip: '-y'});
  const c = range(0, 1, 14).map(t => [p + .012 + .062 * t ** 1.7 + .012 * Math.sin(t * Math.PI * 2.1), zb + .022 + (con - .022) * t]);
  g.loft(c.map(([o, z]) => [[x + h, 0, z], [x + h, o, z], [x + h * .55, o + .006, z], [x + h * .45, o - .004, z], [x - h * .45, o - .004, z], [x - h * .55, o + .006, z], [x - h, o, z], [x - h, 0, z]]), {creaseCol: [1, 2, 3, 4, 5, 6]});
  g.box([x - h - .015, 0, cap - .004], [x + h + .015, c.at(-1)[0] + .014, cap + .022], {bevel: .004, skip: '-y'});
}
function arched(g, x) {
  const h = W.w / 2, sp = W.hi - h, N = 24, arc = (r, n = N) => range(0, Math.PI, n).map(q => [x + r * Math.cos(q), sp + r * Math.sin(q)]);
  g.mat('bathsGymWhite');
  // Wall between the round head and the square hole behind it.
  const a = arc(h);
  for (const k of [0, 1]) { const half = k ? a.slice(N / 2) : a.slice(0, N / 2 + 1), c = k ? [x - h, W.hi] : [x + h, W.hi]; flat(g, [...half, c]); }
  const path = [[x - h, W.lo], ...[...a].reverse(), [x + h, W.lo]];
  g.loft([path.map(p => [p[0], 0, p[1]]), path.map(p => [p[0], -.055, p[1]])], {flip: false});
  g.quad([x - h, -.055, W.lo], [2 * h, 0, 0], [0, .055, 0]);
  // Moulded surround and the key above it.
  // Its outer edge meets the pilasters, .02 from the opening (H1730).
  g.mould([[.0195, 0], [.0195, .020], [.015, .027], [.008, .022], [.004, .025], [0, .016], [0, 0]], path.map(p => [p[0], 0, p[1]]), {up: [0, 1, 0], step: .5});
  g.loft([[.034, W.hi - .005, .05], [.05, FOOT + .004, .080]].map(([u, z, o]) => [[x + u, 0, z], [x + u, o, z], [x - u, o, z], [x - u, 0, z]]), {creaseCol: [1, 2]});
  // Frame: three lights wide and three high, with a small arch in the head.
  const thin = [[.011, -.045], [.011, -.02], [-.011, -.02], [-.011, -.045]];
  g.mould([[0, -.008], [-.03, -.008], [-.045, -.016], [-.045, -.05]], path.map(p => [p[0], 0, p[1]]), {up: [0, 1, 0], step: .6});
  g.box([x - h, -.05, W.lo], [x + h, -.008, W.lo + .05], {bevel: .004});
  for (const k of [-1, 1]) g.box([x + k * h / 3 - .011, -.045, W.lo + .05], [x + k * h / 3 + .011, -.02, sp], {});
  // Three rows under the spring, not four: H1730 shows it in the window aft and again in the glass of the map, st0400 (Titanic) from outside, at 1.23, 1.64 and 2.05.
  for (const z of [1.23, 1.64, 2.03]) { g.box([x - h + .03, -.047, z - .011], [x + h - .03, -.018, z + .011], {}); }
  g.mould(thin, arc(h / 3, 12).reverse().map(p => [p[0], 0, p[1]]), {up: [0, 1, 0], step: .6});
  for (const q of [Math.PI / 3, Math.PI * 2 / 3]) g.tube([[x + h / 3 * Math.cos(q), -.032, sp + h / 3 * Math.sin(q)], [x + (h - .02) * Math.cos(q), -.032, sp + (h - .02) * Math.sin(q)]], .012, 4);
  g.mat('bathsFigured');
  // The front of figured glass is its weather side.
  g.fill([[x - h + .02, W.lo + .02], [x + h - .02, W.lo + .02], ...arc(h - .02, 16)], ([s, t]) => [s, -.034, t], {step: .3, flip: false});
}

// --- the case with the two lit pictures, and the dial ---------------------------
function pictures(part) {
  const at = (g, draw) => g.at(place(0, CASE.back, 0, Math.PI), () => g.at(place(0, 0, 0), draw));
  // In this frame x runs aft to forward reversed: u = -x.
  part('case', 'Oak case for the lit pictures', 'bathsGymOak', H1730 + ', read through its camera; st0231', 'photograph', 'Wood inferred. Size good to about 3 cm.', g => at(g, () => {
    const D = CASE.back - CASE.y, a = -CASE.b, b = -CASE.a, L = b - a, m = -7.40, y = D;
    slab(g, a, .0, b, 2.62, y, {holes: [[-7.13, 1.36, -5.42, 2.40], [-9.50, 1.34, -7.68, 2.44]], uv: ([s, t]) => [t, s]});
    for (const e of [a, b]) g.quad([e, 0, 0], [0, D, 0], [0, 0, 2.62], {back: e < -8, step: .3});
    // Cornice, ledge and foot return along both ends.
    const round = (o, z) => g.mould(o.map(([u, v]) => [u, v + z]), [[b, 0, 0], [b, y, 0], [a, y, 0], [a, 0, 0]], {step: .5});
    round([[0, -.10], [.012, -.095], [.02, -.06], [.05, -.045], [.055, -.01], [.085, .02], [.09, .06], [.12, .075], [.125, .11], [0, .11]], 2.62);
    round([[0, -.05], [.015, -.045], [.022, -.02], [.05, -.012], [.055, .008], [.046, .02], [0, .03]], .85);
    round([[.082, 0], [.082, .014], [.074, .024], [.068, .026]], 0);
    // A plain block closes the grille at the forward end (x 9.62 to the end).
    g.box([a - .004, y, .02], [a + .20, y + .092, .20], {bevel: .004, skip: '-y'}); g.quad([a + .20, y, .235], [-.204, 0, 0], [0, .092, -.035], {back: true}); g.quad([a + .20, y, .235], [-.204, 0, 0], [0, .092, -.035]);
    for (const back of [false, true]) g.fill([[0, .02], [D + .092, .02], [D + .092, .20], [D, .235], [0, .235]], ([s, t]) => [a - .004, s, t], {flip: back, step: .3});
    for (const x of [a + .13, m, b - .10]) {
      g.box([x - .075, y, .88], [x + .075, y + .035, 1.0], {bevel: .004, skip: '-y'});
      const p = .03, h = .058, n = 6, f = .108 / n, sec = [[x + h, y], [x + h, y + p]];
      for (let i = n - 1; i >= 0; i--) { const c = x - h + .004 + f * (i + .5); for (const q of range(0, Math.PI, 4)) sec.push([c + f * .4 * Math.cos(q), y + p - f * .34 * Math.sin(q)]); }
      sec.push([x - h, y + p], [x - h, y]);
      g.loft([1.0, 1.7, 2.40].map(z => sec.map(q => [q[0], q[1], z])), {creaseCol: range(1, sec.length - 2, sec.length - 3)});
      g.box([x - .075, y, 2.40], [x + .075, y + .045, 2.47], {bevel: .006, skip: '-y'});
      g.box([x - .075, y, .18], [x + .075, y + .014, .80], {bevel: .004, skip: '-y'});
    }
    for (const [u, v] of [[a + .21, m - .08], [m + .08, b - .18]]) {
      for (const [z0, z1] of [[.23, .77], [.94, 1.22]]) { const w = v - u; field(g, u, z0, u + w * .2, z1, y); field(g, u + w * .235, z0, v - w * .235, z1, y); field(g, v - w * .2, z0, v, z1, y); }
    }
  }));
  part('case-grille', 'Grille along the foot of the case', 'bathsGrille', H1730 + '; st0231', 'photograph', 'The grille of the walls, round the after end and along the front to x 9.62. Air for the lamps behind the glass is likely; no source says so.', g => at(g, () => {
    const D = CASE.back - CASE.y; grille(g, -CASE.b + .20, -CASE.a + .066, D); g.at(place(-CASE.a, D + .066, 0, -Math.PI / 2), () => grille(g, 0, D));
  }), 'baths/gym/case');
  part('charts', 'Chart of the routes and section of the ship', 'bathsMap', H1730 + '; The Shipbuilder 1911, p. 119', 'photograph', 'Drawn anew from coastlines and simple lines. They glowed from lamps behind, which are represented by lamps in the case head.', g => at(g, () => {
    const D = CASE.back - CASE.y, frame = [[.075, 0], [.075, .055], [.062, .058], [.048, .048], [.015, .053], [0, .036], [0, 0]];
    // Each frame is a door, .055 proud with a square edge: hinges along its head, a hook at the
    // forward lower corner (H1730, st0231).
    const bright = (x, z, w = .05, h = .03) => g.box([x - w / 2, D + .052, z - h / 2], [x + w / 2, D + .062, z + h / 2], {bevel: .002});
    for (const [x0, z0, x1, z1, mat, map] of [[-7.13, 1.36, -5.42, 2.40, 'bathsMap', (s, t) => [s, t]], [-9.50, 1.34, -7.68, 2.44, 'bathsBoards', (s, t) => [s, .5 + t * .5]]]) {
      g.mat(mat);
      slab(g, x0, z0, x1, z1, D - .02, {step: .2, uv: ([s, t]) => map((x1 - s) / (x1 - x0), (t - z0) / (z1 - z0))});
      g.mat('bathsGymOak');
      g.mould(frame.map(([o, u]) => [o, u + D - .005]), [[x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0]], {closed: true, up: [0, 1, 0], step: .6});
      g.loft([[x0, z0], [x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(p => [[p[0], D, p[1]], [p[0], D - .02, p[1]]]), {creaseRow: [1, 2, 3], flip: true});
      const n = x0 < -8 ? 4 : 2; g.mat('bathsNickel'); for (let i = 0; i < n; i++) bright(mix(x0, x1, n === 4 ? .08 + .28 * i : .1 + .8 * i), z1 + .05);
      rod(g, [x0 - .05, D + .064, 1.28], [x0 - .05, D + .064, 1.36], .004, 6); bright(x0 - .05, 1.28, .03, .02);
    }
  }), 'baths/gym/case');
  part('dial', 'Racing dial', 'bathsBoards', 'st0292 and st0293 (Titanic, press pictures of April 1912) for its place; ' + H1730 + ' for its size and height', 'photograph', 'In H1730, taken before that, it hung .51 m further aft and .05 higher, at 10.99 and 1.556. Figures of the outboard after quarter are read, the others follow from them.', g => at(g, () => {
    const c = [-DIAL.x, DIAL.z], R = DIAL.half, y = .062;
    slab(g, c[0] - R, c[1] - R, c[0] + R, c[1] + R, y, {step: .2, uv: ([s, t]) => [(c[0] + R - s) / (2 * R) * .5, (t - c[1] + R) / (2 * R) * .5]});
    g.mat('bathsBlack');
    for (const [u, v, p, q] of [[-R, -R, R, -R], [R, -R, R, R], [R, R, -R, R], [-R, R, -R, -R]]) g.quad([c[0] + u, 0, c[1] + v], [p - u, 0, q - v], [0, y, 0], {back: true, step: .5});
    g.mould([[.006, -.06], [.006, .003], [0, .003], [0, 0]].map(([o, u]) => [o, u + y]), [[c[0] - R, 0, c[1] - R], [c[0] - R, 0, c[1] + R], [c[0] + R, 0, c[1] + R], [c[0] + R, 0, c[1] - R]], {closed: true, up: [0, 1, 0]});
    // Small pale plate in the lower after corner. The hands and their cords belong to the cycles
    // that turn them: props/gym-cycles.mjs.
    g.mat('bathsNickel'); g.box([c[0] + R - .10, y, c[1] - R + .05], [c[0] + R - .04, y + .003, c[1] - R + .08], {});
  }));
}

// --- things that repeat -----------------------------------------------------------
function kinds(s) {
  const P = {evidence: H1730, status: 'photograph'};
  s.kind('baths/gym-lamp', {...P, material: 'china'}, g => {
    // Rose .125 wide with a smooth rim, a cup of upright leaves, a round bulb .08 wide with its pip; .165 in all.
    g.turn([[.0, -.030], [.030, -.030], [.044, -.022], [.056, -.018], [.0625, -.010], [.0625, 0]], 24);
    g.loft([[.034, -.026], [.041, -.046], [.045, -.068], [.040, -.080], [.026, -.082]].map(([r, z], k) => Array.from({length: 24}, (_, j) => { const q = j / 24 * TAU, u = r * (k > 0 && k < 4 && j % 2 ? .90 : 1); return [u * Math.cos(q), u * Math.sin(q), z + (k === 3 && j % 2 ? .006 : 0)]; })), {closeU: true, flip: true});
    g.mat('bathsBulb'); g.turn([[0, -.165], [.004, -.162], [.007, -.157], [.020, -.154], [.033, -.143], [.040, -.124], [.038, -.104], [.031, -.090], [.025, -.080]], 18);
  });
  // Double coat hook, the upper arm long and the lower short, .12 high; its plate lies on y = 0.
  s.kind('baths/gym-hook', {evidence: 'st0292, st0296, st0218 (Titanic)', status: 'photograph', material: 'bathsNickel'}, g => {
    g.box([-.012, 0, -.05], [.012, .004, .05], {bevel: .0015});
    g.tube([[0, .002, .012], [0, .030, .010], [0, .062, .030], [0, .078, .062]], .0045, 8, {caps: true}); g.tube([[0, .002, -.028], [0, .026, -.044], [0, .042, -.034], [0, .044, -.018]], .004, 8, {caps: true});
  });
  s.kind('baths/gym-column', {...P, material: 'bathsGymOak', solid: true}, g => {
    // H1730: socket 20 cm high, rings between .78 and .95 m, capital .16 m.
    const T = CEIL - .266;
    g.turn([[0, 0], [.112, 0], [.112, .195], [.106, .205], [.100, .215], [.0985, .74], [.104, .75], [.104, .775], [.099, .785], [.112, .80], [.118, .82], [.112, .84], [.103, .85], [.107, .87], [.107, .90], [.099, .915], [.0945, .95]], 36);
    const n = 18, k = 6, sect = (r, d) => Array.from({length: n * k}, (_, j) => { const q = j / (n * k) * TAU, t = (j % k) / k, u = r - d * r * .17 * Math.sin(t * Math.PI) ** .6; return [u * Math.cos(q), u * Math.sin(q)]; });
    const top = T - .165;
    g.loft([[.95, .0945, 0], [.985, .0935, 0], [1.0, .093, 1], [1.5, .089, 1], [2.0, .083, 1], [top - .045, .0785, 1], [top - .03, .0785, 0], [top, .0785, 0]].map(([z, r, d]) => sect(r, d).map(p => [...p, z])), {closeU: true, uv: (i, j) => [i * .2, j / 108]});
    g.turn([[.0785, top], [.09, top + .008], [.09, top + .02], [.08, top + .028], [.084, top + .055], [.108, top + .085], [.115, top + .105], [.10, top + .12]], 28);
    // Volutes at the four corners, with a bolster between. The carved head is stained much darker than the shaft.
    g.mat('bathsDarkWood');
    for (let i = 0; i < 4; i++) g.at(place(0, 0, top + .078, i * Math.PI / 2 + Math.PI / 4), () => {
      for (const e of [-1, 1]) g.tube(range(0, 1, 26).map(t => { const q = Math.PI / 2 + t * 4.6 * Math.PI, u = .036 * (1 - .86 * t); return [.122 + u * Math.cos(q) * -1, e * (.012 + .006 * t), u * Math.sin(q)]; }), t => .009 * (1 - .4 * t), 6);
      g.at(lie(.122, 0, 0), () => g.turn([[.030, -.016], [.030, .016]], 14));
    });
    for (let i = 0; i < 4; i++) g.at(place(0, 0, top + .085, i * Math.PI / 2), () => { g.at(lie(.095, 0, .0), () => g.turn([[0, -.05], [.022, -.05], [.017, -.02], [.017, .02], [.022, .05], [0, .05]], 10)); });
    const ab = r => Array.from({length: 32}, (_, j) => { const q = (j / 32) * TAU, c = Math.abs(Math.cos(2 * q)), u = r * (1.16 - .20 * c ** .8); return [u * Math.cos(q), u * Math.sin(q)]; });
    g.loft([[.001, top + .12], [.118, top + .12], [.122, top + .125], [.122, top + .14], [.128, top + .15], [.128, top + .166], [.001, top + .166]].map(([r, z]) => ab(r).map(p => [...p, z])), {closeU: true, creaseRow: [1, 3, 5]});
  });
}

// --- machines ------------------------------------------------------------------------
function machines(part) {
  const M = (id, name, evidence, note, draw, material = 'bathsBlack', status = 'photograph') => part(id, name, material, evidence, status, note, draw, 'baths/gym/floor');
  // One object: the cycles, their shafts and cords, and the hands of the dial, which follow them.
  M('cycles', 'Two racing cycles, with the hands of the dial', H1730 + '; st0292', 'props/gym-cycles.mjs.', g => g.put('prop/gym-cycles', RACE.x, RACE.wall, .004));
  M('bar', 'Level bar before the forward wall', 'st0292 (Titanic)', 'Seen: the black bar at 2.2, its inboard end in a black socket on a white rod that comes down from the last rib. Its other end and the second rod are out of the picture; that they hang from the same rib beside the middle casing is inferred.', g => {
    const x = RIBS.at(-1), ys = [3.42, 4.70], z = 2.19;
    rod(g, [x, ys[0] - .03, z], [x, ys[1] + .03, z], .029, 14);
    for (const y of ys) { g.mat('bathsBlack'); g.at(place(x, y, z), () => drum(g, .036, -.035, .045, 14)); g.mat('bathsGymWhite'); rod(g, [x, y, z + .04], [x, y, CEIL - .135], .013, 10); g.at(place(x, y, CEIL - .155), () => drum(g, .034, 0, .016, 14)); }
  });
  part('hooks', 'Coat hooks', 'bathsNickel', 'st0218, st0231, st0292, st0293 (Titanic)', 'photograph', 'Three on the after column, three on the forward one, one on the forward end of the case, one on the locker. Not in H1730, so put up after it. The middle column carries the weight machine and shows none. Where round the columns they sit is good to a few degrees.', g => {
    // Out of a column of radius .083 at 2.0 m.
    for (const x of [POSTS[0], POSTS[2]]) for (const q of [-.6, -1.6, 2.6]) g.put('baths/gym-hook', x + .083 * Math.cos(q), INNER + .083 * Math.sin(q), 2.0, q - Math.PI / 2);
    g.put('baths/gym-hook', CASE.b, 5.08, 1.95, -Math.PI / 2);
    g.put('baths/gym-hook', LOCKER.a, 5.04, 1.82, Math.PI / 2);
  }, 'baths/gym/floor');
  M('rowers', 'Rowing machines', H1730 + '; st0218', 'Two frames end to end, each with its pair of oars at rest.', g => {
    for (const e of [-1, 1]) g.put('prop/gym-rower', 8.64 + e * .012, 2.487, .004, e > 0 ? 0 : Math.PI);
    for (const o of OARS) { const [x, y, turn] = lying(o); g.put('prop/gym-oar', x, y, .004, turn); }
  });
  M('bench', 'Slatted bench', H1730, '', g => g.at(place(8.645, 3.775, 0), () => {
    const L = 1.83, D = .43, z = .455;
    g.mat('bathsGymOak');
    for (let i = 0; i < 7; i++) { const y = -D / 2 + .012 + i * (D - .024) / 7; g.box([-L / 2, y + .004, z], [L / 2, y + (D - .024) / 7 - .006, z + .02], {bevel: .004}); }
    g.box([-L / 2 + .03, -D / 2 + .01, z - .075], [L / 2 - .03, -D / 2 + .035, z], {bevel: .004}); g.box([-L / 2 + .03, D / 2 - .035, z - .075], [L / 2 - .03, D / 2 - .01, z], {bevel: .004});
    for (const x of [-L / 2 + .06, L / 2 - .06]) {
      for (const y of [-D / 2 + .045, D / 2 - .045]) g.at(place(x, y, 0), () => { g.box([-.026, -.026, z - .10], [.026, .026, z - .0005], {bevel: .003}); g.turn([[0, 0], [.018, 0], [.024, .02], [.016, .04], [.022, .055], [.017, .075], [.026, .10], [.026, .13], [.018, .15], [.028, .20], [.03, .26], [.02, .31], [.026, .325], [.02, z - .10]], 12); });
      g.box([x - .014, -D / 2 + .05, .10], [x + .014, D / 2 - .05, .135], {bevel: .004}); g.box([x - .02, -D / 2 + .02, z - .06], [x + .02, D / 2 - .02, z], {bevel: .003});
    }
  }));
  // One object, for the motor drives both and only parts of one object can follow one another.
  M('rides', 'Electric horse and camel with their motor', H1730 + '; st0295; Beesley, chapter II', 'props/gym-rides.mjs. Both riders face the motor between them.', g => g.put('prop/gym-rides', MOTOR.x, MOTOR.y, .004));
  M('weights', 'Weight machine', 'st0231 and st0218, Titanic', 'Not in H1730; in the later photographs of the finished ship, so aboard when she sailed.', g => g.put('prop/gym-weights', WEIGHTS.x, WEIGHTS.y, .004));
  M('bag', 'Punch ball', 'st0231, Titanic', 'Not in H1730; aboard when she sailed.', g => g.put('prop/gym-ball', 11.15, INNER, CEIL - .266));
  M('hand-wheels', 'Machine for rubbing the abdomen, with its motor', H1730 + '; H1581; Levertin 1892, J 6', 'props/gym-friction.mjs.', g => g.put('prop/gym-friction', FRICTION.x, FRICTION.y, .004));
  M('circler', 'Machine with the curved seat, and its cabinet', H1730 + '; H1581; Levertin 1892, D 3', 'props/gym-circler.mjs.', g => g.put('prop/gym-circler', CIRCLER.x, CIRCLER.y, .004));
  M('cases', 'Two round-fronted cases', H1730, 'Purpose unknown.', g => { for (const y of [2.48, 2.92]) g.at(place(.10, y, .16), () => {
    g.mat('bathsGreyIron'); for (const e of [-.14, .14]) rod(g, [.12, e, -.156], [.12, e, .01], .014); drum(g, .012, .70, .745, 10);
    const ring = [[0, -.20], [.10, -.20], ...range(-Math.PI / 2, Math.PI / 2, 12).map(q => [.10 + .13 * Math.cos(q), .20 * Math.sin(q)]), [.10, .20], [0, .20]];
    g.loft([[.97, 0], [1, .01], [1, .58], [.96, .60]].map(([k, z]) => ring.map(p => [p[0] * k, p[1] * k, z])), {creaseRow: [1, 2]});
    g.fill(ring.map(p => p.map(v => v * .96)), ([x, y]) => [x, y, .60], {step: .3});
  }); }, 'bathsGreyIron');
  M('locker', 'Locker', 'st0292, Titanic', 'After side at 12.50, front .39 from the wall, head about 2.05. Forward side good to .1.', g => g.at(place((LOCKER.a + LOCKER.b) / 2, CASE.back, 0, -Math.PI / 2), () => {
    // Frame: x out from the wall, y along it.
    g.mat('bathsGymOak'); const D = LOCKER.deep, w = (LOCKER.b - LOCKER.a) / 2, H = 1.98;
    g.box([0, -w, .06], [D, w, H + .01], {step: .3}); g.box([0, -w + .02, 0], [D - .03, w - .02, .06], {});
    // Solid cornice, one hollow and two beads. The path runs with the room on its right.
    g.mould([[0, 0], [.010, .003], [.013, .010], [.009, .017], [.014, .022], [.016, .030], [.022, .045], [.038, .060], [.040, .076], [0, .076]].map(([o, u]) => [o, u + H]), [[0, -w, 0], [D, -w, 0], [D, w, 0], [0, w, 0]], {});
    g.fill([[0, -w - .04], [D + .04, -w - .04], [D + .04, w + .04], [0, w + .04]], ([x, y]) => [x, y, H + .076], {step: .4});
    // Front: narrow panels about .22 wide, broken by a level rail at .86 to .95.
    g.at(place(D, 0, 0, -Math.PI / 2), () => { for (let i = 0; i < 3; i++) { const a = -w + .075 + i * (2 * w - .15 + .07) / 3; field(g, a, .20, a + .22, .84, 0, {w: .030}); field(g, a, .99, a + .22, H - .14, 0, {w: .030}); } g.box([-w + .03, 0, .87], [w - .03, .014, .94], {bevel: .004, skip: '-y'}); g.mat('dark'); g.box([-.002, 0, .08], [.002, .001, .86], {}); g.mat('brass'); g.at(lie(.05, .012, .905), () => drum(g, .014, -.014, .02, 10)); });
    for (const e of [-1, 1]) g.at(place(D / 2, e * w, 0, e > 0 ? 0 : Math.PI), () => { g.mat('bathsGymOak'); field(g, -D / 2 + .05, .32, D / 2 - .05, 1.84, 0, {w: .035}); });
  }), 'bathsGymOak');
  M('outboard', 'Seat of three pads and stool by the windows', H1730 + '; st0217', 'Backs and hidden sides inferred.', g => {
    // Three pads one behind another, tight over square edges, the aftmost raised; H1730.
    g.at(place(7.71, .43, .004), () => {
      g.mat('bathsHide'); for (const [a, b, z] of [[.235, .51, .46], [-.165, .215, .47], [-.51, -.185, .62]]) g.box([a, -.30, .33], [b, .30, z], {bevel: .016});
      g.mat('bathsDarkWood'); for (const x of [-.46, .46]) for (const y of [-.26, .26]) leg(g, x, y, .29); g.box([-.51, -.30, .28], [.51, .30, .33], {bevel: .006});
      // Painted rod up through the small pad; from its head a black bar runs off to the ship's side.
      g.mat('bathsGymWhite'); rod(g, [.50, .07, .30], [.50, .07, 1.48], .014, 10); g.mat('bathsBlack'); rod(g, [.50, .09, 1.45], [.50, -.35, 1.45], .013, 8);
      for (const y of [-.12, .12]) { g.mat('china'); g.at(place(.30, y, .47), () => g.turn([[0, 0], [.02, .002], [.031, .02], [.034, .036], [.028, .056], [.012, .067], [0, .068]], 14)); }
    });
    g.at(place(9.50, .52, .004), () => {
      g.mat('bathsDarkWood'); for (const x of [-.34, .34]) for (const y of [-.24, .24]) leg(g, x, y, .37);
      g.mat('bathsHide'); g.box([-.40, -.30, .36], [.40, .30, .48], {bevel: .016});
      // Round nails close along a band, seated in the hide.
      g.mat('brass'); for (const e of [-1, 1]) { for (const x of range(-.38, .38, 32)) stud(g, x, e * .30, .385); for (const y of range(-.28, .28, 24)) stud(g, e * .40, y, .385); }
    });
  }, 'bathsHide');
}
// Square tapered leg.
const leg = (g, x, y, h) => g.loft([[.022, 0], [.032, h]].map(([k, z]) => [[x + k, y - k, z], [x + k, y + k, z], [x - k, y + k, z], [x - k, y - k, z]]), {closeU: true, creaseCol: [0, 1, 2, 3]});
const stud = (g, x, y, z) => g.at(place(x, y, z), () => g.turn([[0, -.0095], [.0065, -.0065], [.0095, 0], [.0065, .0065], [0, .0095]], 8));
