// Café Parisien, Titanic only. Harland & Wolff H1733 (st0213) and st0215/st0216, both
// looking forward; for the after end, which nobody photographed, the builder's drawing in
// The Shipbuilder April 1912, Fig. 3. Places along the ship come from cafe-places.mjs,
// which the plan holds, so that the restaurant and the reception room have the same
// openings in their faces of the port wall. Heights below are over the deck and read in
// H1733 (crew/photos/cafe.json), unless a line says otherwise.
//
// The photographs show two states. H1733 is the earlier: white cases under the windows,
// little ivy. st0215 and st0216 are later, nearer to how she sailed, and are followed where
// the two differ: dark oak cases, thick ivy, lace behind the lights, matting in the gangway.
import {place, mix} from '../core.mjs';
import {itemsIn} from '../plan.mjs';
import {backFrame, farSide, turned} from '../door-back.mjs';
import {freeEdge} from '../free-edge.mjs';
import {caseIn, falsely} from '../overhead.mjs';
import {BOW, FORE, AFT, LINE, SIDE, STAND, DRESSER, RUNNER, ARCHES, TRIOS, TRIO, isBow, wallAt} from '../cafe-places.mjs';
import {FRAMES, nearest} from '../steel.mjs';
import {baysOf, beamsIn} from './steel-rooms.mjs';
import {bar, louvred, caned, set} from './restaurant-cafe-things.mjs';
import {IVY} from './restaurant-things.mjs';
import {besideWalls} from '../plant-room.mjs';
import {PI, range, facesOf, face, sheet, rect, rounded, oval, frame, strip, free, plate, SMALL, RAIL, around, reveal, seeded} from './restaurant-lib.mjs';

const ID = 'b-cafe', H33 = 'H&W H1733 (st0213); st0215, st0216', F3 = 'The Shipbuilder April 1912, Fig. 3';
const FOOT = .22, HEAD = 2.08, RINGS = 2.20;       // trellis from foot to head; the rail stands at 2.13, the rings above it
const IN = .05, PIER = .20;                         // how far the port wall and the piers stand inside the plan's line
export const RECESS = {w: 1.03, head: 2.115, deep: .215, sill: 1.0}; // between the piers of the ship's side
export const GIRDER = {y: -10.80, half: .265, foot: 2.13};
const isShell = w => Math.abs(w.p[1] - SIDE) < .01 && Math.abs(w.q[1] - SIDE) < .01, isFore = w => Math.abs(w.p[0] - FORE) < .01 && Math.abs(w.q[0] - FORE) < .01, isAfter = w => Math.abs(w.p[0] - AFT) < .01 && Math.abs(w.q[0] - AFT) < .01;
const faceAt = x => wallAt(x) - IN;                 // the port wall as the café sees it

export function cafe(s) {
  const F = facesOf(ID, w => isShell(w) ? PIER : IN), H = F.H, at = F.at, items = itemsIn(ID), W = F.walls.map(w => ({...w, bow: isBow(w.w), shell: isShell(w.w), fore: isFore(w.w), after: isAfter(w.w)}));
  const P = (id, o) => ({parent: 'restaurant/cafe', status: 'photograph', evidence: H33, material: 'restIvory', id: 'restaurant/cafe-' + id, ...o});
  s.part({id: 'restaurant/cafe', name: 'Café Parisien', parent: 'restaurant', material: 'restIvory', evidence: 'General arrangement, B deck; ' + H33, status: 'measured'});
  s.part(P('floor', {name: 'Deck of the café', material: 'restCafeFloor'}), g => floor(g, F));
  s.part(P('walls', {name: 'Walls of the café', material: 'restIvoryBoard', note: 'The ship’s side stands in narrow piers with a deep recess to every window. Forward of the last window one recess has no light: outside the plating there is blank, and NARA’s plan draws a door in it'}), g => { for (const w of W) g.at(w.m, () => wall(g, w, H)); });
  s.part(P('trellis', {name: 'Trellis of the café', note: 'Forward of x 67.5 as photographed. The after end follows ' + F3}), g => { for (const w of W) g.at(w.m, () => trellis(g, w)); });
  s.part(P('frieze', {name: 'Frieze of rings', note: 'Unbroken over the windows and round the bow'}), g => {
    for (const w of W) g.at(w.m, () => { const n = Math.max(1, Math.round(w.l / .48)); for (let i = 0; i < n; i++) g.put('restaurant/cafe-rings', (i + .5) * w.l / n, .002, RINGS, 0, {scale: [w.l / n / .48, 1, 1]}); });
    const p = around(F, 0), o = {closed: true, step: .6};
    g.mould([[0, 2.105], [.022, 2.110], [.030, 2.128], [.022, 2.146], [0, 2.152]], p, o);
    g.mould([[0, 2.372], [.018, 2.376], [.026, 2.392], [.018, 2.404], [.030, 2.412], [.044, 2.44], [.085, 2.49], [.098, 2.52], [.098, H]], p, o);
  });
  s.part(P('ceiling', {name: 'Ceiling of the café', material: 'restIvoryBoard', note: 'One cased beam to each frame. They stop at both sides of the girder, as photographed'}), g => ceiling(g, F, at, H));
  s.part(P('ivy', {name: 'Climbing plants', material: 'restIvy', note: 'On the panels and strips where st0216 has it. The growth itself is placed by hand'}), g => ivy(g, W, F));
  s.part(P('lights', {name: 'Bare lamps', material: 'brass', note: 'One in every bay between frames, to starboard and to port by turns'}), g => {
    bays().slice(1, -1).forEach(([a, b], i) => { const x = (a + b) / 2, y = i % 2 ? portMiddle(x) : WHEEL; g.put('restaurant/cafe-globe', ...at(x, y, H - SCREEN - .03)); g.lamp(at(x, y, H - SCREEN - .24), [1, .74, .46], i % 2 ? 3.6 : 4.6, .042); });
  });
  s.part(P('cases', {name: 'Cases along the port wall', material: 'restOak', note: 'Three, of dark oak: caned in front under the three lights, slatted under the arched windows. White in H1733, the earlier state'}), g => { const w = W.find(w => straightOf(w) && w.p[0] > 80); g.at(w.m, () => { for (const [a, b, slats] of CASES) heater(g, w.p[0] - b, w.p[0] - a, slats); }); });
  s.part(P('dresser', {name: 'Dresser on the forward wall', material: 'restOak', note: 'Boarded back with shelves, four drawers with bow handles, open below'}), g => { const w = W.find(w => w.fore), y = v => v - w.p[1]; g.at(w.m, () => dresser(g, y(DRESSER.from), y(DRESSER.to))); });
  const own = {parent: 'restaurant/cafe', status: 'photograph', evidence: H33};
  s.part({...own, id: 'restaurant/cafe-tables', name: 'Café tables', material: 'restOakPale', note: 'Round ones .86 and square ones .75 m, about 2 m apart in two rows; four chairs to a table. Beyond the photographs’ reach the rows go on at the same step'}, g => {
    for (const i of items) {
      const round = i.kind === 'cafeRound';
      if (round || i.kind === 'cafe') { g.put('restaurant/shade', ...at(i.x, i.y), i.angle, {scale: [.80, .80, 1]}); g.put(round ? 'restaurant/cafe-round' : 'restaurant/cafe-square', ...at(i.x, i.y), i.angle, {scale: round ? [.939, .939, .915] : [.862, .862, .915]}); }
      else if (i.kind === 'wickerSide') g.put('restaurant/cafe-cane-side', ...at(i.x, i.y), i.angle + PI / 2); else if (i.kind === 'wickerArm') g.put('restaurant/cafe-cane-arm', ...at(i.x, i.y), i.angle + PI / 2);
    }
  });
  s.part(P('stand', {name: 'Serving table with a tiered stand', material: 'restOakPale', note: 'Free in the gangway, nothing on it'}), g => g.at(place(...at(STAND.x, STAND.y), 0), () => stand(g)));
}

const bays = () => baysOf(61.94, 87.56, beamsIn(61.94, 87.56));
const straightOf = w => Math.abs(w.w.p[1] - LINE) < .01 && Math.abs(w.w.q[1] - LINE) < .01;
// Aft end, forward end, slats or cane. From st0216, on the wall and on the cases' own front:
// .90 long and .16 deep, sure to about .15; of the third only the forward part is seen.
const CASES = [[73.85, 74.75, false], [78.00, 78.90, true], [81.35, 82.25, true]], CASE_TOP = .93;
const WHEEL = -12.14, SCREEN = .062; // y of the starboard wheels; how far the ceiling screens hang under the deck
const portEdge = GIRDER.y + GIRDER.half + .09, portMiddle = x => (portEdge + faceAt(x) - .10) / 2;

function floor(g, F) {
  const {at} = F; g.fill(F.ring, ([x, y]) => at(x, y, .005), {step: .45, uv: ([x, y]) => [y, x]});
  // Pierced plates along the ship's side, on into the recesses.
  const y0 = -13.80, y1 = -13.26, L = .9144; g.mat('restGrating');
  for (let x = 62.0; x < 87.4; x += L) g.quad(at(x, y0, .011), [Math.min(L, 87.55 - x) - .006, 0, 0], [0, y1 - y0, 0], {step: .7});
  g.mat('soot'); for (let x = 62.05, i = 0; x < 87.5; x += .036, i++) for (let y = y0 + (i % 2 ? .05 : .015); y < y1 - .04; y += .07) g.quad(at(x, y, .0125), [.017, 0, 0], [0, .038, 0], {step: 9});
  // Ribbed matting in the gangway (st0215, st0216).
  const {a, b, lo, hi} = RUNNER; g.mat('restGrating'); g.quad(at(a, lo, .012), [b - a, 0, at(b, lo)[2] - at(a, lo)[2]], [0, hi - lo, 0], {step: .7});
  for (let i = 0; i < 44; i++) { const y = mix(lo + .02, hi - .02, i / 43); g.mould([[.009, .012], [.004, .016], [-.004, .016], [-.009, .012]].reverse(), [at(a, y), at(b, y)], {step: 1.5}); }
}

function ceiling(g, F, at, H) {
  // The cases hang as deep as the beams in them ask; the round at their lowest edge comes under that.
  const D = caseIn(ID, H - .02), B = bays(), G = falsely('girder of the café', 'st0213 and st0215 show a deep panelled girder fore and aft the length of the café with no pillar under it. The steel of A has its girders at y 3.14 and no wall or boat stands over this line, so it carries nothing: joiner’s work that hides the joint of the beam cases', GIRDER.y), top = H - .02;
  g.fill(F.ring, ([x, y]) => at(x, y, top), {flip: true, step: .45});
  const h = .058, half = [[-h - .034, 0], [-h - .030, -.014], [-h - .012, -.030], [-h, -.036], [-h, -D + .046], [-h - .007, -D + .040], [-h, -D + .033], [-h + .016, -D + .030], [-h + .016, -D + .016], [-h - .010, -D + .010], [-h - .016, -D - .002], [-h - .010, -D - .014], [-h + .004, -D - .020]], prof = [...half, ...half.map(([u, v]) => [-u, v]).reverse()], under = top - D - .020;
  const cased = (x, y0, y1) => { g.mat('restIvory'); g.mould(prof, [at(x, y0, top), at(x, y1, top)], {step: .7}); };
  const frame = x => { const {name} = nearest(x); return FRAMES.findIndex(f => f.name === name); }, first = frame(68.58); // a beam with a large knee in H1733
  B.slice(1).forEach(([x]) => { cased(x, -13.55, G - GIRDER.half - .02); cased(x, G + GIRDER.half + .02, faceAt(x) - .02);
    // #25: flat knees, large on every third beam and small on the one before it.
    const n = frame(x) - first, k = ((n % 3) + 3) % 3; if (k === 1) return; const [u, v] = k ? [.08, .13] : [.20, .18], y = -13.58;
    const f = [[y, under - v], [y, under + .01], [y + u, under + .01], ...range(0, 1, 6).map(t => [y + u * (1 - t) ** 1.6 + .012 * t, under - v * t ** 1.6])]; g.mat('restIvory');
    for (const e of [-1, 1]) g.fill(f, ([p, q]) => at(x + e * .012, p, q), {flip: e < 0, step: .6}); g.mould([[-.012, 0], [.012, 0]], f.slice(3).map(([p, q]) => at(x, p, q)), {step: 1});
  });
  // #22, #23: the girder. Hollow cornice with two beads, ledge, sunk band with uprights, lip.
  const w = GIRDER.half, z = v => v - top, side = [[-w - .075, 0], [-w - .070, -.018], [-w - .040, -.045], [-w - .012, -.085], [-w + .004, -.120], [-w - .008, -.128], [-w - .008, -.142], [-w + .004, -.150], [-w - .006, -.200], [-w - .006, -.222], [-w + .003, z(2.362)], [-w + .020, z(2.360)], [-w + .020, z(2.262)], [-w + .003, z(2.260)], [-w + .003, z(2.205)], [-w - .012, z(2.195)], [-w - .012, z(2.170)], [-w + .002, z(2.158)], [-w + .002, z(2.150)]];
  const p = at(61.94, G, top), q = at(87.56, G, top); g.mat('restIvory'); g.mould([...side, ...side.map(([u, v]) => [-u, v]).reverse()], [p, q], {step: .7});
  for (let x = 62.0; x < 87.5; x += .127) for (const e of [-1, 1]) { const y0 = G + e * (w - .021), y1 = G + e * (w - .004), f = at(x, 0)[2]; g.box([x - .015, Math.min(y0, y1), f + 2.262], [x + .015, Math.max(y0, y1), f + 2.360], {skip: '-z+z' + (e > 0 ? '-y' : '+y'), step: 9}); }
  const L = 1.8288; for (let x = 66.60 - 3 * L; x < 87.5; x += L) { const a = Math.max(61.96, x), b = Math.min(87.54, x + L); if (b - a > .1) set(g, 'girder-lattice', ...at((a + b) / 2, G, 2.149), 0, [(b - a) / L, 1, 1]); }
  // #26, #27: screens in every bay, clear of the deck, and the wheels.
  B.forEach(([x0, x1]) => {
    if (x1 - x0 < .4) return; const c = (x0 + x1) / 2, Z = (x1 - x0 - .20) / 2, zs = top - SCREEN + .02;
    const screen = (a, b, m) => { if (b - a > .15) set(g, 'bay', ...at(c, (a + b) / 2, zs), PI / 2, [1, 1, 1], (b - a) / 2, Z, m === undefined ? m : m - (a + b) / 2); };
    // At the ship's side the frame ends short of the wall and stubs go on to it (H1733).
    const y0 = -13.34, y1 = G - w - .09, y2 = portEdge, y3 = faceAt(c) - .11, i = B.findIndex(b => b[0] === x0), r = .30;
    const run = (a, b, m, lamp) => { if (x1 - x0 < .8 || b - a < 2 * r + .1) return screen(a, b); screen(a, b, m); g.put('restaurant/cafe-wheel', ...at(c, m, zs)); if (!lamp) g.put('restaurant/cafe-drop', ...at(c, m, zs - .014)); };
    g.mat('restIvory'); for (let k = 0, n = Math.max(1, Math.round(2 * Z / .115)); k < n; k++) { const p = c - Z + (k + .5) * 2 * Z / n, z = at(p, y0, zs)[2]; g.box([p - .008, y0 - .22, z - .013], [p + .008, y0 + .01, z - .002], {step: 9}); }
    run(y0, y1, WHEEL, i % 2 === 1); run(y2, y3, portMiddle(c), i % 2 === 0);
  });
}

// --- walls -------------------------------------------------------------------
const RND = .085;
function pane(g, o, cols, rows, d) { // White rounded frame with a dark line, glass in squares.
  g.mat('restIvory'); reveal(g, o, d); const pts = rounded(o.a, o.lo, o.b, o.hi, RND); frame(g, pts, 0, [[.050, 0], [.050, .020], [.040, .028], [.014, .028], [.003, .018], [0, 0], [0, -d]]); const Y = -d;
  g.box([o.a, Y, o.lo], [o.a + .028, Y + .028, o.hi], {skip: '-y'}); g.box([o.b - .028, Y, o.lo], [o.b, Y + .028, o.hi], {skip: '-y'}); g.box([o.a, Y, o.lo], [o.b, Y + .028, o.lo + .045], {skip: '-y'}); g.box([o.a, Y, o.hi - .035], [o.b, Y + .028, o.hi], {skip: '-y'});
  for (let i = 1; i < cols; i++) { const x = mix(o.a + .028, o.b - .028, i / cols); g.box([x - .009, Y + .003, o.lo + .03], [x + .009, Y + .024, o.hi - .03], {skip: '-y-z+z'}); } for (let j = 1; j < rows; j++) { const z = mix(o.lo + .045, o.hi - .035, j / rows); g.box([o.a + .028, Y + .003, z - .009], [o.b - .028, Y + .023, z + .009], {skip: '-y-x+x'}); }
}
// A round-headed window seen from either face of the port wall: the hole of the plan is
// square, so the corners over the arch are filled here. One bar up, three across (#19).
export function archedLight(g, o, {mat = 'restIvory', depth = .05, wide = .10} = {}) {
  const c = (o.a + o.b) / 2, r = (o.b - o.a) / 2, zc = o.hi - r, Y = -depth, A = range(PI, 0, 18).map(t => [c + r * Math.cos(t), zc + r * Math.sin(t)]);
  g.mat(mat); for (const e of [-1, 1]) { const x = c + e * r, run = A.filter(([u]) => (u - c) * e >= -1e-6), ring = e < 0 ? [[x, o.hi], ...run] : [...run, [x, o.hi]]; g.fill(ring, ([u, v]) => [u, 0, v], {flip: true, step: .5}); }
  const line = [[o.a, o.lo], ...A, [o.b, o.lo]]; g.mould([[0, 0], [0, Y]], line.map(([x, z]) => [x, 0, z]), {up: [0, 1, 0]}); g.quad([o.a, Y, o.lo], [o.b - o.a, 0, 0], [0, depth, 0]);
  frame(g, line, 0, [[wide, 0], [wide, .035], [wide - .012, .046], [wide - .030, .040], [.030, .030], [.012, .034], [0, .022], [0, 0]], {closed: false}); g.box([o.a - wide, 0, o.lo - .06], [o.b + wide, .06, o.lo], {bevel: .008, skip: '-y'});
  frame(g, line, Y, [[0, 0], [0, .016], [-.030, .016], [-.030, 0]], {closed: false}); g.box([o.a, Y, o.lo], [o.b, Y + .016, o.lo + .045], {skip: '-y'}); g.box([c - .010, Y, o.lo + .04], [c + .010, Y + .013, o.hi - .02], {skip: '-y-z+z'});
  for (const z of [1.08, 1.37, 1.67]) g.box([o.a + .02, Y, z - .010], [o.b - .02, Y + .012, z + .010], {skip: '-y-x+x'});
}
// #18: the leaves seen from the café, white, with a trellis of their own round a glass in a
// studded ring; from the other rooms oak with a heavy round moulding.
export function roundLightDoor(g, o, {trellised = false, mat = 'restIvory', leaves = o.b - o.a > 1.1 ? 2 : 1, d = .05} = {}) {
  const Y = -d, T = .022, h = o.hi; g.mat(mat); reveal(g, o, d); const far = farSide(g, (o.a + o.b) / 2, Y); backFrame(g, far, o.a, o.b, h, Y);
  for (let k = 0; k < leaves; k++) {
    const a = mix(o.a, o.b, k / leaves) + .004, b = mix(o.a, o.b, (k + 1) / leaves) - .004, c = (a + b) / 2, R = .18, zc = 1.36, s = (b - a) / 2, y = Y + T;
    const atA = leaves > 1 ? !!k : freeEdge(g, a, b, Y) === a; // the edge with the knob
    const half = (trellised, back) => {
      g.mat(mat); face(g, a, .008, b, zc - s, y); face(g, a, zc + s, b, h - .004, y);
      const T0 = range(0, 2 * PI, 32), sq = t => { const u = Math.cos(t), v = Math.sin(t), q = s / Math.max(Math.abs(u), Math.abs(v)); return [c + q * u, y, zc + q * v]; }; g.loft([T0.map(t => [c + R * Math.cos(t), y, zc + R * Math.sin(t)]), T0.map(sq)]);
      for (const x of [a, b]) g.quad([x, Y, .008], x === a ? [0, 0, h - .012] : [0, T, 0], x === a ? [0, T, 0] : [0, 0, h - .012]);
      g.mat('glass'); plate(g, oval(c, zc, R, R, 28), y - .008); g.mat(mat);
      const L = oval(c, zc, R, R, 32);
      if (trellised) {
        frame(g, L, y, [[.050, 0], [.050, .012], [.042, .018], [.008, .018], [0, .010], [0, -.010]]); g.mat('restGrating'); for (let i = 0; i < 16; i++) { const t = (i + .5) * PI / 8; g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [c + (R + .025) * Math.cos(t), y + .018, zc + (R + .025) * Math.sin(t)], flip: false}, () => g.turn([[.006, 0], [.004, .003], [0, .004]], 6)); }
        g.mat(mat); g.at(place(0, y, 0), () => {
          const u = a + .075, v = b - .075, B = (p, q, w = .022) => bar(g, p, q, w, 0, .011); for (const x of [a + .012, u, v, b - .012]) { if (x === u || x === v) { B([x, .02], [x, zc - .275]); B([x, zc + .275], [x, h - .02]); } else B([x, .02], [x, h - .02]); }
          for (const x of [[a, u], [v, b]]) for (let i = 0; i <= 15; i++) { const z = .10 + i * (h - .20) / 15; if (Math.abs(z - zc) > .20) B([x[0] + .012, z], [x[1], z], .018); } for (const z of [.10, h - .10]) B([u, z], [v, z]); for (const z of [.03, h - .03]) B([a, z], [b, z]);
          for (let i = 1; i < 4; i++) { const x = mix(u, v, i / 4); B([x, .03], [x, .10], .016); B([x, h - .10], [x, h - .03], .016); }
          const ringed = (x0, z0, x1, z1) => { const n = 3, w = (x1 - x0) / n, H0 = (z1 - z0) / Math.max(1, Math.round((z1 - z0) / (w * 1.6))); for (const e of [1, -1]) for (let q = -n; q < (z1 - z0) / H0; q++) { const Z = x => z0 + q * H0 + (e > 0 ? x - x0 : x1 - x) * H0 / w; for (let i = 0; i < n; i++) { const p0 = [x0 + i * w, Z(x0 + i * w)], p1 = [x0 + (i + 1) * w, Z(x0 + (i + 1) * w)], ok = p => p[1] >= z0 - .001 && p[1] <= z1 + .001; if (ok(p0) && ok(p1)) B(p0, p1, .018); } } };
          ringed(u, .10, v, zc - .29); ringed(u, zc + .29, v, h - .10);
          const M = range(0, 2 * PI, 32), c0 = r => M.map(t => [c + r * Math.cos(-t), .011, zc + r * Math.sin(-t)]); g.loft([c0(.285), c0(.262)]); for (let i = 0; i < 16; i++) { const t = i * PI / 8; B([c + .232 * Math.cos(t), zc + .232 * Math.sin(t)], [c + .268 * Math.cos(t), zc + .268 * Math.sin(t)], .016); }
        });
      } else { frame(g, L, y, [[.075, 0], [.075, .012], [.060, .030], [.040, .034], [.022, .024], [.008, .022], [0, .010], [0, -.010]]); for (const [z0, z1] of [[.16, zc - s - .05], [zc + s + .04, h - .10]]) if (z1 - z0 > .06) frame(g, rect(a + .08, z0, b - .08, z1), y, SMALL); }
      const x = atA !== back ? a + .05 : b - .05; g.mat('brass'); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x, y, .91], flip: false}, () => g.turn([[.020, 0], [.018, .004], [.008, .008], [.008, .030], [.022, .040], [.026, .052], [.020, .064], [0, .068]], 12));
    };
    // The other side of a door that leads out of the café to no maker's room: the plain form of the same leaf.
    g.leaf([a, Y], [b, Y], leaves > 1 ? 'ab'[k] : '', () => { half(trellised, false); if (far) turned(g, a, b, Y, () => half(false, true)); });
  }
}

function wall(g, w, H) {
  const l = w.l; g.mat('restIvoryBoard');
  if (w.shell) return shell(g, w, H);
  sheet(g, l, H - .02, w.ops);
  const doors = w.ops.filter(o => o.type === 'door'), lights = w.ops.filter(o => o.type === 'window'), squares = lights.filter(o => o.hi < 1.99);
  // #15: the iron cover along the foot, on the port wall only.
  if (w.bow || straightOf(w)) for (const [a, b] of free(l, [...doors, ...CASES.filter(() => straightOf(w)).map(([p, q]) => ({a: w.p[0] - q, b: w.p[0] - p, lo: 0, hi: 1}))], 0, .10)) { const n = Math.max(1, Math.round((b - a) / .6)); for (let i = 0; i < n; i++) g.put('restaurant/cafe-foot', a + (i + .5) * (b - a) / n, 0, .004, 0, {scale: [(b - a) / n / .6, 1, 1]}); }
  g.mat('restIvory');
  for (const o of doors) {
    g.mat('restIvory'); frame(g, [[o.a, 0], [o.a, o.hi], [o.b, o.hi], [o.b, 0]], 0, [[.085, 0], [.085, .026], [.070, .034], [.020, .028], [0, .018], [0, 0]], {closed: false}); g.box([o.a - .10, 0, o.hi + .07], [o.b + .10, .045, 2.105], {bevel: .005, skip: '-y'});
    roundLightDoor(g, o, {trellised: w.after || o.b > w.l * .5});
  }
  g.mat('restIvory');
  for (const o of lights) if (squares.includes(o)) pane(g, o, o.b - o.a > .45 ? 3 : 1, 3, .048); else archedLight(g, o);
  // #13: rail, slotted plate and rail under each square light, blocks with drops between.
  if (!squares.length) return;
  const groups = w.bow ? [[.0, l]] : [[squares[0].a - .11, squares.at(-1).b + .11]];
  for (const [a, b] of groups) { strip(g, a, b, .885, RAIL); strip(g, a, b, .69, [[0, -.014], [.022, -.008], [.022, .008], [0, .014]]); }
  for (const o of squares) { const c = (o.a + o.b) / 2, k = o.b - o.a > .45 ? 1.45 : .84; g.put('restaurant/cafe-louvre', c, 0, .715, 0, {scale: [k, 1, 1]}); for (const e of [-1, 1]) { const x = c + e * (.22 * k + .05); g.box([x - .035, 0, .705], [x + .035, .026, .855], {bevel: .004, skip: '-y'}); for (let i = -1; i <= 1; i++) g.box([x + i * .018 - .005, .026, .72], [x + i * .018 + .005, .032, .775], {skip: '-y'}); } }
}
// #2 to #6: piers .34 broad, and between them recesses from the grating to the head, the
// window far back in each. The hole in the back is the ship's own opening (side.mjs) and
// its height is whatever that says (board #2763).
export const recessesOf = l => ops => { const R = ops.map(o => ({c: (o.a + o.b) / 2, o})), step = R.at(-1).c - R.at(-2).c; return [...R, {c: R.at(-1).c + step, o: null}].filter(r => r.c + RECESS.w / 2 < l); };
function shell(g, w, H) {
  const l = w.l, R = recessesOf(l)(w.ops), {head, deep: D} = RECESS;
  sheet(g, l, H - .02, R.map(r => ({a: r.c - RECESS.w / 2, b: r.c + RECESS.w / 2, lo: 0, hi: head})));
  for (const {c, o} of R) {
    const a = c - RECESS.w / 2, b = c + RECESS.w / 2, sill = o ? Math.min(RECESS.sill, o.lo - .04) : RECESS.sill, hi = o ? Math.min(o.hi, head) : 0;
    g.mat('restIvory'); g.quad([a, -D, 0], [0, D, 0], [0, 0, head]); g.quad([b, -D, 0], [0, 0, head], [0, D, 0]); g.quad([a, -D, head], [0, D, 0], [b - a, 0, 0]);
    for (let i = 0; i < 8; i++) { const x = mix(a + .06, b - .06, i / 7); g.box([x - .014, -D + .02, head - .012], [x + .014, -.02, head], {skip: '+z', step: 9}); }
    for (const [x, n] of [[a, 1], [b, -1]]) g.at({X: [0, -n, 0], Y: [n, 0, 0], Z: [0, 0, 1], o: [x, -D / 2, .02], flip: false}, () => set(g, 'ladder', 0, 0, 0));
    g.mat('restIvoryBoard'); g.at(place(a, -D, 0), () => sheet(g, b - a, head, o ? [{a: o.a - a, b: o.b - a, lo: o.lo, hi}] : []));
    g.mat('restIvory'); g.tube([[a, -D + .045, sill - .038], [b, -D + .045, sill - .038]], .038, 12); g.box([a, -D, sill - .27], [b, -D + .028, sill - .060], {bevel: .006, skip: '-y'}); g.box([a, -D, 0], [b, -D + .020, .14], {bevel: .005, skip: '-y'});
    // Clear of the board by a few millimetres: beyond it is daylight, which bars on its face catch.
    set(g, 'apron', c, -D + .007, .16, 0, [b - a - .02, 1, (sill - .27 - .17) / .55]);
    if (!o) { frame(g, rect(a + .10, sill + .06, b - .10, head - .08), -D, SMALL); continue; }
    const q = {a: o.a, b: o.b, lo: o.lo, hi}; g.at(place(0, -D, 0), () => { reveal(g, q, .035); frame(g, rect(q.a, q.lo, q.b, q.hi), 0, [[.045, 0], [.045, .020], [0, .020], [0, -.02]]); g.mat('glass'); g.quad([q.a, -.018, q.lo], [q.b - q.a, 0, 0], [0, 0, q.hi - q.lo]); });
    set(g, 'rack', o.b + .085, -D + .005, sill + .02, 0, [1, 1, hi - sill - .04]);
    g.mat('china'); g.at(place(b - .06, -D + .075, sill - .012), () => g.turn([[.010, 0], [.010, .010], [.022, .018], [.026, .034], [.018, .050], [0, .056]], 12)); // cafe-service#11
  }
}

// --- trellis -----------------------------------------------------------------
const TALL = (HEAD - FOOT) / 1.86;
const lattice = (g, a, b) => { if (b - a > .06) set(g, 'lattice', (a + b) / 2, 0, FOOT, 0, [(b - a) / .25, 1, TALL]); };
// The bow's arched panels have no rings in their spandrels; those of the other walls have.
const arched = (g, a, b, ring = '-ringed') => set(g, 'arch' + ring, (a + b) / 2, 0, FOOT, 0, [(b - a) / .76, 1, TALL]);
// A stretch of wall: lattice alone where it is narrow, else lattice and arched panels by turns.
function dress(g, a, b, n = Math.max(0, Math.round((b - a - .25) / .98)), W = .76) {
  if (!n || b - a < .62) return lattice(g, a, b);
  const w = Math.min(W, (b - a - .16 * (n + 1)) / n), N = (b - a - w * n) / (n + 1); let x = a; for (let i = 0; i < n; i++) { lattice(g, x + .01, x + N - .01); x += N; arched(g, x, x + w); x += w; } lattice(g, x + .01, x + N - .01);
}
function trellis(g, w) {
  const l = w.l;
  if (w.shell) { let x = 0; for (const r of [...recessesOf(l)(w.ops), {c: l + RECESS.w / 2}]) { const b = Math.min(l, r.c - RECESS.w / 2); if (b - x > .5) dress(g, x + .03, b - .03); else if (b - x > .1) set(g, 'pier', (x + b) / 2, 0, FOOT, 0, [(b - x - .06) / .28, 1, TALL]); x = r.c + RECESS.w / 2; } return; }
  if (w.fore) return dress(g, .10, l - .10, 5, .78); // #33: five, their middles .98 apart
  if (w.bow) {
    const o = w.ops[0]; if (o) { const c = (o.a + o.b) / 2; set(g, o.b - o.a > .45 ? 'dado-wheel' : 'dado', c, 0, FOOT, 0, [(l - .01) / (o.b - o.a > .45 ? .78 : .52), 1, 1]); return; }
    if (l > .74) arched(g, .01, l - .01, ''); else if (l > .6) dress(g, .0, l, 0); else lattice(g, .01, l - .01); return;
  }
  // Straight walls: what is left between doors, the arched windows and the groups of three lights.
  const keep = [], sq = w.ops.filter(o => o.type === 'window' && o.hi < 1.99);
  for (const o of w.ops) if (o.type === 'door') keep.push([o.a - .10, o.b + .10]); else if (!sq.includes(o)) keep.push([o.a - .11, o.b + .11]);
  if (sq.length) { const a = sq[0].a - .10, b = sq.at(-1).b + .10; keep.push([a, b]); for (const o of sq) { const wide = o.b - o.a > .45; set(g, wide ? 'dado-wheel' : 'dado', (o.a + o.b) / 2, 0, FOOT, 0, [wide ? .80 : .92, 1, 1]); } }
  let x = .02; for (const [a, b] of [...keep.sort((p, q) => p[0] - q[0]), [l - .02, l]]) { if (a - x > .06) dress(g, x, a, keep.length > 5 && a - x > .7 && a - x < 1 ? 0 : undefined, .60); x = Math.max(x, b); }
}

// --- things ------------------------------------------------------------------
function heater(g, a, b, slats) { // #16, #17; cafe-service#4, #5
  const d = .16, h = CASE_TOP; g.mat('restOak');
  g.box([a, 0, 0], [b, d - .02, .08], {bevel: .004, skip: '-y'}); for (const x of [a, b - .06, mix(a, b, .5) - .03]) g.box([x, 0, .08], [x + .06, d, h - .07], {bevel: .004, skip: '-y-z+z'});
  g.box([a + .06, d - .03, h - .13], [b - .06, d - .006, h - .07], {skip: '-y'}); g.box([a + .06, d - .03, .08], [b - .06, d - .006, .13], {skip: '-y'});
  g.mould([[0, 0], [.018, .004], [.026, .020], [.020, .034], [.034, .044], [.034, .062], [.028, .070], [0, .070]], [[b, 0, h - .07], [b, d, h - .07], [a, d, h - .07], [a, 0, h - .07]]); g.quad([a, 0, h], [b - a, 0, 0], [0, d, 0]);
  for (const [x, n] of [[a, -1], [b, 1]]) { if (n > 0) g.quad([x - .001, 0, .08], [0, d, 0], [0, 0, h - .15]); else g.quad([x + .001, 0, .08], [0, 0, h - .15], [0, d, 0]); }
  g.mat('dark'); face(g, a + .06, .13, b - .06, h - .13, d - .05); g.mat('restOak');
  for (const [p, q] of [[a + .06, mix(a, b, .5) - .03], [mix(a, b, .5) + .03, b - .06]]) { if (slats) louvred(g, p, q, .13, h - .13, d - .022); else { caned(g, p + .02, q - .02, .15, h - .15, d - .032); frame(g, rect(p, .13, q, h - .13), d - .03, SMALL); } }
}
const bow = (g, x, y, z, w = .05) => g.tube([[-1, 0], [-.92, .7], [-.5, 1], [.5, 1], [.92, .7], [1, 0]].map(([u, v]) => [x + u * w, y + v * .024, z - Math.sqrt(1 - u * u * .98) * .022]), .0045, 6);
function dresser(g, a, b) { // #34: top 1.70, drawers .55 to .77, four shelves over them
  const d = DRESSER.deep, D = .26, top = DRESSER.top; g.mat('restOak');
  for (const x of [a + .03, b - .03]) { g.box([x - .03, D - .10, 0], [x + .03, d, .55], {bevel: .004, skip: '+z'}); g.box([x - .03, 0, 0], [x + .03, .06, .55], {bevel: .004, skip: '-y+z'}); g.box([x - .015, 0, .81], [x + .015, D, top - .04], {bevel: .003, skip: '-y-z'}); }
  g.box([a, 0, .16], [b, d - .02, .19], {bevel: .004, skip: '-y'}); g.box([a, 0, .55], [b, d - .01, .78], {bevel: .004, skip: '-y'}); g.box([a - .02, 0, .78], [b + .02, d + .02, .81], {bevel: .008, skip: '-y'}); g.box([a - .02, 0, top - .04], [b + .02, D + .02, top], {bevel: .008, skip: '-y'}); face(g, a, .81, b, top - .04, .034); // before the trellis, whose bars stand out .026
  for (let i = 1; i <= 4; i++) { const z = mix(.81, top - .04, i / 5); g.box([a + .015, .02, z - .010], [b - .015, D - .02, z + .010], {bevel: .003, skip: '-y-x+x'}); }
  for (let i = 0; i < 4; i++) { const p = mix(a + .04, b - .04, i / 4) + .012, q = mix(a + .04, b - .04, (i + 1) / 4) - .012; g.mat('restOak'); frame(g, rect(p, .575, q, .755), d - .01, SMALL); g.mat('brass'); bow(g, (p + q) / 2, d - .008, .68); }
}
function stand(g) { // #35, cafe-service#25: three tops, square legs, a low shelf; x fore and aft
  const E = (a, b, z, t) => { const R = k => oval(0, 0, a * k, b * k, 40).map(([x, y]) => [x, y]).reverse(), row = (k, u) => R(k).map(([x, y]) => [x, y, z + u]); g.loft([row(.001, 0), row(.97, 0), row(1, t * .2), row(1, t * .8), row(.985, t), row(.001, t)], {closeU: true, creaseRow: [1, 4]}); };
  const a = STAND.long / 2, b = STAND.broad / 2; g.mat('restOakPale'); E(a, b, .84, .030);
  const rim = (k, z) => oval(0, 0, a * k, b * k, 40).reverse().map(([x, y]) => [x, y, z]); g.loft([rim(.93, .69), rim(.93, .84)], {closeU: true}); E(a * .93, b * .93, .685, .008); E(a * .80, b * .80, .20, .022);
  for (const x of [-1, 1]) for (const y of [-1, 1]) g.box([x * a * .62 - .024, y * b * .62 - .024, 0], [x * a * .62 + .024, y * b * .62 + .024, .69], {bevel: .004, skip: '+z'});
  for (const e of [-1, 1]) for (const x of [-.22, .22]) { const y = e * b * .93 * Math.sqrt(1 - (x / a / .93) ** 2); g.at(place(x, y, 0, e > 0 ? -x * .9 : PI + x * .9), () => { g.mat('restOakPale'); frame(g, rect(-.13, .715, .13, .815), .004, SMALL); g.mat('brass'); bow(g, 0, .010, .775); }); }
  g.mat('restOakPale'); E(.335, .25, 1.10, .024); E(.20, .17, 1.345, .022);
  for (const x of [-1, 1]) for (const y of [-1, 1]) { for (const u of [.22, .285]) g.at(place(x * u, y * .13, .87), () => g.turn([[.016, 0], [.016, .02], [.009, .035], [.015, .09], [.009, .15], [.015, .20], [.015, .23]], 10)); g.tube([[x * .24, y * .12, 1.12], [x * .17, y * .11, 1.18], [x * .13, y * .10, 1.27], [x * .15, y * .10, 1.35]], .009, 6); }
}
function ivy(g, W, F) {
  // It stops under the rings, grows from the head of a case where one stands before the wall, and keeps to its own side of a corner.
  const TOP = RINGS - .11, put = (x, y, z, a, k, h) => { h = Math.min(h, (TOP - z) / IVY); if (h > .2) besideWalls(g, g.put('restaurant/ivy', x, y, z, a, {scale: [k, 1, h]}), F.ring, {climbs: true}); };
  const r = seeded(21), clump = (x, z0, z1, k = 1, y = .035, over = 0) => { for (let z = z0; z < z1; z += .42) { const u = x + (r() - .5) * .06, a = (r() - .5) * .25, q = k * (.8 + r() * .3), foot = Math.max(z, over); if (foot < z + .42) put(u, y, foot, a, q, .85 - (foot - z)); } };
  const w = W.find(w => straightOf(w) && w.p[0] > 80), X = x => w.p[0] - x, caseBy = x => CASES.some(([a, b]) => x > a - .28 && x < b + .28) ? CASE_TOP + .08 : 0;
  g.at(w.m, () => {
    clump(X(72.60), .2, 1.95, 1.1); clump(X(72.42), .5, 1.6, .8); clump(X(75.46), .2, 1.9, .55); // the arched panel forward of the bow, the strip by the door (cafe#42, cafe-service#10)
    ARCHES.x.forEach((x, i) => { const b = ARCHES.x[i + 1] ?? x + 1.6, m = (x + b) / 2; clump(X(m - .16), .3, 1.5 + r() * .5, .8, .035, caseBy(m - .16)); clump(X(m + .18), .4, 1.3 + r() * .5, .7, .035, caseBy(m + .18)); });
  });
  const f = W.find(w => w.fore), d = [DRESSER.from, DRESSER.to].map(v => v - f.p[1]); g.at(f.m, () => { for (const u of [.12, 1.05, 2.02, 3.38, 3.98, 4.75]) if (u < f.l && (u < d[0] - .1 || u > d[1] + .1)) clump(u > d[1] ? Math.max(u, d[1] + .30) : u, .3, 1.75 + r() * .3, .75); for (let u = 1.9; u < 3.5; u += .4) put(u, .05, DRESSER.top + .06, 0, .9, .45); }); // stems that meet over the dresser
  const s = W.find(w => w.shell); g.at(s.m, () => { recessesOf(s.l)(s.ops).slice(-10).forEach(({c}, i) => { if (i % 5 !== 3) clump(c + RECESS.w / 2 - .02, .9 + r() * .4, 1.9, .35, .01); }); });
  void BOW; void TRIOS; void TRIO;
}
