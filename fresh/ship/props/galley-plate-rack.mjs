// Plate rack on a pantry wall: a dark case of pigeon-holes on two brackets, the plates in piles.
// `ware`: plates, cups or bottles. Origin on the wall at the foot of the case.
// crew/props/galley-plant.md.
import {thing, PANTRY, WOOD, GLASS, CHINA, bx, plates, lathe} from './_galley.mjs';

const WINE = 'store/lamp-green';
export default thing({
  name: 'galley-plate-rack', label: 'Pigeon-hole rack', ...PANTRY, mount: 'wall', material: WOOD, budget: 3700, away: 7, solid: false,
  note: 'After the racks on the far wall in the photograph and those of RMG 20664. For bars the same rack holds bottles and glasses: inferred.',
  options: {long: 1.05, tall: .82, rows: 2, ware: 'plates'}, look: [.2, 0, .4],
  photos: [{file: 'other/gaps-quarters/img/cPantry.jpg', crop: [430, 380, 820, 480], note: 'Olympic, 1920 to 1921'}, {file: 'greenwich/RMG-20664.jpg', crop: [260, 510, 390, 670], note: 'Adriatic, 1907'}],
  body(g, {long: L, tall: H, rows, ware}, n) {
    const l = L / 2, D = ware === 'bottles' ? .20 : .28, k = Math.max(2, Math.round(L / (ware === 'plates' ? .27 : .36))), w = L / k, h = H / rows, t = .016;
    g.mat(WOOD); g.quad([.006, -l, 0], [0, L, 0], [0, 0, H]); for (let i = 0; i <= k; i++) bx(g, .006, -l + i * w - t / 2, 0, D, -l + i * w + t / 2, H, 0, '-x'); for (let j = 0; j <= rows; j++) bx(g, .006, -l - t / 2, j * h - t / 2, D + (j === rows ? .02 : 0), l + t / 2, j * h + t / 2, 0, '-x');
    for (const y of [-l + .03, l - .03]) { const s = .014; g.fill([[.006, -.20], [.05, -.19], [D * .5, -.09], [D - .03, -.008], [.006, -.008]], ([x, z]) => [x, y + s, z], {step: 9, flip: true}); g.fill([[.006, -.20], [.05, -.19], [D * .5, -.09], [D - .03, -.008], [.006, -.008]], ([x, z]) => [x, y - s, z], {step: 9}); g.quad([D - .03, y - s, -.008], [0, 2 * s, 0], [.05 - D + .03, 0, -.182]); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < k; i++) {
      const y = -l + (i + .5) * w, z = j * h + t / 2 + .001, q = (i * 3 + j * 5) % 7;
      if (ware === 'plates') { if (q !== 4) plates(g, D * .54, y, z, Math.min(.118, w * .44), h * (.45 + .06 * (q % 4)), n); }
      else if (ware === 'cups') for (const e of [-.09, .09]) for (const x of [.09, .20]) { if ((q + (x > .1)) % 5 === 3) continue; g.mat(CHINA); lathe(g, x, y + e, z, n > 1 ? [[.022, 0], [.024, .01], [.040, .04], [.043, .065], [.038, .063], [.0005, .012]] : [[.023, 0], [.041, .042], [.043, .065], [.0005, .015]], 7 * n); }
      else for (const e of [-.12, -.04, .04, .12]) { if ((q + Math.round(e * 25)) % 6 === 2) continue; if (j % 2) { g.mat(GLASS); lathe(g, .10, y + e, z, [[.028, 0], [.004, .005], [.004, .06], [.026, .08], [.030, .13]], 7 * n); } else { g.mat(WINE); lathe(g, .10, y + e, z, [[.036, 0], [.037, .19], [.030, .215], [.014, .24], [.014, .29], [.0005, .291]], 7 * n); } }
    }
  },
  far(g, {long: L, tall: H, ware}) { const l = L / 2, D = ware === 'bottles' ? .20 : .28; g.mat(WOOD); bx(g, 0, -l, 0, D * .6, l, H, 0, '-x'); bx(g, D * .6, -l, H / 2 - .012, D, l, H / 2 + .012, 0, '-x'); bx(g, D * .6, -l, H - .02, D, l, H, 0, '-x'); g.mat(ware === 'bottles' ? WINE : CHINA); for (const z of [0, H / 2]) bx(g, D * .6, -l + .04, z + .02, D - .03, l - .04, z + H * .27, 0, '-x-z'); },
});
