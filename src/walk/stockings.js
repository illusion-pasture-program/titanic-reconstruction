import {boatPoint,gunwaleDepth,gunwaleWidth} from './boats.js';
import {ramp} from '../ship/services.js';

// Measure in ship metres against the curved side at the actual height
// of the leg. The broadest part of the calf needs 62 mm at adult scale.
// The small allowance covers the facets between the boat's stations.
function sideAt(hull,dock,x,z){
  const t=2*(x-hull.x)/hull.length;
  const rim=boatPoint(hull,1,t,1)[2]+dock.z-hull.z;
  const depth=hull.depth*(1-.26*t**6);
  const h=Math.max(0,1+Math.min(0,z-rim)/depth);
  const breadth=boatPoint(hull,1,t,h)[1]-hull.y;
  return {breadth,top:rim+gunwaleDepth/2};
}

// Keep the planted boot and the leg solver's bend plane. Work on copies
// of the two ends of the stocking, in the same local frame as the boot.
export function stockingSpan(q,scale,ankle,knee){
  const boat=q.stride?.boat;
  if(!boat)return q.onStair?{ankle,knee}:null;
  if(q.stride.boardTime<-.81||q.stride.boardTime>3.51)return null;
  const {hull,dock}=boat;
  const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
  const ship=a=>({x:q.x+scale*(a.x*c-a.y*s),y:q.y+scale*(a.x*s+a.y*c),z:q.z+scale*a.z});
  // A high knee can rise right up under the belt. End the covered part
  // inside the skirt, below its narrowing waist.
  const high=q.stride.hip-.19;
  if(ankle.z>=high-.025)return null;
  if(knee.z>high)knee=ankle.clone().lerp(knee,(high-ankle.z)/(knee.z-ankle.z));
  const a=ship(ankle);
  const sign=Math.sign(a.y-dock.y)||1;
  const rail=sideAt(hull,dock,a.x,a.z);
  // When the shoe crosses the rim it's above the capping. Until then
  // keep the trailing leg on the ship side, afterwards on the boat side.
  const inside=sign*(a.y-dock.y)<=rail.breadth;
  const normal=inside?-sign:sign;
  // On shorter wearers the raised lining can clear the knee. Continue
  // the opaque hose up into the fold on that side of the boat.
  const reach=(rail.top-q.z)/scale;
  const cover=ramp((q.stride.boardTime+.4)/.56)*ramp((1.72-q.stride.boardTime)/.51);
  if(inside&&cover&&knee.z<reach+.09){
    knee=knee.clone();
    knee.z+=cover*Math.max(0,Math.min(q.stride.hip-.086,reach+.09)-knee.z);
  }
  const b=ship(knee);
  if(Math.min(a.z,b.z)>rail.top+.16)return {ankle,knee};
  let foot=0,bend=0,lift=0;
  for(let i=0;i<=16;i++){
    const f=i/16,x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f,z=a.z+(b.z-a.z)*f;
    const {breadth,top}=sideAt(hull,dock,x,z);
    const radius=(.044+.021*ramp(f/.51))*scale;
    const up=top+radius+.012-z;
    if(up<=0)continue;
    const rim=ramp((z+radius+gunwaleDepth+.035-top)/.035);
    const margin=.015+(gunwaleWidth/2+.011)*rim;
    const distance=normal*(y-dock.y-sign*breadth);
    const need=margin+radius-distance-foot*(1-f);
    if(need<=0)continue;
    if(i===0){foot=need*ramp(up/.022);continue;}
    // Either lift over the rail or stay alongside it. Blend around the
    // corner, keeping one of the two clearances fully satisfied.
    const above=ramp((a.z-rail.top-.035*scale)/(.085*scale));
    const sideStep=need*ramp(up/Math.min(.036,need))*(1-above);
    if(f<.5)foot+=Math.max(0,sideStep-.24*scale*f)/(1-f);
    bend=Math.max(bend,Math.min(sideStep/f,.37*scale));
    lift=Math.max(lift,up*ramp((need-sideStep)/.006)/f);
  }
  if(!foot&&!bend&&!lift)return {ankle,knee};
  const move=(p,d)=>p.clone().addScaledVector({x:s,y:c,z:0},normal*d/scale);
  const end=move(knee,bend);
  end.z+=lift/scale;
  return {ankle:move(ankle,foot),knee:end};
}
