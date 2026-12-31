// Winch right forward on C with the steel hawser of the centre anchor on a large grooved drum.
// Origin: the plate of C under the axis of the drum. Measures and trains:
// ship/ground-tackle/numbers.mjs; page: crew/props/ground-tackle.md.
import {SB, NARA, winchWorks} from '../ground-tackle/numbers.mjs';
import {drawWinch} from '../ground-tackle/winch.mjs';

export default {
  name: 'hawser-winch', label: 'Winch of the centre anchor’s hawser', mount: 'floor', budget: 34500,
  evidence: `${NARA}: drum, cylinder and rod on either side; ${SB}: hawser 9 1/2 in round, 175 fathoms, large grooved drum`, status: 'inferred', ship: 'Titanic',
  note: 'Place, breadth and diameter of the drum and the two cylinders from the plan. The text has the drum driven by worm from a windlass engine; plan and text disagree and the plan is followed. Wheels, frames and heights inferred. Four layers of 22 turns fill the drum drawn: 332 m, 175 fathoms are 320',
  material: 'store/green-grey-paint', options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 51000}, far: {with: {form: 'far'}, at: 22, budget: 4500}},
  works: () => winchWorks(), draw: drawWinch,
};
