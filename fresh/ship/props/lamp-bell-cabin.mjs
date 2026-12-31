// The lamp over the dressing table of A-37: a swan-neck bracket with a frilled
// bell glass hanging mouth down. The glass is measured from st0375 in the camera
// solved for the room; the bracket lies above the edge of that picture and is
// inferred. No other picture shows this lamp; the double lamps of B-57 and B-63 have
// frilled glasses too, but wide ones in tiers, on another bracket. Evidence, sizes and doubts: crew/props/lamp-bell-cabin.md.
//
// Millimetres here. x out of the wall, y to the right of who faces it, z up.
// Heights count from the lowest point of the lip, 1.925 over the floor.
import {place} from '../core.mjs';

const TAU = Math.PI * 2, mm = a => typeof a === 'number' ? a / 1000 : a.map(mm);
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const GILT = 'store/ormolu', BRASS = 'store/brass-lacquered', GLASS = 'store/lamp-glass', BULB = 'store/lamp-glass';

const OUT = 220;                                      // axis of the glass from the wall, by its shadow
const LOBES = 8, TURN = 3.5 / 360 * TAU, WALL = 2.4;  // lobes of the lip from three on the far side, and how the glass is turned; wall inferred
// The glass, outside: [height, radius]. Up to 60 from its outline in the picture, over
// that from its shadow on the wall; the straight neck in the holder is inferred.
const BELL = [[3, 78.5], [15, 71.6], [25, 67.6], [36, 63.6], [48, 59.2], [60, 55.8], [98, 51.6], [116, 48.4], [125, 45.6], [134, 41.4], [143, 36], [151, 30.6], [157, 28.5], [174, 28.5]];
const FEW = [[3, 78.5], [15, 71.6], [36, 63.6], [60, 55.8], [98, 51.6], [124, 46], [143, 36], [156, 28.5], [172, 28.5]];
const FAR = [[2, 78], [36, 63.4], [116, 49], [160, 28.5]];
const PLATE = 166;                                    // middle of the wall plate

const N = {
  near: {rows: BELL, inside: [15, 36, 60, 116, 151, 174], per: 6, disc: 28, turn: 20, small: 12, arc: 15, pipe: 9, bulb: 11, fine: true},
  plain: {rows: FEW, inside: [15, 60, 124, 172], per: 4, disc: 16, turn: 13, small: 8, arc: 8, pipe: 6, bulb: 8},
};

export default {
  name: 'lamp-bell-cabin', label: 'Wall lamp with a frilled bell glass',
  evidence: 'st0375, Titanic, cabin A-37, 1912: the glass from its lip to 60 mm above it, and the shadow of the rest on the wall',
  status: 'photograph',
  note: 'Glass measured from the photograph and its shadow. Inferred: the whole bracket with its wall plate, which is above the edge of the picture; gilding, by the sale list of Olympic, 1935; holder and bulb; that the glass is ground.',
  mount: 'wall', up: 1.925, budget: 1700, wear: 1, material: GILT,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 4800}, far: {with: {form: 'far'}, at: 7, budget: 150}},
  joints: {wire: mm([0, 0, PLATE])},
  look: mm([150, 0, 110]),
  // The solved camera of crew/photos/a37.json, brought to the axes of the lamp as it
  // should hang, 1.925 up at y -7.566. The points are places in the room put through that
  // camera, so that the bench takes the same one; they are no readings of the lamp.
  photos: [{file: 'evidence/video-every-picture/stills/st0375.png', crop: [420, 0, 720, 150], note: 'Titanic, A-37, 1912', light: 'day',
    points: [[0, -.5, -.1, 221.8, 111], [0, .7, -.1, 843.2, 145.2], [0, -.5, -.9, 217.8, 546.3], [0, .7, -.9, 846.6, 551.5], [.6, -.3, -1.1, 353, 662.8], [.6, .35, -1.1, 769.5, 661], [1.2, -.2, -.7, 477.8, 334], [1.2, .1, -1.3, 724.3, 837.9], [.3, .4, -.5, 742.2, 315.4]]}],

  draw(g, p) {
    const n = N[p.with.form];
    if (p.with.form === 'far') far(g); else { plate(g, n); arm(g, n); g.at(place(mm(OUT), 0, 0), () => { holder(g, n); bulb(g, n); g.at(place(0, 0, 0, TURN), () => bell(g, n)); }); }
    g.lamp(mm([OUT, 0, 84]), [1, .74, .46], 1.6, .04);
  },
};

const spin = (g, line, k, o) => g.turn(mm(line), k, o);

// The frill: the lip hangs in round lobes with cusps between, and swells out in
// each. It dies away 45 above the lip.
const frill = (r, z, a) => {
  const v = Math.max(0, 1 - z / 45) ** 1.7, w = Math.abs(Math.cos(a * LOBES / 2)) ** .8;
  return [r + v * (4.2 * w - 3.6), z + v * (3.6 - 7.6 * w)];
};
function bell(g, n) {
  const C = LOBES * n.per, ring = (r, z) => Array.from({length: C}, (_, j) => { const a = j / C * TAU, [q, h] = frill(r, z, a); return mm([q * Math.cos(a), q * Math.sin(a), h]); });
  // From the top down inside, round the melted lip, and up outside.
  const inner = n.rows.filter(([z]) => n.inside.includes(z)).map(([z, r]) => [z, r - WALL]).reverse(), [z0, r0] = n.rows[0];
  const lip = n.fine ? [[z0 - .4, r0 - WALL - .2], [z0 - 1.1, r0 - 1.1], [z0 - .4, r0 + .2]] : [[z0 - .6, r0 - WALL], [z0 - .4, r0 + .2]];
  g.mat(GLASS); g.loft([...inner, ...lip, ...(n.fine ? n.rows : n.rows.slice(1))].map(([z, r]) => ring(r, z)), {closeU: true});
}

// A ring over the neck of the glass with three thumbscrews, a cap, the lamp holder.
function holder(g, n) {
  g.mat(GILT);
  spin(g, n.fine ? [[29.6, 160], [32.2, 159.4], [33, 160.6], [30.8, 162.8], [30.8, 172], [32, 173], [32, 175], [24, 180.4], [17, 183], [13.6, 186.4], [12.4, 199], [14.2, 200.4], [14.2, 203], [8.6, 207], [7, 211]] : [[29.6, 160], [32.6, 160.4], [30.8, 163], [30.8, 172], [32, 174], [24, 180.4], [13.6, 186.4], [12.4, 199], [14.2, 201.6], [7, 211]], n.turn);
  spin(g, [[29.4, 173], [29.6, 160]], n.turn);          // the inside of the ring
  for (let i = 0; i < 3; i++) g.at(place(0, 0, mm(167.4), (i + .5) / 3 * TAU), () => {
    g.tube([[.0286, 0, 0], [.0375, 0, 0]], mm(1.7), n.fine ? 8 : 4);
    g.at(place(mm(37.5), 0, 0, 0, {tilt: Math.PI / 2}), () => spin(g, n.fine ? [[1.7, 0], [4.4, .2], [4.9, .9], [4.9, 3], [4.4, 3.7], [.2, 3.9]] : [[4.8, 0], [4.8, 3.4], [.2, 3.8]], n.fine ? 12 : 6));
  });
  g.mat(BRASS); spin(g, n.fine ? [[11, 134], [13.4, 134], [13.4, 146], [14.6, 147], [14.6, 151], [13.4, 152], [13.4, 180]] : [[11, 134], [13.6, 134], [13.6, 180]], n.small);
}
// Pear-shaped, with the tip where it was drawn off, as lamps of 1912 have it.
function bulb(g, n) {
  g.mat(BULB); spin(g, n.fine ? [[.2, 44], [1.4, 46.4], [2.8, 49.4], [11, 51.6], [19, 57.4], [24.4, 67], [25.6, 78], [23.8, 90], [19.4, 103], [14.8, 116], [12.4, 127], [12, 136]] : [[.2, 44], [2.8, 49.4], [18, 56.6], [25.4, 74], [21, 99], [12.4, 126], [12, 136]], n.bulb);
}

// A turned plate on a wooden pattress is usual; here the plate alone, screwed to the panel.
function plate(g, n) {
  g.mat(GILT);
  g.at(place(0, 0, mm(PLATE), 0, {tilt: Math.PI / 2}), () => {
    spin(g, n.fine ? [[43, 0], [43, 2.4], [42, 3.8], [39.6, 4.2], [38.4, 5.4], [33, 6.8], [31.4, 8.4], [28, 11.4], [16.6, 15.6], [15.2, 17], [15.2, 20], [10.6, 23], [9.4, 26], [9.6, 29], [5.6, 32]] : [[43, 0], [43, 3], [38.4, 5.4], [32.4, 7], [28, 11.4], [15.8, 16], [15.2, 20], [9.6, 24], [5.6, 32]], n.disc);
    for (const s of [-1, 1]) g.at(place(0, mm(s * 35.4), mm(6)), () => spin(g, n.fine ? [[3.6, 0], [3.4, 1.2], [2.2, 2], [.2, 2.3]] : [[3.6, 0], [.2, 2.2]], n.fine ? 12 : 6));
  });
}
// The swan neck: out of the plate, down a little, up and over, and straight down
// into the holder. Points of the curve, drawn through smoothly.
const NECK = [[26, 166], [48, 164], [70, 168], [90, 184], [106, 210], [126, 236], [154, 251], [184, 250], [207, 237], [218, 220], [220, 206]];
const curve = k => {                                    // Catmull-Rom through NECK
  const m = NECK.length - 1, at = i => NECK[Math.min(m, Math.max(0, i))];
  return range(0, m, k).map(t => { const i = Math.min(m - 1, Math.floor(t)), v = t - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; const q = j => .5 * (2 * b[j] + (c[j] - a[j]) * v + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * v * v + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v ** 3); return mm([q(0), 0, q(1)]); });
};
function arm(g, n) {
  g.mat(GILT); g.tube(curve(n.arc), t => mm(6.4 - 1.2 * Math.sin(t * Math.PI / 2)), n.pipe);
}

// Far: the glass outside, the inside of its mouth, a cap, a plate. Eight sides, a little
// wider than the round so that the outline keeps its mean breadth.
function far(g) {
  g.mat(GLASS); const ring = ([z, r]) => Array.from({length: 8}, (_, j) => { const a = j / 8 * TAU + TURN; return mm([OUT + r * 1.03 * Math.cos(a), r * 1.03 * Math.sin(a), z]); });
  g.loft(FAR.map(ring), {closeU: true}); g.loft(FAR.slice(0, 2).map(ring), {closeU: true, flip: true});
  g.mat(GILT); g.at(place(mm(OUT), 0, 0), () => spin(g, [[33, 159], [13, 192]], 6));
  g.tube([NECK[0], NECK[4], NECK[7], NECK[10]].map(([x, z]) => mm([x, 0, z])), mm(5.6), 3);
  g.at(place(0, 0, mm(PLATE), 0, {tilt: Math.PI / 2}), () => spin(g, [[43, 0], [36, 7], [.2, 24]], 7, {crease: 60}));
}
