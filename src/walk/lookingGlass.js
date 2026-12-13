import * as T from 'three';
import {mirrorPlate} from './cabinetry.js';
import {fittingBase} from './furnish.js';
import {world} from './batch.js';
import {roomAt} from './assembly.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

const up=new T.Vector3(0,1,0);
export function glassPlane(item){
  const {width,height,depth,y,z}=mirrorPlate(item.length,item.breadth);
  if(width<=0||item.height<z+height||Math.abs(y)+depth/2>item.breadth/2)
    throw new LayoutConflict(item.id+'/mirror','XYZ','Plate outside stand');
  const normal=new T.Vector3(-Math.sin(item.angle),0,-Math.cos(item.angle));
  const centre=world([item.x,item.y,fittingBase(item)+z+height/2]).addScaledVector(normal,y+depth/2);
  const across=normal.clone().cross(up);
  const basis=new T.Matrix4().makeBasis(across,up,normal.clone().negate());
  return {centre,normal,across,width,height,basis,sphere:new T.Sphere(centre,Math.hypot(width,height)/2)};
}

// The glass itself is the camera gate. Project just its four edges from
// the reflected eye. The near plane discards everything behind the wood.
export function plateCamera(camera,eye,plate){
  const {centre,normal,across,width,height,basis}=plate;
  const delta=centre.clone().sub(eye),distance=-delta.dot(normal);
  if(distance<.092||distance>5)return false;
  camera.position.copy(eye).addScaledVector(normal,-2*distance);
  camera.quaternion.setFromRotationMatrix(basis);
  camera.updateMatrixWorld();
  const x=delta.dot(across),y=delta.y;
  camera.near=distance+.004;camera.far=distance+34;
  const k=camera.near/distance;
  camera.projectionMatrix.makePerspective((x-width/2)*k,(x+width/2)*k,(y+height/2)*k,(y-height/2)*k,camera.near,camera.far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return true;
}

export function lookingGlass(model,scene,renderer){
  const plates=new Map();
  for(const plan of Object.values(model.houses))for(const q of plan.outfit.items)if(q.kind==='wash'){
    const owner=plan.ids.get(q.parent);
    if(!plates.has(owner))plates.set(owner,[]);
    plates.get(owner).push(glassPlane(q));
  }
  const target=new T.WebGLRenderTarget(384,384,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
  const mat=new T.MeshBasicMaterial({map:target.texture,color:0xede8e0,side:T.BackSide});
  const glass=new T.Mesh(new T.PlaneGeometry(1,1),mat);
  glass.name='Active washstand reflection';glass.visible=false;scene.add(glass);
  const camera=new T.PerspectiveCamera(),volume=new T.Frustum(),matrix=new T.Matrix4();
  let previous,then=0;
  const last=new T.Vector3();
  return function update(source,d,time){
    glass.visible=false;
    if(!d)return;
    const eye=source.position;
    const room=roomAt(model,d,eye.x,-eye.z);
    const choices=plates.get(room);
    if(!choices)return;
    source.updateMatrixWorld();
    volume.setFromProjectionMatrix(matrix.multiplyMatrices(source.projectionMatrix,source.matrixWorldInverse));
    let chosen,best=25;
    for(const plate of choices){
      const dist=plate.centre.distanceToSquared(eye);
      if(dist<best&&volume.intersectsSphere(plate.sphere)&&plateCamera(camera,eye,plate)){
        best=dist;chosen=plate;
      }
    }
    if(!chosen)return;
    if(previous!==chosen||last.distanceToSquared(eye)>.000016||time-then>.12){
      const old=renderer.getRenderTarget();
      try{
        renderer.setRenderTarget(target);
        renderer.render(scene,camera);
      }finally{renderer.setRenderTarget(old);}
      glass.position.copy(chosen.centre).addScaledVector(chosen.normal,.0015);
      glass.quaternion.setFromRotationMatrix(chosen.basis);
      glass.scale.set(chosen.width-.003,chosen.height-.003,1);
      previous=chosen;then=time;last.copy(eye);
    }
    glass.visible=true;
  };
}
