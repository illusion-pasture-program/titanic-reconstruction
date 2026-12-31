// A pad of message forms, .21 x .17, with a grey stiff cover folded over its back edge. Two lie
// at the right of the operator, one before the other. Nothing on them can be read in the plate; the
// heads of the form are those of surviving ones, their order inferred. `sheets`: thickness in mm.
import {setType} from './_type.mjs';
import {paper} from './_papers.mjs';

const W = .207, D = .172;
export default {
  name: 'marconi-pad', label: 'Pad of message forms',
  evidence: 'st0378 (Father Browne, Titanic)', status: 'photograph', note: 'Outline and the grey block on the back edge from the plate, within a tenth. The print is not to be read there; heads after surviving forms of 1912 (National Museums NI), their places inferred.',
  mount: 'table', budget: 700, wear: 1, material: 'store/paper-white', options: {sheets: 18, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 1, budget: 1900}}, joints: {}, look: [0, 0, 0], moving: {},
  photos: [{file: 'evidence/video-every-picture/sources/st0378__commons.jpg', crop: [680, 790, 920, 930], note: 'Titanic, st0378', light: 'day'}],
  draw(g, p) {
    g.step = .3; const h = p.with.sheets / 1000; g.mat('store/paper-cream'); g.box([-D / 2 - .001, -W / 2 - .001, 0], [D / 2 + .001, W / 2 + .001, .002]); g.mat('store/paper-white');
    for (let i = 0; i < 4; i++) { const a = (i * 7 % 5 - 2) * .0007; g.box([-D / 2 + a, -W / 2 - a, .002 + (h - .002) * i / 4], [D / 2 + a, W / 2 - a, .002 + (h - .002) * (i + 1) / 4 - .0002], {bevel: .0002}); }
    // The printed form begins below the grey cover; its writing lines run on down the sheet.
    g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [D / 2 - .001, 0, h + .0002], flip: false}, () => setType(g, p, paper('message'), {form: p.with.form}));
    g.mat('store/grey-paint'); g.box([-D / 2 - .002, -W / 2 - .002, 0], [-D / 2 + .046, W / 2 - .020, h + .016], {bevel: .002});
  },
};
