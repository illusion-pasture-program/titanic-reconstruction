import {LayoutConflict} from '../ship/relativeLayout.js';
import {height} from './structure.js';
import {raise} from './batch.js';
import {roundRail} from './curves.js';

// The accepted route specifies the two axes, six turns and treads.
// Keep them intact. A gate on E, F or G needs an existing wedge whose
// outer rim meets the real deck, with enough headroom before the next turn.
export function windingExit(run,d,deck){
  const {steps,x,y,radius,s,id}=run;
  const angle=([u,v])=>Math.atan2((v-y)*s,u-x);
  const h=deck(x+radius,y);
  const j=steps.findIndex(t=>Math.abs(t.z-h)<.074);
  const tread=steps[j],point=run.path[j+2];
  const fail=(axis,why)=>{throw new LayoutConflict(id+'/'+d,axis,why);};
  if(j<1||!tread)fail('Z','No tread at deck height');
  const theta=angle(point);
  const step=Math.PI/24;
  const centre=Math.round(theta/step);
  const a=(centre-5)*step,b=(centre+5)*step;
  if(Math.abs(theta)>.37||2*radius*Math.sin((b-a)/2)<.66)fail('XY','Landing misses forward sector');
  const above=steps.slice(j+1).find(t=>Math.abs(angle(t.polygon[2])-theta)<.18&&t.z>h+1);
  if(!above||above.z-h<2.04)fail('Z','Insufficient headroom');
  const at=(angle,r=radius)=>[x+r*Math.cos(angle),y+s*r*Math.sin(angle)];
  const foot=at(theta,radius+.362),z=deck(...foot);
  if(Math.abs(z-tread.z)>.1)fail('Z','Excessive sill');
  return {id:id+'-'+d,d,a,b,j:j+2,theta,z,h,at,foot:[...foot,z],s,point,angle};
}
export function guardPoint(m,r,t,a){
  const p=t.at(a,r.radius+.055);
  return [...p,height(m,t.d,...p)];
}

// A broad sector at each opening, as in the Britannic photographs.
// The source wedges establish the winding, count, turn boundaries and
// rises. Redistribute the goings between gates in the walk model only.
export function landingSectors(r){
  const tau=2*Math.PI,top=r.steps.length-1;
  const first=r.gates[0],start=first.j-2;
  // Find the preceding turn in the signed data, even if its start is
  // rotated a few degrees from the longitudinal axis.
  let from=start,travel=0;
  while(from>0&&travel<tau-.001){
    const p=r.steps[from].polygon;
    travel+=(first.angle(p[p.length/2-1])-first.angle(p[0])+tau)%tau;
    from--;
  }
  from++;
  const boundaries=[[from,first.angle(r.steps[from].polygon[0])]];
  const landings=new Map();
  for(const g of r.gates){
    const j=g.j-2;
    landings.set(j,g);
    boundaries.push([j,g.a],[j+1,g.b]);
  }
  boundaries.push([top,first.angle(r.steps[top].polygon[0])]);
  for(let k=1;k<boundaries.length;k++){
    const [a,u]=boundaries[k-1],[b,v]=boundaries[k];
    const angle=(v-u+tau)%tau;
    if(b<=a||angle<.001||(!landings.has(a)&&angle/(b-a)<.2))
      throw new LayoutConflict(r.id,'XY','Insufficient going between spiral landings');
    for(let i=a;i<b;i++){
      const t=r.steps[i],gate=landings.get(i);
      const at=f=>u+angle*(i-a+f)/(b-a);
      const n=gate?10:4;
      const arc=radius=>Array.from({length:n+1},(_,j)=>first.at(at(j/n),radius));
      const polygon=arc(r.radius).concat(arc(.055).reverse());
      r.steps[i]={...t,polygon,landing:gate?.d};
      if(!gate)r.path[i+2]=[...first.at(at(.5),r.radius*.627),t.z];
    }
  }
  r.steps[top]={...r.steps[top],landing:'D'};
}

// The number of treads between successive openings changes by deck.
// At D the visitor is looking down the last flight from its head.
export function windingPlan(r,d){
  const start=d==='tankTop'?0:r.steps.findIndex(step=>step.landing===d);
  if(start<0)return [];
  const result=[],direction=d==='D'?-1:1;
  let left=2*Math.PI;
  for(let i=start;left>1e-5&&r.steps[i];i+=direction){
    const step=r.steps[i],p=step.polygon,n=p.length/2;
    const {angle,at}=r.headGate,a=angle(p[0]),b=angle(p[n-1]);
    const span=(b-a+2*Math.PI)%(2*Math.PI);
    if(span<=left+1e-5)result.push(step);
    else{
      // The next landing can start a few degrees before this one.
      // Clip the farthest sector to the uncovered part of the plan.
      const first=direction>0?a:b-left;
      const arc=point=>{
        const radius=Math.hypot(point[0]-r.x,point[1]-r.y);
        return Array.from({length:n},(_,k)=>at(first+left*k/(n-1),radius));
      };
      result.push({...step,polygon:arc(p[0]).concat(arc(p.at(-1)).reverse())});
    }
    left-=span;
  }
  return result.reverse();
}
export function cutWindings(m,r){
  const gates=[];
  for(const d of ['G','F','E']){
    const t=windingExit(r,d,(x,y)=>height(m,d,x,y));
    const name='engineer bow stairs '+(r.s>0?'port':'starboard');
    const span=m.ship.spans.find(q=>q.from===d&&q.name===name);
    let count=0;
    // Plate V outlines the lower trunk on orlop. From G up, interpret
    // the open sectors as guarded landings. Keep the original opening
    // in the collision model and the approved steps and landing heights.
    span.guard=true;
    span.walls=span.walls.flatMap(face=>{
      const [u,v]=face;
      const a=t.angle(u),b=t.angle(v);
      if(Math.abs(a-b)>Math.PI||(a+b)/2<t.a||(a+b)/2>t.b){
        const p=guardPoint(m,r,t,a),q=guardPoint(m,r,t,b);
        return [[p,q,raise(q,guardHeight),raise(p,guardHeight)]];
      }
      count++;
      return [];
    });
    if(count!==10)throw new LayoutConflict(t.id,'XY','Unexpected spiral wall segmentation');
    gates.push(t);
  }
  return gates;
}

export const guardHeight=.94, guardCurb=.052;
export function gateTrim(b,m,d){
  for(const r of m.houses.tankTop.runs){
    const t=r.gates.find(t=>t.d===d)??(d==='D'?r.headGate:null);
    if(!t)continue;
    const sweep=t.a+2*Math.PI-t.b;
    const count=Math.ceil(sweep*(r.radius+.055)/.205),n=count*6;
    const rim=Array.from({length:n+1},(_,i)=>guardPoint(m,r,t,t.b+sweep*i/n));
    // A low raised curb, vertical bars and a single round handrail.
    const edge=offset=>rim.map(([x,y,z])=>[x+(x-r.x)*offset,y+(y-r.y)*offset,z]);
    const inside=edge(-.029),outside=edge(.029);
    const section=i=>[inside[i],outside[i],raise(outside[i],guardCurb),raise(inside[i],guardCurb)];
    for(let i=1;i<=n;i++)b.loft('iron',section(i-1),section(i));
    b.face('iron',section(0));b.face('iron',section(n).reverse());
    for(let i=0;i<=n;i+=6){
      const p=rim[i],end=i===0||i===n,rad=end?.019:.011;
      b.rod('iron',raise(p,.05),raise(p,guardHeight),rad,10,rad,1,false,true);
      b.rod('gunmetal',raise(p,.052),raise(p,.085),rad+.008,10,rad+.004,1,true,true);
    }
    roundRail(b,'gunmetal',rim.map(p=>raise(p,guardHeight)),.022);
  }
}

// Path segments start at real deck points. A through trip stays inside
// the shaft instead of stepping out at every intermediate level.
export function windingPath(r,a,b){
  const idx=d=>d==='D'?r.path.length-1:d==='tankTop'?0:r.gates.find(t=>t.d===d).j;
  const i=idx(a),j=idx(b);
  const start=r.gates.find(t=>t.d===a),end=r.gates.find(t=>t.d===b);
  const path=r.path.slice(Math.min(i,j),Math.max(i,j)+1);
  if(i>j)path.reverse();
  if(start)path.unshift(start.foot);
  if(end)path.push(end.foot);
  return path;
}
