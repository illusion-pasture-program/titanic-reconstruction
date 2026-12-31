// Steel laid on the shell: the bar of the stem, the bilge keels and the straps over the
// joints of the doubled band. Taken into the list by list.mjs. Each is the one that is drawn:
// the stem of hull.mjs, the keels of underwater.mjs, the straps of rivets.mjs.
//
// Stem: a flat band .28 broad beside the plates (st0061, st0043). Its thickness, .08, is that
// of the rounded edge seen from ahead, and one bar from keel to forecastle is a choice: the
// scarphs in her are not known. Bilge keels: The Shipbuilder 1911, 25 in for about 300 ft;
// the bulb plate and its two angle bars in one body, plates of a length not known. Straps: H1501.
import {foreEnd} from '../sheets.mjs';
import {plan} from '../plan.mjs';
import {foot} from '../plating.mjs';
import {head, STEM_BAR} from '../hull.mjs'; // inside functions only
import {onPlate} from './plates.mjs';
import {straps, outline, STRAP, CREASES} from './rivets.mjs';
import {SEAM} from './sizes.mjs';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const volumeOf = ({pos, idx}) => idx.reduce((s, [a, b, c]) => { const [p, q, r] = [pos[a], pos[b], pos[c]]; return s + (p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6; }, 0);
const outOf = b => volumeOf(b) < 0 ? {pos: b.pos, idx: b.idx.map(([a, c, d]) => [a, d, c])} : b;
// Rings of equal number, one after the other, closed at both ends.
const loft = rings => {
  const k = rings[0].length, pos = rings.flat(), idx = [], n = rings.length;
  for (let i = 1; i < n; i++) for (let j = 0; j < k; j++) { const a = (i - 1) * k + j, b = (i - 1) * k + (j + 1) % k; idx.push([a, b, b + k], [a, b + k, a + k]); }
  for (let j = 2; j < k; j++) { idx.push([0, j, j - 1]); const e = (n - 1) * k; idx.push([e, e + j - 1, e + j]); }
  return outOf({pos, idx});
};

function stem() {
  const {deep, nose} = STEM_BAR, Z = [.03]; while (Z.at(-1) < 11) { const z = Z.at(-1), s = Math.abs(foreEnd(z + .02) - foreEnd(z)) / .02; Z.push(z + .22 / Math.hypot(1, s)); }
  const top = head(259.2); Z.push(...range(Z.at(-1), top, 30).slice(1));
  // Square to the fore edge, inward, as hull.mjs lays its band. At the head it is cut level.
  const at = (z, d) => { const a = foreEnd(z + .2) - foreEnd(Math.max(0, z - .2)), l = Math.hypot(a, .4); return [foreEnd(z) - .4 / l * d, z + a / l * d]; };
  const rings = Z.map(z => { const [p, q, r] = [0, .03, deep].map(d => at(z, d)); return [[p[0], 0, p[1]], [q[0], nose, q[1]], [r[0], nose, r[1]], [r[0], -nose, r[1]], [q[0], -nose, q[1]]]; });
  return {id: 'stem/bar', what: 'stem bar', x: foreEnd(11), outside: true, mesh: () => loft(rings), rolled: `bar ${(2 * nose / .0254).toFixed(1)} x ${(deep / .0254).toFixed(0)} in`, status: 'inferred', evidence: 'breadth and curve st0061, st0139, st0043; thickness by the edge seen from ahead', to: []};
}

const bilge = () => plan.bilgeKeels.map(k => { const S = [...k.stations].sort((a, b) => a.x - b.x); return {id: `bilge keel/${k.stations[0].root[1] > 0 ? 'port' : 'starboard'}`, what: 'bilge keel', port: Math.sign(k.stations[0].root[1]), x: S[0].x, outside: true, reach: [S[0].x, S.at(-1).x], mesh: () => loft(S.map(s => s.plate)), rolled: 'bulb plate 12/20 in, 25 in deep, on two angles 5 x 5 in', status: 'measured', evidence: 'The Shipbuilder 1911: 25 in deep for about 300 ft; its build inferred. The body is the outline that is drawn, solid between the bars: 291 kg a metre, where plate and bars as rolled make about 135', to: []}; });

// A strap follows the plate it lies on: a net of points on both of its faces.
function strap(b, side) {
  const h = STRAP.half, X = [...new Set([...range(b.x - h, b.x + h, 10), ...[...[...STRAP.top, ...STRAP.foot].map(([d]) => d), ...CREASES].flatMap(d => [b.x - h + d, b.x + h - d])])].sort((p, q) => p - q).filter((x, i, L) => !i || x - L[i - 1] > .003);
  const rows = X.map(x => { const [lo, hi] = outline(b, clamp(x, b.x - h, b.x + h)), f = foot('Y', x), Z = [lo, f + SEAM, f + SEAM + .3, (f + SEAM + .3 + hi) / 2, hi]; for (let i = 1; i < 4; i++) Z[i] = clamp(Z[i], lo + i * .002, hi - (4 - i) * .002); return Z; }), m = rows[0].length, n = X.length;
  const mesh = () => {
    const pos = [0, 1].flatMap(up => X.flatMap((x, i) => rows[i].map(z => onPlate(x, z, side, up * STRAP.thick)))), idx = [], at = (i, j, up) => up * n * m + i * m + j, quad = (a, b, c, d) => idx.push([a, b, c], [a, c, d]);
    for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) { quad(at(i - 1, j - 1, 1), at(i, j - 1, 1), at(i, j, 1), at(i - 1, j, 1)); quad(at(i - 1, j - 1, 0), at(i - 1, j, 0), at(i, j, 0), at(i, j - 1, 0)); }
    for (let i = 1; i < n; i++) { quad(at(i - 1, 0, 0), at(i, 0, 0), at(i, 0, 1), at(i - 1, 0, 1)); quad(at(i, m - 1, 0), at(i - 1, m - 1, 0), at(i - 1, m - 1, 1), at(i, m - 1, 1)); }
    for (let j = 1; j < m; j++) { quad(at(0, j, 0), at(0, j - 1, 0), at(0, j - 1, 1), at(0, j, 1)); quad(at(n - 1, j - 1, 0), at(n - 1, j, 0), at(n - 1, j, 1), at(n - 1, j - 1, 1)); }
    // `onPlate` gives starboard; the other side is its mirror.
    return outOf({pos: pos.map(([x, y, z]) => [x, side * Math.abs(y), z]), idx});
  };
  return {id: `strap/Y/${side > 0 ? 'port' : 'starboard'}/${b.x.toFixed(2)}`, what: 'strap', side, x: b.x, outside: true, mesh, rolled: `plate ${(STRAP.thick / .0254 * 20).toFixed(0)}/20 in, cut at four corners`, status: 'inferred', evidence: 'form H1501, Olympic, and st0406, Titanic; thickness inferred', to: []};
}

let made; export const endItems = () => made ??= [stem(), ...bilge(), ...[-1, 1].flatMap(side => straps(side).map(b => strap(b, side)))];
export function tieEnds(L, tie) {
  const P = L.filter(m => m.what === 'shell plate' && !m.inner);
  for (const m of made) {
    if (m.what === 'stem bar') for (const p of P) if (p.fore?.stem) tie(m, p, 'the plates land on its sides');
    if (m.what === 'bilge keel') for (const p of P) if (p.strake === 'J' && p.side === m.port && p.x[0] < m.reach[1] && p.x[1] > m.reach[0]) tie(m, p, 'two angle bars');
    if (m.what === 'strap') for (const p of P) if (p.strake === 'Y' && p.side === m.side && (p.aft?.x === m.x || p.fore?.x === m.x)) tie(m, p, 'over the joint');
  }
}
