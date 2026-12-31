// Typewriter of the enquiry office: an Underwood Standard No. 5. The cash book of Olympic for April
// 1912 has a printed line "Typewriting" among what the office charged for, and two receipts of Titanic
// for typewriting are known, so there was a machine; which make is nowhere told. This one was the most
// sold upright of its day. Sizes, parts and sources: crew/props/purser-typewriter.md.
// Axes: x toward the typist, y to the right of who faces it, z up; origin on the table, middle.
import {place} from '../core.mjs';
import {line, measure} from './_engine-letters.mjs';

const PI = Math.PI, BLACK = 'store/iron-japanned', NICKEL = 'store/nickel-plate', STEEL = 'store/steel-dressed', RUBBER = 'store/rubber-black', GOLD = 'store/gilt-dull', INK = 'store/ink-black', WHITE = 'store/paper-white', TRAVEL = .105;
// Breadth and depth of the frame; the roller: middle and radius; the arc the type bars turn on.
const HALF = .148, FRONT = .162, BACK = -.158, ROLL = {x: -.067, z: .195, r: .019, half: .133}, FAN = {x: -.035, r: .070, z: .195, open: 80, lean: 10};
const HIT = [ROLL.x + ROLL.r, 0, ROLL.z], BAR = Math.hypot(HIT[0] - FAN.x, FAN.r);   // where every type strikes, and so how long each bar is
// The four rows: middle in x, height of the tops, shift to the right in keys, and what stands on them,
// with shift above, without below. Forty-two of them, eighty-four letters and signs, and no 1.
const PITCH = .0190, R = .0070;
export const ROWS = [
  {x: .058, z: .110, off: -.55, keys: ['”2', '/3', '@4', '£5', '_6', '&7', '’8', '(9', ')0', '%-'], ends: [['MARGIN', 'RELEASE'], ['BACK', 'SPACER']]},
  {x: .078, z: .097, off: -.05, keys: ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '¼½'], ends: [null, ['TABU-', 'LATOR']]},
  {x: .098, z: .084, off: .20, keys: ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ':;', '¾?'], ends: [['SHIFT', 'LOCK'], null]},
  {x: .118, z: .071, off: .20, keys: ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '?/'], ends: [['SHIFT', 'KEY'], ['SHIFT', 'KEY']]},
];
export const KEYS = ROWS.flatMap(({x, z, off, keys}) => keys.map((says, i) => ({x, z, y: (i - (keys.length - 1) / 2 + off) * PITCH, says}))).sort((a, b) => a.y - b.y);
// Type bar i of the count, from its pin on the arc to its head: at rest it leans out from the arc and forward.
export const typeBar = (i, count = KEYS.length) => { const a = (i / (count - 1) * 2 - 1) * FAN.open * PI / 180, u = [Math.sin(a), -Math.cos(a)], t = FAN.lean * PI / 180, pin = [FAN.x, FAN.r * u[0], FAN.z + FAN.r * u[1]], d = [Math.cos(t), Math.sin(t) * u[0], Math.sin(t) * u[1]]; return {a, u, pin, head: pin.map((v, k) => v + d[k] * BAR), up: HIT}; };

export default {
  name: 'purser-typewriter', label: 'Typewriter, Underwood Standard No. 5',
  evidence: 'That there was one: cash book of the purser of Olympic, April 1912, printed line “Typewriting” (found/purser/cashbook_a.jpg); receipts for typewriting of Titanic, Christie’s, lot 3603089. The machine: US patent 559,345 (Wagner, 1896); Museums Victoria 388645 (390 by 320 by 250 mm, 42 type bars); Ingenium 1978.0913', status: 'inferred',
  note: 'The make in this office is not known. An Underwood No. 5 is chosen as the common upright of 1912. Letters by its usual board; the signs in the top row are those of English machines, inferred.',
  mount: 'table', budget: 11500, wear: 1, material: BLACK, options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 1.1, budget: 22500}, far: {with: {form: 'far'}, at: 3.5, budget: 1500}},   // one in the ship
  joints: {}, look: [0, 0, .12], photos: [],
  moving: {carriage: {how: 'slide', at: [0, 0, 0], axis: [0, 1, 0], from: -TRAVEL, to: TRAVEL, rest: .030}},
  draw(g, p) {
    const {form} = p.with, far = form === 'far', near = form === 'near', n = far ? 6 : near ? 20 : 10, box = (a, b, bevel = .0012, o = {}) => g.box(a, b, {bevel: near ? bevel : 0, ...o}), at = (x, y, z, s) => place(x, y, z, s * PI / 2, {tilt: PI / 2}); g.step = 9;
    // A slab cut to an outline in x and z, from y0 to y1.
    const slab = (ring, y0, y1, holes = []) => { g.fill(ring, ([x, z]) => [x, y0, z], {holes}); g.fill(ring, ([x, z]) => [x, y1, z], {holes, flip: true}); g.loft([...ring, ring[0]].map(([x, z]) => [[x, y0, z], [x, y1, z]]), {both: true, creaseRow: ring.map((_, i) => i)}); for (const [a, b, c, d] of holes) for (const [[u, v], [s, t]] of [[[a, b], [c, b]], [[c, b], [c, d]], [[c, d], [a, d]], [[a, d], [a, b]]]) g.loft([[u, v], [s, t]].map(([x, z]) => [[x, y0, z], [x, y1, z]]), {both: true}); };
    const round = (r, x0, x1, y1, k) => [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, r - y1, 2], [x1 - r, r - y1, 3]].flatMap(([x, y, q]) => Array.from({length: k + 1}, (_, i) => { const a = (q + i / k) * PI / 2; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }));
    // Rubber feet, and the base: a cast frame with round corners, higher before the keys.
    g.mat(RUBBER); for (const x of [-.135, .135]) for (const y of [-1, 1]) g.at(place(x, y * .122, 0), () => g.turn([[.013, 0], [.015, .004], [.013, .013], [.0004, .013]], far ? 5 : 12));
    g.mat(BLACK); const base = round(.022, BACK, FRONT, HALF, far ? 1 : near ? 6 : 3); g.mould([[-.011, .012], [0, .012], [.0025, .016], [.0025, .038], [0, .043], [-.011, .043], [-.011, .012]], base.map(([x, y]) => [x, y, 0]), {closed: true});
    box([BACK + .006, -HALF + .008, .012], [FRONT - .008, HALF - .008, .015], 0);
    if (!far) { g.mat(GOLD); const says = 'UNDERWOOD STANDARD No 5'.replace('No', 'NO'), h = .0082; line(g, says, 0, .0232, h, FRONT + .0028, {weight: .17}); for (const [y, l] of [[-1, 1], [1, 1]].map(([s]) => [s * .112, .022])) for (const z of [.0215, .0330]) g.quad([FRONT + .0028, y - l / 2, z], [0, l, 0], [0, 0, .0006]); void measure; }
    // The two cheeks: low beside the keys, then up in a sweep to the top plate, open in the middle.
    g.mat(BLACK); const sweep = Array.from({length: far ? 3 : 9}, (_, i, a) => { const t = i / (a?.length ?? (far ? 3 : 9)); return t; }).map(t => [.066 - .036 * Math.sin(t * PI / 2), .060 + .108 * (1 - Math.cos(t * PI / 2)) ** .8]);
    const cheek = [[BACK + .004, .040], [FRONT - .012, .040], [FRONT - .012, .050], [.076, .056], ...sweep, [.028, .172], [BACK + .004, .172]];
    for (const s of [-1, 1]) slab(cheek, s * HALF - (s > 0 ? .009 : 0), s * HALF + (s > 0 ? 0 : .009), far ? [] : [[-.128, .062, .010, .146]]);
    // Top plates to left and right, the plate at the back, the plate over the keys with its gold lines.
    for (const s of [-1, 1]) box([BACK + .010, Math.min(s * .088, s * (HALF - .002)), .166], [.028, Math.max(s * .088, s * (HALF - .002)), .172]);
    box([BACK + .004, -HALF + .009, .043], [BACK + .009, HALF - .009, .166], 0); for (const s of [-1, 1]) box([.022, Math.min(s * .094, s * (HALF - .009)), .118], [.028, Math.max(s * .094, s * (HALF - .009)), .168], 0);
    if (!far) { g.mat(GOLD); for (const s of [-1, 1]) { const a = s * .098, b = s * (HALF - .013), [l, r] = [Math.min(a, b), Math.max(a, b)]; for (const q of [[l, .123, r - l, .0006], [l, .161, r - l, .0006], [l, .123, .0006, .0386], [r - .0006, .123, .0006, .0386]]) g.quad([.0284, q[0], q[1]], [0, q[2], 0], [0, 0, q[3]]); } }

    // The basket: a half ring of slotted steel, the bars at rest on a felt strip, every head with its type.
    const arc = (x, r0, r1, a0, a1, k) => Array.from({length: k + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / k) * PI / 180; return [r0, r1].map(r => [x, r * Math.sin(a), FAN.z - r * Math.cos(a)]); }), O = FAN.open + 6, k = far ? 6 : near ? 40 : 18;
    g.mat(NICKEL); for (const [x, f] of [[FAN.x - .006, true], [FAN.x + .006, false]]) g.loft(arc(x, FAN.r - .007, FAN.r + .012, -O, O, k), {flip: f, both: true}); for (const r of [FAN.r - .007, FAN.r + .012]) g.loft(arc(FAN.x - .006, r, r, -O, O, k).map(([a]) => [a, [FAN.x + .006, a[1], a[2]]]), {both: true});
    g.mat(BLACK); const rest = FAN.r + BAR * Math.sin(FAN.lean * PI / 180) + .0045, xs = FAN.x + BAR * .80; for (const [r0, x0, x1] of [[rest, xs - .007, xs + .007]]) g.loft(arc(0, r0, r0 + .003, -O, O, k).map(([a, b]) => [[x0, a[1], a[2]], [x1, a[1], a[2]], [x1, b[1], b[2]], [x0, b[1], b[2]]]), {both: true, creaseCol: [1, 2]});
    for (const s of [-1, 1]) box([xs - .006, Math.min(s * (rest - .001), s * .096), FAN.z - .030], [xs + .006, Math.max(s * (rest - .001), s * .096), FAN.z - .024], 0);
    const count = far ? 13 : KEYS.length; for (let i = 0; i < count; i++) { const {a, pin, head} = typeBar(i, count), side = [0, Math.cos(a), Math.sin(a)], w = .0007, D = [0, 1, 2].map(j => (head[j] - pin[j]) / BAR), up = [D[1] * side[2] - D[2] * side[1], D[2] * side[0] - D[0] * side[2], D[0] * side[1] - D[1] * side[0]], P = (l, s, h) => [0, 1, 2].map(j => pin[j] + D[j] * l + side[j] * s * w + up[j] * h);
      g.mat(NICKEL); const cut = (l, h0, h1, q = 1) => [[-q, h0], [q, h0], [q, h1], [-q, h1], [-q, h0]].map(([s, h]) => P(l, s, h)); if (far) { g.loft([[-1.6, 0], [1.6, 0]].map(([s, h]) => [P(0, s, h), P(BAR, s, h)]), {both: true}); continue; }
      g.loft([cut(-.004, -.0028, .0028), cut(BAR * .5, -.0018, .0018), cut(BAR - .004, -.0014, .0014)], {both: true, creaseCol: [1, 2, 3]}); g.loft([cut(BAR - .004, -.0045, .0045, 2), cut(BAR, -.0045, .0045, 2)], {both: true, creaseCol: [1, 2, 3]}); if (near) g.fill([[-2, -.0045], [2, -.0045], [2, .0045], [-2, .0045]], ([s, h]) => P(BAR, s, h)); }
    // Where the type strikes: the upright guide of the ribbon, and the ribbon to its two spools.
    g.mat(NICKEL); for (const s of [-1, 1]) box([HIT[0] + .0060, s * .0065 - .0008, HIT[2] - .032], [HIT[0] + .0070, s * .0065 + .0008, HIT[2] + .008], 0); box([HIT[0] + .0060, -.0073, HIT[2] - .032], [HIT[0] + .0070, .0073, HIT[2] - .024], 0);   // clear of the scale of the carriage
    const SP = {x: -.004, y: .117, z: .172, r: .0265}; for (const s of [-1, 1]) {
      g.at(place(SP.x, s * SP.y, SP.z), () => { g.mat(NICKEL); const N = far ? 8 : near ? 32 : 16; g.turn([[SP.r, 0], [SP.r, .001], [.004, .001]], N); g.turn([[.004, .0165], [SP.r, .0165], [SP.r, .0175], [.006, .0175], [.005, .022], [.0004, .0225]], N); g.mat(INK); g.turn([[s < 0 ? .021 : .014, .001], [s < 0 ? .021 : .014, .0165]], N); });
      if (far) continue; g.mat(INK); const r = s < 0 ? .021 : .014, line = [[SP.x - r * .9, s * (SP.y - r * .3), SP.z + .009], [-.026, s * .074, .186], [HIT[0] + .0045, s * .012, HIT[2] - .009], [HIT[0] + .0030, 0, HIT[2] - .009]]; g.loft([0, .0125].map(u => line.map(([x, y, z]) => [x, y, z - .004 + u])), {both: true});
      g.mat(NICKEL); g.at(place(-.026, s * .074, .172), () => g.turn([[.0022, 0], [.0022, .021], [.0004, .022]], near ? 10 : 6)); }

    // Keys. Each a ring of nickel with its letters under glass, on a stem and a lever that runs in below the basket.
    const button = (x, y, z, dark) => { g.mat(NICKEL); g.at(place(x, y, z - .005), () => g.turn([[.0050, 0], [R + .0012, .0018], [R + .0012, .0048], [R, .0054], [R - .0003, .0048]], near ? 20 : 8, {crease: 50})); g.mat(dark ? BLACK : WHITE); g.at(place(x, y, z), () => g.turn([[R, -.0002], [.0004, .0002]], near ? 20 : 8)); };
    const words = (x, y, z, T, ink) => { g.mat(ink); g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [x, y, z + .0005], flip: false}, T); };
    const lever = (x, y, z) => { g.mat(STEEL); const w = .0007; g.box([x - .003, y - w, .046], [x + .003, y + w, z - .005], {skip: '+z-z'}); g.box([-.060, y - w, .046], [x + .003, y + w, .051], {skip: '-x'}); };
    if (far) for (const row of ROWS) { g.mat(WHITE); const c = row.off * PITCH, w = row.keys.length * PITCH / 2; g.box([row.x - R, c - w, row.z - .004], [row.x + R, c + w, row.z], {}); }
    else { for (const {x, y, z, says} of KEYS) { button(x, y, z); lever(x, y, z); words(x, y, z, () => { const [a, b] = says; if (b) { line(g, a, 0, .0007, .0042, 0, {weight: .15}); line(g, b, 0, -.0049, .0042, 0, {weight: .15}); } else line(g, a, 0, /[,.]/.test(a) ? -.002 : -.0031, /[,.]/.test(a) ? .0075 : .0064, 0, {weight: .14}); }, INK); }
      for (const row of ROWS) for (const [e, T] of row.ends.entries()) if (T) { const y = (row.off + (e ? 1 : -1) * ((row.keys.length - 1) / 2 + 1.12)) * PITCH, {x, z} = row; button(x, y, z, true); lever(x, Math.sign(y) * Math.min(Math.abs(y), HALF - .014), z); if (near) words(x, y, z, () => T.forEach((t, i) => line(g, t, 0, .0008 - i * .0030, Math.min(.0019, .0105 / measure(t)), 0, {weight: .16})), WHITE); }
      // The button of the two-coloured ribbon, to the right over the keys.
      g.mat(NICKEL); g.at(place(.028, .108, .142, 0, {tilt: PI / 2}), () => g.turn([[.009, 0], [.009, .002], [.004, .003], [.004, .010], [.0004, .011]], near ? 20 : 8)); g.mat('store/dull-red-paint'); g.quad([.0305, .1005, .1405], [0, .0035, 0], [0, 0, .003]); }
    // The bar between the words.
    g.mat(BLACK); box([.138, -.078, .055], [.149, .078, .061], .0025); for (const y of [-.060, .060]) box([.030, y - .002, .044], [.146, y + .002, .056], 0);

    // Behind: the rail of the carriage, its toothed rack, the drum of the spring that draws it.
    g.mat(STEEL); box([-.112, -HALF + .010, .169], [-.106, HALF - .010, .1755], 0); if (!far) { g.at(place(BACK, -.090, .120, PI, {tilt: PI / 2}), () => { g.mat(NICKEL); g.turn([[.024, -.004], [.026, -.002], [.026, .012], [.022, .015], [.006, .016], [.0004, .018]], n); }); g.mat(BLACK); box([BACK - .012, -.020, .118], [BACK + .006, .030, .160], .002); g.mat(NICKEL); box([BACK - .010, -.110, .174], [BACK - .006, .110, .180], 0); }
    p.move('carriage', () => {
      const {x, z, r, half: L} = ROLL; g.mat(RUBBER); g.at(at(x, -L, z, 1), () => g.turn([[.0004, 0], [r, 0], [r, 2 * L], [.0004, 2 * L]], far ? 10 : near ? 40 : 22));
      // Ends of the carriage, then the knobs: black, milled, one to each side.
      const end = [[x - .042, .176], [x + .012, .176], [x + .021, .190], [x + .016, .212], [x - .004, .222], [x - .042, .212]]; for (const s of [-1, 1]) { g.mat(BLACK); slab(end, s * (L + (s > 0 ? .002 : .008)), s * (L + (s > 0 ? .008 : .002)));
        g.mat(NICKEL); g.at(at(x, s * (L + .008), z, s), () => g.turn([[.006, 0], [.006, .016], [.0004, .016]], n)); g.mat(BLACK); g.at(at(x, s * (L + .024), z, s), () => { const N = near ? 28 : n; g.turn([[.0004, 0], [.015, 0], [.0172, .0015], [.0172, .0125], [.015, .015], [.0004, .0165]], N); if (near) for (let i = 0; i < 28; i++) { const a = i / 14 * PI; g.at(place(.0172 * Math.cos(a), .0172 * Math.sin(a), .002, a), () => g.box([-.0004, -.0010, 0], [.0007, .0010, .010])); } });
        if (!far) { g.mat(NICKEL); g.tube([[x + .012, s * (L + .010), .186], [x + .022, s * (L + .014), .200], [x + .030, s * (L + .013), .212]], .0022, near ? 8 : 5, {caps: true}); } }
      g.mat(BLACK); box([x - .044, -L, .178], [x - .036, L, .188]); g.mat(NICKEL); box([x + .0215, -L, .1735], [x + .0235, L, .1812], 0);
      // The scale before the roller, a line to every letter; the bail with its two small rollers.
      if (!far) { g.mat(INK); for (let i = 0; i <= 84; i++) if (near || i % 10 === 0) g.quad([x + .0237, (i - 42) * .00294 - .0002, .1755], [0, .0004, 0], [0, 0, i % 10 ? .0022 : .0045]);
        g.mat(NICKEL); g.tube([[x + .011, -L, .215], [x + .011, L, .215]], .0016, near ? 8 : 5); for (const y of [-.062, .062]) { g.mat(RUBBER); g.at(at(x + .011, y - .006, .2155, 1), () => g.turn([[.0004, 0], [.0052, 0], [.0052, .012], [.0004, .012]], near ? 16 : 8)); g.mat(NICKEL); g.loft([0, .009].map(d => [[x - .020, y - .0045 + d, .222], [x - .004, y - .0045 + d, .2160], [x + .012, y - .0045 + d, .2120], [x + .0205, y - .0045 + d, .200]]), {both: true}); } }
      // The lever that turns the roller by a line and brings the carriage back, at the left.
      g.mat(NICKEL); g.tube([[x + .004, -L - .012, .218], [x + .026, -L - .020, .226], [x + .058, -L - .022, .226], [x + .076, -L - .016, .222]], t => .0030 - .0008 * t, far ? 4 : near ? 10 : 6, {caps: true}); if (!far) g.at(at(x - .004, -L - .007, .214, -1), () => g.turn([[.010, 0], [.010, .003], [.006, .005], [.0004, .005]], n));
      // The support of the paper, leaning back, with the name across it, and its two side stops.
      const t = 24 * PI / 180, F = {X: [Math.cos(t), 0, Math.sin(t)], Y: [0, 1, 0], Z: [-Math.sin(t), 0, Math.cos(t)], o: [x - .024, 0, .204], flip: false}; g.at(F, () => { const w = .112, c = .012, ring = [[-w, 0], [w, 0], ...[0, .5, 1].map(q => [w - c + c * Math.cos(q * PI / 2), .052 - c + c * Math.sin(q * PI / 2)]), ...[0, .5, 1].map(q => [c - w - c * Math.sin(q * PI / 2), .052 - c + c * Math.cos(q * PI / 2)])]; g.mat(BLACK); g.fill(ring, ([y, h]) => [.0008, y, h]); g.fill(ring, ([y, h]) => [-.0008, y, h], {flip: true}); g.loft([...ring, ring[0]].map(([y, h]) => [[-.0008, y, h], [.0008, y, h]]), {both: true});
        if (far) return; g.mat(GOLD); line(g, 'UNDERWOOD', 0, .0165, .0190, .0012, {weight: .20, gap: .26}); for (const [y, h, l, d] of [[-.106, .006, .212, .0007], [-.106, .046, .212, .0007], [-.106, .006, .0007, .040], [.1053, .006, .0007, .040]]) g.quad([.0012, y, h], [0, l, 0], [0, 0, d]); });
      if (!far) { g.mat(NICKEL); box([x - .050, -L - .004, .186], [x - .047, L + .004, .194], 0); if (near) for (let i = 0; i < 88; i++) g.box([x - .0515, (i - 44) * .003, .194], [x - .0465, (i - 44) * .003 + .0014, .196], {skip: '-z'}); }
    });
  },
};
