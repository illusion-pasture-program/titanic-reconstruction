// A foolscap account book, half bound: cloth sides, leather back and corners, a paper label. The
// office kept books of this kind; the names of the second and third class are read in two of them.
// The cover opens. Axes: x toward the reader (the foot), y across with the back at -y, z up.
import {place} from '../core.mjs';
import {setType} from './_type.mjs';
import {paper} from './_papers.mjs';

const W = .210, H = .336, T = .034, B = .0028, IN = .004, HINGE = [0, -W / 2 + .004, T - B];
export default {
  name: 'purser-book', label: 'Book of names, foolscap, half bound',
  evidence: 'Cash book of the purser of Olympic, voyage 10, April 1912 (H. Aldridge & Son, 2023, lot 217), for the kind; the binding itself is not seen from outside there', status: 'inferred',
  note: 'Foolscap folio, the usual size of ruled books. Binding, label and thickness are inferred. That such books of names were kept is inferred from the work of the office.',
  mount: 'table', budget: 900, wear: 1, material: 'store/bookcloth-green', options: {form: 'plain', cloth: 'store/bookcloth-green', label: 'bookThird'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 160}},
  joints: {}, look: [0, 0, .02], photos: [], moving: {cover: {how: 'turn', at: HINGE, axis: [1, 0, 0], from: 0, to: 176, rest: 0}},
  draw(g, p) {
    const far = p.with.form === 'far', cloth = p.with.cloth, y0 = -W / 2, y1 = W / 2, x0 = -H / 2, x1 = H / 2, r = T / 2; g.step = 1;
    // A side: board in cloth, a strip of leather along the back, two corners.
    const side = (z, up) => {
      const z0 = z, z1 = z + B, face = up ? z1 + .0004 : z0 - .0004; g.mat(cloth); g.box([x0, y0 + .002, z0], [x1, y1, z1], {bevel: far ? 0 : .0008}); if (far) return;
      const flat = ring => g.fill(ring, ([x, y]) => [x, y, face], {step: 1, flip: !up}); g.mat('store/leather-red');
      flat([[x0, y0 + .002], [x1, y0 + .002], [x1, y0 + .046], [x0, y0 + .046]]); flat([[x0, y1 - .040], [x0 + .040, y1], [x0, y1]]); flat([[x1, y1], [x1 - .040, y1], [x1, y1 - .040]]);
    };
    side(0, false);
    // The leaves, a little hollow at the front edge as a rounded book is.
    g.mat('store/paper-cream'); g.box([x0 + IN, y0 + .004, B], [x1 - IN, y1 - IN, T - B - .0012], {bevel: 0});
    // Slips of paper between the leaves mark places in it, uneven, as in a book in daily use.
    if (!far) for (const [y, z, out, w, m] of [[-.040, .013, .016, .014, 'store/paper-white'], [.018, .021, .010, .018, 'store/paper-cream'], [.052, .017, .021, .011, 'store/paper-white']]) { g.mat(m); g.box([x0 - out, y, z], [x0 + IN + .002, y + w, z + .0004], {bevel: 0}); }
    // The back: round, with four bands.
    g.mat('store/leather-red'); const arc = far ? 4 : 10, bow = o => Array.from({length: arc + 1}, (_, i) => { const a = Math.PI / 2 + i / arc * Math.PI; return [y0 + .004 + (.010 + o) * Math.cos(a), r + (r + o) * Math.sin(a)]; });
    g.loft([x0, x1].map(x => bow(0).map(([y, z]) => [x, y, z])), {both: true}); if (!far) for (const t of [.14, .36, .64, .86]) { const x = x0 + H * t; g.loft([[-.004, .0002], [-.002, .0016], [.002, .0016], [.004, .0002]].map(([d, o]) => bow(o).map(([y, z]) => [x + d, y, z])), {both: true}); }
    // Where hands take hold of it the red has gone brown: at both ends of the back.
    if (!far) { g.mat('store/leather-brown'); for (const [a, b] of [[x0, x0 + .010], [x1 - .010, x1]]) g.loft([a, b].map(x => bow(.0004).map(([y, z]) => [x, y, z])), {both: true}); }
    p.move('cover', () => {
      side(T - B, true); if (far) return;
      g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [x0 + .125, y0 + .118, T + .0006], flip: false}, () => setType(g, p, paper(p.with.label), {form: p.with.form}));
      g.mat('store/paper-cream'); g.quad([x0 + .003, y0 + .006, T - B - .0004], [0, W - .010, 0], [H - .006, 0, 0], {step: 1});
    });
    void place;
  },
};
