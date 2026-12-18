import {mid} from '../ship/floodHydro.js';
import {frontRadius,atTime} from '../ship/hydraulicRun.js';
import {inside} from '../ship/partitions.js';

// Refine a control volume into floor triangles only when it gets wet.
// A node owns a third of each incident triangle's porous area. Recover
// one gravity datum by integrating clipped depths, including the moving
// front. The high-resolution field always spends exactly the cell load.
function refine(c,source){
  const nodes=[],indices=[],keys=new Map();
  function vertex(f,x,y){
    const key=Math.round(x*1e5)+'/'+Math.round(y*1e5);
    if(keys.has(key))return keys.get(key);
    const bed=f.crown||f.throat||f.shaft?f.bed:(f.s.z(x,y)??f.bed-f.lift)+f.lift;
    const item=f.room?.furnishings?.find(t=>x>t.a&&x<t.b&&y>t.lo&&y<t.hi&&inside([x,y],t.ring));
    const solid=item&&/wardrobe|cabinet|sorting|luggage|mailbags|chest|boxes/.test(item.kind);
    const i=nodes.length;
    nodes.push({x,y,bed,w:0,space:solid?.35:item?.87:1,depth:0,z:0,
      distance:Math.hypot(x-source.x,y-source.y)*(solid?1.36:item?1.05:1)});
    keys.set(key,i);return i;
  }
  function triangle(i,j,k,perm){
    const a=nodes[i],b=nodes[j],c=nodes[k];
    const w=((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))*perm/6;
    if(w<=1e-12)return;
    a.w+=w*a.space;b.w+=w*b.space;c.w+=w*c.space;indices.push(i,j,k);
  }
  const pitch=c.area>16?.44:.23;
  for(const f of c.faces){
    const nx=Math.ceil((f.b-f.a)/pitch),ny=Math.ceil(Math.max(f.hi-f.lo,f.hi1-f.lo1)/pitch);
    let prev;
    for(let i=0;i<=nx;i++){
      const u=i/nx,x=f.a+u*(f.b-f.a),l=f.lo+(f.lo1-f.lo)*u,h=f.hi+(f.hi1-f.hi)*u,row=[];
      for(let j=0;j<=ny;j++){
        row.push(vertex(f,x,l+(h-l)*j/ny));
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
    return {e,weights};
  });
  return {nodes,indices,kernels,source,volume:0};
}

export function floodField(map,run){
  const cache=new Map();
  let pose;
  let past=[],tick=-1;
  function state(i,film=false){
    const c=map.cells[i],v=pose.load(i);
    const damp=film&&pose.time>run.birth[i]+1;
    if(!c||v<=1e-10&&(!damp||!past.some(p=>p.load(i)>1e-6)))return null;
    let patch=cache.get(i);
    if(!patch){
      patch=refine(c,map.links[run.parent[i]]);
      cache.set(i,patch);
    }
    if(patch.pose===pose&&(!damp||patch.film===tick))return patch;
    // A dry floor retains a sheen where a previous front actually passed.
    // Sample the recorded solution on fixed ticks even after a time jump.
    if(damp&&patch.film!==tick){
      for(const t of patch.nodes)t.damp=0;
      for(const [j,p] of past.entries()){
        const q=p.load(i);
        if(q<=1e-6)continue;
        recover(patch,c,p,q);
        for(const t of patch.nodes)if(t.depth>.003)t.damp=Math.max(t.damp,j?.45:1);
      }
      patch.film=tick;
    }
    recover(patch,c,pose,v);
    if(!damp){patch.film=-1;for(const t of patch.nodes)t.damp=0;}
    patch.pose=pose;
    const {nodes}=patch;
    for(const {e,weights} of patch.kernels){
      const rate=pose.discharge(e.i);
      if(Math.abs(rate)<1e-6)continue;
      const u=Math.max(-2,Math.min(2,rate/(e.width*(.06+v/c.area))));
      const strength=(e.kind==='floor'?.16:e.vertical?.28:.47)*u;
      for(let j=0;j<nodes.length;j++){
        const t=nodes[j],w=strength*weights[j];
        t.ux+=e.nx*w;t.uy+=e.ny*w;
        t.energy=Math.max(t.energy,Math.abs(w));
      }
    }
    return patch;
  }
  function recover(patch,c,pose,v){
    const {nodes}=patch,age=pose.time-run.birth[c.i]+run.dt;
    const radius=frontRadius(age,v/c.area),speed=Math.min(.58,.115+v/c.area);
    let bed=0;
    for(const t of nodes){
      const tilt=pose.sx*(t.x-mid)+pose.sy*t.y;
      const reach=age>14?0:Math.max(0,t.distance-radius)*speed;
      t.base=t.bed-tilt+reach;
      bed+=t.w*t.base;
    }
    let level=(v+bed)/c.area;
    // Newton on the piecewise linear wet area approaches from above.
    for(let iter=0;iter<30;iter++){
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
    Object.assign(patch,{level,radius,speed,age,volume:v});
  }
  function levelAt(c,x,y,bed){
    const p=state(c.i);
    if(!p||p.volume<=1e-10)return -60;
    const distance=Math.hypot(x-p.source.x,y-p.source.y);
    const z=p.level+pose.sx*(x-mid)+pose.sy*y-(p.age>14?0:Math.max(0,distance-p.radius)*p.speed);
    return z>bed?z:-60;
  }
  function face(d,x,y,z){
    const f=map.locate(d,x,y);
    if(f?.shaft&&z>f.top)return map.crowns.find(t=>x>=t.a&&x<=t.b&&Math.abs(y)<=t.hi)??f;
    return f;
  }
  const bedAt=(f,x,y)=>f.shaft||f.throat||f.crown?f.bed:(f.s.z(x,y)??f.bed-f.lift)+f.lift;
  function water(d,x,y,z){
    let f=face(d,x,y,z);
    if(!f)return -60;
    let level=levelAt(f.cell,x,y,bedAt(f,x,y));
    // Keep the same water column on a climb. Only a real cut at this
    // point can carry a full lower cell into the next storey.
    while(pose.load(f.cell.i)>=.975*f.cell.cap){
      const through=f.cell.edges.find(e=>e.vertical&&!e.lid&&e.a===f.cell.i&&pose.load(e.b)>0&&
        map.locate(map.cells[e.b].d,x,y)?.cell.i===e.b);
      if(!through)break;
      f=map.locate(map.cells[through.b].d,x,y);
      const above=levelAt(f.cell,x,y,bedAt(f,x,y));
      if(above<0)break;
      level=above;
    }
    return level;
  }
  return {state,water,face,bedAt,levelAt,seek(p){
    pose=p;
    const k=Math.floor(p.time);
    if(tick!==k){tick=k;past=[atTime(run,k-1),atTime(run,k-12)];}
  }};
}
