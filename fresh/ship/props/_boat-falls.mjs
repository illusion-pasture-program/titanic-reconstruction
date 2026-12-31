// The falls of a lifeboat: two blocks, the rope rove through them, its way over
// the lead sheave of the davit to the bollard, and what is left over. Sizes and
// where each was read: crew/props/boat-falls.md.
//
// Axes and origin are those of the davit (_davit-welin.mjs): x inboard, y along
// the ship, z up from the deck. One object for each arm; `hand` is the side of
// the frame its arm stands on. It carries the train of the davit in hidden
// parts, so the same turns of the crank move both.
//
// How a rope of changing length is made. Between two pins lies a rod that turns
// with both. On it rides a length that stretches. Over its two ends lie lengths
// of true rope, each held by its own block, so what is near a block never
// stretches. The boat's own weight keeps all of it straight.
import {add, sub, mul, dot, cross, unit, len, place} from '../core.mjs';
import {works, through, undo} from '../works.mjs';
import {EDGE, PIVOT, RACK, WHEELS, LEAD, LEAN, SETS, SHEAVE, BOLLARD, REACH, pivotX, eyeAt, turns} from './_davit-welin.mjs';

const TAU = 2 * Math.PI, RAD = Math.PI / 180, INCH = .0254;
export const ROPE = 4 * INCH / TAU;                  // radius: 4 inches round
export const R = .180, PITCH = .052;                 // sheave to the middle of the rope; sheave to sheave
export const DROP = .385;                            // eye of the arm to the pin of the upper block
export const HOOK = .400;                           // pin of the lower block to the bar of its ring
export const GROOVE = .128;                          // of the davit's lead sheave, to the middle of the rope
export const LAY = TAU * R / 11;                     // one turn of the strands: 103 mm, 3.2 times the thickness
const EYE = DROP - .105, THIMBLE = -.245, TRUE = 1.0, LONG = 2.4; // shackle pin over the block's pin; top of the thimble; true rope at a block, and at either end of the hauling part
export const TRAVEL = {out: 24};                     // metres of boat from where it stands at sea; how far up it goes, `hoist`, is each rig's own
const CLOSE = 1.07;                                  // pin to pin at full hoist: the splice just clears the lower block
const RATE = .06;                                    // metres a second: 18 m in five minutes
const LANE = .0168;                                  // two ropes side by side in the lead sheave

// Which davit, which boat. `ring`: height of the ring over the deck at sea, under
// a plumb fall. `hooks`: from the middle of the boat to her hook (joint hook-fore).
export const BOAT = {lifeboat: {sheaves: 3, ring: 1.611, lean: LEAN.sea, hooks: 4.148333}, cutter: {sheaves: 2, ring: .95 + .8005 + .0292, lean: -31, hooks: 3.500}};
export function rig({set, hand, boat = 'lifeboat'}) {
  const q = SETS[set], b = BOAT[boat], n = b.sheaves, [ex, ez] = eyeAt(b.lean), y = hand * (q.arm + REACH), top = ez - DROP, low = b.ring + HOOK;
  // Sheaves are counted from where the rope begins; the last is nearest the
  // frame, so the hauling part goes clear of the others.
  const at = Array.from({length: n}, (_, i) => y - hand * PITCH * (i - (n - 1) / 2));
  const last = at.at(-1), U = [ex, last, top], L = [SHEAVE[0], hand * q.sheave - hand * LANE, SHEAVE[1]];
  return {set, hand, boat, n, tiers: n === 3 ? 11 : 7, hoist: Math.min(0, +(CLOSE - (top - low)).toFixed(3)), lean: b.lean, eye: [ex, y, ez], y, x: ex, top, low, D: top - low, at, U, L, parts: 2 * n, bollard: [BOLLARD, hand * q.bollard], ring: b.ring, hooks: b.hooks};
}

// --- how long the rope is ---------------------------------------------------------
// All of it that is under load, with the blocks `D` apart and the arm at a lean:
// straight parts, the half turns round the sheaves, the hauling part.
function under(r, lean, D) {
  const [ex, ez] = eyeAt(lean), U = [ex, r.U[1], ez - DROP], d = sub(r.L, U), c = len(d), down = Math.atan2(-d[2], d[0]) + Math.asin((R - GROOVE) / c), haul = Math.sqrt(c * c - (R - GROOVE) ** 2);
  const start = THIMBLE - .175, s1 = Math.hypot(R, r.at[0] - r.y, D + start), sA = Math.hypot(PITCH, D);
  return s1 + (r.n - 1) * sA + r.n * D + (2 * r.n - 1) * Math.PI * R + R * (Math.PI / 2 + down) + haul + GROOVE * wrap(r, down);
}
// How far round the lead sheave: from the hauling part to the bollard.
const leaves = r => { const a = [r.L[0], r.L[2]], b = [r.bollard[0] + .095, .30], d = [b[0] - a[0], b[1] - a[1]]; return Math.atan2(-d[1], d[0]); };
const wrap = (r, down) => Math.max(0, leaves(r) - down);
// With the fall made fast, how much higher the block hangs when the arm leans so.
export function rise(r, lean) {
  const all = under(r, r.lean, r.D); let a = .2, b = r.D + 2; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (under(r, lean, m) < all) a = m; else b = m; }
  return r.D - (a + b) / 2;
}

// How far the hauling part must turn about its own length, degrees, to lie on
// the upper side of both sheaves with the arm at a lean.
function roll(r, lean) {
  const [ex, ez] = eyeAt(lean), a = unit(sub(r.L, r.U)), b = unit(sub(r.L, [ex, r.U[1], ez - DROP])), over = d => { const n = unit(cross(d, [0, 1, 0])); return n[2] < 0 ? mul(n, -1) : n; };
  const v = cross(a, b), k = 1 / (1 + dot(a, b)), n = over(a), now = add(add(mul(n, dot(a, b)), cross(v, n)), mul(v, dot(v, n) * k)), to = over(b); // the shortest turn from a to b
  return Math.atan2(dot(cross(now, to), b), dot(now, to)) / RAD;
}

// --- the train ---------------------------------------------------------------------
export function drive(r) {
  const parts = {}, links = [], h = r.hand, SEA = pivotX(r.lean), [ex, , ez] = r.eye, touch = [];
  const lo = turns(LEAN.in), hi = turns(LEAN.out), rest = turns(r.lean), line = (a, b, k, l = -60, m = 60) => links.push({name: `${a}>${b}`, cam: [a, b], law: [[l, l * k], [m, m * k]]});
  // The davit, unseen: crank, block on its screw, arm rolling on the rack.
  parts.crank = {turn: [1, 0, 0], at: [1, 0, 1], hidden: true}; parts.nut = {slide: [1, 0, 0], at: [SEA, 0, PIVOT], hidden: true};
  parts.arm = {turn: [0, 1, 0], at: [SEA, 0, PIVOT], on: 'nut', zero: r.lean, hidden: true};
  links.push({name: 'thread', screw: ['crank', 'nut'], lead: LEAD * WHEELS.crank / WHEELS.screw, hand: 'right'}, {name: 'rack', rack: ['arm', 'frame'], teeth: RACK.teeth, module: RACK.module, toward: [0, 0, -1]});
  // Everything under the eye hangs plumb: it turns back by as much as the arm
  // leans, and by the list and the trim of the ship.
  // `level` itself carries the line between the heads, which no fall draws askew.
  parts.level = {turn: [0, 1, 0], at: r.eye, on: 'arm', zero: -r.lean}; links.push({name: 'plumb', cam: ['arm', 'level'], law: [[-90, 90], [90, -90]]});
  parts.list = {turn: [0, 1, 0], at: r.eye, on: 'level', hidden: true}; parts.trim = {turn: [1, 0, 0], at: r.eye, on: 'list'};
  // With the fall fast the block rises as the arm goes out.
  parts.rise = {slide: [0, 0, 1], on: 'trim', hidden: true};
  links.push({name: 'fast', cam: ['arm', 'rise'], law: Array.from({length: 34}, (_, i) => { const l = LEAN.in + (LEAN.out - LEAN.in) * (33 - i) / 33; return [+l.toFixed(4), +rise(r, l).toFixed(6)]; })});
  parts.lower = {slide: [0, 0, -1], on: 'rise'};
  // Sheaves turn by the rope that runs over them: the first of the upper block
  // by two parts, the next by four; those of the lower block by one, three, five.
  for (let i = 0; i < r.n; i++) for (const [k, z, on, m] of [['u', r.top, 'trim', 2 * i + 2], ['l', r.low, 'lower', 2 * i + 1]]) {
    const at = [ex, r.at[i], z], deg = m / R / RAD;
    parts[`${k}${i + 1}-swing`] = {turn: [0, 1, 0], at, on, hidden: true}; parts[k + (i + 1)] = {turn: [0, 1, 0], at, on: `${k}${i + 1}-swing`};
    line('rise', `${k}${i + 1}-swing`, deg, -3, 3); line('lower', k + (i + 1), -deg, -1, TRAVEL.out + 1);
  }
  // The rope between the blocks, in three groups that keep one direction each:
  // from the thimble (s), up and down inboard (a), up and down outboard (b).
  const mid = v => v.reduce((a, b) => a + b, 0) / v.length;
  const pins = {
    s: [[ex, r.y, r.top + THIMBLE - .175], [ex + R, r.at[0], r.low]],
    ...(r.n > 1 && {a: [[ex + R, mid(r.at.slice(0, -1)), r.top], [ex + R, mid(r.at.slice(1)), r.low]]}),
    b: [[ex - R, mid(r.at), r.top], [ex - R, mid(r.at), r.low]],
  }, spans = {};
  for (const [k, [p, q]] of Object.entries(pins)) {
    const l = len(sub(q, p)), d = unit(sub(q, p)), t = Math.min(TRUE, l + r.hoist - .03), a = t * .55, z = l - t * .5; // the stretching length begins and ends inside true rope
    parts[k] = {rod: [['trim', p], ['lower', q]]}; parts[k + '-low'] = {rod: [['lower', q], ['trim', p]]};
    parts[k + '-mid'] = {stretch: d, at: add(p, mul(d, a)), length: z - a, on: k}; line('lower', k + '-mid', 1, -1, TRAVEL.out + 1); // cosine of its slope: under a millimetre in the metre
    spans[k] = {p, q, d, l, t, a, z};
  }
  // The hauling part: a true length held at either end, one within the other.
  // It runs askew to the sheaves, so a rod alone would roll it out of their
  // grooves as the arm goes out; a turn about its own length keeps it in them.
  // The two sheaves are not of a size, so the nearer they come the more the rope
  // slants between them: `dip`.
  const law = f => Array.from({length: 34}, (_, i) => { const l = LEAN.in + (LEAN.out - LEAN.in) * (33 - i) / 33; return [+l.toFixed(4), +f(l).toFixed(5)]; }), {dir: hd, axis} = hauling(r), line_ = unit(sub(r.L, r.U));
  const slant = l => { const [x, z] = eyeAt(l); return Math.asin((R - GROOVE) / len(sub(r.L, [x, r.U[1], z - DROP]))) / RAD; }, rolls = law(l => roll(r, l)), dips = law(l => slant(l) - slant(r.lean));
  for (const [k, a, b] of [['haul', ['trim', r.U], ['frame', r.L]], ['haul-low', ['frame', r.L], ['trim', r.U]]]) {
    parts[k + '-line'] = {rod: [a, b], hidden: true}; parts[k + '-roll'] = {turn: line_, at: a[1], on: k + '-line', hidden: true}; parts[k] = {turn: axis, at: a[1], on: k + '-roll'};
    links.push({name: k + ' in its groove', cam: ['arm', k + '-roll'], law: rolls}, {name: k + ' touches both', cam: ['arm', k], law: dips});
  }
  // the strands are seen to run: a length just over the other goes back at every turn of the lay
  parts.run = {slide: mul(hd, -1), on: 'haul'}; parts['run-low'] = {slide: mul(hd, -1), on: 'haul-low'};
  const u = 'u' + r.n, step = 360 / 11, saw = Array.from({length: 11}, (_, i) => [[.0005, 0], [.25, .25], [.5, .5], [.75, .75], [.9995, 1]].map(([a, k]) => [+((i + a) * step).toFixed(4), +((1 - k) * LAY).toFixed(6)])).flat();
  for (const k of ['run', 'run-low']) links.push({name: k + 's', cam: [u, k], law: saw.map(([a, v]) => [a, +(v - LAY).toFixed(6)]), round: true});
  // The spare rope as it lies by day, in two pieces: `led` over the lead sheave,
  // `stow` along the hauling part into the boat. That night it is taken out and
  // coiled down on deck, so the page can take away what lies here (launch.mjs).
  parts.led = {slide: [0, 0, 1], still: 'lies over the lead sheave until it is taken away, whole'}; parts.stow = {slide: [0, 0, 1], on: 'haul-low', still: 'lies along the hauling part until it is taken away, whole'};
  // The rope down into the boat for men to hold on by.
  parts.life = {stretch: [0, 0, -1], at: [ex, r.y, ez - .02], length: r.eye[2] - r.ring - .25, on: 'trim'}; line('lower', 'life', 1, -1, TRAVEL.out + 1);
  // The coil sinks as its rope is drawn off, from the top.
  for (let i = 1; i < r.tiers; i++) {
    const s = i * 2 * ROPE, from = TRAVEL.out * (1 - i / (r.tiers - 1)), end = TRAVEL.out, g = t => +(-(s) * (t - from) / (end - from)).toFixed(5);
    parts['coil-' + i] = {slide: [0, 0, 1]}; links.push({name: 'coil ' + i, cam: ['lower', 'coil-' + i], law: from < .01 ? [[-1, 0], [0, 0], [.2, g(.2)], [end / 2, g(end / 2)], [end, -s]] : [[-1, 0], [from, 0], [from + .15, g(from + .15)], [(from + end) / 2, g((from + end) / 2)], [end, -s]]});
  }
  parts.feed = {rod: [['coil-' + (r.tiers - 1), feed(r)[1]], ['frame', feed(r)[0]]]};
  // Rope lies on what it runs over.
  const ropes = Object.keys(parts).filter(k => /^((s|a|b|haul|run)(-mid|-low)?|life|feed|led|stow)$/.test(k));
  for (const k of ropes) for (const o of ['frame', 'trim', 'lower', ...Object.keys(parts).filter(p => /^([ul]\d|coil)/.test(p) && !/swing/.test(p)), ...ropes]) if (o !== k && !touch.some(([a, b]) => a === o && b === k)) touch.push([k, o, 'rope: tests/fresh-falls.test.js measures how near it comes']);
  for (const k of ['trim', ...ropes]) touch.push([k, 'level', 'the line between the heads is made fast over the block, the rope for the men to it']);
  for (let i = 1; i <= r.n; i++) touch.push(['u' + i, 'trim', 'its pin and the rope in its groove', {at: [ex, r.at[i - 1], r.top], on: 'trim', r: .22}], ['l' + i, 'lower', 'its pin and the rope in its groove', {at: [ex, r.at[i - 1], r.low], on: 'lower', r: .22}]);
  for (let i = 1; i < r.tiers; i++) for (let j = 0; j < i; j++) touch.push(['coil-' + i, j ? 'coil-' + j : 'frame', 'the coil lies in itself as it sinks']);
  const w = works({
    parts, links, touch,
    driver: {part: 'crank', unit: 'turns', from: lo, to: hi, rest, secs: 60 * (hi - lo) / 27, by: 'with the davit; the fall is fast on its bollard'},
    drives: {
      lower: {part: 'lower', unit: 'metres', from: r.hoist, to: TRAVEL.out, rest: 0, secs: (TRAVEL.out - r.hoist) / RATE, by: 'rope paid out round the bollard'},
      list: {part: 'list', unit: 'degrees', from: -12, to: 12, rest: 0, secs: 24, by: 'list of the ship: the falls stay plumb'},
      trim: {part: 'trim', unit: 'degrees', from: -12, to: 12, rest: 0, secs: 24, by: 'trim of the ship: the falls stay plumb'},
    },
  });
  w.rig = r; w.spans = spans; return w;
}

// Where the bar of the ring is, in the frame of the davit, and which way is
// plumb there. For whoever hangs a boat in it. lean, list, trim in degrees.
export function hang(w, {lean = w.rig.lean, down = 0, list = 0, trim = 0} = {}) {
  let v = w.at(turns(lean)); for (const [d, x] of [['list', list], ['trim', trim], ['lower', down]]) v = w.at(x, {drive: d, start: v});
  const P = w.pose(v), at = through(P.lower, [w.rig.x, w.rig.y, w.rig.ring]);
  return {state: v, ring: at, plumb: mul(P.lower.Z, -1)};
}
export const ringAt = (w, how) => hang(w, how).ring;

// The heads over a boat stand `apart` metres along the ship, her hooks 2 * hooks:
// each fall then leaves plumb by half the difference. Degrees, for `trim`.
export function slantOf(w, {lean = w.rig.lean, down = 0, apart = 2 * w.rig.hooks} = {}) {
  const r = w.rig, h = hang(w, {lean, down}), eye = through(w.pose(h.state).level, r.eye);
  return r.hand * Math.asin((apart / 2 - r.hooks) / (eye[2] - h.ring[2])) / RAD;
}
// Everything as it stands over the boat: parts posed, and the true ring.
const standing = (w, how = {}) => { const {state, ring} = hang(w, {lean: how.lean, down: how.down, trim: slantOf(w, how)}); return {P: w.pose(state), ring}; };

export function joints(r) {
  return {
    eye: r.eye, ring: [r.x, r.y, r.ring], 'sheave': r.L, bollard: [r.bollard[0], r.bollard[1], .24], coil: [...coilAt(r), 0],
    // For a hand: where a man takes hold of the rope between sheave and bollard,
    // and where it comes off the coil. The rope is 32 mm thick.
    haul: grip(r), pay: mul(add(...feed(r)), .5),
  };
}

// --- rope as it is drawn -------------------------------------------------------------
// Three strands, right-handed. In the store's sheet they stand 15 mm apart up
// the rope and 24 mm round it; here both are brought to the size of this rope.
const SHEET = {up: .015 / (LAY / 3), round: 3 * .024};
function rope(g, pts, {sides = 5, r = ROPE, from = 0, strands = 0, cap = false} = {}) {
  let along = [0]; for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + len(sub(pts[i], pts[i - 1])));
  let side = null; const rows = pts.map((p, i) => {
    const t = pts.ends && i === 0 ? pts.ends[0] : pts.ends && i === pts.length - 1 ? pts.ends[1] : unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])); side ??= unit(cross(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); side = unit(sub(side, mul(t, dot(side, t)))); const other = cross(t, side), q = typeof r === 'function' ? r(along[i] / along.at(-1)) : r;
    return Array.from({length: sides}, (_, j) => { const a = j / sides * TAU, k = strands ? q * (.90 + .10 * Math.cos(3 * (a - TAU * (from + along[i]) / LAY))) : q; return add(p, add(mul(side, k * Math.cos(a)), mul(other, k * Math.sin(a)))); });
  });
  g.loft(rows, {closeU: true, uv: (i, j) => [-j / sides * SHEET.round, (from + along[i]) * SHEET.up]});
  if (cap) for (const [i, s] of [[0, -1], [rows.length - 1, 1]]) { const t = mul(unit(sub(pts[i ? i : 1], pts[i ? i - 1 : 0])), s), c = g.vertex(pts[i], t, [0, 0]), v = rows[i].map(p => g.vertex(p, t, [0, 0])); v.forEach((a, j) => s > 0 ? g.tri(c, a, v[(j + 1) % sides]) : g.tri(c, v[(j + 1) % sides], a)); }
}
const straight = (p, q, step) => { const n = Math.max(1, Math.round(len(sub(q, p)) / step)); return Array.from({length: n + 1}, (_, i) => add(p, mul(sub(q, p), i / n))); };
// An arc in the plane of a sheave: degrees from inboard, up over the top.
// Its ends are cut square to the way the rope goes on, so that lengths join.
const arc = (c, r, a, b, n) => { const s = Math.sign(b - a), P = Array.from({length: n + 1}, (_, i) => { const t = (a + (b - a) * i / n) * RAD; return [c[0] + r * Math.cos(t), c[1], c[2] + r * Math.sin(t)]; }); P.ends = [a, b].map(t => [-s * Math.sin(t * RAD), 0, s * Math.cos(t * RAD)]); return P; };
// Smooth through points.
function curve(P, n) {
  const out = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  out.push(P.at(-1)); return out;
}

const FORM = {
  near: {sides: 8, arc: 12, oval: 36, sheave: 24, turn: 30, small: 8, step: .5, ring: 18, coil: 24, strands: true, bevel: true},
  plain: {sides: 5, arc: 7, oval: 18, sheave: 12, turn: 12, small: 6, step: .5, ring: 12, coil: 18, strands: false, bevel: false},
  far: {sides: 3, arc: 3, oval: 8, sheave: 0, turn: 0, small: 3, step: 9, ring: 0, coil: 7, strands: false, bevel: false},
};
const WHITE = 'store/gloss-white', IRON = 'store/galvanised', WOOD = 'store/walnut-dark';
// The falls are the darkest thing on the deck beside the white davits, darker than the
// shaded planks, in Rau (Olympic) as in st0393 and st0394: tarred, not new manila.
export const FALL = 'store/rope-tarred';

// --- blocks ---------------------------------------------------------------------------
const WIDE = .143, TALL = .178, THICK = .026;        // half of a cheek: 14 inches long
const oval = (n, k = 1) => Array.from({length: n}, (_, i) => { const t = (i + .5) / n * TAU, c = Math.cos(t), s = Math.sin(t), e = .86; return [WIDE * k * Math.sign(c) * Math.abs(c) ** e, TALL * k * Math.sign(s) * Math.abs(s) ** e]; });
const rod = (g, p, q, r, n) => { const Z = unit(sub(q, p)), X = unit(cross(Math.abs(Z[2]) > .9 ? [0, 1, 0] : [0, 0, 1], Z)); g.at({X, Y: cross(Z, X), Z, o: p, flip: false}, () => g.turn([[.0005, 0], [r, 0], [r, len(sub(q, p))], [.0005, len(sub(q, p))]], n)); };
// Drawn about its pin, crown up; the lower block is the same one turned over.
function shell(g, r, F, up) {
  const n = r.n, half = PITCH * n / 2, far = F.sheave === 0; g.mat(WHITE);
  // Cheeks of elm, flat, their edges taken off.
  for (const s of [-1, 1]) {
    const O = oval(F.oval), y = [half, half + THICK - (F.bevel ? .006 : 0), half + THICK], rows = (F.bevel ? [[1, y[0]], [1, y[1]], [.965, y[2]]] : [[1, y[0]], [1, y[2]]]).map(([k, v]) => O.map(([a, b]) => [a * k, s * v, b * k]));
    g.loft(rows, {closeU: true, flip: s > 0, creaseCol: []});
    for (const [row, d] of far ? [[rows.at(-1), s]] : [[rows.at(-1), s], [rows[0], -s]]) { const v = row.map(p => g.vertex(p, [0, d, 0], [p[0], p[2]])); for (let i = 1; i < v.length - 1; i++) d < 0 ? g.tri(v[0], v[i], v[i + 1]) : g.tri(v[0], v[i + 1], v[i]); }
    if (far) continue;
    // Plate over the pin, and the four rivets that hold cheek and iron together.
    const face = s * (half + THICK), dot_ = (x, z, q, h) => rod(g, [x, face - s * .001, z], [x, face + s * h, z], q, F.small);
    if (F.bevel) { dot_(0, 0, .016, .003); for (const a of [-1, 1]) for (const b of [-1, 1]) dot_(a * .052, b * .148, .010, .003); } else dot_(0, 0, .016, .003);
  }
  if (far) return;
  // The iron within: straps between the sheaves, carried out at both ends.
  g.mat(IRON); const straps = n === 3 ? [-PITCH / 2, PITCH / 2] : [-PITCH / 2 * 1.9, PITCH / 2 * 1.9]; // of a treble between its sheaves, of a double along its cheeks
  for (const y of straps) g.box([-.027, y - .0035, -.216], [.027, y + .0035, .216], {step: 3});
  g.mat(WHITE); const w = Math.abs(straps[0]) + .012;
  for (const s of [-1, 1]) g.box([-.030, -w, s * .204], [.030, w, s * .222], {bevel: F.bevel ? .004 : 0, step: 3});
  // Swivel: a neck through the crown, and the eye on it.
  const e = EYE; g.mat(WHITE); rod(g, [0, 0, .222], [0, 0, e - .024], .015, F.small);
  g.at(place(0, 0, 0), () => hoop(g, [0, 0, e], .0265, .0105, [0, 1, 0], F));
  void up;
}
// A ring: middle, radius, thickness, one of the two ways it lies; the other is up.
function hoop(g, c, r, t, way, F, n = F.small + 4) { g.tube(Array.from({length: n + 1}, (_, i) => { const a = i / n * TAU; return add(c, add(mul(way, r * Math.cos(a)), [0, 0, r * Math.sin(a)])); }), t, F.bevel ? 9 : 5); }
function sheave(g, F) {
  if (!F.sheave) return; g.mat(WOOD);
  g.turn(F.bevel ? [[.176, -.021], [.1665, -.010], [.1637, 0], [.1665, .010], [.176, .021]] : [[.176, -.021], [.1637, 0], [.176, .021]], F.sheave, {crease: 60});
  const n = F.sheave, ring = (q, z) => Array.from({length: n + 1}, (_, k) => [q * Math.cos(k / n * TAU), q * Math.sin(k / n * TAU), z]);
  for (const s of [-1, 1]) { const rows = [ring(.176, s * .021), ring(.135, s * .021)]; g.loft(rows, {flip: s < 0, uv: (i, j) => rows[i][j].slice(0, 2)}); } // no more of its side can be seen between the straps
}
const onPin = (g, [x, y, z], draw) => g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, y, z], flip: false}, draw);
const turned = (g, [x, y, z], draw) => g.at({X: [-1, 0, 0], Y: [0, 1, 0], Z: [0, 0, -1], o: [x, y, z], flip: false}, draw);

// The upper block with its shackle in the eye of the arm, and under it the
// thimble round which the rope begins.
function upper(g, r, F) {
  const c = [r.x, r.y, r.top], far = F.sheave === 0;
  g.at(place(...c), () => shell(g, r, F, true));
  if (far) { g.mat(WHITE); g.tube([[r.x, r.y, r.top + .17], r.eye], .03, 3); }
  else {
    // Shackle: its bow lies in the eye, its pin through the swivel.
    const t = .0125, a = r.eye[2] - .0165, b = r.top + EYE; g.mat(WHITE);
    g.tube([[-.036, b - .018], [-.037, b + .03], [-.034, a - .022], [-.020, a - .002], [0, a], [.020, a - .002], [.034, a - .022], [.037, b + .03], [.036, b - .018]].map(([x, z]) => [r.x + x, r.y, z]), t, F.bevel ? 9 : 5, {caps: true});
    rod(g, [r.x - .062, r.y, b], [r.x + .066, r.y, b], .0105, F.small); rod(g, [r.x + .049, r.y, b], [r.x + .062, r.y, b], .018, 6);
    // Becket and thimble.
    hoop(g, [r.x, r.y, r.top - .234], .019, .008, [1, 0, 0], F);
  }
  // Heart of the thimble, the rope laid round it, and the splice below.
  const z = r.top + THIMBLE, heart = k => [[0, .012], [.026, .004], [.040 + k, -.030], [.034 + k * .8, -.075], [.014 + k * .5, -.125], [.004, -.158]], P = k => [...heart(k).map(([x, h]) => [x, h]), ...heart(k).reverse().slice(1).map(([x, h]) => [-x, h])];
  const loop = P(ROPE).map(([x, h]) => [r.x + x, r.y, z - .002 + h + (Math.abs(x) < .03 && h > -.02 ? ROPE : 0)]);
  if (!far) { g.mat(IRON); g.tube(P(0).map(([x, h]) => [r.x + x * .82, r.y, z + h * .95 + .004]), .008, F.bevel ? 7 : 4); }
  g.mat(FALL); if (!far) rope(g, loop, {sides: F.sides, from: 0});
  // Half turns over the sheaves; the last goes on into the hauling part.
  r.at.forEach((y, i) => rope(g, arc([r.x, y, r.top], R, 180, i === r.n - 1 ? haulTop(r) + 38 : 0, F.arc), {sides: F.sides, r: ROPE}));
}
function lowerBlock(g, r, F) {
  const c = [r.x, r.y, r.low], far = F.sheave === 0;
  turned(g, c, () => shell(g, r, F, false));
  if (!far) { g.mat(IRON); const e = r.low - EYE - .003; hoop(g, [r.x, r.y, (e + r.ring) / 2], (e - r.ring) / 2, .013, [1, 0, 0], F, F.ring); } // its upper bar lies in the swivel's eye, 45 mm of room for the hook
  if (far) return; // it hides in the boat, or is 20 m down
  g.mat(FALL); for (const y of r.at) rope(g, arc([r.x, y, r.low], R, 0, -180, F.arc), {sides: F.sides});
}
// Where the hauling part leaves its sheave, degrees from inboard, arm as at sea.
const haulTop = r => { const {up} = hauling(r); return Math.atan2(up[2], up[0]) / RAD; };

// --- hauling part, bollard, what is left over ----------------------------------------
// The straight that touches both sheaves on their upper, inboard side.
function hauling(r) {
  const d = sub(r.L, r.U), dir = unit(d), n = unit(cross(dir, [0, 1, 0])), out = n[2] < 0 ? mul(n, -1) : n; // square to the rope, upward and inboard
  const s = (R - GROOVE) / len(d), k = Math.sqrt(1 - s * s), up = add(mul(out, k), mul(dir, s)); // the upper sheave is the larger, so the rope slants toward the lower
  return {dir: sub(mul(dir, k), mul(out, s)), axis: cross(out, dir), up, a: add(r.U, mul(up, R)), b: add(r.L, mul(up, GROOVE))};
}
// Turns on the bollard: once down past a horn, then figures of eight, each
// laid over the one before. t goes round once for each eight.
const EIGHTS = 1.5; // it leaves toward the coil
const eight = (r, t) => { const g = .034, k = t / TAU, c = .101 + g * 2 * k, b = .064 + g * k, u = Math.cos(2 * t); return [r.bollard[0] + (u > 0 ? c * u : (.066 + g * k) * u), r.bollard[1] - r.hand * .146 * Math.sin(t), .225 - b * Math.sin(2 * t)]; };
const leaving = (r, lane) => { // from the lead sheave down to the bollard
  const y = r.L[1] + lane, C = [r.L[0], y, r.L[2]], to = eight(r, 0), d = [to[0] - C[0], to[2] - C[2]], l = Math.hypot(...d), a = Math.atan2(d[1], d[0]) + Math.acos(GROOVE / l); // the angle at which the straight to `to` touches
  return {C, a: a / RAD, p: [C[0] + GROOVE * Math.cos(a), y, C[2] + GROOVE * Math.sin(a)], to};
};
const grip = r => { const {p, to} = leaving(r, 0); return mul(add(p, to), .5); };
const COIL = {inner: .185, r: .411}; // seven turns, 13.1 m, to a tier: 144 m for the 24 m of a treble fall, 92 of the 96 for a double
const coilAt = r => [.95, r.hand * (Math.abs(r.bollard[1]) + .66)];
function feed(r) { const p = eight(r, EIGHTS * TAU - .02), [x, y] = coilAt(r), d = unit([p[0] - x, p[1] - y, 0]), h = (r.tiers * 2 - 1) * ROPE; return [p, [x + d[0] * COIL.r * .55, y + d[1] * COIL.r * .55, h + 2 * ROPE]]; }

function frame(g, move, r, F, spare) {
  const far = F.sheave === 0; g.mat(FALL); const {C, a, p, to} = leaving(r, 0), hd = haulTop(r), turnOn = Array.from({length: far ? 1 : EIGHTS * F.turn + 1}, (_, i) => eight(r, EIGHTS * TAU * i / (EIGHTS * F.turn || 1)));
  if (far) { rope(g, [...arc(C, GROOVE, hd, a, 1), to], {sides: 3}); g.tube([[r.bollard[0], r.bollard[1] - .16, .225], [r.bollard[0], r.bollard[1] + .16, .225]], .12, 5, {caps: true}); return; }
  const H = hauling(r), begin = R * (180 - hd) * RAD + len(sub(H.b, H.a)) - GROOVE * 22 * RAD; // so far has the lay come
  rope(g, [...arc(C, GROOVE, hd + 22, a, Math.max(4, F.arc)), ...straight(p, to, F.strands ? .018 : .3).slice(1)], {sides: F.strands ? 12 : F.sides, strands: F.strands, from: begin});
  rope(g, [add(to, mul(unit(sub(p, to)), .03)), ...turnOn], {sides: F.sides, r: ROPE, from: begin + GROOVE * (hd + 22 - a) * RAD + len(sub(to, p)) - .03});
  if (spare === 'boat') move('led', () => { // up again beside itself in the lead sheave
    const q = leaving(r, r.hand * 2 * LANE), end = turnOn.at(-1);
    rope(g, [...curve([end, add(end, [.02, r.hand * .05, .10]), add(q.to, [.09, r.hand * .02, .28]), mul(add(q.p, q.to), .5).map((v, i) => i === 0 ? v + .02 : v), q.p], 4), ...arc(q.C, GROOVE, q.a, hd + 4, 4).slice(1)], {sides: F.sides});
  });
}
// The spare rope as Titanic carried it by day: along the hauling part, over it,
// and down under the cover of the boat (st0393). It rides with the hauling part.
// Its middle line; from point `HITCH` on it is on its way into the boat.
// `how`: lean, down and apart, as the options. Given in the axes of `haul-low`, by
// which it is drawn; it ends by the ring where that truly hangs.
const HITCH = 7;
function spareLine(w, how) {
  const r = w.rig, {P, ring} = standing(w, how), M = P['haul-low'], back = undo(M), {dir, b} = hauling(r), h = r.hand, up = k => add(b, mul(dir, -k)), y = h * 2 * LANE, side = (k, s, z = 0) => add(up(k), [0, y * s, z]);
  // Up to where it can fall inside the boat's side; there a hitch over the
  // hauling part holds it: over, round behind, and down. With the arm inboard
  // the hauling part stands steep, and the hitch 1.2 over the ring.
  const B = through(M, b), D = sub(B, through(M, up(1))), K = Math.max((B[0] - ring[0] - .72) / D[0], (B[2] - ring[2] - 1.2) / D[2]), top = (x, s, z) => add(up(K), [x, h * s, z]);
  // In the boat: metres inboard of the ring, toward amidships, and above it. At
  // the hooks she is narrow, so it goes over her gunwale farther along. In the
  // cutter, who has no cover, it lies between her benches, short of the thwart.
  const at = (x, s, z) => through(back, add(ring, [x, h * s, z])), cutter = r.boat === 'cutter';
  return [side(0, 1), side(K * .3, 1.1), side(K * .6, 1.5, -.03), side(K - .28, 1.1), top(.03, .016, .036), top(.0, -.030, .012), top(-.032, -.006, -.036), top(-.058, .05, -.14),
    ...(cutter ? [at(.50, .22, .62), at(.26, .62, .28), at(.14, .84, -.10), at(.12, .88, -.42)] : [at(.66, .22, .80), at(.70, .70, .46), at(.68, 1.08, .20), at(.62, 1.20, -.12)])];
}
function stowed(g, w, how, F) { g.mat(FALL); rope(g, curve(spareLine(w, how),F.sheave ? (F.strands ? 6 : 3) : 1), {sides: F.sides}); }
// One tier of the coil, wound inward. The top one is drawn in full.
function tier(g, r, i, F) {
  const [x, y] = coilAt(r), top = i === r.tiers - 1, z = (2 * i + 1) * ROPE; g.mat(FALL);
  if (F.sheave === 0) { if (top) { const n = F.coil, ring = Array.from({length: n}, (_, k) => [x + COIL.r * Math.cos(k / n * TAU), y + COIL.r * Math.sin(k / n * TAU)]), v = ring.map(p => g.vertex([...p, z + ROPE], [0, 0, 1], [...p])); for (let k = 1; k < n - 1; k++) g.tri(v[0], v[k], v[k + 1]); } else if (i === 0) g.loft([0, 2 * ROPE].map(h => Array.from({length: F.coil}, (_, k) => [x + COIL.r * Math.cos(k / F.coil * TAU), y + COIL.r * Math.sin(k / F.coil * TAU), h])), {closeU: true}); return; }
  if (!F.bevel) { // from a few metres off: what shows of each tier, its outside, and the top of the last
    const n = F.coil, out = COIL.r - .003, at = (q, k, h) => [x + q * Math.cos(k / n * TAU), y + q * Math.sin(k / n * TAU), h], long = q => k => (k / n * TAU * q + i * .031) * SHEET.up;
    const band = (row, q, m = n) => g.loft([0, 1].map(e => Array.from({length: m + 1}, (_, k) => row(k, e))), {uv: (e, k) => [e * SHEET.round / 2, long(q)(k)]});
    band((k, e) => at(out, k, z + (e ? ROPE : -ROPE)), out); if (!top) return;
    const m = Math.round((COIL.r - COIL.inner) / (2 * ROPE)); band((k, e) => at(out - 2 * ROPE * (Math.floor(k / n) + Math.max(0, k / n % 1 - .8) * 5 + e), k, z + ROPE), COIL.r - .1, (m - 1) * n); return;
  }
  // Close by: the side of each rope that shows, rounded. `from`, `to`: degrees
  // round the rope, 0 outward, 90 up.
  const n = F.coil, shift = i * 2.4, wave = i % 3 * .003 - .003, bend = (q, turns, from, to, bands, m) => {
    const rows = Array.from({length: bands + 1}, (_, e) => { const b = (from + (to - from) * e / bands) * RAD; return Array.from({length: turns * m + 1}, (_, k) => { const a = shift + k / m * TAU, f = k / m % 1, s = q - (turns > 1 ? 2 * ROPE * (Math.floor(k / m) + Math.max(0, f - .8) * 5) : 0) + ROPE * Math.cos(b); return [x + s * Math.cos(a), y + s * Math.sin(a), z + ROPE * 1.12 * Math.sin(b)]; }); }); // each turn steps in to the next in its last fifth
    g.loft(rows, {uv: (e, k) => [(from + (to - from) * e / bands) / 360 * SHEET.round, (k / m * TAU * (q - (turns > 1 ? ROPE * k / m : 0)) + i * .031) * SHEET.up]});
  };
  if (!top) { bend(COIL.r - ROPE + wave, 1, -90, 90, 3, n); bend(COIL.inner + wave, 1, 90, 270, 3, Math.round(n * .6)); return; }
  bend(COIL.r - ROPE, Math.round((COIL.r - ROPE - COIL.inner) / (2 * ROPE)) + 1, -60, 230, 4, n); // a spiral from the rim to the hole
}

// The line between the two heads over a boat, this one's half: t 0 at the head, 1
// in the middle. The other head stands `apart` metres along the ship, `rise` metres
// higher and `askew` metres farther inboard; both halves end midway, so they meet,
// and in one slope. In the axes of `level`: a fall drawn in leaves it where it is.
// Hers hang unlike: .07 and .14 to .21 under the straight line in st0393, .25 in
// st0394. All ours hang alike, by an amount within that range; it was .42.
const SAG = .18;
const headLine = (r, {apart = 2 * r.hooks, rise: up = 0, askew = 0}, t) => [r.x - .01 + askew / 2 * t, r.y + r.hand * apart / 2 * t, r.eye[2] + .055 + up / 2 * t - SAG * (1 - (1 - t) ** 2)];

// --- all of it ------------------------------------------------------------------------
export function draw(g, p, w) {
  const r = w.rig, F = FORM[p.with.form], far = F.sheave === 0, spare = p.with.spare, S = {sides: F.sides}, thin = ROPE - .0004;
  const coil = () => {
    for (let i = 0; i < r.tiers; i++) if (i) p.move('coil-' + i, () => tier(g, r, i, F)); else tier(g, r, i, F);
    g.mat(FALL); const [a, b] = feed(r); if (!far) p.move('feed', () => { // on from the last turn, up and over the rim of the coil
      const [x, y] = coilAt(r), d = unit([a[0] - x, a[1] - y, 0]), rim = (q, h) => [x + d[0] * q, y + d[1] * q, b[2] + h];
      rope(g, curve([a, add(a, [.01, r.hand * .07, -.03]), rim(COIL.r + .075, -.13), rim(COIL.r - .03, .012), b, rim(COIL.r * .55 - .09, -.03)], F.strands ? 4 : 2), S);
    });
  }, rest = () => { for (const n of w.names) if (!w.parts[n].hidden) p.move(n, () => {}); }; // what this form or this state leaves out
  if (spare === 'coil') { coil(); rest(); return; } // by itself: that night it comes to the falls that hung there by day
  frame(g, (n, f) => p.move(n, f), r, F, spare);
  p.move('trim', () => upper(g, r, F)); p.move('lower', () => lowerBlock(g, r, F));
  if (!far) for (let i = 0; i < r.n; i++) { p.move('u' + (i + 1), () => onPin(g, [r.x, r.at[i], r.top], () => sheave(g, F))); p.move('l' + (i + 1), () => onPin(g, [r.x, r.at[i], r.low], () => sheave(g, F))); }
  // Between the blocks. Of each group: how far its ropes lie from its pins.
  const ys = {s: [[0, 0]], a: r.at.slice(0, -1).map((y, i) => [y, r.at[i + 1]]), b: r.at.map(y => [y, y])};
  for (const [k, s] of Object.entries(w.spans)) {
    const m = [0, 1].map(e => k === 's' ? 0 : ys[k].reduce((a, v) => a + v[e], 0) / ys[k].length), off = ys[k].map(v => v[0] - m[0]), at = (l, o) => add(add(s.p, mul(s.d, l)), [0, o, 0]);
    g.mat(FALL);
    if (far) { p.move(k + '-mid', () => off.forEach(o => rope(g, [at(s.a, o), at(s.z, o)], S))); p.move(k, () => off.forEach(o => rope(g, [at(0, o), at(s.a + .03, o)], S))); p.move(k + '-low', () => off.forEach(o => rope(g, [at(s.z - .03, o), at(s.l, o)], S))); continue; }
    // Drawn the way the rope runs, down inboard and up outboard, each from where
    // the strands stand at its sheave: half way round are 16 1/2 of them.
    const up = k === 'b', half = LAY / 6, run = (l, m, from, more) => off.forEach(o => rope(g, up ? straight(at(m, o), at(l, o), F.step) : straight(at(l, o), at(m, o), F.step), {...S, from, ...more}));
    p.move(k, () => k === 's' ? off.forEach(o => rope(g, [0, .035, .12, .34, s.t].map(l => at(l, o)), {...S, r: t => { const l = t * s.t; return ROPE * (l < .035 ? 1 + 17.7 * l : 1 + .62 * Math.max(0, (.34 - l) / .305)); }})) : run(0, s.t, up ? -s.t : half)); // the splice tapers into the rope
    p.move(k + '-mid', () => run(s.a, s.z, up ? -s.z : (k === 's' ? 0 : half) + s.a, {r: thin}));
    p.move(k + '-low', () => { if (k !== 's') return run(s.l - s.t, s.l, up ? half : -s.t); const P = straight(at(s.l - s.t, 0), at(s.l, 0), F.step); P.ends = [s.d, [0, 0, -1]]; rope(g, P, {...S, from: -s.t}); });
  }
  // The hauling part.
  const H = hauling(r), up = l => add(H.a, mul(H.dir, l)), low = l => add(H.b, mul(H.dir, -l)), c = len(sub(H.b, H.a)), gone = R * (180 - haulTop(r)) * RAD, phase = gone + c - LONG;
  g.mat(FALL);
  if (far) { p.move('haul', () => rope(g, [H.a, up(LONG)], S)); p.move('haul-low', () => rope(g, [low(LONG), H.b], S)); }
  else {
    const top = haulTop(r); p.move('haul', () => rope(g, [...arc(r.U, R, top + 45, top, 5).slice(0, -1), ...straight(H.a, up(LONG), F.step)], {...S, from: gone - R * 45 * RAD}));
    p.move('haul-low', () => rope(g, [...straight(low(LONG), H.b, F.step), ...arc(r.L, GROOVE, top, top - 26, 3).slice(1)], {...S, r: thin, from: phase}));
    p.move('run', () => rope(g, straight(up(LAY + .02), up(LONG - LAY), F.step), {...S, r: ROPE + .0004, from: gone + LAY + .02}));
    p.move('run-low', () => rope(g, straight(low(LONG - LAY * 1.5), low(LAY * .3), F.step), {...S, r: ROPE + .0002, from: phase + LAY * 1.5}));
  }
  if (spare === 'boat') p.move('stow', () => stowed(g, w, p.with, F)); else coil();
  rest();
  // The line between the heads, this half of it, and the rope for the men.
  if (p.with.span) {
    const e = headLine(r, p.with, 0), h = r.hand, n = far ? 2 : F.strands ? 12 : 6;
    p.move('level', () => { g.mat('store/wire-rope'); g.tube(Array.from({length: n + 1}, (_, i) => headLine(r, p.with, i / n)), .006, far ? 3 : 5); if (!far) { g.mat(FALL); rope(g, [add(e, [0, h * .085, .03]), add(e, [0, h * .09, -.01]), add(e, [0, h * .092, -.05])], {sides: F.sides + 1, r: .024, cap: true}); } });
    p.move('life', () => { g.mat(FALL); const o = [0, h * .165, 0]; rope(g, straight(add([r.x, r.y, r.eye[2] - .02], o), add([r.x, r.y, r.ring + .25], o), F.step), {sides: far ? 3 : F.sides, r: .011, cap: !far}); });
    // It hangs with the fall, so its head is where the slant of the fall has it.
    if (!far) p.move('level', () => { const {P} = standing(w, p.with), head = through(undo(P.level), through(P.trim, [r.x, r.y + h * .165, r.eye[2] - .03])); g.mat(FALL); rope(g, curve([add(e, [0, h * .092, -.04]), add(e, [.0, h * .13, -.05]), head], 3), {sides: F.sides, r: .011}); });
  }
}

export const common = {
  evidence: 'British report 1912, life-saving appliances: treble blocks of elm, double for the cutters, lignum vitae roller sheaves, bound inside with iron, swivel eyes, manila rope; Wilding q20929 to 20931: 12 parts to a boat, one bears 5 to 5 1/2 tons; Rau, Olympic, June 1911: form and size; st0393, Titanic, 11 April 1912: the spare rope led into the boat; Lightoller and Clench: coiled on deck that night',
  status: 'inferred',
  note: 'Number of sheaves, stuffs and swivels are the report’s. Sizes of block and rope are measured on Rau’s plate of Olympic. Order of reeving, form of iron and ring, number of turns on the bollard and the size of the coil are inferred.',
  mount: 'floor', wear: 1, material: WHITE, budget: 4000,
  // spare: 'boat' by day, the rope left over led into the boat; 'deck' that night, coiled down; 'coil' only that coil. span: the line between the heads.
  // The other head over the same boat, in metres: `apart` from this one along the ship, `rise` higher, `askew` farther inboard.
  // lean, down: of the arm and of the boat, as hang() takes them, when the pose is not that at sea.
  // `apart`, `lean` and `down` have the values of a plumb fall at sea: object().
  options: {form: 'plain', spare: 'boat', span: true, rise: 0, askew: 0},
  forms: {near: {with: {form: 'near'}, at: 2, budget: 14000}, far: {with: {form: 'far'}, at: 22, budget: 370}},
};
export function object(name, label, how) {
  const r = rig(how), w = drive(r);
  return {...common, name, label, works: w, options: {...common.options, apart: 2 * r.hooks, lean: r.lean, down: 0}, joints: joints(r), look: [r.x + R, r.y, r.top], draw: (g, p) => draw(g, p, w)};
}
export {headLine, spareLine, HITCH, curve, eight, EIGHTS, COIL, coilAt, leaving, hauling, feed, under, PITCH as SPACE, EDGE};
