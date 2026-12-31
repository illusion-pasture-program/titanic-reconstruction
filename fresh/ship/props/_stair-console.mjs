// One of the two scrolls of the bracket under the posts at the edge of the well,
// cut from one block of oak. stair-console.mjs sets two of them side by side.
// Tools and words: _carve.mjs. After a change:
//   node fresh/ship/props/_carve.mjs make stair-console
//
// Millimetres. x out of the face of the beam, y to the right of whoever faces
// it, z up, 0 at the foot of the moulded block over the scrolls. All numbers are
// read off two plates of the Olympic, LoC 13235 and 4724, on which each bracket is
// seen once from in front and once from its end: crew/props/stair-console.md.
import {Relief, clamp, curve, even, grid, fine, line, mix, smooth, thin} from './_carve.mjs';

const HALF = 56.5, D = Math.PI / 180;
// Outline of an end, from the lip under the roll up over its front to the back.
const FRONT = curve([[57, -154.6], [62, -155.9], [66.5, -156], [69.5, -154], [76.5, -148.5], [87, -139], [97.5, -126], [105, -110], [108.5, -90], [107, -68], [99.5, -48], [88, -35.5], [76, -28.5], [61, -25.4], [38, -24]]);
// The hollow under it, from the foot of the stem up to the lip.
const HOLLOW = curve([[62, -183.6], [52, -182], [44.5, -178], [39.5, -171.5], [37.5, -163.5], [39, -157], [43, -153.2], [49, -153.2], [56, -154.7], [58, -154.2], [61.5, -150.5]]);
const norm = (c, s) => { const a = c.at(Math.max(0, s - .3)), b = c.at(Math.min(c.long, s + .3)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
// How far forward the outline reaches at a height.
const reach = (c, z, from = 0) => { let best = 0; for (let i = 1; i < c.pts.length; i++) { const [a, b] = [c.pts[i - 1], c.pts[i]]; if (c.s[i] < from) continue; if ((a[1] - z) * (b[1] - z) <= 0) best = Math.max(best, mix(a[0], b[0], (z - a[1]) / (b[1] - a[1] || 1e-9))); } return best; };

// A strip that follows an outline and turns down over both its edges, so that
// the narrow fillet along the end belongs to it and no joint can gape.
const R = 1.2, TURN = R * Math.PI / 2, FLAT = HALF - R;
const wrapped = (c, deep, {fade = () => 1, bend = p => p} = {}) => {
  const long = c.long, wide = 2 * (FLAT + TURN + deep);
  return {wide, long, base(u, v) {
    const q = (u - .5) * wide, a = Math.abs(q), s = v * long, P = c.at(s), n = norm(c, s); let y = a, d = 0;
    if (a > FLAT + TURN) { y = HALF; d = R + a - FLAT - TURN; } else if (a > FLAT) { const t = (a - FLAT) / R; y = FLAT + R * Math.sin(t); d = R * (1 - Math.cos(t)); }
    d *= fade(s); const p = bend([P[0], P[1]], y); return [p[0] - n[0] * d, Math.sign(q) * y, p[1] - n[1] * d];
  }};
};

// --- the roll in front: seven members ------------------------------------------
// From the edge: roll, hollow, roll, a sharp cut, a bead in the middle, and the
// same back again. Counted on LoC 8468 from above.
const roll = (a, c, w, h) => -h * (1 - Math.sqrt(1 - .97 * clamp((a - c) / w, -1, 1) ** 2));
const across = a => a < 6.2 ? .3 + roll(a, 0, 6.2, 4.6) : a < 9.8 ? -4.9 + .5 * Math.abs(a - 8) : a < 25.4 ? roll(a, 17.6, 7.8, 4.3) : a < 43.6 ? -3.6 - 3.8 * (1 - ((a - 34.5) / 9.1) ** 2) : a < 57 ? roll(a, 50.2, 6.8, 3.8) : 0;
const EDGE = 5.2;
const front = (() => {
  const w = wrapped(FRONT, EDGE, {fade: s => .12 + .88 * smooth(s, 4, 15)});
  // The cuts laid over half a millimetre, as a gouge and glass paper leave them.
  const T = Array.from({length: 700}, (_, i) => { let s = 0, k = 0; for (let j = -4; j <= 4; j++) { const g = Math.exp(-j * j / 5); s += g * across(Math.abs(i * .1 + j * .15)); k += g; } return s / k; }), cut = a => { const f = a / .1, i = Math.min(698, f | 0); return mix(T[i], T[i + 1], f - i); };
  return {
    name: 'front', size: [w.wide, w.long], px: .55, base: w.base, step: .8,
    faces: {near: 1950, full: 520, far: 62},
    relief(u, v) {
      const a = Math.abs((u - .5) * w.wide), s = v * w.long;
      if (a > FLAT + TURN) return (mix(-1.2, 0, smooth(a, FLAT + TURN, FLAT + TURN + 1.6)) - 2.6 * smooth(a, FLAT + TURN + EDGE - 1.5, FLAT + TURN + EDGE)) * smooth(s, 4, 15);
      // On the under side of the lip the members run out, and again where the top
      // meets the block, so that no light comes over it.
      return mix(-.6, cut(Math.min(a, 56.4)), smooth(s, 1, 9) * smooth(w.long - s, 1, 18)) + (a > FLAT ? (a - FLAT) / TURN * .8 : 0);
    },
  };
})();

// --- the two ends -----------------------------------------------------------------
// Off a plane .5 inside the ends: a snail that stands proud, its band coming out
// over the top and down behind the front, and wrapped once more behind.
const END = (() => {
  const g = new Relief([-3, -160, 108, -18], .3, () => 0), X = 94, at = L => L.map(([o, z]) => [o + X, z]), E = [61.5, -66];
  g.each((x, z) => { const r = Math.hypot(x - E[0], z - E[1]); return 5.5 * (1 - smooth(r, 20, 44)); });
  const fade = (a, b) => t => smooth(t, 0, a) * (1 - smooth(t, 1 - b, 1));
  // The long groove: round the snail and out along the front, where it is wide
  // and shallow towards the band and steep against the fillet of the edge.
  const long = fade(.09, .2), main = at([[-17, -56], [-11.5, -69], [-13, -84], [-22, -93.5], [-36, -97], [-50, -91.5], [-58.5, -79], [-60, -63], [-54, -49], [-41, -40], [-25, -38.5], [-10, -44], [1, -56], [6.5, -72], [8.5, -89], [7, -104], [1, -120]]), rim = main.slice(10).map(([x, z], i) => [x - [0, 1, 2, 2.5, 3, 4, 5][i], z - [1, 2, 2, 1, 0, 0, 0][i]]);
  g.groove(rim, 7.5, t => 3 * fade(.3, .4)(t));
  g.groove(main, t => mix(4.6, 3, smooth(t, .45, .65)), t => 7.4 * long(t) * mix(1, .5, smooth(t, .5, .7)));
  g.groove(at([[-31, -54], [-23, -61], [-22, -72], [-31, -81], [-43, -78.5], [-48.5, -67], [-45, -54]]), t => mix(3.4, 2.6, t), t => 4 * fade(.25, .3)(t));
  // Two turns of the band behind and below, each with a narrow crest.
  g.groove(at([[-8, -104], [-24, -112.5], [-42, -117], [-60, -114.5], [-73, -103], [-80, -84], [-79, -66]]), t => mix(6.6, 5, t), t => 5.4 * fade(.45, .1)(t));
  g.groove(at([[-12, -121], [-34, -133.5], [-54, -137], [-72, -131], [-86, -116]]), 6, t => 3.4 * fade(.5, .1)(t));
  g.boss(E[0] - 1, E[1] + 1, 10.5, 1.2, {level: () => 5, cut: .4, flat: true});
  return g.polish(.6);
})();
const LOW = -153.6, HIGH = -29;
const end = (name, e) => {
  const depth = line(Array.from({length: 60}, (_, i) => { const z = mix(LOW, HIGH, i / 59); return [z, reach(FRONT, z, 12) - 3.2]; })), wide = 104, xz = (u, v) => { const z = mix(LOW, HIGH, v), X = depth(z); return [e > 0 ? X * (1 - u) : X * u, z]; };
  return {name, size: [wide, HIGH - LOW], px: .55, step: .9, faces: {near: 850, full: 230, far: 12}, base: (u, v) => { const [x, z] = xz(u, v); return [x, e * (HALF - .5), z]; }, relief: (u, v) => { const [x, z] = xz(u, v); return END.at(x, z); }};
};

// --- hollow and stem -----------------------------------------------------------------
// In front the foot is rounded off: the edge of the stem turns in to the leaf.
const round = y => { const a = Math.max(0, Math.abs(y) - 35) / 22.5; return .16 + .84 * Math.sqrt(Math.max(0, 1 - a * a)); };
const turned = ([x, z], y) => { const k = mix(1, round(y), smooth(-z, 162, 181)); return [38 + (x - 38) * (x > 38 ? k : 1), z]; };
const hollow = (() => {
  const w = wrapped(HOLLOW, 4.4, {bend: turned, fade: s => 1 - .8 * smooth(s, HOLLOW.long - 20, HOLLOW.long - 10)});
  return {name: 'hollow', size: [w.wide, w.long], px: .7, base: w.base, step: .9, faces: {near: 340, full: 110, far: 14},
    // A fillet along each edge, a shallow gouge between. It runs out where it
    // meets the under side of the roll and goes on inside that, so that no light
    // comes through the joint.
    relief: (u, v) => { const a = Math.abs((u - .5) * w.wide), d = a > FLAT + TURN + 3 ? -1.6 * smooth(a, FLAT + TURN + 3, FLAT + TURN + 4.4) : a > 51.5 ? .5 : -1.1 * smooth(51.5 - a, 0, 2) - .8 * (1 - (a / 51.5) ** 2); return d * (1 - smooth(v * w.long, w.long - 14, w.long - 7)); }};
})();
const cheek = (name, e) => {
  const lo = -183.4, hi = -148, X = z => z > -153.8 ? 46 : Math.max(30, turned([reach(HOLLOW, Math.max(z, -183)), z], HALF)[0] - 2.6);
  return {name, size: [46, hi - lo], px: .7, low: f => grid(f === 'far' ? [0, 1] : even(2), even(f === 'near' ? 12 : f === 'full' ? 5 : 1)), base: (u, v) => { const z = mix(lo, hi, v), x = X(z) * (e > 0 ? 1 - u : u); return [x, e * (HALF - .7), z]; }};
};

// The under side of the stem, beside and behind the leaves.
const under = {name: 'under', size: [111.6, 44], px: .7, low: f => grid(f === 'far' ? [0, 1] : [0, .06, .14, .26, .74, .86, .94, 1], [0, 1]), base: (u, v) => { const y = (u - .5) * 111.6; return [mix(0, turned([62, -183.4], y)[0] - .2, v), y, -183.4]; }};

// --- the leaf that rolls over the foot ---------------------------------------------------
// Its edge hangs in two lobes with a nick between.
const lip = (() => {
  const top = y => -178.2 + 1.4 * (1 - smooth(Math.abs(y), 20, 38)) + 7.5 * smooth(Math.abs(y), 33, 54) - .9 * Math.exp(-((y / 5) ** 2)) + .6 * Math.sin(y * .29 + .6) * (1 - smooth(Math.abs(y), 28, 38));
  const low = y => -187.6 - 4.4 * Math.exp(-(((Math.abs(y) - 18.5) / 11) ** 2)) + 8 * smooth(Math.abs(y), 38, 57) + 3.4 * Math.exp(-((y / 5.5) ** 2));
  const g = new Relief([-58, 0, 58, 30], .3);
  for (const [y, w, d] of [[0, 3.4, 2.4], [13, 3.4, .9], [-14, 3.2, .8], [26, 3.4, .9], [-25, 3.4, 1], [36, 3.4, 1.3], [-36.5, 3.4, 1.3]]) g.groove([[y * .92, 1], [y, 12], [y * 1.04, 20], [y * 1.02, 29]], w, t => d * smooth(t, 0, .2));
  g.polish(.5);
  return {name: 'lip', size: [122, 30], px: .6, step: .8, faces: {near: 520, full: 160, far: 18},
    // Its ends turn back into the edge of the stem.
    base(u, v) { const y = (u - .5) * 2 * 52, a = mix(-112, 118, v) * D, t = top(y), b = low(y), q = clamp((Math.abs(y) - 29) / 23), x = 35 + (22 + 12 * Math.cos(a)) * (.04 + .96 * Math.sqrt(1 - q * q)); return [x, y, (t + b) / 2 + (t - b) / 2 * Math.sin(a)]; },
    relief: (u, v) => g.at((u - .5) * 2 * HALF, v * 30)};
})();

// --- tuft of leaf tips under it, drawn in to the foot -----------------------------------------
const tuft = (() => {
  // Section [how far out, half its breadth, z], from the foot up.
  const S = curve([[2, 14, -228.2], [14, 27, -227.6], [23, 33, -224.5], [35, 38, -218], [48, 42, -210], [57, 44, -202], [57.5, 44, -195], [50, 42.5, -183]]), side = 38, bend = 28, flat = 34, half = side + bend + flat, L = S.long;
  const plan = (a, X, W) => {
    const r = Math.min(18, .45 * X, .45 * W), q = Math.abs(a), e = Math.sign(a) || 1;
    if (q < flat) return [X, e * (W - r) * q / flat]; if (q < flat + bend) { const t = (q - flat) / bend * Math.PI / 2; return [X - r + r * Math.cos(t), e * (W - r + r * Math.sin(t))]; }
    return [(X - r) * (1 - (q - flat - bend) / side), e * W];
  };
  // Length along the section at a height.
  const up = z => { let i = 1; while (i < S.pts.length - 1 && S.pts[i][2] < z) i++; const [a, b] = [S.pts[i - 1], S.pts[i]]; return mix(S.s[i - 1], S.s[i], clamp((z - a[2]) / (b[2] - a[2] || 1))); };
  const g = new Relief([-half - 1, -1, half + 1, L + 1], .3, () => -4);
  // Leaves drawn in to the foot, each ending in two blunt lobes that catch the
  // light: heights of the lobes in millimetres under the block, none quite alike.
  const leaf = (a, z, w, off, dz) => {
    const b = up(z);
    g.finger([[a * off, 3], [a * mix(off, 1, .6), b * .5], [a, b]], t => w * mix(.6, 1, smooth(t, 0, .6)), {high: t => .3 + 3.6 * smooth(t, .3, 1), crown: 2.4, n: 0, cut: 1.2, reach: 2.6, level: () => -4, part: .3});
    g.groove([[a * mix(off, 1, .35), b * .3], [a * mix(off, 1, .8), b * .68], [a, b + 3]], 2.2, t => 2 * smooth(t, .05, .6));
    for (const s of [-1, 1]) { const q = a + s * w * .52, t1 = up(z + s * dz + 2.2); g.finger([[mix(a * off, q, .72), b * .56], [mix(a * off, q, .9), b * .8], [q, t1]], t => w * mix(.4, .62, smooth(t, 0, .7)), {high: t => 1 + 6 * smooth(t, 0, .75) - .8 * smooth(t, .8, 1), crown: 2.6, n: 0, cut: .5, reach: 2.2, level: () => -4, part: .25}); }
  };
  for (const e of [-1, 1]) { leaf(e * 76, -197, 8.6, .8, 1.2); leaf(e * 55 + .6, -199, 9.4, .74, -1.3 * e); leaf(e * 34 + .8, -200, 9.2, .64, 1.6); leaf(e * 14.5 - .5, -200.8, 8.8, .5, -1.4 * e); }
  g.boss(0, up(-194), 4, 8.4, {level: () => -4, cut: 1.6, reach: 2}); g.boss(.4, up(-209), 3, 6.4, {level: () => -4, cut: 1.4, reach: 1.5});
  g.polish(.45);
  return {name: 'tuft', size: [2 * half, L], px: .6, step: .8, faces: {near: 1150, full: 330, far: 26},
    base(u, v) { const [X, W, z] = S.at(v * L), [x, y] = plan((u - .5) * 2 * half, X, W); return [x, y, z]; }, relief: (u, v) => g.at((u - .5) * 2 * half, v * L)};
})();

// The thinner cannot go below some 400 where the cuts are deep: the far form of
// the broad pieces is a plain net on their outline, and the middle form starts
// from a net twice as wide.
const net = (k, us, vs) => { const made = {}; k.low = f => { if (f === 'far') return grid(us, vs); const c = f === 'near' ? 1 : 2.2; return made[f] ??= thin(fine(k, Math.round(k.size[0] / k.step / c) + 1, Math.round(k.size[1] / k.step / c) + 1), {[f]: k.faces[f]})[f]; }; };
{ const e = (EDGE - .2) / (2 * (FLAT + TURN + EDGE)); net(front, [e, .5, 1 - e], [0, .06, .17, .29, .42, .55, .67, .79, 1]); }
net(tuft, [0, .22, .42, .58, .78, 1], [0, .3, .66, 1]);

export const forms = ['near', 'full', 'far'];
const right = end('right', 1), left = end('left', -1);
for (const k of [right, left]) net(k, [0, 1], [0, .15, .32, .5, .7, .86, 1]);
export const patches = [front, right, left, hollow, cheek('cheek-r', 1), cheek('cheek-l', -1), under, lip, tuft];
