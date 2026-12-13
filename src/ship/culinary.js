import {box,centre,testRun} from './accommodation.js';
import {toShell,clearJamb} from './shellRooms.js';

import {design} from './endFurniture.js';

const source='Shipbuilder 1911 · Plate IV and kitchen description, p0295';
const wc=[{kind:'wc',side:'starboard',fractions:[.5]}],bath=['bath'];

// The D station fit in this stretch falls almost a metre aft of the
// independent local solution. Use the signed casing faces as datums and
// the intervening spans of the *plan* as the measurements. No image warp.
export function culinary(p,halls){
  const tr=id=>p.trace('d-'+id);
  const engine=p.enclosure('engine casing'),turbine=p.hole('Turbine');
  const M=p.frame.station('M'),L=turbine.b,spine=engine.a;
  const fromSpine=spine-tr('silver').a,fromL=L-tr('bake').b;
  const mill=(id,k='a')=>tr(id)[k]+fromSpine;
  const aft=(id,k='a')=>tr(id)[k]+fromL;
  const make=(id,name,purpose,shape,contents=[],opt={})=>p.space('d-'+id,name,purpose,shape,
    {source,finish:'tile',contents,...opt});
  const rect=(id,name,purpose,a,b,lo,hi,contents,face,centreAt,width=.77,options={})=>{
    const r=make(id,name,purpose,box(a,b,lo,hi),contents,options);
    if(face)p.door(r,face,centreAt??(['port','starboard'].includes(face)?r.x:r.y),width,true);
    return r;
  };
  const wing=(id,s,name,purpose,inner,contents,options={})=>{
    const q=toShell(p,s,inner);
    return make(id,name,purpose,q.shape,contents,{...q.opt,...options});
  };
  const entry=(r,face,x,width=.793,symbol=true)=>p.door(r,face,x,width,symbol);
  const rim=(id,s,name,purpose,a,b,h,contents,face,at,width=.77,options={})=>{
    const r=wing(id,s,name,purpose,[[a,h],[b,h]],contents,options);
    if(face)entry(r,face,at??(['port','starboard'].includes(face)?r.x:r.y),width);
    return r;
  };

  const end=clearJamb(p,p.hole('stores-d').a-.14,'Culinary boundary');
  const facilities={p,engine,turbine,L,M,spine,mill,aft,tr,rect,wing,rim,entry,make,end};
  const second=kitchenAft(facilities);
  const galley=galleyBlock(facilities,second);
  const pantry=pantryOne(facilities,halls,galley);
  cookingEquipment(p,galley);
  hospital(facilities,galley);
  return {end,second,galley,pantry,fromSpine,fromL};
}

// The office matches the CHEF/OFF reading made in review 02. The small
// adjacent bay looks like SAL/ADS. Office and stores share the projected
// extension of the engine casing aft face already checked in that review.
function galleyBlock({p,L,spine,mill,tr,rim,rect,wing,entry},second){
  const office=clearJamb(p,mill('chef'),'Chef’s office',1);
  const knives=mill('knives'),prep=mill('veg');
  const store=clearJamb(p,mill('scour'),'Vegetable prep',-1);
  const coal=clearJamb(p,mill('kitchen-coal'),'Scullery',-1);
  const larder=mill('larder');
  const h=centre(-tr('veg').hi,tr('scullery').lo);
  const officeBase=tr('chef').lo;
  const baker=second.coalEnd;
  const chef=rim('chef',1,'Chef’s office','chef’s office',office,knives,officeBase,['desk','shelves'],
    'starboard',undefined,.76,{finish:'lino',note:'CHEF / OFF on Plate IV. Agrees with the galley review note.'});
  const scull=rim('scullery',1,'First-class pantry scullery','pantry scullery',knives,spine,h,['sink','pantry','wash'],
    'fore',centre(h,tr('saloon-locker').lo),.776);
  rect('knives','Knife room','cutlery room',knives,spine,tr('knives').lo,h,['cabinet','shelves'],
    'fore',undefined,.763);
  const south=[prep,store,coal,larder,spine];
  for(const [i,[id,name,purpose,items]] of [
    ['veg','Vegetable preparation','vegetable preparation room',['sink','block','cabinet']],
    ['scour','Galley scullery','galley scullery',['sink','sink','wash','pantry','shelves']],
    ['kitchen-coal','Galley coal','galley fuel bunker',['fuel','fuel']],
    ['larder','Larder','galley larder',['shelves','shelves','shelves']]
  ].entries()){
    rim(id,-1,name,purpose,south[i],south[i+1],h,items,'port',i===2?coal+.62:i===3?spine-1.35:undefined,
      i<2?1.08:.77);
  }
  const edge=second.edge,edgeY=second.h;
  const room=wing('galley',1,'Main galley','first- and second-class kitchen',[
    [baker,edgeY],[L,edgeY],[L,-second.bottom],[L,-second.aisle],
    [prep,-second.aisle],[prep,-h],[spine,-h],[spine,tr('knives').lo],
    [knives,tr('knives').lo],[knives,officeBase],[office,officeBase]
  ],[],{note:'Two ranges, 19 ovens, two roasters and four grills from the kitchen description. The double-fronted arrangement and all equipment locations are inferred.',
    view:[.119,.419,-.33,-.096]});
  p.opening(room,'Y',L,centre(edgeY,second.top),1.029,{status:'symbol'});
  entry(room,'aft',-centre(second.bottom,second.aisle),1.059,true);
  for(const y of [5.993,-7.596])entry(room,'fore',y,1.13);
  return {office,chef,scull,h,prep,room,edge};
}

function kitchenAft({p,turbine,L,aft,tr,rim,rect,make,entry}){
  const h=centre(tr('bakers').lo,tr('butchers').lo),top=tr('bake').hi;
  const coalEnd=clearJamb(p,aft('bakers-coal','b'),'Bakers’ coal',1);
  const split=clearJamb(p,aft('bakers'),'Butchers’ shop',1);
  const edge=clearJamb(p,aft('butchers'),'Butchers’ WC',1);
  const wcStart=clearJamb(p,aft('wc-butchers'),'WC aft',1);
  rim('wc-butchers',1,'Port staff WC','water closet',wcStart,edge,tr('wc-butchers').lo,wc,'starboard');
  rim('butchers',1,'Butchers’ shop','meat preparation',edge,split,h,['block','block','sink','shelves'],'starboard',edge+1.03);
  rim('bakers',1,'Bakers’ shop','bakery preparation',split,L,h,['block','block','sink','shelves','worktop'],'starboard',L-1.834);
  rim('bakers-coal',1,'Bakery coal','bakery fuel bunker',L,coalEnd,tr('bakers-coal').lo,['fuel'],'starboard',undefined,.802);
  const bin=aft('bakers-coke','b');
  rect('bakers-coke','Bakery coke','coke store',L,bin,h,tr('bakers-coal').lo,['basket'],'fore',undefined,.74);
  rect('bakery-locker','Bakery locker','bakery service bay',bin,coalEnd,h,tr('bakers-coal').lo,[],'fore',undefined,.8);
  const x=aft('bread'),y=aft('bake'),line=turbine.hi+.05;
  rect('bake','Bakehouse','bakery ovens',y,L,line,top,['oven','oven','worktop','pantry'],'port',L-1.76,1.02);
  rect('bread','Bread room','bread store',x,y,line,top,['shelves','shelves'],'port',undefined,.721);
  const a=aft('pantry2'),u=aft('emergency'),v=turbine.a-.045,cut=aft('bar2','b');
  const lower=tr('bar2').lo,bottom=-tr('pantry2').lo,aisle=-tr('hospital-wash').hi;
  rect('bar2','Second-class bar','bar service',a,cut,lower,top,['pantry','cabinet'],'port',a+.59,.736);
  const r=make('pantry2','Second-class pantry','second-class serving pantry',
    [[a,-bottom],[u,-bottom],[u,line],[x,line],[x,top],[cut,top],[cut,lower],[a,lower]],
    ['pantry','pantry','shelves','cabinet','worktop','worktop','sink']);
  entry(r,'port',cut+.59);
  entry(r,'starboard',a+.856,.899);
  entry(r,'aft',1.36,1.13,false);
  const dynamo=rect('emergency','Emergency dynamos','emergency generating room',u,v,-line,line,
    ['dynamo','dynamo'],'aft',0,.804);
  dynamo.note='Room label and limits observed. Machinery and access positions inferred.';
  const coords=[u,aft('china2b'),aft('glass2'),aft('pl2'),L];
  for(const [i,id] of ['china2a','china2b','glass2','pl2'].entries()){
    const names=['China store aft','China store forward','Glass store','Plate store'];
    rect(id,names[i],'second-class service store',coords[i],coords[i+1],-bottom,-line,['shelves','shelves'],
      'starboard',undefined,.743);
  }
  testRun('D','pantry through passage',bottom,aisle,1);
  return {h,top,coalEnd,edge,bottom,aisle};
}

// Two separate arms of the first-class pantry are joined by the passage
// between the two casings and the signed transverse stewards’ stair.
function pantryOne({p,engine,spine,tr,mill,rim,rect,wing,entry,make},halls,{h}){
  const u=p.hole('Uptake 3'),stair=p.hole('stewards-D'),d=halls.a;
  const depth=engine.hi+.059,cut=mill('silver','b'),high=tr('silver').hi,
    line=-tr('china').lo,low=-tr('pantry-bay').lo,base=tr('saloon-locker').lo;
  const salad=mill('saloon-locker','b'),store=clearJamb(p,mill('glass','b'),'Glass store',-1);
  rim('saloon-locker',1,'Salad room','salad preparation',spine,salad,base,['worktop','pantry'],'fore',base+.96,.828,
    {note:'Salads is a tentative reading.'});
  rect('silver','Silver room','silverware store',spine,cut,depth,high,['shelves','cabinet'],'fore');
  rect('china','China room','china store',spine,cut,-line,-depth,['shelves'],'fore');
  rect('pantry-bay','Service bay','pantry service space',spine,cut,-low,-line,[],'fore',undefined,.764,
    {note:'The inset rectangle is unresolved. No hoist connection assumed.'});
  rect('cold','Cold store','cold store',spine,store,tr('cold').lo,-h,['shelves','shelves'],'fore');
  rim('glass',-1,'First-class glass store','glass store',spine,store,-tr('cold').lo,['shelves'],'fore');
  const prints=clearJamb(p,mill('game'),'Print room',1);
  const div=clearJamb(p,mill('steward'),'Steward’s office',1);
  const officeEnd=clearJamb(p,mill('steward','b'),'Steward’s office forward',1);
  const edge=clearJamb(p,mill('bar1'),'Saloon bar',-1);
  const top=tr('game').lo,outer=tr('steward').lo,bot=-tr('bar1').hi;
  rim('game',1,'Printing room','printing office',prints,div,top,['desk','shelves'],'starboard',undefined,.737,
    {note:'PRINTERS ROOM probable. The printing apparatus is unresolved.'});
  rim('steward',1,'Steward’s office','steward’s office',div,officeEnd,outer,['desk','cabinet'],'starboard',
    undefined,.786,{finish:'lino'});
  const notch=edge+(officeEnd-edge)*.49;
  const bar=wing('bar1',-1,'Saloon bar','first-class bar',[[edge,bot],[notch,bot],[notch,bot+.684],[officeEnd,bot+.684]],
    ['pantry','cabinet','shelves']);
  p.opening(bar,'X',-bot,centre(edge,notch),.747,{status:'inferred'});
  const secondFace=engine.b+.06,thirdFace=u.a-.061;
  // The gap is an existing transverse circulation path, never blocked
  // by casework or by a floor across the stair.
  testRun('D','stewards’ stair lobby',secondFace,stair.a,1.89);
  for(const s of [-1,1]){
    const fore=s===1?6.28:6.14,y=s===1?top:bot;
    const a=s===1?tr('pantry1').ring[3][0]+spine-tr('silver').a:store+3.19;
    const b=d-2.8;
    const q=wing('pantry1-'+(s===1?'port':'starboard'),s,'First-class pantry · '+(s===1?'port':'starboard'),
      'first-class serving pantry',s===1?
        [[salad,base],[spine,base],[spine,high],[cut,high],[cut,depth],[secondFace,depth],[thirdFace,depth],
          [b,depth],[b,fore],[a,fore],[a,y],[prints,y]]:
        [[store,h],[spine,h],[spine,low],[cut,low],[cut,depth],[secondFace,depth],[thirdFace,depth],
          [b,depth],[b,fore],[a,fore],[a,y],[edge,y]],[],{note:'Serving runs inferred from the long parallel strokes. Connected via the transverse passage by the stewards’ stair.'});
    // Return edges beside the passage are a wide unframed opening.
    p.opening(q,'X',s*depth,centre(secondFace,thirdFace),thirdFace-secondFace-.067,{height:2.64,plain:true});
    p.opening(q,'Y',b,s*4.28,1.05,{status:'symbol'});
    const shell=wing('pantry-door-'+s,s,'Saloon service · '+(s===1?'port':'starboard'),'saloon service passage',
      s===1?[[officeEnd,outer],[div,outer],[div,y],[a,y],[a,fore],[b,fore],[b,depth],[d,depth]]:
        [[officeEnd,bot+.684],[notch,bot+.684],[notch,y],[a,y],[a,fore],[b,fore],[b,depth],[d,depth]],[],
      {note:'Long dividing stroke interpreted as the service counter. Door screens conjectural.'});
    const open=s===1?4.43:4.89;
    p.opening(shell,'Y',a,s*centre(y,fore),Math.min(y-fore-.17,open),{height:2.53});
    for(const g of [[a+1.89,s*8.53],[a+4.27,s*8.53],[a+6.65,s*8.53]]){
      if(g[0]+1.22<d-1.81)(shell.counters??=[]).push(g);
    }
  }
  const aisle=make('stewards-way','Stewards’ cross passage','stewards’ stair lobby',
    box(secondFace,thirdFace,-depth,depth),[],{finish:'tile'});
  p.reserve('d-pantry1','The cross passage and the two serving arms use separate floor polygons.');
  return {d,secondFace,thirdFace,aisle};
}

function hospital({p,end,aft,rect,wing,rim,entry,tr},galley){
  // Keep the cross-deck stair search strip between the sick bay and
  // the two aft washing spaces free. The upper run is still uncertain.
  const edge=galley.prep,base=-tr('hospital-wash').hi;
  const washEnd=aft('hospital-wash','b');
  const cut=-tr('hospital-wash').lo,stop=-tr('hospital-wc').lo;
  rect('hospital-wash','Infectious hospital bath','isolation bath',end,washEnd,-cut,-base,bath,'fore',undefined,.747);
  rect('hospital-wc','Infectious hospital WC','water closet',end,washEnd,-stop,-cut,
    [{kind:'wc',side:'aft',fractions:[.5]}],'fore',undefined,.64);
  const outer=clearJamb(p,aft('hospital-iso','b'),'Isolation ward',-1);
  const u=clearJamb(p,aft('hospital-ward-a'),'Hospital aft',-1);
  const v=clearJamb(p,aft('hospital-ward-a','b'),'Attendant',-1);
  const w=clearJamb(p,aft('hospital-attendant','b'),'Hospital passage',-1);
  const x=clearJamb(p,aft('hospital-ward-b'),'Hospital forward',-1);
  const y=clearJamb(p,aft('hospital-ward-b','b'),'Hospital return',-1);
  const z=aft('hospital-bath');
  const night={finish:'lino',note:'Hospital accommodation from Plate IV. The bay subdivision and the number of beds are provisional.'};
  const kit=['bed','bed','wash','cabinet'];
  const iso=wing('hospital-iso',-1,'Infectious hospital','isolation ward',
    [[end,stop],[washEnd,stop],[washEnd,stop+.52],[outer,stop+.52]],['bed','bed','bed','wash','cabinet'],night);
  entry(iso,'fore',-12.28,.91,false);
  const lo=8.449,hi=10.82;
  const attendant=wing('hospital-attendant',-1,'Hospital attendant','hospital attendant’s room',
    [[v,hi],[u,hi],[u,lo],[w,lo]],['berth','wash','cabinet'],night);
  entry(attendant,'port',w-.649,.71,false);
  rim('hospital-ward-a',-1,'Hospital · aft','hospital ward',u,v,hi,kit,'aft',undefined,.83,night);
  rim('hospital-ward-b',-1,'Hospital · forward','hospital ward',x,y,hi,kit,'aft',undefined,.83,night);
  const ward=wing('hospital-ward-c',-1,'Hospital · main','hospital ward',
    [[y,hi],[x,hi],[x,lo],[z,lo],[z,hi],[edge,hi]],kit,night);
  entry(ward,'port',x+1.17,.852,false);
  rect('hospital-bath','Hospital bath','hospital bath',z,edge,-9.12,-base,bath,'aft',undefined,.701);
  rect('hospital-closet1','Hospital WC 1','water closet',z,edge,-9.971,-9.12,
    [{kind:'wc',side:'fore',fractions:[.5]}],'aft',undefined,.61);
  rect('hospital-closet2','Hospital WC 2','water closet',z,edge,-hi,-9.971,
    [{kind:'wc',side:'fore',fractions:[.5]}],'aft',undefined,.61);
}

function cookingEquipment(p,{room}){
  const title='1911 · Kitchens. Equipment list and frontage, arrangement inferred';
  const add=design(room,title);
  const place=(k,x,y,t=0)=>add(k,x,y-room.lo,t,0);
  // Two 24 ft double-sided islands give 96 ft of total working face.
  // The oven split between the two sides of each island is a hypothesis.
  const mid=room.w*.502;
  testRun('D','range aisle',0,room.w,11.96);
  for(const s of [-1,1]){
    place(s>0?'range10':'range9',mid,s*1.816);
    place('worktop',mid-1.668,s*4.285);
    place('block',mid+1.342,s*4.285);
    place('roaster',1.068,s*3.236,-1);
    place('boilerPot',room.w-.753,s*2.034);
    place('boilerPot',room.w-.753,s*3.304);
    place('grill',mid-1.616,s*6.893,s>0?2:0);
    place('grill',mid+.179,s*6.893,s>0?2:0);
  }
  for(const [k,y] of [['sink',10.17],['worktop',12.76]])place(k,mid-1.391,y,y>12?2:0);
  for(const s of [-1,1]){
    const r=p.ids.get(s>0?'d-pantry1-port':'d-pantry1-starboard');
    const room=p.ids.get('d-pantry-door-'+s);
    const counter=design(room,'Plate IV · First-class serving lines');
    for(const [x,y] of room.counters)counter('worktop',x-room.a,y-room.lo,0,.099);
    const put=design(r,title);
    const at=(k,x,y,t=0)=>put(k,x,s*y-r.lo,t,.24);
    for(const x of [4.83,7.54,10.234])at('worktop',x,5.45);
    if(s>0){
      at('sink',4.139,11.374);
      for(const x of [5.981,7.38,8.723])at('pantry',x,11.03);
      for(const x of [3,5,7,9])at('shelves',x,13.53,2);
    }else{
      for(const x of [3.86,5.21])at('shelves',x,8.915);
      for(const x of [5.67,8.45,10.97])at('worktop',x,13.336,2);
      at('pantry',9.873,10.455);
    }
  }
}
