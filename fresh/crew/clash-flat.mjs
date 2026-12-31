// Two checks of clash.mjs that look at faces and at ends.
//
//   flat    two faces so nearly in one plane that the card cannot tell which lies in
//           front: patches of either show, and change with every step of the camera
//   short   columns, capitals, posts, brackets and beams that end a little short of
//           what they carry, stand on or run into
//
// When are two faces too near? The page keeps depth as a 32 bit number that is finest
// far away, so the depth itself is no limit: at 5 m it tells .0005 mm apart, at 100 m
// .006 mm. The limits are the places of the points and the grid of the card. A place 250 m along the
// ship is rounded to .015 mm, and by the matrix once more: NEAR, .08 mm, is that with
// room to spare. And the card moves every corner to the nearest 1/256 of a pixel, which
// tips a face seen aslant: two faces drawn in different triangles need 1/256 of the
// width of a pixel between them. At 1080 lines and 62 degrees that is 4.4 millionths of
// the distance: nothing indoors, half a millimetre at 120 m. FAR takes 6 millionths.
export const FLAT = {
  near: .00008,   // metres between two faces that flicker wherever they are seen from
  far: 6e-6,      // and for each metre of distance, for what is seen from the sea
  most: .001,     // the widest gap looked at for that
  bit: .00002,    // least triangle, m2. It was .0004, and all carving fell through
  patch: .0015,   // least area of a pair in all
  wide: .05,      // the same for what is only seen from the sea
  cell: 6,        // metres of ship that make one place in the list
  look: .25,      // light that differs by less than this share is the same light
  turn: .17,      // two directions given to the page for one plane that are farther apart than this (10 degrees) mirror other things
};
export const SHORT = {
  join: .004,     // nearer than this is joined
  most: .3,       // farther than this carries nothing and was not meant to
  tall: 1.2,      // a thing this high and SLIM times as high as wide is a post, whatever its name
  slim: 5,
  long: 1,        // a beam is this long
};
// What by its name carries or is carried.
const UPRIGHT = /column|pillar|capital|pilaster|stanchion|\/col[A-Z]|bracket|console|baluster|newel|\bpost/i;
const LEVEL = /beam|girder|\brib|lintel|architrave/i;
const NOT = /rail|lamp|light|candel|torch|bed|chair|table|boat|davit|pipe|duct|cable|wire|glass|plant|flag/i;

const hyp = Math.hypot;
const area = (T, o) => hyp((T[o + 4] - T[o + 1]) * (T[o + 8] - T[o + 2]) - (T[o + 5] - T[o + 2]) * (T[o + 7] - T[o + 1]), (T[o + 5] - T[o + 2]) * (T[o + 6] - T[o]) - (T[o + 3] - T[o]) * (T[o + 8] - T[o + 2]), (T[o + 3] - T[o]) * (T[o + 7] - T[o + 1]) - (T[o + 4] - T[o + 1]) * (T[o + 6] - T[o])) / 2;
const boxOf = (T, o, e) => [Math.min(T[o], T[o + 3], T[o + 6]) - e, Math.min(T[o + 1], T[o + 4], T[o + 7]) - e, Math.min(T[o + 2], T[o + 5], T[o + 8]) - e, Math.max(T[o], T[o + 3], T[o + 6]) + e, Math.max(T[o + 1], T[o + 4], T[o + 7]) + e, Math.max(T[o + 2], T[o + 5], T[o + 8]) + e];
// The farthest corner of triangle b from the plane of a, which has the normal n.
const apart = (T, a, b, n) => { let far = 0; for (let q = 0; q < 9; q += 3) far = Math.max(far, Math.abs((T[b + q] - T[a]) * n[0] + (T[b + q + 1] - T[a + 1]) * n[1] + (T[b + q + 2] - T[a + 2]) * n[2])); return far; };

// The light baked at a place of a triangle: by day, and of the lamps.
function lightAt(mesh, light, from, T, o, p) {
  if (!light?.length || from < 0) return null; const w = [0, 1, 2].map(k => { const a = o + (k + 1) % 3 * 3, b = o + (k + 2) % 3 * 3, u = [T[a] - p[0], T[a + 1] - p[1], T[a + 2] - p[2]], v = [T[b] - p[0], T[b + 1] - p[1], T[b + 2] - p[2]]; return hyp(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); }), s = w[0] + w[1] + w[2] || 1;
  const of = k => w.reduce((q, x, i) => { const v = mesh.i[from + i] * 8 + k; return q + x / s * (light[v] + light[v + 1] + light[v + 2]) / 3 * 2 ** (light[v + 3] - 136); }, 0); return [of(0), of(4)];
}
// The way the page takes this place of a triangle to face, as seen from the side of `n`: the direction given
// with its corners, turned over where the triangle is wound the other way (`front` in scene.wgsl). A strip
// that folds over itself keeps its directions and turns its winding, so one of its two layers is lit from
// below and the other from above. That was the bright sliver in the floor of the boat deck entrance.
function facesAt(mesh, from, T, o, p, n) {
  const w = [0, 1, 2].map(k => { const a = o + (k + 1) % 3 * 3, b = o + (k + 2) % 3 * 3, u = [T[a] - p[0], T[a + 1] - p[1], T[a + 2] - p[2]], v = [T[b] - p[0], T[b + 1] - p[1], T[b + 2] - p[2]]; return hyp(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); });
  const d = [0, 1, 2].map(k => w.reduce((q, x, i) => q + x * mesh.n[mesh.i[from + i] * 32 + 12 + k], 0)), l = hyp(...d) || 1;
  const u = [T[o + 3] - T[o], T[o + 4] - T[o + 1], T[o + 5] - T[o + 2]], v = [T[o + 6] - T[o], T[o + 7] - T[o + 1], T[o + 8] - T[o + 2]], s = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0 ? -1 : 1; return d.map(x => x / l * s);
}
const turned = (a, b) => hyp(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > FLAT.turn;
// Would one notice which of the two is drawn? Asked as by day and as by night.
const unlike = (a, b) => !!a && !!b && [[1, 1], [.004, 1]].some(([d, l]) => { const x = a[0] * d + a[1] * l, y = b[0] * d + b[1] * l, m = Math.max(x, y); return m > .002 && Math.abs(x - y) > FLAT.look * m; });
// The same three corners, wound either way: the card gives both the same depth at every pixel,
// and the one drawn last shows, always. So a sheet drawn for both its sides (`both` in core.mjs)
// keeps still. Tried on the card (24 December): of 45,000 pixels none showed the first of the two;
// with other triangles in the plane 17,600 did and 22,800 did not; .05 mm apart, all did.
const twins = (T, a, b) => { let n = 0; for (let i = 0; i < 9; i += 3) for (let j = 0; j < 9; j += 3) if (T[a + i] === T[b + j] && T[a + i + 1] === T[b + j + 1] && T[a + i + 2] === T[b + j + 2]) { n++; break; } return n === 3; };
const words =(w, v) => `${v < .01 ? (v * 1e4).toFixed(0) + ' cm²' : v.toFixed(2) + ' m²'} in one plane${w.gap > FLAT.near ? `, ${(w.gap * 1000).toFixed(1)} mm apart` : ''}${w.other ? '' : ', of one material'}${!w.other && w.lit ? ' in different light' : !w.other && !w.lit ? ' and light' : ''}${w.back > w.area / 2 ? ', back to back' : ''}`;

export function flats(R, say, {opens, overlap, shape, about}) {
  const {T, N, F, U, M, L, units, tree} = R, pairs = new Map(), full = units.length, mesh = u => R.models[u.m].ship, light = u => R.models[u.m].light;
  const mine = u => [0, 1, 2].every(k => u.lo[k] < R.core[k + 3] && u.hi[k] >= R.core[k]), out = u => /^out/.test(u.part.region);
  for (const A of units) {
    if (!mine(A)) continue; const wide = !A.kind && out(A) ? FLAT.most : FLAT.near;
    for (let t = A.from; t < A.to; t++) {
      const o = t * 9; if (F[t] & 6 || area(T, o) < FLAT.bit) continue; const n = [N[t * 3], N[t * 3 + 1], N[t * 3 + 2]];
      tree.near(...boxOf(T, o, wide), c => {
        if (c <= t || F[c] & 6) return; const B = units[U[c]]; if (A.kind && A.spot === B.spot && A.m === B.m) return; // those of one thing: below
        const e = n[0] * N[c * 3] + n[1] * N[c * 3 + 1] + n[2] * N[c * 3 + 2]; if (Math.abs(e) < .9999) return;
        const gap = apart(T, o, c * 9, n); if (gap > wide || gap > FLAT.near && e < 0 || area(T, c * 9) < FLAT.bit) return;
        if (twins(T, o, c * 9)) return; const v = overlap(T, o, T, c * 9, n); if (!v || v.area < FLAT.bit / 4) return;
        // Each stretch of CELL by itself: a cornice round a whole room is not one place.
        if (!R.mine(v.at)) return; const k = v.at.map(x => Math.floor(x / FLAT.cell)).join() + '|' + (Math.min(A.i, B.i) * full + Math.max(A.i, B.i)); let w = pairs.get(k); if (!w) pairs.set(k, w = {A, B, area: 0, differs: 0, big: 0, back: 0, gap: 0, other: false, lit: false, open: new Map()});
        // In the open on either side? Asked once for each .1 m: most pairs are many small triangles.
        const q = v.at.map(x => Math.round(x * 10)).join() + Math.round(n[0] * 3) + Math.round(n[1] * 3) + Math.round(n[2] * 3); let side = w.open.get(q);
        if (side === undefined) { const m = n.map(x => -x); side = opens(v.at, n) ? 1 : (e < 0 || !A.kind && !B.kind) && opens(v.at, m) ? -1 : 0; w.open.set(q, side); }
        if (!side) return;
        const other = M[t] !== M[c], lit = !other && !A.kind && !B.kind && (turned(facesAt(mesh(A), L[t], T, o, v.at, n), facesAt(mesh(B), L[c], T, c * 9, v.at, n)) || unlike(lightAt(mesh(A), light(A), L[t], T, o, v.at), lightAt(mesh(B), light(B), L[c], T, c * 9, v.at)));
        w.area += v.area; if (e < 0) w.back += v.area; w.gap = Math.max(w.gap, gap); if (other || lit) w.differs += v.area; w.other ||= other; w.lit ||= lit;
        const s = v.area * (other || lit ? 100 : 1); if (s > w.big) { w.big = s; w.at = v.at; w.n = n.map(x => x * side); }
      });
    }
  }
  for (const w of pairs.values()) {
    if (!w.at || w.area < FLAT.patch) continue; const near = w.gap <= FLAT.near;
    const eye = near && (R.sight(w.at, null, w.n, 4, .002) || R.sight(w.at, null, w.n.map(v => -v), 4, .002)), sea = !eye && w.area > FLAT.wide && (out(w.A) || out(w.B)) && fromSea(R, w);
    if (eye || sea) say('flat', w.differs > (eye ? FLAT.patch : FLAT.wide) ? 2 : 1, w.at, about(w.A), about(w.B), words(w, w.differs || w.area) + (sea ? ', seen from the sea' : ''), {size: w.differs || w.area, n: w.n.map(v => +v.toFixed(2)), same: !w.other, lit: w.lit, facing: w.back > w.area / 2 ? -1 : 1, cause: w.A === w.B ? 'folded on itself' : w.A.part === w.B.part ? 'one part twice' : 'two parts'});
  }
  // Within a thing that is set down: once for the kind, at the first of them that is seen.
  const kinds = new Map(); for (const u of units) if (u.kind && mine(u)) { const k = u.m + '|' + u.kind; (kinds.get(k) ?? kinds.set(k, []).get(k)).push(u); }
  for (const list of kinds.values()) {
    const m = R.models[list[0].m], K = shape(m, list[0].kind), spots = [...new Map(list.map(u => [u.spot, u])).values()];
    for (const w of K.flats ??= inside(K, m, overlap)) { const w0 = spots.find(u => { const c = Math.cos(u.pose[3]), s = Math.sin(u.pose[3]), [x, y, z] = w.at.map((v, i) => v * u.size[i]); w.p = [u.pose[0] + x * c - y * s, u.pose[1] + x * s + y * c, u.pose[2] + z]; w.d = [w.n[0] * c - w.n[1] * s, w.n[0] * s + w.n[1] * c, w.n[2]]; return R.mine(w.p) && R.sight(w.p, null, w.d, 4, .002); });
      if (w0) say('flat', w.differs > FLAT.patch / 3 ? 2 : 1, w.p, about(w0), 'itself', words(w, w.differs || w.area) + (spots.length > 1 ? `, in each of ${spots.length} here` : ''), {size: w.differs || w.area, n: w.d.map(v => +v.toFixed(2)), same: !w.other, lit: false, facing: 1, cause: 'thing', times: spots.length}); }
  }
}
function inside(K, m, overlap) {
  const {T, tree} = K, by = new Map(), N = new Float32Array(K.n * 3);
  for (let t = 0; t < K.n; t++) { const o = t * 9, u = [T[o + 3] - T[o], T[o + 4] - T[o + 1], T[o + 5] - T[o + 2]], v = [T[o + 6] - T[o], T[o + 7] - T[o + 1], T[o + 8] - T[o + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = (hyp(...n) || 1) * (K.flip[t] ? -1 : 1); for (let k = 0; k < 3; k++) N[t * 3 + k] = n[k] / l; }
  const clear = t => m.clear[K.mat[t]] || K.leaf[t];
  for (let t = 0; t < K.n; t++) {
    const o = t * 9; if (clear(t) || area(T, o) < FLAT.bit) continue; const n = [N[t * 3], N[t * 3 + 1], N[t * 3 + 2]];
    tree.near(...boxOf(T, o, FLAT.near), c => {
      if (c <= t || clear(c) || K.mat[t] === K.mat[c]) return; const e = n[0] * N[c * 3] + n[1] * N[c * 3 + 1] + n[2] * N[c * 3 + 2]; if (Math.abs(e) < .9999) return;
      const gap = apart(T, o, c * 9, n); if (gap > FLAT.near || area(T, c * 9) < FLAT.bit || twins(T, o, c * 9)) return; const v = overlap(T, o, T, c * 9, n); if (!v || v.area < FLAT.bit / 4) return;
      const free = d => { const l = tree.cast(v.at[0] + d[0] * 5e-4, v.at[1] + d[1] * 5e-4, v.at[2] + d[2] * 5e-4, ...d, 9, q => !clear(q)); return tree.hit < 0 || l > .01 && N[tree.hit * 3] * d[0] + N[tree.hit * 3 + 1] * d[1] + N[tree.hit * 3 + 2] * d[2] < 0; };
      const side = free(n) ? 1 : e < 0 && free(n.map(x => -x)) ? -1 : 0; if (!side) return;
      const k = [K.mat[t], K.mat[c]].sort((a, b) => a - b).join(); let w = by.get(k); if (!w) by.set(k, w = {area: 0, differs: 0, back: 0, gap: 0, other: true, big: 0});
      w.area += v.area; w.differs += v.area; if (e < 0) w.back += v.area; if (v.area > w.big) { w.big = v.area; w.at = v.at; w.n = n.map(x => x * side); }
    });
  }
  return [...by.values()].filter(w => w.area > FLAT.patch / 3);
}
// A place on the water or in the air beside the ship from which it is seen, and near enough together to flicker there.
function fromSea(R, w) {
  const {tree, F} = R; for (const [y, z] of [[60, 15], [-60, 15], [60, 45], [-60, 45], [2, 110]]) {
    const d = [0, y - w.at[1], z - w.at[2]], r = hyp(...d); if (w.gap > Math.max(FLAT.near, r * 2.5 * FLAT.far)) continue; if ((d[1] * w.n[1] + d[2] * w.n[2]) / r < .05) continue;
    tree.cast(w.at[0] + w.n[0] * .003, w.at[1] + w.n[1] * .003, w.at[2] + w.n[2] * .003, 0, d[1] / r, d[2] / r, r, c => !(F[c] & 2)); if (tree.hit < 0) return true;
  } return false;
}

// --- what ends short --------------------------------------------------------------
export function shorts(R, say, {triGap, about}) {
  const {T, F, N, U, units, tree} = R, slab = new Float32Array(9);
  const mine = u => [0, 1, 2].every(k => u.lo[k] < R.core[k + 3] && u.hi[k] >= R.core[k]);
  // Does anything else come within SHORT.join of this end? `k` is the axis, `d` which end.
  const joined = (u, k, d, w) => {
    const lo = [...u.lo], hi = [...u.hi], e = SHORT.join, at = d > 0 ? u.hi[k] : u.lo[k]; if (w) for (const q of [0, 1, 2]) if (q !== k) { const c = (u.lo[q] + u.hi[q]) / 2, h = w[q]; lo[q] = c - h; hi[q] = c + h; } lo[k] = at - e; hi[k] = at + e;
    const [a, b] = [0, 1, 2].filter(q => q !== k), corner = (i, x, y) => { slab[i * 3 + k] = at; slab[i * 3 + a] = x; slab[i * 3 + b] = y; }; let yes = false;
    tree.near(...lo, ...hi, c => { if (U[c] === u.i || F[c] & 2) return; const o = c * 9; let z0 = 1e9, z1 = -1e9; for (let q = 0; q < 9; q += 3) { z0 = Math.min(z0, T[o + q + k]); z1 = Math.max(z1, T[o + q + k]); } if (z1 < at - e || z0 > at + e) return;
      corner(0, lo[a], lo[b]); corner(1, hi[a], lo[b]); corner(2, hi[a], hi[b]); if (triGap(slab, 0, T, o, e) <= e) return yes = true; corner(1, hi[a], hi[b]); corner(2, lo[a], hi[b]); if (triGap(slab, 0, T, o, e) <= e) return yes = true; }); return yes;
  };
  // The flat head of a steel post lies against the web of its girder and is riveted to it: it touches
  // sideways, close under its end, something low that goes on past the end. A wall is no such thing.
  const riveted = (u, k, d) => {
    const at = d > 0 ? u.hi[k] : u.lo[k], from = Math.min(at, at - d * .08), to = Math.max(at, at - d * .08), e = SHORT.join, cross = [0, 1, 2].filter(q => q !== k);
    for (const q of cross) for (const v of [u.lo[q], u.hi[q]]) {
      const r = cross.find(c => c !== q), lo = [0, 0, 0], hi = [0, 0, 0], corner = (i, x, y) => { slab[i * 3 + q] = v; slab[i * 3 + r] = x; slab[i * 3 + k] = y; }; lo[q] = v - e; hi[q] = v + e; lo[r] = u.lo[r]; hi[r] = u.hi[r]; lo[k] = from; hi[k] = to; let yes = false;
      tree.near(...lo, ...hi, c => { const w = units[U[c]]; if (!w || U[c] === u.i || F[c] & 2 || w.hi[k] - w.lo[k] > .6 || (d > 0 ? w.hi[k] < at + .03 : w.lo[k] > at - .03)) return; const o = c * 9;
        corner(0, lo[r], from); corner(1, hi[r], from); corner(2, hi[r], to); if (triGap(slab, 0, T, o, e) <= e) return yes = true; corner(1, hi[r], to); corner(2, lo[r], to); if (triGap(slab, 0, T, o, e) <= e) return yes = true; });
      if (yes) return true;
    }
    return false;
  };
  const test = (u, k, d, what) => {
    const at = d > 0 ? u.hi[k] : u.lo[k], dir = [0, 0, 0]; dir[k] = d; const [a, b] = [0, 1, 2].filter(q => q !== k); if (at < R.lo[k] + .4 || at > R.hi[k] - .4) return;
    // The width of the end itself, not of the whole: a base is wider than its shaft.
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let o = u.from * 9; o < u.to * 9; o += 3) if (Math.abs(T[o + k] - at) < .012) { a0 = Math.min(a0, T[o + a]); a1 = Math.max(a1, T[o + a]); b0 = Math.min(b0, T[o + b]); b1 = Math.max(b1, T[o + b]); }
    if (a1 - a0 < .02 || b1 - b0 < .02) return; const end = {...u, lo: [...u.lo], hi: [...u.hi]}; end.lo[a] = a0; end.hi[a] = a1; end.lo[b] = b0; end.hi[b] = b1; if (joined(end, k, d) || riveted(end, k, d)) return;
    // A shaft that runs up into the hollow of its capital, or a pipe into a socket, is held all round.
    let held = 0; for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, c = Math.cos(w), s = Math.sin(w), p = [0, 0, 0], v = [0, 0, 0]; p[k] = at - d * .002; p[a] = (a0 + a1) / 2 + c * (a1 - a0) / 2; p[b] = (b0 + b1) / 2 + s * (b1 - b0) / 2; v[a] = c; v[b] = s; tree.cast(...p, ...v, .15, q => U[q] !== u.i && !(F[q] & 6)); if (tree.hit >= 0) held++; } if (held > 6) return;
    let gap = 1e9, to = -1, n = 0; for (const i of [.15, .5, .85]) for (const j of [.15, .5, .85]) { const p = [0, 0, 0]; p[k] = at + d * 5e-4; p[a] = a0 + (a1 - a0) * i; p[b] = b0 + (b1 - b0) * j; const l = tree.cast(...p, ...dir, SHORT.most, c => U[c] !== u.i && !(F[c] & 6)); if (tree.hit < 0) continue; n++; if (l < gap) { gap = l; to = tree.hit; } }
    if (n < 5 || to < 0 || gap > SHORT.most) return; if (N[to * 3 + k] * d > .3) return; // from within: it is sunk into something
    const p = [0, 0, 0]; p[k] = at + d * gap / 2; p[a] = (a0 + a1) / 2; p[b] = (b0 + b1) / 2; const seen = [[a, a0 - .01], [a, a1 + .01], [b, b0 - .01], [b, b1 + .01]].some(([q, v]) => { const s = [...p]; s[q] = v; return R.sight(s, null, null, 6, .01); });
    say('short', gap < .01 || !seen ? 1 : gap > .04 ? 3 : 2, p, about(u), about(units[U[to]]), `${what} ends ${(gap * 1000).toFixed(0)} mm short${seen ? '' : ', out of sight'}`, {size: gap, end: k === 2 ? d > 0 ? 'top' : 'foot' : 'end'});
  };
  for (const u of units) {
    if (!mine(u) || u.soft || u.leaf || u.sheet || u.cut) continue; const s = u.hi.map((v, k) => v - u.lo[k]), name = u.kind ?? u.name, wide = Math.max(s[0], s[1]), named = UPRIGHT.test(name) && !NOT.test(name.replace(/@.*/, ''));
    // Lower than .15 are the leaves of a capital, whose tips stand free.
    if (named && s[2] > .15 && wide < 1.2 || s[2] > SHORT.tall && s[2] > wide * SHORT.slim && !NOT.test(name)) { test(u, 2, 1, 'its top'); test(u, 2, -1, 'its foot'); }
    const k = s[0] > s[1] ? 0 : 1; if (LEVEL.test(name) && s[k] > SHORT.long && s[1 - k] < .7 && s[2] < .7) { test(u, k, 1, 'it'); test(u, k, -1, 'it'); }
  }
}
