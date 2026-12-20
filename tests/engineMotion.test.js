import {test} from 'node:test';
import assert from 'node:assert/strict';
import {engineClock,tau,rad,movement,valveMotion,rodLength,throwsDeg,eccentricRod,strapSpan,wrap} from '../src/ship/engineMotion.js';
import {engineRoom} from '../src/ship/engineRoom.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {drive} from '../src/ship/drive.js';
import {steamCircuit,flowing} from '../src/ship/steamCircuit.js';
import {compileWalk} from '../src/walk/assembly.js';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {stations} from '../src/engines/stations.js';
import {fairPipe} from '../src/walk/plantParts.js';

const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
test('the four dead centres are not on quarter turns',()=>{
  assert.deepEqual(throwsDeg,[260,106,0,206]);
  for(const sign of [-1,1])for(const v of throwsDeg){
    const a=(v-throwsDeg[throwsDeg.indexOf(v)])*rad*sign;
    near(movement(a,1.905).drop,0);
    near(movement(a+Math.PI,1.905).drop,1.905);
  }
});
test('eight throws, two constant eccentric rods and a captured die over a full turn each way',()=>{
  for(const side of [-1,1])for(let j=0;j<=720;j++){
    const a=side*tau*j/720;
    const {head,pin,y,swing,drop}=movement(a,1.905);
    near(head-pin,Math.cos(swing)*rodLength);near(y,Math.sin(swing)*rodLength);
    near(Math.hypot(y,pin),.9525);
    assert.ok(drop>=-1e-8&&drop<=1.9050001);
    for(const gear of [-1,-.74,-.25,0,.25,.74,1]){
      const l=valveMotion(a,side,gear),[p,q]=l.ends;
      for(const e of l.ends){
        near(Math.hypot(e.v-e.y,e.h-e.z),eccentricRod);
        near(e.y-e.v,eccentricRod*Math.sin(e.swing));
      }
      near(Math.hypot(p.v-q.v,p.h-q.h),strapSpan*2);
      near(l.die,p.h+(q.h-p.h)*(-p.v)/(q.v-p.v));
      near(Math.hypot(l.mid-l.arm[0],l.z-l.arm[1]),1.291);
      near(Math.hypot(l.arm[0]+side*1.291,l.arm[1]-4.526),1.22);
      const mirror=valveMotion(-a,-side,gear);
      near(l.die,mirror.die);near(l.mid,-mirror.mid);near(l.tilt,-mirror.tilt);
      assert.ok(p.v<0&&q.v>0);
    }
  }
});
test('one turn per second at 60 rpm independent of frame rate and the other shaft',()=>{
  for(const rate of [12,24,30,60,120]){
    const c=engineClock(60),[p,q]=c.wings;
    const a=p.phase;
    c.order(-35,-1);
    for(let i=0;i<rate;i++)c.advance(1/rate);
    near(p.phase,a);near(p.turns,1);near(p.rpm,60);
    assert.ok(q.phase!==p.phase&&q.rpm<60&&q.rpm>0);
    c.advance(42);near(q.rpm,-35);near(p.rpm,60);near(c.centre.rpm,0);
    const snap=c.record(),r=engineClock();r.restore(snap);
    assert.equal(r.record(),snap);
  }
});
test('reversal passes through stop, astern has no turbine, and pause and barring hold phase',()=>{
  const c=engineClock(75),[p,q]=c.wings;
  near(c.centre.rpm,165);c.order(-65);c.advance(10);
  near(c.change,0);assert.ok(p.rpm>0&&q.rpm>0);
  c.advance(4);assert.ok(p.rpm<=0&&p.rpm>-4);
  c.advance(41);near(p.rpm,-65);near(c.centre.rpm,0);
  const a=p.phase,b=q.phase,n=c.elapsed;c.jog(5,1);c.advance(1);
  near(p.phase,wrap(a+5*rad));near(q.phase,b);near(c.elapsed,n);
  c.paused=false;c.rate=.25;c.advance(4);near(c.elapsed,n+1);
  c.rate=1;c.order(75);c.advance(70);near(c.change,1);near(c.centre.rpm,165);
  c.automatic=false;c.advance(35);near(c.centre.rpm,0);
  near(p.rpm,75);
});
const {model,nav}=await compileWalk(spec);
const tank=model.houses.tankTop,d=tank.drive,room=d.room;
test('the fixed-size mechanism and cameras recompile with K and reject a missing landing',()=>{
  const moved=drive(tank,{...tank.div,K:tank.div.K+.2});
  const old=room.banks[0].stations[3],other=moved.room.banks[0].stations[3];
  assert.ok(other.x-old.x>.16);near(other.r,old.r);near(other.stroke,old.stroke);
  near(moved.room.fwd-room.fwd,other.x-old.x);
  near(moved.room.controls[0].x-room.controls[0].x,other.x-old.x);
  const next={...tank,drive:moved};
  near(stations(next,1).room[1].at[0]-stations(tank,1).room[1].at[0],other.x-old.x);
  assert.throws(()=>engineRoom(d,{...tank.div,K:tank.div.K-.146}),LayoutConflict);
  assert.throws(()=>engineRoom({...d,engines:d.engines.map(e=>({...e,cylinders:e.cylinders.map(q=>({...q,top:q.bottom+2}))}))},tank.div),LayoutConflict);
});
test('pistons remain inside their liners and the crank webs clear the bottom',()=>{
  for(const e of room.banks)for(const q of e.stations){
    const r=q.stroke/2;
    assert.ok(q.z-r-.49>e.base+.2);
    for(let i=0;i<=360;i++){
      const {head}=movement(i*rad,q.stroke);
      const z=q.z+head+q.piston;
      assert.ok(z-.174>q.bottom&&z+.201<q.top);
      assert.ok(q.z+head+.54<q.bottom-.272);
    }
  }
});
test('both routes from the tank top through the starting platform to upper gallery are continuous',()=>{
  for(const {x,end,y,z,head,dx} of room.flights){
    const sign=Math.sign(dx),start=x-sign*.315,finish=end+sign*.387;
    const p=nav.supports(start,y,'tankTop').find(q=>Math.abs(q.z-z)<.01);
    assert.equal(nav.reason(p),'');
    const q=nav.move(p,finish-start,0,false);near(q.x,finish);near(q.z,head);
    const back=nav.move(q,start-finish,0,false);
    near(back.x,start);near(back.z,z);
  }
  for(const s of [-1,1]){
    const x=room.aft+.573;
    const p=nav.supports(x,0,'tankTop').find(q=>Math.abs(q.z-room.start)<.01);
    const q=nav.move(p,0,1.92*s,false);near(q.y,s*1.92);
    const a=room.flights.at(-1).x+.573;
    const next=nav.move(q,a-x,0,false);near(next.x,a);
    const top=nav.move(next,0,-s*1.03,false);near(top.y,s*.89);
  }
});
test('the pipe manifest visits every boiler, follows the pumps and terminates at each changeover valve',()=>{
  const c=steamCircuit(d,tank.plant);
  for(const path of c.paths){
    assert.ok(path.r>0);assert.ok(path.points.flat().every(Number.isFinite),path.label);
    const line=fairPipe(path.points,path.r);
    for(let i=1;i<line.length;i++)assert.ok(Math.hypot(...line[i].map((v,j)=>v-line[i-1][j]))>1e-6,path.label);
  }
  for(const b of tank.plant.shells){
    const branches=c.paths.filter(p=>p.label===b.id+' stop');
    assert.equal(branches.length,1);near(branches[0].points[0][0],b.x);near(branches[0].points[0][1],b.y);
    assert.equal(c.paths.filter(p=>p.label===b.id+' delivery').length,1);
  }
  for(const p of c.sides){
    assert.equal(p.feeds.length,4);assert.equal(p.hot.length,2);assert.equal(p.filters.length,2);
    const paths=c.paths.filter(t=>t.s===p.s);
    assert.deepEqual(paths.filter(t=>t.points.includes(p.change)).map(t=>t.key),['exhaust','turbine','bypass']);
    near(paths.find(t=>t.points.includes(p.change)).r,61*.0127);
  }
});

import {compressorMotion,hallRod,hallThrow,coldPlant} from '../src/ship/coldPlant.js';
import {reversingDrive,gearAngle,cylinderCycle} from '../src/ship/engineMotion.js';
import {parsons} from '../src/ship/parsonsPlant.js';
import {watchSteps,createWatch} from '../src/engines/watch.js';

test('a shaft must stop before barring, and the pinion must withdraw before taking steam again',()=>{
  const c=engineClock(60),[p,q]=c.wings;
  c.bar(1);
  for(let j=0;j<15*60;j++){
    c.advance(1/60);
    if(p.rpm>1.5)near(p.mesh,0);
    if(p.mesh>0&&p.mesh<1)near(p.rpm,0);
    if(p.mesh===1)near(Math.sin(p.pinion),Math.sin(5*p.phase));
  }
  near(q.rpm,60);near(p.rpm,1.5);near(p.mesh,1);
  c.jog(5,1);near(p.pinion,wrap(5*p.phase));c.paused=false;
  const snap=c.record();const r=engineClock();r.restore(snap);assert.equal(r.record(),snap);
  const v=p.phase;c.advance(5);near(p.phase,wrap(v+tau/8));
  c.order(-25,1);
  for(let k=0;k<20*60;k++){
    c.advance(1/60);
    if(p.rpm<0)near(p.mesh,0);
  }
  near(p.rpm,-25);near(p.mesh,0);near(q.rpm,60);
});

test('the hydraulic ram, drive arm and four reversing levers move as one',()=>{
  for(const [i,bank] of room.banks.entries()){
    const drive=reversingDrive(room.controls[i],bank);
    const {p,ram,r,length}=drive;
    for(let j=-100;j<=100;j++){
      const gear=j/100,{pin,q,theta,angle}=drive.pose(gear);
      near(Math.hypot(...p.map((u,k)=>u-q[k])),r);
      near(Math.hypot(...pin.map((u,k)=>u-q[k])),length);
      near(pin[2]+length*Math.cos(angle),q[2]);
      near(pin[1]-length*Math.sin(angle),q[1]);
      near(pin[1],ram[1]);
      assert.ok(pin[2]>ram[2]+1.23&&pin[2]<ram[2]+1.81);
      near(theta,gearAngle(bank.s,gear));
      for(const c of bank.stations)near(theta,valveMotion(c.phase,bank.s,gear).rock);
    }
  }
});

test('four duplex units fit between plates V and VIII, move with K and retain fixed connecting rods',()=>{
  const q=d.cold;
  assert.equal(q.units.length,4);assert.equal(q.pumps.length,3);
  for(let i=0;i<=720;i++){
    const {dx,dz,head}=compressorMotion(i*rad);
    near(Math.hypot(dx,dz),hallThrow);near(Math.hypot(dx-head,dz),hallRod);
  }
  const div={...tank.div,K:tank.div.K+.232};
  const f=drive(tank,div).cold;
  assert.ok(f.b>q.b&&f.split>q.split);
  near(q.units[0].evaporator[0]-q.units[1].evaporator[0],f.units[0].evaporator[0]-f.units[1].evaporator[0]);
  const c=steamCircuit(d,tank.plant);
  for(const k of ['liquid','vapour'])assert.equal(c.paths.filter(p=>p.key===k).length,4);
  assert.throws(()=>coldPlant({...tank.coldSources,ceiling:7},div,d.chill),LayoutConflict);
  assert.throws(()=>coldPlant(tank.coldSources,{...div,K:div.L+10},d.chill),LayoutConflict);
});

test('the rotor fits the split casing, moving and fixed rows stay clear at both ends',()=>{
  const {radius,length,rings}=d.reaction;
  near(radius,.3048*6);near(length,.0254*164);
  near(rings[0].x-rings.at(-1).x+rings[0].section,length);
  for(const [i,row] of rings.entries()){
    if(i)assert.ok(rings[i-1].x-row.x>row.section);
    assert.equal(row.fixed,i%2===1);
    if(row.fixed)assert.ok(row.inner>radius);
    else assert.ok(row.outer<2.517-.047*row.x-.082);
  }
  const t=d.turbine;
  assert.throws(()=>parsons(d.axes,{...t,body:{...t.body,w:length}},d.condensers,d.thrust),LayoutConflict);
  assert.throws(()=>parsons(d.axes,{...t,base:t.z-.8},d.condensers,d.thrust),LayoutConflict);
});

test('an entire practice watch completes on measured motion, with pause on admission cutoff and repeatable orders',()=>{
  for(const fps of [12,60]){
    const c=engineClock(30),bank=room.banks[0];
    const watch=createWatch(c,bank);watch.start();
    for(const [j,step] of watchSteps.entries()){
      assert.equal(watch.step,step);
      assert.ok(stations(tank,1)[step.view].some(q=>q.id===step.part));
      watch.next();assert.equal(watch.index,j);
      watch.send();
      for(let i=0;i<fps*70&&!watch.done;i++){c.advance(1/fps);watch.update();}
      assert.ok(watch.done,step.title);
      if(step.hold){
        assert.ok(c.paused);const t=cylinderCycle(bank.stations[2],c.wings[0]);assert.equal(t.top.mode,'Expansion');
        near(t.fraction,t.cutoff,.025);
      }
      assert.equal(watch.log.length,j+1);
      watch.next();
    }
    assert.equal(watch.active,false);near(c.wings[0].rpm,30);near(c.wings[1].rpm,30);
  }
});

test('a governor trip cuts steam immediately on that side only and latches until rest',()=>{
  const c=engineClock(75),[p,q]=c.wings;
  assert.ok(c.trip(1));
  c.advance(.44);
  assert.equal(c.cutIn,false);near(p.throttle,0);near(q.rpm,75);
  assert.ok(p.tripped&&p.rpm>0);
  const main=s=>flowing({key:'main',s},c);
  assert.ok(!main(1)&&main(-1));
  assert.equal(cylinderCycle(room.banks[0].stations[2],p).bottom.mode,'Coasting');
  const restored=engineClock();restored.restore(c.record());
  assert.equal(restored.record(),c.record());
  c.order(-60,1);c.advance(30);
  near(p.rpm,0);near(p.order,0);assert.ok(!p.tripped);
  c.order(-25,1);c.advance(20);
  near(p.rpm,-25);assert.ok(main(1));
  c.bar(1);c.advance(20);near(p.rpm,1.5);assert.ok(!main(1));
});
test('feed pair selection, valve branches and pump rods stay together through transfer',()=>{
  const c=engineClock(),paths=steamCircuit(d,tank.plant).paths;
  assert.equal(c.feed.filter(p=>p.running).length,2);
  for(let j=0;j<4;j++){
    const pair=c.feed[j],routes=paths.filter(p=>p.pair===j);
    assert.equal(routes.length,6);
    pair.running=false;
    const a=pair.phase;
    c.advance(.48);near(pair.phase,a);
    assert.ok(!routes.some(p=>flowing(p,c)));
    pair.running=true;c.advance(.48);assert.notEqual(pair.phase,a);
    assert.ok(routes.every(p=>flowing(p,c)));
  }
  const clone=engineClock();clone.restore(c.record());assert.equal(c.record(),clone.record());
  for(const p of c.feed)p.running=false;
  assert.ok(!paths.some(p=>p.key==='feed'&&flowing(p,c)));
  for(const s of [1,-1]){
    const header=paths.find(p=>p.s===s&&p.label.includes('Feed suction header'));
    const [hi,lo]=header.points;
    for(const path of paths.filter(p=>p.s===s&&p.label.includes('Feed pump suction'))){
      const [x,y,z]=path.points[0];
      assert.ok(x<=hi[0]&&x>=lo[0]);near(y,lo[1]);near(z,hi[2]);
    }
  }
});
test('all tour links and camera targets resolve on both sides',()=>{
  for(const s of [1,-1]){
    const sets=stations(tank,s);
    for(const [tab,group] of Object.entries(sets)){
      assert.equal(new Set(group.map(q=>q.id)).size,group.length);
      for(const q of group){
        assert.ok([...q.eye,...q.at].every(Number.isFinite),q.id);
        for(const [id,,point,t=tab] of q.tags??[]){
          assert.ok(sets[t].some(item=>item.id===id),q.id+' / '+id);
          assert.ok(point.every(Number.isFinite));
        }
      }
    }
  }
  for(const p of room.columns){
    assert.ok(Math.abs(p.x-p.sample)<.25);
    assert.ok(!room.flights.some(f=>Math.max(f.end,f.x)>p.x-p.r&&Math.min(f.end,f.x)<p.x+p.r&&Math.abs(f.y)<p.r+.53));
  }
});

import * as T from 'three';
import {returnPlant} from '../src/walk/returnPlant.js';
test('both changeover rockers carry their pins over the actual spindles through the stroke',()=>{
  const scene=new T.Group(),clock=engineClock(),c=steamCircuit(d,tank.plant);
  const mat=new T.MeshBasicMaterial();
  const plant=returnPlant(scene,new Proxy({},{get:()=>mat}),d,c,clock);
  const pose=(name,i)=>{
    const target=plant.root.getObjectByName(name);
    const m=new T.Matrix4();target.getMatrixAt(i,m);return m;
  };
  for(let j=0;j<=20;j++){
    clock.change=j/20;plant.refresh();
    for(const [i,{s}] of c.sides.entries()){
      const arm=plant.root.getObjectByName('Hydraulic rockers '+s+' · bearing');
      const matrix=pose(arm.name,0);
      const pins=arm.geometry.attributes.position;
      for(const [name,signedLength] of [['Changeover spindles',1.173],['Changeover rams',-.778]]){
        const p=new T.Vector3(0,s*signedLength,0);
        let max=-Infinity;
        for(let k=0;k<pins.count;k++)max=Math.max(max,Math.sign(s*signedLength)*pins.getY(k));
        near(max,Math.abs(signedLength)+.122,.002);
        p.applyMatrix4(matrix);
        const rod=new T.Vector3().setFromMatrixPosition(pose(name+' · machined',i));
        near(rod.z,p.z,.00001);
        assert.ok(rod.distanceTo(p)<.027);
      }
    }
  }
  for(const q of plant.condensers){
    q.section(true);assert.equal(q.root.getObjectByName('Water boxes').visible,false);
    const tubes=q.root.getObjectByName('Sea-water tubes · bearing');
    assert.ok(tubes.count>1000);
    q.section(false);assert.equal(tubes.parent.visible,false);
  }
});

test('the ball governor can override admission but never order steam back against a bypass',()=>{
  const c=engineClock(75);
  c.centre.limit=132;c.advance(.1);
  assert.ok(c.centre.governed&&!c.cutIn&&c.change<1);
  const d=engineClock();d.restore(c.record());assert.equal(d.record(),c.record());
  d.advance(6);assert.ok(!d.centre.governed&&d.cutIn);
  c.automatic=false;c.advance(8);
  assert.ok(!c.centre.governed&&!c.cutIn&&c.change<.2);
  c.centre.limit=190;c.automatic=true;c.advance(36);
  near(c.centre.rpm,165);near(c.change,1);
});

test('the high tank has ten model minutes at speed and holds its reserve on pause',()=>{
  const c=engineClock(75);
  c.oil.running=false;
  c.advance(575);near(c.oil.seconds,25,1e-6);
  const other=engineClock();other.restore(c.record());assert.equal(other.record(),c.record());
  c.advance(26);near(c.oil.seconds,0);
  c.oil.running=true;c.advance(3);near(c.oil.seconds,6);
  c.paused=true;c.advance(89);near(c.oil.seconds,6);
  c.paused=false;c.advance(365);near(c.oil.seconds,600);
});
test('the selected cylinder controls the crank, crosshead, valve location and readout',()=>{
  for(const bank of room.banks){
    for(const q of bank.stations){
      const views=stations(tank,bank.s,q.index).engine;
      for(const id of ['rod','crank','valves']){
        const item=views.find(v=>v.id===id);
        assert.equal(item.cyl,q.index);
        near(item.at[0],id==='valves'?q.valve[0]:q.x,.001);
        near(item.at[1],q.y+bank.s*(id==='valves'?-.082:id==='rod'?-.19:-.23));
      }
    }
  }
});

test('a stationary damage trial stops both engines and the turbine without freezing auxiliaries',()=>{
  const c=engineClock(75),shafts=[...c.wings,c.centre];
  c.advance(2);
  const phases=shafts.map(s=>s.phase),oil=c.oil.phase;
  c.moored();c.advance(12);
  assert.deepEqual(shafts.map(s=>s.phase),phases);
  assert.ok(shafts.every(s=>s.rpm===0)&&c.wings.every(w=>w.order===0));
  assert.equal(c.way,0);assert.notEqual(c.oil.phase,oil);
  c.order(30);c.advance(12);
  assert.equal(c.wings[0].rpm,30);
});
