// The shells of the great galley on D, the pantries beside it and the galley of the restaurant:
// walls, floor and lamps. What stands in them is trades/galleys.mjs; their deckheads are the bare
// steel of trades/ceilings.mjs, as BL24990/038 shows it in a pantry of Olympic.
//
// White painted plate, in the galleys with a dark foot to 1.2, and tiles in two tones on the floor:
// pictures of galleys of other ships (Empress of Asia, Balmoral Castle; runs/gaps-wash.json).
import {inside, roomOf, sheetOf} from '../plan.mjs';
import {hang} from '../bare-steel.mjs';
import {SB, doorway, floorIn, lining, mix, onIt, panes, reveal, run, wallFace, wallFrame} from './second-parts.mjs';
import {fill, openings} from '../lights-inside.mjs';
import {airy} from '../lamp-air.mjs';

// The ways to the saloon are one room with the pantries: the plan data has a wall where the
// counters stand, and the picture looks across them.
const PAIR = {'d-pantry1-port': 'd-pantry-door-1', 'd-pantry-door-1': 'd-pantry1-port', 'd-pantry1-starboard': 'd-pantry-door--1', 'd-pantry-door--1': 'd-pantry1-starboard'};
export const rooms = ['d-galley', 'd-pantry1-port', 'd-pantry1-starboard', 'd-pantry2', 'b-restaurant-galley', 'd-pantry-door-1', 'd-pantry-door--1'];
const NAME = {'d-galley': 'First- and second-class galley', 'd-pantry1-port': 'First-class pantry, port', 'd-pantry1-starboard': 'First-class pantry, starboard', 'd-pantry2': 'Second-class pantry', 'b-restaurant-galley': 'Restaurant galley', 'd-pantry-door-1': 'Way to the saloon, port', 'd-pantry-door--1': 'Way to the saloon, starboard'};
const WALL = 'store/gloss-white', FOOT = 'store/grey-paint', DADO = 1.2, KITCHEN = /galley/;

export function kinds() {} // the forms of the plant are props/galley-*.mjs

// The stretches of a wall frame that are really there.
export function real(W, id) {
  const other = PAIR[id] && roomOf(PAIR[id]).ring; if (!other || W.shell) return [W];
  const n = Math.max(1, Math.round(W.L / .05)), there = i => { const s = (i + .5) * W.L / n; return !inside(other, W.p[0] + W.e[0] * s + W.e[1] * .16, W.p[1] + W.e[1] * s - W.e[0] * .16); }, out = [];
  for (let i = 0; i < n; i++) if (there(i)) { let j = i; while (j < n && there(j)) j++; const a = i * W.L / n, b = j * W.L / n; if (b - a > .12) {
    const at = s => [W.p[0] + W.e[0] * s, W.p[1] + W.e[1] * s], r = roomOf(id), {frame, L, p, q, z0, holes, h, ...more} = W; void frame; void L; void p; void q; void z0;
    out.push(wallFrame(at(a), at(b), r.floor(at(a)[0]), r.floor(at(b)[0]), h, {...more, holes: holes.map(o => ({...o, a: Math.max(.02, o.a - a), b: Math.min(b - a - .02, o.b - a)})).filter(o => o.b - o.a > .15)}));
  } i = j; }
  return out;
}

export function draw(s, root) {
  for (const id of rooms) {
    const r = roomOf(id), key = `second-${id}`, h = r.height, [x0, y0, x1, y1] = r.box, kitchen = KITCHEN.test(id);
    s.part({id: key, name: NAME[id], parent: root, material: WALL, ...sheetOf(r.d)});
    s.part({id: key + '-shell', name: 'Walls and floor', parent: key, material: WALL, evidence: `Outline from the plans; Historic England BL24990/038, pantry of Olympic, for bare white steel; ${SB}, galley notes`, status: 'inferred', note: 'Painted steel walls after the pantry of the sister ship and galleys of other ships. The dark foot of the walls and the floor of tiles in two tones are of other ships: Empress of Asia (RMG 20455) and Balmoral Castle (RMG 20344).'}, g => {
      floorIn(g, id, 'galleyTileDark' /* one tile for pantry and kitchen: they lie side by side, and only the pantry's is photographed */, {step: .5});
      for (const whole of lining(id)) for (const W of real(whole, id)) onIt(g, W, () => {
        const lights = W.shell ? openings(W.d, W.p, W.q, [-W.e[1], W.e[0]], r.floor, {hi: W.h - .06}) : [], F = {...W, holes: [...W.holes, ...lights]};
        if (kitchen) { wallFace(g, F, FOOT, {hi: DADO, step: .5}); wallFace(g, F, WALL, {lo: DADO, step: .5}); } else wallFace(g, F, WALL, {step: .5});
        g.mat('store/iron-japanned'); run(g, W, [[.012, 0], [.012, .10], [.006, .11], [0, .11]], 0);
        for (const o of W.holes) { if (o.type === 'window') { reveal(g, o, .05, 'secondWhite'); panes(g, o.a, o.b, o.lo, o.hi, 2, 2); } else if ((o.o ?? o).type === 'loading') reveal(g, o, .05, 'secondWhite'); /* open: the round stair, or the hatch of a lift, trades/ways.mjs */ else doorway(g, o, {wood: 'secondWhite', field: 'secondWhite', trim: 'secondWhite', arch: .06}); }
        for (const o of lights) fill(g, o, {mat: 'secondWhite'});
      });
    });
    // The bulb belongs to `lower`, which a draft or a test may leave out.
    if (s.kinds?.byId.has('kind/lower/bulb')) s.part({id: key + '-lights', name: 'Lamps', parent: key, material: 'store/enamel-white', evidence: 'Historic England BL24990/038: bare bulbs in white holders on short rods', status: 'sister', ship: 'Olympic', note: 'Number and place inferred.'}, g => {
      const nx = Math.max(1, Math.round((x1 - x0) / 3.4)), ny = Math.max(1, Math.round((y1 - y0) / 3.2));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = mix(x0, x1, (i + .5) / nx), y = mix(y0, y1, (j + .5) / ny); if (!inside(r.ring, x, y)) continue;
        const free = (u, v) => airy(u, v, r.floor(u) + h), first = hang(r.d, r, x, y, free), q = first.stuck ? hang(r.d, r, x, y) : first, z = r.floor(q.x) + h - q.drop; g.put('lower/bulb', q.x, q.y, z, 0); g.lamp([q.x, q.y, z - .10], [1, .80, .54], 6, .04, {joint: [q.x, q.y, z]});
      }
    });
  }
}
