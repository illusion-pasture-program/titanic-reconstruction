// Carving and casting for the staircases: solid figures from blended round
// limbs, and low relief from a height drawn over a panel.
import {mix, clamp} from '../core.mjs';

export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Distance to a limb: a line with a radius at each end.
const limb = (p, {a, b, r0, r1}) => {
  const ab = sub(b, a), ap = sub(p, a), t = clamp(dot(ap, ab) / Math.max(1e-9, dot(ab, ab))), q = [ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t];
  return Math.hypot(...q) - mix(r0, r1, t);
};
const egg = (p, {c, r}) => { const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]], l = Math.hypot(...q); return (l - 1) * Math.min(...r); };
export const L = (a, b, r0, r1 = r0, k) => ({a, b, r0, r1, k});
export const E = (c, r, k) => ({c, r: Array.isArray(r) ? r : [r, r, r], k});

// Smooth union of limbs and eggs, `soft` metres of blend.
export function body(list, soft = .02, detail = null) {
  return p => {
    let d = 1e9;
    for (const m of list) {
      const e = m.c ? egg(p, m) : limb(p, m), k = m.k ?? soft;
      if (e - d > k) continue;
      if (d - e > k) { d = e; continue; }
      const h = clamp(.5 + .5 * (d - e) / k); d = mix(d, e, h) - k * h * (1 - h);
    }
    return detail ? d + detail(p) : d;
  };
}

// Surface of a solid by placing one point in each cell that it crosses.
export function solid(g, f, lo, hi, cell) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), at = (i, j, k) => [lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell], id = (i, j, k) => i + n[0] * (j + n[1] * k);
  const v = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) v[id(i, j, k)] = f(at(i, j, k));
  const dots = new Map(), C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const e = cell * .4, normal = p => { const d = [0, 1, 2].map(q => { const a = [...p], b = [...p]; a[q] += e; b[q] -= e; return f(a) - f(b); }), l = Math.hypot(...d) || 1; return d.map(x => x / l); };
  const dotOf = (i, j, k) => {
    const key = id(i, j, k); if (dots.has(key)) return dots.get(key);
    const w = C.map(c => v[id(i + c[0], j + c[1], k + c[2])]); let s = [0, 0, 0], m = 0;
    for (const [a, b] of EDGE) if (w[a] < 0 !== w[b] < 0) { const t = w[a] / (w[a] - w[b]); for (let q = 0; q < 3; q++) s[q] += mix(C[a][q], C[b][q], t); m++; }
    const p = at(i + s[0] / m, j + s[1] / m, k + s[2] / m), r = g.vertex(p, normal(p), [p[0] + p[1], p[2]]); dots.set(key, r); return r;
  };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = v[id(i, j, k)];
    for (const [q, b] of [[0, v[id(i + 1, j, k)]], [1, v[id(i, j + 1, k)]], [2, v[id(i, j, k + 1)]]]) {
      if (a < 0 === b < 0) continue;
      const c = q === 0 ? [[i, j - 1, k - 1], [i, j, k - 1], [i, j, k], [i, j - 1, k]] : q === 1 ? [[i - 1, j, k - 1], [i - 1, j, k], [i, j, k], [i, j, k - 1]] : [[i - 1, j - 1, k], [i, j - 1, k], [i, j, k], [i - 1, j, k]];
      const d = c.map(t => dotOf(...t));
      if (a < 0) { g.tri(d[0], d[1], d[2]); g.tri(d[0], d[2], d[3]); } else { g.tri(d[0], d[2], d[1]); g.tri(d[0], d[3], d[2]); }
    }
  }
}

// Low relief on a wall frame: x along, y out, z up. h(u, v) in metres with u
// and v in metres from the lower left corner. Points sit every `cell`.
export function relief(g, x0, z0, x1, z1, y, h, cell = .008, {mask, both = 1} = {}) {
  const n = Math.max(2, Math.round((x1 - x0) / cell)), m = Math.max(2, Math.round((z1 - z0) / cell)), du = (x1 - x0) / n, dv = (z1 - z0) / m;
  const H = Array.from({length: m + 1}, (_, j) => Array.from({length: n + 1}, (_, i) => h(i * du, j * dv))), id = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const hx = (H[j][Math.min(n, i + 1)] - H[j][Math.max(0, i - 1)]) / (du * (i && i < n ? 2 : 1)), hz = (H[Math.min(m, j + 1)][i] - H[Math.max(0, j - 1)][i]) / (dv * (j && j < m ? 2 : 1)), l = Math.hypot(hx, 1, hz);
    id.push(g.vertex([x0 + i * du, y + H[j][i], z0 + j * dv], [-hx / l, 1 / l, -hz / l], [x0 + i * du, z0 + j * dv]));
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    if (mask && !mask((i + .5) * du, (j + .5) * dv)) continue;
    const a = id[j * (n + 1) + i], b = id[j * (n + 1) + i + 1], c = id[(j + 1) * (n + 1) + i + 1], d = id[(j + 1) * (n + 1) + i];
    g.tri(a, c, b); g.tri(a, d, c);
  }
  void both;
}
// Round forms seen from the front, for relief. Each is [ax, az, bx, bz, r0, r1, lift].
export const rolls = (list, k = .006) => (u, v) => {
  let h = 0;
  for (const [ax, az, bx, bz, r0, r1 = r0, lift = 0, flat = .8] of list) {
    const dx = bx - ax, dz = bz - az, t = clamp(((u - ax) * dx + (v - az) * dz) / Math.max(1e-9, dx * dx + dz * dz)), r = mix(r0, r1, t), d = Math.hypot(u - ax - dx * t, v - az - dz * t);
    if (d >= r) continue;
    const e = Math.sqrt(r * r - d * d) * flat + lift, q = clamp(.5 + .5 * (e - h) / k); h = mix(h, e, q) + k * q * (1 - q);
  }
  return h;
};

// Bunch of fruit, flowers and leaves hanging in a panel w wide and t tall.
export function dropHeight(w, t, seed = 1) {
  const l = [], c = w / 2; let s = seed * 97.3; const rnd = () => (s = (s * 16807 + 11) % 2147483647, (s % 10007) / 10007);
  // Ribbon bow at the head.
  const k = w / .14, at = (x, z, r, up = .002) => l.push([x, z, x, z, r, r, up]);
  // A leaf swells and tapers, and bends down at its end.
  const leaf = (x, z, a, len, fat, up = 0) => { const X = q => x + len * q * Math.cos(a), Z = q => z + len * (q * Math.sin(a) - .28 * q * q), p = [0, .4, .75, 1.05].map(q => [X(q), Z(q)]), r = [.35, 1, .72, .12]; for (let i = 0; i < 3; i++) l.push([...p[i], ...p[i + 1], fat * r[i], fat * r[i + 1], up, .62]); };
  for (const e of [-1, 1]) { leaf(c, t * .95, e > 0 ? .35 : Math.PI - .35, w * .40, .011 * k); leaf(c, t * .945, e > 0 ? -.55 : Math.PI + .55, w * .42, .007 * k); }
  at(c, t * .945, .010 * k, .004);
  // Drooping bell of leaves under the ribbon.
  for (const a of [-2.2, -1.57, -.94]) leaf(c, t * .925, a, w * .40, .012 * k, .003);
  // Then groups in turn: round fruit, a spray of leaves, a flower, small fruit.
  const step = .072 * Math.max(.8, k), n = Math.max(3, Math.round(t * .80 / step));
  for (let i = 0; i < n; i++) {
    const z = t * (.82 - .72 * i / (n - 1)), q = mix(1, .66, Math.max(0, i / (n - 1) - .5) * 2), side = i % 2 ? 1 : -1, x = c + side * w * .05 * rnd();
    for (const e of [-1, 1]) for (const a of [.35 - .5 * rnd(), -.7 - .3 * rnd()]) leaf(x + e * .008 * k, z, e > 0 ? a : Math.PI - a, w * (.36 + .10 * rnd()) * q, .0105 * k * q);
    const kind = (i + seed) % 4;
    if (kind === 0) { at(x - side * .013 * k, z + .010 * k, .019 * k * q, .003); at(x + side * .015 * k, z - .008 * k, .023 * k * q, .003); }
    else if (kind === 1) { leaf(x, z + .018 * k, -Math.PI / 2 - .5 * side, w * .42, .014 * k * q, .005); at(x + side * .020 * k, z - .004 * k, .015 * k * q, .003); }
    else if (kind === 2) { for (let j = 0; j < 5; j++) { const a = j / 5 * Math.PI * 2 + rnd(); at(x + Math.cos(a) * .015 * k * q, z + Math.sin(a) * .015 * k * q, .0115 * k * q, .002); } at(x, z, .007 * k, .010); }
    else for (const [u, v] of [[0, 0], [.017, .009], [-.017, .006], [.010, -.017], [-.011, -.016], [.001, .020]]) at(x + u * k * q, z + v * k * q, .0115 * k * q, .003);
  }
  leaf(c, t * .10, -Math.PI / 2, t * .08, .010 * k, .001);
  const f = rolls(l, .004);
  return (u, v) => f(u, v);
}

// "Honour and Glory crowning Time": two draped figures beside a clock. Drawn
// from Fig. 73, where the panel is about 85 dots across.
export function honour(w, t) {
  const k = t / 1.16, c = w / 2, cz = .70 * k, l = [];
  const P = (x, z) => [c + x * k, z * k], add = (x0, z0, x1, z1, r0, r1 = r0, lift = 0, flat = .8) => l.push([...P(x0, z0), ...P(x1, z1), r0 * k, r1 * k, lift, flat]);
  // Clock on a tapering stand with a wreath over it.
  add(0, .70, 0, .70, .125, .125, .002, .25);
  add(0, .55, 0, .22, .055, .085, 0, .5); add(-.09, .53, .09, .53, .022); add(-.12, .20, .12, .20, .03); add(-.16, .145, .16, .145, .025);
  for (let i = 0; i < 14; i++) { const a = i / 13 * Math.PI; add(.15 * Math.cos(a), .70 + .15 * Math.sin(a), .165 * Math.cos(a + .12), .70 + .165 * Math.sin(a + .12), .018, .010, .004); }
  add(0, .87, 0, .93, .030, .012, .006); for (const e of [-1, 1]) { add(0, .88, e * .10, .95, .016, .006); add(0, .88, e * .13, .90, .012, .005); }
  for (const e of [-1, 1]) {
    const f = e < 0 ? 0 : 1, x = v => e * v, y = f * -.015;
    // Head bent to the clock, hair in a knot, neck and body.
    add(x(.235), .905 + y, x(.225), .885 + y, .044, .038, .022); add(x(.268), .915 + y, x(.275), .905 + y, .026, .02, .016);
    add(x(.243), .85 + y, x(.255), .80 + y, .022, .034, .016);
    add(x(.255), .79 + y, x(.262), .66 + y, .066, .052, .012); add(x(.225), .765 + y, x(.225), .765 + y, .030, .030, .036); add(x(.285), .77 + y, x(.285), .77 + y, .028, .028, .034);
    // One arm crowns the clock, the other falls with a palm or a wreath.
    add(x(.215), .80 + y, x(.150), .87, .026, .021, .022); add(x(.150), .87, x(.075), .885, .020, .013, .020);
    add(x(.305), .79 + y, x(.350), .69 + y, .026, .020, .016); add(x(.350), .69 + y, x(.320), .585 + y, .019, .014, .018);
    // Hips, thigh and shin beneath the drapery, one knee forward.
    add(x(.262), .63 + y, x(.250), .56 + y, .070, .076, .010); add(x(.235), .55 + y, x(.185), .37 + y, .058, .044, .018); add(x(.185), .37 + y, x(.215), .16, .040, .026, .014);
    add(x(.285), .55 + y, x(.300), .36, .056, .044, .008); add(x(.300), .36, x(.295), .14, .042, .030, .006); add(x(.215), .14, x(.175), .115, .022, .014, .012); add(x(.295), .13, x(.335), .11, .022, .013, .008);
    // Folds.
    for (let i = 0; i < 7; i++) { const q = i / 6; add(x(.20 + .13 * q), .60 - .03 * Math.abs(q - .5) + y, x(.17 + .20 * q), .17 + .03 * ((i * 3) % 2), .012, .015, .010 + .016 * Math.sin(q * 3), .9); }
    add(x(.21), .64 + y, x(.33), .60 + y, .018, .024, .020); add(x(.33), .60 + y, x(.40), .44, .024, .012, .006); add(x(.40), .44, x(.37), .28, .013, .008, .004);
    // Wing behind the shoulder.
    for (let i = 0; i < 6; i++) { const q = i / 5; add(x(.30), .83, x(mix(.33, .43, Math.sin(q * 1.8))), mix(1.06, .60, q), .020, .012, 0); }
    // Clouds and laurel at the foot.
    for (let i = 0; i < 5; i++) add(x(.10 + .075 * i), .065 + .02 * ((i * 7) % 3), x(.10 + .075 * i), .065, .042, .042, 0, .5);
    add(x(.30), 1.02, x(.40), 1.08, .012, .02, 0); add(x(.12), 1.05, x(.30), 1.09, .018, .010, 0); add(x(.03), 1.03, x(.12), 1.05, .012, .018, 0);
  }
  const f = rolls(l, .010 * k);
  return {clock: [c, cz, .098 * k], h: (u, v) => {
    const d = Math.hypot(u - c, v - cz) / k;
    // The dial is a part of its own, so its ground is flat.
    if (d < .102) return .016;
    return f(u, v);
  }};
}

// Bronze boy with a torch, about .98 m to the lifted hand. Faces +x.
export function cherub(g) {
  const s = [];
  // Weight on his left leg, right knee eased, body leaning under the torch.
  s.push(L([.0, .055, .05], [.015, .060, .235], .034, .046), L([.015, .06, .235], [-.005, .045, .42], .050, .072), L([.0, .055, .035], [.075, .070, .018], .026, .018));
  s.push(L([.035, -.075, .05], [.050, -.070, .235], .033, .045), L([.050, -.07, .235], [.0, -.045, .42], .050, .072), L([.035, -.075, .035], [.110, -.100, .018], .026, .018));
  s.push(E([-.005, 0, .455], [.092, .108, .085]), E([-.045, .045, .435], .066), E([-.045, -.045, .435], .066));
  s.push(E([.018, -.004, .525], [.094, .098, .085]), L([.005, 0, .58], [.0, .008, .655], .088, .084), L([-.005, -.075, .672], [-.005, .085, .685], .048, .048));
  s.push(E([.040, -.036, .645], .044), E([.040, .042, .650], .044), L([.0, .006, .69], [.010, .012, .745], .040, .036));
  // Head turned up, with full cheeks and curls.
  s.push(E([.018, .020, .815], [.084, .078, .088]), E([.076, .000, .795], .034), E([.076, .044, .797], .034), E([.100, .025, .806], .013, .008), E([.080, .024, .765], .026), E([.082, .026, .845], [.02, .045, .02]));
  let q = 3; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, z = rnd() * 1.4 - .42, r = Math.sqrt(Math.max(0, 1 - z * z)), x = Math.cos(a) * r, y = Math.sin(a) * r; if (x > .22 && z < .74) continue; s.push(E([.010 + x * .078, .020 + y * .075, .822 + z * .084], .015 + .006 * rnd(), .005)); }
  s.push(E([.096, .008, .822], .010, .004), E([.096, .043, .823], .010, .004), L([.094, -.002, .838], [.100, .018, .840], .007, .007, .006), L([.094, .053, .838], [.100, .034, .840], .007, .007, .006), L([.100, .014, .778], [.100, .038, .778], .008, .008, .004));
  // Both arms go up to the torch on his left.
  s.push(L([.0, .100, .690], [.030, .165, .800], .038, .032), L([.030, .165, .800], [.045, .120, .935], .031, .023), E([.047, .112, .950], .027));
  s.push(L([.0, -.092, .680], [.110, -.085, .645], .036, .031), L([.110, -.085, .645], [.092, .062, .735], .030, .022), E([.074, .090, .748], .026));
  // Cloth round the hips and one end flying behind.
  for (let i = 0; i < 9; i++) { const a = i / 8, y0 = -.115 + .23 * a; s.push(L([.075 - .09 * Math.abs(a - .5), y0, .500 - .05 * a], [.055 - .06 * Math.abs(a - .5), y0 * 1.02, .375 - .035 * Math.sin(a * 3)], .020, .015, .012)); }
  s.push(L([.05, -.10, .52], [.075, .10, .455], .026, .024, .012), L([-.03, .11, .46], [-.09, .02, .47], .030, .034, .015), L([-.09, .02, .47], [-.05, -.11, .52], .034, .028, .015), L([-.07, .09, .46], [-.13, .13, .33], .030, .018, .015), L([-.13, .13, .33], [-.12, .15, .20], .018, .008, .01));
  // Wings.
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const t = i / 5; if (!i) s.push(L([-.070, e * .045, .685], [-.125, e * .115, .770], .026, .024, .02)); s.push(L([-.100 - .02 * (1 - t), e * mix(.105, .06, t), mix(.765, .69, t)], [-.155 - .02 * t, e * mix(.215, .115, t), mix(.745, .575, t)], .021, .015, .006)); }
  g.mat('stairsBronze');
  solid(g, body(s, .012), [-.24, -.26, -.01], [.17, .26, 1.0], .0095);
  // Rocky ground and the torch with its glass flame.
  g.turn([[.155, -.03], [.16, -.012], [.15, .0], [.11, .012], [.05, .028], [0, .03]], 20);
  g.tube([[.070, .096, .47], [.068, .100, .60], [.064, .102, .80], [.060, .104, 1.04]], t => .014 + .017 * t, 12);
  for (const [z, r] of [[.62, .026], [.98, .036]]) g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [.066 - .012 * (z - .62), .102, z], flip: false}, () => g.turn([[r - .008, -.010], [r, -.005], [r, .005], [r - .008, .010]], 12));
  g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [.060, .104, 1.04], flip: false}, () => {
    g.turn([[.018, -.01], [.045, .012], [.066, .024], [.070, .034], [.060, .040], [0, .042]], 16);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [.069 * Math.cos(a), .069 * Math.sin(a), .032], flip: false}, () => g.turn([[0, -.010], [.009, 0], [0, .012]], 6)); }
    g.mat('stairsFlame');
    // Flutes turn as they rise to the point.
    g.loft(range(0, 1, 9).map(t => Array.from({length: 24}, (_, j) => { const a = j / 24 * 6.2832 + t * .9, r = .052 * Math.sin(Math.PI * (.30 + .70 * t)) ** .8 * (1 + .10 * Math.cos(j / 24 * 6.2832 * 8)); return [r * Math.cos(a), r * Math.sin(a), .040 + .155 * t]; })), {closeU: true});
  });
}
