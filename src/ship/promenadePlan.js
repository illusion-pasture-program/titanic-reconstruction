import {afterBedroom,forwardBedroom,singleRow} from './suiteBedrooms.js';
import {ceilingPanels} from './saloonCeilings.js';
import {promenadeFurniture} from './promenadeFurniture.js';
import {currentFrame} from '../../alignment/published-electric.mjs';
import {bounds} from './paperRegions.js';
import {LayoutConflict} from './relativeLayout.js';
import {accommodation,stateroom,box,centre,side,sides,signed,cabinet,hotelDoor,testRun,median} from './accommodation.js';

// The NARA A sheet numbers and door arcs control. Plate III is an
// independent check on the branches. The two plans differ aft (A36/37)
// and by the dark room. Do not inherit Olympic's missing cabins.
const number=n=>'cabin-a-'+n;
const opts={skin:'oak',finish:'stars'};
const hullWindow={glass:'glass',height:1.19,sill:.98,plain:true};
const underBridge={glass:'window',sill:1.145,height:1.246,frontLight:true,source:'st0261 and st0339'};
const sym={status:'symbol'};
const nameSide=s=>s===1?'Port':'Starboard';
const mirrored=(m,s)=>s<0?m.lo*-1:m.hi;
function paired(p,n,m){
  const v=[p.trace(number(n)),p.trace(number(m))];
  return {a:centre(...v.map(t=>t.a)),b:centre(...v.map(t=>t.b)),
    lo:centre(v[0].lo,-v[1].hi),hi:centre(v[0].hi,-v[1].lo)};
}
function cabinWindows(p,r,s,n=2){
  for(let j=0;j<n;j++)p.glass(r,side(s),r.a+r.w*(j+.5)/n,.71,hullWindow);
}

function forward(p){
  const {space,trace,hole,door,glass}=p;
  const boiler=hole('Uptake 1'),grand=hole('grand'),lifts=hole('bow elevator');
  // Long straight common walls, not independent adjustments to the cabins.
  const rows=[[32,33],[28,29],[24,25],[20,21],[16,17],[12,11],[8,7]];
  const tier=rows.map(([n,m])=>paired(p,n,m));
  const wall=median(tier.map(r=>r.hi)),split=median(tier.map(r=>r.lo));
  const inner=median(rows.map(([n,m])=>paired(p,n-2,m-2).lo));
  const aft=paired(p,34,35),end=paired(p,4,3),fwd=paired(p,2,1);
  const head=centre(end.b,fwd.b),start=lifts.a;
  const cross=median([boiler.hi,-boiler.lo,lifts.hi,-lifts.lo]);
  if(!(wall>split+2.1&&split>inner+2.1&&inner>cross+.9))
    throw new LayoutConflict('A/Cabin tiers','Y','Narrow longitudinal passage');
  // Only passages with a printed L receive a locker. The ends of these
  // four branches are continuous with the outer wall of the house.
  for(const [i,j] of [[2,3],[4,5]])tier[i].b=tier[j].a=centre(tier[i].b,tier[j].a);
  tier.at(-1).b=centre(tier.at(-1).b,end.a);
  const ab=trace('a-fore-bath-port-1'),sd=trace('a-fore-stewards-dressing');
  const bathFore=trace('a-fore-bath-forward-1'),men=trace('a-fore-gents-lavatory');
  const bathEnd=centre(fwd.a,bathFore.b);
  const keepers=[aft,...tier];
  for(const s of sides){
    const main=side(s),aisle=side(-s),cap=nameSide(s);
    const room=(n,shape,capacity=1,opt={})=>stateroom(p,number(n),shape,capacity,opt);
    const vestibule=room(s>0?34:35,box(start,aft.b,aft.lo,wall,s),3);
    hotelDoor(p,vestibule,'fore',s*.65);
    cabinWindows(p,vestibule,s);
    // Short wall returning from the last tier to the entrance.
    for(const [i,[n,m]] of rows.entries()){
      const {a,b}=tier[i];
      const k=s>0?n:m;
      const innerCabin=room(k-2,box(a,b,inner,split,s));
      const outerCabin=room(k,box(a,b,split,wall,s));
      const stop=i%2?'fore':'aft';
      for(const [r,h] of [[outerCabin,.74],[innerCabin,-.72]])hotelDoor(p,r,stop,s*h);
      singleRow(innerCabin,stop,s,false);
      singleRow(outerCabin,stop,s,true);
      cabinWindows(p,outerCabin,s);
      if(i%2===0){
        const last=keepers[i].b;
        testRun('A','Branch to A'+k,last,a,.65);
        cabinet(p,'a-linen-'+k,cap+' linen locker · A'+k,'linen storage',
          box(last,a,wall-.82,wall,s),[],aisle,{short:'L',note:'L on the plan. Linen use inferred.'});
      }
    }
    // A blind recess bears a door, unlike the open branches.
    const a=tier[0].b,b=tier[1].a;
    const trunk=space('a-trunk-'+s,cap+' service recess','service recess',
      box(a,b,inner+.61,wall,s),{contents:[]});
    door(trunk,aisle,trunk.x,.64,true);
    const fore=room(s>0?4:3,box(tier.at(-1).b,head,inner,wall,s),3);
    forwardBedroom(fore,s,inner,wall);
    hotelDoor(p,fore,aisle,.431,.705);
    cabinWindows(p,fore,s);
    // Across the front in st0261 the groups are 2 + 3 + 3 + 2.
    // The outermost light in each trio falls at a marked CL on NARA.
    for(const h of [.279,.69])glass(fore,'fore',s*(inner+(wall-inner)*h),.667,underBridge);
    const front=room(s>0?2:1,box(bathEnd,head,0,cross,s));
    hotelDoor(p,front,main,-1.18);
    for(const h of [.388,.812])glass(front,'fore',s*h*cross,.667,underBridge);
    const locker=cabinet(p,'a-cl-'+s,cap+' forward closet','storage',box(head-.68,head,cross,inner,s),[],'aft',{short:'CL'});
    glass(locker,'fore',locker.y,.667,underBridge);
  }
  const a=ab.a,b=ab.b;
  const bath=(id,n,x,u,y,v,face='fore')=>{
    const r=space(id,'Bath '+n,'bathroom',box(x,u,y,v),{contents:['bath'],finish:'tile'});
    door(r,face,r.y,Math.min(.74,r.h-.13));
    return r;
  };
  const up=trace('a-fore-bath-port-2').hi,down=trace('a-fore-bath-port-3').hi;
  bath(ab.id,1,a,b,up,cross);
  // The centreline continues through the middle tub, as on B Fig. 2.
  bath('a-fore-bath-port-2',2,a,b,down,up).note='Both sides of the centreline form one bath. The original half-trace is preserved.';
  bath('a-fore-bath-port-3',3,a,b,-cross,down);
  testRun('A','Bath lobby',b,sd.a,.7);
  const service=space(sd.id,'Stewards’ dressing room','staff changing room',box(sd.a,boiler.a,sd.lo,cross),{contents:['wardrobe','settee']});
  door(service,'port',service.x);
  const ladies=space('a-fore-ladies-lavatory','Ladies’ lavatory','lavatory',box(sd.a,boiler.a,-cross,sd.lo),
    {finish:'tile',contents:['wash','wash','wc','wc']});
  door(ladies,'aft',.053,.78,true);
  const gents=space(men.id,'Gentlemen’s lavatory','lavatory',box(boiler.b,men.b,men.lo,cross),
    {finish:'tile',contents:['wash','wash','wc','wc','wc']});
  door(gents,'fore',1.31,.78,true);
  cabinet(p,'a-fore-service-room','Service room','housekeeping',box(boiler.b,men.b,-cross,men.lo),['shelves'],'starboard');
  testRun('A','Forward bath lobby',men.b,bathFore.a,.7);
  const second=trace('a-fore-bath-forward-2');
  bath(bathFore.id,4,bathFore.a,bathEnd,bathFore.lo,cross,'aft');
  bath(second.id,5,bathFore.a,bathEnd,second.lo,bathFore.lo,'aft').note='One tub crosses the centreline. Compare the matching B arrangement in the April 1912 Fig. 2.';
  cabinet(p,'a-fore-pantry','Forward pantry','pantry',box(bathFore.a,bathEnd,-cross,second.lo),['pantry','cabinet'],'starboard');
  // Elevator walls stop at A in the signed span. Close the shaft under
  // the Boat deck roof with a lobby on either side.
  space('a-first-lifts','First-class lifts','lift bank',lifts,{skin:'oak',dark:true,note:'Upper landing of the three cars. The winding gear is on the Boat deck.'});
  p.reserve('a-fore-cabin-passages','Open floor between transcribed cabin runs. Lateral branches follow the door symbols.');
  return {start,wall,inner,head,aft,cross,grand};
}

function entrance(p,cabins){
  const {trace,space,door,shade,hole}=p;
  const {start,grand}=cabins,u=hole('Uptake 2');
  const v=trace('a-forward-first-class-port-vestibule');
  const edge=v.hi,lip=v.lo,j=u.b+(v.b-v.a);
  // NARA shows the return on both sides of the first class entrance.
  const r=space('a-entrance','Grand Staircase · first-class entrance','entrance hall',[
    [u.b,-lip],[j,-lip],[j,-edge],[start,-edge],[start,edge],[j,edge],[j,lip],[u.b,lip]
  ],opts);
  for(const s of sides){
    const title=nameSide(s),face=side(s);
    door(r,'fore',s*4.32,1.88);
    const lobby=space(s>0?v.id:'a-forward-first-class-starboard-vestibule',title+' vestibule','promenade access',
      box(u.b,j,lip,edge,s),{...opts,status:'Plan interpretation'});
    door(lobby,'aft',lobby.y,1,true);
    door(lobby,side(-s),lobby.x,1,true);
    // The 1912 fold-out has an actual break halfway along the wall
    // on each side. NARA and Plate III both draw an outward swing.
    // The side elevation on Plate III shows two arches on either side.
    const at=f=>u.b+(start-u.b)*f;
    door(r,face,at(.504),.923,true,{outward:true,sideEntry:true});
    for(const i of [.101,.321,.674,.851])
      shade(i<.2?lobby:r,'X',s*edge,at(i),.81,{...hullWindow,arched:true,sideArch:true});
  }
  const path=trace('a-corridor-from-forward-first-class-entrance-toward-lounge');
  const end=trace('a-lounge').b,edgeY=path.lo,inner=-u.hi;
  const hall=space(path.id,'Passage to the lounge','first-class corridor',box(end,u.b,edgeY,inner),{...opts,finish:'lino'});
  // Olympic auction, lot 373. Trial transfer of the inventory, not
  // measured positions. The plain fitting is assigned to the forward end.
  hall.lightSchedule={bowls:9,painted:1};
  door(hall,'fore',hall.y,1.39);
  door(hall,'aft',hall.y,1.34,true);
  for(let j=0;j<10;j++)glassAt(j);
  function glassAt(i){
    p.glass(hall,'starboard',hall.a+hall.w*(i+.5)/10,.78,{arched:true,glass:'glass',sill:.933,height:1.37});
  }
  return {end,inner,edgeY};
}

function bays(a,b,q,w){
  return [[a,w],[a+q,w+1.22],[b-q,w+1.22],[b,w]];
}
function publicRooms(p,hall){
  const {space,trace,door,shade,hole}=p;
  const u=hole('Uptake 3'),v=hole('Uptake 2'),l=trace('a-lounge'),r=trace('a-reading');
  const {end,inner,edgeY}=hall;
  const a=l.a,w=8.34,buf=3.15;
  const bands=[3,8.43,9.7,14.88].map(t=>a+l.w*t/17.75);
  const bays1=bays(bands[0],bands[1],1.25,w),bays2=bays(bands[2],bands[3],1.12,w);
  const bay=[...bays1,...bays2];
  const lounge=space(l.id,'First-class lounge','conversation, reading, cards and tea',[
    [a,w],...bay,[end,w],[end,-w],...signed([...bay].reverse(),-1),[a,-w],
    [a,-buf],[u.b,-buf],[u.b,buf],[a,buf]
  ],{skin:'oak',finish:'aubusson',source:'NARA 5722336 and Shipbuilder Fig. 80',
    note:'Louis XV. The library stands against No. 3 casing, opposite the fireplace. Furniture follows Fig. 80, a 1911 design.'});
  p.opening(lounge,'Y',a,4.015,1.23,sym);
  p.opening(lounge,'Y',a,-4.77,1.23,sym);
  for(const s of sides){
    for(const x of [a+1.46,end-1.36])shade(lounge,'X',s*w,x,1.17,{glass:'leaded',sill:.71,height:1.77});
    for(const bays of [bays1,bays2]){
      const span=bays[2][0]-bays[1][0];
      for(const t of [.25,.75])shade(lounge,'X',s*(w+1.22),bays[1][0]+span*t,1.13,{glass:'leaded',sill:.71,height:1.77});
    }
  }
  const start=r.ring[1][0],finish=r.ring[8][0],radius=3.93;
  const curve=Array.from({length:9},(_,i)=>{
    const x=start+(finish-start)*i/8;
    return [x,w+Math.sqrt(radius**2-(x-centre(start,finish))**2)-Math.sqrt(radius**2-((finish-start)/2)**2)];
  });
  const read=space(r.id,'Reading and writing room','quiet reading and correspondence',[
    [end,w],...curve,[r.b,w],[r.b,v.hi],[v.a,v.hi],[v.a,inner],[end,inner]
  ],{skin:'white',panelling:'cream',finish:'carpet',source:'NARA 5722336 and Shipbuilder Fig. 80',
    note:'Late Georgian white panelling and a bowed port window. The forward recess is represented at the main floor level.'});
  p.opening(read,'X',inner,v.a-2.28,1.03,sym);
  for(const x of [centre(end,start),r.b-2.24])shade(read,'X',w,x,1.33,{glass:'glass',sill:.71,height:1.79});
  // Narrow side screens separate the window bays in Fig. 80. Keep the
  // main cross-passage unobstructed for both vestibules.
  for(const s of sides)for(const x of [bands[0]-.29,centre(bands[1],bands[2]),bands[3]+.28])
    p.wall(lounge,[x,s*w],[x,s*5.81]);
  for(const k of [8.34,4.18])p.wall(read,[r.b-4.41,k],[r.b-4.41,k===8.34?7.02:v.hi]);
  return {a,lounge,read,w,curve,bays1,bays2};
}

function service(p,lounge){
  const {space,trace,door,hole,shade}=p;
  const u=hole('Uptake 3'),e=hole('engine casing'),stew=hole('stewards-A');
  const h=3.15,corner=trace('a-lounge-bar'),pan=trace('a-lounge-pantry'),t=trace('a-tank-room');
  const end=lounge.a,far=6.08,lip=4.86,start=centre(trace('a-bath-and-wc-adjacent-to-a36').b,trace('a-bath-and-wc-adjacent-to-a37').b);
  const cloak=cabinet(p,'a-cloakroom-beside-aft-first-class-entrance','Cloakroom · aft entrance','cloakroom',
    box(start,t.a,-far,-h),['wardrobe','cabinet']);
  door(cloak,'starboard',cloak.x,1,true);
  cabinet(p,t.id,'Tank room','water storage',box(t.a,e.b,-far,-h),['tank'],'starboard');
  const pantry=space(pan.id,'Lounge deck pantry','pantry',[
    [e.b,h],[u.a,h],[u.a,-h],[corner.a,-h],[corner.a,-far],[e.b,-far]
  ],{finish:'tile',avoid:[stew,{a:stew.a,b:stew.b,lo:stew.lo-.77,hi:stew.hi+.77}],contents:['pantry','pantry','cabinet','cabinet']});
  p.opening(pantry,'X',-far,e.b+3.73,.96,sym);
  const bar=space(corner.id,'Lounge bar','beverage service',box(corner.a,corner.b,-far,-h),{contents:['pantry','cabinet']});
  door(bar,'fore',bar.y,.86,true);
  door(bar,'aft',bar.y,.82);
  const passage=space('a-aft-corridor','Aft passage to the lounge','first-class corridor',box(start,end,h,lip),opts);
  door(passage,'aft',passage.y,1.32);
  door(passage,'port',e.b+3.49,.87,true);
  const cloakA=trace('a-port-cloakroom-adjoining-lounge'),cloakB=trace('a-starboard-cloakroom-adjoining-lounge');
  const entrance=space('a-lounge-porch','Lounge vestibule','promenade access',box(corner.b,end,-far,-h),{finish:'lino'});
  entrance.note='Enclosed bar approach. Access through the lounge.';
  for(const [s,obs] of [[1,cloakA],[-1,cloakB]]){
    const flight=p.m.report.climbs.find(t=>t.name==='amid-'+(s>0?'0':'1'));
    const y=mirrored(bounds(flight.flights[0].treads.flatMap(t=>t.polygon)),s)+.061;
    const room=space(obs.id,nameSide(s)+' cloakroom','cloakroom',signed([[obs.a,y],[flight.flights[0].finish[0]+.31,y],[flight.flights[0].finish[0]+.31,s>0?lip:far],[end,s>0?lip:far],[end,lounge.w],[obs.a,lounge.w]],s),
      {contents:['wardrobe','cabinet'],note:s<0?'Titanic labels this a cloakroom. The earlier design says dark room.':undefined});
    door(room,'aft',s*centre(y,lounge.w),.79,true);
  }
  for(let i=0;i<4;i++)p.reserve('a-boiler-casing-fan-compartments-observed-fan-'+(i+1),
    'Inside an accepted uptake envelope. A label for the mechanical subdivision, outside passenger space.');
  return {start};
}

function afterEntrance(p,{start}){
  const {space,hole,trace,door,shade}=p;
  const x=trace('a-smoke').b,g=hole('aftGrand');
  const tier=paired(p,36,37),a=tier.a,b=start;
  const bathA=trace('a-bath-and-wc-adjacent-to-a36'),bathB=trace('a-bath-and-wc-adjacent-to-a37');
  const join=centre(bathA.a,bathB.a),upper=centre(bathA.lo,-bathB.hi);
  const w=8.31,h=tier.lo;
  if(g.hi>h-1.1||b<g.b)throw new LayoutConflict('A/Aft hall','Y','Cabins obstruct the return');
  const r=space('a-after-entrance','Aft Grand Staircase · entrance','entrance hall',[
    [x,-w],[a,-w],[a,-h],[b,-h],[b,h],[a,h],[a,w],[x,w]
  ],opts);
  for(const s of sides){
    const n=s>0?36:37;
    const t=stateroom(p,number(n),signed([[a,h],[b,h],[b,upper],[join,upper],[join,tier.hi],[a,tier.hi]],s),3,
      {note:'The NARA sheet shows this cabin. Plate III shows an uninterrupted hall here.'});
    p.opening(t,'X',s*h,b-.637,.79);
    p.wall(t,[join,s*h],[join,s*upper]);
    p.opening(t,'Y',join,s*centre(h,upper),.751,{status:'NARA · inner bedroom swing'});
    afterBedroom(t,s,join);
    const bath=s>0?bathA:bathB;
    const room=space(bath.id,'A-'+n+' · bath and WC','private bathroom',box(join,b,upper,tier.hi,s),
      {contents:['bath','wc','wash'],finish:'tile'});
    door(room,side(-s),room.x,.7,true);
    shade(t,'X',s*tier.hi,centre(a,join),.95,hullWindow);
    shade(room,'X',s*tier.hi,room.x,.61,{...hullWindow,glass:'frosted'});
    const at=centre(x,a);
    p.opening(r,'X',s*w,at,1.05,sym);
    for(const u of [at-1.41,at+1.41])shade(r,'X',s*w,u,.81,{...hullWindow,arched:true});
  }
  return x;
}

// Outer rail below the sill, two sashes to each straight face, one on
// each cant. The four faces of the two bays share a continuous head.
const smokeLight={glass:'painted',sill:1.037,height:1.455};
function afterRooms(p,end){
  const {trace,hole,space,door,shade}=p;
  const u=hole('Turbine'),stair=hole('steer engineer stair port'),v=hole('second');
  const t=trace('a-smoke'),bar=trace('a-first-class-smoking-room-bar');
  const a=t.a,b=end,w=8.3,h=3.17;
  const fan=trace('a-aft-fan-room-by-second-class-staircase');
  const edge=centre(trace('a-palm-port').a,trace('a-palm-starboard').a);
  const turbine=p.m.ship.spans.find(t=>t.name==='Turbine'&&t.from==='A');
  // The plan cut has a 70 cm ledge. The panelling is on the outside
  // of the casing above the ledge, clear of the full-height return.
  const A=trace('a-smoking-room-lavatory').a,B=bounds(turbine.walls.flat()).a-.074,C=bar.b;
  const bay1=bays(t.ring[1][0],t.ring[4][0],1.31,w),bay2=bays(t.ring[5][0],t.ring[8][0],1.31,w);
  const bay=[...bay1,...bay2];
  const smoke=space(t.id,'First-class smoking room','smoking, conversation and cards',[
    [a,w],...bay,[b,w],[b,h],[B,h],[B,-h],[b,-h],[b,-w],
    ...signed([...bay].reverse(),-1),[a,-w],[a,-h],[C,-h],[C,h],[a,h]
  ],{skin:'walnut',panelling:'oak',finish:'marquetry',
    source:'NARA 5722336 and Shipbuilder Fig. 83',
    note:'Georgian mahogany and painted glass. Fig. 83 supplies the 1911 seating groups. The service return follows Titanic.'});
  if(B>=u.a||h<stair.hi||A<=u.b)throw new LayoutConflict('A/Smoking room','X','Casing return conflict');
  const wc=space('a-smoking-room-lavatory','Smoking room lavatory','lavatory',
    box(A,b,-1.78,2.04),{finish:'tile',contents:['wash','wash','wc','wc']});
  for(const s of sides){
    p.opening(smoke,'Y',b,s*4.39,1.08,sym);
    p.opening(smoke,'X',s*h,A+.58,.76,sym);
    door(wc,side(s),b-.72,.76);
    for(const bays of [bay1,bay2]){
      const span=bays[2][0]-bays[1][0];
      for(const i of [.25,.75])shade(smoke,'X',s*(w+1.22),bays[1][0]+span*i,1.23,smokeLight);
    }
    const g=centre(bay1[3][0],bay2[0][0]);
    p.wall(smoke,[g,s*w],[g,s*5.97]);
  }
  // Keep the return side of the spiral clear of the lavatory. It is
  // enclosed by a light and air trunk on the NARA plan.
  space('a-smoke-light','Light and air trunk','ventilation shaft',box(u.b,A,-h,h),{skin:'paint',dark:true});
  const pantry=trace('a-smoking-room-pantry');
  const barRoom=space(bar.id,'Smoking room bar','beverage service',
    [[v.b,h],[C,h],[C,-.81],[a,-.81],[a,-1.46],[v.b,-1.46]],{contents:['pantry','cabinet'],skin:'walnut'});
  door(barRoom,'port',centre(v.b,a),.68,true);
  const staff=space(pantry.id,'Smoking room pantry','pantry',box(a,C,-h,-.81),{contents:[{kind:'dresser',side:'fore',fractions:[.5]}]});
  door(staff,'port',staff.x,.68,true);
  door(staff,'starboard',staff.x,.7,true);
  const store=space('a-smoke-store','Bar store','service store',box(v.b,a,-h,-1.46),{contents:[]});
  door(store,'starboard',store.x,.68,true);
  door(store,'port',store.x,.68,true);
  for(const s of sides){
    const id='a-palm-'+side(s),row=trace(id);
    const l=9.28,t=centre(edge,a),span=3.91;
    const bay=bays(t-span/2-1.13,t+span/2+1.13,1.13,l);
    const r=space(id,row.name,'verandah café',signed([[edge,h],[edge,l],...bay,[a,l],[a,h]],s),
      {finish:'palmTiles',skin:'white',source:'NARA 5722336, Shipbuilder Figs. 83, 85–86 and st0284'});
    // Reflections show the opposite bay through four tall blind arches.
    // Keep all the mirror plates on one plane and stop short of the pantry.
    const pitch=(r.w-1.63)/4;
    if(pitch<1.372)throw new LayoutConflict(id+'/mirrors','X','No ivy pier between plates');
    r.palm={s,y:s*(h+.063),bottom:.491,radius:.542,spring:1.923,
      centres:Array.from({length:4},(_,j)=>r.a+.193+(j+.5)*pitch)};
    door(r,'aft',s*6.45,2.1,false,{verandah:true,height:2.37,note:'Open pair with eased shoulders in st0401. Port repeated by symmetry.'});
    if(s>0){
      const entrance=door(r,'fore',4.99,1.57,true,{transom:.45,note:'Fig. 85 glass head. Revolving door symbol. Clear passage retained.'});
      // Fig. 85 shows three interior arches reflecting the bay. The
      // plan has no door or passage through the wall behind them.
      const start=entrance.end+.107,pitch=(l-start-.044)/3;
      if(pitch<1.04)throw new LayoutConflict(id+'/forward-lights','Y','Insufficient room between the entrance and the return');
      r.palm.forward={x:r.b-.063,radius:.403,centres:[.5,1.5,2.5].map(i=>start+i*pitch)};
    }
    for(const j of [.25,.75])shade(r,'X',s*(l+1.22),t+span*(j-.5),1.39,{glass:'glass',sill:.584,height:1.907,arched:true,palm:true});
  }
  const second=space('a-second-entrance','Second-class staircase','entrance hall',box(fan.b,v.b,-h,h),{skin:'oak',finish:'lino',note:'Through access by second-class stairs above and below.'});
  const lift=hole('stern elevator');
  if(lift.a-fan.b<1.1)throw new LayoutConflict('A/Second class','X','No approach to staircase');
  for(const s of sides)space('a-after-vent-'+s,nameSide(s)+' ventilation trunk','ventilation shaft',box(edge,fan.b,1.47,h,s),{dark:true});
  const machine=space(fan.id,'Aft fan room','ventilation machinery',[[fan.a,-h],[edge,-h],[edge,-1.47],[fan.b,-1.47],[fan.b,1.47],[edge,1.47],[edge,h],[fan.a,h]],{contents:['ventilator','ventilator']});
  door(machine,'aft',0,.82,true,{flush:true,note:'st0374 and st0401, central painted door between high lights.'});
  for(const s of sides){
    // Read against the marked fan door, within the same plane. The
    // rounded light is below the two high lights, not a third door.
    for(const y of [.954,1.763])p.glass(machine,'aft',s*y,.743,
      {sill:1.954,height:.631,glass:'window',plain:true,highLight:true});
    p.glass(machine,'aft',s*2.633,.616,{sill:1.214,height:1.073,glass:'window',arched:true,fanLight:true});
    const room=space('a-locker-'+s,s<0?'Deck games locker':'Promenade locker',s<0?'deck games storage':'deck equipment storage',
      box(fan.a,edge,h,4.56,s),{contents:['shelves']});
    door(room,side(s),room.x,.76,true,{flush:true});
  }
}

export function promenadePlan(m,frame=currentFrame){
  const p=accommodation(m,'A',frame);
  const cabins=forward(p);
  const hall=entrance(p,cabins);
  const lounge=publicRooms(p,hall);
  const block=service(p,lounge);
  const end=afterEntrance(p,block);
  afterRooms(p,end);
  const plan=p.finish();
  plan.coffers=ceilingPanels(plan,m.houses.boat);
  bayGlass(plan);
  promenadeFurniture(plan);
  return {...plan,cabins};
}

// Reveal the canted sides of the bay windows and the reading-room
// bow. The same cut, including its actual diagonal, appears in plan.
function bayGlass(plan){
  const inset=(p,q,f)=>p.map((x,i)=>x+(q[i]-x)*f);
  plan.walls=plan.walls.flatMap(w=>{
    const {owner,p,q}=w,id=owner.id;
    if(w.axis||!['a-lounge','a-smoke','a-reading','a-palm-port','a-palm-starboard'].includes(id))return w;
    if(Math.min(Math.abs(p[1]),Math.abs(q[1]))<8)return w;
    const bow=id==='a-reading';
    const k=bow?.027:.151,a=inset(p,q,k),b=inset(q,p,k);
    const glass=id==='a-lounge'?'leaded':id==='a-smoke'?'painted':'glass';
    const opening={type:'window',status:'inferred',glass,owner,p:a,q:b,shared:w.shared,
      ...(owner.palm?{sill:.584,height:1.907,arched:true,palm:true}:id==='a-smoke'?smokeLight:{sill:.713,height:1.773}),width:Math.hypot(a[0]-b[0],a[1]-b[1]),plain:bow};
    plan.openings.push(opening);
    return [{...w,q:a},{...w,p:a,q:b,opening},{...w,p:b}];
  });
}
