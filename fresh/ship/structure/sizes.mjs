// Sizes of the shell that several modules share. No imports here, so that whoever is
// loaded first finds them.
//
// AFT: where the listed plates begin. THICK: 1 in, The Shipbuilder 1911, until strake by
// strake is known (crew/runs/scantlings.json). SEAM, LAP: laps of the long seams (runs/
// shell.json) and of the butts (H1560). EASE: the length over which a plate that rides
// over the next comes down to the frames, a choice.
// ROWLAP: a butt with six rows of heads, in the doubled band: the rows take .65 on H1501,
// st0406 and H1559, and no rivet stands beyond the lap it closes.
// TURNED: butts of X where the AFTER plate lies outside, its free edge facing forward and
// the rows abaft it: read at 149.8 and 158.1 (H1501), 174.7 (st0406, Titanic), 184.6
// (H1502). At 44.5 and 52.2 (H1559, Titanic) the forward plate is outside, as at the bow
// (H1560). Where it changes over, amidships and at the end of the straps, is inferred.
// Butts of Y beyond the straps alike: the free edge faces aft at 64.1 (H1559, Titanic) and
// forward at 187.6 to 198.6 (H1502, Olympic).
export const ROWLAP = .69, TURNED = {X: [128, 205], Y: [128, 205]};
export const AFT = 7, STEM = 259.813, THICK = .0254, SEAM = .23, LAP = .28, EASE = .5;
// Mooring pipes by the name, [x, z] and the radius of the bore. Middles laid on the side through
// the cameras of st0061, Stuart and st0333 (Titanic) and st0043 (Olympic): 240.61 to .82, 22.71 to
// .80 and 248.77 to .94, 23.06 to .27. From Stuart alone, with an older camera, they were .14 and
// .08 higher. .40 clear by st0271.
export const MOORING = [[240.72, 22.74], [248.86, 23.17]], BORE = .20;
