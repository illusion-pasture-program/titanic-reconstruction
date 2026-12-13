// Control features: things whose place in the ship is known from a better
// source than the deck plans, and which a deck plan also draws. Marking where
// each sits on a plan shows how that plan is stretched and skewed.
//
// What makes a feature a control, and where its position comes from:
//   bulkheads   documented to the foot (British report)
//   hatches     trunk walls on the NARA profile (not the No. 4 pair, which are
//               off the centreline and not drawn there)
//   casings     the engine casing from E deck up and the boiler uptakes from
//               D deck up, whose walls are drawn on the profile. Lower down
//               the uptakes' walls slope too steeply to say where a plan cuts
//               them, and below E deck the footprints were themselves read
//               off the plans, so they prove nothing.
//   ends        where the hull's outline closes, from the hull model
//
// Each target is { id, group, type, x, y, note }:
//   type 'line'   a bulkhead: x is its place; y is the hull's half-breadth
//                 there (from the hull model, so a weaker check than x)
//   type 'rect'   a hatch or casing: x is [after wall, forward wall]; it is
//                 taken to be centred on the centreline
//   type 'point'  an end of the outline, on the centreline
//   type 'cline'  the centre line as drawn: any number of points along it,
//                 each saying only where the centre is across the ship there
// and on the profile drawing (see profileTargets): 'xline', 'xpoint', 'level',
// and 'path' (an outline: any number of points in order, each anywhere).

import { SHIP as S } from './shipDef.js';
import { halfBreadth, midshipHalfBreadth, xAft, xFwd, deckZ, hullTop, keelZ, X_STERN, X_BOW, PROFILE } from './hull.js';
import { levelZ, solids, bulkheadTop, bulkheadX, tankTopZ, funnels } from './structures.js';
import { isAcross } from './planSolve.js';
import { outlineLevel } from '../../tools/outline-evidence.mjs';

// The model's name for each plan's level.
export const PLAN_LEVEL = { lowerOrlop: 'lower orlop', boilerPlan: 'tankTop' };
const HATCHES = ['No. 1', 'No. 2', 'No. 3', 'No. 5', 'No. 6'];
const CASINGS = ['uptake 1', 'uptake 2', 'uptake 3', 'engine casing'];
const STAIRS = ['first class, forward', 'first class, aft', 'second class, forward', 'second class, aft'];
const CASING_DECKS = ['E', 'D', 'C', 'B', 'A', 'boat'];
const UPTAKE_DECKS = ['D', 'C', 'B', 'A', 'boat'];
// Decks whose plan shows the hull from end to end. B deck is the poop, the
// bridge deck and the forecastle, drawn on one line.
const FULL_DECKS = ['G', 'F', 'E', 'D', 'C', 'B'];

// The height a plan shows the hull at, at x. The orlop plan is drawn the
// whole length of the ship, boiler and engine rooms included, though the
// deck itself exists only towards the ends: between them it is taken at the
// orlop's usual depth below G deck.
const ORLOP_BELOW_G = 2.4;
export function planZ(plan, x) {
  const z = levelZ(PLAN_LEVEL[plan] ?? plan, x);
  return z === null && plan === 'orlop' ? deckZ('G', x) - ORLOP_BELOW_G : z;
}

// Straight lines: features the user adds, not ones the ship is known to have.
// A line that should run dead parallel to the centre line (on a deck plan) or
// dead level (on a profile). Marked like the centre line, with as many points
// as wanted; all that is asked is that every point be the same distance out.
// These are the ones a drawing's marks already hold, plus any just asked for.
export const STRAIGHT = /^straight line (\d+)$/;
export function straightLineTargets(marks, pending = []) {
  const ids = [...new Set([...Object.keys(marks).filter((k) => STRAIGHT.test(k)), ...pending])].sort((a, b) => Number(a.match(STRAIGHT)[1]) - Number(b.match(STRAIGHT)[1]));
  return ids.map((id) => ({ id, group: 'Straight lines', type: 'parallel', x: [0, 0], y: 0, note: 'Drag along a drawn line that you know is straight, one of two ways. Across the ship, from the port side to the starboard side: it will be made square to the centre line, with its two ends the same distance either side of it. Or along the ship: it will be made parallel to the centre line, and you can then Ctrl-click to add points wherever the drawn line bows. Where the line is, is not asked.' }));
}
export const nextStraightLine = (marks, pending = []) => `straight line ${Math.max(0, ...[...Object.keys(marks), ...pending].map((k) => Number((k.match(STRAIGHT) ?? [0, 0])[1]))) + 1}`;

// Outlines: shapes the user draws freehand on a drawing, point by point, with
// no guide from the model: the outline of a flue, or of anything else the
// model has wrong or does not have. Measured only. What each one is, is said
// in the note written beside it.
export const OUTLINE = /^outline (\d+)$/;
export function outlineTargets(marks, pending = []) {
  const ids = [...new Set([...Object.keys(marks).filter((k) => OUTLINE.test(k)), ...pending])].sort((a, b) => Number(a.match(OUTLINE)[1]) - Number(b.match(OUTLINE)[1]));
  return ids.map((id) => ({ id, group: 'Outlines', type: 'path', path: true, drawn: true, measure: true, x: [0, 0], y: 0, line: [], seed: [], note: 'Click round the shape, one point after another; it closes itself. Drag a point to move it. Ctrl-click a point removes it; Ctrl-click on the line adds one there. Say what it is in the box below.' }));
}
export const nextOutline = (marks, pending = []) => `outline ${Math.max(0, ...[...Object.keys(marks), ...pending].map((k) => Number((k.match(OUTLINE) ?? [0, 0])[1]))) + 1}`;

// Whether the model has a hull line to draw on this plan: the deck plans that
// reach the ship's side. Not the boat and A decks, which are houses standing
// inside the rail, nor a profile or section.
export const hasHullLine = (plan) => [...FULL_DECKS, 'orlop', 'lowerOrlop', 'tankTop', 'boilerPlan'].includes(plan);

// The height of the deck above a plan's deck at x (the top of its space), or
// null where the plan is not of a full deck. The plans draw the hull solid at
// this height and dashed at the floor.
export function planCeilingZ(plan, x) {
  const names = Object.keys(S.decks), i = names.indexOf(plan);
  return FULL_DECKS.includes(plan) && i >= 0 && i < names.length - 1 ? deckZ(names[i + 1], x) : null;
}

// --- The profile drawing ---
// On the profile the picture's two directions are along the ship and height
// above the keel. What is known there from a better source than the drawing:
//   the keel        a straight line at height 0 (cline: the same kind of
//                   feature as a plan's centre line, taken at its word)
//   bulkheads       documented places along the ship (xline: a line whose
//                   place along the ship is known and whose ends are not)
//   perpendiculars  and the ship's extreme ends: documented lengths (xpoint)
//   deck heights    documented amidships, where the decks have no sheer
//                   (level: points whose height is known, wherever along
//                   that stretch they are)
// Not used: hatches, casings, funnels and stairs. The model has those from
// this very drawing, so they would only agree with themselves.
// `range` limits them to the stretch of ship a detail drawing shows.
function profileTargets(range = null) {
  const all = profileTargetsWhole();
  if (!range) return all;
  const [r0, r1] = range, out = [];
  for (const t of all) {
    if (t.type === 'cline' || t.type === 'level') {
      const x = [Math.max(t.x[0], r0 + 1), Math.min(t.x[1], r1 - 1)];
      if (x[1] - x[0] > 4) out.push({ ...t, x });
    } else if (t.type === 'rect') { if (t.x[0] > r0 && t.x[1] < r1) out.push(t); } else if (t.x > r0 && t.x < r1) out.push(t);
  }
  return out;
}
// `n` points evenly spaced along a line of [x, y] points, its two ends included.
function spaced(line, n) {
  const d = [0];
  for (let i = 1; i < line.length; i++) d.push(d[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return Array.from({ length: n }, (_, k) => {
    const s = (d.at(-1) * k) / (n - 1);
    let i = 1;
    while (i < line.length - 1 && d[i] < s) i++;
    const u = d[i] === d[i - 1] ? 0 : (s - d[i - 1]) / (d[i] - d[i - 1]);
    return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * u, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * u];
  });
}
// How far a point is from a line of [x, y] points.
function offLine([x, y], line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const u = l2 ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u));
  }
  return best;
}
function profileTargetsWhole() {
  const out = [], low = S.sheer.lowAt;
  out.push({ id: 'keel line', group: 'Keel', type: 'cline', x: [12, 236], y: 0, note: 'Drag along the bottom of the keel, from as far aft to as far forward as it runs straight (it turns up at both ends: stay between the dashed marks). Then Ctrl-click to add points between, wherever the drawn keel strays from the blue line.' });
  const xp = (id, x, y, note) => out.push({ id, group: 'Ends', type: 'xpoint', x, y, note: `${note} Only where it is along the ship is used.` });
  xp('aft perpendicular', 0, 0, 'Click on the line lettered A.P., at the keel.');
  xp('forward perpendicular', S.lengthBP, 0, 'Click on the line lettered F.P., at the keel.');
  xp('aftmost point of the hull', X_STERN, hullTop(X_STERN + 0.2) - 1, 'Click on the aftmost point of the hull, at the taffrail.');
  xp('foremost point of the hull', X_BOW, hullTop(X_BOW - 0.2) - 1, 'Click on the foremost point of the stem, at its head.');
  for (const b of [...S.bulkheads].sort((p, q) => p.x - q.x)) {
    out.push({ id: `bulkhead ${b.id}`, group: 'Bulkheads', type: 'xline', x: b.x, y: [bulkheadTop(b), tankTopZ(b.x) ?? S.decks.tankTop], note: 'Drag along the bulkhead, from its top to the tank top. Only where it is along the ship, and how upright it is, are used.' });
  }
  // Deck heights are printed for amidships. The decks are flat for a long way
  // either side of their lowest point; the stretch offered is where the model's
  // sheer is under 5 cm, so the sheer (which comes from this drawing) hardly enters.
  let a = low, f = low;
  while (a > 30 && deckZ('C', a - 1) - S.decks.C < 0.05) a -= 1;
  while (f < S.lengthBP - 30 && deckZ('C', f + 1) - S.decks.C < 0.05) f += 1;
  for (const name of Object.keys(S.decks).reverse()) {
    if (name === 'tankTop') continue;
    out.push({ id: `${name === 'boat' ? 'boat' : name} deck, amidships`, group: 'Deck heights', type: 'level', x: [a, f], y: S.decks[name], level: (X) => deckZ(name, X), note: `Drag along the ${name === 'boat' ? 'boat' : name} deck line anywhere within the stretch shown, where the deck has no sheer. Ctrl-click adds more points. Only the height is used.` });
  }
  const [k, d] = [S.bulkheads.find((b) => b.id === 'K').x, S.bulkheads.find((b) => b.id === 'D').x];
  out.push({ id: 'tank top, boiler rooms', group: 'Deck heights', type: 'level', x: [k + 4, d - 2], y: S.decks.tankTop, level: () => S.decks.tankTop, note: 'Drag along the tank top (the top of the double bottom) through the boiler rooms. Ctrl-click adds more points. Only the height is used.' });

  // The two ends of the hull, as this drawing has them. These run the other
  // way from everything above: here the drawing is the better source and the
  // model is what gets adjusted, so they are measured only (`measure`) and
  // take no part in straightening the drawing. At each end there is the
  // outline (`path`: a row of handles that start on the model's line and go
  // wherever they are put) and the decks the drawing letters there, each a
  // line whose points can be put anywhere along it (`free`). The decks carry
  // the names the NARA profile gives them.
  const bx = S.bulkheads.find((b) => b.id === 'B').x, px = S.bulkheads.find((b) => b.id === 'P').x;
  const stem = [];
  for (let z = hullTop(X_BOW - 0.2); z > 0; z -= 0.25) stem.push([xFwd(z), z]);
  stem.push([xFwd(0), 0], [bx, 0]);
  const stern = [];
  for (let x = px; x > 0; x -= 0.25) stern.push([x, keelZ(x)]);
  for (let z = keelZ(0); z < S.stern.top; z += 0.25) stern.push([xAft(z), z]);
  stern.push([X_STERN, S.stern.top], [X_STERN, hullTop(X_STERN + 0.2)]);
  const ends = [
    ['Bow', 'bow', 'stem', stem, [bx, X_BOW], [['forecastle', 'B'], ['shelter', 'C'], ['saloon', 'D'], ['upper', 'E'], ['middle', 'F'], ['lower', 'G'], ['orlop', 'orlop'], ['lower orlop', 'lower orlop']],
      'the head of the stem (the foremost point of the hull), down the stem, round the forefoot and aft along the bottom of the keel as far as bulkhead B', 'from bulkhead B forward to the stem (forward of the jagged break line the decks are drawn dashed)'],
    ['Stern', 'stern', 'stern', stern, [X_STERN, px], [['poop', 'B'], ['shelter', 'C'], ['saloon', 'D'], ['upper', 'E'], ['middle', 'F'], ['lower', 'G']],
      'the bottom of the keel at bulkhead P, aft along the keel, up the sternpost, out under the counter and up to the aftmost point of the hull at the taffrail (the hull itself, not the rudder)', 'from bulkhead P aft as far as it is drawn'],
  ];
  for (const [group, end, tip, line, [x0, x1], decks, route, reach] of ends) {
    out.push({ id: `${end} outline`, group, type: 'path', path: true, measure: true, x: [x0, x1], y: 0, line, seed: spaced(line, 15), note: `Click on the drawing to lay a row of handles along the model's outline, then drag each one onto the drawn outline. They run in order from ${route}. A handle can go anywhere. Ctrl-click on the line adds a handle between the two nearest (or past the last one, to carry the line on); Ctrl-click a handle to remove it. Put more where the outline turns. It is only measured: it does not move the drawing.` });
    for (const [name, level] of decks) {
      // Where the model has this deck within the hull, over this stretch.
      const zAt = (x) => levelZ(level, x);
      let a = null, f = null;
      for (let x = x0; x <= x1; x += 0.25) { const z = zAt(x); if (z !== null && x >= xAft(z) && x <= xFwd(z)) { a ??= x; f = x; } }
      if (a === null || f - a < 2) continue;
      const lv = (X) => zAt(Math.min(f, Math.max(a, X)));
      out.push({ id: `${name} deck, at the ${end}`, group, type: 'level', free: true, measure: true, x: [a, f], y: lv((a + f) / 2), level: lv, note: `The line lettered ${name.toUpperCase()} DK. Drag along it ${reach}. Then Ctrl-click to add points between: a deck rises towards the ${tip}, so give it four or five. A point can be dragged anywhere between its neighbours. It is only measured: where you mark it is how high the deck is here.` });
    }
  }

  // Shared with the deck plans: the same features, under the same names, that
  // are control features there. Here they are measured, not believed: they
  // take no part in straightening the profile (`measure`). Once the profile
  // is straightened by the features above, where these are marked on it is
  // where they are, and that becomes their place on every deck plan
  // (src/ship/ties.js). The x given is only where the model has them now,
  // as a guide to finding them; yr is the stretch of height to box.
  const shared = (id, x, yr, what) => out.push({ id, group: 'Shared with the deck plans', type: 'rect', measure: true, x, yr, note: `${what} Where you mark it here becomes its place on the deck plans.` });
  const all = solids();
  for (const id of HATCHES) {
    const h = all.find((s) => s.kind === 'hatch' && s.id === id);
    shared(`${id} hatch`, [h.x0, h.x1], [h.z1, h.z0], 'Drag a box from one wall of the hatch trunk to the other, over as much of its height as is drawn straight.');
  }
  for (const id of CASINGS) {
    const c = S.structures.casings.find((q) => q.id === id), xm = (c.levels.at(-1)[1][0][0] + c.levels.at(-1)[1][0][1]) / 2;
    const top = c.levels.at(-1)[1][0];
    if (c.trunk) {
      shared(id, [top[0], top[1]], [deckZ('A', xm), deckZ('C', xm)], 'Drag a box between the two outer walls (the accommodation either side of the casing), from A deck down to C deck, where they stand upright.');
      shared(`${id}, casing proper`, [...c.trunk], [deckZ('boat', xm), deckZ('C', xm)], 'Drag a box between the two walls of the casing itself, inside the outer ones, from the boat deck down to C deck, where they stand upright.');
    } else shared(id, [top[0], top[1]], [deckZ('A', xm), deckZ('D', xm)], 'Drag a box between the casing\'s two walls above D deck, where it is a narrow shaft.');
  }
  // The funnels, at the foot, where each stands on its casing. A funnel leans
  // aft, so only a shallow box at the foot says where it stands; the box's
  // bottom edge is the height of the foot. They are on this drawing only: no
  // deck plan draws a funnel (the boat deck plan draws the boiler casings
  // they stand on, and nothing of the funnels themselves).
  for (const f of funnels()) {
    out.push({ id: f.id, group: 'Funnels', type: 'rect', measure: true, x: [f.x - f.a, f.x + f.a], yr: [f.z0 + 1.2, f.z0], note: 'Drag a shallow box at the very foot of the funnel: its sides on the funnel\'s after and forward edges where it meets the top of its casing, its bottom edge on that joint. Keep it about a metre high, since the funnel leans.' });
  }
  // The flues inside the boiler casings. Each boiler room's boilers are fired
  // from both ends, so a flue rises from each end of the room and they lean
  // together into one trunk under the funnel. Each leg is an outline to be
  // measured (`path`): its centre line from the smokebox up to the trunk.
  // The trunk is a box. These are not on any deck plan.
  for (const fl of S.structures.flues) {
    fl.legs.forEach((leg, k) => out.push({ id: `flue, ${fl.casing}, leg ${k + 1}`, group: 'Flues', type: 'path', path: true, measure: true, x: [Math.min(...leg.map((p) => p[0])), Math.max(...leg.map((p) => p[0]))], y: 0, line: leg, seed: spaced(leg, 5), note: `One of the ${fl.legs.length} flues of ${fl.casing}, counted from aft: leg ${k + 1}. Its handles go round its outline: down one edge from where it joins its neighbour or the trunk, across its foot at the top of the boiler, and back up the other edge. If it has none, click on the drawing to lay a few where the model has it, then drag them onto the drawn edges. Ctrl-click on the line adds a handle where an edge bends. If the drawing does not show this one, mark it "not drawn".` }));
    out.push({ id: `flue trunk, ${fl.casing}`, group: 'Flues', type: 'rect', measure: true, x: [...fl.trunk], yr: [fl.bottom + 6, fl.bottom], note: `Drag a box over the single trunk the flues of ${fl.casing} join into: its two sides, from where the flues meet up to as high as it is drawn upright.` });
  }
  // The breaks in the hull's top edge: where the poop ends, where the bridge
  // deck begins and ends, and where the forecastle begins. Measured here; on
  // the B deck plan the first and last are control features (see there).
  for (const [id, x] of [['poop, forward end', PROFILE.poopEnd], ['bridge deck, after end', PROFILE.bridgeStart], ['bridge deck, forward end', PROFILE.bridgeEnd], ['forecastle, after end', PROFILE.fcStart]]) {
    out.push({ id, group: 'Ends of the poop, bridge deck and forecastle', type: 'xline', measure: true, x, y: [deckZ('B', x) + 1, deckZ('C', x)], note: 'Drag down the step in the hull\'s top edge here, from the higher deck to the lower. Only where it is along the ship is used.' });
  }
  // The main stairways: upright wells through several decks, and the best
  // features there are in common with the boat and A deck plans.
  for (const id of STAIRS) {
    const s = all.find((q) => q.kind === 'stair' && q.id === id);
    shared(`stairway, ${id}`, [s.x0, s.x1], [s.z1, s.z0], 'Drag a box from the after end of the stairway to its forward end, over the decks it joins.');
  }
  return out;
}

// --- The midship section (The Shipbuilder, Fig. 14) ---
// A third plane: along the page is distance out from the centre line, up the
// page is height. What is known there from print, not from the drawing:
// the centre line, the ship's side 46 ft out, the keel at height 0, and the
// deck heights and the double bottom's depth, which are written on this very
// figure as dimensions. The drawn lines are held to those written figures.
// Measured on it, once it is straightened: how far out the boiler casings
// and the double bottom's knuckle are. The model has those from this figure,
// read by eye.
function sectionTargets() {
  const out = [], hb = S.beam / 2, D = S.decks;
  // One point, not a line: in section the bottom is not flat. It rises from
  // the keel towards the bilge, so only the keel itself is at height 0.
  out.push({ id: 'keel', group: 'Keel', type: 'cline', single: true, x: [0, 0], y: 0, note: 'Click once on the underside of the keel plate, on the centre line. That one point is the level everything is measured up from; the bottom rises from there towards the bilge, so there is no flat line to follow.' });
  out.push({ id: 'centre line', group: 'Sides', type: 'xline', x: 0, y: [D.boat, 0], note: 'Drag down the ship\'s centre line (the chain-dotted line at the left), over as much height as you can.' });
  out.push({ id: 'ship\'s side', group: 'Sides', type: 'xline', x: hb, y: [D.E, D.G], note: 'Drag down the outside of the side plating between the upper (E) and lower (G) decks, where the side stands upright. It is 46 ft from the centre line.' });
  // A deck rises 3 in from the side to the centre line.
  const camber = (X) => S.camber * (1 - Math.min(1, (X / hb) ** 2));
  for (const name of Object.keys(D).reverse()) {
    if (name === 'tankTop') continue;
    out.push({ id: `${name} deck`, group: 'Deck heights', type: 'level', x: [6, 12.5], y: D[name], level: (X) => D[name] + camber(X), note: `Drag along the top of the ${name} deck plating, towards the ship's side. Ctrl-click adds more points. Its height is the figure written on the drawing. Only the height is used.` });
  }
  out.push({ id: 'tank top', group: 'Deck heights', type: 'level', x: [1, 8.5], y: D.tankTop, level: () => D.tankTop, note: 'Drag along the top of the double bottom where it is level, from near the centre line outwards. It is written as 5 ft 3 in deep.' });
  const measured = (t) => out.push({ ...t, group: 'Measured here', measure: true });
  measured({ id: 'boiler casing wall, above E deck', type: 'xline', x: 3.05, y: [D.B, D.E], note: 'Drag down the boiler casing\'s side wall above the upper (E) deck. How far out it is here is how wide the deck plans should draw the casings.' });
  measured({ id: 'boiler casing wall, F to E deck', type: 'xline', x: 6.2, y: [D.E, D.F], note: 'Drag down the casing\'s wider side wall between the middle (F) and upper (E) decks.' });
  measured({ id: 'double bottom knuckle', type: 'xpoint', x: S.doubleBottom.wings.knuckle, y: D.tankTop, note: 'Click where the tank top stops being level and turns up towards the bilge.' });
  measured({ id: 'tank top at the ship\'s side', type: 'level', x: [13, 14], y: S.doubleBottom.wings.top, level: () => S.doubleBottom.wings.top, note: 'Drag a short line where the turned-up tank top meets the shell at the bilge. The inquiry report gives this as 7 ft above the keel.' });
  out.frame = { xc: 7, l: 16 };
  return out;
}

// --- The body plan (Harland & Wolff's, as reproduced by Halpern) ---
// The same plane as the midship section, but every station's section drawn
// on it at once: the after ones to the left of the centre line, the forward
// ones to the right. The picture needs no straightening (it is placed by its
// own ruled grid), so there is nothing here to believe: each station is an
// outline to be measured (`path`), from the keel up to the deck at the side.
// The model's own section there is the guide. This is where the hull's shape
// comes from, so these are the marks the hull is to be fitted to.
export const STATION_SPACING = (850 / 24) * 0.3048; // metres: 25 stations, No. 1 at the AP, No. 25 at the FP
export const BODY_STATIONS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 23.5, 24, 24.5];
function bodyPlanTargets() {
  const out = [];
  for (const n of BODY_STATIONS) {
    const x = (n - 1) * STATION_SPACING, side = n < 13 ? -1 : 1, line = [[0, keelZ(x)]];
    for (let z = Math.ceil(keelZ(x) * 4) / 4 + 0.25; z <= hullTop(x); z += 0.25) line.push([side * halfBreadth(x, z), z]);
    out.push({
      id: `station ${n}`, group: n < 13 ? 'After body (left of the centre line)' : 'Fore body (right of the centre line)', type: 'path', path: true, measure: true, station: n, x: [x, x], y: 0, line, seed: spaced(line, 16),
      note: `Station ${n}, ${x.toFixed(1)} m forward of the aft perpendicular. Its handles run from the keel up the section to the deck at the ship's side. If it has none yet, click on the drawing to lay a row along the model's section, then drag each one onto the drawn line; if it has, they are where a tracing program followed the line, to be checked and put right. A handle can go anywhere. Ctrl-click on the line adds a handle (put more round the bilge); Ctrl-click a handle to remove it.`,
    });
  }
  out.frame = { xc: 0, l: 16 };
  return out;
}

// What a detail drawing covers, along the ship.
const DETAIL = { boilerElev: [100, 134], boilerPlan: [100, 134] };

export function controlTargets(plan) {
  if (plan === 'profile' || plan === 'profileIII') return profileTargets();
  if (plan === 'section') return sectionTargets();
  if (plan === 'bodyPlan') return bodyPlanTargets();
  if (plan === 'boilerElev') { const t = profileTargets(DETAIL[plan]); t.frame = { xc: 117, l: 19 }; return t; }
  const level = PLAN_LEVEL[plan] ?? plan, out = [];
  if (DETAIL[plan]) out.frame = { xc: 117, l: 19 };
  const inRange = (x) => !DETAIL[plan] || (x > DETAIL[plan][0] && x < DETAIL[plan][1]);
  const zAt = (x) => levelZ(level, x);

  // The centre line as the plan draws it. Its two ends say how far the sheet
  // is off the ship's centre line and how much it is turned, which nothing
  // else on a plan pins down as directly. x is only the stretch it is drawn over.
  const reach = { lowerOrlop: [231, 246], boilerPlan: [102, 132], boat: [45, 205], A: [25, 212] }[plan] ?? [0, S.lengthBP];
  out.push({ id: 'centre line', group: 'Centre line', type: 'cline', x: reach, y: 0, note: 'Drag along the centre line as this plan draws it, from as far aft to as far forward as you can follow it. Then Ctrl-click to add points between, wherever the drawn line strays from the blue one.' });

  if (FULL_DECKS.includes(plan)) {
    // Settle x and the outline's height together: the ends rake.
    let a = 0, f = S.lengthBP;
    for (let k = 0; k < 6; k++) { a = xAft(outlineLevel(plan, a)); f = xFwd(outlineLevel(plan, f)); }
    out.push({ id: 'after end of the outline', group: 'Ends', type: 'point', x: a, y: 0, note: 'Where the hull outline closes at the stern, on the centreline.' });
    out.push({ id: 'stem', group: 'Ends', type: 'point', x: f, y: 0, note: 'The foremost point of the outline, on the centreline.' });
  }

  for (const b of [...S.bulkheads].sort((p, q) => p.x - q.x)) {
    const z = planZ(plan, b.x);
    if (z === null || z > bulkheadTop(b) + 0.1 || !inRange(b.x)) continue; // the plan does not reach here, or the bulkhead stops below it
    // How wide the hull is at a bulkhead is only known for certain where the
    // ship is at her full, documented beam. Towards the ends it comes from
    // the hull model, which is itself fitted to these plans: there the
    // breadth is only a guide for finding the line, and is not used to solve
    // the plan (yKnown false).
    // (A stepped bulkhead stands at a different place from F deck up: a plan
    // of a deck at or above its step shows the upper part.)
    const y = halfBreadth(b.x, z), x = bulkheadX(b, z);
    out.push({ id: `bulkhead ${b.id}`, group: 'Bulkheads', type: 'line', x, y, yKnown: !DETAIL[plan] && y >= 0.985 * midshipHalfBreadth(z), note: `Drag from where it meets the port side to where it meets the starboard side.${x !== b.x ? ` This bulkhead is stepped: on this deck it stands ${Math.abs(x - b.x).toFixed(2)} m ${x < b.x ? 'aft' : 'forward'} of where it is lower down.` : ''}` });
  }

  // What stands on or passes through this deck. A casing stage that ends at
  // this deck belongs to the deck below: only the one that starts here counts.
  const here = solids().filter((s) => {
    const z = zAt((s.x0 + s.x1) / 2);
    return z !== null && z > s.z0 - 0.05 && z < s.z1 + (s.kind === 'casing' ? -0.05 : 0.05);
  });
  for (const id of HATCHES) {
    const h = here.find((s) => s.kind === 'hatch' && s.id === id);
    // (`sized`: its breadth is known, the median of what every plan draws, so
    // a plan that draws it wider or narrower is put right: planSolve.js.)
    if (h) out.push({ id: `${id} hatch`, group: 'Hatches', type: 'rect', x: [h.x0, h.x1], y: h.y1, sized: true, note: 'Drag a box over the hatch opening, wall to wall.' });
  }
  // The main stairways, on every deck they pass through. A plan draws the
  // stairwell and the profile draws the flights, which need not end at the
  // same places, so these are given less say than a hatch or a casing.
  if (!DETAIL[plan]) {
    for (const id of STAIRS) {
      const s = here.find((q) => q.kind === 'stair' && q.id === id);
      if (s) out.push({ id: `stairway, ${id}`, group: 'Stairways', type: 'rect', x: [s.x0, s.x1], y: s.y1, soft: true, note: 'Drag a box over the stairway on this deck, from its after end to its forward end.' });
    }
  }
  if (CASING_DECKS.includes(plan)) {
    for (const id of CASINGS) {
      const c = S.structures.casings.find((k) => k.id === id), uptake = Boolean(c.trunk);
      // A boiler uptake's walls splay out below C deck: by E deck they slope
      // steeply, so where a plan cuts them depends on the height it is drawn
      // at. They are used only where they stand upright or nearly so.
      if (uptake && !UPTAKE_DECKS.includes(plan)) continue;
      const parts = here.filter((s) => s.kind === 'casing' && s.id === id);
      if (!parts.length) continue;
      const x0 = Math.min(...parts.map((p) => p.x0)), x1 = Math.max(...parts.map((p) => p.x1)), y = Math.max(...parts.map((p) => p.y1));
      const sloping = uptake && plan === 'D';
      out.push({
        // (`sized`: upright here, so one breadth on every deck, the median of
        // what the plans draw; a plan that draws it otherwise is put right.
        // Not the engine casing on E deck, where it is the wide opening below.)
        id, group: 'Casings', type: 'rect', x: [x0, x1], y, soft: sloping, sized: uptake || plan !== 'E',
        note: uptake
          ? `Drag a box over the whole block: the boiler casing together with the V, FAN and TR compartments at both its ends.${sloping ? ' Its walls have begun to slope out here, so it is given less say than the others.' : ''}`
          : 'Drag a box over the whole casing on this deck, wall to wall.',
      });
      // Where the walls are upright the casing proper, between its fan
      // trunks, is drawn too, and is measured on the profile in its own right.
      if (uptake && plan !== 'D') out.push({ id: `${id}, casing proper`, group: 'Casings', type: 'rect', x: [...c.trunk], y, note: 'Drag a box over the inner rectangle only: the boiler casing itself, between the V, FAN and TR compartments at its ends.' });
    }
  }
  // The hull's outline as this plan draws it. Each line is a row of handles
  // that start on the model's line and are pulled in or out to the drawn one.
  // A plan draws the hull dashed where it meets this deck's floor and solid
  // somewhere higher up, so the two are kept apart. Port and starboard are
  // not: the hull is symmetrical.
  //   - The dashed line is at a known height, and the hull's breadth at that
  //     height is known from the builders' body plan (src/ship/hull.js), a
  //     better source than any deck plan. So on the full deck plans it is a
  //     control feature: it holds the plan's breadth to the hull's, which
  //     nothing else on a plan can do away from the middle body. (The hull
  //     was once fitted to these lines; the tools that still compare the two
  //     leave this control out, so the comparison is not of a thing with
  //     itself: tools/hull-marks.mjs.)
  //   - The solid outline is at no fixed height, and the lines on the plans
  //     below G deck are at levels the hull is less sure of: those are
  //     measured only (`measure`) and take no part in straightening the plan.
  if (hasHullLine(plan) && !DETAIL[plan]) {
    const lines = [['dashed', (x) => planZ(plan, x), 'the plan\'s dashed line: the hull where it meets this deck\'s floor'], ['solid', (x) => planCeilingZ(plan, x), 'the plan\'s solid outline: the hull higher up, drawn here at the height of the deck above']];
    for (const [kind, zOf, what] of lines) {
      const control = kind === 'dashed' && FULL_DECKS.includes(plan);
      const hb = (x) => { const z = zOf(x); return z === null || z === undefined ? 0 : Math.max(0, halfBreadth(x, z)); };
      let a = null, f = null;
      for (let x = X_STERN - 1; x <= X_BOW + 1; x += 0.25) if (hb(x) > 0.3) { a ??= x; f = x; }
      if (a === null || f - a < 10) continue;
      // One line for both sides: the hull is the same to port and to
      // starboard, so each handle is a half-breadth and shows on both sides.
      out.push({ id: `hull, ${kind} line`, group: 'Hull', type: 'level', hull: true, measure: !control, x: [a, f], y: hb((a + f) / 2), level: hb, note: `Click on the plan to lay a row of handles along the model's hull line, then drag each one onto ${what}. A handle can go anywhere, along the ship as well as in and out, as far as the handle either side of it: put the first and last where the outline closes at the stern and the stem. The hull is kept the same on both sides: every handle shows to port and to starboard, and moving either moves both. Ctrl-click adds a handle where you need more (the ends, mostly); Ctrl-click a handle to remove it. If this plan does not draw that line, mark it "not drawn". ${control ? 'The hull\'s breadth here is known from the builders\' body plan, so the handles you have placed hold this plan\'s breadth to it: the plan is made wider or narrower along the ship until its dashed line lies on the hull (the handles that count are those along the middle of the ship, where the hull is at least 12 m out; towards the ends they are only measured, and the plan keeps the scaling it has where the counting ones stop).' : 'It is only measured: it does not move the plan.'}` });
    }
  }
  // The casings where their walls slope: on E, F and G decks a boiler uptake
  // is still one or two wide openings over the boiler rooms, narrowing as it
  // rises, and the engine and turbine casings are at their widest. The model
  // has each as a footprint at each deck (shipDef: structures.casings), and
  // these are the footprints on this deck: measured only, since what the plan
  // shows of a sloping wall is the model's to learn, not to teach.
  if (['E', 'F', 'G'].includes(plan)) {
    for (const c of S.structures.casings) {
      const boxes = c.levels.find(([deck]) => deck === plan)?.[1] ?? [];
      boxes.forEach(([a, f, hb], k) => {
        const id = boxes.length > 1 ? `${c.id}, ${k ? 'forward' : 'after'} opening` : c.id;
        if (out.some((t) => t.id === id)) return; // already a control feature on this deck
        // (A boiler uptake on E deck is already as narrow as it is above, and
        // only its ends still slope: its breadth is the trunk's, so `sized`.)
        out.push({ id, group: 'Casings where the walls slope (measured)', type: 'rect', measure: true, centred: true, sized: Boolean(c.trunk) && plan === 'E' && boxes.length === 1, x: [a, f], y: hb, note: `Drag a box over the opening this deck leaves for the ${c.id}${boxes.length > 1 ? ` (the ${k ? 'forward' : 'after'} one of its two here, one over each boiler room)` : ''}: wall to wall fore and aft, and side to side. Both its length and its breadth are taken from your box. It is only measured: it does not move the plan.` });
      });
    }
  }
  // The ends of the poop, the bridge deck and the forecastle, which the B deck
  // plan draws on one line. The poop is documented as 106 ft long and the
  // forecastle as 128 ft, measured from the ship's two ends, so where each
  // stops is known: control features, and the only ones this plan has aft of
  // the engine casing. The bridge deck is documented as 550 ft long but not
  // where it sits (the model puts it midway between the other two), so its
  // ends are measured only.
  if (plan === 'B') {
    const brk = (id, x, known, how) => out.push({ id, group: 'Ends of the poop, bridge deck and forecastle', type: 'line', x, y: halfBreadth(x, planZ('B', x)), yKnown: false, measure: !known, note: `Drag from the port side to the starboard side along ${how}. ${known ? 'Its place is documented.' : 'Only its length is documented, so this end is measured, not believed.'}` });
    brk('poop, forward end', PROFILE.poopEnd, true, 'the forward end of the poop: the front of the raised deck at the stern, where the after well deck begins');
    brk('bridge deck, after end', PROFILE.bridgeStart, false, 'the after end of the bridge deck: where the long middle deck stops, forward of the after well deck');
    brk('bridge deck, forward end', PROFILE.bridgeEnd, false, 'the forward end of the bridge deck: where it stops, aft of the forward well deck');
    brk('forecastle, after end', PROFILE.fcStart, true, 'the after end of the forecastle: the break at the back of the raised deck at the bow');
  }
  // A whole deck's plan: its hatches, casings and bulkheads are the same
  // things on every other deck's plan, and the decks are lined up on them
  // (see "Ties between the decks" in planSolve.js). Not a detail drawing.
  if (!DETAIL[plan]) out.tie = true;
  return out;
}

// How far a marked feature sits from where it should, in metres, under the
// plan's present placement. `m` is [[x, y], [x, y]] in ship metres as marked.
export function controlError(t, m) {
  // An outline: how far each handle is from the model's line (never signed).
  // (One drawn freehand has no model line to be measured from.)
  if (t.type === 'path' && !t.line.length) return { along: [], across: 0, ends: m.map(() => 0) };
  if (t.type === 'path') return { along: [], across: 0, ends: m.map((p) => offLine(p, t.line)) };
  if (t.type === 'cline' || t.type === 'level') {
    // How far each point is from the height (or centre line) it should be on.
    const ys = m.map(([x, y]) => y - (t.level ? t.level(x) : 0));
    return { along: [], across: ys.reduce((a, b) => a + b, 0) / ys.length, ends: ys };
  }
  if (t.type === 'parallel' && isAcross(m)) {
    // A straight line drawn across the ship: how far each end is fore or aft
    // of the line's middle (its lean), and how far its middle is off the centre line.
    const xm = (m[0][0] + m[1][0]) / 2;
    return { along: [m[0][0] - xm, m[1][0] - xm], across: (m[0][1] + m[1][1]) / 2, half: Math.abs(m[0][1] - m[1][1]) / 2, at: xm };
  }
  if (t.type === 'parallel') {
    // A straight line along the ship: how far each point is from the line's own mean distance out.
    const mean = m.reduce((s, p) => s + p[1], 0) / m.length, ys = m.map((p) => p[1] - mean);
    return { along: [], across: 0, ends: ys, at: mean };
  }
  if (t.type === 'xpoint') return { along: [m[0][0] - t.x], across: 0 };
  // (A measured line or point: `along` is how far it is from where the model has it.)
  if (t.type === 'xline') return { along: [m[0][0] - t.x, m[1][0] - t.x], across: 0 };
  const [[x0, y0], [x1, y1]] = m;
  if (t.type === 'point') return { along: [x0 - t.x], across: y0 };
  if (t.type === 'line') return { along: [x0 - t.x, x1 - t.x], across: (y0 + y1) / 2, breadth: Math.abs(y0 - y1) / 2 - t.y };
  return { along: [Math.min(x0, x1) - t.x[0], Math.max(x0, x1) - t.x[1]], across: (y0 + y1) / 2 };
}
