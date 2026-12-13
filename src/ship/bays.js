// Layout parents between named transverse references. Above the top of
// a bulkhead the boundary is a construction line only. All dimensions in m.
import {SHIP} from './shipDef.js';
import {levels} from './envelope.js';
import {currentFrame,liveRoom} from '../../alignment/published-electric.mjs';
import {LayoutConflict} from './relativeLayout.js';

const index=d=>levels.indexOf(d);
const eps=1e-7;
export function planArea(p){
  return Math.abs(p.reduce((n,[x,y],i)=>{
    const [u,v]=p[(i+1)%p.length];return n+x*v-y*u;
  },0))/2;
}
function clip(p,dist){
  const out=[];
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length],d=dist(a),e=dist(b);
    if(d>=0)out.push(a);
    if(d*e<0)out.push(a.map((v,k)=>v+(b[k]-v)*d/(d-e)));
  }
  return out;
}
export function divisions(d,frame=currentFrame,room=liveRoom){
  const refs=SHIP.bulkheads.map(b=>{
    const active=index(d)<index(b.top),step=SHIP.bulkheadSteps[b.id];
    const base=frame.station(b.id);
    const dx=b.id==='M'&&['tankTop','orlop','G'].includes(d)?room.fore-room.M:
      active&&step&&index(d)>=index(step.from)?step.dx:0;
    const x=base+dx;
    const offsets=b.id==='M'&&d==='tankTop'?
      [[-room.outer,x],[-room.inner,base],[room.inner,base],[room.outer,x]]:[];
    return {id:b.id,active,top:b.top,x,offsets};
  });
  return [{id:'stern',x:-Infinity},...refs,{id:'bow',x:Infinity}];
}
export function lineAt(ref,y){
  const p=ref.offsets;
  if(p?.length)for(let i=1;i<p.length;i++){
    const [a,u]=p[i-1],[b,v]=p[i];
    if(y>=a&&y<=b)return u+(v-u)*(y-a)/(b-a);
  }
  return ref.x;
}
function pieces(p,l,h){
  const ys=p.map(q=>q[1]),lo=Math.min(...ys),hi=Math.max(...ys);
  const breaks=(l.offsets?.length?l:h).offsets?.map(([y])=>y).filter(y=>lo<y&&y<hi)??[];
  const result=[];
  for(const [i,y] of [...breaks,hi].entries()){
    const a=i?breaks[i-1]:lo;
    let q=breaks.length?clip(clip(p,v=>v[1]-a),v=>y-v[1]):p;
    q=clip(clip(q,([x,y])=>x-lineAt(l,y)),([x,y])=>lineAt(h,y)-x);
    if(planArea(q)>1e-10)result.push(q);
  }
  return result;
}
export function compileBays(ship,report,frame=currentFrame,room=liveRoom,divide=divisions){
  const cells=[],routes=[];
  const bays=SHIP.compartments.map(({name},i)=>({
    id:(SHIP.bulkheads[i-1]?.id??'stern')+'-'+(SHIP.bulkheads[i]?.id??'bow'),name
  }));
  for(const f of ship.floors){
    const d=f.d,refs=divide(d,frame,room);
    const sheets=[...f.faces,...f.changes],sum=ps=>ps.reduce((n,p)=>n+planArea(p),0);
    let total=0;
    for(const [i,bay] of bays.entries()){
      const aft=refs[i],fore=refs[i+1],id=bay.id+'/'+d;
      const limit=(r,fn)=>fn(r.x,...(r.offsets??[]).map(q=>q[1]));
      const a=limit(aft,Math.min),b=limit(fore,Math.max);
      if(!(limit(aft,Math.max)<limit(fore,Math.min)))throw new LayoutConflict(id,'X','Reversed bulkheads');
      const faces=sheets.filter(q=>q[1][0]>a&&q[0][0]<b).flatMap(p=>pieces(p,aft,fore));
      if(!faces.length)continue;
      const area=sum(faces),points=faces.flat(),xs=points.map(p=>p[0]);
      const holes=f.holes.filter(c=>c.b>a+eps&&c.a<b-eps&&pieces(c.outline,aft,fore).length);
      const cell={id,d,bay:bay.id,aft,fore,faces,area,holes,
        x:[Math.min(...xs),Math.max(...xs)],routes:[]};
      cells.push(cell);total+=area;
    }
    if(Math.abs(total-sum(sheets))>1e-5)throw new LayoutConflict(d,'XY','Lost or duplicated deck area');
  }
  for(const [i,c] of report.climbs.entries()){
    const ends=[[],[]],id=c.name+'/'+c.from+'-'+c.to+'/'+i;
    const refs=divide(c.from,frame,room);
    for(const f of c.flights){
      const [a,b]=f.start,[u,v]=f.finish,L=Math.hypot(u-a,v-b);
      for(const [j,d,s,x,y] of [[0,c.from,-1,a,b],[1,c.to,1,u,v]]){
        if(j?f.hi!==c.top:f.lo!==c.bottom)continue;
        // Resolve the parent on the approach side of the landing edge.
        const X=x+s*.05*(u-a)/L,Y=y+s*.05*(v-b)/L;
        const node=cells.find(t=>t.d===d&&surfaceAt(t,X,Y)!=null);
        if(!node)throw new LayoutConflict(id+' / '+d,'XY','Missing approach surface');
        if(!ends[j].includes(node.id))ends[j].push(node.id);
        if(!node.routes.includes(id))node.routes.push(id);
      }
      for(const p of [...f.treads.map(t=>t.polygon),...(c.landing?[c.landing]:[])]){
        for(const ref of refs)if(ref.active){
          const deltas=p.map(([x,y])=>x-lineAt(ref,y));
          if(Math.min(...deltas)<-.001&&Math.max(...deltas)>.001)
            throw new LayoutConflict(id+' / '+ref.id,'X','Flight crosses a standing bulkhead');
        }
      }
    }
    if(ends.some(side=>!side.length))throw new LayoutConflict(id,'Z','Missing flight end');
    const name=c.name==='forward-third'?c.name+(c.flights[0].start[1]>0?' port':' starboard'):c.name;
    routes.push({id,i,name,from:ends[0],to:ends[1]});
  }
  return {cells,bays,routes};
}

// Interpolate on the same fan triangles used to render the clipped faces.
// Null is meaningful here. Do not extrapolate through a hatch or over a well.
export function surfaceAt(cell,x,y){
  if(x<cell.x[0]-eps||x>cell.x[1]+eps)return null;
  for(const p of cell.faces){
    const [a,b,z]=p[0];
    for(let j=2;j<p.length;j++){
      const [u,v,h]=p[j-1],[s,t,k]=p[j],det=(u-a)*(t-b)-(v-b)*(s-a);
      if(Math.abs(det)<1e-12)continue;
      const m=((x-a)*(t-b)-(y-b)*(s-a))/det,n=((u-a)*(y-b)-(v-b)*(x-a))/det;
      if(m>=-eps&&n>=-eps&&m+n<=1+eps)return z+m*(h-z)+n*(k-z);
    }
  }
  return null;
}
export function bayIndex({bays,cells,routes}){
  return {bays,routes,cells:cells.map(({faces,holes,...c})=>({...c,holes:holes.map(h=>h.name)}))};
}
