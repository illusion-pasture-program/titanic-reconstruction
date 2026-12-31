// Small printed things of the office that a visitor may take up and read: a pad of the receipts for
// the Restaurant, a label of the purser's safe, the card of the Marconi rates on its strut. Their
// words are in _papers.mjs and agree with app/papers/sheets.ts, which gives their sources.
// Axes: x toward the reader (the foot of the sheet), y across, z up.
import {place} from '../core.mjs';
import {setType} from './_type.mjs';
import {paper} from './_papers.mjs';

export default {
  name: 'purser-sheet', label: 'Papers of the purser’s office',
  evidence: 'Receipt for the Restaurant printed for Titanic (Guernsey’s, 20 July 2019); label of the safe no. 2900 (Christie’s, lot 1486687); Marconi rates: White Star passenger notice of 1911', status: 'inferred',
  note: 'Receipt and label are of Titanic, that they lay out here is inferred. The card of rates is our own making. Sizes inferred.',
  mount: 'table', budget: 700, wear: 1, material: 'store/paper-white', options: {form: 'plain', kind: 'receipt'}, forms: {near: {with: {form: 'near'}, at: 1, budget: 1400}, far: {with: {form: 'far'}, at: 2.5, budget: 100}},
  joints: {}, look: [0, 0, 0], photos: [], moving: {},
  draw(g, p) {
    const {form, kind} = p.with, far = form === 'far', d = paper(kind), W = d.w / 1000, H = d.h / 1000; g.step = 1;
    const page = z => g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [H / 2, 0, z], flip: false}, () => setType(g, p, d, {form}));
    if (kind === 'rates') {
      // On a strut of card, leaning back twenty degrees.
      const a = 20 * Math.PI / 180; g.at(place(0, 0, H / 2 * Math.cos(a), 0, {tilt: Math.PI / 2 - a}), () => { g.mat('store/paper-cream'); g.box([-H / 2, -W / 2, -.0016], [H / 2, W / 2, 0], {bevel: 0}); page(.0003); });
      if (!far) { g.mat('store/paper-cream'); const top = [-.030, H * .72], foot = [-.085, 0]; g.loft([-.03, .03].map(y => [[top[0], y * .5, top[1]], [foot[0], y, foot[1]]]), {both: true}); }
      return;
    }
    g.mat(kind === 'label' ? 'store/paper-cream' : 'store/paper-white'); const t = kind === 'label' ? .0006 : .007; g.box([-H / 2, -W / 2, 0], [H / 2, W / 2, t], {bevel: 0}); page(t + .0002); if (far) return;
    if (kind === 'receipt') { g.mat('store/bookcloth-green'); g.box([-H / 2 - .0008, -W / 2 - .0008, 0], [H / 2 + .0004, -W / 2 + .010, t + .0010], {bevel: 0}); } // the back of the pad
    else { g.mat('store/brass-satin'); for (const y of [-W / 4, W / 4]) g.at(place(-H / 2 + .009, y, t), () => g.turn([[.0032, 0], [.0030, .0005], [.0018, .0004], [.0016, 0]], 10)); g.mat('store/linen-white'); g.tube([[-H / 2 + .009, -W / 4, t + .001], [-H / 2 - .004, -W / 4 - .012, .0012], [-H / 2 - .022, -W / 4 + .010, .0012], [-H / 2 - .015, -W / 4 + .034, .0012]], .0007, 4); }
  },
};
