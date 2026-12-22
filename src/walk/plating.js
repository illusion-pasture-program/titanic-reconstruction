import {reviewPart} from './batch.js';
import {gathered} from './textiles.js';
import {hawse} from './hawse.js';
import {closedGangway,sideContour} from './sideDoors.js';
import {plateUV} from './shellFinish.js';
import {liningBreadth,trimRun,trimBands} from './roomTrim.js';
import {brightPort} from './weatherLights.js';
import {ShapeUtils,Vector2} from 'three';
import {apertureRange} from '../ship/sailingFit.js';
import {keelZ,xFwd,xAft,halfBreadth,PROFILE,X_BOW,X_STERN,deckZ} from '../ship/hull.js';
import {platingTop,wellReturn} from '../ship/platingTop.js';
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
    Array.from({length:32},(_,i)=>{
      const t=i*Math.PI/16;
      return [Math.cos(t),Math.sin(t)];
    });
  return (add=0,depth=0)=>pts.map(([u,v])=>point(x+u*rx*(1+add/p.w*2),z+v*(rz+add),depth));
}

export function port(batch,p,point=(x,z,depth=0)=>[x,p.side*(shellBreadth(x,z)+depth),z]){
  if(p.kind==='sideDoor')return closedGangway(batch,p);
  if(p.kind==='hawse')return hawse(batch,p);
  batch=reviewPart(batch,'sidelight');
  const ring=aperture(p,point);
  const opening=ring(),out=ring(0,.015),inner=ring(-.008,-.12);
  const outer=p.d==='C'?'paint':'gunmetal';
  batch.loft(outer,ring(.024,.013),out);
  batch.loft(outer,ring(.024,0),ring(.024,.013));
  batch.loft('iron',out,inner,.65);
  batch.loft('brass',inner,ring(.038,-.122));
  // Seat the raised brass face back against the lining. At a rake
  // the unsupported outer edge used to look like a second loose ring.
  batch.loft('brass',ring(.038,-.122),ring(.038,-.097));
  const glass=ring(-.004,-.045);
  const key=brightPort(p)?'litPort':'glass';
  const indices=Array.from({length:glass.length-2},(_,i)=>[0,i+1,i+2]).flat();
  // The outboard face of the glazing sees the outside reflection.
  if(p.side===(p.kind==='box'?-1:1))indices.reverse();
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
const chordTolerance=.017;
function emitPlate(batch,key,p){
  // Terminate the skin at the true profile instead of leaving a fin.
  if(p.every(t=>t[1]===0))return;
  const q=p.map(t=>t[1]===0?[Math.max(xAft(t[2]),Math.min(t[0],xFwd(t[2]))),0,t[2]]:t);
  const sign=Math.sign(q.find(t=>t[1]!==0)?.[1]??1);
  const shell=key==='black'||key==='ivory'||key==='gold';
  batch.face(key,q,1,q.map(([x,y,z])=>{
    const u=x<-4?x+sign*y*Math.min(1,(-4-x)/3):x;
    return shell?plateUV(u,x,z):[u,z];
  }));
}
// The back of the external plating is not the finish in a cabin.
// Return the lining to the same brass lips as the actual clear lights.
// Both faces of the skin therefore have exactly the same openings.
export function shellLining(batch,r,base,ceiling,bank=r,tubes=[]){
  const side=bank.shellSide,[a,b]=bank.shellSpan;
  const point=(x,z,depth=0)=>{
    return [x,side*(liningBreadth(x,z)+depth),z];
  };
  const lower=x=>point(x,base(x));
  const upper=x=>point(x,ceiling(x));
  const second=r.id==='d-second',exposed=r.id==='f-swimming';
  const wood=second||r.purpose.includes('sitting room'),m=exposed?'white':second?'oak':wood?'walnut':'cream';
  const glass=(r.sidelights??[]).filter(t=>t.side===side&&t.x>=a&&t.x<b);
  const openings=glass.map(p=>aperture(p,point)(.013));
  const gangways=(r.sideDoors??[]).filter(t=>t.side===side);
  for(const t of gangways)openings.push(sideContour(t,-.097));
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
    if(allowance>.038){
      const radius=Math.min(.07,allowance);
      batch.loft(trim,ring(.038,-.014),ring(radius,-.008));
      batch.loft(trim,ring(radius,-.008),ring(radius,0));
    }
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
    // Exposed shell lights also retain their hinge and closing dogs.
    // Use the actual aperture on bare frames as on the lined decks.
    if(exposed){
      // The bath has 12-inch ports. Seat a compact hinge and dogs
      // around the drilled circle, clear of the opening itself.
      const lip=ring(.016,-.044);
      batch.loft('paint',ring(.019,-.01),lip,.86);
      batch.loft('white',lip,ring(.042,-.046));
      batch.loft('white',ring(.042,-.046),ring(.042,-.01),.86);
      for(const s of [-1,1]){
        const u=x+s*(rx+.029);
        batch.rod('brass',point(u,z,-.046),point(u,z,-.084),.013,10,.017,.89,true);
        batch.rod('gunmetal',point(u,z-.037,-.084),point(u,z+.037,-.084),.009,8,.009,1,true);
      }
      const high=z+rz+.028;
      batch.rod('brass',point(x-.052,high,-.055),point(x+.052,high,-.055),.016,12,.016,1,true);
      continue;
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
  for(const t of gangways)xs.push(t.x-t.rx-.056,t.x+t.rx+.056);
  xs.sort((u,v)=>u-v);
  const outline=xs.map(lower).concat(xs.map(upper).reverse());
  plate(batch,m,outline,openings,point);
  if(exposed)return; // Open steel frames, without the domestic trim bands.
  for(let i=0;i<xs.length-1;i++){
    const x=xs[i],u=xs[i+1];
    for(const [h,w,d] of trimBands){
      if(h>0&&gangways.some(t=>x<t.x+t.rx+.056&&u>t.x-t.rx-.056))continue;
      if(h===.774&&pipes.some(t=>x<=t.x+t.rx&&u>=t.x-t.rx))continue;
      if(h>0&&glass.some(t=>t.h-t.rz<h+w/2+.09))continue;
      const at=(end,depth,dz)=>{
        const inset=Math.min(depth,(u-x)*.45);
        const t=end?u-(u===b?inset:0):x+(x===a?inset:0);
        return point(t,(h<0?ceiling(t):base(t))+h+dz,-depth);
      };
      const crease=r.d==='D'&&x<SHIP.form.runFrom?SHIP.stern.postTop:null;
      if((x<0||x>.25)&&[0,1].every(j=>side*at(j,d,-w/2)[1]>.04))
        trimRun(batch,wood?'walnut':r.skin==='white'?'white':'oak',at,d,w,h===.082?.7:1,crease);
    }
  }
  if(!wood||!r.upperLights||r.id==='cabin-c-55')return;
  // The furnished C plan shows a shallow element along the window side.
  // Pelmet and drapery are a decorative interpretation, not measurements.
  const at=(x,z,v=.058)=>point(x,base(x)+z,-v);
  const top=ceiling(r.x)-base(r.x)-.19;
  batch.beam('walnut',at(a,top),at(b,top),.129,.134);
  batch.beam('gold',at(a,top-.043,.129),at(b,top-.043,.129),.016,.012);
  for(const s of [-1,1]){
    const end=s<0?a:b;
    gathered(batch,'floral',(u,v,f,z)=>at(end-s*(.048+(.36-.094*Math.sin(v*Math.PI))*u),top-.043-z,.124+f),
      {drop:top-.886,width:.36,depth:.02,folds:6});
  }
}
// Earcut can span a whole deck with a triangle nearly tangent to a
// porthole. Mapping that sliver onto the flared shell can fold it back
// on itself. Legalize internal diagonals in the drawing plane before
// lifting the mesh. Panel edges and reveal edges have no opposite face
// in this patch, so they can never be flipped.
function fairTriangles(points,faces){
  const n=points.length;
  const area=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
  const cot=(a,b,c)=>((a[0]-c[0])*(b[0]-c[0])+(a[2]-c[2])*(b[2]-c[2]))/area(a,b,c);
  const owner=new Map(),queue=[];
  function register(f){
    for(let j=0;j<3;j++){
      const a=f[j],b=f[(j+1)%3];
      owner.set(a*n+b,f);
      if(owner.has(b*n+a))queue.push([a,b]);
    }
  }
  for(const f of faces)register(f);
  while(queue.length){
    const [i,j]=queue.pop(),left=owner.get(i*n+j),right=owner.get(j*n+i);
    if(!left||!right)continue;
    const k=left[(left.indexOf(i)+2)%3],l=right[(right.indexOf(j)+2)%3];
    const a=points[i],b=points[j],c=points[k],d=points[l];
    // A fairing flip may not bridge a crease that was explicitly cut.
    if(a[2]===SHIP.stern.postTop&&b[2]===a[2]&&Math.min(a[0],b[0])<SHIP.form.runFrom)continue;
    if(area(c,d,b)<=1e-10||area(d,c,a)<=1e-10)continue;
    if(!(cot(a,b,c)+cot(b,a,d)<-1e-8))continue;
    owner.delete(i*n+j);owner.delete(j*n+i);
    left[0]=k;left[1]=l;left[2]=j;
    right[0]=l;right[1]=k;right[2]=i;
    register(left);register(right);
  }
}
function plate(batch,key,panel,holes,point){
  const faces=ShapeUtils.triangulateShape(as2(panel),holes.map(as2));
  const p=panel.concat(...holes);
  if(faces.length!==p.length+2*holes.length-2)throw Error('Incomplete shell panel at '+p[0]);
  const reverse=panel.some(t=>t[1]>0);
  const fixed=new Map();
  for(const r of holes)r.forEach((v,i)=>fixed.set(v,[r[(i+1)%r.length],r[(i+r.length-1)%r.length]]));
  surface(batch,key,p,faces,point,fixed,reverse);
}

// Both triangles sharing an edge must agree on whether and where to
// split it. Refining each triangle separately can leave a long chord
// opposite many curved pieces, especially across the raked counter.
function subdivide(faces,split){
  const next=[];
  for(const face of faces){
    const [a,b,c]=face,u=split(a,b),v=split(b,c),w=split(c,a);
    if(u===undefined&&v===undefined&&w===undefined){next.push(face);continue;}
    if(u&&v&&w){next.push([a,u,w],[b,v,u],[c,w,v],[u,v,w]);continue;}
    const cuts=[u,v,w],k=cuts.findIndex((m,i)=>m&&!cuts[(i+2)%3]);
    const i=face[k],j=face[(k+1)%3],l=face[(k+2)%3];
    const m=cuts[k],r=cuts[(k+1)%3];
    next.push([i,m,l]);
    if(r)next.push([m,j,r],[m,r,l]);
    else next.push([m,j,l]);
  }
  return next;
}

// Re-check the diagonals after each breadth subdivision. A split made to
// follow the curve must not reintroduce slivers in the next generation.
function surface(batch,key,p,faces,point,fixed,reverse){
  const post=SHIP.stern.postTop;
  const atReturn=p[0][0]<SHIP.form.runFrom&&p.some(q=>q[2]<=post)&&p.some(q=>q[2]>=post);
  const passes=atReturn?10:6;
  for(let pass=0;pass<passes;pass++){
    if(pass<6)fairTriangles(p,faces);
    const n=p.length,mid=new Map();
    const split=(i,j)=>{
      const id=Math.min(i,j)*n+Math.max(i,j);
      if(mid.has(id))return mid.get(id);
      const a=p[i],b=p[j];
      if(fixed?.get(a)?.includes(b))return;
      if(atReturn&&(a[2]-post)*(b[2]-post)<0){
        // Between the D sole and the turn of the counter the width
        // can change slope by over 4 m per metre. A midpoint split
        // alone leaves the inside lining sticking through the paint.
        const x=a[0]+(b[0]-a[0])*(post-a[2])/(b[2]-a[2]);
        mid.set(id,p.length);
        return p.push(point(x,post))-1;
      }
      if(Math.hypot(a[0]-b[0],a[2]-b[2])<.075)return;
      const q=point((a[0]+b[0])/2,(a[2]+b[2])/2);
      if(Math.abs(q[1]-(a[1]+b[1])/2)<=chordTolerance)return;
      mid.set(id,p.length);
      return p.push(q)-1;
    };
    const next=subdivide(faces,split);
    if(!mid.size)break;
    faces=next;
  }
  for(const [a,b,c] of faces)emitPlate(batch,key,reverse?[p[c],p[b],p[a]]:[p[a],p[b],p[c]]);
}

// Above the sternpost, the reference for the entire afterbody changes
// from the perpendicular to the raked counter. Include that break on
// both sides of the join, even when it lies just above D deck.
function seamLevels(x,a,b){
  const heights=[a,b],post=SHIP.stern.postTop;
  if(a<post&&post<b&&x<SHIP.form.runFrom)heights.splice(1,0,post);
  const result=[];
  for(let i=1;i<heights.length;i++){
    const z=heights[i-1],h=heights[i]-z,n=Math.ceil(h/.24);
    if(i>1)result.push(z);
    for(let j=1;j<n;j++)result.push(z+h*j/n);
  }
  return result;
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
    if(depth<6&&b-a>=.075&&Math.abs(shellBreadth(x,z)-.5*(shellBreadth(x,a)+shellBreadth(x,b)))>chordTolerance){
      vertical(a,z,depth+1);
      knots.push(point(x,z));
      vertical(z,b,depth+1);
    }
  }
  for(let j=1;j<levels.length;j++){
    if(j>1)knots.push(point(x,levels[j-1]));
    let from=levels[j-1];
    for(const z of seamLevels(x,from,levels[j])){
      vertical(from,z);
      knots.push(point(x,z));
      from=z;
    }
    vertical(from,levels[j]);
  }
  const panel=bottom.concat(knots,top.reverse(),seam);
  const openings=windows.map(p=>port(batch,p,point));
  const u=p=>p[0]+Math.abs(p[1]);
  const chart=ring=>ring.map(p=>new Vector2(u(p),p[2]));
  const indices=ShapeUtils.triangulateShape(chart(panel),openings.map(chart));
  const all=panel.concat(...openings);
  const fixed=new Map();
  for(const r of [panel,...openings])r.forEach((v,i)=>fixed.set(v,[r[(i+1)%r.length],r[(i+r.length-1)%r.length]]));
  let faces=indices;
  for(let pass=0;pass<10;pass++){
    if(pass<6)fairTriangles(all.map(p=>[u(p),0,p[2]]),faces);
    const n=all.length,mid=new Map();
    const split=(i,j)=>{
      const id=Math.min(i,j)*n+Math.max(i,j);
      if(mid.has(id))return mid.get(id);
      const p=all[i],v=all[j];
      if(fixed.get(p)?.includes(v)||p[0]===0&&v[0]===0)return;
      const x=(p[0]+v[0])/2,y=Math.abs(p[1]+v[1])/2,z=(p[2]+v[2])/2;
      if(Math.hypot(p[2]-v[2],u(p)-u(v))<.075||Math.abs(shellBreadth(x,z)-y)<.003)return;
      const target=x+y;
      let lo=xAft(z),hi=Math.min(target,xs.at(-1));
      if(hi-lo<.000002)return;
      for(let k=0;k<26;k++){
        const j=(lo+hi)/2;
        if(j+shellBreadth(j,z)<target)lo=j;else hi=j;
      }
      if(Math.abs(x-hi)<.003)return;
      mid.set(id,all.length);
      return all.push(point(hi,z))-1;
    };
    const next=subdivide(faces,split);
    if(!mid.size)break;
    faces=next;
  }
  for(const [a,b,c] of faces){
    const q=side>0?[all[c],all[b],all[a]]:[all[a],all[b],all[c]];
    batch.face(key,q,1,q.map(p=>plateUV(u(p),p[0],p[2])));
  }
}

export function skin(batch,ports){
  for(const side of [-1,1]){
    const point=(x,z,depth=0)=>[x,side*(shellBreadth(x,z)+depth),z];
    for(const [k,start] of limit.slice(0,-1).entries()){
      const end=limit[k+1],n=Math.ceil((end-start)/.54);
      // The old silhouette includes the rails in the bulwark height.
      // NARA profile shows open rails at both raised ends on B.
      const top=x=>k===0||k===4?deckZ('B',x)+.09:platingTop(Math.max(start+.000001,Math.min(end-.000001,x)));
      const set=ports.filter(p=>p.x>=start&&p.x<end&&p.side===side);
      const ticks=Array.from({length:n+1},(_,j)=>j===n?end:start+(end-start)*j/n);
      if(k===1||k===3)for(let j=1;j<=24;j++){
        const dx=wellReturn*(1-Math.cos(j*Math.PI/48));
        ticks.push(start+dx,end-dx);
      }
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
        // Both neighbours use the same vertical samples at a pierced
        // panel's seams. This keeps the rim's triangles local without
        // opening cracks in the adjacent unpierced plating.
        const seam=i=>seamLevels(xs[i],low[i][2],up[i][2]).map(z=>point(xs[i],z));
        let left=seam(initial);
        for(let i=initial;i<xs.length-1;){
          const g=groups[idx];
          const j=i;
          let holes=[];
          if(g&&Math.abs(xs[i]-g.a)<.00001){
            while(xs[i]<g.b-.00001)i++;
            holes=g.ports.map(p=>port(batch,p,point));
            idx++;
          }else if(groups.length||up[i][2]-low[i][2]>.24){
            // Ticks belonging to other decks can be millimetres apart.
            // Retain them on the paint boundary without extending them
            // across the full height of this panel.
            i++;
            const end=g?.a??xs.at(-1);
            while(i<xs.length-1&&xs[i]<end-.00001&&(xs[i]-xs[j]<.38||end-xs[i]<.18))i++;
          }else{
            const q=[low[i],low[i+1],up[i+1],up[i]];
            if(q.some(p=>Math.abs(p[1])>1e-6)){
              surface(batch,key,q,[[0,1,2],[0,2,3]],point,null,side>0);
            }
            i++;
            continue;
          }
          const right=seam(i);
          const panel=[...low.slice(j,i+1),...right,...up.slice(j,i+1).reverse(),...left.reverse()];
          plate(batch,key,panel,holes,point);
          left=right;
        }
        if(idx!==groups.length)throw Error('Missing aperture at '+groups[idx].x);
      }
      underwater(batch,side,xs);
      if(k===0||k===4)for(let i=1;i<xs.length;i++)
        batch.beam('paint',point(xs[i-1],top(xs[i-1])),point(xs[i],top(xs[i])),.12,.055);
      if(k===1||k===3){
        // Sweep a continuous cap normal to the changing slope.
        let prev;
        for(const [i,x] of xs.entries()){
          const a=xs[Math.max(0,i-1)],b=xs[Math.min(xs.length-1,i+1)];
          const angle=Math.atan2(top(b)-top(a),b-a);
          const at=(s,h)=>point(x-h*Math.sin(angle),top(x)+h*Math.cos(angle),s);
          const ring=[at(-.06,-.0275),at(.06,-.0275),at(.06,.0275),at(-.06,.0275)];
          if(prev)batch.loft('teak',prev,ring,1,[b-a,0,top(b)-top(a)]);
          prev=ring;
        }
      }
    }
  }
}

// Intersect the superellipse exactly at each station. The upper and
// lower surfaces meet at both tips, without coarse zero-width triangles
// cutting across the screw disc. The swept boss arms are separate parts.
export {apertureRange};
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
