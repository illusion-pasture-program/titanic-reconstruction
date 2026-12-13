import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {fullAlignment} from '../alignment/structure-master.mjs';
import {withReadings} from '../alignment/deck-readings.mjs';
import {approvedStairs} from '../alignment/stair-source.mjs';
import {approvedAft} from '../alignment/aft-source.mjs';
import {approvedFire} from '../alignment/fire-source.mjs';
import {approvedStructures} from '../alignment/structure-source.mjs';
import {fitDeck,project} from '../alignment/deck-fit.mjs';
import {deckSource} from '../alignment/deck-source.mjs';
import {metres} from '../alignment/network.mjs';
import {meshMap} from '../alignment/registration.mjs';
import {readings,wallSection,sections} from '../src/ship/wallM.js';
import {levelZ} from '../src/ship/structures.js';

const root=process.cwd();
async function workspace(historical){
  let state;
  await workspaceStore(root,null,{historical})({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
  return state;
}
const live=await workspace(false),old=await workspace(true);
const decision=JSON.parse(readFileSync('data/accepted/deck-fit.json'));
test('Approved wall amendment affects only the reviewed source and respects later manual changes',()=>{
  assert.equal(deckSource(root).scope,decision.approval.scope);
  const {id}=decision.readings.wall;
  assert.deepEqual(live.observations.filter(o=>o.id!==id),old.observations.filter(o=>o.id!==id));
  const saved=old.observations.find(o=>o.id===id),now=live.observations.find(o=>o.id===id);
  assert.ok(saved.points[0][1]-now.points[0][1]>40);
  const edited=structuredClone(saved);edited.points[0][1]+=1;
  assert.deepEqual(withReadings({...old,observations:[edited]}).observations,[edited]);
  assert.deepEqual(withReadings(live),live);
});
test('Published stairs retain their measured gaps and the engine stays on the shared walls',()=>{
  const active=approvedStructures(root);
  const s=fullAlignment(live,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root).edits),
    Object.fromEntries(Object.entries(active).map(([id,r])=>[id,r.edits])));
  const checks=s.stairControls.filter(o=>o.comparison);
  assert.equal(checks.length,6);
  for(const o of checks){
    const {axis,value}=o.anchor;
    assert.ok(o.hold);
    const expected=o.id===decision.readings.landing.id?decision.readings.landing.point:decision.readings.comparison[o.id].raw;
    assert.deepEqual(o.points[0],expected);
    const p=metres(live.plans[o.deck],expected);
    const gap=meshMap(s.reconciliation[o.deck],...p)[axis]-value;
    if(o.deck==='D')assert.ok(gap>1&&gap<1.12);
    else if(o.deck!=='E')assert.ok(gap<-.65&&gap>-1.2,o.id);
  }
  const well=s.consensus['engine casing'].perDeck.G;
  assert.ok(well.halfBreadth>8.50&&well.halfBreadth<8.53);
  assert.equal(s.wallResults.length,7);assert.ok(!s.wallResults.some(w=>w.issue));
});
test('The two profile turns are supported by independently scaled plan strokes',()=>{
  const trial=wallSection();
  assert.ok(Math.abs(readings[0].x-readings[1].x)<.06);
  for(const r of readings){
    assert.ok(Math.abs(r.upper-trial.x)<.09&&Math.abs(r.lower-trial.x)<.09);
    assert.ok(Math.abs(r.high-trial.top)<.13&&Math.abs(r.low-trial.bottom)<.04);
  }
  for(const [d,pt] of [['G',[2956.5,2370]],['orlop',[2940.5,3560]]]){
    const fit=fitDeck(live,d);
    assert.ok(!fit.stations.some(row=>row[2]==='bulkhead M'));
    assert.ok(Math.abs(project(fit,pt)[0]-trial.x-trial.dx)<.3);
  }
  for(const [id,section] of Object.entries(sections)){
    const png=readFileSync('evidence/wall-m/'+id+'.png');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],section.window.slice(2));
  }
});
test('Trial section follows a changed parent and rejects impossible deck order',()=>{
  const a=wallSection(),b=wallSection({x:a.x-.5,level:d=>levelZ(d,a.x)+.12});
  for(let i=0;i<a.path.length;i++){
    assert.ok(Math.abs(b.path[i][0]-a.path[i][0]+.5)<1e-7);
    assert.ok(Math.abs(b.path[i][1]-a.path[i][1]-.12)<1e-7);
  }
  assert.throws(()=>wallSection({drop:10}),/M .*vertical/);
});