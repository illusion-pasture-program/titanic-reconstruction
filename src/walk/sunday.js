import {pedestrianFlow} from './crowd.js';
import {fittingBase} from './fittingPose.js';
import {ramp} from '../ship/services.js';
import {warning} from '../ship/manoeuvre.js';
import {planOuting,sampleOuting} from './outings.js';
import {morningCircuits,sampleCircuit} from './morningStairs.js';
import {tableParties} from './morningTables.js';

// Sunday, 09:30. These are inferred activities, never new voyage records.
// Keep the night paths, station assignments and launch reservations untouched.
const random=n=>{
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
};
const pi=Math.PI;
const mod=(t,n)=>t-n*Math.floor(t/n);
const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));

// A walkable line between real fittings. Reject even short obstructions,
// stairs and changes of surface. Store the deck profile once, including sheer.
function lane(nav,d,a,b,y){
  const n=Math.ceil((b-a)/.1),zs=new Float32Array(n+1);
  let start=0,lo=0,hi=-1,prev;
  for(let i=0;i<=n;i++){
    const x=a+(b-a)*i/n;
    const q=nav.at(x,y,d);
    if(!q||nav.reason(q)||q.id&&d==='boat'&&/roof|crown|platform/i.test(q.id)){
      start=i+1;prev=null;continue;
    }
    if(prev&&(Math.abs(prev.z-q.z)>.06||!nav.next(prev,x,y)))start=i;
    prev=q;zs[i]=q.z;
    if(i-start>hi-lo){hi=i;lo=start;}
  }
  if(hi-lo<38)return;
  const step=(b-a)/n;
  return {a:a+lo*step,b:a+hi*step,y,d,z(x){
    const u=Math.max(lo,Math.min(hi,(x-a)/step)),k=Math.min(hi-1,Math.floor(u));
    return zs[k]+(zs[k+1]-zs[k])*(u-k);
  }};
}

// Integrate trapezoidal speed. Approaches slow over the last stride,
// pause looking out or across to a companion, then pivot before setting off.
function stroll(task,t,q){
  const {track,lo,hi,speed,pause,start,look}=task;
  const len=hi-lo,ease=.68,run=len/speed+ease,half=run+pause;
  const time=t+start,leg=Math.floor(time/half),u=mod(time,half),back=leg%2!==0;
  const v=Math.max(0,Math.min(1,u/ease,(run-u)/ease));
  const travel=u<ease?speed*u*u/(2*ease):u<run-ease?speed*(u-ease*.5):
    len-speed*Math.max(0,run-u)**2/(2*ease);
  const x=back?hi-travel:lo+travel;
  const facing=back?pi:0,turn=wrap(look-facing);
  const yaw=facing+turn*ramp((u-run+.25)/1.18)+wrap(facing+pi-look)*ramp((u-half+1.18)/1.18);
  q.x=x;q.y=track.y;q.z=track.z(x);q.d=track.d;q.yaw=yaw;
  // Metres already advances at the person's speed. Multiplying the
  // stride by speed a second time slides the planted boot on slow walks.
  q.metres=leg*len+travel;q.walk=v;q.vx=(back?-1:1)*v*speed;q.vy=0;
  q.status=v?'walking':task.activity;
  return q;
}

// The open watch has time for short rounds on the approach. Finish the
// return leg at each person's recorded station before the warning bells.
export function watchRound(p,nav){
  if(p.room||p.role!=='deck'||p.startPoint?.d!=='boat'||!nav?.at)return;
  const {x,y}=p.startPoint;
  const sign=Math.sign(y);
  for(const dir of [p.id%2?1:-1,p.id%2?-1:1]){
    const end=x+dir*(5+random(p.id)*3);
    const track=lane(nav,'boat',Math.min(x,end),Math.max(x,end),y);
    if(!track||track.a>x+.001||track.b<x-.001)continue;
    const lo=track.a,hi=track.b,speed=.99+.18*random(p.id*45);
    const pause=6+random(p.id*15)*7,half=(hi-lo)/speed+.68+pause;
    const task={lo,hi,speed,pause,track,activity:'rounds',look:sign*pi/2,
      start:(dir===1?0:half)-warning-2};
    return (q,t)=>{
      if(t>=warning||q.status!=='crew'||q.walk)return q;
      const pose=stroll(task,t,{...q});
      const w=ramp((t-warning+2.4)/2.4);
      pose.yaw+=w*wrap(q.yaw-pose.yaw);
      return pose;
    };
  }
}

export function sundayMorning(model,company,nav){
  const assignments=new Map(),onFoot=[],seated=[];
  const available=company.people.filter(p=>!p.carrier&&!p.carried&&(p.age==null||p.age>=3));
  const parties=Object.groupBy(available,p=>p.role);
  // Keep ticket companions adjacent. Choose the order of parties independently
  // of surname, roster order and port of embarkation.
  for(const list of Object.values(parties))list.sort((a,b)=>
    random(a.ticket||a.id)-random(b.ticket||b.id)||(b.age??30)-(a.age??30));
  const queues={
    deck:parties.deck.filter(p=>!p.room),
    victualling:parties.victualling.filter(p=>/steward|waiter/.test(p.room)),
    '1st':parties['1st'],'2nd':parties['2nd'],'3rd':parties['3rd']
  };
  // Set aside a few same-ticket pairs before seats and single walkers
  // can separate them. A shared booking is evidence of travelling together,
  // not a claim about parentage. Use only known ages for these walks.
  const families=new Map();
  for(const [role,quota] of [['1st',2],['2nd',4],['3rd',6]]){
    const queue=queues[role],pairs=[],used=new Set();
    families.set(role,pairs);
    for(const p of queue){
      if(!p.ticket||p.age==null||p.age<5||p.age>11||!p.traits.child||used.has(p.ticket))continue;
      const adult=queue.find(a=>a.ticket===p.ticket&&a.age>=18);
      if(!adult)continue;
      used.add(p.ticket);
      pairs.push({adult,child:p});
      if(pairs.length===quota)break;
    }
    queues[role]=queue.filter(p=>!pairs.some(a=>p===a.child||p===a.adult));
  }
  function take(role,companion){
    const list=queues[role];
    // A child joins their own ticket party, never an arbitrary stranger.
    let i=companion?.ticket?list.findIndex(p=>p.ticket===companion.ticket):-1;
    if(i<0)i=list.findIndex(p=>!p.traits.child);
    if(i>=0)return list.splice(i,1)[0];
  }
  function assign(person,task){
    if(!person)return;
    const list=task.seat?seated:onFoot;
    const slot={...task,person,scale:person.scale,index:list.length,pose:{}};
    if(task.activity==='reading'||task.activity==='bench'&&random(person.id*67)<.37)
      slot.prop='book';
    else if((task.activity==='breakfast'||task.activity==='conversation')&&
      !person.traits.child&&random(person.id*89)<.37)slot.prop='cup';
    else if(task.activity==='service'&&(task.track.d!=='boat'||person.id%2===0))
      slot.prop='tray';
    assignments.set(person,slot);list.push(slot);
  }
  // Reserve both ends too. Two walkers can pause for several seconds
  // at once, when velocity-based avoidance no longer separates them.
  const booked=[];
  const free=(d,x,y)=>!booked.some(p=>p.d===d&&Math.abs(x-p.x)<.74&&Math.hypot(x-p.x,y-p.y)<.74);
  function stand(role,d,x,y,yaw,activity,companion=false){
    const q=nav.at(x,y,d);
    if(!q||nav.reason(q)||!free(d,x,y))return;
    const p=take(role,companion);
    if(!p)return;
    booked.push(q);
    assign(p,{activity,place:{x,y,z:q.z,d,yaw}});
    return p;
  }
  function promenade(d,a,b,y,count,role,pairOffset=0){
    const track=lane(nav,d,a,b,y);
    if(!track)return;
    const nearby=offset=>pairOffset&&lane(nav,d,a,b,y+Math.sign(pairOffset)*offset);
    const companions=nearby(.59),parent=nearby(.625);
    const groups=Math.min(count,Math.max(1,Math.floor((track.b-track.a)/4.8)));
    for(let i=0;i<groups;i++){
      const job=role==='deck'||role==='victualling';
      const parallel=i===0&&families.get(role)?.length?parent:companions;
      const pair=parallel&&i%3!==1&&Math.min(track.b,parallel.b)-Math.max(track.a,parallel.a)>6;
      const family=pair&&i===0&&families.get(role)?.[0];
      const p=family? family.adult:take(role);
      if(!p)break;
      const first=pair?Math.max(track.a,parallel.a):track.a;
      const last=pair?Math.min(track.b,parallel.b):track.b;
      const margin=Math.min((last-first)*.29,Math.max(1.6,(last-first)*.16));
      function stop(at,dir,seed){
        const n=Math.ceil(margin/.125),start=Math.floor(n*random(seed));
        for(let j=0;j<n;j++){
          const x=at+dir*((start+j)%n)*margin/n;
          if(free(d,x,y)&&(!pair||free(d,x,parallel.y)))return x;
        }
      }
      const lo=stop(first,1,p.id*81),hi=stop(last,-1,p.id*61);
      if(lo==null||hi==null||hi-lo<2.4){if(!family)queues[role].unshift(p);break;}
      for(const x of [lo,hi]){
        booked.push({x,y,d});
        if(pair)booked.push({x,y:parallel.y,d});
      }
      const speed=family ? .55+family.child.scale*.44 : job ? 1.19+.14*random(p.id) : .81+.27*random(p.id*73);
      const pause=2.9+random(p.id*11)*5.2;
      const start=2*((hi-lo)/speed+.68+pause)*((i+.18+random(p.id)*.62)/groups);
      const activity=job?role==='deck'?'rounds':'service':'promenade';
      const task={track,lo,hi,speed,pause,start,activity,look:Math.sign(y)*pi/2};
      assign(p,task);
      if(pair){
        const other=family?families.get(role).shift().child:take(role,p);
        if(other){
          // A time lag puts the child behind on BOTH legs of the walk.
          const second={...task,track:parallel,start:start+(family ? -.31/speed : .17),look:-Math.sign(pairOffset)*pi/2,mate:p};
          Object.assign(assignments.get(p),{look:-second.look,mate:other});
          // Give some adult ticket companions a shared arm. The slightly
          // trailing walker offers it, keeping the other's reach short.
          if(!family&&p.ticket&&p.ticket===other.ticket&&!p.traits.child&&!other.traits.child&&
            (p.gender!==other.gender||p.traits.elder||other.traits.elder||p.id%3===0)){
            assignments.get(p).escort=second.escort=p;
          }
          assign(other,second);
        }
      }
    }
  }
  for(const s of [1,-1]){
    // Open Boat Deck, first-class promenade, after second-class spaces
    // and both third-class wells. The ship's furniture and stairs set the ends.
    promenade('boat',98,154,s*10.32,6,'1st',s*.86);
    promenade('boat',141,196,s*9.04,6,'1st');
    promenade('boat',182,196,s*8.79,2,'1st');
    promenade('boat',53,85,s*9.03,4,'2nd');
    promenade('A',83,195,s*11.28,10,'1st',s*.84);
    promenade('A',55,80,s*11.58,3,'1st',s*.8);
    promenade('B',41,61,s*10.12,3,'2nd',s*.83);
    promenade('C',41,64,s*10.1,3,'2nd',s*.86);
    promenade('B',7,17,s*6.3,2,'3rd',s*.86);
    promenade('C',27,39,s*9.7,2,'3rd',s*.9);
    promenade('C',206,219,s*9,2,'3rd',s*.93);
    for(const [d,role,xs,y] of [
      ['boat','1st',[126,134,140],13.04],['A','1st',[89,108,132,158,186],13.1],
      ['B','2nd',[44,53],11.86],['C','2nd',[49,58],11.83],
      ['C','3rd',[29,34,211,216],11.51],['B','3rd',[10,15],8.57]
    ])for(const x of xs){
      const p=stand(role,d,x,y*s,s*1.1,'rail');
      if(!p)continue;
      const mate=p.id%3!==1&&stand(role,d,x+1.06,y*s-.13*s,s*2.47,'rail',p);
      const group=mate?[assignments.get(p),assignments.get(mate)]:[assignments.get(p)];
      planOuting(model,nav,group,random);
    }
    for(const [a,b,y] of [[55,83,8.12],[97,122,11.53],[125,153,11.53],[146,176,9.55]])
      promenade('boat',a,b,y*s,1,'deck');
    promenade('A',97,188,s*12.78,3,'victualling');
    promenade('boat',100,152,s*11.01,2,'victualling');
    promenade('boat',145,183,s*9.52,2,'victualling');
  }
  for(const [role,pairs] of families)
    for(const {adult,child} of pairs)queues[role].push(adult,child);
  // Remaining hands alternate short rounds rather than forming a picket
  // at the night-watch starting points.
  for(const p of [...queues.deck]){
    const x=p.path[0]/1000,y=p.path[1]/1000;
    // If the ends of the first lane are occupied, look immediately to
    // either side of the watch station before attempting a longer round.
    const index=queues.deck.indexOf(p);
    if(index<0)continue;
    queues.deck.unshift(...queues.deck.splice(index,1));
    for(const offset of [0,.82,-.82,1.64,-1.64]){
      promenade('boat',x-8,x+8,y+offset,1,'deck');
      if(assignments.has(p))break;
    }
  }

  // Use the fitted seat's own forward axis (+Y), height and floor.
  const seats={host:.467,swivel:.475,spindle:.458,rose:.45,saloon:.45,deckSettee:.428};
  const rooms=[
    ['D','d-dining','host','1st',137],['D','d-second','swivel','2nd',108],
    ['F','f-third-dining-aft','spindle','3rd',86],['F','f-third-dining-forward','spindle','3rd',95],
    ['B','b-restaurant','rose','1st',17],['A','a-lounge','saloon','1st',26],
    ['C','c-library','rose','2nd',32]
  ];
  for(const [d,parent,kind,role,count] of rooms){
    const items=model.houses[d].outfit.items.filter(i=>i.parent===parent&&i.kind===kind);
    const activity=parent==='c-library'?'reading':parent==='a-lounge'?'conversation':'breakfast';
    // Scatter occupied tables, keeping neighbouring chairs together.
    const blocks=[];
    for(let i=0;i<items.length;i+=4)blocks.push(items.slice(i,i+4));
    blocks.sort((a,b)=>random(Math.round(a[0].x*931+a[0].y*97))-random(Math.round(b[0].x*931+b[0].y*97)));
    let host;
    for(const [i,chair] of blocks.flat().slice(0,count).entries()){
      const p=take(role,i%4?host:null);
      if(!p)break;
      if(!(i%4))host=p;
      assign(p,{seat:chair,activity,place:{d,x:chair.x,y:chair.y,z:fittingBase(chair)+seats[kind],yaw:chair.angle+pi/2}});
    }
    // Find service aisles from the walkable gaps between table rows.
    if(activity==='breakfast'){
      const r=model.houses[d].ids.get(parent);
      for(const sign of [1,-1]){
        for(const y of [1.15,3.55,6.15,9.25,11.42]){
          const n=onFoot.length;
          promenade(d,r.a+.5,r.b-.5,y*sign,1,'victualling');
          if(n!==onFoot.length)break;
        }
      }
    }
  }
  for(const d of ['boat','A','B'])for(const chair of model.houses[d].weatherFittings??[]){
    if(chair.kind!=='deckSettee')continue;
    const role=chair.parent==='poop'?'3rd':d==='A'&&chair.x>84?'1st':'2nd';
    let companion;
    for(const u of [-.52,.52]){
      const p=take(role,companion);
      if(!p)break;
      companion=p;
      const x=chair.x+u*Math.cos(chair.angle),y=chair.y+u*Math.sin(chair.angle);
      assign(p,{seat:chair,activity:'bench',place:{d,x,y,z:fittingBase(chair)+seats.deckSettee,yaw:chair.angle+pi/2}});
    }
  }
  tableParties(model,seated);
  // Use remaining ticket holders. Keep this morning's stair data off
  // the manifest person so the replay retains its own route and rail.
  const circuits=morningCircuits(model,nav);
  for(const journey of circuits){
    if(journey.error)continue;
    const {n,role,period,path}=journey;
    for(let i=0;i<n;i++){
      const p=take(role);
      if(!p)break;
      const interval=period/n;
      const start=interval*(i+.15+random(p.id*39)*(journey.stops.length?.27:.58));
      const climber={id:p.id,scale:p.scale,traits:p.traits,path};
      assign(p,{activity:'stairs',journey,start,climber});
    }
  }
  function base(slot,t,q=slot.pose){
    q.walk=q.vx=q.vy=q.metres=0;q.onStair=q.climbing=false;
    q.activity=slot.activity;
    q.prop=slot.prop;
    q.companion=slot.mate??slot.outing?.other;
    q.escort=slot.escort;
    if(slot.journey)return sampleCircuit(slot,t,q);
    if(slot.outing)return sampleOuting(slot.outing,t,q);
    if(slot.track)return stroll(slot,t,q);
    q.status=slot.activity;
    return Object.assign(q,slot.place);
  }
  const steer=pedestrianFlow(onFoot,base,nav);
  // Two clear poses at neighbouring steering ticks can still cross
  // between them in a tight group. Check the interpolated positions in
  // longitudinal order, once for the whole promenade per displayed frame.
  const sweep=onFoot.slice();
  let last;
  function shift(q,dx,dy){
    if(q.climbing)return;
    const hit=nav.move(q,dx,dy,false);
    if(hit?.d!==q.d||hit.kind==='step'||Math.abs(hit.z-q.z)>.06)return;
    q.x=hit.x;q.y=hit.y;q.z=hit.z;
  }
  function sample(slot,t){
    if(slot.seat)return base(slot,t);
    if(t===last)return slot.pose;
    last=t;
    for(const s of onFoot)steer(s,t);
    for(let pass=0;pass<3;pass++){
      sweep.sort((a,b)=>a.pose.x-b.pose.x||a.index-b.index);
      let clear=true;
      for(let i=0;i<sweep.length;i++){
        const a=sweep[i].pose;
        for(let j=i+1;j<sweep.length;j++){
          const b=sweep[j].pose;
          if(b.x-a.x>.64)break;
          if(a.d!==b.d||Math.abs(a.y-b.y)>.64)continue;
          const width=.25*(sweep[i].scale+sweep[j].scale);
          const d=Math.hypot(a.x-b.x,a.y-b.y);
          if(d>=width-.001)continue;
          clear=false;
          const dx=d>.001?(a.x-b.x)*(width-d)/d:0;
          const dy=d>.001?(a.y-b.y)*(width-d)/d:width;
          const x=a.x,y=a.y;
          shift(a,dx*.5,dy*.5);
          shift(b,a.x-x-dx,a.y-y-dy);
        }
      }
      if(clear)break;
    }
    return slot.pose;
  }
  return {assignments,onFoot,seated,sample,circuits};
}
