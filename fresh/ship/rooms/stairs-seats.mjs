// Seats of the entrance halls, each about its own middle and facing +x.
// Sizes: the seats marked on the furnished plan. Forms: The Shipbuilder 1911,
// Fig. 73, where wicker tubs stand on the tiles and a long seat by the wall.
import {mix} from '../core.mjs';
import {range} from './stairs-sculpt.mjs';

// Plan of a tub: a round back and arms that run forward.
function wrap(w, d, n = 24) {
  const R = w / 2, x0 = -d / 2 + R;
  return range(-1, 1, n).map(t => { const q = t * 1.35; return Math.abs(q) <= 1 ? [x0 - R * Math.cos(q * Math.PI / 2), R * Math.sin(q * Math.PI / 2)] : [mix(x0, d / 2, (Math.abs(q) - 1) / .35), Math.sign(q) * R]; });
}
export function wicker(g) {
  const w = .594, d = .588, P = wrap(w - .05, d - .04), n = P.length - 1, c = [0, 0];
  const head = i => mix(.63, .82, Math.cos(Math.min(1, Math.abs(i / n * 2 - 1) * 1.15) * Math.PI / 2) ** 1.3), out = (p, k) => [mix(c[0], p[0], k), mix(c[1], p[1], k)];
  g.mat('wicker');
  const shell = k => range(0, 1, 6).map(t => P.map((p, i) => { const z = mix(.05, head(i), t), f = k * (1 + .10 * Math.max(0, z - .4) - .05 * Math.max(0, .4 - z)); return [...out(p, f), z]; }));
  g.loft(shell(1.02), {flip: true, uv: (i, j) => [j * .055, i * .14]}); g.loft(shell(.95), {uv: (i, j) => [j * .055, i * .14]});
  // Rolled rim that runs down the front of the arms.
  const rim = P.map((p, i) => [...out(p, .985 * (1 + .10 * Math.max(0, head(i) - .4))), head(i)]), a = rim[0], b = rim.at(-1);
  g.tube([[a[0] + .002, a[1], .06], [a[0] + .012, a[1], .35], [a[0] + .010, a[1], a[2] - .05], ...rim, [b[0] + .010, b[1], b[2] - .05], [b[0] + .012, b[1], .35], [b[0] + .002, b[1], .06]], .021, 7);
  g.tube(P.map(p => [...out(p, .98), .055]), .018, 6);
  g.quad([d / 2 - .03, -w / 2 + .04, .05], [0, w - .08, 0], [0, 0, .33], {step: .2}); g.tube([[d / 2 - .025, -w / 2 + .03, .38], [d / 2 - .015, 0, .38], [d / 2 - .025, w / 2 - .03, .38]], .017, 6);
  g.mat('stairsRose');
  const ring = [...P.map(p => out(p, .93)), [d / 2 - .03, w / 4], [d / 2 - .02, 0], [d / 2 - .03, -w / 4]], at = (k, z) => ring.map(p => [p[0] * k, p[1] * k, z]);
  g.loft([at(.96, .37), at(1, .39), at(1, .425), at(.95, .45), at(.7, .468), at(.35, .475), at(.01, .477)], {closeU: true, flip: true});
  g.mat('wicker'); for (const [x, y] of [[.23, .23], [.23, -.23], [-.20, .20], [-.20, -.20]]) g.tube([[x, y, .06], [x, y, 0]], .018, 6, {caps: true});
}
export function settee(g) {
  const w = 1.47, d = .59, h = .98, x0 = -d / 2, x1 = d / 2;
  g.mat('stairsRose');
  // Sprung seat and a back in three swells.
  g.box([x0 + .06, -w / 2 + .07, .20], [x1 - .02, w / 2 - .07, .36], {bevel: .015});
  const pads = 3, W = (w - .16) / pads;
  for (let i = 0; i < pads; i++) {
    const a = -w / 2 + .08 + W * i, pad = (u, v) => Math.sin(Math.max(.02, Math.min(.98, u)) * Math.PI) ** .35 * Math.sin(Math.max(.02, Math.min(.98, v)) * Math.PI) ** .35, N = 8;
    g.loft(range(0, 1, N).map(v => range(0, 1, N).map(u => [mix(x0 + .13, x1, v), a + W * u, .36 + .10 * pad(u, v)])), {flip: true});
    g.loft(range(0, 1, N).map(v => range(0, 1, N).map(u => [x0 + .16 - .09 * v + .06 * pad(u, v), a + W * u, mix(.42, h - .06, v)])), {});
  }
  g.box([x0 + .01, -w / 2 + .06, .30], [x0 + .10, w / 2 - .06, h - .05], {bevel: .012});
  for (const e of [-1, 1]) { const y = e * (w / 2 - .06); g.box([x0 + .06, y - .045, .22], [x1 - .05, y + .045, .60], {bevel: .012}); g.tube([[x0 + .05, y, .62], [0, y, .625], [x1 - .03, y, .61]], .058, 10, {caps: true}); }
  // Oak frame: a rail on short turned legs and a shaped top.
  g.mat('stairsOakDark');
  g.box([x0 + .03, -w / 2 + .02, .155], [x1, w / 2 - .02, .205], {bevel: .008});
  g.mould([[.03, -.06], [.034, -.02], [.026, .0], [.0, .012], [-.026, .0], [-.034, -.02], [-.03, -.06]], range(-1, 1, 10).map(t => [x0 + .05, t * (w / 2 - .05), h - .02 + .03 * Math.cos(t * Math.PI / 2)]), {step: .4});
  for (const [x, y] of [[x1 - .05, w / 2 - .08], [x1 - .05, -w / 2 + .08], [x1 - .05, 0], [x0 + .09, w / 2 - .08], [x0 + .09, -w / 2 + .08]]) g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x, y, 0], flip: false}, () => g.turn([[.016, 0], [.026, .012], [.026, .030], [.016, .045], [.022, .10], [.030, .130], [.030, .158]], 10));
}
