// What belongs to the outside of the after deck houses and of the open promenades and
// was missing: round-headed windows and iron doors where the photographs have them
// (house-plan.mjs), lamps on the walls, trunks and lift house over the second-class
// entrance, porches, rails on the roofs, the gangway to funnel 3, and on A the posts on
// their frames with canvas, line and scuppers. Owner's notes 14, 19 to 26, 29 and 31.
//
// Sizes were read with fresh/crew/tools/houses-rect.py from the pictures named in
// `evidence`. What a picture shows on one side only is mirrored and says so.
import {place, mix, addMaterial} from './core.mjs';
import {plan, deckZ, raisedAt, spans, ladderGates} from './plan.mjs';
import {ENTRY_HOUSE} from './photo-places.mjs';
import {WALL_LAMPS, TRUNKS, LIFT_HOUSE} from './house-plan.mjs';
import {surface, rail, rounded, upright, AFTER} from './topside.mjs';
import {onWall} from './fittings.mjs';
import {aHalf, edgeHalf, half, lettering} from './sheets.mjs';
import {hullHalf} from './readings.mjs';
import {FRAMES, LIGHT, UNDER_A} from './steel.mjs';
import {SWEEPS, B_HALF, RAIL} from './side.mjs';

const WHITE = 'store/gloss-white~1', TEAK = 'store/teak', VOID = 'store/void', IRON = 'store/iron-japanned~2', NARA = 'NARA 5722336', PLATE = .049;
const CHEST_AT = 62.6; // its after face
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), z = x => deckZ('boat', x), house = plan.houses.boat;
// Untreated cotton duck, paler than the covers on the hatches: st0386 has it nearly
// as light as the paint.
addMaterial('sailcloth', {tint: [.70, .67, .59], tex: 'canvas', size: .8, rough: .92, bump: .4, known: 'Tone by st0386; hue inferred'});
const twice = (s, draw) => { const m = s.material; draw(s, -1); s.material = m; s.at(place(0, 0, 0, 0, {mirror: true}), () => draw(s, 1)); s.material = m; };

// ------------------------------------------------------------ walls and windows

const under = (x, y) => house.roofs.some(r => x > r.a && x < r.b && y > r.lo && y < r.hi);
// A wall with the weather on the right hand of p to q, moved out to the face of its plate.
export function outside({p, q}, off = PLATE) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const swap = under(m[0] + e[1] * .3, m[1] - e[0] * .3), [a, b, k] = swap ? [q, p, -1] : [p, q, 1], out = [e[1] * k, -e[0] * k];
  return {p: a.map((v, i) => v + out[i] * off), q: b.map((v, i) => v + out[i] * off), l, out};
}
export const plainWindows = () => house.walls.filter(w => Math.max(w.p[0], w.q[0]) < 116 && w.opening?.type === 'window' && (w.opening.housed || w.opening.glass === 'void'));
// The after wall of A, which faces aft. What stands in it: trades/deck-windows.mjs.
export const endWindows = () => plan.houses.A.walls.filter(w => w.p[0] < 54 && w.opening?.housed && w.opening.type === 'window');

const arc = (w, h, r = w / 2, n = 16) => range(0, Math.PI, n).map(t => [r * Math.cos(t), h - w / 2 + r * Math.sin(t)]);
// The two patterns of `panes` in house-plan.mjs. +y is inward.
export const ROWS = 3;
function archWindow(g, w, h, panes = 'fan') {
  // Frame: in st0394 the dark border is an eighth of the breadth of the window with two lights.
  const two = panes === 'two', f = two ? .070 : .045, r = w / 2, spring = h - r, c = two ? .05 : 0;
  // Outline set in by q, with a radius k in the corners of its foot.
  const outline = (q, k) => { const x = r - q, turn = k ? range(0, Math.PI / 2, 4) : [0]; return [...turn.map(t => k ? [x - k + k * Math.sin(t), q + k - k * Math.cos(t)] : [x, q]), ...arc(w, h, x), ...turn.map(t => k ? [k - x - k * Math.cos(t), q + k - k * Math.sin(t)] : [-x, q])]; };
  // Two millimetres clear of the hole: the jamb of the wall lay in one plane with it.
  const big = outline(.002, c), small = outline(f, c && .02), ring = (a, y) => a.map(([u, v]) => [u, y, v]);
  // The pair by the engine skylight is dark to the edge in st0393 and st0394: no brown frame is to be told from the glass.
  g.mat(two ? 'store/black-paint' : 'teakTrim'); // by the engine skylight frame and glass print alike, black, in st0393 and st0394: dark teak came out red-brown beside the white. One closed body: two sheets in one place, as `both` lays them, showed the one that looks inward.
  g.loft([ring(big, .044), ring(big, -.006), ring(small, -.003), ring(small, .044), ring(big, .044)], {closeU: true, creaseRow: [1, 2, 3]});
  if (two) {
    g.box([f - r, .013, spring - .021], [r - f, .037, spring + .021], {});
    // The hole in the plate is square at its foot.
    g.mat('white'); for (const k of [-1, 1]) g.fill([[k * r, 0], ...range(0, Math.PI / 2, 4).map(t => [k * (r - c + c * Math.cos(t)), c - c * Math.sin(t)])], ([u, v]) => [u, .004, v], {step: 1});
  } else {
    const row = (spring - f) / ROWS, s = r / 3 + .012, q = Math.PI / 3, R = r - f + .004;
    for (const u of [-r / 3, r / 3]) g.box([u - .011, .014, f], [u + .011, .034, spring], {});
    for (let i = 1; i <= ROWS; i++) g.box([f - r, .013, f + i * row - .011], [r - f, .035, f + i * row + .011], {});
    // Small arch over the middle light, and the two rays from it to the frame.
    const bar = [[.013, -.011], [.013, .011], [.035, .011], [.035, -.011], [.013, -.011]], O = flip => ({flip, creaseRow: [1, 2, 3]});
    g.loft(bar.map(([y, d]) => range(0, Math.PI, 10).map(t => [(s + d) * Math.cos(t), y, spring + (s + d) * Math.sin(t)])), O(true));
    for (const e of [-1, 1]) g.loft(bar.map(([y, d]) => [s, R].map(a => [e * (a * Math.cos(q) - d * Math.sin(q)), y, spring + a * Math.sin(q) + d * Math.cos(q)])), O(e < 0));
  }
  g.mat('glass'); g.fill(small, ([u, v]) => [u, .024, v], {step: .4, uv: ([u, v]) => [u, v]});
  // From within the hole is square: a board fills it above the arch.
  g.mat('white'); for (const k of [-1, 1]) for (const flip of [false, true]) g.fill([[k * r, spring], [k * r, h], [0, h], ...arc(w, h).filter(([u]) => u * k >= -1e-6).sort((a, b) => k * (a[0] - b[0]))], ([u, v]) => [u, flip ? .049 : .046, v], {step: 1, flip});
}
// The square one of the officers' mess: frame, one upright bar, glass. In st0386 it is a dark
// square and no more; its bars are inferred.
function squareWindow(g, w, h, f = .045) {
  const r = w / 2 - .002, ring = (q, y) => [[-r + q, y, q], [r - q, y, q], [r - q, y, h - .002 - q], [-r + q, y, h - .002 - q]];
  g.mat('teakTrim'); g.loft([ring(.002, .044), ring(.002, -.006), ring(f, -.003), ring(f, .044), ring(.002, .044)], {closeU: true, creaseRow: [1, 2, 3]});
  g.box([-.013, .013, f], [.013, .035, h - .002 - f], {});
  g.mat('glass'); g.fill(ring(f, 0).map(([u, , v]) => [u, v]), ([u, v]) => [u, .024, v], {step: .4, uv: ([u, v]) => [u, v]});
}
// A low opening with iron blades. What lay behind no picture shows.
function louvres(g, w, h) {
  g.mat(VOID); for (const back of [false, true]) g.quad([-w / 2, .055, 0], [w, 0, 0], [0, 0, h], {step: 2, back});
  g.mat(IRON); const n = Math.round(h / .1); for (let i = 0; i < n; i++) g.at(place(0, .03, (i + .5) * h / n, 0), () => g.fill([[-.024, .02], [.02, -.03], [.024, -.026], [-.02, .024]], ([y, v]) => [-w / 2, y, v], {step: 1})), g.box([-w / 2, .012, (i + .5) * h / n - .018], [w / 2, .034, (i + .5) * h / n - .010], {});
}

function windows(s) {
  s.part({id: 'houses/windows', name: 'Round-headed windows of the after houses', parent: 'deck/boat', material: 'teakTrim', evidence: 'st0386 for the houses of funnel 3 and of the engine skylight; st0393 and st0394 for their after ends; st0249, st0395 and st0256 for the second-class entrance', status: 'photograph', note: 'Panes: Rau’s photograph of Olympic has three rows and a fan in the second-class house, and two lights in the after wall by the engine skylight. In the house of funnel 3 and the engineers’ smoking room they follow the gymnasium: inferred.', region: 'out-houses'}, g => {
    // The low openings by funnel 4 count from the raised roof the house stands on. Its middle has
    // no floor of its own, so they were hung .93 too low, behind the plate.
    for (const w of plainWindows()) { const f = outside(w), o = w.opening, x = (f.p[0] + f.q[0]) / 2; g.at(onWall(f.p, f.q, f.l / 2, deckZ('boat', x) + (o.glass === 'void' ? raisedAt('boat', 74, 2.5) : 0) + o.sill), () => o.glass === 'void' ? louvres(g, f.l, o.height) : o.arched ? archWindow(g, f.l, o.height, o.panes) : squareWindow(g, f.l, o.height)); }
  });
  // The weather side of the gymnasium's windows, and what stands in the after wall of A:
  // trades/deck-windows.mjs.
  // Under the after edge of the boat deck: two plain white posts without a foot, and to
  // starboard a dark down pipe. All three read in st0374; the pipe to port is mirrored.
  s.part({id: 'houses/a-end-posts', name: 'Posts and down pipes at the after end of A', parent: 'deck/A', material: 'white', evidence: 'st0374 by its own camera; the port post also in st0373', status: 'photograph', note: 'The pipe to port is mirrored (inferred).', region: 'out-houses', net: ['waste/decks/p/after-end', 'waste/decks/s/after-end']}, g => {
    const run = (x, y, r) => g.tube([[x, y, deckZ('A', x) - .01], [x, y, deckZ('boat', x) - .02]], r, 14);
    g.mat('white'); run(51.3, 3.32, .04); run(51.35, -3.46, .04); g.mat(IRON); for (const y of [-9.92, 9.92]) run(51.4, y, .04);
  });
  // The hand rails between the windows are in trades/deck-walls.mjs.
}

// The lamp itself is props/deck-wall-lamp.mjs. Its screen, where it has one, is always
// on the side of the bridge.
export const LAMP = {r: .115, off: .17};
function lamps(s) {
  s.part({id: 'houses/wall-lamps', name: 'Lamps on the walls of the deck houses', parent: 'deck/boat', material: IRON, evidence: 'Each by the picture named in WALL_LAMPS (house-plan.mjs): st0386, st0393, st0394, st0400, st0403, st0249, st0256; one by Rau, Olympic', status: 'photograph', region: 'out-lamps'}, g => {
    for (const l of WALL_LAMPS) {
      const off = l.on ?? PLATE, x = l.x + l.out[0] * off, y = l.y + l.out[1] * off, h = z(l.x) + l.h;
      g.put('prop/deck-wall-lamp', x, y, h, Math.atan2(l.out[1], l.out[0]), {with: {screen: !!l.hood, pipe: !!l.pipe, hand: l.out[1] > 0 ? -1 : 1}}); g.lamp([x + l.out[0] * .3, y + l.out[1] * .3, h], [1, .74, .45], 1.1, .08);
    }
  });
}

// ------------------------------------------------- over the second-class entrance

function entrance(s) {
  s.part({id: 'houses/entrance-trunks', name: 'Air trunks on the second-class entrance', parent: 'upper/roofs', material: WHITE, net: ['air/duct/v-aft/side/p', 'air/duct/v-aft/side/s'], evidence: 'st0249 and st0331 (both of them), st0395 (port), st0386: place, height and the wide mouth aft', status: 'photograph', note: 'What closed the mouth within is not known.', region: 'out-houses'}, g => twice(g, h => {
    const T = TRUNKS, M = T.mouth, f = surface(T.a + .3, 2), x = T.a; h.mat(WHITE);
    h.box([x + .14, -T.hi, f - .02], [T.b, -T.lo, f + T.h], {bevel: .015});
    h.box([x, -T.hi, f - .02], [x + .15, -M.hi, f + T.h], {bevel: .008}); h.box([x, -M.lo, f - .02], [x + .15, -T.lo, f + T.h], {bevel: .008});
    h.box([x, -M.hi - .01, f - .02], [x + .15, -M.lo + .01, f + M.foot], {}); h.box([x, -M.hi - .01, f + M.head], [x + .15, -M.lo + .01, f + T.h], {});
    h.box([x - .03, -T.hi - .03, f + T.h - .01], [T.b + .03, -T.lo + .03, f + T.h + .03], {bevel: .012});
    h.mat(VOID); h.quad([x + .135, -M.lo, f + M.foot], [0, M.lo - M.hi, 0], [0, 0, M.head - M.foot], {step: 2});
    // No blades: st0395, near by, has one plain dark field from edge to edge (note 31). Nine pale ones were inferred here.
  }));
  s.part({id: 'houses/lift-house', name: 'House over the second-class lift', parent: 'upper/roofs', material: WHITE, evidence: 'st0249, st0331 and st0386; it stands over the lift of the plan', status: 'photograph', note: 'Door aft and round light to starboard are seen as dark shapes; their fittings are inferred.', region: 'out-houses'}, g => {
    const L = LIFT_HOUSE, f = surface(L.a + .3, 0), D = L.door; g.mat(WHITE);
    g.box([L.a, -L.half, f - .02], [L.b, L.half, f + L.h], {bevel: .012}); g.box([L.a - .05, -L.half - .05, f + L.h - .02], [L.b + .05, L.half + .05, f + L.h + .04], {bevel: .015});
    // White: dark in st0249, where it stood open, but not to be told from the wall in st0395.
    g.box([L.a - .03, D.y - D.w / 2 - .04, f + .1], [L.a, D.y + D.w / 2 + .04, f + D.h + .14], {bevel: .006}); g.box([L.a - .042, D.y - D.w / 2, f + .12], [L.a - .028, D.y + D.w / 2, f + D.h + .1], {bevel: .004});
    g.mat('brass'); g.tube([[L.a - .08, D.y - D.w / 2 + .07, f + .95], [L.a - .04, D.y - D.w / 2 + .07, f + .95]], .016, 8, {caps: true});
    g.mat(IRON); g.tube([[L.light.x, -L.half, f + L.light.h], [L.light.x, -L.half - .03, f + L.light.h]], L.light.r, 20, {caps: true}); g.mat('portInside'); g.tube([[L.light.x, -L.half - .03, f + L.light.h], [L.light.x, -L.half - .034, f + L.light.h]], L.light.r - .035, 20, {caps: true});
  });
  // The porches and their signs are in trades/deck-walls.mjs.
  s.part({id: 'houses/entrance-chest', name: 'Chest on the wall of the second-class entrance', parent: 'deck/boat', material: WHITE, evidence: 'st0393: starboard side only', status: 'photograph', note: 'Along the wall to .3; what it held is unknown.', region: 'out-houses'}, g => g.put('prop/deck-chest', CHEST_AT, -3.16 - PLATE, z(CHEST_AT)));
  s.part({id: 'houses/entrance-roof-rail', name: 'Rail on the roof of the second-class entrance', parent: 'upper/roofs', material: WHITE, evidence: 'Rau, Olympic, and st0249: two rods, stanchions 1.30 apart; rods at 31.35 and 31.78 by Rau, were .16 higher', status: 'photograph', region: 'out-houses'}, g => { const b = ENTRY_HOUSE.b - .12; rail(g, rounded([[TRUNKS.b + .06, -3.04], [b, -3.04], [b, 3.04], [TRUNKS.b + .06, 3.04]], .4).map(([x, y]) => [x, y, surface(Math.min(x, b), Math.sign(y) * Math.min(Math.abs(y), 3.1))]), {h: .84, bars: [.41, .84], every: 1.3, curved: true}); });
}
const LETTERS = {'2': [[[0, .8], [.12, .96], [.35, 1], [.56, .9], [.58, .68], [0, 0], [.62, 0]]], D: [[[0, 0], [0, 1], [.35, 1], [.62, .78], [.62, .22], [.35, 0], [0, 0]]], S: [[[.6, .84], [.45, .98], [.18, .98], [.02, .82], [.06, .6], [.52, .42], [.6, .2], [.45, .02], [.16, .02], [0, .18]]], H: [[[0, 0], [0, 1]], [[.66, 0], [.66, 1]], [[0, .5], [.66, .5]]], K: [[[0, 0], [0, 1]], [[.62, 1], [0, .42]], [[.2, .6], [.66, 0]]], F: [[[0, 0], [0, 1], [.6, 1]], [[0, .52], [.48, .52]]], B: [[[0, 0], [0, 1], [.4, 1], [.58, .88], [.58, .64], [.4, .53], [0, .53]], [[.4, .53], [.64, .4], [.64, .14], [.42, 0], [0, 0]]], W: [[[0, 1], [.24, 0], [.48, .8], [.72, 0], [.96, 1]]]};
const GLYPH = {A: .84, N: .75, C: .8, L: .6, V: .8, E: .62, R: .7, P: .64, O: .9, T: .8, I: .2}, wideOf = c => c === ' ' ? .5 : LETTERS[c] ? Math.max(...LETTERS[c].flat().map(p => p[0])) : GLYPH[c] ?? .5;
// Any words as strokes on a plane. `at` takes (across, up) in metres; width in letters.
export const wordWidth = (t, gap = .28) => [...t].reduce((s, c) => s + wideOf(c) + gap, -gap);
export function words(g, text, at, size, {weight = .17, gap = .28, squeeze = 1} = {}) {
  let x = -wordWidth(text, gap) / 2;
  for (const c of text) {
    if (LETTERS[c]) for (const line of LETTERS[c]) for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / l * weight / 2, (q[0] - p[0]) / l * weight / 2], e = [(q[0] - p[0]) / l * weight * .35, (q[1] - p[1]) / l * weight * .35];
      const c4 = [[p[0] - n[0] - e[0], p[1] - n[1] - e[1]], [q[0] - n[0] + e[0], q[1] - n[1] + e[1]], [q[0] + n[0] + e[0], q[1] + n[1] + e[1]], [p[0] + n[0] - e[0], p[1] + n[1] - e[1]]].map(([u, v]) => at((x + u) * size * squeeze, v * size)), a = c4.map(([P, N]) => g.vertex(P, N, [0, 0])); g.tri(a[0], a[1], a[2]); g.tri(a[0], a[2], a[3]);
    } else if (c !== ' ') { const from = x; lettering(g, c, (u, v) => at((from + u) * size * squeeze, v * size), {weight, gap: 0}); }
    x += wideOf(c) + gap;
  }
}

// --------------------------------------------------- roofs, gangway and ladders

export const GANGWAY = {a: 102.3, b: 106.2, on: 108.9 /* the shell of funnel 3 begins at 109.19 beside its inner edge */, y: -1.6, half: .38, knee: 103.9, drop: .50, lift: .24};
function roofs(s) {
  const gym = house.roofs.find(r => r.id === 'gymnasium');
  s.part({id: 'houses/gymnasium-roof-rail', name: 'Rail on the roof of the gymnasium', parent: 'upper/roofs', material: WHITE, evidence: 'st0386 and st0400 (Titanic): two thin rods, 1.05 high, stanchions 1.3 apart, along the outer edge', status: 'photograph', note: 'Along the after end inferred.', region: 'out-houses'}, g => rail(g, rounded([[gym.b - .12, gym.lo + .10], [gym.a + .10, gym.lo + .10], [gym.a + .10, gym.hi - .15]], .5).map(([x, y]) => [x, y, surface(x, y)]), {h: 1.05, bars: [.53, 1.05], every: 1.3, curved: true}));
  // The eave of the gymnasium is in trades/deck-walls.mjs.
  // The gangway from house to house at the height of the roofs, open below: owner's note
  // 22. st0386 shows two dark lines with sky between, the upper dead level and going on over the
  // casing towards the funnel (to px 1312). It was drawn with an arch below and a camber above. How far in it lay is not to be seen.
  s.part({id: 'houses/gangway', name: 'Gangway from the engine skylight to funnel 3', parent: 'upper/roofs', material: 'steelGrey', evidence: 'st0386 (Titanic, 11 April 1912)', status: 'photograph', note: 'Its distance from the middle line and its breadth are inferred.', region: 'out-houses'}, g => {
    const G = GANGWAY, y = [G.y - G.half, G.y + G.half], level = Math.max(surface(102.2, G.y), surface(106.6, G.y), surface(G.on, G.y)) + .10, top = () => level, xs = range(G.a - .15, G.b + .15, 10), all = [...xs, G.on];
    g.mat(IRON); for (const v of y) g.loft([[-.02, -.075], [-.02, .02], [.02, .02], [.02, -.075]].map(([o, k]) => all.map(x => [x, v + o, top(x) + k])), {closeU: false, both: true, creaseRow: [1, 2]});
    g.mat(TEAK); for (let x = all[0] + .02; x < G.on - .1; x += .115) g.box([x, y[0] + .017, top(x + .04) - .02], [x + .085, y[1] - .017, top(x + .04) + .012], {});
    // The lower bar, st0386 enlarged: level from the after end to x 103.9, then straight up towards the fore end,
    // and a stout upright where it begins. The hangers are too thin to show there (.024) and inferred.
    const low = x => top(x) - G.drop + G.lift * Math.max(0, (x - G.knee) / (G.b - G.knee));
    g.mat(IRON); for (const v of y) { g.tube([G.a, G.knee, G.b].map(x => [x, v, low(x)]), .028, 6); for (const t of [.27, .52, .77]) { const x = mix(G.a, G.b, t); g.tube([[x, v, top(x) - .05], [x, v, low(x)]], .012, 5); } g.box([G.a + .04, v - .05, top(G.a) - .68], [G.a + .14, v + .05, top(G.a) + .02], {}); }
    for (const x of [G.b + .8, G.on - .2]) for (const v of y) g.box([x - .03, v - .03, surface(x, v) - .01], [x + .03, v + .03, top(x) - .05], {});
  });
  s.part({id: 'houses/ladders', name: 'Upright ladders on the ends of the houses', parent: 'upper/ladders', material: WHITE, evidence: 'st0393 and st0394: on the after end by the engine skylight, both sides, and on that of the house of funnel 4', status: 'photograph', region: 'out-houses'}, g => {
    for (const [x, y] of [[94.172, -3.34], [94.172, 3.34], [71.314, -2.22]]) upright(g, {x: x - PLATE - .11, y, foot: surface(x - .15, y), head: surface(x + .2, y) - .10, out: -1, slim: true}); // the heads stop under the edge of the roof
  });
}

// ------------------------------------------------------- the open promenades

// Posts stand on every third frame, in the line of the bulwark and on its rail, both on A
// and on B: st0386, all of them within .1; the frames by steel.mjs. At frame 28 aft the
// expansion joint comes up and a plate half a metre broad stands there instead (note 23).
const at = name => FRAMES.find(f => f.name === name).x;
export const JOINT = at('28A');
export const A_FRAMES = [...['2F', '2A', '5A', '8A', '11A', '14A', '17A', '20A', '23A', '26A'].map(at), ...range(30, 81, 17).map(n => at(n + 'A'))].filter(x => x > plan.weather.A.a + .3 && x < SWEEPS.aAft.open + .3);
export const B_FRAMES = [81, 78, 84, 87, 90, 93, 96].map(n => at(n + 'A')).filter(x => x < SWEEPS.bAft.open - .3 && x > plan.weather.A.a - .3).sort((a, b) => a - b);
const POST = {half: .065, thick: .014, deep: .13, round: .21, web: .018, eye: 2.16};
// A tee: a narrow flat outside, and inboard of it a web .13 deep that turns under the
// deck in a round and becomes the bracket of the beam. st0399, close by, shows this
// round inboard only and none along the ship; the lap on the beam lies .36 in (deck-a,
// camera st0399e: web 14.205 to 14.335, round .21, the upright line of the lap at 13.975).
function post(h, x, y, foot, top, beam, {half: w = POST.half} = {}) {
  const {thick: T, deep: D, round: R, web} = POST; h.box([x - w, y, foot], [x + w, y + T, top], {step: .7});
  const low = top - beam, ring = [[T, foot], [D, foot], ...range(0, Math.PI / 2, 7).map(t => [D + R * (1 - Math.cos(t)), low - R + R * Math.sin(t)]), [D + R + .02, low], [D + R + .02, top], [T, top]];
  for (const u of w > .2 ? [-w + .05, w - .05] : [0]) {
    for (const flip of [false, true]) h.fill(ring, ([v, t]) => [x + u + (flip ? -web : web) / 2, y + v, t], {step: .7, flip});
    h.loft([-web, web].map(v => ring.slice(1, -1).map(([q, t]) => [x + u + v / 2, y + q, t])), {both: true});
  }
}
// Under the rail of A: at every post the web goes on down and draws in toward the plating
// in a curve that begins .62 up; on each frame between stands an angle, its flange on
// the plating and its web .09 deep standing in, .97 high at the plate with the head cut
// to a slope, and its foot drawn in likewise. All from st0399 by the camera st0399e
// (deck-a); the last .15 over the deck lie in the dark and follow the curve.
export const RAIL_A = RAIL.top;
export const STIFF = {deep: .09, head: [.83, .97], flange: .075, post: {deep: POST.deep, from: .62, to: .25, foot: .045}, angle: {from: .40, to: .06, foot: .045}};
const drawnIn = (deep, {from, to, foot}) => [[foot, 0], ...range(0, 1, 6).map(t => [deep - (deep - foot) * (1 - t) ** 2, to + (from - to) * t])];
export function stiffener(h, x, y, z0, post) {
  const web = POST.web, S = STIFF, edge = post ? [...drawnIn(S.post.deep, S.post), [S.post.deep, RAIL.top - RAIL.cap]] : [...drawnIn(S.deep, S.angle), [S.deep, S.head[0]], [.036, S.head[1]]], ring = [[.03, 0], ...edge, [.03, edge.at(-1)[1]]];
  for (const flip of [false, true]) h.fill(ring, ([v, t]) => [x + (flip ? -web : web) / 2, y + v, z0 + t], {step: .6, flip});
  h.loft([-web / 2, web / 2].map(u => edge.map(([v, t]) => [x + u, y + v, z0 + t])), {both: true});
  if (!post) h.box([x + web / 2, y + .029, z0], [x + S.flange, y + .038, z0 + S.head[1]], {step: 1, skip: '-y'});
}
export function stiffeners(h, from, to) {
  const posts = [...A_FRAMES, JOINT]; h.mat('white');
  // At the joint two webs stand with the gap between them, as in the post above.
  for (const {x} of FRAMES) if (x >= from && x <= to) for (const u of x === JOINT ? [-.21, .21] : [0]) stiffener(h, x + u, -edgeHalf(x), deckZ('A', x), posts.includes(x));
}
export function promenades(s) {
  const FOOT = RAIL_A - .01, under = x => deckZ('boat', x) - .02, yA = x => -edgeHalf(x) - .002, zA = x => deckZ('A', x), zB = x => deckZ('B', x);
  s.part({id: 'upper/a-posts', name: 'Posts of the A promenade', parent: 'deck/A', material: 'white', evidence: 'st0386, every one to starboard, on every third frame; st0399 (Titanic) for the form', status: 'photograph', note: 'Port mirrored: st0333 agrees as far as it shows them.'}, () => twice(s, h => {
    for (const x of A_FRAMES) post(h, x, yA(x), zA(x) + FOOT, under(x), LIGHT.deep); post(h, JOINT, yA(JOINT) + .001, zA(JOINT) + FOOT, under(JOINT), LIGHT.deep, {half: .26});
  }));
  s.part({id: 'upper/b-posts', name: 'Posts of the second-class promenade', parent: 'deck/B', material: 'white', evidence: 'st0386: two in the clear, on frames 78 and 81 aft; the others on every third frame inferred', status: 'photograph'}, () => twice(s, h => { for (const x of B_FRAMES) post(h, x, -half(x, zB(x) + .8) + .02, zB(x) + 1.03, zA(x) - .02, UNDER_A.deep); }));
  // A line through ring bolts 2.16 over the deck, on the OUTER side of the posts: in
  // st0399 it passes behind each post, and the ring, .065 across, shows beyond the
  // flange. It hangs in kinks as a used rope does. That it held the canvas is inferred.
  s.part({id: 'upper/a-weather-line', name: 'Line along the posts of A', parent: 'upper/a-posts', material: IRON, evidence: 'st0399 (Titanic)', status: 'photograph'}, () => twice(s, h => {
    const list = [...A_FRAMES, JOINT].sort((a, b) => a - b); h.mat(IRON); const E = POST.eye, Y = x => yA(x) - .042, SAG = [[.2, .010], [.37, .035], [.46, .037], [.7, .018], [1, 0]], path = list.flatMap((x, i) => i ? SAG.map(([t, d]) => { const u = mix(list[i - 1], x, i % 2 ? t : t < 1 ? 1 - SAG.find(q => q[0] === t)[0] : 1); return [u, Y(u), zA(u) + E - d]; }).sort((a, b) => a[0] - b[0]) : [[x, Y(x), zA(x) + E]]);
    h.tube(path, .006, 5); for (const x of list) { const c = [x, Y(x), zA(x) + E]; h.tube(range(0, 2 * Math.PI, 14).map(t => [c[0], c[1] + .027 * Math.cos(t), c[2] + .027 * Math.sin(t)]), .0055, 6); h.tube([[x, yA(x) + .002, c[2]], [x, c[1] + .027, c[2]]], .008, 6); }
  }));
  // Weather cloths under the edge of the boat deck, from the double post forward to the
  // sweep: a pale band .6 deep whose foot hangs in shallow bows. st0386, at sea on
  // 11 April; in Stuart, on the 10th, they are rolled up. To port none hangs:
  // st0399 looks along the same bays there and has clear sky up to the deck's edge.
  s.part({id: 'upper/a-cloths-starboard', name: 'Weather cloths of A, partly let down', parent: 'deck/boat', material: 'canvas', evidence: 'st0386 (11 April 1912), starboard; rolled up in Stuart, 10 April; none to port in st0399', status: 'photograph', note: 'They belong to the ship at sea. That they hang outside the posts is inferred.'}, () => s.at(place(0, 0, 0, 0, {mirror: false}), () => {
    const ends = [at('26A'), ...A_FRAMES.filter(x => x > at('26A') + .1), SWEEPS.aAft.whole].sort((a, b) => a - b); s.mat('sailcloth');
    for (let i = 1; i < ends.length; i++) { const [a, b] = [ends[i - 1] + .005, ends[i] - .005], n = 18, dip = .05 + .045 * Math.abs(Math.sin(i * 2.4)), y = (x, t, u) => yA(x) - .016 - .022 * t * (1 + Math.sin(u * 11 + i)), foot = u => .52 + dip * Math.sin(Math.PI * u) + .02 * Math.sin(u * 17 + i * 2);
      const rows = [0, .25, .5, .75, 1].map(t => range(0, 1, n).map(u => { const x = mix(a, b, u); return [x, y(x, t, u), deckZ('boat', x) - .12 - (foot(u)) * t]; })); s.loft(rows, {both: true, uv: (r, c) => [c / n * (b - a), r * .15]}); s.tube(rows.at(-1), .012, 5); }
  }));
  // Scuppers through the plating at the foot of A and B. Starboard read from st0386;
  // the port side is mirrored (inferred).
  s.part({id: 'upper/scuppers', name: 'Scuppers of the promenades', parent: 'hull/white', material: VOID, evidence: 'st0386, starboard: five dark openings on the whole side', status: 'photograph', note: 'Port mirrored.', net: ['p', 's'].flatMap(q => SCUPPERS.map(({d}, i) => `waste/decks/${q}/scupper-${d}-${i + 1}`))}, () => twice(s, h => {
    for (const {d, x, w, h: H, up} of SCUPPERS) { const zz = deckZ(d, x) + up, y = scupperFace(d, x, zz) + (d === 'A' ? .006 : x < 194.93 ? .022 /* on the bulwark plate: structure/white-side.mjs */ : .010), r = Math.min(w, H) / 2, ring = range(0, 2 * Math.PI, 24).slice(0, -1).map(t => { const c = Math.cos(t), q = Math.sin(t); return [x + (w / 2 - r) * Math.sign(c) + r * c, zz + (H / 2 - r) * Math.sign(q) + r * q]; });
      h.mat(VOID); h.fill(ring, ([u, v]) => [u, -y, v], {step: 1}); h.mat('white'); h.loft([0, .02].map(o => { const k = 1 + o / r; return [...ring, ring[0]].map(([u, v]) => [x + (u - x) * k, -y - .004, zz + (v - zz) * k]); }), {both: true}); }
  }));
}
// The two by the bridge again from enlargements of st0386: 7 dots long and 2.5 deep, at u 2059 and
// 2091. They were at x 193.0 and 197.05, .20 deep; st0391 wants them further aft as well.
export const SCUPPERS = [{d: 'A', x: 104.55, w: .30, h: .22, up: .33}, {d: 'A', x: 132.9, w: .30, h: .22, up: .33}, {d: 'A', x: 192.5, w: .80, h: .25, up: .33}, {d: 'B', x: 158.95, w: .35, h: .20, up: .40}, {d: 'B', x: 196.27, w: .80, h: .25, up: .41}];
// The plate they go through. Forward of x 190 the side of B draws in with the shell, as `front/b-side`
// does; the slot there stood .28 out in the air.
export const scupperFace = (d, x, z) => d === 'A' ? aHalf(x) : x > 190 ? Math.min(B_HALF, hullHalf(x, z)) : Math.max(B_HALF, Math.min(14.33, half(x, z)));

// The after end of the second-class promenade is open to the well: rods between posts, a
// broad plinth and a round wooden top (st0395, st0249, st0401), and no plate (note 29).
export function endRail(s) {
  const e = plan.weather.ends[0], x = e.edge + .06, zz = deckZ('B', x), y = half(e.edge, zz + .5) - .05, runs = [[e.gates[0] + .5, e.gates[1] - .5], [e.gates[1] + .5, y]];
  s.part({id: 'upper/b-end-rail', name: 'Rail at the after end of the second-class promenade', parent: 'deck/B', material: WHITE, evidence: `st0395 and st0249 (Titanic) for the open rods, st0401 for plinth and top; ${NARA} for the gates`, status: 'photograph'}, g => { for (const k of [-1, 1]) for (const [a, b] of runs.flatMap(([a, b]) => spans(a, b, ladderGates(e.edge)))) rail(g, [[x, k * a, zz], [x, k * b, zz]], {...AFTER, curved: false, every: 1.2}); });
}

export function houses(s) { windows(s); lamps(s); entrance(s); roofs(s); }
