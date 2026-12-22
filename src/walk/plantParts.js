import * as T from 'three';
import {Batch,along} from './batch.js';
import {tau} from '../ship/engineMotion.js';

export const up=[0,0,1],fore=[1,0,0],port=[0,1,0];
export const add=(p,v,d=1)=>[p[0]+d*v[0],p[1]+d*v[1],p[2]+d*v[2]];
export const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
export const len=p=>Math.hypot(...p);
export const unit=p=>p.map(v=>v/len(p));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function rim(p,axis,r,count=24,phase=0){
  const u=unit(cross(axis,Math.abs(axis[2])>.95?fore:up)),v=cross(axis,u);
  return Array.from({length:count},(_,i)=>{
    const a=tau*i/count+phase;
    return add(add(p,u,r*Math.cos(a)),v,r*Math.sin(a));
  });
}
export function turn(b,key,p,axis,d,h,r,end=r,n=24,shade=1){
  b.rod(key,add(p,axis,d),add(p,axis,d+h),r,n,end,shade,true,true);
}
export function bolts(b,p,axis,r,n,size=.026,h=size*1.22,key='iron'){
  for(const a of rim(p,axis,r,n,Math.PI/n))b.rod(key,a,add(a,axis,h),size,6,size,.95,true);
}
export function flange(b,p,v,r,boltCount=8,key='gunmetal'){
  const d=.025+r*.06,w=r+Math.min(.103,.028+.15*r);
  turn(b,key,p,v,-d,d*2,w,w,24);
  turn(b,'iron',p,v,-.004,.008,w+.002,w+.002,24);
  if(boltCount)bolts(b,add(p,v,d),v,(r+w)/2,boltCount,Math.min(.029,(w-r)*.36));
}
export function torus(b,key,p,v,r,tube,n=32,m=7){
  const circle=rim(p,v,r,n);
  const loops=circle.map(q=>{
    const normal=unit(sub(q,p));
    return Array.from({length:m},(_,i)=>add(add(q,normal,Math.cos(tau*i/m)*tube),v,Math.sin(tau*i/m)*tube));
  });
  loops.forEach((a,i)=>b.loft(key,a,loops[(i+1)%n]));
}
export function wheel(b,p,v,r,key='red',n=6){
  torus(b,key,p,v,r,.009+r*.038,36);
  for(const q of rim(p,v,r,n))b.rod(key,p,q,.011+r*.029,8,.008+r*.021);
  turn(b,key,p,v,-.033,.068,.042);
  turn(b,'brass',p,v,.035,.018,.025,.025,6);
}
// Round the bends in model space. Shared centreline also drives flow tracers.
export function fairPipe(points,r){
  const result=[points[0]];
  for(let j=1;j<points.length-1;j++){
    const q=points[j],a=points[j-1],d=points[j+1];
    const l=len(sub(q,a)),h=len(sub(d,q));
    if(l<.0001||h<.0001)continue;
    const trim=Math.min(l*.44,h*.44,r*2.2);
    const p=along(q,a,trim/l),u=along(q,d,trim/h);
    for(let i=0;i<=7;i++){
      const t=i/7;
      result.push(along(along(p,q,t),along(q,u,t),t));
    }
  }
  result.push(points.at(-1));return result;
}
export function tube(b,key,points,r,n=12,shade=1){
  const path=points.filter((p,i)=>!i||len(sub(p,points[i-1]))>1e-6);
  const loop=path.length>3&&len(sub(path[0],path.at(-1)))<1e-6;
  let u,prev,norms,first,start;
  for(let i=0;i<path.length;i++){
    const p=path[i];
    const a=i?unit(sub(p,path[i-1])):loop?unit(sub(p,path.at(-2))):null,c=path[i+1]?unit(sub(path[i+1],p)):null;
    const axis=a&&c?unit(add(a,c)):a||c;
    if(!u)u=unit(cross(axis,Math.abs(axis[2])>.94?fore:up));
    const v=unit(cross(axis,u));u=cross(v,axis);
    const end=loop&&i===path.length-1;
    const out=end?start:Array.from({length:n},(_,j)=>add([0,0,0],u,Math.cos(tau*j/n)).map((x,k)=>x+v[k]*Math.sin(tau*j/n)));
    const ring=end?first:out.map(v=>add(p,v,r));
    if(!i){first=ring;start=out;}
    const material=typeof key==='function'?key(i-1):key;
    if(prev)for(let j=0;j<n;j++){
      const k=(j+1)%n;
      b.face(material,[prev[j],prev[k],ring[k],ring[j]],shade,null,null,null,[norms[j],norms[k],out[k],out[j]]);
    }
    prev=ring;norms=out;
  }
}
export function pipe(b,key,points,r,n=12){
  tube(b,key,fairPipe(points,r),r,n);
}
export function batch(parent,materials,name,draw){
  const b=new Batch();
  draw(b);
  const obj=b.finish(materials,name);
  parent.add(obj);return obj;
}
// A shared casting per pattern. Instance transforms stay local to each
// engine. No geometry or normals are recomputed as the crank turns.
export function patterns(parent,palette){
  const templates=new Map(),parts=[];
  function part(key,draw){
    if(!templates.has(key))templates.set(key,{key,draw,positions:[]});
    const matrix=new T.Matrix4();
    templates.get(key).positions.push(matrix);return matrix;
  }
  function build(){
    for(const {key,draw,positions} of templates.values()){
      const b=new Batch();draw(b);
      for(const m of b.finish(palette).children){
        const mesh=new T.InstancedMesh(m.geometry,m.material,positions.length);
        mesh.name=key+' · '+m.name;
        mesh.receiveShadow=mesh.castShadow=true;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        // Bounding sphere of the whole room is handled by the room group.
        mesh.frustumCulled=false;
        parts.push({mesh,positions});parent.add(mesh);
      }
    }
    return ()=>{
      for(const {mesh,positions} of parts){
        for(let j=0;j<positions.length;j++)mesh.setMatrixAt(j,positions[j]);
        mesh.instanceMatrix.needsUpdate=true;
      }
    };
  }
  return {part,build};
}
export function place(mat,p,tilt=0){
  return mat.makeRotationX(tilt).setPosition(...p);
}
export function orient(mat,p,dir){
  const z=new T.Vector3(...dir);
  return mat.makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),z.normalize())).setPosition(...p);
}
export function plantPalette(base){
  const make=(color,roughness=.48,metalness=.32)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,vertexColors:true});
  return {...base,casting:make(0x315955,.39,.36),edge:make(0x528079,.36,.4),
    blued:make(0x263037,.33,.69),machined:make(0xa3aca9,.26,.74),oil:make(0x4f3019,.22,.28),
    lagging:make(0xd3cbb7,.85,.04),oxideRed:make(0x872e24,.46,.3),
    bearing:make(0xc28a4b,.33,.7),enamel:make(0xf6edcd,.22,.12),
    blackened:make(0x181c1c,.46,.48)};
}
