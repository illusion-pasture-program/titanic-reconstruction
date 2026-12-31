// The purser's own desk: an oak pedestal desk (sale of Olympic, November 1935, lot 3725). Two
// pedestals of three drawers and a drawer over the knees; top in green leather.
import {desk, names, slides} from './_purser-joinery.mjs';

export default {
  name: 'purser-desk', label: 'Purser’s pedestal desk',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lot 3725: an oak pedestal desk', status: 'sister', ship: 'Olympic',
  note: 'That there was one, of oak, on pedestals, is the catalogue’s. Size (4 ft 9 by 2 ft 6), drawers, leather and pulls are inferred from desks of the time; the plated pulls follow the plated handles of the doors in the same lot.',
  mount: 'floor', budget: 7000, wear: 1, solid: true, material: 'store/oak', options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 6, budget: 2600}},
  joints: {top: [0, 0, .765]}, look: [.38, 0, .5], moving: slides(names(2)), photos: [],
  draw(g, p) { desk(g, p, {W: 1.45, D: .76, H: .765, n: 2}); },
};
