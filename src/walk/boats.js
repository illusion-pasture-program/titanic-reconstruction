import {height,pairs} from './structure.js';
import {along,raise} from './batch.js';

// Form and fittings after the yard photograph and the boat and
// davit drawings in Davies-Garner’s manual. The smaller cutters are left open.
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

function number(batch,p,s){
  const index=Number(p.id)-1;
  const a=boatPoint(p,s,.75,1),b=boatPoint(p,s,.83,1);
  const lower=[a,b].map(([u,v,w])=>[u,v+s*.018,w-.32]);
  if(s>0)lower.reverse();
  const [l,r]=lower,u=index%4/4,v=1-Math.floor(index/4)/4;
  batch.face('boatNo',[l,r,raise(r,.19),raise(l,.19)],1,[[u,v-.25],[u+.25,v-.25],[u+.25,v],[u,v]]);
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
      const rows=[0,.04,.12,.26,.42,.57,.72,.86,1];
      for(let i=1;i<rows.length;i++){
        const u=rows[i-1],v=rows[i];
        batch.face(folded&&v>.5?'canvas':'white',[at(s,prev,u),at(s,t,u),at(s,t,v),at(s,prev,v)],
          [.55+.42*u,.55+.42*u,.55+.42*v,.55+.42*v]);
      }
      const a=at(s,t,1),b=at(s,prev,1);
      batch.beam(folded?'teak':'dark',a,b,.059,.075);
      if(!open){
        const ridge=r=>[p.x+p.length*r*.5,p.y,profile.z+profile.depth+.20+(.14*r*r)];
        const h=1-j%2*.07;
        batch.face('canvas',[b,a,ridge(t),ridge(prev)],[.8,.8,h,h]);
        if(j%3===0)batch.rod('rope',a,ridge(t),.012,4);
        const l=at(s,t,.35),m=at(s,t,.72);
        m[1]+=.035*s;
        bend(batch,'rope',[a,m,l],.011,4);
      }
      if(p.kind==='lifeboat'&&j%3===0){
        const line=Array.from({length:5},(_,k)=>{
          const v=t-.25+k/16,q=at(s,v,.93);
          q[1]+=.048*s;q[2]-=.19*Math.sin(k*Math.PI/4);return q;
        });
        bend(batch,'rope',line,.013,5);
      }
    }
    if(!folded)number(batch,p,s);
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
      batch.box('teak',x,p.y,base,.16,p.beam*.94,p.z-base+.055);
      for(const s of [-1,1]){
        const a=[x,p.y+s*p.beam*.42,base+.08];
        batch.beam('white',a,at(s,t,.22),.15,.18);
      }
    }
  }
}

export function davitFeet(p,end){
  const x=p.x+end*(p.length/2+.61),y=p.side*(p.edge-1.25);
  return [[x,y-p.side*1.09],[x,y+p.side*1.09]];
}
function davit(batch,p,model,end){
  const [a,b]=davitFeet(p,end),[x,y]=along(a,b,.5);
  const z=height(model,'boat',x,y);
  const foot=[...a,z],edge=[...b,z],pivot=[x,y,z+1.21];
  batch.beam('paint',foot,edge,.25,.11);
  for(const base of [foot,edge]){
    batch.beam('white',base,raise(base,1.34),.085,.087);
    batch.beam('paint',raise(base,.11),pivot,.10,.075);
    batch.beam('white',raise(base,1.23),pivot,.096,.1);
  }
  const spur=[];
  for(let i=-4;i<=4;i++){
    const q=i*Math.PI/15;
    spur.push([x,y+1.09*Math.sin(q),pivot[2]-1.09*Math.cos(q)]);
  }
  bend(batch,'paint',spur,.056,5);
  batch.beam('white',spur[4],pivot,.1,.08);
  batch.rod('gunmetal',[x-.11,y,pivot[2]],[x+.11,y,pivot[2]],.111,10,.111,1,true);
  const winch=raise(foot,1.28);
  batch.rod('iron',[x-.18,winch[1],winch[2]],[x+.18,winch[1],winch[2]],.104,8,.104,1,true);
  for(const dx of [-.12,.12]){
    const [u,v,h]=winch;
    batch.rod('paint',[u+dx-.02,v,h],[u+dx+.02,v,h],.16,10,.16,1,true);
  }
  const arm=[];
  for(let j=0;j<=10;j++){
    const q=j/10,t=1-(1-q)**2;
    arm.push([x-end*.90*q**4,y+(p.y-y)*t,z+1.21+(p.kind==='cutter'?2.84:3.22)*t]);
  }
  for(let i=1;i<arm.length;i++){
    const r=.122-.006*i;
    batch.beam('white',arm[i-1],arm[i],r*1.32,r*1.58);
  }
  const head=arm.at(-1);
  batch.rod('paint',raise(head,-.07),raise(head,.08),.091,8,.09,1,true);
  const hook=[head[0],head[1],p.z+p.depth*1.39+.08];
  for(const v of [head,hook])batch.rod('dark',v,raise(v,-.21),.068,8,.068,1,true);
  for(const s of [-1,0,1]){
    const k=q=>[q[0]+s*.05,q[1],q[2]];
    batch.rod('rope',k(head),k(hook),.013,4);
  }
  batch.rod('rope',winch,head,.012,4);
}

export function renderBoats(batch,model,roof=false){
  for(const p of model.boats){
    if((p.placement==='roof')!==roof)continue;
    boat(batch,p,model);
    if(p.kind!=='collapsible')for(const end of [-1,1])davit(batch,p,model,end);
  }
}

export function boatObstacles(model,nav){
  for(const p of model.boats){
    if(p.placement==='outboard'||p.placement==='roof')continue;
    for(const [a,b] of pairs(p.ring))nav.barrier(a,b,p.z-.26,p.z+p.depth+.1,'Boat '+p.id);
    for(let i=2;i<24;i+=2)nav.barrier(p.ring[i],p.ring[49-i],p.z-.26,p.z+p.depth+.1,'Boat '+p.id,.62);
  }
  for(const p of model.boats.filter(v=>v.kind!=='collapsible'))for(const end of [-1,1]){
    const [a,b]=davitFeet(p,end),z=height(model,'boat',...a);
    nav.barrier(a,b,z,z+1.38,'Davit '+p.id,.16);
  }
}
