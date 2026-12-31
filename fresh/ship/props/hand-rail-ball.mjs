// End of a hand rail on the wall of a deck house: a turned ball on a short pin with a
// small round palm. H1523 (Olympic, 12 months older) shows them sharp, one at each end of
// every length between the gymnasium's windows; st0400 shows the same rails on Titanic.
// The rod itself is as long as the wall allows and is drawn by trades/deck-walls.mjs.
//
// Metres. x out of the wall, z up; the origin on the wall behind the middle of the ball.
import {place} from '../core.mjs';

export const BALL = {off: .062, r: .023, rod: .0145};

export default {
  name: 'hand-rail-ball', label: 'Ball and pin of a hand rail',
  evidence: 'H1523 (Olympic) for the form; st0400 (Titanic) for the rails', status: 'sister', ship: 'Olympic', note: 'White pin and palm, dark ball. Sizes by proportion to the windows.',
  mount: 'wall', up: 1.05, budget: 420, wear: 1, material: 'store/iron-japanned~2',
  // `metal`: bright, as st0400 has them by the gymnasium; else dark, as Rau has them aft.
  options: {metal: false}, look: [BALL.off, 0, 0],
  draw(g, p) {
    const {off, r} = BALL; g.at(place(0, 0, 0, 0, {tilt: Math.PI / 2}), () => {
      g.mat('store/gloss-white~1'); g.turn([[.022, 0], [.022, .004], [.013, .008], [.009, .014], [.009, off - r * .8]], 12);
      g.mat(p.with.metal ? 'store/brass-satin' : 'store/iron-japanned~2'); g.turn(Array.from({length: 9}, (_, i) => { const t = -Math.PI / 2 + Math.PI * i / 8; return [Math.max(0, r * Math.cos(t)), off + r * Math.sin(t)]; }), 14);
    });
  },
};
