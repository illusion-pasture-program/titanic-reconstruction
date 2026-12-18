import {Batch} from '../walk/batch.js';

// Record each outermost drawing operation and the actual vertices it emitted.
// Measurements stay in the ship's XYZ frame (metres, Z up), before instancing.
export class Survey extends Batch {
  parts=[];
  record(kind,args){
    if(this.busy)return super[kind](...args);
    const key=args[0],start=this.groups.get(key)?.pos.length??0;
    this.busy=true;
    try{super[kind](...args);}finally{this.busy=false;}
    const pos=this.groups.get(key)?.pos.slice(start);
    if(!pos?.length)return;
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v);
    for(let i=0;i<pos.length;i++){
      if(!Number.isFinite(pos[i]))throw Error('Invalid vertex in '+key);
      lo[i%3]=Math.min(lo[i%3],pos[i]);
      hi[i%3]=Math.max(hi[i%3],pos[i]);
    }
    this.parts.push({kind,key,args:args.slice(1),pos,lo,hi});
  }
  box(...a){this.record('box',a);}
  beam(...a){this.record('beam',a);}
  rod(...a){this.record('rod',a);}
  prism(...a){this.record('prism',a);}
  face(...a){this.record('face',a);}
  find(kind,key){return this.parts.filter(t=>t.kind===kind&&t.key===key);}
}

export function audit(){
  const checks=[];
  function check(category,path,ok,detail={},uncertain=false){
    checks.push({category,path,status:ok?'pass':uncertain?'review':'fail',...detail});
  }
  function report(){
    const counts={pass:0,fail:0,review:0};
    for(const row of checks)counts[row.status]++;
    return {counts,checks};
  }
  return {check,report};
}

export const mm=m=>Math.round(m*10000)/10;

// Exact projected extrema of a rotating point. In addition to both end
// poses test the tangent in the interior of the swing. Angles in [0,π/2].
export function sweepRange(x,y,travel){
  const end=x*Math.cos(travel)-y*Math.sin(travel);
  const tangent=Math.atan2(-y,x),r=Math.hypot(x,y);
  return [tangent+Math.PI<=travel?-r:Math.min(x,end),
    tangent>=0&&tangent<=travel?r:Math.max(x,end)];
}

// Shortest distance to a continuous polyline rather than the nearest post.
export function reachDistance(point,path){
  let min=Infinity;
  for(let i=1;i<path.length;i++){
    const p=path[i-1],d=p.map((x,j)=>path[i][j]-x),v=p.map((x,j)=>point[j]-x);
    const dot=a=>a.reduce((s,x,j)=>s+x*d[j],0);
    const t=Math.max(0,Math.min(1,dot(v)/(dot(d)||1)));
    min=Math.min(min,Math.hypot(...v.map((x,j)=>x-t*d[j])));
  }
  return min;
}
