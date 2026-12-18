import {pictureFrames} from './gymDisplay.js';
import {height as floor} from './structure.js';
import {lampTop,standTop} from '../ship/photoSuite.js';
import {toiletMirror} from './bedroomPieces.js';
import {overmantel} from './parlour.js';
import {gardenMirrors} from './garden.js';
import * as T from 'three';
import {mirrorPlate} from './cabinetry.js';
import {fittingBase} from './furnish.js';
import {world} from './batch.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

const up=new T.Vector3(0,1,0);
export function glassPlane(item){
  const {width,height,depth,y,z}=item.kind==='toiletTable'?toiletMirror:mirrorPlate(item.length,item.breadth);
  const tilt=item.rule?.glassTilt??0;
  if(width<=0||item.height<z+height||Math.abs(y)+depth/2+height/2*Math.abs(Math.sin(tilt))>item.breadth/2)
    throw new LayoutConflict(item.id+'/mirror','XYZ','Plate outside stand');
  const normal=new T.Vector3(-Math.sin(item.angle),0,-Math.cos(item.angle));
  const centre=world([item.x,item.y,fittingBase(item)+z+height/2]).addScaledVector(normal,y+depth/2);
  const vertical=up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(normal,-Math.sin(tilt));
  normal.multiplyScalar(Math.cos(tilt)).addScaledVector(up,Math.sin(tilt));
  return mirror(centre,normal,width,height,null,vertical);
}
function mirror(centre,normal,width,height,shape=null,vertical=up){
  const across=normal.clone().cross(vertical);
  const basis=new T.Matrix4().makeBasis(across,vertical,normal.clone().negate());
  return {centre,normal,across,width,height,basis,vertical,shape,sphere:new T.Sphere(centre,Math.hypot(width,height)/2)};
}

// The glass itself is the camera gate. Project just its four edges from
// the reflected eye. The near plane discards everything behind the wood.
export function plateCamera(camera,eye,plate){
  const {centre,normal,across,width,height,basis}=plate;
  const delta=centre.clone().sub(eye),distance=-delta.dot(normal);
  if(distance<.092||distance>8)return false;
  camera.position.copy(eye).addScaledVector(normal,-2*distance);
  camera.quaternion.setFromRotationMatrix(basis);
  camera.updateMatrixWorld();
  const x=delta.dot(across),y=delta.dot(plate.vertical);
  camera.near=distance+.004;camera.far=distance+34;
  const k=camera.near/distance;
  camera.projectionMatrix.makePerspective((x-width/2)*k,(x+width/2)*k,(y+height/2)*k,(y-height/2)*k,camera.near,camera.far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return true;
}

// Render all four coplanar arches together, with a common projection.
// UVs use the reflection camera's gate, not four separate textures.
function shaped(plate,paths){
  const shape=new T.ShapeGeometry(paths);
  const {position:p,uv}=shape.attributes;
  const uvOf=(x,w)=>T.MathUtils.clamp(x/w+.5,0,1);
  for(let j=0;j<p.count;j++)uv.setXY(j,uvOf(p.getX(j),plate.width),uvOf(p.getY(j),plate.height));
  return {...plate,shape};
}
export function gardenPlate(model,r,forward=false){
  const arches=gardenMirrors(model,r,forward),{s,y,radius:a,h}=arches[0];
  const x=(arches[0].x+arches.at(-1).x)/2;
  const bottom=Math.min(...arches.map(q=>q.z)),top=Math.max(...arches.map(q=>q.z+h+a));
  const z=(bottom+top)/2;
  const yc=forward?(y+arches.at(-1).y)/2:y;
  const plate=forward?mirror(world([x,yc,z]),new T.Vector3(-1,0,0),arches.at(-1).y-y+2*a,top-bottom)
    :mirror(world([x,y,z]),new T.Vector3(0,0,-s),arches.at(-1).x-arches[0].x+2*a,top-bottom);
  plate.owner=r.id;
  return shaped(plate,arches.map(item=>{
    const p=new T.Shape(),u=forward?item.y-yc:s*(item.x-x),v=item.z-z;
    p.moveTo(u-a,v);p.lineTo(u+a,v);p.lineTo(u+a,v+h);
    p.absarc(u,v+h,a,0,Math.PI,false);p.lineTo(u-a,v);
    return p;
  }));
}

// A single pass for both pictures behind the glass. The two apertures
// are cut to the same sloping rails as the case. All of the underlying
// picture remains visible, including where a reflected arch passes over it.
export function pictureGlass(model,r){
  const frames=pictureFrames(r),x=(frames[0].a+frames[1].b)/2,y=frames[0].y-.002;
  const pt=(u,h)=>[x-u,floor(model,r.d,u,r.hi)+h];
  const outlines=frames.map(({a,b,base,top})=>[pt(a,base),pt(b,base),pt(b,top),pt(a,top)]);
  const spans=outlines.flat().map(p=>p[1]),low=Math.min(...spans),high=Math.max(...spans),z=(low+high)/2;
  const plate=mirror(world([x,y,z]),new T.Vector3(0,0,1),frames[1].b-frames[0].a,high-low);
  const paths=outlines.map(ps=>{
    const path=new T.Shape();
    for(const [j,[u,v]] of ps.entries())path[j?'lineTo':'moveTo'](u,v-z);
    path.closePath();
    return path;
  });
  return {...shaped(plate,paths),owner:r.id,glazed:true};
}

function ellipse(q){
  const {a,c,y,z}=overmantel;
  const normal=new T.Vector3(-Math.sin(q.angle),0,-Math.cos(q.angle));
  const centre=world([q.x,q.y,fittingBase(q)+z]).addScaledVector(normal,y);
  const shape=new T.Shape();
  shape.absellipse(0,0,a,c,0,2*Math.PI,false);
  return shaped(mirror(centre,normal,2*a,2*c),[shape]);
}

// H1728 shows the lamp foot and panelling in the polished oval top.
// Use the same off-axis projection as the dressing glasses, rotated
// into the plane of the stand so the highlights travel with the eye.
export function polishedPlate(q,finish){
  const top=lampTop(finish),{a,d,z}=top;
  const centre=world([q.x,q.y,fittingBase(q)+z]);
  const axis=new T.Vector3(-Math.sin(q.angle),0,-Math.cos(q.angle));
  const shape=new T.Shape();
  if(top===standTop){
    const inset=.8*.48*top.thickness+.003;
    shape.moveTo(inset-a,inset-d);
    shape.lineTo(a-inset,inset-d);shape.lineTo(a-inset,d-inset);
    shape.lineTo(inset-a,d-inset);shape.closePath();
  }else shape.absellipse(0,0,a-.003,d-.003,0,2*Math.PI,false);
  return {...shaped(mirror(centre,up,2*a,2*d,null,axis),[shape]),glazed:true,polish:true};
}

export function lookingGlass(model,scene,renderer){
  const plates=new Map();
  for(const plan of Object.values(model.houses))for(const q of plan.outfit.items)if(q.kind==='wash'||q.kind==='toiletTable'||q.kind==='parlourHearth'
    ||q.kind==='salonStand'&&!q.periodPiece){
    if(!plates.has(plan.d))plates.set(plan.d,[]);
    const plate=q.kind==='salonStand'?polishedPlate(q,plan.ids.get(q.parent)?.photoFit?.finish):q.kind==='parlourHearth'?ellipse(q):glassPlane(q);
    plate.owner=q.parent;
    plates.get(plan.d).push(plate);
  }
  for(const r of model.houses.A.rooms.filter(q=>q.palm)){
    if(!plates.has('A'))plates.set('A',[]);
    plates.get('A').push(gardenPlate(model,r));
    if(r.palm.forward)plates.get('A').push(gardenPlate(model,r,true));
  }
  const gym=model.houses.boat?.gymnasium;
  if(gym){
    if(!plates.has(gym.d))plates.set(gym.d,[]);
    plates.get(gym.d).push(pictureGlass(model,gym));
  }
  const rect=new T.PlaneGeometry(1,1);
  const camera=new T.PerspectiveCamera(),volume=new T.Frustum(),matrix=new T.Matrix4();
  // A dresser can face a pair of washstands. Reuse at most three
  // targets across the entire ship and hide all during each pass.
  const slots=[];
  function allocate(){
    const target=new T.WebGLRenderTarget(384,384,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
      minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
    const mat=new T.MeshBasicMaterial({map:target.texture,color:0xede8e0,side:T.BackSide});
    const glass=new T.Mesh(rect,mat);
    glass.name='Active looking glass';glass.visible=false;scene.add(glass);
    const slot={target,glass,last:new T.Vector3(),then:0};
    slots.push(slot);
    return slot;
  }
  return function update(source,d,time){
    for(const {glass} of slots)glass.visible=false;
    if(!d)return;
    const eye=source.position;
    const choices=plates.get(d);
    if(!choices)return;
    source.updateMatrixWorld();
    volume.setFromProjectionMatrix(matrix.multiplyMatrices(source.projectionMatrix,source.matrixWorldInverse));
    const visible=[];
    for(const plate of choices){
      const dist=plate.centre.distanceToSquared(eye);
      if(dist<64&&volume.intersectsSphere(plate.sphere)
        &&plate.normal.dot(eye)-plate.normal.dot(plate.centre)>.092
        &&clearSight(model.houses[d].walls,eye,plate.centre))visible.push({dist,plate});
    }
    visible.sort((a,b)=>a.dist-b.dist);
    let n=0;
    for(const {plate:chosen} of visible){
      if(n&&(!chosen.owner||chosen.owner!==visible[0].plate.owner))continue;
      const slot=slots[n++]??allocate();
      const {target,glass,last,previous,then}=slot;
      if(previous!==chosen||last.distanceToSquared(eye)>.000016||time-then>.12){
        plateCamera(camera,eye,chosen);
        const old=renderer.getRenderTarget();
        try{
          const gallery=chosen.glazed&&!chosen.polish;
          target.setSize(gallery?1024:chosen.width>5?1152:384,gallery?288:384);
          renderer.setRenderTarget(target);
          renderer.render(scene,camera);
        }finally{renderer.setRenderTarget(old);}
        glass.position.copy(chosen.centre).addScaledVector(chosen.normal,.0015);
        // Reset the reused slot on a change from display glass to an
        // opaque mirror. Depth writes on a partial reflection hide the art.
        if(glass.material.transparent!==!!chosen.glazed){
          glass.material.transparent=!!chosen.glazed;
          glass.material.depthWrite=!chosen.glazed;
          glass.material.needsUpdate=true;
        }
        glass.material.opacity=chosen.polish?.31:chosen.glazed?.187:1;
        glass.quaternion.setFromRotationMatrix(chosen.basis);
        glass.geometry=chosen.shape??rect;
        if(chosen.shape)glass.scale.set(1,1,1);
        else glass.scale.set(chosen.width-.003,chosen.height-.003,1);
        slot.previous=chosen;slot.then=time;last.copy(eye);
      }
      if(n===3)break;
    }
    for(let i=0;i<n;i++)slots[i].glass.visible=true;
  };
}

export function clearSight(walls,eye,centre){
  const dx=centre.x-eye.x,dy=eye.z-centre.z;
  for(const {p,q,opening} of walls){
    if(opening)continue;
    const u=q[0]-p[0],v=q[1]-p[1],det=dx*v-dy*u;
    if(Math.abs(det)<1e-8)continue;
    const x=p[0]-eye.x,y=p[1]+eye.z;
    const t=(x*v-y*u)/det,s=(x*dy-y*dx)/det;
    if(t>0&&t<1&&s>=0&&s<=1)return false;
  }
  return true;
}
