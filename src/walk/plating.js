import {hawse} from './hawse.js';
import {brightPort} from './weatherLights.js';
import {ShapeUtils,Vector2} from 'three';
import {keelZ,xFwd,xAft,halfBreadth,PROFILE,X_BOW,X_STERN,hullTop,deckZ} from '../ship/hull.js';
import {shellBreadth} from '../ship/sidelights.js';
import {SHIP} from '../ship/shipDef.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

// Plating is cut at the actual reveal. No depth-offset decals or opaque
// circles on top of continuous shell panels. Each band shares both long
// edges with the next one, including the stations that delimit the holes.
const limit=[X_STERN,...Object.values(PROFILE),X_BOW];
const red=SHIP.draft;
const bands=[
  ['G','black',()=>red],
  ['F','black',x=>deckZ('F',x)],
  ['E','black',x=>deckZ('E',x)],
  ['D','black',x=>deckZ('D',x)],
  [null,'black',x=>deckZ('C',x)],
  [null,'gold',x=>deckZ('C',x)+.81],
  [null,'black',x=>deckZ('C',x)+.92],
  ['C','ivory',x=>deckZ('C',x)+.98]
];

function aperture(p,point){
  const {x,z,kind,rx,rz}=p;
  const pts=kind==='box'?[[-1,-1],[1,-1],[1,1],[-1,1]]:
    Array.from({length:16},(_,i)=>{
      const t=i*Math.PI/8;
      return [Math.cos(t),Math.sin(t)];
    });
  return (add=0,depth=0)=>pts.map(([u,v])=>point(x+u*rx*(1+add/p.w*2),z+v*(rz+add),depth));
}

function port(batch,p,point){
  if(p.kind==='hawse')return hawse(batch,p);
  const ring=aperture(p,point);
  const opening=ring(),out=ring(0,.015),inner=ring(-.008,-.12);
  const outer=p.d==='C'?'paint':'gunmetal';
  batch.loft(outer,ring(.024,.013),out);
  batch.loft('iron',out,inner,.65);
  batch.loft('brass',inner,ring(.038,-.122));
  const glass=ring(-.004,-.045);
  const key=brightPort(p)?'litPort':'glass';
  const indices=Array.from({length:glass.length-2},(_,i)=>[0,i+1,i+2]).flat();
  batch.face(key,glass,.91,null,indices);
  if(p.row==='second-class promenade'&&p.kind==='box'){
    const at=(u,v)=>point(p.x+p.rx*u,p.z+p.rz*v,-.076);
    batch.beam('paint',at(-1,.207),at(1,.207),.058,.578*.1);
    for(const i of [-1,1])batch.beam('paint',at(i,-1.05),at(i,1.05),.073,.06);
  }
  return opening;
}

function columns(ports,start,end){
  const groups=[];
  for(const p of ports){
    const prev=groups.at(-1);
    if(prev&&Math.abs(prev.x-p.x)<1e-4){
      prev.ports.push(p);prev.r=Math.max(prev.r,p.rx);
    }else groups.push({x:p.x,r:p.rx,ports:[p]});
  }
  for(const [i,c] of groups.entries()){
    const {x,r}=c,prev=groups[i-1],next=groups[i+1];
    const halfGap=other=>(Math.abs(other.x-x)-r-other.r)*.5;
    c.a=Math.max(start,x-r-(prev?Math.min(.16,halfGap(prev)):.16));
    c.b=Math.min(end,x+r+(next?Math.min(.16,halfGap(next)):.16));
    if(c.a>=x-r||c.b<=x+r)throw new LayoutConflict(c.ports[0].path,'X','Window crosses a sheer break');
  }
  return groups;
}
const as2=pts=>pts.map(([x,,z])=>new Vector2(x,z));
// On a flat midship panel two triangles suffice. At the counter, however,
// the chord between two correct samples can fall metres inside the ship.
// Subdivide on the actual breadth error. Shared edges have the same
// midpoint criterion in either direction. Keep the reveal boundary intact.
function refine(batch,key,point,a,b,c,fixed,depth=0){
  const p=[a,b,c];
  const cuts=[];
  if(depth<6)for(let i=0;i<3;i++){
    const u=p[i],v=p[(i+1)%3];
    if(fixed?.get(u)?.includes(v)||Math.hypot(u[0]-v[0],u[2]-v[2])<.075)continue;
    const q=point((u[0]+v[0])/2,(u[2]+v[2])/2);
    if(Math.abs(q[1]-(u[1]+v[1])/2)>.017)cuts.push([i,q]);
  }
  if(!cuts.length){
    // The breadth field is zero beyond the stem and counter. Terminate
    // the skin at the true profile instead of leaving a flat projecting fin.
    if(p.every(t=>t[1]===0))return;
    const q=p.map(t=>t[1]===0?[Math.max(xAft(t[2]),Math.min(t[0],xFwd(t[2]))),0,t[2]]:t);
    const sign=Math.sign(q.find(t=>t[1]!==0)?.[1]??1);
    batch.face(key,q,1,q.map(([x,y,z])=>[x<-4?x+sign*y*Math.min(1,(-4-x)/3):x,z]));
    return;
  }
  const divide=(u,v,w)=>refine(batch,key,point,u,v,w,fixed,depth+1);
  if(cuts.length===3){
    const [[,u],[,v],[,w]]=cuts;
    divide(a,u,w);divide(b,v,u);divide(c,w,v);divide(u,v,w);
  }else{
    if(cuts.length===2&&cuts[1][0]!==cuts[0][0]+1)cuts.reverse();
    const [[i,m]]=cuts,u=p[i],v=p[(i+1)%3],w=p[(i+2)%3];
    divide(u,m,w);
    if(cuts.length===1)divide(m,v,w);
    else{
      const n=cuts[1][1];
      divide(m,v,n);divide(m,n,w);
    }
  }
}

// The back of the external plating is not the finish in a cabin.
// Return the lining to the same brass lips as the actual clear lights.
// Both faces of the skin therefore have exactly the same openings.
export function shellLining(batch,r,base,ceiling,bank=r,tubes=[]){
  const side=bank.shellSide,[a,b]=bank.shellSpan;
  const point=(x,z,depth=0)=>{
    const w=shellBreadth(x,z);
    return [x,side*(w-Math.min(.097,w*.79)+depth),z];
  };
  const lower=x=>point(x,base(x));
  const upper=x=>point(x,ceiling(x));
  const second=r.id==='d-second';
  const wood=second||r.purpose.includes('sitting room'),m=second?'oak':wood?'walnut':'cream';
  const glass=(r.sidelights??[]).filter(t=>t.side===side&&t.x>=a&&t.x<b);
  const openings=glass.map(p=>aperture(p,point)(.013));
  const pipes=tubes.filter(t=>t.d===r.d&&t.side===side&&t.x>=a&&t.x<b);
  for(const pipe of pipes){
    const contour=pipe.rim(.943).map(([x,,z])=>point(x,z));
    openings.push(contour);
    batch.loft('iron',contour,pipe.rim(.76,-.224));
  }
  for(const light of glass){
    const ring=aperture(light,point);
    batch.loft('brass',ring(.007,-.029),ring(.014,.002),.815);
    batch.loft('brass',ring(.013,-.006),ring(.038,-.009));
    const trim=wood?'walnut':'white';
    // At a standing division e.g. J the decorative flange can be
    // narrower than 70 mm. Never move the drilled hole to make it fit.
    const allowance=Math.min(light.x-a,b-light.x)-light.rx-.004;
    if(allowance>.038)batch.loft(trim,ring(.038,-.014),ring(Math.min(.07,allowance),-.008));
    const {x,z,rx,rz}=light;
    if(second){
      // Decorative reveal around the actual round drilled opening.
      const dx=Math.min(.328,x-a-.037,b-x-.037);
      const dz=Math.min(.395,ceiling(x)-z-.071);
      if(dx>rx+.036&&dz>rz+.036){
        const rim=[[1,.64],[.72,1],[-.72,1],[-1,.64],[-1,-.64],[-.72,-1],[.72,-1],[1,-.64]];
        const edge=(i,d)=>point(x+dx*rim[i][0],z+dz*rim[i][1],-d);
        for(let j=0;j<8;j++){
          batch.beam('walnut',edge(j,.046),edge((j+1)%8,.046),.058,.047);
          batch.beam('gold',edge(j,.077),edge((j+1)%8,.077),.009,.012);
        }
        batch.beam('dark',point(x-dx,z-dz,-.08),point(x+dx,z-dz,-.08),.128,.054);
      }
    }
    if(rx<.18||!r.upperLights)continue;
    // Small brass dogs and hinge pins are illustrative fittings.
    for(const sign of [-1,1]){
      batch.rod('brass',point(x+sign*(rx+.023),z-.036,-.024),point(x+sign*(rx+.023),z+.036,-.024),.013,8,.013,1,true);
    }
    batch.rod('brass',point(x-.044,z+rz+.027,-.018),point(x+.044,z+rz+.027,-.018),.016,10,.016,1,true);
  }
  const n=Math.ceil((b-a)/1.15);
  const xs=Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
  const outline=xs.map(lower).concat(xs.map(upper).reverse());
  plate(batch,m,outline,openings,point);
  for(let i=0;i<n;i++){
    const x=xs[i],u=xs[i+1];
    for(const [h,d,w,k] of [[.082,.024,.132,wood?'dark':'oak'],[.911,.046,.069,wood?'mahogany':'oak'],[-.091,.061,.105,wood?'dark':'cream']]){
      if(h===.911&&pipes.some(t=>x<=t.x+t.rx&&u>=t.x-t.rx))continue;
      if(h>0&&glass.some(t=>t.h-t.rz<h+w/2+.09))continue;
      const pt=t=>{
        const z=(h<0?ceiling(t):base(t))+h;
        const q=point(t,z,-.015);
        // At the counter, a change of half a beam depth can lose more
        // breadth than the entire lining allowance at its centre.
        const edge=Math.min(...[-.5,0,.5].map(i=>shellBreadth(t+i*d,z-w/2-.012)));
        q[1]=side*Math.min(Math.abs(q[1]),Math.max(0,edge-d/2-.058));
        return q;
      };
      if(Math.min(Math.abs(pt(x)[1]),Math.abs(pt(u)[1]))>.104&&(x<0||x>.25))batch.beam(k,pt(x),pt(u),d,w);
    }
  }
  if(!wood||!r.upperLights)return;
  // The furnished C plan shows a shallow element along the window side.
  // Pelmet and drapery are a decorative interpretation, not measurements.
  const at=(x,z,v=.058)=>point(x,base(x)+z,-v);
  const top=ceiling(r.x)-base(r.x)-.19;
  batch.beam('walnut',at(a,top),at(b,top),.129,.134);
  batch.beam('gold',at(a,top-.043,.129),at(b,top-.043,.129),.016,.012);
  for(const s of [-1,1]){
    const end=s<0?a:b;
    const pos=(j,t)=>at(end-s*(.048+(.36-.094*Math.sin(t*Math.PI))*j/12),top-.043-t*(top-.886),.104+(j%2)*.041);
    for(let j=0;j<12;j++)for(let l=0;l<6;l++){
      const v=l/6,w=(l+1)/6;
      batch.face('floral',[pos(j,v),pos(j+1,v),pos(j+1,w),pos(j,w)],j%2?.8:.97);
    }
  }
}
function plate(batch,key,panel,holes,point){
  const indices=ShapeUtils.triangulateShape(as2(panel),holes.map(as2)).flat();
  const p=panel.concat(...holes);
  if(indices.length!==3*(p.length+2*holes.length-2))throw Error('Incomplete shell panel at '+p[0]);
  // Earcut emits positive XZ orientation even for reversed input.
  if(panel.some(t=>t[1]>0))indices.reverse();
  const fixed=new Map();
  for(const r of holes)r.forEach((v,i)=>fixed.set(v,[r[(i+1)%r.length],r[(i+r.length-1)%r.length]]));
  for(let i=0;i<indices.length;i+=3)refine(batch,key,point,p[indices[i]],p[indices[i+1]],p[indices[i+2]],fixed);
}

// Work in the plane (X + |Y|, Z) around the return. This coordinate
// stays monotone around the transom, even where dY/dX tends to infinity.
// Keep both the port reveals and the longitudinal joints on their original
// vertices. Split long diagonals on their normal error in this chart.
function wrap(batch,key,point,xs,base,high,windows,side){
  const row=f=>{
    let a=X_STERN,b=xs.at(-1);
    for(let i=0;i<46;i++){
      const t=(a+b)/2;
      if(t<xAft(f(t)))a=t;else b=t;
    }
    return [[b,0,f(b)],...xs.filter(x=>x>b+.0000001).map(x=>point(x,f(x)))];
  };
  const bottom=row(base),top=row(high),l=bottom[0][2],h=top[0][2];
  const seam=[...SHIP.stern.counter.map(t=>t[0]),SHIP.stern.top].filter(z=>l<z&&z<h).reverse().map(z=>[xAft(z),0,z]);
  const x=xs.at(-1),start=base(x),end=high(x);
  const levels=[start,...['D','C'].map(d=>deckZ(d,x)).filter(z=>z>start&&z<end),end];
  const knots=[];
  function vertical(a,b,depth=0){
    const z=(a+b)*.5;
    if(depth<6&&b-a>=.075&&Math.abs(shellBreadth(x,z)-.5*(shellBreadth(x,a)+shellBreadth(x,b)))>.017){
      vertical(a,z,depth+1);
      knots.push(point(x,z));
      vertical(z,b,depth+1);
    }
  }
  for(let j=1;j<levels.length;j++){
    if(j>1)knots.push(point(x,levels[j-1]));
    vertical(levels[j-1],levels[j]);
  }
  const panel=bottom.concat(knots,top.reverse(),seam);
  const openings=windows.map(p=>port(batch,p,point));
  const u=p=>p[0]+Math.abs(p[1]);
  const chart=ring=>ring.map(p=>new Vector2(u(p),p[2]));
  const indices=ShapeUtils.triangulateShape(chart(panel),openings.map(chart));
  const all=panel.concat(...openings);
  const fixed=new Map();
  for(const r of openings)r.forEach((v,i)=>fixed.set(v,[r[(i+1)%r.length],r[(i+r.length-1)%r.length]]));
  function emit(a,b,c,depth=0){
    const q=[a,b,c];
    if(depth<20){
      let best=.003,k=-1,mid;
      for(let i=0;i<3;i++){
        const p=q[i],v=q[(i+1)%3];
        if(fixed.get(p)?.includes(v)||p[0]===0&&v[0]===0)continue;
        const x=(p[0]+v[0])/2,y=Math.abs(p[1]+v[1])/2,z=(p[2]+v[2])/2;
        const delta=Math.abs(shellBreadth(x,z)-y);
        if(delta<best||Math.hypot(p[2]-v[2],u(p)-u(v))<.105)continue;
        const target=x+y;
        let lo=xAft(z),hi=Math.min(target,xs.at(-1));
        if(hi-lo<.000002)continue;
        for(let k=0;k<21;k++){
          const j=(lo+hi)/2;
          if(j+shellBreadth(j,z)<target)lo=j;else hi=j;
        }
        const error=Math.abs(x-hi);
        if(error>best){best=error;k=i;mid=point(hi,z);}
      }
      if(k!==-1){
        const v=q[(k+1)%3],w=q[(k+2)%3];
        emit(q[k],mid,w,depth+1);emit(mid,v,w,depth+1);
        return;
      }
    }
    if(side>0)q.reverse();
    batch.face(key,q,1,q.map(p=>[u(p),p[2]]));
  }
  for(const [a,b,c] of indices)emit(all[a],all[b],all[c]);
}

export function skin(batch,ports){
  for(const side of [-1,1]){
    const point=(x,z,depth=0)=>[x,side*(shellBreadth(x,z)+depth),z];
    for(const [k,start] of limit.slice(0,-1).entries()){
      const end=limit[k+1],n=Math.ceil((end-start)/.54);
      // The old silhouette includes the rails in the bulwark height.
      // NARA profile shows open rails at both raised ends on B.
      const top=x=>k===0||k===4?deckZ('B',x)+.09:hullTop(Math.max(start+.000001,Math.min(end-.000001,x)));
      const set=ports.filter(p=>p.x>=start&&p.x<end&&p.side===side);
      const ticks=Array.from({length:n+1},(_,j)=>j===n?end:start+(end-start)*j/n);
      if(!k){
        for(let j=1;j<140;j++)ticks.push(start+.06*j);
        const seam=x=>x-xAft(deckZ('C',x)+.81);
        let a=start,b=-2;
        for(let j=0;j<48;j++){
          const c=(a+b)/2;
          if(seam(c)>0)b=c;else a=c;
        }
        ticks.push((a+b)/2,0);
      }
      // A common station grid avoids T junctions at the painted boundaries.
      const strips=bands.map(([d,key,base],i)=>{
        const high=bands[i+1]?.[2]??top;
        const groups=columns(set.filter(p=>p.d===d),start,end);
        for(const g of groups)ticks.push(g.a,g.b);
        return {key,base,high,groups};
      });
      const xs=ticks.sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>.000001);
      const stop=k===0?xs.indexOf(0):null;
      if(k===0){
        const sternPorts=set.filter(p=>p.x<0&&p.d!=='C');
        if(sternPorts.some(p=>p.x+p.rx>=0||p.z-p.rz<SHIP.stern.postTop))
          throw new LayoutConflict('Counter','X','Sidelight crosses the after perpendicular');
        wrap(batch,'black',point,xs.slice(0,stop+1),()=>SHIP.stern.postTop,x=>deckZ('C',x)+.81,sternPorts,side);
      }
      const stern=k===0?0:null;
      for(const {key,base,high,groups} of strips){
        let idx=0;
        const low=xs.map(x=>point(x,base(x))),up=xs.map(x=>point(x,high(x)));
        let initial=0;
        if(k===0&&base(0)<=deckZ('C',0)+.8){
          initial=stop;
          while(groups[idx]?.b<0)idx++;
        }else if(k===0&&base(stern)>deckZ('C',stern)+.8){
          while(groups[idx]?.b<stern)idx++;
          if(groups[idx]?.a<stern)throw new LayoutConflict('Counter','X','Sidelight at return split');
          initial=xs.indexOf(stern);
          wrap(batch,key,point,xs.slice(0,initial+1),base,high,groups.slice(0,idx).flatMap(g=>g.ports),side);
        }
        for(let i=initial;i<xs.length-1;){
          const g=groups[idx];
          if(g&&Math.abs(xs[i]-g.a)<.00001){
            const j=i;
            while(xs[i]<g.b-.00001)i++;
            const holes=g.ports.map(p=>port(batch,p,point));
            const panel=[...low.slice(j,i+1),...up.slice(j,i+1).reverse()];
            if(side===1)panel.reverse();
            plate(batch,key,panel,holes,point);
            idx++;
          }else{
            const q=[low[i],low[i+1],up[i+1],up[i]];
            if(q.some(p=>Math.abs(p[1])>1e-6)){
              if(side>0)q.reverse();
              refine(batch,key,point,q[0],q[1],q[2]);
              refine(batch,key,point,q[0],q[2],q[3]);
            }
            i++;
          }
        }
        if(idx!==groups.length)throw Error('Missing aperture at '+groups[idx].x);
      }
      underwater(batch,side,xs);
      if(k!==2)for(let i=1;i<xs.length;i++)batch.beam(k===0||k===4?'paint':'teak',point(xs[i-1],top(xs[i-1])),point(xs[i],top(xs[i])),.12,.055);
    }
  }
}

// Intersect the superellipse exactly at each station. The upper and
// lower surfaces meet at both tips, without coarse zero-width triangles
// cutting across the screw disc. The swept boss arms are separate parts.
export function apertureRange(x,ap=SHIP.aperture){
  const [[a,b],[low,high]]=[ap.x,ap.z];
  const u=(2*x-a-b)/(b-a);
  const dz=Math.max(0,1-Math.abs(u)**ap.power)**(1/ap.power)*(high-low)/2;
  return [(low+high)/2-dz,(low+high)/2+dz];
}
function underwater(b,s,xs){
  const port=s>0;
  const [a,c]=SHIP.aperture.x;
  const start=xs[0],end=xs.at(-1),bow=xFwd(red);
  const ticks=[...xs,0,bow,...SHIP.stern.keelRise.map(t=>t[0]),...SHIP.stem.forefoot.map(t=>t[1]+SHIP.lengthBP)];
  for(let i=0;i<=74;i++)ticks.push(a+(c-a)*(.5-.5*Math.cos(Math.PI*i/74)));
  // Maintain an exact edge at the profile and a shared waterline grid.
  const stations=ticks.filter(x=>x>=start&&x<=end&&x>=0&&x<=bow)
    .sort((u,v)=>u-v).filter((x,j,r)=>!j||x-r[j-1]>1e-6);
  const side=p=>[p[0],-p[1],p[2]];
  const face=(p)=>b.face('oxide',port?p.slice().reverse():p,1,(port?p.slice().reverse():p).map(([x,,z])=>[x,z]));
  const keelLen=SHIP.stern.keelRise.at(-1)[0];
  let prev;
  for(const x of stations){
    const limits=apertureRange(x),cut=x>=a&&x<=c;
    const bottom=x>SHIP.lengthBP+SHIP.stem.forefoot.at(-1)[1]?
      SHIP.stem.perpendicularZ+(x-SHIP.lengthBP)/SHIP.stem.rake:keelZ(x);
    const low=Math.max(limits[0],bottom),high=Math.max(limits[1],bottom);
    const point=z=>{
      const w=halfBreadth(x,z);
      return [x,s*(w+Math.min(.038,w*(x<6?.137:.007))),z];
    };
    const l=[0,.011,.025,.044,.068,.107,.161,.22,.285,.357,.425,.496,.574,.667,.776,.893,1];
    const lower=l.map(t=>point(bottom+(low-bottom)*t-(cut&&t===1?.000001:0)));
    const upper=Array.from({length:14},(_,j)=>point(high+(red-high)*j/13+(cut&&!j?.000001:0)));
    if(prev){
      for(const [p,q] of [[prev.lower,lower],[prev.upper,upper]]){
        for(let j=1;j<p.length;j++)if(p[j][1]||q[j][1]||p[j-1][1]||q[j-1][1])face([p[j-1],q[j-1],q[j],p[j]]);
      }
      if(port){
        if(cut&&prev.cut){
          const u=upper[0],v=prev.upper[0],w=lower.at(-1),t=prev.lower.at(-1);
          b.face('oxide',[v,u,side(u),side(v)]);
          b.face('oxide',[t,side(t),side(w),w]);
        }
        if(x<=keelLen){
          const p=prev.lower[0],q=lower[0];
          b.face('oxide',[p,q,side(q),side(p)]);
        }
      }
    }
    prev={lower,upper,cut};
  }
}
