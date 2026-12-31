// Centre anchor, Hall's patent, 15 1/2 tons, lying in its well on the
// forecastle: head aft, shank forward along x. No picture shows it stowed
// near; the anchor itself is Fig. 142 (Olympic's). Origin at the pin.
import {anchor, common} from './_anchor-hall.mjs';

export const K = 1.20, EYE = 4.10; // head 10 ft 9 wide; over all 18 ft 6 (quoted by later writers)
// How it lies is inferred from what fits: the crown on the floor of the well, the
// shank rising 5.6 degrees to rest on its fore edge (the deck itself rises 2.2, by the head
// of the forecastle as read in Stuart and H1712; it was 6.1 on a deck that rose 2.7), the
// arms, broader than the well there, swung up over the coaming. No cable on it.
export const LEAN = 5.6, LIES = 9, r = LEAN * Math.PI / 180;
const {works, draw} = anchor({shank: [Math.cos(r), 0, Math.sin(r)], out: [-Math.sin(r), 0, Math.cos(r)], lies: LIES, k: K, eye: EYE, gear: 'shackle'});
export default {
  ...common, name: 'anchor-centre', label: 'Centre anchor, 15½ tons', works, draw, status: 'sister', ship: 'Olympic',
  evidence: 'Shipbuilder 1911, p0330 (weight, maker) and Fig. 142; NARA 5722336 B deck for place and direction',
  photos: [{file: 'evidence/magazine/figures/p0329_fig_142.jpg', crop: [340, 860, 1720, 1420], note: 'Olympic: the 15½-ton anchor on its dray', light: 'day'}],
};
