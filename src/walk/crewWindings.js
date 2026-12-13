import {LayoutConflict} from '../ship/relativeLayout.js';
import {height} from './structure.js';
import {raise} from './batch.js';

// The accepted route specifies the two axes, six turns and treads.
// Keep them intact. A door on E, F or G needs an existing wedge whose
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
export function cutWindings(m,r){
  const gates=[];
  for(const d of ['G','F','E']){
    const t=windingExit(r,d,(x,y)=>height(m,d,x,y));
    const name='engineer bow stairs '+(r.s>0?'port':'starboard');
    const span=m.ship.spans.find(q=>q.from===d&&q.name===name);
    let count=0;
    span.walls=span.walls.map(face=>{
      const [u,v]=face;
      const a=t.angle(u),b=t.angle(v);
      if(Math.abs(a-b)>Math.PI||(a+b)/2<t.a||(a+b)/2>t.b)return face;
      count++;
      return [raise(u,1.979),raise(v,1.979),face[2],face[3]];
    });
    if(count!==10)throw new LayoutConflict(t.id,'XY','Unexpected spiral wall segmentation');
    gates.push(t);
  }
  return gates;
}

export function gateTrim(b,m,d){
  for(const r of m.houses.tankTop.runs)for(const t of r.gates){
    if(t.d!==d)continue;
    const at=(a,h)=>[...t.at(a),t.h+h];
    for(const a of [t.a,t.b])b.rod('steel',at(a,-.044),at(a,2.016),.026,9,.026,1,true);
    for(let i=0;i<10;i++){
      const j=a=>t.a+(t.b-t.a)*a/10;
      b.beam('steel',at(j(i),1.978),at(j(i+1),1.978),.069,.068);
    }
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
