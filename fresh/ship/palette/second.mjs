// Materials of the second- and third-class rooms and the kitchens.
// See index.mjs. Every plate of these rooms is grey: woods and leather are
// named in The Shipbuilder 1911, pp. 95 to 101, and their tone read from it.
const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['secondDining', 'secondHall', 'secondSmoke', 'secondTrellis', 'secondWilton', 'secondLead', 'secondBooks', 'secondPoster', 'secondLino', 'secondPictures'];   // the last two: textures/second-third.py
const S = 'The Shipbuilder 1911';

export const MATERIALS = {
  secondOak: {tint: c(.195, .118, .064), tex: 'oakGrain', size: 1.1, rough: .44, bump: .5, coat: .3, known: `Oak: ${S}, p. 95. Middle tone: Figs. 112 and 114, Olympic`},
  secondOakField: {tint: c(.235, .145, .080), tex: 'oakGrain', size: .9, rough: .42, bump: .5, coat: .32, known: `Oak: ${S}, p. 95. Panels a little paler: Fig. 112, Olympic`},
  secondOakDark: {tint: c(.085, .042, .021), tex: 'oakGrain', size: 1.1, rough: .40, bump: .5, coat: .4, known: `Dark rails and newels: ${S}, Fig. 112, Olympic`},
  secondCarved: {tint: c(.23, .128, .064), tex: 'scroll', size: .5, rough: .5, bump: 1.6, coat: .2, known: `Carved oak frieze: ${S}, Fig. 114, Olympic`},
  secondSmokeOak: {tint: c(.175, .092, .044), tex: 'oakGrain', size: 1.1, rough: .44, bump: .5, coat: .3, known: `Oak: ${S}, p. 99. Tone from Fig. 117, Olympic`},
  secondSmokeField: {tint: c(.215, .118, .058), tex: 'oakGrain', size: .9, rough: .42, bump: .5, coat: .3, known: `Oak: ${S}, p. 99`},
  secondSmokeCarved: {tint: c(.19, .10, .049), tex: 'scroll', size: .4, rough: .5, bump: 1.5, coat: .2, known: `Carved oak: ${S}, p. 99`},
  secondSycamore: {tint: c(.86, .74, .53), tex: 'mahogany', size: 1.4, rough: .40, bump: .15, coat: .35, known: `Sycamore: ${S}, p. 99. Pale tone: Fig. 116, Olympic. Hue usual for the wood`},
  secondSycamoreCarved: {tint: c(.86, .74, .53), tex: 'scroll', size: .34, rough: .5, bump: 1.2, coat: .15, known: `Carving on sycamore: ${S}, p. 99`},
  secondMahogany: {tint: c(.135, .048, .023), tex: 'mahogany', size: 1.2, rough: .30, bump: .35, coat: .8, known: `Mahogany dado and furniture: ${S}, p. 99; polished: Fig. 116, Olympic`},
  secondTeak: {tint: c(.105, .052, .026), tex: 'mahogany', size: .9, rough: .48, bump: .5, coat: .2, known: `Teak: ${S}, p. 101. Dark tone: Fig. 119, Olympic`},
  secondTable: {tint: c(.070, .032, .018), tex: 'mahogany', size: 1.1, rough: .30, bump: .3, coat: .6, known: `Dark polished tops: ${S}, Fig. 118, Olympic. Hue inferred`},
  secondWhite: {tint: c(.82, .80, .73), tex: 'steel', size: 2.4, rough: .34, bump: .25, coat: .25, known: `White enamel: ${S}, p. 101`},
  secondPine: {tint: c(.30, .185, .095), tex: 'oakGrain', size: 1.3, rough: .46, bump: .35, coat: .25, known: `Dado of upright boards, darker than the wall: ${S}, Fig. 119, Olympic. Pine: p. 101. Hue inferred`},
  secondWhiteField: {tint: c(.80, .775, .70), tex: 'plain', size: 1.2, rough: .38, bump: .3, coat: .2, known: `Pine finished in white enamel: ${S}, p. 101; Fig. 119, Olympic`},
  secondBeam: {tint: c(.84, .815, .73), tex: 'plain', size: 1, rough: .5, known: `Pale beams: ${S}, Figs. 112 and 115, Olympic`},
  secondBeamOak: {tint: c(.24, .135, .068), tex: 'oakGrain', size: 1.2, rough: .5, bump: .5, coat: .15, known: `Shaded brown beams: ${S}, Fig. 117, Olympic. Hue inferred`},

  secondDining: {tint: c(1, 1, 1), tex: 'secondDining', size: 1.32, rough: .34, bump: .2, coat: .3, known: `Linoleum pattern: ${S}, Fig. 113, Olympic. Hue inferred`},
  secondHall: {tint: c(1, 1, 1), tex: 'secondHall', size: .62, rough: .32, bump: .2, coat: .35, known: `Linoleum pattern: ${S}, Fig. 112, Olympic. Hue inferred`},
  secondSmokeFloor: {tint: c(1, 1, 1), tex: 'secondSmoke', size: 1.16, rough: .33, coat: .35, known: `Linoleum tiles: ${S}, p. 99; pattern: Fig. 117, Olympic. Hue inferred`},
  secondThirdFloor: {tint: c(.17, .135, .11), tex: 'lino', size: .6, rough: .66, bump: .1, coat: .05, known: 'Worn, dull and of a middle tone: RMG 20506, Olympic, 90 to 100 of 255 in the open beside a white wall at 106 in shade. Figs. 118 and 119, drawings, have it dark. Hue inferred'},
  secondWilton: {tint: c(.42, .40, .40), tex: 'secondWilton', size: .92, rough: .95, bump: .5, known: `Wilton carpet: ${S}, p. 99; figure: Fig. 115, Olympic. Hue inferred`},
  secondTrellis: {tint: c(1, 1, 1), tex: 'secondTrellis', size: .5, rough: .9, bump: .5, known: `Tapestry with a trellis: ${S}, p. 99 and Fig. 115, Olympic. Hue inferred`},
  secondMorocco: {tint: c(.016, .040, .024), tex: 'leather', size: .42, rough: .42, bump: .7, coat: .3, known: `Plain dark green morocco: ${S}, p. 99`},
  secondSilk: {tint: c(.46, .17, .13), tex: 'cloth', size: .5, rough: .55, bump: .4, known: `Silk curtains: ${S}, p. 99; tone from Fig. 116, Olympic. Hue inferred`},
  secondHide: {tint: c(.085, .022, .017), tex: 'leather', size: .4, rough: .46, bump: .6, coat: .2, known: `Dark seats: ${S}, Fig. 113, Olympic. Hue inferred`},
  secondBooks: {tint: c(1, 1, 1), tex: 'secondBooks', size: .62, rough: .6, bump: .8, known: `Books behind glass: ${S}, Fig. 115, Olympic. Hue inferred`},
  secondPoster: {tint: c(1, 1, 1), tex: 'secondPoster', size: 1, rough: .6, known: 'Stand-in for company bills. Pictures and hue inferred'},
  secondLino: {tint: c(1, 1, 1), tex: 'secondLino', size: .4572, rough: .40, coat: .2, bump: .15, known: 'Linoleum in squares of 9 in (.2286; .242 before the camera was held on the frames), laid cornerwise: figure, repeat and the step between its two tones from RMG 20507, Olympic. Hue inferred'},
  secondPictures: {tint: c(1, 1, 1), tex: 'secondPictures', size: 1, rough: .35, coat: .3, known: 'Framed prints of ships behind glass: RMG 20506 and 20507, Olympic. The drawings are stand-ins with the words that can be read; hue inferred'},
  secondLeadGlass: {tint: c(1, 1, 1), tex: 'secondLead', size: 1, rough: .2, kind: 'lead', pass: c(.5, .46, .36), glow: .55, known: `Leaded door light with an oval: ${S}, Fig. 112, Olympic. Hue inferred`},
  secondFrost: {tint: c(.93, .94, .90), tex: 'plain', size: 1, rough: .5, kind: 'lead', spread: true, pass: c(.6, .6, .56), glow: .85, known: `Obscured glass: ${S}, Fig. 114, Olympic`},
  secondGlobe: {tint: c(1, .80, .53), tex: 'plain', size: 1, rough: .3, kind: 'lamp', known: `Small ceiling lights: ${S}, Figs. 112 to 117, Olympic`},

  secondWicker: {tint: c(.80, .77, .68), tex: 'wicker', size: .22, rough: .55, bump: 1.2, coat: .15, known: `White wicker settee: ${S}, Fig. 112, Olympic`},
  secondRange: {tint: c(.062, .062, .066), tex: 'steel', size: 1, rough: .40, metal: .5, bump: .5, known: 'Blackened iron ranges: usual practice'},
  secondEmber: {tint: c(1, .22, .035), tex: 'plain', size: 1, rough: .5, kind: 'lamp', known: 'Coal fire behind bars: inferred'},
  secondZinc: {tint: c(.48, .50, .50), tex: 'steel', size: .9, rough: .34, metal: .8, bump: .3, known: 'Metal sinks and hot closets: inferred'},
};
