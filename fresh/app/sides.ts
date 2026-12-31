// The ship's two sides as pictures, for the sea to mirror: `shipIn()` in
// scene.wgsl. Each is taken from 3 km off, where near and far are one size, and
// holds nothing but the ship. The numbers here and there must agree; a test
// (fresh-sea) reads both.
import type {Vec3} from '../../src/engine/math';

export const SIDE = {w: 3072, h: 836, from: -10, long: 290, low: -1.5 /* below the keel: her stern comes out of the water */, high: 78.91927, off: 3000, plate: 13.9, mips: 8};
const TAN = SIDE.long / 2 / (SIDE.off - SIDE.plate);

// 0 starboard (y below 0), 1 port. What `lens` and `viewMatrix` need.
export function sideCamera(i: number) {
  const eye: Vec3 = [SIDE.from + SIDE.long / 2, i ? SIDE.off : -SIDE.off, SIDE.low + SIDE.high / 2], forward: Vec3 = [0, i ? -1 : 1, 0];
  return {eye, forward, across: TAN, up: TAN * SIDE.h / SIDE.w, focal: SIDE.w / 2 / TAN};
}
