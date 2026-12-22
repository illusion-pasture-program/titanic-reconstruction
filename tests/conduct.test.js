import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import clips from '../src/walk/gestures.json' with {type:'json'};
import {traits,reaction,wrist,railIndex,neighbourhood,workingFire} from '../src/walk/conduct.js';
import {garment} from '../src/walk/figures.js';
import {longDress} from '../src/walk/drapery.js';
import {boatCompany} from '../src/walk/people.js';
import {walkingCycle} from '../src/walk/crowdMotion.js';
import {levelFoot} from '../src/walk/footsteps.js';
import {gestureBlend,easeContact,easeWrist} from '../src/walk/gestureBlend.js';
import {socialTakes} from '../src/walk/social.js';

const p={id:22,ticket:11,age:25,role:'1st',scale:1,style:4,board:Infinity,belt:Infinity};
const q={d:'A',x:0,y:0,z:0,walk:0,metres:0,yaw:0};
const ticks=Array.from({length:320},(_,i)=>1200+i/10);
const profile=traits(p);

test('motion takes have bounded, continuous, mirrorable wrist trajectories',()=>{
  assert.equal(Object.keys(clips).length,8);
  for(const [clip,frames] of Object.entries(clips)){
    assert.ok(frames.length>=24);
    for(const [i,row] of frames.entries()){
      assert.equal(row.length,6);
      for(const k of [0,3]){
        const xyz=row.slice(k,k+3);
        assert.ok(Math.hypot(...xyz)<665,clip+' reach '+i);
        if(i)assert.ok(Math.hypot(...xyz.map((v,j)=>v-frames[i-1][k+j]))<140,clip+' jump '+i);
      }
      const amount=i/(frames.length-1);
      const a=wrist({clip,amount,side:1},1,new T.Vector3());
      const b=wrist({clip,amount,side:-1},-1,new T.Vector3());
      assert.ok(a.distanceTo(b.setY(-b.y))<1e-6);
    }
  }
});

test('a hand finds a reachable rail in ship space, leaving gaps and other decks alone',()=>{
  const grip=railIndex([[[0,.33,.98],[2,.33,1.02]],[[0,-.3,3.9],[6,-.3,4.1]]]);
  const left=grip(q,1,.9,.08);
  assert.equal(left.side,1);
  assert.ok(left.weight>.85);
  assert.equal(grip({...q,x:3},1,.9,.08),undefined);
  assert.equal(grip({...q,x:1,yaw:Math.PI},1,.9,.08).side,-1);
  assert.equal(grip({...q,z:1},1,.9,.08),undefined);
});

test('the same hand follows a flight even when the closer rail changes with sway',()=>{
  const path=Array.from({length:11},(_,i)=>[i*240,0,180*i,0]).flat();
  const person={...p,traits:profile,path};
  const grip=railIndex([-1,1].map(side=>
    Array.from({length:11},(_,i)=>[i*.24,.406*side,.91+.18*i])));
  function contact(u){
    const step=2+u*6;
    const pose={...q,x:.24*step,y:.04*Math.sin(step*4),z:.18*step,
      onStair:true,segment:Math.floor(step),u:step%1};
    return grip(pose,1,.855,.12,person);
  }
  const poses=Array.from({length:61},(_,i)=>contact(i/60));
  assert.ok(poses.every(h=>h&&h.side===profile.side&&h.weight>.4));
  assert.ok(poses.every(h=>Math.abs(h.x-poses[0].x)<.001&&Math.abs(h.z-poses[0].z)<.001));
  assert.deepEqual(contact(.5),poses[30]);
});

test('ordinary wading keeps the elbows close until a loss of balance',()=>{
  const act=ticks.map(t=>reaction(p,{...q,walk:1},t,{},.46))
    .find(a=>a.stumble===0);
  assert.equal(act.clip,'balance');
  for(const side of [-1,1]){
    const hand=wrist(act,side,new T.Vector3(.04,.24*side,-.1));
    assert.ok(Math.abs(hand.y)<.29&&hand.z<0);
  }
});

test('ticket companions in sight have priority, even off camera, without reaching through a wall',()=>{
  for(const separate of [false,true]){
    const group=neighbourhood({houses:{A:{walls:separate?[{p:[-1,.42],q:[1,.42]}]:[]}}});
    const elder={...p,id:23,age:67,traits:traits({id:23,age:67})};
    group.add(p,q,1,true);
    group.add({...p,id:24,ticket:44},{...q,x:.55},2,true);
    group.add(elder,{...q,x:.08,y:.62},2,false);
    group.add({...elder,id:25},{...q,d:'B',x:.14},2,true);
    const peer=group.peer(p,q);
    assert.equal(peer.p.id,separate?24:23);
    const act=reaction(p,q,1200,{},0,peer);
    assert.equal(act.clip==='help',!separate);
    if(!separate)assert.equal(act.reach.side,1);
    group.clear();
    assert.equal(group.peer(p,q),undefined);
  }
});

test('responses replay on seek, flex on a list and keep a carrier in contact',()=>{
  const walking={...q,walk:1};
  const sample=t=>reaction(p,walking,t,{sx:.11,sy:-.14},.52);
  const frames=ticks.map(sample);
  assert.deepEqual(ticks.toReversed().map(sample).reverse(),frames);
  assert.ok(frames.every(a=>a.roll<0&&a.wet===1&&a.clip==='balance'));
  assert.ok(frames.some(a=>a.stumble>.4)&&frames.some(a=>a.stumble===0));
  assert.equal(reaction({...p,carried:2},walking,1200,{sy:.18},.4).clip,'hold');
  assert.equal(reaction({...p,belt:1198},q,1200,{},0).clip,'belt');
  assert.ok(reaction({...p,board:1202},q,1200,{},0).drop>0);
  assert.notDeepEqual(profile,traits({...p,id:15}));
});

test('crew select live firing fronts and indicate a viable next waypoint',()=>{
  const hot={x:-1,y:.12,s:1,hot:.7,open:1};
  const fire=workingFire(q,[{...hot,s:-1},{...hot,x:-.4,hot:0},hot]);
  assert.equal(fire,hot);
  const worker={...p,role:'engineering',depart:1600};
  const work=f=>ticks.some(t=>reaction(worker,{...q,d:'tankTop'},t,{},0,null,f).clip==='haul');
  assert.ok(work(fire)&&!work());
  const peer={p:{...p,passenger:true,path:[0,0,0,0,1200,650,0,0],at:[1,2]},
    q:{...q,waypoint:0},distance:1.5,dx:1.5,dy:0};
  const direct=()=>ticks.some(t=>{
    const a=reaction({...p,role:'victualling'},q,t,{},0,peer);
    return a.clip==='point'&&a.amount>.85&&a.side===1;
  });
  assert.ok(direct());
  peer.p.at=[1];
  assert.ok(!direct());
});

test('baked strides agree with supporting shoe positions on both feet',()=>{
  const texture=walkingCycle();
  const {width,data}=texture.image;
  for(let i=0;i<width;i++)for(const j of [0,1]){
    const k=4*((10+j)*width+i);
    const [x,,z]=levelFoot(1.08*i/width,1,j?-1:1,1);
    assert.ok(Math.abs(data[k+2]-x)<1e-6&&Math.abs(data[k+3]-z)<1e-6);
  }
  texture.dispose();
});

test('tiers draw each person once, and steps fire only on real-time contact',()=>{
  const root=new T.Group(),camera=new T.PerspectiveCamera(65,1,.05,180);
  camera.position.set(0,0,1.6);camera.lookAt(10,0,1.6);
  const actors=boatCompany({}, {group:root,rigs:[]});
  const people=[3,15,52,95].map((x,id)=>({...p,id:id+1,x}));
  function sample(person,t){
    return {...q,x:person.x,walk:1,metres:t,vy:0,vx:1};
  }
  const company={people,sample};
  const draw=time=>actors.update({collision:true,pose:{time},company},camera,root,'walk',2,'A');
  draw(.26);
  assert.equal(actors.footfalls.length,0);
  draw(.28);
  assert.equal(actors.footfalls.length,1);
  assert.ok(actors.footfalls[0].y<0&&actors.footfalls[0].x>3);
  for(const name of ['head4','middle4','distant4','impostor0']){
    const m=actors.group.children.find(o=>o.name.endsWith(name));
    assert.equal(m.count,1);
    for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  }
  draw(.28);draw(.26);draw(.98);
  assert.equal(actors.footfalls.length,0);
});

test('waiting passengers stand tall with relaxed hands on the listed promenade',()=>{
  const root=new T.Group(),camera=new T.PerspectiveCamera(65,1,.05,180);
  camera.position.set(3,0,1.6);camera.lookAt(0,0,1);
  const actors=boatCompany({}, {group:root,rigs:[]});
  const matrix=new T.Matrix4();
  const origin=(key,i)=>{
    const m=actors.group.children.find(o=>o.name.endsWith(key));
    m.getMatrixAt(i,matrix);
    return new T.Vector3().setFromMatrixPosition(matrix);
  };
  let worst=0;
  // Include every wardrobe and all three former id-based arm poses.
  for(let id=1;id<=96;id++){
    const person={...p,id,style:id%8,belt:1000,scale:.82+.21*(id%5)/4};
    const company={people:[person],sample:()=>({...q,yaw:id*2.4})};
    const pose={time:7203,sx:.0704,sy:.0243};
    const act=reaction(person,company.sample(),pose.time,pose,0);
    actors.update({collision:true,pose,company},camera,root,'walk',2,'A');
    for(let i=0;i<2;i++){
      let hip,bend;
      if(longDress(person.style)){
        // The dress replaces the two hidden meshes. Recover the knee
        // angle from the same two bone lengths and measured end points.
        origin('skirt'+person.style,0);
        hip=new T.Vector3(0,i?.095:-.095,.94).applyMatrix4(matrix);
        const ankle=origin('boot0',i);
        ankle.z+=.075*person.scale;
        const span=hip.distanceTo(ankle)/person.scale;
        bend=Math.acos(T.MathUtils.clamp((span*span-.451**2-.414**2)/(2*.451*.414),-1,1))*180/Math.PI;
      }else{
        hip=origin('trouser0',i);
        const knee=origin('calf0',i),ankle=origin('shoe0',i);
        ankle.z+=.075*person.scale;
        bend=knee.clone().sub(hip).angleTo(ankle.sub(knee))*180/Math.PI;
      }
      worst=Math.max(worst,bend);
      assert.ok(hip.z/person.scale>.93);
      if(!act.amount){
        const elbow=origin('cuff'+person.style,i);
        const wrist=new T.Vector3(0,0,.301).applyMatrix4(matrix);
        assert.ok(wrist.z<elbow.z-.24*person.scale&&wrist.z<hip.z);
      }
    }
  }
  assert.ok(worst<11,'maximum standing knee bend '+worst);
});

test('wading alongside either wall tucks the forearm clear of the panelling',()=>{
  const camera=new T.PerspectiveCamera(65,1,.05,180);
  camera.position.set(3,0,1.6);camera.lookAt(0,0,1);
  for(const side of [-1,1]){
    const nav={blocked:(x,y,z,foot,r)=>side*y+r>.28};
    const root=new T.Group(),actors=boatCompany({}, {group:root,rigs:[]},nav);
    const company={people:[{...p}],sample:()=>({...q,walk:1,vx:1,vy:0})};
    const pose={time:1320,sy:.02};
    actors.update({collision:true,pose,company,water:()=>.42},camera,root,'walk',2,'A');
    const m=new T.Matrix4();
    const cuff=actors.group.children.find(o=>o.name.endsWith('cuff4'));
    cuff.getMatrixAt(side>0?1:0,m);
    for(const z of [0,.15,.30]){
      const point=new T.Vector3(0,0,z).applyMatrix4(m);
      assert.ok(side*point.y<.22);
    }
  }
});

test('lifebelts share shallow pockets and open sides in the crowd, at the oars and on the thwarts',()=>{
  for(const key of ['belt','body','rower','middleBelt','distantBelt','far'])for(let style=0;style<8;style++){
    const g=garment(key,style);
    const {position:p,color}=g.attributes;
    const seat=['far','body','rower'].includes(key);
    const offset=key==='far'?.033:key.endsWith('Belt')?.887:0;
    const front=[],back=[];
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i)-offset;
      // Seated hands can rest against the upper pocket. Exclude skin.
      if(g.attributes.detail.getX(i)===1||z<.39||z>.4491||color.getX(i)<.54)continue;
      const x=p.getX(i)-(key==='far'?.04:0);
      assert.ok(Math.abs(x)>.10,key+' open under the arm');
      (x>0?front:back).push(Math.abs(x));
    }
    for(const xs of [front,back]){
      const span=Math.max(...xs)-Math.min(...xs);
      assert.ok(span>.038&&span<.053,key+' cork pocket depth '+span);
    }
    if(['body','rower','belt'].includes(key)){
      const rows=new Set();
      for(let i=0;i<p.count;i++){
        if(color.getX(i)>.55&&p.getX(i)>.153&&p.getX(i)<.17&&p.getZ(i)<.45)
          rows.add(Math.round(p.getZ(i)*1000));
      }
      assert.ok(rows.has(435)&&rows.has(seat?324:304)&&rows.has(seat?136:46));
    }
    g.dispose();
  }
});

test('idle clearance holds between checks, and refreshes on movement and rewind',()=>{
  const root=new T.Group(),camera=new T.PerspectiveCamera(65,1,.05,180);
  camera.position.set(3,0,1.6);camera.lookAt(0,0,1);
  let checks=0,x=0;
  const actors=boatCompany({}, {group:root,rigs:[]},{blocked:()=>{checks++;return null;}});
  const person={...p},company={people:[person],sample:()=>({...q,x})};
  const draw=t=>actors.update({collision:true,pose:{time:t},company},camera,root,'walk',2,'A');
  draw(12);
  const first=checks;
  assert.ok(first>0);
  draw(12);
  assert.equal(checks,first);
  x=.025;
  draw(12);
  assert.equal(checks,2*first);
  draw(11);
  assert.equal(checks,3*first);
});

test('pairs take turns, walk and yield without taking priority over the ship',()=>{
  const one={...p,id:42},two={...p,id:57};
  const a={...q},b={...q,x:1.2,yaw:Math.PI};
  const pair=(p,q)=>({p,q,kin:true,mutual:true,distance:1.2,dx:q.x?1.2:-1.2,dy:0});
  const sample=t=>[reaction(one,a,t,{},0,pair(two,b)),reaction(two,b,t,{},0,pair(one,a))];
  const seen=new Set();
  for(let i=0;i<1600;i++){
    const time=i/10,[l,r]=sample(time);
    // Solo business during a quiet interval can coincide.
    if(l.mouth===l.strain*.3&&r.mouth===r.strain*.3)continue;
    assert.ok(l.amount*r.amount===0);
    assert.ok(l.mouth===l.strain*.3||r.mouth===r.strain*.3);
    for(const act of [l,r]){
      if(act.amount>.5)seen.add(act.clip);
      for(const s of [-1,1]){
        const hand=wrist(act,s,new T.Vector3(.045,.235*s,-.115));
        assert.ok(hand.distanceTo(new T.Vector3(0,.198*s,.49))<.64);
      }
    }
  }
  assert.equal(seen.size,20);
  const prior=sample(12);
  sample(75);
  assert.deepEqual(sample(12),prior);
  const approaching={...pair(two,{...b,walk:1}),dx:.6,dy:.48,distance:.77};
  const moving={...a,walk:1};
  assert.equal(reaction(one,moving,10,{},0,approaching).clip,'yield');
  assert.equal(reaction(one,moving,10,{},.41,approaching).clip,'balance');
  assert.notEqual(reaction(one,{...moving,onStair:true},10,{},0,approaching).clip,'yield');
  assert.equal(reaction({...one,carried:2},moving,10,{},0,approaching).clip,'hold');
  const along={...approaching,dx:.18,dy:1.18,distance:1.19,q:{...b,walk:1,yaw:0}};
  assert.ok(ticks.some(t=>reaction(one,moving,t,{},0,along).amount>.4));
  const idle=new Set(Array.from({length:880},(_,i)=>reaction(one,a,i/4,{},0).clip));
  for(const name of ['clasp','cuff','collar','warmHands','lapels','glove','brim','foldArms'])assert.ok(idle.has(name));
  const child={...one,age:8};
  assert.ok(Array.from({length:120},(_,t)=>reaction(child,a,t,{},0).clip).includes('fidget'));
  const pass={...approaching,dy:1.18,distance:1.32};
  const left=reaction(one,moving,10,{},0,pass);
  const right=reaction(two,pass.q,10,{},0,{...pass,dx:-pass.dx,dy:-pass.dy,p:one,q:moving});
  assert.deepEqual(new Set([left.clip,right.clip]),new Set(['passingSalute','passingNod']));
});

test('social gestures mirror across the shoulders and blend back into the existing swing',()=>{
  const rest=new T.Vector3(.067,.232,-.114);
  for(const [clip,take] of Object.entries(socialTakes)){
    assert.ok(take.length>=3);
    let previous;
    for(let i=0;i<=120;i++){
      const act={clip,phase:i/120,side:1,amount:1};
      const a=wrist(act,1,rest.clone());
      const b=wrist({...act,side:-1},-1,rest.clone().setY(-rest.y));
      assert.ok(a.distanceTo(b.setY(-b.y))<1e-6,clip);
      if(previous)assert.ok(a.distanceTo(previous)<.024,clip);
      previous=a;
      for(const side of [-1,1]){
        const start=rest.clone().setY(side*rest.y);
        const end=wrist(act,side,start.clone());
        assert.ok(end.distanceTo(new T.Vector3(0,side*.198,.49))<.64,clip);
        assert.deepEqual(wrist({...act,amount:0},side,start.clone()),start);
      }
    }
  }
});

test('interruptions ease from the displayed pose, independent of frame rate, pause and seek',()=>{
  const begin=gestureBlend();
  function pose(p,t,value){
    const act={yaw:value,pitch:value,turn:value,lean:value,roll:value,amount:value,mouth:value};
    const state=begin(p,t,act);
    const hand=easeWrist(state,1,new T.Vector3(t+value,.2,.3),t,.2,.3);
    assert.ok(Math.abs(hand.x-t-act.yaw)<1e-10);
    return act.yaw;
  }
  for(const hz of [20,30,60,120]){
    const owner={};
    assert.equal(pose(owner,0,0),0);
    let x=0;
    for(let i=1;i<=hz/2;i++){
      const next=pose(owner,i/hz,1);
      assert.ok(next>x&&next<=1);
      assert.ok(Math.abs(next-(1-(1+18*i/hz)*Math.exp(-18*i/hz)))<1e-10);
      x=next;
    }
    assert.ok(x>.998);
    assert.equal(pose(owner,.5,-1),x);
    assert.ok(pose(owner,.5+1/hz,-1)>.5);
    assert.equal(pose(owner,.12,-1),-1);
    assert.equal(pose(owner,18,.31),.31);
  }
  const owner={};
  pose(owner,0,0);
  pose(owner,.08,1);
  const mid=pose(owner,.1,1);
  assert.ok(Math.abs(pose(owner,.101,-1)-mid)<.01);
});

test('supports ease on and off independently and track the live rail when planted',()=>{
  const begin=gestureBlend(),owner={};
  const at=(time,side,x)=>{
    const state=begin(owner,time,{yaw:0,pitch:0,turn:0,lean:0,roll:0,amount:0,mouth:0});
    return [-1,1].map(s=>{
      const hand=new T.Vector3();
      easeContact(state,s,hand,{x,y:s*.3,z:.5},side===s?1:0);
      return hand.x;
    });
  };
  assert.deepEqual(at(0,0,0),[0,0]);
  assert.deepEqual(at(.01,1,.4),[0,0]);
  assert.ok(Math.abs(at(.13,1,.4)[1]-.2)<1e-6);
  assert.deepEqual(at(.26,1,.4),[0,.4]);
  assert.deepEqual(at(.27,1,.46),[0,.46]);
  assert.deepEqual(at(.28,-1,.3),[0,.46]);
  const [a,b]=at(.4,-1,.3);
  assert.ok(a>0&&a<.3&&b>0&&b<.46);
  assert.deepEqual(at(.55,-1,.3),[.3,0]);
  assert.deepEqual(at(.56,-1,.52),[.3,0]);
  assert.ok(Math.abs(at(.68,-1,.52)[0]-.41)<1e-6);
  assert.deepEqual(at(.81,-1,.52),[.52,0]);
  assert.deepEqual(at(.1,0,0),[0,0]);
});
