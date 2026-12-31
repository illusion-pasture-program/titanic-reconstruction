// Where the twenty hand-worked watertight doors hang, and the room each needs. One
// source for the drawing, the runs, the tests and whoever leads a duct past one.
//
// Place and size of the opening: crew/runs/openings.json (British report, table of doors
// in bulkheads; class plates IV and V). On which face the gear stands and which way the
// plate goes, no plan shows. Seen for one: H1598 (Olympic, E, bulkhead K, starboard) has
// wedge lugs on the outboard jamb, the end of the rack by the inboard one, and a wall
// .17 m outboard of the opening, so that plate went inboard, on the FORWARD face. That is
// the rule for the others, inferred; `why` says where the room makes another choice.
//
// Axes of a door: x out of the bulkhead on the side of the gear, y to the right as one
// faces it, z up from the sill. `go` is the way the plate opens, as a sign of the ship's y.
import {plan, deckZ, above} from '../plan.mjs';
import {listOf} from '../networks.mjs';
import {tail} from '../props/_watertight-door-hand.mjs';

export const GEAR = {
  deep: .27,        // how far the works stand off the middle of the bulkhead
  shaft: [.185, .085], // the upright shaft: off the bulkhead, and outside the edge of the opening
  over: .15, foot: 0, // guides over the head: their bolts stand .11 over it in H1598; under the sill
  clear: .17,       // end of the guides, over one and a half breadths from the middle of the opening
  side: .12,        // the frame on the side where it shuts
  slot: .17,        // as deep as this a partition is cut where plate, racks and guides go through it
};
const FWD = 1, AFT = -1, STBD = -1, PORT = 1;
const HUNG = {
  'orlop-N': [FWD, PORT, 'inboard, as at K'],
  'F-N': [FWD, STBD, 'inboard, as at K'],
  'F-M': [FWD, STBD, 'inboard, as at K'],
  'F-J-stbd': [AFT, PORT, 'inboard; on the after face, for forward of it a partition stands .27 from the opening'],
  'F-J-port': [AFT, PORT, 'outboard, for inboard its key would stand in a partition of E; on the after face, for the shelves of the pantry stand forward of it'],
  'F-H-stbd': [AFT, PORT, 'inboard; on the after face, for a washstand of E-47 stands over the forward one'],
  'F-H-port': [AFT, STBD, 'inboard; on the after face, as its fellow to starboard'],
  'F-F-stbd': [FWD, PORT, 'inboard, as at K'],
  'F-F-port': [AFT, STBD, 'inboard; on the after face, for the lavatory begins .02 from the opening forward of it'],
  'F-D': [AFT, PORT, 'outboard, for inboard the bulkhead steps aft round the stair of the court; on the after face, for the linen store stands forward of it'],
  'F-C': [FWD, STBD, 'inboard, as at K; the shaft nearer the opening, for a partition of E stands beside its key', {out: .035}],
  'E-O': [FWD, STBD, 'inboard, as at K'],
  'E-N-stbd': [AFT, PORT, 'inboard; on the after face, for a bath stands forward of it. The shaft farther from the opening, for its key comes up behind a chair of the second-class saloon', {out: .135}],
  'E-N-port': [AFT, STBD, 'inboard; on the after face, as its fellow to starboard', {out: .135}],
  'E-M-stbd': [FWD, STBD, 'outboard, where the bulkhead is bare; inboard the cable trays pass'],
  'E-M-port': [FWD, STBD, 'inboard, as at K'],
  'E-L-stbd': [FWD, PORT, 'inboard, as at K'],
  'E-L-port': [FWD, PORT, 'outboard, where the bulkhead is bare; inboard the cable trays pass'],
  'E-K-stbd': [FWD, PORT, 'inboard, on the forward face: H1598, this door of Olympic'],
  'E-K-port': [FWD, STBD, 'inboard, as at K starboard'],
};

// The hole as the bulkhead has it, sill and head. The list once had both doors of F-F .457
// higher, and they hung over the deck: so the height comes from the steel.
export function holeAt(d, x, y) {
  const own = plan.bulkheads.filter(b => b.d === d && Math.abs(b.a[0] - x) < .02 && Math.abs(b.b[0] - x) < .02), lo = Math.min(...own.map(b => b.z0));
  const over = own.find(b => b.z0 > lo + 1.2 && Math.abs((b.a[1] + b.b[1]) / 2 - y) < .05); if (!over) throw new Error(`No opening in the bulkhead at ${d} ${x}, ${y}`);
  return {lo: Math.min(...own.filter(b => b.id === over.id && b !== over).map(b => b.z0)), hi: over.z0, y0: Math.min(over.a[1], over.b[1]), y1: Math.max(over.a[1], over.b[1])};
}

export const SITES = [...listOf('openings').values()].filter(e => e.what === 'hand door').map(e => {
  const id = e.id.slice(5), h = HUNG[id]; if (!h) throw new Error(`Hand door ${id} has no place in hand-doors-sites.mjs`);
  const [face, go, why, {out = GEAR.shaft[1]} = {}] = h, [x, y] = e.at, [w, tall] = e.size, d = id.split('-')[0], z = holeAt(d, x, y).lo;
  const shaft = [x + face * GEAR.shaft[0], y + go * (w / 2 + out)];
  return {id, out, d, x, y, z, w, h: tall, face, go, why, shaft, up: above(d), deck: deckZ(above(d), ...shaft), plate: d === 'E' ? 'steel' : 'cast', status: id === 'E-K-stbd' ? 'sister' : 'inferred'};
});

// The box spanner hangs in clips on the nearest wall that can be reached in a straight line
// from the deck plate, clear of the way its cross handle turns: inferred. The bulkhead itself
// is that wall where it goes on above. {at: the spanner, facing: the way the wall looks,
// arm: half the cross handle, as much as the wall beside the plate lets turn}.
const WALL = .05, PLATING = .03, HANG = .055, LONG = .25; // half a partition and half a bulkhead as cabins.mjs and hull.mjs draw them; spanner off the wall
export function keyOf(s) {
  const [X, Y] = s.shaft, D = s.deck, lines = [];
  for (const w of plan.houses[s.up]?.walls ?? []) lines.push({p: w.p, q: w.q, t: WALL, hole: !!w.opening});
  for (const b of plan.bulkheads) if (b.d === s.up && Math.abs(b.a[0] - b.b[0]) < .01 && b.z0 < D + .3 && b.h0 > D + 1.5) lines.push({p: b.a, q: b.b, t: PLATING});
  const near = lines.filter(l => Math.min(l.p[0], l.q[0]) < X + 5 && Math.max(l.p[0], l.q[0]) > X - 5), away = (l, x, y) => { const e = [l.q[0] - l.p[0], l.q[1] - l.p[1]], n = e[0] ** 2 + e[1] ** 2 || 1e-9, t = Math.max(0, Math.min(1, ((x - l.p[0]) * e[0] + (y - l.p[1]) * e[1]) / n)); return Math.hypot(l.p[0] + t * e[0] - x, l.p[1] + t * e[1] - y) - l.t; };
  const crosses = (l, a, b) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, l.p) * o(a, b, l.q) < 0 && o(l.p, l.q, a) * o(l.p, l.q, b) < 0; };
  const free = Math.min(...near.map(l => away(l, X, Y))), arm = Math.max(.05, Math.min(LONG, free - .012)); let best = null;
  for (const l of near) {
    const n = Math.hypot(l.q[0] - l.p[0], l.q[1] - l.p[1]); if (l.hole || n < .3) continue; const e = [(l.q[0] - l.p[0]) / n, (l.q[1] - l.p[1]) / n];
    for (let u = arm + .02; u <= n - arm - .02; u += .02) for (const k of [1, -1]) {
      const at = [l.p[0] + e[0] * u - e[1] * k * (l.t + HANG), l.p[1] + e[1] * u + e[0] * k * (l.t + HANG)], far = Math.hypot(at[0] - X, at[1] - Y);
      if (far < arm + .10 || best && far >= best.far - 1e-6 || near.some(o => o !== l && (crosses(o, at, [X, Y]) || away(o, ...at) < Math.min(arm + .01, .06)))) continue;
      best = {at, facing: Math.atan2(e[0] * k, -e[1] * k), far, arm};
    }
  }
  return best;
}

// What nothing else may enter, in the ship's metres [x0, y0, z0, x1, y1, z1].
const box = (a, b) => [...a.map((v, i) => Math.min(v, b[i])), ...a.map((v, i) => Math.max(v, b[i]))];
export const boxesOf = s => ({
  gear: box([s.x, s.y - s.go * (s.w / 2 + GEAR.side), s.z - GEAR.foot], [s.x + s.face * GEAR.deep, s.y + s.go * (1.5 * s.w + GEAR.clear + tail(s.out) - tail(GEAR.shaft[1])), s.z + s.h + GEAR.over]),
  shaft: box([s.shaft[0] - .06, s.shaft[1] - .06, s.z], [s.shaft[0] + .06, s.shaft[1] + .06, s.deck + .02]),
  key: box([s.shaft[0] - .30, s.shaft[1] - .30, s.deck], [s.shaft[0] + .30, s.shaft[1] + .30, s.deck + 1.1]), // on the deck above, where the key is turned
  way: box([s.x - .10, s.y - s.w / 2, s.z], [s.x + .10, s.y + s.w / 2, s.z + s.h]),
});
