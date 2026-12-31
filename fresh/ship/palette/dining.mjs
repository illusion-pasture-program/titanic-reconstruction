// Materials of the first-class dining saloon and reception room. See index.mjs.
const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['diningLead', 'diningPanel', 'diningFrieze', 'diningFloor', 'diningCarve', 'diningCarpet', 'diningRug', 'diningTapestry', 'ceilingStrap'];
const SB = 'The Shipbuilder 1911';
export const MATERIALS = {
  jacobean: {tint: c(.80, .785, .725), tex: 'steel', size: 3, rough: .44, bump: .1, coat: .18, known: `Walls painted white: ${SB}, p. 69. Warmth inferred`},
  jacobeanPanel: {tint: c(.80, .785, .725), tex: 'diningPanel', size: 1, rough: .44, bump: 1, coat: .15, known: `White strapwork in low relief: ${SB}, Fig. 75`},
  jacobeanFrieze: {tint: c(.80, .785, .725), tex: 'diningFrieze', size: 1, rough: .5, bump: 1, known: `White: ${SB}, Plate II`},
  jacobeanCeiling: {tint: c(.84, .825, .765), tex: 'plaster', size: 2, rough: .84, bump: .25, known: `Ceiling painted white: ${SB}, p. 69`},
  ceilingStrap: {tint: c(.84, .825, .765), tex: 'ceilingStrap', size: 1, rough: .84, bump: 1, known: 'Beaded straps of the ceiling: Harland & Wolff H1544 and H1545. Tone of the plaster beside them'},
  jacobeanFoot: {tint: c(.045, .028, .019), tex: 'oakGrain', size: 1, rough: .4, bump: .5, coat: .3, known: `Dark skirting: ${SB}, Fig. 75. Timber inferred`},
  diningFloor: {tint: c(.9, .9, .9), tex: 'diningFloor', size: 1.5, rough: .42, bump: .5, coat: .16, known: `Linoleum tiles of a unique pattern: ${SB}, p. 70 and Plate II. Hues inferred`},
  diningOak: {tint: c(.078, .042, .021), tex: 'oakGrain', size: 1.1, rough: .4, bump: .5, coat: .35, known: `Oak furniture: ${SB}, p. 70. Depth of stain from Plate II`},
  diningOakCarved: {tint: c(.066, .036, .019), tex: 'diningCarve', size: 1, rough: .44, bump: 1, coat: .3, known: `Dark carved ends: ${SB}, Plate II`},
  diningHide: {tint: c(.017, .031, .022), tex: 'leather', size: .5, rough: .43, bump: .6, coat: .22, known: 'Dark in Plate II. Green leather by common account'},
  diningShade: {tint: c(.115, .035, .028), tex: 'canvas', size: .3, rough: .85, bump: .4, known: `Dark pleated shades: ${SB}, Plate II. Hue inferred`},
  diningGlass: {tint: c(1, 1, 1), tex: 'diningLead', size: 1, rough: .2, kind: 'lead', pass: c(.62, .58, .46), glow: .8, known: `Pattern from ${SB}, Fig. 75. Hues inferred`},
  diningBowl: {tint: c(1, .83, .60), tex: 'plain', size: 1, rough: .25, kind: 'lamp', known: `Reeded glass bowls: ${SB}, Plate II`},
  receptionCarpet: {tint: c(.50, .44, .46), tex: 'diningCarpet', size: 1.15, rough: .95, bump: .6, known: `Dark, richly coloured Axminster: ${SB}, p. 70. Hues inferred`},
  receptionRug: {tint: c(.42, .40, .42), tex: 'diningRug', size: 1, rough: .95, bump: .6, known: `Bordered rug: ${SB}, Fig. 77. Hues inferred`},
  receptionTapestry: {tint: c(.68, .63, .56), tex: 'diningTapestry', size: 1, rough: .92, bump: .6, known: `Aubusson panel after the Chasses de Guise: ${SB}, p. 70 and Fig. 77. Hues inferred`},
  receptionDamask: {tint: c(.40, .30, .24), tex: 'damask', size: .55, rough: .85, bump: .6, known: `Floral wool damask: ${SB}, p. 70. Hue inferred`},
  receptionCushion: {tint: c(.12, .17, .12), tex: 'canvas', size: .4, rough: .9, bump: .4, known: `Dark cushions in the cane chairs: ${SB}, Fig. 77. Hue inferred`},
};
