// Moulded strapwork on a plaster ceiling: broad flat straps of three stepped reeds, laid in closed
// figures. That of the first-class smoking room is read from two photographs.
//
//   strap(g, path, z, {closed, side, w})   one strap under a ceiling at z; `side` 0 lies on the line,
//                                          1 outside a closed line, -1 inside it
//   strip(g, z, {...})                     the figures between two girders, or girder and wall
//   girderCase(g, a, b, y, z)              the cased girder of that room; CASE has its size
//
// H1548 and H1549 (Olympic), each laid flat on the ceiling by a solved camera. The pattern has two
// figures that follow one another along the ship, 5.04 from middle to middle, and between them a
// field with a lamp on either side of the middle line. All lengths here are metres in a half period,
// `u` along the ship from the middle of the first figure, `v` across it from the middle of the strip.
export const HALF = 5.04, WIDE = .13;
const TAU = 2 * Math.PI;
const PROFILE = [[-.5, 0], [-.48, .017], [-.31, .022], [-.29, .033], [-.11, .036], [-.09, .042], [.09, .042], [.11, .036], [.29, .033], [.31, .022], [.48, .017], [.5, 0]];
export const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
export function strap(g, path, z, {closed = false, side = 0, w = WIDE} = {}) {
  // Seen from above, `out` of mould() is the left hand of the way here: the inside of a line that turns left.
  const o = side && closed ? side * (area(path) > 0 ? -1 : 1) * w / 2 : 0;
  // The outline runs from the left hand to the right, so that its faces look down.
  g.mould(PROFILE.map(([a, h]) => [o - a * w, h]), path.map(([x, y]) => [x, y, z]), {closed, up: [0, 0, -1], step: .8});
}
// Part of a circle about [c, d] from p to q, by the shorter way.
const bend = (c, d, p, q, n) => { const r = Math.hypot(p[0] - c, p[1] - d), a = Math.atan2(p[1] - d, p[0] - c); let b = Math.atan2(q[1] - d, q[0] - c) - a; if (b > Math.PI) b -= TAU; if (b < -Math.PI) b += TAU; return Array.from({length: n + 1}, (_, i) => [c + r * Math.cos(a + b * i / n), d + r * Math.sin(a + b * i / n)]); };
const back = (l, f) => [...l].reverse().map(f), under = l => back(l, ([u, v]) => [u, -v]), whole = q => { const half = [...back(q, ([u, v]) => [-u, v]).slice(0, -1), ...q]; return [...half, ...under(half).slice(1, -1)]; };

// The first figure, by its quarter: a wide arc over the middle, a square step, a smaller arc at the end.
export const first = top => { const j = 1.70, a = 1.37, c = (top * top - j * j - a * a) / (2 * (top - j)); return whole([...bend(0, c, [0, top], [a, j], 7), [1.82, j], ...bend(1.21, 0, [1.82, 1.25], [2.60, 0], 7)]); };
// The star within it. Ribs tie its four points to the figure.
export const star = () => whole([[0, 1.2], [.32, .93], [.9, .93], [.9, .40], [1.2, 0]]);
// The second figure on one side of the middle line: small arc, step, and a round that reaches to the
// edge of the strip over the middle of the figure.
const ROUND = {v: 1.62, r: .69}, onRound = u => ROUND.v + Math.sqrt(ROUND.r ** 2 - (u - HALF) ** 2);
const STEP = [...bend(4.67, 0, [3.28, 0], [4.06, 1.25], 6), [4.06, 1.72]], FROM = [HALF - Math.sqrt(ROUND.r ** 2 - .01), 1.72];
const flank = to => [...STEP, ...bend(HALF, ROUND.v, FROM, [Math.min(to, HALF), onRound(Math.min(to, HALF))], 6), ...(to > HALF ? bend(HALF, ROUND.v, [HALF, onRound(HALF)], [to, onRound(to)], 4).slice(1) : [])];
// Cut by a wall or a crown at u = `to`.
export const second = to => { const f = flank(to); return [...under(f), ...f.slice(1)]; };
// Whole, but for the outer side, where the end of a screen stands in it: the strap goes round that,
// `half` to either side of its middle line and as far in as v = `past`.
export const round = (half, past) => { const f = flank(HALF), over = ([u, v]) => [2 * HALF - u, v]; return [...under(STEP), ...f.slice(1), ...back(f, over).slice(1), ...STEP.slice(1).map(([u, v]) => [2 * HALF - u, -v]), [HALF + half, -1.72], [HALF + half, past], [HALF - half, past], [HALF - half, -1.72]]; };
// The field between them on one side. Beside a screen it ends in a narrow tongue (`square`) instead of
// a slant; `stop`: a wall cuts it there and no second figure follows. Its two arcs do not run to a
// point: they end in a short square end, .30 broad in H1549, as broad as two straps side by side.
export function between(edge, {square = false, stop} = {}) {
  const m = 2.94, e = .15, c = .796, near = [...bend(c, 0, [m - e, .12], [2.17, 1.45], 6), [2.17, 2.05], [1.62, 2.05], [1.12, edge]]; if (stop) return [...near, [stop, edge], [stop, .12]];
  const far = bend(2 * m - c, 0, [2 * m - 2.17, 1.45], [m + e, .12], 6);
  return [...near, ...(square ? [[4.60, edge], [4.60, edge - .26], [2 * m - 2.17, edge - .26]] : [[4.40, edge], [4.26, 2.05], [2 * m - 2.17, 2.05]]), ...far];
}

// One strip with the middle of its first figure at x, its own middle line at y. `top` and `edge` say
// how far first figure and fields reach across, `k` draws all closer across. `ends[-1]` and `ends[1]`,
// aft and forward: `far` from there to the middle of the second figure, and what that meets:
//   {far, wall}             wall or crown, `wall` before that middle (after it when negative)
//   {far, screen, past, next}   the end of a screen; `next` is the length of the half beyond it. The
//                           strip abaft the screen draws the figure, that before it only its fields
//   {far, stop}             no second figure: the wall stands `stop` from x
export function strip(g, z, {x, y, top = 2.33, edge = 2.33, k = 1, ends}) {
  const S = e => ends[e].far / HALF, lay = ([u, v]) => [x + u * S(u < 0 ? -1 : 1), y + v * k];
  strap(g, first(top).map(lay), z, {closed: true, side: 1});
  strap(g, star().map(lay), z, {closed: true});
  for (const e of [-1, 1]) {
    const {far, wall, stop, screen, past, next} = ends[e], s = S(e), to = ([u, v]) => lay([e * u, v]);
    strap(g, [[1.24, 0], [2.62, 0]].map(to), z); strap(g, [[0, e * 1.24], [0, e * (top + .02)]].map(lay), z);
    for (const f of [-1, 1]) strap(g, between(edge, {square: screen && f < 0, stop: stop && stop / s}).map(([u, v]) => to([u, f * v])), z, {closed: true, side: -1});
    if (wall) strap(g, second(HALF - wall / s).map(to), z, {closed: true, side: 1});
    if (screen && e > 0) strap(g, round(screen, past).map(([u, v]) => [x + far + (Math.abs(u - HALF) <= screen + .001 ? u - HALF : (u - HALF) * (u < HALF ? s : next / HALF)), y + v * k]), z, {closed: true, side: 1});
  }
}

// The girder in its case: half its outline, from the plaster down and in to the middle, metres. A
// bright cove just under the plaster, two steps, and a sunk channel along the soffit.
const COVE = [[.190, 0], [.188, .010], [.180, .040], [.172, .052]];
const SIDE = [[.172, .052], [.176, .060], [.176, .070], [.160, .078], [.158, .112], [.168, .120], [.168, .132], [.152, .140], [.152, .164], [.166, .174], [.171, .188], [.163, .201], [.116, .201], [.108, .190], [.100, .186]];
export const CASE = {deep: .201, half: .168};
export function girderCase(g, a, b, y, z, {wood = 'mahoganyDark', plaster = 'plaster'} = {}) {
  const lay = l => g.mould(l, [[a, y, z], [b, y, z]], {up: [0, 0, -1], step: .5}), port = l => l.map(([o, h]) => [-o, h]), other = l => [...l].reverse();
  g.mat(plaster); lay(COVE); lay(other(port(COVE)));
  g.mat(wood); lay([...SIDE, ...other(port(SIDE))]);
}
