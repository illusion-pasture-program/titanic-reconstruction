// Swimming bath, F deck.
//
// st0280 shows Titanic's bath empty, looking forward. The Shipbuilder's Fig. 88
// draws Olympic's, looking aft. The tank is level; its coping follows the deck.
import {roomOf, plan, deckZ, SHOOTS} from '../plan.mjs';
import {lineOf} from '../networks.mjs';
import {door} from '../fittings.mjs';
import {between as frames, beamAt, frameFacing, CHANNEL} from '../steel.mjs';
import {toe} from '../structure/list.mjs';
import {KNEE} from '../structure/side.mjs';
import {drawKnee, kneeHeads} from '../lights-inside.mjs';
import {place, mix, range, TAU, inRoom, walls, outline, onto, slab, wallFace, sideLight, floorIn, ceilIn, rail, bar, between, field, drum, rod, lie, along, plate, onWall, dense} from './baths-lib.mjs';

const ID = 'f-swimming', T = plan.baths.pool, PHOTO = 'st0280, Titanic', FIG = 'The Shipbuilder 1911, Fig. 88, Olympic';
// C: underside of the deck overhead. The water stands .38 under the plan's line.
const C = roomOf(ID).height - .05, BACK = -5.636, FRONT = -7.172, X0 = 169.338, X1 = 183.794, WATER = T.line - .381;
// The steel is the ship's: a beam at every frame of the room, and the five
// pillars of the photographs at every second one, 49 to 57 forward.
const BEAMS = frames(X0 + .1, X1 - .1), PILLARS = frames(173, 181.5).filter((f, i) => i % 2 === 0).map(f => f.x), LINE = T.hi + .211, OUT = T.lo - .211;
// Girder under the beams: a T, its table against them and its web down. Read on H1550; its
// depth is the list's, .114 with the table. It was .152 here alone.
const LOW = C - CHANNEL.deep, WEB = .102, FOOT = LOW - WEB;
// Bulkhead E: its stiffeners stand on multiples of one pitch from the middle line, and six
// inches deep. The sixteenth multiple is the lap of two plates; the seventeenth is the
// inboard plate of the coal shoot (ship/coaling.mjs), drawn by trades/coal-shoots.mjs.
export const PITCH = .7588, STIFF = [11, 12, 13, 14, 15], LAP = 16, STAND = .152, SHOOT = SHOOTS.find(s => s.side < 0 && Math.abs(s.x - 183.338) < .3);
export const CLOCK = {y: -12.52, z: 1.92, r: .205};
export const poolRooms =[ID, 'f-bath-unlabelled-cubicle-swimming-01', 'f-bath-unlabelled-cubicle-swimming-02', ...range(1, 13, 12).map(i => 'f-bath-dressing-box-' + String(i).padStart(2, '0'))];
const F = x => roomOf(ID).floor(x);

export const poolViews = () => {
  const v = (name, e, t, fov) => ({name, group: 'E, F and G decks', eye: [e[0], e[1], F(e[0]) + e[2]], target: [t[0], t[1], F(t[0]) + t[2]], fov});
  return {
    'pool': v('Swimming bath, looking forward (st0280)', [171.3, -10.15, 1.62], [183.0, -10.75, .35], 58),
    'pool-aft': v('Swimming bath, looking aft (Fig. 88)', [182.9, -9.2, 1.75], [170, -11.0, .35], 60),
    'pool-boxes': v('Swimming bath, dressing boxes', [180.5, -13.1, 1.6], [174.5, -7.2, .9], 62),
  };
};

export function pool(s) {
  const ring = [[X0, -14.014], [172.952, -13.983], [176.566, -13.963], [180.18, -13.904], [X1, -13.798], [X1, FRONT], [X0, FRONT]];
  const part = (id, name, material, evidence, status, note, draw, parent = 'baths/pool', net) => s.part({id: 'baths/pool/' + id, name, parent, material, evidence, status, note, ...(status === 'sister' ? {ship: 'Olympic'} : {}), ...(net ? {net} : {})}, g => { g.step = .35; draw(g); });
  // Bare plating at the ship's side: .07 in from her form, clear of the inner strakes.
  // Walls are found by where they stand: a partition that gives way to a side light puts one
  // more corner into the ring, and their numbers shift.
  const ws = walls(ID, {shell: .07}), across = x => ws.filter(w => Math.abs(w.p[0] - x) < .2 && Math.abs(w.q[0] - x) < .2).sort((a, b) => b.L - a.L)[0], FORE = across(X1), AFTER = across(X0), INNER = ws.find(w => w.p[1] > -8 && w.q[1] > -8);
  const outer = [...ws.filter(w => w.kind === 'shell').map(w => w.p), FORE.p], floorRing = [...outline(ws).filter(p => p[1] < -8), [X1 - .05, BACK - .05], [X0 + .05, BACK - .05]];
  const room = (g, draw) => inRoom(g, ID, draw);
  s.part({id: 'baths/pool', name: 'Swimming bath', parent: 'baths', material: 'white', evidence: PHOTO + '; The Shipbuilder 1911, Plate V, class of 1911, for its outline', status: 'photograph'});
  const hole = [T.a, T.lo, T.b, T.hi];

  // --- the hull side, bulkheads and deck overhead --------------------------------
  part('deck', 'Walk round the bath', 'bathsWalk', PHOTO, 'photograph', 'Covering dark and mottled in the photograph. Kind and hue inferred.', g => room(g, () => {
    floorIn(g, floorRing, {holes: [hole, ...SHOOT ? SHOOT.cuts.map(c => [c.a, c.lo, c.b, c.hi]) : []], uv: ([x, y]) => [x, y]});
  }));
  kneeHeads(s);
  part('ceiling', 'Deck beams overhead', 'white', PHOTO, 'photograph', 'Ten-inch channels, one on every frame from 45 to 59 forward, on a T girder over the pillars. Section of the girder, its plates between the beams and the lugs with four bolts are read on H1550, Olympic. Pipes simplified.', g => room(g, () => {
    ceilIn(g, floorRing, C);
    const bolt = (x, y, z, e) => g.at({X: [0, e, 0], Y: [0, 0, 1], Z: [e, 0, 0], o: [x, y, z], flip: false}, () => g.turn([[.017, 0], [.017, .010], [.010, .014], [0, .014]], 6));
    for (const {x} of BEAMS) {
      const j = Math.max(1, outer.findIndex(q => x <= q[0])), [p, q] = [outer[j - 1], outer[j]], y0 = mix(p[1], q[1], (x - p[0]) / (q[0] - p[0])) + .004;
      beamAt(g, x, [y0, BACK - .06], C, CHANNEL, {step: .35});
      // Lugs that hold it to the girder, on the open side of the channel.
      for (const e of [-1, 1]) { const [a, b] = [LINE + e * .010, LINE + e * .17].sort((p, q) => p - q); g.box([x + .011, a, LOW + .012], [x + .023, b, LOW + .13], {step: .4}); for (const y of [LINE + e * .055, LINE + e * .125]) for (const z of [LOW + .042, LOW + .10]) bolt(x + .023, y, z, 1); }
      // Frame up the ship's side and the rounded knee that ties it to the beam.
      // At frame 59 the coal shoot is riveted to it and stands before it.
      if (SHOOT && Math.abs(x - SHOOT.a) < .02) continue;
      // Both are the list's (structure/side.mjs, read on H1550): a channel 10 in deep, its inner
      // edge plumb here as the wall is, and a plate with a hollow edge that bears no bar.
      const e = -toe(x, F(x) + 1.5) + CHANNEL.deep, k = frameFacing(x), c = x + k * (KNEE.thick + .001), t = k * CHANNEL.thick, f = c + k * CHANNEL.flange, lo = (p, q) => [Math.min(p, q), Math.max(p, q)];
      const [w0, w1] = lo(c, c + t), [f0, f1] = lo(c + t, f); g.box([w0, y0, 0], [w1, e, C - .004], {step: .4, skip: '-z+z'}); g.box([f0, e - CHANNEL.thick, 0], [f1, e, C - .004], {step: .4, skip: '-z+z'});
      drawKnee(g, {x, side: -1, d: 'F', top: C - .004, edge: () => -e, out: () => -y0});
    }
    // Girder on the line of pillars: plates between the beams, with round holes at
    // their after ends, and the T below on which every beam rests.
    g.box([X0 + .06, LINE - .13, LOW - .012], [X1 - .06, LINE + .13, LOW], {step: .35}); g.box([X0 + .06, LINE - .006, FOOT], [X1 - .06, LINE + .006, LOW - .012], {step: .35, skip: '+z'});
    const ends = [X0 + .06, ...BEAMS.map(f => f.x), X1 - .06];
    for (let i = 1; i < ends.length; i++) { const a = ends[i - 1] + (i > 1 ? .024 : 0), b = ends[i]; g.mat('white'); g.box([a, LINE - .005, LOW], [b, LINE + .005, C], {step: .35, skip: '+z-z'}); if (b - a > .5) for (const e of [-1, 1]) for (const [u, v] of [[.16, .15], [.27, .19]]) { g.mat('dark'); g.at(outward(a + u, LINE + e * .0055, LOW + v, e), () => g.turn([[.026, 0], [0, 0]], 16)); } }
    g.mat('white');
  }));
  part('walls', 'Bulkheads and ship’s side', 'white', PHOTO + '; ' + FIG, 'photograph', 'Forward bulkhead from st0279 and H1550, both solved for their cameras: the stiffeners stand on the pitch of bulkhead E, 29 7/8 in, within .12 in both ships. After one from the drawing.', g => room(g, () => {
    ws.forEach(w => { if (w === INNER) return; onto(g, w, () => { wallFace(g, w, 0, C); for (const o of w.ports) sideLight(g, o); }); });
    // Forward bulkhead, bare steel: five stiffeners, the lap of two plates, three rows of
    // rivets near its foot. What was drawn here as a dark door with a round light is bare
    // plating in the shadow of the coal shoot, and a clock that hangs on it.
    const f = FORE; onto(g, f, () => {
      // s runs from the ship's side inboard.
      const at = y => Math.abs(f.p[1]) - Math.abs(y), stud = (x, z, y = 0) => g.at(lie(x, y, z), () => g.turn([[0, -.007], [.009, -.005], [.012, 0]], 6));
      for (const k of STIFF) {
        const x = at(k * PITCH); g.box([x - .008, 0, .02], [x + .076, .010, C - .02], {skip: '-y', step: .4});
        g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [x + .006, 0, 0], flip: false}, () => plate(g, [[0, .02], [STAND, .26], [STAND, C - .30], [0, C - .06]], 0, .012)); g.box([x - .016, STAND - .02, .27], [x + .012, STAND, C - .31], {bevel: .006, step: .4});
        for (let z = .10; z < C - .1; z += .12) stud(x + .045, z, .010);
      }
      const lap = at(LAP * PITCH); g.box([lap - .05, 0, 0], [lap + .05, .012, C], {skip: '-y', step: .4}); for (let z = .06; z < C - .05; z += .09) stud(lap, z, .012);
      const clear = [lap, ...STIFF.map(k => at(k * PITCH) + .03)]; for (const z of [.29, .41, .75]) for (let x = at(12.80); x < f.L - .1; x += .09) if (clear.every(c => Math.abs(x - c) > .07)) stud(x, z);
    });
    // After bulkhead: painted panels.
    const a = AFTER; onto(g, a, () => { const d = a.holes[0]; for (const [p, q] of between(a.L, [{a: d.a - .08, b: d.b + .08}])) { const n = Math.max(1, Math.round((q - p) / .72)); for (let i = 0; i < n; i++) { field(g, mix(p, q, i / n) + .04, .2, mix(p, q, (i + 1) / n) - .04, 1.0); field(g, mix(p, q, i / n) + .04, 1.1, mix(p, q, (i + 1) / n) - .04, C - .32); } rail(g, p, q, 0, [[.02, 0], [.02, .12], [0, .14]]); }
      g.at(place((d.a + d.b) / 2, 0, 0, Math.PI), () => door(g, d.b - d.a - .06, d.hi - .04, {wood: 'white'})); g.mat('white'); g.mould([[.07, 0], [.06, .02], [0, .02], [0, 0]], [[d.a, 0, 0], [d.a, 0, d.hi], [d.b, 0, d.hi], [d.b, 0, 0]], {up: [0, 1, 0], step: .5}); });
  }));

  part('clock', 'Clock on the forward bulkhead', 'dark', 'st0279 and st0280, Titanic; another place on Olympic (ms-04, 1911)', 'photograph', 'Place within .1 and size, .41 over the ring, from st0279. Seen there: a dark ring, a lug over it, a knob under it, a pane that mirrors the room. That it is a clock is likely, not certain: Olympic has a round clock-like thing on this bulkhead too, two bays further in, and it is absent from H1550. A light through a watertight bulkhead would be in her first pictures as well. Dial and hands inferred.', g => room(g, () => onto(g, FORE, () => {
    const {z, r} = CLOCK, x = Math.abs(FORE.p[1]) - Math.abs(CLOCK.y), on = (y, draw) => g.at(lie(x, y, z), draw);
    on(0, () => g.turn([[r - .012, 0], [r, -.010], [r, -.050], [r - .014, -.066], [r - .034, -.066], [r - .044, -.052]], 40));
    g.mat('store/enamel-white'); on(0, () => g.turn([[r - .040, -.040], [0, -.040]], 32));
    g.mat('dark'); for (let k = 0; k < 12; k++) { const a = k * TAU / 12, u = Math.sin(a), v = Math.cos(a), l = k % 3 ? .018 : .030; rod(g, [x + u * (r - .055), .042, z + v * (r - .055)], [x + u * (r - .055 - l), .042, z + v * (r - .055 - l)], k % 3 ? .0025 : .004, 6); }
    if (g.props) g.put('prop/clock-hands', x, .0465, z, Math.PI / 2, {with: {r: .150}});
    g.box([x - .020, 0, z + r - .01], [x + .020, .045, z + r + .045], {bevel: .008}); g.at(lie(x, .035, z - r - .018), () => g.turn([[.012, .03], [.012, 0], [.024, -.006], [.024, -.022], [.014, -.030], [0, -.030]], 14));
    g.mat('store/glass-clear'); on(0, () => g.turn([[r - .040, -.056], [0, -.058]], 32));
  })));

  // --- the tank, level in the ship ---------------------------------------------------
  const inner = [[[T.a, T.lo], [T.b, T.lo]], [[T.b, T.lo], [T.b, T.hi]], [[T.b, T.hi], [T.a, T.hi]], [[T.a, T.hi], [T.a, T.lo]]];
  // Draw each side as a wall seen from the tank; z is height in the ship.
  const sides = (g, draw) => inner.forEach(([p, q], i) => g.at(onWall(p, q, 0, 0), () => draw(Math.hypot(q[0] - p[0], q[1] - p[1]), s => F(mix(p[0], q[0], s / Math.hypot(q[0] - p[0], q[1] - p[1]))), i)));
  const strip = (g, L, lo, hi, y) => g.fill([[0, lo(0)], [L, lo(L)], [L, hi(L)], [0, hi(0)]], ([u, v]) => [u, y, v], {flip: true, step: .35});
  part('tank', 'Tiled tank', 'bathsPoolTile', PHOTO + '; length and width from the plan, “30 ft long and 14 ft wide”', 'photograph', 'The photograph gives white tiles in bond, a dark coping and a dark ledge near five feet.', g => sides(g, (L, top) => {
    g.mat('bathsPoolTile'); strip(g, L, () => WATER, s => top(s) - .24, 0);
    g.mat('bathsPoolBand'); strip(g, L, s => top(s) - .24, s => top(s) + .035, .004);
    g.mat('bathsUnder'); strip(g, L, () => T.bottom, () => WATER, 0);
    g.mat('bathsUnderBand'); strip(g, L, () => T.bottom, () => T.bottom + .06, .003);
    // Ledge with a gutter, level with the water.
    g.mat('bathsPoolBand'); bar(g, [[.062, .001], [.066, .010], [.062, .028], [.050, .045], [.030, .055], [.0, .060]].map(([o, u]) => [o, u + WATER]), [L, 0, 0], [0, 0, 0], {step: .4});
  }));
  part('tank-floor', 'Floor of the tank with dark lines', 'bathsUnder', PHOTO, 'photograph', 'Drawn as it would look through clear water. Slope not known.', g => {
    g.fill([[T.a, T.lo], [T.b, T.lo], [T.b, T.hi], [T.a, T.hi]], ([x, y]) => [x, y, T.bottom], {uv: ([x, y]) => [x, y]});
    g.mat('bathsUnderBand'); for (const y of [.18, .39, .61, .83].map(t => mix(T.lo, T.hi, t))) g.fill([[T.a, y - .037], [T.b, y - .037], [T.b, y + .037], [T.a, y + .037]], ([a, b]) => [a, b, T.bottom + .003], {step: .5});
  }, 'baths/pool/tank');
  part('coping', 'Coping', 'bathsPoolBand', PHOTO, 'photograph', 'Blue-green inferred.', g => room(g, () => {
    const w = .15, e = .035, o = [[T.a, T.lo], [T.b, T.lo], [T.b, T.hi], [T.a, T.hi]], O = [[T.a - w, T.lo - w], [T.b + w, T.lo - w], [T.b + w, T.hi + w], [T.a - w, T.hi + w]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = 24, run = (R, z) => range(0, 1, n).map(t => [mix(R[i][0], R[j][0], t), mix(R[i][1], R[j][1], t), z]); g.loft([run(O, 0), run(O.map((p, k) => [mix(p[0], o[k][0], .05), mix(p[1], o[k][1], .05)]), e), run(o, e)], {creaseRow: [1], uv: (r, k) => [k / n * Math.hypot(O[j][0] - O[i][0], O[j][1] - O[i][1]), r * .075]}); }
  }), 'baths/pool/tank');
  part('water', 'Sea water', 'bathsWater', PHOTO + '; ' + FIG, 'inferred', `Filled to the ledge, ${WATER.toFixed(2)} m above the keel. The plan's own guess is ${T.line.toFixed(2)}. The photograph shows the bath empty and the drawing shows the water well below the coping.`, g => g.fill([[T.a + .002, T.lo + .002], [T.b - .002, T.lo + .002], [T.b - .002, T.hi - .002], [T.a + .002, T.hi - .002]], ([x, y]) => [x, y, WATER], {step: .3}), 'baths/pool/tank');
  part('depth-board', 'Depth board', 'bathsBoards', PHOTO, 'photograph', 'Figures from one to six feet. Place read on st0279, 1.25 from the inner corner, good to .1.', g => { const y = -9.80, h = 7.35 * .3048; g.at(onWall([T.b, T.lo], [T.b, T.hi], 0, 0), () => { const s = y - T.lo; g.box([s - .07, .001, T.bottom + .02], [s + .07, .018, T.bottom + h], {skip: '+y-y'}); g.fill([[s - .07, T.bottom + .02], [s + .07, T.bottom + .02], [s + .07, T.bottom + h], [s - .07, T.bottom + h]], ([u, v]) => [u, .018, v], {flip: true, step: .3, uv: ([u, v]) => [.99 - (u - s + .07) / .14 * .48, (v - T.bottom) / h * .5]}); }); }, 'baths/pool/tank');
  part('steps', 'Steps into the bath', 'mahoganyDark', PHOTO + '; ' + FIG, 'photograph', 'Closed flight at the forward outer corner: treads, their steps and the pipe for the hand measured on H1550, Olympic, and the same dark flight on st0279. The ladder at the after outer corner is from the drawing alone, sizes inferred. No photograph shows a hoop over either.', g => {
    // Forward: a closed flight against the outer wall. Read on H1550: eight treads, the first
    // .23 under the coping, .28 apart, .85 broad, pale nosings on dark risers; a white pipe on the
    // wall beside it for the hand. st0279 shows the same dark flight with its pale tread ends.
    const y0 = T.lo + .004, y1 = T.lo + .84, rise = .277, go = .15, first = 11.112;
    for (let i = 0; i < 8; i++) {
      const x = T.b - .11 - go * i, z = first - rise * i, low = Math.max(T.bottom + .004, z - rise);
      if (z - .03 > low) g.box([x + .012, y0, low], [T.b - .002, y1, z - .03], {step: .4}); g.mat('white'); g.box([x - .02, y0, z - .03], [x + go + .012, y1 + .02, z], {bevel: .006, step: .4}); g.mat('mahoganyDark');
    }
    g.mat('white'); const hand = t => [T.b - .47 - go * 5.6 * t, y0 + .07, first - .02 - rise * 5.6 * t]; g.tube([hand(0), hand(1)], .019, 10);
    for (const t of [.02, .5, .98]) { const p = hand(t); g.tube([p, [p[0], y0, p[2]]], .012, 8); } g.mat('mahoganyDark');
    // Aft: only the drawing has it, a ladder.
    for (const [x, e, run, w, n] of [[T.a + .02, 1, .75, .52, 7]]) {
      const top = F(x) + .02, bot = T.bottom + .01, y0 = T.lo + .05, at = t => [x + e * run * t, mix(top, bot, t)];
      for (const y of [y0, y0 + w]) { const a = at(0), b = at(1), k = .085; g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, y - .02, 0], flip: false}, () => plate(g, [[a[0], a[1] - .16], [b[0], b[1]], [b[0] + e * k * 2, b[1]], [a[0] + e * k * .6, a[1]], [a[0], a[1]]], 0, .04)); }
      for (let i = 0; i < n; i++) { const c = at((i + .55) / (n + .1)); g.box([c[0] - .10, y0 + .02, c[1] - .035], [c[0] + .12, y0 + w - .02, c[1]], {bevel: .005}); }
    }
  }, 'baths/pool/tank');

  // --- pillars and rails ---------------------------------------------------------------
  part('pillars', 'Pillars', 'white', PHOTO + '; H&W H1550, Olympic', 'photograph', 'Five, at even steps, in both photographs. On every second frame, 49 to 57 forward. The flattened head riveted to the web of the girder, and the diameter of .11, are read on H1550.', g => room(g, () => { for (const x of PILLARS) g.at(place(x, LINE, 0), () => {
    g.turn([[.055, .05], [.055, FOOT - .06], [.050, FOOT - .02], [.03, FOOT + .004]], 24);
    for (const e of [-1, 1]) { const [a, b] = [e * .006, e * .020].sort((p, q) => p - q); g.box([-.05, a, FOOT - .025], [.05, b, FOOT + .085], {bevel: .004}); for (const u of [-.024, .024]) g.at(outward(u, e * .020, FOOT + .05, e), () => g.turn([[.012, 0], [.0095, .006], [0, .009]], 8)); }
    g.mat('dark'); g.turn([[.085, 0], [.09, .03], [.057, .05]], 24); g.mat('white'); }); }));
  part('rails', 'Hand rails', 'white', PHOTO + '; ' + FIG, 'photograph', '', g => room(g, () => {
    const post = (x, y) => { g.mat('white'); rod(g, [x, y, .02], [x, y, .98], .014); for (const z of [.36, .68]) g.at(place(x, y, z), () => g.turn([[0, -.024], [.017, -.017], [.024, 0], [.017, .017], [0, .024]], 10)); g.mat('dark'); g.at(place(x, y, .003), () => g.turn([[.045, 0], [.045, .02], [.018, .032]], 12)); };
    const a = T.a - .1, b = T.b + .05;
    // One midway between each two pillars, so under a beam (H1550).
    const first = 2 * PILLARS[0] - (PILLARS[0] + PILLARS[1]) / 2; PILLARS.slice(1).forEach((x, i) => post((x + PILLARS[i]) / 2, LINE)); post(first, LINE); post(b, LINE); for (const x of range(T.a + .95, T.b - 1.45, 6)) post(x, OUT);
    g.mat('white'); for (const z of [.36, .68]) { rod(g, [first, LINE, z], [b, LINE, z], .010, 8); rod(g, [T.a + .95, OUT, z], [T.b - 1.45, OUT, z], .010, 8); }
    g.mat('mahoganyDark'); const sec = r => range(0, TAU, 12).slice(0, -1).map(q => [r * 1.25 * Math.cos(q), r * Math.sin(q)]);
    for (const [x0, x1, y] of [[a - .7, b + .08, LINE], [T.a + .75, T.b - 1.35, OUT]]) { const n = 26, S = sec(.030); g.loft(range(0, n, n).map(i => S.map(([u, v]) => [mix(x0, x1, i / n), y + u, 1.0 + v])), {closeU: true}); for (const [x, e] of [[x0, -1], [x1, 1]]) g.fill(S, ([u, v]) => [x, y + u, 1.0 + v], {flip: e < 0}); }
    // The outer rail turns down at its forward end.
    g.tube([[T.b - 1.36, OUT, 1.0], [T.b - 1.28, OUT, .98], [T.b - 1.24, OUT, .90], [T.b - 1.22, OUT, .02]], .018, 8);
  }));

  // --- dressing boxes ---------------------------------------------------------------------
  part('boxes', 'Dressing boxes', 'white', PHOTO + '; The Shipbuilder 1911, Plate V', 'photograph', 'Low doors and open heads from the photograph. Insides inferred.', g => room(g, () => {
    const w = INNER, y = FRONT, H = 1.98, X = d => X1 - .05 - d, doors = w.holes.map(h => [X(h.b), X(h.a)]).sort((p, q) => p[0] - q[0]);
    // The front, seen from both sides, with doors .2 clear of the floor.
    let at = X0 + .05; const posts = []; for (const [a, b] of [...doors, [X1 - .05, X1]]) { posts.push([at, a]); at = b; }
    for (const [a, b] of posts) g.box([a, y - .022, 0], [b, y + .022, H], {step: .35, skip: '-z'});
    for (const [a, b] of doors) g.box([a, y - .022, 1.83], [b, y + .022, H], {});
    g.box([X0 + .05, y - .035, H], [X1 - .05, y + .035, H + .05], {bevel: .006, step: .4});
    // Back and end walls, then a partition between each pair.
    slabWall(g, X0 + .05, X1 - .05, BACK - .05, C); for (const [x, e] of [[X0 + .05, 1], [X1 - .05, -1]]) g.at(e > 0 ? onWall([x, BACK - .05], [x, FRONT], 0, 0) : onWall([x, FRONT], [x, BACK - .05], 0, 0), () => slab(g, .005, .009, FRONT * -1 + BACK - .05 + 0, C - .005));
    // A partition that would meet the front in a doorway stands at its nearer jamb.
    const cuts = poolRooms.slice(1).map(id => roomOf(id).box[0]).filter(x => x > X0 + .2).map(x => { const d = doors.find(([a, b]) => x > a - .02 && x < b + .02); return !d ? x : x - d[0] < d[1] - x ? d[0] - .03 : d[1] + .03; }); for (const x of cuts) g.box([x - .018, y + .022, 0], [x + .018, BACK - .05, H], {step: .35, skip: '-z'});
    const ends = [X0 + .05, ...cuts.sort((a, b) => a - b), X1 - .05];
    for (let i = 1; i < ends.length; i++) { const a = ends[i - 1] + .02, b = ends[i] - .02; g.mat('teakTrim'); g.box([a, BACK - .40, .42], [b, BACK - .055, .45], {bevel: .005}); g.mat('white'); g.box([a, BACK - .075, 1.52], [b, BACK - .052, 1.62], {bevel: .004}); g.mat('brass'); for (const t of [.25, .5, .75]) g.tube([[mix(a, b, t), BACK - .075, 1.58], [mix(a, b, t), BACK - .12, 1.56], [mix(a, b, t), BACK - .135, 1.60]], .005, 6); if (i % 4 === 1) { g.mat('linen'); g.box([a + .15, BACK - .33, .452], [a + .50, BACK - .10, .50], {bevel: .015}); } }
    // Dark doors, two of them ajar.
    doors.forEach(([a, b], i) => { const l = b - a - .012, open = i === 3 || i === 9 ? 1.05 : 0; g.at(place(a + .006, y - .004, .20, open), () => g.leaf([0, 0], [l, 0], 'a', () => { g.mat('mahoganyDark'); g.box([0, -.018, 0], [l, .018, 1.58], {bevel: .004, step: .35}); for (const e of [1, -1]) g.at(e > 0 ? place(0, .018, 0) : place(l, -.018, 0, Math.PI), () => { field(g, .07, .10, l - .07, .72); field(g, .07, .82, l - .07, 1.48); }); g.mat('brass'); g.at(lie(l - .05, -.018, .80), () => g.turn([[0, -.035].map(v => -v), [.016, .028], [.016, .018], [.007, .0]], 10)); for (const z of [.2, 1.35]) g.box([-.004, -.024, z - .04], [.03, -.017, z + .04], {}); })); g.mat('white'); });
  }));
  part('lamps', 'Bulbs under the beams', 'white', PHOTO, 'photograph', 'Rows continued from those seen.', g => room(g, () => {
    // Screwed to the lower flange of every second beam.
    BEAMS.filter((f, i) => i % 2).forEach((f, k) => { const x = f.x + CHANNEL.flange / 2; for (const y of [-13.0 + (k % 2) * .3, -10.7, -8.05, -6.4]) { g.put('baths/plain-lamp', x, y, LOW); g.lamp([x, y, LOW - .16], [1, .84, .62], y > -7 ? .7 : 1.4, .05); } });
    // Exposed service pipes, held up to each beam by a strap (H1550).
    // Their course is that of the lists, from the hole in the deck overhead to the taps and to the side.
    g.mat('white'); for (const run of ['steam/pool-service-fore', 'salt/pool-service-fore']) { const {line, sec} = lineOf(run), r = sec.d / 2, z = LOW - r - .003, j = line.findLastIndex((p, i) => i && Math.abs(p[2] - line[i - 1][2]) < .1 * Math.abs(p[0] - line[i - 1][0])), a = line[0], b = line[j]; for (const {x} of BEAMS) { if (x < a[0] + .05 || x + .06 > b[0]) continue; const y = mix(a[1], b[1], (x + .045 - a[0]) / (b[0] - a[0])), k = r + .004; for (const e of [-1, 1]) { g.box([x + .030, y + e * k - .002, z - k], [x + .060, y + e * k + .002, LOW], {step: 1}); g.box([x + .030, Math.min(y + e * k, y + e * (k + .03)), LOW - .003], [x + .060, Math.max(y + e * k, y + e * (k + .03)), LOW], {step: 1}); } g.box([x + .030, y - k, z - k - .002], [x + .060, y + k, z - k + .002], {step: 1}); } }
  }), 'baths/pool/ceiling');
  // Light is baked at the corners of a pipe: one at least every .4 m.
  const finely = line => line.flatMap((p, i) => { if (!i) return [p]; const q = line[i - 1], n = Math.max(1, Math.ceil(Math.hypot(...p.map((v, k) => v - q[k])) / .4)); return Array.from({length: n}, (_, k) => q.map((v, c) => v + (p[c] - v) * (k + 1) / n)); });
  // Only what this room shows: from the plates of E overhead.
  const below = line => { const top = deckZ('E', line.at(-1)[0]) + .02, i = line.findLastIndex(p => p[2] > top), [p, q] = [line[i], line[i + 1]]; return i < 0 ? line : [p.map((v, k) => mix(v, q[k], (p[2] - top) / (p[2] - q[2]))), ...line.slice(i + 1)]; };
  const SERVICE = ['steam', 'salt'].flatMap(k => [`${k}/pool-service`, `${k}/pool-service-fore`]);
  part('service', 'Two service pipes under the beams', 'white', 'H1550, Olympic, for both along the hall; st0279, Titanic, for the pipe down the side forward', 'sister', 'Service, and where they come through the deck overhead, inferred.', g => { g.mat('white'); for (const id of SERVICE) { const {line, sec} = lineOf(id); g.tube(finely(below(line)), sec.d / 2, 10, {caps: true}); } }, 'baths/pool/ceiling', SERVICE);
  const TAPS = ['salt/pool-taps/a', 'fresh/cold/to/F/pool-taps', 'waste/F.pool-taps'];
  part('taps', 'Two taps and their sink pipe on the forward bulkhead', 'white', 'H1550, Olympic: a pipe down beside each stiffener and in to its tap, a pipe to the deck between them, two black plates over them; st0279, Titanic, has the same in the shade', 'sister', 'Sizes by eye from H1550. Which water each gave is inferred.', g => {
    g.mat('white'); for (const id of TAPS) { const {line, sec} = lineOf(id); g.tube(finely(below(line)), sec.d / 2, 10, {caps: true}); }
    const [a, b] = TAPS.slice(0, 2).map(id => lineOf(id).line.at(-1)), sink = lineOf(TAPS[2]).line[0], m = (a[1] + b[1]) / 2;
    // The arm that takes the drip of both, on the sink pipe.
    g.tube([[sink[0], a[1], sink[2] + .02], [sink[0], m, sink[2] + .01], [sink[0], b[1], sink[2] + .02]], .024, 10, {caps: true}); for (const p of [a, b]) g.at(place(sink[0], p[1], sink[2] + .02), () => g.turn([[.018, 0], [.034, .05], [.031, .05], [.016, .004]], 12));
    // Each a bib tap: body, neck bent down over the arm, lever upright.
    g.mat('store/brass-dull'); for (const p of [a, b]) { const e = Math.sign(m - p[1]); g.tube([[p[0], p[1] - e * .02, p[2]], [p[0], p[1] + e * .03, p[2]]], .024, 10, {caps: true}); g.tube([[p[0], p[1], p[2]], [p[0] - .10, p[1], p[2] + .005], [sink[0] + .02, p[1], p[2] - .01], [sink[0], p[1], p[2] - .05], [sink[0], p[1], sink[2] + .045] /* into the mouth of the cup */], .011, 8, {caps: true}); g.at(place(p[0], p[1], p[2] + .02), () => g.turn([[.012, 0], [.012, .035], [.006, .045], [.006, .085], [.010, .095], [0, .100]], 8)); }
    g.mat('dark'); for (const p of [a, b]) g.box([X1 - .016, p[1] - .055, a[2] + .31], [X1 - .004, p[1] + .055, a[2] + .345], {step: 1});
  }, 'baths/pool/walls', TAPS);
  void ring; void along; void drum;
}
// Frame of a rivet or hole on a side of the girder: its axis looks to e along y.
const outward = (x, y, z, e) => ({X: [e, 0, 0], Y: [0, 0, -1], Z: [0, e, 0], o: [x, y, z], flip: false});
const slabWall =(g, x0, x1, y, h) => g.at(onWall([x1, y], [x0, y], 0, 0), () => slab(g, .002, .006, x1 - x0 - .002, h - .002));
