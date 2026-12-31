// First-class smoking room, A deck.
//
// Plan and openings: Titanic's own aligned plan. Everything inside: Olympic,
// from The Shipbuilder 1911, Figs. 82 to 84. Fig. 82 is a drawing. Its heights
// share one horizon, but its widths are stretched 1.4 times against them, so
// widths were read with that taken out. The recovered fire wall comes out
// symmetrical to 5 cm, which the fit did not ask for.
import {place, mix} from './core.mjs';
import {readings, deckZ} from './readings.mjs';
import {plan, inset} from './plan.mjs';
import {sheet} from './sheets.mjs';
import {onWall, sash, door, cap} from './fittings.mjs';
import {beamAt, between, middle as midway, nearest as frameAt, sectionUnder} from './steel.mjs';
import {both, deckLamp} from './front.mjs';
import {backFace, backFrame, farSide} from './door-back.mjs';
import {T, S as SHARE, DADO, FRIEZE, CEIL, pilaster, framed, picture, stringing, face, figureWindow, bracket} from './joinery.mjs';
import {PLACES, CROWN, FOOT, RAIL, blockOpenings, lampsBehind, blockFace, cornerStrip, grilles, dress, carve, capitalFace, strip as pearlStrip, friezePanel, screenFace, pillar, lunette, bayLight, lay} from './smoking-walls.mjs';
import {hang, onSheet} from './pictures.mjs';
import {stands, WRITING, STAND, CHAIR} from './smoking-stands.mjs';
import {tub, table, service, glasses, electrolier} from './furniture.mjs';
import {strip, girderCase, CASE} from './strapwork.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const PANTRY = {x: 65.87, w: .66, h: 1.98}; // the door from the pantry behind the bar, to starboard only: the plan's opening is .70
const NARA = 'NARA 5722336', F82 = 'Shipbuilder 1911, Fig. 82', F83 = 'Shipbuilder 1911, Fig. 83', F84 = 'Shipbuilder 1911, Fig. 84';
const OLY = {status: 'sister', ship: 'Olympic'};
const ROOF_SIDE = plan.houses.boat.platforms.find(p => p.id === 'boat-smoking-room-raised-roof').hi; // face of the raised roof's side
const AFT = 65.087,FORE = 85.224, SIDE = 8.3, INNER = 3.17, FIRE = 66.653, BLOCK = 76.065, SCREEN = 75.32, PILLAR = frameAt(71.22).x;
export const floor = deckZ('A', 75.2);
const boat = deckZ('boat', 75.2) - floor;
// Outer wall of the starboard side, going forward.
const WALL = [[AFT, -8.3], [66.91, -8.3], [68.22, -9.52], [72.187, -9.52], [73.497, -8.3], [77.143, -8.3], [78.453, -9.52], [82.395, -9.52], [83.705, -8.3], [FORE, -8.3]];
const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const WIN = {lo: 1.037, hi: 2.492, w: 1.23};
// The raised roof of the plan stops at EDGE. Beyond it the bays lie under the
// boat deck, so they are lower. Fig. 82 shows the same: the shell lights stand
// in the upright face over the mouth of the bay, above a lower ceiling.
const EDGE = 8.41, BAYS = [[66.91, 73.497], [77.143, 83.705]];
const soffit = x => Math.min(...BAYS.find(([a, b]) => x > a - .01 && x < b + .01).map(v => deckZ('boat', v) - deckZ('A', v))) - .08; // clear of the underside of the deck, which stood .01 below it
// All is drawn level at `floor`, the height of A at 75.2, and then laid on the deck, which falls .12
// from the after wall to the forward one: what stands goes up or down with the deck under it.
const SHEER = {X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, 0], sheer: x => deckZ('A', Math.min(93, Math.max(57, x))) - floor};
const inBay = (p, q) => Math.min(p[1], q[1]) < -9;
const PLATES = 'Harland & Wolff H1548 and H1549', SALE = 'sale of Olympic, 1935';
const LUNES = ([a, b]) => Array.from({length: PLACES.lunettes.n}, (_, i) => (a + b) / 2 + (i - (PLACES.lunettes.n - 1) / 2) * PLACES.lunettes.pitch);

export const views = {
  smoking: {name: 'Smoking room (Fig. 82)', region: 'smoke', eye: [78.0, 5.75, floor + 1.55], target: [78 - Math.cos(.564), 5.75 - Math.sin(.564), floor + 1.565], fov: 40, day: 1, lamp: 1, contrast: 1.2},
  fire: {name: 'Smoking room fire', region: 'smoke', eye: [73.9, 1.2, floor + 1.6], target: [66.6, -.15, floor + 1.62], fov: 58, day: 1, lamp: 1, contrast: 1.2},
  bay: {name: 'Smoking room bay', region: 'smoke', eye: [73.6, -3.9, floor + 1.6], target: [69.6, -9.5, floor + 1.55], fov: 66, day: 1, lamp: 1, contrast: 1.2},
  promenade: {name: 'Promenade outside it', region: 'smoke', eye: [86.8, -12.6, floor + 1.62], target: [77.5, -9.6, floor + 1.55], fov: 62, day: 1, lamp: 1, contrast: 1.06},
};
export const room = {lo: [AFT, -9.52, floor], hi: [FORE, 9.52, floor + CEIL], probe: [73.2, 4.0, floor + 1.7]};

// As part of the whole ship the promenade outside comes with the decks.
export function smoking(s, {whole = false} = {}) {
  s.step = .4;
  // The store's dark mahogany is this room's own (Fig. 82). In H1548 and H1549 the plain wood
  // is as dark as the ground of the inlay, but for the leads of light on its polish.
  const before = s.instead; s.instead = {mahogany: 'mahoganyDark'};
  try { room_(s, whole); } finally { s.instead = before; }
}
function room_(s, whole) {
  s.part({id: 'smoke', name: 'First-class smoking room', parent: 'ship', material: 'mahogany', evidence: NARA + '; ' + F82, region: 'smoke', ...OLY,
    note: 'No photograph of Titanic’s own room is known here. Her fireplace picture was a different one.'});
  fittings(s);
  s.at(SHEER, () => {
    if (!whole) outside(s);
    structure(s);
    walls(s);
    firewall(s);
    ceiling(s);
    furnish(s);
  });
}

// Windows of one length of the outer wall, as distances along it.
function windows(p, q) {
  const l = len(p, q);
  if (Math.abs(p[1] - q[1]) > .1) return [{a: (l - WIN.w) / 2, b: (l + WIN.w) / 2, lo: WIN.lo, hi: WIN.hi}];
  if (l < 3.9 || p[1] > -9) return [];
  return [[.377, 1.607], [2.36, 3.59]].map(([a, b]) => ({a, b, lo: WIN.lo, hi: WIN.hi}));
}

function outside(s) {
  const x0 = 57, x1 = 93, E = 14.326, ring = [[x0, -8.3], ...WALL, [x1, -8.3], [x1, -E], [x0, -E]];
  s.part({id: 'smoke/promenade', name: 'Promenade deck outside', parent: 'smoke', material: 'teakDeck', evidence: NARA, status: 'measured'}, g => both(s, k => {
    k.step = .5;
    k.fill([...ring].reverse(), ([x, y]) => [x, y, floor], {uv: ([x, y]) => [y, x], flip: false});
  }));
  s.part({id: 'smoke/deckhead', name: 'Riveted deckhead and beams', parent: 'smoke', material: 'white', evidence: F84, ...OLY}, g => both(s, k => {
    k.step = .5;
    k.fill([...ring].reverse(), ([x, y]) => [x, y, floor + boat - .09], {flip: true});
    k.mat('teakDeck');
    k.fill([...ring].reverse(), ([x, y]) => [x, y, floor + boat], {uv: ([x, y]) => [y, x]});
    k.mat('white');
    k.quad([x0, -E, floor + boat - .09], [x1 - x0, 0, 0], [0, 0, .09]);
    const wall = x => { for (let i = 1; i < WALL.length; i++) if (x >= WALL[i - 1][0] && x <= WALL[i][0]) return mix(WALL[i - 1][1], WALL[i][1], (x - WALL[i - 1][0]) / (WALL[i][0] - WALL[i - 1][0])); return -8.3; };
    const z = floor + boat - .09;
    for (const {x} of between(x0, x1 - .09)) {
      const end = Math.min(wall(x), wall(x + .08)) - .03;
      beamAt(k, x, [-E + .05, end], z, sectionUnder('boat'), {step: .7});
      if (x > 64 && x < 87) for (let y = -E + .2; y < wall(x) - .1; y += .11) k.at(place(x + .05, y, z), () => k.turn([[0, -.012], [.009, -.009], [.013, 0]], 6));
    }
    // Deep girder along the house, with its row of rivets.
    k.box([x0, -8.75, z - .02], [WALL[1][0] - .1, -8.3, z], {step: 1});
  }));
  s.part({id: 'smoke/deckhead-lamps', name: 'Deckhead lamps', parent: 'smoke/deckhead', material: 'white', evidence: F84, ...OLY}, g => { for (const x of [66.2, 75.32, 84.6].map(midway)) for (const k of [-1, 1]) deckLamp(g, x, k * 10.6, floor + boat - .26, 1.4); });
  s.part({id: 'smoke/bulwark', name: 'Promenade bulwark and posts', parent: 'smoke/promenade', material: 'whitePlates', evidence: 'Photographs of the after promenade', status: 'photograph'}, g => both(s, k => {
    k.step = .6;
    k.panel([x0, -E], [x1, -E], floor - .1, floor + 1.07, {thickness: .03, inside: 'white'});
    cap(k, [[x0, -E + .015, floor + 1.07], [x1, -E + .015, floor + 1.07]], {w: .16, t: .045, mat: 'teakTrim'});
    k.mat('white');
    for (let x = 58; x < x1; x += 2.742) k.box([x - .05, -E + .03, floor], [x + .05, -E + .13, floor + boat - .09], {bevel: .012});
  }));
  s.part({id: 'smoke/neighbours', name: 'House fore and aft of the room', parent: 'smoke/promenade', material: 'white', evidence: NARA + ' for the line of the wall', status: 'measured', note: 'Its windows are outside this test and are not drawn.'}, g => both(s, k => {
    k.panel([x0, -8.31], [AFT, -8.31], floor, floor + boat - .09, {});
    k.panel([FORE, -8.31], [x1, -8.31], floor, floor + boat - .09, {});
  }));
}

// The casing over the turbine and the round stair of the engineers rise through
// the block between the lavatories and the room, open from below (#2254).
const openings = d => plan.cuts.filter(c => c.deck === d && c.kind !== 'pool' && c.a > AFT && c.b < FORE && Math.abs(c.lo + c.hi) / 2 < INNER).map(c => c.outline);
const casing = d => plan.cuts.find(c => c.deck === d && c.name === 'Turbine').outline;

function structure(s) {
  // Everything inside the outer line, on one level.
  const outline = [...WALL, ...[...WALL].reverse().map(([x, y]) => [x, -y])];
  s.part({id: 'smoke/floor', name: 'Tiled floor', parent: 'smoke', material: 'smokeFloor', evidence: PLATES + '; text p. 81; lot 430 of the ' + SALE, ...OLY, note: 'Squares on their corners, a flower in each, by turns dark on light and light on dark. The repeat is .585 by H1548 and .52 by H1549: drawn .553. Red and blue rest on tiles said to have come up from the wreck (Titanic, second hand). The oval medallion of the sale list is not in either picture and is not drawn.'}, g => {
    sheet(g, outline, {holes: openings('A'), lift: ([x, y]) => [x, y, floor + .002], uv: p => p, step: .3});
  });
  s.part({id: 'smoke/floor-border', name: 'Plain border of the floor', parent: 'smoke/floor', material: 'smokeBorder', evidence: PLATES + ': along the block and round the end of the screen', ...OLY, note: 'Along the outer walls it is inferred.'}, g => {
    const w = .17, along = path => g.mould([[T + w, .0035], [0, .0035]], path.map(([x, y]) => [x, y, floor]), {step: 1});
    // Block, then the screens, then the walls, each with the room on its right.
    g.mould([[w, .0035], [0, .0035]], [[FORE, INNER], [BLOCK, INNER], [BLOCK, -INNER], [FORE, -INNER]].map(([x, y]) => [x, y, floor]), {step: 1});
    both(g, k => { const e = PLACES.screen; k.mould([[w, .0036], [0, .0036]], [[SCREEN + e.half, -SIDE], [SCREEN + e.half, -e.end], [SCREEN - e.half, -e.end], [SCREEN - e.half, -SIDE]].map(([x, y]) => [x, y, floor]), {step: 1}); });
    along([...WALL].reverse()); along(WALL.map(([x, y]) => [x, -y]));
  });
  // The plates of A stop .7 m within the edge of the boat deck. The casing below
  // follows the one and the casing above the other: a plate joins them.
  s.part({id: 'smoke/casing-head', name: 'Head of the turbine casing', parent: 'smoke', material: 'steelWhite', region: 'machinery', evidence: NARA + ', openings of A and of the boat deck', status: 'inferred', note: 'The two openings are measured. That a plate closes the step between them, and at the underside of the boat deck, is inferred.'}, g => {
    const [low, high] = ['A', 'boat'].map(casing), z = floor + boat - .1;
    for (const flip of [true, false]) sheet(g, high, {holes: [inset(low, .06)], lift: ([x, y]) => [x, y, z + (flip ? 0 : .012)], normal: () => [0, 0, flip ? -1 : 1], flip, step: .6});
  });
  s.part({id: 'smoke/ceiling', name: 'Plaster ceiling', parent: 'smoke', material: 'plaster', evidence: F82 + '; clear height 11 ft 6 in from the sale of Olympic, 1935', ...OLY}, g => {
    const k = (EDGE - SIDE) / 1.22 * 1.31, side = [[AFT, -SIDE], ...BAYS.flatMap(([a, b]) => [[a, -SIDE], [a + k, -EDGE], [b - k, -EDGE], [b, -SIDE]]), [FORE, -SIDE]], high = [...side, ...[...side].reverse().map(([x, y]) => [x, -y])];
    const holes = openings('boat');
    sheet(g, high, {holes, lift: ([x, y]) => [x, y, floor + CEIL], normal: () => [0, 0, -1], uv: p => p, flip: true, step: .3});
    g.mat('canvas');
    sheet(g, high, {holes, lift: ([x, y]) => [x, y, floor + CEIL + .12], uv: p => p, step: 1});
  });
  s.part({id: 'smoke/bay-ceilings', name: 'Low ceilings of the bays', parent: 'smoke/ceiling', material: 'plaster', evidence: F82 + '; NARA 5722336 for the edge of the raised roof', ...OLY}, g => both(s, k => {
    k.step = .3;
    for (const [a, b] of BAYS) {
      const h = floor + soffit(a);
      k.mat('plaster');
      // To the face of the panelling and no farther: corners behind it stood in the dark and drew black over the ceiling.
      k.fill([[a + .16, -EDGE + .02], [a + .25, -EDGE - .02], [a + 1.35, -9.43], [b - 1.35, -9.43], [b - .25, -EDGE - .02], [b - .16, -EDGE + .02]], ([x, y]) => [x, y, h], {flip: true});
      // Cheeks close the open end of the wall between the bays, from the bay's ceiling up.
      const c = .14; k.mat('mahogany');
      k.quad([a + c, -SIDE + T + .008, h - .10], [0, -(EDGE - SIDE + T + .004), 0], [0, 0, floor + CEIL - .01 - h + .10], {back: true}); k.quad([b - c, -SIDE + T + .008, h - .10], [0, -(EDGE - SIDE + T + .004), 0], [0, 0, floor + CEIL - .01 - h + .10], {});
      // Upright face over the mouth of the bay, between the cheeks: carried farther its ends stood in the weather and shone.
      k.at(onWall([a + c, -EDGE - T], [b - c, -EDGE - T], 0, floor), () => {
        const l = b - a - 2 * c, S = soffit(a);
        k.mat('mahogany');
        k.quad([l + .015, T, S], [-l - .03, 0, 0], [0, 0, CEIL - .008 - S], {step: .2, uv: (u, v) => [u, v]});
        k.box([0, T - .03, S - .10], [l, T + .05, S + .03], {bevel: .012, step: .4});
        k.mould([[0, -.16], [.02, -.15], [.03, -.08], [.07, -.04], [.09, 0]].map(([o, u]) => [o, u + CEIL]), [[l, T, 0], [0, T, 0]], {step: .5});
      });
    }
  }));
  s.part({id: 'smoke/outer-walls', name: 'Outer walls', parent: 'smoke', material: 'white', evidence: NARA, status: 'measured'}, g => {
    g.step = .35;
    both(s, k => {
      for (let i = 1; i < WALL.length; i++) k.panel(WALL[i - 1], WALL[i], floor, floor + (inBay(WALL[i - 1], WALL[i]) ? soffit(WALL[i][0]) + .02 : CEIL + .12), {openings: windows(WALL[i - 1], WALL[i]), thickness: T, inside: 'mahogany', reveal: 'mahoganyDark'});
    });
    // Forward wall with a doorway each side of the lavatory block.
    both(s, k => k.panel([FORE, -SIDE], [FORE, -INNER], floor, floor + CEIL + .12, {openings: [{a: 3.91 - .54, b: 3.91 + .54, lo: 0, hi: 2.07}], thickness: T, inside: 'mahogany', reveal: 'mahogany'}));
    // After wall: a window to starboard, the revolving door to port.
    g.panel([AFT, -INNER], [AFT, -SIDE], floor, floor + CEIL + .12, {openings: [{a: 1.62, b: 3.09, lo: 1.14 * SHARE, hi: 2.85 * SHARE}], thickness: T, inside: 'mahogany', reveal: 'mahoganyDark'});
    g.panel([AFT, SIDE], [AFT, INNER], floor, floor + CEIL + .12, {openings: [{a: SIDE - 4.99 - .77, b: SIDE - 4.99 + .77, lo: 0, hi: 2.05}], thickness: T, inside: 'mahogany', reveal: 'mahogany'});
  });
  s.part({id: 'smoke/block', name: 'Walls of the light shaft and lavatory', parent: 'smoke', material: 'mahogany', evidence: NARA, status: 'measured'}, g => {
    g.step = .35;
    // Cut for the painted windows; white within, where the lamps stand behind the glass.
    const inner = {thickness: .035, inside: 'white', reveal: 'mahogany'}, {mid, door: d} = PLACES.side;
    g.panel([BLOCK, INNER], [BLOCK, -INNER], floor, floor + CEIL, {...inner, openings: blockOpenings(INNER)});
    both(s, k => k.panel([BLOCK, -INNER], [FORE, -INNER], floor, floor + CEIL, {...inner, openings: [...blockOpenings(mid - BLOCK), {a: d - BLOCK - .39, b: d - BLOCK + .39, lo: 0, hi: 2.04}]}));
  });
  s.part({id: 'smoke/casing', name: 'Bar casing', parent: 'smoke', material: 'mahogany', evidence: NARA, status: 'measured'}, g => both(s, (k, side) => k.panel([AFT, -INNER], [FIRE, -INNER], floor, floor + CEIL, side < 0 ? {openings: [{a: PANTRY.x - AFT - .35, b: PANTRY.x - AFT + .35, lo: 0, hi: 2.02}]} : {})));
}

// Run a drawing in the frame of a wall with the room on its left.
const inWall = (g, p, q, draw) => g.at(onWall(p, q, 0, floor), () => draw(len(p, q)));
// Same, for walls whose structure lies behind the line that was measured.
const onFace = (g, p, q, draw) => { const l = len(p, q), n = [-(q[1] - p[1]) / l * T, (q[0] - p[0]) / l * T]; inWall(g, [p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], draw); };

function walls(s) {
  s.part({id: 'smoke/panelling-sides', name: 'Panelling of the sides and bays', parent: 'smoke/outer-walls', material: 'mahogany', evidence: F82, ...OLY}, g => both(s, k => {
    k.step = .3;
    for (let i = 1; i < WALL.length; i++) {
      const [p, q] = [WALL[i - 1], WALL[i]], holes = windows(p, q);
      inWall(k, p, q, l => {
        const mid = SCREEN - p[0], e = PLACES.screen.half;
        // Between the bays the screen parts the wall in two.
        if (inBay(p, q)) dress(k, 0, l, {holes, top: soffit(q[0])}); else if (mid > 0 && mid < l) { dress(k, 0, mid - e); dress(k, mid + e, l); } else dress(k, 0, l);
        for (const h of holes) {
          picture(k, h.a, h.lo, h.b, h.hi, T, [[0, 0], [.055, 0], [.055, .02], [.03, .04], [0, .03], [0, 0]]);
        }
      });
    }
  }));
  s.part({id: 'smoke/corner-posts', name: 'Turned beads in the corners', parent: 'smoke/outer-walls', material: 'mahogany', evidence: F82 + ': dark posts where the bay turns', ...OLY}, g => both(s, k => {
    // They close the angle where the thickness of two walls meets.
    for (let i = 1; i < WALL.length - 1; i++) {
      const [a, b, c] = [WALL[i - 1], WALL[i], WALL[i + 1]], n = (p, q) => [-(q[1] - p[1]) / len(p, q), (q[0] - p[0]) / len(p, q)];
      const u = n(a, b), v = n(b, c), m = [u[0] + v[0], u[1] + v[1]], l = Math.hypot(...m), o = (T + .012) / (l / 2);
      if (b[1] < -9) { const S = soffit(b[0]); k.at(place(b[0] + m[0] / l * o, b[1] + m[1] / l * o, floor), () => k.turn([[.07, 0], [.07, .16], [.055, .18], [.055, DADO - .03], [.07, DADO], [.055, DADO + .03], [.055, S - .20], [.075, S - .12], [.12, S]], 14)); continue; }
      k.at(place(b[0] + m[0] / l * o, b[1] + m[1] / l * o, floor), () => k.turn([[.07, 0], [.07, .16], [.055, .18], [.055, DADO - .03], [.07, DADO], [.055, DADO + .03], [.055, FRIEZE[0] - .08], [.075, FRIEZE[0] - .04], [.075, FRIEZE[1]], [.10, FRIEZE[1] + .12], [.24, CEIL]], 14));
    }
  }));
  s.part({id: 'smoke/windows', name: 'Leaded windows and outer casements', parent: 'smoke/outer-walls', material: 'teakTrim', evidence: F84, ...OLY, note: 'The casements stand open in the photograph. Here they are shut.'}, g => both(s, k => {
    for (let i = 1; i < WALL.length; i++) for (const h of windows(WALL[i - 1], WALL[i])) k.at(onWall(WALL[i - 1], WALL[i], (h.a + h.b) / 2, floor + h.lo), () => {
      const w = h.b - h.a, H = h.hi - h.lo;
      // Frame outside, then clear casements, then two leaded lights inside.
      sash(k, w, H, {frame: .05, depth: .035, set: -.018, mullions: 1, transom: H * .735, wood: 'store/teak-dark'}); // nearly black from the deck, st0312; its outer frame, corners round: trades/deck-a.mjs
      for (const e of [-1, 1]) k.at(place(e * w / 4, .055, 0), () => {
        const v = w / 2 - .001;
        k.mat('teakTrim');
        sash(k, v, H - .02, {frame: .04, depth: .03, set: 0, transom: (H - .02) * .735, wood: 'teakTrim', glass: ''});
        bayLight(k, -v / 2 + .035, v / 2 - .035, .035, (H - .02) * .735, H - .055, .016);
      });
    });
  }));
  s.part({id: 'smoke/hand-rail', name: 'Hand rail round the bays', parent: 'smoke/outer-walls', material: 'brass', evidence: F84, ...OLY}, g => both(s, k => {
    for (let i = 2; i < WALL.length - 1; i++) {
      const [p, q] = [WALL[i - 1], WALL[i]], l = len(p, q);
      k.at(onWall(p, q, 0, floor + .80), () => {
        k.mat('brass'); k.tube(range(.12, l - .12, 4).map(x => [x, -.075, 0]), .019, 9, {caps: true});
        for (const x of l > 2 ? range(.16, l - .16, 3) : [.16, l - .16]) k.tube([[x, 0, -.012], [x, -.06, -.012], [x, -.075, 0]], .012, 6);
      });
    }
  }));
  s.part({id: 'smoke/lunettes', name: 'Shell lights over the bay windows', parent: 'smoke/panelling-sides', material: 'smokeDay', evidence: PLATES, ...OLY, note: 'They look out over the boat deck through the side of the raised roof. H1549 shows three in the forward bay to port, 1.04 by .32 and 1.43 apart; a fourth, and the other three bays, are inferred. A light of this form lies in the debris of Titanic.'}, g => both(s, k => {
    for (const bay of BAYS) k.at(onWall([bay[0], -EDGE - T], [bay[1], -EDGE - T], 0, floor), () => { for (const x of LUNES(bay)) lunette(k, x - bay[0], soffit(bay[0]) + .16); });
  }));
  s.part({id: 'smoke/lunettes-outside', name: 'Shell lights seen from the boat deck', parent: 'smoke/lunettes', material: 'lunette', evidence: F82 + ', from within', status: 'inferred', ship: 'Olympic', region: 'out-lunettes', note: 'st0394 (Titanic) looks along this side from its after end: white all along, nothing brown and nothing that stands out from the plate. So they lie in it, dark glass in a white bead; their form is that within.'}, g => both(s, k => {
    const Y = ROOF_SIDE + .003, {w, h} = PLACES.lunettes;
    for (const bay of BAYS) for (const x of LUNES(bay)) {
      const z0 = floor + soffit(bay[0]) + .16, line = range(0, Math.PI, 20).map(q => [w / 2 * Math.cos(q), h * Math.sin(q)]);
      k.mat('glass'); k.fill(line, ([u, v]) => [x + u, -Y, z0 + v], {step: .2, uv: p => p});
      k.mat('white'); k.mould([[0, 0], [0, .014], [.022, .014], [.026, 0]], [...line, line[0]].map(([u, v]) => [x + u, -Y, z0 + v]), {up: [0, -1, 0], step: .4});
    }
  }));
  s.part({id: 'smoke/panelling-ends', name: 'Panelling of the end walls', parent: 'smoke/outer-walls', material: 'mahogany', evidence: F82, ...OLY}, g => {
    g.step = .3;
    both(s, k => inWall(k, [FORE, -SIDE], [FORE, -INNER], l => dress(k, 0, l, {holes: [{a: 3.33, b: 4.49, lo: 0, hi: 2.1}]})));
    // The casing of the bar, from the fire wall to the after wall: seen by nobody in the pictures, inferred from the after wall.
    both(s, (k, side) => onFace(k, [FIRE, -INNER], [AFT, -INNER], l => dress(k, 0, l - T, side < 0 ? {holes: [{a: FIRE - PANTRY.x - .41, b: FIRE - PANTRY.x + .41, lo: 0, hi: 2.07}]} : {})));
    inWall(g, [AFT, -INNER], [AFT, -SIDE], l => { dress(g, 0, l, {holes: [{a: 1.55, b: 3.16, lo: 1.14 * SHARE, hi: 2.85 * SHARE}]}); picture(g, 1.62, 1.14 * SHARE, 3.09, 2.85 * SHARE, T, [[0, 0], [.08, 0], [.08, .03], [.04, .06], [0, .04], [0, 0]]); });
    inWall(g, [AFT, SIDE], [AFT, INNER], l => dress(g, 0, l, {holes: [{a: SIDE - 5.775 - .12, b: SIDE - 4.205 + .12, lo: 0, hi: 2.84 * SHARE}]}));
  });
  s.part({id: 'smoke/after-window', name: 'Leaded window to the verandah', parent: 'smoke/panelling-ends', material: 'lead', evidence: F82 + '; ' + F83, ...OLY}, g => g.at(onWall([AFT, -INNER], [AFT, -SIDE], 2.355, floor + 1.14), () => {
    for (const e of [-1, 1]) g.at(place(e * .3675, .04, 0), () => { sash(g, .735, 1.71, {frame: .045, depth: .035, set: 0, transom: 1.26, wood: 'mahoganyDark', glass: ''}); bayLight(g, -.33, .33, .04, 1.26, 1.67, .018); });
  }));
  s.part({id: 'smoke/doors', name: 'Doors', parent: 'smoke/panelling-ends', material: 'mahogany', evidence: NARA + ' for place; ' + F82 + ' for the style', ...OLY}, g => {
    both(s, k => {
      inWall(k, [FORE, -SIDE], [FORE, -INNER], () => k.at(place(3.91, T + .055, 0, Math.PI), () => door(k, 1.0, 2.05, {wood: 'mahogany', leaves: 2})));
      onFace(k, [FORE, -INNER], [BLOCK, -INNER], () => k.at(place(FORE - 83.09, T + .055, 0, Math.PI), () => door(k, .76, 2.02, {wood: 'mahogany'})));
    });
    // From the pantry behind the bar: NARA 5722336 for its place, no picture shows this wall. Its other face is white, as the pantry is.
    onFace(g, [FIRE, -INNER], [AFT, -INNER], () => g.at(place(FIRE - PANTRY.x, 0, 0), () => {
      const {w, h} = PANTRY, a = -w / 2 + .004, b = w / 2 - .004, line = T + .012, far = farSide(g, 0, line);
      g.at(place(0, T + .055, 0, Math.PI), () => door(g, w, h, {wood: 'mahogany'})); backFrame(g, far, -.35, .35, 2.02, line, T - .004); /* behind the casing: in front of it the white showed round the door */ g.leaf([a, T + .025], [b, T + .025], '', () => backFace(g, far, a, b, h, line, {to: T + .02}));
    }));
    // Revolving door: dark arched leaf with lines of inlay, as in the plate.
    inWall(g, [AFT, SIDE], [AFT, INNER], () => {
      const c = SIDE - 4.99, w = 1.57, sp = 2.05;
      const arc = range(0, Math.PI, 20).map(q => [c + w / 2 * Math.cos(q), sp + .62 * Math.sin(q)]);
      g.mat('mahoganyDark');
      const turning = draw => g.leaf([c - w / 2, T + .012], [c + w / 2, T + .012], 'mid', draw);
      turning(() => g.fill([[c + w / 2, 0], ...arc, [c - w / 2, 0]].map(p => [-p[0], p[1]]), ([u, v]) => [-u, T + .012, v], {step: .25, uv: ([u, v]) => [u, v]}));
      g.mould([[0, 0], [.1, 0], [.1, .03], [.05, .07], [.02, .06], [0, .03], [0, 0]].map(([o, u]) => [-o, u]), [[c - w / 2, T, 0], ...[...arc].reverse().map(p => [p[0], T, p[1]]), [c + w / 2, T, 0]], {up: [0, 1, 0], step: .4});
      turning(() => { for (const e of [-1, 1]) { stringing(g, c + (e < 0 ? -.68 : .08), .95, c + (e < 0 ? -.08 : .68), 1.95, T + .016, .02); stringing(g, c + (e < 0 ? -.68 : .08), .2, c + (e < 0 ? -.08 : .68), .8, T + .016, .02); } });
    });
  });
  // The block. H1549 shows the after face and the starboard side, H1548 the corner between them. The side to
  // port is seen by nobody: it mirrors that to starboard (inferred).
  const {mid, door: D} = PLACES.side;
  s.part({id: 'smoke/panelling-block', name: 'Windows and columns of the centre block', parent: 'smoke/block', material: 'mahogany', evidence: PLATES, ...OLY, note: 'After face: woman with raised arms to starboard, a ship in a round, leaves with a figure to port. Starboard side: woman with a harp next to the corner, a second ship, and a third figure too small to read, for which a piper stands. The port side is inferred: a reaper and a landscape, by the subjects the text of 1911 names. All are painted anew by Codex (crew/art.json).'}, g => {
    g.step = .4;
    onFace(g, [FORE, -INNER], [BLOCK, -INNER], () => blockFace(g, FORE - mid, {pictures: ['piper', 'harp'], great: 1, a: FORE - D + .47, b: FORE - BLOCK}));
    onFace(g, [BLOCK, INNER], [FORE, INNER], () => blockFace(g, mid - BLOCK, {pictures: ['sheaf', 'landscape'], great: 1, a: 0, b: D - BLOCK - .47}));
    onFace(g, [BLOCK, -INNER], [BLOCK, INNER], () => { blockFace(g, INNER, {pictures: ['dancer', 'grove'], great: 0, a: 0, b: 2 * INNER}); for (const e of [-1, 1]) cornerStrip(g, INNER + e * 3.06); });
    // What runs round both corners without a break: foot, rail, shelf and crown.
    const round = d => [[d, INNER], [BLOCK, INNER], [BLOCK, -INNER], [d, -INNER]].map(([x, y]) => [x, y, floor]);
    g.mat('mahogany');
    for (const l of [FOOT, RAIL, [[0, 1.27], [.02, 1.275], [.035, 1.30], [.085, 1.32], [.095, 1.33], [.095, 1.365], [.08, 1.375], [0, 1.38]]]) g.mould(l, round(D - .47), {step: .7});
    g.mould(CROWN, round(FORE), {step: .7});
    // Forward of the door the wall is panelled like those of the room.
    both(s, k => onFace(k, [FORE, -INNER], [BLOCK, -INNER], () => dress(k, 0, FORE - D + .47, {holes: [{a: FORE - D - .47, b: FORE - D + .47, lo: 0, hi: 2.12}]})));
  });
  s.part({id: 'smoke/pipe-covers', name: 'Pierced brass before the heating pipes', parent: 'smoke/panelling-block', material: 'smokeGrille', evidence: 'H1548, foot of the block; "pierced brass pipe coverings at floor level", lot 3512 of the ' + SALE, ...OLY, note: 'The pipes behind belong to the heating of A deck; asked of the networks. The same covering along the after face is inferred.'}, g => {
    both(s, k => onFace(k, [FORE, -INNER], [BLOCK, -INNER], () => grilles(k, FORE - D + .50, FORE - BLOCK - .05)));
    onFace(g, [BLOCK, -INNER], [BLOCK, INNER], () => grilles(g, .05, 2 * INNER - .05));
  });
  s.part({id: 'smoke/window-lamps', name: 'Lamps behind the painted windows', parent: 'smoke/block', material: 'white', evidence: PLATES + ': the glass is bright from within, where no daylight comes', ...OLY, note: 'That they were lit is seen. Two lamps to a figure window and four to a great one, on the wall of the shaft behind, are inferred.'}, g => {
    const put = (p, q, m) => onFace(g, p, q, () => { for (const [u, v] of lampsBehind) { const y = T - PLACES.lamps.behind; g.put('smoke/window-lamp', m + u, y, v); g.lamp([m + u, y + .10, v], [1, .80, .56], 1.15, .04); } });
    put([FORE, -INNER], [BLOCK, -INNER], FORE - mid); put([BLOCK, INNER], [FORE, INNER], mid - BLOCK); put([BLOCK, -INNER], [BLOCK, INNER], INNER);
    // The board they stand on, joined to the wall at both ends.
    g.mat('white');
    for (const [p, q, m] of [[[FORE, -INNER], [BLOCK, -INNER], FORE - mid], [[BLOCK, INNER], [FORE, INNER], mid - BLOCK], [[BLOCK, -INNER], [BLOCK, INNER], INNER]]) onFace(g, p, q, () => { const y = T - PLACES.lamps.behind; for (const v of [1.80, 1.85, 2.60, 2.62]) { const line = lampsBehind.filter(l => l[1] === v).map(l => m + l[0]); for (const x of line) { g.box([x - .06, y - .02, v - .07], [x + .06, y, v + .07], {}); for (const e of [-1, 1]) g.box([x + e * .05 - .01, y, v - .065], [x + e * .05 + .01, T - .034, v - .045], {}); } } });
  });
  s.part({id: 'smoke/screens', name: 'Screens between the bays', parent: 'smoke/outer-walls', material: 'mahogany', evidence: PLATES + '; ' + F83, ...OLY, note: 'Free end 6.17 from the middle. Hers runs .3 farther out and has a second inlaid strip next to the wall, for which our wall leaves no room.'}, g => both(s, k => {
    k.step = .4;
    const y0 = -SIDE, y1 = -PLACES.screen.end, h = PLACES.screen.half;
    onFace(k, [SCREEN - h, y0], [SCREEN - h, y1], l => { k.mat('mahogany'); face(k, 0, 0, l, CEIL, T); screenFace(k, l, T); });
    onFace(k, [SCREEN + h, y1], [SCREEN + h, y0], l => { k.mat('mahogany'); face(k, 0, 0, l, CEIL, T); screenFace(k, 0, l - T); });
    k.at(onWall([SCREEN - h, y1], [SCREEN + h, y1], 0, floor), () => { k.mat('mahogany'); k.quad([0, 0, 0], [2 * h, 0, 0], [0, 0, CEIL], {uv: (u, v) => [u, v], back: true}); });
    k.mat('mahogany');
    for (const l of [FOOT, RAIL, CROWN]) k.mould(l, [[SCREEN + h, y0 + T], [SCREEN + h, y1], [SCREEN - h, y1], [SCREEN - h, y0 + T]].map(([x, y]) => [x, y, floor]), {step: .7});
  }));
  s.part({id: 'smoke/brackets', name: 'Candle brackets', parent: 'smoke/panelling-sides', material: 'gilt', evidence: PLATES + '; lots 425 to 429 of the ' + SALE + ': thirty-nine', ...OLY, note: 'Seen on the inlaid panels of the block, forward of its door, on the after wall, between the windows of the bay and beside the screens. Repeated on the matching walls. The screens carry mirrors and no brackets.'}, g => {
    const {mid, door: D} = PLACES.side, near = SCREEN - WALL[4][0] - PLACES.screen.half;
    both(s, k => {
      for (const i of [3, 7]) inWall(k, WALL[i - 1], WALL[i], l => bracket(k, l / 2, 1.86));
      inWall(k, WALL[4], WALL[5], l => { bracket(k, near / 2, 1.95); bracket(k, l - (l - near - 2 * PLACES.screen.half) / 2, 1.95); });
      onFace(k, [FORE, -INNER], [BLOCK, -INNER], () => { for (const e of [-1.355, 1.355]) bracket(k, FORE - mid + e, 2.05); bracket(k, (FORE - D - .47) / 2, 1.95); });
      inWall(k, [FORE, -SIDE], [FORE, -INNER], () => bracket(k, 1.72, 1.95));
    });
    onFace(g, [BLOCK, -INNER], [BLOCK, INNER], () => { for (const e of [-1.355, 1.355]) bracket(g, INNER + e, 2.05); });
    inWall(g, [AFT, -INNER], [AFT, -SIDE], () => { bracket(g, .78, 1.95); bracket(g, 4.14, 1.95); });
  });
}

function firewall(s) {
  const wall = (g, draw) => onFace(g, [FIRE, INNER], [FIRE, -INNER], l => g.at(place(l / 2, 0, 0), () => draw(l)));
  s.part({id: 'smoke/fire-wall', name: 'Fireplace wall', parent: 'smoke/casing', material: 'mahogany', evidence: F82, ...OLY}, g => {
    g.step = .25;
    wall(g, l => {
      const h = l / 2;
      g.mat('mahogany');
      // Wall face, open behind the grate.
      g.fill([[-h, 0], [h, 0], [h, CEIL], [-h, CEIL]].map(p => [-p[0], p[1]]), ([u, v]) => [-u, T, v], {holes: [[-.6, 0, .6, .93]], uv: ([u, v]) => [u, v]});
      // Over the picture two bands of carving (smoke/fire-carving) and a row of dark blocks; over the niches pearl. H1548 at the wall's own plane.
      g.mould([[0, 2.82], [.03, 2.83], [.05, 2.86], [.085, 2.87], [.085, 2.93], [.05, 2.945], [0, 2.965]], [[h, T, 0], [-h, T, 0]], {step: .8});
      for (let x = -1.21; x < 1.18; x += .088) g.box([x, T, 3.205], [x + .052, T + .045, 3.265], {});
      g.mould(CROWN, [[h, T, 0], [-h, T, 0]], {step: .8});
      for (const e of [-1, 1]) friezePanel(g, Math.min(e * 1.55, e * 2.88), Math.max(e * 1.55, e * 2.88));
      for (const x of [-3.03, -1.36, 1.36, 3.03]) {
        g.mat('mahogany');
        g.box([x - .16, T, 0], [x + .16, T + .07, DADO + .02], {bevel: .008});
        framed(g, x - .1, .22, x + .1, DADO - .13, T + .07, {inlay: false});
        pilaster(g, x, .24, DADO + .02, FRIEZE[0] - .02, T, {proud: .075, capital: .3, carved: capitalFace});
      }
      for (const e of [-1, 1]) {
        const a = Math.min(e * 1.55, e * 2.87), b = Math.max(e * 1.55, e * 2.87);
        g.mat('mahogany');
        g.box([a, T, 0], [b, T + .035, .15], {bevel: B0}); g.box([a, T, DADO - .06], [b, T + .055, DADO], {bevel: .012});
        framed(g, a + .1, .26, b - .1, DADO - .17, T);
        figureWindow(g, e * 2.22, .42, 1.33, 2.24, {glass: 'artGlass', small: true, uvOf: (a, b) => onSheet(e > 0 ? 'niche-left' : 'niche-right', a, b)});
        for (const x of [1.63, 2.80]) pearlStrip(g, e * x, 1.03, 2.72, .11);
      }
    });
  });
  s.part({id: 'smoke/painting', name: 'Picture over the fire', parent: 'smoke/fire-wall', material: 'artHallOil', evidence: F82, ...OLY, note: 'A view of Plymouth harbour painted for this ship by Codex in 2026, not a copy of the lost picture by Norman Wilkinson, of which only the subject is known, and that from later accounts. Size and place are those of Olympic’s “The Approach of the New World”; Titanic’s own size is not known.'}, g => wall(g, () => {
    // 68 by 31 in by the sale (lot 3512); H1548 gives 1.73 by .84. Its foot stands .25 over the shelf there.
    const w = 1.727 / 2, z0 = 1.71, z1 = z0 + .787;
    hang(g, 'plymouth', [w, T + .03, z0], [-2 * w, 0, 0], [0, 0, z1 - z0]);
    // The frame, its origin behind the middle of the picture.
    if (g.props) g.put('prop/picture-frame-smoking', 0, T, (z0 + z1) / 2, Math.PI / 2);
  }));
  s.part({id: 'smoke/fire-carving', name: 'Carving round the picture over the fire', parent: 'smoke/fire-wall', material: 'store/mahogany-dark', evidence: 'H1548; ' + F82, ...OLY, note: 'Fig. 82 draws a scroll under the cornice, three garlands between bows over the picture and falls of fruit beside it; H1548 has three dark clusters .67 apart at the place of the garlands, and close strips .18 broad. The forms are those of the mirror surrounds of this room. Four bunches to a strip is inferred from how close they look in H1548.'}, g => wall(g, () => {
    if (!g.props) return;
    const P = .70, z = 2.715;
    for (const turned of [false, true]) carve(g, 'scroll', 0, 3.08, {turned, size: [2.40 / 2, .206]});
    for (const x of [-P, 0, P]) carve(g, 'garland', x, z, {size: [.66, .186], turned: x < 0});
    for (const x of [-1.5 * P, -P / 2, P / 2, 1.5 * P]) carve(g, 'bow', x, z, {size: [.15, .19], out: .010});
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) carve(g, 'bunch', e * 1.095, 1.635 + i * .283, {size: [.24, .36], turned: (i % 2 === 1) !== (e < 0)});
  }));
  s.part({id: 'smoke/chimneypiece', name: 'White marble chimneypiece', parent: 'smoke/fire-wall', material: 'store/marble-white', evidence: F82 + '; H1548', ...OLY, note: 'White, with veins that still show where the plate of H1548 is all but burnt out: it is the lightest thing on that wall, so no grey stone. How light it was cannot be measured there; the shade is that of Carrara marble.'}, g => wall(g, () => {
    g.step = .15;
    // 8 ft by 4 ft 9 in over all (lot 3513): shelf 2.438 long, its top 1.448 from the floor.
    const y = T, H = 1.448, L = 1.219, b = .008, u = H - .09;
    for (const e of [-1, 1]) {
      const x = (u, v) => [Math.min(e * u, e * v), Math.max(e * u, e * v)];
      const box = (u, v, d, z0, z1, k = b) => { const [p, q] = x(u, v); g.box([p, y, z0], [q, y + d, z1], {bevel: k}); };
      box(.58, .90, .10, 0, 1.0); box(.89, 1.197, .20, 0, .15); box(.91, 1.175, .17, .15, 1.086);
      // Sunk panel, then scrolled console under the shelf.
      const [p, q] = x(.965, 1.12);
      picture(g, p, .25, q, .98, y + .17, [[.018, 0], [.012, .012], [0, .006], [0, 0], [.018, 0]]);
      box(.89, 1.197, .20, 1.086, 1.14);
      g.at(place(e * 1.042, y, 1.14), () => {
        const c = range(0, 1, 12).map(t => [.17 + .13 * t ** 1.8 + .012 * Math.sin(t * 9), .218 * t]);
        g.loft(c.map(([o, v]) => [[.1, 0, v], [.1, o, v], [-.1, o, v], [-.1, 0, v]]), {creaseCol: [1, 2]});
      });
    }
    g.box([-.89, y, .93], [.89, y + .10, 1.14], {bevel: b});
    // Frieze with a raised tablet.
    g.box([-1.163, y, 1.14], [1.163, y + .13, u], {bevel: b});
    g.box([-.29, y + .1, 1.156], [.29, y + .165, u - .015], {bevel: .012});
    for (const e of [-1, 1]) picture(g, e > 0 ? .365 : -.865, 1.177, e > 0 ? .865 : -.365, u - .036, y + .13, [[.012, 0], [.008, .01], [0, .006], [0, 0], [.012, 0]]);
    const shelf = [[0, u], [.15, u], [.17, u + .015], [.20, u + .025], [.22, u + .04], [.25, u + .045], [.255, H - .01], [.245, H], [0, H]];
    g.mould(shelf, [[L, y, 0], [-L, y, 0]], {step: .4});
    for (const e of [-1, 1]) g.fill(shelf, ([o, v]) => [e * L, y + o, v], {flip: e < 0});
    // Hearth stone.
    g.box([-1.25, y - .3, 0], [1.25, y + .62, .035], {bevel: .01});
  }));
  s.part({id: 'smoke/grate', name: 'Basket grate', parent: 'smoke/chimneypiece', material: 'grate', evidence: F82, ...OLY}, g => wall(g, () => {
    g.step = .15;
    const y = T, w = .58, back = y - .42;
    // Fire-back that narrows as it goes in.
    g.mat('soot');
    g.quad([w * .72, back, .03], [-1.44 * w, 0, 0], [0, 0, .95]);
    for (const e of [-1, 1]) g.loft([.03, .5, .95].map(z => e > 0 ? [[w + .02, y + .05, z], [w * .72, back, z]] : [[-w * .72, back, z], [-w - .02, y + .05, z]]), {});
    g.quad([-w, back, .95], [2 * w, 0, 0], [0, .5, 0]);
    g.mat('grate');
    // Arched plate, bowed bars and fire-dogs.
    const arch = range(0, Math.PI, 18).map(q => [.40 * Math.cos(q), .52 + .30 * Math.sin(q)]);
    g.fill([[-.6, .30], ...[...arch].reverse().map(p => [p[0], p[1]]), [.6, .30], [.6, .95], [-.6, .95]].map(p => [-p[0], p[1]]), ([u, v]) => [-u, y + .02, v], {step: .15});
    const bow = t => [mix(-.43, .43, t), y + .02 + .14 * Math.sin(t * Math.PI)];
    for (const z of [.17, .235, .30, .365, .43]) g.tube(range(0, 1, 14).map(t => [...bow(t), z]), z > .42 || z < .18 ? .014 : .009, 6);
    for (const t of [0, .5, 1]) g.tube([[...bow(t), .13], [...bow(t), .46]], .012, 6);
    g.mat('brass');
    for (const e of [-1, 1]) g.at(place(e * .46, y + .09, .03), () => g.turn([[.05, 0], [.05, .02], [.02, .04], [.017, .16], [.028, .2], [.017, .24], [.017, .42], [.03, .45], [.034, .49], [.02, .53], [.008, .56], [0, .57]], 14));
    // Unlit coals.
    g.mat('soot');
    for (let i = 0; i < 46; i++) { const u = (i * .6180339) % 1, v = (i * .7548776) % 1, q = .035 + .03 * ((i * .569) % 1); g.at(place(mix(-.36, .36, u), y - .22 + .26 * v * Math.sin(u * Math.PI), .24 + .09 * Math.sin(u * Math.PI) * (1 - v) + .02, i), () => g.turn([[0, -q], [q * .9, -q * .4], [q, q * .3], [q * .4, q * .8], [0, q * .85]], 6, {crease: 10})); }
  }));
  s.part({id: 'smoke/clock', name: 'Marble clock', parent: 'smoke/chimneypiece', material: 'store/marble-white', evidence: 'H1548; ' + F82, ...OLY}, g => wall(g, () => { if (g.props) g.put('prop/clock-smoking', 0, T + .13, 1.448, Math.PI / 2); }));
  s.part({id: 'smoke/fender-seats', name: 'Curved seats round the fire', parent: 'smoke/floor', material: 'leather', evidence: F83 + '; ' + F82, ...OLY}, g => both(s, k => {
    k.step = .3;
    // Middle line of the seat in Fig. 83: out from the wall, then round.
    const mid = [...range(FIRE + .02, 67.75, 4).map(x => [x, -2.42]), ...range(0, 1.05, 9).slice(1).map(q => [67.75 + .92 * Math.sin(q), -1.5 - .92 * Math.cos(q)])];
    const n = mid.map((p, i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], l = len(a, b); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const line = (o, z) => mid.map((p, i) => [p[0] + n[i][0] * o, p[1] + n[i][1] * o, floor + z]);
    k.mat('mahogany');
    k.loft([line(.36, 0), line(.36, .86)]); k.loft([line(-.34, 0), line(-.34, .3)], {flip: true});
    k.mat('leather');
    k.loft([line(-.34, .3), line(-.35, .36), line(-.33, .42), line(-.2, .45), line(.05, .455), line(.2, .43), line(.235, .47), line(.25, .7), line(.27, .82), line(.31, .86), line(.36, .86)], {flip: true});
    k.mat('mahogany');
    k.tube(line(.33, .88), .035, 8, {caps: true});
    const e = mid.length - 1, at = (o, z) => [mid[e][0] + n[e][0] * o, mid[e][1] + n[e][1] * o, floor + z];
    k.fill([[-.34, 0], [.36, 0], [.36, .87], [.25, .84], [.22, .47], [-.34, .42]], ([o, z]) => at(o, z), {step: .3, flip: true});
  }));
}
const B0 = .006;

// Carved fruit and leaves hanging down a wall.
function drop(g, x, z0, z1, w) {
  g.mat('mahogany');
  const n = Math.round((z1 - z0) / .075);
  for (let i = 0; i < n; i++) {
    const z = mix(z1, z0, (i + .5) / n), k = w * (.55 + .45 * Math.sin((i * .37 + .2) * 3)) * (1 - .35 * i / n), a = i * 2.4;
    g.at(place(x + Math.cos(a) * k * .35, T + .015, z), () => g.turn([[0, -k * .6], [k * .5, -k * .35], [k * .62, 0], [k * .45, k * .4], [0, k * .62]], 8));
    for (const e of [-1, 1]) g.loft(range(0, 1, 5).map(t => { const l = k * .42 * Math.sin(Math.min(1, t + .12) * Math.PI * .95); const c = [x + e * k * 1.15 * t, T + .012 + .018 * Math.sin(t * 2.4), z + .03 - .05 * t * t]; return e > 0 ? [[c[0], c[1] - .006, c[2] - l], [c[0], c[1] + .006, c[2]], [c[0], c[1] - .006, c[2] + l]] : [[c[0], c[1] - .006, c[2] + l], [c[0], c[1] + .006, c[2]], [c[0], c[1] - .006, c[2] - l]]; }), {both: true});
  }
}

function ceiling(s) {
  const z = floor + CEIL;
  s.part({id: 'smoke/beams', name: 'Cased girders', parent: 'smoke/ceiling', material: 'mahoganyDark', evidence: YARD + '; ' + F82, ...OLY, note: 'One a side from the fire wall to the block, .20 under the plaster and .34 broad by two cameras. They case the girders of the roof (steel list). No beam runs athwart: the piece from girder to screen drawn before stands in neither picture.'}, g => both(s, k => girderCase(k, FIRE + .02, BLOCK - .02, -INNER, z)));
  s.part({id: 'smoke/columns', name: 'Carved pillars', parent: 'smoke/floor', material: 'mahogany', evidence: 'H1549, laid flat on the face of the pillar; ' + F82, ...OLY, note: 'Shaft .195 square, pedestal .31, capital 2.64 to 2.87. Place unresolved: 71.22 by Fig. 82, 71.5 by H1549 on the floor. Set on frame 64 aft, 71.32, where the steel has its pillar.'}, g => both(s, k => k.at(place(PILLAR, -INNER, floor), () => {
    pillar(k, CASE.deep);
  })));
  s.part({id: 'smoke/ribs', name: 'Plaster strapwork', parent: 'smoke/ceiling', material: 'plaster', evidence: YARD, ...OLY, note: 'Read on both pictures laid flat, starboard side. The middle strip and the after half of the starboard one are seen whole. That the forward bay ends as the after one does, and that port mirrors starboard, is inferred. Across the side strips the pattern is drawn 4 per cent closer than read, for our walls stand .2 nearer than the pictures have them.'}, g => {
    both(s, k => {
      strip(k, z, {x: MID.aft, y: -LAMPS.side, k: .955, ends: {'-1': {far: MID.aft - 65.10, wall: .49}, 1: {far: SCREEN - MID.aft, screen: .62, past: -.15, next: MID.fore - SCREEN}}});
      strip(k, z, {x: MID.fore, y: -LAMPS.side, k: .955, ends: {'-1': {far: MID.fore - SCREEN, screen: .62}, 1: {far: 85.10 - MID.fore, wall: .37}}});
    });
    strip(g, z, {x: MID.aft, y: 0, top: 2.47, edge: 2.65, ends: {'-1': {far: SCREEN - MID.aft, stop: MID.aft - FIRE - .27}, 1: {far: SCREEN - MID.aft, wall: -.39}}});
  });
  s.part({id: 'smoke/electroliers', name: 'Electroliers', parent: 'smoke/ceiling', material: 'bronze', evidence: YARD + '; sale of Olympic, 1935, lots 419 to 424: eight of nine lights, eleven of five, twenty of three', ...OLY, note: 'Places of the starboard side and the middle are read in the pictures: nine lights in the middle of each large figure, five in the fields inboard, three in those outboard. This makes eight, twelve and eight; the twelve of three lights left over in the sale are put three to a bay, which no picture shows.'}, g => {
    const hang = (n, x, y, h, power) => { g.put('smoke/electrolier-' + n, x, y, h, (x * 7 + y) % 1); g.lamp([x, y, h - .34], [1, .77, .53], power * n, n > 5 ? .22 : .14); };
    const all = (n, x, y, h = z) => { for (const k of y ? [-1, 1] : [1]) hang(n, x, k * y, h, .73); };
    for (const x of [MID.aft, SCREEN - .05]) all(9, x, 0); all(9, SCREEN - .07, LAMPS.passage); for (const x of [MID.aft, MID.fore]) all(9, x, LAMPS.side);
    for (const e of [-1, 1]) { all(5, MID.aft + e * LAMPS.along, 1.97); for (const x of [MID.aft, MID.fore]) { all(5, x + e * LAMPS.along, LAMPS.side - LAMPS.across); all(3, x + e * LAMPS.along, LAMPS.side + LAMPS.across); } }
    for (const [a, b] of BAYS) for (const e of [-1, 0, 1]) all(3, (a + b) / 2 + e * 1.80, 8.95, floor + soffit(a));
  });
}
// The strapwork and its lamps: middles of the large figures along the ship, and how the lamps stand in
// the strips and in the fields between the figures.
const YARD = 'Harland & Wolff H1548 and H1549', MID = {aft: 70.25, fore: 80.2}, LAMPS = {side: 5.73, across: 1.43, along: 2.87, passage: 4.63};
function fittings(s) {
  stands(s);
  const kind = (n, o) => s.kind('smoke/electrolier-' + n, {material: 'bronze', evidence: YARD, ...OLY, label: `Electrolier of ${n} lights`, note: 'Sizes measured by two cameras. Forms of the brass scrolls simplified.'}, g => electrolier(g, o));
  kind(9, {arms: 8}); kind(5, {arms: 4, r: .19, foot: .29, mid: .375, rose: .085, glass: [.05, .14]}); kind(3, {arms: 3, r: .17, foot: .29, mid: 0, rose: .085, glass: [.05, .14]});
}

// Fig. 83 item by item. Seats turn to the table they belong to.
export const arrangement = () => settle(readFigure());

// Everything solid that furniture must keep clear of, as lines with a
// half-thickness.
export function obstacles() {
  const out = [], line = (p, q, r) => { for (const k of [1, -1]) out.push({p: [p[0], p[1] * k], q: [q[0], q[1] * k], r}); };
  for (let i = 1; i < WALL.length; i++) line(WALL[i - 1], WALL[i], T + .05);
  line([FORE, -SIDE], [FORE, 0], T + .05); line([AFT, -SIDE], [AFT, -INNER], T + .05);
  line([FIRE, -INNER], [FIRE, 0], .08); line([AFT, -INNER], [FIRE, -INNER], .08);
  line([BLOCK, -INNER], [BLOCK, 0], .08); line([BLOCK, -INNER], [FORE, -INNER], .08);
  line([SCREEN, -SIDE], [SCREEN, -PLACES.screen.end], PLACES.screen.half);
  line([PILLAR, -INNER], [PILLAR, -INNER], .24);
  line([FIRE, -2.42], [67.75, -2.42], .42); line([67.75, -2.42], [68.5, -1.95], .42);
  return out;
}
export const nearest = (p, {p: a, q: b}) => { const d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2, t = l ? Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l)) : 0; return [a[0] + d[0] * t, a[1] + d[1] * t]; };
// Round footprints that together cover an item.
export function footprint({kind, p, heading}) {
  const c = -Math.sin(heading), s = Math.cos(heading), many = (d, r) => d.map(o => ({p: [p[0] + c * o, p[1] + s * o], r}));
  return kind === 'sofa' ? many([-.44, 0, .44], .36) : kind === 'low' ? many([-.2, .2], .235) : kind === 'tea' ? many([0], .44) : kind === 'cards' ? many([0], .36) : many([0], .335);
}
// The true outline on the floor, backs, studs and splayed legs included:
// half-width, reach behind and reach in front.
const REACH = {saloon: [.435, .495, .375], sofa: [.915, .515, .405], low: [.45, .305, .255], cards: [.355, .355, .355], tea: [.465, .465, .465]};
export function outline({kind, p, heading}) {
  const [w, back, ahead] = REACH[kind], c = Math.cos(heading), s = Math.sin(heading), round = v => Math.sign(v) * Math.sqrt(Math.abs(v));
  return Array.from({length: 24}, (_, k) => {
    const a = k / 24 * 2 * Math.PI, x = round(Math.cos(a)) * (Math.cos(a) < 0 ? back : ahead), y = round(Math.sin(a)) * w;
    return [p[0] + c * x - s * y, p[1] + s * x + c * y];
  });
}
// How far a point has gone into a wall, and the way out. The right side of
// the wall is the side the middle of the item is on.
export function into(q, w, middle) {
  const n = nearest(q, w), d = [w.q[0] - w.p[0], w.q[1] - w.p[1]], l = Math.hypot(...d), t = l ? ((q[0] - w.p[0]) * d[0] + (q[1] - w.p[1]) * d[1]) / l / l : -1;
  if (t > 0 && t < 1) {
    let u = [-d[1] / l, d[0] / l];
    if ((middle[0] - w.p[0]) * u[0] + (middle[1] - w.p[1]) * u[1] < 0) u = [-u[0], -u[1]];
    return {need: w.r - (q[0] - n[0]) * u[0] - (q[1] - n[1]) * u[1], out: u};
  }
  const e = Math.hypot(q[0] - n[0], q[1] - n[1]), g = len(middle, n) || 1;
  return {need: w.r - e, out: [(middle[0] - n[0]) / g, (middle[1] - n[1]) / g]};
}
// How far two footprints must stay apart. Arms go a little under a table.
export const clear = (a, b) => ['low', 'cards', 'tea'].includes(a) !== ['low', 'cards', 'tea'].includes(b) ? -.06 : .01;

// The figure is small, so its marks can overlap a wall or each other by a
// hand's breadth once drawn at true size. Ease them apart and keep a record.
function settle(items) {
  const walls = obstacles();
  for (const i of items) i.from = [...i.p];
  for (let round = 0; round < 400; round++) {
    let worst = 0;
    const push = (i, dx, dy) => { i.p = [i.p[0] + dx, i.p[1] + dy]; };
    for (const i of items) for (const w of walls) {
      if (len(i.p, nearest(i.p, w)) > 1.3) continue;
      const hit = outline(i).map(q => into(q, w, i.p)).sort((a, b) => b.need - a.need)[0];
      if (hit.need > 0) { worst = Math.max(worst, hit.need); push(i, hit.out[0] * hit.need * .6, hit.out[1] * hit.need * .6); }
    }
    for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
      if (len(items[a].p, items[b].p) > 1.7) continue;
      for (const f of footprint(items[a])) for (const h of footprint(items[b])) {
        const d = Math.hypot(f.p[0] - h.p[0], f.p[1] - h.p[1]), need = f.r + h.r + clear(items[a].kind, items[b].kind) - d;
        if (need <= 0) continue;
        worst = Math.max(worst, need);
        const u = [(f.p[0] - h.p[0]) / (d || 1) * need * .3, (f.p[1] - h.p[1]) / (d || 1) * need * .3];
        push(items[a], ...u); push(items[b], -u[0], -u[1]);
      }
    }
    if (worst < .004) break;
  }
  for (const i of items) i.moved = len(i.p, i.from);
  return items;
}

function readFigure() {
  const items = readings.smoke.arrangement, S = (FORE - AFT) / (1111 - 355);
  const at = i => [AFT + (i.point[0] - 355) * S, (429 - i.point[1]) / i.pxPerM];
  const tables = items.filter(i => ['low', 'cards', 'tea'].includes(i.kind)).map(i => ({i, p: at(i)}));
  return items.filter(i => i.kind !== 'hearth').map((i, n) => {
    const p = at(i), seat = i.kind === 'saloon' || i.kind === 'sofa';
    let heading = Math.PI / 2 * (i.turn + 1);
    if (seat) {
      const t = tables.map(t => ({t, d: len(t.p, p)})).sort((a, b) => a.d - b.d)[0];
      const to = Math.atan2(t.t.p[1] - p[1], t.t.p[0] - p[0]);
      if (i.kind === 'saloon' && t.d < 1.35) heading = to;
      else { const turned = [0, 1, 2, 3].map(k => heading + k * Math.PI / 2).filter((_, k) => i.kind === 'saloon' || k % 2 === 0); heading = turned.sort((a, b) => Math.cos(b - to) - Math.cos(a - to))[0]; }
    }
    return {n, kind: i.kind, p, heading};
  });
}
// What the pictures say of the marks in Fig. 83. The small tables against the screens, with a seat at each end, are
// the four double writing tables and eight revolving chairs of the sale (H1548 shows one chair at 75.76, 6.45; the
// figure has 75.89, 6.28). The floor to starboard, forward of the screen, is clear in H1548.
export function byPicture({kind, p}) {
  const [x, y] = [p[0], Math.abs(p[1])];
  if (y > 5.9 && y < 8.1 && Math.abs(x - SCREEN) < .95) return kind === 'low' ? 'writing' : kind === 'saloon' ? 'captain' : 'as marked';
  // Two chairs of the figure would stand in that picture. The table between them and the seats in the bay lie outside its frame and stay.
  return kind === 'saloon' && p[1] < -INNER && p[1] > -7.6 && x > SCREEN && x < 79.2 ? 'clear' : 'as marked';
}
function furnish(s) {
  const all = arrangement(), list = all.filter(i => byPicture(i) === 'as marked'), names = {saloon: 'Tub chair', sofa: 'Settee', low: 'Long table', cards: 'Card table', tea: 'Round table'};
  s.part({id: 'smoke/furniture', name: 'Furniture', parent: 'smoke/floor', material: 'smokeCloth', evidence: F83, ...OLY});
  s.part({id: 'smoke/furniture/writing', name: 'Writing tables and revolving chairs', parent: 'smoke/furniture', material: 'mahogany', evidence: `${PLATES}; ${F83}; lots 438 to 440 of the ${SALE}: four tables, eight chairs`, ...OLY, note: 'Stand-ins. A table on each face of each screen and a chair at either end of it.'}, g => {
    for (const t of all.filter(i => byPicture(i) === 'writing')) {
      const e = Math.sign(t.p[0] - SCREEN), x = SCREEN + e * (PLACES.screen.half + .065 + WRITING.d / 2), y = Math.sign(t.p[1]) * (PLACES.screen.end + .92);
      g.put('smoke/writing-table', x, y, floor + .004);
      g.put('smoke/writing-lamp', x, y, floor + .004 + WRITING.h + .185); g.lamp([x, y, floor + WRITING.h + .49], [1, .77, .53], 1.6, .08);
      for (const k of [-1, 1]) g.put('smoke/captains-chair', x, y + k * (WRITING.w / 2 + CHAIR.r + .005), floor + .004, -k * Math.PI / 2 + .35 * e * k);
    }
  });
  s.part({id: 'smoke/furniture/service-stand', name: 'Service stand', parent: 'smoke/furniture', material: 'mahogany', evidence: 'H1548', ...OLY, note: 'Stand-in. It stands before the block to starboard, 75.6 to 77.2 along the ship.'}, g => g.put('smoke/service-stand', BLOCK + .335, -INNER - .19 - STAND.d / 2, floor + .004));
  for (const {n, kind, p, heading, moved} of list) {
    s.part({id: `smoke/furniture/${kind}-${n}`, name: names[kind], parent: 'smoke/furniture', material: kind === 'saloon' || kind === 'sofa' ? 'smokeCloth' : 'mahogany', evidence: `${F83} for place; ${F82} for form`, ...OLY, note: moved > .05 ? `Eased ${Math.round(moved * 100)} cm from its mark in the figure to clear what stands beside it.` : undefined}, g => {
      g.step = .3;
      g.at(place(p[0], p[1], floor + .004, heading), () => {
        if (kind === 'saloon') tub(g, {w: .66, d: .68, hb: .90}); // .94 to .96 over the roll in H1548
        else if (kind === 'sofa') tub(g, {w: 1.6, d: .74, hb: .94, n: 6, sweep: .55, legs: 3});
        else if (kind === 'low') table(g, {w: .85, l: .46, h: .66, laid: n % 3 === 0 ? glasses : null});
        else if (kind === 'tea') table(g, {round: .88, laid: glasses});
        else table(g, {w: .66, l: .66, laid: n % 2 ? service : glasses});
      });
    });
  }
}
