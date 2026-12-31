// What the Marconi company's instruments of 1907 to 1912 share: terminals, screws, milled
// ebonite knobs, disc condensers, cases with a board above and below. Forms after the
// surviving pieces in AWA Review 25 (2012), Figs 9 to 32 (titanic-references/found/marconi-b).
// Metres, x out of the front, y to the viewer's right, z up.
import {place} from '../core.mjs';

export const BRASS = 'store/brass-polished', EBONITE = 'store/ebonised', INK = 'store/ink-black', PALE = 'store/paper-cream', FLEX = 'store/rubber-black', TAU = Math.PI * 2;
// Frames whose z runs up, out of the front, to the right, to the left, down.
export const up = (x, y, z, turn = 0) => place(x, y, z, turn);
export const out = (x, y, z) => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false});
export const right = (x, y, z) => ({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [x, y, z], flip: false});
export const left = (x, y, z) => ({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, y, z], flip: false});
export const down = (x, y, z) => ({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [x, y, z], flip: false});

// A terminal: flange, waisted pillar, milled nut and head. `k` scales the common one, 26 mm high.
export function terminal(g, at, k = 1, n = 10) {
  g.mat(BRASS); const m = v => v.map(([r, z]) => [r * k * .001, z * k * .001]);
  g.at(at, () => g.turn(m([[7.5, 0], [7.5, 5], [5.6, 6], [4.2, 9], [4.2, 13], [6.8, 14], [6.8, 17], [4.4, 18.5], [4.4, 20], [6.6, 21], [6.6, 24.6], [5.4, 26], [0, 26]]), n));
}
// A countersunk screw in the face of a board, with its slot.
export function screw(g, at, r = .0036, turn = 0) {
  g.mat(BRASS); g.at(at, () => { g.turn([[r, 0], [r * .9, .0004], [0, .0005]], 8); g.mat(INK); g.at(place(0, 0, .0006, turn), () => g.quad([-r * .85, -r * .11, 0], [r * 1.7, 0, 0], [0, r * .22, 0])); });
}
// A milled ebonite knob of radius r and height h on its stem.
export function knob(g, at, r, h, {stem = .006, dial = true, n = 28} = {}) {
  g.at(at, () => {
    g.mat(BRASS); g.turn([[r * .28, 0], [r * .28, stem]], 10);
    g.mat(EBONITE); g.turn([[r * .55, stem], [r * .93, stem + h * .2], [r, stem + h * .3], [r, stem + h * .86], [r * .94, stem + h], [0, stem + h]], n);
    for (let i = 0; i < n; i++) { const t = i / n * TAU; g.at(place(0, 0, 0, t), () => g.box([r - .0006, -r * .045, stem + h * .3], [r + .0009, r * .045, stem + h * .84], {skip: '-x'})); }
    g.mat(BRASS); g.turn([[r * .16, stem + h - .0002], [r * .13, stem + h + .0012], [0, stem + h + .0014]], 8);
  });
}
// The makers' disc condenser: a brass drum, its ebonite top with a white scale over half the
// round, a pointer, and the knob. Drum 100 mm across and 42 high on tuner and valve receiver.
export function condenser(g, x, y, z, value = 60, r = .050, h = .042) {
  g.at(up(x, y, z), () => {
    g.mat(BRASS); g.turn([[r * 1.04, 0], [r * 1.04, .003], [r, .004], [r, h], [r * 1.05, h + .001], [r * 1.05, h + .005], [r * .99, h + .006]], 36);
    g.mat(EBONITE); g.turn([[r * .99, h + .0045], [0, h + .0046]], 36);
    g.mat(PALE); for (let i = 0; i <= 36; i++) { const t = (i / 36 * 180 - 90) * Math.PI / 180, l = i % 6 ? .003 : .006; g.at(place(0, 0, h + .0052, t), () => g.quad([r * .95 - l, -.0003, 0], [l, 0, 0], [0, .0006, 0])); }
    g.mat(BRASS); for (const t of [2.3, 3.95]) g.at(place(0, 0, 0, t), () => { g.box([r - .001, -.006, .004], [r + .003, .006, h + .012], {bevel: .0008}); g.box([r - .001, -.0085, 0], [r + .013, .0085, .003], {bevel: .0006}); });
    g.at(place(0, 0, h + .0052, (value - 90) * Math.PI / 180), () => { g.mat(BRASS); g.box([r * .5, -.0022, 0], [r * .93, .0022, .002], {bevel: .0006}); });
    knob(g, up(0, 0, h + .005), r * .57, .014, {stem: .010});
  });
}
// A case: body between a foot board and a lid board, both standing out by `lip` and rounded.
export function casing(g, {w, d, h, foot = .012, lid = .012, lip = .006, body, boards}) {
  const X = d / 2, Y = w / 2; g.mat(boards); g.box([-X, -Y, 0], [X, Y, foot], {bevel: .004}); g.box([-X, -Y, h - lid], [X, Y, h], {bevel: .004});
  g.mat(body); g.box([-X + lip, -Y + lip, foot - .001], [X - lip, Y - lip, h - lid + .001], {bevel: .0012, skip: '-z+z'});
}
// A flexible lead through the points given, rounded between them.
export function flex(g, points, r = .003, {n = 5, mat = FLEX, sides = 6} = {}) {
  g.mat(mat); const P = i => points[Math.max(0, Math.min(points.length - 1, i))], line = [];
  for (let i = 0; i < points.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); line.push(b.map((v, k) => .5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t + (3 * v - a[k] - 3 * c[k] + d[k]) * t ** 3))); }
  line.push(points.at(-1)); g.tube(line, r, sides, {caps: true}); return line;
}
