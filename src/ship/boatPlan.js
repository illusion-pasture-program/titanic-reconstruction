import {gymPlan,gymFootprint,gymRoofHeight,gymClearance} from './gymnasium.js';
import plans from '../../data/evidence/weather-decks.json' with {type:'json'};
import readings from '../../data/evidence/room-readings.json' with {type:'json'};
import {region,bounds} from './paperRegions.js';
import {partitions} from './partitions.js';
import {roofHeight} from './weatherFront.js';
import {raisedRoofs} from './boatRoofs.js';
import {bridge} from './bridge.js';
import {LayoutConflict,macroFrame} from './relativeLayout.js';

const mean=(a,b)=>(a+b)/2;
const symmetric=(a,b,w)=>({a,b,lo:-w,hi:w});
const mid=(p,q)=>mean(p.b,q.a);
const standard='boat-boiler-aft-casing-envelope';
const wing='boat-officers-house-roof';
const catalog=(marks,model,frame)=>new Map(marks.filter(q=>q.d==='boat').map(q=>[q.id,region(model,q,frame)]));

const functionOf={
  'officers-smoking':'officers’ smoking room','captain-bathroom':'private lavatory',
  'captain-bedroom':'captain’s sleeping cabin','captain-sitting':'captain’s day room',
  'navigating-room':'navigation and passage planning',chart:'chart storage and navigation',
  pilot:'pilot accommodation',wheelhouse:'steering','wireless-bedroom':'wireless operators’ sleeping cabin',
  marconi:'wireless telegraphy',silent:'isolated wireless apparatus','officers-lavatory':'officers’ washroom',
  'stewards-room':'stewards’ sleeping cabin'
};

// A service block, in two outboard rows and two islands along the accepted
// uptake. Opposing faces use a common datum. Leave a genuine passage around
// the trunk instead of trimming each observation independently.
function officers(plan,evidence,doors,core,grand){
  const {space,cut}=plan;
  const get=k=>evidence.get('boat-'+k);
  const depth=roofHeight(wing),edge=6.79;
  const inboard=core.hi+.93;
  const start=grand.b,end=get('navigating-room').b;
  const chart=mean(get('wheelhouse').a,get('chart').b);
  const roof=space('officers','Officers’ quarters','deckhouse',symmetric(start,end,edge),
    {skin:'paint',rise:depth,roof:'teak',noWalls:true,source:wing});
  const cabin=(key,box,entry,windows=0)=>{
    const obs=get(key);
    const purpose=functionOf[key]??(key.endsWith('-officer')?'officer’s sleeping cabin':obs.purpose.replaceAll('_',' '));
    const r=space(obs.id,obs.name,purpose,box,{source:obs.id,rise:depth,skin:'cream',
      observation:obs,status:key.includes('as-drawn')?'earlier arrangement':'plan'});
    if(entry){
      const [side,fraction=.5,proposed=.77]=entry;
      const cross=side==='fore'||side==='aft',l=cross?r.lo:r.a,h=cross?r.hi:r.b;
      const symbol=doors.get(obs.id);
      const w=symbol?Math.min(proposed+.14,h-l-.12,Math.max(.68,Math.min(.93,Math.max(symbol.w,symbol.h)))):proposed;
      const v=symbol?(cross?symbol.y:symbol.x):l+(h-l)*fraction;
      const centre=Math.min(h-w/2-.045,Math.max(l+w/2+.045,v));
      if(!(w>.57))throw new LayoutConflict(obs.id,'X','Door jambs do not fit');
      cut(r,side,centre,w,'door',symbol?{status:'symbol',symbol:symbol.id}:{});
    }
    // st0403: six lights from the forward jamb to the bridge. The
    // two sitting-room lights form the closer pair. Pitch follows
    // the room, while all the lights retain one physical size.
    const pitches={'fourth-officer':[.604],'captain-bathroom':[.377],
      'captain-bedroom':[.526],'captain-sitting':[.264,.623]};
    const fractions=pitches[key]??Array.from({length:windows},(_,i)=>(i+.5)/windows);
    for(const [i,f] of fractions.entries()){
      const clearance=Math.min(f,1-f,i?(f-fractions[i-1])/2:1)*r.w;
      if(clearance<.342)throw new LayoutConflict(r.id+'/weather-light','X','Jambs meet return or adjacent light');
      cut(r,r.lo>0?'port':'starboard',r.a+r.w*f,.525,'window',{
        sill:1.12,height:1.015,officerLight:true,ventOpen:i===0&&key!=='captain-bathroom',
        status:pitches[key]||key==='navigating-room'?'st0403':'inferred'});
    }
    return r;
  };
  function rank(names,a,b,sign,entries,counts){
    const marks=names.map(get);
    const xs=[a,...marks.slice(1).map((q,i)=>mid(marks[i],q)),b];
    const inset=i=>names[0].includes('as-drawn')&&i>=1&&i<=3?.64:0;
    return names.map((k,i)=>cabin(k,{a:xs[i],b:xs[i+1],lo:sign>0?inboard+inset(i):-edge,
      hi:sign>0?edge:-inboard},entries[i],counts[i]));
  }
  const port=n=>'unnumbered-stateroom-'+n+'-port-as-drawn';
  const stbd=n=>'unnumbered-stateroom-'+n+'-starboard-as-drawn';
  const pA=get('sixth-officer').b,pB=get('fifth-officer').a;
  rank([port('aft'),port('middle'),'bath-beside-unnumbered-port-staterooms',
    'water-closet-beside-unnumbered-port-staterooms',port('forward'),'sixth-officer'],
    start,pA,1,[['starboard'],['starboard'],['starboard'],['starboard'],['starboard'],['fore']],[2,1,1,1,1,1]);
  rank(['fifth-officer','third-officer','second-officer','first-officer','chief-officer'],
    pB,end,1,[['aft'],['starboard'],['starboard'],['starboard'],['starboard']],[1,2,2,2,2]);
  const sA=get('officers-smoking').b,sB=get('fourth-officer').a;
  rank([stbd('aft'),stbd('middle'),stbd('forward'),'officers-smoking-room-pantry','officers-smoking'],
    start,sA,-1,[['port'],['port'],['port'],['port'],['port']],[1,1,1,1,3]);
  const captain=mid(get('captain-bedroom'),get('captain-sitting'));
  rank(['fourth-officer','captain-bathroom','captain-bedroom'],sB,captain,-1,
    [['aft'],['port'],['aft',.64]],[1,1,1]);
  const div=mid(get('captain-sitting'),get('navigating-room'));
  cabin('captain-sitting',{a:captain,b:div,lo:-edge,hi:core.lo},['aft',.86,.58],2);
  cabin('navigating-room',{a:div,b:end,lo:-edge,hi:core.lo},['aft',.73],1);
  // NARA, Boat deck. Two opposed arcs close each side passage. The
  // outside leaf lies folded against the wall in st0403. The inner
  // leaf works on the same opening as the walk and the deck plan.
  const exits=[];
  for(const [side,a,b] of [[-1,sA,sB],[1,pA,pB]]){
    const y=side*edge,centre=(a+b)/2;
    if(b-a<.956)throw new LayoutConflict(roof.id+'/side-door','X','Too narrow for weather door');
    plan.wall(roof,[a,y],[b,y]);
    exits.push(cut(roof,side>0?'port':'starboard',centre,.94,'door',
      {flush:true,wellDoor:true,officerExit:true,status:'plan door',height:2.04}));
  }
  const central={a:core.b,b:chart};
  const line=mean(get('pilot').hi,get('chart').lo);
  cabin('chart',{...central,lo:line,hi:core.hi},['fore',.66]);
  cabin('pilot',{...central,lo:core.lo,hi:line},['fore']);
  const wheel=cabin('wheelhouse',symmetric(chart,get('wheelhouse').b,core.hi),['fore',.5,1.1]);
  wheel.rise=roofHeight('wheel-house-roof');wheel.roof='teak';plan.roofs.push(wheel);
  for(const side of ['starboard','port']){
    cut(wheel,side,wheel.b-1.01,.86);
    cut(wheel,side,wheel.a+1.04,.84,'window');
  }
  for(const s of [-1,1])for(const y of [1.04,1.83,2.6])
    cut(wheel,'fore',y*s,.57,'window');
  // Two islands separated by the wireless-room passage.
  const aft=mean(get('marconi').a,get('wireless-bedroom').a);
  const wireless={a:aft,b:get('marconi').b};
  const z1=mean(get('wireless-bedroom').hi,get('marconi').lo);
  const z2=mean(get('marconi').hi,get('silent').lo);
  cabin('wireless-bedroom',{...wireless,lo:core.lo,hi:z1},['port',.74]);
  cabin('marconi',{...wireless,lo:z1,hi:z2},['fore',.73]);
  cabin('silent',{...wireless,lo:z2,hi:inboard-.12},['starboard',.8]);
  const store={a:get('stewards-room').a,b:core.a};
  const o=get('oil-store-beside-officers-lavatory');
  const lav=cabin('officers-lavatory',{...store,lo:o.hi,hi:core.hi},['port',.81]);
  const wc=space('officers-wc','Officers’ WC','water closet',
    {a:lav.a,b:lav.a+1.59,lo:lav.hi-.93,hi:lav.hi},
    {rise:depth,skin:'cream',source:'NARA · W.C.',status:'plan',parent:lav.id});
  cut(wc,'fore',wc.y,.73,'door',{status:'plan door'});
  lav.avoid=[wc];
  cabin('oil-store-beside-officers-lavatory',{a:o.a,b:core.a,lo:o.lo,hi:o.hi},['port',.5,.59]);
  const steward=cabin('stewards-room',{...store,lo:core.lo,hi:get('stewards-room').hi},['starboard']);
  cabin('officers-bath',{a:store.a,b:o.a,lo:steward.hi,hi:o.hi},['port',.65,.71]);
  // Small compartment labelled indistinctly beside the bath.
  const locker=space('officers-locker','Locker by officers’ bath','probable store',
    {a:o.a,b:core.a,lo:steward.hi,hi:o.lo},{rise:depth,source:'NARA · indistinct label'});
  cut(locker,'starboard',locker.x,.63);
  // Gear space directly over the three accepted lifts.
  const gear=space('grand-machinery','First-class elevator gear','lift machinery',
    symmetric(start,aft,core.hi),{rise:depth,source:'NARA · Elevator Gear',skin:'paint'});
  cut(gear,'starboard',gear.b-.85,.79);
  return {roof,wheel,edge,depth,pA,pB,sA,sB,exits};
}

export function boatPlan(model,frame=macroFrame(),escapes=[]){
  const deck=model.ship.floors.find(f=>f.d==='boat');
  const opening=name=>bounds(deck.holes.filter(h=>h.name===name).flatMap(h=>h.outline));
  const measured=catalog(plans.nara,model,frame);
  const get=id=>measured.get('boat-'+id);
  const evidence=catalog(readings.traces,model,frame);
  const doors=new Map(readings.doors.filter(t=>t.d==='boat').map(q=>[q.a,region(model,q,frame)]));
  const p=partitions('boat'),{space,cut}=p;
  const normal=roofHeight(standard);
  const house=(id,name,purpose,box,rise=normal,extra={})=>
    space(id,name,purpose,box,{rise,roof:'teak',skin:'paint',source:'NARA · Boat deck',status:'plan',...extra});
  const glazing=(r,side,count,options={})=>{
    const cross=side==='aft'||side==='fore',a=cross?r.lo:r.a,b=cross?r.hi:r.b;
    for(let i=0;i<count;i++)cut(r,side,a+(b-a)*(i+.5)/count,Math.min((b-a)/count*.59,.79),'window',options);
  };
  const uptake=[1,2,3].map(i=>house('uptake-'+i,'Boiler casing '+i,'uptake and ventilation',
    opening('Uptake '+i),i===1?roofHeight(wing):normal));
  for(const t of escapes)cut(uptake[t.n-1],'port',t.exit,.68,'door',{height:1.935,status:'inferred',fidley:t.room});
  const first=get('forward-first-class-entrance-house');
  const grand=house('grand-entrance','First-class forward entrance','entrance hall',
    symmetric(uptake[1].b,first.b,first.h/2),roofHeight(wing),{skin:'oak'});
  const grandCut=opening('grand');
  if(grand.b-grandCut.b<.085||grandCut.a<grand.a)
    throw new LayoutConflict(grand.id,'X','Staircase outside entrance');
  // NARA and Plate III both show an internal vestibule on each side,
  // but only the starboard one shares a door with the gymnasium.
  const mark={status:'plan door'};
  for(const s of [1,-1]){
    const side=s<0?'starboard':'port',edge=grand.hi;
    const vestibule=space('grand-'+side, s<0?'Starboard vestibule':'Port vestibule','entrance vestibule',
      {a:grand.a,b:grand.a+2.06,lo:s<0?-edge:edge-1.95,hi:s<0?-edge+1.95:edge},
      {rise:grand.rise,skin:'oak',source:'NARA and Plate III · vestibule',status:'plan',parent:grand.id});
    cut(vestibule,s<0?'port':'starboard',vestibule.x+.07,.89,'door',mark);
    cut(vestibule,'aft',vestibule.y,.82,'door',mark);
    if(s<0)cut(vestibule,side,vestibule.x,.91,'door',{...mark,outward:true,hinge:-1});
    cut(grand,'fore',s*(uptake[0].hi+.46),.78,'door',mark);
    // st0397. The port vestibule opens aft, leaving its weather
    // face free for the fifth arched light. Starboard keeps the
    // entrance instead. Neither row belongs to officers' quarters.
    const n=s>0?5:4;
    for(let i=0;i<n;i++){
      const owner=s>0&&!i?vestibule:grand;
      const x=grand.b-.985-(grand.w-2.07)*(n-1-i)/4;
      cut(owner,side,x,.756,'window',{sill:.684,height:1.582,arched:true,
        plain:true,glass:'window',entranceLight:true,status:s>0?'st0397':'inferred'});
    }
  }
  const quarters=officers(p,evidence,doors,uptake[0],grand);
  const gym=get('gymnasium-external-footprint');
  const gymnasium=house('gymnasium','First-class gymnasium','exercise room',
    gymFootprint({a:uptake[1].a,b:grand.a,lo:grand.lo,hi:uptake[1].lo}),gymRoofHeight(),{skin:'cream'});
  if(Math.abs(gym.lo-gymnasium.lo)>.4)throw new LayoutConflict('Gymnasium','Y','Check shared entrance frontage');
  const entrance=cut(gymnasium,'starboard',gymnasium.b-1.275,.93,'door',
    {...mark,outward:true,hinge:-1,openInPhoto:true});
  // Six arches on the side in st0386 and on Plate III. Preserve
  // the pitch (~1.8 m in st0400) and the setback at the door.
  const sideLights=[];
  if(gymnasium.w<12.1)throw new LayoutConflict('Gymnasium/frontage','X','Six arches and exit do not fit');
  for(let j=0;j<6;j++)sideLights.push(cut(gymnasium,'starboard',gymnasium.b-2.40-1.799*(5-j),
    .756,'window',{sill:.797,height:1.589,arched:true,plain:true,glass:'etched',status:'st0386 and Plate III'}));

  gymPlan(gymnasium);
  gymClearance(gymnasium);
  gymnasium.gym.hood=entrance.start-.125;
  gymnasium.gym.lights=sideLights.map(({start,end})=>({start,end}));
  const guards=[gymnasium.b-.342,grand.a+1.949];
  // The dashed overhang surrounds a solid transverse divider at
  // the gym door and a short return beyond the entrance (NARA).
  const cover={id:'gym-windbreak',name:'Entrance screen',d:'boat',skin:'white',rise:gymnasium.rise-.083};
  gymnasium.gym.guards=guards;
  gymnasium.gym.outer=gymnasium.lo-1.053;
  for(const x of guards)p.wall(cover,[x,gymnasium.lo],[x,gymnasium.gym.outer]);
  cut(gymnasium,'aft',gymnasium.lo+gymnasium.h*gymnasium.gym.outboard,.756,'window',
    {sill:.797,height:1.589,arched:true,plain:true,glass:'etched',status:'H&W H1730, aft light'});

  const secondInk=get('second-class-entrance-house'),lift=opening('stern elevator');
  const second=house('second-house','Second-class entrance','entrance hall',
    symmetric(secondInk.a,Math.max(secondInk.b,opening('second').b+.27),3.16),
    roofHeight('boat-second-class-entrance-house'),{skin:'oak'});
  for(const side of ['port','starboard']){
    cut(second,side,mean(second.a,lift.a),1.05);
    const arch={height:1.512,sill:.851,arched:true,fanLight:true,glass:'window'};
    for(let i=0;i<3;i++)cut(second,side,lift.a+.66+1.41*i,.61,'window',
      {...arch,status:side==='port'?'st0290 · outline':'inferred'});
    cut(second,'fore',(side==='port'?1:-1)*(second.hi-.928),.873,'window',
      {...arch,status:side==='port'?'st0290':'inferred'});
  }
  glazing(second,'aft',4);
  const eng=opening('engine casing'),portTank=get('reciprocating-casing-envelope');
  const cylinder=house('engine-top','Reciprocating engine casing','machinery skylight',
    symmetric(eng.a,eng.b,eng.hi),roofHeight('boat-reciprocating-casing-envelope'));
  const smoke=get('engineers-smoking-external-footprint');
  const after=portTank.a;
  house('light-air','Light and air trunk','ventilation and light',
    {a:after,b:eng.a,lo:eng.lo,hi:eng.hi},cylinder.rise);
  const engineRooms=[
    house('engineers-smoking','Engineers’ smoking room','smoking room',{a:smoke.a,b:eng.b,lo:smoke.lo,hi:eng.lo}),
    house('after-tank','After starboard tank room','water tanks',{a:after,b:smoke.a,lo:smoke.lo,hi:eng.lo}),
    house('port-tank','After port tank room','water tanks',{a:after,b:eng.b,lo:eng.hi,hi:-smoke.lo})
  ];
  for(const [i,r] of engineRooms.entries()){
    const side=i===2?'port':'starboard';
    cut(r,side,r.a+(i===2?1.85:.85),.84,'door',{flush:i>0});
    if(i>0){
      // Same pair of features seen from opposite sides in st0393/0394.
      const s=i===2?1:-1;
      cut(r,'aft',s*(eng.hi+1.096),.61,'window',
        {sill:1.071,height:1.021,arched:true,fanLight:true,glass:'window',status:'st0393/0394'});
      cut(r,'aft',s*(-smoke.lo-.973),.294,'window',
        {sill:1.484,height:.294,round:true,glass:'window',status:'st0393/0394, round fitting interpreted as a light'});
    }
    if(i===0)for(const v of [2.12,3.31,4.5])cut(r,side,r.a+v,.69,'window');
  }
  const turbine=opening('Turbine'),strip=get('smoking-roof-central-occupied-strip');
  const smokeRoof=get('smoking-room-raised-roof');
  const funnel4=house('turbine-top','Turbine casing','casing',symmetric(turbine.a,turbine.b,turbine.hi));
  const locker=house('deck-store','Deck-chair store','store',
    {a:strip.a+1.7,b:funnel4.a,lo:1.27,hi:funnel4.hi});
  const weatherDoor={flush:true,height:1.984};
  cut(locker,'port',locker.a+.85,.77,'door',weatherDoor);
  const fan=house('fan-flat','After fan room','ventilation',
    {a:locker.a,b:funnel4.a,lo:funnel4.lo,hi:locker.lo});
  cut(fan,'starboard',fan.a+.85,.8,'door',weatherDoor);
  const games=house('games-store','Deck games and cloakroom','cloakroom',
    symmetric(strip.a,locker.a,turbine.hi));
  cut(games,'aft',1.1,.78,'door',{...weatherDoor,screen:true});
  cut(games,'starboard',games.x,.78,'door',{...weatherDoor,screen:true,status:'NARA · Deck games'});
  const fan2=house('fan-forward','Forward fan room','ventilation',
    symmetric(funnel4.b,smokeRoof.b,turbine.hi));
  cut(fan2,'starboard',fan2.b-1.021,.8,'door',{...weatherDoor,status:'NARA · Fans'});
  for(const side of ['port','starboard']){
    for(let j=0;j<3;j++)cut(fan2,side,fan2.a+.385+.602*j,.505,'window',
      {sill:.325,height:1.146,screen:true,glass:'void',status:'st0393/0394'});
  }
  for(const r of [fan,fan2,locker,games]){
    r.floorRise=roofHeight('boat-smoking-room-raised-roof');
    r.rise=r.floorRise+2.23;
  }
  const messInk=get('officers-mess-external-footprint'),pantryInk=get('officers-mess-pantry-footprint');
  const stair=opening('amid-1');
  const mess=house('officers-mess','Officers’ mess','mess room',
    {a:pantryInk.b,b:messInk.b,lo:stair.hi+.26,hi:uptake[2].lo});
  const pantry=house('officers-pantry','Officers’ mess pantry','pantry',
    {a:pantryInk.a,b:mess.a,lo:pantryInk.lo,hi:uptake[2].lo});
  cut(mess,'aft',-5.46,.74);cut(pantry,'fore',-4.11,.76);
  glazing(mess,'starboard',3);
  const benches=house('deck-chairs','First-class deck-chair store','store',
    {a:opening('amid-0').a,b:mess.b,lo:uptake[2].hi,hi:opening('amid-0').lo-.06});
  cut(benches,'aft',4.21,.86);
  const helm=bridge(p,deck,quarters,measured);
  const out=p.finish();
  const plan={...out,...helm,quarters,grand,second,gymnasium,cylinder,engineRooms,uptake,measured,lift,grandCut,smokeRoof,
    loungeRoof:get('lounge-raised-roof'),loungeLight:get('lounge-dome-footprint'),compass:get('compass-platform-occupied-envelope')};
  return {...plan,...raisedRoofs(plan)};
}
