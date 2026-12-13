import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {fitDeck,project,engine,correctWall,wallAt} from '../alignment/deck-fit.mjs';
import {checks,crops,cropKey} from '../src/review/deckQuestions.js';
import {reportPath} from '../alignment/deck-source.mjs';
const report=JSON.parse(readFileSync(reportPath));
const {before,trial}=report;
let state;
await workspaceStore(process.cwd(),null,{historical:true})({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const decks=Object.keys(state.plans).filter(d=>state.plans[d].plane==='deck');
test('Each deck has ordered independent axes, including beyond its ties',()=>{
  assert.equal(decks.length,15);
  for(const d of decks){
    const f=fitDeck(state,d);
    assert.ok(f.scale>35&&f.scale<45);
    for(const [u,x] of f.stations){
      const j=f.centre.findIndex(([k],i)=>i>0&&k>=u);
      const i=j<0?f.centre.length-1:j;
      const a=f.centre[i-1],b=f.centre[i];
      const [p]=project(f,[u,a[1]+(u-a[0])*(b[1]-a[1])/(b[0]-a[0])]);
      assert.ok(Math.abs(p-x)<1e-8,d);
    }
    for(const [u,v] of f.centre){
      assert.equal(project(f,[u,v])[1],-0);
      assert.ok(Math.abs(project(f,[u,v-f.scale])[1]-1)<1e-10);
    }
    for(const v of [f.centre[0][1]-525,f.centre[0][1]+525]){
      let x=-Infinity;
      for(let u=f.centre[0][0]-400;u<f.centre.at(-1)[0]+400;u+=10){
        const p=project(f,[u,v])[0];assert.ok(p>x,d);x=p;
      }
    }
  }
});
test('Withheld flight, casing and middle uptake marks cannot drag the deck grid',()=>{
  const observations=state.observations.map(o=>/stair|engine casing|uptake 2/i.test(o.feature)?
    {...o,points:o.points.map(([u,v])=>[u+50,v-100])}:o);
  for(const d of decks){
    const f=fitDeck(state,d),g=fitDeck({observations},d);
    for(const k of ['stations','centre','scale','skew'])assert.deepEqual(f[k],g[k]);
  }
});
test('Independent long runs support rereading the engine box while leaving original marks and platform intact',()=>{
  for(const d in engine){
    for(const [u,p,s] of engine[d].slice(1,-1)){
      assert.ok(Math.abs(wallAt(d,u,1)-p)<2&&Math.abs(wallAt(d,u,2)-s)<2);
    }
    const r=trial.bays[d];
    assert.equal(r.r.x0,r.r.ends[0]);assert.equal(r.r.x1,r.r.ends[1]);
    assert.equal(r.r.y1,-r.r.y0);
  }
  const o=state.observations.find(o=>o.deck==='G'&&o.feature==='engine casing');
  const before=structuredClone(o),next=correctWall(o);
  assert.deepEqual(o,before);
  assert.ok(o.points[0][1]-next.points[0][1]>40);
  assert.equal(trial.bays.G.t.platformEnd,trial.bays.G.r.x0);
  assert.ok(trial.bays.G.t.x1<trial.bays.G.r.x0);
});
test('Deck replay preserves coverage and surfaces conflicts on the unwarped sheets',()=>{
  assert.deepEqual(Object.keys(trial.controls),Object.keys(before.controls));
  assert.equal(trial.links,7);assert.equal(trial.cuts.length,21);
  assert.ok(trial.fire.shaft>0&&trial.fire.shaft<before.fire.shaft);
  assert.ok(trial.machinery.clearance>0);
  for(const d of decks){
    const s=trial.sheets[d];assert.ok(s.det>0&&s.bow<.1&&s.bow<before.sheets[d].bow);
  }
  assert.ok(trial.sheets.tankTop.centreChecks.every(v=>Math.abs(v)<.03));
  assert.ok(Math.abs(trial.sheets.D.landingWall)<.08);
  assert.ok(Math.abs(before.sheets.D.landingWall)>.9);
  assert.ok(trial.controls['ink.grand.F.0'].error<-.8);
  for(const c of checks)for(const panel of c.panels){
    const [x,y,w,h]=crops[cropKey(panel)],u=panel[2],v=panel[3];
    assert.ok(u>=x&&u<x+w&&v>=y&&v<y+h);
    if(panel[5].startsWith('ink.'))assert.equal(trial.controls[panel[5]].d,panel[0]);
  }
});