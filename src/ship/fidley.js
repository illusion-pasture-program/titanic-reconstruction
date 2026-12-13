// Wilding 19919-20 distinguishes the passage connection from the upper
// escape. Neither a connected pair of door symbols nor a common casing
// footprint is enough to declare the lower stokehold route walkable.
import {Box3,Triangle,Vector3} from 'three';
import {LayoutConflict} from './relativeLayout.js';
import {inside} from './partitions.js';
import {elevation} from './escapeStudy.js';

function requireFit(v,id,axis,message){
  if(!v)throw new LayoutConflict('Fidley '+id,axis,message);
}
const V=p=>new Vector3(...p);
const cross=(a,b,i,v)=>a.map((n,k)=>n+(b[k]-n)*(v-a[i])/(b[i]-a[i]));
function clip(ring,i,v,s){
  const out=[];
  for(let k=0;k<ring.length;k++){
    const a=ring[k],b=ring[(k+1)%ring.length];
    const u=(a[i]-v)*s>=0,w=(b[i]-v)*s>=0;
    if(u)out.push(a);
    if(u!==w)out.push(cross(a,b,i,v));
  }
  return out;
}
function aperture(face,{x,y,z}){
  if(!face.every(t=>Math.abs(t[1]-y)<.00001)||
    face.every(t=>t[0]<x-.34)||face.every(t=>t[0]>x+.34)||face.every(t=>t[2]>=z+1.918))return [face];
  const out=[];
  for(const [i,v,s] of [[0,x-.34,1],[0,x+.34,-1],[2,z+1.918,-1]]){
    const rest=clip(face,i,v,-s);
    for(let j=2;j<rest.length;j++)out.push([rest[0],rest[j-1],rest[j]]);
    face=clip(face,i,v,s);
  }
  return out;
}

// E comes from the accepted six swings. Plate VI gives four X readings
// for the after pair, no Y reading. The remaining offsets and Boat exits
// are hypotheses relative to the fitted fan trunk edges.
export function fidleyAxes(m){
  const axes=[];
  for(const group of m.study.cases.filter(t=>t.routes))for(const [i,r] of group.routes.entries()){
    const s=i?-1:1,room=r.room,n=4-Math.ceil(room/2);
    const a=group.core[i][0];
    const upper=group.detail[i]?.x??a+s*.255;
    const lower=group.detail[i+2]?.x??a+s*1.026;
    const y=r.slices.find(t=>t.deck==='E').hi,x=r.door[0];
    const z=elevation(m.ship,'E',x,y);
    const exit=lower+s*.804;
    const door={x,y,z},id='fidley-'+room;
    requireFit(Math.abs(y-r.door[1])<.04,id,'Y','Casing and E swing no longer agree');
    requireFit(s*(lower-upper)>.65&&s*(lower-upper)<1.1,id,'X','Ladder return needs a clear bay');
    requireFit([lower,upper,exit,x].every(t=>t>r.a+.4&&t<r.b-.4),id,'X','Escape leaves its boiler room');
    axes.push({id,room,n,door,lower,upper,exit,s,measured:!!group.detail.length});
  }
  return axes;
}

const box=(a,b)=>new Box3().setFromPoints([V(a),V(b)]);
function faces(m){
  const data=[];
  function add(id,list){
    for(const f of list)for(let i=2;i<f.length;i++){
      const t=new Triangle(V(f[0]),V(f[i-1]),V(f[i]));
      data.push({t,id,b:new Box3().setFromPoints([t.a,t.b,t.c])});
    }
  }
  for(const s of m.ship.spans.filter(s=>s.name==='Boilers'||s.name.startsWith('Uptake'))){
    add(s.from+' casing',s.walls);add(s.from+' trunk',s.trunks);
  }
  for(const f of m.ship.floors)if(['E','D','C','B','A','boat'].includes(f.d))add(f.d+' deck',f.faces);
  for(const t of m.houses.tankTop.plant.ducts){
    add('Uptake '+t.n,t.faces);add('Flue '+t.n,t.pipe.faces);
  }
  return data;
}
const clash=(data,b)=>data.find(t=>t.b.intersectsBox(b)&&b.intersectsTriangle(t.t));
export function compileFidleys(m,axes){
  // Cut only the actual port side, preserving the rake at the header.
  // No changes to any of the signed triangles or the deck registration.
  m.ship={...m.ship,spans:m.ship.spans.map(t=>{
    if(t.from!=='E'||t.name!=='Boilers')return t;
    const walls=axes.reduce((w,r)=>w.flatMap(f=>aperture(f,r.door)),t.walls);
    return {...t,walls};
  })};
  const data=faces(m);
  return axes.map(t=>{
    const {id,door:{x,y,z},exit,s,upper,lower}=t;
    const lane=y-.314;
    const {boat}=m.houses;
    const gate=boat.openings.find(o=>o.fidley===t.room);
    const rise=Math.max(0,...boat.platforms.filter(f=>inside([exit,y+.386],f.ring)).map(f=>f.rise));
    requireFit(gate&&Math.abs(gate.centre-exit)<.001,id,'X','Lost upper doorway');
    gate.sill=rise;
    gate.height=Math.min(1.935,gate.owner.rise-rise-.127);
    requireFit(gate.height>1.8,id,'Z','No headroom at upper door');
    const top=elevation(m.ship,'boat',exit,y)+rise;
    const foot=[x+(t.room===5?.082:0),y+1.231,z],head=[exit,y+.386,top];
    // Stand the grating above the cap of the D fan return.
    const h1=elevation(m.ship,'C',upper,lane)+.105,h2=elevation(m.ship,'A',upper,lane);
    const levels=[z,h1,h2,top],ladder=[lower,upper,lower];
    const path=[foot,[foot[0],y+.386,z],[foot[0],lane,z]];
    const runs=[],floors=[];
    for(let i=0;i<3;i++){
      const u=ladder[i],a=levels[i],b=levels[i+1];
      const n=Math.ceil((b-a)/.298);
      requireFit(b-a>2.2&&(b-a)/n>.236,id,'Z','Inadequate ladder rise');
      path.push([u,lane,a],[u,lane,b]);
      runs.push({x:u,y:y-.105,a,b,n,d:['E','C','A'][i]});
    }
    path.push([exit,lane,top],head);
    for(let i=0;i<4;i++){
      const a=[foot[0],lower,upper,lower][i],b=[lower,upper,lower,exit][i];
      const end=a+Math.sign(b-a)*.298;
      const left=!i?Math.min(a,b)-.31:a<b?end:b-.285;
      const right=!i?Math.max(a,b)+.31:a<b?b+.285:end;
      floors.push({d:['E','C','A','boat'][i],a:left,b:right,lo:y-.598,hi:y,z:levels[i]});
    }
    const local=data.filter(v=>v.b.max.x>=Math.min(...path.map(p=>p[0]))-.6&&v.b.min.x<=Math.max(...path.map(p=>p[0]))+.6&&v.b.max.y>lane-.36);
    const bounds=[];
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      const c=box(a,b);
      c.min.x-=.191;c.max.x+=.191;c.min.y-=.193;c.max.y+=.193;
      c.min.z+=.052;c.max.z+=1.775;
      const hit=clash(local,c);
      requireFit(!hit,id,'XYZ','Climbing clearance at leg '+i+' intersects '+hit?.id);
      bounds.push(c);
    }
    for(const r of runs){
      const hit=clash(local,box([r.x-.262,r.y-.04,r.a+.031],[r.x+.262,r.y+.04,r.b+.541]));
      requireFit(!hit,id,'XYZ','Ladder at '+r.d+' intersects '+hit?.id);
    }
    for(const f of floors){
      const hit=clash(local,box([f.a,f.lo,f.z-.058],[f.b,f.hi-.031,f.z+.002]));
      requireFit(!hit,id,'XYZ','Landing at '+f.d+' intersects '+hit?.id);
    }
    const under=clash(local,box([x-.2,lane-.2,8],[x+.2,lane+.2,z]));
    return {...t,foot,head,path,floors,runs,bounds,under:under?.id};
  });
}
