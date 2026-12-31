// One crank of a main engine with what it drives: web, pin and web, connecting rod,
// crosshead with its slippers, piston rod and piston. How it moves, and the fixed numbers:
// ship/main-engines.mjs. Its form, sources and what is inferred: ship/engine/crank.mjs. It
// stands on the middle of the shaft, shaft along x.
import {crankWorks, drawCrank} from '../main-engines.mjs';

export default {
  name: 'main-engine-crank', label: 'Crank, connecting rod and piston of a main engine', mount: 'floor', budget: 12000,
  evidence: 'The Shipbuilder 1911, Figs. 53, 54 and 59, Plate VII, pp. 52, 246 and 247; crank angles: S. Halpern, Titanic’s Prime Mover', status: 'sister', ship: 'Olympic',
  note: 'Webs, pins, length of the rod and outline of the crosshead measured in the drawings and in Fig. 54. The big end is inferred: a marine end of the usual kind, no larger than the pit allows. Oil pipes and the piston, out of sight, inferred',
  material: 'store/steel-oiled', options: {side: 'port', cyl: 0, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 7, budget: 34000}, far: {with: {form: 'far'}, at: 26, budget: 1500}},
  works: crankWorks, draw: drawCrank,
};
