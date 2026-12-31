// The painted ironwork of the two domes: real bars on the glass, not a print.
//
// Olympic: H1578 and H1577 (fore end of the forward dome), LoC 8468 (its
// starboard side), H1579 (after dome). The pattern goes over four bays. A panel
// hangs in every second one, an oval and an oblong with hollow corners by turns,
// held to the bars by a small ring on either side. In the bays between stands a
// ring on the foot, with a stem that breaks into leaves, and from there two
// garlands of leaves spring over the bars to the panels next door. A low stepped
// frame runs along the foot and is tied to each bar by a short cross piece.
//
// Heights are metres along the middle meridian, read on H1578 with its camera
// for a dome that rises 1.30 (see RISE). They scale with the breadth of a bay.
import {mix} from '../core.mjs';
import {range} from './stairs-sculpt.mjs';

const TAU = Math.PI * 2;
// How high the glass of the forward dome rises over its foot. The same knots of
// iron seen from H1578 and LoC 8468 meet for 1.3 to 1.5; 1.02 was a guess. The
// skylight over it (topside.mjs) leaves room for 1.33.
export const RISE = 1.30;
export const IRON = {bay: .87, frame: .19, tie: .115, side: .338, ring: [.055, .30], knot: .275, panel: [.485, 1.38], half: .27, spray: .845, part: 1.25, scrolls: 1.67, arch: 1.80, crown: [1.97, 2.16]};
const BAR = .017, LINE = .0095;                    // half thickness: bars .03 to .04, all else .02 (H1579)

// What each bay holds, from the middle line forward: `k` is the number of the bay
// to port. Both domes have a bay on the middle line, the forward one with an oval,
// the after one (`shift` 1) with a ring on the foot and an oval to starboard of it.
//
// The after dome, H1579: ten feet of bars laid on the circle of its foot with the camera
// of that print. 24 bays and a bay on the middle line miss them by 2.7 dots of 1200, 23 by
// 6.1 and 22 with a bar there, as it was, by 6.4, if the circle may shift by .2 m. With 24
// ovals and oblongs also go by turns all the way round, which 22 cannot do. Its panels
// are slimmer: an oval is .43 of the space between the bars at its middle, 47 dots of 110,
// where that of the forward dome is .48; the small rings beside them are larger for it.
export const bayOf = (k, shift = 0) => { const n = k + shift; return n % 2 ? 'ring' : ((n / 2) % 2 ? 'oblong' : 'oval'); };
export const AFTER_IRON = {shift: 1, slim: .24};

// `at(q, a)`: a point of the glass at the height angle q and the angle a round it.
// `slim`: half the breadth of the panels, where it is not that of the forward dome.
export function domeIron(g, {at, bays, shift = 0, slim, end}) {
  // Places round the foot at equal lengths, not equal angles: feet of the bars
  // stand .82 to .90 apart on Olympic, at the end and at the side alike.
  const N = 2880, L = [0]; { let p = at(0, 0); for (let i = 1; i <= N; i++) { const q = at(0, i / N * TAU); L.push(L[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; } }
  const all = L[N], angle = s => { const t = ((s / bays) % 1 + 1) % 1 * all; let lo = 0, hi = N; while (hi - lo > 1) { const m = lo + hi >> 1; if (L[m] <= t) lo = m; else hi = m; } return (lo + (t - L[lo]) / (L[hi] - L[lo])) / N * TAU; };
  // Height angle at a length up the foremost meridian.
  const M = 400, H = [0]; { let p = at(0, 0); for (let i = 1; i <= M; i++) { const q = at(i / M * end, 0); H.push(H[i - 1] + Math.hypot(...q.map((v, k) => v - p[k]))); p = q; } }
  const k = all / bays / IRON.bay, up = l => { const t = l * k; let i = 1; while (i < M && H[i] < t) i++; return (i - 1 + Math.min(1, (t - H[i - 1]) / (H[i] - H[i - 1]))) / M * end; };
  const wide = (s, q) => { const a = at(q, angle(s - .5)), b = at(q, angle(s + .5)); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
  // A point `u` metres to port of the middle of bay `s`, `l` up. It lies a hair
  // inside the glass.
  const middle = (at(0, 0)[0] + at(0, Math.PI)[0]) / 2, inside = (p, o) => { const d = Math.hypot(p[0] - middle, p[1]) || 1; return [p[0] - (p[0] - middle) / d * o, p[1] - p[1] / d * o, p[2] - o]; };
  const P = (s, u, l) => { const q = up(l); return inside(at(q, angle(s + u * k / wide(s, q))), .012); };
  const line = (pts, r = LINE, n = 5, caps = false) => g.tube(pts, typeof r === 'function' ? t => r(t) * k ** .5 : r * k ** .5, n, {caps});
  const ring = (s, u, l, a, b = a, n = 24) => line(range(0, TAU, n).map(t => P(s, u + a * Math.cos(t), l + b * Math.sin(t))), LINE);
  const I = {...IRON, half: slim ?? IRON.half}, open = s => l => wide(s, up(l)) / 2 / k;       // half the breadth of a bay there
  // Small leaves in pairs along a line of points, the stem swelling between.
  const leafy = (pts, size = .042) => {
    line(pts, .008); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = b.map((v, c) => v - a[c]), l = Math.hypot(...d) || 1, t = d.map(v => v / l), n = [t[1], -t[0]], h = Math.hypot(...n) || 1, side = [n[0] / h, n[1] / h, 0], z = [t[1] * side[2] - t[2] * side[1], t[2] * side[0] - t[0] * side[2], t[0] * side[1] - t[1] * side[0]];
      // Across the stem and in the plane of the glass: seen from below, side for a stem that climbs, z for one that lies over a bar.
      const across = Math.abs(t[2]) > .5 ? side : side.map((v, c) => v * .5 + z[c] * .85); for (const e of [-1, 1]) line([a, a.map((v, c) => v + t[c] * size * .55 + across[c] * e * size * .55), a.map((v, c) => v + t[c] * size * .75 + across[c] * e * size)], q => .0125 * (1 - .6 * q), 3, true); }
  };
  g.mat('stairsIron');
  // Bars, from the plaster up to the crown.
  const top = up(I.crown[0]); for (let b = 0; b < bays; b++) { const a = angle(b + .5); g.tube(range(0, top, 14).map(q => inside(at(q, a), .012)), BAR, 6); }
  for (let b = 0; b < bays; b++) {
    const n = b < bays / 2 ? b : b - bays, s = b, what = bayOf(n, shift), hw = open(s), w0 = hw(I.tie);
    // Stepped frame along the foot, and the pieces that tie it to the bars.
    const F = I.frame, S = I.side, hollow = e => range(0, Math.PI / 2, 5).map(t => P(s, e * (S - .055 * Math.sin(t)), I.tie + .02 + (F - I.tie - .02) * (1 - Math.cos(t))));
    for (const e of [-1, 1]) {
      line([P(s, e * w0, I.tie), P(s, e * S, I.tie)]); line([P(s, e * S, .0), P(s, e * S, I.tie), ...hollow(e)]);
      if (what === 'ring') line([P(s, e * (S - .055), F), P(s, e * .122, F)]);
      else line([[S - .055, F], [.16, F + .012], [.07, F + .03], [.025, F + .055], [0, I.knot]].map(([u, l]) => P(s, e * u, l)));
    }
    if (what === 'ring') {
      const [a, c] = I.ring; ring(s, 0, (a + c) / 2, .124, (c - a) / 2, 28); line([P(s, 0, c), P(s, 0, I.spray)], .0075);
      leafy(range(I.spray, I.part, 7).map(l => P(s, 0, l))); line([P(s, -.06, 1.0), P(s, 0, 1.0), P(s, .06, 1.0)], t => .010 + .008 * Math.abs(2 * t - 1), 5, true);
      // The garlands: from the spray over each bar to the scrolls of the next bay.
      for (const e of [-1, 1]) leafy(range(0, 1, 18).map(t => { const l = mix(t < .5 ? I.part : I.scrolls + .05, I.arch, Math.sin(t * Math.PI) ** .8); return inside(at(up(l), angle(s + e * t)), .030); }));
    } else {
      const [a, c] = I.panel, m = (a + c) / 2, h = (c - a) / 2;
      // Three leaves at the knot, stem, panel.
      for (const u of [-1, 0, 1]) line([P(s, 0, I.knot - .01), P(s, u * .032, I.knot + (u ? .012 : .035))], t => .012 * (1 - .3 * t), 5, true);
      line([P(s, 0, I.knot), P(s, 0, a)], .0075);
      if (what === 'oval') line(range(0, TAU, 36).map(t => P(s, I.half * Math.cos(t), m + h * Math.sin(t))), .011);
      else { const r = .075, W = I.half, c4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([e, f]) => { const arc = range(0, Math.PI / 2, 5).map(t => [e * (W - r * Math.cos(t)), m + f * (h - r * 1.25 * Math.sin(t))]); return e * f > 0 ? arc.reverse() : arc; }), way = c4.concat([c4[0]]); line(way.map(([u, l]) => P(s, u, l)), .011, 5); }
      const b2 = hw(m) - BAR, r = (b2 - I.half) / 2; if (r > .02) for (const e of [-1, 1]) ring(s, e * (I.half + r), m, r, r, 16);
      // Leafy stem up to the scrolls, the pair of scrolls, and a rod to the crown.
      leafy(range(c, I.scrolls, 5).map(l => P(s, 0, l)), .034);
      for (const e of [-1, 1]) line(range(0, 1, 12).map(t => { const q = -Math.PI / 2 + t * 4.4, v = .042 * (1 - .62 * t); return t < .12 ? P(s, e * t * .5, I.scrolls - .035 - t * .2) : P(s, e * (.092 + v * Math.cos(q)), I.scrolls - .018 + v * 1.2 * Math.sin(q)); }), t => .014 - .005 * t, 5, true);
      line([P(s, 0, I.scrolls), P(s, 0, I.crown[0])], .0075);
    }
  }
  // Crown: two hoops with double scrolls between, glass inside it.
  const [c0, c1] = I.crown.map(up), C = Math.round(bays * 1.5), loop = q => range(0, bays, bays * 4).map(s => { const p = at(q, angle(s)); return [p[0], p[1], p[2] - .012]; });
  g.tube(loop(c0), .016, 6); g.tube(loop(c1), .011, 5);
  for (let i = 0; i < C; i++) for (const e of [-1, 1]) {
    const s0 = i / C * bays, du = bays / C, pt = (u, v) => { const p = at(mix(c0, c1, v), angle(s0 + e * u * du)); return [p[0], p[1], p[2] - .014]; };
    g.tube(range(0, 1, 13).map(t => { const a = t * 1.5 * Math.PI; return t < .5 ? pt(.27 - .16 * Math.cos(a * 1.33) * (1 - t * .3), .30 - .20 * Math.sin(a * 1.33)) : pt(.27 + .15 * Math.cos((t - .5) * 7) , .68 + .20 * Math.sin((t - .5) * 7)); }), .0075, 4, {caps: true});
    if (e > 0) g.tube([pt(0, 0), pt(0, 1)], .0065, 4);
  }
}
