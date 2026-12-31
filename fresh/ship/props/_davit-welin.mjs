// The Welin double-acting quadrant davit, single and twin: see
// crew/props/davit-welin.md for every size and where it was read.
//
// Axes: x inboard (the crank's end is the front), y along the ship, z up from
// the deck. The outer foot stands at the deck edge, x = -EDGE.
//
// Everything is drawn assembled, as it hung at sea, each moving part inside its
// own p.move. How far each goes follows from the teeth and the thread.
import {add, sub, mul, dot, cross, unit, len, place} from '../core.mjs';
import {sheet} from '../sheets.mjs';
import {works} from '../works.mjs';

const RAD = Math.PI / 180, TAU = 2 * Math.PI, INCH = .0254;
export const EDGE = 1.0, PIVOT = 1.06, EYE = 3.20;
// Teeth. Rack: patent 938,447 and Fig. 1. Wheels and thread: Figs 4, 5.
export const RACK = {teeth: 86, module: 2.875 * INCH / Math.PI}, WHEELS = {crank: 14, screw: 24, module: .875 * INCH / Math.PI}, LEAD = 11 / 16 * INCH;
export const R = RACK.teeth * RACK.module / 2, HALF = {in: 54.5, out: 45.5}; // farther on the inboard side: Fig. 1 leans 50 degrees in, 40 out
const CENTRES = (WHEELS.crank + WHEELS.screw) * WHEELS.module / 2, wheel = n => n * WHEELS.module / 2;
const LEAN0 = 6.3, D0 = 1.04;                     // Fig. 1: the lean drawn, and where the pivot stands then
export const LEAN = {in: 8, sea: -9, out: -40.5}; // degrees, inboard positive
export const pivotX = lean => D0 - EDGE + R * (lean - LEAN0) * RAD;
// Eye of the arm at a lean: [x, z]. For the falls and the boat.
export const eyeAt = l => [pivotX(l) + EYE * Math.sin(l * RAD), PIVOT + EYE * Math.cos(l * RAD)];
const SEA = pivotX(LEAN.sea), BED = PIVOT - R, SOLE = BED - 1.25 * RACK.module; // way of the rim; foot of the rack's teeth

// y of the parts: web of the frame, screw, plane of the arm, sheave, bollard.
export const SETS = {
  single: {hands: [1], half: .066, web: -.050, screw: .018, arm: .132, sheave: .33, bollard: .44, foot: .345, plate: [-.08, .20]},
  twin: {hands: [1, -1], half: .145, web: 0, screw: .0967, arm: .214, sheave: .42, bollard: .52, foot: .375, plate: [-.28, .28]},
};
SETS.left = {...SETS.single, hands: [-1]}; // a single with its arm toward -y; its screw is right-handed all the same
export const REACH = .743, SHEAVE = [1.08, 1.22], BOLLARD = .77;
const GUIDE = 1.095, SCREW = 1.016;
// The bracket of a twin hangs from a pin and is thrown over to one wheel; that
// of a single is fixed. `tilt` is what brings the teeth to their right depth.
const PIN = SCREW + .1207, HANG = .2257;
export const TILT = (() => { const {screw} = SETS.twin, l = Math.hypot(screw, PIN - SCREW); return (Math.atan2(screw, PIN - SCREW) - Math.acos((HANG ** 2 + l * l - CENTRES ** 2) / (2 * HANG * l))) / RAD; })();
// The eccentric in the fork: its pin, how far the lever is thrown, and how much
// it is off centre to swing the bracket by TILT. Past 90 degrees it locks.
const FORK = SCREW - .319, THROW = 100, ECCENTRIC = (() => { const t = Math.tan(TILT * RAD); return (PIN - FORK) * t / (Math.sin(THROW * RAD) + t * Math.cos(THROW * RAD)); })();
const swung = deg => Math.atan2(ECCENTRIC * Math.sin(deg * RAD), PIN - FORK - ECCENTRIC * Math.cos(deg * RAD)) / RAD;
const SIDE = {y: SETS.single.screw - Math.sqrt(CENTRES ** 2 - .085 ** 2), z: SCREW - .085};
export const shaft = set => set === 'twin' ? [HANG * Math.sin(TILT * RAD), PIN - HANG * Math.cos(TILT * RAD)] : [SIDE.y * SETS[set].hands[0], SIDE.z];
const X = d => d - EDGE;
// The handle (Engineering, Fig. 1): one bar, bent round into the grip, with two bosses on
// the side away from it: one on the square of the shaft, one at the short end, which gives
// the longer throw drawn dashed in Fig. 3. `shipped`, `stowed`: middle of the bar on the
// square, the bosses toward the davit or, turned about as in Rau, toward the deck; `clear`:
// how far it is drawn off to be turned about clear of sheaves and shaft.
export const HANDLE = {throw: .27, end: .19, grip: .68, bend: .045, r: .0155, bar: .013, boss: .037, lean: 41, shipped: 2.340, stowed: 2.303, clear: .75, square: [2.285, 2.368]};
function stowed(set) { const [y, z] = shaft(set), a = HANDLE.lean * SETS[set].hands[0] * RAD, d = [0, Math.sin(a), Math.cos(a)], x = X(HANDLE.stowed) + HANDLE.bar + HANDLE.boss + .008; /* a staple on the face of the end boss, so the chain swings clear before it */ return {d, eye: [x, y - d[1] * (HANDLE.end + .024), z - d[2] * (HANDLE.end + .024)]}; }

const PAINT = 'store/gloss-white', BRIGHT = 'store/steel-forged', BLACK = 'store/black-paint', GREASE = 'store/iron-oily', COVER = 'store/canvas-painted';
const FORM = {
  near: {ring: 32, small: 16, bar: 14, arc: 36, spine: 18, bevel: true, folds: 40, foldSides: 12, letters: true, bolts: true, windows: 5, gear: true, chain: true, corner: 5},
  plain: {ring: 18, small: 10, bar: 8, arc: 18, spine: 11, bevel: false, folds: 16, foldSides: 8, letters: false, bolts: true, windows: 3, gear: false, chain: false, corner: 3},
  far: {ring: 8, small: 5, bar: 4, arc: 6, spine: 6, bevel: false, folds: 1, foldSides: 4, letters: false, bolts: false, windows: 1, gear: false, chain: false, corner: 1},
};

// What the three objects share.
export const common = {
  evidence: 'Engineering, 1 July 1910, Figs 1 to 5, naming Titanic and Olympic; US patent 938,447; Shipbuilder 1911, Fig. 143; Rau 1911; st0393, st0394 (Titanic, 11 April 1912)',
  status: 'maker',
  note: 'Sizes from the maker\'s drawing, borne out by four photographs. Tooth counts are read from the drawn circles and from the patent; thickness of webs and the word WELIN\'S on the arm are inferred.',
  mount: 'floor', wear: 1, material: 'store/gloss-white',
  options: {form: 'plain', cover: true, bollard: true},
  forms: {near: {with: {form: 'near'}, at: 4}, far: {with: {form: 'far'}, at: 26}},
  look: [.9, .1, 1.0],
};

// How it works. The crank is turned; all else follows by teeth and thread.
// Turning it clockwise, as the man sees it, swings the boat out.
const NUT = .10, COVERS = {out: .05, in: 1.975}, TEETH = {y: -.0335, wide: .043}; // half the block; ends of the cover, from the deck edge
export const turns = lean => (SEA - pivotX(lean)) / LEAD * WHEELS.screw / WHEELS.crank;
export function drive(set) {
  const q = SETS[set], [sy, sz] = shaft(set), twin = set === 'twin', parts = {}, links = [], touch = [], ends = {};
  if (twin) {
    parts.lever = {turn: [-1, 0, 0], at: [X(2.08), 0, FORK], zero: THROW}; parts.bracket = {turn: [1, 0, 0], at: [X(2.14), 0, PIN], zero: TILT};
    links.push({name: 'fork', cam: ['lever', 'bracket'], law: Array.from({length: 41}, (_, i) => [-THROW + i * THROW / 20, swung(-THROW + i * THROW / 20)])}); touch.push(['lever', 'frame', 'its pin in the post', {at: [X(2.01), 0, FORK], r: .05}], ['bracket', 'frame', 'the pin it hangs on', {at: [X(2.17), 0, PIN], r: .06}]);
  }
  parts.crank = {turn: [-1, 0, 0], at: [X(2.09), sy, sz], ...(twin && {on: 'bracket'})};
  // The handle comes off the square of the shaft: drawn off, turned about its own arm and
  // pushed on again. The chain at its end hangs plumb however it is held.
  const {d, eye} = stowed(set), to1 = {ship: 1, off: HANDLE.shipped - HANDLE.stowed, handle: 180, 'chain-turn': -180};
  Object.assign(parts, {ship: {slide: [1, 0, 0], hidden: true}, off: {slide: [1, 0, 0], on: 'crank', hidden: true}, handle: {turn: d, at: [X(HANDLE.stowed), sy, sz], on: 'off'}, 'chain-turn': {turn: d, at: eye, on: 'handle', hidden: true}, chain: {turn: [-1, 0, 0], at: eye, on: 'chain-turn'}});
  links.push({name: 'drawn off and pushed on', cam: ['ship', 'off'], law: [[0, 0], [.35, HANDLE.clear], [.65, HANDLE.clear], [1, to1.off]]}, {name: 'turned about', cam: ['ship', 'handle'], law: [[0, 0], [.35, 0], [.65, 180], [1, 180]]},
    {name: 'chain plumb, turned about', cam: ['ship', 'chain-turn'], law: [[0, 0], [.35, 0], [.65, -180], [1, -180]]}, {name: 'chain plumb, cranked', cam: ['crank', 'chain'], law: [[-1e5, 1e5], [1e5, -1e5]]});
  touch.push(['handle', 'crank', 'its square hole on the square of the shaft', {at: [X(2.33), sy, sz], on: 'crank', r: .07}], ['chain', 'handle', 'ring in the end eye', {at: eye, on: 'handle', r: .05}]);
  const ship = {part: 'ship', unit: 'metres', from: 0, to: 1, rest: 0, secs: 6, by: 'the handle drawn off its square, turned about and pushed on again'};
  q.hands.forEach((h, i) => {
    const k = twin ? '-' + 'ab'[i] : '', n = name => name + k, y = h * q.screw;
    parts[n('screw')] = {turn: [1, 0, 0], at: [X(2.09), y, SCREW]};
    parts[n('nut')] = {slide: [1, 0, 0], at: [SEA, y, SCREW]};
    parts[n('arm')] = {turn: [0, 1, 0], at: [SEA, h * (q.arm + TEETH.y), PIVOT], on: n('nut'), zero: LEAN.sea};
    // The cover gathers on the side the block goes to and draws out on the other.
    parts[n('cover-out')] = {stretch: [1, 0, 0], at: [X(COVERS.out), y, SCREW], length: SEA - NUT - X(COVERS.out)};
    parts[n('cover-in')] = {stretch: [-1, 0, 0], at: [X(COVERS.in), y, SCREW], length: X(COVERS.in) - SEA - NUT};
    links.push(
      {name: n('wheels'), gear: ['crank', n('screw')], teeth: [WHEELS.crank, WHEELS.screw], module: WHEELS.module, width: .055, ...(twin && {when: {bracket: h * TILT}})},
      {name: n('thread'), screw: [n('screw'), n('nut')], lead: LEAD, hand: 'right'},
      {name: n('rack'), rack: [n('arm'), 'frame'], teeth: RACK.teeth, module: RACK.module, toward: [0, 0, -1], width: TEETH.wide},
      {name: n('gather'), cam: [n('nut'), n('cover-out')], law: [[-1, -1], [1, 1]]}, {name: n('draw'), cam: [n('nut'), n('cover-in')], law: [[-1, 1], [1, -1]]});
    // Only where they do run in one another; anywhere else a crossing counts.
    touch.push([n('screw'), n('nut'), 'thread', {at: [SEA, y, SCREW], on: n('nut'), r: .13}], [n('arm'), n('nut'), 'pivot', {at: [SEA, h * (q.arm + WEB[0]), PIVOT], on: n('nut'), r: .10}], [n('nut'), 'frame', 'slides on the guide bar', {at: [SEA, y, GUIDE], on: n('nut'), r: .13}],
      ...[.03, 2.01].map(d => [n('screw'), 'frame', 'bearing in the post', {at: [X(d), y, SCREW], r: .06}]));
    ends[n('arm')] = [LEAN.in, LEAN.out];
  });
  touch.push(['crank', twin ? 'bracket' : 'frame', 'its bearing', {at: [X(2.21), sy, sz], ...(twin && {on: 'bracket'}), r: .10}]);
  const all = {part: 'crank', unit: 'turns', from: turns(LEAN.in), to: turns(LEAN.out), rest: 0, secs: 60 * (turns(LEAN.out) - turns(LEAN.in)) / 27, by: 'one man at the crank, 27 turns a minute (Pitman: out in about two minutes)'};
  // Nobody turns it with the handle stowed: to turn it sets the handle as shipped.
  if (!twin) return works({driver: {...all, set: to1}, drives: {ship}, parts, links, ends, touch});
  // One arm at a time: the lever is thrown over to the wheel that is wanted.
  const to = h => ({lever: h * THROW, bracket: h * TILT, ...to1});
  return works({
    // How far an arm has come is told by its own block: the crank turns for both.
    driver: {...all, reads: 'nut-a', without: ['wheels-b'], set: to(1)},
    // In the order in which a man does them, since the page goes through them so.
    drives: {throw: {part: 'lever', unit: 'degrees', from: THROW, to: -THROW, rest: THROW, secs: 2, by: 'the lever thrown over by hand', set: to1, without: ['wheels-a', 'wheels-b']}, b: {...all, reads: 'nut-b', without: ['wheels-a'], set: to(-1)}, ship},
    parts, links, ends, touch,
  });
}
export function joints(set) {
  const q = SETS[set], [x, z] = eyeAt(LEAN.sea), out = {};
  q.hands.forEach((h, i) => { const n = 'ab'[i]; out['eye-' + n] = [x, h * (q.arm + REACH), z]; out['sheave-' + n] = [SHEAVE[0], h * q.sheave, SHEAVE[1] + .13]; out['bollard-' + n] = [BOLLARD, h * q.bollard, .24]; });
  return out;
}

// --- helpers -------------------------------------------------------------------
// A closed body from rings of points, outside outside whichever way they run.
function body(g, rows, {caps = true, crease = true, creaseRow = []} = {}) {
  const n = rows[0].length, mid = rows.map(r => mul(r.reduce((a, b) => add(a, b)), 1 / n)); let s = 0;
  for (let i = 1; i < rows.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; s += dot(cross(sub(rows[i - 1][k], rows[i - 1][j]), sub(rows[i][j], rows[i - 1][j])), sub(rows[i - 1][j], mid[i - 1])); }
  g.loft(rows, {closeU: true, flip: s < 0, creaseCol: crease ? Array.from({length: n + 1}, (_, i) => i) : [], creaseRow});
  if (caps) for (const [r, m, o] of [[rows[0], mid[0], mid[1]], [rows.at(-1), mid.at(-1), mid.at(-2)]]) {
    const out = unit(sub(m, o)); let nn = [0, 0, 0]; r.forEach((p, j) => { nn = add(nn, cross(sub(p, m), sub(r[(j + 1) % n], m))); });
    const good = dot(nn, out) > 0, v = r.map(p => g.vertex(p, mul(unit(nn), good ? 1 : -1), [p[0] + p[1], p[2]]));
    for (let j = 1; j < n - 1; j++) good ? g.tri(v[0], v[j], v[j + 1]) : g.tri(v[0], v[j + 1], v[j]);
  }
}
// A rectangle with, or without, its corners taken off.
const rect = (u, v, bevel, e = .006) => bevel ? [[-u, -v + e], [-u + e, -v], [u - e, -v], [u, -v + e], [u, v - e], [u - e, v], [-u + e, v], [-u, v - e]] : [[-u, -v], [u, -v], [u, v], [-u, v]];
const along = (g, p, q, draw) => { const Z = unit(sub(q, p)), X = unit(cross(Math.abs(Z[2]) > .9 ? [0, 1, 0] : [0, 0, 1], Z)); g.at({X, Y: cross(Z, X), Z, o: p, flip: false}, () => draw(g, len(sub(q, p)))); };
const rod = (g, p, q, r, n) => along(g, p, q, (g, l) => g.turn([[.0005, 0], [r, 0], [r, l], [.0005, l]], n));
const bolt = (g, p, dir, r = .017, h = .014) => along(g, p, add(p, mul(dir, h)), g => g.turn([[r, 0], [r, h], [.0005, h]], 6, {crease: 20}));
// Turned about a pin through (·, y, z) fore and aft of nothing: about x, or about y.
const aboutX = (deg, y, z) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return {X: [1, 0, 0], Y: [0, c, s], Z: [0, -s, c], o: [0, y - c * y + s * z, z - s * y - c * z], flip: false}; };
const aboutY = (deg, x, z) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return {X: [c, 0, -s], Y: [0, 1, 0], Z: [s, 0, c], o: [x - c * x - s * z, 0, z + s * x - c * z], flip: false}; };
// Corners of a polygon rounded.
function round(pts, r, n) {
  return pts.flatMap((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(p[2] ?? r, la * .45, lb * .45);
    const s = [p[0] + (a[0] - p[0]) / la * q, p[1] + (a[1] - p[1]) / la * q], e = [p[0] + (b[0] - p[0]) / lb * q, p[1] + (b[1] - p[1]) / lb * q];
    return Array.from({length: n + 1}, (_, k) => { const t = k / n; return [0, 1].map(c => (1 - t) ** 2 * s[c] + 2 * t * (1 - t) * p[c] + t * t * e[c]); });
  });
}
// A flat casting: both faces, the walls of its holes and, if asked, its edge.
function plate(g, ring, holes, y, t, {edge = false} = {}) {
  // `sheet` leaves out strips under 2 mm, which would show as slits: so points
  // stand on a grid of 4 mm one way.
  const snap = r => r.map(([b, a]) => [Math.round(b * 250) / 250, a]); ring = snap(ring); holes = holes.map(snap);
  for (const s of [-1, 1]) sheet(g, ring, {holes, lift: ([b, a]) => [b, y + s * t / 2, a], normal: () => [0, s, 0], flip: s > 0, step: 9});
  const wall = (r, inside) => {
    const area = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    g.loft([-1, 1].map(s => [...r, r[0]].map(([b, a]) => [b, y + s * t / 2, a])), {flip: (area > 0) === inside});
  };
  for (const h of holes) wall(h, true); if (edge) wall(ring, false);
}

// --- the frame -----------------------------------------------------------------
// Fig. 1 in metres from the deck edge: a web with a wide opening, cast in one
// with the flange that runs up the outer post, over the top and down again.
const OPENING = [[.115, 1.19], [1.90, 1.19], [1.90, 1.0], [1.70, .34, .10], [1.60, .175, .08], [.40, .175, .10], [.30, .42, .10], [.115, 1.0]].map(([d, z, r]) => [X(d), z, r]);
const LIGHTS = [[[.095, .60], [.245, .235], [.215, .17], [.095, .20]], [[1.86, .60], [1.90, .60], [1.90, .20], [1.80, .165], [1.775, .24]]].map(h => h.map(([d, z]) => [X(d), z]));

function frame(g, q, F) {
  const n = F.corner, far = F.ring < 10, T = .045;
  g.mat(PAINT);
  if (far) {
    // Legs and foot only: at 25 m the lights in the legs are two pixels.
    for (const l of [[[0, .05], [.36, .05], [.05, 1.0], [0, 1.0]], [[1.67, .05], [2.03, .05], [2.03, 1.0], [1.95, 1.0]]]) plate(g, l.map(([d, z]) => [X(d), z]), [], q.web, .02);
  } else plate(g, [[X(.02), .03], [X(2.0), .03], [X(2.0), 1.18], [X(1.93), 1.26], [X(.10), 1.26], [X(.02), 1.18]], [round(OPENING, .05, n), ...LIGHTS.map(h => round(h, .03, n))], q.web, .022);
  // The flange. Broad at the top, narrow on the posts, splayed at the feet.
  const post = .058, wide = [[.03, q.foot * .62], [.10, .13], [.17, .085], [.36, .064], [.80, post], [1.06, Math.max(post, q.half * .8)]];
  const up = far ? [wide[0], wide[2], wide[5]] : wide, turnUp = Array.from({length: n + 1}, (_, i) => (i / n) * 90);
  const path = [...up.map(([z, w]) => ({p: [0, z], n: [1, 0], w, t: T})), ...turnUp.map(a => ({p: [.13 - .13 * Math.cos(a * RAD), 1.16 + .13 * Math.sin(a * RAD)], n: [Math.cos(a * RAD), -Math.sin(a * RAD)], w: q.half, t: T + (.10 - T) * a / 90}))];
  const back = path.map(s => ({...s, p: [2.03 - s.p[0], s.p[1]], n: [-s.n[0], s.n[1]]})).reverse();
  // The outer post stays narrow to its foot: the corner of the quadrant comes past it.
  for (const s of path) if (s.p[1] < .4) s.w = .062;
  body(g, [...path, ...back].map(({p, n, w, t}) => {
    const m = [p[0] + n[0] * t / 2, p[1] + n[1] * t / 2];
    return rect(t / 2, w, F.bevel, .008).map(([u, v]) => [X(m[0] + n[0] * u), v, m[1] + n[1] * u]);
  }), {caps: false});
  // The foot: a sole the length of the frame, broad at both ends. On it a way
  // for the smooth rim of each quadrant and, beside it, the rack.
  const [a, b] = q.plate, e = far ? 0 : .005, f = q.foot;
  g.box([X(.19), a, 0], [X(1.84), b, SOLE], {bevel: e, step: 3});
  for (const [s, t] of [[-.0, .19], [1.84, 2.07]]) g.box([X(s), -f, 0], [X(t), f, SOLE], {bevel: e, step: 3});
  for (const h of q.hands) { const y = [h * (q.arm - .010), h * (q.arm + .060)].sort((a, b) => a - b); g.box([X(.05), y[0], SOLE - .002], [X(1.98), y[1], BED], {bevel: far ? 0 : .003, step: 3}); }
  if (far) return;
  for (const [s, t] of [[.0, .16], [1.90, 2.03]]) for (const h of [-1, 1]) for (const x of [s + .035, t - .03]) for (const y of [f - .035, f - .095]) if (F.bolts) bolt(g, [X(x), h * y, SOLE], [0, 0, 1]);
  // A shelf across the inner post under the gear, and the ring cast on its foot.
  g.box([X(1.80), q.web - .045, .70], [X(1.99), q.web + .045, .725], {bevel: .003, step: 3});
  if (F.gear) g.tube(Array.from({length: 15}, (_, i) => { const t = i / 14 * TAU; return [X(2.03), q.foot * .42 + .034 * Math.cos(t), .115 + .042 * Math.sin(t)]; }), .012, 8);
}

// --- the arm with its quadrant ---------------------------------------------------
// Along the arm from the pivot: a up its axis, c out over the boat, the two
// edges across, half the depth of the section. Figs 1 and 2.
const SPINE = [[.17, 0, -.165, .125, .062], [.36, 0, -.147, .110, .062], [.60, .002, -.136, .099, .062], [1.0, .010, -.128, .093, .062], [1.5, .045, -.118, .084, .062], [2.0, .100, -.106, .076, .061], [2.4, .175, -.094, .071, .060], [2.7, .262, -.084, .068, .058], [2.92, .375, -.074, .064, .056], [3.07, .500, -.062, .056, .053], [3.155, .610, -.045, .045, .048]];
// The two faces of the web, from the middle of the section: it lies toward the
// frame, so the channel is deep on the boat's side (dashed in Fig. 2).
const WEB = [-.036, 0];
// Smooth between the points given, closer together where it bends.
function spine(n) {
  const L = [0]; for (let i = 1; i < SPINE.length; i++) L.push(L[i - 1] + Math.hypot(SPINE[i][0] - SPINE[i - 1][0], SPINE[i][1] - SPINE[i - 1][1]));
  return Array.from({length: n}, (_, k) => {
    const s = L.at(-1) * (1 - (1 - k / (n - 1)) ** 1.35); let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++;
    const t = (s - L[i]) / (L[i + 1] - L[i]), P = j => SPINE[Math.max(0, Math.min(SPINE.length - 1, j))];
    return [0, 1, 2, 3, 4].map(c => { const [p, q, r, w] = [P(i - 1), P(i), P(i + 1), P(i + 2)].map(x => x[c]); return .5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - w) * t * t + (3 * q - p - 3 * r + w) * t ** 3); });
  }).map((v, i, a) => { const p = a[Math.max(0, i - 1)], q = a[Math.min(a.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return {a: v[0], c: v[1], lo: v[2], hi: v[3], d: v[4], t: [(q[1] - p[1]) / l, (q[0] - p[0]) / l]}; });
}
const polar = (r, deg) => [r * Math.sin(deg * RAD), -r * Math.cos(deg * RAD)]; // [across, up] from the pivot, degrees from straight down
const WINDOWS = [[[-.160, -.262, .05], [-.110, -.295, .04], [-.083, -.800, .07], [-.177, -.868, .07], [-.490, -.727, .06], [-.500, -.637, .06]], [[.0985, -.255, .05], [.188, -.238, .06], [.580, -.546, .06], [.585, -.622, .05], [.190, -.872, .07], [.060, -.800, .07]]];

// Drawn upright about the pivot at SEA; the lean is given round it.
function arm(g, F, far = F.ring < 10) {
  const S = spine(F.spine), at = (b, a, y) => [SEA + b, y, PIVOT + a];
  g.mat(PAINT);
  // The web of the arm, thin between its flanges, on both faces.
  // Some of its points must lie clear of the flanges, or no light falls on it.
  const over = p => far ? [p.lo + .034, p.hi - .034] : [p.lo + .012, p.lo + .032, (p.lo + p.hi) / 2, p.hi - .032, p.hi - .012];
  WEB.forEach((o, i) => g.loft(S.map(p => over(p).map(b => at(b, p.a - o * p.t[0], p.c + o * p.t[1]))), {flip: !!i}));
  // The flanges: down the edges of the arm, round the bend, out to the corners.
  for (const s of [-1, 1]) {
    const c = polar(R - .060, s > 0 ? HALF.in : -HALF.out), T = .030;
    const bend = [[...c, .057], ...(s > 0 ? [[.253, -.078, .058], [.190, -.004, .060], [.146, .080, .062]] : [[-.289, -.140, .058], [-.222, -.040, .060], [-.182, .060, .062]])].filter((_, i) => !far || i < 2); // straight from the corner to beside the pivot
    const line = [...bend.map(([b, a, d]) => ({b, a, c: 0, d, t: [0, 1]})), ...S.map(p => ({b: s > 0 ? p.hi : p.lo, a: p.a, c: p.c, d: p.d, t: p.t}))];
    body(g, line.map((p, i) => {
      const u = line[Math.max(0, i - 1)], v = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(v.b - u.b, v.a - u.a, v.c - u.c), across = [(v.a - u.a) / l, -(v.b - u.b) / l]; // to the right of the way up
      return rect(T / 2, p.d, F.bevel, .006).map(([m, w]) => { const k = m - s * T / 2; return at(p.b + across[0] * k, p.a + across[1] * k * p.t[1] - w * p.t[0], p.c + w * p.t[1]); });
    }));
  }
  // The quadrant: web with two windows, spoke with a rib, rim. The rim is
  // smooth on the boat's side; the teeth stand beside it.
  const arc = Array.from({length: F.arc + 1}, (_, i) => -HALF.out + (HALF.in + HALF.out) * i / F.arc), rim = R - .068;
  const ring = [...arc.map(t => polar(rim + .004, t)), [S[0].hi + .03, .02], [S[0].hi - .012, S[0].a + .01], [S[0].lo + .012, S[0].a + .01], [S[0].lo - .03, .02]];
  g.at(place(SEA, 0, PIVOT), () => plate(g, ring, WINDOWS.map(w => F.windows > 1 ? round(w, .05, F.windows) : w.map(p => p.slice(0, 2))), (WEB[0] + WEB[1]) / 2, WEB[1] - WEB[0]));
  const sect = far ? [[rim, -.0575], [R, -.0575], [R, .0575], [rim, .0575]] : [[rim, -.0120], [R, -.0120], [R, .0575], [rim, .0575]];
  body(g, arc.map(t => sect.map(([r, y]) => { const [b, a] = polar(r, t); return at(b, a, y); })));
  if (!far) for (const s of [-1, 1]) g.box(at(-.022, -rim - .005, s > 0 ? -.002 : -.055), at(.022, -.13, s > 0 ? .050 : -.034), {bevel: F.bevel ? .006 : 0, step: 3});
  // The pivot: a boss on the face toward the boat, over the end of its pin.
  g.mat(PAINT); const boss = [SEA, -.002, PIVOT];
  along(g, boss, add(boss, [0, 1, 0]), g => g.turn(far ? [[.10, 0], [.09, .04], [.001, .04]] : [[.106, 0], [.104, .030], [.096, .040], [.060, .044], [.001, .044]], F.ring)); // smooth and painted over, no nut to be seen (Fig. 143)
  // The head: flanges and web close into one solid end, then a flat lug with the eye.
  g.mat(PAINT); const H = S.at(-1), tip = [[H.a - .012, H.c - .016, .046, .049], [H.a + .024, H.c + .045, .040, .046], [H.a + .036, H.c + .080, .026, .044]], t0 = tip.map((_, i) => i ? unit([tip[i][1] - tip[i - 1][1], tip[i][0] - tip[i - 1][0], 0]) : [...H.t, 0]);
  body(g, tip.map(([a, c, u, v], i) => rect(u, v, !far, .012).map(([b, w]) => at(b, a - w * t0[i][0], c + w * t0[i][1]))));
  const L = .066, r = .030, k = far ? 4 : F.small, hoop = [[r, -.022], [L, -.022], [L, .022], [r, .022]]; // radius in the plane y z, thickness along x
  body(g, Array.from({length: k + 1}, (_, i) => hoop.map(([q, x]) => { const t = i / k * TAU; return at(x, EYE + q * Math.cos(t), REACH + q * Math.sin(t)); })), {caps: false});
  if (F.letters) letters(g, S);
}

// WELIN'S DAVIT PATENT, raised on the web toward the boat, reading upward.
const GLYPH = {W: [[0, 1, .2, 0], [.2, 0, .4, .8], [.4, .8, .6, 0], [.6, 0, .8, 1]], E: [[0, 0, 0, 1], [0, 1, .55, 1], [0, .52, .45, .52], [0, 0, .55, 0]], L: [[0, 0, 0, 1], [0, 0, .5, 0]], I: [[.1, 0, .1, 1]], N: [[0, 0, 0, 1], [0, 1, .6, 0], [.6, 0, .6, 1]], "'": [[.1, 1, .05, .72]],
  S: [[.56, .86, .3, 1], [.3, 1, .04, .78], [.04, .78, .54, .28], [.54, .28, .28, 0], [.28, 0, .02, .14]], D: [[0, 0, 0, 1], [0, 1, .4, .88], [.4, .88, .58, .5], [.58, .5, .4, .12], [.4, .12, 0, 0]], A: [[0, 0, .33, 1], [.33, 1, .66, 0], [.13, .36, .53, .36]], V: [[0, 1, .33, 0], [.33, 0, .66, 1]], T: [[0, 1, .64, 1], [.32, 1, .32, 0]], P: [[0, 0, 0, 1], [0, 1, .46, .96], [.46, .96, .56, .74], [.56, .74, .46, .52], [.46, .52, 0, .48]]};
function letters(g, S) {
  const text = "WELIN'S DAVIT PATENT", h = .034, step = .0365, a0 = .62;
  [...text].forEach((c, i) => {
    for (const [x0, y0, x1, y1] of GLYPH[c] ?? []) {
      const l = Math.hypot(x1 - x0, y1 - y0), w = .07, n = [-(y1 - y0) / l * w, (x1 - x0) / l * w];
      const lift = ([x, y], up) => { const a = a0 + i * step + x * h, j = S.findIndex(p => p.a > a), p = S[j - 1], q = S[j], t = (a - p.a) / (q.a - p.a); return [SEA - .018 + h / 2 - y * h, p.c + (q.c - p.c) * t - .001 + up, PIVOT + a]; };
      const q = [[x0 - n[0], y0 - n[1]], [x1 - n[0], y1 - n[1]], [x1 + n[0], y1 + n[1]], [x0 + n[0], y0 + n[1]]];
      body(g, [0, .0045].map(u => q.map(p => lift(p, u))));
    }
  });
}

// --- block, bars, cover -----------------------------------------------------------
function block(g, q, F) {
  const far = F.ring < 10, y0 = q.screw - .050, y1 = q.arm + WEB[0];
  g.mat(PAINT); g.box([SEA - NUT, y0, SCREW - .072], [SEA + NUT, y1 - .022, GUIDE + .066], {bevel: far ? 0 : .012, step: 3});
  if (!far) along(g, [SEA, y1 - .024, PIVOT], [SEA, 1, PIVOT], g => g.turn([[.088, 0], [.088, .023], [.001, .023]], F.ring));
}
function bars(g, q, F, set) {
  const far = F.ring < 10, y = q.screw, a = X(.04), b = X(1.99);
  if (!far || !set.cover) { g.mat(BRIGHT); rod(g, [a, y, GUIDE], [b, y, GUIDE], .030, F.bar); }
  // Outer ends of both, seen outboard of the post; nut of the guide inside.
  if (!far) { g.mat(PAINT); for (const z of [GUIDE, SCREW]) rod(g, [X(-.028), y, z], [X(.01), y, z], z === GUIDE ? .040 : .036, F.small); rod(g, [X(2.02), y, GUIDE], [X(2.055), y, GUIDE], .036, F.small); }
}
// The cover: canvas over a coil of wire, drawn round both bars, a length on
// either side of the block. Each is a part that stretches.
function cover(g, y, F, a, b) {
  const far = F.ring < 10, n = far ? .5 : Math.max(2, Math.round(F.folds * Math.abs(b - a) / 1.7)), rows = []; g.mat(COVER);
  for (let i = 0; i <= n * 2; i++) { const out = !far && i % 2 === 0 ? .88 : 1, x = a + (b - a) * i / (n * 2); rows.push(Array.from({length: F.foldSides}, (_, j) => { const t = (j + .5) / F.foldSides * TAU; return [x, y + .044 * out * Math.cos(t), (GUIDE + SCREW) / 2 + .086 * out * Math.sin(t)]; })); }
  body(g, rows, {crease: far, caps: false});
}
// The screw. Under the cover nobody sees its thread, so there it is plain.
function screw(g, w, part, y, F, set) {
  const far = F.ring < 10, at = X(2.09); g.mat(BRIGHT);
  if (set.cover || far) rod(g, [X(.04), y, SCREW], [X(1.99), y, SCREW], far ? .02 : .028, far ? 4 : 6);
  else w.thread(g, part, {from: X(.045) - at, to: X(1.985) - at, r: .033, depth: .0045, segments: F.bar > 8 ? 12 : 8});
  rod(g, [X(1.985), y, SCREW], [X(2.135), y, SCREW], .023, F.bar);
  gear(g, w, part, set.k && part !== 'crank' ? 'wheels' + set.k : 'wheels', [at, y, SCREW], WHEELS.screw, F);
}
// Wheel or pinion: the toothed rim from the works, a disc within it.
function gear(g, w, part, link, [x, y, z], n, F, wide = .055) {
  g.mat(GREASE); if (F.ring < 10) { if (n > 20) rod(g, [x - wide / 2, y, z], [x + wide / 2, y, z], wheel(n), F.ring); return; } // a dark disc is what is left of it
  const {inner} = w.teeth(g, part, {link, rim: Math.min(.016, wheel(n) - .034), points: F.gear ? 4 : 2}), t = n > 20 ? .017 : wide / 2;
  rod(g, [x - t, y, z], [x + t, y, z], inner + .0005, F.ring); if (n > 20) rod(g, [x - wide / 2, y, z], [x + wide / 2, y, z], .040, F.small);
}

// --- inner end: guards, bracket, sheaves, crank ------------------------------------
function sheaves(g, q, F) {
  const far = F.ring < 10, [sx, sz] = SHEAVE;
  for (const h of q.hands) {
    const y = h * q.sheave;
    // Sheave: broad flanges, a hollow face, a boss.
    g.mat(PAINT);
    const face = far ? [[.0005, .040], [.150, .036]] : [[.0005, .046], [.034, .046], [.040, .030], [.082, .020], [.092, .033], [.146, .037], [.150, .030]], pr = [...face.map(([r, z]) => [r, -z]), ...(far ? [] : [[.112, 0]]), ...[...face].reverse()];
    along(g, [sx, y, sz], [sx, y + h, sz], g => g.turn(pr, far ? 8 : F.ring + 6));
    if (far) { const e = [h * .04, h * (q.sheave - .03)].sort((a, b) => a - b); g.box([sx - .03, e[0], .86], [sx, e[1], .93], {step: 3}); g.box([sx - .02, Math.min(h * (q.sheave - .11), h * (q.sheave - .03)), .90], [sx + .02, Math.max(h * (q.sheave - .11), h * (q.sheave - .03)), sz], {step: 3}); continue; }
    // Its arm: from the side of the post, out and up to the pin.
    const w = h * q.half, arm = [[h * .046, .80], [h * (q.half + .05), .80], [h * (q.sheave - .115), .90], [h * (q.sheave - .085), 1.04], [h * (q.sheave - .085), sz + .05]];
    body(g, arm.map(([y, z], i) => { const u = arm[Math.max(0, i - 1)], v = arm[Math.min(arm.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]), n = [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; return rect([.034, .036, .046, .055, .048][i], .018, F.bevel, .005).map(([a, b]) => [sx - [.074, .070, .036, .006, 0][i] + a, y + n[0] * b, z + n[1] * b]); }));
    rod(g, [sx, h * (q.sheave - .115), sz], [sx, h * (q.sheave - .036), sz], .040, F.small);
    g.mat(BRIGHT); along(g, [sx, y + h * .046, sz], [sx, y + h, sz], g => g.turn([[.022, 0], [.022, .018], [.0005, .020]], 6, {crease: 20})); g.mat(PAINT);
  }
}
// A quarter and more of a drum over each wheel, bolted to the post by two ears.
function guards(g, q, F) {
  if (F.ring < 10) return;
  g.mat(PAINT); const m = Math.max(5, F.arc / 2 | 0);
  for (const h of q.hands) {
    const s = h * q.screw;
    body(g, Array.from({length: m + 1}, (_, i) => { const t = (52 + 136 * i / m) * RAD; return [[2.049, .098], [2.127, .098], [2.127, .110], [2.049, .110]].map(([d, r]) => [X(d), s - h * r * Math.cos(t), SCREW + r * Math.sin(t)]); }));
    for (const u of [-.028, .028]) { g.box([X(2.028), s + u - .017, SCREW + .095], [X(2.049), s + u + .017, SCREW + .142], {bevel: F.bevel ? .003 : 0, step: 3}); if (F.bolts) bolt(g, [X(2.049), s + u, SCREW + .124], [1, 0, 0], .012, .010); }
  }
}
// The bracket that carries the shaft of the pinion. A twin's hangs from a pin
// in the head of the post, its lower end forked round the eccentric.
function bracket(g, F, twin) {
  const e = F.bevel ? .005 : 0, [cy, cz] = twin ? [0, PIN - HANG] : shaft('single'); g.mat(PAINT);
  if (twin) {
    rod(g, [X(2.131), cy, PIN], [X(2.205), cy, PIN], .040, F.small);
    g.box([X(2.131), cy - .036, cz - .02], [X(2.149), cy + .036, PIN], {bevel: e, step: 3});
    g.box([X(2.149), cy - .009, cz + .03], [X(2.200), cy + .009, PIN - .03], {step: 3});
    for (const s of [-1, 1]) body(g, [[s * .018, cz - .02], [s * .024, cz - .085], [s * .062, cz - .120], [s * .066, cz - .235], [s * .058, cz - .275]].map(([y, z], i) => rect(.010, .012, F.bevel, .003).map(([a, b]) => [X([2.140, 2.138, 2.084, 2.080, 2.080][i]) + a, y + b, z])));
  } else { // a plain bearing, out from the post
    g.box([X(2.028), cy - .040, cz - .10], [X(2.046), .055, cz + .02], {bevel: e, step: 3});
    g.box([X(2.028), cy - .040, cz - .10], [X(2.149), cy + .040, cz - .066], {bevel: e, step: 3});
    g.box([X(2.131), cy - .036, cz - .10], [X(2.149), cy + .036, cz + .02], {bevel: e, step: 3});
  }
  rod(g, [X(2.131), cy, cz], [X(2.249), cy, cz], .044, F.small); rod(g, [X(2.249), cy, cz], [X(2.287), cy, cz], .040, F.small);
  if (F.gear) { g.mat(BRIGHT); along(g, [X(2.225), cy, cz + .042], [X(2.225), cy, 9], g => g.turn([[.014, 0], [.014, .010], [.001, .012]], 10)); }
}
// The eccentric with its lever, on a pin in the post, drawn with the lever up.
function lever(g, F) {
  const z = FORK, n = F.small, e = ECCENTRIC; g.mat(BRIGHT);
  rod(g, [X(2.00), 0, z], [X(2.112), 0, z], .018, n); rod(g, [X(2.066), 0, z + e], [X(2.094), 0, z + e], .046, F.ring);
  g.mat(PAINT); rod(g, [X(2.094), 0, z], [X(2.110), 0, z], .034, n);
  g.tube([[X(2.104), 0, z], [X(2.112), 0, z + .060], [X(2.126), 0, z + .094], [X(2.180), 0, z + .098]], .011, n, {caps: true}); g.at(place(X(2.190), 0, z + .098), () => g.turn([[.001, -.020], [.014, -.014], [.020, 0], [.014, .014], [.001, .020]], n));
}
// The shaft of the pinion, its end filed square for the handle, at the stowed slant.
function crank(g, w, set, F, [y, z], h) {
  if (F.ring < 10) return; const [a, b] = HANDLE.square;
  gear(g, w, 'crank', set.set === 'twin' ? 'wheels-a' : 'wheels', [X(2.09), y, z], WHEELS.crank, F); g.mat(BRIGHT); rod(g, [X(2.10), y, z], [X(a + .004), y, z], .022, F.small);
  g.at(aboutX(-HANDLE.lean * h, y, z), () => g.box([X(a), y - .0135, z - .0135], [X(b), y + .0135, z + .0135], {bevel: .002, step: 3}));
}
// Drawn as stowed: the grip inward beside the frame, the bosses toward the deck (Rau).
function handle(g, F, [y, z], h) {
  const {throw: H, end, grip, bend, r, bar, boss} = HANDLE, x = X(HANDLE.stowed), far = F.ring < 10; g.mat(BLACK);
  g.at(aboutX(-HANDLE.lean * h, y, z), () => {
    if (far) { g.box([x - bar, y - .02, z - end], [x + bar, y + .02, z + H], {step: 3}); g.box([x - grip, y - r, z + H - r], [x, y + r, z + H + r], {step: 3}); return; }
    // One bar all the way: flat past both bosses, drawn down to round before the bend.
    const flat = (u, w) => rect(bar, w, true, .003).map(([a, b]) => [x + a, y + b, z + u]), k = r * .924, n = Math.max(3, F.small / 2 | 0);
    const turn = t => { const c = Math.cos(t), s = Math.sin(t), O = [x - bend, z + H - bend]; return rect(k, k, true, r * .541).map(([a, b]) => [O[0] + (bend + a) * c, y + b, O[1] + (bend + a) * s]); };
    body(g, [flat(-end - .020, .012), flat(-end, .024), flat(-end * .5, .021), flat(0, .029), flat(.06, .021), flat(H - bend - .05, .017), ...Array.from({length: n + 1}, (_, i) => turn(i / n * Math.PI / 2)), ...[grip - .004, grip].map((l, i) => rect(k * (i ? .75 : 1), k * (i ? .75 : 1), true, r * (i ? .40 : .541)).map(([a, b]) => [x - l, y + b, z + H + a]))]);
    // The bosses, each with its square hole: rings of iron with the hole open through them.
    for (const [u, R] of [[0, .036], [-end, .031]]) {
      const q = .0145, m = F.ring >= 32 ? 24 : 16, ring = (rr, d) => Array.from({length: m}, (_, i) => { const t = (i + .5) / m * TAU; return [x + d, y + rr * Math.cos(t), z + u + rr * Math.sin(t)]; }), hole = d => Array.from({length: m}, (_, i) => { const t = (i + .5) / m * TAU, c = Math.cos(t), s = Math.sin(t), l = q / Math.max(Math.abs(c), Math.abs(s)); return [x + d, y + l * c, z + u + l * s]; });
      body(g, [ring(R, bar - .002), ring(R, bar + boss - .003), ring(R - .003, bar + boss), hole(bar + boss), hole(bar)], {caps: false, crease: false, creaseRow: [1, 2, 3]});
      if (!u) continue; if (F.chain) g.tube(Array.from({length: 7}, (_, i) => { const t = i / 6 * Math.PI; return [x + bar + boss - .003 + .012 * Math.sin(t), y - .007 * Math.cos(t), z + u - .024]; }), .0025, 5); g.mat('store/iron-oily'); body(g, [hole(bar), hole(bar).map(p => [p[0] - .001, p[1], p[2]])], {crease: false}); g.mat(BLACK);
    }
  });
}
// The short chain in the end eye: Rau shows it hang there in a loop. What it held is not known.
function chain(g, F, {eye: [x, y, z]}) {
  if (!F.chain) return; g.mat(BRIGHT); const n = 14, w = .018, deep = .105, at = t => [x, y - w * Math.cos(Math.PI * t) * Math.min(1, .35 + 4 * Math.min(t, 1 - t)), z - deep * Math.sin(Math.PI * t) ** .8];
  for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), m = mul(add(p, q), .5), D = unit(sub(q, p)), N = i % 2 ? [1, 0, 0] : cross(D, [1, 0, 0]), l = len(sub(q, p)) / 2 + .004; g.tube(Array.from({length: 9}, (_, j) => { const t = j / 8 * TAU; return add(m, add(mul(D, l * Math.cos(t)), mul(N, .0055 * Math.sin(t)))); }), .0019, 4); }
}

function bollard(g, y, F) {
  const x = BOLLARD, far = F.ring < 10; g.mat(BLACK);
  g.box([x - .105, y - .14, 0], [x + .105, y + .14, .030], {bevel: far ? 0 : .006, step: 3});
  g.at(place(x, y, .028), () => g.turn(far ? [[.09, 0], [.07, .30], [.001, .33]] : [[.100, 0], [.082, .020], [.074, .045], [.074, .245], [.088, .262], [.090, .290], [.070, .312], [.001, .322]], F.ring));
  if (far) { g.box([x - .035, y - .18, .19], [x + .035, y + .18, .25], {step: 3}); return; }
  for (const s of [-1, 1]) along(g, [x, y, .225], [x, y + s, .225], g => g.turn([[.048, .06], [.044, .145], [.062, .158], [.064, .178], [.050, .190], [.001, .193]], F.small + 4));
  if (F.bolts) for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(g, [x + a * .078, y + b * .112, .030], [0, 0, 1], .013, .011);
}

// --- all of it --------------------------------------------------------------------
const OTHER = {X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: true};
export function draw(g, p, name, w) {
  // Castings are drawn for the hand +1 and mirrored; teeth and threads never,
  // or a right-hand screw would come out left-handed.
  const twin = name === 'twin', q = twin ? SETS.twin : SETS.single, hands = SETS[name].hands, F = FORM[p.with.form], far = p.with.form === 'far', hand = (h, draw) => h < 0 ? g.at(OTHER, draw) : draw();
  hand(hands[0], () => { frame(g, q, F); sheaves(g, q, F); guards(g, q, F); });
  if (twin) { g.mat(BRIGHT); rod(g, [X(2.02), 0, PIN], [X(2.212), 0, PIN], .024, F.small); p.move('bracket', () => far ? rod(g, [X(2.12), 0, PIN], [X(2.20), 0, PIN], .040, 5) : g.at(aboutX(TILT, 0, PIN), () => bracket(g, F, true))); p.move('lever', () => g.at(aboutX(-THROW, 0, FORK), () => far ? g.mat(PAINT).box([X(2.10), -.01, FORK], [X(2.19), .01, FORK + .10], {step: 3}) : lever(g, F))); }
  else hand(hands[0], () => far || bracket(g, F, false));
  p.move('crank', () => crank(g, w, {...p.with, set: name}, F, shaft(name), hands[0]));
  p.move('handle', () => handle(g, F, shaft(name), hands[0])); p.move('chain', () => chain(g, F, stowed(name)));
  hands.forEach((h, i) => {
    const k = twin ? '-' + 'ab'[i] : '', set = {...p.with, set: name, k}, y = h * q.screw;
    hand(h, () => { bars(g, q, F, set); if (p.with.bollard) bollard(g, q.bollard, F); });
    p.move('screw' + k, () => screw(g, w, 'screw' + k, y, F, set));
    p.move('nut' + k, () => hand(h, () => block(g, q, F)));
    p.move('arm' + k, () => {
      hand(h, () => g.at(place(0, q.arm, 0), () => g.at(aboutY(LEAN.sea, SEA, PIVOT), () => arm(g, F))));
      // Degrees from where it touches, outboard positive, as the works count them.
      g.mat(PAINT); if (!far) w.teeth(g, 'arm' + k, {from: -HALF.in - LEAN.sea * -1, to: HALF.out + LEAN.sea, rim: .041, points: F.gear ? 5 : 2});
    });
    p.move('cover-out' + k, () => set.cover && cover(g, y, F, X(COVERS.out), SEA - NUT));
    p.move('cover-in' + k, () => set.cover && cover(g, y, F, X(COVERS.in), SEA + NUT));
    // The rack, beside the way, along the whole foot.
    g.mat(GREASE); if (!far) w.teeth(g, 'frame', {link: 'rack' + k, from: SEA - X(1.93), to: SEA - X(.10), rim: .003, points: F.gear ? 5 : 2});
  });
}
