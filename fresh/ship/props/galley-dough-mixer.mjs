// Electric dough mixer: an iron trough between two cast frames, a blade on its shaft, gear wheels
// under a guard, a motor on the bed plate and a belt. crew/props/galley-plant.md.
import {thing, guess, GREY, STEEL, TIN, IRON, BRASS, RUBBER, bx, across, range} from './_galley.mjs';

export default thing({
  name: 'galley-dough-mixer', label: 'Electric dough mixer', ...guess('Shipbuilder 1911, p. 101 and 103: dough mixers driven by electric motors; Paul Lee’s plans of D and F (modern) give their places; no picture found'), material: GREY, budget: 2400, away: 8, solid: true,
  note: 'Form of the Z-blade mixers sold to bakeries about 1910, such as those of Werner, Pfleiderer & Perkins.', options: {}, joints: {power: [-.3, .62, .3]}, look: [.2, 0, .8],
  moving: {blade: {how: 'turn', axis: [0, 1, 0], at: [.05, 0, .84], from: 0, to: 360, rest: 40}},
  body(g, _, n, p) {
    g.mat(GREY); bx(g, -.42, -.66, 0, .42, .66, .07, .01); for (const y of [-.44, .26]) { const S = [[-.38, .07], [-.24, .07], [.05, .42], [.30, .07], [.42, .07], [.30, .62], [.30, .98], [-.18, .98], [-.18, .62]]; for (const [o, f] of [[0, false], [.05, true]]) g.fill(S, ([x, z]) => [x, y + o, z], {step: 9, flip: f}); S.forEach((a, i) => { const b = S[(i + 1) % S.length]; g.quad([a[0], y, a[1]], [b[0] - a[0], 0, b[1] - a[1]], [0, .05, 0]); }); }
    // Trough: a half round below, open above.
    const A = [...range(0, Math.PI, 7 * n).map(a => [.05 + .30 * Math.cos(a + Math.PI), .84 - .30 * Math.sin(a)]).reverse()], P = [[.35, 1.12], ...A, [-.25, 1.12]]; g.mat(GREY); g.loft([-.39, .26].map(y => P.map(([x, z]) => [x, y, z])), {flip: true}); g.mat(TIN); g.loft([-.385, .255].map(y => P.map(([x, z]) => [.05 + (x - .05) * .96, y, z < .84 ? .84 + (z - .84) * .96 : z])), {}); for (const [y, f] of [[-.39, false], [.26, true]]) { g.mat(GREY); g.fill(P, ([x, z]) => [x, y, z], {step: 9, flip: !f}); g.mat(TIN); g.fill(P, ([x, z]) => [x, y + (f ? -.004 : .004), z], {step: 9, flip: f}); }
    g.mat(STEEL); for (const [a, b, c, d] of [[.34, -.40, .37, .27], [-.27, -.40, -.24, .27]]) bx(g, a, b, 1.10, c, d, 1.13, .004, '');
    p.move('blade', () => { g.mat(STEEL); across(g, .05, -.50, .84, [[.0005, 0], [.022, 0], [.022, .92], [.0005, .92]], 6 * n); for (const s of [-1, 1]) bx(g, .05 + s * .06, s > 0 ? -.06 : -.36, .82, .05 + s * .24, s > 0 ? .22 : -.10, .86, .012, ''); g.mat(IRON); across(g, .05, .34, .84, [[.0005, 0], [.23, 0], [.23, .05], [.19, .05], [.18, .02], [.05, .02], [.05, .06], [.0005, .06]], 14 * n); });
    g.mat(IRON); across(g, -.24, .345, .70, [[.0005, 0], [.075, 0], [.075, .04], [.0005, .04]], 9 * n); g.mat(GREY); bx(g, -.02, .40, .60, .12, .43, 1.08, .004, '');
    g.mat(GREY); across(g, -.24, .34, .24, [[.0005, 0], [.10, .01], [.14, .04], [.14, .24], [.10, .28], [.0005, .285]], 9 * n); bx(g, -.34, .38, .07, -.14, .60, .14, 0); g.mat(STEEL); across(g, -.24, .28, .24, [[.0005, 0], [.05, 0], [.05, .055], [.0005, .055]], 8); g.mat(RUBBER); for (const s of [-1, 1]) g.quad([-.24 + s * .05, .29, .24], [0, .035, 0], [s * .02, 0, .46]); g.mat(BRASS); bx(g, .30, -.30, .72, .304, -.16, .78, 0, '-x');
  },
  far(g, _, p) { g.mat(GREY); bx(g, -.25, -.44, .5, .35, .31, 1.12, 0); bx(g, -.38, -.62, 0, .40, .62, .07, 0); for (const y of [-.42, .28]) bx(g, -.2, y - .025, .07, .3, y + .025, .5, 0, '-z+z'); bx(g, -.36, .34, .07, -.10, .60, .38, 0); p.move('blade', () => { g.mat(STEEL); bx(g, -.12, .32, .66, .22, .36, 1.02, 0, '-y-z'); }); },
});
