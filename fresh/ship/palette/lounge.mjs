// Materials of the lounge, the reading room and the verandahs. See index.mjs.
// The pictures are grey, so hue is documented only where a text names it.
const c = (r, g, b) => [r, g, b];
const guess = 'Hue inferred';
export const TEXTURES = ['loungeCarpet', 'loungeDamask', 'loungeChintz', 'loungeLead', 'loungeOval', 'loungeWeave', 'loungeBraid', 'loungeCheck'];
export const MATERIALS = {
  // Lounge
  loungeOak: {tint: c(.205, .125, .070), tex: 'oakGrain', size: 1.1, rough: .44, bump: .45, coat: .28, known: 'Carved boiseries: Shipbuilder 1911, p. 78. Oak from other descriptions, its tone inferred'},
  loungeOakDark: {tint: c(.068, .038, .021), tex: 'oakGrain', size: 1.1, rough: .42, bump: .45, coat: .32, known: 'Cases of doors and books: Fig. 79, Olympic. Posts and beams are the oak of the walls: H1546, H1547, and the column head at Alnwick'},
  loungeCarved: {tint: c(.215, .132, .074), tex: 'scroll', size: .34, rough: .5, bump: 1.4, coat: .22, known: 'Carved bands: Fig. 79, Olympic'},
  loungePlaster: {tint: c(.80, .775, .70), tex: 'plaster', size: 2, rough: .84, bump: .25, known: 'Pale ceiling: Fig. 79, Olympic'},
  loungeSunk: {tint: c(.24, .20, .13), tex: 'plaster', size: 2, rough: .85, bump: .25, known: 'Dark ground behind the pale studs of the trellis: H1546, Olympic. Hue inferred'},
  loungeStucco: {tint: c(.76, .73, .65), tex: 'scroll', size: .30, rough: .8, bump: 1.3, known: 'Leaf bands of the ceiling: Fig. 79, Olympic'},
  loungeParcel: {tint: c(.58, .46, .25), tex: 'plaster', size: 2, rough: .55, bump: .25, known: 'Garlands, sprays and cartouches of the ceiling, darker than the plaster in H1546 and H1547, Olympic; old gold on their high parts on the cast oval at the White Swan, Alnwick. How much was gilt when new is inferred'},
  loungeCarpet: {tint: c(.72, .72, .72), tex: 'loungeCarpet', size: 1.75, rough: .96, bump: .5, known: 'Pattern from Fig. 79, Olympic. ' + guess},
  loungeDamask: {tint: c(1, 1, 1), tex: 'loungeDamask', size: .62, rough: .8, bump: .5, known: 'Large flowers: Fig. 79, Olympic. ' + guess},
  loungeSilk: {tint: c(.36, .40, .25), tex: 'damask', size: .5, rough: .62, bump: .4, known: 'Light curtains: Fig. 79, Olympic. ' + guess},
  loungePortiere: {tint: c(.105, .135, .075), tex: 'damask', size: .5, rough: .7, bump: .4, known: 'Dark hangings in the screens: Fig. 79, Olympic. ' + guess},
  loungeWalnut: {tint: c(.075, .037, .02), tex: 'mahogany', size: .8, rough: .36, bump: .35, coat: .5, known: 'Dark carved frames of the furniture: Fig. 79, Olympic. ' + guess},
  loungeMarble: {tint: c(.42, .36, .32), tex: 'marble', size: .9, rough: .2, coat: .5, known: 'Inferred: no picture of the fire was read'},
  loungeGilt: {tint: c(.70, .49, .20), tex: 'plain', size: 1, rough: .34, metal: 1, known: 'Metal brackets and electroliers: Fig. 79, Olympic. ' + guess},
  loungeCrystal: {tint: c(.52, .43, .31), tex: 'plain', size: 1, rough: .2, kind: 'lamp', known: 'Beaded bowls: Figs. 79 and 81, Olympic'},
  loungeFlame: {tint: c(1, .80, .54), tex: 'plain', size: 1, rough: .3, kind: 'lamp', known: 'Candle lamps: Fig. 79, Olympic'},
  loungeEmber: {tint: c(.62, .115, .014), tex: 'plain', size: 1, rough: .6, kind: 'lamp', known: guess},
  loungeLead: {tint: c(1, 1, 1), tex: 'loungeLead', size: 1, rough: .2, kind: 'lead', pass: c(.66, .64, .52), known: 'Scale quarries in an arched border: Fig. 79, Olympic. ' + guess},
  loungeOval: {tint: c(1, 1, 1), tex: 'loungeOval', size: 1, rough: .2, kind: 'lead', pass: c(.60, .56, .42), known: 'Painted ovals over the windows: Fig. 79, Olympic. ' + guess},
  loungeBooks: {tint: c(.16, .055, .035), tex: 'leather', size: .3, rough: .55, bump: .4, known: guess},
  loungeBooksGreen: {tint: c(.05, .085, .05), tex: 'leather', size: .3, rough: .55, bump: .4, known: guess},
  loungeBooksTan: {tint: c(.30, .19, .09), tex: 'leather', size: .3, rough: .55, bump: .4, known: guess},

  // Reading and writing room
  loungeWhite: {tint: c(.82, .81, .765), tex: 'plain', size: 1, rough: .4, coat: .2, known: 'White panelling and ceiling: Shipbuilder 1911, p. 78'},
  loungeWhiteCarved: {tint: c(.80, .785, .735), tex: 'scroll', size: .30, rough: .5, bump: 1.3, known: 'Enriched frames and frieze: Fig. 81, Olympic'},
  loungePlain: {tint: c(.085, .040, .038), tex: 'canvas', size: .5, rough: .97, bump: .5, known: 'Plain dark carpet: Fig. 81, Olympic. ' + guess},
  loungeChintz: {tint: c(1, 1, 1), tex: 'loungeChintz', size: .8, rough: .85, bump: .4, known: 'Ribbons and flowers on a light ground: Fig. 81, Olympic. ' + guess},
  loungeRose: {tint: c(.50, .27, .235), tex: 'damask', size: .5, rough: .7, bump: .35, known: 'Mid-toned curtains: Fig. 81, Olympic. ' + guess},
  loungeSatinwood: {tint: c(.33, .175, .075), tex: 'mahogany', size: .7, rough: .32, bump: .25, coat: .5, known: 'Light, elegant furniture: Shipbuilder 1911, p. 78. ' + guess},
  loungePaper: {tint: c(.84, .82, .75), tex: 'plain', size: 1, rough: .85, known: 'Paper in the racks: Fig. 81, Olympic'},
  loungeShade: {tint: c(1, .58, .36), tex: 'plain', size: 1, rough: .5, kind: 'lamp', known: 'Small shades: Fig. 81, Olympic. ' + guess},

  // Verandah cafés
  loungeTrellis: {tint: c(.026, .080, .038), tex: 'plain', size: 1, rough: .42, coat: .2, known: 'Green trellis: Shipbuilder 1911, p. 82. Shade inferred'},
  loungeCream: {tint: c(.80, .785, .70), tex: 'plaster', size: 1.5, rough: .6, bump: .15, known: 'Pale ground behind the trellis: Fig. 86 and st0284'},
  loungeBronze: {tint: c(.15, .095, .050), tex: 'plain', size: 1, rough: .36, metal: 1, known: 'Dark metal window frames: Figs. 85 and 86, Olympic. Bronze inferred'},
  loungeSilver: {tint: c(.80, .80, .77), tex: 'plain', size: 1, rough: .14, metal: 1, known: 'Bright strips round the arches: Fig. 85 and st0284'},
  loungeCane: {tint: c(.80, .70, .50), tex: 'loungeWeave', size: .33, rough: .55, bump: 1, coat: .15, known: 'Pale cane chairs: st0284 and Fig. 86. ' + guess},
  loungeBraid: {tint: c(.80, .70, .50), tex: 'loungeBraid', size: 1, rough: .55, bump: 1, coat: .15, known: 'Open bands in the weave: st0284 and Figs. 85 and 86'},
  loungeRim: {tint: c(.74, .63, .43), tex: 'plain', size: 1, rough: .5, coat: .2, known: 'Wrapped edges of the cane chairs: st0284'},
  loungeCushion: {tint: c(.055, .105, .065), tex: 'leather', size: .5, rough: .5, bump: .5, coat: .15, known: 'Dark seats: st0284. ' + guess},
  loungeCheck: {tint: c(1, 1, 1), tex: 'loungeCheck', size: .92, rough: .30, bump: .2, coat: .3, known: 'Chequered floor: Fig. 85, Olympic. ' + guess},
  loungeIvy: {tint: c(.022, .062, .016), tex: 'plain', size: 1, rough: .42, coat: .25, known: 'Ivy and climbing plants: Shipbuilder 1911, p. 82'},
  loungeIvyPale: {tint: c(.050, .105, .028), tex: 'plain', size: 1, rough: .45, coat: .25, known: 'Ivy and climbing plants: Shipbuilder 1911, p. 82'},
  loungeBark: {tint: c(.13, .085, .045), tex: 'plain', size: 1, rough: .85, known: guess},
  loungeBulb: {tint: c(1, .88, .68), tex: 'plain', size: 1, rough: .2, kind: 'lamp', known: 'Bare bulbs: Figs. 85 and 86'},
};
