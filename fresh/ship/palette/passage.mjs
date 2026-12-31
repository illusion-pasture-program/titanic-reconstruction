// The working passages. Sheets by textures/passage.py; on them colour and
// roughness are complete, so the tint is white and rough is 1.
const c = (r, g, b) => [r, g, b], H = 'H1598, Olympic: pale gloss paint on steel. Hue inferred';
export const TEXTURES = ['passageWall', 'passageParts'];
export const MATERIALS = {
  passageWall: {tint: c(1, 1, 1), tex: 'passageWall', size: 1, rough: 1, bump: 1, coat: 0, known: H},
  passageParts: {tint: c(1, 1, 1), tex: 'passageParts', size: 1, rough: 1, bump: 1, coat: 0, known: H + '. Plates after H1528'},
  passagePaint: {tint: c(.55, .54, .485), tex: 'plain', size: 1, rough: .30, known: H},
  passagePlate: {tint: c(.60, .59, .53), tex: 'steel', size: 2.4, rough: .33, bump: .5, known: H},
  passageBoards: {tint: c(.60, .59, .53), tex: 'boards', size: 1, rough: .36, bump: 1, known: 'Painted matchboard: lot 2630 of 1935, Olympic. Hue inferred'},
  passageHead: {tint: c(.70, .69, .635), tex: 'steel', size: 3, rough: .42, bump: .3, known: 'White paint under the deck: H1528, Olympic. Warmth inferred'},
  passageFloor: {tint: c(.088, .083, .077), tex: 'lino', size: 1.7, rough: .43, bump: .25, coat: 0, known: 'Dark floor with a soft shine: H1598. Litosilo by The Shipbuilder 1911; hue inferred'},
  passageCove: {tint: c(.080, .076, .071), tex: 'lino', size: 1.7, rough: .74, bump: .12, coat: 0, known: 'The floor worked up against the wall, where nobody walks it bright. Hue as the floor; dullness inferred'},
  passageGutter: {tint: c(.22, .21, .195), tex: 'plaster', size: 1.1, rough: .55, bump: .6, known: 'Waterway of cement: usual practice, inferred'},
  passageLag: {tint: c(.60, .585, .52), tex: 'canvas', size: .5, rough: .62, bump: .8, known: 'Painted canvas over lagging: H1598. Hue inferred'},
  passageBand: {tint: c(.42, .41, .37), tex: 'plain', size: 1, rough: .42, metal: .3, known: 'Straps on the lagged pipes: H1598'},
  passageDuct: {tint: c(.60, .59, .53), tex: 'steel', size: 1.6, rough: .36, bump: .5, known: 'Painted sheet-iron ducts: H1598'},
  passageShade: {tint: c(.16, .15, .135), tex: 'plain', size: 1, rough: .5, known: 'Dark joints of the ducts: H1598'},
  passageRub: {tint: c(.30, .285, .25), tex: 'plain', size: 1, rough: .6, known: 'Rubs of trolleys in the paint, inferred'},
  passageBrass: {tint: c(.60, .41, .165), tex: 'plain', size: 1, rough: .33, metal: 1, known: 'Brass bells and lamps in the list of 1935'},
  passageIron: {tint: c(.036, .036, .035), tex: 'plain', size: 1, rough: .42, metal: .2, known: 'Black japanned iron, inferred'},
  passageRed: {tint: c(.30, .028, .02), tex: 'plain', size: 1, rough: .34, known: 'Red painted fitments: lot 2708 of 1935'},
  passageHose: {tint: c(.50, .44, .33), tex: 'canvas', size: .35, rough: .92, bump: 1, known: 'Canvas hose: lot 2708 of 1935'},
  passageLead: {tint: c(.24, .245, .25), tex: 'plain', size: 1, rough: .5, metal: .55, known: 'Lead-covered cable: The Shipbuilder 1911'},
};
