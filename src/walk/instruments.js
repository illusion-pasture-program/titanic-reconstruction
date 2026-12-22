import {height} from './structure.js';
import {wingLamp} from './weatherLights.js';
import {along,raise} from './batch.js';
import {sweep,moulding} from './curves.js';

const pi=Math.PI,rad=i=>i*pi/180;
const offset=([x,y,z],dx,dy=0,dz=0)=>[x+dx,y+dy,z+dz];

// Spend segments on the silhouette of the large fittings. The highlights
// interpolate over the original material batches, even on the small spokes.
function turned(batch,key,a,b,r,n,end=r,shade=1,cap=false){
  const segments=Math.max(n,r>=.18?56:r>=.1?36:16);
  batch.rod(key,a,b,r,segments,end,shade,cap,true);
}

function face(batch,c,r,k,mode='X',segments=56){
  const circumference=Array.from({length:segments},(_,i)=>{
    const a=i/segments*2*pi;
    return [Math.cos(a),Math.sin(a)];
  });
  const transform=([u,v])=>mode==='X'?offset(c,0,r*u,r*v):mode==='Y'?offset(c,r*u,0,r*v):offset(c,r*u,r*v);
  batch.face(k,circumference.map(transform),1,circumference.map(([u,v])=>[.5+u*.5,.5+v*.5]),
    Array.from({length:segments-2},(_,i)=>[0,i+1,i+2]).flat());
}

export function wheel(batch,base,spokes=12,moving=batch){
  const hub=raise(base,1.08);
  turned(batch,'brass',base,raise(base,.05),.25,16,.24,1,true);
  turned(batch,'walnut',raise(base,.05),hub,.172,12,.086);
  turned(batch,'brass',offset(hub,-.24),offset(hub,.24),.126,64,.126,1,true);
  batch=moving;
  const p=(r,t)=>offset(hub,-.185,r*Math.cos(t),r*Math.sin(t));
  const ring=(a,r,h)=>offset(p(r,a),h);
  sweep(batch,'walnut',ring,.499,moulding(.092,.074,.012),true);
  for(const side of [-1,1]){
    sweep(batch,'brass',(a,r,h)=>ring(a,r,h+side*.038),.479,moulding(.015,.005,.0015),true);
  }
  for(let i=0;i<spokes;i++){
    const a=i*2*pi/spokes;
    turned(batch,'oak',p(.12,a),p(.46,a),.03,16,.019);
    turned(batch,'brass',p(.385,a),p(.422,a),.03,24,.03,1,true);
    turned(batch,'dark',p(.51,a),p(.625,a),.023,24,.033);
    turned(batch,'brass',p(.624,a),p(.649,a),.033,24,.027,1,true);
  }
  turned(batch,'iron',offset(hub,-.266),offset(hub,-.233),.084,64,.094,1,true);
}

export function binnacle(batch,p,small=false){
  const z=small?1.04:1.29;
  turned(batch,'brass',p,raise(p,.09),.234,16,.204,1,true);
  turned(batch,'walnut',p,raise(p,z-.2),.182,14,.143,1,true);
  for(const h of [.18,z-.35,z-.22]){
    const r=.194-.039*h/(z-.2);
    turned(batch,'brass',raise(p,h),raise(p,h+.035),r,16,r,1,true);
  }
  const base=raise(p,z-.154);
  turned(batch,'brass',raise(p,z-.25),base,.197,20,.234,1,true);
  face(batch,raise(base,.002),.192,'dial','Z');
  if(!small){
    const slices=28,steps=14;
    let last;
    for(let j=0;j<=slices;j++){
      const t=j*pi/slices;
      const arc=Array.from({length:steps+1},(_,i)=>{
        const a=i*pi/(2*steps);
        return [Math.cos(a)*Math.sin(t),Math.cos(a)*Math.cos(t),Math.sin(a)];
      });
      if(last)for(let i=1;i<=steps;i++){
        const ns=[last[i-1],last[i],arc[i-1]];
        if(i<steps)ns.splice(2,0,arc[i]);
        batch.face('brass',ns.map(n=>base.map((v,k)=>v+.24*n[k])),1,null,null,null,ns);
      }
      last=arc;
    }
  }
}

export function telegraph(batch,p,moving=batch){
  const c=raise(p,1.08);
  turned(batch,'iron',p,raise(p,.043),.21,14,.204,1,true);
  turned(batch,'white',raise(p,.043),c,.176,14,.071,1,true);
  turned(batch,'brass',offset(c,0,-.14),offset(c,0,.14),.24,28,.24,1,true);
  for(const s of [-1,1]){
    const end=offset(c,0,.146*s);
    face(batch,end,.208,'dial','Y');
    turned(batch,'brass',offset(end,0,.01*s),offset(end,0,.04*s),.054,10,.05,1,true);
    const a=rad(moving===batch&&s===1?135:45),lever=offset(end,.314*Math.cos(a),.048*s,.314*Math.sin(a));
    turned(moving,'brass',offset(end,0,.043*s),lever,.025,8,.014);
    turned(moving,'dark',lever,offset(lever,0,0,.126),.029,12,.023,1,true);
  }
}

export function bridgeEquipment(batch,m,plan,joint=()=>batch){
  const at=(x,y,h)=>[x,y,height(m,'boat',x,y)+h];
  for(const {kind,x,y} of plan.fittings){
    const p=at(x,y,0);
    if(kind==='wheel')wheel(batch,p,12,joint(kind,raise(p,1.08)));
    else if(kind==='telegraph')telegraph(batch,p,Math.abs(y)>2?joint(kind,raise(p,1.08)):batch);
    else if(kind==='wingStand'){
      turned(batch,'black',p,raise(p,.125),.178,18,.113,1,true);
      turned(batch,'iron',raise(p,.125),raise(p,1.34),.096,14,.063);
      turned(batch,'brass',raise(p,1.32),raise(p,1.375),.101,20,.127,1,true);
      batch.box('dark',...raise(p,1.376),.418,.369,.051);
      batch.box('paint',...raise(p,1.428),.359,.311,.004,.72);
    }else binnacle(batch,p);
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
    turned(batch,q.kind,lamp,raise(lamp,.23),.17,12,.16,1,true);
  }
  const r=plan.bridge;
  // Narrow supports at either side of the helm. Recheck the lateral
  // gap from the port wing before changing the return or wheel position.
  const helm=plan.fittings.find(t=>t.kind==='wheel'&&t.x>r.a);
  for(const s of [-1,1]){
    const a=at(helm.x-.26,s*.961,0);
    turned(batch,'paint',a,raise(a,r.rise-.062),.034,12);
    for(const h of [0,r.rise-.211])turned(batch,'iron',raise(a,h),raise(a,h+.108),.052,12);
  }
  for(let j=0;j<9;j++){
    const y=(j-4)*(r.h-.39)/9;
    batch.box('walnut',r.b-.041,y,height(m,'boat',r.b)+.135,.045,.61,.85);
    turned(batch,'brass',at(r.b-.05,y,.59),at(r.b-.09,y,.59),.12,10,.115,1,true);
    turned(batch,'pane',at(r.b-.085,y,.59),at(r.b-.096,y,.59),.094,10,.094,1,true);
  }
  for(const s of [-1,1]){
    const y=s*r.hi;
    const a=at(r.a,y,r.rise-.14),b=at(r.b,y,r.rise-.14);
    batch.beam('paint',a,b,.11,.22);
    batch.beam('white',a,at(r.a,y,0),.12,.12);
    const start=plan.walls.find(w=>w.owner===r&&w.axis==='X'&&w.p[1]===y).p[0];
    batch.beam('white',at(start,y,0),at(start,y,r.rise-.126),.087,.116);
    batch.beam('white',at(r.a,y,r.rise),at(r.b+.141,y,r.rise),.215,.08);
  }
  batch.beam('white',at(r.b+.073,r.lo,r.rise),at(r.b+.073,r.hi,r.rise),.14,.081);
}

export function registerBridge(nav,m,plan){
  for(const t of plan.fittings){
    const z=height(m,'boat',t.x,t.y);
    if(t.kind==='wheel')nav.barrier([t.x-.18,t.y-.53],[t.x-.18,t.y+.53],z,z+1.67,t.kind,.16);
    else nav.barrier([t.x,t.y],[t.x,t.y],z,z+1.44,t.kind,.37);
  }
  const helm=plan.fittings.find(t=>t.kind==='wheel'&&t.x>plan.bridge.a);
  for(const y of [-.961,.961]){
    const p=[helm.x-.26,y],z=height(m,'boat',...p);
    nav.barrier(p,p,z,z+plan.bridge.rise,'Bridge post',.034);
  }
  for(const cab of plan.cabs){
    const ring=cab.ring.map(([x,y])=>[x,y,height(m,'boat',x,y)+.006]);
    nav.surface(ring,'boat','floor',cab.name);
  }
}
