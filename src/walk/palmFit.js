import * as T from 'three';

// The wardrobe has terminal hand bones. Fit the plane across the knuckles
// and curl the fingers from there, leaving the cuff and heel of the hand
// untouched. Cache deltas on the shared GLB, never copy skinning per actor.
const cache=new WeakMap();
const vector=(...xyz)=>new T.Vector3(...xyz);

function fingerShape(mesh,hand,axis,side,replace){
  if(!axis||!hand)return;
  const g=mesh.geometry,{position,normal,skinIndex,skinWeight}=g.attributes;
  const origin=hand.getWorldPosition(vector()),rotation=hand.getWorldQuaternion(new T.Quaternion());
  const dir=axis.clone().applyQuaternion(rotation);
  const n=vector(0,-side,0);
  n.addScaledVector(dir,-dir.dot(n)).normalize();
  const w=vector().crossVectors(dir,n);
  const index=mesh.skeleton.bones.indexOf(hand);
  let count=0,x=0,y=0,xx=0,xy=0,yy=0,max=0;
  const skin=[];
  for(let i=0;i<position.count;i++){
    if(skinIndex.getX(i)!==index||skinWeight.getX(i)<.55)continue;
    const v=mesh.getVertexPosition(i,vector()).applyMatrix4(mesh.matrixWorld).sub(origin);
    const u=v.dot(dir);
    // Several coats are weighted to the wrist for the last 4–6 cm.
    // Cutting everything on that bone opens a hole in the sleeve.
    if(u>.067||(u>.023&&(g.attributes.color?.getZ(i)??1)>.5))replace[i]=1;
    max=Math.max(max,u);
    if(u<.042)continue;
    skin.push({i,v,u});
    if(u>.122)continue;
    const a=v.dot(n),b=v.dot(w);
    x+=a;y+=b;xx+=a*a;xy+=a*b;yy+=b*b;count++;
  }
  if(count<8||max<.1)return;
  xx-=x*x/count;yy-=y*y/count;xy-=x*y/count;
  const angle=.5*Math.atan2(-2*xy,yy-xx);
  const inward=n.multiplyScalar(Math.cos(angle)).addScaledVector(w,Math.sin(angle));
  const palm=inward.clone().applyQuaternion(rotation.invert());
  const data=g.morphAttributes;
  if(!g.morphTargetsRelative||!data.position)return {palm};
  const delta=new T.BufferAttribute(new Float32Array(position.count*3),3);
  const normals=data.normal&&new T.BufferAttribute(new Float32Array(normal.count*3),3);
  // The armature node uses centimetres, while the position attribute
  // is in skin bind units. Invert the complete bind-to-world transform.
  const bind=hand.matrixWorld.clone().multiply(mesh.skeleton.boneInverses[index]).multiply(mesh.bindMatrix);
  const local=new T.Matrix3().setFromMatrix4(bind).invert();
  const hinge=vector().crossVectors(dir,inward).applyMatrix3(local).normalize();
  const radius=max*.206,base=max*.45;
  const centre=(x*Math.cos(angle)+y*Math.sin(angle))/count;
  for(const {i,v,u} of skin){
    const d=u-base;
    if(d<=0)continue;
    const theta=d/radius;
    const r=Math.max(.01,radius+centre-v.dot(inward));
    const shift=dir.clone().multiplyScalar(r*Math.sin(theta)-d)
      .addScaledVector(inward,r*(1-Math.cos(theta))).applyMatrix3(local);
    delta.setXYZ(i,shift.x,shift.y,shift.z);
    if(normals){
      const prev=vector().fromBufferAttribute(normal,i);
      const dn=prev.clone().applyAxisAngle(hinge,theta).sub(prev);
      normals.setXYZ(i,dn.x,dn.y,dn.z);
    }
  }
  const morph=data.position.length;
  data.position.push(delta);
  // getVertexPosition reads every morph on the next hand's fitting.
  mesh.morphTargetInfluences[morph]=0;
  if(normals)data.normal.push(normals);
  return {palm,morph};
}

export function fitPalms(mesh,bones,directions){
  if(!mesh?.skeleton)return [];
  let fit=cache.get(mesh.geometry);
  if(!fit){
    const source=mesh.geometry;
    const replace=new Uint8Array(source.attributes.position.count);
    fit=bones.map((hand,i)=>fingerShape(mesh,hand,directions[i],i?-1:1,replace));
    if(fit.every(Boolean)&&source.index){
      // Share all vertex buffers, skin weights and morphs. Only the triangle
      // list changes for an actor wearing the articulated hands.
      const clipped=new T.BufferGeometry(),indices=[],a=source.index.array;
      for(let i=0;i<a.length;i+=3){
        const x=a[i],y=a[i+1],z=a[i+2],coat=source.attributes.color;
        const edge=coat&&(coat.getX(x)>.5||coat.getX(y)>.5||coat.getX(z)>.5);
        if(edge||!replace[x]&&!replace[y]&&!replace[z])indices.push(x,y,z);
      }
      clipped.attributes=source.attributes;
      clipped.morphAttributes=source.morphAttributes;
      clipped.morphTargetsRelative=source.morphTargetsRelative;
      clipped.setIndex(indices);
      fit.cuffed=clipped;
      fit.original=source;
    }
    cache.set(mesh.geometry,fit);
  }
  for(const [i,shape] of fit.entries())if(shape?.morph!=null){
    mesh.morphTargetDictionary[i?'curl_right':'curl_left']=shape.morph;
    mesh.morphTargetInfluences[shape.morph]=0;
  }
  return fit;
}

// Roll around the already aimed wrist, so the palm can lie beneath a
// tray, face a cup handle or turn down onto a rail without changing reach.
const world=new T.Quaternion(),local=new T.Quaternion();
const a=vector(),b=vector(),cross=vector();
export function facePalm(hand,shape,arm){
  if(!shape||!arm.palm)return;
  hand.getWorldQuaternion(world);
  a.copy(shape.palm).applyQuaternion(world);
  const axis=arm.fingers;
  b.copy(arm.palm).addScaledVector(axis,-arm.palm.dot(axis)).normalize();
  if(b.lengthSq()<.01)return;
  const angle=Math.atan2(cross.crossVectors(a,b).dot(axis),a.dot(b));
  hand.parent.getWorldQuaternion(local).invert();
  hand.quaternion.premultiply(world.setFromAxisAngle(a.copy(axis).applyQuaternion(local),angle));
}
