import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {benchPose} from '../src/walk/crowdPoses.js';
import {cards,readBook,tea,serve} from '../src/walk/morningActions.js';
import {morningProps} from '../src/walk/morningProps.js';
import {courtesy} from '../src/walk/courtesy.js';
import {seatCue,contactAudio,sampleCue} from '../src/walk/companySound.js';
import {accompany} from '../src/walk/outings.js';
import {gestureBlend} from '../src/walk/gestureBlend.js';
import {morningTour,morningViews} from '../src/walk/morningViews.js';

const person=(child,id)=>({id,ticket:34,scale:child?.74:1,traits:{child,nerve:.4}});
const reaction=()=>({yaw:0,pitch:0,turn:0,lean:0,amount:1,mouth:0});

test('companions solve the same contact after turning, release to yield, and keep to their own party',()=>{
  const adult=person(false,1),kid=person(true,2);
  const a={x:4,y:5,z:7,d:'A',companion:kid,walk:1};
  const b={...a,x:4.07,y:5.76,companion:adult};
  function solve(p,q,other,r){
    const act=reaction();
    accompany(p,q,{mutual:true,p:other,q:r},3,1,act);
    return act.link;
  }
  function target(q,p,l){
    const u=(l.x+.103*l.fx)*p.scale,v=(l.y+.103*l.fy)*p.scale;
    return new T.Vector3(q.x+u*Math.cos(q.yaw)-v*Math.sin(q.yaw),
      q.y+u*Math.sin(q.yaw)+v*Math.cos(q.yaw),q.z+(l.z+.103*l.fz)*p.scale);
  }
  for(const dir of [0,Math.PI]){
    a.yaw=b.yaw=dir;
    const l=solve(adult,a,kid,b),r=solve(kid,b,adult,a);
    assert.ok(l.weight>.9&&l.weight===r.weight);
    assert.ok(l.z<1.06&&l.fz<0&&r.fz>0);
    assert.ok(l.grasp.close>r.grasp.close);
    assert.equal(l.side,-r.side);
    assert.equal(l.side,dir?-1:1);
    assert.ok(target(a,adult,l).distanceTo(target(b,kid,r))<1e-6);
  }
  // The shorter child from the Sunday walk trails by 31 cm. Keep
  // contact even at the furthest point of the adult's swing.
  adult.scale=1.022;kid.scale=.662;
  a.yaw=b.yaw=0;b.x=a.x-.31;b.y=a.y+.625;
  for(let i=0;i<64;i++){
    const act=reaction();
    accompany(adult,a,{mutual:true,p:kid,q:b},i/24,1,act);
    assert.equal(act.link.weight,1);
  }
  b.yielding={weight:1};
  assert.equal(solve(adult,a,kid,b),undefined);
  b.yielding=null;
  kid.ticket=35;
  assert.equal(solve(kid,b,adult,a),undefined);
});

test('adult ticket companions offer an arm and disengage smoothly during a pass',()=>{
  const p=person(false,1),other=person(false,2);
  const a={x:1,y:0,z:0,d:'A',yaw:0,walk:1,metres:0,companion:other,escort:p};
  const b={...a,x:1.15,y:.84,companion:p};
  const blend=gestureBlend();
  const offer=t=>{
    const act=reaction();
    accompany(p,a,{p:other,q:b,mutual:true},t,1,act);
    return blend(p,t,act).left.link;
  };
  const act=reaction();
  accompany(other,b,{p,q:a,mutual:true},0,1,act);
  assert.ok(act.link.rest&&act.link.side===-1);
  assert.ok(offer(0).offer);
  b.yielding={weight:1};
  let last=1;
  for(let i=1;i<42;i++){
    const w=offer(i/60)?.weight??0;
    assert.ok(w<=last&&last-w<.12);
    last=w;
  }
  assert.equal(last,0);
  b.yielding=null;
  assert.ok(offer(10).weight>.99);
  b.yaw=Math.PI;
  assert.equal(offer(1),null);
});

test('a child waves with the free hand only after eye contact, without greeting through a wall or after a seek',()=>{
  const p=person(true,4),eye={x:0,y:0,z:1.64};
  const q={x:3,y:0,z:0,yaw:Math.PI,d:'A',walk:1,activity:'promenade'};
  const list=[{p,q,distance:3,visible:true}];
  let wall=true;
  const visit=courtesy({blocked:()=>wall});
  const frame=(t,heading=0)=>{
    visit.notice(list,eye,heading,'A',t);
    const act={...reaction(),link:{side:-1}};
    visit.respond(p,q,eye,t,act);
    return act;
  };
  for(let i=0;i<20;i++)assert.equal(frame(i*.1).greeting,undefined);
  wall=false;
  for(let i=20;i<40;i++)assert.equal(frame(i*.1,Math.PI).greeting,undefined);
  assert.equal(frame(4).greeting,undefined);
  let act;
  for(let i=41;i<55;i++)act=frame(i*.1);
  assert.equal(act.greeting.side,1);
  assert.ok(act.smile>.9&&act.greeting.weight>.9);
  for(let i=55;i<200;i++)act=frame(i*.1);
  assert.equal(act.greeting,undefined);
  assert.equal(frame(.3).greeting,undefined);
});

test('the live hands ease into and out of a sip, page turn, card play and tray stride',()=>{
  const game={i:0,start:0,players:[0,1,0,-1]};
  for(const run of [(p,t)=>tea(p,t,1),(p,t)=>readBook(p,t,1),
    (p,t)=>cards(p,game,t,1),(p,t)=>serve(p.arms,t,1)]){
    let previous;
    for(let n=0;n<=1500;n++){
      const pose=benchPose('m_1st_overcoat');
      run(pose,n/60);
      const hand=pose.arms.right.hand;
      if(previous)assert.ok(hand.distanceTo(previous)<.027,'wrist jump at '+n/60);
      previous=hand;
    }
  }
});

test('morning props use shared instancing, reduce distant detail and clear completely between views',()=>{
  const group=new T.Group(),props=morningProps(group),m=new T.Matrix4();
  const kinds=['book','cup','tray','card','fan'];
  props.start();
  for(const k of kinds)for(const d of [1,13])for(let i=0;i<5;i++)props.put(k,m,m,d);
  props.finish();
  assert.equal(group.children.length,2*kinds.length);
  for(const mesh of group.children){
    assert.ok(mesh.visible&&mesh.isInstancedMesh);
    assert.equal(mesh.count,5);
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    if(mesh.name.endsWith('distant'))continue;
    const far=group.getObjectByName(mesh.name+' · distant');
    assert.ok(far.geometry.attributes.position.count<mesh.geometry.attributes.position.count*.4);
  }
  props.start();props.finish();
  assert.ok(group.children.every(m=>!m.visible&&m.count===0));
});

test('paper and card contacts survive frame boundaries but stay quiet during seeks',()=>{
  const slot={prop:'book',person:{id:0,traits:{cadence:1,beat:0}}};
  assert.equal(seatCue(slot,4.8,4.95),'paper');
  assert.equal(seatCue(slot,4.95,5),undefined);
  assert.equal(seatCue(slot,1,5),undefined);
  assert.equal(seatCue(slot,5,1),undefined);
  const player={prop:'cards',game:{i:1,start:0}};
  assert.equal(seatCue(player,10.9,11),'card');
  assert.equal(seatCue(player,4.7,4.8),undefined);
  for(const kind of ['paper','card','wood','soft','china']){
    const a=sampleCue(kind,48000);
    assert.ok(a.every(v=>Math.abs(v)<1)&&a.some(v=>Math.abs(v)>.04));
    assert.ok(a[0]===0&&a.at(-1)===0);
  }
  let sounds=0,buffers=0;
  const node=()=>({connect:b=>b,pan:{},gain:{},playbackRate:{},start(){sounds++;}});
  const ctx={currentTime:0,sampleRate:48000,createGain:node,createStereoPanner:node,
    createBufferSource:node,createBuffer(_,n){buffers++;return {getChannelData:()=>new Float32Array(n)};}};
  const play=contactAudio(ctx,{}),q={x:0,y:0,d:'A',kind:'wood',power:1,seed:37};
  play([{...q,d:'B'},{...q,x:7}],q,[1,0,0]);
  assert.equal(sounds,0);
  play(Array(10).fill(q),q,[1,0,0]);
  assert.equal(sounds,4);
  ctx.currentTime=.25;play([q],q,[1,0,0]);
  assert.equal(sounds,5);
  assert.equal(buffers,1);
});

test('bookmarks visit the live clock in order and release control at the end or on interruption',t=>{
  const element=()=>({style:{},replaceChildren(){},append(){},classList:{add(){},remove(){}}});
  const before=globalThis.document;
  t.after(()=>{if(before)globalThis.document=before;else delete globalThis.document;});
  globalThis.document={createElement:element,createTextNode:()=>({})};
  let now=0,camera,visited=[];
  const tour=morningTour({morningAt(shot){visited.push(shot.id);now=shot.start;return true;},
    morningTime:()=>now,lookAround(...args){camera=args;}},element(),true);
  tour.play('tour');
  for(const shot of morningViews){
    assert.equal(visited.at(-1),shot.id);
    now+=shot.duration/2;tour.update();
    assert.deepEqual(camera,[shot.heading,shot.pitch]);
    now+=shot.duration/2+.01;tour.update();
  }
  assert.equal(tour.active,false);
  tour.play('family');assert.equal(tour.active,true);
  camera=null;tour.end();tour.update();
  assert.equal(camera,null);
});
