import {planArea} from '../ship/bays.js';
import {inside,axisPoint,edges} from '../ship/partitions.js';
import {intersects} from '../ship/arrangement.js';
import {bounds} from '../ship/paperRegions.js';
import {overlaps} from '../ship/furniture.js';
import {triangles} from './navigation.js';
import {walkEdge} from './reach.js';
import {along} from './batch.js';

function commonFace(p,ring){
  for(const [[x,y],[u,v]] of edges(ring)){
    const dist=([a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
    const result=[];
    for(let j=0;j<p.length;j++){
      const a=p[j],b=p[(j+1)%p.length],k=dist(a),l=dist(b);
      if(k>=0)result.push(a);
      if(k*l<0)result.push(along(a,b,k/(k-l)));
    }
    p=result;
    if(p.length<3)return 0;
  }
  return planArea(p);
}
const rings=new WeakMap();
function decompose(q){
  if(!rings.has(q))rings.set(q,triangles(q).map(t=>t.map(i=>q[i])));
  return rings.get(q);
}
export function commonArea(p,q){
  if(!overlaps(p,q,-.00001))return 0;
  let n=0;
  for(const v of decompose(p.ring))for(const t of decompose(q.ring))n+=commonFace(v,t);
  return n;
}

export function planAudit(model,nav,d){
  const p=model.houses[d],rooms=p.rooms.filter(r=>!r.noWalls),items=p.outfit.items;
  const conflicts=[];
  const add=(a,b,reason,amount,axis='XY')=>conflicts.push({path:d+'/'+a,other:b,reason,axis,amount});
  for(const [i,r] of rooms.entries()){
    for(const t of rooms.slice(i+1)){
      if(r.parent===t.id||t.parent===r.id)continue;
      const area=commonArea(r,t);
      if(area>.0001)add(r.id,t.id,'Room overlap',area);
    }
  }
  const features=model.ship.spans.filter(t=>t.from===d).flatMap(t=>t.walls.map(ring=>({
    id:t.name,ring:ring.map(q=>q.slice(0,2)),...bounds(ring)
  })));
  for(const [i,q] of items.entries()){
    const r=p.ids.get(q.parent);
    if(q.ring.some(t=>!inside(t,r.ring)))add(q.id,r.id,'Outside room');
    for(const v of items.slice(i+1))if(intersects(q,v,.0005))add(q.id,v.id,'Furniture overlap');
    for(const t of features){
      if(!overlaps(t,q,-.0001))continue;
      for(const [a,b] of edges(t.ring)){
        const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.04);
        let intersectsWall=false;
        for(let k=0;k<=n&&n;k++)if(inside(along(a,b,k/n),q.ring)){intersectsWall=true;break;}
        if(intersectsWall){add(q.id,t.id,'Intersects shaft');break;}
      }
    }
  }
  for(const o of p.openings.filter(t=>t.type==='door')){
    const [x,y]=axisPoint(o.axis,o.centre,o.k);
    const dx=o.axis==='Y'?.28:0,dy=dx?0:.28;
    const a=nav.at(x-dx,y-dy,d),b=nav.at(x+dx,y+dy,d);
    if(!a||!b||!walkEdge(nav,a,b)||!walkEdge(nav,b,a))
      add(o.owner.id,nav.reason(a)||nav.reason(b)||o.side,'Door obstruction',o.centre,o.axis);
  }
  return conflicts;
}
