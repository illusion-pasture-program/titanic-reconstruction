import {inside} from '../ship/partitions.js';
import {height} from './structure.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

const turn=Math.PI/2;
const defaultOffset=.088;
// Distance from the pin axis to the centre of the 42 mm leaf.
export const hingeThrow=.027;
export function doorPoint(t,f,r=t.span){
  const a=t.bearing+t.travel*f*t.sign;
  return [t.x+r*Math.cos(a)+t.sign*hingeThrow*Math.sin(a),
    t.y+r*Math.sin(a)-t.sign*hingeThrow*Math.cos(a)];
}

// Only identified cabin numbers can enter the signwriter's alphabet.
// The numbered rows used to index unlabelled accommodation are not names.
function plate(o){
  const r=o.owner;
  if(!/^cabin-[a-e]-\d+$/.test(r.id))return;
  if(o.shared.length>1&&!o.shared.some(id=>/passage|entrance|lobby|hall|corridor/.test(id)))return;
  return r.name.match(/\b[A-E]-\d+\b/)?.[0];
}
export function frameOf(o,level){
  const {owner:r,width:w,p,q}=o;
  const dx=(q[0]-p[0])/w,dy=(q[1]-p[1])/w;
  if(!(w>.415&&Math.abs(Math.hypot(dx,dy)-1)<1e-6))
    throw new LayoutConflict(r.id+'/door','XY','Inconsistent jambs');
  const cx=(q[0]+p[0])*.5,cy=(q[1]+p[1])*.5;
  const hand=inside([cx-.017*dy,cy+.017*dx],r.ring)?1:-1;
  const z=level(cx,cy),dz=Math.abs(level(...p)-level(...q));
  return {o,id:r.id,d:r.d,cx,cy,dx,dy,hand,z,dz,width:w,label:plate(o)};
}

// A quarter sweep inward is the first choice. A connecting door can
// swing into the adjoining room. Never borrow free space in the alley.
export function candidate(frame,hinge,reverse=false){
  const {o,dx,dy,hand,width,cy,cx}=frame;
  const offset=o.hingeSetback??defaultOffset;
  const span=width-offset-.059;
  if(!(offset>=hingeThrow&&span>.26))throw new LayoutConflict(frame.id+'/hinge','XY','Jamb leaves no working leaf');
  const dir=hand*(reverse?-1:1);
  return {...frame,offset,x:cx-dx*hinge*(width/2-offset),y:cy-dy*hinge*(width/2-offset),
    span,hinge,reverse,travel:turn,bearing:Math.atan2(dy*hinge,dx*hinge),sign:dir*hinge,
    nx:-dir*dy,ny:dir*dx,room:o.owner};
}

function intersects(t,x,y,gap){
  const u=x-t.x,v=y-t.y;
  return u*t.nx+v*t.ny>=-gap-hingeThrow&&t.hinge*(u*t.dx+v*t.dy)>=-gap&&
    u*u+v*v<(Math.hypot(t.span,hingeThrow)+gap)**2;
}
export function swept(t,obstructed,level,neighbours=[]){
  const {span,z,o,dz}=t;
  const samples=Math.ceil(span/.046),arcs=Math.ceil(t.travel*span/.052);
  const bottom=z-.025;
  const pivot=obstructed(t.x,t.y,bottom,.054,.029,o.height-.039);
  if(pivot)return {hit:pivot};
  const near=neighbours.filter(e=>Math.hypot(e.x-t.x,e.y-t.y)<span+e.span+.161);
  let top=z+dz/2;
  const stepAngle=t.sign*t.travel/arcs;
  const stepR=span/samples;
  const knobR=span*.879;
  const tx=t.x,ty=t.y,hThrow=t.sign*hingeThrow;
  const hObs=o.height-.039;
  for(let i=arcs;i>=0;i--){
    const angle=t.bearing+i*stepAngle;
    const ca=Math.cos(angle),sa=Math.sin(angle);
    const kx=tx+knobR*ca+hThrow*sa,ky=ty+knobR*sa-hThrow*ca;
    const hit1=obstructed(kx+.081*sa,ky-.081*ca,z+.873,0,.038,.217);
    if(hit1)return {hit:hit1};
    const hit2=obstructed(kx-.081*sa,ky+.081*ca,z+.873,0,.038,.217);
    if(hit2)return {hit:hit2};
    for(let j=samples;j>=1;j--){
      const r=j*stepR;
      const x=tx+r*ca+hThrow*sa,y=ty+r*sa-hThrow*ca;
      const gap=j===samples||j===1?.026:.049;
      const hit=obstructed(x,y,bottom,.054,gap,hObs);
      if(hit)return {hit};
      for(let ni=0;ni<near.length;ni++)if(intersects(near[ni],x,y,gap+.055))return {hit:near[ni].id+'/swing'};
      if(j===samples||i===arcs||i===0){
        const h=level(x,y);
        if(Math.abs(h-z)>.077)return {hit:'step'};
        if(h>top)top=h;
      }
    }
  }
  const low=top+.024;
  return {low,h:z+o.height-.05-dz/2-low};
}

export function doorStudy(model,nav){
  const frames=[],leaves=[],unresolved=[],passages=[];
  for(const plan of Object.values(model.houses)){
    const bank=[];
    for(const o of plan.openings){
      if(o.type!=='door')continue;
      if(o.fidley||o.sill||o.height<1.81||o.width>1.1||o.width<.514||plan.d==='orlop'){
        passages.push(o);continue;
      }
      const r=o.owner;
      const level=(x,y)=>height(model,plan.d,x,y,r.x)+(r.floorRise??0);
      const frame=frameOf(o,level);
      frames.push(frame);
      const near=bank.filter(t=>Math.abs(t.cx-frame.cx)<2.45&&Math.abs(t.cy-frame.cy)<2.45);
      const trials=[],hits=[];
      for(const reverse of o.outward?[true]:[false,true]){
        if(!o.outward&&reverse&&(trials.length||o.shared.length<2))break;
        if(!o.outward&&reverse&&o.shared.some(id=>id!==r.id&&/passage|lobby|entrance/.test(id)))break;
        for(const hinge of o.hinge?[o.hinge]:[-1,1]){
          const t=candidate(frame,hinge,reverse);
          let check=swept(t,nav.blocked,level,near);
          if(check.hit&&t.span>.43){
            // A short stop keeps the knob off a return or wardrobe.
            t.travel=turn*85/90;
            check=swept(t,nav.blocked,level,near);
          }
          if(check.hit){hits.push(check.hit);continue;}
          const [x,y]=doorPoint(t,1);
          // Prefer the side nearest the corner, leaving the room centre open.
          const score=Math.hypot(x-r.x,y-r.y)+(t.travel===turn?.17:0);
          trials.push({...t,...check,score});
        }
      }
      // A nearby door can have two valid hands. Do not let the first
      // locally preferred hand strand a later connecting door. Recheck
      // both sweeps and commit the pair only if both are clear.
      if(!trials.length&&!o.hinge&&hits.some(hit=>hit.endsWith('/swing'))){
        retry:for(const neighbour of near){
          if(neighbour.o.hinge)continue;
          if(!hits.includes(neighbour.id+'/swing'))continue;
          const other=neighbour.room;
          const floor=(x,y)=>height(model,plan.d,x,y,other.x)+(other.floorRise??0);
          const prior=bank.filter(t=>t!==neighbour&&Math.hypot(t.cx-neighbour.cx,t.cy-neighbour.cy)<2.45);
          const alternate=candidate(frameOf(neighbour.o,floor),-neighbour.hinge,neighbour.reverse);
          const changed=swept(alternate,nav.blocked,floor,prior);
          if(changed.hit)continue;
          for(const hinge of [-1,1]){
            const next=candidate(frame,hinge);
            const check=swept(next,nav.blocked,level,near.map(t=>t===neighbour?alternate:t));
            if(check.hit||swept(alternate,nav.blocked,floor,[next]).hit)continue;
            Object.assign(neighbour,alternate,changed);
            trials.push({...next,...check,score:0});
            break retry;
          }
        }
      }
      if(!trials.length){unresolved.push({...frame,hits});continue;}
      const best=trials.sort((a,b)=>b.score-a.score)[0];
      leaves.push(best);bank.push(best);
    }
  }
  const signs=new Map();
  for(const f of frames){
    if(!f.label)continue;
    const old=signs.get(f.label);
    if(!old||old.width<f.width)signs.set(f.label,f);
  }
  for(const plan of Object.values(model.houses)){
    plan.joinery={leaves:leaves.filter(t=>t.d===plan.d),unresolved:unresolved.filter(t=>t.d===plan.d),
      signs:[...signs.values()].filter(t=>t.d===plan.d)};
  }
  return {frames,leaves,unresolved,passages,signs:[...signs.values()]};
}
