import * as T from 'three';

// Both applications pick the actual rendered surfaces. A material batch
// can span a whole pipe system, so resolve pipe hits against the same
// centreline used to sweep that batch, in local ship coordinates.
const routeView={
  main:'steam',first:'expand',second:'expand',exhaust:'change',turbine:'change',bypass:'change',
  condensate:'feed',filtered:'feed',feed:'feed',auxiliary:'extra',cooling:'cool',
  oil:'extra',drains:'extra',liquid:'cold',vapour:'cold',brine:'cold',returnBrine:'cold'
};
function closestPath(paths,point){
  let closest,score=Infinity;
  const edge=new T.Line3(),test=new T.Vector3();
  for(const path of paths){
    const {line,r}=path;
    for(let i=1;i<line.length;i++){
      edge.start.set(...line[i-1]);edge.end.set(...line[i]);
      edge.closestPointToPoint(point,true,test);
      const distance=Math.abs(test.distanceTo(point)-r);
      if(distance<score){score=distance;closest=path;}
    }
  }
  return closest;
}
function identify(g,d,hit){
  const pos=g.root.worldToLocal(hit.point.clone());
  const {x,y,z}=pos,side=y<0?-1:1;
  const parents=[];
  for(let n=hit.object;n&&n!==g.root;n=n.parent)parents.push(n);
  const names=parents.map(n=>n.name).join(' ');
  const on=(...objects)=>objects.some(obj=>parents.includes(obj));
  const part=(view,id,caption='',s=side)=>({view,id,side:s,caption,distance:hit.distance});
  if(g.context){
    if(on(g.context.boilers))return part('plant',x>d.room.K+12?'ranges':'single');
    if(on(g.context.lines))return part('plant',x<16?'screws':'lines');
  }
  if(on(g.pipes,g.aft,g.forward)){
    const path=closestPath(g.circuit.paths,pos);
    if(path)return part('circuit',routeView[path.key],path.label+' · '+Math.round(2000*path.r)+' mm drawn diameter',path.s||side);
  }
  if(on(g.controls.root))return part('room',/Revers|drop rod|Weigh|Hydraulic/.test(names)?'reverse':side>0?'gauge':'stand');
  if(on(g.platforms,g.lamps)){
    const r=d.room;
    return part('room',z>=r.upper-.4?'top':z>=r.mid-.4?'guide':z>=r.start-.25?'stand':'aisle');
  }
  if(on(g.throttles))return part('room','governor');
  if(on(g.valves))return part('circuit',z<d.room.upper?'feed':'steam');
  if(on(g.cold.root))return part('room',z>d.cold.z-.23?'brine':'ice');
  if(on(g.thrust.root))return part('turbine','thrust');
  if(/governor/i.test(names))return part('turbine','proell');
  if(on(g.turbine.root))return part('turbine',/blade|drum|shroud|lacing/i.test(names)?'blades':'parsons');
  if(on(...g.recovery.condensers.map(c=>c.root)))return part('turbine','bundle');
  if(on(g.recovery.root)){
    if(x>d.turbine.body.b+.8&&Math.abs(y)<3.9)return part('turbine','gate');
    if(Math.abs(y)<5.15)return part('turbine','air');
    return Math.abs(y)>8.98?part('circuit','cool'):part('turbine','condense');
  }
  if(on(g.housings))return part('circuit','feed');
  if(on(g.pumps.root)){
    const distance=q=>Math.max(0,Math.abs(x-q.x)-q.w/2)**2+Math.max(0,Math.abs(y-q.y)-q.h/2)**2;
    const q=d.pumps.reduce((best,t)=>distance(t)<distance(best)?t:best);
    if(q.key==='auxiliary')return part('circuit','extra','Auxiliary pump');
    return part('room',q.key.startsWith('aux')?'aux':'pumps',q.id);
  }
  for(const [i,e] of g.engines.entries())if(on(e.root)){
    const bank=d.room.banks[i];
    const q=bank.stations.reduce((best,t)=>Math.abs(t.x-x)<Math.abs(best.x-x)?t:best);
    const detail=(id,cyl)=>{
      const tag=bank.s>0?'Port engine':'Starboard engine';
      return {...part('engine',id,cyl?tag+' · '+['Aft LP','IP','HP','Forward LP'][cyl.index]:tag,bank.s),cyl:cyl?.index};
    };
    if(/Turning|pinion/.test(names))return detail('wheel');
    if(/Eccentric|Expansion links|Valve yoke|Reversing/.test(names)){
      const nearest=bank.stations.reduce((a,t)=>Math.abs(t.valve[0]-x)<Math.abs(a.valve[0]-x)?t:a);
      return detail('valves',nearest);
    }
    if(/Crossheads|Connecting rods/.test(names))return detail('rod',q);
    if(/crank throws|Bedplate/.test(names))return detail('crank',q);
    return detail(z>q.bottom-.3?'c'+q.index:'guides');
  }
  return null;
}
export function inspectPlant(g,d,camera,u=0,v=0,maxDistance=14){
  if(!g?.root.visible)return null;
  const ray=new T.Raycaster();
  ray.setFromCamera({x:u,y:v},camera);ray.far=maxDistance;
  const meshes=[];
  g.root.traverseVisible(obj=>{
    if(obj.isMesh){
      if(obj.isInstancedMesh)obj.computeBoundingSphere();
      meshes.push(obj);
    }
  });
  const hit=ray.intersectObjects(meshes,false)[0];
  return hit?identify(g,d,hit):null;
}
