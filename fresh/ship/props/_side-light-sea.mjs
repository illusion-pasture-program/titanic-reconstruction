// The side lights as the sea sees them: what shows through the round hole in the plate
// and no more. The gear inside is hidden from there by the dark glass, and from the
// rooms by their lining. Sizes from the objects themselves, so both sides agree.
//
//   seaForms(L, paint)   {near, plain, far} for ports() in underwater.mjs; L of lightOf()
//   uncut(L)             the same for a light where the skin has no hole yet (the counter)
//
// Axes of the objects: x inboard, x 0 a plate's thickness behind the outer face.
import {PLATE} from '../structure/lights.mjs';
import {sizes, lathe, flat, TAU, DARK, IRON} from './_side-light.mjs';
import {outline, HOLE, IN, OUT, CLEAR, HOLDER, BODY} from './side-light-pivot.mjs';
import {pane as rounded, WINDOW, LID} from './side-window.mjs';

const FRONT = -PLATE + .004, circle = (r, n) => Array.from({length: n}, (_, i) => { const t = (i + .5) / n * TAU; return [r * Math.cos(t), r * Math.sin(t)]; });
// A flat face that looks out to sea. For glass, `hole`: half breadth and half height of the
// hole before it, so that the shader can let the hole cut what the glass mirrors.
function sheet(g, mat, x, ring, hole) { g.mat(mat); const v = ring.map(([y, z]) => g.vertex([x, y, z], [-1, 0, 0], hole ? [y / hole[0] / 2 + .5, z / hole[1] / 2 + .5] : [y, z])); for (let i = 2; i < v.length; i++) g.tri(v[0], v[i], v[i - 1]); }
const glassIn = paint => paint === 'white' ? 'portWhite' : 'portOutside'; // it mirrors the wall of its hole: palette/ship.mjs
const ROUND = [HOLE - .012, HOLE - .012], square = (w, h) => [w * .71, h * .71]; // the ring round a square hole: its corners stay open
const loft = (g, rows) => { const R = rows.map(([x, r]) => r.map(([y, z]) => [x, y, z])); g.loft(R, {closeU: true, creaseRow: rows.map((_, i) => i).slice(1, -1), ...flat(R)}); };

// The frame of a large light of D as the sea sees it has the tone of the black side beside it,
// in the black strake and in the white one: H1502, Olympic, x 190 to 198, nine times enlarged.
// Dark bronze lay as a black ring round a pale pane, and the pane's outline was all one saw.
const FACE = 'black';
// The outline of a pane from 15 m on: never more than SMOOTH from the true one, which is some
// quarter of a dot at that distance on a screen. Eight points stood .02 off, and looked it.
export const SMOOTH = .004;
const chords = (arc, r, off) => Math.ceil(arc / (2 * Math.acos(1 - off / r)));
export const paneOf = (L, off = SMOOTH) => {
  if (L.pattern === 'pivot') return outline(CLEAR, chords(Math.PI - 2 * Math.acos(CLEAR[0] / CLEAR[1]), CLEAR[1], off), 1);
  const r = sizes(L.pattern, L.d).glass; return circle(r, chords(TAU, r, off));
};
function near(g, L, paint) {
  if (L.pattern === 'pivot') {
    const m = 8, k = 4, [I, H, B] = [CLEAR, HOLDER, BODY].map(o => outline(o, m, k)), round = r => H.map(([y, z]) => { const q = r / Math.hypot(y, z); return [y * q, z * q]; });
    g.mat(FACE);
    // Ring in the hole and the wall of the casing, then the holder with its glass.
    loft(g, [[OUT, B], [.010, B], [.010, round(HOLE - .012)], [FRONT, round(HOLE - .009)], [FRONT, round(HOLE - .002)], [0, round(HOLE - .002)]]);
    loft(g, [[IN + .010, I], [IN + .003, I], [IN + .003, H], [OUT, H]]);
    const z = Math.sqrt(BODY[1] ** 2 - BODY[0] ** 2) - .004; g.box([IN - .008, -BODY[0] - .003, -z], [IN - .001, -.263, z]);
    return sheet(g, glassIn(paint), IN + .008, I, ROUND);
  }
  if (L.pattern === 'window') {
    const {w, h, r} = WINDOW, ring = e => rounded(w + 2 * e, h + 2 * e, Math.max(.008, r + e), 3);
    g.mat(DARK); loft(g, [[.026, ring(-.040)], [.022, ring(-.040)], [.022, ring(-.012)], [FRONT, ring(-.012)], [FRONT, ring(-.002)], [0, ring(-.002)]]);
    return sheet(g, glassIn(paint), .024, ring(-.039), square(w, h));
  }
  if (L.pattern === 'flush') {
    const {w, h, r, joint, eye} = LID, ring = e => rounded(w + 2 * e, h + 2 * e, r + e, 3), lid = ring(-joint), hole = lid.map((_, i) => { const t = (i + .5) / lid.length * 2 * Math.PI; return [eye * Math.cos(t), eye * Math.sin(t)]; }); // even steps; on the lines to the lid's points the eye was square
    // A row close to the edge keeps the shade of the joint from running out over the lid.
    const inner = ring(-joint - .012), mid = ring(-.055); g.mat(paint); loft(g, [[-.003, hole], [-PLATE, hole], [-PLATE, mid], [-PLATE, inner], [-PLATE, lid], [0, lid]]);
    sheet(g, 'store/rubber-black', .001, ring(.030)); return sheet(g, 'hullGap', -.004, hole); // black in H1502 and st0406, though the lid is as grey as the side
  }
  const c = sizes(L.pattern, L.d), n = L.d > .4 ? 24 : 18;
  g.mat(c.iron ? IRON : DARK); lathe(g, [[c.bore, c.x0], [c.bore, FRONT], [c.rim, FRONT], [c.rim, 0]], n);
  g.mat(DARK); lathe(g, [[c.glass, c.x0 + .006], [c.glass, c.x0], [c.bore + .001, c.x0]], n);
  sheet(g, glassIn(paint), c.x0 + .0045, circle(c.glass + .001, n), [c.bore, c.bore]);
}
// From 15 m the edge of the hole is the plate's own; behind it a dull disc and the dark
// glass on it, twelve triangles. The discs run on behind the plate: seen from the side
// the hole then cuts them off, which is the crescent of shadow in st0406.
function plain(g, L, paint) {
  if (L.pattern === 'pivot') { sheet(g, FACE, IN + .004, circle(HOLE + .06, 6)); return sheet(g, glassIn(paint), IN + .002, paneOf(L), ROUND); }
  if (L.pattern === 'window') { sheet(g, DARK, .026, rounded(L.w + .06, L.h + .06, .001, 1).filter((_, i) => i % 2 === 0)); return sheet(g, glassIn(paint), .024, rounded(L.w - .078, L.h - .078, .001, 1).filter((_, i) => i % 2 === 0), square(L.w, L.h)); }
  if (L.pattern === 'flush') { // its joint, a thin dark outline still at 30 m (st0406, 168.65), then the lid and its eye
    sheet(g, 'store/rubber-black', -PLATE - .006, rounded(L.w + .03, L.h + .03, L.r + .015, 2)); sheet(g, paint, -PLATE - .008, rounded(L.w - .012, L.h - .012, L.r - .006, 2)); return sheet(g, 'hullGap', -PLATE - .010, circle(LID.eye, 8));
  }
  const c = sizes(L.pattern, L.d); sheet(g, DARK, c.x0 + .002, circle(c.R + .04, 8)); sheet(g, glassIn(paint), c.x0, paneOf(L), [c.bore, c.bore]);
}
// From 60 m four triangles: the glass, or the lid alone.
function far(g, L, paint) {
  if (L.pattern === 'flush') return sheet(g, paint, -PLATE - .008, rounded(L.w + .03, L.h + .03, .001, 1).filter((_, i) => i % 2 === 0));
  if (L.w) return sheet(g, glassIn(paint), .024, rounded(L.w + .04, L.h + .04, .001, 1).filter((_, i) => i % 2 === 0), square(L.w, L.h));
  sheet(g, glassIn(paint), L.pattern === 'pivot' ? IN : .035, circle(L.d / 2 * 1.16 + .02, 6), [L.d / 2, L.d / 2]);
}
export const seaForms = (L, paint) => ({near: g => near(g, L, paint), plain: g => plain(g, L, paint), far: g => far(g, L, paint)});
// No hole to look through: the glass lies on the skin, and the shader draws its depth.
export function uncut(L) {
  const lay = (g, M) => { const at = -PLATE - .012, r = (L.d ?? .4) / 2, v = circle(r, M); g.mat('portDrawn'); const p = v.map(([y, z]) => g.vertex([at, y, z], [-1, 0, 0], [y / r * .5 + .5, z / r * .5 + .5])); for (let i = 2; i < M; i++) g.tri(p[0], p[i], p[i - 1]); };
  return {near: g => lay(g, 28), plain: g => lay(g, 12), far: g => lay(g, 6)};
}
