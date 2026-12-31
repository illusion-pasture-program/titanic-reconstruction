// The promenade of A at arm's length: what hangs under the boat deck, the rivets and
// down pipes of the bulwark, the expansion joint on frame 28 aft, posts and header of the
// recess, the outer frames of the bay windows, hand rails on the houses, and frames,
// stays and rail at the front. Posts, stiffeners, plating and cap: houses.mjs, upper.mjs
// and front.mjs, all from RAIL in side.mjs. Stations only from steel.mjs.
//
// What was read, with the camera st0399e (Titanic, port, looking aft; posts on frames,
// planks .133, bays of the plan; 3.6 px over 46 points of 3000 x 2234):
//   box        y 11.343 to 11.62, .18 under the beams; black sleeve round it at 28A
//   pipes      lagged: y 11.14, .22 thick; y 12.375, .155; y 10.70, .11; collars at PIPES.
//              The two inboard turn in near 113.5: the big one up between two beams, the
//              small one in sight under them
//   by house   pale thin run y 9.95; dark run in lengths with pale clips, y 10.09, to x 119
//   lamps      (130.30, 11.91) and (128.47, 10.25): midway between beams, two rows
//   rivets     deckhead .128 apart along each beam; bulwark .127 apart, 1.015 up
//   down pipes by the posts 8A, 17A, 20A, 26A: read again below, at RAIN
//   recess     six posts in the line y 9.55 between 111.27 and 95.07
//   rail       .90 up, under the window (sill 1.06 there: see `railUnder`)
// Read again with the cameras of crew/photos (front-of-a, deck-a-port-aft and -forward,
// each solved from the print's own marks; rms 1.0 to 1.7 dots): posts, stiffeners, weather
// line, edge of the deck, bays, and all of the front. Those of compare.json had the middle
// of the plate wrong, by 220 dots at st0339.
//
// The deckhead reads higher over A than the plan has it: beams about 2.74 to 2.90 up by three
// cameras, ours 2.644 (board 2402). Everything here hangs from the beams as they are drawn,
// and moves with them.
import {cross, place, sub} from '../core.mjs';
import {take} from '../claims.mjs';
import {plan, deckZ, inside} from '../plan.mjs';
import {entryOf, lineOf, listOf, stretch} from '../networks.mjs';
import {readings} from '../readings.mjs';
import {exposed} from '../air.mjs';
import {aHalf, edgeHalf} from '../sheets.mjs';
import {FRAMES, LIGHT, between, facing, lengths, middle, pieces, archRing} from '../steel.mjs';
import {DECK} from '../section.mjs';
import {A_FORE, FRONT_LAMPS, HANG, RAIL, SWEEPS} from '../side.mjs';
import {A_FRAMES, JOINT} from '../houses.mjs';
import {ceilingLamps, A_ROW, aRow, decked} from '../topside.mjs';
import {onWall} from '../fittings.mjs';
import {OUT} from '../props/deck-a-rail-ball.mjs';

const WHITE = 'store/gloss-white~1', IRON = 'store/iron-japanned~2', LEATHER = 'store/leather-black', TAU = Math.PI * 2, OUTSIDE = 'out-deck-a';
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), at = name => FRAMES.find(f => f.name === name).x;
const zA = x => deckZ('A', x), plate = x => deckZ('boat', x) - DECK;
// The lower edge of the beams: whatever runs along the ship hangs from it.
export const under = x => plate(x) - LIGHT.deep;
const twice = (s, draw) => { const m = s.material; draw(s); s.material = m; s.at(place(0, 0, 0, 0, {mirror: true}), () => draw(s)); s.material = m; };
// Points of a run along the ship, one on each second frame, so that it follows the sheer.
const along = (a, b) => [a, ...between(a + .3, b - .3).filter((_, i) => i % 2 === 0).map(f => f.x), b];

// The lanes that were read, and where each run turns in to a house. The courses themselves
// are runs of the ship's networks, made from these by crew/tools/decks-pipes-runs.mjs: what
// each pipe was, and the reasons, stand there. Run it after any change here. Forward all turn
// in at frame 70F, between the cabins and abaft the stairs to the bridge (Bob Read).
//
// The trunk: st0399 and st0312 look at it from either side, and their sight lines to its two
// lower edges meet at y 11.34 and 11.62, whatever the height of the deckhead (they meet .22
// over ours: board 2402). The collars, st0399, in our heights: lengths of 4.65 on the two big
// pipes, 3.55 on the small one, none more than .6 off.
export const BOX = {lo: 11.343, hi: 11.62, deep: .18, from: 54.75, to: 193.08};
export const PIPES = [
  {id: 'inner', run: 'cold', y: 11.14, r: .108, drop: .122, collars: [127.6, 4.65], from: middle(112.95), to: 192.75},
  {id: 'small', run: 'drink', y: 10.70, r: .056, drop: .074, collars: [130.75, 3.55], from: 113.45, to: 192.42},
  {id: 'outer', run: 'hot', y: 12.375, r: .078, drop: .096, collars: [130.9, 4.65], from: middle(101.6), to: middle(192.5)},
];
// The thin runs. Farther aft than `aft` a wall stands in the line of those by the houses.
// Beside the trunk two water pipes: st0312 has one turn in at the forward end of the smoking
// room, near x 84, and one go on aft close against the trunk.
// By the houses each conduit is in two stretches. Forward both end in the bay at x 119
// (st0399). Aft of the recess the dark one lies at y 9.0 and not 10.1: there it enters and
// leaves the walls of the plan just where st0312 shows it, at x 77.9, 83.1 and 89.7. The pale
// one keeps its line and ends near x 83. In the recess between there is none.
export const LINES = {
  slim: {drink: 11.175, cold: 11.27, r: .030, drop: .160, turn: middle(84)}, // level with the lower edge of the trunk: st0312 sees them beside it from outboard, with a narrow dark gap
  aft: at('70A'), fore: 193.2, // `fore`: there the stairs to the bridge stand open
  dark: {r: .0135, fore: {y: 10.09, from: middle(119.33)}, aft: {y: 9.0, to: 89.40}},
  pale: {r: .0115, fore: {y: 9.95, from: middle(119.33) + .10}, aft: {y: 9.95, to: middle(82.8)}},
};
// A lamp close to the wall between two bays: st0312, one, to port. Starboard mirrored.
export const WALL_LAMP = {x: middle(73.7), y: 9.35};
// Slim dark pipes close against the plating (st0399, st0312: 8 dots, .03 thick, their middle at
// y 14.30). Those of st0399 stand forward of their post, those of st0312 abaft: each print
// looks along the other side of the webs and sees its pipes whole. On two of them a dark box .13 by .24, .54 and .34 up.
export const DOWN = ['8A', '17A', '20A', '26A', '39A', '45A'];
export const RAIN = {off: name => ['39A', '45A'].includes(name) ? -.12 /* read as -.09; clear of the flange of the beam */ : .15, in: .049, r: .016, foot: .10, bend: .05, boxes: {} /* the dark boxes at 17A and 45A are hydrants, as P3616 of Olympic shows close to: ship/trades/fire-gear.mjs */, box: [.127, .07, .24]};
// Posts 7 to 8 dots wide in st0399 where .041 of radius gives 13; over them two rails with
// daylight between, not a plate.
export const RECESS = {y: 9.55, r: .028, posts: ['23A', '26A', '29A', '31A', '35A', '38A'], end: '21A' /* st0399, fitted to the six posts: before the first the header slopes up to a beam */, from: 95.07, to: 111.274, deep: .20};
export const PITCH = .128, SILL_LAP = .985; // over the deck; the glass begins at 1.16
// The front bulwark, st0339 by the camera front-of-a. Frames are plain flat plates, their feet
// at y 3.6, 5.7, 6.7 and 7.2; palms of the stays at 1.475, 3.25, 5.41 and about 7.1. The other
// places are inferred. The cap is a rail .30 broad; the frames stand out abaft it. All of it
// goes with the front of A (A_FORE in side.mjs): that one camera had the inner edge of the cap at
// 202.20, four pictures together put the plate at 202.27 (#2583), and a cap .30 broad cannot
// have both. The breadth and the heights, read against the house wall behind, are kept.
const AT = v => Math.round((A_FORE.front + v) * 1e3) / 1e3;
export const FRONT = {face: AT(-.34), plate: AT(-.03), foot: .05, frames: [1.8, 3.6, 5.7, 6.7, 7.2, 9.1, 11.0, 12.9], stays: [[1.475, 1.8], [3.25, 3.6], [5.41, 5.7], [7.1, 7.2], [8.9, 9.1], [10.75, 11.0], [12.6, 12.9]], seen: [1.475, 3.25, 5.41, 7.1], palm: AT(-.655), head: .70, r: .029, cap: [AT(-.29), .30], rail: .955, brackets: [-8.985, -7.785, -6.58, -5.41, -4.2, -2.98, -1.77, -.56, .79, 2.0, 3.33, 4.5, 5.65, 6.8, 7.95, 8.985], read: [-8.985, -7.785, -6.58, -5.41, -1.77, -.56, .79, 2.0, 3.33]};
export const TRUNK = {x: [200.88, 201.75], y: [-2.85, 3.1], deep: .43};
// Posts, stiffeners and weather line of the open side: st0399 and st0312 by their own cameras.
// The post is .135 deep in all, a flange outside and a web, whose knee runs .36 in along the
// beam in one round, flush with its web. A stiffener has a straight inner edge down to the
// deck and a blunt sloping head, .93 up at the plate and .79 at the edge. The line is made
// fast 2.08 to 2.14 up, by a solid lump and no open ring, and hangs in one soft bow, lowest
// near the forward post of each bay; past the last post it runs on to the swept plate.
export const POST = {half: .065, thick: .014, deep: .121, knee: .36, web: .018};
export const STIFF = {deep: .09, head: [.79, .93], blunt: .055, flange: .075, foot: [.045, .10]};
export const LINE = {up: 2.10, bow: .05, to: SWEEPS.aAft.whole - .20};
// A dark round spot in the plating close forward of each stiffener's head: st0312, four in a
// row; st0399 has the same. A hole or a socket: what for is not known.
export const SPOT = {on: .10, up: .90, r: .0175};

const T = {evidence: 'st0399 (Titanic, port) by the camera st0399e', status: 'photograph', region: OUTSIDE};

// ---------------------------------------------------------------- overhead
// The stretches of a run that lie in the open, under the boat deck: [metres, metres] along it.
// `lo` and `hi`: only between these places along the ship.
export function inOpen(id, lo = -99, hi = 999) {
  const {line, along: m, length} = lineOf(id), out = [], n = Math.max(2, Math.ceil(length / .06)); let a = null, was = 0;
  const open = t => { let i = m.findIndex((v, k) => k && v >= t); if (i < 0) i = line.length - 1; const u = (t - m[i - 1]) / (m[i] - m[i - 1] || 1), p = line[i - 1].map((v, q) => v + (line[i][q] - v) * u); return p[0] >= lo && p[0] <= hi && p[2] < plate(p[0]) && p[2] > zA(p[0]) && Math.abs(p[1]) < edgeHalf(p[0]) && exposed('A', p[0], p[1]); };
  const edge = (inn, off) => { for (let k = 0; k < 12; k++) { const c = (inn + off) / 2; if (open(c)) inn = c; else off = c; } return wallAt(inn, off > inn ? 1 : -1) ?? inn; };
  // `exposed` knows the walls only by squares of .2 m, so what it calls the end of the open
  // lies up to that far before the wall, and every pipe that went into a house stopped short
  // of it in the air. The true end is the wall of the plan itself, the first one the run
  // crosses near there; its plates and lining stand round that line and close over the pipe.
  const flat = t => { let i = m.findIndex((v, k) => k && v >= t); if (i < 0) i = line.length - 1; const u = (t - m[i - 1]) / (m[i] - m[i - 1] || 1); return [0, 1].map(q => line[i - 1][q] + (line[i][q] - line[i - 1][q]) * u); };
  const wallAt = (t, way) => { let p = flat(Math.max(0, Math.min(length, t - way * .25))); for (let k = -24; k <= 45; k++) { const s = t + way * k * .01; if (s <= 0 || s >= length) continue; const q = flat(s); for (const w of plan.houses.A.walls) { const d = [q[0] - p[0], q[1] - p[1]], e = [w.q[0] - w.p[0], w.q[1] - w.p[1]], c = d[0] * e[1] - d[1] * e[0]; if (Math.abs(c) < 1e-9) continue; const f = [w.p[0] - p[0], w.p[1] - p[1]], u = (f[0] * e[1] - f[1] * e[0]) / c, v = (f[0] * d[1] - f[1] * d[0]) / c; if (u >= 0 && u <= 1 && v >= -.001 && v <= 1.001) return s - way * .01 * (1 - u); } p = q; } return null; };
  for (let k = 0; k <= n; k++) {
    const t = length * k / n, now = open(t);
    if (now && a === null) a = k ? edge(t, was) : 0; if (!now && a !== null) { const b = edge(was, t); if (b - a > .05) out.push([a, b]); a = null; } was = t;
  }
  if (a !== null) out.push([a, length]); return out;
}
// The stretch with a corner at least every `step` metres: light is baked at the corners.
export function finely(id, a, b, step = .6) {
  const {line, sides} = stretch(id, a, b), L = [line[0]], S = [sides?.[0]];
  for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], n = Math.max(1, Math.ceil(Math.hypot(...q.map((v, k) => v - p[k])) / step)); for (let j = 1; j <= n; j++) { L.push(p.map((v, k) => v + (q[k] - v) * j / n)); S.push(sides?.[j < n ? i - 1 : i]); } }
  return {line: L, sides: S};
}
// Draws what of the runs `ids` lies in the open, at the size they have in the networks.
const drawRuns = (g, ids, n, lo, hi) => { for (const id of ids) { const r = lineOf(id).sec.d / 2; for (const [a, b] of inOpen(id, lo, hi)) g.tube(finely(id, a, b, .914).line, r, n, {caps: true}); } };
// Every run of the list crew/runs/decks-pipes.json whose name matches.
const mine = re => [...listOf('decks-pipes').keys()].filter(id => re.test(id) && entryOf(id).path);
// The main lagged pipe of a lane: its roll collars where two lengths of lagging meet, and
// its hangers, a flat strap on every third beam, painted over with it.
function lagged(g, ids, {y, r, drop, collars: [first, every], from, to}, side) {
  const z = x => under(x) - drop, Y = side * y; g.mat(WHITE); drawRuns(g, ids, r > .06 ? 16 : 12);
  // Where the stout lagging gives way to a thinner one it is worked off to it in a slope, as a
  // lagger finishes his canvas; cut square, it looked like the end of the pipe.
  for (let i = 1; i < ids.length; i++) {
    const [p, q] = [ids[i - 1], ids[i]].map(id => lineOf(id)), thin = p.sec.d < q.sec.d ? p : q, big = Math.max(p.sec.d, q.sec.d) / 2, small = thin.sec.d / 2, L = .16; if (big - small < .01) continue;
    const id = ids[thin === p ? i - 1 : i], N = 4, cut = thin === p ? k => thin.length - L * k / N : k => L * k / N;
    if (!inOpen(id).some(([a, b]) => a <= cut(0) + 1e-6 && b >= cut(0) - 1e-6)) continue;
    const at = t => { let j = thin.along.findIndex((v, k) => k && v >= t); if (j < 0) j = thin.line.length - 1; const u = (t - thin.along[j - 1]) / (thin.along[j] - thin.along[j - 1] || 1); return thin.line[j - 1].map((v, k) => v + (thin.line[j][k] - v) * u); };
    g.tube(range(0, N, N).map(k => at(cut(k))), t => big + (small + .001 - big) * t, r > .06 ? 16 : 12);
  }
  // A soft wide bell: the lagging of the forward length swells to a lip and drops at once to
  // the next length, no two alike (st0399: .29 to .31 over the lip on the biggest).
  const collar = x => { const v = Math.sin(x * 7.3), L = .11 + r * (.9 + .25 * v), up = .012 + r * (.30 + .05 * v), T = [0, .10, .16, .24, .36, .52, .72, 1], H = [0, .82, 1, .97, .78, .46, .16, 0]; g.tube(T.map(t => [x + (t - .16) * L, Y, z(x)]), t => r + .001 + up * H[Math.round(t * 7)], 16); };
  for (let x = first; x > from + .35; x -= every) collar(x); for (let x = first + every; x < to - .35; x += every) collar(x);
  for (const f of between(from + .4, to - .4).filter((_, i) => i % 3 === 1)) { g.tube([-.014, .014].map(d => [f.x + d, Y, z(f.x + d)]), r + .002, 16); if (drop - r > .008) g.box([f.x - .014, Y - .003, z(f.x) + r - .004], [f.x + .014, Y + .003, under(f.x)], {step: 1}); }
}
const FORE = 'Forward of x 131 no photograph shows it: its way to frame 70 forward is Bob Read’s, its service inferred. ';
function overhead(s) {
  // The long runs are parts of their own on each side of the after expansion joint.
  for (const [end, from, to] of [['', JOINT, 999], ['-aft', -99, JOINT]]) {
  s.part({...T, id: 'deck-a/duct/box' + end, name: 'Ventilating trunk along the promenade, port', parent: 'deck/boat', material: WHITE, net: ['air/decks/trunk'], evidence: T.evidence + '; st0312 (Titanic) for its course by the smoking room', note: FORE + 'Port only: Olympic has none to starboard (H1541), nor has st0374 at the after end.'}, g => {
    const {lo, hi, deep} = BOX, id = 'air/decks/trunk', {sec: {w, h}} = lineOf(id); g.mat(WHITE);
    for (const [a, b] of inOpen(id, from, to)) { const {line, sides} = finely(id, a, b, .457), corner = (u, v) => line.map((p, i) => [0, 1, 2].map(k => p[k] + sides[i][k] * u * w / 2 + (k === 2 ? v * h / 2 : 0))), C = [[-1, 1], [-1, -1], [1, -1], [1, 1]].map(c => corner(...c)); const m = line.length >> 1, flip = cross(line[m].map((v, k) => v - line[m - 1][k]), sides[m])[2] > 0; for (let i = 1; i < 4; i++) g.loft([C[i - 1], C[i]], {flip}); } // one sheet that faces out: a second one behind it spoils the light
    // A narrow flange along its lower outer edge, bright in the photograph.
    const p0 = Math.max(from, BOX.from + .4), p1 = Math.min(to, BOX.to - .4), P = [p0, ...between(p0 + .3, p1 - .3).map(f => f.x), p1], row = (y, d) => P.map(x => [x, y, under(x) - d]);
    g.loft([[hi - .001, deep + .003], [hi + .016, deep + .003], [hi + .016, deep - .004], [hi, deep - .004]].map(p => row(...p)), {both: true}); void lo;
  });
  }
  const NAMES = {inner: ['Cold water main, lagged', ['fresh/decks/cold-tank', 'fresh/decks/cold-over', 'fresh/decks/cold']], small: ['Drinking water main, lagged', ['fresh/decks/drink']], outer: ['Heated water main, lagged', ['fresh/decks/hot-tank', 'fresh/decks/hot', 'fresh/decks/hot-over']]};
  for (const p of PIPES) { const [name, net] = NAMES[p.id]; s.part({...T, id: 'deck-a/pipe/' + p.id, name: `${name}, under the boat deck to port`, parent: 'deck/boat', material: WHITE, net, evidence: T.evidence + '; collars and hangers as on Olympic, H1541', note: FORE + (p.id === 'outer' ? 'Its turn inboard near x 102 is seen.' : p.id === 'inner' ? 'Its turn at the recess and its course behind the posts there are seen.' : 'Its turn at the recess is seen.')}, g => lagged(g, net, p, 1)); }
  s.part({id: 'deck-a/pipe/sanitary', name: 'Sanitary salt water main, lagged, under the boat deck to starboard', parent: 'deck/boat', material: WHITE, region: OUTSIDE, net: ['salt/decks/sanitary'], evidence: 'H1541 and P3616 (Olympic, starboard): one big pipe, where st0399 (Titanic) has three and a trunk to port', status: 'sister', ship: 'Olympic', note: 'Size and lane from the big pipe to port. Service, and that it crosses to the recess in sight under the beams, inferred.'}, g => lagged(g, ['salt/decks/sanitary'], PIPES[0], -1));
  s.part({...T, id: 'deck-a/pipe/slim', name: 'Two slim water pipes beside the trunk, aft from the recess', parent: 'deck/boat', material: WHITE, net: ['fresh/decks/drink-aft', 'fresh/decks/cold-aft'], evidence: 'st0312 and st0399 (Titanic)', note: 'Port only. Where they turn in: Bob Read; service inferred.'}, g => { g.mat(WHITE); drawRuns(g, ['fresh/decks/drink-aft', 'fresh/decks/cold-aft'], 8); });
  const leads = kind => mine(new RegExp(`^el/decks/[ps]/${kind}(/|$)`));
  for (const [end, from, to] of [['', JOINT, 999], ['-aft', -99, JOINT]]) {
  s.part({...T, id: 'deck-a/pipe/pale' + end, name: 'Pale conduit near the houses and its leads to the inner lamps', parent: 'deck/boat', material: WHITE, net: leads('lamps-em'), note: 'Starboard, and forward of x 131, inferred. Service inferred.'}, g => { g.mat(WHITE); drawRuns(g, leads('lamps-em'), 5, from, to); });
  s.part({...T, id: 'deck-a/cable/conduit' + end, name: 'Dark conduit near the houses, a clip on each beam, and its leads to the outer lamps', parent: 'deck/boat', material: IRON, net: leads('lamps'), evidence: T.evidence + '; st0312 and st0374 (Titanic); H1541 (Olympic) for the clips', note: 'Starboard after Olympic. Forward of x 131, and the service, inferred.'}, g => {
    const {r} = LINES.dark; g.mat(IRON); drawRuns(g, leads('lamps'), 6, from, to);
    for (const k of [-1, 1]) for (const end of ['fore', 'aft']) {
      const X = lineOf(`el/decks/${k < 0 ? 's' : 'p'}/lamps/${end}`).line.map(p => p[0]), a = Math.max(from + .1, Math.min(...X)), b = Math.min(to - .1, Math.max(...X)), Y = k * LINES.dark[end].y, bare = x => exposed('A', x, Y) && exposed('A', x, Y - k * .05); g.mat(IRON); if (b < a) continue;
      for (const f of between(a, b - .6).filter((q, i) => i % 4 === 2 && bare(q.x + .457))) g.tube([-.05, .05].map(d => [f.x + .457 + d, Y, under(f.x + .457) - r - .003]), r + .005, 8, {caps: true});
      g.mat(WHITE); for (const {x} of between(a, b).filter(f => bare(f.x))) { const q = facing(x) * .045; g.box([x + q - .011, Y - .036, under(x) - .003], [x + q + .011, Y + .036, under(x)], {step: 1}); g.box([x + q - .011, Y - r - .003, under(x) - 2 * r - .006], [x + q + .011, Y + r + .003, under(x) - .003], {bevel: .003, step: 1}); }
    }
  });
  }
  // No pipe under the edge of A, over the side of B: st0406 and Stuart (Titanic) and H1502 (Olympic)
  // show none there, only the channel and beam ends of structure/edge-a.mjs.
  // Rivets of the plating: one row through the upper flange of each beam.
  s.kind('deck-a/rivets-8', {label: 'Rivet heads under the boat deck', material: WHITE, evidence: 'st0399, st0374 (Titanic); H1519, H1541 (Olympic)', status: 'photograph'}, g => { for (let i = 0; i < 8; i++) g.at(place(0, (i - 3.5) * PITCH, 0), () => g.turn([[.0005, -.0045], [.0055, -.003], [.0085, 0]], 6)); }); // small and flat: near by they are pale marks (st0399), from six metres nothing (st0312)
  s.part({...T, id: 'deck-a/deckhead-rivets', name: 'Rivets along the beams under the boat deck', parent: 'deck/boat', material: WHITE, note: 'On each beam of steel.mjs, in its flange as drawn there. The seams between the plates are not drawn: where they lie is not known.'}, g => {
    for (const {x} of between(plan.weather.A.a + .5, 202)) for (const [a, b] of lengths('boat', x, {open: y => exposed('A', x, y) && Math.abs(y) > 7.8, least: 1.1})) { const n = Math.floor((b - a - .1) / (8 * PITCH)), m = (a + b) / 2; for (let i = 0; i < n; i++) g.put('deck-a/rivets-8', x + facing(x) * .046, m + (i - (n - 1) / 2) * 8 * PITCH, plate(x) - LIGHT.thick); }
  });
  s.part({...T, id: 'deck-a/lamps-inner', name: 'Second row of lamps, near the houses', parent: 'deck/boat', material: WHITE, region: 'out-lamps', net: mine(/^el\/decks\/[ps]\/lamps-em\/lamp-\d+\/lead$/), evidence: T.evidence + ': one at (128.47, 10.25), two beams aft of one in the outer row', note: 'The same pitch as in the outer row is inferred; H1541 (Olympic) also has the two rows in turn. Starboard mirrored.'}, g => ceilingLamps(g, innerRow()));
  s.part({...T, id: 'deck-a/lamps-wall', name: 'Lamp by the wall between two bays of the smoking room', parent: 'deck/boat', material: IRON, region: 'out-lamps', net: mine(/^el\/decks\/[ps]\/lamp-wall\/lead$/), evidence: 'st0312 (Titanic, port): dark, close to the wall', note: 'Only there: between the other bays no photograph shows whether there was one. Starboard mirrored.'}, g => { g.mat(IRON); drawRuns(g, mine(/^el\/decks\/[ps]\/lamp-wall\/lead$/), 6); ceilingLamps(g, [1, -1].map(k => [WALL_LAMP.x, k * WALL_LAMP.y, plate(WALL_LAMP.x), 1.6])); });
}
// A lamp needs deck above it: `decked`, which the outer row in topside.mjs keeps too.
export {decked};
// Two frames aft of each lamp of the outer row, where the walk is wide enough and there is
// a deck to hang from: one pair would hang in the openings of the stairs to the bridge.
export const innerRow = () => aRow(0, 198).map(([x, y, , w]) => { const X = middle(x - 2 * A_ROW.beam); return [X, Math.sign(y) * 10.25, plate(X), w]; }).filter(([x, y]) => x < 198 && decked(x, y) && [-.3, .3].every(d => exposed('A', x + d, y - Math.sign(y) * .3)));

// ------------------------------------------------- inside of the bulwark
const drawnIn = (deep, {from, to, foot}) => [[foot, 0], ...range(0, 1, 6).map(t => [deep - (deep - foot) * (1 - t) ** 2, to + (from - to) * t])];
// One post on the rail at x, to starboard: the flange outside, the web and its knee.
function post(g, x, {half: w = POST.half} = {}) {
  const {thick: t, deep: D, knee, web} = POST, y = -edgeHalf(x) - .002, foot = zA(x) + RAIL.top - .01, top = plate(x) + .06, low = under(x), R = knee - D; g.mat(WHITE);
  g.box([x - w, y, foot], [x + w, y + t, top], {step: .7}); g.box([x - w - .012, y - .012, foot + .008], [x + w + .012, y + t + .010, foot + .030], {bevel: .004, step: 1});
  const ring = [[t, foot], [D, foot], ...range(0, Math.PI / 2, 10).map(a => [D + R * (1 - Math.cos(a)), low - R + R * Math.sin(a)]), [knee, top], [t, top]];
  for (const u of w > .2 ? [-w + .05, w - .05] : [0]) { for (const flip of [false, true]) g.fill(ring, ([v, z]) => [x + u + (flip ? -web : web) / 2, y + v, z], {step: .7, flip}); g.loft([-web / 2, web / 2].map(v => ring.slice(1, -1).map(([q, z]) => [x + u + v, y + q, z])), {both: true}); }
}
// Under the rail: at each post the web goes on down and draws in toward the plating from .62
// up; on every frame between stands an angle.
export function stiffener(g, x, y, z0, atPost) {
  const {web} = POST, S = STIFF, edge = atPost ? [...drawnIn(POST.deep, {from: .62, to: .25, foot: .045}), [POST.deep, RAIL.top - RAIL.cap]] : [[S.foot[0], 0], [S.foot[0], .02], [S.deep, S.foot[1]], [S.deep, S.head[0]], [S.blunt, S.head[1]]];
  // Points up both edges, a hand apart: with corners only, the shade of the corners was drawn
  // over the whole face as one bright wedge.
  const corners = [], fine = l => l.flatMap((p, i) => { if (!i) return [p]; const a = l[i - 1], n = Math.max(1, Math.round(Math.hypot(p[0] - a[0], p[1] - a[1]) / .2)); return range(0, 1, n).slice(1).map(t => [a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t]); });
  // It ends on what it is riveted to, the plate (.030) or its own flange (.038), and its blunt
  // tip stands clear of that: at 2 mm the light took the tip for a buried corner and gave it the
  // open day, and the head shone as a white wedge.
  const root = atPost ? .0302 : .0384, top = [root, edge.at(-1)[1]], rim = [edge[0]]; for (let i = 1; i <= edge.length; i++) { corners.push(rim.length - 1); rim.push(...fine([edge[i - 1], edge[i] ?? top]).slice(1)); }
  const ring = [[root, 0], ...rim, ...fine([top, [root, 0]]).slice(1, -1)];
  for (const flip of [false, true]) g.fill(ring, ([v, z]) => [x + (flip ? -web : web) / 2, y + v, z0 + z], {step: .6, flip});
  g.loft([-web / 2, web / 2].map(u => rim.map(([v, z]) => [x + u, y + v, z0 + z])), {both: true, creaseCol: atPost ? [1, 2] : corners.slice(1)});
  if (!atPost) g.box([x + web / 2, y + .029, z0], [x + S.flange, y + .038, z0 + S.head[1]], {step: 1, skip: '-y'});
}
const POSTS = [...A_FRAMES, JOINT];
export function stiffeners(g, from, to) {
  g.mat(WHITE); for (const {x} of FRAMES) if (x >= from && x <= to) for (const u of x === JOINT ? [-.21, .21] : [0]) stiffener(g, x + u, -aHalf(x), zA(x), POSTS.includes(x));
  const n = 10; g.mat('store/black-paint'); for (const {x} of FRAMES) if (x >= from && x <= to && !POSTS.includes(x)) { const X = x + SPOT.on, y = -aHalf(X) + .0315; g.fill(range(0, 2 * Math.PI, n).slice(0, -1).map(a => [SPOT.r * Math.cos(a), SPOT.r * Math.sin(a)]), ([u, v]) => [X + u, y, zA(X) + SPOT.up + v], {step: 1, flip: true}); }
}
// The bulwark with its posts and line: drawn here in place of upper.mjs and houses.mjs (see `before`).
function openSide(s) {
  const a0 = plan.weather.A.a, rail = SWEEPS.aAft.open, line = range(a0, rail, 58).map(x => [x, -edgeHalf(x)]);
  s.part({id: 'deck-a/bulwark', name: 'Bulwark of the open promenade', parent: 'deck/A', material: 'whitePlates', region: OUTSIDE, evidence: 'st0399 and st0312 (Titanic, port) inside; st0386 and Stuart outside', status: 'photograph', note: 'Starboard mirrored. The dark spot by each stiffener is in both prints; what it is for is not known.'}, () => twice(s, g => {
    for (const [k, m, flip] of [[0, 'whitePlates', false], [.03, WHITE, true]]) { g.mat(m); g.loft([-.12, .01, .2, .5, .8, .95, RAIL.top - RAIL.cap].map(t => line.map(([x, y]) => [x, y + k, zA(x) + t])), {flip, uv: (i, j) => [line[j][0], i * .6]}); }
    stiffeners(g, a0 + .2, SWEEPS.aAft.whole - .3); // on under the sweep, as the wood does
    nosed(g, line.map(([x, y]) => [x, y + RAIL.wide / 2 - .03, zA(x) + RAIL.top - RAIL.cap]), RAIL.wide, RAIL.cap);
  }));
  s.part({id: 'deck-a/posts', name: 'Posts of the A promenade', parent: 'deck/A', material: WHITE, region: OUTSIDE, evidence: 'st0386, every one to starboard, on every third frame; st0399 and st0312 (Titanic) for the form', status: 'photograph', note: 'Port mirrored: st0333 agrees as far as it shows them.'}, () => twice(s, g => { for (const x of A_FRAMES) post(g, x); post(g, JOINT, {half: .26}); }));
  s.part({id: 'deck-a/weather-line', name: 'Line along the posts of A', parent: 'deck-a/posts', material: IRON, region: OUTSIDE, evidence: 'st0399 and st0312 (Titanic)', status: 'photograph', note: 'Its forward end at the swept plate is inferred; that it held the weather cloths too.'}, () => twice(s, g => {
    const X = [...POSTS, LINE.to].sort((a, b) => a - b), Y = x => -edgeHalf(x) - .030, sag = t => LINE.bow * Math.sin(Math.PI * t ** 1.6); g.mat(IRON);
    for (let i = 1; i < X.length; i++) g.tube(range(0, 1, 10).map(t => { const x = X[i - 1] + (X[i] - X[i - 1]) * t; return [x, Y(x), zA(x) + LINE.up - sag(t)]; }), .0065, 5);
    // A shackle with the line drawn through it: from the deck one dark lump, thickest below.
    for (const x of X) { const y = Y(x), z = zA(x) + LINE.up, L = range(0, 1, 4); g.tube(L.map(t => [x - .040 + .080 * t, y, z - .003]), t => .0065 + .0125 * Math.sin(Math.PI * t), 7); g.tube(L.map(t => [x, y, z + .014 - .045 * t]), t => .004 + .013 * Math.sin(Math.PI * t), 7); g.tube([[x, y, z], [x, y + .030, z]], .008, 5); }
  }));
}
// The rail: a full round nosing on both edges and a top a little crowned.
const nosed = (g, path, w, t) => { g.mat(RAIL.wood); const h = t / 2, side = k => range(-Math.PI / 2, Math.PI / 2, 6).map(a => [k * (w / 2 - h * .8 + h * .8 * Math.cos(a)), h + h * Math.sin(a) * k]); g.mould([...side(1), ...side(-1), side(1)[0]], path); };
function bulwarks(s) {
  // Close and flat, in the tone of the plate: 20 dots apart at the second bay of st0399 where
  // .13 gave 27.
  // They are part of the plate, not a kind set down on it: that was lit by the open air
  // behind the plate and stood on it as a string of white beads.
  const N = 10;
  for (const [end, a, b] of [['', plan.weather.A.a + .2, SWEEPS.aAft.whole - .1], ['-fore', SWEEPS.aFore.whole + .1, A_FORE.turn]]) s.part({...T, id: 'deck-a/bulwark-rivets' + end, name: 'Row of rivets under the rail of A', parent: 'deck/A', material: WHITE, note: 'The few larger dark heads lower down stand at no rule that could be found and are left out. Forward part and starboard inferred.'}, g => {
    { const L = FRAMES.filter(f => f.x > a && f.x < b).map(f => f.x); for (let i = 1; i < L.length; i++) for (const k of [-1, 1]) { const [p, q] = k < 0 ? [L[i - 1], L[i]] : [L[i], L[i - 1]], Y = x => k * (aHalf(x) - .0302), a = Math.atan2(Y(q) - Y(p), q - p); for (let j = 0; j < N; j++) { const x = p + (q - p) * (j + .5) / N; g.at(place(x, Y(x), zA(x) + RAIL.top - RAIL.cap - .025, a + Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn([[.009, 0], [.0005, .002]], 5)); } } }
  });
  // Under the windows of the closed part one thin line runs the whole length: st0386 has it 2 dots
  // under the glass, Stuart 5 (.13 to .2), about where the rail stands on the open part. The foot of
  // the upper strake lapped over the lower one: so read, and its .014 of proud edge inferred.
  s.part({...T, id: 'deck-a/sill-lap', name: 'Lap of the plating under the windows of A', parent: 'deck/A', material: 'whitePlates', evidence: 'st0386 and Stuart (Titanic), starboard', status: 'photograph', note: 'Port mirrored.'}, g => twice(g, h => {
    h.mat('whitePlates'); const [a, b] = [SWEEPS.aAft.whole, SWEEPS.aFore.whole], X = [a, ...between(a + .3, b - .3).map(f => f.x), b], row = (o, d) => X.map(x => [x, -aHalf(x) - o, zA(x) + SILL_LAP + d]);
    h.loft([row(0, -.004), row(.014, -.004), row(.014, .018), row(-.002, .034)], {both: true});
  }));
  // The wood does not end where the plating sweeps up: it runs on level inside it.
  s.part({...T, id: 'deck-a/rail-on', name: 'Rail of A inside the swept plating', parent: 'deck/A', material: RAIL.wood, note: 'Seen from 2F forward to x 132.1, where the picture ends. That it stops where the plating is whole, and that the forward sweep has the same, is inferred. Starboard mirrored.'}, () => twice(s, g => {
    const w = RAIL.wide - .06; for (const [a, b] of [[SWEEPS.aAft.open - .01, SWEEPS.aAft.whole - .05], [SWEEPS.aFore.whole + .05, SWEEPS.aFore.open + .01]]) nosed(g, range(a, b, 5).map(x => [x, -aHalf(x) + .032 + w / 2, zA(x) + RAIL.top - RAIL.cap]), w, RAIL.cap);
  }));
  // A strip closes the ends of the beams above, no deeper than the plate that hangs outside:
  // both prints show one thin edge there, 2.75 to 2.78 over the deck, and the beams, and the
  // knees at the posts, going lower. It was a channel as deep as the beams, across the knees.
  const WING_FACE = readings.wing.curve[0][0];
  for (const [end, a, b, status, note] of [['aft', plan.weather.boat.a + .1, SWEEPS.aAft.whole, 'photograph', 'Starboard mirrored.'], ['fore', SWEEPS.aFore.whole, WING_FACE - .06, 'inferred', 'As aft, where it is seen. It ends behind the plating across the bridge wing.']]) s.part({...T, status, id: 'deck-a/edge-bar-' + end, name: 'Strip along the edge of the boat deck, over the open side', parent: 'deck/boat', material: WHITE, note}, () => twice(s, g => {
    g.mat(WHITE); const deep = HANG.boat - DECK, thick = .028, out = .012; { const P = [a, ...between(a + .3, b - .3).map(f => f.x), b], row = (v, d) => P.map(x => [x, -edgeHalf(x) + out + v, plate(x) - Math.max(d, .004)]);
      const ring = [[0, 0], [0, deep], [thick, deep], [thick, 0]]; for (let i = 1; i < ring.length; i++) g.loft([row(...ring[i - 1]), row(...ring[i])], {flip: true}); }
  }));
  s.part({...T, id: 'deck-a/pipe/down', name: 'Down pipes at the posts of A', parent: 'deck-a/posts', material: WHITE, net: mine(/^waste\/decks\/[ps]\/rain-/), evidence: T.evidence + '; Olympic has the same, H1541', note: `Seen in front of the posts ${DOWN.join(', ')}. That they drain the boat deck is inferred from the foot, which turns out through the plating, seen at 8A only; they are slim for it. Those at 39A and 45A are in st0312. The dark box at 17A and 45A is a hydrant, drawn by the trade fire-gear. Starboard mirrored.`}, g => {
    for (const [side, k] of [['s', -1], ['p', 1]]) for (const name of DOWN) {
      const id = `waste/decks/${side}/rain-${name}`, {r} = RAIN, x = at(name) + RAIN.off(name), y = k * (edgeHalf(x) - RAIN.in), z = zA(x), top = plate(x), {length} = lineOf(id), up = RAIN.boxes[name], [w, d, h] = RAIN.box, face = k * (edgeHalf(x) - .0305); g.mat(IRON);
      g.tube(finely(id, [x, y, top], length - .02, .4).line, r, 10); g.at(place(x, y, top - .010), () => g.turn([[r, 0], [.034, 0], [.034, .010]], 12));
      if (up) g.box([x - w / 2, Math.min(face, face - k * d), z + up], [x + w / 2, Math.max(face, face - k * d), z + up + h], {bevel: .008}); }
  });
}

// ------------------------------------------------------- expansion joint, 28A
function joint(s) {
  s.part({...T, id: 'deck-a/joint', name: 'Black strip and sleeve of the after expansion joint on A', parent: 'hull/joint-aft', material: LEATHER, note: 'The strip stands .09 inboard of the post, follows its round and goes down through the rail to the deck. That it is leather, folded between two posts, is inferred from Wilding’s account of the covers. The forward joint runs between windows, where no photograph shows its inner side. Starboard mirrored.'}, () => twice(s, g => {
    const x = JOINT, z0 = zA(x), low = under(x), E = edgeHalf(x), D = POST.deep, R = POST.knee - POST.deep, B = .087, H = .032; g.mat(LEATHER); // 10 to 12 dots broad in st0399 where .05 gave 15 to 17
    // The inner line of the post, [inboard of the plating, height, outward normal].
    const line = [[D, z0 + .02, 1, 0], [D, z0 + .6, 1, 0], [D, z0 + RAIL.top, 1, 0], [D, low - R - .4, 1, 0], ...range(0, Math.PI / 2, 8).map(t => [D + R * (1 - Math.cos(t)), low - R + R * Math.sin(t), Math.cos(t), -Math.sin(t)]), [D + R + .02, low, 0, -1]];
    const fold = range(-1, 1, 8).map(u => [u * H, B * Math.sqrt(Math.max(0, 1 - u * u)) - .10 * (Math.abs(u) === 1)]);
    g.loft(line.map(([v, z, n, m]) => fold.map(([u, o]) => [x + u, -(E - v - n * o), z + m * o])), {both: true});
  }));
  // The sleeve round the trunk, with the lug under it: to port, where the trunk is.
  s.part({...T, id: 'deck-a/duct/sleeve', name: 'Black sleeve of the trunk at the after expansion joint', parent: 'deck-a/duct/box', material: LEATHER, net: ['air/decks/trunk']}, g => {
    const x = JOINT, low = under(x), {lo, hi, deep} = BOX, o = .042, L = .085, f = (a, b) => g.box(a, b, {bevel: .008, step: 1}); g.mat(LEATHER);
    f([x - L, lo - o, low - deep - o], [x + L, hi + o, low - deep + .002]); f([x - L, hi - .002, low - deep], [x + L, hi + o, low - .035]); f([x - L, lo - o, low - deep], [x + L, lo + .002, low - .035]);
    g.mat(WHITE); g.box([x - L - .012, (lo + hi) / 2 - .014, low - deep - o - .006], [x + L + .012, (lo + hi) / 2 + .014, low - deep - o + .012], {bevel: .004});
  });
}

// ------------------------------------------------- houses: recess, windows, rails
function recess(s) {
  s.part({...T, id: 'deck-a/recess-posts', name: 'Slim posts and header before the recess of the house', parent: 'deck/A', material: WHITE, evidence: T.evidence + '; Olympic alike, H1541', note: 'Six posts. Read between frames 23 and 38 aft; each set on the frame nearest to its reading, at most .4 m off, which is 4 px at that distance. Starboard mirrored.'}, () => twice(s, g => {
    const {y, r, from, deep} = RECESS, first = at(RECESS.posts[0]), end = at(RECESS.end), P = [...along(from + .06, first), end], row = (v, d) => P.map(x => [x, -y + (x === end && d > .1 ? v * .7 : v) /* it runs into the other there */, under(x) - (x === end ? d - (d > .1 ? .155 : .055) - .035 : d)]); g.mat(WHITE);
    for (const n of RECESS.posts) { const x = Math.max(at(n), from + .10), h = (Math.abs(x - at(n)) < .04 ? under(x) : plate(x) + .003 /* between two beams it goes on up to the plating */) - deep - zA(x); g.at(place(x, -y, zA(x)), () => g.turn([[.062, 0], [.062, .010], [r + .006, .016], [r, .03], [r, h + deep]], 14)); }
    // Two rails over one another, open between them and above: st0399.
    for (const d of [.055, deep - .045]) { const ring = [[-.016, d], [-.016, d + .045], [.016, d + .045], [.016, d], [-.016, d]]; for (let i = 1; i < 5; i++) g.loft([row(...ring[i - 1]), row(...ring[i])], {both: true}); }
    { const z = under(end) + .035; g.fill([[-.016, z - .045], [.016, z - .045], [.016, z], [-.016, z]], ([v, h]) => [end, -y + v, h], {step: 1}); }
  }));
}

// Windows of the bays, starboard; port is alike in the plan. Each wall is one opening.
export const bayWindows = () => plan.houses.A.walls.filter(w => /^a-(lounge|smoke)$/.test(w.room) && w.opening?.type === 'window' && w.p[1] < -8 && w.q[1] < -8)
  .map(w => w.p[0] < w.q[0] ? w : {...w, p: w.q, q: w.p}); // the plan runs its walls either way; so the open air is always on the right
const span = w => Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]);
// The outer face stands so far out from the line of the plan: cabins.mjs lays its plate there.
const PLATE = .050;
// The rail hangs .16 to .17 under the window: on Titanic .90 up under the sill of the lounge
// at 1.06 (st0399), .96 up under that of the smoking room at 1.13 (st0312).
export const railUnder = sill => sill - .165;
// The rails of the bays, starboard, as [p, q] of the wall line and the windows over them. A bay
// has one along its side from corner to corner and one under each slanting window, a little
// longer than it: knobs .72 apart in the smoking room (st0312), the last close to the inner
// corner. On the lounge st0399 shows none on the slant that looks forward.
export function bayRails() {
  const W = bayWindows(), out = [], side = W.filter(w => w.p[1] === w.q[1]).sort((a, b) => a.p[0] - b.p[0]);
  for (const w of W.filter(w => w.p[1] !== w.q[1])) if (w.room === 'a-smoke' || w.q[1] < w.p[1]) out.push({room: w.room, p: w.p, q: w.q, a: -.10, b: span(w) + .10, sill: w.opening.sill});
  for (const v of side) { const w = out.find(o => o.of && o.room === v.room && v.p[0] - o.q[0] < 1); if (w) { w.q = v.q; w.b = v.q[0] - w.p[0] + w.end; } else { const end = v.room === 'a-smoke' ? .34 : .20; out.push({of: 'side', room: v.room, p: v.p, q: v.q, a: -end, b: span(v) + end, end, sill: v.opening.sill}); } }
  return out;
}
// Frame, bars and mullion are one tone in st0312 and st0399, nearly black beside the white
// wall, on plates that show red-brown darker than it is: dark teak, not bright.
const BAY_WOOD = 'store/teak-dark';
function windows(s) {
  s.part({id: 'deck-a/bay-frames', name: 'Outer frames of the bay windows', parent: 'deck/A', material: BAY_WOOD, region: OUTSIDE, evidence: 'st0312 and st0399 (Titanic): round corners cut in the white wall, and in the opening one dark frame with a broad middle; H1519, H1520 (Olympic) close by', status: 'photograph', note: 'The windows of the smoking room stand .10 too low at the foot and .34 at the head by st0312: their openings go with the room, and the head does not fit under the boat deck as it lies (board 2402).The clear casements behind it are drawn with the rooms. The openings of the lounge bay have the foot and head of st0399: LOUNGE in house-plan.mjs.'}, () => twice(s, g => {
    for (const w of bayWindows()) g.at(onWall(w.p, w.q, span(w) / 2, zA((w.p[0] + w.q[0]) / 2) + w.opening.sill), () => {
      const W = span(w) / 2, h = w.opening.height, i = .045, r = .075, y = -PLATE;
      // The corners of the hole in the white plate are round: a small web in each, flush with it.
      g.mat(WHITE); for (const [sx, sz, cz] of [[1, 1, h], [-1, 1, h], [-1, -1, 0], [1, -1, 0]]) {
        const O = [sx * W, cz], arc = range(0, Math.PI / 2, 6).map(t => [O[0] - sx * r * (1 - Math.cos(t)), O[1] - sz * r * (1 - Math.sin(t))]), web = [[O[0] + sx * .004, O[1] + sz * .004], [O[0] + sx * .004, arc[0][1]], ...arc, [arc.at(-1)[0], O[1] + sz * .004]];
        g.fill(web, ([u, v]) => [u, y - .0015, v], {step: 1}); g.loft([y - .0015, y + .012].map(q => arc.map(([u, v]) => [u, q, v])), {both: true});
      }
      // Inside it the frame, set back, dark as its bars.
      const f = y + .010, sides = [[-W, 0], [W, 0], [W, h], [-W, h]], hole = [[-W + i, i], [W - i, i], [W - i, h - i], [-W + i, h - i]]; g.mat(BAY_WOOD);
      g.fill(sides, ([u, v]) => [u, f, v], {holes: [[-W + i, i, W - i, h - i]], step: 1}); g.loft([f, y + .035].map(q => [...hole, hole[0]].map(([u, v]) => [u, q, v])), {both: true, creaseCol: [1, 2, 3]});
      // Where the two casements meet: a broad stile with the joint down its middle.
      for (const e of [-1, 1]) g.box([Math.min(e * .003, e * .052), f + .002, i], [Math.max(e * .003, e * .052), y + .034, h - i], {bevel: .004, step: 1});
    });
  }));
}
function rails(s) {
  // One length of rail: rod through balls, along a wall whose outer side is on the left of -y.
  const length = (g, p, q, z, a, b, n, off, wood) => g.at(onWall(p, q, 0, z), () => {
    g.mat(wood); g.tube([[a, -off - OUT, 0], [b, -off - OUT, 0]], .018, 10, {caps: true}); for (const u of range(a, b, n - 1)) g.put('prop/deck-a-rail-ball', u, -off, 0, -Math.PI / 2);
  });
  s.part({id: 'deck-a/bay-rails', name: 'Hand rails under the bay windows', parent: 'deck/A', material: IRON, region: OUTSIDE, evidence: 'st0312 (Titanic): a dark rod under a window of the smoking room, a little longer than the window, with three balls; st0399 (Titanic): .90 up; H1519 (Olympic) for one on every side of a bay', status: 'photograph'}, () => twice(s, g => {
    for (const {p, q, a, b, sill} of bayRails()) length(g, p, q, zA((p[0] + q[0]) / 2) + railUnder(sill), a, b, Math.max(2, Math.round((b - a) / .72) + 1), PLATE, IRON);
  }));
  // Only its after end is seen, by the round corner, .89 to .93 up.
  s.part({id: 'deck-a/cabin-rail', name: 'Hand rail under the windows of A 36', parent: 'deck/A', material: IRON, region: OUTSIDE, evidence: 'st0312 (Titanic): knob and end of a rail by the round corner', status: 'photograph', note: 'That it ends with the window is inferred. A 37 to starboard mirrored.'}, () => twice(s, g => length(g, [90.10, -9.777], [92.94, -9.777], zA(91) + .91, .10, 1.80, 3, .050, IRON)));
  // Between the arched windows and doors of the two entrances.
  s.part({id: 'deck-a/hall-rails', name: 'Hand rails between the windows of the entrances', parent: 'deck/A', material: IRON, region: OUTSIDE, evidence: 'H1541: Olympic, after entrance', status: 'sister', ship: 'Olympic', note: 'The forward entrance follows the after one.'}, () => twice(s, g => {
    for (const y of [-8.31, -8.27]) { const O = plan.houses.A.walls.filter(w => w.opening && /entrance|vestibule/.test(w.room) && [w.p, w.q].every(p => Math.abs(p[1] - y) < .015)).map(w => [w.p[0], w.q[0]].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]); for (let i = 1; i < O.length; i++) { const a = O[i - 1][1], b = O[i][0]; if (b - a > .4 && b - a < 3) length(g, [a, y], [b, y], zA(a) + .90, .09, b - a - .09, 2, .050, IRON); } }
  }));
  s.part({id: 'deck-a/front-rail', name: 'Hand rail on the front wall of A', parent: 'front/a-house', material: IRON, region: OUTSIDE, evidence: 'st0339 (Titanic) by its camera: .945 to .965 up, brackets at y -8.985, -7.785, -6.58, -5.41, -1.77, -.56, .79, 2.00, 3.33; rail, knuckles and plates one dark grey', status: 'photograph', note: 'The two behind the sailor and those to port follow at the same distance: inferred. Whether the rail is wood or iron the print does not say.'}, g => {
    const X = 199.313, x = X + OUT, z = zA(X) + FRONT.rail, B = FRONT.brackets; g.mat(IRON); g.tube([[x, B[0], z], [x, B.at(-1), z]], .017, 12, {caps: true}); for (const y of B) g.put('prop/deck-a-rail-ball', X, y, z, 0);
  });
}

// ------------------------------------------------------------ front of A
function front(s) {
  const S = {evidence: 'st0339 (Titanic, starboard) by its camera', status: 'photograph', region: OUTSIDE}, F = FRONT, z = zA(F.palm), head = RAIL.top - RAIL.cap;
  s.part({...S, id: 'deck-a/front-frames', name: 'Frames inside the front bulwark of A', parent: 'front/a-bulwark', material: WHITE, note: 'Plain flat plates square to the bulwark, feet cut square .05 over the deck, no flange. Four read, at y -3.6, -5.7, -6.7 and -7.2; the others inferred, port mirrored. Those along the sides are the angles of the open promenade.'}, g => {
    g.mat(WHITE); for (const y of F.frames) for (const k of [-1, 1]) { const back = A_FORE.front - A_FORE.face(y); g.box([F.face - back, k * y - .006, z + F.foot], [F.plate - back, k * y + .006, z + head], {step: .6}); }
    twice(g, h => stiffeners(h, SWEEPS.aFore.whole + .3, A_FORE.turn - .05));
  });
  s.part({...S, id: 'deck-a/front-stays', name: 'Raking stays of the front bulwark of A', parent: 'front/a-bulwark', material: WHITE, note: 'Palms read at y -5.41, -3.25 and -1.475, the nearest about -7.1. The head is drawn out flat to a point that lies along the side of the next frame, up to .70, with a bolt through it. The rest, and port, follow them: inferred.'}, g => {
    for (const [y, f] of F.stays) for (const k of [-1, 1]) {
      const back = A_FORE.front - A_FORE.face(f), palm = F.palm - back, face = F.face - back, A = [palm, k * y, z + .012], n = k * (f - .014), B = [face + .012, n, z + F.head - .11], C = [face + .062, n, z + F.head]; g.mat(WHITE);
      g.tube([A, ...range(.5, .94, 2).map(t => A.map((v, i) => v + (B[i] - v) * t)), B], t => t < .9 ? F.r : F.r * .55, 14); g.at(place(palm, k * y, z), () => g.turn([[.047, 0], [.047, .011], [.034, .022], [.027, .034]], 16));
      const d = [C[0] - B[0], C[2] - B[2]], l = Math.hypot(...d), e = [d[0] / l, d[1] / l], at = (u, v, w) => [B[0] + e[0] * u - e[1] * v, n + w, B[2] + e[1] * u + e[0] * v], P = [[-.07, -.024], [-.02, -.036], [.05, -.032], [l, -.008], [l + .008, 0], [l, .008], [.05, .032], [-.02, .036], [-.07, .024]];
      for (const flip of [false, true]) g.fill(P, ([u, v]) => at(u, v, flip ? .007 : -.007), {step: 1, flip}); g.loft([-.007, .007].map(w => [...P, P[0]].map(([u, v]) => at(u, v, w))), {both: true});
      g.mat(IRON); g.tube([at(.022, 0, -.024), at(.022, 0, .024)], .012, 8, {caps: true});
    }
  });
  // A bar along the ship under the boat deck, from a to b, following the sheer: Y its two
  // sides, d0 and d1 how far its upper and lower faces lie under the plating.
  const bar = (g, a, b, [y0, y1], d0, d1) => { const c = [[y0, d0], [y0, d1], [y1, d1], [y1, d0]], P = (x, [y, d]) => [x, y, plate(x) - d]; c.forEach((p, i) => { const q = c[(i + 1) % 4], o = P(a, p); g.quad(o, sub(P(a, q), o), sub(P(b, p), o), {step: .6}); }); for (const [x, turn] of [[a, 1], [b, 0]]) { const o = P(x, c[1]), u = [0, y1 - y0, 0], v = [0, 0, d1 - d0]; if (turn) g.quad(o, v, u, {step: .6}); else g.quad(o, u, v, {step: .6}); } };
  const wingAt = y => { const c = readings.wing.curve.map(([x, v]) => [x, Math.abs(v)]).sort((p, q) => p[1] - q[1]), i = c.findIndex(p => p[1] >= y); if (i < 1) return i ? c.at(-1)[0] : c[0][0]; const [p, q] = [c[i - 1], c[i]]; return p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1] || 1); };
  s.part({...S, id: 'deck-a/front-framing', name: 'Members out from the front wall of A under the boat deck', parent: 'front/boat-deck', material: WHITE, evidence: S.evidence + '; the structure\'s list (steel.mjs, FRONT_FRAMING)', note: 'Port follows starboard. Channel as section is inferred.'}, g => {
    g.mat(WHITE); const {deep, flange, thick: t} = LIGHT;
    // They end behind the plate of the bridge wing, wherever that stands. When the wing moved
    // aft with its cab the outer ones came out through it as two boxes.
    for (const {path: [[a, y], [to]]} of pieces('carling')) { const b = Math.min(to, wingAt(Math.abs(y) + flange) - .05), k = y < 0 ? 1 : -1, Y = (p, q) => [y + k * p, y + k * q].sort((m, n) => m - n); bar(g, a, b, Y(0, t), -.01, deep); bar(g, a, b, Y(t, flange), deep - t, deep); bar(g, a, b, Y(t, flange), -.01, t); }
    for (const {path: [[, y]], size: [w]} of pieces('arched web')) {
      const ring = archRing(); for (const k of [-1, 1]) g.fill(ring, ([x, d]) => [x, y + k * w / 2, plate(x) - d + (d ? 0 : .01)], {flip: k < 0, step: .4});
      for (let i = 1; i < ring.length; i++) { const [p, q] = [ring[i - 1], ring[i]].map(([x, d]) => [x, y - w / 2, plate(x) - d]); if (ring[i][1]) g.quad(p, [0, w, 0], sub(q, p), {step: .6}); }
    }
  });
  // The box that hangs across the ship under these members, from beside the starboard plate
  // toward port. It hides the gear of the bridge telegraphs, which stand on the deck above it
  // at x 201.6 (Bob Read). The strap once drawn across it
  // showed as a straight black slot that st0339 has not.
  s.part({...S, id: 'deck-a/duct/front-trunk', name: 'Casing of the telegraph gear, across under the bridge', parent: 'front/boat-deck', material: WHITE, net: ['main-port', 'emergency-port', 'docking', 'steering', 'emergency-starboard', 'main-starboard'].map(n => 'signal/telegraph/' + n), note: 'Service inferred: Bob Read, Underside of the Boat Deck. Fore and after side, bottom and starboard end read. From outside its front is the light band behind the posts in Stuart and st0261, which stops at the port post: so it ends at the port arch. In st0339 a line at the far end lies .12 lower than this gives, not explained. The two main telegraphs stand .3 and .6 outside its ends.'}, g => {
    const [a, b] = TRUNK.x, z = plate((a + b) / 2) - TRUNK.deep; g.mat(WHITE);
    g.box([a, TRUNK.y[0], z], [b, TRUNK.y[1], z + TRUNK.deep], {step: .8, skip: '+z'}); g.box([a + .01, TRUNK.y[0] - .28, z + .06], [a + .38, TRUNK.y[0] + .02, z + TRUNK.deep], {step: .8, skip: '+z'}); // into the box: the two only touched, and a black slot showed
  });
  s.part({...S, id: 'deck-a/cable/front-lamp', name: 'Conduits from the wall to the lamps at the front of A', parent: 'front/boat-deck', material: IRON, net: FRONT_LAMPS.y.map(([s]) => `el/decks/${s}/front-lamp/lead`), note: 'The one to port mirrored.'}, g => { g.mat(IRON); for (const [side, y] of FRONT_LAMPS.y) { const id = `el/decks/${side}/front-lamp/lead`, z = plate(199.6) - .022; g.tube(stretch(id, [199.32, y, z], [FRONT_LAMPS.x - .06, y, z]).line, .0125, 8, {caps: true}); g.box([199.55, y - .03, z + .010], [199.58, y + .03, plate(199.6)], {step: 1}); } });
  s.part({...S, id: 'deck-a/front-cap', name: 'Broad rail of the front bulwark of A', parent: 'front/a-bulwark', material: RAIL.wood, note: 'Breadth, rounded inner edge and light tone read. The frames stand out abaft it. It meets the narrow rail of the side at the corner.'}, g => nosed(g, range(-1, 1, 12).map(u => [F.cap[0] + F.cap[1] / 2, u * A_FORE.flat, z + head + .0005]), F.cap[1], RAIL.cap));
}

// The smoking room had one brass rail running round its bays, .80 up, after a plate of
// Olympic. Titanic's own (st0312) has a dark length with balls under each window.
// The bulwark, its posts and its line are drawn here since the prints were read with cameras of
// their own (`openSide`); upper.mjs and houses.mjs had them by the older reading.
export const before = () => { for (const id of ['smoke/hand-rail', 'upper/a-bulwark', 'upper/a-posts', 'upper/a-weather-line']) take('deck-a', id); };
export default function deckA(s) { openSide(s); overhead(s); bulwarks(s); joint(s); recess(s); windows(s); rails(s); front(s); }
