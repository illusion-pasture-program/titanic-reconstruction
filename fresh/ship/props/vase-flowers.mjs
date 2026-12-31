// A vase of carnations with fern, for the tables of the parlour suites and of the second-class dining saloon;
// `bloom` and `spray` also plant the boxes of the promenades.
//
// The Shipbuilder 1911, Fig. 113, shows small vases of flowers down the second-class tables (Olympic). Which
// flowers cannot be read. Carnations with fern are inferred from the custom of the time; that flowers stood in
// the parlours is inferred as well (none are in the two photographs of B-51 and of Olympic's Adam parlour).
// A flower is made as it grows: a green cup, and three rounds of petals, the outer ones laid flat, the inner
// ones upright and crowded, every edge cut in teeth and waved. No two alike: all turn on `seed`.
// Metres. z up from the table, the vase about the axis.
const PI = Math.PI, TAU = 2 * PI, STEM = 'store/leaf-carnation', FERN = 'store/leaf-fern';
export const PINK = 'store/petal-pink', PALE = 'store/petal-white', ROSE = 'store/petal-rose';
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
// Axes with Z along `d`.
const axes = d => { const Z = unit(d), X = unit(Math.abs(Z[2]) > .95 ? cross([0, 1, 0], Z) : cross([0, 0, 1], Z)); return [X, cross(Z, X), Z]; };

// A sheet of points seen from both sides, its shine smooth over the folds: `bow` is what its normals lean to.
function sheet(g, rows, toward, bow) {
  const v = rows.map((r, i) => r.map((q, j) => {
    const a = r[Math.max(0, j - 1)], b = r[Math.min(r.length - 1, j + 1)], c = (rows[i - 1] ?? r)[j], d = (rows[i + 1] ?? r)[j]; let n = unit(cross(add(b, a, -1), add(d, c, -1))); if (Math.hypot(...n) < .5) n = unit(toward); // at the point of a leaf two corners are one
    if (n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2] < 0) n = n.map(t => -t); return g.vertex(q, unit(add(n, bow ? unit(add(q, bow, -1)) : [0, 0, 0], .7)), [j * .004, i * .008]);
  }));
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) {
    const p = rows[i][j], n = cross(add(rows[i][j + 1], p, -1), add(rows[i + 1][j], p, -1)), s = n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2] >= 0;
    const t = (a, b, c) => s ? g.tri(a, b, c) : g.tri(a, c, b); t(v[i][j], v[i][j + 1], v[i + 1][j + 1]); t(v[i][j], v[i + 1][j + 1], v[i + 1][j]);
  }
}
// A flower at `o` that looks along `d`, `R` its half breadth.
export function bloom(g, o, d, R, r, {mat = PINK, far = false} = {}) {
  const [X, Y, Z] = axes(d), at = (a, q, h) => add(add(add(o, X, q * Math.cos(a)), Y, q * Math.sin(a)), Z, h), heart = add(o, Z, R * .1);
  g.mat(STEM); g.loft([[.0014, -R * .95], [R * .20, -R * .70], [R * .23, -R * .25], [R * .30, 0]].map(([q, h]) => range(0, TAU, far ? 4 : 7).slice(0, -1).map(a => at(a, q, h))), {closeU: true});
  g.mat(mat); const rounds = far ? [[5, 1, .10, .30], [4, .62, .52, .20]] : [[8, 1, .08, .30], [8, .84, .36, .24], [7, .62, .62, .16], [5, .36, .74, .08]];
  rounds.forEach(([n, wide, up, sag], k) => {
    const turn = r() * TAU; for (let i = 0; i < n; i++) {
      const a = turn + (i + (r() - .5) * .4) / n * TAU, L = R * wide * (.90 + .2 * r()), half = Math.min(1.25, PI / n * 1.35), h = R * up * (.85 + .3 * r()), C = far ? 2 : 6, wave = r() * TAU;
      const rows = (far ? [.12, 1] : [.12, .58, 1]).map((t, m, all) => range(-1, 1, C).map((u, j) => {
        const edge = m === all.length - 1, tooth = edge && !far ? (j % 2 ? -.10 : .04) * R : 0, fold = edge && !far ? .10 * R * Math.sin(j * 2.1 + wave) : 0;
        return at(a + u * half * (.45 + .55 * t), L * t * (1 - .10 * u * u) + tooth, h * t ** .7 - sag * R * wide * t ** 3 * (k ? .4 : 1) + fold + k * .0004);
      }));
      sheet(g, rows, Z, heart);
    }
  });
}
// A frond of fern from `o` along `d`, `l` long: a rib that bows over and leaflets on both sides, shorter to the tip.
export function spray(g, o, d, l, r, {far = false, mat = FERN} = {}) {
  const D = unit(d), n = far ? 5 : 13, bend = .35 + .3 * r(), rib = range(0, 1, n).map(t => add(add(o, D, l * t), [D[0] * .4, D[1] * .4, -1], l * bend * t * t * .5));
  g.mat(mat); if (!far) g.tube(rib, .0006, 3);
  for (let i = 1; i <= n; i++) { const p = rib[i], T = unit(add(rib[i], rib[i - 1], -1)), side = unit(cross(T, [0, 0, 1])), up = unit(cross(side, T)), w = l * .24 * Math.sin(PI * (.12 + .86 * i / n)) ** .8;
    for (const s of [-1, 1]) { const A = unit(add(add([0, 0, 0], side, s), T, .55)), b = far ? .0065 : .0040, m = add(p, A, w * .5); sheet(g, [[p, p], [add(add(m, T, -b), up, .001), add(add(m, T, b), up, .001)], [add(p, A, w), add(p, A, w)]], up); } }
}
// A narrow leaf in a pair on the stem of a carnation.
const blade = (g, o, d, l, r) => { const D = unit(d), side = unit(cross(D, [0, 0, 1])), up = unit(cross(side, D)), row = range(0, 1, 4).map(t => { const q = add(add(o, D, l * t), up, l * (.25 * t - .55 * t * t)), w = .0022 * (1 - t) ** .5 + .0002; return [add(q, side, -w), q, add(q, side, w)]; }); g.mat(STEM); sheet(g, row, up); void r; };

const VASES = {
  // Outside from the foot to the lip, inside back to the water. The silver one for the parlours, glass for the tables of the second class.
  silver: {mat: 'store/silver-plate', lip: [.0335, .152], neck: [.0135, .058], out: [[0, .0005], [.034, 0], [.0355, .002], [.034, .0045], [.024, .008], [.012, .014], [.0085, .021], [.0110, .0245], [.0085, .028], [.0100, .036], [.0150, .058], [.0195, .085], [.0230, .112], [.0275, .134], [.0335, .150], [.0350, .1525], [.0340, .1535]], in: [[.0322, .1515], [.0260, .134], [.0215, .112], [.018, .085]]},
  glass: {mat: 'glass', lip: [.0285, .118], neck: [.0150, .050], out: [[0, .0005], [.030, 0], [.0312, .002], [.029, .004], [.013, .010], [.0105, .017], [.0135, .026], [.0155, .050], [.0185, .080], [.0240, .104], [.0285, .117], [.0290, .1185]], in: [[.0272, .117], [.0225, .104], [.0170, .080], [.0140, .050], [.0110, .028], [0, .026]]},
};
export default {
  name: 'vase-flowers', label: 'Vase of carnations and fern', evidence: 'The Shipbuilder 1911, Fig. 113: small vases of flowers on the second-class tables', status: 'inferred',
  note: 'Which flowers, their colour and the form of the vase are inferred', mount: 'table', budget: 11000, wear: 1, material: 'store/silver-plate',
  options: {vase: 'silver', seed: 1, form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 3.5, budget: 1700}}, joints: {}, look: [0, 0, .17], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', V = VASES[p.with.vase], r = seeded(p.with.seed * 7919 + 13), [lip, z] = V.lip, glass = p.with.vase === 'glass', n = glass ? 7 : 10; g.step = 1;
    g.mat(V.mat); g.turn(V.out.filter((_, i) => !far || i % 2 === 0 || i === V.out.length - 1), far ? 10 : 28); g.turn([V.out.at(-1), ...V.in], far ? 10 : 28);
    // Flowers in a loose dome: each stem leans on the lip and bows out to its flower.
    const heads = [], hub = z + .035;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + r() * .5, t = Math.sqrt((i + .3) / n), tilt = t * 1.18, L = (glass ? .098 : .122) * (.92 + .16 * r()), dir = [Math.sin(tilt) * Math.cos(a), Math.sin(tilt) * Math.sin(a), Math.cos(tilt)], o = [dir[0] * L, dir[1] * L, hub - .020 + dir[2] * L];
      const R = .0245 * (.88 + .24 * r()), k = lip * .72 * t, foot = [-Math.cos(a) * .004, -Math.sin(a) * .004, V.neck[1]], rim = [k * Math.cos(a), k * Math.sin(a), z];
      const line = range(0, 1, far ? 2 : 6).map(s => s < .4 ? add(foot, add(rim, foot, -1), s / .4) : (q => { const e = add(o, dir, -R * .9), b = add(rim, [0, 0, 1], .025); return [0, 1, 2].map(c => rim[c] * (1 - q) ** 2 + 2 * b[c] * q * (1 - q) + e[c] * q * q); })((s - .4) / .6));
      g.mat(STEM); g.tube(line, .0012, far ? 3 : 5); bloom(g, o, dir, R, r, {mat: [PINK, PINK, PALE, ROSE, PINK, PALE][Math.floor(r() * 6)], far}); heads.push(o);
      if (!far) for (const s of [-1, 1]) blade(g, line[4], add([Math.cos(a + s * 1.4) * .7, Math.sin(a + s * 1.4) * .7, .6], dir, .4), .045 + .02 * r(), r);
    }
    for (let i = 0, m = glass ? 6 : 9; i < m; i++) { const a = (i + .5 * r()) / m * TAU, up = .35 + .75 * r(); spray(g, [Math.cos(a) * lip * .8, Math.sin(a) * lip * .8, z - .002], [Math.cos(a), Math.sin(a), up], (glass ? .095 : .125) * (.8 + .4 * r()), r, {far}); }
  },
};
