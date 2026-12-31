// The third-class entrance on C, aft, by RMG 20508 (Olympic, looking aft from beside the
// second post). Camera: posts 123A and 120A foot and head, the doors, the ends of the rails and
// the girder at the wall, thirteen places, most within 5 dots, the head of the port door 14.
// Places read with it are good to about .05.
//
//   entrance(s, root)    the room: floor, deck, steel, walls, windows, doors, lid of the well, rails
//   stairRails(g, F)     the five handrails of the flight up to it (second-stairs.mjs)
//
// Walls, windows and lid as places: plan.mjs, THIRD_ENTRANCE. Unresolved in the picture: a flat
// box with a short length of pipe at the girder (u 1140-1250, v 225-270), and what the plates
// between the beams at u 770-900 carry.
import {roomOf, sheetOf, THIRD_ENTRANCE as E} from '../plan.mjs';
import {between, pillarsOn} from '../steel.mjs';
import {items} from '../structure/list.mjs';
import {BARS, HEADS, END, show} from '../structure/under.mjs';
import * as kit from '../bare-kit.mjs';
import * as third from './second-third.mjs';
import {OLY, range, place, lining, onIt, wallFace, doorway, reveal, floorIn, ceilingIn, mix} from './second-parts.mjs';
import {line, measure} from '../props/_engine-letters.mjs';

const WHITE = 'secondWhite', DARK = 'store/teak-worn', PHOTO = {evidence: 'RMG 20508', ...OLY};
// Rails: stanchions .048 thick with a ball where each bar goes through. Heights over the deck.
export const RAIL = {top: .97, bars: [.78, .62, .46, .295, .125], post: .024, ball: .035, bar: .008, y: 2.80, x: [17.55, 18.56]};
// The flight below: handrails by their distance from the middle line, the lower bar, the slope.
export const STAIR = {y: [-2.58, -1.30, 0, 1.30, 2.58], top: .95, bar: .395};
// Seams of the after wall, .86 to .90 apart, as fine lines in the paint; rivets in the angle over it.
const SEAMS = [-2.65, -1.71, -.85, 0, .85, 1.71, 2.65], PITCH = .115;
export const HAND = [[-.028, -.012], [-.034, 0], [-.036, .018], [-.030, .036], [-.014, .046], [.014, .046], [.030, .036], [.036, .018], [.034, 0], [.028, -.012], [-.028, -.012]];

export function kinds(s) {
  s.kind('second/stanchion',{...PHOTO, material: WHITE, solid: true, note: 'Stanchion of the rails round the well, .97 high: round iron, a ball at each of the five bars, a flat foot.'}, g => {
    const {post: r, ball: R, bars, top} = RAIL, P = [[.052, 0], [.052, .008], [.034, .014], [r, .024]];
    for (const z of [...bars].reverse()) P.push([r, z - .036], [r + .004, z - .032], [R, z - .012], [R, z + .012], [r + .004, z + .032], [r, z + .036]);
    g.turn([...P, [r, top - .012]], 14);
  });
  s.kind('second/railEye', {...PHOTO, material: WHITE, note: 'Small round flange that holds a bar to the wall. Face to +x.'}, g => g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false}, () => g.turn([[.024, 0], [.024, .005], [.013, .009], [.013, .020], [.008, .024]], 12)));
  s.kind('second/bulb', {evidence: 'RMG 20508 and RMG 20507', ...OLY, material: 'store/enamel-white', note: 'Bare clear bulb, .06 thick, in a short white holder screwed to the deck. No shade, no guard.'}, g => {
    g.quad([0, 0, -1.3], [.0004, 0, 0], [0, .0004, 0]); g.turn([[.024, -.052], [.030, -.046], [.034, -.020], [.046, -.012], [.048, 0]], 16);
    g.mat('secondGlobe'); g.turn([[0, -.140], [.014, -.137], [.026, -.124], [.030, -.108], [.027, -.088], [.017, -.068], [.015, -.050]], 14);
  });
}

// A ring of a rectangle with round corners, `e` outside the hole.
const loop = (o, e, r) => [[o.b + e - r, o.lo - e + r, -.5], [o.b + e - r, o.hi + e - r, 0], [o.a - e + r, o.hi + e - r, .5], [o.a - e + r, o.lo - e + r, 1]].flatMap(([x, z, q]) => range(0, .5, 5).map(t => { const a = (q + t) * Math.PI; return [x + r * Math.cos(a), z + r * Math.sin(a)]; }));
function roundWindow(g, o) {
  reveal(g, o, .05, WHITE); g.mat(DARK); const row = ([e, y, r]) => loop(o, e, r).map(([x, z]) => [x, y, z]);
  g.loft([[.030, 0, .085], [.030, .018, .085], [.018, .030, .075], [-.028, .030, .050], [-.040, .014, .045], [-.040, -.022, .045]].map(row), {closeU: true, creaseRow: [1]});
  g.mat('glass'); g.quad([o.a + .035, -.012, o.lo + .035], [o.b - o.a - .07, 0, 0], [0, 0, o.hi - o.lo - .07], {step: .4});
}
// Enamelled plate over a door. Of the one to starboard GENERAL ROOM can be read, with room for
// 3RD CLASS before it. The one to port is .20 long: at the same letters eleven or twelve signs,
// so SMOKING ROOM alone (crew/briefs/signs.md).
function plateOver(g, o, text) {
  // .32 by .075 with clipped corners and a dark line round the edge.
  const h = .27 / measure('3RD CLASS GENERAL ROOM'), w = h * measure(text) + .05, H = .075, x = (o.a + o.b) / 2, z = o.hi + .13, ring = e => { const a = w / 2 - e, b = H / 2 - e, c = .022; return [[-a, -b + c], [-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c]]; };
  g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [x, 0, z], flip: false}, () => {
    const face = (e, d) => g.fill(ring(e), ([u, v]) => [d, u, v], {step: 1});
    g.mat('store/ink-black'); face(0, .0040); g.loft([ring(0).map(([u, v]) => [0, u, v]), ring(0).map(([u, v]) => [.0040, u, v])], {closeU: true, both: true}); face(.012, .0052);
    g.mat('store/enamel-white'); face(.005, .0046); face(.016, .0058); g.mat('store/ink-black'); line(g, text, 0, -h / 2, h, .0064);
  });
}
// Level rail from a to b on the deck, its bars with it: a dark rail, five bars, posts at `at`.
function wellRail(g, r, y) {
  const x0 = E.wall + .052, x1 = RAIL.x.at(-1), z = x => r.floor(x) + .004, slope = (z(x1) - z(x0)) / (x1 - x0);
  g.mat(DARK); g.mould(HAND, [[x0, y, z(x0) + RAIL.top], [x1 + .07, y, z(x1) + RAIL.top + slope * .07]], {step: .6});
  g.box([x1 + .068, y - .032, z(x1) + RAIL.top - .010], [x1 + .082, y + .032, z(x1) + RAIL.top + .042], {bevel: .012});
  g.mat(WHITE); for (const h of RAIL.bars) { g.tube([[x0, y, z(x0) + h], [x1, y, z(x1) + h]], RAIL.bar, 8); g.put('second/railEye', x0 - .002, y, z(x0) + h, 0); }
  for (const x of RAIL.x) g.put('second/stanchion',x, y, z(x), 0);
}
// The lid: from the wall down over the after edge of the well, its fascia in lengths, a row of small
// nails at the height of the deck, a cheek at each end.
function lid(g, r) {
  const {lid: L, wall} = E, w = 2.755, x0 = wall + .045, x1 = wall + L.out, z = r.floor(x1), up = z + L.up, brow = z + L.brow, foot = z + L.hang;
  g.mat(WHITE); g.quad([x1, -w, brow], [0, 2 * w, 0], [x0 - x1, 0, up - brow], {step: .4});
  g.quad([x1, -w, foot], [0, 2 * w, 0], [0, 0, brow - foot], {step: .4}); g.quad([x1, -w, foot], [-.05, 0, 0], [0, 2 * w, 0], {step: .6, back: true});
  for (const e of [-1, 1]) { g.fill([[x0, z], [x1, z + L.hang], [x1, brow], [x0, up]], ([x, h]) => [x, e * w, h], {step: .4, flip: e > 0});
    // A bead along the slope of the cheek.
    g.tube([[x0, e * w, up], [x1, e * w, brow]], .007, 6); }
  g.mat('store/ink-black'); for (const y of [-1.96, .20, 1.73]) g.box([x1, y - .0012, z + .012], [x1 + .0006, y + .0012, brow - .02], {skip: '-x'});
  g.mat(WHITE); for (let y = -w + .06; y < w; y += .105) kit.rivet(g, [x1, y, z + .006], [1, 0, 0], .0035, 5);
}

export function entrance(s, root) {
  const id = 'c-3lobby', key = 'second-lobby', r = roomOf(id), h = r.height, part = (name, title, more, draw) => s.part({id: key + name, name: title, parent: key, ...PHOTO, ...more}, draw), S = third.beamsOver(id).S;
  s.part({id: key, name: 'Third-class after entrance, C deck', parent: root, material: WHITE, ...sheetOf(r.d)});
  part('-floor', 'Linoleum in squares', {material: 'secondLino', note: 'The covering of the smoking room, squares of 9 in laid cornerwise. By this photograph alone they measure .211 to .218. Hue inferred.'}, g => floorIn(g, id, 'secondLino', {step: .38, uv: ([x, y]) => [(x + y) * Math.SQRT1_2, (y - x) * Math.SQRT1_2]}));
  part('-shell', 'Plating, beams and girder', {material: WHITE, note: 'Smooth white plate, its seams hardly seen; a riveted angle over the after wall; beams 10 in deep that look forward; one girder on the middle line that ends on the wall in a bracket. No rail along the walls. Titanic’s plan draws no window in the after wall nor the one beside the door to port: Olympic’s, sister. What stands forward of the picture is inferred.'}, g => {
    ceilingIn(g, id, WHITE, {step: .46, height: h - .004}); third.overhead(g, id); third.girders(g, id); third.lapped(g, id); third.makersWords(g, id);
    // What the list has besides (structure/under.mjs): three rivets low in each web, on the forward
    // face, toward the camera; the bars between beams; the knee under the end of the girder.
    const top = x => r.floor(x) + h - .004, of = (what, f) => items().filter(m => m.what === what && m.deck === 'B').forEach(f), down = m => { const b = items().filter(q => q.what === 'beam' && q.deck === 'B').reduce((p, q) => Math.abs(q.x - m.x) < Math.abs(p.x - m.x) ? q : p); return top(b.x) - b.path[0][2] - Math.max(...b.section.map(q => q[3])); };
    of('beam', b => { for (const q of b.heads ?? []) if (b.x > r.box[0] && b.x < r.box[2] - .08) kit.rivet(g, [b.x + S.thick, q.y, top(b.x) - S.deep + q.up], [1, 0, 0], HEADS.r, 8); });
    g.mat(WHITE); of('deck bar', m => { const [p, q] = m.path, d = down(m); g.box([p[0], p[1] - BARS.wide / 2, p[2] - BARS.deep / 2 + d], [q[0], p[1] + BARS.wide / 2, p[2] + BARS.deep / 2 + d], {step: .4, bevel: .003}); });
    of('girder knee', m => show(g, m, {move: ([x, y, z]) => [x, y, z + down(m)]}));
    { const x = E.wall + .05 + END.thick, z = top(E.wall) - S.deep - .114; for (const y of [-.06, .06]) for (const k of [.05, .15]) kit.rivet(g, [x, y, z - k], [1, 0, 0], .012, 6); }
    for (const W of lining(id, {height: h - .01})) onIt(g, W, () => {
      const aft = Math.abs(W.p[0] - W.q[0]) < .01 && W.p[0] < 18, side = Math.abs(W.p[1] - W.q[1]) < .01, Y = u => W.p[1] + W.e[1] * u, clear = (u, d) => !W.holes.some(o => u > o.a - d && u < o.b + d);
      wallFace(g, W, WHITE, {step: .42});
      // Dark skirting along the sides; the after wall goes down to a small white one.
      g.mat(side ? DARK : WHITE); for (const [a, b] of [0, ...W.holes.filter(o => o.lo < .1).flatMap(o => [o.a - .06, o.b + .06]), W.L].reduce((l, v, i, all) => (i % 2 ? l : [...l, [v, all[i + 1]]]), [])) if (b - a > .05) g.box([a, 0, 0], [b, .012, side ? .11 : .06], {bevel: .003, skip: '-y', step: .8});
      g.mat(WHITE);
      if (aft) {
        for (const y of SEAMS) { const u = (y - W.p[1]) / W.e[1]; g.box([u - .001, 0, E.lid.up + .02], [u + .001, .0022, W.h - .06], {skip: '-y', step: .8}); }
        // The angle shows below the foot of the first beam, which stands .1 before the wall.
        const t = h - S.deep - .008; g.box([0, 0, t - .070], [W.L, .010, W.h], {step: .8, skip: '-y'}); for (let u = .06; u < W.L; u += PITCH) kit.rivet(g, [u, .010, t - .034], [0, 1, 0], .011, 6);
      }
      // The frames that stiffen the walls at the sides: a white edge at each, rivets beside it.
      if (side) for (const f of between(E.wall + .3, 22.8)) { const u = (f.x - W.p[0]) / W.e[0]; if (!clear(u, .05)) continue; g.box([u - .005, 0, .11], [u + .005, .075, W.h - .02], {step: .8, skip: '-y'}); g.box([u, 0, .11], [u + .075, .010, W.h - .02], {step: .8, skip: '-y'}); if (f.x > 17.9) for (let z = .24; z < W.h - .1; z += .115) kit.rivet(g, [u + .045, .010, z], [0, 1, 0], .009, 6); }
      for (const o of W.holes) {
        if (o.round) third.portRing(g, o, WHITE);
        else if (o.type === 'window') roundWindow(g, o);
        else { const port = Y((o.a + o.b) / 2) > 0, wood = aft && port ? DARK : WHITE; doorway(g, o, {wood, field: wood, trim: WHITE, arch: .04}); if (aft) plateOver(g, o, port ? 'SMOKING ROOM' : '3RD CLASS GENERAL ROOM'); }
      }
    });
    lid(g, r);
  });
  part('-posts', 'Posts', {material: WHITE, note: 'Round, their heads flattened and held to the web of the girder by two rivets. On 123A and 120A.'}, g => { for (const p of pillarsOn('C', r.box[0], r.box[2]).filter(p => Math.abs(p.y) < .1)) { const k = p.size.d / .08; g.put('second/thinPost', p.x, p.y, r.floor(p.x), 0,{scale: [k, k, (h - .024 - S.deep) / 2.4]}); } });
  part('-rails', 'Rails round the well', {material: WHITE, note: 'Five level bars through white stanchions, a dark rail on top, fast to the after wall. The forward side of the well is open to the stairs.'}, g => { for (const e of [-1, 1]) wellRail(g, r, e * RAIL.y); });
  part('-lights', 'Lamps', {material: 'store/enamel-white', evidence: 'RMG 20508', note: 'Bare bulbs between the beams. Two are seen, to starboard over 121A and to port over 122A; the others go on in the same step (inferred).'}, g => {
    const F = between(E.wall, r.box[2]).map(f => f.x); for (const [i, y] of [[1, 1.75], [3, -1.35], [4, 1.75], [6, -1.35], [7, 1.75]]) { if (!F[i + 1]) continue; const x = (F[i] + F[i + 1]) / 2, z = r.floor(x) + h - .004; g.put('second/bulb', x, y, z, 0); g.lamp([x, y, z - .11], [1, .77, .49], 6.5, .03); }
  });
}

// The handrails of the flight from D: dark rail on white stanchions with a bent foot at the edge of
// the well, one thin bar below. F = {x0, z0, x1, z1} of the flight, foot and head.
export function stairRails(g, {x0, z0, x1, z1}, ys = STAIR.y) {
  const slope = (z1 - z0) / (x1 - x0), at = (x, up) => z1 + up - slope * (x1 - x), low = x0 + .30;
  for (const y of ys) {
    g.mat(DARK); g.mould(HAND.map(([a, b]) => [a * .92, b]), [[low - .12, y, at(low - .12, STAIR.top)], [x1 + .05, y, at(x1 + .05, STAIR.top)]], {step: .6});
    g.mat(WHITE);
    // Head: from the edge of the deck outward over the first step, upright, then into the rail.
    g.tube([[x1 + .05, y, z1 + .004], [x1 + .045, y, z1 + .07], [x1 + .012, y, z1 + .15], [x1, y, z1 + .22], [x1, y, z1 + STAIR.top - .02]], .020, 10);
    for (const z of [STAIR.bar, .19]) g.at(place(x1, y, z1 + z), () => g.turn([[.020, -.034], [.030, -.014], [.032, 0], [.030, .014], [.020, .034]], 12));
    for (const x of [mix(low, x1, .5), low]) { g.tube([[x, y, at(x, -.06)], [x, y, at(x, STAIR.top - .01)]], .018, 10); g.at(place(x, y, at(x, STAIR.bar)), () => g.turn([[.018, -.03], [.028, 0], [.018, .03]], 10)); }
    g.tube([[low, y, at(low, STAIR.bar)], [x1, y, at(x1, STAIR.bar)]], .009, 8);
  }
}
