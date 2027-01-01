// One stack of packed goods: cases, bales, sacks, casks, crates, trunks, mail bags, meat.
//
// The kinds and their sizes come from the account (crew/tools/stowage-lines.mjs) and from
// nowhere else. A stack is `grid` packages, n of them there, the top course open where
// they do not fill it. Only faces that somebody could see are drawn, and no goods inside:
// a closed case is a box with drawn boards. The faces: stow.py. Evidence: crew/props/stow.md.
//
//   form 'near'  each package by itself, a little out of line, as men set them down
//        'mid'   the same faces in one block
//        'far'   a block of plain stuff
// Along x the length of a package, along y its breadth, z up from under the lowest.
import {packs as kinds} from '../../crew/tools/stowage-lines.mjs';

const rnd = (...v) => { let h = 2166136261; for (const c of v.join('/')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return ((Math.imul(h, 2246822519) >>> 0) % 10000) / 5000 - 1; };
// long side, end, top of a package, and the plain stuff of the far form.
const BOX = {
  case: ['case', 'end', 'lid', 'store/pine'], smallcase: ['small', 'small', 'lid', 'store/pine'], beercase: ['small', 'beer', 'lid', 'store/pine'], opencrate: ['slats', 'slats', 'slats', 'store/pine'],
  bale: ['bale', 'bale', 'bale', 'store/sacking'], bundle: ['bale', 'bale', 'bale', 'store/sacking'], trunk: ['trunk', 'trunk', 'trunk', 'store/leather-dark'], carcase: ['case', 'end', 'lid', 'store/pine'],
  basket: ['hamper', 'hamper', 'hamper', 'store/cane-aged'],
};
// People's luggage is no two alike: first a slatted trunk, then plainer ones, boxes and hampers.
const LUGGAGE = {TR: ['trunk', 'valise', 'trunk', 'valise', 'hamper'], BX: ['valise', 'lid', 'hamper', 'valise', 'trunk']};
// The long case of eggs lies on its bottom, lid up: the eggs lie in layers in wood wool under it.
const OWN = {EG: ['egg', 'eggend', 'egglid']};
const WORDS = new Set(['beer', 'mailbag', 'meat', 'eggend', 'egg']); // never the wrong way round
const SOFT = {sack: [['sack', 'sackold'], 'store/sacking'], mailsack: [['mailbag', 'mailold', 'mailold'], 'store/canvas'], bag: [['sackold'], 'store/sacking']};
const DULL = new Set(['case', 'end', 'small', 'lid', 'beer', 'slats', 'egg', 'eggend', 'egglid', 'sack', 'sackold', 'mailbag', 'mailold', 'bale', 'meat', 'letters']);
const SHEEN = new Set(['trunk', 'valise', 'hamper', 'staves', 'head']);
const PLAIN = {bin: 'store/pine', opensack: 'store/canvas', cask: 'store/oak', churn: 'store/tin~4', roll: 'store/sacking', meat: 'store/linen-white', beams: 'store/oak-plain', ice: 'store/glass-obscured', coil: 'store/rope-manila', rack: 'store/pine'};

// Packages in each column of a stack. One that was started goes down in steps to one corner,
// from where men took.
export function columns({grid: [nx, ny, nz], n, started}, seed) {
  const per = nx * ny, tall = Array.from({length: per}, (_, q) => Math.max(0, Math.ceil((n - q) / per))); if (!started) return tall;
  const a = seed % 2 ? 1 : -1, b = seed > 1 ? 1 : -1, step = Array.from({length: per}, (_, q) => (((q % nx) - (nx - 1) / 2) * a / nx + (Math.floor(q / nx) - (ny - 1) / 2) * b / ny + rnd(seed, q, 'step') * .12) * nz * .8);
  tall.fill(nz); for (let off = per * nz - n; off > 0; off--) { let m = 0; for (let q = 1; q < per; q++) if (tall[q] + step[q] > tall[m] + step[m]) m = q; tall[m]--; } return tall;
}

export default {
  name: 'stow', label: 'Goods as they were stowed',
  evidence: 'Beer cases for Titanic at Hibbert\'s, 1912; frozen meat in the hold of Highland Rover, 24 August 1911 (Greenwich G10644); sizes as in crew/briefs/stowage.md', status: 'inferred', ship: 'Titanic',
  note: 'What and how many is the account; size of a package and how it was stacked are inferred. Nobody photographed the holds or stores of Titanic.',
  mount: 'floor', budget: 7000, wear: 0, material: 'store/pine', solid: true,
  options: {pack: 'D', grid: '2x2x3', n: 12, seed: 0, started: 0, form: 'mid'},
  // The near form doubled the time of a hold seen from the top of the cargo: only for one who bends over it.
  forms: {near: {with: {form: 'near'}, at: 1.9, budget: 26000}, // Luggage keeps its faces farther off: as plain blocks across the baggage room it looked like brown walls.
    far: {with: {form: 'far'}, at: 9, atFor: o => o.pack in LUGGAGE ? 24 : 9, budget: 60}},
  look: [0, 0, .8],
  photos: [{file: '../titanic-references/stowage/hibbert-beer-cases-1912-a.jpg', note: 'Hibbert, 1912', light: 'day'}, {file: '../titanic-references/stowage/pictures/frozen-meat-highland-rover-1911-RMG-G10644.jpg', note: 'Highland Rover, 1911', light: 'lamp'}, {file: '../titanic-references/stowage/pictures/sea-post-office-oceanic-ca1910.jpg', note: 'Oceanic, about 1910', light: 'lamp'}],
  draw(g, p) {
    const {pack, form} = p.with, seed = +p.with.seed, started = +p.with.started, n = +p.with.n, k = kinds[pack]; if (!k) throw Error(`No package called ${pack} in stowage-lines.mjs`);
    const [nx, ny, nz] = p.with.grid.split('x').map(Number), [L, B, H] = k.size, near = form === 'near', far = form === 'far', per = nx * ny;
    const tall = columns({grid: [nx, ny, nz], n, started}, seed);
    const there = (i, j, l) => i >= 0 && j >= 0 && l >= 0 && i < nx && j < ny && l < tall[j * nx + i], X = i => (i - (nx - 1) / 2) * L, Y = j => (j - (ny - 1) / 2) * B;
    if (n > per * nz || n < 1) throw Error(`${n} packages do not stand in ${p.with.grid}`);
    const full = Math.floor(n / per), rest = n - full * per, rows = Math.ceil(rest / nx);
    // --- far: the full courses, and what lies on them ---
    if (far) {
      const box = BOX[k.form], stuff = box?.[3] ?? SOFT[k.form]?.[1] ?? PLAIN[k.form]; g.mat(stuff); const s = k.form === 'cask' || k.form === 'churn' || k.form === 'meat' ? .92 : 1;
      if (started) { // in steps: at most five blocks, each as high as its columns are on the average
        const low = Math.min(...tall), m = Math.min(4, nx); if (low) g.box([-nx * L / 2, -ny * B / 2, 0], [nx * L / 2, ny * B / 2, low * H], {step: 9, skip: '-z'});
        for (let a = 0; a < m; a++) { const i0 = Math.floor(a * nx / m), i1 = Math.floor((a + 1) * nx / m), own = tall.filter((_, q) => q % nx >= i0 && q % nx < i1), h = own.reduce((v, w) => v + w, 0) / own.length; if (h > low + .05) g.box([X(i0) - L / 2, -ny * B / 2, low * H], [X(i1 - 1) + L / 2, ny * B / 2, h * H], {step: 9, skip: '-z'}); }
        return;
      }
      if (full) g.box([-nx * L / 2 * s, -ny * B / 2 * s, 0], [nx * L / 2 * s, ny * B / 2 * s, full * H], {step: 9, skip: '-z'});
      if (rest) g.box([-nx * L / 2 * s, -ny * B / 2 * s, full * H],[nx * L / 2 * s, (-ny / 2 + rows) * B * s, (full + 1) * H], {step: 9, skip: '-z'});
      return;
    }
    // Sacking, sawn deal and cloth have no shine: `dull`, which app/scene.wgsl reads (#3365).
    // Luggage and casks shine a little: that is kept for the near form, from two metres it cost a third of the picture.
    const sheet = piece => { const s = p.sheet(piece); if (!DULL.has(piece) && (near || !SHEEN.has(piece))) return s; const mat = s.mat + '/dull'; addMaterial(mat, {...s.material, dull: true, known: 'Drawn sheet of an object, dull stuff: the colours are the maker’s, see crew/props'}); return {...s, mat}; };
    // A drawn piece on a flat or bowed face: corner, along, up, how far its middle stands out.
    const paste = (piece, o, du, dv, out = 0, mirror = false) => {
      if (WORDS.has(piece)) mirror = false; const q = sheet(piece); g.mat(q.mat); const U = t => mirror ? (1 - t) * q.w : t * q.w, at = (s, t, d) => o.map((v, c) => v + du[c] * s + dv[c] * t + d[c]), l = Math.hypot(...du) * Math.hypot(...dv), nn = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]].map(v => v / l * out);
      if (!out) g.quad(o, du, dv, {step: 99, uv: (s, t) => [q.uv(U(s / Math.hypot(...du)), t / Math.hypot(...dv) * q.h)][0]});
      else g.loft([0, .5, 1].map(t => [0, 1].map(s => at(t === .5 ? s + (s - .5) * 2 * out / Math.hypot(...du) : s, t, t === .5 ? nn : [0, 0, 0]) /* the corners swell too, or they gape */)), {uv: (i, j) => q.uv(U(j), i / 2 * q.h)});
    };
    const each = draw => { for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (there(i, j, l)) { const open = {w: !there(i - 1, j, l), e: !there(i + 1, j, l), s: !there(i, j - 1, l), n: !there(i, j + 1, l), t: !there(i, j, l + 1)}; if (open.w || open.e || open.s || open.n || open.t) draw(i, j, l, open); } };
    // A round thing takes its drawn piece twice, once for each half, so that the drawing is
    // nowhere folded back between two corners. `uv(row, 0..1 across the half)`.
    const halves = (rows, uv, more = {}) => { const h = (rows[0].length - 1) / 2; for (const a of [0, h]) g.loft(rows.map(r => r.slice(a, a + h + 1)), {uv: (i, j) => uv(i, j / h), ...more}); };
    // Out of line: up to 9 mm and a degree, the lowest course least.
    // A package that stands on top with nothing beside it was set down anyhow.
    const slip = (i, j, l) => k.form !== 'carcase' && k.form !== 'opensack' && l > 0 && nx > 1 && !there(i, j, l + 1) && !there(i - 1, j, l) && !there(i + 1, j, l) && !there(i, j - 1, l) && !there(i, j + 1, l) ? [rnd(seed, i, j, l, 'x') * .02, rnd(seed, i, j, l, 'y') * .02, rnd(seed, i, j, l, 'a') * .26] : near && k.form !== 'carcase' ?[rnd(seed, pack, i, j, l, 'x') * .007, rnd(seed, pack, i, j, l, 'y') * .007, rnd(seed, pack, i, j, l, 'a') * .012] : [0, 0, 0];

    if (BOX[k.form]) {
      const kind = LUGGAGE[pack], gap = near ? .004 : 0, soft = k.form === 'bale' || k.form === 'bundle' ? .035 : 0;
      each((i, j, l, o) => {
        const one = kind?.[Math.floor((rnd(seed, i, j, l, 'k') * .4999 + .5) * kind.length)], [side, end, top] = one ? [one, one, one] : OWN[pack] ?? BOX[k.form];
        const [sx, sy, a] = slip(i, j, l), c = Math.cos(a), s = Math.sin(a), less = (v, m) => kind ? 1 - m * (rnd(seed, i, j, l, v) * .5 + .5) : 1, hx = (L / 2 - gap) * less('l', .17), hy = (B / 2 - gap) * less('b', .15), z0 = l * H + (near ? .001 : 0), h = (H - gap) * (o.t ? less('h', .28) : 1), all = near || !!kind /* luggage: no two of a size */, q = (u, v, z) => [X(i) + sx + u * c - v * s, Y(j) + sy + u * s + v * c, z], d = (u, v) => [u * c - v * s, u * s + v * c, 0], m = (t) => rnd(seed, i, j, l, t) > 0;
        if (o.e || all) paste(end, q(hx, -hy, z0), d(0, 2 * hy), [0, 0, h], soft, m('e')); if (o.w || all) paste(end, q(-hx, hy, z0), d(0, -2 * hy), [0, 0, h], soft, m('w'));
        if (o.s || all) paste(side, q(-hx, -hy, z0), d(2 * hx, 0), [0, 0, h], soft, m('s')); if (o.n || all) paste(side, q(hx, hy, z0), d(-2 * hx, 0), [0, 0, h], soft, m('n'));
        if (o.t || all) paste(top, q(-hx, -hy, z0 + h), d(2 * hx, 0), d(0, 2 * hy), 0, m('t'));
        // Battens on the ends of a case, where one stands close enough to see them stand out.
        if (near && k.form === 'case' && (o.s || o.n)) { g.mat('store/pine'); for (const y of [-1, 1]) if (y < 0 ? o.s : o.n) for (const x of [-1, 1]) { const u = x * (hx - .05), v = y * hy, a = q(u - .045, y < 0 ? v - .014 : v, z0 + .004), b = d(.09, 0), e = d(0, .014), t = h - .008; g.quad(y < 0 ? a : add(a, add(b, e)), y < 0 ? b : b.map(w => -w), [0, 0, t], {step: 9}); g.quad(y < 0 ? add(a, e) : add(a, e), e.map(w => -w), [0, 0, t], {step: 9}); g.quad(add(a, b), e, [0, 0, t], {step: 9}); g.quad(add(a, [0, 0, t]), b, e, {step: 9}); } }
      });
      if (k.form === 'carcase') { g.mat('store/pine'); for (const x of [-L / 2 + .06, -L / 6, L / 6, L / 2 - .06]) for (const y of [-1, 1]) g.box([x - .06, y * B / 2 - (y < 0 ? .03 : 0), 0], [x + .06, y * B / 2 + (y > 0 ? .03 : 0), H], {step: 9}); }
      return;
    }
    if (SOFT[k.form]) {
      // A filled bag lies as a loaf: a fat middle, two ends drawn flat to a sewn seam that stand
      // out in ears, and it sags over the one below. No two are filled alike. Every other course
      // lies across, where the stack allows it: so a pile of sacks holds together.
      const sheets = SOFT[k.form][0].map(n => ({...sheet(n), word: WORDS.has(n)})), nu = near ? 12 : 8, S = near ? [-1, -.94, -.82, -.55, -.18, .18, .55, .82, .94, 1] : [-1, -.86, -.42, .42, .86, 1], low = Math.min(...tall);
      const loaf = (r, x, y, z, turn, L, B, top, piece) => {
        const l0 = z === 0,e = [r(1) * .5 + .5, r(2) * .5 + .5], fat = .97 + .05 * r(3), twist = r(4) * .07, a = turn + r(5) * .055, c = Math.cos(a), s = Math.sin(a), dent = r(6) * .5, slack = Math.max(0, r(7)) * (top ? .34 : .16);
        const row = S.map(q => {
          const m = Math.abs(q), end = e[q < 0 ? 0 : 1], h = (.13 + .87 * (1 - m ** 7) ** .75) * (1 - slack * (.5 + .5 * q)) * fat, b = 1.0 * (1 - (.09 + .08 * end) * Math.exp(-(((m - .88) / .07) ** 2))), mid = .5 - (top ? .34 : .26) * (.25 + .75 * end) * m ** 5 - slack * .3 * (.5 + .5 * q);
          return Array.from({length: nu + 1}, (_, t) => {
            const w = (t / nu * 2 - .5) * Math.PI, cw = Math.cos(w), sw = Math.sin(w), up = Math.sign(sw) * Math.abs(sw) ** .62, u = q * L * .5, v = Math.sign(cw) * Math.abs(cw) ** .5 * b * B * .515 + twist * q * B, swell = top && sw > 0 ? 1.10 + .12 * Math.cos(5.2 * q + 4 * dent) * (1 - m) - .10 * cw * cw : 1;
            return [x + u * c - v * s, y + u * s + v * c, z + H * Math.max(l0 ? .005 : -.16, mid + up * h * (sw > 0 ? .53 : .60) * swell)];
          });
        });
        // The seam shuts the bag: its two sides meet in a line.
        const flat = r => { const z = (Math.min(...r.map(p => p[2])) + Math.max(...r.map(p => p[2]))) / 2; return r.map(p => [p[0], p[1], z]); }, rows = [flat(row[0]), ...row, flat(row.at(-1))], P = [0, ...S.map(q => (q + 1) / 2), 1];
        g.mat(piece.mat); const half = nu / 2, back = piece.word ? [0, 1] : [];
        // Round and smooth in one piece; one with a word is made in two halves, that it reads right on both.
        if (!piece.word) g.loft(rows, {uv: (i, j) => piece.uv(P[i] * piece.w, (1 - Math.abs(1 - j / half)) * piece.h)});
        for (const n of back) g.loft(rows.map(r => r.slice(n * half, (n + 1) * half + 1)), {uv: (i, j) => { const q = P[i], v = j / half; return piece.uv((n ? q : 1 - q) * piece.w, (n ? 1 - v : v) * piece.h); }});
      };
      const LX = nx * L, LY = ny * B, l2 = LY / nx, b2 = LX / ny, across = !started && l2 / b2 > 1.15 && l2 / b2 < 3;
      for (let l = 0; l < nz; l++) for (let q = 0; q < per; q++) {
        if (l >= tall[q]) continue; const i = q % nx, j = Math.floor(q / nx), r = v => rnd(seed, pack, q, l, v), turned = across && l % 2 === 1 && (l + 1) * per <= n, edge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1; if (!edge && l < low - 1) continue;
        const top = l === tall[q] - 1, piece = sheets[Math.floor((r('p') * .4999 + .5) * sheets.length)], d = .012;
        if (turned) loaf(r, (j - (ny - 1) / 2) * b2 + r(8) * d, (i - (nx - 1) / 2) * l2 + r(9) * d, l * H, Math.PI / 2 + (r(0) > 0 ? Math.PI : 0), l2, b2, top, piece);
        else loaf(r, X(i) + r(8) * d, Y(j) + r(9) * d, l * H, r(0) > 0 ? Math.PI : 0, L, B, top, piece);
      }
      // What one would see between the ends of two sacks is the next sack, not the far wall.
      if (low > 1 && per > 1) { g.mat(SOFT[k.form][1]); g.box([-LX / 2 + Math.min(L, LX * .9) * .42, -LY / 2 + B * .42, .02], [LX / 2 - Math.min(L, LX * .9) * .42, LY / 2 - B * .42, (low - .7) * H], {step: 9, skip: '-z'}); }
      return;
    }
    if (k.form === 'bin') {
      // The racks for bottles that the plan draws in the wine rooms: bins of deal, in each the
      // bottles on their sides with the butts to the front (+y).
      const q = sheet('bottles'), LX = nx * L, t = .022, F = B / 2;
      g.mat('store/pine-scrubbed'); for (let i = 0; i <= nx; i++) { const x = Math.min(LX / 2 - t, Math.max(-LX / 2, i * L - LX / 2 - t / 2)); g.box([x, -F, -.05], [x + t, F, nz * H], {step: 9, skip: '-z'}); }
      for (let l = 0; l <= nz; l++) g.box([-LX / 2, -F, l * H - (l === nz ? t : 0)], [LX / 2, F - .004, l * H + (l === nz ? 0 : t)], {step: 9}); g.quad([LX / 2, -F + .004, 0], [-LX, 0, 0], [0, 0, nz * H], {step: 9});
      for (let l = 0; l < nz; l++) for (let i = 0; i < nx; i++) if (there(i, 0, l)) {
        const x0 = X(i) - L / 2 + t * .6, w = L - t * 1.2, z0 = l * H + t, h = 5 * w / 4 * .985; paste('bottles', [x0 + w, F - .035, z0], [-w, 0, 0], [0, 0, h]); if (!near) continue;
        g.mat(q.mat); for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) { const cx = x0 + (a + .5) * w / 4, cz = z0 + (b + .5) * h / 5, out = F - .012 + rnd(seed, i, l, a, b) * .008, ring = (y, r) => Array.from({length: 11}, (_, u) => { const v = u / 10 * 2 * Math.PI; return [cx + r * Math.sin(v), y, cz + r * Math.cos(v)]; }); g.loft([ring(F - .036, .0385), ring(out - .006, .0385), ring(out, .034), ring(out - .001, .027), ring(out - .018, .004)], {uv: (r, u) => q.uv(((a + .5) + [.36, .43, .38, .28, .04][r] * Math.sin(u / 10 * 2 * Math.PI)) * q.w / 4, ((b + .5) + [.36, .43, .38, .28, .04][r] * Math.cos(u / 10 * 2 * Math.PI)) * q.h / 5)}); }
      }
      return;
    }
    if (k.form === 'opensack') {
      // Sacks hung mouth up in a frame, each for a place, as in the sea post office of Oceanic.
      const LX = nx * L, LY = ny * B, q = sheet('mailold'), nu = near ? 16 : 8; g.mat('store/pine-scrubbed');
      for (const x of [-LX / 2, 0, LX / 2]) for (const y of [-LY / 2, LY / 2]) g.box([x - .02, y - .02, -.05], [x + .02, y + .02, H], {step: 9, skip: '-z'});
      for (let j = 0; j <= ny; j++) g.box([-LX / 2 - .02, j * B - LY / 2 - .015, H - .045], [LX / 2 + .02, j * B - LY / 2 + .015, H], {step: 9}); for (let i = 0; i <= nx; i++) g.box([i * L - LX / 2 - .015, -LY / 2, H - .044], [i * L - LX / 2 + .015, LY / 2, H - .002], {step: 9});
      each((i, j, l) => {
        const r = v => rnd(seed, i, j, v), low = .14 + .08 * r(1), fill = .58 + .22 * (r(2) * .5 + .5), ring = (z, a, b) => Array.from({length: nu + 1}, (_, t) => { const w = t / nu * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w), f = 1 + .05 * Math.sin(3 * w + 4 * z + r(3) * 3); return [X(i) + Math.sign(c) * Math.abs(c) ** .6 * a * f, Y(j) + Math.sign(s) * Math.abs(s) ** .6 * b * f, z]; });
        const R = [ring(low, .04, .05), ring(low + .05, .16, .17), ring(low + .28, .195, .205), ring(.68, .175, .185), ring(H + .004, .200, .222)], v = [.05, .15, .45, .72, 1]; g.mat(q.mat); halves(R, (r, u) => q.uv(u * q.w, v[r] * q.h));
        halves([ring(H + .004, .200, .222), ring(H - .10, .164, .174), ring(fill, .148, .156)], (r, u) => q.uv(u * q.w, [1, .85, .6][r] * q.h));
        const s = sheet('letters'), top = ring(fill + .02, .150, .158); g.mat(s.mat); g.loft([top, top.map(() => [X(i), Y(j), fill + .05])], {uv: (r, t) => { const w = t / nu * 2 * Math.PI; return s.uv((.5 + (r ? 0 : .48) * Math.cos(w)) * s.w, (.5 + (r ? 0 : .48) * Math.sin(w)) * s.h); }});
      });
      return;
    }
    if (k.form === 'cask') {
      const st = sheet('staves'), hd = sheet('head'), nu = near ? 18 : 10, V = near ? [0, .07, .25, .5, .75, .93, 1] : [0, .25, .75, 1], R = L / 2;
      each((i, j, l, o) => {
        const [sx, sy, a] = slip(i, j, l), cx = X(i) + sx, cy = Y(j) + sy, z = l * H, r = v => R * (.84 + .16 * (1 - (2 * v - 1) ** 2)) * .985, ring = (q, z) => Array.from({length: nu + 1}, (_, u) => { const t = u / nu * 2 * Math.PI + a * 40; return [cx + q * Math.cos(t), cy + q * Math.sin(t), z]; });
        g.mat(st.mat); halves(V.map(v => ring(r(v), z + v * H)), (y, u) => st.uv(u * st.w, V[y] * st.h));
        if (o.t || near) { g.mat(hd.mat); const y = z + H - (near ? .028 : .012), q = r(1) * .97, e = ring(q, y); g.loft([e, e.map(() => [cx, cy, y])], {uv: (w, u) => { const t = u / nu * 2 * Math.PI; return hd.uv(hd.w / 2 * (1 + (w ? 0 : .97) * Math.cos(t)), hd.h / 2 * (1 + (w ? 0 : .97) * Math.sin(t))); }}); }
        if (near) { g.mat('store/iron-scale'); for (const v of [.045, .23, .77, .955]) g.loft([-.020, .020].map(d => ring(r(v + d / H) + .0025, z + v * H + d)), {}); }
      });
      return;
    }
    if (k.form === 'churn') {
      const seg = near ? 18 : 10; g.mat('store/tin~4');
      each((i, j, l) => { const [sx, sy] = slip(i, j, l), R = L / 2 * .94, tall = H > .5; g.at(at(X(i) + sx, Y(j) + sy, l * H), () => g.turn(tall ? [[R, 0], [R, .05], [R * .96, .06], [R * .9, H * .62], [R * .52, H * .80], [R * .52, H * .9], [R * .72, H * .96], [R * .70, H - .005], [.001, H - .001]] : [[R, 0], [R, H * .88], [R * 1.03, H * .89], [R * 1.03, H * .97], [.001, H - .002]], seg)); });
      return;
    }
    if (k.form === 'roll') {
      const q = sheet('sack'), nu = near ? 14 : 8, r = Math.min(B, H) / 2 * .97;
      each((i, j, l) => { const [sx, sy] = slip(i, j, l), c = [Y(j) + sy, l * H + H / 2], ring = (x, r) => Array.from({length: nu + 1}, (_, u) => { const t = u / nu * 2 * Math.PI; return [X(i) + sx * 3 + x, c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; }), E = [[-L / 2, .001], [-L / 2, r], [L / 2, r], [L / 2, .001]]; g.mat(q.mat); halves(E.map(([x, r]) => ring(x, r)), (e, u) => q.uv([.42, .02, .98, .58][e] * q.w, (.05 + .9 * u) * q.h), {creaseRow: [1, 2]}); });
      return;
    }
    if (k.form === 'meat') {
      // Quarters and carcasses in stockinet, hung by the shank, one tier on the other by chains.
      const q = sheet('meat'), nu = near ? 12 : 8, V = near ? [0, .06, .2, .4, .6, .78, .92, 1] : [0, .12, .45, .8, 1], square = pack === 'BQ' ? .82 : 1, sq = t => Math.sign(t) * Math.abs(t) ** square, fat = v => pack === 'BQ' ? (.52 + .48 * Math.sin(Math.PI * Math.min(1, .2 + v * .72)) ** .6) * (1 - .58 * Math.max(0, (v - .74) / .26) ** 2) /* it narrows to the shank it hangs by */ : .30 + .70 * Math.sin(Math.PI * Math.min(1, .12 + v * .84)) ** .6;
      each((i, j, l) => {
        const [sx, sy] = slip(i, j, l), t0 = rnd(seed, i, j, l) * .5, cx = X(i) + sx * 3, cy = Y(j) + sy * 3, z = l * H, ring = v => Array.from({length: nu + 1}, (_, u) => { const t = u / nu * 2 * Math.PI + t0 * 6, w = .97 + .09 * Math.sin(3 * t + 5 * v + t0 * 9); return [cx + L * .49 * fat(v) * w * sq(Math.cos(t)), cy + B * .5 * fat(v) * w * sq(Math.sin(t)), z + v * (H - .07) * (1 - .04 * t0)]; });
        g.mat(q.mat); halves([...V.map(ring), ring(1).map(() => [cx, cy, z + H - .06])], (r, u) => q.uv(u * q.w, (V[r] ?? 1) * q.h));
        g.mat('store/iron-scale'); g.tube([[cx, cy, z + H - .08], [cx, cy, z + H]], .006, near ? 6 : 3);
      });
      return;
    }
    g.mat(PLAIN[k.form] ?? 'store/pine');
    if (k.form === 'beams') { for (const y of [0, 1]) for (const z of [0, 1]) g.box([-L / 2 + .03 * y, (y - 1) * B / 2 + .006, z * H / 2], [L / 2 - .04 * z, y * B / 2 - .006, (z + 1) * H / 2 - .008], {bevel: near ? .006 : 0, step: 9}); return; }
    if (k.form === 'coil') { each((i, j, l) => { for (let c = 0; c < (near ? 6 : 1); c++) { const h = H / (near ? 6 : 1), z = l * H + c * h; g.at(at(X(i), Y(j), z), () => g.turn([[L * .22, 0], [L * .45, 0], [L * .48, h * .5], [L * .45, h], [L * .22, h], [L * .19, h * .5], [L * .22, 0]], near ? 20 : 12)); } }); return; }
    each((i, j, l) => { const [sx, sy] = slip(i, j, l), e = near ? .006 : .002; g.box([X(i) + sx - L / 2 + e, Y(j) + sy - B / 2 + e, l * H], [X(i) + sx + L / 2 - e, Y(j) + sy + B / 2 - e, (l + 1) * H - e], {bevel: near && k.form === 'ice' ? .012 : 0, step: 9}); });
  },
};
const add = (a, b) => a.map((v, i) => v + b[i]);
import {addMaterial, place as at} from '../core.mjs';
