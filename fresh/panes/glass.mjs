// The glass of the ship under water: what each kind is, how much it lets through at its edges, and at what
// head it breaks. The one place for sizes, thicknesses and strengths; stock.mjs says where each pane stands.
//
// STRENGTH. Glass has no one strength: it breaks from scratches nobody sees, and it tires, so that a load
// borne for a second breaks it in a minute. The method is Beason's, the one behind ASTM E1300:
//   share broken = 1 - exp(-B),  B = k * integral of (c * stress)^m over the surface, stress as for 60 s
//   stress held for t seconds counts as stress * (t / 60)^(1/16)
// m and k: E1300 has 7 and 2.86e-53 (N, m), for glass that has been in a wall for years. Beason's own tests
// on twenty-year-old windows (NSF report PB81-148421, chapter 6) give 6 and 4.97e-25 or 3.83e-25 (lb, in).
// Which of the two is glass of 1912? A test report of about 1900 (scan of the University of Illinois; only seen
// as an extract of a search, the page itself did not open) has polished plate at 6,780 and 8,120 lb per sq in,
// strips of 24 in span. For such a strip Beason's glass gives about 7,300 and E1300 about 9,500 (`strip`
// below). So Beason's is the middle here, and E1300 the strong end. One source, not read whole: to be found.
// The same report puts rolled and ribbed plate under polished; .7 is taken here, inferred.
import {readFileSync} from 'node:fs';

export const G = 9.81, RHO = 1025, E = 71.7e9, NU = .22, PSI = 6894.76, TIRE = 16;
const T = JSON.parse(readFileSync(new URL('./plate.json', import.meta.url), 'utf8')), LN = T.loads.map(Math.log);

// How strong the glass is taken to be: middle, and two that are meant to stand at the far ends of what is likely.
// `thick` picks the thickness of each kind from its three.
export const CASES = {
  weak: {m: 6, k: 4.97e-25 * .0254 ** 10 / 4.44822 ** 6, by: .85, thick: 0, says: 'an eighth weaker than the middle, the thinner of the likely thicknesses'},
  middle: {m: 6, k: 4.97e-25 * .0254 ** 10 / 4.44822 ** 6, by: 1, thick: 1, says: 'glass as Beason tested it, which agrees with polished plate of about 1900; the likeliest thickness'},
  strong: {m: 7, k: 2.86e-53, by: 1, thick: 2, says: 'ASTM E1300, the thicker of the likely thicknesses'},
};
/** Middle strength of a strip on two supports, loaded in the middle (span, breadth in m), Pa: to compare with old tests. */
export function strip(span, breadth, c) { let f = 0; for (let i = 0; i < 400; i++) f += Math.cos((i + .5) / 400 * Math.PI / 2) ** (2 * c.m) / 400; return (Math.LN2 / (c.k * f * span * breadth / (c.m + 1))) ** (1 / c.m) * c.by; }

// sill to head in metres. `t` in mm: thin, likely, thick. `gap` mm of open joint all round, `edge` how it is held.
// `frame`: head in m of even load at which the frame or sash goes, 1 in 10 and 9 in 10; null where the glass is first by far.
// `known` says what is read and what is inferred.
const IN = 25.4;
export const KINDS = {
  'light-small': {says: 'Round side light, 10 in of glass', shape: 'round', t: [15.9, 19, 22.2], gap: .002, edge: 'brass ring, rubber, screwed home by one or two bolts', plate: 'polished', known: 'Size: lights raised from the wreck. Thickness inferred: 3/4 in from the pictures; Holms (1917) has 1/2 in for 6 in and 1 1/4 in for 14 in'},
  'light-large': {says: 'Round side light, 13 to 17 in of glass', shape: 'round', t: [22.2, 25.4, 31.8], gap: .002, edge: 'brass ring, rubber, two or three bolts', plate: 'polished', known: 'Size: photographs. Thickness: Holms, 1 1/4 in at 14 in; 1 in from the broken light 00/0348'},
  'light-oval': {says: 'Pivoted side light of C and D', shape: 'long', t: [22.2, 25.4, 31.8], gap: .004, edge: 'brass frame turning on two pins, rubber, two bolts', plate: 'polished', known: 'Utley holder 87/0180 and broken thick glass 00/0348, both raised. Thickness by eye, 1 in'},
  'light-tall': {says: 'Tall window in the plating of C, aft', shape: 'long', t: [12.7, 15.9, 19], gap: .05, edge: 'metal frame, hinged', plate: 'polished', known: 'Size: H1559. Thickness inferred'},
  'screen-a': {says: 'Window of the closed promenade, A deck', shape: 'long', t: [9.5, 12.7, 15.9], gap: .6, edge: 'sash in a brass frame, let down by a handle', plate: 'polished', known: 'Size: photographs. Brass frames: wreck, NOAA 2003. Thickness inferred'},
  'side-b': {says: 'Window in the ship\'s side, B deck', shape: 'long', t: [9.5, 12.7, 15.9], gap: .4, edge: 'sash in a frame, sliding', plate: 'polished', known: 'Size: photographs. "Plate-glass windows in mahogany frames": sale of Olympic, 1935. Thickness inferred'},
  'house-cast': {says: 'Cast window, officers and front of A', shape: 'long', t: [19, 25.4, 25.4], gap: .03, edge: 'bronze casement and flap, screwed', plate: 'polished', known: 'Window of the officers\' quarters, raised in 2000: glass one inch thick'},
  'hall': {says: 'Window of the grand staircase hall', shape: 'long', t: [6.35, 9.5, 12.7], gap: .3, edge: 'putty and beads in a hinged frame', plate: 'polished', known: 'Size: plan and photographs. Two windows of Olympic\'s staircase kept in England have "heavy thick plate glass" with a green hue: 3/8 in inferred'},
  'room': {says: 'Outer window of a public room or a cabin in a deck house', shape: 'long', t: [6.35, 9.5, 12.7], gap: .5, edge: 'wooden or metal sash', plate: 'polished', known: 'Plate glass: sale of Olympic, 1935. Thickness inferred'},
  'bridge': {says: 'Window of the bridge front and wheelhouse', shape: 'long', t: [9.5, 12.7, 19], gap: .8, edge: 'wooden sash let down into the front', plate: 'polished', known: 'Size: photographs. Thickness inferred'},
  'inner': {says: 'Glass in inner doors and partitions', shape: 'long', t: [4.8, 6.35, 9.5], gap: .3, edge: 'beads in wood', plate: 'polished', frame: [.7, 2], known: 'Thickness inferred'},
  'leaded': {says: 'Leaded light, inside the outer window', shape: 'leads', t: [3.2, 3.2, 4.8], gap: .5, edge: 'lead cames on saddle bars, in wood', plate: 'rolled', frame: [.12, .5], known: 'The leads bend long before the glass breaks. The head is an estimate, no test was found'},
  'skylight': {says: 'Glass roof over the domes and skylights', shape: 'long', t: [6.35, 9.5, 12.7], gap: .2, edge: 'putty on iron or teak bars', plate: 'rolled', known: 'Size: drawn after the photographs from above. Rolled glass and thickness inferred'},
  'dome': {says: 'Dome over the staircase, iron and frosted glass', shape: 'dome', t: [4.8, 4.8, 6.35], gap: 1, edge: 'small panes in light wrought iron', plate: 'rolled', frame: [.5, 1.6], known: 'It bore no more than its own weight: the iron gives way first. An estimate'},
};

const lerp = (X, V, x) => { let i = 1; while (i < X.length - 1 && X[i] < x) i++; const s = (x - X[i - 1]) / (X[i] - X[i - 1]); return V[i - 1] + (V[i] - V[i - 1]) * s; };
// Correction for two pulls at once, equal: 1. At the edge of a plate one is far smaller; plate.py has all that in it.

/** B after 60 s under an even pressure q (Pa) on glass w by h metres (or a disc of diameter w), t metres thick. */
export function flaws(q, {w, h, round}, t, c = CASES.middle, plate = 'polished') {
  if (q <= 0) return 0; const by = c.by * (plate === 'rolled' ? .7 : 1);
  if (round) { // A disc on its edge, thin bending: exact, and the glass of side lights is thick enough for it.
    const R = w / 2, A = Math.PI * R * R, n = 60; let sum = 0;
    for (let i = 0; i < n; i++) { const r = (i + .5) / n, rad = 3 * q * R * R / (8 * t * t) * (3 + NU) * (1 - r * r), tan = 3 * q * R * R / (8 * t * t) * ((3 + NU) - (1 + 3 * NU) * r * r); let f = 0; for (let a = 0; a < 30; a++) { const o = (a + .5) * Math.PI / 60; f += (tan * Math.cos(o) ** 2 + rad * Math.sin(o) ** 2) ** c.m; } sum += f / 30 * 2 * r / n * A; }
    return c.k * sum / by ** c.m;
  }
  const a = Math.min(w, h), b = Math.max(w, h), A = a * b, Q = Math.log(q * A * A / (E * t ** 4)), key = c.m === 6 ? 'm6' : 'm7', ratio = Math.min(4, b / a);
  const J = Q < LN[0] ? lerp(T.ratios, T[key].map(v => v[0]), ratio) + c.m * (Q - LN[0]) : lerp(T.ratios, T[key].map(v => lerp(LN, v, Q)), ratio);
  return c.k * Math.exp(J) * (E * t * t / A) ** c.m * A / by ** c.m;
}
/** Highest pull in the glass under an even pressure, Pa. */
export function pull(q, {w, h, round}, t) {
  if (round) return 3 * (3 + NU) / 8 * q * (w / 2 / t) ** 2;
  const a = Math.min(w, h), b = Math.max(w, h), A = a * b, Q = Math.log(q * A * A / (E * t ** 4)), s = lerp(T.ratios, T.top.map(v => Math.exp(Q < LN[0] ? Math.log(v[0]) + Q - LN[0] : lerp(LN, v.map(Math.log), Q))), Math.min(4, b / a)); return s * E * t * t / A;
}
/** Even pressure held for `secs` at which a share p of the panes has broken, Pa. */
export function breaks(p, size, t, c = CASES.middle, plate, secs = 60) {
  const want = -Math.log(1 - p) * (60 / secs) ** (c.m / TIRE); let lo = 1, hi = 1e8; for (let i = 0; i < 60; i++) { const q = Math.sqrt(lo * hi); if (flaws(q, size, t, c, plate) < want) lo = q; else hi = q; } return Math.sqrt(lo * hi);
}

// Water that stands `out` over the foot of the pane on one side and `in` on the other, pane h high: the even
// pressure that strains the glass as much, in metres of water. Weighed by the bulge of the plate, and more for
// water that covers only the foot (plate.py, `uneven`).
const PART = [.2, .4, .7, 1, 1.5, 3], MORE = [2.2, 1.69, 1.21, 1.065, 1.017, 1.003];
export function weigh(out, into, h) {
  const one = v => { let s = 0; for (let i = 0; i < 24; i++) { const z = (i + .5) / 24; s += Math.max(0, v / h - z) * Math.sin(Math.PI * z); } return s / 24 * Math.PI / 2 * h; };
  const hi = Math.max(out, into), lo = Math.min(out, into); if (hi <= 0) return 0; const even = one(hi) - one(Math.max(0, lo));
  const part = Math.min(3, Math.max(.2, (hi - Math.max(0, lo) * .5) / h)); return Math.sign(out - into) * even * (lo > 0 ? 1 : lerp(PART, MORE, part));
}

/** Area in m2 through which a shut pane leaks, by the joint round it. */
export const joint = (kind, {w, h, round}) => (round ? Math.PI * w : 2 * (w + h)) * KINDS[kind].gap / 1000;
/** Litres a minute through that joint with water `head` m deep over it. */
export const leaks = (kind, size, head) => .62 * joint(kind, size) * Math.sqrt(2 * G * head) * 60000;

// A number from 0 to 1 that belongs to a place, the same every night. By the name and the place, not by the
// order in the list, so that a pane keeps its strength when others are added.
export function lot(name, salt = 0) { let h = 2166136261 ^ salt; for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return ((h >>> 0) + .5) / 4294967296; }
// Head at which the frame goes, m, from the two ends of its spread.
const Z9 = 1.2816, quant = p => { // normal quantile, by bisection of a good erf
  const cdf = x => { const t = 1 / (1 + .2316419 * Math.abs(x)), d = .3989423 * Math.exp(-x * x / 2), q = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - q : q; }; let a = -6, b = 6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (cdf(m) < p) a = m; else b = m; } return (a + b) / 2; };
export const frameHead = (kind, p) => { const f = KINDS[kind].frame; if (!f) return Infinity; const m = (Math.log(f[0]) + Math.log(f[1])) / 2, s = (Math.log(f[1]) - Math.log(f[0])) / 2 / Z9; return Math.exp(m + s * quant(p)); };

/** Head of even load, m, at which a share p of the panes of a kind is gone after `secs`. */
export function gone(p, kind, size, c = CASES.middle, secs = 60) {
  const k = KINDS[kind], glass = k.shape === 'leads' || k.shape === 'dome' ? Infinity : breaks(p, size, k.t[c.thick] / 1000, c, k.plate, secs) / (RHO * G); return Math.min(glass, frameHead(kind, p));
}
