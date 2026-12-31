// The curved seat by the windows: Zander's D 3, "pelvis circumduction, saddle-sitting", with its
// drive in a tall cabinet.
//
// How the force goes: mains -> motor behind the cabinet -> belt -> pulley -> level shaft -> bevels ->
// upright shaft -> bevels -> shaft under the platform -> bevels -> upright axle in the middle of the
// platform -> cross bar on its head -> ball, carried in a circle -> lever under the seat. The seat
// hangs in two rings of bearings at right angles, so it leans to every side in turn, but does not
// turn. The further out the ball is clamped on the bar, the more it leans. The handle on the
// cabinet shifts the belt to a loose pulley: it stands.
//
// Levertin 1892, D 3: seat like a saddle, movable graduated cross bar, its outer end joined to the
// upright lever of the saddle, belt shifter with a middle place. The same machine stands at
// Yessentuki: arch between two A frames, round footstep under its middle, cabinet, pulley behind.
//
// Axes: x forward, away from the cabinet; y inboard; z up; the origin under the middle of the seat.
import {works} from '../works.mjs';
import {FINE, TAU, BLACK, BRIGHT, STEEL, HIDE, DARK, range, mix, sides, onX, onY, turnY, bar, nut, slab, pulley, course, belt, net, strap, place, toward} from './_gym.mjs';
import {MOTOR, motor, armature, farMotor, RPM} from './gym-rides.mjs';

export const AT = {x: 6.69, y: .765};
const T = .004, K = .70, M = [-1.28, .030], UP = .030, ZM = UP + MOTOR.z * K, S = [-.66, .42], PUL = {r: .046, a: -.216, b: -.126}, FAST = [-.166, -.130], LOOSE = [-.212, -.176], R = .140, MOD = .003, Z1 = 18, Z2 = [16, 28], Z3 = [14, 30], LOW = .049;
const PIV = .790, BALL = .205, ARM = -.077 /* at rest the ball stands aft: the seat has its forward end down in H1730, by 7 to 8 degrees */, H = PIV - BALL, LONG = Math.hypot(H, ARM), FLOOR = .105, SHIFT = {x: -.468, y: .020, fork: -.828, z: 1.325}, RAD = Math.PI / 180;
const lean = q => { const b = Math.asin(-ARM * Math.cos(q) / LONG); return {b, a: Math.asin(ARM * Math.sin(q) / LONG / Math.cos(b))}; }, REST = lean(0).b;
export const LEAN = Math.atan2(Math.abs(ARM), H) / RAD; // degrees from the upright, to every side
const run = (gap = T / 2, n = 20) => course([M[0], ZM], PUL.r * K + gap, S, R + gap, n), upper = u => { const r = run(); let best = 0; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if ((a[0] - u) * (b[0] - u) <= 0 && a[0] !== b[0]) best = Math.max(best, mix(a[1], b[1], (u - a[0]) / (b[0] - a[0]))); }); return best; };
export const SPEED = RPM * (PUL.r * K + T / 2) / (R + T / 2) * Z2[0] / Z2[1] * Z3[0] / Z3[1]; // rounds a minute
const TURNS = 6, THROW = Math.atan((FAST[0] - LOOSE[0]) / (SHIFT.x - SHIFT.fork)) / RAD;

export const drive = works((() => {
  const y = [0, 1, 0], z = [0, 0, 1], x = [1, 0, 0], r = i => MOD * i / 2;
  const parts = {
    motor: {turn: y, at: [M[0], M[1], ZM]}, belt: {slide: y}, first: {turn: y, at: [S[0], -.20, S[1]]}, loose: {turn: y, at: [S[0], -.20, S[1]]}, up: {turn: z, at: [S[0], 0, .20]}, lay: {turn: x, at: [-.30, 0, LOW]}, axle: {turn: z, at: [0, 0, .20]},
    ring: {turn: x, at: [0, 0, PIV]}, seat: {turn: y, at: [0, 0, PIV], on: 'ring', zero: REST / RAD}, shift: {turn: z, at: [SHIFT.x, SHIFT.y, 0]},
  };
  const law = f => range(0, 360, 90).map(q => [q, +(lean(q * RAD)[f] / RAD).toFixed(6)]);
  const links = [
    {name: 'drive', belt: ['motor', 'first'], radii: [PUL.r * K + T / 2, R + T / 2]}, {name: 'idle', belt: ['motor', 'loose'], radii: [PUL.r * K + T / 2, R + T / 2]},
    {name: 'one', gear: ['first', 'up'], teeth: [Z1, Z1], module: MOD, width: .012, type: 'bevel'}, {name: 'two', gear: ['up', 'lay'], teeth: Z2, module: MOD, width: .012, type: 'bevel'}, {name: 'three', gear: ['lay', 'axle'], teeth: Z3, module: MOD, width: .012, type: 'bevel'},
    {name: 'side', cam: ['axle', 'ring'], law: law('a'), round: true}, {name: 'fore', cam: ['axle', 'seat'], law: law('b'), round: true}, {name: 'fork', lever: ['shift', 'belt'], pin: [SHIFT.fork, SHIFT.y, upper(SHIFT.fork)]},
  ];
  const touch = [
    ['motor', 'frame', 'the armature in its two bearings', {at: [M[0], M[1], ZM], r: .26}], ['first', 'frame', 'its bearing', {at: [S[0], -.085, S[1]], r: .045}], ['first', 'frame', 'its outer bearing', {at: [S[0], -.250, S[1]], r: .045}], ['loose', 'first', 'the loose pulley runs on the shaft', {at: [S[0], -.194, S[1]], r: .050}],
    ['up', 'frame', 'its two bearings', {at: [S[0], 0, .33], r: .045}], ['up', 'frame', 'its lower bearing', {at: [S[0], 0, .150], r: .040}], ['lay', 'frame', 'its after bearing', {at: [-.545, 0, LOW], r: .045}], ['lay', 'frame', 'its forward bearing', {at: [-.110, 0, LOW], r: .040}],
    ['axle', 'frame', 'the axle in the round footstep', {at: [0, 0, .125], r: .060}], ['seat', 'axle', 'the ball at the end of the lever, in its cup on the bar', {at: [ARM, 0, BALL], r: .032, on: 'axle'}], ['ring', 'frame', 'the pins in the heads of the A frames', {at: [-.300, 0, PIV], r: .045}], ['ring', 'frame', 'the pins in the heads of the A frames', {at: [.300, 0, PIV], r: .045}],
    ['seat', 'ring', 'the cross pins', {at: [0, .055, PIV], r: .040, on: 'ring'}], ['seat', 'ring', 'the cross pins', {at: [0, -.055, PIV], r: .040, on: 'ring'}], ['shift', 'frame', 'the rod turns in the top and in its footstep', {at: [SHIFT.x, SHIFT.y, 1.21], r: .045}], ['shift', 'frame', 'footstep of the rod', {at: [SHIFT.x, SHIFT.y, .13], r: .045}],
  ];
  const one = {part: 'motor', unit: 'turns', from: 0, to: TURNS * RPM / SPEED, rest: 0, secs: TURNS / SPEED * 60, mains: true};
  return {parts, links, touch, driver: {...one, without: ['idle'], by: 'the motor, the belt on its fast pulley'}, drives: {idle: {...one, without: ['drive'], set: {shift: THROW}, by: 'the motor, the belt on its loose pulley'}, stop: {part: 'shift', unit: 'degrees', from: 0, to: THROW, rest: 0, secs: 1, without: ['drive', 'idle'], by: 'the handle on the cabinet, which shifts the belt'}}, turns: {axle: [TURNS, .01]}};
})());

const WOOD = 'store/oak' /* as grey in H1730 as the oak of the dado behind it */, CAB = {x0: -.840, x1: -.425, y: .310, top: 1.180};
function cabinet(g, F) {
  const box = (a, b, bevel = .002) => g.box(a, b, {bevel: F.far ? 0 : bevel}), {x0, x1, y, top} = CAB, t = .024; g.mat(WOOD);
  // Platform of boards on a frame, with feet; its hollow holds the lower shaft.
  // Inside the cabinet a slot is left in it for the upright shaft and its wheels.
  const X = [S[0] - .040, S[0] + .065]; box([X[1], -y - .030, FLOOR - .020], [.500, y + .030, FLOOR], .004); box([x0 - .030, -y - .030, FLOOR - .020], [X[0], y + .030, FLOOR], .004); for (const s of [1, -1]) box([X[0], s > 0 ? .058 : -y - .030, FLOOR - .020], [X[1], s > 0 ? y + .030 : -.058, FLOOR], 0); for (const s of [1, -1]) box([x0 - .020, s > 0 ? y - .012 : -y - .018, .022], [.490, s > 0 ? y + .018 : -y + .012, FLOOR - .020]); for (const x of [x0 - .020, .468]) box([x, -y - .017, .022], [x + .022, y + .017, FLOOR - .020]); for (const x of [x0, .400]) for (const s of [1, -1]) box([x, s * (y - .035) - .035, 0], [x + .07, s * (y - .035) + .035, .024]);
  // Four walls, open behind for the belt; plinth, rails and stiles round a sunk panel, cornice.
  box([x1 - t, -y, FLOOR], [x1, y, top]); for (const s of [1, -1]) box([x0, s > 0 ? y - t : -y, FLOOR], [x1 - t, s > 0 ? y : -y + t, top]); box([x0, -y + t, .640], [x0 + t, y - t, top]); box([x0 - .030, -y - .030, top], [x1 + .030, y + .030, top + .030], .009);
  if (!F.far) {
    const face = (at, w) => g.at(at, () => { const e = .012, a = .100, H = top - FLOOR; box([-w, 0, 0], [w, e, .115]); box([-w, 0, H - .090], [w, e, H]); for (const s of [1, -1]) box([s > 0 ? w - a : -w, 0, .115], [s > 0 ? w : -w + a, e, H - .090]); const u = w - a, z0 = .115, z1 = H - .090; g.loft([[0, e], [.006, e + .005], [.016, .007], [.022, .001]].map(([d, o]) => [[-u + d, o, z0 + d], [u - d, o, z0 + d], [u - d, o, z1 - d], [-u + d, o, z1 - d]]), {closeU: true, creaseCol: [0, 1, 2, 3], both: true}); });
    face({X: [0, 1, 0], Y: [1, 0, 0], Z: [0, 0, 1], o: [x1, 0, FLOOR], flip: true}, y); for (const s of [1, -1]) face({X: [1, 0, 0], Y: [0, s, 0], Z: [0, 0, 1], o: [(x0 + x1) / 2, s * y, FLOOR], flip: s < 0}, (x1 - x0) / 2);
    // Four bright bolts of the bearing block behind, and the plate of the maker.
    g.mat(BRIGHT); for (const s of [1, -1]) for (const z of [.970, 1.020]) g.at(onX(x1 + .001, s * .095, z), () => g.turn([[.012, 0], [.011, .005], [0, .008]], sides(F, 16))); g.box([x1 + .011, -.048, 1.108], [x1 + .0145, .048, 1.150], {bevel: .0008});
  }
}
function still(g, F) {
  const n = v => sides(F, v), box = (a, b, bevel = .002) => g.box(a, b, {bevel: F.far ? 0 : bevel}), eye = (at, r, w, b) => g.at(at, () => g.turn([[b + .0004, -w], [r, -w], [r, w], [b + .0004, w]], n(20))); cabinet(g, F);
  // A frames: each cast in one, two legs that spread to the feet, bar, bow between the feet, head.
  for (const e of [1, -1]) {
    const X = e * .300, leg = s => F.far ? [[X, s * .262, FLOOR], [X, s * .105, .330], [X, s * .012, .700]] : range(0, 1, F.near ? 14 : 8).map(t => { const z = mix(FLOOR + .008, .720, t); return [X, s * (z < .330 ? mix(.262, .105, Math.sin((z - FLOOR) / (.330 - FLOOR) * Math.PI / 2) ** .9) : mix(.105, .012, (z - .330) / .39)), z]; }); g.mat(BLACK);
    // Each leg is a flat web between two raised edges, .034 over all, as the bright lines in H1730 show.
    for (const s of [1, -1]) { strap(g, leg(s), [1, 0, 0], F.far ? .026 : .012, F.far ? .034 : .026); if (!F.far) for (const o of [-.0145, .0145]) strap(g, leg(s).map(([x, y, z]) => [x, y + s * o, z]), [1, 0, 0], .028, .005); box([X - .020, s * .262 - .028, FLOOR], [X + .020, s * .262 + .028, FLOOR + .012]); nut(g, F, [X, s * .276, FLOOR + .012], [0, 0, 1], .009); }
    box([X - .013, -.108, .312], [X + .013, .108, .340], .002); if (!F.far) strap(g, range(-1, 1, 14).map(t => [X, .222 * t, .148 + .052 * (1 - t * t)]), [1, 0, 0], .026, .018); box([X - .015, -.018, .700], [X + .015, .018, PIV - .012]); eye(onX(X, 0, PIV), .024, .017, .0100);
    if (!F.far) { g.mat('store/brass-polished'); g.at(place(X, 0, PIV + .023), () => g.turn([[.004, 0], [.004, .008], [.008, .010], [.008, .020], [0, .022]], 12)); }
  }
  // Round footstep of the axle, with its bolts.
  g.mat(BLACK); g.turn([[.056, FLOOR], [.056, FLOOR + .008], [.050, FLOOR + .012], [.024, FLOOR + .016], [.022, FLOOR + .044], [.0128, FLOOR + .045]], n(30)); for (let i = 0; i < 3; i++) nut(g, F, [.042 * Math.cos(i * TAU / 3 + .4), .042 * Math.sin(i * TAU / 3 + .4), FLOOR + .010], [0, 0, 1], .007);
  // Bearings of the shafts, on two iron cheeks in the cabinet and under the platform.
  eye(onY(S[0], -.085, S[1]), .026, .018, .0100); eye(onY(S[0], -.250, S[1]), .026, .018, .0100); eye(place(S[0], 0, .33), .022, .022, .0095); eye(place(S[0], 0, .150), .020, .014, .0095); box([S[0] - .115, -.290, FLOOR], [S[0] - .055, .070, FLOOR + .016]);
  for (const y of [-.085, -.250]) { box([S[0] - .095, y - .016, FLOOR + .015], [S[0] - .062, y + .016, S[1] + .020]); box([S[0] - .064, y - .016, S[1] - .018], [S[0] - .022, y + .016, S[1] + .018]); } for (const z of [.33, .150]) box([S[0] - .095, -.075, z - .012], [S[0] - .018, .014, z + .012]);
  for (const x of [-.545, -.110]) { eye(onX(x, 0, LOW), .020, .016, .0085); for (const s of [1, -1]) box([x - .014, s > 0 ? .017 : -.030, LOW - .010], [x + .014, s > 0 ? .030 : -.017, FLOOR - .019]); }
  // Footstep and upper bush of the shifter.
  eye(place(SHIFT.x, SHIFT.y, FLOOR + .018), .020, .018, .0098); g.mat(BRIGHT); eye(place(SHIFT.x, SHIFT.y, CAB.top + .034), .021, .008, .0098);
}
// Motor behind the cabinet with net round it (a net is seen there in H1730; what it guards is not).
function behind(g, F) {
  const at = place(M[0], M[1], UP, 0, {scale: K}), turned = {...at, X: [-K, 0, 0], Y: [0, -K, 0]}; g.at(turned, () => F.far ? farMotor(g, F, {short: true}) : motor(g, F, {short: true})); g.mat(BLACK); g.box([M[0] - .22, M[1] - .175, 0], [M[0] + .22, M[1] + .27, UP], {bevel: F.far ? 0 : .003}); const cx = M[0] - .315 * K, cy = M[1] + .059 * K; g.mat(BRIGHT); bar(g, [cx, cy, 0], [cx, cy, UP + .003], .0074, sides(F, 12));
  const a = M[0] - .27, b = CAB.x0 - .010, y = CAB.y - .01, z = .640; net(g, F, [[a, -y, .03], [b, -y, .03], [b, -y, z], [a, -y, z]]); net(g, F, [[a, y, .03], [b, y, .03], [b, y, z], [a, y, z]]); net(g, F, [[a, -y, .03], [a, y, .03], [a, y, z], [a, -y, z]]); net(g, F, [[a, -y, z], [b, -y, z], [b, y, z], [a, y, z]]);
  g.mat(BLACK); for (const s of [1, -1]) for (const x of [a, b]) { bar(g, [x, s * y, .003], [x, s * y, .034], .0055, 5); if (!F.far) g.box([x - .014, s * y - .014, 0], [x + .014, s * y + .014, .005], {}); }
}
// The arch: hide over a wooden barrel, its ends rolled and nailed, hung on the cross pins.
function seat(g, F) {
  const n = v => sides(F, v), W = .287, N = F.far ? 8 : F.near ? 30 : 16, z0 = .430 - PIV, zc = .612 - PIV, out = d => [[W + d, z0], [W + d, mix(z0, zc, .5)], ...range(0, Math.PI, N).map(q => [(W + d) * Math.cos(q), zc + (W + d) * Math.sin(q)]), [-W - d, mix(z0, zc, .5)], [-W - d, z0]], us = F.far ? [-.235, .235] : [-.235, -.19, -.10, 0, .10, .19, .235], sag = u => -.012 * (1 - (u / .235) ** 2);
  const skin = (d, flip) => g.loft(us.map(u => out(d + (d > 0 ? sag(u) : 0)).map(([y, z]) => [u, y, z])), {flip}); g.mat(HIDE); skin(.002, false); g.mat(WOOD); skin(-.036, true); g.mat(HIDE);
  for (const s of [1, -1]) g.tube(out(-.017).map(([y, z]) => [s * .235, y, z]), .021, F.far ? 4 : F.near ? 12 : 8, {caps: true}); for (const i of [0, -1]) g.loft(us.map(u => [out(-.036).at(i), out(.002).at(i)].map(([y, z]) => [u, y, z])), {both: true});
  if (!F.far) { g.mat('store/brass-polished'); const P = out(-.030), Q = []; let c = 0; P.forEach((p, i) => { if (!i) return; const a = P[i - 1], L = Math.hypot(p[0] - a[0], p[1] - a[1]); for (; c < L; c += .024) Q.push([mix(a[0], p[0], c / L), mix(a[1], p[1], c / L)]); c -= L; }); for (const s of [1, -1]) for (const [y, z] of Q) g.at(onX(s * .2505, y, z), () => g.turn(s > 0 ? [[.0055, -.001], [0, .0042]] : [[0, -.0042], [.0055, .001]], F.near ? 7 : 5)); }
  // Iron under the ridge: a cross bar with two eyes for the pins, braces to the barrel, the lever.
  g.mat(BLACK); const crown = zc + W - .036; g.box([-.030, -.100, .044], [.030, .100, .058], {bevel: F.far ? 0 : .002}); for (const s of [1, -1]) { g.box([-.024, s * .062 - .006, -.020], [.024, s * .062 + .006, .045], {bevel: F.far ? 0 : .001}); bar(g, [0, s * .090, .052], [0, s * .172, zc + Math.sqrt((W - .036) ** 2 - .172 ** 2) + .004], .009, n(10)); } g.box([-.160, -.016, .057], [.160, .016, Math.min(.070, crown + .004)], {}); for (const x of [-.150, .150]) g.box([x - .012, -.120, .068], [x + .012, .120, zc + Math.sqrt((W - .036) ** 2 - .120 ** 2) + .003], {});
  // Lever: from a yoke round the ring down to its ball.
  for (const s of [1, -1]) slab(g, [[-.012, -.018], [.012, -.018], [.010, -.066], [-.010, -.066]], s * .062 - .005, s * .062 + .005); g.box([-.012, -.068, -.082], [.012, .068, -.064], {bevel: F.far ? 0 : .002}); g.mat(STEEL); g.turn([[0, -LONG - .0135], [.007, -LONG - .0116], [.0117, -LONG - .0068], [.0135, -LONG], [.0117, -LONG + .0068], [.0085, -LONG + .0110], [.0085, -LONG + .060], [.0115, -LONG + .080], [.0115, -.082], [0, -.081]], n(20));
}

export default {
  name: 'gym-circler', label: 'Machine with the curved seat, and its cabinet', evidence: 'H1730 (Titanic, 1912), print st0217, by its fitted camera; H1581, Olympic; Levertin, Dr. G. Zanders medico-mechanische Gymnastik, 1892, text of D 3; a machine of the same kind at Yessentuki', status: 'photograph',
  note: 'Seat with nails, A frame, black pivot under the ridge, footstep, platform, cabinet with bolts and plate, and the handle on top are seen. That it is D 3 follows from its seat, its middle lever and the text; the photographs do not name it. Hidden and inferred: shafts, bevels, motor behind the cabinet, its place, speed (46 rounds a minute). The lean of 7.5 degrees is read from the seat at rest. Zander’s shifter also reversed the machine with a second, crossed belt; only one belt and the loose pulley are built.',
  mount: 'floor', budget: 21000, wear: 1, material: WOOD, solid: true, options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 2.4, budget: 46000}, far: {with: {form: 'far'}, at: 12, budget: 5800}}, joints: {el: [M[0] - .315 * K, M[1] + .059 * K, 0]}, look: [-.3, 0, .6], works: drive,
  photos: [{file: 'harland-wolff/H1730.jpg', crop: [40, 510, 170, 740], note: 'Titanic, 1912', light: 'day'}],
  draw(g, p) {
    const F = FINE[p.with.form] ?? FINE.plain, n = v => sides(F, v), teeth = (part, link) => drive.teeth(g, part, {link, far: !F.near, points: 3, sides: !F.far, rim: .005}), hub = (r, a, b, k = .009) => g.turn([[k, a], [r, a], [r, b], [k, b]], n(18)); g.step = .4;
    const turned = {X: [-K, 0, 0], Y: [0, -K, 0], Z: [0, 0, K], o: [M[0], M[1], UP], flip: false}, C = [(M[1] - PUL.b) / K, (M[1] - PUL.a) / K];
    still(g, F); behind(g, F); p.move('motor', () => g.at(turned, () => armature(g, F, [...C, PUL.r])));
    p.move('belt', () => { g.mat(HIDE); belt(g, run(T / 2 + (F.near ? .0010 : F.far ? .006 : .0035), F.far ? 9 : F.near ? 20 : 12), FAST[0] + .003, FAST[1] - .003, T); });
    p.move('first', () => { g.mat(STEEL); turnY(g, ...S, [[0, -.282], [.0095, -.281], [.0095, -.014], [0, -.013]], n(14)); g.mat(BLACK); pulley(g, F, ...S, R, ...FAST, {bore: .0092, boss: .024}); g.mat(STEEL); teeth('first', 'one'); turnY(g, ...S, [[.0093, -.062], [.018, -.061], [.018, -.026], [.0093, -.025]], n(18)); });
    p.move('loose', () => { g.mat(BLACK); pulley(g, F, ...S, R, ...LOOSE, {bore: .0099, boss: .024}); });
    p.move('up', () => { g.mat(STEEL); g.at(place(S[0], 0, 0), () => { g.turn([[0, LOW + .016], [.009, LOW + .017], [.009, S[1] - .014], [0, S[1] - .013]], n(14)); hub(.018, S[1] - .062, S[1] - .026); hub(.016, LOW + .040, LOW + .078); }); teeth('up', 'one'); teeth('up', 'two'); });
    p.move('lay', () => { g.mat(STEEL); g.at(onX(0, 0, LOW), () => { g.turn([[0, S[0] - .012], [.0080, S[0] - .011], [.0080, -.018], [0, -.017]], n(14)); hub(.020, S[0] + .020, S[0] + .046, .0078); g.turn([[.019, S[0] + .0285], [.037, S[0] + .0285], [.037, S[0] + .0335], [.019, S[0] + .0335]], n(28)); hub(.014, -.072, -.034, .0078); }); teeth('lay', 'two'); teeth('lay', 'three'); });
    p.move('axle', () => {
      g.mat(STEEL); g.turn([[0, LOW + .012], [.0120, LOW + .013], [.0120, .164], [0, .165]], n(20)); g.turn([[.0118, LOW + .023], [.040, LOW + .023], [.040, LOW + .028], [.0118, LOW + .028]], n(28)); teeth('axle', 'three');
      // Cross bar with its divisions, the block that slides on it, cup for the ball, clamping screw.
      g.mat(BLACK); g.turn([[.0118, .1515], [.020, .152], [.020, .166], [0, .167]], n(20)); g.mat(BRIGHT); g.box([-.112, -.011, .164], [.030, .011, .173], {bevel: F.far ? 0 : .001}); if (F.near) { g.mat('store/ink-black'); for (let i = 0; i < 12; i++) g.box([-.0254 - i * .007, -.0113, .1695 - (i % 5 ? 0 : .002)], [-.025 - i * .007, -.0105, .1732], {}); }
      g.mat(STEEL); g.at(place(ARM, 0, 0), () => { g.box([-.014, -.0155, .160], [.014, .0155, .180], {bevel: F.far ? 0 : .001}); g.turn([[.0085, .179], [.0165, .181], [.019, .190], [.019, BALL + .005], [.0145, BALL + .006], [.0144, BALL - .004], [.010, BALL - .0125], [0, BALL - .0150]], n(22)); if (!F.far) { bar(g, [0, -.015, .170], [0, -.034, .170], .0040, 8); g.at(onY(0, -.034, .170), () => g.turn([[.010, -.004], [.010, .004], [0, .005]], n(12))); } });
    });
    p.move('ring', () => { g.mat(STEEL); for (const s of [1, -1]) bar(g, [s * .072, 0, PIV], [s * .326, 0, PIV], .0098, n(14)); g.mat(BLACK); const q = (x, y) => [[-x, -y], [x, -y], [x, y], [-x, y], [-x, -y]]; g.loft([[-.011, .076, .045], [.011, .076, .045]].map(([z, x, y]) => q(x, y).map(([a, b]) => [a, b, PIV + z])), {both: true, creaseCol: [1, 2, 3]}); g.loft([[-.011, .064, .034], [.011, .064, .034]].map(([z, x, y]) => q(x, y).map(([a, b]) => [a, b, PIV + z])), {both: true, creaseCol: [1, 2, 3]}); for (const z of [-.011, .011]) g.loft([[.064, .034], [.076, .045]].map(([x, y]) => q(x, y).map(([a, b]) => [a, b, PIV + z])), {both: true, creaseCol: [1, 2, 3]}); g.mat(STEEL); for (const s of [1, -1]) turnY(g, 0, PIV, s > 0 ? [[0, .030], [.0088, .031], [.0088, .078], [0, .079]] : [[0, -.079], [.0088, -.078], [.0088, -.031], [0, -.030]], n(14)); });
    p.move('seat', () => g.at(place(0, 0, PIV, 0, {tilt: REST}), () => seat(g, F)));
    p.move('shift', () => {
      const {x, y, fork, z} = SHIFT, h = upper(fork), za = h + .045; g.mat(BRIGHT); bar(g, [x, y, FLOOR + .006], [x, y, z - .010], .0092, n(12)); g.mat(BLACK); bar(g, [x, y, za], [fork, y, za], .0070, n(10)); g.at(place(x, y, za), () => hub(.017, -.013, .013)); bar(g, [fork, y + .006, za], [fork, FAST[0] - .018, za], .0062, n(10)); for (const v of [FAST[0] - .0095, FAST[1] + .0095]) bar(g, [fork, v, za], [fork, v, h - .024], .0052, n(8));
      // Above: a level bright arm, a ball grip that stands on it, a dark handle, a clamp at the rod.
      g.mat(BRIGHT); g.at(place(x, y, 0), () => g.turn([[.009, z - .062], [.017, z - .061], [.019, z - .040], [.017, z - .012], [.022, z - .010], [.022, z + .012], [.010, z + .018], [0, z + .020]], n(18))); g.tube([[x, y, z], [x - .004, y - .10, z + .006], [x - .006, y - .22, z + .004], [x - .006, y - .335, z]], .0085, n(12), {caps: true}); g.at(place(x - .006, y - .225, z), () => g.turn([[.014, -.010], [.014, .012], [.007, .018], [.006, .060], [.011, .066], [.012, .076], [.008, .086], [0, .089]], n(16))); g.mat(DARK); g.at(toward([x - .002, y - .030, z + .010], [.10, .25, 1]), () => g.turn([[0, 0], [.008, .001], [.010, .010], [.014, .042], [.012, .066], [0, .074]], n(16)));
    });
  },
};
