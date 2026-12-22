import * as T from 'three';
import clip from './dispatch.json' with {type:'json'};
import {ramp} from '../ship/services.js';
import {guideStation} from './boarding.js';
import {launchMinutes} from '../ship/evacuation.js';

const {clamp,lerp}=T.MathUtils;
const windowAt=(t,a,b,c,d)=>ramp((t-a)/(b-a))*ramp((d-t)/(d-c));
const turn=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;
const v=(...a)=>new T.Vector3(...a);
const up=v(0,0,1);
const cross=(a,b)=>v().crossVectors(a,b).normalize();
const basis=(x,y,z)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));

// One deckhand runs each outer boarding bay. Select the next actual arrival
// after the previous invitation has finished. Others pass on the same wave.
// Intervals are absolute so jumping into a gesture never needs a warm-up.
export function dispatchPlan(p,end,seats,crossings){
  const arrivals=[];
  for(const {person} of seats){
    const path=crossings.get(person);
    if(path?.landingStep?.end===end)arrivals.push({person,path,board:person.board});
  }
  arrivals.sort((a,b)=>a.board-b.board||a.person.id-b.person.id);
  if(!arrivals.length)return;
  const cues=[],release=launchMinutes[p.id]*60;
  const {x,y}=guideStation(p,end);
  for(const [i,arrival] of arrivals.entries()){
    const {board,person,path}=arrival;
    const gap=arrivals[i+1]?.board-board;
    const careful=person.scale<.87||person.carried||person.age>60;
    const duration=careful?7.45:gap<4?6.48:7;
    const start=board-duration*.78,finish=start+duration;
    if(start<(cues.at(-1)?.finish??-Infinity)||finish>release-101)continue;
    const wait=clamp((board-path.enter-3.7)*.4,0,1)*(careful?.53:gap<4?.21:.37);
    const cue={...arrival,x,y,start,finish,duration,wait};
    cues.push(cue);
    path.cue=cue;
  }
  if(!cues.length)return;
  // A late passenger for a centre seat can still cross the route back
  // to the winch. Wait for the whole boat to clear the deck.
  const last=Math.max(...seats.map(s=>s.person.board));
  return {x,y,side:p.side,end,cues,depart:cues[0].start-6,
    returnAt:Math.min(release-101,Math.max(last+.7,cues.at(-1).finish+.38))};
}

export function signalTime(cue,t){
  return clamp((t-cue.start)*7/cue.duration,0,7);
}

// Ease the last few approach steps under the raised palm. Make up the
// fraction of a second before the two-foot plant. Never retime the crossing.
export function passengerAt(path,t){
  const cue=path.cue;
  if(!cue||t<=cue.start||t>=cue.board-1.13)return path.pose(t);
  const from=Math.max(cue.start,path.enter),u=(t-from)/(cue.board-1.13-from);
  const q=path.pose(t-cue.wait*windowAt(u,0,.36,.43,1));
  const glance=windowAt(u,0,.17,.58,.89);
  q.look=lerp(q.look,clamp(turn(q.yaw,Math.atan2(cue.y-q.y,cue.x-q.x),1)-q.yaw,-.78,.78),glance);
  q.watch=lerp(q.watch,clamp((cue.person.scale-1)*.71,-.29,.07),glance);
  return q;
}

export function guideAt(plan,t,wx,wy){
  if(!plan||t<=plan.depart||t>=plan.returnAt+4.5)return;
  const {side,end,x,y}=plan,mirror=end*side;
  const elapsed=Math.min(t-plan.depart,plan.returnAt+4.5-t);
  const u=clamp((elapsed-.52)/3.38,0,1);
  // Clear the inboard end of the davit bed before turning outboard.
  const dx=x-wx,dy=y-wy;
  const across=ramp(u/.81),out=ramp((u-.21)/.79);
  const cue=plan.cues.find(c=>t>=c.start&&t<c.finish);
  const a=cue?signalTime(cue,t):0;
  const check=windowAt(a,1.15,1.86,2.13,2.75)+windowAt(a,4.05,4.78,5.41,6.05);
  const point=windowAt(a,4.25,4.9,5.91,6.49);
  const pivot=.46*windowAt(a,1.02,1.85,2.22,2.94)+windowAt(a,3.39,4.68,6,7);
  const facing=(end<0?0:Math.PI)+mirror*(.69-.56*pivot);
  const travel=Math.atan2(dy*ramp((u-.21)/.54),dx*ramp((.82-u)/.52));
  const course=travel+(t>plan.returnAt?Math.PI:0);
  const yaw=turn(turn(side*Math.PI/2,course,ramp((elapsed-.24)/.75)),facing,ramp((elapsed-3.45)/.9));
  const walk=ramp(u/.16)*ramp((1-u)/.16);
  const metres=Math.hypot(dx*across,dy*out);
  return {x:wx+dx*across,y:wy+dy*out,mirror,yaw,cue,a,check,point,walk,
    stride:Math.PI*metres/.52,blend:ramp(elapsed/.53)};
}

function sample(rows,f,unit){
  const i=Math.min(rows.length-1,Math.floor(f)),b=rows[i+1]??rows[i];
  return rows[i].map((n,j)=>lerp(n,b[j],f-i)*unit);
}

// Pose in the deckhand's frame. Mirror the vectors, never an instance
// matrix (a negative determinant reverses winding in the shared draw).
export function direction(g,t){
  const {a,mirror:m,cue,check,point}=g;
  const r=sample(clip.body,a*30,.001);
  const at=i=>v(r[i],m*r[i+1],r[i+2]);
  const z=at(3).normalize(),left=cross(z,at(0));
  const chest=new T.Quaternion().slerp(basis(cross(left,z),left,z),.77);
  let yaw=.18*m,pitch=.045,ledge;
  if(cue){
    const local=q=>v(q.x-g.x,q.y-g.y,q.z-g.z).applyAxisAngle(up,-g.yaw);
    ledge=local(cue.path.landingStep);
    const q=passengerAt(cue.path,Math.max(cue.path.enter,t));
    const face=local(q);
    face.z+=(q.stride.hip+.68)*cue.person.scale;
    face.lerp(ledge,check);
    const attention=windowAt(a,0,.57,6.12,7);
    yaw=lerp(yaw,clamp(Math.atan2(face.y,face.x),-1.04,1.04),attention);
    pitch=lerp(pitch,clamp(Math.atan2(1.64-face.z,Math.hypot(face.x,face.y)),-.17,.6),attention);
  }
  // Humanoit micro-glances, lid and cheek timing sampled with the gesture.
  return {at,chest,ledge,yaw:yaw+m*r[19]*.12,pitch:pitch-r[20]*.07,
    blink:r[18],strain:r[21]*.55,mouth:windowAt(a,2.55,2.82,3.19,3.48)*.27+point*.17};
}

// Handcraft joints in wrist space. Keep the forearm roll through the
// raised palm, turn palm-up for the beckon, then align with the ledge.
export function signalHand(put,link,deck,g,pose,elbow,wrist,weight){
  const {a,mirror:m,point}=g,f=a*30;
  const fw=wrist.clone().sub(elbow).normalize();
  if(point)fw.lerp(pose.ledge.clone().sub(wrist).normalize(),point).normalize();
  fw.y*=m;
  const stop=windowAt(f,12,26,66,80),curl=windowAt(f,77,88,121,134);
  const dorsal=cross(fw,v(1,-.3,.8).lerp(up,point));
  const q=basis(fw,cross(dorsal,fw),dorsal);
  if(stop){
    const u=v(.15,.02,1).normalize(),n=cross(u,v(0,1,0)),x=v(1,0,0);
    const low=basis(v(0,0,-1),x,v(0,-1,0)),mid=basis(x,up,v(0,-1,0));
    const target=stop<.5?low.slerp(mid,stop*2):mid.slerp(basis(u,cross(n,u),n),stop*2-1);
    q.slerp(target,ramp(stop/.32));
  }
  if(curl){
    const n=cross(fw,v(0,-1,0));
    q.slerp(basis(fw,cross(n,fw),n),curl);
  }
  const x=v(1,0,0).applyQuaternion(q),y=v(0,1,0).applyQuaternion(q);
  x.y*=m;y.y*=m;
  const base=new T.Matrix4().makeBasis(x,y,cross(x,y)).setPosition(wrist).premultiply(deck);
  put('palm',0,base,weight);
  const hand=sample(clip.hand,a*10,.0001);
  const joint=i=>v(hand[i],hand[i+1],hand[i+2]*m);
  for(let i=0;i<5;i++){
    let prev=joint(i*12);
    for(let j=1;j<=3;j++){
      const next=joint(i*12+j*3),radius=(i===4?1.19:i===3?.85:1)*(1.12-.073*j);
      put('digit',0,link(base,prev,next,.03).scale(v(radius,radius,1)),weight);
      prev=next;
    }
  }
}
