import * as T from 'three';
import {SHIP} from '../ship/shipDef.js';
import {shellBreadth} from '../ship/sidelights.js';
import {hullTop} from '../ship/hull.js';
import {mid,line} from '../ship/floodHydro.js';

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
  const full=new T.PlaneGeometry(4000,4000);
  const cut=rest.clone(),pos=cut.attributes.position;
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
      ocean.position.copy(datum);ocean.geometry=rest;
      water.uniforms.horizon.value.identity();
      if(p&&mode==='outside'){
        root.position.copy(angle.shift);
        root.quaternion.premultiply(angle.rotation);
        ocean.geometry=full;
      }
      if(p&&mode==='walk'){
        ocean.position.set(0,0,0);ocean.geometry=cut;
        water.uniforms.horizon.value.makeRotationFromQuaternion(angle.rotation);
        // Port and starboard intersect different heights on a heeled hull.
        const source=rest.attributes.position;
        for(let i=0;i<pos.count;i+=6){
          const side=Math.sign(source.getY(i+2));
          for(const j of [0,1,2,4]){
            const x=source.getX(i+j);
            let y=source.getY(i+j);
            if(j<2){
              for(let m=0;m<2;m++){
                const z=line(p,x,y);
                y=side*(Math.max(0,shellBreadth(x,Math.min(z,hullTop(x)-.02))-.018));
              }
            }
            pos.setXYZ(i+j,x,y,line(p,x,y));
          }
          pos.copyAt(i+3,pos,i+2);
          // Triangle order in seaGeometry is a b c, c d a.
          pos.copyAt(i+5,pos,i);
        }
        pos.needsUpdate=true;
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
