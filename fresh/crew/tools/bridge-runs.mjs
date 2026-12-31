// Computes the hidden signal, steering and wireless runs of the ship and writes
// fresh/crew/runs/bridge.json. Decks and masts come from the plan, so a moved
// deck moves the runs. Run: node fresh/crew/tools/bridge-runs.mjs
//
// All long runs share one way: a boxed column in the after end of the bridge,
// down to E, the inner wall of the port working passage, a riser aft, and the
// partition between the third-class rooms on C. A run has a lane: `o`, its
// distance out from the wall, and `t`, its tier. Lanes keep their order round
// every corner, so they never cross.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {plan, deckZ} from '../../ship/plan.mjs';
import {half} from '../../ship/sheets.mjs';
import {mastheadLead} from '../../ship/masts.mjs';

const r3 = v => Math.round(v * 1000) / 1000, P = p => p.map(r3);
const T1 = .045, E = x => deckZ('E', x) + 2.03, under = (d, x) => deckZ(d, x) - .1;
const at = {
  col: 194.86, colY: -1.12,   // between frames 72F and 73F
  wall: 3.2,                  // inner wall of the working passage, port
  k: 104.5, side: 6.98,       // jog round the engine casing
  l: 80.9, rise: 20.72,       // back in aft of the casing; riser aft
  lobby: 4.36, aft: 14.98, mid: .07, // lobby wall, its after end, partition
};
const DECKS = ['A', 'B', 'C', 'D'];
const out = [], thing = o => out.push(o);
const SRC = {
  sb: 'Shipbuilder 1911 p0310 to p0314, p0328, p0329', fig: 'Shipbuilder 1911 Figs 139 to 141',
  br: 'British report, electrical and watertight pages',
};

// ---- the shared way, in pieces. Each returns corner points for one lane.
const sheer = (x0, x1, y, t) => {
  const n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / 10)), a = [];
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; a.push([x, y, E(x) + t]); }
  return a;
};
// from an instrument (x, y) standing on the boat deck to the foot of the column
const fromBridge = ([x, y, z], {o, t}, drop = t ? .38 : .3) => {
  const c = at.col + o, zc = under('boat', c) - .03 - (y > at.colY ? t : T1 - t), y0 = at.colY + t;
  const fa = under('boat', x) - drop;
  const head = Math.abs(x - c) < .3 ? [[c, y, z], [c, y, zc]] : [[x, y, z], [x, y, fa], [c, y, under('boat', c) - drop], [c, y, zc]];
  return [...head, [c, y0, zc], [c, y0, E(c) + t]];
};
const aftOnE = ({o, t}, to = at.rise) => {
  const y = at.wall + o, s = at.side + o, a = sheer(at.col + o, at.k + o, y, t);
  if (to >= at.k + o) return sheer(at.col + o, to, y, t);
  a.push(...sheer(at.k + o, Math.max(to, at.l - o), s, t));
  if (to < at.l - o) a.push(...sheer(at.l - o, to + (to === at.rise ? t : 0), y, t));
  return a;
};
const upAft = ({o, t}) => {
  const x = at.rise + t, q = o, zD = under('C', x) - .34 - q, zB = under('B', x) - .34 + t;
  return [[x, at.wall + o, zD], [x, at.lobby + q, zD], [x, at.lobby + q, zB],
    [at.aft - q, at.lobby + q, under('B', at.aft) - .34 + t], [at.aft - q, at.mid + q, under('B', at.aft) - .34 + t],
    [7.2, at.mid + q, under('B', 7.2) - .34 + t]];
};

// ---- what a run goes through, found from its own path
const BH = {K: 102.413, L: 81.382, M: 64.008, N: 44.806, O: 28.346};
const crossings = path => {
  const a = [];
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]], lo = Math.min(p[2], q[2]), hi = Math.max(p[2], q[2]);
    for (const d of ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G']) {
      let z; try { z = deckZ(d, p[0]); } catch { continue; }
      if (hi - lo > .3 && z > lo && z - .1 < hi && Math.hypot(p[0] - q[0], p[1] - q[1]) < 12) {
        const f = (z - p[2]) / (q[2] - p[2] || 1);
        if (f > 0 && f <= 1) a.push({what: 'deck ' + d, at: P([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, z]), by: 'collar'});
      }
    }
    for (const [b, x] of Object.entries(BH)) if ((p[0] - x) * (q[0] - x) < 0 && p[2] < 18) {
      const f = (x - p[0]) / (q[0] - p[0]);
      a.push({what: 'bulkhead ' + b, at: P([x, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]), by: 'gland'});
    }
  }
  return a;
};
const clean = path => path.map(P).filter((p, i, a) => !i || Math.hypot(...p.map((v, k) => v - a[i - 1][k])) > .002);
const HOLD = {by: 'clip', every: .9, reach: .5};
const run = (id, what, size, path, more) => {
  const p = clean(path), wire = what === 'telegraph wires', pipe = what.includes('pipe');
  out.push({id, sys: 'signal', what, path: p, size, bend: wire ? .05 : pipe ? r3(size * 1.5) : r3(size * 6), hold: HOLD,
    through: crossings(p), ...(wire && {turn: 'a guide pulley in a brass or iron box at every corner'}),
    seen: [], fails: ['cut'], status: 'inferred', note: 'Ends from the source; route set here.', ...more});
};

// ---- instruments on the bridge. y from the NARA plan; which box is which is inferred.
const Z = deckZ('boat', 201.8);
const tele = [
  ['main-port', 201.65, 3.38, 'engine, port, main'], ['emergency-port', 201.61, 2.27, 'engine, port, emergency'],
  ['docking', 201.6, .92, 'docking and steering'], ['emergency-starboard', 201.58, -2.44, 'engine, starboard, emergency'],
  ['main-starboard', 201.44, -3.48, 'engine, starboard, main'],
];
for (const [n, x, y, what] of tele) thing({id: 'signal/bridge-telegraph/' + n, sys: 'signal', what: 'telegraph', at: P([x, y, Z]), joints: {wire: P([x, y, Z]), light: P([x - .15, y, Z])},
  from: [], fails: [], part: 'front/bridge-gear', evidence: 'NARA boat deck, five symbols; British inquiry q5522, four telegraphs below', status: 'inferred', note: what + '. Place measured, use inferred.'});

// ---- engine telegraphs. Four pairs of wires, the inner lanes, lower tier.
const below = {'main-port': [99.15, 1.83], 'emergency-port': [99.15, 1.3], 'emergency-starboard': [99.15, -1.3], 'main-starboard': [99.15, -1.83]};
const order = ['main-starboard', 'emergency-starboard', 'emergency-port', 'main-port'];
order.forEach((n, i) => {
  const [, x, y] = tele.find(t => t[0] === n), lane = {o: i * .09, t: 0}, xt = 99.9 - lane.o, [ex, ey] = below[n], zt = 5.1 + (i % 2 ? .12 : 0);
  run('signal/telegraph/' + n, 'telegraph wires', .05, [...fromBridge([x, y, Z], lane), ...aftOnE(lane, xt), [xt, ey, E(xt)], [xt, ey, zt], [ex, ey, zt], [ex, ey, 4.6]],
    {from: ['signal/bridge-telegraph/' + n], to: ['signal/engine-telegraph/' + n], evidence: SRC.sb + '; p0255; British inquiry q5522 to 5541 Scott', bore: .04,
      through: null, note: 'Go and return wire in one casing. Chain at each end over the wheel. Route set here. The reply comes back by the same wires.'});
  out.at(-1).through = [...crossings(out.at(-1).path), {what: 'engine casing', at: P([xt, 6.9, E(xt)]), by: 'collar'}];
  thing({id: 'signal/engine-telegraph/' + n, sys: 'signal', what: 'telegraph', at: P([ex, ey, 3.365]), joints: {wire: P([ex, ey, 4.6])}, from: ['signal/telegraph/' + n], fails: ['wet'], part: Math.abs(ey) > 1.5 ? 'machinery/telegraph' : undefined,
    evidence: 'British inquiry q5522 Scott: four', status: 'inferred', note: 'Belongs to machinery. The model has two; two more are asked for.'});
});

// ---- docking bridge: docking and steering telegraphs
const DB = 25.628; // its floor, and the places of the telegraphs, by st0402 (board #2426)
[['docking', 1.563, .45, .92], ['steering', -1.77, .36, .78]].forEach(([n, y, o, yb]) => {
  const lane = {o, t: 0}, u = upAft(lane), z = u.at(-1)[2], q = u.at(-1)[1], x = n === 'docking' ? 5.05 : 4.95;
  run('signal/telegraph/' + n, 'telegraph wires', .05, [...fromBridge([201.6, yb, Z], lane), ...aftOnE(lane), ...u, [x, q, z], [x, y, z], [x, y, DB - .2], [3.4, y, DB - .2], [3.4, y, DB]],
    {from: ['signal/bridge-telegraph/docking'], to: ['signal/after-telegraph/' + n], evidence: SRC.sb + '; British report, accommodation page', bore: .04,
      note: 'Order wires to the after bridge. The two dials share one stand forward: inferred. Route set here.'});
  thing({id: 'signal/after-telegraph/' + n, sys: 'signal', what: 'telegraph', at: P([3.4, y, DB]), from: ['signal/telegraph/' + n], fails: ['cut'], part: 'upper/docking-bridge', evidence: SRC.sb, status: 'inferred'});
});

// ---- steering: wheel, telemotor, two pipes, two motor cylinders, engines, quadrant, stock
const S = {stock: [-.4, 0], c: deckZ('C', 4.8)}, UP = 1.5;
thing({id: 'signal/telemotor', sys: 'signal', what: 'telemotor', at: P([196.26, 0, deckZ('boat', 196.26)]), joints: {a: P([196.35, .07, deckZ('boat', 196.35)]), b: P([196.35, -.07, deckZ('boat', 196.35)])},
  from: [], fails: [], part: 'front/bridge-gear', evidence: SRC.sb, status: 'inferred', note: 'Brown hydraulic telemotor under the wheel. A hand drives it; it needs no current.'});
[['a', .07, .405], ['b', -.07, .225]].forEach(([n, y, o]) => {
  const lane = {o, t: T1}, u = upAft(lane), z = u.at(-1)[2], q = u.at(-1)[1], s = n === 'a' ? 1 : -1, x = n === 'a' ? 6.55 : 6.65;
  run('signal/telemotor-pipe/' + n, 'pipe', .022, [...fromBridge([196.35, y, deckZ('boat', 196.35)], lane), ...aftOnE(lane), ...u, [x, q, z], [x, 3.0 * s, z], [x, 3.0 * s, S.c + UP], [2.9, 3.0 * s, S.c + UP]],
    {from: ['signal/telemotor'], to: ['signal/telemotor-cylinder'], bore: .013, evidence: SRC.fig + ': telemotor cylinder each side of the quadrant, y about 3', fails: ['cut'],
      note: 'Copper, filled with glycerine and water: the usual Brown practice, not said for this ship. Branches to both cylinders join at the tee over the engines. Size and route set here.'});
});
thing({id: 'signal/telemotor-cylinder', sys: 'signal', what: 'telemotor cylinder', at: P([2.9, 3, S.c + UP]), joints: {a: P([2.9, 3, S.c + UP]), b: P([2.9, -3, S.c + UP])}, from: ['signal/telemotor-pipe/a'], needs: ['signal/telemotor-pipe/b'], fails: ['wet', 'cut'],
  part: 'bridge/steering-gear', evidence: 'Shipbuilder 1911 Fig. 139', status: 'sister', note: 'Two, one for each engine; one piped, or both through cocks: not said.'});
for (const [n, s] of [['port', 1], ['starboard', -1]]) thing({id: 'steam/steering-engine/' + n, sys: 'steam', what: 'steering engine', at: P([4.8, 2.7 * s, S.c]), joints: {steam: P([5.6, 4.6 * s, S.c + 2.1]), exhaust: P([5.6, 4.2 * s, S.c + .4])},
  from: [], needs: ['signal/telemotor-cylinder'], fails: ['wet', 'cut'], part: 'bridge/steering-gear', evidence: 'Shipbuilder 1911 p0314, p0328, Figs 139 and 140, Plate IV', status: 'sister', note: '3 cylinders 17 by 18 in, 100 lb. Bed x 3.7 to 5.9, |y| .3 to 5.1. One works, one stands by. Steam and exhaust pipes: machinery.'});
thing({id: 'signal/quadrant', sys: 'signal', what: 'quadrant and tiller', at: P([...S.stock, S.c + 1.5]), from: ['steam/steering-engine/port', 'steam/steering-engine/starboard'], fails: ['cut'], part: 'bridge/steering-gear', evidence: 'Shipbuilder 1911 Fig. 139, Plate IV', status: 'sister', note: 'Radius about 3.7 [Fig. 139] to 4.2 [Plate IV].'});
run('signal/rudder-stock', 'rod', .597, [[S.stock[0], 0, S.c + 1.9], [S.stock[0], 0, plan.stern.postTop - .1]], {bend: 0, from: ['signal/quadrant'], evidence: 'Shipbuilder 1911 p0314: 23 1/2 in', status: 'sister', hold: {by: 'carrier', every: 9, reach: .5}, note: 'Joins the head of the drawn rudder.'});
// the after wheel: rods and bevel boxes, down to the hand gear between the engines
const HB = [[3.6, 0, DB - .2], [6.25, 0, DB - .2], [6.25, 0, S.c + .75]];
thing({id: 'signal/after-wheel', sys: 'signal', what: 'wheel', at: P([3.6, 0, DB]), joints: {rod: P(HB[0])}, from: [], fails: [], part: 'upper/docking-bridge', evidence: 'Shipbuilder 1911 p0329', status: 'sister'});
HB.slice(1).forEach((p, i) => { thing({id: 'signal/after-wheel/bevel-' + (i + 1), sys: 'signal', what: 'bevel box', at: P(p), from: ['signal/after-wheel/rod-' + (i + 1)], fails: ['cut'], evidence: 'Shipbuilder 1911 p0329, by mechanical means', status: 'inferred'});
  run('signal/after-wheel/rod-' + (i + 1), 'rod', .05, [HB[i], p], {bend: 0, from: [i ? 'signal/after-wheel/bevel-' + i : 'signal/after-wheel'], evidence: 'Shipbuilder 1911 p0329; hand gear on the centreline in Fig. 139', note: 'Turns only at bevel boxes. Route set here.'}); });

// ---- telephones, indicator, clocks: cables on the upper tier
const phone = (n, y, o) => fromBridge([198, y, deckZ('boat', 198)], {o, t: T1});
const box = 'signal/wheelhouse-phones';
thing({id: box, sys: 'signal', what: 'telephones', at: P([198, -2, deckZ('boat', 198) + 1.4]), from: ['el/bridge-phones'], fails: [], part: 'bridge/phones', evidence: SRC.sb + ': four instruments, each with flag and lamp', status: 'inferred', note: 'Forward end of the wheelhouse; wall inferred.'});
thing({id: 'el/bridge-phones', sys: 'el', what: 'motor generator and battery', at: P([191.6, 2.5, deckZ('boat', 191.6) + .4]), from: ['el/box/bridge'], fails: ['wet'], evidence: 'British report, electrical page; Shipbuilder 1911 p0311', status: 'inferred', note: 'For electrical: the source says a motor generator or resistances, with a standby battery. Place not given.'});
{
  const o = .045, lane = {o, t: T1}, xt = 99.35;
  run('signal/phone/engine-room', 'cable', .02, [...phone('engine', -1.7, o), ...aftOnE(lane, xt), [xt, .4, E(xt) + T1], [xt, .4, 4.6]], {from: [box], fails: ['wet', 'cut'], evidence: SRC.sb});
  out.at(-1).through.push({what: 'engine casing', at: P([xt, 6.9, E(xt) + T1]), by: 'gland'});
}
const aftCable = (id, y, o, end, more) => { const lane = {o, t: T1}, u = upAft(lane), z = u.at(-1)[2], q = u.at(-1)[1];
  run(id, 'cable', .02, [...fromBridge([198, y, deckZ('boat', 198)], lane), ...aftOnE(lane), ...u, ...end(q, z)], more); };
aftCable('signal/phone/poop', -2.2, .315, (q, z) => [[4.45, q, z], [4.45, .9, z], [4.45, .9, DB]], {from: [box], evidence: SRC.sb + '; British inquiry q17617 Rowe'});
aftCable('signal/helm-indicator', .7, .27, (q, z) => [[2.2, q, z], [2.2, .6, z], [2.2, .6, S.c + 2.0], [.3, .6, S.c + 2.0]], {from: ['signal/helm-transmitter'], evidence: 'Shipbuilder 1911 p0329, Fig. 141', note: 'From a transmitter on the rudder stock to dials in the bridge and engine room. Route set here.'});
thing({id: 'signal/helm-transmitter', sys: 'signal', what: 'transmitter', at: P([.3, .6, S.c + 2]), from: ['el/lighting'], fails: ['wet', 'cut'], evidence: 'Shipbuilder 1911 p0329', status: 'sister'});

// ---- forward: nest, forecastle, masthead light, submarine receivers
const MAST = plan.poles.fore, mastX = z => MAST.base - MAST.rake * (z - MAST.z0), cage = MAST.cage;
const fore = ({o, t}) => { // from the column forward, up at 213.5, under C to the mast
  const y = at.wall + o, X = 213.45 - t, zC = x => under('C', x) - .36 - t;
  return [...sheer(195.62 - o, X, y, t), [X, y, zC(X)], [mastX(zC(224.8)) - .1 + o, y, zC(224.8)]];
};
const foreHead = (y, {o, t}) => { const c = 195.62 - o, zc = under('boat', c) - .03 - (y > at.colY ? t : T1 - t); return [[198, y, deckZ('boat', 198)], [198, y, under('boat', 198) - .38], [c, y, under('boat', c) - .38], [c, y, zc], [c, at.colY + t, zc], [c, at.colY + t, E(c) + t]]; };
const mastRun = (id, y, o, dy, z, more) => { const lane = {o, t: T1}, f = fore(lane), l = f.at(-1);
  run(id, 'cable', .02, [...foreHead(y, lane), ...f, [l[0], dy, l[2]], [mastX(z) - .1, dy, z], ...(more.end ?? [])], {...more, end: undefined}); };
const nz = cage.floor + 1.1;
mastRun('signal/phone/nest', -1.95, 0, -.1, nz, {end: [[cage.x, -.45, nz]], from: [box], evidence: SRC.sb + '; British inquiry q2435 Lee, q17280 Fleet: starboard corner', fails: ['cut']});
mastRun('el/masthead-light', -2.8, .08, .1, 40.5, {end: mastheadLead, from: ['el/navigation-lights'], evidence: SRC.br + '; British inquiry q7637', status: 'inferred', fails: ['cut'], note: 'Up inside the mast to the lantern where masts.mjs draws it. Supply by electrical.'});
out.at(-1).sys = 'el';
{ const lane = {o: .04, t: T1}, f = fore(lane), l = f.at(-1), zF = deckZ('B', 226);
  run('signal/phone/forecastle', 'cable', .02, [...foreHead(-2.62, lane), ...f.slice(0, -1), [226, l[1], l[2]], [226, 1.2, l[2]], [226, 1.2, zF + .6]], {from: [box], evidence: SRC.sb + ': portable pillar, two positions', note: 'Ends at a plug box on the forecastle; second position not given.'}); }
for (const s of [1, -1]) {
  const lane = {o: s > 0 ? .12 : .16, t: T1}, xs = 227.6, y = 3.0 * s, zS = 4.6, ys = s * (half(xs, zS) - .45), n = s > 0 ? 'port' : 'starboard', l = {x: xs + (s > 0 ? 0 : .06)}, yr = s > 0 ? 1.35 : 1.2;
  const e = [[l.x, at.wall + lane.o, under('C', l.x) - .45]];
  run('signal/submarine/' + n, 'cable', .02, [[191.6 + (s > 0 ? 0 : .1), yr, deckZ('boat', 191.6) + .1], [191.6 + (s > 0 ? 0 : .1), yr, under('boat', 191.6) - .38], [195.62 - lane.o, yr, under('boat', 195) - .38], ...foreHead(yr, lane).slice(3), ...fore(lane).slice(0, -1), ...e,
    ...(s < 0 ? [[l.x, y, under('C', l.x) - .45]] : []), [l.x, s > 0 ? at.wall + lane.o : y, zS + .8], [l.x, ys, zS + .8], [l.x, ys, zS]],
    {from: ['signal/submarine-tank/' + n], evidence: 'British report, electrical page; British inquiry q20969 Wilding, fore hold', fails: ['wet', 'cut'], note: 'Tank to receiver. x of the tanks not given: inferred in the fore hold.'});
  thing({id: 'signal/submarine-tank/' + n, sys: 'signal', what: 'tank with microphones', at: P([l.x, ys, zS]), from: ['battery'], fails: [], part: 'bridge/submarine-tanks', evidence: 'British report, electrical page', status: 'inferred'});
}
thing({id: 'signal/submarine-receiver', sys: 'signal', what: 'receiver', at: P([191.6, 1.2, deckZ('boat', 191.6) + 1.4]), from: ['signal/submarine/port', 'signal/submarine/starboard'], fails: [], part: 'bridge/submarine-receiver', evidence: SRC.sb + ': chart room (class); British report: port side of the house', status: 'inferred'});

// ---- watertight doors: switch, main, one branch to each of the twelve.
// Electrical owns this circuit (board #344). This one is an offer, laid clear
// of the steam pipes, and goes to its own file: runs/bridge-doors.json.
const doors = JSON.parse(readFileSync(new URL('../runs/openings.json', import.meta.url))).filter(r => r.joints?.signal && r.id.startsWith('door/'));
thing({id: 'signal/wt-doors', sys: 'signal', what: 'switch and bell push', at: P([197.6, 2.2, deckZ('boat', 197.6) + 1.3]), joints: {out: P([197.6, 2.2, deckZ('boat', 197.6)])}, from: ['el/lighting'], fails: [], part: 'bridge/door-switch',
  evidence: 'US inquiry 5081 to 5083 Pitman, near the man at the wheel; British inquiry q1031 Hichens, fore part; notice read on day 5', status: 'inferred', note: 'Side of the wheelhouse not given.'});
{ const lane = {o: .54, t: 0}, x0 = at.col + lane.o; // outermost of the lower tier, so that branches drop clear
  run('signal/wt-doors/main', 'cable', .03, [...fromBridge([197.6, 2.2, deckZ('boat', 197.6)], lane, .5), ...aftOnE(lane, 27.9)], {from: ['signal/wt-doors'], evidence: SRC.br + '; Shipbuilder 1911 p0314'});
  run('signal/wt-doors/fore', 'cable', .02, sheer(x0, 200.3, at.wall + lane.o, 0), {from: ['signal/wt-doors/main'], evidence: SRC.br, note: 'To the two doors on the firemen\'s passage. Route set here.'});
  for (const d of doors) {
    const L = d.id.slice(5), [jx, jy, jz] = d.joints.signal, bx = {K: 102.413, L: 81.382, J: 113.386, H: 131.674, G: 149.047, F: 166.421, E: 183.794}[L] ?? jx;
    const x = L === 'D' ? jx - .25 : L === 'D-aft' ? jx - .25 : L === 'K' ? bx + .3 : L === 'O' ? bx + .3 : L === 'L' ? bx + 1.1 : bx - .25, y = (x < at.k + .2 && x > at.l - .2 ? at.side : at.wall) + lane.o, z = Math.max(jz + .5, 5.3), zF = deckZ('F', x) - (L === 'L' ? 2.6 : .62); // at L under the engines' exhaust
    run('signal/wt-doors/' + L, 'cable', .02, [[x, y, E(x)], [x, y, zF], [x, jy, zF], [x, jy, z], [jx, jy, z], [jx, jy, jz]],
      {from: [L[0] === 'D' ? 'signal/wt-doors/fore' : 'signal/wt-doors/main'], to: [d.id], fails: ['cut'], evidence: d.evidence, note: 'Down the face of the bulkhead, over the bunker passage, to the magnet. Route set here. Cutting it drops the door only if the magnet held with current on: see the brief.'});
  }
}
// ---- stokehold orders, bells and telephones: one cable, six branches
{ const lane = {o: .6, t: 0}, xs = 98.9, hi = .45; // over the other lanes where it leaves the casing
  const p = aftOnE(lane, xs); const from = p.findIndex(q => q[0] <= 192);
  run('signal/stokehold/main', 'cable', .035, [[99.35, .8, 4.6], [xs, .8, 4.6], [xs, .8, E(xs) + hi], [xs, at.side + lane.o, E(xs) + hi], ...p.slice(from).reverse()], {from: ['signal/engine-room-board'], fails: ['wet', 'cut'], evidence: 'Shipbuilder 1911 p0255, p0257 Fig. 69, p0311; ' + SRC.br, note: 'Boiler-room telegraphs, stoking indicators and telephones in one lead casing: grouping inferred. Route set here.'});
  thing({id: 'signal/engine-room-board', sys: 'signal', what: 'telephones and transmitters', at: P([99.35, .8, 4.6]), from: ['el/lighting'], fails: ['wet'], evidence: 'Shipbuilder 1911 p0255, p0311', status: 'inferred'});
  // down the forward face of the bulkhead abaft each room, across under F, down on the centreline between the main steam pipes
  [[1, 102.413 + .75], [2, 113.386 + .4], [3, 131.674 + .4], [4, 149.047 + .4], [5, 167.071 + .4], [6, 183.794 + .4]].forEach(([n, x, y = -1.4, yp = (n === 1 ? at.side : at.wall) + lane.o, zF = deckZ('F', x) - .72]) =>
    run('signal/stokehold/' + n, 'cable', .025, [[x, yp, E(x)], [x, yp, zF], [x, y, zF], [x, y, 4.7]], {from: ['signal/stokehold/main'], fails: ['wet', 'cut', 'hot'], evidence: 'Shipbuilder 1911 p0255, Fig. 69', note: 'Ends over the telegraph and stoking indicator. Route set here.'}));
}
// ---- side lights, Morse lamps, bell
for (const s of [1, -1]) { const n = s > 0 ? 'port' : 'starboard', c = s > 0 ? .2 : .4, z = under('boat', 197.8) - .04;
  run('el/side-light/' + n, 'cable', .02, [[197.9, s * 2.95, deckZ('boat', 197.9)], [197.9, s * 2.95, z], [197.9, s * 13.615, z], [197.9, s * 13.615, deckZ('boat', 199.4) + .40], [197.80, s * 14.38, deckZ('boat', 199.4) + .40]], {sys: 'el', from: ['el/navigation-lights'], evidence: SRC.br, fails: ['cut'], note: 'Up inside the cab on the casing of the side light, abaft its hatch, through the plate and to the back of the lantern: lantern() of ship/bridge/wings.mjs.'});
  run('signal/morse/' + n, 'cable', .02, [[197.705, s * 3.1, deckZ('boat', 197.75)], [197.705, s * 3.1, z - .06], [197.705, s * 12.8, z - .06], [197.705, s * 12.8, 31.42], [197.97, s * 12.8, 31.42], [198.1, s * 12.8, 31.302], [198.57, s * 12.8, 31.302], [198.57, s * 13.55, 31.302]] /* over the roof to the lamp: MORSE in ship/front.mjs */, {from: ['el/navigation-lights'], evidence: 'Titanic rigging plan, Morse lamp P&S; ' + SRC.br, fails: ['cut'], note: 'Lamp on the cab roof, key in the cab.'}); }
thing({id: 'el/navigation-lights', sys: 'el', what: 'change-over switch and board', at: P([194.1, -2.9, deckZ('boat', 194.1) + 1.4]), from: ['el/box/bridge'], fails: [], evidence: SRC.br, status: 'inferred', note: 'Joint for electrical.'});
// ---- whistles on funnels 1 and 2
const F = Object.fromEntries(plan.funnels.stack.map(f => [f.id.at(-1), f]));
for (const [n, y] of [['1', -.62], ['2', -.72]]) {
  const f = F[n], front = z => f.x - f.rake * (z - f.z0) + f.a + .15, zr = f.z0 - .1, zw = 44.6, xf = front(zr);
  const roof = x => deckZ('boat', x) + 2.75 + (y === -.62 ? 0 : .04);
  run('signal/whistle/' + n, 'cable', .02, [[195.6, y, deckZ('boat', 195.6) + 2.55], [193.5, y, roof(193.5)], [Math.min(193, xf + .6), -3.2 + (y + .62), roof(192)], ...(n === '2' ? [[173.2, -3.3, roof(173.2)], [xf + .6, -3.3, zr + .3]] : []), [xf, y, zr + .3], [front(zw), y, zw]],
    {from: ['signal/whistle-switch'], evidence: SRC.br + ': Willett-Bruce system on the two forward funnels', fails: ['cut', 'hot'], note: 'On the roof of the officers\' house, along the casing, up the fore side of the funnel. Crosses the expansion joint for funnel 2: leave slack.'});
  run('steam/whistle/' + n, 'pipe', .14, [[xf, -.35, zr], [front(zw), -.35, zw]], {sys: 'steam', from: ['steam/whistle-valve/' + n], bore: .076, evidence: 'st0261: two pipes up the fore side of funnel 1; Shipbuilder 1911 Fig. 71', seen: [[0, 99]], status: 'photograph', note: 'Drawn: it is in the open. Size inferred. Machinery feeds the foot.'});
  thing({id: 'steam/whistle-valve/' + n, sys: 'steam', what: 'valve', at: P([xf, -.35, zr]), from: ['steam/aux'], fails: [], evidence: 'Shipbuilder 1911 p0257', status: 'inferred', note: 'Joint for machinery.'});
}
thing({id: 'signal/whistle-switch', sys: 'signal', what: 'switch and timer', at: P([195.6, -.67, deckZ('boat', 195.6) + 2.55]), from: ['el/box/bridge'], fails: [], part: 'bridge/whistle-switch', evidence: SRC.br, status: 'inferred', note: 'Overhead in the wheelhouse.'});
// ---- wireless
const T = plan.rig.trunk, zM = deckZ('boat', 171.5), [tx, ty, tz] = T;
thing({id: 'signal/aerial-trunk', sys: 'signal', what: 'leading-in insulator', at: P([tx, ty, tz]), from: ['signal/aerial'], fails: ['cut'], part: 'upper/aerial', evidence: 'Book b124; Shipbuilder 1911 Fig. 138', status: 'measured'});
thing({id: 'signal/aerial', sys: 'signal', what: 'aerial', at: P([tx, ty, tz]), from: ['open air'], fails: ['cut'], part: 'upper/aerial', evidence: 'British report, electrical page: four wires', status: 'measured'});
run('signal/aerial-lead', 'cable', .02, [[tx, ty, tz], [tx, ty, zM + 2.2], [tx, 1.8, zM + 2.2], [tx, 1.8, zM + 1.7]], {from: ['signal/aerial-trunk'], fails: ['wet', 'cut'], evidence: 'Shipbuilder 1911 Fig. 138; US inquiry day 14 Bride, silent room', note: 'Bare or lightly covered on insulators, .15 clear of everything. Ends at the aerial inductance in the silent room.'});
run('signal/wireless-key', 'cable', .02, [[170.65, .6, zM + .75], [170.65, .6, zM + .12], [170.65, 1.75, zM + .12], [170.9, 1.75, zM + .12]], {from: ['el/marconi'], evidence: 'Shipbuilder 1911 Fig. 138', fails: ['wet'], note: 'Key circuit, low tension side.'});
thing({id: 'el/marconi', sys: 'el', what: 'motor alternator 5 kW', at: P([171.3, 1.77, zM]), joints: {in: P([171.9, 2.2, zM]), key: P([170.65, .6, zM + .75])}, from: ['el/box/wireless', 'battery'], fails: ['wet'], part: 'cabins/boat/silent-room', evidence: 'British report, electrical page; British inquiry q16566 Bride', status: 'inferred', note: 'Joint for electrical: the change-over switch feeds it here.'});

for (const r of out) for (const k of Object.keys(r)) if (r[k] === undefined || r[k] === null) delete r[k];
const isDoor = r => r.id.startsWith('signal/wt-doors'), text = a => '[\n' + a.map(r => JSON.stringify(r)).join(',\n') + '\n]\n';
writeFileSync(new URL('../runs/bridge.json', import.meta.url), text(out.filter(r => !isDoor(r))));
writeFileSync(new URL('../runs/bridge-doors.json', import.meta.url), text(out.filter(isDoor)));
const runs = out.filter(r => r.path), len = r => r.path.slice(1).reduce((s, p, i) => s + Math.hypot(...p.map((v, k) => v - r.path[i][k])), 0);
console.log(out.length, 'entries,', runs.length, 'runs,', Math.round(runs.reduce((s, r) => s + len(r), 0)), 'm');
