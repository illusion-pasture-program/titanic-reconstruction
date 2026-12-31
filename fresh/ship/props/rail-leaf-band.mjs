// Carved garland under the hand rails of both first-class stairs: laurel leaves
// that lie over each other like scales, with berries, bound by two crossed ribbons.
// One whole repeat with the crossing in its middle; both faces of the rail, open
// above, below and at the ends, where rail, frame and the next piece lie against it.
//
// Every leaf, berry and ribbon is a form of its own: _garland.py. Two layouts, for
// Rau's level and his raking rail differ. crew/props/rail-leaf-band.md.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const FORM = JSON.parse(readFileSync(at('_rail-leaf-band.json'), 'utf8'));
const RAU = 'found/balustrade-bay/rau-grand-stairway-second-landing-loc-master-13235.tif', BOAT = 'found/balustrade-bay/rau-main-stairway-loc-master-8468.tif';
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

export default {
  name: 'rail-leaf-band', label: 'Carved oak garland of laurel under the hand rail',
  evidence: 'Rau 1911, Olympic: LC-DIG-ds-10900 (raking rail of the upper flight) and ds-10000 (level rails of the boat deck)',
  status: 'sister', ship: 'Olympic',
  note: 'Number, place, length and breadth of leaves, berries and ribbons measured on one repeat of the level and one of the raking rail. The belly of the garland is worked out from the way its ribbons bend in a view from the side. How far single leaves are lifted is judged by the breadth of their shadows. The back is drawn as the front mirrored.',
  mount: 'wall', budget: 900, wear: 1, material: 'store/oak-carved',
  // `rake`, rise over run, is given by _bend.mjs: the crossing then stands square
  // to the slope and not upright.
  // `width` has to be the length of BANDS['rail-leaf-band'] in rooms/stairs-parts.mjs,
  // or the pieces do not meet. Rau's is .50, and so is the room's (#1728).
  options: {width: .50, height: .064, rake: 0, form: 'middle'},
  look: [.036, 0, 0],
  photos: [
    // For this one: node fresh/bench.mjs rail-leaf-band --with rake=-.0001,form=near
    {file: at('rail-leaf-band/whole.jpg'), note: 'One repeat of the raking rail, straightened', light: 'lamp', eye: [3, 0, 0], target: [0, 0, 0], fov: 1.043},
    {file: at('rail-leaf-band/level.jpg'), note: 'One repeat of the level rail, straightened', light: 'lamp'},
    {file: BOAT, crop: [1440, 4330, 3490, 5030], note: 'Level rail of the boat deck, Olympic 1911', light: 'day'},
    {file: RAU, crop: [9900, 2700, 11500, 3700], note: 'Raking rail, Olympic 1911', light: 'day'}],
  forms: {near: {at: 2, with: {form: 'near'}, budget: 2500}, far: {at: 4, with: {form: 'far'}, budget: 230}},

  draw(g, p) {
    const {width: w, height: h, rake, form} = p.with, way = rake ? 'raking' : 'level', [W, H] = FORM.size, m = FORM[way][form], sx = w / W, sy = h / H, s = p.sheet(way), lean = rake / (1 + rake * rake);
    if (!m) throw Error(`rail-leaf-band has no form ${form}`);
    g.mat(s.mat);
    // Leaves of both faces point the same way along the rail; up the slope, as in
    // Rau's raking rail. With a rake above 0 the rail climbs towards -y. On a level
    // they go with the path, which is -y: so round the boat-deck well as in his plate.
    const up = rake < 0 ? 1 : -1;
    for (const side of [1, -1]) {
      const ids = [];
      for (let i = 0; i < m.v.length / 3; i++) {
        const y = up * (m.v[i * 3] * sx / 1000 - w / 2), z = m.v[i * 3 + 1] * sy / 1000 - h / 2, e = lean * smooth((w / 2 - Math.abs(y)) / (w * .28));
        const ny = up * m.n[i * 3] / sx, n = [side * m.n[i * 3 + 2], ny, m.n[i * 3 + 1] / sy - e * ny], l = Math.hypot(...n);
        ids.push(g.vertex([side * m.v[i * 3 + 2] / 1000, y + e * z, z], n.map(v => v / l), s.uv(m.uv[i * 2], m.uv[i * 2 + 1])));
      }
      for (let i = 0; i < m.f.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => ids[m.f[i + k]]); side * up > 0 ? g.tri(a, b, c) : g.tri(a, c, b); }
    }
  },
};
