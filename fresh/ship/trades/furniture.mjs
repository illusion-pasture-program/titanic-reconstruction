// Furniture of the ordinary cabins, class by class. Each class has a file that says by a rule
// what its rooms get, and fits it in with cabin-fit.mjs:
//   cabin-first.mjs    first class, from White Star's own plan of the furniture
//   cabin-second.mjs   second class, and the rooms of E sold as first or second
//   cabin-third.mjs    third class, and all rooms where the crew slept
// How to add another: crew/briefs/cabin-second.md.
import {take} from '../claims.mjs';
import {roomOf} from '../plan.mjs';
import {common, shape} from './lower-kit.mjs';
import * as twoOf from './lower-second.mjs';
import * as second from './cabin-second.mjs';
import * as third from './cabin-third.mjs';
import * as first from './cabin-first.mjs';
import {before as thirdKinds} from './lower-third.mjs';
import {before as crewKinds} from './lower-crew.mjs';
import {room} from './cabin-fit.mjs';

export function before(s) {
  for (const id of second.CABINS) take('furniture', second.claims(id));
  for (const id of third.CABINS) take('furniture', third.claims(id));
  for (const id of first.CABINS) take('furniture', first.claims(id));
  common(s); twoOf.before(s); thirdKinds(s); crewKinds(s); second.kinds(s);
}
export default function furniture(s) { for (const id of second.CABINS) second.cabin(s, id); for (const id of third.CABINS) third.cabin(s, id); for (const id of first.CABINS) first.cabin(s, id); }

// From just inside the door, at eye height.
const SHOWN = ['d2-s-inner3', 'd2-s-wing5', 'e-2s10', 'f-aft-room-085', 'f-aft-room-047', 'cabin-e-86', 'cabin-e-79'];
export const views = Object.assign({...third.views, ...first.views},Object.fromEntries(SHOWN.map(id => {
  const R = shape(id), [{b, h}] = room(R).doors, eye = b.at((h.a + h.b) / 2, 1.55, .12), [x, y] = R.r.mid, z = R.floor(x);
  return ['cabin-' + id.replace(/^cabin-/, ''), {name: roomOf(id).name, group: 'Second-class cabins', eye, target: [x, y, z + 1.05], fov: 84}];
})));
