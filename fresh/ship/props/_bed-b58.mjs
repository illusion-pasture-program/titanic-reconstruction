// The metal ends of the bed of B-58, for whoever makes a bed of that pattern:
// bed-iron-b58 (4 ft) and, by likeness, bed-iron-single. Sizes in metres, read
// from H1728 with the room's own camera; see crew/props/bed-iron-b58.md.
//
// An end stands in the plane x = 0, its foot on z = 0, y across the bed. All
// its members are square rods: seen from above and from the side at once, a rod
// shows its thickness as well as its face, and only square ones fit both.
import {add, sub, unit} from '../core.mjs';

// The mounts: three metals were tried in the room and measured against H1728. Dark
// bronze is too dark, lacquered brass too light, browned brass nearest. Inferred.
export const PAINT = 'store/enamel-white', MOUNT = 'store/brass-dull';
export const POST = .0383, HEAD = .1515;            // square of a post; how much the head is higher
// Heights at the foot. The head has the upper ones HEAD higher.
export const Z = {post: .988, rail: [.920, .944], bars: [.816, .826], frieze: [.876, .886], lattice: [.760, .770], lower: [.708, .718], mid: [.311, .322], low: [.175, .188], patera: .934};
// Across, from the middle of the bed 4 ft wide: the broad uprights.
export const UP = [.155, .458];
const GROUP = .058, UPRIGHT = .017;                  // thin rods stand three and three, this far apart

// Turned things that stand out of a face toward +-x or +-y.
export const facing = (g, axis, s, [x, y, z], draw, wide = 1) => g.at({X: axis === 'x' ? [0, s * wide, 0] : [-s * wide, 0, 0], Y: [0, 0, 1], Z: axis === 'x' ? [s, 0, 0] : [0, s, 0], o: [x, y, z], flip: false}, draw);
const upright = (g, y, z, draw) => g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, y, z], flip: false}, draw);

export function urn(g, y, z, n, form) {
  const far = form === 'far'; g.mat(MOUNT); g.box([-.0200, y - .0200, z], [.0200, y + .0200, z + .0042], {bevel: far ? 0 : .0012, skip: '-z'});
  // A cup on a foot, its shoulder ringed, a low dome for a lid: .054 across, 88 mm high.
  const P = far ? [[.0190, .0042], [.0065, .0150], [.0070, .0290], [.0225, .0430], [.0272, .0600], [.0262, .0780], [.0001, .0880]]
    : [[.0196, .0042], [.0188, .0066], [.0112, .0100], [.0064, .0150], [.0062, .0180], [.0086, .0205], [.0084, .0230], [.0058, .0252], [.0074, .0290], [.0148, .0345], [.0214, .0412], [.0256, .0500], [.0268, .0600], [.0268, .0640], [.0250, .0652], [.0250, .0672], [.0272, .0684], [.0272, .0760], [.0262, .0782], [.0150, .0834], [.0001, .0880]];
  upright(g, y, z, () => g.turn(P, n, {crease: 42}));
}

function post(g, y, top, q, n, form) {
  const h = POST / 2, far = form === 'far'; g.mat(PAINT);
  g.box([-h, y - h, .050], [h, y + h, top], {bevel: far ? 0 : .0028, skip: '-z'});
  // The foot: a socket round the post, spreading to a square plate on the carpet. No castor.
  const ring = (r, z) => [[r, r], [-r, r], [-r, -r], [r, -r]].map(([i, j]) => [i, y + j, z]);
  g.loft(far ? [ring(.0357, 0), ring(.0357, .007), ring(.0225, .018), ring(.0215, .052), ring(h, .054)] : [ring(.0357, 0), ring(.0357, .0062), ring(.0342, .0080), ring(.0252, .0150), ring(.0232, .0210), ring(.0222, .0480), ring(.0212, .0515), ring(h - .001, .0520)], {closeU: true, creaseRow: far ? [1, 2, 3] : [1, 2, 3, 5], creaseCol: [0, 1, 2, 3, 4]});
  urn(g, y, top, n, form);
  // An oval boss on the two faces along the bed, none on the sides: 53 mm high.
  g.mat(MOUNT); const B = far ? [[.0265, 0], [.0001, .005]] : form === 'near' ? [[.0265, 0], [.0262, .0016], [.0225, .0026], [.0205, .0018], [.0150, .0042], [.0001, .0056]] : [[.0265, 0], [.0255, .0022], [.0205, .0018], [.0001, .0056]];
  for (const s of [1, -1]) facing(g, 'x', s, [s * (h - .0002), y, q], () => g.turn(B, far ? 6 : n), .56);
}

// Turned rods standing close together: two beads at the head, one at the foot.
function balusters(g, y0, y1, z0, z1, n, form) {
  const k = 5, h = z1 - z0, c = (y0 + y1) / 2, pitch = .052 * (y1 - y0) / .286; g.mat(MOUNT);
  const P = form === 'near' ? [[.0060, 0], [.0060, .025], [.0036, .040], [.0070, .080], [.0078, .105], [.0070, .130], [.0036, .165], [.0046, .22], [.0066, .38], [.0070, .48], [.0060, .60], [.0040, .70], [.0066, .725], [.0078, .755], [.0066, .785], [.0036, .815], [.0074, .850], [.0086, .885], [.0074, .920], [.0040, .950], [.0060, .970], [.0060, 1]]
    : [[.0056, 0], [.0036, .040], [.0078, .105], [.0036, .165], [.0070, .46], [.0040, .70], [.0078, .755], [.0036, .815], [.0086, .885], [.0040, .955], [.0060, 1]];
  for (let i = 0; i < k; i++) { const y = c + (i - 2) * pitch; if (form === 'far') { g.box([-.006, y - .0062, z0], [.006, y + .0062, z1], {skip: '-z+z'}); continue; } upright(g, y, z0, () => g.turn(P.map(([r, t]) => [r, t * h]), n, {crease: 80})); }
}

// A running wave with round heads, four to a bay: the plate shows three of the four.
function scroll(g, y0, y1, z0, z1, seg, form) {
  const c = (z0 + z1) / 2, m = 4, p = (y1 - y0) / m, k = p / .0735; g.mat(MOUNT);
  if (form === 'far') { g.box([-.0015, y0, c - .006], [.0015, y1, c + .006], {skip: '-z+z-y+y'}); return; }
  let W = [[-.010, -.0088], [.010, -.0080], [.0195, -.0010], [.0280, .0060], [.0400, .0084], [.0520, .0058], [.0590, -.0006], [.0580, -.0064], [.0515, -.0080], [.0470, -.0046], [.0505, -.0018]];
  // Near by, a point more between each two, on the curve through them.
  if (form !== 'near') W = W.slice(1); else W = W.flatMap((p, i) => { const e = W[i + 1]; if (!e) return [p]; const o = W[i - 1] ?? p, f = W[i + 2] ?? e; return [p, [0, 1].map(j => (9 * (p[j] + e[j]) - o[j] - f[j]) / 16)]; });
  for (let i = 0; i < m; i++) g.tube(W.map(([u, w]) => [0, Math.max(y0, y0 + p * i + u * k), c + w]), t => .0031 - .0009 * t, seg);
}

// Pierced trellis with a flower on each crossing. The plate shows a close net of
// light spots, 26 mm from row to row: that the net is a trellis is inferred.
function lattice(g, y0, y1, z0, z1, nv, form) {
  const nu = 6, du = (y1 - y0) / nu, dv = (z1 - z0) / nv, r = .0027, far = form === 'far'; g.mat(MOUNT);
  const bar = (a, b) => { const d = unit(sub(b, a)), o = [0, -d[2] * r, d[1] * r], e = [r * .8, 0, 0]; g.loft([a, b].map(p => [add(add(p, o), e), add(sub(p, o), e), sub(sub(p, o), e), sub(add(p, o), e)]), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true}); };
  for (let i = -nv + 1; i < nu; i++) for (const s of [1, -1]) { const i0 = Math.max(0, i), i1 = Math.min(nu, i + nv), at = q => [0, y0 + q * du, s > 0 ? z0 + (q - i) * dv : z1 - (q - i) * dv]; bar(at(i0), at(i1)); }
  if (far) return;
  // Each flower is one lens seen from both sides; near by, a rosette with a rim.
  const near = form === 'near', flower = (y, z, k) => near ? [1, -1].forEach(s => facing(g, 'x', s, [0, y, z], () => g.turn([[k, 0], [k, .0026], [k * .78, .0036], [k * .56, .0028], [k * .40, .0050], [.0001, .0060]], 12))) : facing(g, 'x', 1, [0, y, z], () => g.turn([[.0001, -.0048], [k, 0], [.0001, .0048]], 7));
  for (let v = 1; v < nv; v++) for (let i = 1; i < nu; i++) flower(y0 + i * du, z0 + v * dv, .0112);
  for (let i = 0; i < nu; i++) for (let v = 0; v < nv; v++) flower(y0 + (i + .5) * du, z0 + (v + .5) * dv, .0098);
}

// One end. `rise`: how much higher than the foot. The head, where H1728 lets it
// be seen above the pillows, has its trellis close under the rail, with no wave.
export function end(g, {half, rise = 0, head = false, up = UP, form = 'plain'}) {
  const far = form === 'far', near = form === 'near', n = near ? 28 : far ? 8 : 14, h = POST / 2, y1 = half - h, H = z => z + rise, b = far ? 0 : .0016, [p, q] = up, w = UPRIGHT / 2;
  for (const s of [-1, 1]) post(g, s * half, H(Z.post), H(Z.patera), n, form);
  g.mat(PAINT); const rod = (a, c, z0, z1, d, bevel = b) => g.box([-d / 2, a, z0], [d / 2, c, z1], {bevel, skip: '-y+y'});
  // Head rail with a small step under its cap; the lowest rod goes across too. The one at .31 ends at the outer uprights.
  if (far) rod(-y1, y1, H(Z.rail[0]), H(Z.rail[1]), .020); else { rod(-y1, y1, H(Z.rail[0]), H(Z.rail[1]) - .0085, .0165, .001); rod(-y1, y1, H(Z.rail[1]) - .0090, H(Z.rail[1]), .0210, .0030); }
  rod(-q, q, ...Z.mid, .011, near ? .001 : 0); rod(-y1, y1, ...Z.low, .013);
  for (const s of [-1, 1]) for (const y of [s * p, s * q]) g.box([-w, y - w, Z.low[1] - .002], [w, y + w, H(Z.rail[0]) + .002], {bevel: b, skip: '-z+z'});
  for (const [i, [a, c]] of [[-q + w, -p - w], [-p + w, p - w], [p + w, q - w]].entries()) {
    const mid = i === 1, foot = mid ? Z.lower : Z.bars, rods = mid ? head ? [Z.lattice, Z.lower] : [Z.frieze, Z.lattice, Z.lower] : [Z.bars], m = (a + c) / 2; g.mat(PAINT);
    for (const z of rods) rod(a, c, H(z[0]), H(z[1]), .010, near ? .0010 : 0);
    for (const k of far ? [0] : [-1, 0, 1]) { const y = m + k * GROUP, t = far ? .030 : .006; g.box([-.006, y - t, Z.mid[1] - .001], [.006, y + t, H(foot[0]) + .001], {bevel: near ? .0014 : 0, skip: '-z+z'}); }
    if (!mid) { balusters(g, a, c, H(Z.bars[1]), H(Z.rail[0]), near ? 12 : 6, form); continue; }
    const seg = near ? 8 : 4; if (!head) scroll(g, a, c, H(Z.frieze[1]), H(Z.rail[0]), seg, form);
    lattice(g, a, c, H(Z.lattice[1]), H(head ? Z.rail[0] : Z.frieze[0]), head ? 3 : 2, form); scroll(g, a, c, H(Z.lower[1]), H(Z.lattice[0]), seg, form);
  }
  if (far) return;
  // Where a cross rod ends it goes through its upright, and a button closes it on the other side: 15 mm.
  g.mat(MOUNT); const c = ([a, d]) => (a + d) / 2, button = (s, y, z) => facing(g, 'y', s, [0, s * (y + w), z], () => g.turn(near ? [[.0050, -.0002], [.0050, .0012], [.0070, .0024], [.0076, .0044], [.0066, .0066], [.0040, .0080], [.0001, .0086]] : [[.0055, -.0002], [.0076, .0036], [.0050, .0072], [.0001, .0086]], near ? 16 : 7));
  for (const s of [-1, 1]) { for (const z of head ? [Z.lattice, Z.lower] : [Z.frieze, Z.lattice, Z.lower]) button(s, p, H(c(z))); button(s, q, H(c(Z.bars))); button(s, q, c(Z.mid)); }
}

// A board with a shaped top, its edge rounded. `ring` in [x, z] from its lower
// corner toward -x, right round; the grain runs along x.
export function board(g, wood, y, t, ring, form) {
  g.mat(wood); const e = .0035;
  for (const s of [1, -1]) g.fill(ring, ([x, z]) => [x, y + s * t / 2, z], {flip: s > 0, step: .6, uv: ([x, z]) => [z, x]});
  g.mould(form === 'far' ? [[0, t / 2], [0, -t / 2]] : [[0, t / 2], [e * .75, t / 2 - e * .4], [e, 0], [e * .75, -t / 2 + e * .4], [0, -t / 2]], ring.map(([x, z]) => [x, y, z]), {closed: true, up: [0, 1, 0], step: .6});
}
