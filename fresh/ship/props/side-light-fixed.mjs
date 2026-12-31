// The fixed light: lower one of each pair on D. No hinge and no bolts, the glass held by
// a screwed ring. Page: crew/props/side-light.md.
import {sizes, round} from './_side-light.mjs';
const c = sizes('fixed', .483);
export default {
  name: 'side-light-fixed', label: 'Fixed side light',
  evidence: 'Hole .483 in H1501, which agrees with the 19 in that Mark Chirnside gives for the lower lights of Olympic on D', status: 'sister', ship: 'Olympic',
  note: 'No such light has been identified among the recovered ones. That it did not open, and its screwed ring, are inferred from Chirnside and from the practice of the makers.',
  mount: 'wall', up: 1.2, budget: 2800, wear: 2, material: 'store/bronze-dark', look: [.03, 0, 0],
  options: {form: 'plain', sea: false, paint: false, room: false, lean: 0},
  forms: {near: {with: {form: 'near'}, at: 1.4, budget: 8000}, far: {with: {form: 'far'}, at: 8, budget: 900}},
  draw: (g, p) => round(g, p, c),
};
