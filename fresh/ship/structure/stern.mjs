// Her steel abaft x 12: the castings that carry rudder and screws, and frames and plates of
// the counter. Taken into the list by list.mjs; each piece brings its own closed body, `mesh`.
//
// Castings: The Shipbuilder 1911, p0216, text and Table III, form from Fig. 17, 18 and 19.
// Table III, tons: stern frame 70, after brackets 73 3/4, forward brackets 45, rudder 101 1/4.
// What is printed is kept: sections 18 x 11 and 21 x 11 in, 68 ft 3 in high, 37 ft 4 in long,
// bosses 4 ft 10 in, shafts 39 ft apart, stock 23 1/2 in, rudder 78 ft 8 in over all. The
// thickness of web and arm is not printed; it is set so that the bracket weighs what it did,
// and those pieces are `inferred`. Outline of frame and rudder is that of underwater.mjs.
import {half, outward, aftEnd, keelAt} from '../sheets.mjs';
import {deckZ, knuckleAt} from '../plan.mjs';
import {nearest} from '../steel.mjs';
import {slab} from './flats.mjs';
import {opening, centreLine, tail, RUDDER, SEAMS} from '../underwater.mjs';

export const TABLE_III = {'stern frame': 70, 'after bracket': 73.75, 'forward bracket': 45, rudder: 101.25}, TON = 1.01605;
const IN = .0254, SB = 'The Shipbuilder 1911, p0216, text, Table III and Fig. 17', mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), range = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const volumeOf = ({pos, idx}) => idx.reduce((s, [a, b, c]) => { const [p, q, r] = [pos[a], pos[b], pos[c]]; return s + (p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6; }, 0);
const outOf = b => volumeOf(b) < 0 ? {pos: b.pos, idx: b.idx.map(([a, c, d]) => [a, d, c])} : b;
// A plate or casting on a flat outline, and a hollow round one along x.
const cut = o => outOf(slab(o));
function tube(y, z, r, bore, x0, x1, n = 24, shift = () => [0, 0]) {
  const pos = [], idx = [], ring = (x, q) => { const [dy, dz] = shift(x); for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; pos.push([x, y + dy + q * Math.cos(a), z + dz + q * Math.sin(a)]); } };
  ring(x0, r); ring(x1, r); ring(x1, bore); ring(x0, bore);
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = (k + 1) % 4 * n + (i + 1) % n, d = (k + 1) % 4 * n + i; idx.push([a, b, c], [a, c, d]); }
  return outOf({pos, idx});
}
// A closed sheet between two faces of one grid.
function sheetOf(face, thick, rows, cols) {
  const pos = [], idx = [], w = cols + 1, m = (rows + 1) * w, normal = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const [p, n] = face(i / rows, j / cols); pos.push(p); normal.push(n); }
  for (let i = 0; i < m; i++) pos.push(pos[i].map((v, k) => v - normal[i][k] * thick));
  const quad = (a, b, c, d) => idx.push([a, b, c], [a, c, d]);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * w + j; quad(a, a + 1, a + w + 1, a + w); quad(a + m, a + w + m, a + w + 1 + m, a + 1 + m); }
  for (let j = 0; j < cols; j++) { quad(j + 1, j, j + m, j + 1 + m); const a = rows * w + j; quad(a, a + 1, a + 1 + m, a + m); }
  for (let i = 0; i < rows; i++) { const a = i * w; quad(a, a + w, a + w + m, a + m); const b = a + cols; quad(b + w, b, b + m, b + w + m); }
  return outOf({pos, idx});
}

const cast = 'cast steel, Siemens-Martin', FORWARD = nearest(19.4).x;
function castings() {
  const out = [], add = (id, what, x, mesh, more) => out.push({id, what, casting: true, x, mesh, status: 'measured', evidence: SB, rolled: cast, to: [], ...more});
  // --- stern frame: post, arch, fore post with boss, sole and the long foot under the keel
  const bz = centreLine(3.3), top = 20.8, foot = 11.38, HALF = 5.5 * IN;
  const outline = [[0, .86], [0, top], [.30, top], [.32, 17.9], [.457, 17.2], [.457, 8.5], [.60, 8.05], [1.2, 7.80], [2.5, 7.86], [3.4, 7.62], [4.35, 7.0], [4.62, 7.6], [4.72, 9.0], [4.92, 9.0], [4.95, 7.2], [4.80, 6.0], [4.80, 5.2], [5.0, 4.6], [5.6, 4.45], [5.6, 3.1], [5.0, 2.95], [4.95, 2.2], [5.5, 1.9], [6.2, 1.55], [7, 1.2], [10.7, 1.15], [10.95, 1.6], [11.0, 3.4], [11.2, 3.4], [foot, 1.2],
    [foot, keelAt(foot)], [9, keelAt(9)], [7, keelAt(7)], [5.6, .70], [4.6, .56], [3, .57], [1.2, .59], [.5, .68]];
  // The boss is a piece of its own here, so the frame is cut out round it.
  const hole = opening.filter(([x, z]) => Math.abs(z - bz) > .601), k = hole.findIndex((p, i) => p[1] < bz && hole[(i + 1) % hole.length][1] > bz && p[0] > 3), low = k >= 0 ? k : hole.length - 1, inner = [...hole.slice(0, low + 1), [4.15, bz - .602], [5.45, bz - .602], [5.45, bz + .602], [4.15, bz + .602], ...hole.slice(low + 1)];
  // Dished: over the opening the section is hollowed to about two thirds of 18 x 11.
  const deep = z => HALF * mix(1, .72, smooth(8, 9, z));
  add('stern/frame', 'stern frame', 0, () => cut({ring: outline, holes: [inner], put: (x, z, back) => [x, (back ? -1 : 1) * deep(z), z]}), {of: 'stern frame', note: 'In two pieces, joined by scarphs with 59 and 53 rivets of 2 in at the foot of the post and under the boss'});
  add('stern/frame-boss', 'stern frame', 3.3, () => tube(0, bz, .60, .30, 3.3, 5.45), {of: 'stern frame'});
  for (const [i, z] of [12.68, 10.46, 8.24, 6.01, 3.82, 1.5].entries()) add(`stern/gudgeon-${i + 1}`, 'stern frame', -.3, () => cut({ring: [[0, -.137], ...range(-105, 105, 10).map(a => [-.30 - .27 * Math.cos(a * Math.PI / 180), .27 * Math.sin(a * Math.PI / 180)]), [0, .137]].map(([x, y]) => [x, y]), put: (x, y, back) => [x, y, z - (back ? .55 : .012)]}), {of: 'stern frame'});
  // --- brackets: two arms joined at the middle line, each with its boss round a wing shaft
  const shaft = x => [mix(5.944, 5.011, (x - 9.21) / 82.62), mix(3.76, 3.685, (x - 9.21) / 82.62)];
  const windows = z => [[[.35, z + 1.0], [.95, z + 1.0], [.95, z + 2.2], [.35, z + 2.2]], [[1.35, z + 1.15], [1.85, z + 1.15], [1.75, z + 2.0], [1.35, z + 2.0]]];
  const arm = (name, what, x, long, bore, thick, web, evidence, holes = windows) => { for (const s of [-1, 1]) {
    const [y, z] = shaft(x), id = `stern/${name}-${s > 0 ? 'port' : 'starboard'}`;
    add(id + '-boss', what, x, () => tube(s * y, z, 29 * IN, bore, x - long / 2, x + long / 2), {of: what, status: name === 'after' ? 'measured' : 'inferred'});
    add(id, what, x, () => cut({ring: web(y, z), holes: holes(z), put: (u, h, back) => [x + thick * (.5 - back), s * u, h]}), {of: what, status: 'inferred', evidence, side: [1, 0, 0]});
  } };
  // The arm meets its boss along a chord of it, and hides in the bossing (Fig. 20).
  const web = (y, z) => [[0, z + .5], [1.7, z + .6], [y - .72, z - .15], [y - .55, z + .50], [2.05, z + 2.55], [1.95, z + 4.1], [1.6, z + 4.1], [1.45, z + 2.8], [0, z + 2.8]];
  arm('after', 'after bracket', 11.3, 2.2, .33, .21, web, SB);
  // The forward one is another shape: a low arch from boss to boss with a flange along its top, a horn
  // up each frame, a foot down each side and four windows. Read from Fig. 17 at full size (p0213), which shows it
  // whole: the two bores, .66 wide and 11.6 m apart, give scale and depth, and then left and right half
  // agree within .04 in height (flange 1.73 and 1.75 over the shafts, horn 2.75 and 2.74, foot -.31 and -.27).
  const arch = (y, z) => [[0, .59], [1.75, .57], [2.0, .35], [1.95, -.29], [2.5, -.29], [2.58, .1], [3.24, .42], [y - .72, -.15], [y - .55, .50], [y - .60, .66], [4.4, 1.05], [4.07, 2.0], [4.28, 2.75], [3.5, 2.75], [3.05, 1.84], [2.9, 1.74], [0, 1.74]].map(([u, v]) => [u, z + v]);
  const panes = z => [[[.66, .83], [1.35, .83], [1.35, 1.58], [.66, 1.58]], [[2.05, .95], [2.2, .78], [2.6, .78], [2.75, .95], [2.75, 1.37], [2.6, 1.54], [2.2, 1.54], [2.05, 1.37]], [[3.35, .60], [3.9, .60], [3.75, 1.23], [3.35, 1.23]], [[4.3, .32], [4.85, .32], [4.8, .60], [4.35, .80]]].map(h => h.map(([u, v]) => [u, z + v]));
  arm('forward', 'forward bracket', FORWARD, 1.5, .33, .141, arch, SB + ', p0213 at full size. Where it stands is not printed: its outer edge, 4.07 out at 2.0 over the shaft and 4.28 at 2.75, lies on the frames at x 19.6 and 19.2', panes);
  // The web of the after arms is riveted to a 2 in plate from side to side.
  const px = 11.3 + .15 + IN; add('stern/bracket-plate', 'bracket plate', px, () => cut({ring: [...range(0, 1, 6).map(t => [-1, mix(4.4, 7.0, t)]), ...range(1, 0, 6).map(t => [1, mix(4.4, 7.0, t)])].map(([s, z]) => [s * (half(px, z) - .04), z]), put: (y, z, back) => [px + IN * (1 - 2 * back), y, z]}), {casting: false, rolled: 'plate 2 in, of special quality'});
  // --- rudder: five castings, coupled, and the forged stock
  const {fore, ribs, head, stock, toe, axis} = RUDDER, Z = [toe, ...[...ribs].sort((a, b) => a - b), head], wide = (x, z) => { const b = tail(z), f = mix(.125, .285, smooth(12.6, head, z)); return mix(f, mix(.04, .20, smooth(12, head, z)), clamp((fore - x) / (fore - b), 0, 1)); };
  // The lowest coupling joins no two castings of the table of six: five pieces and the stock.
  const joints = [toe, ...Z.slice(2, -1), head]; joints.slice(1).forEach((z1, i) => { const z0 = joints[i], n = 10; add(`stern/rudder-${i + 1}`, 'rudder', -2, () => cut({ring: [...range(z0, z1, n).map(z => [fore, z]), ...range(z1, z0, n).map(z => [Math.min(tail(z), fore - .2), z])], put: (x, z, back) => [x, (back ? -1 : 1) * wide(x, z), z]}), {of: 'rudder'}); });
  for (const [i, z] of ribs.entries()) for (const s of [-1, 1]) add(`stern/rudder-coupling-${i + 1}-${s > 0 ? 'p' : 's'}`, 'rudder', -2, () => { const a = fore - .03, b = tail(z) - .06, at = x => (a - x) / (a - b); return cut({ring: [[a, z - .185], [b, z - .125], [b, z + .125], [a, z + .185]], put: (x, h, back) => [x, s * (back ? wide(x, z) : mix(.30, .125, at(x))), h]}); }, {of: 'rudder', note: 'Its two flanges are bolted with 3 1/2 to 2 in bolts'});
  for (const [i, z] of [12.68, 10.46, 8.24, 6.01, 3.82, 1.5].entries()) add(`stern/rudder-lug-${i + 1}`, 'rudder', axis, () => cut({ring: [[fore, -.12], ...range(-105, 105, 10).map(a => [axis + .27 * Math.cos(a * Math.PI / 180), .27 * Math.sin(a * Math.PI / 180)]), [fore, .12]], put: (x, y, back) => [x, y, z + (back ? .003 : .50)]}), {of: 'rudder'});
  add('stern/rudder-stock', 'rudder', axis, () => cut({ring: range(0, 2 * Math.PI, 24).slice(1).map(a => [axis + stock * Math.cos(a), stock * Math.sin(a)]), put: (x, y, back) => [x, y, back ? head : toe + 23.98]}), {of: 'rudder', rolled: 'forged ingot steel, 23 1/2 in'});
  return out;
}

// --- counter -------------------------------------------------------------------------------
const seam = (id, x) => { const L = SEAMS.find(s => s.id === id).at, up = [...L].sort((a, b) => a[0] - b[0]), i = clamp(up.findIndex(p => p[0] >= x), 1, up.length - 1), [a, b] = [up[i - 1], up[i]], t = (x - a[0]) / (b[0] - a[0]); return x < up[0][0] ? up[0][1] + (up[0][0] - x) * .1 : x > up.at(-1)[0] ? up.at(-1)[1] : mix(a[1], b[1], t); };
const FROM = 7, spot = (t, z) => { const e = aftEnd(z) + 1e-4, x = e + (FROM - e) * (1 - t) ** 2; return [x, half(x, z), z]; }, out = (x, z) => outward(Math.max(x, aftEnd(z) + .04), z);
function counter() {
  const list = [], add = o => list.push({to: [], status: 'inferred', ...o}), T = .5 * IN * 1.0, crown = x => deckZ('B', Math.max(-9.2, x)) - .03;
  // Belts of plating, each between two of the seams read on H1568, st0113 and st0395; the
  // butts are set as there, near enough to 2.5 m.
  const mid = x => mix(knuckleAt(x), crown(x), .30), belts = [['c', 'd', x => seam('c', x), x => seam('d', x)], ['d', 'f', x => seam('d', x), x => seam('f', x)], ['f', 'k', x => seam('f', x), knuckleAt], ['k', 'g', knuckleAt, mid], ['g', 'top', mid, crown]];
  for (const [i, [lo, hi, a, b]] of belts.entries()) for (const s of [-1, 1]) { const N = 6; for (let n = 0; n < N; n++) {
    const face = (v, u) => { const t = mix(n / N, (n + 1) / N, u), x = FROM - 16.2 * t, zl = a(x), zh = b(x), [px, y, z] = spot(t, mix(zl, zh, v)), m = out(px, z); return [[px, s * y, z], y < 1e-3 || t === 1 ? [-1, 0, 0] : [m[0], -s * m[1], m[2]]]; };
    add({id: `counter/plate-${lo}-${hi}/${s > 0 ? 'port' : 'starboard'}/${n + 1}`, what: 'counter plate', belt: i, port: s, n, x: face(.5, .5)[0][0], mesh: () => sheetOf(face, T, 4, 6), thick: T, rolled: 'plate 10/20 in', evidence: 'Seams read on H1568, st0113 and st0395 (Titanic); thickness as strake Z at the ends, scantlings.json'});
  } }
  // Frames abaft the post at 27 in, as those before it, down to where the counter closes; round
  // the end cant frames stand square to the shell. The angle is that of the after peak.
  const angle = [[0, 0, .0089, .1524], [.0089, 0, .0889, .0089]], frame = (id, pts, side, s) => add({id, what: 'counter frame', x: pts[0][0], port: s, path: pts, side, section: angle, rolled: 'angle 6 x 3 1/2 in', evidence: 'Spacing: NARA 5722336, 133A to 149A. Cant frames round the end are the builder’s practice, no drawing of them is known'});
  for (let n = 1; n <= 9; n++) { const x = -.6858 * n; for (const s of [-1, 1]) { const pts = []; for (let z = 18.3; z < crown(x); z += .3) if (aftEnd(z) < x - .05 && half(x, z) > .5) pts.push([x, s * (half(x, z) - T - .012), z]); if (pts.length > 2) frame(`counter/frame-${149 + n}A-${s > 0 ? 'p' : 's'}`, pts, [1, 0, 0], s); } }
  for (const [i, a] of [12, 32, 52].entries()) for (const s of [-1, 1]) { const c = -5.6, q = a * Math.PI / 180, pts = []; for (let z = 20.5; z < crown(-9); z += .3) { let lo = 0, hi = 9; if (aftEnd(z) > c - .5) continue; for (let k = 0; k < 40; k++) { const r = (lo + hi) / 2, x = c - r * Math.cos(q); if (x > aftEnd(z) && half(x, z) > r * Math.sin(q)) lo = r; else hi = r; } const r = lo - .05; pts.push([c - r * Math.cos(q), s * r * Math.sin(q), z]); } if (pts.length > 2) frame(`counter/cant-${i + 1}-${s > 0 ? 'p' : 's'}`, pts, [Math.sin(q), s * Math.cos(q), 0], s); }
  return list;
}

let made; export const sternItems = () => made ??= [...castings(), ...counter()];
// What each is fast to. `tie(a, b, how)` writes both ways; `shell` are the plates of the side.
export function tieStern(L, tie) {
  const all = sternItems(), by = id => all.find(m => m.id === id), of = w => all.filter(m => m.what === w), shell = L.filter(m => m.what === 'shell plate' && m.x?.[0] < 13 && m.side && !m.inner), decks = L.filter(m => m.what === 'beam' && m.x < 12);
  const F = by('stern/frame'); for (const m of of('stern frame')) if (m !== F) tie(F, m, 'one casting');
  for (const p of shell) if (p.x[0] < 7.01) tie(F, p, 'riveted to the frame');
  for (const side of ['port', 'starboard']) { const s = side === 'port' ? 1 : -1; for (const n of ['after', 'forward']) tie(by(`stern/${n}-${side}`), by(`stern/${n}-${side}-boss`), 'one casting'); tie(by(`stern/after-${side}`), by('stern/bracket-plate'), 'riveted to the 2 in plate'); tie(by(`stern/after-${side}`), F, 'palm of the frame'); for (const p of shell) if (p.side === s && 'MNPQ'.includes(p.strake)) tie(by(`stern/after-${side}`), p, 'riveted'); }
  for (const p of shell) if (p.x[1] > 11.4 && 'MNPQ'.includes(p.strake)) tie(by('stern/bracket-plate'), p, 'angle bar');
  tie(by('stern/after-port'), by('stern/after-starboard'), 'flanges at the middle line'); tie(by('stern/forward-port'), by('stern/forward-starboard'), 'bolted at the middle line');
  for (const m of L) if ((m.what === 'frame' || /floor$/.test(m.what)) && Math.abs(m.x - FORWARD) < .5) for (const side of ['port', 'starboard']) if (m.port === (side === 'port' ? 1 : -1)) tie(by(`stern/forward-${side}`), m, 'riveted');
  const R = of('rudder'), S = by('stern/rudder-stock'), B = R.filter(m => /rudder-\d$/.test(m.id)); B.slice(1).forEach((m, i) => tie(B[i], m, 'coupling')); tie(B.at(-1), S, 'coupling');
  for (const m of R) if (!B.includes(m) && m !== S) { const z = m.mesh().pos[0][2], b = B.find((q, i) => { const Z = q.mesh().pos.map(p => p[2]); return z <= Math.max(...Z) + .3 && z >= Math.min(...Z) - .3; }) ?? B[0]; tie(m, b, 'one casting'); if (/lug/.test(m.id)) tie(m, by('stern/gudgeon-' + m.id.at(-1)), 'pintle, 11 in'); }
  const P = of('counter plate'); for (const p of P) for (const q of P) if (p !== q && p.port === q.port && (p.belt === q.belt && q.n === p.n + 1 || q.belt === p.belt + 1 && q.n === p.n)) tie(p, q, p.belt === q.belt ? 'butt' : 'seam'); else if (p.belt === q.belt && p.n === 5 && q.n === 5 && p.port < q.port) tie(p, q, 'butt at the middle line');
  for (const p of P) if (p.n === 0) for (const q of shell) if (q.side === p.port && q.x[0] < 7.01 && 'VWXYZ'.includes(q.strake) && Math.abs('VWXYZ'.indexOf(q.strake) - p.belt) < 2) tie(p, q, 'butt under a strap');
  for (const f of of('counter frame')) for (const p of P) if (p.port === f.port) { const X = p.mesh().pos.map(q => q[0]), Y = p.mesh().pos.map(q => q[1]), [a, b] = [Math.min(...X) - .1, Math.max(...X) + .1], [c, d] = [Math.min(...Y) - .1, Math.max(...Y) + .1]; if (f.path.some(q => q[0] > a && q[0] < b && q[1] > c && q[1] < d)) tie(f, p, 'riveted'); }
  for (const f of of('counter frame')) for (const m of decks) if (Math.abs(m.x - f.x) < .02) tie(f, m, 'knee');
}
