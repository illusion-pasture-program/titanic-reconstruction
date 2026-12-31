// The capitals of the hall columns, piece by piece, in millimetres, for a shaft
// 156 across at its head. z is 0 at the top and goes down. Two orders:
//   c-...  Corinthian, halls under the domes: Rau, boat deck, LoC master 8468
//   i-...  Ionic, halls below: Rau, A deck, LoC master 13235, and H1576
//   q-...  what the Ionic of the square pier on D has of its own (Fig. 77)
// How each size was found: crew/props/column-capital.md. They are carved apart,
// for they stand in the same place and would darken each other. After a change:
//   node fresh/ship/props/_carve.mjs make capital-corinthian
//   node fresh/ship/props/_carve.mjs make capital-ionic
//   node fresh/ship/props/_carve.mjs make capital-square
import {Relief, curve, steps, line, leaf, nicked, fine, thin, grid, even, clamp, mix, smooth, gouged, ribbed} from './_carve.mjs';

export const forms = ['full', 'near', 'far'];
const D = Math.PI / 180, TAU = Math.PI * 2, FACES = [0, 90, 180, 270], CORNERS = [45, 135, 225, 315], BETWEEN = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5], PX = .57;
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const pick = (f, full, near, far) => f === 'near' ? near : f === 'far' ? far : full;

// Turns a piece so that it looks along `out`: u is run the other way if needed.
function facing(k, out) {
  const e = .01, n = cross(sub(k.base(.5 + e, .5), k.base(.5 - e, .5)), sub(k.base(.5, .5 + e), k.base(.5, .5 - e)));
  if (dot(n, typeof out === 'function' ? out(k.base(.5, .5)) : out) >= 0) return k;
  const {base, relief, low} = k; return {...k, base: (u, v) => base(1 - u, v), relief: relief && ((u, v) => relief(1 - u, v)), low: low && (f => { const m = low(f); return m && {uv: m.uv.map(([a, b]) => [1 - a, b]), tri: m.tri.map((_, i) => m.tri[i - i % 3 + [0, 2, 1][i % 3]])}; })};
}
// The same piece on the other side of its middle plane.
const twin = (k, name) => ({...k, name, base: (u, v) => { const [x, y, z] = k.base(1 - u, v); return [x, -y, z]; }, relief: k.relief && ((u, v) => k.relief(1 - u, v)), low: k.low && (f => { const m = k.low(f); return m && {uv: m.uv.map(([a, b]) => [1 - a, b]), tri: m.tri.map((_, i) => m.tri[i - i % 3 + [0, 2, 1][i % 3]])}; })});
// A piece whose far form is a plain grid at chosen places: thinned to so few
// triangles, leaves lost their heads and the flower sank behind the slab.
const placed = (k, us, vs) => { let t; const [w, h] = k.size, m = k.step; return {...k, low: f => f === 'far' ? grid(us, vs) : (t ??= thin(fine(k, Math.round(w / m) + 1, Math.round(h / m) + 1), k.faces))[f]}; };

// === scrolls ======================================================================
// A band that rises along `arm` and winds into an eye. Its outer edge is a line
// in a plane, its inner edge is the outer edge one round further in, so that the
// rounds close up as in the carved one.
//   c, R, eye  middle, outer radius, radius of the eye;  from  angle where the arm meets it
//   turn       +1 counter-clockwise, rounds: how many;  band0  breadth at the root
function scroll({arm, c, R, eye, from, turn, rounds, band0, wane = 1.15}) {
  const all = rounds * TAU, r = a => a >= all ? eye : mix(R, eye, clamp(a / all) ** wane), on = (a, q) => { const t = from * D + turn * a; return [c[0] + q * Math.cos(t), c[1] + q * Math.sin(t)]; };
  const meet = on(0, R), tang = [-Math.sin(from * D) * turn, Math.cos(from * D) * turn], A = curve([...arm, meet.map((v, i) => v - tang[i] * R * .22), meet]), long = A.long, wind = []; let s = 0, last = meet;
  for (let i = 0; i <= 240; i++) { const a = all * i / 240, p = on(a, r(a)); s += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; wind.push([s, a]); }
  const angle = line(wind), L = long + s, first = long + wind.find(w => w[1] >= TAU * .97)?.[0];
  const outer = s => s <= long ? A.at(s) : (a => on(a, r(a)))(angle(s - long));
  const inner = s => {
    if (s > long) { const a = angle(s - long); return on(a, mix(r(a + TAU) - 1.3 * smooth(a, 0, .3), eye * .4, smooth(a + TAU, all - 1.2, all + .5))); }   // a little under the next round, and at last under the eye
    const p = A.at(s), e = 1, a = A.at(Math.max(0, s - e)), b = A.at(Math.min(long, s + e)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = mix(band0, R - r(TAU), smooth(s, 0, long)), n = [-(b[1] - a[1]) / l * turn, (b[0] - a[0]) / l * turn];
    return [p[0] + n[0] * w, p[1] + n[1] * w];
  };
  // Places along the band for a low form: so many on the arm, then at even
  // angles so many to the end of the outer edge, and so many on to the eye.
  const at = line(wind.map(([s, a]) => [a, s])), rows = ([n0, n1, n2]) => [...Array.from({length: n0}, (_, i) => long * i / n0), ...Array.from({length: n1}, (_, i) => long + at(TAU * .97 * i / n1)), first, ...Array.from({length: n2}, (_, i) => long + at(mix(TAU * .97, all, (i + 1) / n2)))];
  return {L, long, first, outer, inner, c, eye, rows};
}
// Its pieces: side `s`, outer edge `e`, inner edge of the arm `n`, eye `o`.
// place(x, z, side) puts a point of the plane where it belongs, side -1..1.
// cut: for each form its rows (see scroll), the lines across the side and across
// the edge. Side and edge share their rows, so the outline is round and closed.
function scrollPieces(name, S, place, out, {turns, both, rim = 2.2, hollow = 3, cut, deep, bead}) {
  const net = (f, us, end) => us && grid(us, S.rows(cut[f][0]).filter(s => s <= end + 1e-6).map(s => clamp(s / end)));
  const sideBase = (u, v) => { const s = v * S.L, a = S.outer(s), b = S.inner(s); return place(mix(a[0], b[0], u), mix(a[1], b[1], u), 1); };
  // Across the band: a round rim outside, a hollow, a small fillet inside, and
  // the cut between this round and the next.
  const across = (q, s) => { const w = Math.hypot(...sub(S.outer(s), S.inner(s))), k = Math.min(1, w / 9), rise = 2.2 * smooth(s, S.long, S.L); return rise + k * (rim * Math.sqrt(Math.max(0, 1 - ((q - .13) / .13) ** 2)) - hollow * Math.sin(Math.PI * clamp((q - .24) / .60)) ** .8 * (q > .24 && q < .84 ? 1 : 0) + .5 * smooth(q, .82, .88) * (1 - smooth(q, .92, .98)) - 2.6 * smooth(q, .93, 1) * smooth(s, S.long * .8, S.long)) - .9 * smooth(-q, -.05, 0); };
  const side = facing({name: `${name}-s`, size: [15, S.L], px: PX, turns, low: f => net(f, cut[f][1], S.L), base: sideBase, relief: (u, v) => across(u, v * S.L)}, out);
  if (side.base(0, .5) + '' !== sideBase(0, .5) + '') side.relief = (u, v) => across(1 - u, v * S.L);
  const strip = (id, f, a, b, dir) => facing({name: `${name}-${id}`, size: [deep, b - a], px: PX + .1, turns, low: f => id === 'n' ? f === 'far' ? undefined : grid([0, 1], even(pick(f, 2, 8))) : net(f, cut[f][2], b), base: (u, v) => { const [x, z] = f(mix(a, b, v)); return place(x, z, u * 2 - 1); },
    relief: (u, v) => { const q = Math.abs(u * 2 - 1), s = mix(a, b, v); if (id === 'n') return -1.2 * (1 - q * q); return (both ? -2.6 * smooth(-q, -.30, -.04) : 0) + 1.1 * Math.sqrt(Math.max(0, 1 - .98 * ((q - .62) / .38) ** 2)) + (bead && both ? 1.9 * Math.max(0, 1 - ((q * deep / 2) ** 2 + ((s % 11) - 5.5) ** 2) / 7) : 0); }}, dir);
  const mid = S.first * .62, i0 = S.inner(S.long * .5), o0 = S.outer(S.long * .5), at = (p, q) => { const a = place(...p, 0), b = place(...q, 0); return sub(a, b); };
  const eye = facing({name: `${name}-o`, size: [S.eye * 2.6, S.eye * 2.6], px: PX, turns, base: (u, v) => {
    const x = u * 2 - 1, y = v * 2 - 1, m = Math.max(Math.abs(x), Math.abs(y)) || 1e-6, d = Math.hypot(x, y) || 1e-6, k = m / d, a = x * k, b = y * k, r = Math.min(1, Math.hypot(a, b)), h = 4.4 * Math.sqrt(Math.max(0, 1 - .96 * r * r)) + 1.2, p = place(S.c[0] + a * S.eye * 1.1, S.c[1] + b * S.eye * 1.1, 1); return p.map((v, i) => v + eyeOut[i] * h); },
    low: f => f === 'far' && !cut.far[2] ? undefined : grid(even(pick(f, 2, 4, 1)), even(pick(f, 2, 4, 1)))}, out);
  const all = [side, eye, strip('e', S.outer, 0, S.first, (() => { const q = S.outer(mid); return at(q, S.inner(mid)); })())];
  all.push(strip('n', S.inner, 0, S.long * 1.02, at(i0, o0)));
  return all;
}
let eyeOut = [0, 1, 0];

// === slab with hollow sides =========================================================
// d: middle of the cut corner from the axis, cut: its breadth, mid: middle of a side.
function slab(name, {d, cut, mid, section, grid: counts}) {
  const X = (d + cut / 2) / Math.SQRT2, Y = (d - cut / 2) / Math.SQRT2, h = X - mid, Rc = (Y * Y + h * h) / (2 * h), X0 = mid + Rc;
  const s = [0]; for (let i = 1; i < section.length; i++) s.push(s[i - 1] + Math.hypot(section[i][0] - section[i - 1][0], section[i][1] - section[i - 1][1]));
  const L = s.at(-1), E = line(section.map((p, i) => [s[i], p[0]])), Z = line(section.map((p, i) => [s[i], p[1]]));
  // Where the side, set back by e, meets the cut corner, set back as much.
  const end = e => { const r = Rc + e, k = (d - e) * Math.SQRT2; let a = 0, b = Math.PI / 2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, x = X0 - r * Math.cos(m), y = r * Math.sin(m); if (x + y < k) a = m; else b = m; } return a; };
  // One strip for each face of the section, so that its edges stay sharp.
  const strips = (us, f) => { const keep = section.map((_, i) => i).filter(i => f !== 'far' || !section[i][2]), n = us.length, uv = [], tri = []; for (let i = 1; i < keep.length; i++) { const o = uv.length; for (const v of [s[keep[i - 1]] / L + 1e-4, s[keep[i]] / L - 1e-4]) for (const u of us) uv.push([u, v]); for (let j = 0; j < n - 1; j++) tri.push(o + j, o + j + 1, o + n + j + 1, o + j, o + n + j + 1, o + n + j); } return {uv, tri}; };
  const side = facing({name: `${name}-side`, size: [2 * Y * 1.05, L], px: .7, turns: FACES, base: (u, v) => { const e = E(v * L), a = end(e) * (u * 2 - 1), r = Rc + e; return [X0 - r * Math.cos(a), r * Math.sin(a), Z(v * L)]; }, low: f => strips(even(pick(f, ...counts)), f)}, [1, 0, 0]);
  const corner = facing({name: `${name}-cut`, size: [cut, L], px: .7, turns: CORNERS, base: (u, v) => { const e = E(v * L), a = end(e), r = Rc + e, x = X0 - r * Math.cos(a), y = r * Math.sin(a), w = Math.max(.2, (x - y) / Math.SQRT2); return [(x + y) / Math.SQRT2, (u * 2 - 1) * w, Z(v * L)]; }, low: f => strips([0, 1], f)}, [1, 0, 0]);
  return [side, corner];
}
// A small roll under the slab at the corner, on the scroll.
// `wide`: half its breadth along the diagonal. Closed at both ends.
const cushion = (name, x, z, r, half, wide = r) => facing({name, size: [half * 2, r * 5], px: .6, turns: CORNERS, base: (u, v) => { const q = u * 2 - 1, k = Math.sqrt(Math.max(.0004, 1 - q ** 6)), a = mix(180, -180, v) * D; return [x + wide * k * Math.cos(a), q * half, z + r * k * Math.sin(a)]; }, low: f => f === 'far' && name === 'c-roll' ? undefined : grid(pick(f, [0, .12, .88, 1], [0, .06, .2, .8, .94, 1], [0, .1, .9, 1]), even(pick(f, 4, 8, 3)))}, [1, 0, 0]);

// === leaves ======================================================================
// Drawn at twice their size, for the tools are tuned to leaves of that size.
function acanthus(name, {outer, back, heart, wide, round, turns, faces, from, lobes, half, stem = 3.4, first = 0, seenFrom = 0, droop = 0}) {
  const H = 236, two = l => l.map(([r, h]) => [r * 2, h * 2]), S = leaf({outer: two(outer), back: two(back), heart: two([heart])[0], from: from * 2, wide, round,
    curl: q => { const a = Math.abs(q); return .74 + .26 * smooth(a, 0, .32) - .40 * smooth(a, .62, 1.04) ** 1.2; }, hang: q => .9 + .1 * smooth(.16 - Math.abs(q), 0, .16) - .5 * smooth(Math.abs(q), .5, 1)});
  const {tip, long} = S, most = Math.max(...Array.from({length: 60}, (_, i) => wide(long * i / 59))), R = new Relief([-most - 5, 0, most + 5, long], .25), o = {crown: 1.7, cut: 2.6, reach: 1.7};
  // Lobes along both edges, each with cuts of unequal width; the lowest in front.
  const ends = Array.from({length: lobes}, (_, i) => mix(tip * .74, Math.max(tip * .2, first), i / (lobes - 1)));
  ends.forEach((e, i) => {
    const x = wide(e) * .985, gap = (ends[0] - ends.at(-1)) / (lobes - 1), at = (up, k = 1) => [[-x * .22, e - gap * 3.1 + up * .4], [-x * .40, e - gap * 2 + up * .7], [-x * .62, e - gap * .95 + up], [-x * .82, e - gap * .28 + up], [-x * k, e + gap * .06 + up * .5]];
    R.pair(at(0), t => mix(2, gap * .5, smooth(t, 0, .66)) * (1 - .3 * smooth(t, .8, 1)), {...o, high: t => 1.4 + i * .22 + 2.0 * smooth(t, .5, 1), crown: 2.4, cut: 3.2, part: .5, sharp: .75});
    for (const s of [-1, 1]) for (const [up, w, d] of [[2.8, 1.3, 1.3], [.2, 1.7, 1.7], [-2.5, 1.1, 1.1]]) R.groove(at(up * gap / 13, .94).slice(1).map(([a, b]) => [s * a, b]), t => mix(.5, w, smooth(t, 0, .6)) * (1 - .5 * smooth(t, .8, 1)), t => d * smooth(t, 0, .3) * (1 - smooth(t, .86, 1)));
  });
  // The drill's holes where two lobes part.
  ends.slice(0, -1).forEach((e, i) => { for (const s of [-1, 1]) R.boss(s * wide(e) * .80, (e + ends[i + 1]) / 2 + 2.4, 1.6, -3, {level: () => 0, cut: 0}); });
  // Tall leaflets that spring from the foot beside the rib.
  const lens = (a, b) => t => mix(a, b, smooth(t, 0, .52)) * (1 - .5 * smooth(t, .55, 1)), down = (a, b) => t => mix(a, b, smooth(t, .62, 1));
  R.pair([[-7, seenFrom], [-most * .30, tip * .26 + seenFrom * .7], [-most * .46, tip * .50 + seenFrom * .4]], lens(3, 6.4), {...o, high: down(4.0, 2.3), n: 3, deep: .9, sharp: .6});
  R.pair([[-stem, seenFrom], [-most * .16, tip * .32 + seenFrom * .6], [-most * .20, tip * .66 + seenFrom * .2]], lens(2.8, 6), {...o, high: down(4.6, 2.2), n: 3, deep: 1, sharp: .6});
  R.finger([[0, -2], [0, tip * .3], [0, tip * .7]], t => 2.0 + 1.4 * smooth(t, .3, 0) + 2 * smooth(t, .55, .95), {...o, high: 4.8, crown: 1.6, n: 2, deep: .8});
  R.each((x, y, h) => { const k = smooth(y, tip * .62, tip * .74); return k ? mix(h, 1.0 * gouged(x / (half * 1.1), 7) + 1.4 * Math.exp(-((x / 3) ** 2)), k * .8) : undefined; }, [-half * 1.1, tip * .6, half * 1.1, tip]);
  // The head, as on 8468: below, at the tip, a row of four small knuckles; over
  // it two large ones with a cleft between them, that die out behind.
  const step = tip + 15;
  R.each((x, y, h) => {
    const k = smooth(y, tip - 7, tip + 1); if (!k) return; const w = half * mix(1, .82, smooth(y, tip + 20, long - 6)), q = Math.abs(x) / w, ball = t => Math.sqrt(Math.max(0, 1 - .97 * t * t));
    const small = 7 * ball(clamp(((q * 2) % 1) * 2 - 1, -1, 1)) * ball(clamp((y - tip - 4) / 11, -1, 1)) - 2, back = smooth(y, step + 26, long - 10), large = mix(8.5 * ball(clamp((q - .50) / .50, -1, 1)) * ball(clamp((y - step - 15) / 17, -1, y > step + 15 ? .25 : 1)) - 2, 1.5 - 1.6 * Math.exp(-((x / 3) ** 2)), back);
    return mix(h, y < step ? small : Math.max(large, y < step + 6 ? small : -9), k);
  }, [-most - 4, tip - 7, most + 4, long]);
  R.polish(.42);
  const mids = ends.slice(0, -1).map((e, i) => (e + ends[i + 1]) / 2 + 1), nick = nicked([ends[0] + 8, ...mids], .13, 4.6);
  const head = long - tip, rows = [seenFrom, ...(seenFrom ? [tip * .6] : []), tip * .84, tip + head * .12, tip + head * .5, long - 1].map(v => v / long);
  return placed({
    name, size: [most, long / 2], px: PX, turns, faces, step: .6,
    base: (u, v) => { const [r, y, h] = S.at(nick(u * 2 - 1, v * long), v * long); 
      // Where the leaf leans out its two edges hang down.
      const a = Math.abs(u * 2 - 1); return [r / 2, y / 2, h / 2 - H - droop * a * a * smooth(v * long, tip * .45, tip * .8) * (1 - .6 * smooth(v * long, long * .8, long))]; },
    relief: (u, v) => { const q = nick(u * 2 - 1, v * long); return .5 * R.at(q * wide(v * long), v * long) * smooth(1 - Math.abs(u * 2 - 1), 0, .05) * smooth(v * long, seenFrom - 4, seenFrom + 18); },
  }, [0, .5, 1], rows);
}

// === Corinthian =====================================================================
const cSlab = slab('c', {d: 204, cut: 37, mid: 114, grid: [8, 20, 4], section: [[1.5, 0], [0, -2.5], [0, -7], [1.4, -12, 1], [4, -16], [7, -17.2, 1], [7, -22, 1], [11, -23, 1], [13.4, -28, 1], [13.4, -44], [46, -44]]});
const lower = acanthus('c-low', {
  outer: [[80, 0], [83, 11], [85.5, 24], [87.5, 37], [91, 47.5], [95.6, 52], [100, 51], [103, 47.4], [104, 43.6]], back: [[106.4, 44.6], [108.4, 49], [108.4, 55], [105.6, 60.4], [100, 63.6], [94, 64], [88, 61]], heart: [100.6, 56],
  wide: steps([[0, 62], [24, 66], [60, 65], [90, 53], [118, 40], [150, 37], [210, 32]]), round: steps([[0, 158], [60, 164], [100, 118], [150, 130], [210, 110]]),
  turns: BETWEEN, faces: {full: 66, near: 204}, from: 38, lobes: 6, half: 37, droop: 3,
});
const upperFace = acanthus('c-face', {
  outer: [[83, 26], [85, 52], [87, 80], [91, 103], [98, 115], [106, 117.4], [112.4, 113], [115, 105.6]], back: [[118, 106.4], [121.6, 113], [122.4, 123], [119, 132.6], [111, 139], [101, 141], [92, 138.4]], heart: [109.6, 125],
  wide: steps([[0, 44], [50, 54], [120, 57], [170, 52], [196, 47], [240, 46], [310, 38]]), round: steps([[0, 150], [120, 150], [190, 130], [250, 170], [310, 120]]),
  turns: FACES, faces: {full: 114, near: 340}, from: 82, lobes: 7, half: 45, first: 52, seenFrom: 34, droop: 5,
});
const upperCorner = acanthus('c-corner', {
  outer: [[83, 26], [86, 52], [92, 78], [103, 100], [118, 114.6], [133, 118.6], [145, 115.4], [151.6, 108], [153.6, 99.4]], back: [[157, 100.4], [161.8, 108], [162.6, 120], [158, 131], [148, 138.4], [134, 140], [119, 135], [106, 126]], heart: [145, 126],
  wide: steps([[0, 44], [50, 54], [120, 58], [190, 58], [230, 52], [280, 48], [370, 40]]), round: steps([[0, 150], [120, 150], [220, 130], [290, 170], [370, 120]]),
  turns: CORNERS, faces: {full: 130, near: 388}, from: 108, lobes: 9, half: 47, first: 52, seenFrom: 34, droop: 11,
});
// The knob that hangs under the head at either edge of an upper leaf, plain in
// profile on 8468: a ball with a shallow turn cut in it, open towards the leaf.
const knob = (name, turns, [x, y, z], r) => {
  const out = [.45, .62, -.64], l = Math.hypot(...out), n = out.map(v => v / l), a = [n[1], -n[0], 0], q = Math.hypot(...a), t = a.map(v => v / q), b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
  return facing({name, size: [r * 3, r * 3], px: PX, turns, base: (u, v) => {
    const i = u * 2 - 1, j = v * 2 - 1, m = Math.max(Math.abs(i), Math.abs(j)), d = Math.hypot(i, j) || 1e-6, g = m * 118 * D, c = Math.sin(g) * i / d, e = Math.sin(g) * j / d, k = Math.cos(g);
    return [x, y, z].map((p, w) => p + r * (n[w] * k + t[w] * c + b[w] * e)); },
    relief: (u, v) => { const i = u * 2 - 1, j = v * 2 - 1, m = Math.max(Math.abs(i), Math.abs(j)), w = ((m * 3.2 - Math.atan2(j, i) / TAU) % 1 + 1) % 1 - .5; return -1.1 * Math.exp(-((w / .13) ** 2)) * smooth(m, .08, .2) * (1 - smooth(m, .55, .75)); },
    low: f => f === 'far' ? undefined : grid(even(pick(f, 2, 5)), even(pick(f, 3, 4)))}, n);
};
const knobs = [knob('c-knob', CORNERS, [123, 19, -130], 9.6), knob('c-knub', FACES, [107, 15.5, -132], 7.6)];
// The scrolls at a corner are two, each from its own stalk, that meet at the
// corner: seen from in front they part like a skirt below.
const cHalf = steps([[92, 37], [128, 21], [168, 14.5], [200, 13]]);
const corner = (() => { eyeOut = [0, 1, 0]; const S = scroll({arm: [[90, -138], [94, -110], [103, -84], [118, -62]], c: [165, -80], R: 36, eye: 6.4, from: 116, turn: -1, rounds: 2, band0: 9, wane: 1}); return scrollPieces('c-scroll', S, (x, z, q) => [x, q * cHalf(x), z], [0, 1, 0], {turns: CORNERS, both: true, bead: false, deep: 32, cut: {full: [[3, 16, 8], [0, .14, 1], [0, .5, 1]], near: [[8, 30, 16], [0, .13, .5, 1], [0, .34, .66, 1]], far: [[2, 9, 3], [0, 1], [0, 1]]}}); })();
// The small scrolls that meet below the flower.
const helixAt = z => steps([[-140, 96], [-100, 101], [-60, 112], [-44, 113]])(z);
const helix = (() => { eyeOut = [1, 0, 0]; const S = scroll({arm: [[38, -138], [41, -116], [47, -94]], c: [25.6, -71], R: 25.4, eye: 4.6, from: -2, turn: 1, rounds: 2, band0: 5.8, wane: 1}); return scrollPieces('c-helix', S, (y, z, q) => { const r = helixAt(z) - (1 - q) * 5, a = y / 106; return [r * Math.cos(a), r * Math.sin(a), z]; }, [1, 0, 0], {turns: FACES, both: false, rim: 1.1, hollow: 1.1, deep: 11, cut: {full: [[3, 14, 6], [0, 1], [0, 1]], near: [[7, 24, 14], [0, .13, 1], [0, 1]], far: [[1, 5, 2], [0, 1]]}}); })();
// The stalk between two upper leaves, with its sheath of leaves.
const stalk = (() => {
  const c = curve([[86, -196], [90, -170], [94, -146], [97.6, -128]]), L = c.long, rad = steps([[0, 4.6], [38, 5.4], [56, 7.6], [70, 9]]), R = new Relief([-16, 0, 16, L], .25);
  R.each((x, y) => .9 * ribbed(x / 16, 7) + 1.3 * smooth(y, L - 11, L - 8) * (1 - smooth(y, L - 5, L - 1)));
  R.pair([[-3, L * .30], [-7, L * .55], [-12.5, L * .86]], t => mix(1.4, 4, smooth(t, .1, .7)), {high: 2.4, crown: 1.2, n: 2, deep: .6, cut: 1}); R.finger([[0, L * .2], [0, L * .82]], t => mix(1.4, 3.6, t), {high: 3, crown: 1.2, n: 2, deep: .6, cut: 1}); R.polish(.3);
  return facing({name: 'c-stalk', size: [32, L], px: PX, turns: BETWEEN, faces: {full: 16, near: 60}, step: .8, base: (u, v) => { const [r, z] = c.at(v * L), a = (u * 2 - 1) * 105 * D, q = rad(v * L); return [r + q * Math.cos(a), q * Math.sin(a), z]; }, relief: (u, v) => R.at((u * 2 - 1) * 16, v * L)}, [1, 0, 0]);
})();
// The beaded stem that carries the flower, between the small scrolls (8468).
const bearer = (() => {
  const c = line([[-104, 101], [-70, 112], [-40, 119]]), w = line([[0, 3.2], [.6, 4.4], [1, 6.4]]);
  return facing({name: 'c-stem', size: [18, 66], px: PX, turns: FACES, base: (u, v) => { const a = (u - .5) * 170 * D, z = mix(-104, -40, v), r = w(v); return [c(z) + r * Math.cos(a), r * Math.sin(a), z]; },
    relief: (u, v) => { const x = (u - .5) * 18, b = ((v * 6) % 1 - .5) * 11, d = Math.hypot(x, b) / 3.6; return d < 1 ? 1.9 * Math.sqrt(1 - .97 * d * d) : -.9 * Math.exp(-(((d - 1.1) / .3) ** 2)); },
    low: f => f === 'far' ? undefined : grid(even(pick(f, 2, 4)), even(pick(f, 3, 11)))}, [1, 0, 0]);
})();
// The leaf that fills the crook between scroll and corner leaf.
const spray = (() => {
  const a = curve([[96, -128], [110, -112], [126, -102], [141, -99]]), b = curve([[99, -134], [114, -124], [129, -117], [142, -112]]);
  return facing({name: 'c-spray', size: [16, a.long], px: PX, turns: CORNERS, faces: {full: 12, near: 40}, step: .8, base: (u, v) => { const p = a.at(v * a.long), q = b.at(v * b.long), k = mix(u, .5, .9 * smooth(v, .72, 1)); const x = mix(p[0], q[0], k); return [x, cHalf(x) * .72, mix(p[1], q[1], k)]; }, relief: (u, v) => 2.2 * (1 - (u * 2 - 1) ** 2) + 1.1 * gouged(u * 2 - 1, 3) * smooth(v, 0, .2) * (1 - smooth(v, .85, 1))}, [0, 1, 0]);
})();
// A flower of six petals about a drilled button, on a dome.
const flower = (name, {x, z, r, petals = 6, high = 7}) => {
  const relief = (a, b) => { const d = Math.hypot(a, b) / r, t = Math.atan2(b, a), k = ((t / TAU * petals % 1) + 1) % 1 * 2 - 1; if (d < .27) return 4.4 * Math.sqrt(1 - .9 * (d / .27) ** 2) - 2.4 * smooth(-d, -.10, -.03); const edge = .80 + .20 * Math.sqrt(1 - k * k * .96), on = smooth(edge - d, 0, .05); return on * (2.6 * Math.sqrt(1 - .97 * k * k) + 1.8 * Math.sin(clamp((d - .27) / .73) * Math.PI * .8) - .9 * Math.exp(-((k / .16) ** 2))) - 1.6 * smooth(-d, -.36, -.28) * (d > .27 ? 1 : 0) - 1.5 * (1 - on); };
  return facing(placed({name, size: [r * 2, r * 2], px: PX, turns: FACES, faces: {full: 36, near: 160}, step: .7, base: (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, m = Math.max(Math.abs(a), Math.abs(b)) || 1e-6, d = Math.hypot(a, b) || 1e-6, k = m / d, p = a * k, q = b * k, c = p * p + q * q; return [x - high * c - 9 * smooth(c, .82, 1), p * r, z + q * r]; }, relief: (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, m = Math.max(Math.abs(a), Math.abs(b)) || 1e-6, d = Math.hypot(a, b) || 1e-6, k = m / d * r; return relief(a * k, b * k); }}, [.07, .5, .93], [.07, .5, .93]), [1, 0, 0]);
};
// The slabs are plain joinery: they take the store's oak and no drawing, and here
// only shade the carving under them.
const shade = l => l.map(k => ({...k, seen: false}));
export const corinthian = [...shade(cSlab), bearer, ...knobs, ...knobs.map(k => twin(k, k.name + 'b')), lower, upperFace, upperCorner, ...corner, ...corner.slice(0, 2).map(k => twin(k, k.name + 'b')), ...helix, ...helix.map(k => twin(k, k.name + 'b')), stalk, spray, twin(spray, 'c-sprayb'), flower('c-flower', {x: 122, z: -23, r: 22}), cushion('c-roll', 189, -47.5, 5, 15)];

// === Ionic ==========================================================================
// The slab is thin, and the scrolls rise close under it: 13235.
const iSection = [[1.5, 0], [0, -3], [0, -8], [2.4, -11.5, 1], [7, -13], [9, -14.5, 1], [9, -20.5], [34, -20.5]];
const iSlab = slab('i', {d: 172, cut: 35, mid: 99, grid: [8, 18, 4], section: iSection});
const qSlab = slab('q', {d: 217, cut: 35, mid: 134, grid: [6, 16, 3], section: iSection});
// Its channel runs in along the face to the large egg, so that the two sides of
// a face lie on the round of the neck where they meet.
const iHalf = steps([[60, 54], [90, 26], [124, 15], [160, 13.5]]);
const angle = (() => { eyeOut = [0, 1, 0]; const S = scroll({arm: [[60, -23], [76, -22.6], [92, -22.2]], c: [123, -62], R: 40, eye: 6.6, from: 104, turn: -1, rounds: 2.05, band0: 21, wane: 1}); return scrollPieces('i-scroll', S, (x, z, q) => [x, q * iHalf(x), z], [0, 1, 0], {turns: CORNERS, both: true, deep: 31, cut: {full: [[2, 20, 10], [0, .14, 1], [0, .5, 1]], near: [[4, 34, 16], [0, .13, .5, .86, 1], [0, .3, .5, .7, 1]], far: [[1, 10, 4], [0, 1], [0, 1]]}}); })();
// Egg and dart: across `t` in periods, up `v` 0 to 1.
const eggs = (t, v) => { const k = (t - Math.round(t)) * 2, a = Math.abs(k), y = (v - .56) / .50, d = Math.hypot(k / .56, y > 0 ? y : y / 1.08), e = Math.hypot(k / .84, y > 0 ? y / 1.3 : y / 1.22); if (d < 1) return 1.2 + 5.2 * Math.sqrt(1 - .97 * d * d); if (e < 1) return d < 1.14 ? -1.4 : 1.9 * Math.sqrt(Math.max(0, 1 - ((e - .86) / .14) ** 2)); const w = .13 + .10 * smooth(v, .2, .8); return 1 - a < w ? 2.4 * (1 - (1 - a) / w) + .2 : -1; };
const ovolo = v => { const a = v * Math.PI / 2; return [79 + 14 * Math.sin(a), -74 + 14 * (1 - Math.cos(a)) + 13 * v]; };
const softened = (f, box) => { const R = new Relief(box, .25, f); R.polish(.3); return R; };
const echinus = (() => { const n = 5, R = softened((x, y) => eggs(x / 27.4, y / 32), [-69, 0, 69, 32]); return facing({name: 'i-eggs', size: [138, 32], px: PX, turns: FACES, faces: {full: 180, near: 560, far: 12}, step: .8, base: (u, v) => { const [r, z] = ovolo(v), a = (u - .5) * 90 * D; return [r * Math.cos(a), r * Math.sin(a), z]; }, relief: (u, v) => R.at((u * 2 - 1) * 13.7 * n, v * 32)}, [1, 0, 0]); })();
const qEchinus = (() => { const R = softened((x, y) => eggs(x / 29, y / 32), [-112, 0, 112, 32]); return facing({name: 'q-eggs', size: [220, 32], px: .66, turns: FACES, faces: {full: 200, near: 600, far: 10}, step: .9, base: (u, v) => { const [r, z] = ovolo(v), x = r + 25; return [x, (u * 2 - 1) * x, z]; }, relief: (u, v) => R.at((u * 2 - 1) * 110, v * 32)}, [1, 0, 0]); })();
// The carved neck. Across from the middle of a face, up from the ring: a
// palmette of nine petals on two small scrolls, a stem that runs from it in a
// wave to the leaf that stands under the corner scroll.
function necking(half, wave) {
  const R = new Relief([-half - 2, -1, half + 2, 78], .25), o = {crown: 1.3, cut: 1, reach: 1.1};
  // The spray under the corner scroll, whole at each edge.
  for (const s of [-1, 1]) {
    const e = s * half;
    for (const k of [-1, 1]) { R.finger([[e + k * 2, 6], [e + k * 7, 24], [e + k * 13, 38], [e + k * 15.4, 47]], t => mix(1.5, 4.6, smooth(t, .1, .6)) * (1 - .4 * smooth(t, .7, 1)), {...o, high: t => 2 + 2 * t, n: 2, deep: .7, sharp: .7}); R.finger([[e + k * 3, 4], [e + k * 11, 12], [e + k * 17, 22]], t => mix(1.4, 3.8, smooth(t, .1, .6)), {...o, high: 3, n: 2, deep: .6}); }
    R.finger([[e, 4], [e, 28], [e, 56]], t => mix(2, 5, smooth(t, .1, .55)) * (1 - .45 * smooth(t, .65, 1)), {...o, high: t => 3 + 1.6 * t, n: 2, deep: .8, sharp: .6});
  }
  // The stem in its wave, with a leaf that turns off it.
  for (const s of [-1, 1]) {
    // Two strands side by side (13235).
    for (const [up, w] of [[2.4, 2.3], [-2.4, 1.9]]) R.finger(wave.map(([a, b]) => [s * a, b + up]), t => mix(w, 1.3, t), {...o, high: 2.8, foot: true});
    const [a, b] = wave[2]; R.finger([[s * a, b], [s * (a - 1), b + 9], [s * (a + 5), b + 17]], t => mix(1.4, 3.8, smooth(t, 0, .6)), {...o, high: 3, n: 2, deep: .6}); R.finger([[s * a, b - 1], [s * (a - 7), b - 8], [s * (a - 3), b - 13]], t => mix(1.2, 2.8, smooth(t, 0, .6)), {...o, high: 2.4});
  }
  // Petals from the outside in, the middle one last and on top.
  for (const i of [4, 3, 2, 1, 0]) for (const s of i ? [-1, 1] : [1]) { const a = s * i * 23.5 * D, l = [40, 38, 34, 29, 24][i], c = Math.sin(a), d = Math.cos(a), bend = s * i * .9; R.finger([[c * 5, 24 + d * 5], [c * l * .6 - bend * .4, 24 + d * l * .6], [c * l, 24 + d * l - i * .5]], t => mix(1.2, 4.5, smooth(t, .05, .75)), {...o, high: t => 2.0 + 2.6 * smooth(t, .2, .9), crown: 1.5, n: 1, deep: 1.1, cut: 1.4}); }
  R.boss(0, 23, 5.2, 5.4, {cut: 1.2});
  for (const s of [-1, 1]) R.volute(s * 11, 11.4, 8.6, {eye: 2.8, start: .74, from: s < 0 ? 0 : Math.PI, turn: s, rounds: 1.2, groove: 1.3, deep: 2.2, lift: 3.2, cut: 1.2, reach: 1.2});
  R.polish(.32); return R;
}
const HIGH = 77, FOOT = -165;
const neck = (() => { const R = necking(61.3, [[15, 6], [26, 11], [38, 21], [48, 17], [58, 7]]); return facing({name: 'i-neck', size: [122.6, HIGH], px: PX, turns: FACES, faces: {full: 270, near: 1040, far: 14}, step: .7, base: (u, v) => { const a = (u - .5) * 90 * D; return [78 * Math.cos(a), 78 * Math.sin(a), FOOT + v * HIGH]; }, relief: (u, v) => R.at((u * 2 - 1) * 61.3, v * HIGH)}, [1, 0, 0]); })();
const qNeck = (() => { const R = necking(103, [[16, 6], [36, 10], [56, 23], [76, 19], [94, 7]]); return facing({name: 'q-neck', size: [206, HIGH], px: .6, turns: FACES, faces: {full: 340, near: 1400, far: 12}, step: .9, base: (u, v) => [103, (u * 2 - 1) * 103, FOOT + v * HIGH], relief: (u, v) => R.at((u * 2 - 1) * 103, v * HIGH) * smooth(1 - Math.abs(u * 2 - 1), 0, .03)}, [1, 0, 0]); })();
// The large egg that hangs from the flower into the row of eggs.
const drop = (name, x) => facing({name, size: [42, 50], px: PX, turns: FACES, base: (u, v) => { const a = (u - .5) * 176 * D, b = mix(-86, 86, v) * D; return [x + 14 * Math.cos(b) * Math.cos(a), 14 * Math.cos(b) * Math.sin(a), -43 + 17 * Math.sin(b)]; }, relief: (u, v) => 1.2 * smooth(Math.cos((u - .5) * 176 * D * 3), .0, 1) * smooth(v, .55, .8), low: f => grid(even(pick(f, 4, 8, 2)), even(pick(f, 4, 7, 2)))}, [1, 0, 0]);
export const ionic = [...shade(iSlab), ...angle, ...angle.slice(0, 2).map(k => twin(k, k.name + 'b')), echinus, neck, flower('i-flower', {x: 107, z: -17, r: 15.5, petals: 5}), drop('i-drop', 90), cushion('i-roll', 156, -28, 8, 16, 11.5)];
export const square = [...shade(qSlab), qEchinus, qNeck];