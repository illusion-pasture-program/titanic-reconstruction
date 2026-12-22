// Kimodo SOMA promenade, indexed by distance so a replay seek needs no spring history.
import clip from './promenade.json' with {type:'json'};
import {Euler,Quaternion} from 'three';

const frames=clip.frames,n=frames.length;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function value(phase,col){
  const f=(phase-Math.floor(phase))*n,i=Math.floor(f)%n;
  const a=frames[i][col],b=frames[(i+1)%n][col];
  return (a+(b-a)*(f-Math.floor(f)))*.0001;
}

// Extracted ankle height and toe direction are measured on barefoot SOMA.
// Roll a shod foot about its contact point. Both feet bear weight during
// heel strike. During full support local x cancels the ship-space travel.
export function deckFoot(phase,side,walk){
  const t=phase+(side<0?.5:0);
  const u=t-Math.floor(t);
  const off=smooth((u-.20)/.13)*(1-smooth((u-.67)/.09));
  const support=1.08*(u>.5?1-u:-u);
  const x=support+(value(u,0)-support)*off;
  const pitch=Math.min(.85,Math.max(-.205,value(u,2)*.76))
    *smooth((u-.105)/.105)*(1-smooth((u-.77)/.10));
  const roll=Math.sin(pitch)*(pitch>0?.162:-.067)-.069*(1-Math.cos(pitch));
  const lift=Math.max(roll,value(u,1)*off*.85);
  return [x*walk+.044*side*(1-walk),(.105-.034*walk)*side,walk*lift,walk*pitch];
}

export function gait(phase,amount){
  const shift=value(phase,4)*amount;
  const rise=value(phase,3)*amount;
  const chest=-Math.atan2(value(phase,7),.37)*amount;
  const roll=Math.atan2(value(phase,6),.20)*amount;
  // The constrained root has very little yaw. Turn into the leading leg,
  // opposite the shoulders, without changing the navigation heading.
  const yaw=-chest*1.45-Math.atan2(value(phase,5),.20)*amount;
  const pelvis=new Quaternion().setFromEuler(new Euler(roll,0,yaw,'ZYX'));
  return {phase,amount,shift,rise,chest,pelvis};
}

// The lab elbow and wrist are relative to the same shoulder. Retarget their
// directions with the game's two segment lengths before solving contacts.
export function swingArm(stride,s,shoulder,hand,elbow,weight=1){
  const phase=stride.phase+(s<0?.5:0),w=stride.amount*weight;
  if(!w)return;
  const x=value(phase,8),y=value(phase,9)*s,z=value(phase,10);
  const dx=value(phase,11)-x,dy=value(phase,12)*s-y,dz=value(phase,13)-z;
  const a=.331/Math.hypot(x,y,z),b=.303/Math.hypot(dx,dy,dz);
  const ex=shoulder.x+x*a,ey=shoulder.y+y*a,ez=shoulder.z+z*a;
  if(elbow){
    elbow.x+=(ex-elbow.x)*w;elbow.y+=(ey-elbow.y)*w;elbow.z+=(ez-elbow.z)*w;
  }
  hand.x+=(ex+dx*b-hand.x)*w;
  hand.y+=(ey+dy*b-hand.y)*w;
  hand.z+=(ez+dz*b-hand.z)*w;
}
