// What parts are made of. The light baker and the renderer read this one
// table, so bounced light always has the colour of the surface on screen.
//
// tint     multiplies the texture (linear colour)
// tex      texture layer name, size = metres one repeat covers
// rough, metal, bump, coat (varnish or polish over the surface)
// kind     solid | glass (clear) | lead (figured glass that glows with the
//          light behind it) | lamp (gives light itself)
// pass     colour of light let through, for glass
// spread   true for frosted or ground glass: day and lamps that fall on it come
//          out on the other side evenly to all sides (fresh/bake, `frosted`)
// known    how the colour is known. Every photograph of the ship is grey, so
//          hue is documented only where a text gives it.
import {PALETTES} from './palette/index.mjs';

const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['plain', 'steel', 'plates', 'teak', 'mahogany', 'burr', 'tiles', 'cloth', 'marble', 'plaster',
  'lead', 'lunette', 'figure', 'painting', 'canvas', 'scroll', 'funnel', 'niche', 'leather', 'inlay',
  ...PALETTES.flatMap(p => p.TEXTURES)];

export const MATERIALS = {
  white: {tint: c(.84, .83, .80), tex: 'steel', size: 3, rough: .42, bump: .22, known: 'White upper works: photographs'},
  whitePlates: {tint: c(.84, .83, .80), tex: 'plates', size: 4.5, rough: .42, bump: .8, known: 'White upper works: photographs'},
  // Its seams are drawn where they were: plating.mjs. No picture of plates here.
  // Dull: shell-side, shell-bow, stuart and broadside show an even, matt side without a gleam. At
  // .56 it mirrored the sky in cloudy streaks and stood four times too light in st0406.
  black: {tint: c(.014, .014, .015), tex: 'steel', size: 3, rough: .84, bump: .18, known: 'Black hull: photographs'},
  gold: {tint: c(.72, .43, .07), tex: 'plain', size: 1, rough: .4, known: 'Yellow line at the sheer: contemporary descriptions'},
  buff: {tint: c(.60, .33, .10), tex: 'funnel', size: 3, rough: .48, bump: .8, known: 'White Star buff: hue debated, grey level from Stuart'},
  funnelBlack: {tint: c(.03, .03, .032), tex: 'funnel', size: 3, rough: .5, bump: .8, known: 'Black tops: photographs'},
  brownTrim: {tint: c(.17, .065, .03), tex: 'mahogany', size: 1.2, rough: .4, bump: .4, coat: .35, known: 'Dark rail caps: tone from photographs'},
  teakDeck: {tint: c(.62, .50, .37), tex: 'deckWood', size: 2.128, rough: .78, bump: 1, known: 'Laid decks, sixteen planks of .133: tone from photographs. The open decks are laid plank by plank in trades/deck-wood.mjs'},
  teakTrim: {tint: c(.25, .125, .062), tex: 'mahogany', size: 1, rough: .42, bump: .5, coat: .3, known: 'Dark window frames: Fig. 84, Olympic'},
  canvas: {tint: c(.62, .60, .54), tex: 'canvas', size: .8, rough: .9, bump: .8, known: 'Inferred'},
  boatWhite: {tint: c(.80, .79, .74), tex: 'plain', size: 1, rough: .4, known: 'White boats: photographs'},
  iron: {tint: c(.05, .05, .052), tex: 'steel', size: 1, rough: .5, bump: .6, known: 'Inferred'},
  wire: {tint: c(.055, .052, .05), tex: 'plain', size: 1, rough: .7, known: 'Dark rigging: photographs'},
  rope: {tint: c(.42, .33, .21), tex: 'plain', size: 1, rough: .9, known: 'Inferred'},
  brass: {tint: c(.78, .54, .22), tex: 'plain', size: 1, rough: .28, metal: 1, known: 'Inferred from tone'},
  bronze: {tint: c(.24, .145, .065), tex: 'plain', size: 1, rough: .38, metal: 1, known: 'Dark light fittings: Fig. 82, Olympic'},
  silver: {tint: c(.86, .85, .82), tex: 'plain', size: 1, rough: .16, metal: 1, known: 'Bright service: Fig. 82, Olympic'},
  dark: {tint: c(.012, .012, .013), tex: 'plain', size: 1, rough: .9, known: 'Unlit recess'},
  room: {tint: c(.62, .58, .49), tex: 'plain', size: 1, rough: .7, known: 'Inferred: rooms seen only through windows'},
  winePaint: {tint: c(.70, .69, .66), tex: 'steel', size: 2, rough: .5, bump: .4, known: 'Deckhead paint: Fig. 84, Olympic'},

  mahogany: {tint: c(.098, .039, .0205), tex: 'mahogany', size: 1.3, rough: .4, bump: .5, coat: .55, known: 'Mahogany: Shipbuilder 1911, p. 81'},
  mahoganyDark: {tint: c(.046, .0195, .0118), tex: 'mahogany', size: 1.3, rough: .42, bump: .5, coat: .5, known: 'Mahogany: Shipbuilder 1911, p. 81'},
  burr: {tint: c(.125, .049, .023), tex: 'burr', size: .9, rough: .3, bump: .15, coat: .8, known: 'Figured panels: Fig. 82, Olympic'},
  carved: {tint: c(.098, .040, .0215), tex: 'scroll', size: .5, rough: .48, bump: 1.6, coat: .35, known: 'Carved frieze: Fig. 82, Olympic'},
  inlay: {tint: c(1, 1, 1), tex: 'inlay', size: 1, rough: .32, bump: .2, coat: .7, known: 'Mother-of-pearl inlay: Shipbuilder 1911, p. 81'},
  plaster: {tint: c(.86, .83, .75), tex: 'plaster', size: 2, rough: .86, bump: .35, known: 'Pale ceiling: Fig. 82, Olympic'},
  tiles: {tint: c(.50, .485, .455), tex: 'tiles', size: 1.24, rough: .36, bump: .2, coat: .3, known: 'Pattern from Fig. 82, Olympic. Hue inferred'},
  cloth: {tint: c(.46, .46, .46), tex: 'cloth', size: .42, rough: .84, bump: .5, known: 'Figured cover: Fig. 82, Olympic. Hue inferred'},
  leather: {tint: c(.055, .105, .062), tex: 'leather', size: .5, rough: .46, bump: .7, coat: .2, known: 'Inferred'},
  marble: {tint: c(.90, .885, .85), tex: 'marble', size: 1.1, rough: .22, coat: .4, known: 'White chimneypiece: Fig. 82, Olympic'},
  grate: {tint: c(.045, .043, .042), tex: 'steel', size: .5, rough: .42, metal: .6, bump: .6, known: 'Fig. 82, Olympic'},
  soot: {tint: c(.016, .014, .013), tex: 'steel', size: .5, rough: .95, bump: 1, known: 'Inferred'},
  painting: {tint: c(.55, .52, .46), tex: 'painting', size: 1, rough: .5, coat: .25, known: 'Fig. 82, Olympic. Titanic had a different picture. Hue inferred'},
  gilt: {tint: c(.83, .60, .25), tex: 'plain', size: 1, rough: .38, metal: .9, known: 'Inferred from tone'},
  book: {tint: c(.13, .03, .025), tex: 'leather', size: .3, rough: .5, bump: .4, known: 'Fig. 82, Olympic'},
  china: {tint: c(.88, .86, .82), tex: 'plain', size: 1, rough: .15, coat: .6, known: 'Fig. 82, Olympic'},

  glass: {tint: c(.02, .025, .025), tex: 'plain', size: 1, rough: .04, kind: 'glass', pass: c(.88, .91, .90), known: 'Clear glass'},
  lead: {tint: c(1, 1, 1), tex: 'lead', size: 1, rough: .2, kind: 'lead', pass: c(.52, .47, .36), known: 'Pattern from Fig. 84, Olympic. Hue inferred'},
  lunette: {tint: c(1, 1, 1), tex: 'lunette', size: 1, rough: .2, kind: 'lead', pass: c(.58, .53, .42), glow: 1, known: 'Pattern from Fig. 82, Olympic. Hue inferred'},
  figure: {tint: c(1, 1, 1), tex: 'figure', size: 1, rough: .2, kind: 'lead', pass: c(.5, .45, .34), glow: 1, known: 'Fig. 82, Olympic. Hue inferred'},
  niche: {tint: c(1, 1, 1), tex: 'niche', size: 1, rough: .2, kind: 'lead', pass: c(.5, .45, .34), glow: 1, known: 'Fig. 82, Olympic. Hue inferred'},
  shade: {tint: c(1, .80, .54), tex: 'plain', size: 1, rough: .3, kind: 'lamp', known: 'Frosted shades: Fig. 82, Olympic'},
  bulkhead: {tint: c(1, .84, .60), tex: 'plain', size: 1, rough: .3, kind: 'lamp', known: 'Deckhead lamp: Fig. 84, Olympic'},
};
for (const p of PALETTES) for (const [name, m] of Object.entries(p.MATERIALS)) {
  if (MATERIALS[name]) throw Error(`Material ${name} is listed twice`);
  MATERIALS[name] = m;
}
// The older names keep their places and take their stuff from the store.
// FRESH_STORE=0 shows them as they were, to compare.
if (process.env.FRESH_STORE !== '0') (await import('./palette/store.mjs')).supply(MATERIALS);
const names = Object.keys(MATERIALS);
export function materialIndex(name) {
  const i = names.indexOf(name);
  if (i < 0) throw Error(`No material called ${name}`);
  return i;
}
