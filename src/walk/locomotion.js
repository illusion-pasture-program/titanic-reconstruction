import * as T from 'three';
import {ArmController,TorsoController,TwoBoneIK,defaultLocomotionConfig as config}
  from '../vendor/three-procedural-locomotion/index.js';

// The flood replay already owns the path, step phase and tread contacts.
// Only solve the pose. No second navigation clock or scene graph per passenger.
const forward=new T.Vector3(0,0,1);
const ship=new T.Quaternion(.5,.5,.5,.5); // library (right-handed, Y up, +Z ahead) -> ship (Z up, +X ahead)
const inverse=ship.clone().invert();
function bone(parent,x,y,z){
  const b=new T.Bone();
  b.position.set(x,y,z);
  parent.add(b);
  return b;
}
function orientation(b,q){
  return b.getWorldQuaternion(q).premultiply(ship).multiply(inverse);
}
function point(b,v){
  const e=b.matrixWorld.elements;
  return v.set(e[14],e[12],e[13]);
}

function walker(){
  const root=new T.Group(),hips=bone(root,0,0,0),spine=bone(hips,0,.12,0);
  const chest=bone(spine,0,.24,0),head=bone(chest,0,.242,.021);
  function arm(s){
    const shoulder=bone(chest,.072*s,.13,0),upperArm=bone(shoulder,.126*s,0,0);
    const forearm=bone(upperArm,.331*s,0,0),hand=bone(forearm,.301*s,0,0);
    return {shoulder,upperArm,forearm,hand,a:new T.Vector3(),b:new T.Vector3(),c:new T.Vector3()};
  }
  const leftArm=arm(1),rightArm=arm(-1);
  const rig={root,hips,spine,chest,head,leftArm,rightArm};
  const torso=new TorsoController(rig,config),arms=new ArmController(rig,config);
  const pose={chest:new T.Quaternion(),head:new T.Quaternion(),leftArm,rightArm};
  let last,owner;
  return function drive(p,q,t,left,right,hip,shift,lean){
    if(p===owner&&t===last)return pose;
    let dt=t-last;
    if(p!==owner||!(dt>0&&dt<=.1)){
      torso.reset();arms.reset();dt=0;
    }
    last=t;owner=p;
    const feetAhead=right[0]-left[0];
    const yaw=T.MathUtils.clamp(feetAhead*.19,-.11,.11);
    const roll=T.MathUtils.clamp((right[2]-left[2])*.29,-.063,.063);
    pose.yaw=yaw;pose.roll=roll;
    hips.position.set(shift,hip,0);
    hips.rotation.set(0,yaw,roll,'YXZ');
    root.updateMatrixWorld();
    const speed=Math.hypot(q.vx,q.vy);
    const turn=Math.atan2(q.vy,q.vx)-q.yaw;
    torso.update({forward,pelvis:{yaw,roll,pitch:0},speed,acceleration:0,angularVelocity:0,
      turnRemaining:speed>.05?Math.atan2(Math.sin(turn),Math.cos(turn)):0,
      extraLean:lean,headOffset:{yaw:.043*Math.sin(t*.73+p.id),pitch:0},
      headNod:q.onStair?.35:1,dt});
    const balance=q.onStair?2:0;
    arms.update({forward,feetAhead,dt,stepLength:.54,shoulderTilt:torso.shoulderLineTilt,
      pose:{armAbduction:3+balance,elbowBend:13+balance,armSwing:q.onStair?10:16,elbowSwingBend:8}});
    orientation(chest,pose.chest);
    orientation(head,pose.head);
    for(const a of [leftArm,rightArm]){
      point(a.upperArm,a.a);point(a.forearm,a.b);point(a.hand,a.c);
    }
    return pose;
  };
}

// Reuse one chain for both legs and all walkers. The pole points forward,
// slightly outboard. The shoe is separate so knee flexion cannot tip a
// planted sole through its tread. Dimensions are in unscaled wardrobe metres.
export function legSolver(){
  const rootBone=new T.Bone(),middleBone=bone(rootBone,0,0,-.451);
  const endBone=bone(middleBone,0,0,-.414),ik=new TwoBoneIK();
  const poleTarget=new T.Vector3();
  return function knee(thigh,target,side,out){
    rootBone.position.copy(thigh);
    rootBone.quaternion.identity();middleBone.quaternion.identity();
    poleTarget.copy(thigh);poleTarget.x++;poleTarget.y+=side*.08;
    ik.solve({rootBone,middleBone,endBone,target,poleTarget,preserveEndRotation:false});
    return middleBone.getWorldPosition(out);
  };
}

// Keep spring state only for the closest visible walkers. The next walker
// defines a soft edge in a queue so swapping rank never snaps an elbow.
export function closeWalkers(limit=10){
  const pool=[],active=new Map(),near=[];
  function add(p,q,distance){
    if(distance>=9||!q.walk)return false;
    near.push({p,q,distance});
    return true;
  }
  function flush(draw){
    near.sort((a,b)=>a.distance-b.distance);
    const edge=near[limit]?.distance??9;
    for(const [p,drive] of active){
      if(!near.some((a,i)=>i<limit&&a.p===p)){active.delete(p);pool.push(drive);}
    }
    for(const [i,{p,q,distance}] of near.entries()){
      const weight=T.MathUtils.smoothstep(edge-distance,0,Math.min(2,edge*.32));
      if(i<limit&&!active.has(p))active.set(p,pool.pop()??walker());
      draw(p,q,distance,weight,active.get(p));
    }
    near.length=0;
  }
  return {add,flush,knee:legSolver(),get count(){return active.size;}};
}
