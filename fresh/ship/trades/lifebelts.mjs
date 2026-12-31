// The lifebelts in the sleeping rooms: one for each berth, put where the witnesses found them.
//
// There is no list of places here. This trade comes last, looks at what stands in a room, and
// lays the belts on it: on the wardrobe, on a rack that hangs there already, or on a light rack
// of battens of its own under the beams, over the foot of a berth. So the makers of the cabins
// may move everything about; the belts follow. Evidence by class: crew/props/lifebelt.md.
//
//   A wardrobe is a thing whose kind has `wardrobe` in its name, a rack one called rack-*,
//   *-rack* or */rack. A joint `belts: [x, y, z]` on either says where the top is, if it is
//   not simply its highest point.
//
// Only sizes of things are read (kinds, runs, the plan), never triangles, so a ship drawn
// without its mesh gets the same belts.
import {rooms, roomOf, inside, itemsIn, above} from '../plan.mjs';
import {beam} from '../section.mjs';
import {facing, pillarsOn} from '../steel.mjs';
import {over} from '../overhead.mjs';
import {LUGGAGE} from './lower-third.mjs';
import {CORK, HALF, SHOULDER, STACK} from '../props/lifebelt.mjs';
import {classOf, pictured} from '../../crew/owed.mjs';
import {readFileSync} from 'node:fs';

const places = new Map(JSON.parse(readFileSync(new URL('../../crew/runs/fittings.json', import.meta.url), 'utf8')).places.map(p => [p.room, p.berths ?? 0]));
export const berths = r => places.get(r.id) ?? 0;

const LONG = CORK + SHOULDER, WIDE = 2 * HALF + .014, HIGH = .120, AIR = .012; // a folded belt with its tapes, and what is left free round it
const RACK = {deep: .021, above: .028, wide: .44, slats: 5};
export const TIERS = 3;             // no higher heap: the hand has to reach the top one

// Where they lay, class by class, and how that is known.
export const KNOWN = {
  first: {status: 'inferred', ship: 'Titanic', evidence: 'Testimony: Etches, US inquiry day 9, "on top of the wardrobes and on top of the racks"; Woolner, day 10, from the top of the wardrobe; Crawford, day 1', note: 'The place is testimony. One to a berth is the certificate; how they lay is inferred.'},
  second: {status: 'inferred', ship: 'Titanic', evidence: 'Beesley, The Loss of the S.S. Titanic, 1912: he took his from the top of the wardrobe; Greenwich 20503, Olympic E 89, battens under the beams over the berth', note: 'The wardrobe is testimony, the rack of battens is read from a picture of the sister ship.'},
  third: {status: 'sister', ship: 'Olympic', evidence: 'Historic England BL24990/053, third-class cabin of Olympic: a rack of battens under the beams over the upper berth. Hart, British inquiry, 9885: belts in the cabins', note: 'The rack is in the picture; that the belts lay on it is inferred, after Niagara 1913 (Greenwich 20729).'},
  crew: {status: 'inferred', ship: 'Titanic', evidence: 'Testimony: Shiers, British inquiry, 4595 and 4689, belts on the rack; Rule, 6393, eight for eight men in the cabin; Johnson, 3676, one for every steward', note: 'The rack is testimony; its form is that of the third-class cabins of Olympic.'},
};
KNOWN.convertible = KNOWN.second; KNOWN.uncertain = {...KNOWN.second, note: 'The class of the room is not known.'};
// More belts than berths, where a witness counted them. Children's belts are not known on board.
export const COUNTED = {'cabin-b-84': {more: 1, evidence: 'Etches, US inquiry day 9: three belts for Mr Guggenheim and his secretary, B-82 and B-84'}};
const RACKS = /(^|\/)(rack|[a-z-]*-rack(-[a-z]+)?|rack-[a-z-]+)(?=$|[@!^])/, NO = /plate|cup|glass|towel|tool|wine|knife|dish|coat|hose|bottle/;

const hash = (...v) => { let h = 2166136261; for (const c of v.join('/')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return ((Math.imul(h, 2246822519) >>> 0) % 10000) / 5000 - 1; };
const turned = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// --- boxes that stand about in the room --------------------------------------------
// {x, y, a: turn, hx, hy: half sizes, z0, z1}. Two of them meet if no side of either parts them.
const corners = b => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [u, v] = turned(i * b.hx, j * b.hy, b.a); return [b.x + u, b.y + v]; });
export function meet(a, b, air = 0) {
  if (a.z0 >= b.z1 + air || b.z0 >= a.z1 + air) return false;
  if (Math.hypot(a.x - b.x, a.y - b.y) > Math.hypot(a.hx, a.hy) + Math.hypot(b.hx, b.hy) + air) return false;
  const A = corners(a), B = corners(b);
  for (const t of [a.a, a.a + Math.PI / 2, b.a, b.a + Math.PI / 2]) { const c = Math.cos(t), s = Math.sin(t), p = A.map(q => q[0] * c + q[1] * s), r = B.map(q => q[0] * c + q[1] * s); if (Math.min(...p) >= Math.max(...r) + air || Math.min(...r) >= Math.max(...p) + air) return false; }
  return true;
}
function boxOf(s, set) {
  const k = s.kinds.byId.get('kind/' + set.kind), [sx, sy, sz] = set.scale, m = [(k.lo[0] + k.hi[0]) / 2 * sx, (k.lo[1] + k.hi[1]) / 2 * sy], [u, v] = turned(...m, set.turn);
  return {kind: set.kind, rec: k, x: set.p[0] + u, y: set.p[1] + v, a: set.turn, hx: (k.hi[0] - k.lo[0]) / 2 * Math.abs(sx), hy: (k.hi[1] - k.lo[1]) / 2 * Math.abs(sy), z0: set.p[2] + k.lo[2] * sz, z1: set.p[2] + (k.joints?.belts?.[2] ?? k.hi[2]) * sz};
}
// Pipes, ducts and wires, as boxes along each leg.
function legs(s) {
  const out = [];
  for (const t of s.ties) {
    if (!t.path) continue; const [w, h] = Array.isArray(t.size) ? [t.size[0], t.size[1] ?? t.size[0]] : [t.d ?? t.w ?? .03, t.d ?? t.h ?? .03], r = Math.max(w, h) / 2;
    // A leg that slopes is cut short, or its box would fill the whole room it rises through.
    for (let i = 1; i < t.path.length; i++) for (let p = t.path[i - 1], q = t.path[i], n = Math.abs(q[2] - p[2]) > .05 && Math.hypot(q[0] - p[0], q[1] - p[1]) > .05 ? Math.ceil(Math.hypot(...q.map((v, k) => v - p[k])) / .3) : 1, j = 0; j < n; j++) { const [a, b] = [j / n, (j + 1) / n].map(w => p.map((v, k) => v + (q[k] - v) * w)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); out.push({kind: t.id, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, a: Math.atan2(b[1] - a[1], b[0] - a[0]), hx: l / 2 + r, hy: r, z0: Math.min(a[2], b[2]) - r, z1: Math.max(a[2], b[2]) + r}); }
  }
  return out;
}
const CELL = 2;
function grid(boxes) {
  const m = new Map();
  for (const b of boxes) { const r = Math.hypot(b.hx, b.hy); for (let i = Math.floor((b.x - r) / CELL); i <= Math.floor((b.x + r) / CELL); i++) for (let j = Math.floor((b.y - r) / CELL); j <= Math.floor((b.y + r) / CELL); j++) { const k = i + ',' + j; m.has(k) ? m.get(k).push(b) : m.set(k, [b]); } }
  return ([x0, y0, x1, y1], z0, z1) => { const out = new Set(); for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (const b of m.get(i + ',' + j) ?? []) if (b.z1 > z0 && b.z0 < z1) out.add(b); return [...out]; };
}

// --- the rule ------------------------------------------------------------------------
// The belts of one room: [{x, y, z, turn, on}], the racks to be made for them, and how many found no place.
export function lay(R, need, about, kind) {
  // The lowest the ceiling comes: bare beams, or their casings where the passengers paid for them (section.mjs).
  const steel = x => plating(R, x) - beam(R.d, x) - (kind === 'first' || kind === 'convertible' ? .036 : 0), out = [], own = [], near = R.ring.map((p, i) => [p, R.ring[(i + 1) % R.ring.length]]);
  // The way in at each door, a step deep.
  const doors = R.walls.flatMap(w => w.openings.filter(o => o.type === 'door').map(o => { const m = (o.a + o.b) / 2 / w.length; return {x: w.p[0] + (w.q[0] - w.p[0]) * m, y: w.p[1] + (w.q[1] - w.p[1]) * m, a: Math.atan2(w.q[1] - w.p[1], w.q[0] - w.p[0]), hx: (o.b - o.a) / 2, hy: .32, z0: R.z - .1, z1: R.z + o.hi + .02}; }));
  // In the room, clear of its walls, and of everything else but what it lies on.
  const fits = (b, on, air = AIR) => {
    if (!corners(b).every(p => inside(R.ring, ...p) && near.every(([p0, q0]) => { const l = Math.hypot(q0[0] - p0[0], q0[1] - p0[1]), t = ((p[0] - p0[0]) * (q0[0] - p0[0]) + (p[1] - p0[1]) * (q0[1] - p0[1])) / l; return t < 0 || t > l || Math.abs((p[0] - p0[0]) * (q0[1] - p0[1]) - (p[1] - p0[1]) * (q0[0] - p0[0])) / l > .048; }))) return false;
    if (b.z1 > steel(b.x) - .008) return false;
    if (doors.some(d => b.z0 < d.z1 && meet(b, d))) return false;
    if (process.env.LIFEBELTS === R.id) for (const o of about) if (o !== on && meet(b, o, air)) console.log(R.id, on?.kind, 'meets', o.kind, o.z0.toFixed(2), o.z1.toFixed(2));
    return !about.some(o => o !== on && o !== on.over && meet(b, o, air)) && !out.some(o => o.box !== on && o.on !== on && meet(b, o.box, air)) && !own.some(o => o !== on && meet(b, o, air));
  };
  // Ways to lay belts on a flat top of l by d: along it, or across it with the shoulders hanging over.
  const ways = (l, d) => {
    const list = [];
    for (const across of [false, true]) {
      const [u, v] = across ? [WIDE, LONG] : [LONG, WIDE], n = Math.max(1, Math.floor((l + .02) / (u + AIR))), m = across ? 1 : Math.max(1, Math.floor((d + .02) / (v + AIR)));
      if (u > l + .02 || (across ? CORK : v) > d + .05) continue;
      const spots = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) spots.push([(i - (n - 1) / 2) * (u + AIR), across ? d / 2 - CORK / 2 + SHOULDER / 2 :(j - (m - 1) / 2) * (v + AIR) , across]);
      list.push(spots);
    }
    return list;
  };
  // `top`: {x, y, a, hx, hy, z}: x is its depth, out of the wall; y its breadth.
  const fill = (top, on, want, tiers) => {
    let best = [];
    for (const spots of ways(2 * top.hy, 2 * top.hx)) {
      const got = [];
      for (let t = 0; t < tiers && got.length < want; t++) for (const [i, [b, a, across]] of spots.entries()) {
        if (got.length >= want) break;
        if (t && !got.some(q => q.i === i && q.t === t - 1)) continue; // nothing under it
        const [u, v] = turned(a, b, top.a), k = [R.id, on.kind, i, t], small = spots.length > 1 ? .012 : .06, z = top.z + .001 + t * STACK;
        // A little askew, as a steward lays things; straight, if that is what fits.
        for (const loose of [1, .4, 0]) {
          // Across, the neck looks out over the front; along, either way.
          const turn = top.a + (across ? Math.PI / 2 : hash(...k, 'way') > 0 ? Math.PI : 0) + loose * small * hash(...k, 'turn'), [e, f] = turned(across ? 0 : loose * .008 * hash(...k, 'x'), loose * .008 * hash(...k, 'y'), top.a);
          const box = {x: top.x + u + e, y: top.y + v + f, a: turn, hx: WIDE / 2, hy: LONG / 2, z0: z, z1: z + HIGH};
          if (fits(box, on, .004)) { got.push({i, t, x: box.x, y: box.y, z, turn, box, on}); break; }
        }
      }
      const high = g => Math.max(0, ...g.map(q => q.t)); if (got.length > best.length || got.length === best.length && high(got) < high(best)) best = got;
    }
    out.push(...best); return best.length;
  };
  let left = need;
  const tops = about.filter(o => /wardrobe/i.test(o.kind) && !/lamp|knob|handle/.test(o.kind) && inside(R.ring, o.x, o.y) && o.z1 > R.z + 1.4 && o.z1 < R.z + R.height), racks = about.filter(o => RACKS.test(o.kind) && !NO.test(o.kind) && inside(R.ring, o.x, o.y) && o.z1 > R.z + 1.3);
  const all = [...tops, ...racks];
  // First one heap on each, then higher heaps.
  for (let t = 1; t <= TIERS && left; t++) for (const o of all) { if (!left) break; const had = out.filter(q => q.on === o); for (const q of had) out.splice(out.indexOf(q), 1); left += had.length; left -= fill({x: o.x, y: o.y, a: o.a, hx: o.hx, hy: o.hy, z: o.z1}, o, left, t); }
  if (!left) return {belts: out, racks: own, left};
  // A rack of its own over the foot of each berth: by the plan's berths, or by whatever bed now stands in its stead.
  const stands = about.filter(o => Math.abs(o.z0 - R.floor(o.x)) < .5 && /(^|\/)(berths?|bunks?|crew-bunks|bed|bedstead|cot|steerage|singleRack|sofaBerth)(-[a-z0-9-]+)?(?=$|[@!^])/.test(o.kind) && !/bedding|lamp|curtain/.test(o.kind) && Math.max(o.hx, o.hy) > .8 && inside(R.ring, o.x, o.y)), beds = stands.length ? stands : itemsIn(R.id).filter(i => i.length > 1.6).map(i => ({kind: i.kind, x: i.x, y: i.y, a: i.angle, hx: i.length / 2, hy: i.breadth / 2, z0: R.z, z1: R.z + i.height}));
  const order = beds.map(b => b.hx >= b.hy ? b : {...b, a: b.a + Math.PI / 2, hx: b.hy, hy: b.hx, was: b});
  for (let t = 1; t <= 2 && left; t++) for (const [i, b] of order.entries()) {
    if (!left) break; const share = Math.min(left, Math.max(1, Math.ceil(left / (order.length - i)))), base = b.was ?? b;
    let made = null;
    // Over the foot, the head, or the middle; shorter if need be; lower only if something hangs there.
    for (const n of [...new Set([Math.min(2, share), 1])]) { for (const down of [0, .10, .20, .32]) { for (const side of [1, -1, 0]) {
      const hx = n * (LONG + AIR) / 2 + .02, room = b.hx - .06 - hx; if (room < -.02) continue; const [u, v] = turned(side * Math.max(0, room), 0, b.a);
      // The bed itself may not reach up into it: its posts stand at the corners, outside.
      const x = b.x + u, y = b.y + v, z = steel(x) - .008 - HIGH - RACK.above - down; if (z < R.floor(x) + 1.62) continue;
      const box = {kind: 'lifebelts/rack', over: base, x, y, a: b.a, hx, hy: Math.min(RACK.wide / 2, b.hy - .05), z0: z - RACK.deep, z1: z}, whole = {...box, z1: z + HIGH + .01};
      if (box.hy < WIDE / 2 - .02 || !fits(whole, base)) continue;
      // What carries it goes up from there to the steel: that too has to be clear of the lamp and of all else
      // (the owner's note 80: only the rack itself was asked about, and a strap went through the lamp).
      const legs = [-1, 1].map(e => legAt(R, box, e, o => !about.some(q => q !== base && !LUGGAGE_RACK.test(q.kind) && (t === 1 || /lamp|rack|grab/.test(q.kind)) /* on the second round it may touch a wall's batten or a bunk's post, never these */ && meet(o, q, .006)) && !out.some(q => meet(o, q.box, 0)) && !own.some(q => meet(o, q, 0)), about)); if (legs.some(l => !l)) continue;
      made = {...box, legs}; break;
    } if (made) break; } if (made) break; }
    if (!made) continue;
    own.push(made); const got = fill({x: made.x, y: made.y, a: made.a + Math.PI / 2, hx: made.hy, hy: made.hx, z: made.z1}, made, share, 1);
    if (got) left -= got; else own.pop();
  }
  return {belts: out, racks: own, left};
}

// --- in the ship ------------------------------------------------------------------------
export let report = null;
export default s => {
  s.part({id: 'lifebelts', name: 'Lifebelts', parent: 'ship', material: 'store/linen-white', evidence: 'British report 1912, p. 19: 3,560 belts, distributed throughout all the sleeping accommodation', status: 'inferred', region: 'cabins'});
  // Battens a metre long, stretched along; two bearers a metre deep, stretched across; and the straps that carry them.
  const wood = {material: 'store/enamel-white', evidence: 'Historic England BL24990/053, Olympic; the same in Greenwich 20685, Missanabie 1914', status: 'sister', ship: 'Olympic', note: 'Four or more white battens fore and aft under the beams, over the upper berth. Sizes by eye; straps inferred.'};
  s.kind('lifebelts/rack', {label: 'Rack of battens for lifebelts', ...wood}, g => { g.step = 9; g.mat(wood.material); const w = RACK.wide / 2; for (let i = 0; i < RACK.slats; i++) { const y = -w + .022 + i * (2 * w - .044) / (RACK.slats - 1); g.box([-.5, y - .022, -.012], [.5, y + .022, 0], {bevel: .002}); } });
  s.kind('lifebelts/bearer', {label: 'Bearer of the rack', ...wood}, g => { g.step = 9; g.mat(wood.material); g.box([-.016, -RACK.wide / 2, -RACK.deep - .012], [.016, RACK.wide / 2, -.012], {bevel: .002}); });
  s.kind('lifebelts/strap', {label: 'Iron strap of the rack', ...wood}, g => { g.step = 9; g.mat(wood.material); g.box([-.0125, -.0025, 0], [.0125, .0025, 1], {bevel: 0}); });
  if (!s.props) return;
  // What is taller than a deck, such as the gear of a funnel, is one box for miles of guys: it says nothing of a room.
  const things = s.placed.filter(p => { const k = s.kinds.byId.get('kind/' + p.kind); return k && Number.isFinite(k.lo[0]); }).map(p => boxOf(s, p)).filter(b => b.z1 - b.z0 < 3.4), look = grid([...things, ...legs(s)]);
  report = {rooms: 0, belts: {}, on: {wardrobe: 0, rack: 0, own: 0}, racks: 0, left: {}, stood: 0};
  const list = new Map();
  for (const r of rooms) {
    const c = classOf(r.purpose), n = c && !pictured(r) ? berths(r) + (COUNTED[r.id]?.more ?? 0) : 0; if (!n) continue;
    const R = roomOf(r.id), about = [...look([R.box[0] - .1, R.box[1] - .1, R.box[2] + .1, R.box[3] + .1], R.z - .1, R.z + R.height + .1), ...girdersOf(R), ...pillarsOf(R)], here = about.filter(o => /\/lifebelt(?!-)/.test(o.kind) && inside(R.ring, o.x, o.y)).length;
    const q = lay(R, Math.max(0, n - here), about, c); report.rooms++; report.stood += here;
    report.belts[c] = (report.belts[c] ?? 0) + q.belts.length + here; if (q.left) report.left[r.id] = q.left;
    const key = r.d + '/' + c; (list.get(key) ?? list.set(key, []).get(key)).push([R, q]);
  }
  for (const [key, all] of [...list].sort(([a], [b]) => a < b ? -1 : 1)) {
    const [d, c] = key.split('/'), id = 'lifebelts/' + key, set = (g, belts) => { for (const b of belts) { g.put('prop/lifebelt', b.x, b.y, b.z, b.turn, {lamp: false}); report.on[/wardrobe/i.test(b.on.kind) ? 'wardrobe' : b.on.kind === 'lifebelts/rack' ? 'own' : 'rack']++; } };
    // On the boat deck a room lies within the ring of its whole house, so there the part must name it (crew/owed.mjs).
    const base = {name: 'Lifebelts, ' + c, material: 'store/linen-white', region: 'cabins-' + d, ...KNOWN[c]};
    s.part({id, parent: 'lifebelts', ...base}, g => { if (d !== 'boat') for (const [, {belts}] of all) set(g, belts); });
    if (d === 'boat') for (const [R, {belts}] of all) if (belts.length) s.part({id: `cabins/boat/${R.id}/lifebelts`, parent: id, ...base}, g => set(g, belts));
    if (all.some(([, q]) => q.racks.length)) s.part({id: id + '/racks', name: 'Racks for lifebelts', parent: id, region: 'cabins-' + d, ...wood}, g => { for (const [R, {racks}] of all) for (const k of racks) rack(g, R, k); });
  }
  if (process.env.LIFEBELTS) console.log(JSON.stringify(report));
};

// The under side of the steel at a spot: a beam's flange, a girder, or the plating between them.
function steelAt(R, x, y) {
  let z = plating(R, x); if (R.d === 'boat') return z;
  const {beams, girders} = over(R.d, x - 1.2, x + 1.2);
  for (const b of beams) { const o = (x - b.x) * facing(b.x, above(R.d)); if (o > -.028 && o < .104 && y > b.y0 - .02 && y < b.y1 + .02) z = Math.min(z, b.foot); }
  for (const g of girders) if (Math.abs(y - g.y) < g.wide / 2 + .016 && x > Math.min(g.from, g.to) - .02 && x < Math.max(g.from, g.to) + .02) z = Math.min(z, g.foot(x));
  return z;
}
// The under side of the plating, from the tops of the beams on either hand. The height the plan gives
// a room is as much as .13 off it where the deck rises forward. A room without beams keeps the plan's.
function plating(R, x) {
  const plan = R.floor(x) + R.height; if (R.d === 'boat') return plan;
  let a = null, b = null; for (const q of over(R.d, x - 1.2, x + 1.2).beams) { if (q.x <= x && (!a || q.x > a.x)) a = q; if (q.x >= x && (!b || q.x < b.x)) b = q; }
  const top = q => q.foot + q.deep; if (!a && !b) return plan; if (!a || !b || b.x - a.x < .01) return top(a ?? b);
  return top(a) + (top(b) - top(a)) * (x - a.x) / (b.x - a.x);
}
// The pillars that stand in a room, as boxes a little broader than they are.
const pillarsOf = R => pillarsOn(R.d, R.box[0], R.box[2]).filter(p => p.y > R.box[1] && p.y < R.box[3]).map(p => ({kind: p.id, x: p.x, y: p.y, a: 0, hx: .1, hy: .1, z0: R.z - .1, z1: R.z + R.height}));
// The girders of a room, as boxes: they hang lower than the beams.
const girdersOf = R => R.d === 'boat' ? [] : over(R.d, R.box[0], R.box[2]).girders.filter(g => g.y > R.box[1] - .2 && g.y < R.box[3] + .2).map(g => { const a = Math.max(R.box[0], Math.min(g.from, g.to)), b = Math.min(R.box[2], Math.max(g.from, g.to)), x = (a + b) / 2, z = Math.min(g.foot(a), g.foot(b)); return {kind: g.id, x, y: g.y, a: 0, hx: Math.max(.05, (b - a) / 2), hy: g.wide / 2, z0: z, z1: z + .5}; });

// One rack: battens, a bearer near each end, and a strap at each end of those, up to a beam or to the plating between two.
function rack(g, R, k) {
  report.racks++; const w = k.hy / (RACK.wide / 2); g.put('lifebelts/rack', k.x, k.y, k.z1, k.a, {scale: [2 * k.hx, w, 1]});
  for (const {at, straps} of k.legs) {
    const [u, v] = turned(at, 0, k.a); g.put('lifebelts/bearer', k.x + u, k.y + v, k.z1, k.a, {scale: [1, w, 1]});
    for (const {x, y, z, top} of straps) g.put('lifebelts/strap', x, y, z, k.a, {scale: [1, 1, top - z]});
  }
}
// Where along the rack the bearer of its end `e` hangs, and its two straps: as near the end as `clear` allows, or null.
// A strap goes up to the steel. Where the luggage rack of the cabin hangs over it, it goes up between two of
// its battens, or is screwed under the batten or the crosspiece it meets.
const LUGGAGE_RACK = /^lower\/rack/;
function legAt(R, k, e, clear, about) {
  for (let off = .07; off < Math.max(.08, k.hx - .10); off += .03) {
    const at = e * (k.hx - off), z = k.z1 - RACK.deep - .012, straps = [-1, 1].map(f => {
      const [a, b] = turned(at, f * (k.hy + .0025), k.a), x = k.x + a, y = k.y + b; let top = steelAt(R, x, y) + .002;
      for (const o of about) if (LUGGAGE_RACK.test(o.kind) && o.z1 > z) { const [u, v] = turned(x - o.x, y - o.y, -o.a), foot = LUGGAGE.foot(u + o.hx, v + LUGGAGE.y[1] / 2 + LUGGAGE.y[0] / 2, .0125); if (Math.abs(u) < o.hx && foot !== null) top = Math.min(top, o.z1 - LUGGAGE.cross.high + foot); }
      return {x, y, z, top};
    });
    if (straps.every(q => q.top > q.z + .02 && clear({x: q.x, y: q.y, a: k.a, hx: .0125, hy: .0025, z0: q.z, z1: q.top - .012}))) return {at, straps};
  }
  return null;
}
