// Joinery shared by both grand staircases. The iron is in stairs-iron.mjs.
//
// Forms from The Shipbuilder 1911, Fig. 73 (Olympic, A deck forward). Its
// camera was recovered from the plan: eye 1.14 m above the floor at x 156.4,
// y -2.25. With it the rail over the well stands .95 m, the pedestals .85 to
// 1.05 m and the windows run from .95 to 2.17 m.
import {place, mix, clamp, through} from '../core.mjs';
import {onWall} from '../fittings.mjs';
import {backFace, backFrame, farSide} from '../door-back.mjs';
import {freeEdge} from '../free-edge.mjs';
import {repeat} from '../props/_bend.mjs';
import {range, relief, dropHeight} from './stairs-sculpt.mjs';

export const F73 = 'Shipbuilder 1911, Fig. 73', F74 = 'Shipbuilder 1911, Fig. 74', F77 = 'Shipbuilder 1911, Fig. 77', F83 = 'Shipbuilder 1911, Fig. 83', NARA = 'NARA 5722336';
export const OLY = {status: 'sister', ship: 'Olympic'};
const TAU = Math.PI * 2;
export const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
export const mirrored = (g, draw) => { for (const m of [false, true]) g.at(place(0, 0, 0, 0, {mirror: m}), () => draw(g, m ? -1 : 1)); };

const volute = (cx, cz, r, from, turns, tight = .22, n = 13) => range(0, 1, n).map(t => { const q = from + turns * TAU * t, k = r * (1 - (1 - tight) * t ** .8); return [cx + k * Math.cos(q), cz + k * Math.sin(q)]; });

// --- carving --------------------------------------------------------------------
// Whatever is carved or wrought is an object with a maker of its own
// (crew/PROPS.md). Until he has made it, the kind named beside it stands there.
export const setProp = (g, name, kind, x, y, z, turn = 0, more = {}) => g.put(g.props ? 'prop/' + name : kind, x, y, z, turn, g.props ? {...more, stand: kind} : {scale: more.scale});
// True when the object is there, so that no stand-in need be drawn for it.
const madeFor = (g, name, more) => !!g.props?.make(g, name, more).kind;
const oakKind = (g, name, draw, more = {}) => g.kind(name, {material: 'stairsCarved', evidence: 'Rau, grand staircase of Olympic, 1911', ...OLY, ...more}, draw);

// Drop of fruit and leaves, w wide and h tall, its middle at x, y, z on the
// ground it is carved from, facing `turn`. `variant` 0, 1 or 2: which of the
// carver's drops; no two faces side by side have the same.
export function drop(g, w, h, x, y, z, turn, variant = 0) {
  const known = g.props?.found?.get('newel-drop')?.def?.options, size = {width: +w.toFixed(3), height: +h.toFixed(3), ...(known && 'variant' in known && {variant: (variant % 3 + 3) % 3})}, kind = `stairs/drop-${Math.round(w * 1000)}x${Math.round(h * 1000)}`;
  if (!madeFor(g, 'newel-drop', {with: size})) oakKind(g, kind, k => k.at(place(0, 0, 0, -Math.PI / 2), () => { const f = dropHeight(w, h, Math.round(w * 1000 + h * 100)); relief(k, -w / 2, -h / 2, w / 2, h / 2, .0005, f, w > .1 ? .0085 : .0075, {mask: (u, v) => f(u, v) > .0025}); }));
  return setProp(g, 'newel-drop', kind, x, y, z, turn, {with: size});
}

// Bands repeat: [length of one piece, height it is drawn at, its stand-in].
const leafFace = (k, l, h, mat, x0 = 0, x1 = 0) => { k.mat(mat); k.loft([[x0, -h / 2], [x1, h / 2]].map(([x, z]) => range(0, 1, 6).map(t => [x, l * (t - .5), z])), {uv: (i, j) => [i * .15, j / 6 * l]}); };
const BANDS = {
  'beam-leaf-band': [.35, .10, k => leafFace(k, .35, .10, 'stairsLeafBeam')],
  'hall-frieze': [.45, .13, k => leafFace(k, .45, .13, 'stairsLeafBeam')],
  'rail-leaf-band': [.50, .064, k => { for (const e of [0, Math.PI]) k.at(place(0, 0, 0, e), () => { k.mat('stairsLeafRail'); k.loft([[.030, -.032], [.040, .032]].map(([x, z]) => range(0, 1, 8).map(t => [x, .5 * (t - .5), z])), {uv: (i, j) => [i * .064, j / 8 * .5]}); }); }],
};
const bend = (p, o, closed) => p.map((q, i) => { const n = p.length, a = i ? p[i - 1] : closed ? p[n - 1] : null, b = i < n - 1 ? p[i + 1] : closed ? p[0] : null, r = (u, v) => { const l = dist(u, v); return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l]; }, A = a ? r(a, q) : r(q, b), B = b ? r(q, b) : A, t = o / Math.max(.4, 1 + A[0] * B[0] + A[1] * B[1]); return [q[0] + (A[0] + B[0]) * t, q[1] + (A[1] + B[1]) * t, q[2] ?? 0]; });
// A carved band on the face of a moulding, from `foot` to `head`, each [out, z]
// as in `mould`: out to the right of travel. A negative `out` is a face that
// looks to the left. `ends`: what posts or walls take of the path at its two
// ends, in the order of travel. A fourth number of a point makes the band so
// many times as tall there. `pitch`: a carver's other length of the repeat.
export function band(g, name, path, [o0, z0], [o1, z1], {closed = false, left = o0 + o1 < 0, ends: [e0, e1] = [0, 0], pitch} = {}) {
  const [l, tall, draw] = BANDS[name], height = Math.hypot(o1 - o0, z1 - z0); if (z1 - z0 < .02) return;
  const line = bend(path, (o0 + o1) / 2, closed).map((p, i) => [p[0], p[1], p[2] + (z0 + z1) / 2, path[i][3] ?? 1]), kind = 'stairs/' + name;
  repeat(g, name, left ? line : line.reverse(), {size: [l, tall], pitch, height, lean:Math.atan2((left ? -1 : 1) * (o1 - o0), z1 - z0), closed, ends: left ? [e0, e1] : [e1, e0], stand: () => { oakKind(g, kind, draw); return kind; }});
}

// --- steps -----------------------------------------------------------------------
// Front of a step, from Rau's plate 13235 and H1575, H1576: an oak riser with a
// small hollow moulding, and over it an upright strip of metal .042 high to the
// very edge, screwed on every .16 m, the screws up and down in turn. The pale
// covering of the tread ends behind the edge of the strip, .003 of which shows.
// That the metal is brass is inferred: the list of 1935 names brass nosings on
// other stairs of Olympic. `at(o, z)` gives the points of the front edge, o out
// of the riser. The tread begins at COVERED, measured the same way.
const LIP = .028, STRIP = .042, SPACE = .16;
export const COVERED = LIP - .003, METAL = 'stairsNosing';
// The covering: a pale sheet without joints, pattern or ribs, of about the tone
// of the floor beside it (1.2 to 1.3 times as light on three plates). Material
// not stated anywhere: linoleum is inferred from
// the first-class saloon, where The Shipbuilder names it (evidence/magazine p0262).
export const COVER = 'stairsTread', COVER_D = 'stairsTreadDark';   // the second up from D (H1597)
export function stepFront(g, at, low, z, {flip = false, grain = 0, way} = {}) {
  const lay = (rows, crease, u) => g.loft(rows.map(([o, h]) => at(o, h)), {flip, creaseRow: crease, uv: (a, b) => [a * .03 + grain, u[b]]});
  const edge = at(LIP, z), u = way ?? edge.reduce((l, p, i) => [...l, i ? l[i - 1] + dist(edge[i - 1], p) : 0], []);
  g.mat('stairsOak'); lay([[0, low], [0, z - .066], [.010, z - .058], [.012, z - .046], [LIP - .002, z - STRIP - .0005]], [1, 3], u);
  g.mat(METAL); lay([[LIP - .002, z - STRIP - .0005], [LIP, z - STRIP], [LIP, z - .001], [LIP - .001, z], [COVERED, z]], [1, 2, 3], u);
  // Heads of the screws, a little sunk and dull, each with its slot.
  const far = at(LIP + 1, z), L = u.at(-1) - u[0], n = Math.max(1, Math.round((L - .10) / SPACE));
  for (let i = 0; i <= n; i++) {
    const s = u[0] + .05 + (L - .10) * i / n; let j = 1; while (j < u.length - 1 && u[j] < s) j++;
    const t = (s - u[j - 1]) / (u[j] - u[j - 1] || 1), k = c => mix(edge[j - 1][c], edge[j][c], t), O = [mix(far[j - 1][0], far[j][0], t) - k(0), mix(far[j - 1][1], far[j][1], t) - k(1)], l = Math.hypot(...O), N = [O[0] / l, O[1] / l, 0], E = [-N[1], N[0]], h = z - STRIP / 2 + (i % 2 ? .006 : -.006);
    const v = (a, b, o) => g.vertex([k(0) + N[0] * o + E[0] * a, k(1) + N[1] * o + E[1] * a, h + b], N, [a, b]), r = .0045, turn = i * 2.4 + grain * 9;
    g.mat('stairsGilt'); const ring = range(0, 7, 7).map(q => v(r * Math.cos(q * Math.PI / 4), r * Math.sin(q * Math.PI / 4), .0004)); for (let q = 1; q < 7; q++) g.tri(ring[0], ring[q], ring[q + 1]);
    g.mat('stairsIron'); const c = Math.cos(turn), w = Math.sin(turn), slot = [[-r, -.0008], [r, -.0008], [r, .0008], [-r, .0008]].map(([a, b]) => v(a * c - b * w, a * w + b * c, .0008)); g.tri(slot[0], slot[1], slot[2]); g.tri(slot[0], slot[2], slot[3]);
  }
}

// --- posts and columns -----------------------------------------------------------
// Width, height and base of each sort of post. A newel stands 1.16 over the
// tread it stands on. That on a landing begins .12 lower, in the string. Beside
// a level rail every cap lies just over the rail, that of a newel with a
// pineapple too (Rau, boat deck, LoC 8468): hence the low sorts.
// A post on a landing goes straight into the string, without mouldings at its foot
// (LoC 13235, H1577); the one at the head of the middle rail is .84 to .90 high, quite
// plain, under a cap .21 broad (H1577, H1578; H1579). It was 1.10 high.
// `pair`: the pedestal that carries two columns, a fourth number its length: .68 by .30
// and .94 high on D (H1597), as long under the two of A (H1577). `pairFoot`
// is where the lower rail of D runs into the shaft over it, at 1.21.
export const POSTS = {newel: [.235, 1.16, .16], newelHead: [.235, 1.28, 0], newelLow: [.235, .97, .16], slim: [.17, .85, 0], stool: [.26, .96, .16], stoolWell: [.26, .96, .16], stoolD: [.30, .96, .16], pair: [.27, .96, .16, .60], pairD: [.29, .94, .16, .68], pairFoot: [.17, 1.22, .16],
  // Round the after well on A the posts are slimmer: foot .27, shaft .22, foot block .21
  // to .22 high (the photograph of the after hall, camera good to .03; they were those of
  // the forward hall). Before the middle of the bow stands a plain one as thin as the rail.
  stoolAft: [.21, .96, .21], stoolAftSide: [.21, .96, .21], stoolAftBow: [.21, .96, .21], stoolAftMid: [.17, .96, 0]};
// Faces without a panel, 0 forward, 2 aft. On the landing the rail of the lower
// flight dies into plain oak; the carving is on the faces beside it (Rau, LoC
// 13235, both posts).
// The after face and the one to the well of the post at the stair wall are plain (H1577).
export const PLAIN = {newelHead: [2], slim: [0, 1, 2, 3], stoolWell: [2, 3],
  // Round the after well every post is plain on its face to the well (H1576, H1579).
  stoolAftSide: [3], stoolAftBow: [0], stoolAftMid: [0, 1, 2, 3]};
export const PEDESTAL = .93;                      // height of the bowed pedestal
// Mouldings of a post H tall round its shaft: foot, neck and cap, [out, z].
const ROUND = (H, base) => [
  base ? [[.03, 0], [.03, base], [.022, base + .012], [.012, base + .02], [.008, base + .035], [0, base + .04]] : [[0, 0], [0, .04]],
  [[0, H - .15], [.007, H - .147], [.007, H - .135], [0, H - .132]],
  [[0, H - .075], [.008, H - .07], [.012, H - .055], [.026, H - .04], [.030, H - .025], [.040, H - .02], [.040, H - .004], [.034, H]]];
// Half breadths [x, y] of a post between two heights over its foot; nothing
// where it does not stand. The pedestal is taken with its bow and its carving.
function girth(sort, z0, z1) {
  if (sort === 'pedestal') return z1 < 0 || z0 > PEDESTAL ? null : [.203, .212];
  const [w, H, base, long = w] = POSTS[sort]; if (z1 < 0 || z0 > H) return null;
  let out = 0;
  for (const row of ROUND(H, base)) for (let i = 1; i < row.length; i++) {
    const [[a, p], [b, q]] = [row[i - 1], row[i]], lo = Math.max(p, z0), hi = Math.min(q, z1); if (lo > hi) continue;
    for (const z of [lo, hi]) out = Math.max(out, mix(a, b, (z - p) / (q - p || 1)));
  }
  return [w / 2 + out, long / 2 + out];
}
// How much of the two ends of `path` lies inside the posts that stand there,
// for something from z0 to z1 over the path. A post is [sort, x, y, z of its
// foot, turn]. What is carved or wrought ends at the face of the post, so the piece
// from the maker ends there too.
// `wide` is half its breadth: where a line meets a post askew, one edge of the
// piece comes to it first.
export function taken(path, posts, z0, z1, wide = .034) {
  const one = way => {
    // No further than the middle: beyond it stands the other post.
    const reach = Math.min(.4, way.reduce((l, p, i) => i ? l + dist(way[i - 1], p) : 0, 0) / 2);
    let far = 0, run = 0;
    for (let i = 1; i < way.length && run < reach; i++) {
      const [p, q] = [way[i - 1], way[i]], l = dist(p, q), n = Math.max(1, Math.ceil(l / .001)), side = [-(q[1] - p[1]) / (l || 1), (q[0] - p[0]) / (l || 1)];
      for (let k = 0; k <= n && run + l * k / n < reach; k++) {
        const t = k / n, [x, y, z] = [0, 1, 2].map(c => mix(p[c], q[c], t));
        for (const [sort, u, v, foot, turn = 0] of posts) { const r = girth(sort, z + z0 - foot, z + z1 - foot), c = Math.cos(turn), s = Math.sin(turn); if (r && [-wide, 0, wide].some(e => { const a = x + e * side[0] - u, b = y + e * side[1] - v; return Math.abs(a * c + b * s) < r[0] && Math.abs(b * c - a * s) < r[1]; })) far = Math.max(far, run + l * t + .001); }
      }
      run += l;
    }
    return far;
  };
  return [one(path), one([...path].reverse())];
}
// The fruit hangs within its frame, dark behind it (H1597, LoC 13235; board 2413).
export const SUNK = .030;
const EDGE_OF = .042, field =(w, H, base) => ({w: w - 2 * EDGE_OF, z0: base + .085, z1: H - .19});
// A post with a drop in the panel of each face.
export function newel(g, sort, x, y, z, turn = 0) {
  const [w, H, base, long] = POSTS[sort], f = field(w, H, base), r = w / 2 - SUNK;
  g.put('stairs/' + sort, x, y, z, turn);
  const from = whichDrop(x, y, z);
  // Two panels on each long side of a pedestal for two columns, one at each end.
  if (long) { const c = Math.cos(turn), s = Math.sin(turn), h = f.z1 - f.z0, m = z + (f.z0 + f.z1) / 2, at = (a, b, t, k, u = f.w, v = h) => drop(g, u, v, x + a * c - b * s, y + a * s + b * c, m, turn + t, from + k); for (const e of [-1, 1]) { for (const [i, q] of sort === 'pairD' ? [[1, 0]] : [[1, 0], [-1, Math.PI]]) at(i * r, e * long / 4, q, e + i); at(0, e * (long / 2 - SUNK), e * Math.PI / 2, e + 2, ...(sort === 'pairD' ? [.110, h - .10] : [])); } return; }   // on D the ends carry a small flat piece (H1597)
  for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2; if (!PLAIN[sort]?.includes(i)) drop(g, f.w, f.z1 - f.z0, x + r * Math.cos(a), y + r * Math.sin(a), z + (f.z0 + f.z1) / 2, a, from + (i & 1) + (i === 2 ? 2 : 0)); }
}
// With which of the three a post begins: by its place, so the same on every
// build. The three faces one sees of a post then differ.
export const whichDrop = (x, y, z) => Math.abs(Math.round(x * 2) + Math.round(y * 2) + Math.round(z)) % 3;
function square(g, w, rows, long = w) {
  // rows: [out, z] from the bottom, drawn as a mitred moulding round a post.
  const h = w / 2, l = long / 2;
  g.mould(rows, [[-h, -l, 0], [h, -l, 0], [h, l, 0], [-h, l, 0]], {closed: true, step: 1});
}
// Post w wide and H tall with a sunk panel in each face. What is carved in
// the panels is set beside it: newel() above.
export function post(g, w, H, {base = .16, oak = 'stairsOak', plain = [], long = w, ring = false} = {}) {
  g.mat(oak);
  for (const rows of ROUND(H, base)) square(g, w, rows, long);
  const k = w / 2 + .034, l = long / 2 + .034; g.quad([-k, -l, H], [2 * k, 0, 0], [0, 2 * l, 0], {step: 1});
  const m = EDGE_OF, {z0, z1} = field(w, H, base), two = long > w;
  // The after face of the double pedestal on D: one sunk panel with a raised ring .47
  // across round a dished field, held by a small block on each side (H1597).
  if (ring) g.at(place(-w / 2, 0, 0, Math.PI / 2), () => {
    const h = long / 2, a = h - .05, c = (z0 + z1) / 2, r = Math.min(.21, (z1 - z0) / 2 - .035, a - .03), q = (x0, u, x1, v, y = 0) => g.quad([x1, y, u], [x0 - x1, 0, 0], [0, 0, v - u], {step: .5, uv: (s, t) => [s, t]});
    q(-h, base + .04, h, z0); q(-h, z1, h, H - .07); q(-h, z0, -a, z1); q(a, z0, h, z1); q(-a, z0, a, z1, -.022);
    g.mould([[0, 0], [-.004, .004], [-.010, .002], [-.014, -.010], [-.018, -.022]], [[-a, 0, z0], [-a, 0, z1], [a, 0, z1], [a, 0, z0]], {closed: true, up: [0, 1, 0], step: 1});
    const turn = [[r + .026, -.022], [r + .026, -.010], [r + .018, .006], [r + .008, .008], [r - .002, .002], [r - .010, -.012], [r - .014, -.013], [r - .022, -.022], [r * .6, -.033], [.001, -.038]]; g.loft(turn.map(([o, y]) => Array.from({length: 40}, (_, i) => { const t = -i / 40 * TAU; return [o * Math.cos(t), y, c + o * Math.sin(t)]; })), {closeU: true});
    for (const [x, u, s, t] of [[-a + .008, c, 1, 0], [a - .008, c, 1, 0], [0, z0 + .008, 0, 1], [0, z1 - .008, 0, 1]]) { const k = r + .024, l = s ? [Math.sign(x) * k, x] : [-.022, .022], v = t ? [c + Math.sign(u - c) * k, u] : [c - .022, c + .022]; g.box([Math.min(...l), -.022, Math.min(...v)], [Math.max(...l), -.004, Math.max(...v)], {bevel: .004}); }
  });
  for (let i = 0; i < 4; i++) for (const e of ring && i === 2 ? [] : two && !(i % 2) ? [-1, 1] : [0]) g.at(place(0, 0, 0, i * Math.PI / 2), () => {
    // Frame of the panel. The wall frame faces +y with x to the right.
    const h = two && !(i % 2) ? long / 4 : w / 2;
    g.at(place(i % 2 ? long / 2 : w / 2, e * long / 4, 0, -Math.PI / 2), () => {
      g.mat(oak);
      const q = (a, b, c, e, y = 0) => g.quad([c, y, b], [a - c, 0, 0], [0, 0, e - b], {step: .5, uv: (s, t) => [s, t]});
      if (plain.includes(i)) return q(-h, base + .04, h, H - .07);
      q(-h, base + .04, h, z0); q(-h, z1, h, H - .07); q(-h, z0, -h + m, z1); q(h - m, z0, h, z1);
      g.mould([[0, 0], [-.004, .004], [-.009, .003], [-.011, -.008], [-.015, -.009], [-.017, -.018], [-.021, -.019], [-.023, -SUNK]], [[-h + m, 0, z0], [-h + m, 0, z1], [h - m, 0, z1], [h - m, 0, z0]], {closed: true, up: [0, 1, 0], step: 1});
      q(-h + m, z0, h - m, z1, -SUNK);
    });
  });
}
// Carved finial: a pineapple in an urn of leaves, on a foot of four scrolls.
// .33 m high, scaled from the caps of the newels in Rau's photograph; one at
// Alnwick, of the same pattern, gives the leaves.
export function finial(g, k = 1) {
  g.at(place(0, 0, 0, 0, {scale: k}), () => {
    g.mat('stairsCarved');
    // Foot: hollow sides that sweep up to a waist, a coil at each corner.
    const foot = (w, z, hollow) => Array.from({length: 24}, (_, j) => { const a = j / 24 * TAU, c = Math.abs(Math.cos(2 * a)), r = w * (1 - hollow * c); return [r * Math.cos(a), r * Math.sin(a), z]; });
    g.loft([foot(.106, 0, .22), foot(.106, .016, .22), foot(.096, .026, .24), foot(.070, .048, .28), foot(.046, .072, .20), foot(.036, .092, .04), foot(.044, .102, 0), foot(.034, .112, 0)], {closeU: true, creaseRow: [1]});
    for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, (i + .5) * Math.PI / 2), () => {
      g.tube([...volute(.082, .030, .022, -Math.PI / 2, -1.15, .25, 11).reverse(), [.060, .064], [.044, .094]].map(([u, v]) => [u, 0, v]), t => .0115 - .003 * t, 6, {caps: true});
    });
    // Urn, ribbed by the leaves that wrap it.
    const urn = [[.034, .108], [.062, .124], [.078, .150], [.080, .178], [.070, .204], [.066, .222], [.072, .238]];
    g.loft(urn.map(([r, z], i) => Array.from({length: 48}, (_, j) => { const a = j / 48 * TAU, q = r * (1 + .055 * Math.cos(8 * a) * (i ? 1 : 0) + .018 * Math.cos(24 * a)); return [q * Math.cos(a), q * Math.sin(a), z]; })), {closeU: true});
    // A leaf that rises from the bowl and curls over at its tip.
    const leaf = (a, r0, z0, h, out, w) => g.at(place(0, 0, 0, a), () => g.loft(range(0, 1, 8).map(t => { const q = t * 3.7, r = r0 + out * (t < .55 ? .45 * t / .55 : .45 + .55 * Math.sin((t - .55) / .45 * Math.PI * .75)), z = z0 + h * (t < .55 ? t / .55 : 1 - .55 * (1 - Math.cos((t - .55) / .45 * Math.PI * .8)) / 2), b = w * (.55 + .45 * Math.sin(Math.min(1, t * 1.3) * Math.PI)); void q; return [[r - .006, -b, z - .004], [r + .007, -b * .5, z], [r, 0, z - .003], [r + .007, b * .5, z], [r - .006, b, z - .004]]; }), {both: true}));
    for (let i = 0; i < 4; i++) leaf((i + .5) * Math.PI / 2, .066, .140, .078, .066, .024);
    for (let i = 0; i < 8; i++) leaf(i / 8 * TAU, .062, .200, .056, .034, .020);
    // Pineapple: bosses in spirals.
    const R = 11, C = 40; g.loft(range(0, 1, R).map((t, i) => Array.from({length: C}, (_, j) => { const a = j / C * TAU, r = .066 * Math.cos(t * 1.50) ** .72, b = Math.abs(Math.sin(5 * a + i * Math.PI / 4)) * Math.abs(Math.cos(5 * a - i * Math.PI / 4)), q = Math.max(.001, r * (.93 + .15 * b)); return [q * Math.cos(a), q * Math.sin(a), .232 + .098 * t]; })), {closeU: true});
  });
}
// Shaft that stands on a pedestal, up to its capital, which is set above it.
// H is the top of the capital. The ring at the head of the shaft belongs to the
// order and comes with the capital, which covers where the shaft ends (#1793).
export const CAP = .20, HEAD = .19;
// The shaft is .136 to .140 thick, on a low block and two thin rings (H1577, H1578,
// LoC 8468). It was .156 on a block .055 high with a broad base.
export const SHAFT = .069;
export function column(g, H, {ped = POSTS.stool[1], w = .26, r = SHAFT, oak = 'stairsOak', square: flat = false} = {}) {
  const b = ped, top = H, cap = CAP;
  g.mat(oak);
  if (flat) {
    g.box([-w * .44, -w * .44, b], [w * .44, w * .44, b + .055], {bevel: .006});
    // Square fluted shaft, as in the reception room. Seven flutes to a side, filled with
    // rounds up to 1.60 over the floor (H1597).
    const f = 7, h = r, FULL = 1.60;
    for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2), () => {
      const sect = d => { const p = [[h, -h]]; for (let k = 0; k < f; k++) { const c = -h + 2 * h * (k + .5) / f; for (const q of range(0, Math.PI, 4)) p.push([h - .012 * d * Math.sin(q), c - h / f * .78 * Math.cos(q)]); } p.push([h, h]); return p; };
      const rows = [[b + .055, 0], [b + .15, 0], [b + .18, .25], [FULL, .25], [FULL + .012, 1], ...range(FULL + .1, top - cap - .15, 2).map(z => [z, 1]), [top - cap - .06, 1], [top - cap - .03, 0], [top - HEAD, 0]];
      g.loft(rows.map(([z, d]) => sect(d).map(p => [p[0], p[1], z])), {creaseCol: range(1, 5 * f, 5 * f - 1), uv: (a, c) => [c * .012, rows[a][0]]});
    });
    square(g, 2 * r, [[.026, b + .055], [.026, b + .085], [.012, b + .10], [.004, b + .12]]);
  } else {
    g.box([-r - .034, -r - .034, b], [r + .034, r + .034, b + .025], {bevel: .004});
    g.turn([[r + .020, b + .025], [r + .028, b + .034], [r + .028, b + .042], [r + .016, b + .050], [r + .012, b + .060], [r + .022, b + .068], [r + .022, b + .076], [r + .010, b + .084], [r + .002, b + .100],
      ...range(b + .45, top - cap - .3, 3).map((z, i) => [r * (1 - .012 * i), z]), [r * .95, top - .26], [r * .95, top - HEAD * .9]], 28);
  }
}
// Small scrolled capital, hanging from its top: abacus on four scrolls, with
// leaves between, on the head of a shaft of radius r.
export function capital(g, r, {flat = false, oak = 'stairsOak', carve = 'stairsCarved'} = {}) {
  const top = 0, cap = CAP, a = r + .055; g.mat(oak);
  if (flat) g.box([-r, -r, -cap], [r, r, -.04], {skip: '+z-z'}); else g.turn([[r * .95, -cap], [r * .95, -cap + .05], [r + .02, -.06]], 28);
  g.box([-a, -a, top - .042], [a, a, top - .02], {bevel: .005}); g.box([-a - .012, -a - .012, top - .02], [a + .012, a + .012, top], {bevel: .005});
  g.mat(carve);
  for (let i = 0; i < 4; i++) g.at(place(0, 0, top - cap, (i + .5) * Math.PI / 2), () => {
    const R = r + .052;
    g.tube([[r * .7, 0, .125], [R - .03, 0, .148], ...volute(0, 0, .036, Math.PI / 2, -1.6, .2, 16).map(([u, v]) => [R + u * .9 - .002, 0, v + .108])], .0125, 7, {caps: true});
    for (const e of [-1, 1]) g.at(place(0, 0, 0, e * .42), () => g.loft(range(0, 1, 5).map(t => { const z = .10 * t, o = r * .97 + .012 + .034 * t ** 2.4, k = .036 * Math.sin(Math.min(1, t * .8 + .22) * Math.PI * .9); return [[o - .008, -k, z], [o + .006, 0, z], [o - .008, k, z]]; }), {}));
    g.at(place(0, 0, 0, Math.PI / 4), () => { for (const [y, z, q] of [[0, .118, .018], [-.026, .114, .012], [.026, .114, .012], [0, .09, .012]]) g.at(place(r + .034, y, z), () => g.turn([[0, -q], [q * .86, -q * .5], [q, 0], [q * .86, q * .5], [0, q]], 8)); });
  });
}
// Bowl of beads hung close under a ceiling. Origin at the ceiling.
export function bowl(g, k = 1) {
  // .305 across the rim, the size of the 1935 list below the boat deck. Rim of
  // gilt leaves, strings of cut beads and a boss of leaves: a whole one sold
  // from Olympic (found/survivors/ro_181009022.jpg).
  const r = .142 * k;
  g.mat('stairsGilt');
  g.turn([[r * .34, -.050 * k], [r * .55, -.045 * k], [r * .62, -.02 * k], [r * .62, 0]], 20);
  g.turn([[r * .97, -.100 * k], [r * 1.05, -.097 * k], [r * 1.075, -.086 * k], [r * 1.02, -.060 * k], [r * .96, -.052 * k], [r * .34, -.050 * k]], 28);
  for (let i = 0; i < 26; i++) g.at(place(r * 1.05 * Math.cos(i / 26 * TAU), r * 1.05 * Math.sin(i / 26 * TAU), 0), () => g.turn([[0, -.093 * k], [.0075 * k, -.084 * k], [.0085 * k, -.072 * k], [0, -.056 * k]].map(([a, z]) => [a, z]), 5));
  g.mat('stairsBeads');
  g.loft(range(0, 1, 7).map(t => Array.from({length: 24}, (_, j) => { const a = j / 24 * TAU, q = t * Math.PI / 2; return [r * .97 * Math.cos(q) * Math.cos(a), r * .97 * Math.cos(q) * Math.sin(a), (-.092 - .125 * Math.sin(q)) * k]; })), {closeU: true, flip: true, uv: (i, j) => [j / 24 * .72, i / 7 * .36 * .55]});
  g.mat('stairsGilt');
  // Wires that carry the strings of beads.
  const dome = (q, a, o) => { const c = r * (.97 + o) * Math.cos(q); return [c * Math.cos(a), c * Math.sin(a), (-.092 - (.125 + o * .17) * Math.sin(q)) * k]; };
  for (let i = 0; i < 16; i++) g.tube(range(0, Math.PI / 2 - .12, 5).map(q => dome(q, i / 16 * TAU, .008)), .0016 * k, 3);
  for (const q of [.42, .86]) g.tube(range(0, TAU, 24).map(a => dome(q, a, .008)), .0016 * k, 3);
  g.turn([[0, -.252 * k], [.010 * k, -.247 * k], [.013 * k, -.238 * k], [.008 * k, -.229 * k], [.024 * k, -.222 * k], [.030 * k, -.214 * k], [.022 * k, -.208 * k]], 10);
  for (let i = 0; i < 6; i++) g.at(place(.024 * k * Math.cos(i / 6 * TAU), .024 * k * Math.sin(i / 6 * TAU), 0), () => g.turn([[0, -.232 * k], [.008 * k, -.224 * k], [0, -.212 * k]].map(([a, z]) => [a, z]), 5));
}

// --- oak walls ----------------------------------------------------------------------
export const T = .06;                              // lining over the middle of a wall
export const inWall = (g, p, q, z, draw) => g.at(onWall(p, q, 0, z), () => draw(dist(p, q)));
// The same for a wall that follows the sheer of its deck: over 8 m the floor and
// the ceiling of a hall rise .12. Upright stays upright.
export const inSlopedWall = (g, p, q, floor, draw) => { const l = dist(p, q), a = floor(p[0]), m = onWall(p, q, 0, a); m.X = [m.X[0], m.X[1], (floor(q[0]) - a) / l]; g.at(m, () => draw(l)); };
const gaps = (l, holes) => { const out = []; let a = 0; for (const h of [...holes].sort((p, q) => p.a - q.a)) { if (h.a - a > .02) out.push([a, h.a]); a = Math.max(a, h.b); } if (l - a > .02) out.push([a, l]); return out; };
// A moulding along a wall from b to a. At an outer corner it is mitred: it turns
// there for a hair's breadth into the wall round the corner.
const turned = (a, b, y, l, out) => [...out[1] && b > l - 1e-4 ? [[b, y - .003, 0]] : [], [b, y, 0], [a, y, 0], ...out[0] && a < 1e-4 ? [[a, y - .003, 0]] : []];
const run = (g, outline, list, y, l, out, step = .5) => { for (const [a, b] of list) g.mould(outline, turned(a, b, y, l, out), {step}); };
// Raised panel with a bold moulding round it.
export function raised(g, x0, z0, x1, z1, y, {bold = 1, oak = 'stairsOak'} = {}) {
  if (x1 - x0 < .07 || z1 - z0 < .07) return;
  g.mat(oak);
  const m = Math.min(1, (x1 - x0) / .25) * bold;
  g.mould([[0, 0], [0, .010], [-.008, .020], [-.018, .022], [-.024, .014], [-.036, .010], [-.040, .004]].map(([o, u]) => [o * m, u]), [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], {closed: true, up: [0, 1, 0], step: .6});
  const b = .04 * m, c = Math.min(.045, (x1 - x0) * .14), f = (e, d) => [[x0 + e, y + d, z0 + e], [x1 - e, y + d, z0 + e], [x1 - e, y + d, z1 - e], [x0 + e, y + d, z1 - e]], p = f(b, .004), q = f(b + c, .014);
  // Bevel round the field: the grain runs along each of its four pieces, in
  // metres, and they meet in a mitre (#1305).
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, r = [[p[j], p[i]], [q[j], q[i]]]; g.loft(r, {uv: (a, k) => [a * c + x0 * 1.7 + i * .31, r[a][k][i % 2 ? 2 : 0]]}); }
  g.quad([x1 - b - c, y + .014, z0 + b + c], [x0 - x1 + 2 * (b + c), 0, 0], [0, 0, z1 - z0 - 2 * (b + c)], {step: .4, uv: x1 - x0 > 2.2 * (z1 - z0) ? (s, t) => [t + z0, s + x0 * 1.7] : (s, t) => [s + x0 * 1.7, t + z0]});   // grain along the longer way of a low panel
}
// Tall flat panel in a broad stepped frame, .10 wide, whose foot may rake: beside
// the clock (Rau's plate 13235). z0 and z1 are its lower corners at x0 and x1.
export function tallPanel(g, x0, z0, x1, z1, top, y) {
  g.mat('stairsOak'); const W = .10, k = (z1 - z0) / (x1 - x0), t = W * (Math.hypot(1, k)), low = x => z0 + (x - x0) * k;
  g.mould([[0, 0], [0, .014], [-.012, .026], [-.030, .030], [-.044, .019], [-.066, .016], [-.074, .021], [-.086, .015], [-W, .004]], [[x0, y, z0], [x0, y, top], [x1, y, top], [x1, y, z1]], {closed: true, up: [0, 1, 0], step: .5});
  const a = x0 + W, b = x1 - W, n = 4; g.loft(range(0, 1, 6).map(v => range(0, 1, n).map(u => { const x = mix(b, a, u); return [x, y + .004, mix(low(x) + t, top - W, v)]; })), {uv: (i, j) => [mix(b, a, j / n) * 1.0 + x0, mix(z0 + t, top - W, i / 6)]});
}
// Plain broad pilaster on a wider backing, both with a head of three steps right
// under the entablature (same plate). `w` face, [a, b] the backing.
export function broadPilaster(g, x, w, [a, b], z0, z1, y, {foot = true} = {}) {
  g.mat('stairsOak'); const h = w / 2;
  g.box([a, y, z0], [b, y + .020, z1], {bevel: .003}); g.box([x - h, y + .018, z0], [x + h, y + .046, z1], {bevel: .004});
  for (const [p, q, d] of [[a, b, .020], [x - h, x + h, .046]]) for (const [o, lo, hi] of [[.012, .150, .128], [.024, .095, .050], [.040, .050, 0]]) g.box([p - (d > .03 ? o : 0), y, z1 - lo], [q + (d > .03 ? o : 0), y + d + o, z1 - hi], {bevel: .006});
  if (foot) { g.box([a, y, z0], [b, y + .032, z0 + .10], {bevel: .006}); g.box([x - h - .014, y, z0], [x + h + .014, y + .062, z0 + .10], {bevel: .008}); }
}
// Pedestal of a pilaster: skirting and rail of the wall break forward round it.
// Over the landing of A .33 to .36 wide under a cap of .39 to .42, on five plates.
export function pedestalOn(g, x, w, z0, z1, y, {out = .062} = {}) {
  g.mat('stairsOak'); const h = w / 2, path = [[x + h, y, 0], [x + h, y + out, 0], [x - h, y + out, 0], [x - h, y, 0]];
  g.box([x - h, y, z0], [x + h, y + out, z1 - .01], {bevel: .003, step: .3});
  g.mould([[.028, z0], [.028, z0 + .13], [.018, z0 + .15], [.010, z0 + .165], [0, z0 + .17]], path, {step: .5});
  g.mould([[0, z1 - .080], [.010, z1 - .075], [.014, z1 - .052], [.026, z1 - .046], [.030, z1 - .030], [.022, z1 - .012], [.006, z1], [-out - .01, z1]], path, {step: .5});
  raised(g, x - h + .055, z0 + .22, x + h - .055, z1 - .13, y + out, {bold: .7});
}
// Flat strip with a base and a small moulded head, as on the landing walls.
// `flutes` cuts grooves in it: the pilasters of the halls have them.
export function strip(g, x, w, z0, z1, y, {oak = 'stairsOak', flutes = 0} = {}) {
  const h = w / 2; g.mat(oak);
  if (flutes) {
    const e = .016, p = [[h, 0], [h, .028]]; for (let i = 0; i < flutes; i++) { const c = h - e - (2 * h - 2 * e) * (i + .5) / flutes, r = (h - e) / flutes * .78; for (const q of [0, 1, 2, 3, 4]) p.push([c + r * Math.cos(q * Math.PI / 4), .028 - .009 * Math.sin(q * Math.PI / 4)]); } p.push([-h, .028], [-h, 0]);
    const flat = p.map(([u, v]) => [u, v ? .028 : 0]), rows = [[flat, z0 + .09], [flat, z0 + .13], [p, z0 + .15], [p, (z0 + z1) / 2], [p, z1 - .12], [flat, z1 - .10], [flat, z1]];
    g.loft(rows.map(([l, z]) => l.map(([u, v]) => [x + u, y + v, z])), {creaseCol: range(1, p.length - 2, p.length - 3), uv: (a, b) => [b * .012 + x, rows[a][1]]});
  } else g.box([x - h, y, z0], [x + h, y + .028, z1], {bevel: .004});
  g.box([x - h - .012, y, z0], [x + h + .012, y + .040, z0 + .09], {bevel: .006});
  g.mould([[0, z1 - .085], [.008, z1 - .08], [.010, z1 - .07], [0, z1 - .066]].map(([o, u]) => [o + .028, u]), [[x + h, y, 0], [x - h, y, 0]], {step: 1});
  g.mould([[.028, z1 - .05], [.036, z1 - .04], [.052, z1 - .02], [.056, z1]], [[x + h + .01, y, 0], [x - h - .01, y, 0]], {step: 1});
}
// Whole wall: skirting, low panels, rail, tall panels, frieze and cornice.
// `foot` is the height of what the panels stand on (a landing). `corners`: how
// far the carved frieze ends before the two ends, where another wall's begins.
// `out`: which of the two ends is an outer corner of the room.
// `pilasters`: in the hall of the boat deck, where along the wall a girder comes down.
export const CASE = .105, REVEAL = .17;            // of a door there and of a window: see oakDoor and `single`
export const DOOR_CASE = .095;                     // of a door on the other decks
// The two bare strips of wall over a door, [foot, head]: from its case to the panel over it,
// and from there to the frieze, whose foot is .01 under `top`.
export const overDoor = (h, top, single) => single ? [[h.hi + CASE, h.hi + CASE + .045], [top - .03, top - .01]] : [[h.hi + DOOR_CASE, h.hi + .14], [top - .07, top - .01]];
// Every door in a wall of either staircase as drawn: a test sees that nothing is open round it (note 183).
export const DOORS = [];
// Narrow carved border along a line of [x, z] on a wall, `w` wide to the left of travel
// (or, less than nothing, to the right), its ground `out` from the wall.
function leafEdge(g, line, w, out) {
  g.mat('stairsLeafBeam'); const W = Math.abs(w);
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = dist(p, q), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-t[1] * Math.sign(w), t[0] * Math.sign(w)];
    // Its face looks out of the wall whichever way the line runs.
    const U = [t[0] * l, 0, t[1] * l], V = [n[0] * W, 0, n[1] * W], o = [p[0], out + .0005 + i % 2 * .0006, p[1]]; // over its ground, and one over the other in the corners
    if (U[2] * V[0] - U[0] * V[2] > 0) g.quad(o, U, V, {step: .5, uv: (s, k) => [k / W * .15, s / W * .15]}); else g.quad(o, V, U, {step: .5, uv: (k, s) => [k / W * .15, s / W * .15]});
  }
}
export function oakWall(g, l, H, {holes = [], keep = [], foot = 0, face = true, oak = 'stairsOak', dado = .92, strips = [true, true], pilasters = [], cornice = true, y = T, bay = 1.0, carvedFrieze = false, single = false, corners = [0, 0], out = [false, false], white = 0} = {}) {
  const skip = [...holes, ...keep], F = foot, top = H - .30, D = F + dado;
  g.mat(oak);
  // Points of the wall in the strips between the mouldings, where one sees it.
  // Those behind a panel are in the dark.
  // The narrow strips over a door, under and over its panel, and those beside its case and
  // beside a pilaster have points of their own, IN from either edge: with none, all their light
  // came from points behind the carving, and black wedges ran to the pilaster (note 183).
  const IN = .006, doors = skip.filter(h => !h.own && h.type !== 'window' && h.hi < top - .30), side = single ? CASE : DOOR_CASE;
  const stack = [...g.stack]; for (const h of doors) DOORS.push({h, l, y, side, strips: overDoor(h, top, single), leaf: holes.includes(h), at: p => stack.reduceRight((q, m) => through(m, q), p)});
  const over = doors.flatMap(h => overDoor(h, top, single).flatMap(([a, b]) => [a + IN, b - IN]));
  const beside = [...doors.flatMap(h => [h.a - side, h.b + side]), ...pilasters.flatMap(u => [u - .125, u + .125])].flatMap(u => [u - IN, u + IN]).filter(u => u > IN && u < l - IN).map(u => l - u);
  if (face) g.panel([l, y], [0, y], 0, H, {step: .35, cols: beside, rows: [.02, F + .205, D - .083, D + .075, top - .05, ...over, H - .02].sort((a, b) => a - b), openings: holes.map(h => ({a: l - h.b, b: l - h.a, lo: h.lo, hi: h.hi}))});
  const low = gaps(l, skip.filter(h => h.lo < D - .02)), high = gaps(l, skip.filter(h => h.hi > D + .1));
  run(g, [[.028, F], [.028, F + .13], [.018, F + .15], [.010, F + .165], [0, F + .17]], low, y, l, out);
  // Hall of the boat deck: tall panels in one row from .28 to .09 under the frieze, no
  // rail between (H1577, H1578, LoC 4724 and 13235). It had the low panels, rail and
  // tall panels of A deck, and then a fluted strip beside every door and window.
  // A fluted pilaster .25 wide stands only where a girder comes down on the wall:
  // y 6.06 to 6.38 (LoC 10900). Between it and the case of the door hang two panels .74
  // wide with .16 between them (LoC 4724, H1577), beside the windows one (LoC 8468).
  if (single) {
    for (const u of pilasters) strip(g, u, .25, F + .17, top, y, {oak, flutes: 7});
    const kept = [...skip.map(h => { const o = h.type === 'door' ? CASE : h.type === 'window' ? REVEAL : 0; return {a: h.a - o, b: h.b + o}; }), ...pilasters.map(u => ({a: u - .145, b: u + .145}))];
    for (const [a, b] of gaps(l, kept)) { const n = Math.max(1, Math.round((b - a) / .90)); if (b - a > .34) for (let i = 0; i < n; i++) raised(g, mix(a, b, i / n) + .08, F + .28, mix(a, b, (i + 1) / n) - .08, top - .09, y, {bold: 1.25, oak}); }
    for (const h of skip) if (!h.own) {
      if (h.lo > .6) raised(g, h.a + .05, F + .28, h.b - .05, h.lo - .12, y, {oak});
      // A window stands in a flat field with a square head (LoC 8468); over a door hangs a
      // low panel as broad as its case, in a carved border (H1577: z 30.75 to 30.96).
      if (h.type === 'window') { g.mat(oak); const e = REVEAL - .035; g.mould([[0, 0], [0, .010], [-.010, .018], [-.026, .014], [-.034, .004]], [[h.a - e, y, F + .17], [h.a - e, y, top - .05], [h.b + e, y, top - .05], [h.b + e, y, F + .17]], {up: [0, 1, 0], step: .6}); }
      else if (h.hi < top - .30) { const a = h.a - CASE, b = h.b + CASE, z0 = h.hi + CASE + .045, z1 = top - .03; g.mat(oak); g.mould([[0, 0], [0, .018], [-.031, .018], [-.036, 0]], [[a, y, z0], [a, y, z1], [b, y, z1], [b, y, z0]], {closed: true, up: [0, 1, 0], step: .6}); leafEdge(g, [[a, z0], [a, z1], [b, z1], [b, z0], [a, z0]], -.030, y + .018); g.mat(oak); raised(g, a + .032, z0 + .032, b - .032, z1 - .032, y, {oak, bold: .6}); }
    }
    if (cornice) entablature(g, turned(0, l, y, l, out), H, {oak, white, carved: carvedFrieze, line: [[l + (out[1] ? .03 : 0), y, 0], [out[0] ? -.03 : 0, y, 0]], ends: [corners[1], corners[0]]});
    return;
  }
  run(g, [[0, D - .05], [.016, D - .045], [.022, D - .022], [.040, D - .016], [.044, D], [.034, D + .012], [.010, D + .018], [0, D + .03]], low, y, l, out);
  for (const [a, b] of low) { const n = Math.max(1, Math.round((b - a) / bay)); for (let i = 0; i < n; i++) raised(g, mix(a, b, i / n) + .075, F + .235, mix(a, b, (i + 1) / n) - .075, D - .115, y, {oak}); }
  for (const [a, b] of high) {
    const w = b - a, s = .13; if (w < .24) { if (w > .10) strip(g, (a + b) / 2, w - .05, D + .03, top, y, {oak}); continue; }
    const s0 = a > .01 || strips[0], s1 = b < l - .01 || strips[1], u = a + (s0 && w > .7 ? s + .02 : 0), v = b - (s1 && w > .7 ? s + .02 : 0);
    if (u > a) strip(g, a + s / 2 + .01, s, D + .03, top, y, {oak, flutes: 5});
    if (v < b) strip(g, b - s / 2 - .01, s, D + .03, top, y, {oak, flutes: 5});
    const n = Math.max(1, Math.round((v - u) / bay));
    for (let i = 0; i < n; i++) raised(g, mix(u, v, i / n) + .07, D + .12, mix(u, v, (i + 1) / n) - .07, top - .09, y, {bold: 1.25, oak});
  }
  for (const h of skip) if (!h.own) {
    if (h.lo > D + .3) raised(g, h.a + .05, D + .09, h.b - .05, h.lo - .1, y, {oak});
    if (h.hi < top - .36) raised(g, h.a + .06, h.hi + .14, h.b - .06, top - .07, y, {oak});
  }
  // The face of the frieze stands .03 out, so at an outer corner it runs on.
  if (cornice) entablature(g, turned(0, l, y, l, out), H, {oak, white, carved: carvedFrieze, line: [[l + (out[1] ? .03 : 0), y, 0], [out[0] ? -.03 : 0, y, 0]], ends: [corners[1], corners[0]]});
}
// Frieze and cornice below a ceiling at H, along any line with the room on the
// right of travel.
export function entablature(g, path, H, {oak = 'stairsOak', closed = false, carved = false, line = path, ends, white = 0} = {}) {
  g.mat(oak); const up = o => o.map(([a, b]) => [a, b + H]);
  g.mould(up([[0, -.31], [.030, -.305], [.034, -.29], [.046, -.285], [.046, -.268], [.030, -.262]]), path, {step: .5, closed});
  if (carved) band(g, 'hall-frieze', line, [.030, H - .262], [.030, H - .132], {closed, ends}); else g.mould(up([[.030, -.262], [.030, Math.min(-.132, -white - .022)]]), path, {step: .4, closed});
  g.mat(oak);
  // Under a ceiling with white beams the cornice over the oak is white, as deep as they.
  if (white) { const t = Math.min(-.132, -white - .022); g.mould(up([[.030, t], [.046, t + .004], [.060, t + .010], [.064, t + .016], [.064, -white + .004]]), path, {step: .4, closed}); g.mat('stairsPlaster'); g.mould(up(border(white, .062)), path, {step: .4, closed}); g.mat(oak); } else g.mould(up([[.030, -.132], [.044, -.126], [.050, -.108], [.070, -.100], [.074, -.082], [.092, -.060], [.116, -.044], [.122, -.028], [.136, -.024], [.136, 0]]), path, {step: .4, closed});
}

// Round-headed window with thin bars. Origin at the middle of the sill.
// `deep`: with the reveal .11 broad in three rolls of the boat deck (LoC 8468).
export function archWindow(g, w, h, {y = T, oak = 'stairsOak', bars = 2, rows = 3, deep = false} = {}) {
  const r = w / 2, sp = h - r, f = .045, arc = (k, n = 14) => range(0, Math.PI, n).map(q => [k * Math.cos(q), sp + k * Math.sin(q)]);
  const inner = [[r - f, f], ...arc(r - f), [-r + f, f]], outer = [[r, 0], ...arc(r), [-r, 0]];
  g.mat('stairsPane');
  g.fill(inner.map(p => [p[0], p[1]]), ([u, v]) => [u, y - .055, v], {step: .15});
  g.mat(oak);
  // Frame inside a deep reveal.
  const ring = [...[...outer].reverse()], back = [...[...inner].reverse()];
  const strip3 = (a, ya, b, yb) => g.loft([a.map(p => [p[0], ya, p[1]]), b.map(p => [p[0], yb, p[1]])], {both: true});
  strip3(back, y - .055, back, y - .025); strip3(back, y - .025, ring, y - .018); strip3(ring, y - .018, ring, y);
  const sill = deep ? .105 : .05; g.box([-r, y - .06, 0], [r, y - .02, f], {bevel: .004}); g.box([-r - sill, y - .03, -.035], [r + sill, y + .05, 0], {bevel: .008});
  g.mould(deep ? [[.110, 0], [.108, .018], [.098, .028], [.086, .024], [.078, .012], [.070, .012], [.062, .024], [.050, .026], [.042, .012], [.034, .012], [.026, .026], [.012, .030], [0, .018], [0, 0]] : [[.058, 0], [.052, .014], [.034, .018], [.018, .026], [0, .018], [0, 0]], [[-r, y, 0], ...arc(r).reverse().map(p => [p[0], y, p[1]]), [r, y, 0]], {up: [0, 1, 0], step: .5});
  // Spandrels, so that the square opening shows no gap.
  for (const e of [-1, 1]) { const a = range(0, Math.PI / 2, 8).map(q => [e * r * Math.cos(q), sp + r * Math.sin(q)]); const pts = [[e * r, h], ...(e > 0 ? a : a)]; g.fill(pts.map(p => [-p[0], p[1]]), ([u, v]) => [-u, y, v], {step: .2}); }
  // Three panes by three up to a bar at the springing, and over it a fan (H1578,
  // LoC 8468). It was a plain grid that ran on into the round head.
  for (let i = 1; i <= bars; i++) { const x = mix(-r + f, r - f, i / (bars + 1)); g.box([x - .009, y - .062, f], [x + .009, y - .035, sp], {}); }
  for (let j = 1; j <= rows; j++) { const z = mix(f, sp, j / rows), k = j === rows ? .014 : .009; g.box([-r + f, y - .060, z - k], [r - f, y - .037, z + k], {}); }
  const hub = r * .30; g.tube(range(0, Math.PI, 10).map(q => [hub * Math.cos(q), y - .048, sp + hub * Math.sin(q)]), .010, 5);
  for (const q of [1, 2].map(i => i * Math.PI / 3)) { const c = Math.cos(q), s = Math.sin(q); g.tube([hub, r - f + .01].map(k => [k * c, y - .048, sp + k * s]), .010, 5); }
}
// Square window for the boat deck house: obscured panes in oak bars.
export function squareWindow(g, w, h, {y = T, oak = 'stairsOak'} = {}) {
  const r = w / 2, f = .05;
  g.mat('stairsPane'); g.quad([-r + f, y - .05, f], [w - 2 * f, 0, 0], [0, 0, h - 2 * f], {step: .2});
  g.mat(oak);
  for (const [a, b, c, d] of [[-r, 0, -r + f, h], [r - f, 0, r, h], [-r + f, 0, r - f, f], [-r + f, h - f, r - f, h]]) g.box([a, y - .065, b], [c, y - .015, d], {bevel: .005});
  for (const x of [-r, r]) g.box([x - .004, y - .02, 0], [x + .004, y + .002, h], {}); g.box([-r, y - .02, h - .004], [r, y + .002, h + .004], {});
  g.box([-r - .05, y - .03, -.035], [r + .05, y + .05, 0], {bevel: .008});
  g.mould([[.058, 0], [.052, .014], [.034, .018], [.018, .026], [0, .018], [0, 0]], [[-r, y, 0], [-r, y, h], [r, y, h], [r, y, 0]], {up: [0, 1, 0], step: .5});
  for (const x of [-w / 6 + .008, w / 6 - .008]) g.box([x - .009, y - .056, f], [x + .009, y - .035, h - f], {});
  for (let j = 1; j < 5; j++) { const z = mix(f, h - f, j / 5); g.box([-r + f, y - .054, z - .009], [r - f, y - .037, z + .009], {}); }
}
// Framed oak door closing an opening of the wall. Origin at its middle.
export function oakDoor(g, w, h, {y = T, oak = 'stairsOak', leaves = w > 1.02 ? 2 : 1, port = false, glazed = false, carvedCase = false} = {}) {
  const r = w / 2; g.mat(oak);
  // On the boat deck the case is .105 broad: a band of small leaves .037 outside, a flat board, and
  // a row of beads against the opening. H1577 through its solved camera: opening .69, case .10 to .11,
  // and .11 on H1578; how it is divided LoC 8468 shows best. It had .146 until 26 December.
  g.mould(carvedCase ? [[CASE, 0], [CASE, .032], [CASE - .037, .032], [CASE - .041, .022], [.033, .020], [.030, .026], [.006, .026], [.003, .018], [0, .014], [0, 0]] : [[.095, 0], [.085, .022], [.05, .026], [.022, .032], [0, .02], [0, 0]], [[-r, y, 0], [-r, y, h], [r, y, h], [r, y, 0]], {up: [0, 1, 0], step: .6});
  if (carvedCase) {
    const c = r + CASE, k = r + .018, PITCH = .034; leafEdge(g, [[-c, 0], [-c, h + CASE], [c, h + CASE], [c, 0]], -.037, y + .0325); g.mat(oak);
    const bead = (u, v) => g.at(place(u, y + .026, v), () => g.box([-.012, -.004, -.008], [.012, .009, .008], {skip: '-y', bevel: 0}));
    for (let i = 0, n = Math.floor(h / PITCH); i < n; i++) for (const e of [-1, 1]) bead(e * k, (i + .5) * h / n);
    for (let i = 0, n = Math.floor(2 * k / PITCH); i < n; i++) g.at(place(-k + (i + .5) * 2 * k / n, y + .026, h + .018), () => g.box([-.008, -.004, -.012], [.008, .009, .012], {skip: '-y', bevel: 0}));
  }
  for (const x of [-r, r]) g.box([x - .006, y - .05, 0], [x + .006, y + .004, h], {}); g.box([-r, y - .05, h - .006], [r, y + .004, h + .006], {});
  // A strip on the floor under the shut leaf, and a tongue between two leaves: 8 and 12 mm were open there, and the next
  // room shone through (walk-2, 184). Both inferred.
  g.box([-r, y - .032, -.01], [r, y - .022, .0095], {skip: '-z'});
  const far = farSide(g, 0, y - T); backFrame(g, far, -r, r, h, y - T, y - .045); // the face for whoever comes from the deck or the passage
  for (let k = 0; k < leaves; k++) {
    const a = mix(-r, r, k / leaves) + .006, b = mix(-r, r, (k + 1) / leaves) - .006, s = Math.min(.11, (b - a) * .18), m = h * .43, c = (a + b) / 2, Y0 = y - .045, Y1 = y - .008, bar = (x0, z0, x1, z1) => g.box([x0, Y0, z0], [x1, Y1, z1], {bevel: .004});
    g.leaf([a, y], [b, y], leaves > 1 ? 'ab'[k] : '', () => {
    backFace(g, far, a, b, h, y - T, {to: Y0, free: leaves > 1 ? k ? a : b : undefined}); g.mat(oak);
    if (!k && leaves > 1) g.box([b - .004, y - .033, .008], [b + .015, y - .020, h - .008], {});
    bar(a, .008, a + s, h - .008); bar(b - s, .008, b, h - .008); bar(a + s, .008, b - s, .22); bar(a + s, m - .06, b - s, m + .06); bar(a + s, h - .13, b - s, h - .008);
    g.quad([b - s, y - .03, .22], [a - b + 2 * s, 0, 0], [0, 0, m - .28], {step: .4}); raised(g, a + s + .012, .232, b - s - .012, m - .072, y - .028, {oak});
    if (glazed) {
      g.mat('stairsPane'); g.quad([a + s, y - .03, m + .06], [b - a - 2 * s, 0, 0], [0, 0, h - .19 - m], {step: .25});
      g.mat(oak); for (let i = 1; i < 3; i++) { const x = mix(a + s, b - s, i / 3); g.box([x - .008, y - .037, m + .06], [x + .008, y - .018, h - .13], {}); } for (let i = 1; i < 4; i++) { const z = mix(m + .06, h - .13, i / 4); g.box([a + s, y - .036, z - .008], [b - s, y - .019, z + .008], {}); }
    } else {
      g.quad([b - s, y - .03, m + .06], [a - b + 2 * s, 0, 0], [0, 0, h - .19 - m], {step: .4});
      if (port) {
        const q = Math.min(.17, (b - a) / 2 - s - .02), cz = (m + h) / 2 - .02, ring = (R, o) => Array.from({length: 24}, (_, i) => { const t = -i / 24 * TAU; return [c + R * Math.cos(t), y - .03 + o, cz + R * Math.sin(t)]; });
        g.loft([ring(q + .05, .002), ring(q + .045, .020), ring(q + .015, .026), ring(q, .012)], {closeU: true, flip: true});
        g.mat('stairsPane'); const v = ring(q, .006).map(p => g.vertex(p, [0, -1, 0], [p[0], p[2]])), o = g.vertex([c, y - .024, cz], [0, -1, 0], [c, cz]); v.forEach((_, i) => g.tri(o, v[(i + 1) % 24], v[i]));
      } else raised(g, a + s + .012, m + .072, b - s - .012, h - .142, y - .028, {oak});
    }
    g.mat('stairsGilt');
    const x = leaves === 2 ? (k ? a + .055 : b - .055) : freeEdge(g, a, b, y) === a ? a + .055 : b - .055;
    g.box([x - .022, Y1 - .002, m - .02], [x + .022, Y1 + .005, m + .13], {bevel: .003});
    g.at(place(x, Y1 + .004, m + .055), () => g.tube([[0, 0, 0], [0, .028, 0], [0, .042, 0], [0, .056, 0]], t => t < .4 ? .007 : t < .9 ? .024 : .012, 9, {caps: true}));
    g.mat(oak);
    });
  }
}

// --- white ceilings -----------------------------------------------------------------
// Every beam drawn in a hall, from p to q, half as broad as `h`, under a ceiling at z: a
// test sees that no end hangs in the air (#2453).
export const BEAMS = [];
// Bead and reel on the flat of each bay of the boat deck: a rod .043 long and .013 thick,
// then two beads. Pitch .070 on LoC 8468 (163 dots along a beam), .08 on H1577.
export const REEL = .075;
export function beadReel(g) {
  g.mat('stairsPlaster'); g.loft([[-.0365, .001], [-.034, .0062], [.007, .0062], [.0095, .002], [.0115, .002], [.0175, .0068], [.0235, .002], [.0295, .0068], [.0355, .001]].map(([x, r]) => [0, 1, 2, 3].map(i => { const a = i / 3 * Math.PI; return [x, r * Math.cos(a), -r * Math.sin(a) * 1.1]; })), {flip: true});
}
// Cased white beams of a hall: one athwart to every frame of `xs`, which come from
// steel.mjs, and one fore and aft on each line of `long`. Rau's plate of the boat
// deck: soffit .08 to .09 (also H1577 and H1579; .23 was the breadth over their
// cornices), cornice where they meet the plaster, a bead round each bay.
// `ys` are the lines between which a bay lies, `ends` the two walls. `open(x, y)`
// is true where there is ceiling: a beam stops at a well, a girder or a wall.
export function beamed(g, xs, ends, ys, z, open, {w = .085, t = .16, long = [], side = [], end = [], reel} = {}) {
  // `side`, `end`: how far the bead of a bay keeps from each line of `ys` and `ends`.
  g.mat('stairsPlaster'); const h = w / 2, D = .02;
  const S = [[-h - .045, 0], [-h - .040, -.018], [-h - .012, -.032], [-h - .006, -.046], [-h - .006, -t + (t - .046) * .5], [-h, -t + (t - .046) * .45], [-h, -t + .008], [-h + .008, -t]], P = [...S, ...S.map(([o, u]) => [-o, u]).reverse()];
  const run = (at, a, b) => {
    let from = null; for (let i = 0, n = Math.ceil((b - a) / D); i <= n; i++) {
      const v = Math.min(b, a + i * D), ok = open(...at(v)); if (ok && from === null) from = v;
      if (from !== null && (!ok || i === n)) { const to = ok ? v : v - D; if (to - from > .25) { const p = at(from), q = at(to); BEAMS.push({sort: 'white', p, q, h, t, z: z(p[0])}); const e = [(q[0] - p[0]) / (to - from), (q[1] - p[1]) / (to - from)], k = Math.max(2, Math.ceil((to - from) / .6)); g.loft(Array.from({length: k + 1}, (_, j) => { const c = at(mix(from, to, j / k)); return P.map(([o, u]) => [c[0] - e[1] * o, c[1] + e[0] * o, z(c[0]) + u]); }), {creaseCol: P.slice(1, -1).map((_, i) => i + 1)}); } from = null; }
    }
  };
  for (const x of xs) run(y => [x, y], ys[0], ys.at(-1));
  for (const y of long) run(x => [x, y], ...ends);
  const X = [ends[0], ...xs, ends[1]], o = h + .11;
  for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const a = X[i] + (i ? o : end[0] ?? o), b = X[i + 1] - (i + 2 < X.length ? o : end[1] ?? o), c = ys[j] + (side[j] ?? o), d = ys[j + 1] - (side[j + 1] ?? o); if (b - a < .15 || d - c < .15 || ![[a, c], [b, c], [b, d], [a, d], [(a + b) / 2, (c + d) / 2]].every(q => open(...q))) continue;
    // `reel`: the kind of a rod with two beads, REEL long, where the bead is carved.
    if (reel) { const c4 = [[a, c], [b, c], [b, d], [a, d]]; c4.forEach((p, i) => { const q = c4[(i + 1) % 4], l = dist(p, q), n = Math.round(l / REEL), t = Math.atan2(q[1] - p[1], q[0] - p[0]); for (let k = 0; k < n; k++) { const s = (k + .5) / n, x = mix(p[0], q[0], s); g.put(reel, x, mix(p[1], q[1], s), z(x) - .003, t, {scale: [l / n / REEL, 1, 1]}); } }); }
    else g.mould([[.020, 0], [.016, .009], [.004, .009], [0, 0]], [[a, c, z(a)], [b, c, z(b)], [b, d, z(b)], [a, d, z(a)]], {closed: true, up: [0, 0, -1], step: 2});
  }
}
// How far the cased beam round a well (wellBeam in stairs.mjs) stands out from the
// edge of the opening: its carved face, and its cornice under the ceiling.
export const WELL_OAK = {face: .24, cornice: .31};
// Cased oak beam with a carved band along each side, under a ceiling at z. `z`
// may also be a function of x: a long beam falls with the sheer of its ceiling.
// `gap`: stretch from p on, in metres, where the side left of p to q is not
// drawn, because something runs into it.
// `white`: how deep the white beams of the ceiling are. They lie on the top of the oak
// and die into a white border that runs along it (LoC 4724, 13235; Rau 1911, after hall).
export const border = (t, o = .046) => [[o, -t + .002], [o + .052, -t + .002], [o + .058, -t + .010], [o + .058, -t + (t - .046) * .45], [o + .066, -t + (t - .046) * .5], [o + .066, -.046], [o + .078, -.032], [o + .106, -.018], [o + .111, 0]];
export function beam(g, p, q, z, {w = .24, d = .22, gap, plain = false, white = 0} = {}) {
  const Z = typeof z === 'function' ? z : () => z, l = dist(p, q), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [e[1], -e[0]], h = w / 2, at = (t, o) => { const c = [p[0] + e[0] * t, p[1] + e[1] * t]; return [c[0] + n[0] * o, c[1] + n[1] * o, Z(c[0])]; }, s = o => [at(0, o), at(l, o)];
  BEAMS.push({sort: 'oak', p: p.slice(0, 2), q: q.slice(0, 2), h, z: Z(p[0]), white});
  // The leaf band keeps its height; a deep girder is plain under it (Rau).
  const top = white ? -white - .025 : -.09, low = Math.max(-d + .04, top - .11);
  for (const path of [s(h), ...gap ? [[at(l, -h), at(gap[1], -h)], [at(gap[0], -h), at(0, -h)]] : [s(-h).reverse()]]) {
    g.mat('stairsOak'); g.mould([[-.02, -d], [.0, -d], [.012, -d + .015], [.012, -d + .03], [0, -d + .04], ...low > -d + .05 ? [[0, low - .012], [.008, low - .008], [.008, low]] : []], path, {step: .5});
    // Those of the after hall have no carving (H1576, H1579).
    if (plain) g.mould([[0, low], [0, top], [.004, top]], path, {step: .5}); else band(g, 'beam-leaf-band', path, [0, low], [.004, top]);
    g.mat('stairsOak'); if (white) { g.mould([[.004, top], [.022, top + .005], [.042, top + .014], [.048, top + .020], [.048, -white + .004]], path, {step: .5}); g.mat('stairsPlaster');
      // The end stands behind the coving of the wall, where it is day; with the next point .4 out in the room that light lay on the
      // border as a white scrap in the corner (note 183). So it has a point just before the coving.
      const [u, v] = [path[0], path.at(-1)], L = Math.hypot(v[0] - u[0], v[1] - u[1]), on = f => u.map((c, i) => c + (v[i] - c) * f / L); g.mould(border(white), L > .8 ? [u, on(.235), on(L - .235), v] : path, {step: .5}); } else g.mould([[.004, -.09], [.022, -.082], [.030, -.06], [.052, -.036], [.056, -.018], [.070, -.014], [.070, 0]], path, {step: .5});
  }
  g.mat('stairsOak');
  const a = s(h - .02), b = s(-h + .02); g.quad([a[1][0], a[1][1], a[1][2] - d], [a[0][0] - a[1][0], a[0][1] - a[1][1], a[0][2] - a[1][2]], [b[0][0] - a[0][0], b[0][1] - a[0][1], 0], {step: .4, uv: (u, v) => [v, u], back: false});
}
