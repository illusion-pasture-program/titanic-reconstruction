// Gymnasium, Turkish and electric baths, swimming bath, racquet court, post
// office and mail room. Each has a file of its own beside this one.
import {roomOf} from '../plan.mjs';
import {gymnasium, gymViews} from './baths-gym.mjs';
import {turkish, turkishRooms, turkishViews, electric, electricRooms, electricViews} from './baths-turkish.mjs';
import {pool, poolRooms, poolViews} from './baths-pool.mjs';
import {court, courtRooms, courtViews} from './baths-court.mjs';

export const rooms = ['gymnasium', ...turkishRooms, ...electricRooms, ...poolRooms, ...courtRooms];
export const views = {...gymViews(roomOf('gymnasium')), ...turkishViews(), ...electricViews(), ...poolViews(), ...courtViews()};

const box = (id, h, probe) => { const r = roomOf(id), b = r.box, f = r.floor(r.mid[0]); return {lo: [b[0], b[1], Math.min(r.floor(b[0]), f)], hi: [b[2], b[3], f + h], probe: probe ?? [r.mid[0], r.mid[1], f + 1.6]}; };
const pond = box('f-swimming', 2.5, [176.9, -10.7, 12.9]); pond.lo[2] = 9.56; pond.hi[1] = -5.636;
const hall = box('g-squash', 4.8, [204.8, 0, 12.2]);
export const probes = {
  'baths-gymnasium': box('gymnasium', 2.9, [148.0, -6.0, 29.8]),
  'baths-cooling': box('f-turkish-cooling', 2.5, [162.2, -6.2, 12.9]),
  'baths-temperate': box('f-turkish-temperate', 2.5, [154.4, -9.8, 12.9]),
  'baths-pool': pond,
  'baths-court': hall,
};

export default s => {
  s.part({id: 'baths', name: 'Baths and exercise rooms', parent: 'ship', material: 'white', evidence: 'NARA 5722336 for the gymnasium; The Shipbuilder 1911, Plate V, class of 1911, for the rest', status: 'sister', ship: 'Olympic', region: 'baths'});
  gymnasium(s);
  turkish(s);
  electric(s);
  pool(s);
  court(s);
};
