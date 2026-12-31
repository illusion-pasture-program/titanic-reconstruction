// Sinks of the galleys and pantries: copper or lead-lined troughs in a wooden case, a grooved
// draining board, bib cocks on the wall over them. `taps` is off where no water is laid on.
// crew/props/galley-plant.md.
import {thing, WOOD, TOP, COPPER, LEAD, STEEL, BRASS, GALV, bx, bar, lathe, range, boards} from './_galley.mjs';

// Upright cock with a cross handle; its nose looks along +x and turns down.
function crossCock(g, x, y, z, n) {
  g.mat(BRASS); lathe(g, x, y, z - .016, [[.017, 0], [.017, .036], [.011, .046], [.013, .062], [.006, .070], [.006, .096], [.0005, .097]], 5 + 2 * n);
  g.tube([[x, y, z + .014], [x + .075, y, z + .014], [x + .095, y, z + .004], [x + .095, y, z - .022]], .0095, 4 + n, {caps: true});
  for (const [a, b] of [[.024, 0], [0, .024]]) g.tube([[x - a, y - b, z + .078], [x + a, y + b, z + .078]], .0045, 3 + n, {caps: true});
}

export default thing({
  name: 'galley-sink', label: 'Galley sink', status: 'similar', ship: 'Aquitania', material: WOOD, budget: 1500, away: 7, solid: true,
  evidence: 'RMG 20570, sinks along the ship’s side at the left, with their cocks on the plating (Aquitania, 1914); Shipbuilder 1911, p. 102, for the sculleries',
  note: 'Copper in the pantries, where silver and china were washed, lead elsewhere: after RMG 20345, inferred here. The back stands to the wall.',
  options: {long: 1.8, deep: .7, tall: .9, bowls: 2, lining: 'lead', taps: true, board: true}, joints: {fresh: [-.33, .1, 1.12], hot: [-.33, -.1, 1.12], waste: [0, 0, 0]}, look: [.2, 0, .8],
  photos: [{file: 'greenwich/RMG-20570.jpg', crop: [20, 440, 320, 760], note: 'Aquitania, 1914'}],
  body(g, {long: L, deep: D, tall: T, bowls, lining, taps, board}, n) {
    const l = L / 2, x0 = -D / 2, x1 = D / 2, M = lining === 'copper' ? COPPER : LEAD, drain = board && L > 1.3 ? Math.min(.60, L * .28) : 0, w = (L - drain - .06) / bowls, z = T - .34;
    g.mat(WOOD); for (const y of range(-l + .05, l - .05, L > 1.6 ? 2 : 1)) for (const x of [x0 + .05, x1 - .05]) bx(g, x - .035, y - .035, 0, x + .035, y + .035, y > l - drain ? T - .12 : z - .03, 0, '-z+z');
    const e = l - drain; bx(g, x0, -l, z - .03, x1 - .02, e, T - .05, 0, '+z-x'); boards(g, [x1 - .018, -l, z - .03], [0, e + l, 0], [0, 0, T - .02 - z], .13); if (drain) { g.mat(WOOD); bx(g, x0, e, T - .12, x1 - .03, l, T - .045, 0, '+z-x'); }
    // The rim, and the troughs let into it.
    const rim = (a, b, c, d) => bx(g, a, b, T - .05, c, d, T, .004, '-z', 1); g.mat(TOP); rim(x0, -l, x0 + .09, e); rim(x1 - .06, -l, x1, e); for (let i = 0; i <= bowls; i++) { const y = -l + i * w; rim(x0 + .09, y, x1 - .06, y + .06); }
    g.mat(M); for (let i = 0; i < bowls; i++) { const a = -l + i * w + .06, b = -l + (i + 1) * w, p = x0 + .09, q = x1 - .06, s = .03; g.quad([p + s, a + s, z], [q - p - 2 * s, 0, 0], [0, b - a - 2 * s, 0]); g.quad([p, a, T - .002], [s, 0, z - T], [0, b - a, 0]); g.quad([q, b, T - .002], [-s, 0, z - T], [0, a - b, 0]); g.quad([q, a, T - .002], [0, s, z - T], [p - q, 0, 0]); g.quad([p, b, T - .002], [0, -s, z - T], [q - p, 0, 0]); g.mat(STEEL); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [(p + q) / 2, (a + b) / 2, z + .001], flip: false}, () => g.turn([[.035, 0], [.030, .003], [.0005, .001]], 8)); g.mat(M); bar(g, [[(p + q) / 2, (a + b) / 2, z - .03], [(p + q) / 2, (a + b) / 2, z - .16], [x0 + .06, (a + b) / 2, z - .22], [x0 + .06, (a + b) / 2, 0]], .024, 5 + n); }
    if (drain) { g.mat(TOP); g.quad([x0, e, T], [D, 0, 0], [0, drain, 0], {uv: (s, t) => [s, t]}); bx(g, x0, l - .02, T, x1, l, T + .025, 0, '-z'); bx(g, x1 - .02, e, T - .05, x1, l, T + .025, 0, ''); for (let k = 1; k < 3 + 3 * n; k++) { const x = x0 + D * k / (3 + 3 * n); bx(g, x - .006, e + .03, T, x + .006, l - .04, T + .006, 0, '-z'); } }
    // One hot and one cold cock to a bowl, side by side, upright, with cross handles, on two pipes along
    // the back of the trough: RMG 20570. The pipes come up at one end.
    if (taps) {
      const Y = range(0, bowls - 1, Math.max(1, bowls - 1)).map(i => -l + (i + .5) * w + .03), end = -l + .035;
      [[.026, T + .035, -.045], [.052, T + .075, .045]].forEach(([dx, z1, k]) => { const x = x0 + dx, r = .0125; g.mat(GALV); g.tube([[x, end + dx, 0], [x, end + dx, z1 - .03], [x, end + dx + .03, z1], [x, Math.max(...Y.slice(0, bowls)) + k + .02, z1]], r, 5 + n, {caps: true}); for (const y of Y.slice(0, bowls)) crossCock(g, x, y + k, z1, n); });
    }
    g.mat(TOP); bx(g, x0, -l, T, x0 + .02, e, T + .16, 0, '-z-x');
  },
  far(g, {long: L, deep: D, tall: T, lining, bowls}) { const l = L / 2; g.mat(WOOD); bx(g, -D / 2, -l, T - .36, D / 2, l, T - .02, 0, '+z'); g.mat(TOP); bx(g, -D / 2, -l, T - .02, D / 2, l, T, 0, ''); g.mat(lining === 'copper' ? COPPER : LEAD); void bowls; g.quad([-D / 2 + .09, -l + .06, T + .002], [D - .15, 0, 0], [0, L * .7, 0]); },
});
