// The account of everything loose aboard: takes the lines of the sources, packs
// them, puts the packages into rooms and stacks, weighs them, floats them and adds
// it all up. Every package can be followed to its line and back.
//
//   node fresh/crew/tools/stowage-account.mjs            write crew/runs/stowage.json, print the sums
//   node fresh/crew/tools/stowage-account.mjs line <id>  where a line went
//   node fresh/crew/tools/stowage-account.mjs at <stack> what lines a stack holds
//   node fresh/crew/tools/stowage-account.mjs room <id>  what a room holds
//
// The lines are in stowage-lines.mjs. The stacks are planned, not yet built: `drawn`
// says what is to be drawn of them.
import {writeFileSync} from './runs-lock.mjs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {rooms as planRooms, roomOf} from '../../ship/plan.mjs';
import {sources, manifest, packs, stores, parts, refused, changed, STATUS} from './stowage-lines.mjs';

// Where the three lists stand. STOWAGE_RUNS names another folder, to try a change on a copy.
export const listAt = name => process.env.STOWAGE_RUNS ? resolve(process.env.STOWAGE_RUNS, name) : fileURLToPath(new URL('../runs/' + name, import.meta.url));
export const SEA = 1025, TON = 1016.05;
const LB = .45359237, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// --- packages: volume, weight, does it float ---------------------------------------------
export const kinds = Object.fromEntries(Object.entries(packs).map(([id, k]) => {
  const m3 = k.size[0] * k.size[1] * k.size[2], kg = k.kg ?? m3 / .0283168 / k.barr * TON, goods = k.form !== 'none';
  const wet = kg + SEA * m3 * (1 - k.solid); // when all that can fill has filled
  // What fills at once (churn, carcass, open rack) has no time afloat.
  const after = kg / (m3 * k.solid) < SEA, atOnce = k.soak <= .05;
  return [id, {id, ...k, m3, kg, density: kg / m3, wet, goods, floats: goods ? (atOnce ? after : kg / m3 < SEA) : null, floatsSoaked: goods ? after : null, weightStatus: k.weighed ?? (k.status === 'photograph' ? 'estimated' : k.status) /* a picture shows a size, never a weight */}];
}));

// --- places ------------------------------------------------------------------------------
// fill: the share of the clear space goods may take, for passages, beams, hatch and
// broken stowage. draw: are its packages drawn, or why not.
const hold = {fill: .7, draw: true}, store = {fill: .6, draw: true}, not = why => ({fill: .6, draw: false, why});
const OTHER = not('a room of another trade: its shelves are drawn there, the goods are only counted');
export const places = {
  'tank-no1-cargo-hold': {...hold, held: 'under cargo'}, 'tank-no2-hold-port': {...hold, held: 'under cargo'}, 'tank-no2-hold-starboard': {...hold, held: 'under cargo'},
  'tank-cargo-reserve-coal-port': {...hold, held: 'under a deck'}, 'tank-cargo-reserve-coal-starboard': {...hold, held: 'under a deck'},
  'lower-orlop-cargo': {...hold, held: 'under a deck'}, 'orlop-cargo-forward': {...hold, held: 'under a deck'}, 'orlop-cargo-motor-cars': {...hold, fill: .6, held: 'lashed, under a deck'}, 'orlop-aft-cargo': {...hold, held: 'under a deck'},
  'orlop-refrigerated-starboard': {...hold, held: 'behind a shut lagged door'}, 'orlop-refrigerated-port': {...hold, held: 'behind a shut lagged door'}, 'orlop-refrigerated-forward-starboard': {...hold, held: 'behind a shut lagged door'}, 'orlop-refrigerated-aft-access': store,
  'orlop-specie-room': {...store, held: 'behind a locked door'}, 'orlop-mail': {...hold, fill: .75}, 'g-post-office': {...store, fill: .4}, 'g-registered-letter-room': {...store, held: 'behind a locked door'},
  'orlop-baggage': {...hold, fill: .65}, 'g-baggage': {...hold, fill: .6}, 'g-flour': {...store, fill: .7},
  cabins: {name: 'Cabins, public rooms and quarters throughout', ...not('spread through the ship; what lies about in a cabin is drawn with the cabin')},
  decks: {name: 'Boat deck and promenades', ...not('drawn by the trades of the deck: boats, deck chairs, lifebuoys')},
  bunkers: {name: 'Bunkers of boiler rooms 1 to 6', ...not('in bulk; the heaps in sight are drawn by the engine trades')},
  tanks: {name: 'Seven fresh-water tanks, fore and aft', ...not('a liquid in shut tanks')},
};
for (const id of ['b-restaurant-larder', 'b-restaurant-fish-store', 'b-chef-s-larder', 'd-china2a', 'd-china2b', 'd-glass', 'd-glass2', 'd-pl2', 'd-pantry1-starboard', 'd-pantry1-port', 'd-pantry2', 'd-kitchen-coal', 'f-third-class-pantry-starboard', 'f-third-class-pantry-port', 'f-linen-aft-compartment', 'f-linen-forward-compartment', 'f-aft-turbine-port-linen', 'f-aft-turbine-starboard-linen', 'b-passage-store-1', 'b-passage-store--1', 'c-lamp-keeper', 'd-fore-store', 'e-store-peak', 'f-aft-store', 'e-fore-store', 'f-peak-store', 'e-aft-trunk', 'deck-chairs', 'deck-store', 'g-aft-stern-store', 'g-fore-store', 'orlop-fore-store', 'g-paint', 'g-engineers-starboard', 'g-engineers-port']) places[id] = OTHER;
// How much of its space a room really takes with ways, doors, pillars, pipes and hatches
// kept clear: tried out, stack by stack, by stowage-place.mjs.
const TAKES = {'tank-no1-cargo-hold': .257, 'lower-orlop-cargo': .331, 'orlop-refrigerated-port': .45, 'orlop-refrigerated-starboard': .412, 'orlop-refrigerated-forward-starboard': .48, 'tank-no2-hold-port': .357, 'tank-no2-hold-starboard': .259, 'orlop-cargo-forward': .269, 'orlop-cargo-motor-cars': .415, 'orlop-aft-cargo': .393, 'tank-cargo-reserve-coal-starboard': .411, 'tank-cargo-reserve-coal-port': .53, 'g-bacon': .4,
  'orlop-baggage': .42, 'g-meat-poultry': .22, 'g-beef-forward': .27, 'g-milk-small': .35,
  'g-vegetables': .39, 'g-milk-butter': .36, 'g-flour': .36, 'g-mutton': .42, 'g-fruit': .36, 'g-baggage': .4, 'orlop-specie-room': .33, 'g-eggs-forward': .4, 'orlop-mail': .53, 'orlop-mineral-water': .5, 'g-poultry-game': .41, 'orlop-bulk-store': .32, 'g-beef-aft': .33, 'orlop-fruit-vegetable': .42, 'e-potato-store': .5, 'e-potato-bin': .33, 'g-eggs-potatoes': .5, 'g-registered-letter-room': .33, 'orlop-champagne': .171 /* the two racks of the plan */};
for (const [id, fill] of Object.entries(TAKES)) places[id] = {...(places[id] ?? store), fill};
const PSEUDO = new Set(['cabins', 'decks', 'bunkers', 'tanks']);
const placeOf = id => {
  const c = places[id] ?? store; if (PSEUDO.has(id)) return {id, ...c, m2: null, h: null, m3: null, cap: Infinity, held: 'in place'};
  const r = roomOf(id); if (!r) throw Error(`no room ${id}`);
  const xs = r.ring.map(p => p[0]), m2 = Math.abs(r.ring.reduce((s, q, i) => { const n = r.ring[(i + 1) % r.ring.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0)) / 2;
  return {id, name: r.name, deck: r.d, x: [r1(Math.min(...xs)), r1(Math.max(...xs))], ...c, m2, h: r.height, m3: m2 * r.height, cap: m2 * r.height * c.fill, held: c.held ?? 'on racks or floor behind a shut door'};
};
export const SEALED = new Set(['orlop-specie-room', 'g-registered-letter-room']);

// Where cargo goes. No stowage plan is known: heavy low, cool goods in the cold rooms,
// value under lock, the car where the plan of the ship writes "motor cars", the rest above.
const LAST = ',tank-cargo-reserve-coal-starboard,orlop-refrigerated-forward-starboard,orlop-refrigerated-starboard,orlop-refrigerated-port,tank-cargo-reserve-coal-port*'; // "cargo or reserve coal" on the plan; then a cold room that has nothing to cool
const LOW = ('tank-no1-cargo-hold,lower-orlop-cargo,tank-no2-hold-port,tank-no2-hold-starboard' + LAST).split(','), MID = ('tank-no2-hold-starboard,tank-no2-hold-port,orlop-cargo-motor-cars,orlop-cargo-forward' + LAST).split(','), HIGH = ('orlop-cargo-motor-cars,orlop-cargo-forward,orlop-aft-cargo' + LAST).split(',');
const COOL = 'orlop-refrigerated-starboard,orlop-refrigerated-port*'.split(','), LOCK = 'orlop-specie-room,orlop-aft-cargo*'.split(',');
const wayOf = (pack, what) => /opium|silver|raw silk|silk goods|silk crape/.test(what) ? [LOCK, 'of value: under lock in the specie room'] : ['X', 'X2', 'U', 'EG', 'P'].includes(pack) ? [COOL, 'spoils: in the cold cargo rooms aft'] : pack === 'Q' ? [LOW, 'heavy: at the bottom of holds 1 and 2'] : ['A', 'J', 'I'].includes(pack) ? [['orlop-cargo-motor-cars*'], 'large: the orlop of No. 2, named for motor cars'] : ['H', 'O', 'HG', 'L', 'LJ', 'M', 'BM', 'W', 'W2', 'T'].includes(pack) ? [MID, 'heavy: low in No. 2'] : [HIGH, 'light and dry: the orlops'];

// --- the lines ---------------------------------------------------------------------------
export function lines() {
  const out = []; let n = 0;
  for (const row of manifest.trim().split('\n')) {
    const [page, who, goods] = row.split('|'); n++; let k = 0;
    for (const bit of goods.split(/; (?=\d+ [A-Z])/)) {
      const m = /^(\d+) ([A-Z0-9]+) ([^~!]+?)(?: ~(\d+))?(?: !(.*))?$/.exec(bit); if (!m || !packs[m[2]]) throw Error(`cannot read: ${row} / ${bit}`);
      const [, c, pack, what, nyt, note] = m, [way, whyRoom] = wayOf(pack, what), count = +c;
      out.push({id: `cargo-${String(n).padStart(3, '0')}${'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'[k++]}`, group: 'cargo', what, owner: who, count, unit: 'package', pack, packages: count, rooms: way, whyRoom, status: pack === 'BM' ? 'estimated' : 'recorded for this voyage',
        source: `hearing p${page}`, checked: nyt === undefined ? 'New York Times agrees' : `New York Times ${+nyt ? 'has ' + nyt : 'does not print it'}`, ...(nyt !== undefined && {other: {nyt: +nyt}}), ...(note && {note}), why: pack === 'BM' ? note : null});
    }
  }
  for (const row of stores.trim().split('\n')) {
    const f = row.split('|'), [id, group, what, count, unit, pack, per, rooms, status, source, other, why] = f; if (f.length !== 12 || !packs[pack]) throw Error(`cannot read: ${row}`);
    const l = {id, group, what, owner: group === 'mail' ? 'the post offices' : group === 'baggage' || group === 'people' || group === 'animals' ? 'passengers and crew' : 'the ship', count: +count, unit, pack, rooms: rooms.split(','), whyRoom: 'the room of that name', status, source, ...(other && {other}), why: why || null};
    if (parts[id]) {
      l.parts = parts[id].split(', ').map(s => { const [, c, b, what] = /^(\d+)(?::(\d+))? (.+)$/.exec(s), per = +(b ?? packs[pack].pack[0]); return {what, count: +c, per, packages: Math.ceil(+c / per)}; });
      l.count = l.parts.reduce((s, q) => s + q.count, 0); l.packages = l.parts.reduce((s, q) => s + q.packages, 0);
    } else { l.per = per === '-' ? packs[pack].pack[0] : +per; l.packages = pack === 'TN' ? l.count : Math.ceil(l.count / l.per - 1e-9); }
    out.push(l);
  }
  const seen = new Set(); for (const l of out) { if (seen.has(l.id)) throw Error(`twice: ${l.id}`); seen.add(l.id); }
  for (const l of out) {
    const k = kinds[l.pack];
    // The weight: of the packages, less what the last one lacks.
    l.kg = l.parts || l.group === 'cargo' || !l.per ? l.packages * k.kg : k.kg * l.count / l.per; l.m3 = l.packages * k.m3;
    l.weightStatus = l.pack === 'TN' ? l.status : k.weightStatus; // counted in tons: the count is the weight
    l.nest = nest(l, k); l.verdict = l.packages ? 'accounted' : 'nothing to place';
  }
  return out;
}
// item > pack > (stack > room follows from the stowing)
const nest = (l, k) => l.parts ? l.parts.map(q => ({items: q.count, item: q.what, to: q.per, packages: q.packages, in: k.name})) : l.per ? [{items: l.count, item: l.unit, to: l.per, packages: l.packages, in: k.name}] : k.pack && l.group === 'cargo' ? [{items: l.packages * k.pack[0], item: k.pack[1], to: k.pack[0], packages: l.packages, in: k.name}] : [{items: l.packages, item: k.name, to: 1, packages: l.packages, in: k.name}];

// --- stowing -----------------------------------------------------------------------------
// A stack: as many as stand on a floor of about 1.5 by 1.0 m, up to the head of a man or
// to what the package bears. Meat hangs in one row; a car stands alone.
const TIERS = {cask: 2, meat: 2, churn: 2, carcase: 1, beams: 2, coil: 3, rack: 3, trunk: 3, none: 1};
// In a small store a stack is smaller, or it leaves no way round it.
export function stackOf(k, h, m2 = 99) {
  if (k.form === 'none') return {nx: 1, ny: 1, nz: 1, each: 1e9};
  if (k.form === 'bin') return {nx: 4, ny: 1, nz: 4, each: 16}; // a rack of the plan
  if (k.form === 'opensack') return {nx: 4, ny: 3, nz: 1, each: 12}; // the sorting frame
  const [l, b] = m2 < 16 ? [.75, .6] : m2 < 45 ? [1.05, .75] : [1.5, 1.0], nx = Math.max(1, Math.round(l / k.size[0])), ny = Math.max(1, Math.round(b / k.size[1])), nz = Math.max(1, Math.min(TIERS[k.form] ?? 99, Math.floor((Math.min(h > 3.5 ? h * .47 : 2.0, (h ?? 2.2) - (k.form === 'meat' ? .3 : .35) /* beam, and battens for what stands */) + 1e-6) / k.size[2]))); // in a deep hold: two stacks, one on the other
  return {nx, ny, nz, each: nx * ny * nz};
}
export function stow(all = lines()) {
  const rooms = new Map(), room = id => { if (!rooms.has(id)) rooms.set(id, {...placeOf(id), used: 0, take: []}); return rooms.get(id); };
  // Those with one room only come first, so nobody takes it from them.
  for (const l of [...all].sort((a, b) => a.rooms.length - b.rooms.length || (a.id < b.id ? -1 : 1))) {
    let left = l.packages; const v = kinds[l.pack].m3; l.at = [];
    for (const name of l.rooms) {
      if (!left) break; const last = name.endsWith('*'), q = room(name.replace('*', '')), n = last ? left : Math.min(left, Math.max(0, Math.floor((q.cap - q.used) / v))); if (!n) continue;
      left -= n; q.used += n * v; q.take.push([l, n]); l.at.push({room: q.id, packages: n});
    }
    if (left) throw Error(`${l.id}: ${left} packages without a place`);
  }
  const stacks = [];
  for (const q of rooms.values()) for (const pack of [...new Set(q.take.map(t => t[0].pack))]) {
    const k = kinds[pack], s = stackOf(k, q.h, q.m2 ?? 99), mine = q.take.filter(t => t[0].pack === pack); let i = 0, cur = null;
    // The last stack but one has been taken from: it is lower by what the last has room for.
    const total = mine.reduce((v, t) => v + t[1], 0), many = Math.ceil(total / s.each), low = q.draw && many > 1 && s.nz > 2 && s.nx * s.ny > 1 && !/motor-cars|refrigerated/.test(q.id) /* there every stack bears another */ && !/meat|bin|opensack/.test(k.form) ? Math.min(many * s.each - total, Math.floor(s.each * .35)) : 0, holds = () => i === many - 1 ? s.each - low : s.each;
    for (const [l, n] of mine) for (let left = n; left > 0;) {
      if (!cur || cur.n === holds()) { stacks.push(cur = {id: `${q.id}/${pack}/${String(++i).padStart(3, '0')}`, room: q.id, pack, n: 0, grid: [s.nx, s.ny, s.nz], verdict: q.draw ? 'drawn' : 'counted, not drawn', ...(q.draw ? {} : {why: q.why}), of: []}); if (low >= s.nx * s.ny && i === many - 1) cur.started = 1; }
      const take = Math.min(left, holds() - cur.n), was = l.sent ?? 0; cur.of.push([l.id, was + 1, was + take]); l.sent = was + take; cur.n += take; left -= take;
    }
  }
  for (const l of all) delete l.sent;
  // A stack that is not full stands on less floor: the smallest on which it does not topple.
  for (const t of stacks) {
    const [a, b, c] = t.grid, [l, w, h] = kinds[t.pack].size; if (t.started || t.n >= a * b * c || t.n > 1e6 || a * b * c > 1e6 || /bin|opensack/.test(kinds[t.pack].form)) continue; let best = null;
    for (let i = 1; i <= a; i++) for (let j = 1; j <= b; j++) { const k = Math.ceil(t.n / (i * j)); if (k > c || k > 1 && k * h > 2.2 * Math.min(i * l, j * w)) continue; if (!best || i * j < best[0] * best[1] || i * j === best[0] * best[1] && Math.abs(i * l - j * w) < Math.abs(best[0] * l - best[1] * w)) best = [i, j, k]; }
    if (best) t.grid = best;
  }
  return {lines: all, rooms: [...rooms.values()], stacks};
}

// --- what it costs to draw -----------------------------------------------------------------
// Triangles of a stack near (single packages with their marks, only the outer ones), in the
// middle distance (one block, relief drawn) and far (a box, or a low drum).
const CURVED = new Set(['cask', 'churn', 'roll', 'coil', 'sack', 'mailsack', 'bag', 'meat', 'basket']);
export const cost = (k, grid) => { const [a, b, c] = grid, outer = a * b * c - Math.max(0, a - 2) * Math.max(0, b - 1) * Math.max(0, c - 1); return {near: outer * (CURVED.has(k.form) ? 180 : 60), mid: CURVED.has(k.form) ? 220 : 90, far: CURVED.has(k.form) ? 40 : 12}; };

export function account() {
  const {lines: all, rooms, stacks} = stow(), sum = (a, f) => a.reduce((s, v) => s + f(v), 0), groups = [...new Set(all.map(l => l.group))], drawnIn = new Map(rooms.map(q => [q.id, q.draw]));
  const by = groups.map(g => {
    const m = all.filter(l => l.group === g), t = sum(m, l => l.kg) / TON, s = st => sum(m.filter(l => l.status === st), l => l.kg) / TON;
    return {group: g, lines: m.length, packages: sum(m, l => l.packages), tons: t, m3: sum(m, l => l.m3), count: Object.fromEntries(STATUS.map(st => [st, r2(s(st) / t)]).filter(([, v]) => v)), weight: Object.fromEntries(STATUS.map(st => [st, r2(sum(m.filter(l => l.weightStatus === st), l => l.kg) / TON / t)]).filter(([, v]) => v)), drawn: sum(m, l => sum(l.at, a => drawnIn.get(a.room) ? a.packages : 0))};
  });
  const roomRows = rooms.map(q => {
    const mine = q.take, solid = sum(mine, ([l, n]) => n * kinds[l.pack].m3 * kinds[l.pack].solid), kg = sum(mine, ([l, n]) => n * l.kg / l.packages), st = stacks.filter(s => s.room === q.id), c = st.map(s => cost(kinds[s.pack], s.grid)), up = sum(mine, ([l, n]) => kinds[l.pack].floats ? n * (SEA * kinds[l.pack].m3 - kinds[l.pack].kg) : 0);
    return {id: q.id, name: q.name, deck: q.deck ?? null, x: q.x ?? null, m2: q.m2 && r1(q.m2), height: q.h && r2(q.h), m3: q.m3 && r1(q.m3), fill: q.fill, packages: sum(mine, t => t[1]), goodsM3: r1(q.used), full: q.m3 ? r2(q.used / q.m3) : null, fits: q.used <= q.cap + 1e-6, tons: r1(kg / TON),
      permeability: q.m3 ? {dry: r2(1 - q.used / q.m3), soaked: r2(1 - solid / q.m3)} : null, liftTons: r1(up / TON), held: q.held, drawn: q.draw, ...(q.draw ? {} : {why: q.why}), stacks: st.length, triangles: q.draw ? {near: sum(c, v => v.near), mid: sum(c, v => v.mid), far: sum(c, v => v.far)} : null, bytes: q.draw ? st.length * 64 : 0};
  }).sort((a, b) => a.id < b.id ? -1 : 1);
  const kindRows = Object.values(kinds).map(k => ({...k, barr: k.barr ?? null, pack: k.pack ?? null, m3: +k.m3.toFixed(4), kg: r1(k.kg), density: Math.round(k.density), wet: r1(k.wet), count: sum(all.filter(l => l.pack === k.id), l => l.packages), drawn: sum(stacks.filter(s => s.pack === k.id && s.verdict === 'drawn'), s => s.n)})).filter(k => k.count);
  const empty = [...(planRooms.values?.() ?? Object.values(planRooms))].filter(q => (/^orlop-|^lower-orlop|cargo-hold|reserve-coal|no2-hold/.test(q.id) || (q.d === 'G' && q.id.startsWith('g-') && q.ring && q.ring[0][0] < 77)) && /cargo|cold|store|thaw|empties|hold/i.test(q.name) && !rooms.some(v => v.id === q.id)).map(q => ({id: q.id, name: q.name}));

  // Against her draught: Harland and Wolff's 13,550 tons to carry at 34 ft 7 in, 143.8 tons to the inch.
  const load = 13550 - 7 * 143.8, known = sum(all, l => l.kg) / TON, cargo = by.find(g => g.group === 'cargo');
  const freight = 426, weights = {
    load: {tons: Math.round(load), how: '13,550 tons dead weight at 34 ft 7 in (hw), less 7 inches at 143.8 tons, for 33 ft 8 in forward and 34 ft 4 in aft on leaving Southampton (British inquiry, day 2)', status: 'derived'},
    accounted: Math.round(known), left: Math.round(load - known), leftIs: 'Ballast and boiler feed water in the double bottom, water in the boilers if the makers did not count it in her light weight, and the error of a mean draught (an inch is 144 tons). No source gives any of them.',
    cargo: {tons: Math.round(cargo.tons), measurement: Math.round(cargo.m3 / 1.13267), nyt: 1400, ismay: [800, 900], freightPounds: freight, shillingsPerTon: r1(freight * 20 / cargo.tons), shillingsPerMeasurementTon: r1(freight * 20 / (cargo.m3 / 1.13267)), shillingsIf1400: r1(freight * 20 / 1400)},
  };
  // The same packages with the counts of the New York Times.
  weights.cargo.tonsWithNyt = Math.round(sum(all.filter(l => l.group === 'cargo'), l => (l.other?.nyt ?? l.count) * kinds[l.pack].kg) / TON);
  const drawnRooms = roomRows.filter(q => q.drawn), worst = [...drawnRooms].sort((a, b) => b.triangles.mid - a.triangles.mid)[0];
  const budget = {
    kindsDrawn: kindRows.filter(k => k.drawn).length, forms: [...new Set(kindRows.filter(k => k.drawn).map(k => k.form))].length, stacks: stacks.filter(s => s.verdict === 'drawn').length, allMid: sum(drawnRooms, q => q.triangles.mid), allFar: sum(drawnRooms, q => q.triangles.far),
    worst: {room: worst.id, stacks: worst.stacks, mid: worst.triangles.mid, near: worst.triangles.near}, placingBytes: sum(drawnRooms, q => q.bytes),
    target: {ms: .5, at: '1920x1080, present card', worstViewTriangles: 60000, draws: 24, nearPackages: 160, floating: 64, textureMB: 11, meshMB: 2}, status: 'estimated: nothing is built or timed yet',
  };
  return {all, stacks, out: {
    about: 'Everything loose aboard Titanic on leaving Queenstown. Written by fresh/crew/tools/stowage-account.mjs from stowage-lines.mjs: do not edit.', stage: 'account only: stacks are planned, none is built', units: 'metres, kilograms, tons of 2,240 lb', sources, groups: by.map(g => ({...g, tons: r1(g.tons), m3: r1(g.m3)})), changed,
    totals: {lines: all.length, packages: sum(all, l => l.packages), inRooms: sum(roomRows, q => q.packages), drawn: sum(stacks, s => s.verdict === 'drawn' ? s.n : 0), countedNotDrawn: sum(stacks, s => s.verdict === 'drawn' ? 0 : s.n), tons: r1(known)}, weights, budget,
    kinds: kindRows, rooms: roomRows, lines: all.map(l => { const k = kinds[l.pack]; return {...l, rooms: undefined, kg: r1(l.kg), m3: r1(l.m3), each: {size: k.size, kg: r1(k.kg)}, floats: k.floats, floatsSoaked: k.floatsSoaked, soakHours: k.soak, wetKg: k.goods ? r1(l.packages * k.wet) : null, flood: flood(k)}; }),
    empty, statusOf: '`status` speaks of the COUNT of a line, `weightStatus` of its weight. Only the bunker coal is recorded in tons. Every other weight is worked out from a trade measure or a certificate (derived), or from the size of the package and a stowage table (estimated).',
    refused: refused.map(([id, what, source, verdict]) => ({id, what, source, verdict})), stacks,
  }};
}
export const flood = k => !k.goods ? 'not goods' : k.floats && k.floatsSoaked ? 'lifts as soon as the water passes it and stays afloat: presses under the deck above, or comes out by the hatch' : k.floats ? `lifts, then sinks when it has filled, after about ${k.soak} h` : 'stays where it is';

if (import.meta.filename === process.argv[1]) {
  const {out, stacks, all} = account(), [, , verb, id] = process.argv, say = v => console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 1));
  if (verb === 'line') { say(out.lines.find(l => l.id === id) ?? `no line ${id}`); for (const s of stacks) for (const [l, a, b] of s.of) if (l === id) say(`  ${s.id}  packages ${a} to ${b}  ${s.verdict}`); }
  else if (verb === 'at') { const s = stacks.find(s => s.id === id); say(s ?? `no stack ${id}`); for (const [l] of s?.of ?? []) { const q = all.find(v => v.id === l); say(`  ${l}: ${q.count} ${q.unit} of ${q.what}, ${q.owner}, ${q.source}`); } }
  else if (verb === 'room') { say(out.rooms.find(q => q.id === id) ?? `no room ${id}`); for (const l of all) for (const a of l.at) if (a.room === id) say(`  ${l.id}  ${a.packages} of ${l.packages}  ${kinds[l.pack].name}: ${l.what}`); }
  else {
    // One line to a line, so a change shows in a comparison.
    const {lines: L, stacks: S, rooms: R, kinds: K, ...head} = out, rows = a => '[\n' + a.map(v => '  ' + JSON.stringify(v)).join(',\n') + '\n ]';
    writeFileSync(listAt('stowage.json'),JSON.stringify(head, null, 1).replace(/\n}$/, '') + `,\n "kinds": ${rows(K)},\n "rooms": ${rows(R)},\n "lines": ${rows(L)},\n "stacks": ${rows(S)}\n}\n`);
    console.table(out.groups.map(({count, weight, ...g}) => ({...g, count: JSON.stringify(count), weight: JSON.stringify(weight)}))); console.table(R.map(({id, m3, goodsM3, full, fits, tons, packages, stacks, permeability: p, liftTons, triangles: t}) => ({id, m3, goodsM3, full, fits, tons, packages, stacks, dry: p?.dry, soaked: p?.soaked, liftTons, mid: t?.mid})));
    console.table(K.map(({id, name, form, count, drawn, kg, density, floats, floatsSoaked}) => ({id, name, form, count, drawn, kg, density, floats, floatsSoaked}))); say(out.totals); say(out.weights); say(out.budget); say('rooms left empty: ' + out.empty.map(q => q.id).join(', '));
  }
}
