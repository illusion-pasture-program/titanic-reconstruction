// The bedstead of the ordinary first-class cabins: square posts with turned heads, a shaped
// headboard with an oval panel, a railed and panelled foot, and on the open side a railed guard
// at the head and a short one at the foot, both ending in a scroll. "A pair of mahogany
// bedsteads, with railed and panel ends and sides, 2 ft. 10 wide, and the lath springs": lot 305.
//
// Sizes were read from four prints laid flat (bed-scroll/solve.py, flat.py). What is known, how
// well, and what is inferred: crew/props/bed-scroll.md.
//
// Axes: +x to the foot, the head at -x, z up; origin on the carpet under the middle. `hand` is
// the open side: -1 is -y, the left of whoever stands at the foot, as in H1485 and in A-37.
import {place} from '../core.mjs';

const {PI, cos, sin, sqrt, max} = Math;
export const LONG = 1.981, POST = .035;                  // 6 ft 6 over the posts; half a post, 2 3/4 in
const X = LONG / 2 - POST, IRON = 'store/galvanised';
const WOOD = {mahogany: 'store/mahogany-dark', oak: 'store/oak-plain'};
const mm = P => P.map(([a, b]) => [a / 1000, b / 1000]);

// The turned heads of the posts: [radius, height over the block], from the bottom up.
const FOOT_TOP = mm([[30, 0], [29, 3], [23.5, 8], [21.5, 10], [24.5, 14], [24, 19], [20, 23], [19.5, 27], [23, 33], [28.5, 41], [31, 51], [30.5, 63], [28, 86], [23.5, 124], [19, 160], [18, 169], [25, 173], [28.5, 178], [27, 184], [18, 190], [.1, 194]]);
const HEAD_TOP = mm([[24, 0], [22, 5], [17, 10], [17, 12], [22, 17], [21, 21], [16, 25], [16, 29], [23, 37], [28, 48], [28.5, 57], [25.5, 70], [18.5, 82], [15.5, 91], [15.5, 95], [18.5, 99], [18, 103], [25, 109], [28, 117], [26.5, 136], [21, 185], [16, 228], [16, 241], [23, 245], [28.5, 251], [27, 256], [18, 260], [.1, 262]]);
const HEAD = .928, FOOT = .939;                          // tops of the blocks

// Square in section, not turned: in H1485 one sees two faces with an arris between them.
// [half its breadth, share of the shaft]: the foot, the shaft, thickest a little below the middle.
const SHAFT = {rail: [[.0074, 0], [.0098, .20], [.0127, .38], [.0142, .47], [.0139, .51], [.0112, .74], [.0082, 1]], head: [[.0108, 0], [.0106, .35], [.0090, 1]]};

// Curves through points that were read. `n` pieces to each run.
function curve(P, n) {
  if (n < 2) return P;
  const out = [];
  for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } }
  return [...out, P.at(-1)];
}
// A board sawn to an outline in the plane x-z, `t` thick about y, its edges rounded by `e`.
// The grain runs along x, or up with `up`.
function sawn(g, ring, y, t, e, form, up = false) {
  ring = ring.filter((p, i) => Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]) > 2e-4);
  let s = 0; ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; s += a * d - c * b; }); if (s > 0) ring = [...ring].reverse();
  const uv = up ? p => p : ([a, b]) => [b, a + .7], h = t / 2, N = ring.length, plain = form === 'far' || !e;
  // The way into the wood at every corner, mitred, and how much wood there is that way:
  // where the board runs out thin, as at the end of a scroll, the rounding is smaller.
  const into = ring.map((p, i) => {
    const a = ring[(i - 1 + N) % N], b = ring[(i + 1) % N], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), n = [v[1] / lv, -v[0] / lv], m = [u[1] / lu + n[0], -u[0] / lu + n[1]], q = max(.7, m[0] * n[0] + m[1] * n[1]);
    let deep = 9; const d = [m[0] / q, m[1] / q];
    for (let k = 0; k < N; k++) if (k !== i && k !== (i - 1 + N) % N) { const A = ring[k], B = ring[(k + 1) % N], w = [B[0] - A[0], B[1] - A[1]], z = d[0] * w[1] - d[1] * w[0]; if (Math.abs(z) < 1e-9) continue; const r = [A[0] - p[0], A[1] - p[1]], l = (r[0] * w[1] - r[1] * w[0]) / z, o = (r[0] * d[1] - r[1] * d[0]) / z; if (l > 1e-6 && o >= 0 && o <= 1) deep = Math.min(deep, l); }
    return {d, e: plain ? 0 : Math.min(e, .4 * deep), sharp: (u[0] * v[0] + u[1] * v[1]) / lu / lv < .8};
  });
  // Nor may the set-in line double back on itself inside a tight corner.
  for (let go = !plain, r = 0; go && r < 60; r++) { go = false; for (let i = 0; i < N; i++) { const j = (i + 1) % N, [a, b, A, B] = [ring[i], ring[j], into[i], into[j]], l = [b[0] - a[0], b[1] - a[1]], q = [l[0] + B.d[0] * B.e - A.d[0] * A.e, l[1] + B.d[1] * B.e - A.d[1] * A.e]; if (l[0] * q[0] + l[1] * q[1] < .12 * (l[0] ** 2 + l[1] ** 2)) { A.e *= .85; B.e *= .85; go = true; } } }
  const at = (o, k) => ring.map((p, i) => { const {d, e} = into[i]; return [p[0] + d[0] * e * (1 - o), y + k * (h - e * (1 - sqrt(max(0, 1 - o * o)))), p[1] + d[1] * e * (1 - o)]; });
  const flat = at(0, 1).map(p => [p[0], p[2]]); for (const k of [1, -1]) g.fill(flat, ([a, b]) => [a, y + k * h, b], {flip: k > 0, step: 9, uv});
  const O = plain ? [1] : form === 'near' ? [0, .38, .71, .92, 1] : [0, .71, 1], rows = [...O.map(o => at(o, 1)), ...[...O].reverse().map(o => at(o, -1))];
  // The edge is one smooth round, and the grain follows it.
  const far = [0]; ring.forEach((p, i) => { const b = ring[(i + 1) % N]; far.push(far[i] + Math.hypot(b[0] - p[0], b[1] - p[1])); });
  g.loft(rows, {closeU: true, flip: true, creaseCol: into.flatMap((q, i) => q.sharp ? i ? [i] : [0, N] : []), uv: (i, j) => [t * i / (rows.length - 1), far[j]]});
}
const upright = (g, x, y, z, draw) => g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x, y, z], flip: false}, draw);
function baluster(g, x, y, z0, z1, form, wide = 1, kind = 'rail') {
  // Its two ends are blocks of true height; only the shaft is longer or shorter. Those of the guard
  // (`wide` over 1) are a little stouter and stand on a foot in two steps: st0375.
  const h = z1 - z0, far = form === 'far', lo = kind === 'head' ? 0 : .012, hi = h - .022, mid = SHAFT[kind].map(([r, t]) => [r, lo + t * (hi - lo)]);
  const B = far ? [[SHAFT[kind][0][0] + .001, 0], ...(kind === 'head' ? [] : [[.0140, .47 * h]]), [.0090, h]] : [...(!lo ? [] : wide > 1 ? [[.0130, 0], [.0130, .0055], [.0105, .0070], [.0105, .0110]] : [[.0100, 0], [.0100, .0085]]), ...(form === 'near' ? mid : mid.filter((_, i) => kind === 'head' || [0, 2, 4, 6].includes(i))), [.0092, h - .017], [.0112, h - .0115], [.0132, h - .009], [.0132, h]];
  upright(g, x, y, z0, () => g.turn(B.map(([r, t]) => [r * wide, t]), 4, {square: true, crease: 14}));
}
function post(g, x, y, top, P, form) {
  // At the head a small moulding ends the block just under the rails (H1485, by the table). At the
  // foot there is none: the leg begins lower and tapers to the floor (H1485, Fig. 110).
  const far = form === 'far', near = form === 'near', h = POST, c = .0018;
  const S = [...(far ? [[.0240, 0]] : [[.0232, 0], [.0245, .0025]]), ...(x > 0 ? [[h, .362]] : far ? [[.0310, .432], [h, .444]] : [[.0310, .4270], [.0345, .4300], [.0370, .4340], [.0370, .4400], [h, .4440]]), ...(far ? [[h, top]] : [[h, top - .002], [h - .002, top]])];
  // One stick from the floor to the block's top, its four arrises just broken.
  const ring = r => far ? [[-r, -r], [r, -r], [r, r], [-r, r]] : [[c - r, -r], [r - c, -r], [r, c - r], [r, r - c], [r - c, r], [c - r, r], [-r, r - c], [-r, c - r]], n = ring(1).length;
  g.loft(S.map(([r, z]) => ring(r).map(([a, b]) => [x + a, y + b, z])), {closeU: true, creaseRow: S.map((_, i) => i).filter(i => S[i][1] !== .362), creaseCol: Array.from({length: n + 1}, (_, i) => i), uv: (i, j) => [(far ? j : j / 2) * .07, S[i][1] + x + 2 * y]});
  g.fill(ring(S.at(-1)[0]), ([a, b]) => [x + a, y + b, top], {step: 9}); if (!far) g.fill(ring(S[0][0]), ([a, b]) => [x + a, y + b, 0], {step: 9, flip: true});
  const T = far ? P.filter((_, i) => i % 3 === 0 || i >= P.length - 4) : P; upright(g, x, y, top, () => g.turn(T, near ? 30 : far ? 6 : 12, {crease: near ? 48 : 60}));
}

// The headboard, in the plane of the head posts: [across, up], one half, and its mirror. The
// middle part is 603 wide whatever the bed; the arms to the posts take up the difference.
const CREST = [[0, 1152], [50, 1150], [100, 1142], [150, 1127], [200, 1113], [250, 1104], [288, 1100]];
const OUTER = [[284, 1064], [264, 1051], [247, 1028], [238, 1000], [238, 976], [245, 953], [258, 934], [280, 918], [306, 909], [335, 905]];
const INNER = [[207, 1064], [201, 1045], [196, 1015], [196, 985], [199, 955], [204, 925], [206, 901]];
const LIGHT = [[322, 700], [327, 740], [322, 775], [308, 808], [285, 845], [262, 869], [243, 881]];
const OVAL = {a: .241, b: .150, z: .825};
function headboard(g, half, form) {
  const far = form === 'far', near = form === 'near', n = near ? 3 : 1, w = half - POST + .001, T = .026, e = far ? 0 : .003;
  // Drawn across: its x is our y.
  g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [-X, 0, 0], flip: false}, () => {
    const c = curve(mm(CREST), near ? 3 : 1), up = z => OVAL.a * sqrt(max(0, 1 - ((z - OVAL.z) / OVAL.b) ** 2));
    sawn(g, [[.288, 1.090], ...[...c].reverse(), ...c.slice(1).map(([a, b]) => [-a, b]), [-.288, 1.090]], 0, T, far ? 0 : .005, form);
    // The rail under the crest is moulded and goes round both ends: a cove, a round, a fillet.
    const M = far ? [[0, 1.060], [.004, 1.063], [.021, 1.090], [.019, 1.101], [0, 1.103]] : [[0, 1.060], [.0030, 1.0605], [.0040, 1.0650], [.0055, 1.0710], [.0090, 1.0770], [.0145, 1.0820], [.0150, 1.0845], [.0190, 1.0865], [.0210, 1.0905], [.0205, 1.0945], [.0180, 1.0970], [.0120, 1.0985], [.0110, 1.1005], [0, 1.1020]];
    const q = .018; g.at({X: [1, 0, 0], Y: [0, .62, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => { g.mould(M, [[-.284, q, 0], [.284, q, 0], [.284, -q, 0], [-.284, -q, 0]].reverse(), {closed: true, step: 9}); });
    g.quad([-.284, -q * .62, 1.0601], [.568, 0, 0], [0, 2 * q * .62, 0], {back: true, step: 9, uv: (s, t) => [t, s]});
    for (const s of [1, -1]) {
      const O = curve(mm(OUTER), n), I = curve(mm(INNER), n), L = curve(mm(LIGHT), n), arc = [.870, .888, .904].map(z => [up(z) - .012, z - .008]);
      // Arms of a narrower or a wider bed: only what lies beyond .30 is drawn out.
      const R = [...O, [w, .904], [w, .690], ...L.map(([a, b]) => [a > .30 ? a + (w - .363) * (a - .30) / .063 : a, b]), ...arc, ...[...I].reverse()];
      sawn(g, R.map(([a, b]) => [s * a, b]), 0, T, e, form, true);
    }
    oval(g, form);
    // What the pillows hide. One print shows that the two lights close in a cusp beside the oval (H1485, left bed); the rest is inferred.
    sawn(g, [[-w, .455], [-w, .702], [-.322, .702], [-.270, .708], [-.225, .722], ...Array.from({length: 9}, (_, i) => (i - 4) * .0475).map(a => [a, OVAL.z - OVAL.b * sqrt(1 - (a / OVAL.a) ** 2) + .010]), [.225, .722], [.270, .708], [.322, .702], [w, .702], [w, .455]], 0, T, e, form);
    for (let i = -2; i <= 2; i++) { const a = i * .0735; baluster(g, a, 0, OVAL.z + OVAL.b * sqrt(1 - (a / OVAL.a) ** 2) - .012, 1.0615, form, 1, 'head'); }
  });
}
// The oval: a flat frame, a bead, and a panel set back.
function oval(g, form) {
  const {a, b, z} = OVAL, n = form === 'near' ? 72 : form === 'far' ? 14 : 32;
  const S = form === 'far' ? [[0, 0], [0, .0135], [.024, .0135], [.028, .0080]] : [[0, 0], [0, .0110], [.0025, .0135], [.0130, .0135], [.0150, .0110], [.0170, .0110], [.0190, .0150], [.0230, .0165], [.0265, .0145], [.0285, .0080]];
  const at = (t, d) => { const m = Math.hypot(b * cos(t), a * sin(t)); return [a * cos(t) - d * b * cos(t) / m, z + b * sin(t) - d * a * sin(t) / m]; }, T = Array.from({length: n}, (_, i) => 2 * PI * i / n);
  for (const s of [1, -1]) {
    g.loft(S.map(([d, y]) => T.map(t => { const [u, v] = at(t, d); return [u, -s * y, v]; })), {closeU: true, flip: s < 0, creaseRow: form === 'far' ? [1, 2] : [1, 2, 3, 4, 5, 8], uv: (i, j) => [S[i][0] + S[i][1], j / n * 1.24]});
    g.fill(T.map(t => at(t, S.at(-1)[0])), ([u, v]) => [u, -s * S.at(-1)[1], v], {flip: s < 0, step: form === 'near' ? .08 : 9, uv: ([u, v]) => [v, u + .7]});
  }
}

// The foot: a waved rail on nine balusters over a panelled one.
const WAVE = [[0, 944], [50, 942], [100, 933], [150, 919], [200, 906], [245, 898], [285, 897], [308, 900], [318, 906], [324, 911], [332, 915], [341, 921], [349, 927]];
function footboard(g, half, form) {
  const far = form === 'far', near = form === 'near', w = half - POST + .001, k = (w - .363) / .363 + 1;
  g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [X, 0, 0], flip: false}, () => {
    const c = curve(mm(far ? WAVE.filter((_, i) => i % 2 === 0) : WAVE), near ? 3 : 1).map(([a, b]) => [a * k, b]);
    sawn(g, [[w, .873], [w, .929], ...[...c].reverse(), ...c.slice(1).map(([a, b]) => [-a, b]), [-w, .929], [-w, .873]], 0, .036, far ? 0 : .008, form);
    for (let i = -4; i <= 4; i++) baluster(g, i * .0775 * k, 0, .597, .8745, form);
    if (far) { g.box([-w, -.017, .575], [w, .017, .598]); g.box([-w, -.012, .430], [w, .012, .575]); return; }
    g.box([-w, -.0195, .577], [w, .0195, .598], {bevel: .004, skip: '-x+x'});
    // Frame and panel: .515 to .455 is the field, two mouldings above it and a bright bead below.
    const H = .0145, L = w - .027, z0 = .456, z1 = .528; g.box([-w, -H, z1], [w, H, .578], {skip: '-x+x+z', grain: 0}); g.box([-w, -H, .430], [w, H, z0], {bevel: .002, skip: '-x+x', grain: 0}); for (const s of [-1, 1]) g.box([s * L, -H, z0], [s * w, H, z1], {skip: '-z+z', grain: 2});
    for (const s of [1, -1]) {
      // Seen from the front, so that `out` leads into the panel: travel with the panel on the right.
      g.at({X: [s, 0, 0], Y: [0, 0, 1], Z: [0, -s, 0], o: [0, 0, 0], flip: false}, () => { g.mould([[-.0035, H], [-.0030, H + .0012], [0, H + .0020], [.0035, H + .0008], [.0045, H - .0020], [.0085, H - .0018], [.0110, H - .0035], [.0130, H - .0060]].reverse(), [[-L, z0, 0], [-L, z1, 0], [L, z1, 0], [L, z0, 0]], {closed: true, step: 9}); g.quad([-L, z0, H - .0060], [2 * L, 0, 0], [0, z1 - z0, 0], {step: 9, uv: (u, v) => [v, u]}); });
    }
  });
}

// The guard. `d` from the middle of the post along the bed; one scroll serves both ends.
const RISE = {head: [[33, 893], [60, 889], [95, 876], [130, 855], [160, 830], [180, 813], [197, 805]], foot: [[33, 893], [55, 890], [70, 880], [82, 860], [92, 838], [105, 820], [122, 809], [142, 805]]};
const UNDER = {head: [[197, 766], [172, 777], [142, 799], [110, 821], [75, 838], [33, 843]], foot: [[120, 766], [33, 766]]};
const HOOK = [[235, 805], [258, 801], [280, 791], [298, 776], [309, 757], [312, 738], [306, 722], [292, 710], [275, 704], [256, 702], [236, 703], [240, 710], [253, 714], [262, 725], [264, 740], [258, 752], [246, 761], [230, 765], [212, 766]];
const ESS = {left: [[151, 772], [142, 752], [139, 735], [143, 718], [153, 704], [170, 690], [192, 676], [218, 661], [243, 644], [262, 626], [276, 608], [282, 597]], right: [[334, 597], [327, 622], [312, 645], [292, 664], [268, 680], [244, 692], [220, 703], [204, 713], [192, 725], [186, 738], [187, 752], [200, 772]]};
// `short`: Olympic's by H1485. `long`: that of A-37 by st0375, a fifth longer with a broader scroll.
const GUARD = {short: {first: 100, pitch: 78, left: 684, wide: 1}, long: {first: 55, pitch: 94, left: 734, wide: 1.35}};
function guard(g, end, y, kind, form) {
  const G = GUARD[kind], far = form === 'far', n = form === 'near' ? 3 : 1, s = end === 'head' ? 1 : -1, left = end === 'head' ? G.left : 139, at = d => s * (d / 1000 - X), S = P => curve(P.map(([d, z]) => [left + (d - 139) * G.wide, z]), n), to = P => P.map(([d, z]) => [at(d), z / 1000]), thin = P => far ? P.filter((_, i) => i % 2 === 0 || i === P.length - 1) : P;
  const rise = curve(RISE[end], n), under = curve(UNDER[end], n).filter(([d]) => d < left + 40);
  sawn(g, to(thin([...rise, ...S(HOOK), ...under])), y, .040, far ? 0 : .012, form);
  // The lower member is a little thinner: in st0375 the end of the hook stands before it with an edge of its own.
  sawn(g, to(thin([...S(ESS.left), ...S(ESS.right)])), y, .033, far ? 0 : .013, form);
  const [a, b] = [at(left + (277 - 139) * G.wide), at(left + (339 - 139) * G.wide)]; if (!far) g.box([a, y - .0195, .597], [b, y + .0195, .6055], {bevel: .002, skip: '-z'});
  const z = d => { const U = UNDER[end], i = U.findIndex(p => p[0] <= d); if (i <= 0) return .7695; const [p, q] = [U[i - 1], U[i]]; return (p[1] + (q[1] - p[1]) * (d - p[0]) / (q[0] - p[0])) / 1000 + .0035; };
  for (const d of end === 'head' ? Array.from({length: 8}, (_, i) => G.first + i * G.pitch) : [94]) baluster(g, at(d), y, .597, z(d), form, 1.12);
}

// A side: a deep rail with a cap, two small steps under it and a bead near its foot. `out` is the outer side.
function side(g, y, out, form) {
  const L = X - POST + .001, h = .016, far = form === 'far';
  const face = far ? [[h, .440], [h, .575], [.0205, .580], [.0205, .598]] : [[h - .002, .440], [h, .442], [h, .4540], [h + .0025, .4555], [h + .0040, .4600], [h + .0025, .4645], [h, .4660], [h, .5360], [h + .0015, .5385], [h + .0015, .5520], [h + .0035, .5545], [h + .0035, .5700], [h + .0010, .5730], [h + .0020, .5770], [.0205, .5800], [.0215, .5890], [.0195, .5965], [.0165, .5985]];
  // Travel so that `out` is on the right.
  g.mould(face, out > 0 ? [[L, y, 0], [-L, y, 0]] : [[-L, y, 0], [L, y, 0]], {step: 9}); const i = y - out * h;
  g.box([-L, i, .440], [L, y + out * .0165, .5985], {skip: `-x+x${out > 0 ? '+y' : '-y'}`, step: 9, grain: 0});
}

// "Lath springs": steel laths on an angle iron at each side. Under the bedding; form inferred.
function bottom(g, half, form) {
  if (form === 'far') return;
  const near = form === 'near', L = X - .020, a = half - .017, z = .478; g.mat(IRON);
  for (const s of [-1, 1]) { g.box([-L, s * a - .002, z - .030], [L, s * a + .002, z], {skip: '-x+x'}); g.box([-L, s * a - s * .032, z - .004], [L, s * a, z], {skip: '-x+x'}); }
  const n = near ? 11 : 9, m = near ? 7 : 5, w = a - .060; for (const e of [-1, 1]) g.box([e * L - e * .030, -a + .03, z - .010], [e * L, a - .03, z - .004], {skip: '-y+y'});
  for (let i = 0; i < n; i++) { const y = -w + 2 * w * i / (n - 1); for (const back of [false, true]) g.quad([-L + .01, y - .011, z - (back ? .0035 : .0025)], [2 * L - .02, 0, 0], [0, .022, 0], {back, step: 9}); }
  for (let i = 0; i < m; i++) { const x = -L + .20 + (2 * L - .40) * i / (m - 1); g.quad([x - .011, -a + .03, z - .0045], [.022, 0, 0], [0, 2 * a - .06, 0], {back: true, step: 9}); }
}

// Points named from the head post on the open side, [along, across to the wall, up], and where H1485 has them.
const seen = (a, c, z, px, py) => [a - X, -(.432 - POST) + c, z, px, py], B = .794;
export default {
  name: 'bed-scroll', label: 'Mahogany bedstead with turned posts and scroll guards',
  evidence: 'Father Browne, A-37 (st0375, st0376): head post, guard with its scroll, side rail; Harland & Wolff H1485 (Olympic), the whole bed twice; The Shipbuilder 1911, Figs 108 to 110; 1935 sale list of Olympic, lots 305, 510, 515, 533: "mahogany bedsteads, with railed and panel ends and sides"', status: 'photograph',
  note: 'Head, foot and the short guard by three prints of Olympic that agree to a few mm; the longer guard by her own picture of A-37. Inferred: mahogany, the leg’s foot, what the bedding hides, the lath bottom.',
  mount: 'floor', budget: 9000, wear: 1, solid: true, material: WOOD.mahogany,
  // wide: over the posts, .864 (2 ft 10, most lots) or .762 (2 ft 6, A-37). slope: rise of the deck toward the foot.
  options: {form: 'plain', hand: -1, wide: .864, guard: 'short', wood: 'mahogany', slope: 0},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 27000}, far: {with: {form: 'far'}, at: 9, budget: 1900}},
  look: [-.35, -.40, .75],
  photos: [
    {file: 'harland-wolff/H1485.jpg', crop: [540, 340, 1200, 873], note: 'Olympic', light: 'day', shift: true, points: [
      seen(0, 0, 1.190, 570, 365.7), seen(0, B, 1.190, 752.1, 366.4), seen(0, B / 2 + .302, 1.092, 733.6, 392), seen(0, B / 2 - .302, 1.092, 592.6, 392), seen(1.911, 0, 1.133, 882.5, 443.5), seen(1.911, B, 1.133, 1175.7, 437.5),
      seen(1.946, -.035, .939, 876, 546), seen(1.946, B + .035, .939, 1196, 527), seen(1.93, .035, .873, 902, 573.7), seen(1.93, .035, .598, 899, 713), seen(.197, 0, .805, 584, 477), seen(1.876, -.02, .460, 849, 765)]},
    {file: '../cleanTitanic2/evidence/video-every-picture/stills/st0375.png', crop: [780, 440, 1132, 960], note: 'Titanic, A-37', light: 'day'},
    {file: 'harland-wolff/H1485.jpg', crop: [0, 340, 290, 873], note: 'Olympic, the other bed', light: 'day'},
    {file: '../cleanTitanic2/evidence/magazine/figures/p0289_fig_108.jpg', crop: [1640, 860, 3000, 1951], note: 'Olympic, Fig. 108', light: 'day'}],

  draw(g, p) {
    const {form, hand, wide, slope, wood} = p.with, half = wide / 2 - POST; g.step = 9;
    g.at(place(0, 0, 0, 0, {tilt: -slope}), () => {
      g.mat(WOOD[wood]);
      for (const s of [-1, 1]) { post(g, -X, s * half, HEAD, HEAD_TOP, form); post(g, X, s * half, FOOT, FOOT_TOP, form); }
      headboard(g, half, form); footboard(g, half, form);
      side(g, hand * half, hand, form); side(g, -hand * half, -hand, form);
      // Toward the wall a plain board stands on the rail from post to post, as high as the guard: .81 to .82 at seven places.
      const L = X - POST + .001, y = -hand * half; g.box([-L, y - .011, .597], [L, y + .011, .800], {skip: '-x+x-z+z', step: 9}); g.box([-L, y - .0135, .800], [L, y + .0135, .814], {bevel: form === 'far' ? 0 : .004, skip: '-x+x', step: 9});
      guard(g, 'head', hand * half, p.with.guard, form); guard(g, 'foot', hand * half, p.with.guard, form);
      bottom(g, half, form);
    });
  },
};
