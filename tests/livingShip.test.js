import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {distribution,steamNetwork,services,ratings} from '../src/ship/services.js';
import {engineClock,replayPropulsion} from '../src/ship/engineMotion.js';
import {crownModulus,pocketHead,vented,atmospheric} from '../src/ship/airPocket.js';
import {soundField} from '../src/ship/acoustics.js';
import {seaExposure} from '../src/walk/flowSound.js';
import {handling,launchMinutes,signalAt,signals} from '../src/ship/evacuation.js';
import {displacement,looseItem} from '../src/walk/loose.js';
import {Batch} from '../src/walk/batch.js';
import {tube} from '../src/walk/plantParts.js';

test('steam isolation, emergency lighting, fan shedding and final cut',()=>{
  const heat=new Float64Array(7).fill(1),depth=new Float64Array(7);
  const live=steamNetwork(heat,depth);
  assert.equal(live.pressure,ratings.psi);
  depth[1]=depth[2]=4;
  const split=steamNetwork(heat,depth);
  assert.equal(split.port,0);
  assert.ok(split.starboard>0&&split.cross>0);
  const reserve=distribution(split.pressure,1,0,1000,false);
  assert.equal(reserve.bus,0);
  assert.equal(reserve.fan,0);
  assert.equal(reserve.safety,1);
  assert.equal(distribution(live.pressure,0,0,1000,true).safety,0);
  assert.equal(steamNetwork(heat,depth.fill(4)).pressure,0);
});

test('suction is local, capacity limited and fully accounted for',()=>{
  const cells=[-1,1].map(y=>({y,bed:2,d:'tankTop',area:1,name:'Boiler room 5'}));
  for(const enable of [true,false]){
    const plant=services(cells,true,enable),v=[.42,0];
    const dv=plant.step(600,1,v),s=plant.record(1);
    assert.equal(dv>0,enable);
    assert.ok(dv<=.012&&Math.abs(dv+v[0]-.42)<1e-9);
    assert.equal(v[1],0);
    assert.ok(Math.abs(s.rates[0]-dv)<1e-8);
    assert.equal(s.pumped,dv);
    assert.equal(plant.record(1).rates[0],0);
  }
});

test('shaft coasting, rocket ballistic arc and launches survive a rewind',()=>{
  const clock=engineClock();
  replayPropulsion(clock,-300);
  assert.equal(clock.wings[0].rpm,75);
  replayPropulsion(clock,0);
  const phase=clock.wings[1].phase;
  assert.ok(clock.wings[1].rpm>0&&clock.wings[1].rpm<75);
  replayPropulsion(clock,300);
  assert.equal(clock.centre.rpm,0);
  replayPropulsion(clock,0);
  assert.equal(clock.wings[1].phase,phase);
  assert.equal(signals.length,8);
  for(const t of signals){
    assert.equal(signalAt(t-1),undefined);
    assert.ok(Math.abs(signalAt(t+3.5).height-signalAt(t+3.49999).height)<.002);
    assert.ok(signalAt(t+7).height<signalAt(t+4).height);
    assert.equal(signalAt(t+11),undefined);
  }
  assert.equal(Object.keys(launchMinutes).length,18);
  for(const [id,m] of Object.entries(launchMinutes)){
    const boat={id,kind:isNaN(+id)?'collapsible':+id<3?'cutter':'boat'};
    assert.equal(handling(boat,0).lower,0);
    assert.equal(handling(boat,m*60-48).lower,.5);
    assert.equal(handling(boat,m*60).lower,1);
    assert.equal(handling(boat,m*60+1).away,1);
  }
  for(const id of ['A','B'])assert.equal(handling({id},9480).open,false);
});

test('crown pressure rises with compression and eases at an open vent',()=>{
  const c={enclosed:true,area:10,top:3,cap:30,edges:[]};
  assert.equal(crownModulus(c,0),atmospheric);
  assert.equal(pocketHead(c,24,0),0);
  const trapped=pocketHead(c,29.8,0);
  assert.ok(trapped>pocketHead(c,29.6,0));
  c.edges.push({width:1,h:1,vertical:true,sill:3});
  assert.ok(crownModulus(c,0)<vented+.12);
  assert.ok(pocketHead(c,29.8,0)<trapped/5);
  c.edges[0].lid=true;
  assert.equal(pocketHead(c,29.8,0),trapped);
});

test('sea ambience continues up both bridge stairs and stops inside',()=>{
  for(const s of [-1,1])for(const d of ['B','A','boat']){
    const p={d,y:s*10.49,id:'bridge-low-'+(s<0?1:0),kind:'step'};
    assert.ok(seaExposure(p,{name:p.id})>.5);
    assert.ok(seaExposure(p,null)>.5);
    assert.ok(seaExposure({...p,kind:'floor'},{name:'Open floor'})>.5);
    assert.equal(seaExposure({...p,kind:'floor'},{name:'Cabin B-17'}),0);
    assert.equal(seaExposure({...p,id:'grand'},{name:'Grand Staircase'}),0);
  }
});

test('air, hull and submerged paths respond independently to a closed door',()=>{
  const door={i:0,a:0,b:1,x:1,y:0,h:2,sill:0,kind:'door'};
  const pump={...door,i:1,x:3,a:1,b:-1,kind:'breach'};
  const cells=[0,1].map(i=>({i,x:2*i,y:0,bed:0,area:1,edges:i?[door,pump]:[door]}));
  const listen=(depth,open)=>soundField({cells},{},{time:100,load:()=>depth,discharge:i=>i},
    cells[0],{x:0,y:0,z:1},[1,0,0],{fraction:()=>open},depth>1);
  const air=listen(0,1),shut=listen(0,0),wet=listen(2,1);
  assert.ok(air.air>shut.air*5&&air.airPan>0);
  assert.equal(air.hull,shut.hull);
  assert.ok(wet.water>air.water&&wet.air<air.air);
});

test('loose contents overcome friction, float in flow and stop at the deckhead',()=>{
  const q={kind:'mailbags',x:22,y:2,z:5,height:.67},p={sx:0,sy:0,time:1};
  const move=(h,w)=>displacement(q,p,h,{x:w,y:0},7);
  assert.ok(looseItem(q)&&!looseItem({...q,support:'cabinet'})&&!looseItem({kind:'cabinet'}));
  assert.equal(move(0,1).dx,0);
  p.sx=.3;
  assert.ok(move(0,0).dx>0);
  const wet=move(6,1);
  assert.ok(wet.dx>.8&&wet.lift>.5);
  assert.ok(move(12,5).lift+q.height+q.z<7);
  assert.deepEqual(move(6,1),wet);
});

test('striped closed curves share all sections even at the wrap',()=>{
  const b=new Batch();
  tube(b,i=>i%2?'paint':'canvas',Array.from({length:33},(_,i)=>[0,Math.cos(Math.PI*i/16),Math.sin(Math.PI*i/16)]),.08,12);
  assert.equal(b.groups.size,2);
  const counts=new Map();
  for(const g of b.groups.values()){
    const pos=g.pos.subarray();
    for(let i=0;i<pos.length;i+=3){
      const p=new Vector3().fromArray(pos,i).toArray().join('/');
      counts.set(p,(counts.get(p)??0)+1);
    }
  }
  assert.equal(counts.size,32*12);
  for(const n of counts.values())assert.equal(n,6);
});

test('isolating the dynamos coasts the fans down and preserves steam and reserve',()=>{
  const trial=services([],true,true,500);
  trial.step(450,1,[]);
  const main=trial.record(1);
  trial.step(500,1,[]);
  const reserve=trial.record(1);
  trial.step(530,30,[]);
  const later=trial.record(30);
  assert.equal(main.bus,1);
  assert.equal(reserve.bus,0);
  assert.ok(reserve.fan>0&&reserve.fan<1);
  assert.ok(later.fan<.01);
  assert.equal(later.safety,1);
  assert.equal(later.pressure,ratings.psi);
  assert.equal(later.coldPhase,reserve.coldPhase);
  assert.ok(later.phase>reserve.phase);
});

test('cloth wicks more than wood and plate, and glass has its own condensation response',async()=>{
  const {finishResponse}=await import('../src/walk/lampField.js');
  const fabric=finishResponse('canvas'),oak=finishResponse('oak'),metal=finishResponse('gunmetal');
  assert.ok(fabric[2]>oak[2]&&oak[2]>metal[2]);
  assert.ok(fabric[0]>oak[0]&&oak[0]>metal[0]);
  assert.ok(metal[1]<oak[1]);
  assert.equal(finishResponse('cabinGlass')[3],4);
});

test('incremental bending rejects rigid acceleration and balances both free ends',async()=>{
  const {bending,stations}=await import('../src/ship/hullLoad.js');
  const linear=Float64Array.from({length:stations},(_,k)=>3*k+4);
  assert.ok(bending(linear).every(v=>Math.abs(v)<1e-8));
  linear[9]+=500;
  const m=bending(linear);
  assert.ok(m.some(v=>Math.abs(v)>1));
  assert.ok(Math.abs(m.at(-1))<1e-5&&m[0]===0);
});
