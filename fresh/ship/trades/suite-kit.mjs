// Shared joinery of the better staterooms of B deck: oak dado with veneered or
// raised panels, braid, casings, pilasters, doors, silk in frames, and the parts
// of a moulded ceiling. Every size is a parameter; what stands as default was
// read in one of Titanic's own pictures, named beside it. The rooms themselves
// are in suite-rooms.mjs.
//
// Frame of a wall as in rooms/restaurant-lib.mjs: x along it, to the LEFT of the
// viewer, y into the room, z up from the floor. Metres. Ornament is drawn, not
// built: textures/suites.py, with suites.json for its places.
import {readFileSync} from 'node:fs';
import {place, mix, clamp} from '../core.mjs';
import {range, rect, frame, face, strip, free, sheet} from '../rooms/restaurant-lib.mjs';
import {lock} from './first-kit.mjs';

export const PI = Math.PI;
const J = JSON.parse(readFileSync(new URL('../../textures/suites.json', import.meta.url), 'utf8'));
export const AT = J.at, CLOTH = J.cloth;

// --- drawn ornament ------------------------------------------------------------
// A band carried along a path, from outline point a to b.
export function run(g, name, path, a, b, {closed = false, up = [0, 0, 1], step, mat = 'suiteOrn', long = 1} = {}) {
  const from = g.uv.length, W = Math.hypot(b[0] - a[0], b[1] - a[1]), t = AT[name], L = t.mm[0] / 1000 * long, mine = g.material;
  g.mat(mat); g.mould([a, b], path, {closed, up, step});
  for (let i = from; i < g.uv.length; i += 2) { const w = g.uv[i], far = g.uv[i + 1]; g.uv[i] = far / L; g.uv[i + 1] = mix(t.v[0], t.v[1], clamp(w / W)); }
  g.material = mine;
}
// Round an outline on the wall: its outer edge `off` out from it, `w` broad inwards.
export const runOn = (g, name, pts, y, off, w, {closed = true, mat, h = .001} = {}) => run(g, name, pts.map(([x, z]) => [x, y, z]), [off, h], [off - w, h], {up: [0, 1, 0], closed, mat});
export const across = (g, name, a, b, top, w, y = 0, o = {}) => b - a > .02 && runOn(g, name, [[a, top], [b, top]], y, 0, w, {closed: false, ...o});
export const upright = (g, name, x, z0, z1, w, y = 0, o = {}) => z1 - z0 > .02 && runOn(g, name, [[x, z0], [x, z1]], y, 0, w, {closed: false, ...o});
// One drawn piece. `v` takes a part of its height, 0 its foot; `turned` upside down.
export function piece(g, name, x0, z0, x1, z1, y = .0015, {v: [p, q] = [0, 1], mat = 'suiteOrn', step = .15, turned = false} = {}) {
  const {u, v} = AT[name], mine = g.material, V = t => mix(v[0], v[1], t); g.mat(mat);
  g.fill([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ([x, z]) => [x, y, z], {flip: true, step, uv: ([x, z]) => { const s = (x - x0) / (x1 - x0), t = (z - z0) / (z1 - z0); return [mix(u[1], u[0], turned ? 1 - s : s), V(mix(p, q, turned ? 1 - t : t))]; }});
  g.material = mine;
}
// The turned flower alone, round or oval, without the square of wood it is drawn on.
export function boss(g, cx, cz, w, h, y, mat = 'suiteOrn') {
  const {u, v} = AT.rose, mine = g.material, q = 32 / 84, mid = [(u[0] + u[1]) / 2, (v[0] + v[1]) / 2], P = range(0, 2 * PI, 20).slice(0, -1).map(t => [cx - w / 2 * Math.sin(t), cz + h / 2 * Math.cos(t)]); g.mat(mat);
  g.fill(P, ([x, z]) => [x, y, z], {flip: true, step: .05, uv: ([x, z]) => [mid[0] - (x - cx) / w * 2 * q * (u[1] - u[0]), mid[1] + (z - cz) / h * 2 * q * (v[1] - v[0])]}); g.material = mine;
}
// Four veneers meeting in the middle in a dark band. A tall one keeps its two
// ends, and the strip between them is as long as it has to be.
export function veneer(g, x0, z0, x1, z1, y) {
  const w = x1 - x0, h = z1 - z0; if (h < 1.05 * w) return piece(g, 'veneerUp', x0, z0, x1, z1, y);
  const e = Math.min(h / 2, w * 155 / 230); piece(g, 'veneerLow', x0, z0, x1, z0 + e, y, {v: [0, .5]}); piece(g, 'veneerLow', x0, z1 - e, x1, z1, y, {v: [.5, 1]});
  if (h > 2 * e + .004) piece(g, 'veneerLow', x0, z0 + e, x1, z1 - e, y, {v: [.5, .5], step: .3});
}

// --- panels --------------------------------------------------------------------
// The board stands on y; panels lie in holes of it. Offsets run outwards.
const SUNK = [[.004, 0], [.002, .005], [-.004, .005], [-.010, -.003], [-.014, -.008]];
// A veneered panel, as in B-57 and B-63: its band begins inside the moulding.
export function veneered(g, k, [x0, z0, x1, z1], y = 0) { g.mat(k.wood); frame(g, rect(x0, z0, x1, z1), y, SUNK); veneer(g, x0 + .013, z0 + .013, x1 - .013, z1 - .013, y - .008); }
// A raised panel, as in B-59: a quirk, a broad slope down, and the field standing on it.
export function raised(g, k, [x0, z0, x1, z1], y = 0, {slope = .040, step = .016} = {}) {
  const d = slope, i = d + step; g.mat(k.wood);
  frame(g, rect(x0, z0, x1, z1), y, [[.006, 0], [.004, .006], [-.003, .006], [-.006, .001], [-d, -.013], [-d, -.004], [-d - .004, -.001], [-i, -.004]]);
  face(g, x0 + i, z0 + i, x1 - i, z1 - i, y - .004);
}
// Columns of a dado: as many as fit nearest to `pitch`, `gap` between two.
export function columns(a, b, pitch, gap, edge = gap * .75) { const n = Math.max(1, Math.round((b - a - 2 * edge + gap) / pitch)), q = (b - a - 2 * edge + gap) / n; return range(0, n - 1, Math.max(1, n - 1)).slice(0, n).map(i => [a + edge + i * q, a + edge + (i + 1) * q - gap]); }

// Oak dado. `rows` are the heights of its panels, `draw` one of the two above.
export function dado(g, k, a, b, {cap, rows, pitch = .325, gap = .064, edge = gap * 1.35, draw = veneered, y = 0, cols, low = .145} = {}) {
  if (b - a < .03) return; const C = b - a < .2 ? [] : cols ?? columns(a, b, pitch, gap, edge), holes = C.flatMap(([p, q]) => rows.map(([u, v]) => [p, u, q, v]));
  g.mat(k.wood); g.fill([[a, 0], [b, 0], [b, cap], [a, cap]], ([x, z]) => [x, y, z], {flip: true, step: .35, rows: [.02, low + .02, ...rows.flatMap(([u, v]) => [u - .02, v + .02]), cap - .05], holes});
  for (const h of holes) draw(g, k, h, y);
  g.at(place(0, y, 0), () => { g.mat(k.wood); strip(g, a, b, 0, [[0, 0], [.018, 0], [.018, low - .025], [.012, low - .010], [.004, low - .004], [0, low]]); });
}
// Cap and frieze of the dado of B-57 and B-63: a plain board between two
// chequered lines, a nosing under it. H1724, both walls: cap 1.585, lines 1.525
// and 1.480, foot of the nosing 1.440 over the floor.
export function oakCap(g, k, a, b, {cap = 1.585, frieze = .123, y = 0} = {}) {
  if (b - a < .03) return;
  g.at(place(0, y, 0), () => {
    g.mat(k.wood); strip(g, a, b, cap, [[0, -.034], [.006, -.031], [.010, -.020], [.022, -.013], [.030, -.008], [.032, 0], [.028, .005], [0, .006]]); strip(g, a, b, cap - frieze, [[0, -.020], [.006, -.017], [.012, -.008], [.015, .002], [.012, .009], [.004, .012], [0, .012]]);
    across(g, 'chequer', a, b, cap - .054, .007, .0008); across(g, 'chequer', a, b, cap - frieze + .021, .007, .0008);
  });
}

// Open braid round a field of cloth, a flower in each corner. `sides` leaves out
// what is not there: r and l as the viewer has them, t and b.
export function braided(g, x0, z0, x1, z1, {w = .052, y = .002, sides = 'lrtb', knots = true} = {}) {
  const has = s => sides.includes(s), e = knots ? w : 0;
  if (has('t')) across(g, 'braid', x0 + (has('r') ? e : 0), x1 - (has('l') ? e : 0), z1, w, y); if (has('b')) across(g, 'braid', x0 + (has('r') ? e : 0), x1 - (has('l') ? e : 0), z0 + w, w, y);
  if (has('r')) upright(g, 'braid', x0, z0 + (has('b') ? e : 0), z1 - (has('t') ? e : 0), w, y); if (has('l')) upright(g, 'braid', x1 - w, z0 + (has('b') ? e : 0), z1 - (has('t') ? e : 0), w, y);
  if (knots) for (const [s, x] of [['r', x0], ['l', x1 - w]]) for (const [t, z] of [['b', z0], ['t', z1 - w]]) if (has(s) && has(t)) piece(g, 'knot', x - .003, z - .003, x + w + .003, z + w + .003, y + .0015);
}
// Cloth on the wall, one repeat to the layer. `cx`, `top`: where a repeat has its middle and its head.
export function cloth(g, mat, pts, y, {cx, top, holes, rows, step = .3} = {}) {
  const [W, H] = CLOTH[mat] ?? [1, 1], xs = pts.map(p => p[0]), c = cx ?? (Math.min(...xs) + Math.max(...xs)) / 2, t = top ?? Math.max(...pts.map(p => p[1]));
  g.mat(mat); g.fill(pts, ([x, z]) => [x, y, z], {flip: true, step, holes, rows, uv: ([x, z]) => [(c - x) / W + .5, (z - t) / H + 1]});
}

// --- doors ---------------------------------------------------------------------
// Casing of B-57 and B-63: reeds up the jamb, a rosette in each upper corner, a
// carved drop under it. `head` is its top, `o` the opening.
export function oakCase(g, k, o, {w = .100, head = 2.229, y = 0} = {}) {
  const {a, b, hi} = o;
  g.at(place(0, y, 0), () => {
    g.mat(k.wood); g.mould([[w, 0], [w, .022], [w - .004, .027], [w - .010, .027], [w - .014, .018], [.040, .018], [.036, .026], [.030, .029], [.024, .026], [.020, .016], [.010, .013], [.004, .009], [0, 0]], [[a, 0], [a, hi], [b, hi], [b, 0]].map(([x, z]) => [x, 0, z]), {up: [0, 1, 0]});
    g.box([a - w - .004, 0, hi + w - .006], [b + w + .004, .031, head], {bevel: .004, skip: '-y'});
    for (const [m, s] of [[a - w * .63, -1], [b + w * .63, 1]]) {
      const r = w * .23; piece(g, 'rose', m - r, hi + w * .63 - r, m + r, hi + w * .63 + r, .0188); piece(g, 'drop', m - r, hi - .280, m + r, hi + w * .30, .0188);
      g.mat(k.wood); for (const u of [-.013, 0, .013]) g.box([m + u - .0045, .012, .15], [m + u + .0045, .024, hi - .285], {bevel: .004, skip: '-y-z+z', step: .5});
      const x = s < 0 ? a - w - .003 : b - .004; g.box([x, 0, 0], [x + w + .007, .033, .145], {bevel: .004, skip: '-y-z'});
    }
  });
}
// Pilaster of B-59: carved head, strapwork and drop drawn, flutes below. `top`
// is its head over the floor, `foot` where it begins.
export function pilaster(g, k, x0, x1, top, {y = .020, foot = 0, base = .145, tall = .74 * (x1 - x0) / .118 * 1.15, band} = {}) {
  g.mat(k.wood); g.box([x0, 0, foot], [x1, y, top], {bevel: .002, skip: '-y-z', step: .4}); if (base) g.box([x0 - .005, 0, foot], [x1 + .005, y + .008, foot + base], {bevel: .004, skip: '-y-z'});
  piece(g, 'mask', x0, top - tall, x1, top, y + .001); const cuts = [foot + base, ...(band ? [band - .04, band + .04] : []), top - tall];
  for (let i = 0; i < cuts.length; i += 2) upright(g, 'oakflute', x0 + .002, cuts[i], cuts[i + 1], x1 - x0 - .004, y);
}
// Faces of a leaf, w by h, foot at 0, left edge (the viewer's right) at x = 0.
const board = (g, k, w, h, holes, rows = []) => { g.mat(k.wood); g.fill([[0, 0], [w, 0], [w, h], [0, h]], ([x, z]) => [x, 0, z], {flip: true, step: .35, rows, holes}); };
// B-57, B-63: three veneered panels, heights by H1724 alone (out/suites-b/held.py), less .008 under the leaf.
export function oakFace(g, k, w, h, {s = .078, rows = [[.205, .477], [.565, 1.636], [1.729, 1.995]]} = {}) {
  const H = rows.map(([u, v]) => [s, u, w - s, v]); board(g, k, w, h, H); for (const q of H) veneered(g, k, q);
}
// B-59, H1732: a pattern of seven fields over a plain lock rail and one raised panel.
export function fieldFace(g, k, w, h, {low: whole = true} = {}) {
  const s = .092, up = [1.114, 2.012], mid = [.930, 1.033], low = [.181, .853], c = w / 2, d = -.012;
  board(g, k, w, h, [[s, low[0], w - s, low[1]], [s + .05, mid[0], w - s, mid[1]], [s, up[0], w - s, up[1]]]);
  frame(g, rect(s, up[0], w - s, up[1]), 0, [[.005, 0], [.003, .005], [-.003, .005], [-.006, .001], [-.044, d + .003], [-.050, d]]);
  const x0 = s + .050, x1 = w - s - .050, z0 = up[0] + .046, z1 = up[1] - .042, m = (z0 + z1) / 2, B = .105, Z = .281, y1 = .003, bar = (a, u, b, v) => g.box([a, d, u], [b, y1 - .001, v], {bevel: .008, skip: '-y', step: .4});
  face(g, x0, z0, x1, z1, d); bar(c - .021, m + Z - .02, c + .021, z1 + .01); bar(c - .021, z0 - .01, c + .021, m - Z + .02);
  for (const [a, b] of [[x0 - .01, c - B + .02], [c + B - .02, x1 + .01]]) for (const z of [m + .078, m - .078]) bar(a, z - .029, b, z + .029);
  frame(g, rect(c - B, m - Z, c + B, m + Z), 0, [[0, d], [0, .001], [-.004, .005], [-.010, .005], [-.014, .001], [-.052, -.006], [-.056, -.002], [-.060, -.006]]); face(g, c - B + .060, m - Z + .060, c + B - .060, m + Z - .060, -.006);
  frame(g, rect(s + .05, mid[0], w - s, mid[1]), 0, [[.003, 0], [.001, .004], [-.003, .004], [-.008, -.004]]); face(g, s + .058, mid[0] + .008, w - s - .008, mid[1] - .008, -.004);
  if (whole) lowField(g, w, s, low);
}
function lowField(g, w, s, low) {
  frame(g, rect(s, low[0], w - s, low[1]), 0, [[.005, 0], [.003, .006], [-.004, .006], [-.008, 0], [-.046, -.012], [-.050, -.006], [-.056, -.006], [-.060, -.012], [-.118, .003], [-.122, .007], [-.128, .003], [-.134, -.002]]); face(g, s + .134, low[0] + .134, w - s - .134, low[1] - .134, -.002);
}
// B-64, H1729: white, two panels in frames of leaves, a tablet between them.
export function reliefFace(g, k, w, h, {rows = [[.225, .935], [1.112, 2.081]]} = {}) {
  const s = (w - .500) / 2, R = rows.map(([u, v]) => rect(s, u, w - s, v)); board(g, k, w, h, []);
  for (const p of R) { g.mat(k.wood); frame(g, p, 0, [[.002, 0], [0, .003], [-.034, .003], [-.036, 0]]); runOn(g, 'leaves', p, .003, 0, .034); }
  const c = w / 2; piece(g, 'arch', c - .20, rows[1][1] - .70, c + .20, rows[1][1] - .05, .0014); g.mat(k.wood); frame(g, rect(s, 1.000, w - s - .09, 1.075), 0, [[.002, 0], [0, .004], [-.004, .004], [-.007, 0]]); piece(g, 'tablet', c - .185, 1.008, c + .100, 1.068, .0012);
}
// B-60 and the backs of rooms not seen: two plain panels.
export function plainFace(g, k, w, h, {s = .10, rows = [[.22, .80], [1.00, 2.00]]} = {}) {
  const H = rows.map(([u, v]) => [s, u, w - s, v]); board(g, k, w, h, H); for (const [a, u, b, v] of H) { g.mat(k.wood); frame(g, rect(a, u, b, v), 0, [[.006, 0], [.003, .007], [-.004, .007], [-.012, -.003], [-.016, -.007]]); face(g, a + .015, u + .015, b - .015, v - .015, -.007); }
}
// A leaf in an opening through a wall .10 thick. `hung`: the edge with the hinges,
// 'a' or 'b' along x of this side. `front` and `back` draw the two faces; `y` is its middle.
export function hang(g, o, hung, k, front, back = [k, plainFace], {y: m = -.05, up = .97, head = .012, open = 0} = {}) {
  const w = o.b - o.a - .006, h = o.hi - head, T = .038, y = m + T / 2, away = hung === 'b' ? 'lo' : 'hi', other = away === 'lo' ? 'hi' : 'lo', [K, F] = front, [B, G] = back, pin = hung === 'b' ? o.b - .003 : o.a + .003;
  const all = () => {
    g.at(place(o.a + .003, y, .008), () => { F(g, K, w, h); lock(g, K, w, up, away); });
    g.at(place(o.b - .003, y - T, .008, PI), () => { G(g, B, w, h); lock(g, B, w, up, other); });
    g.mat(K.wood); g.quad([o.a + .003, y - T, .008], [0, T, 0], [0, 0, h], {step: .5}); g.quad([o.b - .003, y, .008], [0, -T, 0], [0, 0, h], {step: .5}); g.quad([o.a + .003, y - T, h + .008], [0, T, 0], [w, 0, 0], {step: .5});
    g.mat(K.lock); for (const z of [.24, h - .30]) g.at(place(pin, y + .004, z), () => g.turn([[0, -.052], [.006, -.048], [.007, -.044], [.007, .044], [.006, .048], [0, .052]], 8));
  };
  g.leaf([o.a + .003, m], [o.b - .003, m], hung, () => { if (!open) return all(); const c = Math.cos(open), s = Math.sin(open), at = [pin, y + .004]; g.at({X: [c, s, 0], Y: [-s, c, 0], Z: [0, 0, 1], o: [at[0] - c * at[0] + s * at[1], at[1] - s * at[0] - c * at[1], 0], flip: false}, all); });
}
// Sides of the opening, from this face back to `y0`, and the pale strip on its floor.
export function jambs(g, o, mat, y0 = -.05, y1 = 0) {
  g.mat(mat); g.quad([o.a, y0, 0], [0, y1 - y0, 0], [0, 0, o.hi], {step: .6}); g.quad([o.b, y1, 0], [0, y0 - y1, 0], [0, 0, o.hi], {step: .6}); g.quad([o.a, y0, o.hi], [0, y1 - y0, 0], [o.b - o.a, 0, 0], {step: .6}); g.box([o.a, y0, 0], [o.b, y1 + .004, .015], {bevel: .003, skip: '-z'});
}
// Slotted plate that lets air through the partition over a door: B-57, H1724, .46 by .135 with 19 slots.
export function airPlate(g, x, z, {w = .46, h = .135, n = 19, mat = 'store/enamel-white', y = 0} = {}) {
  const a = x - w / 2, b = x + w / 2, q = (w - .05) / n; g.mat('dark'); face(g, a + .01, z - h / 2 + .01, b - .01, z + h / 2 - .01, y + .0008); g.mat(mat);
  g.fill([[a, z - h / 2], [b, z - h / 2], [b, z + h / 2], [a, z + h / 2]], ([u, v]) => [u, y + .005, v], {flip: true, step: 9, holes: range(0, n - 1, n - 1).map(i => [a + .025 + (i + .27) * q, z - h / 2 + .022, a + .025 + (i + .73) * q, z + h / 2 - .022])}); frame(g, rect(a, z - h / 2, b, z + h / 2), y, [[.004, 0], [.003, .008], [-.004, .008], [-.006, .005]]);
}

// --- silk in frames --------------------------------------------------------------
// B-64: a frame of leaves .034 broad round the silk; x and z are its outer edge.
export function silkLeaves(g, k, mat, x0, z0, x1, z1, o = {}) { const p = rect(x0, z0, x1, z1), e = .034; g.mat(k.wood); frame(g, p, 0, [[.003, 0], [0, .006], [-e, .006], [-e - .003, .002]]); runOn(g, 'leaves', p, .006, 0, e); if (mat) cloth(g, mat, rect(x0 + e, z0 + e, x1 - e, z1 - e), .002, o); }
// B-60: a round moulding whose upper corners step in and turn, carved leaves outside them.
// The figure of the damask stands .10 higher than the head of its repeat (H1726).
export function silkShaped(g, k, mat, x0, z0, x1, z1, o = {}) {
  const w = Math.min(.14, (x1 - x0) * .28), q = w * .16, r = w - q, L = range(0, PI / 2, 7).map(t => [w - r * Math.cos(t), w - r * Math.sin(t)]);      // in from the side, down from the head
  const p = [[x0, z0], [x0, z1 - w], ...L.map(([u, v]) => [x0 + u, z1 - v]), [x0 + w, z1], [x1 - w, z1], ...[...L].reverse().map(([u, v]) => [x1 - u, z1 - v]), [x1, z1 - w], [x1, z0]];
  cloth(g, mat, p, .002, {top: z1 + .10, ...o}); g.mat(k.wood); frame(g, p, 0, [[.022, 0], [.021, .008], [.015, .012], [.010, .009], [.006, .013], [0, .015], [-.005, .012], [-.007, .003]]);
  for (const [x, s] of [[x0, 1], [x1, -1]]) { const a = s > 0 ? [x - .010, x + w * .72] : [x - w * .72, x + .010], {u, v} = AT.corner; g.mat('suiteOrnDark'); const tri = s > 0 ? [[a[0], z1 - w * .72], [a[1], z1 + .010], [a[0], z1 + .010]] : [[a[1], z1 + .010], [a[0], z1 + .010], [a[1], z1 - w * .72]]; g.fill(s > 0 ? tri : [[a[1], z1 - w * .72], [a[1], z1 + .010], [a[0], z1 + .010]], ([X, Z]) => [X, .0165, Z], {flip: true, step: .2, uv: ([X, Z]) => { const t = (X - a[0]) / (a[1] - a[0]); return [mix(u[0], u[1], s > 0 ? t : 1 - t), mix(v[0], v[1], clamp((Z - (z1 - w * .72)) / (w * .72 + .010)))]; }}); }
}

// --- ceilings ----------------------------------------------------------------------
// Heights over the floor. A path runs clockwise from above, and offsets go inwards.
export function overhead(g, at) {
  const O = {closed: true, step: .3}, P = pts => pts.map(([x, y]) => at(x, y, 0));
  const box = (x0, y0, x1, y1, q = 0) => [[x0 + q, y1 - q], [x1 - q, y1 - q], [x1 - q, y0 + q], [x0 + q, y0 + q]];
  // Outlines laid each along a line of its own, so that wide ones meet in a clean mitre.
  const inset = (pts, q) => pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], n = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [(t[1] - s[1]) / l, -(t[0] - s[0]) / l]; }, u = n(a, p), v = n(p, b), m = [u[0] + v[0], u[1] + v[1]], k = 2 / (m[0] ** 2 + m[1] ** 2) * q; return [p[0] + m[0] * k, p[1] + m[1] * k]; });
  return {
    box, inset,
    down: (pts, z, step = .25, o = {}) => g.fill([...pts].reverse(), ([x, y]) => at(x, y, z), {flip: true, step, ...o}),
    mould: (pts, prof, {closed = true, step = .3} = {}) => { const b = closed ? prof[0][0] : 0; g.mould(prof.map(([a, z]) => [a - b, z]), P(b ? inset(pts, b) : pts), {closed, step}); },
    band: (name, pts, a, w, z, {closed = true, step = .3, mat} = {}) => run(g, name, P(closed && a ? inset(pts, a) : pts), [closed ? 0 : a, z], [w + (closed ? 0 : a), z], {closed, step, mat}),
    // The same band standing on an upright face, `a` out from the wall, between two heights.
    upright: (name, pts, a, z0, z1, {step = .3, mat} = {}) => run(g, name, P(inset(pts, a)), [0, z0], [.002, z1], {closed: true, step, mat}),
    // A drawn piece lying on the ceiling round c, w by h along x and y, turned by t.
    lay: (name, c, w, h, z, t = 0, mat = 'suiteOrn') => { const {u, v} = AT[name], C = Math.cos(t), S = Math.sin(t); g.mat(mat); g.fill([[0, 0], [1, 0], [1, 1], [0, 1]], ([a, b]) => { const x = (a - .5) * w, y = (b - .5) * h; return at(c[0] + x * C - y * S, c[1] + x * S + y * C, z); }, {flip: true, step: .5, uv: ([a, b]) => [mix(u[0], u[1], a), mix(v[0], v[1], b)]}); },
    O,
  };
}
export {sheet, rect, frame, face, strip, free, range};
