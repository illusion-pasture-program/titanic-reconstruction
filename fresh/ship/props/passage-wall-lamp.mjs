// The guarded lamp of the working passages: a jar of clear glass in a cage of
// two bent bars and a ring, under a round block. On a wall it hangs from a short
// bracket with a ball at the knee; with `ceiling: true` it is screwed up under a
// deck as in H1528. Evidence and sizes: crew/props/passage-wall-lamp.md.
//
// Millimetres here. Scale of H1528 at the lamp: 1.11 mm to a pixel of the scan
// of 4865, from eye height and deck height; the lamp holder seen through the
// glass, 29 mm by that scale, agrees. Good to about a tenth.
import {place} from '../core.mjs';

const TAU = Math.PI * 2, mm = a => typeof a === 'number' ? a / 1000 : a.map(mm);
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const CAST = 'store/brass-cast', WIRE = 'store/brass-satin', BLOCK = 'store/teak-bare', GLASS = 'store/glass-blown', LIT = 'store/lamp-filament';

// From the foot of the collar downward.
export const JAR = {r: 41.5, wall: 3, deep: 150, round: 34};       // glass, and how deep its rounded end is
export const CAGE = {r: 48.5, wire: 4.2, deep: 172, round: 45, ring: 53, ringAt: 88};
export const COLLAR = {r: 53.5, high: 11.7};
export const BLOCK_OF = {r: 62, deep: 40};
export const OUT = 119;                                             // axis from the wall: block 40, bracket 79
const FOOT = {wall: -69.7, ceiling: -79.3};                         // foot of the collar from the origin
const BULB = {neck: 4, mid: 62, end: 92};                           // below the foot of the collar

const SIDES = {
  near: {body: 48, jar: 40, arc: 9, wire: 8, bend: 9, ring: 48, small: 20, bulb: 24, two: true, hooks: true, thread: 5},
  plain: {body: 22, jar: 20, arc: 5, wire: 5, bend: 5, ring: 24, small: 10, bulb: 12, two: true, thread: 3},
  far: {body: 10, jar: 10, arc: 2, wire: 3, bend: 2, ring: 10, small: 0, bulb: 6},
};

export default {
  name: 'passage-wall-lamp', label: 'Guarded lamp',
  evidence: 'Harland & Wolff H1528, Olympic, May 1911, scan of 4865 px: jar, cage, collar and block; T. M. Johnson, Ship Wiring and Fitting, 1911, Fig. 27, 2: the bracket; lot 2707 of 1935: 26 wall fittings and guards in the port passage on E',
  status: 'sister', ship: 'Olympic',
  note: 'Jar and cage measured from the photograph, where the lamp hangs under a deck. The bracket is that of a like ship’s fitting of 1911. The bulb is not to be seen in the photograph: Siemens tantalum lamp.',
  mount: 'wall', up: 1.93, budget: 3000, wear: 3, material: CAST,
  options: {form: 'plain', ceiling: false, bulb: 'tantalum'},       // bulb: tantalum, or carbon for holds and engine room
  forms: {near: {with: {form: 'near'}, at: 1.2}, far: {with: {form: 'far'}, at: 8}},
  joints: {wire: mm([12, 0, BLOCK_OF.r]), wireCeiling: mm([0, -BLOCK_OF.r, -12])},
  look: mm([OUT, 0, -125]),
  as: ['passage/jar'],
  photos: [
    {file: 'found/passage-wall-lamp/olympic-h1528-commons-4865.jpg', crop: [3780, 60, 4200, 420], note: 'Olympic 1911, under a deck', light: 'lamp'},
    {file: 'found/passage-wall-lamp/johnson-1911-p52-fig27-watertight-fittings.jpg', crop: [180, 780, 1300, 1700], note: 'Ship’s fittings of 1911; 2 is the bracket', light: 'day'},
    {file: 'found/passage-wall-lamp/siemens-tantalum-lamp-lit.jpg', note: 'Tantalum lamp, lit', light: 'lamp'}],

  draw(g, p) {
    const n = SIDES[p.with.form], up = p.with.ceiling, foot = up ? FOOT.ceiling : FOOT.wall, axis = up ? 0 : OUT;
    if (up) base(g, n); else bracket(g, n);
    g.at(place(mm(axis), 0, mm(foot)), () => { collar(g, n); cage(g, n); bulb(g, n, p.with.bulb); jar(g, n); });
    g.lamp(mm([axis, 0, foot - BULB.mid]), p.with.bulb === 'carbon' ? [1, .66, .34] : [1, .72, .42], 1.6, .015, {joint: mm(up ? [0, -BLOCK_OF.r, -12] : [12, 0, BLOCK_OF.r])});
  },
};

// The head of a screw that looks down, in the near form only.
function screw(g, n) { if (n.hooks) { g.mat(WIRE); g.turn(mm([[.2, -1.6], [2.6, -1.3], [4, 0]]), 12); } }
// As g.turn, but each stretch between two sharp edges is mapped by itself, so
// that the marks of the lathe keep their size on a flat plate and on a cone.
function spin(g, line, k) {
  const way = i => Math.atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0]), cuts = [0];
  for (let i = 1; i < line.length - 1; i++) { const d = way(i) - way(i - 1); if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > .61) cuts.push(i); }
  cuts.push(line.length - 1);
  for (let c = 1; c < cuts.length; c++) {
    const part = mm(line.slice(cuts[c - 1], cuts[c] + 1)), mean = part.reduce((a, [r]) => a + r, 0) / part.length, far = [0];
    for (let i = 1; i < part.length; i++) far.push(far[i - 1] + Math.hypot(part[i][0] - part[i - 1][0], part[i][1] - part[i - 1][1]));
    g.loft(part.map(([r, z]) => Array.from({length: k}, (_, j) => [r * Math.cos(j / k * TAU), r * Math.sin(j / k * TAU), z])), {closeU: true, uv: (i, j) => [j / k * TAU * mean, far[i]]});
  }
}
const at = (g, x, y, z, draw) => g.at(place(mm(x), mm(y), mm(z)), draw);

// Under a deck: the block, the flange with two screws, the hollow neck.
function base(g, n) {
  const {r, deep} = BLOCK_OF, F = -deep;
  g.mat(BLOCK); spin(g, n.small ? [[r - 4, F], [r - 1, F + 1.2], [r, F + 4], [r, 0]] : [[r - 4, F], [r, F + 4], [r, 0]], n.body);
  g.mat(CAST); const c = FOOT.ceiling + COLLAR.high;
  spin(g, n.small ? [[50, c], [47, c + 2], [45, c + 7], [46, c + 14], [50, c + 21], [53, c + 23.6], [57.5, c + 23.8], [58, c + 25], [58, F]] : [[50, c], [45, c + 7], [53, c + 23.6], [58, F]], n.body);
  for (const s of [-1, 1]) at(g, -3, s * 53.4, c + 23.9, () => screw(g, n));
}

// On a wall: block, round plate, socket, ball at the knee, stem, cone.
function bracket(g, n) {
  const {r, deep} = BLOCK_OF;
  g.mat(BLOCK); face(g, n.small ? [[r, 0], [r, deep - 4], [r - 1.2, deep - 1], [r - 4, deep], [40, deep]] : [[r, 0], [r, deep - 4], [r - 4, deep], [30, deep]], n.body);
  g.mat(CAST);
  face(g, n.small ? [[43.5, deep], [43.5, deep + 4], [42, deep + 6], [18, deep + 6.6], [15, deep + 9], [15, deep + 15], [10.5, deep + 16.5], [10.5, OUT - 13]] : [[43.5, deep], [42, deep + 6], [12, deep + 7], [10.5, OUT - 8]], n.small ? n.body : 8);
  if (n.hooks) for (const a of [90, 210, 330]) { const t = a / 360 * TAU; g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: mm([deep + 6.2, 34 * Math.cos(t), 34 * Math.sin(t)])}, () => screw(g, n)); }
  const c = FOOT.wall + COLLAR.high, ball = 19;
  at(g, OUT, 0, 0, () => {
    // Collar's shoulder, cone, socket, stem, and the ball in one line.
    const k = n.small ? 7 : 3, round = range(-1, 1, k).slice(1).map(v => { const t = v * Math.PI / 2; return [Math.max(.2, ball * Math.cos(t)), ball * Math.sin(t)]; }).filter(([a, h]) => h > -15);
    spin(g, n.small ? [[52, c], [51, c + 2], [17, c + 14], [15, c + 14.4], [15, c + 25], [10.5, c + 26.5], [10.5, -15.5], ...round] : [[52, c], [13, c + 14], [10.5, -15], ...round], n.small ? n.body : 8);
  });
}
// Turned about x, from the wall outward, the outside seen.
function face(g, line, k) {
  g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0]}, () => spin(g, line, k));
}

function collar(g, n) {
  const {r, high} = COLLAR; g.mat(CAST);
  spin(g, n.small ? [[JAR.r - 2, 3], [JAR.r + .6, 0], [r - 1.5, 0], [r, 1.5], [r, high - 1.5], [r - 1.5, high], [44, high]] : [[JAR.r - 4, .5], [r, 0], [r, high], [44, high]], n.body);
  if (!n.small) return;
  // Within: the roof of the fitting, and the holder of the lamp.
  spin(g, [[13, 9], [JAR.r - 2, 9]], n.jar);
  spin(g, [[11.2, -BULB.neck], [14.2, -BULB.neck], [14.6, -2.5], [14.6, 9]], n.small);
}

// The outline of the glass, from the foot upward.
const well = (r, deep, round, k) => [...range(0, 1, k).map(v => { const t = v * Math.PI / 2; return [Math.max(.2, r * Math.sin(t)), -deep + round * (1 - Math.cos(t))]; }), [r, -deep * .42], [r, 3]];
function jar(g, n) {
  const {r, wall, deep, round} = JAR; g.mat(GLASS); g.turn(mm(well(r, deep, round, n.arc)), n.jar);
  if (n.two) g.turn(mm(well(r - wall, deep - wall * 1.4, round - wall * .4, n.arc)).reverse(), n.jar);
}

// Two bars bent to a U, the one across the front passing under the other, and a
// ring outside them.
function cage(g, n) {
  const {r, wire, deep, round, ring, ringAt} = CAGE; g.mat(WIRE);
  for (const [a, low] of [[TAU / 4, 0], [0, wire * .9]]) {
    const arc = range(-1, 1, n.bend * 2).map(v => { const t = v * Math.PI / 2; return [r * Math.sin(t), -(deep + low - round) - round * Math.cos(t)]; });
    const line = [[-r, 2], ...(n.small ? [[-r, -ringAt]] : []), ...arc, ...(n.small ? [[r, -ringAt]] : []), [r, 2]];
    g.tube(line.map(([u, z]) => mm([u * Math.cos(a), u * Math.sin(a), z])), mm(wire / 2), n.wire);
  }
  const rows = range(0, TAU, n.ring).map(t => Array.from({length: n.wire}, (_, j) => { const q = j / n.wire * TAU, b = ring + wire / 2 * Math.cos(q); return mm([b * Math.cos(t), b * Math.sin(t), -ringAt + wire / 2 * Math.sin(q)]); }));
  g.loft(rows, {closeU: true, flip: true});
}

// A clear bulb with its tip, and the wire in it. Tantalum: one long wire laced
// up and down between 11 hooks above and 12 below, on a glass rod. The real
// wire is .05 mm; it is drawn as thick as it looks when it glows.
function bulb(g, n, kind) {
  const {neck, mid, end} = BULB;
  if (!n.small) { g.mat(LIT); g.turn(mm([[.2, -mid - 16], [15, -mid - 11], [15, -mid + 11], [.2, -mid + 16]]), n.bulb); return; }
  const w = n.hooks ? .6 : 1.1;
  if (kind === 'carbon') {
    g.mat(LIT); g.tube(range(0, 1, n.hooks ? 40 : 20).map(v => { const s = v * 2 - 1, t = Math.min(1, Math.max(0, (v - .3) / .4)) * TAU; return v < .3 || v > .7 ? mm([Math.sign(s) * (4 + 4 * (1 - Math.abs(Math.abs(s) - .4) / .6)), Math.sign(s) * 1.2, -neck - 14 - 46 * (1 - (Math.abs(s) - .4) / .6)]) : mm([-8 * Math.cos(t), -1.2 + 2.4 * t / TAU, -mid - 2 - 8 * Math.sin(t)]); }), mm(w), n.thread);
  } else {
    const H = 14, R = 15, up = 11, down = 12, hook = (i, m, z) => { const t = i / m * TAU; return [R * Math.cos(t), R * Math.sin(t), z]; };
    const line = []; for (let i = 0; i < down; i++) { line.push(hook(i, down, -mid - H)); if (i < up) line.push(hook(i + .55, down, -mid + H)); }
    g.mat(LIT); for (let i = 1; i < line.length; i++) g.tube(mm([line[i - 1], line[i]]), mm(w), n.thread);
    if (n.hooks) {
      g.mat('store/steel-turned');
      for (const [m, z, k] of [[up, -mid + H, -1], [down, -mid - H, 1]]) for (let i = 0; i < m; i++) { const [x, y] = hook(i + (k < 0 ? .55 * up / down : 0), m, z); g.tube(mm([[x * .12, y * .12, z + k * 5], [x * .5, y * .5, z + k * 3.5], [x, y, z]]), mm(.3), 3); }
      for (const z of [-mid + H - 5, -mid - H + 5]) at(g, 0, 0, z, () => g.turn(mm([[2, -1.2], [2.8, 0], [2, 1.2]]), 8));
      g.mat(GLASS); g.tube(mm([[0, 0, -neck], [0, 0, -mid - H + 3]]), mm(1.6), 6);
    }
  }
  g.mat(GLASS);
  g.turn(mm([[.2, -end - 5], [1.6, -end - 1], [9, -end + 1.2], [19, -end + 7], [25.6, -end + 17], [27.5, -end + 29], [25.5, -end + 43], [19, -end + 62], [13, -end + 78], [11, -neck]].filter((_, i) => n.hooks || i !== 1 && i !== 3)), n.bulb);
}
