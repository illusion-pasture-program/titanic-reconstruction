import {deckFoot} from './promenade.js';
// Foot targets in the actor's local frame. World tread centres come
// from the navigation bake, including each wedge on a winding flight.
const ease=u=>u*u*(3-2*u);
const mix=(a,b,u)=>a+(b-a)*u;
const limit=x=>Math.min(1,Math.max(0,x));

export function treadStep(path,i){
  const k=4*i;
  if(k<0||k+7>=path.length)return false;
  const dz=Math.abs(path[k+6]-path[k+2]);
  const run=Math.hypot(path[k+4]-path[k],path[k+5]-path[k+1]);
  return dz>=75&&dz<=265&&run>=65&&run<=510;
}

export function stairFeet(p,q){
  const {path,scale}=p,{segment:i,u,yaw}=q;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  // Hold a foot for half a stride on either side of its tread centre.
  const at=u<.5?i:i+1,phase=u<.5?u+.5:u-.5;
  const sign=(at+p.id)%2?1:-1;
  function foot(j,side){
    const k=j*4;
    let x=path[k]/1000-q.x,y=path[k+1]/1000-q.y;
    const a=treadStep(path,j-1)?k-4:k,b=treadStep(path,j)?k+4:k;
    const theta=Math.atan2(path[b+1]-path[a+1],path[b]-path[a]);
    x-=Math.sin(theta)*side*.086*scale;
    y+=Math.cos(theta)*side*.086*scale;
    return [(x*c+y*s)/scale,(y*c-x*s)/scale,(path[k+2]/1000-q.z)/scale,theta-yaw];
  }
  const support=foot(at,sign);
  const from=foot(treadStep(path,at-1)?at-1:at,-sign);
  const to=foot(treadStep(path,at)?at+1:at,-sign);
  const up=to[2]>from[2];
  // Lift before advancing on the ascent, reach before lowering on
  // descent. Toes clear the riser while the supporting sole stays put.
  const advance=ease(limit((phase-(up?.21:.04))/.73));
  const lift=ease(limit((phase-(up?0:.41))/.59));
  const swing=[mix(from[0],to[0],advance),mix(from[1],to[1],advance),
    mix(from[2],to[2],lift)+.084*Math.sin(Math.PI*phase)];
  // Keep the planted shoe aligned with its own wedge even as the body
  // turns. Rotate the free foot by the shortest arc to its next tread.
  const delta=to[3]-from[3];
  const angle=from[3]+advance*Math.atan2(Math.sin(delta),Math.cos(delta));
  const hip=Math.min(.861,...[support,swing].map(([x,y,z])=>
    z+Math.sqrt(Math.max(.36,.912**2-x*x-(Math.abs(y)-.095)**2))));
  const planted=support.slice(0,3);
  return {left:sign>0?planted:swing,right:sign<0?planted:swing,hip,
    leftYaw:sign>0?support[3]:angle,rightYaw:sign<0?support[3]:angle,
    shift:.032*sign*Math.sin(Math.PI*phase),lean:up?.139:.052};
}

// Ease the feet, weight shift and pelvis together. Keep the support
// foot in world coordinates as the walker crosses the landing edge.
export function landingFeet(q,shift,hip,lean){
  const {climber:p,stepWeight:w,stepIndex:segment,stepPhase:u}=q;
  if(!w)return null;
  if(q.onStair)return stairFeet(p,q);
  const feet=stairFeet(p,{segment,u,x:q.x,y:q.y,z:q.z,yaw:q.yaw});
  for(const side of [1,-1]){
    const key=side>0?'left':'right',angle=key+'Yaw';
    const flat=levelFoot(q.metres,p.scale,side,q.walk);
    for(let k=0;k<3;k++)feet[key][k]=mix(flat[k],feet[key][k],w);
    feet[angle]=w*Math.atan2(Math.sin(feet[angle]),Math.cos(feet[angle]));
  }
  feet.hip=mix(hip,feet.hip,w);
  feet.shift=mix(shift,feet.shift,w);
  feet.lean=mix(lean,feet.lean,w);
  return feet;
}

// During stance the ankle travels back exactly as far as the hips
// travel forward. At toe-off bring it through in a smooth arc.
export function levelFoot(metres,scale,side,walk){
  return deckFoot(metres/(1.08*scale),side,walk);
}
