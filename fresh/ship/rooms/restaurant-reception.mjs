// Reception room of the restaurant: The Shipbuilder April 1912, Fig. 4 and
// p. 224. The stair in the middle belongs to the module `stairs`.
import {place, mix, cross} from '../core.mjs';
import {itemsIn, plan} from '../plan.mjs';
import {PI, range, facesOf, sheet, rect, frame, frameBand, band, strip, free, SKIRT, SMALL, around, casing, door, beam, husks, face} from './restaurant-lib.mjs';
import {archedLight, roundLightDoor} from './restaurant-cafe.mjs';
import {onFrame, standing} from './steel-rooms.mjs';
import {WELL_OAK} from './stairs-parts.mjs';
import {besideWalls} from '../plant-room.mjs';

const ID = 'b-reception', F4 = 'The Shipbuilder April 1912, Fig. 4 and p. 224', GA = 'General arrangement, B deck';
const HEAD = 2.33;
// Cased beams across the ship, on frames 47 and 42 aft, and in the side passage
// on every second one, 58 to 52. The figure has wide coffers, not one to a frame.
const X47 = onFrame(86.85), X42 = onFrame(91.735), PASSAGE = [76.9, 78.8, 80.7, 82.6].map(onFrame);

export function reception(s) {
  const F = facesOf(ID), H = F.H, at = F.at, items = itemsIn(ID);
  const cut = d => plan.cuts.find(c => c.name === 'aftGrand' && c.deck === d);
  const P = (id, o) => ({parent: 'restaurant/reception', status: 'photograph', evidence: F4, material: 'restWhite', id: 'restaurant/reception-' + id, ...o});
  s.part({id: 'restaurant/reception', name: 'Restaurant reception room', parent: 'restaurant', material: 'restWhite', evidence: GA, status: 'measured'});
  s.part(P('floor', {name: 'Tiled floor', material: 'restTile'}), g => {
    const w = cut('B'), hole = [w.a, w.lo, w.b, w.hi]; // The well has a bowed after edge.
    g.fill(F.ring, ([x, y]) => at(x, y, .005), {step: .45, holes: [hole]});
    const b = w.outline.filter(p => p[0] < 89.53).sort((p, q) => p[1] - q[1]);
    for (let i = 1; i < b.length; i++) { const [p, q] = [b[i - 1], b[i]], f = [[w.a, p[1]], [p[0], p[1]], [q[0], q[1]], [w.a, q[1]]]; if (Math.max(p[0], q[0]) - w.a < .002 || q[1] - p[1] < .01) continue; g.fill(f, ([x, y]) => at(x, y, .005), {step: .6}); }
  });
  s.part(P('rugs', {name: 'Figured carpets', material: 'restRug', note: 'One lies under each group of seats. Their sizes are inferred'}), g => {
    for (const [a, b, c, d] of [[87.0, 94.0, 4.35, 7.95], [87.4, 94.2, -7.95, -4.55], [86.2, 87.9, -1.9, 1.9]]) {   // the last before the light and air trunk (GALLEY_AIR in plan.mjs)
      const lx = b - a, ly = d - c, n = Math.max(1, Math.round(lx / (ly * 1.3))); void n;
      g.fill([[a, c], [b, c], [b, d], [a, d]], ([x, y]) => at(x, y, .016), {step: .45, uv: ([x, y]) => lx > ly ? [(y - c) / ly, (x - a) / lx] : [(x - a) / lx, (y - c) / ly]});
      g.mat('restRug'); g.mould([[0, 0], [0, .011]], [[a, c], [a, d], [b, d], [b, c]].map(([x, y]) => at(x, y, .005)), {closed: true});
    }
  });
  s.part(P('ceiling', {name: 'Coffered ceiling', note: 'Wide coffers as in the figure, which is a drawing. The beams across the ship stand on frames; those along the edge of the well follow the stair'}), g => {
    const c = cut('A'), hole = [c.a, c.lo, c.b, c.hi], lift = ([x, y]) => at(x, y, H); g.fill(F.ring, lift, {flip: true, step: .45, holes: [hole]});
    // The well bows out aft between two shoulders: ceiling in the corners beside it.
    g.fill([...c.brow, [c.a, c.hi]], lift, {flip: true, step: .45}); g.fill([...c.brow, [c.a, c.hi]].map(([x, y]) => [x, -y]).reverse(), lift, {flip: true, step: .45});
    const o = {w: .20, d: .15, wood: 'restWhite', carved: 'restWhiteCarved', soffit: 'restWhite', k: 1}, B = (p, q) => beam(g, at(...p, H), at(...q, H), o);
    // Round the well.
    // The well has an oak beam of its own along its edge. What is white stops
    // before it: the pieces of p to q that keep `gap` from the edge, `side` wide.
    const edge = [[c.b, c.hi], ...c.brow.slice(1).reverse(), ...c.brow.map(([x, y]) => [x, -y]), [c.b, c.lo]], off = ([x, y]) => Math.min(...edge.slice(1).map((q, i) => { const p = edge[i], u = q[0] - p[0], v = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * u + (y - p[1]) * v) / (u * u + v * v))); return Math.hypot(x - p[0] - u * t, y - p[1] - v * t); }));
    const short = (p, q, gap, side) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = Math.ceil(l / .005), P = i => [p[0] + e[0] * l * i / n, p[1] + e[1] * l * i / n], ok = i => [-side, 0, side].every(d => off([P(i)[0] - e[1] * d, P(i)[1] + e[0] * d]) > gap); let from = -1; for (let i = 0; i <= n + 1; i++) { const go = i <= n && ok(i); if (go && from < 0) from = i; if (!go && from >= 0) { if (i - 1 - from > 40) beam(g, at(...P(from), H), at(...P(i - 1), H), {...o, ends: true}); from = -1; } } }, along = (p, q) => short(p, q, WELL_OAK.cornice, .135);
    along([c.a - .11, -8.5], [c.a - .11, 8.5]); B([c.b + .11, -8.5], [c.b + .11, 8.5]); for (const y of [c.lo - .11, c.hi + .11]) along([84.63, y], [95.19, y]);
    for (const y of [-6.0, 6.0]) B([84.63, y], [95.19, y]); B([X47, -8.5], [X47, 8.5]); for (const s of [-1, 1]) B([X42, s * 3.3], [X42, s * 8.5]); for (const y of [-1.2, 1.2]) short([86.11, y], [c.a, y], WELL_OAK.face - .03, 0);   // head on, its end in the oak
    for (const x of PASSAGE) B([x, -8.5], [x, -6.86]); B([84.57, -8.5], [84.57, -6.86]);
    // Edge of the well in the ceiling.
    g.mat('restWhite'); const e = c.outline.map(([x, y]) => at(x, y, H - .15)); g.mould([[0, .245], [0, 0]].map(([a, b]) => [a, b]), [...e].reverse(), {closed: true}); g.mould([[0, 0], [0, .245]].map(([a, b]) => [a - .001, b]), e, {closed: true});
  });
  s.part(P('walls', {name: 'Georgian panelling', note: 'Tall single panels, wide and narrow by turns, from a low skirting to the cornice'}), g => { for (const w of F.walls) g.at(w.m, () => wall(g, w, H)); });
  s.part(P('cornice', {name: 'Carved cornice'}), g => {
    const p = around(F, 0), o = {closed: true, step: .6}; g.mould([[0, HEAD - .03], [.014, HEAD - .024], [.020, HEAD - .01], [.010, HEAD], [.012, HEAD + .01]], p, o); g.mould([[.03, HEAD + .10], [.045, HEAD + .105], [.045, HEAD + .125], [.06, HEAD + .13]], p, o); g.mould([[.12, HEAD + .205], [.14, HEAD + .215], [.14, HEAD + .24], [.155, HEAD + .26], [.16, H]], p, o);
    g.mat('restWhiteCarved'); band(g, p, [.012, HEAD + .01], [.03, HEAD + .10], 2, o); band(g, p, [.06, HEAD + .13], [.12, HEAD + .205], 1, o);
  });
  s.part(P('columns', {name: 'Oak columns on pedestals', material: 'restOak', note: 'The two after ones are on the plan, which reads them .3 m aft of frame 45, where they stand. The two at the forward corners of the well are placed from the figure, and their station, frame 39, is inferred. All four clear the well'}), g => {
    for (const i of [...standing(ID), ...[1, -1].map(e => ({x: onFrame(94.3), y: e * 3.42}))].map(i => ({...i, y: Math.sign(i.y) * 3.42}))) g.at(place(...at(i.x, i.y)), () => column(g, H - .15));
  });
  s.part(P('lights', {name: 'Cut glass ceiling lights', material: 'restGilt'}), g => {
    for (const [x, y] of [[88.0, 7.25], [90.45, 4.65], [93.4, 7.25], [88.0, -7.25], [90.45, -4.65], [93.4, -7.25], [85.7, 4.6], [87.0, 0], [85.7, -4.6], [mix(PASSAGE[0], PASSAGE[1], .5), -7.65], [mix(PASSAGE[2], PASSAGE[3], .5), -7.65], [85.7, -7.3]]) { g.put('restaurant/dish', ...at(x, y, H - .003)); g.lamp(at(x, y, H - .2), [1, .74, .46], 6, .12); }
  });
  const own = {parent: 'restaurant/reception', status: 'measured', evidence: GA + '. Forms from ' + F4, note: 'Places from the plan'};
  s.part({...own, id: 'restaurant/reception-seats', name: 'Seats and tables of the reception room', material: 'restCarmine'}, g => {
    for (const i of items) { const p = at(i.x, i.y), a = i.angle + PI / 2;
      if (i.kind === 'silk') g.put('restaurant/carmine-settee', ...p, a); else if (i.kind === 'carmine') g.put('restaurant/carmine', ...p, a); else if (i.kind === 'table') g.put('restaurant/round-table', ...p, i.angle); else if (i.kind === 'low') g.put('restaurant/low-table', ...p, i.angle); else if (i.kind === 'posy') besideWalls(g, g.put('restaurant/palm', ...p, i.angle), F.ring); }
  });
  s.part(P('radiators', {name: 'Heater cabinet', material: 'restOak', note: 'One stands against the wall in the figure. Its place is inferred'}), g => {
    for (const [i, x] of [[2, 5.0], [0, 14.2]]) g.at(F.walls[i].m, () => { g.box([x - .30, 0, .06], [x + .30, .24, .92], {bevel: .008, skip: '-y'}); g.box([x - .33, 0, .92], [x + .33, .27, .95], {bevel: .008, skip: '-y'}); g.box([x - .32, 0, 0], [x + .32, .26, .07], {bevel: .006, skip: '-y'}); g.at(place(0, .24, 0), () => { frame(g, rect(x - .26, .12, x + .26, .87), 0, SMALL); g.mat('dark'); for (let k = 0; k < 13; k++) face(g, x - .22, .16 + k * .053, x + .22, .19 + k * .053, .002); }); g.mat('restOak'); });
  });
}

function wall(g, w, H) {
  const l = w.l; g.mat('restWhite'); sheet(g, l, H - .03, w.ops); for (const [a, b] of free(l, w.ops, 0, .10)) strip(g, a, b, 0, SKIRT.map(([o, u]) => [o, u * 1.25]));
  // Windows and doors to the café: the other face of what cafe-places.mjs puts there.
  for (const o of w.ops.filter(o => o.type === 'window')) archedLight(g, o, {mat: 'restWhite'});
  for (const o of w.ops.filter(o => o.type === 'door')) { const cafe = Math.abs(w.w.p[1] + 8.61) < .02 && Math.abs(w.w.q[1] + 8.61) < .02; if (cafe) { g.mat('restWhite'); casing(g, o, 0, .10, .03); roundLightDoor(g, o, {mat: 'restOak'}); continue; } g.mat('restWhite'); casing(g, o, 0, .10, .03); door(g, o, {wood: 'restOak', light: 'round', leaves: o.b - o.a > 1.1 ? 2 : 1}); g.mat('restWhite'); g.mould([[0, 0], [.02, .008], [.05, .03], [.055, .045], [0, .05]], [[o.b + .12, 0, o.hi + .11], [o.a - .12, 0, o.hi + .11]]); }
  for (const [p, q] of free(l, w.ops, [.27, HEAD - .11], .14)) {
    const s = q - p - .10; if (s < .2) continue; if (s < .6) { tall(g, p + .05, q - .05); continue; }
    const N = .30, G = .085, n = Math.max(1, Math.round((s - N) / 1.42)), W = (s - (n + 1) * N - 2 * n * G) / n; if (W < .4) { tall(g, p + .05, q - .05); continue; }
    let x = p + .05; for (let i = 0; i < n; i++) { tall(g, x, x + N); x += N + G; tall(g, x, x + W); x += W + G; } tall(g, x, x + N);
  }
}
function tall(g, a, b) { const r = rect(a, .27, b, HEAD - .11); g.mat('restWhite'); frame(g, r, 0, [[0, 0], [0, .014], [-.008, .020], [-.012, .014]]); g.mat('restWhiteCarved'); frameBand(g, r, 0, -.012, -.040, 1, {h: .014}); g.mat('restWhite'); frame(g, r, 0, [[-.040, .014], [-.046, .018], [-.054, .008], [-.058, 0]]); }

function column(g, h) {
  const p = .86; g.mat('restOak'); g.turn([[.215, 0], [.215, .09], [.20, .105], [.185, .115], [.185, p - .09], [.20, p - .075], [.215, p - .055], [.225, p - .03], [.225, p]], 4, {square: true}); g.quad([-.225, -.225, p], [.45, 0, 0], [0, .45, 0]);
  for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * PI / 2), () => g.at(place(0, .185, 0), () => { frame(g, rect(-.135, .16, .135, p - .13), 0, SMALL); g.at(place(0, .001, p - .19), () => husks(g, 6, .42, .07)); }));
  g.turn([[.17, p], [.178, p + .015], [.17, p + .035], [.15, p + .045], [.155, p + .06], [.135, p + .075]], 28);
  const top = h - .20; g.turn(range(0, 1, 6).map(t => [mix(.132, .112, t ** 1.6), p + .075 + (top - p - .075) * t]), 28); g.turn([[.112, top], [.124, top + .008], [.124, top + .018], [.112, top + .026]], 24);
  g.turn([[.112, top + .026], [.125, top + .09], [.15, top + .15]], 24);
  // Composite capital: a ring of leaves and four volutes.
  g.mat('carved'); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, n = [Math.cos(a), Math.sin(a), 0], T = cross([0, 0, 1], n); g.loft(range(0, 1, 5).map(t => [-1, 0, 1].map(e => { const d = .116 + .045 * t * t, u = top + .028 + .085 * Math.sin(t * PI * .56), w = .030 * Math.sin((t * .8 + .12) * PI) * e; return [n[0] * d + T[0] * w, n[1] * d + T[1] * w, u]; })), {both: false}); }
  for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * PI / 2 + PI / 4), () => { for (const e of [-1, 1]) g.tube(range(0, 1, 18).map(t => { const q = .040 * (1 - t * .8), w = PI / 2 - t * 3.2 * PI; return [.165 + q * Math.cos(w), e * .022, top + .125 + q * Math.sin(w)]; }), .010, 6); g.tube([[.165, -.03, top + .125], [.165, .03, top + .125]], .016, 8, {caps: true}); });
  g.mat('restOak'); g.at(place(0, 0, h - .045), () => g.turn([[0, -.006], [.17, -.006], [.17, 0], [.185, .010], [.185, .045]], 4, {square: true})); // whole underneath, on the head of the bell
}
