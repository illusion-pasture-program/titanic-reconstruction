// The firemen's passage and pipe tunnel: the vestibule between the two watertight doors at
// bulkhead D, the passage under holds 3 and 2, and the trunk of the two spiral stairs.
//
// Owner's notes 136 to 151. The passage used to be drawn as high as the orlop, though the
// profile (NARA 5722336) has it as a low box with RESERVE COAL OR CARGO, a fresh-water tank
// and CARGO on top of it. From that came the empty upper half, the beams across it, the end
// of bulkhead C hanging in the air, the holes round the door and stairs that ran into the
// deckhead of hold 2. Here each wall is where the plans have it, up to where they end it.
//
//   roof        PASSAGE.head, 4.14; over the tank top the profile gives 2.33 aft to 2.58 forward
//   vestibule   between the doors, "about six feet apart" (Hendrickson q4854 to 4893)
//   well        over its fore end, x 199.3 to D: the profile draws the coal stepping back there.
//               Just there the plate of door D goes up, so that is what it is taken for
//   trunk       both stairs in one space, open from tank top to G: "one for going down and one
//               for coming up"; at the foot "it is all open, just a handrail to go along"
//   floor       plates over the pipes, as Holms has it for such tunnels (art. 333). The mains
//               lie on the tank top at both sides, and one crosses at x 203
import {mix, place} from '../core.mjs';
import {PASSAGE, deckZ, plan} from '../plan.mjs';
import {between, middle} from '../steel.mjs';
import {entries, lineOf} from '../networks.mjs';
import {sheet} from '../sheets.mjs';
import {FACE, angle, bare, edge, gusset, headKinds, plating, rect, row, slab, stiffener, wallAt} from '../plate-work.mjs';
import {PLATE, bar, bracket, lamp} from './machinery-kit.mjs';
import {plates, steps} from './machinery-floors.mjs';
import {gland} from './machinery-joints.mjs';
import {spirals} from './firemen-spirals.mjs';

export const PAINT = 'store/gloss-white~4', IRON = 'machPlate'; // white paint of the working spaces, handled daily by men in coal dust
const TANK = 1.6, HALF = PASSAGE.half, HEAD = PASSAGE.head, SHAFT = PASSAGE.shaft, IN = .0254;
export const DOORS = {aft: 197.394, fore: 200.254, C: 215.798, B: 231.343};
export const VESTIBULE = {half: 2.475, head: 4.8, well: 199.3};
export const FLOOR = {vestibule: 2.382, step: 2.2, passage: 2.02, lo: -.68, hi: .78}; // over the sills of the doors; over the pipe that crosses; between the mains
const RIB = {deep: 4 * IN, leg: 3 * IN};
const EVIDENCE = 'NARA 5722336, profile and tank top; The Shipbuilder 1911, Plate V; British inquiry, Hendrickson q4854 to 4893, Wilding q20006 to 20024; Holms, Practical Shipbuilding, art. 280, 321, 333';

// --- what goes through a plate --------------------------------------------------------
// Every listed pipe that crosses the plane axis = c inside a box of the two other axes.
export function crossings(axis, c, inside, least = .03) {
  const out = [], [a, b] = [0, 1, 2].filter(k => k !== axis);
  for (const e of entries()) {
    if (!e.path || e.sys === 'steel' || !(e.size >= least) || !e.path.some((p, i) => i && (p[axis] - c) * (e.path[i - 1][axis] - c) <= 0)) continue;
    const w = lineOf(e.id); if (!w.sec.d) continue;
    for (let i = 1; i < w.line.length; i++) { const p = w.line[i - 1], q = w.line[i]; if ((p[axis] - c) * (q[axis] - c) > 0 || Math.abs(p[axis] - q[axis]) < 1e-6) continue; const t = (c - p[axis]) / (q[axis] - p[axis]), o = p.map((v, k) => mix(v, q[k], t)); if (o[a] > inside[0] && o[b] > inside[1] && o[a] < inside[2] && o[b] < inside[3] && !out.some(k => k.id === e.id && Math.hypot(...k.at.map((v, j) => v - o[j])) < .02)) out.push({id: e.id, at: o, r: w.sec.d / 2}); }
  }
  return out;
}
// A flange on either face of the plate, `off` from its middle.
function glands(g, axis, c, inside, off, faces = [1, -1], thin = 1) {
  // Two pipes close together share the room between them: their flanges do not lie over one another.
  g.mat('machBed'); const all = crossings(axis, c, inside); for (const p of all) for (const k of faces) { const {at, r} = p, o = [...at], d = [0, 0, 0], room = Math.min(...all.filter(q => q !== p).map(q => (Math.hypot(...q.at.map((v, j) => v - at[j])) - r - q.r) / 2 - .004)); o[axis] = c + k * off; d[axis] = k; gland(g, o, d, r, {R: Math.max(r + .02, Math.min(r * 1.55 + .035, r + .075, r + room)) * thin}); }
}

// --- plate work -----------------------------------------------------------------------
const sideWall = q => wallAt([0, q * HALF, 0], [0, -q, 0]);             // u = q x, seen from within
const across = (x, k) => wallAt([x, 0, 0], [k, 0, 0]);                  // u = k y
const roofOf = z => wallAt([0, 0, z], [0, 0, -1], [0, -1, 0]);          // u = x, v = -y
const span = (q, a, b) => [q * a, q * b].sort((m, n) => m - n);

function vestibule(g) {
  const {half: H, head: Z, well: X} = VESTIBULE, a = DOORS.aft, b = DOORS.fore, top = deckZ('orlop', b) - .06, o = {mat: PAINT};
  for (const q of [1, -1]) {
    const W = wallAt([0, q * H, 0], [0, -q, 0]), U = x => q * x, [u0, u1] = span(q, a + .03, b - .03);
    plating(g, W, q > 0 ? [[U(a), TANK], [U(b), TANK], [U(b), top], [U(X), top], [U(X), Z], [U(a), Z]] : [[U(b), TANK], [U(a), TANK], [U(a), Z], [U(X), Z], [U(X), top], [U(b), top]], {...o, straps: false, floor: FLOOR.vestibule, beside: [a + .72, a + 1.48, b - .60].flatMap(x => [U(x) - q * .02, U(x) + q * .09])});
    edge(g, W, [u0, Z], q > 0 ? [U(X), Z] : [u1, Z], [0, -1], o); for (const [x, s] of [[a + .03, 1], [b - .03, -1]]) edge(g, W, [U(x), FLOOR.vestibule], [U(x), (s < 0 ? top : Z) - .1] /* at D the wall goes on up the well: its angle bar stopped half way, cut off square (138) */, [q * s, 0], o);
    for (const x of [a + .72, a + 1.48, b - .60]) stiffener(g, W, U(x), TANK + .02, (x > X ? top : Z) - .012, {...RIB, foot: [.2, .2], head: x > X ? null : [.2, .2], mat: PAINT, way: q});
  }
  const R = roofOf(Z); plating(g, R, rect(a, -H, X, H), {...o, seams: [-H, -1.2, 0, 1.2, H], straps: false});
  // The well: its after wall, and its head under the orlop.
  const W = across(X, 1); plating(g, W, rect(-H, Z, H, top), {...o, straps: false}); edge(g, W, [-H, top], [H, top], [0, -1], o); for (const y of [-1.9, -1.15, 1.15, 1.9]) stiffener(g, W, y, Z + .02, top - .1, {...RIB, mat: PAINT});
  g.mat(PAINT); g.fill([[X, -H], [b, -H], [b, H], [X, H]], ([x, y]) => [x, y, top], {flip: true, step: .7});
  // Stiffeners of the after wall, beside its door. Those of D stand on its other face (bulkhead-bars.mjs).
  // The after wall is a piece "Doorway D" of the plans: hull/bulkheads lays its strakes like those of any other.
  const round = crossings(0, a, [-H, TANK, H, Z]), beside = q => [1.62, 1.95, 1.1, 2.2].map(y => q * y).find(y => round.every(c => Math.abs(c.at[1] - y) > c.r * 1.55 + .13)) ?? q * 1.62;
  { const V = across(a + .03, 1); for (const y of [beside(-1), beside(1)]) stiffener(g, V, y, FLOOR.vestibule, Z - .02, {...RIB, face: FACE.in - FACE.out, raised: FACE.out - FACE.in /* packed out over the deeper strakes */, foot: [.2, .2], head: [.2, .2] /* they ended bare, cut off on the plates (136) */, mat: PAINT}); edge(g, V, [-H, Z], [H, Z], [0, -1], {...o, face: 0, raised: 0}); }
  // Below the sill of the after door there was nothing: one looked under the plates of room 6.
  g.mat(PAINT); for (const k of [-1, 1]) sheet(g, rect(-H, TANK, H, 2.362), {step: .8, lift: ([y, z]) => [a + k * .02, y, z], normal: () => [k, 0, 0], uv: p => p, flip: k < 0});
}

// Bulkhead D has an opening of 2.70 by 2.50 on the plan and a door of 1.20 by 2.03 in it. The
// plate between the two was missing, and one saw past the door into the next room.
function roundDoor(g) {
  const x = DOORS.fore, w = .6, top = 2.362 + 2.03; g.mat(PAINT);
  // Its strakes run on into those of the bulkhead on both sides; they stopped at the edge of the opening of the plan.
  bare(g, {x, z0: 2.362, top: 4.862, lo: -HALF, hi: HALF, side: () => 99, cut: [rect(-w, 2.3, w, top)], holes: [rect(-w - .17, 2.3, w + .17, top + .17)], floors: [2.382], on: [false, true] /* the piece over it is one with it: its edge drew a line on either side of the door (138, 139) */, gates: [{k: -1, a: -w, b: w, z0: 2.362, z1: 4.862}], mat: PAINT}); g.mat(PAINT);
  // Thickness of the plate at the edge of the opening, and a doubling round it on the fore side.
  g.quad([x - .03, -w, top], [.06, 0, 0], [0, 2 * w, 0], {back: true}); for (const q of [-1, 1]) g.quad([x - .03, q * w, 2.362], [.06, 0, 0], [0, 0, top - 2.362], {back: q < 0});
  const F = across(x + .03, 1), t = .013; for (const [u0, v0, u1, v1] of [[-w - .16, 2.362, -w, top], [w, 2.362, w + .16, top], [-w - .16, top, w + .16, top + .16]]) { g.mat(PAINT); g.box([x + .03, u0, v0], [x + .03 + t, u1, v1], {step: .7}); const up = v1 - v0 > .5, m = [(u0 + u1) / 2, (v0 + v1) / 2]; for (const d of [-.045, .045]) row(g, F.at(...up ? [m[0] + d, v0] : [u0, m[1] + d], t), F.at(...up ? [m[0] + d, v1] : [u1, m[1] + d], t), [1, 0, 0], {mat: PAINT}); }
}

// The ribs stand on the frames of the ship, so that wall, roof and double bottom are one ring.
export function ribs() {
  const pipes = [1, -1].flatMap(q => crossings(1, q * HALF, [DOORS.fore, TANK, SHAFT.a, HEAD], .05).map(p => ({q, x: p.at[0], r: p.r})));
  return between(DOORS.fore + .35, SHAFT.a - .75 /* two pipes go up through the roof there */).map(f => f.x).filter(x => Math.abs(x - DOORS.C) > .12).map(x => ({x, sides: [1, -1].map(q => { let v = x; for (const p of pipes) if (p.q === q && v - p.x > -.08 - p.r && v - p.x < p.r + .09) v = p.x + p.r + .10; return v; })}));
}
// The clear opening of door D ends at z 4.39 and the roof lies at 4.14: over it one looked into hold 3,
// and water had a way in. Up to the first rib the roof stands higher, over the door's whole plate. The
// profile does not draw that; the height of the doors is ours for all twelve. Inferred.
export const HOOD = {head: 4.62, get end() { return ribs()[0].x - .06; }};
function hood(g) {
  const a = DOORS.fore + .03, b = HOOD.end, Z = HOOD.head, o = {mat: PAINT, straps: false, back: true};
  for (const q of [1, -1]) { const W = sideWall(q); plating(g, W, rect(...span(q, a, b).flatMap((u, i) => [u, i ? Z : HEAD - .05])), {...o, seams: [HEAD - .05, Z]}); edge(g, W, span(q, a, b).map(u => [u, Z - .006])[0], span(q, a, b).map(u => [u, Z - .006])[1], [0, -1], {mat: PAINT}); }
  plating(g, roofOf(Z), rect(a, -HALF, b, HALF), {...o, seams: [-HALF, HALF]});
  const F = across(b, -1); plating(g, F, rect(-HALF, HEAD - .02, HALF, Z), {...o, seams: [HEAD - .02, Z]}); edge(g, F, [-HALF, Z - .006], [HALF, Z - .006], [0, -1], {mat: PAINT});
}
function passage(g) {
  const a = DOORS.fore, b = SHAFT.a, o = {mat: PAINT}, h = HOOD.end; hood(g);
  for (const q of [1, -1]) {
    const W = sideWall(q); plating(g, W, rect(...[q * a, q * b].sort((m, n) => m - n).flatMap((u, i) => [u, i ? HEAD : TANK])), {...o, floor: FLOOR.passage, beside: ribs().flatMap(r => { const x = r.sides[q > 0 ? 0 : 1]; return [q * x - q * .02, q * x + q * .09]; })});
    const [u0, u1] = span(q, a + .03, b); edge(g, W, [u0, TANK], [u1, TANK], [0, 1], {...o, heads: false}); edge(g, W, ...(q > 0 ? [[h, HEAD - .006], [u1, HEAD - .006]] : [[u0, HEAD - .006], [-h, HEAD - .006]]), [0, -1], o);
    edge(g, W, [q * (a + .03), FLOOR.passage], [q * (a + .03), HOOD.head - .1], [q, 0], o);
  }
  const R = roofOf(HEAD); plating(g, R, rect(h, -HALF, b, HALF), {...o, seams: [-HALF, 0, HALF], back: true}); // seen from the holds too
  for (const {x, sides} of ribs()) {
    [1, -1].forEach((q, i) => stiffener(g, sideWall(q), q * sides[i], TANK + .01, HEAD - .02, {...RIB, foot: [.18, .16], way: q, mat: PAINT}));
    stiffener(g, R, x, -HALF + .02, HALF - .02, {...RIB, mat: PAINT});
    // A bracket in the corner makes wall and roof one: where the two bars stand side by side.
    [1, -1].forEach((q, i) => { if (Math.abs(sides[i] - x) < .01) { g.mat(PAINT); gusset(g, [x - .012, q * (HALF - .018), HEAD - .018], [0, 0, -.26], [0, -q * .26, 0], [.011, 0, 0]); } });
  }
}

function trunk(g) {
  const {a, b, half: H} = SHAFT, top = deckZ('G', a) - .1, o = {mat: PAINT}, fore = b - .03;
  const A = across(a, 1); plating(g, A, rect(-H, TANK, H, top), {...o, holes: [rect(-HALF, TANK - 1, HALF, HEAD)], back: true, straps: false, floor: FLOOR.passage});
  for (const q of [1, -1]) { const W = wallAt([0, q * H, 0], [0, -q, 0]); plating(g, W, rect(...span(q, a, b).flatMap((u, i) => [u, i ? top : TANK])), {...o, back: true, straps: false, floor: FLOOR.passage}); edge(g, W, [q * (a + .02), FLOOR.passage], [q * (a + .02), top - .1], [q, 0], o); edge(g, W, [q * fore, FLOOR.passage], [q * fore, top - .1], [-q, 0], o); edge(g, W, span(q, a + .02, fore).map(u => [u, top])[0], span(q, a + .02, fore).map(u => [u, top])[1], [0, -1], o); }
  edge(g, A, [-H, top], [H, top], [0, -1], o);
  // Bulkhead B is drawn deck by deck, each length ending within the deck over it. No deck comes in here: a strap closes the joint.
  for (const r of plan.bulkheads.filter(r => r.id === 'Bulkhead B' && Math.abs(r.a[0] - b) < .01 && r.z0 > TANK + 1)) { g.mat(PAINT); g.box([fore - .012, -H, r.z0 - .1], [fore + .001, H, r.z0 + .05], {step: .8}); const F = across(fore, -1); for (const z of [-.075, .025]) row(g, F.at(-H + .1, r.z0 + z, .012), F.at(H - .1, r.z0 + z, .012), F.n, {mat: PAINT}); }
  // The passage opens into it: angle bars round the mouth.
  for (const q of [1, -1]) edge(g, A, [q * HALF, FLOOR.passage], [q * HALF, HEAD], [q, 0], o); edge(g, A, [-HALF - .08, HEAD], [HALF + .08, HEAD], [0, 1], o);
  // Stiffeners in the holds, out of the way of the stairs. None where the passage lies.
  const B = across(a, -1), gap = [[TANK + .02, deckZ('orlop', a) - .3], [deckZ('orlop', a) + .02, top - .02]], P = {deep: 6 * IN, leg: 3 * IN, bulb: true, mat: PAINT, foot: [.3, .25]};
  for (const y of [-2.28, -1.52, -.38, .38, 1.14, 1.90]) gap /* the two pipes go up at y -.72 and -1.12 */.forEach(([z0, z1], i) => stiffener(g, B, -y, i || Math.abs(y) > HALF ? z0 : HEAD + .02, z1, P));
  for (const q of [1, -1]) { const W = wallAt([0, q * H, 0], [0, q, 0]); for (const x of [a + .45, a + 1.21]) for (const [z0, z1] of gap) stiffener(g, W, -q * x, z0, z1, P); }
}

// --- floors, rails, lamps -----------------------------------------------------------------
const BOOTS = 'machCheckDark';
function floors(g) {
  const {half: H} = VESTIBULE, a = DOORS.aft + .031, b = DOORS.fore - .031; plates(g, a, b, FLOOR.vestibule, {lo: -H + .02, hi: H - .02, mat: BOOTS});
  // They stopped 11 mm short of both bulkheads with nothing under the slit. Now they go up to them, and the bar on which they rest there is riveted to the wall (inferred).
  g.mat(IRON); for (const [x0, x1] of [[DOORS.aft - .004, a + .003], [b - .003, DOORS.fore]]) /* right across, under the sill of the door as well */ g.fill([[x0, -H + .02], [x1, -H + .02], [x1, H - .02], [x0, H - .02]], ([x, y]) => [x, y, FLOOR.vestibule - .0065], {step: .9});
  const x0 = DOORS.fore + .06, x1 = x0 + .30; steps(g, [[x0, x1, FLOOR.step]], -.66, .66, TANK + .02);
  plates(g, x1 + .01, SHAFT.a, FLOOR.passage, {lo: FLOOR.lo, hi: FLOOR.hi, mat: BOOTS}); plates(g, SHAFT.a, DOORS.B - .04, FLOOR.passage, {lo: -SHAFT.half + .03, hi: SHAFT.half - .03, mat: BOOTS});
  // A room draws the tank top it stands on: under these plates there was none, and one saw the bottom of the ship through the joints.
  g.mat('steelGrey'); for (const [x0, x1, y] of [[DOORS.aft, DOORS.fore, H], [DOORS.fore, SHAFT.a, HALF], [SHAFT.a, DOORS.B, SHAFT.half]]) g.fill([[x0, -y], [x1, -y], [x1, y], [x0, y]], ([x, y]) => [x, y, TANK], {step: .9, rows: [FLOOR.lo, FLOOR.hi].flatMap(v => [v, v - Math.sign(v) * .08]).filter(v => Math.abs(v) < y - .01)}); // light ends where the plates begin: with points .9 apart it ran in under them, and the joints near the walls shone
  // Bars along both edges of the way, on short feet.
  g.mat(IRON); for (const y of [FLOOR.lo, FLOOR.hi]) { const s = Math.sign(y), z = FLOOR.passage - .012; angle(g, [x1, y, z], [SHAFT.a, y, z], [0, -s, 0], [0, 0, -1], {wide: .06, t: .008}); for (const f of between(x1 + .1, SHAFT.a - .1)) g.box([f.x - .02, y - s * .05, TANK], [f.x + .02, y - s * .042, z], {step: 1}); }
}
// "Just a handrail to go along": to port, where no pipe is over the plates.
function handrail(g) {
  const y = HALF - RIB.deep - .06, z = FLOOR.passage + .95, a = DOORS.fore + .5, b = SHAFT.a - .12, n = Math.ceil((b - a) / .9); g.mat('store/steel-worn');
  g.tube(Array.from({length: n + 1}, (_, i) => [mix(a, b, i / n), y, z]), .016, 8, {caps: true}); g.mat(IRON); for (const {sides} of ribs().filter((_, i) => i % 2 === 0)) { const x = sides[0] + .02; bar(g, [x, HALF - RIB.deep, z - .07], [x, y, z - .012], .009, 6); g.box([x - .03, HALF - RIB.deep - .008, z - .11], [x + .03, HALF - RIB.deep, z - .03], {step: 1}); }
}
function lamps(g) {
  for (let x = 202.3; x < SHAFT.a - 1; x += 4.5) { const m = middle(x); lamp(g, m, .25, HEAD - .008, HEAD - .1); }
  lamp(g, 198.95, .45, VESTIBULE.head - .008, VESTIBULE.head - .1);
  for (const z of [4.6, 7.4, 10]) bracket(g, DOORS.B - .034, 0, z, Math.PI, 5);
}

export function firemen(s) {
  headKinds(s, PAINT);
  s.part({id: 'machinery-firemen', name: 'Firemen’s passage', parent: 'machinery', material: PAINT, evidence: EVIDENCE, status: 'measured', note: 'Outline, height and doors measured. Plates, ribs and lamps after the practice of the time; lamps and floor plates inferred'}, g => {
    passage(g); vestibule(g); roundDoor(g); floors(g); handrail(g); lamps(g);
  });
  s.part({id: 'machinery-firemen-trunk', name: 'Trunk of the firemen’s stairs', parent: 'machinery-firemen', material: PAINT, evidence: EVIDENCE, status: 'measured', note: 'Watertight from the tank top to G, with no landing on the way. Stiffeners inferred'}, trunk);
  const box = [-HALF, TANK, HALF, 4.86]; const net = [...new Set([...crossings(0, DOORS.fore, box), ...crossings(0, DOORS.aft, [-2.4, 2.4, 2.4, 4.8]), ...crossings(2, HEAD, [DOORS.fore, -HALF, SHAFT.a, HALF])].map(c => c.id))];
  s.part({id: 'machinery-firemen-flanges', name: 'Flanges of the pipes at the plates of the passage', parent: 'machinery-firemen', material: 'machBed', evidence: 'Wilding q20006 to 20024: watertight on all sides, so that each pipe has a flange where it goes through', status: 'inferred', net}, g => {
    glands(g, 0, DOORS.fore, box, .031); glands(g, 0, DOORS.aft, [-2.4, 2.4, 2.4, 4.8], .031); glands(g, 2, HEAD, [DOORS.fore, -HALF, SHAFT.a, HALF], .018);
    for (const q of [1, -1]) { glands(g, 1, q * HALF, [DOORS.fore, TANK, SHAFT.a, HEAD], .008, [-q, q]); glands(g, 1, q * VESTIBULE.half, [DOORS.aft, TANK, DOORS.fore, VESTIBULE.head], .008, [-q, q]); }
  });
  spirals(s, EVIDENCE);
}

// --- the stairs ---------------------------------------------------------------------------
// Two of them, mirrored, "for going down" and "for coming up". Centre and size: the round
// openings of G, F, E and D on the plans. The dashed line of the profile goes round about three
// times from the floor to G and once from deck to deck above it. One steps off abaft on every
// deck (Plate IV: a landing abaft each round on E), so the last step of each flight lies there,
// level with the deck; at the foot one comes from the middle, where the passage opens. Rise,
// number of steps and which way each turns are worked out from that and not known.
const cut = plan.cuts.find(c => c.deck === 'G' && /bow stairs port/.test(c.name));
export const SPIRALS = {x: (cut.a + cut.b) / 2, y: (cut.lo + cut.hi) / 2, r: .64, post: .055, foot: FLOOR.passage, from: -90, to: [['G', 45, 2.75 * 360], ['F', 12, 360], ['E', 13, 360], ['D', 14, 360]], exit: 180, status: 'measured'};
// Steps of the port stair: number, middle of each in degrees from forward to port, height.
// The starboard one is its mirror image: -turn.
export function spiralSteps() {
  const S = SPIRALS, out = []; let z = S.foot, turn = S.exit - S.to[0][2], i = 0;
  for (const [d, n, whole] of S.to) { const z1 = deckZ(d, S.x), by = whole / n; for (let k = 1; k <= n; k++) out.push({i: ++i, by, turn: turn + by * k, z: mix(z, z1, k / n), rise: (z1 - z) / n, ...(k === n && {level: d})}); turn += whole; z = z1; }
  return out;
}
// Newel, steps, landing and rails are drawn as one structure: firemen-spirals.mjs.
