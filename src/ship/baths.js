import {box,centre,testRun} from './accommodation.js';
import {toShell,shellBox} from './shellRooms.js';
import {design} from './endFurniture.js';
import {LayoutConflict} from './relativeLayout.js';
import {standardFrames,commonBays} from './standardFrames.js';

// Shipbuilder pp. 19, 22. The transverse beams meet the shell frames.
// The bath's rail divisions and the end bulkhead webs have their own pitch.
export function bathStations(p,r){
  const at=standardFrames(p);
  const start=commonBays.find(([k])=>k==='F')[1],end=commonBays.find(([k])=>k==='E')[1];
  if(r.a<at(start)||r.b>at(end)+.001||r.b-r.a<1)
    throw new LayoutConflict(r.id+'/frames','X','Room outside F–E frame run');
  const frames=Array.from({length:end-start-1},(_,i)=>at(start+i+1)).filter(x=>x>r.a+.05&&x<r.b-.05);
  if(frames.length<2)throw new LayoutConflict(r.id+'/frames','X','No complete beam bay');
  for(const t of r.sidelights){
    if(frames.some(x=>Math.abs(t.x-x)<t.rx+.07+.039))
      throw new LayoutConflict(r.id+'/'+t.id,'X','Shell frame crosses the light surround');
  }
  return frames;
}

const ref='The Shipbuilder · June 1911, Plate V';
export const spaSizes={
  bathScreens:[.818,2.645,2.03],divan:[1.893,.772,.605],damascus:[.475,.475,.605],arabesque:[.156,.156,2.234],
  sling:[.656,.897,.862],bubbler:[.765,.344,1.914],plinth:[1.911,.688,.81],
  radiator:[1.552,.442,1.824],pegSeat:[.529,.28,.49],slats:[1.87,.52,.526],stall:[.48,.31,1.29],
  cabinetOpen:[2.04,.986,1.644],cabinetClosed:[2.04,.986,1.437]
};
export function arrangeCooling(r){
  const put=design(r,ref+' · Fig. 87 · st0278, interpreted corner');
  const w=r.w;
  // Two of the photographed couches run into the room with their
  // bolsters against the wall. The glass stands below the after grille.
  put('bathScreens',.574,1.615,0,0);
  put('toiletTable',w*.264,.534,0,0);
  for(const x of [w-.574,w-2.186])put('divan',x,1.242,1,0);
  put('damascus',w-1.38,.591);
  put('damascus',w-3.113,.754);
  put('divan',.553,4.19,-1);
  put('damascus',1.907,3.73);
  put('bubbler',.29,5.833,-1);
  put('divan',w-.553,5.986,1);
  put('damascus',w-.553,3.183);
  put('cabinet',2.718,7.344,2);
  for(const x of [1.803,w-1.793]){
    for(const y of [2.888,5.572])put('arabesque',x,y,0,0);
  }
  put('sling',w-3.113,1.823,-.04);
  put('sling',w-1.388,1.884,.019);
  put('sling',1.916,6.385,-.59);put('sling',w-1.596,6.346,.38);
}

// Half partitions in the bath, with a continuous head over the gates.
export const boxHead=6*.3048;
// Plate V marks a rectangular projection between the aft door and
// the shell. Use its extents, retaining the installed bulkhead as datum.
export function bathAftReturn(r,pool,doorEdge){
  const {w,h}=pool.marks.aftReturn;
  const b=r.a+w,hi=r.lo+h,path='F/swimming/aft return';
  if(!(w>0&&pool.a-b>.79))throw new LayoutConflict(path,'X','No aft passage');
  if(!(h>0&&hi<doorEdge-.13))throw new LayoutConflict(path,'Y','Casing reaches entrance');
  return {a:r.a,b,lo:r.lo,hi};
}
export function bathReturn(r,pool){
  const a=r.b-.838,hi=pool.lo-.196;
  if(a-pool.b<.79)throw new LayoutConflict('F/swimming/return','X','No forward passage');
  if(hi-r.lo<.48||hi-r.lo>1.24)throw new LayoutConflict('F/swimming/return','Y','Check casing against shell');
  return {a,b:r.b,lo:r.lo,hi};
}
export function bathPlan(p,w,fore){
  const {F,G,E}=fore.upper;
  const {t,j,door,stair}=w;
  const get=k=>t('f-'+k);
  const add=(key,g,face,at,contents=[],opt={})=>{
    const mark=get(key);
    const {span=.726,doorOptions,name=mark.name,purpose=mark.purpose.replaceAll('_',' '),...opts}=opt;
    const r=p.space(mark.id,name,purpose,g.shape??g,{finish:'ceramic',source:ref,contents,...g.opt,...opts});
    if(face)door(r,face,at,span,undefined,doorOptions);
    return r;
  };
  const s=(a,b,h)=>shellBox(p,-1,a,b,h),l=(a,b,h)=>shellBox(p,1,a,b,h);
  const rise=stair('wing-2'),forward=stair('wing-1');
  const cas=p.deck.holes.filter(q=>q.name==='Uptake 2').at(-1),foreCas=p.hole('Uptake 1');
  const core=cas.b+.054,h=cas.hi+.053;
  const hot=j(get('turkish-temperate').a,-1);
  const start=j(get('turkish-cooling').a,-1);
  const coolEnd=j(get('turkish-cooling').b,-1);
  const {landing,pool}=p.m.baths;
  const {marks}=pool;
  const hotAir=marks.heat;
  const heat=p.space('f-hot-air','Hot air tanks','heating plant',box(G,hotAir.b,-Math.abs(hotAir.lo),-h),
    {contents:['tank','apparatus'],source:ref,observation:hotAir,finish:'steel'});
  door(heat,'fore',-7.957);
  const steam=11.786;
  const hotRoom=add('turkish-hot',box(G,hot,-steam,hotAir.lo),'fore',-9.535,['slats','slats','radiator'],
    {name:'Hot room',purpose:'Turkish hot room'});
  const steamRoom=add('turkish-steam',s(G,hot,steam),'fore',-12.337,['slats','radiator'],
    {name:'Steam room',purpose:'Turkish steam room'});
  const tepid=add('turkish-temperate',toShell(p,-1,[[hot,-hotAir.lo],[hotAir.b,-hotAir.lo],[hotAir.b,h],[start,h]]),
    'fore',-7.04,['divan','divan','divan','damascus','sling','sling'],
    {name:'Temperate room',purpose:'Turkish temperate room'});
  const bathWall=5.281,fanWall=3.928;
  const cold=add('turkish-cooling',toShell(p,-1,[[start,h],[core,h],[core,fanWall],[coolEnd,fanWall]]),
    'fore',-4.623,[],{name:'Turkish baths · cooling room',purpose:'Turkish cooling room',finish:'quatrefoil',
      panelling:'walnut',view:[.663,.764,-1.886,-.103],span:.914,source:ref+' · Fig. 87',
      note:'Blue and green tilework, gilt beams, dull red ceiling, teak, bronze lamps, fountain, couches and chairs follow the illustrated description. Pattern, colours and individual locations inferred.'});
  door(cold,'fore',-9.579,.78);
  arrangeCooling(cold);
  p.reserve('f-bath-small-compartment-north-of-cooling','Unlabelled return by the temperate room. A continuous floor remains beneath it.');
  const shampoo=get('turkish-shampoo-aft').b;
  for(const [name,x0,x1] of [['aft',coolEnd,shampoo],['forward',shampoo,F]]){
    add('turkish-shampoo-'+name,box(x0,x1,-8.992,-bathWall),'port',centre(x0,x1),['plinth','wash','cabinet'],
      {name:'Shampoo room · '+name,purpose:'Turkish shampoo room'});
  }
  const linen=j(get('bath-linen-compartment-below-shampoo').b,-1);
  const wc=j(get('bath-wc-below-shampoo').a,-1),washEdge=Math.min(wc,F-1.285);
  const room=add('bath-unlabelled-compartment-below-shampoo',toShell(p,-1,[[linen,10.12],[coolEnd,10.12],
    [coolEnd,8.992],[F,8.992],[F,10.453],[washEdge,10.453],[washEdge,11.582],[wc,11.582]]),null,null,['sling'],
    {name:'Dressing lobby · Turkish baths',purpose:'probable dressing lobby',note:'Unlabelled space beside linen and WC. Use inferred.'});
  add('bath-linen-compartment-below-shampoo',s(coolEnd,linen,10.12),'fore',-11.203,['shelves','shelves'],
    {name:'Turkish bath linen',purpose:'probable linen store'});
  add('bath-l-compartment-below-shampoo',box(washEdge,F,-11.582,-10.453),'aft',-11.037,['wash'],
    {name:'L · bath lobby',purpose:'probable lavatory',span:.584});
  add('bath-wc-below-shampoo',s(wc,F,11.582),'aft',-12.092,['wc'],{name:'WC · Turkish baths',purpose:'water closet',span:.584});

  // Crew quarters and electric baths abut the same centre stair. The
  // fan room follows the actual edge of its landing and upper flight.
  const join=j(get('stewards-42').a,1),other=j(get('stewards-42').b,1);
  const inside=rise.hi+.098;
  const crew=(id,g,n,face,u,name)=>add(id,g,face,u,[],{finish:'cork',racks:Math.ceil(n/2),berths:n,
    name,purpose:'crew sleeping quarters',note:'Number from Plate V. Aisles and berth positions inferred.'});
  const cooks=crew('cooks-15',l(G,join,inside),15,'starboard',join-.574,'Cooks · 15 places');
  const stewards=crew('stewards-42',l(join,other,h),42,'aft',6.794,'Third-class stewards · 42 places');
  const fanEnd=landing.a-.586,turn=stair('grand').a-.102;
  const fan=add('ventilation-fan-room-aft-bath-compartment',
    [[core,-fanWall],[fanEnd,-fanWall],[fanEnd,1.168],[turn,1.168],[turn,3.106],[core,3.106]],'starboard',coolEnd+.61,
    ['ventilator','ventilator','apparatus'],{name:'Fans · Turkish baths',finish:'steel'});
  const upper=9.935,middle=6.867;
  const elec=get('electric-bath-port').b;
  for(const [n,key,y,v] of [[0,'centre',3.606,middle],[1,'port',middle,upper]]){
    const r=add('electric-bath-'+key,box(other,elec,y,v),'fore',v-.55,[],
      {name:'Electric bath · '+(n?'port':'inboard'),purpose:'electric light treatment room',
        source:ref+' · Figs. 132–133',note:'Hinged cabinet and lamp rows from the 1911 illustrations. One shown open and the other closed.',
        view:[.814,.917,-2.255,-.286]});
    const put=design(r,r.source);
    put(n?'cabinetClosed':'cabinetOpen',r.w*.49,r.h*.429,0);
    put('wash',.444,r.h-.369,2);
    put('sling',r.w-.507,.611,0);
  }
  const floor=landing.b-.473;
  add('bath-linen-cupboard-inboard',box(elec,floor,3.185,5.314),'fore',4.733,['shelves'],{span:.61});
  const att=j(get('turkish-bath-attendants-quarters').b,1);
  const pantry=j(get('pantry-adjoining-turkish-bath-attendants-quarters').a,1);
  const lav=j(get('bath-l-compartment-attendants').a,1);
  add('turkish-bath-attendants-quarters',l(other,att,upper),'fore',10.539,['bunk','wash','cabinet'],
    {name:'Turkish bath attendants',purpose:'crew sleeping quarters',berths:2,finish:'lino',note:'Count not printed. One pair of berths inferred.'});
  add('bath-l-compartment-attendants',l(lav,pantry,10.963),'starboard',centre(lav,pantry),['wash'],
    {name:'L · bath attendants',purpose:'probable lavatory',span:.56});
  add('pantry-adjoining-turkish-bath-attendants-quarters',l(pantry,F,upper),'starboard',F-.601,['pantry','sink','shelves','basket'],
    {name:'Pantry · Turkish baths'});

  // Linen suite, fan and drying rooms on the forward side of F.
  const swim=j(get('swimming').a,-1),cab=get('bath-lavatory-wash-area-port').b;
  const back=j(get('linen-aft-compartment').b,1),next=j(get('soiled-linen').a,1),wash=j(get('linen-drying').a,1);
  // Keep the lining clear of the casing at the lower deck cut.
  const passage=6.582,lip=foreCas.hi+.053;
  for(const [l0,h0,key] of [[F,back,'aft'],[back,next,'forward']])
    add('linen-'+key+'-compartment',l(l0,h0,passage),'starboard',centre(l0,h0),Array(8).fill('shelves'),
      {name:'Clean linen · '+key,purpose:'linen store',finish:'pine'});
  add('soiled-linen',l(next,wash,lip),'aft',5.973,['basket','basket','shelves','worktop','basket','basket']);
  const line=forward.hi+.172;
  const drying=add('linen-drying',l(wash,E,line),'starboard',wash+1.508,
    [...Array(10).fill('shelves'),'basket','basket'],{name:'Linen drying room',purpose:'linen drying room'});
  door(drying,'aft',7.707);
  const foreEnd=foreCas.a-.073;
  const washWidth=1.102,cub0=.555,cub1=3.594;
  for(let i=0;i<3;i++){
    const high=cub1-(cub1-cub0)*i/3;
    const r=add('bath-sanitary-cubicle-port-0'+(i+1),box(F,F+washWidth,high-(cub1-cub0)/3,high),'fore',high-.508,[],
      {name:'Sanitary stall · '+(i+1),purpose:'probable sanitary stall',span:.742,skin:'white',
        note:'The small cells have no legible fixture label. The shallow wall fixture is a hypothesis. A full WC with door clearance would exceed the outline.'});
    design(r,ref+' · shallow fittings inferred')('stall',.23,r.h/2,-1,0);
  }
  const lavatory=add('bath-lavatory-wash-area-port',[[F,0],[cab,0],[cab,lip],[F,lip],[F,cub1],[F+washWidth,cub1],
    [F+washWidth,cub0],[F,cub0]],'port',F+.714,['wash'],{name:'L · swimming baths',purpose:'probable lavatory'});
  door(lavatory,'starboard',cab-.404,.671);
  add('bath-drying-room-port',box(cab,foreEnd,3.346,lip),'port',cab+.76,['radiator','slats','shelves'],{name:'Drying room · port'});
  add('ventilation-fan-room-swimming-compartment',box(cab,foreEnd,-3.747,3.346),'aft',-1.681,
    ['ventilator','ventilator','ventilator','apparatus'],{name:'Fans · swimming baths',finish:'steel'});
  const ledge=5.636,inner=7.172;
  add('bath-drying-room-starboard',box(cab,foreEnd,-ledge,-3.747),'aft',-4.963,['radiator','slats','shelves'],{name:'Drying room · starboard'});

  const entry=-9.578,span=.867;
  const bathing=add('swimming',s(swim,E,inner),'aft',entry,[],{span,skin:'white',doorOptions:{hinge:1},view:[.903,.547,-3.102,-.213],
    name:'Swimming bath',purpose:'first-class swimming bath',source:pool.source,
    note:'30 × 14 ft from the 1911 account. Tank registered to F and G. Water level, depth, steps and ironwork inferred. White beams and rails follow Fig. 88.'});
  if(pool.hi>-inner-.706||pool.a<swim+1||pool.b>E-1)
    throw new LayoutConflict(bathing.id,'XY','No passage around the pool');
  bathing.poolReturn=bathReturn(bathing,pool);
  bathing.aftReturn=bathAftReturn(bathing,pool,entry-span/2);
  bathing.returns=[bathing.poolReturn,bathing.aftReturn];
  const split=get('bath-dressing-box-01').a;
  testRun('F','dressing boxes',split,E,13*.763);
  for(let i=0;i<15;i++){
    const small=i>=2;
    const x=j=>small?split+(E-split)*(j-2)/13:swim+(split-swim)*j/2;
    const tag=String(small?i-1:i+1).padStart(2,'0');
    add('bath-'+(small?'dressing-box-':'unlabelled-cubicle-swimming-')+tag,box(x(i),x(i+1),-inner,-ledge),
      'starboard',centre(x(i),x(i+1)),['pegSeat'],{name:(small?'Dressing box · ':'Pool cubicle · ')+tag,
        purpose:small?'dressing cubicle':'unlabelled pool cubicle',skin:'white',span:.595,short:tag,
        // 0280 shows a repeated bright plate toward the forward edge
        // of each dark field. Infer the same hand for the two returns.
        dressingScreen:true,dark:true,doorOptions:{height:boxHead,dressingScreen:true,hinge:1}});
  }
  for(const k of ['linen-access-vestibule','circulation-main','circulation-swimming-side'])
    p.reserve('f-bath-'+k,'Circulation preserved as open deck between the room boundaries.');
  return {pool,bathing,hotRoom,steamRoom,tepid,cold,room,cooks,stewards,fan,drying};
}
