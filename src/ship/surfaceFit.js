import {liveRoom} from '../../alignment/published-electric.mjs';
import {ShapeUtils,Vector2} from 'three';
import {LayoutConflict} from './relativeLayout.js';
import {planArea} from './bays.js';

// Intersect a triangle with an arbitrary convex floor facet in plan.
// Carry the facet's own height at every new vertex. Y points to port.
function intersect(face,tri){
  let poly=face;
  for(let j=0;j<3&&poly.length;j++){
    const [x,y]=tri[j],[u,v]=tri[(j+1)%3];
    const side=([a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
    const out=[];
    for(let k=0;k<poly.length;k++){
      const a=poly[k],b=poly[(k+1)%poly.length],p=side(a),q=side(b);
      if(p>=0)out.push(a);
      if(p*q<0)out.push(a.map((w,i)=>w+(b[i]-w)*p/(p-q)));
    }
    poly=out;
  }
  return poly;
}
const bounds=p=>{
  const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);
  return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
};
function triangles(points,id){
  const indices=ShapeUtils.triangulateShape(points.map(([x,y])=>new Vector2(x,y)),[]);
  const result=indices.map(t=>t.map(i=>points[i]));
  const area=planArea(points);
  if(!(area>1e-8)||Math.abs(result.reduce((n,p)=>n+planArea(p),0)-area)>1e-6)
    throw new LayoutConflict(id,'XY','Invalid footprint');
  return result;
}
export function surfaceIndex(faces){
  return faces.map(face=>({face,box:bounds(face)}));
}
export function footprint(index,points,id){
  const [a,b,l,h]=bounds(points),tris=triangles(points,id);
  let covered=0,low=Infinity,high=-Infinity,at;
  for(const {face,box:[x,u,y,v]} of index){
    if(a>=u||b<=x||l>=v||h<=y)continue;
    for(const tri of tris){
      const p=intersect(face,tri),area=planArea(p);
      if(area<1e-12)continue;
      covered+=area;
      for(const q of p){
        if(q[2]<low){low=q[2];at=q;}
        high=Math.max(high,q[2]);
      }
    }
  }
  return {covered,area:planArea(points),low,high,at};
}

// Accept a fixed footprint only if the entire base has support. Corners
// alone miss interior shafts and the lower F deck patch.
export function seat(cell,name,points,allowance=.001){
  const path=cell.id+'/'+name;
  const fit=footprint(surfaceIndex(cell.faces),points,path);
  if(Math.abs(fit.area-fit.covered)>1e-6)
    throw new LayoutConflict(path,'XY','Footprint leaves parent or spans a cut');
  if(fit.high-fit.low>allowance)
    throw new LayoutConflict(path,'Z','Support exceeds permitted height variation');
  return fit;
}
export function stairClearance(ship,report){
  const floors=new Map(ship.floors.map(f=>[f.d,surfaceIndex([...f.faces,...f.changes])]));
  const parts=report.climbs.map(c=>[...c.flights.flatMap(f=>f.treads),...(c.landing?[{polygon:c.landing,z:c.z}]:[])]);
  const upper=parts.map((steps,i)=>steps.flatMap(t=>triangles(t.polygon,report.climbs[i].name).map(tri=>tri.map(p=>[...p,t.z]))));
  return report.climbs.map((c,i)=>{
    const above=surfaceIndex(upper.flatMap((tris,j)=>report.climbs[j].from===c.to?tris:[]));
    const row={name:c.name,from:c.from,to:c.to,parts:parts[i].length,overlap:0,min:null};
    for(const t of parts[i]){
      const contact=footprint(floors.get(c.to),t.polygon,c.name);
      if(contact.covered>1e-7){
        row.overlap+=contact.covered;
        row.hit??={point:contact.at,z:t.z};
      }
      const next=footprint(above,t.polygon,c.name);
      if(next.covered>1e-7&&(row.min==null||next.low-t.z<row.min)){
        row.min=next.low-t.z;row.at=[...next.at.slice(0,2),t.z];
      }
    }
    return row;
  });
}
export function auditSurfaces(ship,report,net,room=liveRoom){
  const stairs=stairClearance(ship,report);
  const parent=net.cells.find(c=>c.id==='N-M/tankTop');
  const beds=room.beds.map(b=>{
    const support=seat(parent,'Foundation '+b.number,b.ring);
    if(Math.abs(support.low-b.base)>.001)throw new LayoutConflict(parent.id+'/Foundation '+b.number,'Z','Base off floor');
    return {number:b.number,area:support.covered,z:support.low,parent:parent.id};
  });
  for(const row of stairs)if(row.overlap>0)
    throw new LayoutConflict(row.name+'/'+row.from+'-'+row.to,'XY','Opening obstructed at '+row.hit.point.join(', '));
  return {stairs,beds};
}
