// Ties between the drawings: features marked on more than one of them, under
// the same name, so that all the drawings are pulled towards one set of
// figures instead of each agreeing only with itself.
//
// The order of authority:
//   1. Documented figures (bulkheads, lengths, deck heights amidships, the
//      straight keel) straighten the profile.
//   2. On the straightened profile, the walls of the hatches and casings are
//      measured: fore and aft, the profile is the best drawing there is.
//   3. Those measurements are where the same features should be on every deck
//      plan, alongside the documented bulkheads, and so straighten the plans.
// Until a feature is marked on the profile, a plan falls back on where the
// model has it (which was read off the same profile by eye, less carefully).

import { controlTargets } from './controls.js';
import { solvePlan } from './planSolve.js';

// Where each shared feature is along the ship, from the marks on the profile:
// { id: [after wall, forward wall] }.
export function profileTies(profileMarks) {
  const targets = controlTargets('profile'), fit = solvePlan(targets, profileMarks), out = {};
  for (const t of targets) {
    const m = profileMarks[t.id];
    if (!t.measure || !m || m.absent) continue;
    const xs = m.img.map(([x, y]) => (fit ? fit.map(x, y)[0] : x));
    out[t.id] = [Math.min(...xs), Math.max(...xs)];
  }
  return out;
}

// Which plans a tie applies on. A hatch trunk is upright on every deck. The
// casings are only upright high up: the engine casing above D deck, the
// boiler uptakes from C deck up.
const applies = (plan, id) => (id.endsWith('hatch') || id.startsWith('stairway') ? true : id === 'engine casing' ? ['D', 'C', 'B', 'A', 'boat'].includes(plan) : ['C', 'B', 'A', 'boat'].includes(plan));

// A plan's control features, with the profile's measurements in place of the
// model's wherever there are any. `tied` marks the ones that were replaced.
export function tiedTargets(plan, profileMarks) {
  const targets = controlTargets(plan);
  if (plan === 'profile' || !profileMarks) return targets;
  const ties = profileTies(profileMarks);
  for (const t of targets) {
    if (t.type !== 'rect' || !ties[t.id] || !applies(plan, t.id)) continue;
    t.modelX = t.x;
    t.x = ties[t.id];
    t.tied = true;
    t.note += ' Its place is taken from your marks on the profile.';
  }
  return targets;
}
