// The two masts with all that stands on them and hangs from them: nest, lamps,
// bells, ladders, standing rigging with its ends, cargo span, halyards, wireless
// aerial, derrick; and the ensign staff. Every size with its source is in
// crew/briefs/masts.md; the letters there (P, M, I) are the letters here.
//
// Every wire goes through run(), which draws both ends and enters it in WIRES,
// so that a test can ask where each begins and ends.
import {place, add, sub, mul, mix, mix3, dot, cross, len, unit, clamp} from './core.mjs';
import {plan, deckZ, roomOf} from './plan.mjs';
import {signalEye} from './funnels.mjs';
import {foreTop} from './front.mjs';
import {roofOver} from './side.mjs';
import {NEW as WINCHES, half, landing, winch} from './winch-places.mjs';
import {NEW as BRIDGE} from './bridge/switch.mjs';

const TAU = Math.PI * 2, range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
// One colour from the rail to the truck (P), darker than the buff of the funnels: #1545, #1721.
const PAINT = 'store/mast-paint', IRON = 'store/iron-japanned~2', WIRE = 'store/wire-rope', WHITE = 'store/gloss-white', TAR = 'store/rope-tarred', LINE = 'store/rope-manila', SHEAVE = 'store/gunmetal';
const F = plan.poles.fore, M = plan.poles.main;
const RP = 'Titanic rigging plan, yard no. 401', NARA = 'NARA 5722336, profile', STUART = 'Stuart, 10 April 1912';

// ------------------------------------------------------------------- the poles
// Radius by height above the lower band. The mainmast at half tone in st0249, st0333 and
// Stuart, which agree within .05: .82 thick at z 32, .75 at 41, .70 at 44, .57 at 52, .40 at
// 60, .28 at 63 (out/photo-topside/girth.py). NARA's thin line had .10 to .15 less. The
// foremast, .82 at 41 to 45 in st0333 with its derricks beside it, is taken to be the same.
const GIRTH = [[-29, .435], [-18, .412], [-11, .390], [-5, .355], [0, .318], [3, .288], [8.9, .222], [14.6, .143], [17.9, .125], [18.4, .110], [22.6, .050]];
export const radius = (m, z) => { const h = z - m.hounds; for (let i = 1; i < GIRTH.length; i++) if (h <= GIRTH[i][0]) { const [a, b] = [GIRTH[i - 1], GIRTH[i]]; return mix(a[1], b[1], clamp((h - a[0]) / (b[0] - a[0]), 0, 1)); } return .05; };
export const axis = (m, z) => [m.base - (z - m.z0) * m.rake, 0, z];
const UP = unit([-F.rake, 0, 1]); // both masts lean alike
// A frame on the mast at height z: local z up the mast, local x forward.
const onMast = (m, z, turn = 0) => { const X = unit([1, 0, F.rake]), c = Math.cos(turn), s = Math.sin(turn); return {X: [X[0] * c, s, X[2] * c], Y: [-X[0] * s, c, -X[2] * s], Z: UP, o: axis(m, z), flip: false}; };
// A frame along a wire: local z along `dir`.
const alongWire = (o, dir, side = [0, 0, 1]) => { const Z = unit(dir); if (Math.abs(dot(Z, unit(side))) > .97) side = [1, 0, 0]; const X = unit(sub(side, mul(Z, dot(side, Z)))); return {X, Y: cross(Z, X), Z, o, flip: false}; };

// Read again with the cameras of crew/photos. Fore, lower: 48.58 (Stuart), 48.66 (H1712),
// 48.76 (st0386); middle 57.30 and 57.57. Main, lower: 48.92 (st0249), 49.34 (st0386, which
// reads .15 to .2 high), 48.36 (st0395); middle, with the second backstays: 57.73 (st0249).
// Trucks and lean stay: five cameras scatter about them, and only st0386 leans more.
export const BANDS = {fore: [48.60, 57.30, 66.14], main: [48.85, 57.70, 66.42]};
const LOW = 38.40, HOOP = 47.20; // foot band of the mainmast, 38.43 in st0249, was 38.05; hoop of the foremast, 47.21 in Stuart, was 46.85
export const TRUCK = {fore: F.top, main: M.top};

// Steel plates in courses of three strakes, two over the middle band. Laps
// stand .004 proud, as on the funnels, so an edge catches the light.
const COURSES = [21.43, 24.0, 26.3, 28.7, 31.1, 33.4, 35.6, 37.9, 40.2, 42.5, 44.8, 46.6, 48.23, 50.5, 52.7, 54.9, 57.16, 59.4, 61.7, 63.9, 66.14];
// Opening behind the nest: round-ended (P, wreck), .46 x .95.
// The rim: 1.65 over the floor in Stuart, more in st0386; NARA draws 1.47. The photographs hold.
export const NEST = {floor: 35.63, rim: 37.28, stand: 35.80, half: .97, ends: 222.85, back: 222.63, hole: {lo: 35.98, hi: 36.93, wide: .46}};
const DOOR = {lo: 21.62, hi: 23.35, wide: .50};

const slot = (h, z, r) => { const e = h.wide / 2, t = z < h.lo + e ? h.lo + e - z : z > h.hi - e ? z - h.hi + e : 0; return Math.asin(clamp(Math.sqrt(Math.max(0, e * e - t * t)) / r, 0, 1)); };
function shell(g, m, from) {
  const shift = m === F ? 0 : M.hounds - F.hounds, zs = [from, ...COURSES.map(z => z + shift).filter(z => z > from + .4)];
  g.mat(PAINT);
  const at = (a, z, k) => { const r = radius(m, z) + k; return through(onMast(m, z), [r * Math.cos(a), r * Math.sin(a), 0]); };
  for (let c = 1; c < zs.length; c++) {
    const [lo, hi] = [zs[c - 1], zs[c]], n = lo - shift > 57 ? 2 : 3, S = lo - shift > 57 ? 7 : 6, w = TAU / n, a0 = n === 3 ? -Math.PI / 3 : Math.PI / 2;
    const holes = m === F ? [NEST.hole, DOOR].filter(h => h.lo > lo && h.hi < hi) : [];
    for (let k = 0; k < n; k++) {
      const a = a0 + k * w, off = (t, j) => mix(.0025, -.0025, t) + mix(.002, -.002, j), h = k === 0 && holes[0];
      if (h) {
        // The strake with the opening: two sides whose inner edge is the hole.
        const rows = [lo, h.lo, ...range(0, 1, 6).slice(1).map(t => h.lo + h.wide / 2 * (1 - Math.cos(t * Math.PI / 2))), ...range(0, 1, 6).slice(1).map(t => h.hi - h.wide / 2 * (1 - Math.sin(t * Math.PI / 2))), hi];
        for (const s of [1, -1]) g.loft(rows.map(z => { const e = slot(h, z, radius(m, z)); return range(0, 1, 4).map(j => at(s > 0 ? mix(e, w / 2, j) : mix(-w / 2, -e, j), z, off((z - lo) / (hi - lo), .5))); }));
        // Edge of the plate, doubled by a flat bar (I).
        g.tube([...range(0, 1, 28), 0, 1 / 28].map(t => { const q = t * TAU, zz = q < Math.PI ? h.hi - h.wide / 2 + h.wide / 2 * Math.sin(q) : h.lo + h.wide / 2 + h.wide / 2 * Math.sin(q); return at(Math.asin(clamp(h.wide / 2 * Math.cos(q) / radius(m, zz), -1, 1)), zz, .004); }), .013, 5);
      } else g.loft([lo, mix(lo, hi, .5), hi].map((z, i) => range(0, 1, S).map(j => at(a + j * w, z, off(i / 2, j)))));
      // Upright edge and the edge of the course above.
      g.loft([lo, hi].map((z, i) => [.002, -.0025].map(d => at(a + w, z, off(i, 1) + d + .0005))));
    }
    if (c > 1) g.loft([-.0045, .0045].map(d => range(0, 1, 18).slice(0, 18).map(t => at(t * TAU, lo, d))), {closeU: true});
  }
}
const through = (f, p) => add(f.o, add(mul(f.X, p[0]), add(mul(f.Y, p[1]), mul(f.Z, p[2]))));

function pole(g, m) {
  // Teak, painted with the rest (P: no change of tone); truck with two sheaves (B).
  g.mat(PAINT); const z0 = (m === F ? BANDS.fore : BANDS.main)[2];
  g.tube(range(z0, m.top - .10, 6).map(z => axis(m, z)), t => radius(m, mix(z0, m.top - .1, t)), 12);
  g.at(onMast(m, m.top), () => g.turn([[.045, -.14], [.085, -.12], [.095, -.06], [.09, -.02], [.05, 0], [0, .005]], 14));
  g.mat(SHEAVE); g.at(onMast(m, m.top - .32), () => g.tube([[0, -.02, 0], [0, .02, 0]], .052, 10, {caps: true}));
}
// A hoop with a turned edge: every wire takes hold of one.
function band(g, m, z, h = .20, t = .028) { const r = radius(m, z); g.mat(PAINT); g.at(onMast(m, z), () => { g.turn([[r - .01, -h / 2], [r + t, -h / 2], [r + t + .006, -h / 2 + .02], [r + t + .006, h / 2 - .02], [r + t, h / 2], [r - .01, h / 2]], 20); g.box([r + t - .01, -.05, -h / 2 + .01], [r + t + .05, -.03, h / 2 - .01]); g.box([r + t - .01, .03, -h / 2 + .01], [r + t + .05, .05, h / 2 - .01]); g.tube([[r + t + .03, -.07, 0], [r + t + .03, .07, 0]], .014, 6, {caps: true}); }); }

function rivets(g, m, rows) { // [[z, count] …]: rings within reach of an eye
  g.mat(PAINT); for (const [z, n] of rows) for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .85 && z > NEST.hole.lo - .1 && z < NEST.hole.hi + .1) continue; const f = onMast(m, z, a), r = radius(m, z) + .002; g.at(f, () => { const c = g.vertex([r + .008, 0, 0], [1, 0, 0], [0, 0]), v = range(0, 1, 6).slice(0, 6).map(t => g.vertex([r, .013 * Math.cos(t * TAU), .013 * Math.sin(t * TAU)], [.35, .94 * Math.cos(t * TAU), .94 * Math.sin(t * TAU)], [0, .01])); v.forEach((q, j) => g.tri(c, q, v[(j + 1) % 6])); }); }
}

function rungs(g, a, b, side, {wide = .32, pitch = .30, r = .011, stile = .018, stand} = {}) {
  const l = len(sub(b, a)), n = Math.round(l / pitch), h = mul(unit(side), wide / 2);
  g.mat(PAINT);
  for (const s of [1, -1]) g.tube([add(a, mul(h, s)), add(b, mul(h, s))], stile, 5, {caps: true});
  for (let i = 0; i < n; i++) { const p = mix3(a, b, (i + .5) / n); g.tube([sub(p, h), add(p, h)], r, 4); }
  if (stand) for (let t = .4; t < l; t += 1.8) { const p = mix3(a, b, t / l); for (const s of [1, -1]) g.tube([add(p, mul(h, s)), add(add(p, mul(h, s)), stand)], .012, 5); }
}

// -------------------------------------------------------------------- the wires
// `WIRES` is what the test and the systems read. a and b are the two pins.
export const WIRES = [];
const shackle = (g, f, k) => g.at(f, () => { // opens along +z, pin at the origin
  g.tube([[0, -.055 * k, 0], [0, .055 * k, 0]], .014 * k, 6, {caps: true});
  g.tube([[0, -.036 * k, -.01], [0, -.040 * k, .07 * k], [0, -.022 * k, .115 * k], [0, .022 * k, .115 * k], [0, .040 * k, .07 * k], [0, .036 * k, -.01]], .012 * k, 5);
});
const thimble = (g, f, d) => g.at(f, () => { const R = Math.max(.030, d * 1.35); g.tube([[0, 0, R * 3.6], ...range(-.80, .80, 6).map(t => [R * Math.sin(t * Math.PI), 0, R * 1.35 - R * 1.35 * Math.cos(t * Math.PI)]), [0, 0, R * 3.6]], d * .62, 4); });
// The wire doubled back and served with yarn: thick near the eye, thin after 1.2.
const served = (g, p, dir, d, long) => g.tube([.10, .16, .5, .9, 1].map(t => add(p, mul(dir, t < .2 ? t : t * long))), t => t < .05 ? d * .75 : t < .6 ? d * .98 : t < .8 ? d * .86 : d * .52, 6);
// Rigging screw between two pins, 1.04 for a wire of .036 (form B, p. 145).
function screw(g, top, dir, L, k) {
  g.mat(IRON); g.at(alongWire(top, dir), () => {
    for (const e of [0, 1]) { const z = t => e ? L - t : t, bx = (a, b) => g.box([a[0], a[1], Math.min(z(a[2]), z(b[2]))], [b[0], b[1], Math.max(z(a[2]), z(b[2]))]);
      for (const s of [1, -1]) bx([-.030 * k, s * .020 * k, -.03 * k], [.030 * k, s * .036 * k, .15 * k]);
      bx([-.032 * k, -.036 * k, .14 * k], [.032 * k, .036 * k, .19 * k]);
      g.tube([[0, -.05 * k, z(0)], [0, .05 * k, z(0)]], .015 * k, 6, {caps: true});
      g.tube([[0, 0, z(.18 * k)], [0, 0, z(L * .36)]], .017 * k, 7); }
    g.tube([L * .34, L * .345, L * .37, L * .63, L * .655, L * .66].map(z => [0, 0, z]), t => t < .1 || t > .9 ? .022 * k : .035 * k, 8, {caps: true});
    g.tube([[-.05 * k, 0, L * .5], [.05 * k, 0, L * .5]], .012 * k, 6, {caps: true}); // the tommy bar's hole, plugged
  });
}
// Plate on the deck, ship's side or roof, with an eye standing up towards the wire.
function eyeplate(g, p, dir, k, flat = [0, 0, 1]) {
  g.mat(IRON); g.at(alongWire(sub(p, mul(flat, .085 * k)), flat, dir), () => { g.box([-.10 * k, -.06 * k, -.02], [.10 * k, .06 * k, .014], {skip: '-z'}); g.box([-.05 * k, -.012 * k, .01], [.05 * k, .012 * k, .115 * k], {skip: '-z'}); for (const x of [-.075, .075]) for (const y of [-.038, .038]) g.box([(x - .012) * k, (y - .012) * k, .012], [(x + .012) * k, (y + .012) * k, .024], {skip: '-z'}); });
}
// Where a wire leaves a hoop: the pin of its lug, on the side the wire goes to.
const lugAt = (m, z, to, turn) => { const c = axis(m, z), a = turn ?? Math.atan2(to[1] - c[1], to[0] - c[0]), r = radius(m, z) + .034, f = onMast(m, z, a); return {f, r, pin: through(f, [r + .075, 0, -.02])}; };
function lug(g, m, z, to, turn) {
  const {f, r, pin} = lugAt(m, z, to, turn);
  g.mat(IRON); g.at(f, () => { g.box([r - .02, -.014, -.075], [r + .115, .014, .055]); g.box([r - .012, -.045, -.085], [r + .006, .045, .08]); });
  return pin;
}
/** One wire with both ends. from, to: pins. ends: 'screw' has a rigging screw and
 *  an eyeplate at `to`; 'eye' ends in a shackle there; 'plain' in a lashing. */
function run(g, id, from, to, d, {end = 'screw', sag = 0, mat = WIRE, flat, long = 1.2, on, cuts = []} = {}) {
  const dir = unit(sub(to, from)), l = len(sub(to, from)), k = clamp(d / .036, .62, 1.2), L = 1.04 * k;
  WIRES.push({id, a: from, b: to, d, sag, on, end});
  if (end === 'plain') { g.mat(mat); g.tube(range(0, 1, Math.max(4, Math.ceil(l / 5))).map(t => sub(mix3(from, to, t), [0, 0, 4 * sag * t * (1 - t)])), d / 2, d > .015 ? 5 : 4); return; }
  g.mat(IRON); shackle(g, alongWire(from, dir), k);
  g.mat(WIRE); thimble(g, alongWire(add(from, mul(dir, .085 * k)), dir), d); served(g, add(from, mul(dir, .12 * k)), dir, d, long);
  let foot = l;
  if (end === 'screw') { eyeplate(g, to, mul(dir, -1), k, flat); g.mat(IRON); shackle(g, alongWire(to, mul(dir, -1)), k); screw(g, add(from, mul(dir, l - .10 * k - L)), dir, L, k); foot = l - .10 * k - L; }
  else { g.mat(IRON); shackle(g, alongWire(to, mul(dir, -1)), k); foot = l - .085 * k; }
  const p = add(from, mul(dir, foot)); g.mat(WIRE); thimble(g, alongWire(p, mul(dir, -1)), d); served(g, sub(p, mul(dir, .04 * k)), mul(dir, -1), d, long);
  // From the served length to the served length; long wires hang a little.
  const a = .12 * k + long, b = foot - .04 * k - long, n = Math.max(2, Math.ceil((b - a) / 6)), s = t => { const q = (a + (b - a) * t) / l; return 4 * sag * (q * (1 - q)); }, s0 = s(0), s1 = s(1);
  g.tube(range(0, 1, n).map(t => sub(add(from, mul(dir, mix(a - .05, b + .05, t))), [0, 0, s(t) - mix(s0, s1, t)])), d / 2, d > .03 ? 6 : 5);
}

// A wooden block with an iron strop; `n` sheaves (P: lumps on the wires).
function block(g, p, dir, r = .09, n = 1, mat = 'store/teak-dark') {
  const w = .030 * n + .022;
  g.at(alongWire(p, dir, [0, 1, .02]), () => { g.mat(mat); for (let i = 0; i <= n; i++) { const x = mix(-w, w, i / n); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x, 0, 0], flip: false}, () => g.tube([[-.010, 0, 0], [.010, 0, 0]], r, 10, {caps: true})); }
    g.mat(SHEAVE); g.tube([[-w, 0, 0], [w, 0, 0]], r * .80, 10); g.mat(IRON); g.tube([[0, 0, -r * 1.7], [0, r * .7, -r * 1.05], [0, r * 1.03, 0], [0, r * .6, r * .95], [0, 0, r * 1.1], [0, -r * .6, r * .95], [0, -r * 1.03, 0], [0, -r * .7, -r * 1.05], [0, 0, -r * 1.7]], .009, 4); });
}

// Two shrouds with ratlines .35 apart, their ends over the wires (P, st0402),
// and a rail of pins over the screws with the halyards' coils (B).
const SHROUDS = {fore: [[219.408, 11.03], [220.57, 10.854]], main: [[37.238, 12.74], [38.4, 12.759]]};
// The heads of a pair stand .3 apart on the hoop (P, Stuart).
const headTurn = (k, i) => k * (Math.PI / 2 + (i ? -.42 : .42));
const lowBand = m => BANDS[m === F ? 'fore' : 'main'][0];
const shroudsOf = (m, k) => SHROUDS[m === F ? 'fore' : 'main'].map(([x, y], i) => { const f = deckEye('C', x, k * y); return [lugAt(m, lowBand(m), f, headTurn(k, i)).pin, f]; });
// The four pins of the rail over the screws, from the mast's axis outward.
const belay = (m, k) => { const w = shroudsOf(m, k), t = 1.35 / len(sub(w[0][1], w[0][0])), [p, q] = w.map(([a, b]) => mix3(b, a, t)), out = unit(sub(w[1][1], w[0][1])); return [.2, .4, .6, .8].map(u => mix3(sub(p, mul(out, .07)), add(q, mul(out, .07)), u)); };
function rattled(g, id, m, k) {
  const pins = shroudsOf(m, k), d = .036; pins.forEach(([p, f], i) => { lug(g, m, lowBand(m), f, headTurn(k, i)); run(g, `${id} ${i + 1}`, p, f, d, {on: 'deck C', sag: .04}); });
  const [a, b] = pins, l = len(sub(a[1], a[0])), at = (w, t) => mix3(w[1], w[0], t), out = unit(sub(b[1], a[1]));
  for (let s = 1.75; s < l - 1.6; s += .35) {
    const t = s / l, p = at(a, t), q = at(b, t), e = unit(sub(q, p)); g.mat(TAR); g.tube([sub(p, mul(e, .055)), add(q, mul(e, .055))], .0095, 4);
    for (const [c, w] of [[p, a], [q, b]]) { const v = unit(sub(w[0], w[1])); g.tube([sub(c, mul(v, .028)), add(c, mul(v, .028))], d * .5 + .008, 4); }
  }
  const p = at(a, 1.35 / l), q = at(b, 1.35 / l), rail = t => mix3(sub(p, mul(out, .07)), add(q, mul(out, .07)), t), pinsAt = belay(m, k);
  g.mat('store/teak'); g.tube([rail(0), rail(1)], .024, 6, {caps: true});
  const down = unit(sub(a[1], a[0]));
  for (const c of pinsAt) { g.mat('store/brass-dull'); g.tube([-.17, -.13, -.04, .02, .18].map(k => add(c, mul(down, k))), t => t < .3 ? .016 : t < .6 ? .012 : .009, 6, {caps: true});
    g.mat(LINE); const n = unit(cross(down, out)); g.tube(range(0, 1, 18).map(t => { const u = t * 2 * TAU; return add(add(c, mul(n, .035 + .02 * t)), add(mul(down, .13 - .17 * Math.cos(u)), mul(out, .045 * Math.sin(u)))); }), .007, 4); }
}
const flagLine = (g, id, m, side, pin) => { const top = add(axis(m, m.top - .32), [0, side * .05, 0]); for (const k of [0, 1]) run(g, `${id} ${k + 1}`, add(top, [.03 * (k ? 1 : -1), 0, 0]), add(pin, [k * .02, 0, .02]), .009, {end: 'plain', sag: 0, mat: LINE, on: 'pin'}); };
// An arc lamp was hauled up to a block on a stay by a line of two parts (NARA, RP).
// `foot`: the place on the deck or roof where it is made fast, on a cleat with its plate bolted down there.
const CLEAT = .105; // from the deck to the horns
function lampLine(g, id, p, foot) { const to = add(foot, [0, 0, CLEAT]); block(g, sub(p, [0, 0, .16]), [0, 0, -1], .055); g.mat(IRON); shackle(g, alongWire(p, [0, 0, -1]), .6); for (const k of [-1, 1]) run(g, `${id} ${k > 0 ? 'fall' : 'hauling part'}`, sub(p, [k * .05, 0, .18]), add(to, [k * .03, 0, 0]), .010, {end: 'plain', sag: .1, mat: LINE, on: 'cleat'}); g.mat(IRON); g.at(place(...to), () => { g.box([-.09, -.012, -.014], [.09, .012, .014]); for (const x of [-.032, .032]) g.box([x - .011, -.012, -CLEAT + .010], [x + .011, .012, -.010], {skip: '-z+z'}); g.box([-.085, -.035, -CLEAT - .012], [.085, .035, -CLEAT + .012], {skip: '-z'}); for (const [x, y] of [[-.066, -.02], [.066, .02]]) g.box([x - .008, y - .008, -CLEAT + .010], [x + .008, y + .008, -CLEAT + .020], {skip: '-z'});
    // The two parts are belayed round the horns.
    g.mat(LINE); g.tube(range(0, 2, 13).map(t => { const a = t * TAU; return [.062 * Math.cos(a), .020 * Math.sin(a) - .003, .016 + t * .008 + .010 * Math.sin(2 * a)]; }), .006, 3); }); }
const onLine = (a, b, x) => { const t = (x - a[0]) / (b[0] - a[0]); return mix3(a, b, t); };

function bell(g, m, z, out, dia, feet) { // on a hook from the mast (P, wreck); mouth `dia`, `feet` metres high
  const r = radius(m, z), c = axis(m, z), x = c[0] + r + out;
  g.mat(IRON); g.tube([[c[0] + r - .02, 0, z - .16], [c[0] + r + .06, 0, z - .02], [c[0] + r + out * .55, 0, z + .07], [x - .03, 0, z + .05], [x, 0, z - .01], [x, 0, z - .06]], .016, 7, {caps: true});
  g.box([c[0] + r - .015, -.05, z - .26], [c[0] + r + .012, .05, z - .08], {bevel: .005});
  const R = dia / 2, H = feet, o = z - .08 - H;
  g.mat('store/brass-dull'); g.at(place(x, 0, o), () => { g.turn([[R * .90, .0], [R, .004], [R, .02], [R * .90, H * .09], [R * .74, H * .28], [R * .62, H * .52], [R * .57, H * .74], [R * .50, H * .84], [R * .30, H * .90], [0, H * .91]], 24); g.turn([[0, H * .84], [R * .52, H * .72], [R * .56, H * .5], [R * .84, .02], [R * .90, 0]], 20); g.tube([[0, -R * .25, H * .9], [0, -R * .2, H * .99], [0, 0, H * 1.02], [0, R * .2, H * .99], [0, R * .25, H * .9]], .013, 6); });
  g.mat(IRON); g.tube([[x, 0, o + H * .8], [x, 0, o + .03]], .009, 5); g.at(place(x, 0, o + .02), () => g.turn([[0, -.03], [.026, -.012], [.026, .012], [0, .03]], 8));
  g.mat(LINE); g.tube([[x, 0, o - .01], [x + .004, 0, o - .12], [x, .003, o - .30]], t => .007 + .006 * (t > .85), 5, {caps: true});
}

// --------------------------------------------------------------------- the nest
function nest(g) {
  // Half a circle that ends clear of the mast; sky shows between them (P, st0386).
  const {floor: z0, rim: z1, half: R, ends: cx, back} = NEST, N = 22, Aa = Math.PI / 2, arc = (k, z) => range(-Aa, Aa, N).map(t => [cx + (R + k) * Math.cos(t), (R + k) * Math.sin(t), z]);
  g.mat(WHITE);
  g.loft([z0, mix(z0, z1, .5), z1].map(z => arc(0, z))); g.loft([z0, z0 + .4, z0 + .9, z1].map(z => arc(-.008, z)), {flip: true});
  // The rim runs on to the mast as a rail, with a second bar at the knee (I).
  for (const s of [1, -1]) { g.tube([[cx, s * (R - .004), z0], [cx, s * (R - .004), z1]], .018, 7);
    for (const [z, r] of [[z1, .022], [z0 + .78, .014]]) g.tube([[cx, s * (R - .004), z], through(onMast(F, z, s * .95), [radius(F, z) - .01, 0, 0])], r, 7); }
  g.tube(arc(-.004, z1), .024, 8); g.tube(arc(-.004, z0 + .03), .018, 6);
  // Stiffeners inside the plate.
  for (const t of [-.62, 0, .62]) g.tube([z0, z1].map(z => [cx + (R - .02) * Math.cos(t * Aa), (R - .02) * Math.sin(t * Aa), z]), .014, 5);
  // Floor plate, a little wider than the body; seen from the deck it is dark (P).
  const ma = axis(F, z0)[0], mr = radius(F, z0) - .012, poly = [...arc(.05, 0).map(p => [p[0], p[1]]), [back, .44], ...range(.94, -.94, 8).map(t => [ma + mr * Math.cos(t), mr * Math.sin(t)]), [back, -.44]];
  g.fill(poly, ([x, y]) => [x, y, z0], {step: .45}); g.fill(poly, ([x, y]) => [x, y, z0 - .012], {step: .45, flip: true});
  g.loft([z0 - .012, z0].map(z => [...poly, poly[0]].map(p => [p[0], p[1], z])));
  // Angle ring that holds the floor to the mast, riveted (P, wreck).
  g.at(onMast(F, z0), () => { const r = radius(F, z0); g.turn([[r + .002, -.10], [r + .014, -.10], [r + .014, -.018], [r + .085, -.018], [r + .085, -.006]], 20); });
  // Struts from the front edge down to the mast (P, st0386).
  g.mat(PAINT); for (const s of [1, -1]) { const p = [cx + R * Math.cos(.42) - .06, s * R * Math.sin(.42), z0 - .012], zq = z0 - .72, q = through(onMast(F, zq, s * .42), [radius(F, zq), 0, 0]); g.tube([p, q], .022, 7); g.at(onMast(F, zq, s * .42), () => g.box([radius(F, zq) - .01, -.045, -.07], [radius(F, zq) + .016, .045, .07], {bevel: .005})); }
  // "Just two bits of screen behind us", canvas (Fleet, US 5337, 5338): one a
  // side, laced between the end of the plate and the mast. Cut and lacing I.
  for (const s of [1, -1]) {
    const f = z => through(onMast(F, z, s * .95), [radius(F, z) + .012, 0, 0]), e = [cx - .012, s * (R - .004)], out = (u, z) => { const q = f(z), k = .05 * Math.sin(Math.PI * u) * (.6 + .4 * Math.sin(3.1 * (z - z0) + s)) + .026; return [mix(e[0], q[0], u) - k * .75, mix(e[1], q[1], u) + s * k * .66, z - .012 * Math.sin(Math.PI * u) * (z > z1 - .05)]; };
    const rows = [z0 + .03, ...range(z0 + .25, z1 - .25, 5), z1 - .03].map(z => range(0, 1, 6).map(u => out(u, z)));
    g.mat('store/canvas'); g.loft(rows, {flip: s < 0}); g.loft(rows.map(r => r.map(p => [p[0] + .003, p[1] - s * .003, p[2]])), {flip: s > 0});
    g.tube(rows.at(-1), .008, 5); g.tube(rows[0], .008, 5);
    g.mat(LINE); for (const u of [.08, .29, .5, .71, .92]) { const p = out(u, z1 - .06), c = [mix(cx, f(z1)[0], u), mix(s * (R - .004), f(z1)[1], u)]; g.tube([p, [p[0], p[1], z1 + .012], [c[0], c[1], z1 + .028], [c[0] + .02, c[1] - s * .02, z1], p], .004, 4); }
    for (const z of range(z0 + .15, z1 - .2, 5)) { const p = out(.05, z); g.tube([p, [cx + .02, s * (R + .006), z + .02], [cx + .018, s * (R - .03), z + .03], out(.06, z + .05)], .004, 4); }
  }
  // Grating to stand on (B), raised on bearers: in Stuart the men's heads stand
  // some .2 over the rim, and over a rim of 1.65 nobody of 1.70 sees from the plate (I).
  g.mat('store/teak-scrubbed'); const up = NEST.stand - z0 - .044; const inside = x => Math.sqrt(Math.max(0, (R - .06) ** 2 - (x - cx) ** 2));
  for (let x = cx + .02; x < cx + R - .10; x += .085) { const y = inside(x + .02); if (y > .1) g.box([x, -y, z0 + up + .004], [x + .042, y, z0 + up + .040], {step: 1}); }
  for (const y of [-.63, 0, .63]) g.box([cx + .02, y - .03, z0], [cx + inside(cx) * Math.sqrt(1 - (y / R) ** 2) - .05, y + .03, z0 + up + .004], {skip: '-z', step: 1});
  for (let y = -.84; y < .85; y += .21) { const x = cx + Math.sqrt(Math.max(0, (R - .07) ** 2 - y * y)); if (x > cx + .15) g.box([cx + .01, y - .02, z0 + up + .034], [x, y + .02, z0 + up + .044], {skip: '-z', step: 1}); }
  // Grab bars at the opening (P, wreck).
  g.mat(IRON); for (const s of [1, -1]) { const at = (z, k) => { const f = onMast(F, z, s * .86); return through(f, [radius(F, z) + k, 0, 0]); }; g.tube([at(36.0, -.01), at(36.02, .055), at(36.2, .07), at(36.75, .07), at(36.93, .055), at(36.95, -.01)], .013, 6); }
  // Telephone, starboard after corner (q2435): a loud-speaking instrument of navy pattern. Form I.
  // Both hang square to the curved plate, clear of it by their own width: nothing comes through.
  const hung = (a, half, side, z) => { const r = R - .010 - half * half / (2 * R); return place(cx + r * Math.sin(a), side * r * Math.cos(a), z, -side * (Math.PI / 2 + a)); };
  if (!BRIDGE) g.mat('store/brass-dull'), g.at(hung(.176, .125, -1, z0 + 1.18), () => {
    g.box([0, -.12, -.17], [.12, .12, .15], {bevel: .018}); g.tube([[.11, 0, .05], [.17, 0, .05], [.21, 0, .05], [.26, 0, .05]], t => .035 + .055 * t ** 2, 12); g.mat('store/void'); g.tube([[.245, 0, .05], [.247, 0, .05]], .07, 12, {caps: true});
    g.mat('store/brass-dull'); g.tube([[.06, .12, .08], [.06, .15, .08]], .045, 10, {caps: true}); g.tube([[.12, 0, -.09], [.145, 0, -.09]], .02, 8, {caps: true}); g.mat(IRON); g.tube([[.05, 0, -.17], [.03, 0, -.5], [.03, .02, -1.12], [.10, .19, -1.16], [.71, .23, -1.16]], .011, 5);
  });
  // The box for glasses, port after corner; there were none (q11325). Form I.
  g.mat('store/teak'); g.at(hung(.197, .145, 1, z0 + 1.14), () => { g.box([0, -.13, -.12], [.13, .13, .10], {bevel: .008}); g.box([0, -.14, .10], [.145, .14, .118], {bevel: .006}); });
  bell(g, F, 37.81, .30, .39, .37); // its mouth just over the rim (P, Stuart)
}

// ----------------------------------------------------------------------- lamps
// Its lead (runs/bridge.json, el/masthead-light) comes up inside the mast and out of its fore side under the
// bracket, through a gland, into the floor of the lantern. bridge-runs.mjs ends the run with these points.
const HEADLAMP = plan.weatherLights.poles.find(l => l.kind === 'electric')?.z ?? 54.39, LANTERN = axis(F, HEADLAMP)[0] + radius(F, HEADLAMP) + .19;
export const mastheadLead = [[axis(F, HEADLAMP - .90)[0], .10, HEADLAMP - .90], [axis(F, HEADLAMP - .44)[0], .10, HEADLAMP - .44], [LANTERN, 0, HEADLAMP - .30], [LANTERN, 0, HEADLAMP - .19]];
function mastheadLamp(g) {
  const z = HEADLAMP, c = axis(F, z), r = radius(F, z), x = LANTERN; // close to the mast (P, Stuart)
  g.mat(PAINT); g.box([c[0] + r - .04, -.17, z - .21], [x + .15, .17, z - .19], {bevel: .004}); for (const s of [1, -1]) g.tube([[x + .10, s * .13, z - .20], [axis(F, z - .62)[0] + r, s * .06, z - .62]], .012, 5);
  g.box([c[0] + r - .02, -.13, z - .19], [c[0] + r + .06, .13, z + .16], {bevel: .01});
  // The lantern: painted white (P, Stuart: bright over a dark bracket), a ribbed glass over 20 points of the compass, screens at both sides.
  const g0 = 112.5 * Math.PI / 180;
  g.mat(WHITE); g.at(place(x, 0, z - .19), () => { g.turn([[0, 0], [.155, 0], [.155, .06], [.135, .065]], 20); g.turn([[.135, .305], [.165, .31], [.165, .335], [.06, .40], [.055, .43], [0, .435]], 20); g.loft([.06, .31].map(h => range(g0, TAU - g0, 10).map(t => [.140 * Math.cos(t), .140 * Math.sin(t), h]))); g.tube([[-.05, 0, .43], [-.04, 0, .50], [.04, 0, .50], [.05, 0, .43]], .008, 5); for (const s of [1, -1]) { const t = s * g0; g.quad([.13 * Math.cos(t), .13 * Math.sin(t), .05], [.13 * Math.cos(t), .13 * Math.sin(t), 0], [0, 0, .27]); g.quad([.13 * Math.cos(t), .13 * Math.sin(t), .05], [.13 * Math.cos(t), .13 * Math.sin(t), 0], [0, 0, .27], {back: true}); }
    g.lamp([0, 0, .185], [1, .74, .45], 2.6, .03, {feed: 'el/masthead-light'});
    g.mat('store/lamp-glass'); g.loft(range(0, 1, 8).map(k => range(-g0, g0, 14).map(t => { const q = .137 + .006 * (Math.round(k * 8) % 2); return [q * Math.cos(t), q * Math.sin(t), .065 + .24 * k]; }))); });
  g.mat(IRON); g.tube(mastheadLead.slice(1), .010, 6);
  const [a, b] = mastheadLead.slice(1), d = unit(sub(b, a)), face = radius(F, a[2]); g.mat('store/brass-dull'); g.at(alongWire(a.map((v, i) => v + d[i] * (face + .008)), d), () => g.turn([[.030, 0], [.030, .022], [.018, .026], [.018, .040], [.010, .042]], 12)); // gland
}
function dockingLamps(g) { // one a side (P, Stuart); not lit at sea. Height st0395, .2 more than before
  const z = 39.80; for (const s of [1, -1]) { const f = onMast(M, z, s * Math.PI / 2), r = radius(M, z);
    g.at(f, () => { g.mat(PAINT); g.box([r - .02, -.03, -.05], [r + .10, .03, -.02]); g.box([r - .01, -.05, -.10], [r + .012, .05, .06]); g.mat(IRON); g.at({X: [0, 0, -1], Y: [0, 1, 0], Z: [1, 0, 0], o: [r + .10, 0, .10], flip: false}, () => { g.turn([[.02, -.02], [.11, .03], [.155, .11], [.165, .16], [.172, .165], [.172, .18], [.15, .18]], 16); g.mat('store/glass-solid'); g.turn([[.15, .165], [.10, .185], [0, .195]], 14); }); }); }
}

// ------------------------------------------------------------------ the derrick
// Stowed up the mast (P). Its heel pin, the span's eye and the lead block are
// apart from the spar, so that works can swing it later.
// It lies .62 abaft the axis (st0386) and to starboard .09 at the heel, .20 at the head (Stuart, row by row, against the mast beside it).
const spar = t => t < .4 ? mix(.130, .145, t / .4) : mix(.145, .088, (t - .4) / .6); // radius, heel to head (P, Stuart)
const LAY = z => [-.62, mix(-.09, -.20, clamp((z - 26.0) / 19.3, 0, 1))];
const layTurn = z => Math.atan2(LAY(z)[1], LAY(z)[0]), layOff = z => Math.hypot(...LAY(z));
export const DERRICK = (() => { const at = z => through(onMast(F, z), [...LAY(z), 0]), t = layTurn(26.0), side = unit([-Math.sin(t), Math.cos(t), 0]); return {heel: at(26.0), head: at(45.3), span: through(onMast(F, 46.05, layTurn(46.05)), [radius(F, 46.05) + .14, 0, 0]), clamps: [36.85, 44.2], axes: {topping: side, slewing: UP}, winch: [222.8, 1.5]}; })();
// Half a hoop round the after side: the opening behind the nest stays free.
const strap = (g, z) => { const f = onMast(F, z), r = radius(F, z), ring = (k, h) => range(1.75, TAU - 1.75, 14).map(t => [(r + k) * Math.cos(t), (r + k) * Math.sin(t), h]); g.mat(PAINT); g.at(f, () => g.loft([[-.005, -.045], [.018, -.045], [.018, .045], [-.005, .045]].map(([k, h]) => ring(k, h)))); };
function derrick(g) {
  const {heel, head, span, clamps, axes: {topping: side}} = DERRICK, dir = unit(sub(head, heel)), l = len(sub(head, heel)), at = t => add(heel, mul(dir, t)), f = alongWire(heel, dir, sub(axis(F, heel[2]), heel)), by = y => mul(side, y);
  g.mat(PAINT); g.tube([.22, .6, l * .3, l * .55, l * .8, l].map(at), t => spar(t) - (t < .012 ? .02 : 0), 16, {caps: true});
  g.at(f, () => { // gooseneck and its pin (B)
    g.mat(IRON); g.turn([[.09, .16], [.145, .17], [.145, .46], [.130, .47]], 16); g.box([-.05, -.028, -.05], [.05, .028, .24], {bevel: .012}); g.tube([[0, -.09, 0], [0, .09, 0]], .030, 8, {caps: true});
    for (const h of [.75, 1.05]) g.turn([[.125, h], [.146, h + .005], [.146, h + .075], [.125, h + .08]], 16);
    for (const h of [l - .55, l - .14]) { g.turn([[.09, h], [.122, h + .005], [.122, h + .10], [.09, h + .105]], 14); for (const s of [1, -1]) g.box([s * .11 - .012, -.014, h + .02], [s * .19 + .012 * s, .014, h + .085], {bevel: .004}); }
  });
  const r = radius(F, 26.0); // the bracket on the mast
  g.mat(IRON); g.at(onMast(F, 26.0, layTurn(26.0)), () => { for (const y of [-.075, .045]) g.box([r - .03, y, -.06], [layOff(26.0) + .06, y + .03, .06], {bevel: .008}); g.box([r - .04, -.16, -.26], [r + .03, .16, .26], {bevel: .010}); });
  band(g, F, 26.16, .10, .02); band(g, F, 25.84, .10, .02);
  // Clamps: one half a metre under the rim of the nest, one near the head (P, st0386: they bridge the gap).
  for (const z of clamps) { const t = (z - 26.0) / UP[2], k = spar(t / l); g.mat(IRON); g.at(f, () => g.turn([[k - .01, t - .05], [k + .018, t - .045], [k + .018, t + .045], [k - .01, t + .05]], 16)); for (const y of [-.05, .05]) g.at(onMast(F, z, layTurn(z)), () => g.tube([[layOff(z) - k, y, 0], [radius(F, z) - .01, y, 0]], .016, 6)); strap(g, z); }
  // Span: double iron blocks and 2 in wire (RP). Cargo purchase, brought down the spar to the heel block.
  g.mat(IRON); g.at(onMast(F, 46.05, layTurn(46.05)), () => { const q = radius(F, 46.05); g.box([q - .02, -.016, -.07], [q + .17, .016, .07], {bevel: .006}); }); band(g, F, 46.05, .16, .024);
  const sp = add(at(l - .09), mul(f.X, .20)), top = sub(span, [0, 0, .24]), low = add(sp, [0, 0, .20]);
  const v = unit(sub(low, top)); block(g, top, v, .10, 2, IRON); block(g, low, mul(v, -1), .10, 2, IRON);
  for (const y of [-.045, -.015, .015, .045]) run(g, 'derrick/span part ' + (Math.round((y + .045) / .03) + 1), add(top, by(y)), add(low, by(y)), .016, {end: 'plain', on: 'block'});
  const cb = add(at(l - .62), mul(f.X, -.26)), lead = add(at(.92), mul(f.X, -.27)); block(g, cb, [0, 0, 1], .10, 2, IRON); block(g, lead, [0, 0, -1], .10, 1, IRON);
  g.mat(IRON); g.tube([add(at(l - .50), mul(f.X, -.18)), sub(cb, [0, 0, -.16])], .012, 5); g.tube([add(at(1.08), mul(f.X, -.15)), add(lead, [0, 0, .16])], .012, 5);
  for (const [i, y] of [[1, -.03], [2, .03]]) run(g, 'derrick/purchase part ' + i, add(cb, by(y)), add(lead, by(y)), .016, {end: 'plain', on: 'block'});
  // They end where they touch the drums of the two steam winches; the turns are drawn there.
  const {runner, span: haul} = falls(), old = y => [222.8, y, floorAt('B', 222.8) + .77];
  run(g, 'derrick/runner to the winch', runner, WINCHES ? landing('steam-3', runner, floorAt).at : old(1.5), .016, {end: 'plain', on: 'winch'});
  run(g, 'derrick/hauling part of the span', haul, WINCHES ? landing('steam-2', haul, floorAt).at : old(-1.5), .016, {end: 'plain', on: 'winch'});
}
// Where those two wires leave the derrick's lead block and the upper block of its span.
export function falls() {
  const {heel, head, span} = DERRICK, dir = unit(sub(head, heel)), f = alongWire(heel, dir, sub(axis(F, heel[2]), heel));
  return {runner: add(add(add(heel, mul(dir, .92)), mul(f.X, -.27)), [0, .03, -.06]), span: add(sub(span, [0, 0, .24]), [-.06, -.10, 0])};
}

// -------------------------------------------------------------------- the aerial
// Spreaders 6 m long, not the 30 ft of a modern article: 5.76 (after) and 5.98 (forward) in
// st0249; st0386, st0333 and st0395 have ours far too long as well. The after one hangs
// at x 42.8, z 64.9 (st0386, 11 April). The wires keep their share of the length (inferred).
export const AERIAL = {aft: [42.8, 0, 64.9], fore: [213.9, 0, 66.0], sag: 9, half: 3.0, wires: [-2.7, -.9, .9, 2.7], bridle: 1.5,insulators: 90, lead: 156.5, breaks: [98.3, 120]};
const cant = (x, y) => -y / AERIAL.half * mix(.28, .27, clamp((x - AERIAL.aft[0]) / (AERIAL.fore[0] - AERIAL.aft[0]), 0, 1)); // P: port end lower
export const aerialAt = (x, y) => { const {aft, fore, sag} = AERIAL, t = (x - aft[0]) / (fore[0] - aft[0]); return [x, y, mix(aft[2], fore[2], t) - 4 * sag * t * (1 - t) + cant(x, y)]; };
function aerial(s) {
  const {aft, fore, half, wires, insulators, lead, breaks} = AERIAL, trunk = plan.rig.trunk;
  s.part({id: 'upper/aerial', name: 'Wireless aerial', parent: 'upper/mainmast', material: WIRE, evidence: 'British report: four parallel wires fastened to light booms; ends, cant and sag from st0386 and Stuart', status: 'inferred', note: 'Each wire is made in lengths that end where the ship broke, x 98.3 and 120. Length of the spreaders from st0249; spread of the wires on them and thickness inferred.'}, g => {
    for (const [i, y] of wires.entries()) {
      const stops = [aft[0], insulators, ...breaks, lead, fore[0]];
      for (let k = 1; k < stops.length; k++) { const [a, b] = [stops[k - 1], stops[k]], n = Math.max(2, Math.ceil((b - a) / 5)); g.mat(WIRE); g.tube(range(a, b, n).map(x => aerialAt(x, y)), k === 1 ? .005 : .004, 4); WIRES.push({id: `aerial/wire ${i + 1}/${k}`, a: aerialAt(a, y), b: aerialAt(b, y), d: .008, on: k === 1 ? 'spreader' : 'aerial', path: range(a, b, n).map(x => aerialAt(x, y))}); }
      g.mat('store/ebonised'); for (const x of [insulators, fore[0] - .7]) { const p = aerialAt(x - .22, y), q = aerialAt(x + .22, y); g.tube([p, mix3(p, q, .1), mix3(p, q, .5), mix3(p, q, .9), q], t => t % 1 ? .021 : .010, 7, {caps: true}); }
    }
    for (const [end, m, name] of [[aft, M, 'after'], [fore, F, 'forward']]) {
      const e = y => [end[0], y, end[2] + cant(end[0], y)];
      g.mat('store/pine-varnished'); g.tube([-half, -half * .5, 0, half * .5, half].map(e), t => .030 + .022 * Math.sin(Math.PI * t), 10, {caps: true});
      g.mat(IRON); for (const y of [...wires, -AERIAL.bridle, AERIAL.bridle]) { const p = e(y); g.tube([[p[0], y - .02, p[2]], [p[0], y + .02, p[2]]], .050, 8, {caps: true}); }
      // Bridle, halyard and its block on the mast.
      const z = (m === F ? BANDS.fore : BANDS.main)[2] + .95, sheave = through(onMast(m, z, end[0] > axis(m, z)[0] ? 0 : Math.PI), [radius(m, z) + .13, 0, 0]), pull = unit(sub(sheave, end)), eye = add(end, mul(pull, m === F ? 1.1 : 2.2));
      band(g, m, z, .09, .016); block(g, sheave, mul(pull, -1), .075);
      for (const y of [-AERIAL.bridle, AERIAL.bridle]) run(g, `aerial/bridle ${name} ${y > 0 ? 'port' : 'starboard'}`, eye, e(y), .012, {end: 'plain', on: 'spreader'});
      g.mat(IRON); g.at(alongWire(eye, pull), () => g.tube(range(0, 1, 10).map(t => [.04 * Math.cos(t * TAU), 0, .04 * Math.sin(t * TAU)]), .008, 5));
      run(g, `aerial/halyard ${name}`, eye, sheave, .012, {end: 'plain', on: 'block'});
      run(g, `aerial/fall ${name}`, add(sheave, [0, -.03, -.05]), belay(m, -1)[2], .012, {end: 'plain', mat: LINE, on: 'pin'});
      for (const k of [-1, 1]) run(g, `aerial/steadying line ${name} ${k > 0 ? 'port' : 'starboard'}`, e(k * half), belay(m, k)[3], .010, {end: 'plain', mat: LINE, sag: .5, on: 'pin'});
    }
    // Down-lead: the four gather on a stay that ends on the roof, and enter the trunk (NARA; modern article).
    // The roof is .07 over the read end; a sleeve of ebonite stands on it. Form I.
    const top = [trunk[0], trunk[1], trunk[2] + .42], knot = [trunk[0] - .75, trunk[1], trunk[2] + 1.9];
    g.mat('store/ebonised'); g.at(place(trunk[0], trunk[1], trunk[2] + .06), () => g.turn([[.11, 0], [.11, .02], [.05, .035], [.042, .12], [.056, .135], [.040, .15], [.036, .24], [.050, .255], [.034, .27], [.026, .36], [0, .365]], 12));
    for (const [i, y] of wires.entries()) run(g, `aerial/lead ${i + 1}`, aerialAt(lead, y), knot, .008, {end: 'plain', sag: .6, on: 'knot'});
    g.mat('store/ebonised'); g.tube([add(knot, [-.10, 0, .19]), knot, add(knot, [.10, 0, -.19])], .024, 7, {caps: true});
    run(g, 'aerial/lead into the trunk', knot, top, .012, {end: 'plain', on: 'trunk'});
  });
}

// --------------------------------------------------------------- the ensign staff
// Lean 23.5: st0386 24, Stuart 23 to 25, st0395 21. It passes the top of the rail .4 inside it (P st0386, st0395).
export const STAFF = {foot: [-8.24, 0], head: [-11.24, 6.9]};
function staff(g) {
  const z = deckZ('B', -8.4), a = [STAFF.foot[0], 0, z], b = [STAFF.head[0], 0, z + STAFF.head[1]], v = unit(sub(b, a)), at = t => mix3(a, b, t);
  g.mat('store/teak'); g.tube([0, .25, .5, .8, .985].map(at), t => mix(.060, .032, t), 12, {caps: true}); g.at(alongWire(at(.985), v), () => g.turn([[.032, 0], [.055, .02], [.066, .055], [.05, .09], [0, .10]], 8));
  // Socket on the deck and a clamp at the rail (NARA: it goes through there). Form I.
  g.mat(IRON); g.box([a[0] - .16, -.13, z - .01], [a[0] + .14, .13, z + .022], {bevel: .006}); g.tube([a, at(.05)], .076, 12); g.tube([at(.195), at(.21)], .078, 12, {caps: true}); 
  // One flat stay aft to the top of the rail and a clip round it. No legs to the sides: st0395 shows clear sky there. The stay itself is hidden by the rail (I).
  // The rail's foot is .27 over deckZ('B', -8.5) and its top bar .92 over that (hull.mjs): the clip goes with the sheer.
  const rail = deckZ('B', -8.5) + .27 + .92, q = at((rail - z) / STAFF.head[1]); g.tube([at((rail - .055 - z) / STAFF.head[1]), at((rail + .055 - z) / STAFF.head[1])], .074, 12, {caps: true}); g.box([-9.07, -.025, rail - .01], [q[0] - .04, .025, rail + .01], {bevel: 0}); g.tube([[-9.09, -.035, rail], [-9.09, .035, rail]], .034, 8, {caps: true});
  const c = at(.22), top = add(at(.965), [0, .045, 0]); g.box([c[0] - .015, .055, c[2] - .09], [c[0] + .015, .085, c[2] + .09], {bevel: .005});
  for (const k of [0, 1]) run(g, `ensign/halyard ${k + 1}`, add(top, [0, k * .02, 0]), [c[0], .075 + k * .012, c[2]], .008, {end: 'plain', mat: LINE, on: 'cleat'});
}

// ------------------------------------------------------------ what the ship calls
// The laid forecastle follows the photograph, a little above the plan (front.mjs).
const floorAt = (d, x, y = 0) => d === 'B' && x > 220.8 ? foreTop(x) - .12 : deckZ(d, x, y);
const deckEye = (d, x, y) => [x, y, floorAt(d, x, y) + .10];
const pair = (y, draw) => { for (const s of [-1, 1]) draw(s, s < 0 ? 'starboard' : 'port', s * y); };

export function foremast(s) {
  WIRES.length = 0;
  s.part({id: 'front/foremast', name: 'Foremast', parent: 'front/well-deck', material: PAINT, evidence: `${NARA}; ${STUART}; st0386; st0388`, status: 'measured', note: 'crew/briefs/masts.md. Strakes and laps from a modern book; the one colour is seen, its hue is inferred.'}, g => {
    shell(g, F, F.z0); pole(g, F); for (const z of BANDS.fore) band(g, F, z); band(g, F, 37.91, .14, .022); band(g, F, HOOP, .10, .02);
    g.mat(IRON); for (const a of [0, Math.PI / 2, -Math.PI / 2]) g.at(onMast(F, HOOP, a), () => { const r = radius(F, HOOP); g.box([r, -.012, -.05], [r + .13, .012, .05], {bevel: .005}); g.tube([[r + .085, -.03, 0], [r + .085, .03, 0]], .014, 6, {caps: true}); });
    rivets(g, F, [[24.75, 20], [26.24, 20], [26.36, 20], [35.45, 22], [37.80, 20], [38.02, 20]]);
    // Coat round the foot at the forecastle deck. Form I.
    const z = floorAt('B', 224.35), c = axis(F, z), r = radius(F, z); g.mat(PAINT); g.at(place(c[0], 0, z), () => g.turn([[r + .10, -.02], [r + .10, .015], [r + .024, .02], [r + .018, .16], [r - .02, .17]], 20));
    // Collar under deck B, where the opening shows from the space below. Form I.
    { const u = deckZ('B', 224.35) - .1, k = axis(F, u), q = radius(F, u); g.at(place(k[0], 0, u), () => g.turn([[q - .02, -.06], [q + .12, -.03], [q + .12, .004]], 24)); }
    // Inside, seen through the opening: the plates from behind and the ladder.
    const lo = 33.8, hi = 38.6; const H = NEST.hole, cut = [lo, H.lo, ...range(0, 1, 6).slice(1).map(t => H.lo + H.wide / 2 * (1 - Math.cos(t * Math.PI / 2))), ...range(0, 1, 6).map(t => H.hi - H.wide / 2 * (1 - Math.sin(t * Math.PI / 2))), hi];
    g.mat(PAINT); g.loft(cut.map(q => { const r = radius(F, q) - .012, e = slot(H, q, r + .012); return range(e, TAU - e, 20).map(t => through(onMast(F, q), [r * Math.cos(t), r * Math.sin(t), 0])); }), {flip: true});
    g.mat('store/void'); g.at(onMast(F, lo), () => g.turn([[radius(F, lo) - .013, 0], [0, 0]], 12)); g.at(onMast(F, hi), () => g.turn([[0, 0], [radius(F, hi) - .013, 0]], 12));
    const li = q => add(axis(F, q), [-.20, 0, 0]); rungs(g, li(lo), li(37.4), [0, 1, 0], {wide: .28, r: .010, stile: .014});
    // Outside, from the hounds to the lamp, on the starboard side.
    const lo2 = BANDS.fore[0] + .15, hi2 = 56.1, side = q => add(axis(F, q), [0, -radius(F, q) - .14, 0]); rungs(g, side(lo2), side(hi2), [1, 0, 0], {wide: .30, stand: [0, .16, 0]});
    // No bell at the foot: Stuart, st0386 and bow-port, all Titanic, have clear sky before the mast there. The
    // wreck has one .635 across lying by it; where that hung is not known (stuart#41, broadside#51; the lead's word).
    mastheadLamp(g);
    door(g);
  });
  s.part({id: 'front/nest', name: 'Crow\u2019s nest', parent: 'front/foremast', material: WHITE, evidence: `${NARA} for floor, rim and depth; ${STUART}; st0386; st0388; wreck photograph; British inquiry q2435, q11325`, status: 'measured', note: 'Half-round, open behind to the mast. Telephone to starboard, box for glasses to port, as the lookouts said; their form is inferred.'}, nest);
  s.part({id: 'front/mast-stays', name: 'Shrouds, stays and halyards of the foremast', parent: 'front/foremast', material: WIRE, evidence: `${NARA}; ${RP}, for the wires; ${STUART}; st0386`, status: 'measured', note: 'Ends after photographs taken on deck and a modern book. Patterns of screws and shackles inferred.'}, g => {
    pair(1, (k, side) => rattled(g, `foremast/shroud ${side}`, F, k));
    pair(1, (k, side) => { const f = deckEye('B', 222.0, k * 11.55); run(g, `foremast/lower stay ${side}`, lug(g, F, 37.91, f), f, .036, {on: 'deck B'}); flagLine(g, `foremast/flag halyard ${side}`, F, k, belay(F, k)[0]); });
    const f = deckEye('B', 248.4, 0); run(g, 'foremast/inner stay', lug(g, F, BANDS.fore[0], f), f, .044, {on: 'deck B', sag: .12});
  });
}
// The rest of the forward rigging. The stem head's eye stands at rail height (P).
const STEM = [259.15, 0, 26.45], onRoof = x => deckZ('boat', x) + roofOver(x); // the canvas over the officers' house, wheelhouse and bridge
export function foreRigging(s) {
  s.part({id: 'upper/fore-rigging', name: 'Upper stays of the foremast', parent: 'front/foremast', material: WIRE, evidence: `${NARA}; ${RP}; ${STUART} for the stem head and the lamp block; st0386 for the cargo span`, status: 'measured'}, g => {
    const outer = lug(g, F, BANDS.fore[1], STEM), head = lug(g, F, BANDS.fore[2], STEM), to = [STEM[0], 0, STEM[2] - .10];
    run(g, 'foremast/outer stay', outer, to, .036, {on: 'stem', sag: .2, flat: [-1, 0, 0]}); run(g, 'foremast/head stay', head, STEM, .024, {on: 'stem', sag: .25, flat: [-1, 0, 0]});
    g.mat(IRON); const z = floorAt('B', 259.0); g.tube([[259.25, 0, z - .05], [259.24, 0, STEM[2] + .12]], .05, 9, {caps: true});
    pair(1, (k, side) => { for (const [n, x, y, i, d] of [[1, 205.668, 12.44, 2, .024], [2, 206.077, 12.40, 1, .032]]) { const f = deckEye('C', x, k * y); run(g, `foremast/after stay ${n} ${side}`, lug(g, F, BANDS.fore[i], f), f, d, {on: 'deck C', sag: .1}); } });
    const sig = lug(g, F, BANDS.fore[1], signalEye); run(g, 'foremast/signal stay', sig, signalEye, .024, {end: 'eye', on: 'funnel 1', sag: .25});
    for (const [n, x, y] of [[1, 195.8, 2.9], [2, 201.05, -2.9]]) { const p = onLine(sig, signalEye, x); lampLine(g, `foremast/signal halyard ${n}`, sub(p, [0, 0, .20]), [Math.min(x, 201.6), y, onRoof(x)]); }
    const arc = onLine(sig, signalEye, 211.4); lampLine(g, 'foremast/arc-lamp halyard aft', sub(arc, [0, 0, .20]), [213.6, 3.4, floorAt('C', 213.6, 3.4)]);
    // P st0386: from the outer stay forward and down to the foot of the inner stay; from the head stay aft and down to x 230. Which side of the deck: I.
    lampLine(g, 'foremast/arc-lamp halyard forward', onLine(outer, to, 240.9), [247.2, -1.78, floorAt('B', 247.2, -1.78)]);
    lampLine(g, 'foremast/upper halyard forward', onLine(head, STEM, 239.9), [230.0, 1.2, floorAt('B', 230.0, 1.2)]);
    // Cargo span: mast, ring, bridge (P st0386, RP); from the ring's two blocks one fall is made
    // fast abaft hatch 2 and two abaft hatch 3 (P st0386 for their run; Stuart, that they hang near the middle).
    // Those of hatch 3 were .75 out, in the beds of the winches. Before the beds the coaming is in the way of the
    // fall: so they stand between the two beds, whose inner edges are .58 from the middle line.
    const no1 = winch('cargo-1'), abaft = no1.x + half(no1) - .05;
    const ring = [212.3, 0, 33.8], xb = roomOf('navigation-bridge').b + .1, br = [xb, 0, onRoof(xb) + .085], d = .028;
    run(g, 'foremast/cargo span', lug(g, F, BANDS.fore[1] - .30, ring), ring, d, {end: 'eye', on: 'ring'}); band(g, F, BANDS.fore[1] - .30, .12, .022);
    run(g, 'foremast/cargo span aft', ring, br, d, {on: 'bridge roof', long: .8}); for (const [n, x, y, u] of [['hatch 2', 215.45, .6, .2], ['hatch 3 port', abaft, .30, -.12], ['hatch 3 starboard', abaft, -.30, -.12]]) { const f = deckEye('C', x, y), t = [ring[0] + u, 0, ring[2] - .34]; eyeplate(g, f, sub(t, f), .7); run(g, `foremast/cargo fall ${n}`, t, f, .022, {end: 'eye', on: 'deck C', long: .5}); }
    g.mat(IRON); g.at(place(...ring), () => g.tube(range(0, 1, 14).map(t => [.085 * Math.cos(t * TAU), 0, .085 * Math.sin(t * TAU)]), .017, 6)); for (const [u, n] of [[.2, 1], [-.12, 2]]) { const c = [ring[0] + u, 0, ring[2] - .25], e = [ring[0] + u * .2, 0, ring[2] - .075]; block(g, c, sub(c, e), .10, n, IRON); }
  });
}
function door(g) { // into the mast from the forecastle spaces on C deck (BR): shut. Form I.
  const h = DOOR, r = radius(F, h.lo), at = (y, z, k) => { const e = Math.asin(clamp(y / r, -1, 1)); return through(onMast(F, z), [(r + k) * Math.cos(e), (r + k) * Math.sin(e), 0]); };
  g.mat(PAINT); g.loft(range(h.lo - .02, h.hi + .02, 6).map(z => range(-.27, .27, 6).map(y => at(y, z, .010)))); for (const y of [-.27, .27]) g.tube([at(y, h.lo - .02, .008), at(y, h.hi + .02, .008)], .010, 5); for (const z of [h.lo - .02, h.hi + .02]) g.tube(range(-.27, .27, 6).map(y => at(y, z, .008)), .010, 5);
  g.mat(IRON); for (const z of [h.lo + .3, h.hi - .3]) g.tube([at(-.27, z - .06, .022), at(-.27, z + .06, .022)], .018, 7, {caps: true}); g.tube([at(.20, 22.5, .01), at(.20, 22.5, .06), at(.06, 22.5, .065)], .012, 6, {caps: true});
}

export function mainmast(s) {
  s.part({id: 'upper/mainmast', name: 'Mainmast', parent: 'deck/C', material: PAINT, evidence: `${NARA}; ${STUART}; st0386; st0395`, status: 'measured', note: 'crew/briefs/masts.md. Strakes and laps from a modern book; the one colour is seen, its hue is inferred.'}, g => {
    shell(g, M, M.z0); pole(g, M); for (const z of BANDS.main) band(g, M, z); band(g, M, LOW, .14, .022);
    rivets(g, M, [[23.4, 20], [26.44, 20], [26.56, 20]]); dockingLamps(g);
    for (const d of ['B', 'A']) { const z = deckZ(d, 42.8), c = axis(M, z), r = radius(M, z); g.mat(PAINT); g.at(place(c[0], 0, z), () => g.turn([[r + .10, -.02], [r + .10, .015], [r + .024, .02], [r + .018, .16], [r - .02, .17]], 20)); }
    // Iron ladder on the fore side from the deck to the docking lamps (B).
    const at = q => add(axis(M, q), [radius(M, q) + .15, 0, 0]); rungs(g, at(deckZ('A', 42.8) + .35), at(40.6), [0, 1, 0], {wide: .30, stand: [-.17, 0, 0]});
  });
}
export function mainRigging(s) {
  s.part({id: 'upper/rigging', name: 'Rigging of the mainmast', parent: 'upper/mainmast', material: WIRE, evidence: `${NARA}; ${RP}, for the wires; ${STUART}; st0386; st0402`, status: 'measured', note: 'Foot of the second backstay taken on C deck: the profile cannot say. Ends as at the foremast.'}, g => {
    pair(1, (k, side) => rattled(g, `mainmast/shroud ${side}`, M, k));
    pair(1, (k, side) => {
      const to = (name, z, d, x, y, r, sag = .1) => { const f = deckEye(d, x, k * y); run(g, `mainmast/${name} ${side}`, lug(g, M, z, f), f, r, {on: 'deck ' + d, sag}); };
      to('lower stay', LOW, 'B', 40.308, 12.85, .036); to('backstay 1', BANDS.main[2], 'C', 36.956, 12.649, .024); to('backstay 2', BANDS.main[1],'C', 36.12, 12.65, .032);
      flagLine(g, `mainmast/flag halyard ${side}`, M, k, belay(M, k)[0]);
    });
    // The upper two pass a stanchion and the steam pipe of funnel 4: a little to starboard. The profile cannot say.
    for (const [n, z, x, y, top, d] of [['1', BANDS.main[0], 56.6, 0, ROOF.entrance, .044], ['2', BANDS.main[1], 71.75, -.12, ROOF.games, .036], ['3', BANDS.main[2], 72.2, -.32, ROOF.games, .024]]) { const f = [x, y, top(x) + .16]; run(g, 'mainmast/fore stay ' + n, lug(g, M, z, f), f, d, {on: 'roof', sag: .15}); }
    const f = deckEye('B', 5.481, 0), a = lug(g, M, BANDS.main[2], f); run(g, 'mainmast/after stay', a, f, .024, {on: 'deck B', sag: .25});
    // Made fast forward of the jibs of the poop cranes, which lie athwart there (cargo).
    lampLine(g, 'mainmast/arc-lamp halyard', onLine(a, f, 21.5), [21.35, -1.3, floorAt('B', 21.35, -1.3)]);
  });
}
// Tops of the second-class entrance and of the store on the smoking-room roof, NARA boat deck and profile.
const roofOf = id => x => { const r = plan.houses.boat.roofs.find(t => t.id === id); return deckZ('boat', x) + r.rise; };
export const ROOF = {entrance: roofOf('second-house'), games: roofOf('games-store')};

export function mastsAft(s) {
  mainmast(s); mainRigging(s); foreRigging(s); aerial(s);
  s.part({id: 'upper/derrick', name: 'Cargo derrick on the foremast', parent: 'front/foremast', material: PAINT, evidence: `${STUART}, st0386, st0388: stowed up the mast; ${RP}, 64 ft for 6 tons`, status: 'measured', note: 'The iron at heel and head inferred. Pins and blocks stand apart from the spar so that it can be made to work.'}, derrick);
  s.part({id: 'upper/ensign-staff', name: 'Ensign staff', parent: 'deck/B', material: 'store/teak', evidence: `st0386, st0395 and ${STUART} for place, lean and height; ${NARA} draws it farther aft and flatter`, status: 'measured'}, staff);
}
