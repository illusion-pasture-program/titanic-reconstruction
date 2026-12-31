// Air for the people: the trunks from the shafts and fans to every room, and the foul air back.
//
// Every line is a run of crew/runs/ventilation.json (laid by crew/tools/ventilation-runs.mjs);
// nothing is placed here. This file knows only the forms, and which of them a place shows:
//   bare    sheet iron, corners broken, joint bands every 1.22 m, in straps from the beams:
//           H1598, Olympic, E deck. Third class, second class, crew and working passages, whose
//           overhead is bare steel (bare-steel.mjs)
//   boxed   under a ceiling of cased beams or panels. A white box round the trunk was tried and
//           looked wrong (C, x 161): it is not drawn (BOXES) until the ceilings there are
//           lowered over the trunks. Only the mouth in the wall shows
//   plain   inside casings and between walls: the box of the trunk and nothing on it
// In a room that is made after a photograph nothing is drawn: none shows a duct.
// Holms, Practical Shipbuilding, Art. 666, on such trunks: galvanised sheet iron, some 9 to 12
// inches square, broad and shallow where they lie below the beams, the lengths joined best by
// flanges, tapering away from the fan as louvres take their share.
import {above, deckZ, headAt, inside, plan, roomOf, DECKS} from '../plan.mjs';
import {clearSymbols, openShafts} from '../rooms/stokehold-room.mjs';
import houseFans, {clearHouseSymbols, FANS, NECK} from '../rooms/house-fans.mjs';
import {listOf} from '../networks.mjs';
import {work} from '../systems.mjs';
import {placeOver, showsAt, said, PANEL, OTHERS} from '../bare-steel.mjs';
import {PHOTO} from '../../crew/tools/ventilation-rooms.mjs';
import {hole} from '../pierce.mjs';
import {rivet} from '../bare-kit.mjs';
import {CABINS} from './cabin-second-rule.mjs';
import {SECOND_ROOMS} from './lower-second.mjs';
import {add, sub, mul, dot, cross, unit, len, mix} from '../core.mjs';

// Drawn elsewhere: machinery-air.mjs, funnels.mjs, topside.mjs, baths-turkish.mjs,
// second-third.mjs, passage.mjs (e-port-1), and the light and air trunks, which are walls of the
// plan.
const ELSEWHERE = /^air\/duct\/(stoke-|funnel-4|smoking-flue|turkish-hot|third-saloon-forward|la-|e-port-1$)/, SHAFT = /^air\/duct\/v-/;
const BOXES = false, LONG = 24, BAND = 1.22, HOLD = 2.44, BREAK = .016, ROUND = .02, WOOD = .014;
const H1598 = 'H1598, Olympic, working passage on E', PLANS = 'Fans and shafts of the plans; route by crew/tools/ventilation-runs.mjs';

const runs = [...listOf('ventilation').values()].filter(e => e.path && !ELSEWHERE.test(e.id) && !e.id.startsWith('air/decks'));
const SECOND = new Set([...CABINS, ...Object.keys(SECOND_ROOMS)]);
const mouths = [...listOf('ventilation').values()].filter(e => e.room && e.at), byId = new Map(runs.map(e => [e.id, e]));

// The deck on which a height lies, and what the place shows of its overhead.
const RISING = [...DECKS].sort((a, b) => deckZ(a, 100) - deckZ(b, 100));
const deckOf = ([x, y, z]) => { let d = RISING[0]; for (const q of RISING) if (deckZ(q, x, y) < z + .01) d = q; return d; };
function mode(p, shaft) {
  if (shaft) return {how: 'plain', d: deckOf(p)}; const d = deckOf(p); if (d === 'boat') return {how: 'plain', d}; const R = placeOver(d, p[0], p[1]); if (R && PHOTO.has(R.id)) return {how: 'none', d};
  const other = OTHERS.some(o => o.d === d && p[0] > o.x0 && p[0] < o.x1 && p[1] > o.y0 && p[1] < o.y1), shows = other ? 'bare' : showsAt(d, R, p[0], p[1]);
  return {how: shows === 'bare' ? 'bare' : 'boxed', d, shows, below: R ? said(R.id)?.below : null};
}

// --- the shape of a run ----------------------------------------------------------------------
const UP = [0, 0, 1], steep = d => Math.abs(d[2]) > .9;
// Its legs as rings of corners, [left/right, down/up] of the section. Where a leg is too short
// for the mitres at its ends the trunk is made of straight boxes that run on into each other.
function legs(e, grow = 0) {
  let L = work(e).line.map(p => [...p]); const w = e.size[0] / 2 + grow, h = e.size[1] / 2 + grow;
  // The first bit up or down lies inside the trunk it comes from.
  if (L.length > 2 && steep(unit(sub(L[1], L[0]))) && len(sub(L[1], L[0])) < .17 && !steep(unit(sub(L[2], L[1])))) L = L.slice(1);
  L = L.filter((p, i) => !i || len(sub(p, L[i - 1])) > .004); const n = L.length - 1; if (n < 1) return [];
  const D = L.slice(1).map((p, i) => unit(sub(p, L[i]))), side = []; let was = e.side ? unit([e.side[0], e.side[1], 0]) : [0, 1, 0];
  // A shaft that leans on from an upright piece keeps its way round (as sidesOf in
  // crew/clash-runs.mjs has it): else 2.2 by 1.2 m stood a quarter turn off, out in the passage.
  let shaft = true; D.forEach((d, i) => { shaft &&= Math.abs(d[2]) > .35; const on = shaft && !steep(d) ? sub(was, mul(d, dot(was, d))) : null; side[i] = steep(d) ? was : on && len(on) > .3 ? unit(on) : unit(cross(UP, d)); was = side[i]; });
  const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]], off = i => { const V = cross(D[i], side[i]); return C.map(([a, b]) => add(mul(side[i], a * w), mul(V, b * h))); }, O = D.map((_, i) => off(i));
  const out = D.map((d, i) => ({d, l: len(sub(L[i + 1], L[i])), a: O[i].map(o => add(L[i], o)), b: O[i].map(o => add(L[i + 1], o)), side: side[i], from: L[i], to: L[i + 1], open: [true, true]}));
  const reach = out.map(() => [0, 0]), cut = [];
  for (let i = 1; i < n; i++) { const m = add(D[i - 1], D[i]); if (len(m) < .3) { cut[i] = null; continue; } const N = unit(m); cut[i] = [O[i - 1].map(o => -dot(o, N) / dot(D[i - 1], N)), O[i].map(o => -dot(o, N) / dot(D[i], N))]; if (Math.max(...O[i - 1].map((o, k) => len(sub(add(o, mul(D[i - 1], cut[i][0][k])), add(O[i][k], mul(D[i], cut[i][1][k])))))) > .004) { cut[i] = null; continue; } reach[i - 1][1] = Math.max(...cut[i][0].map(t => -t)); reach[i][0] = Math.max(...cut[i][1]); }
  for (let i = 1; i < n; i++) {
    const A = out[i - 1], B = out[i], fits = cut[i] && reach[i - 1][0] + reach[i - 1][1] < A.l - .004 && reach[i][0] + reach[i][1] < B.l - .004;
    if (fits) { A.b = A.b.map((p, k) => add(p, mul(A.d, cut[i][0][k]))); B.a = B.a.map((p, k) => add(p, mul(B.d, cut[i][1][k]))); A.open[1] = B.open[0] = false; }
    else { const far = (o, d) => Math.max(...o.map(v => dot(v, d))) - .002; const s = far(O[i], A.d), t = far(O[i - 1], B.d); A.b = A.b.map(p => add(p, mul(A.d, Math.max(0, s)))); B.a = B.a.map(p => add(p, mul(B.d, -Math.max(0, t)))); }
  }
  return out;
}
// Where a trunk goes straight on in another section, the two are joined by a tapered piece.
function fitted(e) {
  const L = legs(e), first = L[0], from = byId.get([].concat(e.from)[0]); 
  if (!first || steep(first.d) || !from || !Array.isArray(from.size) || first.l < .06) return L; const last = legs(from).at(-1);
  if (!last || steep(last.d) || dot(last.d, first.d) < .95) return L; const off = sub(first.from, last.to), along = dot(off, first.d); if (Math.abs(along) > .12 || len(sub(off, mul(first.d, along))) > .32) return L;
  const t = Math.min(.30, first.l * .8) / first.l, q = at(first, t), mid = add(first.from, mul(first.d, first.l * t));
  return [{...first, a: last.b, b: q, l: first.l * t, to: mid, open: [false, false]}, {...first, a: q, l: first.l * (1 - t), from: mid, open: [false, first.open[1]]}, ...L.slice(1)];
}
// Where a level trunk and an upright one of another run meet end to end, both stopped at the crossing of their middle lines: the
// upright one half way up the other's side, whose top stood out over it, a step out of line (note 159). The upright one now goes
// on to the far side of the level one, and that ends against it.
export const corners = () => {
  const out = new Map(), put = (id, k, v) => { const c = out.get(id) ?? out.set(id, [0, 0]).get(id); c[k] = v > 0 ? Math.max(c[k], v) : c[k] || v; }, L = new Map(runs.filter(e => Array.isArray(e.size)).map(e => [e.id, legs(e)]));
  const ends = [...L].flatMap(([id, l]) => l.length ? [{id, k: 0, leg: l[0], p: l[0].from}, {id, k: 1, leg: l.at(-1), p: l.at(-1).to}] : []);
  for (const [i, a] of ends.entries()) for (const b of ends.slice(i + 1)) {
    if (a.id === b.id || len(sub(a.p, b.p)) > .02 || steep(a.leg.d) === steep(b.leg.d) || ![].concat(byId.get(a.id).from, byId.get(b.id).from).some(f => f === a.id || f === b.id)) continue;
    const [v, h] = steep(a.leg.d) ? [a, b] : [b, a]; if (ends.some(q => q !== v && steep(q.leg.d) && len(sub(q.p, v.p)) < .02)) continue; // it goes on as another upright
    const half = (leg, d) => Math.max(...leg.a.map(p => Math.abs(dot(sub(p, leg.from), d)))), up = byId.get(h.id).size[1] / 2, wide = half({a: at(v.leg, .5), from: mul(add(v.leg.from, v.leg.to), .5)}, h.leg.d);
    if (h.leg.l < wide + .05) continue; put(v.id, v.k, up + .002); put(h.id, h.k, .002 - wide);
  }
  return out;
};
const lengthened = (L, c) => { if (!c) return L; const O = [...L];
  if (c[0]) { const f = O[0], o = mul(f.d, -c[0]); O[0] = {...f, a: f.a.map(p => add(p, o)), from: add(f.from, o), l: f.l + c[0]}; }
  if (c[1]) { const f = O.at(-1), o = mul(f.d, c[1]); O[O.length - 1] = {...f, b: f.b.map(p => add(p, o)), to: add(f.to, o), l: f.l + c[1]}; }
  return O; };
const at = (leg, t) => leg.a.map((p, k) => p.map((v, q) => mix(v, leg.b[k][q], t)));
// The stretches of a leg that lie in one kind of place: [{how, d, t0, t1}].
function parts(leg, shaft) {
  const n = Math.max(1, Math.ceil(leg.l / .2)), same = (p, q) => p.how === q.how && p.d === q.d && p.shows === q.shows && p.below === q.below, spot = t => mode(add(leg.from, mul(sub(leg.to, leg.from), t)), shaft), out = [];
  let now = spot(.5 / n), from = 0; for (let i = 1; i < n; i++) { const m = spot((i + .5) / n); if (!same(m, now)) { out.push({...now, t0: from, t1: i / n}); now = m; from = i / n; } } out.push({...now, t0: from, t1: 1}); return out;
}
// Eight corners for four, the edges broken.
const eight = q => q.flatMap((p, i) => { const a = q[(i + 3) % 4], b = q[(i + 1) % 4]; return [add(p, mul(unit(sub(a, p)), BREAK)), add(p, mul(unit(sub(b, p)), BREAK))]; });
const ALL8 = [0, 1, 2, 3, 4, 5, 6, 7, 8], ALL4 = [0, 1, 2, 3, 4], steps = (l, by) => Math.max(1, Math.ceil(l / by)), line = (n, f) => Array.from({length: n + 1}, (_, i) => f(i / n));

function bare(g, leg, p) {
  const l = leg.l * (p.t1 - p.t0), T = t => mix(p.t0, p.t1, t); if (l < .003) return;
  g.mat('passageDuct'); g.loft(line(steps(l, 1.2), t => eight(at(leg, T(t)))), {closeU: true, creaseCol: ALL8});
  // Joint bands, and straps up to the beams.
  g.mat('passageDuct'); for (let v = BAND / 2; v < l - .06; v += BAND) { const q = at(leg, T(v / l)), c = mul(q.reduce(add), .25), wide = eight(q.map(o => add(o, mul(unit(sub(o, c)), .006)))); g.loft([-.013, .013].map(o => wide.map(r => add(r, mul(leg.d, o)))), {closeU: true, creaseCol: ALL8}); }
  if (steep(leg.d)) return; const up = above(p.d);
  g.mat('passageBand'); for (let v = HOLD / 2; v < l - .1; v += HOLD) {
    const q = at(leg, T(v / l)), [a, b, c, d] = q, s = mul(leg.d, .015), o = mul(leg.side, .004), top = r => { const z = deckZ(up, r[0], r[1]) - .36; return z > r[2] ? [r[0], r[1], z] : r; }, low = [0, 0, -.004];
    const U = [top(add(a, o)), add(add(d, o), low), sub(add(c, low), o), top(sub(b, o))]; g.loft([-1, 1].map(k => U.map(r => add(r, mul(s, k)))), {creaseCol: [1, 2], both: true});
  }
}
// Where a bare trunk goes through a deck (the owner's note 171: "I would think there would be something visible where it is
// poking through the floor"). The lists asked for a coaming at each and none was drawn. A plate stands up round the hole,
// so that water on the deck does not run down it, on an angle riveted to the deck; the trunk is flanged to its top. Below,
// a flat bar is riveted round the hole. That there was a coaming is practice; height, breadth and rivets are inferred.
export const COAMING = {high: .15, thick: .008, foot: .055, lip: .022, bar: .05, pitch: .12};
export function deckOpenings() {
  const out = []; for (const e of runs) if (Array.isArray(e.size) && !SHAFT.test(e.id)) for (const t of e.through ?? []) {
    const deck = /^deck (\w+)$/.exec(t.what)?.[1]; if (!deck || !t.at || !DECKS.includes(deck)) continue; const [x, y] = t.at, z = deckZ(deck, x, y), Z = e.path.map(p => p[2]), low = RISING[RISING.indexOf(deck) - 1];
    const over = Math.max(...Z) > z + .3 && mode([x, y, z + .3]), under = low && Math.min(...Z) < z - .4 && mode([x, y, z - .5]);
    const s = e.side ? unit([e.side[0], e.side[1], 0]) : [0, 1, 0]; out.push({e, deck, low, at: [x, y], s, over: over && over.how === 'bare' ? over : null, under: under && under.how === 'bare' ? under : null});
  }
  return out;
}
export function deckCoaming(g, {e, deck, low, at: [x, y], s}, above) {
  const {high: H, thick: t, foot: F, lip, bar, pitch} = COAMING, w = e.size[0] / 2, h = e.size[1] / 2, q = [-s[1], s[0]], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], up = above ? 1 : -1;
  const ring = (o, dz) => { const R = C.map(([a, b]) => { const u = a * (w + o), v = b * (h + o), X = x + s[0] * u + q[0] * v, Y = y + s[1] * u + q[1] * v; return [X, Y, (above ? deckZ(deck, X, Y) : headAt(low, X)) + up * dz]; }); return above ? R : R.reverse(); };
  const P = above ? [[F, .001], [F, t], [t, t], [t, H - t], [lip, H - t], [lip, H], [.001, H]] : [[bar, .001], [bar, t], [.001, t]];
  g.mat('passageBand'); g.loft(P.map(([o, dz]) => ring(o, dz)), {closeU: true, creaseCol: ALL4, creaseRow: P.map((_, i) => i)});
  // Rivets through the foot, or the bar, on all four sides.
  const o = ((above ? F + t : bar) / 2), R = ring(o, t); R.forEach((a, i) => { const b = R[(i + 1) % 4], l = len(sub(b, a)), n = Math.max(2, Math.round(l / pitch)); for (let k = 0; k < n; k++) rivet(g, a.map((v, j) => mix(v, b[j], (k + .5) / n)), [0, 0, up], .009, 6); });
}
// The white box: from the ceiling of the room down round the trunk.
function boxed(g, leg, p) {
  const l = leg.l * (p.t1 - p.t0), T = t => mix(p.t0, p.t1, t); if (l < .003) return;
  if (steep(leg.d)) { g.mat('firstCeiling'); g.loft(line(steps(l, 1.2), t => at(leg, T(t))), {closeU: true, creaseCol: ALL4}); return; }
  const up = above(p.d), roof = r => p.shows === 'flat' ? deckZ(up, r[0], r[1]) - (p.below ?? .39) + .004 : headAt(p.d, r[0]) - PANEL + .004, rows = line(steps(l, 1.2), t => at(leg, T(t)));
  if (rows.every(q => q[3][2] > roof(q[3]) && q[2][2] > roof(q[2]))) return; // over the ceiling: nobody sees it
  const high = r => [r[0], r[1], Math.max(roof(r), r[2] + .002)], out = mul(leg.side, .009);
  g.mat('firstCeiling'); g.loft(rows.map(([, , c, d]) => [high(d), add(d, [0, 0, .030]), add(add(d, out), [0, 0, .022]), add(add(d, out), [0, 0, .004]), add(d, [0, 0, 0]), c, add(sub(c, out), [0, 0, .004]), add(sub(c, out), [0, 0, .022]), add(c, [0, 0, .030]), high(c)]), {creaseCol: [1, 2, 3, 4, 5, 6, 7, 8]});
}
const plain = (g, leg, p) => { g.mat('machPlate'); g.loft(line(steps(leg.l * (p.t1 - p.t0), 2.4), t => at(leg, mix(p.t0, p.t1, t))), {closeU: true, creaseCol: ALL4}); };
// The flat end of a trunk, seen from where `way` points.
const shut = (g, q, way) => { const [a, b, , d] = q, u = sub(b, a), v = sub(d, a); g.quad(a, u, v, {step: 1.2, back: dot(cross(u, v), way) < 0}); };

// --- mouths -------------------------------------------------------------------------------------
// Fresh air comes through sloping slats, foul air goes through upright bars. `under`: the mouth
// looks down out of the bottom of a trunk that goes on.
// Behind the slats lies the hole in the wall, which pierce.mjs cuts, lined with the sheet iron of
// the trunk: DEEP where the trunk is drawn, else as deep as a wall is thick, for beyond that is
// the next room. There was a black sheet on a closed wall (note 176). The frame stands out as far
// as the mouldings of a panel, which end against its sides.
export const DEEP = .22, SHALLOW = .036, STANDS = .026;
const nameOf = (foul, first, w, h, under, deep) => `ventilation/${foul ? 'grating' : 'louvre'}${first ? '-first' : ''}${under ? '-under' : ''}${deep === DEEP ? '' : '-wall'}-${Math.round(w * 100)}x${Math.round(h * 100)}`;
// Where the way of a branch last comes in over the wall of a room: {p, d}. `at`: it ends right before
// that wall, and its mouth stays. Null: it comes from a trunk over the room itself.
function comesIn(L, ring) {
  for (const l of [...L].reverse()) {
    if (steep(l.d)) continue; let best = null; const last = l === L.at(-1), least = last ? l.l - NEAR : -.02;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], e = [q[0] - p[0], q[1] - p[1]], D = l.d[0] * e[1] - l.d[1] * e[0]; if (Math.abs(D) < .5 * Math.hypot(...e)) continue;
      const w = [p[0] - l.from[0], p[1] - l.from[1]], t = (w[0] * e[1] - w[1] * e[0]) / D, u = (w[0] * l.d[1] - w[1] * l.d[0]) / D; if (t < Math.min(-.02, least) || t > l.l + .02 || u < 0 || u > 1 || best && t < best) continue;
      const on = t + .05; if (inside(ring, l.from[0] + l.d[0] * on, l.from[1] + l.d[1] * on)) best = t;
    }
    if (best !== null) return {p: add(l.from, mul(l.d, best)), d: l.d, at: last && best > least};
  }
  return null;
}
const NEAR = .3;
// The hole for a mouth of w by h at `spot`, turned as the object is.
const holeFor = (s, id, spot, turn, w, h, under, deep, seat = 0) => { const c = Math.cos(turn), n = Math.sin(turn); return hole(s, {seat,id, o: spot, out: under ? [0, 0, -1] : [c, n, 0], across: [-n, c, 0], up: under ? [c, n, 0] : [0, 0, 1], w: w - .004, h: h - .004, back: deep, through: deep === DEEP}); };
function kind(s, foul, first, w, h, under, deep) {
  const name = nameOf(foul, first, w, h, under, deep), mat = first ? 'firstCeiling' : 'passagePaint';
  s.kind(name, {material: mat, evidence: foul ? 'Shipbuilder 1911 p. 299: foul air drawn from lavatories and pantries; form of the grating inferred' : 'Sanitation of a modern ocean liner, December 1911, on Olympic: hit-or-miss ventilators in the staterooms; louvres near the beds of C and D', status: 'inferred', note: 'No photograph of one is known.', label: foul ? 'Grating for foul air' : 'Louvre for fresh air'}, g => {
    const P = under ? (o, y, z) => [z, y, -o] : (o, y, z) => [o, y, z], turn = !!under, F = .018, a = w / 2, b = h / 2, box = (p, q) => { const u = P(...p), v = P(...q); g.box(u, v, {step: 1, skip: under ? '+z' : '-x'}); };
    const W = a - F, H = b - F, C = [[-W, -H], [W, -H], [W, H], [-W, H]], face = (p, q, r, way) => { const u = sub(q, p), v = sub(r, p); g.quad(p, u, v, {step: 1, back: dot(cross(u, v), P(...way)) < 0}); };
    g.mat('passageDuct'); C.forEach(([y, z], i) => { const [m, n] = C[(i + 1) % 4]; face(P(.002, y, z), P(.002, m, n), P(-deep, y, z), [0, -(y + m), -(z + n)]); });
    g.mat('dark'); face(P(-deep, -W, -H), P(-deep, W, -H), P(-deep, -W, H), [1, 0, 0]);
    g.mat(mat); for (const k of [-1, 1]) { box([-.004, Math.min(k * a, k * (a - F)), -b], [STANDS, Math.max(k * a, k * (a - F)), b]); box([-.004, -a + F, Math.min(k * b, k * (b - F))], [STANDS, a - F, Math.max(k * b, k * (b - F))]); }
    if (foul) for (let i = 1, n = Math.round(2 * W / .028); i < n; i++) { const y = mix(-W, W, i / n); box([.002, y - .003, -H], [.009, y + .003, H]); }
    else for (let i = 0, n = Math.max(2, Math.round(2 * H / .026)); i < n; i++) { const z = mix(-H, H, (i + .5) / n), p = P(.004, -W, z + .010), q = P(.020, -W, z - .008); g.quad(p, sub(P(.004, W, z + .010), p), sub(q, p), {step: 1, back: !turn}); g.quad(p, sub(P(.004, W, z + .010), p), sub(q, p), {step: 1, back: turn}); }
  });
  return name;
}

// Second-class cabins: a brass plate with slots, a slide with the same slots before it and a
// knob to push it. The photographs of E 89 and E 90 show three walls and the overhead without
// any ventilator, so the one each cabin had sat over the door, where the branch comes out.
function slide(s, w, h) {
  const name = `ventilation/slide-${Math.round(w * 100)}x${Math.round(h * 100)}`;
  s.kind(name, {material: 'brass', label: 'Ventilator slide', evidence: 'Sale list of Olympic, 1935: twenty brass vent slides (lot 2875), seven brass sliding ventilators (lot 2830)', status: 'sister', ship: 'Olympic', note: 'Form of the slots inferred; place from the photographs of E 89 and E 90, which show none on the other walls.'}, g => {
    const a = w / 2 + .012, b = h / 2 + .012, n = Math.max(3, Math.round(w / .036)), gap = w / n; g.mat('brass'); g.box([-.022, -a, -b], [.004, a, b], {step: 1, skip: '-x'}); /* its ground fills the sunk field of a panel behind it */ g.box([.004, -w / 2, -h / 2 + .012], [.007, w / 2, h / 2 - .012], {step: 1, skip: '-x'});
    for (const k of [-1, 1]) g.box([.004, -w / 2, k * (h / 2 - .006) - .004], [.010, w / 2, k * (h / 2 - .006) + .004], {step: 1, skip: '-x'});
    g.mat('dark'); for (let i = 0; i < n; i++) g.quad([.0075, -w / 2 + gap * (i + .28), -h / 2 + .022], [0, gap * .44, 0], [0, 0, h - .044], {step: 1});
    g.mat('brass'); g.tube([[.007, 0, 0], [.024, 0, 0]], .006, 8); g.box([.022, -.009, -.009], [.028, .009, .009], {step: 1});
  });
  return name;
}

// A round grating that closes the foot of an upright neck. Form inferred.
function grille(g, [x, y, z], r) {
  const n = 12, ring = R => Array.from({length: n + 1}, (_, i) => [x + R * Math.cos(-i * 2 * Math.PI / n), y + R * Math.sin(-i * 2 * Math.PI / n)]);
  g.mat('dark'); g.loft([ring(r).map(([a, b]) => [a, b, z - .002]), ring(.001).map(([a, b]) => [a, b, z - .002])]);
  g.mat('passageDuct'); for (let y0 = -r + .03; y0 < r - .02; y0 += .04) { const w = Math.sqrt(r * r - y0 * y0); g.box([x - w, y + y0 - .006, z - .014], [x + w, y + y0 + .006, z - .003]); }
}

// The simplified fans of the plan data go, where real ones stand or none stood; the stokehold fans get their opening to the air shaft.
export const before = () => { clearSymbols(plan); clearHouseSymbols(plan);openShafts(plan, deckZ); };
export default function ventilation(s) {
  const root = 'ventilation', piles = new Map(), foulOf = e => e.flow === 'out' || /\/v-.*\/s$|-foul-|\/grating\//.test(e.id);
  s.part({id: root, name: 'Air for the rooms', parent: 'ship', material: 'passageDuct', evidence: PLANS, status: 'inferred', note: 'Trunks, risers and mouths of the electric fans; where each lies is inferred save the fans and shafts of the plans.'});
  const to = (p, how, x, id, draw) => { const k = `${p.d}/${how}/${foulOf(byId.get(id) ?? {id}) ? 'foul' : 'fresh'}-${Math.max(0, Math.floor(x / LONG))}`; if (!piles.has(k)) piles.set(k, {net: new Set(), draw: []}); const q = piles.get(k); q.net.add(id); q.draw.push(draw); };
  const turns = corners();
  for (const e of runs) {
    const shaft = SHAFT.test(e.id);
    if (!Array.isArray(e.size)) { const w = work(e), p = {d: deckOf(w.line.at(-1))}; /* The neck of a roof fan. Under a raised ceiling (smoking room, reading room, lounge) it ends in the roof: below that it would hang in the room. */ const under = placeOver('A', ...w.line.at(-1)), raised = under && showsAt('A', under, ...w.line.at(-1)) === 'flat', neck = raised ? [w.line[0], add(w.line[0], [0, 0, -.12])] : w.line, foot = neck.at(-1), joined = runs.some(o => [].concat(o.from)[0] === e.id);
      to(p, 'bare', w.line[0][0], e.id, g => { g.mat('passageDuct'); g.tube(neck, e.size / 2, 12); if (!raised && !joined) grille(g, foot, e.size / 2); }); continue; }
    const box = lengthened(fitted(e), turns.get(e.id)); if (e.flow !== 'out' && FANS.some(f => f.id === [].concat(e.from)[0])) box[0] = {...box[0], a: box[0].a.map(p => add(p, [0, 0, NECK])), from: add(box[0].from, [0, 0, NECK]), l: box[0].l - NECK, open: [false, box[0].open[1]]}; // drawn out from the mouth in house-fans.mjs
    const wood = legs(e, WOOD), ends = mouths.filter(m => [].concat(m.from)[0] === e.id && len(sub(m.at, box.at(-1).to)) < .02);
    box.forEach((leg, i) => { for (const p of parts(leg, shaft)) {
      if (p.how === 'none' || p.how === 'boxed' && !BOXES) continue; const x = mix(leg.from[0], leg.to[0], (p.t0 + p.t1) / 2), form = p.how === 'bare' ? bare : p.how === 'boxed' ? boxed : plain, l = p.how === 'boxed' ? wood[i] : leg;
      to(p, p.how, x, e.id, g => {
        form(g, l, p); if (p.how === 'boxed' && !steep(l.d)) { const up = above(p.d), r = p.shows === 'flat' ? null : 1; for (const k of [0, 1]) if (l.open[k] && (k ? p.t1 === 1 : p.t0 === 0) && (k || i)) { const q = at(l, k), z = r ? headAt(p.d, q[2][0]) - PANEL : deckZ(up, q[2][0], q[2][1]) - (p.below ?? .39); if (z > q[2][2]) { g.mat('firstCeiling'); shut(g, [[q[3][0], q[3][1], Math.max(z, q[0][2])], [q[2][0], q[2][1], Math.max(z, q[1][2])], q[2], q[3]], mul(l.d, k ? 1 : -1)); } } }
        else if (p.how !== 'boxed') for (const k of [0, 1]) if (l.open[k] && (k ? p.t1 === 1 : p.t0 === 0)) { g.mat(p.how === 'bare' ? 'passageDuct' : 'machPlate'); shut(g, at(l, k), mul(l.d, k ? 1 : -1)); }
      });
    } });
    void ends;
  }
  for (const o of deckOpenings()) for (const [p, above] of [[o.over, true], [o.under, false]]) if (p) to(p, 'bare', o.at[0], o.e.id, g => deckCoaming(g, o, above));
  // The mouths: on the end of their branch, or under a trunk that goes on.
  let none = 0;
  for (const m of mouths) {
    const e = byId.get([].concat(m.from)[0]); if (!e || !Array.isArray(e.size)) continue; const L = legs(e), p = mode(m.at); if (p.how === 'none') { none++; continue; }
    const foul = m.flow === 'out', first = p.how === 'boxed', last = L.at(-1), tail = len(sub(m.at, last.to)) < .02 && !steep(last.d), ring = roomOf(m.room).ring;
    // A branch that is not drawn may end up to 2.3 m within the room; its mouth is where it comes
    // through the wall, or in the ceiling under it if its trunk lies over the room itself. In mid
    // air the louvre hung there with neither wall nor trunk (note 176).
    const from = tail && p.how === 'boxed' && (foul || !SECOND.has(m.room)) ? comesIn(L, ring) : undefined, end = tail && from !== null, wall = from && !from.at ? from : null;
    const leg = end ? last : L.filter(l => !steep(l.d)).sort((a, b) => off(a, m.at) - off(b, m.at))[0] ?? last; if (steep(leg.d)) continue;
    const w = Math.min(.6, Math.max(.14, e.size[0] - .02)), h = Math.max(.09, Math.min(.3, end ? e.size[1] - .01 : .2)), deep = p.how === 'bare' ? DEEP : SHALLOW, W = end ? w : Math.min(.4, e.size[0] * .8), H = end ? h : Math.min(.2, e.size[0] * .7), slides = end && !foul && SECOND.has(m.room), n = slides ? slide(s, w, h) : kind(s, foul, first, W, H, !end, deep), grow = first ? WOOD : 0;
    const d = wall?.d ?? last.d, aim = end ? d : leg.d;
    const spot = wall ? add(wall.p, mul(d, .16)) : end ? add(last.to, mul(last.d, grow + .001)) : add(m.at, [0, 0, -e.size[1] / 2 - grow - .001]), turn = Math.atan2(aim[1], aim[0]);
    // A slide is a closed plate: the wall goes on behind it, but no moulding runs through it.
    // Where the trunk is not drawn the mouth goes back onto the wall or up to the ceiling it came through.
    const cut = slides ? holeFor(s, m.id, spot, turn, W + .028, H + .028, false, .002, first ? .35 : 0) : holeFor(s, m.id, spot, turn, W, H, !end, deep, deep === SHALLOW ? end ? .35 : .75 : 0);
    cut.within = o => inside(ring, o[0], o[1]); if (wall) cut.ahead = .45;
    to({d: p.d}, 'mouths', m.at[0], m.id, g => { cut.set = g.put(n, ...spot, turn); });
  }
  const FORM = {
    bare: ['Air trunks', 'passageDuct', `${H1598}: bare sheet-iron ducts with joint bands. ${PLANS}`, 'Way, size and straps inferred.'],
    boxed: ['Boxed air trunks', 'firstCeiling', PLANS, 'That a white box hid them under the ceiling is inferred.'],
    plain: ['Air shafts', 'machPlate', 'Shafts marked V on the plans of D and E beside the boiler casings', 'Plating inferred.'],
    mouths: ['Louvres and gratings', 'passagePaint', 'Shipbuilder 1911 p. 298, 299 for the system', 'Place and form inferred.'],
  };
  for (const [k, q] of piles) {
    const [d, how, rest] = k.split('/'), [way, n] = rest.split('-'), [name, material, evidence, note] = FORM[how];
    s.part({id: `${root}/${how === 'mouths' ? 'vent' : 'duct'}/${k.replaceAll('/', '-')}`, name: `${name}, ${way === 'foul' ? 'foul' : 'fresh'} air, ${d.length === 1 ? 'deck ' + d : d}, ${n * LONG} to ${(+n + 1) * LONG} m`, parent: root, material, evidence, status: 'inferred', note, region: how === 'plain' || d === 'boat' ? 'ship' : 'cabins-' + d, net: [...q.net]}, g => { for (const f of q.draw) f(g); });
  }
  // The fans under a deck: a small Sirocco with its motor, and a trunk that turns over from its
  // mouth to the neck in the deck, or up to the trunk over it. The one in the starboard porch
  // (24) is drawn by deck-walls.mjs, those on the roof by topside.mjs.
  for (const f of [...listOf('ventilation').values()].filter(e => e.what === 'fan' && /^air\/fan\/(reg-|c-fore-|c-aft$)/.test(e.id) && e.id !== 'air/fan/reg-24')) {
    const Q = .7, OFF = .66, [x, y, z] = f.joints.out, d = deckOf(f.at), floor = deckZ(d, x, y), room = placeOver(d, x, y), sits = t => { const c = Math.cos(t), v = Math.sin(t); return [[-.35, -.43], [.71, -.43], [-.35, .86], [.71, .86], [.2, 0]].filter(([a, b]) => placeOver(d, x + c * a - v * (b - OFF), y + v * a + c * (b - OFF)) === room).length; };
    const t = [0, 1, 2, 3].map(k => k * Math.PI / 2).sort((a, b) => sits(b) - sits(a))[0], go = [-Math.sin(t), Math.cos(t)], c = [x - go[0] * OFF, y - go[1] * OFF], o = [c[0] + go[0] * .32 * Q, c[1] + go[1] * .32 * Q], hi = floor + 1.27 * Q, turn = hi + .22;
    s.part({id: `${root}/fan/${f.id.split('/').slice(2).join('-')}`, name: `Electric fan ${f.id.split('/').at(-1).replace('reg-', 'number ')}, deck ${d}`, parent: root, material: 'passageDuct', evidence: `${f.evidence}. Form: H1526, Olympic, a Sirocco fan of the boat deck`, ...(f.status === 'sister' ? {status: 'sister', ship: 'Olympic'} : {status: 'inferred'}), note: 'Size, turn and the trunk that turns over are inferred.', region: 'cabins-' + d, net: [f.id]}, g => {
      g.put('prop/sirocco-fan', c[0], c[1], floor, t, {scale: [Q, Q, Q], with: {scale: Q}, stand: 'topside/fan', net: [f.id]});
      // From the mouth of the casing, .60 by .44 of a fan of size 1, drawn in to the trunk.
      g.mat('passageDuct'); { const ring = (a0, a1, b, h) => [[a0, -b], [a1, -b], [a1, b], [a0, b]].map(([a, s]) => [c[0] + go[0] * a + go[1] * s, c[1] + go[1] * a - go[0] * s, h]), m = .32 * Q; g.loft([ring(.02 * Q, .62 * Q, .22 * Q, floor + 1.262 * Q), ring(m - .151, m + .151, .151, floor + 1.262 * Q + .14)], {closeU: true, both: true, creaseCol: [0, 1, 2, 3]}); }
      for (const l of legs({id: f.id, sys: 'air', path: [[...o, hi - .04], [...o, turn], [x, y, turn], [x, y, z]], size: [.30, .30], side: [go[1], -go[0], 0], mitre: true})) g.loft([l.a, l.b].map(eight), {closeU: true, creaseCol: ALL8});
    });
  }
  houseFans(s, root, legs);
  void none; void ROUND;
}
function off(leg, p) { const v = sub(p, leg.from), t = Math.max(0, Math.min(leg.l, dot(v, leg.d))); return len(sub(v, mul(leg.d, t))); }
export const views = {
  'air-all': {name: 'All the air of the ship', group: 'Ventilation', eye: [150, -120, 75], target: [125, 0, 15], fov: 60},
};
