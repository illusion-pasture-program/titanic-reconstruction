// Joinery of chart room and navigating room: chart table, settee, chart chest, box for the
// chronometers, locker for the signal flags. Drawers run in the carcass; `out` pulls one of them.
//
// Sale of Olympic, 1935, lots 22 to 27 and 65: table 6 ft 6 with five drawers, settee 6 ft 6 with four,
// chronometer box 2 ft 8, chart chest 13 ft with eight long drawers. Everything but those lengths and
// numbers is inferred. The flag locker is inferred altogether. Page: crew/props/bridge-joinery.md.
// x out of the wall, y to the right of who faces it, z up; origin on the floor at the wall.
import {place} from '../core.mjs';
import {BRASS, PI, lathe} from '../bridge/shapes.mjs';
import {plank as box} from './_lower.mjs';

const WOOD = 'store/mahogany', OUT = [1, 0, 0], SEAT = .44;
// [long, deep, high, rows of drawers from the floor up: [z0, z1, how many]]
const KIND = {
  table: [1.98, .84, .92, [[.56, .71, 3], [.73, .87, 2]]], settee: [1.98, .66, SEAT, [[.07, .37, 4]]],
  chest: [3.96, .82, .98, [0, 1, 2, 3].map(i => [.10 + i * .205, .295 + i * .205, 2])], chronometers: [.813, .46, .86, []], flags: [1.32, .36, 1.30, []],
};
// Flags lie rolled in their holes: colours of the signal code. Which hole holds which is not known.
const BUNTING = ['store/red-paint', 'store/enamel-white', 'store/serge-navy', 'store/canvas'];
export default {
  name: 'bridge-joinery', label: 'Joinery of the chart room', evidence: 'Sale of Olympic, 1935, lots 22 to 27 and 65: lengths and numbers of drawers', status: 'sister', ship: 'Olympic', note: 'Depths, heights and the order of the drawers inferred; the flag locker altogether',
  mount: 'floor', budget: 7000, wear: 2, material: WOOD, solid: true, options: {form: 'plain', kind: 'table', out: null, long: null}, forms: {far: {with: {form: 'far'}, at: 5, budget: 700}}, look: [.8, 0, .8], photos: [],
  draw(g, p) {
    const {form, kind, out, long} = p.with, far = form === 'far', K = KIND[kind]; if (!K) throw Error(`no kind ${kind}`);
    const [L0, D, H, rows] = K, L = long ?? L0, w = L / 2, b = far ? 0 : .003; g.step = 9; g.mat(WOOD);
    const knob = (x, y, z) => { if (far) return; g.mat(BRASS); lathe(g, [x, y, z], OUT, [[.016, 0], [.016, .003], [.007, .005], [.007, .012], [.013, .018], [.013, .024], [.008, .028], [0, .029]], 14); g.mat(WOOD); };
    // A carcass with its drawers: ends, back, floor, rails between, fronts.
    const carcass = (z0, z1) => {
      box(g, 0, -w, z0, .015, w, z1, 0); for (const e of [-1, 1]) box(g, .015, e > 0 ? w - .022 : -w, z0, D - .03, e > 0 ? w : -w + .022, z1, b); box(g, .015, -w + .022, z0, D - .032, w - .022, z0 + .015, 0);
      let n = 0; for (const [a, c, many] of rows) { const wide = (2 * w - .044) / many; for (const z of [a - .02, c]) box(g, D - .055, -w + .022, z, D - .032, w - .022, z + .02, 0);
        for (let i = 0; i < many; i++, n++) { const y0 = -w + .022 + i * wide, y1 = y0 + wide, dx = out === n ? .32 : 0, f = D - .032 + dx; if (i) box(g, D - .055, y0 - .010, a, D - .032, y0 + .010, c, 0);
          box(g, f, y0 + .006, a - .008, f + .020, y1 - .006, c + .008, b); if (dx) { box(g, f - .42, y0 + .014, a + .004, f, y0 + .026, c - .01, 0); box(g, f - .42, y1 - .026, a + .004, f, y1 - .014, c - .01, 0); box(g, f - .42, y0 + .026, a + .004, f, y1 - .026, a + .012, 0); }
          for (const q of wide > .7 ? [.22, .78] : [.5]) knob(f + .020, y0 + wide * q, (a + c) / 2);
          if (!far) { g.mat(BRASS); lathe(g, [f + .020, (y0 + y1) / 2, c - .018], OUT, [[.008, 0], [.007, .0016], [0, .002]], 12); g.mat(WOOD); } } }
    };
    if (kind === 'table') {
      for (const [x, y] of [[.05, -w + .05], [.05, w - .05], [D - .075, -w + .05], [D - .075, w - .05]]) { g.at(place(x, y, 0), () => g.turn([[.028, 0], [.030, .02], [.024, .05], [.030, .30], [.036, .47], [.028, .485], [.038, .50]], far ? 6 : 20)); box(g, x - .038, y - .038, .50, x + .038, y + .038, .54, b); }
      carcass(.54, .89); box(g, 0, -w - .02, .89, D, w + .02, H, far ? 0 : .006);
      for (const e of [-1, 1]) box(g, .01, e > 0 ? w + .008 : -w - .020, H, D - .01, e > 0 ? w + .020 : -w - .008, H + .018, b); box(g, .0, -w - .02, H, .012, w + .02, H + .05, b); box(g, D - .012, -w - .02, H, D, w + .02, H + .012, b); // ledges, so that nothing slides off
    } else if (kind === 'settee') {
      box(g, .03, -w + .02, 0, D - .06, w - .02, .05, 0); carcass(.05, .39); box(g, 0, -w, .39, D, w, .41, b);
      for (const e of [-1, 1]) box(g, 0, e > 0 ? w - .03 : -w, .41, D - .02, e > 0 ? w : -w + .03, .68, far ? 0 : .008);
      box(g, 0, -w + .03, .41, .014, w - .03, .92, 0); // back board behind the cushions
      g.mat('store/leather-dark'); const n = far ? 1 : 3, s = (2 * w - .07) / n; for (let i = 0; i < n; i++) { const y = -w + .035 + i * s; g.box([.10, y + .003, .41], [D - .01, y + s - .003, .52], {bevel: far ? 0 : .028, step: 9}); } g.box([.014, -w + .032, .43], [.11, w - .032, .92], {bevel: far ? 0 : .03, step: 9});
      g.mat(WOOD); box(g, 0, -w, .92, .05, w, .97, b);
    } else if (kind === 'chest') {
      box(g, .03, -w + .02, 0, D - .07, w - .02, .06, 0); carcass(.06, H - .035); box(g, 0, -w - .015, H - .035, D, w + .015, H, far ? 0 : .006);
    } else if (kind === 'chronometers') {
      // A padded chest at the height of a table: three chronometers side by side under a lid, with a glass over them.
      box(g, .02, -w + .02, 0, D - .03, w - .02, .06, 0); box(g, .0, -w, .06, D, w, H - .06, far ? 0 : .004); box(g, -.0, -w - .012, H - .06, D + .012, w + .012, H - .045, b); box(g, 0, -w, H - .045, D, w, H, far ? 0 : .006);
      if (!far) { for (const e of [-1, 1]) { box(g, D, e * .19 - .16, .12, D + .010, e * .19 + .16, H - .11, .004); knob(D + .010, e * .045, .46); } g.mat(BRASS); lathe(g, [D, 0, H - .034], OUT, [[.012, 0], [.011, .002], [0, .0025]], 14); for (const y of [-w + .10, w - .10]) g.box([-.002, y - .03, H - .052], [.004, y + .03, H - .036], {step: 1}); }
    } else {
      // Holes in rows, open in front, a flag rolled up in each.
      const cols = 6, up = 5, t = .012, z0 = .08, cw = (2 * w - t) / cols, ch = (H - .03 - z0 - t) / up; box(g, .02, -w + .02, 0, D - .03, w - .02, z0, 0); box(g, 0, -w, z0, .012, w, H - .03, 0);
      for (let i = 0; i <= cols; i++) { const y = -w + i * cw; box(g, .012, y, z0, D, y + t, H - .03, 0); } for (let j = 0; j <= up; j++) for (let i = 0; i < cols; i++) { const y = -w + i * cw; box(g, .012, y + t, z0 + j * ch, D, y + cw, z0 + j * ch + t, 0); } box(g, 0, -w - .015, H - .03, D + .015, w + .015, H, b);
      for (let j = 0; j < up; j++) for (let i = 0; i < cols; i++) { const y = -w + t + (i + .5) * cw - t / 2, z = z0 + t + j * ch, r = .056 + .012 * ((i * 7 + j * 5) % 4) / 3; g.mat(BUNTING[(i * 3 + j * 2) % BUNTING.length]); lathe(g, [.06, y, z + r], OUT, [[0, 0], [r * .8, .006], [r, .03], [r * 1.02, D - .13], [r * .84, D - .105], [r * .5, D - .115], [0, D - .11]], far ? 5 : 14); if (!far) { g.mat('store/ivory-paint'); box(g, D, y - .022, z + ch - t - .004, D + .0015, y + .022, z + ch - .002, 0, '-x'); } }
    }
    void PI;
  },
};
