// Source pixels in the unbent strips. Numbers reference the second sweep,
// strings reference original finder ids. Never use a symbol as a floor cut.
const seed={
  14:["boat",3802,199],
  15:["boat",3794,746],
  18:["boat",2866,626],
  19:["boat",2866,326],
  25:["boat",2243,630],
  26:["boat",2241,342],
  154:["D",6626,286],
  169:["D",3510,510],
  217:["E",6606,662],
  222:["E",6388,590],
  228:["E",7210,475],
  285:["F",2830,664],
  286:["F",2910,194],
  287:["F",1545,238],
  288:["F",6628,302],
  300:["F",6599,342],
  421:["nara-boat",3534,469],
  422:["nara-boat",3750,678],
  425:["nara-boat",3748,310],
  428:["nara-boat",6199,194],
  429:["nara-boat",6191,810],
  433:["nara-boat",4765,350],
  436:["nara-boat",3862,191],
  437:["nara-boat",3854,746],
  438:["nara-boat",2924,618],
  439:["nara-boat",2924,318],
  447:["nara-boat",2291,614],
  448:["nara-a",3546,454],
  449:["nara-a",6192,190],
  450:["nara-a",6189,790],
  451:["nara-a",6291,190],
  453:["nara-a",3752,678],
  454:["nara-a",3750,314],
  458:["nara-a",6289,794],
  477:["nara-b",412,610],
  478:["nara-b",6294,186],
  479:["nara-b",1079,278],
  484:["nara-b",6946,338],
  485:["nara-b",6264,830],
  488:["nara-b",3518,489],
  489:["nara-b",1516,162],
  490:["nara-b",1073,698],
  491:["nara-b",6939,674],
  494:["nara-b",1517,834],
  499:["nara-b",6532,390],
  540:["nara-c",3530,503],
  544:["nara-c",7158,525],
  549:["nara-c",7258,690],
  551:["nara-c",2402,762],
  553:["nara-c",1080,294],
  555:["nara-c",6948,694],
  556:["nara-c",6948,378],
  559:["nara-c",1544,186],
  561:["nara-c",6513,434],
  562:["nara-c",1088,698],
  564:["nara-c",3506,527],
  574:["nara-c",1549,798]
};
export function readings(add,attach,context){
  const at=(d,u,v)=>[d,u,v];
  let section='Well decks';
  const row=(id,name,why,points,options={})=>add({id,name,why,section,points:points.map(p=>seed[p]??p),...options});
  const edge={edge:true,source:'Inquiry · B and C decks'};
  row('bridge-aft-p','Aft bridge ladder · port','The Titanic sheets show a run at the after end of the bridge. The 1911 arrangement by the crane differs. Follow the Titanic pair.',[559,489],edge);
  row('bridge-aft-s','Aft bridge ladder · starboard','Second of the two ladders to the aft well. The ends are offset on paper. Keep the slope and landing extents open.',[574,494],edge);
  row('bridge-fore','Forward bridge ladder · port','The two former single sightings are one ladder at the forward end. The arrows on the Titanic plans read in opposite directions from the two decks.',[561,499,'C-34','B-26'],edge);
  for(const [i,side] of ['port','starboard'].entries()){
    const p=!i;
    row('poop-'+i,'Poop · '+side,'Run off the forward lip of the poop into the aft well. Do not cut a second hole behind the edge.',p?[553,479,'C-3','B-3']:[562,490,'C-4','B-4'],edge);
    row('fore-'+i,'Forecastle · '+side,'Run at the after lip of the forecastle into the forward well. The well itself has no continuous B floor.',p?[556,484,'C-35','B-27']:[555,491,'C-36','B-28'],edge);
  }
  section='Promenade & Boat';
  const upper={source:'Inquiry · Boat and A decks'};
  for(const [i,side] of ['port','starboard'].entries()){
    const p=!i;
    row('bridge-low-'+i,'Bridge lower run · '+side,'Keep this B to A leg forward of the next one. A is a landing with two separate runs.',p?['B-25','A-15',478,451]:['B-24','A-16',485,458],upper);
    row('bridge-up-'+i,'Bridge upper run · '+side,'The A to Boat leg lies about three metres aft of the lower run. Do not average them into one footprint.',p?['A-14','boat-19',449,428]:['A-13','boat-18',450,429],upper);
    row('amid-'+i,'Beside No. 3 funnel · '+side,'A ladder on each side here is independently described. Keep the two transverse positions separate.',p?[454,425,'A-9','boat-6']:[453,422,'A-10','boat-5'],upper);
    row('iron-'+i,'Aft iron ladder · '+side,'The inquiry records two vertical crew ladders. The after corners locate the search area only. Do not treat the A deck crane as a landing.',[p?at('nara-boat',1884,170):at('nara-boat',1881,751)],{...upper,edge:true,hold:true,levels:['A','boat']});
  }
  section='Passenger routes';
  row('second-g','Aft second class · G access','The inquiry establishes access down to G. G shows a single port run. The turn at F and the opening remain unmeasured.', ['G-4','F-3'],{source:'Inquiry · B deck and means of escape / 1911 p. 288'});
  row('aft-ef','Beside aft second · inner','Follow the inner F flight up toward E. The outer flight belongs to the next rise. The E and F symbols are laterally offset.', ['F-4','E-5']);
  row('aft-gf','Beside aft second · outer','There is a second flight farther out on F. It pairs with the previously isolated G mark.', ['G-5',287]);
  row('dining','Third class dining','Four lanes form the wide stair between the two saloons. They straddle H in plan. The bulkhead below E makes the separation of the two sides critical.',[at('F',4278,487),at('E',4282,470),'F-17'],{hold:true,source:'Inquiry · F deck'});
  const third={source:'Inquiry · D deck'};
  row('open-p','Forward promenade · aft port','The after pair on D is separate from the published forward pair. This port arm continues below E.', ['E-49',154],third);
  row('open-s','Forward promenade · aft starboard','The matching starboard arm reaches E. There is no corresponding continuation in the inquiry.',[217,'D-23'],third);
  row('open-f','Forward promenade · port to F','The paired marks and the inquiry support this additional leg to F on the port side only.',[288,'E-49'],third);
  row('court','Squash court · open height','The G playing floor needs clear height through F. Reserve the inner court up to the bunker hatch. Keep the aft gallery and side stairs out of the opening.',[at('G',6500,485),at('F',6504,486)],{hold:true,outline:['F',6368,394,6640,580],source:'1911 · F and G plans / profile'});
  row('gallery','Squash gallery','A short transverse run at the after wall connects the G court to the F gallery. It is separate from the stair on the starboard side.', ['G-16','F-25']);
  row('court-side','Court side · starboard','The orphan F mark has a matching E run by the pantry. Keep it separate from the lower mail stairs.', ['F-26',222]);
  section='Crew & service';
  row('stewards','Stewards’ stair','One continuous route from E to Boat between the engine room and No. 3 uptake. Preserve the paired lower marks and the narrower upper runs. Check the casing edge before trimming any floor.', ['E-22','D-11','E-23',169,'C-18','C-19','B-16','A-7',421,448,488,540,564],{source:'Inquiry · Boat and A decks',hold:true});
  row('restaurant','Restaurant spiral · D base','The same round stair appears on D, C and B. The published shaft starts on C. A base on D must clear the turbine casing. A shaft outline alone does not give the exits.',[at('D',2767,416),at('C',2768,421),at('B',2772,430)],{source:'1911 p. 297 · kitchen stair',hold:true});
  row('crew','Forecastle crew · centre','Two central flights on C and a bank farther forward on D and E. Keep the stations separate until the turn between them is established.', ['C-42',at('D',7210,479),'C-43',228,544],{hold:true});
  row('fire-p','Firemen’s mess · port','Short straight run above the spiral head, outboard of the circular shaft. The spiral itself terminates on D.', ['D-31','C-44']);
  row('fire-s','Firemen’s mess · starboard','Separate straight stair from D to C beside the other spiral. The C plan also shows the outboard run on Titanic.', ['D-30','C-45',549]);
  row('hospital','Hospital · starboard','Both sheets show a run, but the centres differ by over a metre. Preserve both readings until the intermediate landing or the drawing difference is explained.', ['D-5','C-9',551],{hold:true});
  row('cross-m','Cross stair at M','The D and E marks sit on the division. The wall side changes with registration. Do not pull the wall onto these treads.', ['D-3','E-14','E-15'],{hold:true});
  row('stores-d','Potato stores · port','The D run is immediately beside a small H symbol. Keep the stair and the possible stores hoist distinct.', ['E-17','D-4']);
  row('service-s','Aft service · starboard','Matching runs on F and E to starboard, beside the machinery boundary.', ['F-7','E-16']);
  row('office','Engineers’ offices · port','The E drawing has a matching bank on F beside the linen space.', ['E-21',286]);
  row('recess','Engine recess · starboard','There are treads on both sheets beside L. Their relation to the casing recess needs a section before a landing can be placed.', ['E-20',285],{hold:true});
  row('beside-grand','Beside forward Grand · port','A separate narrow service run, outside the main stair and lift bank.', ['D-15','E-42']);
  row('service-fwd','Forward service · starboard','The short E and D runs coincide aft of the squash court.', ['E-47','D-21']);
  row('port-bank','Forward service · port bank','The two close F rows face a wider mark on E. Retain the two lanes without assuming a single stair width.', ['F-28','E-48','F-29']);
  section='Stores & mail';
  row('stores-o','Stores · Orlop to G','Start in the lower stores and follow the port run. The two lanes on F are separate.', ['orlop-5','G-11']);
  row('stores-g','Stores · G to F','Use the inner F lane for the lower connection. The original F finder enclosed both lanes.', ['G-11',at('F',2216,205),'F-6']);
  row('stores-e','Stores · F to E','Use the outer F lane to reach the E stores, offset from the lower run.', [at('F',2216,174),'E-13']);
  row('mail-o','Mail · Orlop to G','The outer G run pairs with the mail room on the orlop. A separate small square lies aft.', ['orlop-10','G-17']);
  row('mail-f','Mail · G to F','The inner G run lines up across the beam with the F stair. Its fore and aft offset still needs a landing.', ['G-18','F-30']);
  row('baggage','Baggage · port','The possible lower return beside No. 3 hatch is close to the promenade stair. The F mark could belong to that bank. Avoid counting it twice.', ['G-19',300],{hold:true});
  section='Machinery';
  for(const [n,a,b] of [[3,'F-14','E-25'],[2,'F-19','E-34'],[1,'F-24','E-44']]){
    row('wing-'+n,'No. '+n+' casing · port','Separate F to E wing stair. Check the adjacent bunker roof and bulkhead before setting its opening. This does not locate an escape inside the casing.',[a,b]);
    context('Uptake '+n,'Boiler rooms '+(7-2*n)+' and '+(8-2*n)+' require escape access to E and Boat within this casing. The trunk is published. The two internal ladder paths are unresolved.','Inquiry · crew escapes');
  }
  context('engine casing','Engine-room ladders and gratings must reach Boat. The casing establishes the envelope only.','Inquiry · crew escapes');
  context('Turbine','Check the turbine room route to Boat independently. The published opening ends at D. Do not join it straight through the restaurant.','Inquiry · crew escapes');
  context('Firemen’s passage','The passage and both spirals are published. The forward pipe tunnels, electric room and after tunnels also require separate escape routes to E.','Inquiry · crew escapes');
  section='Hoists & fittings';
  const loose={hold:true,source:'1911 p. 307 · service lifts',context:true};
  row('stores-lift','Stores hoist','An H beside the D stair and a small enclosure below the stores are possible hoist evidence. The reported 33 ft 6 in travel to D is a check, not a measured shaft position.',[at('D',2298,222),at('G',2312,225)],loose);
  row('mail-lift','Mail hoist','The forward mail hoist is documented separately from the stairs. Compare the small squares on G and Orlop. Exact endpoints are open.',[at('G',6373,636),at('orlop',6342,632)],loose);
  row('officer-lift','Pantry hoist gear','The Titanic plan labels hoist gear alongside the pantry. It may serve the officers’ pantry. The drawing does not establish its lower terminus.',[at('nara-boat',3586,550)],loose);
  row('pantry-lift','Restaurant hoist','The 19 ft 6 in D to B hoist is documented. Inspect this pantry area as a search region only. Do not assign the adjacent circular stair to the lift.',[at('B',2700,400)],{...loose,levels:['D','C','B']});
  for(const [id,points] of [['Aft',['F-16']],['Central',['E-30','F-18']],['Forward',['E-45']],['Starboard',['E-38']]]){
    row('ash-'+id,id+' ash gear',id==='Starboard'?'The F space beside this E mark says ASH EJ. A passenger stair here is unproven.':'Equipment marks near the sides. Track the ash system separately from the stair count. Individual vertical runs are unplaced.',points,{hold:true,context:true,source:'1911 pp. 238, 240 · ejectors and hoists'});
  }
  section='Ends & shafts';
  const area={context:true,hold:true,source:'1911 · compare adjacent plans'};
  row('foremast','Foremast partners','Aligned round marks below the forecastle indicate the mast passes B and C. Keep the rake, diameter and lower step separate from this comparison.',[at('B',7111,487),at('C',7097,481)],area);
  row('mainmast','Mainmast partners','The mainmast is marked through the centre of the after second-class entrance area on B and C. The two rings differ in size.',[at('B',1631,501),at('C',1640,482)],area);
  row('chain','Chain locker','The profile shows a tall locker. Keep this space clear of accommodation. Check its sides and the adjacent stores independently.',[at('F',7755,480),at('G',7760,483)],{...area,levels:['G','F','E','D']});
  row('fore-end','Forward stores · centre','Repeated little squares on the forward side of the locker line up below the windlass. A vertical fitting or access is plausible. They do not establish stair treads.',[at('F',7837,480),at('G',7846,483),at('E',7825,476),at('D',7855,480)],area);
  row('aft-end','After stores · centre','Small enclosures beside the steering space and after stores. Check the offset on C and the end of the passage before assuming a continuous shaft.',[at('F',543,482),at('E',534,479),at('C',571,483)],area);
  row('aft-centre','Aft passage · D','A short band at the end of the D passage resembles steps. No distinct flight below is established.',[at('D',514,481)],area);
  section='Local steps';
  const local={context:true,local:true};
  row('skylight','Poop platform','Short stair to a raised area of the poop. No matching full-deck connection.',[477,'B-2'],local);
  row('compass','Compass platform','Above the Boat deck roof. Exclude from inter-deck flights.', ['boat-7'],local);
  for(const [i,q] of [['2',['boat-8',433]],['3 port',[14,436]],['3 starboard',[15,437]],['4 port',[19,439]],['4 starboard',[18,438]],['aft port',[26]],['aft starboard',[25,447]]])
    row('roof-'+i,'Boat roof · '+i,'Short access above Boat level. No evidence here for a new opening down to A.',q,local);
  for(const id of ['F-22','F-23'])row(id,'Pool steps · '+(id==='F-22'?'aft':'forward'),'Steps into the pool on F, not access to G.',[id],local);
  for(const [id,ids] of Object.entries({
    second:['boat-1'],aftSecond:['B-5'],grand:['boat-9'],aftGrand:['A-5'],'aft-third':['E-1'],
    'forward-third starboard':['C-38','G-22'],'forward-third port':['C-40'],'engineer bow stairs starboard':['G-23']
  }))attach(id,ids);
}
