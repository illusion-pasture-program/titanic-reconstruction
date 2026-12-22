import {ramp} from '../ship/services.js';

// Visitor reactions are local to the camera. Never advance a person's
// evacuation, or rewind the recorded path when the player walks past.
export function visitorSteps(nav){
  const steps=new WeakMap();
  return (p,q,eye,heading,time)=>{
    let step=steps.get(p);
    const dx=q.x-eye.x,dy=q.y-eye.y;
    if(q.climbing||q.onStair||q.stride||q.d==='lookout'||Math.abs(eye.z-q.z-1.6)>.58||
       Math.abs(dx)>3||Math.abs(dy)>3){
      if(step)steps.delete(p);
      return q;
    }
    if(step&&(time-step.last>.5||time<step.last||q.d!==step.d)){
      steps.delete(p);step=null;
    }
    const reach=Math.hypot(dx,dy);
    if(!step){
      if(reach>1.48)return q;
      const bearing=q.walk?q.yaw:heading;
      const nx=-Math.sin(bearing),ny=Math.cos(bearing),side=dx*nx+dy*ny;
      if(Math.abs(side)>.59)return q;
      const sign=side<0?-1:1;
      // Probe both escape directions before planting the lead foot.
      let best=.07;
      for(const s of [sign,-sign]){
        const span=Math.min(.5,.66-side*s);
        let hit=q;
        for(let i=1;i<=7;i++){
          const len=span*i/7,x=q.x+nx*s*len,y=q.y+ny*s*len;
          hit=nav?.next?nav.next(hit,x,y):{...q,x,y};
          if(!hit||hit.d!==q.d||hit.kind==='step'||Math.abs(hit.z-q.z)>.07)break;
          if(len+side*s>best){
            best=len+side*s;
            step={x:nx*s*len,y:ny*s*len,d:q.d,last:time,u:0,back:false};
          }
        }
        if(best>.4)break;
      }
      if(!step)return q;
      steps.set(p,step);
    }
    const dt=Math.min(.1,time-step.last);
    step.last=time;
    if(step.u>=1&&reach>1.6)step.back=true;
    if(step.back&&reach<1.15)step.back=false;
    step.u=Math.max(0,Math.min(1,step.u+(step.back?-1:1)*dt/.66));
    if(step.back&&!step.u){steps.delete(p);return q;}
    const a=ramp(step.u*2),b=ramp(step.u*2-1),weight=(a+b)/2;
    const x=q.x+step.x*weight,y=q.y+step.y*weight;
    const hit=nav?.move?nav.move(q,x-q.x,y-q.y,false):{...q,x,y};
    if(!hit||hit.d!==q.d||hit.kind==='step'||Math.abs(hit.z-q.z)>.07)return q;
    const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
    const scale=p.scale??1;
    const fore=(step.x*c+step.y*s)/scale,side=(step.y*c-step.x*s)/scale;
    return {...q,x:hit.x,y:hit.y,z:hit.z,yielding:{fore,side,weight,a,b,
      glance:Math.atan2(dx*s-dy*c,-dx*c-dy*s)}};
  };
}

export function yieldFeet(step,left,right){
  const {fore,side,a,b,weight}=step;
  for(const [foot,u] of [[left,side>0?a:b],[right,side>0?b:a]]){
    foot[0]+=fore*(u-weight);
    foot[1]+=side*(u-weight);
    foot[2]+=.061*4*u*(1-u);
  }
}
