// Rivet heads and straps of the doubled band, laid on the plates as they are listed.
//
// Heads stand proud only in the doubled band Y, Z, at the foot of X and, aft, of W (H1501,
// H1502, st0406): below that they were flush, and none are drawn. A field of heads is a
// strip a few millimetres before the plate, bent where the plate bends; a head that stands
// by itself, at a frame or between two, is a square of its own with one head on it.
// Every place, number and pitch: runs/shell-band.json.
import {clamp, mix} from '../core.mjs';
import {materialIndex} from '../materials.mjs';
import {outward, aftEnd, foreEnd} from '../sheets.mjs';
import {between} from '../steel.mjs';
import {both} from '../front.mjs';
import {foot, topY, tall, strapped, clear, deckC, CORNER, STEPS, BREAKS, PITCH, ROWS} from '../plating.mjs';
import {plates, onPlate, faceAt, bends, edgeWay, sixRows} from './plates.mjs';
import {THICK, SEAM} from './sizes.mjs';
import {whiteSide} from './white-side.mjs';
import {plan} from '../plan.mjs';

const BAND = Object.fromEntries(Object.entries(ROWS.ends).map(([k, e]) => [k, e.x])), BEFORE = .005; // clear of the plates' flat faces, and nearer than .006, where the light of a corner of the plate is measured: at .008 a head over such a corner darkened the whole cell round it
const footY = x => foot('Y', x), footW = x => foot('V', x) + tall('V', x);
// Every row is an edge of a plate and a distance from it, and X's and Y's edges are a distance
// from deck C (runs/shell-band.json, `levels` and `fields`). Along a row the pitch is PITCH,
// from row to row ACROSS. A field leaves the cut corner free where its edge changes height.
export const ACROSS = ROWS.across.pitch;
const EDGE_OF = {'X foot': x => foot('X', x), 'Y foot': footY, 'Y top': topY, 'V top': footW};
const reachOf = (line, [a, b]) => { const w = CORNER[line] ?? .25, at = x => STEPS.includes(x) && x !== BAND.Y[0] && x !== BAND.Y[1]; return [at(a) ? a + w : a, at(b) ? b - w : b]; };
// How much of the plate a field takes, from its edge.
const taken = (line, x) => { const L = ROWS.fields.filter(f => f.line === line), f = L.find(f => x >= f.x[0] && x <= f.x[1]) ?? L.reduce((a, b) => Math.min(...b.x.map(v => Math.abs(v - x))) < Math.min(...a.x.map(v => Math.abs(v - x))) ? b : a); return f.edge + (f.rows - .5) * ACROSS; };
const low = x => taken('Y foot', x), high = x => taken('Y top', x);
const PAIR = ROWS.stringer, pairAt = x => { const i = Math.max(1, PAIR.at.findIndex(p => p[0] >= x)), [a, b] = [PAIR.at[i - 1], PAIR.at[i]]; return deckC(x) + mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)) - ACROSS / 2; };
// [strake, rows, lower edge of the lowest row, reach]
export const ALONG = [...ROWS.fields.map(f => [f.strake, f.rows, f.from_top ? x => EDGE_OF[f.line](x) - f.edge - (f.rows - .5) * ACROSS : x => EDGE_OF[f.line](x) + f.edge - .5 * ACROSS, reachOf(f.line, f.x)]), ['Y', PAIR.rows, pairAt, reachOf('Y top', PAIR.x)]];
// What an upright row on Y has: from the rows at the foot to those at the top, less the pair at deck C.
const uprights = x => { const a = footY(x) + low(x) + .01, b = topY(x) - high(x) - .01, [p, q] = ALONG.at(-1)[3]; return x < p || x > q ? [[a, b]] : [[a, pairAt(x) - .01], [pairAt(x) + PAIR.rows * ACROSS + .01, b]]; };
// Heights where a plate of Y bends, coming down off the top of X: plates.mjs draws it so.
const folds = (k, x, a, b) => k !== 'Y' ? [] : [SEAM, SEAM + .3].map(d => footY(x) + d).filter(z => z > a + .002 && z < b - .002);

// A strap over a joint of Y: it covers the whole height of the plate over five frame spaces,
// and its ends are cut back to both landings, the lower corner in a double curve.
export const STRAP = {...ROWS.strap, thick: THICK};
const inward = (L, d) => { const i = L.findIndex(p => p[0] >= d); if (i < 0) return 0; if (!i) return L[0][1]; const [p, q] = [L[i - 1], L[i]]; return mix(p[1], q[1], (d - p[0]) / (q[0] - p[0])); };
export const outline = (b, x) => { const d = STRAP.half - Math.abs(x - b.x); return d < -1e-6 ? null : [footY(x) + Math.max(.002, inward(STRAP.foot, Math.max(0, d))) /* on Y, and not on the plate below it */, topY(x) - Math.max(.002, inward(STRAP.top, Math.max(0, d)))]; };
// Where, from the end of a strap, its lower cut meets the two bends of the plate under it (`folds`). A strap has
// a column of points there: without one its flat faces ran .012 through the plate or stood as much clear of it.
export const CREASES = [SEAM, SEAM + .3].flatMap(z => { const L = STRAP.foot, i = L.findIndex((p, i) => i && L[i - 1][1] >= z && p[1] <= z); return i < 0 ? [] : [mix(L[i - 1][0], L[i][0], (L[i - 1][1] - z) / (L[i - 1][1] - L[i][1]))]; });
export const straps = side => plates().filter(p => p.side === side && strapped(p.aft)).map(p => ({x: p.aft.x, status: p.aft.status}));

// From the fore end of a strap to the next butt of X, the corner of X's after plate is set out
// over the foot of Y: no edge of Y shows there, and the butt and its rivets go on up through the
// landing (st0406, Titanic, three times). {a, b}: where the strap's cut meets the foot of Y, and
// the butt. `drop`: the length below the foot over which the plate comes out, clear of the lights.
export const CUT = ROWS.strap.corner;
const SLIT = .03; // between it and the cut of the strap, whose dark edge is seen there whole
export const corners = side => straps(side).flatMap(s => {
  const a = s.x + STRAP.half - STRAP.foot.at(-1)[0], X = plates().filter(p => p.side === side && p.strake === 'X'), p = X.find(p => p.aft.turned && p.aft.x > a + .9 && p.aft.x < a + 2.8); if (!p) return [];
  const b = p.aft.x, tops = X.flatMap(q => q.holes).filter(h => h.x + h.w > a && h.x - h.w < b).map(h => footY(h.x) - h.z - h.h); return [{a, b, drop: clamp(Math.min(...tops, 1) - .03, .012, .3)}]; // never over a light, however close it stands under the foot
});
// How far its face stands from the hull's form.
const cornerFace = (c, x, z, side) => { const f = footY(x), lo = faceAt(x, f - c.drop - .002, side) + .001, hi = faceAt(x, Math.max(z, f + .002), side) + THICK; return mix(lo, hi, clamp((z - f + c.drop) / c.drop, 0, 1) * clamp((x - c.a) / .2, 0, 1)); };

const FRAME = ROWS.frames, SPOT = FRAME.spots;

// A head as it stands on the plate: a cap of a ball, ACROSS wide and HIGH (metres), on every
// place where the sheet has one drawn. A drawn head alone is a flat disc: seen along the side it
// shrinks to a sliver, while a cap keeps its round and turns its near face to the eye, which
// mirrors little; so hers stand as dark round dots (st0391, st0406, H1502). Size: .056 +-.004
// in st0391 and .43 of the pitch on the raised piece of her side (.050); height from how far a
// head reaches over its foot in st0391, .02 to .023. The page knows a cap by its uv, beyond
// 2,048, and sinks it where it is too small to see: scene.wgsl, CAP, has the radius of the ball.
export const DOME = {across: .052, high: .022}; DOME.ball = ((DOME.across / 2) ** 2 + DOME.high ** 2) / (2 * DOME.high);
const SIDES = 8, RINGS = [84, 42].map(a => a * Math.PI / 180), FAR_UV = 20000;
function domes(s, on) {
  const stuff = ['rivetsBlack', 'rivetsWhite'], of = new Map(stuff.map(n => [materialIndex(n), n])), I = s.idx, seen = new Set(), list = [];
  for (let i = on.from; i < on.to; i += 3) {
    const t = [I[i], I[i + 1], I[i + 2]], m = of.get(s.vmat[t[0]]); if (!m) continue;
    const U = t.map(v => [s.uv[v * 2], s.uv[v * 2 + 1]]), Q = t.map(v => [0, 1, 2].map(k => s.pos[v * 3 + k])), N = [0, 1, 2].map(k => t.reduce((q, v) => q + s.nrm[v * 3 + k], 0)), l = Math.hypot(...N);
    const d = (U[1][0] - U[0][0]) * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * (U[1][1] - U[0][1]); if (Math.abs(d) < 1e-9) continue;
    const span = k => [Math.min(...U.map(u => u[k])), Math.max(...U.map(u => u[k]))], [a, b] = span(0), [c, e] = span(1);
    for (let j = Math.floor(a / PITCH); j <= b / PITCH; j++) for (let n = Math.floor(c / PITCH); n <= e / PITCH; n++) {
      const u = (j + .5) * PITCH, v = (n + .5) * PITCH, p = ((u - U[0][0]) * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * (v - U[0][1])) / d, q = ((U[1][0] - U[0][0]) * (v - U[0][1]) - (u - U[0][0]) * (U[1][1] - U[0][1])) / d;
      if (p < -1e-6 || q < -1e-6 || p + q > 1 + 1e-6) continue; const at = [0, 1, 2].map(k => Q[0][k] + p * (Q[1][k] - Q[0][k]) + q * (Q[2][k] - Q[0][k]));
      const key = w => at.map((c, k) => Math.round(c * 100) + (w >> k & 1)).join(); if ([0, 1, 2, 3, 4, 5, 6, 7].some(w => seen.has(key(w)))) continue; /* on the line between two triangles */ for (let w = 0; w < 8; w++) seen.add(key(w));
      list.push({m, at, n: N.map(c => c / l)});
    }
  }
  s.part({id: 'hull/rivet-heads', name: 'Heads of the rivets of the doubled band', parent: 'hull/rivets', material: 'rivetsBlack', evidence: 'st0391 and st0406, Titanic; piece of her side raised in 1998; H1502, Olympic, for their round', status: 'inferred', region: 'out-hull', note: 'Across .052, high .022; where each stands: hull/rivets.'}, g => list.forEach(({m, at, n}, i) => {
    g.mat(m); const uv = [(FAR_UV + i % 97 * 3) * PITCH, i % 89 * PITCH], w = Math.hypot(n[0], n[1]), a = [-n[1] / w, n[0] / w, 0], b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]], mid = at.map((c, k) => c + n[k] * (DOME.high - DOME.ball));
    const point = (up, r) => { const q = [0, 1, 2].map(k => n[k] * Math.cos(up) + (a[k] * Math.cos(r) + b[k] * Math.sin(r)) * Math.sin(up)); return g.vertex(mid.map((c, k) => c + q[k] * DOME.ball), q, uv); };
    const R = RINGS.map((up, j) => Array.from({length: SIDES}, (_, k) => point(up, (k + j / 2) * 2 * Math.PI / SIDES))), top = point(0, 0);
    for (let k = 0; k < SIDES; k++) { const h = (k + 1) % SIDES; g.tri(R[0][k], R[0][h], R[1][k]); g.tri(R[0][h], R[1][h], R[1][k]); g.tri(R[1][k], R[1][h], top); }
  }));
}

export function rivets(s, {colour, foul, xs}) {
  // White meets black at `colour`, over the top row of the black (hull.mjs, PAINT).
  const line = colour, paint = (x, z) => z > line(x) ? 'white' : z < foul ? 'antifoul' : 'black', heads = m => m === 'white' ? 'rivetsWhite' : 'rivetsBlack';
  const from = s.idx.length;
  s.part({id: 'hull/rivets', name: 'Rivets and straps of the doubled band', parent: 'hull', material: 'black', evidence: 'st0406, H1559 and H1561, Titanic; H1501 and H1502, Olympic in dock', status: 'photograph', region: 'out-hull', note: 'Where on the side each row, strap and single head was read, on which ship, and where it is inferred: runs/shell-band.json.'}, () => both(s, (g, side) => {
    const S = straps(side), strapAt = x => S.find(b => Math.abs(x - b.x) < STRAP.half);
    // How far the steel at a place stands before the plates: by a strap, if one lies there.
    const C = corners(side), cornerAt = (x, z) => C.find(c => x > c.a && x < c.b && z > footY(x) - c.drop && z < footY(x) + Math.min(CUT.up, x - c.a - SLIT));
    const rise = (x, z) => { const b = strapAt(x), o = b && outline(b, x); if (o && z > o[0] && z < o[1]) return STRAP.thick; const c = cornerAt(x, z); return c ? cornerFace(c, x, z, side) - faceAt(x, z, side) : 0; };
    // A strip between two lines of points, each [x, z, off].
    const strip = (A, B, {normal, uv} = {}) => {
      const v = L => L.map(([x, z, o, w]) => g.vertex(onPlate(x, z, side, o), normal?.(x, z) ?? outward(clamp(x, aftEnd(z) + .05, foreEnd(z) - .05), z), uv ? uv(x, z, w) : [x, z])), a = v(A), b = v(B);
      for (let i = 1; i < a.length; i++) { g.tri(a[i - 1], a[i], b[i]); g.tri(a[i - 1], b[i], b[i - 1]); }
    };
    // No head hangs over a side light: near one, a field is laid head by head, and those
    // whose square reaches into the hole are left out. `fine` cuts [a, b] at every head.
    const H = [...new Map(plates().filter(p => p.side === side).flatMap(p => p.holes).map(h => [h.id, h])).values()];
    const hit = (a, b, c, d) => H.some(h => ((clamp(h.x, a, b) - h.x) / h.w) ** 2 + ((clamp(h.z, c, d) - h.z) / h.h) ** 2 < 1);
    const fine = (a, b, from, step) => { const L = [a]; for (let v = from + Math.ceil((a - from + .002) / step) * step; v < b - .002; v += step) L.push(v); return [...L, b]; };
    // Along the landings and the stringer of deck C. Each row is a strip of its own, for rows
    // stand closer than heads in a row and the picture of the heads is square: of its cell
    // the strip takes the middle, and the heads stay round.
    const [y0, y1] = BAND.Y, spare = (PITCH - ACROSS) / 2;
    for (const [k, rows, foot, reach] of ALONG) for (let r = 0; r < rows; r++) {
      const at = x => foot(x) + r * ACROSS, middle = x => at(x) + ACROSS / 2;
      // Where the row climbs onto a strap and leaves it again.
      // No head sits on its edge: the row stops with a whole one on either side of it.
      const climbs = [], gaps = []; if (k === 'Y') for (const b of S) for (const e of [-1, 1]) {
        const on = (d, whole) => { const x = b.x + e * d, [u, v] = outline(b, x); return whole ? at(x) > u - .004 && at(x) + ACROSS < v + .004 : at(x) + ACROSS > u + .004 && at(x) < v - .004; };
        const last = whole => { let p = 0, q = STRAP.half; if (on(q, whole)) return q; for (let n = 0; n < 20; n++) { const t = (p + q) / 2; if (on(t, whole)) p = t; else q = t; } return p; };
        const [p, q] = [last(true), last(false)].map(d => (b.x + e * d) / PITCH), G = (e > 0 ? [Math.floor(p + .01), Math.ceil(q - .01)] : [Math.floor(q + .01), Math.ceil(p - .01)]).map(n => n * PITCH); climbs.push(...G);
        // Between those two heads the strip goes on without any, cut along the edge: under it the
        // plate is as dark as a covered place is, and bare it showed as a brown splinter.
        const cross = v => { let p = 0, q = STRAP.half; const on = d => { const x = b.x + e * d, [u, w] = outline(b, x); return at(x) + v > u - .002 && at(x) + v < w + .002; }; if (on(q)) return b.x + e * q; for (let n = 0; n < 20; n++) { const t = (p + q) / 2; if (on(t)) p = t; else q = t; } return b.x + e * p; };
        gaps.push({G, cross, e});
      }
      for (const [a, b] of clear(...reach, side, x => [at(x), at(x) + ACROSS])) {
        const X = [...new Set([a, ...[...xs, ...BREAKS, ...climbs, ...(k === 'Y' ? C.map(c => c.b) : [])].filter(x => x > a + .002 && x < b - .002), ...bends(k, side, a, b), b])].sort((p, q) => p - q), uv = (x, z, v) => [x, r * PITCH + spare + v];
        for (let i = 1; i < X.length; i++) {
          const L = [X[i - 1], X[i]], m = (L[0] + L[1]) / 2; const gap = gaps.find(({G: [p, q]}) => m > p && m < q); if (!gap && k === 'Y' && cornerAt(m, middle(m))) continue; /* the corner of X lies over them there */ const off = BEFORE + (k === 'Y' ? rise(m, middle(m)) : 0), U = hit(L[0], L[1], at(L[0]), at(L[0]) + ACROSS) ? fine(L[0], L[1], 0, PITCH) : L;
          // Bent where the plate bends, and parted where the paint changes: a height at either end.
          const V = [[0, 0], ...folds(k, L[0], at(L[0]), at(L[0]) + ACROSS).map(z => [z - at(L[0]), z - at(L[0])]), [ACROSS, ACROSS]], cut = L.map(x => clamp(line(x) - at(x), 0, ACROSS));
          if (Math.max(...cut) > .008 && Math.min(...cut) < ACROSS - .008) /* nearer the edge of the row it cut off a splinter */ V.splice(V.findIndex(v => v[0] >= cut[0] && v[1] >= cut[1]) || 1, 0, cut);
          for (let i = 1; i < U.length; i++) {
            const P = [U[i - 1], U[i]]; if (U !== L && hit(...P, at(P[1]), at(P[1]) + ACROSS)) continue; const lift = (v, x) => mix(v[0], v[1], (x - L[0]) / (L[1] - L[0]));
            for (let j = 1; j < V.length; j++) { const c = (lift(V[j - 1], m) + lift(V[j], m)) / 2;
              if (gap) {
                const [low, top] = [V[j - 1], V[j]].map(v => { const x = clamp(gap.cross(lift(v, m)), ...P); return [x, v]; }), [s0, s1] = gap.e > 0 ? P : [P[1], P[0]], p = (x, v, o) => [x, at(x) + lift(v, x), o]; g.mat(paint(m, at(m) + c));
                for (const [A, B, o] of [[[s0, low[0]], [s0, top[0]], BEFORE + STRAP.thick], [[low[0], s1], [top[0], s1], BEFORE]]) { const [a, b] = gap.e > 0 ? [A, B] : [[A[1], A[0]], [B[1], B[0]]]; if (Math.max(a[1] - a[0], b[1] - b[0]) > .001) strip(a.map(x => p(x, V[j - 1], o)), b.map(x => p(x, V[j], o))); }
                continue;
              }
              g.mat(heads(paint(m, at(m) + c))); strip(P.map(x => [x, at(x) + lift(V[j - 1], x), off, lift(V[j - 1], x)]), P.map(x => [x, at(x) + lift(V[j], x), off, lift(V[j], x)]), {uv}); }
          }
        }
      }
    }
    // One head by itself, its middle at [x, z].
    // Its square is hardly larger than itself: the ground of the picture of heads is smoother
    // than the plate and mirrors the sky otherwise, and a whole cell of it showed as a tile.
    const head = (x, z, free = false) => { const c = PITCH / 2, h = .035; if (!free && (hit(x - c, x + c, z - c, z + c) || !clear(z - c, z + c, side, () => [x - c, x + c], true).some(([a, b]) => b - a > PITCH - .001))) return; const o = BEFORE + rise(x, z); g.mat(heads(paint(x, z))); strip([[x - h, z - h, o], [x + h, z - h, o]], [[x - h, z + h, o], [x + h, z + h, o]], {uv: (u, w) => [u - x + c, w - z + c]}); };
    // Upright fields: six columns at a butt. They hold whole heads, in the middle of their height.
    const column = (k, x, z0, z1, w) => {
      // In Y six rows stand over the pair at deck C, close upon it (st0406, 170.5 and 172.3): a hair
      // under the pitch where the room is a little short of six.
      const n = Math.floor((z1 - z0) / PITCH + (k === 'Y' ? .35 : .15)); if (n < 1) return; const step = Math.min(PITCH, (z1 - z0) / n), spare = (z1 - z0 - n * step) / 2; z0 += spare; z1 -= spare;
      const a0 = x - w / 2, a1 = x + w / 2, U = [a0, ...[...new Set([...bends(k, side, a0, a1), ...xs.filter(v => v > a0 + .002 && v < a1 - .002)])].sort((p, q) => p - q), a1], o = BEFORE + (k === 'Y' ? rise(x, (z0 + z1) / 2) : 0);
      for (const [a, b] of clear(z0, z1, side, () => [a0, a1], true)) {
        const Z = [a, ...folds(k, x, a, b), b].sort((p, q) => p - q), uv = (u, z) => [u - a0, (z - z0) * PITCH / step];
        for (let i = 1; i < Z.length; i++) for (const [p, q] of [[Z[i - 1], (Z[i - 1] + Z[i]) / 2], [(Z[i - 1] + Z[i]) / 2, Z[i]]]) { g.mat(heads(paint(x, (Z[i - 1] + Z[i]) / 2)));
          if (hit(a0, a1, p, q)) { const A = U.slice(1).flatMap((u, j) => fine(U[j], u, a0, PITCH).slice(j ? 1 : 0)), B = fine(p, q, z0, step); for (let m = 1; m < A.length; m++) for (let n = 1; n < B.length; n++) if (!hit(A[m - 1], A[m], B[n - 1], B[n])) strip([A[m - 1], A[m]].map(u => [u, B[n - 1], o]), [A[m - 1], A[m]].map(u => [u, B[n], o]), {uv}); continue; }
          strip(U.map(u => [u, p, o]), U.map(u => [u, q, o]), {uv}); }
      }
    };
    // From row to row along the ship; where an edge changes height, clear of it over the whole breadth.
    const pieces = {X: x => [[foot('X', x) + taken('X foot', x) + .01, footY(x) - .03]], Y: uprights, W: x => [[footW(x) + .03, foot('X', x) - .03]]};
    // Half over the end of the pair at deck C, the pair still parts them: a column went through its last head.
    const rooms = (k, x, w) => { const all = [x - w / 2, x, x + w / 2].map(pieces[k]), n = Math.max(...all.map(p => p.length)), S = all.filter(p => p.length === n); return Array.from({length: n}, (_, i) => [Math.max(...S.map(p => p[i][0])), Math.min(...S.map(p => p[i][1]))]); };
    const stand = (k, x, w) => { for (const [a, b] of rooms(k, x, w)) column(k, x, a, b, w); };
    const L = plates().filter(p => p.side === side), laps = L.filter(p => !p.aft.cut && sixRows({...p.aft, strake: p.strake}));
    for (const p of laps) {
      // Within the lap: forward of the free edge, or abaft it where the butt is turned.
      const k = p.strake, x = p.aft.x, X = x + (p.aft.turned ? -1 : 1) * (3 * PITCH + .003);
      const c = k === 'X' && C.find(c => c.b === x); if (!c) { stand(k, X, 6 * PITCH); continue; }
      // Its corner set out over the foot of Y: the field goes on up over it, head by head.
      const [z0] = rooms(k, X, 6 * PITCH)[0], top = footY(X) + CUT.up - .01, turn = footY(X) - c.drop - .01; column(k, X, z0, turn, 6 * PITCH);
      const n = Math.floor((top - turn) / PITCH); for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) head(X + (i - 2.5) * PITCH, turn + (j + .5) * (top - turn) / n);
      const Q = [...new Set([c.a, c.a + SLIT, c.a + .1, c.a + .2, c.a + SLIT + CUT.up / 2, c.a + SLIT + CUT.up,...[...xs, ...bends('X', side, c.a, c.b)].filter(v => v > c.a + .01 && v < c.b - .01), c.b])].sort((p, q) => p - q), at = (x, z, less = 0) => [x, z, cornerFace(c, x, z, side) - faceAt(x, z, side) - less];
      const along = x => Math.max(0, x - c.a - SLIT), H = [x => footY(x) - c.drop, x => footY(x) - c.drop / 2, x => footY(x) + Math.min(.002, along(x)), x => footY(x) + Math.min(CUT.up / 2, along(x)), x => footY(x) + Math.min(CUT.up, along(x))];
      g.mat('black'); for (let i = 1; i < Q.length; i++) for (let j = 1; j < H.length; j++) strip(Q.slice(i - 1, i + 1).map(x => at(x, H[j - 1](x))), Q.slice(i - 1, i + 1).map(x => at(x, H[j](x))));
      // Its upper edge, and the fore end, which carries on the black line of the butt.
      const E = Q.filter(x => x >= c.a + SLIT + CUT.up - 1e-6), up = H.at(-1), V = H.map(f => f(c.b)); for (let i = 1; i < E.length; i++) strip([at(E[i - 1], up(E[i - 1])), at(E[i], up(E[i]))], [at(E[i - 1], up(E[i - 1]), THICK), at(E[i], up(E[i]), THICK)], {normal: (x, z) => edgeWay(x, z, [0, 1])});
      g.mat('hullGap'); for (let j = 1; j < V.length; j++) { strip([at(c.b, V[j - 1]), [c.b, V[j - 1], 0]], [at(c.b, V[j]), [c.b, V[j], 0]], {normal: (x, z) => edgeWay(x, z, [1, 0])}); strip([[c.b, V[j - 1], .003], [c.b + .022, V[j - 1], .003]], [[c.b, V[j], .003], [c.b + .022, V[j], .003]]); }
    }
    // Each set is closed by an upright field where its doubling ends.
    for (const x of [y0 + 2 * PITCH, y1 - 2 * PITCH]) stand('Y', x, 4 * PITCH);
    for (const [a] of [BAND.W, BAND['W forward']]) stand('W', a + 3 * PITCH, 6 * PITCH);
    for (const b of S) for (const e of [-1, 1]) stand('Y', b.x + e * STRAP.field, 6 * PITCH);
    // One column at every frame, its heads as large as those of the rows. Where a plate ends at
    // a frame, the row of the frame is one of the six of the lap; at the end of a strap it
    // stands just within the edge, and closer.
    const lapped = (k, x) => laps.some(p => p.strake === k && Math.abs(p.aft.x - x) < .12);
    for (const k of 'XY') for (const {x} of between(...BAND[k])) {
      if (lapped(k, x) || k === 'Y' && (x < y0 + .5 || x > y1 - .5)) continue;
      const b = k === 'Y' && S.find(b => Math.abs(Math.abs(x - b.x) - STRAP.half) < .2), u = b ? b.x + Math.sign(x - b.x) * (STRAP.half - .07) : x;
      for (let [a, c] of rooms(k, u, PITCH)) {
        const o = b && outline(b, u); if (o && a > deckC(u)) c = Math.min(c, o[1]); const pitch = o && a > deckC(u) ? FRAME.close : FRAME.pitch, n = Math.max(0, Math.floor((c - a - PITCH) / pitch + 1.02)), z = (a + c) / 2 - (n - 1) * pitch / 2;
        const two = FRAME.double.find(d => Math.sign(side) === (d.side === 'port' ? 1 : -1) && d.strakes.includes(k) && Math.abs(d.x - x) < .1);
        for (let i = 0; i < n; i++) for (const e of two ? [-.5, .5] : [0]) head(u + e * (two?.apart ?? 0), z + i * pitch);
      }
    }
    // Between the frames, two heads and one by turns.
    for (const k of 'XY') { const F = between(...SPOT[k].x); for (let i = 1; i < F.length; i++) {
      const x = (F[i - 1].x + F[i].x) / 2, room = rooms(k, x, .5).at(-1); if (F[i].x - F[i - 1].x > 1 || laps.some(p => p.strake === k && Math.abs(p.aft.x + (p.aft.turned ? -1 : 1) * p.aft.lap / 2 - x) < .4) || k === 'Y' && S.some(b => Math.abs(Math.abs(x - b.x) - STRAP.field) < .3)) continue;
      const [a, c] = room, z = (a + c) / 2, n = Math.min(k === 'X' ? 2 : 1, Math.floor((c - a - PITCH) / 2 / SPOT.up)); if (n < 1 || H.some(h => Math.abs(h.x - x) < h.w + .3 && h.z + h.h > a && h.z - h.h < c)) continue;
      for (let j = -n; j <= n; j++) for (const e of (j + n) % 2 ? [0] : [-1, 1]) { const u = x + e * SPOT.aside; if (k === 'X' || !S.some(b => Math.abs(Math.abs(u - b.x) - STRAP.half + .07) < PITCH)) head(u, z + j * SPOT.up); /* not into the row at the end of a strap */ }
    } }
    // Beside the fore doorway of D a row close to its after jamb, and over it the hollow curve.
    const D = ROWS.doors; for (const d of plan.gangways.doors) if (d.side === side && d.panes) {
      if (D.jambs.doors.some(q => d.id.endsWith(q))) for (let z = d.z + D.jambs.z[0]; z < d.z + D.jambs.z[1]; z += D.jambs.pitch) head(d.x - d.w / 2 - D.jambs.out, z, true); // before the fore jamb the frame has its own
      if (D.curve.doors.some(q => d.id.endsWith(q))) for (const [u, v] of D.curve.at) head(d.x + u, d.z + v, true);
    }
    for (const b of S) {
      const h = STRAP.half, off = STRAP.thick, crosses = (() => { let p = 0, q = STRAP.top.at(-1)[0]; const down = topY(b.x) - line(b.x); for (let n = 0; n < 20; n++) { const t = (p + q) / 2; if (inward(STRAP.top, t) > down) p = t; else q = t; } return p; })() /* where the cut meets the edge of the paint */, inner = [...[...STRAP.top, ...STRAP.foot, [crosses]].map(p => p[0]), ...CREASES], X = [...new Set([...inner.flatMap(d => [b.x - h + d, b.x + h - d]), ...[...xs, ...bends('Y', side, b.x - h, b.x + h)].filter(x => Math.abs(x - b.x) < h - .003)])].sort((p, q) => p - q).filter((x, i, L) => !i || x - L[i - 1] > .003), O = X.map(x => outline(b, clamp(x, b.x - h, b.x + h)));
      // Its face, bent as the plate under it is, and white above the edge of the paint.
      const cuts = [x => footY(x) + SEAM, x => footY(x) + SEAM + .3, x => mix(footY(x) + SEAM + .3, line(x), .5), line], Z = X.map((x, i) => [O[i][0], ...cuts.map(f => { const z = clamp(f(x), ...O[i]); return O[i][1] - z < .008 ? O[i][1] : z; }), O[i][1]]); // no splinter of white along its upper edge
      for (let i = 1; i < X.length; i++) for (let j = 1; j < Z[i].length; j++) { if (Z[i][j] - Z[i][j - 1] < 1e-4 && Z[i - 1][j] - Z[i - 1][j - 1] < 1e-4) continue; g.mat(j === Z[i].length - 1 ? 'white' : 'black'); strip([[X[i - 1], Z[i - 1][j - 1], off], [X[i], Z[i][j - 1], off]], [[X[i - 1], Z[i - 1][j], off], [X[i], Z[i][j], off]]); }
      // Its thickness, all round.
      const edge = (P, Q, way, turn) => { const n = (x, z) => edgeWay(x, z, way), m = paint((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2 - .001); g.mat(m === 'white' ? m : 'hullGap') /* as dark as the edge of every plate: plates.mjs */; const A = [[...P, 0], [...Q, 0]], B = [[...P, off], [...Q, off]]; strip(...(turn ? [B, A] : [A, B]), {normal: n}); };
      for (let i = 1; i < X.length; i++) for (const t of [0, 1]) { const P = [X[i - 1], O[i - 1][t]], Q = [X[i], O[i][t]], r = (Q[1] - P[1]) / (Q[0] - P[0]); edge(P, Q, t ? [-r, 1] : [r, -1], !!t); }
      for (const e of [-1, 1]) { const i = e < 0 ? 0 : X.length - 1; edge([X[i], O[i][0]], [X[i], O[i][1]], [e, 0], e < 0); }
    }
  }));
  s.part({id: 'hull/white-plates', name: 'Laps, butts and rivets of the white plating', parent: 'hull', material: 'white', evidence: 'st0391 and st0406, Titanic; H1502, Olympic; The Shipbuilder 1911, Fig. 14', status: 'photograph', region: 'out-hull', note: 'Each row, lap and butt, and where it is inferred: runs/shell-band.json, white.'}, () => both(s, (g, side) => whiteSide(g, side, {colour: line, xs})));
  domes(s, {from, to: s.idx.length});
}
