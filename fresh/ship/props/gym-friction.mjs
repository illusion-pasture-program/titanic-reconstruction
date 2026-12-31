// Machine for rubbing the abdomen, Zander's J 6, with its motor.
//
// How the force goes: mains -> motor -> belt -> large pulley on the after stand -> bevel pair ->
// upright shaft -> bevel pair in the head -> sleeve -> spindle -> swinging bar with two rollers,
// which go round before the body. The spindle slides in its sleeve: its tail is cut in rings, and a
// toothed wheel over it moves it out and back. That wheel is turned by the ornamental wheel at
// the head, or thrown back at once by the lever at the column. The one who is rubbed stands
// between the stands and leans on the rest of the forward one. The side wheel of that moves the
// rest by pinion and rack; its end wheel turns a worm, whose wheel lifts the inner tube.
//
// Sizes: places by H1730 through its fitted camera; what the camera does not reach by the plate
// in Levertin 1892, scaled by the man in it.
//
// Axes: x forward, y inboard, z up from the deck; the origin between the two stands.
import {works} from '../works.mjs';
import {FINE, TAU, BLACK, BRIGHT, STEEL, HIDE, DARK, GREY, range, mix, sides, onX, onY, turnY, bar, nut, slab, pulley, course, belt, net, strap, place} from './_gym.mjs';
import {MOTOR, motor, armature, farMotor, RPM} from './gym-rides.mjs';

export const AT = {x: 2.80, y: 1.87};
const A = [-.58, -.01], B = [.60, .06], M = [-1.66, -.06], K = .85, UP = .105; // stands and motor; scale of the motor, height of its casting
const T = .004, U = -.16, LOW = {z: .50, r: .195, y: -.235, w: .046}, PUL = {r: .046, c: (M[1] - A[1] - LOW.y) / K, h: .028}, ZM = UP + MOTOR.z * K, HEAD = 1.115;
const BEV = {m: .0035, a: 16, b: 32, c: 18, d: 36}, OUT = {m: .003, z: 46, x: -.046, line: .010, crank: .040, arm: .060, low: .62}, RACK = {m: .003, z: 16, line: .019}, LIFT = {m: .003, z: 14, x: .053, worm: .012, teeth: 24, y: .062}, ARM = .800, BOX = .535;
const ZOUT = HEAD + OUT.line + OUT.m * OUT.z / 2, ZSIDE = ARM - RACK.line - RACK.m * RACK.z / 2, ZWORM = BOX - LIFT.m * LIFT.teeth / 2 - LIFT.worm;
export const SPEED = RPM * (PUL.r * K + T / 2) / (LOW.r + T / 2) * BEV.a / BEV.b * BEV.c / BEV.d; // rounds of the rollers a minute
const TURNS = 20, PLANE = {lever: -.060, rod: -.072};

const at = (S, x, y, z) => [S[0] + x, S[1] + y, z];
export const drive = works((() => {
  const y = [0, 1, 0], x = [1, 0, 0], z = [0, 0, 1], LV = PLANE.rod;
  const pinA = at(A, OUT.x - OUT.crank, LV, ZOUT), pinB = at(A, OUT.x - OUT.crank, LV, OUT.low), pivot = at(A, OUT.x - OUT.crank + OUT.arm, LV, OUT.low);
  const parts = {
    motor: {turn: y, at: [M[0], M[1], ZM]}, low: {turn: y, at: at(A, U, LOW.y, LOW.z)}, upright: {turn: z, at: at(A, U, 0, 0)}, head: {turn: x, at: at(A, 0, 0, HEAD)},
    quill: {slide: x, limits: [-.06, .06], hidden: true /* the way of the spindle, which itself also turns: bar */}, bar: {turn: x, at: at(A, 0, 0, HEAD), on: 'quill'}, reach: {turn: y, at: at(A, OUT.x, 0, ZOUT)}, lever: {turn: y, at: pivot}, rod: {rod: [['lever', pinB], ['reach', pinA]]},
    lift: {slide: z, limits: [-.02, .12]}, rest: {slide: x, on: 'lift', limits: [-.14, .06]}, side: {turn: y, at: at(B, 0, 0, ZSIDE), on: 'lift'}, gear: {turn: y, at: at(B, LIFT.x, 0, BOX)}, worm: {turn: x, at: at(B, LIFT.x, LIFT.y, ZWORM)},
  };
  const links = [
    {name: 'belt', belt: ['motor', 'low'], radii: [PUL.r * K + T / 2, LOW.r + T / 2]},
    {name: 'foot', gear: ['low', 'upright'], teeth: [BEV.a, BEV.b], module: BEV.m, width: .014, type: 'bevel'}, {name: 'top', gear: ['upright', 'head'], teeth: [BEV.c, BEV.d], module: BEV.m, width: .014, type: 'bevel'},
    {name: 'feather', clutch: ['head', 'bar']}, {name: 'out', rack: ['reach', 'quill'], teeth: OUT.z, module: OUT.m, toward: [0, 0, -1], width: .014, play: .14}, {name: 'throw', rod: ['lever', 'reach'], pins: [pinB, pinA]},
    {name: 'fore', rack: ['side', 'rest'], teeth: RACK.z, module: RACK.m, toward: [0, 0, 1], width: .014}, {name: 'worm', worm: ['worm', 'gear'], teeth: LIFT.teeth, module: LIFT.m, radius: LIFT.worm, width: .016, play: .2, angle: 20}, {name: 'raise', rack: ['gear', 'lift'], teeth: LIFT.z, module: LIFT.m, toward: [-1, 0, 0], width: .012},
  ];
  const t = (a, b, why, p, r, on) => [a, b, why, {at: p, r, ...(on && {on})}];
  const touch = [
    t('motor', 'frame', 'the armature in its two bearings, and the belt on its pulley', [M[0], M[1] - .02, ZM], .30), t('low', 'frame', 'its bearing in the bracket', at(A, U, -.12, LOW.z), .055), t('low', 'frame', 'the belt lies on the pulley', at(A, U, LOW.y, LOW.z), .215),
    t('upright', 'frame', 'the shaft stands in its footstep', at(A, U, 0, .39), .06), t('upright', 'frame', 'its bush in the yoke', at(A, U, 0, HEAD - .11), .05), t('head', 'frame', 'the sleeve in the after bearing of the yoke', at(A, -.235, 0, HEAD), .05), t('bar', 'head', 'the spindle slides in the sleeve and is turned by it', at(A, -.18, 0, HEAD), .10), t('bar', 'frame', 'the forward bearing of the yoke', at(A, .10, 0, HEAD), .05),
    t('reach', 'frame', 'its shaft in two cheeks', at(A, OUT.x, 0, ZOUT), .045), t('lever', 'frame', 'the bolt the lever turns on', pivot, .035), t('rod', 'lever', 'pin of the lever', pinB, .03, 'lever'), t('rod', 'reach', 'pin of the crank', pinA, .03, 'reach'),
    t('lift', 'frame', 'the inner tube slides in the column', at(B, 0, 0, .52), .14), t('rest', 'lift', 'the rod slides in two eyes', at(B, 0, 0, ARM), .075, 'lift'), t('side', 'lift', 'its shaft in two cheeks', at(B, 0, 0, ZSIDE), .036, 'lift'), t('gear', 'frame', 'its shaft in two cheeks', at(B, LIFT.x, .004, BOX), .045), t('worm', 'frame', 'two bearings beside the worm', at(B, LIFT.x, LIFT.y, ZWORM), .062),
  ];
  const turn = (part, from, to, by, secs) => ({part, unit: 'turns', from, to, rest: 0, secs, by}), k = .050 / (TAU * OUT.z * OUT.m / 2);
  return {parts, links, touch, driver: {...turn('motor', 0, TURNS * RPM / SPEED, 'the motor', TURNS / SPEED * 60), mains: true}, drives: {reach: turn('reach', -k, k, 'the ornamental wheel at the head, or the lever', 4), rest: turn('side', 0, -.8, 'the large wheel beside the rest', 5), height: turn('worm', 0, 18, 'the wheel at the forward end', 14)}, turns: {head: [TURNS, .01]}};
})());

// --- drawing ---------------------------------------------------------------------
// Hand wheel: a round rim held by three leaves of two scrolls each. The pattern is measured on the
// wheel of the same maker at Yessentuki (found/gym/n-3.jpg); H1730 shows the same one.
function ornate(g, F, frame, R, {rim = .0105, leaves = 3, bore = .008, grip} = {}) {
  g.at(frame, () => {
    const N = F.far ? 14 : F.near ? 64 : 34, w = F.far ? 3 : F.near ? 9 : 6; g.mat(BLACK); g.tube(range(0, 1, N).map(t => [(R - rim) * Math.cos(t * TAU), (R - rim) * Math.sin(t * TAU), 0]), rim, w);
    const h = Math.max(.023, .165 * R); g.turn([[bore, -.016], [.018, -.016], [.021, -.012], [h, -.006], [h, .006], [.021, .012], [.018, .016], [bore, .016]], sides(F, 20));
    for (let i = 0; i < leaves; i++) {
      const a = (i + .5) / leaves * TAU, q = ([u, v]) => [R * (u * Math.cos(a) - v * Math.sin(a)), R * (u * Math.sin(a) + v * Math.cos(a)), 0]; if (F.far) { g.tube([q([.06, 0]), q([.95, 0])], .007, 3); continue; }
      // Small arc from the hub to its two cusps; from each a scroll that winds in to a knob; a lug to the rim.
      const thick = .030 * R, m = F.near ? 7 : 5, arc = (n, f) => range(0, 1, n).map(f); g.tube(arc(F.near ? 14 : 8, t => { const k = Math.PI + (t - .5) * 2 * 1.75; return q([.333 + .183 * Math.cos(k), .183 * Math.sin(k)]); }), thick, m, {caps: true});
      for (const s of [1, -1]) {
        const at = t => { const k = (210 - 230 * t) * Math.PI / 180, r = .237 - .057 * t; return q([.585 + r * Math.cos(k), s * (.30 + r * Math.sin(k))]); }, end = at(1); g.tube(arc(F.near ? 22 : 11, at), thick, m, {caps: true});
        g.at(place(end[0], end[1], 0), () => g.turn([[0, -.052 * R], [.036 * R, -.037 * R], [.052 * R, 0], [.036 * R, .037 * R], [0, .052 * R]], F.near ? 10 : 6)); const out = d => q([d * .890, s * d * .456]); g.tube([out(.855), out(.945)], thick * 1.1, m, {caps: true});
      }
    }
    if (grip !== undefined) g.at(place((R - rim) * Math.cos(grip), (R - rim) * Math.sin(grip), 0), () => { g.mat(STEEL); g.turn([[.005, .004], [.005, .022]], sides(F, 8)); g.mat(DARK); g.turn([[0, .020], [.010, .021], [.013, .045], [.011, .080], [.014, .098], [.009, .108], [0, .110]], sides(F, 14)); });
  });
}
// Foot plate with ears, eight-sided block and rings: the same under both stands.
function foot(g, F, col, top, eight) {
  const box = (a, b, bevel = .003) => g.box(a, b, {bevel: F.far ? 0 : bevel}); g.mat(BLACK); box([-.165, -.205, F.far ? 0 : .004], [.165, .205, F.far ? .034 : .022]);
  if (!F.far) { box([-.115, -.150, .022], [.115, .150, .034], .005); for (const s of [1, -1]) { box([s > 0 ? .163 : -.195, -.020, 0], [s > 0 ? .195 : -.163, .020, .016]); nut(g, F, [s * .181, 0, .016], [0, 0, 1], .009); box([-.020, s > 0 ? .203 : -.235, 0], [.020, s > 0 ? .235 : -.203, .016]); nut(g, F, [0, s * .221, .016], [0, 0, 1], .009); } for (const x of [-.13, .13]) for (const y of [-.17, .17]) g.at(place(x, y, 0), () => g.turn([[.014, 0], [.014, .005]], 8)); }
  g.turn([[.072, .033], [.066, .044], [.066, .100], [.060, .108]], 8, {crease: 20}); g.turn(F.far ? [[.060, .108], [col, .158]] : [[.060, .108], [.056, .112], [.060, .118], [.060, .126], [.052, .132], [.050, .140], [.054, .146], [.052, .153], [col, .158]], sides(F, 26)); g.turn([[col, .156], [col, top]], eight ? 8 : sides(F, 26), {crease: eight ? 20 : 60});
}
// A bearing about the z axis of `frame`, with the lugs of its cap.
function bearing(g, F, frame, r, w, bore) {
  g.at(frame, () => { g.mat(BLACK); g.turn([[bore + .0004, -w], [r - .002, -w], [r, -w + .002], [r, w - .002], [r - .002, w], [bore + .0004, w]], sides(F, 22)); if (!F.far) for (const s of [1, -1]) g.box([s > 0 ? r - .004 : -r - .012, -.007, -w + .003], [s > 0 ? r + .012 : -r + .004, .007, w - .003], {bevel: .001}); });
}
const PX = OUT.x - OUT.crank + OUT.arm, CX = OUT.x - OUT.crank;

function after(g, F) { // the stand that drives, about its own column
  const box = (a, b, bevel = .003) => g.box(a, b, {bevel: F.far ? 0 : bevel}), s0 = HEAD - .135, s1 = HEAD - .088; foot(g, F, .043, .74); g.turn([[.043, .739], [.047, .742], [.047, .752], [.037, .756]], sides(F, 26)); g.mat(BRIGHT); g.turn([[.036, .754], [.036, s0 - .016]], sides(F, 24)); g.turn([[.036, s0 - .016], [.045, s0 - .015], [.045, s0 + .001]], sides(F, 24));
  if (!F.far) { g.mat(BLACK); bar(g, [.030, .030, .690], [.066, .066, .690], .006, 8); bar(g, [.066, .066, .672], [.066, .066, .708], .005, 6); } // clamping screw
  // Yoke: a sole over the column, and two arms that rise to the bearings of the spindle.
  g.mat(BLACK); const arc = (x0, x1, z0, z1, k) => range(0, Math.PI / 2, F.far ? 1 : 6).map(q => [mix(x0, x1, k ? 1 - Math.cos(q) : Math.sin(q)), mix(z0, z1, k ? Math.sin(q) : 1 - Math.cos(q))]);
  slab(g, [[-.215, HEAD - .024], ...arc(-.215, -.175, HEAD - .050, s1, true), ...arc(.040, .082, s1, HEAD - .050, false), [.082, HEAD - .024], [.118, HEAD - .024], ...arc(.118, .060, HEAD - .050, s0, true), ...arc(-.185, -.255, s0, HEAD - .050, false), [-.255, HEAD - .024]], -.022, .022);
  bearing(g, F, onX(-.235, 0, HEAD), .029, .020, .0172); bearing(g, F, onX(.100, 0, HEAD), .026, .018, .0138);
  g.at(place(U, 0, 0), () => { g.mat(BRIGHT); g.turn([[.0105, s0 - .022], [.018, s0 - .021], [.018, s0 + .001]], sides(F, 18)); g.mat(BLACK); g.turn([[.021, s1 - .001], [.021, s1 + .002], [.0106, s1 + .002]], sides(F, 18)); });
  // Cheeks that carry the toothed wheel over the spindle.
  for (const s of [1, -1]) slab(g, [[OUT.x - .020, s1 - .002], [OUT.x + .020, s1 - .002], ...range(0, Math.PI, F.far ? 2 : 8).map(q => [OUT.x + .017 * Math.cos(q), ZOUT + .017 * Math.sin(q)])], ...(s > 0 ? [.0145, .0215] : [-.0215, -.0145]));
  // Bracket at the column: footstep of the upright shaft and bearing of the pulley shaft.
  box([U - .024, -.026, .350], [-.036, .026, .425], .004); box([U - .018, -.150, .356], [U + .018, -.025, .392], .004); box([U - .014, -.146, .391], [U + .014, -.094, LOW.z - .020]); bearing(g, F, onY(U, -.120, LOW.z), .027, .028, .0102);
  if (!F.far) { g.at(place(U, 0, .424), () => g.turn([[.018, 0], [.018, .006], [.0106, .007]], 16)); g.mat('store/brass-polished'); g.at(place(U, -.120, LOW.z + .024), () => g.turn([[.004, 0], [.004, .010], [.009, .012], [.009, .024], [0, .026]], 12)); for (const x of [-.10, -.06]) nut(g, F, [x, -.026, .388], [0, -1, 0], .009); }
  // Lug and bolt for the lever.
  g.mat(BLACK); box([PX - .018, -.053, OUT.low - .020], [PX + .018, -.030, OUT.low + .020]); g.mat(STEEL); turnY(g, PX, OUT.low, [[0, -.075], [.011, -.074], [.012, -.067], [.0062, -.0665], [.0062, -.050], [0, -.050]], sides(F, 14));
}
function forward(g, F) { // the stand with the rest
  foot(g, F, .046, .465, true); if (!F.far) { bar(g, [0, .035, .175], [0, .085, .175], .006, 8); bar(g, [0, .085, .157], [0, .085, .193], .005, 6); }
  // Between the two pieces of the column two cheeks hold the shaft of the lifting gear.
  g.mat(BLACK); g.turn([[.046, .612], [.046, .640], [.040, .646], [.0278, .646]], 8, {crease: 20}); const P = [[-.040, .455], [.030, .455], [.102, .470], [.102, .512], [.078, .562], [.040, .620], [-.040, .620]]; slab(g, P, .0285, .0405); slab(g, P, -.0405, -.0285);
  const X = [LIFT.x - .042, LIFT.x + .042]; for (const x of X) g.box([x - .007, .040, ZWORM - .014], [x + .007, LIFT.y + .016, ZWORM + .014], {bevel: F.far ? 0 : .002}); if (F.far) return;
  g.box([X[0] - .007, .040, ZWORM - .034], [X[1] + .007, LIFT.y + .020, ZWORM - .028], {bevel: .002}); g.box([X[0] - .007, LIFT.y + .017, ZWORM - .034], [X[1] + .007, LIFT.y + .020, ZWORM + .006], {bevel: .001}); for (const x of X) nut(g, F, [x, LIFT.y, ZWORM + .014], [0, 0, 1], .006); // pan for the oil under the worm
}
// Guard of net over the belt, on feet of its own (H1730: a slanting frame outboard of the motor).
function cage(g, F) {
  const y0 = A[1] + LOW.y - .060, y1 = y0 + .115, a = M[0] - .16, b = A[0] + U - .23, z = [.62, .755];
  net(g, F, [[a, y0, .12], [b, y0, .15], [b, y0, z[1]], [a, y0, z[0]]]); net(g, F, [[a, y0, z[0]], [b, y0, z[1]], [b, y1, z[1]], [a, y1, z[0]]]); net(g, F, [[a, y0, .12], [a, y1, .12], [a, y1, z[0]], [a, y0, z[0]]]);
  g.mat(BLACK); for (const [x, y, h] of [[a, y0, .12], [b, y0, .15], [b, y1, z[1]]]) { bar(g, [x, y, .004], [x, y, h], .0055, F.far ? 3 : 6); if (!F.far) { g.box([x - .014, y - .014, 0], [x + .014, y + .014, .005], {}); nut(g, F, [x + .009, y, .005], [0, 0, 1], .004); } }
}

export default {
  name: 'gym-friction', label: 'Machine for rubbing the abdomen, with its motor',
  evidence: 'H1730 (Titanic, 1912), through its fitted camera; H1581, Olympic; the plate and text of J 6 in Levertin, Dr. G. Zanders medico-mechanische Gymnastik, 1892', status: 'photograph',
  note: 'Seen on Titanic: two stands on stepped plates with eight-sided blocks, board of the rest, three ornamental wheels, belt guard and motor. Seen in the plate: yoke, spindle with rings, bevels, rollers on the swinging bar, large pulley, lever. The lower bevels, which stand in a closed box in the plate, and the worm are inferred, as are numbers of teeth, speed (37 rounds a minute) and the rod from the lever to the head. The rollers turn on their own pins when they roll on a body; here they rest on them. The large pulley is hidden behind the guard in H1730.',
  mount: 'floor', budget: 25000, wear: 1, material: BLACK, solid: true, options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 2.4, budget: 66000}, far: {with: {form: 'far'}, at: 14, budget: 6100}},
  joints: {el: [M[0] - .315 * K, M[1] + .059 * K, 0]}, look: [-.3, 0, .6], works: drive,
  photos: [{file: 'harland-wolff/H1730.jpg', crop: [165, 480, 300, 650], note: 'Titanic, 1912', light: 'day'}],
  draw(g, p) {
    const F = FINE[p.with.form] ?? FINE.plain, inA = f => g.at(place(A[0], A[1], 0), f), inB = f => g.at(place(B[0], B[1], 0), f), n = v => sides(F, v), run = place(M[0], M[1], UP, Math.PI, {scale: K}), box = (a, b, bevel = .003) => g.box(a, b, {bevel: F.far ? 0 : bevel}); g.step = .4;
    // Teeth where they can be seen; farther off plain wheels of the same size.
    const teeth = (part, link, o = {}) => drive.teeth(g, part, {link, far: !F.near && !o.keep, points: F.near ? 4 : 2, sides: !F.far, ...o});
    inA(() => after(g, F)); inB(() => forward(g, F)); cage(g, F);
    // The motor on a casting of its own, with the pipe of its cable down to the deck.
    g.at(run, () => F.far ? farMotor(g, F, {short: true}) : motor(g, F, {short: true})); g.mat(BLACK); box([M[0] - .27, M[1] - .18, 0], [M[0] + .27, M[1] + .33, .028]); g.mat(GREY); g.loft([[.250, .150, .310, .027], [.243, .150, .300, UP]].map(([x, a, b, z]) => [[x, -a], [x, b], [-x, b], [-x, -a], [x, -a]].map(([u, v]) => [M[0] + u, M[1] + v, z])), {both: true, creaseCol: [1, 2, 3]}); g.mat(BRIGHT); { const [x, y] = [M[0] - .315 * K, M[1] + .059 * K]; bar(g, [x, y, 0], [x, y, UP + .004], .0089, n(12)); }
    p.move('motor', () => g.at(run, () => armature(g, F, [PUL.c - PUL.h, PUL.c + PUL.h, PUL.r])));
    g.mat(HIDE); { const gap = T / 2 + (F.near ? .0010 : F.far ? .006 : .0035), y = A[1] + LOW.y; belt(g, course([M[0], ZM], PUL.r * K + gap, [A[0] + U, LOW.z], LOW.r + gap, F.far ? 6 : F.near ? 24 : 14), y - .019, y + .019, T); }
    p.move('low', () => { inA(() => { g.mat(BLACK); pulley(g, F, U, LOW.z, LOW.r, LOW.y - LOW.w / 2, LOW.y + LOW.w / 2, {bore: .0102, arms: 4, bend: .8}); g.mat(STEEL); turnY(g, U, LOW.z, [[0, LOW.y - .044], [.010, LOW.y - .043], [.010, -.036], [0, -.0355]], n(14)); turnY(g, U, LOW.z, [[.0098, -.090], [.018, -.090], [.018, -.054], [.0098, -.054]], n(16)); }); g.mat(STEEL); teeth('low', 'foot', {rim: .006}); });
    p.move('upright', () => { inA(() => g.at(place(U, 0, 0), () => { g.mat(BRIGHT); g.turn([[0, .360], [.010, .361], [.010, HEAD - .048], [0, HEAD - .047]], n(16)); g.mat(STEEL); g.turn([[.0098, .434], [.022, .434], [.022, .478], [.0098, .480]], n(18)); g.turn([[.0098, HEAD - .084], [.020, HEAD - .083], [.020, HEAD - .052], [.0098, HEAD - .051]], n(18)); })); g.mat(STEEL); teeth('upright', 'foot', {rim: .006}); inA(() => g.at(place(U, 0, 0), () => g.turn([[.021, .4625], [.0522, .4625], [.0522, .470], [.021, .470]], n(28)))); teeth('upright', 'top', {rim: .010}); });
    p.move('head', () => { inA(() => { g.mat(STEEL); g.at(onX(0, 0, HEAD), () => { g.turn([[.0138, -.262], [.0168, -.261], [.0168, -.112], [.0138, -.111]], n(28)); g.turn([[.0166, -.212], [.024, -.211], [.024, -.203], [.0166, -.202]], n(20)); g.turn([[.0166, -.146], [.026, -.146], [.026, -.114], [.0166, -.113]], n(20)); }); nut(g, F, [-.118, 0, HEAD + .025], [0, 0, 1], .004); }); g.mat(STEEL); teeth('head', 'top', {rim: .006}); inA(() => g.at(onX(0, 0, HEAD), () => g.turn([[.025, -.1265], [.0590, -.1265], [.0590, -.1195], [.025, -.1195]], n(32)))); });
    // Spindle: rings are cut in it where the toothed wheel reaches it; their outline is that of its rack.
    p.move('bar', () => {
      const x0 = A[0], a = x0 + OUT.x - .087, b = x0 + OUT.x + .087; let rings = [[OUT.line, a], [OUT.line, b]]; g.mat(BRIGHT);
      if (F.near) { const [l, i] = drive.meshes('quill', 'out')[0], fr = drive.frameOf(l, i), o = drive.outline(l, i, {from: -.085, to: .085, points: 2}); rings = o.line.map(([u, v]) => [fr.o[2] + fr.X[2] * u + fr.Y[2] * v - HEAD, fr.o[0] + fr.X[0] * u + fr.Y[0] * v]); if (rings[0][1] > rings.at(-1)[1]) rings.reverse(); }
      g.at(onX(0, A[1], HEAD), () => g.turn([[0, x0 - .330], [.0115, x0 - .329], [.0132, x0 - .326], [.0132, a - .001], ...rings, [.0132, b + .001], [.0132, x0 + .196], [0, x0 + .197]], n(26), {crease: 30}));
      inA(() => {
        // Fork, pin and swinging bar; on it two clamps with wing handles, and the rollers.
        const X = .222; g.mat(BLACK); g.at(onX(0, 0, HEAD), () => g.turn([[.0130, .158], [.020, .159], [.020, .186], [0, .187]], n(18))); for (const s of [1, -1]) box([.184, s > 0 ? .0078 : -.0148, HEAD - .016], [X + .014, s > 0 ? .0148 : -.0078, HEAD + .016], .002); g.mat(STEEL); turnY(g, X, HEAD, [[0, -.020], [.008, -.019], [.008, -.0149], [.006, -.0149], [.006, .0149], [0, .0149]], n(12)); nut(g, F, [X, .0148, HEAD], [0, 1, 0], .009);
        g.mat(BLACK); box([X - .006, -.0074, HEAD - .165], [X + .006, .0074, HEAD + .165], .002);
        for (const s of [1, -1]) {
          const z = HEAD + s * .108, C = X + .086; g.mat(BLACK); box([X - .014, -.015, z - .016], [X + .014, .015, z + .016], .002); if (!F.far) { g.mat(BRIGHT); bar(g, [X, -.014, z], [X, -.034, z], .005, 8); bar(g, [X, -.034, z - .026], [X, -.034, z + .026], .0055, 7); }
          g.mat(BLACK); strap(g, [[X + .012, 0, z], [X + .026, 0, z + s * .012], [X + .036, 0, z + s * .029], [C - .012, 0, z + s * .031], [C + .010, 0, z + s * .031]], [0, 1, 0], .020, .006); g.mat(STEEL); g.at(place(C, 0, z), () => g.turn(s > 0 ? [[0, -.030], [.009, -.029], [.0055, -.024], [.0055, .034], [.009, .035], [0, .040]] : [[0, -.040], [.009, -.035], [.0055, -.034], [.0055, .024], [.009, .029], [0, .030]], n(12)));
          g.mat('store/canvas'); g.at(place(C, 0, z), () => g.turn([[.0060, -.021], [.044, -.021], [.049, -.016], [.051, 0], [.049, .016], [.044, .021], [.0060, .021]], n(40))); if (F.near) { g.mat('store/brass-polished'); for (const e of [1, -1]) for (let i = 0; i < 12; i++) g.at(place(C + .036 * Math.cos(i / 12 * TAU), .036 * Math.sin(i / 12 * TAU), z + e * .021), () => g.turn(e > 0 ? [[.003, -.0005], [0, .0016]] : [[0, -.0016], [.003, .0005]], 6)); }
        }
      });
    });
    p.move('reach', () => { g.mat(STEEL); const {inner} = teeth('reach', 'out', {rim: .008}); inA(() => { turnY(g, OUT.x, ZOUT, [[.0075, -.0045], [inner + .0006, -.0040], [inner + .0006, .0040], [.0075, .0045]], n(40)); turnY(g, OUT.x, ZOUT, [[0, -.066], [.0080, -.066], [.0080, .134], [0, .135]], n(14)); g.mat(BLACK); turnY(g, OUT.x, ZOUT, [[0, -.065], [.050, -.065], [.052, -.063], [.052, -.057], [.050, -.055], [.0078, -.055]], n(32)); g.mat(STEEL); turnY(g, CX, ZOUT, [[0, -.086], [.009, -.085], [.009, -.080], [.006, -.080], [.006, -.060], [0, -.060]], n(12)); ornate(g, F, {X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [OUT.x, .112, ZOUT], flip: false}, .162, {rim: .0095, leaves: 3, bore: .0078, grip: .2}); }); });
    p.move('lever', () => inA(() => { const c = CX, z = OUT.low, v = PLANE.lever, y0 = v - .0055, y1 = v + .0055; g.mat(BLACK); slab(g, [...range(Math.PI / 2, Math.PI * 1.5, F.far ? 2 : 8).map(q => [c + .012 * Math.cos(q), z + .012 * Math.sin(q)]), [PX - .008, z - .018], [PX + .012, z - .014], [PX + .022, z + .004], [PX + .014, z + .018], [PX - .006, z + .018]], y0, y1); g.tube([[PX + .012, v, z + .004], [PX + .055, v, z + .040], [PX + .115, v, z + .110], [PX + .165, v, z + .148], [PX + .190, v, z + .162]], .0054, n(10), {caps: true}); g.mat(DARK); g.at({X: [.5, 0, -.866], Y: [0, 1, 0], Z: [.866, 0, .5], o: [PX + .186, v, z + .160], flip: false}, () => g.turn([[0, 0], [.011, .001], [.013, .012], [.011, .030], [.016, .075], [.015, .098], [.008, .110], [0, .112]], n(16))); g.mat(STEEL); turnY(g, c, z, [[0, -.086], [.009, -.085], [.009, -.080], [.006, -.080], [.006, -.0552], [0, -.0552]], n(12)); }));
    p.move('rod', () => inA(() => { const c = CX, v = PLANE.rod, eye = (z, s) => range(0, Math.PI, F.far ? 2 : 8).map(q => [c + .014 * Math.cos(q), z + s * .014 * Math.sin(q)]); g.mat(BLACK); slab(g, [...eye(ZOUT, 1), [c - .009, ZOUT - .03], [c - .009, OUT.low + .03], ...eye(OUT.low, -1).reverse(), [c + .009, OUT.low + .03], [c + .009, ZOUT - .03]], v - .0045, v + .0045); }));
    p.move('lift', () => { inB(() => {
      g.mat(BRIGHT); g.turn([[.0268, .20], [.0268, .728]], n(24)); g.mat(BLACK); g.turn([[.0268, .706], [.034, .707], [.034, .720], [.0268, .721]], n(24)); g.turn([[0, .720], [.030, .720], [.030, .729], [0, .729]], n(20)); // inner tube, ring, sole of the head
      for (const s of [1, -1]) box([-.038, s > 0 ? .0165 : -.0265, .722], [.038, s > 0 ? .0265 : -.0165, .786], .002); for (const x of [-.047, .047]) { for (const s of [1, -1]) box([x - .010, s > 0 ? .0158 : -.0265, .722], [x + .010, s > 0 ? .0265 : -.0158, ARM + .006], .001); g.at(onX(x, 0, ARM), () => g.turn([[.0155, -.012], [.025, -.012], [.027, -.010], [.027, .010], [.025, .012], [.0155, .012]], n(22))); nut(g, F, [x, 0, ARM + .026], [0, 0, 1], .006); }
    }); g.mat(STEEL); teeth('lift', 'raise', {from: -.150, to: .055}); });
    p.move('rest', () => { inB(() => {
      g.mat(BLACK); g.at(onX(0, 0, ARM), () => g.turn([[0, -.262], [.034, -.262], [.034, -.252], [.018, -.246], [.0150, -.240], [.0150, .200], [.013, .203], [0, .204]], n(20)));
      // Board of the rest, cushion on it and the slanting one below, on which one half sits.
      g.mat('store/mahogany-dark'); box([-.284, -.195, .730], [-.261, .135, 1.000], .004); g.mat(HIDE); box([-.330, -.180, .775], [-.2835, .120, .990], .012); const W = [[-.283, .772], [-.352, .752], [-.352, .722], [-.283, .690]]; slab(g, W, -.180, .120);
      g.mat(BLACK); if (!F.far) { box([-.283, -.10, .700], [-.268, -.07, .735]); box([-.283, .01, .700], [-.268, .04, .735]); for (const y of [-.12, .06]) for (const z of [.80, .95]) nut(g, F, [-.261, y, z], [1, 0, 0], .008, BLACK); }
      // Upright rod with a cross piece at its head (plate): for the hands.
      g.mat(BRIGHT); bar(g, [-.252, -.060, .84], [-.252, -.060, 1.180], .0075, n(12)); g.mat(BLACK); if (!F.far) for (const z of [.860, .955]) box([-.2615, -.076, z], [-.242, -.044, z + .030], .002); g.at(onX(-.252, -.060, 1.190), () => g.turn([[0, -.040], [.013, -.039], [.015, -.030], [.015, .022], [.013, .026], [.0065, .027], [.0065, .062], [0, .063]], n(16)));
    }); g.mat(STEEL); teeth('rest', 'fore', {from: -.145, to: .150}); });
    p.move('side', () => { g.mat(STEEL); const {inner} = teeth('side', 'fore', {rim: .006}); inB(() => { turnY(g, 0, ZSIDE, [[.0068, -.0070], [inner + .0005, -.0068], [inner + .0005, .0068], [.0068, .0070]], n(20)); g.mat(BRIGHT); turnY(g, 0, ZSIDE, [[0, -.032], [.0072, -.031], [.0072, .328], [0, .329]], n(12)); ornate(g, F, {X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, .310, ZSIDE], flip: false}, .250, {bore: .0070}); }); });
    p.move('gear', () => { g.mat(STEEL); const {inner} = teeth('gear', 'raise', {rim: .005}); inB(() => turnY(g, LIFT.x, BOX, [[.0060, -.0062], [inner + .0005, -.0060], [inner + .0005, .0060], [.0060, .0062]], n(18))); g.mat('store/bronze-bearing'); if (F.near) { const w = teeth('gear', 'worm', {rim: .008}); inB(() => turnY(g, LIFT.x, BOX, [[.0060, LIFT.y - .007], [w.inner + .0005, LIFT.y - .006], [w.inner + .0005, LIFT.y + .006], [.0060, LIFT.y + .007]], n(26))); } else inB(() => turnY(g, LIFT.x, BOX, [[.006, LIFT.y - .008], [.0345, LIFT.y - .008], [.0345, LIFT.y + .008], [.006, LIFT.y + .008]], n(26))); g.mat(STEEL); inB(() => turnY(g, LIFT.x, BOX, [[0, -.046], [.0065, -.045], [.0065, LIFT.y + .012], [0, LIFT.y + .013]], n(12))); });
    p.move('worm', () => { g.mat(STEEL); if (F.near) teeth('worm', 'worm', {long: .058}); inB(() => { g.at(onX(0, LIFT.y, ZWORM), () => { g.turn([[0, LIFT.x - .054], [.0068, LIFT.x - .053], ...(F.near ? [] : [[.0068, LIFT.x - .029], [.0118, LIFT.x - .029], [.0118, LIFT.x + .029], [.0068, LIFT.x + .029]]), [.0068, .284], [0, .285]], n(12)); if (!F.far) g.turn([[.0066, LIFT.x + .050], [.012, LIFT.x + .051], [.012, LIFT.x + .060], [.0066, LIFT.x + .061]], n(14)); }); ornate(g, F, onX(.270, LIFT.y, ZWORM), .235, {bore: .0066}); }); });
  },
};
