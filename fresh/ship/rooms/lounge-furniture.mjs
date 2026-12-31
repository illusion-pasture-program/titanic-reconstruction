// Furniture of the lounge, the reading room and the verandahs. Every piece is
// drawn once about its own middle, front to +x, foot at z = 0. Forms are read
// from Figs. 79, 81, 85, 86 and st0284, sizes from Figs. 80 and 83.
import {spider} from '../spider.mjs';
import {place, mix, clamp, range, TAU, slab, pad, cabriole, spindle, asKind, cscroll, sscroll, leaf, shell, flow, curtain, smooth} from './lounge-kit.mjs';

const OLY = {status: 'sister', ship: 'Olympic'};
const F79 = 'Shipbuilder 1911, Fig. 79', F81 = 'Shipbuilder 1911, Fig. 81', F85 = 'Shipbuilder 1911, Fig. 85', F86 = 'Shipbuilder 1911, Fig. 86';

// Line of a back or side seen from above: from one front corner round behind
// to the other. `n` squares the corners.
function wrap(w, d, {n = 2.6, N = 28, front = d / 2, deep = d * .55} = {}) {
  const raw = [];
  for (const t of range(0, 1, 6)) raw.push([mix(front, -d / 2 + deep, t), -w / 2]);
  for (const t of range(-1, 1, 24).slice(1, -1)) { const a = t * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), k = 2 / n; raw.push([-d / 2 + deep - deep * Math.abs(c) ** k, w / 2 * Math.sign(s) * Math.abs(s) ** k]); }
  for (const t of range(0, 1, 6)) raw.push([mix(-d / 2 + deep, front, t), w / 2]);
  const far = [0]; for (let i = 1; i < raw.length; i++) far.push(far[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const P = range(0, far.at(-1), N).map(s => { let i = far.findIndex(v => v >= s - 1e-9); i = Math.max(1, i); const t = (s - far[i - 1]) / (far[i] - far[i - 1] || 1); return [mix(raw[i - 1][0], raw[i][0], t), mix(raw[i - 1][1], raw[i][1], t)]; });
  const out = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  return {P, out, N, total: far.at(-1)};
}
const sheet = (W, z, off) => W.P.map((p, i) => { const o = typeof off === 'function' ? off(i) : off; return [p[0] + W.out[i][0] * o, p[1] + W.out[i][1] * o, typeof z === 'function' ? z(i) : z]; });

// Upholstered tub: stuffed inside and out, with a rolled edge, on a shaped
// rail and curved legs.
function tub(g, {w = .68, d = .70, back = .86, arm = .62, seat = .40, cloth = 'loungeDamask', wood = 'loungeWalnut', flare = .06, sweep = 1.2} = {}) {
  const W = wrap(w - .08, d - .10, {n: 2.3}), h = i => { const t = Math.abs(i / W.N * 2 - 1); return arm + (back - arm) * Math.cos(Math.min(1, t * 1.05) * Math.PI / 2) ** sweep; };
  const foot = .235, lean = (i, z) => flare * clamp((z - seat) / .45) * (1 - .6 * Math.abs(i / W.N * 2 - 1) ** 2);
  g.mat(cloth);
  const rows = (o, z0, k, puff) => range(0, 1, k).map(t => sheet(W, i => mix(z0, h(i), t), i => o + lean(i, mix(z0, h(i), t)) + puff * Math.sin(t * Math.PI)));
  g.loft(rows(.035, foot, 5, .012), {flip: true});
  g.loft(rows(-.04, seat - .03, 5, -.022));
  g.tube(sheet(W, h, i => lean(i, h(i))), .037, 8);
  for (const i of [0, W.N]) { const p = W.P[i]; g.tube(range(0, 1, 5).map(t => [p[0] + .012 * Math.sin(t * Math.PI), p[1] + W.out[i][1] * lean(i, mix(foot, h(i), t)), mix(foot, h(i), t)]), .038, 8, {caps: true}); }
  pad(g, [-d / 2 + .09, -w / 2 + .085, seat - .06], [d / 2 + .012, w / 2 - .085, seat + .06]);
  g.box([-d / 2 + .19, -w / 2 + .06, foot], [d / 2 - .02, w / 2 - .06, seat - .02], {bevel: .012});
  g.mat(wood);
  g.tube(sheet(W, foot - .012, .018), .016, 6, {caps: true});
  g.box([-d / 2 + .19, -w / 2 + .05, foot - .03], [d / 2 - .008, w / 2 - .05, foot + .004], {bevel: .010});
  for (const s of [-1, 1]) { cabriole(g, d / 2 - .055, s * (w / 2 - .075), foot - .01, .7, s * .7); cabriole(g, -d / 2 + .13, s * (w / 2 - .15), foot - .01, -.8, s * .6, {r: .02}); }
}

// Winged chair with a carved frame, as beside the table in Fig. 79.
function wing(g) {
  const w = .70, seat = .42, top = 1.13, cloth = 'loungeDamask', wood = 'loungeWalnut';
  const back = z => -.27 - .15 * clamp((z - seat) / (top - seat)) ** 1.2;
  // Back, narrower at the waist, with a bowed head.
  const half = z => .235 + .035 * Math.sin(clamp((z - seat) / (top - seat)) * Math.PI * .5), head = y => top - .05 * (y / .27) ** 2 + .025 * Math.cos(y / .27 * 3);
  const face = (o, flip) => g.loft(range(0, 1, 7).map(t => range(-1, 1, 8).map(k => { const z0 = mix(seat - .06, top - .02, t), y = half(z0) * k, z = mix(seat - .06, head(y) - .015, t); return [back(z) + o * (1 - .3 * k * k), y, z]; })), {flip});
  g.mat(cloth); face(.055, false); face(-.03, true);
  // Wings: stuffed sheets that come forward from the back and fall to the arms.
  for (const s of [-1, 1]) {
    const edge = range(0, 1, 10).map(t => { const z = mix(top - .035, .66, t), f = .30 * Math.sin(Math.min(1, t * 1.25 + .10) * Math.PI) ** .8 * (1 - .3 * t) + .03; return [back(z) + f, s * (half(z) + .035 + .03 * Math.sin(t * Math.PI)), z]; });
    const root = edge.map(p => [back(p[2]) + .01, s * half(p[2]), p[2]]);
    const rows = o => [root, root.map((p, i) => [mix(p[0], edge[i][0], .5), mix(p[1], edge[i][1], .5) + s * o * .9, p[2]]), edge.map(p => [p[0], p[1] + s * o, p[2]])];
    g.mat(cloth); g.loft(rows(.022), {flip: s > 0}); g.loft(rows(-.018), {flip: s < 0});
    g.mat(wood); g.tube([[back(top) - .0, s * .10, head(.10) + .008], [back(top), s * .22, head(.22) + .008], ...edge, [back(.62) + .10, s * .30, .62]], .017, 7, {caps: true});
    // Open arm with a pad, and its scrolled support.
    g.tube(smooth([[-.27, s * .30, .655], [-.12, s * .325, .665], [.06, s * .335, .655], [.155, s * .335, .635], [.18, s * .335, .605], [.165, s * .335, .585]], 3), t => .017 + .006 * t, 7, {caps: true});
    g.tube(smooth([[.115, s * .335, .64], [.10, s * .34, .57], [.15, s * .335, .49], [.215, s * .32, .43]]), t => .017 + .006 * t, 7);
    g.mat(cloth); pad(g, [-.20, s * .33 - .032, .655], [.06, s * .33 + .032, .705], {n: 12, m: 6});
  }
  g.mat(wood);
  g.tube(range(-.24, .24, 10).map(y => [back(top) - .005, y, head(y) + .008]), .019, 7);
  g.at(place(back(top) + .012, 0, top + .035), () => g.at(place(0, 0, 0, -Math.PI / 2), () => { shell(g, 0, 0, .05, {n: 5, y: 0}); for (const s of [-1, 1]) leaf(g, [s * .02, -.005], s > 0 ? -.1 : Math.PI + .1, .11, .018, {bend: -s * .8, y: 0}); }));
  g.mat(cloth);
  pad(g, [-.31, -.31, seat - .055], [.325, .31, seat + .065]);
  // Shaped seat rail.
  g.mat(wood);
  const rail = (p, q, n) => g.loft(range(0, 1, 10).map(t => { const x = mix(p[0], q[0], t), y = mix(p[1], q[1], t), low = .285 + .022 * Math.sin(t * Math.PI) + .010 * Math.sin(t * Math.PI * 3); return [[x, y, low], [x + n[0] * .018, y + n[1] * .018, low + .005], [x + n[0] * .024, y + n[1] * .024, seat - .05], [x, y, seat - .03]]; }), {flip: false, creaseCol: [1, 2]});
  rail([.30, .30], [.30, -.30], [1, 0]); rail([-.30, .30], [.30, .30], [0, 1]); rail([.30, -.30], [-.30, -.30], [0, -1]); rail([-.30, -.28], [-.30, .28], [-1, 0]);
  for (const s of [-1, 1]) { cabriole(g, .29, s * .285, .36, .7, s * .7, {r: .028}); cabriole(g, -.28, s * .26, .36, -.8, s * .5, {r: .024}); g.at(place(.325, s * .32, .33, s * Math.PI / 4), () => g.at(place(0, 0, 0, -Math.PI / 2), () => shell(g, 0, -.03, .035, {n: 5, y: 0}))); }
}

// Rolled-back easy chair, stuffed all over (right foreground of Fig. 79;
// with its legs turned, the chairs of Fig. 81).
function easy(g, {cloth = 'loungeDamask', wood = 'loungeWalnut', w = .72, top = .98, legs = 'curved', open = false} = {}) {
  const seat = .40, t0 = .22;
  const line = [[-.22, t0], [-.29, t0], [-.345, .50], [-.415, top - .09], [-.455, top - .06], [-.462, top - .015], [-.43, top + .02], [-.375, top + .015], [-.335, top - .04], [-.285, .72], [-.215, seat + .02]];
  g.mat(cloth);
  slab(g, line, 'y', -w / 2 + (open ? .04 : .07), w / 2 - (open ? .04 : .07), {crease: 60});
  g.box([-.27, -w / 2 + .05, t0], [.31, w / 2 - .05, seat - .02], {bevel: .02});
  pad(g, [-.27, -w / 2 + .07, seat - .06], [.345, w / 2 - .07, seat + .075]);
  for (const s of [-1, 1]) if (!open) {
    // Arm: a stuffed wall rolled outwards, falling to the front.
    const sec = (z, k) => [[s * (w / 2 - .115), t0], [s * (w / 2 - .035), t0], [s * (w / 2 - .035), z - .09], [s * (w / 2 - .002), z - .06], [s * (w / 2 + .012), z - .01], [s * (w / 2 - .025), z + .02 * k], [s * (w / 2 - .09), z], [s * (w / 2 - .118), z - .06]];
    const rows = range(0, 1, 7).map(t => { const x = mix(-.33, .30 - .02 * Math.cos(t), t), z = mix(.70, .60, t ** 1.4); return sec(z, 1).map(([y, v]) => [x, y, v]); });
    g.loft(rows, {closeU: true, flip: s < 0});
    g.fill(sec(.60, 1), ([y, z]) => [rows.at(-1)[0][0], y, z], {step: .2});
    if (wood) { g.mat(wood); g.tube(flow([s * (w / 2 - .02), .57], Math.PI / 2 - s * .6, .20, t => -s * (-6 - 34 * t), 12).map(([y, z]) => [.302, y, z]), .010, 6, {caps: true}); g.mat(cloth); }
  } else {
    // Show-wood arm that ends in a scroll.
    g.mat(wood);
    g.tube(smooth([[-.33, s * (w / 2 - .04), .66], [-.10, s * (w / 2), .655], [.13, s * (w / 2 + .005), .64], [.215, s * (w / 2 + .005), .60], [.225, s * (w / 2 + .005), .555], [.185, s * (w / 2 + .005), .54], [.17, s * (w / 2 + .005), .575]], 3), t => .019 - .006 * Math.max(0, t - .7) / .3, 8, {caps: true});
    g.tube(smooth([[.14, s * (w / 2), .635], [.12, s * (w / 2), .56], [.17, s * (w / 2 - .02), .47], [.24, s * (w / 2 - .05), .36]]), .018, 7);
    g.mat(cloth); pad(g, [-.24, s * (w / 2 - .01) - .035, .655], [.09, s * (w / 2 - .01) + .035, .705], {n: 12, m: 6});
  }
  g.mat(wood);
  g.box([-.29, -w / 2 + .045, t0 - .028], [.322, w / 2 - .045, t0 + .008], {bevel: .008});
  for (const s of [-1, 1]) if (legs === 'curved') { cabriole(g, .27, s * (w / 2 - .08), t0, .7, s * .7, {r: .026}); cabriole(g, -.25, s * (w / 2 - .10), t0, -.8, s * .5, {r: .022}); }
  else { spindle(g, .27, s * (w / 2 - .08), t0 - .01, .021); g.tube([[-.25, s * (w / 2 - .08), t0], [-.33, s * (w / 2 - .06), 0]], t => .022 - .007 * t, 4); }
}

// Settee stuffed all over, with arms rolled outwards.
function sofa(g, {w = 1.78, cloth = 'loungeDamask', wood = 'loungeWalnut', legs = 'curved'} = {}) {
  const seat = .42, t0 = .23, h = .84;
  g.mat(cloth);
  slab(g, [[-.18, t0], [-.27, t0], [-.30, .55], [-.335, h - .07], [-.352, h - .02], [-.325, h + .015], [-.27, h + .01], [-.235, h - .05], [-.17, seat]], 'y', -w / 2 + .10, w / 2 - .10, {crease: 60});
  g.box([-.24, -w / 2 + .06, t0], [.315, w / 2 - .06, seat - .03], {bevel: .02});
  pad(g, [-.22, -w / 2 + .115, seat - .07], [.35, w / 2 - .115, seat + .06], {e: .16, n: 36});
  for (const s of [-1, 1]) {
    const o = [[w / 2 - .14, t0], [w / 2 - .035, t0], [w / 2 - .035, .60], [w / 2 + .010, .63], [w / 2 + .038, .675], [w / 2 + .035, .73], [w / 2 - .005, .77], [w / 2 - .06, .765], [w / 2 - .11, .72], [w / 2 - .14, .62]].map(([y, z]) => [s * y, z]);
    slab(g, o, 'x', -.30, .325, {crease: 60});
    g.mat(wood);
    g.tube(flow([s * (w / 2 - .045), .47], Math.PI / 2 - s * .15, .55, t => -s * (t < .35 ? -1 : 5 + 26 * (t - .3)), 18).map(([y, z]) => [.329, y, z]), t => .011 + .003 * Math.sin(t * 3), 6, {caps: true});
    g.mat(cloth);
  }
  g.mat(wood);
  g.box([-.27, -w / 2 + .03, t0 - .03], [.335, w / 2 - .03, t0 + .008], {bevel: .008});
  for (const y of [-1, 0, 1]) if (legs === 'curved') { cabriole(g, .29, y * (w / 2 - .09), t0, y ? .7 : 1, y * .7, {r: .027}); if (y) cabriole(g, -.22, y * (w / 2 - .09), t0, -.7, y * .7, {r: .022}); }
  else { spindle(g, .285, y * (w / 2 - .08), t0 - .01, .022); if (y) spindle(g, -.22, y * (w / 2 - .08), t0 - .01, .022); }
}

// Settee with a carved show-wood frame (by the screens in Fig. 79).
function framedSettee(g) {
  const w = 1.46, seat = .42, H = y => .90 + .045 * Math.cos(y / (w / 2) * Math.PI) + .03 * Math.cos(y / (w / 2) * Math.PI * 2);
  g.mat('loungeDamask');
  const back = (o, flip) => g.loft(range(0, 1, 5).map(t => range(-1, 1, 14).map(k => { const y = k * (w / 2 - .06), z = mix(.46, H(y) - .02, t); return [-.24 - .10 * t + o * (1 - .8 * Math.abs(2 * t - 1) ** 3), y, z]; })), {flip});
  back(.05, false); back(-.012, true);
  pad(g, [-.25, -w / 2 + .05, seat - .06], [.315, w / 2 - .05, seat + .065], {e: .16, n: 34});
  g.mat('loungeWalnut');
  g.tube([[-.24, -w / 2 + .05, .40], [-.33, -w / 2 + .035, .80], ...range(-1, 1, 20).map(k => [-.345, k * (w / 2 - .05), H(k * (w / 2 - .05))]), [-.33, w / 2 - .035, .80], [-.24, w / 2 - .05, .40]], .020, 7);
  g.tube(range(-1, 1, 6).map(k => [-.243, k * (w / 2 - .05), .475]), .013, 6);
  g.at(place(-.325, 0, H(0) + .022), () => g.at(place(0, 0, 0, -Math.PI / 2), () => { shell(g, 0, 0, .055, {n: 5, y: 0}); for (const s of [-1, 1]) leaf(g, [s * .02, -.005], s > 0 ? -.05 : Math.PI + .05, .16, .02, {bend: -s * .7, y: 0}); }));
  for (const s of [-1, 1]) {
    const y = s * (w / 2 - .01);
    g.tube(smooth([[-.30, s * (w / 2 - .045), .66], [-.08, y, .67], [.12, y, .655], [.18, y, .62], [.165, y, .59]]), .018, 7, {caps: true});
    g.tube(smooth([[.115, y, .65], [.10, y, .57], [.17, y, .48], [.25, s * (w / 2 - .05), .40]]), .019, 7);
    g.mat('loungeDamask'); pad(g, [-.20, y - .03, .665], [.06, y + .03, .712], {n: 12, m: 6}); g.mat('loungeWalnut');
  }
  g.box([-.24, -w / 2 + .045, .315], [.30, w / 2 - .045, .375], {bevel: .012});
  for (const y of [-1, -.33, .33, 1]) { cabriole(g, .275, y * (w / 2 - .07), .34, 1, Math.abs(y) === 1 ? y * .5 : 0, {r: .024}); if (Math.abs(y) === 1) cabriole(g, -.21, y * (w / 2 - .08), .34, -.9, y * .4, {r: .021}); }
}

// Small open-back chair with a stuffed oval back.
function side(g, {cloth = 'loungeDamask', wood = 'loungeWalnut', arms = false, straight = false, w = .50} = {}) {
  const seat = .455, cz = .735, ry = .20, rz = .175;
  const at = (a, k, o) => { const z = cz + rz * k * Math.sin(a); return [-.215 - .10 * (z - .5) / .4 + o, ry * k * Math.cos(a), z]; };
  g.mat(cloth);
  for (const [o, f] of [[.024, true], [-.014, false]]) g.loft([.02, .35, .7, .93].map(k => Array.from({length: 18}, (_, i) => at(-i / 18 * TAU, k, o * (1 - .5 * k ** 3)))), {closeU: true, flip: !f, uv: (i, j) => { const p = at(-j / 18 * TAU, [.02, .35, .7, .93][i], 0); return [p[1], p[2]]; }});
  g.mat(wood);
  g.loft(range(0, 1, 7).slice(0, 7).map(q => Array.from({length: 20}, (_, i) => { const a = i / 20 * TAU, b = q * TAU, p = at(a, 1 + .017 * Math.cos(b) / rz, .016 * Math.sin(b)); return p; })).concat([Array.from({length: 20}, (_, i) => at(i / 20 * TAU, 1 + .017 / rz, 0))]), {closeU: true, flip: false});
  for (const s of [-1, 1]) g.tube([at(Math.PI * (s > 0 ? -.32 : -.68), 1.03, 0), [-.215, s * .165, .50], [-.20, s * (w / 2 - .055), seat - .05]], .014, 7);
  if (arms) for (const s of [-1, 1]) { g.tube([at(s > 0 ? -.05 : Math.PI + .05, 1.02, 0), [-.12, s * (w / 2 + .015), .695], [.05, s * (w / 2 + .03), .68], [.125, s * (w / 2 + .03), .655]], .014, 7, {caps: true}); g.tube([[.09, s * (w / 2 + .03), .67], [.075, s * (w / 2 + .03), .59], [.13, s * (w / 2), .50], [.17, s * (w / 2 - .04), seat - .04]], .013, 7); }
  g.mat(cloth); pad(g, [-.225, -w / 2 + .02, seat - .045], [.225, w / 2 - .02, seat + .04], {n: 20, m: 6});
  g.mat(wood);
  g.box([-.215, -w / 2 + .03, seat - .085], [.212, w / 2 - .03, seat - .03], {bevel: .010});
  for (const s of [-1, 1]) if (straight) { spindle(g, .185, s * (w / 2 - .055), seat - .06, .016); g.tube([[-.19, s * (w / 2 - .055), seat - .05], [-.235, s * (w / 2 - .05), 0]], t => .017 - .006 * t, 6); }
  else { cabriole(g, .175, s * (w / 2 - .06), seat - .05, .7, s * .7, {r: .021, toe: .028}); cabriole(g, -.18, s * (w / 2 - .07), seat - .05, -.8, s * .4, {r: .018, toe: .03}); }
}

// Table with a polished top, a carved rail and curved legs.
function table(g, {l = .9, w = .6, h = .72, form = 'oval', wood = 'loungeWalnut', legs = 'curved', ink} = {}) {
  const ring = form === 'oval' ? range(0, 35, 35).map(i => [l / 2 * Math.cos(i / 36 * TAU), w / 2 * Math.sin(i / 36 * TAU)])
    : (() => { const c = .06, p = []; for (const [sx, sy, a] of [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]]) for (const t of range(0, 1, 4)) p.push([sx * (l / 2 - c) + c * Math.cos(a + t * Math.PI / 2), sy * (w / 2 - c) + c * Math.sin(a + t * Math.PI / 2)]); return p; })();
  const at = (k, z) => ring.map(([x, y]) => { const r = Math.hypot(x, y); return [x * (r + k) / r, y * (r + k) / r, z]; });
  g.mat(wood);
  g.loft([at(-.02, h - .036), at(-.004, h - .034), at(.004, h - .022), at(.002, h - .008), at(-.008, h)], {closeU: true});
  g.fill(at(-.008, 0).map(p => [p[0], p[1]]), ([x, y]) => [x, y, h], {step: .22}); g.fill(at(-.02, 0).map(p => [p[0], p[1]]), ([x, y]) => [x, y, h - .036], {step: 1, flip: true});
  if (ink) { g.mat(ink); g.fill(ring.map(([x, y]) => [x * .86, y * .84]), ([x, y]) => [x, y, h + .0015], {step: .25}); g.mat(wood); }
  // Rail that dips between the legs, with a leaf at each middle.
  const low = i => h - .125 + .03 * Math.cos(i / ring.length * TAU * 4 + (form === 'oval' ? Math.PI : 0)) * (legs === 'curved' ? 1 : .2);
  g.loft([ring.map(([x, y], i) => [x * .88, y * .86, low(i)]), ring.map(([x, y]) => [x * .89, y * .87, h - .03])], {closeU: true, both: true});
  const spots = form === 'oval' ? [.125, .375, .625, .875].map(a => [l / 2 * .86 * Math.cos(a * TAU), w / 2 * .84 * Math.sin(a * TAU)]) : [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * (l / 2 - .07), b * (w / 2 - .07)]);
  for (const [x, y] of spots) {
    if (legs === 'curved') { const r = Math.hypot(x, y); cabriole(g, x, y, h - .04, x / r, y / r, {r: .024, toe: .04}); g.at(place(x + x / r * .012, y + y / r * .012, h - .09, Math.atan2(y, x)), () => g.at(place(0, 0, 0, -Math.PI / 2), () => { shell(g, 0, -.01, .042, {n: 5, y: .005}); leaf(g, [0, -.015], -Math.PI / 2, .10, .02, {y: .006, lift: .008}); })); }
    else spindle(g, x, y, h - .035, .019);
  }
  if (legs === 'curved') for (const s of [-1, 1]) for (const a of [0, Math.PI / 2]) {
    const on = a ? [0, s * w / 2 * .87] : [s * l / 2 * .885, 0];
    g.at(place(on[0], on[1], h - .085, a ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI), () => g.at(place(0, 0, 0, -Math.PI / 2), () => { shell(g, 0, -.005, .034, {n: 5, y: .002}); for (const k of [-1, 1]) leaf(g, [k * .02, 0], k > 0 ? .15 : Math.PI - .15, .13, .014, {bend: -k * 1.5, y: .002, lift: .008}); }));
  }
}

// Candle bracket of three lights on a leafed plate.
function sconce(g, {arms = 3, shades = false, metal = 'loungeGilt'} = {}) {
  g.mat(metal);
  leaf(g, [0, .02], Math.PI / 2, .14, .032, {y: .004}); leaf(g, [0, .03], -Math.PI / 2, .20, .030, {y: .004}); shell(g, 0, .0, .045, {n: 5, y: .008});
  for (const k of range(-1, 1, arms - 1)) {
    const x = k * .125, o = .085 + .055 * (1 - Math.abs(k)), z = .015 + .03 * (1 - Math.abs(k));
    g.tube(range(0, 1, 9).map(t => [x * Math.sin(t * Math.PI / 2), .012 + (o - .012) * t, -.01 - .085 * Math.sin(t * Math.PI) + z * t * t]), t => .0075 - .002 * t, 5);
    g.at(place(x, o, z), () => {
      g.mat(metal); g.turn([[.005, -.012], [.026, .002], [.029, .013], [.011, .016]], 9);
      g.mat('china'); g.turn([[.009, .012], [.009, .10], [0, .101]], 7);
      if (shades) { g.mat(metal); spider(g, .09, .047, {thick: .0012}); g.mat('loungeShade'); g.loft([[.050, .085], [.030, .145]].map(([r, h]) => Array.from({length: 12}, (_, i) => [r * Math.cos(i / 12 * TAU), r * Math.sin(i / 12 * TAU), h])), {closeU: true, both: true}); }
      else { g.mat('loungeFlame'); g.turn([[.006, .10], [.0125, .118], [.009, .145], [0, .165]], 7); }
      g.mat(metal);
    });
  }
}

// Table lamp with a pleated shade.
function lamp(g) {
  g.mat('loungeBronze');
  g.turn([[.055, 0], [.055, .012], [.03, .025], [.014, .05], [.02, .09], [.012, .13], [.009, .24]], 12); spider(g, .212, .088);
  g.mat('loungeShade');
  g.loft([[.095, .20], [.045, .315]].map(([r, h]) => Array.from({length: 20}, (_, i) => { const k = i % 2 ? 1 : .94; return [r * k * Math.cos(i / 20 * TAU), r * k * Math.sin(i / 20 * TAU), h]; })), {closeU: true, both: true});
}

// Double-sided writing table with its rack of paper and a lamp (Fig. 81).
function writing(g) {
  table(g, {l: .70, w: 1.35, h: .74, form: 'square', wood: 'loungeSatinwood', legs: 'straight', ink: 'velvetGreen'});
  g.mat('loungeSatinwood');
  g.box([-.17, -.34, .742], [.17, .34, .762], {bevel: .004});
  g.mat('loungeWalnut');
  for (const s of [-1, 1]) for (const k of [0, 1, 2]) g.box([s * (.155 - k * .045), -.32 + k * .05, .76], [s * (.155 - k * .045) - s * .008, .32 - k * .05, .80 + k * .045], {});
  for (const y of [-.33, .322]) slab(g, [[-.16, .76], [.16, .76], [.15, .82], [.06, .92], [-.06, .92], [-.15, .82]], 'y', y, y + .008);
  g.mat('loungePaper');
  for (const s of [-1, 1]) for (const k of [0, 1]) for (const [i, y] of [-.22, -.075, .07, .21].entries()) g.box([s * (.133 - k * .045), y - .055, .765], [s * (.133 - k * .045) - s * .012, y + .05, .83 + k * .045 + .012 * (i % 2)], {});
  g.mat('loungeBronze');
  g.box([-.028, -.09, .762], [.028, .09, .90], {bevel: .004});
  for (const s of [-1, 1]) g.at(place(s * .26, 0, .742), () => { g.turn([[.05, 0], [.052, .008], [.03, .012], [.026, .04], [0, .042]], 12); });
}

// Fern or palm in a jardinière on a tall stand (Fig. 81).
function fronds(g, n, L, {z = 0, droop = 1.6, wide = .055, seed = 1, material = 'leaf'} = {}) {
  g.mat(material);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + seed, up = .55 + .75 * ((i * .618 + seed * .3) % 1), l = L * (.7 + .4 * ((i * .7548) % 1)), k = 9;
    let r = .015, h = z, q = up; const P = [[r, h]];
    for (let j = 0; j < k; j++) { q -= droop / k * (.4 + j / k * 1.3); r += Math.cos(q) * l / k; h += Math.sin(q) * l / k; P.push([r, h]); }
    const c = Math.cos(a), s = Math.sin(a);
    g.tube(P.map(([r, h]) => [c * r, s * r, h]), t => .005 * (1 - .7 * t), 4);
    // Leaflets in pairs along the rib.
    for (let j = 2; j <= k; j++) for (const e of [-1, 1]) {
      const [r0, h0] = P[j], len = wide * 2.6 * Math.sin((j - .6) / k * Math.PI * .86 + .25), t = [P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]], m = Math.hypot(...t);
      const b = [c * r0, s * r0, h0], o = [-s * e * len + c * t[0] / m * len * .8, c * e * len + s * t[0] / m * len * .8, t[1] / m * len * .8 - len * .28], v = [c * t[0] / m * .013, s * t[0] / m * .013, t[1] / m * .013];
      const tip = [b[0] + o[0], b[1] + o[1], b[2] + o[2]], mid = [b[0] + o[0] * .45, b[1] + o[1] * .45, b[2] + o[2] * .45 + .008];
      g.loft([[[b[0] - v[0] * .3, b[1] - v[1] * .3, b[2] - v[2] * .3], [b[0] + v[0] * .3, b[1] + v[1] * .3, b[2] + v[2] * .3]], [[mid[0] - v[0], mid[1] - v[1], mid[2] - v[2]], [mid[0] + v[0], mid[1] + v[1], mid[2] + v[2]]], [[tip[0] - v[0] * .1, tip[1] - v[1] * .1, tip[2] - v[2] * .1], [tip[0] + v[0] * .1, tip[1] + v[1] * .1, tip[2] + v[2] * .1]]], {both: true});
    }
  }
}
function stand(g) {
  g.mat('loungeWalnut');
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8, c = Math.cos(a), s = Math.sin(a); g.tube([[c * .13, s * .13, .78], [c * .14, s * .14, .70], [c * .10, s * .10, .40], [c * .11, s * .11, .12], [c * .17, s * .17, .01]], t => .016 - .006 * Math.sin(t * Math.PI), 6, {caps: true}); }
  g.turn([[0, .77], [.16, .77], [.175, .785], [.175, .80], [.16, .81], [0, .81]], 20); g.turn([[0, .22], [.10, .22], [.11, .23], [.10, .24], [0, .24]], 14);
  g.mat('loungeBronze'); g.turn([[.07, .81], [.075, .82], [.05, .84], [.06, .87], [.115, .95], [.12, 1.0], [.13, 1.01], [.128, 1.02], [.11, 1.015], [.105, .99], [0, .985]], 18);
  fronds(g, 15, .44, {z: .99, droop: 1.9, wide: .035, seed: 2});
}

// --- cane furniture of the verandahs -------------------------------------------
// One wrap of close weave with open bands, on corner posts that run out into
// the feet.
function caneShell(g, {w, d, back, arm, n = 4.2, N = 32, serpent = .03, low = .17, sweep = 1.3, posts}) {
  const W = wrap(w, d, {n, N, deep: d * .5}), u = i => i / W.N * 2 - 1;
  const h = i => { const t = Math.abs(u(i)); return arm + (back - arm) * Math.cos(Math.min(1, t * 1.12) * Math.PI / 2) ** sweep + serpent * Math.cos(t * 9) * (1 - t) ** 1.5; };
  const flare = (i, z) => .055 * clamp((z - .38) / .5) ** 1.3 * (1 - .5 * Math.abs(u(i))), far = i => i / W.N * W.total;
  // Heights at a share of the way up.
  const Z = (i, t) => mix(low, h(i), t), arc = i => { const s = far(i) / W.total; const near = Math.min(...posts.map(p => Math.abs(s - p))); return .06 * clamp(near / .085) ** .6; };
  const zones = [[0, .13, 'loungeBraid'], [.13, .42, 'loungeCane'], [.42, .54, 'loungeBraid'], [.54, .80, 'loungeCane'], [.80, .955, 'loungeBraid']];
  for (const [a, b, m] of zones) {
    g.mat(m);
    const k = m === 'loungeCane' ? 2 : 1, rows = range(a, b, k).map(t => sheet(W, i => a === 0 && t === 0 ? Z(i, 0) + arc(i) - .03 : Z(i, t), i => flare(i, Z(i, t))));
    const uv = m === 'loungeCane' ? (i, j) => [far(j), rows[i][j][2]] : (i, j) => [far(j) * 2.6, i / k];
    g.loft(rows, {both: true, uv});
  }
  g.mat('loungeRim');
  g.tube(sheet(W, h, i => flare(i, h(i)) + .006), .021, 7, {caps: true});
  for (const t of [.13, .42, .54, .80]) g.tube(sheet(W, i => Z(i, t), i => flare(i, Z(i, t))), .0065, 4);
  g.tube(sheet(W, i => Z(i, 0) + arc(i) - .03, i => flare(i, .2)), .010, 5);
  for (const s of posts) {
    const i = Math.round(s * W.N), p = W.P[i], o = W.out[i];
    g.tube([...range(1, 0, 5).map(t => { const z = Z(i, t), f = flare(i, z) + .004; return [p[0] + o[0] * f, p[1] + o[1] * f, z]; }), [p[0] + o[0] * .012, p[1] + o[1] * .012, .10], [p[0] + o[0] * .045 + (s === 0 || s === 1 ? .02 : 0), p[1] + o[1] * .045, .006]], .014, 6, {caps: true});
  }
  return W;
}
function caneChair(g) {
  const w = .60, d = .56;
  caneShell(g, {w, d, back: .87, arm: .66, posts: [0, .335, .665, 1]});
  g.mat('loungeBraid');
  // Front under the seat.
  g.loft([range(-1, 1, 10).map(k => [d / 2 + .006, k * w / 2, .16 + .06 * (1 - k * k)]), range(-1, 1, 10).map(k => [d / 2 + .006, k * w / 2, .29])], {both: true, uv: (i, j) => [j * .16, i]});
  g.mat('loungeCane'); g.quad([d / 2 + .006, -w / 2, .29], [0, w, 0], [0, 0, .08]);
  g.mat('loungeRim'); g.tube([[d / 2 + .006, -w / 2, .375], [d / 2 + .02, 0, .375], [d / 2 + .006, w / 2, .375]], .014, 6);
  g.mat('loungeCushion'); pad(g, [-d / 2 + .02, -w / 2 + .02, .345], [d / 2 + .012, w / 2 - .02, .435], {e: .26, n: 24});
}
function caneSettee(g) {
  const w = 1.56, d = .60;
  caneShell(g, {w, d, back: .84, arm: .68, n: 9, N: 48, serpent: .012, sweep: .7, posts: [0, .24, .5, .76, 1]});
  g.mat('loungeBraid');
  g.loft([range(-1, 1, 16).map(k => [d / 2 + .006, k * w / 2, .17 + .05 * Math.abs(Math.sin(k * Math.PI))]), range(-1, 1, 16).map(k => [d / 2 + .006, k * w / 2, .29])], {both: true, uv: (i, j) => [j * .25, i]});
  g.mat('loungeCane'); g.quad([d / 2 + .006, -w / 2, .29], [0, w, 0], [0, 0, .08]);
  g.mat('loungeRim'); g.tube(range(-1, 1, 6).map(k => [d / 2 + .010, k * w / 2, .375]), .014, 6); g.tube([[d / 2, 0, .30], [d / 2 + .01, 0, .1], [d / 2 + .03, 0, .005]], .014, 6);
  g.mat('loungeCushion'); for (const s of [-1, 1]) pad(g, [-d / 2 + .02, s > 0 ? .004 : -w / 2 + .02, .345], [d / 2 + .012, s > 0 ? w / 2 - .02 : -.004, .44], {e: .2, n: 24});
}
function caneTable(g, {round = .76, square = 0, dark = false} = {}) {
  const N = square ? 24 : 32, h = .72, P = (k, z) => Array.from({length: N}, (_, i) => { const a = i / N * TAU + (square ? 0 : 0), c = Math.cos(a), s = Math.sin(a); if (!square) return [round / 2 * k * c, round / 2 * k * s, z]; const m = .16, q = v => Math.sign(v) * Math.abs(v) ** m; return [square / 2 * k * q(c), square / 2 * k * q(s), z]; });
  g.mat(dark ? 'loungeCushion' : 'loungeCream');
  g.loft([P(.985, h - .022), P(1.0, h - .016), P(1.0, h - .005), P(.985, h)], {closeU: true});
  g.fill(P(.985, 0).map(p => [p[0], p[1]]), ([x, y]) => [x, y, h], {step: .2}); g.fill(P(.985, 0).map(p => [p[0], p[1]]), ([x, y]) => [x, y, h - .022], {step: .3, flip: true});
  const A = (i, z) => z + .075 * (1 - Math.abs(((i / N * 4 + (square ? .5 : .5)) % 1) * 2 - 1) ** .8);
  g.mat('loungeCane'); g.loft([P(.90, h - .11), P(.92, h - .022)], {closeU: true, both: true, uv: (i, j) => [j / N * 2.4, i * .09]});
  g.mat('loungeBraid'); g.loft([P(.86, h - .27).map((p, i) => [p[0], p[1], A(i + (square ? 0 : N / 8), h - .29)]), P(.90, h - .11)], {closeU: true, both: true, uv: (i, j) => [j / N * 6, i]});
  g.mat('loungeRim'); g.tube([...P(.90, h - .11), P(.90, h - .11)[0]], .008, 5);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + TAU / 8, r = (square ? square * .66 : round * .46), c = Math.cos(a), s = Math.sin(a); g.tube([[c * r, s * r, h - .03], [c * r * .98, s * r * .98, h - .22], [c * r * .90, s * r * .90, .30], [c * r * .96, s * r * .96, .08], [c * r * 1.10, s * r * 1.10, .006]], .015, 6, {caps: true}); }
}

// Clipped standard tree in an urn (Fig. 85), and a palm in the same urn.
function urn(g, z = 0) {
  g.mat('loungeSilver');
  const f = 20, prof = [[.10, 0], [.105, .02], [.075, .045], [.05, .07], [.06, .10], [.105, .16], [.118, .24], [.122, .32], [.15, .345], [.152, .36], [.13, .362], [.12, .33], [0, .325]];
  g.loft(prof.map(([r, v]) => Array.from({length: f * 2}, (_, i) => { const k = v > .09 && v < .33 && r > .06 ? 1 - .05 * (i % 2) : 1; return [r * k * Math.cos(i / f * Math.PI), r * k * Math.sin(i / f * Math.PI), z + v]; })), {closeU: true, creaseRow: [1, 8, 10]});
}
export function ball(g, [x, y, z], r, n, {size = .05, seed = 0, squash = 1} = {}) {
  for (let i = 0; i < n; i++) {
    const u = (i * .61803 + seed) % 1, v = (i * .75488 + seed * 1.7) % 1, a = u * TAU, c = 2 * v - 1, q = Math.sqrt(1 - c * c), k = r * (.72 + .32 * ((i * .5698) % 1)), d = [q * Math.cos(a), q * Math.sin(a), c * squash];
    oneLeaf(g, [x + d[0] * k, y + d[1] * k, z + d[2] * k], d, i * 1.7, size * (.75 + .5 * ((i * .43) % 1)), i % 3 ? 'loungeIvy' : 'loungeIvyPale');
  }
}
// Leaf folded along its rib, facing roughly along d.
export function oneLeaf(g, p, d, spin, s, mat) {
  const up = Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const e = un(cr(up, d)), f = cr(d, e), c = Math.cos(spin), n = Math.sin(spin), a = e.map((v, i) => v * c + f[i] * n), b = e.map((v, i) => -v * n + f[i] * c), at = (u, v, w) => p.map((q, i) => q + a[i] * u * s + b[i] * v * s + d[i] * w * s);
  g.mat(mat);
  g.loft([[at(-.5, -.06, 0), at(-.5, 0, 0), at(-.5, .06, 0)], [at(-.12, -.42, .02), at(-.1, 0, .20), at(-.12, .42, .02)], [at(.5, -.03, -.05), at(.5, 0, -.02), at(.5, .03, -.05)]], {both: true});
}
function bay(g) {
  urn(g);
  g.mat('loungeBark'); g.tube([[0, 0, .32], [.008, .004, .55], [-.004, .006, .80], [0, 0, 1.0]], .012, 6);
  for (let i = 0; i < 9; i++) { const a = i * 2.4; g.tube([[0, 0, .82 + .02 * (i % 4)], [Math.cos(a) * .10, Math.sin(a) * .10, .98 + .05 * (i % 3)]], .005, 4); }
  ball(g, [0, 0, 1.03], .21, 230, {size: .062});
}
function palm(g) {
  urn(g);
  g.mat('loungeBark'); g.turn([[.045, .32], [.04, .42], [.03, .5], [0, .52]], 9);
  fronds(g, 17, .82, {z: .46, droop: 2.0, wide: .070, seed: 1});
}
// Ivy trained up a pier: draws a patch .42 wide and .56 tall.
const ivy = seed => g => {
  g.mat('loungeBark');
  for (const k of [-.13, -.02, .11]) g.tube(range(0, 1, 6).map(t => [k + .035 * Math.sin(t * 6 + seed + k * 20), .018, t * .56]), .0045, 4);
  for (let i = 0; i < 105; i++) {
    const u = (i * .61803 + seed * .37) % 1, v = (i * .75488 + seed * .71) % 1, w = (i * .5698) % 1;
    const x = (u - .5) * .42 + .02 * Math.sin(v * 9 + seed), d = [(u - .5) * 1.3 + 1.1 * (w - .5), 1, -.2 + .9 * Math.sin(i * 1.3)], l = Math.hypot(...d);
    oneLeaf(g, [x, .022 + .055 * w * (1 - (2 * u - 1) ** 4), v * .56], d.map(q => q / l), -Math.PI / 2 + (w - .5) * 3.6, .088 * (.7 + .5 * ((i * .37) % 1)), i % 5 ? 'loungeIvy' : 'loungeIvyPale');
  }
};
// Tea things on a tray, drawn from their foot.
function tea(g) {
  g.mat('loungeSilver');
  g.turn([[0, .004], [.15, .006], [.165, .018], [.170, .016], [.155, 0], [0, .002]].slice(0, 5), 24, {});
  g.at(place(-.03, .02, .006), () => { g.turn([[.03, 0], [.05, .02], [.055, .05], [.045, .08], [.02, .095], [.006, .10], [.008, .11], [0, .115]], 14); g.tube([[.045, 0, .04], [.075, 0, .06], [.088, 0, .092]], t => .009 - .004 * t, 6); g.tube(range(0, 1, 7).map(t => [-.05 - .028 * Math.sin(t * Math.PI), 0, .025 + .055 * t]), .004, 5); });
  g.mat('china');
  for (const [x, y] of [[.09, .05], [.075, -.07], [-.09, -.08]]) g.at(place(x, y, .007), () => { g.turn([[.012, 0], [.045, .006], [.046, .009], [.018, .007]], 12); g.turn([[.014, .008], [.026, .02], [.032, .04], [.029, .04], [.018, .016], [0, .013]], 12); });
}

export function kinds(s) {
  const k = (name, material, evidence, draw, more = {}) => s.kind('lounge/' + name, {material, evidence, ...OLY, ...more}, g => { g.step = .25; draw(g); });
  const solid = {solid: true};
  k('wing', 'loungeDamask', F79, wing, {...solid, label: 'Winged chair'});
  k('tub', 'loungeDamask', F79, g => tub(g), {...solid, label: 'Tub chair'});
  k('shell', 'loungeDamask', F79, g => tub(g, {back: .92, arm: .66, flare: .10, sweep: .8}), {...solid, label: 'Shell-backed chair'});
  k('easy', 'loungeDamask', F79, g => easy(g), {...solid, label: 'Rolled-back easy chair'});
  k('side', 'loungeDamask', F79, g => side(g), {...solid, label: 'Small chair'});
  k('sofa', 'loungeDamask', F79, g => sofa(g), {...solid, label: 'Stuffed settee'});
  k('settee', 'loungeDamask', F79, framedSettee, {...solid, label: 'Settee with a carved frame'});
  k('oval', 'loungeWalnut', F79, g => table(g, {l: .86, w: 1.30, h: .74}), {...solid, label: 'Oval table'});
  k('low', 'loungeWalnut', F79, g => table(g, {l: .50, w: .92, h: .70, form: 'square'}), {...solid, label: 'Long table'});
  k('cards', 'loungeWalnut', F79, g => table(g, {l: .70, w: .70, h: .74, form: 'square'}), {...solid, label: 'Card table'});
  k('sconce', 'loungeGilt', F79, asKind(g => sconce(g)), {label: 'Bracket of three candles'});
  k('lamp', 'loungeBronze', F79 + '; ' + F81, lamp, {label: 'Table lamp'});
  k('tea', 'loungeSilver', 'Figs. 82 and 85 show small services on the tables', tea, {status: 'inferred', ship: 'Titanic', label: 'Tea service'});

  k('reading-easy', 'loungeChintz', F81, g => easy(g, {cloth: 'loungeChintz', legs: 'turned', w: .67, top: .96}), {...solid, label: 'Easy chair'});
  k('reading-open', 'loungeChintz', F81, g => easy(g, {cloth: 'loungeChintz', legs: 'turned', w: .60, top: .99, open: true}), {...solid, label: 'Easy chair with open arms'});
  k('reading-sofa', 'loungeChintz', F81, g => sofa(g, {cloth: 'loungeChintz', wood: 'loungeSatinwood', legs: 'turned', w: 1.72}), {...solid, label: 'Long settee'});
  k('reading-chair', 'loungeChintz', F81, g => side(g, {cloth: 'loungeChintz', wood: 'loungeSatinwood', arms: true, straight: true, w: .50}), {...solid, label: 'Oval-backed chair'});
  k('reading-tea', 'loungeSatinwood', F81, g => table(g, {l: .58, w: .76, h: .70, wood: 'loungeSatinwood', legs: 'straight'}), {...solid, label: 'Oval table'});
  k('reading-cards', 'loungeSatinwood', F81, g => table(g, {l: .70, w: .70, h: .73, form: 'square', wood: 'loungeSatinwood', legs: 'straight'}), {...solid, label: 'Square table'});
  k('writing', 'loungeSatinwood', F81, writing, {...solid, label: 'Writing table'});
  k('stand', 'loungeWalnut', F81, stand, {label: 'Plant on a tall stand'});
  k('reading-sconce', 'loungeBronze', F81, asKind(g => sconce(g, {shades: true, metal: 'loungeBronze'})), {label: 'Bracket with shades'});

  const ST = 'st0284 (verandah, ship uncertain); ' + F86;
  k('cane-chair', 'loungeCane', ST, caneChair, {...solid, label: 'Cane chair'});
  k('cane-settee', 'loungeCane', F86, caneSettee, {...solid, label: 'Cane settee'});
  k('cane-round', 'loungeCream', F86 + '; ' + F85, g => caneTable(g), {...solid, label: 'Round cane table'});
  k('cane-square', 'loungeCushion', 'st0284 (verandah, ship uncertain)', g => caneTable(g, {square: .66, dark: true}), {...solid, label: 'Square cane table'});
  k('bay', 'loungeIvy', F85, bay, {label: 'Clipped tree in an urn'});
  k('palm', 'leaf', ST, palm, {label: 'Palm in an urn'});
  for (const i of [1, 2, 3]) k('ivy-' + i, 'loungeIvy', F86 + '; st0284', asKind(ivy(i)), {label: 'Ivy on the trellis'});

  // Carving, all in the plane of a wall.
  const crest = (g, w) => {
    shell(g, 0, .01, w * .15, {n: 7});
    for (const e of [-1, 1]) {
      cscroll(g, [e * w * .20, -.012], e > 0 ? -.25 : Math.PI + .25, w * .62, e * 2.2 / w, e * 26 / w, {w: w * .022});
      leaf(g, [e * w * .10, .02], e > 0 ? .75 : Math.PI - .75, w * .26, w * .05, {bend: -e * 5 / w});
      leaf(g, [e * w * .28, -.02], e > 0 ? -.15 : Math.PI + .15, w * .26, w * .035, {bend: -e * 4 / w});
    }
    leaf(g, [0, -.02], -Math.PI / 2, w * .22, w * .05);
  };
  k('crest', 'loungeOak', F79, asKind(g => crest(g, .44)), {label: 'Carved crest of a panel'});
  k('crest-small', 'loungeOak', F79, asKind(g => crest(g, .22)), {label: 'Small carved crest'});
  k('crest-white', 'loungePlaster', F79, asKind(g => crest(g, .5)), {label: 'Moulded shell'});
  k('foot', 'loungeOak', F79, asKind(g => { for (const e of [-1, 1]) { cscroll(g, [e * .075, .012], e > 0 ? .30 : Math.PI - .30, .22, -e * 5, -e * 62, {w: .008}); leaf(g, [e * .03, .0], e > 0 ? .1 : Math.PI - .1, .13, .018, {bend: e * 6}); } shell(g, 0, .0, .05, {n: 5}); }), {label: 'Carved foot of a panel'});
  k('drop', 'loungeOak', F79, asKind(g => { shell(g, 0, 0, .045, {n: 5}); for (const e of [-1, 1]) { sscroll(g, [e * .028, -.085], -Math.PI / 2 + e * .15, .17, -e * 60, {w: .0065}); leaf(g, [e * .012, -.03], -Math.PI / 2 + e * .5, .12, .015, {bend: -e * 5}); } leaf(g, [0, -.12], -Math.PI / 2, .16, .020); g.at(place(0, .015, -.30), () => g.turn([[0, -.016], [.012, -.004], [.010, .010], [0, .016]], 7)); }), {label: 'Carved pendant'});
  // The same carving in plaster, lying on a ceiling and facing down.
  k('rosette', 'loungePlaster', F79, g => g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, 0, 0], flip: false}, () => {
    shell(g, 0, .02, .20, {n: 9, spread: 1.3}); shell(g, 0, -.02, .14, {n: 7, spread: 1.2, up: -1});
    for (const f of [-1, 1]) {
      cscroll(g, [f * .24, .02], f > 0 ? -.2 : Math.PI + .2, .62, f * 2, f * 24, {w: .022, y: .015}); cscroll(g, [f * .20, -.05], f > 0 ? .3 : Math.PI - .3, .45, -f * 3, -f * 28, {w: .018, y: .012});
      leaf(g, [f * .12, .05], f > 0 ? .6 : Math.PI - .6, .34, .05, {bend: -f * 4}); leaf(g, [f * .3, -.03], f > 0 ? -.1 : Math.PI + .1, .30, .035, {bend: f * 3});
    }
    // Bud in the middle, which also stands clear enough to read the light.
    g.tube([[0, 0, 0], [0, .05, 0], [0, .085, 0]], t => .03 * (1 - .75 * t), 7, {caps: true});
  }), {label: 'Shell and scrolls of the ceiling'});
  // Bracket where a post meets a beam: drawn from the post outwards along +x.
  k('bracket', 'loungeOak', F79, g => {
    const o = [[0, 0], [0, -.40], [.022, -.395], [.04, -.34], [.045, -.26], [.085, -.19], [.17, -.145], [.27, -.13], [.33, -.10], [.365, -.105], [.39, -.075], [.375, -.045], [.40, -.02], [.40, 0]];
    slab(g, o, 'y', -.065, .065, {crease: 30});
    for (const s of [-1, 1]) g.at(place(0, s * .066, 0, s > 0 ? 0 : Math.PI, {}), () => { const f = s; cscroll(g, [f * .13, -.115], f > 0 ? -.35 : Math.PI + .35, .34, -f * 3, -f * 40, {w: .009, y: .003}); leaf(g, [f * .05, -.20], f > 0 ? 1.2 : Math.PI - 1.2, .15, .022, {y: .001, bend: -f * 4}); });
    g.at(place(.02, 0, -.40, -Math.PI / 2), () => leaf(g, [0, .0], Math.PI / 2, .22, .045, {y: .01, lift: .03}));
  }, {label: 'Carved bracket'});
  for (const [n, side_] of [['l', 1], ['r', -1]]) {
    k('curtain-' + n, 'loungeSilk', F79, asKind(g => curtain(g, .36, side_, {folds: 6})), {label: 'Lounge curtain'});
    k('drape-' + n, 'loungeRose', F81, asKind(g => curtain(g, .52, side_, {folds: 8, keep: .34})), {label: 'Reading room curtain'});
  }
}
export {tub, table, sconce};
