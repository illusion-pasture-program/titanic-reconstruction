// Shaft tunnels, the holds, the watertight doors, and the walls of the casings
// where they pass through the houses on the boat deck. The firemen's passage and
// the trunk of its stairs: machinery-passage.mjs.
//
// Outlines, doors, bearings and crates stand where the aligned plans have
// them. No picture of these spaces of Titanic is known: their fittings are
// inferred, their plate work follows H1610, a shaft tunnel of Olympic.
import {place, mix} from '../core.mjs';
import {plan, PASSAGE, roomOf, itemsIn, deckZ, wallsOf} from '../plan.mjs';
import {between} from '../steel.mjs';
import {PITCH_UP, STIFF, edge, headKinds, plating, rect, row, slab, stiffener, wallAt} from '../plate-work.mjs';
import {firemen} from './machinery-passage.mjs';
import {PI, PLATE, aim, alongX, drum, bar, studs, pipe, flange, limb, stiffeners, ladder, heap, lamp, bracket, hullHalf, side, skin, deckhead, top, margin} from './machinery-kit.mjs';
import {shafting} from './machinery-turbine.mjs';
import {laid} from './machinery-laid.mjs';
import {gland} from './machinery-joints.mjs';
import {lineOf, stretch} from '../networks.mjs';
import {SIDE} from '../section.mjs';
import {CHANNEL} from '../steel.mjs';
import {sheet} from '../sheets.mjs';
import {opening} from '../funnels.mjs';
import {HOLDS, TUNNELS, ceilingOf, tunnelHead, underOrlop} from '../hold-heads.mjs';

const D = plan.machinery.drive, FL = 1.63, TANK = 1.6, PAINT = 'machWhite'; // of the holds; they wore the soot of the stokeholds
const WHITE = 'store/gloss-white~4'; // the tunnels: light paint in H1610
export const holds = ['tank-aft-tunnel', 'tank-aft-port-shaft-tunnel', 'tank-aft-starboard-shaft-tunnel', 'tank-firemen-tunnel', 'tank-cargo-reserve-coal-port', 'tank-cargo-reserve-coal-starboard', 'tank-no2-hold-port', 'tank-no2-hold-starboard', 'tank-no1-cargo-hold'];
export const casings = ['uptake-1', 'uptake-2', 'uptake-3', 'turbine-top'];

export {HOLDS, ceilingOf, underOrlop}; // hold-heads.mjs: the stiffeners of the bulkheads end there too

function kinds(s) {
  // Vertical sliding door; foot at z = 0 on the floor by it, +x into the room.
  s.kind('machinery/wtdoor', {material: 'machPlate', evidence: 'The Shipbuilder 1911, text on the vertical sliding doors of Harland and Wolff', status: 'inferred', note: 'Places and sizes of the openings measured; frame, gear and cataract cylinder inferred. Drawn raised', label: 'Watertight door'}, g => {
    const w = .52, h = 2.05; g.step = .5; g.mat('machBed');
    for (const y of [-1, 1]) { g.box([0, y * w, 0], [.09, y * (w + .17), h * 2 + .22], {bevel: .012, step: .6}); g.box([.09, y * (w + .07), 0], [.16, y * (w + .17), h * 2 + .22], {bevel: .012, step: .6}); for (let z = .15; z < h * 2; z += .3) g.at(aim([.16, y * (w + .12), z], [1, 0, 0]), () => drum(g, .018, 0, .025, 6)); }
    g.box([0, -w - .17, h * 2 + .2], [.18, w + .17, h * 2 + .36], {bevel: .015}); g.box([0, -w, h], [.05, w, h + .10], {}); g.box([0, -w - .1, -.03], [.16, w + .1, .015], {});
    // The plate, up, with its ribs and rack.
    g.mat('machCast'); g.box([.05, -w - .06, h + .06], [.09, w + .06, h * 2 + .14], {step: .5}); for (const z of [h + .16, h + .7, h + 1.25, h + 1.8]) g.box([.09, -w + .02, z], [.15, w - .02, z + .05], {bevel: .008}); for (const y of [-.3, .3]) g.box([.09, y - .02, h + .1], [.14, y + .02, h * 2 + .1], {});
    g.mat('machSteel'); g.box([.14, -.05, h + .06], [.17, .05, h * 2 + .14], {}); for (let z = h + .12; z < h * 2 + .1; z += .07) g.box([.17, -.05, z], [.19, .05, z + .03], {});
    // Shaft and hand gear, cataract cylinder beside it.
    bar(g, [.22, -w - .1, h + .3], [.22, w + .42, h + .3], .025, 8); g.at(aim([.22, 0, h + .3], [0, 1, 0]), () => drum(g, .07, -.06, .06, 14)); g.mat('machBed'); g.at(place(.16, w + .36, 0), () => { g.turn([[.07, .75], [.09, .76], [.09, .82], [.065, .84], [.065, 2.0], [.09, 2.02], [.09, 2.08], [.02, 2.1]], 14); }); g.mat('machSteel'); bar(g, [.16, w + .36, 2.05], [.16, w + .36, h + .28], .018, 7);
    g.mat('machRed'); g.box([.12, -w - .42, 1.25], [.2, -w - .22, 1.5], {bevel: .012}); g.mat('brass'); bar(g, [.2, -w - .32, 1.38], [.3, -w - .32, 1.52], .012, 6);
  });
  s.kind('machinery/crate', {material: 'pine', evidence: 'Crates on the aligned plans', status: 'inferred', note: 'Form inferred', label: 'Case of cargo'}, g => { // unit 1.15 x .73 x .95
    const a = .565, b = .355, h = .93; g.box([-a + .02, -b + .02, .02], [a - .02, b - .02, h - .02], {step: .4});
    for (const x of [-1, 1]) for (const z of [0, h - .1]) g.box([x * a - (x > 0 ? .1 : 0), -b, z], [x * a + (x > 0 ? 0 : .1), b, z + .1], {});
    for (const y of [-1, 1]) { const lo = Math.min(y * b, y * (b - .02)), hi = Math.max(y * b, y * (b - .02)); for (const z of [0, h - .1]) g.box([-a, lo, z], [a, hi, z + .1], {}); for (const x of [-a, a - .1]) g.box([x, lo, .1], [x + .1, hi, h - .1], {}); const L = Math.hypot(2 * a - .2, h - .2), c = (2 * a - .2) / L, q = (h - .2) / L; g.quad([-a + .1 - q * .045, y * b, .1 + c * .045], [2 * a - .2, 0, h - .2], [-q * -.09, 0, -c * .09], {back: y > 0, step: .5}); }
  });
  s.kind('machinery/barrel', {material: 'pine', evidence: 'Usual cargo of the period', status: 'inferred', label: 'Barrel'}, g => { g.turn([[.24, 0], [.255, .02], [.29, .25], [.30, .42], [.29, .60], [.255, .82], [.24, .84], [.225, .84], [.225, .81], [0, .81]], 20); g.mat('machPlate'); for (const [z, r] of [[.08, .266], [.27, .294], [.57, .294], [.76, .268]]) g.turn([[r - .004, z - .025], [r + .004, z - .025], [r + .004, z + .025], [r - .004, z + .025]], 20); });
  s.kind('machinery/bale', {material: 'sacking', evidence: 'Usual cargo of the period', status: 'inferred', label: 'Bale'}, g => { g.box([-.5, -.33, 0], [.5, .33, .55], {bevel: .07, step: .3}); g.mat('wire'); for (const x of [-.28, 0, .28]) g.tube([[x, -.335, .06], [x, -.335, .5], [x, -.27, .556], [x, .27, .556], [x, .335, .5], [x, .335, .06]], .008, 5); });
}

function tunnels(s) {
  s.part({id: 'machinery-tunnels', name: 'Shaft tunnels', parent: 'machinery', material: 'machWhite', evidence: PLATE('V, VII, VIII'), status: 'sister', ship: 'Olympic'});
  const part = (key, name, material, note, draw, status = 'sister', net) => s.part({id: `machinery-tunnels-${key}`, name, ...(net ? {net} : {}), parent: 'machinery-tunnels', material, evidence: PLATE('V, VII, VIII'), status, note, ...(status === 'sister' ? {ship: 'Olympic'} : {})}, draw);
  const {a, b, c} = TUNNELS, zTop = tunnelHead;
  part('plating', 'Plating of the shaft tunnels', 'machWhite', 'Outlines measured, stiffening inferred', g => {
    g.mat('machCheck'); for (const [x0, x1] of [[a + .05, b - .05], [b + .05, c - .05]]) { margin(g, x0, x1, 0, FL); }
    // The walls draw together as the plan of the tank top has them. That is no copy of the ship's
    // side: such a wall runs straight and close beside its shaft, and stops before the stern gland,
    // where the tunnel opens out into the recess of the stuffing box (Holms, art. 333).
    // Both walls are 1.706 out at bulkhead O. Abaft it hangs the frame of door O, which reaches 1.705: since the plates
    // have laps and heads, 26 mm proud of the line, they stood in it. So abaft O the wall begins 30 mm further out, about
    // the breadth of the line on the plan, and is back on its measure at the stern gland. Inferred; the door is the maker's size.
    const at = x => x < b ? mix(.64, 1.706 + .030, (x - 16.99) / (b - 16.99)) :mix(1.706, 3.64, (x - b) / (c - b)), o = {mat: WHITE};
    for (const q of [-1, 1]) for (const [x0, x1] of [[17.0, b - .03], [b + .03, c - .03]]) {
      const l = Math.hypot(x1 - x0, at(x1) - at(x0)), f = [(x1 - x0) / l, q * (at(x1) - at(x0)) / l], W = wallAt([x0, q * at(x0), 0], [q * f[1], -q * f[0], 0]), U = x => q * (x - x0) / f[0], X = [x0, ...between(x0 + .3, x1 - .3).map(v => v.x), x1], ring = [[U(x1), TANK], [U(x0), TANK], ...X.map(x => [U(x), zTop(x)])]; if (q > 0) ring.reverse();
      plating(g, W, ring, {...o, back: true, floor: FL, beside: X.slice(1, -1).flatMap(x => [U(x) - q * .02, U(x) + q * .09])}); for (const x of X.slice(1, -1)) stiffener(g, W, U(x), FL + .003 /* on the plates: feet that began under them were black */, zTop(x) - .02, {deep: .127, leg: .076, t: .010, bulb: true, foot: [.34, .28], head: [.24, .22], way: q, mat: WHITE});
      edge(g, W, [U(x0), FL], [U(x0), zTop(x0)], [q, 0], o); edge(g, W, [U(x1), FL], [U(x1), zTop(x1)], [-q, 0], o); for (let i = 1; i < X.length; i++) { const e = [[U(X[i - 1]), zTop(X[i - 1])], [U(X[i]), zTop(X[i])]].sort((m, n) => m[0] - n[0]); edge(g, W, ...e, [0, -1], o); }
    }
    // The flat over them, on beams with web and flange.
    g.mat(WHITE); for (const [x0, x1] of [[a + .05, b - .05], [b + .05, c - .05]]) { const n = Math.ceil((x1 - x0) / .9), w = x => side(x, zTop(x)); g.loft(Array.from({length: n + 1}, (_, i) => { const x = mix(x0, x1, i / n), m = 16; return Array.from({length: m + 1}, (_, j) => [x, mix(-w(x), w(x), j / m), zTop(x)]); })); for (let x = x0 + .9; x < x1 - .4; x += .9) { const y = w(x), z = zTop(x); slab(g, [x, -y, z - .2], [0, 2 * y, 0], [0, 0, .2], [.011, 0, 0], {step: .8}); slab(g, [x + .011, -y, z - .2], [0, 2 * y, 0], [.069, 0, 0], [0, 0, .011], {step: .8}); } }
  });
  part('skin', 'Ship’s side within, shaft tunnels', 'machPlate', 'Hull lines; frames inferred', g => { skin(g, a + .06, b - .05, () => FL, zTop, {mat: 'machPlate', stringers: [4.6]}); skin(g, b + .05, c - .05, () => FL, zTop, {mat: 'machPlate', stringers: [4.9]}); }, 'inferred');
  part('shafts', 'Shafting in the tunnels', 'machSteel', 'Lines and bearings measured; couplings inferred', g => {
    const [mid, p, q] = D.driveLines; shafting(g, mid, a + .1, c, [15.2, 23.9, 29.6, 36.2, 43.2]);
    // The wing shafts pass from the bossings into the ship near x = 34.
    for (const v of [p, q]) shafting(g, v, 34.6, c, [37.2, 43.0]);
    for (const w of D.bearings) if (w.x < c) g.put(w.v.s ? 'machinery/bearing-wing' : 'machinery/bearing-centre', w.x, w.y, FL, 0, {scale: [1, 1, (w.z - FL) / ((w.v.s ? 3.72 : 4.27) - FL)]});
    // Stern gland of the centre shaft, and stuffing boxes at the bulkheads.
    for (const w of D.glands) for (const d of [-1, 1]) { if (w.x < 11 && d < 0 || w.v.s && w.x < 30) continue; const r = w.v.radius; g.at(aim([w.x + d * .06, w.y, w.z], [d, 0, 0]), () => { g.mat('machBed'); /* the middle shaft passes close by the guides of doors N and O: narrow flanges there */ const [a, b, c, d1, e1] = w.v.s ? [1.9, 1.35, 1.55, 1.7, 1.45] : [1.36, 1.18, 1.32, 1.27, 1.24]; g.turn([[r * a, 0], [r * a, .05], [r * b, .07], [r * b, .22], [r * c, .23], [r * c, .29], [r + .005, .30]], 26); g.mat('brass'); studs(g, r * e1, 8, w.v.s ? .02 : .014, .06, .29); g.mat('machSteel'); studs(g, r * d1, 12, w.v.s ? .02 : .014, .03, .05); }); }
  });
  part('fittings', 'Pipes and lamps of the shaft tunnels', 'machBed', 'No picture known. Pipe and lamps inferred', g => {
    // The one pipe that has business here: the suction of the after fresh-water tanks, on
    // its way to the engine room. Four others lay here and joined nothing.
    const y = x => mix(1.706, 3.64, (x - b) / (c - b)); laid(g, 'fresh/tank-suction-aft', {a: [b + .01, -1.55, 4.5], b: [c - .01, -2.66, 2.4], mat: 'machBed', every: 2.6, ends: [0, 0]});
    // Bolted to the bulkhead at either end of the tunnel.
    { const w = lineOf('fresh/tank-suction-aft'), P = stretch('fresh/tank-suction-aft', [b + .01, -1.55, 4.5], [c - .01, -2.66, 2.4]).line; g.mat('machBed'); gland(g, [b + .012, P[0][1], P[0][2]], [1, 0, 0], w.sec.d / 2); gland(g, [c - .012, P.at(-1)[1], P.at(-1)[2]], [-1, 0, 0], w.sec.d / 2); }
    const {line} = stretch('fresh/tank-suction-aft', [32.6, -1.7, 2.4], [c - .8, -3.05, 2.4]), [p0, p1] = [line[0], line.at(-1)]; g.mat('machPlate'); for (let x = p0[0] + .4; x < p1[0]; x += 2.4) { const t = (x - p0[0]) / (p1[0] - p0[0]), v = mix(p0[1], p1[1], t); g.box([x - .025, -y(x) - .01, 2.31], [x + .025, v + .03, 2.334], {}); }
    for (const x of [19.5, 25.9]) lamp(g, x, .35, zTop(x), zTop(x) - .1); /* between two beams */ for (const x of [31.55, 35.15, 40.55]) lamp(g, x, .7, zTop(x), zTop(x) - .1); for (const x of [33.5, 38.0, 43]) for (const q of [-1, 1]) lamp(g, x, q * (x < 34 ? 3.4 : 4.4), zTop(x), zTop(x) - .1); lamp(g, 13.6, .3, zTop(13.6), 6.05);
  }, 'inferred', ['fresh/tank-suction-aft']);
}

// Ladders of the holds on their fore bulkheads. That of No. 2 stood at y 2.4, in the trunk of the firemen's stairs.
export const LADDERS = {no3: 3.0, no2: 3.2, no1: 0};
// No beam may cross the square of a hatch. Those that would are cut and end on a carling, by an angle clip with
// four rivets (runs/scantlings.json, trunks and casings); at its ends lies a deeper beam from side to side. The
// plate goes on up to the deck, where the coaming begins (hatches.mjs, trades/ways.mjs). Depth of the end beams inferred.
export const WELL = {plate: .012, web: .022, deep: .22, end: .30};
// Pillars [x, y]: none in the square. Those that stood there are now under its end beam, in line with the others.
export const POSTS = Object.fromEntries(HOLDS.map(({key, a, b, hatch: h}) => [key, key === 'no3' ? [-1, 1].flatMap(s => [[a + 3.2, s * 2.2], [h.a - .06, s * 2.2, true]]) : key === 'no2' ? [-1, 1].flatMap(s => [[h.b + .06, s * 2.2, true], [b - 3.2, s * 2.2]]) : [[h.b + .06, 0, true], [b - 3.2, 0]]]));

function well(g, q, zt) {
  const h = q.hatch, a = Math.max(h.a, q.a), b = h.b, {plate: t, web, deep, end} = WELL, ends = [[h.a, -1], [b, 1]].filter(([x]) => x > q.a + .1), x0 = ends.length > 1 ? a - web : a, x1 = b + web, up = x => deckZ(q.over, x) - .001 /* .012 under it light shone through the slit */, o = {mat: WHITE}; g.mat(WHITE);
  for (const [y, s] of [[h.lo, -1], [h.hi, 1]]) {
    for (const [d, flip] of [[0, s < 0], [t, s > 0]]) g.fill([[x0, zt - deep], [x1, zt - deep], [x1, up(x1)], [x0, up(x0)]], ([x, z]) => [x, y + s * d, z], {step: .7, flip});
    slab(g, [x0, y, zt - deep], [x1 - x0, 0, 0], [0, s * .089, 0], [0, 0, .011], {step: .8}); // its flange looks away from the opening
    for (const z of [zt - .04, zt - deep + .06]) row(g, [a, y, z], [b, y, z], [0, -s, 0], o);
  }
  for (const [x, s] of ends) {
    const w = side(x, zt); slab(g, [x, -w, zt - end], [0, 2 * w, 0], [s * web, 0, 0], [0, 0, end], {step: .8}); slab(g, [x, -w, zt - end], [0, 2 * w, 0], [s * .10, 0, 0], [0, 0, .013], {step: .8});
    slab(g, [x, h.lo - t, zt], [0, h.hi - h.lo + 2 * t, 0], [s * web, 0, 0], [0, 0, up(x) - zt], {step: .8}); for (const z of [zt - .04, zt - end + .06]) row(g, [x, h.lo, z], [x, h.hi, z], [-s, 0, 0], o);
  }
}
function cargo(s) {
  s.part({id: 'machinery-holds', name: 'Holds on the tank top', parent: 'machinery', material: 'machPlate', evidence: PLATE('V') + ', class of 1911', status: 'sister', ship: 'Olympic'});
  for (const [k, q] of HOLDS.entries()) {
    const zf = x => deckZ('tankTop', x) + .03, zt = ceilingOf(q), H = q.hatch;
    s.part({id: `machinery-hold-${q.key}`, name: q.name, parent: 'machinery-holds', material: PAINT, evidence: PLATE('V') + ', class of 1911, and hull lines; Holms, Practical Shipbuilding, 1917, art. 437, for planks and battens', status: 'sister', ship: 'Olympic', note: 'Outline measured. Frames, sparring, floor of planks and beams inferred. No source names the paint of the holds: white and dirty, as their bulkheads and the cargo decks over them'}, g => {
      skin(g, q.a, q.b, zf, zt, {mat: PAINT, stringers: []});
      // The planks go under the foot of the plating and turn with it. With eight straight
      // lengths a slit stood open between, down to the outer shell in daylight: in the light
      // of a dark hold it burned violet.
      // In No. 3 and No. 2 they end at the passage, which stands on the tank top between the halves.
      const n = Math.max(1, Math.ceil((q.b - q.a) / .9)), {a: ta, half: th} = PASSAGE.shaft, along = Array.from({length: n + 1}, (_, i) => mix(q.a, q.b, i / n)), inner = x => k === 2 ? 0 : x > ta - .01 ? th + .01 : PASSAGE.half + .01; if (k === 1) along.push(ta - .02, ta), along.sort((a, b) => a - b); // and beside the trunk of the stairs: they showed under its floor
      g.mat('machWood'); for (const s of [-1, 1]) g.loft([0, .5, 1].map(e => along.map(x => { const w = side(x, zf(x)); return [x, s * mix(inner(x), e === 1 ? w + .03 : w, e), zf(x)]; })), {flip: s < 0, uv: (i, j) => [along[j], s * i * 3]});
      // Sparring on the face of the frames: white pine two inches thick, 6 to 9 in broad, 9 to
      // 12 in apart (Holms, art. 437). Bare and old: it wears out and is renewed.
      g.mat('machWood'); for (const y of [-1, 1]) for (let z = zf(q.a) + .55; z < zt - .3; z += .44) { const row = (d, e) => Array.from({length: n + 1}, (_, i) => { const x = mix(q.a + .05, q.b - .05, i / n), c = Math.max(z, zf(x) + .1); return [x, y * (hullHalf(x, c + e) - SIDE.plate - CHANNEL.deep - .012 - d), c + e]; }); g.loft([row(0, 0), row(.05, 0), row(.05, .18), row(0, .18)], {flip: y < 0, creaseRow: [1, 2]}); }
      // The deckhead goes across from side to side: the firemen's passage ends far below it, and the
      // cargo lay over that (owner's note 147; the profile). In No. 2 it is cut for the trunk of the
      // stairs. Its edge follows the plating, .03 behind it: a straight one left a slit under the orlop.
      g.mat(PAINT); const X =Array.from({length: n + 1}, (_, i) => mix(q.a, q.b, i / n)), rim = x => side(x, zt) + .03;
      g.fill([...X.map(x => [x, -rim(x)]), ...[...X].reverse().map(x => [x, rim(x)])], ([x, y]) => [x, y, zt], {flip: true, step: .7, holes: [[H.a < q.a ? q.a - 1 : H.a, H.lo, H.b, H.hi], ...k === 1 ? [[ta, -th, q.b + 1, th]] : []]}); // open under the hatch: one sheet from side to side closed it, and nothing could be loaded
      // Beams: web and flange, each with its thickness.
      for (let x = q.a + .9; x < q.b - .25 /* the uprights of the bulkhead stand there */; x += .9) { if (Math.abs(x - H.a) < .2 || Math.abs(x - H.b) < .2) continue; /* the deeper beam of the hatch is there */ const y = side(x, zt); for (const [y0, y1] of k === 1 && x > ta - .12 ? [[-y, -th - .02], [th + .02, y]] : x > H.a && x < H.b ? [[-y, H.lo - WELL.plate], [H.hi + WELL.plate, y]] : [[-y, y]]) { slab(g, [x, y0, zt - .22], [0, y1 - y0, 0], [0, 0, .22], [.011, 0, 0], {step: .8}); slab(g, [x + .011, y0, zt - .22], [0, y1 - y0, 0], [.079, 0, 0], [0, 0, .011], {step: .8}); } }
      for (let x = q.a + .9; x < H.b; x += .9) if (x > H.a + .2 && x < H.b - .2) for (const [y, s] of [[H.lo - WELL.plate, -1], [H.hi + WELL.plate, 1]]) { slab(g, [x - .009, y, zt - .19], [-.075, 0, 0], [0, s * .009, 0], [0, 0, .16], {step: .8}); slab(g, [x, y, zt - .19], [-.009, 0, 0], [0, s * .075, 0], [0, 0, .16], {step: .8}); } // the clips
      for (const [x, y, beam] of POSTS[q.key]) g.at(place(x, y, 0), () => { drum(g, .09, zf(x), zt - (beam ? WELL.end : 0), 14); g.turn([[.2, zf(x)], [.2, zf(x) + .03], [.09, zf(x) + .1]], 14); });
      // Between two beams, and out of the square of the hatch: the nearest bay that is.
      const bays = Array.from({length: Math.floor((q.b - q.a - .4) / .9)}, (_, i) => q.a + .9 * (i + .5)).filter(x => x < H.a - .35 || x > H.b + .35), near = x => bays.reduce((m, v) => Math.abs(v - x) < Math.abs(m - x) - 1e-6 ? v : m);
      for (const y of k === 2 ? [.5] : [-2.6, 2.6]) for (const k of [.3, .72]) lamp(g, near(q.a + (q.b - q.a) * k), y, zt, zt - .1);
      ladder(g, q.b - .02, LADDERS[q.key], zf(q.b), zt, PI);
    });
    s.part({id: `machinery-hold-${q.key}-hatch`, name: `Hatch over the hold, ${q.name}`, parent: `machinery-hold-${q.key}`, material: WHITE, evidence: 'NARA 5722336 for the place of the hatch; Olympic, trunk framing in runs/scantlings.json', status: 'inferred', note: 'Carlings at the sides, a deeper beam at each end, plate up to the deck. Square corners, like the coaming over it'}, g => well(g, q, zt));
    s.part({id: `machinery-cargo-${q.key}`, name: `Cargo, ${q.name}`, parent: `machinery-hold-${q.key}`, material: 'pine', evidence: 'Crates on the aligned plans', status: 'inferred', note: 'Lower tier stands where the plan has crates. Upper tiers, barrels, bales and coal inferred'}, g => {
      const rnd = i => { const v = Math.sin(i * 91.7 + k * 17) * 9157.3; return v - Math.floor(v); }; let i = 0;
      for (const id of q.ids) for (const t of itemsIn(id)) {
        i++; const fit = (y, z, half) => Math.abs(y) + half < side(t.x, z + .1) - .24, z = zf(t.x); if (!fit(t.y, z, .37)) continue; if (POSTS[q.key].some(([x, y]) => Math.abs(t.x - x) < .7 && Math.abs(t.y - y) < .5)) continue;
        const kind = rnd(i); if (kind < .68) { g.put('machinery/crate', t.x, t.y, z, (rnd(i + 50) - .5) * .06 + (rnd(i + 9) > .5 ? PI : 0), {scale: [.97, .97, 1]}); if (rnd(i + 200) > .35) { g.put('machinery/crate', t.x + (rnd(i + 5) - .5) * .12, t.y, z + .93, (rnd(i + 80) - .5) * .12, {scale: [.86, .92, .85]}); if (rnd(i + 300) > .5 && k < 2) g.put('machinery/bale', t.x, t.y, z + .93 * 1.85, (rnd(i + 60) - .5) * .3, {scale: [.85, .9, .9]}); } }
        else if (kind < .84) { for (const d of [-.29, .29]) g.put('machinery/barrel', t.x + d, t.y + (rnd(i + d) - .5) * .06, z, rnd(i) * 6, {scale: [.93, .93, 1]}); } else { g.put('machinery/bale', t.x, t.y, z, 0, {scale: [1.05, 1.05, 1]}); g.put('machinery/bale', t.x + .03, t.y, z + .57, .08, {scale: [1, 1, 1]}); }
      }
      if (q.coal) for (const y of [-1, 1]) { g.mat('machCoal'); for (const [x, ry, h] of [[203.4, 1.9, 2.0], [206.8, 1.7, 1.7]]) heap(g, x, y * (side(x, 2.5) - 1.75), zf(x), 1.9, ry, h, x + y, {n: 24, m: 11, cut: (px, py) => [Math.max(q.a + .05, px), y * Math.min(Math.abs(py), side(px, 1.8) - .22)]}); }
    });
  }
  // Fresh-water tanks between the two holds.
  s.part({id: 'machinery-fw-tanks', name: 'Fresh-water tanks forward', parent: 'machinery-holds', material: PAINT, evidence: PLATE('V') + ', class of 1911', status: 'sister', ship: 'Olympic', note: 'One tank across the ship, over the passage too, as the profile has it. Only its after plate is drawn: its fore side is bulkhead C, its head the orlop. The stiffeners stand within: their rivets show'}, g => {
    const x = 213.93, W = wallAt([x, 0, 0], [-1, 0, 0]), top = underOrlop(x, 9) + .1, Z = [TANK, 2.3, 3.2, 4.4, 5.6, top], w = z => side(x, z) + .03, hole = rect(-PASSAGE.half, 1, PASSAGE.half, PASSAGE.head), o = {mat: WHITE};
    plating(g, W, [...Z.map(z => [w(z), z]), ...[...Z].reverse().map(z => [-w(z), z])], {holes: [hole], ...o});
    for (let y = -7 * STIFF; y < 7.5 * STIFF; y += STIFF) for (const [a, b] of Math.abs(y) < PASSAGE.half + .05 ? [[PASSAGE.head, top]] : [[TANK, top]]) if (Math.abs(y) < w(a + .1) - .1) row(g, W.at(y, a + .1, .02), W.at(y, b - .1, .02), [-1, 0, 0], {pitch: PITCH_UP, mat: WHITE});
    for (const s of [-1, 1]) edge(g, W, [s * (PASSAGE.half + .02), FL], [s * w(FL) - s * .05, FL], [0, 1], o); edge(g, W, [-PASSAGE.half, PASSAGE.head + .01], [PASSAGE.half, PASSAGE.head + .01], [0, 1], o); void hullHalf;
  });
}

function doors(s) {
  s.part({id: 'machinery-doors', name: 'Watertight doors', parent: 'machinery', material: 'machPlate', evidence: PLATE('V') + ', class of 1911', status: 'sister', ship: 'Olympic', note: 'Openings measured, gear inferred; all drawn raised'}, g => {
    // At bulkhead D the after one of the two openings has the door.
    for (const w of plan.machinery.doors.filter(w => w.ref !== 'D' || w.x < 198)) { const f = 'NML'.includes(w.ref); g.put('machinery/wtdoor', w.x + (f ? .06 : -.06), w.y, w.base, f ? 0 : PI, {scale: [1, w.width / 1.04, w.height / 2.05]}); }
  });
}

function houses(s) {
  for (const id of casings) {
    const r = roomOf(id), x0 = Math.min(...r.ring.map(p => p[0])), x1 = Math.max(...r.ring.map(p => p[0]));
    s.part({id: `machinery-casing-${id}`, name: `Casing within the deckhouse, ${r.label ?? id}`, parent: 'machinery', material: 'machPlate', evidence: 'NARA 5722336, boat deck', status: 'measured', note: 'Outline measured, plating and stiffeners inferred. A plain ceiling closes the space round the uptake'}, g => {
      wallsOf(g, id, {step: .7}); const z = r.floor((x0 + x1) / 2); g.mat('machPlate');
      // Close under the roof: at .03 it stood .009 too low over the head of ladder fidley-2/3, which is measured.
      // One plate round the funnel and one within it. As one sheet its patches ran across the funnel's wall,
      // and drew the light of the casing and the dark of the uptake into each other as wedges (note 66).
      const cutAt = (l, x, s) => l.flatMap((p, i) => { const q = l[(i + 1) % l.length], a = s * (p[0] - x) >= 0, b = s * (q[0] - x) >= 0; return [...(a ? [p] : []), ...(a !== b ? [[x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])]] : [])]; });
      const under = [1, 2, 3, 4].map(n => cutAt(cutAt(opening(n), x0, 1), x1, -1)).filter(o => o.length > 2).filter(o => Math.max(...o.map(p => p[0])) - Math.min(...o.map(p => p[0])) > .5), flat = {lift: ([x, y]) => [x, y, z + r.height - .015], normal: () => [0, 0, -1], flip: true, step: .5, stepY: .5, uv: p => p};
      sheet(g, r.ring, {...flat, holes: under}); for (const o of under) sheet(g, o, flat);
      // None in a doorway: the ladders from the stokeholds come out through them.
      const Y = Math.max(...r.ring.map(p => p[1])), key = id.replace('casing-', ''), ways = q => plan.houses.boat.walls.filter(w => w.opening && w.shared?.includes(key) && Math.abs(w.p[1] - q * Y) < .1 && Math.abs(w.q[1] - q * Y) < .1).map(w => [Math.min(w.p[0], w.q[0]) - .12, Math.max(w.p[0], w.q[0]) + .12]);
      for (const q of [-1, 1]) stiffeners(g, 'y', q * (Y - .06), -q, x0 + .1, x1 - .1, z, z + r.height - .05, {every: .9, skip: ways(q)});
    });
  }
}

export function spaces(s) { kinds(s); headKinds(s, WHITE); tunnels(s); firemen(s); cargo(s); doors(s); houses(s); void alongX; void limb; void bracket; void deckhead; void top; }
