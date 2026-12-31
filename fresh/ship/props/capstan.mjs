// Drum of a warping capstan on forecastle or poop. Its engine stands on C: windlass-gear.mjs,
// capstan-gear.mjs. Outline read off Rau's plate; page: crew/props/ground-tackle.md.
import {RAU, SB, drumWorks} from '../ground-tackle/numbers.mjs';
import {drawCapstan} from '../ground-tackle/deck.mjs';

export default {
  name: 'capstan', label: 'Capstan', mount: 'floor', budget: 4200,
  evidence: `${RAU}; st0255 and st0402 (Titanic) for the same outline; ${SB}`, status: 'photograph', ship: 'Olympic',
  note: 'Disc 1.11 across, .92 high, waist .79: read through the camera, to about .03. Eight very low whelps; Fig. 33 shows soft waves only. Metal of the pale disc not known, brass inferred',
  material: 'store/black-paint-cast', options: {kind: 'own', form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 4, budget: 11000}, far: {with: {form: 'far'}, at: 26, budget: 800}},
  works: ({kind}) => drumWorks({kind}), draw: drawCapstan,
};
