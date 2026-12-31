// Walls, windows, floor and covers of the first-class smoking room. Sheets by
// textures/smoke_walls.py: colour and roughness are complete on them, so the tint is white and rough is 1.
const c = (r, g, b) => [r, g, b], P = 'H1548 and H1549, Olympic. Hue inferred';
export const TEXTURES = ['smokeInlay', 'smokeGlass', 'smokeFloor', 'smokeCloth'];
export const MATERIALS = {
  smokeInlay: {tint: c(1, 1, 1), tex: 'smokeInlay', size: 1, rough: 1, bump: 1, coat: .45, known: 'Mother-of-pearl in mahogany: Shipbuilder 1911, p. 81, and lot 3512 of 1935. Forms: ' + P},
  smokeCarved: {tint: c(.75, .60, .60), tex: 'smokeInlay', size: 1, rough: 1, bump: 1, coat: .25, known: 'Carved mahogany: ' + P},
  smokeGrille: {tint: c(1, 1, 1), tex: 'smokeInlay', size: 1, rough: 1, bump: 1, coat: 0, known: 'Pierced brass pipe coverings: lot 3512 of 1935. Form: ' + P},
  smokeGlass: {tint: c(1, 1, 1), tex: 'smokeGlass', size: 1, rough: 1, bump: 1, kind: 'lead', pass: c(.55, .49, .36), glow: 1, known: 'Painted windows, lit from behind: ' + P},
  smokeDay: {tint: c(1, 1, 1), tex: 'smokeGlass', size: 1, rough: 1, bump: 1, kind: 'lead', pass: c(.60, .56, .45), known: 'Leaded lights of the bays: ' + P},
  smokeFloor: {tint: c(1, 1, 1), tex: 'smokeFloor', size: .553, rough: 1, bump: .3, coat: .2, known: 'Pattern: ' + P + ', but for red and blue tiles said to be from the wreck (second hand)'},
  smokeBorder: {tint: c(.26, .225, .165), tex: 'plain', size: 1, rough: .4, coat: .2, known: 'Plain light border of the floor: ' + P},
  smokeCloth: {tint: c(.55, .50, .44), tex: 'smokeCloth', size: .27, rough: 1, bump: 1, coat: 0, known: 'Spotted cover: ' + P},
};
