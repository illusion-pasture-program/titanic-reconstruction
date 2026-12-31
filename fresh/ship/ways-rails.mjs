// White steel rails of the crew's stairs, after H1528 (Olympic, head of the stair beside the stores lift on
// D): posts with a ball under each bar, two bars, and the hand rail of the stair held by an eye on the post
// under its top ball, with a bolt through it. Sizes read with the camera fitted to that picture
// (crew/briefs/ways.md), +-10 per cent. In that view the hand rail runs at 50 degrees; our stair there has 49.5.
//   steel(r)                     is this flight one of them?
//   posts(s)                     the post as an object that is drawn once
//   wells(g, runs)               rails round the openings
//   flight(g, r, frame)          hand rails of one flight, in the frame of cabins.mjs
// Inferred: that comparable stairs of the crew had the same; foot and middle posts; brackets at walls. Which
// sides of an opening stood open is read from the walls round it (out/ways/wells.mjs).
import {place} from './core.mjs';
import {plan, deckZ} from './plan.mjs';
import {casingWalls} from './casings.mjs';

export const SIZE = {high: 1.12, low: .61, post: .019, thin: .0163, ball: .030, knob: .0275, rail: .0134, bar: .0105, eye: 1.057, out: .045};
export const HOW = {evidence: 'Harland & Wolff H1528, Olympic: the stair beside the stores lift on D', status: 'sister', ship: 'Olympic', note: 'Sizes by the camera of the picture, +-10 per cent. The same rail on the other stairs of the crew is inferred.'};
const WHITE = 'steelWhite', {high, low, post, ball, knob, rail, bar, eye, out} = SIZE;
// Sides of each opening that need a rail; the head of the stair and walls close by need none. Where the next
// flight up begins at the after or port end of an opening, that end stays free.
export const OPEN = {
  'fire-p': ['starb'], 'fire-s': ['port'],
  'stores-o': ['starb'], 'stores-g': ['starb', 'aft', 'port'], 'stores-e': ['starb', 'fore'], 'stores-d': ['starb', 'port'],
  'mail-o': ['port'], 'mail-f': ['port', 'fore'], 'court-side': ['port', 'fore'], office: ['starb', 'fore'], 'service-fwd': ['starb', 'aft'], 'service-s': [],
  'stewards-D': ['aft'], 'stewards-C': ['aft'], 'stewards-B': ['aft'], 'stewards-A': ['aft'], 'stewards-boat': ['aft', 'port'],
  'crew-forward-ED': ['aft'], 'crew-forward-DC': ['aft'], 'hospital-DC': [], 'pantry-ED': [],
  'ash-1': ['starb', 'fore'], 'ash-2': ['starb', 'fore'], 'ash-3': ['port', 'fore'], 'ash-4': ['port', 'aft'],
};
export const steel = r => r.id in OPEN;
const LONG = {'stores-d': {starb: 66.51}}; // here the rail begins at the front of the lift's shaft

const turned = (r, z, n = 7, cut = -1) => Array.from({length: n + 1}, (_, i) => { const a = Math.asin(cut), t = a + (Math.PI / 2 - a) * i / n; return [Math.max(0, r * Math.cos(t)), z + r * Math.sin(t)]; });
export function posts(s) {
  s.kind('ways/post', {label: 'Post of a stair rail', material: WHITE, ...HOW}, g => {
    const swell = Array.from({length: 7}, (_, i) => { const t = -.8 + 1.6 * i / 6; return [knob * Math.cos(t), low + knob * Math.sin(t)]; });
    g.mat(WHITE); g.turn([[.046, 0], [.046, .010], [.030, .014], [post, .030], [post, low - knob], ...swell, [post, low + knob], [post, high - ball * 1.2], ...turned(ball, high, 7, -.75)], 14);
  });
}

// How far it is from `p` along the unit vector `u` to the face of the next wall or casing of deck `d`, or null
// if none stands within `max`. What a rail is to be fixed to is asked here and never typed in: brackets of one
// length for all stairs ended in the air wherever the wall stood further off, or not at all (walk-2, 164, 165, 168).
const HALF = .049; // face of a partition from its line on the plan (cabins.mjs)
const kept = new Map(), plates = d => { if (!kept.has(d)) kept.set(d, casingWalls(d, {bare: true}).map(w => ({p: w.p, q: w.q, t: 0}))); return kept.get(d); };
export function faceNear(d, p, u, max = .45) {
  let best = null;
  for (const w of [...plan.houses[d]?.walls.map(w => ({p: w.p, q: w.q, t: HALF, door: w.opening?.type})) ?? [], ...plates(d)]) {
    const e = [w.q[0] - w.p[0], w.q[1] - w.p[1]], D = u[0] * e[1] - u[1] * e[0]; if (Math.abs(D) < 1e-6) continue;
    const v = [w.p[0] - p[0], w.p[1] - p[1]], s = (v[0] * e[1] - v[1] * e[0]) / D, k = (v[0] * u[1] - v[1] * u[0]) / D; if (k < -1e-3 || k > 1.001 || s < -.05 || s - w.t > max) continue;
    if (best === null || s - w.t < best.at) best = {at: s - w.t, door: w.door};
  }
  return best && !best.door ? best.at : null; // a door carries no bracket
}
const INTO = .035; // a bar goes on into the wall by this, and its palm lies on the face

// A rail between two places on a deck, posts at its ends unless a wall takes it (`wall`: [first, last]).
function run(g, d, p, q, wall = [false, false], skip = [false, false]) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.25)), at = (t, h) => { const x = p[0] + (q[0] - p[0]) * t; return [x, p[1] + (q[1] - p[1]) * t, deckZ(d, x) + .004 + h]; }, I = INTO / L, [t0, t1] = [wall[0] ? -I : 0, wall[1] ? 1 + I : 1];
  g.mat(WHITE); g.tube([at(t0, high), at(t1, high)], rail, 10); g.tube([at(t0, low), at(t1, low)], bar, 8);
  for (let i = 0; i <= n; i++) if (!(i === 0 && (wall[0] || skip[0])) && !(i === n && (wall[1] || skip[1]))) g.put('ways/post', ...at(i / n, 0), 0);
  // Palm of each bar on the wall, as at the shaft in H1528.
  for (const k of [0, 1]) if (wall[k]) for (const h of [high, low]) { const s = k ? -1 : 1, a = at(k - s * I, h); g.tube([a, at(k + s * .008 / L, h)], .030, 12, {caps: true}); }
}
export const wellOf = r => plan.cuts.find(c => c.deck === r.to && r.x > c.a && r.x < c.b && r.y > c.lo && r.y < c.hi);
// The rails round one opening as straight pieces: {side, p, q}, the long ones starting at the head of the stair.
export function pieces(r) {
  const c = wellOf(r), f = r.c.flights[0], along = Math.abs(f.finish[0] - f.start[0]) > Math.abs(f.finish[1] - f.start[1]) ? 0 : 1, up = f.finish[along] > f.start[along];
  const [A, B, Y0, Y1] = [c.a - out, c.b + out, c.lo - out, c.hi + out], head = along ? (up ? c.hi : c.lo) : up ? c.b : c.a, foot = along ? (up ? Y0 : Y1) : up ? A : B, open = OPEN[r.id];
  const long = along ? {aft: A, fore: B} : {starb: Y0, port: Y1}, cross = along ? (up ? 'starb' : 'port') : up ? 'aft' : 'fore', closed = open.includes(cross), res = [], pt = (s, t) => along ? [t, s] : [s, t];
  for (const k in long) if (open.includes(k)) { const stop = LONG[r.id]?.[k]; res.push({side: k, p: pt(head, long[k]), q: pt(stop ?? (closed ? foot : foot + (up ? out : -out)), long[k]), wall: [false, r.id === 'stores-d']}); }
  if (closed) { const [m, n] = Object.values(long), both = Object.keys(long).map(k => open.includes(k)); res.push({side: cross, p: pt(foot, both[0] ? m : m + out), q: pt(foot, both[1] ? n : n - out), wall: [!both[0], !both[1]], skip: both}); }
  // The end away from the stair goes on to a wall that stands close before it, instead of a post jammed
  // against that wall (walk-2, 169). An end that was meant for a wall and finds none keeps its post.
  for (const t of res) for (const k of [0, 1]) {
    if (t.skip?.[k] || !t.wall[k] && k === 0 && !t.skip) continue; // the head of the stair always has its post
    const [a, b] = k ? [t.p, t.q] : [t.q, t.p], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], from = [b[0] - u[0] * Math.min(.3, l * .5), b[1] - u[1] * Math.min(.3, l * .5)], h = faceNear(r.to, from, u, Math.min(.3, l * .5) + REACH);
    if (h !== null) { t[k ? 'q' : 'p'] = [from[0] + u[0] * h, from[1] + u[1] * h]; t.wall[k] = true; } else if (r.id !== 'stores-d') t.wall[k] = false; // there the front of the lift's shaft takes it (ways-lifts.mjs)
  }
  return res;
}
const REACH = .30;
// Everything that holds the hand rail of one flight on side k (1 to the left going up), in the frame of
// cabins.mjs: {y, foot, mid: [{x, wall}], head}. `wall` is the distance from the rail to the face, null for a
// stanchion on the string; `head` {post, edge} or {wall} or {string: true}.
export function holds(r, f, k) {
  const L = Math.hypot(f.finish[0] - f.start[0], f.finish[1] - f.start[1]), H = f.hi - f.lo, w = r.width / 2 - .03, u = [(f.finish[0] - f.start[0]) / L, (f.finish[1] - f.start[1]) / L], m = [-u[1] * k, u[0] * k], ladder = /^ash-/.test(r.id);
  const side = Math.abs(m[0]) > Math.abs(m[1]) ? (m[0] > 0 ? 'fore' : 'aft') : m[1] > 0 ? 'port' : 'starb', free = OPEN[r.id].includes(side), world = (x, v) => [f.start[0] + u[0] * x + m[0] * v, f.start[1] + u[1] * x + m[1] * v];
  // The deck beside which the rail runs at x: below the upper deck the walls of the lower one, above it those of the upper.
  const n = Math.max(2, Math.round(H / .2)), up = H / n, z = x => up + (H - up) / L * x + eye, deck = x => z(x) > H - .06 ? r.to : r.from, near = x => faceNear(deck(x), world(x, w), m, .45);
  const N = Math.max(2, Math.round(L / 1.1)), X = Array.from({length: N}, (_, i) => L * (i + .5) / N), walls = X.map(near);
  // Over the middle of the string, or further in where a wall stands so close that no hand would go between.
  const least = Math.min(9, ...walls.filter(v => v !== null)), v = r.close ? w + .03 : Math.min(w + .015, w + least - .055), rest = t => t === null ? null : t - (v - w);
  const mid = ladder ? [] : free ? (Math.hypot(L, H) > 2.6 ? [{x: L * .5, wall: null}] : []) : X.map((x, i) => ({x, wall: rest(walls[i])}));
  const well = pieces(r).find(t => t.side === side && !t.skip), top = faceNear(r.to, world(L, w), m, .45);
  let head; if (free && well) { const o = [well.p[0] - f.start[0], well.p[1] - f.start[1]]; head = {post: false, x: o[0] * u[0] + o[1] * u[1], edge: o[0] * m[0] + o[1] * m[1]}; }
  else if (ladder) head = {string: true}; else if (top !== null) head = {wall: rest(top)}; else head = {post: true, x: L, edge: Math.max(r.width / 2 + out, v + .045)};
  return {side, free, y: v, mid, head, L, H, up, w, n, world, z, deck};
}
export const wells = (g, runs) => { for (const r of runs) for (const t of pieces(r)) run(g, r.to, t.p, t.q, t.wall, t.skip); };

// Hand rails of a flight. In the frame of cabins.mjs: x along the run from the foot, y across, z from the lower
// deck; `up` the height of a riser, L and H the length and height, w half the clear breadth, turn its bearing.
const FOOT = -.085; // the foot post stands this far before the first riser, just clear of the string
export function flight(g, r, {L, H, up, w, f}) {
  const slope = (H - up) / L, z = x => up + slope * x + eye, ladder = /^ash-/.test(r.id); g.mat(WHITE);
  const knob_ = (x, y, R = knob * .8) => g.at(place(x, y, z(x)), () => g.turn(turned(R, 0, 8, -1), 12));
  // On the string, whose upper edge lies .07 over the line of the nosings: a collar and a thin post up to the rail.
  const onString = (x, y) => { const b = up + slope * x + .07 * Math.hypot(1, slope) - .006; g.tube([[x, y, b - .012], [x, y, z(x)]], SIZE.thin * .85, 10); g.tube([[x, y, b - .02], [x, y, b + .014]], .024, 10, {caps: true}); knob_(x, y); };
  for (const k of [-1, 1]) {
    const h = holds(r, f, k), y = k * h.y, thick = r.close ? .012 : rail, first = r.close ? 0 : FOOT, {head} = h;
    if (head.edge !== undefined) {
      // Bent over to the eye on the post, and the bolt with its nut. The post is that of the rail round the opening
      // (wells), or one of its own where no rail stands on that side and no wall is near.
      const zp = H + eye, X = head.x, edge = k * head.edge, b = edge - y;
      if (head.post) g.put('ways/post', X, edge, H + .004, 0);
      g.tube([[first, y, z(first)], [L - .20, y, z(L - .20)], [L - .11, y, z(L - .11) - .004], [X - .045, y + b * .2, zp - .020], [X - .012, y + b * .5, zp - .002], [X, edge, zp]], thick, 10);
      g.tube([[X, edge, zp - .021], [X, edge, zp + .021]], .027, 12, {caps: true}); g.tube([[X, edge, zp], [X, edge + k * .036, zp]], .011, 6, {caps: true});
    } else if (head.string) {
      // No wall stands close enough beside a step ladder: the rail ends on a stanchion at the head of the string.
      g.tube([[first, y, z(first)], [L - .03, y, z(L - .03)]], thick, 10);
    } else {
      // Along a wall: its upper end turns to it and ends in a palm on its face.
      const o = y + k * head.wall, R = Math.min(.05, head.wall * .6), e = L - .02; g.tube([[first, y, z(first)], [e - R - .03, y, z(e - R - .03)], [e - R * .3, y + k * R * .3, z(e) - .004], [e, y + k * R, z(e)], [e, o + k * INTO, z(e)]], thick, 10);
      g.tube([[e, o + k * INTO, z(e)], [e, o - k * .008, z(e)]], .030, 12, {caps: true});
    }
    for (const {x, wall} of h.mid) if (wall === null) onString(x, y); else {
      const o = y + k * wall; g.tube([[x, y, z(x) - thick * .5], [x, y, z(x) - .045], [x, y + k * .012, z(x) - .06], [x, o + k * INTO, z(x) - .066]], .008, 8); g.tube([[x, o + k * INTO, z(x) - .066], [x, o - k * .006, z(x) - .066]], .026, 10, {caps: true});
    }
    const free = head.edge !== undefined;
    // A step ladder carries its rails itself, on stanchions from the strings. Inferred.
    if (ladder) for (const x of [.03, L * .5, ...(free ? [] : [L - .03])]) { const foot = up + slope * x - .06; g.tube([[x, k * (w + .01), foot], [x, y, foot + .10], [x, y, z(x)]], thick, 8); g.at(place(x, y, z(x)), () => g.turn(turned(.022, 0, 8, -1), 10)); }
    // A post on the lower deck at the foot of the string; the rail ends in its ball.
    if (!r.close) { g.tube([[FOOT, y, 0], [FOOT, y, z(FOOT)]], SIZE.thin, 10); knob_(FOOT, y, ball); g.at(place(FOOT, y, 0), () => g.turn([[.040, 0], [.040, .009], [SIZE.thin, .014]], 12)); }
    else if (!ladder) onString(.05, y);
  }
}
