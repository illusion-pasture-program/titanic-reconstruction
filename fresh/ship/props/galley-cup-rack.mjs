// Hanging rack of a pantry: a white frame of battens on hangers from the deckhead, brass hooks, and
// jugs, cups and pots by their handles, row on row. Origin under the middle, on the lower edge of
// the battens. `up` is how far the deckhead stands above that. crew/props/galley-plant.md.
import {thing, PANTRY, WHITE, TEAK, JAPAN, GLASS, bx, jug, hook, range, lathe} from './_galley.mjs';

// The pots are dark even on the white cloth of the counter, with sharp lights: a dark glaze, not plate.
// Its colour is not known; the store's black gloss stands for it.
const DARK = JAPAN;
// One kind to a row, counted from the row of glass: round pots, small round pots, then jugs and cups.
// In the picture the first rows behind the glass are round and dark, and farther in they cannot be told apart.
const KINDS = [[.095, false], [.130, true], [.130, true], [.110, true], [.110, true], [.125, false]];
export default thing({
  name: 'galley-cup-rack', label: 'Hanging rack with jugs', ...PANTRY, mount: 'ceiling', material: WHITE, budget: 11000, away: 6, close: 1.1, least: 60, solid: false,
  note: 'In the photograph the outermost row is of glass jugs, the rows within of dark round pots. One rack is a field of the great one; fields stand end to end. RMG 20664 shows the same hooks sharp.',
  options: {long: 1.8, deep: 1.2, up: .55, glass: true, post: 0, back: 0}, look: [0, 0, -.1],
  photos: [{file: 'other/gaps-quarters/img/cPantry.jpg', crop: [340, 150, 1090, 420], note: 'Olympic, 1920 to 1921'}, {file: 'greenwich/RMG-20664.jpg', crop: [20, 90, 1010, 540], note: 'Adriatic, 1907'}],
  body(g, {long: L, deep: D, up, glass, post, back}, n) {
    // `post`: two round posts from the floor, so far down, on the line `back`.
    if (post) { g.mat(WHITE); for (const y of [-L / 4, L / 4]) lathe(g, back, y, -post, [[.05, 0], [.05, .012], [.027, .03], [.027, post]], 6 + 4 * n); }
    const l = L / 2, d = D / 2, rows = Math.max(1, Math.round(D / .20)), m = Math.round(L / .165);
    // White bars across, their ends standing out over the last batten; the dark battens under them run lengthwise.
    g.mat(WHITE); for (const y of [-l + .10, l - .10]) { if (D > .3) bx(g, -d - .03, y - .02, .024, d + .03, y + .02, .062, .004 * (n - 1), ''); for (const x of D > .3 ? [-d + .12, d - .12] : [0]) bx(g, x - .008, y - .008, D > .3 ? .062 : .024, x + .008, y + .008, up, 0, '-z+z'); }
    for (let r = 0; r < rows; r++) { const x = -d + (r + .5) * D / rows; g.mat(TEAK); bx(g, x - .018, -l, .0, x + .018, l, .024, 0, ''); for (let i = 0; i < m; i++) { const y = -l + (i + .5) * L / m, out = glass && r === rows - 1; if (!out && (i * 7 + r * 5) % 19 === 6) continue; const [h, round] = out ? [.165, false] : KINDS[(rows - r) % KINDS.length]; hook(g, x, y, -.045, .045, n); jug(g, x, y, -.045, h, {round, a: Math.PI / 2 + .12 * Math.sin(i * 2.3 + r), mat: out ? GLASS : DARK, n: n > 1 ? 2 : 1}); } }
  },
  far(g, {long: L, deep: D, up, post, back}) { const l = L / 2, d = D / 2; g.mat(WHITE); if (post) bx(g, back - .025, -.025, -post, back + .025, .025, 0, 0, '-z+z'); bx(g, -d, -l, 0, d, l, .06, 0, ''); for (const y of [-l + .1, l - .1]) bx(g, -.012, y - .012, .06, .012, y + .012, up, 0, '-z+z'); g.mat(DARK); for (const x of D > .5 ? [-D * .28, D * .28] : [0]) bx(g, x - Math.min(.05, d), -l + .05, -.16, x + Math.min(.05, d), l - .05, -.05, 0, '+z'); void range; },
});
