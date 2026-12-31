// The side lights that no room has shown: in stores and holds, in spaces the plan gives no
// name, and behind the frosted windows of the second-class dining saloon. They stand on the
// bare inside of the plating (hull/inside). How a room shows its own: ship/lights-inside.mjs.
import {plan} from '../plan.mjs';
import {lightOnSkin, shown} from '../lights-inside.mjs';

const DECK = {C: 'C deck', D: 'D deck', E: 'E deck', F: 'F deck', G: 'G deck'};
// Behind frosted glass in panelling that is lit as if the day came through it.
const FROSTED = p => p.d === 'D' && p.x > 40 && p.x < 72;

export default function portLinings(s) {
  const left = plan.ports.filter(p => p.x > 5.5 && !shown(s).has(p.id + (p.y > 0 ? '+' : '-')));
  // In lengths of 24 m, as the passages: each brings its bit of plating, and one part from end to end would be too long.
  for (const [d, name] of Object.entries(DECK)) for (let k = 0; k * 24 < 290; k++) {
    const mine = left.filter(p => p.d === d && Math.floor(p.x / 24) === k); if (!mine.length) continue;
    s.part({id: `port-linings/${d}-${k}`, name: `Side lights on bare plating, ${name}, ${k * 24} to ${k * 24 + 24} m`, parent: 'hull', material: 'steelWhite', evidence: 'Places from Titanic\'s photographs and plans; objects by crew/runs/side-lights.json', status: 'measured', region: 'inner-hull',
      note: 'Those of spaces that no room of the plan covers. In the counter, abaft 5.5 m, the hull has no inner skin and none are shown.'}, g => { for (const p of mine) lightOnSkin(g, p, {dark: FROSTED(p)}); });
  }
}
