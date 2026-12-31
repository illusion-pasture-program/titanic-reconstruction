// The steering compartment, C deck right aft: two steering engines, quadrant, tillers,
// telemotors and hand gear set down; the pipes, rods and cables that end on them; the plating
// of the counter round the room; the trunks under the two skylights of the poop. The port
// engine is at work, the other slid out of gear: which it was is not known, inferred.
// Objects: props/steering-*.mjs; measures: steering/numbers.mjs; runs: crew/tools/runs-steering.mjs;
// page with sources and doubts: crew/props/steering-gear.md.
import {plan, deckZ, headAt, half, aftEnd} from '../plan.mjs';
import {outward} from '../sheets.mjs';
import {netHalf} from '../hull.mjs';
import * as lights from '../lights-inside.mjs';
import {lineOf, stretch} from '../networks.mjs';
import {clip} from '../bare-kit.mjs';
import {laid} from '../rooms/machinery-laid.mjs';
import {valve, flange} from '../rooms/machinery-kit.mjs';
import {CRANK, ZC, SB, OUT} from '../steering/numbers.mjs';
import {BOX} from '../steering/transmitter.mjs';
import {pieces} from '../steel.mjs';
import {sternItems} from '../structure/stern.mjs';

export const AT_WORK = 'port', WALL = 7.646;
const IRON = 'store/iron-japanned', len = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])), mix = (a, b, t) => a + (b - a) * t;
const C = x => deckZ('C', x), DOWN = [0, 0, -1], UP = [0, 0, 1], ALONG_X = o => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o, flip: false});

// A small pipe or a cable along its run between two of its places, held by clips to what is
// behind it. `to`: that direction, and how far it is.
// `beams`: it hangs under the beams of B instead, with a clip on every one it crosses.
function thin(g, id, {a, b, mat, to = () => null, beams = false}) {
  const {line, sec} = stretch(id, a, b), r = sec.d / 2; g.mat(mat); g.tube(line, r, 10);
  if (beams) { for (const m of pieces('beam', -10, 5.6).filter(m => m.id.startsWith('steel/beam/B/'))) { const x = m.path[0][0] + .045, foot = m.path[0][2] - m.size[1] / 2, [lo, hi] = [m.path[0][1], m.path[1][1]]; for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], t = (x - p[0]) / (q[0] - p[0]); if (!(t >= 0 && t < 1)) continue; const at = p.map((v, j) => mix(v, q[j], t)); if (at[1] < lo || at[1] > hi || foot - at[2] > .16 || foot < at[2]) continue; g.mat('store/brass-dull'); clip(g, {at, r, along: p.map((v, j) => q[j] - v), out: UP, reach: Math.max(foot - at[2], r)}); break; } } return; }
  for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], l = len(p, q), n = Math.floor(l / .9); for (let k = 0; k < n; k++) { const t = (k + .5) / n, at = p.map((v, j) => mix(v, q[j], t)), o = to(at, p.map((v, j) => (q[j] - v) / l)); if (o && o.reach < .16) { g.mat('store/brass-dull'); clip(g, {at, r, along: p.map((v, j) => q[j] - v), out: o.out, reach: Math.max(o.reach, r)}); } } }
}
const onDeck = ([x, , z]) => ({out: DOWN, reach: z - C(x)});

export default function steering(s) {
  const put = (g, n, w = {}) => g.put('prop/' + n, CRANK.x, 0, ZC, 0, {with: w});
  const E = {parent: 'deck/C', material: 'store/green-grey-paint', evidence: SB, status: 'sister', ship: 'Olympic', region: 'steering'};
  s.part({id: 'steering', name: 'Steering gear', ...E, note: 'Built by Harland and Wolff, Wilson-Pirrie type; telemotors by Brown Brothers'});
  for (const side of ['port', 'starboard']) {
    const idle = side !== AT_WORK, W = {side, idle};
    s.part({id: 'steering/engine-' + side, name: `Steering engine, ${side}`, ...E, parent: 'steering', note: idle ? 'Stands by, slid forward on its bed out of gear: inferred' : 'At work: inferred'}, g => { for (const n of ['bed', 'cylinders', 'wheels', 'motion', 'control']) put(g, 'steering-engine-' + n, W); });
    s.part({id: 'steering/telemotor-' + side, name: `Telemotor cylinder, ${side}`, ...E, parent: 'steering'}, g => put(g, 'steering-telemotor', {side}));
  }
  s.part({id: 'steering/hand-gear', name: 'Hand gear of the after bridge', ...E, parent: 'steering'}, g => put(g, 'steering-hand-gear'));
  s.part({id: 'steering/head', name: 'Quadrant and tillers on the rudder head', ...E, parent: 'steering'}, g => { for (const n of ['quadrant', 'tiller', 'tiller-spare', 'stock', 'carrier']) put(g, 'steering-' + n); });
  s.part({id: 'steering/transmitter', name: 'Transmitter of the helm indicators', ...E, parent: 'steering', status: 'inferred'}, g => { put(g, 'steering-transmitter'); const x = CRANK.x + BOX.at[0], up = headAt('C', x) + .004; for (const s of [1, -1]) { const a = x + s * .055, b = x + s * .08, c = x + s * .11; /* between beams 150A and 151A */ g.box([Math.min(a, b), -.02, ZC + 1.99], [Math.max(a, b), .02, up], {step: 1}); g.box([Math.min(a, c), -.03, up - .012], [Math.max(a, c), .03, up], {step: 1}); } });

  // --- steam and exhaust: up abaft the wall of the smoking room, athwart before the engines ---------
  const N = {...E, parent: 'steering', status: 'inferred', note: 'Way inferred: crew/tools/runs-steering.mjs'}, sides = [['port', 0], ['starboard', OUT]];
  const steam = ['steam/steering', ...sides.map(([n]) => 'steam/steering-branch/' + n)], exhaust = ['steam/steering-exhaust', ...sides.map(([n]) => 'steam/steering-exhaust-branch/' + n)];
  const riser = id => { const L = lineOf(id).line, i = L.findIndex((p, j) => j && (p[2] - 20.5) * (L[j - 1][2] - 20.5) <= 0 && p[2] !== L[j - 1][2]), [x, y] = L[i]; return [x, y, C(x)]; };
  // A flat bar on either side of the pipe, up to the plating between two beams, and a strap under it.
  const hanger = (g, id, y) => { const w = lineOf(id), [x, , z] = w.line.reduce((b, q) => q[1] < b[1] ? q : b) /* its end to starboard: the length athwart */, r = w.sec.d / 2, up = headAt('C', x) + .004; g.mat(IRON); for (const e of [-1, 1]) { g.box([x + e * (r + .004) - .004, y - .018, z], [x + e * (r + .004) + .004, y + .018, up], {step: .5}); g.box([x + e * (r + .03) - .034, y - .025, up - .014], [x + e * (r + .03) + .034, y + .025, up], {step: 1}); } clip(g, {at: [x, y, z], r: r + .001, along: [0, 1, 0], out: UP, reach: r}); };
  s.part({id: 'steering/steam-pipe', name: 'Steam to the steering engines', ...N, net: steam}, g => {
    const foot = riser(steam[0]); laid(g, steam[0], {a: foot, ends: [0, 0], every: 2.6}); g.mat(IRON); flange(g, foot, UP, .085, {n: 6}); for (const y of [2.1, .1, -1.9]) hanger(g, steam[0], y);
    for (const [n] of sides) {
      const id = 'steam/steering-branch/' + n, L = lineOf(id).line, e = L.at(-1), y = L[0][1]; laid(g, id, {ends: [1, 1], every: 0});
      valve(g, [6.02, y, e[2]], [1, 0, 0], .062, {up: [0, y > 0 ? -.35 : .35, -.94], stem: 1.6, body: 'store/green-grey-paint', hand: IRON}); // stop valve, its wheel in reach
      g.mat('store/brass-dull'); g.at(ALONG_X([5.70, y, e[2]]), () => g.turn([[.064, 0], [.098, 0], [.098, .022], [.080, .026], [.080, .078], [.098, .082], [.098, .104], [.064, .104]], 18)); // slip joint: the engine slides
    }
  });
  s.part({id: 'steering/exhaust-pipe', name: 'Exhaust of the steering engines', ...N, net: exhaust, evidence: 'The Shipbuilder 1911: exhaust to the main condensers'}, g => {
    const foot = riser(exhaust[0]); laid(g, exhaust[0], {b: foot, ends: [0, 0], every: 2.6}); g.mat(IRON); flange(g, foot, UP, .105, {n: 6}); for (const y of [2.4, .65, -1.1, -2.9]) hanger(g, exhaust[0], y);
    for (const [n] of sides) { const id = 'steam/steering-exhaust-branch/' + n, L = lineOf(id).line; laid(g, id, {ends: [1, 0], every: 0}); g.mat('store/brass-dull'); g.at(ALONG_X([6.20, L[0][1], L.at(-1)[2]]), () => g.turn([[.084, 0], [.122, 0], [.122, .024], [.102, .028], [.102, .092], [.122, .096], [.122, .12], [.084, .12]], 20)); }
  });
  // --- the two pipes from the bridge, a branch of each to either cylinder --------------------------------
  s.part({id: 'steering/telemotor-pipe', name: 'Pipes of the telemotor', ...N, material: 'store/copper-dull', net: ['a', 'b'].flatMap(k => ['signal/telemotor-pipe/' + k, 'signal/telemotor-branch/' + k])}, g => {
    const flat = f => (p, d) => Math.abs(d[2]) > .5 ? null : f(p), mat = 'store/copper-dull';
    for (const k of ['a', 'b']) {
      const main = 'signal/telemotor-pipe/' + k, branch = 'signal/telemotor-branch/' + k, y = lineOf(main).path.find(p => p[0] < 7.6)[1];
      thin(g, main, {a: [WALL - .06, y, 22.79], mat, to: flat(p => p[2] < 21 ? onDeck(p) : {out: UP, reach: headAt('C', p[0]) - p[2]})}); thin(g, branch, {mat, to: flat(onDeck)});
      g.mat('store/brass-dull'); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: UP, o: lineOf(branch).line[0], flip: false}, () => g.turn([[.011, -.035], [.018, -.035], [.018, .035], [.011, .035]], 10));
    }
    // A stand before the hand gear holds the pair where it comes down.
    g.mat(IRON); const x = 6.095, z = C(6.1); for (const y of [.235, .535]) g.box([x - .006, y - .02, z], [x + .006, y + .02, 21.62], {step: 1});
    for (const h of [21.0, 21.6]) { g.mat(IRON); g.box([x - .006, .215, h - .02], [x + .006, .555, h + .02], {step: 1}); for (const y of [.295, .475]) { g.mat('store/brass-dull'); clip(g, {at: [6.05, y, h], r: .011, along: UP, out: [1, 0, 0], reach: x - .006 - 6.05}); } }
  });
  // --- rudder indicator: its supply and the way to the dials --------------------------------------------
  s.part({id: 'steering/indicator-cable', name: 'Cables of the helm transmitter', ...N, material: 'store/rubber-black', net: ['signal/helm-indicator', 'el/fixed/cable/helm-transmitter']}, g => {
    const mat = 'store/rubber-black';
    thin(g, 'signal/helm-indicator', {a: [WALL - .06, .34, 22.785], mat, beams: true}); thin(g, 'el/fixed/cable/helm-transmitter', {mat, beams: true});
  });
  // The box these lamps and the transmitter are fed from hangs on the forward wall; its two feeders come through that wall.
  s.part({id: 'steering/fuse-box', name: 'Fuse box right aft on C', ...N, material: IRON, evidence: 'The Shipbuilder 1911, Fig. 127: fuse boxes; place by the runs of electrical', net: ['el/box/C-aftofP-p', 'el/feeder/cable/C-aftofP-p', 'el/em/cable/C-aftofP-p', 'el/fixed/cable/helm-transmitter']}, g => {
    const [x, y, z] = lineOf('el/feeder/cable/C-aftofP-p').line.at(-1), a = y - .475, b = y + .475; g.mat(IRON); g.box([x - .055, a, z - .8], [WALL - .02, b, z], {bevel: .008, step: .4}); g.box([x - .067, a + .03, z - .77], [x - .055, b - .03, z - .03], {bevel: .004, step: .4});
    g.mat('store/brass-dull'); for (const e of [-.26, .26]) { g.box([x - .075, y + e - .012, z - .43], [x - .067, y + e + .012, z - .37], {step: 1}); }
    for (const id of ['el/feeder/cable/C-aftofP-p', 'el/em/cable/C-aftofP-p']) { const L = lineOf(id).line, i = L.findIndex((p, j) => j && p[0] < WALL + .03 && L[j - 1][0] >= WALL + .03), [p, q] = [L[i - 1], L[i]], t = (p[0] - WALL - .03) / (p[0] - q[0]), from = p.map((v, k) => mix(v, q[k], t)); thin(g, id, {a: from, mat: 'store/rubber-black'}); }
    for (const e of [-.2, 0]) { g.mat('store/brass-dull'); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: UP, o: [x, y + e, z], flip: false}, () => g.turn([[.026, 0], [.026, .02], [.018, .026], [.012, .05]], 12)); }
    g.mat('store/rubber-black'); g.tube([[x, y + .012, z - .005], [x, y + .012, z + .201]], .0106, 10);
  });
  // --- the shaft from the wheel of the after bridge-------------------------------------------------------
  s.part({id: 'steering/after-wheel-shaft', name: 'Shaft from the wheel of the after bridge', ...N, material: 'store/steel-oiled', net: ['signal/after-wheel/rod-2']}, g => {
    const {line: [p, q], sec} = lineOf('signal/after-wheel/rod-2'), z = headAt('C', p[0]); g.mat('store/steel-oiled'); g.tube([[p[0], 0, deckZ('B', p[0]) + .002], q], sec.d / 2, 14, {caps: true});
    g.mat('store/green-grey-paint'); g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: DOWN, o: [p[0], 0, z], flip: false}, () => g.turn([[.10, 0], [.10, .018], [.05, .022], [.045, .07], [.027, .072]], 18));
  });
  // Above the deck. st0402 shows a dark box, .9 broad, close under the bridge below its wheel. Its foot
  // is at z 25.11 (+-.07), counted from the fore edge of the bridge; what is above 25.40 that edge hides,
  // so the lid at LID is inferred, as the shaft of the list needs it. What lies in it, and the way from there, is inferred: a
  // pair of equal bevels under the foot of the wheel, a shaft forward, a second pair on a hollow post.
  // The post stands where a cowl hides the deck in the photograph.
  s.part({id: 'steering/after-wheel-gear', name: 'Gear box and shaft under the wheel of the after bridge', ...N, parent: 'deck/B', region: 'out-decks', material: 'store/black-paint', ship: 'Titanic', evidence: 'st0402, Titanic: the box under the bridge; The Shipbuilder 1911, p. 124: worked from the docking bridge', note: 'Box seen in st0402; gears, shaft and post inferred. Stands still while the bridge steers', net: ['signal/after-wheel', 'signal/after-wheel/rod-1', 'signal/after-wheel/bevel-1', 'signal/after-wheel/rod-2']}, g => {
    const {line: [p, q], sec} = lineOf('signal/after-wheel/rod-1'), bridge = plan.moorings.bridge, under = bridge.z, wheel = bridge.fittings.find(f => f[0] === 'wheel')[1], deck = deckZ('B', q[0]), r = sec.d / 2, z = p[2], turned = (o, Z, rows, n = 16) => g.at(Math.abs(Z[2]) > .5 ? {X: [1, 0, 0], Y: [0, Z[2], 0], Z, o, flip: false} : {X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o, flip: false}, () => g.turn(rows, n));
    // The box, on two hangers; the spindle of the wheel comes down into its lid.
    g.mat('store/black-paint'); const LID = under - .12; g.box([wheel - .15, -.45, 25.11], [p[0], .45, LID - .015], {bevel: .012, step: .3}); g.box([wheel - .17, -.47, LID - .015], [p[0] + .02, .47, LID], {bevel: .004, step: .3});
    for (const y of [-.34, .34]) { g.box([wheel + .05, y - .03, LID], [wheel + .065, y + .03, under], {step: .3}); g.box([wheel, y - .04, under - .012], [wheel + .12, y + .04, under], {step: .3}); g.box([wheel, y - .04, LID], [wheel + .12, y + .04, LID + .012], {step: .3}); }
    turned([wheel, 0, LID], UP, [[.075, 0], [.075, .014], [.05, .02], [.045, .05], [.026, .052]]); turned([wheel, 0, under], DOWN, [[.07, 0], [.07, .012], [.045, .016], [.04, .04], [.026, .042]]);
    g.mat('store/steel-oiled'); g.tube([[wheel, 0, LID + .04], [wheel, 0, under - .03]], r, 12);
    // The shaft forward, in a bearing hung from the fore edge of the bridge.
    g.tube([[p[0] - .02, 0, z], [q[0] - .09, 0, z]], r, 14); g.mat('store/black-paint'); turned([p[0], 0, z], [1, 0, 0], [[.06, 0], [.06, .014], [.042, .018], [.038, .04], [.026, .042]]);
    const h = 4.36; turned([h - .04, 0, z], [1, 0, 0], [[.026, 0], [.045, .001], [.045, .08], [.026, .081]]); g.box([h - .03, -.012, z + .04], [h + .03, .012, under], {step: .4}); g.box([h - .05, -.07, under - .014], [h + .05, .07, under], {step: .4});
    // The second box on its post, which keeps hands and water from the shaft down to the deck.
    const b = .085; g.box([q[0] - b, -b, z - b], [q[0] + b, b, z + b], {bevel: .018, step: .2}); turned([q[0], 0, z + b], UP, [[.062, 0], [.062, .012], [.03, .018], [0, .019]]); turned([q[0] - b - .03, 0, z], [1, 0, 0], [[.026, 0], [.05, .001], [.05, .031]]);
    turned([q[0], 0, deck], UP, [[.13, 0], [.13, .018], [.075, .03], [.057, .06], [.057, z - b - .03 - deck], [.075, z - b - .02 - deck], [.075, z - b - deck]], 18);
    g.mat('store/steel-nut'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .3; g.tube([[q[0] + .102 * Math.cos(a), .102 * Math.sin(a), deck + .014], [q[0] + .102 * Math.cos(a), .102 * Math.sin(a), deck + .034]], .012, 6, {caps: true}); }
  });

  // --- underfoot: chequered plates where the engines are worked, trays and oil where they drip ----------
  s.part({id: 'steering/floor', name: 'Floor plates and drip trays of the steering gear', ...E, parent: 'steering', material: 'store/tread-black', evidence: 'The Shipbuilder 1911, p. 213: Litosilo within; size of the plates by crew/briefs/flooring.md', status: 'inferred', note: 'The floor itself is bare Litosilo. Plates, trays and oil are inferred from the work done here'}, g => {
    const x0 = 5.67, wide = .90, gap = .006, t = .010;
    for (const [i, own] of [['store/tread-bright', 0], ['store/tread-black', .9]].entries()) { // the row at the valves is trodden bright
      const a = x0 + i * (wide + gap), w = 1.80; g.mat(own[0]); for (let y = -5.4 + own[1]; y < 5.39 - (i ? .9 : 0); y += w) { const v = (q, z) => g.box([a, q[0], C(a + wide / 2) - .02], [a + wide, q[1], C(a + wide / 2) + z], {bevel: .002, step: .6}); v([y + gap / 2, Math.min(5.4, y + w) - gap / 2], t); }
    }
    // A shallow pan of sheet iron: sides .03, oil on its bottom.
    const pan = (a, b, c, d) => { const z = C((a + b) / 2), s = .004; g.mat('store/steel-sheet'); g.box([a, c, z - .01], [b, d, z + .004], {step: .5}); for (const [p, q] of [[[a, c], [a + s, d]], [[b - s, c], [b, d]], [[a, c], [b, c + s]], [[a, d - s], [b, d]]]) g.box([...p, z], [...q, z + .03], {step: .5}); g.mat('store/engine-bed-wet'); g.box([a + .012, c + .012, z], [b - .012, d - .012, z + .006], {step: .5, skip: '-z'}); };
    for (const s of [1, -1]) pan(1.52, 2.02, Math.min(s * 2.84, s * 3.25), Math.max(s * 2.84, s * 3.25)); pan(5.43, 5.65, -.20, .20);
    // Oil that has crept into the composition, darker than the floor and with a shine: under the rim of
    // the quadrant by each pinion, before the trays, round the carrier.
    g.mat('store/engine-bed-wet'); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (const [x, y, r] of [[3.38, .86, .20], [3.22, 1.18, .09], [3.36, -.98, .17], [3.05, -.80, .07], [2.26, 2.74, .10], [1.36, 3.05, .13], [1.30, -3.02, .10], [.38, .42, .12], [.44, -.30, .16], [.58, .02, .06], [-.2, .78, .08]]) { const k = [rnd() * 6, rnd() * 6, rnd() * 6]; g.fill(Array.from({length: 26}, (_, i) => { const a = i / 26 * 2 * Math.PI, R = r * (1 + .16 * Math.sin(2 * a + k[0]) + .10 * Math.sin(3 * a + k[1]) + .05 * Math.sin(5 * a + k[2])); return [x + R * Math.cos(a), y + R * .8 * Math.sin(a)]; }), ([u, v]) => [u, v, C(u) + .0025], {step: .5}); }
  });

  // --- the plating of the counter, with frames and side lights; before x 5 the hull has its own ----------
  const from = -4.9;
  s.part({id: 'steering/shell', name: 'Side of the ship round the steering gear', ...E, parent: 'steering', material: 'steelWhite', evidence: 'Lines of the ship; frames and side lights as in the rooms before it', status: 'inferred', note: 'Bare plate as in the stores: inferred. The six lights right aft show from outside only'}, g => {
    const net = (x, z) => { const n = netHalf(x, z); return Number.isFinite(n) ? Math.min(n, half(x, z)) : half(x, z); };
    for (const side of [1, -1]) lights.bare(g, {d: 'C', side, a: from, b: side > 0 ? 5.37 : 5.5, foot: C, head: x => headAt('C', x) + .02, lights: lights.lightsOf('C', side, from, 5.37), ring: x => half(x, C(x)), knees: true, shell: net});
    // Round the stern: rows of plate from one quarter to the other, from deck to deck, within the shell.
    g.mat('steelWhite'); const n = 48, m = 12, foot = x => C(x) - .03, head = x => headAt('C', x) + .03;
    const P = Array.from({length: m + 1}, (_, k) => Array.from({length: n + 1}, (_, i) => {
      const c = Math.max(0, Math.cos(Math.PI * (i / n - .5))) ** .9, s = Math.sign(i - n / 2), x0 = mix(from, aftEnd(22), c), z = mix(foot(x0), head(x0), k / m), end = aftEnd(z) + .01, x = mix(from, end, c), o = outward(x, z), d = .065 + .075 * Math.min(1, c * 4);
      if (!s) return [end - .01 + d, 0, z]; return [x - o[0] * d, s * Math.max(0, half(x, z) + o[1] * d), z]; // o[1] is below nought
    }));
    const V = P.map(r => r.map(p => { const o = outward(p[0], p[2]), s = Math.sign(p[1]); return g.vertex(p, s ? [-o[0], s * o[1], -o[2]] : [1, 0, 0], [p[1], p[2]]); }));
    for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [V[k][i], V[k][i + 1], V[k + 1][i + 1], V[k + 1][i]]; g.tri(a, c, b); g.tri(a, d, c); }
    // Her frames there, those of the one list (structure/stern.mjs), as they stand out from the plate: a web
    // inward and a flange along it. The two that stand under a beam have a knee to it.
    for (const f of sternItems().filter(f => f.what === 'counter frame' && f.path[0][0] < from - .1)) {
      const s = f.port, L = f.path, inward = [f.side[1] * s, -f.side[0] * s], at = z => { const i = Math.min(L.length - 1, Math.max(1, L.findIndex(p => p[2] >= z) < 0 ? L.length - 1 : L.findIndex(p => p[2] >= z))), t = (z - L[i - 1][2]) / (L[i][2] - L[i - 1][2]), x = mix(L[i - 1][0], L[i][0], t), end = aftEnd(z), c = Math.max(0, Math.min(1, (from - x) / (from - end))), d = .04 + .075 * Math.min(1, c * 4), o = outward(Math.max(x, end + .02), z); return [x - o[0] * d, mix(L[i - 1][1], L[i][1], t) + s * o[1] * d, z]; };
      const x0 = L.at(-1)[0], lo = C(Math.max(-6.9, x0)), hi = headAt('C', Math.max(-9.2, x0)), Z = Array.from({length: 9}, (_, i) => mix(lo, hi, i / 8)), leg = [[0, -.03], [0, .12], [.06, .12], [.06, .111], [.009, .111], [.009, -.03]]; g.mat('steelWhite');
      g.loft(leg.map(([a, b]) => Z.map(z => { const p = at(z); return [p[0] + f.side[0] * a + inward[0] * b, p[1] + f.side[1] * a + inward[1] * b, z]; })), {both: true, creaseRow: [1, 2, 3, 4]});
      if (Math.abs(f.side[1]) < .01) { const foot = hi - .2286, y = at(foot)[1] - s * .10; for (const flip of [false, true]) g.fill([[y + s * .06, hi - .005], [y - s * .36, hi - .005], [y - s * .36, foot - .06], [y - s * .04, foot - .42], [y + s * .06, foot - .42]], ([u, v]) => [x0 + (flip ? -.005 : .005), u, v], {step: .5, flip}); }
    }
    // The bar that joins it to the deck: a flat side on the deck, an upright one on the plate.
    const inner = P[0].map((p, i) => { const q = P[0][Math.max(0, i - 1)], r = P[0][Math.min(n, i + 1)], t = [r[0] - q[0], r[1] - q[1]], l = Math.hypot(...t); return [t[1] / l, -t[0] / l]; });
    g.loft([[.16, -.02], [.16, .012], [.03, .012], [.022, .11], [.004, .11]].map(([d, z]) => P[0].map((p, i) => [p[0] + inner[i][0] * d, p[1] + inner[i][1] * d, C(p[0]) + z])), {both: true, creaseRow: [1, 2, 3]});
  });
  // The skylights over the cylinders, seen from below: sides of plate down to the beams.
  s.part({id: 'steering/skylight-wells', name: 'Plate wells under the skylights over the steering engines', ...E, parent: 'steering', material: 'store/gloss-white', evidence: 'NARA 5722336, poop deck, and Plate IV: two skylights over the engines; Fig. 139: engines higher than the deck', status: 'inferred', note: 'That the cylinders stand up into them follows from the heights'}, g => {
    for (const c of plan.cuts.filter(c => /^steering engine/.test(c.name))) {
      const t = .012, z0 = deckZ('B', 4.6) - .36, z1 = deckZ('B', 4.6) + .56; g.mat('store/gloss-white');
      for (const [y, k] of [[c.lo, 1], [c.hi, -1]]) g.box([c.a - .01, Math.min(y - k * .01, y + k * t), z0], [c.b + .01, Math.max(y - k * .01, y + k * t), z1], {step: .6}); /* .01 into the edge of the deck, which it is fast to */ for (const [x, k] of [[c.a, 1], [c.b, -1]]) g.box([Math.min(x, x + k * t), c.lo, deckZ('B', x) - .33], [Math.max(x, x + k * t), c.hi, z1], {step: .6});
    }
  });
}
export const views = {
  steering: {name: 'Steering gear, from forward', group: 'Steering gear', eye: [7.45, .9, 22.3], target: [2.5, .5, 21.5], fov: 78},
  'steering-photo': {name: 'Steering engine as in Fig. 140', group: 'Steering gear', eye: [7.245, 1.29, 21.847], target: [4.99, -2.014, 21.806], fov: 55.2}, // the camera of the picture, fitted to 13 points of the engine: 66 degrees across
  'steering-side': {name: 'Steering engine from outboard', group: 'Steering gear', eye: [6.4, 7.2, 22.1], target: [3.9, 2.8, 21.7], fov: 62},
  'steering-aft': {name: 'Quadrant from aft', group: 'Steering gear', eye: [-3.6, 3.2, 22.6], target: [1.6, .2, 21.7], fov: 70},
  'steering-quadrant': {name: 'Pinion on the quadrant', group: 'Steering gear', eye: [2.1, 2.6, 22.55], target: [3.6, 1.0, 21.9], fov: 60},
  'steering-valve': {name: 'Control valve and screw', group: 'Steering gear', eye: [6.7, 2.2, 22.1], target: [5.1, 3.2, 21.8], fov: 55},
  'steering-hand': {name: 'Hand gear and control shafts', group: 'Steering gear', eye: [7.2, -.9, 22.2], target: [5.4, .1, 21.4], fov: 50},
  'steering-telemotor': {name: 'Telemotor cylinder', group: 'Steering gear', eye: [1.6, 5.2, 22.1], target: [1.5, 3.0, 20.95], fov: 55},
};
