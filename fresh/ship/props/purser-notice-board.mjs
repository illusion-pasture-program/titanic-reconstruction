// Notice board of oak with green baize: one of three of the enquiry office (sale of Olympic,
// November 1935). What is pinned to it are objects of their own, `paper-print`: PINNED says which and
// where, and trades/purser.mjs sets them down. Axes: wall behind, x into the room, y to the right of
// who faces it.
import {OAK} from './_purser-joinery.mjs';

// The face of the baize, and the sheets of the two boards that carry any: [paper, y, z of the foot, askew].
export const BAIZE = .0125;
export const PINNED = {1: [['valuables', -.17, .52, .02], ['exchange', .13, .47, -.015], ['hours', -.12, .13, .01]], 2: [['baggage', -.17, .52, .02], ['letters', .13, .47, -.015], ['chairs', -.12, .13, .01]]};

export default {
  name: 'purser-notice-board', label: 'Notice board, oak and baize',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lots of the purser’s offices: three oak and baize notice boards', status: 'sister', ship: 'Olympic',
  note: 'Oak, baize and the number by the catalogue; size and moulding inferred. What hung on them is not known; the sheets pinned here say each where their words are from.',
  mount: 'wall', up: 1.12, budget: 2600, wear: 1, material: OAK, options: {wide: .76, high: .92, far: 0}, forms: {far: {with: {far: 1}, at: 9, budget: 500}},
  joints: {sheet: [.022, 0, .5]}, look: [.02, 0, .45], photos: [], moving: {},
  draw(g, p) {
    const {wide, high} = p.with, Y = wide / 2, B = .052; g.step = .5; g.mat(OAK); for (const z of [.12, high - .16]) g.box([-.024, -Y + .06, z], [.008, Y - .06, z + .04], {bevel: 0}); g.mat('store/baize-green'); g.quad([.012, -Y + B - .006, B - .006], [0, wide - 2 * B + .012, 0], [0, 0, high - 2 * B + .012], {step: .5});
    g.mat(OAK); g.mould([[0, 0], [0, .020], [-.006, .026], [-.018, .027], [-.026, .022], [-.034, .022], [-.042, .018], [-B, .013], [-B, .010]], [[0, -Y, 0], [0, -Y, high], [0, Y, high], [0, Y, 0]].reverse(), {closed: true, up: [1, 0, 0], step: .6});
  },
};
