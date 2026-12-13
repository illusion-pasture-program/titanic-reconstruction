// Pixels of the original foldouts, or pixels on the NARA deck strips.
// Window extraction is lossless and never resizes the sources.
export const envelopeGroups=['Through decks','Upper decks','Outer walls'];
const panel=(sheet,name,x,y,span,tag,direction,trace,ref=[])=>{
  const nara=sheet.startsWith('nara-');
  const origin=nara?'alignment/'+sheet+'.jpg':sheet==='profile'?'evidence/wall-m/profile.png':
    'evidence/magazine/pages_full/p0'+({boat:316,A:316,B:318,E:318,F:320,G:320,orlop:320,lowerOrlop:320})[sheet]+'.jpg';
  return [sheet,name,x,y,span,{sheet,nara,origin,tag,direction,trace,target:trace[1],ref,gap:span*.058}];
};
const q=(group,id,title,focus,question,hint,yes,no,detail,...panels)=>{
  for(const [i,p] of panels.entries()){
    p[5].panScale=p[4]/panels[0][4];p[0]=id+i;
  }
  return {group,id,title,focus,question,hint,yes,no,detail,panels,plan:true};
};
// Use centre pixels of the printed solid line, excluding the dashed bulwark.
// The wheelhouse starts a different stroke at the last point.
export const wingEdge=[[8411,3115],[8413,3130],[8419,3160],[8426,3190],[8432,3205],
  [8445,3235],[8461,3265],[8477,3295],[8490,3325],[8502,3355],[8511,3385],[8518,3415],[8519,3421]];
const naraEdge=[[6354,117],[6358,145],[6364,175],[6375,205],[6389,235],[6405,265],
  [6418,295],[6429,325],[6438,355],[6440,366]];
export const envelopeChecks=[
  q(0,'wall','Hatch 2',['G',218,0,19],'Does No. 2 hatch share its left edge with the long wall on both decks?',
    'Follow the upright through the gap. Look for one line that continues above and below the hatch.',
    'One shared edge','Separate edges',
    'The accepted hatch runs 3.6 cm through bulkhead C. Sharing that wall removes the conflict at three levels. The forward edge and the stairs beyond it stay fixed.',
    panel('G','Plate V · G deck',8782,2315,810,'C', 'upperLeft',[[8723,2020],[8723,2192],[8722,2434],[8722,2609]]),
    panel('orlop','Plate V · Orlop',8763,3573,810,'C','upperLeft',[[8685,3319],[8685,3459],[8684,3695],[8684,3840]])),
  q(0,'apron','Forward stairs',['lowerOrlop',231,0,15],'Does a small rectangle extend left around both stair circles?',
    'Follow the three orange sides. Check whether the lower plan ends at the long upright except for this projection.',
    'Keep the projection','Different outline',
    'Both spiral stairs sit aft of B. A full floor ending at B would miss them. The trial follows the accepted stair bay below. Plate V puts the outer edge about 13 cm farther out on either side. No exit on this level is assumed.',
    panel('orlop','Plate V · Orlop',9290,3570,490,'Platform','lowerLeft',[[9290,3477],[9223,3477],[9223,3675],[9290,3675]],[[9290,3420],[9290,3730]]),
    panel('lowerOrlop','Plate V · Lower orlop',9260,4260,490,'Platform','lowerLeft',[[9262,4158],[9198,4158],[9195,4372],[9261,4372]],[[9262,4090],[9261,4430]])),
  q(0,'gallery','Aft gallery',['orlop',59,0,25],'Does the solid platform line start at the left wall of the switchboard?',
    'On the right, find the corner under “Switch Board”. Follow the solid line to the right. Leave the dashes to its left out of the platform.',
    'Starts at the wall','Different start',
    'Plate V separates the air space over the dynamos from the switchboard platform. The solid profile stroke starts at the corner. The dashes extend above the machinery and the fresh water tanks at the sides. The labels do not establish the width of the opening.',
    panel('orlop','Plate V · Orlop',2760,3600,620,'Platform edge','upperRight',[[2786,3438],[2789,3600],[2792,3767]]),
    panel('profile','NARA · Profile',380,604,465,'Start','lowerRight',[[417,616],[418,616],[461,616],[515,618]])),
  q(0,'seam','Engine well',['E',81,-4,29],'Are the short stair bars on the right side of the same long wall?',
    'Follow the orange wall down to the bars. Ignore the torn paper on F. Look for the casing edge turning around the bars.',
    'Bars on the right','Different wall',
    'Bulkhead L stays fixed. The small local return is separated from the long casing edge. The proposal stops using point corrections to pull these corners together. The direction of the short stair remains open.',
    panel('E','Plate IV · E deck',3774,4972,480,'L','lowerLeft',[[3744,4821],[3747,4996],[3747,5148]],[[3785,4952],[3787,5081],[3914,5081]]),
    panel('F','Plate V · F deck',3620,1242,480,'L','lowerLeft',[[3597,1070],[3599,1215],[3600,1410]],[[3635,1210],[3635,1353],[3775,1353]])),
  q(1,'entrance','B entrance',['B',40,0,36],'Does the deck project aft around the second-class entrance?',
    'Trace the diagonal shoulder and the short upright outside the entrance. The dashed guide shows a straight end.',
    'Keep the projection','Straight end',
    'The bridge deck starts farther forward at the sides. A straight edge cuts off the aft second-class stair. The two ends of this deck are compared on separate sheets.',
    panel('B','Plate IV · B deck',2228,966,1050,'Shoulder','upperLeft',[[2269,598],[2268,760],[2101,865],[2101,1181],[2273,1279]],[[2268,582],[2273,1360]]),
    panel('nara-b','NARA · B deck',1510,450,831,'Shoulder','upperLeft',[[1545,92],[1545,276],[1413,357],[1413,600],[1544,682]],[[1545,70],[1544,840]])),
  q(1,'terrace','A promenade',['A',45,0,40],'Does the narrow middle projection widen in three steps?',
    'Start at the left tip and follow the upper edge to the right. Count the three turns toward the outside.',
    'Three steps','Different edge',
    'The broad promenade starts well forward of the narrow centre extension. The trial uses the three changes of width from Plate III and holds the opposite side symmetric.',
    panel('A','Plate III · A deck',2425,4644,1070,'First step','lowerLeft',[[2132,4761],[2445,4757],[2445,4594],[2582,4594],[2582,4509],[2655,4509],[2655,4340],[2773,4340]]),
    panel('nara-a','NARA · A deck',1638,265,860,'First step','lowerLeft',[[1424,364],[1670,364],[1670,233],[1779,233],[1779,161],[1838,161],[1838,32],[1934,32]])),
  q(1,'boatEnd','Boat deck',['boat',56,0,38],'Does the aft edge step inboard before it crosses the deck?',
    'Follow the top outline down to the orange corner. The short horizontal ledge should lead left to the narrower end.',
    'Stepped end','Different end',
    'The after terrace sits above A deck. Its end is measured independently of the B entrance. On NARA the lift fixes the nearby longitudinal scale. This outer stroke is a separate check.',
    panel('boat','Plate III · Boat deck',2904,3316,960,'Step','upperLeft',[[2920,3046],[2920,3204],[2748,3205],[2750,3590]]),
    panel('nara-boat','NARA · Boat deck',2009,250,755,'Step','upperLeft',[[2030,32],[2030,156],[1890,156],[1891,462]])),
  q(2,'frontage','B deck side',['B',114,10,32],'Do both orange marks follow the cabin side of the double line?',
    'On each drawing, follow a cabin divider up to the lower black line. Check that the orange mark follows that line.',
    'Both marks match','A mark is off',
    'This check records where the cabin walls end on each drawing. The 1911 plan shows a wide promenade beyond the cabins. The NARA plan for Titanic shows the cabins reaching the ship’s side here, so the 3D preview follows that layout. Confirming the marks leaves the choice of source unchanged.',
    panel('B','1911 · Plate IV',5170,577,810,'Cabin side','lowerRight',[[4886,624],[5220,617],[5420,615],[5554,616]]),
    panel('nara-b','NARA · Titanic',3820,124,690,'Cabin side','lowerRight',[[3510,73],[3810,72],[3970,72],[4105,75]])),
  q(2,'wings','Bridge wings',['boat',198,0,38],'Does the solid edge curve from the wing to the front of the bridge?',
    'Start at the short crossbar. Follow the continuous black curve down to the square corner. Ignore the broken line farther right.',
    'Curved front','Different front',
    'Both drawings distinguish the projecting deck edge from the inner wheelhouse. The trial uses the Plate III curve, reflected about the centreline. The NARA ends project about 40 cm farther forward. The run between them agrees much more closely.',
    panel('boat','Plate III · Boat deck',8445,3265,620,'Solid edge','upperRight',wingEdge),
    panel('nara-boat','NARA · Boat deck',6383,228,500,'Solid edge','upperRight',naraEdge))
];
for(const panel of envelopeChecks.find(q=>q.id==='wings').panels){
  const a=panel[5];a.target=a.trace[Math.floor(a.trace.length/2)];a.gap=panel[4]*.046;
}
export const envelopeSources=Object.fromEntries(envelopeChecks.flatMap(q=>q.panels.map(([id,,x,y,w,a])=>{
  const [maxX,maxY]=a.nara?[8280,960]:a.sheet==='profile'?[1120,1040]:[10700,5600];
  const u=Math.max(0,Math.floor(x-w)),v=Math.max(0,Math.floor(y-w*.84));
  return [id,{path:'envelope/'+id+'.png',origin:a.origin,window:[u,v,Math.min(w*2,maxX-u),Math.min(Math.round(w*1.68),maxY-v)]}];
})));
