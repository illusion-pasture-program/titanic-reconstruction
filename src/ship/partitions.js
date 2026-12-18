import {bounds,rectangle} from './paperRegions.js';
import {LayoutConflict} from './relativeLayout.js';

export const lerp=(a,b,t)=>a+(b-a)*t;
export const atLine=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
export const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export const edges=ring=>ring.map((a,i)=>[a,ring[(i+1)%ring.length]]);
export const axisPoint=(axis,t,k)=>axis==='X'?[t,k]:[k,t];
export const sideOf=(q,s)=>({port:['X',q.hi,q.a,q.b],starboard:['X',q.lo,q.a,q.b],
  aft:['Y',q.a,q.lo,q.hi],fore:['Y',q.b,q.lo,q.hi]})[s];
export function inside([x,y],ring){
  let hit=false;
  for(const [[a,b],[u,v]] of edges(ring)){
    if(b>y!==v>y&&x<(u-a)*(y-b)/(v-b)+a)hit=!hit;
  }
  return hit;
}
export function footprint(id,box){
  const ring=Array.isArray(box)?box:rectangle(box);
  const b=bounds(ring);
  if(!(b.w>.01&&b.h>.01&&ring.flat().every(Number.isFinite)))
    throw new LayoutConflict(id,b.w>.01?'Y':'X','Invalid footprint');
  if(!Array.isArray(box)){
    if(!(box.a<box.b))throw new LayoutConflict(id,'X','Reversed walls');
    if(!(box.lo<box.hi))throw new LayoutConflict(id,'Y','Reversed walls');
  }
  return {...b,id,ring};
}

// Build one planar wall arrangement per deck. Each shared edge is resolved
// once, including the door or glazing cuts. A neighbouring room does not
// need a second hand-placed copy of the same doorway.
export function partitions(d){
  const rooms=[],roofs=[],lines=new Map(),sloping=[],ids=new Map(),openings=[];
  function line(axis,k){
    const key=axis+Math.round(k*1e5);
    if(!lines.has(key))lines.set(key,{axis,k,runs:[],openings:[]});
    return lines.get(key);
  }
  function wall(owner,p,q,skin=owner.skin,rise=owner.rise){
    if(length(p,q)<1e-5)return;
    const run={owner,skin,rise};
    if(Math.abs(p[0]-q[0])<1e-6)
      line('Y',p[0]).runs.push({...run,start:Math.min(p[1],q[1]),end:Math.max(p[1],q[1])});
    else if(Math.abs(p[1]-q[1])<1e-6)
      line('X',p[1]).runs.push({...run,start:Math.min(p[0],q[0]),end:Math.max(p[0],q[0])});
    else{
      const edge=sloping.find(t=>length(p,t.q)<1e-6&&length(q,t.p)<1e-6||
        length(p,t.p)<1e-6&&length(q,t.q)<1e-6);
      if(edge)edge.shared.push(owner.id);
      else sloping.push({...run,p,q,shared:[owner.id]});
    }
  }
  function space(id,name,purpose,box,opt={}){
    if(!name||!purpose||!id||ids.has(id))throw Error('Missing or duplicate space identity '+id);
    const r={d,name,purpose,skin:'cream',rise:null,source:null,status:'inferred',
      ...opt,...footprint(id,box)};
    if(r.rise!==null&&!(r.rise>.1))throw new LayoutConflict(id,'Z','Insufficient height');
    rooms.push(r);ids.set(id,r);
    if(!r.noWalls)for(const [i,[a,b]] of edges(r.ring).entries()){
      // A shell-bounded room shares the hull, including its real openings.
      if(!r.shellEdges?.includes(i))wall(r,a,b);
    }
    if(r.roof)roofs.push(r);
    return r;
  }
  function opening(owner,axis,k,centre,width=.82,type='door',opt={}){
    const item={owner,axis,k,centre,width,type,status:'inferred',
      sill:type==='door'?0:.96,height:type==='door'?2.02:1.13,...opt};
    if(!(item.width>0&&Number.isFinite(centre)&&Number.isFinite(k)))
      throw new LayoutConflict(owner.id,axis,'Invalid opening');
    if(!(item.height>.01&&item.sill>=0&&(!owner.rise||owner.rise>item.height+item.sill+.025)))
      throw new LayoutConflict(owner.id,'Z','Opening too tall');
    item.start=centre-item.width/2;item.end=centre+item.width/2;
    item.p=axisPoint(axis,item.start,k);item.q=axisPoint(axis,item.end,k);
    line(axis,k).openings.push(item);openings.push(item);
    return item;
  }
  function cut(owner,side,centre,width=.82,type='door',opt={}){
    const [axis,k,a,b]=sideOf(owner,side);
    if(centre-width/2<a-.0001||centre+width/2>b+.0001)
      throw new LayoutConflict(owner.id,axis,'Opening runs outside '+side+' wall');
    return opening(owner,axis,k,centre,width,type,{side,...opt});
  }
  // A glazed facet is still solid for movement. Preserve the actual edge
  // and both neighbours instead of introducing a stair-step approximation.
  function glazedFacet(owner,a,b,opt){
    const w=sloping.find(t=>t.shared.includes(owner.id)&&
      (length(t.p,a)<1e-6&&length(t.q,b)<1e-6||length(t.p,b)<1e-6&&length(t.q,a)<1e-6));
    if(!w||w.opening)throw new LayoutConflict(owner.id+'/light','XY','Missing or occupied facet');
    if(!(opt.sill>=0&&opt.height>0&&(!owner.rise||opt.sill+opt.height+.025<owner.rise)))
      throw new LayoutConflict(owner.id+'/light','Z','Invalid facet height');
    const {p,q,shared}=w;
    const item={owner,p,q,shared,type:'window',width:length(p,q),...opt};
    w.opening=item;
    openings.push(item);
    return item;
  }
  function finish(){
    const walls=sloping.slice();
    for(const {axis,k,runs,openings:items} of lines.values()){
      const points=[...new Set([...runs,...items].flatMap(t=>[t.start,t.end]))].sort((a,b)=>a-b);
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],mid=(a+b)/2;
        if(b-a<1e-5)continue;
        const covers=t=>t.start<mid&&t.end>mid;
        const here=runs.filter(covers),cuts=items.filter(covers);
        if(!here.length&&!cuts.length)continue;
        if(!here.length||cuts.length>1)throw new LayoutConflict(cuts[0].owner.id,axis,
          (here.length?'Overlapping openings':'No wall for opening')+' at '+k+' along '+mid);
        const shared=here.map(t=>t.owner.id);
        const base=here.sort((u,v)=>(v.rise??0)-(u.rise??0))[0];
        const o=cuts[0];
        const p=axisPoint(axis,a,k),q=axisPoint(axis,b,k);
        if(o){
          if(!shared.includes(o.owner.id))throw new LayoutConflict(o.owner.id,axis,'Opening on unrelated wall');
          o.shared=[...new Set([...(o.shared??[]),...shared])];
        }
        walls.push({...base,p,q,axis,shared,opening:o});
      }
    }
    return {d,rooms,ids,roofs,walls,openings};
  }
  return {space,wall,opening,cut,glazedFacet,finish,rooms,ids,roofs};
}
