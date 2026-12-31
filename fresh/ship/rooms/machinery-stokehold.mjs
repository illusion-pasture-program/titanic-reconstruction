// One boiler room: firing ends, floor, bunker faces, fittings and light.
//
// The layout of the plans holds for all six. What hangs on a bunker face finds
// its own place between the coal doors, the passage and the ladders, because no
// drawing gives those places. Boiler room 6 is finished further than the rest.
import {place, mix, sub} from '../core.mjs';
import {plan, deckZ, FLOORS} from '../plan.mjs';
import {lineOf, named} from '../networks.mjs';
import {laid} from './machinery-laid.mjs';
import {CHECK, FACE, FEED, RISERS, checkWay, feedLine} from './machinery-passages.mjs';
import {blank, carrier, clip, collar, gland, joint, saddle} from './machinery-joints.mjs';
import HOIST from '../props/ash-hoist.mjs';
import {GAUGE, OPEN, jointsOf} from '../props/ash-ejector.mjs';
import {PIPE, PITS, mouthOf, pit, pitFloor, pitsOn, shoe} from './machinery-ash.mjs';
import {LIP} from './machinery-air.mjs';
import {PI, TAU, FIG, PLATE, alongX, bar, drum, rivet, pipe, valve, wheel, stiffeners, heap, lamp, between, bracket, side, skin, deckhead, wells, top, aim, studs} from './machinery-kit.mjs';
import {plates, chairHoles, chair} from './machinery-floors.mjs';
import {write, paint, rnd} from './machinery-fittings.mjs';
import {AXIS, LAG, R, ROWS, FURNACES, extents, body, endPlate, uptakeOver} from './machinery-boilers.mjs';
import {watch, ashAt} from './machinery-watch.mjs';
import {UP, hang} from './machinery-stoking.mjs';
import {taken} from './machinery-doors.mjs';

const M = plan.machinery, P = M.plant, PLATES = FLOORS.stokehold, FIRE = [1, .36, .075], CHAIR = [0, .4, .8, 1.2, 1.6, 1.9]; // heights of a chair
// The runs a part draws. Their list is made from what is laid here: crew/tools/machinery-drawn-runs.mjs.
const NET = {pipes: n => new RegExp(`^fresh/stoke-(hot|cold)-(over-)?${n}(-|$)|^fresh/check-\\w+/${n}-|^salt/ejector-out-${n}-|^steam/ash-hoist-${n}(-exhaust)?$`), fronts: n => new RegExp(`^fresh/check-\\w+/${n}-`)};
const AQ = 'E. G. Diggle, The Romance of a Modern Liner, 1930, plate 58: stokehold of Aquitania, 1914';

// Lamps along the bunker face of a stokehold, across the ship.
export const LAMPS = [-10.6, -7, -4.5, -.1, 3.9, 7, 10.4];

// Free lengths of a wall. `take` finds the place nearest to the wish.
export function wall(taken) {
  const list = taken.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]);
  return {
    list,
    take(wish, wide, limit = 99) {
      for (let d = 0; d < 9; d += .05) for (const y of d ? [wish + d, wish - d] : [wish]) { if (Math.abs(y) + wide / 2 > limit) continue; if (list.every(([a, b]) => y + wide / 2 <= a || y - wide / 2 >= b)) { list.push([y - wide / 2, y + wide / 2]); return y; } }
      return null;
    },
  };
}

// A smokebox on one firing end, in the frame of that end. It leans out.
export const lean = z => .50 + (z + .18) * .234;
const BACK = -.012;
export const SLOT = [.4925, .6975]; // Fig. 44
// What the high lamps of each room hang from, measured in the ship as it stands:
// plate of deck F, casing or uptake. Over the outer gaps between the boilers, over
// the inner ones, and over the shells at y 6.6.
// In rooms 5 and 6 some hang from the air trunk that runs over them; to port in room 6
// that trunk is shallower: [starboard, port].
/* Under side of the air trunks of rooms 5 and 6, where their runs lie. */ const under = id => (({line, sec}) => line[0][2] - sec.h / 2)(lineOf(`air/duct/${id}`)), UNDER5 = under('stoke-5/aft/s'), UNDER6 = under('stoke-6/aft/p'), UNDER6S = under('stoke-6/fore/s');
const OVER = {1: [11.023, 11.023, 11.023], 2: [11.039, 12.243, 11.039], 3: [11.134, 12.137, 11.134], 4: [10.119, 12.085, 10.785], 5: [UNDER5, 12.28, 11.101], 6: [[UNDER6S, UNDER6], 0, [UNDER6S, UNDER6]]}, from = (v, y) => Array.isArray(v) ? v[y > 0 ? 1 : 0] : v;
// Coal dust along the top of a pipe or bar from a to b, `r` from its middle: a
// strip with a ragged edge that keeps off the sides.
function dust(g, a, b, r, wide = r * .55) {
  const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l, d[0] / l], k = Math.max(2, Math.ceil(l / .3)), q = (i, s) => wide * (.8 + .25 * Math.sin(i * 2.1 + s * 5 + a[1]) + .15 * Math.sin(i * 5.3 + s));
  g.mat('machDust'); g.loft([-1, -.4, .4, 1].map((e, j) => Array.from({length: k + 1}, (_, i) => { const t = (i + (i ? i < k ? 0 : -.1 : .1)) / k, o = e * q(i, Math.sign(e)); return [mix(a[0], b[0], t) + n[0] * o, mix(a[1], b[1], t) + n[1] * o, mix(a[2], b[2], t) + Math.sqrt(Math.max(0, r * r - o * o)) + (j % 3 ? .0035 : .0005)]; })), {both: true});
}
function smokebox(g, w, over) {
  const z1 = 5.73 - AXIS, front = z => mix(.50, .76, Math.min(1, Math.max(0, (z + .18) / (z1 + .18))));
  const foot = y => { const a = Math.min(1, Math.max(0, (Math.abs(y) - .52) / .34)), k = a * a * (3 - 2 * a), arch = Math.abs(y) < .55 ? .06 * (1 - (y / .55) ** 2) : 0; return mix(-.70 + arch, -.12, k); };
  const wide = z => w * mix(.90, 1, Math.min(1, Math.max(0, (z + .16) / (z1 + .16)))), K = 5;
  // Three boxes side by side: Fig. 44 leaves two slots .205 wide between them,
  // .595 from the middle, and in each the lower pipe of a water gauge.
  for (const [lo, hi, N] of [[z => -wide(z), () => -SLOT[1], 10], [() => -SLOT[0], () => SLOT[0], 8], [() => SLOT[1], wide, 10]]) {
    const F = Array.from({length: K + 1}, (_, k) => Array.from({length: N + 1}, (_, i) => { const z0 = foot(mix(lo(-.3), hi(-.3), i / N) / .9), z = mix(z0, z1, k / K); return [front(z), mix(lo(z), hi(z), i / N), z]; }));
    g.mat('machUptake'); g.loft(F);
    g.loft([F[0].map(p => [BACK, p[1], p[2]]), F[0]], {});
    for (const i of [0, N]) { const e = F.map(r => r[i]); g.loft([e.map(p => [BACK, p[1], p[2]]), e], {flip: i === 0}); }
    // Its upper corners stand out past the round of the shell: a back closes them.
    g.loft(F.map(r => r.map(p => [BACK, p[1], p[2]])), {flip: true});
    // Angle bar at the foot and rivets along it.
    g.tube(F[0].map(p => [p[0] + .012, p[1], p[2] + .02]), .02, 5);
    for (let i = 1; i < N; i += 1) { const p = F[0][i]; rivet(g, aim([p[0] + .035, p[1], p[2] + .06], [1, 0, 0]), .014); }
  }
  // Two ties across the foot of each slot, as Fig. 44 has them; the pipe is strapped to the lower.
  for (const q of [-1, 1]) for (const z of [-.245, -.31]) { const y = [q * (SLOT[0] - .03), q * (SLOT[1] + .03)].sort((a, b) => a - b); g.box([.49, y[0], z - .022], [.508, y[1], z + .022], {bevel: .003}); }
  // The top closes on the uptake: a flat bar round the joint covers the seam.
  // The uptake is up to 2.34 to a side, wider than the box: the bar reaches past it.
  // Its size is worked out from both. Where the uptake stands further out than the box, an apron
  // of plate goes up from the box to the bar (owner's notes 109, 110).
  const [x0, y0, x1, y1] = topBar(w, over); g.box([x0, y0, z1 - .05], [x1, y1, z1 + .03], {step: .5}); for (let i = 0; i < 24; i++) rivet(g, aim([x1, (i - 11.5) * .19, z1 - .01], [1, 0, 0]), .014);
  if (x1 > .81) { const a = [front(z1 - .15) - .004, z1 - .15], b = [x1 - .012, z1 - .048], Y = w * .985; /* one to each box: the pipe of the water gauge goes down in the slot between two */ for (const [l, h] of [[-Y, -SLOT[1]], [-SLOT[0], SLOT[0]], [SLOT[1], Y]]) { g.quad([a[0], l, a[1]], [0, h - l, 0], [b[0] - a[0], 0, b[1] - a[1]], {step: .5}); for (const y of [l, h]) for (const back of [false, true]) g.loft([[[a[0], y, a[1]], [front(z1) - .004, y, z1 - .048]], [[b[0], y, b[1]], [b[0], y, b[1]]]], {flip: back}); } }
}
// The bar on the smokebox, over its joint with the foot of the uptake `over`: [x0, y0, x1, y1].
export const topBar = (w, over) => [Math.min(-.02, over ? over[0] - .03 : 0), Math.min(-w - .07, over ? over[1] - .03 : 0), Math.max(.80, over ? over[2] + .03 : 0), Math.max(w + .07, over ? over[3] + .03 : 0)];

export function stokehold(s, b) {
  const n = b.room, [a, e] = extents[n], id = `machinery-br${n}`, mine = P.shells.filter(q => q.room === n), F = P.fronts.filter(f => f.x > a && f.x < e), best = n === 6;
  const fires = watch(n, a, e);
  const tank = x => deckZ('tankTop', x), ceil = top('G', (a + e) / 2), hole = wells('G', a, e);
  const faces = M.bunkers.filter(k => Math.abs(k.x - a) < .05 && k.sign > 0 || Math.abs(k.x - e) < .05 && k.sign < 0);
  s.part({id, name: `Boiler room ${n}`, parent: 'machinery', material: 'machPlate', evidence: `${PLATE('V, VI')}; ${FIG(44)}`, status: 'sister', ship: 'Olympic'});
  const part = (key, name, material, evidence, status, note, draw, ship) => s.part({id: `${id}-${key}`, name: `${name}, boiler room ${n}`, parent: id, material, evidence, status, note, ...(NET[key] ? {net: named('machinery-drawn', NET[key](n)).concat(key === 'pipes' && n > 1 ? [`salt/ash-${n}-port`, `salt/ash-${n}-stbd`] : [])} : {}), ...(status === 'sister' || status === 'similar' ? {ship: ship ?? 'Olympic'} : {})}, draw);
  // The spaces between firing ends and bunkers. s: which way the bunker lies.
  const aisles = []; if (b.ends.includes(-1)) aisles.push({a, b: b.a, s: -1}); aisles.push({a: b.b, b: e, s: 1});
  // Where the pipe to each feed check comes down: k 1 the hot one, -1 the cold.
  const ways = new Map(), wayOf = (t, k) => { const key = `${t.x} ${t.y} ${k}`; if (!ways.has(key)) { const f = Math.round(Math.cos(t.angle)), q = aisles.find(q => q.s === f), big = feedLine(f > 0 ? q.b : q.a, f, n, 'hot'); ways.set(key, checkWay(t, k, y => big.at(y))); } return ways.get(key); };

  part('shells', 'Boilers', 'machFront', `${FIG('44, 45')}; ${PLATE('V, VI')}`, 'sister', 'Diameter, number and places from the plans and text; end plates after Fig. 45', g => {
    for (const q of mine) {
      g.put(q.short ? 'machinery/boiler-single' : 'machinery/boiler-double', q.x, q.y, 0);
      for (let k = 0; k < 12; k++) { const t = (k + .5) / 12 * TAU, side = f => g.put(`machinery/rivets-end-${k}`, q.x + f * (q.len / 2 - (ROWS[0] + ROWS[1]) / 2), q.y + R * Math.cos(t), q.axis + R * Math.sin(t)); side(-1); side(1); }
      for (const f of [-1, 1]) for (const w of [-1, 1]) g.put(`machinery/strap-${f * w > 0 ? 'a' : 'f'}`, q.x + f * q.len / 2, q.y + w * R, q.axis, w > 0 ? 0 : PI);
      g.at(alongX(q.x, q.y, q.axis), () => body(g, q.len / 2));
      g.mat('machFront');
      for (const f of [-1, 1]) g.at(place(q.x + f * q.len / 2, q.y, q.axis, f > 0 ? 0 : PI), () => endPlate(g, q.ends.includes(f)));
      // The outboard chair of a wing boiler ends at the ship's side and rises with
      // the bilge: Fig. 44. Drawn whole it stood outside the ship in rooms 4 to 6,
      // up to 1.3 m, and shone with the daylight there.
      for (const f of q.feet) {
        const room = z => side(f.x, 1.6 + z) - Math.abs(q.y) - .03;
        if (CHAIR.some(z => room(z) < 2.3)) { g.at(place(f.x, q.y, 1.6), () => chair(g, R, AXIS - 1.6, Math.sign(q.y), room)); g.mat('machFront'); } else g.put('machinery/chair', f.x, q.y, 1.6);
      }
      if (q.short) g.put('machinery/stays', q.x - q.len / 2 - .004, q.y, q.axis, PI);
    }
  });

  // The boilers of a room are counted here from starboard.
  const order = [...mine].sort((p, q) => p.y - q.y), numberOf = f => order.findIndex(q => Math.abs(q.y - f.y) < .1) + 1;
  part('fronts', 'Firing ends', 'machUptake', `${FIG('44, 45')}; text pp. 44-47; numbers and chalk after ${AQ}`, 'sister', 'Three furnaces to each end. Fires after the rule of Kilroy’s indicators, see machinery-watch.mjs; those of room 1 were not lit. Which furnace is being fired or cleaned at this moment, the number of smokebox doors and the numbers of the boilers are inferred', g => {
    F.forEach((f, i) => g.at(place(f.x, f.y, f.z, f.angle), () => {
      smokebox(g, n === 1 ? 2.27 : 2.30, uptakeOver(f));
      for (const y of [-1.385, 0, 1.385]) g.put('machinery/smokedoor', lean(.42) + .002, y, .42, 0, {scale: [1, y ? 1.08 : .79, 1]});
      // Two water gauges, with their own pipes (#2091).
      for (const [y, side] of [[-.595, 'left'], [.595, 'right']]) g.put('prop/water-gauge', 0, y, 1.152, 0, {with: {side}});
      g.put('machinery/dial', lean(-.42) + .015, 0, -.36); g.put('prop/engine-gauge', lean(-.42) + .045, 0, -.36, 0, {with: {of: 'boiler', says: 'STEAM', lo: 0, hi: 300, by: 50, value: 210, red: 215, R: .125, cock: false}});
      // The number of the boiler in white, and what the watch has chalked under it.
      const face = .775; g.mat('machPaint'); paint(g, String(numberOf(f)), .0, 1.03, .30, face);
      if (best) { g.mat('machChalk'); const t = ['||||', '7/30', 'No 3', '|||', '210', '||||  ||'][i % 6]; write(g, t, 1.35 * (i % 2 ? 1 : -1), 1.05, .11, face, {weight: .09, shake: .06}); }
      // Feed checks at both shoulders, with the pipes that come down between the boilers.
      for (const q of [-1, 1]) { g.mat('machBed'); const v = q * CHECK.valve, p = q * CHECK.low, {out, pipe: wide} = wayOf(f, q), u = q * wide; g.at(aim([0, v, -.60], [1, 0, 0]), () => { drum(g, .085, 0, .025, 10); studs(g, .065, 6, .009, .012, .025); }); valve(g, [.20, v, -.60], [1, 0, 0], .048, {up: [0, 0, 1], stem: 2.2, hand: 'machBed'}); pipe(g, [[.02, v, -.60], [.12, v, -.60]], .04, {seg: 8}); g.mat(q > 0 ? 'machLagSooty' : 'machCopper'); pipe(g, [[.28, v, -.60], [.42, v, -.60], [.42, p, -.60], [.42, p, -.25], [out, u, CHECK.under - f.z], [out, u, (q > 0 ? FEED.hot : FEED.cold).z - .20 - f.z]], q > 0 ? .055 : .035, {seg: 8, bend: 1.8}); }
      // A lamp beside each glass, as Hendrickson tells (British inquiry, 4905). The two share the light of the one that hung lower.
      if (best) for (const q of [-1, 1]) { g.put('machinery/gauge-lamp', .772, q * .90, 1.36); g.lamp([1.092, q * .90, 1.12], [.16, .118, .072], .85, .05); }
      FURNACES.forEach(([y, z], k) => {
        const {open, fire, damper} = fires.all[i * 3 + k];
        // Its origin is the axis of the furnace on the face of the end plate. The
        // front of its maker brings its fire and its lamps; the stand-in does not.
        const old = open ? 'machinery/furnace-open' : 'machinery/furnace', set = g.put('prop/furnace-front', .002, y, z, 0, {stand: old, with: {fire, damper}, ...(open ? {pose: {door: 1}} : {})});
        if (set.kind !== old || fire === 'drawn') return;
        if (open) g.lamp([.52, y + .1, z + .22], FIRE, best ? 2.9 : 2.4, .16);
        else if (k === 0 || rnd(i * 5 + k + n) < .5) g.lamp([.30, y, z - .36], [1, .24, .04], .20, .1);
      });
      // A pull rod with a cross bar at the height of a hand, to the uptake damper.
      if (best) { g.mat('machPlate'); for (const y of [-2.18]) { bar(g, [.86, y, 3.6], [.86, y, -.35], .009, 5, {step: 1.2}); bar(g, [.86, y - .13, -.35], [.86, y + .13, -.35], .012, 6); for (const [x, z] of [[.79, .90], [lean(.12) - .004, .12]]) { g.box([x, y - .018, z - .006], [.875, y + .018, z + .006], {}); } } }
    }));
  });

  part('floor', 'Stokehold floor', 'machCheckDark', `${FIG(44)}: the floor runs through under the boilers, cut only at the chairs; ${PLATE('VI')}: .762 over the tank top`, 'sister', 'Height measured. Size of the plates and their pattern inferred', g => {
    const wide = x => side(x, PLATES) - .05, low = x => side(x, tank(x)) + .03;
    // Its edge follows the turn of the bilge: a straight one from bulkhead to
    // bulkhead left a slit along the side, and daylight came up through it.
    const run = Array.from({length: 13}, (_, i) => mix(a, e + .02, i / 12));
    g.mat('cement'); g.fill([...run.map(x => [x, -low(Math.min(x, e))]), ...run.toReversed().map(x => [x, low(Math.min(x, e))])], ([x, y]) => [x, y, tank(x) + .004], {step: 2});
    const holes = mine.flatMap(q => q.feet.flatMap(f => chairHoles(f.x, q.y, 1.6, PLATES, R, AXIS)));
    // Bright only where men go: one plate wide along the fires, and from each
    // coal door across to them. Coal dust lies on the rest.
    const doorAt = (q, y) => faces.some(k => k.port && (k.sign < 0) === (q.s > 0) && Math.abs(k.port.y - y) < .62), reach = Math.max(...mine.map(q => Math.abs(q.y))) + 1.6;
    const worn = (x, y) => { const q = aisles.find(q => x > q.a && x < q.b), d = q ? Math.abs(x - (q.s > 0 ? q.a : q.b)) : 9; return q && Math.abs(y) < reach && (d > .45 && d < 1.37 || d < 2.4 && doorAt(q, y)) ? 'machCheckWorn' : 'machCheckDark'; };
    plates(g, a, e, PLATES, {wide, holes, mat: worn, step: .45});
    g.mat('machCheckDark'); for (const p of PITS) if (p.room === n) pitFloor(g, p, p.f > 0 ? a : e);
    // Angle that closes the edge against the ship's side.
    g.mat('machPlate'); for (const q of [-1, 1]) { const k = Math.ceil((e - a) / .9), line = (o, h) => Array.from({length: k + 1}, (_, i) => { const x = mix(a, e, i / k); return [x, q * (wide(x) + o), PLATES + h]; }); g.loft([line(-.075, .009), line(.0, .009), line(.0, .08)], {flip: q < 0, creaseRow: [1], both: true}); }
  });

  // --- bunker faces ---
  // Where the uprights of a bunker face stand, as stiffeners() spaces them.
  const uprights = k => {
    const foot = k.port || k.z > 3 ? k.z + .7 : k.z, s0 = Math.max(k.l, -side(k.x, 4.5), -side(k.x, foot)), s1 = Math.min(k.r, side(k.x, 4.5), side(k.x, foot)), n = Math.max(1, Math.round((s1 - s0) / .8));
    return {foot, s0, s1, at: Array.from({length: n - 1}, (_, i) => mix(s0, s1, (i + 1) / n))};
  };
  const doorsOf = f => faces.filter(k => k.port && (k.sign > 0) === (f > 0));
  // The ejectors stand in recesses of the bunker, whose mouths take room on its face.
  const ashOf = q => PITS.filter(p => p.room === n && p.f === -q.s), stand = mouthOf;
  // What takes room on the bunker face of an aisle before anything is hung there.
  const fixed = q => {
    const busy = doorsOf(-q.s).map(k => [k.port.y - .52, k.port.y + .52]); if (n === 6 && q.s > 0) busy.push([-2.65, 2.65]); else for (const w of M.throats) if (Math.abs((q.s > 0 ? w.a : w.b) - (q.s > 0 ? q.b : q.a)) < .2) busy.push([w.lo - .12, w.hi + .12]);
    // The gear of a watertight door, from the plates to the head of its shaft.
    if (q.s > 0) busy.push(...taken(q.b, PLATES, 5.6, .54));
    if (n === 1 && q.s < 0) busy.push([-3.3, -1.7]);
    for (const d of ashOf(q)) busy.push(stand(d));
    // Beside a passage two feed pipes come out of the bunker plate and go up.
    if (q.s > 0 && n < 6) busy.push([-1.90, -1.36]);
    if (best) busy.push([2.55, 5.05]); // the ladders from G
    return busy;
  };
  const upsOf = q => faces.filter(k => k.sign === -q.s).flatMap(k => uprights(k).at);
  // The ash hoist of rooms 2 to 5, to starboard between two lamps and clear of the recess of the
  // ejector, and between two uprights of the plate, which its seats, its casing, the bracket of its side pulley and its steam pipe reach.
  const hoist = (() => {
    const q = aisles[0]; if (!(n > 1 && n < 6) || q.s > 0) return null; const ups = upsOf(q), busy = fixed(q).concat(LAMPS.map(y => [y - .18, y + .18])), limit = side(q.a, 3) - .25;
    for (let d = 0; d < 2.5; d += .02) for (const y of [-9.2 + d, -9.2 - d]) if (Math.abs(y) < limit - .4 && busy.every(([lo, hi]) => y + .75 <= lo || y - .42 >= hi) && ups.every(u => (u > y + .165 || u + .06 < y - .165) && (u > y + .50 || u + .06 < y + .37)) /* the bag and the pipe go before them */) { const X = faces.find(k => k.sign > 0 && y > k.l && y < k.r)?.x ?? q.a; return {x: X + FACE + HOIST.options.deep, y, face: X + FACE}; }
    throw Error(`No place for the ash hoist of room ${n}`);
  })();
  // Where the two feed lines on a bunker face are held: every 2.3 m or so, moved to where the
  // plate is free and no joint, branch or bend of the pipes is in the way. Under an air box, which
  // hides the plate from LIP up, the arm goes out below it and its uprights are longer.
  const carriers = (q, big) => {
    const f = q.s, wallX = f > 0 ? q.b : q.a, list = [], near = (y, l, m) => l.some(([lo, hi]) => y + m > lo && y - m < hi), X = y => Math.abs(big.at(y) - wallX) - FACE, flat = y => Math.abs(X(y - .12) - X(y + .12)) < .002;
    const box = y => Math.abs(y) > 4.45 && Math.abs(y) < 12.85, ups = upsOf(q).map(u => [u, u + .06]), lamps = LAMPS.map(y => [y - .14, y + .14]), door = f > 0 ? taken(wallX, 5.0, 6.8, 1.0, .04) : [];
    const pipes = F.filter(t => (t.x > b.x) === (f > 0)).flatMap(t => [-1, 1].map(k => t.y + f * k * wayOf(t, k).pipe)).concat(n === 6 ? -5.311 : -7.966, f > 0 && n < 6 ? [RISERS.hot, RISERS.cold] : []).map(y => [y - .17, y + .17]);
    const joints = [FEED.hot, FEED.cold].flatMap(({r}) => big.points.slice(1).flatMap((p, i) => { const o = big.points[i], last = i === big.points.length - 2, l0 = o[1] + (i ? 2.4 * r : 0), l1 = p[1] - (last ? 0 : 2.4 * r), k = Math.max(1, Math.round((l1 - l0) / 3)); return l1 < l0 ? [] : Array.from({length: k + 1}, (_, j) => mix(l0, l1, mix(.03, .97, j / k))); })).map(y => [y - .05, y + .05]);
    const block = [...door, ...pipes, ...joints, [n === 6 && f > 0 ? 1.0 : -.35, n === 6 && f > 0 ? 1.65 : .35] /* the stoking indicator and its cable */, ...(hoist && f < 0 ? [[hoist.y - .45, hoist.y + .75]] : []), ...(n === 6 ? [[2.4, 5.3]] : [])];
    const good = y => Math.abs(y) < Math.min(big.w - .10, side(wallX, 5.1) - .12) && flat(y) && !near(y, block, .04) && !near(y, ups, .082) && !(box(y) && near(y, lamps, .08)), span = 2 * big.w - .5, m = Math.round(span / 2.3);
    for (let i = 0; i <= m; i++) { const w = -big.w + .25 + span * i / m; for (let d = 0; d < 1.1; d += .02) { const y = [w + d, w - d].find(good); if (y === undefined) continue; if (!list.some(c => Math.abs(c.y - y) < .7)) list.push({y, off: X(y), arm: box(y) ? LIP - .09 : null}); break; } }
    return list;
  };
  part('bunkers', 'Bunker bulkheads', 'machBunker', `${PLATE('V, VI')}; ${FIG(44)}`, 'sister', 'Stiffeners, seams and door frames inferred. How the coal lies is invented', g => {
      // Round the door forward in room 6 the bulkhead is the ship's own, painted white.
      if (n === 6) { const d = M.doors.find(d => d.ref === 'D' && d.x < 198), X = 197.346, w = 2.475, TOP = 4.875 /* over the head of the white plate behind, 4.862, or a strip of it shows */; g.mat('machBunker'); g.fill([[-w, PLATES - .1], [w, PLATES - .1], [w, TOP], [-w, TOP]], ([y, z]) => [X, y, z], {holes: [[-d.width / 2 - .02, d.base - .02, d.width / 2 + .02, d.base + d.height + .02]], flip: true, step: .4}); for (const q of [-1, 1]) g.quad([X, q * w, PLATES - .1], [.05, 0, 0], [0, 0, 4.92 - PLATES], {step: 2}); g.quad([X, -w, TOP], [.05, 0, 0], [0, 2 * w, 0], {step: 1}); stiffeners(g, 'x', X, -1, -w, w, PLATES, 4.8, {every: .8, deep: .1, skip: [[-1.2, 1.2]]}); }
    for (const k0 of faces) {
      // Up to the underside of the deck above, not into it.
      const k = {...k0, h: Math.min(k0.h, top('G', k0.x) + .004)}, f = k.sign, x = k.x + f * FACE /* one plane, over the ship's own bulkhead: owner's notes 45, 46 */, y0 = Math.max(k.l, -side(k.x, 4.5)), y1 = Math.min(k.r, side(k.x, 4.5)), holes = k.port ? [[k.port.y - k.port.width / 2, k.port.sill, k.port.y + k.port.width / 2, k.port.sill + k.port.height]] : [];
      // The recess of an ash ejector: Plates V and VI.
      const pits = pitsOn(k.x, f).filter(p => p.lo > k.l && p.hi < k.r); for (const p of pits) { holes.push([p.lo, PLATES - .03, p.hi, PLATES + p.head]); pit(g, p, x); }
      g.mat('machBunker');
      // Follow the turn of the bilge at the outer edge.
      const edge = z => side(k.x, z), out = [];
      if (k.l < -8) for (let z = k.h; z > k.z; z -= .6) out.push([-edge(z), z]);
      const ring = k.l < -8 ? [...out, [-edge(k.z + .05), k.z], [k.r, k.z], [k.r, k.h]] : k.r > 8 ? [[k.l, k.h], [k.l, k.z], [edge(k.z + .05), k.z], ...Array.from({length: Math.ceil((k.h - k.z) / .6)}, (_, i) => [edge(k.z + .6 * i + .3), k.z + .6 * i + .3]), [edge(k.h), k.h]] : [[y0, k.z], [y1, k.z], [y1, k.h], [y0, k.h]];
      g.fill(ring, ([y, z]) => [x, y, z], {holes, flip: f < 0, step: .4});
      const {foot, s0, s1} = uprights(k);
      stiffeners(g, 'x', x, f, s0, s1, foot, k.h, {every: .8, deep: .1, skip: [...k.port ? [[k.port.y - .62, k.port.y + .62]] : [], ...pits.map(p => [p.lo - .145, p.hi + .085])]});
      // Over a recess they begin on the angle bar at its head.
      for (const p of pits) stiffeners(g, 'x', x, f, s0, s1, PLATES + p.head + .076, k.h, {every: .8, deep: .1, skip: [[-99, p.lo - .145], [p.hi + .085, 99]]});
      // Lap seams of the plating with their rivets.
      if (best || n === 2) for (const z of [4.35, 6.25]) for (const [w0, w1] of pits.filter(p => z - .06 < PLATES + p.head + .075).reduce((l, p) => l.flatMap(([u, v]) => p.lo > u && p.hi < v ? [[u, p.lo - .076], [p.hi + .076, v]] : [[u, v]]), [[Math.max(k.l, -edge(z)) + .05, Math.min(k.r, edge(z)) - .05]])) { if (z < k.z + .2) continue; g.mat('machBunker'); g.box([x, w0, z - .04], [x + f * .009, w1, z + .04], {step: .7}); for (let y = w0 + .06; y < w1; y += .15) if (f > 0 || !taken(k.x, z - .02, z + .02, .54, .02).some(([lo, hi]) => y > lo && y < hi)) rivet(g, aim([x + f * .009, y, z], [f, 0, 0]), .013); }
      if (!k.port) continue;
      // Coal door: a plate sliding in a frame, drawn up, with coal in the opening.
      const {y, width: w, height: h, sill: z} = k.port;
      g.at(place(x, y, z, f > 0 ? 0 : PI), () => {
        g.mat('machPlate');
        for (const q of [-1, 1]) { g.box([0, q * (w / 2), -.08], [.05, q * (w / 2 + .1), h + 1.05], {bevel: .008}); for (let i = 0; i < 9; i++) rivet(g, aim([.05, q * (w / 2 + .055), .02 + i * .22], [1, 0, 0]), .014); }
        g.box([0, -w / 2, -.08], [.06, w / 2, 0], {bevel: .008}); g.box([.015, -w / 2 - .03, h * .72], [.038, w / 2 + .03, h * 1.62], {bevel: .005}); g.box([0, -w / 2 - .1, h + 1.05], [.07, w / 2 + .1, h + 1.12], {bevel: .008});
        g.box([.038, -.05, h * .8], [.075, .05, h * .86], {bevel: .006}); g.mat('machSteel'); bar(g, [.055, 0, h * .84], [.055, 0, h + 1.35], .014, 6); g.mat('machPlate'); g.at(place(.055, 0, h + 1.27), () => wheel(g, .14, .010));
        for (const q of [-.3, .3]) g.box([.038, q - .02, h * .75], [.052, q + .02, h * 1.58], {});
        // The coal behind, and the dark of the bunker over it.
        // Its five sides face inward, and the heap has a skirt down to the sill all
        // round, or one looks under the coal and through the backs.
        // They end before the recess of an ejector: `room` is how far they go to either hand.
        const room = s => Math.min(1.6, ...pits.map(p => { const near = f * s > 0 ? p.lo - y : y - p.hi; return near > 0 ? near - .03 : 9; })), [l, r] = [-room(-1), room(1)], held = v => Math.max(l + .03, Math.min(r - .03, v));
        g.mat('soot'); g.quad([-1.3, l, -.3], [0, r - l, 0], [0, 0, 2.2], {step: 1.5}); g.quad([-1.3, l, -.3], [1.299, 0, 0], [0, r - l, 0], {step: 1.5}); g.quad([-1.3, l, 1.9], [0, r - l, 0], [1.299, 0, 0], {step: 1.5}); g.quad([-1.3, l, -.3], [0, 0, 2.2], [1.299, 0, 0], {step: 1.5}); g.quad([-1.3, r, -.3], [1.299, 0, 0], [0, 0, 2.2], {step: 1.5}); g.mat('machCoal');
        const coal = Array.from({length: 7}, (_, i) => { const m = Array.from({length: 7}, (_, j) => [mix(.14, -1.1, i / 6), held(mix(-w / 2 + .005, w / 2 - .005, j / 6) * (i < 2 ? 1 : 1 + (i - 1) * .7)), mix(.02, h * .95, i / 6) + .07 * rnd(i * 7 + j + k.x)]); return [[m[0][0], m[0][1], -.01], ...m, [m[6][0], m[6][1], -.01]]; });
        g.loft([coal[0].map(([, y]) => [.05, y, -.01]), ...coal]);
        for (let i = 0; i < 4; i++) g.put('machinery/lump-' + i % 2, .05 - .22 * i, (rnd(i + y) - .5) * .25, .10 + .15 * i, i * 2, {scale: [.6, .5, .8]});
      });
      // The heap under it, fine coal trodden out from it, and lumps to .4 across.
      // Beside the gear of a watertight door it is shovelled back from the float rod.
      const seed = Math.round(k.x + y * 10), gear = f < 0 ? Math.min(9, ...taken(k.x, PLATES + .1, PLATES + .6).map(([lo]) => lo).filter(lo => lo > y)) - y : 9, less = ry => Math.min(1, gear / (ry * 1.14)), keep = ry => (px, py) => [f > 0 ? Math.max(px, x + .01) : Math.min(px, x - .01), py > y ? y + (py - y) * less(ry) : py], R0 = 1.9 + .4 * rnd(seed), R1 = .78 + .2 * rnd(seed);
      g.mat('machSlack'); heap(g, x + f * .72, y, PLATES, 1.25, R0, .05, seed + 5, {n: 84, m: 4, cut: keep(R0)}); g.mat('machCoal');
      // Small coal kicked out over its edge.
      for (let i = 0; i < (best ? 34 : 14); i++) { const t = (rnd(i * 7 + seed) - .5) * PI * .92, r = .78 + .42 * rnd(i * 11 + seed), px = x + f * (.72 + 1.25 * r * Math.cos(t)), py = y + R0 * r * (t > 0 ? less(R0) : 1) * Math.sin(t); if (f * (px - x) > .2 && f * (px - x) < 1.9) g.put('machinery/lump-2', px, py, PLATES + .012, i * 2.3, {scale: Array(3).fill(.08 + .16 * rnd(i * 5 + seed))}); }
      heap(g, x + f * .42, y, PLATES, .92, R1, .60, seed, {n: 24, m: 10, cut: keep(R1)});
      for (let i = 0; i < (best ? 16 : 6); i++) { const t = rnd(i + seed) * PI - PI / 2, r = .15 + .85 * Math.sqrt(rnd(i * 3 + seed)), px = x + f * (.42 + .95 * r * Math.cos(t) * .9), py = y + r * (t > 0 ? less(1.2) : 1) * Math.sin(t); if (f * (px - x) < .1) continue; const hz = Math.max(0, .5 * (1 - Math.hypot((px - x - f * .42) / .92, (py - y) / .85) ** 1.35)); g.put('machinery/lump-' + (i % 5 === 0 ? 2 : i % 2), px, py, PLATES + hz + .02, i * 1.7, {scale: Array(3).fill(i % 5 ? .7 + .5 * rnd(i) : .55 + .6 * rnd(i + 2))}); }
    }
  });

  part('skin', 'Ship’s side within', 'machPlate', 'Hull lines of the aligned plans', 'inferred', 'Frames, web frames and side stringers where the ship’s skeleton has them (steel.mjs); the bunker sides are not recorded', g => skin(g, a, e, tank, ceil + .01));
  part('head', 'Deckhead', 'machSooty', `${FIG(44)}; openings from the G deck plan`, 'sister', 'A beam on every frame, met at the side by the frame of the same number; strong beams across the well at the frames of the skeleton. The knees are inferred', g => { g.step = .6; deckhead(g, a, e, 0, 0, ceil, hole, {mat: 'machSooty', wide: x => side(x, ceil) + .02, clear: x => n === 6 && Math.abs(x - 196.6) < .1 ? [2.55, 5.10] : null /* the ladder from G stands in this one's place: cut for it, inferred */}); });

  part('pipes', 'Feed and ash pipes', 'machLagSooty', `${FIG(44)}: feed checks at the shoulders of each boiler, ash discharge sloping out to the side; ${PLATE('VI')}`, 'sister', 'Sizes and exact runs inferred', g => {
    // Feed lines high on the bunker bulkheads, and a branch to each boiler.
    for (const q of aisles) {
      // Straight, and far enough out to pass a raised watertight door. In room 6 the
      // ladders from G leave less: there the pair goes round the door in a set.
      const f = q.s, wallX = f > 0 ? q.b : q.a, big = feedLine(wallX, f, n, 'hot'), low = feedLine(wallX, f, n, 'cold'), w = big.w;
      for (const [l, {r, mat}] of [[big, FEED.hot], [low, FEED.cold]]) { g.mat(mat); pipe(g, l.points, r, {flanges: 3, seg: r > .06 ? 10 : 8, ends: false, bent: l.bent}); g.mat('machBed'); for (const k of [0, -1]) blank(g, l.points.at(k), [0, k ? 1 : -1, 0], r); }
      big.points.slice(1).forEach((p, i) => { const o = big.points[i]; if (Math.abs(p[1] - o[1]) > .5) dust(g, o, p, .085); });
      // Bars from the plate carry both; beside a door, not across it.
      g.mat('machPlate'); for (const c of carriers(q, big)) carrier(g, [wallX - f * FACE, c.y], [-f, 0], c.off, [{z: FEED.hot.z, r: FEED.hot.r}, {z: FEED.cold.z, r: FEED.cold.r}], {arm: c.arm});
      for (const t of F.filter(t => (t.x > b.x) === (f > 0))) for (const k of [-1, 1]) { const way = wayOf(t, k), front = t.x + f * way.out, y = t.y + f * k * way.pipe, {z, r} = k > 0 ? FEED.hot : FEED.cold, small = k > 0 ? .055 : .035; g.mat('machBed'); const from = saddle(g, [big.at(y), y, z], [0, 1, 0], r, [-f, 0, 0], small), foot = [front, y, z - .20]; joint(g, foot, [0, 0, 1], small); g.mat(k > 0 ? 'machLagSooty' : 'machCopper'); pipe(g, [from, [front, y, z], foot], small, {seg: 8, bend: 1.8}); }
    }
    // The lines of the two bunkers are one: a pipe over the boilers, in the gap to
    // starboard where Plate VI has the feed mains of rooms 1 and 2. In room 1 it comes
    // from the engine room, through bulkhead K.
    {
      const y = n === 6 ? -5.311 : -7.966, ends = aisles.map(q => ({f: q.s, wall: q.s > 0 ? q.b : q.a}));
      // The hot one leaves its line level, over the cold one, and goes down before the
      // boilers: the floor of the uptakes lies over the gap at 6.79, from room 3 forward still lower.
      for (const [what, z, small] of [['hot', 6.20, .07], ['cold', 6.02, .038]]) {
        const {r, z: zl, mat} = FEED[what], level = what === 'hot', tips = ends.map(q => { g.mat('machBed'); const p = saddle(g, [feedLine(q.wall, q.f, n, what).at(y), y, zl], [0, 1, 0], r, level ? [-q.f, 0, 0] : [0, 0, Math.sign(z - zl)], small, {far: .17}); return level ? [p, [p[0] - q.f * .16, y, zl], [p[0] - q.f * .16, y, z]] : [p, [p[0], y, z]]; });
        if (tips.length < 2) { g.mat('machBed'); gland(g, [a + .031, y, z], [1, 0, 0], small); tips.unshift([[a - .03, y, z]]); }
        g.mat(mat); pipe(g, [...tips[0], ...tips[1].toReversed()], small, {seg: 9, bend: 2.46 /* a bend of one diameter */, flanges: 3, ends: false});
      }
    }
    // The ash ejectors: See's, two to a large room, in the recesses that Plates V and VI print. A jet of
    // water from the pumps goes in under the hopper and carries the ash up a pipe to the ship's side
    // over the water. The pipe leaves the recess at once and goes up through the coal of the bunker.
    for (const p of PITS.filter(p => p.room === n)) {
      const {f, q} = p, hand = f * q, turn = f > 0 ? 0 : PI, J = jointsOf({lean: p.lean, jut: p.jut, hand}), of = ([u, v, z]) => [p.x + f * u, p.y + f * v, PLATES + z], start = of(J.out), water = `salt/ash-${n}-${p.side}`;
      g.put('prop/ash-ejector', p.x, p.y, PLATES, turn, {with: {lean: p.lean, jut: p.jut, hand, lid: OPEN}});
      g.put('prop/engine-gauge', ...of([GAUGE[0], hand * GAUGE[1], GAUGE[2]]), turn, {with: {of: 'ejector', says: 'WATER', lo: 0, hi: 200, by: 50, value: 150, R: .06, cock: false}});
      // Its water comes up through the plates from the main of the pumps. Below them it is not drawn.
      g.mat('machBed'); joint(g, p.inlet('flange'), [0, 1, 0], .055); const [bx, by] = p.inlet('bend'); gland(g, [bx, by, PLATES + .004], [0, 0, 1], .055);
      const W = lineOf(water).path, rise = W.findIndex((v, i) => W[i + 1]?.[2] > PLATES); laid(g, water, {a: W[rise].with(2, PLATES), mat: 'machPlate', ends: [0, 0], every: 0});
      // The discharge, as far as the plate through which it leaves.
      g.mat('machBed'); joint(g, start, p.dir, PIPE, {n: 8}); pipe(g, [start, p.out.map((v, k) => v + p.dir[k] * .12)], PIPE, {seg: 12, ends: false}); shoe(g, p.out, p.normal, p.dir, PIPE);
    }
    // Steam for the ash hoist, from the main over the stokehold: straight down inboard of the flat air
    // box, whose end stands beside the main, along under the box, and down to its stop valve. Behind the
    // box there is no room for it, and it went through the air trunks of rooms 3 and 5. The exhaust goes down
    // through the plates to the bilge. Their way is inferred: Fig. 48 shows only the two valves.
    if (hoist) {
      const J = HOIST.joints, [hx, hy] = [hoist.x, hoist.y], of = ([x, y, z]) => [hx + x, hy + y, PLATES + z], s = of(J.steam), e = of(J.exhaust), main = lineOf(`steam/main-stbd-${n}`), M0 = main.line[0], M1 = main.line.at(-1), yh = s[1] + .055 /* inboard of the way of the bag */, R = main.sec.d / 2, tapAt = x => { const i = main.line.findIndex((p, i) => i && (p[0] - x) * (main.line[i - 1][0] - x) <= 0), [A, B] = i > 0 ? [main.line[i - 1], main.line[i]] : [M0, M1], t = (x - A[0]) / (B[0] - A[0]); return {A, B, tap: [0, 1, 2].map(k => mix(A[k], B[k], t))}; };
      // In room 4 the branch of the Turkish bath leaves the main there: this one stands .9 abaft it, clear of
      // its flanges (APART in pipe-nodes.mjs), and comes forward through the plate of the bunker under the main.
      const down = hx + .09 /* clear of the uprights behind it and the bar of the side pulley */, zr = LIP - .24, aft = n === 4 ? lineOf('steam/turkish').path[0][0] - .9 : null, {A, B, tap} = tapAt(aft ?? down), held = faces.filter(k => k.sign > 0).flatMap(k => uprights(k).at); let yd = tap[1]; while (aft && held.some(u => yd > u - .08 && yd < u + .14)) yd += .01; // where its gland finds room between two uprights
      g.mat('machBed'); const from = saddle(g, tap, sub(B, A), R, [0, 0, -1], .024, {far: R + .10}), zq = from[2] - .16; g.mat('machLag'); pipe(g, [from, ...(aft ? [[from[0], from[1], zq], ...(Math.abs(yd - from[1]) > .005 ? [[from[0] + .25, yd, zq]] : []), [down, yd, zq]] : []), [down, yd, zr], [down, yh, zr], [down, yh, s[2]], [s[0], yh, s[2]], [s[0], s[1] + .004, s[2]]], .024, {seg: 9, flanges: 0, bend: 3}); g.mat('machBed'); joint(g, s, [0, 1, 0], .024);
      if (aft) gland(g, [hoist.face + .002, yd, zq], [1, 0, 0], .024);
      // The length under the box is held once a metre, by clips on the plate between the uprights.
      for (let i = 1, m = Math.floor(yd - yh); i <= m; i++) { let y = mix(yd, yh, i / (m + 1)); while (held.some(u => y > u - .06 && y < u + .12)) y += .01; g.mat('machPlate'); clip(g, [hoist.face, y, zr], [1, 0, 0], down - hoist.face, [0, 1, 0], .024, {w: .04}); }
      joint(g, e, [0, 1, 0], .028); g.mat('machPlate'); pipe(g, [[e[0], e[1] - .004, e[2]], [e[0], e[1] - .10, e[2]], [e[0], e[1] - .10, PLATES - .05]], .028, {seg: 9, bend: 2.4}); g.mat('machBed'); collar(g, [e[0], e[1] - .10, PLATES + .001], .028);
    }
  });

  // --- what hangs on the bunker faces and stands before them ---
  part('gear', 'Stokehold fittings', 'machPlate', `${FIG('48, 69, 70')}; ${PLATE('VI')}; ${AQ}`, 'sister', 'The makers’ figures show the instruments. Their places on the bulkheads and the places of tools, barrows and ash are inferred', g => {
    const reach = Math.max(...mine.map(q => Math.abs(q.y))) + 1.4;
    aisles.forEach((q, i) => {
      const f = -q.s, x = q.s > 0 ? q.b - .03 : q.a + .03, t = f > 0 ? 0 : PI, mid = (q.a + q.b) / 2, limit = side(x, 3) - .25, fire = q.s > 0 ? q.a : q.b, y0 = best ? .9 : 0;
      const ash = ashOf(q), here = hoist && q.s < 0 ? [[hoist.y - .42, hoist.y + .75]] : [], W = wall([...fixed(q), ...here]);
      // The telegraph of the stokehold: bolted to the bunker plate between two of
      // its uprights, origin 2.30 over the plates (#1217). The bell is on its left,
      // .45 from the middle; to the right it needs .20.
      const [left, right] = f > 0 ? [.45, .20] : [.20, .45], off = (right - left) / 2, clear = wall([...W.list, ...faces.filter(k => k.sign === f).flatMap(k => uprights(k).at.map(y => [y - .01, y + .07]))]);
      const spot = clear.take((q.s > 0 ? n === 6 ? -3.15 : -1.0 : -1.2) + off, .65, limit), tel = spot === null ? null : spot - off;
      if (tel !== null) { W.list.push([tel - left, tel + right]); g.put('machinery/telegraph-box', x + f * (FACE - .03), tel, PLATES + 2.30, t, {with: {cable: 1.5}}); }
      // Kilroy's indicator: one, near the middle. It shows the furnace that is being fired
      // in this stokehold. The regulators are in the engine room.
      const call = fires.calls[aisles.length > 1 ? i : 0]?.no ?? 1;
      // Forward in room 6 the gear of door D takes the middle: there it hangs beside it, on a bracket.
      const held = n === 6 && q.s > 0, at = held ? 1.30 : wall([...W.list, ...faces.filter(k => k.sign === f).flatMap(k => uprights(k).at.map(y => [y - .01, y + .07]))]).take(0, .29, limit);
      hang(g, [x + f * (FACE - .03), at, PLATES + UP], f, call, {off: held ? .40 : 0, to: ceil});
      // Room 6: a bare place for the watch's tally in chalk.
      const tally = best ? W.take(tel - (q.s > 0 ? 2.0 : -.9), .44, limit) : null;
      const onFloor = []; // lengths of the wall with something standing on the plates
      const rack = W.take(best ? (q.s > 0 ? 7.4 : -6.85) : 3.6, 1.28, limit); if (rack !== null) onFloor.push([rack - .64, rack + .64]) && g.put('machinery/irons', x + f * .03, rack, PLATES, t);
      // The second set to port, clear of the starboard lamps and of the way along the fires.
      if (!best || q.s > 0) { const r2 = W.take(best ? -8.3 : 8.4, 1.28, limit); if (r2 !== null) onFloor.push([r2 - .64, r2 + .64]) && g.put('machinery/irons', x + f * .03, r2, PLATES, t); }
      if (here.length) { onFloor.push(...here); g.put('prop/ash-hoist', hoist.x, hoist.y, PLATES, 0); }
      // Barrows by the coal doors, one of them being filled.
      // Each keeps clear of racks and ejectors: it moves out from its door, or is left away.
      const gauges = g.placed.filter(p => /^prop\/water-gauge/.test(p.kind) && (p.p[0] - x) * f > 0 && (p.p[0] - x) * f - 1.22 < .70 + .60).map(p => [p.p[1] - .35, p.p[1] + .35]); // a gauge glass reaches 1.22 out, a barrow .70: where a man would not have .60 between them, no barrow stands
      const doors = doorsOf(f).map(k => k.port.y), full = [...gauges,...(best ? [[(tel ?? 0) - .1, (tel ?? 0) + .3]] : []), ...ash.map(stand), ...onFloor, ...doors.map(y => [y - .45, y + .45]), ...(best ? [[2.45, 5.1]] : []), ...(n === 6 && q.s > 0 ? [[-2.4, .9]] /* the door and its gear */ : M.throats.filter(w => Math.abs((q.s > 0 ? w.a : w.b) - (q.s > 0 ? q.b : q.a)) < .2).map(w => [w.lo, w.hi]))];
      doors.forEach((y, k) => { const by = y + (k ? 1.4 : -1.5), far = Array.from({length: 90}, (_, i) => by + (k ? 1 : -1) * (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .1).find(c => { const lo = c - (k ? .85 : 1.26), hi = c + (k ? 1.26 : .85); return Math.max(-lo, hi) < limit && full.every(([p, q]) => hi < p || lo > q); }); if (far === undefined) return; full.push([far - 1.26, far + 1.26]); g.put('machinery/barrow', x + f * .50, far, PLATES, (k ? -1 : 1) * PI / 2 + (k ? .1 : -.07)); }); // along the face: the way before the fires stays open
      // Shovels stuck in the heaps or let fall before the fires, clear of the ladders.
      doors.forEach((y, k) => g.at(place(x + f * .95, y + (k ? -.55 : .5), PLATES + .03, f > 0 ? PI + .5 : .4, {tilt: 0}), () => g.put('machinery/shovel', 0, 0, .02, 0)));
      for (let k = 0; k < 4; k++) g.put('machinery/shovel', fire + q.s * (.55 + .35 * rnd(k + n)), -8.4 + k * 5.3 + rnd(k * 3 + n) + y0, PLATES + .004, 1.2 + rnd(k * 5 + n * 3) * .8);
      // Clinker and ash raked out by one door, wetted, with the bucket beside it.
      const ay = ashAt(n, i); // before a boiler, not in the gap between two: men go through there
      // A bar of clinker and ash as the rake leaves it: two crests, with clinker on them.
      g.mat('machAsh'); const cx = fire + q.s * .62; heap(g, cx, ay, PLATES, .50, .60, .21, n + i, {n: 30, m: 9}); heap(g, cx + q.s * .16, ay + .44, PLATES, .40, .46, .14, n + i + 9, {n: 26, m: 7}); heap(g, fire + q.s * .70, ay + .25, PLATES, .9, 1.15, .02, n + i + 3, {n: 64, m: 3});
      for (let k = 0; k < (best ? 14 : 7); k++) { const u = rnd(k * 5 + n + i) * TAU, r = .15 + .75 * rnd(k * 7 + n), px = cx + q.s * .06 + .46 * r * Math.cos(u), py = ay + .15 + .72 * r * Math.sin(u), h = Math.max(0, .19 * (1 - Math.hypot((px - cx) / .50, (py - ay) / .60) ** 1.35), .12 * (1 - Math.hypot((px - cx - q.s * .16) / .40, (py - ay - .44) / .46) ** 1.35)); g.put(`machinery/clinker-${k % 2}`, px, py, PLATES + h + .012, k * 1.3, {scale: Array(3).fill(.6 + .8 * rnd(k + 3))}); }
      // Slack trodden along the way before the fires and out from the coal doors.
      if (n > 1) { g.mat('machSlack'); for (let k = 0; k < (best ? 9 : 5); k++) { const y = (k + .5) / (best ? 9 : 5) * 2 * reach - reach + 1.1 * (rnd(k * 3 + n) - .5); if (Math.abs(y - ay) < 1.2) continue; heap(g, mix(fire, x, .42 + .30 * rnd(k + n * 3)), y, PLATES, .26 + .30 * rnd(k * 2 + 1), .5 + .7 * rnd(k * 5 + n), .012, k * 7 + n, {n: 44, m: 2}); } }
      g.put('machinery/bucket', fire + q.s * .45, ay + 1.15, PLATES); if (best) { g.put('machinery/bucket', x + f * .3, (tel ?? 0) + .1, PLATES, 2); g.put('machinery/oil-can', x + f * .16, (tally ?? 0) + .1, PLATES, 1); }
      // The watch keeps its count in chalk on the bunker face.
      if (best) { g.mat('machChalk'); g.at(place(x - f * .005, tally ?? 0, 0, t), () => { write(g, '||||  ||||  ||', 0, 3.25, .10, .004, {weight: .08, shake: .1}); write(g, '8 PM', .05, 3.05, .09, .004, {weight: .09, shake: .08}); }); }
      // A lamp on a loose lead, hung up by the ladders where men come down.
      if (best) { const hx = mid + f * .35, hy = q.s > 0 ? 1.5 : 6.0; /* clear of the door forward */ g.mat('machGloss'); g.tube([[x, hy + .7, 5.45], [x + f * .3, hy + .5, 5.1], [hx, hy + .1, 5.0], [hx, hy, 4.75], [hx, hy, 4.55]], .006, 5); g.put('machinery/hand-lamp', hx, hy, 4.56); g.lamp([hx, hy, 4.32], [.16, .118, .072], 3, .05); }
    });
  });

  part('lamps', 'Lamps', 'machPlate', `${AQ}: lamps in cages under brackets and over the aisle`, 'similar', 'Electric lamps are recorded; their places are not. Aquitania, John Brown, 1914', g => {
    for (const q of aisles) {
      const f = -q.s, x = q.s > 0 ? q.b - FACE : q.a + FACE, t = f > 0 ? 0 : PI, w = side(x, 5) - .9;
      // Seven to a stokehold, as the electrician has wired them (runs/electrical-lamps.json).
      // Fewer leave whole boilers in the dark. In room 6 one makes way for the ladders from G.
      for (const y of n === 6 && q.s > 0 ? LAMPS.map(y => y === 3.9 ? 5.4 : y) : LAMPS) if (Math.abs(y) < w) bracket(g, x, y, 5.35, t, 3.4);
    }
    // Between and under the shells.
    const row = [...mine].sort((p, q) => p.y - q.y), [outer, inner, high] = OVER[n];
    for (let i = 1; i < row.length; i++) {
      const y = (row[i].y + row[i - 1].y) / 2, apart = row[i].y - row[i - 1].y, mid = Math.abs(y) < 1;
      // In room 6 nothing is over the middle but the open casing: there it hangs further forward, from the casing.
      // In room 1 clear of the air trunk that crosses it.
      // In room 6 to port under the trunk, which passes inboard of the ladder there.
      lamp(g, n === 1 ? 106.6 : mid ? 194.3 : b.x + .8, n === 1 && Math.abs(y) < 4 ? Math.sign(y) * 3.2 : n === 6 && y > 5 ? 4.80 : y, mid ? 11.865 : from(Math.abs(y) > 5 ? outer : inner, y), n === 1 ? 8.1 : 9.3);
      for (const x of n === 1 ? [b.x] : [b.a + 1.2, b.b - 1.2]) between(g, x, y, 5.0, apart, AXIS, R + LAG); // over the head of a man who goes through there
    }
    // Behind the single-ended boilers, by the engine-room bulkhead.
    if (n === 1) for (const y of [-7.9, -2.0, 2.0, 7.9]) lamp(g, a + .55, y, ceil, 6.6, {power: .25}); // half a metre from a white wall
    // High lights among the uptakes, under the deck above.
    for (const y of [-6.6, 6.6]) for (const h of hole) lamp(g, n === 1 ? 106.6 : (b.a + b.b) / 2, y * (n === 6 ? .75 : 1), from(high, y), from(high, y) - .8);
  }, 'Aquitania');
}
