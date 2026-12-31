// The deck plate of a hand-worked watertight door: a brass socket in the deck over the door,
// in which the head of its shaft stands, and the two clips on the nearest wall in which its
// box spanner hangs. Shaft and spanner are parts of the door: _watertight-door-hand.mjs.
// Evidence and sizes: crew/props/watertight-door-hand.md.
//
// Origin: on the deck, in the axis of the shaft. kx, ky: where the spanner hangs, from
// there; facing: the way its wall looks, degrees; off: from the wall to the middle of it.
import {place} from '../core.mjs';
import {aim} from '../rooms/machinery-kit.mjs';
import {KEY} from './_watertight-door-hand.mjs';

export const LIP = .022, DEEP = .17; // RMG: the socket stands up out of the deck and goes .17 down through it

export default {
  name: 'door-deck-plate', label: 'Deck plate of a watertight door', mount: 'floor', up: .3, budget: 1400, wear: 1, material: 'store/brass-polished',
  evidence: 'British report: the doors above the tank top were worked at the door and from the deck above; builder\'s model SLR3033, Royal Museums Greenwich, of a ship not named; Halpern, titanicology.com: a box spanner for each door in clips beside its deck plate', status: 'similar', ship: 'the builder\'s model at Greenwich, ship not named',
  note: 'Socket after the model. Its place follows from the shaft of the door below. On which wall the spanner hung is not known: inferred, the nearest.',
  options: {kx: -.05, ky: .4, facing: 0, off: .055, form: 'plain'}, look: [0, .1, .3],
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 3600}, far: {with: {form: 'far'}, at: 6, budget: 40}},
  draw(g, p) {
    const o = p.with, far = o.form === 'far', near = o.form === 'near', n = far ? 6 : near ? 36 : 18;
    g.mat('store/brass-polished');
    if (far) return g.turn([[.080, 0], [.056, LIP], [.034, LIP]], n);
    g.turn([[.034, .002], [.034, LIP - .003], [.037, LIP], [.053, LIP], [.056, LIP - .003], [.057, .009], [.060, .006], [.077, .006], [.080, .003], [.080, -.001]].reverse(), n);
    g.turn([[.024, -DEEP], [.040, -DEEP], [.044, -DEEP + .006], [.044, -.03], [.052, -.02], [.052, 0]], n); // through the deck, seen from below
    g.mat('store/iron-oily'); g.turn([[.034, .002], [.0205, .002]], n);
    g.mat('store/brass-polished'); for (let i = 0; i < 4; i++) { const t = (i + .5) * Math.PI / 2, x = .0685 * Math.cos(t), y = .0685 * Math.sin(t); g.at(place(x, y, .006, t), () => { g.turn([[.006, 0], [.005, .0015], [0, .002]], near ? 12 : 6); if (near) { g.mat('store/iron-oily'); g.box([-.0045, -.0006, .0015], [.0045, .0006, .0022]); g.mat('store/brass-polished'); } }); }
    // The clips: a ledge with a cup under the box of the spanner, and a fork for its stem.
    g.mat('store/iron-japanned'); g.at(place(o.kx, o.ky, 0, o.facing * Math.PI / 180), () => {
      const b = near ? .0015 : 0, back = z => { g.box([-o.off, -.030, z - .035], [-o.off + .005, .030, z + .035], {bevel: b}); for (const q of [-1, 1]) g.at(aim([-o.off + .005, 0, z + q * .024], [1, 0, 0]), () => g.turn([[.006, 0], [.005, .002], [0, .003]], near ? 12 : 6)); };
      const lo = KEY.up, hi = KEY.up + .70; back(lo); back(hi);
      g.box([-o.off + .005, -.028, lo - .008], [.028, .028, lo - .002], {bevel: b}); g.box([.024, -.028, lo - .002], [.028, .028, lo + .014], {bevel: b}); for (const q of [-1, 1]) g.box([-.028, q * .024, lo - .002], [.024, q * .028, lo + .014], {bevel: b});
      for (const q of [-1, 1]) g.box([-o.off + .005, q * .017, hi - .012], [.012, q * .021, hi + .012], {bevel: b});
    });
  },
};
