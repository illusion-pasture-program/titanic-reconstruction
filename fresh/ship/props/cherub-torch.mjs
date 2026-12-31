// The bronze boy with the lamp, on the pedestal at the foot of the forward
// first-class stair on A deck. See crew/props/cherub-torch.md.
//
// Two castings, each one closed skin worked from its own prints of Olympic: a clay
// of joined forms, turned until its slopes and edges agree with the prints through
// their solved cameras, then cut to triangles. The backs, which no print shows, are
// inferred. No scan and no model of another hand is in it. The meshes are in
// _cherub-torch.bin; this file reads them, gives the bronze its tone and sets the
// glass and its lamp.
//
// x towards whoever comes to the stair, y to the boy's own left, z up, from the
// middle of the round base.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

const GLASS = 'store/lamp-glass';
let store;

// gzip of: length of the head, head (JSON), then for each boy (by the arm that is
// up) and form the places (16 bit over the box), normals, tone, and the corners as
// steps. Written by crew/props/cherub-torch/scripts/export2.py.
function load() {
  const b = gunzipSync(readFileSync(new URL('./_cherub-torch.bin', import.meta.url))), n = b.readUInt32LE(0), head = JSON.parse(b.toString('utf8', 4, 4 + n)), out = {};
  let at = 4 + n;
  for (const [hand, forms] of Object.entries(head.hands)) {
    out[hand] = {};
    for (const [form, [v, t]] of Object.entries(forms)) {
      const from = at, pos = [], nrm = [], tone = [], corners = new Uint32Array(t * 3);
      for (let i = 0; i < v; i++) pos.push([0, 1, 2].map(k => head.lo[k] + (head.hi[k] - head.lo[k]) * b.readUInt16LE(at + i * 6 + k * 2) / 65535));
      at += v * 6;
      for (let i = 0; i < v; i++) { const q = [0, 1, 2].map(k => b.readInt8(at + i * 3 + k)), l = Math.hypot(...q) || 1; nrm.push(q.map(c => c / l)); }
      at += v * 3;
      for (let i = 0; i < v; i++) tone.push([b[at + i * 2] / 255, b[at + i * 2 + 1] / 255]);
      at += v * 2;
      for (let i = 0, last = 0; i < t * 3; i++, at += 4) { const s = b.readUInt32LE(at); last += (s >>> 1) ^ -(s & 1); corners[i] = last; }
      at += (4 - (at - from) % 4) % 4;
      out[hand][form] = {pos, nrm, tone, corners};
    }
  }
  return out;
}

function lay(g, {pos, nrm, tone, corners}, uv) {
  const at = pos.map((p, i) => g.vertex(p, nrm[i], uv(tone[i], p)));
  for (let i = 0; i < corners.length; i += 3) g.tri(at[corners[i]], at[corners[i + 1]], at[corners[i + 2]]);
}

export default {
  name: 'cherub-torch', label: 'Bronze cherub with torch',
  evidence: 'Olympic: Rau 1911 (found/stairs/rau-grand-staircase-olympic-1911.jpg), the print from the other side (found/cherub-torch/olympic-fwd-a-deck-from-starboard-4724.jpg) and the close print shown by A. St George (stgeorge-method-two-archive-views.jpg). Base: Titanic’s own, raised in 2000 (titanic-cherub-base-recovered-2000.jpg). Shipbuilder Fig. 73 is a drawing of it',
  status: 'sister', ship: 'Olympic',
  note: 'Forward boy: pose, outlines, height and base measured in prints from both sides. After boy: from one print, H1576; what it does not show follows his brother. The backs of both, the chest behind the low arm and the undersides are inferred. Only the base of Titanic’s own is known.',
  mount: 'table', budget: 50000, wear: 1,
  material: 'store/bronze-dark',
  options: {form: 'plain', hand: 'left'},      // the arm that holds the torch up; 'right' is the companion on the after stair, H1576, his face turned to the other side
  forms: {near: {with: {form: 'near'}, at: 1.6, budget: 210000}, far: {with: {form: 'far'}, at: 9, budget: 9500}},
  look: [.09, .01, .70],
  as: {'stairs/cherub': {at: [0, 0, 0], turn: .15}},      // the room turned the old one by .15; measured from the corners of the pedestal he stands square, his sideways turn is in the pose
  photos: [
    {file: 'found/stairs/rau-grand-staircase-olympic-1911.jpg', crop: [1290, 1060, 1640, 2110], note: 'Olympic 1911, in place', light: 'lamp',
      // The first two are the corners of the pedestal's top, on which he stands.
      points: [[.173, .228, 0, 1521.5, 2095], [.173, -.219, 0, 1257.5, 2087.5], [.150, .0935, 1.3985, 1453, 1085], [.140, .0935, 1.1635, 1458, 1258], [.147, .120, .967, 1463, 1395], [.139, .126, .816, 1469, 1503],
        [.231, .053, .690, 1388, 1597], [.136, .021, .592, 1405, 1672], [.037, -.097, .415, 1376, 1800]]},
    {file: 'found/cherub-torch/olympic-fwd-a-deck-from-starboard-4724.jpg', crop: [3080, 1070, 3520, 2340], note: 'The same figure from the other side', light: 'lamp', shift: true,
      points: [[.173, -.219, 0, 3207, 2333], [.173, .228, 0, 3532, 2310], [.150, .0935, 1.3985, 3418, 1090], [.140, .0935, 1.1635, 3412, 1300], [.147, .120, .967, 3442, 1471], [.139, .126, .816, 3442, 1601],
        [.231, .053, .690, 3440, 1708], [.136, .021, .592, 3368, 1808], [.037, -.097, .415, 3228, 1962]]},
    {file: 'found/cherub-torch/olympic-after-stair-cherub-H1576-4929.jpg', note: 'His companion on the after stair, the other arm up: hand "right"', light: 'day'},
    {file: 'found/cherub-torch/stgeorge-method-two-archive-views.jpg', note: 'Close prints of the same figure', light: 'day'},
    {file: 'found/cherub-torch/titanic-cherub-base-recovered-2000.jpg', note: 'Titanic: the base raised in 2000', light: 'day'}],

  draw(g, p) {
    store ??= load();
    const f = store[p.with.hand][p.with.form], s = p.sheet('tone'), at = t => (20.5 + 15 * t) * .75;      // the field is 16 pixels in the middle of 56, at .75 mm: cherub-torch.py
    const [cx, cy, foot, tip, wide] = CUP[p.with.hand];
    g.mat(s.mat); lay(g, f, ([open, out]) => s.uv(at(open), at(out)));
    g.mat(GLASS); lay(g, flame(p.with.form, p.with.hand), (_, [x, y, z]) => [Math.atan2(y - cy, x - cx) * .08, z]);
    g.lamp([cx, cy, foot + .33 * (tip - foot)], [1, .72, .42], 3.2, .09);
  },
};

// Where the glass stands: middle of the cup, foot inside its flange, tip, breadth.
// The tip read on the horn's own axis: 1.3985 on the print from starboard, 1.426 on
// H1576, whose cup sits higher on the same size of figure and is 3 per cent smaller.
const CUP = {left: [.140, .0935, 1.157, 1.3985, 1], right: [.1407, -.0941, 1.1755, 1.426, .968]};

// The shade: one piece of moulded glass, tongues of flame that lick upwards in
// four tiers and lie over each other to the tip. Breadths at each height as on
// Rau's plate; how many tongues stand on the far side is inferred.
const BULB = [[1.156, .066], [1.17, .076], [1.19, .083], [1.215, .086], [1.24, .083], [1.265, .074], [1.29, .061], [1.315, .048], [1.34, .037], [1.365, .025], [1.385, .014], [1.403, .001]];
const TIERS = [[1.150, .095, 8, 0], [1.185, .100, 8, .5], [1.228, .100, 7, .2], [1.275, .085, 6, .6], [1.320, .078, 4, .1]];      // foot, length, how many, where the first
const made = {};
function flame(form, hand) {
  const key = form + hand; if (made[key]) return made[key];
  const [cx, cy, foot, tip, wide] = CUP[hand], [N, M] = {near: [110, 62], plain: [64, 30], far: [16, 12]}[form], TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
  const round = z => { let i = 1; while (i < BULB.length - 1 && BULB[i][0] < z) i++; const [a, b] = [BULB[i - 1], BULB[i]], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return mix(a[1], b[1], t); };
  // How far the glass stands out at a place: the highest of the tongues there, each
  // with a crown, a hollow either side, and a bend to one side as it rises.
  const out = (a, z) => {
    let most = 0;
    TIERS.forEach(([foot, long, n, from], k) => {
      const t = (z - foot) / long; if (t <= 0 || t >= 1) return;
      for (let i = 0; i < n; i++) {
        const odd = Math.sin(i * 7.3 + k * 2.9), l = 1 - .16 * (odd * .5 + .5), q = t / l; if (q >= 1) continue;
        const middle = (i + from) / n * TAU + .42 * Math.sin(q * 3.4 + k) * (k % 2 ? -1 : 1) + .12 * odd, half = Math.PI / n * 1.12 * Math.sqrt(Math.sin(Math.PI * Math.min(1, .16 + .84 * q))) + 1e-3;
        const d = Math.abs(((a - middle) % TAU + 1.5 * TAU) % TAU - Math.PI) / half; if (d >= 1) continue;
        most = Math.max(most, Math.sqrt(1 - d * d) * Math.sin(Math.PI * Math.min(1, .2 + .72 * q)) * (.75 + .25 * odd));
      }
    });
    return most;
  };
  const place = (i, j) => {
    const t = j / M, z = 1.156 + .247 * t, a = i / N * TAU, r0 = round(z), r = r0 * (.84 + .22 * out(a, z)), lean = .010 * t * t;
    return [cx + lean + wide * r * Math.cos(a), cy + wide * r * Math.sin(a), foot + t * (tip - foot)];
  };
  const pos = [], nrm = [], corners = [], sub = (a, b) => a.map((v, k) => v - b[k]);
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
    pos.push(place(i, j));
    const u = sub(place(i + 1, j), place(i - 1, j)), v = sub(place(i, Math.min(M, j + 1)), place(i, Math.max(0, j - 1))), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    nrm.push(j === M ? [0, 0, 1] : n.map(c => c / l));
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N, [A, B, C, D] = [j * N + i, j * N + k, (j + 1) * N + k, (j + 1) * N + i]; corners.push(A, B, C, A, C, D); }
  return made[key] = {pos, nrm, tone: pos.map(() => [0, 0]), corners};
}
