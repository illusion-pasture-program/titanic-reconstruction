// First-class cabins of stage 3: B-58 from its own photograph, the other
// photographed rooms of its row (suite-rooms.mjs), and the plain wide-bed cabins on C as a pattern. What each stands on
// is said in its own file.
import {take} from '../claims.mjs';
import {b58, TAKES as TB, views as VB, B58} from './first-b58.mjs';
import {b57, b59, b60, b63, b64, furniture, TAKES as TS, views as VS, ROOMS as SUITES} from './suite-rooms.mjs';
import {plain, takesOf, viewsOf, PLAIN} from './first-plain.mjs';
import {kinds} from './first-things.mjs';
import {carvings} from './first-carve.mjs';
import {a37, views as VA, takes as TA, A36, A37} from './cabin-a37.mjs';
import {roomOf} from '../plan.mjs';

export const views = {...VB, ...VS, ...viewsOf(), ...VA};
const box = id => { const r = roomOf(id), [x0, y0, x1, y1] = r.box, z = r.floor(r.mid[0]); return {lo: [x0 + .02, y0 + .02, z - .02], hi: [x1 - .02, y1 - .02, z + 2.52], probe: [r.mid[0], r.mid[1], z + 1.5]}; };
export const probes = Object.fromEntries([B58, ...SUITES, ...Object.keys(PLAIN), A37, A36].map(id => ['first-' + id, box(id)]));

export function before() { take('first', [...TB, ...TS,...Object.keys(PLAIN).flatMap(takesOf), ...TA]); }
export default function first(s) {
  kinds(s); carvings(s, 'H1728 (Harland & Wolff), Titanic B-58');
  s.part({id: 'first', name: 'First-class cabins', parent: 'ship', material: 'firstWhite', evidence: 'H1728 and H1726 (Harland & Wolff), Titanic; sale list of 1935, Olympic', status: 'photograph', region: 'first'});
  b58(s); b57(s); b59(s); b60(s); b63(s); b64(s); furniture(s);
  for (const [id, o] of Object.entries(PLAIN)) plain(s, id, o);
  a37(s);
}
