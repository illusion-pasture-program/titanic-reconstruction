// The double wall lamp of B-58: a square reeded stem with an urn on top and a
// leaf bud below, held off the wall by two lugs; two reeded arches spring from
// it, each with a pleated white silk shade hanging mouth down. Evidence, sizes
// and what is inferred: crew/props/lamp-bracket-double.md.
//
// Millimetres here. Sizes from the plate of H1728 at 7200 pixels, in the camera
// fitted to the room (trades/first-b58.mjs): 1.09 pixels to the millimetre at
// the stem. Heights count from 1.700 over the deck, where the room sets it.
import {place} from '../core.mjs';

const TAU = Math.PI * 2, mm = a => typeof a === 'number' ? a / 1000 : a.map(mm);
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const GILT = 'store/ormolu', BRASS = 'store/brass-lacquered', GLOW = 'store/lamp-shade', CORD = 'store/silk-plain', BULB = 'store/lamp-glass';

const AXIS = 29;                                      // axis of the stem from the wall
const OUT = 109, SIDE = 117;                          // axis of a shade from the axis of the stem: out of the wall, to the side
const STEM = {half: 14, front: 16, back: -11, foot: -95, head: 161};
// An arm rises beside the flank of the stem, not from its corner: in the plate the
// inner leg of the right arm stands 21 pixels to the right of the outer one.
const FLANK = 20.6, SPAN = Math.hypot(OUT, SIDE - FLANK), WAY = Math.atan2(SIDE - FLANK, OUT);
const CROWN = {at: 82.5, z: 164}, END = 112;          // top of the arch from the inner leg, end of the arm over the shade
const INNER = 40;                                     // where the inner leg ends, behind the shade (inferred)
const ROD = 7.3;
export const SHADE = {top: 82, clothTop: 77, clothLow: -22, rim: -33, small: 27.5, wide: 75, folds: 48, ribs: 6, turn: -3 / 360 * TAU};
const FILAMENT = 4;
// The left shade of the plate hangs askew by about two degrees, the right one hardly.
const ASKEW = {'-1': .035, 1: .010};

const N = {
  near: {turn: 28, small: 18, lobe: 4, arc: 11, bud: 4, fold: 4, rows: 2, ring: 36, beads: 12, rope: 4, petals: true, bulb: 14, stem: 3, spans: 3},
  plain: {turn: 16, small: 10, lobe: 2, arc: 7, bud: 2, fold: 2, rows: 1, ring: 22, beads: 0, rope: 3, bulb: 8, stem: 2, spans: 2},
  far: {turn: 8, small: 6, lobe: 0, arc: 4, bud: 1, fold: 2, rows: 1, ring: 24, beads: 0, rope: 0, bulb: 0, stem: 0, spans: 1},
};

export default {
  name: 'lamp-bracket-double', label: 'Double wall lamp with pleated shades',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912) at 7200 pixels; 1935 sale list of Olympic, lot 625, the like suite: "two two-light ormolu electric wall brackets"; lots 647 and 654: "a two-light drop bracket en suite"',
  status: 'photograph',
  note: 'Outline and all sizes measured from the photograph. Inferred: gilding, by the sale list of the sister; how the arms are fixed to the stem, which the shade hides; the holder and frame inside the shade; hue of the flowers.',
  mount: 'wall', up: 1.70, budget: 6000, wear: 1, material: GILT,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2}, far: {with: {form: 'far'}, at: 7}},
  joints: {wire: mm([0, 0, 149])},
  look: mm([90, 0, 40]),
  as: ['first/bracket'],
  photos: [
    {file: 'evidence/video-every-picture/sources/st0221__commons.jpg', crop: [4040, 1800, 4460, 2400], note: 'Titanic, B-58, 1912', light: 'day', shift: true, points: [
      ...[[0, 0, 286, 4334, 1836], [0, 0, 202, 4334.5, 1928], [0, 0, -204, 4340, 2368], [0, 0, -174.5, 4338, 2336]].map(([x, y, z, u, v]) => [...mm([AXIS + x, y, z]), u, v]),
      ...[[-1, 112, 4163, 2028], [1, 112, 4327, 2014], [-1, 86.3, 4164, 2054], [1, 86.3, 4326, 2045.5], [-1, -39, 4166, 2190], [1, -39, 4330, 2185]].map(([s, z, u, v]) => [...mm([AXIS + OUT, s * SIDE, z]), u, v])]},
    {file: 'evidence/video-every-picture/sources/st0221__commons.jpg', crop: [4060, 2030, 4440, 2210], note: 'The shades: 48 folds, six ribs, sprays of flowers', light: 'day'},
    {file: 'evidence/video-every-picture/sources/st0227__commons.jpg', crop: [930, 900, 1290, 1220], note: 'B-60, at the bed: another design', light: 'day'},
    {file: 'evidence/video-every-picture/sources/st0229__commons.jpg', crop: [6080, 1560, 6760, 2300], note: 'B-59: a third', light: 'day'}],

  draw(g, p) {
    const n = N[p.with.form];
    g.at(place(mm(AXIS), 0, 0), () => {
      stem(g, n); urn(g, n); bud(g, n);
      for (const s of [-1, 1]) {
        g.at(place(0, mm(s * FLANK), 0, s * WAY), () => arm(g, n));
        g.at(place(mm(OUT), mm(s * SIDE), 0, s * WAY), () => { holder(g, n); g.at(place(0, 0, mm(86), 0, {tilt: ASKEW[s]}), () => g.at(place(0, 0, mm(-86), SHADE.turn), () => shade(g, n))); });
        // Behind the shade: a stay from the inner leg to the flank. Not seen in the
        // photograph; something must hold the arm.
        if (n.stem) { g.mat(GILT); for (const z of [INNER + 12, INNER + 60]) g.box(mm([-4.5, s > 0 ? STEM.half - 2 : -FLANK, z - 4]), mm([4.5, s > 0 ? FLANK : 2 - STEM.half, z + 4]), {bevel: n.petals ? .0008 : 0, step: 1}); }
      }
    });
    // The light leaves by the open ends of the shades: most of it at the mouth,
    // down the wall and on the pillows, a little by the narrow top.
    for (const s of [-1, 1]) g.lamp(mm([AXIS + OUT, s * SIDE, FILAMENT - 20]), [1, .72, .42], .95, .03);
    g.lamp(mm([AXIS + OUT, 0, 95]), [1, .72, .42], .5, .05);
  },
};

const at = (g, x, y, z, draw) => g.at(place(mm(x), mm(y), mm(z)), draw);
const spin = (g, line, k, o) => g.turn(mm(line), k, o);

// A square section with a front, two flanks and a flat back: [half, front, back].
const box = (half, front, back) => [[front, -half], [front, half], [back, half], [back, -half]];
function block(g, rows, o = {}) {      // rows from below: [z, half, front]
  const R = rows.map(([z, h, f]) => box(h, f, STEM.back).map(([x, y]) => mm([x, y, z])));
  g.loft(R, {closeU: true, creaseCol: [0, 1, 2, 3, 4], creaseRow: rows.map((_, i) => i), ...o});
  const lid = (r, up) => { const [z, h, f] = r; g.quad(mm([STEM.back, up ? -h : h, z]), mm([f - STEM.back, 0, 0]), mm([0, up ? 2 * h : -2 * h, 0])); };
  lid(rows[0], false); lid(rows.at(-1), true);
}

// The stem: three reeds on each of the three faces that show, a plain fillet at
// the corners; abacus, foot, and the two lugs that hold it off the wall.
function stem(g, n) {
  g.mat(GILT);
  const {half, front, back, foot, head} = STEM, line = [], sharp = [];
  const put = (x, y, edge) => { if (edge) sharp.push(line.length); line.push([x, y]); };
  // Along one face from a to b, with the way out o: fillet, three reeds, fillet.
  const face = (a, b, o) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = (s, d) => [a[0] + t[0] * s + o[0] * d, a[1] + t[1] * s + o[1] * d];
    put(...a, true);
    if (!n.stem) return;
    const w = (l - 7.6) / 3; put(...q(3.8, 0), true);
    for (let i = 0; i < 3; i++) for (let k = 0; k <= n.stem * 2; k++) { if (i && !k) continue; const v = k / (n.stem * 2); put(...q(3.8 + w * (i + v), -2.6 + 2.9 * Math.sin(v * Math.PI) ** .7), v === 0 || v === 1); }
    put(...q(l - 3.8, 0), true);
  };
  face([front, -half], [front, half], [1, 0]); face([front, half], [back, half], [0, 1]); put(back, half, true); face([back, -half], [front, -half], [0, -1]);
  g.loft(range(foot, head, n.spans).map(z => line.map(([x, y]) => mm([x, y, z]))), {closeU: true, creaseCol: [...sharp, line.length]});
  // Under the abacus a hollow, then two steps.
  if (n.stem) block(g, [[head, 17, 19], [head + 3, 17.5, 19.5], [head + 7, 19.5, 21.5], [174, 24, 25]]);
  block(g, n.stem ? [[174, 26.4, 26.4], [175, 27, 27], [182.4, 27, 27], [183.4, 26.2, 26.2]] : [[165, 25, 25], [183, 27, 27]]);
  block(g, n.stem ? [[183.4, 18.4, 18.4], [192, 18.4, 18.4], [193, 17.6, 17.6]] : [[183, 18.4, 18.4], [193, 18, 18]]);
  // Foot: a plain slab.
  block(g, n.stem ? [[-111, 19, 18.4], [-110, 20, 19.4], [-97, 20, 19.4], [-95.6, 19, 18.4]] : [[-111, 20, 19.4], [-95.6, 20, 19.4]]);
  for (const z of [149, -81.5]) g.box(mm([-AXIS, -9, z - 9.3]), mm([back + 1, 9, z + 9.3]), {bevel: n.stem ? .0008 : 0, step: 1});
}

// Turned, with a ring of tabs round the lip and eight round-headed flutes.
function urn(g, n) {
  g.mat(GILT);
  const body = n.stem ? [[14.5, 193], [14.5, 194.6], [11, 196], [7, 199.5], [6.6, 203], [8, 204.6], [8.4, 207], [11.5, 209.4], [15.5, 213.5], [18, 219.5], [19, 227], [19, 246], [20, 247]] : [[14.5, 193], [6.6, 201], [17, 215], [19, 228], [19, 246], [21, 247]];
  if (!n.stem) { spin(g, [...body, [21, 256], [6, 260], [8.5, 272], [.2, 286]], n.turn); return; }
  spin(g, body, n.turn);
  // Lip: tabs side by side, their heads round.
  const k = 20, per = n.fold === 4 ? 4 : 2, ring = (r, z, d) => Array.from({length: k * per}, (_, j) => { const t = j / (k * per) * TAU, v = r - d * (j % per ? 0 : 1); return mm([v * Math.cos(t), v * Math.sin(t), z]); });
  g.loft([ring(19.4, 247, 0), ring(21.2, 248, 1.8), ring(21.4, 254.6, 1.8), ring(20, 256.4, .6)], {closeU: true, creaseCol: range(0, k, k).map(i => i * per), creaseRow: [1]});
  spin(g, [[20, 256.4], [17, 257], [9, 259.2], [6.4, 261], [5.4, 263], [6.6, 264.4], [6.2, 266], [8.2, 269], [8.7, 273], [7, 278.5], [3.4, 283.6], [.2, 286]].filter((_, i) => n.petals || ![1, 3, 6, 7, 10].includes(i)), n.small);
  // Flutes, laid on as sunk troughs with a rim; leaves at the foot of the bowl.
  for (let i = 0; i < 8; i++) g.at(place(0, 0, 0, (i + .06) / 8 * TAU), () => {
    const R = 19.2, w = 3.6, a = n.fold === 4 ? 6 : 3, trough = [...range(0, Math.PI, a).map(t => [w * Math.cos(t), 241 + w * Math.sin(t)]), [-w, 224], [w, 224]];
    const rim = trough.map(([y, z]) => [Math.sqrt(R * R - y * y) + .5, y, z]), deep = trough.map(([y, z]) => [17.9, y * .45, z > 230 ? z - 1.6 : z + 2.2]);
    g.loft([rim, deep].map(r => r.map(mm)), {closeU: true, flip: true, creaseRow: [0, 1]});
    const base = trough.map(([y, z]) => { const s = (w + 1) / w, z1 = z > 230 ? 241 + (z - 241) * s : z - 1; return [Math.sqrt(19 * 19 - (y * s) ** 2) - .1, y * s, z1]; });
    g.loft([base, rim].map(r => r.map(mm)), {closeU: true, flip: true});
    if (n.petals) leafOn(g, [[9.2, 208], [13.6, 211.8], [17.4, 218], [19.6, 224]], [1, 4.4, 5, .4], .9);
  });
}
// A leaf lying on a turned form, its rib raised: line [[r, z], ...], half widths.
function leafOn(g, line, half, rib) {
  g.loft(line.map(([r, z], i) => [-1, -.5, 0, .5, 1].map(v => mm([Math.sqrt(Math.max(0, r * r - (v * half[i]) ** 2)) + rib * (1 - Math.abs(v)) + .1, v * half[i], z]))), {});
}

// The bud below: eight upright leaves whose tips roll outward under the foot,
// then a smooth pointed drop.
function bud(g, n) {
  g.mat(GILT);
  const drop = [[.2, -204], [4.2, -199.5], [8.8, -192], [11, -186], [10.4, -180.5], [7.6, -176], [8.2, -174]];
  if (!n.stem) { spin(g, [[.2, -204], [11, -186], [8, -175], [17, -150], [22, -118], [15, -111]], n.turn); return; }
  spin(g, drop, n.small);
  const k = 8, per = n.bud * 2, line = n.bud > 3 ? [[8.6, -174.6, 0], [12.4, -170.5, .3], [15.6, -164, .7], [17.8, -154, 1], [18.4, -143, 1], [18.2, -131, 1], [18.4, -125, 1], [19.6, -120, .8]] : [[8.6, -174.6, 0], [15.6, -164, .7], [18.2, -150, 1], [18.2, -128, 1], [19.6, -120, .8]];
  const rows = line.map(([r, z, d]) => Array.from({length: k * per}, (_, j) => {
    const v = Math.abs(j % per / per * 2 - 1), t = j / (k * per) * TAU;            // v: 1 at the gap between two leaves, 0 on the rib
    const q = r - d * (2.7 * v ** 3) + d * .8 * Math.max(0, 1 - 5 * v) - (n.bud > 3 ? d * .7 * Math.max(0, 1 - Math.abs(v - .45) * 6) : 0);
    return mm([q * Math.cos(t), q * Math.sin(t), z]);
  }));
  g.loft(rows, {closeU: true, creaseCol: Array.from({length: k + 1}, (_, i) => i * per)});
  spin(g, [[16, -119], [15, -111]], n.small);
  // The rolled tips.
  for (let i = 0; i < k; i++) g.at(place(0, 0, 0, (i + .5) / k * TAU), () => {
    const roll = n.bud > 3 ? 10 : 5, w = [[-6.6, 1], [-5, 3], [0, 4], [5, 3], [6.6, 1]].filter((_, j) => n.bud > 3 || j !== 1 && j !== 3);
    g.loft(w.map(([y, r]) => Array.from({length: roll}, (_, j) => { const t = j / roll * TAU; return mm([19.6 + r * Math.cos(t), y, -119 + r * Math.sin(t)]); })), {closeU: true, flip: true});
  });
}

// The arch in its own upright plane, x away from the stem: up beside the stem,
// over, and down to the shade. Read from the arm that the camera sees from the side.
function arm(g, n) {
  g.mat(GILT);
  const inner = 79, outer = 37, line = [[0, INNER], [0, CROWN.z - inner], ...range(0, 1, n.arc).slice(1).map(v => { const t = v * Math.PI / 2; return [CROWN.at - CROWN.at * Math.cos(t), CROWN.z - inner + inner * Math.sin(t)]; }), ...range(0, 1, n.arc).slice(1).map(v => { const t = v * Math.PI / 2; return [CROWN.at + (SPAN - CROWN.at) * Math.sin(t), CROWN.z - outer + outer * Math.cos(t)]; }), [SPAN, END]];
  const lobes = 8, per = n.lobe, C = per ? lobes * per : 6;
  const rows = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    return Array.from({length: C}, (_, j) => {
      const q = (j / C + (per ? .5 / lobes : 0)) * TAU, r = per ? ROD * (j % per === 0 ? .86 : per === 2 || j % per === 2 ? 1 : .965) : ROD * .96;
      // y across the plane, then the normal within it.
      const y = r * Math.cos(q), u = r * Math.sin(q); return mm([p[0] + t[1] * u, y, p[1] - t[0] * u]);
    });
  });
  g.loft(rows, {closeU: true, flip: true, creaseCol: per ? Array.from({length: lobes + 1}, (_, i) => i * per) : []});
  if (!n.stem) return;
  // The clasp at the top of the arch: two discs and a ring between them.
  g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: mm([CROWN.at, 0, CROWN.z])}, () => spin(g, n.petals ? [[6, -10.6], [7.6, -10], [7.6, -7.6], [9.4, -7.2], [9.8, -5.8], [9.4, -4.4], [7, -4], [7, -1.2], [8.2, -.8], [8.2, .8], [7, 1.2], [7, 4], [9.4, 4.4], [9.8, 5.8], [9.4, 7.2], [7.6, 7.6], [7.6, 10], [6, 10.6]] : [[6.4, -10], [7.6, -8], [9.7, -7], [9.7, -4.4], [7, -4], [8, 0], [7, 4], [9.7, 4.4], [9.7, 7], [7.6, 8], [6.4, 10]], n.small));
  // The foot of the inner leg, hidden in the photograph: a ring and a small drop.
  at(g, 0, 0, INNER, () => spin(g, n.petals ? [[.2, -15], [3.2, -13], [4.6, -9.5], [3.2, -6], [3.4, -4.6], [7.6, -3.4], [8.2, -1.6], [7.6, 0], [6, .6]] : [[.2, -15], [4.6, -9.5], [3.2, -5], [8.2, -2], [6, .6]], n.petals ? n.small : 8));
}

// From the end of the arm down: two rings with beads between, a neck, a bell and
// a thin plate that holds the shade; within, the lamp holder and the bulb.
function holder(g, n) {
  g.mat(GILT);
  if (!n.stem) { spin(g, [[16.5, 86], [4, 98], [10, 103], [8, 113]], n.small); return; }
  spin(g, [[8, 102], [9.2, 102.4], [9.2, 104.2], [8.6, 104.6], [n.beads ? 8.4 : 10, 107], [8.6, 109.4], [9.2, 109.8], [9.2, 111.8], [8, 112.6], [5, 113]], n.small);
  if (n.beads) for (let i = 0; i < n.beads; i++) { const t = i / n.beads * TAU; at(g, 8.6 * Math.cos(t), 8.6 * Math.sin(t), 107, () => spin(g, [[.1, -1.9], [1.7, -.9], [1.7, .9], [.1, 1.9]], 5)); }
  spin(g, [[16.5, 85.6], [16.5, 87.2], [13, 88], [10.5, 89.6], [7, 93], [4.6, 96], [4.2, 99], [6, 102]], n.small);
  g.mat(BRASS); spin(g, n.petals ? [[11, 47], [13.6, 47], [13.6, 58], [14.6, 59], [14.6, 63], [13.6, 64], [13.6, 84], [16.5, 85.6]] : [[13.6, 47], [13.6, 84], [16.5, 85.6]], n.small);
  // Pear-shaped lamp of 1912; its tip shows below both shades in the photograph.
  g.mat(BULB); spin(g, n.petals ? [[.2, -39], [1.5, -36.5], [2.8, -33.6], [12, -31], [20.5, -24], [26, -12], [27, 0], [25, 12], [19.5, 26], [14.5, 38], [12.6, 50]] : [[.2, -39], [2.8, -33.6], [20, -24], [27, -2], [19.5, 26], [12.6, 50]], n.bulb);
}

// The shade. Forty-eight folds of white silk over a wire frame of six ribs. The
// folds are built: a stuff that glows takes no drawing (board #2073). Fold of the
// cloth: out over a third of the pitch, back over the rest, as pressed pleats lie.
const DIM = [.36, -.93];                              // out and up: a face that looks down along the cloth
const slope = z => SHADE.small + (SHADE.wide - SHADE.small) * (SHADE.top - z) / (SHADE.top - SHADE.rim);
function shade(g, n) {
  const {top, clothTop, clothLow, rim, folds, ribs} = SHADE, polar = (r, t, z) => mm([r * Math.cos(t), r * Math.sin(t), z]);
  const Z = range(clothLow - 1, clothTop + 1, n.rows);
  g.mat(GLOW);
  if (n.stem) {
    const turns = n.petals ? [[0, 1], [.12, .3], [.33, 0], [.55, .2], [.8, .62]] : [[0, 1], [.36, 0]], k = turns.length;
    g.loft(Z.map(z => { const deep = slope(z) * TAU / folds * .30; return Array.from({length: folds * k}, (_, j) => polar(slope(z) - deep * turns[j % k][1], ((j / k | 0) + turns[j % k][0]) / folds * TAU, z)); }), {closeU: true, creaseCol: Array.from({length: folds + 1}, (_, i) => i * k)});
  } else g.loft(Z.map(z => Array.from({length: 24}, (_, j) => polar(slope(z) - .5, j / 24 * TAU, z))), {closeU: true});
  // Gimp at the top and the foot, and the frill below it: cloth on cloth, so less
  // light comes through. A stuff that glows is brightest where it faces the eye;
  // these are given a face that looks down along the cloth, and glow by half.
  const band = (rows, k) => {
    const V = rows.map(([r, z, wave = 0]) => Array.from({length: k + 1}, (_, j) => { const t = j % k / k * TAU; return g.vertex(polar(r, t, z + (wave && (.9 * (j % 2) + .5 * Math.sin((j % k) * 1.7)))), [DIM[0] * Math.cos(t), DIM[0] * Math.sin(t), DIM[1]], [j / k * r * TAU / 1000, z / 1000]); }));
    for (let i = 1; i < V.length; i++) for (let j = 0; j < k; j++) { g.tri(V[i - 1][j], V[i - 1][j + 1], V[i][j + 1]); g.tri(V[i - 1][j], V[i][j + 1], V[i][j]); }
  };
  if (n.petals) band([[slope(clothTop) - .6, clothTop - .6], [slope(clothTop) + 1.2, clothTop], [slope(top) + 1.3, top - .8], [slope(top) - .4, top]], n.ring); else band([[slope(clothTop) + 1.1, clothTop - .4], [slope(top) + 1.1, top]], n.ring);
  band([[slope(-28) + 1, -28], [slope(clothLow) + 1.2, clothLow]], n.ring);
  band([[slope(rim) + .8, rim, n.petals ? 1 : 0], [slope(-28) + .7, -28]], n.petals ? 96 : n.ring);
  sprays(g, n);
  if (!n.stem) return;
  g.mat(CORD);
  for (const z of [clothLow, -28, clothTop - .4]) spin(g, n.petals ? [[slope(z) + .8, z - .75], [slope(z) + 1.9, z], [slope(z) + .8, z + .75]] : [[slope(z) + 1.9, z - .75], [slope(z) + 1.4, z + .75]], n.ring);
  for (let i = 0; i < ribs; i++) { const t = i / ribs * TAU; g.tube([polar(slope(clothLow) + .2, t, clothLow), polar(slope(clothTop) + .2, t, clothTop)], mm(.75), n.rope); }
  // The frame: wire rings inside the ends and three wires to the plate.
  if (n.petals) {
    g.mat(BRASS);
    // rows go round, the section of the wire across
    for (const z of [top - 3, rim + 4]) g.loft(range(0, TAU, 20).map(t => Array.from({length: 4}, (_, k) => { const q = k / 4 * TAU; return polar(slope(z) - 3 + .8 * Math.cos(q), t, z + .8 * Math.sin(q)); })), {closeU: true, flip: true});
  }
  g.mat(BRASS); for (let i = 0; i < 3; i++) { const t = (i + .5) / 3 * TAU; g.tube([polar(12, t, 85), polar(slope(top - 3) - 1.6, t, top - 3)], mm(.9), n.rope); }
}

// One spray to a panel: across from rib to rib -1 to 1, down the cloth 0 to 1,
// size and turn. Read from both panels of the right shade; hue not known.
const FLOWERS = [[-.87, .68, 3.4], [-.55, .62, 3.6], [-.34, .67, 3.2], [-.60, .73, 2.8], [.62, .50, 3], [.84, .44, 3.2]];
const LEAVES = [[-.52, .50, 6, .7], [-.72, .58, 5, 2.4], [-.18, .66, 5, .3], [-.04, .60, 5, .9], [.12, .585, 5, -.3], [.30, .56, 5, .5], [.48, .47, 5, 1.2], [.68, .39, 5, 1.5], [.86, .35, 4, 1.4], [-.62, .82, 5, 1.4]];
function sprays(g, n) {
  if (!n.stem) return; // under two pixels each from where the far form begins
  g.mat(GLOW);
  const {clothTop, clothLow, ribs} = SHADE, on = (a, t, off) => { const z = clothTop + (clothLow - clothTop) * t, r = slope(z) + off; return mm([r * Math.cos(a), r * Math.sin(a), z]); };
  for (let i = 0; i < ribs; i++) {
    const mark = (a, t, pts) => {
      const z = clothTop + (clothLow - clothTop) * t, r = slope(z), A = (i + .5 + a / 2) / ribs * TAU, L = 109;
      return pts.map(([u, v]) => g.vertex(on(A + u / r, t - v / L, .35), [DIM[0] * Math.cos(A), DIM[0] * Math.sin(A), DIM[1]], [u / 1000, v / 1000]));
    };
    for (const [a, t, r] of FLOWERS) {
      const k = n.petals ? 10 : 5, ring = mark(a, t, [[0, 0], ...Array.from({length: k}, (_, j) => { const q = j / k * TAU, s = r * (n.petals ? j % 2 ? .97 : .74 : .85); return [s * Math.cos(q), s * Math.sin(q)]; })]);
      for (let j = 0; j < k; j++) g.tri(ring[0], ring[1 + j], ring[1 + (j + 1) % k]);
    }
    for (const [a, t, l, q] of LEAVES) {
      const c = Math.cos(q), s = Math.sin(q), v = mark(a, t, [[-l / 2, 0], [0, -l * .19], [l / 2, 0], [0, l * .19]].map(([x, y]) => [x * c - y * s, x * s + y * c]));
      g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]);
    }
  }
}
