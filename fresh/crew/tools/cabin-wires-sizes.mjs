// Loads and thicknesses of the wires of the cabins, for cabin-wires-runs.mjs and cabin-wires-prune.mjs,
// and the stairs whose headroom they keep free (as in tests/fresh-networks.test.js).
import {plan} from '../../ship/plan.mjs';
export const FLIGHTS = [...plan.runs, ...plan.halls.map(h => ({id: `${h.c.name}-${h.c.from}${h.c.to}`, c: h.c}))].flatMap(r => (r.c?.flights ?? []).map((f, i) => ({...f, id: `${r.id}/${i}`})));
export const EACH = 24 /* pushes to a board */, HEATER = 9.6 /* A: 520 heaters over 5,000 A, Shipbuilder 1911, p. 305 */;
// Outside of one rubber-covered wire for `a` amperes, 1,000 to the square inch, and of a lead and return bound together.
export const wire = a => (1.15 * Math.sqrt(4 * a * .64516 / Math.PI) + 4.5) / 1000, bell = n => +(.006 + .0028 * Math.sqrt(n)).toFixed(4), up5 = v => Math.ceil(v * 1000 - 1e-6) / 1000;
