// A hand-worked watertight door of E, F and the orlop, twenty in the ship, each with the
// measures of its own opening. Pattern and works: _watertight-door-hand.mjs. Where they
// hang: ../trades/hand-doors-sites.mjs.
import {drawDoor, train} from './_watertight-door-hand.mjs';

export default {
  name: 'watertight-door-hand', label: 'Watertight door, worked by hand', mount: 'wall', up: .02, budget: 11000, wear: 1, material: 'store/gloss-white-cast~1',
  evidence: 'British inquiry, Wilding q20429 to 20464; H1598 (Olympic, E, bulkhead K); builder\'s model SLR3033, Royal Museums Greenwich, of a ship not named', status: 'similar', ship: 'the builder\'s model at Greenwich, ship not named',
  note: 'The opening is measured. Racks, pinions, shaft, guides, wedges and rollers after the model at Greenwich; bolts and lugs after H1598. One turn of the key moves the plate .457 m. That the plate goes this way, the key itself and where it hangs are inferred.',
  options: {w: .914, h: 2.012, out: .085, hand: 1, plate: 'steel', rise: 2.743, kx: .06, ky: .95, lie: 0, arm: .12, form: 'plain'},
  works: train, look: [.1, .3, 1.1],
  photos: [{file: 'found/hand-doors/rmg-l2561-slr3033-horizontal-sliding.jpg', note: 'Model SLR3033, 1:4', eye: [5, .3, 1.5], target: [0, .3, 1.5], fov: 48}],
  forms: {near: {with: {form: 'near'}, at: 1.8, budget: 24000}, far: {with: {form: 'far'}, at: 9, budget: 60}},
  draw: drawDoor,
};
