// The far face of a door that a room with a maker of its own draws from inside. The page draws no
// face from behind, and cabins.mjs leaves such doors to their maker: from the passage C-55 and C-57
// were holes with the back of their own panelling in them (board #3719), and so were some hundred more.
// The far side gets the face its neighbours have: the kinds of door of cabins.mjs, by the same rule.
//
// In the frame of the maker's wall: x along it, y into his room, z up. The middle of the wall is at `line`.
import {deckZ, plan} from './plan.mjs';
import {claimed} from './claims.mjs';
import {exposed, inPorch} from './air.mjs';
import {HEAD, PHOTO_WALLS, moulding} from './panels.mjs';
import {doorGear} from './trades/door-gear.mjs';
import {at as roomAt, doorClass} from './cabins.mjs';
import {through} from './core.mjs';
import {freeEdge} from './free-edge.mjs';

const T = .02, LOOKS = {
  first: PHOTO_WALLS ? ['store/enamel-white', 'smooth', 'first'] : ['steelWhite', 'panel', 'first'], second: ['steelWhite', 'panel', 'second'], third: ['steelWhite', 'board', 'third'],
  oak: ['oak', 'panel', null], steel: ['steelWhite', 'steel', null], weather: ['teakTrim', 'panel', null],
};
// The look of the far side of a door at `x` of this frame, or null where a maker's room lies there too: he draws his own.
export function farSide(g, x, line) {
  let p = [x, line - .4, 0]; for (let i = g.stack.length - 1; i >= 0; i--) p = through(g.stack[i], p);
  const d = Object.keys(plan.houses).reduce((a, b) => Math.abs(deckZ(b, p[0]) - p[2]) < Math.abs(deckZ(a, p[0]) - p[2]) ? b : a), r = roomAt(d, p[0], p[1]);
  if (r && claimed.has(r.id)) return null;
  if ((!r || r.noWalls) && (exposed(d, p[0], p[1]) || inPorch(d, p[0], p[1]) || d === 'boat' && !r)) return 'weather';
  const {oak, steel, c} = doorClass(r ? [r] : [], d, p[0]); return oak ? 'oak' : steel ? 'steel' : LOOKS[c] ? c : 'third';
}
const box = (g, x0, y0, z0, x1, y1, z1, bevel = .003, more) => g.box([x0, y0, z0], [x1, y1, z1], {bevel, skip: '+y', ...more});
// Posts and head on the far side, round an opening from a to b, h high.
export function backFrame(g, look, a, b, h, line, to = line) {
  if (!look) return; const m = g.material, own = look === 'first' && PHOTO_WALLS, J = own ? .075 : .055, up = own ? HEAD : J - .005, y = line - (own ? .057 : .062); g.mat(LOOKS[look][0]);
  box(g, a - J, y, 0, a + .004, to, h + up); box(g, b - .004, y, 0, b + J, to, h + up); box(g, a + .004, y, h - .004, b - .004, to, h + up); g.material = m;
}
// For a leaf one sees through: what `draw` gives it on this side, turned round to the other. `line` is the plane between.
// What stands at a comes to b there, so a knob has to be drawn at the opposite edge.
export const turned = (g, a, b, line, draw) => g.at({X: [-1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [a + b, 2 * line, 0], flip: false}, draw);
// The face of one leaf, from a to b: inside the maker's g.leaf, so that it moves with his. `to`: the back
// of his half. `free`: the edge with the handle, a or b; of a single leaf it follows from the plans.
export function backFace(g, look, a, b, h, line, {to = line, free = freeEdge(g, a, b, line)} = {}) {
  if (!look) return; const m = g.material, step = g.step, [mat, style, gear] = LOOKS[look], y = line - T, z0 = .002 /* with .01 the sun of the cabin made a bright line under C-55 */, z1 = h - .006; g.mat(mat); g.step = 9;
  // The front of a plain leaf, with points enough for the light, in the place of the face of the box. With that face .6 mm behind
  // it the card could not tell the two apart from two metres off, and the light changed over along hard lines (31 December).
  // It stays .6 mm before `y`: on y itself the doors of B-52 and B-54 lay just .12 from the box of their room, where scene.wgsl
  // (around, `least`) stops counting a face to a room, and every other pixel mirrored the cabin.
  const front = y - .0006, L = ([s, v]) => [s, front, v], flat = (lo, hi) => g.fill([[a + .003, lo], [b - .003, lo], [b - .003, hi], [a + .003, hi]], L, {step: 1, cols: [a + .03, a + .12, b - .12, b - .03], rows: [.15, .76, 1, 1.38, hi - .12, hi - .04].filter((v, i, l) => v > lo + .02 && v < hi - .02 && (!i || v > l[i - 1]))});
  if (style === 'panel') {
    const st = Math.min(.1, (b - a) * .2), zs = [[z0, .2], [.86, .98], [z1 - .11, z1]]; box(g, a, y, z0, a + st, to, z1); box(g, b - st, y, z0, b, to, z1); for (const [u, v] of zs) box(g, a + st, y, u, b - st, to, v);
    for (const [u, v] of [[.2, .86], [.98, z1 - .11]]) { g.quad([a + st, y + .013, u], [b - a - 2 * st, 0, 0], [0, 0, v - u], {step: .3}); box(g, a + st + .05, y + .004, u + .05, b - st - .05, y + .013, v - .05, .006, {grain: 2}); } // the grain of a field stands, also where the leaf is broad
  } else {
    box(g, a, front, z0, b, to, z1, .003, {skip: '+y-y'}); flat(z0 + .003, z1 - .003);
    if (style === 'smooth') for (const [lo, hi] of [[.16, .81], [1.04, Math.min(1.86, z1 - .13)]]) moulding(g, off => ([s, v]) => [s, y - off, v], [1, 0], [0, -1], a + .11, b - .11, lo, hi, .014, {wide: .014, out: .005});
    if (style === 'board') for (const z of [.18, 1, 1.75]) box(g, a + .02, y - .014, z, b - .02, y, z + .1, .004);
    if (style === 'steel') for (const z of [.35, 1, 1.65]) box(g, a + .03, y - .012, z, b - .03, y, z + .05, .004);
  }
  // Lock and handle of cabins.mjs: made for a leaf about y 0 with its free edge at +x; where that is at -x, turned round.
  const flip = free === a, at = flip ? {X: [-1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [a, line, 0], flip: false} : {X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [b, line, 0], flip: false};
  if (gear) g.at(at, () => doorGear(g, gear, 0, T, flip ? 1 : -1));
  else { g.mat('brass'); const k = free === a ? a + .05 : b - .05; g.tube([[k, y, .98], [k, y - .03, .98], [k, y - .055, .98]], u => u < .4 ? .008 : .022, 8, {caps: true}); box(g, k - .02, y - .004, .9, k + .02, y, 1.06, .001); }
  g.material = m; g.step = step;
}
