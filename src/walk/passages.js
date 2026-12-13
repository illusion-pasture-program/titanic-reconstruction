import {inside} from '../ship/partitions.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {levels} from '../ship/envelope.js';

// A run needs two parallel faces looking into the same space. Keep
// intermittent doorways in the run. Don't infer an alley from one row.
export function runs(plan){
  const spans=[];
  for(const w of plan.walls){
    if(!w.owner.ring||w.shared.length!==1||!w.axis||w.opening&&w.opening.type!=='door')continue;
    const x=w.axis==='X',i=x?0:1,j=1-i;
    const k=w.p[j],a=w.p[i],b=w.q[i],u=(a+b)/2;
    const side=inside(x?[u,k+.005]:[k+.005,u],w.owner.ring)?-1:1;
    spans.push({a,b,k,side,x,w});
  }
  const groups=new Map();
  for(const l of spans){
    if(l.side!==1)continue;
    for(const h of spans){
      const gap=h.k-l.k;
      if(l.x!==h.x||h.side!==-1||gap<.656||gap>2.05)continue;
      const a=Math.max(l.a,h.a),b=Math.min(l.b,h.b);
      if(a>=b-.00001)continue;
      const id=[l.x,l.k,h.k].join('/');
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push({a,b,l,h});
    }
  }
  const proposed=[];
  for(const fragments of groups.values()){
    let current;
    for(const r of fragments.sort((a,b)=>a.a-b.a)){
      if(!current||current.end+.003<r.a){
        current={start:r.a,end:r.b,xAxis:r.l.x,low:r.l.k,high:r.h.k,segments:[],d:plan.d};
        proposed.push(current);
      }
      current.segments.push(r);
      current.end=Math.max(current.end,r.b);
    }
  }
  return proposed.filter(t=>t.end-t.start>=2.4&&
    t.segments.some(q=>[q.l,q.h].some(p=>p.w.opening&&/stateroom|cabin|berth|parlour/.test(p.w.owner.purpose))));
}

export function runner(t){
  const width=t.high-t.low;
  if(width<.655||t.end-t.start<1.41)throw new LayoutConflict(t.d+'/passage','XY','Insufficient runner clearance');
  const k=(t.low+t.high)/2;
  const at=(u,v=0)=>t.xAxis?[u,k+v]:[k+v,u];
  const ring=[at(t.start,-.5*width),at(t.end,-.5*width),at(t.end,.5*width),at(t.start,.5*width)];
  if(!t.xAxis)ring.reverse();
  const [a,lo]=t.xAxis?[t.start,t.low]:[t.low,t.start];
  const [b,hi]=t.xAxis?[t.end,t.high]:[t.high,t.end];
  return {...t,k,width,w:Math.min(.914,width-.175),a,lo,b,hi,at,ring};
}

export function passages(nav,plan){
  const valid=[];
  if(!['A','B','C','D','E','F','G'].includes(plan.d))return valid;
  const above=levels[levels.indexOf(plan.d)+1];
  for(const t of runs(plan)){
    const q=runner(t);
    const n=Math.ceil((q.end-q.start)/.24),step=(q.end-q.start)/n;
    const clear=u=>{
      for(const v of [-1,0,1]){
        const [x,y]=q.at(u,v*q.w*.48);
        const p=nav.at(x,y,plan.d);
        if(!p||nav.blocked(x,y,p.z,.08,.048))return false;
        if(plan.rooms.some(t=>!t.noWalls&&t.a<x&&t.b>x&&t.lo<y&&t.hi>y&&inside([x,y],t.ring)))return false;
      }
      return true;
    };
    let start=null;
    for(let i=0;i<=n;i++){
      const u=q.start+step*i;
      if(i<n&&clear(u+.5*step)){start??=u;continue;}
      if(start!==null&&u-start>=2.35){
        const r=runner({...t,start:start+.07,end:u-.07});
        if(valid.some(q=>q.a<r.b-.01&&q.b>r.a+.01&&q.lo<r.hi-.01&&q.hi>r.lo+.01)){start=null;continue;}
        r.luxury=t.segments.some(q=>[q.l,q.h].some(p=>/^cabin-[a-e]-/.test(p.w.owner.id)));
        r.lamps=[];
        const count=Math.max(1,Math.round((r.end-r.start)/3.71));
        for(let j=0;j<count;j++){
          const [x,y]=r.at(r.start+(j+.5)*(r.end-r.start)/count);
          const low=nav.at(x,y,r.d),top=nav.at(x,y,above);
          if(!low||!top||top.z-low.z<2.285||top.z-low.z>3.73||nav.blocked(x,y,low.z,.08,.143))continue;
          if(![[-.183,0],[.183,0],[0,-.183],[0,.183]].every(([u,v])=>Math.abs(nav.at(x+u,y+v,above)?.z-top.z)<.036))continue;
          r.lamps.push({x,y,z:top.z-.39,d:r.d,watts:r.luxury?3.72:2.88,r});
        }
        valid.push(r);
      }
      start=null;
    }
  }
  return valid;
}
