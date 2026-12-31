// Oak surround of the clock on the landing of the forward grand staircase: two
// pilasters with cherub capitals, round arch, keystone, cornices, drops of
// fruit, griffins and garland. Without panel, figures and clock: those are
// prop/clock-honour-glory, which stands in the opening.
//
// Drawn at true size (112 inches high) and made smaller as a whole where the
// hall leaves less. Sizes in mm: X to the right as seen, Z up from the foot of
// the pilaster bases, D out from the face of the frame. See crew/props/clock-surround.md.
// Joinery is drawn here from its profiles. The carving is relief, meshed by
// crew/props/clock-surround/scripts/relief.py into _clock-surround.bin; what the
// triangles leave out is drawn on sheets by clock-surround.py.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {unit, add, mul, cross, sub, dot} from '../core.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

const HIGH = 2825, FOOT = 40, FRONT = 130.6, SHAFTS = 1536;      // whole height; block under the bases; face of the frame before the wall
const CARVED = 'store/oak-carved', BOARD = 'store/oak';

// --- the relief ----------------------------------------------------------------
let relief = null;
function load() {
  if (relief) return relief;
  const b = readFileSync(fileURLToPath(new URL('_clock-surround.bin', import.meta.url))), n = b.readUInt32LE(4), h = JSON.parse(b.toString('utf8', 8, 8 + n)), up = v => Math.ceil(v / 4) * 4;
  const bytes = b.buffer.slice(b.byteOffset + 8 + n, b.byteOffset + b.length), a = h.vertices * 6, c = up(a), d = up(c + h.vertices * 3);
  return relief = {...h, p: new Int16Array(bytes, 0, h.vertices * 3), n: new Int8Array(bytes, c, h.vertices * 3), t: h.wide === 2 ? new Uint16Array(bytes, d, h.triangles * 3) : new Uint32Array(bytes, d, h.triangles * 3)};
}

// --- from the mm of the piece to the metres of the object --------------------------
const M = ([x, z, d]) => [(d + FRONT) / 1000, x / 1000, (z + FOOT - HIGH / 2) / 1000];
const N = ([x, z, d]) => [d, x, z];

export default {
  name: 'clock-surround', label: 'Carved oak surround of the clock on the grand staircase',
  evidence: 'found/clock-honour-glory/surround-front-c1911-beside-taunay.jpg (plate of about 1911, square on); found/clock-surround/honour-glory-seacity-2017-whole.jpg and -with-man.jpg (the survivor, 112 inches high); found/stairs/rau-grand-staircase-olympic-1911.jpg', status: 'sister', ship: 'Olympic',
  note: 'The piece survives, painted white and gold. Oak colour from the plates of 1911. Lower ends of the drops, shaded parts of the left corner carving and the backs of the leaves are inferred.',
  mount: 'wall', up: 2.18, budget: 95000, wear: 1, material: BOARD,
  options: {width: 0, height: 2.825, form: 'plain'},   // the whole piece as it survives, 112 inches; width: at most this over the shafts; 0 for no limit
  forms: {near: {with: {form: 'near'}, at: 2.6, budget: 230000}, far: {with: {form: 'far'}, at: 14}},
  look: [.12, 0, .35],
  photos: [
    {file: 'found/clock-honour-glory/surround-front-c1911-beside-taunay.jpg', crop: [2440, 0, 4300, 3140], note: 'Plate of about 1911', light: 'day', shift: true, points: [[.1316, -.411, .2925, 2928.4, 1020.8], [.1316, .411, .2925, 3863.9, 1022.4], [.1316, -.411, -.7975, 2922.2, 2269], [.1316, .411, -.7975, 3859.2, 2276.1], [.1806, -.52, -.9145, 2784.8, 2408.7], [.1806, .52, -.9145, 3977, 2418.4], [.2136, -.805, -1.3725, 2447.3, 2940.1], [.2136, .805, -1.3725, 4301.1, 2959.8], [.1936, -.47, .5375, 2846.7, 737.1], [.1936, .47, .5375, 3923.7, 737.5], [.0886, 0, 1.0975, 3407.6, 105.7]]},
    {file: 'found/clock-surround/honour-glory-seacity-2017-whole.jpg', crop: [60, 60, 1860, 3200], note: 'The survivor, painted'},
    {file: 'found/stairs/rau-grand-staircase-olympic-1911.jpg', crop: [2060, 380, 2650, 1360], note: 'In place, Rau 1911', light: 'day', points: [[.131, -.468, .339, 2192, 782], [.129, .468, .337, 2503, 747], [.131, -.47, -.862, 2195, 1187], [.132, .473, -.863, 2506.5, 1166], [.131, -.411, .293, 2210, 796], [.132, .414, -.796, 2486.5, 1142.5], [.181, -.514, -.984, 2174, 1228], [.183, .518, -.914, 2519, 1179], [.177, -.728, .31, 2105, 799], [.177, .728, .311, 2589, 736], [.173, -.425, .616, 2201, 682], [.173, .426, .615, 2484, 643], [.193, -.526, .52, 2169, 714], [.194, .527, .519, 2516, 667], [.162, -.059, 1.094, 2320, 498], [.162, .058, 1.09, 2357, 496], [.153, -.491, .437, 2183, 748], [.153, .492, .436, 2509, 706], [.148, -.542, -1.009, 2169, 1240], [.149, .542, -1.01, 2530, 1216]]},
  ],

  draw(g, p) {
    const s = Math.min(p.with.height * 1000 / HIGH, p.with.width ? p.with.width * 1000 / SHAFTS : 9), form = p.with.form, far = form === 'far', near = form === 'near', R = load();
    g.at({X: [s, 0, 0], Y: [0, s, 0], Z: [0, 0, s], o: [0, 0, 0], flip: false}, () => piece(g, p, R, {far, near, form}));
  },
};

function piece(g, p, R, {far, near, form}) {
  // --- small tools, all in the mm of the piece ---
  const V = (q, n, uv) => g.vertex(M(q), unit(N(n)), uv);
  // Three points, turned the way their light says.
  const face = (a, b, c, A, B, C, n) => { const w = dot(cross(sub(M(B), M(A)), sub(M(C), M(A))), N(n)); if (w >= 0) g.tri(a, b, c); else g.tri(a, c, b); };
  // Flat board in the plane D = d; grain along Z, or along X.
  let boards = 0;
  const flat = (x0, z0, x1, z1, d, grain = 'z') => { const o = ++boards * .37, m = k => k / 1000, n = Math.max(1, Math.ceil(Math.max(x1 - x0, z1 - z0) / 320)), wide = x1 - x0 > z1 - z0; for (let i = 0; i < n; i++) { const [a, b, c, e] = wide ? [x0 + (x1 - x0) * i / n, z0, x0 + (x1 - x0) * (i + 1) / n, z1] : [x0, z0 + (z1 - z0) * i / n, x1, z0 + (z1 - z0) * (i + 1) / n], q = [[a, b, d], [c, b, d], [c, e, d], [a, e, d]], v = q.map(w => V(w, [0, 0, 1], grain === 'z' ? [m(w[0]) + o, m(w[1])] : [m(w[1]) + o, m(w[0])])); face(v[0], v[1], v[2], q[0], q[1], q[2], [0, 0, 1]); face(v[0], v[2], v[3], q[0], q[2], q[3], [0, 0, 1]); } };
  // The board behind a piece of carving, from the file: its points keep clear of
  // the outline, for a point under a leaf is dark and stains the open wood.
  // It lies on the sheet of its piece, which holds the shade beside the leaves.
  const ground = name => {
    const f = R.forms[form]['ground/' + name], [i0, n] = f.v, [t0, m] = f.t, s = p.sheet(`${name}-${form}`), ids = [], q = []; g.mat(s.mat);
    for (let i = i0; i < i0 + n; i++) { const w = [0, 1, 2].map(k => R.p[i * 3 + k] * R.step + R.off[k]), k = [0, 1, 2].map(k => R.n[i * 3 + k] / 127); q.push(w); ids.push(V(w, k, s.uv(w[0] - f.box[0], w[1] - f.box[2]))); }
    for (let j = t0; j < t0 + m; j++) { const [a, b, c] = [0, 1, 2].map(k => R.t[j * 3 + k]); face(ids[a], ids[b], ids[c], q[a], q[b], q[c], [0, 0, 1]); }
    g.mat(BOARD);
  };
  // Any four corners, with the way they face.
  const four = (q, n, uv = i => [Math.hypot(q[i][2] - q[0][2], i > 0 && i < 3 ? 0 : 0) / 1000, (Math.abs(n[0]) > .5 ? q[i][1] : q[i][0]) / 1000]) => { const o = ++boards * .37, v = q.map((w, i) => { const [a, b] = uv(i); return V(w, n, [a + o, b]); }); face(v[0], v[1], v[2], q[0], q[1], q[2], n); face(v[0], v[2], v[3], q[0], q[2], q[3], n); };
  const side = (x, z0, z1, d0, d1, e) => four([[x, z0, d0], [x, z0, d1], [x, z1, d1], [x, z1, d0]], [e, 0, 0]);         // stile seen from the side
  const shelf = (x0, x1, z, d0, d1, e) => four([[x0, z, d0], [x1, z, d0], [x1, z, d1], [x0, z, d1]], [0, e, 0]);
  // Moulding along a front from -x to +x with returns back to depth `back`. Outline [[out, z]] from below upwards.
  const run = (outline, x, d, back) => g.mould(outline.map(([o, z]) => [o / 1000, z / 1000]), [[-x, back], [-x, d], [x, d], [x, back]].map(([X, D]) => { const [a, b] = M([X, -FOOT + HIGH / 2, D]); return [a, b, (FOOT - HIGH / 2) / 1000]; }), {step: .5});
  // The same round one pilaster, whose shaft stands from x0 to x1.
  const round = (outline, x0, x1, d, b0, b1) => g.mould(outline.map(([o, z]) => [o / 1000, z / 1000]), [[x0, b0], [x0, d], [x1, d], [x1, b1]].map(([X, D]) => { const [a, b] = M([X, 0, D]); return [a, b, (FOOT - HIGH / 2) / 1000]; }), {step: .5});
  // Moulding round an opening or a panel. Outline [[out, d]]; out points away from its middle.
  const ring = (outline, x0, z0, x1, z1) => g.mould([...outline].reverse().map(([o, d]) => [o / 1000, (d + FRONT) / 1000]), [[x1, z0], [x1, z1], [x0, z1], [x0, z0]].map(([X, Z]) => { const q = M([X, Z, 0]); return [0, q[1], q[2]]; }), {closed: true, up: [1, 0, 0], step: .5});

  // --- relief from the file, with the sheet drawn against this very form ---
  const carved = (name, {mirror = false} = {}) => {
    const f = R.forms[form][name], [i0, n] = f.v, [t0, m] = f.t, [x0, x1, z0, z1] = f.box, e = mirror ? -1 : 1, s = p.sheet(`${name}-${form}`), ids = [], pts = [], nn = []; g.mat(s.mat);
    for (let i = i0; i < i0 + n; i++) {
      const q = [0, 1, 2].map(k => R.p[i * 3 + k] * R.step + R.off[k]), w = [0, 1, 2].map(k => R.n[i * 3 + k] / 127);
      // A side wall stands in the shade of the cut: it takes the sheet as it is 4 mm before its foot.
      const out = i - i0 < f.front ? 0 : 4, uv = s.uv(Math.min(x1 - x0 - 2, Math.max(2, q[0] - x0 + out * w[0])), Math.min(z1 - z0 - 2, Math.max(2, q[1] - z0 + out * w[1])));
      q[0] *= e; w[0] *= e; pts.push(q); nn.push(w); ids.push(V(q, w, uv));
    }
    for (let j = t0; j < t0 + m; j++) { const [a, b, c] = [0, 1, 2].map(k => R.t[j * 3 + k]); face(ids[a], ids[b], ids[c], pts[a], pts[b], pts[c], [0, 1, 2].map(k => nn[a][k] + nn[b][k] + nn[c][k])); }
  };
  // One carved unit laid along a line: `lay(u, v)` gives the point under it and the directions along, up and out.
  const tile = (name, high, lay, count) => {
    const f = R.forms[form]['unit/' + name], [i0, n] = f.v, [t0, m] = f.t, [, P, , T] = f.box, s = p.sheet(`unit-${name}-${form}`); g.mat(s.mat);
    for (let k = 0; k < count; k++) {
      const ids = [], pts = [], nn = [];
      for (let i = i0; i < i0 + n; i++) {
        const [u, v, h] = [0, 1, 2].map(j => R.p[i * 3 + j] * R.step + R.off[j]), c = [0, 1, 2].map(j => R.n[i * 3 + j] / 127), l = lay(k + Math.min(1, Math.max(0, u / P)), Math.min(1, Math.max(0, v / T)));
        const q = add(l.p, mul(l.out, h * high)), w = unit(add(mul(l.out, c[2]), add(mul(l.along, c[0]), mul(l.up, c[1])))); pts.push(q); nn.push(w); ids.push(V(q, w, s.uv(u, v)));
      }
      for (let j = t0; j < t0 + m; j++) { const [a, b, c] = [0, 1, 2].map(q => R.t[j * 3 + q]); face(ids[a], ids[b], ids[c], pts[a], pts[b], pts[c], add(nn[a], add(nn[b], nn[c]))); }
    }
  };
  // Along a straight cornice: base line from below upwards as [d, z], run from -x to x.
  const row = (name, high, line, x, count) => {
    const far_ = [0]; for (let i = 1; i < line.length; i++) far_.push(far_[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const L = far_.at(-1), P = 2 * x / count;
    tile(name, high, (u, v) => { let i = 1; while (i < line.length - 1 && far_[i] < v * L) i++; const [a, b] = [line[i - 1], line[i]], t = (v * L - far_[i - 1]) / (far_[i] - far_[i - 1]), up = unit([0, b[1] - a[1], b[0] - a[0]]), X = -x + u * P; return {p: [X, a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t], along: [1, 0, 0], up, out: [0, -up[2], up[1]], uv: [v * L / 1000, X / 1000]}; }, count);
  };
  // Round the arch: radius r0 at the foot of the unit to r1 at its head.
  const O = 1920, arc = (name, high, [r0, d0], [r1, d1], count) => tile(name, high, (u, v) => { const t = Math.PI * (u / count), r = r0 + (r1 - r0) * v, c = [-Math.cos(t), Math.sin(t)], L = Math.hypot(r1 - r0, d1 - d0), up = [c[0] * (r1 - r0) / L, c[1] * (r1 - r0) / L, (d1 - d0) / L], along = [Math.sin(t), Math.cos(t), 0]; return {p: [r * c[0], O + r * c[1], d0 + (d1 - d0) * v], along, up, out: [-c[0] * (d1 - d0) / L, -c[1] * (d1 - d0) / L, (r1 - r0) / L], uv: [r / 1000, r0 * t / 1000]}; }, count);

  // --- frame of the clock -------------------------------------------------------------
  const FX = 470, F0 = 510, F1 = 1711, S = {x: 411, z0: 575, z1: 1665}; g.mat(BOARD);
  flat(-FX, F0, -S.x, F1, 0); flat(S.x, F0, FX, F1, 0); flat(-S.x, S.z1, S.x, F1, 0, 'x'); flat(-S.x, F0, S.x, S.z0, 0, 'x');
  for (const e of [-1, 1]) side(e * FX, F0, F1, -42, 0, e);
  // A light fillet at the panel, a groove .0045 broad that is black in the plate, a half round.
  ring([[-16, -6], [-16, 2.2], [-12.4, 2.6], [-12, -5.5], [-7.6, -5.5], [-7.2, 1.2], [-6, 4.2], [-3.6, 5.8], [-1.2, 4.4], [0, 1.2], [0, 0]], -S.x, S.z0, S.x, S.z1);

  // --- upper cornice ---------------------------------------------------------------------
  const leaf = [[2, 1734], [2.5, 1752], [4, 1772], [6.5, 1790], [10, 1803], [12, 1809]], ovolo = [[29, 1846], [34, 1852], [43, 1864], [50, 1878], [53, 1889]];
  run([[0, 1711], [5, 1713], [8, 1717], [9, 1722], [8, 1727], [4, 1730], [4, 1734], [2, 1734]], FX, 0, -42);
  run(far ? [leaf[0], leaf[3], leaf[5]] : leaf, FX, 0, -42); run([[12, 1809], [22, 1809], [22, 1838], [25, 1839], [25, 1843], [29, 1846]], FX, 0, -42); run(far ? [ovolo[0], ovolo[2], ovolo[4]] : ovolo, FX, 0, -42);
  run([[53, 1889], [56, 1889], [56, 1892], [63, 1895], [63, 1910], [60, 1911], [60, 1921]], FX, 0, -42);
  shelf(-530, 530, 1921, -42, 60, 1);
  row('leaf-row', 1, leaf, 6.5 * 71.9, 13); row('egg', 1, ovolo, 5.5 * 83.2, 11);          // depth: relief.py, UNITS
  // Leaves on the mitres of the egg row: a pointed one folded over each corner.
  g.mat(CARVED);
  for (const e of [-1, 1]) { const rows = range(0, 1, far ? 2 : 6).map(t => { const z = 1889 - 42 * t, o = 53 - 24 * t ** 1.4, w = 27 * Math.sqrt(1 - t ** 3) + 1, c = 5 * Math.sin(Math.PI * Math.min(1, .25 + t * .8)); return [[-w, 0], [-w * .5, c], [0, c + 3], [w * .5, c], [w, 0]].map(([a, h]) => a < 0 ? [e * (FX + o + a), z, o + h] : [e * (FX + o + h), z, o - a]); }); lofted(rows, e); }

  // --- lower cornice -------------------------------------------------------------------------
  g.mat(BOARD);
  run([[50, 458], [48, 461], [45, 463]], FX, 0, -42); const low = [[45, 463], [40, 470], [31, 480], [18, 492], [8, 503]]; run(far ? [low[0], low[2], low[4]] : low, FX, 0, -42); run([[8, 503], [5, 504], [5, 508], [0, 510]], FX, 0, -42);
  const LX = FX + 50, L0 = 386, L1 = 458; row('low-leaf', 1, low, FX + 22, 12); g.mat(BOARD);
  // Fascia with its sunk panel, and a row of small beads along the foot of it.
  flat(-LX, L0, LX, L0 + 11, 50, 'x'); flat(-LX, L1 - 9, LX, L1, 50, 'x'); flat(-LX, L0 + 11, -LX + 16, L1 - 9, 50, 'x'); flat(LX - 16, L0 + 11, LX, L1 - 9, 50, 'x');
  for (const e of [-1, 1]) side(e * LX, L0, L1, -42, 50, e); shelf(-LX, LX, L0, -42, 50, -1);
  ring([[-9, 38], [-7, 39], [-4, 42], [-2, 46], [0, 46], [0, 50]], -LX + 16, L0 + 11, LX - 16, L1 - 9); flat(-LX + 25, L0 + 20, LX - 25, L1 - 18, 38, 'x');
  if (!far) { g.mat(CARVED); const n = near ? 116 : 58; for (let i = 0; i < n; i++) dome(-LX + 28 + (2 * LX - 56) * (i + .5) / n, L0 + 16, 42.5, (2 * LX - 56) / n * .46, 3.6, 3.4, near ? 6 : 5); }

  // --- pilasters ----------------------------------------------------------------------------------
  const P0 = 578, P1 = 768, PD = 46, B = {x0: 592, x1: 730, z0: 134, z1: 1684};
  for (const e of [-1, 1]) {
    g.mat(BOARD); const a = Math.min(e * P0, e * P1), b = Math.max(e * P0, e * P1), c = Math.min(e * B.x0, e * B.x1), d = Math.max(e * B.x0, e * B.x1), inner = e < 0 ? [-130, -42] : [-42, -130];
    flat(a, 100, c, 1734, PD); flat(d, 100, b, 1734, PD); flat(c, B.z1, d, 1734, PD, 'x'); flat(c, 100, d, B.z0, PD, 'x'); side(e * P1, -FOOT, 1734, -FRONT, PD, e); side(e * P0, -FOOT, 1734, -42, PD, -e); shelf(a, b, 1734, -FRONT, PD, 1); side(e * (P1 - 26), 1734, 1904, -FRONT, 20, e); side(e * (P0 + 14), 1734, 1904, -42, 20, -e);
    ring([[-20, 33], [-17, 34], [-13, 38], [-8, 41], [-7, 44], [-3, 47.5], [0, 47.5], [0, 46]], c, B.z0, d, B.z1); flat(c + 20, B.z0 + 20, d - 20, B.z1 - 20, 33);
    round([[37, 0], [37, 10], [34, 12], [33, 19], [29, 30], [23, 38], [22, 41], [24, 44], [23, 50], [19, 55], [14, 60], [12, 67], [12, 71], [15, 74], [15, 80], [12, 84], [6, 87], [5, 92], [0, 100]], a, b, PD, ...inner);
    round([[37, -FOOT], [37, 0]], a, b, PD, ...inner); shelf(a - (e < 0 ? 37 : 36), b + (e < 0 ? 36 : 37), -FOOT, -FRONT, PD + 37, -1);
    round([[0, 1698], [3, 1700], [3, 1705], [8, 1709], [12, 1714], [13, 1721], [11, 1727], [6, 1731], [0, 1734]], a, b, PD, ...inner);
    // Bell of the capital behind its carving, and the slab the arch stands on.
    flat(Math.min(e * (P0 - 2), e * (P0 + 16)), 1730, Math.max(e * (P0 - 2), e * (P0 + 16)), 1922, -42);
    flat(a + (e < 0 ? 26 : 14), 1734, b - (e < 0 ? 14 : 26), 1904, 20); round([[0, 1903], [6, 1905], [6, 1922]], a, b, PD, ...inner); shelf(a - 6, b + 6, 1922, -42, PD + 6, 1); shelf(a, b, 1903, 20, PD + 6, -1); carved('capital', {mirror: e > 0});
  }

  // --- grounds -------------------------------------------------------------------------------------
  g.mat(BOARD); ground('drop-l'); ground('drop-r'); ground('griffins'); flat(-578, 0, -470, 162, -42); flat(470, 0, 578, 162, -42);
  const steps = far ? 24 : near ? 65 : 60, at = (r, t) => [-r * Math.cos(t), O + r * Math.sin(t)], T = i => Math.PI * i / steps;
  // Round field: one board with its grain across, as the plate shows.
  ground('lunette');
  // Corners behind the scrollwork.
  { const X = 768, top = 2785, D = 14; ground('spandrel-l'); ground('spandrel-r'); flat(-90, 2655, 90, top, D, 'x'); flat(-X, 1922, -733, 2060, D); flat(733, 1922, X, 2060, D);
    for (const e of [-1, 1]) side(e * X, 1922, top, -FRONT, D, e); shelf(-X, X, top, -FRONT, D, 1); }

  // --- arch ---------------------------------------------------------------------------------------------
  // Turned profile [r, d] from the reveal outwards. The broad ring is made of five pieces, each with straight grain.
  const bent = (line, {pieces = 0} = {}) => { for (let j = 1; j < line.length; j++) { const [a, b] = [line[j - 1], line[j]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; let was = null; for (let i = 0; i <= steps; i++) for (const half of pieces && i > 0 && i < steps && i % (steps / pieces) === 0 ? [-1, 1] : [0]) { const t = T(i), n = [-Math.cos(t) * k[0], Math.sin(t) * k[0], k[1]], put = ([r, d]) => { const q = [...at(r, t), d]; if (!pieces) return [q, V(q, n, [(r + d) / 1000 * 1.0, a[0] * t / 1000])]; const w = Math.min(pieces - 1, Math.floor(half < 0 ? i / (steps / pieces) - .5 : i / (steps / pieces))), m = Math.PI * (w + .5) / pieces, x = q[0], z = q[1] - O; return [q, V(q, n, [(-x * Math.cos(m) + z * Math.sin(m)) / 1000 + w * .43, (x * Math.sin(m) + z * Math.cos(m)) / 1000])]; }, now = [put(a), put(b)];
    if (was && half <= 0 || was && !half) { face(was[0][1], was[1][1], now[1][1], was[0][0], was[1][0], now[1][0], n); face(was[0][1], now[1][1], now[0][1], was[0][0], now[1][0], now[0][0], n); } was = now; } } };
  bent([[560, -42], [560, 35], [562, 38], [565, 38], [566, 36], [588, 42], [589, 45]]); bent([[589, 44], [689, 44]], {pieces: far ? 0 : 5});
  bent([[689, 44], [690, 46], [729, 57], [730, 61], [732, 63], [748, 63], [750, 61], [750, 14]]);
  arc('arch-outer', 1, [690, 44], [729, 54], 27); arc('arch-inner', 1, [566, 35], [588, 41], 45);

  // --- foot: fluted board, ledges ---------------------------------------------------------------------------
  g.mat(BOARD); const slope = [[69, 44], [74, 38], [82, 32], [94, 27.5], [112, 24], [135, 22.5], [166, 22]], dAt = z => { let i = 1; while (i < slope.length - 1 && slope[i][0] < z) i++; const [a, b] = [slope[i - 1], slope[i]]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); }, wide = z => z < 80 ? 548 - (z - 69) * 1.25 : z < 100 ? 534 - (z - 80) * .7 : 520 - (z - 100) * .227;
  { const pitch = 23.9, r = 7.2, zs = far ? [69, 82, 112, 166] : [69, 74, 77, ...(near ? [78, 80.5, 84.2] : [79.5, 84.2]), 94, 112, 141.8, ...(near ? [145, 148, 149] : [146.5, 149]), 166], a = far ? [] : range(0, 1, 4), across = z => { const y = Math.max(84.2 - z, z - 141.8, 0), w = z < 77 || z > 149 ? 0 : Math.sqrt(Math.max(0, r * r - y * y)), out = [[-wide(z), 0]]; if (!far) for (let k = -20; k <= 20; k++) for (const t of a) { const c = Math.cos(Math.PI * t); out.push([k * pitch - 2.4 - w * c, -(Math.max(0, Math.sin(Math.PI * t)) ** .7) * w * .95]); } out.push([wide(z), 0]); return out; };
    const rows = zs.map(z => across(z).map(([x, h]) => [x, z, dAt(z) + h])); lofted(rows, 0, true); }
  shelf(-506, 506, 166, -42, 22, 1); for (const e of [-1, 1]) four([[e * 548, 69, -42], [e * 548, 69, 44], [e * 505, 166, 22], [e * 505, 166, -42]], unit([e, .4, 0]));
  const I = P0 - 36; run([[42, 30], [42, 66], [40, 69]], I - 42 + .5, 0, -42); shelf(-I, I, 69, -42, 42, 1); run([[60, -FOOT], [60, 27], [57, 30], [42, 30]], I - 60 + .5, 0, -42);

  shelf(-I, I, -FOOT, -FRONT, 60, -1);

  // --- the carving -------------------------------------------------------------------------------------------
  for (const n of ['lunette', 'spandrel-l', 'spandrel-r', 'griffins', 'garland', 'corner-l', 'corner-r', 'keystone', 'drop-l', 'drop-r']) carved(n);
  g.mat(CARVED); shelf(-79, 79, 2784, 14, 82, 1);          // head of the keystone, where it meets the cornice of the hall

  // --- shapes used above ---
  function dome(x, z, d, a, b, h, n) { const c = V([x, z, d + h], [0, 0, 1], [z / 1000, x / 1000]), q = range(0, 1, n).slice(0, n).map(t => [x + a * Math.cos(2 * Math.PI * t), z + b * Math.sin(2 * Math.PI * t), d]), v = q.map(w => V(w, unit([(w[0] - x) / a, (w[1] - z) / b, .35]), [w[1] / 1000, w[0] / 1000])); for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(c, v[i], v[j], [x, z, d + h], q[i], q[j], [0, 0, 1]); } }
  // Rows of points to a skin with soft light; `crisp` keeps edges sharper than 40 degrees.
  function lofted(rows, e, crisp = false) {
    const nr = rows.length, nc = rows[0].length, fn = (i, j) => { const [a, b, c, d] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]; let n = cross(sub(c, a), sub(d, b)); const l = Math.hypot(...n); if (l < 1e-6) return null; n = mul(n, 1 / l); if (n[2] + (e ? n[0] * e : 0) < 0) n = mul(n, -1); return n; }, F = rows.slice(1).map((_, i) => range(0, 1, nc - 1).slice(0, nc - 1).map((_, j) => fn(i, j)));
    for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nc - 1; j++) { const f = F[i][j]; if (!f) continue; const v = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, b]) => { let n = [0, 0, 0]; for (const [x, y] of [[a - 1, b - 1], [a - 1, b], [a, b - 1], [a, b]]) { const q = F[x]?.[y]; if (q && dot(q, f) > (crisp ? .76 : .2)) n = add(n, q); } const p = rows[a][b]; return [p, V(p, unit(n), [p[1] / 1000 + (p[2] / 1000) * .5, p[0] / 1000])]; }); face(v[0][1], v[1][1], v[2][1], v[0][0], v[1][0], v[2][0], f); face(v[0][1], v[2][1], v[3][1], v[0][0], v[2][0], v[3][0], f); }
  }
}
