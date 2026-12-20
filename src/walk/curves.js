// Sweep one closed moulding profile around a shared centre. Adjacent
// sections share the exact same ring, including the wrap on a full wheel.
// U follows distance along the timber. V wraps around its cross-section.
import {Vector3} from 'three';
import {timber} from './batch.js';
export const halfSteps=96;

// Cut both pieces on the bisector. The inner and outer edges end on
// the same sloping plane even on a deck with sheer.
export function mitredRun(b,key,path,width,depth){
  const pts=path.filter((p,i)=>!i||Math.hypot(p[0]-path[i-1][0],p[1]-path[i-1][1])>1e-6);
  if(pts.length<2)return;
  const normals=pts.slice(1).map(([x,y],i)=>new Vector3(pts[i][1]-y,x-pts[i][0],0).normalize());
  let last;
  for(const [i,p] of pts.entries()){
    const a=normals[i-1]??normals[0],c=normals[i]??a;
    const n=a.clone().add(c).multiplyScalar(.5*width/Math.max(.1,1+a.dot(c)));
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[p[0]+u*n.x,p[1]+u*n.y,p[2]+v*depth*.5]);
    if(last)b.loft(key,last,ring,1,p.map((x,j)=>x-pts[i-1][j]));
    if(!i||i===pts.length-1)b.face(key,i?ring:ring.slice().reverse());
    last=ring;
  }
}
// A continuous round rail. Each station has one shared section normal
// to the path, so a bend has neither open ends nor intersecting cylinders.
export function roundRail(batch,key,path,radius,n=12){
  if(path.length<2)return;
  const points=path.map(p=>new Vector3(...p));
  let previous;
  const rings=points.map((p,i)=>{
    const axis=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
    const u=new Vector3(-axis.y,axis.x,0);
    // A vertical tangent (e.g. the berth guard scroll) has no
    // horizontal perpendicular. Carry the last section through it
    // and keep adjacent rings from being sewn half a turn apart.
    if(u.lengthSq()<1e-10)previous?u.copy(previous):u.set(1,0,0);
    if(previous&&u.dot(previous)<0)u.negate();
    u.normalize();
    previous=u;
    const v=axis.clone().cross(u);
    const normals=Array.from({length:n},(_,j)=>{
      const a=2*Math.PI*j/n;
      return u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
    });
    return {p:normals.map(q=>p.clone().addScaledVector(q,radius).toArray()),n:normals.map(q=>q.toArray())};
  });
  let length=0;
  const step=2*Math.PI*radius/n;
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i],start=length;
    length+=points[i].distanceTo(points[i-1]);
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      const uv=timber(key)?[[start,j*step],[start,(j+1)*step],[length,(j+1)*step],[length,j*step]]:null;
      batch.face(key,[a.p[j],a.p[k],b.p[k],b.p[j]],1,uv,null,null,[a.n[j],a.n[k],b.n[k],b.n[j]]);
    }
  }
  for(const ring of [rings[0].p.slice().reverse(),rings.at(-1).p])
    for(let i=1;i<n-1;i++)batch.face(key,[ring[0],ring[i],ring[i+1]]);
}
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
