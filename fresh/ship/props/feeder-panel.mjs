// One of the 25 panels of the feeder switchboard, with two ways. After H1535 and Fig. 126.
//
// The way of the current, from below: bus bar behind the slab, foot of the fuse, fuse in
// its porcelain carrier, block above it, ammeter, coil of the cut-out, brush, upper block,
// lug of the feeder. x 0 is the face of the slab, the panel is .537 wide.
import {mix} from '../core.mjs';
import {works} from '../works.mjs';
import {M, FORM, DEG, range, outX, outY, stud, pin, eye, grip, flat, strip, instrument, needle, reads, along} from './_switch-kit.mjs';

export const WIDE = .537, WAY = .1475, MOST = 600; // width; each way from the middle (labels at .275 of the pitch); end of the scale
export const LUG = [.03, 2.09], BARS = {light: [-.36, .96], power: [-.20, .55]}; // x and z: Fig. 122
const y = {a: -WAY, b: WAY}, WAYS = ['a', 'b'], NIGHT = 260; // amperes that the needles show by day
// The cut-out. Closed, the crank of its handle stands 6 degrees before the dead point. Heights and
// depths of box, cheek, grip and coil: H1535 through its camera (fresh/out/switchboard/upper.mjs).
const PH = [.17, 1.80], PB = [.06, 1.80], CP = [.1396, 1.8397], BP = [.075, 1.90], OPEN = 70, BOX = {x: .15, z: [1.94, 2.05]};
const FUSE = [.98, 1.255], DIAL = {z: 1.52, R: .08, deep: .165}, CHANGE = .765, JAW = .19; // the level link by which the two bars are joined

const parts = {}, links = [], drives = {};
for (const w of WAYS) {
  const v = y[w];
  Object.assign(parts, {
    [`handle-${w}`]: {turn: [0, 1, 0], at: [PH[0], v, PH[1]]}, [`brush-${w}`]: {turn: [0, 1, 0], at: [PB[0], v, PB[1]]},
    [`link-${w}`]: {rod: [[`handle-${w}`, [CP[0], v, CP[1]]], [`brush-${w}`, [BP[0], v, BP[1]]]]},
    [`fuse-${w}`]: {slide: [1, 0, 0]}, [`needle-${w}`]: {turn: [-1, 0, 0], at: [DIAL.deep - .012, v, DIAL.z - DIAL.R * .32], zero: reads(NIGHT, MOST)},
  });
  links.push({rod: [`handle-${w}`, `brush-${w}`], pins: [[CP[0], v, CP[1]], [BP[0], v, BP[1]]]});
  drives[`cut-out-${w}`] = {part: `handle-${w}`, unit: 'degrees', from: 0, to: OPEN, rest: 0, secs: .4, by: 'its handle, or the coil when the current is too great'};
  drives[`fuse-${w}`] = {part: `fuse-${w}`, unit: 'metres', from: 0, to: .22, rest: 0, secs: 1.2, by: 'by hand, the way being dead'};
  drives[`amps-${w}`] = {part: `needle-${w}`, unit: 'degrees', from: -45, to: 45, rest: reads(NIGHT, MOST), secs: 1, by: 'the current of the way'};
}
const {'cut-out-a': main, ...others} = drives;
const base = {parts, links, driver: main, drives: others};
const turned = {...base, parts: {...parts, change: {slide: [1, 0, 0]}}, drives: {...others, change: {part: 'change', unit: 'metres', from: 0, to: .22, rest: 0, secs: 1.5, by: 'by hand: drawn out, the lighting bar and the power bar are parted'}}};
const touch = WAYS.flatMap(w => [
  [`handle-${w}`, 'frame', 'its pin in the bracket', {at: [PH[0], y[w], PH[1]], r: .03}], [`brush-${w}`, 'frame', 'its pin in the bracket', {at: [PB[0], y[w], PB[1]], r: .035}],
  [`link-${w}`, `handle-${w}`, 'pin of the toggle', {at: [CP[0], y[w], CP[1]], r: .02, on: `handle-${w}`}], [`link-${w}`, `brush-${w}`, 'pin of the toggle', {at: [BP[0], y[w], BP[1]], r: .02, on: `brush-${w}`}],
  [`brush-${w}`, 'frame', 'the brush lies on its block', {at: [.04, y[w], 1.935], r: .05}],
  [`fuse-${w}`, 'frame', 'blades in the spring clips above', {at: [.035, y[w], FUSE[1]], r: .06}], [`fuse-${w}`, 'frame', 'and below', {at: [.035, y[w], FUSE[0]], r: .06}],
]);
const plainWorks = works({...base, touch}), changeWorks = works({...turned, touch: [...touch, ['change', 'frame', 'blades in the jaw to the left', {at: [.045, -JAW, CHANGE], r: .06}], ['change', 'frame', 'and to the right', {at: [.045, JAW, CHANGE], r: .06}]]});

export default {
  name: 'feeder-panel', label: 'Panel of the feeder switchboard, two ways',
  evidence: 'H1535 (Olympic) for every piece on the face; The Shipbuilder 1911, p0303 and Figs. 122 and 126: 25 panels of black polished slate by Dorman & Smith, fuses, automatic cut-outs and ammeters, bars behind',
  status: 'sister', ship: 'Olympic',
  note: 'Heights read from H1535 with the pitch of .537 m taken from the number of panels in the length of the gallery. Inferred: the toggle and brush inside the cut-out, what is behind the slab, the scale to 600 A, and that the level link on every third panel joins the bar for light to that for power: the text says that they can be joined, the photograph shows a link of two jaws with a white loop, but not what lies behind it.',
  mount: 'floor', budget: 14000, wear: 1, material: M.slate,
  options: {form: 'plain', change: false},
  forms: {near: {with: {form: 'near'}, at: 3.2}, far: {with: {form: 'far'}, at: 11}},
  joints: {'way-a': [LUG[0], y.a, LUG[1]], 'way-b': [LUG[0], y.b, LUG[1]], light: [BARS.light[0], 0, BARS.light[1]], power: [BARS.power[0], 0, BARS.power[1]]},
  look: [.05, 0, 1.3],
  works: o => o.change ? changeWorks : plainWorks,
  photos: [{file: 'harland-wolff/H1535.jpg', crop: [0, 130, 560, 900], note: 'Olympic, 1911', light: 'room'}],

  draw(g, p) {
    const F = FORM[p.with.form] ?? FORM.plain, H = WIDE / 2, {change} = p.with;
    // Plinth, frame of angle iron behind, black plates below in their strips.
    g.mat(M.cast); g.box([-.07, -H, 0], [.012, H, .09], {skip: '-z'}); g.box([-.012, -H, .09], [0, H, .686], {skip: F.far ? '-z' : ''});
    if (!F.far) for (const s of [-1, 1]) { const e = s * H; g.box([-.09, Math.min(e, e - s * .05), .09], [-.082, Math.max(e, e - s * .05), 1.90]); g.box([-.09, Math.min(e, e - s * .006), .09], [-.04, Math.max(e, e - s * .006), 1.90]); }
    g.mat(M.slate); g.box([-.04, -H + .0012, .69], [0, H - .0012, 1.90], {bevel: F.bevel, step: .4});
    g.mat(M.brass); if (F.far) { g.box([0, -H, .68], [.008, H, .692]); g.box([0, -H, .10], [.008, -H + .012, .68]); } else { strip(g, 0, -H + .012, .105, H - .012, .665, .05, .008, F); g.box([-.012, -H, .676], [.012, H, .690], {bevel: F.bevel && .004}); }
    // Acorn nuts by which the slabs are held, two at each joint.
    if (!F.far) for (const z of [.83, 1.80]) for (const s of [-1, 1]) stud(g, [0, s * (H - .036), z], .011, .024, F.small);

    for (const w of WAYS) {
      const v = y[w], X = (x0, x1, half, z0, z1, o) => g.box([x0, v - half, z0], [x1, v + half, z1], o);
      // Back plate and arc box of the cut-out, its number on it.
      g.mat(M.shell); X(0, .008, .062, 1.60, 2.045, {bevel: F.bevel});
      if (F.far) { g.mat(M.sheet); X(.008, BOX.x, .043, ...BOX.z); g.mat(M.copper); X(.02, .09, .03, 1.68, 1.93); g.mat(M.sheet); g.tube([[.172, v, 1.88], [.28, v, 1.954]], .014, 4); }
      else {
        // The box in which the arc is broken: sheet on three sides and above, open below, the brush reaches into it.
        const c1 = .042, sheet = .0025, [z0, z1] = BOX.z;
        g.mat(M.sheet); X(BOX.x - sheet, BOX.x, c1, z0, z1, {bevel: F.bevel && .001}); g.box([.046, v - c1, z1 - sheet], [BOX.x - sheet, v + c1, z1]);
        // Its sides are plates that reach to the slab, higher and with a round corner: the one to port is seen all along the row.
        const plateOf = (line, q0, q1) => { const at = q => line.map(([x, z]) => [x, v + q, z]); g.loft([at(q0), at(q1)], {closeU: true, creaseCol: line.map((_, i) => i), flip: true}); g.fill(line, ([x, z]) => [x, v + q0, z], {step: 1}); g.fill(line, ([x, z]) => [x, v + q1, z], {step: 1, flip: true}); };
        const wing = [[.008, 2.078], [.008, z0], [BOX.x - .004, z0], [BOX.x - .004, 2.062], [BOX.x - .009, 2.073], [BOX.x - .020, 2.078]]; for (const q of [-c1 - .003, c1]) plateOf(wing, q, q + .003);
        // Fixed blocks: above for the brush, below its flexible.
        g.mat(M.copper); X(.008, .034, .022, 1.905, 1.962, {bevel: F.bevel}); X(.008, .030, .022, 1.700, 1.752, {bevel: F.bevel});
        g.tube([[.028, v, 1.742], [.046, v, 1.752], [PB[0] + .004, v, 1.772]], .009, F.wire);
        // The cheek of S form that carries both pins; it comes down from inside the box. A plainer one opposite.
        g.mat(M.dull); plateOf([[.008, 2.045], [.008, 1.768], [.100, 1.768], [.150, 1.772], [.176, 1.784], [.188, 1.800], [.186, 1.822], [.170, 1.846], [.134, 1.872], [.114, 1.900], [.107, 1.935], [.107, 2.020], [.100, 2.038], [.086, 2.045]], -.036, -.030);
        g.mat(M.bright); g.box([.008, v + .030, 1.784], [.184, v + .034, 1.816], {bevel: F.bevel && .001}); g.box([.100, v - .036, 1.756], [.150, v + .034, 1.768], {bevel: F.bevel && .001});
        if (F.bolts) for (const [x, z] of [[.045, 1.785], [.150, 1.835], [.045, 1.86]]) { g.mat(M.steel); g.at(outY(x, v - .036, z), () => g.turn([[.0003, -.004], [.0045, -.003], [.006, 0]], 6)); }
        g.mat(M.steel); pin(g, PH[0], v - .042, v + .038, PH[1], .007, F.small); pin(g, PB[0], v - .040, v + .038, PB[1], .006, F.small);
        // The coil under it: the main current runs through a few turns of bar.
        // It lies level along the board: a drum with a pale end toward the port side, H1535.
        const cz = 1.705, cx = .064, on = (y0, line, seg = F.round) => g.at(outY(cx, y0, cz), () => g.turn(line, seg));
        g.mat(M.iron); on(v - .070, [[.0003, 0], [.022, 0], [.022, .110], [.0003, .110]], F.small); g.mat(M.sheet); if (F.near) g.tube(range(0, 5 * 360, 5 * 12).map(a => [cx + .033 * Math.cos(a * DEG), v - .034 + .054 * a / 1800, cz + .033 * Math.sin(a * DEG)]), .0052, 6); else on(v - .036, [[.024, 0], [.038, 0], [.038, .060], [.024, .060]]);
        on(v - .078, [[.0003, .006], [.014, .006], [.016, .002], [.030, 0], [.042, .004], [.048, .014], [.048, .030], [.042, .038], [.024, .040]]); on(v + .026, [[.024, 0], [.040, 0], [.040, .010], [.0003, .012]]);
        // Two bright posts beside it take the current on to the ammeter.
        for (const q of [.056, .098]) { g.mat(M.bright); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [.052, v + q, 1.690], flip: false}, () => g.turn([[.0003, 0], [.016, 0], [.0165, .002], [.0165, .050], [.015, .053], [.008, .054], [.008, .062], [.0003, .063]], F.round)); g.box([.001, v + q - .007, 1.698], [.042, v + q + .007, 1.716]); } g.box([.044, v + .036, 1.700], [.060, v + .100, 1.710]);
      }
      // Lug of the feeder on the bar that comes out over the arc box.
      g.mat(M.copper); X(.012, .024, .014, F.far ? 2.03 : 1.955, 2.075); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [LUG[0], v, 2.045], flip: false}, () => g.turn([[.0003, 0], [.017, 0], [.017, .045], [.011, .045]], F.small));

      instrument(g, F, v, DIAL.z, DIAL.R, DIAL.deep);
      if (!F.far) {
        // Its terminals, and the block over the fuse to which they lead.
        g.mat(M.bright); for (const s of [-1, 1]) stud(g, [0, v + s * .024, 1.392], .009, .03, F.small);
        { const n = F.near ? 8 : 4, c = [[v - .038, 1.228], [v + .038, 1.228], ...range(20, 160, n).map(t => [v + .026 * Math.cos(t * DEG), 1.303 + .026 * Math.sin(t * DEG)])]; g.mat(M.shell); g.loft([0, .028].map(x => c.map(([a, b]) => [x, a, b])), {closeU: true, creaseCol: [0, 1, 2, c.length - 1]}); g.fill(c, ([a, b]) => [.028, a, b], {step: 1}); }
        g.mat(M.bright); stud(g, [.028, v, 1.30], .010, .014, F.small);
        g.mat(M.copper); X(.001, .006, .010, 1.32, 1.392); X(.001, .006, .010, .88, .965);
        // Spring clips, two leaves to each blade.
        for (const [z, x0] of [[FUSE[1], .028], [FUSE[0], .003]]) { if (!x0) continue; for (const s of [-1, 1]) for (const k of F.near ? [0, 1] : [0]) { const a = v + s * (.0045 + k * .0042), b = a + s * .0034; g.box([x0, Math.min(a, b), z - .017], [.056 - k * .008, Math.max(a, b), z + .017]); } }
        g.mat(M.iron); X(0, .003, .022, FUSE[0] - .03, FUSE[0] + .03);
        // The bent rod below, by which the foot of the fuse goes back through the slab.
        g.mat(M.iron); g.tube([[0, v, .872], [.022, v, .874], [.03, v, .886], [.022, v, .90], [.004, v, .905]], .008, F.wire);
      }
      // Label on two pins.
      g.mat(M.china); g.box([.004, v - .040, .808], [.007, v + .040, .845], {bevel: F.bevel && .001}); if (F.bolts) { g.mat(M.bright); for (const s of [-1, 1]) stud(g, [.007, v + s * .034, .8265], .003, .003, 5); }

      p.move(`handle-${w}`, () => {
        if (F.far) return; const e = [PH[0], v, PH[1]];
        g.mat(M.bright); eye(g, PH[0], v - .012, v + .012, PH[1], .0065, .013, F.round); flat(g, e, [CP[0], v, CP[1]], .014, v - .012, v - .006); flat(g, e, [CP[0], v, CP[1]], .014, v + .006, v + .012); pin(g, CP[0], v - .014, v + .014, CP[1], .004, F.small);
        // Bent up before the cheek, then out: the grip lies 32 degrees over the level. Bright as the levers of the pillars, so not dark wood.
        g.mat(M.forged); g.tube([[PH[0] + .010, v, PH[1] + .006], [.186, v, 1.845], [.183, v, 1.880], [.192, v, 1.894]], .0075, F.wire); g.mat(M.sheet);
        g.at(along([.186, v, 1.890], [.290, v, 1.955]), () => g.turn(F.near ? [[.0003, 0], [.012, 0], [.013, .002], [.013, .016], [.0105, .018], [.0105, .022], [.0125, .026], [.0165, .100], [.0165, .112], [.013, .120], [.006, .123], [.0003, .1235]] : [[.010, 0], [.0165, .105], [.0003, .122]], F.near ? 14 : 7));
      });
      p.move(`link-${w}`, () => { if (F.far) return; g.mat(M.forged); flat(g, [CP[0], v, CP[1]], [BP[0], v, BP[1]], .010, v - .0045, v + .0045); });
      p.move(`brush-${w}`, () => {
        if (F.far) return; g.mat(M.bright); eye(g, PB[0], v - .020, v + .020, PB[1], .0065, .013, F.round); for (const s of [-1, 1]) flat(g, [PB[0], v, PB[1]], [BP[0], v, BP[1]], .016, v + (s < 0 ? -.012 : .006), v + (s < 0 ? -.006 : .012)); pin(g, BP[0], v - .014, v + .014, BP[1], .004, F.small); g.box([.050, v - .012, 1.880], [.066, v + .012, 1.922]);
        g.mat(M.copper); for (let i = 0; i < (F.near ? 5 : 1); i++) { const t = F.near ? .0036 : .018, x = .036 + i * .0042; g.box([x, v - .019, 1.905 + i * .003], [x + t, v + .019, 1.958 - i * .002]); }
      });
      p.move(`fuse-${w}`, () => {
        // Copper blades, arms and ring of white porcelain, the wires under white asbestos.
        g.mat(M.copper); if (!F.far) for (const z of FUSE) X(.034, .078, .004, z - .013, z + .013);
        g.mat(M.china); for (const z of FUSE) X(.074, .148, .019, z - .019, z + .019, {bevel: F.bevel && .006});
        // The grip is a thick slab of china with an oval hole (H1535 at full size), its edges round.
        const zc = (FUSE[0] + FUSE[1]) / 2, n = F.near ? 40 : F.far ? 8 : 20, pow = (c, e) => Math.sign(c) * Math.abs(c) ** e, lay = (t, k) => { const c = Math.cos(t * DEG), s = Math.sin(t * DEG); return [mix(.025 * pow(c, .85), .061 * pow(c, .42), k), mix(.088 * pow(s, .85), .164 * pow(s, .30), k)]; };
        const rim = F.far ? [[0, .152], [1, .140], [1, .184], [0, .174]] : [[0, .154], [.14, .144], [.84, .138], [1, .148], [1, .176], [.84, .187], [.14, .183], [0, .172]];
        g.loft([...rim, rim[0]].map(([k, x]) => range(0, 360, n).slice(0, -1).map(t => { const [q, h] = lay(t, k); return [x, v + q, zc + h]; })), {closeU: true});
        for (const s of F.near ? [-1, 0, 1] : [0]) g.tube(range(0, 1, 4).map(t => [.090 + .006 * Math.sin(t * Math.PI), v + s * .008, mix(FUSE[0] + .012, FUSE[1] - .012, t)]), F.near ? .004 : .010, F.wire);
      });
      p.move(`needle-${w}`, () => needle(g, F, DIAL.deep - .012, v, DIAL.z, DIAL.R, reads(NIGHT, MOST)));
    }
    if (!F.far) { g.mat(M.china); g.box([0, -.036, 1.246], [.004, .036, 1.322], {bevel: F.bevel && .001}); }

    // The lamp between the two instruments.
    // Its root is in the middle of the panel, it lies before the upper half of the right hand
    // dial and is dark toward the aisle: a shade, or a bulb silvered on that side, which is not to be told.
    g.mat(M.bright); if (!F.far) { stud(g, [0, 0, 1.662], .022, .012, F.round); g.tube([[.01, 0, 1.662], [.07, -.004, 1.676], [.14, -.002, 1.690], [.20, .012, 1.680], [.224, .040, 1.650]], .0055, F.wire); g.at(along([.220, .034, 1.655], [.236, .114, 1.595]), () => g.turn([[.0003, 0], [.014, 0], [.016, .004], [.016, .026], [.013, .030]], F.round)); }
    g.mat(M.sheet); g.at(along([.224, .057, 1.638], [.236, .114, 1.595]), () => g.turn(F.far ? [[.012, 0], [.036, .055], [.0003, .11]] : [[.013, 0], [.018, .012], [.030, .034], [.037, .058], [.035, .080], [.024, .100], [.010, .110], [.0003, .112]], F.round));
    g.lamp([.196, .100, 1.610], [1, .72, .42], .09, .015);

    // The level link over the ledge. It is no switch: two jaws of three tongues on grey blocks, and
    // between them a link with the same white loop as the fuses, which is drawn straight out. H1535.
    if (change) {
      const half = .036, tongues = F.near ? [-.022, 0, .022] : [0];
      if (!F.far) for (const s of [-1, 1]) {
        const q = s * JAW, n = F.near ? 8 : 4, block = [...range(-90, 90, n).map(a => [q - .012 - .034 * Math.cos(a * DEG), CHANGE + half * Math.sin(a * DEG)]), [q + .022, CHANGE + half], [q + .022, CHANGE - half]];
        g.mat(M.shell); g.loft([0, .026].map(x => block.map(([a, b]) => [x, a, b])), {closeU: true, flip: true}); g.fill([...block].reverse(), ([a, b]) => [.026, a, b], {step: 1});
        g.mat(M.bright); for (const t of tongues) for (const k of [-1, 1]) { const a = CHANGE + t + k * .0036, b = a + k * .0034; g.box([.026, q - .016, Math.min(a, b)], [.052, q + .016, Math.max(a, b)]); }
      }
      p.move('change', () => {
        if (!F.far) { g.mat(M.copper); for (const s of [-1, 1]) { for (const t of tongues) g.box([.032, s * JAW - .013, CHANGE + t - .0033], [.084, s * JAW + .013, CHANGE + t + .0033]); g.box([.070, s * JAW - .013, CHANGE - .026], [.084, s * JAW + .013, CHANGE + .026]); } g.box([.078, -JAW, CHANGE - .020], [.084, JAW, CHANGE + .020]); }
        g.mat(M.china); for (const s of [-1, 1]) g.box([.080, s * JAW - .017, CHANGE - .030], [.150, s * JAW + .017, CHANGE + .030], {bevel: F.bevel && .006});
        const n = F.near ? 40 : F.far ? 8 : 20, pow = (c, e) => Math.sign(c) * Math.abs(c) ** e, lay = (t, k) => { const c = Math.cos(t * DEG), s = Math.sin(t * DEG); return [mix(.130 * pow(c, .85), .212 * pow(c, .30), k), mix(.017 * pow(s, .85), .045 * pow(s, .42), k)]; }, rim = F.far ? [[0, .150], [1, .140], [1, .182], [0, .174]] : [[0, .152], [.14, .144], [.84, .138], [1, .148], [1, .174], [.84, .185], [.14, .181], [0, .170]];
        g.loft([...rim, rim[0]].map(([k, x]) => range(0, 360, n).slice(0, -1).map(t => { const [q, h] = lay(t, k); return [x, q, CHANGE + h]; })), {closeU: true});
      });
    }

    // Behind: from the foot of each fuse a strap goes down and back to the bar.
    // From each jaw of the level link one goes to its own bar.
    if (!F.far) { const strap = (bar, y0, z, wide) => { const [bx, bz] = BARS[bar]; g.box([-.052, y0 - wide, z - .02], [-.044, y0 + wide, z + .02]); g.tube([[-.048, y0, z], [-.09, y0, z], [bx + .035, y0, bz], [bx + .006, y0, bz]], .010, F.wire); };
      g.mat(M.copper); g.box([-.052, -WAY - .012, .86], [-.044, WAY + .012, .90]); strap('light', -.118, .88, .012); if (change) { strap('light', -JAW, CHANGE, .016); strap('power', JAW, CHANGE, .016); } }
    void outX; void outY;
  },
};
