// The lifebelt of 1912: overhead pattern, by Fosbery & Co, Rich Street, Limehouse.
//
// Two like halves, front and back, each of two sheets of linen sewn into six
// pockets round blocks of cork: two short rows by the neck, a long one at the
// foot. One piece of linen goes over the shoulders. Evidence and measures:
// crew/props/lifebelt.md; the drawn cloth and the stamps: lifebelt.py.
//
// It is drawn in the belt's own measures: u across, as one reads the stamps
// from left to right; v from the neck edge of the cork to the foot; t out of
// the plane between the halves, front above. `lay` then puts it down.
//
//   state 'folded'  as it was stowed: the halves together, the shoulders folded over, tapes tied
//         'open'    laid out in one length, outside up: 1.17 long
//         'hung'    over a hook at the wall by both shoulders; origin at the hook
//   Stacked: put one on another, STACK apart.
import {add, mul, sub, cross, dot, unit, smooth} from '../core.mjs';

export const HALF = .165, CORK = .445, SHOULDER = .139, THICK = .051, STACK = .110; // metres; in a stack the bows press into the belt above
const ROWS = [[0, .117], [.123, .233], [.239, CORK]], GAPS = [.120, .236]; // from the neck; lifebelt.py has them from the foot
const T = THICK / 2, MID = .0015 + T;                                       // half a thickness; the seam of a half from the middle plane
const noise = (a, b, c = 0) => { const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return (q - Math.floor(q)) * 2 - 1; };

// How full a pocket is at each distance from its edge, for the three forms.
const EDGE = {near: [[.0005, .70], [.0024, .90], [.0060, .98], [.0140, 1]], plain: [[.0014, .82], [.0080, 1]]};
// The lines of the net across one pocket from a to b: [where, how full].
const lines = (a, b, e, mid) => [...e.map(([d, f]) => [a + d, f]), ...(mid ? [[(a + b) / 2, 1.035]] : []), ...[...e].reverse().map(([d, f]) => [b - d, f])];

export default {
  name: 'lifebelt', label: 'Lifebelt: twelve blocks of cork in white linen',
  evidence: 'Fourteen belts of the ship (titaniclifebelts.net), above all Francatelli\'s and those of the Mariners\' Museum and the Maritime Museum, Liverpool; British report 1912, p. 19: 3,560 "of the latest improved overhead pattern"; Board of Trade circular 1412, 1908, for the linen and the tapes', status: 'photograph', ship: 'Titanic',
  note: '.584 long and .33 broad folded, about .107 thick: 23 x 12 to 13 1/2 in the museums. White, because new: the brown of the kept ones is age. How the tapes were tied on the shelf is inferred.',
  as: ['lower/lifebelt'], // the six stand-ins of trades/lower-crew.mjs
  mount: 'table', budget: 1400, wear: 0, material: 'store/linen-white', solid: false,
  options: {form: 'plain', state: 'folded'},
  forms: {near: {with: {form: 'near'}, at: 1.4, budget: 5900}, far: {with: {form: 'far'}, at: 4.5, budget: 60}},
  look: [0, 0, .06],
  photos: [
    {file: 'found/lifebelts/img_0733_colorcorrected.jpg', note: 'A belt of the ship laid down folded',
      points: [[.165, .292, .107, 790, 262], [.165, .292, 0, 738, 362], [-.165, .292, .107, 655, 53], [.165, -.153, .107, 232, 268], [-.165, -.153, .107, 258, 66], [0, -.153, .107, 246, 158], [0, .292, .107, 716, 148], [.165, -.033, .107, 366, 262], [.165, .083, .107, 514, 262]]},
    {file: 'found/lifebelts/2francatllifront_improved.png', note: 'Francatelli\'s, front'},
    {file: 'found/lifebelts/titanic-belfast-x-francatelli-lifejacket-005-high.jpg', note: 'The same, tied, Titanic Belfast'},
  ],
  // Each half as drawn, for whoever dresses a person in it one day.
  worn: {half: [.33, CORK], thick: THICK, shoulder: 2 * SHOULDER, strap: .063, neck: .20, open: 2 * (CORK + SHOULDER), note: 'cork edge to cork edge over the shoulders at least 50 in stretched, by the circular of 1908 with its tapes; four tapes, 38 in free length'},

  draw(g, p) {
    const {form, state} = p.with, near = form === 'near';
    const lay = {
      folded: ([u, v, t]) => [-u, v - (CORK - SHOULDER) / 2, MID + T + t],
      open: ([u, v, t], back) => back ? [-u, -2 * SHOULDER - v + SHOULDER, MID + T - .003 - t - 2 * MID + .0015] : [-u, v + SHOULDER, t - .0015],
      hung: ([u, v, t]) => [MID + T + .006 + t, u, -v - SHOULDER + .012],
    }[state];
    if (!lay) throw Error(`A lifebelt is folded, open or hung, not ${state}`);
    // A surface through rows of points that faces the way `out` says, in the belt's measures.
    const skin = (rows, out, back = false, o = {}) => {
      const R = rows.map(r => r.map(q => lay(q, back))), i = Math.min(R.length - 2, R.length >> 1), j = Math.min(R[0].length - 2, R[0].length >> 1), q = rows[i][j];
      const n = cross(sub(R[i][j + 1], R[i][j]), sub(R[i + 1][j], R[i][j])), w = sub(lay(add(q, mul(out(i, j), .001)), back), lay(q, back));
      g.loft(R, {...o, flip: dot(n, w) < 0});
    };
    const col = p.sheet('col'), side = p.sheet('seam'), cloth = () => g.mat('store/linen-white');

    if (form === 'far') {
      // Two slabs with chamfered edges, the drawn front above, and the shoulders.
      const e = .007, slab = (s, top) => {
        const z = [s * .0015, s * MID, s * (MID + T)], b = HALF, q = (u, v, t) => [u, v, t];
        const ring = (i, t) => [q(-b + i, i, t), q(b - i, i, t), q(b - i, CORK - i, t), q(-b + i, CORK - i, t)];
        cloth(); const r = [ring(0, z[0]), ring(0, z[2] - s * e), ring(e, z[2])];
        for (const [k, l] of [[0, 1], [1, 2]]) for (let i = 0; i < 4; i++) { if (k === 1 && !top) continue; const c = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; skin([[r[k][i], r[k][(i + 1) % 4]], [r[l][i], r[l][(i + 1) % 4]]], () => [c[0], c[1], k * s], !top); }
        if (!top) skin([[r[1][0], r[1][1]], [r[1][3], r[1][2]]], () => [0, 0, s], true);
        else { g.mat(col.mat); for (const [a, c, o] of [[-b + e, 0, 0], [0, b - e, 0]]) skin([[q(a, e, z[2]), q(c, e, z[2])], [q(a, CORK - e, z[2]), q(c, CORK - e, z[2])]], () => [0, 0, s], false, {uv: (i, j) => col.uv(j ? col.w - .4 : .4, i ? 4 : col.h - 4)}); }
      };
      slab(1, true); slab(-1, false); cloth();
      for (const s of [-1, 1]) { const y = [[s * .06, .0], [s * HALF, 0]], x = [[s * .1, -SHOULDER], [s * .160, -SHOULDER]], t = state === 'folded' ? [MID, -MID - .012] : [MID, 0];
        const r = [y.map(q => [...q, t[0]]), x.map(q => [...q, t[1]])]; skin(r, () => [0, 0, 1]); skin(r, () => [0, 0, -1]); }
      return;
    }

    // --- the cork pockets --------------------------------------------------------
    // How far the cloth stands off the seam at (u, v), 0 to 1; no two blocks are quite alike.
    const net = (kind, mid) => {
      const e = EDGE[kind], c = lines(.0012, HALF - .0004, e, mid);
      const U = [...[...c].reverse().map(([u, f]) => [-u, f, 0]), [0, .10, .5], ...c.map(([u, f]) => [u, f, 1])];
      const V = ROWS.flatMap(([a, b], k) => [...lines(a, b, e, mid).map(([v, f]) => [v, f, k]), ...(k < 2 ? [[GAPS[k], .10, k + .5]] : [])]);
      return {U, V};
    };
    const at = (s, [u, fu, c], [v, fv, r], q = 1) => {
      const full = Number.isInteger(c) && Number.isInteger(r) ? 1 + .05 * noise(c, r, s) + (fu * fv > .97 ? .02 * noise(c * 3, r * 5, s + 2) : 0) : 1;
      // Where the rows meet, the cloth is drawn in at the sides.
      const draw = 1 - .022 * (Math.abs(u) > .12 ? Math.exp(-((Math.min(...GAPS.map(x => Math.abs(v - x))) / .006) ** 2)) : 0);
      return [u * draw + .0022 * noise(r, 2, s), v + .0018 * noise(c, r + 7, s) * (fv < .2 ? 0 : 1) + .0016 * noise(s, r) * u / HALF, s * (MID + q * T * fu * fv * full)];
    };
    const flat = {near: net('near', true), plain: net('plain', false)}, top = flat[near ? 'near' : 'plain'], under = flat.plain;
    const face = (s, {U, V}, drawn) => {
      if (!drawn) { cloth(); skin(V.map(v => U.map(u => at(s, u, v))), () => [0, 0, s], s < 0); return; }
      g.mat(col.mat);
      for (const c of [0, 1]) {
        const W = c ? U.slice(U.length >> 1) : U.slice(0, (U.length >> 1) + 1), x0 = c ? 0 : -HALF;
        skin(V.map(v => W.map(u => at(s, u, v))), () => [0, 0, s], s < 0, {uv: (i, j) => col.uv(Math.min(col.w - .4, Math.max(.4, (W[j][0] - x0) / HALF * col.w)), Math.min(col.h - .4, Math.max(.4, col.h - V[i][0] * 1000)))});
      }
    };
    // Round the four sides of a half, over the seam from the outer sheet to the inner.
    const round = (s, {U, V}, fine) => {
      const over = fine ? [[1, 0], [.45, .0012], [0, .0026], [-.45, .0012], [-1, 0], [-2, -.007]] : [[1, 0], [0, .0024], [-2, -.004]]; // -2: the inner sheet, level again
      const [u0, u1, v0, v1] = [U[0], U.at(-1), V[0], V.at(-1)], n = Math.SQRT1_2;
      const way = [...V.map(v => [u1, v, 1, 0]), ...(fine ? [[u1, v1, n, n]] : []), ...[...U].reverse().map(u => [u, v1, 0, 1]), ...(fine ? [[u0, v1, -n, n]] : []), ...[...V].reverse().map(v => [u0, v, -1, 0]), ...U.map(u => [u, v0, 0, -1])];
      way.push(way[0]);
      let far = 0; const run = [0];
      const rows = way.map(([u, v, a, b], i) => {
        if (i) { const w = way[i - 1]; far += Math.hypot(u[0] - w[0][0], v[0] - w[1][0]) * 1000; run.push(far); }
        const o = at(s, u, v, 1), h = Math.abs(o[2]) - MID, ripple = fine ? 1 + .5 * noise(i, s) : 1;
        return over.map(([q, d]) => [o[0] + a * d * ripple, o[1] + b * d * ripple, s * (q < -1 ? .0002 :q === -1 ? MID - Math.min(T * .95, h * 1.3) : MID + h * q)]); // the weight above presses the inner edges together
      });
      g.mat(side.mat);
      // The drawing repeats every 204 mm, so the strip is laid in lengths that fit within it.
      for (let i = 1; i < rows.length; i++) {
        const a = run[i - 1], L = run[i] - a, from = (a % 204 + L > 203 ? L > 202 ? .8 : 203 - L : Math.max(.8, a % 204)), to = Math.min(203, from + L);
        seams.push({uv: (k, j) => side.uv(k ? to : from, 25 + Math.max(-24, Math.min(24, (Math.abs(rows[i - 1 + k][j][2]) - MID) * 1000))), i});
      }
      strip(rows, way, over, s, seams.splice(0));
    };
    const seams = [];
    // Normals are taken along the whole strip, so that its lengths join smoothly.
    const strip = (rows, way, over, s, list) => {
      const R = rows.map(r => r.map(q => lay(q, s < 0))), N = R.length - 1, C = over.length;
      const normal = (i, j) => {
        const [, , a, b] = way[i], same = k => k >= 0 && k <= N && way[k][2] === a && way[k][3] === b, i0 = same(i - 1) ? i - 1 : i, i1 = same(i + 1) ? i + 1 : i;
        const way1 = i0 === i1 ? sub(lay([rows[i][j][0] - b * .01, rows[i][j][1] + a * .01, rows[i][j][2]], s < 0), R[i][j]) : sub(R[i1][j], R[i0][j]);
        const n = cross(sub(R[i][Math.min(C - 1, j + 1)], R[i][Math.max(0, j - 1)]), way1), o = sub(lay(add(rows[i][j], [a * .001, b * .001, 0]), s < 0), R[i][j]);
        const m = Math.hypot(...n) < 1e-12 ? unit(o) : unit(n), q = dot(m, o) < 0 ? mul(m, -1) : m; return q;
      };
      for (const {uv, i} of list) {
        const v = [i - 1, i].map((k, e) => over.map((_, j) => g.vertex(R[k][j], normal(k, j), uv(e, j))));
        for (let j = 0; j < C - 1; j++) {
          const [a, b, c, d] = [v[0][j], v[0][j + 1], v[1][j + 1], v[1][j]], n = cross(sub(R[i - 1][j + 1], R[i - 1][j]), sub(R[i][j + 1], R[i - 1][j])), o = normal(i - 1, j);
          if (dot(n, o) > 0) { g.tri(a, b, c); g.tri(a, c, d); } else { g.tri(a, c, b); g.tri(a, d, c); }
        }
      }
    };
    face(1, top, true); round(1, top, near);
    face(-1, under, false); round(-1, under, near);

    // --- over the shoulders -----------------------------------------------------------
    // One smock-like piece: it hides the neck edge of the cork, and the neck is cut out of it.
    cloth();
    const cut = d => { const k = (d - .004) / (SHOULDER * .86); return k <= 0 ? .0006 : .100 * Math.sqrt(1 - (1 - Math.min(1, k)) ** 2) ** 1.15; }; // half the neck, `d` from the cork
    const hang = (d, front) => { const k = d / SHOULDER;
      if (state !== 'folded') return front ? MID * (1 - smooth(.1, 1, k)) + .003 : -MID * (1 - smooth(.1, 1, k)) - .003;
      const low = -MID - T; return front ? MID + .010 + (low + .017 - MID - .010) * smooth(-.05, 1.1, k) : -MID + (low + .004 + MID) * smooth(0, .45, k); };
    const D = near ? [-.0015, .004, .012, .024, .040, .060, .082, .104, .122, .133] : [-.0015, .008, .030, .070, .115, .133], S = near ? [0, .05, .25, .5, .75, .95, 1] : [0, .5, 1];
    for (const s of [-1, 1]) {
      const point = (d, k, front) => { const a = cut(d), b = HALF - .002 - .008 * smooth(0, 1, d / SHOULDER), u = a + (b - a) * k;
        const wave = near ? .0022 * Math.sin(u * 95 + s * 1.7 + d * 30) * smooth(0, .03, d) * (front ? 1 : .4) : 0; return [s * u, -d, hang(d, front) + wave]; };
      const row = (d, front) => S.map(k => point(d, k, front)), front = D.map(d => row(d, true)), back = D.map(d => row(d, false));
      const m = hang(.133, true), n = hang(.133, false), bend = (near ? [.25, .5, .75] : [.5]).map(w => S.map((k, j) => { const a = front.at(-1)[j], b = back.at(-1)[j]; return [a[0], a[1] - Math.sin(w * Math.PI) * Math.min(.006, Math.abs(m - n) / 2 + .001), a[2] + (b[2] - a[2]) * (1 - Math.cos(w * Math.PI)) / 2]; }));
      if (state === 'open') { skin(front.concat(bend.slice(0, 1)), () => [0, 0, 1]); skin(back, () => [0, 0, -1], true); continue; }
      const all = [...front, ...bend, ...[...back].reverse()], turn = (i, k) => i < front.length ? [0, 0, k] : i < front.length + bend.length ? [0, -k, 0] : [0, 0, -k];
      // The inner side lies a little within, or each would keep the light from the other.
      const mid = all.length >> 1, inner = all.map((r, i) => { const [, y, t] = turn(i, -1); return r.map(q => [q[0], q[1] + y * .0012, q[2] + t * .0012]); });
      skin(all, () => turn(mid, 1)); skin(inner, () => turn(mid, -1));
    }

    // --- the tapes ----------------------------------------------------------------------
    // Linen web an inch and a quarter broad, which rolls into a cord as soon as it is pulled.
    const face1 = MID + T + .0034, cord = (pts, r = .0040) => {
      const P = near ? smoothed(pts, .010) : pts, n = near ? 5 : 3; let turn = 0, side = null; const rows = P.map((q, i) => {
        const d = unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); side = unit(sub(side ?? [.3, .2, .9], mul(d, dot(side ?? [.3, .2, .9], d)))); const o = cross(d, side); if (i) turn += Math.hypot(...sub(q, P[i - 1])) / .055 * Math.PI;
        return Array.from({length: n}, (_, j) => { const a = j / n * 2 * Math.PI, c = Math.cos(a) * r * (near ? 1.25 : 1.1), e = Math.sin(a) * r * (near ? .74 : .9); return add(q, add(mul(side, c * Math.cos(turn) - e * Math.sin(turn)), mul(o, c * Math.sin(turn) + e * Math.cos(turn)))); }); });
      const L = rows.map(r => r.map(q => lay(q))), k = L.length >> 1, c = mul(L[k].reduce(add), 1 / n), m = cross(sub(L[k][1], L[k][0]), sub(L[k + 1]?.[0] ?? L[k][0], L[k][0]));
      g.loft(L, {closeU: true, flip: dot(m, sub(mul(add(L[k][0], L[k][1]), .5), c)) < 0});
    };
    if (state === 'open') { for (const v of GAPS) for (const s of [-1, 1]) cord([[s * (HALF - .008), v, MID], [s * (HALF + .006), v + .004, .010], [s * (HALF + .012), v + .05, .006], [s * (HALF + .006), v + .10, .006]]); return; }
    GAPS.forEach((v, k) => {
      const z = face1, x = k ? .034 : -.020; // where it is tied
      for (const s of [-1, 1]) cord([[s * (HALF - .010), v, -MID], [s * (HALF + .001), v, -MID + .010], [s * (HALF + .003), v, .010], [s * (HALF + .001), v + .001, z - .010], [s * (HALF - .009), v, z], [s * .08 + x / 2, v + .001 * s, z - .0008], [x, v, z + .0015]]);
      cord([[x - .007, v - .003, z + .002], [x, v, z + .0045], [x + .007, v + .003, z + .002]], .0058);
      const h = z + .0022, up = z + .005, m = k ? -1 : 1;
      cord([[x, v, h + .002], [x - m * .022, v + .012, up], [x - m * .052, v + .016, h + .004], [x - m * .066, v + .030, h], [x - m * .050, v + .040, h], [x - m * .022, v + .022, h + .004], [x, v + .001, h + .002]], .0036);
      cord([[x, v, h + .002], [x + m * .020, v + .016, up], [x + m * .044, v + .034, h + .003], [x + m * .050, v + .052, h], [x + m * .034, v + .052, h], [x + m * .012, v + .026, h + .004], [x, v + .001, h + .002]], .0036);
      const drop = k ? .125 : .085;
      cord([[x, v, h + .002], [x - m * .006, v + .022, h + .003], [x - m * .022, v + .052, h], [x - m * .016, v + drop, h]], .0036);
      cord([[x, v, h + .002], [x + m * .010, v + .020, h + .004], [x + m * .006, v + .050, h], [x + m * .024, v + drop * .86, h]], .0036);
    });
  },
};

// A smooth line through the points, with a new one about every `step`.
function smoothed(P, step) {
  const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const a = P[Math.max(0, i - 2)], b = P[i - 1], c = P[i], d = P[Math.min(P.length - 1, i + 1)], n = Math.max(1, Math.round(Math.hypot(...sub(c, b)) / step));
    for (let k = 1; k <= n; k++) { const t = k / n, u = t * t, w = u * t; out.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * w))); }
  }
  return out;
}
