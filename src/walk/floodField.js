import {waterFrame,patchHead} from './waterFrame.js';
import {mid} from '../ship/floodHydro.js';
import {frontRadius,atTime} from '../ship/hydraulicRun.js';
import {inside} from '../ship/partitions.js';

// Refine a control volume into floor triangles only when it gets wet.
// A node owns a third of each incident triangle's porous area. Recover
// one gravity datum by integrating clipped depths, including the moving
// front. The high-resolution field always spends exactly the cell load.
function refine(c,source,pitch){
  const nodes=[],indices=[],keys=new Map();
  function vertex(f,x,y){
    const key=Math.round(x*1e5)+'/'+Math.round(y*1e5);
    // Sweep faces use the chord between sections. The continuous hull
    // can be several millimetres beyond it amidships and at the turns.
    const u=(x-f.a)/(f.b-f.a);
    const edge=f.edge<0?f.lo+(f.lo1-f.lo)*u:f.hi+(f.hi1-f.hi)*u;
    const shell=f.edge&&!f.weather&&Math.abs(y-edge)<.00001?f.edge:0;
    if(keys.has(key)){
      const j=keys.get(key);
      if(shell)nodes[j].shell=shell;
      return j;
    }
    const bed=f.crown||f.throat||f.shaft?f.bed:(f.s.z(x,y)??f.bed-f.lift)+f.lift;
    const item=f.room?.furnishings?.find(t=>x>t.a&&x<t.b&&y>t.lo&&y<t.hi&&inside([x,y],t.ring));
    const solid=item&&/wardrobe|cabinet|sorting|luggage|mailbags|chest|boxes/.test(item.kind);
    const i=nodes.length;
    const ceiling=f.roof&&!f.throat&&!f.shaft?(f.roof.z(x,y)??f.top)-.024:Infinity;
    nodes.push({x,y,bed,shell,ceiling,w:0,space:solid?.35:item?.87:1,depth:0,z:0,base:0,damp:0,energy:0,ux:0,uy:0,
      distance:Math.hypot(x-source.x,y-source.y)*(solid?1.36:item?1.05:1)});
    keys.set(key,i);return i;
  }
  function triangle(i,j,k,perm){
    const a=nodes[i],b=nodes[j],c=nodes[k];
    const w=((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))*perm/6;
    if(w<=1e-12)return;
    a.w+=w*a.space;b.w+=w*b.space;c.w+=w*c.space;indices.push(i,j,k);
  }
  // Put exact jamb cuts on both meshes. Otherwise the last interpolation
  // interval can run behind the wall, leaving a wedge as the door opens.
  const doors=c.edges.filter(e=>e.kind==='door');
  function divide(n,cuts){
    const points=Array.from({length:n+1},(_,i)=>i/n);
    for(const u of cuts)if(u>0&&u<1&&points.every(t=>Math.abs(t-u)>1e-6))points.push(u);
    return points.sort((a,b)=>a-b);
  }
  for(const f of c.faces){
    const nx=Math.ceil((f.b-f.a)/pitch),ny=Math.ceil(Math.max(f.hi-f.lo,f.hi1-f.lo1)/pitch);
    const xs=[],ys=[];
    for(const e of doors){
      if(e.nx){
        const left=Math.abs(e.x-f.a)<1e-5;
        if(!left&&Math.abs(e.x-f.b)>1e-5)continue;
        const lo=left?f.lo:f.lo1,hi=left?f.hi:f.hi1;
        for(const end of [-.5,.5])ys.push((e.y+end*e.width-lo)/(hi-lo));
      }else if(Math.abs(e.y-f.lo)<1e-5||Math.abs(e.y-f.hi)<1e-5){
        for(const end of [-.5,.5])xs.push((e.x+end*e.width-f.a)/(f.b-f.a));
      }
    }
    const rows=divide(ny,ys);
    let prev;
    for(const u of divide(nx,xs)){
      const x=f.a+u*(f.b-f.a),l=f.lo+(f.lo1-f.lo)*u,h=f.hi+(f.hi1-f.hi)*u,row=[];
      for(let j=0;j<rows.length;j++){
        row.push(vertex(f,x,l+(h-l)*rows[j]));
        if(!prev||!j)continue;
        triangle(prev[j-1],row[j-1],row[j],f.perm);
        triangle(prev[j-1],row[j],prev[j],f.perm);
      }
      prev=row;
    }
  }
  const area=nodes.reduce((v,t)=>v+t.w,0);
  for(const t of nodes)t.w*=c.area/area;
  // A falling sheet excites the water near the lip. Transmitting its
  // peak velocity to every corner makes the whole room break into foam.
  const kernels=c.edges.map(e=>{
    const weights=Float32Array.from(nodes,t=>{
      const dx=t.x-e.x,dy=t.y-e.y;
      const side=Math.max(0,Math.abs(dx*e.ny-dy*e.nx)-e.width*.5);
      const d=e.vertical?dx*dx+dy*dy:side*side+(dx*e.nx+dy*e.ny)**2;
      return Math.exp(-d*(e.kind==='floor'?.65:2.8));
    });
    // Skip the tail below float precision on a metre-scale wave.
    const ids=[];
    for(let j=0;j<weights.length;j++)if(weights[j]>1e-8)ids.push(j);
    return {e,weights,ids:Uint32Array.from(ids)};
  });
  return {nodes,indices,kernels,source,pitch,volume:0};
}

export function floodField(map,run,leaves){
  const cache=new Map();
  let pose;
  let past=[],tick=-1;
  function state(i,film=false){
    const c=map.cells[i],v=pose.load(i);
    const damp=film&&pose.time>run.birth[i]+1;
    if(!c||v<=1e-10&&(!damp||!past.some(p=>p.load(i)>1e-6)))return null;
    let patch=cache.get(i);
    // Resolve a travelling edge on the wet side. The volume inversion
    // below is the same at both resolutions. Deep pools can stay coarse.
    const shore=v>0&&v<.86*c.area&&c.area<60&&c.edges.some(e=>e.kind==='floor');
    const pitch=shore?(c.weather||c.waterway||v<.14*c.area?.125:.22):c.area>16?.44:.23;
    if(patch?.pitch!==pitch){
      patch=refine(c,map.links[run.parent[i]],pitch);
      cache.set(i,patch);
    }
    if(patch.pose===pose&&patch.revision===leaves?.revision&&(!damp||patch.film===tick))return patch;
    recover(patch,c,pose,v);
    // A dry floor retains a sheen where a previous front actually passed.
    // Sample the recorded solution on fixed ticks even after a time jump.
    if(damp&&patch.low>=.001)patch.film=tick;
    if(damp&&patch.film!==tick&&patch.low<.001){
      for(const t of patch.nodes)t.damp=0;
      for(const [j,p] of past.entries()){
        const q=p.load(i);
        if(q<=1e-6)continue;
        recover(patch,c,p,q);
        for(const t of patch.nodes)if(t.depth>.003)t.damp=Math.max(t.damp,j?.45:1);
      }
      patch.film=tick;
      recover(patch,c,pose,v);
    }
    if(!damp){patch.film=-1;for(const t of patch.nodes)t.damp=0;}
    patch.pose=pose;patch.revision=leaves?.revision;
    const {nodes}=patch;
    for(const {e,weights,ids} of patch.kernels){
      const rate=pose.discharge(e.i)*(leaves?.fraction(e)??1);
      if(Math.abs(rate)<1e-6)continue;
      const u=Math.max(-2,Math.min(2,rate/(e.width*(.06+v/c.area))));
      const strength=(e.kind==='floor'?.16:e.vertical?.28:.47)*u;
      for(let k=0;k<ids.length;k++){
        const j=ids[k],t=nodes[j],w=strength*weights[j];
        t.ux+=e.nx*w;t.uy+=e.ny*w;
        t.energy=Math.max(t.energy,Math.abs(w));
      }
    }
    return patch;
  }
  function recover(patch,c,pose,v){
    const {nodes}=patch,age=pose.time-run.birth[c.i]+run.dt;
    const radius=frontRadius(age,v/c.area),speed=Math.min(.58,.115+v/c.area);
    let bed=0,crest=-Infinity;
    for(const t of nodes){
      const tilt=pose.sx*(t.x-mid)+pose.sy*t.y;
      const reach=age>14?0:Math.max(0,t.distance-radius)*speed;
      t.base=t.bed-tilt+reach;
      bed+=t.w*t.base;crest=Math.max(crest,t.base);
    }
    let level=(v+bed)/c.area;
    // Newton on the piecewise linear wet area approaches from above.
    for(let iter=0;level<crest&&iter<30;iter++){
      let volume=0,area=0;
      for(const t of nodes)if(level>t.base){volume+=t.w*(level-t.base);area+=t.w;}
      if(!area||Math.abs(volume-v)<1e-9)break;
      level+=(v-volume)/area;
    }
    for(const t of nodes){
      t.depth=v>0?Math.max(0,level-t.base):0;
      t.z=t.bed+t.depth;
      t.energy=t.ux=t.uy=0;
    }
    Object.assign(patch,{level,radius,speed,age,volume:v,low:level-crest});
  }
  function levelAt(c,x,y,bed){
    const p=state(c.i);
    if(!p||p.volume<=1e-10)return -60;
    const z=patchHead(p,pose,x,y);
    return z>bed?z:-60;
  }
  function face(d,x,y,z){
    const f=map.locate(d,x,y);
    // The foot support stays on the upper deck halfway down an
    // exterior flight. Only fall through missing coverage to a real
    // uncovered face. Never sample through an intervening roof.
    if(!f){
      const lower={boat:'A',A:'B',B:'C'}[d];
      const deck=lower&&map.locate(lower,x,y);
      if(deck?.weather&&z>=deck.bed-.12)return deck;
    }
    if(f?.shaft&&z>f.top)return map.crowns.find(t=>x>=t.a&&x<=t.b&&Math.abs(y)<=t.hi)??f;
    return f;
  }
  const bedAt=(f,x,y)=>f.shaft||f.throat||f.crown?f.bed:(f.s.z(x,y)??f.bed-f.lift)+f.lift;
  const field={state,face,bedAt,levelAt,get pose(){return pose;},seek(p){
    pose=p;
    const k=Math.floor(p.time);
    if(tick!==k){tick=k;past=[atTime(run,k-1),atTime(run,k-12)];}
  }};
  const surface=waterFrame(map,run,field,leaves);
  return Object.assign(field,surface);
}
