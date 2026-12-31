// The wires of the bridge telegraphs in crew/runs/bridge.json: from every handle to its own dial and back,
// by the table ship/bridge/telegraph-lines.mjs. And the current for the lamps in their heads.
//
//   FRESH_RUNS=<folder with a copy> node fresh/crew/tools/telegraph-runs.mjs
//
// Writes only to a copy. May run again on its own work: it then changes nothing. The long ways of the six
// old lines (down the column, along E, up aft) are kept as the networks crew cleared them: only their heads
// under the bridge and their after ends are laid anew. The other lines share a casing with one of them.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync} from './runs-lock.mjs';
import {holes} from './runs-finish.mjs';
import {RUNS_AT} from '../../ship/networks.mjs';
import {BELOW, DIAL_WIRES, INSIDE, LIGHT, LINES, SOURCE, SPREAD, STANDS, joint, wheelAt} from '../../ship/bridge/telegraph-lines.mjs';

const own = fileURLToPath(new URL('../runs/', import.meta.url)), dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(own)) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const read = n => { const j = JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8')); return [j, Array.isArray(j) ? j : j.entries]; }, [top, all] = read('bridge'), by = new Map(all.map(e => [e.id, e]));
const r4 = P => P.map(v => +v.toFixed(4)), T = 'signal/telegraph/', gone = /^signal\/(bridge-telegraph|after-telegraph)\/|^signal\/engine-indicator\/|^el\/telegraph-lamps/, mine = [];
const put = e => { mine.push(e); by.set(e.id, e); };
const EV = 'Shipbuilder 1911 p0310 to p0314, p0328, p0329; p0255; British inquiry q5522 to 5541 Scott; st0339 (Titanic) and Bob Read, Underside of the Boat Deck, for the casing';

// --- the stands -------------------------------------------------------------------------------------------
for (const [n, s] of Object.entries(STANDS)) {
  const [x, y, z] = s.at, lines = LINES.filter(l => [l[1], l[2]].some(k => k[0] === n && /^\dt?[PS]$/.test(k)));
  put({id: s.id, sys: 'signal', what: 'telegraph', at: s.at, joints: {...Object.fromEntries(lines.map(l => [l[0].slice(17), joint([l[1], l[2]].find(k => k[0] === n && /^\dt?[PS]$/.test(k)))])), light: r4([x + LIGHT, y, z])}, from: s.aft ? lines.map(l => l[0]) : ['hand'], fails: s.aft ? ['cut'] : [], part: 'bridge/telegraph/' + n /* trades/bridge-gear.mjs numbers them in the order of STANDS */,
    evidence: s.aft ? 'st0402; Shipbuilder 1911 p0329' : 'NARA boat deck, five symbols; Commons, Navigation Bridge of the Olympic', status: 'similar', note: `${s.label}. Place measured; which is which after B. Read, Telegraph Dial Faces. prop/bridge-telegraph.`});
}
for (const [n, s] of Object.entries(SOURCE)) put({id: s.id, sys: 'signal', what: 'engine direction indicator', at: s.at, joints: {wire: s.at}, from: ['hand'], fails: ['wet'], evidence: 'J. W. Ray, US patent 526,259, 1894, Figs I to VII; B. Read, Telegraph Dial Faces, Fig. 11', status: 'inferred', note: `Box on the fore end of the weigh shaft of the ${n} engine: moves the small dials of the bridge once the engine turns. That Ray's own pattern was fitted is inferred. Not drawn yet.`});

// --- the ways ---------------------------------------------------------------------------------------------
// Under the boat deck each line has a lane athwart at HIGH and leaves aft at the height where its old way begins.
// Beam 79F ends at 28.90 and stands at x 201.12 to 201.21: whatever crosses higher keeps forward of it.
const LEG = 28.921, HIGH = 28.808, UNDER = 28.693, LANES = {'emergency-port': 201.29, steering: 201.47, docking: 201.53};
const longWay = id => { const P = by.get(id).path, i = P.findIndex((p, k) => k < P.length - 1 && p[2] < 28.75 && P[k + 1][0] < 196); if (i < 0) throw Error(id + ': the way aft is not found'); return P.slice(i); };
const head = (key, lane, y1, z1) => { const [x, y, z] = joint(key); return /^[15]/.test(key) ? [[x, y, z], [x, y, HIGH], [lane, y, HIGH], [lane, y1, HIGH], [lane, y1, z1]] : [[x, y, z], [x, y, LEG], ...(Math.abs(x - lane) < .1 ? [] /* too short for two bends: slanting */ : [[lane, y, LEG]]), [lane, y, HIGH], [lane, y1, HIGH], [lane, y1, z1]]; };
const way = {};
for (const [id, a, b] of LINES) {
  const n = id.slice(17);
  if (/^(main|emergency|docking|steering)/.test(n)) {
    const L = longWay(id), [l0, y1, z1] = L[0], lane = LANES[n] ?? l0, [x, y, z] = joint(a);
    // The starboard line of the emergency stand goes down past all the others and leaves below them.
    way[id] = [...(n === 'emergency-starboard' ? [[x, y, z], [x, y, UNDER], [201.15, y, UNDER], [201.15, y1, UNDER]] : head(a, lane, y1, z1)), ...L.slice(1)];
    if (/^(docking|steering)/.test(n)) { const P = way[id], i = P.findIndex(p => Math.abs(p[0] - 7.2) < .01), [, yo, zo] = P[i], [xe, ye, ze] = joint(b), x = n === 'docking' ? 5.05 : 4.95; way[id] = [...P.slice(0, i + 1), [x, yo, zo], [x, ye, zo], [x, ye, 25.364], [xe, ye, 25.364], [xe, ye, ze]]; }
    else { const [xe, ye] = BELOW[b].at; way[id][way[id].length - 1] = [xe, ye, SPREAD];
      // Over the lifting rail of the engine room (steel.mjs LIFT_RAILS, y 5.2), as the telephone wire goes: a block runs under it (#3560).
      const P = way[id], i = P.findIndex((p, k) => p[0] < 100 && p[1] > 5.65 && P[k + 1]?.[1] < 4.75); if (i >= 0) { const [x, , z] = P[i]; P.splice(i + 1, 0, [x, 5.65, z], [x, 5.65, 15.985], [x, 4.75, 15.985], [x, 4.75, z]); } }
  }
}
// The lines between the main stands: farthest forward, one over the other, each from the side of the main line under its stand.
const CROSS = {'cross-port': 28.875, 'cross-starboard': 28.945}, LANE = 201.75;
for (const [n, a, b] of [['cross-port', '1P', '5P'], ['cross-starboard', '5S', '1S']]) { const [x0, y0] = joint(a), [x1, y1, z1] = joint(b), z = CROSS[n]; way[T + n] = [[x0, y0, z], [LANE, y0, z], [LANE, y1, z], [x1, y1, z], [x1, y1, z1]]; }
// The guests: their own head, then the way of their host.
for (const [n, host, a, b] of [['advisory-port', 'docking', '4P', '7P'], ['advisory-starboard', 'steering', '4S', '7S']]) {
  const [, y1, z1] = longWay(T + host)[0], lane = LANES[host], H = way[T + host], i = H.findIndex(p => Math.abs(p[0] - 7.2) < .01), j = H.findIndex(p => p[0] === lane && p[1] === y1 && p[2] === z1), [, yo, zo] = H[i], [xe, ye, ze] = joint(b), x = n === 'advisory-port' ? 5.30 : 4.95, low = n === 'advisory-port' ? zo - .11 : zo;
  way[T + n] = [...head(a, lane, y1, z1), ...H.slice(j + 1, i + 1), [x, yo, zo], ...(low < zo ? [[x, yo, low]] : []), [x, ye, low], [x, ye, 25.364], [xe, ye, 25.364], [xe, ye, ze]];
}
for (const s of ['port', 'starboard']) {
  const H = way[T + 'main-' + s], i = H.findIndex(p => p[0] < 100 && Math.abs(p[2] - 9.45) < .01), [xe, ye, ze] = SOURCE[s].at, c = H[i];
  way[T + 'tell-' + s] = [...H.slice(0, i + 1), [c[0], ye, c[2]], [xe, ye, c[2]], [xe, ye, ze]]; way[T + 'tell-cross-' + s] = way[T + 'cross-' + s];
}
// Where a cross line leaves the main line, all four lines of the handle and the small dial meet in one box.
const MEET = {}; for (const s of ['port', 'starboard']) for (const c of ['cross-', 'tell-cross-']) MEET[T + c + s] = ['main-', 'tell-'].map(m => ({with: T + m + s, at: r4(way[T + 'cross-' + s][0]), what: 'tee'}));
const idOf = k => STANDS[k[0]]?.id && /^\d/.test(k) ? STANDS[k[0]].id : BELOW[k]?.id ?? SOURCE[k].id;
for (const [id, a, b] of LINES) {
  const small = /tell-/.test(id), old = by.get(id) ?? {}, {through, seen, ...rest} = old; void through; void seen;
  put({...rest, id, sys: 'signal', what: 'telegraph wires', path: way[id].filter((p, i, P) => !i || Math.hypot(...p.map((v, k) => v - P[i - 1][k])) > .002).map(r4), size: .05, bend: .05, bore: .04, wires: small ? 2 : 4, hold: {by: 'clip', every: .9, reach: .5}, turn: 'a guide pulley in a brass or iron box at every corner', fails: ['cut'], status: 'inferred', ...(INSIDE[id] && {inside: INSIDE[id]}),
    ...(MEET[id] ? {from: [T + (small ? 'tell-' : 'main-') + id.split('-').at(-1)], to: [idOf(b)], fitting: MEET[id]} : small ? {from: [idOf(b)], to: [idOf(a)]} : {from: [idOf(a)], to: [idOf(b)]}), ...(small && {evidence: 'J. W. Ray, US patent 526,259, Fig. VII: an endless chain over pulleys from the engine to the instrument'}), ...(!small && {evidence: EV}), under: .1,
    note: small ? 'One endless wire: it shows the bridge which way the engine really turns. In the casing of its neighbour. Route set here.' : `Two endless wires in one casing: the order goes down on one pair, the answer comes up on the other. Chain over every wheel, tightening screw in the foot of the stand.${INSIDE[id] ? ' In the casing of its neighbour.' : ''} Number of wires and route inferred.`});
}
// At a dial the four wires part: the line ends at the guide plate, and from there each has a row of its own to the wheel of
// its hand, 36 or 54 mm from the middle.
for (const [n, b] of Object.entries(BELOW)) {
  const e = by.get(b.id), main = by.get(T + n), four = Object.keys(DIAL_WIRES).map(w => [w, `${T}${n}/${w}`]); main.to = four.map(f => f[1]); e.from = four.map(f => f[1]); e.joints = Object.fromEntries(four.map(([w]) => [w, r4(wheelAt(n, w))]));
  for (const [w, id] of four) put({id, sys: 'signal', what: 'telegraph wire', path: [main.path.at(-1), r4(wheelAt(n, w))], size: .004, bend: .024, hold: {by: 'the guide plate', at: [.015], reach: .1}, from: [T + n], to: [b.id], fails: ['cut'], status: 'inferred', evidence: EV, note: `The ${w.startsWith('order') ? 'order' : 'answer'}: one of the four wires of the line, bare from the guide plate to its wheel.`});
}

// --- the lamps: current from the fuse box of the bridge ------------------------------------------------------
{ const [whole, el] = read('electrical'), box = el.find(e => e.id === 'el/box/bridge'), a = [box.joints.in[0], -1.32, box.joints.in[2]], base = {sys: 'el', what: 'cable', size: .012, bend: .072 /* six times its width */, hold: {by: 'clip', every: .9, reach: .5}, fails: ['wet', 'cut'], status: 'inferred', under: .1, evidence: 'B. Read and Wikipedia, after Titanic, the Ship Magnificent and Marconigraph: heads lit from inside; box: Shipbuilder 1911, p0304', note: 'Lamps of the telegraphs. Switched off at sea by the same report. Route set here.'};
  if (box.at[0] > 194.5) throw Error('The fuse box still stands free on the floor: run runs-bridge-gear.mjs --write on this copy first (#3513)');
  // Forward under the beams and the other lanes, then athwart before the stands, over the lanes and forward of beam 79F.
  const X = 201.66, YL = a[1], UP = 28.842, stands = Object.values(STANDS).filter(s => !s.aft).sort((p, q) => q.at[1] - p.at[1]);
  put({id: 'el/telegraph-lamps', ...base, from: ['el/box/bridge'], path: [a, [a[0], YL, 28.495], [X, YL, 28.70], [X, YL, UP]].map(r4)});
  for (const [n, s] of [['port', stands[0]], ['starboard', stands.at(-1)]]) { const x = s.at[0] + LIGHT, y = s.at[1]; put({id: 'el/telegraph-lamps/' + n, ...base, from: ['el/telegraph-lamps'], path: [[X, YL, UP], [X, y, UP], ...(Math.abs(x - X) > .1 ? [[x, y, UP]] : []), [x, y, 29.169]].map(r4)}); }
  for (const s of stands.slice(1, -1)) put({id: 'el/telegraph-lamps/' + s.id.split('/').at(-1), ...base, from: ['el/telegraph-lamps/' + (s.at[1] > YL ? 'port' : 'starboard')], path: [[X, s.at[1], UP], [s.at[0] + LIGHT, s.at[1], 29.169]].map(r4)});
  // The docking bridge: from the fuse box on C under the poop, up beside the lines of stand 6, over the shaft of the
  // after wheel (z 25.428). No source names this supply: the nearest box of the lighting is taken.
  const aft = el.find(e => e.id === 'el/box/C-aftofP-p'), [six, seven] = [STANDS['6'], STANDS['7']], UPA = 25.5, XA = 5.18, b = [aft.at[0], .1, aft.at[2]], far = {...base, evidence: 'Lamps in the heads: B. Read and Wikipedia, for the bridge forward', note: 'Lamps of the telegraphs on the docking bridge. That they had any, their supply and route are inferred.'};
  put({id: 'el/telegraph-lamps/after-docking', ...far, from: [aft.id], path: [b, [b[0], b[1], 22.86], [6.75, b[1], 22.86], [6.75, b[1], 22.62] /* over the exhaust of the steering engine, under the poop's telephone */, [XA, b[1], 22.62], [XA, six.at[1], 22.62], [XA, six.at[1], UPA], [six.at[0] + LIGHT, six.at[1], UPA], [six.at[0] + LIGHT, six.at[1], six.at[2]]].map(r4)});
  put({id: 'el/telegraph-lamps/after-advisory', ...far, from: ['el/telegraph-lamps/after-docking'], path: [[4.9, six.at[1], UPA], [4.9, seven.at[1], UPA], [seven.at[0] + LIGHT, seven.at[1], UPA], [seven.at[0] + LIGHT, seven.at[1], seven.at[2]]].map(r4)});
  for (const [s, n] of [[six, 'docking'], [seven, 'advisory']]) by.get(s.id).needs = ['el/telegraph-lamps/after-' + n];
  box.joints['telegraph-lamps'] = r4(a); (aft.joints ??= {})['telegraph-lamps'] = r4(b);
  // Written as runs-bridge-gear.mjs writes it: a line to each entry.
  const rows = q => '[\n' + q.map(e => JSON.stringify(e)).join(',\n') + '\n]'; writeFileSync(`${dir}/electrical.json`, Array.isArray(whole) ? rows(whole) + '\n' : '{\n' + Object.entries(whole).map(([k, v]) => JSON.stringify(k) + ': ' + (k === 'entries' ? rows(v) : JSON.stringify(v))).join(',\n') + '\n}\n');
  for (const s of stands) { const e = by.get(s.id), last = s === stands[0] ? 'port' : s === stands.at(-1) ? 'starboard' : s.id.split('/').at(-1); e.needs = ['el/telegraph-lamps/' + last]; }
}

const ids = new Set(mine.map(e => e.id)), keep = all.filter(e => !ids.has(e.id) && !gone.test(e.id)); holes(mine.filter(e => e.path));
const out = [...keep, ...mine]; writeFileSync(`${dir}/bridge.json`, '[\n' + out.map(e => JSON.stringify(e)).join(',\n') + '\n]\n'); void top;
console.log(LINES.length, 'lines,', mine.filter(e => e.path).length, 'runs,', Object.keys(STANDS).length, 'stands;', all.length, 'entries before,', out.length, 'now');
