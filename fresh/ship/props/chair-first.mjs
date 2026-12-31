// The side chair of the ordinary first-class cabins: square tapered legs, a bowed head rail, a back
// of thin crossing curves, a dark woven seat. The Shipbuilder 1911, Fig. 111 (C 15) and Fig. 109
// (C 9), Olympic. crew/props/chair-first.md.
//
// Axes: x out of its front, y to the right of whoever faces it. Origin on the floor under the middle of the seat.
import {place} from '../core.mjs';
import {both, box, range, surface} from '../trades/lower-kit.mjs';
import {board, leg, line, arc} from './_first-joinery.mjs';

const SEAT = .455, HEAD = .905, F = .205, B = -.205, WF = .225, WB = .195, LEAN = .13;
export default {
  name: 'chair-first', label: 'Side chair of a first-class cabin',
  evidence: 'The Shipbuilder 1911, Figs 109 and 111 (Olympic, C 9 and C 15)', status: 'sister', ship: 'Olympic',
  note: 'Seen: legs, seat rail, head rail, the crossing curves of the back, the checked weave of the seat. Read by eye against the table beside it, to about .02. Inferred: wood, rake of the back, what the seat is made of.',
  mount: 'floor', budget: 1500, wear: 2, solid: true, material: 'store/mahogany-dark',
  options: {form: 'plain', seat: 'rep-green'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 4200}, far: {with: {form: 'far'}, at: 6, budget: 190}},
  look: [0, 0, .55],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_111.jpg', crop: [1210, 1320, 1880, 2230], note: 'Olympic, Fig. 111', light: 'day', points: [
    [F, -WF, SEAT, 1240, 1915], [F, WF, SEAT, 1665, 2010], [B, WB, SEAT, 1775, 1830], [B, -WB, SEAT, 1500, 1800], [B - .066, WB, HEAD - .01, 1835, 1395], [B - .066, -WB, HEAD - .01, 1520, 1350]]}, {file: '../cleanTitanic2/evidence/magazine/figures/p0289_fig_109.jpg', crop: [680, 1090, 1230, 1900], note: 'Olympic, Fig. 109', light: 'day'}],
  draw(g, p) {
    const {form, seat} = p.with, near = form === 'near', far = form === 'far', wood = 'store/mahogany-dark'; g.step = 9; g.mat(wood);
    both(s => leg(g, F - .019, s * (WF - .019), SEAT - .012, .046, .030, form));
    // The head of each front leg closes the corner of the seat frame.
    if (!far) both(s => box(g, F - .0425, s * (WF - .019) - .0235, SEAT - .034, F + .0045, s * (WF - .019) + .0235, SEAT - .006, .002));
    // Back legs run on upward and lean back.
    both(s => { const y = s * (WB - .017), P = [[B - .030, 0], [B + .005, .20], [B + .014, SEAT - .04], [B - .010, SEAT + .10], [B - .066, HEAD]], h = .014, d = .017; g.loft(P.map(([x, z]) => [[x + d, y - h, z], [x + d, y + h, z], [x - d, y + h, z], [x - d, y - h, z]]), {closeU: true, creaseCol: [0, 1, 2, 3], creaseRow: [2]}); });
    // Seat rails, then the seat with a slight crown.
    const z = SEAT - .062, t = SEAT - .012; box(g, F - .030, -WF + .012, z, F - .003, WF - .012, t, 0); box(g, B - .002, -WB + .02, z, B + .020, WB - .02, t, 0);
    both(s => { const a = [B + .01, s * (WB - .006)], b = [F - .02, s * (WF - .004)], P = s > 0 ? [b, a] : [a, b]; g.quad([P[0][0], P[0][1], z], [P[1][0] - P[0][0], P[1][1] - P[0][1], 0], [0, 0, t - z], {step: 9}); g.quad([P[1][0], P[1][1] - s * .022, z], [P[0][0] - P[1][0], P[0][1] - P[1][1], 0], [0, 0, t - z], {step: 9}); g.quad([a[0], a[1] - (s > 0 ? .022 : 0), z], [0, .022, 0], [b[0] - a[0], b[1] - a[1], 0], {step: 9}); });
    const L = F - B - .004, S = (u, v) => { const k = u / L, w = WB + .001 + (WF - WB) * k, q = v / (2 * WF), rim = Math.min(1, Math.min(k, 1 - k, q, 1 - q) * 14); return [B + .002 + u, -w + 2 * w * q, t + .010 * Math.sqrt(rim) + .008 * (1 - (2 * k - 1) ** 2) * (1 - (2 * q - 1) ** 2)]; };
    surface(g, `store/${seat}`, S, L, 2 * WF, far ? 1 : near ? 10 : 6, far ? 1 : near ? 10 : 6);
    // A flat border round the cushion, as in Fig. 111.
    g.mat(wood); if (!far) box(g, F - .012, -WF + .036, t, F - .002, WF - .036, t + .008, .002);
    // The back: a frame of its own, leaning with the posts.
    g.at(place(B - .011, 0, SEAT + .075, 0, {tilt: -LEAN}), () => {
      g.mat(wood); const w = WB - .028, H = HEAD - SEAT - .075, y = range(-1, 1, far ? 2 : 10), crest = u => H + .004 + .030 * (1 - Math.min(1, Math.abs(u) * 1.35) ** 2), foot = u => H - .062 + .014 * (1 - Math.min(1, Math.abs(u) * 1.35) ** 2);
      board(g, [...y.map(u => [u * (w + .006), foot(u)]), ...[...y].reverse().map(u => [u * (w + .006), crest(u)])], -.013, .009, {back: true}); box(g, -.011, -w - .004, .010, .009, w + .004, .042, far ? 0 : .002);
      if (far) { both(s => box(g, -.004, s * .045 - .012, .042, .004, s * .045 + .012, H - .05, 0)); return; }
      // Two pairs of curves: in each pair one bends in and one out, and they cross near both ends.
      const n = near ? 14 : 7, top = H - .044, r = .0080;
      const bow = (a, b, q) => { const c = range(0, 1, n).map(u => [a * (1 - Math.sin(Math.PI * u)) + b * Math.sin(Math.PI * u), .040 + (top - .040) * u]); board(g, [...c.map(([y, z]) => [y + r, z]), ...[...c].reverse().map(([y, z]) => [y - r, z])], -.006 + q, .004 + q, {back: true}); };
      for (const [a, b, q] of [[-.088, -.018, 0], [.088, .018, 0], [-.030, -.066, .0012], [.030, .066, -.0012]]) bow(a, b, q);
    });
  },
};
