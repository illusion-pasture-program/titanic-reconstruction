import * as T from 'three';

// Render an opaque model with depth testing, then blend the complete
// image over the photograph. Hidden legs must not show through nearer ones.
export function photoLayer(model){
  const canvas=document.createElement('canvas');
  if(!canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true}))return null;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.1,250);
  const vec=p=>new T.Vector3(...p);
  const shape=new T.BufferGeometry().setFromPoints(model.ducts.flatMap(d=>d.faces.flat().map(vec)));
  shape.computeVertexNormals();
  scene.add(new T.Mesh(shape,new T.MeshLambertMaterial({color:0x00c5af,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})));
  const edges=model.branches.flatMap(d=>d.edges).concat(model.collar.rings.map(r=>[...r,r[0]]));
  const segments=edges.flatMap(e=>e.slice(1).flatMap((p,i)=>[vec(e[i]),vec(p)]));
  scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(segments),new T.LineBasicMaterial({color:0xe2fff6})));
  scene.add(new T.AmbientLight(0xffffff,1.1));
  const light=new T.DirectionalLight(0xffffff,2.7);scene.add(light);
  const center=vec([114.5,0,11.6]);
  let last;
  return (pose,[u,v],scale,rotation,w,h)=>{
    const key=JSON.stringify([pose,u,v,scale,rotation,w,h]);
    if(key===last)return canvas;
    last=key;
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    const angle=T.MathUtils.degToRad(pose.yaw),tilt=T.MathUtils.degToRad(pose.tilt);
    cam.position.set(Math.cos(angle)*Math.cos(tilt),Math.sin(angle)*Math.cos(tilt),Math.sin(tilt))
      .multiplyScalar(pose.distance).add(center);
    light.position.copy(cam.position).sub(center);light.position.z+=25;
    cam.up.set(0,0,1);cam.lookAt(center);
    cam.rotateZ(T.MathUtils.degToRad(pose.roll+rotation*90));
    cam.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*scale*pose.scale*pose.distance)));
    cam.aspect=w/h;cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8]=1-2*u/w;
    cam.projectionMatrix.elements[9]=2*v/h-1;
    renderer.render(scene,cam);
    return canvas;
  };
}
