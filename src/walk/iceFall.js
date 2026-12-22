import * as T from 'three';
import {SHIP} from '../ship/shipDef.js';
import {levels} from '../ship/envelope.js';
import {line} from '../ship/floodHydro.js';
import {bergAt} from '../ship/manoeuvre.js';
import {iceMaterial} from './iceberg.js';

// Stage a few incidental foot contacts on existing passenger routes. No
// reassignment of individual passengers, destinations or boarding times.
function crossings(company){
  const hits=[];
  for(const p of company?.people??[]){
    if(!p.passenger||p.carrier||p.depart>400)continue;
    for(let i=1;i<p.at.length&&p.at[i]<400;i++){
      const k=i*4;
      if(levels[p.path[k+3]]!=='C'||p.path[k-4]<220000||p.path[k]>=220000)continue;
      const u=(p.path[k-4]-220000)/(p.path[k-4]-p.path[k]);
      const t=p.at[i-1]+u*(p.at[i]-p.at[i-1]);
      const q=company.planned(p,t);
      if(q.walk&&Math.abs(q.y+5.75)<.35)hits.push({t,x:q.x,y:q.y});
      break;
    }
  }
  return hits.sort((a,b)=>a.t-b.t);
}

export function iceShower(nav,geometry,company){
  const lip=[],pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),h=pos.getY(i),v=pos.getZ(i);
    if(h>13&&h<15&&v< -24.5&&Math.abs(u+11)<5)lip.push({u,h,v});
  }
  if(!lip.length)return [];
  let seed=1912;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pieces=[];
  function add(x,y,kick=Infinity){
    const ground=nav.at(x,y,'C');
    if(nav.reason(ground))return;
    const size=kick<Infinity?.088:.035+.21*rand()**3;
    const {u,h,v}=lip[Math.floor(rand()*lip.length)];
    const t=(bergAt(0).x+u-x-5-3*rand())/11.6;
    const b=bergAt(t),c=Math.cos(b.yaw),s=Math.sin(b.yaw);
    const startX=b.x+c*u+s*v,startY=-b.z+s*u-c*v;
    const z=ground.z+.58*size,drop=SHIP.draft+h-z;
    const vz=rand()*1.7-.48,flight=(vz+Math.sqrt(vz*vz+19.62*drop))/9.81;
    pieces.push({x,y,z,size,startX,startY,drop,t,flight,kick,spin:rand()*6,slide:rand()*.55});
  }
  for(let i=0;i<175;i++)add(209.8+8.8*rand(),-11.65+4.6*rand()**2);
  const hit=crossings(company)[0];
  if(hit)add(hit.x-.12,hit.y-.1,hit.t);
  return pieces;
}

// Closed-form flight, rebound and slide keep backwards seeks repeatable.
export function pieceAt(p,t){
  if(t<p.t)return null;
  const u=Math.min(1,(t-p.t)/p.flight),a=Math.max(0,t-p.t-p.flight);
  const slide=Math.max(0,1-a/.67)**2;
  const bounce=Math.min(1,a/.37),kick=Math.max(0,Math.min(1,(t-p.kick)/.77));
  const roll=kick*(2-kick);
  return {
    x:p.x+(p.startX-p.x-p.slide)*(1-u)+p.slide*slide-.79*roll,
    y:p.y+(p.startY-p.y+.21)*(1-u)-.21*slide-1.35*roll,
    z:p.z+p.drop*(1-u)+4.905*p.flight**2*u*(1-u)+.43*bounce*(1-bounce)+.62*kick*(1-kick),
    angle:p.spin*(u-slide*.25)+4*roll
  };
}

export function deckIce(root,nav,geometry){
  // Rough fracture planes and a crushed underside. Sample the same
  // volume as the parent berg at a different offset on every piece.
  const chip=new T.IcosahedronGeometry(1,2),xyz=chip.attributes.position;
  const access=new T.BufferAttribute(new Float32Array(2*xyz.count),2);
  for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i);
    const r=1+.14*Math.sin(6*x+4*y+2*z)+.09*Math.sin(11*y-4*x+8*z);
    xyz.setXYZ(i,x*r,Math.min(.58+.24*x,y*r),Math.max(-.72,Math.min(.51+.41*x-.24*y,z*r)));
    access.setXY(i,.82+.16*z,.58+.38*z);
  }
  chip.setAttribute('iceExposure',access);
  chip.computeVertexNormals();
  const mesh=new T.InstancedMesh(chip,iceMaterial(),176);
  mesh.material.emissive.setHex(0x0c1622);
  mesh.name='Starboard forewell · broken ice';
  mesh.visible=false;
  root.add(mesh);
  const transform=new T.Object3D();
  let pieces,previous;
  return (flood,mode)=>{
    const t=flood?.pose?.time;
    mesh.visible=!!flood?.collision&&t>0&&(mode==='outside'||mode==='walk');
    if(!mesh.visible)return;
    pieces??=iceShower(nav,geometry,flood.company);
    const kick=pieces.at(-1)?.kick??Infinity;
    const key=t<5||t>=kick&&t<kick+1||t>7000?t:t<kick?5:500;
    if(previous===key)return;
    previous=key;
    let n=0;
    for(const p of pieces){
      const q=pieceAt(p,t);
      if(!q||line(flood.pose,q.x,q.y)>q.z+p.size)continue;
      transform.position.set(q.x,q.y,q.z);
      transform.rotation.set(.19*Math.sin(q.angle),.21*Math.cos(q.angle),q.angle);
      transform.scale.set(p.size*(1+.46*p.slide),p.size*(.58+.64*p.slide),p.size*.78);
      transform.updateMatrix();
      mesh.setMatrixAt(n++,transform.matrix);
    }
    mesh.count=n;
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
  };
}
