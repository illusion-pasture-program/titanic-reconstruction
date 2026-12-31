// The goods lifts, drawn from LIFTS in ways-plan.mjs: shaft and landings here; machine, ropes, car, weight, guides
// and controller are one object that works, props/hoist-*.mjs (page: crew/props/hoist.md). The machines, weights
// and guides of the passenger lifts are set down here too; their shafts and cars belong to the staircases.
// Form: H1528 (The Shipbuilder 1911, Fig. 131), Olympic's stores lift by Waygood: a sheet-iron shaft bolted
// up, a collapsible gate, the plate HOIST, three push buttons.
import {place} from './core.mjs';
import {deckZ, headAt, UNDER} from './plan.mjs';
import {LIFTS, liftAt} from './ways-plan.mjs';
import {lift} from './hoist/numbers.mjs';
import {liftFeeds} from './hoist/feeds.mjs';
import {bar} from './rooms/machinery-kit.mjs';
import {rivet} from './bare-kit.mjs';
import {words} from './houses.mjs';

const WHITE = 'steelWhite', IRON = 'machPlate', BRASS = 'store/brass-dull', PI = Math.PI;
const FACE = {'+x': [1, 0], '-x': [-1, 0], '+y': [0, 1], '-y': [0, -1]};

// Collapsible gate in the plane x = 0, from y = 0 to `wide`, drawn together to `shut` of its breadth.
function lattice(g, wide, high, shut = 1, mat = WHITE) {
  const n = Math.max(3, Math.round(wide / .105)), p = wide * shut / n; g.mat(mat); g.step = 9;
  for (let i = 0; i <= n; i++) g.box([-.006, i * p - .011, .03], [.006, i * p + .011, high - .02]);
  const rows = Math.max(1, Math.round(high / .5)), h = (high - .12) / rows;
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) for (const [a, b] of [[0, 1], [1, 0]]) bar(g, [a ? .010 : -.010, i * p, .06 + (r + (a ? .92 : .08)) * h], [a ? .010 : -.010, (i + 1) * p, .06 + (r + (b ? .92 : .08)) * h], .0055, 4, {step: 9, caps: false});
  g.mat(BRASS); g.box([.012, shut * wide - .02, high * .48], [.035, shut * wide + .004, high * .48 + .14], {bevel: .004});
}
// Door side of a landing. Local +x points away from the shaft, y along it, z from the foot of the opening.
function landing(g, L, {hatch, open, deep}) {
  const w = L.gate / 2, h = L.high, t = .055; g.mat(WHITE); g.step = .5;
  for (const f of [-1, 1]) g.box([-.008, Math.min(f * w, f * (w + t)), hatch ? -t : 0], [.022, Math.max(f * w, f * (w + t)), h + t], {bevel: .004}); g.box([-.008, -w, h], [.022, w, h + t], {bevel: .004});
  if (hatch) g.box([-.008, -w - t, -.035], [.12, w + t, 0], {bevel: .006});
  // From the shaft to the outer wall, where there is one.
  if (deep > .02) { for (const f of [-1, 1]) g.quad([-deep, f * w, 0], f > 0 ? [deep, 0, 0] : [0, 0, h], f > 0 ? [0, 0, h] : [deep, 0, 0], {back: true}); g.quad([-deep, -w, h], [deep, 0, 0], [0, 2 * w, 0], {back: true}); }
  g.mat(IRON); g.box([-deep - .02, -w, -.02], [.0, w, .004], {step: .4});
  if (hatch) { // a shutter in two leaves that slide up and down
    const z = open ? h * .94 : 0; g.mat(IRON); g.box([-.030 - deep, -w - .01, z], [-.022 - deep, w + .01, z + h * .52]); g.box([-.044 - deep, -w - .01, open ? h * .94 : h * .49], [-.036 - deep, w + .01, open ? h * 1.44 : h]); g.mat(BRASS); g.box([-.022 - deep, -.05, z + .03], [-.004 - deep, .05, z + .045], {bevel: .003});
  } else g.at(place(-.045 - deep, -w, 0), () => lattice(g, 2 * w, h - .02, open ? .52 : 1));
  // HOIST over it, buttons to the right of it as one looks at it.
  g.mat(BRASS); g.at(place(.0, 0, h + t + .09), () => { g.box([0, -.075, -.024], [.008, .075, .024], {bevel: .004}); g.mat('black'); words(g, 'HOIST', (u, v) => [[.0086, u, v - .011], [1, 0, 0]], .022); });
  // At a gate the size of the button plate is read in H1528: .123 by .263, its middle 1.31 over the deck.
  const B = hatch ? [w + t + .13, h * .45, .036, .10, .055, 1] : [w + t + .085, 1.31, .0615, .1315, .070, 1.5]; g.at(place(.0, B[0], B[1]), () => { g.mat(BRASS); g.box([0, -B[2], -B[3]], [.010, B[2], B[3]], {bevel: .005}); for (const k of [-1, 0, 1]) g.at(place(.010, 0, k * B[4], 0, {tilt: PI / 2}), () => { g.mat(BRASS); g.turn([[.018 * B[5], 0], [.018 * B[5], .006], [.013 * B[5], .008]], 14); g.mat('black'); g.turn([[.012 * B[5], .005], [.012 * B[5], .010], [.008 * B[5], .013], [0, .013]], 12); }); });
}

function one(s, L) {
  const root = 'ways/lift-' + L.id, [a, lo, b, hi] = L.box, mx = (a + b) / 2, my = (lo + hi) / 2, how = {evidence: L.evidence, status: L.status, ...L.id !== 'officers' && L.id !== 'engineers' && {ship: 'Olympic', status: 'sister'}};
  const zRest = deckZ(L.rest, mx) + L.sill, at = liftAt(L, deckZ, zRest), last = L.decks.at(-1), roof = L.top ? deckZ(last, mx) + L.top : headAt(last, mx), hatch = L.sill > 0;
  s.part({id: root, name: L.name, parent: 'ways', region: 'inner-ways-lift-' + L.id, material: WHITE, ...how, note: L.note + `. Travel ${(at.high - at.low).toFixed(2)} m, ${L.cwt} cwt. Form after H1528.`});
  s.part({id: root + '/shaft', name: 'Shaft and landings', parent: root, material: WHITE, ...how, note: 'Plates bolted up, as in H1528.'}, g => {
    for (const [i, d] of L.decks.entries()) {
      const zf = deckZ(d, mx), z0 = i ? zf + .001 : at.floor, z1 = i + 1 < L.decks.length ? deckZ(L.decks[i + 1], mx) - UNDER : roof, stop = L.stops[d], S = L.gate / 2;
      const ring = [['-y', [a, lo], [b, lo]], ['+x', [b, lo], [b, hi]], ['+y', [b, hi], [a, hi]], ['-x', [a, hi], [a, lo]]];
      for (const [f, p, q] of ring) {
        // On orlop and G the bulkhead goes round the stores lift, on E along its forward side; the plan has walls round the mail lift.
        if (L.walled || L.id === 'stores' && (['orlop', 'G'].includes(d) && f !== '-x' || d === 'E' && f === '+x')) continue;
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]), holes = f === stop ? [{a: len / 2 - S, b: len / 2 + S, lo: zf + L.sill - z0, hi: zf + L.sill + L.high - z0}] : [];
        // Slot for the ropes to the gear beside the shaft, and for the pulley over the weight, which reaches in.
        if (L.machine === 'beside' && d === L.deck && f === '+y') { const C = at.wheels[2]; holes.push({a: len / 2 - .13, b: len / 2 + .13, lo: C.z - C.r - .06 - z0, hi: Math.min(z1, C.z + C.r + .06) - z0}); }
        const [n0, n1] = FACE[f], T = .008, pp = [p[0] + n0 * T, p[1] + n1 * T], qq = [q[0] + n0 * T, q[1] + n1 * T]; g.mat(WHITE); g.panel(pp, qq, z0, z1, {openings: holes, thickness: .008, inside: IRON, step: .8});
        // H1528: the front on D is broader than the shaft, .71 to either side of the opening's middle, turned back
        // at its outboard edge, with a second plate lapped over its head and bolted in pairs. No bolts beside the gate.
        if (L.id === 'stores' && d === 'D' && f === '+x') {
          const X = b + .008, m = my - .02, ys = [m - .71, m + .71]; for (const [y0, y1] of [[ys[0], lo - .001], [hi + .001, ys[1]]]) g.box([X, y0, z0], [X + .008, y1, z1], {step: .6}); g.box([X - .05, ys[1] - .008, z0], [X, ys[1], z1], {step: .6}); g.box([X - .05, ys[0], z0], [X, ys[0] + .008, z1], {step: .6});
          g.box([X + .008, ys[0], zf + 1.99], [X + .016, ys[1] - .09, z1], {step: .6}); for (const [y, h] of [[-.52, 2.23], [-.476, 2.21], [-.476, 2.10], [-.434, 2.08], [-.434, 2.02], [.44, 2.03], [.44, 2.45], [-.476, 2.60]]) rivet(g, [X + .016, m + y, zf + h], [1, 0, 0], .015, 7);
          continue;
        }
        // Bolt heads down the corners and along the head.
        for (const t of [.05, len - .05]) for (let z = z0 + .15; z < z1 - .05; z += .42) rivet(g, [pp[0] + (qq[0] - pp[0]) * t / len, pp[1] + (qq[1] - pp[1]) * t / len, z], [n0, n1, 0], .011, 6);
      }
      if (stop) {
        const [n0, n1] = FACE[stop], turn = Math.atan2(n1, n0), edge = stop === '+x' ? b : stop === '-x' ? a : stop === '+y' ? hi : lo, wall = L.walled ? 201.402 : L.id === 'officers' ? (d === 'D' ? -3.195 : -3.135) : L.id === 'stores' && stop === '-x' ? 65.09 : L.id === 'stores' ? edge + .017 : edge + (n0 + n1) * .009, deep = Math.max(0, Math.abs(wall - edge));
        g.at(place(n0 ? wall : mx, n0 ? my : wall, zf + L.sill, turn), () => landing(g, L, {hatch, open: d === L.rest, deep: deep > .02 ? deep : 0}));
        if (L.id === 'stores' && stop === '-x') { g.mat(IRON); g.box([64.98, my - S - .1, zf - .03], [a + .01, my + S + .1, zf + .002], {step: .4}); }
      }
    }
    // Bottom, with buffers where there is a pit; top.
    g.mat(IRON); if (L.pit > .1) { g.box([a - .06, lo, at.floor - .01], [b, hi, at.floor]); for (const x of [mx - .25, mx + .25]) g.at(place(x, at.c, at.floor), () => { g.turn([[.05, 0], [.05, .02], [.03, .03]], 12); for (let k = 0; k < 5; k++) g.turn([[.030, .03 + k * .028], [.044, .044 + k * .028], [.030, .058 + k * .028]], 12); g.turn([[.045, .17], [.045, .19], [0, .19]], 12); }); }
    if (L.top && !L.walled) g.box([a - .008, lo - .008, roof - .006], [b + .008, hi + .008, roof]);
  });
  machine(s, root, L.id, L.id === 'stores' ? 'hoist-stores' : 'hoist-service', how);
}
// Machine, ropes, car, weight and guides: one object, because they move by one train.
function machine(s, parent, id, prop, how) {
  const q = lift(id), beside = q.kind === 'sheave' && q.beside; s.part({id: parent + '/machine', name: q.kind === 'drum' ? 'Winding drum, ropes, weight and guides' : 'Winding machine, ropes, car, weight and guides', parent, material: WHITE, ...how, ...!beside && q.kind === 'sheave' && {status: 'inferred'},
    note: `Worm ${q.ratio} to 1, motor of ${q.m.rpm} turns, ${q.fpm.toFixed(0)} ft a minute over ${q.travel.toFixed(2)} m. What is seen, printed and inferred: crew/props/hoist.md.`}, g => g.put('prop/' + prop, ...q.place, {with: {lift: id}}));
}
// The passenger lifts: three abreast in the forward stairs, their gear on the boat deck; the second-class one with its gear in the house on the roof.
function passengers(s) {
  for (const [root, name, ids] of [['ways/lift-first', 'First-class lifts: gear', ['first-0', 'first-1', 'first-2']], ['ways/lift-second', 'Second-class lift: gear', ['second']]]) {
    const how = {evidence: lift(ids[0]).evidence + '; Waygood’s advertisement in the same number', status: 'maker', ship: 'Olympic'};
    s.part({id: root, name, parent: 'ways', region: 'inner-ways-lift-' + root.split('-')[1], material: WHITE, ...how, note: 'Shafts, fronts and cars belong to the staircases (rooms/stairs-lifts.mjs, second-stairs.mjs): the cars there stand still.'});
    for (const id of ids) { const own = root + '/' + id; s.part({id: own, name: lift(id).label, parent: root, material: WHITE, ...how}); machine(s, own, id, 'hoist-passenger', how); }
  }
  liftFeeds(s); // their current: boxes on A and the last cables, from the list
}

export function goodsLifts(s) { for (const L of LIFTS) one(s, L); passengers(s); }
