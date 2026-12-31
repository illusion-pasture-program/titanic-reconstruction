// The dressing table of A-37: the finer sister of dressing-table-first, with turned front legs and
// their reeded bulbs, square legs behind, a front cut in curves, two little drawer cases on turned
// legs, pierced galleries, and a tall back whose head has hollow corners under a moulding.
// Sizes read from st0375 (Father Browne, Titanic, A-37) with the sizes of three prints of Olympic
// held: out/dressing-table-cabin/solve.py, read2.py. crew/props/dressing-table-cabin.md.
//
// Axes: x out of the front, y to the right of whoever faces it, z up. Origin on the floor under the middle.
import {place} from '../core.mjs';
import {both, box, rim, turned, range} from '../trades/lower-kit.mjs';
import {WOODS, WHITE, knob, leg} from './_first-joinery.mjs';

// The handles are among the palest things in st0375: their lights reach .86 of the lit wall, where polished
// brass gave .69, and plates of that time show yellow metal rather too dark. So plated; which metal is inferred.
const BRASS = 'store/nickel-plate';

const D = .473, B = .838, TOP = .784, H = 1.955, HX = D / 2, w = B / 2, WOOD = WOODS.mahogany;
const X = .214, A = .404;                         // face of the front, half its breadth
const LEG = [X - .036, .368];                     // middle of a front leg
const PB = -.232, PF = -.205;                     // the tall back, its two faces
const NECK = .350, WING = .403;                   // half breadth of the back over and under its shoulder
const REED = [.326, 1.176, 1.772];                // the sunk corner: how far in, foot, head
const TIP = [.358, 1.865], FLAT = .267;           // the head: end of the hollow, half its level part
const CX = -.105, CASE = [.178, .395], CZ = [.944, 1.030]; // drawer cases: front, inner and outer side, foot and head of the box
const deg = Math.PI / 180, mirror = half => [...half, ...half.map(([y, z]) => [-y, z]).reverse()];
const signed = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), around = r => signed(r) < 0 ? [...r].reverse() : r;

// The edge of the front, right half, from the outer corner of the leg's block to the middle (st0375, H1485).
const APRON = [[A, .550], [.334, .550], [.326, .561], [.321, .577], [.312, .583], [.290, .583], [.262, .578], [.236, .572], [.212, .572], [.192, .577], [.177, .588], [.166, .600], [.153, .606], [.146, .616], [.142, .628]];
const APRON_FAR = [[A, .550], [.334, .550], [.318, .583], [.212, .572], [.142, .628]];
// The glass and the outer edge of its frame, right half, from the foot up, point for point.
const GLASS = [[0, 1.116], [.183, 1.116], [.198, 1.121], [.207, 1.131], [.215, 1.134], [.229, 1.142], [.240, 1.156], [.243, 1.174], [.243, 1.787], [.228, 1.791], [.215, 1.801], [.201, 1.812], [.197, 1.823], [0, 1.823]];
const FRAME = [[0, 1.092], [.183, 1.092], [.206, 1.096], [.222, 1.106], [.236, 1.117], [.250, 1.132], [.260, 1.150], [.265, 1.174], [.265, 1.800], [.250, 1.809], [.238, 1.818], [.225, 1.829], [.213, 1.845], [0, 1.845]];
const FARS = [1, 5, 7, 8, 12]; // the points of both that the far form keeps
const ring = (half, far) => { const h = far ? FARS.map(i => half[i]) : half.slice(1, -1); return [...h, ...h.map(([y, z]) => [-y, z]).reverse()]; };

// A board in the plane of y and z, cut to an outline. `along`: its grain runs along y.
function face(g, line, x, {along = false, flip = false} = {}) { g.fill(around(line), ([y, z]) => [x, y, z], {step: 9, flip, uv: along ? ([y, z]) => [z, y] : p => p}); }
function rimmed(g, line, x0, x1) { const r = around(line); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; g.quad([x0, ...p], [0, q[0] - p[0], q[1] - p[1]], [x1 - x0, 0, 0], {step: 9, uv: (s, t) => [t, s]}); }); }
const cut = (g, line, x0, x1, o = {}) => { face(g, line, x1, o); if (o.back) face(g, line, x0, {...o, flip: true}); rimmed(g, line, x0, x1); };

// A drawer's front: proud at its edge, falling in a hollow to a raised field.
function front(g, x, y0, z0, y1, z1, k, form) {
  if (form === 'far') return g.quad([x + .004, y0, z0], [0, y1 - y0, 0], [0, 0, z1 - z0], {step: 9, uv: (a, b) => [b, a]});
  const s = form === 'near' ? [[0, 0], [0, .0070], [-.0015, .0085], [-.004, .0085], [-.0065, .0072], [-.009, .0045], [-.0115, .0020], [-.0175, .0008], [-.0185, .0028], [-.020, .0035]] : [[0, .0075], [-.002, .0085], [-.0045, .0080], [-.0110, .0020], [-.0175, .0008], [-.0195, .0035]], o = s.map(([a, b]) => [a * k, b * Math.max(k, .8)]), d = -o.at(-1)[0], f = x + o.at(-1)[1];
  g.mould([[0, -.014], ...o], [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], {closed: true, up: [1, 0, 0]});
  g.quad([f, y0 + d, z0 + d], [0, y1 - y0 - 2 * d, 0], [0, 0, z1 - z0 - 2 * d], {step: 9, uv: (a, b) => [b + z0, a + y0]});
}
// The handle of st0375 and H1485: two leafy roses .069 apart, a bow with a bead in its middle.
function swan(g, x, y, z, form) {
  const h = .0345; g.mat(BRASS); if (form === 'far') return g.quad([x + .012, y - h - .008, z - .015], [0, 2 * h + .016, 0], [0, 0, .011], {step: 9});
  const near = form === 'near', n = near ? 24 : 8;
  both(k => {
    if (near) { const R = [[1, 0], [1, .0014], [.78, .0036], [.46, .0030], [.36, .0110]]; g.loft(R.map(([r, t], i) => Array.from({length: n}, (_, j) => { const a = j / n * 2 * Math.PI, q = .012 * r * (1 + (i < 3 ? .09 * Math.cos(8 * a) : 0)); return [x + t, y + k * h + q * Math.cos(a), z + q * Math.sin(a)]; })), {closeU: true, creaseRow: [1, 3]}); turned(g, x + .0105, y + k * h, z, [[.0044, 0], [.0052, .0018], [.0004, .0046]], 8); }
    else turned(g, x, y + k * h, z, [[.0122, 0], [.0112, .0022], [.0050, .0036], [.0040, .0145]], n);
  });
  const P = near ? [[.009, -1, 0], [.012, -.94, -.006], [.0145, -.78, -.0125], [.016, -.52, -.0155], [.0165, -.25, -.0165], [.0165, 0, -.017]] : [[.009, -1, 0], [.0135, -.85, -.0105], [.0165, -.45, -.016], [.0165, 0, -.017]];
  g.tube([...P, ...P.slice(0, -1).reverse().map(([a, b, c]) => [a, -b, c])].map(([a, b, c]) => [x + a, y + b * h, z + c]), t => .0026 + (near || Math.abs(t - .5) > .01 ? .0016 : .0032) * Math.sin(Math.PI * t) ** 2, near ? 8 : 4);
  const m = 6; if (near) g.tube(range(-1, 1, m).map(t => [x + .0165, y + t * .0052, z - .017]), t => .0006 + .0052 * Math.sin(Math.PI * t) ** .7, 8);
}
function drawer(g, p, name, {x, y0, z0, y1, z1, deep, k, pull}, form) {
  p.move(name, () => {
    const e = .0005, m = (y0 + y1) / 2, zc = (z0 + z1) / 2; g.mat(WOOD); front(g, x, y0 + e, z0 + e, y1 - e, z1 - e, k, form); pull(m, zc); if (form === 'far') return;
    // The box behind: a deal of plain oak, open above.
    g.mat('store/oak-plain'); const a = x - deep, b = x - .014, t = Math.min(.009, deep / 12), h = z1 - .010, l = y0 + .004, r = y1 - .004;
    box(g, a, l, z0 + .004, b, r, z0 + .010, 0, '-z+x'); for (const q of [l, r - t]) box(g, a, q, z0 + .010, b, q + t, h, 0, '-z+x'); box(g, a, l + t, z0 + .010, a + t, r - t, h, 0, '-z-y+y'); g.quad([b, r, z0 + .004], [0, l - r, 0], [0, 0, h - z0 - .004], {step: 9, uv: (s, u) => [u, s]});
  });
}
// A front leg: square block, neck between two collars, reeded bulb, a shaft that tapers to the floor.
function turnedLeg(g, form) {
  const near = form === 'near', far = form === 'far', n = near ? 16 : 9; g.mat(WOOD);
  if (far) { g.turn([[.012, 0], [.023, .430], [.026, .450], [.012, .510], [.016, .552]], 4); return; }
  g.turn([[.0004, 0], [.0105, 0], [.0125, .004], ...(near ? [[.0142, .10], [.0163, .20], [.0186, .30]] : [[.0163, .20]]), [.0208, .412], [.0235, .416], [.0235, .422], [.022, .425]], n);
  // The bulb: fourteen reeds, by the six or seven that st0375 shows across its face.
  // Between two reeds the surface turns sharply, or their light would run together.
  const N = 14, K = near ? 4 : 2, C = N * K, S = near ? [[.022, .424, 0], [.0248, .426, .6], [.0264, .434, 1], [.0268, .446, 1], [.0262, .460, 1], [.0242, .475, 1], [.0200, .490, 1], [.0118, .503, .5]] : [[.022, .424, 0], [.0264, .433, 1], [.0266, .456, 1], [.0228, .481, 1], [.0118, .503, .5]];
  g.loft(S.map(([r, z, q]) => Array.from({length: C}, (_, j) => { const a = j / C * 2 * Math.PI, f = Math.abs(Math.sin(N * a / 2)), u = r - q * r * .17 * (1 - (near ? Math.sqrt(f) : f)); return [u * Math.cos(a), u * Math.sin(a), z]; })), {closeU: true, creaseCol: Array.from({length: N + 1}, (_, i) => i * K)});
  g.turn(near ? [[.0118, .502], [.0098, .511], [.0100, .522], [.0128, .529], [.0165, .531], [.0170, .535], [.0150, .538], [.0170, .542], [.0215, .546], [.0225, .551]] : [[.0118, .502], [.0098, .514], [.0110, .528], [.0168, .533], [.0150, .538], [.0225, .550]], n);
}
// A pierced gallery: a foot, slim pins .0095 apart (measured in st0375 on both cases and the shelf:
// .0093, .0094, .0095), a thin rail. Closer than those of the stock table, so it has its own.
function gallery(g, a, b, h, form) {
  const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), e = d.map(v => v / l), t = .0011, m = Math.max(2, Math.round(l / .0095)), foot = h * .22, rail = h * .89, pin = .0017, up = {step: 9}; g.mat(WHITE);
  g.at({X: [e[0], e[1], 0], Y: [-e[1], e[0], 0], Z: [0, 0, 1], o: a, flip: false}, () => {
    const sheet = (x0, x1, z0, z1, y = t, back = true) => { g.quad([x0, -y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], up); if (back) g.quad([x1, y, z0], [x0 - x1, 0, 0], [0, 0, z1 - z0], up); };
    if (form === 'far') return sheet(0, l, 0, h * .8);
    if (form === 'near') { box(g, 0, -t, 0, l, t, foot, 0, '-z'); box(g, 0, -t, rail, l, t, h, 0); } else { sheet(0, l, 0, foot); sheet(0, l, rail, h); g.quad([0, -t, h], [l, 0, 0], [0, 2 * t, 0], up); }
    for (let i = 0; i < m; i++) { const c = (i + .5) * l / m; if (form === 'near') g.box([c - pin, -t * .8, foot], [c + pin, t * .8, rail], {skip: '-z+z'}); else sheet(c - pin, c + pin, foot, rail, t * .8, a[0] !== b[0]); } // those that face the room: their backs only the glass sees
  });
}

export default {
  name: 'dressing-table-cabin', label: 'Dressing table of cabin A-37',
  evidence: 'Father Browne, A-37 of Titanic (st0375, st0376); Harland & Wolff H1485 and The Shipbuilder 1911, Figs 107, 108 (Olympic) for the legs, the back legs and the depth of the drawer cases; Olympic sale list 1935: dressing tables 2 ft 9 in', status: 'photograph',
  note: 'Breadth by the sale list, height and depth from three prints of Olympic solved together, all else read in st0375 with these held, good to about .01. Inferred: the kind of wood, white of the galleries and small knobs, nickel plate of the handles (they are too pale for brass), inside of the drawers, sides and all that stands behind.',
  mount: 'floor', budget: 4800, wear: 1, solid: true, material: WOOD,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 12500}, far: {with: {form: 'far'}, at: 6, budget: 450}},
  moving: Object.fromEntries([['drawer-left', .22], ['drawer-middle', .22], ['drawer-right', .22], ['box-left', .055], ['box-right', .055]].map(([n, to]) => [n, {how: 'slide', axis: [1, 0, 0], from: 0, to, rest: 0}])),
  look: [.05, 0, 1.0],
  photos: [
    {file: '../cleanTitanic2/evidence/video-every-picture/stills/st0375.png', crop: [230, 0, 870, 930], note: 'Titanic, A-37', light: 'day', points: [
      [HX, -w, TOP, 303, 689.5], [HX, w, TOP, 831, 687], [-HX, -w, TOP, 260, 681.3], [-.175, -FLAT, H, 347, 26], [-.175, FLAT, H, 634, 53], [-.175, -.383, TIP[1], 282, 66], [-.175, .383, TIP[1], 694, 100], [PF, -WING, 1.103, 265, 497],
      [.218, -.180, .741, 462, 717], [.218, -.180, .648, 462, 777.5], [.218, .180, .741, 686, 715], [.218, .180, .648, 686, 773], [-.10, -.286, .984, 347, 567], [-.10, .286, .984, 666, 570.5], [PF, -.197, 1.823, 382, 99], [PF, .197, 1.823, 590, 117]]},
    {file: 'harland-wolff/H1485.jpg', crop: [280, 130, 580, 760], note: 'Olympic, H1485'}],

  draw(g, p) {
    const {form} = p.with, near = form === 'near', far = form === 'far'; g.step = 9; g.mat(WOOD);
    // --- the table: a top with a moulded edge, a hollow under it.
    box(g, -HX, -w, TOP - .018, HX, w, TOP, far ? 0 : .006);
    if (!far) g.mould([[0, 0], ...(near ? [[.002, .004], [.006, .008]] : [[.003, .006]]), [.011, .010], [.011, .012]], [[-HX + .002, A, TOP - .030], [X, A, TOP - .030], [X, -A, TOP - .030], [-HX + .002, -A, TOP - .030]].reverse());
    // Its front: a rail, four stiles, and below the drawers one board cut in curves.
    const z1 = .738, zs = .608, zm = .648, ys = [.180, .200, .381], ap = far ? APRON_FAR : APRON, xb = X - .018;
    if (far) cut(g, mirror([[A, TOP - .018], ...ap]), xb, X, {along: true});
    else {
      box(g, xb, -A, z1, X, A, TOP - .018, 0); both(s => { for (const [a, b, z] of [[ys[2], A, zs], [ys[0], ys[1], zm]]) box(g, xb, Math.min(s * a, s * b), z, X, Math.max(s * a, s * b), z1, 0, '-z+z'); });
      cut(g, mirror([[ys[0], zm], [ys[1], zm], [ys[1], zs], [A, zs], ...ap]), xb, X, {along: true, back: true});
    }
    // Ends, back, walls between the drawers; the blocks over the legs.
    both(s => {
      const o = s * A, i = s * (A - .016), a = Math.min(o, i), b = Math.max(o, i); box(g, -HX + .006, a, .592, xb, b, TOP - .018, 0, '+x+z'); if (!far) box(g, X - .072, s > 0 ? A - .070 : -A, .550, xb, s > 0 ? A : -A + .070, .598, 0, '+x');
      // The wall between two drawers and the boards they run on.
      if (!far) { box(g, -HX + .022, s * .190 - .010, zs - .010, xb, s * .190 + .010, TOP - .018, 0, '-x+x+z'); box(g, -HX + .022, s > 0 ? ys[1] : -A + .016, zs - .010, xb, s > 0 ? A - .016 : -ys[1], zs, 0, '-x+x-y+y'); }
      g.at(place(LEG[0], s * LEG[1], 0), () => turnedLeg(g, form)); g.mat(WOOD); leg(g, -HX + .030, s * (A - .022), .592, .042, .025, form, false);
    });
    box(g, -HX + .006, -A + .016, .592, -HX + .020, A - .016, TOP - .018, 0, '+z');
    if (!far) box(g, -HX + .022, -ys[0], zm - .010, xb, ys[0], zm, 0, '-x+x-y+y');
    for (const [name, y0, y1, z0] of [['drawer-left', -ys[2], -ys[1], zs], ['drawer-middle', -ys[0], ys[0], zm], ['drawer-right', ys[1], ys[2], zs]]) drawer(g, p, name, {x: X, y0, y1, z0, z1, deep: .37, k: 1, pull: (y, z) => swan(g, X + .003, y, z + .003, form)}, form);
    // Galleries of the top: along the front and back to the wings at both ends.
    const gx = HX - .013, gy = w - .014, gh = .026; gallery(g, [gx, -gy, TOP], [gx, gy, TOP], gh, form); gallery(g, [PF, -gy, TOP], [gx, -gy, TOP], gh, form); gallery(g, [gx, gy, TOP], [PF, gy, TOP], gh, form);

    // --- the tall back. Its outline, right half from the foot: wing, hollow shoulder, neck, hollow head.
    g.mat(WOOD); const n = near ? 8 : far ? 2 : 4, q = .003, shoulder = range(-90, -180, n).map(a => [WING + .002 + .055 * Math.cos(a * deg), 1.176 + .072 * Math.sin(a * deg)]);
    const crown = range(265, 180, n).map(a => [TIP[0] + (TIP[0] - FLAT + q) * Math.cos(a * deg), H + (H - TIP[1] + q) * Math.sin(a * deg)]), side = [[WING, TOP], [WING, 1.104], ...shoulder.slice(1)], [ri, r0, r1] = REED;
    const outer = [...side, [NECK, TIP[1] - .004], ...crown, [0, H - q]], notched = far ? outer : [...side, [ri, r0], [ri, r1], [NECK, r1], [NECK, TIP[1] - .004], ...crown, [0, H - q]], fr = far ? ring(FRAME, true) : ring(FRAME), hf = fr.slice(0, fr.length / 2), z0 = hf[0][1], z2 = hf.at(-1)[1];
    // Face in two halves round the glass, the back in one piece.
    for (const s of [1, -1]) face(g, [[0, TOP], ...notched, [0, z2], ...[...hf].reverse(), [0, z0]].map(([y, z]) => [s * y, z]), PF);
    face(g, mirror(outer.slice(0, -1)), PB, {flip: true});
    both(s => {
      const line = outer.slice(0, -1); line.slice(1).forEach((b, i) => { const a = line[i], long = a[0] === b[0] && b[1] > 1.8 && a[1] < 1.3, part = (u, v, x) => { const P = s > 0 ? [u, v] : [v, u]; g.quad([PB, s * P[0][0], P[0][1]], [0, s * (P[1][0] - P[0][0]), P[1][1] - P[0][1]], [x - PB, 0, 0], {step: 9, uv: (e, f) => [f, e]}); }; if (long && !far) { part([NECK, a[1]], [NECK, r1], PF - .018); part([NECK, r1], b, PF); } else part(a, b, PF); });
      if (far) return;
      // The sunk corner with its slender column, stopped above and below (st0375, H1485).
      const y0 = s > 0 ? ri : -NECK, d = NECK - ri, xr = PF - .018; g.quad([xr, y0, r0], [0, d, 0], [0, 0, r1 - r0], {step: 9}); g.quad(s > 0 ? [PF, ri, r0] : [xr, -ri, r0], [s > 0 ? -.018 : .018, 0, 0], [0, 0, r1 - r0], {step: 9});
      g.quad([xr, y0, r0], [.018, 0, 0], [0, d, 0], {step: 9}); g.quad([xr, y0, r1], [0, d, 0], [.018, 0, 0], {step: 9});
      g.at(place(PF - .0095, s * (NECK - .0125), 0), () => g.turn([[.004, r0], [.0085, r0 + .004], [.0085, r0 + .010], [.005, r0 + .014], [.0088, r0 + .024], [.0088, r1 - .008], [.005, r1]], near ? 12 : 6));
    });
    // The moulding over the head: along the hollows and the level, returned to the wall at both tips.
    { const O = far ? [[PB - PF, 0], [.026, 0], [.026, -.018], [0, -.058]] : near ? [[PB - PF, 0], [.024, 0], [.026, -.002], [.026, -.016], [.0225, -.0175], [.0215, -.024], [.0185, -.031], [.0135, -.037], [.0085, -.041], [.0085, -.046], [.005, -.050], [.005, -.056], [0, -.058]] : [[PB - PF, 0], [.026, 0], [.026, -.017], [.0205, -.020], [.017, -.033], [.0075, -.042], [.0075, -.048], [0, -.058]];
      // At the tips it stands a little farther out than before the face, .034 by the outline in st0375.
      const m = near ? 10 : far ? 2 : 7, right = [...[PB, null].map(x => O.map(([o, u]) => [x ?? PF + o, NECK + (o > 0 ? o * 1.3 : o), TIP[1] + u])), ...range(270, 180, m).slice(1, -1).map(a => { const c = Math.cos(a * deg), s = Math.sin(a * deg), y = TIP[0] + (TIP[0] - FLAT) * c, z = H + (H - TIP[1]) * s; return O.map(([o, u]) => [PF + o, y - u * c, z - u * s]); }), O.map(([o, u]) => [PF + o, FLAT + u, H + u])];
      const rows = [...right, ...right.map(r => r.map(([x, y, z]) => [x, -y, z])).reverse()], k = right.length;
      // Every face of the moulding is a strip of its own, so its edges stay crisp.
      for (let i = 1; i < O.length; i++) g.loft(rows.map(r => [r[i - 1], r[i]]), {flip: true, creaseRow: [1, k - 1, k, rows.length - 2]}); }
    // The glass, its frame, and the two screws at its sides.
    const gl = far ? ring(GLASS, true) : ring(GLASS), R = (t, x) => fr.map(([y, z], i) => [x, y + (gl[i][0] - y) * t, z + (gl[i][1] - z) * t]);
    const prof = far ? [[0, 0], [.4, .008], [1, -.004]] : near ? [[0, 0], [0, .005], [.10, .0085], [.28, .010], [.46, .0085], [.56, .005], [.64, .005], [.72, .007], [.84, .006], [1, .001], [1, -.005]] : [[0, 0], [.04, .007], [.28, .010], [.56, .0060], [1, -.004]];
    // Smooth round the bends, sharp where the outline turns by more than 35 degrees; the grain runs along.
    { const N = gl.length, dir = i => Math.atan2(gl[(i + 1) % N][1] - gl[i % N][1], gl[(i + 1) % N][0] - gl[i % N][0]), hard = gl.map((_, i) => i).filter(i => { const t = dir(i) - dir(i + N - 1); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > 35 * deg; }); if (hard[0] === 0) hard.push(N);
      const run = [0]; for (let i = 0; i < N; i++) run.push(run[i] + Math.hypot(gl[(i + 1) % N][0] - gl[i][0], gl[(i + 1) % N][1] - gl[i][1]));
      for (let i = 1; i < prof.length; i++) g.loft([R(prof[i - 1][0], PF + prof[i - 1][1]), R(prof[i][0], PF + prof[i][1])], {closeU: true, creaseCol: hard, uv: (r, j) => [r * .01, run[j]]}); }
    g.mat('store/mirror'); face(g, gl, PF - .004);
    if (!far) both(s => { g.mat(BRASS); turned(g, PF + .006, s * .259, 1.527, [[.0072, 0], [.0072, .003], [.0040, .005], [.0040, .008], [.0068, .011], [.0062, .0155], [.0004, .018]].filter((_, i) => near || i !== 3), near ? 14 : 5); });
    // Three sunk panels in the foot of the back.
    if (!far) { g.mat(WOOD); for (const [a, b] of [[-.374, -.204], [-.173, .173], [.204, .374]]) rim(g, PF, a, .830, b, .902, .013, .0065); }

    // --- the two drawer cases on turned legs, and the shelf between them.
    both(s => {
      const [y0, y1] = s > 0 ? CASE : [-CASE[1], -CASE[0]], [c0, c1] = CZ, m = (y0 + y1) / 2, h = (y1 - y0) / 2, xb = CX - .010, e = .010; g.mat(WOOD);
      box(g, PF, y0 - .009, c1, CX + .009, y1 + .009, c1 + .016, far ? 0 : .004, '-x'); const dy = .1085 - .0915, d0 = c0 + .008, d1 = c1 - .012;
      const wave = [[h, .918], [.084, .918], [.078, .924], [.073, .933], [.064, .936], [.052, .933], [.038, .926], [.024, .922], [.013, .924], [.008, .931], [.005, .925], [0, .922]], cutout = [[h, c0 + .008], ...(far ? [[h, .918], [.084, .918], [.066, .936]] : wave)].map(([y, z]) => [y, z]);
      if (far) { box(g, PF, y0, .926, CX, y1, c1, 0, '-x+z'); g.mat(WOOD); }
      else {
        cut(g, mirror(cutout).filter((v, i, l) => !i || Math.abs(v[0] - l[i - 1][0]) > 1e-6 || Math.abs(v[1] - l[i - 1][1]) > 1e-6).map(([y, z]) => [m + y, z]), xb, CX, {along: true, back: true});
        box(g, xb, y0, d1, CX, y1, c1, 0, '+z'); for (const [a, b] of [[y0, y0 + dy], [y1 - dy, y1]]) box(g, xb, a, d0, CX, b, d1, 0, '-z+z');
        for (const y of [y0, y1 - .008]) box(g, PF, y, .926, xb, y + .008, c1, 0, '-x+x+z'); box(g, PF, y0 + .008, d0 - .006, xb, y1 - .008, d0, 0, '-x-y+y');
      }
      drawer(g, p, s > 0 ? 'box-right' : 'box-left', {x: CX, y0: y0 + dy, y1: y1 - dy, z0: d0, z1: d1, deep: .090, k: .62, pull: (y, z) => { if (!far) knob(g, CX + .002, y, z, .0085, form); }}, form);
      // Legs under the front corners; behind, the case hangs on the back.
      for (const y of [y0 + .0135, y1 - .0135]) { g.mat(WOOD); if (far) { box(g, CX - .018, y - .007, TOP, CX - .006, y + .007, .918, 0, '-x+z-z'); continue; } box(g, CX - .026, y - .0135, .912, CX, y + .0135, .919, near ? .0015 : 0, '+z'); g.at(place(CX - .013, y, 0), () => g.turn(near ? [[.0062, TOP], [.0075, TOP + .003], [.0050, TOP + .006], [.0054, .806], [.0068, .832], [.0090, .854], [.0110, .872], [.0104, .882], [.0062, .891], [.0050, .897], [.0082, .901], [.0060, .905], [.0100, .912]] : [[.0055, TOP], [.0068, .832], [.0110, .872], [.0100, .884], [.0050, .896], [.0095, .912]], near ? 12 : 6)); }
      const a = y0 + .001, b = y1 - .001, zt = c1 + .016, x = CX + .003; gallery(g, [x, a, zt], [x, b, zt], .021, form); if (!far) { gallery(g, [PF, a, zt], [x, a, zt], .021, form); gallery(g, [x, b, zt], [PF, b, zt], .021, form); }
    });
    // The shelf runs from case to case; its gallery slopes down at both ends.
    g.mat(WOOD); box(g, PF, -CASE[0], .927, -.122, CASE[0], .940, near ? .004 : 0,'-x-y+y'); const sx = -.128, sy = .143, st = .126; gallery(g, [sx, -st, .940], [sx, st, .940], .024, form);
    if (!far) { g.mat(WHITE); both(s => { for (const Q of [[[sy, .940], [st, .940], [st, .9453], [sy, .9453]], [[sy, .9453], [sy - .004, .9453], [st, .9600], [st, .964]]]) for (const k of near ? [1, -1] : [1]) g.fill(around(Q.map(([y, z]) => [s * y, z])),([y, z]) => [sx + k * .0012, y, z], {step: 9, flip: k < 0}); }); }
  },
};
