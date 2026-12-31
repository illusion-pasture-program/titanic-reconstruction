// The side chair of B-58: dark polished wood with every edge bevelled, a raked
// and hardly bent back, five ribs through an eight-sided boss, a stuffed seat in
// the trellis silk of the chaise longue. See crew/props/chair-side-b58.md.
//
// Metres. MEASURED in H1728 (7200 pixels) on the chair at the foot of the bed,
// with the room's own camera. Both halves of the chair are seen, and taken as
// mirror images they give the depth: 15 pairs of points miss by 2 pixels, 1.6 mm.
// "Inferred" where it says so.
//
// No inlay. The light lines of the far chair are its bevels, which mirror the
// white walls: on its legs, in shade, they are gone, and the near chair, larger
// and in the light of the table, has none, while the table beside it shows its
// own inlay plainly.
import {addMaterial, add, sub, mul, dot, cross, unit, len} from '../core.mjs';
import {WOOD, Z, stick, splat, seat, frame, gimp, under, patch, through, along, outward} from './_chair-b58.mjs';

const PI = Math.PI, BEVEL = .0031;

// --- the back ------------------------------------------------------------------
// Front outer edge of the stile at the chair's right, by height: [z, [x, y]], and how it is turned in.
const STILE = through([[-.1740, .1867, 0], [-.1505, .1812, .11], [-.1337, .1790, .24], [-.1262, .1781, .34], [-.1280, .1779, .42], [-.1393, .1796, .50], [-.1578, .1838, .60], [-.1836, .1895, .75], [-.2167, .1944, .902]], 5).map(([x, y, z]) => [z, [x, y]]);
const PHI = .20, ACROSS = [Math.sin(PHI), Math.cos(PHI), 0], FRONT = [Math.cos(PHI), -Math.sin(PHI), 0];
const WIDTH = [[0, .0222], [.12, .0235], [.24, .0270], [.34, .0285], [.42, .0285], [.50, .0272], [.75, .0262], [.902, .0262]], DEPTH = [[0, .0225], [.12, .0255], [.24, .0290], [.36, .0320], [.44, .0310], [.55, .0225], [.75, .0205], [.902, .0205]];
const SAG = .0170;
// Front of the back, u metres from its middle: an arc in plan between the stiles, `out` before it.
const arc = (u, z, out = 0) => { const [x, y] = along(STILE, z), t = u / y; return [x - SAG * (1 - t * t) + out, u + out * -2 * SAG * t / y, z]; };
const arcOut = (u, z) => unit([1, -2 * SAG * u / along(STILE, z)[1] ** 2, 0]);
const inside = z => along(STILE, z)[1] - along(WIDTH, z) * .85;      // where a rail goes into the stile

// --- the seat, seen from above ----------------------------------------------------
// From the middle of the front round by the right to the middle of the back: foot of the gimp.
const HALF = [[.2125, 0], [.2125, .06], [.2120, .12], [.2115, .175], [.2110, .2130], [.2085, .2205], [.2020, .2228], [.1690, .2214], [.1380, .2185], [.1074, .2147], [.0750, .2113], [.0435, .2078], [.0100, .2042], [-.0231, .2005], [-.0600, .1955], [-.0974, .1893], [-.1158, .1854], [-.1250, .1800], [-.1340, .1580], [-.1470, .1180], [-.1560, .0780], [-.1610, .0390], [-.1625, 0]];
const ring = far => { const H = far ? HALF.filter((_, i) => [0, 3, 4, 6, 9, 13, 16, 17, 19, 22].includes(i)) : HALF; return [...H, ...H.slice(1, -1).reverse().map(([x, y]) => [x, -y])]; };
const RAIL = [.3620, .4020];                              // show wood; the gimp covers the joint
// Side of the stuffing, [outward, height]: an upright border, a brow, the top.
const SIDE = [[-.0030, .4010], [.0002, .4130], [.0017, .4270], [.0016, .4430], [-.0010, .4545], [-.0060, .4635], [-.0125, .4688]];
// Height of the top, from the middles of 31 diamonds of the cloth, within 2.4 pixels.
// Towards the sides it sinks a little more, and round the edge it rolls over in 37 mm: its outline against the door.
const rim = (x, y) => Math.min(...HALF.slice(1).map(([bx, by], i) => { const [ax, ay] = HALF[i], v = Math.abs(y), dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, v - ay - t * dy); }));
const top = (x, y) => { const t = Math.min(1, Math.max(0, (Math.abs(y) / (.2042 + .09 * Math.min(x, .19)) - .74) / .26)); return -.0150 * Math.max(0, 1 - rim(x, y) / .037) ** 2 + .4856 + .0635 * x - .142 * x * x - .181 * y * y - 3.12 * y ** 4 - 8.5 * x ** 4 - .0065 * t * t; };
// The cloth as it is nailed: 107 mm across and 70.4 along, by those diamonds, where it was woven 102.6 x 75.4.
// Pulled 4% wider and as much shorter; the drawing goes with it.
const PULL = [107.0 / 102.6, 70.4 / 75.4];

export default {
  name: 'chair-side-b58', label: 'Side chair in the French style of Louis XVI',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912), two of them; H1603 (Olympic), its fellow', status: 'photograph',
  note: 'Outline, rake, ribs, boss, legs, seat and the lie of the cloth are measured from the photograph. Inferred: mahogany (only its tone is seen), the old gold of the silk, back and underside. Its light lines are bevels, not inlay.',
  mount: 'floor', budget: 9000, wear: 1, material: WOOD,
  options: {form: 'plain'},
  forms: {far: {with: {form: 'far'}, at: 8}},
  look: [0, 0, .5],
  photos: [
    {file: 'harland-wolff/H1728.jpg', crop: [150, 520, 345, 830], note: 'B-58, 1912', light: 'day', shift: true, points: [
      [.2137, .2125, 0, 262.7, 815.7], [.2137, -.2125, 0, 166.3, 799], [.2110, .2217, .3507, 265.3, 717.2], [.2110, -.2217, .3507, 164.8, 703.5], [.2110, .2217, .4012, 265.3, 702.8], [.2110, -.2217, .4012, 164.8, 690.2],
      [-.2167, .1944, .8943, 332.6, 542.8], [-.2167, -.1944, .8943, 252.2, 536.8], [-.1740, .1867, 0, 324.8, 764.5], [-.1740, -.1867, 0, 247.3, 754.2], [-.1537, .1568, .5545, 315.5, 628.7], [-.1537, -.1568, .5545, 250, 623]]},
    {file: 'harland-wolff/H1728.jpg', crop: [920, 660, 1200, 908], note: 'The near one', light: 'day'},
    {file: 'harland-wolff/H1603.jpg', crop: [590, 500, 770, 730], note: 'Its fellow, Olympic', light: 'day'}],
  as: ['first/chair'], // both places belong in first-b58.mjs: see the page

  draw(g, p) {
    const far = p.with.form === 'far', R = ring(far), s = p.sheet('cloth'), silk = s.mat + '~silk';
    addMaterial(silk, {...s.material, silk: true});           // all of a sheet is silk or none of it
    const cloth = {...s, mat: silk, w: s.w * PULL[0], h: s.h * PULL[1], uv: (u, v) => s.uv(u / PULL[0], v / PULL[1])};
    back(g, far); stuffing(g, R, cloth, p.sheet('gimp'), far);
    for (const m of [1, -1]) { stile(g, m, far); frontLeg(g, m, far); }
    const o = outward(R), inner = R.map((q, i) => [q[0] - o[i][0] * .024, q[1] - o[i][1] * .024]);
    if (far) { g.mat('store/sacking'); const n = [0, 0, -1], v = inner.map(q => g.vertex([...q, .385], n, q)), c = g.vertex([0, 0, .383], n, [0, 0]); v.forEach((a, i) => face3(g, c, a, v[(i + 1) % v.length], n)); return; }
    under(g, {ring: inner, z: .388, x: [-.135, .187], y: [-.190, .190], blocks: [1, -1].flatMap(k => [{p: [.187, k * .198], sx: -1, sy: -k, lo: .366, hi: .386}, {p: [-.105, k * .163], sx: 1, sy: -k, lo: .366, hi: .386}])});
  },
};

// A triangle that looks along n.
function face3(g, a, b, c, n) { const P = i => g.pos.slice(i * 3, i * 3 + 3), d = dot(cross(sub(P(b), P(a)), sub(P(c), P(a))), n); d > 0 ? g.tri(a, b, c) : g.tri(a, c, b); }

function stile(g, m, far) {
  const flip = v => [v[0], v[1] * m, v[2]], c = far ? .002 : BEVEL;
  const at = (z, wide = 0) => { const w = along(WIDTH, z) + wide, [x, y] = along(STILE, z), a = flip(ACROSS); return {p: add(flip([x, y, z]), mul(a, wide - w / 2)), a, b: flip(FRONT), w, d: along(DEPTH, z)}; };
  const legs = far ? [0, .12, .24, .40] : [0, .04, .085, .13, .18, .235, .29, .345, .40], up = far ? [.40, .50, .823] : [.40, .435, .47, .505, .56, .64, .73, .823];
  stick(g, [...legs, ...up.slice(1)].map(z => at(z)), {ends: 's', c});
  // The head is a little wider on its outer side; the step is seen on both stiles.
  stick(g, (far ? [.821, .8965] : [.821, .8235, .86, .8940, .8965]).map((z, i, a) => { const q = at(z, i && !far ? .0032 : .0024); return !far && (i === 0 || i === a.length - 1) ? {...q, p: add(q.p, mul(q.b, -.0012)), w: q.w - .0014, d: q.d - .0022} : q; }), {ends: 'se', c});
}

// A board bent with the back: at each u from lo(u) to hi(u), `out` before the
// arc, d deep. Front, back, both edges and the two ends.
// `above` and `below`: its front bevels.
function board(g, us, lo, hi, out, d, {above = 0, below = 0} = {}) {
  g.mat(WOOD); const F = arc, N = us.length, n = us.map(u => arcOut(u, .7)), r = n.map(v => mul(v, -1)), uv = (u, z) => [z, u + .1];
  for (let k = 0; k < N - 1; k++) {
    const [a, b] = [us[k], us[k + 1]], [la, lb, ha, hb] = [lo(a), lo(b), hi(a), hi(b)], ends = [uv(a, la), uv(b, lb), uv(b, hb), uv(a, ha)];
    patch(g, [F(a, la + below, out), F(b, lb + below, out), F(b, hb - above, out), F(a, ha - above, out)], [n[k], n[k + 1], n[k + 1], n[k]], ends);
    patch(g, [F(a, la, out - d), F(b, lb, out - d), F(b, hb, out - d), F(a, ha, out - d)], [r[k], r[k + 1], r[k + 1], r[k]], ends);
    for (const [e, za, zb, c] of [[1, ha, hb, above], [-1, la, lb, below]]) {
      const t = unit([0, b - a, zb - za]), m = mul([0, -t[2], t[1]], e);
      patch(g, [F(a, za, out - c), F(b, zb, out - c), F(b, zb, out - d), F(a, za, out - d)], [m, m, m, m], [[0, a], [0, b], [d, b], [d, a]]);
      if (c) { const h = unit(add(m, n[k])); patch(g, [F(a, za - e * c, out), F(b, zb - e * c, out), F(b, zb, out - c), F(a, za, out - c)], [h, h, h, h], [[0, a], [0, b], [c, b], [c, a]]); }
    }
  }
  for (const [u, e] of [[us[0], -1], [us[N - 1], 1]]) { const m = [0, e, 0], l = lo(u), h = hi(u); if (h - l > .0005) patch(g, [F(u, l, out), F(u, h, out), F(u, h, out - d), F(u, l, out - d)], [m, m, m, m], [[l, 0], [h, 0], [h, d], [l, d]]); }
}
const span = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

// The splat is a thin board set back between the rails; its ribs stand 21.2 mm apart below and 22.4 above.
const PITCH = .0224, FAN = 21.2 / 22.4, RIB = .0073, SLOT = [.5770, .8445], PLINTH = .0522, BACK = -.0080, THIN = .0082;
function back(g, far) {
  const c = far ? {} : {above: .0018, below: .0030}, k = far ? 2 : 1;
  // Crest: a rail between the heads, and in its middle a raised tablet with square ends.
  const e = inside(.88), foot = u => .8630 - .0050 * (u / .19) ** 2;
  board(g, span(-e, e, 12 / k), foot, u => .8975 - .0040 * (u / .19) ** 2, 0, .0155, c);
  board(g, span(-.0893, .0893, 8 / k), u => foot(u) - .0004, u => .9022 - .0040 * (u / .19) ** 2, .0010, .0175, c);
  // Lower rail: its middle rises and sinks a little by a small ogee.
  const i = inside(.545), rise = u => { const t = Math.min(1, Math.max(0, (.0665 - Math.abs(u)) / .0110)); return t * t * (3 - 2 * t); };
  const us = far ? [-i, -.0665, -.0555, 0, .0555, .0665, i] : [-i, -.11, ...span(-.0670, -.0550, 4), -.028, 0, .028, ...span(.0550, .0670, 4), .11, i];
  board(g, us, u => .5345 - .0012 * rise(u), u => .5540 + .0040 * rise(u), .0004, .0150, c);
  // Plinths of the splat. Above, the slots end in round heads; the outer ribs meet both plinths in a hollow.
  const half = 2 * PITCH + RIB / 2, r = (PITCH - RIB) / 2, hollow = (u, z, s, h) => z + s * h * (1 - Math.sqrt(Math.max(0, 1 - ((PLINTH - Math.abs(u)) / (PLINTH - half)) ** 2)));
  const arch = u => { const a = Math.abs(u); if (a > half) return hollow(u, SLOT[1] - r, -1, -.0100) ; const q = Math.abs(((a / PITCH) % 1) - .5) * PITCH; return a < 2 * PITCH && q < r ? SLOT[1] - r + Math.sqrt(r * r - q * q) : SLOT[1] - r; };
  const slots = far ? [] : [-1.5, -.5, .5, 1.5].flatMap(s => span(-1, 1, 8).map(t => s * PITCH + r * Math.sin(t * PI / 2) * .9999)), ends = far ? [half] : [half, half + (PLINTH - half) * .35, half + (PLINTH - half) * .75, PLINTH - .0001];
  const all = [...ends.map(u => -u), -half + RIB, ...slots, half - RIB, ...ends, ...(far ? [-PLINTH, PLINTH] : [-PLINTH, PLINTH])].sort((a, b) => a - b).filter((u, j, a) => !j || u - a[j - 1] > 1e-6);
  const upper = u => far ? SLOT[1] : Math.abs(u) > PLINTH - .00005 ? SLOT[1] - r + .0100 : arch(u);
  board(g, all, upper, () => .8640, BACK, THIN);
  const h0 = 2 * PITCH * FAN + RIB / 2, low = far ? [-PLINTH, PLINTH] : [h0, h0 + (PLINTH - h0) * .3, h0 + (PLINTH - h0) * .65, PLINTH].flatMap(u => [u, -u]).concat(0).sort((a, b) => a - b);
  board(g, low, () => .5560, u => { const a = Math.abs(u); return far || a <= h0 + 1e-9 ? SLOT[0] : SLOT[0] - .0065 * Math.sin((a - h0) / (PLINTH - h0) * PI / 2); }, BACK, THIN);
  const on = (u, z) => arc(u, z, BACK - .0004);
  splat(g, {foot: u => on(u * FAN, SLOT[0] - .001), head: u => on(u, SLOT[1] - r - .001 + (far ? r : 0)), out: u => arcOut(u, .7), pitch: PITCH, rib: RIB, deep: THIN - .0008, at: .5120, boss: .0880, thick: .0112, proud: .0019});
}

function frontLeg(g, m, far) {
  // [height, outer edge from the front's plane, outer edge at the side, width]: a square taper, both outer faces nearly upright.
  const s = (z, x, y, w) => ({p: [x, m * (y - w / 2), z], a: [0, 1, 0], b: [1, 0, 0], w, d: w}), c = far ? .002 : BEVEL;
  stick(g, [s(0, .2135, .2140, .0222), s(.17, .2122, .2178, .0290), s(.3400, .2110, .2218, .0362), ...(far ? [] : [s(.3425, .2100, .2208, .0342)])], {ends: far ? 's' : 'se', c});
  // A notch is cut round it under the block: white wall shows in it on the far leg.
  if (!far) stick(g, [s(.3415, .2076, .2184, .0294), s(.3535, .2076, .2184, .0294)], {c: .001});
  stick(g, [...(far ? [] : [s(.3485, .2108, .2212, .0366)]), s(.3510, .2120, .2224, .0388), s(.4030, .2120, .2224, .0388)], {ends: 's', c});
}

function stuffing(g, R, cloth, tape, far) {
  const [lo, hi] = RAIL, b = .0022, O = outward(R), wood = R.map((q, i) => [q[0] - O[i][0] * .0016, q[1] - O[i][1] * .0016]);
  frame(g, {ring: wood, sec: far ? [[0, lo], [0, hi], [-.024, hi], [-.024, lo]] : [[-b, lo], [0, lo + b], [0, hi], [-.006, hi], [-.024, hi], [-.024, lo]]});
  // The middle of the first diamond lies .2176 before the middle of the seat, .1507 to the left, on the cloth.
  const side = far ? SIDE.filter((_, i) => i !== 1 && i !== 3 && i !== 5) : SIDE, end = SIDE.at(-1)[1];
  const made = seat(g, cloth, {ring: R, side, crown: 0, phase: [.2176 - .0352, -.1507], mid: [.02, 0], rise: (x, y) => top(x, y) - end, steps: far ? [.6] : [.945, .88, .76, .58, .38, .19]});
  if (far) return;
  const line = [...R, R[0]].map(([x, y], i) => { const o = made.out[i % R.length]; return {p: [x - o[0] * .0004, y - o[1] * .0004, .4072], n: [o[0], o[1], .06], up: Z}; });
  gimp(g, tape, line, {high: .0115, rise: .0018});
  // A pale cord covers the seam up both front corners, from the gimp to the brow.
  for (const m of [1, -1]) {
    // It lies on the corner of the stuffing itself (point 4 of HALF) and sinks into the brow.
    const at = m > 0 ? 4 : R.length - 4, r = .0031, sides = 7, way = through(made.rows.slice(1, 7).map((row, k) => { const o = made.out[at], e = [.0010, .0010, .0009, .0006, -.0002, -.0026][k]; return [row[at][0] + o[0] * e - .0005, row[at][1] + o[1] * e + m * .0018, row[at][2]]; }), 2); let run = 0;
    const rows = way.map((q, i) => { if (i) run += len(sub(q, way[i - 1])) * 1000; const t = unit(sub(way[Math.min(way.length - 1, i + 1)], way[Math.max(0, i - 1)])), a = unit(cross(t, [1, 0, 0])), b2 = cross(t, a), k = i === way.length - 1 ? .35 : 1; return Array.from({length: sides + 1}, (_, j) => { const w = j / sides * 2 * PI, n = add(mul(a, Math.cos(w)), mul(b2, Math.sin(w))); return {p: add(q, mul(n, r * k)), n, t: tape.uv(run, .3 + 1.6 * Math.abs(2 * j / sides - 1))}; }); });
    g.mat(tape.mat); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < sides; j++) { const q = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]; patch(g, q.map(v => v.p), q.map(v => v.n), q.map(v => v.t)); }
  }
}
