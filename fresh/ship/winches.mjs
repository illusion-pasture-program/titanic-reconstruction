// Draws the eleven winches of the open decks, each a machine of props/winch-*.mjs: three
// of steam at hatches 1 and 2, four electric of 3 tons at 3, 5 and 6, four electric of
// 15 cwt for the boats. Names as in the list of cables: el/winch/cargo-<n>,
// el/winch/boat-<n>. Places and their sources: winch-places.mjs.
import {deckZ} from './plan.mjs';
import {foreTop} from './front.mjs';
import {AXIS, FOOT, MANILA} from './props/winch-steam.mjs';
import {WINCHES, ROVE, landing, inShip, foot} from './winch-places.mjs';

const PI = Math.PI, NARA = 'NARA 5722336', TURNS = 3;
export const floor = (d, x) => d === 'B' && x > 220.8 ? foreTop(x) - .12 : deckZ(d, x);

// The deck under a point of the machine, from the foot of its bed. Negative: below.
const under = (w, x, y = 0) => floor(w.d, inShip(w, [x, y, 0], floor)[0]) - foot(w, floor);
// A bar that follows the deck, `high(under)` tall at each corner.
function lying(g, w, x0, y0, x1, y1, high) {
  const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], u = c.map(([x, y]) => under(w, x, y)), row = z => c.map(([x, y], i) => inShip(w, [x, y, z(u[i])], floor)), lo = row(v => v - .01), hi = row(v => v + high(v));
  g.loft([lo, hi], {closeU: true, creaseCol: [0, 1, 2, 3]}); g.loft([[hi[0], hi[1]], [hi[3], hi[2]]], {});
}

// `falls`: where the two derrick wires come from, of masts.mjs.
export function winches(s, falls) {
  // Rau shows four turns of manila on the outer drum of the starboard winch at hatch 2, its end in a coil on deck.
  const HAWSER = {'steam-2': 1};
  const land = w => landing(w.id, falls[ROVE[w.id].what], floor), with_ = w => { if (!ROVE[w.id]) return w.with; const l = land(w); if (HAWSER[w.id]) return {...w.with, rope: l.side, leave: +l.leave.toFixed(2), manila: HAWSER[w.id]}; return {...w.with, rope: l.side, leave: +l.leave.toFixed(2)}; };
  const put = w => s.put('prop/' + w.prop, w.x, w.y, foot(w, floor), w.turn, {with: with_(w), stand: {kind: w.prop, mount: 'floor', size: w.prop === 'winch-steam' ? [3, 2.6, 1.3] : [w.plan[1], w.plan[0], 1.3]}});
  // Two parts: one from bow to stern would never be out of sight.
  for (const [end, mine] of [['fore', w => w.x > 100], ['aft', w => w.x < 100]]) s.part({id: end === 'fore' ? 'upper/winches' : 'upper/winches-aft', name: end === 'fore' ? 'Cargo winches, forward' : 'Cargo winches, aft', parent: 'hull', material: 'iron', evidence: `${NARA} for place; The Shipbuilder 1911, p0314: three of steam forward, four electric of 3 tons`, status: 'measured', note: 'Brake side of the electric winches at hatches 3 and 5 inferred.'}, g => {
    const here = WINCHES.filter(w => !w.id.startsWith('boat') && mine(w)); for (const w of here) put(w);
    // Seatings: steel wedges between the sloping deck and the level bed. Inferred.
    g.mat('store/black-paint'); for (const w of here) { const st = w.prop === 'winch-steam', L = st ? 1.42 : 1.14, [e0, e1] = FOOT.ends, [s0, s1] = FOOT.side, r = st ? [[e0, -s1, e1, -s0], [e0, s0, e1, s1]] : [[-.54, -L, .54, L]]; for (const [x0, y0, x1, y1] of r) lying(g, w, x0, y0, x1, y1, p => -p + .002); }
    // The plan draws a platform under each steam winch, and Rau shows a dark edge on the
    // deck there: a steel margin that keeps oil and water in. Its height is inferred.
    for (const w of here.filter(w => w.prop === 'winch-steam')) {
      const [a, b, c] = [-1.50, 1.64, 1.36], t = .012; // the pipes come up just outside it
      g.mat('store/black-paint'); for (const [[x0, y0], [x1, y1]] of [[[a, -c], [a + t, c]], [[b - t, -c], [b, c]], [[a + t, -c], [b - t, -c + t]], [[a + t, c - t], [b - t, c]]]) lying(g, w, x0, y0, x1, y1, () => .06);
      if (HAWSER[w.id]) {
        const s = HAWSER[w.id], M = MANILA, h = M.thick / 2, x = AXIS[0] - M.r, y = M.y(s), c0 = [x - .10, s * 1.72], coil = [], R = [.33, .29, .25];
        for (let i = 0; i <= 4 * 20; i++) { const u = i / 20, f = -s * PI / 2 + s * u * 2 * PI, q = u % R.length, k = Math.floor(q), r = R[k] + ((R[k + 1] ?? R[0]) - R[k]) * (q - k), X = c0[0] + r * Math.cos(f); coil.push([X, c0[1] + r * Math.sin(f), under(w, X) + h + .034 * Math.max(0, u - 1) * .8]); }
        g.mat('store/rope-manila'); g.tube([[x, y, AXIS[1]], [x, y, .34], [x - .02, y + s * .03, .12], [x - .06, y + s * .14, under(w, x) + h + .01], ...coil].map(p => inShip(w, p, floor)), h, 7, {caps: true}); g.mat('store/black-paint');
      }
      // The end of the wire goes off the drum to a coil on deck.
      if (!ROVE[w.id]) continue;
      const l = land(w), y = l.side * (Math.abs(l.y) - .0162 * (180 - l.leave + 360 * TURNS) / 360), x = AXIS[0] - l.r, down = [[x, y, AXIS[1]], [x, y, .45], [x - .01, y, .16], [x - .03, y + l.side * .02, .10]], coil = [];
      const c0 = [x - .03, y + l.side * .22]; for (let i = 0; i <= 5 * 18; i++) { const u = i / 18, r = .20 - .012 * (u % 3), f = -l.side * PI / 2 + u * 2 * PI; const X = c0[0] + r * Math.cos(f); coil.push([X, c0[1] + r * Math.sin(f), under(w, X) + .012 + .016 * Math.min(5, u)]); }
      g.mat('store/wire-rope'); g.tube([...down, ...coil.reverse()].map(p => inShip(w, p, floor)), .008, 5, {caps: true});
    }
  });
  s.part({id: 'upper/boat-winches', name: 'Electric boat winches', parent: 'deck/boat', material: 'iron', evidence: `${NARA} for place; Olympic's boat deck looking aft; The Shipbuilder 1911, p0314: four of 15 cwt`, status: 'photograph'}, () => { for (const w of WINCHES.filter(w => w.id.startsWith('boat'))) put(w); });
}
