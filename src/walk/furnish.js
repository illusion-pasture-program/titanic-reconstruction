import {looseContents} from './loose.js';
import {oakRoom} from '../ship/suiteBedrooms.js';
import {gymPortrait} from './gymDisplay.js';
import {gymRig} from './gymTrim.js';
import {ceilingAt} from './joinery.js';
import {contactStamps} from './floorShading.js';
import {floorContacts,gymLight} from './gymLight.js';
import {fittingPose} from './fittingPose.js';
export {fittingBase} from './fittingPose.js';
import {berthFittings} from '../ship/berthFittings.js';
import {berthDetail,specialBed,bedroomPiece} from './bedroomPieces.js';
import {silkPiece,bowedChair} from './silkFurniture.js';
import {parlourPiece} from './parlour.js';
import {wickerPiece} from './wicker.js';
import {gymPiece} from './gymnasium.js';
import {deckSeat} from './deckSeats.js';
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

export function prototypeBatch(kind,first=false,style=null,Storage=Float32Array){
  if(kind==='furnace')return boilerFront();
  const b=new Batch(Storage);
  if(berthDetail(b,kind))return b;
  const [w,d,h]=sizes[kind];
  if(style==='figured'&&kind==='salonChair'){bowedChair(b,false,true);return b;}
  if(style==='canopy'&&silkPiece(b,kind,w,d))return b;
  if(deckSeat(b,kind)||specialBed(b,kind,w,d,style))return b;
  if(first&&(kind==='bed'||kind==='bedstead')){firstBed(b,w,d);return b;}
  if(bedroomPiece(b,kind,w,style)||parlourPiece(b,kind)||wickerPiece(b,kind,w,d)||gymPiece(b,kind)||switchGear(b,kind,w,d,h)||storePiece(b,kind,w,d,h))return b;
  if(!bathPiece(b,kind,w,d,h)&&!cabinetry(b,kind,w,d,h)&&!saloon(b,kind,w,d,h)&&!diningPiece(b,kind,w,d,h)&&!kitchenPiece(b,kind,w,d,h))appliances(b,kind,w,d,h);
  return b;
}

// Static designs are shared by every instance. Only update the visible
// instance lists when the eye moves into another part of the ship.
export function furnish(model,palette,root){
  const kinds=new Map();
  for(const plan of Object.values(model.houses)){
    const fittings=plan.rooms.flatMap(r=>berthFittings(r,plan));
    for(const q of plan.outfit.items.concat(plan.weatherFittings??[],fittings)){
      if(q.periodPiece)continue;
      const first=(q.kind==='bed'||q.kind==='bedstead')&&furnishedFirst(plan.ids.get(q.parent));
      const room=plan.ids.get(q.parent);
      const finish=room?.photoFit?.finish;
      const style=q.kind==='toiletTable'&&q.rule?.glassTilt&&'pivoted'||
        q.kind==='bedstead'&&finish||
        (q.kind==='bedstead'||q.kind==='bed')&&room?.photoFit&&!finish&&'suite'||
        q.kind==='salonStand'&&finish||
        finish==='canopy'&&['bed','salonChair','suiteSideChair','suiteSofa'].includes(q.kind)&&finish||
        q.kind==='suiteSideChair'&&finish==='figured'&&finish||
        q.kind==='salonChair'&&['garlands','figured'].includes(finish)&&finish||
        (q.kind==='salonChair'||q.kind==='suiteSofa')&&oakRoom(finish)&&'oak'||
        q.upper?.style||q.kind==='sofa'&&room.single&&'single'||
        q.kind==='settee'&&(room.single||room.tandem)&&'single';
      const key=style?'special/'+style+'/'+q.kind:first?'first/'+q.kind:q.kind;
      if(!kinds.has(key))kinds.set(key,[]);
      kinds.get(key).push(q);
    }
  }
  if(model.houses.tankTop?.plant)kinds.set('furnace',model.houses.tankTop.plant.fronts);
  const group=new T.Group();group.name='Room contents';root.add(group);
  const collection=[];
  for(const [k,items] of kinds){
    const proto=prototypeBatch(k.split('/').at(-1),k.startsWith('first/'),k.startsWith('special/')?k.split('/')[1]:null).finish(palette,k);
    const parts=proto.children.map(src=>{
      const inst=new T.InstancedMesh(src.geometry,src.material,items.length);
      inst.name=k+' · '+src.name;
      inst.castShadow=true;inst.receiveShadow=true;inst.frustumCulled=false;
      inst.count=0;
      group.add(inst);
      return inst;
    });
    const matrices=items.map(q=>fittingPose(model,q));
    collection.push({parts,items,matrices});
  }
  // This carpet has a dedicated material. Its UV origin is the same
  // room centre used by deckCover, including the access leg.
  if(typeof document!=='undefined'){
    const bakeSuites=()=>{
      for(const [style,key] of [['garlands','suiteLattice'],['canopy','silkCarpet']]){
        const room=model.houses.B?.rooms.find(r=>r.photoFit?.finish===style);
        if(room){
          palette[key].aoMap=floorContacts(room,collection,[room.x,room.y]).aoMap;
          palette[key].needsUpdate=true;
        }
      }
    };
    if(typeof window!=='undefined')setTimeout(bakeSuites,0);
    else bakeSuites();
  }
  // H1730 and the occupied photographs show different fittings. Keep
  // one set of room coordinates, including shadow and reflection passes.
  const gym=model.houses.boat?.gymnasium,shadows=new Map();
  let prior=null,priorKey,rig,exposure;
  const portrait=[];
  if(gym){
    const b=new Batch();
    gymRig(b,gym,(x,y)=>ceilingAt(model,gym,x,y)-.11);
    rig=b.finish(palette,'Gymnasium · suspended apparatus');
    group.add(rig);
    for(const racing of [false,true]){
      const shot=new Batch();
      gymPortrait(shot,model,gym,racing);
      const set=shot.finish(palette,racing?'Gymnasium · cycle portrait':'Gymnasium · dial hands');
      set.visible=!racing;
      group.add(set);
      portrait.push(set);
    }
  }
  function omitted(q){
    return q.parent==='gymnasium'&&(exposure==='H1730'&&q.kind==='gymPulley'||
      exposure==='races'&&q.kind==='gymBench');
  }
  function gymExposure(shot='occupied'){
    if(shot===exposure||!gym)return;
    exposure=shot;priorKey=null;
    if(typeof document==='undefined')return;
    if(!shadows.has(shot)){
      gymLight(gym,collection,palette.gymChecks,omitted);
      shadows.set(shot,palette.gymChecks.aoMap);
    }else palette.gymChecks.aoMap=shadows.get(shot);
  }
  if(typeof window!=='undefined')setTimeout(()=>gymExposure(),0);
  else gymExposure();
  const loose=looseContents();
  function refresh(mode,cut,eye,room=null,outboard=false){
    const key=mode+'/'+cut+'/'+(room?.id??'')+'/'+outboard;
    if(key===priorKey&&prior.distanceToSquared(eye)<4)return false;
    loose.clear();
    prior=eye.clone();priorKey=key;
    for(const {parts,items,matrices} of collection){
      let n=0;
      for(let i=0;i<items.length;i++){
        const q=items[i];
        if(omitted(q))continue;
        if(mode!=='export'&&(mode==='slice'?q.d!==cut:q.kind!=='pier'&&!q.exposed&&(
          outboard&&q.d!==cut||Math.abs(eye.y-q.z)>6||!inSightRange(eye,q.x,q.y,26,room))))continue;
        if(mode==='walk')loose.add(q,parts,n,matrices[i]);
        for(const part of parts)part.setMatrixAt(n,matrices[i]);
        n++;
      }
      if(rig&&items[0]?.kind==='gymPulley')rig.visible=!!n;
      if(items[0]?.kind==='gymLocker')portrait.forEach((set,i)=>{set.visible=!!n&&i===Number(exposure==='races');});
      for(const part of parts){
        part.count=n;part.visible=!!n;part.instanceMatrix.needsUpdate=true;
      }
    }
    return true;
  }
  return {group,loose,refresh,gymExposure,contacts:contactStamps(model,collection)};
}
