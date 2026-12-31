// Windows and doors one meets at arm's length on the open decks: the officers' quarters,
// the front and sides of the staterooms on A, the gymnasium, the after end of A and the
// verandas. The objects are props (deck-window-*, deck-screen-after, deck-door); this hangs
// them. Their openings are set right in house-plan.mjs, so that room, plate and window agree.
//
// How each was measured stands at the head of its prop. Angles of the
// open ones were read from the photographs by laying the free edge of sash and flap over
// the picture at every ten degrees; good to about five.
import {place} from '../core.mjs';
import {mitred} from '../fittings.mjs';
import {plan, deckZ} from '../plan.mjs';
import {readings} from '../readings.mjs';
import {PLATE, RECESS_WINDOW, VERANDA} from '../house-plan.mjs';
import {OFFICER_FOOT, FRENCH_FOOT, officers, french, pose} from '../props/_deck-window.mjs';
import {SIZE as GYM} from '../props/deck-window-gymnasium.mjs';
import {SIZE as AFTER} from '../props/deck-window-after.mjs';
import {SIZE as SCREEN} from '../props/deck-screen-after.mjs';
import {DOORS, leaf} from '../props/deck-door.mjs';

const WHITE = 'store/gloss-white~1', DARK = 'store/iron-japanned~2', GLASS = 'store/glass-clear', REGION = 'out-deck-windows';
// Which way a wall looks: +x of a prop is the open air.
const TURN = {starboard: -Math.PI / 2, port: Math.PI / 2, fore: 0, aft: Math.PI};
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

// [sash, flap] in degrees. Seen in st0403 (starboard) and st0286 (port); all others shut, inferred.
// The two to port stand 1.69 (st0288) to 1.73 m (st0286) apart, 2.9 breadths of a frame. Of
// the windows to port only 188.65 and 190.35 do; 184.14 and 185.59, taken before, are 1.45.
export const PORT_PAIR = [188.65, 190.35];
export const OFFICER_POSE = [[-1, 181.73, 0, 10], [-1, 183.46, 0, 5], [-1, 186.27, 5, 15], [1, PORT_PAIR[0], 0, 25], [1, PORT_PAIR[1], 0, 5]];
// The ten of the front of A in st0339, from starboard to port. The third stands behind a
// sailor and the last runs into the light: their sashes are inferred. The upper lights hang
// from the same side and stand open about 5 degrees (seen on 1 to 5, 7 and 8).
export const FRONT_POSE = [5, 10, 10, 10, 5, 10, 10, 15, 10, 10].map(sash => [sash, 5]);

// The officers' door stands 11.4 degrees off the wall, its free edge outward: the level edges
// of the leaf in st0403 run to another point than those of the wall. Good to 3.
export const OFFICER_DOOR = 168.6;

const fitted = (d, test) => [...new Map(readings[d].walls.filter(w => w.opening?.fitted && test(w)).map(w => [w.opening.fitted + w.opening.start.toFixed(2) + (w.p[1] > 0) + (w.p[0] === w.q[0]), w])).values()];
export function officerWindows() {
  return fitted('boat', w => w.opening.fitted === 'officers').map(w => { const x = (w.opening.start + w.opening.end) / 2, side = Math.sign(w.p[1]), p = OFFICER_POSE.find(p => p[0] === side && Math.abs(p[1] - x) < .1); return {x, side, sash: p?.[2] ?? 0, flap: p?.[3] ?? 0, seen: !!p, name: side < 0 && Math.abs(x - 183.46) < .1 ? 'deck-window-fixed' : side < 0 ? 'deck-window-officers' : 'deck-window-officers-port'}; });
}
export const AIRING = 25; // degrees
// Whether it looks out of a closet, a bathroom or a lavatory.
export const bathing = w => plan.houses.boat.walls.some(v => v.opening && v.opening.type !== 'door' && /bath|closet|lavatory/.test(v.room ?? '') && Math.sign(v.p[1]) === w.side && Math.abs((v.opening.start + v.opening.end) / 2 - w.x) < .1);
export function frenchWindows() {
  const list = fitted('A', w => w.opening.fitted === 'french').map(w => { const m = (w.opening.start + w.opening.end) / 2, front = Math.abs(w.p[0] - w.q[0]) < .01; return front ? {x: w.p[0], y: m, face: 'fore', sash: 0, flap: 0, name: 'deck-window-french'} : {x: m, y: w.p[1], face: w.p[1] < 0 ? 'starboard' : 'port', sash: 0, flap: 0, name: w.p[1] < 0 ? 'deck-window-french-right' : 'deck-window-french'}; });
  list.filter(w => w.face === 'fore').sort((a, b) => a.y - b.y).forEach((w, i) => { [w.sash, w.flap] = FRONT_POSE[i]; });
  return list;
}

// Jambs, head and coaming of a doorway, drawn from the middle of its foot.
// `stop`: the bead on the inner side that a leaf opening outwards shuts against. Without it a slot of a centimetre
// stood open down the whole edge of the shut leaf, and the sun came in by it (walk-2, 83). A leaf is .042 thick, its middle at 0.
function doorway(g, half, foot, top, mat, under = mat, stop = false, lined = null) {
  // `lined`: half the breadth and the height of the hole in the lining, .09 further in. A casing closes the way between: through it
  // one saw the back of the plate, which has the light of its weather side, as a white line all round the frame.
  const board = (x, y, z) => g.box([x[0], Math.min(...y), z[0]], [x[1], Math.max(...y), z[1]], {bevel: .003});
  if (stop) { g.mat(under); for (const s of [-1, 1]) board([-.046, -.0215], [s * half, s * (half - .026)], [foot - .008, top]); board([-.046, -.0215], [-half, half], [top - .026, top + .006]); board([-.062, -.0215], [-half, half], [foot - .010, foot + .020]); }
  if (lined) { g.mat(under); const [w, h] = lined; for (const s of [-1, 1]) board([-.099, -.042], [s * (half - .002), s * (w + .05)], [0, h + .05]); board([-.099, -.042], [-half, half], [top - .002, h + .05]); } // its outer edge ends in the stop, clear of the slit about the leaf
  g.mat(mat);g.at(place(0, 0, 0, Math.PI / 2), () => mitred(g, -half, 0, half, top, .05, -.018, .050, {b: .004, foot: true, mid: 0})); g.mat(under); g.box([-.060, -half, 0], [.014, half, foot - .008], {bevel: .004});
}

// The doorway of a veranda, st0401. In the hole of the plate stand a leaf at each side,
// closed, with a quarter round for a head, and between them the way in is clear for about
// 1.6. The leaves that shut it are seen by their edges, swung in: which leaf folds on which
// is inferred.
function veranda(g) {
  const {w, h, r} = VERANDA, hw = w / 2, side = .40, line = d => [[-hw + d, 0], ...range(0, Math.PI / 2, 12).map(t => [-hw + r - (r - d) * Math.cos(t), h - r + (r - d) * Math.sin(t)]), ...range(Math.PI / 2, 0, 12).map(t => [hw - r + (r - d) * Math.cos(t), h - r + (r - d) * Math.sin(t)]), [hw - d, 0]], at = (x, q) => q.map(([y, z]) => [x, y, z]);
  // The corners of the square hole, closed with plate, and a dark bead round the way in.
  g.mat('white'); for (const s of [-1, 1]) for (const [x, flip] of [[.001, false], [-.052, true]]) g.fill([[s * hw, h - r], [s * hw, h], [s * (hw - r), h], ...range(Math.PI / 2, 0, 12).slice(1, -1).map(t => [s * (hw - r + r * Math.cos(t)), h - r + r * Math.sin(t)])], ([y, z]) => [x, y, z], {step: 1, flip});
  g.mat(DARK); g.loft([at(-.052, line(0)), at(.012, line(0)), at(.012, line(.022)), at(-.052, line(.022))], {both: true, creaseRow: [1, 2]});
  const bars = [[.42, .48], [1.025, 1.075], [1.975, 2.085]], x = [-.042, -.006];
  for (const s of [-1, 1]) {
    const box = (a, b, z0, z1, X = x) => { const y = [s * a, s * b].sort((p, q) => p - q); g.box([X[0], y[0], z0], [X[1], y[1], z1], {bevel: .003}); }, in0 = hw - side, out = hw - .022, top = u => u > hw - r ? h - r + Math.sqrt(Math.max(0, (r - .022) ** 2 - (u - hw + r) ** 2)) : h - .022;
    g.mat(WHITE); box(in0, in0 + .07, .02, top(in0) - .002); box(out - .05, out, .02, h - r); box(in0 + .07, out - .05, .02, .42);
    const us = range(in0 + .07, out - .001, 10), head = [...us.map(u => [s * u, top(u)]), [s * out, bars[2][1]], [s * (in0 + .07), bars[2][1]]]; for (const [X, flip] of [[x[1], false], [x[0], true]]) g.fill(head, ([y, z]) => [X, y, z], {step: 1, flip});
    g.mat(DARK); for (const [a, b] of bars) box(in0 + .07, out - (b < h - r ? .05 : .002), a, b, [x[0] + .006, x[1] - .006]);
    g.mat(GLASS); for (const [a, b] of [[bars[0][1], bars[1][0]], [bars[1][1], bars[2][0]]]) for (const back of [false, true]) g.quad([-.024, s > 0 ? in0 + .07 : -out + .05, a], [0, out - in0 - .12, 0], [0, 0, b - a], {step: .5, back});
    // The leaf that shuts the way, swung in square to the wall.
    const l = in0 - .004, y = [s * in0 - .021, s * in0 + .021], bx = (a, b, z0, z1, m = 0) => g.box([-.055 - b, y[0] + m, z0], [-.055 - a, y[1] - m, z1], {bevel: .003}), H = h - .035;
    g.mat(WHITE); bx(0, .07, .02, H); bx(l - .07, l, .02, H); bx(.07, l - .07, .02, .42); bx(.07, l - .07, H - .08, H); g.mat(DARK); for (const [a, b] of bars) bx(.07, l - .07, a, b, .006);
    g.mat(GLASS); for (const [a, b] of [[bars[0][1], bars[1][0]], [bars[1][1], bars[2][0]], [bars[2][1], H - .08]]) for (const back of [false, true]) g.quad([-.055 - l + .07, s * in0, a], [l - .14, 0, 0], [0, 0, b - a], {step: .5, back});
  }
}

const doorAt = (d, room, k, at) => plan.houses[d].walls.find(w => w.opening?.type === 'door' && w.opening.leafed && w.room === room && Math.abs(w.p[1 - k] - at) < .02).opening;

export default function deckWindows(s) {
  const boat = x => deckZ('boat', x), A = x => deckZ('A', x);
  s.part({id: 'deck-windows/officers', name: 'Windows of the officers’ quarters', parent: 'deck/boat', material: 'store/iron-japanned~2', evidence: 'st0403, st0404 (starboard), st0286 (port), Titanic; make after the one raised in 2000', status: 'photograph', note: 'Stations of the plan. Those that neither picture shows are shut, inferred.', region: REGION}, g => {
    // Those of the closet, the bathroom and the captain's bathroom have obscured glass, after the pane over a closet's seat in gaps-wash/ms-12 (note 75).
    // Their upper light stands open for the air: st0403 shows it so at the captain's bathroom, st0286 has one of the
    // port side at 25 degrees. No picture shows the closet or the bathroom to port: open like that one, inferred.
    for (const w of officerWindows()) { const o = pose(officers(1), w.sash, bathing(w) && !w.seen ? AIRING : w.flap); g.put('prop/' + w.name, w.x, w.side * 6.79, boat(w.x) + OFFICER_FOOT, TURN[w.side < 0 ? 'starboard' : 'port'], bathing(w) ? {...o, with: {...o?.with, pane: 'obscured'}} : o); }
  });
  s.part({id: 'deck-windows/a-staterooms', name: 'French windows of the staterooms on A', parent: 'deck/A', material: 'store/iron-japanned~2', evidence: 'st0339 (Titanic) for the ten of the front; Olympic’s specification for the maker and that the sides had them too', status: 'photograph', note: 'Those of the two sides are inferred, and drawn shut.', region: REGION}, g => {
    for (const w of frenchWindows()) g.put('prop/' + w.name, w.x, w.y, A(w.x) + FRENCH_FOOT, TURN[w.face], pose(french(1), w.sash, w.flap));
  });
  s.part({id: 'deck-windows/gymnasium', name: 'Windows of the gymnasium, outside', parent: 'deck/boat', material: 'store/teak', evidence: 'st0400 (Titanic); the one aft by H1730', status: 'photograph', region: REGION}, g => {
    for (const w of plan.houses.boat.walls.filter(w => w.room === 'gymnasium' && w.opening?.arched)) {
      const m = (w.opening.start + w.opening.end) / 2, aft = Math.abs(w.p[0] - w.q[0]) < .01, [x, y] = aft ? [w.p[0] - PLATE, m] : [m, w.p[1] - PLATE]; g.put('prop/deck-window-gymnasium', x, y, boat(x) + GYM.foot, TURN[aft ? 'aft' : 'starboard']);
    }
  });
  s.part({id: 'deck-windows/doors', name: 'Doors to the open deck', parent: 'deck/boat', material: WHITE, evidence: 'st0403 and st0404: officers’ door, starboard; st0400: gymnasium; both stand open', status: 'photograph', note: 'The officers’ door to port is its mirror image, shut: inferred.', region: REGION}, g => {
    for (const side of [-1, 1]) {
      const o = doorAt('boat', 'officers', 0, side * 6.79), D = DOORS.officers, m = (o.start + o.end) / 2, half = D.w / 2 + .007, hand = -side; // the frame stands within the hole
      g.at(place(m, side * 6.79, boat(m), TURN[side < 0 ? 'starboard' : 'port']), () => {
        doorway(g, half, D.foot, D.foot + D.h, WHITE, WHITE, true, [(o.end - o.start) / 2, o.height]);
        if (side < 0) g.put('prop/deck-door', 0, half, D.foot, 0, {with: {kind: 'officers', hand}, pose: {leaf: (OFFICER_DOOR + 180) / 360}});
        else g.at(place(0, -half, D.foot, 0), () => g.leaf([0, 0], [0, D.w], 'a', () => leaf(g, 'officers', hand)));
      });
    }
    const o = doorAt('boat', 'gymnasium', 0, -8.382), D = DOORS.gymnasium, m = (o.start + o.end) / 2, half = (o.end - o.start) / 2;
    g.at(place(m, -8.382 - PLATE, boat(m), TURN.starboard), () => { doorway(g, half, D.foot, D.foot + D.h, 'store/teak', WHITE); g.put('prop/deck-door', -.087, half - .004, D.foot, 0, {with: {kind: 'gymnasium', hand: 1}, pose: {leaf: .75}}); });
  });
  s.part({id: 'deck-windows/a-end', name: 'Door, screens and arched windows in the after wall of A', parent: 'deck/A', material: WHITE, evidence: 'st0374 and st0401 (Titanic) by their solved cameras; st0373 to port', status: 'photograph', note: 'The arched window to port is mirrored.', region: REGION}, g => {
    const x = 53.161 - PLATE, z = A(53.161);
    for (const k of [-1, 1]) { g.put('prop/deck-screen-after', x, k * SCREEN.mid, z + SCREEN.foot, TURN.aft); g.put('prop/deck-window-after', x, k * 2.633, z + AFTER.foot, TURN.aft); }
    const D = DOORS.after, half = .385; g.at(place(x, 0, z, TURN.aft), () => {
      doorway(g, half, D.foot, D.foot + D.h, WHITE, WHITE, true);
      // The other half of the plate stays on the jamb; a slot-shaped dark box over the head.
      const [a, b] = D.plate.map(v => v + D.foot), r = .065, y = -half - .003, ring = [[y, b], ...range(Math.PI / 2, 3 * Math.PI / 2, 10).slice(1, -1).map(t => [y + r * Math.cos(t), (t < Math.PI ? b - r : a + r) + r * Math.sin(t)]), [y, a]], on = v => ring.map(([p, q]) => [v, p, q]);
      g.mat(DARK); g.fill(ring, ([p, q]) => [.026, p, q], {step: 1}); g.loft([on(.018), on(.026)], {closeU: true, both: true}); g.box([.0, -.045, D.foot + D.h + .062], [.022, .045, D.foot + D.h + .102], {bevel: .004});
      g.at(place(0, half - .004, D.foot, 0), () => g.leaf([0, 0], [0, -D.w], 'a', () => leaf(g, 'after', 1)));
    });
  });
  s.part({id: 'deck-windows/recess', name: 'Arched windows at the after end of the recesses of A', parent: 'deck/A', material: 'store/teak', evidence: 'st0399 (Titanic), port, by its camera: one edge, foot and crown', status: 'photograph', note: 'Its light is dark in the picture: the bar is that of the other arched windows of A, inferred, and so is the one to starboard.', region: REGION}, g => {
    const {x, y, w, foot, h} = RECESS_WINDOW, r = w / 2;
    for (const k of [-1, 1]) g.at(place(x + PLATE, k * y, A(x) + foot, TURN.fore), () => {
      g.put('prop/deck-window-after', 0, 0, 0, 0, {with: {h}});
      // The lining of the cabin has a square hole: boards close it over the arch.
      g.mat('white'); for (const s of [-1, 1]) for (const flip of [false, true]) g.fill([[s * r, h - r], [s * r, h], [0, h], ...range(Math.PI / 2, 0, 12).slice(1, -1).map(t => [s * r * Math.cos(t), h - r + r * Math.sin(t)])], ([u, v]) => [flip ? -.052 : -.048, u, v], {step: 1, flip});
    });
  });
  s.part({id: 'deck-windows/verandas', name: 'Doorways of the verandas', parent: 'deck/A', material: WHITE, evidence: 'st0401 (Titanic), starboard, by a camera on the after tongue of A', status: 'photograph', note: 'Place good to about .15. Port mirrored. How the leaves fold is inferred.', region: REGION}, g => {
    for (const k of [-1, 1]) g.at(place(VERANDA.x - PLATE, k * VERANDA.y, A(VERANDA.x), TURN.aft), () => veranda(g));
  });
}
