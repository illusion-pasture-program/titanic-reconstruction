// The louvred door of the working passage on E: a leaf with nine upright pressed
// louvres above, a blank pressed panel below them and a small grille at the foot.
//
// Read on H1598 (Olympic, the working passage), where the wall is seen square on.
// All sizes are to a leaf 2.00 m high, which is the room's; the leaf in the
// picture is then .612 wide. What was measured, and how: crew/props/passage-door-louvred.md.
//
// A leaf of any breadth keeps the margins and the pitch of its louvres, .047, so a
// wider door has more of them. The upper louvres stand with their left lip
// forward and fall away to the right: that is the order of light and dark across
// each. The machine of knob, latch, bolts and hinges is in _door-louvred.mjs.
//
// Axes: x out of the front, y to the right of whoever faces it, z up. The origin
// is on the face of the wall, in the middle of the opening at half its height.
import {mix3} from '../core.mjs';
import {sheet} from '../sheets.mjs';
import {gear, hang, turned, flat, round, ledge, reveal, edgeHoles, nameOf, GAP, OUT} from './_door-louvred.mjs';

const PAINT = 'store/gloss-white', BRASS = 'store/brass-lacquered', BLACK = 'store/iron-japanned', VOID = 'store/void';
const D = {
  breadths: [.62, .66, .70, .721], height: w => w === .66 ? 1.93 : 2.02, T: .034, F: -.011, foot: .012, into: 'back',
  hinges: [.24, 1.02, -.24], stop: {over: .005, deep: .008}, metal: 'store/brass-satin', hinge: 'store/brass-dull', paint: PAINT,
  lock: {knob: [.099, .937], hole: [.035, .937], snib: [.042, 1.632], latch: .968, dead: .912},
};
const W = gear(D);
// The three openings of the leaf, up from its foot, and what they leave at the sides.
const LEFT = .093, RIGHT = .096, UP = [1.044, 1.905], MID = [.365, .834], LOW = [.114, .278], PITCH = .0472, SKIN = .0015;
const count = B => Math.round((B - LEFT - RIGHT) / PITCH);

// --- the leaf ----------------------------------------------------------------------
// One pressed louvre, u from its lip across to under the next one's: how far it
// stands out. The lip is bent over a little, which is the bright line in H1598.
const CUT = q => [[0, .0062], [.0022, .0088], [.006, .0090], [q * .45, .0052], [q * .8, .0004], [q + .003, -.0022]];
function louvres(g, o, box, x0) {
  const [v0, z0, v1, z1] = box, n = count(o.B), q = (v1 - v0) / n, r = .030;
  // The rounded corners of the opening cut the first and the last one short.
  const short = v => { const d = Math.max(0, r - Math.min(v - v0, v1 - v)); return r - Math.sqrt(Math.max(0, r * r - d * d)); };
  for (let i = 0; i < n; i++) {
    const cut = o.far ? [[0, .0088], [q * .45, .0052], [q + .003, -.0022]] : CUT(q), at = (k, u, x) => { const v = Math.min(v1, v0 + i * q + u), s = short(v) + .002; return [x0 + x, v, k ? z1 - s : z0 + s]; };
    // Both ends are drawn down to the sheet, so each is a closed hood.
    const pull = (k, lift) => cut.map(([u, x]) => { const p = at(k, u, Math.min(x, -.0015) - lift); p[2] += k ? .0015 : -.0015; return p; }), lie = (k, lift) => cut.map(([u, x]) => { const p = at(k, u, x - lift); p[2] += k ? -.006 : .006; return p; });
    // Lines of points between the ends, or the shade in the corners would run all the way.
    const long = z1 - z0, stops = o.far ? [.06, 1 - .06] : [.03 / long, .11 / long, .5, 1 - .11 / long, 1 - .03 / long], shell = lift => {
      if (o.far) { const [a, b] = [0, 1].map(k => cut.map(([u, x]) => at(k, u, x))); return [a, ...stops.map(t => a.map((p, j) => mix3(p, b[j], t))), b]; }
      const a = lie(0, lift), b = lie(1, lift); return [pull(0, lift), a, ...stops.map(t => a.map((p, j) => mix3(p, b[j], t))), b, pull(1, lift)];
    };
    const rows = shell(0), cr = o.far ? [] : [1, rows.length - 2], map = R => ({uv: (i, j) => [R[i][j][1], R[i][j][2]], creaseRow: cr});
    g.loft(rows, map(rows));
    // Never one sheet with two faces: those lie in each other's shade in the baked light.
    const back = shell(o.near ? SKIN : .003); g.loft(back, {...map(back), flip: true});
    if (o.near) for (const [j, f] of [[0, true], [cut.length - 1, false]]) g.loft(rows.map((r, k) => [r[j], back[k][j]]), {flip: !f});
  }
}
// The grille at the foot: five level louvres in a square hole with a bright rim.
function grille(g, o, [v0, z0, v1, z1]) {
  const n = 5, q = (z1 - z0) / n, x = -.006;
  for (let i = 0; i < n; i++) {
    const z = z0 + i * q, a = [[x + .0065, z], [x + .0080, z + .002], [x + .0055, z + .010], [x - .006, z + q + .004]], line = o.far ? [a[1], a[3]] : a;
    const rows = line.map(([X, Z]) => [0, .06, .2, .8, .94, 1].map(t => [X, v0 + (v1 - v0) * t, Math.min(Z, z1)])), uv = (i, j) => [rows[i][j][1], rows[i][j][2]]; g.loft(rows, {uv});
    const s = o.near ? SKIN : .003, b = rows.map(r => r.map(([X, V, Z]) => [X - s, V, Z])); g.loft(b, {uv, flip: true}); if (o.near) g.quad(b[0][0], [0, v1 - v0, 0], [SKIN, 0, 0], {step: 1, back: true});
  }
}
function leaf(g, o) {
  const {B, H, T, near, far} = o, upper = [LEFT, UP[0], B - RIGHT, UP[1]], middle = [LEFT, MID[0], B - RIGHT, MID[1]], lower = [LEFT, LOW[0], B - RIGHT - .006, LOW[1]];
  const k = far ? 1 : near ? 6 : 4, ring = [[0, 0], [B, 0], [B, H], [0, H]], holes = [round(...upper, .030, k), round(...middle, .030, k), round(...lower)];
  g.mat(PAINT);
  sheet(g, ring, {holes, lift: ([v, z]) => [0, v, z], normal: () => [1, 0, 0], step: .5});
  sheet(g, ring, {holes, lift: ([v, z]) => [-T, v, z], normal: () => [-1, 0, 0], step: .5, flip: true});
  // The edges. In that of the lock, the mouths of its bolts.
  g.quad([-T, 0, 0], [0, 0, H], [T, 0, 0], {step: 1}); g.quad([-T, 0, 0], [T, 0, 0], [0, B, 0], {step: 1, back: true}); g.quad([-T, 0, H], [T, 0, 0], [0, B, 0], {step: 1});
  g.fill([[-T, 0], [0, 0], [0, H], [-T, H]], ([x, z]) => [x, B, z], {holes: far ? [] : edgeHoles(o), step: 2, flip: true});
  // The thickness of the leaf round each opening.
  for (const h of holes) { const p = [...h].reverse(), rows = [-T, 0].map(x => p.map(([v, z]) => [x, v, z])); g.loft(rows, {closeU: true, creaseCol: p.length > 8 ? [] : [0, 1, 2, 3, 4]}); }
  // Rounded edge of the pressing; round the grille a flat rim, which shines in H1598.
  if (!far) {
    const soft = [[.006, 0], [.0025, .0034], [-.0015, .0042], [-.006, .0020], [-.010, -.003]];
    ledge(g, near ? soft : [soft[0], soft[2], soft[4]], round(...upper, .030, k), 0); ledge(g, near ? soft : [soft[0], soft[2], soft[4]], round(...middle, .030, k), 0);
    ledge(g, [[.007, 0], [.006, .0026], [-.001, .0026], [-.001, -.006]], round(...lower), 0);
  }
  louvres(g, o, upper, -.004);
  // The blank panel, pressed forward in the middle and hollow from behind.
  const pan = round(middle[0] + .008, middle[1] + .008, middle[2] - .008, middle[3] - .008, .024, k), wide = round(...middle, .030, k);
  g.fill(pan, ([v, z]) => [-.003, v, z], {step: .3}); g.fill(wide, ([v, z]) => [-.0045, v, z], {step: .3, flip: true});
  grille(g, o, lower);
  // The black plate on the lock edge: straight there, rounded on the inner corners.
  g.mat(BLACK); const n = far ? 1 : near ? 7 : 3, a = B - .058, r = .026, z0 = .970, z1 = 1.377, arc = (z, q) => Array.from({length: n + 1}, (_, i) => { const t = (q + 90 * i / n) * Math.PI / 180; return [a + r + r * Math.cos(t), z + r * Math.sin(t)]; });
  flat(g, [[B - .0005, z0], [B - .0005, z1], ...arc(z1 - r, 90), ...arc(z0 + r, 180)], 0, .0018);
  g.mat(BRASS);
  if (near) for (const [v, z] of [[B - .012, z0 + .02], [B - .012, z1 - .02], [B - .040, z0 + .02], [B - .040, z1 - .02]]) turned(g, .0018, v, z, [[.0034, 0], [.0030, .0008], [0, .0011]], 10);
  // Keyhole: a small brass plate, the hole in it dark and upright.
  for (const back of [false, true]) {
    if (far && back) continue; const x = back ? -T : 0, s = back ? -1 : 1, [e, z] = D.lock.hole, v = B - e, m = far ? 6 : near ? 20 : 12;
    flat(g, Array.from({length: m}, (_, i) => { const t = i / m * 2 * Math.PI; return [v + .0125 * Math.cos(t), z + .019 * Math.sin(t)]; }), x, x + s * .0016, {back});
    if (!far) { g.mat(VOID); flat(g, [[v - .0016, z - .009], [v + .0016, z - .009], [v + .0014, z + .001], [v + .0030, z + .0045], [v + .0018, z + .0075], [v - .0018, z + .0075], [v - .0030, z + .0045], [v - .0014, z + .001]], x + s * .0014, x + s * .0018, {back}); g.mat(BRASS); }
  }
}
// --- what the hand takes hold of ---------------------------------------------------
const ball = (from, n) => Array.from({length: n + 1}, (_, i) => { const a = (from + (90 - from) * i / n) * Math.PI / 180; return [i === n ? 0 : +(.0258 * Math.cos(a)).toFixed(5), +(.0420 + .0170 * Math.sin(a)).toFixed(5)]; });
const NECK = [[.0225, 0], [.0225, .0022], [.0190, .0040], [.0105, .0050], [.0090, .0085], [.0085, .0220], [.0100, .0258]];
const KNOBS = [...NECK, ...ball(-62, 13)], PLAIN = [NECK[0], NECK[2], NECK[4], NECK[5], ...ball(-62, 6)], FAR = [NECK[0], NECK[5], ...ball(-40, 3)];
function knob(g, o, n) {
  const [e, z] = o.L.knob; g.mat(BRASS);
  for (const back of [false, true]) if (!(o.far && back)) turned(g, back ? -o.T : 0, o.B - e, z, o.near ? KNOBS : o.far ? FAR : PLAIN, n, {back});
}
// The bright round spot at 1.63 in H1598: a rose with a small turn on it. Outside a
// plain rose only, inside the turn: which of the two faces the passage is inferred.
function button(g, o, n) {
  const [e, z] = o.L.snib, v = o.B - e; g.mat(BRASS);
  turned(g, 0, v, z, o.far ? [[.013, 0], [0, .004]] : [[.0135, 0], [.0135, .0014], [.0115, .0028], [.0075, .0030], [.0070, .0052], [0, .0060]], o.far ? 6 : n);
  if (o.far) return;
  turned(g, -o.T, v, z, [[.0135, 0], [.0135, .0014], [.0110, .0028], [.0045, .0034], [.0042, .0110]], n, {back: true});
  g.box([-o.T - .0190, v - .0028, z - .0125], [-o.T - .0095, v + .0028, z + .0125], {bevel: .0016});
}

const EVIDENCE = 'H1598.jpg: the working passage on E of Olympic, Harland & Wolff, 1911; a door seen square on';
export {D, W, nameOf, GAP};
export default {
  name: 'passage-door-louvred', label: 'Louvred door of the working passage', evidence: EVIDENCE, status: 'sister', ship: 'Olympic',
  note: 'Measured on the photograph: proportion of the leaf, the three openings, number, pitch and lean of the louvres, places of knob, keyhole, black plate and small rose. Inferred: pressed steel, thickness, how far the louvres stand out, finish of the metal, the far side, hinges, the bolts and where the leaf opens to.',
  mount: 'wall', up: 1.0, budget: 6000, wear: 3, material: PAINT,
  // breadth: of the opening. hand 1: hinges on the left of whoever faces it, -1 on
  // the right. walk: the page opens it for whoever comes, knob and all.
  // frame: a piece of jamb, for the bench.
  options: {form: 'plain', breadth: .62, hand: 1, walk: false, frame: false, height: 0},
  forms: {near: {with: {form: 'near'}, at: 1.2}, far: {with: {form: 'far'}, at: 9}},
  works: W, look: [0, 0, 0],
  photos: [
    {file: 'harland-wolff/H1598.jpg', crop: [470, 680, 710, 1080], note: 'Olympic, E deck', light: 'day', shift: true, 
      // As the door stands on the bench with frame=true, its front face at OUT.
      points: [[OUT + .041, .207, -.061, 622.5, 888.5], [OUT, .271, -.061, 633.5, 888.5], [OUT, -.306, .998, 535, 706], [OUT, .306, .998, 639.5, 704], [OUT, -.306, -.998, 535, 1048.5], [OUT, .306, -.998, 639.5, 1051]]},
  ],
  draw(g, p) { hang(g, p, D, {leaf, knob, button}); },
};
