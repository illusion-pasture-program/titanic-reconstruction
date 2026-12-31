// The wireless rooms on the boat deck: operating room, silent room, bedroom of the operators.
//
// The after wall of the operating room, with all that stands before it, is read from her one
// photograph (st0378, Father Browne; a double exposure: the places here are those of the first)
// by the camera in crew/photos/marconi.json. That camera is sure to about 5 % in size. What the
// plate does not show, the other walls, the ceiling, the desk below its top, follows the sister
// room (AWA Review 25, 2012, Fig. 2, Olympic 1911) or is inferred, and each part says so. The
// silent room is after the wreck, as the same article tells it.
//
// Walls: NARA 5722336, boat deck. Every lead below runs from a joint of one object to a joint
// of another, or into a bushing whose other side is named in LEADS.
import {roomOf} from '../plan.mjs';
import {place} from '../core.mjs';
import {between} from '../steel.mjs';
import {BELL, PARTITION, TUBES, between as stretch, downward} from '../purser-tube.mjs';
import {take} from '../claims.mjs';
import {sheet} from '../rooms/restaurant-lib.mjs';
import {flex} from '../props/_marconi.mjs';

export const OPERATING = 'boat-marconi', SILENT = 'boat-silent', BEDROOM = 'boat-wireless-bedroom';
const PI = Math.PI, ST = 'st0378 (Father Browne, Titanic, 11 April 1912)', AWA = 'AWA Review 25 (2012)', NARA = 'NARA 5722336, boat deck';
// Rise of the ceiling lining, where the lamps of runs/lights.json hang; the lining's thickness;
// the second wall of the silent room, .2 inside the first on the plan.
const TOP = 2.406, LINE = .030, DEEP = .200;
// Read in the plate: joints of the boards on the after wall, a strip .035 broad over each.
export const JOINTS = [-.268, .259, .755], PITCH = .512, STRIP = .035;
// The partitions of front.mjs are .045 thick to one side of the line of the plan: forward and
// starboard walls are lined clear of them.
const THICK = .050, A = 169.997 + LINE, F = 172.933 - THICK, S = -1.042 + THICK, P = 1.347 - LINE;
export const DESK = {top: 29.285, front: 171.02, thick: .034}, SHELF = {y: [S, -.20], x: A + .245, top: 30.025, thick: .028};
const DOOR = {silent: [171.961, 172.731], bed: [171.785, 172.555], fore: [.317, 1.087], hi: 2.02};

export function before() { take('marconi', [OPERATING, SILENT, BEDROOM].flatMap(id => ['wall', 'ceiling', ...id === BEDROOM ? [] : ['things']].map(p => `cabins/boat/${id}#${p}`))); }

export const views = {
  'marconi-door': {name: 'Wireless room, from its door', group: 'Marconi rooms', eye: [172.85, .70, 30.12], target: [170.1, .20, 29.65], fov: 78},
  'marconi-port-after': {name: 'Wireless room, the port after corner', group: 'Marconi rooms', eye: [171.9, -.55, 30.1], target: [170.2, 1.1, 29.75], fov: 70},
  'marconi-starboard-after': {name: 'Wireless room, the starboard after corner', group: 'Marconi rooms', eye: [171.9, .85, 30.1], target: [170.2, -.8, 29.7], fov: 70},
  'marconi-port-fore': {name: 'Wireless room, the port forward corner', group: 'Marconi rooms', eye: [171.15, -.6, 30.1], target: [172.8, 1.1, 29.7], fov: 78},
  'marconi-starboard-fore': {name: 'Wireless room, the starboard forward corner', group: 'Marconi rooms', eye: [171.15, .9, 30.1], target: [172.8, -.8, 29.7], fov: 78},
  'marconi-silent': {name: 'Silent room, from its door', group: 'Marconi rooms', eye: [172.45, 2.2, 30.1], target: [170.6, 2.2, 28.9], fov: 78},
  'marconi-silent-back': {name: 'Silent room, towards the door', group: 'Marconi rooms', eye: [170.45, 3.4, 30.1], target: [172.2, 1.7, 29.2], fov: 78},
  'marconi-bedroom': {name: 'Bedroom of the wireless operators', group: 'Marconi rooms', eye: [172.6, -1.35, 30.1], target: [170.4, -2.6, 29.3], fov: 78},
};

// The leads that are drawn, with both ends. `bushing`: a hole through the partition between the
// two rooms; what stands or will stand behind it is said in words.
export const LEADS = [
  ['aerial', 'the aerial’s lead in the trunk over the room (runs/bridge.json, signal/aerial-lead)', 'valve receiver, aerial'],
  ['aerial to the tuner', 'valve receiver, aerial', 'tuner, aerial'],
  ['battery of the valves', 'battery box 1, plug', 'valve receiver, battery'],
  ['charging', 'battery box 2, plug', 'charging switchboard, battery'],
  ['lamp', 'charging panel, mains', 'lamp bracket, cord'],
  ['spark, port side', 'coil, left pillar', 'socket 1'],
  ['spark, starboard side', 'coil, right pillar', 'socket 2'],
  ['socket 1', 'socket 1, back', 'bushing to the jigger (silent room, waiting)'],
  ['socket 2', 'socket 2, back', 'bushing to the jigger (silent room, waiting)'],
  ['coil feed', 'charging panel, coil', 'coil, primary'],
  ['detector', 'tuner, detector', 'detector, aerial'],
  ['key', 'key, line', 'relay key, key'],
  ['relay key', 'relay key, power', 'bushing to the transformer (silent room, waiting)'],
  ['motor', 'starter, motor', 'motor-generator, mains'],
  ['mains', 'the ship’s circuit (runs/electrical.json, el/bridge/cable/marconi)', 'starter, mains'],
];

export default function marconi(s) {
  const r = roomOf(OPERATING), Z = x => r.floor(x);
  s.part({id: 'marconi', name: 'Marconi rooms', parent: s.byId.has('front/quarters') ? 'front/quarters' : 'ship', material: 'store/enamel-white', evidence: `${NARA}; ${ST}; ${AWA}`, status: 'measured'});
  const part = (n, o, draw) => s.part({id: 'marconi/' + n, parent: 'marconi', material: 'store/enamel-white', ...o}, g => { const was = g.step; g.step = Math.min(was, .25); draw(g); g.step = was; });
  // From p to q along a wall, the room on the left: x along, y into the room, z up from the floor.
  const wall = (g, p, t, draw) => { const l = Math.hypot(t[0] - p[0], t[1] - p[1]), e = [(t[0] - p[0]) / l, (t[1] - p[1]) / l], z = Z(p[0]); g.at({X: [e[0], e[1], (Z(t[0]) - z) / l], Y: [-e[1], e[0], 0], Z: [0, 0, 1], o: [p[0], p[1], z], flip: false}, () => draw(l)); };
  // Flush boards with a flat strip over each joint, and a plain skirting.
  const boards = (g, l, ops, at) => {
    g.mat('store/enamel-white'); sheet(g, l, TOP + .004, ops);
    for (const u of at) if (u > .03 && u < l - .03) { const o = ops.find(o => u > o.a - .06 && u < o.b + .06); g.box([u - STRIP / 2, 0, o ? o.hi + .06 : .10], [u + STRIP / 2, .0035, TOP], {bevel: .0012, skip: '-y-z+z'}); }
    let from = 0; for (const o of [...ops].sort((x, y) => x.a - y.a).concat({a: l + .05, b: l})) { const to = o.a - .05; if (to - from > .02) g.box([from, 0, 0], [to, .014, .100], {bevel: .004, skip: '-y-z'}); from = o.b + .05; }
  };
  const every = (l, from = PITCH / 2) => Array.from({length: Math.ceil(l / PITCH)}, (_, i) => from + i * PITCH);

  part('after', {name: 'After wall of the wireless room', evidence: `${ST}; ${NARA}`, status: 'photograph', note: 'Flush boards, white, with a narrow flat strip over each joint: joints at y -.27, .26 and .76, within .02. A strip .08 broad in the starboard corner. No framed panels. The skirting is under the desk and inferred.'}, g => {
    wall(g, [A, P], [A, S], l => { boards(g, l, [], JOINTS.map(y => P - y)); g.box([l - .08, 0, .1], [l, .012, TOP], {bevel: .003, skip: '-y-z+z'}); });
  });
  part('walls', {name: 'Other walls of the wireless room', evidence: `${NARA}; boards after the after wall in ${ST}`, status: 'inferred', note: 'Walls and doors by the plan. Boards at the same pitch as in the plate, which shows only the after wall.'}, g => {
    const door = ([lo, hi], base, sign) => ({a: sign > 0 ? lo - base : base - hi, b: sign > 0 ? hi - base : base - lo, lo: 0, hi: DOOR.hi});
    wall(g, [A, S], [F, S], l => boards(g, l, [door(DOOR.bed, A, 1)], every(l)));
    wall(g, [F, S], [F, P], l => boards(g, l, [door(DOOR.fore, S, 1)], every(l)));
    wall(g, [F, P], [A, P], l => boards(g, l, [door(DOOR.silent, F, -1)], every(l, l - PITCH * 5.3)));
  });
  part('silent-walls', {name: 'Second wall of the silent room', evidence: `${NARA}: a second line about .2 m inside all four walls`, status: 'measured', note: 'The lines of the plan are measured. The filling against sound and the finish of the boards are inferred.'}, g => {
    const x0 = 169.997 + DEEP, x1 = 172.933 - DEEP, y0 = 1.347 + DEEP, y1 = 3.843 - DEEP, o = {a: DOOR.silent[0] - x0, b: DOOR.silent[1] - x0, lo: 0, hi: DOOR.hi};
    wall(g, [x0, y1], [x0, y0], l => boards(g, l, [], every(l))); wall(g, [x1, y0], [x1, y1], l => boards(g, l, [], every(l))); wall(g, [x1, y1], [x0, y1], l => boards(g, l, [], every(l))); wall(g, [x0, y0], [x1, y0], l => { boards(g, l, [o], every(l));
      // The doorway goes through both walls.
      const d = DEEP - .05; g.quad([o.a, -d, 0], [0, d, 0], [0, 0, o.hi], {}); g.quad([o.b, 0, 0], [0, -d, 0], [0, 0, o.hi], {}); g.quad([o.a, -d, o.hi], [0, d, 0], [o.b - o.a, 0, 0], {}); });
  });
  part('bedroom-walls', {name: 'Walls of the operators’ bedroom', evidence: `${NARA}; boards after the wireless room in ${ST}`, status: 'inferred'}, g => {
    const y0 = -3.033 + THICK, y1 = -1.042 - THICK, o = {a: F - DOOR.bed[1], b: F - DOOR.bed[0], lo: 0, hi: DOOR.hi};
    wall(g, [A, y1], [A, y0], l => boards(g, l, [], every(l))); wall(g, [A, y0], [F, y0], l => boards(g, l, [], every(l))); wall(g, [F, y0], [F, y1], l => boards(g, l, [], every(l))); wall(g, [F, y1], [A, y1], l => boards(g, l, [o], every(l)));
  });
  part('ceilings', {name: 'Ceilings of the Marconi rooms', evidence: `No picture shows them. Height by the house of ${NARA}`, status: 'inferred', note: 'Flush lining under the roof beams with strips at the frames of the hull. The beams of this roof are not in the list of the steel. The skylight that the wreck shows over the wireless room is not drawn: the plan has the aerial trunk there.'}, g => {
    for (const [y0, y1, x0, x1] of [[S, P, A, F], [1.347 + DEEP, 3.843 - DEEP, 169.997 + DEEP, 172.933 - DEEP], [-3.033 + THICK, -1.042 - THICK, A, F]]) {
      g.fill([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ([x, y]) => [x, y, Z(x) + TOP], {flip: true, step: .35});
      for (const {x} of between(x0 + .1, x1 - .1)) g.box([x - .035, y0, Z(x) + TOP - .006], [x + .035, y1, Z(x) + TOP + .002], {bevel: .002, skip: '+z-y+y'});
    }
  });
  part('desk', {name: 'Desk of the wireless room', material: 'store/mahogany-dark', evidence: `${ST} for the top, dark, polished, from wall to wall; ${AWA}, Fig. 2 (Olympic) for the drawers with cup pulls under it`, status: 'photograph', note: 'Height .76, assumed in the camera’s scale; depth within .1. Drawers and ends are from the sister room; the plate ends above them.'}, g => {
    const {top, front, thick} = DESK, low = top - thick, ends = [[S, S + .40], [.72, P]]; g.box([A, S, low], [front, P, top], {bevel: .006, skip: '-x-y+y'});
    for (const [y0, y1] of ends) { g.box([A + .02, y0, Z(170.5) + .07], [front - .06, y1, low], {bevel: .002, skip: '+z'}); g.box([A + .02, y0, Z(170.5)], [front - .10, y1, Z(170.5) + .07], {skip: '+z-z'}); }
    // Apron with a drawer between the pedestals, and four drawers in each of these.
    g.box([front - .085, S + .40, low - .125], [front - .062, .72, low], {bevel: .002}); const drawer = (y0, y1, z0, z1) => { g.mat('store/mahogany-dark'); g.box([front - .061, y0, z0], [front - .050, y1, z1], {bevel: .003, skip: '-x'}); g.mat('store/brass-polished'); const y = (y0 + y1) / 2, z = (z0 + z1) / 2, X = front - .050, n = 8, w = .042; g.loft(Array.from({length: 7}, (_, j) => { const t = j / 6 * PI / 2; return Array.from({length: n + 1}, (_, i) => { const a = PI * i / n; return [X + .022 * Math.sin(t) * Math.sin(a), y - w * Math.cos(a) * (.55 + .45 * Math.sin(t)), z + .014 - .030 * (1 - Math.cos(t))]; }); }), {both: true}); };
    drawer(S + .42, .70, low - .113, low - .012); for (const [y0, y1] of ends) { const h = low - .012 - Z(170.5) - .085, n = 4; for (let i = 0; i < n; i++) drawer(y0 + .015, y1 - .015, Z(170.5) + .085 + h * i / n, Z(170.5) + .085 + h * (i + 1) / n - .010); }
  });
  part('shelf', {name: 'Shelf of the battery boxes', material: 'store/enamel-white', evidence: ST, status: 'photograph', note: 'From the starboard wall to y -.20, 1.50 over the floor, a bracket near its free end.'}, g => {
    const [y0, y1] = SHELF.y, z = SHELF.top; g.box([A, y0, z - SHELF.thick], [SHELF.x, y1, z], {bevel: .003, skip: '-x'}); g.box([SHELF.x - .012, y0, z - .055], [SHELF.x + .004, y1, z - .004], {bevel: .002});
    for (const y of [y1 - .05, y0 + .06]) for (const k of [-.010, .010]) { const pts = [[A, z - SHELF.thick], [SHELF.x - .02, z - SHELF.thick], [SHELF.x - .05, z - .075], [A + .06, z - .20], [A, z - .24]]; g.fill(pts, ([x, h]) => [x, y + k, h], {flip: k > 0}); if (k > 0) for (let i = 1; i < 4; i++) { const [u, v] = [pts[i], pts[i + 1]]; g.loft([[[u[0], y - k, u[1]], [v[0], y - k, v[1]]], [[u[0], y + k, u[1]], [v[0], y + k, v[1]]]], {both: true}); } }
  });
  part('tubes', {name: 'Pneumatic tubes to the enquiry office', material: 'store/brass-lacquered', evidence: `${ST}: the bell mouths, the sweep to starboard; ${AWA}, Fig. 3 for the clamps; British inquiry, questions 16644 to 16647`, status: 'photograph', note: 'One swept tube with a bell mouth, seen twice in the double exposure, and beside it an upright one with a plain lip .12 lower, on a common bend. Tubes .076 across, inferred within .01. A third seems to stand beyond them, .09 further: the suction pipe to the pump, by P. Stephenson; it is drawn with the pump (trades/purser-tube.mjs), through the after wall. Out of the plate they run under the ceiling through the bedroom into the starboard passage; from there on they are drawn by trades/purser-tube.mjs, line by ship/purser-tube.mjs.', net: ['signal/message-tube/1', 'signal/message-tube/2']}, g => {
    // Centre of the common bend at z 30.14: .025 lower and .04 smaller than read, for under the
    // inferred ceiling the outer tube has no more room.
    for (const [i, {x, y, mouth, h, bell}] of TUBES.entries()) {
      g.mat('store/brass-dull'); g.tube(stretch(downward(i), null, [1, PARTITION]), .038, 16); g.mat('store/brass-satin');   // brown where no hand reaches, as in trades/purser-tube.mjs
      // The upright tube: plain end with a lip, a collar over it, and a bar to the port wall.
      if (!bell) { g.at(place(x, y, mouth), () => { g.turn([[.042, -.006], [.043, -.003], [.042, .002], [.038, .003]].reverse(), 24); g.mat('store/void'); g.turn([[.037, -.003], [0, -.003]].reverse(), 16); g.mat('store/brass-satin'); }); for (const z of [29.906, 30.017]) g.at(place(x, y, z), () => g.turn([[.038, -.012], [.0425, -.011], [.0425, .011], [.038, .012]], 20)); g.box([x - .010, y + .036, 30.009], [x + .010, P + .002, 30.025], {bevel: .001}); }
      else g.at(place(x, y, mouth), () => { g.turn([[BELL - .001, -.055], [BELL, -.053], [BELL - .0025, -.045], [.046, -.022], [.0395, 0], [.0395, .02], [.038, .021]].reverse(), 24); g.mat('store/void'); g.turn([[.037, -.02], [0, -.02]].reverse(), 16); });
      for (const yy of [.10, S + .06, S - .12, -1.55]) g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, yy, h], flip: false}, () => { g.mat('store/brass-satin'); g.turn([[.038, -.014], [.042, -.013], [.042, .013], [.038, .014]], 16); });
      if (!bell) for (const yy of [.10, -1.55]) g.box([x - .012, yy - .012, h + .038], [x + .012, yy + .012, Z(x) + TOP], {bevel: .001});
    }
  });
  let J;
  part('things', {name: 'Apparatus of the wireless room', material: 'store/mahogany', evidence: `${ST}; ${AWA}`, status: 'photograph', note: 'Places read in the plate, first exposure, within .03 athwart and .1 fore and aft. The charging switchboard and the relay key are by the makers’ practice, inferred.'}, g => {
    const put = (n, x, y, z, turn = 0, more = {}) => g.put('prop/marconi-' + n, x, y, z, turn, more), D = DESK.top, W = A + .001;
    const o = {clock1: put('clock', W, -.07, 30.70, 0, {with: {hour: 4.87}}), clock2: put('clock', W, .46, 30.70, 0, {with: {hour: 10.05}}), box1: put('battery-box', 170.150, -.4325, SHELF.top), box2: put('battery-box', 170.150, -.761, SHELF.top),
      lamp: put('lamp', W, .125, 30.04), detector: put('detector', W, .062, 29.73), socket1: put('socket', W, .585, 29.745), socket2: put('socket', W, .85, 29.745), receiver: put('valve-receiver', 170.42, -.48, D), tuner: put('tuner', 170.44, .05, D), coil: put('coil', 170.49, .713, D),
      panel: put('charging-panel', 170.60, P - .001, 29.92, -PI / 2), starter: put('starter', 171.02, P - .001, 29.75, -PI / 2), board: put('charging-switchboard', 170.75, S + .001, 30.13, PI / 2), key: put('key', 170.82, .885, D), key2: put('key', 170.82, 1.07, D), relay: put('relay-key', 170.88, -.80, D)};
    put('basket', 170.585, 1.203, D); put('pad', 170.735, .690, D, .02, {with: {sheets: 95}}); put('pad', 170.905, .610, D, -.03, {with: {sheets: 80}}); put('pad', 170.80, -.36, D, .25, {with: {sheets: 12}}); put('chair', 171.36, .06, Z(171.36), PI);
    J = Object.fromEntries(Object.entries(o).filter(([k]) => !/clock/.test(k)).map(([k, v]) => [k, g.joints(v)]));
  });
  let M;
  part('silent-things', {name: 'Apparatus of the silent room', material: 'store/black-paint', evidence: `${AWA}, Figs 46 to 48, the wreck in 2001 and 2005`, status: 'inferred', note: 'The motor-generator stands fore and aft beside the partition to the wireless room, its disc discharger at the after end. Its place is read from drawings of the wreck, within .2. The other apparatus of this room waits for its makers: crew/props/list.json.'}, g => { M = g.joints(g.put('prop/marconi-generator', 171.27, 1.890, Z(171.27), 0)); });
  part('leads', {name: 'Leads of the wireless room', material: 'store/rubber-black', evidence: `${ST} for the loops under the shelf, the cord of the lamp, the leads of the coil and of the sockets; the rest by the working of the set, ${AWA}`, status: 'photograph', note: LEADS.map(([n, a, b]) => `${n}: ${a} to ${b}`).join('. ') + '.'}, g => {
    const w = A + .010, D = DESK.top + .006, run = (r0, ...p) => flex(g, p, r0), hole = (x, y, z, r0) => { g.mat('store/porcelain'); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, y, z], flip: false}, () => g.turn([[r0 * 2.4, 0], [r0 * 2.4, .006], [r0 * 1.7, .012], [r0, .013]], 14)); };
    // Loops of the plug cords, .12 across, hang under the shelf.
    const c = SHELF.x + .025, f1 = J.box1.flex, f2 = J.box2.flex, loop = (y, z, k = 1) => Array.from({length: 9}, (_, i) => { const t = PI * (1.5 + k * i / 4); return [c + .006 * i / 4, y + .058 * Math.cos(t), z + .058 * Math.sin(t)]; });
    run(.0038, f1, [f1[0] + .03, f1[1] + .02, f1[2] - .06], [c, f1[1] + .05, 30.02], ...loop(-.38, 29.945), [c, -.52, 29.86], [c + .01, -.62, 29.80], [170.36, -.72, 29.62], J.receiver.battery.map((v, i) => v + [0, -.05, .06][i]), J.receiver.battery);
    run(.0038, f2, [f2[0] + .03, f2[1], f2[2] - .07], [c, f2[1] + .04, 30.01], ...loop(-.62, 29.95, -1), [170.42, -.86, 29.93], [170.60, S + .05, 30.02], J.board.battery.map((v, i) => v + [0, .03, -.04][i]), J.board.battery);
    // Aerial: from the trunk along the ceiling, down the starboard corner, for the wall over the
    // shelf is bare in the plate, along under the shelf and plumb down at y -.33, as hers.
    const t = [171.465, .153, Z(171.465) + TOP]; const under = (x, y, d) => [x, y, Z(x) + TOP - d]; run(.0032, t, under(171.38, .10, .012), under(171.10, -.25, .012), under(170.80, -.62, .012), under(170.50, S + .04, .012), under(170.46, S + .008, .05), [170.46, S + .008, 30.62], [170.36, S + .008, 30.50], [w + .02, S + .015, 30.44], [w + .008, S + .025, 30.38], [w + .008, S + .025, 30.02], [w, S + .035, SHELF.top - .060], [w, S + .09, SHELF.top - .070], [w, -.60, SHELF.top - .070], [w, -.36, SHELF.top - .070], [w, -.33, SHELF.top - .10], [w, -.33, 29.80], [w + .01, -.36, 29.56], J.receiver.aerial); g.mat('store/porcelain'); g.at(place(t[0], t[1], t[2] - .02), () => g.turn([[.004, 0], [.022, .002], [.028, .020]], 16));
    run(.0025, J.receiver.aerial, [w + .05, -.42, J.receiver.aerial[2] + .06], [w + .06, -.25, J.tuner.aerial[2] + .05], J.tuner.aerial); run(.0025, J.tuner.detector, [w + .16, .16, J.tuner.detector[2] + .05], J.detector.aerial.map((v, i) => v + [.03, 0, -.02][i]), J.detector.aerial);
    // Lamp: a thin cord in one sag to the panel on the port wall.
    const m = J.panel.mains, l = J.lamp.cord; run(.0022, l, [w + .01, .30, 29.93], [w + .015, .56, 29.885], [w + .02, .85, 29.90], [w + .03, 1.10, 29.98], [w + .04, 1.27, 30.00], [170.20, P - .006, 29.92], [170.34, P - .006, 29.68], [m[0] - .02, P - .02, 29.525], [m[0], m[1], m[2] - .03], m);
    // Coil to the sockets, sockets to the bushings.
    const s1 = J.socket1.plug, s2 = J.socket2.plug, a = J.coil.left, e = J.coil.right; run(.0030, a, [a[0] - .06, a[1] + .02, a[2] + .10], [w + .10, a[1] + .06, 29.72], s1); run(.0030, e, [e[0] - .08, e[1], e[2] + .08], [w + .10, e[1], 29.70], s2);
    const from = (k, y) => [w + .012, y + .055, 29.705 + k]; for (const [y, x, z] of [[.585, 170.20, 30.03], [.85, 170.20, 29.95]]) { run(.0062, from(0, y), [w + .05, y + .16, z - .22], [w + .11, 1.02 + (y - .585) * .3, z - .13], [170.17, 1.23, z - .03], [x, P + .01, z]); hole(x, P, z, .0062); }
    // The plate shows a lead square down the wall at y .74 behind the coil. That it comes from
    // the charging panel is inferred: its level part merges with the cord of the lamp.
    const q0 = J.panel.coil, cf = J.coil.feed; run(.0030, q0, q0.map((v, i) => v + [0, -.01, -.05][i]), [q0[0] - .02, P - .02, 29.520], [170.35, P - .006, 29.62], [170.12, P - .006, 29.80], [w, 1.24, 29.868], [w, 1.00, 29.868], [w, .768, 29.880], [w, .746, 29.874], [w, .738, 29.85], [w, .738, 29.62], [w + .02, .76, D + .10], [170.20, 1.02, D + .03], [170.42, 1.09, D + .03], cf.map((v, i) => v + [0, .04, -.02][i]), cf);
    // Keys: along the back of the desk before the instruments; relay key to the silent room.
    const k = J.key.line, n = J.relay.key; run(.0030, k, [k[0] - .04, k[1], D + .02], [170.70, .74, D], [170.655, .40, D], [170.65, .0, D], [170.66, -.45, D], [170.76, -.70, D + .05], n);
    const p = J.relay.power; run(.0050, p, [p[0] - .06, p[1] + .05, D + .05], [170.69, -.55, D + .002], [170.675, .0, D + .002], [170.675, .40, D + .002], [170.71, .80, D + .002], [170.73, 1.10, D + .002], [170.74, P - .03, D + .02], [170.74, P + .01, D + .035]); hole(170.74, P, D + .035, .005);
    // Starter: motor lead through both walls to the machine; the ship's circuit rises to it.
    const u = J.starter.motor, v = J.starter.mains; run(.0065, u, [u[0], P - .012, u[2] - .08], [u[0], P + .02, u[2] - .16], [u[0], 1.45, u[2] - .30], [u[0], 1.560, 29.10], [M.mains[0], 1.562, 28.80], [M.mains[0], 1.580, M.mains[2] - .04], [M.mains[0], M.mains[1] - .03, M.mains[2] - .055], [M.mains[0], M.mains[1], M.mains[2] - .03], M.mains);
    g.mat('store/brass-lacquered'); g.at(place(171.9, 2.2, Z(171.9)), () => g.turn([[.040, 0], [.040, .005], [.018, .008], [.016, .022], [.009, .024]], 18));
    run(.0080, [171.9, 2.2, Z(171.9) - .01], [171.9, 2.2, Z(171.9) + .030], [171.9, 2.05, 28.56], [171.9, 1.70, 28.56], [171.88, 1.565, 28.62], [171.6, 1.56, 28.80], [v[0] + .1, 1.56, 29.15], [v[0], 1.45, v[2] - .28], [v[0], P + .02, v[2] - .15], [v[0], P - .012, v[2] - .08], v);
  });
}
