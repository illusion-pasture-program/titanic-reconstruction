// Materials of the stairs. See index.mjs.
const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['stairsFloor', 'stairsBeads','stairsLeaf', 'stairsDial', 'stairsPainting'];
const OAK = 'Oak: The Shipbuilder 1911, p. 69. Hue as the oak elsewhere in the ship';
export const MATERIALS = {
  stairsOak: {tint: c(.205, .112, .052), tex: 'oakGrain', size: 1.15, rough: .40, bump: .4, coat: .34, known: OAK},
  stairsOakDark: {tint: c(.120, .062, .028), tex: 'oakGrain', size: 1.15, rough: .42, bump: .4, coat: .35, known: OAK},
  // Carving has no grain to speak of, and its form is in its shape.
  stairsCarved: {tint: c(.190, .103, .048), tex: 'plain', size: 1, rough: .48, coat: .25, known: OAK},
  stairsLeafRail: {tint: c(.230, .124, .057), tex: 'stairsLeaf', size: .054, rough: .46, bump: .5, coat: .3, known: OAK},
  stairsLeafBeam: {tint: c(.215, .116, .053), tex: 'stairsLeaf', size: .15, rough: .46, bump: .9, coat: .3, known: OAK},
  stairsIron: {tint: c(.026, .025, .024), tex: 'plain', size: 1, rough: .44, metal: .35, known: 'Wrought iron: The Shipbuilder 1911, p. 69'},
  stairsGilt: {tint: c(.42, .27, .105), tex: 'plain', size: 1, rough: .46, metal: .92, known: 'Touches of bronze on the iron: The Shipbuilder 1911, p. 69. Hue inferred'},
  stairsBronze: {tint: c(.070, .043, .024), tex: 'plain', size: 1, rough: .5, metal: .6, known: 'Dark cast figure: Fig. 73, Olympic. Hue inferred'},
  // Middle grey: Rau's floor gives two thirds of the light of the treads beside
  // it, and the band and the stars half of that. A star is .49 across and they
  // stand 1.96 apart in rows .98 apart, read from his plate laid flat.
  // All were half as light again: on four plates floor and treads stand clearly below
  // the white of the ceiling and paint (Rau's 139 and 169 of 255 for floor and lit tread).
  // And .62 of that since the domes shine as frosted glass: against the lit oak beside
  // them floor (.43, .56, .93) and treads (.64, .95, .96, .35, .45) were still too light.
  // Linoleum tiles or a composition like them; the sale of 1935 has 'composition flooring'
  // set into oak treads and cork in the halls, by then renewed. Hue: halfway from grey to the dull
  // buff of pieces of Olympic's tiles that are left, which linseed oil has yellowed.
  stairsFloor: {tint: c(.166, .151, .136), tex: 'stairsFloor', size: 1.96, rough: .36, bump: .3, coat: .30, known: 'Tone and pattern: Rau 1911 and H1577, Olympic. Hue inferred from tiles that are left'},
  stairsFloorPlain: {tint: c(.138, .126, .113), tex: 'plain', size: 1, rough: .36, coat: .30, known: 'The field of the floor, outside the band: Rau 1911, Olympic. Hue inferred'},
  stairsFloorBand: {tint: c(.084, .077, .069), tex: 'plain', size: 1, rough: .38, coat: .30, known: 'Middle grey band before the stair, .6 of the floor: Rau 13235, Olympic. Hue inferred'},
  stairsTread: {tint: c(.177, .161, .145), tex: 'plain', size: 1, rough: .44, coat: .18, known: 'A quarter lighter than the floor, 1.1 to 1.3 times on three plates of Olympic (#2226). Hue inferred'},
  stairsTreadDark: {tint: c(.098, .090, .078), tex: 'plain', size: 1, rough: .62, coat: .08, known: 'Dull covering of the flight up from D, darker than the lit oak: H1597, Olympic. Hue inferred'},
  stairsNosing: {tint: c(.230, .170, .088), tex: 'plain', size: 1, rough: .40, metal: .92, known: 'Even satin strips, about as dark as the oak riser: H1578, H1579, Rau 13235 and 4724. Brass from the list of 1935'},
  stairsPlaster: {tint: c(.84, .825, .775), tex: 'plaster', size: 2, rough: .80, bump: .2, known: 'White ceilings: Fig. 73, Olympic'},
  stairsBeads: {tint: c(.48, .39, .27), tex: 'stairsBeads', size: .36, rough: .3, kind: 'lamp', known: 'Beaded bowls: Fig. 73, Olympic'},
  stairsFlame: {tint: c(1, .82, .54), tex: 'plain', size: 1, rough: .3, kind: 'lamp', known: 'Glass flame: Fig. 73, Olympic'},
  // The pattern is iron before the glass (stairs-dome.mjs), no longer printed on it.
  stairsDome: {tint: c(1, 1, 1), tex: 'plain', size: 1, rough: .2, kind: 'lead', spread: true, pass: c(.62, .64, .61), glow: .52, known: 'Frosted glass: sale of 1935, lots 3522 and 3537, H1577 and H1578, Olympic. Lets through as the obscured glass of the store; inferred'},
  // Within the crown the same glass, opal: one soft light, no shade of the skylight's frame (note 181, fresh/even.mjs).
  stairsCrown: {tint: c(1, 1, 1), tex: 'plain', size: 1, rough: .2, kind: 'lead', spread: true, pass: c(.62, .64, .61), glow: .52, even: .9, known: 'No photograph shows the crown. Evenly lit in the film of 1997; the rest as stairsDome; inferred'},
  stairsPane: {tint: c(1, 1, 1), tex: 'plain', size: 1, rough: .2, kind: 'lead', spread: true, pass: c(.62, .64, .61), glow: .06, known: 'Pale obscured glass: Fig. 73, Olympic'},
  stairsDial: {tint: c(1, 1, 1), tex: 'stairsDial', size: 1, rough: .4, coat: .3, known: 'Pale dial: Fig. 73, Olympic'},
  stairsPainting: {tint: c(.95, .92, .86), tex: 'stairsPainting', size: 1, rough: .5, coat: .35, known: 'Inferred: no picture of the lower landings was found'},
  stairsWhite: {tint: c(.80, .775, .70), tex: 'plain', size: 1, rough: .36, coat: .3, known: 'White panelling on D deck: The Shipbuilder 1911, p. 70'},
  stairsShaft: {tint: c(.030, .029, .028), tex: 'plain', size: 1, rough: .9, known: 'Dark behind the gates: Fig. 74, Olympic'},
  stairsRose: {tint: c(.20, .040, .035), tex: 'cloth', size: .7, rough: .9, bump: .3, known: 'Inferred: no colour evidence'},
};
