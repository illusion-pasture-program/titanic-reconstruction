// Turkish baths, F deck, starboard side.
//
// The cooling room follows the photograph st0278 (Titanic): heights and widths on its
// outboard, end and after walls are read from it laid flat with the camera of
// crew/photos/turkish.json. Colours: the wreck still of 2005 and the text of The
// Shipbuilder, p. 86. Its place and that of the rooms round it: ship/turkish-plan.mjs.
// The hot, temperate, steam and shampooing rooms were never pictured: they have the
// plan's fittings and plain tiled walls, and are marked as inferred.
import {plan, roomOf, itemsIn} from '../plan.mjs';
import {COOLING, ELECTRIC} from '../turkish-plan.mjs';
import {caseIn, girderIn, lineOf as girderAt} from '../overhead.mjs';
import {pillarsOn} from '../steel.mjs';
import {door} from '../fittings.mjs';
import {lineOf} from '../networks.mjs';
import {sanitary} from '../sanitary.mjs';
import {gland} from './machinery-joints.mjs';
import {baysOf, beamsIn, STANDS} from './steel-rooms.mjs';
import {place, mix, range, TAU, inRoom, walls, outline, onto, slab, flat, wallFace, sideLight, floorIn, ceilIn, rail, bar, between, field, drum, rod, lie, along, plate, cushion, lift} from './baths-lib.mjs';
import {clearNear} from '../lamp-air.mjs';

const COOL = COOLING, FIG = 'The Shipbuilder 1911, Fig. 87 and p. 86', PHOTO = 'st0278';
// H: panels of the ceiling, close under E deck. Beams and girder hang from the steel: the
// photograph has the foot of the cased beams at 2.62 to 2.68, of the girder at 2.55.
const H = roomOf(COOL).height - .02, SOFFIT = H - caseIn(COOL, H), GY = girderAt('F', -8.875, 157, 167, .05), GIRD = H - girderIn(COOL, GY, H);
// Read from the photograph laid flat (+-.02): top of the dado, of the tile panel under a
// screen, of the rail over it; shelf of the arched head; top of the frieze.
const DADO = .71, SCREEN = [1.573, 1.69], SHELF = 1.95, TOP = 2.60;
const [X0, X1, OUT, IN, STEP, NOOK] = [156.377, 167.021, -8.95, -3.978, -6.292, -5.25]; // faces of the linings
const BEAMS = beamsIn(X0, X1, .2), COLS = pillarsOn('F', X0, X1).filter(p => p.y === GY && p.x > 157).map(p => p.x).sort((a, b) => a - b), NIB = COLS.pop();
// Screens stand midway between two pillars, a frame from each: seen at 159.115 and 160.913.
const at = n => BEAMS.reduce((m, b) => Math.abs(b - n) < Math.abs(m - n) ? b : m), WINDOWS = [159.106, 160.935, 162.764, 164.593].map(at), INBOARD = WINDOWS.slice(1, 3);

export const turkishRooms = [COOL, 'f-turkish-hot', 'f-turkish-steam', 'f-turkish-temperate', 'f-turkish-shampoo-aft', 'f-turkish-shampoo-forward',
  'f-turkish-vestibule', 'f-turkish-passage', 'f-turkish-lobby', 'f-turkish-escape', 'f-hot-air'];
export const turkishViews = () => {
  const v = (id, name, e, t, fov) => { const f = roomOf(id).floor; return {name, group: 'E, F and G decks', eye: [e[0], e[1], f(e[0]) + e[2]], target: [t[0], t[1], f(t[0]) + t[2]], fov}; };
  return {
    'turkish-cooling': v(COOL, 'Turkish bath, cooling room', [164.88, -4.65, 1.22], [160.0, -8.2, 1.1], 50),
    'turkish-aft': v(COOL, 'Cooling room, the after wall', [164.6, -6.3, 1.55], [159.9, -5.0, 1.25], 62),
    'turkish-forward': v(COOL, 'Cooling room, looking forward', [160.3, -6.3, 1.62], [166.6, -6.6, 1.1], 66),
    'turkish-temperate': v('f-turkish-temperate', 'Turkish bath, temperate room', [153.4, -6.7, 1.55], [154.9, -13.6, .8], 64),
    'turkish-hot': v('f-turkish-hot', 'Turkish bath, hot room', [151.6, -9.2, 1.6], [148.6, -11.2, .8], 70),
    'turkish-shampoo': v('f-turkish-shampoo-aft', 'Turkish bath, shampooing room', [156.8, -10.6, 1.6], [158.9, -13.2, .7], 70),
  };
};

const PLAN = 'Titanic, plan of F deck, March 1912, redrawn (ship/turkish-plan.mjs)', PLATE = 'The Shipbuilder 1911, Plate V, class of 1911';

export function turkish(s) {
  s.part({id: 'baths/turkish', name: 'Turkish baths', parent: 'baths', material: 'bathsTeak', evidence: PLAN, status: 'measured'});
  const part = (id, name, material, evidence, status, ship, note, draw, parent = 'baths/turkish') => s.part({id: 'baths/turkish/' + id, name, parent, material, evidence, status, ship, note}, g => { g.step = .35; draw(g); });
  const cool = (id, name, material, note, draw, parent) => part(id, name, material, PHOTO + ', Titanic; wreck still of 2005; ' + FIG, 'photograph', undefined, note, g => inRoom(g, COOL, () => draw(g)), parent);
  kinds(s);
  cool('floor', 'Tiled floor', 'bathsFloor', 'st0278 shows a dark floor with a close, paler pattern, too aslant to read. The four-lobed tile is that of Olympic’s photograph and Fig. 87. Hue inferred.', g => floorIn(g, outline(walls(COOL)), {uv: ([x, y]) => [x + .1, y + .12]}));
  cool('ceiling', 'Red panels, gilt beams and cornices', 'bathsRed', 'Text gives the colours. A cased beam on every frame and a cased girder over the pillars: the steel of ship/overhead.mjs. Tongues in tiers round all four sides of each bay, .039 from one to the next.', ceiling);
  coolWalls(cool);
  // The pillars stand in the lining of the outboard wall and come out by half their thickness.
  cool('columns', 'Carved stanchion cases', 'bathsCarved', 'On the pillars of the ship (steel.mjs), along the outboard wall. The foremost is boxed into the corner of the plan.', g => { for (const x of COLS) g.put('baths/moor-column', x, GY, 0); });
  cool('lanterns', 'Bronze Arab lamps', 'bronze', 'The outboard row, one to a bay at y -7.33, is read from st0278 at four bays. The inboard row, and both rows forward of the picture, are inferred.', g => {
    baysOf(X0, X1, BEAMS).slice(0, -1).forEach(([a, b]) => { const x = (a + b) / 2; for (const y of x < 159.7 ? [-7.33] : [-7.33, -5.10]) { if (y > NOOK && x > 164.9) continue; g.put('baths/lantern', x, y, H - .11); g.lamp([x, y, H - .30], [1, .68, .38], .8, .06); } });
  }, 'baths/turkish/ceiling');
  coolThings(cool);
  service(s, part);
}

// --- ceiling of the cooling room --------------------------------------------------
// Rows of close-set scallops stepping out as they rise. x runs a to b.
// 25 tongues over .985 m in st0278: .039 from one to the next. The lowest tier is twice as
// high as those above it, and dark gaps as deep as they are wide part the tongues.
const PITCH_S = .039;
function scallops(g, a, b, z0, z1, d = .034) {
  const n = Math.max(1, Math.round((b - a) / PITCH_S)), C = n * 4, S = j => [0, .92, 1, .92][j % 4], cut = [0, .46, .73, 1];
  for (let k = 0; k < 3; k++) {
    const zb = mix(z0, z1, cut[k]), zt = mix(z0, z1, cut[k + 1]) + .004, o = k * d;
    const row = f => range(0, C, C).map(j => { const [out, z] = f(S(j)); return [mix(a, b, j / C), out, z]; });
    g.loft([row(q => [o + .002 + .020 * q, zb + .016 * (1 - q)]), row(q => [o + .004 + .026 * q, mix(zb, zt, .28)]), row(q => [o + .008 + .020 * q, mix(zb, zt, .75)]), row(q => [o + d + .004 * q, zt])], {flip: true, uv: (i, j) => [j * .010, i * .04]});
  }
}
// Bays of the ceiling: between two beams, from the girder to the inboard lining. The recess
// of the dressing rooms ends on the casing, the forward corner on the entrance. `open` is a
// side without a member of its own, where a bay goes on round the corner of the entrance.
const BAY = .082, INNER = GY + .15; // half a cased beam; inboard face of the cased girder, .13 of steel and a board
export const cells = () => baysOf(X0, X1, BEAMS).flatMap(([p, q], i, all) => {
  const a = p + (i ? BAY : 0), b = q - (i < all.length - 1 ? BAY : 0), lo = INNER, r = (x0, x1, y0, y1, open = []) => ({x0, x1, y0, y1, open});
  if (b < 160) return [r(a, b, lo, STEP)];
  if (a > 165.23) return [r(a, b, lo, NOOK)];
  return b > 165.23 ? [r(a, b, lo, NOOK, [[a, 165.231]]), r(a, 165.231, NOOK, IN, [0])] : [r(a, b, lo, IN)];
});
function ceiling(g) {
  g.step = .45; ceilIn(g, outline(walls(COOL)), H);
  // Beams across the ship, each to the lining it meets.
  for (const x of BEAMS) for (const [a, b] of [[INNER, x < 159.9 ? STEP : x > 165.23 ? NOOK : IN]]) {
    g.mat('bathsGilt');
    bar(g, [[-.082, .25], [-.082, .035], [-.066, .028], [-.066, 0], [.066, 0], [.066, .028], [.082, .035], [.082, .25]], [x, a, SOFFIT], [x, b, SOFFIT], {step: .35});
    // Strapwork on the soffit.
    const n = Math.round((b - a) / .33);
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const u = mix(a, b, i / n), v = mix(a, b, (i + 1) / n), m = (u + v) / 2; for (const [p, q] of [[[e * .056, u], [e * .056, m - .06]], [[e * .056, m - .06], [-e * .03, m + .03]], [[e * .056, v], [e * .056, m + .06]]]) strap(g, x + p[0], p[1], x + q[0], q[1], SOFFIT, .010); }
  }
  // The girder over the pillars, cased from the outboard lining to its inboard face.
  const w = (INNER - OUT) / 2, up = H - GIRD; g.mat('bathsGilt');
  bar(g, [[-w, up], [-w, .02], [-w + .012, 0], [w - .012, 0], [w, .02], [w, up]], [X0, (OUT + INNER) / 2, GIRD], [X1, (OUT + INNER) / 2, GIRD], {step: .35});
  // Tongues round every bay, and lines of fretwork on its red panel.
  for (const c of cells()) {
    const Z = [[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1]];
    Z.forEach((p, i) => {
      const q = Z[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]); let [a, b] = [0, L];
      if (c.open.includes(i)) return; if (i === 2 && c.open[0]?.length) b = c.x1 - c.open[0][1];
      if (b - a > .1) g.at(place(p[0], p[1], 0, Math.atan2(q[1] - p[1], q[0] - p[0])), () => scallops(g, a, b, SOFFIT + .018, H));
    });
    if (c.x1 - c.x0 > .5 && c.y1 - c.y0 > .8) fret(g, c.x0 + .15, c.y0 + .15, c.x1 - .15, c.y1 - .15, H - .002);
  }
}
const strap = (g, x0, y0, x1, y1, z, w) => { const l = Math.hypot(x1 - x0, y1 - y0), a = (y1 - y0) / l * w / 2, b = -(x1 - x0) / l * w / 2; g.fill([[x0 + a, y0 + b], [x1 + a, y1 + b], [x1 - a, y1 - b], [x0 - a, y0 - b]], ([x, y]) => [x, y, z - .0025], {flip: true, step: .6}); };
function fret(g, x0, y0, x1, y1, z) {
  const k = .055, w = .009, seg = (a, b, c, d) => strap(g, a, b, c, d, z, w);
  for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) { seg(cx, cy + sy * k, cx + sx * k, cy + sy * k); seg(cx + sx * k, cy + sy * k, cx + sx * k, cy); }
  seg(x0 + k, y0, x1 - k, y0); seg(x1 - k, y1, x0 + k, y1); seg(x1, y0 + k, x1, y1 - k); seg(x0, y1 - k, x0, y0 + k);
  // A knot at the middle of each long side.
  const m = (y0 + y1) / 2; for (const [x, e] of [[x0, 1], [x1, -1]]) { seg(x, m - .10, x + e * .06, m - .10); seg(x + e * .06, m - .10, x + e * .06, m + .10); seg(x + e * .06, m + .10, x, m + .10); }
}

// --- walls of the cooling room --------------------------------------------------------
const CAP = [[0, -.045], [.012, -.04], [.018, -.02], [.034, -.012], [.038, .004], [.03, .014], [0, .018]];
// Bands .25 broad, two rosettes to .625 of height; a frieze as high as the bands are broad.
const BAND = .25, PITCH = .625;
const bandV = (g, s, z0, z1, y = .004, w = BAND, o = {}) => slab(g, s, z0, s + w, z1, y, {...o, uv: ([u, v]) => [(u - s) / w, v / PITCH]});
const bandH = (g, a, b, z, y = .004, w = BAND) => slab(g, a, z, b, z + w, y, {uv: ([u, v]) => [(v - z) / w, u / PITCH]});
const stile = (g, s, z0, z1, w = .05, y = .02) => g.box([s - w / 2, 0, z0], [s + w / 2, y, z1], {bevel: .004, skip: '-y', step: .4});

function tiled(g, a, b, z0, z1, frieze = true) {
  // One panel of tiles with a broad band about it.
  const l = b - a; if (l < .05) return;
  g.mat('bathsBorder');
  const top = frieze ? z1 - BAND : z1;
  // Narrow strips need points of their own between the stiles. A strip beside a pillar is a
  // band with plain tiles between it and the pillar.
  if (l < BAND + .06) { bandV(g, a, z0, z1, .004, l, {step: Math.min(.12, l / 3)}); return; }
  if (l < 2 * BAND + .12) {
    const right = frieze === 'right', s = right ? b - BAND : a; bandV(g, s, z0, z1);
    g.mat('bathsTeak'); const e = right ? s : s + BAND; g.box([e - .014, 0, z0], [e + .014, .014, z1], {skip: '-y'}); return;
  }
  bandV(g, a, z0, z1); bandV(g, b - BAND, z0, z1);
  if (frieze) bandH(g, a + BAND, b - BAND, top);
  g.mat('bathsTeak');
  const y = .010, w = .012; for (const s of [a + BAND, b - BAND]) g.box([s - w / 2, 0, z0], [s + w / 2, y, top], {skip: '-y'}); if (frieze) g.box([a + BAND, 0, top - w / 2], [b - BAND, y, top + w / 2], {skip: '-y'});
}
function coolWalls(cool) {
  const ws = walls(COOL), out = ws.find(w => w.p[1] === w.q[1] && Math.abs(w.p[1] - OUT) < .01), inn = ws.find(w => Math.abs(w.p[1] - IN) < .01 && Math.abs(w.q[1] - IN) < .01);
  // Wall left out behind the fountain, which has a back of its own.
  const tap = itemsIn(COOL).find(i => i.kind === 'bubbler'), on = (w, x) => Math.abs(x - w.p[0]); { const s = on(inn, tap.x); inn.holes.push({a: s - .37, b: s + .37, lo: -1, hi: 2.15, type: 'fountain', clear: .04}); }
  const inside = (g, draw) => ws.forEach(w => onto(g, w, () => draw(w)));
  // Mock windows on the two long walls: a screen before a black board, a frame from the next pillar.
  const wins = w => (w === out ? WINDOWS : w === inn ? INBOARD : []).map(x => on(w, x)).map(s => ({a: s - .385, b: s + .385, s}));
  const doors = w => w.holes.map(h => ({...h, a: h.a - .09, b: h.b + .09, lo: 0, hi: 9}));
  const pillars = w => w === out ? [...COLS.map(x => ({a: on(w, x) - .085, b: on(w, x) + .085})), {a: on(w, NIB) - .215, b: w.L}] : [];
  cool('tiles', 'Panels of blue and green tiles', 'bathsTile', 'Plain fields between broad bands with rosettes, a frieze above: places and widths of the outboard wall read from st0278, laid flat. Colours: the wreck still of 2005. The inboard and forward walls repeat them.', g => inside(g, w => {
    const top = w === out ? GIRD : TOP;
    g.mat('bathsTile'); wallFace(g, w, DADO, H, {step: .15});
    const gaps = [...doors(w), ...wins(w), ...pillars(w)].map(o => ({...o, lo: 0, hi: 9})), byWindow = s => wins(w).some(o => Math.abs(o.a - s) < .02);
    for (const [a, b] of between(w.L, gaps)) {
      const n = Math.max(1, Math.round((b - a) / 1.15));
      for (let i = 0; i < n; i++) { const u = mix(a, b, i / n) + .03, v = mix(a, b, (i + 1) / n) - .03; tiled(g, u, v, DADO, top, byWindow(b) && i === n - 1 ? 'right' : true); g.mat('bathsTeak'); stile(g, u - .005, DADO, top); stile(g, v + .005, DADO, top); }
    }
    if (w !== out) { g.mat('bathsTeak'); g.box([0, 0, TOP], [w.L, .028, TOP + .035], {bevel: .005, skip: '-y', step: .4}); g.mat('bathsGilt'); slab(g, 0, TOP + .035, w.L, H, .006); }
    // Corner of the entrance, which the plan boxes in: the foremost pillar stands in it.
    if (w === out) { const s = on(w, NIB); g.mat('bathsTeak'); g.box([s - .215, 0, 0], [w.L, .30, GIRD], {bevel: .006, step: .4}); g.at(place(s - .215, .30, 0), () => { field(g, .03, .15, w.L - s + .185, DADO - .09); field(g, .03, DADO + .05, w.L - s + .185, GIRD - .06); }); }
  }));
  cool('dado', 'Teak dado', 'bathsTeak', 'Warm coloured teak from the text. Height, cap and the strapwork of its panels from the after wall in st0278.', g => inside(g, w => {
    g.mat('bathsTeak'); wallFace(g, w, 0, DADO, {step: .12});
    for (const [a, b] of between(w.L, doors(w))) for (const e of [a, b]) if (e < .001 || e > w.L - .001) g.box([Math.min(e ? e - .024 : 0, e), 0, .10], [e || .024, .013, DADO - .05], {bevel: .004, skip: '-y', step: .4}); // staff bead in the corner
    for (const [a, b] of between(w.L, doors(w))) {
      rail(g, a, b, DADO, [[0, -.09], [.022, -.086], [.038, -.07], [.044, -.045], [.038, -.02], [.022, -.004], [0, 0]]); rail(g, a, b, 0, [[.022, 0], [.022, .10], [.014, .115], [0, .12]]);
      // Panels .28 broad between stiles, each with an eight-sided figure of straps under a plain rail.
      const n = Math.max(1, Math.round((b - a) / .35));
      for (let i = 0; i < n; i++) { const u = mix(a, b, i / n) + .03, v = mix(a, b, (i + 1) / n) - .03; if (v - u < .12) continue; field(g, u, .13, v, DADO - .17, 0, {raise: 0}); if (v - u > .2) figure(g, (u + v) / 2, (.13 + DADO - .17) / 2, (v - u) / 2 - .03, (DADO - .30) / 2 - .03); }
      g.box([a, 0, DADO - .145], [b, .012, DADO - .06], {bevel: .003, skip: '-y', step: .4});
    }
  }));
  cool('windows', 'Carved Cairo screens with nothing behind them', 'bathsCarved', 'Heights and widths from st0278. The room does not touch the ship’s side: black behind the screens there, an empty hole in the wreck. Those of the inboard wall are seen in the wreck, their number inferred.', g => inside(g, w => { for (const o of wins(w)) lattice(g, o.s, w === out ? GIRD : TOP); }));
  cool('hooks', 'Double brass hooks', 'brass', 'On the pillars in st0278 and on the bands in the wreck, 1.80 over the floor.', g => { for (const x of COLS) g.at(place(x, GY + .075, 1.80), () => hook(g)); onto(g, inn, () => { for (const x of INBOARD) g.at(place(on(inn, x) + .55, .006, 1.80), () => hook(g)); }); });
  cool('doors','Doors under small gilt half domes', 'bathsTeak', 'Domes are described in the text and drawn in Fig. 87.', g => inside(g, w => { for (const h of w.holes) if (h.type === 'door') moorDoor(g, h); }));
}
// Eight-pointed star of fine mouldings.
function star(g, x, z, r, h) {
  const k = h / r / 2;
  for (const t of [0, Math.PI / 4]) { const p = range(0, 3, 3).map(i => { const q = t + i * Math.PI / 2; return [x + r * Math.cos(q), .004, z + r * Math.sin(q) * (k > 1.4 ? 1.3 : 1)]; }); g.tube([...p, p[0]], .0045, 5); }
}
// Long eight-sided figure of straps, tied to the four corners of its panel.
function figure(g, x, z, w, h) {
  const k = .6, P = [[w * k, h * .55], [0, h * .86], [-w * k, h * .55], [-w * k, -h * .55], [0, -h * .86], [w * k, -h * .55]], line = (a, b) => g.tube([[x + a[0], .003, z + a[1]], [x + b[0], .003, z + b[1]]], .008, 6);
  P.forEach((p, i) => line(p, P[(i + 1) % 6])); for (const sx of [-1, 1]) for (const sz of [-1, 1]) line([sx * w * .3, sz * h * .70], [sx * w, sz * h]);
  field(g, x - w * k * .55, z - h * .42, x + w * k * .55, z + h * .42, 0, {raise: .006});
}
function hook(g) {
  g.mat('brass'); g.box([-.013, 0, -.055], [.013, .005, .055], {bevel: .002, skip: '-y'});
  for (const e of [-1, 1]) { g.tube([[0, .004, .03], [e * .022, .03, .035], [e * .042, .05, .055], [e * .046, .052, .078]], .005, 6, {caps: true}); g.tube([[0, .004, -.02], [e * .018, .03, -.045], [e * .034, .045, -.035], [e * .038, .047, -.015]], .005, 6, {caps: true}); }
}
function foil(x, z0, half, rise, lobes = 7) {
  // Lobed arch from right springing to left.
  const out = []; for (let i = 0; i <= lobes * 6; i++) { const t = i / (lobes * 6), q = t * Math.PI, f = Math.abs(Math.sin(t * lobes * Math.PI)), r = 1 - .10 * (1 - f) ; out.push([x + half * r * Math.cos(q), z0 + rise * r * Math.sin(q) ** .85]); }
  return out;
}
function lattice(g, x, TOP) {
  // Two posts .70 apart. Between them a panel of tiles, a dark rail, a band of turned work, a
  // bar with a row of beads, and turned work up to the head. Before it, on stepped corbels, a
  // carved head with a lobed arch, wider than the posts: the tiles show between the two.
  const h = .35, half = .435, w = .665, y = .13, [z0, z1] = SCREEN, sp = SHELF + .12;
  g.mat('bathsTeak'); for (const e of [-1, 1]) g.box([x + e * h - .035, 0, DADO], [x + e * h + .035, .055, TOP], {bevel: .004, skip: '-y', step: .4});
  g.mat('bathsTile'); slab(g, x - h + .035, DADO + .02, x + h - .035, z0, .006);
  g.mat('bathsTeakDark'); g.box([x - h + .035, 0, z0], [x + h - .035, .045, z1], {bevel: .004, skip: '-y'});
  g.mat('bathsBlack'); slab(g, x - h + .035, z1, x + h - .035, TOP, .008);
  g.put('baths/lattice', x, .035, z1);
  g.mat('bathsHead');
  const arch = foil(x, sp, half, TOP - .10 - sp);
  flat(g, [[x + w, SHELF], [x + w, TOP], [x - w, TOP], [x - w, SHELF], [x - half, SHELF], ...[...arch].reverse(), [x + half, SHELF]], y, {step: .2});
  g.loft([[[x + half, SHELF], ...arch, [x - half, SHELF]].map(p => [p[0], y, p[1]]), [[x + half, SHELF], ...arch, [x - half, SHELF]].map(p => [p[0], y - .03, p[1]])], {flip: true, both: true});
  for (const e of [-1, 1]) { const a = x + e * w, b = a - e * .018; g.box([Math.min(a, b), 0, SHELF], [Math.max(a, b), y - .001, TOP], {skip: '-y', step: .12}); }
  g.mat('bathsTeakDark'); flat(g, [[x + w, SHELF], [x + w, TOP], [x - w, TOP], [x - w, SHELF], [x - half, SHELF], ...[...arch].reverse(), [x + half, SHELF]].reverse(), y - .03, {step: .3});
  for (const e of [-1, 1]) {
    const c = x + e * (w + half) / 2, r = (w - half) / 2 + .02;
    g.mat('bathsTeak'); g.box([c - r, 0, SHELF - .035], [c + r, y + .03, SHELF], {bevel: .006, skip: '-y'});
    g.mat('bathsTeakDark'); for (let i = 0; i < 4; i++) g.box([c - r + .03 + i * .010, 0, SHELF - .035 - (i + 1) * .05], [c + r - .03 - i * .010, y - i * .026, SHELF - .039 - i * .05], {bevel: .007, skip: '-y'});
  }
}
function moorDoor(g, h) {
  const m = (h.a + h.b) / 2, l = h.b - h.a, top = 1.80;
  g.at(place(m, 0, 0, Math.PI), () => door(g, l - .08, top - .04, {wood: 'bathsTeak'}));
  g.mat('bathsTeak'); slab(g, h.a, top - .02, h.b, h.hi, -.005);
  for (const e of [h.a - .04, h.b + .04]) stile(g, e, 0, TOP, .09, .04);
  g.box([h.a - .10, 0, top - .02], [h.b + .10, .075, top + .03], {bevel: .008, skip: '-y'});
  // Star on the lower part of the leaf.
  g.leaf([m - (l - .08) / 2 + .004, -.03], [m + (l - .08) / 2 - .004, -.03], '', () => g.at(place(m, .012, 0), () => { star(g, 0, .48, .15, .3); star(g, 0, .48, .075, .15); }));
  // Dome of an onion's outline, with ribs, and its carved underside.
  const R = l / 2 + .06, prof = [[1, .03], [1.03, .06], [.98, .11], [.82, .18], [.55, .245], [.27, .285], [.10, .315], [.035, .35], [0, .37]];
  g.mat('bathsGilt'); const K = 30, at = (r, z, j) => { const q = Math.PI * j / K, f = 1 - .025 * Math.abs(Math.cos(j / K * Math.PI * 6)); return [m + R * r * f * Math.cos(q), .02 + .27 * r * f * Math.sin(q), top + z]; };
  g.loft(prof.map(([r, z]) => range(0, K, K).map(j => at(r, z, j))), {uv: (i, j) => [j * .03, i * .05]});
  g.mat('bathsGiltCarved'); g.fill(range(0, K, K).map(j => { const p = at(.98, 0, j); return [p[0], p[1]]; }), ([x, y]) => [x, y, top + .034], {flip: true, step: .15});
  for (const e of [-1, 1]) { g.mat('bathsTeakDark'); for (let i = 0; i < 4; i++) g.box([m + e * (R - .03) - .05 + i * .009, 0, top - .06 - i * .035], [m + e * (R - .03) + .05 - i * .009, .13 - i * .024, top - .022 - i * .035], {bevel: .005, skip: '-y'}); }
}

// --- things that repeat ---------------------------------------------------------------------
const V = {scroll: [1, .5], tri: [.5, .25], check: [.25, .125], dots: [.125, 0]};
// Strip of inlay on the face from p along d, `w` high.
function inlay(g, p, d, w, kind, per = .32) {
  const [a, b] = V[kind], L = Math.hypot(...d), mine = g.material, n = Math.max(1, Math.round(L / per)); g.mat('bathsInlay');
  g.quad(p, d, [0, 0, w], {uv: (u, v) => [u / L * n, mix(b, a, v / w)], step: .5}); g.material = mine;
}
function kinds(s) {
  const P = {evidence: FIG + '; ' + PHOTO, status: 'sister', ship: 'Olympic'};
  s.kind('baths/moor-column', {...P, material: 'bathsCarved', solid: true}, g => {
    // Read from st0278 (.02): shaft .14 thick, neck at 1.97 to 2.05, bulb .26, cap .32 broad.
    g.mat('bathsTeak'); g.box([-.095, -.095, 0], [.095, .095, .11], {bevel: .006}); g.turn([[.09, .11], [.088, .13], [.073, .15], [.073, .17]], 24);
    g.mat('bathsCarved');
    const N = 24, shaft = (r, k) => range(0, N - 1, N - 1).map(j => { const q = j / N * TAU, c = Math.cos(q * 4); return [(r + k * c) * Math.cos(q), (r + k * c) * Math.sin(q)]; });
    const up = [.17, .6, 1.1, 1.6, 1.97];
    g.loft(up.map(z => shaft(.070, .002).map(p => [...p, z])), {closeU: true, uv: (i, j) => [j / N * .42 * 2, up[i]]});
    g.mat('bathsTeak'); g.turn([[.07, 1.965], [.084, 1.972], [.084, 1.985], [.075, 1.992], [.077, 2.03], [.084, 2.036], [.084, 2.05], [.07, 2.056]], 24);
    g.mat('bathsCarved');
    const prof = [[.07, 2.056], [.094, 2.085], [.120, 2.13], [.130, 2.185], [.126, 2.24], [.108, 2.31], [.094, 2.36], [.094, 2.39], [.112, 2.43], [.142, 2.47]];
    g.loft(prof.map(([r, z]) => shaft(r, .004).map(p => [...p, z])), {closeU: true, uv: (i, j) => [j / N * .42 * 2, prof[i][1] + 0]});
    g.mat('bathsTeak'); g.box([-.16, -.16, 2.47], [.16, .16, 2.505], {bevel: .008}); g.box([-.145, -.145, 2.505], [.145, .145, GIRD + .01], {bevel: .006});
  });
  s.kind('baths/lantern', {...P, material: 'bronze'}, g => {
    g.turn([[0, -.33], [.006, -.328], [.011, -.318], [.006, -.306], [.022, -.296], [.045, -.285], [.074, -.272], [.082, -.262], [.082, -.254], [.066, -.252]], 16);
    g.turn([[.066, -.138], [.084, -.136], [.090, -.126], [.082, -.118], [.070, -.095], [.050, -.075], [.028, -.064], [.012, -.05], [.012, .092], [.034, .098], [.036, .11]], 16); // stem to the panel, so that the glass hangs at 2.62
    for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; rod(g, [.071 * Math.cos(q), .071 * Math.sin(q), -.256], [.071 * Math.cos(q), .071 * Math.sin(q), -.134], .0045, 5); }
    g.tube(range(0, TAU, 18).map(q => [.072 * Math.cos(q), .072 * Math.sin(q), -.195]), .003, 4);
    g.mat('bathsLantern'); g.turn([[.063, -.252], [.063, -.138]], 16);
  });
  s.kind('baths/lattice', {...P, material: 'bathsLattice'}, g => {
    // Turned grille: beads at the crossings of a square net, and a net of
    // diagonals between them.
    const W = .315, Z = GIRD - SCREEN[1], p = .048; g.mat('bathsTeakDark'); g.box([-W, -.012, .20], [W, .016, .24], {bevel: .003}); // the bar at 1.91 with its beads
    for (let i = 0; i < 13; i++) g.at(place(-W + .025 + i * .0485, .016, .22), () => g.turn([[0, -.011], [.008, -.008], [.011, 0], [.008, .008], [0, .011]], 6));
    g.mat('bathsLattice'); const nx = Math.floor(2 * W / p), nz = Math.floor(Z / p), px = 2 * W / nx, pz = Z / nz;
    for (let i = 0; i <= nx; i++) rod(g, [-W + i * px, 0, 0], [-W + i * px, 0, Z], .0042, 5);
    for (let k = 0; k <= nz; k++) rod(g, [-W, 0, k * pz], [W, 0, k * pz], .0042, 5);
    for (let i = 1; i < nx; i++) for (let k = 1; k < nz; k++) { const x = -W + i * px, z = k * pz; g.at(place(x, 0, z), () => g.turn([[0, -.0125], [.009, -.009], [.0125, 0], [.009, .009], [0, .0125]], 6)); if ((i + k) % 2) for (const e of [-1, 1]) g.tube([[x - px / 2, 0, z + e * pz / 2], [x, 0, z], [x + px / 2, 0, z + e * pz / 2]], .0035, 4); }
  });
  const couch = (g, cloth) => {
    // Long axis x, back to -y, head at +x.
    const L = 1.80, B = .62, z = .37, a = L / 2, b = B / 2; // plan of 1912 for length and breadth; frame .41 over the floor in st0278, cushion let into it
    g.box([-a + .012, -b + .012, .275], [a - .012, b - .012, z], {bevel: .004, skip: ''});
    for (const [p, d] of [[[-a + .012, b - .011, 0], [L - .024, 0, 0]], [[a - .012, -b + .011, 0], [-L + .024, 0, 0]], [[a - .011, b - .012, 0], [0, -B + .024, 0]], [[-a + .011, -b + .012, 0], [0, B - .024, 0]]]) {
      // Seen from outside: run so that the face looks away from the couch.
      const q = [p[0] + d[0], p[1] + d[1], 0], back = [-d[0], -d[1], 0];
      inlay(g, [q[0], q[1], .305], back, .100, 'scroll', .30); inlay(g, [q[0], q[1], .268], back, .036, 'tri', .16);
    }
    for (const e of [-1, 1]) { g.box([-a + .012, e * (b - .024) - .012, .26], [a - .012, e * (b - .024) + .012, .41], {bevel: .003}); g.box([e * (a - .024) - .012, -b + .036, .26], [e * (a - .024) + .012, b - .036, .41], {bevel: .003}); }
    for (const x of [-a + .05, -a * .02, a - .05]) for (const y of [-b + .05, b - .05]) { if (Math.abs(x) < .1 && L < 1.5) continue; g.box([x - .032, y - .032, 0], [x + .032, y + .032, .276], {bevel: .004}); const e = Math.sign(y); inlay(g, [x + .012, y + e * .0327, .02], [-.024 * e, 0, 0].map((v, i) => i ? v : v * 1), .24, 'check', .024); }
    // Bracket pieces between the legs.
    for (const y of [-b + .02, b - .035]) for (const [x, e] of [[-a + .08, 1], [-.055, -1], [.018, 1], [a - .08, -1]]) plate(g, [[x, .276], [x, .16], [x + e * .02, .17], [x + e * .035, .21], [x + e * .07, .225], [x + e * .10, .276]].map(p => p), y, y + .015);
    g.mat(cloth); g.at(place(0, 0, 0), () => cushion(g, L - .08, B - .08, z, z + .035, {puff: .012, e: .02}));
    g.mat('linen'); g.at(along(a - .16, 0, z + .13), () => {}); g.at(lie(a - .17, 0, z + .135), () => g.turn([[0, -.29], [.05, -.288], [.078, -.27], [.086, -.22], [.088, 0], [.086, .22], [.078, .27], [.05, .288], [0, .29]], 18));
  };
  s.kind('baths/couch', {...P, material: 'bathsTeakDark', solid: true, note: 'Colour of the covers inferred.'}, g => couch(g, 'bathsCouch'));
  // The table was set out .60 high and .475 broad from Fig. 87, the chair .90 high. st0278 has them
  // .50 by .42 and .70: the same drawing, to these sizes.
  const sized = (k, z) => ({X: [k, 0, 0], Y: [0, k, 0], Z: [0, 0, z], o: [0, 0, 0], flip: false});
  s.kind('baths/damascus', {...P, material: 'bathsTeakDark', solid: true}, G => G.at(sized(.42 / .475, .50 / .60), () => { const g = G;
    const r = .205, R = .2375, Z = .60, at = (q, k) => [k * Math.cos(q), k * Math.sin(q)], c = Math.cos(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const q = (i + .5) * TAU / 8, w = r * Math.sin(Math.PI / 8);
      g.at(place(r * c * Math.cos(q), r * c * Math.sin(q), 0, q - Math.PI / 2), () => {
        const arch = [[w - .018, .0], [w - .018, .23], [w * .62, .275], [w * .45, .30], [0, .36], [-w * .45, .30], [-w * .62, .275], [-w + .018, .23], [-w + .018, 0]];
        plate(g, [[w, 0], [w, Z - .03], [-w, Z - .03], [-w, 0], ...[...arch].reverse()], -.012, 0);
        inlay(g, [w * .86, .0012, .375], [-w * 1.72, 0, 0], .16, 'scroll', .16); inlay(g, [w * .9, .0012, Z - .06], [-w * 1.8, 0, 0], .025, 'tri', .08);
        for (const e of [-1, 1]) g.box([e * (w - .009) - .0035, 0, .02], [e * (w - .009) + .0035, .0016, .36], {});
      });
    }
    const oct = k => range(0, 7, 7).map(i => at(i * TAU / 8, k));
    g.loft([[R - .012, Z - .032], [R, Z - .026], [R, Z - .006], [R - .006, Z]].map(([k, z]) => oct(k).map(p => [...p, z])), {closeU: true, creaseCol: range(0, 7, 7), creaseRow: [1, 2]});
    g.fill(oct(R - .006), ([x, y]) => [x, y, Z], {step: .2}); g.fill(oct(R - .012), ([x, y]) => [x, y, Z - .032], {step: .3, flip: true});
    for (let i = 0; i < 8; i++) { const q = i * TAU / 8, p0 = at(q, R - .018), p1 = at(q + TAU / 8, R - .018), n = [Math.cos(q + Math.PI / 8), Math.sin(q + Math.PI / 8)]; g.mat('bathsInlay'); g.quad([p0[0] - n[0] * .035, p0[1] - n[1] * .035, Z + .001], [(p1[0] - p0[0]) * .92, (p1[1] - p0[1]) * .92, 0], [n[0] * .035, n[1] * .035, 0], {back: true, uv: (u, v) => [u * 12, mix(.25, .5, v / .035)]}); }
    g.at(place(0, 0, Z + .0015, .39), () => { for (let i = 0; i < 8; i++) { const q = i * TAU / 8; g.fill([[0, 0], at(q - .3, .08), at(q, .15), at(q + .3, .08)], ([x, y]) => [x, y, 0], {step: 1, uv: ([x, y]) => [x * 4, .02 + Math.hypot(x, y) * .6]}); } });
  }));
  s.kind('baths/pot', {...P, material: 'brass', note: 'Coffee pot and cups, as set out in Fig. 87.'}, g => {
    g.turn([[0, 0], [.036, 0], [.038, .006], [.022, .014], [.03, .03], [.044, .055], [.040, .08], [.022, .105], [.016, .13], [.020, .145], [.017, .152], [.010, .17], [.004, .178], [.006, .188], [0, .194]], 16);
    g.tube([[.036, 0, .045], [.065, 0, .07], [.075, 0, .11], [.092, 0, .13]], t => .009 - .005 * t, 7); g.tube([[-.018, 0, .135], [-.05, 0, .14], [-.066, 0, .11], [-.055, 0, .07], [-.040, 0, .055]], .004, 6);
    g.mat('china'); for (const [x, y] of [[.02, .11], [.09, .09], [-.08, .09]]) g.at(place(x, y, 0), () => g.turn([[0, .002], [.018, .002], [.03, .04], [.027, .04], [.016, .008], [0, .006]], 12));
  });
  s.kind('baths/sling', {...P, material: 'bathsTeak', solid: true}, G => G.at(sized(.88, .70 / .86), () => { const g = G;
    // Facing +y. Canvas hangs from the high back rail to the front rail.
    const W = .60, line = [[-.40, .86], [-.34, .73], [-.25, .56], [-.14, .42], [-.02, .345], [.12, .335], [.26, .36], [.36, .385]];
    const cu = t => { const k = t * (line.length - 1), i = Math.min(line.length - 2, Math.floor(k)), f = k - i, p = j => line[Math.max(0, Math.min(line.length - 1, j))]; return [0, 1].map(a => { const [A, B, C, D] = [p(i - 1)[a], p(i)[a], p(i + 1)[a], p(i + 2)[a]]; return B + .5 * f * (C - A + f * (2 * A - 5 * B + 4 * C - D + f * (3 * (B - C) + D - A))); }); };
    const w = W / 2 - .045, rows = range(0, 1, 18).map(cu);
    g.mat('bathsSling'); const sheet = d => rows.map(([y, z], i) => range(-w, w, 6).map(x => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(18, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x, y - (b[1] - a[1]) / l * d, z - .012 * (1 - (x / w) ** 2) + (b[0] - a[0]) / l * d]; })); g.loft(sheet(0), {}); g.loft(sheet(-.006), {flip: true});
    // Dark double line with small links along the edges.
    g.mat('bathsStripe'); const up = (y, z, i) => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(18, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [y - (b[1] - a[1]) / l * -.003 * -1, z + (b[0] - a[0]) / l * .003]; };
    for (const e of [-1, 1]) for (const [u, v] of [[.030, .038], [.056, .064]]) g.loft(rows.slice(1, -1).map(([y, z], i) => { const q = up(y, z, i + 1); return [w - v, w - u].map(k => [e > 0 ? k : -(w - v) + (w - u) - k + 0 - ((w - u) - (w - v)) * 0, q[0], q[1] - .012 * (1 - (k / w) ** 2)]); }).map(r => e > 0 ? r : [[-(w - u), r[0][1], r[0][2]], [-(w - v), r[1][1], r[1][2]]]), {});
    for (const e of [-1, 1]) for (let i = 2; i < 17; i += 2) { const [y, z] = rows[i], [y2, z2] = rows[i + 1], q = up(y, z, i), r = up(y2, z2, i + 1), c = e * (w - .047); g.loft([[q, 0], [r, 1]].map(([p]) => [c - .015, c + .015].map(k => [k, p[0], p[1] + .0008 - .012 * (1 - (k / w) ** 2)])), {}); }
    for (const [i] of [[1], [16]]) { const q = up(...rows[i], i), r = up(...rows[i + 1], i + 1), m = [mix(q[0], r[0], .3), mix(q[1], r[1], .3)]; g.loft([q, m].map(p => range(-w + .064, w - .064, 6).map(x => [x, p[0], p[1] + .0008 - .012 * (1 - (x / w) ** 2)])), {}); }
    // Frame: two crossed pairs, with broad arms that curl at the front.
    g.mat('bathsTeak'); const x = W / 2 - .02;
    for (const e of [-1, 1]) {
      g.tube([[e * x, -.42, .90], [e * x, -.34, .74], [e * x, -.12, .40], [e * x, .12, .16], [e * x, .30, .0]], t => .017 + .006 * Math.sin(t * Math.PI), 8, {caps: true});
      g.tube([[e * (x - .036), .37, .385], [e * (x - .036), .20, .34], [e * (x - .036), -.10, .18], [e * (x - .036), -.36, .0]], .018, 8, {caps: true});
      g.tube([[e * x, .37, .385], [e * x, .33, .20], [e * x, .30, .0]], .016, 8, {caps: true});
      g.loft(range(0, 1, 14).map(t => { const y = mix(-.27, .40, t), z = .575 + .035 * Math.sin(t * 3.0) - .05 * Math.max(0, t - .85) * 6, h = .020 + .014 * t; return [[e * x - h, y, z - .013], [e * x - h, y, z + .010], [e * x, y, z + .016], [e * x + h, y, z + .010], [e * x + h, y, z - .013]]; }), {closeU: true, flip: false, creaseCol: [0, 1, 3, 4], both: false});
      g.at(along(e * x - .034, .40, .535), () => g.turn([[0, 0], [.028, 0], [.034, .006], [.034, .062], [.028, .068], [0, .068]], 14));
      g.tube([[e * x, .345, .39], [e * x, .37, .52]], .016, 7);
    }
    for (const [y, z] of [[-.40, .86], [.365, .375], [.30, .03], [-.34, .03]]) rod(g, [-x, y, z], [x, y, z], .013, 8);
  }));
  s.kind('baths/slats', {evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'inferred', material: 'teakTrim', solid: true, note: 'Slatted bench. Form inferred.'}, g => {
    const L = 1.87, B = .52, Z = .46; for (let i = 0; i < 8; i++) g.box([-L / 2, -B / 2 + i * B / 8 + .005, Z - .025], [L / 2, -B / 2 + (i + 1) * B / 8 - .005, Z], {bevel: .004});
    for (const x of [-L / 2 + .12, 0, L / 2 - .12]) { g.box([x - .025, -B / 2 + .02, Z - .075], [x + .025, B / 2 - .02, Z - .025], {bevel: .004}); for (const y of [-B / 2 + .05, B / 2 - .05]) g.box([x - .025, y - .025, 0], [x + .025, y + .025, Z - .075], {bevel: .003}); }
    g.box([-L / 2 + .1, -.02, .12], [L / 2 - .1, .02, .15], {bevel: .003}); for (const x of [-L / 2 + .12, L / 2 - .12]) g.box([x - .015, -B / 2 + .05, .115], [x + .015, B / 2 - .05, .155], {bevel: .003}); // what the stretcher is let into
  });
  s.kind('baths/heater', {evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'inferred', material: 'bronze', solid: true, note: 'The plan only outlines it. Drawn as steam pipes behind a pierced screen.'}, g => {
    const L = 1.5, B = .40, Z = 1.80, a = L / 2, b = B / 2;
    g.mat('marble'); g.box([-a, -b, 0], [a, b, .09], {bevel: .006}); g.box([-a - .01, -b, Z - .04], [a + .01, b + .01, Z], {bevel: .008});
    g.mat('iron'); for (let i = 0; i < 12; i++) rod(g, [-a + .1 + i * (L - .2) / 11, -.05, .09], [-a + .1 + i * (L - .2) / 11, -.05, Z - .05], .024, 8);
    g.mat('bronze'); for (const x of [-a + .02, 0, a - .02]) g.box([x - .02, b - .03, .09], [x + .02, b, Z - .04], {bevel: .003}); for (const z of [.11, .95, Z - .06]) g.box([-a + .02, b - .03, z - .02], [a - .02, b - .002, z + .02], {bevel: .003});
    const P = .075; for (const [u, v] of [[-a + .04, -.02], [.02, a - .04]]) for (const [z0, z1] of [[.13, .93], [.97, Z - .08]]) for (const k of [1, -1]) for (let c = -(z1 - z0); c < v - u; c += P) { const s0 = Math.max(0, c), s1 = Math.min(v - u, c + z1 - z0); if (s1 - s0 < .01) continue; const y0 = s0 - c, y1 = s1 - c; rod(g, [u + s0, b - .015, k > 0 ? z0 + y0 : z1 - y0], [u + s1, b - .015, k > 0 ? z0 + y1 : z1 - y1], .0035, 4); }
    for (const e of [-1, 1]) g.quad([e * a, e > 0 ? -b : b, .09], [0, e > 0 ? B : -B, 0], [0, 0, Z - .13], {});
  });
  s.kind('baths/slab', {evidence: 'The Shipbuilder 1911, Plate V, class of 1911; The Shipbuilder 1911, p. 86', status: 'inferred', material: 'marble', solid: true, note: 'Form inferred.'}, g => {
    const L = 1.911, B = .688, Z = .81; g.box([-L / 2, -B / 2, Z - .06], [L / 2, B / 2, Z], {bevel: .012, step: .25}); g.box([-L / 2 + .02, -B / 2 + .02, Z], [-L / 2 + .30, B / 2 - .02, Z + .045], {bevel: .02});
    g.mat('whiteTile'); for (const x of [-.62, .62]) g.box([x - .14, -.24, 0], [x + .14, .24, Z - .06], {step: .3});
  });
  s.kind('baths/basin', {evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'inferred', material: 'marble', solid: true, note: 'Form inferred.'}, g => {
    const W = .65, B = .48, Z = .80, b = -B / 2, bowl = range(0, TAU, 32).slice(0, -1).map(q => [.20 * Math.cos(q), .02 + .145 * Math.sin(q)]);
    // Slab with a bowl: strips round it out to the rectangle.
    const edge = bowl.map(([x, y]) => { const u = x, v = y - .02, k = Math.min(W / 2 / Math.max(1e-6, Math.abs(u)), (v > 0 ? B / 2 - .02 : B / 2 + .02) / Math.max(1e-6, Math.abs(v))); return [u * k, .02 + v * k]; });
    g.loft([bowl.map(p => [...p, Z]), edge.map(p => [...p, Z])], {closeU: true, flip: true}); g.loft([edge.map(p => [...p, Z]), edge.map(p => [...p, Z - .035])], {closeU: true, flip: true}); g.fill([[-W / 2, b], [W / 2, b], [W / 2, B / 2], [-W / 2, B / 2]], ([x, y]) => [x, y, Z - .035], {flip: true, step: .4, holes: [[-.21, -.14, .21, .18]]});
    g.mat('china'); g.loft([[1, 0], [.97, -.02], [.85, -.08], [.55, -.125], [.1, -.135], [.001, -.135]].map(([k, z]) => bowl.map(p => [p[0] * k, .02 + (p[1] - .02) * k, Z + z])), {closeU: true}); g.loft([[1.03, -.03], [.92, -.09], [.6, -.145], [.001, -.155]].map(([k, z]) => bowl.map(p => [p[0] * k, .02 + (p[1] - .02) * k, Z + z])), {closeU: true, flip: true});
    g.mat('marble'); g.box([-W / 2, b, Z], [W / 2, b + .025, Z + .16], {bevel: .004});
    g.mat('bathsNickel'); for (const x of [-.09, .09]) { g.at(place(x, b + .07, Z), () => g.turn([[0, 0], [.018, 0], [.012, .015], [.012, .06], [.02, .065], [.02, .08], [0, .085]], 10)); g.tube([[x, b + .07, Z + .05], [x * .8, b + .12, Z + .06], [x * .7, b + .15, Z + .045]], .008, 6); }
    rod(g, [0, .02, Z - .15], [0, .02, .30], .016); g.tube([[0, .02, .32], [0, .02, .26], [0, -.04, .22], [0, -.10, .26], [0, b + .005, .28]], .016, 8);
    for (const x of [-W / 2 + .04, W / 2 - .04]) g.tube([[x, B / 2 - .06, Z - .035], [x, B / 2 - .08, Z - .10], [x, b + .06, Z - .30], [x, b + .005, Z - .34]], .009, 6);
    g.mat('mirror'); g.quad([W / 2 - .06, b + .018, Z + .30], [-(W - .12), 0, 0], [0, 0, .5], {});
    g.mat('mahogany'); g.mould([[.045, -.0], [.04, .018], [.02, .024], [0, .018], [0, 0]].map(([o, u]) => [o, u]), [[-W / 2 + .06, b + .004, Z + .30], [-W / 2 + .06, b + .004, Z + .80], [W / 2 - .06, b + .004, Z + .80], [W / 2 - .06, b + .004, Z + .30]], {closed: true, up: [0, 1, 0]});
  });
  s.kind('baths/cabinet', {evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'inferred', material: 'bathsTeak', solid: true, note: 'Locker of small numbered doors. Form inferred.'}, g => {
    const L = 1.09, B = .51, Z = 1.12, y = B / 2 - .012; g.box([-L / 2, -B / 2, .06], [L / 2, y, Z], {step: .4}); g.box([-L / 2 + .02, -B / 2, 0], [L / 2 - .02, y - .02, .06], {}); g.box([-L / 2 - .02, -B / 2, Z], [L / 2 + .02, B / 2 + .012, Z + .035], {bevel: .008});
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = -L / 2 + .035 + i * .255, z = .09 + k * .255; g.at(place(0, y, 0), () => { field(g, x, z, x + .245, z + .245, 0); g.mat('brass'); g.at(lie(x + .205, .014, z + .12), () => drum(g, .009, -.004, .006, 8, .001)); g.box([x + .10, .010, z + .175], [x + .145, .0125, z + .20], {}); g.mat('bathsTeak'); }); }
  });
  s.kind('baths/towels', {evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'inferred', material: 'pine', solid: true, note: 'Shelves and folded towels. Contents inferred.'}, g => {
    const L = 1.24, B = .5, Z = 1.81; for (const x of [-L / 2, L / 2 - .03]) g.box([x, -B / 2, 0], [x + .03, B / 2, Z], {}); g.box([-L / 2, -B / 2, 0], [L / 2, -B / 2 + .012, Z], {}); const z = [.12, .54, .96, 1.38, Z - .02]; for (const k of z) g.box([-L / 2 + .03, -B / 2 + .01, k], [L / 2 - .03, B / 2, k + .022], {bevel: .002});
    z.slice(0, 4).forEach((k, i) => { for (let j = 0; j < 4; j++) { const n = 4 + (i * 3 + j * 5) % 4, x = -.42 + j * .28; for (let q = 0; q < n; q++) { g.mat((i + j) % 5 === 3 ? 'blanket' : 'linen'); const dx = ((q * 7 + j * 3) % 5 - 2) * .004; g.box([x - .115 + dx, -.19, k + .024 + q * .046], [x + .115 + dx, .20 + dx, k + .066 + q * .046], {bevel: .016}); } } });
  });
  s.kind('baths/closet', {evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'inferred', material: 'china', solid: true, note: 'Form inferred.'}, g => {
    // Back to -y.
    const o = (kx, ky, y, z) => range(0, 23, 23).map(j => { const q = j / 24 * TAU; return [kx * Math.cos(q), y + ky * Math.sin(q) * (Math.sin(q) > 0 ? 1.12 : .9), z]; });
    g.loft([o(.13, .17, -.06, 0), o(.13, .17, -.06, .03), o(.10, .13, -.06, .08), o(.105, .14, -.04, .20), o(.16, .20, 0, .33), o(.185, .225, .03, .39), o(.18, .22, .03, .40), o(.14, .175, .04, .39), o(.09, .11, .02, .27), o(.001, .001, 0, .26)], {closeU: true, creaseRow: [1]});
    g.mat('mahogany'); g.loft([o(.19, .23, .03, .405), o(.195, .235, .03, .415), o(.19, .23, .03, .43), o(.13, .16, .05, .432), o(.125, .155, .05, .42)], {closeU: true}); g.box([-.19, -.24, .405], [.19, -.17, .435], {bevel: .006}); g.box([-.24, -.37, 1.72], [.24, -.16, 2.05], {bevel: .01});
    g.mat('bathsNickel'); rod(g, [0, -.27, 1.72], [0, -.25, .38], .016, 8); g.tube([[.18, -.2, 1.76], [.20, -.17, 1.60], [.20, -.17, 1.0]], .003, 4); g.at(place(.20, -.17, .93), () => g.turn([[0, 0], [.014, .01], [.016, .04], [.008, .07], [0, .075]], 8));
  });
}

// Put the plan's things of one kind into a room.
function things(g, id, map) { const f = roomOf(id); for (const i of itemsIn(id)) { const k = map[i.kind]; if (k) typeof k === 'function' ? k(g, i) : g.put(k, i.x, i.y, .004, i.angle); } void f; }

function coolThings(cool) {
  cool('furniture', 'Couches, inlaid tables and canvas chairs', 'bathsTeakDark', 'Places from the plan. Covers’ colour inferred.', g => {
    things(g, COOL, {divan: 'baths/couch', damascus: (g, i) => { g.put('baths/damascus', i.x, i.y, .004, .39); if (i.y > -6) g.put('baths/pot', i.x, i.y - .03, .508, i.x * 3); }, sling: 'baths/sling'});
  });
  const dt = itemsIn(COOL).find(i => i.kind === 'toiletTable');
  cool('dressing-table', 'Dressing table and swing mirror', 'bathsTeakDark', 'Between the first pillar and the dressing rooms: st0278 and the plan. Length 1.25, top .66, chest .10 high.', g => g.at(place(dt.x, dt.y, .004), () => {
    const L = 1.25, B = .54, Z = .66; g.box([-L / 2 - .02, -B / 2, Z - .03], [L / 2 + .02, B / 2 + .02, Z], {bevel: .006});
    for (const x of [-L / 2 + .16, L / 2 - .16]) { g.box([x - .155, -B / 2 + .02, .08], [x + .155, B / 2, Z - .03], {}); g.at(place(x, B / 2, 0), () => { for (let k = 0; k < 3; k++) field(g, -.14, .09 + k * .175, .14, .255 + k * .175); g.mat('brass'); for (let k = 0; k < 3; k++) g.at(lie(0, .016, .172 + k * .175), () => g.turn([[0, -.012], [.012, -.008], [.012, .0], [.005, .008]], 10)); g.mat('bathsTeakDark'); }); }
    for (const x of [-L / 2 + .03, -.17, .17, L / 2 - .03]) g.at(place(x, B / 2 - .03, 0), () => g.turn([[0, 0], [.02, 0], [.02, .06], [.026, .075], [.02, .09]], 10));
    g.at(place(0, B / 2 - .01, 0), () => { plate(g, [[-.17, Z - .03], [-.17, Z - .22], [-.13, Z - .15], [-.06, Z - .10], [0, Z - .085], [.06, Z - .10], [.13, Z - .15], [.17, Z - .22], [.17, Z - .03]], -.02, 0); });
    g.mat('linen'); g.box([-.58, -.20, Z], [.58, .26, Z + .003], {});
    // A chest of small drawers, and on it a tall eight-sided mirror that swings between two posts.
    g.mat('bathsTeakDark'); g.box([-.53, -.24, Z + .003], [.53, .06, Z + .11], {bevel: .006}); g.at(place(0, .06, 0), () => { for (let i = 0; i < 4; i++) field(g, -.51 + i * .257, Z + .015, -.265 + i * .257, Z + .10, 0, {raise: 0}); });
    for (const e of [-1, 1]) g.at(place(e * .315, -.09, Z + .11), () => g.turn([[.034, 0], [.034, .05], [.024, .06], [.026, .38], [.024, .70], [.034, .71], [.036, .73], [.020, .74], [.030, .765], [.032, .79], [.018, .82], [0, .825]], 14));
    g.at(place(0, -.09, Z + .50, 0), () => { const o = k => range(0, 7, 7).map(i => { const q = (i + .5) * TAU / 8; return [k * .265 * Math.cos(q) / .924, k * .37 * Math.sin(q) / .924]; }), a = -.10, Y = z => a * z; const rows = [[1, 0], [1, .025], [.93, .034], [.86, .018]].map(([k, y]) => o(k).map(([x, z]) => [x, y + Y(z), z])); g.loft(rows, {closeU: true, creaseCol: range(0, 7, 7), creaseRow: [1, 2], flip: true}); g.fill(o(1), ([x, z]) => [x, Y(z), z], {}); g.mat('mirror'); g.fill(o(.87), ([x, z]) => [x, .02 + Y(z), z], {flip: true}); });
  }), 'baths/turkish/floor');
  cool('fountain', 'Marble drinking fountain', 'marble', 'Frame of tiles from the text.', g => g.at(place(itemsIn(COOL).find(i => i.kind === 'bubbler').x, IN, 0, Math.PI), () => {
    // y into the room.
    g.mat('bathsTeak'); g.box([-.39, 0, 0], [.39, .10, 2.17], {bevel: .006, skip: '-y', step: .4}); g.at(place(0, .10, 0), () => { field(g, -.33, .12, -.02, .66); field(g, .02, .12, .33, .66); });
    g.mat('bathsBorder'); g.at(place(0, .101, 0), () => { bandV(g, -.35, .82, 1.92, 0, .13); bandV(g, .22, .82, 1.92, 0, .13); bandH(g, -.22, .22, 1.79, 0, .13); });
    g.mat('marble'); const arch = range(0, Math.PI, 14).map(q => [.15 * Math.cos(q), 1.50 + .15 * Math.sin(q) + (Math.abs(q - Math.PI / 2) < .1 ? .035 : 0)]);
    g.at(place(0, .102, 0), () => { flat(g, [[.22, .86], [.22, 1.79], [-.22, 1.79], [-.22, .86], [-.15, .86], ...[...arch].reverse(), [.15, .86]], .02); g.loft([[[.15, .86], ...arch, [-.15, .86]].map(p => [p[0], .02, p[1]]), [[.15, .86], ...arch, [-.15, .86]].map(p => [p[0], -.09, p[1]])], {flip: true, both: true}); flat(g, [[.15, .86], ...arch, [-.15, .86]], -.09 + .0905); });
    g.loft([[.02, .72], [.05, .74], [.09, .80], [.20, .855], [.235, .87], [.235, .885], [.21, .885], [.17, .85], [.03, .83]].map(([r, z]) => range(0, Math.PI, 18).map(q => [r * 1.05 * Math.cos(q), .11 + r * Math.sin(q), z])), {});
    g.mat('brass'); g.at(lie(0, .125, 1.20), () => g.turn([[0, -.035], [.03, -.03], [.045, -.01], [.045, 0], [.0, 0]], 16)); g.tube([[0, .12, 1.21], [0, .19, 1.22], [0, .215, 1.19], [0, .215, 1.165]], .010, 8);
    g.mat('bathsGilt'); g.at(place(0, 0, 0), () => { g.box([-.42, 0, 1.97], [.42, .15, 2.02], {bevel: .008, skip: '-y'}); });
  }), 'baths/turkish/tiles');
  cool('screens', 'Dressing cubicles with curtains', 'bathsTeakDark', 'Turned posts, panelled screens and curtains from st0278.', g => {
    // Fronts and posts from st0278: x 158.52 (+-.09), posts at y -8.311, -7.558 and -6.826 (+-.06), so
    // Three dressing rooms, as on the plan, .75, .73 and .53 broad there. Partitions at the second and
    // third post only: through the first opening one sees the dado of the end wall, its top .704 over
    // the floor if the wall is at 156.377. A post stands in the partition at 157.6, where the plan
    // has the fronts. So the screens went .9 farther forward than the plan draws them.
    const xb = X0 + .02, xf = 158.52, ys = [-8.311, -7.558, -6.826], Z = 1.985;
    const post = (x, y) => g.at(place(x, y, .004), () => g.turn([[0, 0], [.033, 0], [.033, .04], [.028, .055], [.028, 1.785], [.035, 1.795], [.035, 1.81], [.026, 1.82], [.032, 1.86], [.036, 1.90], [.030, 1.915], [.030, Z - .06]], 14));
    const mid = 157.60; post(xf, ys[0]);
    for (const y of ys.slice(1)) {
      post(xf, y); post(mid, y); g.box([xb, y - .018, .08], [xf, y + .018, Z - .05], {step: .4});
      for (const e of [1, -1]) g.at(e > 0 ? place(xb, y + .018, 0) : place(xf, y - .018, 0, Math.PI), () => { const L = xf - xb, m = e > 0 ? mid - xb : xf - mid; for (const [a, b] of [[.05, m - .06], [m + .06, L - .06]]) { field(g, a, .14, b, .60); field(g, a, .74, b, 1.76); } });
    }
    g.mould([[.045, -.06], [.045, -.045], [.032, -.03], [.032, 0], [.05, .012], [.055, .03], [-.04, .03], [-.04, -.06], [.045, -.06]].map(([o, u]) => [o, u + Z - .0]), [[xf, OUT, 0], [xf, STEP, 0]], {step: .4});
    for (const y of ys.slice(1)) g.box([xb, y - .03, Z - .06], [xf, y + .03, Z], {});
    // A lobed valance hangs under the cornice between the posts, highest in the middle.
    for (const [a, b] of [[ys[0], ys[1]], [ys[1], ys[2]], [ys[2], STEP]]) g.at(place(xf + .008, a + .024, 0, Math.PI / 2), () => {
      const L = b - a - .048, low = range(0, 1, 40).map(t => [L * t, Z - .19 + .10 * Math.sin(t * Math.PI) ** .7 + .022 * Math.abs(Math.sin(t * 5 * Math.PI))]);
      plate(g, [...low, [L, Z - .05], [0, Z - .05]], 0, .016);
    });
    g.mat('brass'); rod(g, [xf - .055, ys[0], 1.90], [xf - .055, STEP, 1.90], .008);
    // Dark curtains with a pale edge and square tabs .167 apart, drawn back to the two outer posts.
    // Nothing hangs between the first post and the wall: the tiles there are seen. The third
    // room's curtain is not seen, and stands gathered at the casing.
    for (const [a, b, e, part] of [[ys[0], ys[1], 1, .30], [ys[1], ys[2], -1, .32], [ys[2], STEP, -1, .22]]) { const w = (b - a - .08) * part, y = e > 0 ? a + .04 : b - .04 - w;
      const n = 7, top = range(0, 1, n * 6);
      g.mat('bathsCurtain'); for (const d of [0, .007]) g.loft([.06, .5, 1.1, 1.6, 1.89].map((z, i) => top.map(t => [xf - .055 + .028 * Math.sin(t * n * TAU) * (1 - i * .08), y + w * t * (1 + .06 * (4 - i) / 4), z])).map(r => r.map(p => [p[0] - d, p[1], p[2]])), {flip: d > 0});
      g.mat('linen'); const c = e > 0 ? y + w * 1.03 : y; for (let k = 0; k < 11; k++) g.box([xf - .064, c - .012, .10 + k * .167], [xf - .046, c + .022, .15 + k * .167], {bevel: .004}); g.box([xf - .058, c - .005, .06], [xf - .052, c + .008, 1.89], {});
    }
  }, 'baths/turkish/floor');
}

// --- the other rooms ---------------------------------------------------------------------------
const WALL = {
  'f-turkish-temperate': {name: 'Temperate room', floor: 'bathsFloor', band: 'bathsSea', lamps: [[153.4, -12.8], [155.4, -11.4], [153.4, -10.2], [155.2, -8.6], [154.2, -7.1]]},
  'f-turkish-hot': {name: 'Hot room', floor: 'bathsMosaic', band: 'bathsSea', lamps: [[149.3, -10.4], [151, -10.4]]},
  'f-turkish-steam': {name: 'Steam room', floor: 'bathsMosaic', band: 'bathsSea', lamps: [[149.3, -12.9], [151, -12.9]]},
  'f-turkish-shampoo-aft': {name: 'After shampooing room', floor: 'bathsMosaic', band: 'bathsSea', ev: PLAN, lamps: [[157.4, -12.1], [158.6, -11.0]]},
  'f-turkish-shampoo-forward': {name: 'Forward shampooing room', floor: 'bathsMosaic', band: 'bathsSea', ev: PLAN, lamps: [[160.4, -12.1], [161.8, -11.0]]},
  'f-turkish-vestibule': {name: 'Entrance', floor: 'bathsLino', paint: true, ev: PLAN, lamps: [[166.17, -4.56]]},
  'f-turkish-passage': {name: 'Passage', floor: 'bathsLino', paint: true, ev: PLAN, lamps: [[157.8, -9.58], [160.6, -9.58], [163.4, -9.58]]},
  'f-turkish-lobby': {name: 'Lobby at bulkhead F', floor: 'bathsLino', paint: true, ev: PLAN, lamps: [[166.17, -9.58]]},
  // Its step ladder goes up to the ash place on E through an opening in the ceiling (ways-plan.mjs).
  'f-turkish-escape': {name: 'Air escape', floor: 'floorTile', bare: true, ev: PLAN, holes: plan.cuts.filter(c => c.name === 'ash ladder 4').map(c => [c.a, c.lo, c.b, c.hi]), lamps: [[163.5, -11.0]]},
  [ELECTRIC]: {name: 'Electric bath room', floor: 'bathsLino', paint: true, ev: PLAN, lamps: [[165.0, -11.2], [166.4, -11.2]]},
  'f-hot-air': {name: 'Hot air plant', floor: 'floorTile', bare: true, lamps: [[151.2, -7.4], [149, -6.8]]},
};
const FIT = {divan: 'baths/couch', damascus: (g, i) => g.put('baths/damascus', i.x, i.y, .004, .39), sling: 'baths/sling', slats: 'baths/slats', radiator: 'baths/heater', plinth: 'baths/slab', wash: (g, i) => sanitary(g, i, .004, 'F'), cabinet: 'baths/cabinet', shelves: 'baths/towels', wc: (g, i) => sanitary(g, i, .004, 'F')};

// A room with plain walls: tiles or painted boards, doors, lamps and fittings.
export function plainRoom(s, id, base, o = WALL[id]) {
  const ws = walls(id), key = base + '/' + id.replace(/^f-|^g-/, ''), ev = o.ev ?? 'The Shipbuilder 1911, Plate V, class of 1911', C = o.c ?? roomOf(id).height - .05;
  s.part({id: key, name: o.name, parent: base, material: o.paint || o.bare ? 'white' : 'whiteTile', evidence: ev, status: 'inferred', note: 'Shape, doors and fittings are on the plan. Finish of the walls inferred.'}, g => inRoom(g, id, () => {
    g.step = .4;
    ws.forEach(w => w.kind === 'gap' || onto(g, w, () => {
      const door = w.holes.map(h => ({...h, a: h.a - .07, b: h.b + .07, lo: 0, hi: 9}));
      if (o.bare) { g.mat('white'); wallFace(g, w, 0, C, {rows: o.rows}); }
      else if (o.paint) { wallFace(g, w, 0, C); for (const [a, b] of between(w.L, door)) { rail(g, a, b, .95, CAP); rail(g, a, b, 0, [[.018, 0], [.018, .12], [0, .135]]); const n = Math.max(1, Math.round((b - a) / .7)); for (let i = 0; i < n; i++) { const u = mix(a, b, i / n) + .04, v = mix(a, b, (i + 1) / n) - .04; if (!w.ports.some(p => p.s > u - .3 && p.s < v + .3)) field(g, u, 1.03, v, C - .26); field(g, u, .19, v, .87); } } }
      else {
        g.mat('whiteTile'); wallFace(g, w, 0, C - .14); g.mat('white'); wallFace(g, w, C - .14, C); g.mat(o.band);
        for (const [z0, z1] of [[1.12, 1.27], [C - .34, C - .19]]) for (const [a, b] of between(w.L, [...door, ...w.ports.filter(o => o.lo < z1 + .05 && o.hi > z0 - .05).map(o => ({a: o.a - .05, b: o.b + .05, lo: 0, hi: 9}))])) slab(g, a, z0, b, z1, .003);
        for (const [a, b] of between(w.L, door)) { slab(g, a, .10, b, .25, .003); rail(g, a, b, 0, [[.016, 0], [.016, .09], [0, .10]]); }
        g.mat('whiteTile');
      }
      g.mat('white'); rail(g, 0, w.L, C, [[0, -.10], [.012, -.095], [.02, -.06], [.05, -.03], [.055, 0]]);
      for (const p of w.ports) sideLight(g, p);
    }));
    g.mat('white'); ceilIn(g, outline(ws), C, {holes: o.holes ?? []});
    g.mat(o.floor); floorIn(g, outline(ws));
    for (const [x, y] of o.lamps.map(([x, y]) => clearNear(x, y, lift(id, x, C), .4))) { g.put('baths/plain-lamp', x, y, C); g.lamp([x, y, C - .16], [1, .80, .55], o.power ?? 1.2, .05); }
  }));
  s.part({id: key + '/doors', name: 'Doors', parent: key, material: 'bathsTeak', evidence: ev, status: 'sister', ship: 'Olympic', note: 'Form of the leaves inferred.'}, g => inRoom(g, id, () => ws.forEach(w => onto(g, w, () => { for (const h of w.holes) {
    // The plan draws a wavy line here and no leaf. It hangs in the room, not in the passage.
    if (h.status === 'curtain') {
      g.mat('bathsTeak'); g.mould([[.065, 0], [.06, .016], [.03, .022], [0, .02], [0, 0]], [[h.a, 0, 0], [h.a, 0, h.hi], [h.b, 0, h.hi], [h.b, 0, 0]], {up: [0, 1, 0], step: .5});
      if (id === 'f-turkish-passage') continue;
      const l = h.b - h.a - .06, n = 9; g.mat('brass'); rod(g, [h.a, .05, h.hi - .06], [h.b, .05, h.hi - .06], .009);
      g.mat('bathsCurtain'); for (const f of [false, true]) g.loft([.05, .7, 1.4, h.hi - .06].map((z, i) => range(0, 1, n * 6).map(t => [h.a + .03 + l * t, .05 + (f ? -.004 : .004) + .026 * Math.sin(t * n * TAU) * (1 - i * .1), z])), {flip: !f});
      continue;
    }
    g.at(place((h.a + h.b) / 2, 0, 0, Math.PI), () => door(g, h.b - h.a - .06, h.hi - .04, {wood: o.paint || o.bare ? 'white' : 'bathsTeak'}));
    g.mat(o.paint || o.bare ? 'white' : 'bathsTeak'); g.mould([[.065, 0], [.06, .016], [.03, .022], [0, .02], [0, 0]], [[h.a, 0, 0], [h.a, 0, h.hi], [h.b, 0, h.hi], [h.b, 0, 0]], {up: [0, 1, 0], step: .5});
  } }))));
  s.part({id: key + '/fittings', name: 'Fittings', parent: key, material: 'bathsTeak', evidence: ev, status: 'sister', ship: 'Olympic', note: 'Places and sizes from the plan. Forms inferred.'}, g => inRoom(g, id, () => things(g, id, o.fit ?? FIT)));
}
function service(s) {
  s.kind('baths/plain-lamp', {material: 'white', evidence: 'Common ceiling fitting: st0280', status: 'inferred', note: 'Bare bulb on a turned base.'}, g => { g.turn([[.022, -.085], [.026, -.07], [.022, -.06], [.05, -.03], [.062, -.02], [.062, 0]], 14); g.mat('bathsBulb'); g.turn([[0, -.195], [.022, -.19], [.036, -.17], [.038, -.15], [.03, -.12], [.021, -.085]], 14); });
  for (const id of turkishRooms) if (id !== COOL) plainRoom(s, id, 'baths/turkish');
  s.part({id: 'baths/turkish/hot-air-plant', name: 'Hot air plant', parent: 'baths/turkish/hot-air', material: 'galvanised', evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'inferred', note: 'Outlines from the plan. The rest inferred.'}, g => inRoom(g, 'f-hot-air', () => {
    for (const i of itemsIn('f-hot-air')) g.at(place(i.x, i.y, .004, i.angle), () => {
      if (i.kind === 'tank') { g.mat('galvanised'); g.box([-.94, -.7, .15], [.94, .7, 1.95], {bevel: .01, step: .4}); for (const x of [-.62, 0, .62]) { g.box([x - .03, -.73, 0], [x + .03, .73, .15], {}); for (const y of [-.715, .715]) g.box([x - .025, y - .015, .15], [x + .025, y + .015, 1.95], {}); } }
      else { g.mat('steelGrey'); g.box([-.62, -.3, .1], [.62, .3, 1.2], {bevel: .012, step: .4}); g.mat('iron'); for (let k = 0; k < 9; k++) rod(g, [-.5 + k * .125, .31, .2], [-.5 + k * .125, .31, 1.1], .022); g.at(lie(0, 0, 1.45), () => g.turn([[0, -.2], [.28, -.19], [.32, -.12], [.32, .12], [.28, .19], [0, .2]], 24)); g.box([-.3, -.2, 1.2], [.3, .2, 1.3], {}); }
    });
  }));
  // The pipe that fills its tank and the duct to the hot room, on the ship's networks as far
  // as the ceiling and the wall.
  s.part({id: 'baths/turkish/hot-air-pipes', name: 'Pipe and duct of the hot air plant', parent: 'baths/turkish/hot-air', material: 'iron', net: ['fresh/cold/turkish-tank', 'air/duct/turkish-hot'], evidence: 'The Shipbuilder 1911, Plate V, for the plant', status: 'inferred', note: 'Way inferred: crew/runs.'}, g => {
    const foot = lineOf('fresh/cold/turkish-tank').line.at(-1); g.tube([foot.with(2, 13.74), foot], .05, 10); gland(g, foot.with(2, 13.74), [0, 0, -1], .05); const L = lineOf('air/duct/turkish-hot').line, i = L.findIndex(p => p[1] < -8.88); g.tube([...L.slice(0, i), [L[i][0], -8.88, L[i][2]]], .09, 12);
  });
}

// --- electric baths ---------------------------------------------------------------------------------
// Titanic had one, at the ship's side; the two to port on Plate V are Olympic's (ship/turkish-plan.mjs).
export const electricRooms = [ELECTRIC];
export const electricViews = () => {
  const f = roomOf(ELECTRIC).floor, v = (name, e, t) => ({name, group: 'E, F and G decks', eye: [e[0], e[1], f(e[0]) + e[2]], target: [t[0], t[1], f(t[0]) + t[2]], fov: 62});
  return {'electric-open': v('Electric bath', [164.75, -10.5, 1.65], [165.9, -12.4, .75])};
};
export function electric(s) {
  s.part({id: 'baths/electric', name: 'Electric baths', parent: 'baths', material: 'white', evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'sister', ship: 'Olympic'});
  for (const id of electricRooms) plainRoom(s, id, 'baths/electric');
  const F = 'The Shipbuilder 1911, Figs. 132 and 133';
  for (const [id, name, room, open] of [['open', 'Electric light bath, lid raised', ELECTRIC, true]])
    s.part({id: 'baths/electric/' + id, name, parent: 'baths/electric/' + room.replace('f-', ''), material: 'bathsGymOak', evidence: F, status: 'sister', ship: 'Olympic', note: 'Places from the plan. Back and inside partly inferred.'}, g => inRoom(g, room, () => { const i = itemsIn(room).find(i => i.kind.startsWith('cabinet')); g.at(place(i.x, i.y, .004, i.angle), () => cabinetBath(g, open)); }));
}
function cabinetBath(g, open) {
  // Long axis x with the head outside at -x. Base 1.55 long, .80 wide.
  const a = .80, b = .42, z0 = .30, z1 = .66, O = 'bathsGymOak';
  g.mat(O);
  for (const x of [-a + .05, a - .05]) for (const y of [-b + .05, b - .05]) g.at(place(x, y, 0), () => { g.box([-.04, -.04, .20], [.04, .04, z0], {}); g.turn([[0, 0], [.022, 0], [.03, .02], [.024, .05], [.036, .10], [.036, .15], [.028, .20]], 12); });
  for (const y of [-b + .05, b - .05]) g.box([-a + .09, y - .018, .10], [a - .09, y + .018, .135], {bevel: .004}); g.box([-.02, -b + .05, .10], [.02, b - .05, .135], {bevel: .004});
  g.box([-a, -b, z0], [a, b, z0 + .03], {bevel: .008});
  // Panelled sides.
  for (const [p, q] of [[[a, b], [-a, b]], [[-a, -b], [a, -b]], [[-a, b], [-a, -b]], [[a, -b], [a, b]]]) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.atan2(q[1] - p[1], q[0] - p[0]);
    g.at(place(p[0], p[1], 0, t), () => g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => {
      // Outside is on the right of travel, so turn the panel about.
      g.at(place(L, 0, 0, Math.PI), () => { slab(g, 0, z0 + .03, L, z1, 0); const n = Math.round(L / .5); for (let i = 0; i < n; i++) field(g, mix(0, L, i / n) + .03, z0 + .06, mix(0, L, (i + 1) / n) - .03, z1 - .03); });
    }));
  }
  // Bed inside, white.
  g.mat('enamel'); g.fill([[-a, -b], [a, -b], [a, b], [-a, b]], ([x, y]) => [x, y, z1 - .02], {step: .06});
  g.mat(O); g.mould([[.02, -.02], [.028, 0], [.02, .02], [-.02, .02], [-.02, -.02], [.02, -.02]].map(([o, u]) => [o, u + z1]), [[-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0]].reverse(), {closed: true});
  g.mat('linen'); g.at(place(0, 0, 0), () => cushion(g, 1.36, .58, z1 - .02, z1 + .035, {puff: .01, e: .03}));
  // Sprung rest for the head.
  g.mat('bathsBlack'); for (const y of [-.2, .2]) g.tube([[-a, y, z0 + .1], [-a - .18, y, z0 + .16], [-a - .34, y, z1 + .02]], .014, 7); g.mat('bathsHide'); g.at(place(-a - .20, 0, 0), () => cushion(g, .36, .46, z1 + .02, z1 + .09, {puff: .025}));
  const R = b - .02, H = .56, N = 20, arc = (k, o = 0) => range(0, 1, N).map(t => { const q = t * Math.PI; return [(R - o) * Math.cos(q) * k, (H - o) * Math.sin(q) ** .8]; });
  const hood = up => {
    // Curved lid between two oak ends, drawn shut about the hinge at -y.
    const xs = range(-a + .02, a - .02, 6), out = arc(1), inn = arc(1, .035);
    g.mat(up ? 'bathsBlack' : 'bathsHide'); g.loft(xs.map(x => out.map(([y, z]) => [x, y, z])), {flip: false});
    g.mat('enamel'); g.loft(xs.map(x => inn.map(([y, z]) => [x, y, z])), {flip: true});
    for (const e of [-1, 1]) { g.mat(O); const x = e * (a - .02), ring = [...out, ...[...inn].reverse()]; const cut = e < 0 ? .13 : 0;
      const face = cut ? [...out, [-R, 0], [-cut, 0], ...range(Math.PI, 0, 10).map(q => [cut * Math.cos(q), .02 + .15 * Math.sin(q)]), [cut, 0]] : out; g.fill(face, ([y, z]) => [x, y, z], {flip: e < 0, step: .2}); g.mat(up ? 'enamel' : O); g.fill(face, ([y, z]) => [x - e * .03, y, z], {flip: e > 0, step: .2}); void ring; }
    g.mat(O); for (const x of [-a + .02, -.27, .27, a - .02]) g.tube(out.map(([y, z]) => [x, y * 1.01, z * 1.01]), .013, 6); for (const t of [0, .5, 1]) { const p = out[Math.round(t * N)]; rod(g, [-a + .02, p[0], p[1]], [a - .02, p[0], p[1]], .012, 6); }
    // Lamps in rows inside the lid.
    for (const x of range(-a + .16, a - .16, 5)) for (const k of [3, 6, 8, 12, 14, 17]) { const p = inn[k], q = [p[0] * .86, p[1] * .86]; g.mat('china'); g.tube([[x, ...p], [x, mix(p[0], q[0], .35), mix(p[1], q[1], .35)]], .018, 8); g.mat(up ? 'bathsBulb' : 'glass'); g.at(place(x, q[0], q[1]), () => g.turn([[0, -.028], [.02, -.02], [.028, 0], [.02, .02], [0, .028]], 8)); }
    // Window and lamp hoods.
    const w = .15, i0 = up ? 11 : 5, i1 = up ? 15 : 9, y0 = out[i0], y1 = out[i1]; g.mat(O); for (const x of up ? [-.45, .45] : [.0]) { g.tube([[x - w, ...y0], [x + w, ...y0], [x + w, ...y1], [x - w, ...y1], [x - w, ...y0]].map(p => [p[0], p[1] * 1.015, p[2] * 1.015]), .014, 6); g.mat('glass'); const o = 1.02; g.quad([x + w, y0[0] * o, y0[1] * o], [-2 * w, 0, 0], [0, (y1[0] - y0[0]) * o, (y1[1] - y0[1]) * o], {back: true}); g.mat(O); }
    if (!up) { g.mat('bathsBlack'); for (const x of [-.55, -.36, .36, .55]) { const p = out[7]; g.at({X: [1, 0, 0], Y: [0, Math.sin(.9), -Math.cos(.9)], Z: [0, Math.cos(.9), Math.sin(.9)], o: [x, p[0], p[1]], flip: false}, () => g.turn([[.05, -.02], [.05, .16], [.042, .175], [0, .178]], 16)); } }
  };
  if (open) {
    g.at({X: [1, 0, 0], Y: [0, Math.cos(1.45), Math.sin(1.45)], Z: [0, -Math.sin(1.45), Math.cos(1.45)], o: [0, -b + .01, z1 + .02], flip: false}, () => g.at(place(0, R, 0), () => hood(true)));
    g.lamp([0, -.32, z1 + .42], [1, .85, .62], 1.6, .1);
    g.mat('brass'); for (const x of [-a + .10, a - .10]) g.tube([[x, b - .05, z1], [x, .05, z1 + .22], [x, -b - .02, z1 + .52]], .008, 6);
  } else g.at(place(0, 0, z1 + .02), () => hood(false));
}
