// The fans of the three rooms that the plans mark FANS or FAN ROOM in the deck houses: on A by the second-class
// stair, over the shafts marked V, and two on the boat deck in the house of funnel 4.
//
// Every place comes from crew/runs/ventilation.json: a fan with `set` {turn, scale, hand} is drawn here as
// prop/sirocco-fan. As long as the list has none, nothing here is drawn and the symbols of the plan data stay.
import {listOf} from '../networks.mjs';
import {add, mul, mix} from '../core.mjs';

const AIR = listOf('ventilation'), WHITE = 'store/gloss-white', IRON = 'store/black-paint';
export const FANS = [...AIR.values()].filter(e => e.what === 'fan' && e.set);
const SYMBOL = /^(A\/a-aft-fan-room-by-second-class-staircase|boat\/fan-(flat|forward))\/ventilator-\d+$/;
export function clearHouseSymbols(plan) {
  if (!FANS.length) return; for (const d of ['A', 'boat']) { const list = plan.houses[d].items; for (let i = list.length - 1; i >= 0; i--) if (SYMBOL.test(list[i].id)) list.splice(i, 1); }
}
// How far the trunk of a fan is drawn out from the mouth of the casing to its own section.
export const NECK = .16;
// `legs` of ventilation.mjs: the trunk as rings of four corners.
export default function houseFans(s, root, legs) {
  for (const f of FANS) {
    const {turn, scale: Q, hand} = f.set, [x, y, z] = f.at, name = f.id.split('/').slice(2).join('-'), c = Math.cos(turn), v = Math.sin(turn), at = ([a, b, h]) => [x + Q * (c * a - v * b), y + Q * (v * a + c * b), z + Q * h];
    const out = [...AIR.values()].find(e => e.path && [].concat(e.from)[0] === f.id && e.flow !== 'out'), first = out && legs(out)[0];
    s.part({id: `${root}/fan/${name}`, name: `Electric fan, ${f.note.split('.')[0].toLowerCase()}`, parent: root, material: WHITE, evidence: `${f.evidence}. Form: H1526, Olympic, Sirocco fans of the boat deck`, status: 'inferred', note: f.note, region: f.id.includes('a-fans') ? 'cabins-A' : 'ship', net: [f.id]}, g => {
      g.put('prop/sirocco-fan', x, y, z, turn, {scale: [Q, Q, Q], with: {scale: Q, hand}, stand: 'house/fan', net: [f.id]});
      if (!first) return; // Mouth of the casing, .60 by .44 of a fan of size 1, drawn out to the first section of the trunk.
      const mid = mul(first.a.reduce(add), .25), top = first.a.map(p => add(p, [0, 0, NECK])), mouth = [[-.22, .02], [.22, .02], [.22, .62], [-.22, .62]].map(([a, b]) => at([a, hand * b, 1.262])), turnOf = p => Math.atan2(p[1] - mid[1], p[0] - mid[0]), round = q => [...q].sort((a, b) => turnOf(a) - turnOf(b));
      g.mat('passageDuct'); g.loft([round(mouth), round(top)], {closeU: true, both: true, creaseCol: [0, 1, 2, 3, 4]});
    });
  }
  const panel = AIR.get('air/duct/boat-aft/out'); if (!panel) return;
  // st0393, 11 April 1912: beside the door with the louvre a framed opening with upright bars, two of them dark,
  // and close below it a dark ledge as long. Read on the plane of the wall: x 74.5 to 75.9, z 30.2 to 30.7.
  s.part({id: `${root}/house/panel-starboard`, name: 'Barred outlet in the side of the house of funnel 4', parent: root, material: WHITE, evidence: 'st0393, 11 April 1912', status: 'photograph', note: 'Place and bars photographed. Depth, and that a fan blows out here, inferred.', region: 'out-houses', net: [panel.id]}, g => {
    const Y = -3.066, X = [74.52, 75.88], Z = [30.2, 30.7], box = (x0, x1, z0, z1, o0, o1) => g.box([x0, Y - o1, z0], [x1, Y - o0, z1], {step: 1});
    g.mat(WHITE); for (const [a, b] of [[X[0], X[0] + .05], [X[1] - .05, X[1]]]) box(a, b, ...Z, 0, .03); for (const [a, b] of [[Z[0], Z[0] + .04], [Z[1] - .04, Z[1]]]) box(X[0] + .05, X[1] - .05, a, b, 0, .03);
    g.mat('steelGrey'); box(X[0] + .05, X[1] - .05, Z[0] + .04, Z[1] - .04, 0, .003);
    for (const [k, dark] of [[.14, 0], [.29, 1], [.44, 0], [.60, 0], [.75, 1], [.88, 0]]) { const m = mix(X[0], X[1], k); g.mat(dark ? IRON : WHITE); box(m - .009, m + .009, Z[0] + .04, Z[1] - .04, .008, .024); }
    g.mat(WHITE); for (const k of [.34, .66]) { const m = mix(Z[0], Z[1], k); box(X[0] + .05, X[1] - .05, m - .005, m + .005, .003, .010); }
    g.mat(IRON); box(X[0] + .03, X[1] - .03, 30.055, 30.08, 0, .05);
  });
}
