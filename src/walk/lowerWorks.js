import {cutWindings} from './crewWindings.js';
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
  for(const r of model.houses.tankTop.runs)r.gates=cutWindings(model,r);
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
  for(const t of fire.stairs)nav.surface(t.ring,d,'step',fire.route.id,t.z);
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
export function drawLower(b,model){
  const tank=model.houses.tankTop,{fire,throats}=tank;
  for(const f of tank.faces)b.face('paint',f,[.56,.56,.87,.87]);
  const {q,entry,floor,roof}=fire;
  for(const t of throats){
    b.box('steel',(t.a+t.b)/2,t.y,t.top,t.b-t.a,t.hi-t.lo,.06);
    tunnel(b,t.a,t.b,t.y,t.hi-t.y,tankTopZ(t.x),t.top);
  }
  slab(b,'steel',fire.run,floor,.115);slab(b,'paint',fire.walk,roof+.075,.075);
  for(const t of fire.stairs)slab(b,'gunmetal',t.ring,t.z,t.z-tankTopZ(entry));
  tunnel(b,entry,q.D,0,q.h,floor,roof);tunnel(b,q.D,q.a,0,q.w,floor,roof);
  for(const r of tank.runs){
    const {x,y,steps}=r;
    b.rod('gunmetal',[x,y,floor],[x,y,r.head[2]+.85],.057,16,.057,1,true);
    let prev;
    for(let j=0;j<=32;j++){
      const a=1.257+(Math.PI*2-1.257)*j/32;
      const p=[x+(r.radius+.076)*Math.cos(a),y+r.s*(r.radius+.076)*Math.sin(a),0];
      p[2]=height(model,'D',p[0],p[1])+.91;
      if(j%4===0)b.rod('iron',raise(p,-.96),p,.022);
      if(prev){
        b.rod('brass',prev,p,.032);
        b.rod('iron',raise(prev,-.411),raise(p,-.411),.017);
      }
      prev=p;
    }
    prev=null;
    for(const [j,t] of steps.entries()){
      slab(b,'steel',t.polygon,t.z,.035);
      const [u,v]=t.polygon[0];
      const end=[x+(u-x)*.937,y+(v-y)*.937,t.z+.81];
      const skip=r.gates.some(q=>Math.abs(q.h-t.z)<.561&&q.angle(end)>q.a-.23&&q.angle(end)<q.b+.21);
      if(!skip&&j%3===0)b.rod('iron',raise(end,-.817),end,.013);
      if(!skip&&prev)b.rod('brass',prev,end,.023);
      prev=skip?null:end;
      if(j%15===0&&j<steps.length-10)b.rod('light',[x,y,t.z+1.27],[x,y,t.z+1.38],.065,14);
    }
  }
}
