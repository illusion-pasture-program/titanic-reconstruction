import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {closeWalkers,legSolver} from '../src/walk/locomotion.js';
import {boatCompany} from '../src/walk/people.js';
import {stairFeet} from '../src/walk/footsteps.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`);

test('only nearby walkers occupy rigs and pooled springs reset on rewind and transfer',()=>{
  const rigs=closeWalkers(2),p={id:1},q={walk:1,yaw:0,vx:1,vy:0};
  assert.equal(rigs.add(p,{walk:0},2),false);
  assert.equal(rigs.add(p,q,9),false);
  function frame(t,stride,person=p){
    const result=[];
    for(const d of [7,6,2])rigs.add(d===2?person:{id:d},q,d);
    rigs.flush((a,b,d,w,drive)=>{
      if(!drive){assert.equal(w,0);return;}
      const pose=drive(a,b,t,[stride,0,0],[-stride,0,.08],.87,0,.04);
      const {leftArm:left,rightArm:right}=pose;
      near(left.a.distanceTo(left.b),.331);
      near(right.c.distanceTo(right.b),.301);
      near(pose.chest.length(),1);
      result.push([w,left.c.x,right.c.x,...pose.head.toArray()]);
    });
    assert.equal(rigs.count,2);
    near(result[1][0],.5);
    return result[0];
  }
  const start=frame(8,.24);
  assert.ok(start[2]>start[1]+.2);
  const moving=frame(8.04,-.24);
  assert.notDeepEqual(start,moving);
  assert.deepEqual(moving,frame(8.04,-.24));
  assert.deepEqual(start,frame(8,.24));
  rigs.flush(()=>assert.fail());
  assert.equal(rigs.count,0);
  assert.deepEqual(start,frame(8,.24,{id:1}));
});

test('knee points ahead and maintains both segment lengths across alternating legs',()=>{
  const solve=legSolver();
  for(const s of [1,-1,1]){
    const hip=new T.Vector3(0,.095*s,.88),target=new T.Vector3(.12*s,.086*s,.075);
    const knee=solve(hip,target,s,new T.Vector3());
    near(knee.distanceTo(hip),.451);
    near(knee.distanceTo(target),.414);
    assert.ok(knee.x>.07);
  }
});

test('rendered shoes stay flat on their own treads while climbing or descending',()=>{
  for(const sign of [1,-1]){
    const path=[0,0,0,0,280,0,170*sign,0,560,0,340*sign,0,840,0,510*sign,0];
    const person={id:1,style:0,scale:.93,path};
    const group=new T.Group(),camera=new T.PerspectiveCamera(65,1,.05,100);
    camera.position.set(3,1,1.3);
    camera.lookAt(.4,0,1);
    const actors=boatCompany({}, {group,rigs:[]});
    for(const u of [.1,.25,.4,.65,.9]){
      const q={x:.28*(1+u),y:0,z:.17*sign*(1+u),d:'B',yaw:0,walk:.72,vx:.72,vy:0,
        onStair:true,segment:1,u,metres:1+u,status:'walking'};
      const company={people:[person],sample:()=>q};
      actors.update({collision:true,pose:{time:1+u*.25},company},camera,group,'walk',2,'B');
      assert.equal(actors.animated,1);
      const feet=stairFeet(person,q);
      const shoes=actors.group.children.find(o=>o.name.endsWith('shoe0'));
      assert.equal(shoes.count,2);
      for(const [i,foot] of [feet.right,feet.left].entries()){
        const m=new T.Matrix4();
        shoes.getMatrixAt(i,m);
        near(m.elements[14],q.z+foot[2]*person.scale);
        near(m.elements[12],q.x+foot[0]*person.scale);
        near(m.elements[2],0);near(m.elements[6],0);
      }
      actors.group.traverse(o=>{
        if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.subarray(0,o.count*16).every(Number.isFinite));
      });
    }
  }
});

test('a planted sole keeps its world heading through a winding flight',()=>{
  const p={path:[0,0,0,0,250,0,170,0,450,120,340,0,570,310,510,0],scale:1,id:1};
  const expected=Math.atan2(120,450);
  for(const yaw of [-.1,.2,.5]){
    const feet=stairFeet(p,{x:.25,y:0,z:.17,segment:1,u:0,yaw});
    near(yaw+feet.rightYaw,expected);
  }
});
