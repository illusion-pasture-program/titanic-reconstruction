// The coat hook in the arched panel of B-58: one casting. An oval plate with
// four screws, a round rib up its middle, a tall arm for the hat that leaves the
// rib forward and rises to a swollen end, and two arms for coats that part below
// and come up again to a ball each. Evidence, sizes and what is inferred:
// crew/props/hook-triple-dark.md.
//
// Millimetres. x out of the wall, y to the right, z up; the origin on the wall
// behind the middle of the plate. Read from H1728 at 7200 pixels in the camera
// of the room (trades/first-b58.mjs), 1.5 pixels to the millimetre.
import {place, add, sub, mul, dot, cross, unit} from '../core.mjs';

const TAU = Math.PI * 2, mm = p => p.map(v => v / 1000);
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const METAL = 'store/brass-browned~0';   // of four tried in the room, brass-dull had the tone of the plate; this has its lights too

const PLATE = {wide: 18, tall: 24.8, thick: 3};
const SCREWS = [[-11.6, 9.6], [11.6, 9.6], [-11.6, -9.4], [11.6, -9.4]];

// Rib and tall arm, in the middle plane: [x, z, half depth, half breadth]. The
// arm's middle line is read point by point; depth of the rib is inferred.
const TALL = [[4, -20, 4, 4.2], [5, -14, 5.6, 5.8], [5.4, 0, 5.8, 6.3], [5.6, 9, 6.2, 6.5], [7, 16.6, 7.2, 6.6], [12.4, 22.6, 6.2, 5.9], [20.2, 27.4, 5, 5], [29.2, 32.4, 4.4, 4.5], [39.3, 38, 4, 4], [48.6, 43.8, 3.6, 3.6], [58.6, 49.9, 3.3, 3.3], [67.6, 55.9, 3.3, 3.3], [74.6, 61.8, 3.4, 3.4], [80.2, 67.9, 3.6, 3.6], [84.4, 73.9, 3.9, 3.9], [87, 80, 4.3, 4.3], [87.8, 86.3, 5, 5], [87.2, 92.8, 6.2, 6.2], [86.2, 99.6, 7.4, 7.4]];
// A lower arm, seen twice in the one picture, once for each side of the hook:
// so its depth is measured too. [x, y, z, radius]; the last is the ball.
const COAT = [[5.4, 1.2, -9, 4.8], [5.9, 4.6, -19.5, 4.7], [6.8, 9.8, -29, 4.1], [9, 14.4, -38, 3.7], [14, 18.2, -43, 3.5], [21, 21.6, -44.6, 3.4], [28.6, 24.4, -43.3, 3.4], [35.8, 25.8, -39.9, 3.6], [42.4, 26.1, -35.3, 4.3], [48.8, 25.8, -30.1, 5.9]];
// In the picture the right ball stands 7 mm higher than the left: bent in the
// making or in use. Half of it each way, growing toward the tip.
const BENT = 3.4;

const N = {
  near: {round: 20, along: 2, coat: 14, plate: 48, cap: 5, screw: 14, dome: 4, slot: true},
  plain: {round: 12, along: 1, coat: 10, plate: 28, cap: 3, screw: 8, dome: 2},
  far: {round: 6, along: 0, coat: 4, plate: 12, cap: 1, screw: 0},
};

export default {
  name: 'hook-triple-dark', label: 'Hat and coat hook',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912) at 7200 pixels; 1935 sale list of Olympic, lots 665, 1052, 1342: "ormolu, brass and plated coat hooks", single, double and triple', status: 'photograph',
  note: 'Outline and sizes measured from the photograph. Inferred: the metal, from its tone; the slots of the screws.',
  mount: 'wall', up: 1.775, budget: 1500, wear: 0, material: METAL,
  options: {form: 'plain'},
  // The change from one form to the other shows as fine specks on the metal:
  // so it comes where few people put their eye.
  forms: {near: {with: {form: 'near'}, at: .5}, far: {with: {form: 'far'}, at: 4}},
  look: mm([40, 0, 25]),
  // Where the room hangs the older kind in the arch of the after wall, the plate
  // of H1728 is 25 mm lower, and 16.5 to the right, which is the room's to mend.
  as: {'first/hook': {at: mm([-2.5, 0, -25])}},
  // Not a fit of its own: these are ten points of the object as the camera of
  // the room sees them, so that the bench stands where the photographer stood.
  photos: [
    {file: 'evidence/video-every-picture/sources/st0221__commons.jpg', crop: [6000, 1770, 6200, 2070], note: 'Titanic, B-58, 1912', light: 'day', shift: true, points: [
      ...[[3, -11.6, 9.6, 6105.1, 1956.8], [3, 11.6, 9.6, 6139.2, 1954.9], [3, -11.6, -9.4, 6105.1, 1986.4], [3, 11.6, -9.4, 6139.2, 1984.7], [86.2, 0, 99.6, 6047.9, 1808.2], [58.6, 0, 49.9, 6072.8, 1889.0], [48.8, -25.8, -33.5, 6043.8, 2022.9], [48.8, 25.8, -26.7, 6119.8, 2008.7], [21, -21.6, -45, 6074.6, 2041.8], [0, 0, 24.8, 6124.8, 1932.3]].map(([x, y, z, u, v]) => [...mm([x, y, z]), u, v])]}],

  draw(g, p) {
    const n = N[p.with.form];
    g.mat(METAL);
    plate(g, n);
    const far = !n.along;
    // Rib and tall arm, the crest of the rib toward the room.
    const tall = far ? [0, 2, 4, 7, 10, 13, 15, 17, 18].map(i => TALL[i]) : finer(TALL, n.along);
    sweep(g, tall.map(([x, z, a, b]) => ({p: [x, 0, z], a, b})), [0, 1, 0], n.round, n.cap);
    for (const s of [-1, 1]) {
      const line = (far ? [1, 3, 5, 7, 9].map(i => COAT[i]) : finer(COAT, n.along)).map(([x, y, z, r], i, L) => ({p: [x, s * y, z + s * BENT * (i / (L.length - 1)) ** 1.5], a: r, b: r}));
      sweep(g, line, [0, 1, 0], n.coat, n.cap);
    }
    if (n.screw) SCREWS.forEach(([y, z], i) => g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: mm([PLATE.thick, y, z])}, () => screw(g, n, i)));
  },
};

// Points between the measured ones, on a smooth line through them.
function finer(rows, k) {
  if (k < 2) return rows;
  const at = i => rows[Math.max(0, Math.min(rows.length - 1, i))], out = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k; out.push(rows[i].map((_, c) => { const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]]; return .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3); })); }
  return [...out, rows.at(-1)];
}

// A round bar of changing thickness along a line, closed by a half ball at its
// end; its beginning lies inside the plate or the rib. `a` is half its depth in
// the plane it bends in, `b` across it.
function sweep(g, line, across, k, cap) {
  let side = across; const rows = [], n = line.length;
  const ring = (c, t, a, b) => { const u = cross(t, side); return Array.from({length: k}, (_, j) => { const q = (j + .5) / k * TAU; return mm(add(c, add(mul(side, b * Math.cos(q)), mul(u, a * Math.sin(q))))); }); };
  let t;
  line.forEach(({p, a, b}, i) => { t = unit(sub(line[Math.min(n - 1, i + 1)].p, line[Math.max(0, i - 1)].p)); side = unit(sub(side, mul(t, dot(side, t)))); rows.push(ring(p, t, a, b)); });
  const e = line.at(-1);
  for (const q of range(0, Math.PI / 2, cap + 1).slice(1)) rows.push(ring(add(e.p, mul(t, e.a * Math.sin(q))), t, e.a * Math.max(.02, Math.cos(q)), e.b * Math.max(.02, Math.cos(q))));
  g.loft(rows, {closeU: true});
}

// Three millimetres thick, its edge rounded over. It goes on 2 mm behind the
// face of the silk, so that no gap shows where a room holds it a little off.
function plate(g, n) {
  const {wide, tall, thick} = PLATE, oval = (x, d) => Array.from({length: n.plate}, (_, j) => { const q = j / n.plate * TAU; return mm([x, (wide - d) * Math.cos(q), (tall - d) * Math.sin(q)]); });
  const edge = n.slot ? [[-2, 0], [1.6, 0], [2.3, .25], [2.8, .8], [thick, 1.6]] : n.along ? [[-2, 0], [1.8, 0], [thick, 1.4]] : [[-2, 0], [thick, .8]];
  g.loft(edge.map(e => oval(...e)), {closeU: true, creaseRow: n.slot ? [] : [1]});
  // Face and, for whoever unscrews it, back.
  for (const [x, d, s] of [[thick, edge.at(-1)[1], 1], [-2, 0, -1]]) {
    if (s < 0 && !n.along) continue;
    const c = g.vertex(mm([x, 0, 0]), [s, 0, 0], [0, 0]), ring = oval(x, d).map(q => g.vertex(q, [s, 0, 0], [q[1], q[2]]));
    ring.forEach((v, j) => { const w = ring[(j + 1) % ring.length]; s > 0 ? g.tri(c, v, w) : g.tri(c, w, v); });
  }
}

// Round-headed, 8 mm across. Turned to where the driver left them.
function screw(g, n, i) {
  const R = 4, H = 2.3, dome = q => [R * Math.cos(q), H * Math.sin(q)];
  if (!n.slot) { g.turn(range(0, Math.PI / 2, n.dome).map(q => dome(q)).map(([r, z]) => mm([Math.max(r, .05), z])), n.screw); return; }
  // The slot is cut right across: two halves of a dome with a trench between.
  const w = .45, deep = 1;
  g.at(place(0, 0, 0, [.12, 1.45, 1.8, .9][i]), () => {
    for (const s of [0, 1]) g.at(place(0, 0, 0, s * Math.PI), () => {
      const rows = range(0, 1, n.dome + 2).map(v => { const y = w + (R - w) * (1 - v) ** 1.3; return range(-1, 1, n.screw / 2).map(u => { const x = u * Math.sqrt(Math.max(0, R * R - y * y)); return mm([x, y, H * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (R * R)))]); }); });
      g.loft(rows, {flip: true});
      const lip = rows.at(-1); g.loft([lip, lip.map(([x, y]) => [x, y, Math.min((H - deep) / 1000, H / 1000 * Math.sqrt(Math.max(0, 1 - (x * 1000 / R) ** 2)))])], {flip: true});
    });
    g.quad(mm([-R * .82, -w, H - deep]), mm([R * 1.64, 0, 0]), mm([0, 2 * w, 0]));
  });
}
