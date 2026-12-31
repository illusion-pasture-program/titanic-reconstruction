// The laid decks in the open: trades/deck-wood.mjs. The sheet is by
// textures/deck-wood.py. Its tile is sixteen planks of .133 wide and three times
// as long, so whoever lays it gives u in metres across and v in metres / 3 along.
//
// TONES: a plank wears one of these. Through their cameras planks differ from those
// about them by 4.6 per cent in st0399, 2.0 in st0400 and 1.4 in Rau's Olympic;
// the worn middle of a walk is paler than its sides in st0399 (Titanic, A deck).
export const PLANK = .133, TILE = 16 * PLANK, ALONG = 3;
export const TONES = [.88, .92, .96, 1, 1.04, 1.08, 1.12];
// A little paler than the first reading (.519, .409, .296): beside the white walls of
// st0400 and st0286 the deck is .77 to .84 as bright, and ours was .56 to .62.
const WOOD = [.60, .478, .352], tint = f => WOOD.map(v => +(v * f).toFixed(4)), store = f => WOOD.map(v => +(v * f * .794 / .62).toFixed(4));
export const TEXTURES = ['deckWood'];
export const MATERIALS = {
  ...Object.fromEntries(TONES.map((f, i) => ['deckWood' + i, {tint: tint(f), tex: 'deckWood', size: TILE, rough: .84, bump: 1, known: 'Laid deck, planks of .133: st0399, st0403 (Titanic). Hue inferred'}])),
  deckMargin: {tint: store(1.05), tex: 'storeTeak', size: .9, rough: .84, bump: .8, known: 'Margin plank, paler than the field: Rau 1911, H1519 (Olympic). Hue inferred'},
  deckMarginGrey: {tint: store(.74), tex: 'storeTeak', size: .9, rough: .84, bump: .8, known: 'Margin plank along the officers’ house, greyer than the field: st0286, st0403 (Titanic). Hue inferred'},
  deckSeam: {tint: [.32, .255, .185], tex: 'plain', size: 1, rough: .8, known: 'Pitch in the seams and butts: st0399 (Titanic)'},
  deckGutter: {tint: [.092, .088, .082], tex: 'storePlaster', size: .9, rough: .8, bump: 1.2, known: 'Dark floor of the waterways: st0393, st0400 (Titanic). That it is cement or bare plate is inferred'},
  deckUnder: {tint: [.22, .175, .13], tex: 'plain', size: 1, rough: 1, known: 'What lies under the planks, and shows in hair cracks only: so it has nearly the tone of the seams'},
};
