// The working passage on E deck, port side ("Scotland Road"), from abreast of
// the forward grand staircase to the head of the way down to boiler room 6 and
// on to bulkhead D: x 156.6 to 204.8. Makers in passage-kit.mjs, sheets by
// textures/passage.py. The table below is all that has to grow to carry the
// pattern aft.
//
// The walls of cabins.mjs stay where they are; these stand .06 before them.
// Runs overhead are those of the ship's networks: passage-runs.mjs.
import {overhead, cased, cut, leaving, tipOf, trayOf, X0, X1} from './passage-runs.mjs';
import onward from './passage-onward.mjs';
import {place} from '../core.mjs';
import {deckZ, plan} from '../plan.mjs';
import {take} from '../claims.mjs';
import {passing} from '../bare-kit.mjs';
import {HIGH, FRAME, steelWall, boardWall, plateWall, coverMould, cove, hole, doorFrame, leafKind, plateKind, noticeKind, FRONT, lead, beam, rivets, pipe, duct, kinds} from './passage-kit.mjs';
// Only in a draft made for the comparison with H1598.
const PHOTO = process.env.PASSAGE_PHOTO ? await import('./passage-photo.mjs') : null;

export const OUTER = 5.652;
export {X0, X1};
const PLATE4 = 'Shipbuilder 1911, Plate IV, E deck', H1598 = 'H1598 (Harland & Wolff), Olympic, a passage on E deck, May 1911', LOTS = 'Sale list of 1935, lots 2704 to 2710, corridor on E port';
const Z = (x, h = 0) => deckZ('E', x) + h, range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const every = (a, b, d) => range(a, b, Math.max(1, Math.round((b - a) / d)));

// Inner wall, in lengths: face y, and what it is. Plate for the boiler casing.
export const INNER = [
  {a: X0, b: 158.61, y: 3.042, kind: 'plate'},
  {a: 158.61, b: 169.06, y: 3.09, kind: 'steel'},
  {a: 169.06, b: 173.70, y: 3.138, kind: 'steel'},
  {a: 173.70, b: 193.107, y: 3.042, kind: 'plate'},
  {a: 193.107, b: 197.65, y: 3.138, kind: 'steel'},
  {a: 197.65, b: X1, y: 3.098, kind: 'steel'},
];
// Doors: middle, width of the opening, which wall. `leaf`: iron or louvred, or
// none where another role draws it; `shut`: no room behind it in the model.
export const DOORS = [
  {id: 'stewards-lavatory', x: 157.966, w: .721, wall: 'outer', says: 'LAVATORY', room: 'e-midship-stewards-lavatory-forward-group'},
  {id: 'assistant-stewards', x: 162.480, w: .721, wall: 'outer', says: 'STEWARDS', room: 'e-assistant-stewards-quarters-forward-group'},
  {id: 'second-class-stewards', x: 170.908, w: .721, wall: 'outer', says: 'STEWARDS', room: 'e-second-class-stewards-quarters-42'},
  {id: 'plate-washers', x: 177.705, w: .721, wall: 'outer', says: 'PLATE WASHERS', room: 'e-plate-washers-quarters'},
  {id: 'forward-lavatory', x: 180.110, w: .721, wall: 'outer', says: 'LAVATORY', room: 'e-forward-stewards-lavatory'},
  {id: 'stair-to-f', x: 184.62, w: .62, wall: 'outer', leaf: 'louvred', thin: true},
  {id: 'petty-officers-lavatory', x: 190.188, w: .721, wall: 'outer', says: 'PETTY OFFICERS', room: 'e-petty-officers-lavatory', hand: -1},
  {id: 'lobby', x: 191.41, w: .70, wall: 'outer'},
  {id: 'emergency', x: 159.48, w: .80, wall: 'inner', leaf: 'none', says: 'EMERGENCY DOOR'},
  {id: 'boiler-casing', x: 178.60, w: .70, h: 2.0, wall: 'inner', leaf: 'iron', says: 'BOILER CASING'},
  {id: 'way-down', x: 188.567, w: .70, h: 2.0, wall: 'inner', leaf: 'iron', says: 'BOILER CASING'},
  {id: 'drying-room', x: 193.42, w: .66, h: 1.93, wall: 'inner', shut: true, says: 'DRYING ROOM'},
  {id: 'linen', x: 197.95, w: .66, h: 1.93, wall: 'inner', shut: true, says: 'LINEN'},
];
// Outer wall. Matchboard in the petty officers' part, lot 2630. `back`: lengths
// where the model has no wall of its own behind.
export const WAY_OUT = [164.79, 166.05];      // recess with the stair to D, open to the passage
const OUTSIDE = [
  {a: X0, b: WAY_OUT[0], kind: 'steel'},
  {a: WAY_OUT[1], b: 185.36, kind: 'steel', back: [[WAY_OUT[1], 168.42, .10], [180.91, 185.36, .0055]]},
  {a: 185.36, b: X1, kind: 'board', back: [[191.0, 191.93, .05], [196.95, 197.82, .11], [202.10, X1, .11]]},
];
// Guarded lamps: 26 on the whole way, about 194 m, so one in 7.4 m.
export const LAMPS = [160.9, 167.9, 175.2, 182.0, 187.3, 194.9, 201.9];
const LAMP_UP = 1.93;

// --- overhead -------------------------------------------------------------------
// Clear height under the beams 2.389. Fore-and-aft runs: [x, y, up from E].
const faceAt = x => INNER.find(w => x >= w.a - 1e-6 && x <= w.b + 1e-6)?.y ?? INNER[0].y;
export const BOX = {x: [X0, X1], y: x => [faceAt(x), OUTER], up: [HIGH.foot, HIGH.plate]};
export const RUNS = overhead(BOX);
const BASE = 2.0745;                           // the bar under the mains; the narrow ones stand on blocks
// The tray of the feeders: cables lie in it, .2 wide, and leave it for their boxes.
export const TRAY = {id: 'tray', of: 'el/tray/cable/E-p-fore', w: .2, lines: cut('el/tray/cable/E-p-fore', BOX)};
// The bundle of bridge: telegraph wires, telemotor pipes, telephones and the cable of the
// stokehold telegraphs, boxed in. The cables of two rooms come out under it to the wall.
export const BUNDLE = {y: [3.05, 3.835], up: [2.0, 2.108], of: cased(), drops: [167.471, 184.194]};
export const DUCT = {of: 'air/duct/e-port-1', a: 190.19, b: X1, y: [3.2, 4.1], high: .25, top: HIGH.beam - .018};

// --- views and mirrors -------------------------------------------------------------
const eye = (x, y, up, tx, ty, tup, more = {}) => ({eye: [x, y, Z(x, up)], target: [tx, ty, Z(tx, tup)], group: 'Working passage, E deck', ...more});
export const views = {
  'passage-aft': {name: 'Working passage, looking aft from bulkhead D', ...eye(204.2, 4.35, 1.62, 190, 4.3, 1.45), fov: 62},
  'passage-forward': {name: 'Working passage, looking forward from the grand staircase', ...eye(159.4, 4.3, 1.62, 176, 4.35, 1.5), fov: 62},
  'passage-way-down': {name: 'Head of the way down to boiler room 6', ...eye(190.6, 4.75, 1.6, 188.3, 3.05, 1.15), fov: 62},
  'passage-overhead': {name: 'Pipes, trays and duct overhead', ...eye(188.2, 4.5, 1.55, 193.2, 4.35, 2.35), fov: 66},
  'passage-door': {name: 'Door of the stewards', ...eye(170.2, 4.05, 1.55, 171.0, 5.65, 1.2), fov: 58},
  'passage-hose': {name: 'Hydrant, hose and matchboard', ...eye(188.0, 4.1, 1.5, 186.8, 5.6, 1.25), fov: 56},
  'passage-near-wall': {name: 'Pressed wall and lamp from half a metre', ...eye(167.55, 3.72, 1.62, 168.0, 3.1, 1.72), fov: 60},
  'passage-stair': {name: 'Recess with the stair to D', ...eye(163.9, 3.6, 1.6, 166.4, 5.9, 1.35), fov: 62},
  ...PHOTO?.views,
};
// One mirror for the whole stretch. The page keeps one at a time, so several
// boxes in a row leave a step across the floor where one ends.
const MID = 184.6;
export const probes = {passage: {lo: [X0 - .1, 2.95, Math.min(Z(X0), Z(X1)) - .1], hi: [X1 + .1, 5.78, Math.max(Z(X0), Z(X1)) + HIGH.plate + .1], probe: [MID, 4.35, Z(MID, 1.45)]}};

// --- takes -----------------------------------------------------------------------------
const WAYS = ['cabins/E/way-6', 'cabins/E/way-7', 'cabins/E/way-8'].map(id => id + '#lamp'), CASING = 'cabins/E/way-7#casing';
export function before() {
  take('passage', [...WAYS, CASING, ...DOORS.filter(d => d.room).map(d => `cabins/E/${d.room}#door`)]);
}
const mine = ([x, y]) => x > X0 - .3 && x < X1 + .3 && y > 3 && y < 5.75;

export default function passage(s) {
  kinds(s);
  const has = id => s.byId.has(id);
  s.part({id: 'passage', name: 'Working passage on E deck, port', parent: has('hull') ? 'hull' : 'ship', material: 'passagePaint', evidence: PLATE4, status: 'sister', ship: 'Olympic', region: 'passage'});
  // Lamps, leaves, bell, hose, boxes, notices and plates are objects with makers
  // of their own (crew/PROPS.md). Until then the drawings of the kit stand in,
  // and every build names them as a debt.
  const part = (id, name, material, evidence, status, note, draw, parent = 'passage', net) => s.part({id: 'passage/' + id, name, parent, material, evidence, status, ...(status === 'sister' && {ship: 'Olympic'}), ...(net && {net}), note}, draw);
  const FR = {outer: place(0, OUTER, 0), inner: y => place(0, y, 0, Math.PI)}, back = x => deckZ('E', -x), out = x => deckZ('E', x);
  const innerAt = x => INNER.find(w => x >= w.a - 1e-6 && x <= w.b + 1e-6)?.y ?? INNER[0].y;
  const holes = wall => DOORS.filter(d => d.wall === wall).map(d => ({...hole(d.x, d.w, d.h), d}));
  // A door on the seam of two lengths of wall is cut out of both.
  const inLocal = l => l.map(h => ({a: -h.b, b: -h.a, hi: h.hi}));

  // The rooms of the model keep their lamps and doors outside this stretch.
  part('kept', 'Lamps and doors of the rooms beside the passage', 'steelWhite', 'As cabins.mjs draws them', 'inferred', 'Redrawn unchanged, because the pieces they belong to were taken.', g => {
    for (const t of s.taken ?? []) if (WAYS.includes(t.id)) for (const l of t.lamps) if (!mine(l.p)) { g.put('cabins/lamp', l.p[0], l.p[1], l.p[2] + .158); g.lamp(l.p, l.color, l.power, l.radius); }
    if (s.kinds?.byId.has('kind/cabins/door-board')) for (const w of keptDoors()) g.put('cabins/door-board', ...w.m, deckZ('E', w.m[0]), w.turn, {scale: [w.l / .76, 1, 1]});
  });

  part('wall/outer', 'Outer wall of the working passage', 'passageWall', `${H1598}: pressed steel with ribs; ${PLATE4} for the line; matchboard in the petty officers’ part: sale list of 1935, lot 2630`, 'sister',
    'That pressed steel stood on this side as well, and where the matchboard begins, is inferred. The wall is closed where Plate IV closes it: at x 197.0, 202.1 to 204.8, and beside both stairs.', g => g.at(FR.outer, () => {
      const H = holes('outer');
      for (const w of OUTSIDE) { (w.kind === 'board' ? boardWall : steelWall)(g, w.a, w.b, {holes: H, floor: out, back: w.back, scuffs: .7}); coverMould(g, w.a, w.b, out); cove(g, w.a, w.b, {floor: out, holes: H, mat: 'passageGutter', foot: .007}); }
      // Over the open recess the wall goes on; posts at its sides.
      g.mat('passagePaint'); g.quad([WAY_OUT[0], 0, out(WAY_OUT[0]) + 2.09], [WAY_OUT[1] - WAY_OUT[0], 0, 0], [0, 0, HIGH.plate - 2.09], {step: .4}); g.quad([WAY_OUT[0], .11, out(WAY_OUT[0]) + 2.09], [WAY_OUT[1] - WAY_OUT[0], 0, 0], [0, 0, HIGH.plate - 2.09], {step: .4, back: true}); g.quad([WAY_OUT[0], 0, out(WAY_OUT[0]) + 2.09], [WAY_OUT[1] - WAY_OUT[0], 0, 0], [0, .11, 0], {step: .4, back: true});
      for (const x of WAY_OUT) g.box([x - .035, -.014, out(x)], [x + .035, .125, out(x) + 2.12], {bevel: .006, step: .5});
      g.box([WAY_OUT[0] - .037, -.016, out(165.4) + 2.06], [WAY_OUT[1] + .037, .127, out(165.4) + 2.12], {bevel: .006, step: .5}); // the head stands .002 proud of the posts: in one plane they flickered
    }));

  part('wall/inner', 'Inner wall of the working passage', 'passageWall', `${H1598}: pressed steel with ribs; ${PLATE4} for the line and doors`, 'sister', 'The wall beside the grand staircase is of the trade stairs; this is its lining to the passage.', g => {
    for (const w of INNER) if (w.kind === 'steel') g.at(FR.inner(w.y), () => { const H = inLocal(holes('inner')), o = {holes: H, floor: back, scuffs: .7}; steelWall(g, -w.b, -w.a, o); coverMould(g, -w.b, -w.a, back, w.a > DUCT.a); cove(g, -w.b, -w.a, {...o}); });
    // Where the wall steps in or out: a narrow return.
    g.mat('passagePaint'); for (let i = 1; i < INNER.length; i++) { const x = INNER[i].a, a = INNER[i - 1].y, b = INNER[i].y; g.quad([x, Math.min(a, b) - .012, Z(x)], [0, Math.abs(a - b) + .012, 0], [0, 0, HIGH.plate], {step: .5, back: a > b ? false : true}); }  });

  part('wall/casing', 'Plating of the boiler casing', 'passagePlate', `${PLATE4} for the casing and its doors; plating of casings in H1713 and other photographs of the works`, 'inferred', 'Strakes of 1.83 with lapped and riveted edges and an angle at the foot are inferred.', g => {
    for (const w of INNER) if (w.kind === 'plate') g.at(FR.inner(w.y), () => { const H = inLocal(holes('inner')); plateWall(g, -w.b, -w.a, {holes: H, floor: back, back: [[-w.b, -w.a, .012]]}); coverMould(g, -w.b, -w.a, back); cove(g, -w.b, -w.a, {holes: H, floor: back}); });
    // The other three sides, as they were.
    const c = plan.cuts.find(c => c.deck === 'E' && c.name === 'Uptake 1'), k = c.outline; g.mat('steelWhite');
    k.forEach((p, i) => { const q = k[(i + 1) % k.length]; if (Math.min(p[1], q[1]) > 2.9) return; const m = (p[0] + q[0]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]), z = Z(p[0]); g.panel(p, q, z - .02, z + 2.643 + .03, {step: 1, thickness: .012, inside: 'steelWhite', rows: [.2, 1.25, 2.443], ground: t => Z(p[0] + (q[0] - p[0]) * t / l) - z}); void m; });
  });

  part('floor', 'Floor covering and waterway', 'passageFloor', `${H1598}: plain dark floor with a soft shine; Shipbuilder 1911: Litosilo within deckhouses; British inquiry q6323, Joughin: a scupper in the passage`, 'sister', 'Its hue, and the waterway .17 wide along the outer wall, are inferred.', g => {
    const xs = every(X0, X1, .92), gut = 5.475;
    g.mat('passageFloor'); g.loft(xs.map(x => range(0, 1, 6).map(t => [x, 2.98 + (gut - 2.98) * t, Z(x, HIGH.foot)])), {uv: (i, j) => [xs[i], 2.98 + (gut - 2.98) * j / 6], flip: true});
    g.mould([[0, .002], [.010, .004], [.016, HIGH.foot - .004], [.022, HIGH.foot]].map(([o, u]) => [-o, u]), [...xs].filter((_, i) => i % 3 === 0 || i === xs.length - 1).map(x => [x, gut + .0, Z(x)]), {step: .8});
    g.mat('passageGutter'); g.loft(xs.map(x => [gut - .004, gut + .09, OUTER + .02].map((y, j) => [x, y, Z(x, [.006, .0045, .008][j])])), {uv: (i, j) => [xs[i], j * .09], flip: true});
    g.mat('passageFloor'); g.quad([WAY_OUT[0], OUTER, Z(WAY_OUT[0], .02)], [WAY_OUT[1] - WAY_OUT[0], 0, Z(WAY_OUT[1]) - Z(WAY_OUT[0])], [0, 1.27, 0], {step: .5});
    for (const x of [173.97, 189.97]) g.put('prop/scupper-grate', x, 5.565, Z(x, .008), 0, {stand: 'passage/scupper'});
    for (const x of [166.72, 166.97, 184.09, 184.34]) g.put('prop/deck-plate-rod', x, 3.45, Z(x, HIGH.foot - .001), 0, {stand: 'passage/deck-plate'});
  });

  // Overhead.
  const frames = []; for (let f = 30; f <= 84; f++) { const x = 159.106 + (f - 33) * .9144; if (x > X0 && x < X1 + .02) frames.push(x); }
  part('head', 'Beams and plating of D deck over the passage', 'passageHead', 'Runs of hull: channel beams 10 in deep at every frame; H1528: riveted plating under the deck, painted', 'measured', 'Lines of laps and pitch of rivets are inferred.', g => {
    for (const x of frames) { const y0 = x < 158.61 ? 3.0 : innerAt(x) - .02; beam(g, x, y0, 5.67, Z(x, HIGH.plate)); rivets(g, x + .022, 3.18, 5.64, Z(x, HIGH.plate) - .010); }
    // The plating itself, from wall to wall on the backs of the beams. The bare
    // deck of the hull lies a hand higher and must not be seen.
    const ends = [X0, ...frames.filter(x => x > X0 + .06 && x < X1 - .06), X1];
    for (let i = 1; i < ends.length; i++) {
      const a = ends[i - 1], b = ends[i], y0 = Math.min(innerAt(a + .01), innerAt(b - .01)) - .02;
      g.mat('passagePlate'); g.quad([a, y0, Z(a, HIGH.plate)], [b - a, 0, Z(b) - Z(a)], [0, 4.77 - y0, 0], {step: .3, back: true}); if (b - a < .3 || i === 1 || i === ends.length - 1) g.quad([a, 4.76, Z(a, HIGH.plate)], [b - a, 0, Z(b) - Z(a)], [0, .9, 0], {step: .5, back: true});
    }
    // A fore-and-aft lap of the plating, a plate's thickness below its neighbour.
    for (let i = 1; i < frames.length; i++) { const a = frames[i - 1] + .05, b = frames[i] - .05; g.mat('passagePlate'); g.quad([a, 4.76, Z(a, HIGH.plate - .010)], [b - a, 0, Z(b) - Z(a)], [0, .9, 0], {step: .5, back: true}); g.mat('passageHead'); g.quad([a, 4.76, Z(a, HIGH.plate - .010)], [b - a, 0, Z(b) - Z(a)], [0, 0, .010], {step: .9}); for (let k = 0; k < 7; k++) g.at(place(a + (k + .5) * (b - a) / 7, 4.80, Z(a, HIGH.plate - .010), 0, {tilt: Math.PI}), () => g.turn([[.0135, 0], [.010, .007], [0, .0095]], 5)); }
  });
  const netOf = group => [...new Set(RUNS.filter(r => r.group === group).map(r => r.of))];
  const PIPES = {
    mains: ['Fresh and salt water mains', 'passagePaint', `${H1598}: flanged and lagged pipes in the open under the beams; runs of plumbing-fresh`, 'sister', 'Bores, order and place are inferred. Hot mains lagged and strapped.'],
    steam: ['Emergency steam pipe', 'passageLag', 'British inquiry q19908 and Shipbuilder 1911 on the emergency sets; runs of electrical', 'inferred', 'Line inferred.'],
    waste: ['Waste pipes from D deck', 'passagePaint', 'Runs of plumbing-waste', 'inferred', 'Lines inferred.'],
    branches: ['Branches to closets and basins', 'passagePaint', 'Runs of plumbing-fresh', 'inferred', 'Lines inferred.'],
  };
  // Joints of the four mains, each at a place of its own.
  const JOINT = {'fresh/cold/m1': 1.1, 'fresh/hot/m1': 2.0, 'salt/cold/m1': 2.9, 'salt/hot/m1': .2}, over = (r, x) => { const L = r.line; for (let i = 1; i < L.length; i++) if ((L[i - 1][0] - x) * (L[i][0] - x) <= 0 && Math.abs(L[i][0] - L[i - 1][0]) > 1e-6) { const t = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return L[i - 1].map((v, k) => v + (L[i][k] - v) * t); } return null; };
  for (const [k, [name, mat, ev, st, note]] of Object.entries(PIPES)) part('pipe/' + k, name, mat, ev, st, note, g => {
    const mine = RUNS.filter(r => r.group === k);
    // A branch is 27 mm thick or less: six sides, and every other point of its bends.
    const thin = L => L.filter((p, i) => !i || i === L.length - 1 || i % 2 || Math.hypot(...p.map((v, q) => v - L[i - 1][q])) > .05);
    for (const r of mine) pipe(g, k === 'branches' ? thin(r.line) : r.line, r.d / 2, {mat: r.lag ? 'passageLag' : 'passagePaint', bands: r.lag && k !== 'branches' ? .915 : 0, flanges: JOINT[r.of] ? 3.66 : 0, first: JOINT[r.of], thick: r.lag ? r.d / 2 - .028 : r.d / 2, ...(k === 'branches' && {caps: false, n: r.d < .05 ? 6 : 8})});
    // Where a pipe goes up through D it has a flange bolted under the plate.
    if (k === 'branches' || k === 'waste') { g.mat('passagePaint'); passing(g, mine.flatMap(r => [r.line[0], r.line.at(-1)].filter(p => p[2] > Z(p[0], HIGH.plate) - .03 && p[1] > innerAt(p[0]) + .02 && p[1] < OUTER - .01 /* there it leaves through the wall */).map(p => [[p[0], p[1], Z(p[0], HIGH.plate) - .001], r.d / 2])), [0, 0, -1]); }
    if (k === 'branches') return;
    // Bars hung from every third beam, straps for the single pipes.
    for (let i = 1; i < frames.length; i += 3) {
      const x = frames[i] + (k === 'mains' ? .02 : -.02), top = Z(x, HIGH.beam + .004);
      if (k === 'mains') {
        g.mat('passagePaint'); g.box([x - .02, 5.0, Z(x, BASE - .009)], [x + .02, 5.625, Z(x, BASE)], {step: .4}); for (const y of [5.012, 5.315, 5.628]) g.tube([[x, y, Z(x, BASE - .02)], [x, y, top]], .007, 6, {caps: true}); for (const y of [5.012, 5.315]) g.at(place(x, y, Z(x, BASE - .024)), () => g.turn([[0, 0], [.014, 0], [.014, .012], [0, .012]], 6));
        for (const r of mine) { const p = over(r, x), low = p && p[2] - r.d / 2 + .003; if (p && low - Z(x, BASE) > .004) g.box([x - .018, p[1] - .016, Z(x, BASE)], [x + .018, p[1] + .016, low], {}); }
      } else for (const r of mine) { const p = over(r, x); if (p) strap(g, x, p[1], p[2], r.d / 2, top); }
    }
  }, 'passage', netOf(k));
  function strap(g, x, y, z, r, top) { g.mat('passageBand'); const a = range(0, 2 * Math.PI, 12).map(t => [y + (r + .002) * Math.sin(t), z + (r + .002) * Math.cos(t)]); g.loft([-.014, .014].map(o => a.map(([b, c]) => [x + o, b, c])), {both: true}); if (top - z - r > .01) g.box([x - .013, y - .003, z + r], [x + .013, y + .003, top], {}); }

  part('cable/trays', 'Cable tray', 'passagePaint', 'Shipbuilder 1911, p. 0304: lead-covered cables in the passages; runs of electrical', 'inferred', 'That the cables lay in an iron tray, their number and its line are inferred.', g => {
    const h = TRAY.w / 2;
    for (const {line: L} of TRAY.lines) {
      g.mat('passagePaint'); g.mould([[h, .03], [h, 0], [-h, 0], [-h, .03]].reverse(), L, {step: .6}); g.mould([[h - .003, .03], [h - .003, .003], [-h + .003, .003], [-h + .003, .03]], L, {step: 1.2});
      g.mat('passageBand'); for (const x of frames) { const p = over({line: L}, x); if (!p) continue; const [, y, z] = p; g.box([x - .011, y - h - .004, z - .004], [x + .011, y + h + .004, z], {step: 1}); for (const k of [-1, 1]) g.box([x - .011, y + k * (h + .002) - .002, z - .004], [x + .011, y + k * (h + .002) + .002, Z(x, HIGH.beam + .003)], {step: 1}); }
    }
    g.mat('passageLead'); for (const r of RUNS) if (r.group === 'tray') for (const k of r.pair ? [-1, 1] : [0]) g.tube(r.line.filter((p, i, L) => !i || i === L.length - 1 || i % 2 || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > .05 /* every other point of a bend */).map(([x, y, z]) => [x, y + k * r.d / 2, z]), r.d / 2, 4);
  }, 'passage', [TRAY.of, ...netOf('tray')]);
  part('cable/feeders', 'Cables from the tray to the fuse boxes, emergency cables and those of the stokehold telegraphs', 'passageLead', 'Runs of electrical and bridge', 'inferred', 'Lines inferred.', g => {
    for (const r of RUNS) if (r.group === 'cables') { const way = leaving(r); pipe(g, way, r.d / 2, {mat: 'passageLead', n: r.d < .05 ? 6 : 8 /* the thickest is .07: two of them go the whole length since 31 December */, tip: tipOf(r, way)}); if (Math.abs(r.line.at(-1)[0] - r.line[0][0]) > 2) for (const x of frames) { const p = over(r, x), top = Z(x, HIGH.beam + .003); if (!p) continue; g.mat('passageBand'); g.box([x - .011, p[1] - r.d / 2 - .003, p[2] - r.d / 2 - .003], [x + .011, p[1] + r.d / 2 + .003, p[2] - r.d / 2], {step: 1}); if (top - p[2] > .01) g.box([x - .011, p[1] + r.d / 2, p[2] - r.d / 2 - .003], [x + .011, p[1] + r.d / 2 + .003, top], {step: 1}); } }
  }, 'passage', [...netOf('cables'), ...trayOf(RUNS.filter(r => r.group === 'cables'))]);
  part('cable/casing', 'Boxed casing of telegraph wires, telemotor pipes and telephones', 'passageDuct', `${H1598}: a flat boxed casing under the ceiling, close to the wall; runs of bridge and bridge-doors for what lay in it`, 'sister', 'That it held these runs is inferred. It passes under the air duct.', g => {
    const [y0, y1] = BUNDLE.y, at = () => BUNDLE.up;
    // It follows the face of the wall where that steps in or out.
    const steps = INNER.slice(1).flatMap(w => [w.a - .001, w.a + .001]), xs = [...every(X0, X1, 1.4), ...steps].sort((a, b) => a - b), P = (x, y, i) => [x, y === y0 ? innerAt(x) - .001 : y, Z(x, at(x)[i])];
    g.mat('passageDuct'); g.loft(xs.map(x => [P(x, y0, 0), P(x, (y0 + y1) / 2, 0), P(x, y1 - .006, 0), P(x, y1, 0).map((v, k) => k === 2 ? v + .006 : v), P(x, y1, 1), P(x, y0, 1)]), {creaseCol: [2, 3, 4], flip: false});
    // Lids of .92, held by a cover strip at each joint, and hangers.
    for (const x of frames) { const [lo, hi] = at(x); g.mat('passagePaint'); g.box([x - .025, innerAt(x), Z(x, lo - .006)], [x + .025, y1 + .006, Z(x, lo)], {step: .5}); g.box([x - .025, y1, Z(x, lo)], [x + .025, y1 + .006, Z(x, hi)], {step: .5}); if (x < DUCT.a - .1) g.box([x - .012, y1 - .06, Z(x, hi)], [x + .012, y1 - .054, Z(x, HIGH.beam + .004)], {step: 1}); g.mat('passageBrass'); for (const y of [3.24, 3.50, 3.78]) g.at(place(x, y, Z(x, lo - .006), 0, {tilt: Math.PI}), () => g.turn([[.006, 0], [0, .0035]], 6)); }
    // The drops of two stokehold telegraphs, cased on the wall.
    for (const x of BUNDLE.drops) g.at(FR.inner(innerAt(x)), () => { g.mat('passagePaint'); const z = back(-x); g.box([-x - .035, -.044, z + .02], [-x + .035, .006, z + 1.88], {bevel: .004, skip: '+y', step: .3}); for (const h of [.35, 1.05, 1.75]) g.box([-x - .055, -.048, z + h], [-x + .055, .004, z + h + .025], {bevel: .002, skip: '+y'}); });
  }, 'passage', [...BUNDLE.of, 'signal/stokehold/5', 'signal/stokehold/6']);
  part('duct/air', 'Air duct to the third-class rooms forward', 'passageDuct', `${H1598}: sheet-iron ducts with rounded corners and joint bands; runs of ventilation`, 'sister', 'Line and size are inferred. Its top follows the underside of the beams.', g => {
    const xs = every(DUCT.a, DUCT.b, 1.22), top = x => Z(x, DUCT.top);
    duct(g, xs, ...DUCT.y, top, DUCT.high); g.mat('passageDuct');
    for (const [x, o] of [[xs[0], true], [xs.at(-1), false]]) g.quad([x, DUCT.y[0] + .01, top(x) - DUCT.high + .01], [0, DUCT.y[1] - DUCT.y[0] - .02, 0], [0, 0, DUCT.high - .02], {step: .4, back: o});
    // Its root, from the shaft in the casing.
    g.box([DUCT.a + .05, 3.043, Z(190.6, DUCT.top - DUCT.high + .01)], [DUCT.a + .85, DUCT.y[0] + .03, Z(190.6, DUCT.top - .01)], {bevel: .01, step: .5});
    g.mat('passageBand'); for (let i = 2; i < frames.length; i += 2) { const x = frames[i]; if (x < DUCT.a + 1) continue; const b = Z(x, DUCT.top - DUCT.high - .004); g.box([x - .015, DUCT.y[0] - .012, b], [x + .015, DUCT.y[1] + .012, b + .004], {step: .5}); for (const y of [DUCT.y[0] - .012, DUCT.y[1] + .009]) g.box([x - .015, y, b], [x + .015, y + .003, Z(x, HIGH.beam + .003)], {step: 1}); }
  }, 'passage', [DUCT.of]);

  // Doors.
  for (const d of DOORS) {
    const inner = d.wall === 'inner', y = inner ? innerAt(d.x) : OUTER, z = Z(d.x), h = d.h ?? 2.02, x = inner ? -d.x : d.x, iron = d.leaf === 'iron';
    const deep = d.id === 'emergency' ? .012 : d.thin ? .0055 : iron ? .012 : d.shut ? .05 : .11, hand = (inner ? -1 : 1) * (d.hand ?? 1);
    part('door/' + d.id, `Door, ${d.says ? d.says.toLowerCase() : d.id.replaceAll('-', ' ')}`, 'passageParts', `${PLATE4} for place and hang; ${iron ? 'iron doors to the engines in lot 2711 of 1935' : H1598 + ' for the pattern'}`, 'sister',
      [iron && 'Pattern of the iron door inferred.', d.says && 'Plate after H1528; its words inferred from the name of the room.', d.shut && 'Drawn shut: the model has no room behind it.', d.leaf === 'none' && 'The leaf belongs to the staircase.'].filter(Boolean).join(' ') || undefined, g => g.at(inner ? FR.inner(y) : FR.outer, () => {
        doorFrame(g, x, z, d.w, {h, deep, room: !inner && !d.thin});        if (d.leaf !== 'none') g.put(iron ? 'prop/casing-door-iron' : 'prop/passage-door-louvred', x, d.shut ? -.016 : 0, z + h / 2, FRONT, {...(!iron && {with: {breadth: d.w, hand, ...(!d.shut && {walk: true})}, ...(d.shut && {pose: {main: 0}})}), stand: leafKind(s, {iron, w: d.w, h, hand, shut: d.shut, y: iron ? .002 : d.thin ? -.016 : .010, evidence: iron ? 'Iron doors to the engines in lot 2711 of 1935' : H1598, note: iron ? 'Pattern inferred.' : undefined})});
        // The wall of cabins.mjs goes on behind these two, 8 mm back: leaf and dark stand before it.
        if (d.shut) { g.mat('dark'); g.quad([x - d.w / 2, .0055, z], [d.w, 0, 0], [0, 0, h], {step: 9}); }
        if (d.says) g.put('prop/door-plate', x, -.001, z + h + FRAME + .027, FRONT, {with: {words: d.says}, stand: plateKind(s, d.says)});
      }));
  }

  // On the walls.
  const wallOf = x => { const w = innerAt(x); return {y: w, put: (g, prop, up, more) => g.put('prop/' + prop, x, w, Z(x, up), Math.PI / 2, more)}; };
  part('fitting/lights', 'Guarded wall lamps', 'passageBrass', `${LOTS}: 26 wall fittings and guards; H1528 for the pattern`, 'sister', 'One in 7.4 m, all on the inner wall: spacing from their number, the side inferred.', g => {
    for (const x of LAMPS) { wallOf(x).put(g, 'passage-wall-lamp', LAMP_UP, {stand: {kind: 'passage/jar', lamp: {at: [.12, 0, -.12], color: [1, .72, .42], power: 3.1, radius: .045}}}); g.at(FR.inner(innerAt(x)), () => lead(g, -x, back(-x) + LAMP_UP + .060, back(-x) + BUNDLE.up[0])); }
  });
  part('fitting/bell', 'Brass bell', 'passageBrass', LOTS + ': four large brass bells', 'sister', 'One of the four; place inferred.', g => { wallOf(172.3).put(g, 'passage-bell', 1.74, {stand: 'passage/bell'}); });
  part('fitting/hose', 'Hydrant and canvas hose', 'passageRed', LOTS + ': four canvas hoses with nozzles, eleven red painted fitments', 'sister', 'One of the four; place, cradle and valve inferred.', g => {
    const x = 186.75; g.put('prop/hose-canvas', x, OUTER, Z(x, 1.36), FRONT, {stand: 'passage/hose'}); g.put('prop/hydrant-valve', x - .30, OUTER, Z(x, 1.46), FRONT, {stand: 'passage/valve'});
    // Drop from the cold salt main.
    for (const r of RUNS) if (r.group === 'hydrant') pipe(g, r.line, r.d / 2, {}); g.mat('passageBand'); g.box([x - .335, OUTER - .10, Z(x, 1.75)], [x - .265, OUTER, Z(x, 1.775)], {bevel: .003, skip: '+y'});
  }, 'passage', netOf('hydrant'));
  part('fitting/fuses', 'Fuse boxes', 'passageIron', LOTS + ': eight fuse boxes', 'sister', 'Two of the eight. Places after the runs of electrical, moved onto the wall of the passage.', g => {
    for (const [x, inner] of [[163.55, false], [191.35, true]]) { const y = inner ? innerAt(x) : OUTER; g.put('prop/fuse-box', x, y, Z(x, 1.55), inner ? -FRONT : FRONT, {stand: 'passage/fuses'}); g.at(inner ? FR.inner(y) : FR.outer, () => { const u = inner ? -x : x, z = Z(x); for (const o of [-.08, 0, .08]) lead(g, u + o, z + 1.82, z + (inner ? BUNDLE.up[0] : HIGH.plate), .030, .016); }); } // outboard up to the feeder over the plating
  });
  part('fitting/notices', 'Framed notices', 'passageParts', LOTS + ': four framed notices', 'sister', 'Two of the four. Places inferred; what they said is not known; the words are ours, after the law of the time (props/_papers.mjs).', g => {
    g.put('prop/notice-framed', 177.3, innerAt(177.3) + .011, Z(177.3, 1.58), -FRONT, {stand: noticeKind(s, 0)}); g.put('prop/notice-framed', 169.2, OUTER, Z(169.2, 1.58), FRONT, {stand: noticeKind(s, 1), with: {doc: 'passageCrew'}});
  });
  PHOTO?.default(s);
  onward(s);
}

// Doors of the rooms taken that do not open on the passage.
function keptDoors() {
  const seen = new Set(), out = [];
  for (const w of plan.houses.E.walls) {
    if (w.opening?.type !== 'door') continue; const m = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], k = m.map(v => v.toFixed(2)).join();
    if (Math.abs(m[0] - 189.315) > .02 || m[1] < 5.7 || m[1] > 8.7 || seen.has(k)) continue; seen.add(k);
    out.push({m, l: Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), turn: Math.atan2(Math.abs(w.q[1] - w.p[1]), 0)});
  }
  return out;
}
