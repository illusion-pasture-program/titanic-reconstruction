// The great candelabrum on the middle post at the foot of the stair on D deck:
// a square pedestal, a stem of acanthus, a fluted bowl with a smaller vase on it,
// and nineteen electric candles on two tiers of arms.
//
// After H1597 (Olympic, D deck). There the pedestal is .45 high in 185 dots and the
// arms spread .69 in 292: 2.4 mm to a dot. Heights below are read off that print,
// from the wood of the post up; breadths from the axis at dot 482. Metres.
//
// Nineteen lights. Low: twelve, their cups at -129 -101 -50 21 86 128 137 88 39 -12
// -64 -109 dots from the axis, which is a ring of 137 dots cut in twelve; two and two
// spring from one root. High: seven, at 0, +-65, +-75, +-34, a ring of 80 cut in
// seven. In the middle no candle but a vase of leaves ending in a bud, its tip clear
// of the front candle at dot 190. What the back of the pedestal shows, and the metal
// (pale and polished in the print): inferred.
const TAU = Math.PI * 2, METAL = 'store/ormolu', WAX = 'store/ivory-paint', FLAME = 'store/lamp-glass';
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const steps = (list, x) => { let i = 1; while (i < list.length - 1 && list[i][0] < x) i++; const a = list[i - 1], b = list[i], t = clamp((x - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, k) => mix(v, b[k + 1], t)); };

export const TOP = 1.40, SPREAD = .69, LOW = 12, HIGH = 7;
const FOOT = .45, ARM = {low: {r: SPREAD / 2 - .037, z: .955, tip: 1.265}, high: {r: .192, z: 1.085, tip: TOP}};
const SEEN = {
  near: {round: 40, face: [44, 66], roll: [6, 5], leaf: [8, 12], arm: [12, 16], cup: 6, small: 14},
  plain: {round: 24, face: [26, 38], roll: [4, 3], leaf: [4, 8], arm: [8, 10], cup: 5, small: 8},
  far: {round: 10, face: [4, 6], roll: [0, 0], leaf: [2, 3], arm: [4, 5], cup: 0, small: 5},
};

export default {
  name: 'candelabrum-grand', label: 'Great candelabrum of the stair on D deck',
  evidence: 'Olympic: H1597 (found/stairs, D deck, foot of the stair); The Shipbuilder 1911, Fig. 77, shows the same single piece behind the column',
  status: 'sister', ship: 'Olympic',
  note: 'Height, spread, pedestal, bowl, vase, handles, cups and the number of lights after H1597. The metal and the back of the pedestal are inferred. Its light is set by the room.',
  mount: 'table', budget: 42000, wear: 1, material: METAL,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 2.2, budget: 110000}, far: {with: {form: 'far'}, at: 11, budget: 8000}},
  look: [0, 0, .9],
  photos: [
    {file: 'harland-wolff/H1597.jpg', crop: [330, 100, 640, 710], note: 'Olympic, D deck, H1597', light: 'lamp'}],
  as: ['stairs/candelabrum'],

  draw(g, p) {
    const n = SEEN[p.with.form];
    pedestal(g, n); stem(g, n);
    for (let i = 0; i < LOW; i++) arm(g, n, 'low', (i - .5) / LOW * TAU, Math.floor(i / 2) / (LOW / 2) * TAU);
    for (let i = 0; i < HIGH; i++) arm(g, n, 'high', (i + .5) / HIGH * TAU);      // both turned as in H1597, whose eye stands at 130 degrees
  },
};

// A skin over a grid: P(u, v) for u, v from 0 to 1. Light from the surface itself.
function skin(g, P, nu, nv, {flip = false, size = [.1, .1]} = {}) {
  const e = 1e-3, sub = (a, b) => a.map((v, k) => v - b[k]), at = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, a = sub(P(Math.min(1, u + e), v), P(Math.max(0, u - e), v)), b = sub(P(u, Math.min(1, v + e)), P(u, Math.max(0, v - e)));
    let m = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...m); m = l < 1e-12 ? [0, 0, 1] : m.map(c => c / l * (flip ? -1 : 1));
    at.push(g.vertex(P(u, v), m, [u * size[0], v * size[1]]));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, q = [at[a], at[a + 1], at[a + nu + 2], at[a + nu + 1]]; if (flip) q.reverse(); g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); }
}
const spin = (g, line, k) => g.turn(line, k);

// --- pedestal --------------------------------------------------------------------
// Half its breadth at each height: hollow flare at the foot, waist, cornice.
const WAIST = [[.075, .150], [.095, .139], [.125, .1285], [.17, .1215], [.24, .1185], [.375, .1205]];
const PANEL = {half: .084, z0: .088, z1: .354};      // shares .70 of the face, from 905 up to 325 in an enlargement of 5 to the dot
// What stands on a face, x along it from its middle, z up: the sunk panel with its
// beads, the urn mask, two cords and the swag of fruit.
function worked(x, z) {
  const {half, z0, z1} = PANEL, inside = Math.min(half - Math.abs(x), z - z0, z1 - z); let h = 0;
  if (inside > 0) h = -.0055 * soft(0, .004, inside);
  const edge = Math.abs(inside - .006); if (inside > 0 && edge < .0034) { const along = Math.abs(half - Math.abs(x) - inside) < 1e-9 ? z : x; h += .0034 * Math.sqrt(1 - (edge / .0034) ** 2) * (.45 + .55 * Math.abs(Math.sin(along * Math.PI / .0062))); }
  if (inside < .011) return h;
  const put = v => { h = Math.max(h, v - .0055); }, ball = (a, b, r, up) => { const d = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (d < 1) put(up * Math.sqrt(1 - d)); };
  const ax = Math.abs(x);
  // A swelling heart, broad above and pointed below, with a raised rim.
  { const t = (z - .240) / .068, w = .037 * Math.sin(Math.PI * clamp(.02 + .62 * t)) ** .75; if (t > 0 && t < 1 && ax < w) { const e = 1 - ax / w; put(e < .16 ? .013 : .010 + .014 * Math.sqrt(1 - (ax / w) ** 2) * Math.sin(Math.PI * clamp(.12 + .80 * t)) ** .6); } }
  for (const [a, r] of [[0, .011], [.013, .008]]) ball(Math.sign(x) * a, .316 - a * .3, r, .021);                                                      // small head over it
  for (const [a, b, r] of [[.030, .318, .0135], [.054, .307, .0165]]) { const dx = ax - a, dz = z - b, d = Math.hypot(dx, dz); if (d < r) put(.011 + .008 * Math.abs(Math.cos(d / r * 5.2 + Math.atan2(dz, dx) * .5)) * (d < r * .92 ? 1 : .4)); }     // curls, rolled in
  for (const [z_, r] of [[.232, .0085], [.219, .0080], [.206, .0065], [.194, .0055], [.184, .0040]]) ball(0, z_, r, .014);                             // drop below it
  if (z > .19 && z < .30) { const d = Math.abs(ax - .062 - .003 * Math.sin(z * 60)) / .0042; if (d < 1) put(.010 * Math.sqrt(1 - d * d)); }             // cords
  for (const [z_, r] of [[.282, .0085], [.268, .0105], [.254, .0070]]) ball(Math.sign(x) * .062, z_, r, .015);
  // The swag: big fruit in the middle of its thickness, leaves and berries at its edges.
  for (let i = 0; i < 11; i++) { const q = i / 10 * 2 - 1, a = .062 * Math.sin(q * 1.5), b = .118 + .070 * Math.abs(q) ** 2.4, r = .0135 + .0025 * Math.cos(i * 2.4); ball(a, b, r, .023); ball(a * .74 + .003 * Math.cos(i * 5), b + .013, .0095, .017); ball(a * 1.10, b - .012 + .004 * Math.abs(q), .0080, .014); }
  return h;
}
const FACES = [0, 1, 2, 3].map(k => [Math.round(Math.cos(k * Math.PI / 2)), Math.round(Math.sin(k * Math.PI / 2))]);
// Out of face k: `d` from the axis, x along it, z up.
const facing = ([c, s], d, x, z) => [c * d - s * x, s * d + c * x, z];

function pedestal(g, n) {
  g.mat(METAL);
  // Low plates under the corners: a dark gap shows between the piece and the wood.
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.box([a * .118 - .036, b * .118 - .036, 0], [a * .118 + .036, b * .118 + .036, .010], {step: 1}); g.box([a * .118 - .027, b * .118 - .027, .010], [a * .118 + .027, b * .118 + .027, .024], {step: 1}); }
  g.box([-.146, -.146, .022], [.146, .146, .032], {step: 1});
  const roll = (z0, z1, half, out, count) => {
    for (const f of FACES) {
      const [k, m] = n.roll, nu = k ? count * k : 1, nv = m || 2;
      // Gadroons aslant, each a rounded lobe with a sharp cut to the next.
      skin(g, (u, v) => {
        const x = (u * 2 - 1), t = Math.sin(Math.PI * v), q = (u * count + (v - .5) * .9), w = q - Math.floor(q), lobe = k ? Math.sqrt(Math.max(0, 1 - (2 * w - 1) ** 2)) : .8, d = half + out * t * (.45 + .55 * lobe);
        return facing(f, d, x * d, mix(z0, z1, v));
      }, nu, nv, {size: [half * 2, z1 - z0]});
    }
  };
  roll(.032, .070, .152, .017, 13);
  g.loft([[.150, .070], [.150, .075]].map(([h, z]) => [[-h, -h, z], [h, -h, z], [h, h, z], [-h, h, z]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
  for (const f of FACES) {
    const [nu, nv] = n.face, bare = n.face[0] < 8;
    skin(g, (u, v) => { const z = mix(.075, .375, v), [h] = steps(WAIST, z), x = (u * 2 - 1) * h; return facing(f, h + (bare ? 0 : worked(x, z)), x, z); }, nu, nv, {size: [.24, .30]});
  }
  g.loft([[.1205, .375], [.126, .379], [.126, .385]].map(([h, z]) => [[-h, -h, z], [h, -h, z], [h, h, z], [-h, h, z]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
  roll(.385, .414, .124, .013, 13);
  roll(.414, .443, .138, .015, 15);
  g.box([-.140, -.140, .441], [.140, .140, FOOT], {step: 1});
  // A leafy scroll on each lower corner.
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + k * Math.PI / 2, D = Math.SQRT2;
    leaf(g, n, a, [[.132 * D, .148], [.140 * D, .118], [.150 * D, .094], [.166 * D, .072], [.176 * D, .052], [.166 * D, .038]], .017, {thick: .007, lobes: 4});
    if (n.small > 5) for (const e of [-1, 1]) { const c = Math.cos(a), s = Math.sin(a), r = .160 * D, o = [c * r - s * e * .0135, s * r + c * e * .0135]; button(g, n, [...o, .054], [-s * e, c * e, 0], .014, .004); }
  }
}
// A small round boss, its face to `T`: the eye of a scroll.
function button(g, n, c, T, r, h) {
  const X = [0, 0, 1], Y = [T[1], -T[0], 0], N = n.small, q = (k, z, i) => { const a = i / N * TAU; return c.map((v, j) => v + X[j] * k * Math.cos(a) + Y[j] * k * Math.sin(a) + T[j] * z); };
  const rows = [[r, 0], [r, h], [r * .7, h * 1.2], [r * .6, h * .6], [r * .35, h * .7], [r * .3, h * 1.7], [.0004, h * 2]].map(([k, z]) => Array.from({length: N}, (_, i) => q(k, z, i)));
  g.loft(rows, {closeU: true});
}

// --- leaves ----------------------------------------------------------------------
// An acanthus leaf: its rib along [r, z] in the plane at angle `a`, half breadth
// `wide`, cut into lobes, a groove either side of the rib. It has a front and a back.
function leaf(g, n, a, rib, wide, {thick = .003, lobes = 5, at = [0, 0], cup = .25} = {}) {
  const c = Math.cos(a), s = Math.sin(a), len = [0]; for (let i = 1; i < rib.length; i++) len.push(len[i - 1] + Math.hypot(rib[i][0] - rib[i - 1][0], rib[i][1] - rib[i - 1][1]));
  const L = len.at(-1), P = rib.map((q, i) => [len[i] / L, ...q]), on = t => {      // evenly bent
    const [r, z] = steps(P, t), [ra, za] = steps(P, t - .07), [rb, zb] = steps(P, t + .07); return [(r * 2 + ra + rb) / 4, (z * 2 + za + zb) / 4]; };
  const half = t => wide * Math.sin(Math.PI * clamp(.16 + .80 * t)) ** .7 * (1 - .22 * Math.abs(Math.sin(t * lobes * Math.PI)) ** 5) + .0006;
  const put = side => (u, v) => {
    const x = u * 2 - 1, [r, z] = on(v), [r1, z1] = on(Math.min(1, v + .02)), [r0, z0] = on(Math.max(0, v - .02)), l = Math.hypot(r1 - r0, z1 - z0) || 1, N = [(z1 - z0) / l, -(r1 - r0) / l];
    const w = half(v), rise = side * thick * (1 - x * x) ** .5 * (.55 + .45 * Math.cos(x * 9)) - cup * w * x * x, R = r + N[0] * rise, Z = z + N[1] * rise;
    return [at[0] + c * R - s * w * x, at[1] + s * R + c * w * x, Z];
  };
  const [nu, nv] = n.leaf; skin(g, put(1), nu, nv, {size: [wide * 2, L]}); if (n.small > 5) skin(g, put(-1), nu, nv, {flip: true, size: [wide * 2, L]});
}

// --- stem, bowl, vase --------------------------------------------------------------
function stem(g, n) {
  g.mat(METAL);
  const ring = (count, half, rib, wide, more) => { for (let i = 0; i < count; i++) leaf(g, n, (i + half) / count * TAU, rib, wide, more); };
  const [few, many] = n.small > 5 ? [8, 16] : [5, 8];
  // Round foot under a skirt of leaves, a collar, the stem widening upwards.
  spin(g, [[.112, .450], [.112, .455], [.104, .461], [.080, .478], [.058, .498], [.046, .508], [.048, .513], [.047, .521], [.040, .525], [.036, .533], [.036, .560], [.040, .600], [.046, .640], [.050, .662], [.050, .672]], n.round);
  ring(many, 0, [[.047, .507], [.062, .497], [.084, .479], [.108, .4625], [.124, .4585], [.129, .4615]], .0245, {thick: .0045, lobes: 3});
  ring(few, .5, [[.035, .528], [.039, .560], [.044, .600], [.050, .636], [.058, .655], [.066, .650]], .0190, {thick: .0060, lobes: 6});
  ring(few, 0, [[.046, .668], [.062, .668], [.078, .661], [.088, .648], [.086, .639]], .0290, {thick: .0040, lobes: 3});         // collar of drooping leaves
  // Broad shallow bowl, gadrooned, under a plain neck between two fillets.
  const lobes = 28, bowl = [[.050, .672], [.072, .678], [.098, .694], [.118, .716], [.129, .740], [.1305, .752], [.124, .760]], K = n.round > 30 ? 6 : 4;
  if (n.small > 5) skin(g, (u, v) => { const [r0, z] = steps(bowl.map((q, i) => [i / 6, ...q]), v), a = u * TAU, r = r0 - .0050 * (1 - Math.sqrt(Math.max(0, 1 - (2 * (u * lobes - Math.floor(u * lobes)) - 1) ** 2))) * Math.min(1, 6 * (1 - v)); return [r * Math.cos(a), r * Math.sin(a), z]; }, lobes * K, 7, {size: [.8, .13]});
  else spin(g, bowl, n.round);
  spin(g, [[.124, .760], [.098, .762], [.096, .765], [.096, .769], [.092, .771], [.090, .782], [.092, .796], [.098, .803], [.128, .805], [.134, .808], [.134, .813], [.128, .818], [.098, .828], [.070, .838], [.060, .846]], n.round);
  if (n.small > 5) for (let i = 0, N = n.round > 30 ? 72 : 36; i < N; i++) { const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a), w = .0020; g.box([.1335 * c - w, .1335 * s - w, .8075], [.1335 * c + w, .1335 * s + w, .8135], {step: 1}); }      // its fretted edge
  // Upper vase: a plain bucket with two bands, from which the higher arms spring.
  spin(g, [[.060, .846], [.050, .852], [.052, .866], [.057, .890], [.0615, .892], [.0615, .902], [.058, .904], [.061, .930], [.064, .954], [.069, .957], [.069, .962], [.074, .966], [.074, .974], [.066, .977], [.036, .982]], n.round);
  ring(few, .5, [[.050, .848], [.057, .864], [.061, .884], [.068, .894]], .0150, {thick: .003, lobes: 3});
  // On it the vase of leaves and its bud.
  spin(g, [[.036, .982], [.026, .990], [.024, 1.000], [.034, 1.012], [.042, 1.036], [.040, 1.064], [.030, 1.084], [.022, 1.098], [.024, 1.112], [.030, 1.128], [.026, 1.146], [.014, 1.158], [.012, 1.170], [.013, 1.182], [.007, 1.196], [.0003, 1.202]], n.round);
  ring(few, 0, [[.026, .996], [.040, 1.014], [.047, 1.040], [.049, 1.066], [.060, 1.080], [.064, 1.074]], .0160, {thick: .0035, lobes: 4});
  ring(few, .5, [[.023, 1.094], [.030, 1.110], [.035, 1.130], [.044, 1.146], [.048, 1.141]], .0125, {thick: .003, lobes: 3});
  // Six S-handles from the stem's head to the rim, each rolled in at its end: seen at
  // both sides and the front, the pairs at the sides one behind the other.
  const S = [[.050, .674], [.084, .676], [.122, .690], [.148, .714], [.159, .744], [.152, .772], [.132, .785], [.114, .780], [.110, .768], [.118, .762], [.124, .769]];
  for (let i = 0; i < 6; i++) leaf(g, {...n, leaf: [n.leaf[0], Math.ceil(n.leaf[1] * 2.2)]}, i / 6 * TAU, S, .0080, {thick: .0060, lobes: 0, cup: 0});
}

// --- an arm and its light -------------------------------------------------------------
const PATH = {
  low: [[.090, .832], [.125, .824], [.170, .820], [.215, .826], [.255, .846], [.286, .880], [.303, .918], [ARM.low.r, ARM.low.z]],
  high: [[.058, .930], [.085, .940], [.120, .955], [.156, .985], [.182, 1.030], [ARM.high.r, ARM.high.z]],
};
// `root`: where it leaves the middle. Low arms part two and two from one root.
function arm(g, n, tier, a, root = a) {
  g.mat(METAL);
  const [around, along] = n.arm, P = PATH[tier], len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const Q = P.map((q, i) => [len[i] / len.at(-1), ...q]), on = t => { const [r, z] = steps(Q, t), [x, y] = steps(Q, t - .06), [k, m] = steps(Q, t + .06); return [(2 * r + x + k) / 4, (2 * z + y + m) / 4]; };
  skin(g, (u, v) => {
    const way = mix(root, a, soft(-.1, .85, v)), c = Math.cos(way), s = Math.sin(way), q = u * TAU, [r, z] = on(v), [r1, z1] = on(Math.min(1, v + .02)), [r0, z0] = on(Math.max(0, v - .02)), l = Math.hypot(r1 - r0, z1 - z0) || 1, N = [-(z1 - z0) / l, (r1 - r0) / l];
    // Grooved: four hollows along the bar, thicker where it springs.
    const R = mix(.0092, .0068, v) * (around > 4 ? 1 - .20 * Math.abs(Math.cos(q * 2)) ** 3 : 1), x = R * Math.cos(q), y = R * Math.sin(q), k = r + N[0] * x;
    return [c * k - s * y, s * k + c * y, z + N[1] * x];
  }, around, along, {flip: true, size: [.045, .4]});
  // Leaves where it springs: over a low pair one, over and under a high arm two.
  if (n.small > 5) {
    if (tier === 'high') { leaf(g, n, a, [[.060, .938], [.080, .955], [.104, .966], [.128, .984], [.140, .980]], .012, {thick: .003, lobes: 4}); leaf(g, n, a, [[.058, .912], [.078, .920], [.102, .930], [.124, .934], [.134, .924]], .011, {thick: .003, lobes: 4}); }
    else if (a > root) leaf(g, n, root, [[.100, .838], [.128, .834], [.156, .834], [.176, .846], [.186, .842]], .019, {thick: .004, lobes: 4});
  }
  const {r, z, tip} = ARM[tier]; candle(g, n, Math.cos(a) * r, Math.sin(a) * r, z, tip);
}
// Drooping leaf cup, fluted socket, candle and pointed bulb; its cup at z.
function candle(g, n, x, y, z, tip) {
  const N = n.small, up = (line, k = N) => g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x, y, 0], flip: false}, () => spin(g, line.map(([r, h]) => [r, h]), k)), socket = z + .100, wax = tip - .092;
  g.mat(METAL);
  const base = z, top = socket;
  up([[.006, base - .004], [.017, base + .006], [.020, base + .014], [.012, base + .022], [.010, base + .030], [.021, base + .036], [.0235, base + .042], [.019, base + .048]]);
  const count = n.cup; for (let i = 0; i < count; i++) leaf(g, {...n, leaf: [Math.max(2, n.leaf[0] / 2), Math.ceil(n.leaf[1] / 2)]}, i / count * TAU + x * 9, [[.009, base + .024], [.022, base + .023], [.033, base + .012], [.037, base - .004], [.034, base - .011]], .0145, {thick: .0025, lobes: 2, at: [x, y]});
  if (N > 5) skin(g, (u, v) => { const a = u * TAU, r = .0178 + .0012 * v - .0018 * Math.abs(Math.sin(a * 5)); return [x + r * Math.cos(a), y + r * Math.sin(a), mix(base + .048, top - .005, v)]; }, 20, 1, {size: [.11, .05]});
  up([[.0185, top - .005], [.0225, top - .003], [.0225, top + .001], [.0125, top + .002]]);
  g.mat(WAX); up([[.0125, top], [.0125, wax], [.009, wax + .002]]);
  g.mat(FLAME); up([[.0085, wax], [.0135, wax + .012], [.0168, wax + .030], [.0150, wax + .050], [.0090, wax + .070], [.0035, wax + .084], [.0002, tip]]);
}
