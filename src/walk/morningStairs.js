import {levels} from '../ship/envelope.js';
import {flights} from './flights.js';
import {treadStep} from './footsteps.js';

const lerp=(x,y,t)=>x+(y-x)*t;
const between=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// Cut across the actual nosing polygon. At the foot of the main stair
// the first several steps curve out from the centre towards each newel.
function centre(polygon,lateral,axis){
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length];
    if((a[1-axis]>lateral)===(b[1-axis]>lateral))continue;
    const u=(lateral-a[1-axis])/(b[1-axis]-a[1-axis]);
    const x=lerp(a[axis],b[axis],u);
    lo=Math.min(lo,x);hi=Math.max(hi,x);
  }
  const x=(lo+hi)/2;
  return axis?[lateral,x]:[x,lateral];
}

function flight(c,f,lateral,axis=0){
  const a=f.start[axis],b=f.finish[axis],dir=Math.sign(b-a);
  const z=f===c.flights[0]?c.bottom:c.z;
  const points=f.treads.map(t=>[...centre(t.polygon,lateral,axis),t.z]);
  const step=axis?[lateral,a-dir*.125,z]:[a-dir*.125,lateral,z];
  const finish=axis?[lateral,b+dir*.124,points.at(-1)[2]]:[b+dir*.124,lateral,points.at(-1)[2]];
  return [step,...points,finish];
}

// Round the corners between flights. No smoothing on the treads
// themselves, where a shoe must stay planted through the weight transfer.
function round(points,via,end){
  const chain=[points.at(-1),...via,end];
  for(let i=1;i<chain.length-1;i++){
    const a=chain[i-1],b=chain[i],c=chain[i+1];
    const l=length(a,b),r=length(b,c);
    if(l<.005||r<.005)continue;
    const reach=Math.min(.96,l*(i===1?.94:.48),r*(i===chain.length-2?.94:.48));
    const u=between(b,a,reach/l),v=between(b,c,reach/r);
    const n=Math.max(3,Math.ceil(reach*8));
    for(let j=0;j<=n;j++){
      const t=j/n;
      points.push(between(between(u,b,t),between(b,v,t),t));
    }
  }
}

function lane(c,side){
  const main=c.flights.length===3;
  const f=c.flights[0],g=c.flights[main&&side<0?2:1];
  if(!g)return flight(c,f,f.start[1]+side*.48);
  const dir=Math.sign(f.finish[0]-f.start[0]);
  const y=main?side*.79:f.start[1]+side*.48;
  const path=flight(c,f,y);
  if(main){
    const x=g.start[0]-.31;
    const next=flight(c,g,x,1);
    round(path,[[x,y]],next[0]);
    path.push(...next);
  }else{
    const x=f.finish[0]+dir*(.98-side*.43);
    const next=flight(c,g,g.start[1]-side*.48);
    round(path,[[x,y],[x,next[0][1]]],next[0]);
    path.push(...next);
  }
  return path;
}

function itinerary(runs,side){
  const points=[];
  for(const c of runs){
    const leg=lane(c,side);
    if(points.length){
      const [x,y]=points.at(-1),[a,b]=leg[0];
      const main=c.flights.length===3;
      const dir=Math.sign(c.flights[0].finish[0]-c.flights[0].start[0]);
      const turn=a-dir*(main?1.15:1.33-side*.43);
      const cross=side*(Math.abs(y)+1.04);
      round(points,main?[[x,cross],[turn,cross],[turn,b]]:[[turn,y],[turn,b]],leg[0]);
    }
    points.push(...leg);
  }
  return points;
}

export function circuit(runs,nav){
  const up=itinerary(runs,1),down=itinerary(runs,-1).reverse();
  const main=runs[0].flights.length===3;
  const f=runs[0].flights[0],dir=Math.sign(f.finish[0]-f.start[0]);
  const [x,y]=up.at(-1),[a,b]=down[0];
  const top=main?f.start[0]-(runs[0].name==='grand'?4.4:1.83):x-dir*1.7;
  const bottom=up[0][0]-dir*(runs[0].name==='forward-third'?.95:2.32);
  const points=up;
  const over=runs[0].flights.length===1?x+dir*(runs[0].name==='forward-third'?.94:2.1):top;
  round(points,main?[[x,y+1.24],[top,y+1.24],[top,b-1.24],[a,b-1.24]]:
    [[over,y],[over,b]],down[0]);
  points.push(...down);
  round(points,[[bottom,down.at(-1)[1]],[bottom,up[0][1]]],up[0]);
  points.push(up[0]);
  const path=[],at=[0],travel=[0];
  let last;
  for(const [x,y,z] of points){
    if(!Number.isFinite(x+y))return {error:'no tread'};
    const p=last?nav.next(last,x,y):nav.at(x,y,runs[0].from);
    if(!p||z!=null&&Math.abs(p.z-z)>.064||nav.reason(p))return {error:[x,y,z,last?.z,p?.z,last?.d,last?.kind]};
    if(last){
      const n=Math.ceil(Math.hypot(x-last.x,y-last.y)/.07);
      let prev=last;
      for(let j=1;j<n;j++){
        prev=nav.next(prev,lerp(last.x,x,j/n),lerp(last.y,y,j/n));
        if(!prev)return {error:['between',x,y,last.x,last.y,last.z,last.d]};
      }
      const d=Math.hypot(x-last.x,y-last.y,p.z-last.z);
      if(d<.003)continue;
      travel.push(travel.at(-1)+d);
    }
    path.push(Math.round(x*1000),Math.round(y*1000),Math.round(p.z*1000),levels.indexOf(p.d));
    last=p;
  }
  const headings=[];
  // Smooth the heading over a short distance on each side of a point.
  // This matters at the transition from short nosings to long landings.
  for(let i=0;i<travel.length;i++){
    let a=i,b=i;
    const reach=.38;
    while(a>0&&travel[i]-travel[a]<reach)a--;
    while(b+1<travel.length&&travel[b]-travel[i]<reach)b++;
    const diff=k=>{
      const back=a===i?path[4*i+k]:lerp(path[4*a+k],path[4*a+4+k],
        Math.max(0,(travel[i]-reach-travel[a])/(travel[a+1]-travel[a])));
      const front=b===i?path[4*i+k]:lerp(path[4*b+k],path[4*b-4+k],
        Math.max(0,(travel[b]-reach-travel[i])/(travel[b]-travel[b-1])));
      return front-back;
    };
    const dir=Math.atan2(diff(1),diff(0));
    const last=headings.at(-1)??dir;
    const turn=Math.atan2(Math.sin(dir-last),Math.cos(dir-last));
    headings.push(last+turn);
    if(i){
      // Sheer can exceed a riser over a long stretch of deck. Use
      // both run and rise to distinguish it from an actual step.
      const step=treadStep(path,i-1);
      const duration=step?(path[4*i+2]>path[4*i-2]?.53:.49):(travel[i]-travel[i-1])/.96;
      at.push(at.at(-1)+Math.max(duration,Math.abs(turn)/1.87));
    }
  }
  // Pause midway round the upper and lower landings, off the steps.
  const stops=[];
  if(main){
    for(const [x,wait] of [[top,4.4],[bottom,6.1]]){
      for(let i=0;i<at.length-1;i++){
        const k=i*4;
        if(Math.abs(path[k]/1000-x)>.01||path[k+1]*path[k+5]>0)continue;
        stops.push({when:(at[i]+at[i+1]+ease)*.5,wait});
        break;
      }
    }
  }
  const period=at.at(-1)+stops.reduce((sum,s)=>sum+s.wait+ease,0);
  // Share a pace and a head turn across each waypoint, including the
  // join at the foot of the first flight. A short nosing should not
  // produce a one-frame change of stride or a whip of the head.
  const rates=at.map((_,i)=>{
    const a=i||at.length-1,b=i===at.length-1?0:i;
    const rate=seq=>.5*((seq[a]-seq[a-1])/(at[a]-at[a-1])+
      (seq[b+1]-seq[b])/(at[b+1]-at[b]));
    return {pace:rate(travel),turn:rate(headings)};
  });
  return {path,travel,at,stops,headings,rates,d:runs[0].from,name:runs[0].name,period};
}

export function morningCircuits(model,nav){
  const all=flights(model);
  const journeys=[];
  for(const [name,from,to,role,n] of [
    ['grand','D','boat','1st',13],['aftGrand','C','A','1st',6],
    ['second','D','boat','2nd',10],['aftSecond','E','B','2nd',7]
  ]){
    const runs=all.filter(c=>c.name===name&&levels.indexOf(c.from)>=levels.indexOf(from)&&
      levels.indexOf(c.to)<=levels.indexOf(to)).sort((a,b)=>levels.indexOf(a.from)-levels.indexOf(b.from));
    if(!runs.length)continue;
    journeys.push({...circuit(runs,nav),role,n,name});
  }
  for(const c of all.filter(c=>c.from==='D'&&['forward-third','aft-third'].includes(c.name)))
    journeys.push({...circuit([c],nav),role:'3rd',n:3,name:c.name});
  return journeys;
}

// Retime the last stride into a stop, pause, then walk out at full speed.
// Both the feet and the shoulders use the retimed distance.
const ease=.73;
function clock(t,stops){
  let progress=t;
  for(const {when,wait} of stops){
    const u=progress-when;
    if(u<-ease)break;
    if(u<0)return [when-ease/2+u*u/(-2*ease),-u/ease];
    if(u<wait)return [when-ease/2,0];
    if(u<wait+ease)return [when-ease/2+(u-wait)**2/(2*ease),(u-wait)/ease];
    progress-=wait+ease;
  }
  return [progress,1];
}

export function sampleCircuit(slot,t,q){
  const {journey:r,start,climber}=slot,{period,stops,at,path,travel}=r;
  const elapsed=t+start,cycle=Math.floor(elapsed/period);
  const [now,weight]=clock(elapsed-period*cycle,stops);
  let i=0,end=at.length-1;
  while(end-i>1){
    const mid=(i+end)>>1;
    if(at[mid]>now)end=mid;
    else i=mid;
  }
  const k=i*4,dt=at[i+1]-at[i],u=(now-at[i])/dt;
  q.x=lerp(path[k],path[k+4],u)/1000;
  q.y=lerp(path[k+1],path[k+5],u)/1000;
  q.z=lerp(path[k+2],path[k+6],u)/1000;
  q.d=levels[path[k+(u<.5?3:7)]];
  q.vx=weight*(path[k+4]-path[k])/1000/dt;
  q.vy=weight*(path[k+5]-path[k+1])/1000/dt;
  q.yaw=lerp(r.headings[i],r.headings[i+1],u);
  q.segment=i;q.u=u;
  q.metres=cycle*travel.at(-1)+lerp(travel[i],travel[i+1],u);
  q.onStair=q.climbing=treadStep(path,i);
  q.climber=climber;
  const a=r.rates[i],b=r.rates[i+1];
  q.walk=Math.min(1,weight*lerp(a.pace,b.pace,u));
  q.activity='stairs';
  q.status=q.walk?'walking':'waiting';
  q.facing=weight*lerp(a.turn,b.turn,u);
  // Continue the final swing onto the landing, and pick up the leading
  // foot before the next flight. The loop itself starts on a first step.
  q.stepWeight=1;q.stepIndex=i;q.stepPhase=u;
  if(!q.onStair){
    q.stepWeight=0;
    const fade=.39;
    for(let j=i;j>0&&now-at[j]<fade;j--)if(treadStep(path,j-1)){
      q.stepIndex=j-1;
      q.stepPhase=1+Math.min(.499,(now-at[j])/(at[j]-at[j-1]));
      q.stepWeight=1-(now-at[j])/fade;
      break;
    }
    for(let j=i+1;j<at.length&&at[j]-now<fade;j++){
      const k=j===at.length-1?0:j;
      if(!treadStep(path,k))continue;
      q.stepIndex=k;
      q.stepPhase=-Math.min(.499,(at[j]-now)/(at[k+1]-at[k]));
      q.stepWeight=1-(at[j]-now)/fade;
      break;
    }
    q.stepWeight=q.stepWeight**2*(3-2*q.stepWeight);
  }
  return q;
}
