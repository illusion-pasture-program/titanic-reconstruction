import {box,testRun} from './accommodation.js';
import {shellBox,fullSpan,toShell} from './shellRooms.js';
import {design} from './endFurniture.js';
import {LayoutConflict} from './relativeLayout.js';

const source='The Shipbuilder, June 1911 · Plate V and Fig. 118';
const seat=.59;
export const thirdSizes={
  refectory9:[seat*9,.762,.795],refectory11:[seat*11,.762,.795],
  spindle:[.476,.476,.901],ironPost:[.188,.188,2.196]
};
function thirdTables(r,forward){
  const put=design(r,source+' · proposed seating by capacity');
  const half=r.h/2;
  const axes=[8.253,10.511,12.776];
  for(const s of [1,-1]){
    const table=(l,y,n)=>{
      const x=l+seat*n/2;
      put('refectory'+n,x,half+s*y,0,0);
      for(const k of [1,-1])for(let i=0;i<n;i++)
        put('spindle',l+seat*(i+.5),half+s*y+k*.662,k>0?2:0,0);
    };
    for(const [i,y] of axes.entries()){
      if(forward){
        const short=i>0&&s===1;
        table(short?3.566:1.202,y,short?9:11);
        table(r.w-7.342,y,11);
      }else{
        table(1.091,y,9);
        table(r.w-6.449,y,9);
      }
    }
    const line=forward?r.w-7.641:7.007;
    for(const y of [7.14,9.389,11.635])put('ironPost',line,half+s*y,0,0);
  }
  if(forward)put('spindle',.875,half-axes[1],-1,0);
}

export function thirdSaloon(p,w,cross,fore){
  const {K,J,H,G}=fore.upper;
  const {door,j,stair,t}=w;
  const pipes=p.deck.holes.filter(q=>q.name==='Uptake 3');
  const aft=pipes[0],forePipe=pipes.at(-1),next=p.hole('Uptake 2');
  const half=Math.max(aft.hi,forePipe.hi,next.hi)+.065;
  const entry=stair('wing-3');
  const add=(key,name,purpose,g,contents,face,at,opt={})=>{
    const {span=.712,...rest}=opt;
    const q=p.space('f-'+key,name,purpose,g.shape??g,
      {finish:'lino',contents,...g.opt,...rest});
    if(face)door(q,face,at,span);
    return q;
  };
  const fans=['ventilator','ventilator','ventilator','ventilator','apparatus'];
  add('food-service-fan-room','Fans · third-class bakery','ventilation room',box(K,aft.a,-3.322,3.148),fans,'port',K+.812);
  const bakeEnd=aft.a-.862,storeStart=t('f-bread-store').a;
  const bakery=add('bakery','Bakery','third-class bakery',[[K,-3.322],[aft.a,-3.322],[aft.a,-half],
    [storeStart,-half],[storeStart,-7.149],[K,-7.149]],['oven','oven','worktop','pantry','basket']);
  p.opening(bakery,'X',-half,aft.a-.446,.689,{side:'starboard',status:'symbol'});
  add('bread-store','Bread store','bread store',box(storeStart,bakeEnd,-7.633,-half),['shelves','basket'],'fore',-6.951);
  // Keep a cross alley at K. It turns around the bread store before
  // entering the passage alongside the galley.
  const butcherEnd=t('f-butchers-shop').b,bulk=11.152;
  add('butchers-shop','Butcher’s shop','meat preparation',box(K,butcherEnd,-bulk,-9.091),
    ['block','block','cabinet','wash'],'fore',-10.254);
  const potEnd=j(aft.a,-1);
  add('potato-washing-place','Potato washing','vegetable washing',shellBox(p,-1,K,potEnd,bulk),
    ['sink','basket','basket','worktop'],'port',butcherEnd+.359);
  const cooks=j(t('f-six-bakers').a,1),seam=j(t('f-six-bakers').b,1),threshold=8.956;
  const lip=entry.a-.334;
  const ward=add('stewards-38','Third-class stewards · after room','crew sleeping quarters',
    toShell(p,1,[[K,3.148],[aft.a,3.148],[aft.a,half],[lip,half],[lip,threshold],[cooks,threshold]]),[],null,null,
    {berths:34,racks:17,note:'34 on the 1911 sheet. An older index reads 38. Bunk pattern inferred.'});
  p.door(ward,'fore',7.807,.747,false);
  // The lower end of the wing stair stays clear on its inboard face.
  for(const [name,title,a,b,n] of [['six-bakers','Bakers',cooks,seam,8],['butchers-quarters','Butchers',seam,J,6]])
    add(name,title,'crew sleeping quarters',shellBox(p,1,a,b,threshold),[],'starboard',b-.656,
      {racks:n/2,berths:n,note:'Occupancy from Plate V. An earlier index assigns six to the bakers.'});
  const service=7.665;
  const galley=add('third-galley','Third-class galley','galley',shellBox(p,-1,potEnd,J,service),
    ['roaster','grill','boilerPot','oven','worktop','sink','cabinet','worktop','basket'],
    'port',potEnd+1.913,{span:.94,note:'Cooking equipment inferred from period galley practice.'});
  door(galley,'port',J-.898,.816);
  p.reserve('f-third-galley-aft-service-passage','Passage preserved by the clearance of the galley and the bakery.');
  // Pantry and saloons are sized to the quoted overall length between
  // the aft pantry wall and the forward watertight division.
  const start=j(G-100*.3048);
  const c=J+1.687,ce=9.863,ci=8.392;
  const office=add('third-pantry-starboard-c-compartment','C · pantry','service compartment',box(J,c,-ce,-ci),
    ['shelves'],'fore',-9.105,{note:'Only C is legible. Use provisional.'});
  const serviceBay=add('third-class-pantry-starboard','Starboard pantry','third-class pantry',
    toShell(p,-1,[[J,ce],[c,ce],[c,ci],[J,ci],[J,half],[start,half]]),
    ['pantry','pantry','worktop','sink','shelves','cabinet'],'fore',-7.108,{span:1.003});
  const port=add('third-class-pantry-port','Port pantry','third-class pantry',shellBox(p,1,J,start,half),
    ['pantry','pantry','worktop','sink','staffTable','shelves','basket'],'fore',7.112,{span:.971});
  for(const [r,y] of [[port,8.168],[serviceBay,-7.02]]){
    door(r,'aft',y,.951);
    cross('J',y,.951);
  }
  const reserve=p.m.study.cases.find(q=>q.id==='H-G');
  const [a,b]=reserve.limits,edge=reserve.width/2+.132;
  if(a>=H-.19||b<=H+.19)throw new LayoutConflict('F/Dining bank','X','Recheck H and its staircase');
  const hy=3.671,x=forePipe.b+.062,z=next.a-.063;
  const e=t('f-ventilation-fan-room-aft-dining-compartment').b;
  const f=t('f-ventilation-fan-room-forward-dining-compartment').a;
  const flank=(l,r,y)=>[[l,y],[r,y],[r,-y],[l,-y]];
  testRun('F','Third-class after compartment',start,H,12.806);
  testRun('F','Third-class forward compartment',H,G,16.117);
  const outlet=(dir,l,r,face)=>add('ventilation-fan-room-'+dir+'-dining-compartment',
    'Saloon fans · '+dir,'ventilation room',box(l,r,-hy,hy),fans,face,.405);
  const one=outlet('aft',x,e,'fore'),two=outlet('forward',f,z,'aft');
  const after=fullSpan(p,start,H,[[start,half],[x,half],...flank(x,e,hy),[x,-half],[start,-half]],
    flank(H,a,edge).reverse());
  const ledge=j(H+2.892,1),foot=9.711;
  const before=fullSpan(p,H,G,[[ledge,foot],[H,foot],...flank(H,b,edge)],
    [[G,-half],[z,-half],...flank(z,f,hy).reverse(),[z,half],[G,half]],ledge);
  // The small upper port stair is a projection on this sheet. Keep
  // its floor clear without claiming a stair connection.
  const room=(name,g,heading)=>add('third-dining-'+name,'Third-class dining · '+name,'third-class dining saloon',g,[],null,null,
    {source,finish:'cork',view:[.481,.744,heading,-.085],
      note:'Two compartments, 100 ft and 473 seats reported in 1911. Long tables, spindle chairs and white enamel follow Fig. 118. Individual positions and bulkhead openings inferred. Central stair footprint reserved.'});
  const aftRoom=room('aft',after,2.588),forward=room('forward',before,.637);
  for(const s of [-1,1]){
    const y=s*5.071;
    cross('H',y,1.065);
    door(aftRoom,'fore',y,1.065);
  }
  for(const [r,fwd] of [[aftRoom,false],[forward,true]])thirdTables(r,fwd);
  return {ward,galley,port,serviceBay,aftRoom,forward,start,H,J,G,entry,half,office,reserve,one,two};
}
