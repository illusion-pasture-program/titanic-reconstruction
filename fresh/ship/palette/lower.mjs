// Cabins of the second and third class and of the crew.
//
// Two drawn sheets of 1,024, by textures/lower.py: 2.8 MB each on the card once
// packed (board #1134). After drawing them run: node fresh/pack.mjs lowerWhite
// lowerCloth. LOWER_SHEETS=0 leaves them out; the same surfaces then wear
// layers that the ship already carries.
const c = (r, g, b) => [r, g, b];
export const DRAWN = process.env.LOWER_SHEETS !== '0';
export const TEXTURES = DRAWN ? ['lowerWhite', 'lowerCloth'] : [];
const white = 'White enamelled: The Shipbuilder 1911; RMG 20503 and 20504, Olympic. Warmth inferred';
const sheet = (tex, known) => ({tint: c(1, 1, 1), tex, size: 1, rough: .5, bump: 1, coat: 0, known});
const plain = (tint, tex, size, rough, known, more = {}) => ({tint, tex, size, rough, ...more, known});

export const MATERIALS = {
  lowerWhite: DRAWN ? sheet('lowerWhite', white) : plain(c(.79, .78, .73), 'panelSecond', 1, .42, white, {bump: 1, coat: .15}),
  lowerBoards: DRAWN ? sheet('lowerWhite', white) : plain(c(.76, .745, .69), 'boards', 1, .5, white, {bump: 1}),
  lowerCurtain: DRAWN ? sheet('lowerCloth', 'Print from RMG 20503, Olympic E 89. Hue inferred') : plain(c(.55, .50, .39), 'cloth', .42, .88, 'Hue inferred', {bump: .4}),
  lowerMoquette: DRAWN ? sheet('lowerCloth', 'Figured moquette: RMG 20503, Olympic E 89. Hue inferred') : plain(c(.20, .205, .15), 'cloth', .42, .92, 'Hue inferred', {bump: .5}),
  lowerLino: DRAWN ? sheet('lowerCloth', 'Lattice: RMG 20503 and 20504. Dark red in a colour print of E 89') : plain(c(.23, .085, .06), 'lino', 1.2, .4, 'Dark red in a colour print of E 89', {bump: .1, coat: .25}),
  lowerCheck: DRAWN ? sheet('lowerCloth', 'Checked pillows: Byron, Olympic third class. Hue inferred') : plain(c(.36, .37, .42), 'canvas', .3, .9, 'Hue inferred', {bump: .5}),
  lowerCover: DRAWN ? sheet('lowerCloth', 'Dark figured covers: Byron, Olympic third class. Hue inferred') : plain(c(.10, .035, .035), 'cloth', .42, .92, 'Hue inferred', {bump: .5}),
  lowerTowel: DRAWN ? sheet('lowerCloth', 'White towels, red stripes: Laurentic, H1359. Hue inferred') : plain(c(.74, .725, .68), 'canvas', .5, .9, 'Hue inferred', {bump: .4}),
  // The white of the sheets, for all that is modelled.
  lowerPaint: plain(c(.76, .745, .685), 'plain', 1, .36, white),
  lowerGrey: plain(c(.36, .37, .345), 'plain', 1, .5, 'Painted lockers and tables of the crew: the 1935 list says painted, not how. Hue inferred'),
  lowerBase: plain(c(.075, .036, .026), 'plain', 1, .42, 'Dark skirting: RMG 20503, Olympic. Hue inferred'),
  lowerNavy: plain(c(.020, .025, .045), 'canvas', .3, .95, 'Blue cloth of a seaman: usual practice', {bump: .8}),
  lowerBoot: plain(c(.018, .015, .013), 'leather', .4, .38, 'Black boots: usual practice', {bump: .5, coat: .3}),
  lowerOil: plain(c(.40, .27, .07), 'canvas', .5, .42, 'Oilskin: usual practice', {bump: .3, coat: .4}),
};
