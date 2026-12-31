// Which parts of a deck are open to the weather, and what kind of place the
// rest is. Found by letting air in from the ship's side on a quarter-metre
// grid, with walls and shut doors in its way.
import {plan, roomAt, stripsAt, deckHalf} from './plan.mjs';

const S = .2, X0 = -10, Y0 = -15, NX = Math.ceil(272 / S), NY = Math.ceil(30 / S), P = plan.hull.profile, made = new Map();
export const WELLS = [[P.poopEnd, P.bridgeStart], [P.bridgeEnd, P.fcStart]];
const inWell = x => WELLS.some(([a, b]) => x > a && x < b);

function air(d) {
  if (made.has(d)) return made.get(d);
  const g = new Uint8Array(NX * NY), at = (x, y) => Math.floor((x - X0) / S) + NX * Math.floor((y - Y0) / S);
  for (const w of plan.houses[d]?.walls ?? []) {
    const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), n = Math.ceil(l / (S / 3));
    for (let i = 0; i <= n; i++) g[at(w.p[0] + (w.q[0] - w.p[0]) * i / n, w.p[1] + (w.q[1] - w.p[1]) * i / n)] = 2;
  }
  const todo = [], start = (x, y) => { const k = at(x, y); if (!g[k]) { g[k] = 1; todo.push(k); } };
  const edge = d === 'B' ? 39.9 : null;
  if (d === 'A') for (let x = 36; x < 202.4; x += S) for (const y of [-1, 1]) if (stripsAt('A', x).length) start(x, y * Math.min(14.1, Math.max(.3, deckHalf('A', x) - .25)));
  if (edge) for (const x of [edge, 204.8]) for (let y = -12.5; y < 12.6; y += S) start(x, y);
  while (todo.length) {
    const k = todo.pop(), x = k % NX;
    for (const n of [x > 0 ? k - 1 : -1, x < NX - 1 ? k + 1 : -1, k - NX, k + NX]) {
      if (n < 0 || n >= g.length || g[n]) continue;
      const wx = X0 + (n % NX + .5) * S, wy = Y0 + (Math.floor(n / NX) + .5) * S;
      if (Math.abs(wy) > deckHalf(d, wx) + .1 || edge && (wx < 39.8 || wx > 205)) continue;
      g[n] = 1; todo.push(n);
    }
  }
  const out = {g, at}; made.set(d, out); return out;
}

export function exposed(d, x, y) {
  if (d === 'boat') return !roomAt(d, x, y);
  if (d === 'C') return inWell(x);
  if (d === 'B' && (x < P.poopEnd || x > P.fcStart)) return true;
  if (d !== 'A' && d !== 'B') return false;
  // The outermost strip of A stands over the ship's side.
  if (d === 'A' && Math.abs(y) > 13.3) return true;
  const a = air(d); return a.g[a.at(x, y)] === 1;
}

// Where the deck is laid with wood: "all exposed decks were sheathed with wood", and
// composition on every deck not exposed (The Shipbuilder 1911, scan p0213). Besides what is
// exposed: the porches under the front of the poop, whose planks run in without a break in
// st0402 (Titanic) and which the plan leaves open; the deck on both sides of the after
// second-class entrance on B, planked in st0402; and what lies between the grid of `air`
// and the face of the houses on B, and of the lounge's after house on A.
export const PORCH = {back: 18.62, side: 4.29}, RECESS = {from: 35.2, side: 3.06};
export const inPorch = (d, x, y) => d === 'C' && x > PORCH.back && x < P.poopEnd && Math.abs(y) > PORCH.side;
export function wooded(d, x, y) {
  if (exposed(d, x, y) || inPorch(d, x, y)) return true; const w = Math.abs(y);
  if (d === 'C') return false;
  const beside = () => [[.3, 0], [-.3, 0], [0, .3], [0, -.3]].some(([a, b]) => exposed(d, x + a, y + b));
  if (d === 'A') return (y < -6.13 && y > -6.35 && x > 95.1 && x < 113 || x > 154.5 && x < 155.522 || x > 55 && x < 56.104) && beside();
  if (d !== 'B') return false;
  return x > RECESS.from && x < P.bridgeStart && w > RECESS.side || w > 9.498 && w < 9.7 && beside();
}

// Who a stretch of the ship belongs to, for its finish.
export function classAt(d, x) {
  if (d === 'boat' || d === 'A') return x < 64.5 ? 'second' : 'first';
  if (d === 'B') return x < 23 ? 'third' : x < 62 ? 'second' : 'first';
  if (d === 'C') return x < 23.2 ? 'third' : x < 66 ? 'second' : x < 205 ? 'first' : 'crew';
  if (d === 'D') return x < 43 ? (x < 22 ? 'third' : 'second') : x < 80 ? 'second' : x < 112 ? 'crew' : x < 205 ? 'first' : 'third';
  if (d === 'E') return x < 34 ? 'third' : x < 80 ? 'second' : 'crew';
  if (d === 'F') return x > 60 && x < 100 ? 'crew' : x < 48 && x > 24 ? 'second' : 'third';
  return x < 60 && d === 'G' ? 'third' : d === 'G' && x > 184 && x < 232 ? 'third' : 'crew';
}
