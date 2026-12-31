// The boiler casings within, the ladders in them, and the way down from the
// working passage on E deck to the plates of boiler room 6.
//
// The door on E is in the plan data. The form of the way comes from room 2 on
// Plate VI of The Shipbuilder 1911: a sloping flight over the uptake, a landing
// at F, a second flight to G and two ladders on the bunker face with a platform
// between them at 5.96. Fred Barrett speaks of an escape ladder in room 6
// (British inquiry). No plan shows how far any of it lies from the middle line.
import {place, mix} from '../core.mjs';
import {listOf} from '../networks.mjs';
import {plan, deckZ, inside, FLOORS} from '../plan.mjs';
import {sectionUnder} from '../steel.mjs';
import {LIFTS} from '../ways-plan.mjs';
import {PI, FIG, PLATE, bar, bracket, casing, deckhead, stiffeners, wells, top, tall} from './machinery-kit.mjs';
import {slope, stair, rail, level} from './machinery-floors.mjs';
import {MOUTH, mouthOf, shaftAt} from './stokehold-room.mjs';
import {FIDLEY_DOORS} from '../fidley-doors.mjs';
import {uptakesAt} from './machinery-boilers.mjs';

const E = deckZ('E', 188.5), F = deckZ('F', 192.8) + .06, G = deckZ('G', 196.6) + .06;
// Everything the way is made of, with one place for each number.
export const WAY6 = (() => {
  const y = 2.62, wide = .56, zE = plan.fidleys.find(f => f.id === 'fidley-6').door.z, high = 5.96, foot = FLOORS.stokehold;
  return {
    door: plan.fidleys.find(f => f.id === 'fidley-6').door, y, wide,
    landingE: [187.75, 1.40, 188.95, 2.96, zE], A: {foot: [192.45, y, F], head: [188.95, y, zE], risers: 12},
    landingF: [192.45, 1.95, 193.20, 2.96, F], B: {foot: [195.95, y, G], head: [193.20, y, F], risers: 11},
    slot: [193.734, 2.28, 196.05, 3.02], wallDoor: [2.22, 3.02],
    landingG: [195.95, 1.55, 197.10, 2.96, G], C: {foot: [196.72, 4.00, high], head: [196.72, 2.75, G], side: [0, 1]},
    platform: [195.90, 3.98, 197.02, 5.02, high], D: {foot: [196.20, 2.85, foot], head: [196.20, 4.03, high], side: [0, -1]}};
})();
// The slot in F for the lower flight, and the opening into the fan room over
// it. trades/openings.mjs puts both into the plan before a deck is laid.
export const WAY_CUT = {deck: 'F', name: 'machinery-way-6', kind: 'stairs', a: WAY6.slot[0], b: WAY6.slot[2], lo: WAY6.slot[1], hi: WAY6.slot[3], outline: [[WAY6.slot[0], WAY6.slot[1]], [WAY6.slot[2], WAY6.slot[1]], [WAY6.slot[2], WAY6.slot[3]], [WAY6.slot[0], WAY6.slot[3]]]};

// A side or end of a casing with ways through it, from within.
export function pierced(g, axis, at, a, b, z0, z1, holes, {mat, every, step, face}) {
  g.mat(mat); g.fill([[a, z0], [b, z0], [b, z1], [a, z1]], ([s, z]) => axis === 'y' ? [s, at, z] : [at, s, z], {holes, step, flip: axis === 'y' ? face > 0 : face < 0});
  stiffeners(g, axis, at, face, a, b, z0, z1, {every, skip: holes.map(h => [h[0] - .08, h[2] + .08])});
  // Frame of flat bar round each way through.
  g.mat('machPlate'); for (const [s0, q0, s1, q1] of holes) for (const [p0, p1, r0, r1] of [[s0 - .05, s0, q0, q1], [s1, s1 + .05, q0, q1], [s0 - .05, s1 + .05, q1, q1 + .05]]) { const n = [at - .008, at + face * .02].sort((m, k) => m - k); if (axis === 'y') g.box([p0, n[0], r0], [p1, n[1], r1], {step: .7}); else g.box([n[0], p0, r0], [n[1], p1, r1], {step: .7}); }
}

function trunks(s) {
  s.part({id: 'machinery-boiler-casings', name: 'Boiler casings within', parent: 'machinery', material: 'machPlate', evidence: `Openings of the aligned deck plans; ${PLATE('VI')}`, status: 'sister', ship: 'Olympic', note: 'Plating and stiffeners inferred. Doors stand where the plan data has them on E'}, g => {
    const decks = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
    decks.slice(0, -1).forEach((d, i) => {
      for (const w of wells(d, 103, 198)) {
        if (w[0] > 157 && w[2] < 168.1) continue; // the great staircase and the lift
        // On F deck the plan lets the opening overlap the electric bath by a
        // hand's breadth. The wall of the bath is kept.
        if (d === 'F' && w[0] < 159 && w[2] > 159.6) w[2] = 159.6;
        const x = (w[0] + w[2]) / 2, // The decks rise forward, these walls are level: their heads stay within the plate at its lower end.
          z0 = deckZ(d, x) - (d === 'G' ? .3 : .18), z1 = Math.min(top(decks[i + 1], w[0]), top(decks[i + 1], w[2])) + .08, mat = d === 'G' ? 'machSooty' : 'machPlate', every = i > 1 ? 1.8 : .9, step = i > 1 ? 1.7 : .95, six = w[2] > 190;
        const doors = d === 'E' ? FIDLEY_DOORS.filter(f => f.x > w[0] && f.x < w[2]) : [], way = six && d === 'F', hatches = LIFTS.filter(l => l.inside && l.stops[d] === '-y' && l.box[0] > w[0] && l.box[2] < w[2]).map(l => { const m = (l.box[0] + l.box[2]) / 2, z = deckZ(d, m) + l.sill; return [m - l.gate / 2, z, m + l.gate / 2, z + l.high]; }); // of a goods lift, ways-plan.mjs
        // The plating of one storey laps over that of the next, never in its plane.
        const lap = .06 + i % 2 * .008;
        // On F the end toward a fan room is open where its air shaft comes in (Plate VI for room 2, the others after it).
        // In rooms 2 and 3 the plate of the storey above hangs down before its upper edge, and is cut to the same height.
        const fan = 'FE'.includes(d) && Object.keys(MOUTH.wall).find(n => Math.min(Math.abs(MOUTH.wall[n] - w[0]), Math.abs(MOUTH.wall[n] - w[2])) < .3), fore = fan && Math.abs(MOUTH.wall[fan] - w[2]) < .3, open = fan ? [mouthOf(fan, deckZ)].map(([y0, q0, y1, q1]) => [y0, Math.max(q0, z0 + .001), y1, q1]).filter(h => h[3] > h[1]) : [];
        if (!doors.length && !way && !hatches.length && !fan) casing(g, w[0], w[2], w[1], w[3], z0, z1, {mat, every, step, inset: lap});
        else {
          const [a, b, lo, hi] = [w[0] + lap, w[2] - lap, w[1] + lap, w[3] - lap]; g.mat(mat);
          pierced(g, 'y', lo, a, b, z0, z1, hatches, {mat, every, step, face: 1}); pierced(g, 'y', hi, a, b, z0, z1, doors.map(f => [f.x - .36, f.z, f.x + .36, f.z + 2.02]), {mat, every, step, face: -1});
          pierced(g, 'x', a, lo, hi, z0, z1, fore ? [] : open, {mat, every, step, face: 1}); pierced(g, 'x', b, lo, hi, z0, z1, [...way ? [[WAY6.wallDoor[0], z0 + .001, hi - .001, F + 1.98]] : [], ...fore ? open : []], {mat, every, step, face: -1});
        }
        // Over the stokeholds the casings are lost in the dark. A black screen
        // stands for that, and keeps out the daylight from the deck above. Over
        // room 6 it lies higher, and is open where the ladder goes through.
        if (d === 'F') {
          g.mat('soot'); tall(g, w[0], w[2], z0 - 2, z0 + .7, 0);
          // Not through the air shaft: there it leaves a bay at the end where the shaft comes down.
          if (!six) { const z = Math.min(12.5, z0 + 1.35), s = fan && shaftAt(fan, z, deckZ), h = MOUTH.half, [e, v] = s ? fore ? [w[2], s[0]] : [w[0], s[1]] : [], bay = s ? fore ? [[e, -h], [v, -h], [v, h], [e, h]] : [[e, h], [v, h], [v, -h], [e, -h]] : [];
            g.fill([[w[0], w[1]], [w[2], w[1]], ...fore ? bay : [], [w[2], w[3]], [w[0], w[3]], ...fore ? [] : bay], ([x, y]) => [x, y, z], {step: 1.5, flip: true}); }
        }
        if (d === 'D' && six) { const f = plan.fidleys.find(f => f.room === 6).runs[0].x; g.mat('soot'); g.fill([[w[0] + .06, w[1] + .06], [w[2] - .06, w[1] + .06], [w[2] - .06, w[3] - .06], [w[0] + .06, w[3] - .06]], ([x, y]) => [x, y, z0 + .4], {holes: [...[f, plan.fidleys.find(q => q.room === 5).runs[0].x - .68].map(v => [v - .42, 1.30, v + .42, 2.35]), ...[5, 6].map(n => shaftAt(n, z0 + .4, deckZ)).filter(Boolean).map(([x0, x1]) => [x0, -MOUTH.half, x1, MOUTH.half]) /* the two air shafts */], step: 1.5, flip: true}); }
        const next = wells(decks[i + 1], w[0], w[2]).filter(h => !(h[0] > 157 && h[2] < 168.1)); if (d === 'G' && six) next.push(WAY6.slot);
        g.step = i > 1 ? 1.5 : .8; deckhead(g, w[0] + .06, w[2] - .06, w[1] + .06, w[3] - .06, z1, next, {mat: d === 'G' ? 'machSooty' : 'machPlate', section: sectionUnder(decks[i + 1])});
      }
    });
  });
}

// --- ladders in the casings ------------------------------------------------------------
// One ladder to a storey, stepped sideways at each landing, as the plan data
// has them. The data hangs them on the side plating with no room behind, so
// each stands .32 of a man and more inboard, with its landing round it.
export const LINE = 1.45;
// Heights of the stays that hold a ladder to the casing, between its two landings: they cross the
// landing, so the lowest is over a man's head. At fixed shares of the length the first of a short
// ladder came .98 over the landing and barred the way to it (note 68).
export const OVERHEAD = 2.15;
export const stays = (a, b) => b - a < 4 ? [a + OVERHEAD] : [a + OVERHEAD, a + OVERHEAD + (b - a - OVERHEAD) * .55];
const WALL = 2.96, SIDE = LINE - .1;
// The uptake leans over the place of some. Those stand a little aside; over
// room 2, where it fills the breadth, the first ladder stands in the passage
// of .55 left at the side, and the man on it faces aft.
// Over rooms 3 and 5 the air shaft fills the casing abaft them. The plans show the shaft,
// the ladders are carried over from other rooms: so the second stands forward of the
// first, clear of the shaft, and the third over the first, clear of the head of the second.
const tightIn = f => f.id === 'fidley-2';
const runsOf = f => { const aside = {'fidley-1': [-.3], 'fidley-3': [-.5, 1.03, -.5], 'fidley-5': [-.68, .85, -.68]}[f.id] ?? []; return f.runs.map((r, i) => ({...r, x: tightIn(f) && !i ? 117.36 : r.x + (aside[i] ?? 0)})); };
// The air shafts of the casings from a height to a metre over it, on the ground: [x0, y0, x1, y1].
const shafts = z => [...listOf('ventilation')].filter(([id]) => /^air\/duct\/(v-.*\/p|stoke-\d\/trunk)$/.test(id)).flatMap(([, {path: p, size: [l, w]}]) => { const out = []; for (let h = z; h < z + 1; h += .1) for (let i = 1; i < p.length; i++) if (h <= p[i - 1][2] && h >= p[i][2]) { const t = (h - p[i][2]) / (p[i - 1][2] - p[i][2] || 1), x = mix(p[i][0], p[i - 1][0], t), y = mix(p[i][1], p[i - 1][1], t); out.push([x - l / 2, y - w / 2, x + l / 2, y + w / 2]); } return out; });
// Every landing: its ends, its height, the ways for the ladders (`holes`) and what the uptake takes of it (`notches`):
// the grating ended .3 m within the uptake of room 2, and one stood in its side (note 70).
export const landings = () => plan.fidleys.flatMap(f => { const runs = runsOf(f), tight = tightIn(f); return f.floors.map((q, i) => {
  const below = runs[i - 1]?.x, above = runs[i]?.x, xs = [q.a, q.b, ...(above !== undefined ? [above - .5, above + .5] : [])], z = q.z + .01;
  let a = Math.min(...xs), b = Math.max(...xs); const holes = [];
  // Beside the head of the ladder that comes up, and round the man on it.
  if (below !== undefined) { const away = above !== undefined ? Math.sign(above - below) : Math.sign(f.exit - below); a = Math.min(a, below + (away > 0 ? -.32 : -.85)); b = Math.max(b, below + (away > 0 ? .85 : .32)); holes.push(tight && i === 1 ? [below - .05, 2.42, below + .74, WALL + .01] : [below - .30, LINE - .06, below + .30, 2.14]); if (tight && i === 1) a = Math.min(a, below - .75); }
  if (f.room === 6 && !i) [a, b] = [WAY6.landingE[0], WAY6.landingE[2]];
  // The grating ends where an air shaft comes down through the casing, or stands within 1 m over it.
  for (const [x0, y0, x1, y1] of shafts(z)) if (x0 < b && x1 > a && y1 > SIDE && y0 < WALL) { if (x0 + x1 < a + b) a = x1 + .03; else b = x0 - .03; }
  // The uptake takes its breadth at the grating and at a man's ankle, and .06 round it for its hoops.
  const S = .04, cells = []; for (let x = a + S / 2; x < b; x += S) for (let y = SIDE + S / 2; y < WALL; y += S) cells.push([x, y]);
  const notches = [...uptakesAt(z - .07), ...uptakesAt(z + .15)].map(ring => cells.filter(([x, y]) => inside(ring, x, y))).filter(l => l.length > 1).map(l => { const X = l.map(p => p[0]), Y = l.map(p => p[1]); return [Math.max(a, Math.min(...X) - .08), SIDE, Math.min(b, Math.max(...X) + .08), Math.max(...Y) + .08]; });
  return {id: f.id, i, z, a, b, holes, notches, plates: [[a, SIDE, b, WALL]]};
}); });
function fidleys(s) {
  const LANDINGS = landings();
  for (const f of plan.fidleys) s.part({id: `machinery-ladders-${f.id}`, name: `Ladders in the casing over boiler room ${f.room}`, parent: 'machinery-boiler-casings', material: 'machPlate', evidence: f.measured ? `${PLATE('VI')}: ladders and landings in the casings` : 'Carried over from the after casing on Plate VI', ...(f.measured ? {status: 'sister', ship: 'Olympic'} : {status: 'inferred'}), note: 'Heights and places along the ship from the plan data. How far they stand from the side is inferred: a man must be able to pass'}, g => {
    const tight = tightIn(f), runs = runsOf(f), wall = WALL;
    // Where the port side of the casing stands at a height: trunks() draws it .06
    // within the opening of each deck. On F it lies far out; there the old line holds.
    const plating = (x, z) => { const D = ['F', 'E', 'D', 'C', 'B', 'A', 'boat'], i = D.findIndex((d, k) => k < 6 && z >= deckZ(d, x) - .1 && z < deckZ(D[k + 1], x) - .1), w = i < 0 ? null : wells(D[i], x - .1, x + .1)[0]; return w && w[3] < 3.4 ? w[3] - .06 : wall; };
    f.floors.forEach((q, i) => {
      const above = runs[i]?.x, {a, b, z, holes, notches} = LANDINGS.find(L => L.id === f.id && L.i === i), first = x => Math.max(SIDE, ...notches.filter(n => x > n[0] - .03 && x < n[2] + .03).map(n => n[3])); // where the grating begins, across the ship
      level(g, [a, SIDE, b, wall], z, [...holes, ...notches]);
      // Hangers to the deck beams and a rail on the open side. Along the uptake there is none: its side stands there.
      g.mat('machPlate'); for (const x of [a + .03, b - .03]) g.box([x - .02, first(x), z - .12], [x + .02, Math.max(wall, plating(x, z)) + .005, z - .06], {step: .8});
      const gap = above !== undefined && !(tight && !i) ? [above - .26, above + .26] : [a, a], open = notches.reduce((l, n) => l.flatMap(([p, q]) => [[p, Math.min(q, n[0] - .02)], [Math.max(p, n[2] + .02), q]]), [[a + .02, Math.max(a + .03, gap[0])], [Math.min(b - .03, gap[1]), b - .02]]).filter(([p, q]) => q - p > .005); for (const [p, q] of open) rail(g, [[p, LINE - .08], [q, LINE - .08]], z);
      if (!(f.room === 6 && !i)) rail(g, [[b - .02, first(b) + .02], [b - .02, wall - .05]], z); rail(g, [[a + .02, first(a) + .02], [a + .02, wall - .05]], z);
    });
    runs.forEach((r, i) => {
      if (tight && !i) {
        slope(s, g, {id: `machinery/${f.id}/1`, foot: [r.x, 2.70, f.floors[0].z + .014], head: [r.x, 2.70, f.floors[1].z + .014], wide: .38, side: [1, 0], tread: 0, past: .9});
        g.mat('machPlate'); for (const z of stays(r.a, r.b)) { bar(g, [r.x - .02, 2.89, z], [r.x - .02, plating(r.x, z), z], .010, 5, {step: 1.2}); }
        bracket(g, r.x + 1.3, plating(r.x + 1.3, r.a + 2.25) - .003, r.a + 2.25, -PI / 2, 6); return;
      }
      slope(s, g, {id: `machinery/${f.id}/${i + 1}`, foot: [r.x, LINE, f.floors[i].z + .014], head: [r.x, LINE, f.floors[i + 1].z + .014], wide: .38, side: [0, 1], tread: 0, past: .9});
      // Stays to the casing.
      g.mat('machPlate'); for (const z of stays(r.a, r.b)) for (const q of [-1, 1]) { bar(g, [r.x + q * .2, LINE - .02, z], [r.x + q * .62, plating(r.x + q * .62, z), z], .010, 5, {step: 1.2}); }
      { const x = r.x + (i % 2 ? -.8 : .8); bracket(g, x, plating(x, r.a + 2.25) - .003, r.a + 2.25, -PI / 2, 6); }
    });
  });
}

// --- the way down to boiler room 6 ---------------------------------------------------------
function way6(s) {
  const W = WAY6;
  s.part({id: 'machinery-way-6', name: 'Way down to boiler room 6', parent: 'machinery', material: 'machPlate', evidence: `${PLATE('VI')}: door on E, sloping flight over the uptake, landing at F, flight to G and two ladders on the bunker face, drawn for room 2; door of room 6 on Plate IV`, status: 'inferred', note: 'The door is measured. The form is carried over from room 2 of Olympic to the same distance from the bunker face; places across the ship are inferred'}, g => {
    stair(g, W.A.foot, W.A.head, W.wide, W.A.risers); stair(g, W.B.foot, W.B.head, W.wide, W.B.risers);
    level(g, W.landingF.slice(0, 4), F + .004); level(g, W.landingG.slice(0, 4), G + .004, [[W.C.head[0] - .30, W.C.head[1] + .02, W.C.head[0] + .30, 3.2]]); level(g, W.platform.slice(0, 4), W.platform[4] + .004);
    const lift = p => [p[0], p[1], p[2] + .008];
    slope(s, g, {id: 'machinery/way-6/upper', foot: lift(W.C.foot), head: lift(W.C.head), wide: .41, side: W.C.side, tread: .10, rails: false, past: .9});
    slope(s, g, {id: 'machinery/way-6/lower', foot: W.D.foot, head: lift(W.D.head), wide: .41, side: W.D.side, tread: .10, rails: false, past: .9});
    // Rails: round the open sides of each landing.
    const [ax, ay, bx, by] = W.landingF; rail(g, [[ax + .02, 2.30], [ax + .02, ay + .02], [bx - .02, ay + .02], [bx - .02, 2.30]], F); void by;
    { const [x0, y0, x1, y1] = W.landingG, c = W.C.head; rail(g, [[x0 + .02, 2.30], [x0 + .02, y0 + .02], [x1 - .02, y0 + .02], [x1 - .02, c[1]]], G); rail(g, [[x0 + .06, y1 - .02], [c[0] - .32, y1 - .02], [c[0] - .32, c[1] + .04]], G); }
    { const [x0, y0, x1, y1] = W.platform; rail(g, [[x0 + .02, y0 + .30], [x0 + .02, y1 - .02], [x1 - .02, y1 - .02]], W.platform[4]); rail(g, [[W.D.head[0] + .24, y0 + .02], [W.C.foot[0] - .24, y0 + .02]], W.platform[4]); }
    // What carries it: rods from the beams of F and E, brackets on the bulkhead.
    g.mat('machPlate'); for (const [x, y] of [[W.landingG[0] + .04, W.landingG[1] + .04], [W.landingG[2] - .05, W.landingG[1] + .04], [W.landingG[0] + .04, 2.94]]) bar(g, [x, y, G], [x, y, top('F', x)], .014, 6, {step: 1}); for (const x of [W.landingF[0] + .04, W.landingF[2] - .04]) bar(g, [x, W.landingF[1] + .04, F], [x, W.landingF[1] + .04, top('E', x)], .014, 6, {step: 1});
    const z = W.platform[4]; for (const y of [W.platform[1] + .1, W.platform[3] - .1]) { g.box([W.platform[0], y - .02, z - .08], [197.36, y + .02, z - .035], {step: .6}); g.loft([[[197.36, y - .006, z - .85], [197.36, y + .006, z - .85]], [[W.platform[0] + .2, y - .006, z - .08], [W.platform[0] + .2, y + .006, z - .08]], [[W.platform[0] + .28, y - .006, z - .08], [W.platform[0] + .28, y + .006, z - .08]], [[197.36, y - .006, z - .76], [197.36, y + .006, z - .76]]].map(r => r), {closeU: false, both: true}); }
    // Rail along the slot in F, on the fan-room side.
    const [sx, sy, ex, ey] = W.slot, f = deckZ('F', 194.8); rail(g, [[sx + .08, sy - .03], [ex + .03, sy - .03], [ex + .03, ey]], f);
    for (const [a, b] of [[[sx, sy - .006, f - .12], [ex, sy, f + .09]], [[ex, sy - .006, f - .12], [ex + .006, ey, f + .09]]]) g.box(a, b, {step: .6});
    // Beside the lower flight stands the port bulkhead of the fan room. It is a
    // wall of the ship's steel, not of a cabin: riveted plates and upright angles.
    { const a = 193.76, b = 197.10, y = 3.035, z0 = f + .006, z1 = top('E', 195.4); g.mat('machWhiteSooty'); g.quad([a, y, z0], [b - a, 0, 0], [0, 0, z1 - z0], {step: .5}); for (const x of [a, b]) g.quad([x, y, z0], [0, .08, 0], [0, 0, z1 - z0], {step: 1, back: x === a}); stiffeners(g, 'y', y, -1, a, b, z0, z1, {every: .76, deep: .055}); g.box([a, y - .05, z0], [b, y, z0 + .008], {step: .7}); g.box([a, y - .008, z0], [b, y, z0 + .07], {step: .7}); }
    // Lamps at each turn.
    bracket(g, 190.9, 2.94, 15.75, -PI / 2, 5); bracket(g, 193.0, 2.94, F + 2.2, -PI / 2, 4); bracket(g, 197.36, 1.8, G + 2.05, PI, 4); bracket(g, 197.36, 4.80 /* beside the mouth of the air trunk */, W.platform[4] + 1.9, PI, 4);
  });
  // The pair on the after bunker face, drawn on Plate VI for each room. They end
  // at a landing at G; how that joined the door on E is not known.
  s.part({id: 'machinery-way-6-after', name: 'After ladders of boiler room 6', parent: 'machinery-way-6', material: 'machPlate', evidence: `${PLATE('VI')}: a second pair of ladders on the other bunker face of each room, up to G`, status: 'inferred', note: 'Mirrored from the forward pair. No way on from the landing at G is known, so none is drawn'}, g => {
    // Farther out than the forward pair by OUT: the uptake leans over the other place. The
    // upper one stands .17 farther from the bunker, with the air box and the feed pipes
    // behind it, and its head is in the strip of the well between the uptake and the casing.
    const OUT = 2.35, o = v => v + OUT, m = x => 383.744 - x, lift = p => [m(p[0]), p[1], p[2] + .008], GA = deckZ('G', 186.9) + .06;
    const Pf = W.platform.map((v, i) => i === 1 || i === 3 ? o(v) : v), moved = q => ({...q, foot: [q.foot[0], o(q.foot[1]), q.foot[2]], head: [q.head[0], o(q.head[1]), q.head[2]]}), C0 = moved(W.C), D0 = moved(W.D), D = {...D0, foot: [D0.foot[0] - .06, ...D0.foot.slice(1)], head: [D0.head[0] - .06, ...D0.head.slice(1)]}, C = {...C0, foot: [C0.foot[0] - .19, C0.foot[1] - .09, C0.foot[2]], head: [C0.head[0] - .19, C0.head[1] - .02, C0.head[2]]};
    // One steps off sideways, forward, on to a narrow landing at the casing.
    const L = [m(C.head[0]) + .30, 5.27, m(C.head[0]) + .98, 5.72];
    level(g, L, GA + .004); level(g, [m(Pf[2]), Pf[1], m(Pf[0]), Pf[3]], Pf[4] + .004);
    slope(s, g, {id: 'machinery/way-6/after-upper', foot: lift(C.foot), head: [m(C.head[0]), C.head[1], GA + .008], wide: .41, side: C.side, tread: .10, past: .5}); slope(s, g, {id: 'machinery/way-6/after-lower', foot: [m(D.foot[0]), D.foot[1], D.foot[2]], head: lift(D.head), wide: .41, side: D.side, tread: .10, past: .9});
    rail(g, [[L[2] - .02, L[3] - .02], [L[2] - .02, L[1] + .02]], GA); rail(g, [[m(Pf[0]) - .02, Pf[1] + .3], [m(Pf[0]) - .02, Pf[3] - .02], [m(Pf[2]) + .02, Pf[3] - .02]], Pf[4]);
    // Angles carry the landing from the casing. The platform stands on knees that come out
    // of the bunker under the lip of the air box.
    g.mat('machPlate'); for (const x of [L[0] + .04, L[2] - .04]) g.box([x - .02, L[1], GA - .045], [x + .02, L[3] + .005, GA - .003], {step: .6}); for (const y of [Pf[1] + .1, Pf[3] - .1]) { g.box([m(Pf[2]) + .02, y - .02, Pf[4] - .08], [m(Pf[0]), y + .02, Pf[4] - .035], {step: .6}); bar(g, [186.38, y, Pf[4] - .8], [m(Pf[0]) - .2, y, Pf[4] - .08], .018, 6); }
    bracket(g, 186.42, o(5.3), Pf[4] + 1.9, 0, 4);
  });
  void E; void place; void FIG;
}

export function ways(s) { trunks(s); fidleys(s); way6(s); }
