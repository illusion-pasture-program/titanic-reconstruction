// One stall of a urinal in a gentlemen's lavatory: a round-backed stall of white ware between marble
// cheeks, a slatted stand of teak before it, a flush pipe with its valve. crew/props/urinal-stall.md.
// Axes: x out of the wall, y to the right of whoever faces it. Origin on the floor at the wall.
import {both, range} from '../trades/lower-kit.mjs';
import {lathe, pipe, sides, clip, wheel, wheelTurns, WARE, PLATE, PAINT, VOID} from './_sanitary.mjs';

const W = .635, H = 1.07, D = .34, C = .165, R = .235, V = [.052, 0, 1.235];
export default {
  name: 'urinal-stall', label: 'Stall of a urinal', status: 'maker', ship: 'Titanic', mount: 'floor',
  evidence: 'White Star plan of first-class accommodation, December 1911: rounded stalls with a slatted stand before them, two to a gentlemen’s lavatory on A to E; catalogues of Doulton, 1904, and Shanks for size and form (briefs/gaps-wash.md)',
  note: 'No picture of one on Titanic or Olympic is known. From the plan: place, number, round back, slats. From the catalogues: centres 2 ft 1 in, height 3 ft 6 in, marble cheeks, grating at the foot. Flushed with sea water by hand, inferred.',
  budget: 2600, wear: 0, solid: true, material: WARE, options: {form: 'plain', left: true, right: true}, forms: {near: {with: {form: 'near'}, at: 1.2, budget: 7600}, far: {with: {form: 'far'}, at: 6, budget: 520}},
  joints: {sc: [V[0], -.090, V[2]], waste: [.200, 0, 0]}, look: [.2, 0, .6], moving: {flush: wheelTurns([V[0] + .024, 0, V[2]], [1, 0, 0])},
  photos: [],
  draw(g, p) {
    const {form, left, right} = p.with, far = form === 'far', near = form === 'near', n = near ? 20 : far ? 5 : 10, w = W / 2; g.step = 9;
    // The hollow: half a circle behind, straight sides before, a lip in front, and a floor that falls to the outlet.
    const arc = (r, z, out = 0) => range(-1, 1, n).map(t => { const q = Math.PI / 2 * t; return [C - r * .60 * Math.cos(q) + out, r * Math.sin(q), z]; }), line = (r, z, x1) => [[x1, -r, z], ...arc(r, z), [x1, r, z]];
    g.mat(WARE); const X = D - .025, rows = [line(R - .050, .050, X), line(R - .020, .085, X), line(R, .14, X), line(R, H - .16, X), line(R - .012, H - .075, X - .02), line(R - .060, H - .022, X - .055), line(R - .13, H - .004, X - .09)]; g.loft(far ? [rows[0], rows[2], rows[3], rows[5], rows[6]] : rows, {both: far});
    g.fill(rows[0].map(([x, y]) => [x, y]).reverse(), ([x, y]) => [x, y, .050], {step: 9});
    // Its front: flat ware to the cheeks, rounded where it turns in.
    for (const k of [-1, 1]) { const y0 = k * R, y1 = k * (w - .008); g.box([X - .012, Math.min(y0, y1), .0], [X, Math.max(y0, y1), H - .06], {bevel: far ? 0 : .004, skip: '-x-z'}); }
    g.box([.004, -w + .008, H - .06], [X, w - .008, H], {bevel: far ? 0 : .008, skip: '-x'}); g.box([X - .014, -w + .008, .0], [X, w - .008, .072], {bevel: far ? 0 : .006, skip: '-z'});
    // Grating over the outlet.
    if (!far) { g.mat(PLATE); lathe(g, [.200, 0, .0525], [0, 0, 1], [[.046, 0], [.044, .004], [.034, .005]], near ? 20 : 10); g.mat(VOID); lathe(g, [.200, 0, .0530], [0, 0, 1], [[.035, 0], [.0005, .0003]], near ? 20 : 10); g.mat(PLATE); for (const y of [-.021, -.007, .007, .021]) g.tube([[.200 - .030, y, .0565], [.200 + .030, y, .0565]], .0024, near ? 6 : 3); }
    // Marble cheeks, shared with the next stall.
    g.mat('store/marble-white'); for (const [k, on] of [[-1, left], [1, right]]) if (on) g.box([.003, k * w - .012, .0], [D + .150, k * w + .012, H + .18], {bevel: far ? 0 : .004, skip: '-x-z'}); g.box([.003, -w + .012, H], [.022, w - .012, H + .18], {bevel: 0, skip: '-x-z'});
    // Flush: feed from the left, valve, pipe down to the spreader under the hood.
    g.mat(PAINT); pipe(g, [[V[0], -.090, V[2]], [V[0], -.022, V[2]]], .0135, form); g.mat(PLATE); lathe(g, [V[0], -.032, V[2]], [0, 1, 0], [[.014, 0], [.022, .006], [.025, .032], [.022, .058], [.0005, .064]], sides(form, 16, 8, 4)); wheel(g, p, 'flush', [V[0] + .024, 0, V[2]], [1, 0, 0], .028, form, {stem: .038});
    pipe(g, [[V[0], 0, V[2] - .018], [V[0], 0, H - .010]], .0125, form); if (!far) { lathe(g, [V[0], 0, H + .008], [0, 0, 1], [[.026, -.008], [.025, -.004], [.014, .002]], near ? 16 : 8); lathe(g, [V[0] + .010, 0, H - .055], [.5, 0, -1], [[.012, 0], [.016, .006], [.034, .018], [.030, .022], [.0005, .020]], near ? 16 : 8); }
    // The slatted stand of the plan, on two bearers.
    g.mat('store/teak-scrubbed'); const x0 = D + .010, x1 = x0 + .44, s = far ? 3 : 7, pitch = (x1 - x0) / s; both(k => g.box([x0 + .02, k * .19 - .018, 0], [x1 - .02, k * .19 + .018, .026], {bevel: 0, skip: '-z'})); for (let i = 0; i < s; i++) g.box([x0 + i * pitch, -w + .025, .026], [x0 + (i + 1) * pitch - (far ? .02 : .016), w - .025, .046], {bevel: near ? .0025 : 0});
    clip(g, [V[0], 0, H + .10], .0125, 'z', form, .022);
  },
};
