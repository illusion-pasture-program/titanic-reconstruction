// Hull, decks, corridors, cabins and working spaces.
const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['panelFirst', 'panelSecond', 'boards', 'lino', 'linoCheck', 'carpet', 'carpetRunner', 'wallTile', 'floorTile', 'damask', 'quilt', 'wicker', 'pine', 'oakGrain', 'weed'];
const guess = 'Inferred: no colour evidence';

export const MATERIALS = {
  // A deep dull red. Where it stood out of the water in 1912 (st0406, Stuart, broadside) it prints as
  // dark as the black; at .20 it was a salmon band three times too light.
  antifoul: {tint: c(.095, .021, .016), tex: 'weed', size: 6, rough: .86, bump: .5, known: 'Red-brown composition below the water: usual practice, hue inferred; tone from st0406 and Stuart'},
  screwBronze: {tint: c(.52, .34, .12), tex: 'steel', size: 3, rough: .34, metal: 1, bump: .3, known: 'Bronze blades: The Shipbuilder 1911'},
  castSteel: {tint: c(.21, .055, .04), tex: 'steel', size: 2, rough: .6, bump: .5, known: 'Painted as the bottom: photographs in dock'},

  // Wall linings. These are mapped to the height of the wall, not in metres.
  firstPanel: {tint: c(.80, .775, .70), tex: 'panelFirst', size: 1, rough: .38, bump: 1, coat: .25, known: 'White enamelled panelling: The Shipbuilder 1911. Warmth inferred'},
  secondPanel: {tint: c(.79, .78, .73), tex: 'panelSecond', size: 1, rough: .42, bump: 1, coat: .15, known: 'White enamelled: The Shipbuilder 1911'},
  thirdBoards: {tint: c(.76, .745, .69), tex: 'boards', size: 1, rough: .5, bump: 1, known: 'White painted boarding: The Shipbuilder 1911 for third class'},
  storeBoards: {tint: c(.60, .44, .27), tex: 'boards', size: 1, rough: .62, bump: 1, known: 'White pine boards inside the insulated stores of Mauretania: The Shipbuilder 1907, p. 143. Bare: inferred'},
  pineBoards: {tint: c(.50, .31, .15), tex: 'boards', size: 1, rough: .46, bump: 1, coat: .2, known: 'Polished pine: contemporary descriptions of the third-class general room'},
  oakPanel: {tint: c(.155, .088, .043), tex: 'panelFirst', size: 1, rough: .42, bump: 1, coat: .3, known: 'Oak: The Shipbuilder 1911'},
  silkWall: {tint: c(.52, .44, .27), tex: 'damask', size: .9, rough: .6, bump: .4, known: guess},

  steelWhite: {tint: c(.74, .73, .69), tex: 'steel', size: 2.4, rough: .46, bump: .35, known: 'White paint on steel in working spaces: photographs'},
  steelGrey: {tint: c(.30, .31, .31), tex: 'steel', size: 2.4, rough: .5, bump: .5, known: guess},
  deckhead: {tint: c(.80, .79, .74), tex: 'steel', size: 3, rough: .5, bump: .25, known: 'White deckheads: photographs'},
  oak: {tint: c(.22, .125, .06), tex: 'oakGrain', size: 1.2, rough: .42, bump: .5, coat: .3, known: 'Oak: The Shipbuilder 1911'},
  pine: {tint: c(.55, .36, .19), tex: 'pine', size: 1, rough: .5, bump: .4, coat: .1, known: guess},
  scrubbed: {tint: c(.60, .47, .32), tex: 'pine', size: 1.2, rough: .75, bump: .6, known: guess},

  lino: {tint: c(.34, .24, .16), tex: 'lino', size: 1.2, rough: .4, bump: .1, coat: .25, known: 'Linoleum: The Shipbuilder 1911. Hue inferred'},
  linoRed: {tint: c(.23, .085, .06), tex: 'lino', size: 1.2, rough: .4, bump: .1, coat: .25, known: guess},
  linoCheck: {tint: c(.80, .78, .72), tex: 'linoCheck', size: 1.22, rough: .34, bump: .2, coat: .3, known: 'Linoleum tiles in the halls: photographs. Hue inferred'},
  carpet: {tint: c(.62, .62, .62), tex: 'carpet', size: 1.37, rough: .95, bump: .5, known: guess},
  runner: {tint: c(1, 1, 1), tex: 'carpetRunner', size: 1.2, rough: .95, bump: .5, known: guess},
  whiteTile: {tint: c(.84, .84, .81), tex: 'wallTile', size: .9, rough: .14, bump: .6, coat: .5, known: 'White tiles: photographs of the baths and galleys'},
  floorTile: {tint: c(.86, .85, .81), tex: 'floorTile', size: .8, rough: .3, bump: .4, coat: .2, known: guess},
  cement: {tint: c(.30, .29, .27), tex: 'plaster', size: 1.4, rough: .85, bump: 1, known: guess},

  quilt: {tint: c(.82, .81, .78), tex: 'quilt', size: .8, rough: .9, bump: .9, known: 'White covers: photographs of staterooms'},
  linen: {tint: c(.86, .85, .82), tex: 'canvas', size: .5, rough: .9, bump: .3, known: 'White linen: photographs'},
  blanket: {tint: c(.21, .042, .038), tex: 'canvas', size: .4, rough: .95, bump: .6, known: guess},
  velvetGreen: {tint: c(.075, .15, .085), tex: 'cloth', size: .7, rough: .9, bump: .3, known: guess},
  velvetRed: {tint: c(.24, .032, .035), tex: 'cloth', size: .7, rough: .9, bump: .3, known: guess},
  velvetBlue: {tint: c(.05, .085, .19), tex: 'cloth', size: .7, rough: .9, bump: .3, known: guess},
  velvetRose: {tint: c(.42, .15, .14), tex: 'cloth', size: .7, rough: .9, bump: .3, known: guess},
  leatherRed: {tint: c(.17, .034, .026), tex: 'leather', size: .5, rough: .44, bump: .7, coat: .2, known: guess},
  leatherBrown: {tint: c(.12, .06, .032), tex: 'leather', size: .5, rough: .44, bump: .7, coat: .2, known: guess},
  wicker: {tint: c(.60, .42, .22), tex: 'wicker', size: .22, rough: .6, bump: 1.2, coat: .1, known: 'Cane and wicker: photographs. Hue inferred'},
  basket: {tint: c(.42, .28, .14), tex: 'wicker', size: .4, rough: .75, bump: 1.2, known: guess},
  sacking: {tint: c(.40, .31, .19), tex: 'canvas', size: .3, rough: .95, bump: 1, known: guess},
  enamel: {tint: c(.88, .87, .84), tex: 'plain', size: 1, rough: .12, coat: .6, known: 'White sanitary ware: The Shipbuilder 1911'},
  mirror: {tint: c(.92, .93, .92), tex: 'plain', size: 1, rough: .04, metal: 1, known: 'Mirrors: photographs of staterooms'},
  copper: {tint: c(.72, .33, .19), tex: 'plain', size: 1, rough: .3, metal: 1, known: 'Copper cooking ware: usual practice'},
  steelBright: {tint: c(.58, .58, .57), tex: 'steel', size: .8, rough: .3, metal: 1, bump: .3, known: guess},
  leaf: {tint: c(.045, .11, .03), tex: 'plain', size: 1, rough: .5, coat: .2, known: 'Palms in the public rooms: photographs'},
  terracotta: {tint: c(.36, .15, .08), tex: 'plain', size: 1, rough: .8, known: guess},
  flower: {tint: c(.75, .30, .32), tex: 'plain', size: 1, rough: .7, known: guess},
  trunkHide: {tint: c(.17, .085, .04), tex: 'leather', size: .5, rough: .5, bump: .6, coat: .2, known: guess},
  mailBag: {tint: c(.46, .41, .32), tex: 'canvas', size: .4, rough: .95, bump: 1, known: guess},
  fruit: {tint: c(.55, .22, .06), tex: 'plain', size: 1, rough: .5, known: guess},
  meat: {tint: c(.42, .13, .10), tex: 'marble', size: .7, rough: .55, known: guess},
  galvanised: {tint: c(.45, .47, .47), tex: 'steel', size: .7, rough: .45, metal: .7, bump: .4, known: guess},
  lifeRing: {tint: c(.80, .77, .68), tex: 'canvas', size: .5, rough: .9, bump: .5, known: 'White belts: photographs'},

  // A side light seen from the sea is dark glass, with a lamp behind it at
  // night. From the cabin it shows the sea and sky beyond.
  // It lies at its true depth behind a hole cut in the plate, .03 inboard of a plate of
  // .0254: `coat`, below 0, tells the shader so, for the hole cuts what the glass mirrors.
  // `tint`: what the room gives back of the day that falls on the glass.
  portOutside: {tint: c(.02, .024, .026), tex: 'plain', size: 1, rough: .05, coat: -.055, kind: 'portOutside', known: 'Clear glass'},
  // The same in the white plating. From the side a pane mirrors the wall of its hole as much as the sky, and
  // that wall is painted as the plate is: `glow`, how white. In st0395 (Titanic) the windows of C, seen at 85
  // degrees, are pale grey over their whole breadth; the half before the wall was black (owner's note 34).
  portWhite: {tint: c(.02, .024, .026), tex: 'plain', size: 1, rough: .05, coat: -.055, glow: .75, kind: 'portOutside', known: 'Clear glass'},
  // On the counter, where no plates are listed yet, there is no hole. `coat` is how deep the
  // glass would lie, metres; the shader draws the crescent of shadow (st0406).
  portDrawn: {tint: c(.02, .024, .026), tex: 'plain', size: 1, rough: .05, coat: .07, kind: 'portOutside', known: 'Clear glass'},
  // The same before a room that takes its daylight through it.
  paneOutside: {tint: c(.02, .024, .026), tex: 'plain', size: 1, rough: .05, kind: 'portOutside', pass: c(.88, .91, .90), known: 'Clear glass, dark from outside: st0397, Titanic'},
  portInside: {tint: c(.80, .83, .82), tex: 'plain', size: 1, rough: .05, kind: 'view', known: 'Clear glass'},
};
