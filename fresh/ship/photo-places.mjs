// Places on the open decks where photographs of Titanic correct the plan data.
// Each entry says what the plan data had, what is there now and by which picture.
// The data are mended here once, in the plan itself, before anything draws from
// them: whoever draws or tests one of these things imports this module first.
// Causes and measurements: crew/runs/photo-topside.json.
import {plan, deckZ, rooms} from './plan.mjs';
import {readings} from './readings.mjs';

const E3 = v => +v.toFixed(3);
// Moves an item with its box and outline by `dy`, and spreads it to `r`.
function shift(i, y, r = i.r) {
  const dy = y - i.y, k = i.r ? r / i.r : 1;
  i.ring = i.ring.map(([x, v]) => [E3(i.x + (x - i.x) * k), E3(y + (v - i.y) * k)]);
  if (i.lo !== undefined) { i.lo = E3(y - (i.y - i.lo) * k); i.hi = E3(y + (i.hi - i.y + dy - dy) * k); }
  if (i.a !== undefined) { i.a = E3(i.x - (i.x - i.a) * k); i.b = E3(i.x + (i.b - i.x) * k); }
  i.y = y; if (r) i.r = r;
  return i;
}

// ---------------------------------------------------------------- guys of the funnels
// The plan data set the feet abreast of the after funnels, and most of those of
// funnel 1, at y 10.893 and 10.633: free in the walk. Each guy lies in the plane of
// the eye of the camera, its line on the plate and its eye on the funnel. With the
// x of the profile that plane gives the breadth: 12.13 (st0393), 12.05 (st0394) and
// 12.28 (Rau) for guy 1; 12.19, 12.34, 12.04 for guy 2; 11.97 for 3; 12.16 and
// 12.15 for 4. One line beside the feet of the davits, on both sides.
// Feet the plan has at 13.62, at the open edge, stay: st0397 and st0400 show them
// going out to the edge, but no foot of theirs can be measured.
// The fourth guy of funnel 1 would then stand under the collapsibles C and D and come up through
// them (owner's note 90). No picture found shows its foot: it keeps the plan's, y 10.633, close
// inboard of the boat's side, which is where the plan has both guy and boat.
// The fifth is made fast on the ROOF of the officers' house, not on the deck. st0403 (Titanic, Southampton,
// starboard) shows a heavy wire come down from funnel 1, a round eye, and a dark strap that goes out of sight
// behind the edge of the roof. By the camera of that print every guy of funnel 2 misses the line by over 5 m.
// The strap goes behind the edge on a line of sight that crosses the roof from x 188.45 at its edge to 191.8 at
// y -6.0. At the height of the roof the profile has guy 4 at x 186.2, guy 5 at 191.2 and guy 6 at 195.0: so it is
// the fifth, and with .34 of its strap hidden by the edge it stands at y 6.28. The profile itself draws every guy, dashed, on
// through the houses to the deck, so it does not say where one ends. H1633 (Olympic, March 1912) shows but one
// guy on the deck before boat 1, the sixth, behind the windbreak; its fine line with a knot is a coil of rope
// hung up. Seen: that a guy ends there, to starboard. Inferred: that it is the fifth, .3 or so along the sight,
// and port like starboard.
export const FIFTH = {x: 192.559, roof: [191.21, 6.28]};
const onRoof = deckZ('boat', FIFTH.roof[0]) + plan.houses.boat.roofs.find(r => r.id === 'officers').rise + .06; // the canvas: ROOF in props/_funnel.mjs
export const GUY = {y: 12.15, was: 11, under: (x, y) => readings.boats.some(b => b.kind === 'collapsible' && Math.abs(b.x - x) < 4.27 + .3 && Math.abs(b.y - y) < 1.43 + .06)};
for (const list of [plan.funnels.stays, readings.stays]) for (const t of list) if (Math.abs(t.foot[1]) < GUY.was && !GUY.under(t.foot[0], Math.sign(t.foot[1]) * GUY.y)) {
  const y = Math.sign(t.foot[1]) * GUY.y; t.foot = [t.foot[0], y, E3(deckZ('boat', t.foot[0]))];
} else if (Math.abs(t.foot[0] - FIFTH.x) < .01) t.foot = [FIFTH.roof[0], Math.sign(t.foot[1]) * FIFTH.roof[1], E3(onRoof)];

// ------------------------------------------------- steps to the raised roofs
// All of one make: .60 over the strings (Rau; st0393 has the forward ones .63 clear of
// the rails), where the plan had .72 to .80. The two aft stand by st0393 and st0394:
// the posts beside them at -4.32 and -4.94, 4.39 and 5.00. The posts, the gap in the
// rail and the gap in the coaming all follow from this one place and breadth.
export const STEPS = {wide: .60, gap: .62, aft: {[-1]: -4.63, 1: 4.69}};
for (const t of plan.houses.boat.stairs) if (!t.base) {
  const along = Math.abs(t.dx) > .5, j = along ? 1 : 0, was = [t.finish[j] - t.width / 2, t.finish[j] + t.width / 2], to = Math.abs(t.start[0] - 64) < .1 ? STEPS.aft[Math.sign(t.start[1])] : t.finish[j];
  // The two ends of rail that met the old gap go to the new one.
  for (const r of plan.houses.boat.rails) for (const e of ['a', 'b']) if (Math.abs(r[e][1 - j] - t.finish[1 - j]) < .01) for (const [i, k] of [[0, -1], [1, 1]]) if (Math.abs(r[e][j] - was[i]) < .01) { const p = [...r[e]]; p[j] = E3(to + k * STEPS.gap / 2); r[e] = p; }
  t.start[j] = t.finish[j] = to; t.width = STEPS.wide;
  for (const q of t.treads) q.ring = q.ring.map(p => { const o = [...p]; o[j] = E3(to + Math.sign(p[j] - (was[0] + was[1]) / 2) * STEPS.wide / 2); return o; });
}
// ------------------------------------------------- corners of the raised roofs
// The plan data cut every outer corner of these roofs off on the slant, .29 to .44 each
// way. In st0393 the after wall of the smoking-room roof is one plain sheet of light to
// u 731, .08 from the starboard side, and turns there in one small round; st0394 has the
// port corner as square, its foot at y 8.66 and not cut back; Rau (Olympic) gives a radius
// of about .1. The cut also let the wall of the room below through the plate (#2428): that
// wall runs on to y 8.30 at x 65.09, .11 outside the slant and .11 inside the true corner.
// The corners of the lounge's roof, drawn alike on the plan, follow by likeness (inferred).
export const ROOF_CORNER = {r: .10, cut: [.25, .46]};
for (const p of plan.houses.boat.platforms) if (/raised-roof/.test(p.id)) {
  const cut = v => Math.abs(v) > ROOF_CORNER.cut[0] && Math.abs(v) < ROOF_CORNER.cut[1], n = p.ring.length, r = ROOF_CORNER.r, side = q => [q[0] < p.a + .01 || q[0] > p.b - .01 || Math.abs(q[0] - 133.432) < .01, Math.abs(q[1]) > 8.4];
  const moved = [], ring = p.ring.flatMap((a, i) => {
    const b = p.ring[(i + 1) % n], z = p.ring[(i + n - 1) % n];
    if (cut(z[0] - a[0]) && cut(z[1] - a[1])) return []; // drawn with the point before it
    if (!(cut(b[0] - a[0]) && cut(b[1] - a[1]))) return [a];
    const [ax] = side(a), c = ax ? [a[0], b[1]] : [b[0], a[1]], to = q => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return c.map((v, j) => v + (q[j] - v) / l * r); }, A = to(a), B = to(b), m = A.map((v, j) => v + B[j] - c[j]);
    moved.push([a, A.map(E3)], [b, B.map(E3)]);
    return Array.from({length: 6}, (_, k) => { const t = k / 5 * Math.PI / 2; return m.map((v, j) => E3(v + (A[j] - v) * Math.cos(t) + (B[j] - v) * Math.sin(t))); });
  });
  p.ring = ring;
  // The rail above goes round with it.
  for (const q of plan.houses.boat.rails) for (const e of ['a', 'b']) { const to = moved.find(([was]) => Math.hypot(was[0] - q[e][0], was[1] - q[e][1]) < .005); if (to) q[e] = to[1]; }
}

// ------------------------------------------------- after house of B, and front of the poop
// st0402 (set `poop`), read again with the camera the set has now, against ours drawn
// by the same camera. In the starboard wall there is one black opening, x 39.64 to 40.29,
// its head 1.94 over B, just abaft the lettered board; the wall forward of it is plain
// where the plan's sign had a door (41.14 to 42.04), and there is no second window. So
// that opening is the door. The window by the after corner is .68 wide and not .78, its
// head .20 lower. Port follows by likeness (inferred).
export const AFTER_B = {door: {a: 39.64, b: 40.29, height: 1.94}, window: {a: 36.047, b: 36.731, height: 1.018}};
{
  const W = plan.houses.B.walls, {door, window} = AFTER_B;
  for (const k of [-1, 1]) {
    const on = W.filter(w => w.room === 'b-second-aft' && [w.p, w.q].every(e => Math.abs(e[1] - k * 3.06) < .002)), open = on.filter(w => w.opening), plain = on.find(w => !w.opening);
    const light = open.find(w => w.opening.type === 'window' && w.opening.start < 37), leaf = open.find(w => w.opening.type === 'door'), start = Math.min(...on.flatMap(w => [w.p[0], w.q[0]])), end = Math.max(...on.flatMap(w => [w.p[0], w.q[0]]));
    const from = plain.p[0] < plain.q[0], piece = (w, a, b, over) => ({...w, p: [E3(from ? a : b), k * 3.06], q: [E3(from ? b : a), k * 3.06], ...(over && {opening: {...w.opening, start: a, end: b, ...over}})}), at = W.indexOf(on[0]);
    for (const w of on) W.splice(W.indexOf(w), 1);
    const row = [piece(plain, start, window.a), piece(light, window.a, window.b, {height: window.height}), piece(plain, window.b, door.a), piece(leaf, door.a, door.b, {height: door.height, status: k < 0 ? 'st0402' : 'inferred'}), piece(plain, door.b, end)];
    W.splice(at, 0, ...(from ? row : row.reverse()));
  }
}
// The iron door in the starboard front of the poop: seams at u 748 and 810, head at v 632
// (st0402). The plan's sign was .95 wide and stood .1 to .2 further out; port inferred.
export const POOP_DOOR = {a: 3.00, b: 3.82, height: 1.85};
for (const w of plan.houses.C.walls) if (w.room === 'c-3lobby' && [w.p, w.q].every(e => Math.abs(e[0] - 22.994) < .01)) {
  const move = v => { const h = Math.abs(v), to = Math.abs(h - 3.09) < .002 ? POOP_DOOR.a : Math.abs(h - 4.044) < .002 ? POOP_DOOR.b : h; return E3(Math.sign(v) * to); };
  w.p = [w.p[0], move(w.p[1])]; w.q = [w.q[0], move(w.q[1])];
  if (w.opening?.type === 'door') Object.assign(w.opening, {start: move(w.opening.start), end: move(w.opening.end), height: POOP_DOOR.height, status: w.p[1] < 0 ? 'st0402' : 'inferred'});
}

// ------------------------------------------------- open chairs of A
// The plan marks groups of four to six at .595. In the two photographs of A to port
// (sets deck-a-port-forward and deck-a-port-aft) the chairs touch, and the rows are
// longer. `was` is the plan's group, from its first middle to its last (null: none
// there), `at` the first middle read, `n` how many can be counted. The two rows between
// 94 and 109 are far off and may be 1 m out along the ship. Starboard is mirrored
// (inferred). Groups that cannot be read keep the plan's marks.
export const CHAIR = {pitch: .583, groups: [
  {was: [68.716, 71.691], at: 68.56, n: 7}, {was: [78.937, 81.912], at: 78.36, n: 7},
  {was: [98.229, 102.775], at: 94.30, n: 8}, {was: null, like: 109.031, at: 104.95, n: 7},
  {was: [120.022, 121.807], at: 119.20, n: 6}, {was: [126.586, 128.371], at: 126.14, n: 6},
]};
{
  const all = plan.promDeck.items, open = i => i.kind === 'stowedChair' && i.d === 'A';
  for (const k of [-1, 1]) for (const {was, like, at, n} of CHAIR.groups) {
    const mine = all.filter(i => open(i) && i.y * k > 0), group = was ? mine.filter(i => i.x > was[0] - .1 && i.x < was[1] + .1) : [];
    const first = group[0] ?? mine.reduce((m, i) => Math.abs(i.x - like) < Math.abs(m.x - like) ? i : m);
    for (const i of group) all.splice(all.indexOf(i), 1);
    for (let j = 0; j < n; j++) {
      const x = E3(at + j * CHAIR.pitch), d = x - first.x;
      all.push({...first, x, a: E3(first.a + d), b: E3(first.b + d), ring: first.ring.map(([u, v]) => [E3(u + d), v]), status: k > 0 ? 'photograph' : 'inferred', id: `A/chairs/${k > 0 ? 'port' : 'starboard'}/${at}/${j}`});
    }
  }
}

// The gap at the head of each, on the edge of its roof: middle, half, along x or y.
export const HEADS = plan.houses.boat.stairs.filter(t => !t.base).map(t => ({at: t.finish, half: STEPS.gap / 2, j: Math.abs(t.dx) > .5 ? 1 : 0}));

// ------------------------------------------------------- the platform of the compass
// st0386 with its new camera: the box from x 131.12 to 132.93, the foot of its stair at
// 129.15, its feet at 130.3 and 133.5, while the cowls and the gymnasium beside it agree.
// The plan had it 129.50 to 131.29.
export const PLATFORM = {on: 1.64};
{
  const p = plan.houses.boat.platforms.find(q => q.id === 'compass-platform'), t = plan.houses.boat.stairs.find(q => q.base), to = v => E3(v + PLATFORM.on);
  p.a = to(p.a); p.b = to(p.b); if (p.ring) p.ring = p.ring.map(([x, y]) => [to(x), y]); if (p.x) p.x = to(p.x);
  for (const k of ['start', 'finish']) t[k] = [to(t[k][0]), t[k][1]];
  for (const q of t.treads) if (q.ring) q.ring = q.ring.map(([x, y]) => [to(x), y]);
}

// ------------------------------------------- the house of the second-class entrance
// Its forward wall was at 64.278. The deck plan itself (NARA 5722336, whole scan) has the
// outer line at 63.9 to 64.05, with corners as round as .5; the starboard corner in st0393
// and the port one in st0394 (large print) both ask for .4 to .9 and .5 less. The plate of
// Olympic (Rau) fits 64.28: her house is not followed here.
export const ENTRY_HOUSE = {b: 64.02, was: 64.278, r: .50};
{
  const near = v => Math.abs(v - ENTRY_HOUSE.was) < .003, B = plan.houses.boat, move = p => near(p[0]) ? [ENTRY_HOUSE.b, ...p.slice(1)] : p;
  // `rooms`: the copies that roomOf reads, from which the room within is drawn.
  const own = rooms.filter(r => r.d === 'boat');
  for (const list of [B.rooms, own, B.roofs]) for (const r of list) if (near(r.b)) { r.b = ENTRY_HOUSE.b; r.ring = r.ring.map(move); if (r.w) r.w = E3(r.b - r.a); if (r.x) r.x = E3((r.a + r.b) / 2); }
  for (const w of B.walls) { w.p = move(w.p); w.q = move(w.q); }
  // The panelling within goes straight across behind each round corner: square, it came
  // out through the plate. How she had it there no picture shows (inferred).
  const cut = p => near(p[0] + ENTRY_HOUSE.was - ENTRY_HOUSE.b) && Math.abs(Math.abs(p[1]) - 3.16) < .01, r = ENTRY_HOUSE.r;
  for (const room of [...B.rooms, ...own].filter(q =>near(q.b + ENTRY_HOUSE.was - ENTRY_HOUSE.b) && q.ring.some(cut))) {
    const n = room.ring.length; room.ring = room.ring.flatMap((p, i) => {
      if (!cut(p)) return [p];
      return [room.ring[(i + n - 1) % n], room.ring[(i + 1) % n]].map(q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [E3(p[0] + (q[0] - p[0]) / l * r), E3(p[1] + (q[1] - p[1]) / l * r)]; });
    });
  }
}

// ---------------------------------------------------------------------- the poop
// st0402, 11 April 1912, taken from the boat deck. An earlier camera for it was
// turned by 18 degrees; with the one held by crane drums, deck edges and ladder the
// breadths on the poop come out as below. The x of the plan stay: the picture looks
// along them and cannot correct them.
export const POOP = {
  drum: {[-1]: -7.36, 1: 7.28, r: 1.81},  // crane 6, were -7.535, 7.535 and 1.76
  well: .43,                              // so much lower stands crane 5: head of its column at v 716, was at 650
  bridge: {half: 10.97, was: 10.453, down: .25}, // ends -10.98 and +10.97; floor .2 to .3 lower against capstan and skylight
  capstans: [[-4.12, 4.28], [-6.42, 6.45]], // after pair, were 4.379; forward pair, were 6.724
  telegraph: -1.77,                       // the starboard one, was -1.563
  bitts: 10.4,                            // the pair of the after well at x 23.9, was 10.96 by an earlier reading
};
for (const c of plan.cargo.gear) {
  if (c.kind === 'crane' && c.n === 6) { const y = c.y, to = POOP.drum[c.s]; shift(c, to, POOP.drum.r); c.tip = [c.tip[0], E3(c.tip[1] + to - y)]; }
  if (c.kind === 'crane' && c.n === 5) c.base = E3(c.base - POOP.well);
  if (c.kind === 'bitts' && c.d === 'C' && c.x < 26) shift(c, Math.sign(c.y) * POOP.bitts);
}
// The benches on B beside the after house: the starboard one's forward end at x 39.4 in
// st0402, was 39.94 by the turned camera. The port one is its like.
for (const i of plan.promDeck.items) if (i.kind === 'deckSettee' && i.d === 'B' && i.x > 38 && i.x < 39) i.x = 37.86;
for (const i of plan.moorings.items) if (i.kind === 'capstan' && i.x < 100) {
  const was = i.y; shift(i, POOP.capstans[i.x < 0 ? 0 : 1][i.y < 0 ? 0 : 1]);
  const c = plan.cuts.find(c => c.name === 'spindle ' + i.id), d = i.y - was; for (const p of c.outline) p[1] += d; c.lo += d; c.hi += d; // the hole for its spindle, in place: steel.mjs holds the same outline
}
{
  const b = plan.moorings.bridge, k = POOP.bridge.half / POOP.bridge.was, foot = b.treads[0].low, rise = b.z - foot, to = b.z - POOP.bridge.down;
  // Beyond the stair and the wing amidships everything goes out with the ends.
  const out = y => Math.abs(y) > 6 ? E3(y * k) : y, on = ([x, y]) => [x, out(y)], z = v => E3(foot + (v - foot) * (to - foot) / rise);
  b.ring = b.ring.map(on); b.rails = b.rails.map(r => r.map(on)); b.supports = b.supports.map(([x, y]) => [x, E3(y * (Math.abs(y) > 6 ? k : 1))]);
  b.lo = out(b.lo); b.hi = out(b.hi); b.half = out(b.half); b.h = E3(b.hi - b.lo);
  for (const t of b.treads) { t.low = z(t.low); t.z = z(t.z); }
  b.z = E3(to);
  for (const f of b.fittings) if (f[0] === 'telegraph' && f[2] < 0) f[2] = POOP.telegraph;
}
