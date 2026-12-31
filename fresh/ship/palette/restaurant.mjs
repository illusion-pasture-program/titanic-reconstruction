// Materials of the restaurant, its reception room, the café, the private
// promenades and the parlour suites. See index.mjs.
//
// SB72 is The Shipbuilder 1911, p. 72, which names the colours of Olympic's
// restaurant. SB12 is April 1912, pp. 223-4, on Titanic's own rooms.
const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['restaurantWalnut', 'restaurantRoses', 'restaurantCarpet', 'restaurantRug', 'restaurantStrips', 'restaurantRough', 'restaurantLozenge', 'restaurantTile'];
const SB72 = 'The Shipbuilder 1911, p. 72', SB12 = 'The Shipbuilder April 1912', guess = 'Tone from the figure. Hue inferred';

export const MATERIALS = {
  // Restaurant.
  restWalnut: {tint: c(.35, .235, .140), tex: 'restaurantWalnut', size: 1.1, rough: .40, bump: .4, coat: .35, known: 'French walnut of a delicate light fawn brown: ' + SB72},
  restWalnutPanel: {tint: c(.42, .29, .18), tex: 'restaurantWalnut', size: 1.5, rough: .36, bump: .3, coat: .45, known: 'Beautifully marked French walnut: ' + SB72},
  restWalnutDeep: {tint: c(.125, .070, .036), tex: 'restaurantWalnut', size: .8, rough: .42, bump: .4, coat: .3, known: 'French walnut, waxed: ' + SB72},
  restGilt: {tint: c(.86, .62, .27), tex: 'plain', size: 1, rough: .36, metal: .9, known: 'Carved and gilded mouldings: ' + SB72},
  restGiltCarved: {tint: c(.86, .62, .27), tex: 'restaurantStrips', size: 1, rough: .40, metal: .85, bump: 1, known: 'Carved and gilded mouldings: ' + SB72},
  restPlaster: {tint: c(.84, .80, .70), tex: 'plain', size: 1, rough: .85, known: 'Plaster ceiling: ' + SB72 + '. Warmth inferred'},
  restGarland: {tint: c(.84, .80, .70), tex: 'restaurantStrips', size: 1, rough: .85, bump: 1.2, known: 'Flowers in low relief: ' + SB72},
  restCarpet: {tint: c(.46, .41, .44), tex: 'restaurantCarpet', size: .62, rough: .95, bump: .5, known: 'Rose du Barri: ' + SB72 + '. Trellis from Fig. 78'},
  restTapestry: {tint: c(.88, .88, .88), tex: 'restaurantRoses', size: .46, rough: .92, bump: .5, known: 'Aubusson tapestry, a treillage of roses: ' + SB72},
  restSilk: {tint: c(.62, .47, .29), tex: 'plain', size: 1, rough: .55, known: 'Plain fawn silk curtains: ' + SB72},
  restSilkBorder: {tint: c(.55, .25, .20), tex: 'restaurantRoses', size: .3, rough: .7, known: 'Flowered borders and embroidered pelmets: ' + SB72},
  restShade: {tint: c(1, .47, .40), tex: 'plain', size: 1, rough: .5, kind: 'lamp', known: 'Rose-coloured shades: ' + SB72},
  restFlame: {tint: c(1, .74, .46), tex: 'plain', size: 1, rough: .4, kind: 'lamp', known: 'Candle lamps: ' + SB72},
  restCrystal: {tint: c(.80, .84, .84), tex: 'plain', size: 1, rough: .06, metal: .55, coat: 1, known: 'Crystal standard lamps: ' + SB72},
  restCrystalLit: {tint: c(.82, .68, .48), tex: 'plain', size: 1, rough: .2, kind: 'lamp', known: 'Crystal bowls with lamps in them: ' + SB72},
  restPeach: {tint: c(.70, .40, .33), tex: 'marble', size: .8, rough: .16, coat: .7, known: 'Marble of fleur de pêche: ' + SB72},
  restDamask: {tint: c(.86, .85, .82), tex: 'damask', size: .5, rough: .8, bump: .25, known: 'White cloths: Fig. 78, Olympic'},
  restNapkin: {tint: c(.88, .87, .84), tex: 'plain', size: 1, rough: .9, known: 'White napkins: Fig. 78, Olympic'},

  // Café Parisien and trellis.
  restIvory: {tint: c(.79, .755, .635), tex: 'plain', size: 1, rough: .5, coat: .1, known: 'Pale painted trellis: H&W H1733. Ivory is inferred'},
  restIvoryBoard: {tint: c(.66, .625, .51), tex: 'steel', size: 1.6, rough: .6, bump: .4, known: 'Pale boarding behind the trellis: H&W H1733. Ivory is inferred'},
  restCane: {tint: c(.68, .58, .41), tex: 'wicker', size: .19, rough: .55, bump: 1.4, coat: .15, known: 'Wicker chairs: H&W H1733. Hue inferred'},
  restCaneRod: {tint: c(.66, .55, .38), tex: 'plain', size: 1, rough: .45, coat: .2, known: 'Wicker chairs: H&W H1733. Hue inferred'},
  restOakPale: {tint: c(.50, .35, .20), tex: 'oakGrain', size: .9, rough: .42, bump: .5, coat: .25, known: 'Pale table frames: H&W H1733. Hue inferred'},
  restBaize: {tint: c(.055, .125, .075), tex: 'canvas', size: .3, rough: .95, bump: .3, known: 'Dark table tops: H&W H1733. Green is inferred'},
  restIvy: {tint: c(.040, .098, .026), tex: 'plain', size: 1, rough: .42, coat: .2, known: 'Ivy: ' + SB12 + ', p. 223'},
  restIvyPale: {tint: c(.095, .17, .045), tex: 'plain', size: 1, rough: .5, coat: .15, known: 'Ivy and other creeping plants: ' + SB12 + ', p. 223'},
  restCafeFloor: {tint: c(.20, .155, .11), tex: 'teak', size: 2.032, rough: .7, bump: .7, known: 'Worn laid deck: H&W H1733'},
  restGrating: {tint: c(.055, .052, .048), tex: 'plain', size: 1, rough: .5, metal: .5, known: 'Dark pierced plates at the side: H&W H1733'},
  restBulb: {tint: c(1, .82, .58), tex: 'plain', size: 1, rough: .3, kind: 'lamp', known: 'Bare globes: H&W H1733'},

  // Reception room: Georgian, white, carmine silk.
  restWhite: {tint: c(.82, .80, .745), tex: 'plain', size: 1, rough: .36, coat: .25, known: 'White panelling in the Georgian style: ' + SB12 + ', Fig. 4'},
  restWhiteCarved: {tint: c(.82, .80, .745), tex: 'restaurantStrips', size: 1, rough: .4, bump: 1.2, coat: .15, known: 'Richly carved cornice and mouldings: ' + SB12 + ', p. 224'},
  restCarmine: {tint: c(.21, .012, .022), tex: 'damask', size: .55, rough: .68, bump: .3, known: 'Silk of carmine colour: ' + SB12 + ', p. 224'},
  restTile: {tint: c(.80, .78, .72), tex: 'restaurantTile', size: 1.38, rough: .22, bump: .3, coat: .4, known: 'Pale square tiles: ' + SB12 + ', Fig. 4'},
  restRug: {tint: c(.62, .56, .54), tex: 'restaurantRug', size: 1, rough: .95, bump: .5, known: 'Dark flowered rug with a paler border: ' + SB12 + ', Fig. 4. Hue inferred'},
  restOak: {tint: c(.17, .088, .040), tex: 'oakGrain', size: 1.1, rough: .4, bump: .5, coat: .35, known: 'Dark pillars beside the stair: ' + SB12 + ', Fig. 4'},

  // Private promenades: Elizabethan half-timbering.
  restTimber: {tint: c(.075, .042, .024), tex: 'oakGrain', size: 1.3, rough: .5, bump: 1, coat: .2, known: 'Dark half-timbering: H&W H1731. Hue inferred'},
  restDaub: {tint: c(.76, .68, .50), tex: 'plaster', size: .5, rough: .92, bump: 2.4, known: 'Pale rough plaster: H&W H1731. Hue inferred'},
  restPebble: {tint: c(.20, .165, .12), tex: 'restaurantRough', size: .55, rough: .95, bump: 1.4, known: 'Dark pebbled plaster: H&W H1731. Hue inferred'},

  restObscure: {tint: c(.62, .63, .58), tex: 'restaurantRough', size: .6, rough: .25, bump: .5, coat: .8, known: 'Obscured panes: H&W st0282'},

  // Parlour suites.
  restCream: {tint: c(.81, .785, .70), tex: 'plain', size: 1, rough: .40, coat: .2, known: 'White woodwork: st0283, B-51. Warmth inferred'},
  restCreamCarved: {tint: c(.81, .785, .70), tex: 'restaurantStrips', size: 1, rough: .42, bump: 1.2, coat: .15, known: 'White woodwork: st0283, B-51. Warmth inferred'},
  restSatin: {tint: c(.55, .36, .16), tex: 'restaurantWalnut', size: 1.0, rough: .34, bump: .3, coat: .5, known: 'Light figured wood: Shipbuilder 1911, Fig. 96. Hue inferred'},
  restMahogany: {tint: c(.135, .046, .020), tex: 'mahogany', size: 1.0, rough: .32, bump: .4, coat: .6, known: 'Dark chairs and tables: st0283, B-51. Hue inferred'},
  restBlue: {tint: c(.19, .27, .36), tex: 'damask', size: .6, rough: .6, bump: .3, known: guess},
  restGreen: {tint: c(.17, .25, .15), tex: 'damask', size: .6, rough: .6, bump: .3, known: guess},
  restRose: {tint: c(.50, .21, .20), tex: 'damask', size: .6, rough: .6, bump: .3, known: guess},
  restChintz: {tint: c(.80, .78, .72), tex: 'restaurantRoses', size: .38, rough: .9, bump: .3, known: 'Figured covers: st0283, B-51. Hue inferred'},
  restLozGreen: {tint: c(.13, .20, .13), tex: 'restaurantLozenge', size: .60, rough: .95, bump: .5, known: 'Lozenge carpet: Shipbuilder 1911, Fig. 95. Hue inferred'},
  restLozRed: {tint: c(.20, .040, .034), tex: 'restaurantLozenge', size: .60, rough: .95, bump: .5, known: 'Lozenge carpet: Shipbuilder 1911, Fig. 96. Hue inferred'},
  restLozBlue: {tint: c(.085, .12, .21), tex: 'restaurantLozenge', size: .60, rough: .95, bump: .5, known: 'Lozenge carpet: Shipbuilder 1911, Fig. 97. Hue inferred'},
  restBreccia: {tint: c(.70, .50, .40), tex: 'marble', size: .5, rough: .15, coat: .7, known: 'Veined slips beside the grate: st0283, B-51. Hue inferred'},
};
