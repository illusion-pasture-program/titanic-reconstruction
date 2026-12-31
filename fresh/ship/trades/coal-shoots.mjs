// Coal shoots of F deck: the plated boxes at the ship's side behind the coaling doors.
// Where they stand, how big they are and what proves it: ship/coaling.mjs. The one the owner
// found stands in the forward outer corner of the swimming bath.
//
// Built as the photographs show it (st0279, Titanic; H1550 and ms-04, Olympic): flat plates
// from deck to beams, the athwart one riveted to the frame at the ship's side in one upright
// row, the corner closed by an angle inside, so that only flush points show there. No door,
// no opening and no pipe in it. Olympic's later sloping foot (after her inner skin of 1912
// to 1913) is not Titanic's.
import {SHOOTS, deckZ, half} from '../plan.mjs';
import {CHANNEL} from '../steel.mjs';
import {PLATE, ANGLE} from '../coaling.mjs';
import {shootPlates, show, wallOf as wall} from '../structure/under.mjs';

const SALOON = [140.361, 147.676], WEB = .18, PITCH = .11, OVER = {F: 'E', G: 'F', orlop: 'G'};
const POOL = s => s.side < 0 && Math.abs(s.x - 183.338) < .3;

export default function coalShoots(s) {
  s.part({id: 'coal-shoots', name: 'Coal shoots', parent: s.byId.has('hull') ? 'hull' : 'ship', material: 'steelWhite', evidence: 'The Shipbuilder 1911, Plate V and p. 238', status: 'measured', note: `${SHOOTS.length} coaling doors on F, each with a plated shoot down to the bunkers.`});
  for (const q of SHOOTS) {
    const pool = POOL(q), e = q.side, side = e > 0 ? 'port' : 'starboard', id = `coal-shoots/${side}-${q.x.toFixed(1)}`;
    s.part({id, name: `Coal shoot, ${side}, ${pool ? 'in the swimming bath' : 'x ' + q.x.toFixed(1)}`, parent: 'coal-shoots', material: 'steelWhite', status: pool ? 'photograph' : 'measured',
      evidence: q.evidence + (pool ? '; st0279 and st0280, Titanic; H1550 and ms-04, Olympic; coaling door of the rigging plan of yard no. 401 at x 183.33' : ''),
      note: `Coal way from the door ${q.door.id} to the ${q.ends}. ${pool ? 'Face at x 182.84 +-.15, breadth athwart .80 +-.04, from the photographs.' : SALOON.some(x => Math.abs(q.x - x) < .3) && e < 0 ? 'Measured on RMG-20506, Olympic: both edges on their frames, no rivets to be seen on the inboard plate. Her foot there slopes inboard, after the refit of 1912 to 1913; Titanic’s is straight, inferred from the bath.' : 'Place and size on the plan; plates and rivets after the ones in the bath and the saloon, inferred.'} Thickness of the plates inferred.`}, g => {
      g.step = .6;
      for (const d of q.down) draw(g, q, d);
    });
  }
}

function draw(g, q, d) {
  const e = q.side, z0 = deckZ(d, q.x), z1 = deckZ(OVER[d], q.x) - .05, low = z1 - CHANNEL.deep, aft = !wall(q, q.a, d), fore = !wall(q, q.b, d);
  const inn = q.face, out = (x, z) => half(x, z) - WEB, Z = [z0, (z0 + low) / 2, low], x0 = q.a - .006, x1 = q.b - .006;
  const stud = (o, X, Y, Zed) => g.at({X, Y, Z: Zed, o, flip: false}, () => g.turn([[.012, 0], [.0095, .005], [0, .007]], 6));
  // The two plates athwart, each on the line of its frame, and the strip that ties it there.
  for (const [x, there, look] of [[x0, aft, -1], [x1, fore, 1]]) if (there) {
    const strip = look < 0 ? x - PLATE : x + 2 * PLATE, row = strip + (look < 0 ? -PLATE : 0);
    for (let z = z0 + .09; z < low - .05; z += PITCH) stud([row, e * (out(x, z) - .012 + ANGLE / 2), z], [0, 1, 0], [0, 0, look], [look, 0, 0]);
    // Flush points of the angle inside the corner.
    for (let z = z0 + .12; z < low - .05; z += PITCH * 1.5) g.at({X: [0, 1, 0], Y: [0, 0, look], Z: [look, 0, 0], o: [look < 0 ? x - PLATE : x + PLATE, e * (inn(z) + .04), z], flip: false}, () => g.turn([[.010, 0], [0, .0012]], 6));
  }
  // The plates themselves are those of the list, body for body.
  g.mat('steelWhite'); for (const m of shootPlates(q, d)) show(g, m);
  // Inside, black with coal, and the coaming that takes it through the deck.
  g.mat('machBunker');
  if (aft) g.fill([[inn(z0) + .002, z0], [out(q.a, z0), z0], [out(q.a, low), low], [inn(low) + .002, low]], ([y, z]) => [x0 + .001, e * y, z], {flip: e < 0, step: 1});
  if (fore) g.fill([[inn(z0) + .002, z0], [out(q.b, z0), z0], [out(q.b, low), low], [inn(low) + .002, low]], ([y, z]) => [x1 - .001, e * y, z], {flip: e > 0, step: 1});
  g.fill([[x0 + .002, z0], [x1 - .002, z0], [x1 - .002, low], [x0 + .002, low]], ([x, z]) => [x, e * (inn(z) + .001), z], {flip: e < 0, step: 1});
  // It lines the opening, its inner face .002 clear of the edge of the deck: the two lay in one plane.
  const {a, b, lo, hi} = q.cuts.find(c => c.deck === d), t = PLATE, c = {a: a + .002, b: b - .002, lo: lo + .002, hi: hi - .002};
  for (const [p, r] of [[[c.a - t, c.lo - t, 0], [c.a, c.hi + t, 0]], [[c.b, c.lo - t, 0], [c.b + t, c.hi + t, 0]], [[c.a, c.lo - t, 0], [c.b, c.lo, 0]], [[c.a, c.hi, 0], [c.b, c.hi + t, 0]]]) g.box([p[0], p[1], z0 - .16], [r[0], r[1], z0 + .012], {step: 1});
}
