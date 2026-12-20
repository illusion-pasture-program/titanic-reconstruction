import {along,raise,polygon} from './batch.js';
import {height} from './structure.js';
import {turned,oval} from './cabinetry.js';
import {framed} from './finishes.js';
import {mitredRun,roundRail} from './curves.js';
import {Vector3} from 'three';

const tau=Math.PI*2;
const sides=[-1,1];
const row=(x,y,z,h)=>[x,y,z+h];
function screen(b,p,q,u=0,v=1){
  // Openwork follows the slope but keeps the uprights vertical.
  const base=.125,top=.797;
  b.face('scroll',[raise(p,base),raise(q,base),raise(q,top),raise(p,top)],1,[[u,0],[v,0],[v,1],[u,1]]);
}

function carvedPost(b,p,size=.216,column=false){
  const [x,y,z]=p;
  b.box('walnut',x,y,z-.041,size,size,.941);
  for(const [h,w,k] of [[0,1.38,'dark'],[.073,1.24,'oak'],[.13,1.12,'walnut'],[.723,1.1,'dark'],
    [.78,1.22,'oak'],[.833,1.37,'walnut'],[.91,1.13,'dark']]){
    if(column&&h>.9)continue;
    b.box(k,x,y,z+h,size*w,size*w,.071);
  }
  for(const s of sides){
    b.box('oak',x+s*size*.51,y,z+.191,.013,size*.66,.477);
    b.box('oak',x,y+s*size*.51,z+.191,size*.66,.013,.477);
    b.box('walnut',x+s*size*.53,y,z+.212,.018,size*.49,.433);
    b.box('walnut',x,y+s*size*.53,z+.212,size*.49,.018,.433);
  }
}
export function handrails(f,onEdge){
  const [x,y]=f.start,dx=f.finish[0]-x,dy=f.finish[1]-y;
  const transverse=Math.abs(dy)>Math.abs(dx);
  const treads=f.treads;
  const lines=[[],[]];
  treads.forEach((t,i)=>{
    const z=t.z;
    const front=t.polygon.length>4?t.polygon.slice(0,17):t.polygon.filter(([u,v],j,p)=>{
      const value=([a,b])=>(a-x)*dx+(b-y)*dy;
      return value([u,v])<Math.min(...p.map(value))+.0001;
    });
    if(front.length!==2&&front.length!==17)throw Error(c.name+' · stair edge');
    const pts=front.map(([u,v])=>[u,v,z-.008]);
    onEdge?.(pts);
    const first=pts[0],last=pts.at(-1);
    const ends=first[transverse?0:1]<last[transverse?0:1]?[first,last]:[last,first];
    for(const [j,a] of ends.entries())lines[j].push(a);
  });
  for(const points of lines){
    const last=points.at(-1),length=Math.hypot(dx,dy);
    const run=((f.finish[0]-last[0])*dx+(f.finish[1]-last[1])*dy)/length;
    const top=[last[0]+run*dx/length,last[1]+run*dy/length,f.hi];
    points.push(top);
  }
  return lines;
}

// Ease the change of pitch into the landing. Trim each side of a bend
// within its own tread so adjacent fillets can never cross.
export function railPath(line){
  const path=[line[0]];
  for(let i=1;i<line.length-1;i++){
    const p=line[i],a=line[i-1],b=line[i+1];
    const v=new Vector3(...p),before=v.clone().sub(new Vector3(...a)),after=new Vector3(...b).sub(v);
    const length=Math.min(.19,.48*before.length(),.48*after.length());
    if(!length)continue;
    const bend=before.angleTo(after);
    if(bend<.01){path.push(p);continue;}
    const start=along(p,a,length/before.length()),end=along(p,b,length/after.length());
    const steps=Math.ceil(bend/.075);
    for(let j=0;j<=steps;j++){
      const t=j/steps;
      path.push(along(along(start,p,t),along(p,end,t),t));
    }
  }
  path.push(line.at(-1));
  return path;
}

function rail(b,path){
  // A continuous rounded crown over a rebated foot. The section stays
  // plumb, and distance along the timber drives the grain through bends.
  const profile=[[-.055,.77],[.055,.77],[.055,.805],[.044,.815],
    ...Array.from({length:13},(_,i)=>[.063*Math.cos(i*Math.PI/12),.824+.066*Math.sin(i*Math.PI/12)]),
    [-.044,.815]];
  let prev,prevNormals,distance=0;
  for(const [i,p] of path.entries()){
    const a=path[i-1]??p,c=path[i+1]??p;
    const left=new Vector3(a[1]-c[1],c[0]-a[0],0).normalize();
    const ring=profile.map(([r,h])=>[p[0]+left.x*r,p[1]+left.y*r,p[2]+h]);
    const tangent=new Vector3(...c).sub(new Vector3(...a));
    const normals=Array.from({length:13},(_,j)=>{
      const angle=j*Math.PI/12;
      const across=left.clone().multiplyScalar(-.063*Math.sin(angle));
      across.z=.066*Math.cos(angle);
      return across.cross(tangent).normalize().toArray();
    });
    if(prev){
      const next=distance+Math.hypot(...p.map((v,j)=>v-a[j]));
      let v=0;
      for(let j=0;j<profile.length;j++){
        const k=(j+1)%profile.length,end=v+Math.hypot(profile[j][0]-profile[k][0],profile[j][1]-profile[k][1]);
        const smooth=j>=4&&j<16?[prevNormals[j-4],prevNormals[k-4],normals[k-4],normals[j-4]]:null;
        b.face(j<3||k===0?'oak':'walnut',[prev[j],prev[k],ring[k],ring[j]],1,
          [[distance,v],[distance,end],[next,end],[next,v]],null,null,smooth);
        v=end;
      }
      distance=next;
    }
    prev=ring;
    prevNormals=normals;
  }
}

export function flightDetail(b,line,terminal){
  const path=railPath(line);
  rail(b,path);
  if(terminal)carvedPost(b,line.at(-1),.189);
  const lengths=line.map((p,i)=>i?Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0);
  const len=lengths.reduce((a,c)=>a+c,0);
  let u=0;
  carvedPost(b,line[0]);
  for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],v=u+lengths[i]/len*Math.max(1,Math.round(len/.677));
    screen(b,p,q,u,v);
    b.beam('walnut',raise(p,.082),raise(q,.082),.12,.076);
    b.beam('dark',raise(p,-.148),raise(q,-.148),.086,.079);
    u=v;
  }
}

function panel(b,x,width,z,h){
  const w=width*.5;
  b.box('oak',x+.011,0,z,.041,width,h,1,0,[0,0,1]);
  const line=(a,c,u,v,k='walnut')=>b.beam(k,[x-.027,a,z+u],[x-.027,c,z+v],.043,.041);
  for(const y of [-w,-w/3,w/3,w])line(y,y,0,h);
  for(const u of [.114,h-.084])line(-w,w,u,u);
  for(const s of [-2,0,2]){
    const a=(s-1)*w/3+.081,c=(s+1)*w/3-.081;
    if(c<=a)continue;
    for(const y of [a,c])line(y,y,.183,h-.162,'walnut');
    for(const u of [.183,h-.162])line(a,c,u,u,'walnut');
    b.box('walnut',x-.009,(a+c)/2,z+.203,.014,c-a-.028,h-.386,1.17,0,[0,0,1]);
  }
}

function clock(b,x,z){
  const origin=x-.161;
  const pt=(y,h,dx=0)=>[origin+dx,y,z+h];
  const cover=(k,x,w,h,d,t)=>b.box(k,origin+x,0,z+h,d,w,t);
  cover('dark',.058,1.79,.39,.126,2.13);
  cover('walnut',.02,1.67,.52,.091,1.971);
  framed(b,'relief',pt(.707,.744,-.056),pt(-.707,.744,-.056),1.595,'oak',.061);
  for(const s of sides){
    const y=s*.817;
    turned(b,'walnut',origin-.073,y,z,[[.466,.142],[.567,.117],[.63,.088],[2.244,.07],[2.339,.111],[2.452,.119]],12);
    for(const t of [.61,2.31,2.403])
      b.rod('brass',pt(y,t,-.078),pt(y,t+.023,-.078),.116,10);
  }
  for(const [k,z,w,h,d] of [['oak',.389,1.934,.069,.278],['walnut',.47,1.87,.067,.282],
    ['walnut',.666,1.615,.078,.217],['oak',2.406,1.96,.045,.31],['walnut',2.459,1.92,.071,.305]])
    cover(k,-.027,w,z,d,h);
  for(const a of [.72,.86,.91]){
    let prev;
    for(let i=0;i<=22;i++){
      const t=i*Math.PI/22;
      const p=pt(a*Math.cos(t),2.51+.72*a*Math.sin(t),-.092);
      if(i){
        b.beam(a===.86?'dark':'oak',prev,p,.062,.092);
        if(a===.72)b.face('walnut',[prev,p,pt(0,2.51,-.091)]);
      }
      prev=p;
    }
  }
  for(let j=0;j<19;j++){
    const a=Math.PI*j/18;
    const tip=pt(.65*Math.cos(a),2.55+.421*Math.sin(a),-.147);
    b.rod('oak',pt(0,2.53,-.147),tip,.026,7,.044);
  }
  const face=1.572;
  b.rod('dark',pt(0,face,-.055),pt(0,face,-.205),.365,40,.366,1,true);
  b.rod('brass',pt(0,face,-.193),pt(0,face,-.233),.352,40,.335,1,true);
  dial(b,pt(0,face,-.236),.316);
}
function dial(b,[x,y,z],r){
  const circle=polygon(0,0,0,r,r,44);
  b.face('clock',circle.map(([u,v])=>[x,y-u,z+v]),1,
    circle.map(([u,v])=>[.5+.5*u/r,.5+.5*v/r]),
    Array.from({length:42},(_,i)=>[0,i+1,i+2]).flat());
}
function pilaster(b,p,h){
  const [x,y,z]=p;
  carvedPost(b,p,.255,true);
  turned(b,'walnut',x,y,z,[[.83,.179],[.94,.18],[1,.161],[1.066,.122],[h-.24,.105],
    [h-.21,.14],[h-.192,.147],[h-.164,.132],[h-.12,.18],[h,.211]],16);
  for(const k of [1.042,h-.221,h-.104])b.rod('brass',row(x,y,z,k),row(x,y,z,k+.021),.149,16);
  b.box('walnut',x,y,z+h-.067,.42,.42,.114);
}

function guard(b,m,d,line,posts){
  const pts=line.map(([x,y,z])=>[x,y,z??height(m,d,x,y)]);
  let u=0;
  for(let i=1;i<pts.length;i++){
    const p=pts[i-1],q=pts[i],len=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if(len<1e-5)continue;
    const v=u+len/.721;
    screen(b,p,q,u,v);
    for(let j=0;j<Math.ceil(len/1.25);j++){
      if(len<.31&&i%8!==0)continue;
      const t=along(p,q,j/Math.ceil(len/1.25));
      b.rod('iron',t,raise(t,.84),.027);
    }
    u=v;
  }
  mitredRun(b,'walnut',pts,.131,.29);
  mitredRun(b,'oak',pts.map(p=>raise(p,-.131)),.19,.083);
  mitredRun(b,'walnut',pts.map(p=>raise(p,.806)),.136,.079);
  roundRail(b,'dark',pts.map(p=>raise(p,.866)),.053,20);
  for(const i of [0,line.length-1])if(!posts.has(line[i]))carvedPost(b,pts[i],.189);
}

export function grandFeatures(model){
  const halls=[];
  for(const c of model.report.climbs){
    if(c.flights.length!==3||!['grand','aftGrand'].includes(c.name))continue;
    const {name,from,to:d,z}=c;
    const hole=model.ship.floors.find(f=>f.d===d).holes.find(t=>t.name===name);
    const first=c.flights[0],x=first.finish[0];
    const w=hole.hi;
    const rail=hole.brow&&!hole.seat?[[x,w],...hole.outline.slice(hole.brow.length+3),...hole.outline.slice(0,hole.brow.length+1),[x,-w]]:null;
    const runs=rail?[rail]:sides.map(s=>[[x,s*w],[(hole.seat?hole.brow.at(-1)[0]:hole.a)+.076,s*w]]);
    const posts=sides.flatMap(s=>[[first.start[0]+.531,s*(w+.143)],[x,s*(w+.143)]]);
    const next=model.report.climbs.find(q=>q.name===name&&q.from===d);
    const limit=next?next.z-.116:height(model,'boat',hole.b,0)+(d==='boat'?model.houses.boat.grand.rise-.126:-.144);
    halls.push({c,d,from,hole,runs,posts,z,limit,x,top:d==='boat',back:hole.b,first});
  }
  for(const hall of halls){
    // A well with another rise above it shares the next rise's columns.
    // Join its guard to the actual newel on that side of the first tread.
    const next=halls.find(h=>h.from===hall.d&&h.c.name===hall.c.name);
    hall.shared=new Set();
    if(!next)continue;
    const starts=handrails(next.first);
    hall.runs=sides.flatMap((s,i)=>{
      const [near,far]=next.posts.slice(i*2,i*2+2),start=starts[i][0];
      for(const p of [near,far,start])hall.shared.add(p);
      return [[far,near],[near,start]];
    });
  }
  return halls;
}

export function registerGrand(m,nav){
  for(const {d,from,runs,posts,hole,z,limit,back,top,c} of m.halls){
    for(const f of c.flights)for(const line of handrails(f))for(let i=1;i<line.length;i++){
      const p=line[i-1],q=line[i];
      nav.barrier(p,q,p[2]-.11,q[2]+.86,'Grand flight rail',.132);
    }
    for(const line of runs)for(let j=1;j<line.length;j++){
      const p=line[j-1],q=line[j],h=height(m,d,p[0],p[1]);
      nav.barrier(p.slice(0,2),q.slice(0,2),h-.115,(q[2]??h)+.914,'Grand well rail',.121);
    }
    for(const p of posts)nav.barrier(p,p,height(m,from,...p),height(m,d,...p),'Entrance column',.297);
    nav.barrier([back,hole.lo],[back,hole.hi],z-.09,limit,'Oak landing screen',.098);
    if(top)nav.barrier([back-.21,-.867],[back-.21,.867],z+.37,z+3.166,'Carved clock',.39);
  }
}

export function entranceDetail(b,m,d){
  for(const q of m.halls??[]){
    const {hole,runs,posts,z,limit,x,top,back}=q;
    if(q.d===d)for(const line of runs)guard(b,m,d,line,q.shared);
    if(q.from!==d)continue;
    panel(b,back-.058,hole.hi-hole.lo,z-.138,limit-z+.138);
    if(top)clock(b,back-.058,z);
    for(const p of posts){
      const a=height(m,d,...p),h=height(m,q.d,...p)-a-.094;
      pilaster(b,[...p,a],h);
    }
    for(const s of sides){
      const y=s*(hole.hi+.131);
      const at=u=>[u,y,height(m,q.d,u,y)-.15];
      b.beam('walnut',at(hole.a),at(x),.238,.183);
    }
  }
}

export function glassDome(b,m,{x,y=0,rx,ry},base,rise){
  // Double-curved lights, branching dark ribs and bronze glazing bars.
  const n=80;
  const at=(a,t,shift=0)=>[x+rx*Math.cos(a)*Math.cos(t),y+ry*Math.sin(a)*Math.cos(t),base+rise*Math.sin(t)+shift];
  const arc=(j,i)=>at(j*tau/n,i*Math.PI/22);
  for(let i=0;i<11;i++){
    for(let j=0;j<n;j++){
      const p=arc(j,i),q=arc(j+1,i),c=arc(j,i+1),u=arc(j+1,i+1);
      b.face('frosted',[p,q,u,c]);
      if(j%4===0)b.rod('iron',raise(p,-.023),raise(c,-.023),.024,6);
      if(i%4===0||i===10)b.rod('brass',raise(p,-.033),raise(q,-.033),i===0?.079:.017,6);
      if(i===0){
        b.beam('walnut',raise(p,-.073),raise(q,-.073),.178,.159);
        b.rod('oak',raise(p,-.16),raise(q,-.16),.043,8);
      }
    }
  }
  for(let i=0;i<20;i++){
    const start=i*tau/20;
    for(const sign of sides){
      let prev;
      for(let j=0;j<=10;j++){
        const t=j/10;
        const a=start+sign*.146*Math.sin(t*Math.PI);
        const p=at(a,.097+t*.894,-.026);
        if(prev)b.rod('dark',prev,p,.014,5);
        prev=p;
      }
    }
    const u=start+Math.PI/20;
    oval(b,'brass',...at(u,.79,-.049),.052,.052,.038,8);
  }
  const cap=[x,y,base+rise];
  b.rod('brass',cap,raise(cap,-.56),.061,12);
  for(let i=0;i<12;i++){
    const p=[x+.44*Math.cos(i*tau/12),y+.44*Math.sin(i*tau/12),cap[2]-.584];
    b.rod('brass',raise(cap,-.478),p,.024,7);
    oval(b,'light',...raise(p,-.052),.087,.087,.116,10);
  }
  oval(b,'frosted',...raise(cap,-.589),.21,.21,.163,16);
  b.rod('brass',raise(cap,-.697),raise(cap,-.795),.103,14,.034,1,true);
}
