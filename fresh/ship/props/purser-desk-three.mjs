// The clerks' desk of the enquiry office: “a large 3-pedestal desk” (sale of Olympic, November
// 1935, lot 3725). Two clerks sit at it side by side, one at each knee-hole.
import {desk, names, slides} from './_purser-joinery.mjs';

export default {
  name: 'purser-desk-three', label: 'Clerks’ desk on three pedestals',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lot 3725: a large three-pedestal desk', status: 'sister', ship: 'Olympic',
  note: 'The three pedestals and “large” are the catalogue’s. Size (8 ft by 2 ft 6), drawers and leather are inferred.',
  mount: 'floor', budget: 9500, wear: 1, solid: true, material: 'store/oak', options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 6, budget: 4000}},
  joints: {top: [0, 0, .765]}, look: [.38, 0, .5], moving: slides(names(3)), photos: [],
  draw(g, p) { desk(g, p, {W: 2.44, D: .76, H: .765, n: 3}); },
};
