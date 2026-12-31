// Cabins of the second class, the third class and the crew: one pattern each,
// and the rooms it is laid in. Another room of its kind needs a line in the
// list of its pattern and nothing else.
//   lower-second.mjs   E 89 and E 90 of Olympic
//   lower-third.mjs    Byron's third-class cabin, Olympic
//   lower-crew.mjs     the quartermasters, from the sale list
import {take} from '../claims.mjs';
import {roomOf} from '../plan.mjs';
import {common, shape, frameOf} from './lower-kit.mjs';
import * as two from './lower-second.mjs';
import * as three from './lower-third.mjs';
import * as men from './lower-crew.mjs';

export const ROOMS = [...Object.entries(two.SECOND_ROOMS).map(([id, o]) => ({id, o, draw: two.second})), ...Object.entries(three.THIRD_ROOMS).map(([id, o]) => ({id, o, draw: three.third})), ...Object.entries(men.CREW_ROOMS).map(([id, o]) => ({id, o, draw: men.crew, door: true}))];

export function before(s) {
  for (const {id, door} of ROOMS) {
    const at = `cabins/${roomOf(id).d}/${id}#`, words = ['wall', 'floor', 'lamp', 'things']; if (shape(id).edges.some(e => e.side)) words.push('shell'); if (door) words.push('door');
    take('lower', words.map(w => at + w));
  }
  common(s); two.before(s); three.before(s); three.studs(s); men.before(s);
}
export default function lower(s) { for (const {id, o, draw} of ROOMS) draw(s, id, o); }

const group = 'E, F and G decks', look = (id, [x, y, h], [u, v, k], fov, name) => { const z = roomOf(id).z; return {name, group, eye: [x, y, z + h], target: [u, v, z + k], fov}; };
export const views = {
  'lower-second': look('e-2s19', [62.93, -11.58, 1.52], [60.5, -11.76, 1.36], 74, 'Second-class cabin, outer, as E 90'),
  'lower-second-berths': look('e-2s19', [62.85, -11.45, 1.6], [61.2, -13.2, 1.0], 78, 'Second-class cabin, outer: berths and side light'),
  'lower-second-inner': look('e-2s18', [62.86, -8.55, 1.52], [59.6, -8.9, 1.2], 78, 'Second-class cabin, inner, as E 89'),
  'lower-third': look('f-third-no3-room-11', [185.14, 5.15, 1.5], [185.14, 3.2, 1.2], 78, 'Third-class cabin beside bulkhead E'),
  'lower-third-05': look('f-third-no3-room-05', [185.14, 6.62, 1.5], [185.14, 8.6, 1.2], 78, 'Third-class cabin across the passage'),
  'lower-crew': look('e-quartermasters-quarters', [189.85, 9.45, 1.6], [189.2, 13.2, 1.1], 78, 'Quartermasters’ quarters'),
  'lower-crew-door': look('e-quartermasters-quarters', [191.6, 9.5, 1.6], [190.5, 9.6, 1.6], 78, 'Quartermasters’ door from the lobby'),
  'lower-crew-six': look('e-forward-staff-unnumbered-six-berth-room', [196.3, 9.2, 1.6], [195.9, 13.0, 1.1], 78, 'Six-berth room of the crew'),
};
// From the photographers' places. The cameras are fitted to the washstand and
// the basin as drawn here, each with a rise of the lens. The miss is 12 dots of
// 2,000 (E 90) and 4 of 1,200 (Byron, BL24990/053: upright panels and level boards) in the mean.
const plate = (id, wash, berth, at, {eye, f, u, focal, size, rise}, name) => {
  const R = shape(id), F = frameOf(R, wash, berth), [cx, cy] = F.at(1, 0), X = [cx - F.o[0], cy - F.o[1]], n = R.edges[wash], side = [-n.e[0], -n.e[1]], turn = ([x, y, z]) => [X[0] * x + side[0] * y, X[1] * x + side[1] * y, z], p = F.at(0, at), q = turn(eye), [w, h] = size;
  return {name, group, eye: [p[0] + q[0], p[1] + q[1], R.floor(p[0]) + q[2]], forward: turn(f), up: turn(u), focal, size: [w, h + 2 * Math.abs(rise)], crop: [0, rise > 0 ? 0 : 2 * -rise, w, h]};
};
views['lower-e90'] = plate('e-2s19', 4, 0, 1.30, {eye: [2.2927, -.1179, .8740], f: [-.98604, .05160, -.15829], u: [-.15698, .02857, .98719], focal: 1053.95, size: [1654, 2000], rise: 462}, 'Second-class cabin from the place of the E 90 picture');
for (const [key, id, wash, berth] of [['lower-byron', 'f-third-no3-room-27', 1, 2], ['lower-byron-12', 'f-third-no3-room-12', 3, 0]]) views[key] = plate(id, wash, berth, shape(id).edges[wash].l / 2 + (three.THIRD_ROOMS[id].off ?? 0), {eye: [1.4688, -.0573, 1.4457], f: [-.99618, .08481, -.02090], u: [-.02466, -.04350, .99875], focal: 591.43, size: [992, 1200], rise: -81}, 'Third-class cabin from the place of Byron’s picture' + (key === 'lower-byron' ? '' : ', the common kind'));
const probe = id => { const R = shape(id), {box, z, height, mid} = R.r; return {lo: [box[0], box[1], z], hi: [box[2], box[3], z + height], probe: [mid[0], mid[1], z + 1.5]}; };
export const probes = Object.fromEntries(ROOMS.map(({id}) => ['lower-' + id, probe(id)]));
