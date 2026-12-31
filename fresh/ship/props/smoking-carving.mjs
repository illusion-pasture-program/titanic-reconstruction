// Carving of the first-class smoking room, one piece of it at a time: `piece` says which.
//
// garland    fruit and flowers that hang between two bows: over the picture of the fire wall, over the mirrors of the screens
// bow        ribbon with a pendant, between garlands and between bunches
// bunch      fruit under a ribbon, one over another beside the picture and beside the mirrors
// scroll     half of the band under the cornice of the fire wall; its other half is the same, turned
// bandLong, bandShort    between the consoles of the block
// capital    face of a capital: pilasters of the fire wall, pillars
//
// Drawn on the wall: x out of it, y along, z up, the origin in the middle of the piece; of the scroll in the middle of
// the palmette, where its two halves meet. `turned` mirrors it from side to side. crew/props/smoking-carving.md.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const FORM = JSON.parse(readFileSync(fileURLToPath(new URL('_smoking-carving.json', import.meta.url)), 'utf8'));
// Breadth and height of each piece, for the walls that hang them.
export const SIZE = Object.fromEntries(Object.entries(FORM).map(([k, v]) => [k, v.size]));

export default {
  name: 'smoking-carving', label: 'Carving of the first-class smoking room',
  evidence: 'H&W H1548 and H1549; The Shipbuilder 1911, Fig. 82; found/survivors/smokingroom__mirror7.jpg, ro_smokingroom__mirror3.jpg and mirror8.jpg', status: 'sister', ship: 'Olympic',
  note: 'Garland, bow and bunch after the mirror surrounds that survive from this room; that the same hung round the picture is read from Fig. 82 and H1548. Scroll after Fig. 82, a retouched plate. Bands after H1548, the capital after H1549, both small there: single leaves are invented. All depths are inferred.',
  mount: 'wall', up: 2.4, budget: 3500, wear: 1, material: 'store/mahogany-dark',
  options: {piece: 'garland', turned: false, fine: true},
  look: [.02, 0, 0],
  photos: [
    {file: 'found/survivors/ro_smokingroom__mirror8.jpg', note: 'Garland and bow, from a mirror surround of this room', light: 'lamp'},
    {file: 'harland-wolff/H1549.jpg', crop: [935, 290, 1165, 480], note: 'In place over a mirror, Olympic', light: 'lamp'}],
  forms: {far: {at: 5, with: {fine: false}, budget: 1350}},

  draw(g, p) {
    const {piece, turned, fine} = p.with, f = FORM[piece]; if (!f) throw Error(`no carving ${piece}`);
    const [W, H] = f.size, m = fine ? f.near : f.far, e = turned ? -1 : 1, at = piece === 'scroll' ? 0 : W / 2, s = p.sheet(piece), ids = [];
    g.mat(s.mat);
    for (let i = 0; i < m.v.length / 3; i++) ids.push(g.vertex([Math.max(0, m.v[i * 3 + 2]) / 1000, e * (m.v[i * 3] / 1000 - at), m.v[i * 3 + 1] / 1000 - H / 2], [m.n[i * 3 + 2], e * m.n[i * 3], m.n[i * 3 + 1]], s.uv(m.uv[i * 2], m.uv[i * 2 + 1])));
    for (let i = 0; i < m.f.length; i += 3) { const [a, b, c] = [ids[m.f[i]], ids[m.f[i + 1]], ids[m.f[i + 2]]]; if (turned) g.tri(a, c, b); else g.tri(a, b, c); }
  },
};
