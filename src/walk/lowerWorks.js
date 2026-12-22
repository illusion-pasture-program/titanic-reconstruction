import {cutWindings,landingSectors,guardHeight,guardPoint} from './crewWindings.js';
import {roundRail} from './curves.js';
import {raise,along} from './batch.js';
import {height,pairs} from './structure.js';
import {triangles} from './navigation.js';
import {tankTopZ} from '../ship/structures.js';

const d='tankTop';
export function spiralRuns(model){
  const {passage:q,spirals}=model.report;
  return spirals.map((flight,i)=>{
    const exit=q.exits[i],steps=[...flight,exit],poly=flight[0].polygon;
    // Recover the axis from two inner and outer radii of the signed wedges.
    const a=poly[0],r=poly.at(-1),s=i?-1:1;
    const radius=Math.hypot(r[0]-a[0],r[1]-a[1])+.055;
    const [x,y]=along(a,r,radius/(radius-.055));
    const polar=(p,f)=>[x+(p[0]-x)*f,y+(p[1]-y)*f];
    const path=steps.map(t=>[...polar(t.polygon[Math.floor(t.polygon.length/4)],.627),t.z]);
    const [u,v]=polar(a,.627);
    const [hx,hy]=polar(exit.polygon[5],1.354);
    const foot=[u,v-s*radius*1.21,q.floor],head=[hx,hy,height(model,'D',hx,hy)];
    const id='fire-spiral-'+(s>0?'port':'starboard');
    return {x,y,s,radius,steps,foot,head,id,path:[foot,[u,v-.142*s,q.floor],...path,head]};
  });
}

export function landings(model){
  model.houses.tankTop.runs=spiralRuns(model);
  for(const r of model.houses.tankTop.runs){
    r.gates=cutWindings(model,r);
    const {angle,at}=r.gates[0],exit=r.steps.at(-1).polygon;
    r.headGate={d:'D',at,angle,a:angle(exit[0]),b:angle(exit[exit.length/2-1])};
    landingSectors(r);
  }
}

function walls(model){
  const tank=model.houses.tankTop,{fire,throats}=tank;
  const faces=[...tank.stern.divisions];
  const wall=([x,y],[u,v],z,h)=>faces.push([[x,y,z],[u,v,z],[u,v,h],[x,y,h]]);
  for(const t of throats)for(const y of [t.lo,t.hi])wall([t.a,y],[t.b,y],tankTopZ(t.x),t.top);
  const {run,q,roof}=fire;
  const peak=height(model,'lowerOrlop',q.a+.51);
  for(const [j,[a,b]] of pairs(run).entries()){
    if(j===11||j===5||j===1||j===9)continue;
    wall(a,b,tankTopZ(a[0]),j>=3&&j<=7?peak:roof);
  }
  wall(run[3],run[8],roof,peak);
  return faces;
}

export function registerLower(model,nav){
  const tank=model.houses.tankTop,{fire}=tank;
  tank.faces=walls(model);
  for(const face of tank.faces)nav.panel(face,'Lower passage wall');
  nav.surface(fire.run,d,'floor',fire.route.id,fire.floor);
  nav.solid({a:fire.entry,b:fire.q.a,lo:-fire.q.w,hi:fire.q.w},tankTopZ(fire.entry)-.06,fire.floor-.03,fire.route.name);
  tank.runs??=spiralRuns(model);
  for(const r of tank.runs){
    nav.barrier([r.x,r.y],[r.x,r.y],fire.floor,r.head[2]+.9,r.id,.11);
    for(const {polygon,z} of r.steps)nav.surface(polygon,z<(fire.floor+r.head[2])/2?d:'D','step',r.id,z,d,'D');
  }
}
function slab(b,key,ring,z,h){
  const p=ring.map(([x,y])=>[x,y,z]),base=p.map(t=>raise(t,-h));
  const ix=triangles(p).flat();
  b.face(key,p,1,null,ix);b.face('steel',base,.83,null,ix);b.loft('iron',base,p);
}
function tunnel(b,x,u,y,w,z,h){
  for(const s of [-1,1]){
    const side=y+s*(w-.103);
    for(const j of [0,1]){
      b.rod(j?'brass':'iron',[x,side,h-.139-j*.191],[u,side,h-.139-j*.191],j?.043:.081);
    }
    b.beam('gunmetal',[x,side,z+.14],[u,side,z+.14],.064,.18);
  }
  const n=Math.ceil((u-x)/1.769);
  for(let j=0;j<n;j++){
    const a=x+(u-x)*(j+.5)/n;
    for(const s of [-1,1]){
      const side=y+s*(w-.039);
      b.box('steel',a,side,z,.081,.084,h-z,.74);
      for(let k=0;k<6;k++)b.rod('iron',[a,side,z+.21+.34*k],[a,side-s*.059,z+.21+.34*k],.017,6,.017,1,true);
    }
    b.box('gunmetal',a,y,h-.072,.082,w*2,.071);
    if(j%2===0){
      b.box('iron',a,y,h-.113,.211,.211,.066);
      b.rod('light',[a,y,h-.193],[a,y,h-.107],.078,12,.091,1,true);
    }
  }
}

// Cast nosing around a recessed field. Index the metal pattern to the
// individual casting, including the broad plates at the landings.
export function ironTread(b,{polygon,z,landing},x,y,below){
  const ring=polygon.map(([u,v])=>[u,v,z]);
  const base=ring.map(p=>raise(p,landing?-.048:-.035)),idx=triangles(ring).flat();
  b.face('iron',base,.8,null,idx.slice().reverse());
  b.loft('iron',base,ring);
  const first=ring[0],last=ring[ring.length/2-1];
  const theta=Math.atan2(first[1]-y,first[0]-x);
  const delta=Math.atan2(last[1]-y,last[0]-x)-theta;
  const arc=Math.atan2(Math.sin(delta),Math.cos(delta));
  const n=ring.length/2,axis=theta+arc/2,c=Math.cos(axis),s=Math.sin(axis);
  const field=ring.map(([u,v],i)=>{
    const outer=i<n,r=outer?Math.hypot(u-x,v-y)-.019:.095;
    const margin=Math.min(.011/r,Math.abs(arc)*.27)*Math.sign(arc);
    const t=(outer?i:ring.length-1-i)/(n-1);
    const a=theta+margin+(arc-2*margin)*t;
    return [x+r*Math.cos(a),y+r*Math.sin(a),z-.0015];
  });
  b.loft('gunmetal',ring,field);
  const uv=field.map(([u,v])=>[(u-x)*c+(v-y)*s,(v-y)*c-(u-x)*s]);
  b.face('treadIron',field,1,uv,triangles(field).flat());
  if(z>below)b.rod('gunmetal',[x,y,below],[x,y,z],.071,20,.071,1,false,true);
}

// One upright at each rising tread. Break the helix only at an actual
// landing and return its two ends to the corresponding deck posts.
function stairRail(b,model,r){
  const {steps,radius}=r;
  const gates=new Map(r.gates.map(g=>[g.d,g]));
  gates.set('D',r.headGate);
  const end=(gate,a)=>raise(guardPoint(model,r,gate,a),guardHeight);
  const at=(a,z)=>[...r.headGate.at(a,radius-.036),z];
  let path=[];
  for(const [j,t] of steps.entries()){
    if(t.landing){
      const g=gates.get(t.landing);
      const p=end(g,g.a);
      b.rod('gunmetal',path.at(-1),p,.021,12,.021,1,true,true);
      roundRail(b,'gunmetal',path,.021);
      path=[];
      continue;
    }
    const prev=steps[j-1],next=steps[j+1];
    const a=r.headGate.angle(t.polygon[0]),delta=r.headGate.angle(t.polygon[t.polygon.length/2-1])-a;
    const sweep=Math.atan2(Math.sin(delta),Math.cos(delta));
    const z=prev?.landing?end(gates.get(prev.landing),a)[2]:t.z+.88;
    const h=next.landing?end(gates.get(next.landing),a+sweep)[2]:next.z+.88;
    if(prev?.landing)b.rod('gunmetal',end(gates.get(prev.landing),a),at(a,z),.021,12,.021,1,true,true);
    const post=at(a,z);
    b.rod('iron',at(a,t.z-.026),post,.011,10,.011,1,false,true);
    b.rod('gunmetal',at(a,t.z-.003),at(a,t.z+.036),.019,10,.015,1,true,true);
    if(!path.length)path.push(post);
    for(let i=1;i<=6;i++)path.push(at(a+sweep*i/6,z+(h-z)*i/6));
  }
}
export function drawLower(b,model,windings=b){
  const tank=model.houses.tankTop,{fire,throats}=tank;
  for(const f of tank.faces)b.face('paint',f,[.56,.56,.87,.87]);
  const {q,entry,floor,roof}=fire;
  for(const t of throats){
    b.box('steel',(t.a+t.b)/2,t.y,t.top,t.b-t.a,t.hi-t.lo,.06);
    tunnel(b,t.a,t.b,t.y,t.hi-t.y,t.floor,t.top);
  }
  slab(b,'steel',fire.run,floor,.115);slab(b,'paint',fire.walk,roof+.075,.075);
  tunnel(b,entry,q.D,0,q.h,floor,roof);tunnel(b,q.D,q.a,0,q.w,floor,roof);
  // Both runs reach D. Keep them independent of the machinery cull.
  b=windings;
  for(const r of tank.runs){
    const {x,y,steps}=r;
    b.rod('gunmetal',[x,y,floor],[x,y,r.head[2]+.85],.057,16,.057,1,true);
    for(const [j,t] of steps.entries())ironTread(b,t,x,y,steps[j-1]?.z??floor);
    stairRail(b,model,r);
  }
}
