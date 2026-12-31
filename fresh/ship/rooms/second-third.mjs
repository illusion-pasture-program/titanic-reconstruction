// Third-class rooms by two photographs of Olympic, each with its camera solved:
//   RMG 20506  dining saloon on F, forward, to starboard, looking forward
//   RMG 20507  smoking room on C, looking aft
// and Fig. 119 of The Shipbuilder 1911 for the general room beside the latter.
//
// Every measure below was read with those cameras; heights are over the floor of the room.
// In 20506 the posts, on numbered frames, hold the camera to about 1 px, in 20507 to 3.
// `v` is the distance from the middle line, so that one drawing serves both sides.
import {readFileSync} from 'node:fs';
import {above, roomOf} from '../plan.mjs';
import {lineOf, entryOf} from '../networks.mjs';
import {between, beamAt, facing, sectionUnder, linesUnder} from '../steel.mjs';
import {steelUnder, overPlate} from '../lay.mjs';
import {items} from '../structure/list.mjs';
import {proudStrakes} from '../structure/under.mjs';
import {FONT, measure} from '../props/_engine-letters.mjs';
import {paper} from '../props/_papers.mjs';
import * as kit from '../bare-kit.mjs';
import {sheet} from '../sheets.mjs';
import {place, mix, range, OLY, fig, wallFrame, gaps, run, pan, spans, sweep, pilaster, tall, hoop, fluted} from './second-parts.mjs';
import {rail, slab, rr, clothOn} from './second-seats.mjs';
import {sideAt, POSTS} from '../third-class.mjs';
import {hang} from '../pictures.mjs';

const TAU = Math.PI * 2, WOOD = 'store/teak-dark', TEAK = 'store/teak-worn' /* chairs, benches and tables */, IRON = 'store/iron-japanned', WHITE = 'secondWhite';
const DINING = {evidence: 'RMG 20506, third-class dining saloon', ...OLY}, SMOKE = {evidence: 'RMG 20507, third-class smoking room', ...OLY};
const lathe = (g, x, y, p, n = 12) => g.at(place(x, y, 0), () => g.turn(p, n));
// Both sides of the ship from one drawing in x, v, z.
export const sides = (g, draw) => { for (const s of [1, -1]) g.at(place(0, 0, 0, 0, {mirror: s < 0}), () => draw(s)); };
// A flat bar bent in its own plane, x and z: `w` across, `t` thick.
function strap(g, path, y, w, t) {
  const n = path.length, rows = path.map(([x, z], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = [-(b[1] - a[1]) / l * t / 2, (b[0] - a[0]) / l * t / 2]; return [[x - k[0], y - w / 2, z - k[1]], [x + k[0], y - w / 2, z + k[1]], [x + k[0], y + w / 2, z + k[1]], [x - k[0], y + w / 2, z - k[1]]]; });
  g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true});
  for (const [r, f] of [[rows[0], false], [rows[n - 1], true]]) g.loft([[r[0], r[1]], [r[3], r[2]]], {flip: f});
}

// --- steel overhead ------------------------------------------------------------
// The beams of a room, by the skeleton's own rule for deck and place (steel.mjs): 9 in under
// the poop, as RMG 20507 shows. Under E an angle bar lies along the back of each channel
// where it meets the deck, riveted at .15 (20506). Under B there is none: what was drawn as
// one is the upper flange of the channel itself, riveted to the deck at .10 (20507, 20508).
export const beamsOver = id => above(roomOf(id).d) === 'B' ? {S: sectionUnder('B', roomOf(id).mid[0]), back: 0, pitch: 'second/rivets10'} : {S: sectionUnder(above(roomOf(id).d)), back: .135, pitch: 'second/rivets15'};
export function overhead(g, id) {
  const r = roomOf(id), {S, back, pitch} = beamsOver(id), up = above(r.d), t = .010; g.mat(WHITE);
  for (const {x} of between(r.box[0] + .1, r.box[2] - .08)) {
    const z = r.floor(x) + r.height - .004, k = back ? -facing(x, up) : facing(x, up), X = (a, b) => [Math.min(x + k * a, x + k * b), Math.max(x + k * a, x + k * b)];
    for (const [a, b] of spans(id, 'x', x)) {
      beamAt(g, x, [a, b], z, S); const [p, q] = X(0, t), [u, v] = X(t, .09);
      if (back) { g.box([p, a, z - back], [q, b, z], {skip: '+z', step: 1.4}); g.box([u, a, z - t], [v, b, z], {skip: '+z', step: 1.4}); }
      // Rivets in the leg on the deck, heads down. The first beam of 20506 shows none.
      if (!(id === 'f-third-dining-forward' && Math.abs(x - 133.5) < .2)) for (let y = a + .5; y < b - .45; y += .9) g.put(pitch, x + k * .055, y, z - t, 0);
    }
  }
}
// The deck plating seen from below, under B aft: the strakes of the list that lie on the beams
// stand their thickness below those that lie over them, with a row of heads .035 inside each bare
// edge, .075 apart (20508: .02 and .04 inside; 20507 the same). Read there also: single bolts of
// the planking through the plate, .15 to .3 before a beam; not drawn.
export function lapped(g, id) {
  const r = roomOf(id), t = .0102, z = x => r.floor(x) + r.height - .004, F = [r.box[0], ...between(r.box[0] + .1, r.box[2] - .08).map(f => f.x), r.box[2]], fl = beamsOver(id).S.flange;
  for (let i = 1; i < F.length; i++) {
    const a = F[i - 1] + (i > 1 ? fl : .02), b = F[i] - .002, m = (a + b) / 2; if (b - a < .2) continue;
    for (const S of proudStrakes(items(), above(r.d), m)) for (const [p, q] of spans(id, 'x', m)) {
      const y0 = Math.max(p, S.y0), y1 = Math.min(q, S.y1); if (y1 - y0 < .1) continue;
      g.mat(WHITE); const at = (x, y, d) => [x, y, z(x) - d]; g.at({X: [1, 0, (z(b) - z(a)) / (b - a)], Y: [0, 1, 0], Z: [0, 0, 1], o: at(a, 0, 0), flip: false}, () => g.box([0, y0, -t], [b - a, y1, 0], {skip: '+z', step: .5}));
      if (b - a > .55) for (const y of S.edges) { const v = y + (y > (S.y0 + S.y1) / 2 ? -.035 : .035); if (v > y0 + .02 && v < y1 - .02) g.put('second/lapRivets', m, v, z(m) - t, 0); }
    }
  }
}
// The maker's words in the web of each beam, half way up it, on the face the flanges look from. Read at 128A,
// y 9.0 to 9.4 in 20507, and seen in two webs of 20508; most beams have them, some upside
// down. Where on the other beams: inferred, every beam once, a step to the side each time.
export function makersWords(g, id) {
  const r = roomOf(id), {S} = beamsOver(id);
  between(r.box[0] + .1, r.box[2] - .08).forEach(({x}, i) => { for (const [a, b] of spans(id, 'x', x)) { const y = a + .6 + ((i * 1.37 + 1.1) % Math.max(.1, b - a - 1.2)); if (b - a > 1.8) word(g, x + S.thick, y, r.floor(x) + r.height - .004 - S.deep / 2, i % 3 === 2 ? -1 : 1); } });
}
// DALZELL STEEL, letters .024 high, with a mark like a crown between: a stand-in. Drawn in the
// room and not set down, or it takes another light than the web it stands on.
function word(g, x, y, z, k) {
  g.mat(WHITE); const at = (u, v) => [y + k * u, z + k * v]; raised(g, 'DALZELL', .024, at, -.115, x); raised(g, 'STEEL', .024, at, .13, x);
  for (const [a, b, c, d] of [[-.014, -.010, .014, -.010], [-.014, -.010, -.016, .012], [-.005, -.010, -.005, .014], [.005, -.010, .005, .014], [.014, -.010, .016, .012]]) stroke(g, [[a, b], [c, d]], .0018, at, x, [.020, 0]);
}
export const girdersOver = id => { const r = roomOf(id); return linesUnder(above(r.d), r.box[0] + .5, r.box[2] - .5); };
// The girder under the beams with all that joins it to them, from the steel list and the kit
// (bare-kit.mjs): a tee, table up; a lug to each beam; a plate over it in each bay. RMG 20506,
// H1550 and RMG 20508 agree. It was drawn as a channel .178 deep before.
// How much lower a room draws the steel under its deck than the list has it: board #2472.
export const dropOf = id => { const r = roomOf(id), x = r.mid?.[0] ?? (r.box[0] + r.box[2]) / 2, b = steelUnder(above(r.d)).beams.reduce((p, q) => Math.abs(q.x - x) < Math.abs(p.x - x) ? q : p); return b.head - (r.floor(b.x) + r.height - .004); };
export function girders(g, id) {
  const r = roomOf(id), {S} = beamsOver(id), G = steelUnder(above(r.d)).girders, z = x => r.floor(x) + r.height - .004 - S.deep; g.mat(WHITE);
  for (const y of girdersOver(id)) for (const [a, b] of spans(id, 'y', y)) {
    const m = G.find(q => Math.abs(q.y - y) < .02 && q.a < b && q.b > a), half = m.half, deep = m.top(a) - m.foot(a), F = between(a + .02, b - .02).map(f => f.x);
    kit.tee(g, {y, line: [a, ...F, b].map(x => [x, z(x)]), half, deep});
    for (const [i, x] of F.entries()) {
      const k = facing(x, above(r.d)); kit.lug(g, {x, y, foot: z(x), look: -k, half});
      if (F[i + 1]) { const p = overPlate({x, foot: z(x), head: z(x) + S.deep}, {x: F[i + 1], foot: z(F[i + 1]), head: z(F[i + 1]) + S.deep}); kit.standing(g, {y, a: p.a + (k > 0 ? S.thick : 0), b: p.b, z0: p.z0, z1: p.z1}); }
    }
  }
}
// The smoking room's girder, cased in oak and wholly under the beams, with the web between
// the beams boxed in white and a small moulding along the deck.
export const CASING = {deep: .15, half: .10};
export function casedGirder(g, id, wood) {
  const r = roomOf(id), {S} = beamsOver(id), {deep: D, half: w} = CASING, top = x => r.floor(x) + r.height - .004;
  // Two fillets, a bold half round, a hollow, a flat band and a small bead, as in 20507.
  const side = [[w + .026, 0], [w + .026, -.007], [w + .018, -.009], [w + .018, -.016], [w + .010, -.018], ...range(Math.PI / 2, -Math.PI / 2, 8).map(q => [w + .010 + .026 * Math.cos(q), -.045 + .026 * Math.sin(q)]), [w + .010, -.076], [w + .003, -.084], [w, -.094], [w, -D + .026], [w + .008, -D + .024], [w + .012, -D + .016], [w + .008, -D + .008], [w + .003, -D]];
  for (const y of girdersOver(id)) for (const [a, b] of spans(id, 'y', y)) {
    g.mat(wood); sweep(g, [...side.map(([o, u]) => [-o, u]), ...[...side].reverse()], [a, y, top(a) - S.deep], [b, y, top(b) - S.deep], 1.2);
    g.mat(WHITE); const xs = [a, ...between(a, b).map(f => f.x), b];
    xs.slice(1).forEach((x1, i) => { const x0 = xs[i] + .001, f = x => top(x); if (x1 - x0 < .12) return; for (const e of [-1, 1]) sweep(g, [[.075, -S.deep], [.075, -.052], [.085, -.048], [.092, -.034], [.112, -.014], [.116, 0]], ...(e < 0 ? [[x0, y, f(x0)], [x1, y, f(x1)]] : [[x1, y, f(x1)], [x0, y, f(x0)]]), 1); });
  }
}

// --- the dining saloon -----------------------------------------------------------
// The corner of the fan casing is one bent plate, radius .50, from a seam in the after wall.
export const CORNER = {x: 137.832, v: 6.317, r: .50};
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .03;
// The two walls of the lining that meet there give way to the bend.
export function roundCorner(all) {
  const at = s => [CORNER.x, s * CORNER.v], cut = W => {
    const [p, q] = [W.p, W.q].map((c, i) => { const s = Math.sign(c[1]); return near(c, at(s)) ? c.map((v, k) => v + (i ? -1 : 1) * W.e[k] * CORNER.r) : c; });
    if (p === W.p && q === W.q) return W;
    const lead = p === W.p ? 0 : CORNER.r, z = u => W.z0 + u * W.frame.X[2], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return wallFrame(p, q, z(lead), z(lead + L), W.h, {i: W.i, id: W.id, d: W.d, e: W.e, shell: W.shell, bent: true, holes: W.holes.map(o => ({...o, a: o.a - lead, b: o.b - lead}))});
  };
  return all.map(cut);
}
export function cornerPlate(g, id, floorMat) {
  const r = roomOf(id), {x, v, r: R} = CORNER, h = r.height - .004, bend = range(Math.PI, Math.PI / 2, 12).map(a => [x + R + R * Math.cos(a), v - R + R * Math.sin(a)]);
  sides(g, () => {
    g.mat(WHITE); g.loft(range(0, 1, 5).map(t => bend.map(([a, b]) => [a, b, r.floor(a) + t * h])), {flip: true});
    g.loft([[.02, 0], [.02, .13], [0, .15]].map(([o, z]) => bend.map(([a, b]) => { const k = 1 + o / R; return [x + R + (a - x - R) * k, v - R + (b - v + R) * k, r.floor(a) + z]; })), {flip: true, creaseRow: [1]});
    const ring = [[x, v], ...bend]; g.mat(floorMat); g.fill(ring, ([a, b]) => [a, b, r.floor(a) + .0035], {step: .5, flip: true}); g.mat(WHITE); g.fill(ring, ([a, b]) => [a, b, r.floor(a) + h - .0005], {step: .5});
  });
}
const air = JSON.parse(readFileSync(new URL('../../crew/runs/ventilation.json', import.meta.url))).groups.flatMap(g => g.entries ?? []).find(e => e.id === 'air/duct/third-saloon-forward');
// Air trunk: a flat box of plate from the flange on the fan casing, with a half-round end
// and a round mouth under it. Drawn only as a run of crew/runs/ventilation.json, on its
// line: until the network has it, there is none (owner's order, 23 December).
export const hasAir = !!air;
export function airTrunk(g, id) {
  const r = roomOf(id), [[X, va, zm], [, vb]] = air.path, [B, D] = air.size, f = r.floor(X), z0 = zm - D / 2, z1 = z0 + D, R = B / 2, a = X - R, b = X + R, c = vb - R, W = Math.abs(va);
  const ring = [[a, W], [b, W], ...range(0, Math.PI, 16).map(q => [X + R * Math.cos(q), c + R * Math.sin(q)])], M = air.mouth;
  sides(g, () => {
    g.mat(WHITE); g.loft([z0, z0 + .012, z1 - .012, z1].map((z, i) => ring.map(([x, v]) => { const k = i % 3 ? 0 : .010, n = Math.hypot(x - X, Math.max(0, v - c)) || 1; return [x - (x - X) / n * k, v - (v > c ? (v - c) / n * k : 0), z]; })), {closeU: true, creaseCol: [0, 1, 2, ring.length - 1]});
    g.fill(ring, ([x, v]) => [x, v, z0], {flip: true, step: .5}); g.fill(ring, ([x, v]) => [x, v, z1], {step: .5});
    // Flange on the casing with its bolts; the joint of the two lengths.
    // An angle bar bent round the box, narrow, its leg on the wall held by small bolts.
    const e0 = .045, leg = (p, q) => g.box([p[0], W, p[1]], [q[0], W + .010, q[1]], {step: 1}); leg([a - e0, z0 - e0], [b + e0, z0]); leg([a - e0, z1], [b + e0, z1 + e0]); leg([a - e0, z0], [a, z1]); leg([b, z0], [b + e0, z1]);
    for (const x of range(a - .02, b + .02, 6)) for (const z of [z0 - .022, z1 + .022]) kit.rivet(g, [x, W + .010, z], [0, 1, 0], .010, 6);
    for (const e of [0, 1]) g.box(e ? [a - .004, 5.88, z0 + .004] : [a, 5.88, z0 - .004], e ? [a, 5.92, z1 - .004] : [b, 5.92, z0], {});
    // Rivets along its upper and lower edges, every 17 dots of the print: .10.
    for (const z of [z0 + .018, z1 - .018]) { for (let v = W + .10; v < c; v += .10) kit.rivet(g, [a, v, z], [-1, 0, 0], .008, 5); for (const q of range(Math.PI, Math.PI / 2, 5).slice(1)) kit.rivet(g, [X + R * Math.cos(q), c + R * Math.sin(q), z], [Math.cos(q), Math.sin(q), 0], .008, 5); }
    // Hung from the beam before it: a flat bar down its face, and two stays from its top.
    const head = f + r.height - .10; g.box([a - .012, 6.013, z0], [a, 6.08, head], {step: 1}); g.box([a - .012, 6.013, head - .012], [a + .14, 6.08, head], {});
    // The stays are short and flat, .5 apart: 20506 at u 460-480 and 548-565.
    for (const v of [5.90, 6.41]) g.loft([[a + .05, v + .14, z1], [a + .09, v, f + r.height - .26]].map(([x, y, z]) => [[x - .004, y - .018, z], [x + .004, y - .018, z], [x + .004, y + .018, z], [x - .004, y + .018, z]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
    // The mouth.
    lathe(g, X, M.v, [[M.to / 2, z0 - M.drop], [M.to / 2 + .006, z0 - M.drop + .012], [M.from / 2, z0 - .012], [M.from / 2 + .02, z0]], 20);
    g.mat('store/void'); g.fill(range(0, TAU, 20).slice(0, -1).map(q => [X + M.to / 2 * Math.cos(q), M.v + M.to / 2 * Math.sin(q)]), ([x, v]) => [x, v, z0 - M.drop + .001], {flip: true, step: 1});
  });
}
// What else 20506 shows under E to starboard, on the lines of the ship's networks: the
// lagged waste of the baths above, the feeder of the fans, and a switch wired from behind.
export const SEEN = {pipe: ['waste/add.E.bath-11', 'waste/E.e-bath-gentlemen-1.bath-1', 'waste/add.E.wc-8', 'waste/E.e-bath-gentlemen-2.bath-1'], cable: ['el/feeder/cable/stoke-fans-3'], switch: ['el/switch/fan-room-3']};
// The part of a run that is within the room.
// `drop`: a run laid over the girders has the heights of the steel list; where a room draws
// that steel lower the run goes with it, or the two part. Next to nothing since #2497.
function within(id, run, drop = 0) {
  const r = roomOf(id), top = p => r.floor(p[0]) + r.height, L = lineOf(run).line.map(p => [p[0], p[1], p[2] - drop]), inn = p => p[2] <= top(p) + 1e-6 && p[1] < -3.72, out = [];
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1], b = L[i], n = Math.max(1, Math.ceil(Math.hypot(...a.map((v, k) => b[k] - v)) / .02)), at = k => a.map((v, q) => v + (b[q] - v) * k / n); let was = null;
    for (let k = 0; k <= n; k++) { const p = at(k), yes = inn(p); if (yes && (was === false || !out.length)) out.push(p); if (!yes && was) out.push(at(k - 1)); was = yes; }
    if (was) out.push(b);
  }
  return out.filter((p, i) => !i || Math.hypot(...p.map((v, k) => v - out[i - 1][k])) > .004);
}
export function lagged(g, id) {
  // Rough painted canvas, quite dull, and a second pipe outboard of the girder at x 137.3,
  // seen from y -9.6 to -11.5: 20506, findings 29 and #2473.
  const r = roomOf(id); g.mat('store/canvas-painted');
  for (const run of SEEN.pipe) { const R = lineOf(run).sec.d / 2, L = within(id, run, dropOf(id)); if (L.length > 1) g.tube(L, R, R > .035 ? 16 : 10, {caps: true}); }
  g.mat(WHITE);
  // The drop at x 137.4, out of the camera's sight, has its flange under the deck. The one at
  // x 135.0 has none: the print shows that place and no fitting there.
  { const L = within(id, SEEN.pipe[3], dropOf(id)); if (L.length > 1) kit.passing(g, [[[L[0][0], L[0][1], r.floor(L[0][0]) + r.height - .001], lineOf(SEEN.pipe[3]).sec.d / 2]], [0, 0, -1]); }
  // Two flat bars from the deck go round it, and one collar covers a joint of the lagging.
  // Places of straps and collar read at x 135.0, the middle of the pipe in the print.
  const L = within(id, SEEN.pipe[0], dropOf(id)), R = lineOf(SEEN.pipe[0]).sec.d / 2, on = y => { const i = Math.max(1, L.findIndex(p => p[1] <= y)), [a, b] = [L[i - 1], L[i]], t = (y - a[1]) / (b[1] - a[1] || 1); return a.map((v, k) => v + (b[k] - v) * t); };
  for (const y of [-5.37, -8.04]) { const p = on(y); kit.strap(g, {at: p, r: R, up: r.floor(p[0]) + r.height - .004}); }
  kit.coupling(g, {at: on(-7.14), r: R, along: [0, 1, 0]});
}
export function fanCables(g, id) {
  const L = within(id, SEEN.cable[0]), d = .0134; g.mat('store/rubber-black');
  // Lead and return, side by side.
  for (const s of [-1, 1]) g.tube(L.map((p, i) => [p[0] + s * d, p[1], p[2]]), d, 7, {caps: true});
}
export function fanSwitch(g) {
  // An oblong block painted as the wall, with a small dark lever: 20506, finding 41.
  const [x, , z] = entryOf(SEEN.switch[0]).at;
  g.at(place(x, -3.721, z, -Math.PI / 2), () => { g.mat(WHITE); g.box([0, -.036, -.058], [.034, .036, .058], {bevel: .004, skip: '-x'}); g.mat('store/brass-dull'); g.box([.034, -.005, -.006], [.056, .005, .010], {bevel: .002}); });
}
// A riveted strap fore and aft on the deck plating from the bulkhead to 5F.
export function deckStrap(g, id) {
  const r = roomOf(id), h = r.height, up = (x, z) => r.floor(x) + z;
  sides(g, () => {
    // The strap .075 broad, rivets .07 apart; outboard of it a square bar, .075 by .084, that
    // ends on 5F, with rivets beside it; inboard one more row, at 5.4. All measured on 20506.
    g.mat(WHITE); const [x0, x1] = [r.box[0] + .04, 133.49]; g.at({X: [1, 0, (r.floor(x1) - r.floor(x0)) / (x1 - x0)], Y: [0, 1, 0], Z: [0, 0, 1], o: [x0, 0, up(x0, h)], flip: false}, () => { g.box([0, 6.70, -.018], [x1 - x0, 6.775, -.004], {skip: '+z', step: .8}); g.box([0, 8.13, -.088], [x1 - x0, 8.205, -.004], {skip: '+z', step: .8}); });
    for (const [v, down, pitch] of [[6.738, .018, .07], [8.27, .004, .09], [5.4, .004, .09]]) for (let x = x1 - .06; x > x0 + .04; x -= pitch) if (between(x - .11, x + .11).every(f => x < f.x - .02 || x > f.x + .10)) kit.rivet(g, [x, v, up(x, h - down)], [0, 0, -1], .013, 6);
  });
}

// A framed print, face along n. `name` is that of the picture in pictures.mjs.
export function picture(g, [x, y, z], [a, b], w, h, name, {rim = .045, wood = 'store/teak-worn'} = {}) { // frames near black in 20506 and 20507
  g.at(place(x, y, z, Math.atan2(b, a)), () => {
    const W = w / 2 - rim, H = h / 2 - rim; hang(g, name, [.012, -W, -H], [0, 2 * W, 0], [0, 0, 2 * H]);
    g.mat(wood); const k = rim / .034; g.mould([[0, 0], [0, .024], [.012, .030], [.030, .024], [.034, 0]].map(([p, o]) => [p * k, o]).reverse(), [[0, -W, -H], [0, W, -H], [0, W, H], [0, -W, H]], {closed: true, up: [1, 0, 0]});
  });
}
// A printed notice behind glass, face forward, its middle at [x, y, z]. What it said cannot be read in
// the picture; the words set here are put together by us, props/_papers.mjs, `second`.
export function notice(g, [x, y, z], w, h) {
  if (!g.props) return; const d = paper('second'), F = .03; if (Math.abs(d.w / 1000 + 2 * F - w) > .002 || Math.abs(d.h / 1000 + 2 * F - h) > .002) throw Error('the notice does not fit its frame');
  g.put('prop/paper-print', x, y, z - d.h / 2000, 0, {with: {doc: 'second', frame: F, wood: WOOD, pins: false}});
}
// Round light in the front of the poop, on a plain wall: the corners of the hole filled, and a ring.
export function portRing(g, o, mat) {
  const c = (o.a + o.b) / 2, m = (o.lo + o.hi) / 2, r = (o.b - o.a) / 2; g.mat(mat);
  sheet(g, [[o.a, o.lo], [o.b, o.lo], [o.b, o.hi], [o.a, o.hi]], {holes: [range(0, 2 * Math.PI, 24).slice(0, -1).map(t => [c + (r - .004) * Math.cos(t), m + (r - .004) * Math.sin(t)])], lift: ([x, z]) => [x, 0, z], normal: () => [0, 1, 0], flip: true});
  hoop(g, c, m, [[r - .004, -.05], [r - .004, .012], [r + .03, .012], [r + .035, 0]]);
}
// A dark board round a light whose head is an arch in a square frame, Fig. 119.
export function archBoard(g, o, mat, y = .014, rim = .075) {
  const a = o.a - .035, b = o.b + .035, lo = o.lo - .035, hi = o.hi + .035, x0 = o.a + rim - .035, x1 = o.b - rim + .035, z0 = o.lo + rim - .035, m = (a + b) / 2, R = (x1 - x0) / 2, top = hi - rim, rise = R * .62, bend = range(0, Math.PI, 14).map(q => [m + R * Math.cos(q), top - rise + rise * Math.sin(q)]);
  const on = ([x, z]) => [x, y, z], put = (ring, uv) => g.fill(ring, on, {step: .6, flip: true, uv}), level = ([x, z]) => [z, x]; g.mat(mat); // sill and head have their grain level, the sides upright
  put([[a, lo], [b, lo], [b, z0], [a, z0]], level); put([[a, z0], [x0, z0], [x0, top - rise], [a, top - rise]]); put([[x1, z0], [b, z0], [b, top - rise], [x1, top - rise]]);
  put([[b, top - rise], [b, hi], [m, hi], ...bend.slice(0, 8).reverse()], level); put([[a, top - rise], ...bend.slice(7).reverse(), [m, hi], [a, hi]], level);
  const inner = [[x0, z0], [x1, z0], ...bend]; g.loft([inner.map(([x, z]) => [x, y, z]), inner.map(([x, z]) => [x, y - .022, z])], {closeU: true, creaseCol: [0, 1, 2, inner.length - 1], flip: true});
  g.loft([[[a, lo], [b, lo], [b, hi], [a, hi]].map(([x, z]) => [x, 0, z]), [[a, lo], [b, lo], [b, hi], [a, hi]].map(on)], {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true});
}
// Boards with a groove between them, upright, on one wall.
export function boarded(g, W, lo, hi, mat, {w = .115, holes = W.holes} = {}) {
  for (const [a, b] of gaps({...W, holes}, lo, hi)) {
    const n = Math.max(1, Math.round((b - a) / w)); g.mat(mat);
    const cols = range(0, n - 1, n - 1).flatMap(i => [[mix(b, a, i / n), .003], [mix(b, a, i / n) - .007, .012], [mix(b, a, (i + 1) / n) + .007, .012]]).concat([[a, .003]]);
    g.loft(range(lo, hi, Math.max(1, Math.round((hi - lo) / .5))).map(z => cols.map(([x, y]) => [x, y, z])), {uv: (i, j) => [cols[j][0] * 1.7, mix(lo, hi, i / Math.max(1, Math.round((hi - lo) / .5)))]});
  }
}
// What hangs on the walls of the forward saloon. To starboard by the photograph.
export function saloonWalls(g, id, s) {
  const r = roomOf(id), z = (x, h) => r.floor(x) + h, F = 137.832;
  picture(g, [F, s * 5.085, z(F, 1.46)], [-1, 0], .75, .84, 'australia'); picture(g, [136.52, s * 3.721, z(136.5, 1.418)], [0, s], .84, .62, 'american', {rim: .05});
  [[139.2, 'redstar'], [141.3, 'atlantic'], [144.0, 'leyland']].forEach(([x, name]) => picture(g, [x, s * 6.317, z(x, 1.50)], [0, s], .62, .68, name));
  picture(g, [148.144, s * 9.235, z(148.1, 1.415)], [-1, 0], 1.39, 1.09, 'olympic', {rim: .05});
  for (const v of [4.58, 5.57]) g.put('second/hookBoard', F, s * v, z(F, 1.688), Math.PI);
  for (const x of [135.96, 140.25, 142.65]) g.put('second/hookBoard', x, s * (x < 137 ? 3.721 : 6.317), z(x, 1.688), s * Math.PI / 2);
  for (let v = 6.52; v < 11.95; v += .236) if (Math.abs(v - 9.235) > .72) g.put('second/hook', 148.144, s * v, z(148.1, 1.755), Math.PI);
  // A peg on the wall inboard. The switch beside the print is fanSwitch().
  g.at(place(137.29, s * 3.721, z(137.3, 1.53), s * Math.PI / 2), () => { g.mat(IRON); g.tube([[0, 0, 0], [.05, 0, .004]], .009, 6, {caps: true}); });
  // The door in the after wall of the casing, shut, and the dark plate over its lock. What
  // the plate is, black, long and round at both ends, is unresolved.
  g.at(place(F, 0, z(F, 0), Math.PI, {mirror: s < 0}), () => {   // x out of the wall, y inboard for either side
    const y = v => -v, box = (o, [v0, v1], [a, b], more) => g.box([o[0], y(Math.max(v0, v1)), a], [o[1], y(Math.min(v0, v1)), b], more); g.mat(WHITE);
    box([0, .030], [3.80, 3.86], [0, 2.02], {bevel: .006, skip: '-x-z'}); box([0, .030], [4.405, 4.465], [0, 2.02], {bevel: .006, skip: '-x-z'}); box([0, .030], [3.80, 4.465], [2.02, 2.08], {bevel: .006, skip: '-x'});
    const lay = (v0, v1, a, b, o0, o1, t) => { const O = [[v0, a], [v1, a], [v1, b], [v0, b]], I = [[v0 + t, a + t], [v1 - t, a + t], [v1 - t, b - t], [v0 + t, b - t]]; g.loft([O.map(([v, z]) => [o0, y(v), z]), I.map(([v, z]) => [o1, y(v), z])], {closeU: true, flip: true, creaseCol: [0, 1, 2, 3, 4]}); g.quad([o1, y(v1 - t), a + t], [0, v1 - v0 - 2 * t, 0], [0, 0, b - a - 2 * t], {step: .5}); };
    for (const b of [[[3.862, 3.955], [.01, 2.018]], [[4.31, 4.403], [.01, 2.018]], [[3.955, 4.31], [.01, .20]], [[3.955, 4.31], [.79, 1.00]], [[3.955, 4.31], [1.78, 2.018]]]) box([0, .016], ...b, {skip: '-x', step: .6});
    lay(3.955, 4.31, .20, .79, .016, .006, .02); lay(3.955, 4.31, 1.00, 1.78, .016, .006, .02);
    g.mat(IRON); const P = .0725, c = 4.4075, e = [.61 + P, 1.19 - P], plate = [...range(0, Math.PI, 8).map(q => [c + P * Math.cos(q), e[1] + P * Math.sin(q)]), ...range(Math.PI, TAU, 8).map(q => [c + P * Math.cos(q), e[0] + P * Math.sin(q)])];
    g.loft([[.028, 0], [.036, 0], [.040, .006]].map(([o, k]) => plate.map(([v, z]) => [o, y(c + (v - c) * (1 - k / P)), z + (z > .9 ? -1 : 1) * k * .3])), {closeU: true, flip: true, creaseRow: [1]});
    g.fill(plate.map(([v, z]) => [-(c + (v - c) * .92), z]).reverse(), ([a, z]) => [.040, a, z], {step: .4, flip: true});
    // Its pointed tip, outboard and at mid height, and the thin painted rod behind it from the trunk down.
    g.fill([[c + P - .004, .860], [c + P + .026, .900], [c + P - .004, .940]].map(([v, z]) => [-v, z]).reverse(), ([a, z]) => [.036, a, z], {step: .4, flip: true});
    g.mat(WHITE); g.tube([[.020, y(c), .30], [.020, y(c), 2.02]], .008, 8); g.mat(IRON);
    // Knob on a round stem that stands well out; hinges on the other edge.
    g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [.016, y(4.30), .895], flip: false}, () => g.turn([[.024, 0], [.024, .005], [.010, .009], [.009, .040], [.020, .048], [.027, .062], [.020, .076], [0, .080]], 14));
    g.mat(WHITE); for (const h of [.64, 1.76]) { g.tube([[.034, y(3.861), h - .045], [.034, y(3.861), h + .045]], .008, 8, {caps: true}); }
  });
}

// --- the smoking and the general room --------------------------------------------------------
// Heights: rail .99 to 1.12, panels from there to 2.30, crown at 2.46, the foot of the beams.
// By the camera held on 281 corners of the floor covering (board #2597): the lower edge of the
// framing .99 at four places, sills of the lights 1.74 to 1.78, brackets spring at 1.90, feet of
// the beams 2.449. The camera before that had 1.03, 1.83 and 2.04. Wide panels of .81
// and narrow ones of .21 stand by turns between moulded stiles of .10.
// That camera has the plate at 2.679, the ship at 2.643: head and crown are set to the beams' feet
// as they hang here, 2.414.
export const TIER = {rail: .99, foot: 1.12, head: 2.254, crown: 2.414}, STILE = .10, WIDE = .81, SLIM = .21;
export const RAILING = [[.012, 0], [.020, .012], [.020, .085], [.034, .100], [.036, .118], [.022, .130], [0, .130]];
// Stiles of the after wall as read, by their middles, |y|. Inboard of 3.4 by the same step.
// They were read from the line of the outer girder, and moved out with it (third-class.mjs, POSTS).
export const AFTER = [2.59, 3.60, 3.92, 4.835, 5.155, 6.06, 7.83, 8.565, 8.89, 9.615, 10.27];
export const PILASTERS = [POSTS.inner.y, POSTS.outer.y];
const evenly = (a, b) => { const l = b - a, n = Math.max(1, Math.round((l + STILE) / (WIDE + SLIM + 2 * STILE))), slim = l > 1.5 ? n - 1 : 0, w = (l - slim * SLIM - (n + slim + 1) * STILE) / n, out = [a + STILE / 2]; for (let i = 0; i < n; i++) { out.push(out.at(-1) + w + STILE); if (i < slim) out.push(out.at(-1) + SLIM + STILE); } return out; };
// `holes` with what they take off the panels; `marks` the middles of stiles along the wall.
export function framed(g, W, {wood, field, dark = wood, holes = W.holes, marks, skip = () => false}) {
  const T = TIER, V = {...W, holes}; g.mat(wood);
  run(g, V, RAILING, T.rail);
  g.mat(dark); run(g, W, [[0, -.13], [.016, -.128], [.022, -.105], [.034, -.095], [.046, -.055], [.076, -.030], [.082, 0], [0, 0]], T.crown, {list: gaps(V, T.crown - .1, T.crown)}); g.mat(wood);
  run(g, V, [[0, 0], [.018, 0], [.018, .031], [0, .031]], T.head);
  for (const [a, b] of gaps(V, T.foot, T.head)) {
    const xs = (marks ? marks.filter(x => x > a + .03 && x < b - .03) : evenly(a, b)), all = marks ? [a - STILE / 2 + .012, ...xs, b + STILE / 2 - .012] : xs;
    for (const x of xs) if (!skip(x)) { g.mat(wood); const o = [[STILE / 2, 0], [STILE / 2 - .004, .014], [STILE / 2 - .018, .018], [STILE / 2 - .026, .026], [-STILE / 2 + .026, .026], [-STILE / 2 + .018, .018], [-STILE / 2 + .004, .014], [-STILE / 2, 0]]; g.loft([T.foot, (T.foot + T.head) / 2, T.head].map(z => o.map(([u, y]) => [x + u, y, z])), {creaseCol: [1, 2, 3, 4, 5, 6], uv: (i, j) => [o[j][0], T.foot + i * .59]}); }
    all.slice(1).forEach((x, i) => { const p = all[i] + STILE / 2, q = x - STILE / 2; if (q - p > .10) pan(g, p + .012, T.foot + .014, q - .012, T.head - .014, {wood, field, flat: true}); });
  }
  // Over a door and over or under a window the same framing in a small panel.
  for (const o of W.holes) { if (o.type === 'door') pan(g, o.a + .03, o.hi + .11, o.b - .03, T.head - .014, {wood, field, flat: true}); }
}
// The ship's side. Bays of about .70 by turns: a light, set back over a sill at 1.76, and a
// bracket cased with a panelled soffit, from 1.90 up to the foot of the beams .57 inboard.
// In the photograph the period is 1.35 to 1.40; the lights of Titanic's plan stand 1.35 to
// 1.51 apart, and 2.20 at one place, so the brackets fill what is between them.
export const BAY = {half: .35, sill: 1.76, head: 2.52}, COVE = {foot: 1.90, out: .57, wide: .70};
// The panelling of the ship's side leans out as the plating behind it does: third-class.mjs,
// SIDE. Everything drawn on W goes with it; level things, the brackets under the beams, stay level.
export function sideWall(W) {
  const s = Math.sign(W.p[1] + W.q[1]), [p, q] = [W.p, W.q].map(([x]) => [x, s * sideAt(x).y]), [a, b] = [W.p, W.q].map(([x]) => sideAt(x).lean);
  const V = wallFrame(p, q, W.z0, W.z0 + W.frame.X[2] * W.L, W.h, {i: W.i, id: W.id, d: W.d, shell: true, holes: W.holes}), F = V.frame, lean = u => a + (b - a) * u / V.L;
  Object.assign(F, {Z: [-F.Y[0] * a, -F.Y[1] * a, 1], twist: [0, 1, 2].map(i => -F.Y[i] * (b - a) / V.L)});
  return {...V, back: (u, z) => (z - V.z0 - u * F.X[2]) * lean(u)};
}
export function covesOf(L, lights) {
  const out = [], edge = [.02, ...lights.flatMap(l => [l.a, l.b]), L - .02];
  for (let i = 0; i < edge.length; i += 2) { const a = edge[i], b = edge[i + 1], l = b - a; if (l < .22) continue; if (l > 1.25) out.push([a, a + COVE.wide - .05], [b - COVE.wide + .05, b]); else out.push([a, b]); }
  return out;
}
export function brackets(g, W, coves, top, {wood, field}) {
  const {foot, out: O} = COVE, H = top - .03 - foot, arc = range(0, .965, 10).map(t => { const q = t * Math.PI / 2; return {y: O * (1 - Math.cos(q)), z: foot + H * Math.sin(q), n: [Math.cos(q) * H, -Math.sin(q) * O]}; });
  for (const p of arc) { const l = Math.hypot(...p.n) || 1; p.n = [p.n[0] / l, p.n[1] / l]; }
  for (const [a0, b0] of coves) {   // clear of the lining of the lights, or its light is kept inside that
    const a = a0 + .025, b = b0 - .025, e = Math.min(.07, (b - a) * .18), m = [.25, .5, .75].map(t => [mix(a + e, b - e, t), 0]), cols = [[a, 0], [a, .014], [a + e / 2, .014], [a + e, .014], [a + e + .012, 0], ...m, [b - e - .012, 0], [b - e, .014], [b - e / 2, .014], [b, .014], [b, 0]], at = (p, [x, o]) => [x, p.y + p.n[0] * o, p.z + p.n[1] * o];
    g.mat(wood); g.loft(arc.map(p => cols.map(c => at(p, c))), {flip: true, creaseCol: [1, 3, 4, 8, 9, 11], uv: (i, j) => [cols[j][0], i * .07]});
    void field;
    for (const [x, f] of [[a, true], [b, false]]) { const ring = [[0, foot], ...arc.slice(1).map(p => [p.y, p.z]), [O, top - .002], [0, top - .002]]; g.fill(ring, ([y, z]) => [x, y, z], {step: .4, flip: f === false}); }
    // The moulded nose at the tip, and the foot on the panelling.
    g.box([a - .008, O - .012, top - .055], [b + .008, O + .022, top - .002], {bevel: .008, step: .8}); g.box([a, 0, foot - .035], [b, .034, foot + .012], {bevel: .008, skip: '-y', step: .8}); g.quad([a, 0, top - .002], [b - a, 0, 0], [0, O, 0], {step: .5});
  }
}
// One rail through the tips from end to end.
export const tipRail = (g, W, top) => { g.mat(IRON); g.tube([[.02, COVE.out + .036, top - .035], [W.L / 2, COVE.out + .036, top - .035], [W.L - .02, COVE.out + .036, top - .035]], .011, 6); };
// The end of a cased girder on the after wall: a fluted pilaster and a scrolled bracket.
export function girderEnd(g, x, z, wood) {
  pilaster(g, x, .20, TIER.foot, z - .005, {wood, proud: .030, n: 5, capital: .10}); g.mat(wood); const h = .075;
  const prof = [[.03, z - .30], [.055, z - .27], [.060, z - .22], [.050, z - .17], [.075, z - .11], [.125, z - .06], [.165, z - .045], [.175, z - .02], [.165, z]];
  g.loft(prof.map(([y, k]) => [[x + h, y, k], [x - h, y, k]]), {}); const ring = [[.0, z - .30], ...prof, [0, z]]; for (const e of [-1, 1]) g.fill(ring, ([y, k]) => [x + e * h, y, k], {step: .3, flip: e < 0});
}

// Raised strokes on a face that looks along +x: a ridge with two sloping sides, for the light to
// catch. `at`: from metres along and over the middle to [y, z].
function stroke(g, line, w, at, x0, [du, dv] = [0, 0], high = .0016) {
  const O = at(0, 0);
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-6) continue; const n = [-(q[1] - p[1]) / l * w, (q[0] - p[0]) / l * w];
    const v = ([a, b], s, x) => { const [y, z] = at(a + du + n[0] * s, b + dv + n[1] * s), o = at(n[0] * s, n[1] * s).map((c, i) => c - O[i]), m = Math.hypot(.8, ...o.map(c => c / w * .6)); return g.vertex([x0 + x, y, z], [.8 / m, o[0] / w * .6 / m, o[1] / w * .6 / m], [y, z]); };
    for (const s of [-1, 1]) { const A = v(p, 0, high), B = v(q, 0, high), C = v(q, s, .0002), D = v(p, s, .0002); if (s > 0) { g.tri(A, B, C); g.tri(A, C, D); } else { g.tri(A, C, B); g.tri(A, D, C); } }
  }
}
function raised(g, text, h, at, mid, x) { let u = mid - measure(text) * h / 2; for (const c of text) { for (const L of FONT[c]) stroke(g, L.map(([a, b]) => [u + a * h, (b - .5) * h]), h * .09, at, x); u += (measure(c) + .3) * h; } }

export function kinds(s) {
  // Six sides and a flat crown: there are eight thousand rows of them.
  const heads = (g, out, at, r = .0145, n = 6) => { for (const u of at) g.at(out(u), () => g.turn([[r, 0], [r * .72, r * .7], [0, r * .88]], n)); };
  s.kind('second/lapRivets', {...SMOKE, evidence: 'RMG 20508 and 20507', material: WHITE, note: 'Heads in the lap of two deck plates, .075 apart. Row of .525 fore and aft, heads down.'}, g => heads(g, u => ({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [u, 0, 0], flip: false}), range(-.2625, .2625, 7), .013));
  const ahead = u => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, u, 0], flip: false}), down = u => ({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, u, 0], flip: false});
  s.kind('second/rivets15', {...DINING, material: WHITE, note: 'Rivets that hold each beam to the deck, .10 to .15 apart and uneven as in the picture, in the leg along the plating. Row of .9 along y, heads down.'}, g => heads(g, down, [-.385, -.270, -.125, -.010, .135, .240, .380], .0145, 9));
  s.kind('second/rivets10', {...SMOKE, material: WHITE, note: 'The same in the smoking room, .10 apart (.096). Row of .9 along y, heads down.'}, g => heads(g, down, range(-.40, .40, 8)));
  s.kind('second/rivetsDown', {...DINING, material: WHITE, note: 'One row of rivets in the strap under the deck, .085 apart. Half a metre along x, face down.'}, g => heads(g, u => ({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [u, 0, 0], flip: false}), range(-.2125, .2125, 5)));
  s.kind('second/bolt', {...DINING, material: WHITE, note: 'Bolt in the flange of the air trunk. Face to +x.'}, g => { g.at(ahead(0), () => { g.turn([[.022, 0], [.022, .003], [.014, .004], [.014, .015], [.012, .017], [0, .017]], 6); }); });
  s.kind('second/lug', {...DINING, material: WHITE, note: 'Lug that holds a beam to the girder below it, two rivets. Face to +x, the foot of the beam at 0.'}, g => { g.box([0, -.055, -.062], [.010, .055, .016], {bevel: .002, skip: '-x'}); heads(g, u => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [.010, u, -.032], flip: false}), [-.028, .028], .012); });
  // The tongue is .14 broad on the thick post of the saloon and on the thin one of the entrance
  // alike (RMG 20506, 20508), so it is not scaled with the shaft. RMG 20508 shows the foot: plain.
  const post = R => g => {
    const N = 20, round = (r, z, o = 0) => Array.from({length: N}, (_, j) => { const a = (j + .5) / N * TAU; return [r * Math.cos(a), o + r * Math.sin(a), z]; });
    // The shaft stands under the web; the tongue lies on its inboard face, broad enough for two
    // rivets side by side: 20506 at 7F, H1550, and RMG 20508 on another deck.
    const flat = (z, w, o) => Array.from({length: N}, (_, j) => { const a = (j + .5) / N * TAU, c = Math.cos(a), q = Math.sin(a); return [w * Math.sign(c) * Math.abs(c) ** .35, o + .0145 * Math.sign(q) * Math.abs(q) ** .35, z]; });
    g.loft([round(R, 0), round(R, 1.2), round(R, 2.300), round(R * .97, 2.312), flat(2.326, .064, -.022), flat(2.338, .070, -.022), flat(2.368, .070, -.022), flat(2.384, .058, -.022), flat(2.394, .034, -.022)], {closeU: true});
    g.fill(flat(2.394, .034, -.022).map(p => [p[0], p[1]]), ([x, y]) => [x, y, 2.394], {step: 1});
    for (const u of [-.0375, .0375]) g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [u, -.0365, 2.357], flip: false}, () => g.turn([[.018, 0], [.014, .008], [0, .013]], 8));
  };
  s.kind('second/ironPost', {...DINING, material: WHITE, solid: true, note: 'Round iron post, .117 to .121 thick by the camera. Its head is flattened, set back and held to the web of the girder by two rivets. (Fig. 118, a drawing, makes the posts square.) The foot is hidden here; plain as in RMG 20508. Diameter .12, 2.4 m high; scaled to the deck.'}, post(.06));
  s.kind('second/thinPost', {evidence: 'RMG 20508', ...OLY, material: WHITE, solid: true, note: 'The same post, thinner: .079 to .083 in the entrance on C. The tongue at its head is as broad as on the thick one, the foot plain. Diameter .08, 2.4 m high; scaled to the deck.'}, post(.04));
  s.kind('second/capPost', {...SMOKE, material: 'store/steel-worn', solid: true, note: 'Slender round post, .065 to .073 thick by the camera, in the tone of bare metal: 168 of 255 beside a white beam at 195. That it is bright iron, not brass, is inferred. A turned collar under the girder. The foot goes plain into the bench. 2.32 m high; scaled to the deck.'}, g => g.turn([[.035, 0], [.035, 2.262], [.038, 2.268], [.046, 2.280], [.057, 2.290], [.061, 2.294], [.061, 2.299], [.067, 2.303], [.067, 2.314], [.062, 2.320]], 20));
  s.kind('second/hookBoard', {...DINING, material: WHITE, note: 'Two double hooks on a board. Form of the hooks about right; they are 14 px high in the picture. Face to +x.'}, g => { g.box([0, -.15, -.043], [.018, .15, .043], {bevel: .005, skip: '-x'}); g.mat(IRON); for (const y of [-.075, .075]) { g.box([.018, y - .010, -.034], [.023, y + .010, .034], {}); g.tube([[.022, y, .012], [.050, y, .006], [.078, y, .024], [.086, y, .056]], .0055, 6, {caps: true}); g.tube([[.022, y, -.016], [.040, y, -.030], [.056, y, -.024], [.060, y, -.004]], .005, 6, {caps: true}); } });
  s.kind('second/hook', {...DINING, material: IRON, note: 'Hooks in a row on the forward bulkhead, .236 apart. Face to +x.'}, g => { g.box([0, -.010, -.034], [.005, .010, .034], {}); g.tube([[.004, 0, .012], [.034, 0, .006], [.060, 0, .024], [.067, 0, .054]], .0055, 5, {caps: true}); g.tube([[.004, 0, -.016], [.022, 0, -.030], [.038, 0, -.024], [.042, 0, -.004]], .005, 5, {caps: true}); });

  // --- the chair of all these rooms --------------------------------------------------
  // Horseshoe arm of one flat bow with scrolled ends, on flat splats; a raised crest rolled
  // over at the top; a solid seat, round before and cut straight behind; square legs that
  // sweep out, on crossed stretchers with a turned knob where they meet.
  const chair = plate => g => {
    tall(g); const S = TAU / 4;
    const seat = [...range(-S * .80, S * .80, 12).map(a => [.215 * Math.cos(a) + .005, .225 * Math.sin(a)]), [-.185, .165], [-.195, 0], [-.185, -.165]]; slab(g, seat, .425, .458, .010);
    for (const [x, y] of [[.145, .150], [.145, -.150], [-.150, .135], [-.150, -.135]]) { const l = Math.hypot(x, y), d = [x / l, y / l], leg = range(0, 1, 5).map(t => { const o = .055 * (1 - t) ** 2.2, w = mix(.017, .023, t); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + d[0] * o + a * w, y + d[1] * o + b * w, t * .43]); }); g.loft(leg, {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); }
    for (const [a, b] of [[[.150, .155], [-.155, -.140]], [[.150, -.155], [-.155, .140]]]) g.tube([[...a, .125], [...a.map((v, i) => mix(v, b[i], .5)), .140], [...b, .125]], .011, 6);
    g.turn([[.022, .118], [.026, .130], [.026, .150], [.014, .158], [.020, .172], [.018, .186], [0, .192]], 10);
    const R = [.232, .262], at = (a, k = 1, dx = 0) => [R[0] * k * Math.cos(a) - .010 + dx, R[1] * k * Math.sin(a)], z = a => .690 - .022 * Math.max(0, Math.cos(a)), A = 1.02;
    rail(g, [...range(A, TAU - A, 22).map(a => [...at(a), z(a)])], .062, .026, {r: .008});
    for (const e of [-1, 1]) { const [x, y] = at(e * A), q = [x + .020, y - e * .012]; lathe(g, q[0], q[1], [[.036, z(A) - .015], [.041, z(A) - .008], [.041, z(A) + .009], [.036, z(A) + .016], [0, z(A) + .018]], 12); // scroll
      const f = [.150, e * .205], tip = [q[0] - .008, q[1]]; g.loft(range(0, 1, 6).map(t => { const b = Math.sin(t * Math.PI) * -.045, x = mix(f[0], tip[0], t) + b, y = mix(f[1], tip[1], t), w = mix(.030, .022, t); return [[-w, -.012], [w, -.012], [w, .012], [-w, .012]].map(([u, v]) => [x + u, y + v, mix(.455, z(A) - .012, t)]); }), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); }
    const C = 2.20; g.loft(range(C, TAU - C, 16).map(a => { const q = Math.abs(a - Math.PI) / (Math.PI - C), h = .020 + .108 * (q < .62 ? 1 : .5 + .5 * Math.cos((q - .62) / .38 * Math.PI)); return [[...at(a, .92), .702], [...at(a, .95, -h * .10), .702 + h * .55], [...at(a, .99, -h * .22), .702 + h * .92], [...at(a, 1.05, -h * .32), .702 + h], [...at(a, 1.12, -h * .34), .702 + h * .93], [...at(a, 1.11, -h * .28), .702 + h * .80], [...at(a, 1.04, -h * .1), .702 + h * .45], [...at(a, 1.05), .702]]; }), {});
    for (const a of range(1.98, TAU - 1.98, 9)) { const p = at(a, .80), q = at(a, .97), t = [-Math.sin(a), Math.cos(a)], n = [Math.cos(a), Math.sin(a)]; g.loft([0, .5, 1].map(k => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [mix(p[0], q[0], k) - .006 * Math.sin(k * Math.PI) + t[0] * u * .0115 + n[0] * v * .005, mix(p[1], q[1], k) + t[1] * u * .0115 + n[1] * v * .005, mix(.452, .680, k)])), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true}); }
    if (plate) { g.mat('store/enamel-white'); const N = 14, x = -.277, y0 = 0, zc = .765; g.at({X: [0, -1, 0], Y: [.16, 0, .987], Z: [-.987, 0, .16], o: [x, y0, zc], flip: false}, () => g.loft([[1, 0], [.92, .003], [0, .004]].map(([k, o]) => Array.from({length: N}, (_, j) => [.022 * k * Math.cos(j / N * TAU), .0125 * k * Math.sin(j / N * TAU), o])), {closeU: true, creaseRow: [1]})); }
  };
  s.kind('second/spindle', {...DINING, material: TEAK, label: 'Third-class dining chair', note: 'Near black in the photograph (80 of 255 beside a white wall at 106 in shade). A small oval white plate, no doubt the number, on the back of the crest. Height .83 by the camera.'}, chair(true));
  s.kind('second/smokeChair', {...SMOKE, material: TEAK, note: 'The same chair as in the dining saloon, without the plate.'}, chair(false));

  // --- benches ------------------------------------------------------------------------
  // The bench is prop/bench-third; its rows are laid out by benchRows() in second.mjs.
  const B = {...SMOKE, evidence: `RMG 20507; ${fig(119)}`};

  // --- tables --------------------------------------------------------------------
  s.kind('second/squareTeak', {...B, solid: false, material: TEAK, note: 'Top about .86 by .67 (within .1) with a moulded edge, on a turned pillar with four scrolled feet. On each a carafe, two tumblers and a small holder for matches, as in 20507.'}, g => {
    tall(g); slab(g, rr(-.335, -.43, .335, .43, .02, 2), .738, .765, .010); g.box([-.32, -.415, .722], [.32, .415, .738], {skip: '+z', bevel: .005}); g.box([-.265, -.36, .655], [.265, .36, .722], {skip: '+z', bevel: .005});
    g.turn([[.040, .055], [.070, .095], [.074, .115], [.042, .165], [.050, .20], [.066, .29], [.070, .37], [.050, .455], [.036, .50], [.062, .525], [.062, .545], [.040, .56], [.050, .62], [.10, .655]], 16);
    for (const q of [0, 1, 2, 3]) g.at(place(0, 0, 0, q * Math.PI / 2 + Math.PI / 4), () => { strap(g, [[.045, .150], [.10, .155], [.155, .125], [.205, .070], [.250, .032], [.300, .026]], 0, .052, .042); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [.300, .028, .030], flip: false}, () => g.turn([[0, 0], [.022, .001], [.030, .008], [.030, .048], [.022, .055], [0, .056]], 10)); });
    g.mat('store/glass-clear'); lathe(g, -.05, .04, [[.040, .766], [.056, .780], [.060, .805], [.050, .845], [.024, .885], [.017, .905], [.017, .945], [.027, .968], [.024, .968], [.014, .944], [.014, .905], [0, .880]], 14);
    for (const [x, y] of [[.12, .12], [.05, -.15]]) lathe(g, x, y, [[.030, .766], [.036, .852], [.033, .852], [.027, .774], [0, .774]], 12);
    g.mat('store/china'); lathe(g, .16, -.06, [[.030, .766], [.030, .772], [.019, .780], [.017, .822], [.020, .826], [.013, .826], [.012, .790], [0, .790]], 10);
  });
  // Tables of four and of six seats a side (third-class.mjs). RMG 20506 shows them laid: a
  // cloth, knives, forks and spoons, tumblers, and on each table a white jug, a bowl of
  // fruit, a dark bottle and a cruet. No plates are out. Fig. 118 shows them bare.
  // The legs: a slender dark column with rings and flutes on feet that spread and end in claws,
  // cast iron by its look (20506, box 40,700). Four feet and their form in detail are inferred.
  for (const [m, pitch, l] of [[4, .65, 2.24], [6, .65, 3.54]]) s.kind(`second/refectory${m}`, {...DINING, solid: true, evidence: `RMG 20506; pedestals: ${fig(118)}`, material: TEAK, note: 'Cloth and ware as photographed; which seat has what is inferred. The fruit is round and dark in the picture; its kind and hue are inferred.'}, g => {
    const w = .60, Z = .766; slab(g, rr(-w / 2, -l / 2, w / 2, l / 2, .05, 3), .735, .760, .008); g.box([-w / 2 + .09, -l / 2 + .12, .67], [w / 2 - .09, l / 2 - .12, .735], {skip: '+z', bevel: .005});
    const n = m > 4 ? 3 : 2; for (let k = 0; k < n; k++) g.at(place(0, mix(-l / 2 + .5, l / 2 - .5, k / (n - 1)), 0), () => {
      g.mat(IRON); g.turn([[.050, .10], [.056, .115], [.050, .13], [.034, .15], [.040, .17], [.034, .19]], 14); fluted(g, .030, .024, .19, .54, 12, {depth: .22, sides: 1}); g.turn([[.026, .54], [.038, .555], [.026, .57], [.030, .62], [.070, .655], [.11, .67]], 14);
      for (const q of [0, 1, 2, 3]) g.at(place(0, 0, 0, q * Math.PI / 2 + Math.PI / 4), () => { strap(g, [[.030, .150], [.070, .145], [.115, .100], [.160, .045], [.200, .022]], 0, .030, .026); g.box([.190, -.020, 0], [.235, .020, .026], {bevel: .008}); });
    });
    g.mat('store/linen-white'); clothOn(g, w + .012, l + .012, Z - .001, .085);   // falls .085 along the side in the picture
    for (let k = 0; k < m; k++) for (const e of [-1, 1]) {
      const y = (k - (m - 1) / 2) * pitch, x = e * (w / 2 - .13), a = .10 * Math.sin(k * 5.1 + e);
      g.at(place(x, y, 0, e > 0 ? Math.PI + a : a), () => {   // the sitter at −x
        g.mat('store/silver-plate'); const knife = -.115, fork = .105, spoon = .150;
        g.box([-.02, knife - .009, Z], [.105, knife + .008, Z + .002], {}); g.box([-.115, spoon - .003, Z + .001], [.03, spoon + .003, Z + .004], {}); g.at(place(.052, spoon, 0), () => g.loft([[1, .002], [.7, .006], [0, .003]].map(([q, z]) => Array.from({length: 10}, (_, j) => [.027 * q * Math.cos(j / 10 * TAU), .016 * q * Math.sin(j / 10 * TAU), Z + z])), {closeU: true}));
        g.box([-.02, fork - .003, Z + .001], [.03, fork + .003, Z + .004], {}); g.box([.028, fork - .011, Z + .001], [.044, fork + .011, Z + .004], {}); for (const u of [-.0095, -.003, .003, .0095]) g.box([.044, fork + u - .0014, Z + .002], [.088, fork + u + .0014, Z + .004], {});
        g.mat('store/rubber-black'); g.box([-.115, knife - .009, Z], [-.02, knife + .009, Z + .011], {bevel: .003}); g.box([-.110, fork - .008, Z], [-.02, fork + .008, Z + .010], {bevel: .003});
      });
      g.mat('store/glass-clear'); lathe(g, e * (w / 2 - .20), y + .15 * e, [[.027, Z], [.036, Z + .092], [.033, Z + .092], [.025, Z + .009], [0, Z + .009]], 10);
    }
    g.mat('store/china'); const J = l * .14; lathe(g, 0, J, [[.052, Z], [.078, .81], [.080, .86], [.052, .92], [.050, .955], [.062, .985], [.056, .985], [.044, .95], [0, .94]], 14); g.tube([[0, J + .055, .955], [0, J + .115, .94], [0, J + .125, .88], [0, J + .076, .835]], .008, 6);
    for (const F of m > 4 ? [-l * .30, l * .33] : [-l * .27]) { g.mat('store/china'); g.at(place(.02, F, 0), () => fluted(g, .066, .090, Z + .006, .812, 18, {depth: .25, sides: 1})); lathe(g, .02, F, [[.058, Z], [.062, Z + .006], [.066, Z + .008]], 18); lathe(g, .02, F, [[.090, .810], [.094, .815], [.084, .816], [.058, .790], [0, .784]], 18); // .19 broad, low, its sides upright and fluted (20506); the plate saw no red, so red fruit prints dark
      g.mat('store/leather-red'); for (const [x, y, z] of [[-.034, -.030, .825], [.032, -.032, .826], [.033, .031, .825], [-.032, .032, .827], [.002, -.002, .870]]) g.at(place(.02 + x, F + y, z), () => g.turn([[0, -.031], [.014, -.029], [.027, -.018], [.032, -.002], [.030, .013], [.020, .025], [.009, .029], [0, .025]], 16)); } // clear of the bowl's inside, .084 at the rim
    g.mat('store/iron-japanned'); /* dark glass: the store has none */ lathe(g, -.05, -.02, [[.036, Z], [.038, .775], [.038, .835], [.030, .850], [.013, .862], [.013, .884], [.018, .886], [.018, .902], [0, .904]], 12);
    g.mat('store/glass-cut'); for (const [x, y] of [[.05, -.05], [.095, -.02], [.05, .012]]) lathe(g, x, y, [[.019, Z], [.021, .81], [.013, .824], [0, .826]], 8); g.mat('store/silver-plate'); for (const [x, y] of [[.05, -.05], [.095, -.02], [.05, .012]]) lathe(g, x, y, [[.014, .822], [.013, .836], [0, .842]], 8);
  });
}
