import weather from '../../data/evidence/weather-decks.json' with {type:'json'};
import marks from '../../data/evidence/deck-gear.json' with {type:'json'};
import {currentFrame} from '../../alignment/published-electric.mjs';
import {macroReceipt} from '../../alignment/profile-datum.mjs';
import {region,bounds,rectangle} from './paperRegions.js';
import {LayoutConflict} from './relativeLayout.js';
import {levels} from './envelope.js';

const ft=.3048;
const scale=macroReceipt.calibrated.profile.scale;
// NARA profile, vertical pixels of the local deck stroke and hatch head.
// No. 4 is behind the side. Use the other well covers as a guide.
const offsets={1:[2966,2919],2:[3099,3068],3:[3104,3072],5:[3101,3075],6:[3100,3072]};
const marksByNumber={1:'b-forecastle-no1',2:'c-forward-well-no2',3:'c-forward-well-bunker',
  5:'c-aft-no5',6:'c-aft-no6'};
const ring=(x,y,r)=>Array.from({length:32},(_,i)=>[x+r*Math.cos(i*Math.PI/16),y+r*Math.sin(i*Math.PI/16)]);
const mean=(a,b)=>(a+b)/2;
const ref=(d,n)=>d+'/'+n;
const signName=s=>s>0?'port':'starboard';

const addedShapes=items=>items.map(t=>({...t,ring:rectangle(t)}));

export function cargoLids(ship){
  const runs=new Map();
  for(const f of ship.floors)for(const q of f.holes.filter(t=>t.kind==='cargo')){
    const n=Number(q.name[4]);
    const stack=runs.get(q.name)??[];
    const path=ref(f.d,q.name),prev=stack[0];
    for(const [i,k] of ['a','b','lo','hi'].entries()){
      if(prev&&Math.abs(prev[k]-q[k])>.001)
        throw new LayoutConflict(path,i<2?'X':'Y','Hatch edge differs from '+prev.d);
    }
    const w=q.b-q.a,h=q.hi-q.lo;
    if(!(w>1.2&&h>1.2))throw new LayoutConflict(path,w<1.2?'X':'Y','Coaming cannot fit');
    stack.push({...q,...bounds(q.outline),n,path,d:f.d,ring:q.outline,kind:'hatch'});
    runs.set(q.name,stack);
  }
  const lids=[];
  for(const stack of runs.values()){
    stack.sort((a,b)=>levels.indexOf(a.d)-levels.indexOf(b.d));
    const weather=stack.at(-1);
    for(const t of stack){
      const upper=t===weather;
      const [z,u]=offsets[t.n]??[];
      const head=!upper?.139:z?(z-u)/scale:.686;
      const additions=[];
      if(upper&&t.n===1){
        additions.push({a:t.b,b:t.b+.858,lo:t.lo+.096,hi:t.hi-.096});
        for(const x of [t.x-.76,t.x+.76])for(const edge of [t.lo,t.hi]){
          const outside=edge+(edge===t.lo?-.375:.375);
          additions.push({a:x-.021,b:x+.042,lo:Math.min(edge,outside),hi:Math.max(edge,outside)});
        }
      }
      // The specie door on Plate V opens on the boarding itself.
      const walkable=t.n===3&&t.d==='orlop';
      lids.push({...t,upper,walkable,head,additions:addedShapes(additions),material:!upper?'boarding':t.n===1?'steel':'canvas',
        divisions:Math.round(t.w/(upper?.474:.263))});
    }
  }
  return lids;
}

export function deckGear(m,frame=currentFrame){
  const hatches=cargoLids(m.ship);
  const gear=[],checks=[];
  const traces=Object.fromEntries([...marks.marks,...weather.nara.filter(t=>/hatch|winch|skylight/.test(t.id))]
    .map(t=>[t.id,region(m,t,frame)]));
  const hatch=n=>hatches.find(t=>t.n===n&&t.upper);
  for(const t of hatches.filter(t=>t.upper)){
    const p=t.n===4?traces.No4b:traces[marksByNumber[t.n]+'-hatch-footprint'];
    const start=t.n===4&&t.y<0?2:0;
    const list=t.n===4?p.readings.slice(start,start+2):p.readings;
    const delta=k=>{
      const b=bounds(list.map(q=>q[k]));
      return [t.a-b.a,t.b-b.b,t.lo-b.lo,t.hi-b.hi];
    };
    checks.push({path:t.path,axis:delta('axis'),raw:delta('raw'),local:delta('local')});
  }
  // Paired equipment. Compare both sides before centring each pair.
  // Radii and working pulley heights in feet, Shipbuilder 1911 p0306.
  // The two after pairs are listed without unambiguous assignments.
  const resources=[[3,'C',27,29,1.57],[4,'A',21,20,1.137],[5,'C',28,27,1.59],[6,'B',29,26,1.76]];
  for(const [n,d,radius,lift,r] of resources){
    const q=traces['crane'+n];
    const circle=[q.x,q.h/2];
    if(n===5){
      circle[0]=mean(q.x,traces.crane5b.x);
      // C shows the drum, B the centre of rotation. The latter is
      // farther outboard. Leave clearance to the sloping entrance.
      circle[1]=(q.h+2*traces.crane5b.h)/6;
    }
    // Bunker-hatch jibs overhang one another. Keep the after tip
    // clear of the first bridge stair riser.
    if(n===3)circle[0]+=.231;
    const [x,dist]=circle;
    const base=n===5?frame.level('B',x)-frame.level('C',x):n===4?1.938:1.958;
    const pivot=base+(n===4?.294:.35);
    const reach=radius*ft,working=lift*ft,length=Math.hypot(reach,working-pivot);
    for(const s of [-1,1]){
      // Park the forward jibs abreast with a small stagger over the paired
      // winches. The A pair turn inboard to a rest by the stepped rail
      // (st0373, 374, 401). Stow angle and pivot height are inferred.
      // In the reciprocal views st0257 and st0402 the near well
      // derrick points toward No. 6 hatch, while the poop pair lie
      // across the ship with one spar forward of the other.
      const angle=n===3||n===6?-s*Math.PI/2+(n===6?.129:.052):Math.PI+s*(n===4?.761:.611);
      const y=s*dist,path=ref(d,'Crane '+n+' '+signName(s));
      const dx=length*Math.cos(angle),dy=length*Math.sin(angle);
      const ring2=ring(x,y,r);
      const support=n===3?4.319:n===4?length-.66:n===6?5.63:4.629;
      const feet=[-1,1].map(i=>[x+support*Math.cos(angle)-i*.39*Math.sin(angle),
        y+support*Math.sin(angle)+i*.39*Math.cos(angle)]);
      gear.push({kind:'crane',path,d,n,s,x,y,r,base,pivot,radius:reach,working,length,angle,
        tip:[x+dx,y+dy],support,feet,ring:ring2,source:q.id,capacity:n===4?1.5:2.5});
    }
  }
  function winch(n,d,x,y,w,h,steam){
    const path=ref(d,(steam?'Steam':'Electric')+' winch '+n+' '+(y?signName(y):'centre'));
    const b={a:x-w/2,b:x+w/2,lo:y-h/2,hi:y+h/2};
    gear.push({kind:'winch',path,n,d,steam,x,y,w,h,ring:rectangle(b),...b});
  }
  const a=hatch(1),c=hatch(5),e=hatch(6);
  const front=traces['b-forecastle-aft-paired-steam-winches'];
  const centre=traces['b-forecastle-central-steam-winch'];
  winch(1,'B',a.a-centre.w/2-.065,0,centre.w,centre.h*.733,true);
  for(const s of [-1,1]){
    winch(2,'B',m.ship.floors.find(t=>t.d==='B').strips.at(-1).a+front.w/2+.081,s*front.h*.25,front.w,front.h*.32,true);
    const t=traces.winch3;
    winch(3,'C',t.x,s*t.h/3,t.w,t.h*.336,false);
  }
  winch(5,'C',c.a-traces.winch5.w/2-.103,0,traces.winch5.w,traces.winch5.h,false);
  winch(6,'B',e.a-traces.winch6.w/2-.109,0,traces.winch6.w,traces.winch6.h,false);
  // Transverse bitts just inside the shrouds, alongside the breaks of
  // the raised decks. Both posts are visible aft (st0402), one and the
  // common bed are clear forward (st0311). Mirror the working side.
  const B=m.ship.floors.find(f=>f.d==='B').strips;
  const C=m.ship.floors.find(f=>f.d==='C').strips[0];
  for(const [end,x] of [['aft',B[0].b+.859],['forward',B.at(-1).a-.923]]){
    const w=.684,h=1.947;
    for(const s of [-1,1]){
      const path=ref('C',end+' well bitts '+signName(s));
      const y=s*(C.width(x)-(end==='aft'?2.41:1.958));
      if(Math.abs(y)<h/2+5.655||Math.sign(y)!==s)
        throw new LayoutConflict(path,'Y','Bitts obstruct landing');
      const b={a:x-w/2,b:x+w/2,lo:y-h/2,hi:y+h/2};
      gear.push({kind:'bitts',d:'C',path,x,y,w,h,ring:rectangle(b),...b});
    }
  }
  for(const {path,d,ring} of gear){
    const strips=m.ship.floors.find(t=>t.d===d).strips;
    for(const [x,y] of ring){
      const base=strips.find(t=>x>=t.a&&x<=t.b);
      if(!base||Math.abs(y)>base.width(x)+.001)
        throw new LayoutConflict(path,base?'Y':'X','Mounting leaves deck');
      if(hatches.some(t=>t.d===d&&x>t.a&&x<t.b&&y>t.lo&&y<t.hi))
        throw new LayoutConflict(path,'XY','Mounting over hatch');
    }
  }
  return {hatches,gear,traces,checks};
}
