import * as T from 'three';
import {offshoreGeometry} from './sea.js';
import {SHIP} from '../ship/shipDef.js';
import {mid} from '../ship/floodHydro.js';

const up=new T.Vector3(0,1,0);
const base=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
export function attitude(p){
  const normal=new T.Vector3(-p.sx,1,p.sy).normalize();
  const rotation=new T.Quaternion().setFromUnitVectors(normal,up);
  const origin=new T.Vector3(mid,p.d,0).applyQuaternion(rotation);
  const shift=new T.Vector3(mid,SHIP.draft,0).sub(origin);
  return {normal,rotation,shift};
}

// At sea the world is fixed. On board leave the entire camera, lighting,
// picking and navigation system in body coordinates, and transform the
// horizon and the ocean instead. Never run a sea plane through a dry hold.
export function flotation(root,water,camera){
  const {ocean}=water,rest=ocean.geometry;
  let open,full;
  const eye=new T.Quaternion();
  const datum=new T.Vector3(0,SHIP.draft,0);
  let last,previous,angle;
  function afloat(p,mode){
    const stamp=p;
    const changed=last!==p||previous!==mode;
    const righting=last&&!p&&previous==='walk';
    last=p;previous=mode;
    if(changed){
      angle=p?attitude(p):null;
      root.position.set(0,0,0);root.quaternion.copy(base);
      ocean.position.copy(datum);ocean.quaternion.copy(base);ocean.geometry=rest;
      water.uniforms.seaOffset.value.set(0,0,0);
      water.uniforms.horizon.value.identity();
      water.uniforms.lift.value=mode==='outside'?1:0;
      if(!p&&mode==='outside')ocean.geometry=open??=offshoreGeometry(false);
      if(p&&(mode==='outside'||mode==='walk')){
        // One Atlantic grid, one ship-space contact map. The change
        // of reference frame is a rigid transform of the same ocean.
        ocean.geometry=full??=offshoreGeometry(true);
        water.uniforms.lift.value=1;
        if(mode==='outside'){
          root.position.copy(angle.shift);
          root.quaternion.premultiply(angle.rotation);
        }else{
          const inverse=angle.rotation.clone().invert();
          ocean.position.sub(angle.shift).applyQuaternion(inverse);
          ocean.quaternion.premultiply(inverse);
          water.uniforms.horizon.value.makeRotationFromQuaternion(angle.rotation);
          water.uniforms.seaOffset.value.copy(angle.shift);
        }
      }
    }
    if(mode==='walk'&&(angle||righting)){
      camera.quaternion.copy(eye);
      if(angle)camera.quaternion.premultiply(angle.rotation.clone().invert());
    }
    return {changed,stamp};
  }
  return {afloat,look(){eye.copy(camera.quaternion);}};
}
