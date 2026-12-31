// Carved corner over an arch of the purser's front: a volute in the angle, acanthus out of it over
// the arch and down the pier. Cut by purser-spandrel.py with the tool of the staircase carvings; its
// drawn sheet holds what the triangles leave out. Axes: x out of the wall, y from the crown of the
// arch to the pier, z up from the springing. `left` is the same for the corner on the other side.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const FORM = JSON.parse(readFileSync(fileURLToPath(new URL('_purser-spandrel.json', import.meta.url)), 'utf8')), [W, H, D] = FORM.size;

export default {
  name: 'purser-spandrel', label: 'Carved corner over the arches of the enquiry office',
  evidence: 'Olympic, enquiry office on C deck, photograph of the 1920s (found/purser/olympic_first_office_C.jpg): filled edge to edge with pale leaves on a dark ground, a rolled form in the angle', status: 'sister', ship: 'Olympic',
  note: 'The corner is some 60 dots broad in the photograph. Its outline and density are read there; the single leaf is inferred, after the acanthus of the staircase. Depth inferred, .022 behind the band of the arch, that of the staircase carving.',
  // Solid, so that the light is asked for on the carving itself (stood.mjs). Round its box the side
  // behind it lies in the office, and that room's day came out as .16 of itself on the hall's face.
  mount: 'wall', up: 1.77, budget: 1500, wear: 1, solid: true, material: 'store/oak-carved', options: {left: false, fine: true}, forms: {far: {with: {fine: false}, at: 6, budget: 240}},
  joints: {}, moving: {}, look: [D / 2, W * .75, H * .75],
  photos: [{file: 'found/purser/olympic_first_office_C.jpg', crop: [118, 118, 330, 200], note: 'Both corners beside the first pier, Olympic', light: 'lamp'}],
  draw(g, p) {
    const {left, fine} = p.with, m = fine ? FORM.near : FORM.far, e = left ? -1 : 1, s = p.sheet('corner'), ids = []; g.mat(s.mat);
    for (let i = 0; i < m.v.length / 3; i++) ids.push(g.vertex([Math.max(0, m.v[i * 3 + 2]) / 1000, e * m.v[i * 3] / 1000, m.v[i * 3 + 1] / 1000], [m.n[i * 3 + 2], e * m.n[i * 3], m.n[i * 3 + 1]], s.uv(m.uv[i * 2], m.uv[i * 2 + 1])));
    for (let i = 0; i < m.f.length; i += 3) { const [a, b, c] = [ids[m.f[i]], ids[m.f[i + 1]], ids[m.f[i + 2]]]; if (left) g.tri(a, c, b); else g.tri(a, b, c); }
  },
};
