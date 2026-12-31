// The two spiral stairs of the firemen, from their passage under the boilers up to D: newel, steps, landing and rails as
// one structure. Before this the stair stood in rooms/machinery-passage.mjs and a guard of another make, with ball posts
// and two bars, was set round its openings by ways-rails.mjs (the owner's note 152: "I find it hard to believe that
// they'd have these as two separate structures and I don't think the Britannic supports it").
//
// The picture: wreck of Britannic, looking down on the head of the stair (titanic-references/found/firemens-spiral,
// pin-b.jpg, 958 x 598; a repost, whose caption alone names ship and stair). It shows
//   a newel in the middle with a ball on it, a little over the rail
//   a landing plate of about a quarter round, chequered, level with the deck
//   one rail round the well, on single straight bars from the edge of the deck, without a middle bar and without a casing
//   that rail turns in along the far edge of the landing to the newel, over four or five bars
//   from the near edge of the landing the rail of the steps goes on down, on a bar to each step
// Inferred: that Titanic's were the same; how it was made on G, F and E, where the stair goes on up; all sizes but the
// openings, which are those of the plans. There the rail round the well and those of the steps share a post at each side
// of the way out.
import {mix, place} from '../core.mjs';
import {deckZ, plan} from '../plan.mjs';
import {slab} from '../plate-work.mjs';
import {IRON, SPIRALS, spiralSteps} from './machinery-passage.mjs';

export const RAIL = {high: .95, tread: .90, rail: .016, bar: .0105, post: .015, ball: .058, out: .032, landing: 80, pitch: 19};
const PAINTED = 'steelWhite', RAD = Math.PI / 180, SMOOTH = 2.5; // degrees a piece of a bent rail: at 8 one saw every corner from 1 m
export const wells = () => plan.cuts.filter(c => /^engineer bow stairs/.test(c.name) && 'DEFG'.includes(c.deck));
// The rail round the well of each deck: degrees from forward to port on the port stair. `down`: where the rail of the
// steps from below ends on it, `up`: where that of the steps above begins, or the far edge of the landing at the head.
export function rounds() {
  const L = spiralSteps(), W = wells(), exits = L.filter(t => t.level);
  return exits.map((t, k) => { const next = L.find(o => o.i === t.i + 1), c = W.find(c => c.deck === t.level && c.lo > 0), head = !next, down = t.turn - (head ? .5 : 1.5) * t.by, up = head ? down + RAIL.landing : t.turn + 1.5 * next.by, sweep = 360 - (up - down), r = c.r + RAIL.out; return {deck: t.level, step: t, next, head, down, up, sweep, r, well: c.r, z: t.z, n: Math.round(sweep / RAIL.pitch), gap: 2 * r * Math.sin((up - down) / 2 * RAD)}; });
}
// Lines of the hand rail over the steps, flight by flight: [turn, radius, height].
export function flightRails() {
  const L = spiralSteps(), R = rounds(), S = SPIRALS, r = S.r - .025, over = turn => { const k = L.findIndex(t => t.turn >= turn); return k <= 0 ? L[0].z : mix(L[k - 1].z, L[k].z, (turn - L[k - 1].turn) / (L[k].turn - L[k - 1].turn)); }, out = [];
  let from = {turn: L[2].turn, r}; for (const q of R) {
    const a = from.turn, b = q.down, n = Math.ceil((b - a) / SMOOTH), near = 14; // over so many degrees it comes out to the post
    out.push({deck: q.deck, line: Array.from({length: n + 1}, (_, i) => { const t = a + (b - a) * i / n, e = Math.max(from.r > r ? 1 - (t - a) / near : 0, 1 - (b - t) / near, 0); return [t, mix(r, q.r, e * e * (3 - 2 * e)), over(t) + RAIL.tread]; })}); from = {turn: q.up, r: q.r};
  }
  return out;
}
export function drawSpiral(g, q) {
  const S = SPIRALS, L = spiralSteps(), top = L.at(-1).z, y = q * S.y, R = rounds(), F = flightRails(), at = (a, r, z) => [S.x + r * Math.cos(a * RAD), y + q * r * Math.sin(a * RAD), z], bar = (a, r, z0, z1, d = RAIL.bar) => g.tube([at(a, r, z0), at(a, r, z1)], d, 8);
  // The newel, from the floor to its ball.
  g.mat(PAINTED); g.at(place(S.x, y, 0), () => { const p = S.post * .82, h = top + RAIL.high + .05, b = RAIL.ball, lv = []; for (let z = S.foot + .06; z < h - .05; z += 1.2) lv.push([p, z]); g.turn([[S.post * 2.1, S.foot], [S.post * 2.1, S.foot + .02], [S.post * 1.2, S.foot + .05], ...lv, [p, h], [p * 1.25, h + .006], [p * 1.25, h + .018], [p * .7, h + .026], ...Array.from({length: 9}, (_, i) => { const t = -.95 + (Math.PI / 2 + .95) * i / 8; return [Math.max(0, b * Math.cos(t)), h + .026 + b * .8 + b * Math.sin(t)]; })], 16); });
  for (const t of L) g.at(place(S.x, y, t.z, q * t.turn * RAD), () => {
    // The last is the landing: wider, out to the edge of the deck, and lying on it.
    const head = t === L.at(-1), half = t.by / 2, a0 = -half - (head ? 0 : 1.5), a1 = head ? -half + RAIL.landing : half, n = head ? 14 : 4, lift = head ? .012 : 0, arc = r => Array.from({length: n + 1}, (_, k) => { const a = (a0 + (a1 - a0) * k / n) * RAD; return [r * Math.cos(a), r * Math.sin(a) * q]; }), O = arc(head ? R.at(-1).well + .014 : S.r), I = arc(S.post * .9).reverse(), ring = q > 0 ? [...O, ...I] : [...O, ...I].reverse(), T = .026;
    g.mat('machCheckDark'); g.fill(ring, ([x, y]) => [x, y, lift], {step: .4}); g.mat(IRON); g.fill(ring, ([x, y]) => [x, y, lift - T], {step: .4, flip: true}); g.loft([ring.map(p => [...p, lift - T]), ring.map(p => [...p, lift])], {closeU: true, creaseCol: ring.map((_, k) => k)});
    g.turn([[S.post, -t.rise + .004], [S.post * 1.15, -t.rise + .02], [S.post * 1.15, -.012], [S.post, .002]], 12);
    // A web under the edge of each step; the landing has one under both edges.
    for (const e of head ? [a0 + 2, a1 - 2] : [a0 + 3.5]) { const a = e * RAD * q, c = Math.cos(a), w = Math.sin(a); slab(g, [S.post * c + .005 * w, S.post * w - .005 * c, -T - .045 + lift], [(S.r - .04 - S.post) * c, (S.r - .04 - S.post) * w, 0], [-.01 * w, .01 * c, 0], [0, 0, .045], {step: .3}); }
  });
  g.mat(PAINTED);
  // A bar on each step that has a rail over it. A step by a way out has none.
  for (const f of F) { const [a, b] = [f.line[0][0], f.line.at(-1)[0]]; g.tube(f.line.map(([t, r, z]) => at(t, r, z)), RAIL.rail, 10, {caps: true}); for (const t of L) if (t.turn > a - .01 && t.turn < b - 8) { const p = f.line.reduce((m, o) => Math.abs(o[0] - t.turn) < Math.abs(m[0] - t.turn) ? o : m); if (p[1] < S.r) bar(t.turn, p[1], t.z - .02, p[2]); } }
  for (const o of R) {
    const m = Math.ceil(o.sweep / SMOOTH), line = Array.from({length: m + 1}, (_, i) => o.up + o.sweep * i / m), Z = o.z + RAIL.high, first = F.find(f => Math.abs(f.line[0][0] - o.up) < .01), last = F.find(f => Math.abs(f.line.at(-1)[0] - o.down) < .01);
    // Round the well, and at the head on along the edge of the landing to the newel: one length of rail.
    g.tube([...(o.head ? [at(o.up, S.post * .6, Z), at(o.up, o.r - .05, Z), at(o.up + .8, o.r - .012, Z)] : []), ...line.slice(o.head ? 1 : 0).map(t => at(t, o.r, Z))], RAIL.rail, 10, {caps: true});
    for (let i = 0; i <= o.n; i++) { const t = o.up + o.sweep * i / o.n, end = i === 0 || i === o.n, z1 = i === 0 && first ? Math.max(Z, first.line[0][2]) : i === o.n && last ? Math.max(Z, last.line.at(-1)[2]) : Z; bar(t, o.r, o.z - .06, z1, end ? RAIL.post : RAIL.bar); if (end) g.tube([at(t, o.r, z1 - .004), at(t, o.r, z1 + RAIL.rail)], RAIL.post + .004, 10, {caps: true}); }
    if (o.head) for (const k of [.24, .43, .62, .81]) bar(o.up - 1, o.r * k, o.z, Z);
    // The edge of the deck: a flat ring with its bars on it, and its lip turned down into the opening.
    const ring = (r, h) => Array.from({length: 120}, (_, i) => { const p = at(q * i * 3, r, 0); return [p[0], p[1], deckZ(o.deck, p[0]) + .004 + h]; }); g.loft([ring(o.well + .060, -.004), ring(o.well + .060, .006), ring(o.well - .004, .006), ring(o.well - .004, -.11)], {closeU: true, creaseRow: [1, 2]});
  }
}
export function spirals(s, evidence) {
  s.part({id: 'machinery-spirals', name: 'Spiral stairs of the firemen', parent: 'machinery-firemen', material: PAINTED, ship: 'Britannic', status: 'sister', evidence: `Wreck of Britannic, photograph of the head of the stair (a repost; its caption names ship and stair). Openings of G, F, E and D, foot and course: ${evidence}`,
    note: `Tank top to D, ${spiralSteps().length} steps. Centre and width of the openings measured on Titanic's plans. One structure of newel, steps, landing and rail after the picture; number of steps, hand, sizes and the ways out on G, F and E inferred`}, g => { for (const q of [1, -1]) drawSpiral(g, q); });
}
