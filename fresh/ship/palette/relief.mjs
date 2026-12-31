// The trial of drawn relief (crew/TEXTURES.md). Not in the list of palettes:
// fresh/relief.mjs adds it. Layers by textures/relief.py. On a drawn layer the
// colour and roughness are complete, so the tint is white and rough is 1.
const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['reliefDoorUp', 'reliefDoorLow', 'reliefFrame', 'reliefWall'];
const door = 'White enamel with dark or gilt lines: H1728, Titanic B-58. Warmth and gilt inferred', steel = 'Pale gloss paint: H1598, Olympic. Hue inferred';
const drawn = (tex, known, more = {}) => ({tint: c(1, 1, 1), tex, size: 1, rough: 1, bump: 1, ...more, known});

export const MATERIALS = {
  reliefDoorUp: drawn('reliefDoorUp', door),
  reliefDoorLow: drawn('reliefDoorLow', door),
  reliefFrame: drawn('reliefFrame', steel),
  reliefWall: drawn('reliefWall', steel),
  // The same colours, plain, for the modelled versions.
  reliefWhite: {tint: c(.70, .68, .61), tex: 'plain', size: 1, rough: .34, known: door},
  reliefBand: {tint: c(.50, .475, .41), tex: 'plain', size: 1, rough: .4, known: door},
  reliefLine: {tint: c(.17, .105, .038), tex: 'plain', size: 1, rough: .45, known: door},
  reliefBrass: {tint: c(.62, .42, .17), tex: 'plain', size: 1, rough: .3, metal: 1, known: 'Dark metal in H1728, brass inferred'},
  reliefRubber: {tint: c(.02, .02, .021), tex: 'plain', size: 1, rough: .6, known: 'Dark buffer at the foot of the door: H1728'},
  reliefSteel: {tint: c(.52, .525, .50), tex: 'plain', size: 1, rough: .33, known: steel},
};
