// Parts shared by the small electric instruments of the bridge: Graham's loud-speaking telephone,
// iron boxes, lead-covered cables with their clips, press buttons, slotted screws.
//
// The telephone is the "Universal" navy phone of The Shipbuilder 1911, Fig. 135, taken from about 22
// degrees to the right: what stands before the face lies left of it by .375 of its distance, breadths
// read .93. With .0002 m to a pixel (figure 1602 wide) it is .31 over its arms, as in the wheelhouse
// of Olympic (The Electrician, 4 August 1911, Fig. 17), where a round light of 9 in gives the measure.
// The cups then hang .156 apart, the breadth of a head. Page: crew/props/bridge-instruments.md.
import {BRASS, DIAL, GUN, INK, IRON, PI, SATIN, bush, curve, lathe, ringOf} from './shapes.mjs';
import {place} from '../core.mjs';
import {line, tick} from '../props/_engine-letters.mjs';

const OUT = [1, 0, 0], UP = [0, 0, 1], TAU = 2 * PI;
// Fig. 17 shows the lead-covered cables as pale as the ground glass of the lamps, on dark panels: bare lead,
// soon dull, would be darker, so they are drawn painted white. The paint is inferred.
export const LEAD = 'store/gloss-white', DULL = 'store/brass-dull';

// A round-headed screw with its slot, on a face that looks along x.
export function screw(g, x, y, z, r, a = 20, mat = SATIN) { g.mat(mat); lathe(g, [x, y, z], OUT, [[r, -.0004], [r, r * .1], [r * .8, r * .36], [r * .4, r * .5], [0, r * .54]], 12); g.mat(INK); g.at(place(0, y, z), () => tick(g, a, -r * .74, r * .74, r * .22, x + r * .5)); }
// An iron box on the wall with its lid: from y0, z0 to y1, z1 and `d` out.
export function ironBox(g, y0, z0, y1, z1, d, far, {mat = IRON, x = .006, screws = true} = {}) {
  g.mat(mat); if (far) { g.box([0, y0, z0], [d, y1, z1], {skip: '-x', step: 1}); return; }
  g.box([x, y0 + .003, z0 + .003], [d - .010, y1 - .003, z1 - .003], {bevel: .0015}); g.box([d - .010, y0, z0], [d, y1, z1], {bevel: .0018}); for (const y of [y0, y1]) for (const z of [z0 + .022, z1 - .022]) { const e = y === y0 ? -1 : 1; g.box([0, Math.min(y - e * .006, y + e * .014), z - .010], [x + .003, Math.max(y - e * .006, y + e * .014), z + .010], {bevel: .001}); screw(g, x + .003, y + e * .006, z, .0036, 30 * e); }
  if (screws) for (const [y, a] of [[y0 + .010, 15], [y1 - .010, 70]]) for (const z of [z0 + .010, z1 - .010]) screw(g, d, y, z, .0042, a);
}
// Lead-covered cable on the wall along points [y, z], its middle `x` off, with clips at the shares `at` of its length.
export function lead(g, pts, r, far, {x = r + .001, clips = [], ends = []} = {}) {
  const p = [...(ends[0] ?? []), ...pts.map(([y, z]) => [x, y, z]), ...(ends[1] ?? [])], l = far ? p : round(p, .028); g.mat(LEAD); g.tube(l, r, far ? 4 : 9);
  if (far) return; for (const [y, z, up] of clips) { const [a, b] = up ? [.006, .014] : [.014, .006]; g.box([0, y - b, z - a], [.0014, y + b, z + a], {bevel: 0, step: 1}); g.box([x + r - .0004, y - (up ? r + .001 : .006), z - (up ? .006 : r + .001)], [x + r + .0012, y + (up ? r + .001 : .006), z + (up ? .006 : r + .001)], {bevel: .0003, step: 1}); for (const s of [-1, 1]) { g.box(up ? [0, y + s * (r + .001) - .0006, z - .006] : [0, y - .006, z + s * (r + .001) - .0006], up ? [x + r, y + s * (r + .001) + .0006, z + .006] : [x + r, y + .006, z + s * (r + .001) + .0006], {step: 1}); } }
}
export function round(pts, bend, n = 5) {
  const l = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], a = pts[i - 1], b = pts[i + 1], d = Math.min(bend, l(a, p) * .48, l(b, p) * .48), A = p.map((v, k) => v + (a[k] - v) * d / l(a, p)), B = p.map((v, k) => v + (b[k] - v) * d / l(b, p)); for (let k = 0; k <= n; k++) { const t = k / n; out.push(p.map((v, q) => (1 - t) ** 2 * A[q] + 2 * t * (1 - t) * v + t * t * B[q])); } } out.push(pts.at(-1)); return out;
}
// A trumpet, thin and seen from both sides, from the point `o` along x: [[along, half breadth, half height], ...].
function trumpet(g, [x, y, z], rows, n) { g.loft(rows.map(([a, b, c]) => Array.from({length: n + 1}, (_, i) => [x + a, y + b * Math.cos(i / n * TAU), z + c * Math.sin(i / n * TAU)])), {both: true}); }

// Where the arms turn, from the middle of the face.
export const EAR = {x: -.046, y: .113, z: .043}, RAISED = 95; // raised, the cups come .1 behind and .08 over the mouthpiece: where ears are
// The head: `o` is the middle of the face of its square case. `long`: with the trumpet to speak into.
export function phone(g, p, o, {far = false, long = true, drum = true, body = GUN, pre = '', k = .75} = {}) {
  const n = v => far ? Math.max(6, Math.round(v * .3)) : Math.round(v * k), [X, Yo, Zo] = o, at = (x, y, z) => [X + x, Yo + y, Zo + z];
  if (drum) { // round case over the square one: the receiver's works
    const c = at(-.090, 0, 0); g.mat(body); g.at(place(c[0], c[1], c[2]), () => g.turn(far ? [[0, .088], [.077, .088], [.077, .153], [.084, .153], [.084, .166], [0, .168]] : [[0, .086], [.074, .086], [.079, .088], [.079, .092], [.077, .094], [.077, .150], [.080, .153], [.0838, .1535], [.0845, .155], [.0845, .164], [.0830, .1655], [0, .167]], n(52)));
    for (const s of [-1, 1]) { g.mat(DULL); g.box(at(-.105, s * .030 - .016, .070), at(-.070, s * .030 + .016, .090), {bevel: far ? 0 : .002, step: 1}); }
    if (!far) {
      g.mat(BRASS); const L = at(-.016, 0, .131); lathe(g, L, OUT, [[.019, -.006], [.019, .002], [.017, .004], [.017, .012], [.0155, .0135], [.0120, .0135], [.0110, .010]], 28); g.mat('store/glass-smooth'); lathe(g, L, OUT, [[.0112, .0105], [.0100, .0150], [.0060, .0178], [0, .0186]], 22);
      for (const s of [-1, 1]) { const a = s * 66 * PI / 180, d = [Math.cos(a), Math.sin(a), 0]; g.mat(BRASS); lathe(g, [c[0] + d[0] * .074, c[1] + d[1] * .074, Zo + .129], d, [[.0150, 0], [.0150, .012], [.0120, .014], [.0120, .020], [.0140, .021], [.0145, .022], [.0145, .034], [.0130, .036], [0, .037]], 24); lathe(g, [c[0] + d[0] * .083, c[1] + d[1] * .083, Zo + .150], d, [[.0070, 0], [.0070, .010], [.0055, .012], [0, .0125]], 12); }
      for (const [a, b] of ringOf(6, .079, .2)) { g.mat(SATIN); lathe(g, [c[0] + a, c[1] + b, Zo + .1655], UP, [[.0034, 0], [.0030, .0012], [0, .0018]], 10); }
    }
  }
  // Square case, its front with three lugs, and at both sides the bosses in which the arms turn.
  g.mat(body); g.box(at(-.061, -.060, -.073), at(-.010, .060, .073), {bevel: far ? 0 : .006}); g.box(at(-.012, -.0645, -.076), at(0, .0645, .074), {bevel: far ? 0 : .0035});
  if (!far) for (const [y, z, a] of [[-.052, .080, 30], [.068, .006, 75], [-.052, -.082, 5]]) { g.mat(body); lathe(g, at(-.012, y, z), OUT, [[.0125, 0], [.0125, .0085], [.0110, .0105], [0, .0105]], 20); screw(g, X - .0016, Yo + y, Zo + z, .0052, a, BRASS); }
  for (const e of [-1, 1]) { g.mat(body); lathe(g, at(EAR.x, e * .058, EAR.z), [0, e, 0], [[.0265, 0], [.0265, .020], [.0250, .022], [.0225, .0225]], n(32)); g.mat(far ? BRASS : 'store/ebonised'); lathe(g, at(EAR.x, e * .058, EAR.z), [0, e, 0], far ? [[.021, .02], [.021, .036]] : [[.0215, .0215], [.0225, .0225], [.0225, .0310], [.0200, .0325], [.0120, .0335]], n(28)); }
  // Mouthpiece: a rose with three screws, and before it the flattened trumpet.
  { const m = at(0, .002, .010); if (far) { g.mat(BRASS); lathe(g, m, OUT, [[.041, 0], [.041, .006], [0, .008]], 10); } else { g.mat(BRASS); lathe(g, m, OUT, [[.0425, 0], [.0425, .0040], [.0405, .0055], [.0385, .0052], [.0380, .0035]], 40); g.mat(long ? 'store/ebonised' : SATIN); lathe(g, m, OUT, [[.0380, .0036], [.0290, .0090], [.0200, .0110], [.0180, .0110]], 36); for (const [a, b] of ringOf(3, .0335, .8)) screw(g, m[0] + .0062, m[1] + a, m[2] + b, .0034, 40 + a * 900, BRASS); }
    g.mat(BRASS); if (long) trumpet(g, m, far ? [[.006, .017, .016], [.05, .025, .021], [.085, .046, .033]] : [[.010, .0180, .0170], [.022, .0175, .0165], [.040, .0205, .0180], [.056, .0270, .0215], [.070, .0350, .0262], [.080, .0422, .0306], [.0845, .0452, .0326], [.0852, .0465, .0336], [.0846, .0474, .0343]], far ? 9 : 32); else if (!far) { lathe(g, m, OUT, [[.0180, .010], [.0190, .0150], [.0165, .0160], [.0110, .0110], [.0060, .0095], [0, .0095]], 30); g.mat('store/void'); lathe(g, m, OUT, [[.0055, .0097], [0, .0098]], 14); }
    if (!far && long) { g.mat('store/void'); lathe(g, m, OUT, [[.0165, .0125], [0, .0125]], 20); } }
  // The key by which one calls: a spoon on a pin, its blade to the left.
  if (!far) { g.mat(BRASS); lathe(g, at(-.001, .018, -.050), OUT, [[.0120, 0], [.0120, .0040], [.0080, .0055], [.0050, .0160], [0, .0165]], 22); g.tube(curve([at(.012, .026, -.058), at(.013, .017, -.052), at(.012, .000, -.0545), at(.010, -.030, -.0560), at(.009, -.066, -.0555)], 4), t => t < .3 ? .0062 + .003 * Math.sin(t / .3 * PI) : .0062 - .0030 * (t - .3) / .7, 10, {caps: true}); }
  // The great trumpet, on a pipe that comes down behind the square case.
  g.mat(BRASS); trumpet(g, at(0, 0, -.159), far ? [[-.06, .018, .018], [-.014, .037, .037], [.008, .069, .069]] : [[-.078, .0190, .0190], [-.060, .0195, .0195], [-.040, .0235, .0235], [-.022, .0320, .0320], [-.008, .0440, .0440], [.003, .0580, .0580], [.0075, .0665, .0665], [.0085, .0690, .0690], [.0072, .0705, .0705]], far ? 11 : 38);
  g.mat(DULL); g.tube(curve([at(-.040, 0, -.159), at(-.080, 0, -.159), at(-.104, 0, -.140), at(-.106, 0, -.105), at(-.100, 0, -.066)], far ? 1 : 5), .0225, n(22)); if (!far) bush(g, at(-.066, 0, -.159), OUT, .0205, .0255, -.008, .006, 26);
  // Hollow arms, each on a ball that turns in its boss, with a cup for the ear.
  for (const [side, e] of [['left', -1], ['right', 1]]) p.move(pre + side, () => {
    const c = at(EAR.x, e * EAR.y, EAR.z), r = .0235, m = far ? 4 : 12; g.mat(BRASS); g.at(place(...c), () => g.turn(Array.from({length: m + 1}, (_, i) => { const t = -PI / 2 + i / m * PI; return [Math.max(0, r * Math.cos(t)), r * Math.sin(t)]; }), n(28)));
    g.tube(curve([at(EAR.x, e * .1155, .030), at(EAR.x, e * .1230, -.025), at(EAR.x, e * .1360, -.110), at(EAR.x, e * .1410, -.158), at(EAR.x, e * .1380, -.180), at(EAR.x, e * .1255, -.1935), at(EAR.x, e * .1130, -.1945)], far ? 1 : 5), .0150, n(24));
    if (!far) { g.at({...place(...at(EAR.x, e * .1185, .012))}, () => g.turn([[.0150, -.014], [.0178, -.013], [.0178, .004], [.0155, .010]], 26)); bush(g, at(EAR.x, e * .1230, -.1942), [0, -e, 0], .0152, .0185, 0, .010, 26); screw(g, X + EAR.x + .0183, Yo + e * .1180, Zo - .1942, .0026, 50, BRASS); }
    const q = at(EAR.x, e * .1255, -.1945); g.mat(BRASS); lathe(g, q, [0, -e, 0], far ? [[.016, 0], [.058, .040], [.062, .047], [.028, .022], [0, .014]] : [[.0155, .006], [.0190, .010], [.0300, .0175], [.0460, .0265], [.0565, .0350], [.0610, .0430], [.0625, .0470], [.0610, .0485], [.0590, .0475], [.0540, .0380], [.0440, .0295], [.0280, .0210], [.0130, .0150], [0, .0145]], n(40)); if (!far) { g.mat('store/void'); lathe(g, q, [0, -e, 0], [[.0125, .0152], [0, .0153]], 16); }
  });
}
// One instrument on the wheelhouse wall with all that belongs to it: `z` 0 is the middle of its head, x 0
// the wall. `lamp`: how far to the side its lamp stands. Heights by Fig. 17 at .0018 m to a pixel
// (bridge/places.mjs). `pre` goes before the names of its moving parts.
export const FACE = [.186, 0, 0], FOOT = -.963, PLATE = -.440, SWITCH = [.012, -.028, PLATE + .008], PUSH = [.012, .032, PLATE + .002];
export const phoneMoves = (pre = '', o = [0, 0, 0]) => Object.fromEntries(Object.entries({...arms(FACE), switch: {how: 'turn', at: SWITCH, axis: OUT, from: 0, to: -75, rest: 0}, push: {how: 'slide', axis: [-1, 0, 0], from: 0, to: .005, rest: 0}, flag: {how: 'slide', axis: [0, 0, -1], from: 0, to: .016, rest: 0}}).map(([k, m]) => [pre + k, m.at ? {...m, at: m.at.map((v, i) => v + o[i])} : m]));
export function bracket(g, far) { // a plate on the wall and two arms to the back of the square case
  g.mat(DULL); g.box([0, -.052, -.066], [.008, .052, .066], {bevel: far ? 0 : .002, step: 1}); for (const z of [-.040, .040]) g.box([.006, -.020, z - .010], [FACE[0] - .058, .020, z + .010], {bevel: far ? 0 : .002}); if (!far) for (const y of [-.040, .040]) for (const z of [-.054, .054]) screw(g, .008, y, z, .0055, 200 * y + 900 * z);
}
export function wallPhone(g, p, {far = false, says = '', lamp = .19, pre = '', k = .75, over = null} = {}) {
  const n = v => far ? Math.max(6, Math.round(v * .3)) : Math.round(v * k); bracket(g, far); phone(g, p, FACE, {far, pre, k}); const s = Math.sign(lamp), r = .0070, x = .009, side = -s * .128, T = FOOT + .206;
  { // Lamp: a ball on the wall, a cup, ground glass and its lid. It burns when one is called, so it is dark. Ground glass is drawn opaque and white: closed on all sides, clear stuff bakes black within.
    const y = lamp, z = .184, X = .060, rows = q => g.at(place(X, y, z), () => g.turn(q, n(40))); g.mat(BRASS); lathe(g, [0, y, z], OUT, [[.030, 0], [.030, .004], [.026, .007], [.011, .010], [.011, .030]], n(28));
    rows(far ? [[0, -.036], [.030, -.018], [.036, 0], [.030, .018], [.016, .030], [.030, .036], [.052, .044], [.052, .056]] : [[0, -.036], [.013, -.0335], [.025, -.026], [.033, -.014], [.036, 0], [.033, .014], [.025, .026], [.016, .031], [.015, .034], [.024, .036], [.030, .040], [.047, .042], [.050, .044], [.050, .056], [.054, .057], [.054, .062], [.050, .0635]]);
    g.mat('store/porcelain'); rows(far ? [[.050, .056], [.050, .140]] : [[.048, .060], [.052, .064], [.0525, .080], [.0525, .126], [.050, .139]]); g.mat(BRASS); rows(far ? [[.052, .138], [.052, .146], [0, .152]] : [[.0500, .137], [.0530, .1375], [.0535, .1460], [.0510, .1480], [.0420, .1490], [.0400, .1530], [.0180, .1545], [.0160, .1580], [0, .1590]]);
    if (!far) { lathe(g, [X + .034, y, z], OUT, [[.016, -.004], [.016, .003], [.013, .005], [.008, .0055], [0, .0055]], 24); g.mat(DULL); 
      // Where cables run down the wall between the telephone and its lamp the pipe goes over them and is held on the far side (Fig. 17, second from the left). `over`: [nearest, farthest of their edges, how far they stand out].
      const [near, last, out] = over ?? [], high = over && out + .0070; if (over && (last + .034 > Math.abs(y) - .012 || near < .118)) throw Error(`The pipe of the lamp ${says} has no room beside the cables: they lie ${near.toFixed(3)} to ${last.toFixed(3)} from the middle, the lamp ${Math.abs(y).toFixed(3)}`);
      g.tube(round([[.022, y, z - .024], [.0065, y, z - .055], [.0065, y, .068], ...over ? [[.0065, s * (last + .034), .066], [high, s * (last + .010), .065], [high, s * .118, .060]] : [[.0065, s * .118, .060]], [.034, s * .070, .058], [FACE[0] - .070, s * .055, .055]], over ? .012 : .022), .0055, 9);
      if (over) { g.mat(BRASS); g.box([0, s * (last + .046) - .005, .050], [.0132, s * (last + .046) + .005, .083], {bevel: .001}); g.mat(DULL); } g.mat(BRASS); g.box([0, y - .016, .092], [.0130, y + .016, .104], {bevel: .001}); } }
  // Plate with switch, push and flag.
  g.mat(SATIN); const c = PLATE; g.box([0, -.095, c - .102], [.012, .095, c + .102], {bevel: far ? 0 : .003});
  if (!far) {
    for (const y of [-.082, .082]) for (const z of [c - .089, c + .089]) screw(g, .012, y, z, .0055, 700 * y + 300 * z); g.mat(BRASS); lathe(g, SWITCH, OUT, [[.0250, 0], [.0250, .003], [.0225, .005], [.0205, .005]], 28); lathe(g, PUSH, OUT, [[.0170, 0], [.0170, .006], [.0150, .0085], [.0100, .0085], [.0100, .004]], 24);
    g.mat(INK); line(g, 'ON', -.058, c + .034, .0060, .0124, {weight: .2}); line(g, 'OFF', -.028, c + .053, .0060, .0124, {weight: .2}); line(g, 'CALL', .032, c + .032, .0060, .0124, {weight: .2}); line(g, says, 0, c - .083, .0075, .0124, {weight: .2});
    g.mat(BRASS); const z0 = c - .062, z1 = c - .040; for (const [a, b] of [[[-.022, z0 - .003], [.032, z0]], [[-.022, z1], [.032, z1 + .003]], [[-.022, z0], [-.019, z1]], [[.029, z0], [.032, z1]]]) g.box([.0118, ...a], [.0165, ...b], {step: 1}); g.mat(INK); g.box([.0118, -.019, z0], [.0122, .029, z1], {step: 1, skip: '-x'}); g.mat('store/glass-clear'); g.fill([[-.019, z0], [.029, z0], [.029, z1], [-.019, z1]], ([y, z]) => [.0155, y, z], {step: 1}); }
  p.move(pre + 'switch', () => { g.mat('store/ebonised'); lathe(g, SWITCH, OUT, [[.0200, .002], [.0200, .016], [.0185, .018], [0, .0185]], n(28)); g.mat(BRASS); lathe(g, [SWITCH[0] + .011, SWITCH[1], SWITCH[2] + .018], UP, [[.0030, 0], [.0030, .010], [.0045, .016], [.0042, .021], [0, .023]], n(12)); });
  p.move(pre + 'push', () => { g.mat('store/ebonised'); lathe(g, PUSH, OUT, [[.0095, .003], [.0095, .010], [.0080, .012], [0, .0128]], n(24)); });
  p.move(pre + 'flag', () => { g.mat(DIAL); g.box([.0126, -.018, c - .0445], [.0130, .028, c - .0415], {step: 1}); }); // white below the edge, it falls into the window when one is called
  // Iron box with the instrument's name, and the cables from the head and from the plate down into it.
  ironBox(g, -.168, FOOT, .168, T, .080, far); if (!far) { g.mat(SATIN); g.box([.080, -.066, FOOT + .092], [.0825, .066, FOOT + .120], {bevel: .0006}); for (const e of [-1, 1]) screw(g, .0825, e * .059, FOOT + .106, .0028, 40 * e); g.mat(INK); line(g, says, 0, FOOT + .1010, .0095, .0829, {weight: .17}); }
  const up = c - .100, clip = (y, z) => far ? [] : [[y, z, true]]; lead(g, [[-.045, up], [-.045, up - .070], [-.060, up - .110], [-.060, T + .018]], r, far, {x, ends: [[], [[.030, -.060, T - .004]]]}); lead(g, [[.045, up], [.045, T + .018]], r, far, {x, ends: [[], [[.030, .045, T - .004]]], clips: clip(.045, up - .095)});
  lead(g, [[side, .050], [side, -.500], [side, T + .018]], r, far, {x, ends: [[[FACE[0] - .070, side * .45, .062], [.040, side * .85, .062]], [[.030, side, T - .004]]], clips: [...clip(side, -.150), ...clip(side, -.560)]});
  if (!far) { g.mat(BRASS); for (const [y, z, e] of [[-.060, T, 1], [.045, T, 1], [side, T, 1], [0, FOOT, -1]]) lathe(g, [.030, y, z], [0, 0, e], [[.0125, -.002], [.0125, .006], [.0110, .008], [.0076, .010]], 6); }
}
// How the arms move, for a head whose face has its middle at `o`.
export const arms = o => Object.fromEntries([['left', -1], ['right', 1]].map(([k, e]) => [k, {how: 'turn', at: [o[0] + EAR.x, o[1] + e * EAR.y, o[2] + EAR.z], axis: [0, -1, 0], from: 0, to: RAISED, rest: 0}]));
