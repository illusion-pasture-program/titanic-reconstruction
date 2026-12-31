// The bedding of B-58: mattress under its sheet, four pillows, an eiderdown of
// silk satin, and a pleated valance inside the side boards down to the carpet.
//
// The stuffed things are sewn, filled and laid down by calculation, along seams
// read in H1728 (bedding-b58/sew.py); bedding-b58.py makes meshes and sheets of
// them. What is measured, inferred and open: crew/props/bedding-b58.md.
//
// Axes and origin are those of the bed that holds it: +x to the foot, +y the
// room, z up, on the carpet under its middle. `slope` is the bed's lean too.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {place, addMaterial} from '../core.mjs';
import bed from './bed-iron-b58.mjs';

const FORM = JSON.parse(readFileSync(fileURLToPath(new URL('_bedding-b58.json', import.meta.url)), 'utf8'));
const LINEN = 'store/linen-white', X = .982, L = .939, W = .578, TOP = .632, ROUND = .045;

export default {
  name: 'bedding-b58', label: 'Silk eiderdown, pillows and pleated valance',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912)', status: 'photograph',
  note: 'From the photograph: outline, thickness, the seam round the quilt, most of its tufts, the pleats of the valance and their creases, two pillows above and the ends of what lies under them. Inferred: the hue of both silks, for no source names one; that they are silk; the smaller creases, which come of the sewing; two pillows below; everything on the side of the wall.',
  mount: 'floor', budget: 16000, wear: 1, solid: false, material: LINEN,
  options: {form: 'plain', slope: bed.options.slope},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 48000}, far: {with: {form: 'far'}, at: 9, budget: 3200}},
  look: [.45, .50, .68],
  photos: [
    {...bed.photos[0], crop: [370, 470, 770, 835]},
    {file: 'harland-wolff/H1728.jpg', crop: [390, 520, 700, 650], note: 'The eiderdown', light: 'day'},
    {file: 'harland-wolff/H1728.jpg', crop: [390, 625, 690, 810], note: 'The valance', light: 'day'},
    {file: 'harland-wolff/H1728.jpg', crop: [560, 470, 755, 570], note: 'The pillows', light: 'day'}],

  draw(g, p) {
    const {form, slope} = p.with, M = FORM[form], far = form === 'far', near = form === 'near';
    // All of a sheet is silk or none of it: so the silks take the same sheet as a material of their own (#1412).
    const silk = piece => { const s = p.sheet(piece), mat = s.mat + '~silk'; addMaterial(mat, {...s.material, silk: true}); return {...s, mat}; };
    g.at(place(0, 0, 0, 0, {tilt: -slope}), () => {
      mattress(g, far, near);
      const quilt = silk('quilt'), cloth = silk('valance');
      lay(g, M.quilt, quilt); if (!far) cord(g, M.quilt, p.sheet('quilt'), near);
      for (let k = 0; k < 4; k++) lay(g, M['pillow' + k], p.sheet(k % 2 ? 'pillow-room' : 'pillow-wall'));
      lay(g, M.valance, cloth);
      if (!far) lay(g, FORM.back, cloth);
      // The one at the wall is seen only from under the bed.
      g.at(place(0, 0, 0, Math.PI), () => lay(g, FORM.wall, cloth));
    });
  },
};

function lay(g, m, s) {
  const ids = []; g.mat(s.mat);
  for (let i = 0; i < m.v.length / 3; i++) ids.push(g.vertex(m.v.slice(i * 3, i * 3 + 3).map(v => v / 1000), m.n.slice(i * 3, i * 3 + 3), s.uv(m.uv[i * 2], m.uv[i * 2 + 1])));
  for (let i = 0; i < m.f.length; i += 3) g.tri(ids[m.f[i]], ids[m.f[i + 1]], ids[m.f[i + 2]]);
}

// The edge of the quilt is bound: a cord of the same silk, seen in H1728 as a
// thin dark line under it. Its way is the rim of the mesh, room side, foot and head.
function cord(g, m, s, near) {
  const W = 1190, H = 1470, on = [];
  for (let i = 0; i < m.v.length / 3; i++) { const [u, v] = [m.uv[i * 2], m.uv[i * 2 + 1]]; if (u > W - .2 || v < .2 || v > H - .2) on.push([v < .2 ? u : v > H - .2 ? W + H + (W - u) : W + v, m.v.slice(i * 3, i * 3 + 3).map(q => q / 1000)]); }
  on.sort((a, b) => a[0] - b[0]);
  const way = []; let last = -99; for (const [d, q] of on) if (d - last > (near ? 9 : 22)) { way.push(q); last = d; }
  const k = near ? 7 : 4; g.mat(s.mat);
  const from = g.uv.length; g.tube(way, .0028, k, {caps: true});
  // It has no place on the sheet: it takes a calm bit of the quilt, without the silk, else it glitters.
  for (let i = from; i < g.uv.length; i += 2) { const [a, b] = s.uv(1005 + (i / 2 % k), 205); g.uv[i] = a; g.uv[i + 1] = b; }
}

// Mattress in a sheet drawn tight and tucked in. H1728 shows its side as one
// smooth white band from .52 to under the quilt.
function mattress(g, far, near) {
  g.mat(LINEN);
  const n = far ? 1 : near ? 5 : 3, ring = (z, d, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([i, j], k) => Array.from({length: n + 1}, (_, t) => { const a = (k + t / n) * Math.PI / 2; return [i * (L - d - r) + r * Math.cos(a), j * (W - d - r) + r * Math.sin(a), z]; }));
  const rows = [ring(.456, .014, .03), ring(.476, .002, .04), ring(.53, 0, .045), ring(TOP - ROUND, 0, .045)];
  for (const a of far ? [Math.PI / 4] : near ? [.35, .75, 1.15] : [.5, 1.05]) rows.push(ring(TOP - ROUND + ROUND * Math.sin(a), ROUND * (1 - Math.cos(a)), .045));
  rows.push(ring(TOP, ROUND, .045));
  g.loft(rows, {closeU: true});
  // Above and below, flat; the figure of the linen in metres.
  for (const [row, z] of [[rows.at(-1), 1], [rows[0], -1]]) {
    const ids = row.map(q => g.vertex(q, [0, 0, z], [q[0], q[1]]));
    for (let i = 1; i < ids.length - 1; i++) if (z > 0) g.tri(ids[0], ids[i], ids[i + 1]); else g.tri(ids[0], ids[i + 1], ids[i]);
  }
}
