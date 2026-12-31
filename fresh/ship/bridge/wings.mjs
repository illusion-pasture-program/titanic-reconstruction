// Steel of the bridge wings and of their cabs, seen from the deck. Called by front.mjs, which
// has the outlines and the plating; here is what stands on the plates. Owner's notes 91, 92, 95.
//
//   H1633 (Olympic, found/decks/olympic-bridge-starboard-entrance.jpg): the one picture into a cab.
//     White riveted plates; an upright angle on each side of the window from deck to roof, a lap at
//     about 1.4 with two rows of rivets, an angle along the deck, a frame bolted round the window and
//     a plate over the pocket into which it drops; under the roof a header with a round knee at
//     each end. The swept edge is bare white plate with a small flange: no wood runs up it. The
//     rail of the windbreak meets the cab where the sweep ends. Windbreak of upright boards.
//     At one end a hatch with two hinges, a bolt and a black handle: it opens on the side light.
//   st0403, st0404 (Titanic): inside of the wing pale and smooth, a dark band .15 deep under the cap.
//   st0386 (Titanic) and Stuart: from outside the side light stands in a recess low in the cab.
// Inferred: the stiffeners of the wing at the ship's frames of 3 ft (the prints show none that
// stand out far: they are .065), its butt straps, the depth of the recess behind the hatch.
import {place, mix} from '../core.mjs';
import {onWall, mitred} from '../fittings.mjs';
import {rivet} from '../bare-kit.mjs';

export const PLATE = .04, BAND = .15, STIFF = {every: .914, deep: .065, wide: .05}, RAIL_WOOD = 'store/teak-dark';
const WHITE = 'white', R = .0105, L_BAR = .055, HEAVY = .007, SUNK = .018; // the waterway along a bulwark lies .018 under the planks: trades/deck-wood.mjs
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const spread = (a, b, every) => { const n = Math.max(1, Math.round((b - a) / every)); return Array.from({length: n}, (_, i) => a + (b - a) * (i + .5) / n); };

// In the frame of a wall: x along, y inward from the weather face, z up. All on the inner face.
const heads = (g, us, zs, y = PLATE + HEAVY) => { for (const u of us) for (const z of zs) rivet(g, [u, y, z], [0, 1, 0], R, 6); };
// Upright angle bar at u, its flat to the side `way`.
export function upright(g, u, z0, z1, way = 1) {
  const span = (a, b) => [Math.min(u + way * a, u + way * b), Math.max(u + way * a, u + way * b)], [a0, a1] = span(0, HEAVY), [b0, b1] = span(HEAVY, STIFF.wide);
  g.box([a0, PLATE - .001, z0], [a1, PLATE + STIFF.deep, z1], {bevel: .0015, skip: '-y', step: .4});
  g.box([b0, PLATE - .001, z0], [b1, PLATE + HEAVY, z1], {bevel: .0015, skip: '-y', step: .4});
  heads(g, [u + way * (HEAVY + STIFF.wide) / 2], spread(z0 + .03, z1 - .03, .12));
}
// Angle along the deck, at the foot of a plate that runs along `path` of [x, y, deck].
export function along(g, path) {
  const t = PLATE, l = L_BAR, h = HEAVY;
  g.mould([[-t, -SUNK], [-t - l, -SUNK], [-t - l, h - SUNK], [-t - h, h - SUNK], [-t - h, l], [-t, l], [-t, -SUNK]], path, {step: .4});
  let left = .05; for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]; // inward
    for (; left < d; left += .11) { const at = [0, 1, 2].map(k => mix(p[k], q[k], left / d)); rivet(g, [at[0] + n[0] * (t + h), at[1] + n[1] * (t + h), at[2] + l * .6], [n[0], n[1], 0], R, 6); }
    left -= d;
  }
}
// Points along a line at which something stands: {p, q, u}, `u` from p.
export function stations(path, every, from = every / 2) {
  const out = []; let left = from; for (let i = 1; i < path.length; i++) { const [p, q] = [path[i - 1], path[i]], d = Math.hypot(q[0] - p[0], q[1] - p[1]); for (; left < d; left += every) out.push({p, q, u: left}); left -= d; }
  return out;
}

// The rail: teak, rounded, over plate and band alike. `path` lies on the weather face, at the head of the plate.
export const RAIL = [-.085, .034, .046]; // inner edge, outer edge, height
export function rail(g, path, [a, b, t] = RAIL) {
  const r = t * .42, arc = (x, z, from) => range(0, 90, 3).map(d => (from + d) * Math.PI / 180).map(q => [x + r * Math.cos(q), z + r * Math.sin(q)]);
  const sec = [[a + .008, 0], [b - .008, 0], ...arc(b - r, .012 + r * .4, -45).slice(0, 1), ...arc(b - r, t - r, 0), ...arc(a + r, t - r, 90), [a, .012], [a + .008, 0]];
  g.mat(RAIL_WOOD); g.mould(sec, path, {step: .4});
  // Its two ends, square, where it comes against a wall or stops.
  for (const [p, q, flip] of [[path[0], path[1], true], [path.at(-1), path.at(-2), false]]) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) * (flip ? 1 : -1), r2 = [(q[1] - p[1]) / d, -(q[0] - p[0]) / d]; g.fill(sec.slice(0, -1), ([o, u]) => [p[0] + r2[0] * o, p[1] + r2[1] * o, p[2] + u], {flip: !flip}); }
}

// The inside of a wing. `run`: weather face of its plate from the cab to the bridge, [x, y]; h its height over the deck.
export function wing(g, run, h, deck) {
  g.mat(WHITE); along(g, run.map(([x, y]) => [x, y, deck(x)]));
  // Strap over the joint of the wing with the front of the cab; there a hair of sky stood between them.
  g.at(onWall(run[0], run[1], 0, deck(run[0][0])), () => { g.box([-.05, PLATE - .001, L_BAR + .004], [.05, PLATE + .006, h - BAND - .004], {bevel: .0015, skip: '-y', step: .4}); g.box([-.05, PLATE - .001, h - BAND - .004], [-.001, PLATE + .006, h - .02], {bevel: .0015, skip: '-y'}); heads(g, [-.028, .028], spread(L_BAR + .03, h - BAND - .02, .10), PLATE + .006); });
  const list = stations(run, STIFF.every, .55);
  list.forEach(({p, q, u}, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), x = mix(p[0], q[0], u / d);
    g.at(onWall(p, q, u, deck(x)), () => {
      upright(g, 0, HEAVY - SUNK, h - BAND + .004);
      // A plate ends midway between every third pair of frames: a strap over the butt.
      if (i % 3 === 1) { const c = STIFF.every / 2, w = .055; if (u + c + w < d) { g.box([c - w, PLATE - .001, L_BAR + .004], [c + w, PLATE + .006, h - BAND + .004], {bevel: .0015, skip: '-y', step: .4}); heads(g, [c - .03, c + .03], spread(L_BAR + .03, h - BAND - .02, .10), PLATE + .006); } }
    }); });
  // The band: a board on the plate, with a bead along its foot, and the rail over both.
  const top = run.map(([x, y]) => [x, y, deck(x) + h]), t = PLATE;
  g.mat(RAIL_WOOD); g.mould([[-t, -BAND], [-t - .016, -BAND], [-t - .024, -BAND + .006], [-t - .024, -BAND + .016], [-t - .019, -BAND + .022], [-t - .019, 0], [-t, 0], [-t, -BAND]], top, {step: .4});
  rail(g, top);
  return list;
}

// What stands on one wall of a cab, inside, in the wall's own frame. `w` the window {a, b, lo, hi},
// `l` its length, H the height of the roof. `laps`: where the plates lap, [from, to] along it.
// `head`: how much of the wall reaches the roof, [from, to]; beyond it the plate sweeps down.
export function cabWall(g, l, H, w, {low = {}, laps = [[0, l]], head: [h0, h1] = [0, l]} = {}) {
  const e = .062, sides = [w.a - e, w.b + e], t = PLATE, LAP = [1.36, 1.46];
  g.mat(WHITE);
  sides.forEach((u, i) => upright(g, u, low[i] ?? HEAVY, H - .066, i ? 1 : -1));
  // Angle under the roof, along the head of the wall: H1633 has its row of rivets.
  g.box([h0 + .006, t - .001, H - .065], [h1 - .006, t + HEAVY, H - .0122], {bevel: .0015, skip: '-y', step: .3}); g.box([h0 + .006, t + HEAVY, H - .020], [h1 - .006, t + .050, H - .0122], {bevel: .0015, skip: '-y+z', step: .3}); heads(g, spread(h0 + .05, h1 - .05, .12), [H - .042]);
  const clear = STIFF.wide + .002, free = [[0, sides[0] - clear], [sides[1] + clear, l]];
  for (const [a0, b0] of free) for (const [c, d] of laps) { const a = Math.max(a0, c), b = Math.min(b0, d); if (b - a < .06) continue; g.box([a, t - .001, LAP[0]], [b, t + .006, LAP[1]], {bevel: .0015, skip: '-y', step: .4}); heads(g, spread(a, b, .09), [LAP[0] + .028], t + .006); heads(g, spread(a, b, .09).slice(1).map(u => u - .045), [LAP[1] - .028], t + .006); }
  // Lining of the opening, close behind sash and plate, and the frame bolted over the joint.
  mitred(g, w.a, w.lo, w.b, w.hi, .004, .0005, t - .001, {b: 0});
  mitred(g, w.a + .010, w.lo + .010, w.b - .010, w.hi - .010, .048, t - .001, t + .012, {b: .003});
  const at = .024, n = 5; for (const z of [w.lo - .014, w.hi + .014]) heads(g, range(w.a + .02, w.b - .02, n - 1), [z], t + .012);
  heads(g, [w.a - .014, w.b + .014], range(w.lo + .08, w.hi - .08, 4), t + .012); void at;
  // The plate of the pocket the window drops into, held by four screws, and the bar over it.
  const foot = Math.max(low[0] ?? 0, low[1] ?? 0) + .10, m = .004; g.box([w.a - m, t - .001, foot], [w.b + m, t + .009, w.lo - .042], {bevel: .002, skip: '-y', step: .4});
  g.box([w.a - .02, t, w.lo - .040], [w.b + .02, t + .030, w.lo - .004], {bevel: .006, skip: '-y', step: .4});
  g.mat('store/brass-dull'); for (const u of [w.a + .03, w.b - .03]) for (const z of [foot + .10, w.lo - .16]) rivet(g, [u, t + .009, z], [0, 1, 0], .007, 6);
}

// Bare edge of a swept wall: plate all through, and a small round flange that runs with it. `line`: [y, z]
// from the low end up to the roof; `lift` puts them, and the offset across the wall, into the ship.
export function edge(g, path, across) {
  // path is the middle of the plate's thickness; `across` a unit vector athwart the plate.
  const w = PLATE / 2 + .009, sec = [[-w, -.016], [-w, .004], [-w + .006, .010], [w - .006, .010], [w, .004], [w, -.016], [-w, -.016]];
  g.mat(WHITE); g.loft(sec.map(([o, u]) => path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], d = [0, 1, 2].map(k => b[k] - a[k]), l = Math.hypot(...d), n = [d[1] * across[2] - d[2] * across[1], d[2] * across[0] - d[0] * across[2], d[0] * across[1] - d[1] * across[0]].map(v => v / l); return p.map((v, k) => v + across[k] * o + (n[2] > 0 || n[2] === 0 && n[1] > 0 ? 1 : -1) * n[k] * u); })), {creaseRow: range(1, 5, 4), both: true});
}

// The windbreak across the deck: upright boards .12 broad, their edges eased so that every joint
// shows, a fillet along the deck on both sides, a post in the corner, and the rail. `path` is the
// middle of the boards, from the cab inboard; h its height, that of the plate it joins.
export const BOARDS = {wide: .12, thick: .032};
export function windbreak(g, path, h, deck) {
  const c = BOARDS.thick / 2; g.mat(WHITE);
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), from = i > 1 ? .035 : 0, to = i < path.length - 1 ? l - .035 : l, n = Math.round((to - from) / BOARDS.wide), w = (to - from) / n;
    for (let j = 0; j < n; j++) { const u = from + j * w, x = mix(p[0], q[0], (u + w / 2) / l); g.at(onWall(p, q, u, deck(x)), () => g.box([0, -c, -.02], [w, c, h], {bevel: .004, step: .5})); }
  }
  for (const [x, y] of path.slice(1, -1)) g.box([x - .035, y - .035, deck(x) - .02], [x + .035, y + .035, deck(x) + h], {bevel: .005, step: .5});
  for (const k of [-1, 1]) g.mould([[k * c, -.01], [k * (c + .022), -.01], [k * (c + .022), .010], [k * (c + .012), .026], [k * c, .030], [k * c, -.01]], path.map(([x, y]) => [x, y, deck(x)]), {step: .5});
  rail(g, path.map(([x, y]) => [x, y, deck(x) + h]), [-.052, .052, RAIL[2]]);
}

// Header under the roof at the open side, a round knee at each end. Frame of the opening: x along, y inward, z up; H the roof.
export function header(g, l, H) {
  const d = .085, r = .26, q = range(0, Math.PI / 2, 8), post = .05;
  const low = [[0, H - d - r], [post, H - d - r], ...q.map(a => [post + r - r * Math.cos(a), H - d - r + r * Math.sin(a)])], ring = [...low, ...low.map(([u, z]) => [l - u, z]).reverse(), [l, H], [0, H]].filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-6);
  g.mat(WHITE); for (const [y, flip] of [[0, false], [.009, true]]) g.fill(ring, ([u, z]) => [u, y, z], {step: .3, flip});
  const under = [...low.slice(1), ...low.slice(1).map(([u, z]) => [l - u, z]).reverse()]; g.loft([under.map(([u, z]) => [u, 0, z]), under.map(([u, z]) => [u, .009, z])], {both: true, creaseCol: []});
  for (const u of [0, l - post]) g.box([u, 0, .002], [u + post, .009, H - d - r], {bevel: .0015, step: .4});
  heads(g, [post / 2, l - post / 2], spread(.05, H - .05, .16), .009);
}

// The side light in its recess, and the casing it stands in: a closed box of plate in the low after
// corner of the cab, open to the sea. `m`: x0, x1 fore and aft, `out` its open side, `deep` inboard of it,
// z the level of the cab, `floor` the deck under it, lo and hi the recess. side -1 starboard, green; 1 port, red.
export const GLOW = {port: [1, .045, .02], starboard: [.10, .85, .32]}; // hue of lamp-red and lamp-green of the store, a little paler: the glass is thinner
export const HATCH = {wide: .48, foot: .09, over: .05, hinge: .10};
export function sideLight(g, {x0, x1, out, deep, floor, z, lo, hi, wall}, side) {
  const T = .008, y1 = out + deep, L = z + lo, H = z + hi, skin = (a, b, o = {}) => g.box(a, b, {bevel: .002, step: .3, ...o});
  // Outside of the casing: the end abaft the cab, the end inside it, the top and the face with the hatch.
  g.mat(WHITE); const foot = Math.min(floor(x0), floor(x1)) - .02;
  skin([x0, out, foot], [x0 + T, y1, H]); skin([x1 - T, out + PLATE, foot], [x1, y1, H]); skin([x0, y1 - T, foot], [x1, y1, H]); skin([x0 - .012, out + .0, H - T], [x1 + .012, y1 + .012, H + .004]);
  // Corner angles outside, riveted.
  const rows = (at, dir, zs) => { for (const q of zs) rivet(g, [at[0], at[1], q], dir, R, 6); };
  for (const x of [x1 - .045]) { skin([x, y1 - .001, z], [x1 + .006, y1 + .006, H - T]); rows([x + .022, y1 + .006], [0, 1, 0], spread(z + .04, H - .03, .11)); }
  skin([x1 - .001, y1 - .045, z], [x1 + .006, y1 + .006, H - T]); rows([x1 + .006, y1 - .02], [1, 0, 0], spread(z + .04, H - .03, .11));
  skin([wall, y1 - .001, z], [wall + .05, y1 + .006, H - T]); rows([wall + .025, y1 + .006], [0, 1, 0], spread(z + .04, H - .03, .11));
  for (const v of spread(wall + .08, x1 - .06, .11)) rivet(g, [v, y1 - .02, H + .004], [0, 0, 1], R, 6);
  // Inside black, as the screens of a side light are, so that it shines only where it should.
  g.mat('store/black-paint'); const i = .0015, a = [x0 + T + i, x1 - T - i], b = [out + PLATE + .002, y1 - T - i];
  g.quad([a[0], out, L], [0, b[1] - out, 0], [0, 0, H - T - L], {back: true}); g.quad([a[1], b[0], L], [0, b[1] - b[0], 0], [0, 0, H - T - L], {back: true});
  g.quad([a[0], b[1], L], [a[1] - a[0], 0, 0], [0, 0, H - T - L], {back: true}); g.quad([a[0], out, H - T - i], [a[1] - a[0], 0, 0], [0, b[1] - out, 0], {back: true});
  g.box([a[0], out, L - .010], [a[1], b[1], L], {step: .3});
  // The hatch, on the inboard face: hinges on its after edge, bolt on the forward one, handle between.
  const c = {a: wall + .36 /* the lead comes up abaft it */, lo: z + HATCH.foot, hi: H - HATCH.over, y: y1 + .010}; c.b = c.a + HATCH.wide; g.mat(WHITE);
  g.mat('store/black-paint'); g.quad([c.a - .003, y1 + .0008, c.lo - .003], [HATCH.wide + .006, 0, 0], [0, 0, c.hi - c.lo + .006], {back: true});
  { // Not a leaf that opens before a walker: it is worked by hand, and bolted.
    g.mat(WHITE); g.box([c.a, y1 + .001, c.lo], [c.b, c.y, c.hi], {bevel: .0025, step: .3});
    for (const q of [c.lo + HATCH.hinge, c.hi - HATCH.hinge]) { g.box([c.a - .002, c.y - .001, q - .014], [c.a + .15, c.y + .005, q + .014], {bevel: .002}); for (const u of [.05, .12]) rivet(g, [c.a + u, c.y + .005, q], [0, 1, 0], .006, 6); }
    const m = (c.a + c.b) / 2 + .06, h = (c.lo + c.hi) / 2; g.mat('store/iron-japanned');
    g.box([m - .016, c.y - .001, h - .075], [m + .016, c.y + .004, h + .085], {bevel: .003}); g.tube([[m, c.y + .002, h - .05], [m, c.y + .034, h - .04], [m, c.y + .034, h + .05], [m, c.y + .002, h + .06]], .007, 8);
    g.box([c.b - .10, c.y - .001, h - .018], [c.b - .012, c.y + .004, h + .018], {bevel: .002}); g.tube([[c.b - .09, c.y + .010, h], [c.b + .024, c.y + .010, h]], .006, 8, {caps: true}); g.tube([[c.b - .05, c.y + .010, h], [c.b - .05, c.y + .036, h]], .005, 6, {caps: true});
  }
  g.mat(WHITE); for (const q of [c.lo + HATCH.hinge, c.hi - HATCH.hinge]) { g.tube([[c.a - .008, c.y + .003, q - .026], [c.a - .008, c.y + .003, q + .026]], .008, 8, {caps: true}); g.box([c.a - .055, y1 + .005, q - .014], [c.a - .008, c.y, q + .014], {bevel: .002}); }
  { const h = (c.lo + c.hi) / 2; g.mat('store/iron-japanned'); g.box([c.b + .006, y1 - .001, h - .016], [c.b + .034, c.y + .018, h + .016], {bevel: .003}); }
  // The lantern: body and cap of copper, a ground lens of 112 degrees, on a foot bolted down. At the after end, so that the
  // forward screen stands three feet before it. Its form is a common side light's; no picture shows hers.
  const p = lantern({x0, out, z, lo});
  // The floor of the recess goes on as a shelf under it, on two knees of plate. Inferred, as is the lantern.
  g.mat(WHITE); g.box([p[0] - .13, out - .16, L - .012], [p[0] + .13, out + .01, L - .0005], {bevel: .002, step: .3});
  for (const x of [p[0] - .10, p[0] + .092]) for (const [k, flip] of [[0, false], [.008, true]]) g.fill([[out + .002, L - .012], [out - .14, L - .012], [out - .14, L - .03], [out + .002, L - .15]], ([y, q]) => [x + k, y, q], {flip});
  g.at(place(...p), () => {
    g.mat('store/copper-dull'); g.turn([[0, .0], [.105, 0], [.105, .018], [.085, .03], [.085, .075], [.098, .085], [.098, .10], [.088, .10]], 20); g.turn([[.088, .335], [.098, .335], [.098, .35], [.075, .39], [.045, .415], [.045, .44], [.055, .445], [.055, .455], [.0, .47]], 20);
    // Blind back, from a little abaft the beam round by the inboard side; the glass looks ahead to two points abaft the beam.
    const arc = (a0, a1, r, zs) => zs.map(q => range(a0, a1, 14).map(d => [r(q) * Math.cos(d * Math.PI / 180), r(q) * Math.sin(d * Math.PI / 180), q])), from = -116.5, to = 4 /* the bars at both ends of the glass are 4 degrees thick on each side */, zs = range(.10, .335, 10);
    g.loft(arc(to, 360 + from,() => .092, [.10, .2175, .335]), {both: true});
    g.mat(side < 0 ? 'store/lantern-green' : 'store/lantern-red'); g.loft(arc(from, to, q => .086 + .010 * Math.sin((q - .10) / .235 * Math.PI) + .0025 * Math.cos(q * 270), zs), {both: true});
    // It burns: the light comes through the coloured glass only, and the black screens keep it from the other bow.
    g.lamp([0, 0, .2175], side < 0 ? GLOW.starboard : GLOW.port, 1.6, .03, {feed: `el/side-light/${side < 0 ? 'starboard' : 'port'}`});
    g.mat('store/copper-dull'); for (const d of [from, to]) g.tube([[.096 * Math.cos(d * Math.PI / 180), .096 * Math.sin(d * Math.PI / 180), .10], [.096 * Math.cos(d * Math.PI / 180), .096 * Math.sin(d * Math.PI / 180), .335]], .006, 6);
  });
}
// Foot of the lantern. Rule for steamers of 1910 (article 2): seen from right ahead to two points abaft
// the beam on its own side, and by screens three feet long before it not across the bow. The recess is closed before it by
// the wall of the cab: so its middle stands .03 outside that wall. At .13 within, as it was, it was dark for 9 degrees on the bow.
export const lantern = ({x0, out, z, lo}) => [x0 + .30, out - .03, z + lo];
