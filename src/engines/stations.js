import {steamCircuit} from '../ship/steamCircuit.js';
import {governorPosition} from '../walk/parsons.js';
import {stationNames} from '../ship/engineMotion.js';
import {add} from '../walk/plantParts.js';

// All camera positions, callouts and readings are in the same metres as
// the running equipment. The cameras travel with the fitted machinery.
export function stations(tank,side,selected=null){
  const {drive:d}=tank,{room:r}=d,e=r.banks[side>0?0:1],s=e.s;
  const [aft,ip,hp,fore]=e.stations;
  const q=e.stations,mark=(j,h=0,v=0,u=0)=>[q[j].x+u,q[j].y+s*v,q[j].z+h];
  const station=(id,title,subject,description,at,offset,facts,source,o={})=>
    ({id,title,subject,description,at,eye:add(at,offset),facts,source,...o});
  const index=Number.isInteger(selected)&&q[selected]?selected:null;
  const crank=index??2,rod=index??1;
  const cylinders=q.map((c,i)=>{
    const type=c.type==='LP'?'Two slide valves':c.type==='IP'?'Two piston valves':'One piston valve';
    const text=[
      'The after cylinder shares the last expansion with its forward twin. The two pistons reach the top only 54° apart. Pause here and step through the turn.',
      'The first receiver brings steam here from the small high-pressure cylinder. The two piston valves beside this bore rise and fall together on one yoke.',
      'Boiler steam first enters the smallest cylinder. Watch the double-acting piston work on both strokes. The valve at its aft side admits and releases steam at opposite ends.',
      'The forward low-pressure piston takes the other branch of the intermediate exhaust. Its long stroke is identical to the smaller pistons. The larger face gives expanding steam more area to work on.'
    ][i];
    return station('c'+i,stationNames[i],['The after LP','Second expansion','First admission','The forward LP'][i],text,
      mark(i,(c.top+c.bottom)/2-c.z,0,c.reach*.388),[.24,-s*6.354,.556],
      [['Bore',Math.round(c.bore/.0254)+' in'],['Valve gear',type],['Top dead centre',[260,106,0,206][i]+'°']],
      'Shipbuilder, pp. 52–55 and Plates VII–VIII. Bore, stroke and valve count are documented. The exposed piston, rings and port geometry are reconstructed.',{cut:true,cyl:i});
  });
  const engine=[
    station('bank','Complete engine','Four cranks, three stages',
      'Start at the small high-pressure cylinder. Steam expands into the intermediate cylinder, then splits between the two large end cylinders. Select a label to look inside.',
      [e.x-.477*s,e.y,e.z+3.91],[s>0?-7.26:7.26,-s*22.86,5.12],
      [['Design speed','75 rpm'],['Stroke','75 in · 1.905 m'],['Indicated power','15,000 hp per engine']],
      'Shipbuilder, pp. 52–55, Figs. 53–55 and Plates VII–VIII. Colours, finishes, fasteners, link dimensions and small pipe runs are interpretations.',
      {tags:q.map((c,i)=>['c'+i,['Aft LP','IP','HP','Forward LP'][i],[c.x,c.y,c.top+.233]]).concat([
        ['rod','Connecting rod',mark(rod,1.19,-.22)],['valves','Valve gear',mark(crank,2.82,0,q[crank].reach)],['crank','Crankshaft',mark(crank,.19,-.61)]])}),
    ...[2,1,3,0].map(i=>cylinders[i]),
    station('crank','Crankshaft & balance','An uneven rhythm',
      'Follow the offset pins. After the high-pressure piston reaches the top, successive cranks follow at intervals of 106°, 100°, 54° and 100°. The two engines turn outwards when running ahead.',
      mark(crank,.41,-.23),[-1.82,-s*5.59,.735],
      [['Crank & thrust shaft','27 in'],['Crank radius','37½ in'],['Crankshaft weight','118 tons']],
      'Plate VII and Fig. 59 show the built shaft. Crank sequence and handedness follow Samuel Halpern’s account of Yarrow, Schlick and Tweedy balancing.',{cyl:crank}),
    station('rod','Rod & crosshead','From slide to circle',
      'At the top, bronze slippers guide the crosshead in a straight line. Follow the big end below as it turns around the shaft. The rod swings without changing length.',
      mark(rod,2.46,-.19),[2.65,-s*7.438,.671],
      [['Pin centres','3.96 m · estimated'],['Throw','952.5 mm']],
      'Fig. 54 shows the guide and piston rod. Pin spacing and bearing proportions are inferred from the vertical space below the cylinder.',{cyl:rod}),
    station('valves','Stephenson link motion','Two eccentrics, one valve',
      'Try slow ahead, then order astern. Two offset discs drive opposite ends of the slotted link. As it swings across, the sliding block picks up motion from the other end.',
      mark(crank,2,-.082,q[crank].reach),[1.615,-s*6.952,1.365],
      [['Eccentrics per cylinder','2'],['Reverser','Brown hydraulic']],
      'Shipbuilder, p. 55. The link is solved with fixed rod lengths and a straight slot. Travel, angular advance and cutoff are illustrative.',{cyl:crank}),
    station('wheel','Turning wheel','Turning the shaft',
      'Engage the turning gear below. Once this shaft stops, the small pinion slides into mesh and the steam turning engine moves the cranks slowly for inspection. A new order withdraws it.',
      [e.a-.227,e.y+s*.24,e.z],[-5.27,s*1.754,1.046],
      [['Location','After end'],['Drive','Steam turning engine']],
      'Fig. 54 shows this wheel at the near end of the engine under erection. The Shipbuilder p. 55 gives steam drive. The reduction, travel and 1½ rpm speed are illustrative.'),
    station('guides','Upper framework','Holding the cylinders',
      'Each cast standard spreads into two feet over the open crank. From the end you can see how the frames lean in towards the cylinder. Switch off Frames to remove the inboard castings.',
      mark(0,3.974,0,1.8),[-16.891,-s*4.516,1.071],
      [['Arrangement','Inverted'],['Working faces','Double acting']],
      'Compare the transverse section in Fig. 53 with the erected engine in Fig. 54. No individual pattern drawings were used.')
  ];
  const throttle=steamCircuit(d,tank.plant).sides[side===1?0:1].throttle;
  const room=[
    station('aisle','Between the engines','The crank floor',
      'Look up between the mirrored engines. The starting platform is ahead. Two flights rise back towards you, one to each bank of crossheads. Choose Walk aboard for first-person access.',
      [ip.x,1.167,e.z+1.124],[-6.0,.045,-1.029], [['Bulkheads','L to K'],['Length',(r.K-r.L).toFixed(2)+' m']],
      'Plate VIII defines the beds and the adjacent pumps. The working floor remains at tank-top level outside the raised platform. Exact routes of the open stairs are inferred.',
      {fov:71,tags:[['guide','Guide gallery',[ip.x,1.71,r.mid]],['stand','Controls',[r.aft,0,r.start]],['floor','Port crank',[aft.x,3.41,aft.z]]]}),
    station('stand','Starting platform','Answering the bridge',
      'Change the engine order below. The telegraph needles move immediately. The rev counters follow as the engines gather speed. In an emergency reversal, the links cross through neutral before the shafts turn back.',
      [r.fwd-.61,0,r.start+1.315],[-5.132,0,.792],[['Telegraphs','12 ft apart'],['Main stop valves','21½ in']],
      'Plate VIII, Shipbuilder p. 49 and Halpern describe the controls near the forward cylinder. The dial art, stand, indicated boiler pressure and rail layout are interpretive.',{fov:56}),
    station('gauge','Port telegraph & controls','Order and answer',
      'Watch the large order pointer, the smaller steam and revolution gauges and the reversing lever. Try independent orders with only the port engine ahead.',
      [r.controls[0].x-.58,1.789,r.start+1.338],[-2.25,-1.116,.249],[['Steam scale','Boiler reference'],['Counter','Live shaft rpm']],
      'A representative dial, not a transcription of a surviving face. Remote orders are acknowledged automatically. The pressure dial is a reference, not a pressure simulation.',{fov:43}),
    station('governor','HP throttle & governor','If a screw races',
      'Order full ahead and watch the red band rise. Simulate a severe race on this side. The governor closes the throttle and holds it shut until the shaft stops. The other engine keeps working.',
      add(throttle,[0,0,-.987]),[-2.504,-s*1.928,-.454],[['Actuator','Brown hydraulic'],['Governor','Aspinall']],
      'The Shipbuilder p. 50 describes the governor and Brown engine. The button triggers the response directly. Spindle stroke, regulator travel, hydraulic lines and timing are illustrative. A fresh order is required at rest.',{fov:53}),
    station('reverse','Hydraulic reverser','From lever to links',
      'Change the order from ahead to astern. The ram alongside the starting platform raises or lowers the long bright rod. Follow it to the arm that rocks the common shaft above the valve links.',
      [r.controls[0].x-1.823,2.613,r.start+3.074],[-2.457,-3.525,.51],
      [['Ram','Brown hydraulic'],['Direction','Live gear position']],
      'The Shipbuilder p. 55 describes individual adjustment on each link. The stand position, linkage dimensions and travel are estimates.',{fov:62}),
    station('floor','Port crank close-up','The open bed',
      'The casing stops high above the floor. Between its columns you can watch the rods pass the bearing caps, side by side with the valve eccentrics.',
      [aft.x,4.987,e.z+.546],[.358,-4.164,.171], [['Shaft height',(e.z-e.base).toFixed(2)+' m above tank']],
      'Plate VII places the running centre. Bearing caps, oil piping and clearances between forgings are estimates.',{fov:59}),
    station('guide','Guide gallery','Eye level with the guides',
      'The bright rod runs through a gland in the bottom cover. Follow it down to the crosshead, which takes the sideways load from the connecting rod.',
      [ip.x+.338,5.06,ip.z+4.002],[2.052,-3.057,.445], [['Gallery above tank',(r.mid-r.bottom).toFixed(2)+' m']],
      'The two platform heights are read from the published elevation. Rail spacing and the open flights to the starting platform are inferred.',{fov:56}),
    station('top','Upper gallery','Between the exhausts',
      'The bellows in the heavy exhaust pipes take up thermal movement. Above them the lifting gear could remove the weighty cylinder covers for maintenance.',
      [aft.x,-.752,r.upper+1.812],[r.fwd-aft.x-.22,-.084,-.15],[['Exhaust diameter','61 in'],['Gallery above tank',(r.upper-r.bottom).toFixed(2)+' m']],
      'Shipbuilder, pp. 49–55 and Plate VII. The rails and hoists follow the overhead marks. Hook, trolley and grating detail is inferred.',{fov:62}),
    station('aux','Auxiliary condenser','Another set of pumps',
      'Look across the starboard pump alley. The low horizontal cylinder is the auxiliary condenser. Its own circulating and air pumps stand next to it, separate from the four main air pumps further aft.',
      [d.pumps.find(q=>q.key==='auxCondenser').x,-11.694,e.base+1.137],[-2.917,2.935,1.053],[['Location','Starboard wing']],
      'Plate VIII shows the shell and two pump symbols directly inboard. Relative sizes of their moving parts and exact runs are inferred.',{fov:60}),
    station('pumps','Feed pump row','From the hotwell',
      'Two pairs could feed the boilers at 44,000 indicated horsepower. Switch on a standby pair, then stop the other. Watch which rods come to rest. The smaller hotwell pumps keep working.',
      [r.aft+1.81,s*12.11,e.base+1.59],[-2.66,-s*3.067,.648],[['Feed stroke','28 in'],['Hotwell stroke','24 in'],['Steam bores','19 in / 14 in']],
      'Fig. 67 and p. 63 supply pump type, cylinder sizes and stroke. Cadence and duty assignment are illustrative. Stopping feed does not simulate a fall in boiler level.',{fov:58}),
    station('ice','Refrigerating engines','Cold stores at sea',
      'Two horizontal duplex machines work independently of the propellers. Watch the flywheel drive the two crossheads, then follow the small copper pipes up to the orlop.',
      [d.chill[0].x,d.chill[0].y,d.chill[0].base+1.103],[-1.535,-2.119,1.149],[['Duplex sets','2'],['CO₂ units','4']],
      'Plate VIII locates both beds. Fig. 72 shows the cast base, two compressors and flywheel. The scale of the parts and running speeds are estimated.',{fov:80}),
    station('brine','Orlop brine pumps','Above the compressors',
      'Four insulated evaporators cool the brine. Three pumps share a suction line, so they can serve different cold stores. The return tanks sit one level higher, on G deck.',
      [d.cold.split-.921,d.cold.lo+2.71,d.cold.z+.79],[.084,-2.805,.636],[['Evaporators','4'],['Brine pumps','3']],
      'Plate V gives the boundaries of this partial platform. The height below G, equipment positions and pipe runs are inferred from p. 67.',{fov:65}),
    station('look','Whole room','Across the shaft lines',
      'Orbit above the compartment to compare the two engines. The high-pressure cylinders are forward of the intermediate ones. Refrigeration is to port, the auxiliary condenser to starboard.',
      [e.x,0,e.z+2.88],[-22.32,-22.132,24.671],[['Cylinder bores','54, 84, 97, 97 in'],['Engines','2 × 4 cylinders']],
      'Plate VIII. The machinery is shown with the casing and outside shell lifted away.',{open:true})
  ];
  const circuit=[
    station('steam','Main steam','From boilers to cylinders',
      'Follow the two boiler ranges through the emergency valves and paired main stops at K. A cross connection lets either range supply either engine. The throttle admits steam to the HP valve chest.',
      [r.K-1.19,0,9.971],[-9.3,-11.37,10.505],[['Boiler pressure','215 psi gauge'],['Working steam','Saturated']],
      'Plates VI–VIII, pp. 49–52. The branches to boiler crowns are representative. Their endpoints follow the installed boiler banks.',{keys:['main']}),
    station('expand','Expansion receivers','One stream divides',
      'Steam leaving the HP cylinder enters the intermediate chest. The second receiver branches to both end cylinders. The low-pressure pistons work in parallel.',
      [e.x,0,hp.top-.749],[4.5,-17.724,13.117],[['Expansion stages','3'],['LP cylinders','2 per side']],
      'The cylinder order and staging follow pp. 52–55. The pipe bends are estimated between identified connections.',{keys:['first','second']}),
    station('change','Exhaust changeover','A choice of routes',
      'Order half ahead or faster on both engines. The two changeover valves rise to admit exhaust to the turbine. At low speed or astern, steam passes directly to the condensers.',
      [r.L-1.4,0,e.z+4.74],[-10.716,-22.501,22.919],[['Changeover bore','64 in'],['LP exhaust','9 psi absolute']],
      'Figs. 51–52 and Plate VIII. Automatic selection represents crew operation. The changeover stroke takes ten model seconds.',{keys:['exhaust','turbine','bypass']}),
    station('feed','Water return','Back to the boilers',
      'From the air pumps the condensate passes to feed tanks, then to the hotwells. Four filters and two stages of heating precede the main feed pumps.',
      [(r.K+d.condensers[0].x)/2,0,4.18],[-4.877,-30.251,29.549],[['Main feed pumps','4 pairs'],['Hotwell pumps','2 pairs']],
      'Figs. 64–67, pp. 61–63. Colour indicates function. The traces show connections, not a fluid or heat balance.',{keys:['condensate','filtered','feed']}),
    station('extra','Auxiliaries & lubrication','The other services',
      'The single-ended boiler row provides auxiliary steam. The dynamo exhaust heats feedwater in the surface heater. Small copper lines serve the bearings and cylinder drains.',
      [e.x,0,6.1],[-10.3,-23.478,14.409],[['No. 1 boiler room','5 single-ended boilers']],
      'Shipbuilder, pp. 52 and 63. Lubricator, return and drain line routing and local junctions are schematic.',{keys:['auxiliary','oil','drains']}),
    station('cold','Refrigeration circuits','Keeping the provisions cold',
      'The copper lines carry liquid CO₂ up from the condenser coils. Vapour returns to each compressor. Brine circulates separately through the evaporators and out towards the stores.',
      [d.cold.split-2.492,11.17,d.cold.z-.656],[-6.164,-11.819,6.84],[['System','Open brine return']],
      'The Shipbuilder p. 67. These schematic runs end at the compartment boundary. Distribution around the ship is unresolved.',{keys:['liquid','vapour','brine','returnBrine']}),
    station('cool','Condenser cooling','Two separate waters',
      'Four circulating pumps move seawater through the main condensers. Their water remains separate from the exhaust steam that returns to the boilers.',
      [d.turbine.x,0,d.turbine.z],[-12.485,-18.478,15.211],[['Circulating pipes','29 in'],['Impellers','5 ft 3 in']],
      'Figs. 62–63. Intake positions are provisional and stop inside the shell.',{keys:['cooling']})
  ];
  const t=d.turbine,cond=d.condensers[s>0?0:1];
  const turbine=[
    station('parsons','Parsons turbine','The centre shaft',
      'Order full ahead on both wings, then lift the casing. This engine runs on exhaust steam. Reduce either wing below half ahead and watch the centre shaft coast down.',
      [t.body.x,0,t.z+.81],[-12.741,-9.481,12.69],[['Design speed','165 rpm'],['Design output','16,000 hp']],
      'Plates VII–VIII and Figs. 51, 56–58. The speed follows available exhaust approximately. Rotor inertia is illustrative.',
      {tags:[['blades','Rotor',[t.body.x,0,t.z+2.676]],['gate','Valves',[r.L-2,2.5,t.z+7.32]],['condense','Condenser',[t.body.x-1,-7,t.z+2.29]]]}),
    station('blades','Rotor & fixed vanes','Alternating rows',
      'Steam enters at the forward end and expands towards the longer blades aft. Fixed vanes guide it into the moving rows. Order full ahead to spin up, then switch to 1/20× to see the rotor pass the lower casing.',
      [t.body.x,0,t.z],[-3.215,-8.251,5.866],[['Drum diameter','12 ft'],['Bladed length','13 ft 8 in'],['Blade height','18 to 25½ in']],
      'The Shipbuilder p. 56 explicitly measures between the extreme edges of the first and last rows. The number of blades and rows, profiles and pitch are illustrative.',{cut:true}),
    station('proell','Turbine governor','The speed override',
      'Run both engines full ahead. As the weights spread, the red collar lifts. Try the lower test setting. Above the trip point the changeover valves divert the steam. The rotor coasts until the governor releases.',
      add(governorPosition(t),[0,0,.46]),[-1.716,-.946,.194],[['Action','Override changeover'],['Trip','110% of setting']],
      'The Shipbuilder p. 50 and Halpern, Part 5. This is a demonstration of the principle. The location, weights, drive ratio, actuator geometry and test settings are inferred.',{fov:44}),
    station('oil','Bearing oil · diagram','Ten minutes in reserve',
      'Oil falls from the high tank to eleven bearings. Two drain tanks collect it. Three Weir pumps send it back through filters and a cooler. Order full ahead, then stop the pumps and watch the two brass level indicators.',
      add(d.reaction.bearing,[0,-.631,.783]),[-3.687,-15.641,3.255],[['Nominal pressure','About 20 psi'],['Arrangement','Exploded diagram']],
      'The Shipbuilder pp. 56, 64. Shaft length and height are compressed. Pump locations remain unresolved. The reserve counts down with a turning rotor. Refill rate is illustrative. No damage or oil pressure is simulated.',{diagram:true,fov:48}),
    station('air','Twin air pumps','Drawing off condensate',
      'Four dual air pumps sit beside the condensers. Two sets of barrels under each working head draw off water and maintain the vacuum. Follow the copper discharge to the tanks.',
      [d.reaction.airPumps[0].x,4.169,t.base+1.941],[-2.703,-2.915,.49],[['Barrel diameter','36 in'],['Pump stroke','21 in']],
      'Plate VIII and Fig. 64 show the four locations and dual arrangement. Pump cadence and local pipe routing are illustrative.',{fov:59}),
    station('gate','Changeover gear','Hydraulic control',
      'The upper ends of the piston rods ride on the hydraulic rockers. Toggle Bypass turbine to watch both valves change together.',
      [r.L-2.071,0,t.z+6.871],[-6.995,-1.314,3.58],[['Valve operation','Paired'],['Transition','10 s']],
      'Shipbuilder, p. 50. Dimensions of linkages, cylinder travel and piston heads are estimates.'),
    station('condense','Main condensers','Recovering fresh water',
      'The shells widen around the tube bundles and taper towards the bottom. Cooling water enters from the outboard pumps. The condensed steam collects below.',
      [cond.x,cond.y,cond.base+4.812],[-11.133,-s*1.117,1.512],[['Condensers','2'],['Cooling pumps','4']],
      'Figs. 51 and 62 show the pear-shaped condenser. The water-box covers and piping are illustrative.',{fov:49}),
    station('bundle','Condenser tube nest','Two waters, one wall',
      'The hood spreads steam along the full length of the condenser. Sea water flows inside the brass tubes. Steam condenses on their outside and collects below. Orbit to look along the bores.',
      [cond.x,cond.y,cond.base+4.66],[-8.036,s*6.714,1.992],[['Cooling medium','Sea water'],['Recovered water','Condensate']],
      'Figs. 51 and 62 show the broad inlet and divided tube plate. The stagger, tube diameter, count and supports are representative. The sea-water circuit is schematic.',{cut:true,fov:51}),
    station('thrust','Thrust bearings','Pushing the hull',
      'The wing shafts continue through this compartment. Each thrust shaft has fourteen collars, seven on either side of an intermediate bearing, to transfer propeller thrust to the ship.',
      [d.thrust[0].x,5.12,e.z],[-.829,5.517,2.748],[['Collars per shaft','14']],
      'Fig. 60 and Plate VIII. The external housing and support bed are simplified.',{fov:58})
  ];
  const banks=tank.plant.banks,one=banks[0],last=banks.at(-1);
  const stern=d.driveLines.find(v=>!v.s).from;
  const xMid=(last.x+stern[0])/2;
  const plant=[
    station('overview','Boilers to propellers','The length of the plant',
      'The bow is on the right. Pick a label to move along the plant. The boiler rooms occupy nearly half this view. Two piston engines and one turbine turn the three shafts.',
      [xMid,0,e.z+1],[-61,-147,111],[['Boilers',tank.plant.shells.length],['Shafts','3'],['Main engines','2 + 1 turbine']],
      'The shell positions, crank centres, bearings and screw axes are shared with the walk. Uptakes, decks and hull are hidden here so you can see the runs.',{fov:46,tags:[
        ['screws','Screws',add(stern,[8,0,0])],['lines','Shafts',[43,0,e.z]],['parsons','Turbine',[t.x,0,t.z+2],'turbine'],['look','Engines',[e.x,0,fore.top],'room'],['ranges','Boilers',[banks[3].x,0,one.axis+2]]]}),
    station('ranges','Boiler ranges','Six boiler rooms',
      'Follow the two steam mains aft. Twenty-four double-ended boilers in rooms 2 to 6 feed the main engines. The shorter boilers nearest the engines normally supply auxiliary machinery.',
      [(last.x+one.x)/2,0,one.axis],[36,-73,62],[['Furnaces',tank.plant.fronts.length*3],['Double-ended','24'],['Single-ended','5']],
      'Boiler shells follow the plan and elevation. Valves, tees and branch bends illustrate the arrangement. The firing flaps use the same cycle as the walk. Uptake passages are omitted.',{fov:45,tags:[
        ['single','No. 1',[one.x,0,one.axis+2]],['steam','Main steam',[banks[2].x,2.812,one.axis+3.111],'circuit'],['feed','Feed water',[banks[4].x,-11.644,one.axis+2.54],'circuit']]}),
    station('single','No. 1 boiler room','Steam at the doorstep',
      'Look past these single-ended boilers to the two engines. Each boiler has three furnaces on its forward face. The pipes above their crowns take steam aft to the pumps and auxiliaries.',
      [one.x,0,one.axis],[13.3,0,2.74],[['Furnaces in No. 1','15']],
      'Room 1 is nearest bulkhead K. The five crowns feed two auxiliary branches. Small fittings and routing are reconstructed.',{fov:74}),
    station('lines','Three shaft lines','Passing the turbine',
      'Follow either wing shaft through the turbine room. The long run of shaft bearings carries its weight. The collars near the engines transmit the thrust.',
      [(r.L+stern[0])/2,0,e.z],[-39,-65,28],[['Line bearings shown',d.bearings?.length??'—']],
      'The shafts run on the registered axes. Intermediate bearings are simplified and some spacing is inferred.',{tags:[
        ['screws','Propellers',stern],['thrust','Thrust collars',[d.thrust[0].x,5.12,e.z],'turbine']]}),
    station('screws','Stern view','Three screws, two orders',
      'Look forward from astern. Try Full ahead. Once both wing shafts reach 50 rpm the centre turbine comes in. Select independent orders and reverse one engine. The centre screw coasts down.',
      [stern[0]+3,0,stern[2]],[-21.9,-3,3.72],[['Port ahead','Anticlockwise'],['Starboard ahead','Clockwise'],['Centre','Ahead only']],
      'Titanic is shown with a three-bladed centre screw. The 1911 illustration of Olympic differs. Rates of acceleration and coasting are illustrative. Water drag and windmilling are omitted.',{fov:41})
  ];
  return {engine,room,circuit,turbine,plant};
}
