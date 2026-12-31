// Cast windows of the deck houses: one frame on the plate, a flap over a sash hinged at one
// side. Two patterns, each with sizes of its own: the officers' (deck-window-officers.mjs),
// whose flap hangs from its head, and the French window of A (deck-window-french.mjs), whose
// upper light hangs from the side like the sash under it.
//
// The object itself: a window of the officers' quarters raised from the wreck in 2000 and
// cleaned by EverGreene (titanic-references/side-lights/officers-window-1 to 5.jpg): the
// barrel along the head, the narrow frame of the flap, the casement with three knuckles at
// one side, glass one inch thick. Heights are Titanic's own photographs. Those first taken
// from st0403 and st0339 were .09 to .22 out, for the cameras of compare.json had the
// middle of the plate in the wrong place; both were solved anew (crew/photos/officers-
// starboard.json, officers-port.json, front-of-a.json) and the raised window now agrees.
//
// Axes: x 0 is the face of the plate and +x the open air, y to the right of whoever looks
// at it from the deck, z 0 the foot of the frame. Drawn hinged at +y; `hand` -1 mirrors it.
import {place} from '../core.mjs';
import {sheet} from '../sheets.mjs';

// Dark and glossy: the frames print 10 to 60 of 255 where they mirror the dark side of the
// picture (st0403) and nearly as light as the wall where they mirror the sky (st0286, st0288).
export const PAINT = 'store/iron-japanned~2', GLASS = 'store/glass-clear';
const HOLE = 'store/black-paint', PALE = 'store/brass-dull';
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
// Rounded rectangle [y, z], counterclockwise as seen from the deck; r for foot and head.
export const pane = (hw, z0, z1, rf, rh, k) => [[1, 1, rh], [-1, 1, rh], [-1, -1, rf], [1, -1, rf]].flatMap(([i, j, r], q) => range(0, 1, k).map(m => { const t = (q + m) * Math.PI / 2; return [i * (hw - r) + r * Math.cos(t), (j > 0 ? z1 - r : z0 + r) + r * Math.sin(t)]; }));
const at = (x, ring) => ring.map(([y, z]) => [x, y, z]);
// A closed section carried round a ring: rows of rings, the first given again at the end.
// The way it is wound follows from its volume, so no face can look inward.
export function solid(g, rows, creases) {
  let v = 0; const n = rows[0].length;
  for (let i = 1; i < rows.length; i++) for (let j = 0; j < n; j++) { const [a, b, c, d] = [rows[i - 1][j], rows[i - 1][(j + 1) % n], rows[i][(j + 1) % n], rows[i][j]]; for (const [p, q, r] of [[a, b, c], [a, c, d]]) v += p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0]); }
  g.loft(rows, {closeU: true, flip: v < 0, creaseRow: creases ?? rows.map((_, i) => i).slice(1, -1)});
}
const rod = (g, a, b, r, n = 8) => g.tube([a, b], r, n, {caps: true});
const disc = (g, x, y, z, r, h, n = 10) => g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false}, () => g.turn([[r, 0], [r * .9, h], [0, h * 1.05]], n));
// Where the pin of the side hinges stands: outside the frame where the knuckles are stout.
const XH = .032, pinOf = c => c.pin ?? c.sash.hw + .017;

// A frame of metal round a pane, with its glass: the flap and the sash are both this.
// `pane`: 'obscured' where the window looks out of a closet or a bathroom.
function light(g, {hw, z0, z1, side, head, foot, r}, far, look) {
  const k = far ? 1 : 3, big = d => pane(hw - d, z0 + d, z1 - d, r, r, k), small = d => pane(hw - side - d, z0 + foot + d, z1 - head - d, .010, .010, k);
  g.mat(PAINT); solid(g, [at(.014, big(0)), at(.047, big(0)), at(.050, big(.003)), at(.050, small(-.012)), at(.043, small(0)), at(.018, small(0)), at(.014, small(-.004)), at(.014, big(0))]);
  // One inch of glass: both its faces. Obscured glass is ground on one face only, here the outer: with both
  // ground the light was taken off twice and the pane was a grey board (owner's note 75).
  g.mat(look === 'obscured' ? 'store/glass-obscured' : GLASS); const p = small(-.004), uv = ([y, z]) => [y, z];
  g.fill(p, ([y, z]) => [.041, y, z], {step: .5, uv}); g.mat(GLASS); g.fill(p, ([y, z]) => [.0165, y, z], {step: .5, uv, flip: true});
}

export function deckWindow(g, p, c) {
  const far = p.with.form === 'far', {hand, sash: S, flap: F} = c, k = far ? 1 : 5, yh = pinOf(c), kr = c.knuckle ?? .0105;
  const both = draw => hand < 0 ? g.at(place(0, 0, 0, 0, {mirror: true}), draw) : draw();
  both(() => {
    // The flange on the plate, with the lug the officers' windows have under the foot. It is
    // smooth: at 1.7 mm to a dot (st0288) no screw is to be seen under the paint.
    const hw = c.w / 2, T = .012, B = .004, tab = e => c.tab ? [...range(0, 1, far ? 3 : 8).map(t => { const s = t * t * (3 - 2 * t); return [-(c.tab.root - (c.tab.root - c.tab.r) * t) + e * 0, -c.tab.deep * .45 * s]; }), ...range(Math.PI, 2 * Math.PI, far ? 4 : 10).slice(1, -1).map(t => [(c.tab.r - e) * Math.cos(t), -c.tab.deep * .45 + (c.tab.deep * .55 - e) * Math.sin(t)]), ...range(1, 0, far ? 3 : 8).map(t => { const s = t * t * (3 - 2 * t); return [c.tab.root - (c.tab.root - c.tab.r) * t, -c.tab.deep * .45 * s]; })] : [];
    const rim = e => { const q = pane(hw - e, e, c.h - e, c.foot, c.head, k), n = 3 * (k + 1); return [...q.slice(0, n), ...tab(e).map(([y, z]) => [y, z + e]), ...q.slice(n)]; };
    const holes = [pane(S.hw - .022, S.z0 + .022, S.z1 - .020, .012, .012, 1), pane(F.hw - .022, F.z0 + .018, F.z1 - .018, .012, .012, 1)];
    g.mat(PAINT); sheet(g, rim(B), {holes, lift: ([y, z]) => [T, y, z], normal: () => [1, 0, 0], uv: q => q, step: .5});
    g.loft([at(0, rim(0)), at(T - B, rim(0)), at(T, rim(B))], {closeU: true, creaseRow: [1], both: false, flip: false});
    // Its spigot goes in through the wall.
    for (const h of holes) g.loft([at(T, h), at(-c.wall, h)], {closeU: true, both: true});
    // What lines the hole in the cabin: nobody photographed it.
    if (c.inner) { const o = [Math.max(S.hw, F.hw) - .022, S.z0 + .022, F.z1 - .018], b = .055, x = [-c.wall - .014, -c.wall + .002]; g.mat(c.inner); for (const s of [-1, 1]) g.box([x[0], s > 0 ? o[0] : -o[0] - b, o[1] - b], [x[1], s > 0 ? o[0] + b : -o[0], o[2] + b], far ? {} : {bevel: .003}); for (const [u, v] of [[o[1] - b, o[1]], [o[2], o[2] + b]]) g.box([x[0], -o[0], u], [x[1], o[0], v], far ? {} : {bevel: .003}); }
    if (far) return;
    // The rod of a flap that hangs from its head ends round, inside the frame, whose shoulder
    // runs on clear outside it; only its free end has a small bracket (st0288, st0403).
    if (!c.hung) { const zb = F.z1 + .016; g.mat(PAINT); rod(g, [.026, -F.hw, zb], [.026, F.hw, zb], .0115, 10); g.box([T - .002, -F.hw - .016, zb - .012], [.036, -F.hw - .002, zb + .012], {bevel: .003}); }
    // A light strip in the foot of the frame below the sash (st0339, six windows of eight).
    if (c.sill) { g.mat(PALE); g.box([T - .002, -c.sill.half, c.sill.z], [T + .004, c.sill.half, c.sill.z + c.sill.h], {bevel: .002}); }
    if (!c.gear) return;
    // The knuckles that stay with the frame.
    g.mat(PAINT); for (const [z, l, r = kr] of [...c.hinges, ...c.hung ?? []]) for (const s of [-1, 1]) { rod(g, [XH, yh, z + s * l * .22], [XH, yh, z + s * l * .5], r, 10); const [a, b] = [z + s * l * .24, z + s * l * .5].sort((p, q) => p - q), [u, v] = yh > hw ? [hw - .034, yh] : [yh - .002, yh + .022]; g.box([T - .002, u, a], [XH, v, b], {bevel: .002}); }
    if (c.tab) shield(g, T, c.tab.eye);
    // On the free side, st0288: a round bolt with a collar at half length in a bracket at the
    // edge of the frame, a square catch beside it, and a small one low down.
    if (c.bolt) {
      const y = -S.hw - .024, {from: a, to: b, low} = c.bolt, m = (a + b) / 2; g.mat(PAINT); rod(g, [.026, y, a], [.026, y, b], .0075, 8); rod(g, [.026, y, m - .008], [.026, y, m + .008], .0125, 10);
      g.box([T - .002, y - .012, b - .030], [.034, y + .012, b - .012], {bevel: .003}); g.box([T - .002, y - .010, low - .010], [.026, y + .010, low + .010], {bevel: .003}); g.mat(PALE); g.box([T - .002, y + .012, m + .012], [.030, y + .028, m + .030], {bevel: .002});
    }
  });
  const pin = ([z, l, r = kr], hw) => { rod(g, [XH, yh, z - l * .20], [XH, yh, z + l * .20], r, 10); g.box([.020, hw - .003, z - l * .19], [.044, yh, z + l * .19], {bevel: .002}); };
  p.move('sash', () => both(() => {
    light(g, S, far, p.with.pane);if (!c.gear || far) return; g.mat(PAINT); for (const h of c.hinges) pin(h, S.hw);
    // The head of the officers' sash goes up under the flap in one flat face, parted at the
    // hinge end by an upright slot. The letters on it cannot be read and are not drawn.
    if (c.slot) { const [a, b] = c.slot, u = S.z1 - S.head + .010, v = S.z1 - .004; for (const [y0, y1] of [[-S.hw + .006, a], [b, S.hw - .002]]) g.box([.046, y0, u], [.056, y1, v], {bevel: .002}); }
    // Thumb piece on a short stem, and a thick round barrel that lies from the sash to the
    // frame, with a pale pointed handle hanging down aft from it.
    if (c.thumb) { const y = -S.hw + .016; g.mat(PAINT); rod(g, [.048, y, c.thumb], [.068, y, c.thumb], .007, 8); g.box([.066, y - .007, c.thumb - .0225], [.076, y + .007, c.thumb + .0225], {bevel: .004}); }
    if (c.barrel) { const z = c.barrel, y = -S.hw - .034; g.mat(PAINT); rod(g, [.062, -S.hw + .028, z], [.062, y, z], .015, 14); g.box([.046, -S.hw + .004, z - .012], [.060, -S.hw + .024, z + .012], {}); g.mat(PALE); g.tube([[.064, y + .008, z - .010], [.068, y - .006, z - .034], [.070, y - .024, z - .062]], t => .0065 - .0045 * t, 8, {caps: true}); }
    // The two dogs on the free edge of the French window, seen against the sky in st0339.
    for (const z of c.dogs ?? []) { g.mat(PAINT); rod(g, [.048, -S.hw + .014, z], [.066, -S.hw + .014, z], .007, 8); g.tube([[.068, -S.hw + .020, z], [.068, -S.hw - .022, z]], t => .011 - .003 * t, 10, {caps: true}); }
  }));
  p.move('flap', () => both(() => {
    light(g, F, far, p.with.pane);if (far) return; g.mat(PAINT);
    if (c.hung) { for (const h of c.hung) pin(h, F.hw); for (const z of c.flapDogs ?? []) { rod(g, [.048, -F.hw + .014, z], [.066, -F.hw + .014, z], .007, 8); g.tube([[.068, -F.hw + .020, z], [.068, -F.hw - .022, z]], t => .011 - .003 * t, 10, {caps: true}); } } else g.box([.018, -F.hw + .01, F.z1 - .003], [.034, F.hw - .01, F.z1 + .010], {});
  }));
}

// The cover on the lug under the officers' windows, fixed to the frame, for its two screws
// stand on the lug beside it: a flat shield, straight above and round below, with a square
// key hole in a raised oval and a second raised loop under that. st0288, 1.7 mm to a dot.
function shield(g, T, z) {
  const w = .055, top = z + .042, ring = e => [[w - e, top - e], [-w + e, top - e], ...range(Math.PI, 2 * Math.PI, 12).map(t => [(w - e) * Math.cos(t), z + (.050 - e) * Math.sin(t)])];
  g.mat(PAINT); g.loft([at(T - .001, ring(0)), at(T + .005, ring(0)), at(T + .007, ring(.002))], {closeU: true, creaseRow: [1], both: true}); g.fill(ring(.002), ([y, v]) => [T + .007, y, v], {step: .5});
  const loop = (m, ry, rz) => g.tube(range(0, 2 * Math.PI, 18).map(t => [T + .008, ry * Math.cos(t), m + rz * Math.sin(t)]), .0032, 6);
  loop(z + .012, .023, .025); loop(z - .029, .013, .015); for (const s of [-1, 1]) disc(g, T, s * .062, z - .002, .0075, .003, 10);
  g.mat(HOLE); g.box([T + .0065, -.0125, z - .003], [T + .0076, .0125, z + .027], {});
}

// The two hinges, about their true pins. Degrees; nought is shut.
export const moving = c => {
  const side = {how: 'turn', axis: [0, 0, c.hand], at: [XH, c.hand * pinOf(c), 0], from: 0, to: 90, rest: 0};
  return {sash: side, flap: c.hung ? {...side} : {how: 'turn', axis: [0, -1, 0], at: [.026, 0, c.flap.z1 + .016], from: 0, to: 60, rest: 0}};
};
// What a room says to have one stand open by so many degrees.
export const pose = (c, sash, flap) => ({pose: {sash: sash / 90, flap: flap / (c.hung ? 90 : 60)}});

// Officers' window, st0403 (frame 1.11 to 2.10 over the deck, .58 to .60 broad), st0286 and
// st0288 (glass of the sash 1.19 to 1.71, of the flap 1.82 to 2.00). The breadth of st0403
// gives both port pictures their scale.
export const OFFICER_FOOT = 1.11;
export const officers = hand => ({hand, w: .590, h: .985, foot: .055, head: .055, wall: .070, inner: 'store/teak', gear: true, pin: .298, knuckle: .013,
  sash: {hw: .2405, z0: .045, z1: .672, side: .035, head: .077, foot: .035, r: .008}, flap: {hw: .2455, z0: .680, z1: .930, side: .036, head: .040, foot: .030, r: .012},
  tab: {root: .135, r: .072, deep: .060, eye: -.004}, hinges: [[.580, .076], [.350, .040, .010], [.115, .070]], slot: [.196, .213], bolt: {from: .520, to: .650, low: .100}, thumb: .440, barrel: .365});
// French window on A, st0339 with its new camera: foot 1.255 to 1.28 over the deck, head 2.40
// to 2.41, six windows. No lug, and the frame of the sash heavier. The free edge of the upper
// light stands as far off the frame at its head as at its foot, so it hangs from the side.
export const FRENCH_FOOT = 1.27;
export const french = hand => ({hand, w: .640, h: 1.135, foot: .042, head: .020, wall: .070, inner: 'store/teak', gear: true,
  sash: {hw: .268, z0: .050, z1: .825, side: .046, head: .046, foot: .052, r: .006}, flap: {hw: .275, z0: .850, z1: 1.092, side: .042, head: .040, foot: .040, r: .014},
  hinges: [[.740, .085], [.430, .060], [.140, .085]], hung: [[1.035, .060], [.905, .060]], dogs: [.24, .63], flapDogs: [.971], sill: {half: .085, z: .014, h: .025}});
