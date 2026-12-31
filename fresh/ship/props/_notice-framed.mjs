// A small framed notice whose origin is its middle, as the walls of cabins and passages hang them.
import print from './paper-print.mjs';
import {paper, saidOf} from './_papers.mjs';

export const framedNotice = ({name, label, evidence, doc, wood, frame, as, note}) => ({
  name, label, evidence: `${evidence}. Words: ${paper(doc).source}`, status: 'sister', ship: 'Olympic', note: `${note} ${saidOf(paper(doc))}.`,
  mount: 'wall', budget: 700, wear: 1, material: wood, options: {...print.options, doc, wood, frame, pins: false}, forms: print.forms, joints: {}, look: [0, 0, 0], photos: [], moving: {}, ...as && {as},
  draw(g, p) { g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, -paper(p.with.doc).h / 2000], flip: false}, () => print.draw(g, p)); },
});
