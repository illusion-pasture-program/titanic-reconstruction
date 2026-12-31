// The crane of the centre anchor as every photograph of April 1912 shows it: no
// purchase under its head. This is the one the ship carries, in port and at sea; it
// stands still. Rigged for work: crane-anchor.mjs, where the sizes are explained.
import {LEAN, standing, step, tip} from './crane-anchor.mjs';

export default {
  name: 'crane-anchor-stuart', label: 'Crane of the centre anchor, 10 April 1912', mount: 'floor', wear: 1, up: 0, material: 'store/gloss-white', budget: 3500,
  options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 10, budget: 9000}, far: {with: {form: 'far'}, at: 60, budget: 500}},
  evidence: 'st0343 (Titanic, 10 April 1912: head of the spar and its two guys); form from the rigging plan of ship no. 401', status: 'photograph',
  photos: [{file: 'evidence/video-every-picture/sources/st0343__commons.jpg', crop: [4180, 1620, 4520, 2010], note: 'Titanic, 10 April 1912', light: 'day'}],
  draw(g, p) { step(g, p); standing(g, p, tip(LEAN.stuart), false); },
};
