// Joints that the office furniture of the purser shares: a drawer that is a box with a front, a cup
// pull and a lock, and a panelled side. Axes: x out of the front, y to the right of who faces it, z up.
import {place} from '../core.mjs';
import {range} from '../rooms/stairs-sculpt.mjs';

export const OAK = 'store/oak', PLAIN = 'store/oak-plain', CARVED = 'store/oak-carved', PLATE = 'store/nickel-plate', BRASS = 'store/brass-lacquered', LEATHER = 'store/leather-green';
const TILT = {tilt: Math.PI / 2};

// Cup pull of plated metal under which the fingers go, .09 broad, on the plane x.
export const pull = (g, x, y, z, w = .045) => { g.mat(PLATE); g.at(place(x, y, z), () => { g.loft(range(-1, 1, 8).map(t => range(0, Math.PI / 2, 4).map(q => [.022 * Math.sin(q) * Math.sqrt(1 - t * t * .85), t * w, .014 - .030 * (1 - Math.cos(q))])), {both: true}); }); };
export const lock = (g, x, y, z) => { g.mat(PLATE); g.at(place(x, y, z, 0, TILT), () => g.turn([[.010, 0], [.010, .002], [.003, .003], [.0004, .001]], 12)); };
export const knob = (g, x, y, z, r = .014) => { g.mat(PLATE); g.at(place(x, y, z, 0, TILT), () => g.turn([[r, 0], [r, .002], [r * .4, .004], [r * .4, .014], [r * 1.1, .020], [r, .028], [.0004, .032]], 12)); };

// The closely carved band under the top of counter and stands: tufts of five leaves, up and down in
// turn, a berry in each fork. In the plate it is a dense play of small lights; the single leaf is
// inferred. On the plane x = `out`, `l` long about y 0 and z 0; at `k` 1 for a band .05 high.
export const berry = (g, x, y, z, r) => g.at(place(x, y, z, 0, TILT), () => g.turn([[r, -r * .4], [r * .75, r * .35], [.0004, r * .7]], 6));
export function tufts(g, out, l, k = 1) {
  const n = Math.round(l / (.030 * k));
  for (let i = 0; i < n; i++) { const y = (i + .5) * l / n - l / 2, d = i % 2 ? 1 : -1;
    for (const [q, m] of [[-1.15, .72], [-.55, .92], [0, 1], [.55, .92], [1.15, .72]]) g.loft(range(0, 1, 3).map(t => [-1, 0, 1].map(e => { const L = .038 * k * m * t, w = .0062 * k * Math.sin(Math.PI * (.2 + .78 * t)), c = Math.cos(q), s = Math.sin(q); return [out + .0005 + .0085 * k * Math.sin(Math.PI * (.15 + .8 * t)) * (1 - .75 * Math.abs(e)), y + L * s + e * w * c, d * (-.020 * k + L * c - e * w * s)]; })), {flip: d < 0});
    berry(g, out + .003, y + l / n / 2, d * .012 * k, .0056 * k); }
}

// A drawer whose front stands on the plane x: [y0, y1] by [z0, z1], `deep` into the piece.
export function drawer(g, p, name, {x, y0, y1, z0, z1, deep = .44, far = false, handles = y1 - y0 > .62 ? 2 : 1, locked = true}) {
  p.move(name, () => {
    const gap = .0025, a = y0 + gap, b = y1 - gap, l = z0 + gap, h = z1 - gap, t = .010, c = (a + b) / 2, m = (l + h) / 2; g.mat(OAK);
    g.box([x - .019, a, l], [x, b, h], {bevel: far ? 0 : .003});
    g.mat(PLAIN); g.box([x - deep, a + .006, l + .004], [x - .019, a + .006 + t, h - .014], {bevel: 0}); g.box([x - deep, b - .006 - t, l + .004], [x - .019, b - .006, h - .014], {bevel: 0}); g.box([x - deep, a + .006 + t, l + .004], [x - deep + t, b - .006 - t, h - .014], {bevel: 0}); g.box([x - deep + t, a + .006 + t, l + .008], [x - .019, b - .006 - t, l + .014], {bevel: 0});
    // From far off the pulls are plates: without them a chest of drawers is a wall of boards.
    if (far) { g.mat(PLATE); for (let i = 0; i < handles; i++) { const y = handles > 1 ? a + (b - a) * (i ? .78 : .22) : c; g.quad([x + .012, y - .042, m - .012], [0, .084, 0], [-.008, 0, .024], {step: 1}); } return; }
    for (let i = 0; i < handles; i++) pull(g, x, handles > 1 ? a + (b - a) * (i ? .78 : .22) : c, m);
    if (locked) lock(g, x, c, handles > 1 ? m : h - .020);
  });
}
export const slides = (names, to = .36) => Object.fromEntries(names.map(n => [n, {how: 'slide', axis: [1, 0, 0], from: 0, to, rest: 0}]));

// A framed panel sunk in a side, on the plane y = `y` seen from `s` (1 or -1), from x0 to x1.
export function side(g, y, s, x0, x1, z0, z1, {st = .055, thick = .020} = {}) {
  const o = y - s * thick, lo = Math.min(o, y), hi = Math.max(o, y), bar = (a, b, c, d) => g.box([a, lo, c], [b, hi, d], {bevel: .002}); g.mat(OAK);
  bar(x0, x0 + st, z0, z1); bar(x1 - st, x1, z0, z1); bar(x0 + st, x1 - st, z0, z0 + st); bar(x0 + st, x1 - st, z1 - st, z1);
  const f = y - s * .010; g.box([x0 + st, Math.min(f, f - s * .006), z0 + st], [x1 - st, Math.max(f, f - s * .006), z1 - st], {bevel: 0});
}
// The same facing the front or the back, on the plane x.
export function front(g, x, s, y0, y1, z0, z1, {st = .055, thick = .020} = {}) {
  const o = x - s * thick, lo = Math.min(o, x), hi = Math.max(o, x), bar = (a, b, c, d) => g.box([lo, a, c], [hi, b, d], {bevel: .002}); g.mat(OAK);
  bar(y0, y0 + st, z0, z1); bar(y1 - st, y1, z0, z1); bar(y0 + st, y1 - st, z0, z0 + st); bar(y0 + st, y1 - st, z1 - st, z1);
  const f = x - s * .010; g.box([Math.min(f, f - s * .006), y0 + st, z0 + st], [Math.max(f, f - s * .006), y1 - st, z1 - st], {bevel: 0});
}

// A desk on `n` pedestals with a drawer over each knee-hole. Returns nothing; `names(n)` its drawers.
export const names = n => [...Array.from({length: n}, (_, i) => [1, 2, 3].map(k => `drawer-${i + 1}-${k}`)).flat(), ...Array.from({length: n - 1}, (_, i) => `drawer-knee-${i + 1}`)];
export function desk(g, p, {W, D, H, n, ped = .40}) {
  const far = p.with.form === 'far', X = D / 2, Y = W / 2, T = .032, top = H - T, x = X - .035, back = -X + .035, bev = far ? 0 : .002, box = (a, b, o = {}) => g.box(a, b, {bevel: bev, ...o}); g.step = .7;
  // The top: a moulded edge of oak round a field of green leather with a gilt line.
  g.mat(OAK); const e = .075, path = [[X - .014, -Y + .014, 0], [X - .014, Y - .014, 0], [-X + .014, Y - .014, 0], [-X + .014, -Y + .014, 0]]; g.mould([[0, top], [.008, top + .002], [.014, top + .010], [.014, H - .008], [.008, H], [-e + .014, H]], path, {closed: true, step: .8}); g.quad([-X + .014, -Y + .014, top], [0, W - .028, 0], [D - .028, 0, 0], {step: .8});
  g.mat(LEATHER); g.quad([-X + e, -Y + e, H - .0006], [D - 2 * e, 0, 0], [0, W - 2 * e, 0], {step: .5});
  if (!far) { g.mat('store/line-gold'); const i = e + .022, w = .003; for (const [a, b, c, d] of [[-X + i, -Y + i, D - 2 * i, w], [-X + i, Y - i - w, D - 2 * i, w], [-X + i, -Y + i, w, W - 2 * i], [X - i - w, -Y + i, w, W - 2 * i]]) g.quad([a, b, H + .0002], [c, 0, 0], [0, d, 0], {step: 2}); }
  const y0 = -Y + .035, span = (W - .070 - ped) / (n - 1), frieze = top - .125;
  for (let i = 0; i < n; i++) {
    const a = y0 + i * span, b = a + ped, hs = [.095, .095 + (frieze - .095) * .42, .095 + (frieze - .095) * .73, frieze + .118];
    side(g, a, -1, back, x, .08, top); side(g, b, 1, back, x, .08, top); front(g, back, -1, a + .020, b - .020, .08, top);
    g.mat(OAK); box([back - .010, a - .010, 0], [x + .010, b + .010, .08]);
    for (const z of [.080, hs[1] - .008, hs[2] - .008, frieze - .008]) box([x - .030, a + .020, z], [x, b - .020, z + .016]); box([x - .030, a + .020, top - .008], [x, b - .020, top]);
    [[hs[0] + .001, hs[1] - .008], [hs[1] + .008, hs[2] - .008], [hs[2] + .008, frieze - .008]].forEach(([l, h], k) => drawer(g, p, `drawer-${i + 1}-${3 - k}`, {x: x + .002, y0: a + .020, y1: b - .020, z0: l, z1: h, far, deep: D - .16}));
    // Over the pedestal, level with the knee drawers, a slide to write on, with a small knob.
    g.mat(OAK); g.box([x - .016, a + .022, frieze + .010], [x + .001, b - .022, top - .010], {bevel: bev});
    if (i < n - 1) { const c = b, d = a + span; box([back, c, frieze], [back + .018, d, top]); front(g, back, -1, c, d, .16, frieze); g.mat(OAK); box([x - .030, c, frieze - .008], [x, d, frieze + .006]); drawer(g, p, `drawer-knee-${i + 1}`, {x: x + .002, y0: c, y1: d, z0: frieze + .006, z1: top - .002, far, deep: D - .16}); }
  }
}
