// Collect triangle attributes by material and upload only populated vertices to Three.js.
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
const solidWood=new Set(['solidTeak','solidPine','gymWood','suiteChair','silkWood','polishedTable','oak','walnut','dark','mahogany','fawn']);
export const timber=k=>solidWood.has(k)||k==='teak'||k==='pine';
const upright=[0,0,1];

// Growable Float32Array avoids millions of boxed JS number allocations
// and a second full-buffer unboxing pass in Float32BufferAttribute.
class FloatBuf {
  constructor(cap,Storage){this.a=new Storage(cap);this.n=0;}
  view(){
    if(this.used?.length!==this.n)this.used=this.a.subarray(0,this.n);
    return this.used;
  }
  ensure(extra){
    const need=this.n+extra;
    if(need<=this.a.length)return;
    let cap=this.a.length*2;
    while(cap<need)cap*=2;
    const next=new this.a.constructor(cap);
    next.set(this.a.subarray(0,this.n));
    this.a=next;
  }
  toFloat32Array(){return new Float32Array(this.view());}
}

// Callers can inspect or edit the populated range without copying storage.
// Read the view again after appending faces, which may grow the backing array.
class MaterialBatch {
  constructor(Storage){
    this.positions=new FloatBuf(192,Storage);
    this.coordinates=new FloatBuf(128,Storage);
    this.colours=new FloatBuf(192,Storage);
  }
  get pos(){return this.positions.view();}
  get uv(){return this.coordinates.view();}
  get shade(){return this.colours.view();}
}

// The grain in the timber map runs along U. Project the member's own
// length onto each face, so even the narrow returns run the same way.
// On a cut end use a transverse edge instead of collapsing the UVs.
function woodUV(p,axis){
  const p0=p[0],p1=p[1],p2=p[2];
  const bx=p1[0]-p0[0],by=p1[1]-p0[1],bz=p1[2]-p0[2];
  const cx=p2[0]-p0[0],cy=p2[1]-p0[1],cz=p2[2]-p0[2];
  let nx=by*cz-bz*cy,ny=bz*cx-bx*cz,nz=bx*cy-by*cx;
  const nl=Math.hypot(nx,ny,nz)||1;
  nx/=nl;ny/=nl;nz/=nl;
  const dot=axis[0]*nx+axis[1]*ny+axis[2]*nz;
  let ux=axis[0]-dot*nx,uy=axis[1]-dot*ny,uz=axis[2]-dot*nz;
  let uSq=ux*ux+uy*uy+uz*uz;
  if(uSq<1e-10){ux=bx;uy=by;uz=bz;uSq=ux*ux+uy*uy+uz*uz;}
  const ul=Math.sqrt(uSq)||1;
  ux/=ul;uy/=ul;uz/=ul;
  const vx=ny*uz-nz*uy,vy=nz*ux-nx*uz,vz=nx*uy-ny*ux;
  const out=new Array(p.length);
  for(let i=0;i<p.length;i++){
    const q=p[i];
    out[i]=[q[0]*ux+q[1]*uy+q[2]*uz,q[0]*vx+q[1]*vy+q[2]*vz];
  }
  return out;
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
  // Use Float64Array for measuring design constraints before GPU rounding.
  // The live renderer stages and uploads Float32, including the final mesh.
  constructor(Storage=Float32Array){this.groups=new Map();this.Storage=Storage;}
  face(key,p,shade=1,uv=null,indices=null,grain=null,normals=null){
    const plen=p.length;
    if(plen<3)return;
    let g=this.groups.get(key);
    if(!g)this.groups.set(key,g=new MaterialBatch(this.Storage));
    if(!uv&&grain&&timber(key))uv=woodUV(p,grain);
    let axis=-1;
    if(!uv){
      const a=p[0],b=p[1],c=p[2];
      const u=b[0]-a[0],v=b[1]-a[1],h=b[2]-a[2];
      const x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
      const n0=Math.abs(v*z-h*y),n1=Math.abs(h*x-u*z),n2=Math.abs(u*y-v*x);
      axis=n0>=n1&&n0>=n2?0:n1>=n2?1:2;
    }
    const idx=indices??(plen===3?identity:plen===4?quad:triangles(p).flat());
    const ilen=idx.length;
    if(this.reviewId){
      const spans=g.reviewSpans??=[];
      const start=g.positions.n/3,last=spans.at(-1);
      if(last&&last[0]===this.reviewId&&last[2]===start)last[2]+=ilen;
      else spans.push([this.reviewId,start,start+ilen]);
    }
    if(normals){
      const ranges=g.normals??=[];
      const flat=new Float32Array(ilen*3);
      for(let i=0;i<ilen;i++){
        const nr=normals[idx[i]];
        flat[i*3]=nr[0];flat[i*3+1]=nr[1];flat[i*3+2]=nr[2];
      }
      ranges.push([g.positions.n,flat]);
    }
    g.positions.ensure(ilen*3);
    g.coordinates.ensure(ilen*2);
    g.colours.ensure(ilen*3);
    const pa=g.positions.a,ua=g.coordinates.a,sa=g.colours.a;
    let pn=g.positions.n,un=g.coordinates.n,sn=g.colours.n;
    const isNum=typeof shade==='number';
    for(let i=0;i<ilen;i++){
      const j=idx[i];
      const pt=p[j];
      const px=pt[0],py=pt[1],pz=pt[2];
      pa[pn++]=px;pa[pn++]=py;pa[pn++]=pz;
      if(uv){
        const t=uv[j];
        ua[un++]=t[0];ua[un++]=t[1];
      }else if(axis===2){
        ua[un++]=px;ua[un++]=py;
      }else{
        ua[un++]=axis===0?py:px;ua[un++]=pz;
      }
      const s=isNum?shade:shade[j];
      sa[sn++]=s;sa[sn++]=s;sa[sn++]=s;
    }
    g.positions.n=pn;g.coordinates.n=un;g.colours.n=sn;
  }
  box(key,x,y,z,a,b,h,shade=1,angle=0,grain=null){
    const co=Math.cos(angle),si=Math.sin(angle);
    const ha=a*.5,hb=b*.5;
    const aco=ha*co,asi=ha*si,bco=hb*co,bsi=hb*si;
    const base=[
      [x-aco+bsi,y-asi-bco,z],
      [x+aco+bsi,y+asi-bco,z],
      [x+aco-bsi,y+asi+bco,z],
      [x-aco-bsi,y-asi+bco,z],
    ];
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
      this.face(key,base,shade,null,idx.slice().reverse(),grain);
      this.face(key,top,shade,null,idx,grain);
      this.loft(key,base,top,shade,grain);
      return;
    }
    const b0=base[0],b1=base[1],b2=base[2],b3=base[3];
    const t0=[b0[0],b0[1],b0[2]+h],t1=[b1[0],b1[1],b1[2]+h],t2=[b2[0],b2[1],b2[2]+h],t3=[b3[0],b3[1],b3[2]+h];
    this.face(key,[b0,b3,b2,b1],shade,null,null,grain);
    this.face(key,[t0,t1,t2,t3],shade,null,null,grain);
    this.face(key,[b0,b1,t1,t0],shade,null,null,grain);
    this.face(key,[b1,b2,t2,t1],shade,null,null,grain);
    this.face(key,[b2,b3,t3,t2],shade,null,null,grain);
    this.face(key,[b3,b0,t0,t3],shade,null,null,grain);
  }
  beam(key,a,b,width,depth=width,shade=1){
    let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const dSq=dx*dx+dy*dy+dz*dz;
    if(dSq<1e-10)return;
    const dl=Math.sqrt(dSq);
    dx/=dl;dy/=dl;dz/=dl;
    let ux=-dy,uy=dx,uz=0;
    let uSq=ux*ux+uy*uy;
    if(uSq<1e-8){ux=1;uy=0;uz=0;uSq=1;}
    const ul=Math.sqrt(uSq);
    const hw=width*.5/ul;
    ux*=hw;uy*=hw;uz=0;
    let vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux;
    const vl=Math.hypot(vx,vy,vz)||1;
    const hd=depth*.5/vl;
    vx*=hd;vy*=hd;vz*=hd;
    const ax=a[0],ay=a[1],az=a[2],bx=b[0],by=b[1],bz=b[2];
    const p=[
      [ax-ux-vx,ay-uy-vy,az-uz-vz],[ax+ux-vx,ay+uy-vy,az+uz-vz],
      [ax+ux+vx,ay+uy+vy,az+uz+vz],[ax-ux+vx,ay-uy+vy,az-uz+vz],
      [bx-ux-vx,by-uy-vy,bz-uz-vz],[bx+ux-vx,by+uy-vy,bz+uz-vz],
      [bx+ux+vx,by+uy+vy,bz+uz+vz],[bx-ux+vx,by-uy+vy,bz-uz+vz],
    ];
    const grain=timber(key)?[dx,dy,dz]:null;
    for(let i=0;i<6;i++){
      const f=boxFaces[i];
      this.face(key,[p[f[0]],p[f[1]],p[f[2]],p[f[3]]],shade,null,null,grain);
    }
  }
  rod(key,a,b,r,n=8,end=r,shade=1,cap=false,smooth=false){
    let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const dl=Math.hypot(dx,dy,dz);
    if(dl<1e-5)return;
    const slope=(r-end)/dl;
    dx/=dl;dy/=dl;dz/=dl;
    let ux=-dy,uy=dx,uz=0;
    let uSq=ux*ux+uy*uy;
    if(uSq<1e-8){ux=1;uy=0;uz=0;uSq=1;}
    const ul=Math.sqrt(uSq);
    ux/=ul;uy/=ul;
    const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux;
    const first=new Array(n),last=new Array(n);
    const ax=a[0],ay=a[1],az=a[2],bx=b[0],by=b[1],bz=b[2];
    const stepAng=2*Math.PI/n;
    for(let i=0;i<n;i++){
      const q=i*stepAng,cq=Math.cos(q),sq=Math.sin(q);
      const rx=ux*cq+vx*sq,ry=uy*cq+vy*sq,rz=uz*cq+vz*sq;
      first[i]=[ax+rx*r,ay+ry*r,az+rz*r];
      last[i]=[bx+rx*end,by+ry*end,bz+rz*end];
    }
    const grain=timber(key)?[dx,dy,dz]:null;
    if(smooth||grain){
      let normals=null;
      if(smooth){
        normals=new Array(n);
        for(let i=0;i<n;i++){
          const q=i*stepAng,cq=Math.cos(q),sq=Math.sin(q);
          let nx=ux*cq+vx*sq+dx*slope,ny=uy*cq+vy*sq+dy*slope,nz=uz*cq+vz*sq+dz*slope;
          const nl=Math.hypot(nx,ny,nz)||1;
          normals[i]=[nx/nl,ny/nl,nz/nl];
        }
      }
      const step=2*Math.PI*Math.max(r,end)/n;
      const start=dx*ax+dy*ay+dz*az,stop=dx*bx+dy*by+dz*bz;
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        const uv=grain?[[start,j*step],[start,(j+1)*step],[stop,(j+1)*step],[stop,j*step]]:null;
        this.face(key,[first[j],first[k],last[k],last[j]],shade,uv,null,grain,
          normals?[normals[j],normals[k],normals[k],normals[j]]:null);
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
    for(const [key,{positions:pos,coordinates:uv,colours:shade,normals,reviewSpans}] of this.groups){
      if(!pos.n)continue;
      if(!palette[key])throw Error('Missing material '+key+' on '+name);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(pos.toFloat32Array(),3));
      if(reviewSpans){
        const ids=new Float32Array(pos.n/3);
        for(const [id,start,end] of reviewSpans)ids.fill(id,start,end);
        g.setAttribute('reviewId',new T.BufferAttribute(ids,1));
      }
      g.setAttribute('uv',new T.BufferAttribute(uv.toFloat32Array(),2));
      g.setAttribute('color',new T.BufferAttribute(shade.toFloat32Array(),3));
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
