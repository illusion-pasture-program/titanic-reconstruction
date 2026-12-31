// What sits on the rudder head: toothed quadrant, working tiller with springs and tie-bar, spare
// tiller, the stock itself and its bearing on the deck. Measures from Fig. 139, plan about the
// stock at px 1112/870, side view about px 1661; 213 px to the metre.
import {Q, STOCK, STOCK_R, SHAFT_U, HALF_W, R, deckAt} from './numbers.mjs';
import {place, PI, TAU, aim, drum, studs, slab, box, hex, ring, soft, SIDE, rodTo, CAST, DARK, BRIGHT, FORGED, NUT, BRONZE, OILED, TEETH} from './shapes.mjs';

const RAD = PI / 180, pol = (r, d) => [r * Math.cos(d * RAD), r * Math.sin(d * RAD)];
const forms = p => ({far: p.with.form === 'far', near: p.with.form === 'near'});
// Heights over the crankshaft: the bosses lie on one another on the stock, as the side view has them.
export const BOSS = {tiller: [.33, .93], quadrant: [.935, 1.36], spare: [1.365, 1.775], top: 1.845, r: 1.17 / 2 + .0};
export const PINS = {outer: [3.38, 36.4], inner: [3.39, 31.5], end: [3.38, 63.6], centre: [3.21, 3.4]}; // radius and degrees of the pins of the springs, on tiller and quadrant
export const TILLER = 33.9, RIM = {in: 3.645, foot: .41};

// An arm of box section along a line from the stock: stations {r, w half width, z0, z1}.
function arm(g, deg, list, {seg = 0, flange = 0} = {}) {
  g.at(place(0, 0, 0, deg * RAD), () => {
    const e = .012, row = ({r, w, z0, z1}) => [[-w + e, z0], [w - e, z0], [w, z0 + e], [w, z1 - e], [w - e, z1], [-w + e, z1], [-w, z1 - e], [-w, z0 + e]].map(([y, z]) => [r, y, z]);
    const rows = list.map(row); g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5, 6, 7, 8]});
    const end = rows.at(-1), n = end.map(p => g.vertex(p, [1, 0, 0], [p[1], p[2]])); for (let i = 1; i < 7; i++) g.tri(n[0], n[i], n[i + 1]);
    // Flanges above and below make an I of it.
    if (flange) for (const s of [0, 1]) g.loft(list.map(({r, w, z0, z1}) => { const z = s ? z1 : z0, f = w + flange, t = .035; return [[-f, z - (s ? t : 0)], [f, z - (s ? t : 0)], [f, z + (s ? 0 : t)], [-f, z + (s ? 0 : t)]].map(([y, q]) => [r, y, q]); }), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
  }); void seg;
}
const boss = (g, r, [a, b], n) => g.turn([[STOCK_R + .001, a], [r - .015, a], [r, a + .015], [r, b - .015], [r - .015, b], [STOCK_R + .001, b]], n);
const zq = r => .63 + (1.145 - .63) * Math.min(1, Math.max(0, (3.3 - r) / 2.7)); // middle of an arm of the quadrant

export function drawQuadrant(g, p) {
  const {far, near} = forms(p), n = far ? 16 : near ? 48 : 32;
  p.move('rudder', () => {
    g.mat(TEETH); p.works.teeth(g, 'rudder', {link: 'quadrant and pinion', from: -66.3, to: 66.3, rim: .07, points: near ? 5 : 3, far});
    g.at(place(STOCK, 0, 0), () => {
      g.mat(CAST); const A = Array.from({length: far ? 13 : 37}, (_, i, m = far ? 12 : 36) => -66.3 + 132.6 * i / m), arc = (r0, r1, z0, z1) => { const P = [[r0, z0], [r1, z0], [r1, z1], [r0, z1]]; g.loft(A.map(a => P.map(([r, z]) => [...pol(r, a), z])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); for (const [a, s] of [[A[0], -1], [A.at(-1), 1]]) { const v = P.map(([r, z]) => g.vertex([...pol(r, a), z], [-s * Math.sin(a * RAD), s * Math.cos(a * RAD), 0], [r, z])); if (s > 0) { g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]); } else { g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } } };
      // Rim: teeth above, a web behind them, a flange inward at the foot and one on top.
      arc(3.66, 3.712, Q.z - Q.width / 2 + .004, Q.z + Q.width / 2 - .004); arc(3.52, 3.80, RIM.foot, Q.z - Q.width / 2 - .001); arc(3.56, 3.665, Q.z + Q.width / 2 - .045, Q.z + Q.width / 2 - .006);
      boss(g, .52, BOSS.quadrant, n); if (!far) { for (const z of [1.035, 1.26]) { g.at(place(0, 0, 0), () => g.turn([[.519, z - .02], [.535, z - .015], [.535, z + .015], [.519, z + .02]], n)); } }
      // A middle arm and two at the ends.
      for (const d of [-60.5, 0, 60.5]) arm(g, d, [.42, 1.1, 2.0, 2.9, 3.3, 3.67].map(r => { const k = (r - .42) / 3.25, z = zq(r), t = .19 - .05 * k; return {r, w: d ? .10 - .03 * k : .13 - .04 * k, z0: Math.max(z - t, Q.z - .185), z1: z + t}; }), {flange: far ? 0 : .055});
      // Lugs with pins for the springs.
      for (const s of [1, -1]) for (const [r, d] of [PINS.end, PINS.centre]) { const a = s * d, [x, y] = pol(r, a); g.mat(CAST); for (const z of [.50, .745]) g.at(place(x, y, 0, a * RAD + (d > 9 ? 0 : 0)), () => g.at(place(0, 0, 0), () => slab(g, d > 9 ? soft([[-.075, -.075], [.30, -.12], [.30, .10], [-.075, .075]], far ? 0 : .06, 3) : soft([[-.09, -s * .26], [.09, -s * .26], [.075, s * .075], [-.075, s * .075]], far ? 0 : .06, 3), z - .022, z + .022, {step: 1}))); if (!far) { g.mat(OILED); g.at(place(x, y, 0), () => { drum(g, .034, .455, .79, 14); hex(g, [0, 0, .79], [0, 0, 1], .042, .04); }); } }
    });
  });
}

// Coil of square bar, ends ground flat, round a rod with an eye at each end and washers.
function spring(g, a, b, {far, near}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), z = .6225, M = aim([a[0], a[1], z], [b[0] - a[0], b[1] - a[1], 0]), r = .135, t = .026, from = .16, to = L - .16, turns = 8;
  g.at(M, () => {
    g.mat(FORGED); drum(g, .036, .03, L - .03, far ? 6 : 12, {step: 2}); if (far) { drum(g, .16, from, to, 10); return; }
    for (const q of [from - .03, to]) g.turn([[.036, q], [.178, q], [.178, q + .03], [.036, q + .03]], near ? 28 : 18); g.mat(NUT); g.turn([[.036, from - .075], [.062, from - .075], [.062, from - .031], [.036, from - .031]], 6); g.turn([[.036, to + .031], [.062, to + .031], [.062, to + .075], [.036, to + .075]], 6);
    g.mat(DARK); const m = turns * (near ? 18 : 12), rows = Array.from({length: m + 1}, (_, i) => { const k = i / m, q = k * turns * TAU, s = from + t + (to - from - 2 * t) * k, c = Math.cos(q), w = Math.sin(q); return [[r - t, s - t], [r + t, s - t], [r + t, s + t], [r - t, s + t]].map(([R, S]) => [R * c, R * w, S]); }); g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: false});
    g.mat(FORGED); for (const [q, d] of [[0, 1], [L, -1]]) g.at(place(0, 0, q), () => { g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [0, 0, 0], flip: false}, () => slab(g, ring(.068, 16), -.055, .055, {holes: [ring(.035, 12)]})); void d; });
  });
}
export function drawTiller(g, p) {
  const {far, near} = forms(p), n = far ? 14 : near ? 44 : 28;
  p.move('rudder', () => g.at(place(STOCK, 0, 0), () => {
    // Two forged arms, each with a boss of its own on the stock, one over the other.
    g.mat(FORGED); boss(g, .515, [BOSS.tiller[0], .6275], n); boss(g, .515, [.6325, BOSS.tiller[1]], n);
    for (const [s, z] of [[1, .775], [-1, .48]]) {
      const d = s * TILLER, mid = r => z + (.622 - z) * Math.min(1, Math.max(0, (r - .6) / 2.3)); arm(g, d, [.40, .9, 1.7, 2.5, 3.20].map(r => { const k = (r - .4) / 2.8, h = .135 - .055 * k; return {r, w: .15 - .045 * k, z0: mid(r) - h, z1: mid(r) + h}; }), {});
      // Head with two pins, one for each spring.
      g.at(place(0, 0, 0, d * RAD), () => { for (const q of [.522, .722]) slab(g, soft([[3.10, -.10], [3.32, -.20], [3.46, -.18], [3.46, .18], [3.32, .20], [3.10, .10]], far ? 0 : .06, 3), q - .025, q + .025, {step: 1}); });
      g.mat(OILED); if (!far) for (const [r, a] of [PINS.outer, PINS.inner]) { const [x, y] = pol(r, s * a); g.at(place(x, y, 0), () => { drum(g, .034, .47, .775, 14); hex(g, [0, 0, .775], [0, 0, 1], .042, .04); }); }
      const [oa, ob, ia, ib] = [PINS.outer, PINS.end, PINS.inner, PINS.centre].map(([r, a]) => pol(r, s * a)); spring(g, oa, ob, {far, near}); spring(g, ia, ib, {far, near}); g.mat(FORGED);
    }
    // Tie-bar: a flat bar on edge from arm to arm, bent round at the ends and bolted through.
    const half = 1.70 * Math.sin(TILLER * RAD), u = 1.70 * Math.cos(TILLER * RAD); g.mat(FORGED); slab(g, soft([[u - .20, -half - .12], [u - .36, -half - .30], [u + .02, -half - .42], [u + .17, -half - .10], [u + .17, half + .10], [u + .02, half + .42], [u - .36, half + .30], [u - .20, half + .12]], far ? 0 : .08, 4), .355, .405, {step: 1.2});
    if (!far) { g.mat(NUT); for (const s of [1, -1]) for (const r of [1.52, 1.86]) { const [x, y] = pol(r, s * TILLER); hex(g, [x, y, .355], [0, 0, -1], .034, .036); rodTo(g, [x, y, .40], [x, y, s > 0 ? .56 : .42], .02, 8); } g.mat(FORGED); const [x, y] = pol(1.70, TILLER); g.at(place(x, y, 0, TILLER * RAD), () => box(g, [-.24, -.12, .404], [.24, .12, .555], .008)); }
  }));
}
export function drawSpare(g, p) {
  const {far, near} = forms(p), n = far ? 14 : near ? 44 : 28;
  p.move('rudder', () => g.at(place(STOCK, 0, 0), () => {
    // Spare tiller: along the middle over the quadrant, pinned to two lugs on its middle arm if the springs fail.
    g.mat(FORGED); boss(g, .515, BOSS.spare, n); arm(g, 0, [.40, .75, 1.6, 2.5, 3.12].map(r => { const k = (r - .4) / 2.72, m = 1.57 - .47 * k, h = .20 - .085 * k; return {r, w: .16 - .055 * k, z0: m - h, z1: m + h}; }), {});
    g.at(SIDE(), () => {}); for (const w of [-.145, .105]) g.at(SIDE(), () => slab(g, soft([[2.72, .80], [3.02, .80], [2.97, 1.18], [2.77, 1.18]], far ? 0 : .06, 4), -w - .04, -w, {step: 1}));
    if (!far) { g.mat(NUT); g.at(aim([2.87, -.19, 1.06], [0, 1, 0]), () => drum(g, .05, 0, .38, 14)); hex(g, [2.87, .185, 1.06], [0, 1, 0], .07, .05); hex(g, [2.87, -.185, 1.06], [0, -1, 0], .07, .05); g.mat(BRIGHT); g.at(place(3.06, 0, 0), () => { drum(g, .032, .955, 1.24, 12); hex(g, [0, 0, 1.215], [0, 0, 1], .045, .04); }); }
  }));
}
// The stock from the dome of the rudder outside (underwater.mjs, z 18.38) up to its head, with keys.
export function drawStock(g, p) {
  const {far, near} = forms(p), foot = -2.99;
  p.move('rudder', () => g.at(place(STOCK, 0, 0), () => { g.mat(OILED); g.turn([[0, foot], [STOCK_R, foot], [STOCK_R, -.9], [STOCK_R, .2], [STOCK_R, BOSS.top - .02], [STOCK_R - .02, BOSS.top], [.05, BOSS.top], [.045, BOSS.top - .02], [0, BOSS.top - .02]], far ? 14 : near ? 48 : 32); if (!far) { g.mat(NUT); for (const a of [90, 270]) g.at(place(0, 0, 0, a * RAD), () => box(g, [STOCK_R - .05, -.05, .34], [STOCK_R + .018, .05, BOSS.top - .03], .004)); } }));
}
export function drawCarrier(g, p) {
  const {far, near} = forms(p), n = far ? 14 : near ? 44 : 28, zd = deckAt(STOCK);
  g.at(place(STOCK, 0, 0), () => {
    // Bearing of the rudder head in two halves with a cap fore and aft, three bolts to a side, on a plate;
    // gussets run down to the deck; below it a stuffing box round the stock.
    g.mat(CAST); const out = soft([[-.63, -.36], [-.45, -.55], [.45, -.55], [.63, -.36], [.63, .36], [.45, .55], [-.45, .55], [-.63, .36]], far ? 0 : .08, 4); slab(g, out, -.38, .22, {holes: [ring(STOCK_R + .012, far ? 14 : 32)], bevel: 0});
    slab(g, soft([[-.84, -.72], [.84, -.72], [.84, .72], [-.84, .72]], far ? 0 : .14, 5), zd - .01, zd + .05, {holes: [ring(STOCK_R + .012, far ? 14 : 32)]}); box(g, [-.60, -.52, zd + .045], [-.33, .52, -.375], 0); box(g, [.33, -.52, zd + .045], [.60, .52, -.375], 0); box(g, [-.60, .33, zd + .045], [.60, .52, -.375], 0); box(g, [-.60, -.52, zd + .045], [.60, -.33, -.375], 0);
    if (!far) {
      for (const [a, r, q] of [[0, .62, .80], [180, .62, .80], [90, .54, .69], [270, .54, .69]]) for (const o of [-.30, .30]) g.at(place(0, 0, 0, a * RAD), () => g.at(SIDE(), () => slab(g, [[r - .02, zd + .05], [q, zd + .05], [q, zd + .09], [r - .02, .10]], -o - .02, -o + .02, {step: 1})));
      g.mat(NUT); for (const w of [1, -1]) for (const u of [1, -1]) for (const z of [.12, -.07, -.26]) { g.at(place(0, 0, 0), () => hex(g, [u * .53, w * .47, z], [u * .55, w * .83, 0], .055, .055)); }
      g.mat(CAST); g.at(place(0, 0, .22), () => g.turn([[STOCK_R + .004, 0], [.42, 0], [.42, .045], [.40, .055], [STOCK_R + .004, .055]], n)); g.mat(BRONZE); g.at(place(0, 0, .275), () => g.turn([[STOCK_R + .002, 0], [.36, 0], [.36, .022], [STOCK_R + .002, .024]], n)); g.mat(NUT); g.at(place(0, 0, .26), () => studs(g, .385, 10, .014, .02));
      for (const [x, y] of [[-.74, -.62], [.74, -.62], [-.74, .62], [.74, .62], [0, .65], [0, -.65]]) hex(g, [x, y, zd + .05], [0, 0, 1], .03, .036);
    }
    g.mat(CAST); g.turn([[STOCK_R + .004, zd - .33], [.36, zd - .33], [.38, zd - .30], [.44, zd - .02], [.44, zd]], n);
  });
}
void SHAFT_U; void HALF_W; void R;
