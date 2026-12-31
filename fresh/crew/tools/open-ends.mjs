// Does what is DRAWN of a pipe, duct lead or cable stop in the open? networks.mjs holds the
// lists to account: every run has a source and an outlet. A drawing shows only a stretch of a
// run, and that stretch may stop short of the wall it should go through, or come out on the
// far side of it, while the list is quite in order. Asked here of the drawing itself, with
// the surfaces of the whole ship round it:
//
//   open   the end meets no other pipe and no surface, and can be seen from the space round it
//   step   the end is taken up only by a thinner pipe: a blunt disc stands in sight, and from
//          a little way off the pipe seems to stop there
//
// Called by networks.mjs. `list` as its drawn() gives it: {part, kind, pts, r, ends: [r, r],
// own: [chunk, from, to]}; `faces`: {chunks: [{pos, idx}], kinds: Map(name -> [{pos, idx}])}.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, go = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
import {hasRust, rustOpenEnds} from '../fast.mjs';

export const MEET = .02;   // so far beside another pipe an end still lies on it
export const TOUCH = .035; // so far before its end a surface still closes it: a flange, a coat of paint
export const BARE = .02;   // a blunt ring round a thinner pipe, from here on, is seen as an end
export const SEE = 1.5;    // free room in which a man could have his eye
const CELL = .75;

// Where the way from p along d first meets the triangle, in units of d, or -1.
function meet(p, d, T, o) {
  const ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2];
  const hx = d[1] * vz - d[2] * vy, hy = d[2] * vx - d[0] * vz, hz = d[0] * vy - d[1] * vx, m = ux * hx + uy * hy + uz * hz; if (Math.abs(m) < 1e-13) return -1;
  const sx = p[0] - T[o], sy = p[1] - T[o + 1], sz = p[2] - T[o + 2], a = (sx * hx + sy * hy + sz * hz) / m; if (a < 0 || a > 1) return -1;
  const wx = sy * uz - sz * uy, wy = sz * ux - sx * uz, wz = sx * uy - sy * ux, b = (d[0] * wx + d[1] * wy + d[2] * wz) / m; if (b < 0 || a + b > 1) return -1;
  return (vx * wx + vy * wy + vz * wz) / m;
}

// The triangles that come within `reach` of each of the places: one Float32Array for each.
function round(places, reach, {chunks, kinds}, placed) {
  const size = CELL, key = (i, j, k) => (i + 4000) * 67108864 + (j + 4000) * 8192 + k + 4000, at = v => Math.floor(v / size), cells = new Map(), out = places.map(() => []);
  places.forEach(({p}, n) => { for (let a = at(p[0] - reach); a <= at(p[0] + reach); a++) for (let b = at(p[1] - reach); b <= at(p[1] + reach); b++) for (let c = at(p[2] - reach); c <= at(p[2] + reach); c++) { const k = key(a, b, c); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(n); } });
  const lo = [0, 0, 0], hi = [0, 0, 0], stamp = new Int32Array(places.length).fill(-1); let turn = 0;
  const give = (n, t, own) => { const {p, skip} = places[n]; if (own) for (const s of skip) if (s[0] === own[0] && own[1] >= s[1] && own[1] < s[2]) return; for (let k = 0; k < 3; k++) if (p[k] + reach < lo[k] || p[k] - reach > hi[k]) return; out[n].push(...t); };
  const triangle = (t, own) => {
    for (let k = 0; k < 3; k++) { lo[k] = Math.min(t[k], t[k + 3], t[k + 6]); hi[k] = Math.max(t[k], t[k + 3], t[k + 6]); }
    const a0 = at(lo[0]), a1 = at(hi[0]), b0 = at(lo[1]), b1 = at(hi[1]), c0 = at(lo[2]), c1 = at(hi[2]);
    if ((a1 - a0 + 1) * (b1 - b0 + 1) * (c1 - c0 + 1) > 600) { for (let n = 0; n < places.length; n++) give(n, t, own); return; }
    turn++; for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (let c = c0; c <= c1; c++) { const l = cells.get(key(a, b, c)); if (l) for (const n of l) if (stamp[n] !== turn) { stamp[n] = turn; give(n, t, own); } }
  };
  const t = new Array(9);
  chunks.forEach(({pos, idx}, c) => { for (let i = 0; i < idx.length; i += 3) { for (let q = 0; q < 3; q++) { const v = idx[i + q] * 3; t[q * 3] = pos[v]; t[q * 3 + 1] = pos[v + 1]; t[q * 3 + 2] = pos[v + 2]; } triangle(t, [c, i]); } });
  // What is set down: only what stands near one of the places.
  for (const q of placed) {
    const list = kinds.get(q.kind); if (!list?.length) continue; const [sx, sy, sz] = q.scale, C = Math.cos(q.turn), S = Math.sin(q.turn), R = Math.max(sx, sy, sz) * (list.far ??= Math.max(...list.map(({pos}) => { let m = 0; for (let i = 0; i < pos.length; i += 3) m = Math.max(m, pos[i] ** 2 + pos[i + 1] ** 2 + pos[i + 2] ** 2); return Math.sqrt(m); })));
    if (!places.some(({p}) => Math.abs(p[0] - q.p[0]) < R + reach && Math.abs(p[1] - q.p[1]) < R + reach && Math.abs(p[2] - q.p[2]) < R + reach)) continue;
    for (const {pos, idx} of list) for (let i = 0; i < idx.length; i += 3) { for (let k = 0; k < 3; k++) { const v = idx[i + k] * 3, x = pos[v] * sx, y = pos[v + 1] * sy; t[k * 3] = q.p[0] + x * C - y * S; t[k * 3 + 1] = q.p[1] + x * S + y * C; t[k * 3 + 2] = q.p[2] + pos[v + 2] * sz; } triangle(t, null); }
  }
  return out;
}

// Ways out of an end, from 50 degrees below to 50 above. In the hollow over a ceiling or in a
// casing none of them is free for SEE.
const WAYS = [-50, -30, -10, 10, 30, 50].flatMap((up, i) => Array.from({length: 12}, (_, k) => { const a = (k + i % 2 / 2) * Math.PI / 6, u = up * Math.PI / 180; return [Math.cos(a) * Math.cos(u), Math.sin(a) * Math.cos(u), Math.sin(u)]; }));

// `asked(e)`: whether the piece is a pipe whose ends have to be joined. Anything drawn may
// take up an end of another.
export function openEnds(list, faces, placed, asked = () => true) {
  const size = 1, key = (a, b, c) => (a + 4000) * 67108864 + (b + 4000) * 8192 + c + 4000, at = v => Math.floor(v / size), cells = new Map(), pieces = list.filter(e => !e.kind);
  for (const e of pieces) e.pts.forEach((b, i) => { if (!i) return; const a = e.pts[i - 1], m = Math.max(...e.ends ?? [e.r], e.r) + MEET, s = [e, i, a, b]; for (let x = at(Math.min(a[0], b[0]) - m); x <= at(Math.max(a[0], b[0]) + m); x++) for (let y = at(Math.min(a[1], b[1]) - m); y <= at(Math.max(a[1], b[1]) + m); y++) for (let z = at(Math.min(a[2], b[2]) - m); z <= at(Math.max(a[2], b[2]) + m); z++) { const k = key(x, y, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); } });
  const places = [];
  for (const e of pieces) if (asked(e) && e.pts.length > 1) for (const k of [0, 1]) {
    const p = k ? e.pts.at(-1) : e.pts[0], r = e.ends?.[k] ?? e.r, d = unit(sub(p, k ? e.pts.at(-2) : e.pts[1])); let met = false, held = false; const mates = []; // the cap of the thinner pipe is no wall
    for (const [o, i, a, b] of cells.get(key(at(p[0]), at(p[1]), at(p[2]))) ?? []) {
      if (o === e) continue; const w = sub(b, a), l = dot(w, w) || 1, t = Math.max(0, Math.min(1, dot(sub(p, a), w) / l)), off = Math.hypot(...sub(p, go(a, w, t))), n = o.pts.length - 1, R = o.ends ? o.ends[0] + (o.ends[1] - o.ends[0]) * (i - 1 + t) / n : o.r;
      if (off > R + MEET) continue; met = true; mates.push(o.own); if (R > r - BARE) { held = true; break; }
    }
    if (!held) places.push({e, p, d, r, what: met ? 'step' : 'open', skip: met ? [e.own, ...mates].filter(Boolean) : [e.own].filter(Boolean)});
  }
  if (hasRust()) return rustOpenEnds(places, faces, placed);
  // A surface at the end, or one it has just gone through.
  const shut = (q, T) => {
    const back = q.r + .1, X = unit(cross(Math.abs(q.d[2]) > .9 ? [1, 0, 0] : [0, 0, 1], q.d)), Y = cross(q.d, X), hit = o => { const from = go(o, q.d, -back); for (let i = 0; i < T.length; i += 9) { const t = meet(from, q.d, T, i); if (t >= 0 && t <= back + TOUCH) return true; } return false; };
    if (hit(q.p)) return true; let n = 0; for (let i = 0; i < 6; i++) if (hit(go(go(q.p, X, .9 * q.r * Math.cos(i * Math.PI / 3)), Y, .9 * q.r * Math.sin(i * Math.PI / 3)))) n++; return n >= 3;
  };
  const near = round(places, .4, faces, placed), left = places.filter((q, i) => !shut(q, near[i]));
  const wide = round(left, SEE, faces, placed);
  return left.filter((q, i) => { const T = wide[i], from = go(q.p, q.d, .01); let free = 0; for (const d of WAYS) { let clear = true; for (let j = 0; j < T.length; j += 9) { const t = meet(from, d, T, j); if (t > .002 && t < SEE) { clear = false; break; } } if (clear && ++free > 2) return true; } return false; });
}
