// The after ends of the air trunks where they stand in a bathroom: the four aft baths on E and the
// three below them on F. The trunks (trades/ventilation.mjs, `plain`) are bare dark plate, right for
// the inside of a casing; every other shaft stands in one. Here they are the fore wall of the room,
// so the room has a face of thin plate before them, painted as its other steel and riveted to an
// angle at the deck and at the deckhead. It also shuts the slots between the three trunks.
// No picture or drawing of these rooms shows the wall: plate and paint inferred.
import {headAt, roomOf} from '../plan.mjs';
import {listOf} from '../networks.mjs';
import {rivet} from '../bare-kit.mjs';

const PROUD = .0025, THICK = .002, ANGLE = {high: .05, thick: .006}, PITCH = .1, SIDE = 3.005; // outer face of the side trunks
export const LINED = ['e-aft-bath-0', 'e-aft-bath-1', 'e-aft-bath-2', 'e-aft-bath-3', 'f-aft-bath-stack-01', 'f-aft-bath-stack-02', 'f-aft-bath-stack-03'];
const trunk = listOf('ventilation').get('air/duct/v-aft/mid');
export const FACE = trunk.path.at(-1)[0] - trunk.size[0] / 2 - PROUD; // as it stands down here: on B the trunks go forward

export default function shaftLining(s) {
  for (const id of LINED) {
    const R = roomOf(id), Y = R.ring.map(p => p[1]), back = Math.max(...R.ring.map(p => p[0])), z0 = R.floor(FACE), z1 = headAt(R.d, FACE), a = Math.max(Math.min(...Y), -SIDE), b = Math.min(Math.max(...Y), SIDE);
    s.part({id: `shaft-lining/${id}`, name: `Painted face of the air trunk, ${R.name}`, parent: 'cabins/' + R.d, material: 'steelWhite', status: 'inferred', region: 'cabins-' + R.d,
      evidence: 'Trunk and rooms from The Shipbuilder 1911, Plates IV and V; no picture of these rooms is known', note: 'Plate, rivets and paint inferred.'}, g => {
      g.mat('steelWhite'); g.box([FACE - THICK, a, z0], [FACE, b, z1], {bevel: 0});
      // Where the outermost trunk ends short of the wall, the plate turns back to that wall.
      for (const [y, side] of [[a, -1], [b, 1]]) if (Math.abs(y) > SIDE - 1e-6) g.box([FACE - THICK, Math.min(y, y + side * THICK), z0], [back, Math.max(y, y + side * THICK), z1], {bevel: 0});
      for (const z of [z0, z1 - ANGLE.high]) { g.box([FACE - THICK - ANGLE.thick, a, z], [FACE - THICK, b, z + ANGLE.high], {bevel: .002});
        const n = Math.round((b - a - .16) / PITCH); for (let i = 0; i <= n; i++) rivet(g, [FACE - THICK - ANGLE.thick, a + .08 + (b - a - .16) * i / n, z + ANGLE.high / 2], [-1, 0, 0], .008, 6); }
    });
  }
}
