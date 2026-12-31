// The bedding of the ordinary first-class cabins, for bed-scroll: pillows, a white cover,
// and under the side rail a frill of figured cotton gathered in uneven folds.
//
// bed: 'pile', as Father Browne found it in A-37: three pillows one on the other, a plain white
// cover, the frill ending a hand's breadth over the carpet. 'made', as Harland & Wolff show it on
// Olympic (H1485): one pillow on the headboard, a tight sheet, a quilt cut to the mattress.
//
// The pillows are sewn, filled and laid down by calculation (bedding-cabin/sew.py), the figure of the
// cotton is drawn after H1485 (cretonne.py), sizes and folds are read in the prints laid flat
// (measure.py); bedding-cabin.py makes the meshes. What is known and what not: crew/props/bedding-cabin.md.
//
// Axes, origin, `hand`, `wide` and `slope` are those of the bed.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {place} from '../core.mjs';
import bed, {LONG, POST} from './bed-scroll.mjs';

const RAIL = .020, BEFORE = .004;                              // from the middle of the posts in to the inner face of the rails; how far before the posts a pillow lies

const FORM = JSON.parse(readFileSync(fileURLToPath(new URL('_bedding-cabin.json', import.meta.url)), 'utf8'));
const HALF = {pile: .346, made: .397};                          // to the middle of the posts, as meshed

export default {
  name: 'bedding-cabin', label: 'Pillows, white cover and frill of figured cotton',
  evidence: 'Father Browne, A-37 (st0375, st0376): three pillows, cover, frill; Harland & Wolff H1485 (Olympic): pillow, sheet, quilt, the figure of the frill and its folds; The Shipbuilder 1911, Figs 108, 110; 1935 sale list of Olympic: "hair mattress, cover, and three pillows", "cretonne valances"', status: 'photograph',
  note: 'From the photographs: number, size and place of the pillows, height of the cover, places of the folds, where the hem ends, the parts of the figure that the folds show. Inferred: every hue of the cotton, the figure behind the folds, that A-37 had the same print, what holds up the pillow in H1485, all that lies toward the wall.',
  mount: 'floor', budget: 6200, wear: 1, solid: false, material: 'store/linen-white',
  // frame 'lattice': for bed-lattice, as in Fig. 111: the frill begins .05 higher, the quilt swells over the low rail.
  options: {form: 'plain', bed: 'made', hand: bed.options.hand, wide: bed.options.wide, slope: 0, frame: 'scroll', pillow: true},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 18600}, far: {with: {form: 'far'}, at: 9, budget: 1100}},
  look: [-.35, -.35, .70],
  photos: [
    {...bed.photos[0], note: 'Olympic: bed made'},
    {file: '../cleanTitanic2/evidence/video-every-picture/sources/st0376__commons.png', crop: [740, 660, 1808, 1800], note: 'Titanic, A-37: pillows piled', light: 'day'},
    {file: '../cleanTitanic2/evidence/video-every-picture/stills/st0375.png', crop: [830, 470, 1132, 940], note: 'Titanic, A-37', light: 'day'},
    {file: 'harland-wolff/H1485.jpg', crop: [545, 560, 860, 873], note: 'Olympic: the frill', light: 'day'}],

  draw(g, p) {
    const {form, bed: kind, hand, wide, slope, frame, pillow} = p.with, lattice = frame === 'lattice', M = FORM[`${form}-${kind}`], half = wide / 2 - .035, more = half - HALF[kind], flat = {mat: 'store/cotton-white', uv: (u, v) => [u / 1000, v / 1000]};
    if (!M) throw Error(`bed: ${kind}? It is pile or made`);
    const sheets = {cover: flat, side: p.sheet('frill'), foot: p.sheet('frill')}, linen = p.sheet('pillow');
    // The pillows were sewn for the broad bed and lay on every other one as they were: on the narrow one they
    // came .04 out through its posts and rails (the owner's note 78), and on all of them into the posts of the
    // head. A pillow is soft: it is pressed in between the rails and lies before the posts and the board.
    const room = half - RAIL, press = m => { let y = 0, x = 0; for (let i = 0; i < m.v.length; i += 3) { y = Math.max(y, Math.abs(m.v[i + 1]) / 1000); x = Math.min(x, m.v[i] / 1000); } return {k: Math.min(1, room / y), dx: Math.max(0, 2 * POST + BEFORE - LONG / 2 - x)}; };
    // On a bed of the other breadth the cover is drawn out, the frill moved.
    const across = {cover: y => y * (half - .024) / (HALF[kind] - .024), side: y => y - more, foot: y => y * (half - .040) / (HALF[kind] - .040)};
    const up = lattice ? z => z + .05 * Math.min(1, Math.max(0, (z - .026) / .426)) : z => z;
    g.at(place(0, 0, 0, 0, {tilt: -slope}), () => {
      for (const [n, m] of Object.entries(M)) if (!sheets[n]) { if (pillow) { const {k, dx} = press(m); lay(g, m, linen, y => y * k, -hand, z => z, dx, k); } } else lay(g, m, sheets[n], across[n], -hand, n === 'side' ? up : z => z);
      if (lattice) { g.mat(flat.mat); swell(g, wide / 2 - .019, hand, form); } // the posts of that bed are slimmer
    });
  },
};

// The quilt where it swells over the low rail of bed-lattice and hides it but for its lower edge (Fig. 111,
// left-hand bed). [beyond the middle of the posts, height]; toward the head it draws in behind the
// sweep of the board. That it does so to the foot is inferred: the picture ends at 1.4 m.
const SWELL = [[-.22, .714], [-.15, .729], [-.09, .738], [-.04, .735], [0, .717], [.027, .686], [.042, .646], [.049, .604], [.048, .566], [.040, .541], [.024, .534]];
function swell(g, half, hand, form) {
  const far = form === 'far', n = far ? 5 : form === 'near' ? 40 : 16, R = far ? [0, 3, 6, 8, 10].map(i => SWELL[i]) : SWELL, x0 = -.13, x1 = .945, ease = t => { const q = Math.min(1, Math.max(0, t)); return q * q * (3 - 2 * q); };
  const rows = Array.from({length: n + 1}, (_, i) => {
    const x = x0 + (x1 - x0) * i / n, s = ease((x - x0) / .17) * ease((x1 - x) / .10);
    return R.map(([o, z], j) => { const w = far ? 0 : Math.sin(j / (R.length - 1) * Math.PI); return [x, hand * (half + (o > -.02 ? -.02 + (o + .02) * s : o) + .004 * w * Math.sin(8 * x + 1)), z + .005 * w * Math.sin(5.3 * x + 2)]; });
  });
  g.loft(rows, {flip: hand > 0, uv: (i, j) => [rows[i][j][0], j * .06]});
}

// `side` 1: as meshed, open at -y. -1: turned over for the other hand.
// `dx`: moved toward the foot; `k`: how much `across` narrows it, for the light on it.
function lay(g, m, s, across, side, up, dx = 0, k = 1) {
  const ids = []; g.mat(s.mat);
  for (let i = 0; i < m.v.length / 3; i++) { const [x, y, z] = m.v.slice(i * 3, i * 3 + 3), n = m.n.slice(i * 3, i * 3 + 3), h = Math.hypot(n[0], n[1] / k, n[2]) || 1, [a, b, c] = k === 1 ? n : [n[0] / h, n[1] / k / h, n[2] / h]; ids.push(g.vertex([x / 1000 + dx, side * across(y / 1000), up(z / 1000)], [a, side * b, c], s.uv(m.uv[i * 2], m.uv[i * 2 + 1]))); }
  for (let i = 0; i < m.f.length; i += 3) { const [a, b, c] = [ids[m.f[i]], ids[m.f[i + 1]], ids[m.f[i + 2]]]; if (side > 0) g.tri(a, b, c); else g.tri(a, c, b); }
}
