// Every basin, bath, water closet, sink, urinal and shower of the ship: which object stands there, and
// where exactly. The plan gives the place and the way it looks; the object goes to the face of the real
// wall behind it, for each hangs on that wall or takes its water from it. Until 26 December 2026 each
// was a symbol of the plan stretched to size, .09 clear of the wall, with no pipe to it (walk-2: 57 to
// 60, 75 to 77, 85). The objects: props/wc-*, bath-*, basin-*, wash-stand-suite, urinal-stall,
// shower-plain, slop-sink; the evidence for each is in crew/props/<name>.md.
import {readFileSync} from 'node:fs';
import {deckHalf, inside, itemsIn, plan, raisedAt, roomAt, roomOf} from './plan.mjs';
import {RUNS_AT, listOf} from './networks.mjs';
import wcFirst from './props/wc-first.mjs';
import wcPacific from './props/wc-pacific.mjs';
import bathFirst from './props/bath-first.mjs';
import bathFirstM from './props/bath-first-m.mjs';
import bathPlain from './props/bath-plain.mjs';
import bathPlainM from './props/bath-plain-m.mjs';
import stand from './props/wash-stand-suite.mjs';
import rangeBasin from './props/basin-range.mjs';
import plainBasin from './props/basin-plain.mjs';
import urinal from './props/urinal-stall.mjs';
import shower from './props/shower-plain.mjs';
import slop from './props/slop-sink.mjs';

const SANITARY = /bath|closet|lavator|wash|toilet|urinal|shower/i;
export const KINDS = /^(wash|wc|bath|sink|stall|urinal|shower)$/;
let FIX = null; const fixtures = () => FIX ??= new Map(JSON.parse(readFileSync(new URL('fixtures.json', RUNS_AT), 'utf8')).fixtures.map(f => [f.id, f]));

// How far the face of a wall stands before its line on the plan, measured on the ship as built: .049 for a
// partition, .085 round the officers' house and at the two bathrooms on A against the weather, .16 where the ship's side is lined.
const faceOf = (d, id, p) => d === 'boat' || /^a-bath-and-wc-adjacent/.test(id) ? .085 : 'CDEF'.includes(d) && Math.abs(p[1]) > deckHalf(d, p[0]) - .5 ? .16 : .049;
// From p along d to the wall of a room: how far, and the free depth before its face.
export function toWall(R, p, d) {
  let t = 99; R.ring.forEach((a, i) => {
    const b = R.ring[(i + 1) % R.ring.length], ex = b[0] - a[0], ey = b[1] - a[1], k = d[0] * ey - d[1] * ex; if (Math.abs(k) < 1e-9) return;
    const u = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / k, v = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / k; if (u > -1e-6 && v > -1e-6 && v < 1 + 1e-6) t = Math.min(t, u);
  });
  return t - faceOf(R.r?.d ?? R.d, R.id, [p[0] + d[0] * t, p[1] + d[1] * t]);
}

// Who used it. The rooms' names say it where the list of fixtures puts a stall of the crew in second class.
export function classOf(id, room) {
  if (/officer|captain/.test(room)) return 'officer';
  if (/steward|firem|seam|crew|waiter|butcher|baker|engineer/.test(room)) return 'crew';
  if (/third|3gents|3ladies|3m\d/.test(room)) return 'third';
  return fixtures().get(id)?.class ?? 'crew';
}
// A bathroom that belongs to one cabin or suite, or to the captain: Olympic's own had the marble stand
// and the fine bath (H1530); the captain's bath on Titanic has the four valves of that kind (NOAA, wreck).
const own = (room, cls) => /private|^cabin-|captain/.test(room) || cls === 'first' && /bath/.test(room) && itemsIn(room).some(i => i.kind === 'wash');
export function objectFor(kind, id, room) {
  const cls = classOf(id, room), fine = own(room, cls), last = /third|crew|officer|service/.test(cls);
  if (kind === 'wc') return cls === 'first' || /captain/.test(room) ? ['wc-first'] : ['wc-pacific'];
  if (kind === 'bath') return fine ? ['bath-first'] : ['bath-plain'];
  if (kind === 'urinal') return ['urinal-stall'];
  if (kind === 'shower' || kind === 'stall') return ['shower-plain'];
  if (kind === 'sink') return /slop/.test(room) ? ['slop-sink'] : ['galley-sink'];
  if (/turkish|electric-bath/.test(room)) return ['basin-range', {carved: false}]; // marble and white tile all round it
  // No water laid on: the folding cabinet of second class (E 89, E 90), elsewhere the basin with its own
  // tank (third class). Both have a can to empty. BL24990/053; row 16 of briefs/ledger.md.
  if (!/^boat-/.test(room) && !netOf(id).length) return cls === 'second' ? ['washstand-second', {plain: true}] : ['basin-third', {linen: 'glasses'}];
  if (/^cabin-|^boat-(?!.*(lavatory|bath|closet))/.test(room) && !/bath/.test(room)) return ['washstand-first'];
  if (fine) return ['wash-stand-suite'];
  if (last || /pantry|scullery|surgery|hospital|shop/.test(room)) return ['basin-plain'];
  return ['basin-range', {carved: cls === 'first' && !/barber/.test(room)}];
}

// The runs of the ship's lists that belong to it: water to it, and its waste. A thing on a list says so with `net`.
export const netOf = id => { const F = listOf('plumbing-fresh'), W = listOf('plumbing-waste'); return [...['fresh/cold/to/', 'fresh/hot/to/', 'salt/cold/to/', 'salt/hot/to/'].map(p => p + id).filter(n => F.has(n)), ...[`waste/${id.replaceAll('/', '.')}`].filter(n => W.has(n))]; };

// The doorways of a room: the middle, half the width, the wall's direction.
export const doorsOf = R => R.walls.flatMap(w => w.openings.filter(o => o.type === 'door').map(o => { const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], m = (o.a + o.b) / 2; return {m: [w.p[0] + e[0] * m, w.p[1] + e[1] * m], half: (o.b - o.a) / 2, e}; }));
// Of the bath's own drawing (props/_bath.mjs): its length, its middle to the wall, and the room for the pipes behind its taps.
const LONG = 1.70, SIDE = .42, BEHIND = .10, STEP = .40, BATHS = [1.70, 1.60, 1.52, 1.45, 1.37, 1.32];
const DEPTH = .55; // the deepest of the stands
// How far each reaches to its -y and to its +y side.
const WIDE = {'wash-stand-suite': [.46, .39], 'basin-range': [.38, .38], 'basin-plain': [.33, .33], 'washstand-first': [.39, .39], 'washstand-second': [.55, .55], 'basin-third': [.27, .27], 'wc-first': [.28, .24], 'wc-pacific': [.28, .24], 'slop-sink': [.29, .29], 'shower-plain': [.40, .40], 'urinal-stall': [.33, .33]};
// Where the object for a thing of the plan stands: {prop, at: [x, y], turn, with, net}.
export function site(i, d = null) {
  let R; try { R = roomOf(i.parent); } catch { const r = roomAt(d, i.x, i.y); if (!r) return null; R = roomOf(r.id); }
  if (!inside(R.ring, i.x, i.y)) { const r = roomAt(R.d ?? d, i.x, i.y); if (r && r.id !== 'officers') R = roomOf(r.id); }
  const a = i.angle ?? 0, c = Math.cos(a), s = Math.sin(a), back = [s, -c], p = [i.x, i.y], room = i.parent ?? R.id; let [prop, opts = {}] = objectFor(i.kind, i.id, room);
  const net = netOf(i.id), to = toWall(R, p, back), old = (i.breadth ?? .5) / 2, gap = to - old, k = gap > .45 ? old : to; // far from any wall it stays where the plan has it
  if (i.kind === 'bath') {
    // The taps are at the end by a wall; if both are, at the end away from the door.
    const door = doorsOf(R).map(o => o.m);
    const ends = [1, -1].map(e => { const way = [c * e, s * e], g = toWall(R, p, way); return {way, g, far: Math.min(9, ...door.map(q => Math.hypot(q[0] - p[0] - way[0] * g, q[1] - p[1] - way[1] * g)))}; });
    // Nor at an end where the leaf of a door in that wall would strike the bath, if the other end leaves the leaf its room.
    const struck = e => doorsOf(R).some(o => { const u = [o.m[0] - p[0], o.m[1] - p[1]]; return Math.abs(o.e[0] * back[0] + o.e[1] * back[1]) > .7 && Math.abs(u[0] * e.way[0] + u[1] * e.way[1] - e.g) < .3 && (v => v > .2 && v < o.half * 2 - .06)(Math.abs(u[0] * back[0] + u[1] * back[1] - k + SIDE) + o.half - SIDE - .01); }); // hung on its far edge, within its length
    const [A, B] = ends, first = Math.abs(A.g - B.g) < .5 ? (A.far >= B.far ? A : B) : A.g < B.g ? A : B, second = first === A ? B : A, turn = struck(first) && !struck(second) && A.g + B.g - BEHIND - LONG > STEP, near = turn ? second : first, other = turn ? first : second;
    // How long a bath goes in, by the half foot, and no doorway behind it: a door on the wall it stands along, past its foot.
    const along = q => (q[0] - p[0]) * near.way[0] + (q[1] - p[1]) * near.way[1], deep = q => (q[0] - p[0]) * back[0] + (q[1] - p[1]) * back[1];
    const wall = near.g - BEHIND, past = doorsOf(R).filter(o => Math.abs(deep(o.m)) < k + .15 && along(o.m) < wall && deep(o.m) > SIDE - k - .1), stop = past.filter(o => Math.abs(o.e[0] * back[0] + o.e[1] * back[1]) < .5 && deep(o.m) > 0).map(o => along(o.m) + o.half + .03).filter(v => v < wall - 1.35);
    // A door in the wall at its foot, with the corner of the bath before the edge of it: a step is left between them, where a shorter bath gives it.
    const foot = doorsOf(R).some(o => Math.abs(o.e[0] * back[0] + o.e[1] * back[1]) > .7 && Math.abs(along(o.m) + other.g) < .3 && Math.abs(deep(o.m) - k + SIDE) < o.half + .37 - .005) ? STEP - other.g : -9;
    const from = Math.max(-other.g + .02, ...stop), fits = l => wall - l >= from, long = BATHS.find(l => fits(l) && wall - l >= foot) ?? (foot > -9 ? BATHS.findLast(fits) : null) ?? BATHS.at(-1);
    // From the item's middle to the outer rim at the tap end: at the wall if the room is no longer than a bath and a step.
    const rim = near.g - LONG / 2 < .75 ? wall : Math.min(LONG / 2, wall), short = other.g + rim - long; // `short` below 0: the foot would go into the wall
    if (long !== LONG) opts = {...opts, long}; const x = [-near.way[0], -near.way[1]], q = [-x[1], x[0]], mirror = q[0] * back[0] + q[1] * back[1] < 0, w = k - SIDE, barred = foot > -9 && wall - long < foot - .1 ? Math.max(...doorsOf(R).filter(o => Math.abs(along(o.m) + other.g) < .3).map(o => o.half + .37 - Math.abs(deep(o.m) - k + SIDE))) : 0; // a foot that stands close before a doorway
    return {prop: prop + (mirror ? '-m' : ''), at: [p[0] + near.way[0] * rim + back[0] * w, p[1] + near.way[1] * rim + back[1] * w], turn: Math.atan2(x[1], x[0]), with: opts, net, room, short, door: barred, R};
  }
  let off = k; // the origin lies on the floor at the wall, but a galley's sink has it in its middle
  if (prop === 'galley-sink') { const long = Math.max(.9, i.length ?? 1.8), deep = i.breadth ?? .7; off = k - deep / 2 - .02; opts = {long, deep, bowls: long > 1.3 ? 2 : 1, board: long > 1.5}; }
  // No shelf or slab goes into the wall beside it: along the wall by as much as is wanting.
  const [r, l] = WIDE[prop] ?? [0, 0], right = [c, s], a0 = toWall(R, p, [-c, -s]) - l, b0 = toWall(R, p, right) - r; let broad = 1, aside = a0 < 0 && b0 > 0 ? Math.min(-a0, b0) : b0 < 0 && a0 > 0 ? -Math.min(-b0, a0) : 0;
  // Two basins drawn closer than their slabs are broad: the one with more room beside it gives way.
  if (i.kind === 'wash') for (const o of itemsIn(R.id)) { if (o.kind !== 'wash' || o.id === i.id || Math.abs((o.x - i.x) * back[0] + (o.y - i.y) * back[1]) > .2) continue; const u = (o.x - i.x) * c + (o.y - i.y) * s, want = l + r + .04 - Math.abs(u), free = u > 0 ? a0 : b0, his = toWall(R, [o.x, o.y], u > 0 ? right : [-c, -s]) - (u > 0 ? r : l); if (want > .04 && Math.max(free, his) < .02) { broad = Math.min(broad, (Math.abs(u) - .003) / (l + r - .04)); aside = 0; } /* between two walls: slabs cut to go in */ else if (want > 0 && free > his) aside -= Math.sign(u) * Math.min(free, want + Math.max(0, -his)); }
  // Nor does it stand before a doorway: along its wall past the edge of the opening, where neither the room's end nor another thing of the plan is in the way. How much is wanting there says `door`.
  let door = 0; if (k === to && r) for (const o of doorsOf(R)) {
    const at = q => [(q[0] - p[0]) * right[0] + (q[1] - p[1]) * right[1] - aside, (q[0] - p[0]) * back[0] + (q[1] - p[1]) * back[1]], [u, v] = at(o.m); if (Math.abs(o.e[0] * right[0] + o.e[1] * right[1]) < .7 || Math.abs(v - to) > .3) continue;
    const over = Math.min(r * broad, u + o.half) - Math.max(-l * broad, u - o.half); if (over < .004) continue;
    const things = itemsIn(R.id).filter(q => q.id !== i.id && q.kind !== 'mirror'), clear = m => m > -Math.max(0, a0 + aside) - .001 && m < Math.max(0, b0 - aside) + .001 && !things.some(q => { const [x, y] = at([q.x, q.y]), g = (q.angle ?? 0) - a, w = Math.abs(Math.cos(g)) * (q.length ?? .5) / 2 + Math.abs(Math.sin(g)) * (q.breadth ?? .5) / 2, h = Math.abs(Math.sin(g)) * (q.length ?? .5) / 2 + Math.abs(Math.cos(g)) * (q.breadth ?? .5) / 2, now = Math.min(x + w, r * broad) - Math.max(x - w, -l * broad); return y + h > to - DEPTH && Math.min(x + w, m + r * broad) - Math.max(x - w, m - l * broad) > Math.max(.01, now); });
    const go = [u + o.half + .01 + l * broad, u - o.half - .01 - r * broad].filter(m => Math.abs(m) < .45 && clear(m)).sort((m, n) => Math.abs(m) - Math.abs(n))[0]; if (go !== undefined) aside += go;
    else if (over < .1) { const w = over + .006, h = (l + r) * broad; aside -= Math.sign(u) * (u > 0 ? w * r : w * l) / (l + r); broad *= (h - w) / h; } // no room to go along: a slab cut narrower by so much
    else door = Math.max(door, over);
  }
  p[0] += right[0] * aside; p[1] += right[1] * aside; if (aside && k === to) off += toWall(R, p, back) - to; // a wall that runs aslant is nearer or further there
  return {prop, at: [p[0] + back[0] * off, p[1] + back[1] * off], turn: a + Math.PI / 2, with: opts, net, room, short: 0, broad, door, R};
}

// The joints of the objects, in the ship's own axes: there the pipes of the lists end (crew/tools/runs-sanitary.mjs).
const JOINTS = Object.fromEntries([wcFirst, wcPacific, bathFirst, bathFirstM, bathPlain, bathPlainM, stand, rangeBasin, plainBasin, urinal, shower, slop].map(p => [p.name, p.joints]));
export const floorAt = (t, i) => t.R.floor(i.x) + .004 + (t.R.d === 'boat' ? raisedAt('boat', i.x, i.y) : 0);
export function jointsAt(t, i) { const c = Math.cos(t.turn), s = Math.sin(t.turn), z = floorAt(t, i); return Object.fromEntries(Object.entries(JOINTS[t.prop]).map(([k, [x, y, h]]) => [k, [t.at[0] + x * c - y * (t.broad ?? 1) * s, t.at[1] + x * s + y * (t.broad ?? 1) * c, z + h]])); }
// Whether its pipes are led and drawn along the walls of its room. In a cabin the stand itself hides them.
export const wet = i => { const t = site(i, i.d); return !!t && !!JOINTS[t.prop] && t.net.length > 0 && (SANITARY.test(t.R.purpose ?? '') || /slop|shower/.test(t.prop)) && !/^cabin-|turkish/.test(t.room); };

// Sets it down. False if the thing is none of these. `out`: how far the rail of a panelled wall stands
// out of it; the back of the stand comes to rest on the rail, else rail and mouldings show through it.
export function sanitary(g, i, z, d = null, out = 0) {
  if (!KINDS.test(i.kind)) return false; const t = site(i, d); if (!t) return false;
  g.put('prop/' + t.prop, t.at[0] + out * Math.cos(t.turn), t.at[1] + out * Math.sin(t.turn), z, t.turn, {with: t.with, ...t.broad < 1 && {scale: [1, t.broad, 1]}, ...t.net.length && {net: t.net}}); return true;
}
export const all = () => [...Object.entries(plan.houses).flatMap(([d, h]) => (h.items ?? []).filter(i => KINDS.test(i.kind)).map(i => ({...i, d}))), ...added()];

// Baths and showers of crew/runs/fixtures.json in rooms that the plan names and leaves empty. Its other
// `add/` lines have no room round them on our plan (the fourteen urinals of first class among them), or
// stand in the open in another's room; those are not drawn. Which way each stands is worked out: along
// the longest way of the room, away from the door.
let ADD = null;
export function added() {
  if (ADD) return ADD; ADD = [];
  for (const f of fixtures().values()) {
    if (!/^add\/F\//.test(f.id) || !f.room || !/^(bath|shower)$/.test(f.kind)) continue; let R; try { R = roomOf(f.room); } catch { continue; } const there = itemsIn(f.room).filter(i => KINDS.test(i.kind)); if (there.some(i => f.kind === 'shower' || i.kind === f.kind)) continue;
    const i = {id: f.id, kind: f.kind, x: f.at[0], y: f.at[1], parent: f.room, d: f.deck, length: f.kind === 'bath' ? 1.7 : .8, breadth: f.kind === 'bath' ? .75 : .8, evidence: f.evidence}, X = R.ring.map(p => p[0]), Y = R.ring.map(p => p[1]), wide = Math.max(...X) - Math.min(...X), deep = Math.max(...Y) - Math.min(...Y);
    const tries = [0, 1, 2, 3].map(k => k * Math.PI / 2).map(angle => { const back = [Math.sin(angle), -Math.cos(angle)], w = toWall(R, [i.x, i.y], back), half = i.breadth / 2 + .03, at = {...i, angle, x: i.x + back[0] * (w - half), y: i.y + back[1] * (w - half)}, along = Math.abs(back[0]) > .5 ? deep : wide, doors = doorsOf(R).map(o => (o.m[0] - i.x) * back[0] + (o.m[1] - i.y) * back[1] - w); return {at, bad: (f.kind === 'bath' && along < Math.max(wide, deep) - .05 ? 5 : 0) + (doors.some(v => v > -.2) ? 10 : 0)
      + there.filter(o => { const u = [o.x - at.x, o.y - at.y]; return Math.abs(u[0] * back[0] + u[1] * back[1]) < i.breadth / 2 + .3 && Math.abs(u[0] * back[1] - u[1] * back[0]) < i.length / 2 + .3; }).length * 20}; });
    const best = tries.reduce((a, b) => b.bad < a.bad - 1e-6 ? b : a); const got = best.bad < 10 && site(best.at, f.deck); if (got && got.short > -.06 && got.door < .2) ADD.push(best.at); // bath-17, 18, 20, 21 and 24 find no room beside door and basin
  }
  return ADD;
}
