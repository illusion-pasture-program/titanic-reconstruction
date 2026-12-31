// Standing boards on the tiles before a range or a sink: slats on cross bearers.
// crew/props/galley-plant.md.
import {thing, CASTLE, TEAK, bx, range} from './_galley.mjs';

export default thing({
  name: 'galley-duckboard', label: 'Standing board', ...CASTLE, material: TEAK, budget: 320, away: 5, solid: false,
  note: 'RMG 20344 shows a board of two planks before the range; slats before sinks are usual and inferred.',
  options: {long: 1.8, wide: .46, slats: true}, photos: [{file: 'greenwich/RMG-20344.jpg', crop: [520, 590, 720, 950], note: 'Balmoral Castle, 1910'}],
  body(g, {long: L, wide: W, slats}, n) { g.mat(TEAK); const k = slats ? 7 : 2, w = W / k; for (let i = 0; i < k; i++) bx(g, -W / 2 + i * w + (slats ? .009 : .002), -L / 2, .016, -W / 2 + (i + 1) * w - (slats ? .009 : .002), L / 2, .036, .003 * (n - 1), '-z', 1); for (const y of range(-L / 2 + .12, L / 2 - .12, Math.max(1, Math.round(L / .6)))) bx(g, -W / 2 + .01, y - .03, 0, W / 2 - .01, y + .03, .016, 0, '-z+z'); },
  far(g, {long: L, wide: W}) { g.mat(TEAK); bx(g, -W / 2, -L / 2, .0, W / 2, L / 2, .036, 0); },
});
