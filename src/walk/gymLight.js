import {CanvasTexture,Vector3} from 'three';
import {gymFloorOrigin} from '../ship/gymnasium.js';

// Hemispherical contact under the equipment. Project the actual feet,
// plinths, wheels and elevated pads, giving the higher parts progressively
// wider penumbrae. No copied image, camera coordinate or extra floor plane.
// All layers are made once, using the instance transforms of the current fit.
export function floorContacts(r,collection,origin,omit=()=>false){
  const scale=92,w=Math.ceil(r.w*scale),h=Math.ceil(r.h*scale);
  function canvas(){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    const g=c.getContext('2d');
    g.scale(w/r.w,h/r.h);
    return g;
  }
  const layers=[canvas(),canvas(),canvas()];
  const [u,v]=origin;
  function texture(g){
    const t=new CanvasTexture(g.canvas);
    t.flipY=false;
    t.repeat.set(1/r.w,1/r.h);
    t.offset.set((u-r.a)/r.w,(v-r.lo)/r.h);
    return t;
  }
  const p=new Vector3();
  const positions=new Float64Array(9);
  for(const {items,parts,matrices} of collection)for(let i=0;i<items.length;i++){
    const item=items[i];
    if(item.parent!==r.id||omit(item))continue;
    for(const part of parts){
      if(part.material.alphaTest)continue;
      const points=part.geometry.attributes.position;
      for(const g of layers)g.beginPath();
      for(let j=0;j<points.count;j+=3){
        let low=Infinity;
        for(let k=0;k<3;k++){
          p.fromBufferAttribute(points,j+k).applyMatrix4(matrices[i]);
          low=Math.min(low,p.z-item.z);
          positions[3*k]=p.x-r.a;
          positions[3*k+1]=p.y-r.lo;
          positions[3*k+2]=p.z-item.z;
        }
        if(low>1.36)continue;
        const g=layers[low<.098?0:low<.375?1:2];
        const [x,y,,a,b,,c,d]=positions;
        // Consistent winding across coincident projections.
        if((a-x)*(d-y)-(b-y)*(c-x)<.000001)continue;
        g.moveTo(x,y);g.lineTo(a,b);g.lineTo(c,d);g.closePath();
      }
      for(const g of layers)g.fill();
    }
  }
  const t=r.gym?.showcase;
  if(t)layers[0].fillRect(t.a-r.a,t.lo-r.lo,t.b-t.a,t.hi-t.lo);
  const ao=canvas();
  ao.fillStyle='white';ao.fillRect(0,0,r.w,r.h);
  for(const [l,alpha,pixels] of [[2,.21,23],[1,.31,10],[0,.33,6],[0,.64,1.3]]){
    ao.save();ao.resetTransform();ao.globalAlpha=alpha;
    ao.filter='blur('+pixels+'px)';ao.drawImage(layers[l].canvas,0,0);ao.restore();
  }
  // Occlusion at the perimeter fades into the field, including at night.
  for(const [x,y] of [[r.w,0],[0,r.h]]){
    const edge=ao.createLinearGradient(0,0,x,y),t=.24/(x+y);
    for(const [s,c] of [[0,.71],[t,.06],[t*2,0],[1-2*t,0],[1-t,.06],[1,.71]])
      edge.addColorStop(s,'rgba(0,0,0,'+c+')');
    ao.fillStyle=edge;ao.fillRect(0,0,r.w,r.h);
  }
  return {aoMap:texture(ao),canvas,texture};
}

export function gymLight(r,collection,material,omit=()=>false){
  const {aoMap,canvas,texture}=floorContacts(r,collection,gymFloorOrigin(r),omit);
  material.aoMap=aoMap;
  if(material.lightMap)return;
  const diffuse=canvas();
  // Broad light through obscured panes. This is diffuse irradiance
  // in deck coordinates. It fades with the sky, independently of the
  // ship's lamp field, and is occluded by the same machinery above.
  diffuse.fillRect(0,0,r.w,r.h);
  diffuse.globalCompositeOperation='lighter';
  function opening(x,y,a){
    diffuse.save();diffuse.translate(x,y);diffuse.rotate(a);
    diffuse.scale(1.03,2.49);
    const g=diffuse.createRadialGradient(0,.452,0,0,.452,1);
    for(const [d,c] of [[0,.96],[.32,.73],[.74,.24],[1,0]])
      g.addColorStop(d,'rgba(187,220,255,'+c+')');
    diffuse.fillStyle=g;diffuse.fillRect(-1,-.55,2,2.01);
    diffuse.restore();
  }
  opening(0,r.gym.frame.outer,-Math.PI/2);
  for(const {start,end} of r.gym.lights)opening((start+end)/2-r.a,0,0);
  material.lightMap=texture(diffuse);
}
