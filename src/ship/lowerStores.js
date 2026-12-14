import {shellBox,toShell} from './shellRooms.js';
import {box,centre} from './accommodation.js';
import {region} from './paperRegions.js';
import {design} from './endFurniture.js';
import {LayoutConflict} from './relativeLayout.js';
import gear from '../../data/evidence/lower-gear.json' with {type:'json'};

export const storeSizes={
  provisions:[1.678,.586,1.849],boxes:[1.148,.735,.946],sacks:[1.227,.762,.889],
  produce:[1.544,.644,1.433],
  oilCell:[1.183,.895,1.463],lathe:[2.488,.993,1.452],tools:[1.84,.765,1.78],
  hanging:[1.855,.728,1.889],iceCans:[1.72,.936,1.001],tubs:[1.287,.76,1.287]
};
const source='The Shipbuilder · June 1911 · Plate V and The Refrigerating Installation';
export function lowerStores(p,w,{N,M,L,K}){
  const id=key=>'g-'+key,t=key=>p.trace(id(key));
  const edge=(a,b)=>centre(t(a).b,t(b).a);
  const reserve=(key,note='Passage held clear between adjoining rooms.')=>p.reserve(id(key),note);
  const add=(key,g,face,contents,opt={})=>{
    const mark=t(key),{name=mark.name,purpose=mark.name,span=.827,at,symbol,...rest}=opt;
    const r=p.space(mark.id,name,purpose,g.shape??g,{source,contents,skin:'paint',finish:'pine',
      note:'Room label and compartment from Plate V. Contents, construction and clearances inferred.',...rest,...g.opt});
    if(face)w.door(r,face,at,span,symbol);
    return r;
  };
  const jackets=[];
  function cold(k,g,face,items,opt={}){
    const sign=g.opt?.shellSide;
    if(!sign)return add(k,g,face,items,{cold:true,finish:'cork',...opt});
    // Distinct lines for the hull and the insulated chamber. The wide
    // port band occurs in four separate rooms. Keep the clear area and
    // fittings inside that inner line rather than extending to the ship.
    const [a,b]=g.opt.shellSpan;
    const allowance=sign>0?1.292:a>=M?.658:.764;
    const n=g.opt.shellEdges[0];
    const inner=g.shape.slice(n).map(([x,y])=>[x,y-sign*allowance]);
    const outer=g.shape.slice(n);
    const r=add(k,g.shape.slice(0,n).concat(inner),face,items,{cold:true,finish:'cork',...opt});
    jackets.push({id:r.id,a,b,inner,outer,allowance,sign});
    return r;
  }
  const port=(a,b,h)=>shellBox(p,1,a,b,h),stbd=(a,b,h)=>shellBox(p,-1,a,b,h);
  const ice=p.hole('stores-o'),left=p.hole('No. 4 port'),right=p.hole('No. 4 starboard');
  const x=left.b+.15,fruit=edge('fruit','milk-butter'),dairy=edge('milk-butter','eggs-forward');
  const l=5.139,last=t('ice-making').b;
  const v=7.517;
  const fruitStore=cold('fruit',toShell(p,1,[[N,left.hi+.157],[x,left.hi+.157],[x,l],[fruit,l]]),
    'starboard',[],{view:[.689,.104,1.502,-.183]});
  const lay=design(fruitStore,source+' · fruit rack arrangement inferred');
  for(let i=0;i<3;i++){
    lay(i===1?'boxes':'produce',fruitStore.w-.463,1.041+1.69*i,1);
    lay(i===2?'provisions':'produce',x-fruitStore.a+.426,1.007+1.622*i,-1);
  }
  cold('milk-butter',port(fruit,dairy,l),'starboard',['tubs','provisions','tubs','tubs','provisions']);
  const egg=edge('eggs-forward','ice-making'),cream=edge('ice','ice-cream');
  cold('eggs-forward',box(dairy,egg,l,v),'starboard',['provisions','boxes']);
  cold('ice',port(dairy,cream,v),'fore',['iceCans','iceCans','iceCans']);
  cold('ice-cream',port(cream,last,ice.hi+.207),'fore',['tubs','tubs'],{at:11.124});
  cold('ice-making',box(egg,last,l,v),'port',['iceCans','apparatus','cabinet']);
  const cut=edge('bacon-ham-cheese','fruit-larder'),aft=t('mutton').a;
  const end=t('fish').b,split=-.651,high=2.857,low=-4.876;
  cold('bacon-ham-cheese',[[aft,split],[cut,split],[cut,high],[aft+.566,high],[aft+.566,1.992],[aft,1.518]],
    'port',['hanging','provisions','boxes']);
  cold('fruit-larder',box(cut,end,split,high),'port',['provisions','boxes','provisions','basket','basket']);
  const vg=t('vegetables').a,middle=edge('poultry-game','eggs-potatoes');
  const vegHigh=-1.106,above=-3.464;
  p.space('g-provision-ventilator-stack','V · provision stores','ventilation trunk',box(end,vg,above,high),
    {source,skin:'paint',note:'Passage paint inferred to match adjoining linings. Vertical run unresolved. No door or deck cuts inferred.'});
  cold('vegetables',[[vg,above],[middle,above],[middle,vegHigh],[last,vegHigh],[last,high],[vg,high]],
    'port',['produce','produce','boxes','boxes','basket','basket','sacks']);
  const meat=-8.128,leave=right.b+.194,section=edge('beef-aft','beef-forward');
  cold('mutton',box(aft,cut,low,split),'starboard',['hanging','hanging','hanging','hanging']);
  cold('fish',box(cut,end,low,split),'starboard',['boxes','boxes','provisions','provisions','boxes','boxes']);
  const thaw=cold('thawing',box(t('thawing').a,end,meat,low),'aft',['worktop','sink'],{purpose:'meat thawing room'});
  cold('poultry-game',box(end,middle,meat,above),'aft',['hanging','hanging','hanging','provisions','boxes']);
  const south=centre(t('eggs-potatoes').lo,t('bacon').hi);
  cold('eggs-potatoes',box(middle,last,south,vegHigh),'fore',['provisions','sacks','sacks','boxes']);
  cold('bacon',box(middle,last,meat,south),'fore',['hanging'],{at:-6.91});
  const beefA=cold('beef-aft',toShell(p,-1,[[N,-right.lo+.184],
    [leave,-right.lo+.184],[leave,-meat],[section,-meat]]),'port',
    ['hanging','hanging','hanging'],{at:thaw.a+1.137,symbol:true,name:'W.B. beef store'});
  cold('beef-forward',stbd(section,middle,-meat),'port',['hanging','hanging','hanging','hanging'],
    {at:end-.643,symbol:true,name:'E.C. beef store'});
  cold('meat-poultry',toShell(p,-1,[[middle,-meat],[last,-meat],[last,10.491],[M,10.491]]),
    null,['hanging','hanging','provisions']);
  const meatRoom=p.ids.get('g-meat-poultry');
  p.opening(meatRoom,'Y',last,-9.785,.795,{side:'fore',status:'symbol'});
  const passage=last+.061,link=p.space('g-cold-passage-door','Provision passage','cold store passage',
    box(passage,M-.06,1.153,2.941),{noWalls:true,source,finish:'pine'});
  p.wall(link,[last,1.793],[M,1.793]);
  p.opening(link,'X',1.793,centre(last,M),.873,{side:'port',status:'symbol'});
  for(const key of ['provision-main-passage','provisions-aft-side-passage','provisions-forward-starboard-passage',
    'ice-service-landing','provisions-port-forward-passage','provisions-aft-port-passage'])reserve(key);

  // At M an apparently continuous port passage ends on the raised
  // division. The printed flour symbol cannot justify piercing it.
  const turbine=p.hole('Turbine'),side=turbine.hi+.187;
  const endBin=t('grocers-bulk').b;
  const local='Independent compartment. External access unresolved. No through-door assumed at M.';
  const flour=add('flour',port(M,endBin,side),null,[...Array(8).fill('sacks')],
    {view:[.147,.489,-.066,-.207],note:local+' Plate V shows a door symbol next to the standing wall.'});
  reserve('turbine-aft-port-sanitary','The turbine cuts back at this corner. Small cell remains unlabelled. Hold clear of casing panels.');
  reserve('discharge-recess-cross-passage','No connection around the end of the accepted turbine screen above G is established.');
  reserve('provisions-starboard-forward-passage');
  const recess=(k,s)=>add('discharge-recess-'+k,shellBox(p,s,endBin,L,side),null,[],{
    finish:'steel',view:[.486,.462,1.612*s,-.185],purpose:'discharge recess',note:local});
  recess('port',1);recess('starboard',-1);
  const first=edge('fish-small','milk-small'),second=edge('milk-small','ice-small'),store=t('grocers-bulk').a;
  const level=-t('fish-small').hi;
  cold('fish-small',stbd(M,first,level),'port',['provisions','boxes'],{at:M+1.579,symbol:true});
  cold('milk-small',stbd(first,second,level),'port',['tubs'],{at:centre(first,second),symbol:true});
  cold('ice-small',stbd(second,store,level),'port',['iceCans'],{at:centre(second,store),symbol:true});
  add('grocers-bulk',stbd(store,endBin,side),'aft',['provisions','boxes','boxes','sacks','sacks'],
    {note:'Aft door follows the corrected stroke. The passage is isolated by M.',at:-10.363});

  // Preserve all six oil-tank readings as equipment, never independent
  // rooms. Each pair remains registered to its own frame interval.
  const engine=p.hole('engine casing'),edgeY=engine.hi+.068;
  const ws=edge('workshop','engineers-starboard'),oilEnd=edge('engine-oil-tank-room','engineers-port');
  const wsRoom=add('workshop',stbd(L,ws,edgeY),'fore',[],{finish:'steel',view:[.123,.531,-.145,-.14],
    note:'Position and service doorway after Plate V. The tool list and bench layout are proposed. Access from the engine room unresolved.'});
  const fit=design(wsRoom,source+' · workshop inventory inferred');
  for(let i=0;i<5;i++){
    fit(['lathe','tools','tools','lathe','tools'][i],1.643+i*2.794,.776,0);
    fit(['tools','lathe','apparatus','boxes','tools'][i],1.758+i*2.914,wsRoom.h-.674,2);
  }
  add('engineers-starboard',stbd(ws,K,edgeY),null,['tools','shelves','boxes','boxes','shelves','shelves','worktop'],
    {purpose:'engineers’ stores'});
  const brineEnd=t('brine-tank').b,brineY=t('brine-tank').lo;
  const paint=t('paint');
  add('brine-tank',toShell(p,1,[[L,brineY],[brineEnd-.552,brineY],[brineEnd,brineY+.914]]),
    'starboard',['tank','tank'],{purpose:'brine return tanks'});
  add('paint',port(paint.a,paint.b,paint.lo),'fore',['tubs','tubs'],{purpose:'paint store'});
  const g=toShell(p,1,[[paint.b,paint.lo],[paint.a,paint.lo],[paint.a,w.width(paint.a)],
    [brineEnd,w.width(brineEnd)],[brineEnd,brineY+.914],[brineEnd-.552,brineY],[L,brineY],[L,edgeY],[oilEnd,edgeY]],paint.b,oilEnd);
  g.opt.shellEdges.push(2);
  g.opt.banks=[{shellSide:1,shellSpan:[brineEnd,paint.a]},{shellSide:1,shellSpan:g.opt.shellSpan}];
  const oil=add('engine-oil-tank-room',g,'fore',[],{finish:'steel',purpose:'engine oil tanks and working space',
    view:[.933,.416,3.047,-.207],note:'Six tank footprints and door symbols follow the corrected reading. Access from outside this suite remains unresolved.'});
  const tanks=gear.equipment.map(mark=>region(p.m,mark,p.frame));
  const put=design(oil,'Plate V · paired oil tank symbols');
  for(const r of tanks){
    put('oilCell',r.x-oil.a,r.y-oil.lo,0,0);
    const q=oil.arrangement.at(-1);
    q.point=r.mark.points;q.inferred=false;
    if(Math.abs(r.w-1.183)>.135||Math.abs(r.h-.895)>.089)
      throw new LayoutConflict('G/'+r.id,'XY','Verify marked tank size');
  }
  add('engineers-port',port(oilEnd,K,edgeY),null,['shelves','shelves','boxes','tools','tools','shelves','boxes'],
    {purpose:'engineers’ stores'});
  // End caps close the lining where a passage could otherwise enter
  // the inaccessible volume between the chamber and the ship's side.
  for(const t of jackets){
    const owner=p.ids.get(t.id);
    for(const i of [0,t.outer.length-1])
      p.wall(owner,t.inner[i],t.outer[i],'paint');
  }
  return {fruitStore,thaw,beefA,flour,wsRoom,oil,tanks,jackets};
}
