// The current of the passenger lifts, drawn from the list (crew/tools/lift-cables.mjs, `laid: lifts`): the two switch
// and fuse boxes, the last cable from there to each controller, and the end of each feeder in the head of its shaft.
// Typed here are only the faces of the walls and where the casing of a shaft begins, which the list does not have.
//
// The list has had the boxes in two places: on A deck and in the entrance under the gear, and (#3712) beside the gear
// itself. Both are in WALLS; the one that lies at the box of the list is taken. Everything else follows the list: a
// cable that passes no deck has no plate and no tube.
//
// Lead and return lie side by side, lead-covered, in clips. Through a deck they pass a steel tube filled with
// bitumen, with a plate above and below; where the second-class one stands free in the entrance, from the boat deck
// to the roof, it goes in a tube the whole way. At the controller it ends in a gland on the round box of
// hoist/rest.mjs (FEED).
import {add, cross, dot, mul, place, sub, unit} from '../core.mjs';
import {listOf, lineOf} from '../networks.mjs';
import {deckZ, headAt, roomOf} from '../plan.mjs';
import {passes, pointAt} from '../systems.mjs';
import {surface} from '../topside.mjs';
import {gland} from '../props/switch-fuse-box.mjs';
import {slab} from '../steering/shapes.mjs';
import {lift} from './numbers.mjs';

const LEAD = 'store/iron-japanned', IRON = 'store/black-paint-cast', WHITE = 'store/gloss-white', BRASS = 'store/brass-satin', TUBE = .0308, UP = [0, 0, 1], PI = Math.PI;
// wall: its face, on the axis that crosses it; turn: which way the box looks. `gear`: it hangs beside the gear, cables
// go down that wall. `rise`: the feeder is drawn from this height, where the casing of the shaft begins; `shaft`: faces
// it is clipped to in there, as [from height, toward, face]. Read off the drawn walls.
const WALLS = {
  'el/box/lifts-first': [{wall: 170.649, turn: PI}, {wall: 2.948, turn: -PI / 2, gear: true, rise: 27.40, shaft: [27.40, [0, 1, 0], 3.003]}],
  'el/box/lift-second': [{wall: -3.22, turn: -PI / 2}, {wall: -1.0, turn: PI / 2, gear: true, rise: 29.45, shaft: [29.45, [1, 0, 0], 61.89]}],
};
const crossed = w => w.turn === PI ? 0 : 1, atWall = w => at => Math.abs(at[crossed(w)] - w.wall);
export const BOXES = [
  {id: 'el/box/lifts-first', of: 'first', ways: 3, lifts: ['first-0', 'first-1', 'first-2']},
  {id: 'el/box/lift-second', of: 'second', ways: 1, lifts: ['second']},
].map(b => { const e = listOf('electrical').get(b.id), on = e && WALLS[b.id].find(w => atWall(w)(e.at) < .2 && (e.at[2] > deckZ('boat', e.at[0]) + 1) === !!w.gear); if (e && !on) console.warn(`hoist/feeds.mjs: no wall known at ${b.id}, ${e.at}: not drawn`); return {...b, ...on, stands: !!on}; });
export const cableOf = id => 'el/deck/cable/lift-' + id;
export const feederOf = b => listOf('electrical').get(b.id).from[0];
export const offOf = b => +atWall(b)(listOf('electrical').get(b.id).at).toFixed(4);
// Where each cable meets the box: [metres along the wall, up or back, breadth of both leads]; the feeder first.
export function leadsOf(b) {
  const at = listOf('electrical').get(b.id).at, along = [-Math.sin(b.turn), Math.cos(b.turn), 0], one = (run, end) => { const w = lineOf(run), L = end ? [...w.line].reverse() : w.line; return [+dot(sub(L[0], at), along).toFixed(4), Math.abs(sub(L[1], L[0])[2]) > .01 ? 'up' : 'back', listOf('electrical').get(run).strand]; };
  return [one(feederOf(b), true), ...b.lifts.map(id => one(cableOf(id)))];
}
// Axes with Z along d.
const axis = (o, d) => { const Z = unit(d), X = unit(cross(Math.abs(Z[2]) > .9 ? [0, 1, 0] : UP, Z)), Y = cross(Z, X); return {X, Y, Z, o, flip: false}; };

// Where a run goes through the boat deck or the roof: {z0, z1, p}, from the head of the room below to the floor above.
export function holesOf(run) {
  const w = lineOf(run), out = passes(w).filter(c => !c.open && c.name === 'deck boat').map(c => ({what: c.name, p: c.p, z0: headAt('A', c.p[0]), z1: deckZ('boat', c.p[0])}));
  for (let i = 1; i < w.line.length; i++) { // the roof of the second-class entrance
    const [a, b] = [w.line[i - 1], w.line[i]]; if (a[0] < 58.9 || a[0] > 62.5 || Math.abs(a[1]) > 1) continue; const f = surface(a[0], a[1]); if (a[2] > f || b[2] <= f) continue; const t = (f - a[2]) / (b[2] - a[2]);
    out.push({what: 'roof', p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, f], z0: deckZ('boat', a[0]) + roomOf('second-house').height - .004 /* its ceiling, over the beams */, z1: f}); break;
  }
  return out;
}
// On which side of the line each lead lies, carried along it from the box without a twist; at the box side by side along the wall.
function sidesOf(w, along, fromEnd) {
  const n = w.line.length, out = Array(n), dir = i => unit(sub(w.line[Math.min(n - 1, i + 1)], w.line[Math.max(0, i - 1)])); let now = along;
  for (let k = 0; k < n; k++) { const i = fromEnd ? n - 1 - k : k, d = dir(i); now = out[i] = unit(sub(now, mul(d, dot(now, d)))); } return out;
}
const sideAt = (w, S, m) => { const {i, dir} = pointAt(w, m), n = S[i - 1]; return unit(sub(n, mul(dir, dot(n, dir)))); };
// Both leads of the stretch from a to b.
function pair(g, w, S, a, b, r) {
  const L = [[], []], see = (p, n) => { L[0].push(add(p, mul(n, r))); L[1].push(sub(p, mul(n, r))); };
  see(pointAt(w, a).p, sideAt(w, S, a)); for (let i = 0; i < w.line.length; i++) if (w.along[i] > a + 1e-6 && w.along[i] < b - 1e-6) see(w.line[i], S[i]); see(pointAt(w, b).p, sideAt(w, S, b));
  for (const l of L) g.tube(l, r, 7, {caps: true});
}
// A clip about both leads at h, which run along dir and lie to either side along n, and a flat iron from it to what
// carries it: `gap` metres away, toward `to`.
function clip(g, h, dir, n, to, gap, r) {
  const X = n, Y = cross(dir, n); g.mat(BRASS); g.at({X, Y, Z: dir, o: h, flip: false}, () => g.box([-2 * r - .003, -r - .003, -.010], [2 * r + .003, r + .003, .010], {bevel: .001}));
  const a = Math.abs(dot(to, n)) > .7 ? 2 * r : r; if (gap - a < .004) return; const D = unit(sub(dir, mul(to, dot(dir, to))));
  g.mat(LEAD); g.at({X: cross(D, to), Y: D, Z: to, o: h, flip: false}, () => { g.box([-.012, -.002, a], [.012, .002, gap]); g.box([-.012, -.022, gap - .004], [.012, .022, gap]); });
}
// Plate round a tube, four bolts in it; its back at z, its face up or down.
function plate(g, x, y, z, up, R = .075) { const c = (R + TUBE + .010) / 2, b = Math.min(.008, (R - TUBE - .010) / 2 - .001); g.at(up ? place(x, y, z) : {X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [x, y, z], flip: false}, () => { g.mat(IRON); g.turn([[R, 0], [R, .005], [R - .002, .007], [TUBE + .006, .007], [TUBE + .006, .012], [TUBE - .001, .012]], 20); g.mat('black'); g.turn([[TUBE, .009], [0, .010]], 20) /* the bitumen in the tube */; g.mat(LEAD); for (let k = 0; k < 4; k++) { const a = (k + .5) * PI / 2; g.at(place(c * Math.cos(a), c * Math.sin(a), .007), () => g.turn([[b, 0], [b, .005], [0, .006]], 6)); } }); }

// What stands on each deck: metres along the run, [from, to], by the height of the line.
function split(w, holes) { const z = [...holes.map(h => (h.z0 + h.z1) / 2), 99], out = z.map(() => null); let from = 0; for (let k = 0; k < z.length; k++) { let to = w.length; for (let i = 1; i < w.line.length; i++) if (w.along[i] > from && w.line[i][2] > z[k]) { const [a, b] = [w.line[i - 1], w.line[i]]; to = w.along[i - 1] + (w.along[i] - w.along[i - 1]) * (z[k] - a[2]) / (b[2] - a[2]); break; } out[k] = [from, to]; from = to; } return out; }
// Where the run last comes up through the height z.
function risesAt(w, z) { for (let i = w.line.length - 1; i > 0; i--) { const [a, b] = [w.line[i - 1], w.line[i]]; if (a[2] <= z && b[2] > z) return w.along[i - 1] + (w.along[i] - w.along[i - 1]) * (z - a[2]) / (b[2] - a[2]); } return 0; }
// The way to the face of a wall that is crossed by axis k: [toward, gap].
const toward = (p, k, face) => { const d = face - p[k], v = [0, 0, 0]; v[k] = Math.sign(d); return [v, Math.abs(d)]; };

// The three cables of the first class cross the gear room .10 over its floor, between the door and the box. A cover of
// chequered plate lies over them, screwed to bars that stand between the cables; a sloping plate leads up to it on
// either side, left open where a cable turns off to its machine. Inferred: no picture of this room is known.
// {x0, x1: the level top; z; y0, y1: its length; slope: breadth of a sloping plate; off: [y, x] where each cable turns off}
export function coverOf(b) {
  if (!b.gear || b.lifts.length < 2) return null; const off = b.lifts.map(id => { const p = listOf('electrical').get(cableOf(id)).path, q = p.at(-2); return [q[1], q[0], q[2]]; }), xs = off.map(o => o[1]), ys = off.map(o => o[0]);
  return {x0: Math.min(...xs) - .07, x1: Math.max(...xs) + .07, z: off[0][2] + .021 /* over the clips */, y0: Math.min(...ys) - .075, y1: b.wall - .15, slope: .19, off};
}
export const floorAt = x => deckZ('boat', x) + .004;
function cover(g, c) {
  const T = .007, gap = .055, F = {X: [1, 0, 0], Y: UP, Z: [0, -1, 0], o: [0, 0, 0], flip: false}, under = c.z - T, bends = .13, bar = (x, a, z) => { if (z - a > .05) g.box([x - .005, a, floorAt(x)], [x + .005, z, under], {step: .6}); };
  // Lengths between ys, without the places where cables turn off to machines aft of x.
  const free = (a, z, x, up) => { let list = [[a, z]]; for (const [y, from] of c.off) if (from > x) list = list.flatMap(([p, q]) => [[p, Math.min(q, y - gap)], [Math.max(p, y + (up ? bends : gap)), q]].filter(([m, n]) => n - m > .03)); return list; };
  g.step = .6; g.mat('machPlate'); const xs = [...c.off.map(o => o[1])].sort((a, b) => a - b);
  for (const x of [c.x0 + .008, ...xs.slice(1).map((v, i) => (v + xs[i]) / 2)]) for (const [a, z] of free(c.y0, c.y1, x, true)) bar(x, a, z); bar(c.x1 - .008, c.y0, c.y1);
  g.box([c.x0 + .013, c.y0, floorAt(c.x0)], [c.x1 - .013, c.y0 + .008, under]); // closed at its end
  const n = 4, L = (c.y1 - c.y0) / n; for (let i = 0; i < n; i++) { const a = c.y0 + i * L + .0015, z = c.y0 + (i + 1) * L - .0015; g.mat('machCheck'); g.box([c.x0, a, under], [c.x1, z, c.z], {bevel: .0015}); g.mat(LEAD); for (const x of [c.x0 + .025, c.x1 - .025]) for (const y of [a + .05, z - .05]) g.at(place(x, y, c.z - .0005), () => g.turn([[.009, 0], [.009, .0012], [0, .002]], 10)); }
  g.mat('machCheck'); for (const side of [-1, 1]) { const x = side < 0 ? c.x0 - .001 : c.x1 + .001, e = x + side * c.slope, pts = [[x, c.z - .001], [x, c.z - .001 - T], [e - side * .012, floorAt(e)], [e, floorAt(e)]]; for (const [a, z] of side < 0 ? free(c.y0, c.y1, x, false) : [[c.y0, c.y1]]) g.at(F, () => slab(g, pts, -z, -a, {step: .6})); }
}

export function liftFeeds(s) {
  const L = listOf('electrical'), how = b => ({evidence: L.get(b.id).evidence, status: 'inferred', material: LEAD});
  for (const b of BOXES) { if (!b.stands) continue; const e = L.get(b.id), root = 'ways/lift-' + b.of, inner = 'inner-ways-lift-' + b.of, along = [-Math.sin(b.turn), Math.cos(b.turn), 0], face = [...e.at]; face[crossed(b)] = b.wall;
    const leads = leadsOf(b).map(([y, way, r]) => `${Math.round(y * 1000)}${way}${Math.round(r * 1e4)}`).join('_'), port = leadsOf(b)[1][0] > leadsOf(b).at(-1)[0];
    s.part({id: root + '/switch-box', name: b.ways > 1 ? 'Switch and fuse box of the three lifts' : 'Switch and fuse box of the lift', parent: root, region: b.gear ? inner : 'cabins-A', ...how(b), material: IRON, net: [b.id], note: e.note}, g => g.put('prop/switch-fuse-box', ...face, b.turn, {with: {ways: b.ways, off: offOf(b), leads, first: port ? 'port' : 'starboard'}, net: b.id}));
    const onWall = p => b.gear && Math.abs(p[crossed(b)] - b.wall) < .2 ? toward(p, crossed(b), b.wall) : null;
    const holds = (g, w, S, a, to, r, carrier) => { for (const c of w.holds) { if (c.at < a + .05 || c.at > to - .05) continue; const d = pointAt(w, c.at).dir, got = carrier(c.p, d); if (got) clip(g, c.p, d, sideAt(w, S, c.at), ...got, r); } };
    for (const id of b.lifts) { const run = cableOf(id), c = L.get(run); if (!c) continue; const w = lineOf(run), S = sidesOf(w, along), holes = holesOf(run), parts = split(w, holes), r = c.strand / 2, net = [run, 'el/lift/' + id];
      for (const [k, [a, to]] of parts.entries()) { const last = k === parts.length - 1, where = ['A deck', id === 'second' && k === 1 ? 'the entrance on the boat deck' : 'the gear'][Math.min(k, 1)];
        s.part({id: `${root}/feed-${id}-${k}`, name: `Cable of the lift, ${last ? 'at the controller' : where}`, parent: root, region: last ? inner : k ? 'cabins-boat' : 'cabins-A', ...how(b), evidence: c.evidence, net: last ? net : [run], note: c.note}, g => {
          g.step = .5; g.mat(LEAD); pair(g, w, S, a, to, r);
          // The tube stands with the stretch over its deck; it is a whole pipe where the cable stands free.
          if (k) { const h = holes[k - 1], [px, py] = h.p; plate(g, px, py, h.z1 + .001, true);
            if (!last) { const n = holes[k]; g.mat(WHITE); g.tube([[px, py, h.z1], ...w.line.filter(p => p[2] > h.z1 + .3 && p[2] < n.z0 - .3) /* it leans .03 on the way */, [n.p[0], n.p[1], n.z0]], TUBE, 14); plate(g, n.p[0], n.p[1], n.z0 - .001, false); } }
          else if (holes.length) { const [px, py] = holes[0].p; plate(g, px, py, holes[0].z0 - .001, false); }
          holds(g, w, S, a, to, r, (p, d) => onWall(p) ?? (Math.abs(d[2]) > .8 ? null /* on its way up it hangs in the gland or the tube */ : last ? toward(p, 2, b.of === 'second' ? surface(p[0], p[1]) : deckZ('boat', p[0])) : toward(p, 2, headAt('A', p[0]) - .002)));
          if (last) { const n = w.line.length, d = unit(sub(w.line[n - 1], w.line[n - 2])), o = sub(w.line[n - 1], mul(d, .055)); g.mat(BRASS); g.at(axis(o, mul(d, -1)), () => gland(g, 2 * r, 14)); }
        });
      } }
    const lid = coverOf(b); if (lid) s.part({id: root + '/floor-cover', name: 'Chequered cover on the floor of the gear room', parent: root, region: inner, ...how(b), material: 'machCheck', evidence: 'The way from the door to the box crosses the three cables', note: 'Cover, its height and its plates are inferred.'}, g => cover(g, lid));
    // The feeder comes up inside the shaft. Its end is drawn, from the casing of the shaft head to the gland of the box.
    if (!b.rise) continue; const run = feederOf(b), c = L.get(run); if (!c?.path) continue; const w = lineOf(run), S = sidesOf(w, along, true), r = c.strand / 2, holes = holesOf(run), h = holes.at(-1), start = risesAt(w, b.rise), cut = h ? split(w, [h])[0][1] : start;
    for (const [k, [a, to]] of [[start, cut], [cut, w.length]].entries()) { if (to - a < .01) continue;
      s.part({id: `${root}/feeder-${k}`, name: `Feeder of the ${b.ways > 1 ? 'lifts, ' : 'lift, '}${k ? 'to the box' : 'head of the shaft'}`, parent: root, region: k ? inner : b.of === 'second' ? 'cabins-boat' : 'cabins-A', ...how(b), evidence: c.evidence, net: [run], note: c.note}, g => {
        g.step = .5; g.mat(LEAD); pair(g, w, S, a, to, r); if (h) plate(g, h.p[0], h.p[1], k ? h.z1 + .001 : h.z0 - .001, !!k, .055 /* the walls stand close */);
        const [from, v, f] = b.shaft, axisOf = v.findIndex(Boolean);
        holds(g, w, S, a, to, r, p => k ? onWall(p) : p[2] > from ? toward(p, axisOf, f) : null);
      }); }
  }
}
