// The walls of her deck houses at arm's length: how their plates lie on each other, the
// half-round along the officers' house, eaves, hand rails, the lights in the foot of the
// wall and the hooks, the gymnasium's porch, the second-class entrance with its sign and
// the house round funnel 4. Role deck-walls; faults 5, 8, 9, 11, 12, 15, 16 and 24 of
// crew/briefs/close-decks-jobs.md.
//
//   lap .342 over the boat deck, officers' house                   st0403, st0286, st0288
//   lap .375 by the gymnasium, the upper plate outside             st0400
//   lap .37 at the front of A, .28 at her after end                st0339, st0374
//   none along the sides of A: smooth paint                        st0399, st0312
//   half-round .955 up, officers' house only                       st0403, st0286, st0288
//   butts only below the lap, and drawn only where one is seen     st0286, st0400
//   no rivet and no strap shows on any wall of a deck house        all of them
//
// Places were read with crew/tools/decks-read.py from the solved cameras. Where a plate
// ends that no picture shows, nothing is drawn: the makers' plating plan of the houses
// is not known. The walls themselves stay with front.mjs and cabins.mjs.
import {cross, place, sub, unit} from '../core.mjs';
import {lineOf} from '../networks.mjs';
import {finely} from './deck-a.mjs';
import {plan, deckZ, raisedAt, afterEdge, A_AFT, POOP_FRONT} from '../plan.mjs';
import {ROUNDED} from '../house-plan.mjs';
import {CORNER, EAVE} from '../side.mjs';
import {exposed, PORCH as UNDER_POOP} from '../air.mjs';
import {rounded} from '../topside.mjs';
import {sheet, half} from '../sheets.mjs';
import {words, wordWidth} from '../houses.mjs';
import {BALL} from '../props/hand-rail-ball.mjs';

const WHITE = 'store/gloss-white~1', IRON = 'store/iron-japanned~2', OUT = {region: 'out-deck-walls'}, HOUSE = plan.houses.boat;
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), z = x => deckZ('boat', x);
export const PLATE = .049, QUARTERS = {y: 6.79, x0: 165.959, x1: 194.931, rise: 2.476, eave: EAVE.out}, GYM = {y: 8.382, rise: 2.986, eave: .12};
// Heights along the officers' house were read once with the camera of compare.json, whose
// middle of the plate was wrong, and stood a tenth too high: 1.054, .375, hooks 1.76. The
// two cameras solved since, one for each side, agree within .01. The clips to port are 2.65
// apart from 188.55; to starboard 380 dots of clear wall show none.
export const LAP = {boat: .375, officers: .342, raised: .265, A: .37, aAft: .28, proud: .0075}, HALF_ROUND = {h: .955, r: .014, clip: 2.65, at: 188.55};
// Upright joints below the lap that a photograph shows: [wall y, x, source]. Those from
// st0286 are measured from the window at 188.65.
export const BUTTS = [[6.79, 189.12, 'st0286'], [-8.382, 146.14, 'st0400'], [-8.382, 148.08, 'st0400'], [-8.382, 148.33, 'st0400'], [-8.382, 151.78, 'st0400'], [-8.382, 152.58, 'st0400']];

const mirrored = (g, side, draw) => side < 0 ? draw(g) : g.at(place(0, 0, 0, 0, {mirror: true}), () => draw(g));
const less = (runs, a, b) => runs.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([m, n]) => n - m > .02));

// ------------------------------------------------- the walls that meet the weather

// Every straight wall of a deck house with weather on one side, the lengths of the plan
// joined. `off`: how far its face stands off the line of the plan; front.mjs draws the
// forward houses on the line itself. `out`: the way it looks.
export function weatherWalls(d) {
  const lines = new Map();
  for (const w of plan.houses[d].walls) {
    if (w.room === 'gym-windbreak') continue; const k = Math.abs(w.p[0] - w.q[0]) > Math.abs(w.p[1] - w.q[1]) ? 0 : 1; if (Math.abs(w.p[1 - k] - w.q[1 - k]) > .02) continue;
    const at = w.p[1 - k], a = Math.min(w.p[k], w.q[k]), b = Math.max(w.p[k], w.q[k]), m = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], open = s => { const x = m[0] + (k ? s * .25 : 0), y = m[1] + (k ? 0 : s * .25); return exposed(d, x, y) || d === 'A' && x < 53.12; };
    const free = [-1, 1].filter(open); if (free.length !== 1 || b - a < .02) continue;
    if (d === 'boat' && (k ? at > 195.5 : m[0] > 195.5)) continue; // wheelhouse and bridge: no photograph close enough
    const key = [k, free[0], Math.round(at * 40)].join(); (lines.get(key) ?? lines.set(key, []).get(key)).push({a, b, at, k, s: free[0], o: w.opening});
  }
  const out = [];
  for (const list of lines.values()) {
    list.sort((p, q) => p.a - q.a); let run;
    // The short lengths of a rounded corner lie a little inside the wall: the longest says where it is.
    let most = 0; for (const w of list) { if (!run || w.a > run.b + .03) { out.push(run = {d, k: w.k, at: w.at, s: w.s, a: w.a, b: w.b, holes: []}); most = 0; } if (w.b - w.a > most) { most = w.b - w.a; run.at = w.at; } run.b = Math.max(run.b, w.b); if (w.o && !run.holes.some(h => Math.abs(h.a - w.a) < .02)) run.holes.push({a: w.a, b: w.b, lo: w.o.type === 'door' ? 0 : w.o.sill ?? .98, hi: (w.o.type === 'door' ? 0 : w.o.sill ?? .98) + (w.o.height ?? 2.02)}); }
  }
  for (const r of out) {
    // The gymnasium and the entrance forward of it are one line in the plan, but the
    // entrance has a plinth and other plates. The porch hides where they meet.
    if (d === 'boat' && !r.k && r.a < 150 && r.b > 160) { r.b = PORCH.walls[0] - PLATE; r.holes = r.holes.filter(h => h.a < r.b); }
    const mid = (r.a + r.b) / 2, Y = Math.abs(r.k ? mid : r.at), X = r.k ? r.at : mid;
    r.front = d === 'boat' ? X > 155.6 : X > 150 && (r.k ? r.at > 199 : Math.abs(Y - 9.362) < .06); r.off = r.front ? r.at && d === 'boat' && Math.abs(Y - 8.382) < .02 && !r.k ? .02 : 0 : PLATE;
    // Where a corner is round the straight ends short of it.
    r.round = [r.a, r.b].map(v => { const p = r.k ? [r.at, v] : [v, r.at], c = corners(d).find(c => Math.hypot(c.x - p[0], c.y - p[1]) < .03); return c ? c.r : 0; });
  }
  return out;
}
// Round corners: those of house-plan.mjs, and the forward ones that front.mjs draws.
const corners = d => [...ROUNDED.filter(c => c.d === d), ...[-1, 1].flatMap(s => d === 'boat' ? [{x: QUARTERS.x1, y: s * QUARTERS.y, r: CORNER}] : d === 'A' ? [{x: 199.313, y: s * 9.362, r: CORNER}] : [])];
// The house of funnel 4 stands on the raised roof all along, though the middle of it, over
// the casing, has no floor of its own at that height.
const raised = (d, x, y) => d === 'boat' && x > 71.2 && x < 85.4 && Math.abs(y) < 3.3 ? raisedAt(d, 74, 2.5) : raisedAt(d, x, y);
const footOf = (d, x, y) => deckZ(d, x) + raised(d, x, y), lapOf = (d, x, y) => d === 'A' ? x < 60 && Math.abs(y) < 4.6 ? LAP.aAft : LAP.A : raised(d, x, y) ? LAP.raised : x > QUARTERS.x0 ? LAP.officers : LAP.boat;
// Often enough to follow the sheer of the deck.
const cuts = (a, b) => range(a, b, Math.max(1, Math.ceil((b - a) / 2)));
// The gymnasium's after corner, which the plan itself has round.
const gymCorner = () => { const r = HOUSE.roofs.find(r => r.id === 'gymnasium'), c = [r.a + .457, r.lo + .457], on = r.ring.filter(([x, y]) => x < c[0] + .01 && y < c[1] + .01); return on.map(([x, y]) => { const l = Math.hypot(x - c[0], y - c[1]) || 1; return [x + (x - c[0]) / l * PLATE, y + (y - c[1]) / l * PLATE]; }).sort((p, q) => (p[0] - p[1]) - (q[0] - q[1])); };
// Points of a wall, `u` along it, for a moulding whose outside lies on the right.
const along = (r, a, b) => { const flip = r.k ? r.s > 0 : r.s < 0, us = flip ? cuts(a, b) : cuts(a, b).reverse(); return us.map(u => r.k ? [r.at + r.s * r.off, u] : [u, r.at + r.s * r.off]); };

const LIP = [[0, -.001], [.0075, 0], [.0075, .012], [.0045, .030], [0, .055]], SHADE = [[0, -.004], [.0014, -.004], [.0014, .0005]];
const TOE = [[0, .010], [.009, .010], [.011, .014], [.009, .028], [0, .034]], GAP = [[0, -.002], [.003, -.002], [.003, .0105], [0, .0105]];
function laps(s) {
  // Forward of 120 m and abaft it: together they are longer than a part may be.
  for (const [d, end, here] of ['boat', 'A'].flatMap(d => [[d, '', x => x > 120], [d, '-aft', x => x <= 120]])) s.part({id: `deck-walls/laps-${d.toLowerCase()}${end}`, name: `Laps in the plates of the deck houses, ${d === 'boat' ? 'boat deck' : 'deck A'}`, parent: d === 'boat' ? 'deck/boat' : 'deck/A', material: WHITE, status: 'photograph', ...OUT,
    evidence: d === 'boat' ? 'st0403 and st0286 (officers), st0400 (gymnasium), st0394 (house of funnel 4), Rau, Olympic (second-class entrance)' : 'st0339 (front), st0374 (after end)',
    note: d === 'boat' ? 'On the houses of funnel 3 and of the engine skylight inferred from these. How far the upper plate stands proud is the thickness of a plate, inferred.' : 'Along the sides st0399 and st0312 show smooth paint: none there. In front it runs out before the round corners.'}, g => {
    const lip = (path) => { g.mat('white'); g.mould(LIP, path); g.mat('steelGrey'); g.mould(SHADE, path); };
    for (const r of weatherWalls(d)) {
      if (d === 'boat' && r.front && Math.abs(Math.abs(r.at) - 8.382) < .02) continue; // the entrance has its plinth: st0397
      if (d === 'A' && !(r.k && (r.front || r.at < 60))) continue;
      const mid = (r.a + r.b) / 2; if (!here(r.k ? r.at : mid)) continue; const h = r.k ? lapOf(d, r.at - .1 * r.s, mid) : lapOf(d, mid, r.at - .1 * r.s); let runs = [[r.a + r.round[0], r.b - r.round[1]]]; if (runs[0][1] - runs[0][0] < .3) continue;
      if (d === 'A' && r.front) runs = [[Math.max(runs[0][0], -8.84), Math.min(runs[0][1], 8.84)]]; // st0339
      for (const o of r.holes) if (o.lo < h + .1 && o.hi > h) runs = less(runs, o.a - .07, o.b + .07);
      for (const [a, b] of runs) lip(along(r, a, b).map(([x, y]) => [x, y, footOf(d, x - (r.k ? r.s * .2 : 0), y - (r.k ? 0 : r.s * .2)) + h]));
    }
    if (d === 'boat') for (const c of corners(d).filter(c => here(c.x))) lip(arcOf(c, c.x > 155.6 ? 0 : PLATE).map(([x, y]) => [x, y, footOf(d, c.x - Math.sign(outX(c)) * .5, c.y * .8) + h0(d, c)]));
    if (d === 'boat' && !end) lip(gymCorner().map(([x, y]) => [x, y, z(x) + LAP.boat]));
    if (d === 'boat' && !end) for (const [y, x] of BUTTS) { const k = Math.sign(y), Y = y + k * (x > 155.6 ? 0 : PLATE), top = lapOf('boat', x, y); mirrored(g, k, h => { h.mat(WHITE); h.box([x, -Math.abs(Y) - .0028, z(x) + .01], [x + .10, -Math.abs(Y) + .002, z(x) + top - .002], {}); h.mat('steelGrey'); h.box([x - .0022, -Math.abs(Y) - .0012, z(x) + .01], [x, -Math.abs(Y) + .002, z(x) + top - .002], {}); }); }
  });
  // The walls do not run straight into the planks: a pale strip .02 to .03 high, the toe of
  // the angle that holds them, and under it a black gap of up to .01.
  for (const [end, here] of [['', x => x > 120], ['-aft', x => x <= 120]]) s.part({id: `deck-walls/feet${end}`, name: 'Foot of the walls of the deck houses', parent: 'deck/boat', material: WHITE, status: 'photograph', evidence: 'st0288, st0286 (port) and st0403 (starboard), Titanic: officers’ house; st0400: dark strip at the foot of the gymnasium', note: 'On the other houses of the boat deck inferred from these.', ...OUT}, g => {
    const foot = path => { g.mat(WHITE); g.mould(TOE, path); g.mat('store/black-paint'); g.mould(GAP, path); };
    for (const r of weatherWalls('boat')) {
      if (r.front && Math.abs(Math.abs(r.at) - 8.382) < .02) continue; if (!here(r.k ? r.at : (r.a + r.b) / 2)) continue; let runs = [[r.a + r.round[0], r.b - r.round[1]]]; if (runs[0][1] - runs[0][0] < .3) continue;
      for (const o of r.holes) if (o.lo < .1) runs = less(runs, o.a - .07, o.b + .07);
      for (const [a, b] of runs) foot(along(r, a, b).map(([x, y]) => [x, y, footOf('boat', x - (r.k ? r.s * .2 : 0), y - (r.k ? 0 : r.s * .2))]));
    }
    for (const c of corners('boat').filter(c => here(c.x))) foot(arcOf(c, c.x > 155.6 ? 0 : PLATE).map(([x, y]) => [x, y, footOf('boat', c.x - Math.sign(outX(c)) * .5, c.y * .8)]));
  });
}
const outX = c => c.x === QUARTERS.x1 || c.x > 199 || c.forward ? 1 : -1, h0 = (d, c) => lapOf(d, c.x - outX(c) * .5, c.y * .8);
// The quarter circle of a corner, run so that the weather is on the right hand.
export function arcOf(c, off, n = 10) {
  const X = outX(c), Y = Math.sign(c.y), m = [c.x - X * c.r, c.y - Y * c.r], line = range(0, Math.PI / 2, n).map(t => [m[0] + X * (c.r + off) * Math.sin(t), m[1] + Y * (c.r + off) * Math.cos(t)]);
  return X * Y < 0 ? line : line.reverse();
}

// Corners that house-plan.mjs makes round. cabins.mjs stops its walls short of them.
function roundCorners(s) {
  s.part({id: 'deck-walls/corners', name: 'Round corners of the deck houses', parent: 'deck/boat', material: 'white', evidence: 'st0393 and st0394 (Titanic) for the house of funnel 4; Rau (Olympic) for it, for the second-class entrance and for the houses by the engine skylight; on A NARA’s plan, st0312 and st0399 (Titanic)', status: 'photograph', note: 'Radius on the boat deck that of the officers’ house, .30; on the last two houses there from Olympic (sister). On A .40, read in st0399.', ...OUT}, g => {
    // Each end goes .04 on over the straight wall, a hair proud of it, so that no gap shows.
    for (const c of ROUNDED) { const arc = arcOf(c, PLATE + .0012), on = (p, q) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]), X = Math.abs(p[0] - q[0]) > Math.abs(p[1] - q[1]); return X ? [p[0] + (p[0] - q[0]) / l * .04, p[1]] : [p[0], p[1] + (p[1] - q[1]) / l * .04]; }, out = [on(arc[0], arc[1]), ...arc, on(arc.at(-1), arc.at(-2))], foot = footOf(c.d, c.x - outX(c) * .5, c.y * .8), head = c.d === 'A' ? deckZ('boat', c.x) - .10 : deckZ(c.d, c.x) + HOUSE.roofs.find(r => r.id === c.roof).rise + .02; g.mat('white'); g.curved(out.map(([x, y]) => [x, y, foot - .1]), head - foot + .10, {thickness: .098, inside: 'steelWhite'}); }
  });
}

// ------------------------------------------------- half-round, eaves, rails, small things

function officers(s) {
  const {y, x0, x1, rise, eave} = QUARTERS, wall = side => weatherWalls('boat').find(r => !r.k && r.s === side && Math.abs(Math.abs(r.at) - y) < .02);
  s.part({id: 'deck-walls/half-round', name: 'Half-round along the officers’ house', parent: 'front/quarters', material: WHITE, evidence: 'st0403, st0286 and st0288 (Titanic): under side .94 over the deck, to the forward corner; to port low clips 2.65 apart', status: 'photograph', note: 'Abaft x 181 no picture shows it; it is carried on.', ...OUT}, g => {
    const {h, r, clip, at: first} = HALF_ROUND, half = range(-Math.PI / 2, Math.PI / 2, 6).map(t => [r * Math.cos(t), r * Math.sin(t)]);
    for (const side of [-1, 1]) {
      let runs = [[x0 + .03, x1 - CORNER]]; for (const o of wall(side).holes) if (o.lo < h + .05 && o.hi > h) runs = less(runs, o.a - .06, o.b + .06);
      mirrored(g, side, k => { for (const [a, b] of runs) { k.mat(WHITE); const line = [...cuts(a, b).map(x => [x, -y, z(x) + h]), ...b > x1 - CORNER - .01 ? arcOf({x: x1, y: -y, r: CORNER}, 0).slice(1).map(([X, Y]) => [X, Y, z(X) + h]) : []]; k.mould(half, line);
        // A low swelling on the bar and, .08 forward of it, a small lump under it, painted over
        // with the wall: st0288 has it only a little darker than the plate, as a shade.
        if (side > 0) for (let x = first - clip * Math.floor((first - a - .1) / clip); x < b - .15; x += clip) { k.mat(WHITE); k.box([x - .022, -y - r - .003, z(x) + h - r * .8], [x + .022, -y + .001, z(x) + h + r * .7], {bevel: .004}); k.box([x + .070, -y - .010, z(x) + h - r - .012], [x + .090, -y + .001, z(x) + h - r + .004], {bevel: .003}); } } });
    }
  });
  // Under the flat pale band of the eave (front.mjs, house; EAVE) a sharp black line and a
  // narrow hollow down to a small lip on the wall, 2.28 over the deck to starboard and 2.19
  // to 2.21 to port; 2.25 here, for the two cameras differ by that much and the house does not.
  s.part({id: 'deck-walls/officers-eave', name: 'Hollow under the eave of the officers’ house', parent: 'front/quarters-roof', material: WHITE, evidence: 'st0403 (starboard) and st0286 (port), Titanic: lip, narrow hollow in shade, black line, flat pale band', status: 'photograph', note: 'Across the front inferred.', ...OUT}, g => {
    const out = eave - .038, lo = 2.25 - rise, top = EAVE.lo - .010, cove = [[0, lo - .006], [.012, lo - .006], [.012, lo + .006], [.004, lo + .013], ...range(0, Math.PI / 2, 7).slice(1).map(t => [.004 + (out - .004) * (1 - Math.cos(t)), lo + .013 + (top - lo - .013) * Math.sin(t)]), [out, EAVE.lo + .002]], line = [[out, top], [eave + .012, top], [eave + .012, EAVE.lo + .001]];
    for (const side of [-1, 1]) mirrored(g, side, k => { const path = [[x0 + .11, -y], [x1 - CORNER, -y], ...arcOf({x: x1, y: -y, r: CORNER}, 0).slice(1), [x1, -3.10]].map(([X, Y]) => [X, Y, z(X) + rise]); k.mat(WHITE); k.mould(cove, path); k.mat('store/black-paint'); k.mould(line, path); });
  });
  s.part({id: 'deck-walls/foot-lights', name: 'Round lights and hooks on the officers’ house', parent: 'front/quarters', material: WHITE, evidence: 'st0403 (starboard: four lights open, three hooks) and st0286 to st0288 (port: one light shut, two hooks)', status: 'photograph', note: 'Only what the pictures show is drawn; what lies outside them is not known.', ...OUT}, g => {
    for (const x of FOOT_LIGHTS.starboard) g.put('prop/foot-light', x, -y, z(x) + .19, -Math.PI / 2, {with: {hand: -1, open: true}});
    for (const x of FOOT_LIGHTS.port) g.put('prop/foot-light', x, y, z(x) + .19, Math.PI / 2, {with: {hand: 1}});
    for (const w of HOOKS.starboard) { const x = w + HOOKS.on; g.put('prop/wall-hook-deck', x, -y, z(x) + HOOKS.h, -Math.PI / 2); }
    HOOKS.port.forEach((w, i) => { const x = w + HOOKS.on; g.put('prop/wall-hook-deck', x, y, z(x) + HOOKS.h, Math.PI / 2, {with: {closed: !i}}); });
  });
}
// Stations by the new cameras. A hook hangs .77 to .83 forward of the middle of a window on
// both sides, so it is given by its window; the light to port .80 forward of the after one.
export const FOOT_LIGHTS = {starboard: [180.87, 187.17, 190.0, 194.1], port: [189.45]}, HOOKS = {on: .78, h: 1.57, starboard: [186.27, 189.02, 190.98], port: [188.65, 190.35]};

// A rod with a ball at each end, on white pins. By the second-class entrance dark and in
// the gap between its two windows; from the forward one to the corner Olympic had another (Rau),
// Titanic bare plate on both sides (st0393 starboard, deck-port-large port). By the
// gymnasium bright, and only where st0400 shows one: in the two gaps abaft the lamp's window and
// beside the door. The gaps before and behind have none there, though Olympic had one in
// each (H1523). Heights 1.03 to 1.06.
export const RAIL_H = 1.047, GYM_RAILS = [148.7, 150.5, 153.7];
export function handRails() {
  const out = []; for (const [y, from, to] of [[-8.382, 141.9, 153.80], [-3.16, 59.6, 62.0], [3.16, 59.6, 62.0]]) {
    const holes = HOUSE.walls.filter(w => w.opening && Math.abs(w.p[1] - y) < .02 && Math.abs(w.q[1] - y) < .02 && Math.max(w.p[0], w.q[0]) > from && Math.min(w.p[0], w.q[0]) < to + .2).map(w => [Math.min(w.p[0], w.q[0]), Math.max(w.p[0], w.q[0])]).sort((a, b) => a[0] - b[0]);
    const ends = [...holes, [to + .02, to + .02]]; for (let i = 1; i < ends.length; i++) { const a = ends[i - 1][1] + .06, b = ends[i][0] - .06; if (b - a > .10 && (y > -8 || GYM_RAILS.some(x => x > a - .06 && x < b + .06))) out.push({y, a, b}); }
  } return out;
}
function rails(s) {
  s.part({id: 'deck-walls/hand-rails', name: 'Hand rails on the walls of the houses', parent: 'deck/boat', material: IRON, evidence: 'st0400 (Titanic) for the gymnasium, heights and lengths; H1523 (Olympic) for ball and pin; Rau, Olympic, and st0256 (Titanic) for the second-class entrance', status: 'photograph', ...OUT}, g => {
    for (const {y, a, b} of handRails()) { const k = Math.sign(y), Y = y + k * PLATE; for (const x of [a, b]) g.put('prop/hand-rail-ball', x, Y, z(x) + RAIL_H, k * Math.PI / 2, {with: {metal: y < -8}}); g.mat(y < -8 ? 'store/brass-satin' : IRON); g.tube([a, b].map(x => [x, Y + k * BALL.off, z(x) + RAIL_H]), BALL.rod, 10); }
  });
}

// ------------------------------------------------------- the gymnasium and its porch

// Roof of the porch: x from, x to, outer edge. st0400: the after edge crosses 154.05, its
// round corner lies at 9.7 off the middle line, all level with the gymnasium's own eave.
export const PORCH = {a: 154.05, b: 157.62, y: 9.70, r: .42, walls: [155.229, 157.52], wing: {in: 9.24, out: 9.49}, soffit: .130};
const cap = [[-.02, 0], [0, -.004], [.020, 0], [.024, .018], [.024, .152], [.014, .172], [-.03, .176], [-.03, .05]], dark = [[-.012, -.056], [.008, -.056], [.008, .001], [-.012, .001]], coved = [[-.071, -.148], [-.059, -.148], [-.059, -.137], [-.066, -.132], ...range(0, Math.PI / 2, 6).slice(1).map(t => [-.066 + .062 * (1 - Math.cos(t)), -.132 + .076 * Math.sin(t)])];
function gymnasium(s) {
  const roof = HOUSE.roofs.find(r => r.id === 'gymnasium'), e = GYM.eave, up = ([x, y]) => [x, y, z(x) + GYM.rise], Y = GYM.y + e, a = roof.a - e;
  const aft = [[a, roof.hi], ...rounded([[a, roof.hi], [a, -Y], [PORCH.a, -Y]], .58, 8).slice(1, -1)], porch = rounded([[PORCH.a, -Y], [PORCH.a, -PORCH.y], [PORCH.b, -PORCH.y], [PORCH.b, -Y + .10]], PORCH.r, 9);
  s.part({id: 'deck-walls/gymnasium-eave', name: 'Eave of the gymnasium', parent: 'upper/roofs', material: WHITE, evidence: 'st0400 (Titanic): lip on the wall, small cove, strong dark line, white band .17 high; H1523 (Olympic) shows the same in dark paint and with a row of studs in the cove', status: 'photograph', note: 'Colour of the dark line inferred. The studs are not to be told on Titanic and are left out.', ...OUT}, g => {
    g.mat(WHITE); g.mould(cap, [...aft, ...porch].map(up)); g.mould(coved, [...aft, [PORCH.a + .1, -Y]].map(up)); g.mat('brownTrim'); g.mould(dark, [...aft, ...porch].map(up));
  });
  s.part({id: 'deck-walls/gymnasium-porch', name: 'Porch before the gymnasium and the entrance', parent: 'deck/boat', material: WHITE, evidence: 'st0400 (Titanic) for roof, walls, board and lamp; NARA 5722336 for the two walls', status: 'photograph', note: 'The words on the board cannot be read, so it is blank.', ...OUT}, g => {
    const ring = [...porch, [PORCH.a, -Y]], line = -PORCH.soffit, W = PORCH.wing, Zt = x => z(x) + GYM.rise + line;
    g.mat('canvas'); g.fill([...ring].reverse().map(([x, y]) => [x, y]), ([x, y]) => [x, y, z(x) + GYM.rise + .06], {step: .6, flip: flat(ring) > 0});
    g.mat(WHITE); g.fill(ring, ([x, y]) => [x, y, z(x) + GYM.rise + line], {step: .6, flip: flat(ring) > 0});
    g.mould([[-.02, line - .004], [-.004, line - .004], [.002, line + .006], [.002, -.056]], porch.map(up));
    // Two flat walls across the way with a narrow bar down the outer edge of each. The
    // broad white strip in st0400, with its curved head and its foot, is no pilaster:
    // it is the sun on the after wall, between the shadows of the roof's round corner
    // and of the open door. cabins.mjs draws the plate of the after wall; the forward
    // one was missing.
    PORCH.walls.forEach((x, i) => {
      const foot = z(x), top = Zt(x) + .01; g.mat(WHITE);
      if (i) g.box([x - PLATE, -W.out + .02, foot], [x + PLATE, -8.37, top], {});
      g.box([x - PLATE - .012, -W.out, foot], [x + PLATE + .012, -W.out + .042, top], {bevel: .006});
      if (!i) { const f = x - PLATE - .012; g.box([f - .02, -W.out - .385, foot + 2.29], [f + .018, -W.out - .004, foot + 2.445], {bevel: .006}); g.mat(IRON); for (const v of [2.32, 2.415]) g.tube([[f - .008, -W.out - .03, foot + v], [f - .008, -W.out + .02, foot + v]], .009, 6); }
    });
    const x = 154.75, y = -8.92; g.put('prop/deck-ceiling-lamp', x, y, Zt(x), 0, {power: 1, scale: .6, stand: {kind: 'topside/ceiling-lamp', mount: 'ceiling', size: [.34, .34, .135], lamp: {at: [0, 0, -.17], power: 1, radius: .08}}});
  });
}
const flat = r => r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0);

// ------------------------------------------------------- the second-class entrance

// By Rau's camera: the wind screen stands across at 59.25 and reaches 4.22 from the
// middle line; the sign hangs out from its edge, .43 by .145.
export const ENTRY = {a: 56.85, screen: 59.25, edge: 4.22, y: 4.28, under: 2.66, sign: {x: 59.215, from: 4.29, wide: .43, lo: 2.155, hi: 2.30, thick: .07}};
function entrance(s) {
  s.part({id: 'deck-walls/second-porches', name: 'Porches of the second-class entrance', parent: 'deck/boat', material: WHITE, evidence: 'Rau, Olympic: roof with a great half-round lip, wind screen forward of the door with a half-round edge, down pipe and hook; st0395 shows the edge of the port roof on Titanic', status: 'sister', ship: 'Olympic', ...OUT}, g => { for (const side of [-1, 1]) mirrored(g, side, h => {
    const E = ENTRY, y0 = 3.16 + PLATE, x = E.screen, top = z(58) + E.under, R = .055, path = rounded([[E.a, -y0, top], [E.a, -E.y, top], [x + .05, -E.y, top], [x + .05, -y0, top]], .22); h.mat(WHITE);
    const ring = path.map(([X, Y]) => [X, Y]); for (const [o, flip] of [[0, false], [.062, true]]) h.fill(ring, ([X, Y]) => [X, Y, top + o], {step: .6, flip: flat(ring) > 0 ? !flip : flip});
    h.mould([[0, -.012], ...range(-Math.PI / 2, Math.PI / 2, 12).map(t => [R * Math.cos(t), .036 + R * Math.sin(t)]), [-.03, .092]], path);
    // The round lip sits on an upright plate that shows .1 below it.
    h.mould([[-.030, .01], [-.030, -.105], [-.018, -.105], [-.018, .01]], path);
    // Screen, its edge, and a half-round across it.
    h.box([x - .012, -E.edge, z(x)], [x + .012, -y0 + .02, top + .01], {}); h.box([x - .030, -E.edge, z(x)], [x + .018, -E.edge + .052, top + .01], {bevel: .005});
    h.tube([[x - .012, -E.edge + .02, z(x) + 2.24], [x - .012, -y0, z(x) + 2.24]], .010, 6);
    // A grey case with pale glass, held to the edge by a small angle at head and foot.
    const S = E.sign, f = z(x); h.mat('store/grey-paint'); h.box([S.x - S.thick / 2, -S.from - S.wide, f + S.lo], [S.x + S.thick / 2, -S.from, f + S.hi], {bevel: .004});
    for (const v of [S.lo + .012, S.hi - .020]) h.box([S.x - .006, -S.from - .01, f + v], [S.x + .030, -E.edge, f + v + .008], {}); h.tube([[S.x, -S.from - S.wide * .75, f + S.lo - .022], [S.x, -S.from - S.wide * .75, f + S.lo + .01]], .010, 8, {caps: true});
    h.mat('store/enamel-white'); for (const back of [false, true]) h.quad([S.x + (back ? 1 : -1) * (S.thick / 2 + .001), -S.from - .014, f + S.lo + .014], [0, -(S.wide - .028), 0], [0, 0, S.hi - S.lo - .028], {step: 1, back: !!back});
  });
  // Its words, read from aft on both sides of the ship, so they are not mirrored.
  const S = ENTRY.sign; for (const side of [-1, 1]) lettered(g, {x: S.x - S.thick / 2 - .002, y: side * (S.from + S.wide / 2), z: z(ENTRY.screen) + (S.lo + S.hi) / 2, out: -1, wide: S.wide - .05});
  });
  s.part({id: 'deck-walls/second-rain', name: 'Rain pipes of the porches', parent: 'deck-walls/second-porches', material: WHITE, evidence: 'Rau, Olympic: down pipe on the wind screen, a collar near its foot', status: 'sister', ship: 'Olympic', net: ['waste/decks/p/porch', 'waste/decks/s/porch'], ...OUT}, g => { g.mat(WHITE); for (const [v, k] of [['p', 1], ['s', -1]]) { const id = `waste/decks/${v}/porch`, x = ENTRY.screen - .045, y = k * (ENTRY.edge - .115), f = z(ENTRY.screen); g.tube(finely(id, 0, lineOf(id).length, .4).line, .024, 12); g.tube([[x, y, f + .13], [x, y, f + .19]], .031, 12, {caps: true}); } });
  s.part({id: 'deck-walls/second-hooks', name: 'Hooks on the wind screens', parent: 'deck/boat', material: IRON, evidence: 'Rau, Olympic', status: 'sister', ship: 'Olympic', ...OUT}, g => { for (const k of [-1, 1]) g.put('prop/wall-hook-deck', ENTRY.screen - .012, k * 3.935, z(ENTRY.screen) + 1.635, Math.PI, {with: {hand: -k, bent: true}}); });
  // Behind the half-round of the roof the canvas is turned up over an upright .1 high.
  s.part({id: 'deck-walls/second-coaming', name: 'Upright edge on the roof of the second-class entrance', parent: 'upper/roofs', material: WHITE, evidence: 'st0393 (Titanic), at its starboard fore corner; Rau (Olympic) for the whole side', status: 'photograph', note: 'Across the after end inferred.', ...OUT}, g => {
    const a = 55.876, e = .085, r = HOUSE.roofs.find(r => r.id === 'second-house'), fore = [-1, 1].map(k => arcOf(ROUNDED.find(c => c.x > 64 && c.x < 65 && Math.sign(c.y) === k), e)), ring = [[a - e, -3.16 - e], ...fore[0], ...fore[1], [a - e, 3.16 + e]];
    g.mould([[0, .05], [.004, .055], [.004, .165], [-.004, .172], [-.05, .172], [-.056, .165], [-.056, .05]], ring.map(([x, y]) => [x, y, z(x) + r.rise]), {closed: true});
  });
}

// "2nd CLASS ENTRANCE" about the point x, y, z of an upright face that looks aft (`out` -1)
// or forward (1), in the breadth `wide`.
function lettered(g, {x, y, z: f, out, wide}) {
  const size = .046, gap = .24, bits = [['2', 1, 0], ['ND', .55, .42], [' CLASS ENTRANCE', 1, 0]], W = bits.map(([t, k]) => wordWidth(t, gap) * k), all = W[0] + .2 + W[1] + W[2], k = Math.min(.98, wide / size / all); let at = -all / 2;
  g.mat(IRON); bits.forEach(([t, m, rise], i) => { const c = (at + W[i] / 2) * size * k; words(g, t, (u, v) => [[x, y + out * (c + u), f - size / 2 + rise * size + v], [out, 0, 0]], size * m, {gap, squeeze: k, weight: .22}); at += W[i] + (i ? 0 : .2); });
}

// --------------------------------------------------------- the after house of B

// st0402 by its own camera, checked on the edge of A over it (-.20 all along, as drawn):
// a round lamp hung from a bent pipe, 2.37 over B; and forward of the door a board across
// the way, its inner end on the wall, .49 by .23, from .28 to .51 under A, with a pale
// lettered plate .38 by .09 that looks forward. The letters are about .045 high. They
// cannot be read: some seven dots of the picture to a letter's height and four to its
// breadth. The word breaks do not decide it either. "2nd CLASS ENTRANCE", which hung at
// the entrance on the boat deck in the same form, is taken from there.
// Both had been placed by an earlier camera of this picture. Read again beside ours, drawn
// by the camera of today: the lamp .74 further aft, the board .82, .42 wide and .185 deep.
export const AFT_HOUSE = {y: 3.06, lamp: {x: 37.55, h: 2.37}, sign: {x: 41.08, wide: .42, top: -.27, foot: -.455, thick: .05, plate: {from: .02, wide: .35, top: -.345, foot: -.435}}};
function afterHouse(s) {
  const {y: wall, lamp: L, sign: S} = AFT_HOUSE, Y = wall + PLATE, zA = deckZ('A', S.x), P = S.plate;
  s.part({id: 'deck-walls/aft-house-lamps', name: 'Lamps on the after second-class house of B', parent: 'deck/B', material: IRON, evidence: 'st0402 (Titanic), starboard; st0257 (Titanic), port', status: 'photograph', region: 'out-lamps', net: ['p', 's'].map(v => `el/decks/${v}/after-house-lamp/lead`)}, g => {
    for (const k of [-1, 1]) { const h = deckZ('B', L.x) + L.h; g.put('prop/deck-wall-lamp', L.x, k * Y, h, k * Math.PI / 2, {with: {screen: false, pipe: true, hand: -k}}); g.lamp([L.x, k * (Y + .3), h], [1, .74, .45], 1.1, .08); }
  });
  for (const k of [-1, 1]) s.part({id: 'deck-walls/aft-house-sign-' + (k < 0 ? 's' : 'p'), name: 'Sign at the after second-class entrance on B', parent: 'deck/B', material: 'store/teak-dark', evidence: k < 0 ? 'st0402 (Titanic): place, size and form of the board' : 'st0257 (Titanic): a board by the port door; size and form as to starboard', status: 'photograph', note: 'The board is as dark as the door behind it; that it is wood is inferred. The words cannot be read in st0402: "2nd CLASS ENTRANCE" is inferred from the sign on the boat deck.', ...OUT}, g => {
    mirrored(g, k, h => {
      h.mat('store/teak-dark'); h.box([S.x - S.thick / 2, -Y - S.wide, zA + S.foot], [S.x + S.thick / 2, -Y + .002, zA + S.top], {bevel: .004});
      h.box([S.x + S.thick / 2 - .002, -Y - S.wide, zA + S.top - .012], [S.x + S.thick / 2 + .030, -Y + .002, zA + S.top], {bevel: .003});
      h.mat('store/enamel-white'); h.box([S.x + S.thick / 2 - .002, -Y - P.from - P.wide, zA + P.foot], [S.x + S.thick / 2 + .006, -Y - P.from, zA + P.top], {bevel: .002});
    });
    lettered(g, {x: S.x + S.thick / 2 + .008, y: k * (Y + P.from + P.wide / 2), z: zA + (P.top + P.foot) / 2, out: 1, wide: P.wide - .03});
  });
}

// ------------------------------------------------------- the house round funnel 4

// The frame high on the starboard wall: two of its uprights are dark, the others pale.
export const FRAME4 = {a: 74.32, b: 75.74, lo: 2.02, hi: 2.62, dark: [74.43, 75.25], pale: [74.80, 75.02, 75.50]};
function funnel4(s) {
  s.part({id: 'deck-walls/funnel-4', name: 'Fittings on the house of funnel 4', parent: 'deck/boat', material: WHITE, evidence: 'st0393 (barred frame to starboard) and st0394 (hoods over the doors, hooks on the after wall)', status: 'photograph', note: 'What lay behind the bars cannot be seen; it is drawn as a white frame on the plate. Depths inferred.', ...OUT}, g => {
    const Y = 3.057 + PLATE, F = FRAME4, m = z((F.a + F.b) / 2), Yh = -Y; g.mat(WHITE);
    for (const [a, b, c, d] of [[F.a, F.lo, F.b, F.lo + .04], [F.a, F.hi - .04, F.b, F.hi], [F.a, F.lo + .041, F.a + .04, F.hi - .041], [F.b - .04, F.lo + .041, F.b, F.hi - .041]]) g.box([a, Yh - .030, m + b], [c, Yh + .002, m + d], {bevel: .004, step: .06});
    // Uprights and bars end at the rails: with their ends inside them they had no light.
    for (const [mat, list] of [[IRON, F.dark], [WHITE, F.pale]]) { g.mat(mat); for (const x of list) g.tube(range(F.lo + .041, F.hi - .041, 6).map(h => [x, Yh - .015, m + h]), mat === IRON ? .014 : .010, 8); } g.tube([[F.a + .02, Yh - .018, m + (F.lo + F.hi) / 2], [F.b - .02, Yh - .018, m + (F.lo + F.hi) / 2]], .008, 6);
    // Small dark hood under the eave over a door: after wall, port side, and the after
    // of the two to starboard. It goes with the door, wherever that is.
    g.mat(IRON); const X = 71.314 - PLATE, H = [2.685, 2.725], mid = w => [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], doors = HOUSE.walls.filter(w => w.opening?.type === 'door').map(mid);
    for (const [x, y] of doors) { if (Math.abs(x - 71.314) < .02) g.box([X - .085, y - .125, z(X) + H[0]], [X + .002, y + .125, z(X) + H[1]], {bevel: .004}); else if (x > 71 && x < 74.5 && Math.abs(Math.abs(y) - 3.057) < .02 && (y > 0 || x < 73)) mirrored(g, Math.sign(y), k => k.box([x - .11, -Y - .085, z(x) + H[0]], [x + .11, -Y + .002, z(x) + H[1]], {bevel: .004})); }
    // Three of them, each throwing a clear shade: st0394, u 3335, 3368 and 3400.
    for (const y of HOOKS4) g.put('prop/wall-hook-deck', X, y, z(X) + 2.57, Math.PI, {with: {hand: 1, pale: true}});
  });
  // st0393: two doors to starboard, white in the white wall, each with an upright dark bar
  // .6 long at its after edge and a small dark knob beside it; the second has a louvre in its
  // head. st0394 has the one to port, alike.
  s.part({id: 'deck-walls/funnel-4-doors', name: 'Flush doors in the sides of the house of funnel 4', parent: 'deck/boat', material: WHITE, evidence: 'st0393 (starboard), st0394 (port)', status: 'photograph', note: 'Thickness, hinges and the inner face are inferred.', ...OUT}, g => {
    for (const w of sideDoors()) {
      const k = Math.sign(w.p[1]), [a, b] = [w.p[0], w.q[0]].sort((p, q) => p - q), l = b - a, H = w.opening.height, z0 = z((a + b) / 2) + raisedAt('boat', 74, 2.5), F = k * (3.057 + PLATE);
      const box = (u0, u1, o0, o1, v0, v1, more) => g.box([a + u0, Math.min(F + k * o0, F + k * o1), z0 + v0], [a + u1, Math.max(F + k * o0, F + k * o1), z0 + v1], more);
      // Hung forward, so that the hand is at the after edge.
      g.leaf([b - .004, F - k * .02, z0], [a + .004, F - k * .02, z0], 'a', () => {
        g.mat(WHITE); box(.006, l - .006, -.04, 0, .012, H - .006, {step: .6});
        g.mat('secondWhite'); box(-.022, l + .022, -.052, -.036, .004, H + .02, {step: .8});
        g.mat(IRON); box(DOOR4.edge, DOOR4.edge + .028, .030, .052, ...DOOR4.bar, {bevel: .005}); for (const v of [DOOR4.bar[0] + .05, DOOR4.bar[1] - .08]) box(DOOR4.edge + .006, DOOR4.edge + .022, 0, .034, v, v + .03, {});
        g.tube([[a + DOOR4.knob, F, z0 + .92], [a + DOOR4.knob, F + k * .05, z0 + .92]], .022, 10, {caps: true});
        if (w.opening.grille) for (let i = 0; i < 7; i++) box(l / 2 - .15, l / 2 + .15, 0, .006, 1.28 + i * .07, 1.32 + i * .07, {});
        g.mat(WHITE); for (const v of [.30, H - .30]) box(l - .05, l - .004, 0, .012, v - .04, v + .04, {bevel: .003});
      });
    }
  });
}
export const HOOKS4 = [1.74, 1.91, 2.04];
export const DOOR4 ={edge: .07, bar: [.66, 1.25], knob: .17};
export const sideDoors = () => HOUSE.walls.filter(w => w.opening?.leafed && w.opening.type === 'door' && [w.p, w.q].every(p => p[0] > 71.35 && p[0] < 74.5 && Math.abs(Math.abs(p[1]) - 3.057) < .02));

// ------------------------------------------- the after edge of A over the walls of B

// Read in st0402 on the plane y -3.25, over the deck: toe plate, joint at the deck, pale
// face to -.10, round moulding to -.20 and a black line of shade under it. The camera
// sits .15 off at the windows of this wall, so how far the edge stands out is good to
// that; the depths, read one against the other, to .02.
export const EDGE_A = {out: .19, face: .100, roll: .045};
// A line `out` from the walls, from the after end of the broad deck to port round to
// starboard, where it turns into that end as the rail does.
export function edgeLine(out) {
  const e = afterEdge(out), x = e[0][0] + 2 * A_AFT.rail - out, far = 2 * A_AFT.turn, in_ = e.slice(1, -1), y = e[0][1];
  return rounded([[x, y + far], [x, y], ...in_, [x, -y], [x, -y - far]], A_AFT.turn, A_AFT.n).slice(1, -1);
}
function afterEdgeOfA(s) {
  s.part({id: 'deck-walls/a-after-edge', name: 'Edge of A deck over the after walls of B', parent: 'deck/A', material: WHITE, evidence: 'st0402 (Titanic), starboard side of the after tongue: the deck reaches out over the wall, a pale face and a round moulding under it, corners round', status: 'photograph', note: 'Carried round the whole stepped after end and to port: inferred.', ...OUT}, g => {
    const {out, face, roll: r} = EDGE_A, top = x => deckZ('A', x), edge = edgeLine(out);
    // The plate between the wood, which ends under the middle of the rail, and the edge.
    // Every line is turned as the rail is: with square corners within, a white triangle
    // of it lay on the planks beside the round foot of the rail.
    g.mat(WHITE); sheet(g, [...edge, ...edgeLine(A_AFT.rail - .055).reverse()], {lift: ([x, y]) => [x, y, top(x) + .006], step: .9});
    const path = edge.map(([x, y]) => [x, y, top(x)]);
    g.mould([[0, .006], [0, -face], [-.03, -face]].reverse(), path);
    // Nearly black in the picture, on its lit side too, from the after end to the rail of A.
    g.mat('store/black-paint'); g.mould([...range(-Math.PI / 2, Math.PI / 2, 8).map(t => [-.03 + r * Math.cos(t), -face - r + r * Math.sin(t)])], path); g.mat(WHITE);
    g.mould([[-out + PLATE - .02, -face - 2 * r], [-.03, -face - 2 * r]], path);
  });
}

// One flat of the after entrance on C meets the edge of B in the same way: the deck ends
// on the line of the plan and the plate of the wall stood .05 outside it.
function afterEdgeOfB(s) {
  s.part({id: 'deck-walls/b-after-edge', name: 'Edge of B deck over the after entrance on C', parent: 'deck/B', material: WHITE, evidence: 'As the edge of A in st0402', status: 'inferred', ...OUT}, g => {
    // The after corners of the tongue: the outline, read every half metre, cuts them off,
    // and the corner of the wall came through. Slant and after edge go on till they meet.
    const at = plan.strips.B.find(t => t.name === 'Second-class entrance').at, [p, q, r] = [at[0], at[1], at[2]], X = p[0], Y = q[1] - (q[0] - X) * (at.at(-1)[1] - r[1]) / (at.at(-1)[0] - r[0]), top = deckZ('B', q[0]);
    g.mat(WHITE); for (const k of [-1, 1]) mirrored(g, k, h => { const ring = [[X, -p[1] + .02], [q[0] + .02, -q[1] + .02], [q[0] + .02, -q[1] - .01], [X, -Y]]; for (const [v, flip] of [[.006, false], [-.13, true]]) sheet(h, ring, {lift: ([a, b]) => [a, b, top + v], normal: () => [0, 0, flip ? -1 : 1], flip}); h.mould([[0, -.13], [0, .006]], [[X, -p[1] + .02, top], [X, -Y, top], [q[0] + .02, -q[1] - .01, top]]); });
    const x = plan.strips.B.find(t => t.name === 'Bridge deck').a; for (const k of [-1, 1]) mirrored(g, k, h => h.box([x - .10, -7.47, deckZ('B', x) - .13], [x + .012, -6.60, deckZ('B', x) + .006], {bevel: .006}));
  });
}

// ------------------------------------------------- the front of the poop, on C

// What stands in the starboard porch and before the front, from st0402 with .12 taken off
// the heights. By the owner's order of 23 December 2026: no pipe, duct or machine without its run in
// crew/runs/*.json. The fan has its runs in decks-pipes.json. The tank and the pipe with a
// round cap (`vent`) have none: no list, plan or book says what they held or served, so they
// are not drawn. `run` takes the id of the run once one is listed.
export const PORCH_GEAR = {
  run: {tank: null, fan: 'air/decks/poop/trunk', vent: null},
  tank: {x: 22.20, y: -10.40, r: .39, lo: .56, hi: 1.66, stand: {a: 21.84, b: 22.58, y0: -10.98, y1: -10.12, h: .42}},
  fan: {x: 19.70, y: -6.20, q: .87, trunk: {y0: -5.90, y1: -5.55, half: .16}},
  vent: {y: 11.95, out: .14, r: .12, lo: .87, hi: 1.28},
};
const DARK = 'store/dull-red-paint';
function poopFront(s) {
  const F = POOP_FRONT, X = F.x, zC = deckZ('C', X + .2), zB = deckZ('B', X - .2) - .02, Y = 4.34, SEEN = {evidence: 'st0402 (Titanic, 11 April 1912), starboard; st0257 (Titanic, Southampton), port', status: 'photograph', ...OUT};
  s.part({id: 'deck-walls/poop-front', name: 'Round corners, lights and porch heads of the front of the poop', parent: 'hull/white', material: 'white', ...SEEN, note: 'White above a dark foot .98 high; the walls of the porches dark from foot to head: in st0402 the wall of the house at the mouth of the porch is as dark in full light as the foot, high and low, while a white tank just inside is pale. The hue is not known; it is taken from the foot of the crane drums.'}, g => {
    for (const k of [-1, 1]) mirrored(g, k, h => {
      const c = {x: X, y: -Y, r: F.corner, forward: true}, arc = arcOf(c, 0, 10), wall = [arc[0], arc.at(-1)].find(p => Math.abs(p[1] + Y) < 1e-6), turned = arc.map(([x, y]) => [x, y, zC]);
      // On the front it is as the front, white above the foot; it turns dark on the wall of the porch.
      h.mat(DARK); h.curved(turned, F.foot); const front = arc.filter(p => p[1] > -Y + .03), rest = arc.filter(p => p[1] < -Y + .06), up = p => [p[0], p[1], zC + F.foot], n = front.length; void n;
      h.mat('white'); h.curved(front.map(up), F.head - F.foot); h.mat(DARK); h.curved(rest.map(up), F.head - F.foot);
      // From the end of the bend to where the wall of cabins.mjs begins, .05 behind the plan's line.
      h.panel([wall[0] - .14, -Y], [wall[0], -Y], zC - .1, zC + F.head);
      // Porch head: its edge, its back and the end of the plate at the ship's side.
      h.mat(DARK); h.box([X - .10, -10.66, zC + F.head], [X - .004, -(Y - F.corner), zB], {skip: '+z', step: .8});
      h.box([X - .115, -10.72, zC - .02], [X - .004, -10.65, zC + F.head], {skip: '-z'});
      // Ship's side within the porch, dark as the other walls (inferred, no picture shows it), with
      // a hole for each of its side lights; and the plate of the front carried out to it, or day
      // shows there. To port the third-class bar has the after part: there it starts at the bar's wall.
      const x0 = k > 0 ? 21.00 : UNDER_POOP.back + .04, in_ = (x, v) => half(x, v) - .13, holes = plan.ports.filter(p => p.d === 'C' && Math.sign(p.y) === k && p.x > x0 + .2 && p.x < X - .4).map(p => range(0, 2 * Math.PI, 24).slice(0, -1).map(t => [p.x + (p.rx + .05) * Math.cos(t), p.z + (p.rz + .05) * Math.sin(t)]));
      sheet(h, [[x0, deckZ('C', x0) - .02], [X - .10, zC - .02], [X - .10, zB], [x0, deckZ('B', x0) - .02]], {holes, lift: ([x, v]) => [x, -in_(x, v), v], normal: () => [0, 1, 0], step: .8, flip: true});
      for (const hole of holes) h.loft([.13, .02].map(d => hole.map(([x, v]) => [x, -(half(x, v) - d), v])), {closeU: true, both: true});
      h.loft([.60, .06].map(d => range(zC - .02, zB, 6).map(v => [X - .112, -(half(X - .1, v) - d), v])), {both: true});
      // The light: plate round it, ring, glass, three upright bars.
      const L = F.light, m = [X, -L.y, zC + L.z], ring = range(0, 2 * Math.PI, 28).slice(0, -1).map(t => [(L.r - .012) * Math.cos(t), (L.r - .012) * Math.sin(t)]), e = L.r;
      h.mat('white'); sheet(h, [[-e, -e], [e, -e], [e, e], [-e, e]], {holes: [ring], lift: ([a, b]) => [m[0], m[1] + a, m[2] + b], normal: () => [1, 0, 0]});
      h.loft([[-.07, L.r - .012], [.014, L.r - .012], [.014, L.r + .022], [0, L.r + .026]].map(([o, r]) => range(0, 2 * Math.PI, 28).slice(0, -1).map(t => [m[0] + o, m[1] + r * Math.cos(t), m[2] + r * Math.sin(t)])), {closeU: true, flip: true, both: true});
      h.mat('glass'); h.fill(ring, ([a, b]) => [m[0] - .045, m[1] + a, m[2] + b], {step: 1});
      h.mat('white'); for (const a of [-.095, 0, .095]) { const b = Math.sqrt((L.r - .012) ** 2 - a * a); h.tube([[m[0] + .004, m[1] + a, m[2] - b], [m[0] + .004, m[1] + a, m[2] + b]], .009, 6); }
      // The pipe with a round cap by the ship's side is not drawn: PORCH_GEAR.vent has no run.
    });
  });
  // Doors of the third-class entrance. In front an iron leaf that lies in the plate and is
  // painted with it: only its seams, a handle and a hinge show in st0402.
  const wall = plan.houses.C.walls.filter(w => w.room === 'c-3lobby' && w.opening?.leafed);
  s.part({id: 'deck-walls/poop-doors', name: 'Doors of the after third-class entrance', parent: 'hull/white', material: 'white', evidence: 'NARA 5722336 for place and breadth; st0402 (Titanic) for the leaf in the front', status: 'photograph', note: 'The doors to the porches and the port side are inferred.', ...OUT}, g => {
    for (const w of wall) {
      const front = Math.abs(w.p[0] - w.q[0]) < .01, [a, b] = front ? [w.p[1], w.q[1]].sort((p, q) => Math.abs(p) - Math.abs(q)) : [w.p[0], w.q[0]].sort((p, q) => p - q), k = Math.sign(w.p[1]), H = w.opening.height, z0 = front ? zC : deckZ('C', (a + b) / 2);
      // On the leaf: u from its first edge, v up, out of the wall by `o`.
      const pair = b - a > 1.15 && !front, edges = pair ? [[a, (a + b) / 2], [b, (a + b) / 2]] : [[a, b]], face = front ? X : k * Y;
      for (const [i, [p, q]] of edges.entries()) {
        const d = Math.sign(q - p), l = Math.abs(q - p), at = (u, o) => front ? [face + o, p + d * u] : [p + d * u, face + k * o], box = (u0, u1, o0, o1, v0, v1, more) => { const A = at(u0, o0), B = at(u1, o1); g.box([Math.min(A[0], B[0]), Math.min(A[1], B[1]), z0 + v0], [Math.max(A[0], B[0]), Math.max(A[1], B[1]), z0 + v1], more); };
        g.leaf([...at(.004, -.02), z0], [...at(l - .004, -.02), z0], pair ? 'ab'[i] : '', () => {
          for (const [v0, v1, m] of front ? [[.012, F.foot, DARK], [F.foot, H - .006, 'white']] : [[.012, H - .006, DARK]]) { g.mat(m); box(.006, l - .006, -.04, 0, v0, v1, {step: .8}); }
          // White towards the room, and wider than the hole behind the plate, so that no day shows round it.
          g.mat('secondWhite'); box(-.022, pair ? l - .004 : l + .022, -.052, -.036, .004, H + .02, {step: .8});
          g.mat('store/iron-cast'); box(l - .13, l - .10, 0, .035, 1.58, 1.61, {bevel: .004}); box(l - .19, l - .10, .025, .04, 1.582, 1.608, {bevel: .004}); g.mat(front ? 'white' : DARK); for (const v of [.32, 1.60]) if (v > F.foot || !front) box(.004, .05, 0, .012, v - .04, v + .04, {bevel: .003});
        });
      }
    }
  });
  poopLadders(s); porchGear(s);
}

// The two ladders to the poop. Dark strings that rise .15 over the deck at their round
// heads, dark treads with a pale nosing, a thin pale hand rail outside each string.
export function poopLadders(s) {
  const D = POOP_FRONT.ladder;
  for (const r of plan.runs.filter(r => r.drawn === 'trades/deck-walls.mjs')) s.part({id: 'deck-walls/' + r.id, name: r.title, parent: 'hull/white', material: DARK, evidence: r.id === 'poop-1' ? 'st0402 (Titanic): fourteen treads, their pitch, strings and rails; NARA 5722336 for place and breadth' : 'As to starboard; st0257 (Titanic) shows its dark strings and pale rails; NARA 5722336 for place and breadth', status: 'photograph', note: 'Pitch 37 degrees. The edges of the treads are pale in st0402; that this is teak worn bare is inferred.', ...OUT}, g => {
    const f = r.c.flights[0], y = f.start[1], w = r.width / 2, h = (f.hi - f.lo) / D.rises, X = f.finish[0], line = x => f.hi - h * (1 + (x - D.nose) / D.going), end = D.foot, low = (f.lo + .22 - f.hi + h - h * D.nose / D.going) * -D.going / h;
    const side = [[X + .01, line(X) - .22], [low, f.lo], [end, f.lo], [end, line(end) + .06], [X + .27, line(X + .27) + .06], [X + .25, f.hi + .08], [X + .22, f.hi + .13], [X + .16, f.hi + .15], [X + .10, f.hi + .15], [X + .04, f.hi + .12], [X + .01, f.hi + .06]];
    for (const k of [-1, 1]) {
      const [a, b] = [y + k * w, y + k * (w - .03)].sort((p, q) => p - q); g.mat(DARK);
      g.fill(side, ([x, z]) => [x, a, z], {step: .7}); g.fill(side, ([x, z]) => [x, b, z], {step: .7, flip: true});
      for (let i = 0; i < side.length; i++) { const p = side[i], q = side[(i + 1) % side.length]; g.quad([p[0], a, p[1]], [q[0] - p[0], 0, q[1] - p[1]], [0, b - a, 0], {step: .8, back: true}); }
      const Y = y + k * (w + .06), rail = x => line(x) + .90, R = [[X - .16, Y, f.hi + .92], [X + .10, Y, f.hi + .90], [X + .34, Y, rail(X + .34)], [end - .06, Y, rail(end - .06)]]; g.mat(WHITE);
      g.tube(R, .019, 8, {caps: true}); for (const x of [X + .20, (X + end) / 2, end - .06]) { const top = x < X + .3 ? f.hi + .80 : rail(x), foot = line(x) - .02; g.tube([[x, Y, Math.max(foot, f.lo + .12)], [x, Y, top]], .016, 6); g.tube([[x, y + k * (w - .004), Math.max(foot, f.lo + .12) + .01], [x, Y, Math.max(foot, f.lo + .12) + .01]], .016, 6); }
    }
    for (let i = 0; i < D.rises - 1; i++) { const n = D.nose + D.going * i, z = f.hi - h * (i + 1); g.mat('store/teak-dark'); g.box([Math.max(X + .004, n - D.going - .02), y - w + .028, z - .035], [n - .028, y + w - .028, z], {step: .9}); g.mat('store/teak-scrubbed'); g.box([n - .028, y - w + .028, z - .037], [n, y + w - .028, z + .002], {bevel: .003, step: .9}); }
  });
}

function porchGear(s) {
  const {tank: T, fan: N, run} = PORCH_GEAR, zt = deckZ('C', T.x), zf = deckZ('C', N.x);
  if (run.tank) s.part({id: 'deck-walls/porch-tank', name: 'Upright tank in the starboard porch', parent: 'hull/white', material: WHITE, evidence: 'st0402 (Titanic)', status: 'photograph', note: 'SIMPLE FORM, waits for its maker. A round tank .78 broad and 1.1 high on a low white casing, two legs beside it. What it held is not known; no plan draws it. To port st0257 shows none.', ...OUT}, g => {
    const S = T.stand; g.mat(WHITE); g.box([S.a, S.y0, zt - .01], [S.b, S.y1 - .22, zt + S.h], {bevel: .012, skip: '-z'});
    g.at(place(T.x, T.y, zt), () => { g.turn([[0, T.lo], [T.r - .02, T.lo], [T.r, T.lo + .02], [T.r, T.hi - .02], [T.r - .02, T.hi], [0, T.hi + .05]], 28); g.box([-.05, -.05, S.h - .01], [.05, .05, T.lo + .01], {skip: '-z'}); });
    g.box([T.x + T.r - .02, T.y - .20, zt + T.lo], [T.x + T.r + .006, T.y - .17, zt + T.hi], {bevel: .002});
    for (const x of [T.x - .2, T.x + .2]) g.tube([[x, T.y + .24, zt - .01], [x, T.y + .24, zt + T.lo + .02]], .025, 8);
  });
  if (run.fan) s.part({id: 'deck-walls/porch-fan', name: 'Electric fan in the starboard porch', parent: 'hull/white', material: WHITE, evidence: 'st0402 (Titanic): round face of the motor on its bed, arched casing behind it, trunk going up from its inboard side', status: 'photograph', note: 'Read as a Sirocco fan with its motor by the likeness to those of the boat deck (H1526, Olympic); that it draws the air of the third-class baths and lavatories under it, on D, is inferred.', net: ['air/decks/poop/fan'], ...OUT}, g => {
    g.put('prop/sirocco-fan', N.x, N.y, zf, 0, {scale: [N.q, N.q, N.q], stand: 'topside/fan', net: ['air/decks/poop/fan']});
  });
  // The trunk goes up to B and along under it to the starboard cowl of the poop.
  if (run.fan) s.part({id: 'deck-walls/porch-fan-trunk', name: 'Trunk of the fan in the starboard porch', parent: 'hull/white', material: WHITE, evidence: 'st0402 (Titanic) for the trunk up to B', status: 'photograph', note: 'Its way along under B to the cowl is inferred.', net: [run.fan], ...OUT}, g => {
    const {length, sec: {w, h}} = lineOf(run.fan), {line, sides} = finely(run.fan, 0, length, .3), at = (a, b) => line.map((p, i) => { const q = line[Math.min(i + 1, line.length - 1)], o = line[Math.max(i - 1, 0)], t = unit(sub(q, o)), n = cross(t, sides[i]); return p.map((v, k) => v + sides[i][k] * a * w / 2 + n[k] * b * h / 2); });
    g.mat(WHITE); const C = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(c => at(...c)); for (let i = 1; i < 5; i++) g.loft([C[i - 1], C[i]], {flip: true});
  });
  if (run.fan) s.part({id: 'deck-walls/porch-fan-lead', name: 'Lead of the fan in the starboard porch', parent: 'hull/white', material: IRON, evidence: 'No source; the board stands in the lobby, behind the wall', status: 'inferred', net: ['el/decks/poop-fan'], ...OUT}, g => {
    // From the line of the wall on: what lies in the lobby is not seen from here.
    const id = 'el/decks/poop-fan', L = lineOf(id), Y = -4.29, i = L.line.findIndex(p => p[1] < Y), [p, q] = [L.line[i - 1], L.line[i]], from = L.along[i - 1] + (L.along[i] - L.along[i - 1]) * (p[1] - Y) / (p[1] - q[1]);
    g.mat(IRON); g.tube(finely(id, from, L.length, .4).line, L.sec.d / 2, 8, {caps: true}); });
}

export default function deckWalls(s) {
  const step = s.step; s.step = .9;
  poopFront(s);
  roundCorners(s); laps(s); officers(s); rails(s); gymnasium(s); entrance(s); afterHouse(s); funnel4(s); afterEdgeOfA(s); afterEdgeOfB(s);
  s.step = step;
}
