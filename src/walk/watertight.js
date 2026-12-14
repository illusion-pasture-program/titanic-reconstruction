import {Batch} from './batch.js';
import {clearFraction,gateBlocks} from '../ship/floodDoors.js';

// A rigid ribbed casting running in the existing jambs. Clip the moving
// plate at the lintel (or side pocket), never scale the ribs or rivets.
function casting(g,palette){
  const b=new Batch(),w=g.width,h=g.height;
  b.box('steel',0,0,0,.054,w,h,.91);
  const n=Math.max(3,Math.round(w/.24));
  for(const s of [-1,1]){
    for(let j=0;j<=n;j++){
      const y=(w-.106)*(j/n-.5);
      b.box('gunmetal',s*.049,y,.045,.046,.048,h-.09);
      b.box('steel',s*.076,y,.045,.012,.062,h-.09);
      for(const z of [.102,h*.5,h-.102])
        b.rod('iron',[s*.08,y,z],[s*.094,y,z],.012,6,.012,.94,true);
    }
    for(const z of [0,h-.061])b.box('iron',s*.042,0,z,.048,w,.061);
    for(const z of [h*.25,h*.5,h*.75])b.box('steel',s*.035,0,z-.02,.018,w,.04,.83);
  }
  const group=b.finish(palette,'Watertight door · '+g.id);
  group.position.set(g.x,g.y,g.sill);
  const axis=g.vertical?2:1,travel=g.vertical?h:w;
  const limit=g.vertical?h:w/2;
  const parts=group.children.map(mesh=>{
    const p=mesh.geometry.attributes.position;
    mesh.frustumCulled=false;
    return {p,original:p.array.slice()};
  });
  let last;
  function set(f){
    if(last===f)return false;
    last=f;
    for(const {p,original} of parts){
      for(let i=axis;i<p.array.length;i+=3)p.array[i]=Math.min(limit,original[i]+f*travel);
      p.needsUpdate=true;
    }
    return true;
  }
  return {group,set};
}

export function watertight(view,gates,sim){
  const doors=gates.map(g=>({g,...casting(g,view.palette)}));
  for(const {group} of doors){group.visible=false;view.root.add(group);}
  function update(){
    const {mode,cut}=view.state;
    let changed=false;
    for(const {g,group,set} of doors){
      const f=clearFraction(g,sim.seconds);
      const show=f<1&&(mode==='walk'||mode==='slice'&&cut===g.d);
      if(show!==group.visible)changed=true;
      group.visible=show;
      if(show&&set(f))changed=true;
    }
    if(changed)view.renderer.shadowMap.needsUpdate=true;
  }
  function dispose(){
    for(const {group} of doors){
      group.removeFromParent();
      for(const m of group.children)m.geometry.dispose();
    }
    view.renderer.shadowMap.needsUpdate=true;
  }
  return {update,dispose,permits:(from,to)=>!gates.some(g=>gateBlocks(g,sim.seconds,from,to))};
}

export function doorView(nav,g,from=1){
  for(const side of [from,-from])for(const gap of [2.65,2.25,1.87,1.55]){
    const p=nav.at(g.x+side*gap,g.y,g.d);
    if(!p||nav.reason(p))continue;
    return {p,heading:side>0?Math.PI:0,pitch:-Math.atan2(.59,gap)};
  }
}
