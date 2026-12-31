// Materials of the machinery. See index.mjs.
//
// No colour evidence is known for the working spaces. The tones follow the
// yard photographs in The Shipbuilder 1911; the hues are inferred.
//
// In the boiler rooms every colour is the propmaster's (board #1293, STORE.md,
// 'The stokeholds'). Rivets, seams and castings stay on the layers drawn here.
import {COLOUR, meanOf} from './store.mjs';
const c = (r, g, b) => [r, g, b];
const from = (stuff, tex, size, known, more = {}) => ({tint: COLOUR[stuff].colour.map((v, i) => +(v / meanOf(tex)[i]).toFixed(5)), tex, size, rough: COLOUR[stuff].rough, bump: 1, known: `${known}. Colour: store/${stuff}`, ...more});
export const TEXTURES = ['machineryCoal', 'machineryAsh', 'machineryCheck', 'machineryGrime', 'machineryBoiler', 'machineryRim', 'machineryClad', 'machineryLag', 'machineryCast'];
const guess = 'Inferred: tone from yard photographs, hue unknown';

export const MATERIALS = {
  machCoal: {tint: c(.022, .0215, .022), tex: 'machineryCoal', size: 1.5, rough: .46, bump: 1.3, known: 'Coal'},
  machCheck: from('tread-black', 'machineryCheck', .6, 'Inferred: iron floor plates'),
  machGrate: {tint: c(.115, .11, .105), tex: 'steel', size: .5, rough: .42, metal: .5, bump: .5, known: 'Inferred: worn iron bars'},
  machPlate: from('iron-sooted', 'machineryGrime', 3.2, guess),
  machWhite: {tint: c(.46, .455, .425), tex: 'machineryGrime', size: 3.2, rough: .5, bump: .8, known: 'Inferred: white paint, dirtied'},
  machBunker: from('iron-sooted', 'machineryGrime', 2.6, guess, {bump: 1.1}),
  machUptake: from('iron-sooted', 'machineryGrime', 2.2, 'Dark plates: Fig. 46, Olympic', {bump: 1.1}),
  machChair: from('iron-sooted', 'machineryGrime', 1.9, 'Inferred: chairs of plate under the boilers'),
  // Bare shell where the lagging stops, and the sheet iron over the lagging.
  // Its sheet is as wide as nine rivets of the 108 round a shell.
  machShell: from('iron-sooted', 'machineryRim', 1.2566, 'Dark steel shells with two rows of rivets at the end: Fig. 45. Rust inferred'),
  machClad: from('iron-sooted', 'machineryClad', 2.2, 'Inferred: sheet iron over magnesia, as on Mauretania and on the evaporators of Olympic'),
  machFront: from('iron-scorched', 'machineryBoiler', 1.6, 'Dark end plates: Fig. 45; dull and blotched in use on Aquitania, plate 58'),
  machFurnace: from('iron-scorched', 'machineryCast', .8, 'Pale in the shop, Fig. 45; burnt in use, inferred', {bump: 1.2}),
  machWhiteSooty: from('white-sooted', 'machineryGrime', 3.2, 'Inferred: white paint within reach of the coal', {bump: .8}),
  machLagSooty: from('lagging-sooted', 'machineryLag', 1, 'Inferred: canvas-covered lagging over the fires'),
  machSlack: from('coal', 'machineryCoal', .45, 'Inferred: small coal trodden into the plates', {bump: .9, rough: .72}),
  machDust: from('coal-dust', 'storeCast', .8, 'Inferred: coal dust settled on ledges', {bump: 1.6}),
  machCast: {tint: c(.225, .25, .235), tex: 'machineryCast', size: 1.6, rough: .44, bump: .3, coat: .15, known: 'Grey painted castings: Fig. 54, Olympic. Hue inferred'},
  machBed: from('iron-oily', 'machineryCast', 1.6, 'Dark beds: Figs. 54 and 72, Olympic', {bump: .3}),
  machJacket: {tint: c(.50, .51, .51), tex: 'steel', size: 1.6, rough: .34, metal: .85, bump: .4, known: 'Bright sheet casing of the cylinders: Fig. 54, Olympic'},
  machSteel: {tint: c(.62, .62, .61), tex: 'steel', size: .8, rough: .22, metal: 1, bump: .25, known: 'Bright turned steel: Figs. 59 and 60, Olympic'},
  machForged: {tint: c(.30, .30, .295), tex: 'steel', size: .9, rough: .40, metal: .8, bump: .4, known: 'Forgings: Fig. 59, Olympic'},
  machLag: {tint: c(.47, .46, .42), tex: 'machineryLag', size: 1, rough: .82, bump: 1, known: 'Inferred: canvas-covered lagging'},
  machRed: {tint: c(.30, .032, .022), tex: 'machineryCast', size: .6, rough: .4, bump: .5, coat: .2, known: guess},
  machGloss: {tint: c(.030, .036, .033), tex: 'plain', size: 1, rough: .32, coat: .5, known: 'Dark finished machines: Figs. 49 and 72'},
  machCopper: {tint: c(.30, .145, .085), tex: 'machineryCast', size: .7, rough: .42, metal: .9, bump: .3, known: 'Inferred: dulled copper pipe'},
  machWinding: {tint: c(.085, .045, .024), tex: 'canvas', size: .3, rough: .5, bump: 1, coat: .3, known: 'Inferred: varnished windings'},
  machAsh: from('ash-grey', 'machineryAsh', 1.1, 'Inferred: cold ash'),
  machWood: {tint: c(.36, .25, .145), tex: 'pine', size: 1.1, rough: .75, bump: .7, known: 'Inferred: rough boards'},
  machFire: {tint: c(.30, .085, .012), tex: 'plain', size: 1, rough: 1, kind: 'lamp', known: 'Burning coal'},
  machEmber: {tint: c(.075, .0125, .0014), tex: 'plain', size: 1, rough: 1, kind: 'lamp', known: 'Dull red coal'},
  machHot: {tint: c(.013, .0022, .0006), tex: 'plain', size: 1, rough: 1, kind: 'lamp', known: 'Iron at a dull red'},
  machCheckDark: from('tread-black', 'machineryCheck', .6, 'Inferred: iron plates under coal dust'),
  machCheckWorn: from('tread-bright', 'machineryCheck', .6, 'Inferred: iron plates polished by boots and shovels', {bump: .8}),
  machSooty: from('iron-sooted', 'machineryGrime', 3.2, 'Inferred: deckhead of a stokehold, under soot'),
  machPaint: {tint: c(.55, .54, .50), tex: 'plain', size: 1, rough: .7, known: 'Inferred: white numbers on the boilers'},
  machChalk: {tint: c(.34, .335, .32), tex: 'plain', size: 1, rough: 1, known: 'Inferred: chalk'},
  machGlass: {tint: c(.10, .13, .125), tex: 'plain', size: 1, rough: .12, coat: .6, known: 'Inferred: water in a gauge glass'},
  machDead: {tint: c(.115, .105, .085), tex: 'plain', size: 1, rough: .2, coat: .5, known: 'Window of a telegraph, dark: Fig. 69'},
  machLit: {tint: c(.42, .33, .19), tex: 'plain', size: 1, rough: .5, kind: 'lamp', known: 'Window of a telegraph, lit from behind: Fig. 69'},
  machBulb: {tint: c(.34, .27, .17), tex: 'plain', size: 1, rough: .3, kind: 'lamp', known: 'Inferred: carbon and metal filament lamps'},
};
