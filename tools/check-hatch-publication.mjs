import assert from 'node:assert/strict';
import {halfBreadth} from '../src/ship/hull.js';
import {levelZ} from '../src/ship/structures.js';

const {workspaceStore}=await import('../alignment/alignment-store.mjs');
const {approvedStairs}=await import('../alignment/stair-source.mjs');
const {approvedAft}=await import('../alignment/aft-source.mjs');
const {approvedFire}=await import('../alignment/fire-source.mjs');
const {approvedStructures}=await import('../alignment/structure-source.mjs');
const {fullAlignment}=await import('../alignment/published-bank.mjs');


const root=process.cwd();
let state;
await workspaceStore(root,null,{historical:false})({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const {fitDeck,project}=await import('../alignment/deck-fit.mjs');
const {metres}=await import('../alignment/network.mjs');
const {meshMap}=await import('../alignment/registration.mjs');
const decks=Object.keys(state.plans).filter(d=>state.plans[d].plane==='deck');
const fits=Object.fromEntries(decks.map(d=>[d,fitDeck(state,d)]));

const accepted=approvedStructures(root);
const live=fullAlignment(state,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits),
  Object.fromEntries(Object.entries(accepted).map(([k,r])=>[k,r.edits])));



const key="No. 5 hatch",id=state.observations.find(o=>o.feature===key&&o.deck==='orlop').id;

const {fullAlignment:publish}=await import('../alignment/published-hatches.mjs');
const {auditGrid}=await import('../alignment/distortion.mjs');
const published=publish(state,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits),Object.fromEntries(Object.entries(accepted).map(([k,r])=>[k,r.edits])));

const flags=[];
for(const [d,grid] of Object.entries(published.reconciliation)){
  const audit=auditGrid(state.plans[d],live.reconciliation[d],grid);
  if(audit.flags.length){
    flags.push(d);
    console.log(d,audit.flags,'peak shift (m)',audit.move.value,'near',audit.move.pixel);
    assert.ok(audit.move.value<.84&&Math.abs(audit.move.pixel[0]-1831)<12);
  }
}
assert.deepEqual(flags,['orlop']);
const room=published.structuralReadings.access;
assert.equal(state.observations.find(o=>o.id===id).tie,true);
assert.ok(!published.geometry[id]);
assert.deepEqual(published.consensus[key].footprintDecks,['C','D','E','F','G']);
let peak=0;
for(const [k,points] of Object.entries(live.geometry)){
  if(k===id)continue;
  const after=published.geometry[k].flat(),before=points.flat();
  assert.equal(after.length,before.length);
  peak=Math.max(peak,...before.map((v,i)=>Math.abs(v-after[i])));
}
console.log('Maximum displacement on any retained coordinate (m)',peak);
assert.ok(peak<.03);
for(const [u,target] of [[1672,room.a],[1831,room.b]]){
  for(const sol of [live,published]){
    const x=v=>meshMap(sol.reconciliation.orlop,...metres(state.plans.orlop,[v,3608]))[0];
    const bow=x(u)-(x(u-77)+x(u+77))/2;
    console.log(u,sol===live?'earlier':'published','gap (m)',x(u)-target,'bow (m)',bow);
    if(sol===published){
      assert.ok(Math.abs(bow)<.01);
      assert.ok(Math.abs(x(u)-project(fits.orlop,[u,3608])[0])<.03);
      assert.ok(Math.abs(x(u)-target)<.03);
    }
  }
}
for(let i=0;i<=50;i++){
  const x=room.a-room.gauge+(room.b-room.a+2*room.gauge)*i/50;
  assert.ok(halfBreadth(x,room.z)>room.hi+room.gauge);
  assert.ok(levelZ('G',x)>room.top);
}
