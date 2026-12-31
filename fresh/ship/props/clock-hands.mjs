// The two hands of a clock whose case and dial are drawn by the room or the object it belongs to:
// enquiry office, swimming bath, reading and writing room, lounge. Only so can they move: the page
// sets them by the time that is shown (ship/ships-time.mjs). Drawn at XII, on the middle of the dial;
// x out to the room, y to the viewer's right, z up. `r`: radius of the dial. Form of the hands inferred.
import {works} from '../works.mjs';
import {blade} from '../bridge/clocks.mjs';
import {lathe} from '../bridge/shapes.mjs';

const OUT = [1, 0, 0], O = [0, 0, 0], BLACK = 'store/iron-japanned';
export default {
  name: 'clock-hands', label: 'Hands of a clock', evidence: 'The dial they stand on: see the object that carries it', status: 'inferred',
  note: 'Length and form of the hands inferred', mount: 'wall', up: 1.9, budget: 400, wear: 1, material: BLACK,
  options: {r: .1}, joints: {}, look: [.01, 0, 0], photos: [],
  works: works({
    driver: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 43200, by: 'a current from the master clock each half minute'},
    parts: {minute: {turn: [-1, 0, 0], at: O}, hour: {turn: [-1, 0, 0], at: O}},
    links: [{cam: ['minute', 'hour'], law: [[0, 0], [4320, 360]], name: 'motion wheels behind the dial, not drawn'}],
    ends: {hour: [0, 360, .001]}, touch: [['hour', 'minute', 'the arbor runs in the sleeve', {at: O, r: .02}]],
  }),
  draw(g, p) {
    const R = p.with.r, bar = (l, w) => [[w * .8, -l * .20], [w * .8, 0], [w, l * .35], [w * .7, l * .85], [0, l]];
    p.move('hour', () => { blade(g, 0, bar(R * .60, R * .042), .0012, BLACK, .0008); g.mat(BLACK); lathe(g, O, OUT, [[R * .075, .0004], [R * .075, .0022], [R * .03, .0024]], 14); });
    p.move('minute', () => { blade(g, 0, bar(R * .88, R * .030), .0032, BLACK, .0008); g.mat(BLACK); lathe(g, O, OUT, [[R * .06, .0030], [R * .055, .0050], [0, .0056]], 14); });
  },
};
