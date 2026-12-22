import * as T from 'three';
import {height} from './structure.js';
import {Batch} from './batch.js';
import {boat,boatPoint,renderBoats,loadedDraft} from './boats.js';
import {handling,launchMinutes} from '../ship/evacuation.js';
import {attitude} from './flotation.js';
import {line} from '../ship/floodHydro.js';
import {ramp} from '../ship/services.js';
import {SHIP} from '../ship/shipDef.js';

const axis=new T.Vector3(0,0,1);
const seaFrame=p=>{
  const {rotation,shift}=attitude(p);
  return new T.Matrix4().makeRotationFromQuaternion(rotation)
    .multiply(new T.Matrix4().makeRotationX(-Math.PI/2)).setPosition(shift);
};
const origin=p=>new T.Vector3(p.x,p.y,p.z);

// World after release, ship coordinates up to that instant. Use the exact
// launch attitude when seeking so a drifting boat cannot sink with the ship.
export function releasePoint(p,pose,draft=p.depth*.35){
  const side=p.kind==='cutter'?p.y:p.side*(p.edge+p.beam/2+.57);
  return new T.Vector3(p.x,side,line(pose,p.x,side)-draft);
}
// Estimated boarding position alongside, after swinging clear. The
// tackle holds the boat here until lowering. Ease back out on the falls.
export function alongside(p,deck){
  return {y:p.side*(p.edge+.105+p.beam/2),z:deck+(p.kind==='collapsible'?.36:.02)-p.depth};
}
export function boatMotion(p,state,pose,drop,water,worldToLocal,loading){
  const draft=state.draft??p.depth*.35;
  const centre=origin(p),at=releasePoint(p,pose,draft);
  const {swing,lower,away}=state;
  const y=p.y+swing*(at.y-p.y);
  const high=p.z+.26*Math.sin(swing*Math.PI)-.28*swing;
  const target=new T.Vector3(p.x,y,high+(at.z-high)*lower);
  if(loading&&!away){
    const hold=ramp((pose.time-launchMinutes[p.id]*60+225)/26)*(1-ramp(lower/.18));
    target.y+=(loading.y-y)*hold;
    target.z+=(loading.z-high)*hold*(1-lower);
  }
  const upright=new T.Quaternion().setFromUnitVectors(axis,new T.Vector3(-pose.sx,-pose.sy,1).normalize());
  const q=new T.Quaternion().slerp(upright,lower);
  if(away>0){
    const point=releasePoint(p,drop,draft);
    const world=point.applyMatrix4(seaFrame(drop));
    const number=p.id.charCodeAt(0)+p.id.length*13;
    const drift=away*(.026+.014*Math.sin(number))+
      (1-Math.exp(-away/128))*(72+number%7*12);
    const heading=p.side*(1.2+.43*Math.sin(2.7*number));
    world.z-=Math.sin(heading)*drift;
    world.x+=Math.cos(heading)*drift*ramp(away/36);
    // The same triangulated offshore displacement that the camera uses.
    const swell=water.elevation(world),blend=ramp(away/9);
    world.y=SHIP.draft-draft+blend*(Number.isFinite(swell)?swell:0);
    target.copy(world).applyMatrix4(worldToLocal);
    q.multiply(new T.Quaternion().setFromAxisAngle(axis,heading*ramp(away/43)));
  }
  return new T.Matrix4().makeRotationFromQuaternion(q).setPosition(target)
    .multiply(new T.Matrix4().makeTranslation(-centre.x,-centre.y,-centre.z));
}

export function launchGear(batch,model,palette){
  const rigs=[],group=new T.Group();
  group.name='Boat crews · lowering gear';
  renderBoats(batch,model,false,p=>{
    const rig={p,covered:new Batch(),guard:new Batch(),ends:p.kind==='collapsible'?[]:[{arm:new Batch()},{arm:new Batch()}]};
    rigs.push(rig);return rig;
  });
  for(const rig of rigs){
    const {p,ends}=rig;
    rig.cover=rig.covered.finish(palette,'Boat '+p.id+' · secured');
    rig.covered=null;
    rig.loading=alongside(p,height(model,'boat',p.x,p.side*p.edge));
    rig.guard=rig.guard.finish(palette,'Boat '+p.id+' · removable guard');
    group.add(rig.guard);
    const exposed=new Batch();
    boat(exposed,p,model,true);
    rig.open=exposed.finish(palette,'Boat '+p.id+' · uncovered');
    rig.open.matrixAutoUpdate=false;rig.open.visible=false;
    group.add(rig.cover,rig.open);
    for(const end of ends){
      end.arm=end.arm.finish(palette,'Davit '+p.id);
      group.add(end.arm);
      end.arm.matrixAutoUpdate=false;
    }
  }
  // The two hulls occupy the same berth at build time but never appear
  // together. Guards and davit arms can also move independently of the deck.
  for(const part of group.children)part.userData.independentSurfaces=true;
  const rope=new T.CylinderGeometry(.014,.014,1,5).rotateX(Math.PI/2).translate(0,0,.5);
  const thread=new T.InstancedMesh(rope,new T.MeshStandardMaterial({color:0x776650,roughness:.9}),192);
  thread.frustumCulled=false;thread.name='Suspension falls';group.add(thread);
  const matrix=new T.Matrix4(),spin=new T.Quaternion(),scale=new T.Vector3();
  const lines=(a,b)=>{
    const delta=b.clone().sub(a),length=delta.length();
    if(length<.01)return;
    matrix.compose(a,spin.setFromUnitVectors(axis,delta.normalize()),scale.set(1,1,length));
    thread.setMatrixAt(thread.count++,matrix);
  };
  let previous;
  const _cW=new T.Vector3(),_bW=new T.Vector3();
  function update(flood,water){
    const pose=flood?.collision?flood.pose:null;
    if(previous===pose)return;
    previous=pose;
    const t=pose?.time??0;
    const seaMat=pose&&seaFrame(pose);
    const inverse=seaMat&&seaMat.clone().invert();
    const bPos=water?.uniforms?.boatPos?.value,bDim=water?.uniforms?.boatDim?.value;
    let bCount=0;
    thread.count=0;
    for(const rig of rigs){
      const {p}=rig;
      const state=rig.state=handling(p,t);
      rig.open.visible=state.open;
      rig.cover.visible=!state.open;
      const clear=state.swing>.76;
      rig.guard.visible=!clear;
      if(clear!==rig.clear){
        for(const w of p.barriers??[])w.disabled=clear;
        rig.clear=clear;
      }
      if(state.open){
        const count=flood?.company?.boats.get(p.id)?.length;
        if(rig.load!==count){
          rig.load=count;
          rig.draft=count==null?undefined:loadedDraft(p,count);
        }
        state.draft=rig.draft??p.depth*.35;
        const drop=state.away?flood.history(launchMinutes[p.id]*60):pose;
        if(pose)rig.open.matrix.copy(boatMotion(p,state,pose,drop,water,inverse,rig.loading));
        else rig.open.matrix.identity();
        rig.open.matrixWorldNeedsUpdate=true;
        if(seaMat&&bPos&&bDim&&(state.away>0||state.lower>.92)&&bCount<20){
          _cW.set(p.x,p.y,p.z).applyMatrix4(rig.open.matrix).applyMatrix4(seaMat);
          _bW.set(p.x+1,p.y,p.z).applyMatrix4(rig.open.matrix).applyMatrix4(seaMat);
          const dx=_bW.x-_cW.x,dz=_bW.z-_cW.z;
          const len=Math.hypot(dx,dz)||1;
          const number=p.id.charCodeAt(0)+p.id.length*13;
          const speed=state.away>0
            ?Math.min(1,((.026+.014*Math.sin(number))+Math.exp(-state.away/128)*(72+number%7*12)/128)*1.15*ramp(state.away/6))
            :ramp((state.lower-.92)/.08)*.25;
          bPos[bCount].set(_cW.x,_cW.z,dx/len,dz/len);
          bDim[bCount].set(p.length*.5,p.beam*.5,speed,state.draft/p.depth);
          bCount++;
        }
      }
    }
    if(water?.uniforms?.boatCount)water.uniforms.boatCount.value=bCount;
    for(const rig of rigs){
      const {p,ends,state}=rig;
      for(const {arm,head,hub,winch} of ends){
        const swing=state.swing;
        const angle=-p.side*1.005*swing;
        const rise=head[2]-hub[2];
        const destination=p.side*(p.edge+p.beam/2+.57);
        const offset=swing*(destination-hub[1]-(head[1]-hub[1])*Math.cos(1.005)-p.side*rise*Math.sin(1.005));
        arm.matrix.makeRotationX(angle).setPosition(hub[0],hub[1]+offset,hub[2])
          .multiply(new T.Matrix4().makeTranslation(-hub[0],-hub[1],-hub[2]));
        arm.matrixWorldNeedsUpdate=true;
        const tip=new T.Vector3(...head).applyMatrix4(arm.matrix);
        lines(new T.Vector3(...winch),tip);
        let attached=rig;
        if(p.kind==='cutter'&&state.away>0){
          const canvas=rigs.find(r=>r.p.kind==='collapsible'&&r.p.side===p.side);
          if(canvas.state.swing>.9)attached=canvas;
        }
        const hook=new T.Vector3(head[0],attached.p.y,attached.p.z+attached.p.depth+.27);
        if(attached.state.open)hook.applyMatrix4(attached.open.matrix);
        if(attached.state.away>0){
          const recovery=ramp(attached.state.away/85);
          hook.set(tip.x,tip.y,(1-recovery)*line(pose,tip.x,tip.y)+recovery*(tip.z-3.1)+.15);
        }
        if(!attached.state.away){
          const hull=attached.p;
          const u=Math.sign(head[0]-p.x)*.65;
          for(const side of [-1,1]){
            const cleat=new T.Vector3(...boatPoint(hull,side,u,1));
            if(attached.state.open)cleat.applyMatrix4(attached.open.matrix);
            lines(hook,cleat);
          }
        }
        tip.x-=.048;hook.x-=.048;
        for(let j=0;j<3;j++){
          lines(tip,hook);tip.x+=.048;hook.x+=.048;
        }
      }
    }
    thread.instanceMatrix.needsUpdate=true;
  }
  update(null);
  return {group,rigs,update};
}
