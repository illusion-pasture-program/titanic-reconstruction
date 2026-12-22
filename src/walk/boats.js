import {tube} from './plantParts.js';
import {height,pairs} from './structure.js';
import {along,raise} from './batch.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {davitX} from '../ship/lifeboats.js';

// Form and fittings after the New York photograph b153_f1 and the boat and
// davit drawings b154_f1, b161_f2–3. The smaller cutters are left open.
// Curves between the measured principal dimensions are interpretations.
const half=(p,t)=>p.beam*.5*Math.max(0,1-Math.pow(Math.abs(t),2.08));
const rise=(p,t)=>p.depth*(.018+.365*t*t);
export function boatPoint(p,side,t,h){
  const x=p.x+t*p.length/2;
  const bottom=Math.pow(t,6)*.26;
  const span=half(p,t)*(.036+.964*Math.sqrt(1-(h-1)**2));
  const z=p.z+rise(p,t)+p.depth*(bottom+(1-bottom)*h);
  return [x,p.y+side*span,z];
}

// Approximate mass of hull and gear scaled by plan area, plus occupants.
// Integrate horizontal sections of the same curved hull used for display.
export function loadedDraft(p,count){
  const volume=(p.length*p.beam*60+75*count)/1025;
  let sum=0;
  for(let i=0;i<128;i++){
    const dz=p.depth/128,d=(i+.5)*dz;
    let area=0;
    for(let j=0;j<32;j++){
      const t=(j+.5)/32,bottom=.26*t**6;
      const h=((d-rise(p,t))/p.depth-bottom)/(1-bottom);
      if(h<=0)continue;
      area+=2*(boatPoint(p,1,t,h)[1]-p.y)*p.length/32;
    }
    if(sum+area*dz>=volume)return i*dz+(volume-sum)/area;
    sum+=area*dz;
  }
  return p.depth;
}

// st0291 and the original plates (see docs/photo-survey.md).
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
  tube(batch,key,pts,r,n);
}

// Shared with the occupants. Each seat follows the boat's local sheer.
// Shared by the hull mesh and boarding contacts.
export const gunwaleDepth=.075,gunwaleWidth=.059,thwartDepth=.045,boardHeight=.19;
export const thwarts=[-.78,-.49,-.24,0,.24,.49,.78];
export function thwart(p,t){
  const ends=[boatPoint(p,-1,t,.78),boatPoint(p,1,t,.78)];
  // A level middle run carries straight gear without cutting into the
  // rising side seats. Only the end sheets climb with the stems.
  if(p.kind!=='collapsible'&&Math.abs(t)<=.49){
    const z=boatPoint(p,1,.24,.78)[2];
    for(const q of ends)q[2]=z;
  }
  return ends;
}

// Run side seats between the actual edges of adjacent thwarts. The
// narrow ends close up into the bow and stern sheets. b158_f1 is a
// cutter, so the width on the larger boats is estimated from b153_f1.
export const thwartWidth=.24;
// Fit both edges against the narrowing hull at the underside of the
// level board. A constant-width beam overran the planks near each stem.
export function thwartEdge(p,t,dir,s){
  const u=t+dir*thwartWidth/p.length,z=thwart(p,t)[0][2];
  const h=(z-thwartDepth/2-boatPoint(p,1,u,0)[2])/(p.depth*(1-.26*u**6));
  const [x,y]=boatPoint(p,s,u,h);
  return [x,y-s*.024,z+thwartDepth/2];
}
function crossBoard(batch,p,t){
  const top=[thwartEdge(p,t,-1,-1),thwartEdge(p,t,1,-1),thwartEdge(p,t,1,1),thwartEdge(p,t,-1,1)];
  const low=top.map(([x,y,z])=>[x,y,z-thwartDepth]);
  batch.face('pine',top,1,null,null,[0,1,0]);
  batch.face('pine',[...low].reverse(),.7);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    batch.face('pine',[low[i],low[j],top[j],top[i]],.83);
  }
}
export function sideSeat(p,s,gap){
  const width=p.kind==='cutter'?.31:.38;
  const edge=(row,dir)=>{
    const [x,y,z]=thwartEdge(p,thwarts[row],dir,s);
    return [x,y-s*width/2,z];
  };
  const a=edge(gap,1),b=edge(gap+1,-1);
  if(b[0]<=a[0])throw new LayoutConflict(p.path+'/side seat '+gap,'X','Thwarts overlap');
  if(Math.min(...[a,b].map(q=>Math.abs(q[1]-p.y)))<width/2)
    throw new LayoutConflict(p.path+'/side seat '+gap,'Y','No footwell');
  return {width,a,b,at:x=>along(a,b,(x-a[0])/(b[0]-a[0]))};
}

function sideBoards(batch,p){
  for(const s of [-1,1]){
    for(let gap=0;gap<thwarts.length-1;gap++){
      const {a,b,width}=sideSeat(p,s,gap);
      const corner=([x,y,z],j,h)=>[x,y+j*width/2,z-h];
      const ring=v=>[corner(v,-1,0),corner(v,1,0),corner(v,1,thwartDepth),corner(v,-1,thwartDepth)];
      const A=ring(a),B=ring(b);
      for(let i=0;i<4;i++){
        const k=(i+1)%4;
        batch.face('pine',[A[i],B[i],B[k],A[k]],i?.8:1,null,null,[1,0,0]);
      }
    }
    for(const t of thwarts.slice(1,-1)){
      const [x,y,z]=thwart(p,t)[s<0?0:1],lip=boatPoint(p,s,t,.99);
      bend(batch,'iron',[[x,y-.108*s,z+.026],[x,y-.046*s,z+.035],
        [x,lip[1]-.032*s,lip[2]-.04]],.012);
    }
  }
  for(const end of [-1,1]){
    const [x,,z]=thwart(p,.78*end)[0],tip=boatPoint(p,1,.95*end,.84);
    batch.beam('pine',[x+end*thwartWidth/2,p.y,z],[tip[0],p.y,tip[2]],.19,thwartDepth);
  }
}

// Boxhall, US inquiry day 3: on top of the seats. The New York
// photograph b153_f1 shows the fore-and-aft run. Model a lashed bundle
// on each side, supported by the two matching thwarts either side of
// amidships. The arrangement, number and dimensions are estimates.
const supports=[thwarts[2],thwarts[4]];
export function spareOars(p){
  const end=p.kind==='lifeboat'?1.78:p.kind==='cutter'?1.46:1.61;
  if(end>=.49*p.length/2-thwartWidth/2||end<=.24*p.length/2+thwartWidth/2)throw new LayoutConflict(p.path+'/oars','X','Bundle does not fit the supported run');
  const z=thwart(p,supports[0])[0][2]+thwartDepth/2;
  const t=end*2/p.length;
  // Measure at the lowest corner of the blade, allowing for the ribs.
  const h=(z-boatPoint(p,1,t,0)[2])/(p.depth*(1-.26*t**6));
  const offset=boatPoint(p,1,t,h)[1]-p.y-.14;
  if(!(offset>.4))throw new LayoutConflict(p.path+'/thwart clearance beside oars','Y','No room beside the oars');
  return {end,z,offset,inside:offset-.065,outside:offset+.065,top:z+.148};
}

function stowedOars(batch,p){
  const {end,z,offset}=spareOars(p);
  for(const side of [-1,1]){
    const y=p.y+side*offset;
    // Nest the shafts in two courses with alternating blade ends.
    for(let layer=0;layer<2;layer++)for(let i=layer-1;i<=1-layer;i+=2){
      const dir=layer===1?-1:1;
      const point=(u,v=0,w=0)=>[p.x+dir*u,y+.025*i+v,z+.057+.042*layer+w];
      batch.rod('oak',point(-end),point(-end+.19),.017,8,.018,1,true);
      batch.rod('oak',point(-end+.19),point(end-.48),.024,8,.022,1,true);
      const blade=(u,width,height)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(
        ([v,w])=>point(u,v*width,w*height));
      const neck=blade(end-.48,.018,.018),tip=blade(end,.01,.057-.008*layer);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        const quad=[neck[j],neck[k],tip[k],tip[j]];
        batch.face('teak',dir>0?quad:quad.reverse());
      }
      batch.face('teak',dir>0?tip:tip.reverse());
    }
    for(const t of supports){
      const x=p.x+t*p.length/2;
      batch.rod('rope',[x,y-.079,z+.017],[x,y+.079,z+.017],.017,8);
      bend(batch,'rope',[[-.056,.016],[-.056,.069],[-.016,.127],[.016,.127],[.056,.069],[.056,.016]]
        .map(([v,w])=>[x,y+v,z+w]),.008,5);
    }
  }
}

export function boatStand(p,end){
  const t=end*.48;
  return {t,x:p.x+p.length*t/2,span:p.beam*.94,width:.16};
}

export function boat(batch,p,model,uncovered=false,stands=batch){
  const folded=p.kind==='collapsible',open=uncovered||p.kind==='cutter';
  const profile=folded&&!uncovered?{...p,depth:.51}:p;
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
      batch.beam(folded?'teak':'dark',a,b,gunwaleWidth,gunwaleDepth);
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
      if(p.kind==='lifeboat'&&j%2===1){
        const line=Array.from({length:9},(_,k)=>{
          const sag=Math.sin(k*Math.PI/8);
          const v=t-1/6+k/48,q=at(s,v,1);
          q[1]+=(.022+.018*sag)*s;q[2]-=.214*sag;return q;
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
      batch.face('pine',[at(-1,t,boardHeight),at(1,t,boardHeight),at(1,prev,boardHeight),at(-1,prev,boardHeight)],.58);
      if(folded&&j%2===0){
        for(const s of [1,-1])bend(batch,'paint',[.18,.38,.64,.98].map(h=>at(s,t,h)),.024);
      }
    }
  }
  if(open){
    for(const t of thwarts)crossBoard(batch,p,t);
    if(!folded){
      sideBoards(batch,p);
      const frames=Math.round(p.length/.222);
      for(let i=1;i<frames;i++)for(const s of [-1,1]){
        const t=i*2/frames-1;
        const rib=[boardHeight,.34,.56,.78,.98].map(h=>{
          const q=at(s,t,h);q[1]-=s*.025;return q;
        });
        for(let j=1;j<rib.length;j++)batch.beam('paint',rib[j-1],rib[j],.033,.026);
      }
    }
    stowedOars(batch,p);
  }
  if(!open){
    for(const end of [-1,1]){
      const {t,x,width,span}=boatStand(p,end);
      const base=p.placement==='roof'?p.z-.22:height(model,'boat',x,p.y);
      stands.box('teak',x,p.y,base,width,span,p.z-base+rise(profile,t)+.055);
      for(const s of [-1,1]){
        const a=[x,p.y+s*p.beam*.42,base+.08];
        const seat=at(s,t,.22);
        stands.beam('white',a,seat,.15,.18);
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
function davit(batch,p,model,end,rig){
  const [a,b]=davitFeet(p,end),[x,y]=along(a,b,.5);
  const z=height(model,'boat',x,y);
  // st0393–394, st0400 and The Shipbuilder Fig. 143. A deep open
  // sector rolls on the bed. Its pivot is driven along the screw.
  const inner=[...a,z],outer=[...b,z],cutter=p.kind==='cutter';
  const loc=(v,h,dx=0)=>[x+dx,y+v*p.side,z+h];
  const hub=loc(cutter?.32:-.207,1.21);
  const axle=(at,r,w,k='paint',n=32)=>{
    const [u,v,h]=at;
    batch.rod(k,[u-w/2,v,h],[u+w/2,v,h],r,n,r,1,true,true);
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
  batch.rod('gunmetal',loc(-1.12,1.21),loc(1.12,1.21),.042,20,.042,1,true,true);
  batch.rod('white',loc(-1.08,1.31),loc(1.08,1.31),.017,12,.017,1,true,true);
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
    const face=dx+Math.sign(dx)*.024;
    const bolt=t=>loc(-1.09+.119*Math.cos(t),1.21+.119*Math.sin(t),face);
    for(let i=0;i<6;i++)axle(bolt(i*Math.PI/3),.012,.017,'iron',8);
    tube(batch,'paint',Array.from({length:37},(_,j)=>loc(-1.09+.155*Math.cos(j*Math.PI/18),1.21+.155*Math.sin(j*Math.PI/18),face)),.012,8);
    batch.rod('iron',loc(-1.21,1.21,dx),loc(-1.14,.71,dx),.011,6);
    batch.rod('iron',loc(-1.14,.71,dx),loc(-1.065,.71,dx),.016,6);
  }
  if(rig)batch=rig.arm;
  // Fig. 143. Keep the web, rim and axle with the arm as the
  // davit rolls outboard. Both edges of each section share a ring.
  const sector=(q,r=1.066,dx=0)=>[x+dx,hub[1]+p.side*r*Math.sin(q),hub[2]-r*Math.cos(q)];
  const arc=(q,r,w,h)=>[sector(q,r-h,-w),sector(q,r-h,w),sector(q,r+h,w),sector(q,r+h,-w)];
  for(const [r,w,h] of [[1.066,.049,.041],[1.029,.078,.009],[1.103,.078,.009]]){
    const section=i=>arc(.791*i/24,r,w,h);
    for(let i=-24;i<24;i++)batch.loft('paint',section(i),section(i+1));
    for(const i of [-24,24])batch.face('paint',section(i));
  }
  for(const angle of [-.791,0,.791]){
    const toe=sector(angle);
    batch.beam('white',toe,hub,.118,.101);
    axle(toe,.062,.143);axle(toe,.028,.167,'iron',16);
  }
  axle(hub,.15,.167);axle(hub,.084,.242,'gunmetal');axle(hub,.051,.263);
  const arm=[];
  const steps=36;
  for(let j=0;j<=steps;j++){
    const t=j/steps,k=Math.PI*t/2;
    arm.push([x-end*.98*(1-Math.cos(k))**2,hub[1]+(p.y-hub[1])*Math.sin(k),
      hub[2]+(cutter?2.84:2.713)*Math.sin(k)]);
  }
  let previous;
  for(let j=0;j<arm.length;j++){
    const a=arm[Math.max(0,j-1)],c=arm[Math.min(steps,j+1)];
    const theta=Math.atan2(c[0]-a[0],c[2]-a[2]),radius=.116-.057*j/steps;
    const at=(u,v)=>[arm[j][0]+u*Math.cos(theta),arm[j][1]+v,arm[j][2]-u*Math.sin(theta)];
    const section=(lo,hi,w)=>[at(lo,-w),at(lo,w),at(hi,w),at(hi,-w)];
    const next=[section(-radius,radius,.036),section(-radius-.012,-radius,.066),section(radius,radius+.012,.066)];
    next.forEach((ring,i)=>{
      if(previous)batch.loft('paint',previous[i],ring,i?1:.86);
      if(!j||j===steps)batch.face('paint',ring);
    });
    previous=next;
  }
  const head=arm.at(-1);
  const block=([u,v,h],dy,r,k)=>{
    batch.rod(k,[u,v-dy,h],[u,v+dy,h],r,32,r,1,true,true);
  };
  block(head,.065,.108,'iron');
  for(const side of [-1,1])block([head[0],head[1]+side*.074,head[2]],.012,.123,'paint');
  block(head,.104,.036,'iron');
  if(rig){
    Object.assign(rig,{head,hub,winch});
    return;
  }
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
export function renderBoats(batch,model,roof=false,rigging=null){
  for(const p of model.boats){
    if((p.placement==='roof')!==roof)continue;
    const rig=rigging?.(p);
    boat(rig?.covered??batch,p,model,false,batch);
    if(p.kind!=='collapsible')for(const end of [-1,1])davit(batch,p,model,end,rig?.ends[end>0?1:0]);
    const span=boatGuard(p);
    if(span){
      const barrier=rig?.guard??batch;
      const posts=span.map(q=>[...q,height(model,'boat',...q)]);
      for(let i=0;i<=6;i++){
        const a=along(...posts,i/6);
        barrier.rod('paint',a,raise(a,.89),.017,6);
        barrier.rod('iron',a,raise(a,.067),.048,8,.04,1,true);
      }
      for(const h of [.217,.436,.656,.876])barrier.rod('paint',...posts.map(q=>raise(q,h)),.009,5);
    }
  }
}

export function boatObstacles(model,nav){
  for(const p of model.boats){
    if(p.placement==='outboard'||p.placement==='roof')continue;
    const span=boatGuard(p);
    const first=nav.obstacles.length;
    if(span)nav.barrier(...span,p.z-.46,p.z+.66,'Boat rail '+p.id,.029);
    for(const [a,b] of pairs(p.ring))nav.barrier(a,b,p.z-.26,p.z+p.depth+.1,'Boat '+p.id);
    for(let i=2;i<24;i+=2)nav.barrier(p.ring[i],p.ring[49-i],p.z-.26,p.z+p.depth+.1,'Boat '+p.id,.62);
    // The light guard is unshipped for loading. The two stands remain.
    Object.defineProperty(p,'barriers',{value:nav.obstacles.slice(first),configurable:true});
  }
  for(const p of model.boats.filter(v=>v.kind!=='collapsible'))for(const end of [-1,1]){
    const [a,b]=davitFeet(p,end),z=height(model,'boat',...a);
    nav.barrier(a,b,z,z+1.38,'Davit '+p.id,.16);
  }
}
