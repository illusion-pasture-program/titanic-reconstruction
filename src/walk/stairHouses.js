import {LayoutConflict} from '../ship/relativeLayout.js';
import {height} from './structure.js';
import {along,raise} from './batch.js';

// Shipbuilder IV–V, NARA 5722336 and the second-class description on
// scan 288. The two return stairs have closed cheeks and a common
// panelled end behind the landing. The aft end sits on No. 5's boundary.
// Do not close the lobby, or enclose the independent weather-deck steps.
export function stairHouses(m){
  return m.report.climbs.filter(c=>['aftSecond','second'].includes(c.name)).map(c=>{
    const id=c.name+'/'+c.from+' stair enclosure';
    const [up,back]=c.flights;
    const x=up.start[0],end=up.finish[0],dir=Math.sign(end-x);
    const far=dir>0?Math.max(...c.landing.map(p=>p[0])):Math.min(...c.landing.map(p=>p[0]));
    const l=Math.min(...c.landing.map(p=>p[1])),h=Math.max(...c.landing.map(p=>p[1]));
    if(dir*(far-end)<.74||Math.abs(back.start[0]-end)>.02)
      throw new LayoutConflict(id,'X','Return landing cannot bear on end panel');
    if(h-l<1.6||[up.start[1],back.finish[1]].some(y=>y<l+.32||y>h-.32))
      throw new LayoutConflict(id,'Y','Stair does not clear cheeks');
    if(c.top-c.bottom<2.2)throw new LayoutConflict(id,'Z','Insufficient headroom');
    const tail=far-dir*.047;
    const ring=[[x,l+.047],[tail,l+.047],[tail,h-.047],[x,h-.047]];
    const walls=ring.slice(1).map((b,i)=>{
      const a=ring[i],z=(p,d)=>height(m,d,p[0],p[1]);
      return {a,b,z0:z(a,c.from),z1:z(b,c.from),h0:z(a,c.to),h1:z(b,c.to)};
    });
    // Only the forward lowest return is vacant. The separate second-g
    // access flight arrives under the aft F return (accessRuns.js).
    const bottom=c.name==='second'&&!m.report.climbs.some(q=>q.name===c.name&&q.to===c.from);
    const close=bottom?back.treads.at(-1).polygon.reduce((a,[,y])=>
      [Math.min(a[0],y),Math.max(a[1],y)],[Infinity,-Infinity]):null;
    return {id,d:c.from,to:c.to,walls,dir,end,far,x,l,h,z:c.z,close};
  });
}
export function encloseStairs(model,nav){
  model.stairHouses=stairHouses(model);
  for(const h of model.stairHouses)if(h.close){
    const x=h.x+h.dir*.062;
    nav.barrier([x,h.close[0]],[x,h.close[1]],height(model,h.d,x),height(model,h.to,x),h.id,.054);
  }
  for(const h of model.stairHouses)for(const w of h.walls){
    nav.barrier(w.a,w.b,Math.min(w.z0,w.z1),Math.max(w.h0,w.h1),h.id,.067,[[w.z0,w.z1],[w.h0,w.h1]]);
  }
}
export function drawHouses(b,model,d){
  for(const h of model.stairHouses??[])if(h.d===d){
    if(h.close){
      const x=h.x+h.dir*.062,y=(h.close[0]+h.close[1])/2,w=h.close[1]-h.close[0];
      const z=height(model,d,x,y),rise=height(model,h.to,x,y)-z-.096;
      b.box('oak',x,y,z,.054,w,rise);
      for(const v of [-1,1]){
        const u=y+v*w*.237;
        b.box('walnut',x-h.dir*.031,u,z+.152,.014,w*.423,rise-.302);
        b.box('oak',x-h.dir*.04,u,z+.195,.012,w*.38,rise-.388);
      }
      for(const k of [.067,.94,rise-.058])b.box('walnut',x,y,z+k-.05,.092,w,.101);
    }
    for(const w of h.walls){
      const {a,b:q}=w;
      const n=Math.max(1,Math.round(Math.hypot(a[0]-q[0],a[1]-q[1])/.77));
      const low=[a.concat(w.z0),q.concat(w.z1)],high=[a.concat(w.h0),q.concat(w.h1)];
      const base=t=>along(...low,t),top=t=>along(...high,t);
      const o=[q[1]-a[1],a[0]-q[0]],length=Math.hypot(...o);
      const at=(p,s)=>[p[0]+o[0]*h.dir*s/length,p[1]+o[1]*h.dir*s/length,p[2]];
      const rail=(p,q,r,v,key)=>b.beam(key,p,q,r,v);
      const leaf=(p,q,a,c,k)=>b.face(k,[p,q,c,a]);
      for(const dir of [-1,1]){
        const edge=(p,s)=>at(p,s*dir);
        const cover=(a,q)=>leaf(edge(a,.02),edge(q,.02),edge(top(0),.02),edge(top(1),.02),'oak');
        cover(...low);
        for(let j=0;j<n;j++){
          const u=(j+.06)/n,v=(j+.94)/n;
          const fill=(p,q)=>leaf(edge(p,.023),edge(q,.023),edge(raise(top(u),-.17),.023),edge(raise(top(v),-.17),.023),'walnut');
          fill(raise(base(u),.15),raise(base(v),.15));
          const l=u+.04/n,r=v-.04/n;
          leaf(edge(raise(base(l),.19),.026),edge(raise(base(r),.19),.026),
            edge(raise(top(l),-.21),.026),edge(raise(top(r),-.21),.026),'oak');
        }
      }
      for(const [pair,dz] of [[low,.066],[low,.94],[high,-.088]])
        rail(...pair.map(p=>raise(p,dz)),.074,.101,'walnut');
      for(const s of [0,1])rail(base(s),top(s),.073,.073,'walnut');
    }
    // The landing rests on transverse beams and the return stringers.
    for(const x of [h.end+h.dir*.064,h.far-h.dir*.119])
      b.beam('walnut',[x,h.l+.054,h.z-.189],[x,h.h-.054,h.z-.189],.128,.12);
  }
}
export function supportStairs(b,c){
  // Give open flights inclined stringers from the lower sill to the
  // upper deck edge. Keep the cut, treads and collision profile fixed.
  if(!['aft-third','aftGrand','second','aftSecond','poop-0','poop-1','bridge-aft-p','bridge-aft-s','fore-0','fore-1','bridge-fore'].includes(c.name))return;
  for(const f of c.flights){
    const dx=f.finish[0]-f.start[0],dy=f.finish[1]-f.start[1],size=Math.hypot(dx,dy);
    if(!size)continue;
    const n=[-dy/size,dx/size],path=(pt,y,z)=>[pt[0]+y*n[0],pt[1]+y*n[1],z];
    const half=Math.min(...[f.treads[0],f.treads.at(-1)].map(t=>Math.max(...t.polygon.map(p=>Math.abs((p[0]-f.start[0])*n[0]+(p[1]-f.start[1])*n[1])))));
    const wood=c.trial?'iron':'walnut';
    for(const a of [-1,1]){
      const y=a*(half-.095);
      // Keep the sill and beam head below both nosings, including the
      // flared bottom step of the aft Grand Staircase.
      const p=path(f.start,y,f.lo-.17),q=path(f.finish,y,f.hi-.195);
      b.beam(wood,p,q,.108,.178);
      b.box(wood,p[0],p[1],f.lo-.177,.175,.175,.16);
      b.box(wood,q[0],q[1],f.hi-.17,.147,.147,.153);
    }
  }
}
