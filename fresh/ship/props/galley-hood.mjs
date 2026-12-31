// Hood over the boiling pots of a galley: sheet iron with cut corners, two bright riveted bands round
// its rim, drawn in to a neck that goes into the side of the trunk of foul air. It hangs by four rods.
// Origin under the middle, on the foot of the rim; `up` to the deckhead, `to` where the side of the
// trunk stands before (+) or behind (-) the middle, `at` how high its middle lies over the rim.
// crew/props/galley-plant.md.
import {thing, WILSON, SHEET, STEEL, IRON, bx, range} from './_galley.mjs';

const ring = (l, d, c, z) => [[d, -l + c], [d, l - c], [d - c, l], [-d + c, l], [-d, l - c], [-d, -l + c], [-d + c, -l], [d - c, -l]].map(([x, y]) => [x, y, z]);
export default thing({
  name: 'galley-hood', label: 'Hood over the stock pots', ...WILSON, mount: 'ceiling', material: SHEET, budget: 900, away: 12, solid: false,
  note: 'Form, bands and rivets from RMG 20651, where it hangs over the boiling pots and joins the trunk above. The range in the same picture, and that of RMG 20570, has none. That Titanic had one here is inferred: The Shipbuilder 1911, p. 121, says foul air was drawn from the galleys.',
  options: {long: 1.8, deep: 1.0, up: 1.1, to: -.5, at: .5, neck: .2}, joints: {foul: [-.5, 0, .5]}, look: [0, 0, .2],
  photos: [{file: 'greenwich/RMG-20651.jpg', crop: [560, 270, 930, 420], note: 'Aquitania, 1914'}],
  body(g, {long: L, deep: D, up, to, at, neck: h}, n) {
    const l = L / 2, d = D / 2, c = Math.min(.24, D * .24), w = .17, a = .15, top = at - h / 2;
    g.mat(SHEET); const R = [ring(l, d, c, 0), ring(l, d, c, .115), ring(w, a, .03, top)]; const run = R.map(r => r.reduce((t, p, i) => [...t, t[i] + Math.hypot(r[(i + 1) % 8][0] - p[0], r[(i + 1) % 8][1] - p[1])], [0])), mid = run.map(t => t[8] / 2);
    g.loft(R.map(r => [...r, r[0]]), {both: true, creaseRow: [1], creaseCol: range(0, 8, 8), uv: (i, j) => [run[i][j] - mid[i], i < 2 ? i * .115 : .115 + Math.hypot(top - .115, d - a)]});
    g.mat(STEEL); for (const z of [0, .088]) g.loft([[0, 0], [.004, 0], [.004, .028], [0, .028]].map(([o, q]) => { const r = ring(l + o, d + o, c, z + q); return [...r, r[0]]; }), {creaseCol: range(0, 8, 8), creaseRow: [1, 2]});
    if (n > 1) for (const z of [.014, .102]) { const r = ring(l + .004, d + .004, c, z); r.forEach((p, i) => { const q = r[(i + 1) % 8], m = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .13)); for (let k = 0; k < m; k++) { const t = (k + .5) / m, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; bx(g, x - .006, y - .006, z - .006, x + .006, y + .006, z + .006, 0, ''); } }); }
    // The neck: up out of the cone, then level into the side of the trunk.
    g.mat(SHEET); bx(g, -a, -w, top - .01, a, w, at + h / 2, .004, '-z'); bx(g, Math.min(to, Math.sign(to) * a), -w, at - h / 2, Math.max(to, Math.sign(to) * a), w, at + h / 2, .004, to < 0 ? '-x+x' : '-x+x');
    const s = Math.sign(to) * .012; g.mat(STEEL); bx(g, Math.min(to, to - s), -w - .02, at - h / 2 - .02, Math.max(to, to - s), w + .02, at + h / 2 + .02, 0, '');
    g.mat(IRON); for (const y of [-l + c, l - c]) for (const x of [-d + .02, d - .02]) bx(g, x - .006, y - .006, .10, x + .006, y + .006, up, 0, '-z+z');
  },
  far(g, {long: L, deep: D, to, at}) {
    const l = L / 2, d = D / 2, sq = (a, b, z) => [[b, -a, z], [b, a, z], [-b, a, z], [-b, -a, z], [b, -a, z]]; g.mat(SHEET); g.loft([sq(l, d, 0), sq(l, d, .115), sq(.17, .15, at - .1)], {both: true, creaseRow: [1], creaseCol: [0, 1, 2, 3, 4]}); bx(g, Math.min(to, .15), -.17, at - .1, Math.max(to, .15), .17, at + .1, 0, '');
  },
});
