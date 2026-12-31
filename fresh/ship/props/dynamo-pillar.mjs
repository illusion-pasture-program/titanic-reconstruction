// Control pillar of one dynamo, with its five hand levers, and the gear by which the two
// outer ones work the equalising switches over the dynamos. H1535, Figs. 125, 617b, 618a, b.
//
// x toward the man who works it (he faces the machinery), y to his right, z up from the
// gallery; the middle of the foot is the origin. .80 wide, so that two stand side by side.
// Each lever turns on a shaft across the front of the desk. The three in the middle pull a
// contact arm by a rod. The outer two have a crank behind instead: a thick tube goes up to a
// hollow rocking shaft under the deck, and from its other end rods lead aft to a switch.
import {mix, unit, sub} from '../core.mjs';
import {works} from '../works.mjs';
import {M, FORM, DEG, range, outX, outY, stud, pin, eye, flat, grip} from './_switch-kit.mjs';

export const W = .80, D = 1.22, CROWN = 1.52, REACH = 4.75, FULL = 5000, DAY = 1500; // amperes
// Root and length of the levers: H1535, one upright and one thrown (fresh/out/switchboard/rods.mjs).
const X1 = D / 2, X0 = -D / 2, DESK = {z: .53, x: X1 - .377, top: .727}, P = [.45, .42], TIP = P[1] + .705, THROW = 42, R = .22;
const LEVERS = ['equaliser', 'positive', 'negative', 'breaker', 'equaliser-b'], CONTACT = [1, 2, 3], at = i => (i - 2) * .135;
const PIN = [P[0], P[1] + .12], C = [0, .80], CPIN = [0, .58];                         // lever pin, contact arm, its pin
// The gear overhead. Four uprights to a pair of pillars, on the outer levers: H1535. Each has a shaft of its own.
const HIGH = 2.30, CRANK = .17, ARM = .18, HALF = 22.5 * DEG, BACK = .069, SIDE = .050; // the shafts lie between two beams of the deck, which come down to 2.19
const UP = [P[0] - CRANK * Math.cos(HALF), P[1] - CRANK * Math.sin(HALF)];
const EQ = [{l: 'equaliser', k: 'a', i: 0, x: .12, low: -.40}, {l: 'equaliser-b', k: 'b', i: 4, x: .12, low: -.055}].map(q => ({...q, y: at(q.i) + SIDE, top: [q.x + ARM * Math.cos(HALF), HIGH - ARM * Math.sin(HALF)]}));
const AMP = v => mix(-55, 55, v / FULL), LOW = HIGH - Math.sqrt(ARM ** 2 - BACK ** 2);
// Where the cables come up: from the dynamo behind, to the board in front (el/pillar-* in the list).
const FROM = {aft: [-.396, -.33, -.264], fore: [-.176, -.11, -.044]}, FEET = {'out-a': [.09, -.07], 'out-b': [.16, -.07], 'out-c': [.16, 0], 'back-a': [.09, .07], 'back-b': [.16, .07], 'back-c': [.09, 0]};
const pivots = r => [-r * .583, -r]; // idler and switch, clear of the beams

const make = r => {
  const parts = {}, links = [], drives = {}, touch = [], [m, e] = pivots(r);
  LEVERS.forEach((n, i) => {
    const y = at(i); parts[`lever-${n}`] = {turn: [0, 1, 0], at: [P[0], y, P[1]]}; parts[`catch-${n}`] = {slide: [0, 0, 1], on: `lever-${n}`};
    drives[n] = {part: `lever-${n}`, unit: 'degrees', from: 0, to: THROW, rest: 0, secs: 1.6, by: 'the electrician, by hand'};
    drives[`catch-${n}`] = {part: `catch-${n}`, unit: 'metres', from: 0, to: .022, rest: 0, secs: .3, by: 'his fingers on the small grip'};
    touch.push([`lever-${n}`, 'frame', 'boss on its shaft', {at: [P[0], CONTACT.includes(i) ? y : y + .025, P[1]], r: CONTACT.includes(i) ? .06 : .075}], [`catch-${n}`, `lever-${n}`, 'the catch slides in its eyes', {at: [P[0] - .03, y, P[1] + .44], r: .5, on: `lever-${n}`}], [`catch-${n}`, 'frame', 'its foot in the notch of the sector', {at: [P[0], y - .03, P[1] + .09], r: .09}]);
    if (!CONTACT.includes(i)) return;
    parts[`arm-${n}`] = {turn: [0, 1, 0], at: [C[0], y, C[1]]}; parts[`rod-${n}`] = {rod: [[`lever-${n}`, [PIN[0], y, PIN[1]]], [`arm-${n}`, [CPIN[0], y, CPIN[1]]]]};
    links.push({rod: [`lever-${n}`, `arm-${n}`], pins: [[PIN[0], y, PIN[1]], [CPIN[0], y, CPIN[1]]]});
    touch.push([`arm-${n}`, 'frame', 'boss on its shaft', {at: [C[0], y, C[1]], r: .06}], [`arm-${n}`, 'frame', 'the brush on its block', {at: [.035, y, 1.0], r: .08}], [`rod-${n}`, `lever-${n}`, 'pin', {at: [PIN[0], y, PIN[1]], r: .04, on: `lever-${n}`}], [`rod-${n}`, `arm-${n}`, 'pin', {at: [CPIN[0], y, CPIN[1]], r: .04, on: `arm-${n}`}]);
  });
  for (const {l, k, x, y, low, top} of EQ) {
    const foot = [UP[0], y, UP[1]], head = [top[0], y, top[1]], pinAt = (X, s) => [X - BACK, low + s * .03, LOW];
    Object.assign(parts, {[`tube-${k}`]: {rod: [[`lever-${l}`, foot], [`shaft-${k}`, head]]}, [`shaft-${k}`]: {turn: [0, 1, 0], at: [x, y, HIGH]}, [`idler-${k}`]: {turn: [0, 1, 0], at: [m, low, HIGH]}, [`switch-${k}`]: {turn: [0, 1, 0], at: [e, low, HIGH]},
      [`rod-fore-${k}`]: {rod: [[`shaft-${k}`, pinAt(x, 1)], [`idler-${k}`, pinAt(m, 1)]]}, [`rod-aft-${k}`]: {rod: [[`idler-${k}`, pinAt(m, -1)], [`switch-${k}`, pinAt(e, -1)]]}});
    links.push({rod: [`lever-${l}`, `shaft-${k}`], pins: [foot, head]}, {rod: [`shaft-${k}`, `idler-${k}`], pins: [pinAt(x, 1), pinAt(m, 1)]}, {rod: [`idler-${k}`, `switch-${k}`], pins: [pinAt(m, -1), pinAt(e, -1)]});
    touch.push([`tube-${k}`, `lever-${l}`, 'forked end', {at: foot, r: .06, on: `lever-${l}`}], [`tube-${k}`, `shaft-${k}`, 'forked end', {at: head, r: .06, on: `shaft-${k}`}],
      [`rod-fore-${k}`, `shaft-${k}`, 'pin', {at: pinAt(x, 1), r: .05, on: `shaft-${k}`}], [`rod-fore-${k}`, `idler-${k}`, 'pin', {at: pinAt(m, 1), r: .05, on: `idler-${k}`}], [`rod-aft-${k}`, `idler-${k}`, 'pin', {at: pinAt(m, -1), r: .05, on: `idler-${k}`}], [`rod-aft-${k}`, `switch-${k}`, 'pin', {at: pinAt(e, -1), r: .05, on: `switch-${k}`}],
      [`shaft-${k}`, 'frame', 'in its two bearings', {at: [x, (y + low) / 2, HIGH], r: .24}], [`idler-${k}`, 'frame', 'in its bearing', {at: [m, low, HIGH], r: .13}], [`switch-${k}`, 'frame', 'in its bearings, and the blade between its clips', {at: [e, low, HIGH], r: .32}]);
  }
  parts.needle = {turn: [-1, 0, 0], at: [.012, 0, 1.70], zero: AMP(DAY)};
  drives.amps = {part: 'needle', unit: 'degrees', from: -55, to: 55, rest: AMP(DAY), secs: 2, by: 'the current of the dynamo'};
  const {positive: driver, ...rest} = drives; return works({parts, links, driver, drives: rest, touch});
};
const MADE = new Map(), of = r => { if (!MADE.has(r)) MADE.set(r, make(r)); return MADE.get(r); };

// Outline of the casing from the side: foot, desk, front and round crown.
const crown = n => [...range(0, 90, n).map(a => [DESK.x - R + R * Math.cos(a * DEG), CROWN - R + R * Math.sin(a * DEG)]), ...range(90, 180, n).map(a => [X0 + R + R * Math.cos(a * DEG), CROWN - R + R * Math.sin(a * DEG)])];

export default {
  name: 'dynamo-pillar', label: 'Control pillar of a dynamo, five hand levers',
  evidence: 'H1535 and The Shipbuilder 1911, p0301 to p0303, Figs. 122 and 125; The Electrician, 28 July 1911, pp. 617 and 618: pillar in the shop and equalising switchgear',
  status: 'sister', ship: 'Olympic',
  note: 'Outline from a camera fitted to Fig. 125 (7 px rms of 1736), its scale from H1535. Read from H1535 through its camera: root, length and throw of the levers, two uprights of about 45 mm on the two outer levers, their hollow rocking shafts and the rods aft, and the grey of the casing. Documented: five levers, latches, windows, equalising switches under the deck. Inferred: that both uprights of a dynamo work equalising switches, one for each bar; which lever does what; the rods and contact arms inside; which way the shafts are shared out; the scale to 5,000 A. The bars that lock one lever by another are named in the text but not seen; they are not drawn.',
  mount: 'floor', budget: 30000, wear: 1, material: M.casing,
  options: {form: 'plain', reach: REACH, head: 2.45, out: -1, from: 'aft'}, // out: on which side of the middle the leads from the dynamo come up; from: in which part of the foot; reach: how far behind the switches hang; head: the deck over it
  forms: {near: {with: {form: 'near'}, at: 4}, far: {with: {form: 'far'}, at: 14}},
  joints: Object.fromEntries([...Object.entries(FROM).flatMap(([k, X]) => X.flatMap((x, i) => [-1, 1].map(s => [`from-${k}-${'abc'[i]}${s < 0 ? '-left' : '-right'}`, [x, s * .029, 0]]))), ...Object.entries(FEET).map(([k, q]) => [`to-${k}`, [...q, 0]])]),
  look: [.1, 0, .9],
  works: o => of(o.reach),
  photos: [{file: 'harland-wolff/H1535.jpg', crop: [770, 100, 1200, 901], note: 'Olympic, 1911', light: 'room'}, {file: 'found/machinery/617b-SwitchgearOfDynamoNos1and2.jpg', crop: null, note: 'Olympic, retouched', light: 'room'}],

  draw(g, p) {
    const F = FORM[p.with.form] ?? FORM.plain, H = W / 2, n = F.near ? 8 : F.far ? 2 : 4, {reach, head} = p.with, T = .004, seg = F.small, thick = F.near ? 14 : F.far ? 5 : 9;
    const upright = (x, y, z, l, k) => g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x, y, z], flip: false}, () => g.turn(l, k));
    // Side sheets with the desk, one outline; the front is open over the desk.
    const side = [[X0, 0], [X1, 0], [X1, DESK.z], [DESK.x, DESK.top], ...crown(n)];
    g.mat(M.casing); for (const s of [-1, 1]) for (const k of F.far ? [0] : [0, T]) g.fill(side, ([x, z]) => [x, s * (H - .001 - k), z], {step: .6, flip: (s > 0) !== (k > 0)});
    const wrap = [...crown(n), [X0, 0]]; for (const flip of F.far ? [false] : [false, true]) g.loft([-H, H].map(y => wrap.map(([x, z]) => [x, y * (flip ? .994 : 1), z - (flip && z > 1.3 ? T : 0)])), {flip: !flip});
    g.box([X1 - T, -H, 0], [X1, H, DESK.z], {skip: '-z'}); g.box([X0, -H, 0], [X1, H, .012], {skip: '-z'});
    // The foot is an open well, H1535: levers, cranks and links stand free in it, a plate only along its edges. The front plate over the opening.
    const L = Math.hypot(X1 - DESK.x, DESK.top - DESK.z), slope = t => [mix(X1, DESK.x, t / L), mix(DESK.z, DESK.top, t / L)], strips = F.far ? [[-H, H]] : [-H, ...LEVERS.flatMap((_, i) => [at(i) - .046, at(i) + (CONTACT.includes(i) ? .026 : .085)]), H].reduce((l, v, i, a) => i % 2 ? [...l, [a[i - 1], v]] : l, []);
    const plate = (y0, y1, t0, t1) => { const [a, b] = [slope(t0), slope(t1)]; for (const [k, flip] of [[0, false], [-T, true]]) g.quad([a[0], y0, a[1] + k], [0, y1 - y0, 0], [b[0] - a[0], 0, b[1] - a[1]], {step: .5, back: flip}); };
    for (const [a, b] of F.far ? strips : [strips[0], strips.at(-1)]) plate(a, b, 0, L); if (!F.far) plate(-H, H, 0, .012);
    const open = 1.045; g.box([DESK.x - T, -H, open], [DESK.x, H, CROWN - R], {step: .5}); if (!F.far) for (const s of [-1, 1]) g.box([DESK.x - T, Math.min(s * H, s * (H - .05)), DESK.top], [DESK.x, Math.max(s * H, s * (H - .05)), open]);
    // Edge strips, screwed on: pale in H1535.
    g.mat(M.brass); const edge = [[X0, .02], [X0, CROWN - R], ...crown(n).reverse(), [DESK.x, DESK.top], [X1, DESK.z], [X1, .02]];
    for (const s of [-1, 1]) { const inn = edge.map(([x, z], i) => { const a = edge[Math.max(0, i - 1)], b = edge[Math.min(edge.length - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], 0]); return [x + t[1] * .030, z - t[0] * .030]; }); g.loft([edge.map(([x, z]) => [x, s * (H + .0015), z]), inn.map(([x, z]) => [x, s * (H + .0015), z])], {both: true});
      if (F.bolts) edge.forEach(([x, z], i) => { if (i % 2) g.at(outY(mix(x, inn[i][0], .5), s * (H + .0015), mix(z, inn[i][1], .5)), () => g.turn(s > 0 ? [[.006, 0], [.004, .003], [.0003, .0035]] : [[.0003, -.0035], [.004, -.003], [.006, 0]], 5)); }); }
    // Level strips along the sides: at the top of the desk, and over the plinth.
    for (const s of [-1, 1]) { const a = s * (H - .001), b = s * (H + .0025); for (const [x1, z] of [[DESK.x, DESK.top - .018], [X1, .175]]) g.box([X0, Math.min(a, b), z], [x1, Math.max(a, b), z + .018]); } g.box([X1, -H, .175], [X1 + .002, H, .193]);
    g.box([X1, -H, DESK.z - .028], [X1 + .002, H, DESK.z]); g.box([DESK.x, -H, open], [DESK.x + .002, H, open + .025]);
    if (!F.far) {
      // Bull's eyes, two signal windows, the peep of two rounds with the push beside it.
      const ring = (y, z, r) => { g.mat(M.bright); g.at(outX(DESK.x, y, z), () => g.turn([[r * 1.35, 0], [r * 1.3, .008], [r, .010], [r, .002]], F.round)); g.mat(M.ink); g.at(outX(DESK.x + .002, y, z), () => g.turn([[r, 0], [.0003, 0]], F.round)); };
      // Fig. 125: windows at the outer corners, under them the peep to the left and the knob to the right.
      for (const z of [1.095, 1.145]) ring(-.25, z, .019); ring(.25, 1.12, .026); g.mat(M.bright); g.at(outX(DESK.x, .25, 1.12), () => g.turn([[.020, 0], [.020, .012], [.012, .018], [.0003, .020]], F.round));
      for (const s of [-1, 1]) { g.mat(M.grey); g.box([DESK.x, s * .25 - .052, 1.205], [DESK.x + .004, s * .25 + .052, 1.290], {bevel: F.bevel}); g.mat(M.bright); for (const z of [1.198, 1.290]) g.box([DESK.x, s * .25 - .060, z], [DESK.x + .008, s * .25 + .060, z + .007]); for (const k of [-1, 1]) g.box([DESK.x, s * .25 + k * .056 - .004, 1.198], [DESK.x + .008, s * .25 + k * .056 + .004, 1.297]); }
      // Bull's eyes in the sides, high by the front and low over the strip.
      for (const s of [-1, 1]) for (const [x, z] of [[.10, 1.335], [.155, .80]]) { const tube = l => g.at(outY(x, s * H, z), () => g.turn(s > 0 ? l : l.map(([r, q]) => [r, -q]).reverse(), F.round)); g.mat(M.bright); tube([[.046, 0], [.044, .008], [.030, .010], [.030, .002]]); g.mat(M.ink); tube([[.030, .003], [.0003, .003]]); }
      // Shafts across, in their bearings with caps and bolts.
      for (const [x, z] of [P, C]) { g.mat(M.steel); g.tube([[x, -H + .006, z], [x, H - .006, z]], .016, seg); for (const s of [-1, 1]) { const a = s * (H - .006), b = s * (H - .046); g.mat(M.cast); g.box([x - .05, Math.min(a, b), z - .035], [x + .05, Math.max(a, b), z + .035], {bevel: F.bevel && .004}); if (F.bolts) { g.mat(M.forged); for (const k of [-1, 1]) upright(x + k * .036, (a + b) / 2, z + .035, [[.010, 0], [.010, .010], [.0003, .012]], 6); } } }
      // Slab with the blocks to which the brushes close, and a white terminal block before it.
      g.mat(M.slate); g.box([.075, -H + .012, .88], [.110, H - .012, 1.10]); g.mat(M.china); g.box([.110, -.10, 1.055], [.150, .10, 1.095], {bevel: F.bevel && .003});
      // The bars behind go down to the cables that come up through the gallery.
      for (const i of CONTACT) { const y = at(i); g.mat(M.copper); g.box([.040, y - .028, .975], [.075, y + .028, 1.055], {bevel: F.bevel}); g.box([-.062, y - .022, .725], [-.042, y + .022, .757]); g.tube([[-.050, y, .755], [-.052, y, .778], [-.044, y, .792], [-.034, y, .796]], .007, F.wire); }
      // Each ends in a lug under a copper plate: three out and three back, from below and on to the board.
      const lug = ([x, y], z) => { g.mat(M.rubber); g.tube([[x, y, 0], [x, y, z - .06]], .0285, F.round / 2 | 0); g.mat(M.copper); upright(x, y, z - .065, [[.0287, 0], [.0287, .035], [.018, .045], [.018, .065]], F.round / 2 | 0); };
      for (const [way, z, i] of [['out', .30, 1], ['back', .36, 2]]) {
        const s = (way === 'out' ? 1 : -1) * p.with.out, y = s * .029, to = at(i); FROM[p.with.from].forEach(x => lug([x, y], z)); g.mat(M.copper);
        g.box([p.with.from === 'aft' ? -.425 : -.232, y - .024, z], [p.with.from === 'aft' ? -.20 : -.015, y + .024, z + .012]); g.box([-.232, Math.min(y, to - .02), z], [-.20, Math.max(y, to + .02), z + .012]); g.box([-.212, to - .02, z + .012], [-.20, to + .02, .745]); g.box([-.212, to - .02, .733], [-.050, to + .02, .745]);
        const down = at(i) - .0675, on = way === 'out' ? .24 : .30; for (const [k, q] of Object.entries(FEET)) if (k.startsWith(way)) lug(q, on); g.mat(M.copper);
        g.box([.048, down - .012, .975], [.060, at(i) - .02, 1.0]); g.box([.048, down - .012, on], [.060, down + .012, .975]);
        for (const [a, b] of way === 'out' ? [[[.048, -.215], [.19, -.045]], [[.135, -.045], [.19, .028]]] : [[[.048, -.080], [.118, .098]], [[.118, .042], [.19, .098]]]) g.box([...a, on], [...b, on + .012]);
      }
      // Sectors beside the levers, with a notch at each end.
      g.mat(M.cast); LEVERS.forEach((_, i) => { const y = at(i), arc = r => range(-28, THROW - 8, 6).map(a => [P[0] + r * Math.sin(a * DEG), P[1] + r * Math.cos(a * DEG)]), [a, b] = [arc(.085), arc(.068)]; g.loft([a.map(([x, z]) => [x, y - .030, z]), b.map(([x, z]) => [x, y - .030, z])], {both: true}); g.loft([-.030, -.024].map(k => a.map(([x, z]) => [x, y + k, z])), {both: true}); flat(g, [P[0], y, P[1]], [P[0] + .076 * Math.sin(12 * DEG), y, P[1] + .076 * Math.cos(12 * DEG)], .02, y - .030, y - .024); });
    }
    // The dial on its stalk: a fan, the needle hung at its foot.
    g.mat(M.cast); g.tube([[0, 0, CROWN - .005], [0, 0, 1.68]], .014, seg); const fan = (r, k) => [...range(-62, 62, F.far ? 4 : 10).map(a => [r * Math.sin(a * DEG), 1.70 + r * Math.cos(a * DEG)]), [k, 1.665], [-k, 1.665]], A = fan(.215, .05), B = fan(.198, .042), up = ([y, z]) => [0, y, z];
    g.loft([A.map(up), A.map(([y, z]) => [.022, y, z])], {closeU: true, flip: true}); g.loft([-.022, 0].map(x => A.map(([y, z]) => [x, y, z])), {closeU: true, flip: true}); g.fill(A, ([y, z]) => [-.022, y, z], {step: 1, flip: true}); g.loft([A.map(([y, z]) => [.022, y, z]), B.map(([y, z]) => [.022, y, z])], {closeU: true, flip: true});
    g.mat(M.paper); g.fill([...B].reverse(), ([y, z]) => [.006, y, z], {step: 1}); g.mat(M.ink); if (!F.far) for (let i = 0; i <= 25; i++) { const a = mix(-55, 55, i / 25) * DEG, q = i % 5 ? .176 : .166, w = .0008; g.quad([.0066, q * Math.sin(a) - w * Math.cos(a), 1.70 + q * Math.cos(a) + w * Math.sin(a)], [0, 2 * w * Math.cos(a), -2 * w * Math.sin(a)], [0, (.19 - q) * Math.sin(a), (.19 - q) * Math.cos(a)], {step: 1, back: true}); }
    p.move('needle', () => { const a = AMP(DAY) * DEG, d = [Math.sin(a), Math.cos(a)], q = (r, w) => [.012, r * d[0] + w * d[1], 1.70 + r * d[1] - w * d[0]]; g.mat(M.ink); g.loft([[q(-.02, -.003), q(-.02, .003)], [q(.182, -.0008), q(.182, .0008)]], {both: true}); });

    LEVERS.forEach((l, i) => {
      const y = at(i), eq = EQ.find(q => q.i === i);
      p.move(`lever-${l}`, () => {
        g.mat(M.sheet); g.tube([[P[0], y, P[1] + (F.far ? 0 : .02)], [P[0], y, TIP - .145]], .016, F.far ? 5 : thick - 2);
        if (!F.far) { eye(g, P[0], y - .020, y + .020, P[1], .0165, .032, F.round); if (!eq) { for (const [a, b] of [[-.019, -.013], [.013, .019]]) flat(g, [P[0] - .002, y, PIN[1] - .012], [P[0] + .002, y, PIN[1] + .014], .046, y + a, y + b); pin(g, PIN[0], y - .023, y + .023, PIN[1], .008, seg); } }
        // The crank behind it, by which the tube is lifted as the lever comes forward.
        if (eq && !F.far) { eye(g, P[0], y + .020, eq.y + .010, P[1], .0165, .030, F.round); flat(g, [P[0] - .024 * Math.cos(HALF), y, P[1] - .024 * Math.sin(HALF)], [UP[0], y, UP[1]], .040, eq.y - .009, eq.y + .009); pin(g, UP[0], eq.y - .030, eq.y + .030, UP[1], .010, seg); }
        // Pear-shaped grip of bright metal under a collar.
        upright(P[0], y, TIP - .150, F.far ? [[.016, 0], [.022, .09], [.0003, .150]] : [[.016, 0], [.021, .001], [.021, .010], [.0165, .012], [.015, .030], [.019, .060], [.0225, .090], [.0225, .115], [.018, .138], [.010, .148], [.0003, .150]], F.near ? 14 : F.far ? 5 : 9);
        if (!F.far) { g.mat(M.bright); for (const z of [P[1] + .24, TIP - .185]) { g.box([P[0] - .040, y - .008, z], [P[0] - .012, y + .008, z + .014]); eye(g, P[0], y - .009, y + .009, z + .007, .0161, .0161, 3); } }
      });
      p.move(`catch-${l}`, () => { if (F.far) return; const x = P[0] - .030; g.mat(M.steel); /* beside the lever as far as the desk, then behind it */ g.tube([[x, y - .031, P[1] + .087], [x, y - .031, P[1] + .19], [x, y, P[1] + .23], [x, y, TIP - .14], [x - .018, y, TIP - .11], [x - .020, y, TIP - .035]], .0055, F.wire); g.box([x - .008, y - .040, P[1] + .070], [x + .008, y - .021, P[1] + .090]); });
      if (eq) return;
      p.move(`rod-${l}`, () => { if (F.far) return; g.mat(M.forged); const a = [PIN[0], y, PIN[1]], b = [CPIN[0], y, CPIN[1]], d = unit(sub(b, a)); eye(g, a[0], y - .010, y + .010, a[2], .0085, .018, F.round); eye(g, b[0], y - .010, y + .010, b[2], .0085, .018, F.round); g.tube([[a[0] + d[0] * .015, y, a[2] + d[2] * .015], [b[0] - d[0] * .015, y, b[2] - d[2] * .015]], .0085, seg); });
      p.move(`arm-${l}`, () => { if (F.far) return; g.mat(M.cast); eye(g, C[0], y - .020, y + .020, C[1], .0165, .032, F.round); for (const s of [-1, 1]) flat(g, [C[0], y, C[1] - .026], [CPIN[0], y, CPIN[1]], .028, y + (s < 0 ? -.019 : .013), y + (s < 0 ? -.013 : .019)); pin(g, CPIN[0], y - .023, y + .023, CPIN[1], .008, seg); g.box([-.014, y - .016, .828], [.010, y + .016, .985], {bevel: F.bevel}); g.mat(M.copper); for (let k = 0; k < (F.near ? 6 : 1); k++) g.box([.010 + k * .005, y - .024, .97 + k * .004], [.010 + k * .005 + (F.near ? .0043 : .029), y + .024, 1.055 - k * .003]); });
    });

    // Overhead: for each outer lever a rocking shaft, an idler and a switch, each hung from the deck.
    const [m, e] = pivots(reach);
    const hang = (x, y, wide = .036) => { g.mat(M.casing); g.box([x - .062, y - wide / 2, HIGH - .062], [x + .062, y + wide / 2, HIGH + .058], {bevel: F.bevel && .006}); g.box([x - .032, y - wide / 2, HIGH + .05], [x + .032, y + wide / 2, head]); g.box([x - .095, y - .045, head - .012], [x + .095, y + .045, head]); if (F.bolts) { g.mat(M.forged); for (const k of [-1, 1]) upright(x + k * .072, y, head - .012, [[.0003, -.010], [.011, -.008], [.011, 0]], 6); } };
    const arm = (x, y, dx, dz, r, half = .009) => { g.mat(M.forged); eye(g, x, y - half - .008, y + half + .008, HIGH, r, r + .018, F.round); const q = Math.hypot(dx, dz); flat(g, [x + dx / q * r, y, HIGH + dz / q * r], [x + dx, y, HIGH + dz], .040, y - half, y + half); pin(g, x + dx, y - half - .021, y + half + .021, HIGH + dz, .010, seg); };
    const fork = (a, b, r) => { // a round rod between two pins, with a sleeve and two cheeks at each end
      const d = unit(sub(b, a)), on = (o, s, q) => o.map((v, k) => v + s * d[k] * q), one = on(a, 1, .055), two = on(b, -1, .055), K = r + .009; g.mat(M.sheet); g.tube([one, two], r, r > .02 ? thick : seg, {caps: true});
      if (F.far) return; for (const [o, i, s] of [[a, one, 1], [b, two, -1]]) { if (r > .02) { g.mat(M.forged); g.tube([i, on(i, s, .115)], r + .007, thick, {caps: true}); } g.mat(M.forged); for (const k of [-1, 1]) flat(g, o, [i[0], o[1], i[2]], r > .02 ? .046 : .026, o[1] + (k < 0 ? -K + .009 - (r > .02 ? .011 : .008) : .010), o[1] + (k < 0 ? -.010 : K - .009 + (r > .02 ? .011 : .008))); }
    };
    for (const {k, x, y, low, top} of EQ) {
      const s = [x, HIGH], pinAt = (X, q) => [X - BACK, low + q * .03, LOW], drop = HIGH - LOW;
      if (!F.far) { if (k === 'a') hang(x, (y + low + .023) / 2, .076); else { hang(x, y - .062); hang(x, low + .085); } hang(m, low + .085); for (const q of [-1, 1]) hang(e, low + q * .134, .030); }
      // The shaft is a tube, open at the end where the arm is keyed on.
      p.move(`shaft-${k}`, () => { g.mat(M.steel); g.tube([[x, y - .02, HIGH], [x, low + .012, HIGH]], .045, thick, {caps: true}); if (F.far) return; g.mat(M.forged); g.at(outY(x, y, HIGH), () => g.turn([[.045, -.042], [.056, -.034], [.060, -.028], [.060, .026], [.057, .030], [.034, .030], [.034, -.018]], F.round)); g.mat(M.ink); g.at(outY(x, y, HIGH), () => g.turn([[.034, -.017], [.0003, -.017]], F.round));
        g.mat(M.forged); flat(g, [x + .055 * Math.cos(HALF), y, HIGH - .055 * Math.sin(HALF)], [top[0], y, top[1]], .042, y - .009, y + .009); pin(g, top[0], y - .030, y + .030, top[1], .010, seg); arm(x, low + .03, -BACK, -drop, .045); void s; });
      p.move(`idler-${k}`, () => { if (F.far) return; g.mat(M.steel); g.tube([[m, low - .055, HIGH], [m, low + .110, HIGH]], .020, seg, {caps: true}); for (const q of [-1, 1]) arm(m, low + q * .03, -BACK, -drop, .020, .006); });
      p.move(`tube-${k}`, () => fork([UP[0], y, UP[1]], [top[0], y, top[1]], .0225));
      p.move(`rod-fore-${k}`, () => fork(pinAt(x, 1), pinAt(m, 1), .013)); p.move(`rod-aft-${k}`, () => fork(pinAt(m, -1), pinAt(e, -1), .013));
      // The equalising switch: a blade of leaves on the shaft, between two sets of clips on a slab, in a case that is open below the shaft.
      p.move(`switch-${k}`, () => { g.mat(M.steel); g.tube([[e, low - .153, HIGH], [e, low + .153, HIGH]], .016, seg, {caps: true}); if (F.far) return; arm(e, low - .03, -BACK, -drop, .016, .006); g.mat(M.rubber); g.at(outY(e, low + .012, HIGH), () => g.turn([[.0165, 0], [.030, 0], [.030, .090], [.0165, .090]], F.round)); g.mat(M.copper); for (const v of [.030, .084]) g.box([e - .028, low + v - .005, HIGH - .200], [e + .028, low + v + .005, HIGH - .028]); g.box([e - .012, low + .035, HIGH - .11], [e + .012, low + .079, HIGH - .09]); });
      if (F.far) continue;
      g.mat(M.slate); g.box([e - .10, low + .005, HIGH - .285], [e + .10, low + .112, HIGH - .262]); g.mat(M.copper); for (const v of [.030, .084]) for (const q of [-1, 1]) for (let j = 0; j < (F.near ? 3 : 1); j++) { const a = low + v + q * (.0055 + j * .004), b = a + q * .0034; g.box([e - .024, Math.min(a, b), HIGH - .262], [e + .024, Math.max(a, b), HIGH - .175 - j * .008]); }
      g.mat(M.casing); for (const q of [-1, 1]) g.box([e - .085, low + q * .134 - .006, HIGH - .29], [e + .085, low + q * .134 + .006, HIGH - .02]); g.box([e - .10, low - .14, HIGH - .292], [e + .10, low + .14, HIGH - .285]);
    }
    void stud; void grip;
  },
};
