// Full-resolution Shipbuilder and NARA coordinates, before any rectification.
// Each focus is a vertex of a source trace. Nothing here constrains a sheet.
export const edgeGroups=['Stair plans','Stair opening','Boilers 3–4','Boilers 5–6'];
export const edgeWindows={
  F:['plateV',6200,510,1020,1010],E:['plateIV',6330,4320,1000,950],
  D:['plateIV',6500,3040,1020,940],profile:['naraProfile',7050,2880,2410,1130],
  profileIII:['plateIII',6010,1910,2290,1100]
};
const labels={F:'1911 · F',E:'1911 · E',D:'1911 · D',profile:'NARA',profileIII:'1911 · Plate III'};
function p(key,name,span,tag,trace,direction='below',ref=[],refName=''){
  const [u,v]=trace[1];
  return [key,labels[key]+(name?' · '+name:''),u,v,span,{tag,trace,direction,ref,refName}];
}
const n=(...a)=>p('profile',...a),s=(...a)=>p('profileIII','',...a);
function ask(group,id,title,question,hint,yes,no,detail,...panels){
  return {group,id,title,question,hint,yes,no,detail,panels,plan:group===0};
}
export const edgeChecks=[
  ask(0,'inner','Fan wall','Do the F treads stop at the right-hand line of the close pair?',
    'Look at where the horizontal steps meet the pair. The other upright continues down past the stair.',
    'They stop on the right line','I see another edge',
    'The older F mark was near the fan partition. The two strokes are about 18 cm apart. Both views use the same scan. Changing the edge convention alone cannot account for the whole difference from the lift above.',
    p('F','close-up',140,'Tread edge',[[6701,952],[6701,1021],[6701,1104]],'upperRight',[[6694,942],[6694,1158]],'Fan wall'),
    p('F','wider view',340,'Tread edge',[[6701,901],[6701,1021],[6701,1104]],'upperRight',[[6694,926],[6694,1163]],'Fan wall')),
  ask(0,'stop','Bottom step','Is there a short tail below the last full tread on each side?',
    'Look below the lowest horizontal bar. Compare the two free ends with the dashed guide at the old foot mark.',
    'Both ends extend','Ends differ',
    'The earlier foot control is at row 1100, near the upright ends. This distinguishes the last printed bar from those ends. It cannot establish the physical floor edge by itself.',
    p('F','left end',159,'Last bar',[[6701,1042],[6701,1086],[6769,1086]],'diagonal',[[6638,1100],[6770,1100]],'Old foot'),
    p('F','right end',159,'Last bar',[[6701,1086],[6769,1086],[6769,1042]],'lowerRight',[[6700,1100],[6833,1100]],'Old foot')),
  ask(0,'lift','Lift wall','Do the lift dividers meet the right-hand line on E?',
    'Follow the two horizontal dividers left from inside the lifts. Compare their ends with the single wall on D.',
    'Yes, the right-hand line','I see another junction',
    'The orange line is the proposed lift wall. The adjacent stroke on E meets the stair treads. It could mark a railing or an edge of the stair. Its construction remains unknown.',
    p('E','lift bank',231,'Right line',[[6932.5,4685],[6933,4801.5],[6933.5,4912]],'right',[[6924.5,4685],[6925,4801.5],[6925.5,4912]],'Stair side'),
    p('D','lift bank',231,'Single wall',[[7078,3382],[7079,3503],[7079,3614]],'right')),
  ask(1,'aftGap','Aft edge','Do the slopes meet the left edge of the steps on both levels?',
    'Follow each slope to the corner where the short horizontal treads begin. Check the upright through that corner.',
    'Both meet the left edge','Different turns',
    'The lower turn is a candidate for the aft side of the gap. Comparing levels avoids using the lift width to locate it. The solid diagonal on the second view and the lower dashed diagonal are separate flights.',
    n('F to E',258,'Lower turn',[[8090,3366],[8191,3434],[8191,3489]],'lowerLeft'),
    n('E to D',258,'Upper turn',[[8098,3365],[8192,3299],[8192,3256]],'lowerRight')),
  ask(1,'foreGap','Forward edge','Does the right side of the lower flight line up with the flight above?',
    'Look for a continuous upright at the right ends of both sets of treads. Ignore the vertical line farther right.',
    'One continuous edge','Separate edges',
    'The profile is a projection. A continuous stroke can bound both flights without proving that every deck opening has the same width. The upper and lower views overlap on purpose.',
    n('lower flight',327,'Right edge',[[8283,3312],[8283,3434],[8283,3490]],'right'),
    n('upper flight',327,'Right edge',[[8283,3190],[8283,3298],[8283,3419]],'right')),
  ask(1,'mouth','E floor break','Does the floor on the left end where the dashed diagonal begins?',
    'Look for the point where the long E floor splits into two slopes. Follow the solid line up to the right and the dashed line down to the right.',
    'Floor ends at the split','Different floor break',
    'This locates the aft end of the visible gap on E. The first printed tread and the cut in the floor can have different endpoints. Two views of the same profile provide context.',
    n('E floor',235,'Floor break',[[8010,3366],[8088,3366],[8170,3421]],'lowerLeft'),
    n('whole opening',552,'Floor break',[[7900,3366],[8088,3366],[8191,3434]],'lowerLeft')),
  ask(2,'gLeft','Left shoulder','Does the left wall meet the high shelf at the marked corner?',
    'Start at the step and trace the higher shelf left to the first wall descending from it. On the right, follow the dashes.',
    'Both corners match','Wrong corner',
    'The targets fix the left end of the high roof beside bulkhead G. The vertical line in Plate III and the slightly inclined line on NARA are separate readings. Only the fore-and-aft distance is measured here.',
    n('boilers 3–4',305,'High end',[[7487,3565],[7499,3476],[7580,3476]],'upperLeft'),
    s(305,'High end',[[6394,2518],[6393,2422],[6483,2422]],'upperLeft')),
  ask(2,'gRight','Right shoulder','Does the low shelf reach this corner before the wall drops?',
    'Follow the low shelf to the right. Look for a short vertical section on NARA and a diagonal leaving the dashes on Plate III.',
    'These are the two ends','Different ends',
    'This measures the low shelf from the step. Plate III continues a deck reference beyond the branch. The wall attachment is the point of interest.',
    n('boilers 3–4',300,'Low end',[[7580,3495],[7690,3495],[7691,3522],[7728,3591]],'upperRight'),
    s(300,'Low end',[[6483,2437],[6578,2437],[6621,2526]],'upperRight')),
  ask(2,'gFlare','Lower bend','Does the sloping wall straighten below the right shoulder?',
    'Follow the diagonal down and right. Check the kink where it becomes vertical, below the shelf.',
    'Both turn vertical','Different wall path',
    'This lower bend is a separate check on the slope. Extending the lower wall straight up overstates the length of the low roof. The two profiles disagree on the shape near the top.',
    n('boilers 3–4',329,'Lower bend',[[7691,3522],[7729,3592],[7729,3697]],'left'),
    s(329,'Lower bend',[[6578,2437],[6622,2528],[6623,2622]],'left')),
  ask(3,'eLeft','Left shoulder','Does the low shelf meet the sloping wall at the orange corner?',
    'Trace the lower line left from the central upright. Look for the diagonal heading down to the left.',
    'These are the left ends','Different junction',
    'The low portion here lies aft of bulkhead E. The central upright separates it from the higher portion. This checks the visible length on the boiler-room side only.',
    n('boilers 5–6',278,'Low end',[[8916,3571],[8955,3489],[9027,3489]],'upperLeft'),
    s(278,'Low end',[[7732,2505],[7767,2425],[7835,2424]],'upperLeft')),
  ask(3,'eRight','Right shoulder','Where the high shelf goes right, does the wall leave at the marked branch?',
    'Look for the first downward slope on the right of the step. On Plate III the dashed line carries on past it.',
    'Both branches match','Different branch',
    'A continuing reference line can be mistaken for extra roof length. The branch into the sloping wall sets the visible right shoulder, independently of the high level.',
    n('boilers 5–6',281,'High end',[[9027,3472],[9097,3472],[9123,3574]],'upperRight'),
    s(281,'High end',[[7835,2403],[7892,2403],[7924,2491]],'upperRight')),
  ask(3,'eFlare','Lower walls','Do the walls spread outward on both sides before turning vertical?',
    'Compare the lower bends in each drawing. Look for the wider gap between the uprights below the sloping parts.',
    'Both sides flare','Different slopes',
    'This checks both lower boundaries against the two upper junctions. No mirrored width is imposed. These are lengths along the ship, and cannot establish the transverse extent across F.',
    n('boilers 5–6',420,'Lower span',[[8915,3650],[8915,3575],[8955,3489],[9027,3489],[9027,3472],[9097,3472],[9124,3574],[9124,3650]],'left'),
    s(420,'Lower span',[[7731,2585],[7731,2505],[7767,2425],[7835,2424],[7835,2403],[7892,2403],[7924,2491],[7924,2585]],'left'))
];