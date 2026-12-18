import readings from '../../data/evidence/holds.json' with {type:'json'};
import hatchSurvey from '../../data/evidence/hatch-limits.json' with {type:'json'};
import {currentFrame} from '../../alignment/published-electric.mjs';
import {accessPreview} from './hatchAccess.js';
import {workingDivisions} from './court.js';
import {accommodation,box,centre,side,testRun} from './accommodation.js';
import {berthRows} from './berthRows.js';
import {passages} from './crossings.js';
import {toShell,fullSpan,shellBox} from './shellRooms.js';
import {design} from './endFurniture.js';
import {LayoutConflict} from './relativeLayout.js';

const source='1911 · Plate V';
const cargo='Stowage is illustrative. Access arrangements for cargo handling remain unresolved.';
const cold='Insulated enclosure for refrigerated cargo. The insulation thickness and load are approximate.';
const eq=(r,reason)=>design(r,source+' · '+reason);
function holdKit(p){
  const w=berthRows(p,readings,x=>x,x=>x);
  const div=Object.fromEntries(workingDivisions(p.d,p.frame).map(t=>[t.id,t.x]));
  const t=k=>p.trace('orlop-'+k);
  function add(k,name,purpose,g,opt={}){
    return p.space(k.startsWith('lower-')?k:'orlop-'+k,name,purpose,g.shape??g,
      {source,finish:'pine',skin:'paint',note:cargo,...opt,...g.opt});
  }
  return {add,w,t,div};
}

function aft(p,{add,w,t,div:{N,O}}){
  const a=p.deck.strips[0].a;
  const back=add('aft-cargo','After cargo hold','cargo on after flat',fullSpan(p,a,O),{view:[.701,.51,2.984,-.193]});
  const load=eq(back,'mixed freight');
  for(const s of [1,-1])for(let j=0;j<6;j++){
    const x=2.095+j*1.454;
    load(j%2?'boxes':'tubs',x,back.h/2+s*1.737);
    if(j>1)load('boxes',x,back.h/2+s*2.698);
  }
  for(const s of [1,-1])for(let j=0;j<3;j++)load('sacks',back.w-1.154-j*1.413,back.h/2+s*4.631);
  // Inside and outside faces have their own jambs, both controlled
  // by the same approved enclosure. Both leaves are shown fully open.
  const lock=accessPreview(hatchSurvey,90,p.frame),{a:l,b:r,hi:v,left,right,gauge,height}=lock;
  const entry=add('no5','No. 5 receiving space','refrigerated cargo access',box(l,r,-v,v),{
    source:'Approved No. 5 hatch enclosure',note:'Access beneath the hatch. No cut through the watertight flat.'});
  for(const sign of [-1,1]){
    const s=side(sign),y=v+gauge,u=centre(left,right);
    p.door(entry,s,u,right-left,true,{height});
    const t0=t('refrigerated-'+s);
    const h=w.width(t0.a)-.96,k=w.width(t0.b)-1.475;
    const edge=.393;
    const chamber=add('refrigerated-'+s,'Cold cargo · '+s,'refrigerated cargo',[
      [t0.a,edge],[l-gauge,edge],[l-gauge,y],[r+gauge,y],[r+gauge,edge],[t0.b,edge],[t0.b,k],[t0.a,h]
    ].map(([x,q])=>[x,sign*q]),{cold:true,note:cold});
    p.opening(chamber,'X',sign*y,u,right-left,{height,side:side(-sign),status:'symbol'});
    for(const x of [left,right])p.wall(chamber,[x,sign*v],[x,sign*y]);
    const put=eq(chamber,'refrigerated goods');
    const stow=(kind,x,h)=>put(kind,x-chamber.a,sign*h-chamber.lo);
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)
      stow(i===2?'sacks':'boxes',r+gauge+.957+i*1.703,1.24+j*.913);
    for(let j=0;j<4;j++)stow('produce',l-1.247+j*1.842,sign>0?5.176:5.241);
    if(sign<0)p.door(chamber,'fore',-6.875,.967,false);
  }
  return {lock,entry};
}
function gallery(p,{add,w,t,div:{N,M}}){
  const gap=p.hole('Gallery air space'),lane=w.stair('stores-o');
const x=t('empties').a,y=t('bulk-store').ring[4][0],gro=t('grocery').a;
  const split=centre(t('empties').b,t('mineral-water').a);
  const last=gap.a,fruit=t('fruit-vegetable').b,corner=lane.a-.901;
  const hi=5.783,low=gap.hi,down=gap.lo;
  testRun(p.d,'Stores stair approach',fruit,corner,.805);
  const bulk=add('bulk-store','Bulk store','bulk provisions',toShell(p,1,[[N,down],[x,down],[x,low],
    [y,low],[y,hi],[gro,hi]]),{contents:['shelves','boxes','sacks','sacks','tubs']});
  p.opening(bulk,'Y',y,centre(hi,low),.799,{side:'fore',status:'symbol'});
  const steward=add('stewards-work','Stewards’ work stores','steward supplies',box(x,split,1.35,low),
    {contents:['shelves','worktop','shelves','basket']});
  w.door(steward,'port',null,.769);
  const empty=add('empties','Empties','empty containers',box(x,split,down,1.35),
    {contents:['tubs','boxes','tubs','tubs','boxes','boxes']});
  w.door(empty,'aft',null,.807);
  const water=add('mineral-water','Mineral water','mineral water storage',box(split,last,down,low),
    {contents:['bottles','boxes','bottles','bottles','bottles','boxes','boxes','boxes']});
  w.door(water,'port',null,.752);
  const grocery=add('grocery','Grocery store','dry goods',shellBox(p,1,gro,last,hi),
    {contents:['provisions','provisions','produce','sacks','sacks','shelves','sacks']});
  w.door(grocery,'starboard',null,.863);
  const veg=add('fruit-vegetable','Fruit and vegetables','produce store',shellBox(p,1,last,fruit,hi),
    {contents:['produce','produce','produce','produce','sacks','boxes']});
  w.door(veg,'starboard',null,.782);
  const wine=add('wine-spirits','Wine and spirits','bottle store',toShell(p,1,
    [[fruit,8.498],[corner,8.498],[corner,lane.hi+.441],[M,lane.hi+.441]]),
    {});
  const rack=eq(wine,'bottle racks');
  for(let i=0;i<3;i++)rack('bottles',1.083+i*1.553,wine.h-.946,2);
  rack('bottles',1.845,lane.hi+.962-wine.lo);
  p.opening(wine,'X',lane.hi+.441,M-.691,.755,{side:'starboard',status:'symbol'});
  // Plate V has no direction arrow. Keep the accepted stack and give
  // the bottom landing a side approach as wide as the stair itself.
  // The angled champagne partition and its door are inferred.
  const returnX=lane.a+.011,endX=lane.b-.978,clear=lane.hi-lane.lo+.08;
  const face=lane.lo-clear;
  testRun(p.d,'Stores stair landing',hi,face,2.08);
  const champ=add('champagne','Champagne','bottle store',[[fruit,hi],[returnX,hi],[endX,face-1.071],
    [endX,face],[fruit,face]],{contents:['bottles','bottles'],
      note:'Plate V shows a splayed partition. The inboard limit allows a full-width turn onto the stores stair. Door and clearance inferred.'});
  p.opening(champ,'Y',endX,face-.52,.703,{side:'fore',status:'inferred'});
  p.reserve('orlop-refrigeration-service-passage','Walking route connecting stores to the G stair.');
  const h=t('refrigerated-forward-starboard'),edge=gap.b;
  const limit=-7.944;
  const cornerX=h.a-.395;
  const jog=cornerX+.863,knee=10.121;
  const access=add('refrigerated-aft-access','Refrigerated cargo landing','access to cold holds',
    toShell(p,-1,[[N,-down],[cornerX,-down],[cornerX,knee],[jog,knee]]),{note:'The single WT opening at N is required by the inquiry. Its ordinate is inferred.'});
  p.door(access,'aft',-6.875,1.013,false,{height:1.985});
  p.door(access,'port',N+1.092,.936,true);
  const cargo=add('refrigerated-forward-starboard','Forward cold cargo','refrigerated cargo',
    toShell(p,-1,[[jog,knee],[cornerX,knee],[cornerX,-down],[edge,-down],[edge,-limit],[M,-limit]]),{cold:true,note:cold});
  w.door(cargo,'aft',-6.83,.898);
  const put=eq(cargo,'frozen provisions');
  for(let i=0;i<7;i++)for(let j=0;j<3;j++)
    put(j===1?'produce':'boxes',1.711+i*1.758,cargo.h-.951-j*1.957);
  const board=add('switchboard','Dynamo gallery','main electrical switchboard platform',
    [[edge,down],[edge,limit],[M,limit],[M,6.967],[M-.953,6.967],[edge,low]],{
      shellEdges:[0,1,2,3,4,5],finish:'steel',view:[.514,.847,-1.579,-.111],
      source:'1911 · Plate V and Figs. 122, 125, 126',
      note:'Four master controllers with five levers apiece, and 25 slate panels. Apparatus spacing, details and hues inferred.'});
  const controls=eq(board,'Fig. 125 operators face aft, Fig. 126 distribution panels');
  for(let i=0;i<4;i++)controls('controller',.634,board.h*.5-1.768*(1.5-i),-1,0);
  for(let i=0;i<25;i++)controls('feeder',board.w-.467,.787+.537*i,1,0);
  return {gap,lane,board};
}

function forward(p,{w,t,add,div:{D,C,B,A}}){
  const hatch=p.hole('No. 3 hatch'),second=p.hole('No. 2 hatch');
  const {a,b,lo,hi}=hatch;
  const hold=add('baggage','First and second-class luggage','luggage storage',
    toShell(p,1,[[D,0],[a,0],[a,hi],[b,hi],[b,0],[C,0]]),{view:[.473,.139,1.563,-.152]});
  const mailLift=p.m.houses.G.mail.hoist;
  const mail=add('mail','Mail room','mail stowage',toShell(p,-1,[[D,-mailLift.lo],[mailLift.b,-mailLift.lo],
    [mailLift.b,-mailLift.hi],[D,-mailLift.hi],[D,0],[a,0],[a,-lo],[C,-lo]]),{
    view:[.143,.685,-.288,-.149],note:'Mail stowage under the sorting room. Lift limits inferred from the square by D.'});
  p.opening(mail,'X',0,t('baggage').a+4.684,.954,{side:'port',status:'symbol'});
  const specie=add('specie-room','Specie room','secure valuables store',box(b,C,lo,0),
    {contents:['strongbox','strongbox','boxes'],note:'The drawn door opens on the boards over No. 3. Safe pattern inferred.'});
  w.door(specie,'aft',null,.807,true,{height:2.121});
  const room=add('no3','No. 3 hatch landing','bunker hatch access',box(a,b,lo,hi),{
    finish:null,note:'The landing uses removable timber boarding on the existing hatch rim.'});
  for(const s of [1,-1])p.door(room,side(s),room.x,1.156,true,{height:2.121});
  add('mail-hoist','Mail hoist · Orlop','probable mail lift',box(D,mailLift.b,mailLift.lo,mailLift.hi),
    {status:'Inferred',note:'Aligned with the G enclosure. No operating travel assumed.'});
  const letter=eq(mail,'bags in rows');
  for(let j=0;j<3;j++)for(let i=0;i<9;i++)letter('mailbags',2.111+i*1.401,mail.h-7.03-j*.841);
  for(let j=0;j<2;j++)for(let i=0;i<4;i++)letter('mailbags',1.013+j*6.398,mail.h-.624-i*.841);
  const trunks=eq(hold,'steamer trunks');
  for(const x of [1.239,2.568,6.712,8.054,9.53,10.882,12.485,13.896]){
    for(let j=0;j<4;j++)trunks('luggage',x,4.456+j*1.042,j%2?0:2);
  }
  const wing=p.m.report.passage;
  const {a:edge}=wing,reach=Math.abs(wing.run[4][1]);
  const main=add('cargo-motor-cars','Cargo or motor cars','No. 2 cargo hold',
    fullSpan(p,C,B,[[C,second.hi],[second.b,second.hi],[second.b,second.lo],[C,second.lo]],
      [[B,-reach],[edge,-reach],[edge,reach],[B,reach]]),
    {view:[.427,.382,.484,-.159],note:'The label offers alternative uses. Boxed goods represent an illustrative load.'});
  // Inferred loading port at the forward return of the hatch. The
  // coaming is above the floor and the shaft has no walking surface.
  p.loading(main,'Y',second.b,(second.lo+second.hi)/2,1.82,
    {side:'aft',sill:.24,height:1.78,status:'inferred',cargoPort:true});
  main.note+=' Loading port on the forward hatch return inferred for cargo transfer.';
  const load=eq(main,'general cargo');
  for(const s of [1,-1]){
    for(let j=0;j<2;j++)for(let i=0;i<4;i++)load('boxes',1.046+1.414*i,main.h/2+s*(4.387+j*.864));
    for(let i=0;i<3;i++){
      load('tubs',main.w-3.268,main.h/2+s*(.696+i*1.049));
      load('boxes',main.w-1.026-i*1.471,main.h/2+s*4.19);
    }
  }
  const {chain,tank}=p.m.flats;
  if(Math.abs(chain.b-A)>.0001||Math.abs(chain.a-p.frame.station('A'))>.0001)
    throw new LayoutConflict('Orlop / A / locker','X','Recompile tank lid with the changed division');
  const locker=add('chain-locker','Chain locker · Orlop','chain stowage',fullSpan(p,chain.a,A),
    {view:[.154,.5,.107,-.33],contents:['cable','cable','cable']});
  const store=add('fore-store','Forepeak stores','forepeak store',fullSpan(p,A,t('fore-store').b),
    {view:[.132,.51,.012,-.212],contents:['boxes']});
  if(tank.b<store.b)throw new LayoutConflict(store.id,'X','Peak beyond orlop');
  return {mail,hold,specie,main,locker,store};
}

function firstHold(p,{div:{B},add},end){
  const lower=p.d==='lowerOrlop',h=p.hole('No. 1 hatch');
  const hold=add(lower?'lower-orlop-cargo':'cargo-forward',lower?'No. 1 · Lower cargo':'No. 1 · Upper cargo',
    'No. 1 cargo hold',fullSpan(p,B,end),{view:[.814,.478,2.979,-.157],avoid:[h]});
  const load=eq(hold,'freight along the wings');
  for(const sign of [1,-1]){
    for(let i=0;i<3;i++)load('boxes',1.187+i*1.357,hold.h/2+sign*3.269);
    for(let j=0;j<4;j++)load(j<2?'tubs':'boxes',h.b-B+1.101+j*1.658,hold.h/2+sign*1.752);
  }
  return hold;
}
export function holdPlan(m,d,frame=currentFrame){
  const p=accommodation(m,d,frame,readings.marks);
  const kit=holdKit(p);
  const {list,through}=passages(p);
  const first=firstHold(p,kit,frame.station('A'));
  let details={};
  if(d==='orlop'){
    through('N',-6.875,1.013,1.985,'British inquiry p. 14 · position inferred');
    details={...aft(p,kit),...gallery(p,kit),...forward(p,kit)};
    for(const key of ['co2-room','brine-pump'])p.reserve('orlop-'+key,'Partial platform by the engines. Keep off the full-width cargo flats.');
  }else p.reserve('lower-orlop-peak','Forepeak tank under the locker flat. No occupied floor assumed.');
  return {...p.finish(),div:kit.div,thresholds:kit.w.compare,first,...details,passages:list};
}
