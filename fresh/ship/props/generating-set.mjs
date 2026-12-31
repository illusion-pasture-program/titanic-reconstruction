// Main generating set, 400 kilowatts, by W. H. Allen, Son & Co. of Bedford:
// three-crank compound engine and ten-pole dynamo on one bed. The drawing, its
// sizes and where they were read are in ship/rooms/machinery-allen.mjs.
//
// It stands on the foot of its bed, shaft along x with the engine toward +x,
// as in Fig. 123. The doors are on the side the option `hand` names: `left` is
// +y. Two of the four are left and two right, for all have their doors toward
// the middle line of the ship.
//
// Known: bores 17 and 20 in, stroke 13 in, 325 turns a minute, ten poles with
// inter-poles (The Shipbuilder 1911, p. 302); crankshaft, rods, pistons,
// valves, flywheel, armature, commutator and brush gear (Fig. 123); outside
// (Figs. 122 to 124 and two photographs). Inferred: throw and lead of the
// valves, thickness of what lies behind the doors, number of commutator bars,
// joints of the pipes at the back, hue of the paint.
import {works} from '../works.mjs';
import {MOTION, drawSet} from '../rooms/machinery-allen.mjs';

export default {
  name: 'generating-set', label: 'Main generating set, 400 kW', mount: 'floor', budget: 90000,
  evidence: 'The Shipbuilder 1911, Figs. 122 to 124 and p. 302; The Electrician, 28 July 1911, pp. 615 and 617', status: 'sister', ship: 'Olympic',
  note: 'Sizes read off the section, within about 1.5 cm. Valve gear and what lies behind the closed doors partly inferred',
  material: 'machCast', options: {hand: 'left'}, works: works(MOTION),
  photos: [
    {file: '../cleanTitanic2/evidence/magazine/figures/p0303_fig_123.jpg', note: 'Section, Olympic and Titanic'},
    {file: '../titanic-references/found/machinery/617a-OneOfTheMainGeneratingSets-Olympic.jpg', note: 'Olympic; the copy has been retouched'},
  ],
  draw: (g, p) => drawSet(g, p, p.with.hand === 'left' ? 1 : -1),
};
