// The switch and fuse box of the bridge, on the after wall of the wheelhouse beside the telephones.
//
// Photograph: The Electrician, 4 August 1911, Fig. 17 (Olympic), the large iron case cut by the left edge
// of the plate. Seen of it: a plain sheet front that stands over the sides, worn bright at its right edge;
// a hinge knuckle at two heights on that edge; three leads that leave its right side through unions and
// bend at once to the wall. That this case is the fuse box is inferred, so are its breadth (the plate
// cuts it), its fastenings at the left and all that enters its foot and top. What is inside is not drawn.
// The box stands with its back on the lining: x into the room, y to port, z up from its middle.
// Where the leads enter is said by crew/tools/runs-bridge-gear.mjs, and a test holds the two together.
import {BRASS, IRON, lathe, bush, rod} from '../bridge/shapes.mjs';
import {ironBox, lead, screw} from '../bridge/instruments.mjs';

const W = .540, H = .480, D = .130, Y = W / 2, Z = H / 2, FOOT = -Z + .020;
const LEADS = {in: [.050, -.225, FOOT], em: [.050, -.100, FOOT], doors: [.050, -.160, FOOT], switch: [.050, -.195, FOOT], lamps: [.050, 0, FOOT], 'binnacle-wheelhouse': [.050, -.065, FOOT], 'binnacle-bridge': [.050, -.035, FOOT], 'navigation-lights': [.055, -.260, .020], 'bridge-phones': [.070, .200, .130], whistle: [.070, .120, .0728], course: [.070, .210, .1128], phones: [.060, .3306, -.1622]};
export default {
  name: 'bridge-fuse-box', label: 'Switch and fuse box of the bridge', evidence: 'The Electrician, 4 August 1911, Fig. 17: the case at the left; Shipbuilder 1911 p0304 for the boxes of the ship', status: 'inferred', ship: 'Titanic',
  note: 'Case, hinges and three leads from its side after the photograph of Olympic; that it is the fuse box, its breadth and what enters its foot are inferred. The inside is not drawn.',
  mount: 'wall', budget: 9000, wear: 2, material: IRON, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 1000}}, joints: LEADS, look: [D, 0, 0], moving: {},
  photos: [{file: 'found/bridge-instruments/el-661a-WheelHouseTelephones.jpg', crop: [0, 60, 330, 460], note: 'Olympic, Fig. 17', light: 'day'}],
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 6 : 16; g.step = .3;
    ironBox(g, -Y, -Z, Y, Z, D, far, {screws: false});
    g.mat(BRASS);
    if (!far) {
      // Hinge knuckles at the right edge, two wing nuts on swing bolts at the left.
      g.mat(IRON); for (const z of [.150, -.150]) for (const k of [-1, 0, 1]) lathe(g, [D - .012, Y + .006, z + k * .0165], [0, 0, 1], [[0, -.0078], [.0062, -.0072], [.0062, .0072], [0, .0078]], 14);
      for (const z of [.140, -.140]) { g.mat(IRON); g.box([D - .034, -Y - .016, z - .008], [D - .022, -Y + .004, z + .008], {bevel: .001}); g.mat(BRASS); rod(g, [0, -Y - .010, z], [1, 0, 0], .0038, D - .036, D + .016, 10); lathe(g, [D, -Y - .010, z], [1, 0, 0], [[.0085, .0004], [.0085, .003], [.0062, .009], [0, .0095]], 14); for (const s of [-1, 1]) g.box([D + .003, -Y - .010 + (s > 0 ? .005 : -.017), z - .0012], [D + .013, -Y - .010 + (s > 0 ? .017 : -.005), z + .0012], {bevel: .0006}); }
      for (const y of [-Y + .06, 0, Y - .06]) for (const z of [Z - .012, -Z + .012]) screw(g, D, y, z, .0040, 35 * y * 100);
    }
    // A brass union where each lead enters: seven at the foot, one at the left, three at the right, two at the top. That to the chart room goes out through the back.
    g.mat(BRASS); const union = (o, d, r = .0110) => bush(g, o, d, r, r + .0065, -.003, .011, n);
    for (const k of ['in', 'em', 'doors', 'switch', 'lamps', 'binnacle-wheelhouse', 'binnacle-bridge']) union([LEADS[k][0], LEADS[k][1], -Z], [0, 0, -1]);
    union([.055, -Y, .020], [0, -1, 0]); for (const k of ['whistle', 'course']) union([.070, LEADS[k][1], Z], [0, 0, 1]);
    // The three at the right: the upper two bend at once through the lining, the lowest goes on as the loop of the telephones' box (props/bridge-telephone-wall, joint switch-box).
    for (const z of [.140, -.016, LEADS.phones[2]]) union([.060, Y, z], [0, 1, 0], .0076);
    lead(g, [], .0070, far, {x: .060, ends: [[[.060, Y - .004, LEADS.phones[2]], LEADS.phones]]});
    for (const z of [.140, -.016]) lead(g, [], .0070, far, {x: .060, ends: [[[.060, Y - .004, z], [.060, Y + .046, z], [-.004, Y + .046, z - .012]]]});
  },
};
