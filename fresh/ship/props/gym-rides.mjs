// The electric horse and the electric camel of the gymnasium, with the one motor between them.
//
// How the force goes: mains -> motor -> stepped pulley on its shaft -> a flat belt to each
// ride -> fast pulley -> short shaft in a pedestal -> fly wheel with a crank slot -> crank pin,
// set nearer or farther from the middle by a screw -> upright rod -> level lever, which swings
// on a bolt in the slotted column -> second rod behind the column -> saddle, hung on a bolt at
// the head of the column. So the rider goes up and down, and tips a little, once for every turn
// of the wheel. A handle on an upright rod shifts the belt to a loose pulley: that ride stands.
//
// This is Zander's F 2 (Levertin 1892, plate; Zander's list of 1894: about 180 movements a
// minute, "the force is regulated by a screw on the fly-wheel"). The same parts are to be seen
// in H1730 and st0295, and in a machine that survives at Yessentuki. Rossel, Schwarz & Co. of
// Wiesbaden built Zander's machines, and those "on the large Ocean Steamers".
//
// Axes: x forward, y inboard, z up; the origin on the deck under the shaft of the motor. Every
// ride has a frame of its own: u from its column towards the motor, v inboard, z up.
import {works} from '../works.mjs';
import {FINE, TAU, BLACK, BRIGHT, STEEL, NET, HIDE, DARK, GREY, ASH, range, mix, sides, onY, onX, toward, turnY, drum, bar, nut, link, slab, pin, pulley, course, belt, net, strap, place, add, sub, mul, unit} from './_gym.mjs';

// --- sizes, metres -------------------------------------------------------------
// Places by H1730 through its fitted camera, within 3 cm across and 10 cm in depth. K: middle of
// the wheel; F: the bolt the lever swings on; P: the bolt the saddle swings on.
export const MOTOR = {x: 2.44, y: 4.475, z: .265}, RPM = 720;
const V = {wheel: [.066, .106], slot: [.044, .066], foot: [.225, .315], fast: [.355, .403], loose: [.408, .456], shift: .322};
export const RIDES = {
  horse: {at: [3.91, 4.475], dir: -1, K: [.46, .385], R: .235, pulley: .195, step: .04725, F: [0, .620], reach: .455, tail: .105, L: .568, P: [0, .970], hang: .105, crank: .040, least: .012, most: .060, half: .335, grip: 1.345, fore: .345, plate: [-.285, .590, -.330, .352], guard: [.250, .740, .660], cast: 'horse'},
  camel: {at: [.97, 4.285], dir: 1, K: [.49, .410], R: .250, pulley: .205, step: .0319, F: [0, .650], reach: .485, tail: .165, L: .596, P: [0, .970], hang: .165, crank: .070, least: .025, most: .082, half: .368, grip: 1.430, fore: .270, plate: [-.500, .630, -.215, .440], guard: [.258, .960, .710], cast: 'camel'},
};
const T = .004, LEAD = .003, FORK = .47, SWING = Math.asin(.053 / FORK) * 180 / Math.PI; // belt, pitch of the crank screw, arm of the shifter and its way
// Middle radii of the belts: what sets the pace.
export const pace = k => RPM * (RIDES[k].step + T / 2) / (RIDES[k].pulley + T / 2);
const of = (S, [u, v, z]) => [S.at[0] - MOTOR.x + S.dir * u, S.at[1] - MOTOR.y + v, z];

// Where the pins stand at rest: the crank level, so that the saddle is level too.
function pins(S) {
  const crank = [S.K[0] + S.crank, S.K[1]], d = S.L - S.F[1], top = [Math.sqrt(S.reach ** 2 - d * d), S.L], back = [-S.tail * Math.cos(Math.atan2(d, top[0])), S.F[1] - S.tail * Math.sin(Math.atan2(d, top[0]))], lug = [-S.hang, S.P[1]];
  return {crank, top, back, lug};
}
// The upper run of the belt at a place u, where the fork takes hold of it.
const run = S => course([(MOTOR.x - S.at[0]) * S.dir, MOTOR.z], S.step + T / 2, S.K, S.pulley + T / 2, 20);
const upper = (S, u) => { const r = run(S), n = r.length; let best = -1; r.forEach((a, i) => { const b = r[(i + 1) % n]; if ((a[0] - u) * (b[0] - u) <= 0 && a[0] !== b[0]) best = Math.max(best, mix(a[1], b[1], (u - a[0]) / (b[0] - a[0]))); }); return best; };

const HANDLE = [.22, 1.28];
export const drive = works((() => {
  const parts = {motor: {turn: [0, 1, 0], at: [0, 0, MOTOR.z]}}, links = [], touch = [['frame', 'motor', 'the armature runs in the bearings of the two shields and of the outer stand', {at: [0, .02, MOTOR.z], r: .42}]];
  for (const [k, S] of Object.entries(RIDES)) {
    const c = p => of(S, p), Q = pins(S), p3 = ([u, z], v = 0) => c([u, v, z]), y = [0, 1, 0], out = [S.dir, 0, 0], n = s => k + s;
    Object.assign(parts, {
      [n('Shaft')]: {turn: y, at: p3(S.K)}, [n('Loose')]: {turn: y, at: p3(S.K)},
      [n('Screw')]: {turn: out, at: p3(S.K, .055), on: n('Shaft')}, [n('Block')]: {slide: out, on: n('Shaft'), zero: S.crank, limits: [S.least, S.most]},
      [n('Lever')]: {turn: y, at: p3(S.F)}, [n('Saddle')]: {turn: y, at: p3(S.P)},
      [n('Rod')]: {rod: [[n('Block'), p3(Q.crank)], [n('Lever'), p3(Q.top)]]}, [n('Lift')]: {rod: [[n('Lever'), p3(Q.back)], [n('Saddle'), p3(Q.lug)]]},
      [n('Shift')]: {turn: [0, 0, 1], at: c([HANDLE[0], V.shift, 0])}, [n('Belt')]: {slide: y},
    });
    const z = upper(S, HANDLE[0] + FORK);
    links.push(
      {name: n('OnFast'), belt: ['motor', n('Shaft')], radii: [S.step + T / 2, S.pulley + T / 2]}, {name: n('OnLoose'), belt: ['motor', n('Loose')], radii: [S.step + T / 2, S.pulley + T / 2]},
      {name: n('Throw'), screw: [n('Screw'), n('Block')], lead: LEAD}, {name: n('Crank'), rod: [n('Block'), n('Lever')], pins: [p3(Q.crank), p3(Q.top)]}, {name: n('Seat'), rod: [n('Lever'), n('Saddle')], pins: [p3(Q.back), p3(Q.lug)]},
      {name: n('Fork'), lever: [n('Shift'), n('Belt')], pin: c([HANDLE[0] + FORK, V.shift, z])});
    const t = (a, b, why, at, r, on) => touch.push([n(a), b === 'frame' ? b : n(b), why, {at, r, ...(on && {on: n(on)})}]);
    t('Shaft', 'frame', 'its bearing in the pedestal', p3(S.K, .27), .075); t('Loose', 'Shaft', 'the loose pulley runs on the shaft', p3(S.K, .43), .06); t('Screw', 'Shaft', 'the screw runs in the two lugs of the slot', p3([S.K[0] + .06, S.K[1]], .055), .10, 'Shaft'); t('Block', 'Shaft', 'the block slides in the slot of the crank', p3(Q.crank, .055), .055, 'Block'); t('Screw', 'Block', 'the screw goes through the block', p3(Q.crank, .055), .05, 'Block');
    t('Rod', 'Block', 'the crank pin in its brass', p3(Q.crank), .05, 'Block'); t('Rod', 'Lever', 'pin of the upper fork', p3(Q.top), .035, 'Lever'); t('Lever', 'frame', 'the bolt the lever swings on', p3(S.F), .032); t('Lever', 'Lift', 'pin of the lower fork', p3(Q.back), .032, 'Lever'); t('Lift', 'Saddle', 'pin under the saddle', p3(Q.lug), .032, 'Saddle'); t('Saddle', 'frame', 'the bolt the saddle swings on', p3(S.P), .034); t('Shift', 'frame', 'the rod stands in its socket', c([HANDLE[0], V.shift, .10]), .07);
  }
  const off = [['horseOnLoose', 'camelOnLoose'], ['horseOnLoose', 'camelOnFast'], ['horseOnFast', 'camelOnLoose']], turns = 730, secs = turns / RPM * 60, one = {part: 'motor', unit: 'turns', from: 0, to: turns, rest: 0, secs, mains: true}, idle = ['horseOnLoose', 'camelOnLoose', 'horseOnFast', 'camelOnFast'];
  const drives = {horse: {...one, without: off[1], set: {camelShift: SWING}, by: 'the motor; the belt of the camel on its loose pulley'}, camel: {...one, without: off[2], set: {horseShift: -SWING}, by: 'the motor; the belt of the horse on its loose pulley'}};
  for (const [k, S] of Object.entries(RIDES)) {
    drives[k + 'Stops'] = {part: k + 'Shift', unit: 'degrees', from: 0, to: S.dir * SWING, rest: 0, secs: 1, without: idle, by: 'the handle beside it, which shifts the belt'};
    drives[k + 'Force'] = {part: k + 'Screw', unit: 'turns', from: (S.crank - S.least) / LEAD, to: -(S.most - S.crank) / LEAD, rest: 0, secs: 20, without: idle, by: 'the screw on the fly wheel, when it stands'};
  }
  return {parts, links, touch, driver: {...one, without: off[0], by: 'the motor, both belts on their fast pulleys'}, drives, turns: Object.fromEntries(Object.keys(RIDES).map(k => [k + 'Shaft', [turns * pace(k) / RPM, .01]]))};
})());

// --- drawing ---------------------------------------------------------------------
const frameOf = S => ({X: [S.dir, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: of(S, [0, 0, 0]), flip: S.dir < 0});

function bed(g, F, S) {
  const [a, b, c, d] = S.plate, n = m => sides(F, m), K = S.K; g.mat(BLACK);
  // Ground plate, its edge stepped, with a bolt at each corner; the second plate under the column.
  g.box([a, c, 0], [b, d, .022], {bevel: .003}); g.box([a + .014, c + .014, .022], [b - .014, d - .014, .035], {bevel: .003});
  for (const x of [a + .045, b - .045]) for (const y of [c + .045, d - .045]) nut(g, F, [x, y, .035], [0, 0, 1], .013);
  g.box([-.125, -.125, .035], [.125, .125, .052], {bevel: .003}); g.box([-.092, -.092, .052], [.092, .092, .072], {bevel: .004}); for (const x of [-.108, .108]) for (const y of [-.108, .108]) nut(g, F, [x, y, .052], [0, 0, 1], .010);
  // Column: eight-sided foot, two bright rings, tube, slotted head piece with the bolt, thinner tube, fork.
  g.turn([[.076, .072], [.076, .112], [.066, .122]], 8, {crease: 20}); const [, zf] = S.F, t0 = zf - .085, t1 = zf + .085, zp = S.P[1];
  g.turn([[.066, .122], [.054, .130], [.054, .168], [.064, .172], [.064, .182], [.050, .186]], n(26)); g.mat(BRIGHT); g.turn([[.050, .186], [.056, .187], [.057, .193], [.056, .199], [.048, .200]], n(26)); g.turn([[.048, .212], [.053, .213], [.054, .218], [.053, .223], [.045, .224]], n(26)); g.mat(BLACK);
  g.turn([[.047, .199], [.047, .213]], n(26)); g.turn([[.045, .223], [.043, .30], [.042, t0 - .012], [.050, t0 - .006], [.050, t0], [0, t0]], n(26));
  for (let i = 0; i < 4; i++) { const q = (i + .5) * TAU / 4, p = [.061 * Math.cos(q), .061 * Math.sin(q)]; if (!F.far) { g.mat(BRIGHT); bar(g, [...p, .120], [...p, .172], .0045, 6); nut(g, F, [...p, .182], [0, 0, 1], .0085); g.mat(BLACK); } }
  for (const s of [1, -1]) { slab(g, [[-.046, t0 - .001], [.046, t0 - .001], [.052, t0 + .03], [.052, t1 - .03], [.040, t1 + .001], [-.040, t1 + .001], [-.052, t1 - .03], [-.052, t0 + .03]], ...(s > 0 ? [.0155, .046] : [-.046, -.0155])); g.at(onY(0, s * .046, zf), () => g.turn(s > 0 ? [[0, -.010], [.024, -.009], [.026, .001]] : [[.026, -.001], [.024, .009], [0, .010]], n(18))); }
  pin(g, F, S.F, -.058, .056, .010);
  g.turn([[0, t1], [.046, t1], [.046, t1 + .010], [.037, t1 + .016], [.0355, t1 + .05], [.0350, zp - .115], [.042, zp - .110], [.044, zp - .100], [.040, zp - .090]], n(24)); g.at(place(0, 0, 0), () => g.turn([[.040, zp - .090], [.036, zp - .078], [0, zp - .078]], n(24)));
  for (const s of [1, -1]) slab(g, [...range(0, Math.PI, F.far ? 3 : 8).map(q => [.024 * Math.cos(q), zp + .024 * Math.sin(q)]), [-.030, zp - .079], [.030, zp - .079]], ...(s > 0 ? [.0195, .0335] : [-.0335, -.0195])); pin(g, F, S.P, -.040, .038, .010);
  // Pedestal of the wheel shaft: sole with bolts, hollow web with ribs, bearing with cap, brass and cup.
  const [v0, v1] = V.foot, vm = (v0 + v1) / 2, web = [[.080, .062], [.062, .075], [.038, .115], [.028, .19], [.027, K[1] - .055], [.036, K[1] - .028]]; g.at(place(K[0], 0, 0), () => {
    g.box([-.115, v0 - .010, .035], [.115, v1 + .010, .052], {bevel: .003}); for (const s of [1, -1]) for (const y of [v0 + .014, v1 - .014]) nut(g, F, [s * .098, y, .052], [0, 0, 1], .011);
    slab(g, [[-.088, .051], [.088, .051], ...web, ...[...web].reverse().map(([x, z]) => [-x, z])], vm - .011, vm + .011); slab(g, [[-.020, .051], [.020, .051], [.012, .14], [.012, K[1] - .03], [-.012, K[1] - .03], [-.012, .14]], v0 + .006, v1 - .006);
    // Split bearing: lower half with lugs, cap held by two studs.
    const half = (z0, z1, a0, a1, m) => { g.mat(m); const r = .034; slab(g, [...range(a0, a1, F.far ? 3 : 10).map(q => [r * Math.cos(q), K[1] + r * Math.sin(q)]), [a1 > 4 ? r + .001 : -.050, z0], [a1 > 4 ? .050 : -.050, z1], [a1 > 4 ? .050 : .050, a1 > 4 ? z0 : z1], ].slice(0, F.far ? 4 : 11), v0, v1); };
    half(K[1] - .001, K[1] - .015, Math.PI, TAU, BLACK); half(K[1] + .001, K[1] + .015, 0, Math.PI, BLACK);
    for (const s of [1, -1]) { g.box([s > 0 ? .030 : -.056, v0 + .012, K[1] - .016], [s > 0 ? .056 : -.030, v1 - .012, K[1] - .001], {bevel: .002}); g.box([s > 0 ? .030 : -.056, v0 + .012, K[1] + .001], [s > 0 ? .056 : -.030, v1 - .012, K[1] + .015], {bevel: .002}); nut(g, F, [s * .046, vm, K[1] + .015], [0, 0, 1], .009); nut(g, F, [s * .046, vm, K[1] - .016], [0, 0, -1], .008); }
    g.mat('store/bronze-bearing'); for (const y of [v0, v1]) turnY(g, 0, K[1], y === v0 ? [[.0165, y - .004], [.024, y - .004], [.024, y + .002]] : [[.024, y - .002], [.024, y + .004], [.0165, y + .004]], n(18));
    if (!F.far) { g.mat('store/brass-polished'); g.at(place(0, vm, K[1] + .032), () => g.turn([[.006, 0], [.006, .012], [.013, .014], [.013, .034], [.011, .037], [.004, .039], [.004, .044], [0, .045]], n(16))); }
  });
  // Socket of the shifter, on the plate.
  g.mat(BLACK); g.at(place(HANDLE[0], V.shift, .035), () => { g.turn([[.030, 0], [.030, .008], [.018, .013], [.0165, .10], [.020, .102], [.020, .116], [.0135, .118]], n(18)); });
}

function guard(g, F, S) {
  // The net round the wheel. Its side to the rider is open for lever, shaft and pedestal and closed
  // only before the pulleys, down to half its height (H1730); towards the motor a lower tunnel
  // with a sloping top goes along both sides of the belt (st0295).
  const [a, b, z] = S.guard, y0 = -.13, y1 = .505, z0 = .048, x = (MOTOR.x - S.at[0]) * S.dir, e = x - .27, ty = .335, h = upper(S, e) + .035;
  net(g, F, [[a, y0, z0], [b, y0, z0], [b, y0, z], [a, y0, z]]); net(g, F, [[a, y1, z0], [b, y1, z0], [b, y1, z], [a, y1, z]]);
  net(g, F, [[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]]); net(g, F, [[b, y0, z0], [b, ty, z0], [b, ty, z], [b, y0, z]]); net(g, F, [[a, .345, .385], [a, y1, .385], [a, y1, z], [a, .345, z]]);
  for (const y of [ty, y1]) net(g, F, [[b, y, z0], [e, y, z0 + .06], [e, y, h], [b, y, z - .01]], {open: [3]}); net(g, F, [[b, ty, z - .01], [e, ty, h], [e, y1, h], [b, y1, z - .01]], {open: [0, 2]});
  // Feet: where a corner stands on the plate it is bolted to it, else on the deck.
  g.mat(BLACK); for (const u of [a, b]) for (const y of [y0, y1]) { const on = u < S.plate[1] - .02 && y > S.plate[2] + .02 && y < S.plate[3] - .02, f = on ? .035 : .002; bar(g, [u, y, f + .004], [u, y, z0 + .004], .0055, F.far ? 4 : 6); if (!F.far) { g.box([u - .014, y - .014, f], [u + .014, y + .014, f + .005], {}); nut(g, F, [u + .001, y + .009, f + .005], [0, 0, 1], .005); } }
}

function shaft(g, F, S) {
  const [x, z] = S.K, n = m => sides(F, m), [w0, w1] = V.wheel, R = S.R;
  g.mat(STEEL); turnY(g, x, z, [[0, w0 - .004], [.0165, w0 - .003], [.0165, V.foot[0] - .004], [.0165, V.foot[1] + .004], [.014, V.foot[1] + .005], [.014, V.loose[1] + .014], [.012, V.loose[1] + .016], [0, V.loose[1] + .017]], n(18));
  for (const [y0, y1] of [[V.foot[0] - .022, V.foot[0] - .006], [V.foot[1] + .006, V.foot[1] + .022], [V.loose[1] + .003, V.loose[1] + .012]]) turnY(g, x, z, [[.013, y0], [.025, y0], [.026, y0 + .002], [.026, y1 - .002], [.025, y1], [.013, y1]], n(18));
  g.mat(BLACK); pulley(g, F, x, z, S.pulley, ...V.fast);
  // Fly wheel. Rim with a bright edge, boss, one curved arm above and the weight below: here
  // towards the column, for the crank stands level towards the motor.
  const m = (w0 + w1) / 2, t = .030; g.mat(BLACK); turnY(g, x, z, [[R - t, w0 + .004], [R - .004, w0], [R, w0 + .004], [R, w1 - .004], [R - .004, w1], [R - t, w1 - .004], [R - t, w0 + .004]], n(64)); turnY(g, x, z, [[.016, w0 - .002], [.040, w0 - .002], [.042, w0 + .002], [.042, w1 + .010], [.036, w1 + .014], [.016, w1 + .014]], n(22));
  if (!F.far) { g.mat(BRIGHT); turnY(g, x, z, [[R - .012, w0 + .0012], [R - .005, w0 - .0006], [R - .0015, w0 + .0014]], n(64)); g.mat(BLACK); }
  const A = 2.02, wave = range(-1, 1, F.far ? 4 : 16).map(q => { const a = Math.PI - q * 1.30; return [x + (R - t + .002) * Math.cos(a), z + (R - t + .002) * Math.sin(a)]; }), inner = range(1, -1, F.far ? 2 : 14).map(q => [x - .030 - .028 * Math.cos(q * Math.PI * 1.5) * (Math.abs(q) > .3 ? 1 : .6), z - q * (R - t) * .93]).slice(1, -1); void A;
  slab(g, [...wave, ...inner.reverse()], m - .013, m + .013);
  for (const s of [1, -1]) g.tube(range(0, 1, F.far ? 2 : 7).map(q => { const r = mix(.036, R - t + .004, q), a = s * (.95 + .42 * Math.sin(q * Math.PI * .9)); return [x + r * Math.cos(a), m, z + r * Math.sin(a)]; }), q => mix(.013, .010, q), F.far ? 4 : 7);
  // Crank: a slotted bar bolted to the boss, with a lug at each end for the screw.
  const [s0, s1] = V.slot, u0 = -.040, u1 = S.most + .040; g.mat(BRIGHT); for (const q of [1, -1]) g.box([x + u0, s0 + .001, z + (q > 0 ? .013 : -.027)], [x + u1, s1, z + (q > 0 ? .027 : -.013)], {bevel: .0015}); for (const [a, b] of [[u0 - .012, u0 + .006], [u1 - .006, u1 + .012]]) g.box([x + a, s0 - .010, z - .027], [x + b, s1 + .001, z + .027], {bevel: .0015});
  for (const q of [1, -1]) for (const u of [-.026, .026]) nut(g, F, [x + u, s0 + .001, z + q * .020], [0, -1, 0], .0065);
}
function screw(g, F, S) {
  const [x, z] = S.K, v = .055, u0 = -.052, u1 = S.most + .052, n = F.near ? 8 : sides(F, 12), len = u1 - u0; g.mat(STEEL);
  // Thread of 3 mm pitch: cut in the near form, a plain rod farther off.
  const prof = F.near ? range(0, Math.floor(len / LEAD) * 2, Math.floor(len / LEAD) * 2).map(i => [i % 2 ? .0068 : .0054, i * LEAD / 2]) : [[.0062, 0], [.0062, len]]; g.at(onX(x + u0, v, z), () => g.turn([[0, -.001], ...prof, [0, len + .0005]], n, {crease: 90}));
  g.at(onX(x + u1, v, z), () => { g.turn([[.006, 0], [.011, .001], [.011, .010], [.006, .012], [.006, .016], [0, .017]], sides(F, 16)); }); if (!F.far) bar(g, [x + u1 + .006, v, z - .026], [x + u1 + .006, v, z + .026], .0038, 7);
}
function block(g, F, S) {
  const [x, z] = [S.K[0] + S.crank, S.K[1]]; g.mat('store/bronze-bearing'); g.box([x - .017, V.slot[0] + .002, z - .0125], [x + .017, V.slot[1] - .002, z + .0125], {bevel: .001}); g.mat(STEEL); g.box([x - .020, V.slot[0] - .009, z - .024], [x + .020, V.slot[0], z + .024], {bevel: .0015});
  turnY(g, x, z, [[0, -.024], [.016, -.023], [.017, -.016], [.0115, -.015], [.0115, .017], [.017, .018], [.017, V.slot[0] - .008]], sides(F, 20)); nut(g, F, [x, -.023, z], [0, -1, 0], .009, STEEL);
}
function rod(g, F, S) {
  const {crank: [a, b], top: [c, d]} = pins(S), n = sides(F, 22); g.mat(BRIGHT); const e = [c - a, d - b], L = Math.hypot(...e), k = [e[0] / L, e[1] / L];
  // Flat rod; its foot a split brass in a strap with two bolts, its head a plain eye with an oil hole.
  link(g, F, [a, b], [c, d], {w: .028, eye: .029, eye2: .021, y0: -.0105, y1: .0105}); g.mat('store/bronze-bearing'); for (const s of [1, -1]) turnY(g, a, b, s > 0 ? [[.0118, .0135], [.020, .0135], [.020, .010]].reverse() : [[.0118, -.0135], [.020, -.0135], [.020, -.010]], n);
  g.mat(STEEL); if (!F.far) for (const s of [1, -1]) { const o = [a - k[1] * s * .0235, b + k[0] * s * .0235]; bar(g, [o[0] - k[0] * .018, 0, o[1] - k[1] * .018], [o[0] + k[0] * .024, 0, o[1] + k[1] * .024], .0042, 6); nut(g, F, [o[0] + k[0] * .022, 0, o[1] + k[1] * .022], [k[0], 0, k[1]], .0075); }
}
function lever(g, F, S) {
  const {top, back} = pins(S), t = .0125, mid = [mix(S.F[0], top[0], .90), mix(S.F[1], top[1], .90)]; g.mat(BLACK);
  // One flat bar through the slot of the column, deepest at its bolt; the end over the crank forked.
  const d = Math.atan2(top[1] - S.F[1], top[0]), n = [-Math.sin(d), Math.cos(d)], at = (u, h) => [u * Math.cos(d) + n[0] * h, S.F[1] + u * Math.sin(d) + n[1] * h], N = F.far ? 3 : 9, cap = (u, r, a, b) => range(a, b, N).map(q => at(u + r * Math.cos(q), r * Math.sin(q))), R = S.reach;
  slab(g, [...cap(-S.tail, .020, Math.PI / 2, Math.PI * 1.5), at(-.03, -.028), at(.03, -.028), at(R - .070, -.0165), at(R - .040, -.0165), at(R - .040, .0165), at(R - .070, .0165), at(.03, .028), at(-.03, .028)], -t, t); void mid;
  for (const s of [1, -1]) slab(g, [at(R - .075, -.0165), ...cap(R, .019, -Math.PI / 2, Math.PI / 2), at(R - .075, .0165)], ...(s > 0 ? [t - .0004, t + .010] : [-t - .010, -t + .0004])); pin(g, F, top, -t - .011, t + .011, .0075);
}
function lift(g, F, S) {
  const {back, lug} = pins(S), [x0, z0] = back, [x1, z1] = lug, t = .0135, n = sides(F, 14); g.mat(STEEL); const d = unit([x1 - x0, 0, z1 - z0]), at = s => [x0 + d[0] * s, 0, z0 + d[2] * s], L = Math.hypot(x1 - x0, z1 - z0);
  bar(g, at(.052), at(L - .052), .0105, n); g.mat(BLACK);
  for (const [o, s] of [[0, 1], [L, -1]]) { g.box([at(o)[0] - .014, -t - .010, at(o + s * .034)[2] - .008], [at(o)[0] + .014, t + .010, at(o + s * .046)[2] + .008], {bevel: .002}); for (const e of [1, -1]) slab(g, [...range(0, Math.PI, F.far ? 3 : 8).map(q => [at(o)[0] + .016 * Math.cos(q), at(o)[2] - s * .016 * Math.sin(q)]), [at(o)[0] - .014, at(o + s * .036)[2]], [at(o)[0] + .014, at(o + s * .036)[2]]], ...(e > 0 ? [t, t + .009] : [-t - .009, -t])); pin(g, F, [at(o)[0], at(o)[2]], -t - .010, t + .010, .0075); }
  // Lock nuts: the length of this rod sets the saddle level.
  if (!F.far) for (const s of [.062, L - .062]) { g.mat(BRIGHT); g.at(toward(at(s), d), () => g.turn([[.010, -.005], [.017, -.005], [.017, .005], [.010, .005]], 6, {crease: 20})); }
}

// The body is a barrel open below and at both ends: ribs of ash under sheet, bound at the ends with
// a roll of leather. Half its outline, from the ridge down.
const section = S => { const k = S.half / .335; return [[0, 1.108], [.055, 1.105], [.115, 1.088], [.18, 1.046], [.235, .982], [.282, .895], [.317, .80], [.335, .705], [.331, .640], [.316, .580], [.292, .530], [.262, .495]].map(([y, z]) => [y * k, z]); };
function saddle(g, F, S) {
  const half = section(S), fine = pts => { if (F.far) return pts.filter((_, i) => i % 3 === 0); const m = F.near ? 2 : 1; return pts.flatMap((p, i) => { if (i === pts.length - 1) return [p]; const [a, b, c, d] = [pts[Math.max(0, i - 1)], p, pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]], first = i === 0 ? [-c[0], c[1]] : a; return range(0, 1, m).slice(0, m).map(t => [0, 1].map(k => b[k] + .5 * t * (c[k] - first[k] + t * (2 * first[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - first[k]))))); }); };
  const right = fine(half), ring = [...right.slice(1).reverse().map(([y, z]) => [-y, z]), ...right], N = ring.length, nrm = ring.map((_, i) => { const a = ring[Math.max(0, i - 1)], b = ring[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), off = d => ring.map(([y, z], i) => [y + nrm[i][0] * d, z + nrm[i][1] * d]);
  const u0 = -.292, u1 = .118, us = F.far ? [u0, u1] : range(u0, u1, 4), k = S.half / .335;
  const tall = v => { const y = Math.abs(v); for (let i = 1; i < right.length; i++) if (right[i][0] >= y) return mix(right[i - 1][1], right[i][1], (y - right[i - 1][0]) / (right[i][0] - right[i - 1][0])); return right.at(-1)[1]; };
  g.mat(DARK); g.loft(us.map(u => off(.004).map(([y, z]) => [u, y, z])), {flip: true}); g.mat(HIDE); g.loft(us.map(u => off(-.008).map(([y, z]) => [u, y, z])));
  // Both ends are closed under the ridge by a black board (H1730: the dark field over the column).
  g.mat(BLACK); for (const [a, b] of [[u0 + .004, u0 + .012], [u1 - .012, u1 - .004]]) { const Q = off(-.008).filter(([, z]) => z > .985), bow = range(1, -1, F.far ? 2 : 8).slice(1, -1).map(t => [t * .13 * k, .985 + .028 * (1 - t * t)]), R = [...Q, ...bow]; g.fill(R, ([y, z]) => [b, y, z], {step: 9}); g.fill(R, ([y, z]) => [a, y, z], {step: 9, flip: true}); g.loft([a, b].map(u => [Q.at(-1), ...bow, Q[0]].map(([y, z]) => [u, y, z])), {both: true}); }
  g.mat(DARK); for (const u of [u0, u1]) g.tube(off(-.002).map(([y, z]) => [u, y, z]), u < 0 ? .015 : .012, F.far ? 4 : F.near ? 9 : 6, {caps: true}); for (const s of [0, N - 1]) g.tube(us.map(u => [u, off(-.002)[s][0], off(-.002)[s][1]]), .009, F.far ? 4 : 6, {caps: true});
  if (F.near) { g.mat('store/brass-polished'); for (const u of [u0 + .024, u1 - .022]) for (let i = 1; i < N; i++) { const a = off(.004), y = (a[i][0] + a[i - 1][0]) / 2, z = (a[i][1] + a[i - 1][1]) / 2; g.at(toward([u, y, z], [0, nrm[i][0], nrm[i][1]]), () => g.turn([[.0045, -.001], [0, .0028]], 6)); } }
  // Ties across the open rear: a flat strap below and a wire above it (st0218, H1730).
  const at = d => { const r = right; for (let i = 1; i < r.length; i++) if (r[i][1] <= d) return r[i][0]; return r.at(-1)[0]; }; g.mat(BLACK); const low = right.at(-1)[1] + .020; bar(g, [u0 + .012, -at(low), low], [u0 + .012, at(low), low], .0065, F.far ? 4 : 8); if (!F.far) bar(g, [u0 + .012, -at(.735), .735], [u0 + .012, at(.735), .735], .0025, 5);
  // The iron frame under the ridge: beam, two cross pieces screwed to the ribs, the two lugs.
  const zp = S.P[1]; g.mat(BLACK); g.box([-.272, -.019, zp + .042], [.245, .019, zp + .076], {bevel: .003}); for (const u of [-.235, .075]) { g.box([u - .016, -.105 * k, zp + .074], [u + .016, .105 * k, zp + .088], {bevel: .002}); for (const s of [1, -1]) { bar(g, [u, s * .098 * k, zp + .080], [u, s * .150 * k, tall(.150 * k) - .008], .010, F.far ? 4 : 7); nut(g, F, [u, s * .078 * k, zp + .074], [0, 0, -1], .009); } }
  for (const u of [0, -S.hang]) slab(g, [...range(Math.PI, TAU, F.far ? 3 : 8).map(q => [u + .021 * Math.cos(q), zp + .021 * Math.sin(q)]), [u + .028, zp + .043], [u - .028, zp + .043]], u ? -.0125 : -.0185, u ? .0125 : .0185);
  // Neck: a flat bar in an S, dark leather with bright edges, bolted to the front of the beam.
  const h = S.grip - 1.345, f = S.fore, z0 = zp + .010, P = [[f - .110, z0 + .048], [f - .080, z0 - .006], [f - .030, z0 - .036], [f + .006, z0 - .010], [f + .016, z0 + .070 + h * .2], [f + .008, z0 + .170 + h * .5], [f - .008, z0 + .262 + h * .8], [f - .014, S.grip - .010]], path = F.far ? P.filter((_, i) => i % 2 === 1 || i === 0) : range(0, P.length - 1, F.near ? 28 : 14).map(t => { const i = Math.min(P.length - 2, Math.floor(t)), q = t - i, [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; return [0, 1].map(k => b[k] + .5 * q * (c[k] - a[k] + q * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + q * (3 * (b[k] - c[k]) + d[k] - a[k])))); });
  g.mat(DARK); strap(g, path.map(([x, z]) => [x, 0, z]), [0, 1, 0], .040, .017); if (!F.far) { g.mat(BRIGHT); for (const s of [1, -1]) g.tube(path.map(([x, z]) => [x, s * .0205, z]), .0024, F.near ? 5 : 4); } nut(g, F, [f - .105, .019, z0 + .049], [0, 1, 0], .010);
  // Grip: level, rounded at its fore end, both hands on it; from it a loop of strap on each side.
  g.mat(HIDE); g.at(onX(f - .075, 0, S.grip), () => g.turn([[0, -.004], [.012, 0], [.015, .02], [.013, .05], [.015, .075], [.021, .10], [.022, .115], [.016, .130], [0, .136]], sides(F, 16)));
  if (!F.far) for (const s of [1, -1]) strap(g, range(0, 1, F.near ? 12 : 7).map(t => [f - .012, s * (.012 + .034 * Math.sin(t * Math.PI) ** .8), S.grip - .004 - .19 * t]), [1, 0, 0], .012, .003);
  // Seat, of one piece from the pommel to the roll at the rear.
  const M = F.far ? 3 : F.near ? 14 : 8, W = F.far ? 4 : F.near ? 14 : 8, seat = q => { const u = mix(.098, -.300, q), w = mix(.060, .165, q ** .8) * k, z = 1.146 + .062 * Math.max(0, 1 - q / .30) ** 2 + .098 * Math.max(0, (q - .50) / .50) ** 1.8; return {u, w, z}; };
  g.mat(HIDE); const rows = range(0, 1, M).map(q => { const {u, w, z} = seat(q), e = q > .97 ? -.008 : 0; return range(-1, 1, W).map(t => { const y = w * t, edge = tall(w) + .010, crown = 1 - Math.abs(t) ** 2.6; return [u + e, y, mix(Math.max(edge, tall(y) + .010), z, crown)]; }); }), low1 = rows.map(r => r.map(([u, y]) => [u, y, tall(y) + .005]));
  g.loft(rows); g.loft([low1[0], rows[0]]); g.loft([rows.at(-1), low1.at(-1)]); g.tube(rows.at(-1).map(p => [p[0] - .002, p[1], p[2] - .006]), .009, F.far ? 4 : 7, {caps: true}); g.tube(rows[0].map(p => [p[0], p[1], p[2] - .004]), .007, F.far ? 4 : 6, {caps: true});
  // Flaps: two leaves one over the other on each side, the upper one narrow, over the stirrup leather.
  const wing = (s, a, b, y0, z1, d, m) => { g.mat(m); const Q = off(d), idx = range(0, N - 1, N - 1).filter(i => s * ring[i][0] >= y0 && ring[i][1] >= z1), rr = (s > 0 ? idx : [...idx].reverse()).map(i => Q[i]), L = rr.length - 1; if (L < 1) return; const wide = i => { const t = i / L; return t > .8 ? Math.sqrt(Math.max(0, 1 - ((t - .8) / .22) ** 2)) : 1; }, c = (a + b) / 2, h2 = (b - a) / 2, C = F.far ? 1 : 4, rowsOf = e => rr.map(([y, z], i) => range(-1, 1, C).map(t => [c + h2 * t * wide(i), y + s * e * .8, z + e * .6])); const o = rowsOf(.004), n = rowsOf(0); g.loft(o, {flip: s < 0}); g.loft(n, {flip: s > 0}); for (const j of [0, C]) g.loft([n.map(r => r[j]), o.map(r => r[j])], {flip: (j > 0) === (s > 0), both: true}); g.loft([n.at(-1), o.at(-1)], {both: true}); };
  for (const s of [1, -1]) { wing(s, -.175, .105, .10 * k, .74, .010, HIDE); wing(s, -.120, .060, .10 * k, .86, .019, DARK); }
  // Under the rear roll of the horse two pale pads, seen in H1730 and st0218 (not on the camel).
  if (S.cast === 'horse') { g.mat('store/linen-white'); for (const s of [1, -1]) g.tube(range(0, 1, F.far ? 2 : F.near ? 10 : 6).map(t => { const y = mix(.045, .235, t); return [u0 + .004, s * y, tall(y) + .012 - .006 * t]; }), t => .010 + .026 * Math.sin(Math.PI * Math.min(.98, .06 + t * .9)) ** .6, F.far ? 5 : F.near ? 12 : 8, {caps: true}); }
  // Stirrup leathers with their buckles, and the irons.
  for (const s of [1, -1]) {
    const Q = off(.026), way = range(0, N - 1, N - 1).filter(i => s * ring[i][0] > .13 * k && ring[i][1] > .72).map(i => Q[i]), rr = s > 0 ? way : [...way].reverse(), y = s * (S.half + .030), drop = [...(F.far ? [rr[0], rr.at(-1)] : rr).map(([a, z]) => [-.030, a, z]), [-.030, y, .66], [-.030, y, .505]]; g.mat(DARK); strap(g, drop, [1, 0, 0], .024, .004);
    if (!F.far) { g.mat(BRIGHT); g.at(place(-.030, y + s * .004, .80), () => { for (const [a, b] of [[[-.016, 0, -.014], [.016, 0, -.014]], [[.016, 0, -.014], [.016, 0, .014]], [[.016, 0, .014], [-.016, 0, .014]], [[-.016, 0, .014], [-.016, 0, -.014]]]) bar(g, a, b, .0022, 5); }); }
    // An iron hangs across the leather, open to the side: an arch and a flat tread.
    g.mat(BRIGHT); g.tube(range(0, 1, F.far ? 4 : F.near ? 18 : 10).map(t => { const q = -.25 * Math.PI + t * 1.5 * Math.PI, c = Math.cos(q), n = Math.sin(q); return [-.030 + .056 * c * (n < 0 ? 1.12 : 1), y, .448 + (n < 0 ? .052 : .056) * n]; }), .0048, F.far ? 4 : F.near ? 8 : 6, {caps: true}); g.box([-.078, y - .018, .400], [.018, y + .018, .409], {bevel: .002}); if (!F.far) g.tube(range(0, 1, 8).map(t => [-.030 + .013 * Math.cos(t * TAU), y, .507 + .009 * Math.sin(t * TAU)]), .0035, 5);
  }
}
function shift(g, F, S) {
  // Upright rod in its socket with a handle on top, and the level arm whose fork takes the belt.
  const [u, z1] = HANDLE, v = V.shift, z = upper(S, u + FORK), za = Math.max(z + .040, S.K[1] + S.pulley + .022), n = sides(F, 12), m = (V.fast[0] + V.fast[1]) / 2; g.mat(BLACK);
  g.tube([[u, v, .050], [u, v, .30], [u, v, .80], [u, v, 1.06], [u + .006, v, z1 - .13]], .0115, n, {caps: true}); g.at(place(u, v, .1535), () => g.turn([[.011, 0], [.020, 0], [.020, .010], [.011, .011]], n));
  g.mat(DARK); g.at({...place(u + .006, v, z1 - .135)}, () => g.turn([[.011, 0], [.015, .004], [.017, .04], [.016, .09], [.019, .118], [.016, .132], [0, .137]], sides(F, 16)));
  g.mat(BRIGHT); g.at(place(u, v, za), () => g.turn([[.0112, -.016], [.021, -.015], [.021, .015], [.0112, .016]], n)); bar(g, [u + .016, v, za], [u + FORK, v, za], .0075, n); bar(g, [u + FORK, v - .008, za], [u + FORK, V.fast[1] + .016, za], .0065, n);
  for (const y of [V.fast[0] - .0085, V.fast[1] + .0085]) { bar(g, [u + FORK, y, za + .002], [u + FORK, y, z - .030], .0055, n); } void m;
}

// The motor is drawn in a measure of its own across the ship, in which its place is 4.620.
const DRAWN = 4.62;
// `short`: with one pulley close to its shield and no outer stand, as at the smaller machines.
export function motor(g, F, {short = false} = {}) {
  const Z = MOTOR.z, n = m => sides(F, m), y = v => v - DRAWN, box =(a, b, o) => g.box(a, b, o); g.mat(BLACK);
  // Bed: a plate on the deck, two rails on it, on which the motor is drawn back to tighten the belts.
  const far = short ? 4.80 : 5.00; box([-.285, y(4.265), 0], [.285, y(far), .024], {bevel: .003}); box([-.262, y(4.288), .024], [.262, y(far - .023), .034], {bevel: .003}); for (const x of [-.255, .255]) for (const v of short ? [4.30, 4.765] : [4.30, 4.63, 4.965]) nut(g, F, [x * .97, y(v), .034], [0, 0, 1], .012);
  g.mat(GREY); const ring = (prof, m = 56) => turnY(g, 0, Z, prof.map(([r, v]) => [r, y(v)]), n(m));
  // Yoke with two bands, shield at the inner end, and the drum of the brushes at the outer end.
  ring([[.150, 4.500], [.222, 4.502], [.229, 4.508], [.229, 4.524], [.220, 4.532], [.218, 4.545], [.218, 4.655], [.220, 4.668], [.229, 4.676], [.229, 4.690], [.222, 4.698]]); ring([[.222, 4.698], [.205, 4.712], [.150, 4.732], [.080, 4.742], [.070, 4.748], [.056, 4.752], [.052, 4.772], [.020, 4.774]]);
  ring([[.193, 4.462], [.193, 4.501]]); ring([[.176, 4.462], [.193, 4.462]]); ring([[.176, 4.501], [.176, 4.462]].reverse()); ring([[.022, 4.292], [.050, 4.293], [.054, 4.300], [.054, 4.316], [.170, 4.322], [.186, 4.328], [.193, 4.338], [.193, 4.368]]); ring([[.193, 4.368], [.176, 4.368], [.176, 4.336], [.054, 4.330]].reverse());
  // Between them six bars; the lower half closed with pierced sheet, the upper open to the brushes.
  for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + .0, a = .16; const P = range(q - a, q + a, F.far ? 1 : 3); g.loft([4.366, 4.464].map(v => P.map(t => [.193 * Math.cos(t), y(v), Z + .193 * Math.sin(t)])), {both: true}); g.loft([4.366, 4.464].map(v => P.map(t => [.176 * Math.cos(t), y(v), Z + .176 * Math.sin(t)])), {both: true}); for (const t of [P[0], P.at(-1)]) g.loft([4.366, 4.464].map(v => [.176, .193].map(r => [r * Math.cos(t), y(v), Z + r * Math.sin(t)])), {both: true}); }
  g.mat(BLACK); const holes = F.near ? 1 : 0, low = [Math.PI + .02, TAU - .02]; if (!holes) g.loft([4.367, 4.463].map(v => range(...low, F.far ? 6 : 18).map(t => [.184 * Math.cos(t), y(v), Z + .184 * Math.sin(t)])), {both: true});
  else for (let i = 0; i < 34; i++) for (let j = 0; j < 6; j++) { const a = mix(low[0], low[1], i / 34), b = mix(low[0], low[1], (i + 1) / 34), c = mix(4.367, 4.463, j / 6), d = mix(4.367, 4.463, (j + 1) / 6), w = .30, P = (s, t) => { const q = mix(a, b, s); return [.184 * Math.cos(q), y(mix(c, d, t)), Z + .184 * Math.sin(q)]; }, o = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], q = [[w, w], [1 - w, w], [1 - w, 1 - w], [w, 1 - w], [w, w]]; g.loft([o.map(p => P(...p)), q.map(p => P(...p))], {both: true, creaseCol: [1, 2, 3]}); }
  // Brush gear: rocker ring, four holders with carbons on the commutator, their cables.
  g.mat(BLACK); ring([[.108, 4.368], [.120, 4.368], [.120, 4.380], [.108, 4.380], [.108, 4.368]], 32); for (let i = 0; i < 4; i++) { const q = (i + .5) * TAU / 4; g.at({X: [Math.cos(q), 0, Math.sin(q)], Y: [0, 1, 0], Z: [-Math.sin(q), 0, Math.cos(q)], o: [0, 0, Z], flip: false}, () => { g.mat('store/brass-polished'); box([.090, y(4.374), -.014], [.116, y(4.445), .014], {bevel: .001}); g.mat(BLACK); box([.0745, y(4.386), -.0085], [.094, y(4.440), .0085], {}); if (!F.far) { g.tube([[.112, y(4.436), 0], [.140, y(4.446), .010], [.150, y(4.462), .018], [.146, y(4.500), .022]], .0035, 5); } }); }
  // Feet, cast with the yoke, on the rails; the tightening screw; lifting eye; name plate.
  g.mat(GREY); for (const s of [1, -1]) { slab(g, [[s * .100, .060], [s * .232, .060], [s * .232, .078], [s * .205, .120], [s * .186, Z - .112], [s * .100, Z - .190]], y(4.535), y(4.560)); slab(g, [[s * .100, .060], [s * .232, .060], [s * .232, .078], [s * .205, .120], [s * .186, Z - .112], [s * .100, Z - .190]], y(4.640), y(4.665)); box([s > 0 ? .095 : -.245, y(4.515), .058], [s > 0 ? .245 : -.095, y(4.685), .074], {bevel: .003}); g.mat(BLACK); box([s > 0 ? .070 : -.258, y(4.525), .034], [s > 0 ? .258 : -.070, y(4.675), .058], {bevel: .002}); g.mat(GREY); for (const v of [4.545, 4.655]) nut(g, F, [s * .222, y(v), .074], [0, 0, 1], .012); }
  g.at(place(0, y(4.60), Z + .2165), () => g.turn([[.024, 0], [.022, .008], [.012, .012], [.010, .022]], n(16))); g.tube(range(0, 1, F.far ? 6 : F.near ? 20 : 12).map(t => [.022 * Math.sin(t * TAU), y(4.60), Z + .2165 + .043 - .022 * Math.cos(t * TAU)]), .0065, F.far ? 4 : F.near ? 9 : 6);
  if (!F.far) { g.mat('store/brass-polished'); g.at({X: [0, 1, 0], Y: [-.42, 0, .9075], Z: [.9075, 0, .42], o: [.1965, y(4.60), Z + .098], flip: false}, () => box([-.036, -.022, -.002], [.036, .022, .003], {bevel: .0008})); for (const v of [4.303, 4.760]) g.at(place(0, y(v), Z + .050), () => g.turn([[.006, 0], [.006, .010], [.012, .012], [.012, .030], [.010, .033], [0, .034]], n(14))); }
  // Current: a pipe up from the deck at the forward side (H1730, H1581, st0295) into the box of terminals.
  g.mat(GREY); box([.205, y(4.522), Z - .062], [.268, y(4.600), Z + .032], {bevel: .004}); box([.268, y(4.518), Z - .066], [.274, y(4.604), Z + .036], {bevel: .002}); for (const v of [4.530, 4.592]) nut(g, F, [.274, y(v), Z - .015], [1, 0, 0], .006); g.mat(BRIGHT); g.tube([[.315, y(4.561), .002], [.315, y(4.561), .12], [.315, y(4.561), Z - .055], [.312, y(4.561), Z - .030], [.302, y(4.561), Z - .018], [.274, y(4.561), Z - .015]], .0105, F.far ? 4 : F.near ? 12 : 8); g.at(place(.315, y(4.561), 0), () => g.turn([[.026, 0], [.026, .005], [.014, .009], [.0135, .022], [.010, .023]], n(18))); g.at(onX(.274, y(4.561), Z - .015), () => g.turn([[.016, 0], [.016, .010], [.010, .011]], 6));
  if (short) return;
  // Outer stand: the shaft reaches over two pulleys, so its end is held. Inferred.
  const c = y(4.930), half = .024; g.mat(BLACK); box([-.085, c - half, .034], [.085, c + half, .050], {bevel: .002}); for (const s of [1, -1]) nut(g, F, [s * .068, c, .050], [0, 0, 1], .010); slab(g, [[-.060, .049], [.060, .049], [.026, .105], [.022, Z - .030], [-.022, Z - .030], [-.026, .105]], c - .009, c + .009); turnY(g, 0, Z, [[.016, c - half + .003], [.030, c - half + .003], [.032, c - half + .006], [.032, c + half - .006], [.030, c + half - .003], [.016, c + half - .003]], n(22)); if (!F.far) { g.mat('store/brass-polished'); g.at(place(0, c, Z + .030), () => g.turn([[.005, 0], [.005, .008], [.011, .010], [.011, .026], [0, .028]], n(14))); }
}
export function armature(g, F, one) { // `one`: [from, to, radius] of a single pulley, from the middle of the motor
  const end = one ? one[1] + DRAWN + .02 : 5.098;
  const Z = MOTOR.z, n = m => sides(F, m), y = v => v - DRAWN, ring = (prof, m = 24) => turnY(g, 0, Z, prof.map(([r, v]) => [r, y(v)]), n(m)); g.mat(STEEL);
  ring([[0, 4.286], [.013, 4.287], [.0145, 4.290], [.0145, end], [.013, end + .002], [0, end + .003]], 18);
  if (!F.far) { g.mat('store/copper-polished'); ring([[.020, 4.378], [.072, 4.379], [.073, 4.381], [.073, 4.452], [.079, 4.454], [.079, 4.468], [.020, 4.469]], 48); g.mat(BLACK); if (F.near) for (let i = 0; i < 48; i++) { const q = i / 48 * TAU; g.at({X: [Math.cos(q), 0, Math.sin(q)], Y: [0, 1, 0], Z: [-Math.sin(q), 0, Math.cos(q)], o: [0, 0, Z], flip: false}, () => g.box([.0722, y(4.383), -.0004], [.0733, y(4.451), .0004], {})); } g.mat('store/copper-dull'); ring([[.030, 4.474], [.118, 4.480], [.128, 4.500], [.128, 4.530], [.030, 4.530]], 40); g.mat('store/steel-forged'); ring([[.030, 4.530], [.132, 4.530], [.132, 4.640], [.030, 4.640]], 40); }
  if (one) { const [a, b, r] = one, m = (a + b) / 2 + DRAWN; g.mat(BLACK); ring([[.0143, a + DRAWN], [r - .001, a + DRAWN], [r, m], [r - .001, b + DRAWN], [.0143, b + DRAWN]], 32); return; }
  // Two steps, one for each belt: the large for the horse, the small for the camel.
  g.mat(BLACK); for (const S of Object.values(RIDES)) { const o = S.at[1] - MOTOR.y + DRAWN, a = o + V.fast[0] - .004, b = o + V.loose[1] + .004, r = S.step, m = (a + b) / 2; ring([[.0143, a], [r - .001, a], [r, a + .002], [r + .0000, m], [r, b - .002], [r - .001, b], [.0143, b]], 32); if (!F.far) nut(g, F, [0, y(b + .007), Z + .018], [0, 0, 1], .005); ring([[.0143, b - .001], [.021, b - .001], [.021, b + .013], [.0143, b + .013]], 16); }
}

// From sixteen metres on: the same pins and wheels, each part with as few faces as keep its outline.
export function farMotor(g, F, {short = false} = {}) {
  const y = v => v - DRAWN, Z = MOTOR.z; g.mat(BLACK); g.box([-.285, y(4.265), 0], [.285, y(short ? 4.80 : 5.00), .034], {}); if (!short) g.box([-.03, y(4.92), .034], [.03, y(4.94), Z + .03], {});
  g.mat(GREY); turnY(g, 0, Z, [[0, y(4.292)], [.186, y(4.328)], [.193, y(4.50)], [.229, y(4.505)], [.229, y(4.69)], [0, y(4.774)]], 12); for (const s of [1, -1]) g.box([s > 0 ? .10 : -.24, y(4.53), .034], [s > 0 ? .24 : -.10, y(4.67), Z - .10], {}); bar(g, [.315, y(4.561), .002], [.315, y(4.561), Z - .02], .0105, 3); g.box([.200, y(4.522), Z - .06], [.322, y(4.600), Z + .03], {});
}
function farRide(g, S, part) {
  const Q = pins(S), [a, b, z] = S.guard, box = (p, q) => g.box(p, q, {}), flat = (p, q, w, y0, y1) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / d * w, (q[0] - p[0]) / d * w]; slab(g, [[p[0] + n[0], p[1] + n[1]], [p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]]], y0, y1); };
  part('', () => {
    g.mat(BLACK); box([S.plate[0], S.plate[2], 0], [S.plate[1], S.plate[3], .035]); g.turn([[.10, .035], [.076, .11], [.050, .13], [.045, S.F[1] - .09], [0, S.F[1] - .09]], 6); for (const s of [1, -1]) box([-.036, s > 0 ? .021 : -.042, S.F[1] - .10], [.036, s > 0 ? .042 : -.021, S.P[1] + .015]); box([S.K[0] - .03, V.foot[0], .035], [S.K[0] + .03, V.foot[1], S.K[1] + .03]);
    const C = [[a, -.13], [b, -.13], [b, .505], [a, .505]]; C.forEach((p, i) => { const q = C[(i + 1) % 4]; bar(g, [...p, .02], [...p, z], .006, 3); bar(g, [...p, z], [...q, z], .006, 3); }); g.mat(NET); C.slice(0, 3).forEach((p, i) => { const q = C[i + 1]; if (i !== 1) for (const [s, e] of [[.05, z], [z, .05]]) g.tube([[...p, s], [...q, e]], .003, 3); });
  });
  part('Shaft', () => { g.mat(STEEL); turnY(g, ...S.K, [[0, .06], [.016, .06], [.016, .47], [0, .47]], 4); g.mat(BLACK); const r = S.R; turnY(g, ...S.K, [[r - .03, V.wheel[0]], [r, V.wheel[0]], [r, V.wheel[1]], [r - .03, V.wheel[1]], [r - .03, V.wheel[0]]], 14); box([S.K[0] - r + .02, .08, S.K[1] - .11], [S.K[0] - .03, .095, S.K[1] + .11]); turnY(g, ...S.K, [[0, V.fast[0]], [S.pulley - .010, V.fast[0]], [S.pulley - .010, V.fast[1]], [0, V.fast[1]]], 10); });
  part('Loose', () => { g.mat(BLACK); turnY(g, ...S.K, [[.02, V.loose[0]], [S.pulley - .010, V.loose[0]], [S.pulley - .010, V.loose[1]], [.02, V.loose[1]]], 10); });
  part('Screw', () => { g.mat(STEEL); bar(g, [S.K[0] - .052, .055, S.K[1]], [S.K[0] + S.most + .06, .055, S.K[1]], .006, 3); });
  part('Block', () => { g.mat(STEEL); box([Q.crank[0] - .017, -.014, Q.crank[1] - .017], [Q.crank[0] + .017, .060, Q.crank[1] + .017]); });
  part('Rod', () => { g.mat(BRIGHT); flat(Q.crank, Q.top, .015, -.0105, .0105); }); part('Lever', () => { g.mat(BLACK); flat(Q.back, Q.top, .020, -.0125, .0125); }); part('Lift', () => { g.mat(STEEL); flat(Q.back, Q.lug, .011, -.011, .011); });
  part('Shift', () => { const [u, h] = HANDLE; g.mat(BLACK); bar(g, [u, V.shift, .05], [u, V.shift, h - .13], .0115, 3); bar(g, [u, V.shift, S.K[1] + S.pulley + .03], [u + FORK, V.shift, S.K[1] + S.pulley + .03], .007, 3); g.mat(DARK); bar(g, [u, V.shift, h - .13], [u, V.shift, h], .016, 4); });
  part('Belt', () => { g.mat(HIDE); belt(g, course([(MOTOR.x - S.at[0]) * S.dir, MOTOR.z], S.step + .004, S.K, S.pulley + .004, 8), V.fast[0] + .002, V.fast[1] - .002, T); });
  part('Saddle', () => {
    const half = section(S).filter((_, i) => [0, 2, 4, 6, 7, 9, 11].includes(i)), ring = [...half.slice(1).reverse().map(([y, h]) => [-y, h]), ...half], zp = S.P[1], u = [-.292, .118], k = S.half / .335, f = S.fore; g.mat(DARK); g.loft(u.map(v => ring.map(([y, h]) => [v, y, h])), {flip: true}); g.mat(HIDE); g.loft(u.map(v => ring.map(([y, h]) => [v, y * .97, h - .012])));
    g.mat(BLACK); box([-.27, -.017, zp + .02], [.245, .017, zp + .076]); for (const v of [0, -S.hang]) box([v - .02, -.013, zp - .02], [v + .02, .013, zp + .02]); for (const v of u) g.loft([[-1, 0, 1].map(t => [v, t * .16 * k, 1.01]), [-1, 0, 1].map(t => [v, t * .16 * k, t ? 1.04 : 1.10])], {both: true});
    g.mat(HIDE); g.loft([[.098, .06, 1.205], [.02, .08, 1.15], [-.15, .12, 1.155], [-.30, .165, 1.24]].map(([v, w, h]) => [[v, -w * k, 1.09 - w * .35], [v, -w * .7 * k, h - .012], [v, 0, h], [v, w * .7 * k, h - .012], [v, w * k, 1.09 - w * .35]])); g.loft([[-.30, .165, 1.24]].flatMap(([v, w, h]) => [[-1, -.7, 0, .7, 1].map(t => [v, w * k * t, 1.06]), [[v, -w * k, 1.032], [v, -w * .7 * k, h - .012], [v, 0, h], [v, w * .7 * k, h - .012], [v, w * k, 1.032]]]), {both: true});
    g.mat(DARK); strap(g, [[f - .11, 0, zp + .06], [f - .03, 0, zp - .026], [f + .016, 0, zp + .08], [f - .014, 0, S.grip]], [0, 1, 0], .04, .017); g.mat(HIDE); bar(g, [f - .075, 0, S.grip], [f + .055, 0, S.grip], .017, 5);
    if (S.cast === 'horse') { g.mat('store/linen-white'); for (const s of [1, -1]) g.tube([[-.292, s * .05, 1.115], [-.29, s * .14, 1.09], [-.288, s * .23, 1.005]], .030, 5, {caps: true}); }
    for (const s of [1, -1]) { const y = s * (S.half + .03); g.mat(DARK); strap(g, [[-.03, s * .14 * k, 1.10], [-.03, y * .85, .95], [-.03, y, .72], [-.03, y, .50]], [1, 0, 0], .024, .004); g.mat(BRIGHT); box([-.078, y - .018, .400], [.018, y + .018, .409]); for (const e of [-.078, .012]) box([e, y - .005, .409], [e + .006, y + .005, .49]); box([-.078, y - .005, .49], [.018, y + .005, .50]); }
  });
}

export default {
  name: 'gym-rides', label: 'Electric horse and electric camel, with their motor',
  evidence: 'H1730 (Titanic, 1912), through its fitted camera; st0295 and st0218, Titanic; H1581, Olympic; the linkage from Levertin, Dr. G. Zanders medico-mechanische Gymnastik, 1892, plate of F 2, Zander’s list of 1894, and a machine of the same kind at Yessentuki', status: 'photograph',
  note: 'Column, plate, wheel, rods, nets, handles, motor and saddles are seen; how they work together is Zander’s F 2, whose parts they are. Which of the two was the camel is not known: the after one has the larger wheel, plate and guard and is taken for it, with a longer crank and a slower belt. Speed of the motor, sizes of its two pulley steps, the loose pulleys, the outer stand of its shaft and the setting of the cranks are inferred: 180 movements a minute for the horse (Zander), about 118 for the camel (inferred). Paint of the motor: hue inferred.',
  mount: 'floor', budget: 38500, wear: 1, material: BLACK, solid: true, options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 2.6, budget: 70000}, far: {with: {form: 'far'}, at: 16, budget: 3300}},
  joints: {el: [.315, 4.561 - DRAWN, 0]}, look: [0, 0, .6], works: drive,
  photos: [{file: 'harland-wolff/H1730.jpg', crop: [335, 470, 625, 750], note: 'Titanic, 1912', light: 'day'}],
  draw(g, p) {
    const F = FINE[p.with.form] ?? FINE.plain; g.step = .4;
    if (F.far) {
      farMotor(g, F); p.move('motor', () => { g.mat(STEEL); turnY(g, 0, MOTOR.z, [[0, .12], [.014, .12], [.014, .48], [0, .48]], 4); g.mat(BLACK); for (const S of Object.values(RIDES)) { const o = S.at[1] - MOTOR.y; turnY(g, 0, MOTOR.z, [[0, o + V.fast[0] - .004], [S.step - .003, o + V.fast[0] - .004], [S.step - .003, o + V.loose[1] + .004], [0, o + V.loose[1] + .004]], 8); } });
      for (const [k, S] of Object.entries(RIDES)) { const A = frameOf(S); farRide(g, S, (n, draw) => n ? p.move(k + n, () => g.at(A, draw)) : g.at(A, draw)); }
      return;
    }
    motor(g, F); p.move('motor', () => armature(g, F));
    for (const [k, S] of Object.entries(RIDES)) {
      const A = frameOf(S), part = (n, draw) => p.move(k + n, () => g.at(A, () => draw(g, F, S))); g.at(A, () => { bed(g, F, S); guard(g, F, S); });
      part('Shaft', shaft); part('Loose', () => { g.mat(BLACK); pulley(g, F, ...S.K, S.pulley, ...V.loose, {bore: .0145}); }); part('Screw', screw); part('Block', block); part('Rod', rod); part('Lever', lever); part('Lift', lift); part('Saddle', saddle); part('Shift', shift);
      const gap = T / 2 + (F.near ? .0012 : .0040); // the corners of a round with few sides stand in from it
      part('Belt', () => { g.mat(HIDE); belt(g, course([(MOTOR.x - S.at[0]) * S.dir, MOTOR.z], S.step + gap, S.K, S.pulley + gap, F.far ? 5 : F.near ? 20 : 12), V.fast[0] + .002, V.fast[1] - .002, T); });
    }
  },
};
