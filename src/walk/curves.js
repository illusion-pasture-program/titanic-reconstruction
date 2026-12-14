// Sweep one closed moulding profile around a shared centre. Adjacent
// sections share the exact same ring, including the wrap on a full wheel.
// U follows distance along the timber. V wraps around its cross-section.
import {Vector3} from 'three';
export const halfSteps=96;
export function sweep(batch,key,at,radius,profile,full=false){
  const count=full?2*halfSteps:halfSteps,step=Math.PI/halfSteps;
  const ring=i=>profile.map(([r,h])=>at(i*step,radius+r,h));
  const tangent=i=>new Vector3(...at((i+1)*step,1,0)).sub(new Vector3(...at((i-1)*step,1,0)));
  const first=ring(0);
  let a=first;
  for(let i=0;i<count;i++){
    const b=full&&i+1===count?first:ring(i+1);
    const left=tangent(i),right=tangent(i+1);
    const u=i*step*radius,w=(i+1)*step*radius;
    let v=0;
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      const end=v+Math.hypot(profile[j][0]-profile[k][0],profile[j][1]-profile[k][1]);
      // Use the tangent on either end of the arc, keeping profile
      // corners sharp. This also follows a sloping window sill.
      const normal=(t,points)=>t.clone().cross(new Vector3(...points[k]).sub(new Vector3(...points[j]))).normalize().toArray();
      const n=normal(left,a),m=normal(right,b);
      batch.face(key,[a[j],b[j],b[k],a[k]],1,[[u,v],[w,v],[w,end],[u,end]],null,null,[n,m,m,n]);
      v=end;
    }
    a=b;
  }
}

export function moulding(width,depth,bevel){
  const x=width/2,y=depth/2,t=bevel;
  return [[-x,-y+t],[-x+t,-y],[x-t,-y],[x,-y+t],[x,y-t],[x-t,y],[-x+t,y],[-x,y-t]];
}
