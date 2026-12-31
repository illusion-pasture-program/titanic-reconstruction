// The front of one boiler furnace: the neck of the boiler end, the Downie
// "boltless" front over its upper half, the Martin fire door that hinges along
// its top edge, the open ash pit with its loose damper, the Campbell grate and
// the fire. crew/props/furnace-front.md says how each size is known.
//
// Metres. x out of the boiler from the face of the end plate, y to the right of
// whoever faces it, z up from the axis of the furnace. The mouth of the furnace
// stands M proud of the plate; most of what follows is given as `o`, outward
// from the mouth, the way it was read off The Shipbuilder's Fig. 45.
//
// Upper and lower furnaces have the same front, and it has no hand.
import {place, mix, unit, cross, addMaterial} from '../core.mjs';

const PI = Math.PI, TAU = 2 * PI, D = PI / 180;
const M = .17;                      // end plate to mouth
const R = .646, BORE = .5715;       // neck outside; Morison furnace 3 ft 9 in inside
const FOOT = -.126, FIELD = .068;   // lower edge of the front; its face
const DOOR = {y: .17, top: .302};   // clear opening, sill on the axis
const T = [.262, .305], F = [.104, .012]; // trunnions, and the foot of the shut door: [o, z]
const LONG = Math.hypot(T[0] - F[0], T[1] - F[1]), UP = [(T[0] - F[0]) / LONG, (T[1] - F[1]) / LONG], OUT = [UP[1], -UP[0]];
const BAR = -.173;                  // the locking bar, below the trunnions along the door
const GRATE = {from: -.165, to: -1.42, top: -.045, fall: .085, deep: .095, half: .545};

const IRON = 'store/iron-scorched', SOOT = 'store/iron-sooted', RUBBED = 'store/steel-worn', DUST = 'store/coal-dust', ASH = 'store/ash-grey', SCALE = 'store/iron-scale', COAL = 'store/coal', VOID = 'store/void';
const RED = 'store/fire-red', DULL = 'store/fire-dull';
// The fire is drawn with its heat (furnace-front.py). The kind `coal` with
// `glow` below 0 tells the page that the sheet holds heat where others hold
// metal, and how much of it counts: a banked fire is the bright one, cooler.
const HEAT = {bright: 1, banked: .56, drawn: .01};
const burning = (p, piece, fire) => { const s = p.sheet(piece), mat = `${s.mat}/${fire}`; addMaterial(mat, {...s.material, kind: 'coal', glow: -HEAT[fire], known: 'Burning coal, drawn with its heat'}); return {...s, mat}; };

const P = (o, y, z) => [M + o, y, z];
const chance = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const alongX = (x, y = 0, z = 0) => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false});
const alongY = (x, y, z) => ({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [x, y, z], flip: false});
const doorFrame = {X: [OUT[0], 0, OUT[1]], Y: [0, 1, 0], Z: [UP[0], 0, UP[1]], o: P(T[0], 0, T[1]), flip: false};

export default {
  name: 'furnace-front', label: 'Furnace front, with its fire door',
  evidence: 'The Shipbuilder 1911, Figs. 44 and 45 and pp. 44 to 47 (Morison furnaces 3 ft 9 in inside, Downie boltless fronts, Campbell fire bars); T. Downie and D. Brown, US patent 880,511; model of the front, Science Museum 1910-39; dampers: F. Barrett and G. Cavell, British inquiry',
  status: 'maker', ship: 'Olympic',
  note: 'Neck, rivets, front, straps, lugs and door opening measured in Fig. 45, within about 1.5 cm. Door, hood, weights and locking bar from the patent and the maker’s model. Inferred: thickness of the parts, form of the damper, the bed of coal, how far the door opens, all wear.',
  mount: 'wall', up: 1.41, budget: 8000, wear: 5,
  material: IRON,
  // fire: bright, banked or drawn. damper: the loose plate that shuts the ash pit.
  // bare: without frame and door, as Fig. 45 shows it in the shop. fine and far are the near and the far form.
  options: {fire: 'bright', damper: false, bare: false, fine: false, far: false},
  look: [M + .16, 0, .15],
  forms: {near: {at: 2.6, with: {fine: true}}, far: {at: 11, with: {far: true}}},
  moving: {
    door: {how: 'turn', at: P(T[0], 0, T[1]), axis: [0, -1, 0], from: 0, to: 124, rest: 0},
    latch: {how: 'turn', at: [M + T[0] + UP[0] * BAR, 0, T[1] + UP[1] * BAR], axis: [OUT[0], 0, OUT[1]], from: 0, to: 13, rest: 0}, // carried by the door
    damper: {how: 'slide', axis: [1, 0, 0], from: 0, to: .30, rest: 0},
  },
  // The camera of Fig. 45 was solved from 60 points on the mouths of ten furnaces
  // and the rims of two shells, 3 pixels off on average; one furnace alone is too
  // small for it. These points carry that camera over to the bench. The furnace
  // is the near upper one of the boiler on the right.
  photos: [
    {file: 'evidence/magazine/figures/p0237_fig_45.jpg', crop: [1930, 980, 2210, 1600], note: 'Fig. 45, Olympic: front in place, door not yet hung', light: 'day', shift: true,
      points: [[.17, -.646, 0, 1985, 1317.1], [.17, .646, 0, 2113.8, 1291.9], [.17, 0, .646, 2034.6, 1057.9], [.17, 0, -.646, 2048.2, 1558.1], [0, 0, .8, 2099.6, 998], [.238, 0, .44, 2010.1, 1137], [.08, .67, .01, 2157.6, 1286.4], [.17, -1.245, .056, 1942.4, 1307.8], [.17, -1.245, -1.236, 1952.2, 1716.3], [.17, -.599, -.59, 1993.9, 1522.5], [.17, -1.891, -.59, 1909.1, 1501.1], [0, -1.245, 1.026, 1988.6, 1006.7]]},
    {file: 'found/furnace-front/smg-1910-39-boltless-furnace-front.jpg', note: 'The maker’s own model, a quarter of full size: Science Museum 1910-39'},
    {file: 'found/furnace-front/US880511-sheet-1.png', note: 'Downie and Brown, US patent 880,511'},
  ],

  draw(g, p) {
    const {fire, damper, far} = p.with, w = p.with;
    if (!['bright', 'banked', 'drawn'].includes(fire)) throw Error(`fire is bright, banked or drawn, not ${fire}`);
    g.step = far ? .5 : .13; edges = !!w.fine;
    neck(g, w); tube(g, w, p); casting(g, w, p); (w.bare ? lugs : frame)(g, w);
    if (!far) { claws(g, w); pit(g, w, p); }
    grate(g, w); bed(g, w, p); if (w.fine && fire === 'bright') flames(g);
    // How far the door stands open is read off its own turn: the light needs it.
    let open = 0;
    p.move('door', () => { const m = g.stack.at(-1); open = Math.acos(Math.max(-1, Math.min(1, m.X[0]))) / D / 124; if (w.bare) { speck(g); p.move('latch', () => speck(g)); } else door(g, p, w); });
    p.move('damper', () => plate(g, w));
    if (fire === 'bright') {
      if (open > .1) g.lamp(P(.13, 0, .11), [1, .36, .075], 3 * open, .14); // well under the door, which it would burn white
      if (!damper) g.lamp(P(-.10, 0, -.36), [1, .24, .04], .22, .10);
    } else if (fire === 'banked' && open > .1) g.lamp(P(.30, 0, .12), [1, .22, .03], .35 * open, .14);
  },
};

// --- shapes --------------------------------------------------------------------
// Part of a turned shape about the axis of the furnace. Profile [[r, o], ...] as
// for g.turn; the ends lie on the level z = cut.
function arc(g, profile, n, cut, more) {
  g.loft(profile.map(([r, o]) => { const a = Math.asin(cut / r); return Array.from({length: n + 1}, (_, j) => { const t = mix(a, PI - a, j / n); return P(o, r * Math.cos(t), r * Math.sin(t)); }); }), more);
}
// A plate cut to an outline [[o, z], ...] (counterclockwise), from y0 to y1.
function slab(g, ring, y0, y1, {step} = {}) {
  g.fill(ring, ([o, z]) => P(o, y0, z), {step}); g.fill(ring, ([o, z]) => P(o, y1, z), {flip: true, step});
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; g.quad(P(a[0], y0, a[1]), [0, y1 - y0, 0], [b[0] - a[0], 0, b[1] - a[1]]); });
}
// The same, lying in the plane of the front: outline [[y, z], ...], from o0 to o1.
function leafOf(g, ring, o0, o1) {
  g.fill(ring, ([y, z]) => P(o1, y, z));
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; g.quad(P(o0, a[0], a[1]), [0, b[0] - a[0], b[1] - a[1]], [o1 - o0, 0, 0]); });
}
const mid = (a, b, k) => a + (b - a) * k;
// Block between two corners given with `o`.
// Only the near form shows the lines of light on small edges.
let edges = true;
const block = (g, a, b, bevel = .003, skip = '') => g.box(P(...a), P(...b), {bevel: edges ? bevel : 0, skip});

// --- the boiler end ----------------------------------------------------------------
// Flanged outward round the furnace; the tube is riveted inside. Radial rivets.
function neck(g, {far, fine}) {
  g.mat(SOOT);
  const root = far ? [[.74, .002], [.69, .012], [.656, .07]] : [[.742, .0015], [.714, .006], [.690, .020], [.670, .044], [.658, .078]];
  const rows = [...root, [.650, .112], [.647, M], [.621, M], [.619, M + .003], [.601, M + .003], [.597, M - .004], [.597, M - .075]], n = far ? 20 : fine ? 72 : 36, run = [0]; for (let i = 1; i < rows.length; i++) run.push(run[i - 1] + Math.hypot(rows[i][0] - rows[i - 1][0], rows[i][1] - rows[i - 1][1]));
  g.loft(rows.map(([r, x]) => Array.from({length: n + 1}, (_, j) => [x, r * Math.cos(j / n * TAU), r * Math.sin(j / n * TAU)])), {creaseRow: rows.flatMap(([, x], i) => i && x >= M ? [i] : []), uv: (i, j) => [j / n * TAU * .65, run[i]]});
  if (far) return;
  // Pitch and place in Fig. 45: 5 degrees, .035 behind the mouth.
  for (let i = 0; i < 72; i++) {
    const t = (i + .5) / 72 * TAU, c = Math.cos(t), s = Math.sin(t); if (Math.abs(Math.sin(t)) < .1) continue; // under the lugs
    const m = {X: [1, 0, 0], Y: [0, -s, c], Z: [0, c, s], o: P(-.035, .6485 * c, .6485 * s), flip: false};
    g.at(m, () => g.turn(fine ? [[.020, -.002], [.0178, .006], [.0105, .0118], [0, .0138]] : [[.020, -.002], [0, .0145]], fine ? 9 : 6, {crease: 90}));
  }
}
// Morison's suspension furnace: long hollows between narrow ridges, 8 in apart.
function tube(g, {far, fine, fire}, p) {
  const hot = fire !== 'drawn', row = (x, r) => [r, M + x], seg = far ? 16 : fine ? 40 : 20, n = far ? 0 : 6;
  const wave = (from, to) => { const out = []; for (let i = from; i < to; i++) for (const [k, r] of fine ? [[0, 0], [.12, .010], [.30, .032], [.55, .040], [.80, .030]] : [[0, 0], [.25, .028], [.62, .038]]) out.push(row(-.05 - (i + k) * .203, BORE + r)); out.push(row(-.05 - to * .203, BORE)); return out; };
  const inside = (rows, a, b, m, more = {}) => { g.mat(m); g.loft(rows.map(([r, x]) => Array.from({length: seg / 2 + 1}, (_, j) => { const t = mix(a, b, j / (seg / 2)); return [x, r * Math.cos(t), r * Math.sin(t)]; })), more); };
  const plain = [row(-.05, .59), row(-.6, .59), row(-1.3, .59)];
  // Above the grate the iron stands in the light of the fire: a drawn piece says
  // how much, the same to both sides of the crown. The pit stays dark.
  const over = rows => { if (!hot) return inside(rows, -.1, PI + .1, SOOT); const s = burning(p, 'wall', fire); inside(rows, -.1, PI + .1, s.mat, {uv: (i, j) => s.uv(Math.min(1298, Math.max(2, (M - rows[i][1]) * 1000)), 2 + 996 * Math.min(j, seg / 2 - j) / (seg / 4))}); };
  if (far) { over(plain); inside(plain, PI + .1, TAU - .1, SOOT); }
  else {
    over([row(-.05, .597), ...wave(0, n)]);
    inside([row(-.05, .597), ...(fire === 'drawn' ? wave(0, n) : [...wave(0, 3), row(-1.3, .59)])], PI + .1, TAU - .1, SOOT); // with no fire the seam at the grate is in sight
  }
  // What closes the view: flame over the bridge, dark under the grate.
  const x = M - 1.27, up = Array.from({length: 13}, (_, j) => { const t = mix(-.1, PI + .1, j / 12); return [.60 * Math.cos(t), .60 * Math.sin(t)]; }), down = Array.from({length: 13}, (_, j) => { const t = mix(PI + .1, TAU - .1, j / 12); return [.60 * Math.cos(t), .60 * Math.sin(t)]; });
  // A banked fire has no flame: behind it only iron that glows.
  if (hot) { const lit = fire === 'bright', s = burning(p, lit ? 'back' : 'wall', fire); g.mat(s.mat); g.fill(up, ([y, z]) => [x, y, z], {step: .6, uv: ([y, z]) => lit ? s.uv(650 + y * 1000, 66 + z * 1000) : s.uv(1100 + y * 300, 100 + z * 1200)}); }
  else { g.mat(VOID); g.fill(up, ([y, z]) => [x, y, z], {step: .6}); } g.mat(VOID); g.fill(down, ([y, z]) => [x, y, z], {step: .6});
}

// --- the boltless front ---------------------------------------------------------------
function casting(g, {far, fine}, p) {
  const face = p.sheet('front'), skin = ([y, z]) => face.uv(Math.min(1338, Math.max(2, 670 + y * 1000)), Math.min(798, Math.max(2, (z - FOOT) * 1000)));
  g.mat(face.mat);
  const n = far ? 16 : fine ? 56 : 32, inner = .520, a = Math.asin(FOOT / inner);
  const profile = far ? [[R, .001], [R, .042], [.63, .042], [.61, .02], [inner, FIELD]] : [[R, .001], [R, .037], [.642, .042], [.634, .042], [.630, .037], [.627, .023], [.607, .020], [.588, .025], [.566, .043], [.545, .059], [.532, .066], [inner, FIELD]];
  // The drawn skin lies on it as seen from the front, in true size.
  arc(g, profile, n, FOOT, {uv: (i, j) => { const r = profile[i][0], b = Math.asin(FOOT / r), t = mix(b, PI - b, j / n), out = r + (i ? 0 : .02); return skin([out * Math.cos(t), out * Math.sin(t)]); }});
  // Its flat field, with the hole of the door.
  const ring = Array.from({length: n + 1}, (_, j) => { const t = mix(a, PI - a, j / n); return [inner * Math.cos(t), inner * Math.sin(t)]; });
  g.fill(ring, ([y, z]) => P(FIELD, y, z), {uv: skin, holes: [[-DOOR.y, 0, DOOR.y, DOOR.top]]}); g.mat(IRON);
  if (far) { g.quad(P(0, -.62, FOOT), [FIELD, 0, 0], [0, 1.24, 0], {back: true}); return; }
  // The cut foot of the casting, seen from below, and its back.
  for (const s of [1, -1]) { const foot = [...profile.map(([r, o]) => [s * Math.sqrt(r * r - FOOT * FOOT), o]), [s * .50, FIELD], [s * .50, .044], [s * .58, .001]]; g.fill(foot, ([y, o]) => P(o, y, FOOT), {flip: s < 0}); g.fill(foot, ([y, o]) => P(o, y, FOOT), {flip: s > 0}); }
  g.quad(P(.044, -.505, FOOT), [0, 1.01, 0], [FIELD - .044, 0, 0]);
  g.mat(SOOT); g.fill(ring, ([y, z]) => P(.044, y, z), {flip: true, holes: [[-DOOR.y, -.03, DOOR.y, DOOR.top]], step: .3});
  g.mat(IRON); block(g, [FIELD - .002, -.495, FOOT], [FIELD + .013, .495, FOOT + .046], .005, 'x-');
  // Cast in two halves: the joint down the middle.
  g.mat(VOID); for (const [lo, hi] of [[.505, .521], [FOOT + .047, -.057]]) g.quad(P(FIELD + .0006, -.0012, lo), [0, .0024, 0], [0, 0, hi - lo]);
  g.quad(P(FIELD + .0136, -.0012, FOOT + .003), [0, .0024, 0], [0, 0, .040]);
  // Air holes, where Fig. 45 shows them; those of the model lie likewise.
  for (const [y, z] of HOLES) for (const s of [1, -1]) g.at(alongX(M + FIELD + .0006, s * y, z), () => g.fill(Array.from({length: fine ? 10 : 6}, (_, i) => [.0062 * Math.cos(i / (fine ? 10 : 6) * TAU), .0062 * Math.sin(i / (fine ? 10 : 6) * TAU)]), ([u, v]) => [u, v, 0]));
  // The hole is arched: the corners above the door are filled.
  for (const s of [1, -1]) { const k = fine ? 8 : 4, bow = Array.from({length: k + 1}, (_, i) => { const t = i / k * PI / 2; return [s * DOOR.y * Math.cos(t), DOOR.top - .067 + .067 * Math.sin(t)]; }), ring = [...bow, [s * DOOR.y, DOOR.top]]; leafOf(g, s > 0 ? ring.reverse() : ring, FIELD - .024, FIELD + .0195); }
  // The way in: walls of the flame plate behind the front.
  g.mat(SCALE);
  const deep = FIELD + .125; for (const s of [1, -1]) g.quad(s > 0 ? P(FIELD, DOOR.y, 0) : P(FIELD - deep, -DOOR.y, 0), [s > 0 ? -deep : deep, 0, 0], [0, 0, DOOR.top]);
  g.quad(P(FIELD, -DOOR.y, DOOR.top), [-deep, 0, 0], [0, 2 * DOOR.y, 0], {back: false});
}
// A ring of them near the edge of the field, and one inside it on each side.
const HOLES = [...[14, 27, 39.5, 52, 64, 76].map(a => [.497 * Math.cos(a * D), .497 * Math.sin(a * D)]), [.225, .400]];

// The strap that hooks over the crown and the lugs at the two lower corners:
// what holds a front without bolts.
function claws(g, {fine}) {
  g.mat(IRON);
  block(g, [-M + .001, -.040, .672], [-M + .022, .040, .775], .004, 'x-');          // on the end plate
  block(g, [-M + .010, -.034, .660], [-.004, .034, .684], .004);                     // along the neck
  const bow = [[.649, -.022], [.671, -.018], [.671, .056], [.664, .062], [.649, .062], [.649, .044]].reverse(), k = fine ? 12 : 7;
  const t = j => mix(71, 109, j / k) * D;
  g.loft(bow.map(([r, o]) => Array.from({length: k + 1}, (_, j) => P(o, r * Math.cos(t(j)), r * Math.sin(t(j))))), {creaseRow: [1, 2, 3, 4], flip: true, both: true});
  for (const a of [73.5, 106.5]) { const c = Math.cos(a * D), s = Math.sin(a * D), m = {X: [1, 0, 0], Y: [0, s, -c], Z: [0, c, s], o: P(0, 0, 0), flip: false}; g.at(m, () => { g.box([.0435, -.024, .592], [.062, .024, .668], {bevel: .004}); g.box([.030, -.020, .590], [.060, .020, .606], {bevel: .003}); }); }
  g.at(alongX(.021, 0, .733), () => { g.turn([[.021, 0], [.021, .012], [.017, .016], [0, .0165]], 6, {crease: 20}); });
  for (const s of [1, -1]) {
    const y0 = s * .640, y1 = s * .671;
    block(g, [-.120, Math.min(y0, y1), -.018], [.046, Math.max(y0, y1), .050], .004);
    g.at(s > 0 ? alongY(M - .09, .670, .012) : {X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [M - .09, -.670, .012], flip: false}, () => g.turn([[.017, 0], [.015, .007], [0, .010]], 8, {crease: 90}));
  }
  g.mat(DUST); block(g, [-.14, -.028, .6838], [-.03, .028, .6862], .0008, 'z-');
}

// Lugs at the four corners of the door hole, cast on, with the pins of the frame.
function lugs(g, {fine}) {
  for (const s of [1, -1]) for (const [z0, z1, o] of [[.010, .054, .112], [.212, .278, .108]]) {
    const a = [s * .181, s * .262].sort((p, q) => p - q); g.mat(IRON); block(g, [FIELD, a[0], z0], [o, a[1], z1], .005, 'x-');
    g.mat(SCALE); g.at(alongX(M + o - .001, s * .240, (z0 + z1) / 2), () => g.turn([[.0135, 0], [.0125, .0035], [0, .004]], fine ? 12 : 6, {crease: 90}));
  }
}
// The frame of the door with its lobe, the tongue through it, four lugs, the
// sill, the two cheeks and the hood. The patent's Figs. 1 and 2 to scale.
function frame(g, {far, fine}) {
  const O = FIELD, U = O + .020; g.mat(IRON);
  if (!far) {
    // Lobe: outline read off the patent's Fig. 1.
    const half = [[.212, DOOR.top], [.212, .352], [.175, .362], [.130, .384], [.095, .418], [.068, .458], [.040, .486], [0, .497]], lobe = [...half, ...half.slice(0, -1).reverse().map(([y, z]) => [-y, z])];
    leafOf(g, lobe, O, U);
    for (const s of [1, -1]) { const a = [s * DOOR.y, s * .212].sort((p, q) => p - q); block(g, [O, a[0], 0], [U, a[1], DOOR.top], .002, 'x-z-z+'); }
    // The slot, and the tongue of the inner casting that comes through it.
    g.mat(VOID); g.quad(P(U + .0006, -.043, .392), [0, .086, 0], [0, 0, .046]);
    g.mat(IRON); block(g, [O, -.036, .430], [U + .030, .036, .448], .003, 'x-');
    lugs(g, {fine});
  }
  g.mat(IRON);
  block(g, [O, -.214, -.022], [O + .034, .214, .001], .003, 'x-');                                // foot of the frame
  slab(g, [[O, -.056], [O + .014, -.056], [O + .023, -.046], [O + .023, -.022], [O, -.022]], -.214, .214); // ledge below it
  // Cheeks: they stand out past the door on both sides.
  const cheek = far ? [[U, 0], [.13, 0], [.305, .285], [.285, .325], [U, .345]] : [[U, -.001], [.122, -.001], [.134, .006], [.140, .018], [.302, .286], [.302, .302], [.294, .318], [.278, .327], [.258, .331], [U, .350]];
  for (const s of [1, -1]) { const a = [s * .160, s * .179].sort((p, q) => p - q); slab(g, cheek, a[0], a[1], {step: far ? 1 : .12}); }
  // Hood, from the frame to the trunnions.
  slab(g, [[U, .312], [.240, .312], [.240, .3268], [U, .340]], -.160, .160);
  if (far) return;
  // What lies on it: ash from the raking on the sill, dust on the hood and lugs.
  g.mat(DUST); g.quad(P(U + .012, -.150, .3405), [.125, 0, -.0108], [0, .300, 0]);
  for (const s of [1, -1]) g.quad(P(O + .004, s * .225 - .030, .2787), [.030, 0, 0], [0, .060, 0]);
  for (const s of [1, -1]) g.quad(P(O + .006, s * .225 - .034, .0547), [.030, 0, 0], [0, .068, 0]);
  // Ash that the rake left in the corners of the sill and on the bar at the foot.
  if (fine) for (let i = 0; i < 26; i++) lump(g, i + 700, O - .12 + .14 * chance(i + 710), (i % 2 ? 1 : -1) * (.166 - .045 * chance(i + 740) ** 2), .0015, .003 + .006 * chance(i + 770) ** 2, i % 3 ? ASH : COAL);
  // The sill is burnt and scoured by shovel, slice and rake over its whole width.
  g.mat(SCALE); g.quad(P(O - .125, -.1595, .0017), [.158, 0, 0], [0, .319, 0], {step: .2});
}

// --- the door -----------------------------------------------------------------------
// Drawn shut, in its own frame: x out through the door, z up along it from the
// trunnions. The weights are out of centre, so they shut a shut door and hold
// up an open one.
function door(g, p, {far, fine}) {
  g.mat(IRON);
  if (!far) g.at(alongY(M + T[0], -.186, T[1]), () => g.turn([[0, 0], [.015, 0], [.015, .372], [0, .372]], 10));
  g.at(doorFrame, () => {
    g.box([-.006, -.156, -LONG], [.006, .156, -.004], {bevel: far ? 0 : .002});
    if (far) return;
    g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [0, -.156, 0], flip: false}, () => g.turn([[0, 0], [.021, 0], [.021, .312], [0, .312]], fine ? 16 : 10));
    // Shield on distance bolts.
    g.mat(SCALE); g.box([-.050, -.135, -LONG + .018], [-.041, .135, -.050], {bevel: .002});
    for (const y of [-.095, .095]) for (const z of [-.085, -.275]) {
      g.mat(SCALE); g.tube([[-.042, y, z], [-.006, y, z]], .009, 6);
      g.mat(IRON); g.at(alongX(.0055, y, z), () => g.turn([[.013, 0], [.0095, .006], [0, .0085]], fine ? 10 : 6, {crease: 90}));
    }
    // The bent plate by which a shovel lifts it.
    g.mat(IRON); g.box([.006, -.033, -.283], [.0105, .033, -.250], {bevel: .001});
    for (const y of [-.018, .018]) g.at(alongX(.010, y, -.266), () => g.turn([[.007, 0], [0, .005]], 6, {crease: 90}));
    const lip = [[.006, -.283], [.028, -.304], [.031, -.301], [.0105, -.279]];
    g.loft([...lip, lip[0]].map(([x, z]) => [-.033, .033].map(y => [x, y, z])), {creaseRow: [1, 2, 3], both: true});
    g.mat(RUBBED); g.box([.0262, -.026, -.3046], [.0314, .027, -.2995], {bevel: .001});
    // Its lower edge, bright from the sill.
    g.box([-.0066, -.13, -LONG - .0005], [.0066, .13, -LONG + .006], {bevel: .001});
  });
  for (const s of [1, -1]) {
    const e = [.040, -.008], y = s > 0 ? .187 : -.249; g.mat(IRON);
    if (far) g.at(alongY(M + T[0] + e[0], y, T[1] + e[1]), () => g.turn([[0, 0], [.069, 0], [.069, .062], [0, .062]], 8));
    else g.at(alongY(M + T[0] + e[0], y, T[1] + e[1]), () => {
      const n = fine ? 32 : 16, end = Array.from({length: n}, (_, i) => [.065 * Math.cos(i / n * TAU), .065 * Math.sin(i / n * TAU)]);
      g.turn([[.065, 0], [.069, .004], [.069, .058], [.065, .062]], n); g.fill(end, ([a, b]) => [a, b, .062], {step: .2}); g.fill(end, ([a, b]) => [a, b, 0], {step: .2, flip: true});
    });
  }
  if (far) return void p.move('latch', () => g.at(doorFrame, () => { g.mat(RUBBED); g.box([.006, -.15, BAR - .015], [.016, .15, BAR + .015], {skip: 'x-'}); }));
  p.move('latch', () => g.at(doorFrame, () => {
    // The locking bar with its two ears: one is knocked up, the other down.
    g.mat(IRON); g.box([.0065, -.1595, BAR - .015], [.0165, .1595, BAR + .015], {bevel: .002});
    g.at(alongX(.006, 0, BAR), () => g.turn([[.024, 0], [.024, .014], [.012, .015], [.012, .022], [.009, .024], [0, .024]], fine ? 18 : 10));
    g.box([.0065, -.108, BAR + .013], [.040, -.062, BAR + .020], {bevel: .0015}); g.box([.0065, .062, BAR - .020], [.040, .108, BAR - .013], {bevel: .0015});
    // Bright only where the shovel strikes them, and where the ends slide.
    g.mat(RUBBED);
    g.box([.030, -.103, BAR + .0125], [.0406, -.068, BAR + .0145], {bevel: .0006}); g.box([.030, .066, BAR - .0145], [.0406, .101, BAR - .0125], {bevel: .0006});
    for (const s of [1, -1]) g.box([.0068, Math.min(s * .150, s * .1597), BAR - .0154], [.0169, Math.max(s * .150, s * .1597), BAR - .008], {bevel: .001});
  }));
}

// A moving part that is not there: the page wants something to move, so a speck
// lies inside the casting where nobody sees it.
const speck = g => g.quad(P(.05, 0, -.10), [0, .002, 0], [0, 0, .002]);

// --- below the front --------------------------------------------------------------------
// The damper: a plate that fits the open half of the mouth. Its form is inferred.
function plate(g, {damper, far}) {
  g.mat(SCALE);
  if (!damper) return speck(g);
  const r = .588, top = -.134, a = Math.asin(top / r), n = far ? 10 : 24, ring = [[-r * Math.cos(a), top], ...Array.from({length: n - 1}, (_, j) => { const t = mix(PI - a, TAU + a, (j + 1) / n); return [r * Math.cos(t), r * Math.sin(t)]; }), [r * Math.cos(a), top]];
  leafOf(g, ring, -.012, -.004); g.fill(ring, ([y, z]) => P(-.012, y, z), {flip: true, step: .4});
  if (far) return;
  g.mat(RUBBED); for (const y of [-.17, .17]) g.tube([P(-.005, y - .055, -.255), P(.035, y - .050, -.255), P(.040, y - .035, -.255), P(.040, y + .035, -.255), P(.035, y + .050, -.255), P(-.005, y + .055, -.255)], .007, 6);
}
// Dead plate, bearer, wayshaft of the Campbell bars, and the ash.
function pit(g, {fire, fine}, p) {
  g.mat(IRON);
  slab(g, [[FIELD - .002, -.028], [FIELD - .002, 0], [-.150, 0], [-.205, -.048], [-.186, -.066], [-.140, -.028]].reverse(), -.44, .44, {step: .3});
  for (const y of [-.36, 0, .36]) slab(g, [[.040, -.030], [-.135, -.030], [-.175, -.062], [-.175, -.120], [-.13, -.120], [.040, -.060]].reverse(), y - .011, y + .011, {step: .4});
  block(g, [-.215, -.53, -.175], [-.180, .53, -.142], .003);
  g.tube([P(-.115, -.50, -.158), P(-.115, .50, -.158)], .017, 8, {caps: true});
  // The arms seen in Fig. 45 hanging under the sill.
  for (const y of [-.27, .27]) { g.tube([P(-.115, y, -.158), P(-.080, y, -.176), P(-.050, y, -.172), P(-.028, y, -.150)], .013, 6, {caps: true}); block(g, [-.137, y - .028, -.182], [-.093, y + .028, -.134], .004); }
  // Ash and small clinker fallen through the bars.
  const lit = fire === 'bright', rows = Array.from({length: fine ? 12 : 8}, (_, i) => Array.from({length: fine ? 15 : 9}, (_, j) => {
    const u = i / (fine ? 11 : 7), v = j / (fine ? 14 : 8) * 2 - 1, o = -.03 - (.030 + .018 * Math.sin(v * 5 + 1) + .010 * Math.sin(v * 13)) * (1 - u) - u * 1.2; return P(o, v * heap(u)[1], heap(u)[0] + (1 - v ** 4) * .030 * (i ? chance(i * 31 + j) : 0) + .02 * (1 - v * v) * Math.min(1, u * 4));
  }));
  g.mat(ASH); g.loft(rows, {both: true});
  for (let i = 0; i < (fine ? 90 : 12); i++) { const u = .03 + .4 * chance(i + 40) ** 1.5, v = mix(-.9, .9, chance(i + 80)), at = [-.05 - u * 1.2, v * heap(u)[1], heap(u)[0] + .012 + .02 * (1 - v * v) * Math.min(1, u * 4), .007 + .016 * chance(i + 21) ** 2];
    // What has just fallen through the bars still glows.
    if (lit && i % 9 === 1) coal(g, burning(p, 'lumps', 'banked'), i + 300, ...at, i % 2, false);
    else lump(g, i + 300, ...at, i % 3 ? DUST : i % 2 ? COAL : ASH); }
}
// The ash lies as high as [level] and reaches the wall of the tube at [half its
// width], which goes a little into the iron so that no edge hangs free.
const heap = u => { const up = .020 + .135 * Math.min(1, u * 2.4) ** .8, z = up - BORE; return [z, Math.sqrt((BORE + (u > .02 ? .022 : .006)) ** 2 - z * z)]; };
// The fire bars, fore and aft, falling towards the bridge.
function grate(g, {far, fine, fire}) {
  const {from, to, top, fall, deep, half} = GRATE, lit = fire === 'bright', at = o => top - fall * (from - o) / (from - to);
  // The underside of the fire, seen between the bars.
  g.mat(lit ? RED : fire === 'banked' ? DULL : VOID); g.quad(P(from, -half, top - .02), [0, 2 * half, 0], [to - from, 0, at(to) - top], {step: .4});
  if (far) return;
  const n = fine ? 28 : 20, pitch = 2 * half / n; g.mat(IRON);
  for (let i = 0; i < n; i++) {
    const y = -half + (i + .5) * pitch, w = pitch * .31, room = -Math.sqrt(Math.max(0, .57 ** 2 - (Math.abs(y) + w) ** 2)) + .005, d = Math.min(deep, Math.max(.02, top - room)); if (room > top - .03) continue;
    const a = P(from, y - w, top), run = [to - from, 0, at(to) - top];
    g.quad([a[0], a[1], a[2] - d], [0, 2 * w, 0], [0, 0, d]);                                              // end
    g.quad([a[0] + run[0], a[1], a[2] + run[2] - d * .8], [-run[0], 0, -run[2] - d * .2], [0, 2 * w, 0], {step: .5, back: true}); // underside
    for (const s of [-1, 1]) g.quad([a[0], y + s * w, a[2] - d], run, [0, 0, d], {step: .7, back: true});
  }
}
// A cinder or a piece of clinker: a broken lump with flat faces. What faces down
// is not drawn.
function lump(g, seed, o, y, z, r, mat) {
  const t = chance(seed) * TAU, e = chance(seed + 7) * TAU, c = Math.cos(t), s = Math.sin(t), ce = Math.cos(e), se = Math.sin(e), long = .8 + .6 * chance(seed + 5);
  const at = BALL.map(([a, b, d], i) => { const k = r * (.72 + .5 * chance(seed * 3 + i)), x = a * k * long, v = b * k * ce - d * k * se, w = b * k * se + d * k * ce; return [M + o + x * c - v * s, y + x * s + v * c, z + r * .25 + w * .85]; });
  g.mat(mat);
  for (const f of FACES) {
    const [p, q, w] = f.map(i => at[i]), n = unit(cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [w[0] - p[0], w[1] - p[1], w[2] - p[2]]));
    if (n[2] < -.3) continue;
    const big = n.map(Math.abs), k = big.indexOf(Math.max(...big));
    g.tri(...[p, q, w].map(v => g.vertex(v, n, v.filter((_, i) => i !== k)))); // its figure in true size, from the side it faces most
  }
}
// Twenty faces of a ball, turned outward.
const BALL = (() => { const f = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, f); return [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(v => v.map(q => q / l)); })();
const FACES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
// The same with each face cut in four, for the coals in reach of the eye.
const ROUND = (() => { const v = [...BALL], mid = new Map(), half = (a, b) => { const k = a < b ? `${a},${b}` : `${b},${a}`; if (!mid.has(k)) { mid.set(k, v.length); v.push(unit([v[a][0] + v[b][0], v[a][1] + v[b][1], v[a][2] + v[b][2]])); } return mid.get(k); }; return {v, f: FACES.flatMap(([a, b, c]) => { const x = half(a, b), y = half(b, c), z = half(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; })}; })();
// A coal of the bed: rounded, with six flat breaks. It wears one of twelve
// portraits drawn as the stoker sees it, looking down into the furnace at 30
// degrees; `row` 0 is from deep in the bed, 1 half burnt, 2 thrown on last.
// What turns away from him is not drawn.
const SEEN = [.866, 0, .5], RISE = [-.5, 0, .866], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function coal(g, s, seed, o, y, z, r, row, fine) {
  const {v, f} = fine ? ROUND : {v: BALL, f: FACES}, c = i => chance(seed * 11 + i), spin = c(0) * TAU, cs = Math.cos(spin), sn = Math.sin(spin);
  const cuts = [0, 1, 2, 3, 4, 5].map(i => ({n: unit([c(i + 30) - .5, c(i + 40) - .5, c(i + 50) - .4]), at: .50 + .32 * c(i + 60)}));
  const at = v.map((q, i) => { let k = 1; for (const b of cuts) k = Math.min(k, b.at / Math.max(.01, dot(q, b.n))); k *= 1.22 * r * (.95 + .10 * c(i + 80)); const a = q[0] * k * (1 + .35 * c(14)), b = q[1] * k; return [a * cs - b * sn, a * sn + b * cs, q[2] * k * .86]; });
  const nrm = v.map(() => [0, 0, 0]), keep = [];
  for (const t of f) { const [a, b, d] = t.map(i => at[i]), n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]); for (const i of t) for (let j = 0; j < 3; j++) nrm[i][j] += n[j]; const e = unit(n); if (dot(e, SEEN) > -.05 && e[2] > -.75) keep.push([t, e]); }
  const col = Math.floor(c(15) * 4), side = c(16) < .5 ? -1 : 1, size = 43 / (r * 1.2), fit = q => Math.max(-48, Math.min(48, q * size));
  g.mat(s.mat);
  // Half the light of the flat face, half of the round: broken, not cut like glass.
  for (const [t, e] of keep) g.tri(...t.map(i => { const p = at[i], q = unit(nrm[i]); return g.vertex(P(o + p[0], y + p[1], z + p[2]), unit([0, 1, 2].map(j => q[j] + .7 * e[j])), s.uv(col * 100 + 50 + fit(side * p[1]), row * 100 + 50 + fit(dot(p, RISE)))); }));
}
// Three sheets of living flame over the bed, one behind the other and leaning
// back with the draught (#1552). The page draws the tongues: kind `flame` in
// app/glass.wgsl, `bump` of them side by side. Light passes, so none is baked off.
function flames(g) {
  addMaterial('furnace-front/flame', {tint: [1, 1, 1], tex: 'machineryCoal', size: 1, rough: 1, bump: 4.4, kind: 'flame', glow: 1, pass: [1, 1, 1], known: 'Inferred: flame over a bright fire, drawn by the page'});
  g.mat('furnace-front/flame');
  for (const [o, half, top] of [[-.42, .40, .40], [-.70, .46, .50], [-1.0, .48, .54]])
    g.loft(Array.from({length: 5}, (_, i) => { const t = i / 4, w = half * (1 - .42 * t * t); return [0, 1, 2, 3].map(j => P(o - .10 * t, mix(-w, w, j / 3), mix(.05, top, t))); }), {uv: (i, j) => [j / 3, i / 4]});
}
// The bed. The coals lie in one another as they fell, on a glowing ground drawn
// in one piece; from afar the ground alone does for them. The first rows are the
// coal thrown on last, still black.
function bed(g, {far, fine, fire}, p) {
  const I = far ? 3 : fine ? 14 : 8, J = far ? 4 : fine ? 14 : 8, dead = fire === 'drawn';
  const h = (o, y) => { const u = (GRATE.from - o) / 1.25, up = .005 + .135 * Math.min(1, u * 3.2) - .05 * u + .03 * Math.cos(y * 5) - .02; return dead ? GRATE.top - .07 * u + .25 * (up + .015) : up; };
  const rows = Array.from({length: I + 1}, (_, i) => Array.from({length: J + 1}, (_, j) => { const o = GRATE.from - i / I * 1.15, y = mix(-.58, .58, j / J); return P(o, y, h(o, y) + (i ? .02 * (chance(i * 17 + j * 3) - .5) : -.03)); }));
  if (dead) { g.mat(ASH); g.loft(rows, {both: true}); if (!far) for (let i = 0; i < (fine ? 60 : 16); i++) { const o = GRATE.from - .03 - 1.0 * chance(i + 60) ** 1.4, y = mix(-.42, .42, chance(i + 130)); lump(g, i, o, y, h(o, y) + .004, .012 + .026 * chance(i + 190) ** 2, i % 3 ? ASH : DUST); } return; }
  const ground = burning(p, 'bed', fire); g.mat(ground.mat); g.loft(rows, {both: true, uv: (i, j) => ground.uv(2 + 896 * j / J, 2 + 996 * i / I)});
  if (far) return;
  const s = burning(p, 'lumps', fire), pitch = fine ? .064 : .118, deep = fine ? 17 : 8;
  for (let i = 0, k = 0; i < deep; i++) for (let j = 0; j < Math.floor(.86 / pitch); j++, k++) {
    const o = GRATE.from - .012 - (i + .5 * chance(k + 40)) * pitch * .92, y = -.43 + (j + .25 + .5 * (i % 2) + .5 * (chance(k + 900) - .5)) * pitch, t = i / deep, q = chance(k + 1700), r = pitch * (.36 + .44 * chance(k + 2500) ** 1.4);
    const row = fire === 'banked' ? q < .10 ? 0 : q < .72 ? 1 : 2 : q < .62 - 1.1 * t ? 2 : q < 1.0 - .9 * t ? 1 : 0;
    coal(g, s, k, o, y, h(o, y) + r * (-.20 + .55 * chance(k + 3300)), r, row, fine && i < 7);
  }
  // A few of the last shovelful, whole, on top.
  if (fine) for (let i = 0; i < 9; i++) { const o = GRATE.from - .08 - .55 * chance(i + 51), y = mix(-.36, .36, (i * .618) % 1), r = .040 + .018 * chance(i + 71); coal(g, s, i + 5000, o, y, h(o, y) + .034, r, 2, true); }
}
