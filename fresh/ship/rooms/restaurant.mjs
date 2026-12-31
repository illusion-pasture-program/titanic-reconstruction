// À la carte restaurant, its reception room and the Café Parisien on B deck,
// the two private promenades, and the parlour suites of B and C decks.
//
// Plates looked at: The Shipbuilder 1911, Figs. 78 (restaurant, Olympic) and
// 94 to 98 (suites, Olympic); April 1912, Figs. 1 to 4 (Titanic); Harland &
// Wolff H1731 (st0230), st0283 (B-51), H1733 (st0213) and st0282 (Titanic).
import {kinds} from './restaurant-things.mjs';
import {restaurant} from './restaurant-dining.mjs';
import {cafeKinds} from './restaurant-cafe-things.mjs';
import {cafe} from './restaurant-cafe.mjs';
import {reception} from './restaurant-reception.mjs';
import {promenades} from './restaurant-promenade.mjs';
import {suites, SUITE_ROOMS} from './restaurant-suites.mjs';
import {weld} from './restaurant-lib.mjs';
import {roomOf} from '../plan.mjs';

const PROM = ['b-port-private-promenade-by-b52-b54-b56', 'b-starboard-private-promenade-by-b51-b53-b55'];
export const rooms = ['b-restaurant', 'b-cafe', 'b-reception', ...PROM, ...SUITE_ROOMS];

const B = 'B and C decks';
export const views = {
  'restaurant-main': {name: 'Restaurant, looking to port', group: B, eye: [63.0, -7.6, 24.08], target: [70.5, 4.0, 23.65], fov: 68},
  'restaurant-buffet': {name: 'Restaurant, the buffet (after Fig. 78)', group: B, eye: [64.9, 4.8, 24.08], target: [75.5, -.6, 23.6], fov: 62},
  'restaurant-cafe': {name: 'Café Parisien (H1733)', group: B, eye: [63.3, -12.1, 24.05], target: [73.5, -10.7, 23.65], fov: 66},
  'restaurant-reception': {name: 'Restaurant reception room', group: B, eye: [85.6, 6.9, 23.95], target: [93.5, .2, 23.6], fov: 68},
  'restaurant-promenade': {name: 'Private promenade, port (H1731)', group: B, eye: [154.2, 12.5, 24.43], target: [145, 11.6, 23.98], fov: 66},
  'restaurant-b51': {name: 'Parlour B-51 (st0283)', group: B, eye: [151.3, -5.3, 24.22], target: [155.2, -8.6, 23.75], fov: 68},
  'restaurant-b52': {name: 'Parlour B-52', group: B, eye: [151.25, 6.5, 24.22], target: [155.0, 8.2, 23.75], fov: 68},
  'restaurant-starboard': {name: 'Private promenade, starboard (st0282)', group: B, eye: [154.2, -12.5, 24.43], target: [145, -11.6, 23.98], fov: 66},
  'restaurant-b56': {name: 'Bedroom B-56', group: B, eye: [143.5, 8.9, 24.1], target: [141, 5.4, 23.4], fov: 70},
  'restaurant-c62': {name: 'Sitting room C-62', group: B, eye: [152.1, 13.3, 21.45], target: [154.8, 9.6, 21.0], fov: 70},
};
const box = (id, x, y, trim = .1) => { const r = roomOf(id); return {lo: [r.box[0] + trim, r.box[1] + trim, r.z], hi: [r.box[2] - trim, r.box[3] - trim, r.z + r.height], probe: [x ?? r.mid[0], y ?? r.mid[1], r.z + 1.7]}; };
export const probes = {
  'restaurant-dining': box('b-restaurant', 68.8, 1.6), 'restaurant-cafe': box('b-cafe', 73, -11.3), 'restaurant-reception': box('b-reception', 87, .5),
  'restaurant-prom-port': box(PROM[0], 149.5, 12.4), 'restaurant-prom-starboard': box(PROM[1], 149.5, -12.6),
  ...Object.fromEntries(SUITE_ROOMS.filter(i => /cabin/.test(i)).map(i => { const [x, y] = roomOf(i).mid; return ['restaurant-' + i, box(i, x + .37, y + .43)]; })),
};

export default ship => {
  const draw = f => f && (g => { const v = g.pos.length / 3, i = g.idx.length; f(g); weld(g, v, i); });
  // The same ship, except that what is drawn through it here is welded.
  const s = new Proxy(ship, {get: (o, k) => k === 'part' || k === 'kind' ? (a, b, c) => k === 'part' ? o.part(a, draw(b)) : o.kind(a, b, draw(c)) : typeof o[k] === 'function' ? o[k].bind(o) : o[k]});
  kinds(s); cafeKinds(s);
  s.part({id: 'restaurant', name: 'Restaurant, café and parlour suites', parent: 'ship', material: 'restWalnut', evidence: 'General arrangement; plates named in the parts', status: 'measured', region: 'restaurant'});
  const from = s.lamps.length;
  restaurant(s); cafe(s); reception(s); promenades(s, PROM); suites(s);
  for (const l of s.lamps.slice(from)) l.power *= .42; // Strengths above are relative to one another.
};
