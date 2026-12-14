import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {Batch} from './batch.js';
import {drawScrews} from './drive.js';

// Both viewers use the hull's inclined, converging shaft axes.
export function mountScrews(parent,palette,drive){
  const rotors=[];
  if(!drive)return rotors;

  const b=new Batch();drawScrews(b,drive,shaft=>{
    const batch=new Batch();
    rotors.push({shaft,batch});return batch;
  });
  for(const part of rotors){
    const {shaft,batch}=part,group=batch.finish(palette,shaft.id+' screw');
    for(const m of group.children){
      m.geometry=toCreasedNormals(m.geometry,1.018);
      m.geometry.translate(...shaft.from.map(x=>-x));
      m.castShadow=false;
    }
    group.position.set(...shaft.from);
    part.axis=group.position.clone().set(...shaft.to).sub(group.position).normalize();
    part.group=group;parent.add(group);
  }
  const screws=b.finish(palette,'Shafts and propellers');
  for(const m of screws.children)m.geometry=toCreasedNormals(m.geometry,1.018);
  parent.add(screws);
  return rotors;
}

export function turnScrews(rotors,clock){
  for(const {shaft:{s},group,axis} of rotors){
    const w=s?clock.wings[s>0?0:1]:clock.centre;
    group.quaternion.setFromAxisAngle(axis,(s===1?-1:1)*w.phase);
  }
}
