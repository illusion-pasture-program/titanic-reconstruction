// The bracket under a post at the edge of the well, boat deck of the forward
// grand staircase, seen from A deck: two carved oak scrolls side by side, each
// on a tuft of leaves, and over them the moulded block on which the post stands
// out over the well. Evidence and sizes: crew/props/stair-console.md.
//
// The carving is in _stair-console.mjs, one scroll, set down twice. It is worked
// out into _stair-console.json by
//   node fresh/ship/props/_carve.mjs make stair-console
import {readFileSync} from 'node:fs';
import {place} from '../core.mjs';
import {lay} from './_carve.mjs';

const FORMS = JSON.parse(readFileSync(new URL('./_stair-console.json', import.meta.url), 'utf8'));
// Metres. TOP is the foot of the block over the scrolls, from the origin, which
// lies behind the middle of the bracket. APART: middle of a scroll from the middle.
const TOP = .113, APART = .0695, CORE = [.074, .142];
const RAU = 'found/balustrade-bay/rau-grand-stairway-second-landing-loc-master-13235.tif', STARBOARD = 'found/cherub-torch/olympic-fwd-a-deck-from-starboard-4724.jpg';

// Moulding over the scrolls, [out of the core, up from the foot of the block]:
// a fillet the scrolls run up against, a cove, the plain face, a quarter round, a
// fillet. The plain base of the post above belongs to the post.
const arc = (n, a, b, f) => Array.from({length: n + 1}, (_, i) => f(a + (b - a) * i / n));
const bed = n => [[-70, -26], [0, -26], [0, -13], ...(n ? [[1.6, -12.6], ...arc(n, 0, Math.PI / 2, t => [14.6 - 13 * Math.cos(t), -12 + 11.4 * Math.sin(t)])] : [[14.6, -.6]]), [19, 0], [19, 41]];
const block = n => [...(n ? [[20.6, 42], [20.6, 44], ...arc(n, .1, Math.PI / 2, t => [-6 + 26.4 * Math.cos(t), 43 + 33 * Math.sin(t)])] : [[12, 66], [-6, 76]]), [-6, 78.5], [-12, 79.5], [-12, 88], [-13, 89], [-70, 89]];

export default {
  name: 'stair-console', label: 'Bracket of the grand staircase: two carved scrolls under a post at the edge of the well',
  evidence: 'Olympic 1911, A deck looking up: Rau, Library of Congress master 13235, and the plate from starboard (4724 px), each with one bracket from in front and one from its end; Rau, boat deck, LoC 8468, the tops from above',
  status: 'sister', ship: 'Olympic',
  note: 'Outline, sizes and side carving measured from the two plates of A deck solved together. Order of the leaf tips from 13235; how far each stands out, and what lies in the shadow of the roll, is inferred. No picture of Titanic’s own is known.',
  mount: 'wall', up: 2.78, budget: 3500, wear: 1, material: 'store/oak-carved',
  options: {detail: 'full', block: true},       // block: the moulded block over the scrolls
  forms: {near: {at: 2, with: {detail: 'near'}, budget: 12000}, far: {at: 6, with: {detail: 'far'}, budget: 400}},
  look: [.08, 0, .01],
  photos: [
    // The marks are not points of the object: they are the camera itself, solved from
    // eight finials, the clock and the posts (stair-console.md), as it sees a frame about it.
    {file: RAU, crop: [1560, 3720, 2120, 4280], note: 'Olympic 1911, Rau: port side, from A deck', light: 'day', shift: true,
      points: [[0, -.9, -.8, 448.5, 5154.7], [0, .9, -.8, 2786.4, 5325.8], [0, -.9, .8, 449.4, 2371.8], [0, .9, .8, 2783.6, 3170.5], [1, -.7, -.6, 2045, 4762], [1, .7, -.6, 3706.9, 4980.4], [1, -.7, .6, 2043.3, 2606.4], [1, .7, .6, 3703.6, 3233.4], [.5, 0, 0, 2346.4, 3978], [.104, 0, .02, 1883.7, 3993.3]]},
    {file: RAU, crop: [11760, 2540, 12140, 3260], note: 'The same plate: its twin to starboard, from the end', light: 'day'},
    {file: STARBOARD, crop: [560, 670, 760, 950], note: 'Olympic 1911, from starboard: port bracket from the end', light: 'day'}],

  draw(g, p) {
    const f = p.with.detail, n = {near: 6, full: 3, far: 0}[f]; if (!FORMS[f]) throw Error(`no form ${f}`);
    for (const e of [-1, 1]) g.at(place(0, e * APART, 0), () => lay(g, p, FORMS[f], {up: TOP}));
    const [X, Y] = CORE; g.mat('store/oak');
    g.mould([...bed(n), ...(p.with.block ? block(n) : [])].map(q => q.map(v => v / 1000)), [[0, -Y, TOP], [X, -Y, TOP], [X, Y, TOP], [0, Y, TOP]], {step: f === 'far' ? 1 : .2});
  },
};
