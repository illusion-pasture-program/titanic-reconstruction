// Electric boat winch, 15 cwt, Sunderland Forge: four on the boat deck. Drawing and sizes: _winch.mjs.
import {drive, draw, elAt, SIZES} from './_winch.mjs';

const o = SIZES.boat.L / 2, at = (x, y, z, u, v) => [x, y - o, z, u, v];
export default {
  name: 'winch-boat', label: 'Electric boat winch, 15 cwt',
  evidence: 'The Shipbuilder 1911, Fig. 130 (p0308), maker\'s photograph of this pattern, and p0314: four of 15 cwt by the Sunderland Forge & Engineering Co., 100 feet a minute, magnetic and foot brake, the foot brake interlocked with the controller; Olympic\'s boat deck looking aft (found/decks/lifeboats-olympic-boat-deck.jpg): the same machine, painted dark; plan of the boat deck for place and length',
  status: 'maker', ship: 'both',
  note: 'Fig. 130 is headed "3-ton", but the photographs of Olympic show that form on the boat deck and another, with pedestals, on the poop. Inferred: 23 to 1 in one worm, 558 turns of the motor, how magnet, springs and arms are joined, the handle of the controller, the second drum (from the plan). The name plate cannot be read. The inside of motor and controller is not drawn.',
  mount: 'floor', budget: 60000, wear: 4, material: 'store/black-paint',
  options: {form: 'plain', hand: 1},
  forms: {near: {with: {form: 'near'}, at: 6}, far: {with: {form: 'far'}, at: 30}},
  joints: {el: elAt('boat')}, // hand -1: elAt('boat', -1)
  look: [0, 0, .6],
  works: w => drive('boat', w),
  photos: [{file: 'evidence/magazine/figures/p0308_fig_130.jpg', crop: [0, 0, 3000, 2141], note: 'The Shipbuilder 1911, Fig. 130', light: 'day', points: [
    at(.412, -.012, 0, 438, 2072), at(.412, 1.862, 0, 2745, 1797), at(-.412, -.012, 0, 320, 1782), at(.677, .368 - .256, .905, 615, 740), at(.677, .368 + .256, .905, 1395, 730),
    at(.677, .368, 1.161, 985, 332), at(.334, 1.203, 1.033, 1982, 465), at(.334, 1.882, 1.033, 2738, 470), at(.334, 1.203, .949, 1988, 648), at(-.112, 1.203, 1.033, 1768, 470), at(0, -.121, .4954, 185, 1290),
  ]}],
  draw(g, p) { draw(g, p, 'boat', drive('boat', p.with)); },
};
