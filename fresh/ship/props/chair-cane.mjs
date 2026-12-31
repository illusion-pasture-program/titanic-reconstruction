// A light side chair with a caned seat, for bedrooms: turned front legs, a back of two
// rails and five spindles. crew/props/chair-cane.md: no picture shows this chair well
// enough to copy, so the form is that of the stock bedroom chair of the time.
// Axes: x to the front, y to the right of whoever faces it; origin on the floor under the middle.
import {place} from '../core.mjs';
import {both, range} from '../trades/lower-kit.mjs';

const WOOD = 'store/mahogany', CANE = 'store/boxwood';
const F = .195, B = -.20, WF = .205, WB = .165, Z = .445, TOP = .89, LEAN = -.075;
// Seat frame. Joint: George E. Davis, "Chair-Seat", US patent 238,491 of 1881: mortised front and back
// pieces, tenoned sides, glued in a mitre, the legs bored in at the joint. Cane: L. Day Perry, "Seat
// Weaving", 1917: holes half an inch from the inner edge, 5/8 in. apart for fine cane. Sizes inferred.
const WIDE = .051, THICK = .032, HOLES = .0127, CORNERS = [[F + .031, -WF - .031], [F + .031, WF + .031], [B - .004, WB + .004], [B - .004, -WB - .004]];
const back = z => B + LEAN * Math.max(0, (z - Z) / (TOP - Z)) ** 1.3 - .035 * Math.max(0, 1 - z / Z) ** 2;

export default {
  name: 'chair-cane', label: 'Side chair with a caned seat',
  evidence: 'The White Star plan of December 1911 draws one chair to a room. Stock bedroom chair of the time', status: 'inferred',
  note: 'That a chair stood in the room is evidence; its form is not known. The figures of The Shipbuilder named in the list (99 and 108) show no chair of this kind. The joint of the seat frame follows US patent 238,491 of 1881, the caning Perry, Seat Weaving, 1917: both American, for chairs in general.',
  mount: 'floor', budget: 3200, wear: 1, solid: false, material: WOOD,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 9000}, far: {with: {form: 'far'}, at: 6, budget: 420}},
  look: [0, 0, .5], photos: [],
  draw(g, p) {
    const {form} = p.with, near = form === 'near', far = form === 'far', n = near ? 14 : far ? 4 : 8; g.step = .4; g.mat(WOOD);
    const leg = [[.010, 0], [.013, .02], [.015, .16], [.019, .28], [.021, .33], [.014, .345], [.021, .36], [.021, .375], [.015, .39], [.018, Z - .02]];
    both(k => { g.at(place(F, k * WF, 0), () => g.turn(far ? [leg[0], leg[4], leg.at(-1)] : leg, n)); g.tube(range(0, TOP, far ? 3 : 9).map(z => [back(z), k * (WB + .018 * Math.max(0, z - Z)), z]), .0155, n, {caps: true}); });
    // Seat frame: four flat rails in one plane, mitred, round at the front corners. The front legs
    // enter it from below, at the joint; the back corners are housed in the back posts.
    // `ring(o)` is its outline `o` inside the outer edge, for each corner a list of points with their outward direction.
    const k = near ? 6 : far ? 1 : 3, e = far ? 0 : .005;
    const N = CORNERS.map((a, i) => { const b = CORNERS[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
    const corner = (i, o) => { const m = N[(i + 3) % 4], n = N[i], q = CORNERS[i], a = m[0] * q[0] + m[1] * q[1] - o, b = n[0] * q[0] + n[1] * q[1] - o, d = m[0] * n[1] - m[1] * n[0]; return [(a * n[1] - b * m[1]) / d, (m[0] * b - n[0] * a) / d]; };
    const ring = o => CORNERS.map((_, i) => { const r = i < 2 ? .030 - .016 * o / WIDE : .006, c = corner(i, o + r), m = N[(i + 3) % 4], n = N[i], from = Math.atan2(m[1], m[0]), by = Math.acos(m[0] * n[0] + m[1] * n[1]);
      return range(from, from + by, 2 * k).map(t => ({p: [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)], n: [Math.cos(t), Math.sin(t)]})); });
    // Round the section, each line [inside the outer edge, height, direction out, direction up]: up the outside, in over the top, down the inside, out below.
    const ease = near ? 3 : 1, quarter = (o, z, r, a) => range(0, Math.PI / 2, ease).map(t => { const s = a + t; return [o - r * Math.cos(s), z + r * Math.sin(s), Math.cos(s), Math.sin(s)]; });
    const strips = [[[0, Z - THICK, 1, 0], [0, Z - e, 1, 0]], ...(e ? [quarter(e, Z - e, e, 0)] : []), [[e, Z, 0, 1], [near ? WIDE - .002 : WIDE - HOLES, Z, 0, 1]],
      ...(near ? [quarter(WIDE - .002, Z - .002, .002, Math.PI / 2)] : []), [[WIDE, near ? Z - .002 : Z, -1, 0], [WIDE, Z - THICK, -1, 0]], [[WIDE, Z - THICK, 0, -1], [0, Z - THICK, 0, -1]]];
    // Points along each rail clear of the posts: those at the ends lie inside the posts, in the dark.
    const free = far ? [.08, .92] : [.08, .5, .92];
    for (const strip of strips) { const rings = strip.map(([o]) => ring(o));
      for (let i = 0; i < 4; i++) { const way = [-N[i][1], N[i][0]]; let girth = 0;
        const lines = strip.map(([o, z, out, up], j) => { if (j) girth += Math.hypot(o - strip[j - 1][0], z - strip[j - 1][1]); const a = rings[j][i].slice(k), b = rings[j][(i + 1) % 4].slice(0, k + 1), [p, q] = [a.at(-1), b[0]];
          return [...a, ...free.map(t => ({n: p.n, p: [p.p[0] + (q.p[0] - p.p[0]) * t, p.p[1] + (q.p[1] - p.p[1]) * t]})), ...b].map(({p: [x, y], n}) => g.vertex([x, y, z], [n[0] * out, n[1] * out, up], [girth, x * way[0] + y * way[1]])); });
        for (let j = 1; j < lines.length; j++) for (let t = 1; t < lines[j].length; t++) { const [a, b, c, d] = [lines[j - 1][t - 1], lines[j - 1][t], lines[j][t], lines[j][t - 1]]; g.tri(a, b, c); g.tri(a, c, d); } } }
    // Cane, strung from holes half an inch outside the opening: a net with eight-sided holes under a
    // binding strand in the near form; beyond it a plain skin whose underside lies .004 below its top.
    g.mat(CANE);
    if (near) { const H = CORNERS.map((_, i) => corner(i, WIDE - HOLES)), P = (s, t, z) => { const x = H[2][0] + (H[1][0] - H[2][0]) * t, w = H[2][1] + (H[1][1] - H[2][1]) * t; return [x, -w + 2 * w * s, z]; }, m = 26, r = .0011, up = Z + .0008;
      for (let i = 1; i < m; i++) { const s = i / m; g.tube([P(s, 0, up), P(s, .5, up - .005), P(s, 1, up)], r, 3); g.tube([P(0, s, up + .001), P(.5, s, up - .004), P(1, s, up + .001)], r, 3); }
      for (let i = 2 - m; i < m; i += 2) for (const side of [0, 1]) { const a = Math.max(0, i / m), b = Math.min(1, 1 + i / m), f = t => { const s = t - i / m; return P(side ? 1 - s : s, t, up + .0005 - .018 * s * (1 - s) * t * (1 - t) * 4); }; g.tube([f(a), f((a + b) / 2), f(b)], r, 3); }
      for (let i = 0; i < 4; i++) { const [a, b] = [H[i], H[(i + 1) % 4]]; g.tube([[...a, Z + .0012], [...b, Z + .0012]], .0024, 5, {caps: true}); } }
    else for (const [o, z, up] of [[WIDE - HOLES, Z, 1], [WIDE, Z - .004, -1]]) { const v = ring(o).flat().map(({p: [x, y]}) => g.vertex([x, y, z], [0, 0, up], [x, y])), mid = g.vertex([0, 0, z], [0, 0, up], [0, 0]); v.forEach((a, i) => { const b = v[(i + 1) % v.length]; if (up > 0) g.tri(mid, a, b); else g.tri(mid, b, a); }); }
    // Back: a bowed top rail, a lower one, spindles between.
    g.mat(WOOD); const bow = (z, h, d) => { const w = WB + .018 * (z - Z) + .004, L = range(-1, 1, far ? 2 : 8).map(t => [back(z) - .022 * (1 - t * t), w * t]); g.loft(L.map(([x, y], i) => { const u = Math.abs(i / (L.length - 1) * 2 - 1), a = h * (1 + (z > .8 ? .25 : 0) * (1 - u * u)); return [[x - d, y, z], [x + d, y, z], [x + d, y, z + a], [x - d, y, z + a]]; }), {closeU: true, flip: true, creaseCol: [0, 1, 2, 3, 4]}); };
    bow(TOP - .075, .062, .009); bow(Z + .12, .028, .008);
    if (!far) for (const t of range(-.62, .62, 4)) { const y = t * WB, x = z => back(z) - .022 * (1 - t * t); g.tube([[x(Z + .14), y, Z + .14], [x(.68), y, .68], [x(TOP - .07), y, TOP - .07]], u => .0052 + .0025 * Math.sin(u * Math.PI), near ? 10 : 5); }
    // Stretchers.
    if (!far) { both(k => g.tube([[F, k * WF, .20], [back(.20), k * WB, .20]], .0085, near ? 10 : 5)); g.tube([[-.01, -.187, .20], [-.01, .187, .20]], .0085, near ? 10 : 5); g.tube([[F, -WF, .27], [F, WF, .27]], .0095, near ? 10 : 5); }
  },
};
