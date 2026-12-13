import origins from '../../evidence/structures/windows.json' with {type:'json'};

export const bankGroups=['C · Two drawings','D to F · Widths','F and G · Position','Profile · Slopes'];
const sizes={C:[1610,880],D:[1600,880],E:[1600,880],F:[1580,860],G:[1570,800],'nara-c':[1780,990],profile:[1790,1300]};
export const bankSources=Object.fromEntries(Object.entries(sizes).map(([d,size])=>[d,{
  d,path:'structures/f-'+d+'.png',window:[...origins['f-'+d],...size]
}]));
function p(d,flight,span,tag,direction,trace,ref=[]){
  const label=d==='profile'?'NARA · '+({DS:'C to D',ES:'D to E',FS:'E to F',GS:'F to G'})[flight]:
    d==='nara-c'?'NARA · C':'1911 · '+d;
  return [d,label,...trace[1],span,{tag,direction,trace,ref,flight,gap:d==='G'&&flight==='GS'&&span<300?12:undefined}];
}
function q(group,id,title,question,hint,yes,no,detail,...panels){
  return {group,id,title,question,hint,yes,no,detail,panels,plan:group!==3};
}
export const bankChecks=[
  q(0,'rim','No. 2 hatch','Does the rounded hatch outline run to the right of the dashed line on both plans?',
    'Look at the right side of No. 2 hatch. Follow the solid curve down to its bottom corner.',
    'Solid edge on the right','Different edge',
    'The gap to the stairs depends on the solid hatch outline. The nearby dashes are a separate reference. Both C plans can be checked without using this hatch to align them.',
    p('nara-c','DS',325,'Solid rim','lowerRight',[[10519,9640],[10518,9779],[10516,9804],[10502,9813],[10428,9814]],[[10507,9655],[10506,9842]]),
    p('C','DS',325,'Solid rim','lowerRight',[[9199,2246],[9200,2360],[9199,2390],[9186,2401],[9101,2402]],[[9192,2250],[9193,2423]])),
  q(0,'portBank','Port entrance','Do the two rows of steps on the port side end against the same right wall?',
    'Start at the horizontal divider between the rows. Follow it right to the upright beside the galley.',
    'Both end at the wall','Ends differ',
    'This locates the forward end on the port side. It gives an independent check on the opposite stair. The bars are schematic and do not determine riser count.',
    p('nara-c','DP',216,'Port end','lowerRight',[[10698,9396],[10698,9449],[10698,9503]]),
    p('C','DP',216,'Port end','lowerRight',[[9370,2009],[9370,2059],[9371,2108]])),
  q(0,'entry','Starboard entrance','Is there open floor between the curved wall and the first stair bar on both drawings?',
    'Find the pair of rows below the surgery. Check the open space between their left ends and the curved wall.',
    'Open floor on both','Different start',
    'The small separate flight by the hatch is farther left. The left ends of the two long rows locate the start of this stair symbol.',
    p('nara-c','DS',268,'First bar','upperLeft',[[10605,9875],[10605,9926],[10605,9977]]),
    p('C','DS',268,'First bar','upperLeft',[[9283,2466],[9283,2508],[9283,2557]])),
  q(1,'pair','D deck pair','Does a horizontal divider split each D stair into two rows of steps?',
    'Compare port on the left with starboard on the right. Follow each divider across the full rectangle.',
    'Two rows on each','Different layout',
    'These are opposite sides of D on the same plan. Their printed lengths check whether a shared run is plausible. Neither row establishes the lower limit of the stair.',
    p('D','DP',222,'Port','upperRight',[[9266,3262],[9323,3261],[9380,3261]]),
    p('D','DS',222,'Starboard','upperRight',[[9271,3705],[9328,3705],[9386,3704]])),
  q(1,'inside','Inner edge','On both decks, is the top of the stair rectangle separated from the rooms above it?',
    'Find the top row of vertical bars. Check for clear paper between its upper edge and the nearest room wall.',
    'Gap on both','Another edge',
    'Top is toward the centreline for this starboard bank. D and E show a different amount of open space. Use the stair edge itself to measure the offset.',
    p('D','DS',295,'D inner edge','upperRight',[[9271,3655],[9327,3654],[9386,3654]]),
    p('E','ES',295,'E inner edge','upperRight',[[9101,4987],[9149,4986],[9197,4986]])),
  q(1,'outside','Outer edge','Is there a small gap under the E stair where the F stair sits directly on a room wall?',
    'Look just below the last row of steps. Compare the room marked 4 on E with the room marked 2 on F.',
    'Gap on E only','Different contact',
    'Read the foot of the bars separately from any line below. This checks whether the room partition can stand in for the outside edge of the stair.',
    p('E','ES',205,'E bottom','upperLeft',[[9101,5059],[9149,5059],[9197,5059]]),
    p('F','FS',205,'F bottom','upperLeft',[[8968,1274],[9020,1273],[9074,1272]])),
  q(2,'lowerRim','Hatch reference','Does the right side of No. 2 hatch round into the lower horizontal edge on both decks?',
    'Follow the corner of the large opening above and left of the stair. Ignore the small room outlines beside it.',
    'Both corners turn here','Different outline',
    'A shift affecting the whole drawing would also move this corner. These forward faces can be compared with the C hatch and the current shared outline.',
    p('F','FS',385,'F rim','lowerLeft',[[8932,969],[8933,1085],[8933,1105],[8925,1117],[8911,1121],[8830,1121]]),
    p('G','GS',385,'G rim','lowerLeft',[[8927,2280],[8924,2397],[8923,2416],[8917,2429],[8901,2434],[8800,2435]])),
  q(2,'near','First bar','Do these uprights mark the left edge of the steps on both plans?',
    'Follow the first vertical bar from top to bottom. On F, stop where the bars end above the room marked 2.',
    'Both start here','Another bar',
    'The gap from the hatch to this bar is measured on each sheet separately. The long wall descending past the F stair is not an extra row of steps.',
    p('F','FS',285,'F start','upperLeft',[[8967,1176],[8968,1226],[8968,1275]]),
    p('G','GS',285,'G start','upperLeft',[[8959,2481],[8959,2506],[8959,2530]])),
  q(2,'far','Last bar','At the right edge, does F show two rows of steps where G shows just one?',
    'Count rows from top to bottom. Look for a horizontal divider halfway down the marked upright.',
    'Two on F, one on G','Different rows',
    'The ends and the two corners give independent lengths and widths. The G flight may correspond to only the inboard half of the bank. The model can be checked against that reading.',
    p('F','FS',242,'F end','lowerRight',[[9074,1176],[9074,1226],[9074,1273]]),
    p('G','GS',242,'G end','lowerRight',[[9065,2480],[9065,2503],[9065,2527]])),
  q(3,'upper','Upper ends','Do the dashed slopes begin on the lower floor to the right of each hatch step?',
    'Follow the flat floor right from the small drop. Find where the pair of broken diagonal lines leaves it.',
    'Both start beyond the drop','Different start',
    'The left point measures the upper end of the slope. A gap between the rim and the diagonal is visible in profile. These are two levels of one drawing.',
    p('profile','DS',278,'C start','upperRight',[[10538,3092],[10592,3092],[10683,3166]]),
    p('profile','ES',278,'D start','upperRight',[[10535,3225],[10603,3224],[10701,3295]])),
  q(3,'feet','Middle landings','Do both pairs of dashes reach the floor well before the next upright on the right?',
    'Trace the diagonals down to the right. Check the short stretch of level floor after each one.',
    'Both meet the floor here','Different endpoint',
    'The lower ends place the flight independently of the rectangles. The drawing leaves a flat run between each end and the next wall.',
    p('profile','ES',322,'E floor','upperRight',[[10635,3246],[10740,3330],[10863,3327]]),
    p('profile','FS',322,'F floor','upperRight',[[10640,3362],[10739,3437],[10863,3435]])),
  q(3,'lowest','Lowest flight','Do the dashes start at the marked point on F and end at the marked point on G?',
    'Both views show the same flight. Check the upper end on the left, then follow the dashes down to the lower end on the right.',
    'Both ends match','Different endpoint',
    'These endpoints give a run in profile to check against the short G rectangle. Treat the two views as one observation. We measure the difference automatically.',
    p('profile','GS',297,'F start','upperRight',[[10532,3441],[10604,3440],[10704,3514]]),
    p('profile','GS',297,'G end','upperRight',[[10633,3461],[10727,3531],[10842,3529]]))
];