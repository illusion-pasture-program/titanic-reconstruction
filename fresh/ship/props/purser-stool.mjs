// Stool of the clerk at the counter (sale of Olympic, November 1935, lots of the purser's
// offices: a stool). High, so that he sits level with whoever stands before the counter 1.02 high.
// Axes: z up; origin on the floor under the middle.
import {place} from '../core.mjs';
import {range} from '../rooms/stairs-sculpt.mjs';

const M = 'store/mahogany', S = .70;

export default {
  name: 'purser-stool', label: 'Clerk’s stool',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lots of the purser’s offices: a stool', status: 'sister', ship: 'Olympic',
  note: 'That there was one is the catalogue’s; height, turned legs and dished seat are inferred.',
  mount: 'floor', budget: 1500, wear: 2, material: M, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 450}},
  joints: {seat: [0, 0, S]}, look: [0, 0, .5], photos: [], moving: {},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 5 : 10; g.step = .4; g.mat(M);
    g.at(place(0, 0, S - .034), () => g.turn([[.0004, 0], [.140, 0], [.158, .008], [.165, .020], [.160, .031], [.146, .034], [.110, .029], [.0004, .022]], far ? 12 : 32));
    const foot = q => [.185 * Math.cos(q), .185 * Math.sin(q), 0], head = q => [.105 * Math.cos(q), .105 * Math.sin(q), S - .028], on = (q, t) => foot(q).map((v, i) => v + (head(q)[i] - v) * t);
    for (let i = 0; i < 4; i++) { const q = (i + .5) * Math.PI / 2, r = q + Math.PI / 2; g.tube(range(0, 1, far ? 2 : 9).map(t => on(q, t)), t => .015 + .006 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + (Math.abs(t - .33) < .06 || Math.abs(t - .66) < .06 ? .004 : 0), n, {caps: true}); g.tube([on(q, i % 2 ? .30 : .36), on(r, i % 2 ? .30 : .36)], .0095, n); if (!far) g.tube([on(q, i % 2 ? .62 : .67), on(r, i % 2 ? .62 : .67)], .008, n); }
  },
};
