// Carved drop of fruit, flowers and leaves under a ribbon bow, on its own plain
// ground, for the panels of the newels, pedestals and slim posts of the forward
// grand staircase.
//
// Three drops of Rau's plates of the Olympic, 1911, cut by newel-drop.py from
// height and normal maps made of those photographs; the drawn sheet holds what
// 1,600 triangles leave out. What is Rau's and what is ours: newel-drop.py,
// DROPS, and crew/props/newel-drop.md.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const FORM = JSON.parse(readFileSync(fileURLToPath(new URL('_newel-drop.json', import.meta.url)), 'utf8'));
// Which carvings suit a panel, by its breadth over its height. `variant` 0, 1,
// 2 ... takes them in turn, so that neighbours differ.
const FOR = [[.17, ['f']], [.28, ['a', 'b', 'c']], [1, ['d', 'e']]];
const SAME = {'0.112x0.470': ['c', 'a', 'b']};      // the breadth of the panel of drop c

// The drop hangs clear in its panel. H1597 measured: panel .19 x .59, drop .11 x .47;
// Rau from the starboard side: 55 to 60 parts in 100 of the breadth. Cut out of Rau's
// plates the forms took 71 parts between their 4th and 96th, and .88 of the height.
export const SLIM = .82, TALL = .90;
// The maps do not know the depth. Four prints put ours at a third to a half of hers.
const DEEP = 1.7;
// Share of the breadth, 0 to 1, to one from the middle: the carving by `k`, the bare margin takes up the rest.
export const margin = (t, k) => { const u = t - .5, a = Math.abs(u), e = .47; return Math.sign(u) * (a < e ? a * k : e * k + (a - e) / (.5 - e) * (.5 - e * k)); };

export function choice(width, height, variant = 0) {
  const list = SAME[`${width.toFixed(3)}x${height.toFixed(3)}`] ?? FOR.find(([most]) => width / height < most)[1];
  return list[Math.abs(Math.round(variant)) % list.length];
}

const RAU = 'found/balustrade-bay/rau-grand-stairway-second-landing-loc-master-13235.tif', BOAT = 'found/balustrade-bay/rau-main-stairway-loc-master-8468.tif';

export default {
  name: 'newel-drop', label: 'Carved oak drop of fruit and flowers',
  evidence: 'Rau 1911, Olympic: LC-DIG-ds-10900 (A deck: newel on the right, pedestal of the cherub) and ds-10000 (boat deck: post, both faces)',
  status: 'sister', ship: 'Olympic',
  note: 'Outlines and place of every form from the photographs. How far each stands out is inferred: about 25 mm at the most, from one panel seen from the side. What lies in shadow on the plates, chiefly small leaves on the right of each drop, is inferred. The short and the long drops are put together from pieces of Rau\'s four.',
  mount: 'wall', budget: 1600, wear: 1, material: 'store/oak-carved',
  options: {width: .151, height: .725, variant: 0, fine: true},
  look: [.012, 0, .08],
  photos: [
    // Rau's newel straightened to its panel, so ours is seen from straight in front.
    {file: fileURLToPath(new URL('newel-drop/rau-1.jpg', import.meta.url)), note: 'The same, straightened', light: 'lamp', eye: [3, 0, 0], target: [0, 0, 0], fov: 13.78},
    {file: RAU, crop: [10960, 6860, 11480, 8720], note: 'Newel on A deck, Olympic 1911: variant 0', light: 'lamp'},
    {file: BOAT, crop: [3470, 5080, 3780, 6330], note: 'Post on the boat deck, Olympic 1911: variant 1', light: 'day'},
    {file: RAU, crop: [4590, 7340, 5060, 8720], note: 'Pedestal of the cherub, Olympic 1911: variant 2', light: 'lamp'}],
  forms: {far: {at: 4, with: {fine: false}, budget: 400}},

  draw(g, p) {
    const {width: w, height: h, variant, fine} = p.with, name = choice(w, h, variant), {size: [W, H], near, far} = FORM[name], m = fine ? near : far;
    // To the size of the panel. The depth goes with both, and is DEEP times that of the maps.
    const sx = w / W * SLIM, sy = h / H * TALL, sz = Math.sqrt(w / W * h / H) * DEEP, s = p.sheet(name), ids = [];
    g.mat(s.mat);
    for (let i = 0; i < m.v.length / 3; i++) {
      const n = [m.n[i * 3 + 2] / sz, m.n[i * 3] / sx, m.n[i * 3 + 1] / sy], l = Math.hypot(...n);
      ids.push(g.vertex([m.v[i * 3 + 2] * sz / 1000, margin(m.v[i * 3] / 1000 / W, SLIM) * w, margin(m.v[i * 3 + 1] / 1000 / H, TALL) * h], n.map(v => v / l), s.uv(m.uv[i * 2], m.uv[i * 2 + 1])));
    }
    for (let i = 0; i < m.f.length; i += 3) g.tri(ids[m.f[i]], ids[m.f[i + 1]], ids[m.f[i + 2]]);
  },
};
