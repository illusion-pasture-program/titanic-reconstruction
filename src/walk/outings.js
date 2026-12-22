import {height} from './structure.js';
import {ramp} from '../ship/services.js';
import * as T from 'three';

const pi=Math.PI,half=pi/2;
const mod=(t,n)=>t-n*Math.floor(t/n);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const between=(t,a,b,e=.85)=>ramp((t-a)/e)*ramp((b-t)/e);

// Solve the same meeting point in ship space for both people, after
// avoidance. At the end of the promenade let go before pivoting, then
// take the other hand on the return leg. Age affects both scale and reach.
export function accompany(p,q,peer,t,detail,act){
  if(!peer?.mutual||q.companion!==peer.p||peer.q.companion!==p||!detail)return;
  if(q.escort&&q.escort===peer.q.escort)return armInArm(p,q,peer,detail,act);
  const child=p.traits.child;
  if(child===peer.p.traits.child||p.ticket!==peer.p.ticket||!p.ticket)return;
  const [a,b,A,B]=child?[peer.q,q,peer.p,p]:[q,peer.q,p,peer.p];
  if(a.atRail||b.atRail||a.d!==b.d)return;
  const dx=b.x-a.x,dy=b.y-a.y;
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  const along=c*dx+s*dy,across=c*dy-s*dx;
  const side=Math.sign(across)*(child?-1:1);
  const u=mod(t+A.id*.71,15.2);
  const talk=between(u,2,3.45,.48),reply=between(u,3.4,4.6,.53);
  const see=between(u,child?1.5:2.8,child?3.9:4.55,.61)*detail;
  act.yaw*=1-detail*.85;
  act.yaw+=(side*(child?.81:.54)-act.yaw)*see;
  act.pitch+=((child?-.41:.38)-act.pitch)*see;
  act.mouth+=(child?talk:reply)*(.23+.12*Math.sin(16*u))*detail;
  act.smile=see*.73;
  const align=ramp((Math.cos(a.yaw-b.yaw)-.67)/.27);
  const walk=ramp(Math.min(a.walk,b.walk)/.78);
  const close=ramp((.58-Math.abs(along))/.24)*ramp((Math.abs(across)-.36)/.18);
  const w=align*walk*detail*close*(1-Math.max(a.yielding?.weight??0,b.yielding?.weight??0));
  if(!w)return;
  const h=A.scale,k=B.scale;
  const ratio=.56+.14*(h-k);
  const swing=.024+.028*Math.sin(t*3.3+A.id);
  const x=a.x+dx*ratio+c*swing,y=a.y+dy*ratio+s*swing;
  const z=a.z+.815*h+Math.max(0,Math.abs(across)-.63)*.52+.012*Math.cos(t*3.3+A.id);
  // Reach ends at the wrist. Measuring to the knuckles would make a
  // reachable grip fade in and out with the adult's arm swing.
  function wrist(q,m,side,child){
    const cx=Math.cos(q.yaw),sy=Math.sin(q.yaw);
    const fore=(cx*(x-q.x)+sy*(y-q.y))/m;
    const lateral=(cx*(y-q.y)-sy*(x-q.x))/m;
    const high=(z-q.z)/m;
    // The adult cups the small palm from above. The child's wrist trails
    // the grasp and reaches forward. Solve for the centre of the curled
    // fingers, which isn't on the wrist axis of either participant.
    const axis=child?new T.Vector3(.4,.55*side,.74):new T.Vector3(-.17,.54*side,-.82);
    axis.normalize();
    const back=new T.Vector3().crossVectors(axis,new T.Vector3(-side,0,0)).normalize();
    const width=new T.Vector3().crossVectors(back,axis);
    const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(axis,width,back));
    const offset=new T.Vector3(child?.096:.089,0,child?-.013:-.026).applyQuaternion(rot);
    return {x:fore-offset.x,y:lateral-offset.y,z:high-offset.z,
      fx:offset.x/.103,fy:offset.y/.103,fz:offset.z/.103,grasp:{kind:'Line',close:child?.58:1,q:rot}};
  }
  const adultHand=wrist(a,h,Math.sign(across),false);
  const childHand=wrist(b,k,-Math.sign(across),true);
  const span=(hand,s)=>Math.hypot(hand.x,hand.y-s*.177,hand.z-1.315);
  const reach=Math.max(span(adultHand,Math.sign(across)),span(childHand,-Math.sign(across)));
  const weight=w*ramp((.615-reach)/.068);
  act.link=child?childHand:adultHand;
  act.link.side=side;
  act.link.weight=weight;
  act.amount*=1-weight;
  if(act.reach?.side===side)act.reach.weight*=1-weight;
}

// The two actors share one support frame, measured along the distal
// forearm of the person offering an arm. Both hands are solved *after*
// pedestrian avoidance. Lower the guest's hand first on separation.
function armInArm(p,q,peer,detail,act){
  const host=q.escort,offer=host===p;
  const [a,b,guest]=offer?[q,peer.q,peer.p]:[peer.q,q,p];
  if(a.d!==b.d||a.atRail||b.atRail)return;
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw),dx=b.x-a.x,dy=b.y-a.y;
  const gap=dy*c-dx*s,along=dx*c+dy*s,sign=Math.sign(gap);
  const walk=Math.min(a.walk,b.walk);
  const together=detail*ramp((Math.cos(a.yaw-b.yaw)-.88)/.105)*
    ramp((Math.abs(gap)-.42)/.145)*ramp((1.02-Math.abs(gap))/.154)*
    ramp((.37-Math.abs(along-.12))/.21)*
    (1-Math.max(a.yielding?.weight??0,b.yielding?.weight??0));
  if(!together)return;
  const h=host.scale,g=guest.scale;
  const lift=.012*Math.cos(a.metres*Math.PI/(.27*h));
  // Shorter partners open the elbow a little wider. Keep the wrist
  // above the other coat sleeve as the shoulders rise and fall.
  const spread=.048*ramp((Math.abs(gap)/Math.min(h,g)-.87)/.07);
  const x=.105*h-along,y=(.367+spread)*h*sign-gap;
  const angle=a.yaw-b.yaw,co=Math.cos(angle),si=Math.sin(angle);
  const fore=(x*co-y*si)/g,lateral=(x*si+y*co)/g;
  const z=(a.z-b.z+(1.182+lift)*h)/g;
  const reach=Math.hypot(fore,lateral+sign*.17,z-1.32);
  const weight=together*ramp((.483-reach)/.104)*ramp((walk-(offer?.04:.22))/.61);
  if(!weight)return;
  const side=offer?sign:-sign;
  act.link=offer?{side,weight,offer:true,x:.255,y:(.293+spread)*sign,z:1.068+lift,fx:.93,fy:-.21*sign,fz:.09}:
    {side,weight,rest:true,x:fore,y:lateral,z,fx:.65*co+.75*sign*si,fy:.65*si-.75*sign*co,fz:-.12};
  act.amount*=1-weight;
  if(act.reach?.side===side)act.reach.weight*=1-weight;
}

// Build the two lanes around the same bend. At the corner the companion
// on the inside takes shorter steps and reaches the straight at the same
// time as their partner. Distance along each lane still drives its own feet.
function curve(d,cx,outer,side,dir,radius,r,length){
  const arc=radius*half;
  const pose=(distance,q)=>{
    const angle=Math.min(half,distance/radius);
    const c=Math.cos(angle),s=Math.sin(angle);
    q.x=cx+dir*(Math.max(0,distance-arc)-r*c);
    q.y=side*(outer-r*s);
    q.yaw=Math.atan2(-side*c,dir*s);
    q.metres=angle*r+Math.max(0,distance-arc);
    q.d=d;
  };
  const n=Math.ceil(length/.08),z=new Float32Array(n+1);
  return {pose,r,length:length+(r-radius)*half,z,n};
}

function supported(track,nav,length){
  const q={};
  let prev;
  for(let k=0;k<=track.n;k++){
    track.pose(k*length/track.n,q);
    const hit=prev?nav.next(prev,q.x,q.y):nav.at(q.x,q.y,q.d);
    if(!hit||hit.d!==q.d||hit.kind==='step'||!prev&&nav.reason(hit)||
      prev&&Math.abs(prev.z-hit.z)>.045)return false;
    track.z[k]=hit.z;
    prev=hit;
  }
  return true;
}

// A short outing between a view over the side and a turn along the
// promenade. Try both ways and shorten the walk before splitting a party.
export function planOuting(model,nav,party,random){
  const {person,place}=party[0],{x,y,d}=place,side=Math.sign(y);
  const paired=party.length===2;
  const halfGap=paired?(party[1].place.x-x)*.5:0;
  const centre=x+halfGap;
  const weather=model.weather[d];
  const close=d==='boat'||d==='A';
  const outer=close?weather.inner-.202:Math.abs(y);
  const radius=paired?1.64:1.26;
  const speed=party.some(p=>p.person.traits.child)?.83:.86+.1*random(person.id*43);
  const first=random(person.id*35)<.5?1:-1;
  for(const distance of [9+random(person.id)*4,6.8,4.6]){
    for(const dir of [first,-first]){
      const cx=centre+dir*radius;
      const tracks=party.map(p=>curve(d,cx,outer,side,dir,radius,
        radius-dir*(p.place.x-centre),distance));
      if(!tracks.every(track=>supported(track,nav,distance)))continue;
      const pause=3.5+random(43*person.id)*3;
      const stay=18+random(97*person.id)*20;
      const ease=.82,run=distance/speed+ease,period=stay+2*run+pause;
      const start=random(59*person.id)*period;
      for(const [i,slot] of party.entries()){
        const other=paired?party[1-i].person:null;
        const across=side*(i===0?-1:1);
        const cap=close?{
          y:side*weather.outer,
          z:d==='A'?height(model,d,slot.place.x)+model.weather.windows[0].sill+.03:
            height(model,d,slot.place.x,side*weather.inner)+1.076,
          open:d==='boat'||slot.place.x<model.weather.a
        }:null;
        const child=slot.person.traits.child;
        const speaker=child||!other||!other.traits.child&&i===person.id%2;
        slot.outing={track:tracks[i],radius,distance,speed,ease,run,stay,pause,period,start,
          other,side,dir,across,cap,speaker,child,delay:i*.21};
      }
      return true;
    }
  }
  return false;
}

export function sampleOuting(o,t,q){
  const {side,dir,across,run,stay,pause,period,start,track,speed,distance,radius,ease}=o;
  const elapsed=t+start-o.delay,cycle=Math.floor(elapsed/period),u=mod(elapsed,period);
  const inward=u>=stay+run+pause;
  const leg=inward?period-u:u-stay;
  const v=Math.max(0,Math.min(1,leg/ease,(run-leg)/ease));
  const travel=leg<=0?0:leg<ease?.5*speed*leg*leg/ease:
    leg<run-ease?speed*(leg-ease*.5):distance-.5*speed*Math.max(0,run-leg)**2/ease;
  track.pose(travel,q);
  const f=Math.min(track.n,travel/distance*track.n),k=Math.min(track.n-1,Math.floor(f));
  q.z=track.z[k]+(f-k)*(track.z[k+1]-track.z[k]);
  q.metres=cycle*track.length*2+(inward?2*track.length-q.metres:q.metres);
  const motion=v*speed*(travel<radius*half?track.r/radius:1);
  q.vx=Math.cos(q.yaw)*motion*(inward?-1:1);
  q.vy=Math.sin(q.yaw)*motion*(inward?-1:1);
  q.walk=Math.min(1,motion);
  q.status=motion?'walking':'rail';
  q.activity='promenade';
  q.outing=o;
  q.atRail=0;q.storyTime=u;
  if(u<stay){
    const leaving=ramp((u-stay+1.9)/1.85);
    q.yaw=side*half+across*pi*leaving;
    q.atRail=between(u,.35,stay-2,1.1);
    q.activity='rail';
  }else if(inward)q.yaw+=pi;
  else if(leg>=run){
    const look=o.other?-across*dir*half:side*half;
    const turn=wrap(look-q.yaw);
    q.yaw+=turn*ramp((leg-run)/1.18)+wrap(q.yaw+pi-look)*ramp((leg-run-pause+1.2)/1.2);
  }
  return q;
}

// Both partners see the same thing over the water. The listener turns
// from the speaker to the indicated bearing a little later and nods.
// Keep hands down at the closed windows and use the actual cap height
// in the open bays. Targets below are in normalised passenger metres.
export function railMoment(p,q,act,detail){
  const o=q.outing;
  if(!o||!q.atRail)return;
  const {cap,other,speaker,across,child}=o;
  const t=q.storyTime+o.delay;
  const w=q.atRail*detail*(1-(q.yielding?.weight??0));
  if(!w)return;
  const dir=speaker?-across:across;
  const ask=between(t,3.7,6.75);
  const watch=between(t,speaker?5.2:6.4,12.3,1.3);
  const answer=between(t,11.6,14.8);
  const peer=other?across:0;
  const acknowledge=other&&!speaker?between(t,9.6,11.35,.48):0;
  const show=speaker&&other&&cap?.open!==false?between(t,5.3,8.8,1.08):0;
  const glance=peer*(ask+answer)*.92+dir*.51*watch;
  const up=child?-.29:other?.traits.child?.29:0;
  const lookDown=.35*between(t,1,4.1)+.22*between(t,15,o.stay-2);
  const nod=.11*acknowledge*Math.sin(7.4*t);
  const talk=other?(speaker?ask:answer):0;
  const gap=cap?Math.abs(cap.y-q.y)/p.scale:Infinity;
  const support=cap?.open&&!child?w*ramp((.866-gap)/.062):0;
  const bend=support*(.77+.22*Math.cos(t*.49))*(1-.55*show);
  act.yaw+=(glance+.075*Math.sin(t*.73)-act.yaw)*w;
  act.pitch+=(lookDown+up*(ask+answer)+nod-.08*watch-act.pitch)*w;
  act.mouth+=(talk*(.26+.17*Math.sin(16*t))-act.mouth)*w;
  act.smile=answer*w*.61;
  act.turn+=(.21*glance-act.turn)*w;
  act.lean+=.38*bend;
  act.amount*=1-w;
  act.rail={shift:.174*support,support,dir,show:show*w,gap,
    high:cap?(cap.z-q.z)/p.scale:0,phase:t};
}
