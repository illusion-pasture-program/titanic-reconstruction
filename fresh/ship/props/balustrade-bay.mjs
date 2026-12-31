// One bay of the balustrade of the forward grand staircase: wrought iron
// scrolls and ovals between uprights, with bronze leaves, roses and garlands.
//
// Read from Rau's two plates of the Olympic, 1911, in the scans of 13,235 and
// 8,468 dots of the Library of Congress. Sizes are in metres about the middle
// of the bay: `w` to the right of who looks at its front, `v` up from the foot.
// Which parts stand in a bay of which breadth: plan(), and
// crew/props/balustrade-bay.md. The bronze is modelled in balustrade-bay.py.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const FORM = JSON.parse(readFileSync(fileURLToPath(new URL('_balustrade-bay.json', import.meta.url)), 'utf8'));
// Dull on the face and lit along its edges in every print (stairs-rau-2 29): painted, not stove varnish.
const IRON = 'store/black-paint', TAU = Math.PI * 2, H = .565;
// Flat bars, hardly deeper than broad: in Rau's plate of 13,235 dots a scroll seen
// aslant shows a side no broader than its face (stairs-rau 18, stairs-rau-3 34). It was .022.
const BAR = .013, DEEP = .012, MID = .272;
// Heights of the middles of the bars. A square is 95 mm outside: its head
// stands above the rail, and its foot turns in to the upright.
const TOP = {rail: .4925, head: .530, turn: .448}, LOW = {rail: .072, head: .035, turn: .117};
const HALF = .041, SIDE = .0125, ROSE = [.076, .489];

// Lines of the long scrolls on the plate of the boat deck, straightened:
// .595 mm a dot, middle of the bay at 1644, foot at 972.
const plate = s => s.split(' ').map(p => { const [x, y] = p.split(',').map(Number); return [(1644 - x) * .000595, (972 - y) * .000595]; });
const SCROLL = [
  {line: plate('1427.5,184 1352.5,277.5 1302.5,380 1245,510 1185,640 1111,747.5 1017.5,821 910,840 825,812.5 754,754 715,680 704,600 728,532.5 782.5,495 840,488.5 902.5,507.5 948.5,552.5 964,602.5 945,652.5 897.5,673 854,657.5 833,620 846,586.5 877.5,578 896,592.5'), wide: [.0135, .0135, .013, .011]},
  {line: plate('887.5,632.5 911,602.5 885,565 840,557 799,585 785,622.5 796,662.5 842.5,715 910,740 990,722.5 1057.5,657.5 1102.5,565 1114,480 1106,410 1086,327.5 1046.5,259 983.5,203 910,178 830,183 757.5,221 712.5,282.5 702.5,345 737.5,404 804,431 866,410 888,357.5 868,314 827,301 803,321 811,344'), wide: [.010, .013, .0135, .013, .010]},
  {line: plate('1116,440 1122,350 1139,270 1180,211 1235,182 1296,194 1336,236 1333,290 1282.5,323 1239,305 1224,269 1240,243 1266,240'), wide: [.0035, .0125, .013, .013, .012, .011, .010]}];   // runs out into the other bar
const EYES = [[...plate('873,605')[0], .0136], [...plate('825,338.5')[0], .0126], [...plate('1266,262.5')[0], .0103]];
const COILS = [[.462, .30, .150], [EYES[2][0], EYES[2][1], .060]];     // what stands upright and round on a slope
const INNER = .562;                                                      // the rose upright beside the scrolls in a bay 2.0 m long
// Knots of a garland and the breadth of its links, from the bow to the rail.
// Four buds and a tassel, on the level (Rau, boat deck; H1579) as on the rake (Rau, A deck).
const KNOTS = plate('1500,196 1408,303 1352,455 1308,602 1228,765 1068,866'), LINKS = [.0145, .0190, .0215, .0245, .0265];
// Half breadths, against the medallion beside them: square on (boat deck) the buds come
// to 32, 42, 47, 55 and 58 mm, on the upper raking bay the thickest to a third of the
// medallion, about 45. Taken between the two. They were .016 to .0325.

// Which end, where its uprights stand, and how far the scrolls have to reach.
export function plan(W, ends = 'auto') {
  const h = W / 2;
  // 1.50: the raking bay beside the clock, 1.34 on the level in an opening .87 of the
  // full height, has its medallions at both ends (H1577); so has every length in H1597.
  if (ends === 'auto') ends = W >= 1.96 ? 'double' : W >= 1.50 ? 'single' : W >= 1.25 ? 'key' : W >= .45 ? 'none' : W >= .33 ? 'medal' : 'stem';
  const cell = {bow: .680, double: .447, single: .378, key: .196, none: .066}[ends];
  if (!cell) return {ends, h};
  // What a bay has more or less than its natural breadth goes for a quarter
  // to the ends and for the rest to the scrolls. The castings keep their size.
  const more = h - cell - INNER, off = cell + Math.max(ends === 'none' ? 0 : -.030, Math.min(.12, more * .25)), R = h - off;
  return {ends, h, R, off, grow: off - cell, scroll: R > .40, keys: R > .40};
}

export default {
  name: 'balustrade-bay', label: 'Wrought-iron and bronze balustrade, one bay',
  evidence: 'Rau 1911, Olympic: LC-DIG-ds-10900 (A deck) and ds-10000 (boat deck); short bay: balustrade of the Olympic at the White Swan, Alnwick; "wrought iron scroll work ... occasional touches of bronze in the form of flowers and foliage": The Shipbuilder 1911, p. 69',
  status: 'sister', ship: 'Olympic',
  note: 'Design, rhythm and heights from Rau. Bays 1.0 to 1.25 m, and how far a scroll gives in a bay of another length, are inferred. Depth of the bars about 22 mm, read from their sides. Gilding of the bronze inferred from its lightness on the plates.',
  mount: 'floor', budget: 5400, wear: 1,
  material: IRON,
  // rake: rise of the slope it is to be sheared to. Ovals, roses and scrolls are
  // then drawn leaning the other way, so that they stand upright on the stair.
  // fine: 2 within 6 m, 1 the usual form, 0 beyond 15 m.
  options: {width: 2, ends: 'auto', rake: 0, fine: 1},
  look: [0, 0, .28],
  as: ['stairs/bay'],
  photos: [
    {file: 'found/balustrade-bay/rau-main-stairway-loc-master-8468.tif', crop: [4800, 4700, 8100, 6100], note: 'Boat deck, Olympic 1911', light: 'lamp'},
    {file: 'found/balustrade-bay/rau-grand-stairway-second-landing-loc-master-13235.tif', crop: [9250, 2600, 11800, 4900], note: 'A deck, raking bay, Olympic 1911', light: 'lamp'}],
  // The budget near is the lead's: 16,000 a long bay, 20,000 the after stair's with three bows.
  forms: {near: {at: 6, with: {fine: 2}, budget: 20000}, far: {at: 15, with: {fine: 0}, budget: 2600}},   // up to 2,000, with three bows 2,500

  draw(g, p) { new Bay(g, p).draw(); },
};

class Bay {
  constructor(g, p) {
    this.g = g; this.p = p; this.fine = p.with.fine > 1; this.level = 2 - p.with.fine; this.W = p.with.width; this.m = -p.with.rake;
    this.plan = plan(this.W, p.with.ends);
    if (this.plan.scroll) this.fit(this.plan.R);
  }
  // One of three: near, usual, far.
  of(...a) { return a[this.level]; }
  // Seen from the front: depth, breadth, height. `about` is the breadth where
  // a round thing stands: it keeps its shape when the bay is sheared.
  P(x, w, v, about) { return [x, w, about === undefined ? v : v - this.m * (w - about)]; }

  // Scrolls for a bay of another length: what lies between the coils gives most,
  // the coils themselves little, so that they stay round. It gives softly, or
  // the bars would show a corner.
  fit(R) {
    const a = .12, N = 200, d = (INNER - a) / N, soft = (w, p, q) => { const e = .060, s = t => { const x = Math.min(1, Math.max(0, t / e + .5)); return x * x * (3 - 2 * x); }; return s(w - p) * s(q - w); };
    const coil = w => Math.max(soft(w, .188, .298), soft(w, .360, .60)), k = (R - a) / (INNER - a), least = k > 1 ? .30 : .55;
    let own = 0; const free = Array.from({length: N}, (_, i) => { const f = 1 - coil(a + (i + .5) * d); own += f; return f; }), extra = (k - 1) * N * (1 - least) / own, at = [a];
    for (const f of free) at.push(at.at(-1) + d * (1 + (k - 1) * least + extra * f));
    this.along = w => { const i = (w - a) / d; if (i <= 0) return w; const j = Math.min(N - 1, Math.floor(i)); return at[j] + (at[j + 1] - at[j]) * (i - j); };
  }
  // A point of the scrolls. Near an eye it is held upright, further off less.
  S(x, [w, v], s, at) {
    const W = this.along(w); let d = 0, sum = 0;
    if (this.m) {
      for (const [cw, cv, r] of COILS) { const q = Math.min(1, Math.max(0, Math.hypot(w - cw, (v - cv) * .8) / r - .55) / .75), f = (1 - q * q * (3 - 2 * q)); sum += f; d += f * (W - this.along(cw)); }
      if (sum > 1) d /= sum;
    }
    void at; return [x, s * W, v - this.m * s * d];
  }

  // A flat bar on edge along a line of [w, v]; `lift(x, [w, v])` puts it in place.
  bar(line, wide, lift, {closed = false, deep = DEEP, ends = true} = {}) {
    const n = line.length, rows = [], w = typeof wide === 'number' ? () => wide : t => { const f = t * (wide.length - 1), i = Math.min(wide.length - 2, Math.floor(f)); return wide[i] + (wide[i + 1] - wide[i]) * (f - i); };
    const get = i => closed ? line[(i + n) % n] : line[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n + (closed ? 1 : 0); i++) {
      const a = get(i - 1), b = get(i), c = get(i + 1), u = way(a, b) ?? way(b, c), q = way(b, c) ?? u, t = [u[0] + q[0], u[1] + q[1]], l = Math.hypot(...t) || 1;
      const k = w(i / (n - 1)) / 2 / Math.max(.5, l / 2), N = [-t[1] / l * k, t[0] / l * k], x = deep / 2;
      rows.push([lift(-x, [b[0] - N[0], b[1] - N[1]]), lift(x, [b[0] - N[0], b[1] - N[1]]), lift(x, [b[0] + N[0], b[1] + N[1]]), lift(-x, [b[0] + N[0], b[1] + N[1]])]);
    }
    return this.skin(rows, ends && !closed);
  }
  skin(rows, caps) {
    // Beyond 15 m a bar is thinner than a dot: three sides do for four.
    if (this.level > 1) rows = rows.map(q => [q[0], q[1], q[2].map((v, k) => (v + q[3][k]) / 2)]);
    const g = this.g, mid = q => [0, 1, 2].map(k => q.reduce((s, p) => s + p[k], 0) / q.length), [a, b] = rows, n = cross(sub(a[1], a[0]), sub(b[0], a[0])), out = sub([0, 1, 2].map(k => (a[0][k] + a[1][k] + b[0][k] + b[1][k]) / 4), mid([...a.map((p, i) => p.map((v, k) => (v + b[i][k]) / 2))]));
    g.loft(rows, {closeU: true, creaseCol: [...a.keys(), a.length], flip: dot(n, out) < 0});
    if (caps) for (const [r, o] of [[rows[0], rows[1]], [rows.at(-1), rows.at(-2)]]) this.face(r, sub(mid(r), mid(o)));
  }
  // One flat face of four points, turned to `out`.
  face(q, out) {
    const g = this.g; let n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0]))); const turn = dot(n, out) < 0; if (turn) n = n.map(v => -v);
    // Laid out in metres on the face itself.
    const X = unit(cross(Math.abs(n[2]) > .8 ? [1, 0, 0] : [0, 0, 1], n)), Y = cross(n, X), v = q.map(p => g.vertex(p, n, [dot(p, X), dot(p, Y)])); if (turn) v.reverse();
    for (let i = 2; i < v.length; i++) g.tri(v[0], v[i - 1], v[i]);
  }
  // Rails, squares and uprights: straight bars, mitred at the corners. They
  // follow the slope.
  frame(points, closed = false, wide = BAR) {
    const n = points.length, h = wide / 2, x = DEEP / 2, N = [], g = this.g;
    const at = i => points[(i + n) % n], corner = i => {
      const u = closed || i > 0 ? way(at(i - 1), at(i)) : way(at(i), at(i + 1)), q = closed || i < n - 1 ? way(at(i), at(i + 1)) : u, k = h / Math.max(.3, 1 + u[0] * q[0] + u[1] * q[1]);
      return [-(u[1] + q[1]) * k, (u[0] + q[0]) * k];
    };
    for (let i = 0; i < n; i++) N.push(corner(i));
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n, a = points[i], b = points[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / this.of(.098, .098, .29))), rows = [];
      if (l < .001) continue;
      for (let s = 0; s <= k; s++) {
        const t = s / k, L = c => [a[0] + c * N[i][0] + (b[0] - a[0] + c * (N[j][0] - N[i][0])) * t, a[1] + c * N[i][1] + (b[1] - a[1] + c * (N[j][1] - N[i][1])) * t], [r, o] = [L(-1), L(1)];
        rows.push([[-x, ...r], [x, ...r], [x, ...o], [-x, ...o]]);
      }
      this.skin(rows, false);
      if (!closed && (i === 0 || i === n - 2)) { const r = i === 0 ? rows[0] : rows.at(-1), d = way(a, b), s = i === 0 ? -1 : 1; this.face(r, [0, d[0] * s, d[1] * s]); }
    }
    void g;
  }
  ring(w, v, rw, rv, n, wide = BAR, deep = DEEP) {
    this.bar(Array.from({length: n}, (_, i) => { const a = (i + .5) / n * TAU; return [w + rw * Math.cos(a), v + rv * Math.sin(a)]; }), wide, (x, [a, b]) => this.P(x, a, b, w), {closed: true, deep});
  }
  // A ball flattened a little, as forged: r out of the front, rw, rv.
  ball(w, v, rw, rv) {
    if (this.level > 1) return;                                            // a dot on the screen from there
    // A wider gap has a short bar through it.
    if (rw > .014) { this.bar([[w - rw, v], [w + rw, v]], .009, (x, [a, b]) => this.P(x, a, b), {deep: .012, ends: false}); rw = .0125; }
    if (rv > .025) { this.bar([[w, v - rv], [w, v + rv]], .009, (x, [a, b]) => this.P(x, a, b, w), {deep: .012, ends: false}); rv = .0135; }
    const N = this.fine ? 8 : 4, K = this.fine ? 4 : 2, g = this.g, rows = [], put = (a, q) => { const c = Math.cos(a), s = Math.sin(a); return g.vertex(this.P(.0115 * c * Math.cos(q), w + rw * c * Math.sin(q), v + rv * s, w), unit([c * Math.cos(q) / .0115, c * Math.sin(q) / rw, s / rv]), [q * .01, a * .01]); };
    const foot = put(-Math.PI / 2, 0), head = put(Math.PI / 2, 0);
    for (let i = 1; i < K; i++) rows.push(Array.from({length: N}, (_, j) => put(Math.PI * (i / K - .5), (j + .5) / N * TAU)));
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N; g.tri(foot, rows[0][k], rows[0][j]); g.tri(head, rows.at(-1)[j], rows.at(-1)[k]);
      for (let i = 0; i < K - 2; i++) { g.tri(rows[i][j], rows[i][k], rows[i + 1][k]); g.tri(rows[i][j], rows[i + 1][k], rows[i + 1][j]); }
    }
  }
  // The solid pin in the eye of a scroll.
  pin([w, v, r], s) {
    if (this.level > 1) return;
    const g = this.g, N = this.fine ? 12 : 6, x = DEEP / 2 + .001, o = this.along(w) * s, d = this.S(0, [w, v], s)[2], at = (k, a) => this.P(k, o + r * Math.cos(a), d + r * Math.sin(a), o);
    for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, n = q => [0, Math.cos(q), Math.sin(q)], q = [g.vertex(at(-x, a), n(a), [0, a * r]), g.vertex(at(-x, b), n(b), [0, b * r]), g.vertex(at(x, b), n(b), [x * 2, b * r]), g.vertex(at(x, a), n(a), [x * 2, a * r])]; g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); }
    for (const k of [x, -x]) this.face(Array.from({length: N}, (_, i) => at(k, i / N * TAU)), [k, 0, 0]);
  }

  // A casting on both faces: the same picture from before and behind.
  cast(name, w, v, {kw = 1, kv = kw, kx = 1, stand = 0, about} = {}) {
    // Three bows and garlands in one bay: from 6 m on the small castings take the far form.
    const f = FORM[name + this.of('', this.plan.ends === 'bow' && (name === 'foot' || w) ? '~~' : '~', '~~')], g = this.g, s = this.p.sheet(name); g.mat(s.mat);
    for (const side of [1, -1]) for (const half of f.half ? [1, -1] : [1]) {
      const v0 = f.v.map(([a, b, h], i) => {
        const c = a * half * kw * .001, [na, nb, nh] = f.n[i], m = about === undefined ? 0 : this.m, nz = nb / kv;
        return g.vertex(this.P(side * (h * kx * .001 + stand), w + side * c, v + b * kv * .001, about), unit([side * nh / kx, side * na * half / kw + m * nz, nz]), s.uv(a + f.at[0], b + f.at[1]));
      });
      for (const [a, b, c] of f.t) if (half > 0) g.tri(v0[a], v0[b], v0[c]); else g.tri(v0[a], v0[c], v0[b]);
    }
    g.mat(IRON);
  }
  medal(w) { this.cast('medal', w, MID, {about: w}); }
  roses(w) { for (const v of ROSE) this.cast('rose', w, v, {kw: .92, about: w}); }      // .064 across: .64 to .72 of its square of .095 on Rau's plate; it was .076

  // Links of leaves, thin at the cords. The last lies on the rail with its mouth
  // open. One round body: its two faces are cast alike.
  garland(s, reach, mid = 0) {
    const g = this.g, three = this.plan.ends === 'bow', N = this.of(three ? 8 : 10, three ? 4 : 6, 4), end = KNOTS.at(-1)[0], k = Math.min(1, reach / end), K = KNOTS.map(([w, v]) => [w < .1 ? w : .1 + (w - .1) * (k * end - .1) / (end - .1), v]);
    for (let i = 0; i < LINKS.length; i++) {
      const last = i === LINKS.length - 1, sheet = this.p.sheet(last ? 'tail' : 'link'), a = K[i], b = K[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], R = LINKS[i], rows = [];
      // How far along, how thick: a narrow collar under the cord, widest below
      // the middle, and blunt where the next cord draws it in.
      // Between two buds the cord is a third as thick, with a collar to each side of it.
      const form = last ? [[0, .34], [.12, .56], [.36, .90], [.62, 1.04], [.86, .98], [1, .84]] : [[0, .34], [.13, .52], [.36, .92], [.60, 1.04], [.86, .60], [1, .34]], use = this.fine ? form : form.filter((_, j) => j !== 1 && j !== 4 && (this.level < (three ? 1 : 2) || j !== 2)), M = use.length;
      for (const [q, fat] of use) {
        const r = R * fat, sag = Math.sin(Math.PI * q) * (last ? .015 : .0025), c = [a[0] + t[0] * l * q + t[1] * sag, a[1] + t[1] * l * q - t[0] * sag];
        rows.push(Array.from({length: N + 1}, (_, e) => { const y = e / N * TAU, u = r * Math.cos(y), x = .003 + r * .80; return [x * Math.sin(y), mid + s * (c[0] - t[1] * u), c[1] + t[0] * u]; }));
      }
      g.mat(sheet.mat);
      // Twice round: the drawn half on the front and again on the back.
      g.loft(rows, {uv: (j, e) => { const h = e / N * 2, f = h > 1 ? h - 1 : h; return sheet.uv((e === N / 2 ? 1 : f) * sheet.w, use[j][0] * sheet.h); }, flip: s < 0});
      if (last) {
        // The mouth: a hollow, and seeds that look out of it.
        const o = rows.at(-1).slice(0, N), c = [0, mid + s * b[0], b[1]], T = [0, s * t[0], t[1]], deep = c.map((q, z) => q - T[z] * .010);
        g.mat('store/bronze-dark');
        for (let e = 0; e < N; e++) { const A = o[e], B = o[(e + 1) % N]; this.face([A, B, deep], T); }
        if (this.fine) for (const [x, u] of [[0, 0], [.006, .005], [-.006, .005], [.006, -.006], [-.006, -.006]]) this.seed([x, mid + s * (b[0] - t[1] * u) - T[1] * .003, b[1] + t[0] * u - T[2] * .003], T, .0036);
      }
    }
    g.mat(IRON);
  }
  seed(c, T, r) {
    const g = this.g, X = [1, 0, 0], Y = cross(T, X), tip = g.vertex(c.map((q, i) => q + T[i] * r), T, [0, 0]), o = Array.from({length: 5}, (_, i) => { const a = i / 5 * TAU, n = X.map((_, k) => X[k] * Math.cos(a) + Y[k] * Math.sin(a)); return g.vertex(c.map((q, k) => q + n[k] * r), n, [i * .002, .004]); });
    for (let i = 0; i < 5; i++) g.tri(tip, o[i], o[(i + 1) % 5]);
  }

  // The hook of a square about an upright. `o` is the side it turns to, +1 to
  // the right. Runs from the top rail round, down the upright, to the low one.
  post(w, o) { const a = w - o * HALF, b = w + o * HALF, c = w + o * SIDE; return [[a, TOP.rail], [a, TOP.head], [b, TOP.head], [b, TOP.turn], [c, TOP.turn], [c, LOW.turn], [b, LOW.turn], [b, LOW.head], [a, LOW.head], [a, LOW.rail]]; }
  // What holds a square to the frame above and below.
  pegs(w) { this.ball(w, .5445, .0135, .0100); this.ball(w, .0205, .0135, .0100); }
  // And to what stands beside it.
  side(w, rw = .0105) { this.ball(w, ROSE[1], rw, .0165); this.ball(w, ROSE[0], rw, .0165); }

  draw() {
    const {h, ends, R, off, scroll, keys} = this.plan, e = BAR / 2;
    this.g.mat(IRON);
    // The frame that is screwed to the oak.
    this.frame([[-h + e, e], [h - e, e], [h - e, H - e], [-h + e, H - e]], true);
    this.screws(h);
    if (ends === 'stem') return this.stems(0, h, true);
    if (ends === 'medal') {
      const w = h - .062, all = [...this.post(w, 1), ...this.post(-w, -1).reverse()];
      this.frame(all, true); for (const s of [1, -1]) { this.roses(s * w); this.pegs(s * w); this.side(s * (h - .0165), .006); }
      return this.oval(0, w - .0125, false);
    }
    // The middle.
    const n = (...a) => this.of(...a), many = ends === 'bow';
    this.ring(0, MID, .1155, .1655, n(many ? 46 : 54, 12, 8)); this.ring(0, MID, .0675, .1195, n(many ? 38 : 44, 10, 7));
    if (n(1, 1, 0)) for (const s of [1, -1]) this.ring(s * .0935, MID, .0135, .0195, n(16, 5), .0075, .016);
    if (n(1, 1, 0)) this.ring(0, .1285, .0150, .0165, n(16, 5), .0085, .018);
    this.medal(0);
    this.leaves(0, scroll ? .337 : Math.min(.337, R - .105));
    const right = this.post(R, 1), left = this.post(-R, -1).reverse();
    const raise = keys ? [[-.163, TOP.rail], [-.163, TOP.head], [.163, TOP.head], [.163, TOP.rail]] : [];
    if (keys) {
      const key = s => [[.205, LOW.rail], [.205, .0395], [.106, .0395], [.106, .111], [.176, .111], [.176, .0725], [.138, .0725], [.138, .090]].map(([w, v]) => [s * w, v]);
      this.frame([...key(-1).reverse(), ...left, ...raise, ...right, ...key(1)]);
      this.frame([[-.1125, LOW.rail], [.1125, LOW.rail]]);
      for (const s of [1, -1]) { this.ball(s * .155, .0230, .0135, .0105); this.ball(s * .118, .5445, .0135, .0100); }
    } else { this.frame([...left, ...right], true); this.ball(0, .5255, .0135, .0280); }
    if (scroll) for (const s of [1, -1]) {
      for (const {line, wide} of SCROLL) this.bar(curve(line, n(many ? .36 : .30, 1.45, 1.45), n(.098, .098, .28), q => [this.along(q[0]), q[1]]), wide, (x, q) => this.S(x, q, s));
      for (const q of EYES) this.pin(q, s);
    }
    // The ends.
    for (const s of [1, -1]) {
      this.roses(s * R); this.pegs(s * R);
      if (ends === 'none') { this.side(s * (h - .0165), .006); continue; }
      const gap = R + .057; this.side(s * gap);
      if (ends === 'key') { this.stems(s * (h + gap) / 2, (h - gap) / 2, false); continue; }
      const a = R + .114, b = h - (ends === 'double' ? .066 : .078), c = (a + b) / 2;
      this.frame([...this.post(s * (s > 0 ? b : a), 1 * 1), ...this.post(s * (s > 0 ? a : b), -1).reverse()], true);
      for (const w of [a, b]) { this.roses(s * w); this.pegs(s * w); }
      this.side(s * (h - (h - b - HALF + e) / 2), Math.max(.006, (h - b - HALF - BAR) / 2 + .001));
      this.oval(s * c, (b - a) / 2 + SIDE, ends !== 'single', ends === 'bow');
    }
    void off;
  }
  // The bow over an oval, the piece under it, and a garland each side. The
  // shortest bay has no room for garlands: A deck, after stair.
  leaves(c, reach) {
    this.cast('bow', c, .3915); this.cast('foot', c, .0125);
    if (reach > .13) for (const s of [1, -1]) this.garland(s, reach, c);
  }
  // Medallion between two uprights that stand `room` from its middle.
  oval(c, room, double, bow) {
    // Three bows in one bay share the points among them.
    const n = (...a) => this.of(...a), many = n(1, 1, 0), eyes = bow ? n(10, 5) : n(14, 5), gap = r => { const a = room - BAR / 2; for (const s of [1, -1]) this.ball(c + s * (a + r) / 2, MID, (a - r) / 2 + .0015, .0165); };
    if (double) {
      this.ring(c, MID, .1155, .1655, bow ? n(32, 11, 7) : n(44, 11, 7)); this.ring(c, MID, .0675, .1195, bow ? n(26, 10, 6) : n(36, 10, 6)); this.medal(c);
      if (bow) {
        this.leaves(c, room - .050); this.ball(c, .5255, .0135, .0135); if (many) this.ring(c, .1285, .0150, .0165, eyes, .0085, .018);
        if (many) for (const s of [1, -1]) this.ring(c + s * .0935, MID, .0135, .0195, eyes, .0075, .016);
        return;
      }
      gap(.122);
      if (many) for (const s of [1, -1]) { this.ring(c + s * .0935, MID, .0135, .0195, eyes, .0075, .016); this.ring(c, MID + s * .1435, .0150, .0165, eyes, .0085, .018); this.ball(c, s > 0 ? .4645 : .0925, .0135, .0235); }
    } else {
      this.ring(c, MID, .0685, .1175, n(48, 14, 8)); this.medal(c); gap(.075);
      for (const v of [.4365, .1095]) this.ring(c, v, .0205, .0425, n(24, 7, 5), .0105);
    }
  }
  // Two stems under square heads, a small ring between them: beside the newel of
  // the curved flights, and, with roses, where there is room for nothing else.
  stems(c, room, roses) {
    const a = Math.min(.055, room - .024), k = roses ? Math.min(.028, a - .012) : a * .56, line = [[a, TOP.head], [a, TOP.turn], [k, TOP.turn], [k, LOW.turn], [a, LOW.turn], [a, LOW.head]];
    this.frame([...line.map(([w, v]) => [c + w, v]), ...[...line].reverse().map(([w, v]) => [c - w, v])], true);
    const r = Math.max(.008, k - .010); this.ring(c, MID, r, r * 1.35, this.of(18, 6, 4), .0075, .016);
    this.pegs(c); if (roses) this.roses(c);
    const l = room - a - BAR / 2, q = room - BAR - (room - BAR - a - BAR / 2) / 2; void l;
    for (const s of roses ? [1, -1] : [Math.sign(c)]) this.side(c + s * q, Math.max(.004, (room - BAR - a - BAR / 2) / 2 + .001));
    if (!roses) this.side(c - Math.sign(c) * (room + a + BAR / 2) / 2, .006);
  }
  // Slotted screws through the lower bar into the oak, a hand's breadth or two apart.
  screws(h) {
    if (!this.fine) return;
    const g = this.g, n = Math.max(1, Math.round((2 * h - .16) / .27));
    for (let i = 0; i <= n; i++) {
      const w = (i / n - .5) * (2 * h - .16), z = BAR + .0004, a = i * 1.9 + h, N = 8, o = Array.from({length: N}, (_, j) => [.0048 * Math.cos(j / N * TAU), w + .0048 * Math.sin(j / N * TAU), z]);
      g.mat('store/steel-forged'); this.face(o, [0, 0, 1]);
      const c = Math.cos(a), s = Math.sin(a), at = (p, q) => [p * c - q * s, w + p * s + q * c, z + .0002]; g.mat(IRON); this.face([at(-.0046, -.0006), at(.0046, -.0006), at(.0046, .0006), at(-.0046, .0006)], [0, 0, 1]);
    }
  }
}

const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 1e-7 ? null : [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
// A smooth line through points, in as few pieces as turn no more than `turn`
// (radians) and are no longer than `long`.
// `map` is where a point comes to stand in a bay of this length: turns and
// lengths are counted there, or a drawn-out bar would show corners.
function curve(p, turn, long, map = q => q) {
  const fine = [], K = 14;
  for (let i = 0; i < p.length - 1; i++) {
    const b = p[i], c = p[i + 1], a = p[i - 1] ?? [2 * b[0] - c[0], 2 * b[1] - c[1]], d = p[i + 2] ?? [2 * c[0] - b[0], 2 * c[1] - b[1]];
    for (let j = 0; j < K; j++) { const t = j / K; fine.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); }
  }
  fine.push(p.at(-1));
  // Points read by eye are a dot or two off: even the line out.
  for (let r = 0; r < 2; r++) { const was = fine.map(q => [...q]); for (let i = 1; i < fine.length - 1; i++) { const k = Math.min(9, i, fine.length - 1 - i); for (const c of [0, 1]) { let s = 0; for (let j = -k; j <= k; j++) s += was[i + j][c]; fine[i][c] = s / (2 * k + 1); } } }
  let sum = 0, l = 0; const marks = [0];
  const set = fine.map(map);
  for (let i = 1; i < fine.length; i++) { const a = way(set[i - 1], set[i]), b = set[i + 1] ? way(set[i], set[i + 1]) : a; l = Math.hypot(set[i][0] - set[i - 1][0], set[i][1] - set[i - 1][1]); sum += Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) / turn + l / long; marks.push(sum); }
  const n = Math.ceil(sum), out = [fine[0]];
  for (let k = 1, i = 1; k < n; k++) { while (marks[i] < sum * k / n) i++; out.push(fine[i]); }
  out.push(fine.at(-1)); return out;
}
