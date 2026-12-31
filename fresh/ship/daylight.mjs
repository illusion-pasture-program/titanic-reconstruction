// One description of daylight for the baker and the renderer. The sun stands
// where the shadows in the Stuart photograph put it: ahead of the ship and to
// starboard, not high, through thin cloud. Direction inferred from the lit
// front and starboard side and the shaded after returns.
// Light values are relative: an open white surface in full light is about 1.
// Stuart stood before her on 10 April. The ship's clocks stand at 10:53 on the 14th, and there the
// sun was square on the port beam and 53 degrees high: 43.2 N 44.0 W (reckoned back from noon, itself
// reconstructed), declination 9.4, azimuth 152.5, her course S 62 W (US inquiry, report). A quarter
// of an hour turns it by some 6 degrees. FRESH_SUN=14april builds and bakes the ship with that one,
// to compare; which of the two she gets is the owner's choice.
const SUNS = {stuart: [.60, -.62, .50], '14april': [.005, .597, .802]}, asked = globalThis.process?.env?.FRESH_SUN || 'stuart'; // the page reads this file too, and has no process
if (!SUNS[asked]) throw new Error(`FRESH_SUN=${asked}: there is ${Object.keys(SUNS).join(' and ')}`);
export const DAYLIGHT = {
  sun: SUNS[asked],
  sunColor: [1.02, .93, .80],
  zenith: [.17, .27, .42],
  horizon: [.52, .59, .66],
  sea: [.055, .085, .095],
};

// The air of a clear day at sea: how much of a thing's light is lost on each metre and
// replaced by that of the sky. Read from the farthest things in photographs of the
// ship: in the broadside (camera 390 m off) the low land behind her, 2 to 3 km away by
// the height of its hills, stands at .19 of the sky's light; land has .03 to .05 of its
// own, which leaves 6e-5 to 9e-5 for the air. Stuart's plate by itself, black side aft
// against amidships, gives 6e-5 to 1.2e-4. Taken: the least, a sight of some 60 km.
// Of it pure air has 1.16e-5 in green light. It was 2e-4 before, a sight of 20 km, and
// put more light on her black side at 400 m than sun and sky together.
export const HAZE = 6e-5;

// Lamps against daylight at noon (#1304). The page multiplies the baked light of
// lamps by this; the bake keeps both apart, each in its own unit. The sum:
//  Lamp. One candle of the rating is .1 of a unit (crew/briefs/lights.md, 4).
//   The rating was taken level with the lamp; over the whole sphere a tantalum
//   lamp gave 77 % of it (Bureau of Standards, circular 13, 1910, table Ta3).
//   A candle is 1.02 cd. So one unit is 10 x .77 x 1.02 = 7.85 cd.
//  Sky. A white floor under the whole sky, without sun, stands at .319 here (the
//   colours above, by the cosine). Under a clear sky at midday it gets 20,000
//   lux, so 20,000 / pi / .319 = 20,000 cd/m2 for one unit of daylight.
//  The bake gives a lamp power / distance^2 without the 1 / pi that turns lux
//   into brightness, so that belongs here: 7.85 / (pi x 20,000) = 1.25e-4.
// Range: 5.6e-5 in full sun (111,000 lux) to 5.9e-4 under a closed sky (10,500).
// The glass (.80, .83, .82) and size of each window are already in the bake.
export const LAMPS = 7.85 / (Math.PI * 20000);
