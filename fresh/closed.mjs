// Where no day comes: closed holds, and all of her that lies below the lowest side light.
//
// The baker is right to a hundred thousandth of the day, and that is not enough down there. The
// plates of her bottom lie lap on lap with hairs between them; one ray in a thousand slips out,
// and what comes back is .0001 of the day. A lamp of 16 candles gives a wall in the tunnels no
// more than that (LAMPS of ship/daylight.mjs), and the page opens its eye ten thousand times. So
// single corners of the bulkheads stood as pale bars from the floor to the deck (walk-2, notes
// 128, 129, 132 and 145). In the ship the tank top was tight and the floor of a stokehold black.
//
// Only a trace is taken away. A real opening lets in more, is left alone and is found by
// tests/fresh-light-leaks.test.js: it is to be shut, not hidden here.

/** Metres over the base: the lowest side lights, those of G, stand 11 m up. */
export const BELOW = 8;
/** The exponent of a light of .0005, UNLIT of scene.wgsl. */
const TRACE = 117;

/** Is this a place no day comes to? `dark`: the closed holds, [{lo, hi}]. */
export const closed = (p, dark = []) => p[2] < BELOW || dark.some(b => p.every((v, k) => v > b.lo[k] && v < b.hi[k]));

/** Does it stand against the plates of her side or bottom, below the side lights? Between the laps of the plates more than a
 * trace slips to a point a hand from them (204 points of fresh-v8: rims of bulkheads, the cement in the stem). Nothing opens
 * there, so all of it goes. A hole in the shell would light what stands further in as well, and that is left for the test. */
export const AT_SKIN = .3;
export const atSkin = ([x, y, z], half) => z < BELOW && half(x, z) - Math.abs(y) < AT_SKIN;

/** Takes a trace of day from the point whose eight bytes begin at `o`; with `all`, whatever day it has. True if there was one. */
export function untraced(light, o, all = false) {
  const e = light[o + 3]; if (!e || e > TRACE && !all) return false;
  light.fill(0, o, o + 4); return true;
}
