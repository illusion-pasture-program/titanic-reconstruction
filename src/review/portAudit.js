import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {Batch} from '../walk/batch.js';
import {shellLining,port} from '../walk/plating.js';
import {banks} from '../ship/shellRooms.js';
import {ceilingAt} from '../walk/joinery.js';
import {height} from '../walk/structure.js';
import {shellBreadth} from '../ship/sidelights.js';

// Work in ship coordinates. Trace the actual room lining and hardware,
// plus the room-specific obstructions supplied by the caller. This is a
// local visibility test, not a judgement about the historical camera.
export function portSurvey(m,r,obstacles=[]){
  const lining=new Batch(),hardware=new Batch();
  for(const bank of banks(r))
    shellLining(lining,r,x=>height(m,r.d,x),x=>ceilingAt(m,r,x,r.y),bank,m.groundTackle?.sides);
  for(const t of r.sidelights)port(hardware,t);
  const material=new MeshBasicMaterial({side:DoubleSide}),ray=new Raycaster();
  const meshes=b=>b.finish(Object.fromEntries([...b.groups.keys()].map(k=>[k,material]))).children;
  const steel=obstacles.flatMap(meshes),inner=meshes(lining),all=[...steel,...inner,...meshes(hardware)];
  const first=(from,to,parts)=>{
    ray.far=from.distanceTo(to)+.001;
    ray.set(from,to.clone().sub(from).normalize());
    return ray.intersectObjects(parts,false)[0];
  };
  const glass=hit=>['glass','litPort'].includes(hit?.object.name);
  const broadside=r.sidelights.map(t=>{
    const centre=new Vector3(t.x,t.y,t.z);
    const eye=centre.clone();eye.y-=t.side;
    return {id:t.id,clear:glass(first(eye,centre,all))};
  });
  function inspect(t,eye){
    let samples=0,blocked=0,glazing=0;
    for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
      if(i*i+j*j>100)continue;
      samples++;
      // Reproduce the original planar disk probe, then aim at the
      // actual recessed pane. These are different targets at a rake.
      const v=new Vector3(t.x+t.rx*i/10,t.y,t.z+t.rz*j/10);
      if(first(eye,v,steel))blocked++;
      v.y=t.side*(shellBreadth(v.x,v.z)-.045);
      if(glass(first(eye,v,all)))glazing++;
    }
    // Sample the actual raised surround, independently of the pane.
    // Omit the flat lining and the protruding dogs and hinge.
    const visible=[];
    let faces=0;
    for(const mesh of inner.filter(k=>k.name==='white')){
      const pos=mesh.geometry.attributes.position;
      for(let i=0;i<pos.count;i+=3){
        const v=new Vector3();
        for(let j=0;j<3;j++)v.add(new Vector3().fromBufferAttribute(pos,i+j));
        v.divideScalar(3);
        const radial=Math.hypot((v.x-t.x)/t.rx,(v.z-t.z)/t.rz);
        if(radial<1||radial>1.5||shellBreadth(v.x,v.z)-v.y*t.side<.12)continue;
        faces++;
        const hit=first(eye,v,all);
        if(hit?.object===mesh&&hit.point.distanceTo(v)<.001)visible.push(v);
      }
    }
    return {samples,blocked,glazing,faces,visible};
  }
  return {broadside,inspect};
}

// A centreline check of the shared reveal only. Do not count box
// symbols (including shutters) as round or oval glass, or claim this
// establishes a view through curtains, screens or the rest of the room.
export function auditPortLinings(m,check){
  for(const [deck,house] of Object.entries(m.houses)){
    const blocked=[];
    let tested=0;
    for(const r of house.rooms){
      if(!r.sidelights?.length||!banks(r).length)continue;
      const {broadside}=portSurvey(m,r);
      for(const [j,t] of r.sidelights.entries()){
        if(!['round','oval'].includes(t.kind))continue;
        tested++;
        if(!broadside[j].clear)blocked.push({room:r.id,light:t.id});
      }
    }
    if(tested)check('geometry',deck+'/shell lining/centre rays',!blocked.length,{tested,blocked});
  }
}
