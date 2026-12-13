// Native coordinates. The three views on magazine p0302 share one scan.
export const electricGroups=['Bulkhead M','Side tanks','Generating sets','Access and height'];
export const electricSources={
  tankTop:{path:'structures/a-tankTop.png',window:[300,4360,2680,1160]},
  fig:{path:'magazine/pages_full/p0302.jpg',window:[0,0,4035,5600]},
  profile:{path:'structure-run/aft.png',window:[2990,3270,1590,810]}
};
const panel=(key,name,tag,direction,span,trace,gap)=>[key,name,...trace[1],span,{tag,direction,trace,gap,ref:[]}];
const tank=(...a)=>panel('tankTop','Plate V · Tank top',...a);
const plan=(...a)=>panel('fig','Fig. 122 · Plan',...a);
const side=(...a)=>panel('fig','Fig. 122 · Elevation',...a);
const section=(name,...a)=>panel('fig','Fig. 122 · Section · '+name,...a);
const profile=(...a)=>panel('profile','NARA · Titanic',...a);
function q(group,id,title,plane,question,hint,yes,no,detail,...panels){
  if(id==='aftSet'||id==='foreSet'){
    // Centre the entire set but point to the measured end.
    for(const panel of panels){
      panel[5].target=panel[5].trace[1];
      panel[2]+=id==='aftSet'?107:panel[0]==='fig'?-350:-98;
      panel[4]=panel[0]==='fig'?1450:426;
    }
  }
  // Link navigation by the visible fraction of each view. Figure 122
  // has nearly four times as many pixels per metre as the general plan.
  for(const p of panels)p[5].panScale=p[4]/panels[0][4];
  return {group,id,title,plane,plan:plane==='plan',question,hint,yes,no,detail,panels};
}
export const electricChecks=[
  q(0,'shoulder','Upper shoulder','plan','Does the wall step left as it comes down from the top on both plans?',
    'Look for a short diagonal between two uprights. On the right, follow the fine line to the right of the bent pipe.',
    'Both step left','Different turn',
    'Plate V shows a setback near the centre of M. Figure 122 includes a pipe outside the fine wall line. Only the wall changes the room boundary.',
    tank('Shoulder','upperLeft',200,[[2883,4757],[2884,4826],[2839,4851],[2840,4905]],18),
    plan('Fine line','lowerRight',644,[[3534,2515],[3534,2635],[3408,2684],[3408,2840]],44)),
  q(0,'lower','Lower shoulder','plan','Is the lower diagonal clear on Plate V but partly hidden by fittings in Figure 122?',
    'Follow the wall down to the bend. On the right look for the round fitting and slanted pipe at the same turn.',
    'Clear left, obscured right','Different junction',
    'The pipe obstructs the lower return. We can use the clear portion of the upright for alignment. The full starboard shoulder in 3D follows the Plate V bend.',
    tank('Lower bend','upperRight',211,[[2840,4974],[2840,5037],[2887,5063],[2888,5119]],17),
    plan('Upright','upperRight',733,[[3410,3172],[3410,3290],[3410,3390]],40)),
  q(0,'ledge','Gallery end','side','Does the gallery floor extend past an upright below it on both elevations?',
    'Find the right end of the floor under the switchboard. Look a little left for the upright descending from it.',
    'Projects on both','Different ledge',
    'The projecting end is one possible length reference. The inboard wall below the gallery is another. We test both against the divisions of the freshwater tanks.',
    profile('Floor end','lowerLeft',315,[[4080,3676],[4200,3678],[4200,3568]],21),
    side('Floor end','lowerLeft',913,[[3170,964],[3535,964],[3535,665]],63)),
  q(1,'dividerA','First divider','plan','Does the first tank divider stop on the long horizontal line in both plans?',
    'Trace the short upright down to the T. Check whether it crosses into the space below.',
    'Stops on both','Crosses the line',
    'This is the first division forward of N on the port side. The trial fit excludes both tank divisions, so the offset here is an independent check on the chosen length.',
    tank('First T','lowerLeft',327,[[2349,4580],[2350,4708],[2471,4708]],22),
    plan('First T','lowerLeft',877,[[1550,2004],[1549,2152],[1900,2152]],62)),
  q(1,'dividerB','Second divider','plan','Does the next divider meet the same edge with no sideways step?',
    'Follow the line below the tanks through the gap. Look for a single straight boundary under the upright.',
    'Straight on both','I see a step',
    'The second divider is farther from N. An error in longitudinal scale should be larger here than at the first divider.',
    tank('Second T','lowerLeft',325,[[2628,4592],[2628,4708],[2750,4708]],22),
    plan('Second T','lowerLeft',877,[[2612,2008],[2612,2153],[2970,2160]],62)),
  q(1,'crossing','Crossing lines','plan','Do both slanting lines cross the long tank boundary before they reach the end wall?',
    'These are opposite sides on Plate V. Look for the diagonal continuing inside the narrow strip beyond the crossing.',
    'Both cross','One stops short',
    'A continuous diagonal through the tank line is weak evidence for a full-height wall. Keep these strokes separate from the solid tunnel partitions aft of N. The check does not identify a shaft axis.',
    panel('tankTop','Plate V · Port','Crossing','upperLeft',283,[[2640,4726],[2750,4708],[2880,4684]],26),
    panel('tankTop','Plate V · Starboard','Crossing','lowerLeft',283,[[2640,5171],[2760,5187],[2887,5204]],26)),
  q(2,'aftSet','Aft pair','plan','Do both aft machines narrow as you follow them to the right?',
    'Start at the orange end and follow the outline toward the gap between the two machines.',
    'Both narrow','Different orientation',
    'The large end of the aft pair faces N. The small rectangle around the bearing sits within the outer profile. Figure 122 identifies the upper unit as No. 3 and the lower as No. 2.',
    panel('tankTop','Plate V · Port','Wide end','upperLeft',356,[[2207,4796],[2208,4834],[2208,4874],[2228,4888]],12),
    panel('tankTop','Plate V · Starboard','Wide end','lowerLeft',356,[[2212,5029],[2212,5063],[2213,5103]],12)),
  q(2,'foreSet','Forward set','plan','Does the outer edge wrap around the right end of the machine on both drawings?',
    'Trace the right edge. On the detailed plan, use the outer rounded outline around the small central block.',
    'Both wrap around','Different end',
    'Figure 122 labels this unit No. 1. The 1911 general plan simplifies its end. Compare the footprints without using the bearing as a control.',
    tank('Right end','upperRight',334,[[2770,5019],[2771,5052],[2771,5081],[2751,5106]],14),
    plan('Outer edge','lowerRight',1050,[[3133,3341],[3134,3464],[3135,3572]],51)),
  q(2,'treads','Between sets','plan','Are there two short rows of treads between the sets, one on each side of the centreline?',
    'Look for the repeated narrow bars ending at the orange upright in each view.',
    'One on each side','Different detail',
    'Both rows appear on Figure 122. Their rise cannot be determined from the plan alone. The two views show different rows of the same plate.',
    panel('fig','Fig. 122 · Port','Right end','upperRight',596,[[1987,2686],[2176,2686],[2176,2775],[1985,2775]],26),
    panel('fig','Fig. 122 · Starboard','Right end','lowerRight',596,[[2016,3350],[2183,3350],[2183,3440],[2002,3440]],26)),
  q(3,'stairs','Gallery access','side','Does each flight rise to the right where it meets the horizontal platform?',
    'Follow the left flight up to its high end. On the right start at the foot of the flight. Look for a horizontal platform at both ends.',
    'Both rise right','Different levels',
    'Both endpoints are on the same elevation. Matching their heights tests the walkway. The flights are separated along the ship. Their transverse positions remain open.',
    panel('fig','Fig. 122 · Lower flight','Top','upperLeft',1080,[[2015,1560],[2171,1284],[2314,1283]],43),
    panel('fig','Fig. 122 · Upper flight','Foot','lowerRight',1080,[[2640,1277],[2821,1273],[2965,966]],45)),
  q(3,'beds','Engine beds','section','Do both machine beds sit on raised supports above the tank top?',
    'Find the oval holes just beneath the machines. Look for a second continuous floor line below the holes.',
    'Raised on both','Different supports',
    'This transverse view tests the separation of the machinery beds from the tank top. The display uses left and right as printed. The section station and viewing direction are uncertain.',
    section('Left','Bed','upperLeft',675,[[1410,4763],[1586,4761],[1795,4760]],42),
    section('Right','Bed','upperRight',675,[[2187,4755],[2402,4755],[2550,4755]],42)),
  q(3,'rounds','Outer circles','section','Is the large circle at each side higher than the small circle on the adjacent machine?',
    'Compare the centres of the rings in each view. The large rings are at the outer edges of the compartment.',
    'Outer circles higher','Different relationship',
    'These circular outlines are measured from the section centre. They are useful checks on the space beside the machines. Neither their function nor a straight run through the next compartment is assumed.',
    section('Left','Top of ring','upperRight',962,[[1124,4551],[1210,4466],[1296,4551]],40),
    section('Right','Top of ring','upperLeft',962,[[2695,4538],[2780,4456],[2867,4538]],40))
];
