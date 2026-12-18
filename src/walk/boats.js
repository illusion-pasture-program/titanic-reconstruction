import {height,pairs} from './structure.js';
import {along,raise} from './batch.js';
import {davitX} from '../ship/lifeboats.js';

// Form and fittings after the yard photograph b153_f1 and the boat and
// davit drawings b154_f1, b161_f2–3. The smaller cutters are left open.
// Curves between the measured principal dimensions are interpretations.
const half=(p,t)=>p.beam*.5*Math.max(.012,1-Math.pow(Math.abs(t),2.08));
const rise=(p,t)=>p.depth*(.018+.365*t*t);
export function boatPoint(p,side,t,h){
  const x=p.x+t*p.length/2;
  const bottom=Math.pow(t,6)*.26;
  const span=half(p,t)*(.036+.964*Math.sqrt(1-(h-1)**2));
  const z=p.z+rise(p,t)+p.depth*(bottom+(1-bottom)*h);
  return [x,p.y+side*span,z];
}

// st0291 and the original plates.
// Run the faces along the strakes. The number is the small dark
// disc beside the house flag. Both ends are a working inference.
function badges(batch,p,s,end){
  const index=Number(p.id)-1,inside=p.side!==s;
  const origin=1-1.117/p.length;
  // X increases to the right seen from the starboard face.
  const surface=(a,z,d=.024)=>{
    const t=end*(origin-2*a/p.length);
    const pt=boatPoint(p,s,t,1-z/(p.depth*(1-.26*t**6)));
    pt[1]+=d*s;
    return pt;
  };
  const decal=(u,z,w,h,tx,ty,tw)=>{
    const r=w/2,l=s*end*r;
    const at=(x,y)=>surface(u+x,z+y,.027);
    batch.face('boatNo',[at(-l,h/2),at(l,h/2),at(l,-h/2),at(-l,-h/2)],1,
      [[tx,ty-.124],[tx+tw,ty-.124],[tx+tw,ty],[tx,ty]]);
  };
  decal(-.226,.177,.084,.085,index%4/4,1-Math.floor(index/4)/8,.25);
  decal(0,.081,inside?.323:.302,.046,0,inside?.375:.5,1);
  const a=surface(-.103,.116,.032),b=surface(-.103,.302,.032);
  batch.rod('brass',a,b,.009,7);
  const at=(x,y)=>surface(x-.096,.118+y,.033);
  const p1=at(0,0),p2=at(.196,.016),p3=at(.153,.063),p4=at(.196,.104),p5=at(0,.127);
  batch.face('houseFlag',[p1,p2,p3]);batch.face('houseFlag',[p1,p3,p5]);batch.face('houseFlag',[p5,p3,p4]);
  const star=i=>{
    const a=i*Math.PI/5,r=i%2?.021:.047;
    return surface(-.017+r*Math.sin(a),.182-r*Math.cos(a),.04);
  };
  for(let i=0;i<10;i++)batch.face('white',[surface(-.017,.182,.04),star(i),star(i+1)]);
}

function bend(batch,key,pts,r,n=5){
  for(let j=1;j<pts.length;j++)batch.rod(key,pts[j-1],pts[j],r,n);
}

function boat(batch,p,model){
  const folded=p.kind==='collapsible',open=p.kind==='cutter';
  const profile=folded?{...p,depth:.51}:p;
  const ticks=Array.from({length:25},(_,i)=>i/12-1);
  const at=(s,t,h)=>boatPoint(profile,s,t,h);
  for(const s of [-1,1]){
    for(const [j,t] of ticks.slice(1).entries()){
      const prev=ticks[j];
      const rows=folded?[0,.12,.26,.5,.62,1]:[0,.04,.12,.23,.34,.45,.56,.67,.78,.89,1];
      for(let i=1;i<rows.length;i++){
        const u=rows[i-1],v=rows[i];
        // The stepped laps are particularly clear on the near boat
        // in st0291. Run them with the sheer, terminating at each stem.
        const lip=f=>{
          const q=at(s,f,u);
          if(!folded&&u>.09)q[1]+=.014*s*Math.min(1,7*(1-Math.abs(f)));
          return q;
        };
        const low=[lip(prev),lip(t)],a=.56+.41*u,b=.6+.4*v;
        batch.face(folded&&v>.5?'canvas':'white',[...low,at(s,t,v),at(s,prev,v)],[a,a,b,b]);
        if(!folded&&u>.09)batch.face('paint',[at(s,t,u),at(s,prev,u),...low],.63);
      }
      const a=at(s,t,1),b=at(s,prev,1);
      batch.beam(folded?'teak':'dark',a,b,.059,.075);
      if(!open){
        const ridge=r=>[p.x+p.length*r*.5,p.y,profile.z+profile.depth+.20+(.14*r*r)];
        const h=1-j%2*.07;
        batch.face('canvas',[b,a,ridge(t),ridge(prev)],[.8,.8,h,h]);
        if(j%3===0){
          batch.rod('rope',a,ridge(t),.009,5);
          const l=at(s,t,.76),m=at(s,t,.89);
          for(const pt of [l,m])pt[1]+=.026*s;
          bend(batch,'rope',[a,m,l],.009,4);
        }
      }
      if(p.kind==='lifeboat'&&j%2===0){
        const line=Array.from({length:9},(_,k)=>{
          const v=t-1/6+k/48,q=at(s,v,.939);
          q[1]+=(.051+.017*Math.sin(k*Math.PI/8))*s;q[2]-=.214*Math.sin(k*Math.PI/8);return q;
        });
        bend(batch,'rope',line,.009,5);
      }
    }
    if(!folded)for(const end of [-1,1])badges(batch,p,s,end);
  }
  for(const [j,t] of ticks.slice(1).entries()){
    const prev=ticks[j];
    batch.face('white',[at(-1,t,0),at(1,t,0),at(1,prev,0),at(-1,prev,0)]);
    if(open){
      batch.face('pine',[at(-1,t,.19),at(1,t,.19),at(1,prev,.19),at(-1,prev,.19)],.58);
      if(j%2===0){
        for(const s of [1,-1])bend(batch,'paint',[.18,.38,.64,.98].map(h=>at(s,t,h)),.024);
      }
    }
  }
  if(open){
    for(const t of [-.78,-.49,-.24,0,.24,.49,.78])
      batch.beam('pine',at(-1,t,.78),at(1,t,.78),.24,.045);
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const x=p.x+1.1,y=p.y+s*(.6+i*.067),z=p.z+.78;
      batch.rod('oak',[x-3,y,z],[x+1.05,y,z],.028,6);
      batch.box('teak',x+1.3,y,z-.02,.63,.084,.045);
    }
  }
  if(!open){
    for(const t of [-.48,.48]){
      const x=p.x+p.length*t/2;
      const base=p.placement==='roof'?p.z-.22:height(model,'boat',x,p.y);
      batch.box('teak',x,p.y,base,.16,p.beam*.94,p.z-base+rise(profile,t)+.055);
      for(const s of [-1,1]){
        const a=[x,p.y+s*p.beam*.42,base+.08];
        const seat=at(s,t,.22);
        batch.beam('white',a,seat,.15,.18);
        if(!folded){
          const rig=[.25,.41,.61,.83,1].map(h=>{
            const q=at(s,t,h);
            q[1]+=s*.019;return q;
          });
          bend(batch,'paint',[seat,...rig],.021,6);
          bend(batch,'canvas',[rig.at(-1),[x,p.y,p.z+p.depth+.237]],.026,6);
        }
      }
    }
  }
}

export function davitFeet(p,end){
  const x=davitX(p,end),y=p.side*(p.edge-1.25);
  return [[x,y-p.side*1.09],[x,y+p.side*1.09]];
}
function davit(batch,p,model,end){
  const [a,b]=davitFeet(p,end),[x,y]=along(a,b,.5);
  const z=height(model,'boat',x,y);
  // st0393–394, st0400 and The Shipbuilder Fig. 143. A deep open
  // sector rolls on the bed. Its pivot is driven along the screw.
  const inner=[...a,z],outer=[...b,z],cutter=p.kind==='cutter';
  const loc=(v,h,dx=0)=>[x+dx,y+v*p.side,z+h];
  const hub=loc(cutter?.32:-.207,1.21);
  const axle=(at,r,w,k='paint',n=10)=>{
    const [u,v,h]=at;
    batch.rod(k,[u-w/2,v,h],[u+w/2,v,h],r,n,r,1,true);
  };
  const winch=raise(inner,1.21);
  batch.beam('paint',raise(inner,.052),raise(outer,.052),.262,.09);
  for(const s of [-1,1]){
    const dx=s*.083;
    batch.beam('iron',loc(-1.08,.099,dx),loc(1.08,.099,dx),.034,.041);
    batch.beam('paint',loc(s*1.07,.095,dx),loc(s*1.07,1.21,dx),.072,.105);
    for(const k of [-1,1]){
      const v=s*1.07;
      batch.beam('paint',loc(v,.14,dx+.076*k),loc(v,.69,dx),.049,.062);
    }
  }
  batch.rod('gunmetal',loc(-1.12,1.21),loc(1.12,1.21),.042,10);
  batch.rod('white',loc(-1.08,1.31),loc(1.08,1.31),.017,7);
  const sector=q=>[x,hub[1]+p.side*1.066*Math.sin(q),hub[2]-1.066*Math.cos(q)];
  const curve=Array.from({length:15},(_,i)=>sector((i-7)*.113));
  for(let j=1;j<curve.length;j++)batch.beam('paint',curve[j-1],curve[j],.157,.086);
  for(const q of [curve[0],curve[7],curve.at(-1)])batch.beam('white',q,hub,.125,.107);
  axle(hub,.15,.167);axle(hub,.084,.242,'gunmetal');
  for(const v of [inner,outer])batch.beam('white',raise(v,.009),raise(v,.132),.31,.204);
  axle(winch,.131,.229,'iron');
  // Paired cheeks carry the turning spindle and brace down to
  // the bed. The free length hangs in a return against the stand.
  for(const dx of [-.127,.127]){
    batch.beam('white',loc(-1.09,.18,dx),loc(-1.17,1.182,dx),.074,.097);
    batch.beam('white',loc(-1.17,1.182,dx),loc(-1.09,1.21,dx),.071,.097);
  }
  for(const dx of [-.126,.126]){
    const w=loc(-1.09,1.21,dx);
    axle(w,.176,.046);axle(w,.055,.084,'gunmetal');
    batch.rod('iron',loc(-1.21,1.21,dx),loc(-1.14,.71,dx),.011,6);
    batch.rod('iron',loc(-1.14,.71,dx),loc(-1.065,.71,dx),.016,6);
  }
  const arm=[];
  for(let j=0;j<=16;j++){
    const t=j/16,k=Math.PI*t/2;
    arm.push([x-end*.98*(1-Math.cos(k))**2,hub[1]+(p.y-hub[1])*Math.sin(k),
      hub[2]+(cutter?2.84:2.713)*Math.sin(k)]);
  }
  for(let j=1;j<arm.length;j++){
    const r=.149-.0046*j;
    batch.beam('paint',arm[j-1],arm[j],r,r*1.48);
  }
  const head=arm.at(-1);
  const block=([u,v,h],dy,r,k)=>{
    batch.rod(k,[u,v-dy,h],[u,v+dy,h],r,10,r,1,true);
  };
  block(head,.096,.098,'paint');block(head,.104,.036,'iron');
  const hook=[head[0],head[1],p.z+p.depth+.27];
  for(const v of [raise(head,-.172),raise(hook,.177)]){
    block(v,.067,.129,'rope');
    for(const s of [-1,1])block([v[0],v[1]+s*.066,v[2]],.008,.106,'dark');
    block(v,.089,.028,'iron');
  }
  for(const s of [-1,0,1]){
    const k=q=>[q[0]+s*.066,q[1],q[2]];
    batch.rod('rope',k(head),k(hook),.015,5);
  }
  batch.rod('rope',winch,head,.014,5);
}

// Four light lines inside the stowed boats in st0291, 394 and
// Fig. 143. Keep them in the same envelope in the walking solver.
export function boatGuard(p){
  if(p.placement!=='inboard')return null;
  const y=p.y-p.side*(p.beam*.5+.063);
  return [-1,1].map(s=>[p.x+p.length*.5*s,y]);
}
export function renderBoats(batch,model,roof=false){
  for(const p of model.boats){
    if((p.placement==='roof')!==roof)continue;
    boat(batch,p,model);
    if(p.kind!=='collapsible')for(const end of [-1,1])davit(batch,p,model,end);
    const span=boatGuard(p);
    if(span){
      const posts=span.map(q=>[...q,height(model,'boat',...q)]);
      for(let i=0;i<=6;i++){
        const a=along(...posts,i/6);
        batch.rod('paint',a,raise(a,.89),.017,6);
        batch.rod('iron',a,raise(a,.067),.048,8,.04,1,true);
      }
      for(const h of [.217,.436,.656,.876])batch.rod('paint',...posts.map(q=>raise(q,h)),.009,5);
    }
  }
}

export function boatObstacles(model,nav){
  for(const p of model.boats){
    if(p.placement==='outboard'||p.placement==='roof')continue;
    const span=boatGuard(p);
    if(span)nav.barrier(...span,p.z-.46,p.z+.66,'Boat rail '+p.id,.029);
    for(const [a,b] of pairs(p.ring))nav.barrier(a,b,p.z-.26,p.z+p.depth+.1,'Boat '+p.id);
    for(let i=2;i<24;i+=2)nav.barrier(p.ring[i],p.ring[49-i],p.z-.26,p.z+p.depth+.1,'Boat '+p.id,.62);
  }
  for(const p of model.boats.filter(v=>v.kind!=='collapsible'))for(const end of [-1,1]){
    const [a,b]=davitFeet(p,end),z=height(model,'boat',...a);
    nav.barrier(a,b,z,z+1.38,'Davit '+p.id,.16);
  }
}
