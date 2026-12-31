// The lamp on the walls of the deck houses: a thick round glass in an iron ring that
// looks straight out from the wall, the ring held off by small white arms. By the
// officers' house and the gymnasium a white sheet stands over the top and down the
// FORWARD side, open aft and below: it keeps the light from the bridge. Evidence and
// what each picture shows: st0403 (Titanic, 2.7 mm to a dot at the lamp), st0400
// (Titanic) and H1523 (Olympic) for the screen; Rau (Olympic) and st0256 (Titanic) for
// the lamp hung from a bent pipe.
//
// Metres. x out of the wall, y along it, z up; the origin on the wall behind the
// middle of the glass. `hand` is the side of y on which the screen comes down.
import {place} from '../core.mjs';

const TAU = Math.PI * 2, range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const IRON = 'store/iron-japanned~2', WHITE = 'store/gloss-white~1';
export const GLASS = {r: .105, ring: .130, off: .165};
export const SCREEN = {top: .152, side: .165, round: .135, foot: -.125, out: .245, back: 0};
const N = {near: {round: 40, small: 12, bend: 10}, plain: {round: 24, small: 8, bend: 6}, far: {round: 10, small: 4, bend: 3}};
const outward = place(0, 0, 0, 0, {tilt: Math.PI / 2});

export default {
  name: 'deck-wall-lamp', label: 'Lamp on the wall of a deck house',
  evidence: 'st0403 and st0400 (Titanic) and H1523 (Olympic) with the screen; Rau (Olympic) and st0256 (Titanic) with the bent pipe', status: 'photograph',
  note: 'Outline and places from the photographs. Inferred: the depth of the case, the screws, and what stands behind the glass.',
  mount: 'wall', up: 2.15, budget: 2600, wear: 1, material: IRON,
  options: {form: 'plain', screen: false, pipe: false, hand: 1},
  forms: {near: {with: {form: 'near'}, at: 1.5}, far: {with: {form: 'far'}, at: 10}},
  look: [.16, 0, 0],
  draw(g, p) {
    const n = N[p.with.form], far = p.with.form === 'far', {r, ring, off} = GLASS, h = p.with.hand;
    // Case, ring and glass.
    g.mat(IRON); g.at(outward, () => {
      g.turn(far ? [[0, .07], [.10, .08], [.115, .15], [ring, .155], [ring, .17], [r, .182]] : [[0, .068], [.066, .070], [.094, .080], [.110, .100], [.114, .148], [ring - .002, .150], [ring, .156], [ring, .168], [ring - .008, .178], [r, .182], [r - .002, .174]], n.round);
      if (!far) for (let i = 0; i < 3; i++) { const t = i / 3 * TAU + .5; g.at(place(.121 * Math.cos(t), .121 * Math.sin(t), .175), () => g.turn([[.009, 0], [.009, .006], [.005, .010], [0, .011]], 6)); }
      // By day the glass is pale in all of them: clear, before a white dish with the bulb in it.
      g.mat('store/enamel-white'); g.turn([[r - .001, .168], [r * .8, .150], [.034, .140], [0, .140]], n.round);
      g.mat('bulkhead'); g.turn([[.022, .139], [.034, .152], [.034, .164], [.020, .176], [0, .179]], Math.max(8, n.round / 2));
      if (!far) { g.mat('store/glass-clear'); g.turn(range(0, Math.PI / 2, 5).map(t => [Math.max(0, (r - .001) * Math.cos(t)), .174 + .036 * Math.sin(t)]), n.round); }
    });
    g.mat(WHITE);
    if (p.with.pipe) {
      // Hung from above: the pipe leaves the wall, bends over and comes down on the case.
      const bend = range(0, Math.PI / 2, n.bend).map(t => [.055 + .055 * Math.sin(t), 0, .215 - .055 * (1 - Math.cos(t))]);
      g.tube([[0, 0, .215], ...bend, [.110, 0, .10]], .015, n.small); g.tube([[0, 0, .215], [.010, 0, .215]], .034, n.round / 2, {caps: true});
      if (!far) g.tube([[.110, 0, .135], [.110, 0, .105]], .021, n.small, {caps: true});
    } else g.tube([[0, 0, .02], [.075, 0, .02]], .022, n.small);
    // An arm to the side away from the bridge, on a palm, and a bracket below.
    const s = -h; g.box([0, s * .185 - .022, .035], [.007, s * .185 + .022, .115], {bevel: far ? 0 : .002});
    g.tube([[.004, s * .185, .075], [.085, s * .185, .075], [.120, s * .150, .070], [.128, s * .105, .058]], .0085, n.small);
    g.box([0, -.022, -.185], [.007, .022, -.110], {bevel: far ? 0 : .002}); g.tube([[.004, 0, -.150], [.070, 0, -.150], [.118, 0, -.108]], .0085, n.small);
    if (!far) for (const [y, z] of [[s * .185, .047], [s * .185, .103], [0, -.174], [0, -.121]]) g.at({...outward, o: [.007, y, z]}, () => g.turn([[.006, 0], [.004, .003], [0, .004]], 6));
    if (!p.with.screen) return;
    const S = SCREEN, line = [[S.back, S.top], [S.side - S.round, S.top], ...range(0, Math.PI / 2, n.bend).slice(1).map(t => [S.side - S.round + S.round * Math.sin(t), S.top - S.round + S.round * Math.cos(t)]), [S.side, S.foot]].map(([u, v]) => [h * u, v]);
    g.loft([.002, S.out].map(x => line.map(([u, v]) => [x, u, v])), {both: true});
    if (!far) { g.tube(line.map(([u, v]) => [S.out, u, v]), .0035, 5, {caps: true}); for (const e of [line[0], line.at(-1)]) g.tube([[.002, ...e], [S.out, ...e]], .003, 5); }
  },
};
