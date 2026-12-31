// The runs that end on the steering gear, C deck right aft, led to the places where the machine
// has its joints: ship/steering/numbers.mjs, page crew/props/steering-gear.md. Called at the end
// of runs-links.mjs, after the steel has been gone round by hand. A second call changes nothing.
//
// Where the ends are follows from Fig. 139 of The Shipbuilder; the ways between are inferred.
// They keep clear of what moves: over the quadrant and its tillers sweep 40 degrees to each
// side, so pipes go down to the deck before the engines and pass beneath.
import {deckZ} from '../../ship/plan.mjs';
import {CRANK, ZC, HALF_W, Q, R, SHAFT_U, STOCK, OUT, STOCK_X, T, WORM, sectorR, deckAt} from '../../ship/steering/numbers.mjs';
import {PORTS} from '../../ship/steering/fixed.mjs';
import {PIPE_ENDS} from '../../ship/steering/control.mjs';
import {BOX, HEAD} from '../../ship/steering/transmitter.mjs';

const r3 = p => p.map(v => Math.round(v * 1e4) / 1e4), W = ([u, w, z]) => r3([CRANK.x + u, w, ZC + z]);
export const X = {steam: 6.45, exhaust: 7.1, riser: 7.42}, Z = {steam: ZC + PORTS.steam.z, exhaust: 22.645, wires: 22.77};
const FIG = 'The Shipbuilder 1911, Fig. 139', under = x => deckZ('B', x) - .348; // clear of the beams of B

// Where a pinion meets the quadrant: on the pitch circle, toward the upright shaft.
const MESH = s => { const d = [SHAFT_U - STOCK, HALF_W], k = R.quadrant / Math.hypot(...d); return W([STOCK + d[0] * k, s * d[1] * k, Q.z]); };

export function steering({row, add}) {
  const cut = e => { delete e.through; delete e.seen; return e; }, set = (id, o) => Object.assign(cut(row(id)), o);
  const run = (list, id, sys, what, path, size, o) => add(list, {id, sys, what, path: path.map(r3), size, bend: o.bend ?? Math.max(1.5 * size, .06), hold: {by: size < .06 ? 'clip' : 'hanger', every: size < .06 ? .9 : 2, reach: 1.6}, fails: ['cut'], status: 'inferred', evidence: FIG, ...o, laid: 'links'});
  for (const [n, s] of [['port', 1], ['starboard', -1]]) {
    const out = n === 'port' ? 0 : OUT, E = row('steam/steering-engine/' + n), st = W([PORTS.steam.u + out, s * PORTS.steam.w, PORTS.steam.z]), ex = W([PORTS.exhaust.u + out, s * PORTS.exhaust.w, PORTS.exhaust.top - .11]);
    Object.assign(E, {at: W([out, s * 2.8, 0]), joints: {steam: st, exhaust: ex, valve: W([T.cross[0], s * T.w, T.cross[1] - T.arm]), pinion: MESH(s)}, from: ['steam/steering-branch/' + n], part: 'steering/engine-' + n, note: 'Three cylinders 17 by 18 in, 100 lb. That the engine to port works and the other stands by is inferred.'}); delete E.unbuilt;
    run('machinery', 'steam/steering-branch/' + n, 'steam', 'branch', [[X.steam, st[1], st[2]], st], .13, {bore: .102, bend: .2, from: ['steam/steering'], to: [E.id], hot: true, note: 'With a stop valve and a slip joint, for the engine slides on its bed: inferred.'});
    run('machinery', 'steam/steering-exhaust-branch/' + n, 'steam', 'branch', [ex, [ex[0], ex[1], Z.exhaust], [X.exhaust, ex[1], Z.exhaust]], .17, {bore: .14, bend: .17, from: [E.id], to: ['steam/steering-exhaust'], hot: true, note: 'With a slip joint: inferred.'});
    // Telemotor, shafts and rods as one thing from the cylinder to the engine.
    const p = PIPE_ENDS(s), at = Object.fromEntries(['a', 'b'].map(k => [k, W(p[k])])), id = 'signal/telemotor-cylinder' + (s > 0 ? '' : '/starboard'), was = row(id);
    const o = {sys: 'signal', what: 'telemotor cylinder', at: W([T.small[0], s * T.w, T.z]), joints: {...at, ram: W([T.ram, s * T.w, T.z])}, from: [(s > 0 ? 'signal/telemotor-pipe/' : 'signal/telemotor-branch/') + 'a'], needs: [(s > 0 ? 'signal/telemotor-pipe/' : 'signal/telemotor-branch/') + 'b'], fails: ['wet', 'cut'], part: 'steering/telemotor-' + n, evidence: FIG, status: 'sister', note: 'One for each engine, both on the same two pipes: that both were piped is inferred.'};
    if (s > 0) { Object.assign(was, o); delete was.unbuilt; } else add('bridge', {id, ...o, laid: 'links'});
    const rod = [W([T.ram, s * T.w, T.z]), W([T.cross[0], s * T.w, T.cross[1] - T.arm])];
    run('bridge', 'signal/telemotor-rod/' + n, 'signal', 'rod', rod, .03, {bend: 0, from: [id], to: [E.id], status: 'sister', part: 'steering/engine-' + n, hold: {by: 'guide', every: 1, reach: .5}, note: 'First link of the gear between ram and control valve; the rest is part of the engine.'}); E.needs = ['signal/telemotor-rod/' + n];
  }
  // --- telemotor pipes: from the lane on the middle line down before the hand gear and aft on the deck
  const deck = (x, d = .045) => deckZ('C', x) + d;
  const over = ZC + T.z + .20, tail = (s, y, ey, off, x) => [[5.92, s * y, deck(5.92)], [3.5, s * y, deck(3.5)], [1.2 + off, s * y, deck(1.2 + off)], [1.2 + off, s * 2.72, deck(1.2 + off)], [.32 - off, s * 2.72, deck(.32)], [.32 - off, s * ey, deck(.32)], [.32 - off, s * ey, over], [x, s * ey, over]]; // up abaft the cylinder and into it from above
  for (const [k, y0, y, off] of [['a', .475, .42, .06], ['b', .295, .36, 0]]) {
    const e = row('signal/telemotor-pipe/' + k), i = e.path.findIndex(p => p[0] < 8), head = e.path.slice(0, i < 0 ? undefined : i), p = W(PIPE_ENDS(1)[k]), q = W(PIPE_ENDS(-1)[k]), low = k === 'a' ? .19 : .11, xs = k === 'a' ? 6.14 : 6.05;
    set(e.id, {path: [...head, [7.7, y0, Z.wires + .03], [7.45, y0, Z.wires], [6.05, y0, Z.wires], [6.05, y0, deck(6.05)], [5.92, y, deck(5.92)], ...tail(1, y, p[1], k === 'a' ? .06 : 0, p[0]).slice(1), p].map(q => k === 'b' && q[0] < 6 && q[2] < over - .1 && q !== p ? [q[0], q[1], q[2] + .02] /* over the other, which it crosses beside the engine */ : q).map(r3), to: ['signal/telemotor-cylinder']});
    const t = [6.05, y0, deck(6.05, low)];
    run('bridge', 'signal/telemotor-branch/' + k, 'signal', 'pipe', [t, ...xs > 6.06 ? [[xs, y0, t[2]], [xs, -y, t[2]], [xs, -y, deck(xs)]] : [[xs, -y, t[2]], [xs, -y, deck(xs)]], ...tail(-1, y, -q[1], k === 'a' ? .06 : 0, q[0]), q], .022, {bore: .013, bend: .033, from: [e.id], to: ['signal/telemotor-cylinder/starboard'], evidence: FIG + ': a cylinder on either side', note: 'Way inferred.'});
    void off;
  }
  // --- the wheel of the after bridge: down on the middle line into the worm of the hand gear
  const sx = CRANK.x + WORM.u + sectorR + WORM.radius, foot = ZC + .625, R1 = row('signal/after-wheel/rod-1'), R2 = row('signal/after-wheel/rod-2'), B1 = row('signal/after-wheel/bevel-1'), B2 = row('signal/after-wheel/bevel-2');
  { const a = R1.path[0], c = r3([sx, 0, a[2]]), d = r3([sx, 0, foot]); set(R1.id, {path: [a, c]}); set(R2.id, {path: [c, d]}); B1.at = c; Object.assign(B2, {what: 'coupling', at: d, part: 'steering/hand-gear', note: 'Coupling on the worm shaft of the hand gear.'}); }
  // --- rudder head, transmitter and its two cables
  Object.assign(row('signal/quadrant'), {at: r3([STOCK_X, 0, ZC + .6285]), joints: {at: r3([STOCK_X, 0, ZC + .6285]), head: r3([STOCK_X, 0, ZC + HEAD]), port: MESH(1), starboard: MESH(-1)}, part: 'steering/head', note: 'Pitch radius 3.83; teeth counted, 171 to the whole circle.'}); delete row('signal/quadrant').unbuilt;
  { const e = row('signal/rudder-stock'); set(e.id, {path: [r3([STOCK_X, 0, ZC + 1.845]), r3([STOCK_X, 0, e.path.at(-1)[2]])], part: 'steering/head'}); }
  const box = W(BOX.at), M = row('signal/helm-transmitter'); Object.assign(M, {at: box, joints: {out: r3([box[0], .09, box[2] - .02]), in: r3([box[0], -.09, box[2] - .02])}, part: 'steering/transmitter', status: 'inferred', note: 'Abaft the rudder head, turned by a link of equal arms: form and place inferred.'});
  // Under the beams of B, clear of the spare tiller by .04 or more.
  const aft = (s, y0) => [[7.45, y0, Z.wires], [6.1, y0, Z.wires], [5.6, y0, Math.min(under(5.6), Z.wires + .15)], ...[4, 2, .6].map(x => [x, s * .72, under(x)]), [box[0], s * .72, under(box[0])], [box[0], s * .42, box[2] - .02], s > 0 ? M.joints.out : M.joints.in];
  { const e = row('signal/helm-indicator'), i = e.path.findIndex(p => p[0] < 8); set(e.id, {path: [...e.path.slice(0, i < 0 ? undefined : i), [7.7, .34, Z.wires + .03], ...aft(1, .34)].map(r3)}); }
  { const e = row('el/fixed/cable/helm-transmitter'), a = e.path[0]; set(e.id, {path: [a, [a[0], a[1], Z.wires], ...aft(-1, a[1]).slice(1)].map(r3)}); }
}
void deckAt;
