// The two expansion joints of the light works above the strength deck B.
//
// What one saw of a joint was the strip that kept the water out: Plate III draws
// it as two lines .25 apart, on the side of B, on A and at the boat deck. That
// cover is drawn here, over decks and walls that run on beneath it. The gap under
// it is not cut: its width is not known, and nobody could see it.
//
// Every surface is asked of the plan. Where a window or a door of the plan stands
// in the way the strip is left out, and `joints(s)` says so.
import {plan, JOINTS, deckZ, headAt, raisedAt} from './plan.mjs';
import {readings} from './readings.mjs';
import {exposed} from './air.mjs';
import {B_HALF} from './side.mjs';

// The dark line down the middle, on walls: owner's note 15. In st0386 the forward
// one is black and at most .10 broad (one pixel of 8.8 to the metre, spread by the
// lens over three), the after one grey, so less. Stuart has both, fainter.
const LINE = [.03, .07];
const THICK = .012, BAR = .02, EDGE = readings.wing.edge, H = JOINTS.wide / 2;

// Walls along the ship that stand in the open at x: [y, side it faces, clear].
export function sidesAt(d, x) {
  const out = [];
  for (const w of plan.houses[d].walls) {
    const a = Math.min(w.p[0], w.q[0]), b = Math.max(w.p[0], w.q[0]), y = w.p[1]; if (Math.abs(w.p[1] - w.q[1]) > .02 || b < x - H || a > x + H || b - a < .02) continue;
    const m = Math.min(b, Math.max(a, x)), face = [1, -1].find(k => k * y > 0 && (d === 'B' ? Math.abs(y) > 13.5 : exposed(d, m, y + k * .3))); if (!face) continue;
    const was = out.find(o => Math.abs(o.y - y) < .02); if (!was) out.push({y, face, clear: !w.opening, rise: w.rise}); else if (w.opening) was.clear = false;
  }
  return out;
}
// Stretches of a deck in the open at x.
export function openAt(d, x) {
  const out = []; let from = null;
  for (let y = -EDGE + .05; y <= EDGE - .04; y += .05) { const o = [-H, 0, H].every(k => exposed(d, x + k, y)); if (o && from === null) from = y; if (!o && from !== null) { out.push([from, y - .05]); from = null; } }
  if (from !== null) out.push([from, EDGE - .05]);
  return out.filter(([a, b]) => b - a > .3);
}

export function joints(s) {
  const left = [];
  JOINTS.at.forEach((x, i) => {
    const {evidence, status, ship} = JOINTS;
    s.part({id: 'hull/joint-' + ['aft', 'fore'][i], name: `Cover of the ${['after', 'forward'][i]} expansion joint`, parent: 'hull', material: 'white', evidence, status, ship, region: 'out-decks',
      note: 'Place from Stuart, breadth from Plate III. The covers were of leather by Wilding’s account of the joints; plate, bars and thickness are inferred. The gap beneath is not cut. On A the forward one runs up the wide pier between the windows at 172.79 and 175.13, where Stuart shows its line.'}, g => {
      // A strip on a wall: flat, with a bar down each edge.
      const up = (y, k, z0, z1) => { const f = (a, b, o) => g.box([a, Math.min(y, y + k * o), z0], [b, Math.max(y, y + k * o), z1], {step: 1.5}); g.mat('white'); f(x - H, x + H, THICK); for (const e of [-1, 1]) f(x + e * (H - .02) - .02, x + e * (H - .02) + .02, BAR); g.mat('dark'); f(x - LINE[i] / 2, x + LINE[i] / 2, THICK + .002); };
      for (const d of ['A', 'boat']) {
        g.mat('iron');
        for (const [a, b] of openAt(d, x)) { const z = deckZ(d, x) + raisedAt(d, x, (a + b) / 2); g.box([x - H, a, z - .01], [x + H, b, z + THICK], {step: 1.5}); }
      }
      for (const d of ['B', 'A', 'boat']) for (const {y, face, clear, rise} of sidesAt(d, x)) {
        const z = deckZ(d, x); if (!clear) { left.push(`${d} ${x} ${y.toFixed(2)}`); continue; }
        // front.mjs draws its walls on the line of the plan, cabins.mjs .05 out.
        // The plating of B forward stands out to the shell, clear of the walls.
        const at = d === 'B' && x > 150 ? face * (B_HALF + .002) : y + face * (x > 150 ? .002 : .05); up(at, face, z + (d === 'B' ? 0 : .02), z + (rise ?? headAt(d, x) - z) - .02);
        // The forward one ends in a flare, .9 long, its foot at B deck.
        if (d === 'B' && i === 1) for (const [w, a, b] of [[.11, 0, .75], [.16, .05, .55], [.21, .1, .35]]) g.box([x - w / 2, Math.min(at, at + face * (THICK + .003)), z + a], [x + w / 2, Math.max(at, at + face * (THICK + .003)), z + b], {step: 1.5});
      }
      // The side of A: the solid bulwark aft of the windows, the whole plate among them.
      const {windows, a} = readings.weather, z = deckZ('A', x), whole = x > a; if (whole && windows.some(w => Math.abs(w.x - x) < w.w / 2 + H)) { left.push(`A ${x} side`); return; }
      for (const k of [-1, 1]) up(k * (EDGE + .001), k, z - .1, whole ? deckZ('boat', x) - .1 : z + 1.03);
    });
  });
  return left;
}
