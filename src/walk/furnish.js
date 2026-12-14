import * as T from 'three';
import {boilerFront} from './steam.js';
import {Batch} from './batch.js';
import {inSightRange} from './sightline.js';
import {sizes} from '../ship/furniture.js';
import {cabinetry} from './cabinetry.js';
import {diningPiece} from './diningPieces.js';
import {saloon} from './saloon.js';
import {kitchenPiece} from './kitchenPieces.js';
import {appliances} from './appliances.js';
import {bathPiece} from './bathPieces.js';
import {switchGear} from './electric.js';
import {storePiece} from './storePieces.js';
import {firstBed,furnishedFirst} from './stateroom.js';

export function prototypeBatch(kind,first=false){
  if(kind==='furnace')return boilerFront();
  const [w,d,h]=sizes[kind],b=new Batch();
  if(first&&(kind==='bed'||kind==='bedstead')){firstBed(b,w,d);return b;}
  if(switchGear(b,kind,w,d,h)||storePiece(b,kind,w,d,h))return b;
  if(!bathPiece(b,kind,w,d,h)&&!cabinetry(b,kind,w,d,h)&&!saloon(b,kind,w,d,h)&&!diningPiece(b,kind,w,d,h)&&!kitchenPiece(b,kind,w,d,h))appliances(b,kind,w,d,h);
  return b;
}

// Static designs are shared by every instance. Only update the visible
// instance lists when the eye moves into another part of the ship.
export const fittingBase=q=>q.z+(q.s?0:.007);
export function furnish(model,palette,root){
  const kinds=new Map();
  for(const plan of Object.values(model.houses)){
    for(const q of plan.outfit.items){
      if(q.periodPiece)continue;
      const first=(q.kind==='bed'||q.kind==='bedstead')&&furnishedFirst(plan.ids.get(q.parent));
      const key=first?'first/'+q.kind:q.kind;
      if(!kinds.has(key))kinds.set(key,[]);
      kinds.get(key).push(q);
    }
  }
  if(model.houses.tankTop?.plant)kinds.set('furnace',model.houses.tankTop.plant.fronts);
  const group=new T.Group();group.name='Room contents';root.add(group);
  const collection=[];
  for(const [k,items] of kinds){
    const proto=prototypeBatch(k.split('/').at(-1),k.startsWith('first/')).finish(palette,k);
    const parts=proto.children.map(src=>{
      const inst=new T.InstancedMesh(src.geometry,src.material,items.length);
      inst.name=k+' · '+src.name;
      inst.castShadow=true;inst.receiveShadow=true;inst.frustumCulled=false;
      inst.count=0;
      group.add(inst);
      return inst;
    });
    const matrices=items.map(q=>new T.Matrix4().makeRotationZ(q.angle).setPosition(q.x,q.y,fittingBase(q)));
    collection.push({parts,items,matrices});
  }
  let prior=null,priorKey;
  function refresh(mode,cut,eye,room=null){
    const key=mode+'/'+cut+'/'+(room?.id??'');
    if(key===priorKey&&prior.distanceToSquared(eye)<4)return false;
    prior=eye.clone();priorKey=key;
    for(const {parts,items,matrices} of collection){
      let n=0;
      for(let i=0;i<items.length;i++){
        const q=items[i];
        if(mode!=='export'&&(mode==='slice'?q.d!==cut:q.kind!=='pier'&&(
          Math.abs(eye.y-q.z)>6||!inSightRange(eye,q.x,q.y,26,room))))continue;
        for(const part of parts)part.setMatrixAt(n,matrices[i]);
        n++;
      }
      for(const part of parts){
        part.count=n;part.visible=!!n;part.instanceMatrix.needsUpdate=true;
      }
    }
    return true;
  }
  return {group,refresh};
}
