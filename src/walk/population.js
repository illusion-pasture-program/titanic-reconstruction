import {traits} from './conduct.js';
import {ramp} from '../ship/services.js';
import {treadStep} from './footsteps.js';
import {pedestrianFlow} from './crowd.js';
import {turnPlanner,steerTurn} from './routeTurns.js';
import {levels} from '../ship/envelope.js';
import {gateBlocks} from '../ship/floodDoors.js';
import {launchMinutes} from '../ship/evacuation.js';
import {embarkation} from './muster.js';

export async function loadRoutes(){
  const res=await fetch(new URL('../../data/population.gz',import.meta.url));
  if(!res.ok)throw Error('Missing population routes');
  const bytes=new Uint8Array(await res.arrayBuffer());
  return bytes[0]===31&&bytes[1]===139?
    new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json():
    JSON.parse(new TextDecoder().decode(bytes));
}

const random=n=>(Math.imul(n,0x9e3779b1)>>>0)/4294967296;
const turnToward=(from,to,t)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*t*t*(3-2*t);
// The route grid supplies a muster area. Give each arrival a last
// step into free space there instead of parking on parallel grid lines.
// Do this once, before timing the walks, so boarding and conversation
// use the same positions and a seek never changes the arrangement.
export function settleDeckGroups(people,nav){
  if(!nav)return;
  const places=new Map();
  for(const p of people){
    const a=point(p.path,p.path.length-4);
    if(a.d!=='boat'&&a.d!=='A'&&a.d!=='B')continue;
    if(!places.has(a.d))places.set(a.d,[]);
    places.get(a.d).push({p,a});
  }
  for(const group of places.values())for(const slot of group){
    const {p,a}=slot;
    if(p.station||p.age!=null&&p.age<2||Math.abs(a.y)<8)continue;
    const neighbours=group.filter(other=>other!==slot&&Math.abs(other.a.x-a.x)<3.1&&Math.abs(other.a.y-a.y)<3.1);
    const angle=p.id*2.39996;
    let best=-Infinity;
    for(let j=0;j<14;j++){
      const r=.13+1.33*random(p.id*97+j*13);
      const dx=r*Math.cos(angle+j*2.4),dy=r*Math.sin(angle+j*2.4);
      const x=a.x+dx,y=a.y+dy;
      let gap=1.16;
      for(const other of neighbours){
        gap=Math.min(gap,Math.hypot(other.a.x-x,other.a.y-y));
        if(gap<.56)break;
      }
      const score=gap-.094*r;
      if(gap<.56||score<=best)continue;
      const steps=Math.ceil(r/.1);
      let q=a;
      for(let i=1;i<=steps;i++){
        q=nav.next(q,a.x+dx*i/steps,a.y+dy*i/steps);
        if(!q||q.d!==a.d||q.kind==='step'||Math.abs(q.z-a.z)>.09){q=null;break;}
      }
      if(!q||Math.hypot(q.x-x,q.y-y)>.002||nav.reason(q))continue;
      slot.a=q;best=score;
    }
    if(slot.a!==a){
      const {x,y,z}=slot.a;
      p.path=[...p.path,Math.round(x*1000),Math.round(y*1000),Math.round(z*1000),p.path.at(-1)];
    }
  }
}
function point(path,k){
  return {x:path[k]/1000,y:path[k+1]/1000,z:path[k+2]/1000,d:levels[path[k+3]]??'lookout'};
}
function profile(route,index){
  const {id,boat,station,role,gender,age,ticket,rescue}=route;
  const young=age!=null&&age<15;
  const scale=(young?.45+.031*age:gender==='f'?.94:1)*(.95+.095*random(id*11));
  const style=role==='deck'?0:gender==='f'?[1,3,6][id%3]:
    role==='engineering'&&route.path[3]===0?7:young?2:[2,4,5][id%3];
  const passenger=['1st','2nd','3rd'].includes(role);
  let speed=(young||age>62?.85:1.14)*(.87+.26*random(ticket*67));
  const call=random(ticket*53),stagger=12*random(id*7);
  let depart=passenger?1000+call*(role==='3rd'?5600:4100):
    role==='engineering'?2500+call*6200:role==='deck'?210+call*1300:580+call*5500;
  if(station||boat)depart=Math.min(depart,launchMinutes[station??boat]*60-1050-call*900);
  depart+=stagger;
  // Early warnings in subdivisions that close by hand. The No. 6
  // watch has only seconds to clear the first descending plate.
  if(rescue!=='lost'&&[4,5].includes(route.path[3]))depart=Math.min(depart,180+random(ticket*19)*470+stagger);
  if(route.room==='boiler-room-6'&&boat){depart=.35;speed=1.76;}
  return {...route,traits:traits(route),index,passenger,style,scale,speed,depart,board:Infinity,
    belt:passenger||role==='victualling'?Math.max(1600,depart+random(id*17)*1200):Infinity};
}

// Walk the immutable paths once per hydraulic calculation. Reserve time
// on common stair treads, and stop before the first impassable crossing.
// Depth is the bulk compartment estimate, not a second water simulation.
export function population(model,{routes},map,run,nav){
  const people=routes.map(profile);
  settleDeckGroups(people,nav);
  // Reserve standing room at a dead end. Otherwise every unsuccessful
  // route through the same door would stop at exactly the same point.
  const occupied=new Map();
  function stand(q){
    const x=Math.floor(q.x*2),y=Math.floor(q.y*2),n=x*128+y;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const other=occupied.get(n+i*128+j);
      if(other?.some(r=>Math.hypot(q.x-r.x,q.y-r.y,q.z-r.z)<.56))return false;
    }
    if(!occupied.has(n))occupied.set(n,[]);
    occupied.get(n).push(q);
    return true;
  }
  const water=new Map(),traffic=new Map(),doors=Object.groupBy(run.gates,g=>g.d);
  function compartment(p){
    const k=(levels.indexOf(p.d)*300000+Math.round(p.x*100))*4000+Math.round(p.y*100);
    if(!water.has(k))water.set(k,map.locate(p.d,p.x,p.y)?.cell);
    return water.get(k);
  }
  function depth(cell,time){
    if(!cell||time<0||!(run.birth[cell.i]<=time))return 0;
    const f=run.frames[Math.floor(Math.min(time,run.end)/run.dt)];
    return (f.loads[run.index[cell.i]]??0)/cell.area;
  }
  for(const p of people){
    const start=point(p.path,0),c=compartment(start);
    p.startPoint=start;
    stand(start);
    // Start the forward lower accommodation early, while the hand
    // closures still allow a route past the forward bulkheads.
    if(start.d==='F'&&(start.x>195||p.room.startsWith('f-third-no3-room-')))p.depart=Math.min(p.depart,120+random(p.id)*825);
    // A warning travels ahead of the water. The forward G berths
    // share narrow stair approaches. Spread response across the bay
    // instead of sending every cabin at once at the first wet frame.
    if(start.d==='G'&&start.x>155)p.depart=Math.min(p.depart,55+random(p.ticket*71)*385+random(p.id)*10);
    if(c)p.depart=Math.min(p.depart,Math.max(3,run.birth[c.i]-random(p.ticket*29)*210)+random(p.id)*12);
  }
  // Time the approach before the first tread. Include all earlier
  // reservations at shared landings, since a nearer party can arrive
  // before one that set out earlier. Never wait half way up a flight.
  function stagger(p){
    const {path,speed}=p;
    const pins=[];
    let time=0;
    for(let k=4;k<path.length&&k!==4*p.pause;k+=4){
      const dx=path[k]-path[k-4],dy=path[k+1]-path[k-3],dz=path[k+2]-path[k-2];
      const len=Math.hypot(dx,dy,dz),stair=Math.abs(dz)>len*.18;
      time+=len/(1000*speed*(stair?.64:1));
      if(!stair)continue;
      const key=Math.round(path[k]/500)*16384+Math.round(path[k+1]/500)*128+Math.round(path[k+2]/500);
      let times=traffic.get(key);
      if(!times)traffic.set(key,times=[]);
      pins.push({times,time});
    }
    let start=p.depart;
    for(let n=0;n<30;n++){
      const prior=start;
      for(const pin of pins){
        for(const at of pin.times)if(Math.abs(start+pin.time-at)<1.32)start=at+1.33-pin.time;
      }
      if(prior===start)break;
    }
    for(const pin of pins)pin.times.push(start+pin.time);
    p.depart=start;
  }
  for(const p of people.slice().sort((a,b)=>a.depart-b.depart)){
    stagger(p);
    const {path,speed,scale}=p;
    const at=new Float32Array(path.length/4),travel=new Float32Array(at.length);
    p.travel=travel;
    let prev=point(path,0),t=p.depart,i=1,cell=compartment(prev);
    at[0]=t;
    for(;i<at.length;i++){
      const q=point(path,i*4),dz=Math.abs(q.z-prev.z);
      if(i===p.pause){
        // Stagger a second movement aft as the local boats leave.
        // Earlier water at the assembly point cuts the wait short.
        const alarm=cell?run.birth[cell.i]+random(p.id)*12:Infinity;
        const afterBoats=6950+random(p.ticket*41)*2100+random(p.id)*18;
        t=Math.max(t+1,Math.min(alarm,afterBoats));
        at[i]=t;travel[i]=travel[i-1];
        continue;
      }
      const metres=Math.hypot(q.x-prev.x,q.y-prev.y,dz);
      const stair=dz>metres*.2;
      const next=compartment(q);
      t+=metres/(speed*(stair?.64:1));
      if(doors[prev.d]?.some(g=>gateBlocks(g,t,prev,q))){p.blocked='door';break;}
      const h=depth(next,t);
      if(h>.58*scale){p.blocked='water';break;}
      t+=metres*h;
      travel[i]=travel[i-1]+metres;
      at[i]=t;cell=next;prev=q;
    }
    // If the route out of a machinery space depends on a shut
    // bulkhead, keep the watch in its own space. Do not send them
    // down the length of the boiler rooms towards a sealed door.
    if(p.blocked&&path[3]===0){
      const limit=3+random(p.id*31)*8,room=model.houses.tankTop.ids.get(p.room);
      let end=1;
      for(;end<i&&travel[end]<limit;end++){
        const q=point(path,end*4);
        if(!room||q.x<room.a||q.x>room.b||q.y<room.lo||q.y>room.hi)break;
      }
      i=end;
    }
    if(p.blocked){
      while(i>1){
        const q=point(path,4*(i-1));
        if(stand(q))break;
        i--;
      }
      prev=point(path,4*(i-1));cell=compartment(prev);
    }
    p.at=at.subarray(0,i);p.arrive=at[i-1];p.cell=cell;
    p.yaw=prev.d==='boat'||prev.d==='A'?Math.sign(prev.y)*1.57+1.05*Math.sin(p.id):p.id*2.4;
    p.endPoint=prev;
    p.pose={};
  }
  // Have neighbours face one another, with a preference for ticket
  // companions. Infants travel in arms, sharing the adult's route.
  for(const p of people){
    const a=p.endPoint;
    if(p.age!=null&&p.age<2){
      let best=Infinity,adult;
      for(const q of people){
        if(q.age<16||q.carried||q.boat!==p.boat||!q.passenger||q.blocked)continue;
        const score=(p.ticket===q.ticket?0:500)+(p.role===q.role?0:100)+
          Math.hypot(...[0,1,2].map(i=>(q.path[i]-p.path[i])/1000));
        if(score<best){adult=q;best=score;}
      }
      if(adult){
        adult.carried=p.id;p.carrier=adult.id;
        for(const k of ['path','at','travel','pause','depart','arrive','cell','blocked','endPoint'])p[k]=adult[k];
      }
    }else if(!p.station&&!p.blocked){
      let score=1.6;
      for(const q of people){
        const b=q.endPoint;
        if(q===p||q.station||q.blocked||a.d!==b.d||Math.abs(a.x-b.x)>2)continue;
        const d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*(p.ticket===q.ticket?.25:1);
        if(d<score&&(p.ticket===q.ticket||p.id%3!==1)){
          score=d;p.yaw=Math.atan2(b.y-a.y,b.x-a.x)+.22*Math.sin(p.id*5);
        }
      }
    }
  }
  const boats=new Map(),stations=new Map();
  for(const b of model.boats){
    const candidates=people.filter(p=>p.boat===b.id&&!p.blocked);
    if(!candidates.length)continue;
    const oars=candidates.filter(p=>p.oar);
    for(const p of candidates){
      if(oars.length>=2)break;
      if(p.oar||p.age<16)continue;
      p.oar=true;oars.push(p);
    }
    const seats=embarkation(b,candidates);
    for(const seat of seats){
      const p=seat.person;
      if(!p.blocked&&p.arrive<=seat.board)p.board=seat.board;
    }
    for(const seat of seats)if(seat.person.carrier){
      const carrier=people[seat.person.carrier-1];
      if(carrier&&Number.isFinite(carrier.board)){
        seat.board=seat.person.board=carrier.board;
        seat.delay=carrier.board-launchMinutes[b.id]*60+177;
      }
    }
    boats.set(b.id,seats.filter(s=>Number.isFinite(s.person.board)));
    for(const p of people.filter(p=>p.station===b.id&&!p.blocked&&p.arrive<launchMinutes[b.id]*60-450)){
      stations.set(b.id+'/'+p.end,p);
      p.duty=launchMinutes[b.id]*60;
    }
  }
  const planTurns=turnPlanner(nav,doors);
  // Reuse a private result per person. No advance step or random input
  // from the previous frame, including after a seek in either direction.
  function planned(p,t,q=p.pose){
    const {path,at}=p;
    if(t>=p.board){q.status='embarked';q.d=null;return q;}
    let i=0,hi=at.length-1;
    const moving=t>=at[0]&&t<at[hi],done=t>=at[hi];
    if(done)i=hi;
    else if(moving)while(i+1<hi){
      const mid=(i+hi)>>1;
      if(at[mid]<=t)i=mid;else hi=mid;
    }
    const k=i*4;
    q.waypoint=i;
    q.d=levels[path[k+3]]??'lookout';
    q.x=path[k]/1000;q.y=path[k+1]/1000;q.z=path[k+2]/1000;
    q.yaw=done?p.yaw:p.id*2.4;q.walk=0;
    if(!moving&&!done&&!p.room&&p.role==='deck'&&q.d==='boat')
      q.yaw=Math.sign(q.y)*(.86+.33*Math.sin(p.id))*(1-ramp((t+40)/4)*ramp((40-t)/22));
    if(!moving&&!done&&p.room==='lookout')
      q.yaw=-1.25*ramp((t+14)/21)*ramp((55-t)/29);
    if(!moving&&!done&&(p.room==='navigation-bridge'||p.room==='boat-wheelhouse'))
      q.yaw=.42*Math.sin(p.id*4.1);
    q.vx=q.vy=0;q.climbing=false;q.onStair=false;q.metres=p.travel[i];
    q.status=done?p.blocked?'blocked':'waiting':p.passenger?'quarters':'crew';
    if(moving&&i+1===p.pause){
      q.status='waiting';q.yaw=p.yaw;
    }else if(moving){
      const u=(t-at[i])/(at[i+1]-at[i]);
      const dx=path[k+4]-path[k],dy=path[k+5]-path[k+1],dz=path[k+6]-path[k+2];
      q.x+=u*dx/1000;q.y+=u*dy/1000;q.z+=u*dz/1000;
      // Turn within a step of the corner. Looking several waypoints
      // ahead can leave the shoulders diagonally across a narrow door.
      const run=Math.hypot(dx,dy),forward=Math.atan2(dy,dx);
      const bend=(j,distance)=>{
        if(distance>=350||j<0||j+5>=4*at.length)return 0;
        const angle=Math.atan2(path[j+5]-path[j+1],path[j+4]-path[j])-forward;
        return Math.atan2(Math.sin(angle),Math.cos(angle))*.5*(1-distance/350)**2;
      };
      q.yaw=forward+bend(k-4,u*run)+bend(k+4,(1-u)*run);
      q.metres+=u*(p.travel[i+1]-p.travel[i]);
      const dt=Math.max(.001,at[i+1]-at[i]);
      q.vx=dx/1000/dt;q.vy=dy/1000/dt;
      q.climbing=Math.abs(dz)>.18*Math.hypot(dx,dy);
      q.onStair=q.climbing&&treadStep(path,i);
      if(q.onStair){
        q.segment=i;q.u=u;
        const left=treadStep(path,i-1)?k-4:k;
        const right=treadStep(path,i+1)?k+8:k+4;
        const a=Math.atan2(path[k+5]-path[left+1],path[k+4]-path[left]);
        const b=Math.atan2(path[right+1]-path[k+1],path[right]-path[k]);
        q.yaw=a+u*Math.atan2(Math.sin(b-a),Math.cos(b-a));
      }
      const speed=Math.hypot(dx,dy,dz)/1000/dt;
      const turns=(p.bends??=planTurns(p))[i];
      if(turns&&speed>0)steerTurn(q,turns,q.metres,speed);
      q.walk=Math.min(1,turns?Math.hypot(q.vx,q.vy):speed);
      q.status='walking';
    }else if(done&&depth(p.cell,t)>1.6*p.scale)q.status='unresolved';
    // Pivot during the pause rather than snapping to the next bearing
    // on the first moving frame. Both ends are functions of replay time.
    if(!moving||i+1===p.pause){
      const direction=j=>Math.atan2(path[j+5]-path[j+1],path[j+4]-path[j]);
      if(i>0&&t-at[i]<.83)q.yaw=turnToward(direction(k-4),q.yaw,(t-at[i])/.83);
      const next=done?null:moving?p.pause:0;
      if(next!=null&&next+1<at.length&&at[next]-t<.94)
        q.yaw=turnToward(q.yaw,direction(next*4),1-(at[next]-t)/.94);
    }
    if(p.carrier&&q.status!=='unresolved')q.status='carried';
    if(t>p.duty-450&&t<p.duty+85)q.status='handling';
    return q;
  }
  const sample=pedestrianFlow(people,planned,nav,(a,b,t)=>doors[a.d]?.some(g=>gateBlocks(g,t,a,b)));
  function census(t){
    const counts={},decks={};
    for(const p of people){
      const {status,d}=planned(p,t);
      counts[status]=(counts[status]??0)+1;
      if(d)decks[d]=(decks[d]??0)+1;
    }
    return {counts,decks};
  }
  const walkers=[];
  const lastArrival=people.reduce((end,p)=>Math.max(end,p.arrive),0);
  function nearby(t,d,eye){
    walkers.length=0;
    if(t>=lastArrival)return walkers;
    for(const p of people){
      if(t<p.depart||t>=p.arrive||p.carrier)continue;
      const q=sample(p,t);
      if(q.walk&&q.d===d&&Math.abs(q.x-eye.x)<28&&Math.abs(q.y+eye.z)<28)walkers.push(q);
    }
    return walkers;
  }
  const outcomes={lost:0,launch:0,raft:0,pickup:0,estimated:0,missed:0};
  for(const p of people){
    outcomes[p.rescue]++;
    if(p.evidence.startsWith('estimated'))outcomes.estimated++;
    if(p.rescue==='launch'&&!Number.isFinite(p.board))outcomes.missed++;
  }
  function depthAt(p,q,t){
    return depth(t>=p.arrive?p.cell:map.locate(q.d,q.x,q.y)?.cell,t);
  }
  return {people,boats,stations,sample,planned,census,nearby,outcomes,depthAt};
}
