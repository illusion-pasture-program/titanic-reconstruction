// The cables of the switchboard gallery in crew/runs/electrical.json: from the dynamos to
// their pillars, from there under the gallery to the bars, and from each way of the feeder
// board over the aisle to the trunkways. Everything else in the list stays as it is.
//
//   FRESH_RUNS=<folder with a copy> node fresh/crew/tools/switchboard-runs.mjs
//
// Writes only to a copy. May run again on its own work: it then changes nothing. After
// cabin-wires-leads.mjs has added feeders run it again, so that they get their ways.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {writeFileSync} from './runs-lock.mjs';
import {resolve} from 'node:path';
import {RUNS_AT} from '../../ship/networks.mjs';
import {BOARD, EMERGENCY, PILLARS, FLOOR, emergencyAt, wayAt, WAYS} from '../../ship/switchboard.mjs';

const own = fileURLToPath(new URL('../runs/', import.meta.url)), dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(own)) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const file = dir + '/electrical.json', list = JSON.parse(readFileSync(file, 'utf8')), all = list.entries, by = new Map(all.map(e => [e.id, e])), r4 = p => p.map(v => +v.toFixed(4));
const add = e => { if (by.has(e.id)) all[all.indexOf(by.get(e.id))] = e; else all.push(e); by.set(e.id, e); };
const SB = 'Shipbuilder 1911, p0303', board = by.get('el/board');

// --- dynamos to pillars: each goes on as before, to a pillar that has moved --------------
for (const [n, {x, y}] of Object.entries(PILLARS)) {
  const id = `el/pillar-${n}`, e = by.get(id), was = e.at[1]; if (!e.joints['out-a']) throw Error(id);
  for (const c of e.from.flatMap(f => [f, f.replace('-out-', '-back-')])) { const q = by.get(c), P = q.path, k = P.length, dy = P[k - 1][1] - was; if (Math.abs(was - y) > 1e-6) { P[k - 2][1] = P[k - 1][1] = y + dy; } P[k - 1][2] = FLOOR + .04; if (n === '1' && c.includes('-back-')) P[k - 2][2] = 5.60; /* it rises beyond the lead out, so it passes below that */ q.path = P.map(r4); if (q.through) for (const t of q.through) { t.at[0] = P[k - 1][0]; t.at[1] = +(y + dy).toFixed(4); } const [, way] = c.match(/((?:out|back)-[abc])$/); e.joints[way] = r4(P[k - 1]); }
  e.at = r4([x, y, FLOOR]); e.joints.at = e.at; e.note = 'Control pillar with five hand levers: prop/dynamo-pillar. x from Fig. 122; that they stand in pairs is seen in Fig. 125, the distance of the pairs is inferred.';
  // --- and on to the bars, under the beams of the orlop ----------------------------------
  // Their lower edges are .357 to .351 under the floor; until 16:26 on 25 December 112 mm higher, and so through them. The upper three are still in their bend at the edge of 74A.
  const lo = FLOOR - .484, hi = FLOOR - .424, slot = {'out-a': [-.07, lo], 'out-b': [-.07, hi], 'out-c': [0, hi], 'back-a': [.07, lo], 'back-b': [.07, hi], 'back-c': [0, lo]};
  for (const [k, [dy, z]] of Object.entries(slot)) {
    const q = by.get(`el/pillar/cable/${n}-${k}`), low = z === lo, x0 = x + (low ? .09 : .16), out = k.startsWith('out'), x1 = BOARD.rise[low ? 1 : 0], top = FLOOR + (out ? .46 : .225);
    q.path = [[x0, y + dy, FLOOR + .04], [x0, y + dy, z], [x1, y + dy, z], [x1, y + dy, top]].map(r4); q.bend = .342; q.status = 'inferred'; q.seen = [[0, 2.7]]; q.under = .1; delete q.through; q.through = [x0, x1].map(at => ({what: 'deck orlop', at: r4([at, y + dy, FLOOR - .01]), by: 'steel tube filled with bitumen', d: .077}));
    e.joints[`cable/${n}-${k}`] = q.path[0]; board.joints[`cable/${n}-${k}`] = q.path.at(-1);
  }
  const t = by.get(`el/tray/cable/pillar-${n}`); t.path = [[x + .45, y, FLOOR - .454], [BOARD.rise[0] - .33, y, FLOOR - .454]].map(r4); t.hold = {by: 'hanger', every: 1, dir: [0, 0, 1], reach: .4}; t.note = 'Under the beams of the gallery, straight to the bars. Route inferred.'; e.joints.tray = t.path[0]; board.joints['in' + n] = t.path[1];
}

// --- the ways of the board to the trunkways ----------------------------------------------
const old = all.filter(e => /^el\/board\/(cable\/|foot-)/.test(e.id)); for (const e of old) { all.splice(all.indexOf(e), 1); by.delete(e.id); }
for (const side of ['p', 's']) {
  const S = side === 'p' ? 1 : -1, trunk = by.get(`el/trunk/low-${side}`), foot = trunk.path[0], feeders = all.filter(e => new RegExp(`^el/feeder/cable/[A-Za-z]+-${side}-\\d+/1$`).test(e.id));
  // Nearest the trunkway first: it takes the inmost lane over the aisle and turns off first.
  const start = foot[1] - S * .27, ways = WAYS.map(w => ({...w, ...wayAt(w)})).filter(w => S * (start - w.y) > .43).sort((a, b) => S * (b.y - a.y)), order = feeders.sort((a, b) => S * (a.path[0][1] - b.path[0][1]) || b.path[0][0] - a.path[0][0]);
  if (order.length > Math.min(17, ways.length)) throw Error('more feeders than there is room for side by side under the beam before the trunkway');
  const box = `el/board/foot-${side}`; add({id: box, sys: 'el', what: 'box', at: r4([BOARD.trunk + .305, foot[1], foot[2] - .2]), size: [.61, .86, .4], joints: {}, from: [], fails: ['wet', 'cut'], status: 'inferred', evidence: `${SB}: the cables go up in two steel trunkways`, laid: 'switchboard', note: 'Steel case at the foot of the trunkway. In it the leads from over the aisle and the returns from below come together two and two. How they lie in it is not known and not laid out.'});
  order.forEach((f, i) => {
    // Clear of the beams of G, whose lower edges are 2.079 (72A), 2.087 (73A) and 2.095 (74A) over the floor. One by one
    // over the boxes of the board; down to two layers of lanes between 74A and 73A; and in one layer under 72A.
    const w = ways[i], k = i >> 1, over = FLOOR + 2.112, z = FLOOR + (i % 2 ? 2.066 : 2.026), under = FLOOR + 2.058, X = BOARD.face - .68 - .042 * k, yt = start + S * .042 * i, near = BOARD.face - .425, box0 = BOARD.face - .18, [xj, yj, zj] = f.path[0], key = f.id.slice(16, -2), base = {sys: 'el', what: 'cable', size: .0358, fails: ['wet', 'cut'], serves: f.serves, evidence: `${SB} and H1535: one cable from the head of each way, in clamps over the aisle`, status: 'inferred', under: .1, laid: 'switchboard'}, n = `el/board/cable/${key}`;
    add({id: n + '-out', ...base, note: 'Which way serves which box, and the course to our trunkway, are inferred. On Olympic a bundle is seen to turn aft.', way: [w.panel, w.way], from: ['el/board'], to: [box], path: [[w.x, w.y, FLOOR + w.z], [w.x - .08, w.y, over], [box0, w.y, over], [near, w.y, z], [X, w.y, z], [X, yt, z], [near, yt, z], [box0, yt, over], [BOARD.face + .02, yt, over], [BOARD.face + .20, yt, under], [BOARD.trunk, yt, under]].map(r4), bend: .2148, hold: {by: 'clamp', every: .9, dir: [0, 0, 1], reach: .35}});
    add({id: n + '-back', ...base, note: 'The returns are carried back to the board: the text. Their bar and their course behind the panels are inferred.', from: ['el/board'], to: [box], path: [[xj, yj, FLOOR + .315], [xj, yj, zj - .4]].map(r4), bend: 0, hold: {by: 'clamp', every: .9, dir: [1, 0, 0], reach: .6}});
    f.from = [box]; const {joints} = by.get(box); joints[key] = r4([xj, yj, zj]); joints[key + '-out'] = by.get(n + '-out').path.at(-1); joints[key + '-back'] = by.get(n + '-back').path.at(-1); by.get(box).from.push(n + '-out', n + '-back'); delete board.joints[f.id.slice(16)]; board.joints[key + '-out'] = by.get(n + '-out').path[0]; board.joints[key + '-back'] = by.get(n + '-back').path[0];  });
}
// The small cable to the lamps of the engine room board begins at the lighting bar.
{ const f = by.get('el/fixed/cable/engine-room-board'), p = f.path; if (Math.abs(p[0][2] - 8.537) < .01) f.path = [[BOARD.light[0], p[0][1], FLOOR + BOARD.light[1]], [BOARD.light[0] + .24, p[0][1], FLOOR + BOARD.light[1]], ...p].map(r4); board.joints.fixed = f.path[0]; }
// The emergency board on D: each set and each riser has its own lugs (prop/emergency-switchboard).
{ const e = by.get('el/emergency-board'); e.at = r4([EMERGENCY.x, EMERGENCY.y, EMERGENCY.z]); e.joints = {}; for (const k of ['p', 's']) { const q = by.get(`el/cable/emergency-dynamo-${k}`), P = q.path, a = emergencyAt(`set-${k}`), first = P[0]; q.path = [first, [a[0], first[1], a[2]], a].map(r4); e.joints[`cable/emergency-dynamo-${k}`] = q.path.at(-1); const r = by.get(`el/em/cable/rise-${k}`), [x, y, z] = emergencyAt(`riser-${k}`);
  // Down through the deck behind the board and up again before the bulkhead: from there on as before.
  const on = r.path.findIndex(p => k === 'p' ? p[2] > 20 : Math.abs(p[0] - 77.3) < .01); r.path = [[x, y, z], [x, y, 16.046], [76.3, y, 16.046], ...r.path.slice(on)].map(r4); for (const t of r.through ?? []) if (t.what === 'deck D') { t.at[0] = x; t.at[1] = y; }
  if (k === 's') { const d = by.get('el/em/cable/drop-s'), far = d.path.findIndex(p => p[0] < 70); d.path = [[x, y, 16.66], [x, y - .25, 16.66], [x, y - .25, 15.955], [x - .7, -.74, 15.955], ...d.path.slice(far)].map(r4); for (const t of d.through ?? []) if (t.what === 'deck D') { t.at[0] = x; t.at[1] = +(y - .25).toFixed(4); } }
  e.joints[`cable/rise-${k}`] = r.path[0]; } e.note = 'That a board stood here, its size and its order are inferred: prop/emergency-switchboard. It takes its current from the two sets alone: a separate and distinct installation (British report). What could be changed over from the main supply has both feeds at its own box, as el/box/bridge and el/box/wireless.'; }
board.at = r4([BOARD.face, BOARD.mid, FLOOR]); board.joints.in = board.at; board.note = 'Twenty-five panels, prop/feeder-panel; face at x 63.70 by Fig. 122. The ways: el/board/cable/*.';
writeFileSync(file, JSON.stringify(list, null, 1)); console.log(all.filter(e => e.id.startsWith('el/board/cable/')).length / 2, 'feeders have their ways');
