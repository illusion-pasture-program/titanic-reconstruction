import {height} from './structure.js';
import {wingLamp} from './weatherLights.js';
import {along,raise} from './batch.js';

const pi=Math.PI,rad=i=>i*pi/180;
const offset=([x,y,z],dx,dy=0,dz=0)=>[x+dx,y+dy,z+dz];

function face(batch,c,r,k,mode='X',segments=32){
  const circumference=Array.from({length:segments},(_,i)=>{
    const a=i/segments*2*pi;
    return [Math.cos(a),Math.sin(a)];
  });
  const transform=([u,v])=>mode==='X'?offset(c,0,r*u,r*v):mode==='Y'?offset(c,r*u,0,r*v):offset(c,r*u,r*v);
  batch.face(k,circumference.map(transform),1,circumference.map(([u,v])=>[.5+u*.5,.5+v*.5]),
    Array.from({length:segments-2},(_,i)=>[0,i+1,i+2]).flat());
}

export function wheel(batch,base,spokes=12){
  const hub=raise(base,1.08);
  batch.rod('brass',base,raise(base,.05),.25,16,.24,1,true);
  batch.rod('walnut',raise(base,.05),hub,.172,12,.086);
  batch.rod('brass',offset(hub,-.24),offset(hub,.24),.126,16,.126,1,true);
  const p=(r,t)=>offset(hub,-.185,r*Math.cos(t),r*Math.sin(t));
  for(let i=0;i<48;i++){
    const a=i*pi/24,b=a+pi/24;
    batch.rod('walnut',p(.499,a),p(.499,b),.046,7);
    batch.rod('brass',p(.476,a),p(.476,b),.013,5);
    if(i%(48/spokes))continue;
    batch.rod('oak',p(.12,a),p(.46,a),.03,8,.019);
    batch.rod('brass',p(.385,a),p(.422,a),.03,8);
    batch.rod('dark',p(.51,a),p(.633,a),.023,8,.033,1,true);
    batch.rod('brass',p(.624,a),p(.649,a),.033,8,.027,1,true);
  }
  batch.rod('iron',offset(hub,-.266),offset(hub,-.233),.084,12,.094,1,true);
}

export function binnacle(batch,p,small=false){
  const z=small?1.04:1.29;
  batch.rod('brass',p,raise(p,.09),.234,16,.204,1,true);
  batch.rod('walnut',p,raise(p,z-.2),.182,14,.143,1,true);
  for(const h of [.18,z-.35,z-.22])batch.rod('brass',raise(p,h),raise(p,h+.035),.196,16);
  const base=raise(p,z-.154);
  batch.rod('brass',raise(p,z-.25),base,.197,20,.234,1,true);
  face(batch,raise(base,.002),.192,'dial','Z');
  if(!small){
    let last;
    for(let j=0;j<=20;j++){
      const t=j*pi/20;
      const arc=Array.from({length:9},(_,i)=>{
        const a=i*pi/17;
        return offset(base,.24*Math.cos(a)*Math.sin(t),.24*Math.cos(a)*Math.cos(t),.24*Math.sin(a));
      });
      if(last)for(let i=1;i<arc.length;i++)batch.face('brass',[last[i-1],last[i],arc[i],arc[i-1]]);
      last=arc;
    }
  }
}

export function telegraph(batch,p){
  const c=raise(p,1.08);
  batch.rod('iron',p,raise(p,.043),.21,14,.204,1,true);
  batch.rod('white',raise(p,.043),c,.176,14,.071,1,true);
  batch.rod('brass',offset(c,0,-.14),offset(c,0,.14),.24,28,.24,1,true);
  for(const s of [-1,1]){
    const end=offset(c,0,.146*s);
    face(batch,end,.208,'dial','Y');
    batch.rod('brass',offset(end,0,.01*s),offset(end,0,.04*s),.054,10,.05,1,true);
    const a=rad(136),lever=offset(end,.314*Math.cos(a),.048*s,.314*Math.sin(a));
    batch.rod('brass',offset(end,0,.043*s),lever,.025,8,.014);
    batch.rod('dark',lever,offset(lever,-.092,0,.095),.031,9,.022,1,true);
  }
}

export function bridgeEquipment(batch,m,plan){
  const at=(x,y,h)=>[x,y,height(m,'boat',x,y)+h];
  for(const {kind,x,y} of plan.fittings){
    const p=at(x,y,0);
    if(kind==='wheel')wheel(batch,p);
    else if(kind==='telegraph')telegraph(batch,p);
    else binnacle(batch,p,kind==='pelorus');
  }
  for(const s of plan.screens){
    for(const [a,b] of [[s.from,s.corner],[s.corner,s.end]]){
      batch.beam('walnut',at(...a,1.055),at(...b,1.055),.135,.065);
      for(let j=0;j<5;j++){
        const q=along(a,b,j/5);
        batch.beam('paint',at(...q,0),at(...q,1.05),.073,.128);
      }
    }
  }
  for(const r of plan.cabs){
    const mid=r.side*12.66;
    const pts=[[r.a,mid],[r.b,mid],[r.b,r.y+r.side*r.h/2],[r.a,r.y+r.side*r.h/2]].map(p=>at(...p,0));
    batch.prism('teak',pts.map(p=>raise(p,-.14)),.146);
    batch.beam('paint',raise(pts[2],-.13),raise(pts[3],-.13),.087,.28);
    batch.box('white',r.x,r.y,height(m,'boat',r.x)+r.rise,.68,.82,.43);
    const q=wingLamp(m,r),lamp=[q.x,q.y,q.z-.115];
    batch.rod(q.kind,lamp,raise(lamp,.23),.17,12,.16,1,true);
  }
  const r=plan.bridge;
  for(let j=0;j<9;j++){
    const y=(j-4)*(r.h-.39)/9;
    batch.box('walnut',r.b-.041,y,height(m,'boat',r.b)+.135,.045,.61,.85);
    batch.rod('brass',at(r.b-.05,y,.59),at(r.b-.09,y,.59),.12,10,.115,1,true);
    batch.rod('pane',at(r.b-.085,y,.59),at(r.b-.096,y,.59),.094,10,.094,1,true);
  }
  for(const s of [-1,1]){
    const a=at(r.a,s*r.hi,r.rise-.14),b=at(r.b,s*r.hi,r.rise-.14);
    batch.beam('paint',a,b,.11,.22);
    batch.beam('white',a,at(r.a,s*r.hi,0),.12,.12);
  }
}

export function registerBridge(nav,m,plan){
  for(const t of plan.fittings){
    const z=height(m,'boat',t.x,t.y);
    if(t.kind==='wheel')nav.barrier([t.x-.18,t.y-.53],[t.x-.18,t.y+.53],z,z+1.67,t.kind,.16);
    else nav.barrier([t.x,t.y],[t.x,t.y],z,z+1.44,t.kind,.37);
  }
  for(const cab of plan.cabs){
    const ring=cab.ring.map(([x,y])=>[x,y,height(m,'boat',x,y)+.006]);
    nav.surface(ring,'boat','floor',cab.name);
  }
}
