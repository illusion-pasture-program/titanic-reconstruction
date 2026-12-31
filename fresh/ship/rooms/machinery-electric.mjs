// The electric engine room abaft the turbine: four 400-kilowatt sets, with
// all three shafts running through between them.
//
// Places from the aligned plans; forms from The Shipbuilder 1911, Figs. 122
// to 124 (plan and sections of the room and of a set), and from two
// photographs of Olympic's in The Electrician of 28 July 1911. The sets are
// drawn in machinery-allen.mjs.
import {place, mix} from '../core.mjs';
import {plan, deckZ} from '../plan.mjs';
import {sheet} from '../sheets.mjs';
import {PI, FIG, PLATE, aim, alongX, drum, bar, pipe, flange, valve, limb, stiffeners, stairs, lamp, deckhead} from './machinery-kit.mjs';
import {shafting} from './machinery-turbine.mjs';
import {steps} from './machinery-floors.mjs';
import {blank, gland, rodHanger, saddle, tee} from './machinery-joints.mjs';
import {lineOf, named} from '../networks.mjs';
import {BRINE, elBrine} from './machinery-aux.mjs';
import {seat, AXLE, CABLES, DIALS, STEAM} from './machinery-allen.mjs';
import {gaugeOn} from './machinery-gauges.mjs';

const D = plan.machinery.drive, A = 44.806, B = 65.017, FL = 1.63, ZT = 6.28, EV = `${FIG('122-124')}; ${PLATE('VIII')}`, PHOTO = 'The Electrician, 28 July 1911, pp. 615 and 617';
const FOOT = 2.241;                                    // foot of the bed, Fig. 122
export const EXHAUST = FOOT + AXLE + 2.35;             // middle of the exhaust pipes, Fig. 122
const WELL = [55.793, -4.36, 61.136, 4.36];            // cut in the orlop, to the space before the switchboard

// Each set in its place, and its fittings in the axes of the ship. The doors
// and the gallery are on the side of the middle line.
export const SETS = D.sets.map(t => {
  const turn = t.aft ? 0 : PI, k = t.aft ? 1 : -1, inn = -Math.sign(t.y), at = ([x, y, z]) => [t.x + k * x, t.y + k * y, FOOT + AXLE + z];
  return {n: t.number, x: t.x, y: t.y, turn, k, inn, front: inn * k, at, cables: at(CABLES), steam: at(STEAM)};
});

// The gallery on each side, y counted from the axis of the sets inward: strips
// beside the cylinders, set back between the sets where the stair comes up.
export const GALLERY = {z: 4.30, rail: .89, near: .43, far: .94, out: -.40, in: .22, aft: 50.35, turn: 53.80, hole: 54.26, head: 55.57, past: 55.93, nose: 59.42, side: -.06, end: 60.12, stair: {y: .555, w: .59, foot: 54.28}, up: {y: .26, w: .52, to: 61.0}};
// `up`: the ladder to the switchboard goes up before the fore end of the cylinders, 2.52 m from the
// middle line in plan and section of Fig. 122 (.26 inward of the axis; it stood at .66), so that one
// comes up beside the control pillars and not behind them (note 126). `nose`, `side`: the plate it stands on.
export const axis = q => { const l = SETS.filter(s => Math.sign(s.y) === q); return l.reduce((a, s) => a + s.y, 0) / l.length; };

// Plummer block, foot at z = 0, the shaft's middle at z = H, along x.
export function plummer(s, name, H, r, evidence) {
  s.kind(name, {material: 'machBed', evidence, status: 'sister', ship: 'Olympic', note: 'Place and height measured. Breadths in proportion to the shaft after J. W. M. Sothern, "Verbal" Notes and Sketches, drawing 34a, tunnel bearing block; the stool under it inferred', label: 'Shaft bearing'}, g => {
    // Sothern's block for a shaft of 14 in: 18 in over the keep, 24 over its ears, 30 over the foot. The foot
    // was .11 broader to each side than that, and left a man .33 beside it in the shaft tunnel (note 133).
    const R = r * 9 / 7, w = r * 12 / 7, B = r * 15 / 7; g.step = .5;
    g.box([-.46, -B, 0], [.46, B, .09], {bevel: .012}); g.mat('machCast');
    // Two cheeks and a web between them, open at the sides.
    for (const y of [-1, 1]) limb(g, [[.09, .32, .08, B - .10], [H * .5, .25, .07, mix(B, w, .6) - .08], [H - r * 1.35, .26, .08, w - .09]].map(([z, a, b, c]) => ({c: [0, y * c, z], a, b, e: .02})));
    g.box([-.045, -w + .1, .09], [.045, w - .1, H - r * 1.3], {step: .5}); g.box([-.24, -w + .1, H * .52], [.24, w - .1, H * .52 + .05], {step: .5});
    limb(g, [[H - r * 1.4, .30, w * .93], [H - r * 1.1, .34, w], [H, .34, w]].map(([z, a, b]) => ({c: [0, 0, z], a, b, e: .025}))); g.quad([-.29, -w * .9, H - r * 1.4], [.58, 0, 0], [0, w * 1.8, 0], {back: true}); g.mat('machBed');
    for (const y of [-1, 1]) for (const x of [-.40, .40]) g.at(place(x, y * (B - .06), .09), () => drum(g, .035, 0, .06, 6));
    g.mat('machCast'); g.at(alongX(0, 0, H), () => g.turn([[r + .01, -.33], [R - .02, -.33], [R, -.30], [R, .30], [R - .02, .33], [r + .01, .33]], 28));
    for (const y of [-1, 1]) { g.box([-.30, y * (w - .16), H], [.30, y * w, H + .13], {bevel: .012}); g.mat('machSteel'); for (const x of [-.17, .17]) g.at(place(x, y * (w - .08), H + .13), () => { drum(g, .042, 0, .07, 6); drum(g, .024, .07, .13, 8); }); g.mat('machCast'); }
    g.mat('brass'); g.box([-.13, -.09, H + R - .01], [.13, .09, H + R + .10], {bevel: .012});
  });
}

const ball = (g, x, y, z) => g.at(place(x, y, z), () => g.turn([[0, -.026], [.018, -.018], [.026, 0], [.018, .018], [0, .026]], 8));
// Rail of two bars on stanchions along corners of the gallery.
function rail(g, pts, z, h = GALLERY.rail) {
  // Each length of bar runs from ball to ball. As one bent tube it cut every corner and passed the
  // ball there by up to .07 (owner's note 123).
  g.mat('machSteel'); for (const u of [h * .5, h]) for (let i = 1; i < pts.length; i++) bar(g, [...pts[i - 1], z + u], [...pts[i], z + u], .013, 9);
  const post = ([x, y]) => { bar(g, [x, y, z - .05], [x, y, z + h], .013, 7); ball(g, x, y, z + h * .5); ball(g, x, y, z + h); };
  post(pts[0]); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.05)); for (let k = 1; k <= n; k++) post([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); }
}
function gallery(g, q) {
  const G = GALLERY, Z = G.z, m = axis(q), Y = v => m - q * v, E = .012, r = G.rail; g.step = .5;
  // Whole plates of up to 1.8 m, with a joint of 3 mm between two and nowhere else (note 125). Under each joint,
  // those at the corners of the gallery too, lies a flat bar that both plates are screwed to: one saw the plates of
  // the floor 2.7 m below through all of them but the one the owner first pointed at.
  // Of two strips that meet the narrower one (`meets`) has the bar, so that it stands out nowhere.
  const deck = (x0, x1, a, b, meets = false) => { { const n = Math.ceil((x1 - x0) / 1.8); g.mat('machPlate'); for (let k = meets ? 0 : 1; k <= (meets ? n : n - 1); k++) { const x = mix(x0, x1, k / n); g.box([Math.max(G.aft + .002, x - .03), Math.min(Y(a), Y(b)) + .002, Z - .0205], [x + .03, Math.max(Y(a), Y(b)) - .002, Z - .0122], {step: .45}); } } g.mat('machCheck'); const n = Math.ceil((x1 - x0) / 1.8); for (let k = 0; k < n; k++) g.box([mix(x0, x1, k / n) + .0015, Y(a), Z - .012], [mix(x0, x1, (k + 1) / n) - .0015, Y(b), Z], {step: .45}); };
  deck(G.aft, G.turn, G.near, G.far, true); deck(G.turn, G.hole, G.out, G.far); deck(G.hole, G.head, G.out, G.in, true); deck(G.head, G.past, G.out, G.far); deck(G.past, G.nose, G.near, G.far, true); deck(G.nose, G.end, G.side, G.far);
  // Angle bar under the edges.
  g.mat('machPlate'); const edge = (x0, a, x1, b) => g.box([x0 - (x0 === x1 ? E / 2 : 0), Math.min(Y(a), Y(b)) - (a === b ? E / 2 : 0), Z - .075], [x1 + (x0 === x1 ? E / 2 : 0), Math.max(Y(a), Y(b)) + (a === b ? E / 2 : 0), Z - .012], {step: .8}), i = .008;
  edge(G.aft, G.far - i, G.hole, G.far - i); edge(G.head, G.far - i, G.end, G.far - i); edge(G.aft, G.near + i, G.turn, G.near + i); edge(G.past, G.near + i, G.nose, G.near + i); edge(G.nose, G.side + i, G.end, G.side + i); edge(G.turn, G.out + i, G.past, G.out + i); edge(G.hole, G.in - i, G.head, G.in - i);
  for (const [x, a, b] of [[G.aft + i, G.near, G.far], [G.end - i, G.side, G.far], [G.nose + i, G.side, G.near], [G.turn + i, G.out, G.near], [G.past - i, G.out, G.near], [G.hole - i, G.in, G.far], [G.head + i, G.in, G.far]]) edge(x, a, x, b);
  // Brackets on the crankcase between its doors; posts from the floor between
  // the sets; one from the bed under the end beyond the engine.
  for (const s of SETS.filter(s => Math.sign(s.y) === q)) for (const u of [-.115, .735, 1.735, 2.70]) { const x = s.x + s.k * u, y0 = s.y - q * .345; const w = Math.abs(Y(G.far - .02) - y0), up = v => [x, y0 - q * v[0], Z - .014 + v[1]], ring = [[0, -.31], [.05, -.31], [w, -.075], [w, 0], [0, 0]], hole = [[.07, -.235], [w * .62, -.115], [w * .60, -.055], [.07, -.055]]; g.mat('machCast');
    for (const e of [-.007, .007]) sheet(g, ring, {holes: [hole], lift: v => { const c = up(v); return [c[0] + e, c[1], c[2]]; }, normal: () => [Math.sign(e), 0, 0], flip: q * e > 0, step: .4, uv: v => v});
    for (const [l, back] of [[ring, q > 0], [hole, q < 0]]) g.loft([-.007, .007].map(e => l.map(v => { const c = up(v); return [c[0] + e, c[1], c[2]]; })), {closeU: true, flip: !back, creaseCol: l.map((_, i) => i)}); g.box([x - .035, y0, Z - .33], [x + .035, s.y - q * .388, Z - .09], {}); }
  for (const x of [G.turn + .10, G.past - .10]) for (const v of [G.out + .04]) { g.mat('machPlate'); bar(g, [x, Y(v), FL], [x, Y(v), Z - .06], .03, 10); g.at(place(x, Y(v), FL), () => drum(g, .075, 0, .015, 14)); }
  { const x = G.end - .12, v = G.far - .06; bar(g, [x, Y(v), FOOT + AXLE - .357], [x, Y(v), Z - .06], .022, 8); g.at(place(x, Y(v), FOOT + AXLE - .357), () => drum(g, .055, 0, .012, 12)); }
  const p = (x, v) => [x, Y(v)], e = .025;
  rail(g, [p(G.aft + e, G.near + .03), p(G.aft + e, G.far - e), p(G.hole - e, G.far - e), p(G.hole - e, G.in - e), p(G.head - e, G.in - e)], Z, r);
  rail(g, [p(G.head + e, G.far - e), p(G.end - e, G.far - e), p(G.end - e, G.up.y + G.up.w / 2 + .10)], Z, r); rail(g, [p(G.nose + e, G.side + e), p(G.end - e, G.side + e)], Z, r); rail(g, [p(G.turn + e, G.out + e + .30), p(G.turn + e, G.out + e), p(G.past - e, G.out + e), p(G.past - e, G.out + e + .30)], Z, r);
  // Steep stair to the plates and ladder up through the well to the switchboard.
  const flight = (x, end, z, head, v, w, up) => { const n = Math.round((head - z) / .235), dir = Math.sign(end - x), treads = Array.from({length: n - 1}, (_, k) => { const t = (k + 1) / n, c = mix(x, end, t); return {a: c - .085 * dir, b: c + .065 * dir, lo: Y(v) - w / 2, hi: Y(v) + w / 2, z: mix(z, head, t)}; }); stairs(g, {x, end, z, head, y: Y(v), w, treads});
    // Hand rails: a ball at every joint, as on the rail of the gallery, and each stanchion on a palm
    // with two bolts on the string (note 123: rail and stanchion only touched, both cut off square).
    // At the head of the stair the rail runs on to the post of the gallery and ends in its ball.
    for (const s of [-1, 1]) {
      const y = Y(v) + s * (w / 2 + .03), web = Y(v) + s * w / 2, h = .80, T = t => [mix(x, end, t), y, mix(z, head, t)], R = t => { const c = T(t); return [c[0] - dir * .22, y, c[2] + h]; }, stops = [.10, .52, up ? .97 : .90];
      g.mat('machSteel'); for (const t of stops) { const c = T(t), r = R(t); bar(g, c, r, .012, 8); g.at(aim(r, [0, 1, 0]), () => g.turn([[0, -.026], [.018, -.018], [.026, 0], [.018, .018], [0, .026]], 10)); g.mat('machPlate'); const d = [r[0] - c[0], 0, r[2] - c[2]], l = Math.hypot(d[0], d[2]), Z = d.map(k => k / l); g.at({X: [Z[2], 0, -Z[0]], Y: [0, 1, 0], Z, o: [c[0], 0, c[2]], flip: false}, () => { g.box([-.024, Math.min(web, y - s * .008), -.055], [.024, Math.max(web, y - s * .008), .055], {bevel: .003}); for (const k of [-.036, .036]) g.at(aim([0, y - s * .008, k], [0, s, 0]), () => g.turn([[.010, 0], [.010, .010], [0, .011]], 6)); }); g.mat('machSteel'); }
      bar(g, R(stops[0]), R(stops[1]), .013, 9); bar(g, R(stops[1]), R(stops[2]), .013, 9);
      if (!up) { const inn = Math.abs(y - Y(G.in - e)) < Math.abs(y - Y(G.far - e)); bar(g, R(stops[2]), [inn ? G.head - e : G.head + e, inn ? Y(G.in - e) : Y(G.far - e), Z + r], .013, 9); }
    } };
  const top = deckZ('orlop', 61.2), side = q > 0 ? 'port' : 'starboard';
  flight(G.stair.foot, G.head, FL, Z, G.stair.y, G.stair.w - .06, false); flight(G.end - .02, G.up.to, Z, top, G.up.y, G.up.w - .06, true);
  g.ladder({id: `el-gallery-${side}`, foot: [G.stair.foot, Y(G.stair.y), FL], head: [G.head, Y(G.stair.y), Z], wide: G.stair.w - .1, side: [-1, 0], land: [G.head + .2, Y(G.stair.y), Z]});
  g.ladder({id: `el-switchboard-${side}`, foot: [G.end - .02, Y(G.up.y), Z], head: [G.up.to, Y(G.up.y), top], wide: G.up.w - .1, side: [-1, 0], land: [G.up.to + .3,Y(G.up.y), top]});
}

export function electricRoom(s) {
  plummer(s, 'machinery/bearing-wing', 3.72 - FL, .343, PLATE('VIII')); plummer(s, 'machinery/bearing-centre', 4.27 - FL, .26, PLATE('VIII'));
  s.kind('machinery/allen-seat', {material: 'machPlate', evidence: FIG(122), status: 'sister', ship: 'Olympic', label: 'Seat of a generating set', note: 'Height and holes of the long side measured; ends inferred'}, g => seat(g, FOOT - FL));
  s.part({id: 'machinery-el', name: 'Electric engine room', parent: 'machinery', material: 'machPlate', evidence: EV, status: 'sister', ship: 'Olympic'});
  const part = (key, name, material, evidence, status, note, draw, ship, net) => s.part({id: `machinery-el-${key}`, name, parent: 'machinery-el', material, evidence, status, note, ...(net ? {net} : {}),...(status === 'sister' ? {ship: ship ?? 'Olympic'} : {})}, draw);
  part('room', 'Walls and floor of the electric engine room', 'machWhite', EV, 'sister', 'Tank plates at the sides measured; stiffeners inferred', g => {
    g.mat('machCheck'); g.quad([A + .05, -6.0, FL], [B - A - .1, 0, 0], [0, 12.0, 0], {step: .45});
    // Up to the door at M, whose sill lies with the plates of the turbine room.
    { const m = plan.machinery.doors.find(w => w.ref === 'M'), up = m.base - FL; steps(g, [[B - .34, B - .03, FL + up * 2 / 3], [B - .66, B - .35, FL + up / 3]], m.y - .56, m.y + .56, FL); }
    g.mat('machWhite'); for (const q of [-1, 1]) { g.quad([A + .05, q * 6.0, FL], [B - A - .1, 0, 0], [0, 0, ZT - FL], {step: .5, back: q < 0}); stiffeners(g, 'y', q * 6.0, -q, A + .05, B - .05, FL, ZT, {every: .85}); g.mat('machPlate'); for (const x of [51.27, 58.46]) g.quad([x - .06, q * 5.985, FL], [.12, 0, 0], [0, 0, ZT - FL], {step: .8, back: q < 0}); g.mat('machWhite'); }
    deckhead(g, A + .05, B - .05, -6.0, 6.0, ZT, [WELL]);
    // Angle bar that closes the well to the bulkhead over its after edge.
    for (const back of [false, true]) g.quad([WELL[0], WELL[1], 6.375], [.055, 0, 0], [0, WELL[3] - WELL[1], 0], {step: .8, back});
  });
  part('shafts', 'Shafting in the electric engine room', 'machSteel', PLATE('VII, VIII'), 'sister', 'Lines and bearings measured; couplings inferred', g => {
    for (const v of D.driveLines) shafting(g, v, A, B, v.s ? [48.9, 56.9, 64.3] : [50.6, 58.4, 63.4]);
    for (const b of D.bearings) if (b.x > A && b.x < B) g.put(b.v.s ? 'machinery/bearing-wing' : 'machinery/bearing-centre', b.x, b.y, FL, 0, {scale: [1, 1, (b.z - FL) / ((b.v.s ? 3.72 : 4.27) - FL)]});
  });
  for (const t of SETS) part(`set-${t.n}`, `Main generating set ${t.n}`, 'machCast', `${EV}; ${PHOTO}`, 'sister', 'W. H. Allen, Son & Co., 400 kW, 325 turns a minute. Place and size measured; what the sections do not show is said at each piece', g => { g.put('machinery/allen-seat', t.x, t.y, FL, t.turn); g.put('prop/generating-set', t.x, t.y, FOOT, t.turn, {with: {hand: t.front > 0 ? 'left' : 'right'}}); for (const [x, y, z, more] of DIALS) gaugeOn(g, t.at([x, t.front * y, z]), t.turn + t.front * PI / 2, more); });
  part('gallery', 'Gallery round the cylinders', 'machCheck', `${FIG(122)}; ${PHOTO}`, 'sister', 'Outline, height, rail, stair and ladder measured; supports inferred', g => { for (const q of [-1, 1]) gallery(g, q); });
  part('pipes', 'Steam pipes and cables', 'machLag', `${FIG(122)}; ${PHOTO}`, 'sister', 'Mains and branches measured to about .1 m. The way of the cables above the sets is inferred', g => {
    for (const q of [-1, 1]) {
      const mine = SETS.filter(s => Math.sign(s.y) === q), S = q * 4.85, E = q * 4.15, zs = 5.80, ze = EXHAUST, ends = way => mine.map(s => way === 'steam' ? s.steam[0] : s.x + s.k * 1.52);
      g.mat('machLag'); const s0 = Math.min(...ends('steam')) - .35, e0 = Math.min(...ends('exhaust')) - .45; pipe(g, [[s0, S, zs], [B - .02, S, zs]], .125, {flanges: 2.6, seg: 14}); /* to starboard it steps outboard, past the gear of the watertight door in M */ const way = lineOf(`steam/el-exhaust-${q > 0 ? 'port' : 'stbd'}`).path.filter(p => p[0] < B), Eb = way.at(-1)[1]; pipe(g, [[e0, E, ze], ...way.slice(1), [B - .02, Eb, ze]], .19, {flanges: 2.8, seg: 18, bend: .40 / .19});
      // Blanked at the after end, packed where they come through the bulkhead.
      g.mat('machBed'); blank(g, [s0, S, zs], [-1, 0, 0], .125); blank(g, [e0, E, ze], [-1, 0, 0], .19); gland(g, [B - .03, S, zs], [-1, 0, 0], .125); gland(g, [B - .03, Eb, ze], [-1, 0, 0], .19);
      for (const s of mine) {
        const [x, y, z] = s.steam; g.mat('machBed'); const from = saddle(g, [x, S, zs], [1, 0, 0], .125, [0, -q, 0], .085); g.mat('machLag'); pipe(g, [from, [x, y, zs], [x, y, z + .02]], .085, {seg: 12, bend: 2.3}); g.mat('machBed'); g.at(place(x, y, z), () => drum(g, .15, 0, .035, 22)); valve(g, [x, S - q * .42, zs], [0, q, 0], .085, {up: [0, 0, -1]});
        const xe = s.x + s.k * 1.52, y1 = s.y + q * 1.0; g.mat('machBed'); tee(g, [xe, E, ze], [1, 0, 0], .19, [{way: [0, -q, 0], to: [xe, E - q * .24, ze], r: .155}]); g.mat('machLag'); pipe(g, [[xe, y1, ze], [xe, E - q * .1, ze]], .155, {seg: 18}); g.mat('machBed'); flange(g, [xe, y1 + q * .035, ze], [0, q, 0], .22, {n: 12});
      }
      // Hangers from the deck beside the well.
      g.mat('machPlate'); for (const [y, z, r, list] of [[S, zs, .13, [54.4, 57.6, 60.2, 63]], [E, ze, .195, [52.9, 55.2, 62.6]]]) for (const x of list) rodHanger(g, [x, y, z], [1, 0, 0], r - .005, ZT);
      // Cables: three out and three back from the cleats of each dynamo, on a tray beside
      // the well, and up through the orlop to the switchboard, which stands over the two
      // forward sets. Their runs are in the ship's networks. Twenty of them, and six more
      // along the starboard wall, once ended under the deck and at the bulkheads.
      const tray = i => q * (4.43 + i * .062), top = deckZ('orlop', 61.3) - .01;
      g.mat('store/rubber-black');
      for (const s of mine) for (const id of named('electrical', new RegExp(`^el/dynamo/cable/${s.n}-`))) { const {line} = lineOf(id), k = line.findIndex(p => p[2] > top); g.tube(k < 1 ? line : [...line.slice(0, k), line[k - 1].map((v, i) => mix(v, line[k][i], (top - line[k - 1][2]) / (line[k][2] - line[k - 1][2])))], .0285, 7, {caps: true}); }
      g.mat('machPlate'); for (let x = 49.4; x < 60.4; x += 1.2) { g.box([x - .02, tray(-.6), 5.870], [x + .02, tray(2.6), 5.882], {}); for (const v of [-.6, 2.6]) g.box([x - .02, tray(v) - .004, 5.870], [x + .02, tray(v) + .004, ZT], {}); }
    }
  }, null, [...named('electrical', /^steam\/el-(main|exhaust|set)-|^el\/dynamo\/cable\//)]);
  part('brine', 'Brine mains to the cold chambers', 'machLag', 'The Shipbuilder 1911: cold chambers on G and the orlop, cooled by brine from the engine room', 'inferred', 'No source gives their way. In the after corner to port, up through G', elBrine, null, BRINE);
  part('lamps', 'Lamps of the electric engine room', 'machPlate', 'No picture known', 'inferred', 'Places not recorded', g => { for (const [x, y] of [[46.4, 2.6], [50.6, 1.35], [54.6, 1.35], [62.8, 1.6], [49.2, 5.35], [55.3, 5.35], [60.8, 5.35]]) for (const q of [-1, 1]) lamp(g, x, q * y, x > 60.5 ? 6.244 : ZT, 6.08, {bulb: 'carbon', power: y > 5 ? .3 : .4}); /* low white plates, and a white wall by the outer ones */ });
}
