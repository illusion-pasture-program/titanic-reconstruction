// The number on each cabin door. Page: crew/props/door-number.md.
//
// There is no list of places here. This trade looks at the doors that stand in the ship,
// whoever set them down, and puts the number of the cabin on the head of its door, on the
// side of the passage. If a door moves, its number follows. The numbers themselves, and
// which could not be read, are in ship/door-numbers.mjs and .json.
//
// A cabin with several doors has its number on one: the one to a passage, and of two such
// the one with the longer way before it. A door between two cabins has none. A room made
// after a photograph has one only if the photograph shows it (`SEEN` in crew/owed.mjs).
import {rooms, roomOf, inside} from '../plan.mjs';
import {classOf, pictured, SEEN} from '../../crew/owed.mjs';
import {numberOf} from '../door-numbers.mjs';
import {LEAF, UP} from '../props/door-number.mjs';

// Leaves of cabins.mjs, by kind: breadth of the drawing and of the leaf in it.
const DOOR = /^cabins\/door-(panel|second|board|oak)$/, DRAWN = .76, EDGE = .023;
const CLASSES = ['first', 'convertible', 'second', 'third', 'uncertain'];
export const wanted = r => CLASSES.includes(classOf(r.purpose)) && !!numberOf(r) && (!pictured(r) || !!SEEN[r.id]?.includes('door number'));

// {room: {x, y, z, turn, long, text}} for the doors among `placed`.
export function plates(placed) {
  const cells = new Map(), key = (x, y) => Math.floor(x / 4) + '/' + Math.floor(y / 4);
  for (const r of rooms) { const R = roomOf(r.id); for (let i = Math.floor(R.box[0] / 4); i <= Math.floor(R.box[2] / 4); i++) for (let j = Math.floor(R.box[1] / 4); j <= Math.floor(R.box[3] / 4); j++) { const k = i + '/' + j; (cells.get(k) ?? cells.set(k, []).get(k)).push([r, R]); } }
  const at = (x, y, z) => (cells.get(key(x, y)) ?? []).filter(([, R]) => z > R.z - .4 && z < R.z + .6 && inside(R.ring, x, y)).sort((a, b) => a[1].area - b[1].area)[0]?.[0];
  const best = new Map();
  for (const d of placed) {
    if (!DOOR.test(d.kind)) continue;
    const [x, y, z] = d.p, n = [-Math.sin(d.turn), Math.cos(d.turn)], long = (DRAWN - 2 * EDGE) * d.scale[0];
    for (const k of [1, -1]) {
      const r = at(x - k * n[0] * .3, y - k * n[1] * .3, z); if (!r || !wanted(r)) continue;
      // How far one can go straight on from the door before a room of the plan is in the way.
      let way = 0; while (way < 1.5 && !classed(at(x + k * n[0] * (way + .3), y + k * n[1] * (way + .3), z))) way += .3;
      if (!way || best.get(r.id)?.way >= way) continue;
      best.set(r.id, {way, room: r, x: x + k * n[0] * LEAF, y: y + k * n[1] * LEAF, z: z + UP * d.scale[2], turn: Math.atan2(k * n[1], k * n[0]), long: +long.toFixed(3), hung: k > 0 ? 'b' : 'a' /* the door hangs at its own -x end */, ...numberOf(r)});
    }
  }
  return best;
}
// A cabin or another private room: not a way to anybody's door.
const classed = r => !!r && !/passage|entrance|lobby|landing|corridor|stair/i.test(r.purpose) && (!!classOf(r.purpose) || /bath|closet|lavator|pantry|store|linen|locker/i.test(r.purpose + ' ' + r.name));

export default s => {
  const all = plates(s.placed); if (!all.size) return;
  s.part({id: 'door-numbers', name: 'Numbers of the cabins', parent: 'ship', material: 'store/enamelled-iron', evidence: 'crew/props/door-number.md', status: 'inferred'}, () => {});
  for (const [id, q] of all) {
    const third = q.text === String(+q.text), says = third ? `No. ${q.text}, third class` : `${q.text[0]}-${q.text.slice(1)}`;
    s.part({id: `cabins/${q.room.d}/${id}/number`, name: `Number of cabin ${says}`, parent: 'door-numbers', region: 'cabins-' + q.room.d, material: 'store/enamelled-iron', status: 'inferred',
      evidence: q.from === 'plan of first class' ? 'The number: White Star plans of first class. The plate: H1529, Olympic' : `The number: arrangement plan by B. Beveridge in P. Lee’s copy${q.borne ? `; a ticket or boarding card of April 1912 bears it out${q.borne === true ? '' : ': ' + q.borne}` : ''}. The plate: H1529, Olympic`,
      note: q.note ?? 'The number is known from the source named; that it stood here in this form is inferred.'}, g => g.put('prop/door-number', q.x, q.y, q.z, q.turn, {with: {text: q.text, long: q.long, hung: q.hung}}));
  }
};
