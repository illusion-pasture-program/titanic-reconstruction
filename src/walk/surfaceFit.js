// Resolve coincident painted faces before upload, without modifying any
// measurement or walking polygon. Sharing an edge is not an overlap.
// Work in the dominant projection of the plane. Sutherland-Hodgman half
// planes preserve wound faces and interpolate every vertex attribute.
import {BufferAttribute,BufferGeometry} from 'three';
import {resolveSurfacesWasm} from './wasmAccel.js';

const eps=1e-7;
const side=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const mix=(p,q,t)=>p.map((v,k)=>v+t*(q[k]-v));
function split(p,a,b,sign){
  const inside=[],outside=[];
  let last=p.at(-1),s=side(a,b,last)*sign;
  for(const point of p){
    const v=side(a,b,point)*sign;
    if((v<0)!==(s<0)){
      const q=mix(last,point,s/(s-v));
      inside.push(q);outside.push(q);
    }
    (v<0?outside:inside).push(point);
    s=v;last=point;
  }
  return [inside,outside];
}
function area(p){
  let sum=0;
  for(let i=2;i<p.length;i++)sum+=side(p[0],p[i-1],p[i]);
  return Math.abs(sum)*.5;
}
export function difference(p,mask){
  const sign=Math.sign(side(...mask));
  let rest=p;
  const output=[];
  for(let i=0;i<3;i++){
    const [next,piece]=split(rest,mask[i],mask[(i+1)%3],sign);
    if(next.length<3)return [p];
    if(area(piece)>1e-10)output.push(piece);
    rest=next;
  }
  if(area(rest)<1e-9)return [p];
  return output;
}

function layer(key){
  if(['brass','gold','chrome','silver','letters','clock','sign','scroll'].includes(key))return 6;
  if(['frosted','light','diffuser','saloonGlass','leaded','painted'].includes(key))return 5;
  if(['cream','ceiling','ivory','paint','white'].includes(key))return 1;
  if(['steel','iron','gunmetal'].includes(key))return 2;
  return 3;
}
function point(f,i,u,v,w){
  const {a,offset}=f,j=offset+i*9;
  const p=a.position.array;
  return {f,i,j,x:Math.min(p[j+u],p[j+u+3],p[j+u+6]),X:Math.max(p[j+u],p[j+u+3],p[j+u+6]),
    y:Math.min(p[j+v],p[j+v+3],p[j+v+6]),Y:Math.max(p[j+v],p[j+v+3],p[j+v+6]),
    poly:null,u,v,w};
}
function polygon(t){
  if(t.poly)return t.poly;
  const {f,j,u,v,w}=t,p=f.a.position.array;
  return t.poly=[0,3,6].map(k=>[p[j+k+u],p[j+k+v],p[j+k+w],+(k===0),+(k===3),+(k===6)]);
}
// Reject disjoint triangles cheaply, including adjacent tessellation.
function separates(p,q){
  const s=Math.sign(side(...p));
  for(let i=0;i<3;i++){
    const a=p[i],b=p[(i+1)%3];
    if(q.every(t=>s*side(a,b,t)<1e-9))return true;
  }
  return false;
}
function samePlane(p,q){
  const a=p[0],b=p[1],c=p[2],det=side(a,b,c);
  return q.every(t=>Math.abs((t[2]-a[2])*det-(b[2]-a[2])*side(a,t,c)-(c[2]-a[2])*side(a,b,t))<.000012*Math.abs(det));
}
function resolve(batch,stat,variants=null){
  let total=0;
  for(const f of batch){f.start=total;total+=f.a.position.count/3;}
  if(!total)return;
  const wasmRes=resolveSurfacesWasm(batch);
  if(wasmRes){
    stat.overlaps+=wasmRes.overlaps;
    const {meta,bary}=wasmRes;
    const byMesh=new Map();
    let bOff=0;
    for(let i=0;i<meta.length;i+=3){
      const mIdx=meta[i],triIdx=meta[i+1],subTris=meta[i+2];
      let list=byMesh.get(mIdx);
      if(!list)byMesh.set(mIdx,list=[]);
      list.push({triIdx,subTris,bOff});
      bOff+=subTris*9;
    }
    for(const [mIdx,cuts] of byMesh){
      const f=batch[mIdx];
      if(variants){
        const original=f.g;
        f.g=new BufferGeometry();
        f.g.boundingSphere=original.boundingSphere;
        variants.push({mesh:f.mesh,original,assembled:f.g});
        f.mesh.geometry=f.g;
      }
      let n=f.a.position.count;
      for(const c of cuts)n+=3*(c.subTris-1);
      cuts.sort((a,b)=>a.triIdx-b.triIdx);
      for(const [name,attr] of Object.entries(f.a)){
        const size=attr.itemSize,p=attr.array,q=new Float32Array(size*n);
        let i=0,j=0;
        for(const c of cuts){
          const start=c.triIdx*3*size;
          if(start>i){q.set(p.subarray(i,start),j);j+=start-i;}
          i=start+3*size;
          for(let s=0;s<c.subTris;s++){
            const bo=c.bOff+s*9;
            for(let v=0;v<3;v++){
              const w0=bary[bo+v*3],w1=bary[bo+v*3+1],w2=bary[bo+v*3+2];
              for(let k=0;k<size;k++)
                q[j++]=p[start+k]*w0+p[start+size+k]*w1+p[start+2*size+k]*w2;
            }
          }
        }
        q.set(p.subarray(i),j);
        f.g.setAttribute(name,new BufferAttribute(q,size));
      }
      stat.faces+=cuts.length;
    }
    return;
  }
  const next=new Int32Array(total),owner=new Uint16Array(total);
  const planes=new Map();
  for(const [slot,f] of batch.entries()){
    const p=f.a.position.array;
    for(let j=0;j<p.length;j+=9){
      let k;
      const x=p[j],y=p[j+1],z=p[j+2];
      const a=p[j+3]-x,b=p[j+4]-y,c=p[j+5]-z,d=p[j+6]-x,e=p[j+7]-y,h=p[j+8]-z;
      const l=b*h-e*c,m=c*d-h*a,n=a*e-d*b;
      const mag=Math.max(Math.abs(l),Math.abs(m),Math.abs(n));
      if(mag<.000001)continue;
      const w=Math.abs(l)===mag?0:Math.abs(m)===mag?1:2;
      if(!a&&!d||!b&&!e||!c&&!h){
        k=Math.round(p[j+w]*1e6)*4+w;
      }else{
        // Group oblique plates by gradient and intercept, then check the
        // actual plane at all three vertices before cutting anything.
        if(mag<.00015)continue;
        const s=w===0?l:w===1?m:n;
        const aa=Math.round((w===0?m:w===1?n:l)/s*500);
        const bb=Math.round((w===0?n:w===1?l:m)/s*500);
        const cc=Math.round((l*x+m*y+n*z)/s*100);
        k=4*(1e11+(cc+60000)*1004004+(aa+500)*1002+bb+500)+w;
      }
      const idx=f.start+j/9;
      owner[idx]=slot;
      next[idx]=planes.get(k)??-1;planes.set(k,idx);
    }
  }
  for(const [key,head] of planes){
    if(next[head]<0)continue;
    const w=((key%4)+4)%4,u=(w+1)%3,v=(w+2)%3;
    const list=[];
    for(let i=head;i>=0;i=next[i]){
      const f=batch[owner[i]];
      list.push(point(f,i-f.start,u,v,w));
    }
    list.sort((p,q)=>p.x-q.x);
    for(let i=0;i<list.length;i++){
      const a=list[i];
      for(let j=i+1;j<list.length&&list[j].x<a.X-eps;j++){
        const b=list[j];
        if(a.Y<=b.y+eps||b.Y<=a.y+eps)continue;
        const p=polygon(a),q=polygon(b);
        if(separates(p,q)||separates(q,p)||!samePlane(p,q))continue;
        const wins=a.f.rank>b.f.rank||a.f.rank===b.f.rank&&a.f.start+a.i>b.f.start+b.i;
        const t=wins?b:a,mask=wins?p:q;
        const changes=t.f.changes;
        const pieces=changes.get(t.i)??[t.poly];
        if(!pieces.length)continue;
        const diff=pieces.flatMap(r=>difference(r,mask));
        changes.set(t.i,diff);
        stat.overlaps++;
      }
    }
  }
  for(const f of batch)if(f.changes.size){
    if(variants){
      const original=f.g;
      f.g=new BufferGeometry();
      f.g.boundingSphere=original.boundingSphere;
      variants.push({mesh:f.mesh,original,assembled:f.g});
      f.mesh.geometry=f.g;
    }
    let n=f.a.position.count;
    for(const parts of f.changes.values()){
      n-=3;
      for(const r of parts)n+=3*(r.length-2);
    }
    const cuts=[...f.changes.keys()].sort((a,b)=>a-b);
    for(const [name,attr] of Object.entries(f.a)){
      const size=attr.itemSize,p=attr.array,q=new Float32Array(size*n);
      let i=0,j=0;
      for(const idx of cuts){
        const start=idx*3*size;
        if(start>i){q.set(p.subarray(i,start),j);j+=start-i;}
        i=start+3*size;
        for(const part of f.changes.get(idx)){
          for(let t=2;t<part.length;t++){
            for(const vertex of [part[0],part[t-1],part[t]])for(let k=0;k<size;k++)
              q[j++]=p[start+k]*vertex[3]+p[start+size+k]*vertex[4]+p[start+2*size+k]*vertex[5];
          }
        }
      }
      q.set(p.subarray(i),j);
      f.g.setAttribute(name,new BufferAttribute(q,size));
    }
    stat.faces+=f.changes.size;
  }
}
export function fitSurfaces(root,local=false){
  // Groups that disappear together may share a single physical surface.
  // Keep removable decks independent. Never cut a fixed surface for a
  // moving lift, door or a transparent overlay.
  const cohorts=new Map(),stat={overlaps:0,faces:0};
  for(const group of local?[root]:root.children){
    const name=group.name,deck=name.split(' ')[0];
    const key=name==='Boat deck · sections'?'boat':
      name.endsWith(' structure')||name.endsWith(' surface')||name.endsWith(' · Finishes')||name.endsWith(' rails')?deck:name;
    group.traverse(o=>{
      if(!o.isMesh||o.material.polygonOffset||o.geometry.index)return;
      const trim=o.name.split(' · ').at(-1);
      // Paint transfers have an explicit depth bias. Glass panes and
      // open ironwork instead stop where a solid frame covers the plane.
      if(o.material.alphaTest&&trim!=='scroll')return;
      const a=o.geometry.attributes;
      if(!a.color||a.position.itemSize!==3)return;
      // Moving assemblies and alternate states can coincide in their
      // initial pose. Resolve their internal overlaps only. Use object
      // identity so even two identically named parts stay independent.
      let owner=o;
      while(owner!==group&&!owner.userData.independentSurfaces)owner=owner.parent;
      const independent=owner.userData.independentSurfaces;
      const id=independent?owner:o.isInstancedMesh?o.name.split(' · ')[0]:key;
      if(!cohorts.has(id))cohorts.set(id,[]);
      const rank=o.material.transparent||o.material.alphaTest?0:layer(trim);
      cohorts.get(id).push({independent,mesh:o,g:o.geometry,a,rank,changes:new Map(),offset:0});
    });
  }
  const assembled=[],variants=[];
  for(const batch of cohorts.values()){
    resolve(batch,stat);
    for(const f of batch){
      f.changes.clear();
      if(!local&&!f.independent&&!f.mesh.isInstancedMesh&&f.mesh.parent.parent===root)assembled.push(f);
    }
  }
  // Recheck all fixed parts after Float32 interpolation. A tiny trim
  // surface can snap to its neighbour during the first clipping pass.
  // A trim layer on the next deck can cover a face when assembled.
  // Restore the lower deck's own finish when showing it on its own.
  resolve(assembled,stat,variants);
  stat.variants=variants.length;
  stat.section=isolated=>{
    for(const {mesh,original,assembled} of variants)mesh.geometry=isolated?original:assembled;
  };
  return stat;
}

function applyWasmCuts(batch,wasmRes,stat,variants=null){
  stat.overlaps+=wasmRes.overlaps;
  const {meta,bary}=wasmRes;
  const byMesh=new Map();
  let bOff=0;
  for(let i=0;i<meta.length;i+=3){
    const mIdx=meta[i],triIdx=meta[i+1],subTris=meta[i+2];
    let list=byMesh.get(mIdx);
    if(!list)byMesh.set(mIdx,list=[]);
    list.push({triIdx,subTris,bOff});
    bOff+=subTris*9;
  }
  for(const [mIdx,cuts] of byMesh){
    const f=batch[mIdx];
    if(variants){
      const original=f.g;
      f.g=new BufferGeometry();
      f.g.boundingSphere=original.boundingSphere;
      variants.push({mesh:f.mesh,original,assembled:f.g});
      f.mesh.geometry=f.g;
    }
    let n=f.a.position.count;
    for(const c of cuts)n+=3*(c.subTris-1);
    cuts.sort((a,b)=>a.triIdx-b.triIdx);
    for(const [name,attr] of Object.entries(f.a)){
      const size=attr.itemSize,p=attr.array,q=new Float32Array(size*n);
      let i=0,j=0;
      for(const c of cuts){
        const start=c.triIdx*3*size;
        if(start>i){q.set(p.subarray(i,start),j);j+=start-i;}
        i=start+3*size;
        for(let s=0;s<c.subTris;s++){
          const bo=c.bOff+s*9;
          for(let v=0;v<3;v++){
            const w0=bary[bo+v*3],w1=bary[bo+v*3+1],w2=bary[bo+v*3+2];
            for(let k=0;k<size;k++)
              q[j++]=p[start+k]*w0+p[start+size+k]*w1+p[start+2*size+k]*w2;
          }
        }
      }
      q.set(p.subarray(i),j);
      f.g.setAttribute(name,new BufferAttribute(q,size));
    }
    f.a=f.g.attributes;
    stat.faces+=cuts.length;
  }
}

// Asynchronous background-worker version of fitSurfaces() for interactive browser boot.
// Returns immediately so the first frame renders without blocking 4-5 seconds, then
// runs every cohort + the assembled pass in a dedicated WASM Worker and applies cuts seamlessly.
export function fitSurfacesAsync(root){
  if(typeof Worker==='undefined')return fitSurfaces(root);
  const cohorts=new Map(),stat={overlaps:0,faces:0,variants:0};
  for(const group of root.children){
    const name=group.name,deck=name.split(' ')[0];
    const key=name==='Boat deck · sections'?'boat':
      name.endsWith(' structure')||name.endsWith(' surface')||name.endsWith(' · Finishes')||name.endsWith(' rails')?deck:name;
    group.traverse(o=>{
      if(!o.isMesh||o.material.polygonOffset||o.geometry.index)return;
      const trim=o.name.split(' · ').at(-1);
      if(o.material.alphaTest&&trim!=='scroll')return;
      const a=o.geometry.attributes;
      if(!a.color||a.position.itemSize!==3)return;
      let owner=o;
      while(owner!==group&&!owner.userData.independentSurfaces)owner=owner.parent;
      const independent=owner.userData.independentSurfaces;
      const id=independent?owner:o.isInstancedMesh?o.name.split(' · ')[0]:key;
      if(!cohorts.has(id))cohorts.set(id,[]);
      const rank=o.material.transparent||o.material.alphaTest?0:layer(trim);
      cohorts.get(id).push({independent,mesh:o,g:o.geometry,a,rank,changes:new Map(),offset:0});
    });
  }
  const variants=[];
  let isolatedState=false;
  stat.section=isolated=>{
    isolatedState=isolated;
    for(const {mesh,original,assembled} of variants)mesh.geometry=isolated?original:assembled;
  };
  const worker=new Worker(new URL('./surfaceWorker.js',import.meta.url),{type:'module'});
  let reqId=0;
  const runBatch=batch=>{
    let totalFloats=0;
    const counts=new Uint32Array(batch.length);
    const ranks=new Int32Array(batch.length);
    for(let i=0;i<batch.length;i++){
      const arr=batch[i].a.position.array;
      counts[i]=arr.length/9;
      ranks[i]=batch[i].rank;
      totalFloats+=arr.length;
    }
    if(!totalFloats)return Promise.resolve({overlaps:0,meta:new Uint32Array(0),bary:new Float32Array(0)});
    const positions=new Float32Array(totalFloats);
    let off=0;
    for(let i=0;i<batch.length;i++){
      const arr=batch[i].a.position.array;
      positions.set(arr,off);
      off+=arr.length;
    }
    const id=++reqId;
    return new Promise((res,rej)=>{
      const onMsg=ev=>{
        if(ev.data.id!==id)return;
        worker.removeEventListener('message',onMsg);
        if(ev.data.error)rej(Error(ev.data.error));
        else res(ev.data);
      };
      worker.addEventListener('message',onMsg);
      worker.postMessage({id,positions,counts,ranks},[positions.buffer,counts.buffer,ranks.buffer]);
    });
  };
  (async()=>{
    try{
      const assembled=[];
      for(const batch of cohorts.values()){
        const res=await runBatch(batch);
        applyWasmCuts(batch,res,stat,null);
        for(const f of batch){
          if(!f.independent&&!f.mesh.isInstancedMesh&&f.mesh.parent.parent===root)assembled.push(f);
        }
      }
      const res=await runBatch(assembled);
      applyWasmCuts(assembled,res,stat,variants);
      stat.variants=variants.length;
      if(isolatedState)stat.section(true);
    }catch(e){
      console.warn('Background fitSurfaces failed:',e);
    }finally{
      worker.terminate();
    }
  })();
  return stat;
}
