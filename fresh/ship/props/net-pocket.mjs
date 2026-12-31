// The net pocket at the bed: what the sale list of 1935 calls a "brass rail and
// string mesh wall tidy". A long ring of round brass, held flat out from the wall
// by two plates of three screws; a bag of knotted white cord hangs in it, laced
// round the ring with one long cord; over it a small hook for the watch.
// Evidence, sizes and what is inferred: crew/props/net-pocket.md.
//
// Millimetres. x out of the wall, y to the right, z up; the origin on the wall,
// midway between the two plates, at the height of their upper screws. Read from
// H1728 at 7200 pixels in the camera of the room (trades/first-b58.mjs), about one
// pixel to the millimetre; H1729 shows a second one from another side.
import {add, sub, mul, dot, cross, unit} from '../core.mjs';

const TAU = Math.PI * 2, mm = p => p.map(v => v / 1000), mix = (a, b, t) => a + (b - a) * t;
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const METAL = 'store/brass-browned~0', CORD = 'store/cord-white~0';

// Middle line of the ring: half breadth, back and front from the wall, height,
// and how square its round is (2 an ellipse).
const RING = {y: 131, back: 13.5, front: 110, z: -6, square: 2.4, r: 4.75};
const PLATE = {y: 68.5, top: 7, foot: -38, half: 20.5, thick: 2.5}, SCREWS = [[-14.7, 0], [14.7, 0], [0, -29.5]];
// The bag: half breadth and depth of its mouth, half length of the seam below,
// and where that seam lies. Its corners hang lower than its middle.
const BAG = {mouth: 82, deep: 46, seam: 56, x: 57, top: -13, foot: -72, ears: 9};
const COLS = 26, ROWS = 8;
// Where the lacing crosses the front of the ring, y, read in H1728.
const LACED = [-120, -103, -74, -43, -21, 0, 13, 40, 58, 80, 105, 122];

const N = {
  near: {ring: 48, round: 12, plate: 9, thick: true, screws: 10, lace: 7, laceRound: 4},
  plain: {ring: 24, round: 5, plate: 3, lace: 2, net: [14, 3], hook: 4},
  far: {ring: 14, round: 3, plate: 1, lace: 0, net: [8, 1], hook: 0},
};

const power = (v, e) => Math.sign(v) * Math.abs(v) ** (2 / e);
// `a` goes round from the right end by the front to the left end and back.
const onRing = a => { const D = (RING.front - RING.back) / 2; return [RING.back + D + D * power(Math.sin(a), RING.square), RING.y * power(Math.cos(a), RING.square), RING.z]; };
// The rail is no closed ring: it leaves one plate, goes round and ends in the
// other. Between them only a cord is stretched, on which the back of the bag hangs.
const [FROM, TO] = (() => { const c = Math.acos((PLATE.y / RING.y) ** (RING.square / 2)); return [-c, Math.PI + c]; })();
// The bag at `s` once round (0 the right end, .25 the front) and `t` from mouth to
// seam. The meshes are of one breadth: `s` counts along the edge, not by the angle.
const EVEN = (() => { const at = i => [46 * power(Math.sin(i / 800 * TAU), 2.6), 70 * power(Math.cos(i / 800 * TAU), 2.6)], L = [0]; for (let i = 1; i <= 800; i++) { const [p, q] = [at(i - 1), at(i)]; L.push(L[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); } return L.map(l => l / L[800]); })();
const even = s => { let i = EVEN.findIndex(l => l >= s); if (i < 1) return 0; return (i - 1 + (s - EVEN[i - 1]) / (EVEN[i] - EVEN[i - 1])) / 800 * TAU; };
function onBag(s, t) {
  const a = even(s % 1), k = 1 - t, y = mix(BAG.seam, BAG.mouth, k ** 1.7) * power(Math.cos(a), 2.6), b = BAG.deep * k ** .85 + .8;
  const low = BAG.foot - BAG.ears * Math.min(1, Math.abs(y) / BAG.seam) ** 4, top = BAG.top + 5 * Math.max(0, -Math.sin(a));
  return [mix(BAG.x, 61, k) + b * power(Math.sin(a), 2.6), y + 4 * t, mix(top, low, t)];   // the foot hangs 4 to the right
}

export default {
  name: 'net-pocket', label: 'Net pocket with watch hook',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912) at 7200 pixels; H1729 and H1726, two more of the same pattern; 1935 sale list of Olympic, lot 974: "brass rail and string mesh wall tidies"', status: 'photograph',
  note: 'Ring, plates, screws, outline of the bag, mesh and lacing are measured from the photograph. Inferred: the metal, from its tone; the kind of knot; the back of the bag.',
  mount: 'wall', up: 1.037, budget: 600, wear: 0, material: METAL,
  // `swing`: degrees by which the watch hook has turned on its one screw. In H1728 62, in H1729 none.
  options: {form: 'plain', swing: 0},
  forms: {near: {with: {form: 'near'}, at: 1.1, budget: 10000}, far: {with: {form: 'far'}, at: 4.5}},
  look: mm([50, 0, -20]),
  // Not a fit of its own: twelve points of the object as the camera of the room
  // sees them, so that the bench stands where the photographer stood.
  photos: [
    {file: 'evidence/video-every-picture/sources/st0221__commons.jpg', crop: [2840, 2640, 3180, 2960], note: 'Titanic, B-58, 1912', light: 'day', shift: true, points: [
      ...[[3, -83.2, 0, 2905.7, 2843.1], [3, -53.8, 0, 2934.8, 2841.3], [3, 53.8, 0, 3039.5, 2834.9], [3, 83.2, 0, 3067.7, 2833.2], [3, -68.5, -29.5, 2920.3, 2873.6], [110, 0, -6, 3036.6, 2855.3], [110, 60, -6, 3095.3, 2851.5], [110, -60, -6, 2977.0, 2859.1], [61.5, 131, -6, 3140.5, 2842.4], [61.5, -131, -6, 2883.6, 2858.5], [57, 60, -80, 3070.4, 2924.5], [57, -50, -80, 2962.7, 2932.3]].map(([x, y, z, u, v]) => [...mm([x, y, z]), u, v])]},
    {file: 'evidence/video-every-picture/sources/st0229__commons.jpg', crop: [540, 2860, 1040, 3400], note: 'Titanic, H1729, another suite', light: 'day'},
    {file: 'evidence/video-every-picture/sources/st0227__commons.jpg', crop: [170, 1620, 450, 1810], note: 'Titanic, B-60, H1726', light: 'day'}],

  draw(g, p) {
    const {form, swing} = p.with, n = N[form], near = form === 'near';
    g.mat(METAL);
    g.tube(range(FROM, TO, n.ring).map(a => mm(onRing(a))), RING.r / 1000, n.round);
    if (form !== 'far') { g.mat(CORD); for (const z of near ? [-6.5, -9.2] : [-8]) g.tube([-1, 1].map(s => mm([RING.back + 1, s * PLATE.y, z])), .00125, near ? 5 : 3); g.mat(METAL); }
    for (const s of [-1, 1]) plate(g, n, s * PLATE.y);
    hook(g, n, near, swing * Math.PI / 180);
    if (near) { g.mat(CORD); net(g); lacing(g, n); return; }
    const S = p.sheet('net'), [cols, rows] = n.net;
    g.mat(S.mat);
    const grid = range(0, 1, rows).map(t => range(0, 1, cols).map(s => mm(onBag(s, t)))), W = S.w, H = S.h;
    const uv = (i, j) => { const u = j / cols * 2; return S.uv((u <= 1 ? u : 2 - u) * (W - 1) + .5, H - .5 - i / rows * (H - 1)); };
    // The outside, and the inside that is seen from above through the mouth.
    g.loft(grid, {uv, flip: true}); g.loft(grid, {uv});
    if (n.lace) { g.mat(CORD); bands(g, n); }
  },
};

// A shield: straight above with rounded corners, drawn in to a round foot. A
// neck on its face takes the end of the rail.
function plate(g, n, c) {
  const {top, foot, half, thick} = PLATE, L = [];
  if (n.plate === 1) L.push([half, top], [-half, top], [-7, foot], [7, foot]);
  else {
    const m = n.plate, arc = (y, z, r, a, b, k) => range(a, b, k).forEach(q => L.push([y + r * Math.cos(q), z + r * Math.sin(q)]));
    if (m < 5) L.push([half, 0], [half - 5, top], [5 - half, top], [-half, 0], [-7, foot + 5], [0, foot], [7, foot + 5]);
    else { arc(half - 6.5, top - 6.5, 6.5, -.5, Math.PI / 2, m - 3); arc(6.5 - half, top - 6.5, 6.5, Math.PI / 2, Math.PI + .5, m - 3); arc(0, foot + 8.5, 8.5, Math.PI + .5, TAU - .5, m); }
  }
  const at = (x, k) => L.map(([y, z]) => mm([x, c + y * k, (z + 12) * k - 12]));
  const rows = n.thick ? [at(-1.5, 1), at(thick - .7, 1), at(thick, .965)] : [at(-1.5, 1), at(thick, 1)];
  if (n.plate > 1) g.loft(rows, {closeU: true, creaseRow: n.thick ? [1] : []});
  const o = g.vertex(mm([thick, c, -12]), [1, 0, 0], [c / 1000, 0]), ring = rows.at(-1).map(q => g.vertex(q, [1, 0, 0], [q[1], q[2]]));
  ring.forEach((v, i) => g.tri(o, v, ring[(i + 1) % ring.length]));
  if (!n.screws) return;
  // A round boss, in which the end of the rail is let in from the side.
  g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: mm([thick - .5, c, RING.z])}, () => g.turn([[8, 0], [7.2, 3], [6.6, 6], [6.6, 14.5], [5.6, 16.4], [.05, 17.2]].map(mm), 16));
  SCREWS.forEach(([y, z], i) => screw(g, [thick, c + y, z], 3.9, [.3, 1.2, 1.55, .05, .9, 1.5][i + (c > 0 ? 3 : 0)], n.screws));
}

// Round-headed, its slot let into the dome as a dark trench.
function screw(g, [x, y, z], R, turn, k) {
  const frame = {X: [0, Math.cos(turn), Math.sin(turn)], Y: [0, -Math.sin(turn), Math.cos(turn)], Z: [1, 0, 0], o: mm([x, y, z])};
  g.at(frame, () => {
    const H = 2.1, w = .45;
    for (const s of [0, Math.PI]) {
      const c = Math.cos(s), d = Math.sin(s), rows = range(0, 1, 3).map(v => { const b = w + (R - w) * (1 - v) ** 1.3; return range(-1, 1, k / 2).map(u => { const a = u * Math.sqrt(Math.max(0, R * R - b * b)), h = H * Math.sqrt(Math.max(0, 1 - (a * a + b * b) / (R * R))); return mm([a * c - b * d, a * d + b * c, h]); }); });
      g.loft(rows, {flip: true});
    }
    g.quad(mm([-R * .85, -w, 1.0]), mm([R * 1.7, 0, 0]), mm([0, 2 * w, 0]));
  });
}

// The hook for the watch: a strip with one screw, from whose foot a round hook
// comes forward and turns up to a small ball. It hangs from its screw.
const HOOK = {y: 7.2, z: 150.3, wide: 6.3, up: 5.5, down: 31, thick: 2};
function hook(g, n, near, swing) {
  if (!n.hook && !near) return;
  const s = Math.sin(swing), c = Math.cos(swing);
  g.at({X: [1, 0, 0], Y: [0, c, -s], Z: [0, s, c], o: mm([0, HOOK.y, HOOK.z])}, () => {
    const {wide, up, down, thick} = HOOK, L = near ? [...range(0, Math.PI, 6).map(a => [wide * Math.cos(a), up - wide + wide * Math.sin(a) + 1]), ...range(Math.PI, TAU, 6).map(a => [wide * Math.cos(a), wide - down + wide * Math.sin(a)])] : [[wide, up], [-wide, up], [-wide, -down], [wide, -down]];
    const at = (x, d) => L.map(([y, z]) => mm([x, y * (1 - d), z]));
    if (near) g.loft([at(-1.5, 0), at(thick - .6, 0), at(thick, .1)], {closeU: true, creaseRow: [1]});
    const o = g.vertex(mm([thick, 0, -10]), [1, 0, 0], [0, 0]), ring = at(thick, near ? .1 : 0).map(q => g.vertex(q, [1, 0, 0], [q[1], q[2]]));
    ring.forEach((v, i) => g.tri(o, v, ring[(i + 1) % ring.length]));
    const way = [[1, 0, -25], [5, 0, -30], [10.5, 0, -32.5], [16.5, 0, -31.5], [20, 0, -27.5], [20.6, 0, -23.5]];
    if (near) {
      g.tube(way.map(mm), .0017, 8);
      g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: mm([20.6, 0, -22])}, () => g.turn(range(-1.3, 1.57, 6).map(a => mm([Math.max(.01, 3 * Math.cos(a)), 3 * Math.sin(a)])), 10));
      screw(g, [thick, 0, 0], 3.6, .7, 10);
    } else g.tube([way[0], way[2], [20.6, 0, -20]].map(mm), .0022, 3);
  });
}

// Every cord of the net from knot to knot. Its loops at the mouth hang on the lacing.
function net(g) {
  const at = (i, j) => mm(onBag(((i % (2 * COLS)) + 2 * COLS) % (2 * COLS) / (2 * COLS), j / ROWS));
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < 2 * COLS; i++) if ((i + j) % 2 === 0) for (const d of [-1, 1]) g.tube([at(i, j), at(i + d, j + 1)], .00195, 4);
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i < 2 * COLS; i++) if ((i + j) % 2 === 0) knot(g, at(i, j), .0031);
  // One cord through the loops of the mouth, tied to the rail at both ends.
  const rim = range(0, 1, 32).map(s => mm(onBag(s, 0))); g.tube(rim, .0014, 4);
  for (const s of [-1, 1]) for (const [x, X] of [[36, 32], [84, 88]]) g.tube([[x, s * (BAG.mouth - 2), BAG.top], [X, s * 122, RING.z - RING.r - 1]].map(mm), .0013, 4);
  // The foot is closed by a row of small round loops from knot to knot (H1728).
  for (let i = ROWS % 2; i < COLS - 1; i += 2) { const p = onBag(i / (2 * COLS), 1), q = onBag((i + 2) / (2 * COLS), 1); g.tube([p, add(mix3(p, q, .28), [0, 0, -2.6]), add(mix3(p, q, .72), [0, 0, -2.6]), q].map(mm), .0018, 4); }
}
const mix3 = (p, q, t) => p.map((v, k) => mix(v, q[k], t));
function knot(g, c, r) {
  const v = [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(d => g.vertex(add(c, mul(d, r)), d, [d[0] * r, d[2] * r]));
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; g.tri(v[4], v[i], v[k]); g.tri(v[5], v[k], v[i]); }
}

// The lacing. Its turns by the angle `a` of the ring: over the front as read, the
// ends and the back at like spaces (H1729: close at the right end, wide behind).
const TURNS = (() => {
  const front = [...LACED].reverse().map(y => { const c = Math.abs(y / RING.y) ** (RING.square / 2) * Math.sign(y); return Math.acos(c); });
  const back = range(.15, TO - Math.PI - .12, 4).map(a => Math.PI + a), right = range(FROM + .12, -.12, 4);
  return [...right, .10, ...front, Math.PI - .04, ...back];
})();
const LEAN = .5;
const around = (a, q, r) => { const c = onRing(a), t = unit(sub(onRing(a + .01), onRing(a - .01))), out = unit(cross(t, [0, 0, 1])); const k = dot(out, [c[0] - (RING.back + RING.front) / 2, c[1], 0]) < 0 ? -1 : 1; return add(c, add(mul(out, k * r * Math.sin(q)), [0, 0, -r * Math.cos(q)])); };

// Once round the bar for each turn: from under it, up over its outer side, down
// inside, and then along to the next. Below it takes up the loops of the net.
function lacing(g, n) {
  const line = [];
  TURNS.forEach((a, i) => {
    const b = TURNS[i + 1] ?? TO - .03;
    // Going up over the front it leans to the right, back towards the turn before
    // (H1728: about 5 mm over the breadth of the bar); below it goes on to the next.
    for (const q of range(0, 1, n.lace).slice(0, -1)) line.push(around(mix(a, b, LEAN * (.25 - q)), mix(.35, TAU - .35, q), RING.r + 1.2));
    line.push(around(mix(a, b, .05), 0, RING.r + 1.6), add(around(mix(a, b, .75), 0, RING.r + 2.4), [0, 0, -.8]));
  });
  g.tube(line.map(mm), .00125, n.laceRound, {caps: true});
}
function bands(g, n) {
  TURNS.forEach((a, i) => {
    const b = TURNS[i + 1] ?? TO - .03, w = 1.4;   // millimetres, as `c` before it is turned to metres
    const rows = range(0, 1, n.lace).map(t => { const q = mix(.5, 3.6, t), e = mix(a, b, LEAN * (.25 - q / TAU)), c = around(e, q, RING.r + (t === .5 ? 2.2 : 1)), l = mul(unit(sub(onRing(a + .01), onRing(a - .01))), w); return [mm(sub(c, l)), mm(add(c, l))]; });
    g.loft(rows, {both: false});
  });
}
