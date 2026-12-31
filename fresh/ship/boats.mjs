// The fourteen lifeboats and the two emergency cutters in their davits, as at sea
// from 11 to 14 April 1912: outboard, keels .27 m inside the edge of the deck, each
// on its inboard half chocks. Why there and not inboard, and how the places along
// the ship were read: crew/props/lifeboat.md, "Where they hang".
//
// Nothing here is placed by eye but the middles of the boats. Davits stand where
// the hooks of the boats ask for their arms, boats hang where the falls hold their
// rings, so a boat that is moved takes its gear with it.
//
// That night they leave the ship: launch.mjs has the times and the ways. Here all
// that moves is told whose it is, by `night`. What is changed on her for the night,
// her cover off, her oars out, the spare rope coiled on deck, is set down a second
// time and hidden by day.
//
// The four Engelhardt collapsibles lie folded under their covers; that night C and
// D are uncovered and raised, A and B never: lifeboat-collapsible.mjs.
import {deckZ, half} from './plan.mjs';
import {readings} from './readings.mjs';
import {edgeHalf} from './sheets.mjs';
import {roofOver} from './side.mjs';
import {TIMES} from './launch.mjs';
import {BOATS} from './props/_lifeboat.mjs';
import {SIZE} from './props/lifeboat-collapsible.mjs';
import {through} from './works.mjs';
import {EDGE, SETS, REACH, LEAN, turns} from './props/_davit-welin.mjs';
import {hang} from './props/_boat-falls.mjs';
import {KEEL, STATION} from './props/lifeboat-chock.mjs';
import {STATION as GRIPE} from './props/lifeboat-gripe.mjs';
import falls from './props/boat-falls.mjs';
import fallsLeft from './props/boat-falls-left.mjs';
import fallsA from './props/boat-falls-twin-a.mjs';
import fallsB from './props/boat-falls-twin-b.mjs';
import cutter from './props/boat-falls-cutter.mjs';
import cutterLeft from './props/boat-falls-cutter-left.mjs';
import cutterA from './props/boat-falls-cutter-twin-a.mjs';
import cutterB from './props/boat-falls-cutter-twin-b.mjs';
import lifeboatDef from './props/lifeboat.mjs';
import cutterDef from './props/lifeboat-cutter.mjs';

const RAD = Math.PI / 180, FALLS = Object.fromEntries([falls, fallsLeft, fallsA, fallsB, cutter, cutterLeft, cutterA, cutterB].map(d => [d.name, d]));
const HOOK = {lifeboat: lifeboatDef.joints['hook-fore'], cutter: cutterDef.joints['hook-fore']}; // ring in the boat, from the foot of her keel amidships
const TWIN = SETS.twin.arm + REACH, SINGLE = SETS.single.arm + REACH, PITCH = 2 * (HOOK.lifeboat[0] + TWIN); // boat to boat: 10.21 m
// Middle of the first boat of each bank. Forward: the plan and st0386 agree within
// .15 m. Aft: st0386; the plan has them 1.0 to 1.1 m farther aft.
const FORE = 159.35, AFT = 92.75;
export const MIDDLE = {7: FORE, 5: FORE + PITCH, 3: FORE + 2 * PITCH, 9: AFT, 11: AFT - PITCH, 13: AFT - 2 * PITCH, 15: AFT - 3 * PITCH};
// The cutter hangs between davits set as for a 30 ft boat, her hooks .65 m inside
// their heads, so her falls draw in toward her: Stuart shows them so (page).
MIDDLE[1] = MIDDLE[3] + PITCH;
const INSET = HOOK.lifeboat[0] - HOOK.cutter[0];

// Degrees a cutter's fall leans so that its ring comes INSET toward the boat. The
// drive for the ship's trim turns the fall about the head of the arm; so does this.
function drawIn(w, lean, down) { const y = hang(w, {lean, down}).ring[1]; let a = 0, b = 40; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (Math.abs(hang(w, {lean, down, trim: m}).ring[1] - y) < INSET) a = m; else b = m; } return +a.toFixed(3); }
const edge = edgeHalf, zAt = x => deckZ('boat', x);
// Everything of one boat. `lean` of both her arms in degrees, inboard positive;
// `down` metres of fall paid out. State at sea when nothing is asked.
export function berth(id, {lean, down = 0} = {}) {
  const side = id % 2 ? -1 : 1, odd = id % 2 ? id : id - 1, small = odd === 1, kind = small ? 'cutter' : 'lifeboat', [hx, , hz] = HOOK[kind], x = MIDDLE[odd];
  // Fore and aft: which frame, and on which side of it the arm stands.
  const ends = [1, -1].map(e => {
    const single = e > 0 ? odd === 1 || odd === 9 : odd === 7 || odd === 15, at = x + e * (HOOK.lifeboat[0] + (single ? SINGLE : TWIN));
    // Turned to face inboard, a davit's own +y points aft to starboard and forward
    // to port; the arm at the fore end of a boat reaches aft from its frame.
    const h = side < 0 ? e : -e, name = `boat-falls${small ? '-cutter' : ''}${single ? h > 0 ? '' : '-left' : h > 0 ? '-twin-a' : '-twin-b'}`, w = FALLS[name].works;
    const o = [at, side * (edge(at) - EDGE), zAt(at)], turn = side < 0 ? Math.PI / 2 : -Math.PI / 2, l = lean ?? w.rig.lean, slant = small ? h * drawIn(w, l, down) : 0, q = hang(w, {lean: l, down, trim: slant});
    const c = Math.cos(turn), s = Math.sin(turn), world = p => [o[0] + p[0] * c - p[1] * s, o[1] + p[0] * s + p[1] * c, o[2] + p[2]];
    return {e, single, hand: h, falls: name, o, turn, lean: l, down, slant, ring: world(q.ring), world};
  });
  const [f, a] = ends.map(q => q.ring), trim = Math.asin((f[2] - a[2]) / (2 * hx)), mid = f.map((v, i) => (v + a[i]) / 2);
  return {id, side, kind, small, ends, trim: trim / RAD, turn: Math.atan2(f[1] - a[1], f[0] - a[0]), rings: [f, a], mid, hz};
}

const IDS = Array.from({length: 16}, (_, i) => i + 1), mean = l => l.reduce((a, b) => a + b, 0) / l.length;
// One trim for each bank, so that boats share their hulls: the hooks then stand
// within 2 cm of their rings.
const bank = id => id < 3 ? 'cutters' : id < 9 ? 'fore' : 'aft';
export const TRIM = Object.fromEntries(['cutters', 'fore', 'aft'].map(b => [b, +mean(IDS.filter(i => bank(i) === b).map(i => berth(i).trim)).toFixed(2)]));
// Where the boat is set down: the foot of her keel amidships, from her two rings.
export function setDown(b) { const t = TRIM[bank(b.id)] * RAD, back = b.hz * Math.sin(t); return {p: [b.mid[0] + back * Math.cos(b.turn), b.mid[1] + back * Math.sin(b.turn), b.mid[2] - b.hz * Math.cos(t)], turn: b.turn, trim: TRIM[bank(b.id)]}; }

// Two states for drafts and pictures; the ship herself is built as at sea.
// FRESH_BOATS=stuart: 10 April, boats 1 to 8 still inboard, as in his photograph,
// the davits at their inner stop and the cutters hoisted, not lowered to the deck.
// FRESH_BOATS=trials: 2 April, all sixteen so. With the arms at that stop their heads fall
// within 5 to 10 dots of st0333 and st0249, where as at sea they are 32 to 46 off; boats 9
// to 15 in Stuart, and st0394 a day later, have them out as at sea. Three days, not a fault.
// FRESH_BOATS=lowered: that night, boat 7 swung out and ten metres down.
const STUART = LEAN.in, asked = process.env.FRESH_BOATS;
const state = id => asked === 'trials' || asked === 'stuart' && id < 9 ?{lean: STUART, down: id < 3 ? 0 : lower(id)} : asked === 'lowered' && id === 7 ? {lean: LEAN.out, down: 10} : {};
function lower(id) { const b = berth(id, {lean: STUART}); return Math.max(0, mean(b.rings.map((r, i) => r[2] - b.ends[i].o[2])) - b.hz - KEEL); }
export const berths = () => IDS.map(i => berth(i, state(i)));

// --- what launch.mjs has to know of a boat ------------------------------------------
// The side of the ship as the middle of a boat meets it: for each height the half
// breadth, over all her length, less what she is narrower there than amidships.
function skin(x, long, beam, turn, side) {
  const out = [], top = zAt(x) + .4; for (let z = 3; z < top + .24; z += .25) { let w = 0; for (let i = -10; i <= 10; i++) { const u = i / 10, q = x + u * long / 2, deck = zAt(q), own = Math.max(half(q, Math.min(z, deck - .05)), z > deck - .42 && z < deck + .1 ? edge(q) : 0); w = Math.max(w, own - side * (q - x) * Math.sin(turn) - beam / 2 * (1 - (1 - Math.abs(u) ** 2.4) ** .75)); } out.push([+z.toFixed(2), +w.toFixed(3)]); }
  return out;
}
// Where a collapsible lies: foot of her keel on what is under her there, deck or roof, her bow
// up as that rises. Chocks and gripes are drawn with her, so all their feet come down on it.
// (Her height in the readings was of an older deck: C and D stood .27 to .44 clear of it.)
export function lies(b) { const top = Math.abs(b.y) < 7 ? x => zAt(x) + roofOver(x) : zAt, l = SIZE.long / 2; return {p: [b.x, b.y, top(b.x)], turn: 0, trim: +(Math.atan2(top(b.x + l) - top(b.x - l), 2 * l) / RAD).toFixed(3)}; }
const round = (v, n = 5) => Array.isArray(v) ? v.map(q => round(q, n)) : +v.toFixed(n);
// The way of a head, as its crank goes: [turns, x, z of the eye, rise of the block].
const ways = new Map();
function wayOf(name) { if (!ways.has(name)) { const w = FALLS[name].works, a = turns(LEAN.in), b = turns(LEAN.out), n = 56; ways.set(name, Array.from({length: n + 1}, (_, i) => { const t = a + (b - a) * i / n, v = w.at(t), [x, , z] = through(w.pose(v).level, w.rig.eye); return round([t, x, z, v.rise]); })); } return ways.get(name); }
export function berthData(id, list = readings.boats) {
  if (typeof id === 'number') {
    const b = berth(id), at = setDown(b), q = BOATS[b.small ? 'lifeboat-cutter' : 'lifeboat'];
    return {id, side: b.side, kind: b.kind, hooks: round([HOOK[b.kind][0], b.hz]), size: [q.B, q.D, q.keel], rest: {p: round(at.p), turn: round(at.turn), trim: at.trim}, at: {boat: round(zAt(at.p[0])), A: round(deckZ('A', at.p[0]))}, skin: skin(at.p[0], q.L, q.B, at.turn, b.side),
      ends: b.ends.map(e => { const r = FALLS[e.falls].works.rig; return {o: round(e.o), turn: round(e.turn, 6), ring: [r.x, r.y, r.ring], eye: r.eye, home: round(turns(e.lean)), out: round(turns(LEAN.out)), in: round(turns(LEAN.in)), ways: wayOf(e.falls)}; })};
  }
  const b = list.find(b => b.id === id), side = Math.sign(b.y), on = Math.abs(b.y) < 7, x = on ? 185.4 : b.x;
  return {id, side, kind: 'collapsible', hooks: [SIZE.hooks, SIZE.ring], size: [SIZE.wide, on ? SIZE.folded : SIZE.depth, 0] /* over the fender; A and B were never raised */, long: SIZE.long, rest: {...lies(b), p: round(lies(b).p)}, at: {boat: round(zAt(x)), A: round(deckZ('A', x))}, ...(on ? {lie: round([x, side * 11.75, zAt(x) + .05])} : {skin: skin(MIDDLE[1], SIZE.long, SIZE.wide, 0, side)})};
}
const launched = (what, more) => [{t: 0, launch: {what, ...more}}];

// The frames, each with what its arms must do.
export function frames(all = berths()) {
  const out = new Map();
  for (const b of all) for (const q of b.ends) { const k = `${b.side} ${q.o[0].toFixed(2)}`, f = out.get(k) ?? {x: q.o[0], p: q.o, turn: q.turn, side: b.side, single: q.single, arms: []}; f.arms.push({hand: q.hand, lean: q.lean, boat: b.id}); out.set(k, f); }
  return [...out.values()].map(f => {
    // As at sea her works stay alive: the page puts the arms of the cutters where
    // they stand by day, and all of them where they stand that night.
    const boatOf = h => f.arms.find(a => a.hand === h)?.boat ?? null;
    if (!asked) return {...f, name: f.single ? 'davit-welin' + (f.arms[0].hand > 0 ? '' : '-left') : 'davit-welin-twin', pose: {}, night: launched('davit', f.single ? {a: f.arms[0].boat, b: null} : {a: boatOf(1), b: boatOf(-1)})};
    const part = l => +((turns(l) - turns(LEAN.in)) / (turns(LEAN.out) - turns(LEAN.in))).toFixed(5), sea = l => Math.abs(l - LEAN.sea) < .01, get = h => f.arms.find(a => a.hand === h), pose = {};
    if (f.single) { if (!sea(f.arms[0].lean)) pose.main = part(f.arms[0].lean); return {...f, name: 'davit-welin' + (f.arms[0].hand > 0 ? '' : '-left'), pose}; }
    const [a, b] = [get(1), get(-1)]; if (a && !sea(a.lean)) pose.main = part(a.lean); if (b && !sea(b.lean)) { pose.throw = 1; pose.b = part(b.lean); }
    return {...f, name: 'davit-welin-twin', pose};
  });
}

// Leads by each frame, .8 apart: Rau has them at y 11.55 to 11.70, x 66.4 and 67.2, 77.5
// and 78.2; Titanic's lie on both sides of the foot of the frame, x 66.1 to 67.2, y 11.8
// to 12.4 (st0394): the one that stands free there has its foot at y 12.0, so Titanic's are
// set .3 farther out than Rau's. Their place along the ship is good to about .5.
export const LEAD = {along: .40, in: 1.27};
export function hangBoats(s, list, pre, deck) {
  for (const b of list) if (b.kind === 'collapsible' && b.y < 0) collapsible(s, b, list, pre, deck);
  const ids = new Set(list.filter(b => b.kind !== 'collapsible').map(b => +b.id)), all = berths().filter(b => ids.has(b.id)); if (!all.length) return;
  const stand = 'davits' + (pre === 'front/' ? ', forward' : ', aft');
  s.part({id: pre + 'davits', name: `Welin ${stand}`, parent: deck, material: 'store/gloss-white', evidence: 'Engineering, 1 July 1910; st0386, 11 April 1912, broadside, for their places', status: 'measured'}, g => {
    // With each frame stands the falls of its arms: one crank moves both.
    for (const f of frames(berths()).filter(f => f.arms.some(a => ids.has(a.boat)))) g.put('prop/' + f.name, ...f.p, f.turn, {pose: f.pose, night: f.night});
    // Inboard of its foot, one to either hand, the leads of the falls.
    for (const f of frames(berths()).filter(f => f.arms.some(a => ids.has(a.boat)))) for (const k of [-1, 1]) { const x = f.x + k * LEAD.along; g.put('prop/deck-lead', x, f.p[1] - f.side * LEAD.in, zAt(x), f.side > 0 ? 0 : Math.PI); }
  });
  for (const b of all.filter(b => b.side < 0)) {
    const twin = all.find(t => t.id === b.id + 1), size = b.small ? '25 ft 2 in' : '30 ft';
    s.part({id: `${pre}boat-${b.id}`, name: `Boat ${b.id} and ${b.id + 1}`, parent: deck, material: 'store/gloss-white', evidence: `British report 1912 for the size, ${size}; Titanic’s boats at New York for the form; st0386, st0393 and st0394, 11 April 1912, for the place`, status: 'measured'}, g => { for (const q of [b, twin]) if (q) one(g, q); });
  }
}

// How the other head over the same boat stands to this one, for the line between
// them. In steps of 5 mm, so that like ones share a mesh; the line is 12 thick.
function between(q, o) {
  const head = e => e.world(FALLS[e.falls].works.rig.eye), a = head(q), d = head(o).map((v, i) => v - a[i]), step = v => +(Math.round(v / .005) * .005).toFixed(3) || 0;
  return {rise: step(d[2]), askew: step(d[0] * Math.cos(q.turn) + d[1] * Math.sin(q.turn)), apart: step(q.hand * (d[1] * Math.cos(q.turn) - d[0] * Math.sin(q.turn)))};
}

function one(g, b) {
  const {p, turn, trim} = setDown(b), boat = b.small ? 'lifeboat-cutter' : 'lifeboat';
  const away = b.ends[0].down > 1; // off her chocks, uncovered
  const by = b.side > 0 && {outboard: 'port'}, night = (what, more) => asked ? {} : {night: launched(what, {id: b.id, ...more})}, T = TIMES[b.id];
  g.put('prop/' + boat, ...p, turn, {with: {trim, ...by, ...(away && !b.small && {cover: false})}, ...night('day', {trim, berth: berthData(b.id)})});
  g.put('prop/lifeboat-number', ...p, turn, {with: {trim, number: b.id, ...(b.small && {boat})}, ...night('number', {trim})});
  // The same boat that night: open, and with oars, which show once she is rowed.
  if (!asked) g.put('prop/' + boat, ...p, turn, {with: {rowing: true, ...by}, ...night('night', {trim: 0})});
  b.ends.forEach((q, end) => {
    if (asked) return; const at = [...q.o, q.turn], line = {...between(q, b.ends.find(o => o !== q))};
    g.put('prop/' + q.falls, ...at, {with: line, ...night('fall', {end})}); g.put('prop/' + q.falls, ...at, {with: {spare: 'coil'}, ...night('coil', {end})});
  });
  for (const q of asked ? b.ends : []) { const pose = {}, w = FALLS[q.falls].works, far = Math.abs(q.lean - w.rig.lean) > .01; if (far) pose.main = (turns(q.lean) - turns(LEAN.in)) / (turns(LEAN.out) - turns(LEAN.in)); if (q.slant) { const d = w.drives.trim; pose.trim = +((q.slant - d.from) / (d.to - d.from)).toFixed(6); } if (q.down) { const d = w.drives.lower; pose.lower = +((q.down - d.from) / (d.to - d.from)).toFixed(6); } g.put('prop/' + q.falls, ...q.o, q.turn, {pose, with: {...between(q, b.ends.find(o => o !== q)), ...(far && {lean: +q.lean.toFixed(3)}), ...(q.down && {down: +q.down.toFixed(3)}), ...(away && {spare: 'deck'})}}); }
  // Under the cutters, which hang clear of the deck, there is nothing to carry.
  if (b.small) return;
  const inboard = b.side < 0 ? Math.PI / 2 : -Math.PI / 2;
  for (const e of [1, -1]) {
    // Square to the boat, which aft lies a degree askew, along the edge of the deck.
    // The chocks of a boat that is away lie where they fell, at the edge.
    if (away) { const c = berth(b.id), at = setDown(c), x = at.p[0] + e * STATION; g.put('prop/lifeboat-chock' + (e * b.side > 0 ? '' : '-left'), x, at.p[1] + e * STATION * Math.sin(at.turn), zAt(x), inboard + at.turn, {pose: {catch: 1, main: 1}}); continue; }
    const under = d => { const x = p[0] + e * d * Math.cos(turn); return [x, p[1] + e * d * Math.sin(turn), zAt(x)]; };
    // Each chock falls toward the end of the boat that is nearer.
    g.put('prop/lifeboat-chock' + (e * b.side > 0 ? '' : '-left'), ...under(STATION), inboard + turn, asked ? {} : {night: [{t: T.out + 6, drive: 'catch'}, {t: T.out + 6.4, drive: 'main'}]}); // a kick, once the falls have her weight
    g.put('prop/lifeboat-gripe', ...under(GRIPE), inboard + turn, asked ? {} : {night: [{t: T.strip - 12 + 5 * e}]});
  }
}

// A to D: Engelhardt boats. By day folded, under covers and gripes; the second of
// each, for the night, is open and can be raised.
function collapsible(s, b, list, pre, deck) {
  const twin = list.find(t => t !== b && Math.abs(t.x - b.x) < .5 && Math.abs(t.y + b.y) < .2);
  s.part({id: `${pre}boat-${b.id}`, name: `Boat ${b.id}${twin ? ' and ' + twin.id : ''}`, parent: Math.abs(b.y) < 7 ? 'front/quarters-roof' : deck, material: 'store/gloss-white', evidence: 'Plan symbols for the place; McAlister order book no. 4 for the size, 28 ft by 8 ft 6 by 3 ft 1; NARA 278338, the Mackay-Bennett’s and Oceanic’s photographs for the form', status: 'maker'}, g => {
    for (const q of [b, twin]) if (q) { const {p, trim} = lies(q); for (const [what, more] of asked ? [['day']] : [['day', {trim, berth: berthData(q.id, list)}], ['night', {trim: 0}]]) g.put('prop/lifeboat-collapsible', ...p, 0, {with: what === 'night' ? {cover: false} : {trim}, ...(!asked && {night: launched(what, {id: q.id, ...more})})}); }
  });
}
