// Pictures: tapestry, oils, painted glass, bills. Sheets by textures/art.py from originals in textures/art/,
// painted in December 2026 by Codex; colour and roughness are complete on them, so the tint is white and rough is 1.
// crew/art.json says for each what hung there and what is inferred.
const c = (r, g, b) => [r, g, b], A = 'Painted anew by Codex, 2026, after the manner of the time: crew/art.json. ';
export const TEXTURES = ['artHall', 'artOils', 'artPrints', 'artGlass'];
export const MATERIALS = {
  artTapestry: {tint: c(.90, .87, .82), tex: 'artHall', size: 1, rough: 1, bump: 1, coat: 0, known: A + 'Aubusson panel after the Chasses de Guise: Shipbuilder 1911, p. 70 and Fig. 77. Hues inferred'},
  artHallOil: {tint: c(.92, .90, .86), tex: 'artHall', size: 1, rough: 1, bump: 1, coat: .35, known: A + 'Oil under varnish'},
  artPrintSmall: {tint: c(.94, .93, .90), tex: 'artHall', size: 1, rough: 1, bump: 0, coat: .3, known: A + 'Prints behind glass: RMG 20507, Olympic. Subjects and hues inferred'},
  artOil: {tint: c(.92, .90, .86), tex: 'artOils', size: 1, rough: 1, bump: 1, coat: .35, known: A + 'Oils under varnish, after the canvases that survive from Olympic: sale of 1935, lots 3525 to 3534'},
  artPrint: {tint: c(.94, .93, .90), tex: 'artPrints', size: 1, rough: 1, bump: 0, coat: .3, known: A + 'Bills of the lines behind glass: RMG 20506 and Shipbuilder 1911, p. 101. Pictures, small lettering and hues inferred'},
  artGlass: {tint: c(1, 1, 1), tex: 'artGlass', size: 1, rough: 1, bump: 1, kind: 'lead', pass: c(.62, .57, .46), glow: 1, known: A + 'Painted windows, lit from behind: H1548, H1549 and Fig. 82, Olympic. Hues inferred'},
};
