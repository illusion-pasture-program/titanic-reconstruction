import {edges,inside,axisPoint,length} from './partitions.js';
import {bounds,rectangle} from './paperRegions.js';
import {LayoutConflict} from './relativeLayout.js';

// Fit a furnished plan between named walls. Symbols set centres and
// orientation only. Width, depth and height remain properties of the piece.
// Rotations are right-handed, positive Y is the front of a cabinet.
export function arrangement(room,source,[left,right,zero,pxPerM],origin=0){
  const scale=room.w/(right-left);
  if(!(scale>0&&pxPerM>0))throw new LayoutConflict(room.id+'/'+source,'X','Reversed drawing');
  const items=room.arrangement??=[];
  return (kind,x,y,turn=0,limit=.19)=>{
    const u=(x-left)/(right-left),v=(zero-y)/pxPerM;
    items.push({source,kind,point:[x,y],turn,u,v,origin,limit,scale,pxPerM});
  };
}
export function intersects(a,b,gap=.018){
  if(a.a>b.b+gap||b.a>a.b+gap||a.hi<b.lo-gap||b.hi<a.lo-gap)return false;
  if(a.layers&&b.layers)return a.layers.some(u=>b.layers.some(v=>
    u.high>=v.low&&v.high>=u.low&&intersects(u,v,gap)));
  for(const ring of [a.ring,b.ring]){
    for(let j=0;j<ring.length;j++){
      const [x,y]=ring[j],[u,v]=ring[(j+1)%ring.length],ax=y-v,ay=u-x;
      const h=gap*Math.hypot(ax,ay);
      const dot=([p,q])=>p*ax+q*ay;
      const first=a.ring.map(dot),next=b.ring.map(dot);
      if(Math.max(...first)+h<=Math.min(...next)||Math.max(...next)+h<=Math.min(...first))return false;
    }
  }
  return true;
}
function interval(p,q,depth){
  const [x,y]=p,[a,b]=q;
  const norm=Math.max(1e-8,length(p,q));
  const k=depth*(y-b)/norm,l=depth*(a-x)/norm;
  const ring=[[x+k,y+l],[a+k,b+l],[a-k,b-l],[x-k,y-l]];
  return {ring,...bounds(ring)};
}
export function doorApproach(o,pad=.565){
  const [x,y]=axisPoint(o.axis,o.centre,o.k),span=o.width/2+.05;
  const a=o.axis==='X'?span:pad,b=o.axis==='Y'?span:pad;
  const ring=rectangle({a:x-a,b:x+a,lo:y-b,hi:y+b});
  return {ring,...bounds(ring)};
}
function placed(r,mark,i,sizes,dx,dy){
  const {kind,u,v,turn}=mark,angle=Math.PI*turn/2,c=Math.cos(angle),s=Math.sin(angle);
  if(!sizes[kind])throw Error('Unspecified fitting '+kind);
  const [length,breadth,height]=sizes[kind];
  const x=r.a+u*r.w+dx,y=mark.origin+v+dy,l=length/2,b=breadth/2;
  const toRoom=points=>points.map(([a,b])=>[x+c*a-s*b,y+s*a+c*b]);
  const ring=toRoom(mark.envelope?.ring??[[-l,-b],[l,-b],[l,b],[-l,b]]);
  const layers=mark.envelope?.layers.map(({low,high,ring})=>{
    const poly=toRoom(ring);
    return {...bounds(poly),ring:poly,low,high};
  });
  const id=r.d+'/'+r.id+'/'+kind+'-'+(i+1);
  return {...bounds(ring),x,y,id,parent:r.id,d:r.d,angle,length,breadth,height,kind,ring,...(layers?{layers}:{}),rule:mark,
    adjustment:[dx,dy],status:mark.inferred?'inferred':'design interpretation'};
}
function* adjustments(limit){
  yield [0,0];
  for(let i=.045;i<=limit+.00001;i+=.045){
    for(let j=0;j<8;j++)yield [i*Math.cos(j*Math.PI/4),i*Math.sin(j*Math.PI/4)];
  }
}
export function fitArrangement(r,plan,sizes,clearance){
  const items=[],conflicts=[];
  const obstacles=plan.walls.filter(w=>w.shared.includes(r.id))
    .map(w=>interval(w.p,w.q,.046));
  for(const o of plan.openings){
    if(o.type==='door'&&o.shared.includes(r.id)){
      const depth=o.approach?.room===r.id?o.approach.depth:.68;
      if(!(depth>=.4))throw new LayoutConflict(r.id+'/approach','XY','No passage at door');
      obstacles.push(doorApproach(o,depth));
    }
  }
  for(const p of r.avoid??[])obstacles.push({...p,ring:p.ring??rectangle(p)});
  const test=q=>{
    if(q.height+.045>clearance)return ['Z','Ceiling'];
    if(!q.ring.every(p=>inside(p,r.ring)))return ['XY','Beyond outline'];
    if(obstacles.some(p=>intersects(p,q)))return ['XY','Wall or door approach'];
    const earlier=items.find(p=>intersects(p,q));
    if(earlier)return ['XY','Occupied by '+earlier.id];
    return null;
  };
  for(const [i,mark] of r.arrangement.entries()){
    let q,reason;
    for(const [dx,dy] of adjustments(mark.limit)){
      q=placed(r,mark,i,sizes,dx,dy);
      reason=test(q);
      if(!reason)break;
    }
    if(!reason){items.push(q);continue;}
    const [axis,why]=test(placed(r,mark,i,sizes,0,0));
    conflicts.push({path:q.id,axis,reason:why,mark});
  }
  return {items,conflicts};
}
