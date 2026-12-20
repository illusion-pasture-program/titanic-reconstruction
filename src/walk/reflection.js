import * as T from 'three';

// Reflect the camera frame in the design waterline. Replace the near
// plane with that waterline so the red bottom never obscures the image.
export function reflectFrame(source,mirror,level,normal=new T.Vector3(0,1,0)){
  source.updateMatrixWorld();
  mirror.position.copy(source.position).addScaledVector(normal,2*(level-source.position.y)*normal.y);
  const gaze=source.getWorldDirection(new T.Vector3());
  gaze.reflect(normal);
  mirror.up.set(0,1,0).applyQuaternion(source.quaternion);
  mirror.up.reflect(normal);
  mirror.lookAt(gaze.add(mirror.position));
  mirror.updateMatrixWorld();
  mirror.projectionMatrix.copy(source.projectionMatrix);
  const point=source.position.clone().setY(level);
  const p=new T.Plane(normal.clone(),-normal.dot(point)+.012).applyMatrix4(mirror.matrixWorldInverse);
  const n=new T.Vector4(...p.normal.toArray(),p.constant);
  const q=new T.Vector4(Math.sign(n.x),Math.sign(n.y),1,1).applyMatrix4(source.projectionMatrixInverse);
  if(n.dot(q)<=.0001)return false;
  n.multiplyScalar(2/n.dot(q));
  const e=mirror.projectionMatrix.elements;
  e[2]=n.x;e[6]=n.y;e[10]=n.z+1;e[14]=n.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  return true;
}

export function waterMirror(level,uniforms){
  let target;
  const camera=new T.PerspectiveCamera();
  const last=new T.Matrix4(),projection=new T.Matrix4();
  const uv=new T.Matrix4();
  let light;
  Object.assign(uniforms,{mirrorMap:{value:null},mirrorVP:{value:uv},mirrorStrength:{value:0}});
  let pose;
  return function update(renderer,scene,source,ocean,sky,enabled,stamp){
    uniforms.mirrorStrength.value=0;
    const below=source.position.y<level;
    if(!enabled||Math.abs(source.position.y-level)<.09)return;
    if(!target){
      const hdr=renderer.extensions.has('EXT_color_buffer_float');
      target=new T.WebGLRenderTarget(1024,600,{samples:source.userData.filmReflectionSamples??0,minFilter:T.LinearMipmapLinearFilter,
        type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true});
      uniforms.mirrorMap.value=target.texture;
    }
    source.updateMatrixWorld();
    const brightness=uniforms.light.value;
    if(pose===stamp&&last.equals(source.matrixWorld)&&projection.equals(source.projectionMatrix)&&light===brightness){
      uniforms.mirrorStrength.value=1;return;
    }
    if(!reflectFrame(source,camera,level,below?new T.Vector3(0,-1,0):undefined))return;
    uv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const res=renderer.getRenderTarget();
    const height=Math.max(360,Math.min(1080,Math.round(1024/source.aspect)));
    target.setSize(1024,height);
    const show=sky.visible;
    if(below)sky.visible=false;
    ocean.visible=false;
    sky.position.copy(camera.position);
    try{
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene,camera);
      uniforms.mirrorStrength.value=1;
      last.copy(source.matrixWorld);projection.copy(source.projectionMatrix);light=brightness;pose=stamp;
    }finally{
      sky.visible=show;sky.position.copy(source.position);ocean.visible=true;
      renderer.setRenderTarget(res);
    }
  };
}
