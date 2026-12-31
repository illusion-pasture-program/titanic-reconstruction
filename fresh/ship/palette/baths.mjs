// Materials of the gymnasium, the baths, the racquet court and the mail rooms.
// See index.mjs. Patterns are made by fresh/textures/baths.py.
const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['bathsTile', 'bathsBorder', 'bathsFloor', 'bathsCarve', 'bathsInlay', 'bathsLino', 'bathsMap', 'bathsBoards'];
const TEXT = 'The Shipbuilder 1911, p. 86', guess = 'Inferred: no colour evidence';

export const MATERIALS = {
  // Gymnasium
  bathsGymWhite: {tint: c(.80, .79, .74), tex: 'plain', size: 1, rough: .4, coat: .2, known: 'Pale painted panelling: H&W H1730 (st0217). Hue inferred'},
  bathsGymOak: {tint: c(.27, .185, .115), tex: 'oakGrain', size: 1.1, rough: .5, bump: .5, coat: .2, known: 'Mid-toned grained wood: H&W H1730 (st0217). Species and hue inferred'},
  bathsLino: {tint: c(.47, .45, .41), tex: 'bathsLino', size: 1.22, rough: .42, bump: .1, coat: .25, known: 'Pale floor with a small dark square each foot: H&W H1730. Hue inferred'},
  bathsMap: {tint: c(.80, .80, .78), tex: 'bathsMap', size: 1, rough: .3, coat: .7, known: 'Chart of the line’s routes under glass: H&W H1730. Drawn anew, colours inferred'},
  bathsBoards: {tint: c(.80, .80, .78), tex: 'bathsBoards', size: 1, rough: .32, coat: .6, known: 'Coloured section of the ship: The Shipbuilder 1911, p. 119. Drawn anew, colours inferred'},
  bathsBlack: {tint: c(.022, .021, .022), tex: 'plain', size: 1, rough: .32, coat: .5, known: 'Black enamelled machines: H&W H1730'},
  bathsNickel: {tint: c(.72, .71, .68), tex: 'plain', size: 1, rough: .22, metal: 1, known: 'Bright fittings of the machines: H&W H1730'},
  bathsHide: {tint: c(.05, .027, .018), tex: 'leather', size: .4, rough: .42, bump: .7, coat: .35, known: 'Dark hide with bright nails: H&W H1730. Hue inferred'},
  bathsAsh: {tint: c(.58, .43, .25), tex: 'oakGrain', size: .9, rough: .45, bump: .3, coat: .3, known: 'Pale oars: H&W H1730. Hue inferred'},
  bathsFigured: {tint: c(1, 1, 1), tex: 'plain', size: 1, rough: .2, kind: 'lead', spread: true, pass: c(.62, .64, .61) /* as the store's obscured glass; it passed 1.25 of what fell on it, #2815 */, known: 'Figured glass: The Shipbuilder 1911, Fig. 121, Olympic'},
  bathsBulb: {tint: c(1, .93, .80), tex: 'plain', size: 1, rough: .3, kind: 'lamp', glow: .02 /* daylight goes through the glass: without it a bulb by day is a third as light as the ceiling */, known: 'Clear or thinly frosted bulbs, the lightest thing on the ceiling: H&W H1730'},
  bathsGrille: {tint: c(.40, .255, .135), tex: 'oakGrain', size: 1.1, rough: .5, bump: .3, coat: .2, known: 'Grilles along the foot of walls and case, lighter than the wood: H&W H1730, st0292. Stuff and hue inferred'},
  bathsDarkWood: {tint: c(.060, .027, .017), tex: 'mahogany', size: 1.1, rough: .4, bump: .4, coat: .4, known: 'Dark wood of the rowing frames and seats: H&W H1730, st0218. Species inferred'},
  bathsPolish: {tint: c(.020, .018, .017), tex: 'plain', size: 1, rough: .14, coat: .9, known: 'Black polished boards under the cycles, the posts mirrored in them: H&W H1730, st0292'},
  bathsGreyIron: {tint: c(.40, .40, .385), tex: 'plain', size: 1, rough: .55, known: 'Dull grey cases by the after wall: H&W H1730'},

  // Cooling room
  bathsTeak: {tint: c(.145, .064, .028), tex: 'mahogany', size: 1.1, rough: .44, bump: .5, coat: .3, known: '“A warm coloured teak”: ' + TEXT},
  bathsTeakDark: {tint: c(.085, .036, .018), tex: 'mahogany', size: 1.1, rough: .44, bump: .5, coat: .35, known: 'Dark turned work and screens: st0278'},
  bathsCarved: {tint: c(.30, .160, .082), tex: 'bathsCarve', size: .42, rough: .5, bump: 1.3, coat: .2, known: 'Teak “carved all over with an intricate Moorish pattern”: ' + TEXT},
  bathsHead: {tint: c(.056, .026, .012), tex: 'bathsCarve', size: .22, rough: .55, bump: 1.3, coat: .15, known: 'Heads over the screens, dark, with a close carved pattern: st0278'},
  bathsGilt: {tint: c(.46, .265, .060), tex: 'plain', size: 1, rough: .42, metal: .85, known: '“The ceiling cornice and beams are gilt”: ' + TEXT + '. Old gold, not bright leaf: st0278 has it dark'},
  bathsGiltCarved: {tint: c(.86, .58, .21), tex: 'bathsCarve', size: .30, rough: .4, metal: .8, bump: 1.1, known: 'Gilt domes with carved soffits: ' + TEXT},
  bathsRed: {tint: c(.080, .012, .010), tex: 'plain', size: 1, rough: .62, known: '“Panels picked out in dull red”: ' + TEXT},
  bathsTile: {tint: c(.68, .70, .69), tex: 'bathsTile', size: .61, rough: .16, bump: .8, coat: .55, known: 'Pale blue and white tiles of six inches, drawn in blue: wreck still of 2005. “Large panels of blue and green”: ' + TEXT},
  bathsBorder: {tint: c(.66, .67, .67), tex: 'bathsBorder', size: 1, rough: .16, bump: .8, coat: .55, known: 'Deep blue with white and gold rosettes and lotus blooms between green strips: wreck still of 2005. Size: st0278'},
  bathsFloor: {tint: c(.064, .066, .066), tex: 'bathsFloor', size: .305, rough: .24, bump: .5, coat: .35, known: 'Dark floor with a close pattern: st0278. Four-lobed tiles: Olympic, Fig. 87. Size and hue inferred'},
  bathsInlay: {tint: c(.95, .93, .88), tex: 'bathsInlay', size: 1, rough: .36, coat: .3, known: 'Pale bands with a dark pattern: st0278. Hue inferred'},
  bathsLattice: {tint: c(.085, .038, .018), tex: 'mahogany', size: .6, rough: .5, bump: .3, coat: .15, known: '“An elaborately carved Cairo curtain”: ' + TEXT},
  bathsCouch: {tint: c(.15, .235, .27), tex: 'cloth', size: .6, rough: .9, bump: .3, known: guess + '. Mid grey in st0278'},
  bathsSling: {tint: c(.64, .59, .48), tex: 'canvas', size: .5, rough: .9, bump: .5, known: 'Pale canvas: st0278'},
  bathsStripe: {tint: c(.055, .035, .030), tex: 'canvas', size: .5, rough: .9, bump: .5, known: 'Dark lines on the canvas: st0278'},
  bathsLantern: {tint: c(1, .74, .44), tex: 'plain', size: 1, rough: .3, kind: 'lamp', known: 'Lit glass of the bronze Arab lamps: Fig. 87 and st0278. Hue inferred'},
  bathsCurtain: {tint: c(.10, .135, .17), tex: 'cloth', size: .5, rough: .95, bump: .4, soft: true /* a walker goes through it: app/solid.ts */, known: 'Not red: a plate of 1912 would have it black, and st0278 has it a dark grey. Blue inferred, after the tiles'},

  // Hot rooms
  bathsMosaic: {tint: c(.62, .72, .68), tex: 'floorTile', size: .6, rough: .28, bump: .4, coat: .3, known: guess},
  bathsSea: {tint: c(.10, .34, .32), tex: 'wallTile', size: .9, rough: .14, bump: .6, coat: .5, known: guess + '. Dark band in the pool: st0280'},

  // Swimming bath
  bathsPoolTile: {tint: c(.80, .82, .79), tex: 'wallTile', size: .9, rough: .14, bump: .6, coat: .5, known: 'White glazed tiles in bond: st0280'},
  bathsPoolBand: {tint: c(.045, .17, .19), tex: 'wallTile', size: .9, rough: .14, bump: .6, coat: .5, known: 'Dark coping, trough and stripes: st0280. Blue-green inferred'},
  bathsUnder: {tint: c(.40, .68, .66), tex: 'wallTile', size: .9, rough: .3, bump: .4, known: 'White tiles seen through water. Inferred'},
  bathsUnderBand: {tint: c(.022, .11, .13), tex: 'wallTile', size: .9, rough: .3, bump: .4, known: 'Dark stripes seen through water. Inferred'},
  bathsWater: {tint: c(.02, .03, .03), tex: 'plain', size: 1, rough: .03, kind: 'glass', pass: c(.62, .84, .82), known: 'Clear sea water'},
  bathsWalk: {tint: c(.17, .19, .18), tex: 'lino', size: 1.2, rough: .5, bump: .3, coat: .15, known: 'Mottled dark walk: st0280. Hue inferred'},
  bathsRivet: {tint: c(.76, .76, .72), tex: 'plain', size: 1, rough: .46, known: 'White paint: st0280'},

  // Court and mail
  bathsCourt: {tint: c(.74, .73, .67), tex: 'plaster', size: 2.4, rough: .7, bump: .15, known: 'Plain light walls: The Shipbuilder 1911, Fig. 89, Olympic'},
  bathsCourtFloor: {tint: c(.115, .066, .038), tex: 'pine', size: .8, rough: .46, bump: .4, coat: .25, known: 'Dark floor: Fig. 89, Olympic. Wood and hue inferred'},
  bathsLine: {tint: c(.80, .78, .70), tex: 'plain', size: 1, rough: .6, known: 'White lines: Fig. 89, Olympic'},
  bathsTin: {tint: c(.050, .046, .044), tex: 'steel', size: 1, rough: .5, bump: .3, known: 'Dark strip at the foot of the front wall: Fig. 89, Olympic'},
  bathsPaper: {tint: c(.72, .67, .55), tex: 'plain', size: 1, rough: .85, known: guess},
  bathsPaperBlue: {tint: c(.45, .52, .58), tex: 'plain', size: 1, rough: .85, known: guess},
  bathsSack: {tint: c(.44, .385, .285), tex: 'canvas', size: .35, rough: .95, bump: 1, known: guess},
  bathsSackBlue: {tint: c(.16, .21, .27), tex: 'canvas', size: .35, rough: .95, bump: 1, known: guess},
};
