// How a wooden boat of the ship is drawn: the 30 ft lifeboat and the cutter are
// one pattern in two sizes. Sizes, sources and what is inferred:
// crew/props/lifeboat.md. Lines: _lifeboat.mjs. Plates and paint: lifeboat.py.
//
// Bow +x, port +y, z up from the foot of the keel. Covered as by day, or open;
// open, its oars are stowed or, with `rowing`, in their crutches with the rudder
// and tiller shipped.
import {place} from '../core.mjs';
import {works} from '../works.mjs';
import {BOATS, Lines, PLANK, HALF, STEM, side, run, cap, board, plate, forged, smooth, ringOf, evenly, add, sub, mul, cross, unit, clamp, mix, mix3, RAD, TAU} from './_lifeboat.mjs';

export function build(kind, about) {
// Lengths along the boat were set down for the 30 ft boat; S brings them to this one.
const B = new Lines(BOATS[kind]), K = B.keel, END = B.L / 2, S = B.L / BOATS.lifeboat.L, RIBS = 2 * Math.round(B.L / .2286 / 2); // ribs 9 in apart
const FORM = {
  near: {us: evenly(-1, 1, RIBS), skip: 1, ropes: 6, loop: 10, small: 10, ribs: 1, rove: true, gear: true, tie: 6, letters: true, fold: 16},
  plain: {us: evenly(-1, 1, RIBS / 2), skip: 2, ropes: 4, loop: 8, small: 6, ribs: 1, rove: false, gear: true, tie: 3, letters: true, fold: 8},
  far: {us: evenly(-1, 1, 10), skip: 4, ropes: 3, loop: 3, small: 4, ribs: 4, rove: false, gear: false, tie: 0, letters: false, fold: 4},
};
const WHITE = 'store/gloss-white~1',BROWN = 'store/brown-paint', PINE = 'store/pine-varnished', BARE = 'store/pine~1' /* planks within, oiled at most: inferred */, ELM = 'store/oak-pale', ZINC = 'store/galvanised', COPPER = 'store/copper-dull', ASH = 'store/ash', LINE = 'store/rope-tarred', MANILA = 'store/rope-manila', CLOTH = 'store/canvas-painted' /* as white in Rau and st0394 as the paint beside it */, IRON = 'store/iron-scale';

// --- the disengaging gear -----------------------------------------------------------
// One shaft along the keel, a lever amidships, a crank and rod to a bent lever
// under each hook: when the lever goes over, both hooks draw back from their
// rings together. Forms after the patent of Wilson and Pirrie, 503,637, scaled by
// PX; the report names Murray's gear, of which no drawing is found.
const PX = .14 / 168, HX = B.hooks, QZ = B.seat(HX) - 75 * PX, ARM = 168 * PX, CX = HX - (S < 1 ? .32 : .49), SZ = K + .28, CR = S < 1 ? .066 : .075, UP = 62, LEVER = B.lever;
const pinA = e => [e * CX, CR * Math.cos(UP * RAD), SZ + CR * Math.sin(UP * RAD)], pinB = e => [e * (HX - ARM), 0, QZ - 15 * PX];
const RING = [HX + 10 * PX, QZ + 110 * PX]; // where the bar of the ring lies in the hook: x, z

// --- oars in their crutches: two to a thwart, all but the endmost thwarts -------
const OAR = B.oar, INBOARD = .98 * B.B / 2.769, CRUTCH = .085;
const PULL = B.thwarts.slice(1, -1).flatMap(x => [1, -1].map(s => { const u = B.u(x - .34), p = B.at(u, 1); return {x: x - .34, s, y: p[1] - .012, z: p[2] + CRUTCH}; }));
const PLUG = .95 * S, TOP = B.thwarts[0], HEAD = 1.12 * (B.D + B.aft) / 1.389; // the drain; the endmost thwart; upper brace of the rudder
const circle = f => evenly(0, 360, 24).map(a => [a, f(a * RAD)]);

const parts = {
  shaft: {turn: [-1, 0, 0], at: [0, 0, SZ]},
  'hook-fore': {turn: [0, -1, 0], at: [HX, 0, QZ]}, 'hook-aft': {turn: [0, 1, 0], at: [-HX, 0, QZ]},
  'rod-fore': {rod: [['shaft', pinA(1)], ['hook-fore', pinB(1)]]}, 'rod-aft': {rod: [['shaft', pinA(-1)], ['hook-aft', pinB(-1)]]},
  rudder: {turn: unit([-.24, 0, B.D + B.aft]), at: [-END + .24 - .034, 0, 0]},
  plug: {slide: [0, 0, 1]},
  stroke: {turn: [0, 0, 1], at: [0, 0, 1], hidden: true},
}, links = [{name: 'rod to the fore hook', rod: ['shaft', 'hook-fore'], pins: [pinA(1), pinB(1)]}, {name: 'rod to the after hook', rod: ['shaft', 'hook-aft'], pins: [pinA(-1), pinB(-1)]}];
PULL.forEach(({x, s, y, z}, i) => {
  const k = i + 1, at = [x, s * y, z];
  parts['swing-' + k] = {turn: [0, 0, -s], at, hidden: true}; parts['oar-' + k] = {turn: [-s, 0, 0], at, on: 'swing-' + k};
  links.push({name: 'sweep ' + k, cam: ['stroke', 'swing-' + k], law: circle(a => 33 * Math.sin(a)), round: true}, {name: 'dip ' + k, cam: ['stroke', 'oar-' + k], law: circle(a => 5.5 * (1 - Math.cos(a))), round: true});
});
// All of it rides on the hull, which the falls and then the sea carry: launch.mjs.
parts.hull = {slide: [0, 0, 1], still: 'the whole boat: the falls and the sea carry her, launch.mjs'}; for (const [k, q] of Object.entries(parts)) if (k !== 'hull' && !q.rod && !q.on) q.on = 'hull';
const gear = works({
  driver: {part: 'shaft', unit: 'degrees', from: 0, to: 50, rest: 0, secs: .8, by: 'the lever amidships, thrown over when the boat is afloat'},
  drives: {
    steer: {part: 'rudder', unit: 'degrees', from: -35, to: 35, rest: 0, secs: 4, by: 'the tiller'},
    plug: {part: 'plug', unit: 'metres', from: 0, to: .14, rest: 0, secs: 1, by: 'hand'},
    row: {part: 'stroke', unit: 'turns', from: 0, to: 1, rest: 0, secs: 2.6, runs: 23, by: 'the men at the oars'},
  },
  parts, links,
  touch: [
    ...[1, -1].flatMap(e => { const n = e > 0 ? 'fore' : 'aft'; return [
      ['hook-' + n, 'hull', 'its pin, plate and lugs', {at: [e * HX, 0, QZ + .05], r: .20}], ['rod-' + n, 'shaft', 'crank pin', {at: pinA(e), on: 'shaft', r: .05}],
      ['rod-' + n, 'hook-' + n, 'pin', {at: pinB(e), on: 'hook-' + n, r: .05}]]; }),
    ...[-CX - .06, ...B.thwarts, CX + .06].map(x => ['shaft', 'hull', 'bearing', {at: [x, 0, SZ], r: .09}]),
    ['rudder', 'hull', 'pintles', {at: [-END + .10, 0, .7], r: 1.1}], ['plug', 'hull', 'its hole', {at: [PLUG, .061, K + .03], r: .05}],
    ...PULL.map(({x, s, y, z}, i) => ['oar-' + (i + 1), 'hull', 'crutch', {at: [x, s * y, z], r: .12}]),
  ],
});

// --- places for all she is certified for ---------------------------------------
// `turn` is the way he looks: 0 to the bow, a quarter turn to port. First the
// side benches, the thwarts and the ends, and the rest on the bottom boards
// between the thwarts. Which is whose is inferred.
const SEATS = (() => {
  const out = [], put = (on, x, y, z, turn) => { if (out.length < B.people) out.push({on, at: [x, y, z].map(v => +v.toFixed(3)), turn: +turn.toFixed(3)}); }, {benches, across} = B.sit, far = TOP + .30;
  for (const s of [1, -1]) for (let i = 0; i < benches; i++) { const x = mix(-far, far, i / (benches - 1)); put('bench', x, s * (B.bench(x) + .20), B.seat(x), -s * Math.PI / 2); }
  B.thwarts.forEach((x, k) => { const n = across[k]; for (let i = 0; i < n; i++) put('thwart', x, (i - (n - 1) / 2) * .46, B.seat(x), Math.PI); });
  for (const e of [1, -1]) for (const x of [TOP + .30, TOP + .75 * S]) put('end', e * x, 0, B.seat(x), e > 0 ? Math.PI : 0);
  for (let b = 0; b < B.thwarts.length - 1; b++) { const x = (B.thwarts[b] + B.thwarts[b + 1]) / 2; for (const y of [-.42, 0, .42]) put('bottom', x + (y ? 0 : .30), y, K + .21, y ? (y > 0 ? -1 : 1) * Math.PI / 2 : Math.PI); }
  return out;
})();

const joints = {
  'hook-fore': [RING[0], 0, RING[1]], 'hook-aft': [-RING[0], 0, RING[1]], keel: [0, 0, 0],
  'gripe-fore': [2.3 * S, 0, 0], 'gripe-aft': [-2.3 * S, 0, 0], painter: [END - .25, 0, B.sheer(.95) - .1], helm: [-3.70 * S, 0, B.seat(3.7 * S)],
  ...Object.fromEntries(SEATS.map((s, i) => ['seat-' + String(i + 1).padStart(2, '0'), s.at])),
};

const def = {
  name: kind,
  mount: 'floor', wear: 2, material: WHITE,
  // cover: laced on, as by day. rowing: oars out, rudder and tiller shipped.
  // outboard: the side away from the ship, which has her name; the other has
  // LIVERPOOL. trim: degrees her bow is up, to hang level with the deck, which
  // has sheer. Her number is an object of its own, so that all share one hull.
  options: {form: 'plain', cover: true, rowing: false, outboard: 'starboard', rudder: true, trim: 0},
  works: gear, joints, seats: SEATS,
  ...about,

  draw(g, p) { p.with.trim ? g.at(place(0, 0, 0, 0, {tilt: -p.with.trim * RAD}), () => def.assemble(g, p)) : def.assemble(g, p); },
  assemble(g, p) {
    const F = FORM[p.with.form], far = p.with.form === 'far', near = p.with.form === 'near', o = p.with, covered = o.cover && !o.rowing;
    p.move('hull', () => def.afloat(g, p, {F, far, near, o, covered})); // all of her: she leaves the ship
  },
  afloat(g, p, {F, far, near, o, covered}) {
    planking(g, p, F, {far, covered}); backbone(g, F, far); rails(g, F, far);
    if (!far) lifelines(g, F); else lifelines(g, {...F, eyes: false});
    if (!far) plates(g, p, F);
    if (covered) cover(g, F, far, p.with.outboard === 'port' ? -1 : 1); else inside(g, p, F, {far, near});
    machine(g, p, F, {far, covered, near});
    p.move('rudder', () => { if (o.rudder) rudder(g, F, {far, tiller: o.rowing && !far}); });
    p.move('plug', () => { if (!covered && !far) { g.mat('store/brass-dull'); g.at(place(PLUG, .061, K + .025), () => g.turn([[.001, 0], [.020, 0], [.024, .035], [.006, .037], [.006, .055], [.001, .055]], F.small)); } });
    PULL.forEach(({x, s, y, z}, i) => p.move('oar-' + (i + 1), () => { if (o.rowing) oar(g, F, [x, s * y, z], [0, s, .02], [1, 0, 0], INBOARD, far); }));
  },
};

// --- the shell -------------------------------------------------------------------
function planking(g, p, F, {far, covered}) {
  const {us} = F, N = B.strakes, fade = u => clamp((1 - Math.abs(u)) / .07), V = i => i / N;
  if (far) {
    const vs = [0, 2, 4, 6, 9, N - 1].map(V);
    for (const s of [1, -1]) {
      g.mat(WHITE); g.loft(us.map(u => vs.map(v => side(s, B.at(u, v)))), {flip: s < 0});
      g.mat(BROWN); g.loft(us.map(u => [UNDER, 1].map(v => side(s, B.at(u, v)))), {flip: s < 0});
      if (!covered) { g.mat(PINE); g.loft(us.map(u => [...vs, 1].map(v => side(s, B.off(u, v, -PLANK * Math.max(.4, fade(u)))))), {flip: s > 0}); } // never in one plane with the outside
    }
    return;
  }
  const paint = p.sheet('hull');
  for (const s of [1, -1]) for (let i = 0; i < N; i++) {
    const a = V(i), b = V(i + 1), wide = (b - a) * B.mid.girth, top = i === N - 1;
    // Outer face: from its lower edge, which stands a plank's thickness out over
    // the strake below, up to where the next one covers it.
    const lo = us.map(u => side(s, B.off(u, a, i ? PLANK * fade(u) : 0))), hi = us.map(u => side(s, B.off(u, b, 0)));
    // Of the topmost both edges are hidden, by the rubbing strake and the gunwale.
    // Points of its own in the open keep their dark from spreading over it.
    if (top) { g.mat(BROWN); g.loft(us.map((_, k) => [0, .24, .66, 1].map(t => mix3(lo[k], hi[k], t))), {flip: s < 0}); }
    else {
      g.mat(paint.mat);
      const nor = us.map((u, k) => { const d = sub(hi[k], lo[k]), t = sub(B.at(clamp(u + .01, -1, 1), (a + b) / 2), B.at(clamp(u - .01, -1, 1), (a + b) / 2)), n = unit(cross(d, side(s, t))); return n[1] * s < 0 ? mul(n, -1) : n; });
      for (let k = 0; k < us.length - 1; k++) {
        const j = F.skip === 1 ? (k + i) % 2 * 228.6 : 0, w = F.skip === 1 ? 228.6 : 457.2, q = [[lo[k], nor[k], j, 0], [hi[k], nor[k], j, wide * 1000], [hi[k + 1], nor[k + 1], j + w, wide * 1000], [lo[k + 1], nor[k + 1], j + w, 0]].map(([P, n, x, y]) => g.vertex(P, n, paint.uv(clamp(x, .5, 456.7), clamp(y, .5, 177.5))));
        if (s > 0) { g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); } else { g.tri(q[0], q[2], q[1]); g.tri(q[0], q[3], q[2]); }
      }
    }
    if (i) { g.mat(top ? BROWN : WHITE); g.loft(us.map((u, k) => [side(s, B.off(u, a, 0)), lo[k]]), {flip: s < 0}); } // the edge that throws the line of shade
    if (covered) continue;
    // Within, the step of each lap is a slope and not a ledge. In the corner of a
    // ledge a point looks from inside the plank above it, meets the back of the
    // sunlit skin and comes out bright: seen from the thwarts, slits of daylight.
    g.mat(BARE); const f = u => fade(u) * PLANK, in0 = u => -Math.min(.005, f(u)), slope = .014 / B.mid.girth, a1 = i ? a + slope : a;
    g.loft(us.map(u => (top ? [0, .6, 1] : [0, 1]).map(t => side(s, mix3(B.off(u, a1, in0(u)), B.off(u, b, -f(u)), t)))), {flip: s > 0});
    if (!top) g.loft(us.map(u => [side(s, B.off(u, b, -f(u))), side(s, B.off(u, b + slope, in0(u)))]), {flip: s > 0});
  }
}

// Keel, stem and sternpost in one line, square, the edges of the posts bevelled.
function backbone(g, F, far) {
  const pts = [], n = far ? 2 : F.skip === 1 ? 12 : 7, top = .055;
  const S = B.stern, W = B.bow, up = (t, v) => B.on(t, v);
  pts.push([[up(S, 1)[0], up(S, 1)[1] + top], [up(S, 1)[0] - STEM, up(S, 1)[1] + top]], [[up(S, 0)[0], 0], [up(S, 0)[0] - STEM, -K]]);
  pts.push([[up(W, 0)[0] - .05, 0], [up(W, 0)[0] - .05, -K]]);
  const arc = W.findIndex(q => q[1] > .419) / (W.length - 1);
  for (let i = 1; i <= n; i++) { const v = arc * i / n, a = up(W, v), th = i / n * 90 * RAD, d = mix(K, STEM, i / n); pts.push([a, [a[0] + d * Math.sin(th), a[1] - d * Math.cos(th)]]); }
  pts.push([[up(W, 1)[0], up(W, 1)[1] + top], [up(W, 1)[0] + STEM, up(W, 1)[1] + top]]);
  g.mat(WHITE);
  const z = q => q[1] + K, h = HALF, i0 = q => [q[0], z(q)], e = .012;
  const rows = pts.map(([a, b]) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), c = [b[0] - d[0] / l * e, b[1] - d[1] / l * e], back = [a[0] - d[0] / l * .004, a[1] - d[1] / l * .004]; return [[...i0(back), h], [...i0(c), h], [...i0(b), h - (far ? 0 : .008)], [...i0(b), -h + (far ? 0 : .008)], [...i0(c), -h], [...i0(back), -h]].map(([x, zz, y]) => [x, y, zz]); });
  // Corners at the heel, and faces that meet sharply along.
  const seg = [[0, 1], [1, 2], [2, rows.length - 1]];
  for (const [a, b] of seg) for (let j = 0; j < 6; j++) { if (far && (j === 1 || j === 3) || j === 5) continue; g.loft(rows.slice(a, b + 1).map(r => [r[j], r[(j + 1) % 6]]), {flip: true}); }
  cap(g, rows[0], [0, 0, 1]); cap(g, rows.at(-1), [0, 0, 1]);
  // Inside faces of the heads above the gunwale.
  if (!far) for (const [r, q, d] of [[rows[0], rows[1], 1], [rows.at(-1), rows.at(-2), -1]]) { const t = .16, m = i => add(r[i], mul(unit(sub(q[i], r[i])), t)); g.loft([[r[5], r[0]], [m(5), m(0)]], {flip: d > 0}); }
  if (!far) { g.mat(ZINC); for (const [x, z0] of [[-END + .012, K + HEAD], [-END + .165, K + .32]]) g.box([x - .05, -.036, z0], [x + .09, .036, z0 + .035], {step: 9}); } // braces of the rudder
}

// Gunwale with its capping, and the rubbing strake over the lap below it.
function rails(g, F, far) {
  const {us} = F, low = UNDER;
  for (const s of [1, -1]) {
    g.mat(BROWN);
    const sec = u => { const c = B.at(u, 1), n = unit([B.normal(u, .97)[0], B.normal(u, .97)[1], 0]), a = Math.abs(u) > .97 ? .4 : 1, q = (d, z) => side(s, add(add(c, mul(n, d * (d < 0 ? a : 1))), [0, 0, z])); return [q(.026, -.045), q(.026, .010), q(.018, .018), q(-.055, .018), q(-.055, -.045)]; };
    run(g, us, sec, {flip: s < 0});
    if (far) continue;
    const m = F.skip === 1 ? 5 : 4;
    g.loft(us.map(u => { const n = B.normal(u, low), t = unit(sub(B.at(u, low + .02), B.at(u, low - .02))), c = B.off(u, low, PLANK * .4); return Array.from({length: m}, (_, i) => { const a = (-90 + 180 * i / (m - 1)) * RAD; return side(s, add(c, add(mul(n, .034 * Math.cos(a)), mul(t, .026 * Math.sin(a))))); }); }), {flip: s < 0});
  }
}

// Loops of the lifeline between eyes under the rubbing strake: as many, and as
// far apart, as on the boat at New York.
const EYES = [.017, .054, .115, .191, .275, .363, .463, .566, .672, .779, .886, .985].map(t => (t - .5) * 2 * .985);
function lifelines(g, F) {
  const v0 = (B.strakes - 1.38) / B.strakes, last = EYES.length - 2;
  for (const s of [1, -1]) {
    g.mat(LINE);
    for (let i = 0; i < EYES.length - 1; i++) {
      // Depth of the loops at New York; the two that have the plates hang below them.
      const a = EYES[i], b = EYES[i + 1], deep = i === 2 || i === last ? .31 : i ? .205 : .17, sag = deep / B.mid.girth;
      g.tube(evenly(0, 1, F.loop).map(t => { const v = v0 - sag * (1 - Math.abs(2 * t - 1) ** 2.4); return side(s, B.off(mix(a, b, t), v, PLANK + .011)); }), .0060, F.ropes); // half of .0095 by st0393 and st0394, which is a line of 1 1/2 inch round
    }
    if (F.eyes === false) continue;
    g.mat(ZINC); for (const u of EYES) { const c = B.off(u, v0, PLANK + .006), n = B.normal(u, v0); g.tube([add(c, mul(n, -.012)), add(c, mul(n, .022)), add(add(c, mul(n, .018)), [0, 0, -.03])].map(q => side(s, q)), .0065, 4); }
  }
}

// A flat piece on the planks: its middle at u and v, w long, h high.
const N = B.strakes, WORDS = {fore: mix(EYES.at(-2), EYES.at(-1), .5) * (END - STEM), aft: mix(EYES[2], EYES[3], .5) * (END - STEM)};
function layer(g, p, F) {
  return (piece, s, x, v, w, h, {box, shape, lift = .006} = {}) => {
    // What is no higher than a strake lies flat on it; the flag bridges a lap.
    const u = B.u(x), i = Math.floor(v * N), own = h < .17, slope = own ? unit(sub(B.off(u, (i + 1) / N, 0), B.off(u, i / N, PLANK))) : null, n0 = B.normal(u, v), n = side(s, own ? unit(sub(n0, mul(slope, n0[0] * slope[0] + n0[1] * slope[1] + n0[2] * slope[2]))) : n0), t0 = side(s, unit(sub(B.at(u + .01, v), B.at(u - .01, v)))), right = mul(t0, s > 0 ? -1 : 1), up = unit(cross(n, right)), c = side(s, B.off(u, v, PLANK * (own ? 1 - (v * N - i) : 1) + lift)), o = sub(sub(c, mul(right, w / 2)), mul(up, h / 2));
    if (shape) { // cut to its outline, in mm of the piece, from a corner that sees all others
      const q = p.sheet(piece); g.mat(q.mat);
      for (const ring of shape) { const v = ring.map(([a, b]) => g.vertex(add(o, add(mul(right, a / 1000), mul(up, b / 1000))), n, q.uv(a, b))); for (let j = 1; j < v.length - 1; j++) g.tri(v[0], v[j], v[j + 1]); }
      return;
    }
    p.face(piece, o, mul(right, w), mul(up, h), {...(box && {box}), step: 9});
    if (F.skip === 1 && piece !== 'digits') { g.mat(WHITE); for (const [a, b] of [[o, mul(right, w)], [add(o, mul(right, w)), mul(up, h)], [add(add(o, mul(right, w)), mul(up, h)), mul(right, -w)], [add(o, mul(up, h)), mul(up, -h)]]) g.quad(add(a, mul(n, -.006)), b, mul(n, .006), {step: 9}); }
  };
}
// Her name and flag at both ends of the outboard side, and the round plate inboard at
// the bow. The side toward the ship is bare: st0393 (boat 13) and st0394 (10, 12 and 14),
// both sharp enough to show letters there. LIVERPOOL and a flag stood on it by Olympic. Where: at New York, plates gone,
// their marks stand inside the loops at the ends, one lower down at the bow; on
// Olympic (Rau) one reads LIVERPOOL close under the strake, the flag under it and
// the rope hanging clear below both.
const UNDER = (N - 1) / N, down = m => UNDER - m / B.mid.girth; // so far under the lowest dark edge
function plates(g, p, F) {
  const lay = layer(g, p, F), out = p.with.outboard === 'port' ? 1 : -1;
  for (const s of [out]) for (const e of [1, -1]) {
    const x = e > 0 ? WORDS.fore : WORDS.aft;
    lay('name', s, x, down(.068), .451, .056);
    lay('flag', s, x + (s > 0 ? -.05 : .05), down(.200), .235, .205, {shape: [[[176, 140], [228, 184], [15, 197], [15, 83], [228, 97]], [[4, 3], [14, 3], [14, 202], [4, 202]]]});
  }
  if (B.plate) lay('draft', -out, 4.06, (N - 3.5) / N, .13, .13, {shape: [ringOf(65, 65, 62, F.skip === 1 ? 28 : 16)]});
}
// Her number at each end of each side, on a strake of its own under the ropes.
function number(g, p, F, n) {
  const lay = layer(g, p, F), t = String(n);
  for (const s of [1, -1]) for (const e of [1, -1]) [...t].forEach((c, i) => lay('digits', s, e * B.figures + (i - (t.length - 1) / 2) * .10 * (s > 0 ? -1 : 1), (N - 4.5) / N, .088, .134, {box: [+c * 100 + 6, 8, +c * 100 + 94, 142], lift: .0015}));
}

// --- the cover -------------------------------------------------------------------------
// A spar on two crutches holds it up: nearly straight, so the cover stands higher
// over the middle than over the ends, and falls from there to the posts.
// It is low and full, a cushion and not a tent: its ridge lay .14 too high (st0394).
const ridge = u => { const a = .84, w = clamp(u, -a, a), z = e => B.sheer(e * a) + .10, spar = mix(z(-1), z(1), (w + a) / (2 * a)) - .05 * (1 - (w / a) ** 2), k = Math.max(0, (Math.abs(u) - a) / (1 - a)); return mix(spar, B.sheer(u) + .045, k ** 1.5); };
function cover(g, F, far, inboard) {
  const us = far ? F.us : F.skip === 1 ? evenly(-1, 1, 60) : evenly(-1, 1, 30), n = far ? 2 : F.skip === 1 ? 6 : 4;
  g.mat(CLOTH);
  // From the hem over the gunwale to the ridge; it hangs a little between the
  // ties below and between spar and gunwale above.
  const tie = u => far ? 0 : .5 + .5 * Math.cos(TAU * (u * END) / .305 + Math.PI);
  const half = (u, s) => { const w = clamp(u, -.995, .995), c = B.at(w, 1), nn = unit([B.normal(w, .97)[0], B.normal(w, .97)[1], 0]), e = u === -1 || u === 1 ? .055 : 0, q = (d, z) => add(add(c, mul(nn, d)), [Math.sign(u) * e, 0, z]); const edge = q(.034, .022), top = [c[0] + Math.sign(u) * e, 0, Math.max(ridge(w), c[2] + .03)];
    const hem = far ? -.07 : -.085 + .022 * tie(w);
    return [q(.034, hem), ...(far ? [] : [q(.036, -.02)]), edge, ...evenly(0, 1, n).slice(1).map(t => { const m = add(mul(edge, 1 - t), mul(top, t)); return [m[0], m[1], m[2] + .05 * Math.sin(Math.PI * t) * (1 - Math.abs(u) ** 6)]; })].map(P => side(s, P)); };
  for (const s of [1, -1]) g.loft(us.map(u => half(u, s)), {flip: s < 0, creaseCol: far ? [1] : [2]});
  if (far) return;
  // The two ends of the cover are closed by the cloth itself, drawn to the posts.
  for (const e of [1, -1]) { const a = half(e, 1), b = half(e, -1); g.loft([a, b], {flip: e < 0}); }
  // Seams of the cloths, .61 m apart: 24 in canvas.
  const cloths = Math.floor((END - .3) / .61); for (let x = -cloths * .61; x <= cloths * .61 + .01; x += .61) for (const s of [1, -1]) { const u = B.u(x), w = .012 / END; g.loft([u - w, u + w].map(v => half(v, s).map(P => add(P, [0, s * .0025, .0025]))), {flip: s < 0, creaseCol: [2]}); }
  // The spare rope of a fall goes in under the cloth without any mouth or hood to it:
  // st0393 and st0394 show the covers whole. A raised mouth stood here by inference.
  // The ties, round the rubbing strake.
  if (!F.tie) return; g.mat(LINE);
  const most = Math.floor((END - .3) / .305); for (let i = -most; i <= most; i++) for (const s of [1, -1]) { const u = B.u(i * .305 + .0), low = UNDER, m = mix(low, 1, .62), q = [B.off(u, mix(low, 1, .72), PLANK + .022), B.off(u, m, PLANK + .020), B.off(u, low, PLANK + .034), B.off(u, low - .012, PLANK + .012)]; g.tube((F.tie > 3 ? q : [q[0], q[2], q[3]]).map(P => side(s, P)), .0055, 3); }
}

// --- the inside --------------------------------------------------------------------
function inside(g, p, F, {far, near}) {
  const o = p.with, N = B.strakes;
  // Side benches of two planks, and across the ends short boards.
  const bx = evenly(-TOP, TOP, far ? 4 : 12);
  for (const s of [1, -1]) {
    g.mat(PINE);
    for (const [a, b] of far ? [[0, 1]] : [[0, .49], [.515, 1]]) { const y = (x, t) => mix(B.bench(x), B.inside(x, B.seat(x)) + .004, t); g.loft(bx.map(x => [[x, s * y(x, b), B.seat(x) - .003], [x, s * y(x, a), B.seat(x) - .003]]), {flip: s < 0}); }
    g.loft(bx.map(x => [[x, s * B.bench(x), B.seat(x) - .003], [x, s * B.bench(x), B.seat(x) - .036]]), {flip: s < 0});
    if (far) continue;
    for (const e of [1, -1]) for (let i = 0; i < 6; i++) { const x0 = TOP + .125 + i * .195, x1 = x0 + .191, q = [x0, x1].map(x => [B.bench(x), B.inside(x, B.seat(x)) + .003]); /* let into the planks: a gap there showed as a line of light */ if (q[1][1] < q[1][0] + .03) continue; const r = [[e * x0, s * q[0][0]], [e * x1, s * q[1][0]], [e * x1, s * q[1][1]], [e * x0, s * q[0][1]]].map(([x, y]) => [x, y, B.seat(x) - .003]); board(g, s * e > 0 ? r : r.reverse(), .025); }
  }
  // Thwarts, wall to wall, and the double knees that hold them.
  for (const x of B.thwarts) { const z = B.seat(x), [a, b] = [-.12, .12].map(d => B.inside(x + d, z - .038) - .003); g.mat(PINE); board(g, [[x - .12, -a, z], [x + .12, -b, z], [x + .12, b, z], [x - .12, a, z]], .038, {under: !far}); }
  if (far) return;
  g.mat(ZINC);
  // Flat bars, 1 1/2 by 1/2 in, bent up from the thwart to the gunwale.
  for (const x of B.thwarts) for (const s of [1, -1]) for (const d of [-.075, .075]) {
    const z = B.seat(x), X = x + d, y = h => B.inside(X, z + h) - .022, w = .019, t = .011, bend = near ? [[.075, .000], [.045, .006], [.018, .028], [.004, .062]] : [[.06, .002], [.006, .055]];
    const inner = [[y(0) - .25, 0], ...bend.map(([a, b]) => [y(b) - a, b]), [y(.29), .29]], n = inner.map((q, i) => { const a = inner[Math.max(0, i - 1)], b = inner[Math.min(inner.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const at = (i, k, h) => [X + k * w, s * (inner[i][0] + n[i][0] * h), z + .001 + inner[i][1] + n[i][1] * h];
    const row = (a, b) => inner.map((_, i) => [at(i, ...a), at(i, ...b)]);
    for (const [a, b] of [[[-1, t], [1, t]], [[1, t], [1, 0]], [[-1, 0], [-1, t]]]) g.loft(row(a, b), {flip: s < 0});
    if (near) for (const h of [.14, .06]) g.at(place(X, s * (y(0) - h - .06), z + .012), () => g.turn([[.010, 0], [.009, .003], [.001, .0045]], 6));
  }
  // Ribs of elm, from the gunwale to the bench, and below it across the bottom.
  g.mat(ELM);
  for (let i = 2; i <= RIBS - 2; i++) for (const s of [1, -1]) {
    const u = -1 + 2 * i / RIBS, x = B.at(u, .9)[0], zs = B.seat(x), h = .019 / 2 / END, vs = near ? [0, .1, .2, .3, .4, .5, .6, .7, .84, 1] : null;
    const strip = (list) => { const at = (v, w, d) => side(s, B.off(u + w * h * 1.0, v, -PLANK - d)); g.loft(list.map(v => [at(v, -1, .021), at(v, 1, .021)]), {flip: s < 0}); g.loft(list.map(v => [at(v, 1, .021), at(v, 1, 0)]), {flip: s < 0}); g.loft(list.map(v => [at(v, -1, 0), at(v, -1, .021)]), {flip: s < 0}); };
    let va = .5; for (let k = 0; k < 20; k++) if (B.at(u, va)[2] < zs) va += .5 ** (k + 2); else va -= .5 ** (k + 2);
    if (vs) strip(vs.map(v => v * .985)); else { strip([va, .985]); if (Math.abs(x) < TOP - .05) strip([.02, .16, .3]); }
  }
  // Copper rooves, at the laps between the ribs and on them, where one sees them.
  if (F.rove) { g.mat(COPPER); for (let i = 4; i <= 2 * RIBS - 4; i++) for (const s of [1, -1]) { const u = -1 + i / RIBS; for (const k of [N - 4, N - 3, N - 2, N - 1]) { if (B.at(u, k / N)[2] < B.seat(B.at(u, .9)[0]) + .02) continue; const d = i % 2 ? PLANK + .0015 : PLANK + .0225, c = side(s, B.off(u, k / N + .008, -d)), n = mul(side(s, B.normal(u, k / N)), -1), a = unit(cross(n, [0, 0, 1])), b = cross(n, a), v = [0, 1, 2, 3, 4, 5].map(j => g.vertex(add(c, add(mul(a, .0065 * Math.cos(j * TAU / 6)), mul(b, .0065 * Math.sin(j * TAU / 6)))), n, [j / 100, 0])); for (let j = 1; j < 5; j++) g.tri(v[0], v[j], v[j + 1]); } } }
  // Slats before the tanks, and the tanks of copper behind them.
  const low = x => K + .20, gap = .148;
  for (const s of [1, -1]) {
    g.mat(PINE);
    for (let x = .13 - TOP; x < TOP - .12; x += gap) { if (B.thwarts.some(t => Math.abs(t - x) < .02)) continue; const y = B.bench(x) + .012, z1 = B.seat(x) - .036, z0 = Math.max(low(x), B.floor(Math.abs(x) + .05, y + .03) + .02), w = .044; g.at(place(x, s * y, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2), () => { g.quad([0, -w, z0], [0, 2 * w, 0], [0, 0, z1 - z0], {step: 9}); for (const t of [-1, 1]) g.quad([0, t * w, z0], [-.016, 0, 0], [0, 0, z1 - z0], {step: 9, back: t < 0}); }); }
    for (let k = 0; k < B.thwarts.length - 1; k++) { // between the thwarts
      const x0 = B.thwarts[k + 1] + .05, x1 = B.thwarts[k] - .05, xs = near ? evenly(x0, x1, 3) : [x0, x1];
      g.mat(COPPER); g.loft(xs.map(x => { const y = B.bench(x) + .05, z1 = B.seat(x) - .07, z0 = Math.max(K + .26, B.floor(x, y) + .03), m = (z0 + z1) / 2, r = (z1 - z0) / 2; return (near ? [90, 60, 25, -25, -60, -90] : [90, 35, -35, -90]).map(a => { const h = m + r * Math.sin(a * RAD); return [x, s * Math.min(y + r * .55 * (1 - Math.cos(a * RAD)), B.inside(x, h) - .03), h]; }); }), {flip: s < 0});
    }
  }
  // Bottom boards with an open way for the shaft, on bearers over the ribs.
  g.mat('store/pine');
  for (const s of [1, -1]) for (let k = 0; k < (S < 1 ? 3 : 4); k++) { const y0 = .09 + k * .155, y1 = y0 + .140, top = evenly(3 * S, S, 20).find(x => B.floor(-x, y1) + .05 < K + .24) ?? 1, xs = evenly(-top, top, near ? 8 : 5), z = (x, y) => Math.max(K + .17, B.floor(x, Math.min(y, B.inside(x, K + .6))) + .05); const H = xs.map(x => Math.max(z(x, y0), z(x, y1))); g.loft(xs.map((x, i) => [[x, s * y1, H[i]], [x, s * y0, H[i]]]), {flip: s < 0}); g.loft(xs.map((x, i) => [[x, s * y0, H[i]], [x, s * y0, H[i] - .02]]), {flip: s < 0}); }
  g.mat(ELM); g.box([-3.0 * S, -.040, K - .01], [3.2 * S, .040, K + .055], {step: 2, skip: '-z'}); // hog
  // Aprons: the wood behind the posts that the ends of the planks are nailed to.
  for (const [t, a] of [[B.bow, 1], [B.stern, -1]]) { const list = evenly(a > 0 ? .12 : .02, 1, near ? 14 : 7).map(v => B.on(t, v)); g.loft(list.map(([x, z], i) => { const q = list[Math.min(i + 1, list.length - 1)], o = list[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]), n = [-(q[1] - o[1]) / l * a, (q[0] - o[0]) / l * a], w = .085; return [[.02, 1], [w, 1], [w, -1], [.02, -1]].map(([d, s]) => { const X = x + n[0] * d, Z = K + z + n[1] * d - (i === list.length - 1 ? .02 : 0); return [X, s * Math.max(.004, Math.min(.05, B.inside(X, Z) - .002)), Z]; }); }), {creaseCol: [1, 2], flip: a < 0}); }
  // Bars for the feet of those on the thwarts.
  g.mat(PINE); for (let k = 0; k < B.thwarts.length - 1; k++) { const x = (B.thwarts[k] + B.thwarts[k + 1]) / 2 - .12, y = B.bench(x) + .01; for (const s of [1, -1]) g.box([x - .03, s * .16, K + .34], [x + .03, s * y, K + .365], {step: 2}); }
  // The two planks from the end thwarts to the posts; the hook stands between them.
  for (const e of [1, -1]) for (const s of [1, -1]) { const x0 = TOP + .12, x1 = Math.min(HX + .16, END - .20), xm = HX - .04, w = x => Math.min(.213, B.inside(x, B.seat(x)) - .004), q = [[e * x0, s * .03], [e * x1, s * .03], [e * x1, s * Math.max(.05, w(x1))], [e * xm, s * w(xm)], [e * x0, s * .213]] /* lapping the end boards, 3 mm lower, by a finger's breadth: no slit */; const z = x => B.seat(x) - .0; const top = q.map(([x, y]) => [x, y, z(x)]), n = [0, 0, 1], v = top.map(P => g.vertex(P, n, [P[1], P[0]])), f = e * s > 0; for (let i = 1; i < 4; i++) f ? g.tri(v[0], v[i], v[i + 1]) : g.tri(v[0], v[i + 1], v[i]); g.quad(top[0], sub(top[1], top[0]), [0, 0, -.036], {step: 2, uv: (a, b) => [b, a], back: e * s > 0}); }
  for (const k of [1]) { const x = B.thwarts[k], z = B.seat(x); if (k === 1) { g.mat(ZINC); g.at(place(x - .12, 0, z), () => g.loft([-.03, .012].map(h => ringOf(0, 0, .055, near ? 14 : 8).map(([a, b]) => [a * .8 - .02, b, h])), {closeU: true, both: true})); } } // clamp for the mast
  stores(g, F, near, o);
}

// An oar from a point in the crutch: `d` the way of its blade, `up` its flat.
function oar(g, F, c, d, flat, inboard, far) {
  d = unit(d); const w = unit(sub(flat, mul(d, d[0] * flat[0] + d[1] * flat[1] + d[2] * flat[2]))), n = cross(d, w), at = (l, a, b) => add(c, add(mul(d, l), add(mul(w, a), mul(n, b)))), k = far ? 4 : F.small > 6 ? 8 : 6;
  g.mat(ASH);
  const loom = [[-inboard, .014], [-inboard + .16, .016], [-inboard + .18, .025], [.1, .027], [OAR - inboard - .95, .021]], sec = [[OAR - inboard - .80, .034, .017], [OAR - inboard - .62, .062, .011], [OAR - inboard - .05, .072, .007], [OAR - inboard, .066, .006]];
  const use = far ? [loom[0], loom[4]] : F.small > 6 ? loom : [loom[0], loom[2], loom[4]], rows = [...use.map(([l, r]) => [l, r, r]), ...(F.small > 6 ? sec : [sec[1], sec[3]])];
  const R = rows.map(([l, a, b]) => Array.from({length: k}, (_, i) => { const t = i / k * TAU; return at(l, a * Math.cos(t), b * Math.sin(t)); }));
  g.loft(R, {closeU: true}); if (!far) { cap(g, R[0], mul(d, -1)); cap(g, R.at(-1), d); }
  if (!far && F.small > 6) { g.mat('store/leather-dark'); g.loft([-.13, .13].map(l => Array.from({length: 8}, (_, i) => at(l, .0295 * Math.cos(i / 8 * TAU), .0295 * Math.sin(i / 8 * TAU)))), {closeU: true}); }
}

// What lay in every boat, by the report and the inquiry.
function stores(g, F, near, o) {
  const n = near ? 16 : 10, k = F.small, W = B.B / BOATS.lifeboat.B, T = B.thwarts, fore = (T[0] + T[1]) / 2, aft = (T.at(-1) + T.at(-2)) / 2, hang = S < 1 ? T[1] : T[2], SPARE = B.oars - 1;
  // Crutches of galvanised iron in their blocks on the gunwale.
  for (const {x, s, y, z} of PULL) { g.mat(BROWN); g.box([x - .09, s * (y - .035), z - CRUTCH + .017], [x + .09, s * (y + .03), z - CRUTCH + .038], {step: 9, skip: '-z'}); g.mat(ZINC); g.tube(ringOf(0, 0, .040, near ? 9 : 5, 160, 380).map(([a, b]) => [x + a, s * y, z + b + .004]), .008, near ? 6 : 3); g.tube([[x, s * y, z - .036], [x, s * y, z - CRUTCH + .02]], .009, near ? 6 : 3); }
  { const x = -4.36 * S, c = B.at(B.u(x), 1), y = c[1] - .02; g.mat(ZINC); g.tube(ringOf(0, 0, .042, near ? 9 : 5, 160, 380).map(([a, b]) => [x + a, y, c[2] + b + .09]), .009, near ? 6 : 3); g.tube([[x, y, c[2] + .05], [x, y, c[2] + .01]], .009, 3); }
  // Oars on the thwarts along each side: those to pull and two to spare; not when they are out.
  for (const s of [1, -1]) for (let i = 0; i < B.oars; i++) { if (o.rowing && i < SPARE) continue; const y = (.66 - (S < 1 ? .03 : 0)) * W + (i % 3) * .085 + (i > 2 ? .04 : 0), z = B.seat(T[1]) + .032 + (i > 2 ? .058 : 0), e = i % 2 ? 1 : -1; oar(g, F, [e * .05, s * y, z + .0], [e, 0, 0], [0, 1, .15], OAR / 2, false); }
  // Mast and yard with the sail, in its painted bag, lashed clear
  // of the lever, which must go over while they still lie here.
  const Z = B.seat(T[1]), y = -.51 * (S < 1 ? .72 : 1), hook = .44 * (S < 1 ? .85 : 1); g.mat('store/canvas-painted'); { const R = [[-1.75, .02], [-1.70, .075], [-1.0, .088], [.2, .082], [1.2, .074], [1.62, .062], [1.68, .02]].map(([x, r]) => ringOf(0, 0, r, n).map(([a, b]) => [x * S, y + a, Z + .078 + b * .9])); g.loft(R, {closeU: true}); }
  g.mat(PINE); g.tube([[-2.3 * S, y + .13, Z + .046], [1.97 * S, y + .13, Z + .046]], t => mix(.043, .026, Math.abs(t - .3)), n, {caps: true}); // 14 ft
  g.mat(MANILA); for (const x of [-1.2, -.35, .5, 1.25]) g.tube(ringOf(0, 0, 1, near ? 14 : 8).concat([[1, 0]]).map(([a, b]) => [x * S + .01 * a, y + .055 + a * .145, Z + .085 + b * .094]), .006, 3);
  g.mat(ASH); g.tube([[-1.9 * S, hook, Z + .02], [1.75 * S, hook, Z + .02]], .019, k, {caps: true}); g.mat(ZINC); g.tube([[1.75 * S, hook, Z + .02], [1.75 * S + .17, hook, Z + .02], [1.75 * S + .11, hook + .06, Z + .02]], .008, 4); // boat hook
  // Two breakers of water under the second thwart from aft, their heads forward.
  for (const yy of [.20, -.20]) { const P = [[.001, -.23], [.105, -.23], [.112, -.245], [.128, -.24], [.150, -.10], [.154, 0], [.150, .10], [.128, .24], [.112, .245], [.105, .23], [.001, .23]]; g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [T.at(-2), yy, K + .375 - (S < 1 ? .01 : 0)], flip: false}, () => { g.mat('store/oak'); g.turn(near ? P : [P[0], P[1], P[3], P[5], P[7], P[9], P[10]], n); g.mat(IRON); for (const h of [-.2, -.09, .09, .2]) { const r = Math.abs(h) > .1 ? .1375 : .1515; g.loft([h - .013, h + .013].map(q => ringOf(0, 0, r + (Math.abs(q) < Math.abs(h) ? .0025 : -.0005), n).map(([a, b]) => [a, b, q])), {closeU: true}); } }); }
  // Biscuit tank, bailer and bucket, lamp under a thwart, painter and sea anchor.
  g.mat(WHITE); g.box([aft - .36 * S, .16, K + .20], [aft - .36 * S + .45, .16 + .34 * W, K + .53], {bevel: near ? .008 : 0, step: 2}); g.mat('store/brass-dull'); g.at(place(aft - .36 * S + .22, .16 + .17 * W, K + .53), () => g.turn([[.09, 0], [.09, .018], [.02, .022], [.001, .022]], n));
  g.mat(ZINC); g.at(place(fore - .11, .26, K + .20), () => g.loft([[0, .085], [.22, .125]].map(([h, r]) => ringOf(0, 0, r, n).map(([a, b]) => [a, b, h])), {closeU: true, both: true})); g.at(place(fore - .11, .26, K + .205), () => g.turn([[.085, 0], [.001, .001]], n));
  { const x = hang + .03, yy = .42 * W, zz = B.seat(hang) - .038; g.mat('store/copper-dull'); g.at(place(x, yy, zz - .30), () => { g.turn([[.001, 0], [.07, 0], [.07, .05], [.052, .06]], n); g.turn([[.052, .155], [.066, .165], [.045, .215], [.02, .23], [.02, .25], [.001, .25]], n); if (near) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; g.tube([[.058 * Math.cos(a), .058 * Math.sin(a), .058], [.058 * Math.cos(a), .058 * Math.sin(a), .16]], .003, 3); } g.mat('store/slate-black'); g.turn([[.048, .06], [.048, .155]], n); g.mat(IRON); g.tube([[0, -.03, .24], [0, -.02, .29], [0, .02, .29], [0, .03, .24]], .004, 4); }); } // its globe is dark: few were lit
  g.mat(MANILA); for (let i = 0; i < 4; i++) g.tube(ringOf(0, 0, .20 - i % 2 * .03, near ? 18 : 10).concat([[.20 - i % 2 * .03, 0]]).map(([a, b]) => [fore + .02 + a, -.28 + b * .8, K + .215 + i * .022]), .012, near ? 6 : 3);
  g.mat('store/canvas-painted'); g.at(place(fore, -.28, K + .30), () => g.turn([[.16, 0], [.14, .05], [.05, .09], [.001, .10]], n));
}

function machine(g, p, F, {far, covered, near}) {
  const n = far ? 4 : near ? 12 : 6, on = !covered && !far;
  p.move('shaft', () => {
    if (!on) return; g.mat(ZINC); g.tube([[-CX - .09, 0, SZ], [0, 0, SZ], [CX + .09, 0, SZ]], .017, n, {caps: true});
    for (const e of [1, -1]) { const P = pinA(e), d = unit([0, P[1], P[2] - SZ]), w = [0, -d[2], d[1]], q = (l, a, x) => [P[0] + x, d[1] * l + w[1] * a, SZ + d[2] * l + w[2] * a]; const ring = [[-.025, -.02], [-.025, .02], [CR + .015, .013], [CR + .022, 0], [CR + .015, -.013]]; for (const t of [-.022, .022]) { const v = s => ring.map(([l, a]) => q(l, a, t + s * .006)); cap(g, v(1), [1, 0, 0]); cap(g, v(-1), [-1, 0, 0]); for (let i = 0; i < 5; i++) g.loft([v(-1), v(1)].map(r => [r[i], r[(i + 1) % 5]]), {both: true}); } g.tube([[P[0] - .032, P[1], P[2]], [P[0] + .032, P[1], P[2]]], .007, n, {caps: true}); }
    const a = 115 * RAD, q = l => [0, l * Math.cos(a), SZ + l * Math.sin(a)]; g.at(place(LEVER, 0, 0), () => { g.tube([[-.03, 0, SZ], [.03, 0, SZ]], .030, n, {caps: true}); g.tube([q(.02), q(.54)], t => mix(.016, .012, t), n); g.mat(ASH); g.tube([q(.54), q(.60), q(.70)], .017, n, {caps: true}); });
  });
  for (const e of [1, -1]) {
    const nme = e > 0 ? 'fore' : 'aft', P = pinA(e), Q = pinB(e), at = ([x, z]) => [e * (HX + x * PX), QZ + z * PX], ring = r => { const q = r.map(at); return e > 0 ? q : q.reverse(); };
    p.move('hook-' + nme, () => {
      if (far || covered) return; g.mat('store/steel-forged');
      const hook = [[38, -10], [38, 30], [25, 75], [-6, 92], [-10, 110], [-2, 126], [14, 131], [34, 119], [41, 131], [28, 153], [0, 166], [-30, 160], [-52, 138], [-58, 105], [-48, 55], [-40, 10], [-30, -26], [0, -38]]; // against the clock with e 1
      if (near) forged(g, ring(smooth(hook)), -.0125, .0125, .0045); else plate(g, ring(hook.filter((_, i) => ![1, 5, 9, 11, 14].includes(i))), -.0125, .0125);
      const arm = [[-20, 26], [-168, 8], [-186, -2], [-190, -15], [-184, -30], [-168, -38], [-10, -34]];
      for (const s of [1, -1]) plate(g, ring(arm), s * .0135 - (s < 0 ? .010 : 0), s * .0135 + (s > 0 ? .010 : 0));
      g.mat(ZINC); g.tube([[Q[0], -.03, Q[2]], [Q[0], .03, Q[2]]], .008, n, {caps: true});
    });
    p.move('rod-' + nme, () => { if (!on) return; g.mat(ZINC); const d = sub(Q, P); g.tube([P, Q], .0095, n); g.tube([add(P, mul(d, .41)), add(P, mul(d, .57))], .019, n, {caps: true}); }); // with its screw to set the length
    if (far || covered) continue;
    // Bolt to the keel, plate on the two planks, lugs that keep the ring, pawl.
    g.mat(ZINC); g.tube([[e * HX, 0, QZ - .03], [e * HX, 0, K + (e > 0 ? .20 : .06)]], .015, n);
    const z = QZ + 75 * PX; g.box([e * HX - .115, -.075, z], [e * HX + .115, -.016, z + .008], {step: 9}); g.box([e * HX - .115, .016, z], [e * HX + .115, .075, z + .008], {step: 9});
    g.mat('store/steel-forged'); for (const s of [1, -1]) {
      plate(g, ring([[30, 78], [-8, 98], [-14, 120], [-30, 124], [-46, 104], [-75, 78]]), s * .0235 - .006, s * .0235 + .006);
      plate(g, ring([[36, 82], [36, 40], [30, -30], [0, -44], [-30, -30], [-36, 40], [-36, 82]]), s * .032 - .005, s * .032 + .005); // cheeks down to the pin
      plate(g, ring([[118, 78], [112, 132], [100, 142], [88, 132], [62, 78]]), s * .021 - .004, s * .021 + .004);
    }
    g.tube([[e * HX, -.045, QZ], [e * HX, .045, QZ]], .011, n, {caps: true}); g.tube([[e * (HX + 100 * PX), -.03, QZ + 128 * PX], [e * (HX + 100 * PX), .03, QZ + 128 * PX]], .007, n, {caps: true});
    const pawl = ring([[52, 112], [78, 116], [100, 112], [118, 124], [150, 78], [168, 62], [176, 76], [150, 122], [118, 152], [98, 156], [74, 142], [54, 124]]);
    if (near) forged(g, smooth(pawl), -.012, .012, .004, 2); else plate(g, pawl, -.012, .012);
  }
  if (on) { g.mat(ZINC); for (const x of [-CX - .07, ...B.thwarts.filter(t => Math.abs(t - LEVER + .2) > .5), CX + .07]) g.box([x - .02, -.032, K + .05], [x + .02, .032, SZ + .026], {step: 9, skip: '-z'}); }
}

// Rudder of elm on two pintles, as it hangs on the boat at New York.
function rudder(g, F, {far, tiller}) {
  const H = B.D + B.aft + K, line = z => -END + .24 * (1 - (z - K) / (B.D + B.aft)) - .012, out = [[.265, 0], [.275, .22], [.295, .48], [.27, .72], [.215, .95], [.18, 1.15], [.17, 1.35], [.175, H + .20], [.165, H + .30]], pts = far ? [0, 2, 5, 8].map(i => out[i]) : out;
  const ring = [[line(H + .30) + .0, H + .30], ...[...pts].reverse().map(([w, z]) => [line(z) - w, z]), [line(0), .0]]; g.mat(WHITE);
  plate(g, ring, -.019, .019);
  if (far) return; g.mat(ZINC);
  for (const z of [K + .30, K + HEAD - .02]) { for (const s of [1, -1]) g.box([line(z) - .16, s * .019, z], [line(z) - .004, s * .024, z + .036], {step: 9}); g.tube([[line(z) + .002, 0, z - .05], [line(z) + .002, 0, z + .06]], .010, F.small, {caps: true}); }
  if (!tiller) return; const z = H + .24, x = line(z); g.mat(ASH); g.tube([[x - .20, 0, z], [x + .15, 0, z + .01], [x + .95, 0, z + .07]], t => mix(.024, .015, t), F.small, {caps: true});
}
return {def, SEATS, RING, number, FORM};
}
