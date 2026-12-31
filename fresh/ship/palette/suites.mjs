// The photographed staterooms of B deck: ornament, wall cloths, toned plaster.
// Layers by textures/suites.py and suites_trace.py: colour and roughness are
// complete there, so the tint is white. No picture tells a hue; each is inferred.
const c = (r, g, b) => [r, g, b];
export const TEXTURES = ['suiteOrn', 'suiteTrellis', 'suiteDamask', 'suiteFloral'];
const hue = ': tone and figure from the picture, hue inferred';

export const MATERIALS = {
  suiteOrn: {tint: c(1, 1, 1), tex: 'suiteOrn', size: 1, rough: 1, bump: 1, known: 'Drawn bands and relief: H1724, H1725, H1732, H1726, st0228, H1729, Titanic' + hue},
  // Mahogany of the store, lab 22, 15.5, 15, over the white of the layer.
  suiteOrnDark: {tint: c(.097, .044, .038), tex: 'suiteOrn', size: 1, rough: 1, bump: 1, coat: .5, known: 'Carved corners in the mahogany of B-60: H1726'},
  suiteTrellis: {tint: c(1, 1, 1), tex: 'suiteTrellis', size: 1, rough: 1, bump: .8, silk: true, known: 'Silk of B-64, net of sprigs .125 by .130: H1729' + hue},
  suiteDamask: {tint: c(1, 1, 1), tex: 'suiteDamask', size: 1, rough: 1, bump: .8, silk: true, known: 'Silk of B-60, repeat .67 by .74, figure traced: H1726' + hue},
  suiteFloral: {tint: c(1, 1, 1), tex: 'suiteFloral', size: 1, rough: 1, bump: .8, known: 'Cloth of B-59, repeat .725 across, figure traced: H1732' + hue},
  suiteCloth: {tint: c(.021, .027, .020), tex: 'plain', size: 1, rough: .95, known: 'Plain dark cloth over the oak of B-57 and B-63: H1724, st0228. Nearly black on a plate blind to red; deep green is inferred, a deep red would look the same'},
  suiteField: {tint: c(.45, .405, .305), tex: 'plain', size: 1, rough: .6, known: 'Toned plaster between the white mouldings of the ceilings of B-57 and B-63: H1724, st0228. A stop darker than the mouldings; buff inferred'},
};
