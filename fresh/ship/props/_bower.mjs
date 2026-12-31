// The bower anchors: "Hall's latest patent", N. Hingley & Sons, 7 3/4 tons. Another pattern than the centre
// anchor of 15 1/2 tons on the deck (_anchor-hall.mjs), which has slab palms. Evidence, sizes: crew/props/anchor-bower-port.md
//
// The head is one casting and is drawn from one solid (crew/props/anchor-bower-port/scripts/cast.py writes
// _bower-cast.json): near, plain and far are that solid thinned, so outline and tone agree at every distance.
// Axes: z up the shank from the pin, y along the pin, x to the side the arms swing to.
import {readFileSync} from 'node:fs';
import {add, sub, mul, dot, cross, unit, mix} from '../core.mjs';
import {works} from '../works.mjs';
import {D, link} from './_anchor-hall.mjs';

const RAD = Math.PI / 180, IRON = 'store/black-paint-cast', range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
let store; export const cast = () => store ??= JSON.parse(readFileSync(new URL('./_bower-cast.json', import.meta.url)));

// How the port bower was housed, in the ship's axes: the pin, the way of the shank, the side the arms swing to and
// how far. From st0074 and st0139, whose cameras stand on her side lights (scripts/lie.py); starboard is its mirror.
export const LIE = {pin: [254.555, 2.14, 20.013], shank: [-.303, -.141, .943], out: [.147, .97, .193], lies: 21.8};
export const EYE = 3.25;
// Titanic's own gear between shank and cable, as it hung in the air at Queenstown on 11 April 1912 (kept: side-anchors/
// queenstown): the anchor's shackle, one stud link a third larger than the cable's, a shackle with its bolt to the cable, and
// the cable. No swivel. Sizes against the cable's links in that picture, +- .03.
export const GEAR = {shackle: {in: .42, d: .125}, big: {d: 1.3 * D, long: 7.8 * D, wide: 4.7 * D}, join: {in: .46, d: 1.35 * D}};
// Where the gear turns out of the line of the shank into that of the pipe, and where the cable begins.
export const PIPE_AT = [253.64, 1.78, 24.45];
const line = side => { const Z = unit([LIE.shank[0], side * LIE.shank[1], LIE.shank[2]]), at = [LIE.pin[0], side * LIE.pin[1], LIE.pin[2]], bend = add(at, mul(Z, EYE + GEAR.shackle.in)), way = unit(sub([PIPE_AT[0], side * PIPE_AT[1], PIPE_AT[2]], bend)); return {at, Z, bend, way}; };
export const cableEnd = side => { const {bend, way} = line(side); return {p: add(bend, mul(way, GEAR.big.long - 2 * GEAR.big.d + GEAR.join.in)), way, bolt: unit(sub(across(side), mul(way, dot(across(side), way))))}; };      // `bolt`: how the last bolt lies
const across = side => cross(line(side).Z, [LIE.out[0], side * LIE.out[1], LIE.out[2]]);

const HALF = z => mix(.158, .138, z), EDGE = .034;      // the shank: square, drawn in a little, its corners taken off
export function bower(side) {
  // The object stands with x square off the side, so that it turns about the upright like every other.
  const turn = Math.atan2(LIE.out[1], LIE.out[0]), c = Math.cos(turn), s = Math.sin(turn), own = ([x, y, z]) => unit([x * c + y * s, side * (-x * s + y * c), z]);
  const Z = own(LIE.shank), o = own(LIE.out), X = unit(sub(o, mul(Z, dot(o, Z)))), Y = cross(Z, X), at = [0, 0, 0], a = LIE.lies * RAD;
  const arms = {X: sub(mul(X, Math.cos(a)), mul(Z, Math.sin(a))), Y, Z: add(mul(Z, Math.cos(a)), mul(X, Math.sin(a))), o: at, flip: false};
  const W = works({
    driver: {part: 'arms', unit: 'degrees', from: -45 - LIE.lies, to: 45 - LIE.lies, rest: 0, secs: 6, by: 'their own weight, or the ground they bite into; stops at 45 degrees either way'},
    parts: {arms: {turn: Y, at}}, links: [], touch: [['arms', 'frame', 'the shank turns on its pin in the head', {at, r: .62}]], ends: {arms: [-45 - LIE.lies, 45 - LIE.lies]},
  });
  const draw = (g, p) => {
    const form = p.with.form, far = form === 'far', near = form === 'near', seg = far ? 8 : near ? 24 : 14;
    p.move('arms', () => g.at(arms, () => { g.mat(IRON); lay(g, cast().forms[form]); }));
    g.at({X, Y, Z, o: at, flip: false}, () => {
      g.mat(IRON); shank(g, near, far, seg);
      if (!far) bow(g, {o: [0, 0, EYE], Z: [0, 0, 1], Y: [0, 1, 0]}, GEAR.shackle, HALF(1) + .03, near);
    });
    if (far) return;
    // The rest hangs in the line of the pipe: the link square to the shackle, the joining shackle square to the link.
    const G = own(line(1).way), P = mul(Z, EYE + GEAR.shackle.in), U = unit(sub(Y, mul(G, dot(Y, G)))), V = cross(G, U), b = GEAR.big, mid = add(P, mul(G, b.long / 2 - b.d));
    g.at({X: G, Y: V, Z: cross(G, V), o: mid, flip: false}, () => link(g, {...b, arc: near ? 10 : 5, ring: near ? 14 : 8}));
    const end = add(P, mul(G, b.long - 2 * b.d + GEAR.join.in)); bow(g, {o: end, Z: mul(G, -1), Y: U}, GEAR.join, 1.15 * D, near, true);
  };
  return {works: W, draw};
}

// Laid flat on by the side a face looks to: the paint and its brush marks keep their size all over.
export function lay(g, {at, n, t}) {
  const seen = new Map(), corner = (i, k) => { const key = i * 3 + k; if (!seen.has(key)) { const p = at[i], [u, v] = [[1, 2], [0, 2], [1, 0]][k]; seen.set(key, g.vertex(p, unit(n[i]), [p[u], p[v]])); } return seen.get(key); };
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i], t[i + 1], t[i + 2]], f = cross(sub(at[b], at[a]), sub(at[c], at[a])).map(Math.abs), k = f[0] >= f[1] && f[0] >= f[2] ? 0 : f[1] >= f[2] ? 1 : 2;
    g.tri(corner(a, k), corner(b, k), corner(c, k));
  }
}

function shank(g, near, far, seg) {
  // A bar with its corners taken off, their edges worn round: each corner is a short arc.
  const m = near ? 4 : far ? 1 : 2, ring = (h, z) => [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].flatMap(([x, y, a]) => range(a, a + 90, m).map(t => [x * (h - EDGE) + EDGE * Math.cos(t * RAD), y * (h - EDGE) + EDGE * Math.sin(t * RAD), z]));
  g.loft([.10, .8, 1.6, 2.4, EYE - .02].filter((_, i) => !far || i % 4 === 0).map(z => ring(HALF(z / EYE), z)), {closeU: true, crease: 50});
  // Its head, round about the bolt of the shackle, with the forging's shoulders.
  const w = HALF(1), r = w + .022, bar = (len, q, z) => g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [0, -len, z], flip: false}, () => g.turn([[.0005, 0], [q - .02, 0], [q - .006, .006], [q, .02], [q, 2 * len - .02], [q - .006, 2 * len - .006], [q - .02, 2 * len], [.0005, 2 * len]], seg, {crease: 40}));
  bar(w, r, EYE);
  // The foot in the crown: a round knuckle, and the pin that carries the head.
  if (!far) { bar(.158, .158, 0); bar(.335, .085, 0); }
}

// A shackle: its bolt lies along Y through `o`, its bow stands up along Z, `inside` high from the bolt to the inner side of
// the bow. `free`: the bolt carries a link, so `o` is where that link's iron bears on it.
function bow(g, {o, Z, Y}, {in: inside, d}, half, near, free) {
  const X = cross(Y, Z), w = half + d / 2, seg = near ? 14 : 8, arc = near ? 12 : 6, low = free ? -d * .5 : 0, straight = Math.max(.02, inside - w * .92);
  g.at({X, Y, Z, o, flip: false}, () => {
    g.tube([[0, -w, low], [0, -w, straight * .5], ...range(180, 0, arc).map(a => [0, w * Math.cos(a * RAD), straight + (inside + d / 2 - straight) * Math.sin(a * RAD)]), [0, w, straight * .5], [0, w, low]], d / 2, seg);
    const across = (y0, y1, r, soft) => g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [0, y0, low], flip: false}, () => g.turn([[.0005, 0], [r - soft, 0], [r, soft], [r, y1 - y0 - soft], [r - soft, y1 - y0], [.0005, y1 - y0]], seg));
    for (const s of [-1, 1]) across(Math.min(s * (w - d * .52), s * (w + d * .56)), Math.max(s * (w - d * .52), s * (w + d * .56)), d * .98, .018);       // the eyes
    across(-w - d * .64, w + d * .64, d * .50, .010);      // the bolt
  });
}

export const bowerDef =side => ({
  ...bower(side), status: 'photograph', mount: 'floor', wear: 1, material: IRON, up: 0, budget: 8000, options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 14, budget: 26000}, far: {with: {form: 'far'}, at: 90, budget: 1700}},
  name: `anchor-bower-${side > 0 ? 'port' : 'starboard'}`, label: `Bower anchor, 7¾ tons, ${side > 0 ? 'port' : 'starboard'}`,
  evidence: 'Shipbuilder 1911, p0330 (maker, pattern, weight, cable); rigging plan of ship no. 401 (outline of head, arms and palms); st0074 and st0139 (Titanic, port, housed: how it lay); st0188 (from ahead); Hingley\'s advertisement 1911 and the works postcard; Mauretania\'s bower and the anchor in Olympic\'s slip, of the same pattern (relief, crown, bolts, shackle)',
});
