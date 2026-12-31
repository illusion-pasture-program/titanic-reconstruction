// First-class cabins: B-58, what is seen of B-60, and the plain cabins on C.
// Layers by textures/first.py. On a drawn layer colour and roughness are
// complete, so the tint is white and rough is 1. Greys follow H1728; every
// hue in it is inferred unless a text is named.
const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['firstDamask', 'firstOrn'];
const H = 'H1728, Titanic B-58', guess = ': tone from the picture, hue inferred';

export const MATERIALS = {
  firstWhite: {tint: c(.70, .68, .61), tex: 'plain', size: 1, rough: .34, coat: .2, known: 'White enamel: ' + H + '. Warmth inferred'},
  firstCeiling: {tint: c(.70, .68, .61), tex: 'plain', size: 1, rough: .5, known: 'White ceiling: ' + H + '. Warmth inferred'},
  firstLine: {tint: c(.105, .066, .026), tex: 'plain', size: 1, rough: .42, known: 'Dark lines on the white: ' + H + '. That they are dull gilt is inferred'},
  firstDark: {tint: c(.05, .036, .022), tex: 'plain', size: 1, rough: .5, known: 'Darkest touches of the ornament: ' + H + guess},
  firstOrn: {tint: c(1, 1, 1), tex: 'firstOrn', size: 1, rough: 1, bump: 1, coat: .2, known: 'Garlands, husks, bows and bands: ' + H + '. Dull gilt inferred'},
  firstCover: {tint: c(1, 1, 1), tex: 'firstOrn', size: 1, rough: 1, bump: .7, known: 'Trellis cover of chairs and sofa: ' + H + guess},
  // One dye, two weaves (`silk`): which of them is the darker follows from the
  // light, as on the walls of H1728. crew/props/silk-b58.md.
  firstDamask: {tint: c(1, 1, 1), tex: 'firstDamask', size: 1, rough: 1, bump: .8, silk: true, known: 'Damask in the panels, figure traced from ' + H + '. Old gold: the same silk hangs in a Louis XVI suite of Olympic (H1603, H1604), and the 1935 list names old gold silk damask in one such room, lot 3677; that it is the same room, and the depth, are inferred'},
  // H1726 has this silk pale. Its plate sees red and orange as nearly black, so
  // the dye was not one of them; a quiet grey green is chosen.
  // The tint turns the gold of the layer into it: (.34, .34, .29).
  firstDamaskGrey: {tint: c(.59, .74, 1.16), tex: 'firstDamask', size: 1, rough: 1, bump: .8, silk: true, known: 'Large-figured silk: H1726, Titanic B-60: pale on a plate blind to red, so neither red nor orange; grey green is inferred. The figure is that of B-58, not its own'},
  // The lock plate is almost black in H1728 beside enamel; a gilt or polished
  // plate next to the same window would be light. So: oxidised metal.
  firstLock: {tint: c(.075, .055, .040), tex: 'plain', size: 1, rough: .42, metal: .8, known: 'Lock plate nearly black: ' + H + '. Oxidised brass is inferred from the tone'},
  firstIvory: {tint: c(.74, .70, .58), tex: 'plain', size: 1, rough: .2, coat: .6, known: 'Pale knob on the dark lock: ' + H + '. Ivory or china is inferred'},
  firstNickel: {tint: c(.70, .69, .66), tex: 'plain', size: 1, rough: .2, metal: 1, known: 'Bright knobs and plate on the B-60 side of the door: ' + H},
  firstEnamel: {tint: c(.74, .73, .69), tex: 'plain', size: 1, rough: .25, coat: .5, known: 'White bedstead: ' + H},
  firstSatin: {tint: c(.120, .108, .080), tex: 'plain', size: 1, rough: .33, coat: .15, known: 'Dark quilted eiderdown with a sheen: ' + H + guess},
  firstValance: {tint: c(.27, .240, .185), tex: 'plain', size: 1, rough: .5, known: 'Pleated valance: ' + H + guess},
  firstCurtain: {tint: c(1, 1, 1), tex: 'firstDamask', size: 1, rough: 1, bump: .5, silk: true, known: 'Curtains of B-58 are not in the picture: inferred from the damask'},
  firstCarpet: {tint: c(1, 1, 1), tex: 'firstOrn', size: 1, rough: 1, bump: .8, known: 'Trellis of 62 mm, its lines darker than the ground: ' + H + ', and one like it in H1726, B-60. Pale on both plates; drab fawn inferred'},
  firstCarpetPlain: {tint: c(1, 1, 1), tex: 'firstOrn', size: 1, rough: 1, bump: .8, known: 'Deep green, paler trellis and small ornaments: piece from a C deck stateroom of Titanic (Titanic Historical Society) and ZBA3038 (Greenwich), as described'},
  firstCut: {tint: c(1, .86, .66), tex: 'plain', size: 1, rough: .15, kind: 'lamp', known: 'Cut glass over a lamp: ' + H},
  firstShade: {tint: c(1, .84, .60), tex: 'plain', size: 1, rough: .8, kind: 'lamp', known: 'Pleated white shades: ' + H + '. Cream inferred'},
  // Plain cabins.
  firstOak: {tint: c(.215, .118, .053), tex: 'oakGrain', size: 1.1, rough: .42, bump: .5, coat: .3, known: 'Oak dado and doors: 1935 list, lots 3745 and next, Olympic. Middle tone of the panelling brief'},
  firstOakUp: {tint: c(.235, .130, .060), tex: 'oakGrain', size: .8, rough: .42, bump: .5, coat: .3, known: 'Oak furniture: 1935 list, Olympic. Tone inferred'},
  firstJoint: {tint: c(.34, .325, .28), tex: 'plain', size: 1, rough: .6, known: 'Joint between painted boards of a ceiling, in its own shade: 1935 list names the wood ceiling; the joint is inferred'},
  firstPaint: {tint: c(.72, .705, .64), tex: 'plain', size: 1, rough: .4, coat: .1, known: 'White painted panels: 1935 list, lots 3745 and next, Olympic. Warmth inferred'},
};
