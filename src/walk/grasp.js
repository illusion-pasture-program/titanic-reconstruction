// Wrist space from Kevin Ngo's Handcraft. X is distal, Y towards the
// thumb on the right hand, Z dorsal. Mirror in Y for the other hand.
import * as T from 'three';
import skin from './handSkin.json' with {type:'json'};

const v=(...a)=>new T.Vector3(...a);
const shapes=new Map();

// One continuous skin, mirrored at the wrist. All grips use the same
// vertex order, so a release interpolates the thumb web and palm too.
export function handSurface(kind){
  if(!shapes.has(kind)){
    const geo=new T.BufferGeometry();
    geo.setIndex(skin.index);
    geo.setAttribute('position',new T.Float32BufferAttribute(skin[kind],3));
    geo.scale(.0001,.0001,.0001);
    geo.computeVertexNormals();
    const rest=kind==='Rest'?geo:handSurface('Rest');
    const open=kind==='Page'?handSurface('Book'):kind==='Deal'?handSurface('Fan'):rest;
    geo.morphAttributes.position=[open.attributes.position];
    geo.morphAttributes.normal=[open.attributes.normal];
    shapes.set(kind,geo);
  }
  return shapes.get(kind);
}

// Object to wrist transform. Both contact and IK use this frame, including
// while the prop moves or the actor turns in the chair.
export function hold(arm,kind,object,amount=1,home=null,mirror=false){
  const [x,y,z,angle,up,pitch]=skin.mounts[kind];
  const yaw=mirror?-angle:angle;
  const frame=new T.Matrix4().makeRotationZ(yaw);
  if(up)frame.multiply(new T.Matrix4().makeRotationX(Math.PI));
  frame.multiply(new T.Matrix4().makeRotationY(-pitch));
  frame.setPosition(x*.001,y*(mirror?-.001:.001),z*.001).premultiply(object);
  const q=new T.Quaternion().setFromRotationMatrix(frame);
  arm.hand.setFromMatrixPosition(frame);
  if(home){
    arm.hand.lerp(home.hand,1-amount);
    q.slerp(home.grasp.q,1-amount);
  }
  arm.fingers=v(1,0,0).applyQuaternion(q);
  arm.palm=v(0,0,-1).applyQuaternion(q);
  arm.plant=1;
  arm.grasp={kind,q,amount};
}

const direction=v(),back=v(),cross=v(),basis=new T.Matrix4();
function place(rig,mesh,bone,arm,sign){
  const grip=arm.grasp;
  mesh.geometry=handSurface(grip?.kind??'Rest');
  mesh.morphTargetInfluences[0]=1-(grip?.amount??0);
  // poseRig solved these in actor space. Don't update the parent here,
  // the wrapper has already been assigned its ship transform.
  bone.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);
  direction.copy(rig.bindLocalDir.get(bone)).applyQuaternion(mesh.quaternion);
  back.copy(rig.palms[sign>0?0:1].palm).applyQuaternion(mesh.quaternion).negate();
  if(!grip&&!arm.plant){
    // Relaxed walkers carry the thumb forward and palm toward the thigh.
    // Imported terminal wrists otherwise turn the palm out to the camera.
    const elbow=sign>0?rig.bones.lFore:rig.bones.rFore;
    direction.subVectors(mesh.position,cross.setFromMatrixPosition(elbow.matrixWorld)).normalize();
    back.set(0,sign,0);
  }
  cross.crossVectors(back,direction).normalize();
  back.crossVectors(direction,cross);
  mesh.quaternion.setFromRotationMatrix(basis.makeBasis(direction,cross,back));
  if(grip)mesh.quaternion.slerp(grip.q,grip.blend??1);
  mesh.scale.set(1,-sign,1);
}

export function dressHands(rig,pose,tint,fill,em){
  if(!rig.palms.cuffed)return;
  const {left,right}=pose.arms??{};
  const active=left&&right&&(left.grasp||right.grasp||pose.fineHands);
  rig.meshes[0].geometry=active?rig.palms.cuffed:rig.palms.original;
  if(rig.hands)for(const m of rig.hands)m.visible=!!active;
  if(!active)return;
  if(!rig.hands){
    const mat=new T.MeshStandardMaterial({roughness:.84});
    rig.hands=[1,-1].map(()=>{
      const mesh=new T.Mesh(handSurface('Rest'),mat);
      mesh.frustumCulled=false;
      rig.wrapper.add(mesh);
      return mesh;
    });
  }
  const mat=rig.hands[0].material;
  mat.color.setHex(0xb77c65).multiplyScalar(.68+.27*tint);
  mat.emissive.copy(fill);
  mat.emissiveIntensity=em;
  place(rig,rig.hands[0],rig.bones.lHand,left,1);
  place(rig,rig.hands[1],rig.bones.rHand,right,-1);
}
