// What all four funnels share: their size, the frame they are drawn in and the
// roof they stand on. Readings and sources: crew/briefs/funnels.md.
//
// A funnel is drawn upright and then leaned: x forward and y to port, square to
// its axis, z up along it, 0 at the rim. So a distance below the rim is -z.
import {place} from '../core.mjs';
import {plan, deckZ} from '../plan.mjs';
import {readings} from '../readings.mjs';
import '../photo-places.mjs'; // the feet of the guys

export const TAU = Math.PI * 2;
// The section square to the axis: 24 ft 6 in by 19 ft, Shipbuilder 1911 p. 66.
export const A = 3.734, B = 2.896;
export const BUFF = 'store/buff-paint', BLACK = 'store/black-paint~1'; // new paint: ten days at sea at most
// Below the rim: laps of the plating and the change of colour with its hoop.
export const LAPS = [3.15, 6.2, 9.4, 12.6, 15.8], STRAKES = 15;

// Height of the rims and of the change of colour, for all four. The plan data
// have 49.4 and 43.95. Stuart and st0386, each with a camera held by both masts
// and the hull, put the rims at 48.6 and 48.8: crew/briefs/funnels.md, 10.
// Not one height for all: Stuart once more, with a camera held by 155 marks to 2.7
// dots, has 1 right at 48.8, 2 higher by .42, 3 by .55 and 4 by .25, the foot of the
// black with them. st0386 has 2 and 3 higher by .3, st0393 2 by .27, H1712 all three by
// .6 to .9 (to about .4): the same way in every picture.
export const RIM = {1: 48.80, 2: 49.22, 3: 49.35, 4: 49.05}, BAND = 5.45;

const ROOF = .06; // the canvas lies this far over the ceiling the plan gives
export function funnelOf(n) {
  const f = n === 1 ? readings.funnel.find(t => t.id === 'funnel 1') : plan.funnels.stack.find(t => t.id === 'funnel ' + n);
  const th = Math.atan(f.rake), c = Math.cos(th), s = Math.sin(th), rim = [f.x - (RIM[n] - f.z0) * f.rake, 0, RIM[n]];
  const all = plan.houses.boat.roofs, own = n === 1 ? all.filter(r => r.id === 'officers') : all;
  // The roof under a point: the canvas, or the casing's own where two meet.
  const roof = (x, y = 0) => {
    const r = own.find(r => x >= r.a && x <= r.b && y >= r.lo && y <= r.hi) ?? own.reduce((m, r) => { const d = Math.max(r.a - x, x - r.b, 0) + Math.max(r.lo - y, y - r.hi, 0); return d < m.d ? {d, r} : m; }, {d: 1e9}).r;
    return deckZ('boat', x) + r.rise + ROOF;
  };
  const world = ([x, y, z]) => [rim[0] + x * c - z * s, y, rim[2] + x * s + z * c];
  const local = ([x, y, z]) => [(x - rim[0]) * c + (z - rim[2]) * s, y, -(x - rim[0]) * s + (z - rim[2]) * c];
  // Height along the axis at which (x, y) of the frame meets the roof.
  const foot = (x, y) => { let z = -18.6; for (let i = 0; i < 6; i++) { const p = world([x, y, z]); z = (roof(p[0], p[1]) - rim[2] - x * s) / c; } return z; };
  const guys = (n === 1 ? readings.stays : plan.funnels.stays.filter(t => t.id.startsWith('funnel ' + n + ' '))).map(t => ({id: t.id, foot: t.foot, head: t.head, roof: t.foot[2] - deckZ('boat', t.foot[0]) > 1 /* made fast on a house, not on the deck */}));
  return {n, f, rim, roof, world, local, foot, guys, line: -BAND / c, tilt: -th, frame: place(...rim, 0, {tilt: -th}), rake: f.rake};
}
// The shell at angle t, `k` outside it, and the way out from it there.
export const out = t => { const x = Math.cos(t) / A, y = Math.sin(t) / B, l = Math.hypot(x, y); return [x / l, y / l]; };
export const skin = (t, k = 0) => { const n = out(t); return [A * Math.cos(t) + n[0] * k, B * Math.sin(t) + n[1] * k]; };
// The angle a length `s` round the shell from angle t.
export function round(t, s) { const N = 24; for (let i = 0; i < N; i++) t += s / N / Math.hypot(A * Math.sin(t), B * Math.cos(t)); return t; }
// The fore (+1) or after (-1) face at a distance y to port.
export const faceAt = (y, side = 1) => { const t = Math.asin(y / B); return side > 0 ? t : Math.PI - t; };
export const GIRTH = (() => { let l = 0; const N = 2000; for (let i = 0; i < N; i++) { const t = (i + .5) / N * TAU; l += TAU / N * Math.hypot(A * Math.sin(t), B * Math.cos(t)); } return l; })();
