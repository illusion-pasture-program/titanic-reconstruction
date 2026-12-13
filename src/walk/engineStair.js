import {height} from './structure.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {rectangle,region} from '../ship/paperRegions.js';
import {currentFrame} from '../../alignment/published-electric.mjs';
import evidence from '../../data/evidence/engineers-stair.json' with {type:'json'};
import {raise} from './batch.js';

const name='engine-gallery';
function assertFit(ok,axis,details){
  if(!ok)throw new LayoutConflict('L–K/'+name,axis,details);
}

// A trial in the working assembly only. Plate V shows the steps just
// forward of L, Plate IV repeats them one deck up. The two swing marks
// are staggered. Follow both instead of making a hole next to the steps.
export function engineeringFlight(f,e,head,z){
  const L=f.a,run=2.091,side=L+.59,hw=.462;
  const bottom=z('F',side),top=z('E',side),n=13;
  const start=e.lo+.37,finish=start+run;
  const outside=head.y-head.bore/2-.213-.108;
  const wall=f.lo+(e.lo-f.lo)*1.78/(top-bottom);
  // Preserve the short distances to L on each source. The F fold
  // makes the older warp move the gate by almost half a metre.
  const offset=d=>{
    const [face]=evidence.marks.find(t=>t.d===d&&t.id.startsWith('engine')).points;
    const [a,b]=evidence.marks.find(t=>t.d===d&&t.id.startsWith('gate')).points;
    return ((a[0]+b[0])/2-face[0])/38.1;
  };
  const F=L+offset('F'),E=L+offset('E'),door=.899;
  const edge=outside-.048;
  const gap=edge-wall;
  const rise=(top-bottom)/n;
  assertFit(rise>=.154&&rise<=.211,'Z','Riser outside range');
  assertFit(Math.abs(e.a-L)<.06&&F+door/2<f.b&&E+door/2<e.b,'X','Unmatched casing boundaries');
  assertFit(side+hw+.067<head.x-head.bore/2-.321,'X','Aft cylinder intersects flight');
  assertFit(gap>.441&&gap<1.2&&start>edge&&start-wall>.557,'Y','Cannot pass between casing and LP cylinder');
  assertFit(top-head.top>.564,'Z','E return hits the cylinder cover');
  const y=i=>start+run*i/n;
  const treads=Array.from({length:n},(_,i)=>({
    z:bottom+(i+1)*rise,polygon:rectangle({a:side-hw,b:side+hw,lo:y(i),hi:y(i+1)})
  }));
  const flight={lo:bottom,hi:top,start:[side,start],finish:[side,finish],treads};
  const climb={name,from:'F',to:'E',bottom,top,flights:[flight],trial:true};
  const flats=[],rails=[],gates=[];
  const deck=(d,a,b,lo,hi)=>flats.push({d,ring:rectangle({a,b,lo,hi}),z:d==='F'?bottom:top});
  const rail=(d,a,b)=>rails.push({d,a,b,z:d==='F'?bottom:top});
  const aft=side-hw,forward=side+hw,nose=finish+.872;
  const out=E+door/2,back=E-door/2,last=F+door/2;
  deck('F',aft,last,f.lo,edge);
  deck('F',aft,forward,edge,start);
  deck('E',aft,out,finish,nose);
  deck('E',back,out,e.lo,finish);
  for(const [d,x,q,next] of [['F',F,f,e],['E',E,e,e]]){
    gates.push({d,x,a:x-door/2,b:x+door/2,y:q.lo,top:next.lo,z:z(d,x),high:d==='F'?top:z('D',x)});
  }
  rail('F',[forward,edge],[last,edge]);rail('F',[last,edge],[last,f.lo]);
  rail('F',[aft,f.lo],[aft,start]);
  rail('E',[aft,nose],[out,nose]);rail('E',[aft,nose],[aft,finish]);
  rail('E',[out,nose],[out,e.lo]);rail('E',[back,finish],[back,e.lo]);
  rail('E',[forward,finish],[back,finish]);
  return {climb,flats,rails,gates,side,start,finish,edge,wall,clearance:gap,head};
}

function cut(p,x,s){
  const q=[];
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length],u=(a[0]-x)*s,v=(b[0]-x)*s;
    if(u>=0)q.push(a);
    if((u<0)!==(v<0))q.push(a.map((z,i)=>z+(b[i]-z)*u/(u-v)));
  }
  return q;
}

export function engineAccess(m){
  const opening=d=>m.ship.floors.find(f=>f.d===d).holes.find(t=>t.name==='engine casing');
  const head=m.houses.tankTop.drive.engines.find(t=>t.y<0).cylinders[0];
  const trial=engineeringFlight(opening('F'),opening('E'),head,(d,x)=>height(m,d,x));
  trial.comparisons=evidence.marks.map(t=>region(m,t,currentFrame));
  for(const gate of trial.gates){
    const span=m.ship.spans.find(t=>t.name==='engine casing'&&t.from===gate.d);
    const {a,b}=gate;
    let hits=0;
    span.walls=span.walls.flatMap(face=>{
      if(face.some(p=>p[1]>-5.5)||face.every(p=>p[0]<=a)||face.every(p=>p[0]>=b))return [face];
      hits++;
      return [cut(face,a,-1),cut(face,b,1)].filter(q=>q.length>=3);
    });
    assertFit(hits>=2,'X','Missing starboard wall');
  }
  // Keep accessory flights separate from the accepted vertical envelope.
  return trial;
}

export function registerEngineAccess(m,nav){
  const {flats,rails}=m.engineStair;
  for(const {ring,d,z} of flats)nav.surface(ring,d,'floor',name,z);
  for(const {a,b,z} of rails)nav.barrier(a,b,z-.057,z+1.012,name,.044);
  // The plant boxes below end under the covers. The covers themselves
  // stand above F. Preserve their real round shoulders in the gallery.
  for(const t of m.houses.tankTop.drive.engines)for(const q of t.cylinders){
    const a=[q.x,q.y];
    nav.barrier(a,a,q.bottom-.07,q.top+.224,t.id+' cylinder',q.bore+.642);
    nav.barrier(a,a,q.top+.19,q.top+.401,t.id+' cap',.348);
  }
}

export function drawEngineAccess(b,m,d){
  const {flats,rails,gates}=m.engineStair;
  for(const t of flats.filter(t=>t.d===d)){
    const base=t.ring.map(p=>[...p,t.z]),bottom=base.map(v=>raise(v,-.068));
    b.face('gunmetal',base);b.face('iron',bottom);b.loft('steel',base,bottom);
    const [[x,y],,[u,v]]=base;
    for(let i=x+.041;i<u;i+=.071)b.beam('steel',[i,y,t.z],[i,v,t.z],.019,.008,.761);
    for(let i=y+.049;i<v;i+=.107)b.beam('steel',[x,i,t.z],[u,i,t.z],.009,.011,.714);
  }
  for(const t of gates.filter(t=>t.d===d)){
    const v=(x,h)=>[x,t.y+(t.top-t.y)*h/(t.high-t.z),t.z+h];
    for(const x of [t.a,t.b])b.beam('steel',v(x,0),v(x,t.high-t.z),.073,.087);
    b.beam('iron',v(t.a,2.02),v(t.b,2.02),.127,.107);
    b.face('paint',[v(t.a,2.02),v(t.b,2.02),v(t.b,t.high-t.z),v(t.a,t.high-t.z)]);
  }
  for(const {a,b:q,z} of rails.filter(t=>t.d===d)){
    const p=[...a,z],r=[...q,z];
    b.beam('steel',p,r,.057,.153);
    for(const h of [.5,.97])b.rod(h>.9?'brass':'steel',raise(p,h),raise(r,h),.029,8);
    const n=Math.ceil(Math.hypot(a[0]-q[0],a[1]-q[1])/1.1);
    for(let j=0;j<=n;j++){
      const at=p.map((v,i)=>v+(r[i]-v)*j/n);
      b.rod('iron',at,raise(at,.984),.024,7);
    }
  }
}
