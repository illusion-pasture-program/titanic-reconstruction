import {box,centre} from './accommodation.js';
import {bounds} from './paperRegions.js';
import {shellBox,toShell,clearJamb} from './shellRooms.js';
import {design} from './endFurniture.js';

const source='Shipbuilder 1911 · Plate IV';

export function mainStaff(p,x){
  const base='e-',id=k=>base+k.replaceAll(' ','-'),t=k=>p.trace(id(k));
  const wall=(k,end=false)=>clearJamb(p,end?t(k).b:t(k).a,k,1);
  const edge=(n,k)=>clearJamb(p,n,k,1);
  const rise=k=>bounds(p.m.report.climbs.find(q=>q.from==='E'&&q.name===k)
    .flights.flatMap(f=>f.treads.flatMap(v=>v.polygon)));
  const shell=(a,b,h)=>shellBox(p,1,a,b,h);
  const contour=(inner,a,b)=>toShell(p,1,inner,a,b);
  function space(key,g,face,at,contents=[],purpose=null,opt={}){
    const mark=p.marks.find(m=>m.id===id(key));
    const name=opt.name??mark?.name??key;
    const use=purpose??mark?.purpose?.replaceAll('_',' ')??name;
    const r=p.space(id(key),name,use,g.shape??g,{finish:'lino',source,contents,...opt,...g.opt});
    if(face)p.door(r,face,at,opt.width??.721,opt.symbol??false);
    return r;
  }
  const wet=(k,g,face,at,kind='wc',opt={})=>space(k,g,face,at,[kind],kind==='wc'?'water closet':'bathroom',
    {short:kind==='wc'?'WC':'Bath',finish:'tile',width:.6,...opt});
  const bunk=(k,n,g,face,at,opt={})=>space(k,g,face,at,
    n>4&&!(n%2)&&opt.racks!==null?[]:[...Array(n>>1).fill('steerage'),...n%2?['berth']:[],'cabinet'],'crew quarters',
    {berths:n,racks:n>4&&!(n%2)?n/2:null,short:n+' berths',
      note:'Crew accommodation. Arrangement of berths is inferred. Capacity and fitted places may differ.',...opt});
  const keep=(k,why='Circulation left open between the adjoining rooms.')=>p.reserve(id(k),why);
  const A=x(-93),K=x(-51);
  const lane=8.5*.3048+p.hole('Uptake 3').hi;
  for(const k of ['potato-store-access-passage','musicians-aft-access-passage','aft-crew-access-passage',
    'engineers-mess-access-passage','scotland-road-midship-port-segment','scotland-road-forward-staff-segment',
    'petty-officers-inner-passage','forward-staff-outer-passage'])keep(k);
  const sto=p.hole('stores-e'),up=rise('stores-d');
  const aft=t('potato-store').a,right=t('potato-store').b;
  space('potato-store',box(aft,A,5.24,8.54),'port',aft+.925,['shelves','shelves','shelves']);
  // The approved M wall intersects the double outline of the store.
  // Retain two cells with independent access. The stores stair arrives
  // on an open landing just aft of its opening.
  space('potato-bin',box(A,right,5.24,8.54),'port',centre(A,right),['shelves'],'store extension',
    {name:'Potato store · forward bin',note:'Continuation past M. Separate entrance inferred.'});
  space('potato-washing-space',shell(aft,A,sto.hi+.066),'starboard',aft+.63,['sink','worktop']);
  const mus=wall('forward-musicians-quarters',true),h=up.hi+.06;
  const waiter=wall('waiters-quarters',true),pass=wall('head-waiter-quarters',true);
  const tie=up.b+.087,post=right+1.06;
  const musicians=bunk('forward-musicians-quarters',5,contour([[A,h],[tie,h],[tie,up.lo-.028],
    [post,up.lo-.028],[post,5.22],[tie+.568,5.22],[tie+.568,h],[mus,h]]),null,null,
    {name:'Musicians · five',symbol:true,layout:box(A,mus,h,13.63)});
  p.opening(musicians,'Y',post,6.81,.718,{status:'symbol'});
  bunk('waiters-quarters',16,contour([[mus,h],[tie+.568,h],[tie+.568,5.22],[waiter,5.22]]),
    'starboard',t('waiters-quarters').x,{symbol:true});
  space('storemen-quarters-aft-unquantified',box(waiter,pass,5.22,8.24),'fore',6.7,['steerage','cabinet'],
    'storemen’s accommodation',{note:'A pair shown for scale. No capacity reading.'});
  const chef=wall('chef-quarters'),split=11.09;
  space('head-waiter-quarters',contour([[waiter,8.24],[pass,8.24],[pass,split],[chef,split]]),
    'fore',9.56,['berth','cabinet'],'head waiter’s cabin');
  space('chef-quarters',shell(chef,pass,split),'fore',12.11,['berth','cabinet'],'chef’s cabin');
  const bar=Math.max(wall('barman-quarters'),pass+.808),cook=wall('four-cooks-quarters'),six=wall('six-cooks-quarters');
  const end=wall('six-cooks-quarters',true);
  space('barman-quarters',shell(bar,cook,10.68),'aft',11.35,['berth','cabinet']);
  wet('barman-adjacent-bathroom',box(bar,cook,8.96,10.68),'aft',9.424,'bath',{contents:[{kind:'bath',side:'port'}]});
  space('waiters-lavatory',[[bar,5.22],[t('waiters-lavatory').b,5.22],[t('waiters-lavatory').b,8.09],[cook,8.09],[cook,8.96],[bar,8.96]],
    'starboard',bar+.84,['wash','wash','wc','wc'],'lavatory');
  bunk('four-cooks-quarters',4,contour([[cook,8.09],[end-.73,8.09],[end,8.69],[end,10.528],[six,10.528]]),
    'fore',9.35,{symbol:true});
  const sixCooks=bunk('six-cooks-quarters',6,shell(six,end,10.528),'fore',11.689,{symbol:true,racks:null});
  const place=design(sixCooks,'Inferred from six berths');
  place('steerage',1.034,.381,0);
  place('steerage',1.034,1.948,2);
  place('steerage',1.034,2.967,2);

  const office=wall('engineers-office'),pantry=wall('engineers-pantry'),s=p.hole('office');
  const mess=wall('engineers-mess-room'),chief=wall('two-storekeepers-quarters');
  const first=wall('two-storekeepers-quarters',true),boots=wall('boots-labelled-quarters-two');
  const floor=8.96,top=s.hi+.19,lock=pantry-.94;
  space('engineers-office',contour([[office,top],[lock,top],[lock,11.56],[pantry,11.56]]),
    'aft',11.52,['desk','cabinet'],'engineers’ office');
  space('engineers-office-small-unlabelled-cell',box(lock,pantry,top,11.56),'port',centre(lock,pantry),[],
    'office closet',{name:'Office closet · use uncertain',width:.6});
  space('engineers-pantry',shell(pantry,mess,top),'starboard',centre(s.b,mess),['pantry','cabinet'],'engineers’ pantry');
  const dining=space('engineers-mess-room',shell(mess,chief,floor),'aft',9.97,[],'engineers’ mess',{symbol:true});
  const put=design(dining,'Inferred mess tables');
  for(const u of [.211,.538,.853])for(const v of [.257,.735])put('mess',dining.w*u,dining.h*v,0);
  space('chief-storekeeper-quarters',box(chief,first,floor,10.735),'fore',9.59,['berth','cabinet']);
  bunk('two-storekeepers-quarters',2,shell(chief,first,10.735),'fore',12.14,{symbol:true});
  const bootEnd=wall('boots-labelled-quarters-two',true);
  bunk('boots-labelled-quarters-two',2,shell(boots,bootEnd,10.735),'aft',11.46,{name:'Boots · two'});
  space('butcher-quarters',box(boots,K,floor,10.735),'aft',10.04,['berth','cabinet']);
  const bak=wall('baker-and-confectioner-quarters',true),c=wall('chef-labelled-cell-baker-group');
  bunk('baker-and-confectioner-quarters',2,contour([[K,floor],[bak,floor],[bak,11.77],[c,11.77]]),
    'fore',10.44,{symbol:true});
  space('chef-labelled-cell-baker-group',shell(c,bak,11.77),'fore',12.29,['berth'],'chef’s cabin');
  const wing=p.hole('wing-3'),sa=wall('eight-storekeepers-quarters'),sb=wall('six-assistant-stewards-quarters');
  const sc=wall('six-assistant-stewards-quarters',true);
  const above=wing.hi+.065;
  bunk('eight-storekeepers-quarters',8,shell(sa,sb,above),'aft',8.31);
  bunk('six-assistant-stewards-quarters',6,shell(sb,sc,above),'fore',8.31);
  return {lane,wall,rise,shell,contour,space,bunk,wet,edge,t,keep};
}
