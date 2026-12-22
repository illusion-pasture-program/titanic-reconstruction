import {flights} from './flights.js';
// The renderer and the walking surface both use the clipped polygons. Metres
// above the keel, positive X forward, positive Y port. A hole never becomes
// walkable merely because a deck has a reference height at that point.
import {ShapeUtils,Vector2} from 'three';
import {levels} from '../ship/envelope.js';

export function triangles(points){
  if(points.length===3)return [[0,1,2]];
  return ShapeUtils.triangulateShape(points.map(([x,y])=>new Vector2(x,y)),[]);
}
export const eyeHeight=1.60;
const step=.26,body=1.78,radius=.18;
const offsets=Array.from({length:8},(_,i)=>[.135*Math.cos(i*Math.PI/4),.135*Math.sin(i*Math.PI/4)]);
const eps=1e-6;
const tile=x=>Math.floor(x/1.5);
const key=(x,y)=>x*1024+y;
const bucket=(index,x,y)=>index.get(key(tile(x),tile(y)))??[];
function insert(index,shape,a,b,l,h){
  for(let x=tile(a-eps);x<=tile(b+eps);x++)for(let y=tile(l-eps);y<=tile(h+eps);y++){
    const id=key(x,y);
    if(!index.has(id))index.set(id,[]);
    index.get(id).push(shape);
  }
}
// Reindex only moving solids. Keep the authored fitting and every
// static barrier unchanged for maps, tours and subsequent rewinds.
const solids=new WeakMap();
export function moveSolid(box,dx,dy,dz){
  const entry=solids.get(box);
  if(!entry)return;
  const {limits,v,base}=entry;
  const a=base.a+dx,b=base.b+dx,l=base.l+dy,h=base.h+dy;
  if(v.a===a&&v.l===l&&v.lo===base.lo+dz)return;
  const bins=(a,b,l,h)=>[tile(a-radius-eps),tile(b+radius+eps),tile(l-radius-eps),tile(h+radius+eps)];
  const prev=bins(v.a,v.b,v.l,v.h),next=bins(a,b,l,h);
  if(prev.some((t,i)=>t!==next[i])){
    for(let x=prev[0];x<=prev[1];x++)for(let y=prev[2];y<=prev[3];y++){
      const list=limits.get(key(x,y)),i=list.indexOf(v);
      if(i!==-1)list.splice(i,1);
    }
    insert(limits,v,a-radius,b+radius,l-radius,h+radius);
  }
  Object.assign(v,{a,b,l,h,lo:base.lo+dz,hi:base.hi+dz});
  if(v.local){v.local.x=box.x+dx;v.local.y=box.y+dy;}
  if(v.outline)v.outline=dx||dy?box.ring.map(([x,y])=>[x+dx,y+dy]):box.ring;
}
// A casing may rake fore and aft and its top follows sheer. Clip its
// convex face to the walker height before the horizontal disc test.
function clipsFace(w,x,y,lo,hi,radius){
  function slice(p,z,above){
    const out=[];
    for(let i=0;i<p.length;i++){
      const a=p[i],b=p[(i+1)%p.length];
      const u=above?a[2]>=z:a[2]<=z,v=above?b[2]>=z:b[2]<=z;
      if(u)out.push(a);
      if(u!==v){
        const t=(z-a[2])/(b[2]-a[2]);
        out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),z]);
      }
    }
    return out;
  }
  const p=hi<w.hi?slice(w.face,hi,false):w.face;
  const q=lo>w.lo?slice(p,lo,true):p;
  let inside=false;
  for(let i=0;i<q.length;i++){
    const [a,b]=q[i],[u,v]=q[(i+1)%q.length],dx=u-a,dy=v-b;
    const len=dx*dx+dy*dy;
    const t=len?Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/len)):0;
    if((x-a-t*dx)**2+(y-b-t*dy)**2<radius*radius)return true;
    if((b>y)!==(v>y)&&x<a+(y-b)*dx/dy)inside=!inside;
  }
  return inside;
}
export function navigation(model){
  const index=new Map(),limits=new Map(),obstacles=[],surfaces=[];
  function surface(p,d,kind,id='',z,from=d,to=d){
    const tag={d,kind,id,from,to};
    const vertices=z==null?p:p.map(([x,y])=>[x,y,z]);
    for(const [i,j,k] of triangles(vertices)){
      const [x,y,h]=vertices[i],[u,v,h1]=vertices[j],[a,b,h2]=vertices[k];
      const ax=u-x,ay=v-y,bx=a-x,by=b-y,det=ax*by-ay*bx;
      if(Math.abs(det)<1e-10)continue;
      const tri={x,y,h,ux:by/det,uy:-bx/det,vx:-ay/det,vy:ax/det,d1:h1-h,d2:h2-h,tag};
      insert(index,tri,Math.min(x,u,a),Math.max(x,u,a),Math.min(y,v,b),Math.max(y,v,b));
    }
    surfaces.push({p:vertices,...tag});
  }
  for(const f of model.ship.floors)
    for(const p of [...f.faces,...f.changes])surface(p,f.d,'floor');
  for(const c of flights(model)){
    const add=(p,z,kind)=>surface(p,z<(c.bottom+c.top)/2?c.from:c.to,kind,c.name,z,c.from,c.to);
    if(c.landing)add(c.landing,c.z,'landing');
    for(const f of c.flights)for(const t of f.treads)add(t.polygon,t.z,'step');
  }
  // Walls, window sills and furniture share a swept disc test. An actual
  // doorway is a gap in the segments, not a switch that disables the wall.
  function barrier(a,b,lo,hi,id,thickness=0,profile=null){
    const [x,y]=a,[u,v]=b,dx=u-x,dy=v-y,r=radius+thickness/2;
    if(![x,y,u,v,lo,hi,r].every(Number.isFinite)||!(hi>lo))throw Error('Invalid barrier '+id);
    const wall={x,y,dx,dy,lo,hi,id,profile,r2:r*r,len:dx*dx+dy*dy};
    insert(limits,wall,Math.min(x,u)-r,Math.max(x,u)+r,Math.min(y,v)-r,Math.max(y,v)+r);
    obstacles.push(wall);
    return wall;
  }
  function panel(face,id){
    const xs=face.map(p=>p[0]),ys=face.map(p=>p[1]),zs=face.map(p=>p[2]);
    const w={face,id,lo:Math.min(...zs),hi:Math.max(...zs)};
    insert(limits,w,Math.min(...xs)-radius,Math.max(...xs)+radius,Math.min(...ys)-radius,Math.max(...ys)+radius);
    obstacles.push(w);
    return w;
  }
  function solid(box,lo,hi,id){
    const {a,b,lo:l,hi:h}=box;
    if(!(a<b&&l<h&&lo<hi&&[a,b,l,h,lo,hi].every(Number.isFinite)))throw Error('Invalid solid '+id);
    const v={solid:true,a,b,l,h,lo,hi,id};
    // Index the projected bounds but test the actual rectangular
    // fitting in its own frame. A skew berth beside a flared shell
    // otherwise occupies much of its own access aisle.
    if(box.layers)v.outline=box.ring;
    else if(box.length>0&&box.breadth>0&&Math.abs(Math.sin(box.angle*2))>1e-6){
      v.local={x:box.x,y:box.y,u:Math.cos(box.angle),v:Math.sin(box.angle),
        hx:box.length/2,hy:box.breadth/2};
    }
    insert(limits,v,a-radius,b+radius,l-radius,h+radius);
    obstacles.push(v);
    solids.set(box,{limits,v,base:{a,b,l,h,lo,hi}});
    return v;
  }
  function blocked(x,y,z,foot=.08,clearance=radius,head=body){
    for(const w of bucket(limits,x,y)){
      if(w.disabled||z+(w.solid?.08:foot)>=w.hi||z+head<=w.lo)continue;
      if(w.face){
        if(clipsFace(w,x,y,z+foot,z+head,clearance))return w.id;
        continue;
      }
      if(w.solid){
        if(w.outline){
          if(x<w.a-clearance||x>w.b+clearance||y<w.l-clearance||y>w.h+clearance)continue;
          let within=true;
          const p=w.outline;
          for(let i=0;i<p.length;i++){
            const [a,b]=p[i],[c,d]=p[(i+1)%p.length],u=c-a,v=d-b;
            if((x-a)*v>(y-b)*u)within=false;
            const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)));
            if((x-a-u*t)**2+(y-b-v*t)**2<clearance**2)return w.id;
          }
          if(within)return w.id;
          continue;
        }
        if(w.local){
          const t=w.local,a=x-t.x,b=y-t.y;
          const dx=Math.max(0,Math.abs(a*t.u+b*t.v)-t.hx);
          const dy=Math.max(0,Math.abs(b*t.u-a*t.v)-t.hy);
          if(dx*dx+dy*dy<clearance*clearance)return w.id;
          continue;
        }
        const dx=Math.max(0,w.a-x,x-w.b),dy=Math.max(0,w.l-y,y-w.h);
        if(dx*dx+dy*dy<clearance*clearance)return w.id;
        continue;
      }
      const a=x-w.x,b=y-w.y,t=w.len?Math.max(0,Math.min(1,(a*w.dx+b*w.dy)/w.len)):0;
      if((a-t*w.dx)**2+(b-t*w.dy)**2>=(clearance===radius?w.r2:(Math.sqrt(w.r2)-radius+clearance)**2))continue;
      // A long wall under rising sheer must not block feet on the
      // deck above. Clip against the ends of the wall at this station.
      if(w.profile){
        const [low,high]=w.profile;
        if(z+foot>=high[0]+t*(high[1]-high[0])||z+head<=low[0]+t*(low[1]-low[0]))continue;
      }
      return w.id;
    }
    return null;
  }
  function hits(x,y,fn){
    for(const t of bucket(index,x,y)){
      const dx=x-t.x,dy=y-t.y,u=dx*t.ux+dy*t.uy;
      if(u< -eps||u>1+eps)continue;
      const v=dx*t.vx+dy*t.vy;
      if(v< -eps||u+v>1+eps)continue;
      if(fn(t.h+t.d1*u+t.d2*v,t.tag))return true;
    }
    return false;
  }
  function at(x,y,d){
    let found;
    hits(x,y,(z,tag)=>{
      if(tag.d===d&&tag.kind==='floor'&&(!found||found.z<z))found={x,y,z,...tag};
    });
    return found;
  }
  // A local platform can leave a second walkable floor directly below it.
  // Keep ordinary search points on the deck, plus the separate short flight.
  function supports(x,y,d){
    const out=[];
    hits(x,y,(z,tag)=>{
      if(tag.d!==d||tag.kind!=='floor'&&!(tag.kind==='step'&&tag.from===d&&tag.to===d))return;
      if(!out.some(t=>Math.abs(t.z-z)<.0001))out.push({x,y,z,...tag});
    });
    return out;
  }
  function reason(p){
    if(!p)return 'No floor';
    const {x,y,z}=p;
    // Where an outside stair ends against the wall below its landing
    // the shoe can cross the last riser. A solid item is never a riser.
    const collision=blocked(x,y,z,p.kind==='step'?step:.08);
    if(collision)return collision;
    if(hits(x,y,h=>h>z+step+eps&&h<z+body+.07))return 'Overhead';
    for(const [dx,dy] of offsets){
      // Let a perimeter sample straddle a seam up to 2.7 mm wide at
      // the curved first tread. The foot centre always needs real support.
      const near=h=>Math.abs(h-z)<.49;
      if(!hits(x+dx,y+dy,near)&&!hits(x+.98*dx,y+.98*dy,near))return 'Edge';
    }
    return '';
  }
  function next(p,x,y){
    let best;
    hits(x,y,(z,tag)=>{
      // A stair normally starts on top of a continuous floor. Step onto
      // the highest reachable tread rather than continuing underneath.
      if(Math.abs(z-p.z)<=step+eps&&(!best||z>best.z))best={x,y,z,...tag};
    });
    return best&&!reason(best)?best:null;
  }
  function move(p,dx,dy,slide=true){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.045));
    dx/=n;dy/=n;
    for(let i=0;i<n;i++){
      let q=next(p,p.x+dx,p.y+dy);
      if(!q&&slide&&dx&&dy)q=next(p,p.x+dx,p.y)??next(p,p.x,p.y+dy);
      if(!q)break;
      p=q;
    }
    return p;
  }
  function nearest(d,x,y,max=6){
    if(!levels.includes(d)||![x,y,max].every(Number.isFinite))return null;
    const p=at(x,y,d);
    if(!reason(p))return p;
    for(let r=.2;r<=max;r+=.2){
      const n=Math.ceil(Math.PI*2*r/.22);
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n;
        const q=at(x+Math.cos(a)*r,y+Math.sin(a)*r,d);
        if(!reason(q))return q;
      }
    }
    return null;
  }
  return {at,supports,blocked,barrier,panel,solid,reason,move,next,nearest,surface,surfaces,obstacles};
}
