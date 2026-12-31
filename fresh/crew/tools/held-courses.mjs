// Courses that were laid after the generator of their list, against walls it does not know: the
// firemen's passage and its plates, the trunk of the spiral stairs, the squares of the hatches.
// machinery-runs.mjs and plumbing-pumps-runs.mjs write their list whole and would lay these as
// they were before. So a run named here is taken from the live list. To lay one anew: take its
// name off, or change the list by a copy and runs-lock.mjs put. Held by tests/fresh-tunnels.test.js.
import {readFileSync} from 'node:fs';

export const HELD = {
  machinery: ['steam/windlass', 'steam/windlass-exhaust'],
  'plumbing-pumps': ['bilge/main-fwd-port', 'bilge/suction/hold1-port', 'bilge/suction/passage-special', 'fresh/tank-suction-fwd', 'fresh/tank-branch/1', 'signal/rod-passage', 'signal/rod-passage-wheel', 'signal/rod-passage-valve'],
};
export function held(list, runs, live = JSON.parse(readFileSync(new URL(`../runs/${list}.json`, import.meta.url), 'utf8')).runs) {
  const keep = new Map(HELD[list].map(id => [id, live.find(e => e.id === id)])), out = runs.map(e => keep.get(e.id) ?? e);
  for (const [id, e] of keep) { if (!e) throw Error(`held-courses: ${id} is not in the live list ${list}`); if (!out.includes(e)) out.push(e); }
  return out;
}
