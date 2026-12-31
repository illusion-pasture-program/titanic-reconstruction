// Pan rack over a range: two bright oval gratings one above the other, hung by rods from the
// deckhead, the copper on and under them. Origin under the middle, on the foot of the lower tier;
// `up` to the deckhead. crew/props/galley-plant.md.
import {thing, WILSON, STEEL, IRON, BRASS, bx, bar, pan, range} from './_galley.mjs';

export default thing({
  name: 'galley-pan-rack', label: 'Pan rack over the range', ...WILSON, mount: 'ceiling', material: STEEL, budget: 6000, away: 10, solid: false,
  note: 'Form and maker’s plate from RMG 20570, pans on it after RMG 20344. Number of pans inferred. No hood stood over that range.',
  options: {long: 3.0, deep: 1.1, up: 1.0, tiers: 2}, look: [0, 0, .2],
  photos: [{file: 'greenwich/RMG-20570.jpg', crop: [150, 230, 720, 420], note: 'Aquitania, 1914'}, {file: 'greenwich/RMG-20344.jpg', crop: [60, 260, 660, 460], note: 'Balmoral Castle, 1910'}],
  body(g, {long: L, deep: D, up, tiers}, n) {
    const l = L / 2, d = D / 2, c = .13, N = 2 * n, ring = k => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => range(0, Math.PI / 2, N).map(t => { const u = q * Math.PI / 2 + t; return [a * (d * k - c) + c * Math.cos(u), b * (l * k - c) + c * Math.sin(u)]; }));
    for (let i = 0; i < tiers; i++) {
      const z = i * .30, R = ring(1), P = [...R, R[0]]; g.mat(STEEL); g.loft([z, z + .07].map(h => P.map(([x, y]) => [x, y, h])), {both: true});
      for (const y of range(-l + .14, l - .14, Math.round(L / (n > 1 ? .09 : .22)))) bx(g, -d + .004, y - .008, z + .004, d - .004, y + .008, z + .012, 0, '-x+x'); bx(g, -.015, -l + .01, z + .012, .015, l - .01, z + .022, 0, '-y+y');
      const m = Math.round(L / .42); for (let k = 0; k < m; k++) for (const s of [-1, 1]) { const q = (k * 3 + i * 2 + (s > 0 ? 1 : 0)) % 7; if (q > 4) continue; const r = [.17, .13, .19, .11, .15][q]; pan(g, s * (d - .26), -l + .22 + (L - .44) * (k + .5) / m, z + .014, r, [.16, .13, .11, .12, .20][q], {handles: q === 3 ? 1 : 2, a: q === 3 ? (s > 0 ? Math.PI : 0) : k, lid: q === 4, n}); }
    }
    // A flat bar under each tier from hanger to hanger carries it.
    g.mat(IRON); for (let i = 0; i < tiers; i++) for (const y of [-l + .25, l - .25]) bx(g, -d, y - .014, i * .30 - .006, d, y + .014, i * .30 + .006, 0, '');
    g.mat(BRASS); bx(g, d + .001, -.34, .018, d + .006, .34, .052, .002 * (n - 1), '-x');
    g.mat(IRON); for (const y of [-l + .25, l - .25]) for (const x of [-d + .02, d - .02]) bx(g, x - .008, y - .012, .01, x + .008, y + .012, up, 0, '-z+z'); void bar;
  },
  far(g, {long: L, deep: D, up, tiers}) { const l = L / 2, d = D / 2; g.mat(STEEL); for (let i = 0; i < tiers; i++) bx(g, -d, -l, i * .3, d, l, i * .3 + .05, 0, ''); g.mat('store/copper-polished'); bx(g, -d + .1, -l + .2, (tiers - 1) * .3 + .05, d - .1, l - .2, (tiers - 1) * .3 + .17, 0); g.mat(IRON); for (const y of [-l + .25, l - .25]) bx(g, -.012, y - .012, .3, .012, y + .012, up, 0, '-z+z'); },
});
