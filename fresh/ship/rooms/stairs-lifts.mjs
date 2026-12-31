// Three first-class lifts behind the forward staircase.
//
// Form of the fronts: The Shipbuilder 1911, Fig. 74 (Olympic), scaled from its
// 1.95 m arches. Places: Titanic's plans. Size of the cars, their mahogany,
// seat, lamp and glazed roof: the text on the lifts in the same number.
import {place, mix} from '../core.mjs';
import {plan, deckZ, headAt, sheetOf, LIFT_LOBBY} from '../plan.mjs';
import {range, relief, rolls} from './stairs-sculpt.mjs';
import {F74, NARA, OLY, T, bowl, inWall, inSlopedWall, mirrored, raised, oakWall} from './stairs-parts.mjs';

const FIRST = plan.lifts.find(l => l.id === 'first'), X = FIRST.front, W = FIRST.w, BACK = 165.70, EDGE = 3.022;
const NEXT = {E: 'D', D: 'C', C: 'B', B: 'A', A: 'boat'};
const floor = d => deckZ(d, X), height = d => deckZ(NEXT[d], X) - .1 - floor(d);
// Where each car stands, from starboard to port. The plan gives no positions.
const CAR = {0: 'A', 1: 'D', 2: 'B'};
const OPEN = .465, SPRING = 1.485, CROWN = 1.95;   // half width, springing and head of the arch

const SIDE = OPEN + .15 + .115;                    // middle of the pilaster beside an arch

// Broad fluted pilaster with a plain moulded head. Its top is at `top`.
function pilaster(g, x, top, {oak}) {
  const w = .115, y = T, z0 = .19, z1 = top - .085, n = 6;
  g.mat(oak);
  g.box([x - w - .018, y, 0], [x + w + .018, y + .058, .14], {bevel: .006}); g.box([x - w - .008, y, .14], [x + w + .008, y + .050, z0], {bevel: .008});
  const sect = d => { const p = [[-w, 0], [-w, .036]]; for (let k = 0; k < n; k++) { const c = -w + .012 + (2 * w - .024) * (k + .5) / n, r = (w - .012) / n * .74; for (const q of range(0, Math.PI, 4)) p.push([c - r * Math.cos(q), .036 - .013 * d * Math.sin(q)]); } p.push([w, .036], [w, 0]); return p; };
  const rows = [[z0, 0], [z0 + .03, 0], [z0 + .05, 1], [mix(z0, z1, .5), 1], [z1 - .05, 1], [z1 - .03, 0], [z1, 0]];
  g.loft(rows.map(([z, d]) => sect(d).map(([u, o]) => [x + u, y + o, z])), {flip: true, creaseCol: range(1, 5 * n + 2, 5 * n + 1), uv: (a, b) => [rows[a][0], b * .012]});
  g.mould([[.0, 0], [.008, .006], [.008, .016], [.002, .020], [.004, .040], [.018, .055], [.022, .068], [.022, .085]].map(([o, u]) => [o, u + z1]), [[x + w, y, 0], [x + w, y + .036, 0], [x - w, y + .036, 0], [x - w, y, 0]], {step: 1});
}
// One bay in the frame of the wall: x along it, y into the hall, z up.
function front(g, H, kind, {oak, carve}) {
  const up = z => z <= CROWN ? z : mix(CROWN, H, (z - CROWN) / (2.795 - CROWN)), h = W / 2, y = T;
  const arc = (r, n = 16) => range(0, Math.PI, n).map(q => [r * Math.cos(q), SPRING + r * Math.sin(q)]);
  g.mat(oak); g.step = .3;
  // Ground of the bay, with the arch cut out of it: two halves that meet over the crown.
  for (const e of [-1, 1]) {
    const a = range(0, Math.PI / 2, 9).map(q => [OPEN * Math.cos(q), SPRING + OPEN * Math.sin(q)]);
    g.fill([[OPEN, 0], ...a, [0, H], [h, H], [h, 0]].map(([x, z]) => [e * x, z]), ([x, z]) => [x, y, z], {uv: ([x, z]) => [z, x], flip: true});
  }
  // Reveal, then the moulded archivolt and its keystone.
  const line = [[OPEN, 0], ...arc(OPEN), [-OPEN, 0]];
  g.loft([line.map(([x, z]) => [x, y, z]), line.map(([x, z]) => [x, y - .15, z])], {both: true});
  g.mould([[.105, 0], [.105, .020], [.090, .034], [.070, .030], [.055, .020], [.030, .024], [.012, .034], [0, .026], [0, 0]], [[-OPEN, y, 0], ...arc(OPEN).reverse().map(([x, z]) => [x, y, z]), [OPEN, y, 0]], {up: [0, 1, 0], step: .5});
  g.box([-.05, y, CROWN - .01], [.05, y + .062, up(2.1)], {bevel: .012});
  for (const e of [-1, 1]) pilaster(g, e * SIDE, up(2.1), {oak});
  // Architrave, pediment and carved frieze.
  g.mat(oak);
  const run = (o, z, a = h, b = -h) => g.mould(o.map(([p, q]) => [p, q + z]), [[a, y, 0], [b, y, 0]], {step: .4});
  const s = (up(2.25) - up(2.1)) / .15;
  run([[0, 0], [.056, .004], [.056, .040], [.064, .044], [.064, .080], [.078, .095], [.092, .118], [.104, .130], [.104, .148], [0, .15]].map(([a, b]) => [a, b * s]), up(2.1));
  const z0 = up(2.25), z1 = up(2.62), p = h - .06, ped = kind ? range(-1, 1, 14).map(t => [-p * t, z0 + .05 + (z1 - z0 - .06) * Math.sqrt(1 - t * t * .985)]) : [[p, z0 + .045], [0, z1], [-p, z0 + .045]];
  g.mould([[-.035, 0], [-.035, .040], [-.018, .050], [-.010, .075], [.012, .092], [.020, .110], [.020, 0]], ped.map(([x, z]) => [x, y, z]), {up: [0, 1, 0], step: .4});
  g.mould([[-.022, 0], [-.022, .085], [0, .105], [.020, .110], [.020, 0]], [[p, y, z0 + .02], [-p, y, z0 + .02]], {up: [0, 1, 0], step: .4});
  // The middle bay carries a scrolled shield that breaks its pediment.
  if (kind) {
    g.mat(carve);
    const c = [], m = .27, q = (z1 - z0 + .02) / .37, put = (x0, v0, x1, v1, r0, r1 = r0, l = 0, flat = .9) => { for (const e of [-1, 1]) c.push([m + e * x0, v0 * q, m + e * x1, v1 * q, r0, r1, l, flat]); };
    c.push([m, .15 * q, m, .20 * q, .052, .058, .016, .45]);
    for (let i = 0; i < 18; i++) { const p = i => [.072 * Math.cos(i / 18 * 6.2832), .175 + .098 * Math.sin(i / 18 * 6.2832)]; const [a, b] = p(i), [d, e] = p(i + 1); c.push([m + a, b * q, m + d, e * q, .011, .011, .016, .9]); }
    // Ground behind the shield, two pairs of scrolls and a crest.
    put(.0, .10, .095, .10, .055, .040, .004, .16); put(.0, .24, .115, .235, .055, .045, .004, .16);
    for (let i = 0; i < 22; i++) { const s = i => { const t = i / 22, a = 7.2 * t - 2.4, r = .046 * (1 - .82 * t); return [r * Math.cos(a), r * Math.sin(a)]; }, [a, b] = s(i), [d, e] = s(i + 1), w = .013 - .005 * i / 22; put(.132 + a, .240 + b, .132 + d, .240 + e, w, w, .014); put(.112 + a * .85, .088 - b * .85, .112 + d * .85, .088 - e * .85, w, w, .013); }
    put(.0, .295, .045, .275, .012, .009, .016); for (const a of [0, .45, .9]) put(.0, .295, .036 * Math.sin(a), .295 + .042 * Math.cos(a), .009, .012, .014); put(.0, .055, .055, .060, .014, .009, .012);
    const f = rolls(c, .003); relief(g, -m, z0 + .02, m, z0 + .03 + .37 * q, y + .001, f, .0062, {mask: (u, v) => f(u, v) > .0015});
  }
  const f0 = up(2.63), f1 = up(2.70);
  g.mat('stairsLeafBeam'); if (oak === 'stairsWhite') g.mat(oak); run([[.012, 0], [.012, f1 - f0]], f0);
  g.mat(oak); run([[0, -.012], [.022, -.010], [.022, 0], [.012, .002]], f0);
  run([[.012, 0], [.030, .008], [.038, .024], [.060, .036], [.085, .056], [.092, .072], [.104, .076], [.104, H - f1]], f1);
}
// Wrought gate: close bars under a fan of scrolls.
function gate(g) {
  const y = T - .115, r = OPEN - .012, hz = SPRING - .02; g.mat('stairsIron');
  const bar = (p, q, w = .008) => g.tube([p, q].map(([x, z]) => [x, y, z]), w, 5);
  for (const [z, w] of [[.03, .012], [.18, .009], [.80, .009], [.96, .009], [hz - .12, .009], [hz, .012]]) bar([-r, z], [r, z], w);
  for (let i = 0; i <= 10; i++) { const x = mix(-r, r, i / 10); bar([x, .03], [x, hz], i % 5 ? .006 : .011); }
  const curl = (cx, cz, q, from, turns) => g.tube(range(0, 1, 16).map(t => { const a = from + turns * 6.283 * t, k = q * (1 - .8 * t ** .8); return [cx + k * Math.cos(a), y, cz + k * Math.sin(a)]; }), .0055, 4);
  for (let i = 0; i < 5; i++) { const x = mix(-r, r, (i + .5) / 5); curl(x - .035, .88, .034, 0, 1.3); curl(x + .035, .88, .034, Math.PI, -1.3); }
  // Facing scrolls on each leaf, above and below the middle rail.
  for (const e of [-1, 1]) for (const [lo, hi] of [[.24, .76], [1.02, hz - .17]]) for (const f of [-1, 1]) {
    const c = e * r / 2, a = c + f * .115; curl(a, lo + .085, .070, f > 0 ? Math.PI : 0, f * 1.4); curl(a, hi - .07, .058, f > 0 ? Math.PI : 0, f * -1.4);
    g.tube([[a - f * .070, y, lo + .085], [a - f * .085, y, mix(lo, hi, .35)], [a - f * .040, y, mix(lo, hi, .62)], [a - f * .058, y, hi - .07]], .0065, 4);
  }
  // The head: an outer hoop, rays and paired scrolls.
  g.tube(range(0, Math.PI, 20).map(q => [r * Math.cos(q), y, SPRING + r * Math.sin(q)]), .011, 5); g.tube(range(0, Math.PI, 14).map(q => [.13 * Math.cos(q), y, hz + .13 * Math.sin(q)]), .008, 5);
  for (let i = 1; i < 6; i++) { const q = i / 6 * Math.PI, c = Math.cos(q), s = Math.sin(q); bar([.13 * c, hz + .13 * s], [r * c, SPRING + r * s], .0065); }
  for (let i = 0; i < 6; i++) { const q = (i + .5) / 6 * Math.PI, c = .33 * Math.cos(q), s = .33 * Math.sin(q); curl(c, hz + s, .068, q + Math.PI, 1.4); curl(.215 * Math.cos(q), hz + .215 * Math.sin(q), .038, q, -1.3); }
  g.mat('stairsGilt');
  for (let i = 0; i < 6; i++) { const q = (i + .5) / 6 * Math.PI; g.at(place(.33 * Math.cos(q), y + .008, hz + .33 * Math.sin(q)), () => g.turn([[.014, -.012], [.017, 0], [.012, .010], [0, .014]], 8)); }
  g.box([r - .075, y - .012, 1.02], [r - .035, y + .020, 1.13], {bevel: .004});
}
// Car, 1.63 m by 1.83 m and 2.13 m high. Its open side faces +y at y = 0.
function car(g) {
  const w = .815, d = 1.83, h = 2.13, wall = (p, q) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    inWall(g, p, q, 0, () => {
      g.mat('mahogany'); g.quad([l, 0, 0], [-l, 0, 0], [0, 0, h], {step: .3, uv: (a, b) => [b, a]});
      const n = Math.round(l / .58);
      for (let i = 0; i < n; i++) { const a = mix(.04, l - .04, i / n) + .02, b = mix(.04, l - .04, (i + 1) / n) - .02; raised(g, a, .16, b, .80, 0, {oak: 'mahogany', bold: .8}); raised(g, a, .92, b, 1.88, 0, {oak: 'mahogany', bold: .8}); }
      g.mat('mahogany'); g.mould([[0, 0], [.018, 0], [.018, .10], [0, .12]], [[l, 0, 0], [0, 0, 0]], {}); g.mould([[0, .82], [.022, .83], [.026, .86], [0, .88]], [[l, 0, 0], [0, 0, 0]], {}); g.mould([[0, 1.95], [.02, 1.96], [.03, 2.0], [.06, 2.05], [.07, 2.08], [.07, h]], [[l, 0, 0], [0, 0, 0]], {});
    });
  };
  g.mat('stairsRose'); g.quad([-w, -d, .006], [2 * w, 0, 0], [0, d, 0], {step: .4});
  // Each wall has the car on the left of its travel.
  wall([-w, 0], [-w, -d]); wall([-w, -d], [w, -d]); wall([w, -d], [w, 0]);
  // Cheeks beside the opening, seen from within, and the glazed roof.
  g.mat('mahogany');
  for (const e of [-1, 1]) g.box([Math.min(e * w, e * (OPEN + .03)), -.03, 0], [Math.max(e * w, e * (OPEN + .03)), 0, h], {step: .5});
  g.box([-OPEN - .03, -.03, 2.0], [OPEN + .03, 0, h], {});
  g.quad([-w, 0, h], [2 * w, 0, 0], [0, -d, 0], {step: .4});
  g.mould([[.04, 0], [.035, .02], [0, .024], [0, 0]], [[-.5, -1.5, h], [.5, -1.5, h], [.5, -.35, h], [-.5, -.35, h]], {closed: true, up: [0, 0, -1]});
  g.mat('shade'); g.quad([-.49, -.36, h - .004], [.98, 0, 0], [0, -1.13, 0], {step: .3});
  g.mat('mahogany'); for (const x of [-.17, .17]) g.box([x - .01, -1.49, h - .016], [x + .01, -.36, h - .003], {}); for (const y of [-1.12, -.74]) g.box([-.49, y - .01, h - .016], [.49, y + .01, h - .003], {});
  g.at(place(0, -.92, h - .01), () => bowl(g, .7));
  // Padded seat across the back.
  g.mat('mahogany'); g.box([-w + .02, -d + .02, .0], [w - .02, -d + .40, .34], {bevel: .01});
  g.mat('stairsRose'); g.box([-w + .03, -d + .02, .34], [w - .03, -d + .43, .45], {bevel: .035});
}

// Walls round the lobby, by the plan: chains of points to port, walked with the
// room on the right; `door` is an opening in the wall that begins there, from and
// to along it. Between the points of each wall stand pairs of pilasters (=), single
// ones (-) and tall panels (o), in the order of Fig. 74.
// The side of the lift block begins with its corner, where the front ends.
const BLOCK = {at: [[X, 2.99], [X, EDGE], [165.63, EDGE]], fill: ['', 'o-']}, WALLS = {
  A: [
    {at: [[165.63, 3.022], [165.63, 5.561], [168.375, 5.561], [168.375, 5.76]], fill: ['', 'o=o', ''], door: [.358, 2.238]},
    {at: [[169.223, 5.64], [169.223, 4.394], [170.90, 4.394]], fill: ['o-', '-o-']},
    BLOCK,
    {at: [[170.699, 3.028], [170.699, -3.028]], fill: ['=o=o=o='], once: true},
  ],
  B: [
    {at: [[165.63, 3.022], [165.63, 5.701], [168.342, 5.701], [168.342, 6.15]], fill: ['', 'o=o', '-'], door: [.198, 2.338]},
    {at: [[169.097, 6.08], [169.097, 5.701], [170.846, 5.701], [170.846, 4.366]], fill: ['-', 'o-o', 'o-']},
    BLOCK,
    {at: [[170.846, 3.033], [170.846, -3.033]], fill: ['=o=o=o='], once: true},
  ],
};
function lobbyWalls(g, d, H) {
  const oak = 'stairsOak', up = z => mix(CROWN, H, (z - CROWN) / (2.795 - CROWN)), deck = x => deckZ(d, x), top = up(2.1), wide = {'=': .54, '-': .28}, s = (up(2.25) - up(2.1)) / .15;
  const side = (q, {at, fill, door}) => {
    q.step = .4;
    // The entablature of the lifts and a plinth, in one length round the corners.
    const line = at.map(([x, y]) => [x, y, deck(x)]), run = (o, z, mat = oak, path = line) => { q.mat(mat); q.mould(o.map(([a, b]) => [a + T, b + z]), path, {step: .6}); };
    run([[0, 0], [.056, .004], [.056, .040], [.064, .044], [.064, .080], [.078, .095], [.092, .118], [.104, .130], [.104, .148], [0, .15]].map(([a, b]) => [a, b * s]), top);
    run([[0, 0], [0, up(2.63) - up(2.25)]], up(2.25));
    const f0 = up(2.63), f1 = up(2.70);
    // Further out than on the lifts: the white cornice of the wall lies behind.
    run([[0, -.012], [.040, -.010], [.040, 0], [.030, .002]], f0); run([[.030, 0], [.030, f1 - f0]], f0, 'stairsLeafBeam');
    run([[.030, 0], [.046, .008], [.052, .024], [.066, .036], [.085, .056], [.092, .072], [.104, .076], [.104, H - f1]], f1);
    fill.forEach((order, i) => {
      const a = at[i], b = at[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], cut = i === 0 && door ? door : null, turn = (p, c, n) => p && n ? (c[0] - p[0]) * (n[1] - c[1]) - (c[1] - p[1]) * (n[0] - c[0]) : 0;
      // Round an outer corner the ground reaches on by its thickness.
      const A = turn(at[i - 1], a, b) > 1e-6 ? T : 0, B = turn(a, b, at[i + 2]) > 1e-6 ? T : 0;
      for (const [u, v] of cut ? [[-A, cut[0]], [cut[1], l + B]] : [[-A, l + B]]) { const p = t => [a[0] + e[0] * t, a[1] + e[1] * t, deck(a[0] + e[0] * t)]; run([[0, 0], [0, .2], [0, .6], [0, 1.2], [0, 1.7], [0, top]], 0, oak, [p(u), p(v)]); run([[0, 0], [.026, 0], [.026, .13], [.014, .15], [.010, .165], [0, .17]], 0, oak, [p(u), p(v)]); }
      if (cut) { const p = t => [a[0] + e[0] * t, a[1] + e[1] * t, deck(a[0])]; run([[-.012, 0], [0, 0], [0, top - 2.02]], 2.02, oak, [p(cut[0]), p(cut[1])]); }
      if (!order) return;
      // From here along the wall from b to a, where the room lies on the left.
      const n = [...order].filter(c => c === 'o').length, rest = (l - [...order].reduce((w, c) => w + (wide[c] ?? 0), 0)) / Math.max(1, n);
      inSlopedWall(q, b, a, deck, () => { let x = n ? 0 : (l - [...order].reduce((w, c) => w + wide[c], 0)) / 2; for (const c of [...order].reverse()) { const w = wide[c] ?? rest; if (c === 'o') raised(q, x + .03, .235, x + w - .03, top - .06, T, {oak}); else if (c === '-') pilaster(q, x + w / 2, top, {oak}); else for (const k of [-.133, .133]) pilaster(q, x + w / 2 + k, top, {oak}); x += w; } });
    });
  };
  for (const w of WALLS[d]) if (w.once) side(g, w); else mirrored(g, q => side(q, w));
}

export function lifts(s) {
  const id = 'stairs/lifts', cars = FIRST.cars;
  s.part({id, name: 'First-class lifts', parent: 'stairs/fwd', material: 'stairsOak', evidence: `${F74}; ${NARA}`, status: 'measured'}, g => {
    // Dark shafts, one to each car, from E deck to the head of A.
    g.mat('stairsShaft'); g.step = 1.2;
    const z0 = floor('E') - .25, z1 = floor('boat') - .14, w = W / 2 - .02, x1 = X - .10;
    for (const {y} of cars) {
      g.quad([BACK, y + w, z0], [0, -2 * w, 0], [0, 0, z1 - z0], {back: true}); g.quad([BACK, y - w, z0], [x1 - BACK, 0, 0], [0, 0, z1 - z0], {back: true}); g.quad([x1, y + w, z0], [BACK - x1, 0, 0], [0, 0, z1 - z0], {back: true});
      g.quad([BACK, y - w, z0], [x1 - BACK, 0, 0], [0, 2 * w, 0]); g.quad([BACK, y + w, z1], [x1 - BACK, 0, 0], [0, -2 * w, 0]);
    }
  });
  s.kind('stairs/gate', {material: 'stairsIron', evidence: F74 + ': the bay with its gate shut', ...OLY, solid: true}, g => g.at(place(0, 0, 0, -Math.PI / 2), () => gate(g)));
  s.kind('stairs/car', {material: 'mahogany', evidence: 'The Shipbuilder 1911, text on the passenger lifts; ' + F74, ...OLY, note: 'Size, wood, seat, lamp and glazed roof from the text. The panelling is inferred.'}, g => g.at(place(0, 0, 0, -Math.PI / 2), () => car(g)));
  for (const d of ['E', 'D', 'C', 'B', 'A']) {
    const z = floor(d), H = height(d), white = d === 'D' || d === 'E', oak = white ? 'stairsWhite' : 'stairsOak', carve = white ? 'stairsWhite' : 'stairsCarved', P = `${id}/${d}`;
    // Decks of one height share their bays, with a pointed or a round pediment.
    const bay = k => { const name = `stairs/lift${white ? 'White' : 'Oak'}${Math.round(H * 100)}-${k}`; s.kind(name, {material: oak, evidence: F74, ...OLY, solid: true}, g => g.at(place(0, 0, 0, -Math.PI / 2), () => front(g, H, k, {oak, carve}))); return name; };
    bay(0); bay(1);
    // Between two bays a tall panel over a low one, and at each end a second pilaster.
    const head = mix(CROWN, H, .15 / .845), tag = `${white ? 'White' : 'Oak'}${Math.round(H * 100)}`, fit = (name, draw) => { s.kind(`stairs/${name}${tag}`, {material: oak, evidence: F74, ...OLY}, g => g.at(place(0, 0, 0, -Math.PI / 2), () => draw(g))); return `stairs/${name}${tag}`; };
    const join = fit('liftJoin', g => { const w = W / 2 - SIDE - .115 - .03; raised(g, -w, .20, w, .74, T, {bold: .8, oak}); raised(g, -w, .84, w, head - .10, T, {bold: .8, oak}); });
    const end = fit('liftEnd', g => pilaster(g, 0, head, {oak}));
    s.part({id: P, name: `Lift doors, ${d} deck`, parent: id, material: oak, evidence: `${F74}; ${sheetOf(d).evidence}`, ...OLY, note: white ? 'Fig. 74 is of an upper deck. White here, to agree with the reception room, is inferred.' : d === 'A' ? undefined : 'The deck in Fig. 74 is not named. The same fronts are repeated on each deck.'}, g => {
      for (const e of [-1, 1]) { g.put(join, X, e * W / 2, z); g.put(end, X, e * (1.5 * W - .135), z); }
      cars.forEach((c, i) => {
        g.put(bay(i === 1 ? 1 : 0), X, c.y, z);
        // Sill under the arch, up to the car.
        g.mat('stairsGilt'); g.box([X - .16, c.y - OPEN, z - .06], [X + T, c.y + OPEN, z + .004], {});
        if (CAR[i] === d) g.lamp([X - 1.07, c.y, z + 1.83], [1, .74, .46], 2.6, .10);
      });
    });
    s.part({id: P + '/cars', name: 'Gates and cars', parent: P, material: 'stairsIron', evidence: F74, ...OLY, note: 'Where each car stands is a choice. The plate has some gates open and one shut.'}, g => cars.forEach((c, i) => CAR[i] === d ? g.put('stairs/car', X - .15, c.y, z) : g.put('stairs/gate', X, c.y, z)));
    // The lobby before the lifts: a glass bowl before each, as in the halls.
    if (LIFT_LOBBY[d]) s.part({id: P + '/lamps', name: `Lamps before the lifts, ${d} deck`, parent: P, material: 'stairsBeads', evidence: `${F74}: three glass bowls on the ceiling before the lifts`, ...OLY, note: 'How far from the lifts they hang is inferred.'}, g => {
      for (const [x, y] of LIFT_LOBBY[d].lamps) { const h = headAt(d, x); g.put('stairs/bowl', x, y, h); g.lamp([x, y, h - .30], [1, .80, .57], 1.4, .14); }
    });
    if (WALLS[d]) s.part({id: P + '/lobby', name: `Oak walls of the lobby before the lifts, ${d} deck`, parent: P, material: oak, evidence: `${F74}: pilasters in pairs, tall panels, and the entablature of the lifts carried on; ${sheetOf(d).evidence} for the places`, ...OLY, note: 'The figure shows the two side walls. The wall opposite the lifts, the sides of the lift block and the wall to the hall are done alike by inference, and so is the second of the two decks: the figure does not name its own.'}, g => lobbyWalls(g, d, H));
    // Sides of the block where the hall runs past it.
    if (d === 'C' || d === 'D') s.part({id: P + '/sides', name: 'Sides of the lift block', parent: P, material: oak, evidence: sheetOf(d).evidence, status: 'inferred', note: 'The plan gives the block. No picture shows its sides.'}, g => {
      g.step = .3; inWall(g, [BACK - .07, EDGE], [X + T, EDGE], z, l => oakWall(g, l, H, {oak, bay: .75})); inWall(g, [X + T, -EDGE], [BACK - .07, -EDGE], z, l => oakWall(g, l, H, {oak, bay: .75}));
    });
  }
}
