import aft from '../../evidence/aft-stairs/windows.json' with {type:'json'};
import fore from '../../evidence/stairs/windows.json' with {type:'json'};

// Keep the source identity and full-sheet pixels even on the small views.
export const junctionGroups=['Aft Grand · Profile','Aft Grand · Plans','Second class','Beside M'];
const sources={
  side:['aftGrand-profile','profile','NARA · Profile'],
  b:['aftGrand-B','B','1911 · B'],c:['aftGrand-C','C','1911 · C'],
  nb:['aftGrand-nara-b','nara-b','NARA · B'],nc:['aftGrand-nara-c','nara-c','NARA · C'],
  sc:['second-C','C','1911 · C'],sn:['second-nara-c','nara-c','NARA · C'],
  sd:['second-D','D','1911 · D'],se:['second-E','E','1911 · E'],sf:['second-F','F','1911 · F'],
  sp:['second-profile','profile','NARA · Profile']
};
export const junctionSources=Object.fromEntries(Object.entries(sources).map(([key,[file,d,label]])=>{
  const grand=file.startsWith('aftGrand');
  const [u,v]=(grand?aft:fore)[file];
  return [key,{d,label,path:(grand?'aft-stairs/':'stairs/')+file+'.png',window:[u,v,key==='sp'?620:660,key==='sp'?1020:500]}];
}));
function p(key,level,span,tag,direction,trace){
  const [x,y]=trace[1];
  const {d,label}=junctionSources[key];
  return [key,label+(d==='profile'?' · '+level:''),x,y,span,{trace,tag,direction,ref:[],level:level.split(' to ')[0]}];
}
function q(group,id,title,question,hint,yes,no,detail,...panels){
  const plan=junctionSources[panels[0][0]].d!=='profile';
  return {group,id,title,question,hint,yes,no,detail,panels,plan,core:group<2?'aftGrand':'second'};
}
export const junctionChecks=[
  q(0,'foot','Foot of stairs','Do the sloping steps start at these two floor corners?',
    'Start on the floor at the left. Look for the first point where the stairs rise to the right.',
    'Both starts match','Different starting point',
    'These two levels share a side drawing. The visible floor junction may differ from the centre of the curved first tread in plan. The two endpoints are measured separately.',
    p('side','B',242,'B floor','lowerLeft',[[5108,3014],[5190,3014],[5298,2945]]),
    p('side','C',242,'C floor','lowerLeft',[[5106,3130],[5181,3130],[5295,3063]])),
  q(0,'turn','Turn','Does each slope end at the left edge of the horizontal steps?',
    'Follow the sloping pair of lines up to the first upright. Check both corners in the clear area between the orange strokes.',
    'Both reach that edge','Another turn',
    'These are the two profile turns that fall aft of the current model. A flight viewed from the side can show a post, a tread end or a landing. This reading locates the visible corner only.',
    p('side','B',232,'Upper turn','lowerRight',[[5193,3012],[5298,2945],[5298,2903]]),
    p('side','C',232,'Lower turn','lowerRight',[[5184,3128],[5294,3063],[5295,3020]])),
  q(0,'boundary','Forward wall','Do the short steps stop at the first of the two tall lines?',
    'Read the horizontal steps from left to right. Look for the narrow empty strip before the next upright.',
    'They stop at the first','Different wall',
    'The strip separates the stair from the engine casing. Its far side provides a check on the position of the entire stair group. This does not assign a use to the strip.',
    p('side','B',212,'B edge','upperRight',[[5298,2945],[5385,2945],[5386,3008]]),
    p('side','C',212,'C edge','upperRight',[[5294,3063],[5385,3063],[5385,3111]])),
  q(1,'bPost','B landing','Do the curved stair edges meet the post at the start of the return on B?',
    'Find the small circle at the narrow end of the fan. Look for the return steps running to the right of it.',
    'Both meet the post','Wrong post',
    'The small post is a local reference shared by the fan and the return. We can compare its distance to the casing without stretching either plan to fit the profile.',
    p('nb','B',220,'Post','upperLeft',[[5245,8020],[5304,8028],[5304,7958]]),
    p('b','B',220,'Post','upperLeft',[[4244,945],[4299,958],[4299,888]])),
  q(1,'cPost','C landing','Does the lower side of the fan end at the marked post on C?',
    'Follow the curved edge from the lower left. Check the junction with the short dashed steps to the right.',
    'Both end here','Different junction',
    'The other side of the fan checks whether the C turn was picked consistently. The plan and profile are compared after the trace is identified.',
    p('nc','C',215,'Post','lowerLeft',[[5230,9728],[5292,9714],[5292,9771]]),
    p('c','C',215,'Post','lowerLeft',[[4228,2382],[4282,2365],[4282,2425]])),
  q(1,'strip','Casing strip','Do the dashed steps end on the left side of the close pair of lines?',
    'Follow the steps right. Look closely at the two lines just before the narrow lettered strip.',
    'Left line on both','I see a different edge',
    'The stair edge and the adjacent wall have separate strokes on C. Reading the far edge of this strip as the stair limit would increase the apparent return depth.',
    p('nc','C',155,'Tread ends','upperLeft',[[5369,9528],[5369,9568],[5369,9625]]),
    p('c','C',155,'Tread ends','upperLeft',[[4357,2194],[4357,2237],[4357,2295]])),
  q(2,'liftBack','Lift entrance','Does the left lift wall align with the left ends of both flights on C?',
    'Find the rectangular lift between the stairs. Follow its left side up and down to the two rows of steps.',
    'The three edges line up','I see a setback',
    'The NARA plan labels the lift. Plate IV leaves the box blank. This tests the aft face of the lift independently of the wall at the back of the landing.',
    p('sn','C',331,'Lift edge','left',[[3968,9542],[3967,9640],[3967,9741]]),
    p('sc','C',331,'Lift edge','left',[[3029,2217],[3029,2321],[3030,2423]])),
  q(2,'liftFront','Landing start','Do the steps on the upper side stop at the right wall of the lift?',
    'Follow the right side of the centre box up to the last printed tread. Compare D with E.',
    'They share that edge','Different edges',
    'The port flight is clearer on E. The other flight is drawn shorter. This checks the start of the landing before comparing its depth with the floor above.',
    p('sd','D',228,'D lift','right',[[3119,3429],[3119,3491],[3120,3580]]),
    p('se','E',228,'E lift','right',[[2985,4715],[2985,4799],[2986,4867]])),
  q(2,'landing','Profile landing','Do both sloping flights meet the left end of the flat landing?',
    'Follow the paired diagonals to their point on the right. The landing runs horizontally from that point to the next wall.',
    'Both meet at the corner','Different landing',
    'The earlier D–C control used the diagonal at row 3179. The horizontal landing runs at row 3192, about 32 cm lower. Follow the long line across to its left endpoint. The landing depth is measured to the wall on the right.',
    p('sp','D to C',238,'Upper turn','upperRight',[[3965,3117],[4053,3192],[4154,3192]]),
    p('sp','E to D',238,'Lower turn','upperRight',[[3965,3253],[4053,3314],[4155,3314]])),
  q(3,'landingEnd','Landing end','Does the long landing end at the left side of the little stair on both decks?',
    'Trace the upright on the right of the open landing down to the row of short horizontal steps.',
    'Both end on the left','Another boundary',
    'The D bulkhead was already identified at the far side of the little stair. This checks the landing itself against E. A common landing depth can survive a shift of the entire symbol.',
    p('sd','D',309,'Landing edge','left',[[3200,3420],[3201,3540],[3203,3650]]),
    p('se','E',309,'Landing edge','left',[[3070,4715],[3073,4852],[3074,4942]])),
  q(3,'firstBar','Top of symbol','Does the small stair begin closer to the centreline on D than on E?',
    'Look for the first horizontal bar below the thin centreline. On E, check for a clear space before the bars begin.',
    'Closer on D','Different spacing',
    'This tests the printed extent of the short flight. It does not assume a direction of travel or a count of physical risers.',
    p('sd','D',173,'First bar','lowerRight',[[3209,3541],[3240,3541],[3241,3614]]),
    p('se','E',173,'First bar','lowerRight',[[3075,4852],[3112,4852],[3113,4914]])),
  q(3,'through','Wall below','Does the wall continue down past the landing on the left side of the little stair on E?',
    'On E, follow the wall down through the lower corner. Compare the same corner on F, where the small stair is absent.',
    'Left wall continues','Another wall continues',
    'This checks which side of the small stair carries the through wall below D. The nearby service stair farther right on F is outside the landing. This check does not move bulkhead M.',
    p('se','E',231,'E corner','lowerLeft',[[3074,4852],[3074,4944],[3074,5039]]),
    p('sf','F',231,'F corner','lowerLeft',[[2916,1078],[2917,1163],[2919,1252]]))
];