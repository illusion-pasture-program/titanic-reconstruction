// The hull's own paint where rivet heads show: the same paints as `black` and
// `whitePlates`, over the heads painted by fresh/textures/shell.py. One tile is eight
// rivets of .117 m each way.
const c = (r, g, b) => [r, g, b], heads = {tex: 'rivets', size: 8 * .117, bump: 1};
export const TEXTURES = ['rivets'];
export const MATERIALS = {
  rivetsBlack: {tint: c(.014, .014, .015), rough: .84, ...heads, known: 'Black hull: photographs. Heads as on Olympic, H1501'},
  // The dark under the edge of a plate and behind a pane by day: a gap, not a paint. store/void
  // has .012, no darker than the black of the side (.014), and could not be told from it.
  hullGap: {tint: c(.002, .002, .002), rough: 1, tex: 'plain', size: 1, bump: 0, known: 'st0406, st0061, H1712: laps and panes far darker than the black paint beside them'},
  // The same heads in the paint of bare steel indoors: `steelWhite` and `secondWhite`.
  rivetsSteel: {tint: c(.74, .73, .69), rough: .46, ...heads, known: 'White paint on steel, as steelWhite. Heads: H1528, H1550 and RMG 20506, Olympic'},
  rivetsSecond: {tint: c(.82, .80, .73), rough: .34, ...heads, known: 'White paint on steel, as secondWhite. Heads: RMG 20506, Olympic'},
  rivetsMatt: {tint: c(.77, .76, .71), rough: .80, ...heads, known: 'Flat white on the ship’s side in third class and the crew’s rooms: BL24990/053, Olympic, light and without any shine. Heads as rivetsSteel'},
  rivetsWhite: {tint: c(.84, .83, .80), rough: .42, ...heads, known: 'White upper works: photographs. Heads as on Olympic, H1501'},
};
