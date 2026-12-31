// What the mended doors of ship/room-doors.mjs ask of the lists: the closet D/d-second-wc is a
// ventilation shaft, the cell in the engineers' office a lift, the four aft baths on E have their
// doors in the after wall, two stewards' closets have a partition .07 farther inboard, and the
// rooms of the chief engineer and of two assistants have other outlines. Everything else in the
// lists stays as its makers left it, to the byte.
//
//   FRESH_RUNS=<copy of crew/runs> node fresh/crew/tools/room-doors-runs.mjs
//
// Works on a copy only; the lists go in with `runs-lock.mjs put` by whoever has the turn. On lists
// that have been changed already it changes nothing.
import {readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {isLive, writeFileSync} from './runs-lock.mjs';
import {plan, roomOf, deckZ} from '../../ship/plan.mjs';

const dir = process.env.FRESH_RUNS; if (!dir || isLive(join(dir, 'x.json'))) { console.error('Name a copy: FRESH_RUNS=<folder>'); process.exit(2); }
const J = JSON.stringify, r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1e3) / 1e3;

// A list whose entries stand one to a line: found by the start of the line, so that the rest keeps its bytes.
class List {
  constructor(name) { this.file = resolve(dir, name + '.json'); this.name = name; this.text = readFileSync(this.file, 'utf8'); this.L = this.text.split('\n'); this.done = []; }
  at(key, id) { return this.L.findIndex(l => l.startsWith(`{"${key}":"${id}"`) || l.startsWith('{') && l.includes(`"${key}":"${id}"`) && JSON.parse(l.replace(/,\s*$/, ''))[key] === id); }
  get(id, key = 'id') { const n = this.at(key, id); return n < 0 ? null : JSON.parse(this.L[n].replace(/,\s*$/, '')); }
  // `f` changes the entry, or gives a new one.
  set(id, f, key = 'id') { const n = this.at(key, id); if (n < 0) return false; const was = this.L[n], e = JSON.parse(was.replace(/,\s*$/, '')), now = J(f(e) ?? e) + (/,\s*$/.test(was) ? ',' : ''); if (now !== was) { this.L[n] = now; this.done.push(id); } return true; }
  cut(n, lines = 1) { const last = !/,\s*$/.test(this.L[n + lines - 1]); this.L.splice(n, lines); if (last) this.L[n - 1] = this.L[n - 1].replace(/,\s*$/, ''); }
  drop(id, key = 'id') { const n = this.at(key, id); if (n < 0) return; this.cut(n); this.done.push('-' + id); }
  put(after, e) { const n = this.at('id', after); if (n < 0) throw Error(`${this.name}: no ${after}`); if (this.at('id', e.id) >= 0) return; if (!/,\s*$/.test(this.L[n])) { this.L[n] += ','; this.L.splice(n + 1, 0, J(e)); } else this.L.splice(n + 1, 0, J(e) + ','); this.done.push('+' + e.id); }
  // A line `"name": <json>,` of the head.
  head(name, f) { const n = this.L.findIndex(l => l.startsWith(`"${name}": `)); if (n < 0) return; const m = /^("[^"]+": )(.*?)(,?)$/.exec(this.L[n]), v = JSON.parse(m[2]), now = m[1] + J(f(v) ?? v) + m[3]; if (now !== this.L[n]) { this.L[n] = now; this.done.push(name); } }
  save() { const t = this.L.join('\n'); JSON.parse(t); if (t !== this.text) writeFileSync(this.file, t); console.log(`${this.name}: ${this.done.length} changes  ${this.done.join(' ').slice(0, 600)}`); }
}

const WC = 'D/d-second-wc/wc-1', bath = n => `E/e-aft-bath-${n}/bath-1`, OLD = 'waste/D.d-second-wc.wc-1', NEW = 'waste/E.e-aft-bath-2.bath-1', OUT = 'waste/outlet/E.e-aft-bath-2.bath-1';
const SHAFT = 'd-second-wc', LIFT = 'e-engineers-office-small-unlabelled-cell', ONE = 'e-stewards-wc-aft-large-1', TWO = 'e-stewards-wc-aft-large-2', CHIEF = 'f-chief-engineer-quarters', PAIR = 'f-two-assistant-third-engineers-quarters';
const item = id => { const i = Object.values(plan.houses).flatMap(h => h.items).find(i => i.id === id); return [i.x, i.y]; };

// --- supplies ------------------------------------------------------------------------------------
// The four pipes of the baths came through the passage at .16 over its floor and ran on behind the
// doors, and the four risers stood in the way in to the third bath. The taps are at the fore end of the
// tubs, by the casing of the air trunk: the risers go forward side by side under beam D 82A and the
// fire pipe, down before that casing between the tub and the partition, and the branches run low
// behind the ends of the tubs. In F they come aft again to where that deck's branches leave them.
{
  const F = new List('plumbing-fresh');
  F.drop(`fresh/tap/${WC}`); F.drop(`salt/cold/to/${WC}`); F.drop('salt/cold/soil-S17');
  // X the risers before the casing (its face 55.580), H their way forward under the fire pipe, TAP the brass
  // on the tub (props of `bath` in ship/furnish.mjs: .01 before its fore end, 55.452), N and S the
  // branches to port and to starboard between the tub ends and the risers.
  const X = 55.51, H = 16.03, N = 55.454, S = 55.448, LEG = 55.534, ON = 55.488, TAP = 55.47, TOP = 14.5;
  //            system        x aft   y     x and height in F  tap  height to starboard, to port  y of the tap in bath 1, 0, 2
  const FOUR = [['fresh/cold', 54.504, .532, 54.504, 11.453, 'fc', 13.95, 14.19, -.51, -1.98, 1.14],
    ['salt/cold', 54.579, .61, 54.579, 11.523, 'sc', 14.01, 14.25, -.45, -1.92, 1.08],
    ['fresh/hot', 54.667, .695, 54.667, 11.602, 'fh', 14.07, 14.31, -.39, -1.86, 1.02],
    ['salt/hot', 54.739, .8, 54.768, 11.681, 'sh', 14.13, 14.37, -.33, -1.8, .96]];
  const why = 'Laid by rule: down before the casing at the fore end of the third bath and to the taps, clear of the doors in the after wall; no drawing of these pipes is known';
  const long = p => p.slice(1).map((q, i) => Math.hypot(...q.map((v, k) => v - p[i][k]))), upTo = (p, n) => r3(long(p).slice(0, n).reduce((a, b) => a + b, 0));
  for (const [sys, x, y, xF, low, k, zs, zn, y1, y0, y2] of FOUR) {
    const to = n => `${sys}/to/${bath(n)}`, main = `${sys}/soil-S17/low`;
    F.set(main, e => {
      const over = e.path.slice(0, e.path.findIndex((p, i) => i > 0 && p[1] < 1)), z = over.at(-1)[2], path = [...over, [x, y, z], [x, y, H], [X, y, H], [X, y, low], [xF, y, low]], n = over.length;
      return {...e, path, seen: [[upTo(path, n), upTo(path, n + 3)]], evidence: why, through: e.through.map(t => ({...t, at: [X, y, r3(deckZ('E', X, y))]}))};
    });
    const lay = (n, from, path) => F.set(to(n), e => ({...e, from: [from], path, seen: [[0, upTo(path, path.length - 1)]], evidence: why}));
    lay(2, main, [[X, y, zn], [N, y, zn], [N, y2, zn], [N, y2, TOP]]);
    lay(1, main, [[X, y, zs], [S, y, zs], [S, y1, zs], [LEG, y1, zs], [LEG, y1, TOP], [TAP, y1, TOP]]);
    lay(0, to(1), [[ON, y1, zs], [ON, y0, zs], [ON, y0, TOP]]);
    for (const [n, at] of [[1, [TAP, y1, TOP]], [0, [ON, y0, TOP]], [2, [N, y2, TOP]]]) F.set(`fresh/tap/${bath(n)}`, e => { e.joints[k] = at; if (k === 'fc') e.at = [...at]; });
    // In F the two branches leave the end of the main, where it has come aft again.
    for (const f of ['wash-2', 'bath-1']) F.set(`${sys}/to/F/f-aft-bath-stack-02/${f}`, e => { e.path[0][1] = y; if (J(e.path[0]) === J(e.path[1])) e.path.shift(); });
  }
  // The salt pipes past the gentlemen's basins only went on to these baths: a basin takes no salt
  // water. They end now where the gentlemen's own bath leaves them.
  for (const [sys, z] of [['salt/cold', 14.141], ['salt/hot', 14.301]]) {
    F.drop(`${sys}/to/E/e-2gents/wash-2`);
    F.set(`${sys}/to/E/e-2gents/wash-1`, e => { e.path = [e.path[0], [51.9, -.4, z]]; });
  }
  // The pipes of the stewards' basins ran in the partition that has moved, and before the door of closet 2.
  const wash = n => `to/E/e-stewards-washroom-aft-large-group/wash-${n}`, y = 13.11;
  F.set('fresh/cold/' + wash(3), e => { e.path = [[116.2, 12.9, 13.806], [116.2, y, 13.806], [118.3, y, 13.813], [118.3, 13.5, 13.813], [118.3, 13.5, 14.413]]; });
  F.set('fresh/hot/' + wash(3), e => { e.path = [[116.2, 12.9, 13.956], [116.2, y, 13.956], [118.3, y, 13.963], [118.3, 13.44, 13.963], [118.3, 13.44, 14.413]]; });
  F.set('fresh/hot/' + wash(4), e => { e.path = [[118.3, 13.2, 13.963], [120.1, 13.2, 13.969], [120.1, 13.34, 13.969], [120.1, 13.34, 14.419]]; });
  for (const k of ['open', 'report']) F.head(k, v => JSON.parse(J(v, (_, x) => Array.isArray(x) ? x.filter(s => ![WC, 'salt/cold/soil-S17', `salt/cold/to/${WC}`].includes(s)) : x)));
  F.save();
}

// --- drains --------------------------------------------------------------------------------------
// The soil pipe of the closet came down through the second bath. Under the deck of E it was also the
// drain of four baths; that stays, begins at the third bath and is a waste of .076.
{
  const W = new List('plumbing-waste');
  W.drop(WC); W.drop('waste/drain/S17D'); W.drop('waste/floor-drain/S17D');
  const old = W.get(OLD), like = W.get('waste/E.e-aft-bath-0.bath-1');
  if (old) {
    W.drop(NEW); const deck = like.through[0], shell = old.through.find(t => t.what === 'shell');
    W.set(OLD, () => ({id: NEW, g: 'waste', what: 'stack', from: [bath(2)], to: 'waste/outlet/E.e-aft-bath-2.bath-1', path: [[54.179, .92, 13.917], [54.179, .92, 13.7259], [54.179, -1.2, 13.6514], ...old.path.slice(-2)], bend: .092, size: {d: .089}, bore: .076, flange: .152,
      through: [{...deck, at: [54.179, .92, 13.897], d: .152, flange: {d: .178, bolts: 6}}, shell], load: 13}));
    for (const l of W.L) if (l.startsWith('{') && l.includes(`"to":"${OLD}"`)) W.set(JSON.parse(l.replace(/,\s*$/, '')).id, e => { e.to = NEW; });
    // The outlet stands twice, in the table `outlets` (by `run`) and as an entry: the table first, since both carry the id.
    W.set(OLD, e => ({...e, run: NEW, id: OUT, bore: .076, load: 13}), 'run');
    W.set('waste/outlet/D.d-second-wc.wc-1', e => ({...e, id: OUT, bore: .076, from: [NEW]}));
    W.head('fails', v => v.filter(f => f.id !== 'vent of ' + OLD && !f.id.includes(WC)));
    W.head('droppedDecks', v => JSON.parse(J(v).replaceAll('D.d-second-wc.wc-1', 'E.e-aft-bath-2.bath-1')));
  }
  if (W.L.some(l => l.includes('d-second-wc'))) throw Error('plumbing-waste still names the closet: ' + W.L.filter(l => l.includes('d-second-wc')).map(l => l.slice(0, 160)).join('\n'));
  for (const [n, at] of [[0, [55.488, -1.98, 14.5]], [1, [55.47, -.51, 14.5]], [2, [55.454, 1.14, 14.5]]]) W.set(bath(n), e => { e.joints.tap = at; });
  // The two closets go with their partition; the drain falls outboard, .0205 to the metre.
  for (const [id, by] of [[ONE, .07], [TWO, .035]]) { const y0 = id === ONE ? 13.57 : 12.65, y = r3(y0 - by);
    W.set(`E/${id}/wc-1`, e => { e.at[1] = y; e.joints.drain[1] = y; });
    W.set(`waste/E.${id}.wc-1`, e => { if (e.path[0][1] === y) return; for (const p of e.path) p[1] = y; e.path[1][2] = Math.round((e.path[1][2] + by * .0205) * 1e4) / 1e4; e.through[0].at[1] = y; }); }
  W.save();
}

// --- the register --------------------------------------------------------------------------------
{
  const X = new List('fixtures');
  if (X.get(WC)?.room) { // not the line under `dropped`, which has no room
    X.drop(WC); const n = X.L.findIndex(l => l.startsWith(`["${WC}"`)); if (n >= 0) X.cut(n); }
  X.set('S17', e => { if (!e.members.includes(WC)) return; e.members = e.members.filter(m => m !== WC); e.count = e.members.length; e.decks = ['F']; e.way = {result: 'no soil: washes and baths only', shift: 0, path: [], drops: [], runs: {}, farthest: {}, publicRooms: [], furniture: []}; delete e.lower; });
  for (const id of [ONE, TWO]) X.set(`E/${id}/wc-1`, e => { e.at = [...item(e.id), e.at[2]]; });
  // Two closets that were never on Titanic: struck with their reason, and out of the counts.
  const SHAMPOO = 'F/f-bath-wc-below-shampoo/wc-1'; let gone = 0;
  X.L.splice(0, X.L.length, ...X.L.filter(l => !(l.startsWith(`{"id":"${SHAMPOO}"`) && l.includes('"room"'))));
  for (const [id, deck, why] of [[WC, 'D', 'Plate IV letters this cell V: a ventilation shaft (ship/room-doors.mjs)'], [SHAMPOO, 'F', 'The room was Olympic’s; Titanic’s plan of March 1912 has none there (ship/turkish-plan.mjs)']]) {
    if (X.L.some(l => l.startsWith(`{"id":"${id}"`) && l.includes('"why"'))) continue;
    const n = X.L.findIndex(l => l.startsWith('"dropped": [')); X.L.splice(n + 1, 0, J({id, kind: 'wc', deck, why}) + ','); X.done.push('dropped ' + id); gone++;
  }
  const less = (from, name, by) => { const n = X.L.findIndex((l, i) => i >= from && l.trim().startsWith(`"${name}": `)); X.L[n] = X.L[n].replace(/\d+/, v => v - by); };
  if (gone) { const c = X.L.findIndex(l => l.startsWith('"counts"')), w = X.L.findIndex((l, i) => i > c && l.trim() === '"wc": {'); less(c, 'fixtures', gone); less(c, 'sister', gone); less(w, 'total', gone); less(w, 'sister', gone); less(c, 'dropped', -gone); }
  // The stack of the Olympic closet goes with it: plumbing-waste-runs.mjs stops at a member that is
  // not there. S17 was counted among the soil stacks with a way out; it carries no soil any more.
  if (X.get('S79')) {
    X.drop('S79'); less(0, 'soil: found', 2); less(0, 'soil: straight', 1); less(0, 'soil: shifted', 1);
    const n = X.L.findIndex(l => l.trim().startsWith('"soil: found": ')); X.L.splice(n + 1, 0, X.L[n].replace(/"soil: found": \d+/, '"soil: no soil: washes and baths only": 1'));
  }
  X.save();
  const P = new List('fittings'); P.drop(WC); P.drop(SHAMPOO); for (const id of [ONE, TWO]) P.set(`E/${id}/wc-1`, e => { e.at = [...item(e.id), e.at[2]]; }); P.save();
}

// --- surfaces, lamps, furniture ------------------------------------------------------------------
// A shaft like the two beside it, a lift like the restaurant's on C.
{
  const name = id => roomOf(id).name, like = (L, id, model, more = {}) => { const m = L.get(model); L.set(id, e => ({...m, id, d: e.d, ...'name' in e ? {name: name(id)} : {}, ...more})); }, area = id => r1(roomOf(id).area);
  const C = new List('ceilings'); like(C, SHAFT, 'd-vent1'); { const e = C.get(LIFT); like(C, LIFT, 'c-restaurant-lifts', {clear: e.clear, model: e.model}); } C.save();
  const N = new List('panelling'); like(N, SHAFT, 'd-vent1'); { const e = N.get(LIFT); like(N, LIFT, 'c-restaurant-lifts', {top: e.top, modelTop: e.modelTop}); } N.save();
  const O = new List('flooring'); like(O, SHAFT, 'd-vent1', {area: area(SHAFT)}); { const e = O.get(LIFT); like(O, LIFT, 'c-restaurant-lifts', {area: area(LIFT), deck: e.deck}); }
  for (const id of [ONE, TWO, CHIEF, PAIR]) O.set(id, e => { e.area = area(id); }); O.save();
  const U = new List('furniture'); U.drop(SHAFT); U.save();
  // Lamps: none hangs in a shaft (cabins.mjs, lamps). Two lines to an entry in this list.
  const G = new List('lights'), dark = Object.values(plan.houses).flatMap(h => h.rooms).filter(r => /^(ventilation trunk|food lift enclosure)$/.test(r.purpose ?? '')).map(r => r.id), line = s => G.L.findIndex(l => l.startsWith(`  { "id": "${s}"`));
  for (const id of dark) { const n = line(`lights/${id}/1`); if (n >= 0) { G.cut(n, 2); G.done.push('-' + id); } const m = line(id); if (m >= 0) { const now = G.L[m].replace(/"name": "[^"]*"/, `"name": ${J(name(id))}`).replace(/"kind": "[^"]*"/, '"kind": "casings, trunks, shafts"').replace(/"lamps": \d+/, '"lamps": 0').replace(/"lum": [\d.]+/, '"lum": 0').replace(/"fittings": \{[^}]*\}/, '"fittings": {}'); if (now !== G.L[m]) { G.L[m] = now; G.done.push(id); } } }
  for (const [id, x, y] of [[ONE, 116.578, 13.585], [TWO, 116.578, 12.784], [PAIR, 96.477, -9.927]]) { const n = line(`lights/${id}/1`); if (n < 0) continue; const now = G.L[n].replace(/"at": \[ [-\d.]+, [-\d.]+,/, `"at": [ ${x}, ${y},`); if (now !== G.L[n]) { G.L[n] = now; G.done.push('lights/' + id); } }
  for (const id of [ONE, TWO, CHIEF, PAIR]) { const m = line(id), now = G.L[m].replace(/"area": [\d.]+/, `"area": ${area(id)}`); if (now !== G.L[m]) { G.L[m] = now; G.done.push(id); } }
  G.save();
}

// --- the infectious hospitals on D -----------------------------------------------------------------
// Plate IV draws two rooms of one bed, with a door each from the lobby, where one room of two stood;
// the attendant's door is in his after wall. Signs and air keep their own lists.
{
  const AFT = 'd-hospital-iso', FORE = 'd-hospital-iso-forward', ATT = 'd-hospital-attendant', BASIN = `D/${AFT}/wash-4`, NEXT = `D/${FORE}/wash-2`, area = id => r1(roomOf(id).area), name = id => roomOf(id).name;
  const split = (L, more = () => ({})) => { const e = L.get(AFT); L.set(AFT, e => ({...e, ...more(AFT)})); L.put(AFT, {...e, id: FORE, ...more(FORE)}); };
  const at = id => [...item(id), roomOf(AFT).floor(67.7)].map(r3);
  const C = new List('ceilings'); split(C); C.save();
  const N = new List('panelling'); split(N); N.save();
  const O = new List('flooring'); split(O, id => ({name: name(id), area: area(id)})); O.set(ATT, e => { e.area = area(ATT); }); O.save();
  const U = new List('furniture'); split(U, id => ({name: name(id), berths: 1, items: id === AFT ? {bed: 1, wash: 1, cabinet: 1} : {bed: 1, wash: 1}})); U.save();
  const P = new List('fittings');
  P.set(BASIN, e => { e.at = at(BASIN); }); P.put(BASIN, {...P.get(BASIN), id: NEXT, at: at(NEXT)});
  // The plate stands .205 beside the door, as the others do.
  const n = P.at('room', AFT), was = P.get(AFT, 'room');
  P.set(AFT, e => { e.berths = 1; e.lifebelts.n = 1; e.plate = [66.855, -10.66, e.plate[2]]; }, 'room');
  if (P.at('room', FORE) < 0) { P.L.splice(n + 1, 0, J({...was, room: FORE, berths: 1, lifebelts: {...was.lifebelts, n: 1}, plate: [68.685, -10.66, was.plate[2]]}) + ','); P.done.push('+' + FORE); }
  P.set(ATT, e => { e.plate = [71.344, -9.825, e.plate[2]]; }, 'room'); P.save();
  const X = new List('fixtures'), more = !X.get(NEXT);
  X.set(BASIN, e => { e.at = at(BASIN); }); X.put(BASIN, {...X.get(BASIN), id: NEXT, room: FORE, at: at(NEXT), evidence: 'Shipbuilder 1911, Plate IV, draws two rooms; the basin of the second as in the first'});
  if (more) { const count = (from, k) => { const n = X.L.findIndex((l, i) => i >= from && l.trim().startsWith(`"${k}": `)); X.L[n] = X.L[n].replace(/\d+/, v => +v + 1); }, c = X.L.findIndex(l => l.startsWith('"counts"')), w = X.L.findIndex((l, i) => i > c && l.trim() === '"wash": {'); count(c, 'fixtures'); count(c, 'inferred'); if (w >= 0) { count(w, 'total'); count(w, 'inferred'); } }
  X.save();
  // Two lines to an entry in this list. The lamp hung in what is the forward room.
  const G = new List('lights'), line = s => G.L.findIndex(l => l.startsWith(`  { "id": "${s}"`)), twin = (id, f) => { const n = line(id), now = f(G.L[n]); if (now !== G.L[n]) { G.L[n] = now; G.done.push(id); } }, add = (after, id, f) => { if (line(id) >= 0) return; const n = line(after); G.L.splice(n + 2, 0, f(G.L[n]), G.L[n + 1]); G.done.push('+' + id); };
  add(`lights/${AFT}/1`, `lights/${FORE}/1`, l => l.replace(AFT, FORE).replace(/"at": \[[^\]]*\]/, '"at": [ 69.2, -12.01, 19.612 ]').replace(/"light": [\d.]+/, '"light": 19.482'));
  twin(`lights/${AFT}/1`, l => l.replace(/"at": \[[^\]]*\]/, '"at": [ 66.25, -12.01, 19.631 ]').replace(/"light": [\d.]+/, '"light": 19.501'));
  const own = id => l => l.replace(/"id": "[^"]*"/, `"id": "${id}"`).replace(/"name": "[^"]*"/, `"name": ${J(name(id))}`).replace(/"area": [\d.]+/, `"area": ${area(id)}`);
  add(AFT, FORE, own(FORE)); twin(AFT, own(AFT)); twin(ATT, own(ATT)); G.save();
}
