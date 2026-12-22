import * as T from 'three';
import {inside} from '../ship/partitions.js';
import {unit,ramp} from '../ship/services.js';
import {moveSolid} from './navigation.js';

// Estimated displacement draft (m), dry sliding coefficient and short
// drift distance (m). Excludes fixed swivels and fitted furniture.
// The compiled mailbag pairs and luggage stacks move as assemblies.
const properties=new Map();
for(const [kinds,trial] of [
  ['host spindle rose armchair salonChair suiteSideChair gymChair shieldChair',[.37,.154,1.05]],
  ['palmChair cane wickerArm wickerSide recliner',[.245,.121,1.27]],
  ['luggage',[.48,.19,1.42]],['mailbags',[.41,.24,1.12]],
  ['basket sacks tubs',[.29,.23,.82]],['plant posy',[.46,.177,.58]]
])for(const k of kinds.split(' '))properties.set(k,trial);
export const looseItem=q=>properties.has(q.kind)&&!q.support&&!q.exposed;

// Short-range, seekable approximation. Resolve gravity against normal
// reaction reduced by buoyancy. Integrate horizontal drag over a short
// window and bound the resulting excursion by actual wall clearances.
export function displacement(q,pose,water,flow,ceiling){
  const [draft,friction,reach]=properties.get(q.kind);
  const depth=Math.max(0,water-q.z),wet=unit(depth/.065);
  const buoyancy=unit(depth/draft),free=ramp((depth-draft)/.19);
  const slope=Math.hypot(pose.sx,pose.sy);
  const resist=friction*(1-.45*wet)*(1-buoyancy);
  const accel=9.81*Math.max(0,slope-resist)/Math.hypot(1,slope);
  const slide=accel*.5*(1-free)/Math.max(.001,slope);
  const seed=q.x*7.127+q.y*1.67;
  const bob=free*(.014*Math.sin(2.8*pose.time+seed)+.008*Math.sin(4.8*pose.time+seed));
  const dx=pose.sx*slide+free*(flow.x+.075*Math.cos(seed+pose.time*.55));
  const dy=pose.sy*slide+free*(flow.y+.065*Math.sin(seed-pose.time*.61));
  const scale=Math.min(1,reach/Math.max(.001,Math.hypot(dx,dy)));
  return {dx:dx*scale,dy:dy*scale,free,lift:Math.max(0,Math.min(depth-draft+bob,ceiling-q.z-q.height-.08))};
}

function overlap(q,other,x,y){
  const s=.008;
  return q.b+x>other.a+s&&q.a+x<other.b-s&&q.hi+y>other.lo+s&&q.lo+y<other.hi-s;
}
function constraints(room,q){
  const neighbours=(room.furnishings??[]).filter(other=>other!==q&&other.id!==q.id&&
    q.b+1.5>other.a&&q.a-1.5<other.b&&q.hi+1.5>other.lo&&q.lo-1.5<other.hi&&!overlap(q,other,0,0));
  return (dx,dy)=>{
    const clear=t=>{
      for(const [x,y] of q.ring)if(!inside([x+t*dx,y+t*dy],room.ring))return false;
      for(const other of neighbours)if(overlap(q,other,t*dx*(looseItem(other)?2:1),t*dy*(looseItem(other)?2:1)))return false;
      return true;
    };
    const n=Math.ceil(Math.hypot(dx,dy)*9);
    for(let i=1;i<=n;i++)if(!clear(i/n)){
      let a=(i-1)/n,b=i/n;
      for(let j=0;j<4;j++){const m=(a+b)/2;if(clear(m))a=m;else b=m;}
      return a;
    }
    return 1;
  };
}

export function driftField(map,run,field){
  const cached=new WeakMap();
  return function drift(q){
    let spot=cached.get(q);
    if(!spot){
      const f=field.face(q.d,q.x,q.y,q.z);
      if(!f?.room||!f.room.ring)return;
      spot={c:f.cell,f,ceiling:f.roof?.z(q.x,q.y)??f.top};
      cached.set(q,spot);
    }
    const {c,ceiling}=spot,pose=field.pose;
    const wet=pose.load(c.i)>1e-6;
    if(!wet&&Math.hypot(pose.sx,pose.sy)<properties.get(q.kind)[1])return;
    const water=wet?field.water(q.d,q.x,q.y,q.z):-60;
    const flow={x:0,y:0};
    if(water>q.z){
      // Integrate recent signed flux through actual apertures. Interpolate
      // between seconds to keep long time jumps and backwards seeks stable.
      const u=pose.time/run.dt,k=Math.floor(u);
      for(const e of c.edges){
        const j=run.channels[e.i];
        if(j<0||e.vertical)continue;
        let v=0;
        for(let i=0;i<8&&i<=k;i++){
          const f=run.frames[k-i],g=run.frames[k-i+1]??f;
          v+=((f.rates[j]??0)*(1-u+k)+(g.rates[j]??0)*(u-k))/(1+i*.18);
        }
        const d=v/(e.width*Math.max(.18,water-e.sill));
        flow.x+=e.nx*d;flow.y+=e.ny*d;
      }
    }
    const step=displacement(q,pose,water,flow,ceiling);
    if(!(step.lift||step.dx||step.dy))return;
    spot.clip??=constraints(spot.f.room,q);
    const fraction=spot.clip(step.dx,step.dy);
    const dx=fraction*step.dx,dy=fraction*step.dy;
    const f=field.face(q.d,q.x+dx,q.y+dy,q.z);
    if(!f||f.hole||f.room!==spot.f.room)return;
    const rise=field.bedAt(f,q.x+dx,q.y+dy)-field.bedAt(spot.f,q.x,q.y);
    const dz=step.lift?step.lift+step.free*(dx*pose.sx+dy*pose.sy):rise;
    return {dx,dy,dz:Math.max(rise,dz),free:step.free};
  };
}

// Only the active room's nearby instances are animated. No new scene
// objects, draw calls or per-frame rebuild of static instance lists.
export function looseContents(){
  const nearby=[];
  const rotation=new T.Matrix4(),m=new T.Matrix4(),axis=new T.Vector3(0,0,1),normal=new T.Vector3(),qRot=new T.Quaternion();
  let previous;
  function clear(){
    for(const {q,dirty} of nearby)if(dirty)moveSolid(q,0,0,0);
    nearby.length=0;previous=null;
  }
  function add(q,parts,j,base){
    if(looseItem(q))nearby.push({q,parts,j,base,dirty:false});
  }
  function update(flood,eye){
    const pose=flood?.pose;
    if(previous===pose)return;
    previous=pose;
    for(const item of nearby){
      const {q,parts,j,base}=item;
      const step=pose&&Math.abs(q.z-eye.y)<5&&Math.abs(q.x-eye.x)<19&&Math.abs(q.y+eye.z)<16&&flood.drift?.(q);
      if(!step&&!item.dirty)continue;
      item.dirty=!!step;
      m.copy(base);
      if(step){
        const {dx,dy,dz,free}=step;
        if(free){
          normal.set(-pose.sx*free,-pose.sy*free,1).normalize();
          qRot.setFromUnitVectors(axis,normal);
          m.premultiply(rotation.makeRotationFromQuaternion(qRot));
        }
        m.setPosition(q.x+dx,q.y+dy,base.elements[14]+dz);
        moveSolid(q,dx,dy,dz);
      }else moveSolid(q,0,0,0);
      for(const part of parts){
        part.setMatrixAt(j,m);part.instanceMatrix.needsUpdate=true;
      }
    }
  }
  return {clear,add,update,nearby};
}
