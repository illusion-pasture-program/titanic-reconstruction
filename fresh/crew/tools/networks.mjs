// No pipe is decoration. Draws the ship in memory and holds every pipe, duct, cable and
// drain in it against the ship's networks (ship/networks.mjs, crew/runs):
//
//   node fresh/crew/tools/networks.mjs                 what is wrong, by part
//   node fresh/crew/tools/networks.mjs --list          every piece with its place
//   node fresh/crew/tools/networks.mjs --loose         only what names no run
//   node fresh/crew/tools/networks.mjs --only machinery,passage   these modules
//   node fresh/crew/tools/networks.mjs --part br2      parts whose id has this
//   node fresh/crew/tools/networks.mjs --faults        only the lists themselves: resolve()
//   node fresh/crew/tools/networks.mjs --steel         runs that go through a member of the
//                                                      ship's steel: steel-cross.mjs
//
//   loose    names no run of the networks
//   unknown  names a run that is not there
//   astray   lies more than 3 cm off the runs its part names
//   air      its run has an end that meets nothing
//   open     is drawn to a place where nothing takes it up, no wall, thing or other pipe, and
//            where one can see it: the list may be in order and the drawing not
//   step     goes on there only as a thinner pipe, so that a blunt end stands in sight
//            (both: open-ends.mjs)
//   way      stands where a man climbs: `inWay` in ship/networks.mjs, for every ladder
//            of the ship, whatever service it is and whether it names a run or not
//
// Found by shape: whatever is drawn with g.tube(), and any long thin round thing made
// with g.turn(). Found by name: a part called pipe, duct, trunk, flue, conduit, cable,
// drain, scupper or vent, whatever it is made of. What is a tube and no pipe (a rail, a
// rope, the leg of a chair) stands in NO_PIPE below, with the reason. Nothing else is
// let off.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {lineOf, entries, blocked, inWay} from '../../ship/networks.mjs';
import {resolve} from '../../ship/systems.mjs';
import {openEnds} from './open-ends.mjs';
import {renumber, isFire, isBunker} from './electrical-match.mjs';

export const OFF = .03;
const NAMED = /pipe|duct\b|ducts|trunk|flue|conduit|cable|wiring|wires?\b|drain|scupper|\bvent|steam-main|hydrant|sprinkl/i;
// Tubes that are no pipes. [what the part is called, the material, why]
export const NO_PIPE = [
  [/ladder|^cabins\/stairs|gangway|-stair$|\/steps|machinery-(way-6|spirals|er-steps)|^stairs\/.*\/(gate|walls)|kind\/(stairs\/gate|second\/gate|topside\/steps)|baths\/mail\/stair/, null, 'rungs, strings, stays and hand rails of ladders and stairs'],
  [/rail|stanchion|barrier|(front|houses|deck-a|second-thirdsmoke|lounge)\/?-?.*posts?$|machinery-(er|tr|el)-(galler|floor)|gallery$|docking-bridge|a-end-rods|casing-rails|deck-a\/front-stays|baths\/pool\/steps|restaurant\/cafe-stand/, null, 'rails and stanchions'],
  [/rigging|mast|aerial|derrick|crane|nest$|stays$|-stays|windlass|winch|capstan|cable-locker|mooring$|spare-anchor|bower-anchors|a-cloths|weather-line|ensign|^flags\/|staff|kind\/(topside\/lifebuoy|boatWinch|furnish\/cable)|stem-hawse|docking-gear|bridge-gear|roof-gear|^front\/hood/, null, 'spars, wire, rope, chain and the gear that works them'],
  [/^kind\/furnish\/(cot|steerage|bed|bunk|bedstead|berth|cane|salonChair|armchair|wickerArm|suiteSideChair|morocco|hanging|lathe)|^kind\/cabin\/(rod|rings|stem)|^kind\/lower\/(crew-bunks|bunks|berths|flap|lifebelt|ring|tidy|jacket)|^lower\/.*\/(furniture|curtains)|^first\/.*(furniture|press|walls)|^kind\/first\/(dressing|wash|chair|stand-(dressing-table|bed-scroll|chair-wicker))/, null, 'frames of beds, bunks and chairs, hooks, curtain rods'],
  [/^kind\/second\/(spindle|tub|smokeChair|colonnette|elbow|capPost|hallColumn|smokeColumn|wicker|piano|sideboard|shelves)|^second-.*walls|^kind\/dining\/(cane|post|tea|palm)|^dining\/|^kind\/stairs\/(wicker|settee)|^kind\/restaurant\/(rose|cloth|ivy|cane|cafe-cane|carmine|high-chair|waiter|settee|tapestry|easy|recliner|palm|planter|parlour|deck-table|shield)|^restaurant\/(?!.*lights)/, null, 'legs, rails and spindles of furniture, columns, curtain rods, stalks of plants, turned ornament'],
  [/^smoke\/(furniture|fender|grate|fire-wall)|^kind\/lounge\/|^lounge\/(?!electrolier|lights)|^smoke\/|^stairs\/(boat|aft|aft-B|(A|B)(\/(port|starboard))?\/wall-)|^first\//, /^(?!.*(iron|lead)).*$/i, 'legs and rails of furniture, ornament, glazing bars and grates'],
  [/^baths\/(gym|electric\/(open|closed)|(electric|turkish)\/[^/]+\/doors$|turkish\/(dado|doors|screens|dressing-table|windows)|pool\/pillars|mail)|^kind\/baths\/(sling|mailbags|gym-column|lattice)/, null, 'apparatus and furniture of the gymnasium and baths'],
  [/^baths\/pool\/taps$/, /brass/, 'necks of the two bib taps, bent down over their sink arm', .0115],
  [/^kind\/machinery\/(smokedoor|shovel|irons|bucket|bale|hand-lamp)/, null, 'hinges and handles of doors and tools'],
  [/^ground-tackle\/screen$/, null, 'crossed bars of the lattice screen on C, with the handle and hinge pins of its door', .0105],
  [/^hull\/(stem|knuckle-bar|eye-plates)|^kind\/(eye-plate|bossing-laps)/, null, 'bars and laps of the hull plating'],
  [/^marconi\/leads$/, /rubber/, 'wires from one instrument of the wireless set to the next; its supply is el/bridge/cable/marconi', .0085],
  [/^kind\/smoke\/(writing-table|captains-chair|service-stand)$/, /^(mahogany|grate)$/, 'legs and rails of the tables, chairs and stands'],
  [/^machinery-hold-no|^machinery-firemen(-trunk)?$/, /^(?!.*lag)/i, 'pillars, battens and gratings of the holds; hand rail, lamps and brackets of the firemen’s passage and the trunk of its stairs'],
  [/^ceilings\/[C-G]\/(second|third|work)-\d+$/, /^deckhead$/, 'pillars of the ship under the girders, from the list of the steel', .1305],
  // Fittings of the engine and boiler rooms. The last figure is the greatest radius let off:
  // a pipe of the same metal is stouter.
  [/^machinery-(br\d-(pipes|fronts|air\/duct)|steam-pipe-(port|starboard)|er-(steam|exhaust|feed|cold|heater|auxiliaries)|el-(pipes|room)|changeover|tr-)/, /^(?!.*Copper)/, 'bolts, valve spindles, hand wheels, hanger rods, stays and hinges on the pipes and doors', .0255],
  [/^machinery-br\d-pipes/, /machCopper/, 'leads of the ejector gauges, each from the ejector to the gauge beside it', .0075],
  [/^machinery-br\d-(bunkers|gear|shells|ladders)|^kind\/machinery\/boiler|^machinery-er-blocks|^machinery-condenser/, null, 'bars of the bunker doors, rods of the damper gear, rings on the boilers, chain blocks, gauge glasses', .0255],
  [/^machinery-(engine-(port|starboard)|er-stoking$)/, /machCopper|machPlate/, 'oil pipes, each from the oil box or column to its bearing; leads from the regulators to the switch box beside them: joined at both ends on the thing', .0105],
  [/^machinery-thrust|^machinery-turbine$/, /machCopper/, 'oil pipes of the bearings, from the oil box on the same casing', .0205],
  [/^machinery-(engine-(port|starboard)|thrust|turbine$|el-shafts|tunnels-shafts)/, /machSteel|machCast|machForged|machRed|steel-oiled/, 'shafts, columns, piston, valve and eccentric rods'],
  [/^machinery-er-cold$/, /machPlate/, 'pillars under the flat'],
  [/^machinery-(er-(steam|exhaust)|changeover)$/, /machCast/, 'necks cast with the cylinder or valve, from its chest to the flange where the run begins'],
  [/^machinery-changeover$/, /machSteel|machPlate/, 'feet and spindles of the valves', .09],
  [/^machinery-tr-auxiliaries$/, /machSteel/, 'rods of the pumps', .031],
  [/^machinery-(er|tr)-pumps|^kind\/machinery\/duplex-pump/, /machSteel/, 'piston rods, columns and valve levers of the duplex pumps', .033],
  [/^machinery-uptake-/, null, 'rings of angle round the uptakes', .046],
  [/^kind\/machinery\/pump/, null, 'rods and stays of a pump', .0205],
  [/^(passage|onward\/(aft|fore))\/pipe\//, null, 'hanger rods of the mains', .0075],
  // Outside, and the rest of the ship.
  [/^deck-walls\/(funnel-4|poop-(0|1|front)|second-porches)|^front\/entrance-house/, null, 'hand rails, ladder stiles and bars before windows', .0205],
  [/^second-stairs-third-/, /^secondWhite$/, 'the five hand rails of the third-class stairs and their posts, RMG 20508', .0205],
  [/^second-third-dining-forward-fittings-/, /^secondWhite$/, 'the thin painted rod and the hinges of the door of the fan casing, RMG 20506, dots 311 to 325, 440 to 610', .0085],
  [/^second-lobby-shell$/, /^secondWhite$/, 'bead along the cheeks of the lid over the well, third-class entrance on C, RMG 20508', .0075],
  [/^second-stairs-/, /^secondOak$/, 'turned oak of the newels of the second-class stairs', .0095],
  [/^bridge\/pillars$/, /^store\/black-paint$/, 'pillars under the roof of the navigating bridge, one of them in cBridge.jpg', .0405],
  [/^upper\/class-bar$/, null, 'three rails across the boat deck between the classes (Rau; st0393)', .0195],
  [/^stairs\/.*dome\/glass/, /^stairsIron$/, 'iron glazing bars of the two domes, .034 thick (H1579)', .0175],
  [/^upper\/(poop-skylights|skylights)|dome\/glass|^stairs\/aft-B\/painting/, null, 'guard bars and stays of skylights, glazing bars, the rail a painting hangs from', .0165],
  [/^baths\/turkish\/hot-air-plant$/, null, 'the steam pipes of the heater itself, inside its casing', .0225],
  [/^kind\/(furnish\/(grill|saloonChair)|topside\/thermotank|lower\/basin|second\/coppers)|^furnish\/saloon/, null, 'rail of a range, rungs of chairs, copper pans on their rack; and the washstand of a third-class room, whose small tank a steward filled by hand (crew/briefs/plumbing.md)', .0205],
  [/^kind\/prop\/galley-(cup-rack|pan-rack|plate-rack|coppers|table|block|dresser|cabinet|cupboard|cold-locker|coal-box|duckboard|slicer|mincer|hot-plate)/, null, 'posts, hooks, bars and handles of racks, tables and small machines worked by hand', .0305],
  // Stairs and lifts from the plates (trades/ways.mjs, ways-lifts.mjs, #3375).
  [/^ways\/engineers\/(stair|galleries)$/, /^store\/steel-worn$/, 'hand rails of the engineers’ stair and its galleries', .0135],
  [/^ways\/third-dining\/(port|starboard)$/, /^secondWhite$/, 'hand rails of the third-class dining stairs and their posts', .0205],
  [/^ways\/lift-[a-z]+\/(shaft|car|gear)$/, /^(steelWhite|machPlate|machSteel)$/, 'lattice of the gates and cars, rails round the winding gear, its axles', .0365],
  [/^ways\/lift-[a-z]+\/weight$/, /^store\/wire-rope$/, 'ropes from the car over the sheave to the balance weight', .0065],
  [/^stowage(\/|$)/, /^store\/rope-manila$/, 'lashings over the cargo and the cars in the holds'],
  [/^upper\/mooring-pipes$/, null,'openings in the shell for the ropes: pipes in name only'],
];
// A shaft is a room with walls. It has to have a run of the air or of the cables in it.
const SHAFT = /vent|trunk|-light$|light-air|fan-room|fan-ash/, RECESS = /recess/i;
// What is set down with pipes of its own, from the thing to the wall or the floor. It is
// joined where it stands: an entry of its service has to be within REACH of it.
export const FITTED = [
  [/\/(wc|closet|toilet|basin|sink|bath|coppers|stockpot|boilerPot)(@|$)/, ['waste', 'fresh', 'salt', 'galley', 'steam']],
  [/\/(oven|range|grill|roaster)(@|$)/, ['galley', 'air', 'steam', 'el']],
  [/^prop\/galley-(sink|stockpot|bain-marie|hot-press|steam-oven|urns|producer|prover|dish-washer|egg-boiler|range|grill|roaster|bread-oven|dough-mixer|peeler|tank)(@|$)/, ['galley', 'steam', 'fresh', 'waste', 'salt', 'air', 'el']],
  [/lamp|\/(bulkhead|bracket|branch|bowl|lantern|crown|car|candelabrum)(@|$)/, ['el']],
  [/\/(heater|thermotank|fan)(-[^@]*)?(@|$)/, ['el', 'air', 'steam']],
  [/^machinery\/(dial|pump|gauge|boiler|kilroy|ejector|filter|air-pump|circulating|hotwell|refrigerator|regulator|evaporator|feed-tank|ash-hoist)/, null],
  [/^prop\/(duplex-pump|feed-pump|air-pump|circulating-pump|refrigerating-engine|engine-gauge|ash-hoist)(@|$)/, null],
];
export const REACH = 1.6;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(...a);
const out = (s, p) => { for (let i = s.stack.length - 1; i >= 0; i--) { const m = s.stack[i]; p = [0, 1, 2].map(k => m.o[k] + m.X[k] * p[0] + m.Y[k] * p[1] + m.Z[k] * p[2]); } return p; };

// Everything round and long that is drawn while `draw` runs: [{part, kind, pts, r, long, mat}].
// `faces`: the triangles of the ship and of what is set down in it, packed, for open-ends.mjs.
export async function drawn(modules, {marks = false /* also where glands, flanges and joints were drawn */, mesh = false /* the triangles too: 3.5 GB for the whole ship, and nothing here asks for them */, faces = false} = {}) {
  process.env.FRESH_DRAWN = '0';
  const {Ship, MATERIALS} = await import('../../ship/core.mjs'), {assemble} = await import('../../ship/modules.mjs'), {LOG} = await import('../../ship/rooms/machinery-joints.mjs');
  const list = [], P = Ship.prototype, was = {tube: P.tube, turn: P.turn, part: P.part}, names = Object.keys(MATERIALS), ship = new Ship(); let deep = 0;
  // Taken as each module is done, before its triangles are thrown away.
  const chunks = [], kinds = new Map();
  const keep = () => { chunks.push({pos: Float32Array.from(ship.pos), idx: Int32Array.from(ship.idx)}); const K = ship.kinds; if (K?.idx.length) { const pos = Float32Array.from(K.pos), cut = new Map(); for (let i = 0; i < K.idx.length; i += 3) { const name = K.parts[K.vpart[K.idx[i]]].kind; if (!name) continue; if (!cut.has(name)) cut.set(name, []); cut.get(name).push(K.idx[i], K.idx[i + 1], K.idx[i + 2]); } for (const [name, idx] of cut) { if (!kinds.has(name)) kinds.set(name, []); const own = new Map(), pts = []; kinds.get(name).push({idx: Int32Array.from(idx, v => { if (!own.has(v)) { own.set(v, pts.length / 3); pts.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); } return own.get(v); }), pos: Float32Array.from(pts)}); } } };
  // `ends`: how thick it is at its first and its last point. `own`: its own triangles, [chunk, from, to].
  const put = (s, pts, r, how, ends = [r, r]) => { const part = s.current; if (!part) return; const w = pts.map(p => out(s, p)); let long = 0; for (let i = 1; i < w.length; i++) long += len(sub(w[i], w[i - 1])); const k = s.stack.reduce((m, f) => m * len(f.X), 1), e = {part, kind: part.id.startsWith('kind/'), pts: w, r: r * k, ends: ends.map(v => v * k), long, mat: Object.keys(MATERIALS)[s.material] ?? names[s.material], how, own: [chunks.length, s.idx.length, s.idx.length]}; list.push(e); return e; };
  P.tube = function (pts, r, ...a) { const vary = typeof r === 'function', e = deep ? null : put(this, pts, vary ? r(.5) : r, 'tube', vary ? [r(0), r(1)] : undefined); deep++; try { return was.tube.call(this, pts, r, ...a); } finally { deep--; if (e) e.own[2] = this.idx.length; } };
  P.turn = function (prof, ...a) { let e; if (!deep) { const R = Math.max(...prof.map(p => p[0])), z0 = Math.min(...prof.map(p => p[1])), z1 = Math.max(...prof.map(p => p[1])), body = prof.filter(p => p[0] > R * .9).map(p => p[1]); if (R < .4 && z1 - z0 > 12 * R && Math.max(...body) - Math.min(...body) > .8 * (z1 - z0)) e = put(this, [[0, 0, z0], [0, 0, z1]], R, 'turn'); } deep++; try { return was.turn.call(this, prof, ...a); } finally { deep--; if (e) e.own[2] = this.idx.length; } };
  LOG.on = true; LOG.list.length = 0;
  if (faces && mesh) throw Error('Ask for the faces or the mesh, not for both');
  try { await assemble(ship, {...(modules && {only: modules}), each: () => { if (faces) keep(); }, mesh}); if (faces) keep(); /* the objects drawn last */ } finally { Object.assign(P, was); LOG.on = false; }
  const log = LOG.list.splice(0), trunks = log.filter(e => e.what === 'trunk').map(e => ({part: ship.byId.get(e.part), pts: e.at, r: Math.min(e.w, e.h), long: 9, mat: '', how: 'trunk'})).filter(e => e.part);
  // Pipes of the machinery drawn with pipe(): joined.mjs asks after their ends, and knows
  // every tee, valve and gland by name, which open-ends.mjs does not.
  const told = new Set(log.filter(e => e.what === 'pipe' && e.part.startsWith('machinery-')).map(e => `${e.part} ${e.from}`)); for (const e of list) if (told.has(`${e.part.id} ${e.own[1]}`)) e.told = true;
  // The castings at which pipes part (rooms/machinery-joints.mjs) say themselves where they are: the
  // pipe ends at the flange, and the casting goes on. One that stops short of it still ends in the air.
  for (const e of log) if (e.what === 'cast') trunks.push({part: ship.byId.get(e.part) ?? {id: ''}, kind: e.part.startsWith('kind/'), pts: e.at, r: e.r, long: 0, mat: '', how: 'cast'});
  const bends = new Set(log.filter(e => e.what === 'bend').map(e => `${e.part} ${e.from}`)); for (const e of list) if (bends.has(`${e.part.id} ${e.own[1]}`)) e.how = 'bend';
  // A part taken over by a trade was drawn and put away again: it is not in the ship.
  const there = new Set([...ship.parts, ...ship.kinds?.parts ?? []]);
  return {ship, list: [...list, ...trunks].filter(e => there.has(e.part) && !e.part.by), ...(faces && {faces: {chunks, kinds}}), ...(marks ? {marks: log.filter(e => ['gland', 'flange', 'joint', 'blank', 'valve'].includes(e.what)).map(e => e.at[0])} : {})};
}

// The nearest any of the lines comes to p.
const away = (lines, p) => { let best = Infinity; for (const w of lines) for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], d = sub(w.line[i], a), l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l2)), o = Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t); if (o < best) best = o; } return best; };

// What is wrong with the pieces. `excused`: NO_PIPE, or a list made for a test.
export function judge({ship, list, faces}, {excused = NO_PIPE, all = entries()} = {}) {
  const byId = new Map(all.map(e => [e.id, e])), {faults} = resolve(all), open = new Set(faults.filter(f => /meets nothing|reached by no source/.test(f)).map(f => f.slice(0, f.indexOf(': ')))), found = [], lines = new Map();
  const free = (p, mat, r = 0) => excused.find(([id, m, , most = Infinity]) => (!id || id.test(p.id)) && (!m || m.test(mat)) && r <= most);
  const netOf = p => { for (let q = p; q; q = ship.byId.get(q.parent)) if (q.net) return q.net; return null; };
  const seen = new Set();
  const look = (part, mat, net, piece) => {
    if (!net) { found.push({what: 'loose', part: part.id, ...piece}); return; }
    for (const n of net) if (!byId.has(n)) { if (!seen.has(part.id + n)) found.push({what: 'unknown', part: part.id, run: n, ...piece}); seen.add(part.id + n); return; }
    for (const n of net) if (open.has(n) && !seen.has(part.id + n)) { seen.add(part.id + n); found.push({what: 'air', part: part.id, run: n, ...piece}); }
    if (!piece.pts) return;
    const key = net.join(); if (!lines.has(key)) lines.set(key, net.filter(n => byId.get(n).path).map(lineOf)); const L = lines.get(key); if (!L.length) return;
    // A plated trunk begins and ends at the wall of the one it leaves, not on its middle line.
    const half = piece.how === 'trunk' ? Math.max(...L.map(w => Math.max(w.sec.d ?? 0, w.sec.w ?? 0, w.sec.h ?? 0))) / 2 + .001 : 0, n = piece.pts.length - 1;
    // A cast bend cuts the corner in which the middle lines of its two pipes meet, by no more than half its own width.
    const off = Math.max(...piece.pts.map((p, i) => { const o = away(L, p); return piece.how === 'bend' && o < piece.r ? 0 : half && (!i || i === n) && o < half ? 0 : o; })); if (off > OFF) found.push({what: 'astray', part: part.id, off, ...piece});
  };
  for (const e of list) { if (e.kind || e.long < .25 || free(e.part, e.mat, e.r)) continue; look(e.part, e.mat, netOf(e.part), {at: e.pts[0], to: e.pts.at(-1), pts: e.pts, how: e.how, r: e.r, long: e.long, mat: e.mat}); }
  // Where the drawing itself stops: open-ends.mjs.
  if (faces) for (const {e, p, r, what} of openEnds(list, faces, ship.placed, e => e.long >= .25 && e.how !== 'trunk' && !e.told && !free(e.part, e.mat, e.r))) {
    const net = netOf(e.part)?.filter(n => byId.get(n)?.path) ?? [], run = net.map(n => [away([lineOf(n)], p), n]).sort((a, b) => a[0] - b[0])[0]?.[1];
    // The mouth of a chimney or vent: its list says it ends in the open air, and just there.
    const E = byId.get(run); if (what === 'open' && [E?.to ?? []].flat().includes('open air') && len(sub(E.path.at(-1), p)) < r) continue;
    // Scrolls of leafage on the great electroliers end free.
    if (/electrolier/.test(e.part.id) && /Gilt$/.test(e.mat)) continue;
    found.push({what, part: e.part.id, run, at: p, to: e.pts[0] === p ? e.pts.at(-1) : e.pts[0], r, long: e.long, mat: e.mat});
  }
  // In the way on a ladder: the drawn pieces, and the runs that are not drawn. A ladder's
  // own rails and stays are its own affair, and climb.mjs watches those.
  const ladders = ship.ladders ?? [];
  for (const e of list) if (!e.kind && !free(e.part, e.mat, Infinity) /* hand wheels and stays count here */) for (const l of ladders) {
    if (l.part === e.part.id) continue; let deep = 0, at;
    for (let i = 1; i < e.pts.length; i++) { const a = e.pts[i - 1], d = sub(e.pts[i], a), n = Math.max(1, Math.ceil(len(d) / .05)); for (let k = 0; k <= n; k++) { const p = a.map((v, q) => v + d[q] * k / n), w = inWay(l, p, e.r); if (w > deep) { deep = w; at = p; } } }
    if (deep > .01) found.push({what: 'way', part: e.part.id, run: l.id, at, to: at, r: e.r, long: e.long, mat: e.mat});
  }
  for (const b of blocked(ladders, all)) found.push({what: 'way', part: b.run, run: b.ladder, at: b.at, to: b.at, r: 0, long: 0, mat: ''});
  // A thing of the lists that names a part names one that is drawn. Only where all of the
  // ship is there to be asked.
  const names = new Set(ship.parts.map(p => p.id)); if (['hull', 'machinery', 'openings', 'cabins/boat', 'deck-walls/corners'].every(id => names.has(id))) for (const e of all) if (e.part && !names.has(e.part)) found.push({what: 'unknown', part: e.part, run: e.id, at: e.at ?? e.path[0], to: e.at ?? e.path[0], r: 0, long: 0, mat: ''});
  // By name, where nothing round was drawn: boxes and sheets.
  const round = new Set(list.map(e => e.part.id));
  const inside = p => all.some(e => (e.sys === 'air' || e.sys === 'el' || e.sys === 'signal') && (e.path ?? [e.at]).some((q, i, P) => { const a = P[i - 1] ?? q; for (let k = 0; k <= 12; k++) if ([0, 1, 2].every(v => { const c = a[v] + (q[v] - a[v]) * k / 12; return c > p.lo[v] - .01 && c < p.hi[v] + .01; })) return true; return false; }));
  for (const p of ship.parts) if (/^cabins\//.test(p.id)) { if (p.to > p.from && !p.by && SHAFT.test(p.id) && !RECESS.test(p.name) && !/^cabins\/stairs/.test(p.id) && !inside(p)) look(p, '', netOf(p), {at: p.lo, to: p.hi, r: 0, long: Math.max(...sub(p.hi, p.lo)), mat: p.material}); }
  else if (!round.has(p.id) && p.to > p.from && !p.by && (NAMED.test(p.id) || NAMED.test(p.name)) && !free(p, '')) look(p, '', netOf(p), {at: p.lo, to: p.hi, r: 0, long: Math.max(...sub(p.hi, p.lo)), mat: p.material});
  // Entries by square of 2 m, to find what a fitting is joined to.
  const grid = new Map(), sq = v => Math.floor(v / 2), into = (e, p) => { const k = `${sq(p[0])},${sq(p[1])}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push([e.sys, p]); };
  for (const e of all) if (!e.path) into(e, e.at); else for (let i = 1, P = e.path; i < P.length; i++) { const d = sub(P[i], P[i - 1]), n = Math.max(1, Math.ceil(len(d) / .5)); for (let k = 0; k <= n; k++) into(e, P[i - 1].map((v, q) => v + d[q] * k / n)); }
  const near = (p, sys) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const [s, q] of grid.get(`${sq(p[0]) + i},${sq(p[1]) + j}`) ?? []) if ((!sys || sys.includes(s)) && Math.hypot(q[0] - p[0], q[1] - p[1]) < REACH && Math.abs(q[2] - p[2]) < 3) return true; return false; };
  // What is set down: the pipes of a thing are joined where it stands.
  const kinds = new Map(); for (const e of list) if (e.kind && e.long > .25 && !free(e.part, e.mat, e.r)) kinds.set(e.part.id.slice(5), e);
  // A lamp hangs on its box and way: crew/runs/electrical-lamps.json, laid over this ship as
  // electrical-match.mjs lays it over every build.
  // The masthead light and the side lights hang on no lamp box: each has a cable of its own from the board of the navigation
  // lights in the wheelhouse (British report). It counts if that cable is in the lists, has a source and ends at the lamp.
  const ownLead = l => { const e = byId.get(l.feed); return Boolean(e?.path && [e.from].flat().some(id => byId.has(id)) && len(sub(e.path.at(-1), l.p)) < .5); };
  const burning = (ship.lamps ?? []).map((l, n) => ({n, p: l.p, part: l.part, fire: l.fire})).filter(l => !isFire(l) && !isBunker(l) && !ship.lamps[l.n].hand /* it has its own cable, trades/hold-lamps.mjs */ && !ownLead(ship.lamps[l.n]));
  const ways = burning.length ? renumber(JSON.parse(readFileSync(new URL('../runs/electrical-lamps.json', import.meta.url), 'utf8')), burning) : {boxes: [], none: []};
  for (const l of ways.none) found.push({what: 'loose', part: `${l.part}: lamp without box`, at: l.p, to: l.p, r: 0, long: 0, mat: ''});
  const lit = new Map(); for (const b of ways.boxes) if (byId.has(b.box)) for (const w of b.ways) for (const n of w.lamps) { const p = ship.lamps[n].p, k = `${sq(p[0])},${sq(p[1])}`; lit.set(k, [...lit.get(k) ?? [], p]); }
  const lampAt = p => [-1, 0, 1].some(i => [-1, 0, 1].some(j => (lit.get(`${sq(p[0]) + i},${sq(p[1]) + j}`) ?? []).some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1 && Math.abs(q[2] - p[2]) < 2.5)));
  for (const q of ship.placed) { const e = kinds.get(q.kind); if (!e) continue; const part = ship.parts[q.part], fit = FITTED.find(([id]) => id.test(q.kind)); if (fit && !q.net && (near(q.p, fit[1]) || fit[1]?.[0] === 'el' && fit[1].length === 1 && lampAt(q.p))) continue; look({id: `${part.id} < ${q.kind}`}, e.mat, q.net ?? netOf(part), {at: q.p, to: q.p, r: e.r, long: e.long, mat: e.mat}); }
  // The great electroliers are drawn as parts, not set down: chains and arms of a lamp.
  return {found: found.filter(f => !(f.what === 'loose' && /electrolier/.test(f.part) && lampAt(f.to))), faults};
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] ?? ''; }, has = k => process.argv.includes(k), t = Date.now(), f2 = p => p.map(v => v.toFixed(2)).join(' ');
  if (has('--faults')) { const {faults} = resolve(entries()); for (const f of faults) console.log(f); console.log(`${entries().length} things and runs, ${faults.length} faults`); process.exit(faults.length ? 1 : 0); }
  if (has('--steel')) {
    const {all: every, table} = await import('./steel-cross.mjs'), re = has('--list') ? new RegExp(arg('--list') && !arg('--list').startsWith('--') ? arg('--list') : '.') : null, list = await every();
    if (re) for (const f of list.filter(f => re.test(f.run) || re.test(f.steel)).sort((a, b) => a.run < b.run ? -1 : 1)) console.log(`${f.run}  ${f.steel}  ${f2(f.at)}  ${(f.deep * 1000).toFixed(0)} mm deep`);
    console.table(table(list)); console.log(`${list.length} crossings of ${new Set(list.map(f => f.run)).size} runs with steel. ${((Date.now() - t) / 1000).toFixed(0)} s`); process.exit(list.length ? 1 : 0);
  }
  const all = await drawn(arg('--only')?.split(','), {faces: true}), {found, faults} = judge(all), part = arg('--part'), mine = found.filter(f => (!has('--loose') || f.what === 'loose') && (!part || f.part.includes(part))), sorts = new Map();
  for (const f of mine) { const k = `${f.what.padEnd(8)} ${f.part}${f.run ? '  ' + f.run : ''}`; if (!sorts.has(k)) sorts.set(k, []); sorts.get(k).push(f); }
  for (const [k, l] of [...sorts].sort()) { console.log(`${String(l.length).padStart(5)}  ${k}   ${[...new Set(l.map(f => f.mat))].slice(0, 4).join(' ')}   ${f2(l[0].at)}`); if (has('--list')) for (const f of l) console.log(`             ${f2(f.at)} to ${f2(f.to)}  r ${f.r.toFixed(3)}  long ${f.long.toFixed(2)}${f.off ? `  off ${f.off.toFixed(3)}` : ''}  ${f.mat}`); }
  const n = w => found.filter(f => f.what === w).length;
  console.log(`${all.list.length} round pieces drawn; ${n('loose')} name no run, ${n('unknown')} name one that is not there, ${n('astray')} lie off their run, ${n('air')} runs with an open end, ${n('open')} drawn ends that stop in sight and ${n('step')} that go on only thinner, ${n('way')} in the way on a ladder; ${faults.length} faults in the lists. ${((Date.now() - t) / 1000).toFixed(0)} s`);
  process.exit(found.length || faults.length ? 1 : 0);
}
