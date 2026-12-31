// Panelled walls and their ornament for the smoking room.
// Every shape is drawn in a wall frame: x along, y into the room, z up from
// the floor. Heights were read from Fig. 82 with its perspective recovered.
import {place, mix, clamp} from './core.mjs';

export const T = .1;            // structure behind the panelling
// Fig. 82 gives shares of the wall, and the wall had been taken for 3.73, the 12 ft 3 of the text.
// That is from deck to deck (plan.mjs RAISED). The room was 11 ft 6 clear, by the sale of Olympic,
// 1935: 3.505, .02 under the beams of its roof. Two cameras (H1548, H1549) give 3.55 +-.03. S is the one over the other, and all that was read from the plate comes down by it.
export const CEIL = 3.505, S = CEIL / 3.73, DADO = .80 * S, FRIEZE = [2.86 * S, 3.28 * S];
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const B = .005;

// Profile carried round a rectangle that lies on the wall.
export function picture(g, x0, z0, x1, z1, y, profile) {
  g.mould(profile, [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], {closed: true, up: [0, 1, 0], step: .6});
}
// Flat strip of inlay just proud of the wood.
export function stringing(g, x0, z0, x1, z1, y, w = .011) {
  g.mat('inlay');
  const s = (a, b, c, d) => g.quad([c, y, b], [a - c, 0, 0], [0, 0, d - b], {step: .8});
  s(x0, z0, x1, z0 + w); s(x0, z1 - w, x1, z1); s(x0, z0 + w, x0 + w, z1 - w); s(x1 - w, z0 + w, x1, z1 - w);
}
// Upright face. The grain stands (v runs up); `flat` lays it along the wall.
export const face = (g, x0, z0, x1, z1, y, uv, {flat = false} = {}) => g.quad([x1, y, z0], [x0 - x1, 0, 0], [0, 0, z1 - z0], {step: .28, uv: uv ?? (flat ? (s, t) => [t + z0, x1 - s] : (s, t) => [x1 - s, t + z0])});

// Framed panel: moulding, field and a line of inlay round it.
export function framed(g, x0, z0, x1, z1, y, {field = 'burr', inlay = true, wood = 'mahogany', raise = .016} = {}) {
  if (x1 - x0 < .12 || z1 - z0 < .12) return;
  g.mat(wood);
  picture(g, x0, z0, x1, z1, y, [[.034, 0], [.034, .012], [.022, .024], [.008, .02], [0, .008], [-.012, .004], [-.012, 0], [.034, 0]]);
  g.mat(field);
  // The field stands forward of its bevelled edge.
  const b = Math.min(.05, (x1 - x0) * .2);
  // A board is sawn along its length: the grain of a field far lower than it is wide lies along it (under the great windows of the smoking room it stood).
  const low = x1 - x0 > 2.5 * (z1 - z0);
  face(g, x0 + b, z0 + b, x1 - b, z1 - b, y + raise, low ? (s, t) => [t + z0, s + x0 * 1.7] : (s, t) => [s + x0 * 1.7, t + z0]);
  const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], d = [[x0 + b, z0 + b], [x1 - b, z0 + b], [x1 - b, z1 - b], [x0 + b, z1 - b]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; const q = i % 2 ? 1 : 0, e = [[c[j], c[i]], [d[j], d[i]]]; g.loft(e.map((r, k) => r.map(p => [p[0], y + (k ? raise : .003), p[1]])), {uv: (k, m) => [k * b + i * .13, e[k][m][q]]}); }
  if (inlay) stringing(g, x0 - .058, z0 - .058, x1 + .058, z1 + .058, y + .003);
}

// Fluted pilaster with base and leafed capital.
export function pilaster(g, x, w, z0, z1, y = T, {proud = .055, wood = 'mahogany', capital = .24, carved} = {}) {
  g.mat(wood);
  const h = w / 2;
  g.box([x - h - .025, y, z0], [x + h + .025, y + proud + .025, z0 + .09], {bevel: B});
  g.box([x - h - .012, y, z0 + .09], [x + h + .012, y + proud + .012, z0 + .13], {bevel: .012});
  const a = z0 + .13, b = z1 - capital, n = Math.max(3, Math.round(w / .042)), f = (w - .02) / n;
  // Cross-section with round flutes, drawn from side to side.
  const sect = d => {
    const p = [[x + h, y], [x + h, y + proud]];
    for (let i = n - 1; i >= 0; i--) { const c = x - h + .01 + f * (i + .5); for (const q of range(0, Math.PI, 5)) p.push([c + f * .38 * Math.cos(q), y + proud - f * .38 * d * Math.sin(q)]); }
    p.push([x - h, y + proud], [x - h, y]);
    return p;
  };
  const rows = [[a, 0], [a + .07, 0], [a + .10, 1], ...range(a + .4, b - .4, Math.max(1, Math.round((b - a) / .5))).map(z => [z, 1]), [b - .10, 1], [b - .07, 0], [b, 0]];
  const N = sect(0).length;
  g.loft(rows.map(([z, d]) => sect(d).map(p => [p[0], p[1], z])), {creaseCol: range(1, N - 2, N - 3), uv: (i, j) => [x + j * .01, rows[i][0]]});
  cap(g, x, w, b, z1, y, proud, carved);
}
// Capital: bell of leaves under two scrolls and a square top. `carved(g, x, y, z0, z1, w)` lays a carved face on a plain block instead.
function cap(g, x, w, z0, z1, y, proud, carved) {
  const h = w / 2, H = z1 - z0;
  g.box([x - h - .01, y, z0], [x + h + .01, y + proud + .012, z0 + .022], {bevel: .008});
  g.box([x - h - .035, y, z1 - .03], [x + h + .035, y + proud + .045, z1], {bevel: B});
  if (carved && g.props) { g.box([x - h, y, z0 + .02], [x + h, y + proud, z1 - .028], {}); carved(g, x, y + proud, z0 + .022, z1 - .03, w); return; }
  g.mat('carved');
  const wide = t => h + .03 * t * t, deep = t => proud + .035 * t * t;
  g.loft(range(0, 1, 6).map(t => { const v = z0 + .022 + t * (H - .052), a = wide(t), b = y + deep(t); return [[x + a, y, v], [x + a, b, v], [x - a, b, v], [x - a, y, v]]; }), {creaseCol: [1, 2]});
  g.mat('mahogany');
  // Leaves curl forward in two tiers.
  for (const [k, n, t0, t1] of [[0, Math.max(2, Math.round(w / .07)), .02, .46], [1, Math.max(1, Math.round(w / .1)), .3, .74]]) for (let i = 0; i < n; i++) {
    const c = x - h + w * (i + .5) / n, lw = w / n * .42;
    g.loft(range(0, 1, 6).map(t => {
      const v = mix(z0 + H * t0, z0 + H * t1, Math.sin(t * 1.75) / Math.sin(1.75) * .97), out = y + deep(mix(t0, t1, t)) + .008 + .035 * t ** 3 + k * .004, l = lw * Math.sin(Math.min(1, t * .85 + .2) * Math.PI * .86);
      return [[c + l, out - .008, v], [c + l * .4, out + .004, v], [c, out + .011, v], [c - l * .4, out + .004, v], [c - l, out - .008, v]];
    }));
  }
  for (const s of [-1, 1]) g.at(place(x + s * h * .82, y + proud + .035, z1 - .062), () => {
    const pts = range(0, 1, 22).map(t => { const q = -s * (t * 9.4) + Math.PI / 2, r = .034 * (1 - .85 * t); return [r * Math.cos(q), .012 * t, r * Math.sin(q)]; });
    g.tube(pts, .0075, 6);
  });
}

// Lengths of wall left between the openings.
const gaps = (L, holes) => { const out = []; let a = 0; for (const h of [...holes].sort((p, q) => p.a - q.a)) { if (h.a - a > .02) out.push([a, h.a]); a = Math.max(a, h.b); } if (L - a > .02) out.push([a, L]); return out; };

const CORNICE = [[0, .0], [.02, .0], [.03, .03], [.05, .045], [.05, .10]].map(([o, u]) => [o, u * S]), CROWN = [[.05, .165], [.11, .17], [.12, .21], [.16, .27], [.20, .33], [.21, .39], [.225, .45]].map(([o, u]) => [o, u * S]);

// Whole treatment of one wall. `holes` are {a, b, lo, hi, door}; `keep` are
// parts of the wall that carry something of their own.
export function panelling(g, L, {holes = [], keep = [], ends = [true, true], wood = 'mahogany', trim = true} = {}) {
  const y = T, skip = [...holes, ...keep];
  const across = (outline, z, list) => { for (const [a, b] of list) g.mould(outline.map(([o, u]) => [o, u + z]), [[b, y, 0], [a, y, 0]], {step: .5}); };
  // Foot, dado and rail.
  const low = gaps(L, skip.filter(h => (h.lo ?? 0) < DADO - .02));
  g.mat(wood);
  across([[.035, 0], [.035, .11], [.022, .135], [.012, .15], [0, .15]], 0, low);
  across([[0, DADO - .06], [.02, DADO - .055], [.03, DADO - .03], [.055, DADO - .025], [.06, DADO], [.05, DADO + .015], [.012, DADO + .02], [0, DADO + .03]], 0, low);
  for (const [a, b] of low) {
    const n = Math.max(1, Math.round((b - a) / .82));
    for (let i = 0; i < n; i++) framed(g, mix(a, b, i / n) + .09, .24, mix(a, b, (i + 1) / n) - .09, DADO - .15, y);
  }
  // Main panels, with a pilaster between long runs.
  const high = gaps(L, skip.filter(h => (h.hi ?? 9) > DADO + .1));
  for (const [a, b] of high) {
    const w = b - a, pil = .17;
    if (w < .30) { if (w > .13) { pilaster(g, (a + b) / 2, Math.min(.17, w - .06), DADO + .03, FRIEZE[0] - .02); } continue; }
    const l = a < .01 && !ends[0] ? 0 : pil + .05, r = b > L - .01 && !ends[1] ? 0 : pil + .05;
    if (l) pilaster(g, a + l / 2, pil, DADO + .03, FRIEZE[0] - .02);
    if (r) pilaster(g, b - r / 2, pil, DADO + .03, FRIEZE[0] - .02);
    const n = Math.max(1, Math.round((w - l - r) / .95));
    for (let i = 0; i < n; i++) framed(g, mix(a + l, b - r, i / n) + .10, DADO + .16, mix(a + l, b - r, (i + 1) / n) - .10, FRIEZE[0] - .16, y);
  }
  if (!trim) return;
  // Above and below each window the wall is panelled too.
  for (const h of skip) if (!h.own) {
    if ((h.lo ?? 0) > DADO + .1) framed(g, h.a + .06, DADO + .08, h.b - .06, h.lo - .08, y, {inlay: false});
    if ((h.hi ?? 9) < FRIEZE[0] - .34) framed(g, h.a + .1, h.hi + .13, h.b - .1, FRIEZE[0] - .1, y);
  }
  entablature(g, L, y);
}
export function entablature(g, L, y = T, {wood = 'mahogany'} = {}) {
  const run = (outline, z) => g.mould(outline.map(([o, u]) => [o, u + z]), [[L, y, 0], [0, y, 0]], {step: .5});
  g.mat(wood);
  run([[0, -.03], [.06, -.03], [.065, -.01], [.075, 0], [.075, .025], [.03, .035]], FRIEZE[0]);
  g.mat('carved');
  const H = FRIEZE[1] - FRIEZE[0] - .035;
  g.quad([L, y + .03, FRIEZE[0] + .035], [-L, 0, 0], [0, 0, H], {step: .3, uv: (s, t) => [s * .5 / H, t * .5 / H]});
  g.mat(wood);
  run(CORNICE.map(([o, u]) => [o + .03, u]), FRIEZE[1]);
  g.quad([L, y + .055, FRIEZE[1] + .10 * S], [-L, 0, 0], [0, 0, .066 * S]);
  for (let x = .03; x < L - .05; x += .078) g.box([x, y + .05, FRIEZE[1] + .102 * S], [x + .046, y + .098, FRIEZE[1] + .163 * S], {});
  run(CROWN, FRIEZE[1]);
}

// Round-headed surround on slim columns, for a lit picture in glass.
export function figureWindow(g, x, w, z0, z1, {glass = 'figure', small = false, uvOf = (s, t) => [s, t]} = {}) {
  const h = w / 2, y = T, spring = z1 - h, k = small ? .055 : .085;
  const arc = (r, n = 16) => range(0, Math.PI, n).map(q => [x + r * Math.cos(q), spring + r * Math.sin(q)]);
  // Picture in its own upright box from 0 to 1.
  const ring = [[x + h, z0], ...arc(h), [x - h, z0]];
  g.mat(glass);
  g.fill(ring.map(p => [-p[0], p[1]]), ([u, v]) => [-u, y + .004, v], {step: .15, uv: ([u, v]) => uvOf(clamp((x + h + u) / w), clamp((v - z0) / (z1 - z0)))});
  const inner = [[x - h, z0], ...arc(h).reverse(), [x + h, z0]], path = inner.map(p => [p[0], y, p[1]]);
  g.mat('mahogany');
  g.mould([[0, 0], [0, .03], [-.02, .05], [-.05, .055], [-k, .035], [-k - .02, .03], [-k - .02, 0], [0, 0]].map(([o, u]) => [-o, u]).map(([o, u]) => [-o, u]), path, {up: [0, 1, 0], step: .4});
  g.box([x - h - k - .1, y, z0 - .07], [x + h + k + .1, y + .12, z0], {bevel: .01});
  g.box([x - h - k - .06, y, z0 - .11], [x + h + k + .06, y + .09, z0 - .07], {bevel: .008});
  // Consoles beneath.
  for (const s of [-1, 1]) g.at(place(x + s * (h + k * .6), y, z0 - .11), () => {
    const c = range(0, 1, 12).map(t => [0, .018 + .075 * (1 - t) ** 1.4 + .012 * Math.sin(t * 6), -.26 * t]);
    g.loft(c.map(p => [[.045, 0, p[2]], [.045, p[1], p[2]], [-.045, p[1], p[2]], [-.045, 0, p[2]]]), {creaseCol: [1, 2], flip: true});
  });
  // Columns.
  for (const s of [-1, 1]) g.at(place(x + s * (h + k + .055), y + .065, z0), () => {
    const H = spring - z0 + (small ? .02 : .0), r = small ? .024 : .036;
    g.box([-r * 1.6, -.05, 0], [r * 1.6, r * 1.6, r * 2], {bevel: .006});
    g.turn([[r * 1.5, r * 2], [r * 1.35, r * 3], [r, r * 3.6], [r, H * .33], [r * 1.25, H * .345], [r * 1.25, H * .365], [r, H * .38], [r * .86, H - r * 5], [r * 1.1, H - r * 4.6], [r * .9, H - r * 4], [r * 1.7, H - r * 1.2]], 14);
    g.box([-r * 2, -.05, H - r * 1.2], [r * 2, r * 2, H], {bevel: .006});
  });
  if (small) {
    // Broken pediment with a shell between its scrolls.
    const top = z1 + .10, W = h + k + .13;
    g.box([x - W, y, top - .05], [x + W, y + .13, top], {bevel: .01});
    for (const s of [-1, 1]) {
      const pts = range(0, 1, 26).map(t => t < .5 ? [x + s * (W - .02 - (W - .11) * t * 2), y + .07, top + .02 + .15 * (1 - Math.cos(t * 2 * Math.PI / 2))] : (() => { const q = (t - .5) * 2 * 7, r = .036 * (1 - (t - .5) * 1.7); return [x + s * (.09 + r * Math.sin(q) * -1), y + .07 + .02 * (t - .5), top + .134 + r * Math.cos(q)]; })());
      g.tube(pts, .02, 7);
    }
    g.mat('gilt');
    g.at(place(x, y + .06, top + .1), () => { for (let i = -3; i <= 3; i++) g.tube(range(0, 1, 5).map(t => [Math.sin(i * .38) * .085 * t, .03 * Math.sin(t * 2.6), -.06 + Math.cos(i * .38) * .13 * t]), t => .006 + .01 * t, 6, {caps: true}); });
  }
}

// Shallow half-oval light above a window.
export function lunette(g, x, w, z0, h) {
  // It stands in the frieze, so it is set forward of the carving.
  const y = T + .05, arc = range(0, Math.PI, 20).map(q => [x + w / 2 * Math.cos(q), z0 + h * Math.sin(q)]);
  g.mat('lunette');
  g.fill(arc.map(p => [-p[0], p[1]]), ([u, v]) => [-u, y, v], {step: .12, uv: ([u, v]) => [clamp((-u - x) / w + .5), clamp((v - z0) / h)]});
  g.mat('mahoganyDark');
  const path = [...arc].reverse().map(p => [p[0], y, p[1]]);
  g.mould([[0, -.05], [.055, -.05], [.055, .02], [.03, .045], [0, .035], [0, -.05]].map(([o, u]) => [-o, u]), path, {up: [0, 1, 0], step: .4}); // frame and sill reach back to the wall
  g.box([x - w / 2 - .06, T, z0 - .05], [x + w / 2 + .06, y + .05, z0], {bevel: .008});
}

// Three-branched candle bracket.
export function bracket(g, x, z, {power = 2.2} = {}) {
  g.at(place(x, T + .02, z), () => {
    g.mat('gilt');
    g.at(place(0, 0, 0), () => g.loft([[.001, .03], [.03, .03], [.05, .012], [.055, 0]].map(([r, o]) => range(0, 6.283, 16).slice(0, 16).map(q => [r * Math.cos(q), o, r * 2 * Math.sin(q)])), {closeU: true, flip: true}));
    for (const s of [-1, 0, 1]) {
      const out = s ? .13 : .19, end = [s * .15, out, .05];
      g.mat('gilt');
      g.tube(range(0, 1, 10).map(t => [end[0] * t, .02 + (end[1] - .02) * Math.sin(t * Math.PI / 2), -.09 * Math.sin(t * Math.PI) + end[2] * t * t]), .0075, 6);
      g.at(place(...end), () => {
        g.turn([[.006, -.01], [.03, .0], [.034, .012], [.012, .016]], 10);
        g.mat('china'); g.turn([[.0105, .014], [.0105, .115], [0, .116]], 8);
        g.mat('shade'); g.turn([[.008, .116], [.0135, .135], [.009, .165], [0, .185]], 8);
      });
    }
    g.lamp([0, .2, .2], [1, .74, .48], power, .09);
  });
}
