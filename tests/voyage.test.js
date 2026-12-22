import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIP} from '../src/ship/shipDef.js';
import {bergAt,extinction,bellTimes,warning,wings,turbine,sailing,rudder} from '../src/ship/manoeuvre.js';
import {iceberg} from '../src/walk/iceberg.js';
import {iceShower,pieceAt} from '../src/walk/iceFall.js';
import {reaction,wrist} from '../src/walk/conduct.js';
import {hashHydraulicInput,packFloodRun,unpackFloodRun} from '../src/walk/floodCache.js';
import {shipClock} from '../src/walk/voyage.js';
import {approachHeading,departure,firstIce,morning,openingView} from '../src/walk/voyageTime.js';
import {dialMinutes} from '../src/ship/sinkingTimeline.js';
import {morningSun} from '../src/walk/nightSky.js';

test('walk clocks agree at half past nine with the sun up on the aft port quarter',()=>{
  assert.equal(shipClock(morning),'09:30:00');
  assert.equal(dialMinutes(morning),570);
  const [forward,up,starboard]=morningSun;
  assert.ok(forward<0&&starboard<0&&up>.6&&up<.8);
  assert.ok(Math.abs(Math.hypot(...morningSun)-1)<1e-8);
});

test('the player has 90 seconds at normal speed before the iceberg enters the fade',()=>{
  const distance=t=>Math.hypot(bergAt(t).x,bergAt(t).z,SHIP.draft);
  assert.equal(firstIce-departure,90);
  assert.ok(distance(departure+89.99)>extinction);
  assert.ok(distance(departure+90.01)<extinction);
  assert.equal(shipClock(departure),'23:37:36');
  assert.equal(shipClock(0),'23:40:00');
  assert.equal(shipClock(1200),'00:00:00');
  assert.equal(shipClock(9480),'02:18:00');
  assert.equal(approachHeading(departure),266);
  assert.equal(approachHeading(0),243.5);
  assert.equal(approachHeading(9480),approachHeading(0));
});

test('a long exploration animates people without triggering evacuation cues',()=>{
  const person={id:13,style:0,scale:1,passenger:true,belt:900,board:5100,depart:850};
  const q={d:'boat',yaw:0,walk:0};
  const idle=t=>reaction(person,q,departure,{},0,null,null,t);
  assert.notEqual(idle(0).roll,idle(1).roll);
  for(const t of [901,3904,5098,9600]){
    const act=idle(t);
    assert.equal(act.strain,0);
    assert.notEqual(act.clip,'belt');
    assert.equal(act.drop,0);
  }
});

test('prepared runs tolerate floating point noise but reject changed openings or isolation times',()=>{
  const hash=(width,t=Infinity)=>hashHydraulicInput([{links:[{width}]}],t);
  const input=.1+.2;
  const data=packFloodRun({samples:new Float64Array([input])},hash(input)).buffer;
  assert.equal(unpackFloodRun(data,hash(.3)).samples[0],input);
  assert.equal(unpackFloodRun(data,hash(.300001)),null);
  assert.equal(unpackFloodRun(data,hash(.3,1200)),null);
});

test('the warning precedes the turn and only the wing engines reverse and resume',()=>{
  assert.equal(bellTimes.length,3);
  assert.ok(bellTimes[2]<-37);
  assert.equal(rudder(warning),0);
  assert.equal(rudder(0),35);
  assert.equal(rudder(25),-35);
  assert.ok(wings(0).rpm>0&&wings(30).rpm<0&&wings(190).rpm>0);
  assert.equal(turbine(30).rpm,0);
  assert.equal(turbine(190).rpm,0);
  assert.equal(wings(300).rpm,0);
  assert.ok(sailing(150).way<sailing(277).way);
  assert.ok(sailing(300).way>1&&sailing(1200).way<.2);
  assert.ok(bergAt(150).x< -455&&bergAt(600).x< -extinction);
});

test('the lookout calls while the second lookout points and watch gestures stay finite',()=>{
  const person={role:'deck',room:'lookout',depart:900,scale:1};
  const q={status:'crew',yaw:0,d:'lookout',walk:0};
  for(const [id,clip] of [[1332,'call'],[1348,'point']]){
    const act=reaction({...person,id},q,warning+2,{},0);
    assert.equal(act.clip,clip);
    assert.ok(act.amount>.8);
  }
  for(let t=departure;t<10;t+=.1){
    const act=reaction({...person,room:'',id:1344},{...q,d:'boat'},t,{},0);
    const hand=wrist(act,1,{x:0,y:.2,z:0});
    assert.ok(Number.isFinite(hand.x+hand.y+hand.z));
  }
});

test('the camera holds the bow while the ice swings to starboard',()=>{
  const angle=t=>Math.atan2(bergAt(t).z,bergAt(t).x-200);
  assert.ok(Math.abs(angle(warning))<.06&&angle(0)>.5);
  for(let t=firstIce;t<0;t+=.1){
    const {eye,target}=openingView(t,16/9);
    const {x,z}=bergAt(t);
    const bearing=Math.atan2(-z-eye[1],x-eye[0]);
    const aim=Math.atan2(target[1]-eye[1],target[0]-eye[0]);
    assert.ok(Math.abs(aim-bearing)<.32,'ice bearing at '+t);
  }
});

test('ice originates on the moving lip and settles on valid starboard C deck even after a seek',()=>{
  const geometry=iceberg().geometry;
  const nav={at:(x,y,d)=>({x,y,d,z:21}),reason:p=>p.x<211||p.d!=='C'};
  const pieces=iceShower(nav,geometry);
  assert.ok(pieces.length>100);
  for(const p of pieces){
    const start=pieceAt(p,p.t),b=bergAt(p.t);
    assert.ok(start.z>SHIP.draft+13&&start.x>p.x&&start.y<0);
    assert.ok(Math.abs(start.x-b.x+11)<6);
    const rest=pieceAt(p,150);
    assert.ok(rest.x>=211&&rest.y<0&&rest.z>21&&rest.z<21.2);
    assert.equal(pieceAt(p,0),null);
    assert.deepEqual(pieceAt(p,5),rest);
  }
});

test('camera moves continuously, including on narrow screens',()=>{
  for(const aspect of [.65,1.33,1.78,2.35]){
    let last=openingView(departure,aspect);
    for(let t=departure;t<9481;t+=t<150?.05:1){
      const next=openingView(t,aspect);
      for(const k of ['eye','target']){
        assert.ok(Math.hypot(...next[k].map((v,i)=>v-last[k][i]))<1.1,'jump in '+k+' at '+t);
      }
      last=next;
    }
  }
});
