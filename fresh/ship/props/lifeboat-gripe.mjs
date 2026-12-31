// The gripe of a boat: a flat bar hooked over the gunwale, three links of chain, a
// screw to set it up, and an eye in the deck. One near each end, inboard.
// Evidence: crew/props/lifeboat.md, "Where they hang".
//
// Axes as the chock's: x inboard, y along the ship, z up from the deck; the origin
// on the deck under the boat's keel. The boat stands `STATION` along her length.
import {BOATS, Lines, evenly, ringOf, mix} from './_lifeboat.mjs';
import {KEEL} from './lifeboat-chock.mjs';
import {works} from '../works.mjs';

// Six feet read on the deck in Rau's plate: 4.1, 4.3 and 3.5 apart at boats 13, 11 and 9,
// so about 2.0 from the middle. It was 2.70, set so that the number could be read.
export const STATION = 2.0;
const B = new Lines(BOATS.lifeboat), U = B.u(STATION), EDGE = B.at(U, 1), GUN = [EDGE[1] + .050, KEEL + EDGE[2]], FOOT = [GUN[0] + .10, 0];
const SLOPE = Math.atan2(.10, GUN[1]) * 180 / Math.PI; // it stands so much out of plumb, its foot inboard
const at = t => [mix(GUN[0], FOOT[0], t), 0, mix(GUN[1], 0, t)], low = z => at(1 - z / GUN[1]);

export default {
  name: 'lifeboat-gripe', label: 'Gripe of a lifeboat',
  evidence: 'Rau, Olympic, June 1911: two in the foreground, whole length. Lowe, American inquiry, day 5: the gripes were let go. st0394, Titanic, 11 April 1912: one beside the after boats',
  status: 'sister', ship: 'Olympic',
  note: 'Bar, links, screw and eye are Olympic’s in Rau. Lengths are read by eye beside the boat. The hook over the gunwale lies under the cover in the picture and is inferred.',
  mount: 'floor', budget: 1400, wear: 2, material: 'store/gloss-white',
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 12, budget: 90}},
  look: [2.6, -1.4, 1.2],
  // Slacked and unhooked it lies down inboard on the deck, about its eye.
  works: works({
    parts: {bar: {turn: [0, 1, 0], at: [FOOT[0], 0, .055]}},
    driver: {part: 'bar', unit: 'degrees', from: 0, to: 85.5 + SLOPE, rest: 0, secs: 3, by: 'hand, once its screw is slacked'},
    touch: [['bar', 'frame', 'its shackle in the eye', {at: [FOOT[0], 0, .05], r: .13}]],
  }),
  photos: [{file: 'found/stairs/rau-olympic-boat-deck.jpg', crop: [3480, 2000, 3680, 2560], note: 'Olympic, June 1911', light: 'day'}],
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 3 : 7, top = GUN[1] + .035, WHITE = 'store/gloss-white', bar = (a, b, w, t) => { const P = low(a), Q = low(b); g.loft([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([y, x]) => [P, Q].map(c => [c[0] + x * t, y * w, c[2]])), {creaseRow: [1, 2, 3], flip: true}); };
    p.move('bar', () => {
    g.mat(WHITE);
    // The bar, and its hook over the gunwale and the hem of the cover.
    bar(GUN[1] + .02, 1.02, .022, .005);
    g.tube([[GUN[0] - .13, 0, top - .02], [GUN[0] - .10, 0, top], [GUN[0] - .02, 0, top + .002], [GUN[0], 0, GUN[1]]], .008, far ? 3 : 6, {caps: true});
    if (far) { const a = low(1.02), b = low(.03); g.tube([a, b], .014, 3); return; }
    const link = (z, l, r, across) => { const c = low(z); g.tube([...ringOf(0, 0, 1, 14), [1, 0]].map(([a, b]) => across ? [c[0], a * r, c[2] + b * l] : [c[0] + a * r, 0, c[2] + b * l]), .0075, 6); };
    link(1.00, .045, .024, false); link(.925, .048, .024, true); link(.85, .048, .024, false); link(.775, .048, .024, true);
    // The screw: an open frame, its two bolts, a shackle and the eye.
    const a = low(.735), b = low(.40), side = s => evenly(0, 1, 4).map(t => { const c = low(mix(.735, .40, t)); return [c[0], s * .024 * Math.min(1, 6 * Math.min(t, 1 - t) + .45), c[2]]; });
    for (const s of [1, -1]) g.tube(side(s), .009, 6, {caps: true});
    for (const c of [low(.73), low(.405)]) g.tube([[c[0], 0, c[2] - .02], [c[0], 0, c[2] + .02]], .017, 8, {caps: true});
    g.mat('store/steel-forged'); g.tube([low(.76), low(.62)], .009, n, {caps: true}); g.tube([low(.50), low(.16)], .009, n, {caps: true});
    g.mat(WHITE); link(.125, .046, .024, true);
    }); if (far) return; g.mat(WHITE);
    const f = low(.05); g.tube([...ringOf(0, 0, .026, 12, -90, 270), [0, -.026]].map(([x, z]) => [f[0] + x, 0, f[2] + .012 + z]), .009, 6); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [FOOT[0], 0, 0], flip: false}, () => g.turn([[.062, 0], [.060, .009], [.02, .014], [.001, .014]], 14));  },
};
