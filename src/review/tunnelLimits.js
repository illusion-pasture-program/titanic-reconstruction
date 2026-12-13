import origins from '../../evidence/structures/windows.json' with {type:'json'};

export const tunnelGroups=['Roof at O and N','Aft slope','Aft partitions','Forward partitions'];
const sizes={profile:[2540,1220],profileIII:[2380,1130],tankTop:[2680,1160],orlop:[2270,900]};
export const tunnelSources=Object.fromEntries(Object.entries(sizes).map(([d,size])=>[d,{
  path:'structures/a-'+d+'.png',window:[...origins['a-'+d],...size]
}]));
const p=(d,name,tag,direction,span,trace,gap=13,ref=[])=>[d,name,...trace[1],span,{tag,direction,trace,gap,ref}];
const n=(...a)=>p('profile','NARA · Titanic',...a);
const m=(...a)=>p('profileIII','1911 · Plate III',...a);
const port=(...a)=>p('tankTop','1911 · Tank top · Port',...a);
const stbd=(...a)=>p('tankTop','1911 · Tank top · Starboard',...a);
function q(group,id,title,question,hint,yes,no,detail,...panels){
  return {group,id,title,question,hint,yes,no,detail,panels,plan:group>=2};
}
export const tunnelChecks=[
  q(0,'atO','Near O','Just right of the upright, do you see two lines on NARA and one dashed line on Plate III?',
    'Follow the lower orange mark on the left. Look just above it for the bottom of the cargo box.',
    'Two left, one right','Different lines',
    'Your first flag sits here. The earlier comparison followed the lower stroke. The upper edge of the band and the single dashed line are separate candidates for floor level.',
    n('Lower line','lowerRight',207,[[2711,3672],[2750,3672.5],[2820,3674]],11),
    m('Single line','lowerRight',207,[[1927,2611.5],[1962,2612.5],[2025,2613.5]],11)),
  q(0,'atN','Near N','Does the upper line turn up before the tall upright on NARA, while the lower line reaches it?',
    'Look at the right end of the box on the left drawing. Compare the single dashed line on the right.',
    'Upper turns early','Different corner',
    'The second flag sits at this junction. The upper edge returns at the side of the refrigerated space. That difference matters when matching the two profiles.',
    n('Box corner','upperLeft',213,[[3280,3666],[3366,3666],[3366,3615]],14),
    m('At N','lowerLeft',213,[[2492,2620],[2553,2621],[2600,2621]],14)),
  q(0,'run','Between O and N','Do both orange paths descend gently to the right without a sudden drop?',
    'Follow the bottom of the cargo boxes on the left and the row of dashes on the right. Check for a step in the middle.',
    'Gentle fall on both','I see a break',
    'This run compares the upper NARA stroke with Plate III. The wall above it crosses the line. The slope is measured in the original scans and again relative to the marked keel.',
    n('Upper edge','upperRight',700,[[2725,3659],[3050,3664],[3350,3666.5]],47),
    m('Dashes','upperRight',700,[[1936,2612],[2240,2617],[2540,2620.5]],47)),
  q(1,'stepO','Step at O','Does the sloping line from the left meet the upright below the line leaving to the right?',
    'Compare the ends immediately beside the upright. On NARA use the lower of the two lines to the right.',
    'Right side higher','Different step',
    'This tests the presence of a step independently of which cargo edge is matched. The two drawings give different step sizes.',
    n('Left end','lowerLeft',203,[[2630,3682.5],[2709,3688],[2709,3672],[2780,3673]],20),
    m('Left end','lowerLeft',203,[[1853,2635.5],[1926,2641],[1926,2612],[2008,2613.5]],23)),
  q(1,'slope','Under cargo','Does the entire marked edge slope down toward the right on both drawings?',
    'Start at the left corner under the cargo space. Follow the line past the middle gap to the upright on the right.',
    'Both slope down','Different slope',
    'Intermediate readings along both runs test whether an abrupt bend is needed. The first short upright is distinct from bulkhead P.',
    n('Sloping flat','lowerRight',760,[[2054,3642],[2390,3667],[2709,3688]],48),
    m('Sloping flat','lowerRight',760,[[1317,2597],[1621,2619.5],[1926,2641]],48)),
  q(1,'returnP','Near P','Does the slope start on a short upright to the right of the taller one?',
    'Look for a narrow gap between the two uprights on each drawing. The orange corner belongs to the shorter one.',
    'Two separate uprights','Same upright',
    'P is the longer vertical. Treating the shorter return as P would pull the profiles by more than a metre. The gap is checked against the orlop independently.',
    n('Short return','lowerRight',310,[[2054,3540],[2054,3642],[2140,3650]],16),
    m('Short return','lowerRight',310,[[1317,2522],[1317,2597],[1403,2603]],16)),
  q(2,'cross','Two cross lines','Is the marked cross line farther from the heavy wall on the tank top than on the orlop?',
    'Look left of each orange mark for the heavy upright. Compare the gaps along the centreline. The two views are at nearly the same scale.',
    'Farther on tank top','Different layout',
    'These two short lines have different offsets from P. The one on the orlop is a possible match for the short return in elevation. The one below closes the narrow tunnel.',
    p('orlop','1911 · Orlop','Cargo end','upperRight',580,[[907,3490],[909,3614],[912,3721]],21),
    p('tankTop','1911 · Tank top','Tunnel end','upperRight',580,[[1036,4933],[1036,4958],[1037,4982]],10)),
  q(2,'closure','Closure','Do both solid sides of the tunnel turn into the short vertical end?',
    'Look for the two corners. The dashed lines outside the tunnel are separate.',
    'Both corners close','Different end',
    'The two views enlarge opposite corners of one end. Its station is outside the span of the independent tank top controls and remains less certain than its width.',
    port('Top corner','upperRight',178,[[1036,4982],[1036,4933],[1118,4926]],10),
    stbd('Lower corner','lowerRight',178,[[1036,4933],[1037,4982],[1118,4990]],10)),
  q(2,'aftLeg','Aft run','Do the solid sides move apart as they run to the right?',
    'Follow the top edge above the lettering on the left and the lower edge below it on the right. Ignore the broken outer outline.',
    'They spread apart','Different run',
    'The middle of each line checks the taper independently of its endpoints. Both sides come from the same plate.',
    port('Port','upperLeft',486,[[1048,4932],[1220,4916.5],[1450,4893]],30),
    stbd('Starboard','lowerLeft',486,[[1048,4983.5],[1220,5000],[1450,5021.5]],30)),
  q(3,'throughO','Across O','Can you follow both solid diagonals through the heavy upright?',
    'Trace the slant on each side of the gap. On the left drawing look below the small square beside the upright.',
    'Both continue','One stops or shifts',
    'O is already a station control. The measured widths either side of the centreline are comparisons. No new control is added at this crossing.',
    port('At O','lowerLeft',231,[[1370,4902],[1468,4892],[1550,4880.5]],25),
    stbd('At O','lowerLeft',231,[[1370,5014.5],[1472,5024],[1550,5029.5]],25)),
  q(3,'mid','Middle span','Do both solid dividers continue past the word TUNNEL without a step?',
    'Follow the solid line below the word on the left and above the word on the right. Watch the exposed middle of each line.',
    'Both continuous','I see a step',
    'These readings lie between O and N. The centre at each station comes from the deck axes. Differences from the printed centreline are retained.',
    port('Upper divider','lowerLeft',551,[[1550,4880.5],[1780,4850],[2030,4818]],34),
    stbd('Lower divider','upperLeft',551,[[1550,5029.5],[1780,5051],[2030,5079.5]],34)),
  q(3,'throughN','Across N','Do the diagonal lines extend to the right of the heavy upright at N?',
    'Look just past the orange gap. Check for the same slant on the far side of the wall.',
    'Both extend past N','Different junction',
    'The preview stops at N. Ink continuing into the next compartment is evidence for a further boundary. It cannot establish a shaft position or an opening through N.',
    port('At N','upperLeft',270,[[1990,4823],[2099,4809],[2190,4797]],26),
    stbd('At N','lowerLeft',270,[[1990,5075],[2103,5090],[2190,5102.5]],26))
];
