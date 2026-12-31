// Her four compasses, "Lord Kelvin's latest patent standard compasses, supplied by Messrs. Kelvin and
// James White, Ltd." (The Shipbuilder 1911, p. 126). `where`:
//   wheelhouse, bridge   the round binnacle of Olympic's bridge, the hood on
//   standard             the same with its name plate and the azimuth mirror on the glass
//   docking              a head like a goblet on a short square post: st0402 shows Titanic's own
//
// The card keeps its place in the world while the ship turns under it, the rings keep the bowl level while she
// lists and goes down by the head, the clinometer hangs plumb. All from records of that night:
// ship/bridge/heading.mjs and ship/bridge/level-log.mjs. Drawing of the parts: ship/bridge/kelvin.mjs.
// Axes are the ship's: x forward, y to port; read from abaft. Page: crew/props/bridge-binnacle.md.
import {place} from '../core.mjs';
import {works} from '../works.mjs';
import {setType} from './_type.mjs';
import {paper} from './_papers.mjs';
import {CARD, SHOWN} from '../bridge/heading.mjs';
import {BOWL, RING} from '../bridge/level-log.mjs';
import {BRASS, DIAL, INK, PI, TAU, bush, lathe, ringOf, rod} from '../bridge/shapes.mjs';
import {SINK, bowl, card, clinometer, drawHood, globe, grommet, hood, lamp, lid, mirror, namePlate, on, plumb, polar, ring, strip} from '../bridge/kelvin.mjs';
import {facing, line} from './_engine-letters.mjs';

const UP = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], RAD = PI / 180, WOOD = 'store/mahogany-dark', WHITE = 'store/enamel-white';
// The round one. Heights and breadth from the camera of cBridge.jpg (fresh/out/compasses/olympic-cam.py: body .41 to .42, its foot .21,
// frames from .65, moulding 1.00, rim 1.19), which are those of ACO1459 at Greenwich (1.46 over all, .84 over the globes, .59 deep).
const A = {axis: 1.135, rim: 1.19, r: .210, band: .905, bead: .993, foot: .190, plinth: .295, door: .640, globe: {y: .316, z: 1.107, r: .0926, shelf: .974}, hood: hood({a: .2395, c: .150, z: 1.2835}), lamp: {y: .2425, z: 1.242, h: .172, r: .044}, ring: .1605, tilt: 1.052, dial: .058, front: .2130};
// The standard compass: ACO1459 itself, heights solved with its camera (fresh/out/compasses/rmg-cam.py: 45 readings, off by 5 pixels or 4 mm).
// Its band is lower than on Olympic's bridge, and the clinometer sits under it on the wood.
const C = {...A, axis: 1.147, rim: 1.2036, r: .2201, band: 1.024, bead: 1.087, foot: .176, door: .688, hood: hood({a: .2395, c: .150, z: 1.297}), tilt: .922, dial: .055, front: .2201};
// The one aft. Read off st0402 at 375 px to the metre (its telegraphs 1.24 high): post .19 broad and .69 high, head .35 broad to 1.0,
// globes .25 out and .91 up, hood to 1.22, lamps .20 out. The model maker's drawing agrees (modelling book, p. 64, 1:48).
const B = {axis: .955, rim: 1.0, globe: {y: .252, z: .925, r: .066, shelf: .845}, hood: hood({a: .186, c: .134, z: 1.093}, {foot: .45}), lamp: {y: .197, z: 1.045, h: .150, r: .034}, ring: .1605};
// Aft the brass is brown from the weather: in st0402 the head is 97 to 109 of 255, as the heads of the telegraphs beside it, sky 222, post 53
// (fresh/out/compasses/last.py). The hood is paler there, 203: sky mirrored in it, or a white cover. Left as dull as the head.
// Its lid lies shut, for none stands up in that picture; the others stand open, as on Aquitania. A hand moves either.
const WEATHER = 'store/brass-dull', LID = 140, raisedAt = where => where === 'docking' ? 0 : LID, spec = where => where === 'docking' ? B : where === 'standard' ? C : A;

const made = {};
const train = ({where = 'wheelhouse'} = {}) => made[where] ??= (() => {
  const S = spec(where), z = S.axis, aft = where !== 'docking', O = [0, 0, z], reach = aft ? .1865 : .168;
  return works({
    driver: {part: 'card', unit: 'degrees', from: -45, to: 45, rest: 0, secs: 45, log: CARD, by: 'the ship, turning under the card'},
    drives: { // the lid first: one press of E beside it, then G and H, work it (app/main.ts)
      lid: {part: 'lid', unit: 'degrees', from: 0, to: aft ? -LID : LID, rest: 0, secs: 2, by: aft ? 'the hand: the window of the hood is shut' : 'the hand: the window of the hood is opened'},
      roll: {part: 'ring', unit: 'degrees', from: -20, to: 20, rest: 0, secs: 12, log: RING, by: 'its weight: the bowl hangs level while she lists'},
      pitch: {part: 'bowl', unit: 'degrees', from: -20, to: 20, rest: 0, secs: 12, log: BOWL, by: 'its weight: the bowl hangs level while her head goes down'},
      ...(aft && {plumb: {part: 'plumb', unit: 'degrees', from: -45, to: 45, rest: 0, secs: 20, log: RING, by: 'its weight: the clinometer shows her list'}}),
      ...(where === 'standard' && {mirror: {part: 'mirror', unit: 'degrees', from: -170, to: 170, rest: 0, secs: 20, by: 'an officer, taking a bearing'}}),
    },
    parts: {
      ring: {turn: X, at: O, limits: [-22, 22]}, bowl: {turn: Y, at: O, on: 'ring', limits: [-22, 22]}, card: {turn: [0, 0, -1], at: O, on: 'bowl'},
      ...(aft && {plumb: {turn: X, at: [-S.front, 0, S.tilt], limits: [-50, 50]}}), lid: {turn: Y, at: S.hood.hinge},
      ...(where === 'standard' && {mirror: {turn: UP, at: O, on: 'bowl'}}),
    },
    links: [],
    touch: [
      ...[1, -1].flatMap(e => [['ring', 'frame', 'knife edges of the ring in their sockets', {at: [e * reach, 0, z], r: .03}], ['bowl', 'ring', 'knife edges of the bowl', {at: [0, e * .155, z], r: .03}]]),
      ['card', 'bowl', 'cap of the card on its point', {at: [0, 0, z - SINK], r: .03}], ['lid', 'frame', 'hinge of the lid', {at: S.hood.hinge, r: .06}],
      ...(aft ? [['plumb', 'frame', 'pin of the clinometer', {at: [-S.front - .008, 0, S.tilt], r: .03}]] : []), ...(where === 'standard' ? [['mirror', 'bowl', 'the mirror turns on the boss of the glass', {at: [0, 0, z + .012], r: .15}]] : []),
    ],
  });
})();

// Rope carved round the foot: lobes that lean, on a half round.
function rope(g, r, z, w, n, far) {
  // The columns of the net run along the strands, so that the furrow between two of them stays sharp.
  const M = 6, S = far ? 16 : n * M, T = far ? 2 : 6; g.loft(Array.from({length: T + 1}, (_, j) => Array.from({length: S + 1}, (_, i) => { const t = -1.45 + 3.0 * j / T, a = i / S * TAU + (far ? 0 : t * 2.1 / n), k = far ? .9 : .60 + .40 * Math.sin((i % M) / M * PI) ** .7; return [(r + w * k * Math.cos(t)) * Math.cos(a), (r + w * k * Math.cos(t)) * Math.sin(a), z + w * k * Math.sin(t)]; })), {creaseCol: far ? [] : Array.from({length: n + 1}, (_, i) => i * M)});
}
// A square board with round corners and a moulded edge.
function board(g, half, r, profile, n) {
  const ringAt = d => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({length: n + 1}, (_, i) => { const a = (q + i / n) * PI / 2; return [sx * (half - r) + (r + d) * Math.cos(a), sy * (half - r) + (r + d) * Math.sin(a)]; }));
  const rows = profile.map(([d, z]) => ringAt(d).map(([x, y]) => [x, y, z])); g.loft(rows, {closeU: true, creaseRow: [1]}); const [d, z] = profile.at(-1); g.fill(ringAt(d), ([x, y]) => [x, y, z], {step: 1});
}
// Holding-down bolts: nuts like balls, with a hole for the bar that turns them.
function balls(g, at, z, r, far) { if (far) { g.mat(BRASS); for (const x of [-at, at]) for (const y of [-at, at]) lathe(g, [x, y, z], UP, [[r * 1.15, 0], [r * .5, .006], [r * .45, .012], ...[-.9, -.3, .3, .9, PI / 2].map(t => [Math.max(0, r * Math.cos(t)), .010 + r * .9 + r * Math.sin(t)])], 9); return; } for (const x of [-at, at]) for (const y of [-at, at]) { g.mat(BRASS); lathe(g, [x, y, z], UP, [[r * 1.15, 0], [r * 1.15, .003], [r * .5, .006], [r * .45, .012], ...Array.from({length: 11}, (_, i) => { const t = -1.1 + i / 10 * (PI / 2 + 1.1); return [Math.max(0, r * Math.cos(t)), .010 + r * .9 + r * Math.sin(t)]; })], 20); g.mat(INK); for (const e of [1, -1]) lathe(g, [x + e * r * .93, y, z + .010 + r * .9], [e, 0, 0], [[r * .33, 0], [0, r * .02]], 10); } }

// The card of the deviations, bent round the body at azimuth c; its words: _papers.mjs.
function deviations(g, p, c, r, z, form) { const a = c * PI / 180, X = [Math.cos(a), Math.sin(a), 0], R = r + .0006; g.at({X, Y: [-X[1], X[0], 0], Z: [0, 0, 1], o: [R * X[0], R * X[1], z], flip: false}, () => setType(g, p, paper('deviation'), {form, bend: R, dots: false})); }

function round_(g, p, far) {
  // The far form has the same outlines, stuffs and parts, with a third of the sides; only what is under half a pixel when it begins is left out.
  const {where} = p.with, S = spec(where), n = v => far ? Math.max(12, Math.round(v * .34)) : v, r = S.r;
  // Plinth, rope and mouldings.
  g.mat(WOOD); board(g, S.plinth, .075, [[-.012, 0], [-.004, .004], [0, .012], [0, .046], [-.003, .054], [-.010, .059], [-.011, .064], [-.018, .071]], far ? 2 : 8);
  const up = z => .071 + (z - .071) * (S.foot - .071) / .105; rope(g, .256, .093, .0225, 32, far);
  g.turn(([[.250, .071], [.252, .112], [.262, .116], [.266, .126], [.262, .137], [.249, .142], [.247, .146], [.249, .150], [.245, .160], [r + .013, .166], [r + .008, .168], [r + .007, .171], [r + .005, .174], [r, .176]]).map(([q, z]) => [q, up(z)]), n(72)); balls(g, .2424, .071, .021, far); g.mat(WOOD);
  // The body: twelve staves, a groove at each joint, under an arch.
  const top = S.band + .002, deep = .0028, half = .9; if (far) { g.turn([[r, S.foot], [r, top]], 30); g.mat(INK); for (let k = 0; k < 12; k++) strip(g, r + .0006, k * 30 - .42, k * 30 + .30, S.foot, S.band - .052, 1); }
  else {
    const ringAt = z => Array.from({length: 12}, (_, k) => [[-half * .15, r - deep], [half, r], [7.5, r], [15, r], [22.5, r], [30 - half, r]].map(([a, q]) => polar(k * 30 + a, q, z))).flat(); g.loft([S.foot, .5, S.band - .052].map(ringAt), {closeU: true, creaseCol: Array.from({length: 12}, (_, k) => [k * 6, k * 6 + 1, k * 6 + 5]).flat()}); g.turn([[r, S.band - .052], [r, top]], 72);
    g.mat(INK); for (let k = 0; k < 12; k++) { strip(g, r - .0019, k * 30 - .42, k * 30 + .30, S.foot, S.band - .052, 1); const m = k * 30 + 15, w = half + .1, arc = q => Array.from({length: 13}, (_, i) => { const t = PI - i / 12 * PI, a = 15 - q; return polar(m - a * Math.cos(PI - t), r + .0003, S.band - .052 + (.046 - q * .0037) * Math.sin(t)); }); g.loft([arc(w), arc(.3)], {both: true}); }
    // Doors to the magnets: the second stave on each side of the after one, a joint across at the top and a keyhole. Hinges do not show.
    for (const lo of [120, 210]) { g.mat(INK); strip(g, r + .0003, lo, lo + 30, S.door - .0008, S.door + .0008); g.at(on(lo + (lo < 180 ? 24 : 6), r + .0003, .425), () => { lathe(g, [0, 0, .002], X, [[.0026, 0], [0, .0002]], 10); g.box([0, -.0010, -.0070], [.0003, .0010, .001], {step: 1}); }); }
  }
  // The brass head: two bands with a moulding between, a rim on which the hood sits; painted white inside.
  const lo = where === 'standard' ? r + .0025 : .2130; g.mat(BRASS); // on ACO1459 a broad roll and over it two fine ones
  g.turn([[r - .001, S.band], [lo + .0015, S.band + .001], [lo + .0025, S.band + .004], [lo, S.band + .006], [lo, S.bead - .017], [lo - .005, S.bead - .015], [lo - .001, S.bead - .010], [lo + .0015, S.bead], [lo - .001, S.bead + .010], [lo - .005, S.bead + .015], [.2130, S.bead + .020], ...(where === 'standard' ? [[.2130, S.bead + .038], [.2170, S.bead + .040], [.2180, S.bead + .043], [.2170, S.bead + .046], [.2150, S.bead + .0475], [.2170, S.bead + .049], [.2180, S.bead + .052], [.2170, S.bead + .055], [.2130, S.bead + .057]] : []), [.2130, S.rim - .026], [.2175, S.rim - .023], [.2190, S.rim - .016], [.2175, S.rim - .009], [.2155, S.rim - .007], [.2155, S.rim], [.2060, S.rim]], n(88));
  g.mat(WHITE); g.turn([[S.hood.foot[0] - .002, S.hood.foot[1]], [.2045, S.rim + .008], [.2045, S.axis - .135]], n(72)); g.mat('store/iron-japanned'); g.turn([[.2045, S.axis - .135], [0, S.axis - .1351]], n(40));
  if (!far) { g.mat(BRASS); for (const a of [35, 145, 215, 325]) g.at(on(a, lo, S.band + .030), () => lathe(g, [0, 0, 0], X, [[.0052, 0], [.0046, .0018], [0, .0026]], 12)); }
  // Globes on brass shelves; Flinders' bar in its case before it.
  const G = S.globe;
  for (const e of [1, -1]) {
    g.mat(BRASS); const y = v => e * v, bx = (x0, y0, z0, x1, y1, z1, o) => g.box([x0, Math.min(y(y0), y(y1)), z0], [x1, Math.max(y(y0), y(y1)), z1], o);
    const fine = b => far ? {step: 1} : {bevel: b}; for (const x of [-.026, .026]) bx(x - .015, .2125, G.shelf - .007, x + .015, .388, G.shelf, fine(.0015)); bx(-.041, .378, G.shelf - .007, .041, .399, G.shelf, fine(.0015)); // the slot lets it be shifted
    if (far) { g.mat('store/black-paint'); const web = [[.207, G.shelf - .007], [.396, G.shelf - .007], [.355, G.shelf - .028], [.287, G.shelf - .082], [.243, G.shelf - .168], [.231, G.shelf - .222], [.207, G.shelf - .222]]; for (const x of [-.032, .032]) for (const [d, f] of [[-.003, false], [.003, true]]) g.fill(web, ([v, z]) => [x + d, y(v), z], {step: 1, flip: (e > 0) === f}); bx(-.040, .2085, G.shelf - .222, .040, .2250, G.shelf - .007, {step: 1}); } else {
      g.mat('store/black-paint'); // under the brass an iron bracket, hollowed below to a quarter round, as at Greenwich
      for (const x of [-.032, .032]) { const web = [[.207, G.shelf - .007], [.396, G.shelf - .007], [.394, G.shelf - .017], [.355, G.shelf - .028], [.318, G.shelf - .050], [.287, G.shelf - .082], [.262, G.shelf - .122], [.243, G.shelf - .168], [.231, G.shelf - .222], [.207, G.shelf - .222]]; for (const [d, f] of [[-.003, false], [.003, true]]) g.fill(web, ([v, z]) => [x + d, y(v), z], {step: 1, flip: (e > 0) === f}); g.loft([x - .003, x + .003].map(q => [...web, web[0]].map(([v, z]) => [q, y(v), z])), {both: true, creaseCol: [0, 1, 2, 8, 9]}); }
      bx(-.040, .2085, G.shelf - .222, .040, .2250, G.shelf - .007, {bevel: .001}); g.mat(BRASS); for (const x of [-.016, .016]) for (const z of [-.040, -.190]) lathe(g, [x, y(.2250), G.shelf + z], [0, e, 0], [[.0060, 0], [.0052, .0022], [0, .0030]], 12);
      g.mat(INK); for (let i = 0; i < 9; i++) g.box([.0385, y(.245 + i * .0125) - .0004, G.shelf], [.041, y(.245 + i * .0125) + .0004, G.shelf + .0003], {step: 1});
    }
    globe(g, y(G.y), G.z, G.r, G.shelf, far);
  }
  const f = .2665, F = .0445; g.mat(BRASS); lathe(g, [f, 0, 0], UP, [[0, .516], [F - .003, .516], [F, .519], [F, 1.110], [F + .003, 1.112], [F + .003, 1.128], [F, 1.132], [F * .7, 1.139], [0, 1.141]], n(36));
  for (const z of [.62, 1.045]) if (far) { g.mat(BRASS); bush(g, [f, 0, z], UP, F, F + .0045, -.012, .012, 12); g.box([.2085, -.058, z - .012], [.2150, .058, z + .012], {step: 1}); g.box([.2085, -.026, z - .012], [f - F + .002, .026, z + .012], {step: 1}); } else { g.mat(BRASS); bush(g, [f, 0, z], UP, F, F + .0045, -.012, .012, 36); g.box([.2085, -.026, z - .012], [f - F + .002, .026, z + .012], {bevel: .0015}); for (const y of [-.058, .058]) { g.box([.2025, Math.min(y, Math.sign(y) * .024), z - .012], [.2150, Math.max(y, Math.sign(y) * .024), z + .012], {bevel: .0015}); lathe(g, [.2150, y * .82, z], X, [[.0050, 0], [.0044, .0018], [0, .0026]], 10); } }
  // On either quarter a brass frame with a card of the deviations behind glass (Olympic; Aquitania). The figures are unknown and left open; heads and points of the compass by the usage of the time.
  for (const c of where === 'standard' ? [] : [145, -145]) {
    const w = 19.5, z0 = .655, z1 = .880, q = r + .0035; g.mat(BRASS); if (far) { for (const [a, b, u, v] of [[c - w, c - w + 2.6, z0, z1], [c + w - 2.6, c + w, z0, z1], [c - w, c + w, z0, z0 + .010], [c - w, c + w, z1 - .010, z1]]) strip(g, q, a, b, u, v, b - a > 9 ? 4 : 1); deviations(g, p, c, r, z0 + .010, 'far'); continue; }
    for (const [a, b, u, v] of [[c - w, c - w + 2.6, z0, z1], [c + w - 2.6, c + w, z0, z1], [c - w, c + w, z0, z0 + .010], [c - w, c + w, z1 - .010, z1]]) { strip(g, q, a, b, u, v, 6); for (const [z, up] of [[u, false], [v, true]]) g.loft((up ? [q, r - .001] : [r - .001, q]).map(R => Array.from({length: 7}, (_, i) => polar(a + (b - a) * i / 6, R, z)))); }
    for (const a of [c - w, c + w, c - w + 2.6, c + w - 2.6]) g.loft([z0, z1].map(z => [r - .001, q].map(R => polar(a, R, z))), {both: true});
    deviations(g, p, c, r, z0 + .010, 'near');
  }
  clinometer(g, on(180, S.front, S.tilt), S.dial, far);
  // Current to the lamp in the hood: from the deck up the port bow of the body into the case of the lamp.
  const a = 52, cable = [[0, S.lamp.y, S.lamp.z + .004], [0, S.lamp.y, S.lamp.z - .012], polar(74, .240, S.lamp.z - .034), polar(60, .230, S.lamp.z - .062), polar(a, .226, 1.17), polar(a, .226, .8), polar(a, .226, .4), polar(a, .228, .225), polar(a, .250, .185), polar(a, .283, .150), polar(a, .310, .105), polar(a, .378, .086), polar(a, .392, .060), polar(a, .392, 0)];
  if (far) {
    if (where === 'standard') namePlate(g, on(180, r, .784), true); else { g.at(on(180, r, .765), () => { g.mat(BRASS); g.fill(ringOf(14, 1).map(([y, z]) => [y * .044, z * .060]), ([y, z]) => [.0040, y, z], {step: 1}); }); g.mat('store/iron-japanned'); g.tube(cable, .0062, 4); }
  } else {
    if (where === 'standard') namePlate(g, on(180, r, .784));
    else g.at(on(180, r, .765), () => { g.mat(BRASS); const o = (a, b) => ringOf(36, 1).map(([y, z]) => [y * a, z * b]); g.fill(o(.044, .060), ([y, z]) => [.0040, y, z], {step: 1}); g.loft([-.003, .0040].map(v => [...o(.044, .060), o(.044, .060)[0]].map(([y, z]) => [v, y, z])), {both: true}); g.mat(INK); g.loft([.90, .93].map(k => [...o(.044 * k, .060 * k), [.044 * k, 0]].map(([y, z]) => [.0045, y, z])), {both: true}); [['LORD KELVIN’S', .026, .0050], ['PATENT', .013, .0066], ['KELVIN &', -.003, .0056], ['JAMES WHITE LTD', -.015, .0050], ['GLASGOW', -.030, .0066]].forEach(([t, z, h]) => line(g, t, 0, z, h, .0045, {weight: .14})); });
    if (where !== 'standard') { g.mat('store/iron-japanned'); g.tube(cable.flatMap((q, i, l) => i ? [q.map((v, k) => v * .7 + l[i - 1][k] * .3), q] : [q]), .0062, 8); g.mat(BRASS); for (const z of [.32, .52, .72, 1.10]) g.at(on(a, z > .9 ? .213 : r, z), () => { bush(g, [z > .9 ? .013 : .016, 0, 0], UP, .0060, .0078, -.007, .007, 12); g.box([0, -.020, -.007], [z > .9 ? .006 : .0092, .020, .007], {bevel: .0006}); }); g.at(place(...polar(a, .392, 0)), () => g.turn([[.022, 0], [.022, .005], [.013, .008], [.013, .020], [.0065, .024]], 6)); }
  }
  // Collar and hood.
  g.mat(BRASS); const [rh, zh] = S.hood.foot; g.turn([[.2150, S.rim], [.2170, S.rim + .002], [.2170, S.rim + .006], [.2150, S.rim + .008], [.2080, S.rim + .009], [rh, zh]], n(88)); if (!far) for (const a of [180, 60, -60]) lathe(g, polar(a, .2130, S.rim - .032), polar(a, 1, 0), [[.0070, 0], [.0060, .002], [.0035, .003], [.0035, .006], [.0050, .008], [0, .010]], 12); // screws that hold the hood
}

function post(g, far) {
  const S = B, n = v => far ? Math.max(12, Math.round(v * .34)) : v, W = .095, c = .026; // half the breadth of the post, and what is taken off its corners
  g.mat(WOOD); board(g, .190, .030, [[-.008, 0], [0, .004], [0, .030], [-.006, .038], [-.014, .042]], far ? 1 : 5); const eight = (w, k) => [[w, -w + k], [w, w - k], [w - k, w], [-w + k, w], [-w, w - k], [-w, -w + k], [-w + k, -w], [w - k, -w]], all = [0, 1, 2, 3, 4, 5, 6, 7];
  g.loft(([[.128, .042], [.128, .060], [.118, .072], [.104, .078], [.104, .100], [W, .112], [W, .640], [.102, .648], [.116, .656], [.116, .672], [.100, .680]]).map(([w, z]) => eight(w, c * w / W).map(([x, y]) => [x, y, z])), {closeU: true, creaseCol: all, creaseRow: [1, 4, 5, 6, 8, 9]}); balls({mat: m => g.mat(m === BRASS ? WEATHER : m), at: (...q) => g.at(...q), turn: (...q) => g.turn(...q)}, .150, .042, .014, far);
  if (far) { g.mat(WEATHER); for (const z of [.24, .51]) g.box([-W - .003, .032, z - .02], [-W + .001, .060, z + .02], {step: 1}); g.at(on(180, W, .375), () => lathe(g, [0, .036, 0], X, [[.009, 0], [0, .0024]], 6)); }
  if (!far) { g.mat(INK); g.loft([.165, .1662].map(z => [[-W - .0003, -.05, z], [-W - .0003, .05, z]]), {both: true}); g.loft([.585, .5862].map(z => [[-W - .0003, -.05, z], [-W - .0003, .05, z]]), {both: true}); for (const y of [-.05, .0488]) g.loft([.165, .5862].map(z => [[-W - .0003, y, z], [-W - .0003, y + .0012, z]]), {both: true}); // the door to the magnets, abaft
    g.mat(WEATHER); for (const z of [.24, .51]) { g.box([-W - .0016, .032, z - .02], [-W + .001, .060, z + .02], {}); rod(g, [-W - .002, .0495, z], UP, .0032, -.021, .021, 8); } g.at(on(180, W, .375), () => { g.at(place(0, .036, 0), () => { lathe(g, [0, 0, 0], X, [[.009, 0], [.009, .0016], [.007, .0024], [0, .0024]], 18); g.mat(INK); lathe(g, [.0024, 0, .002], X, [[.0022, 0], [0, .0002]], 8); g.box([.0024, -.0009, -.0055], [.0027, .0009, .001], {step: 1}); }); }); }
  // Neck and head of brass, a half ball about the axes of the rings, so that the bowl can swing in it.
  const ball = (R, a0, a1, k) => Array.from({length: k + 1}, (_, i) => { const t = (a0 + (a1 - a0) * i / k) * RAD; return [R * Math.cos(t), S.axis + R * Math.sin(t)]; });
  g.mat(WEATHER); g.turn([[.100, .680], [.098, .684], [.064, .694], [.054, .706], [.052, .722], [.058, .728], [.064, .734], [.058, .741], [.054, .752], [.058, .772], ...ball(.178, -66, 0, far ? 8 : 16), [.178, S.rim - .030], [.183, S.rim - .027], [.185, S.rim - .020], [.183, S.rim - .013], [.181, S.rim - .010], [.181, S.rim], [.174, S.rim]], n(72)); g.mat(WHITE); g.turn([[.174, S.rim], ...ball(.1735, 2, -88, far ? 5 : 14), [0, S.axis - .1735]], n(60));
  const G = S.globe; for (const e of [1, -1]) { g.mat(WEATHER); if (far) { for (const x of [-.017, .017]) g.box([x - .0095, Math.min(e * .150, e * .292), G.shelf - .006], [x + .0095, Math.max(e * .150, e * .292), G.shelf], {step: 1}); g.box([-.0265, Math.min(e * .284, e * .294), G.shelf - .006], [.0265, Math.max(e * .284, e * .294), G.shelf], {step: 1}); g.tube([[0, e * .278, G.shelf - .008], [0, e * .165, G.shelf - .034], [0, e * .080, G.shelf - .045]], t => .009 + .005 * t, 6); g.at(on(e * 90, .1445, G.shelf - .012), () => g.box([-.004, -.030, -.012], [.012, .030, .016], {step: 1})); } else { for (const x of [-.017, .017]) g.box([x - .0095, Math.min(e * .150, e * .292), G.shelf - .006], [x + .0095, Math.max(e * .150, e * .292), G.shelf], {bevel: .0012}); g.box([-.0265, Math.min(e * .284, e * .294), G.shelf - .006], [.0265, Math.max(e * .284, e * .294), G.shelf], {bevel: .0012}); g.tube([[0, e * .278, G.shelf - .008], [0, e * .235, G.shelf - .017], [0, e * .165, G.shelf - .034], [0, e * .080, G.shelf - .045]], t => .009 + .005 * t, 10); g.at(on(e * 90, .1445, G.shelf - .012), () => g.box([-.004, -.030, -.012], [.012, .030, .016], {bevel: .002})); } globe(g, e * G.y, G.z, G.r, G.shelf, far); }
  // Sockets of the ring, fast in the wall of the head: no loop of wire, for there is no room for one. Inferred.
  if (!far) for (const e of [1, -1]) { g.mat(BRASS); g.box([Math.min(e * .1655, e * .1745), -.009, S.axis - .012], [Math.max(e * .1655, e * .1745), .009, S.axis - .0036], {bevel: .0008}); for (const y of [-.0068, .0068]) g.box([Math.min(e * .1655, e * .1745), y - .0022, S.axis - .012], [Math.max(e * .1655, e * .1745), y + .0022, S.axis + .010], {bevel: .0006}); }
  const [rh, zh] = S.hood.foot; g.mat(WEATHER); g.turn([[.1795, S.rim], [.1805, S.rim + .003], [.1790, S.rim + .006], [.1690, S.rim + .008], [.1690, zh - .010], [.1735, zh - .007], [.1745, zh - .003], [.1720, zh + .001], [rh, zh + .003]], n(72)); g.mat(WHITE); g.turn([[.1660, zh], [.1660, S.rim]], n(50));
}

export default {
  name: 'bridge-binnacle', label: 'Compass by Kelvin & James White, Glasgow', evidence: 'The Shipbuilder 1911, p. 126: four Kelvin standard compasses. Olympic’s bridge (Commons, Navigation Bridge of the Olympic); Royal Museums Greenwich ACO1459, 10 in, about 1905, same maker; wheelhouse of Aquitania, 1914; docking bridge: st0402, Titanic at Queenstown',
  status: 'sister', ship: 'Olympic', note: 'Round binnacle: size from Olympic, form from Greenwich. Aft: outline from the photograph of Titanic, details inferred. That the standard compass looked like Greenwich’s: inferred', mount: 'floor', budget: 60000, wear: 1, material: WOOD,
  options: {form: 'plain', where: 'wheelhouse', lit: true}, forms: {far: {with: {form: 'far'}, at: 11, budget: 12000}}, look: [-.1, 0, 1.18],
  joints: {cable: [...polar(52, .392, 0)]}, photos: [
    {file: 'found/compasses/rmg-aco1459-a.jpg', note: 'Greenwich ACO1459', light: 'day', points: [[0, .316, 1.107, 246, 531], [0, -.316, 1.107, 1093, 523], [-.2424, .2424, .1299, 318, 1895], [-.2424, -.2424, .1299, 985, 1895], [.2424, .2424, .1299, 362, 1735], [.2424, -.2424, .1299, 963, 1735], [-.235, 0, .9218, 646, 785], [0, .2406, 1.4144, 325, 107], [0, -.2406, 1.4144, 981, 107], [-.225, .295, .055, 231, 1990], [-.225, -.295, .055, 1074, 1990], [-.295, 0, 0, 652, 2088]]},
    {file: 'found/compasses/rmg-aco1459-b.jpg', note: 'Its card', light: 'day'}, {file: 'found/bridge-gear/aq.jpg', crop: [760, 700, 1010, 1150], note: 'Aquitania', light: 'day'}, {file: 'other/gaps-quarters/img/cBridge.jpg', crop: [1070, 470, 1500, 1210], note: 'Olympic, hood off', light: 'day'}],
  works: train,
  draw(g, p) {
    const {form, where, lit} = p.with, far = form === 'far', dock = where === 'docking', S = spec(where), O = [0, 0, S.axis]; g.step = .3;
    if (dock) post(g, far); else round_(g, p, far);
    const metal = dock ? WEATHER : BRASS; drawHood(g, S.hood, {far, metal}); for (const e of [1, -1]) lamp(g, e * S.lamp.y, S.lamp.z, S.lamp.h, S.lamp.r, far, dock ? WEATHER : undefined);
    if (lit) g.lamp([0, S.lamp.y - S.lamp.r - .035, S.axis + (dock ? .13 : .19)], [1, .66, .34], .12, .010);
    if (!far && !dock) grommet(g, O);
    p.move('ring', () => ring(g, O, S.ring, dock ? .0125 : .0305, far)); p.move('bowl', () => bowl(g, O, far));
    p.move('card', () => g.at(place(0, 0, S.axis - SINK, SHOWN[where] * RAD), () => card(g, {far}))); // north lies so far to port of the bow: 289 is 71 to starboard
    if (!dock) p.move('plumb', () => plumb(g, on(180, S.front, S.tilt), S.dial, far));
    if (where === 'standard') p.move('mirror', () => mirror(g, O, far));
    // Drawn as it stood: turned up over its hinge, or shut.
    const [hx, , hz] = S.hood.hinge, c = Math.cos(raisedAt(where) * RAD), s = Math.sin(raisedAt(where) * RAD); g.mat(metal); g.box([hx - .004, -.050, hz - .010], [hx + .010, .050, hz - .003], {bevel: .001});
    p.move('lid', () => { g.at({X: [c, 0, -s], Y, Z: [s, 0, c], o: [hx - c * hx - s * hz, 0, hz + s * hx - c * hz], flip: false}, () => { lid(g, S.hood, metal, far ? 20 : 48); const q = S.hood.plane(0, .95, .009); g.box([Math.min(q[0], hx) - .002, -.022, Math.min(q[2], hz) - .001], [Math.max(q[0], hx) + .001, .022, Math.max(q[2], hz) + .001], {}); }); g.mat(metal); rod(g, [hx, 0, hz], Y, .0042, -.046, .046, 10); });
  },
};
