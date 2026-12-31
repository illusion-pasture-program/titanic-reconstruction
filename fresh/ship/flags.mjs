// Flags of 11 April 1912 and the board on the stern rail (owner's notes 16, 18, 33).
//
// st0386 and st0395 were taken that day off Queenstown and agree: an ensign 1.8 on the
// hoist at the staff, a smaller dark flag at the head of either mast, all streaming
// aft and hanging, so a light air from ahead. st0402 has the ensign too.
import {addMaterial, mix, unit, sub, cross} from './core.mjs';
import {plan, deckZ} from './plan.mjs';
import {STAFF, TRUCK} from './masts.mjs';
import {sheet, half} from './sheets.mjs';
import {words, wordWidth} from './houses.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
// Wool bunting. The photographs give dark and light only.
const dye = (tint, known) => ({tint, tex: 'plain', size: 1, rough: .95, known}); // the sheet `cloth` has a green pattern of its own
addMaterial('buntingBlue', dye([.012, .022, .085], 'Dark field of the ensign in st0395; blue inferred, for a captain of the Royal Naval Reserve'));
addMaterial('buntingRed', dye([.36, .018, .022], 'House flag of the company; red inferred from its name in the lists'));
addMaterial('buntingDark', dye([.05, .05, .055], 'Tone by st0386; hue not known, so none is given'));
addMaterial('buntingWhite', dye([.72, .70, .64], 'Pale stripes of the canton in st0395'));

// Cloth from a hoist line down the staff, blown aft and hanging. (u, v): along the fly and
// down the hoist, in metres. Lengths along the fly are kept; folds grow towards the free end.
export function cloth({head, down, hoist, fly, droop, fold = .11, lift = 0}) {
  const n = 48, row = v => { let p = head.map((q, i) => q + down[i] * v), out = [p]; for (let i = 1; i <= n; i++) { const u = (i - .5) / n, a = droop * (1 - .35 * u) + lift * v / hoist, side = 6.2 * fold * Math.cos(u * fly * 3.3 + v * .9) * (.25 + u); const l = Math.sqrt(1 + side * side), d = fly / n / l; p = [p[0] - Math.cos(a) * d, p[1] + side * d, p[2] - Math.sin(a) * d]; out.push(p); } return out; };
  const kept = new Map(), get = v => { const k = Math.round(v * 1e4); if (!kept.has(k)) kept.set(k, row(v)); return kept.get(k); };
  const at = (u, v) => { const r = get(v), t = Math.min(n - 1e-6, Math.max(0, u / fly * n)), i = Math.floor(t); return r[i].map((q, k) => mix(q, r[i + 1][k], t - i)); };
  const normal = (u, v) => unit(cross(sub(at(Math.min(fly, u + .02), v), at(Math.max(0, u - .02), v)), sub(at(u, Math.min(hoist, v + .02)), at(u, Math.max(0, v - .02)))));
  return {at, normal};
}
// One patch of colour on both faces, `k` layers proud of the ground.
function patch(g, c, ring, mat, k, step = .11) {
  g.mat(mat); for (const s of [1, -1]) sheet(g, ring, {step, lift: ([u, v]) => { const p = c.at(u, v), n = c.normal(u, v); return p.map((q, i) => q + n[i] * s * (.001 + k * .0022)); }, normal: (u, v) => c.normal(u, v).map(q => q * s), flip: s < 0, uv: p => p});
}
const box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
// A band about the line p to q, cut to the canton w by h.
function band(p, q, t, w, h) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * t / 2, (q[0] - p[0]) / l * t / 2], e = [(q[0] - p[0]) * .2, (q[1] - p[1]) * .2]; let ring = [[p[0] - e[0] - n[0], p[1] - e[1] - n[1]], [q[0] + e[0] - n[0], q[1] + e[1] - n[1]], [q[0] + e[0] + n[0], q[1] + e[1] + n[1]], [p[0] - e[0] + n[0], p[1] - e[1] + n[1]]];
  for (const [i, v, k] of [[0, 0, 1], [0, w, -1], [1, 0, 1], [1, h, -1]]) { const inn = r => (r[i] - v) * k >= -1e-9; ring = ring.flatMap((a, j) => { const b = ring[(j + 1) % ring.length], x = () => { const s = (v - a[i]) / (b[i] - a[i]); return a.map((q, m) => q + (b[m] - q) * s); }; return inn(a) ? inn(b) ? [b] : [x()] : inn(b) ? [x(), b] : []; }); }
  return ring;
}
export const ENSIGN = {hoist: 1.8, fly: 3.6, from: .965, droop: .84}, PENNANT = {hoist: 1.2, fly: 2.4, droop: .30};

export default function flags(s) {
  const zB = deckZ('B', -8.4), foot = [STAFF.foot[0], 0, zB], top = [STAFF.head[0], 0, zB + STAFF.head[1]], down = unit(sub(foot, top)), on = t => foot.map((v, i) => mix(v, top[i], t));
  s.part({id: 'flags/ensign', name: 'Blue ensign', parent: 'upper/ensign-staff', material: 'buntingBlue', evidence: 'st0395 for hoist, canton and dark field; st0386 for the way it streams', status: 'photograph', note: 'By day only. Blue is inferred: Captain Smith held a warrant of the Naval Reserve; no picture tells blue from red.', region: 'out-by-day'}, g => {
    const {hoist: H, fly: L} = ENSIGN, h = on(ENSIGN.from), c = cloth({head: [h[0] - .05, 0, h[2]], down, hoist: H, fly: L, droop: ENSIGN.droop}), w = L / 2, k = H / 2;
    patch(g, c, box(0, 0, L, H), 'buntingBlue', 0);
    for (const [p, q] of [[[0, 0], [w, k]], [[0, k], [w, 0]]]) { patch(g, c, band(p, q, k * .2, w, k), 'buntingWhite', 1); patch(g, c, band(p, q, k * .07, w, k), 'buntingRed', 2); }
    patch(g, c, box(0, k / 2 - k / 6, w, k / 2 + k / 6), 'buntingWhite', 3); patch(g, c, box(w / 2 - k / 6, 0, w / 2 + k / 6, k), 'buntingWhite', 3);
    patch(g, c, box(0, k / 2 - k / 10, w, k / 2 + k / 10), 'buntingRed', 4); patch(g, c, box(w / 2 - k / 10, 0, w / 2 + k / 10, k), 'buntingRed', 4);
    g.mat('canvas'); g.tube([0, .5, 1].map(t => c.at(0, H * t)), .014, 6);
  });
  // The company's swallow tail with a white star.
  const m = plan.poles.main, mast = zz => [m.base - (zz - m.z0) * m.rake, 0, zz];
  s.part({id: 'flags/house-flag', name: 'House flag of the White Star Line', parent: 'upper/mainmast', material: 'buntingRed', evidence: 'st0386: place, 1.2 on the hoist, 2.4 long, streaming aft', status: 'photograph', note: 'By day only. Red with a white star, and the cut of the tail, by the flag of the company; the picture shows a dark flag that tapers.', region: 'out-by-day'}, g => {
    const {hoist: H, fly: L} = PENNANT, t = TRUCK.main - .12, a = mast(t), c = cloth({head: [a[0] - .1, 0, a[2]], down: unit(sub(mast(t - 1), a)), hoist: H, fly: L, droop: PENNANT.droop, fold: .08, lift: -.28}), taper = u => H * .14 * u / L;
    patch(g, c, [[0, 0], [L, taper(L)], [L * .68, H / 2], [L, H - taper(L)], [0, H]], 'buntingRed', 0, .09);
    const star = range(0, 10, 10).slice(0, -1).map(i => { const r = (i % 2 ? .382 : 1) * H * .27, q = i * Math.PI / 5; return [L * .3 + r * Math.sin(q), H / 2 - r * Math.cos(q)]; }); patch(g, c, star, 'buntingWhite', 1, .09);
    g.mat('canvas'); g.tube([0, .5, 1].map(v => c.at(0, H * v)), .012, 6);
  });
  // The flag at the foremast, the one of note 16. Which flag it was the picture does not
  // tell: a dark cloth that narrows to its end. So it has that and no device.
  const f = plan.poles.fore, stem = zz => [f.base - (zz - f.z0) * f.rake, 0, zz];
  s.part({id: 'flags/fore-flag', name: 'Flag at the foremast', parent: 'front/foremast', material: 'buntingDark', evidence: 'st0386: place, 1.3 on the hoist, 2.5 long, dark, streaming aft', status: 'photograph', note: 'By day only. Which flag it was is unresolved; colour and device are left out.', region: 'out-by-day'}, g => {
    const H = 1.3, L = 2.5, a = stem(TRUCK.fore - .12), c = cloth({head: [a[0] - .1, 0, a[2]], down: unit(sub(stem(TRUCK.fore - 1), a)), hoist: H, fly: L, droop: .16, fold: .08});
    patch(g, c, [[0, 0], [L, H * .46], [L, H * .68], [0, H]], 'buntingDark', 0, .09); g.mat('canvas'); g.tube([0, .5, 1].map(v => c.at(0, H * v)), .012, 6);
  });
  // The board that warns boats off the screws, on the rail to port of the staff. To
  // starboard st0395 shows the same bay of the rail open, so there is only one.
  s.part({id: 'flags/notice', name: 'Notice on the stern rail', parent: 'hull/poop-rail', material: 'black', evidence: 'st0395: place, 1.05 by .82, white letters on black; the words read there and in st0402', status: 'photograph', region: 'out-flags'}, g => {
    const {y, w, h, foot: f, text} = NOTICE, z0 = deckZ('B', -8.5) + .27 + f, // .27 is the foot of hull/poop-rail
      on = v => { let lo = -9.25, hi = -6; for (let i = 0; i < 40; i++) { const x = (lo + hi) / 2; if (half(x, z0) - .16 < v) lo = x; else hi = x; } return hi; };
    const a = [on(y + w / 2), y + w / 2], b = [on(y - w / 2), y - w / 2], l = Math.hypot(a[0] - b[0], a[1] - b[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [e[1], -e[0]], out = n[0] < 0 ? n : n.map(v => -v), P = (u, k, v) => [(a[0] + b[0]) / 2 + e[0] * u + out[0] * k, (a[1] + b[1]) / 2 + e[1] * u + out[1] * k, z0 + v];
    g.mat('black'); for (const [k, back] of [[.045, false], [.025, true]]) { const q = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([u, v]) => g.vertex(P(u, k, v), [out[0] * (back ? -1 : 1), out[1] * (back ? -1 : 1), 0], [u, v])); if (back) { g.tri(q[0], q[2], q[1]); g.tri(q[0], q[3], q[2]); } else { g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); } }
    g.loft([.025, .045].map(k => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0]].map(([u, v]) => P(u, k, v))), {both: true});
    g.mat('white'); text.forEach(([t, size, v, wide]) => words(g, t, (u, q) => [P(u, .0475, v + q), [...out, 0]], size, {weight: .2, squeeze: wide / size / wordWidth(t)}));
  });
}
// Each line: words, height of a letter, its foot over the board's foot, its length.
// st0395 enlarged: the board covers 86 by 64 dots, ours covered 76 by 58 from the same camera (note 33).
export const NOTICE = {y: 1.84, w: 1.19, h: .905, foot: .05, text: [['NOTICE', .145, .735, 1.04], ['THIS VESSEL HAS', .10, .57, 1.10], ['TRIPLE SCREWS', .10, .40, 1.08], ['KEEP CLEAR OF', .10, .21, 1.08], ['BLADES', .10, .05, .635]]};
