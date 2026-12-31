// The hull from the rudder to the stem: shell, decks, screws and side lights.
//
// Lines are those fitted to the body plan. Forward of frame 150 m the paint
// line and the head of the plating are the ones read from Stuart's
// photograph; aft of it both keep their height above C deck and the plan.
import {place, mix, clamp, unit, sub, mul, dot, cross} from './core.mjs';
import {plan, knuckleAt, PASSAGE, PIERCED, DECKS, deckZ, deckHalf, stripsAt, roomOf, rooms, inside, ladderGates, spans, sheetOf, LIFT_LOBBY, POOP_FRONT} from './plan.mjs';
import {both, paintLine, shellTop, FORE_WELL_R} from './front.mjs';
import {under, ports, names, draughtFore} from './underwater.mjs';
import {cap} from './fittings.mjs';
import {sixBars} from './topside.mjs';
import {half, edgeHalf, aHalf, outward, aftEnd, foreEnd, keelAt, topAt, sheet} from './sheets.mjs';
import {A_FORE} from './side.mjs';
import {exposed, wooded, classAt, WELLS, PORCH, RECESS} from './air.mjs';
import {DECK, SIDE} from './section.mjs';
import {CHANNEL, beamAt, between, frameFacing, isWeb, lengths, sectionUnder} from './steel.mjs';
import {AFT as STAIRS_AFT} from './ways-plan.mjs';
import {clearOfLights, plates, skin} from './lights-inside.mjs';
import {claimed} from './claims.mjs';
import {joints} from './joints.mjs';
import {foot} from './plating.mjs';
import {bare, collar, framing, headKinds} from './plate-work.mjs';
import {HAND} from './bulkhead-sides.mjs';
import {gatesAt, lines, meets, ringOf, stiffening, straightOf} from './bulkhead-bars.mjs';
import {draw} from './structure/plates.mjs';
import {endPlates} from './end-plates.mjs';
import {BOTTOM, drawBottom} from './structure/flats.mjs';
import {rivets} from './structure/rivets.mjs';
import {readings} from './readings.mjs';
import {taken} from './rooms/machinery-doors.mjs';

const LINES = 'Hull lines fitted to the body plan', NARA = 'NARA 5722336', range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const STEM_BAR = {deep: .28, out: .015, nose: .04}; // breadth of the band, how far it stands before the plates, half its thickness at the fore edge
const FOUL = 10.75,POOP = WELLS[0][0], BRIDGE = WELLS[0][1], BACK = -9.249, STEM = 259.813, AFT = 7; // the plates begin at AFT
// How far the hollow sweep reaches from the ends of the after well; both were 1.6. Of Titanic: at the poop to
// port, st0395, the edge stands upright to 1373 and is at the foot by 1402, .8 m in (50 dots to the metre);
// at the bridge to starboard, 9 dots of 9.2 in st0386 and 11 of 10 in Stuart (board #3788, #3830).
const POOP_R = .9, BRIDGE_R = 1.1;
// Head of the plating along the whole ship. Poop and forecastle carry open
// rails, so there it stops just above the deck.
export function head(x) {
  if (x >= 150) return shellTop(Math.min(x, 259.3));
  // .33 over the deck: the white band under the rail is .17 broader in st0395 (Titanic,
  // through its camera) than with .16, and st0386 agrees (board #2217, owner's note 32).
  const poop = deckZ('B', Math.max(-8, Math.min(x, POOP - .1))) + .33, side = topAt(Math.max(BRIDGE + .3, x)), low = Math.max(topAt(clamp(x, POOP + .5 /* the plan's own break ends there; read in it, the sweep jumped .33 */, BRIDGE - .3)), paintLine(x) + .14), r = BRIDGE_R;
  if (x <= POOP) return poop;
  if (x < POOP + POOP_R) { const t = (x - POOP) / POOP_R; return mix(poop, low, Math.sqrt(1 - (1 - t) ** 2)); }
  if (x < BRIDGE - r) return low;
  if (x < BRIDGE) { const t = (BRIDGE - x) / r; return mix(side, low, Math.sqrt(1 - (1 - t) ** 2)); }
  return side;
}
export const colour = x => Math.min(paintLine(x), head(x) - .05);

export const views = {
  broadside: {name: 'Starboard side', group: 'Outside', eye: [128, -235, 22], target: [128, 0, 22], fov: 40},
  quarter: {name: 'Starboard bow', group: 'Outside', eye: [318, -78, 16], target: [215, 0, 22], fov: 48},
  astern: {name: 'Port quarter', group: 'Outside', eye: [-62, 62, 24], target: [40, 0, 20], fov: 52},
  above: {name: 'From above the stern', group: 'Outside', eye: [-55, -60, 95], target: [110, 0, 20], fov: 55},
  screws: {name: 'Rudder and screws', group: 'Outside', eye: [-19, -21, 4.5], target: [6, 0, 6.5], fov: 62},
};

export default function (s) {
  s.step = .6;
  s.part({id: 'hull', name: 'Hull', parent: 'ship', material: 'black', evidence: LINES, status: 'measured', region: 'out-hull'});
  shell(s);
  rivets(s, {colour, foul: FOUL, xs});
  under(s, {colour});
  bulwarks(s);
  within(s);
  ports(s, {colour});
  names(s, {colour});
  draughtFore(s);
  decks(s);
  joints(s);
}

// The part of a net of points round an opening given in side view, [x, z]. The
// squares it touches are left out of the net and laid again here with the hole in
// them; they keep the corners of the net, so no seam opens. P[row][column].
const cellsRound = (P, hole) => {
  const [x0, x1] = [Math.min, Math.max].map(f => f(...hole.map(p => p[0]))), [z0, z1] = [Math.min, Math.max].map(f => f(...hole.map(p => p[1]))), row = P[0].map(p => p[0]);
  const j0 = row.findLastIndex(x => x < x0), j1 = row.findIndex(x => x > x1), over = f => P.map(r => f(...r.slice(j0, j1 + 1).map(p => p[2])));
  return {j0, j1, i0: over(Math.max).findLastIndex(z => z < z0), i1: over(Math.min).findIndex(z => z > z1)};
};
function opened(g, P, c, hole, normal, flip = false) {
  const {i0, i1, j0, j1} = c, at = ([u, v]) => { const j = Math.min(j1 - 1, Math.floor(u)), i = Math.min(i1 - 1, Math.floor(v)), s = u - j, t = v - i; return P[i][j].map((_, k) => mix(mix(P[i][j][k], P[i][j + 1][k], s), mix(P[i + 1][j][k], P[i + 1][j + 1][k], s), t)); };
  const inv = ([x, z]) => { let j = j0; while (P[0][j + 1][0] < x) j++; const u = j + (x - P[0][j][0]) / (P[0][j + 1][0] - P[0][j][0]), h = i => mix(P[i][j][2], P[i][j + 1][2], u - j); let i = i0; while (h(i + 1) < z) i++; return [u, i + (z - h(i)) / (h(i + 1) - h(i))]; };
  sheet(g, [[j0, i0], [j1, i0], [j1, i1], [j0, i1]], {holes: [hole.map(inv)], lift: at, normal: (u, v) => { const [x, , z] = at([u, v]); return normal(x, z); }, uv: p => { const [x, , z] = at(p); return [x, z]; }, flip});
}

// The net the shell is drawn on: columns, rows of the black, and where a point of it
// lies. underwater.mjs lays the post, the names and the hole for the stock on the same.
// The four hollow sweeps where the plating falls to the bulwark of a well: a quarter circle, so its
// columns stand at even angles. At even distances the first step was a drop of .65 in .18, a loose
// three-cornered plate with a hole behind it (st0391#9). The radii are those of `head` and `shellTop`.
const SWEPT = [[POOP, POOP_R, 1], [BRIDGE, BRIDGE_R, -1], [WELLS[1][0], FORE_WELL_R[0], 1], [WELLS[1][1], FORE_WELL_R[1], -1]];
export const SWEEPS = SWEPT.map(([x, r, k]) => range(0, Math.PI / 2, 12).map(t => x + k * r * (1 - Math.cos(t))).sort((a, b) => a - b));
const swept = L => [...L.filter(x => !SWEEPS.some(S => x > S[0] - .04 && x < S.at(-1) + .04)), ...SWEEPS.flat()].sort((a, b) => a - b);
const xs = swept([...range(BACK, -8.8, 5), ...range(-8.6, -6.2, 8), ...range(-5.9, 0, 12), ...range(.5, 6, 11), ...range(7, 22, 15), ...range(22.6, 25.6, 12), ...range(26.5, 37.5, 11), ...range(38, 40.4, 10), ...range(42, 200, 110), ...range(201.2, 204.6, 5), ...range(204.9, 207.2, 10), ...range(208.2, 218.6, 11), ...range(219.1, 221.4, 11), ...range(222, 246, 28), ...range(246.6, 258, 24), ...range(258.2, STEM, 9)]);
// Aft of 0 every row runs from its own end to 0 with all its columns, closest at
// the round. Held at the end instead, they fell on one point and left the counter
// in flat facets, 1.75 inside the lines (board #1653).
const at = (x, z) => { const e = aftEnd(z), u = x < 0 && e < 0 ? e * (1 - ((x - BACK) / -BACK) ** 1.7) : clamp(x, e, foreEnd(z)); return [u, -half(u, z), z]; };
// Heights of the black. Aft two rows lie where the fitted lines bend, under and on
// the knuckle, and the others closest where the counter turns into the post, at z 17
// to 19; by x 40 all are even.
// Two of them, near 18.09 and 18.33, are for the trunk of the rudder (#2537): with none between 17.99 and
// 18.56 the under side was one flat from the post to x -1.84 and lay .25 too low round the stock. At these
// two heights the net has no fold over 16 degrees by the post; at 18.18 and 18.38 it had one of 34.
const N = 18, K = 14, TURN = [0, .13, .26, .39, .51, .61, .69, .76, .77, .795, .82, .88, .94, 1], black = range(1, N, N - 1).map(i => x => { const top = colour(x), k = knuckleAt(x), even = mix(FOUL, top, i / N), aft = i < K ? mix(FOUL, k - .49, TURN[i]) : mix(k, top, (i - K) / (N - K)); return mix(aft, even, clamp((x - 20) / 20, 0, 1)); });
export const shellNet = {xs, at, rows: x => [FOUL, ...black.map(f => f(x))]};
const COUNTER = xs.filter(x => x <= AFT);
// Half breadth of that net at a place of the black abaft AFT: its flat faces, not the lines.
export function netHalf(x, z) {
  if (x > AFT + .01 || x < 0) return Infinity; const i = COUNTER.findIndex(v => v > x), j = i < 0 ? COUNTER.length - 1 : i, R = shellNet.rows;
  const on = x => { const Z = R(x), i = Z.findIndex(v => v > z); if (i < 1) return Infinity; const [a, b] = [Z[i - 1], Z[i]]; return mix(half(x, a), half(x, b), (z - a) / (b - a)); };
  const [p, q] = [COUNTER[j - 1], COUNTER[j]], [u, v] = [on(p), on(q)]; return Number.isFinite(u + v) ? mix(u, v, (x - p) / (q - p)) : Infinity;
}
// The paint on the plates, from below: composition, black, white. A
// yellow line .10 broad ran between black and white here, after descriptions of the livery.
// None of ten photographs of Titanic and Olympic has a band of another tone there, near ones
// among them (st0406, st0395, H1558, H1561): white meets black at once, and the top row of heads
// stands in the black right under the edge (shell-side#27, stern#5, bow-port#9).
// The edge of the composition stays level at 10.75. It falls from 11.5 at the stem to 9.9
// amidships and rises again to 11.1 aft in H1569, st0113, st0139 and st0061, but that is the
// paint of the launch. The pictures of the finished ship show no red over the water at all.
export const PAINT = [{mat: 'antifoul', from: () => 0, to: () => FOUL}, {mat: 'black', from: () => FOUL, to: x => colour(x)}, {mat: 'white', from: x => colour(x), to: x => head(x)}];

function shell(s) {
  // Rows of points at the given heights, starboard side.
  // Only what is not yet plates (structure/): the counter, and the two ends of the bottom.
  const skin = (g, mat, levels, hole = false, xs = COUNTER) => {
    g.mat(mat);
    const P =levels.map(l => xs.map(x => { const z = Math.max(typeof l === 'function' ? l(x) : l, keelAt(clamp(x, 0, 258))); return at(x, z); }));
    const V = P.map((r, i) => r.map(p => { const u = clamp(p[0], aftEnd(p[2]) + .02, foreEnd(p[2]) - .02); return g.vertex(p, i === 0 && mat === 'antifoul' ? unit(outward(u, .3)) : outward(u, p[2]), [p[0], p[2]]); }));
    for (let i = 1; i < P.length; i++) for (let j = 1; j < xs.length; j++) {
      const a = P[i - 1][j - 1], b = P[i - 1][j], c = P[i][j], d = P[i][j - 1];
      if (hole && a[0] >= -.01 && b[0] <= 6.01 && a[2] >= .59 && d[2] <= 8.01) continue;
      if (Math.hypot(...sub(b, a)) + Math.hypot(...sub(c, d)) < 1e-4 || Math.hypot(...sub(d, a)) + Math.hypot(...sub(c, b)) < 1e-4) continue;
      g.tri(V[i - 1][j - 1], V[i - 1][j], V[i][j]); g.tri(V[i - 1][j - 1], V[i][j], V[i][j - 1]);
    }
  };
  s.part({id: 'hull/bottom', name: 'Shell plating below the water', parent: 'hull', material: 'antifoul', evidence: LINES + '; composition paint from accounts', status: 'measured'}, () => both(s, (g, side) => {
    const levels = [0, .12, .3, .6, 1, 1.6, 2.4, 3.2, 4, 5, 6, 7, 8, 9, FOUL]; skin(g, 'antifoul', levels, true);
    // Up to strake M, whose plates cover the edge: plates A to L, and at both ends, where
    // the bottom closes on stern frame and stem and no plate is listed, still a skin.
    // At the forefoot a level every .25: the stem curves there from the keel to z 6.
    for (const [a, b] of [[AFT, BOTTOM[0] + .05], [BOTTOM[1] - .05, 999]]) skin(g, 'antifoul', (a > 200 ? [0, .12, .3, .6, 1, ...range(1.25, 7, 23), 7.5, 8, 9, FOUL] : levels).map(l => x => Math.min(l, foot('M', x) + .15)), false, [...new Set([a, ...xs.filter(x => x > a && x < b), Math.min(b, xs.at(-1))])]);
    g.mat('antifoul'); drawBottom(g); draw(g, side, 'antifoul', PAINT, xs);
    // Flat of the bottom abaft them.
    // From within the sole of the stern frame to where the two sides meet on the keel. The keel rises
    // there, so its breadth is asked at its own height: asked at .02 over the base it was nothing, no flat
    // was drawn, and by a slot .30 wide and 5 long the day ran forward under the floors (walk-2, 128).
    const foot0 = x => at(x, keelAt(x)), wide = xs.filter(x => x > 5.3 && x < BOTTOM[0] && -foot0(x)[1] > .002), flat = xs.filter(x => x >= wide[0] && x <= xs[xs.indexOf(wide.at(-1)) + 1]);
    if (flat.length > 1) g.loft([flat.map(foot0), flat.map(x => [x, 0, keelAt(x)])], {flip: false, uv: (i, j) => [flat[j], i * 6]});
    // The square left open at the after end is closed by hull/stern-frame, in underwater.mjs.
  }));
  s.part({id: 'hull/black', name: 'Shell plating, black', parent: 'hull', material: 'black', evidence: LINES + '; paint line from Stuart and carried aft', status: 'measured'}, () => both(s, (g, side) => { skin(g, 'black', [FOUL, ...black]); draw(g, side, 'black', PAINT, xs); }));
  s.part({id: 'hull/white', name: 'Shell plating, white', parent: 'hull', material: 'white', evidence: LINES + '; Stuart', status: 'measured'}, () => both(s, (g, side) => { skin(g, 'white', range(0, 1, 5).map(t => x => mix(colour(x), head(x), t))); draw(g, side, 'white', PAINT, xs); }));
  s.part({id: 'hull/stem', name: 'Stem bar', parent: 'hull', material: 'black', evidence: 'st0061 and st0081 (Titanic), st0043 (Olympic): a flat band .25 to .3 broad with a clear edge against the plates, round the forefoot to the keel', status: 'photograph', note: 'How far it stands out from the plates, some 15 mm, is inferred.'}, g => {
    // Under the water its corners stand at even steps along the bar itself, .22 m: at even heights
    // they lay .9 apart where the curve is sharpest, and the round showed as a row of flats.
    const curve = range(.03, FOUL, 1200), way_ = curve.reduce((L, z, i) => [...L, i ? L[i - 1] + Math.hypot(foreEnd(z) - foreEnd(curve[i - 1]), z - curve[i - 1]) : 0], []), steps_ = Math.round(way_.at(-1) / .22);
    const even = range(0, way_.at(-1), steps_).map((d, i) => i === steps_ ? FOUL : curve[Math.max(0, way_.findIndex(v => v >= d - 1e-9))]);
    const {deep, out, nose} = STEM_BAR, runs = [['antifoul', even],['black', range(FOUL, colour(259), 24)], ['white', range(colour(259), head(259.2), 4)]];
    // Square to the fore edge, inward: the way into the ship from a place on it.
    const way = z => { const a = foreEnd(z + .2) - foreEnd(Math.max(0, z - .2)), l = Math.hypot(a, .4); return [-.4 / l, a / l]; };
    for (const [m, zs] of runs) {
      g.mat(m); for (const k of [-1, 1]) {
        // From the middle of its rounded fore edge along the side to its after edge, and in to the plate.
        const side = (d, z) => { const [u, w] = way(z), q = [foreEnd(z) + u * d, z + w * d]; return [q[0], half(Math.min(q[0], foreEnd(q[1]) - .001), q[1]), q[1]]; };
        const rows = [[0, 0], [.006, nose * .7], [.03, nose], [deep, null], [deep + .004, -.02]].map(([d, y]) => zs.map(z => { const [x, w, Z] = side(d, z); return [x, k * (y === null ? Math.max(nose, w + out) : y < 0 ? Math.max(.005, w + y) : Math.max(y, d > .02 ? w + out : 0)), Z]; }));
        g.loft(rows, {both: false, flip: k > 0, creaseRow: [2, 3], uv: (i, j) => [i * .1, zs[j]]});
      }
    }
  });
}

// Bulwark of the two wells, seen from the deck, and the open rails.
function bulwarks(s) {
  s.part({id: 'hull/bulwarks', name: 'Bulwarks of the well decks', parent: 'hull/white', material: 'white', evidence: 'Follows the shell. Stanchions from photographs of the wells', status: 'photograph'}, () => both(s, g => {
    for (const [a, b] of WELLS) {
      const [S, E] = SWEEPS.filter(S => S[0] > a - .01 && S.at(-1) < b + .01), level = [S.at(-1), ...range(a + 3, b - 3, 12), E[0]], xs = [...S.slice(0, -1), ...level, ...E.slice(1)], foot = x => deckZ('C', clamp(x, a + .1, b - .1));
      // In the after well the dark foot of the poop's front runs on along the bulwark: st0402
      // and st0257. No picture shows the foot of the one in the fore well; it stays white.
      const aft = a < 100 ? POOP_FRONT.foot : 0, inner = (lo, hi, n) => g.loft(range(0, 1, n).map(t => xs.map(x => { const z = mix(lo(x), hi(x), t); return [x, -half(x, z) + .1, z]; })), {flip: true});
      const knee = (x, lo, hi, flip) => { const w = Math.min(half(x, foot(x)), half(x, foot(x) + .5)), H = head(x) - foot(x) - .1, y = z => -w + .4 - .27 * z / H; g.fill([[-w + .1, lo], [y(lo), lo], [y(hi), hi], [-w + .1, hi]], ([y, z]) => [x, y, foot(x) + z], {step: 1, flip}); };
      if (aft) { g.mat('store/dull-red-paint'); inner(x => foot(x) - .02, x => foot(x) + aft, 1); }
      g.mat('white'); if (aft) inner(x => foot(x) + aft, head, 1); else inner(x => foot(x) - .02, head, 2);
      // The rim ends where the sweep begins: st0391 shows bare thin plate in the hollow.
      cap(g, level.map(x =>[x, -half(x, head(x)) + .05, head(x) - .02]), {w: .2, t: .05, mat: 'white'});
      g.mat('white');
      for (let x = a + 1.2; x < b - 1; x += 1.52) { const w = Math.min(half(x, foot(x)), half(x, foot(x) + .5)); g.box([x - .008, -w + .1, foot(x)], [x + .008, -w + .42, foot(x) + .07]); const H = head(x) - foot(x) - .1; for (const [lo, hi, m] of aft ? [[0, aft, 'store/dull-red-paint'], [aft, H, 'white']] : [[0, H, 'white']]) { g.mat(m); knee(x, lo, hi, false); knee(x + .012, lo, hi, true); } if (aft) g.mat('store/dull-red-paint'); }
    }
  }));
  s.part({id: 'hull/poop-rail', name: 'Rail round the poop', parent: 'hull/white', material: 'white', evidence: 'st0402: five bars on ball joints at even fifths of .92. That the sides had as many is inferred. The forecastle has six: st0311', status: 'photograph'}, g => {
    // Posts twice as broad as the rods: st0395, port side, 71 dots to the metre, .075 to .080 at three posts and
    // .037 for a rod of .022, both with the halo of the print. So .062 (stern#24); they were .038 and tapered.
    const five = {bars: 5, stout: .031};
    const side = [[POOP - .2], ...range(21, 0, 7).map(x => [x]), [-3], [-5.5], [-7.2], [-8.2], [-8.75], [-9.02]].map(([x]) => { const z = deckZ('B', Math.max(x, -8.5)); return [x, -half(x, z) + .16, z + .27]; });
    // Across to the ship's side, as in st0402: no gap at the corners. On the poop the
    // outer lengths are one rail with the sides, or two posts stand at each corner.
    const across = (x, y) => spans(-y, y, ladderGates(x)), low = x => deckZ('B', x + .08), px = POOP - .12, py = half(px, deckZ('B', px)) - .16, front = across(px, py), turn = [[px, front[0][1], low(px)], [px, -py + .3, low(px)]];
    const starboard = front.length > 1 ? [...turn, ...side] : side, port = starboard.map(([x, y, z]) => [x, -y, z]).reverse();
    if (front.length > 1) port.splice(-1, 1, [px, front.at(-1)[0], low(px)]);
    // The rods lie at the height of the pictures, .27 up. The posts stood in the air there, .16 inboard
    // of the plate: they go down to the waterway, which lies .015 under the deck (inferred).
    sixBars(g, [...starboard, [-9.09, 0, deckZ('B', -8.5) + .27], ...port], {curved: true, down: .287, ...five});
    // Not the one at the after end of the promenade on B: upper/b-end-rail has it, with its gates (houses.mjs,
    // after st0395, st0249 and st0401). A second stood here .06 beside it, through the entrance and before its doors.
    for (const [a, b] of front.length > 1 ? front.slice(1, -1) : front) sixBars(g, [[px, a, low(px)], [px, b, low(px)]], five);
  });
  // Walls that close the ends of the raised decks towards the after well.
  s.part({id: 'hull/ends', name: 'Bulkheads at the ends of the after well', parent: 'hull/white', material: 'white', evidence: NARA + ' for place', status: 'measured', note: 'Doors in them follow the plan where it shows them.'}, g => {
    for (const [x, face] of [[POOP, 1], [BRIDGE, -1]]) {
      const doors = plan.houses.C.walls.filter(w => w.opening?.type === 'door' && Math.abs(w.p[0] - x) < .5 && Math.abs(w.q[0] - x) < .5).map(w => [Math.min(w.p[1], w.q[1]), Math.max(w.p[1], w.q[1])]);
      const z0 = deckZ('C', x + face * .2), z1 = deckZ('B', x - face * .2) - .02;
      if (plan.houses.C.walls.some(w => Math.abs(w.p[0] - x) < .12 && Math.abs(w.q[0] - x) < .12 && Math.abs(w.p[1] - w.q[1]) > 3)) continue;
      // Under the front of the poop a porch lies open on each side of the third-class
      // entrance, back to the walls at x 18.62: the plan draws no wall between
      // y 4.29 and 10.67, and Stuart looks into the one to starboard, dark from
      // y 10.6 to 10.67 inward. Head, dark foot, round lights and the round corners of the
      // house between them: POOP_FRONT. Corners, doors and lights are in trades/deck-walls.mjs.
      const F = POOP_FRONT, inner = 4.34 - F.corner, porch = face > 0 ? [[-10.65, -inner], [inner, 10.65]] : [], lights = face > 0 ? [-1, 1].map(k => [k * F.light.y - F.light.r, z0 + F.light.z - F.light.r, k * F.light.y + F.light.r, z0 + F.light.z + F.light.r]) : [];
      for (const [lo, hi, mat] of face > 0 ? [[z0, z0 + F.foot, 'store/dull-red-paint'], [z0 + F.foot, z1, 'white']] : [[z0, z1, 'white']]) {
      const rows = range(lo, hi, 5).map(z => { const w = half(x, z) - .04; return range(-w, w, 36).map(y => [x, y, z]); });
      g.mat(mat); g.fill([...rows.map(r => [r[0][1], r[0][2]]), ...[...rows].reverse().map(r => [r.at(-1)[1], r.at(-1)[2]])].reverse(), ([y, z]) => [x, y, z], {flip: face < 0, step: .7, holes: [...lights, ...porch.map(([a, b]) => [a, z0 - .3, b, z0 + F.head]), ...doors.filter((o, i) => doors.findIndex(q => Math.abs(q[0] - o[0]) < .02) === i).map(([a, b]) => [a, z0 - .3, b, deckZ('C', x) + 2.02])]}); }
    }
  });
}

// The fewest of these heights whose chords keep within `tol` of the curve w, none over .9 apart
// (the light is baked at the corners).
function bent(zs, w, tol = .003) {
  const out = zs.slice(0, 1), off = (i, j) => zs.slice(i + 1, j).some(z => Math.abs(mix(w(zs[i]), w(zs[j]), (z - zs[i]) / (zs[j] - zs[i])) - w(z)) > tol);
  for (let i = 0; i < zs.length - 1;) { let j = i + 1; while (j + 1 < zs.length && zs[j + 1] - zs[i] <= .9 && !off(i, j + 1)) j++; out.push(zs[j]); i = j; }
  return out;
}

// Seen from inside: plating and frames where nothing cases them in, and the
// bulkheads that divide the ship.
function within(s) {
  // A column on each side of every step in the head of it: a square from one deck to the next
  // lies askew over a hollow side and came 3 mm out through the shell at 221.3 (#2388).
  const steps = [POOP, BRIDGE, 205.02, 220.8].flatMap(x => [x - .001, x + .001]), below = [...COUNTER.filter(x => x >= 5), ...range(AFT, 254, 125).slice(1), 256, 258, 259, 260 /* to the stem: from 258 on one stood behind the bare plates, lit by the sky outside (walk-2, note 173) */, ...steps].sort((a, b) => a - b), tops = x => (x < POOP || x > 220.8 ? deckZ('B', x) : x > BRIDGE && x < 205.02 ? deckZ('B', x) : deckZ('C', x)) - .1 - (x > 259 ? deckZ('B', x) - deckZ('B', foreEnd(deckZ('B', x)) - .08) + .0015 : 0) /* the last column stands abaft its x, where the deck is lower: its top looked in over the underside of B, at the sun (note 173) */;
  s.part({id: 'hull/inside', name: 'Inside of the plating', parent: 'hull', material: 'steelWhite', evidence: LINES + '; frames 3 ft apart from the framing plans', status: 'measured', region: 'inner-hull'}, () => both(s, (g, port) => {
    // Rooms that show plating draw their own over it. How far in it stands, and the holes
    // it has at the side lights: lights-inside.mjs.
    // Abaft the listed plates the shell is a net of flat faces, up to .07 within the fitted
    // lines under the knuckle, and this skin, laid .035 within the lines, came out through it:
    // the black rags on both quarters (stern#7). There it keeps its distance from the net.
    const at = (x, z) => { const u = clamp(x, aftEnd(z) + .2, foreEnd(z) - (x > 259 ? .08 : .2)); return [u, x > 259 ? .003 /* the two sides meet, each a little past the middle: a slit of 2 cm down the stem showed the lit plates, and edge to edge still a thread of light */ : -Math.max(0, Math.min(half(u, z), netHalf(u, z)) - skin(u, z)), z]; }, rows = 24, inward = (x, z) => outward(x, z).map(v => -v);
    const lv = t => below.map(x => { const lo = Math.max(1.6, keelAt(x) + .4); return at(x, mix(lo, tops(x), t)); });
    g.mat('steelWhite');
    // Laid square by square: those round the hawse pipe stay out, those at a light are cut.
    const P = range(0, 1, rows).map(lv), net = cellsRound(P, plan.bow.hawse), {i0, i1, j0, j1} = net, seen = new Map(), cuts = plates(port), boxed = h => [[h.a, h.lo], [h.b, h.lo], [h.b, h.hi], [h.a, h.hi]];
    const v = (i, j) => { const k = i + '/' + j; if (!seen.has(k)) { const p = P[i][j]; seen.set(k, g.vertex(p, inward(p[0], p[2]), [below[j], p[2]])); } return seen.get(k); };
    for (let j = 0; j + 1 < below.length; j++) { const here = cuts.filter(h => h.b > below[j] && h.a < below[j + 1]); for (let i = 0; i < rows; i++) {
      if (i >= i0 && i < i1 && j >= j0 && j < j1) continue;
      if (below[j + 1] - below[j] < .01) { // the step itself: its two sides stand 2 mm apart, and that slit showed white from the holds.
        // Only there: higher up the rows of the two sides part by a deck, and a square laid askew between them came out through the shell.
        const [a, b, c, d] = [v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)]; if (!here.length && Math.max(P[i + 1][j][2], P[i + 1][j + 1][2]) < 13) { g.tri(a, c, b); g.tri(a, d, c); } continue;
      }
      const ring = [P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]], lo = Math.min(ring[0][2], ring[1][2]), hi = Math.max(ring[2][2], ring[3][2]), mine = here.filter(h => h.hi > lo && h.lo < hi);
      // Under the counter the side is hollow: a square .75 high lay across that and came up to
      // .07 out through the shell. There each is drawn in four.
      if (!mine.length && below[j + 1] <= 17) {
        const row = [0, .25, .5, .75, 1].map(t => [[ring[0], ring[3]], [ring[1], ring[2]]].map(([p, q], e) => { const x = below[j + e], z = mix(p[2], q[2], t), w = at(x, z); return g.vertex(w, inward(w[0], z), [x, z]); }));
        for (let r = 0; r < 4; r++) { const [a, b] = row[r], [d, c] = row[r + 1]; g.tri(a, c, b); g.tri(a, d, c); }
      } else if (!mine.length) { const [a, b, c, d] = [v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)]; g.tri(a, c, b); g.tri(a, d, c); }
      // Round a light the rows there were .25 apart: across the hollow at x 7.2, z 17.6 that
      // chord took .034 of the .035 between skin and shell.
      // Its outer edges keep to the straight edges of the squares beside it. Raised to the curve where a light cuts the sheet up, they stood
      // up to 5 mm off them, and through that crack the sky showed as a dotted white line under the deck (note 156).
      else { const straight = below[j + 1] <= 17 ? [0, 2] : [0, 1, 2, 3], lift = (x, z) => { for (const k of straight) { const p = ring[k], q = ring[(k + 1) % 4], l2 = (q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2, t = ((x - p[0]) * (q[0] - p[0]) + (z - p[2]) * (q[2] - p[2])) / l2; if (t > -1e-3 && t < 1.001 && Math.hypot(p[0] + (q[0] - p[0]) * t - x, p[2] + (q[2] - p[2]) * t - z) < .0012) return [x, mix(p[1], q[1], t), z]; } return at(x, z); };
        sheet(g, ring.map(p => [p[0], p[2]]), {holes: mine.map(boxed), step: below[j + 1] <= 17 ? .25 : 9, ...below[j + 1] <= 17 && {stepY: .125}, lift: ([x, z]) => lift(x, z), normal: inward, uv: p => p, flip: true}); }
    } }
    opened(g, P, net, plan.bow.hawse, inward, true);
    for (const {x} of between(6, 252)) {
      // Frames in the machinery spaces and holds only; above, cabins hide them.
      // A 10 in channel, every third one abreast of boilers and engines a deep web.
      // In pieces that keep within 3 mm of the line: evenly spaced ones of .6 m stood up to .017
      // inboard of it in the bilge and came out through the plating of the holds, white on black.
      const top = Math.min(deckZ('F', x) - .1, 11.1), [deep, flange] = isWeb(x) ? [.762, .15] : [CHANNEL.deep, CHANNEL.flange], face = z => -half(x, z) + SIDE.plate + deep, zs = bent(range(1.7, top, 48).filter(z => half(x, z) > .6), face);
      if (zs.length < 3) continue;
      // On G some stand where a side light is: there they give way (clearOfLights).
      const aside = stripsAt('G', x).length ? clearOfLights(x, port, 'G') : x, sole = deckZ('G', x);
      // Its foot goes in under the plating, which is laid in chords: on the true line a slit stood open between them.
      const foot = z => -half(x, z) + Math.max(.035, skin(x, z) - .06);
      const draw = (zs, x) => { if (zs.length > 1) g.loft([zs.map(z => [x, foot(z), z]), zs.map(z => [x, face(z), z]), zs.map(z => [x + frameFacing(x) * flange, face(z), z])], {both: true, creaseRow: [1]}); }; // a sharp corner between web and flange: smoothed over, the frames hung like cloth
      // Always in two pieces, parted by the deck: a piece that went through carried the day of a side
      // light on G down between the frames of the dark hold under it (lit-cargo-no2-orlop).
      if (zs.at(-1) < sole + .1 || zs[0] > sole - .1) draw(zs, aside); else { draw([...zs.filter(z => z < sole - .07), sole - .02], x); draw([sole, ...zs.filter(z => z > sole + .05)], aside); }
    }
  }));
  endPlates(s, netHalf);
  const WORKS = 'store/gloss-white~4'; headKinds(s, WORKS); // white paint of the working spaces, as their other walls
  s.part({id: 'hull/bulkheads', name: 'Watertight bulkheads', parent: 'hull', material: 'steelWhite', evidence: 'Aligned plans and the British report, 1912', status: 'measured', region: 'inner-bulkheads'}, g => {
    // The records give the height of the head above the keel.
    // Its head ends within the thickness of the deck over it. Drawn up to the walking surface, as the records count
    // it, its two edges lay in the floor above and showed there as a dotted white line (walk-2, 161: 326 of 388 ends).
    const head = (h, x) => DECKS.some(d => stripsAt(d, x).length && Math.abs(h - deckZ(d, x)) < .04) ? h - .05 : h;
    const bars = lines().map(l => ({l, s: stiffening(l)}));
    for (const r of plan.bulkheads) {
      const b = {...r, h0: head(r.h0, r.a[0]) - r.z0, h1: head(r.h1, r.b[0]) - r.z1};
      const l = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]); if (l < .05 || b.h0 < .1) continue;
      const e = [(b.b[0] - b.a[0]) / l, (b.b[1] - b.a[1]) / l], n = [-e[1], e[0]];
      const nz =Math.max(1, Math.ceil(b.h0 / 1.5));
      // Round holes for the shafts and the steam pipes.
      const wide = [b.a[1], b.b[1]].sort((p, q) => p - q), shafts = Math.abs(e[1]) > .999 && !/^Doorway/.test(b.id) ?PIERCED.filter(h => Math.abs(h.x - b.a[0]) < .02 && h.y > wide[0] && h.y < wide[1] && h.z > b.z0 && h.z < b.z0 + b.h0) : [];
      // Drawn once the stiffeners are known (`beside`, their two sides): with corners every 1.5 m wherever they
      // fell, the light of a lamp before one bay was drawn past the stiffener into the next (note 105).
      // Where the plate work shows, to `tall`, it is built strake by strake (bare() below); this sheet begins over it.
      const bareTop = Math.abs(e[1]) > .999 && !/^Sill/.test(b.id) ? Math.min(b.z0 + b.h0, deckZ(b.a[0] > 60 && b.a[0] < 200 ? 'F' : 'G', b.a[0]) - .1) : 0, tall = bareTop > b.z0 + .3 ? bareTop : b.z0;
      const plate = beside => { if (tall > b.z0 + b.h0 - .01) return; if (shafts.length) {
        const zs = range(tall, b.z0 + b.h0, nz), edge = (y, z) => { const w = half(b.a[0], Math.max(.5, z)) - .1; return clamp(y, -w, w); };
        const ring = [...zs.map(z => [edge(wide[1], z), z]), ...[...zs].reverse().map(z => [edge(wide[0], z), z])], holes = shafts.map(h => range(0, 2 * Math.PI, 24).slice(0, -1).map(t => [h.y + h.r * Math.cos(t), h.z + h.r * Math.sin(t)]));
        for (const k of [-.03, .03]) sheet(g, ring, {holes, step: 1.5, breaks: beside, lift: ([y, z]) => [b.a[0] + k, y, z], normal: () => [Math.sign(k), 0, 0], uv: p => p, flip: k < 0});
      } else for (const k of [-.03, .03]) {
        // Where it meets another piece at a corner it goes on to that one's outer face, or the corner stands
        // open by .03. A short piece, as round a stair, has its ends in other walls and its foot under
        // steps: it needs points for the light between them, or it is black.
        const on = p => plan.bulkheads.some(o => o !== r && o.id === r.id && o.d === r.d && [o.a, o.b].some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .005) && Math.abs((o.b[0] - o.a[0]) * e[1] - (o.b[1] - o.a[1]) * e[0]) > .03) ? .03 / l : 0, short = l < 4 && /^Bulkhead/.test(b.id);
        const part = (m, a, z) => short && m > .8 ? [a, ...range(.13 / m, 1 - .13 / m, Math.max(1, Math.ceil((m - .26) / .5))), z] : [a, ...range(0, 1, Math.max(1, Math.ceil(m / 1.5))).slice(1, -1), z], more = beside.map(y => (y - b.a[1]) / (e[1] * l)).filter(u => u * l > .05 && (1 - u) * l > .05), us = [...part(l, -on(b.a), 1 + on(b.b)).filter((u, i, all) => !i || i === all.length - 1 || more.every(q => Math.abs(q - u) * l > .1)), ...more].sort((p, q) => p - q), vs = part(b.h0 - (tall - b.z0), 0, 1).map(v => mix((tall - b.z0) / b.h0, 1, v));
        const rows = vs.map(v => us.map(u => {
          const x = b.a[0] + e[0] * l * u, z = mix(b.z0, b.z1, u) + mix(b.h0, b.h1, u) * v; let y = b.a[1] + e[1] * l * u;
          const w = half(x, Math.max(.5, z)) - .1; y = clamp(y, -w, w); return [x + n[0] * k, y + n[1] * k, z];
        }));
        g.loft(rows, {flip: k > 0, uv: (i, j) => [us[j] * l, vs[i] * b.h0]});
      } };
      // The length below ends .05 under this one, within the deck between them. Where that deck has a hole beside
      // the bulkhead one saw through the slit: a strip closes it, and lies inside the deck wherever there is one.
      if (b.z0 > 1.7 && DECKS.some(d => d !== 'tankTop' && Math.abs(b.z0 - deckZ(d, b.a[0])) < .06)) for (const k of [-.03, .03]) { const us = range(0, 1, Math.max(1, Math.ceil(l / 1.5))); g.loft([-.055, 0].map(v => us.map(u => { const x = b.a[0] + e[0] * l * u, z = mix(b.z0, b.z1, u) + v, w = half(x, Math.max(.5, z)) - .1; return [x + n[0] * k, clamp(b.a[1] + e[1] * l * u, -w, w) + n[1] * k, z]; })), {flip: k > 0, uv: (i, j) => [us[j] * l, i * .055 - .055]}); }
      // The stiffeners that stand on this piece, and the headers over and under what goes through it: all from one
      // rule for the whole bulkhead (bulkhead-bars.mjs), drawn below. In the holds and machinery only: higher up,
      // panelling hides them.
      const gates = gatesAt(b.a[0]), upper = b.z0 + b.h0;
      // Of every length of this bulkhead: where the decks before and behind it differ, a bar goes on past the end of a piece.
      const here = Math.abs(e[1]) > .999 ? bars.filter(q => Math.abs(q.l.x - b.a[0]) < .01) : [];
      const stiff = here.flatMap(q => q.s.bars).filter(q => q.y > wide[0] && q.y < wide[1] && q.to > b.z0 + .05 && q.from < upper - .05).map(q => [q.y, Math.max(q.from, b.z0), Math.min(q.to, upper), q.k]), level = here.flatMap(q => q.s.headers).filter(q => q.y1 > wide[0] && q.y0 < wide[1] && q.z > b.z0 && q.z < upper).map(q => [q.z, q.up, Math.max(q.y0, wide[0]), Math.min(q.y1, wide[1]), q.k]);
      plate([...new Set(stiff.flatMap(q => [q[0] - .02 * q[3], q[0] + .10 * q[3]]))]); // the web, and the edge of its foot (.089 wide)
      // Its landings, butts and angle bars (owner's notes 130, 138, 146): plate-work.mjs.
      if (tall > b.z0) { const x = b.a[0], top = tall, box = shafts.filter(h => h.closes === 'stuffing box').map(h => ({h, R: ringOf(h)})); // the guides of doors N and O pass close by the middle shaft
        for (const {h, R} of box) if (h.z - R < top) for (const k of [-1, 1]) collar(g, {x, y: h.y, z: h.z, k, r: h.r - .03, R, mat: WORKS, ...straightOf(h) !== null ? {straight: straightOf(h)} : {}});
        // The plate round door D (roundDoor() in rooms/machinery-passage.mjs) goes on into the piece over it: no edge there (138, 139).
        // Where a bulkhead is parted at a deck that lies only on its other side, the joint is a landing with its rivets (130, 131).
        const joint = top > upper - .02 && plan.bulkheads.some(o => o !== r && Math.abs(o.a[0] - x) < .01 && Math.abs(o.z0 - r.h0) < .02 && Math.min(o.a[1], o.b[1]) < wide[1] && Math.max(o.a[1], o.b[1]) > wide[0]), covered = k => DECKS.some(d => d !== 'tankTop' && stripsAt(d, x + k * .2).length && Math.abs(deckZ(d, x + k * .2) - r.h0) < .12);
        bare(g, {x, z0: b.z0, top, lo: wide[0], hi: wide[1], mat: WORKS, walls: meets(x), on: [gates.some(w => w.width > 2 && Math.abs(w.base + w.height - b.z0) < .02 && wide[1] < 1.4 && wide[0] > -1.4), false], lap: joint ? [1, -1].filter(k => !covered(k)) : [], side: z => half(x, Math.max(.5, z)) - .1, cut: shafts.map(h => range(0, 2 * Math.PI, 24).slice(0, -1).map(t => [h.y + h.r * Math.cos(t), h.z + h.r * Math.sin(t)])), beside: [...new Set(stiff.flatMap(q => [q[0] - .02 * q[3], q[0] + .10 * q[3]]))], gates: gates.map(w => ({k: HAND(w), a: w.y - (w.width > 2 ? 1.2 : w.width) / 2, b: w.y + (w.width > 2 ? 1.2 : w.width) / 2 /* at D the plan has a hole of 2.7 for a door of 1.2, as in openings.mjs */, z0: w.base, z1: w.base + 2 * w.height + .2})),
          holes: shafts.map(h => [h.y, h.z, box.find(q => q.h === h)?.R + .02 || h.r * 1.5 + .05]), floors: x < 60 ? [1.63] : x > 196 ? [1.63, 2.02, 2.382] : [2.362, 2.819, 3.429], foot: r.d === 'tankTop' && b.z0 < 1.7, clear: [...gates.map(w => { const c = w.base < 1.7 ? w.width / 2 + .19 : 1.3; return [w.y - c, w.y + c]; }) /* O and N have no gear beside them */, ...taken(x, b.z0, b.z0 + .1, .13)] /* the hand gear of a door stands beside it (note 106) */, stiff, level}); }
    }
    for (const {l, s} of bars) if (s.bars.length) framing(g, {x: l.x, bars: s.bars, headers: s.headers, mat: WORKS});
  });
}

// The boat deck and A stand out over the side as far as the screens, and the
// boat deck follows the plating of the bridge wings.
function edgePoints(d, t) {
  const {curve, edge} = readings.wing, c = curve.filter((_, i) => i % 5 === 0 || i === curve.length - 1), at = x => { const i = c.findIndex(p => p[0] >= x); return i < 0 ? c.at(-1)[1] : i === 0 ? edge : mix(c[i - 1][1], c[i][1], (x - c[i - 1][0]) / Math.max(1e-6, c[i][0] - c[i - 1][0])); };
  const f = d === 'boat' ? x => x < c[0][0] ? edgeHalf(x) : Math.min(edge, at(x)) : d === 'A' ? aHalf : edgeHalf; // A draws in to its fore corner; the plate lay on out to 14.33 there
  const xs = [t.a, ...range(t.a, t.b, Math.ceil((t.b - t.a) / 3)), ...(d === 'boat' ? c.map(p => p[0]) : [A_FORE.from]), t.b].filter(x => x >= t.a && x <= t.b).sort((a, b) => a - b);
  // The front runs square across under the wing before it sweeps forward: without that corner
  // the deck went straight from one to the other and stood 2 cm out through the plating.
  return [...new Set(xs)].flatMap(x => [[x, Math.max(.05, f(x))], ...(d === 'boat' && x === c[0][0] ? [[x, c[0][1]]] : [])]);
}

// Every deck, from the tank top to the boats. Holes are the stairs, hatches,
// casings and wells of the plan; the finish follows who used the place.
// The two stair halls of C deck, which the plan does not name as rooms, are
// tiled as those above, and the lobbies before the lifts on A and B, whose floor
// The Shipbuilder 1911, Fig. 74, shows (Olympic): from, to, half-width.
const HALLS = {...Object.fromEntries(Object.entries(LIFT_LOBBY).map(([d, l]) => [d, [[l.from, l.to, l.half]]])), C: [[155.55, 171.6, 9.6], [85.2, 91.2, 7.2]]};
// The stars go on in line with those of the stair halls (TILE in rooms/stairs.mjs).
const laid = ([x, y], m) => m === 'stairsFloor' ? [y + .245, x - 160.44 + .245] : [y, x];

// Outer face of the after wall of A. The wood runs up to it (st0374); laid by the
// patches of the sheet it stopped .11 short, and the lino within showed as a brown strip.
const A_END = 53.161 - .049;
// Half breadth of a deck at a point of its outline. The outlines were read from the
// plans and pass the fitted lines of the hull in places, by .8 at the counter, where
// the covering and the deckhead came through the plating (board #1654).
const edgeOf = (d, t, [x, y]) => { const z = deckZ(d, clamp(x, t.a + 1e-4, t.b - 1e-4)); return ['boat', 'A'].includes(d) ? y : Math.max(.01, Math.min(y - .06, half(x, z) - .04, half(x, z - .11) - .04)); };
function decks(s) {
  // Passages, by crew/runs/flooring.json (`outside`): linoleum in first and second class, no carpet and no runner;
  // bare Litosilo for the crew within (The Shipbuilder 1911, p. 213). Hues inferred.
  const covers = {first: 'lino', second: 'lino', third: 'linoRed', crew: 'cement'}, coverAt = (d, x, y) => { const c = classAt(d, x); return c === 'crew' && 'CDEF'.includes(d) || inWard(d, x, y) ? 'passageFloor' : covers[c]; };
  // The lobby of the hospital stairs on C is the hospital's, not the passage's.
  // On D the ward's lobby and its way forward, inside the wall y -7.28 of trades/ways.mjs.
  const LOBBY = STAIRS_AFT.hospital.lobby, WARD = {C: [LOBBY.a, LOBBY.b, -9.65, LOBBY.hi], D: [66.976, 80.50, -10.82, -7.28]}, inWard = (d, x, y) => { const w = WARD[d]; return w && x > w[0] && x < w[1] && y > w[2] && y < w[3]; };
  // The steering compartment abaft the third-class rooms on C is no passage of theirs: bare
  // Litosilo, which The Shipbuilder 1911, p. 213, gives to every deck within; hue by H1598.
  const WORKED = 7.646;
  const label = {boat: 'Boat deck', A: 'Promenade deck A', B: 'Bridge deck B, poop and forecastle', C: 'Shelter deck C', D: 'Saloon deck D', E: 'Upper deck E', F: 'Middle deck F', G: 'Lower deck G', orlop: 'Orlop flats', lowerOrlop: 'Lower orlop', tankTop: 'Tank top'};
  // Where trades/deck-wood.mjs lays the planks, this sheet lies under them and says where they go.
  const wooden = s.planked ? 'deckUnder' : 'teakDeck', low = s.planked ? .05 : 0;
  // Lines where wood ends and composition begins: both sheets have corners on them.
  const LAID = {A: [-9.56, -8.3, -6.13, 6.13, 8.3, 9.56], B: [-9.7, -9.498, -RECESS.side, RECESS.side, 9.498, 9.7], C: [-PORCH.side, PORCH.side]};
  for (const d of DECKS) {
    const cuts = plan.cuts.filter(c => c.deck === d && c.kind !== 'pool').map(c => c.outline), open =['A', 'boat'].includes(d);
    const mine = rooms.filter(r => r.d === d).map(r => ({id: r.id, ring: roomOf(r.id).ring}));
    // A room draws its own floor. Nested rooms would cut twice, and pieces()
    // takes that without harm.
    const own = mine.map(m => m.ring), below = DECKS[DECKS.indexOf(d) - 1], under = below ? rooms.filter(r => r.d === below && claimed.has(r.id)).map(r => roomOf(r.id).ring) : [];
    // Open parts of the poop, forecastle and wells are seen from far off.
    if (d === 'B' || d === 'C') s.part({id: `deck/${d}/open`, name: label[d] + ', in the open', parent: 'hull', material: 'teakDeck', evidence: NARA + ' and aligned plans', status: 'measured', region: 'out-decks'}, g => {
      for (const t of plan.strips[d]) {
        const pts = t.at.filter(p => p[1] > .02), spans = d === 'C' ? [[PORCH.back, BRIDGE], WELLS[1]] : [[-20, POOP], [RECESS.from, 205.02]]; // front.mjs lays the forecastle
        if (pts.length < 2) continue;
        for (const [a, b] of spans) {
          const near = pts.filter(p => p[0] > a && p[0] < b), end = x => [x, deckHalf(d, x)], list = [...(a > pts[0][0] ? [end(a)] : []), ...near, ...(b < pts.at(-1)[0] ? [end(b)] : [])];
          if (list.length < 2) continue;
          sheet(g, [...list.map(p => [p[0], -edgeOf(d, t, p)]), ...[...list].reverse().map(p => [p[0], edgeOf(d, t, p)])], {holes: [...cuts, ...own], lift: ([x, y]) => [x, y, deckZ(d, clamp(x, t.a + 1e-4, t.b - 1e-4)) - low], step: 1, stepY: 1, breaks: [POOP, BRIDGE], breaksY: LAID[d], mat: (x, y) => wooded(d, x, y) ? wooden : ''});
        }
      }
    });
    const wood = open || d === 'B' || d === 'C';
    s.part({id: 'deck/' + d, name: label[d], parent: 'hull', material: wood ? 'teakDeck' : d === 'tankTop' ? 'steelGrey' : covers[classAt(d, 128)], ...sheetOf(d), evidence: sheetOf(d).evidence + ', for the outline', note: wood ? undefined : 'What covers it is inferred from who used the place.', region: open ? 'out-decks' : 'deck-' + d}, g => {
      for (const t of plan.strips[d]) {
        const pts = t.at.filter((p, i, l) => p[1] > .02 && (i === 0 || i === l.length - 1 || i % 2 === 0 || Math.abs(p[1] - l[i - 1][1]) > .05));
        if (pts.length < 2) continue;
        const wide =open && pts.some(p => p[1] > 13) ? edgePoints(d, t) : t.name === 'Bridge wings' ? edgePoints(d, t) : pts;
        const ring = [...wide.map(p => [p[0], -edgeOf(d, t, p)]), ...[...wide].reverse().map(p => [p[0], edgeOf(d, t, p)])];
        const z = dz => ([x, y]) => [x, y, deckZ(d, clamp(x, t.a + 1e-4, t.b - 1e-4)) + dz], floor = (x, y) => wooded(d, x, y) || d === 'A' && x < A_END || d === 'A' && Math.abs(y) > 8.2 && [[.3, 0], [-.3, 0], [0, .3], [0, -.3]].some(([a, b]) => exposed(d, x + a, y + b)) ? (d === 'B' || d === 'C' ? '' : wooden) : HALLS[d]?.some(([a, b, w]) => x > a && x < b && Math.abs(y) < w) ? 'stairsFloor' : d === 'tankTop' ? 'steelGrey' : d === 'C' && x < WORKED ? 'passageFloor' : coverAt(d, x, y);
        const thick = d === 'tankTop' ? 0 : .1;
        // Beside the well of the forward stair the floor of the hall is laid afresh (rooms/stairs.mjs, edgePatch); with no row of its own
        // along that seam this one took other light than the strip, and the seam showed as an edge of brightness (note 178).
        const seam = {C: [160, 160.3], D: [161.11]}[d] ?? [], tiled = HALLS[d] ?? [], breaks = [...seam, ...(d === 'C' ? [WORKED, PORCH.back, ...WARD.C.slice(0, 2), ...WELLS.flat()] : d === 'D' ? WARD.D.slice(0, 2) : d === 'B' ? [POOP, BRIDGE, 205.02] : d === 'A' ? [A_END, 56.104, 155.522] : []), ...tiled.flatMap(h => h.slice(0, 2))], breaksY = [...(seam.length ? [-3.4, -3.042, 3.042, 3.4] : []), ...LAID[d] ?? [],...(WARD[d]?.slice(2) ?? []), ...tiled.flatMap(h => [-h[2], h[2]])];
        // The lounge and smoking room rise through the boat deck to roofs of
        // their own.
        const raised = d === 'boat' ? plan.houses.boat.platforms.filter(p => /raised-roof/.test(p.id)).map(p => p.ring) : [];
        let down = 0; // sheet() asks for the covering of a patch just before it lays that patch
        sheet(g, ring, {holes: [...cuts, ...own, ...raised], lift: p => z(-down)(p), step: open ? 1 : 1.5, stepY: open ? .9 : 1.3, uv: laid, mat: (x, y) => { const m = floor(x, y); down = m === wooden ? low : 0; return m; }, breaks, breaksY});
        if (!thick) continue;
        g.mat('deckhead');
        // The swimming bath hangs through its deck.
        const tanks = plan.cuts.filter(c => c.deck === d && c.kind === 'pool').map(c => c.outline);
        // Under the forecastle no lining hides the edge: from the store at the stem one looked up past
        // it, through a slit along the shell and a triangle before the stem, at the sunlit bulwark (note 173).
        // Under the poop the same slit let the sky in; its shell is a net of flat faces within the lines. Elsewhere
        // the edge stays 6 cm short: a closed deck lies over it.
        const tip = t.b > 250, out = (x, h) => (tip ? half(x, h) : Math.min(half(x, h), netHalf(x, h))) - .003;
        // The very stem stands outside the inner skin, in the sun: as one sheet that light ran .5 m in under the
        // deck, a white triangle. So the last .12 is a piece by itself, behind the meeting of the skins.
        const mirrored = l => [...l.map(([x, y]) => [x, -y]), ...[...l].reverse()], skins = t.b - .12, shellAt = x => out(x, z(-thick)([x, 0])[2]);
        const close = d === 'B' && (tip || t.b < POOP + .1) ? mirrored([...pts.filter(p => !tip || p[0] < skins - .01).map(p => [p[0], Math.max(edgeOf(d, t, p), shellAt(p[0]))]), ...(tip ? [[skins, shellAt(skins)]] : [])]) : ring;
        // To the shell itself: the last point of the inner skin is .08 from the stem and saw the day through the 3 mm that
        // the rest stays short, two white diamonds. Parted once more where the skins meet, or that corner is white.
        const meet = foreEnd(z(-thick)([t.b, 0])[2]) - .08, width = x => mix(shellAt(skins) + .005, .008, (x - skins) / (t.b - skins));
        if (tip && d === 'B') for (const [p, q] of [[skins, meet - .001], [meet + .001, t.b]]) sheet(g, mirrored([[p, width(p)], [q, width(q)]]), {lift: z(-thick), normal: () => [0, 0, -1], flip: true, step: .6, uv: p => p});
        sheet(g, close, {holes: [...cuts, ...tanks, ...under], lift: z(-thick), normal: () => [0, 0, -1], flip: true, step: .6, stepY: .55, uv: p => p, breaks});
        // Edges round every hole, and the edge of the deck where it shows.
        g.mat('white');
        for (const c of cuts) for (let i = 0; i < c.length; i++) {
          const p = c[i], q = c[(i + 1) % c.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (m[0] < t.a || m[0] > t.b) continue;
          // No edge where one opening runs on into the next.
          const el = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = [(q[1] - p[1]) / el * .05, (p[0] - q[0]) / el * .05];
          if ([1, -1].every(k => cuts.some(o => inside(o, m[0] + k * e[0], m[1] + k * e[1])))) continue;
          const a = z(-thick)(p), b = z(-thick)(q); g.quad(a, sub(b, a), [0, 0, thick], {step: 1.5}); g.quad(a, sub(b, a), [0, 0, thick], {step: 1.5, back: true});
        }
        if (d === 'boat' || d === 'A' || d === 'B') for (let i = 0; i < ring.length; i++) { const p = z(-thick)(ring[i]), q = z(-thick)(ring[(i + 1) % ring.length]); g.quad(p, sub(q, p), [0, 0, thick], {step: 2}); }
      }
    });
    // Beams show wherever the deckhead was not cased in.
    const show = {boat: 'A', A: 'B', B: 'C'}[d];
    if (show) s.part({id: `deck/${d}/beams`, name: `Beams under ${label[d]}`, parent: 'deck/' + d, material: 'white', evidence: 'Photographs of the promenades; spacing 3 ft from the framing', status: 'photograph', region: 'out-decks'}, g => {
      // Planks over the plate: here the .10 of the drawn deck is all there, and the beams hang from it.
      const seen = x => stripsAt(show, x).length && !(d === 'B' && !WELLS.some(([a, b]) => x > a && x < b));
      for (const t of plan.strips[d]) for (const {x} of between(t.a, t.b - .1)) if (seen(x)) for (const y of lengths(d, x, {open: y => exposed(show, x, y)})) beamAt(g, x, y, deckZ(d, x) - DECK, sectionUnder(d, x));
    });
  }
}
void dot; void cross; void mul;
