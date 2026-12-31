// Parts that the switches and bell pushes of the cabins have in common: a turned block, the
// domed cover of a tumbler switch with its lever, the china base of a second-class switch, the
// mouth and button of a push, a socket for two pins, a screw head. crew/props/switch-door.md.
// All stand on the plane x = `x`, their middle at (y, z), and look along +x.
import {place} from '../core.mjs';
import {range, slab, turned} from '../trades/lower-kit.mjs';

export const FIGS = 'Shipbuilder 1911, Figs 107, 108, 109 and 111, first-class cabins of Olympic';
export const E89 = 'RMG 20503 and 20504 (Harland & Wolff), Olympic, second-class staterooms E 89 and E 90';
export const sides = (form, a, b, c) => form === 'near' ? a : form === 'far' ? c : b;

// A flat round block, chamfered: wood or china.
export const block = (g, mat, x, y, z, r, t, n) => { g.mat(mat); turned(g, x, y, z, [[r, 0], [r, t * .55], [r * .93, t], [.0004, t]], n); };
export const screw = (g, mat, x, y, z, r = .0032, n = 8, turn = .4) => { g.mat(mat); turned(g, x, y, z, [[r, 0], [r * .8, r * .35], [.0002, r * .5]], n); if (n > 7) { const c = Math.cos(turn) * r * .8, s = Math.sin(turn) * r * .8, d = r * .52; g.mat('store/iron-japanned'); g.quad([x + d, y - c + s * .14, z - s - c * .14], [0, 2 * c, 2 * s], [0, -s * .28, c * .28]); } };

// Tumbler switch: a dome of metal or china with a slot, and in it a lever with a ball on its end.
// `move(name, draw)` when the lever is to turn; `name` its part.
export function tumbler(g, {cover, lever = 'store/nickel-plate', x, y, z, r = .026, form, move, name = 'lever', down = true}) {
  const n = sides(form, 20, 10, 5), h = r * .72; g.mat(cover);
  turned(g, x, y, z, form === 'far' ? [[r, 0], [r * .7, h * .8], [.0004, h]] : [[r * 1.06, 0], [r * 1.06, .0022], [r * .98, .0036], ...range(.12, 1.2, form === 'near' ? 7 : 3).map(a => [r * .97 * Math.cos(a), .0036 + (h - .0036) * Math.sin(a) / Math.sin(1.2)]), [.0004, h + .0004]], n);
  if (form === 'near') { g.mat('store/iron-japanned'); g.box([x + h * .80, y - .0036, z - .0115], [x + h + .0006, y + .0036, z + .0115], {bevel: 0, skip: '-x'}); }
  const k = down ? -1 : 1, arm = () => { if (form === 'far') return; g.mat(lever); const a = [x + h * .75, y, z + k * .003], b = [x + h + .0095, y, z + k * .0125]; g.tube([a, b], .0019, form === 'near' ? 8 : 4); g.at(place(b[0], b[1], b[2] - .0030), () => g.turn(range(-Math.PI / 2, Math.PI / 2, form === 'near' ? 6 : 3).map(q => [Math.max(.0002, .0037 * Math.cos(q)), .0030 + .0037 * Math.sin(q)]), form === 'near' ? 10 : 5)); };
  if (move) move(name, arm); else arm();
}
// How the lever goes: a third of a turn to and fro on a pin across the cover.
export const leverWay = ({x, y, z, r = .026}) => ({how: 'turn', at: [x + r * .45, y, z], axis: [0, 1, 0], from: 0, to: -46, rest: 0});

// Bell push: a ring round a hollow in which the button stands.
export function press(g, {ring, button, x, y, z, r = .022, form, move, name = 'button'}) {
  const n = sides(form, 20, 10, 5); g.mat(ring);
  if (form === 'far') { turned(g, x, y, z, [[r, 0], [r * .8, .009], [.0004, .009]], n); return; }
  turned(g, x, y, z, [[r, 0], [r, .003], [r * .94, .006], [r * .72, .0098], [r * .52, .0104], [r * .43, .0086], [r * .40, .0030]], n);
  const b = () => { g.mat(button); const q = r * .38; turned(g, x + .0030, y, z, [[q, 0], [q, .0056], [q * .8, .0076], [q * .35, .0085], [.0002, .0087]], form === 'near' ? 16 : 7); };
  if (move) move(name, b); else b();
}
export const buttonWay = {how: 'slide', axis: [1, 0, 0], from: 0, to: -.0035, rest: 0};

// Two-pin socket: a china face with two holes, as in the plates at the heads of the beds.
export function socket(g, {face, x, y, z, r = .017, form}) {
  block(g, face, x, y, z, r, .0065, sides(form, 18, 9, 5)); if (form === 'far') return;
  g.mat('store/iron-japanned'); for (const k of [-1, 1]) turned(g, x + .0066, y + k * r * .42, z, [[.0024, 0], [.0002, .0001]], form === 'near' ? 8 : 5);
}
// A flat plate with its edge taken off. `ring` goes round against the clock as [y, z].
export const plate = (g, mat, ring, x, t) => { g.mat(mat); slab(g, ring, [x, 0, 0], [0, 1, 0], [0, 0, 1], [t, 0, 0]); };
export const rounded = (w, h, r, n = 3) => { const out = []; for (const [cy, cz, a] of [[w / 2 - r, -h / 2 + r, -Math.PI / 2], [w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI]]) for (let i = 0; i <= n; i++) { const q = a + Math.PI / 2 * i / n; out.push([cy + r * Math.cos(q), cz + r * Math.sin(q)]); } return out; };
