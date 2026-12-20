import * as T from 'three';
import {triangles} from './navigation.js';

export const world=([x,y,z])=>new T.Vector3(x,z,-y);
export const along=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// A wall repeat is measured along the wall, including canted lights.
// Use a stable origin so adjoining panels on one line share the phase.
export function wallUV([x,y],[a,b]){
  const dx=a-x,dy=b-y,l=Math.hypot(dx,dy);
  return ([u,v,z])=>[(u*dx+v*dy)/l,z];
}
export const raise=([x,y,z],h)=>[x,y,z+h];
export const polygon=(x,y,z,a,b,n=32)=>Array.from({length:n},(_,i)=>{
  const t=2*Math.PI*i/n;
  return [x+a*Math.cos(t),y+b*Math.sin(t),z];
});
const boxFaces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
const identity=[0,1,2],quad=[0,1,2,0,2,3];
const solidWood=new Set(['gymWood','suiteChair','silkWood','polishedTable','oak','walnut','dark','mahogany','fawn']);
export const timber=k=>solidWood.has(k)||k==='teak'||k==='pine';
const upright=[0,0,1];

// The grain in the timber map runs along U. Project the member's own
// length onto each face, so even the narrow returns run the same way.
// On a cut end use a transverse edge instead of collapsing the UVs.
function woodUV(p,axis){
  const a=new T.Vector3(...p[0]),b=new T.Vector3(...p[1]).sub(a);
  const normal=b.clone().cross(new T.Vector3(...p[2]).sub(a)).normalize();
  const u=new T.Vector3(...axis).projectOnPlane(normal);
  if(u.lengthSq()<1e-10)u.copy(b);
  u.normalize();
  const v=normal.cross(u);
  return p.map(([x,y,z])=>[x*u.x+y*u.y+z*u.z,x*v.x+y*v.y+z*v.z]);
}

// One coordinate convention right up to the scene root. UVs are in metres.
// Batch by material so individual treads and fittings don't cost draw calls.
// Only photographic capture opts in. A labelled writer shares the same
// material batches. Surface clipping interpolates the constant face IDs.
export function reviewPart(batch,name){
  if(!Batch.reviewParts)return batch;
  const labels=Batch.reviewParts;
  if(!labels.has(name))labels.set(name,labels.size+1);
  return Object.assign(Object.create(batch),{reviewId:labels.get(name)});
}
export class Batch {
  constructor(){this.groups=new Map();}
  face(key,p,shade=1,uv=null,indices=null,grain=null,normals=null){
    if(p.length<3)return;
    let g=this.groups.get(key);
    if(!g)this.groups.set(key,g={pos:[],uv:[],shade:[]});
    if(!uv&&grain&&timber(key))uv=woodUV(p,grain);
    if(!uv){
      const a=p[0],b=p[1],c=p[2];
      const u=b[0]-a[0],v=b[1]-a[1],h=b[2]-a[2];
      const x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
      const normal=[Math.abs(v*z-h*y),Math.abs(h*x-u*z),Math.abs(u*y-v*x)];
      const axis=normal.indexOf(Math.max(...normal));
      uv=axis===2?p:p.map(t=>[t[axis===0?1:0],t[2]]);
    }
    indices??=p.length===3?identity:p.length===4?quad:triangles(p).flat();
    if(this.reviewId){
      const spans=g.reviewSpans??=[];
      const start=g.pos.length/3,last=spans.at(-1);
      if(last&&last[0]===this.reviewId&&last[2]===start)last[2]+=indices.length;
      else spans.push([this.reviewId,start,start+indices.length]);
    }
    if(normals){
      const ranges=g.normals??=[];
      ranges.push([g.pos.length,indices.flatMap(i=>normals[i])]);
    }
    for(const j of indices){
      const [x,y,z]=p[j];
      const s=typeof shade==='number'?shade:shade[j];
      g.pos.push(x,y,z);
      g.uv.push(uv[j][0],uv[j][1]);g.shade.push(s,s,s);
    }
  }
  box(key,x,y,z,a,b,h,shade=1,angle=0,grain=null){
    const co=Math.cos(angle),si=Math.sin(angle);
    const base=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[x+.5*(u*co-v*si),y+.5*(u*si+v*co),z]);
    if(!grain&&timber(key)){
      grain=h>=Math.max(a,b)?upright:a>=b?[co,si,0]:[-si,co,0];
    }
    this.prism(key,base,h,shade,grain);
  }
  prism(key,base,h,shade=1,grain=null){
    // Caps follow the entire footprint, including stair notches. The
    // quadrilateral fast path is for boxes only.
    if(base.length!==4){
      const top=base.map(t=>raise(t,h)),idx=triangles(base).flat();
      this.face(key,base,shade,null,idx.slice().reverse());
      this.face(key,top,shade,null,idx);
      this.loft(key,base,top,shade);
      return;
    }
    const p=[...base,...base.map(t=>raise(t,h))];
    for(const face of boxFaces)this.face(key,face.map(j=>p[j]),shade,null,null,grain);
  }
  beam(key,a,b,width,depth=width,shade=1){
    const d=new T.Vector3(...b).sub(new T.Vector3(...a));
    if(d.lengthSq()<1e-10)return;
    d.normalize();
    const u=new T.Vector3(-d.y,d.x,0);
    if(u.lengthSq()<1e-8)u.set(1,0,0);
    u.normalize().multiplyScalar(width/2);
    const v=d.clone().cross(u).normalize().multiplyScalar(depth/2);
    const p=[a,b].flatMap(t=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
      new T.Vector3(...t).addScaledVector(u,i).addScaledVector(v,j).toArray()));
    const grain=timber(key)?d.toArray():null;
    for(const face of boxFaces)this.face(key,face.map(j=>p[j]),shade,null,null,grain);
  }
  rod(key,a,b,r,n=8,end=r,shade=1,cap=false,smooth=false){
    const d=new T.Vector3(...b).sub(new T.Vector3(...a));
    if(d.lengthSq()<1e-10)return;
    const slope=(r-end)/d.length();
    d.normalize();
    const u=new T.Vector3(-d.y,d.x,0);
    if(u.lengthSq()<1e-8)u.set(1,0,0);
    u.normalize();
    const v=d.clone().cross(u);
    const ring=(t,k)=>Array.from({length:n},(_,i)=>{
      const q=i*2*Math.PI/n;
      return new T.Vector3(...t).addScaledVector(u,k*Math.cos(q)).addScaledVector(v,k*Math.sin(q)).toArray();
    });
    const first=ring(a,r),last=ring(b,end);
    const grain=timber(key)?d.toArray():null;
    if(smooth||grain){
      // Normals of the tapered side only. The cap has a sharp edge.
      const normals=smooth&&ring([0,0,0],1).map(p=>new T.Vector3(...p).addScaledVector(d,slope).normalize().toArray());
      const step=2*Math.PI*Math.max(r,end)/n;
      const start=d.dot(new T.Vector3(...a)),stop=d.dot(new T.Vector3(...b));
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        // One seam at the last facet, even on a sloping shaft.
        const uv=grain?[[start,j*step],[start,(j+1)*step],[stop,(j+1)*step],[stop,j*step]]:null;
        this.face(key,[first[j],first[k],last[k],last[j]],shade,uv,null,grain,
          smooth?[normals[j],normals[k],normals[k],normals[j]]:null);
      }
    }else this.loft(key,first,last,shade,grain);
    if(cap)for(let i=1;i<n-1;i++){
      this.face(key,[first[0],first[i+1],first[i]],shade);
      this.face(key,[last[0],last[i],last[i+1]],shade);
    }
  }
  loft(key,a,b,shade=1,grain=null){
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      this.face(key,[a[j],a[k],b[k],b[j]],shade,null,null,grain);
    }
  }
  finish(palette,name=''){
    const group=new T.Group();group.name=name;
    for(const [key,{pos,uv,shade,normals,reviewSpans}] of this.groups){
      if(!pos.length)continue;
      if(!palette[key])throw Error('Missing material '+key+' on '+name);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      if(reviewSpans){
        const ids=new Float32Array(pos.length/3);
        for(const [id,start,end] of reviewSpans)ids.fill(id,start,end);
        g.setAttribute('reviewId',new T.BufferAttribute(ids,1));
      }
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new T.Float32BufferAttribute(shade,3));
      g.computeVertexNormals();g.computeBoundingSphere();
      if(normals)for(const [offset,data] of normals)g.attributes.normal.array.set(data,offset);
      const mesh=new T.Mesh(g,palette[key]);
      if(normals)mesh.userData.preserveNormals=true;
      mesh.name=key;mesh.receiveShadow=true;
      mesh.castShadow=!mesh.material.transparent&&!mesh.material.isMeshBasicMaterial;
      group.add(mesh);
    }
    this.groups.clear();
    return group;
  }
}
