import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import report from '../data/evidence/envelope.json' with {type:'json'};
import {compileEnvelope,levels} from '../src/ship/envelope.js';
import {PROFILE,halfBreadth} from '../src/ship/hull.js';
import {macroFrame} from '../src/ship/relativeLayout.js';
import {currentFrame,sternFrame} from '../alignment/published-tunnels.mjs';
import {project} from '../alignment/deck-fit.mjs';
import {envelopeChecks,envelopeSources} from '../src/review/envelopeChecks.js';
import {native} from '../src/review/envelopeView.js';
import {envelopeSource} from '../alignment/envelope-source.mjs';

const model=compileEnvelope(report);
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const area=p=>Math.abs(p.reduce((s,[x,y],i)=>{
  const [u,v]=p[(i+1)%p.length];return s+x*v-u*y;
},0))/2;
const sum=(items,f)=>items.reduce((s,t)=>s+area(f(t)),0);

test('Deck mesh accounts for every square metre inside the rim less the openings',()=>{
  assert.deepEqual(model.floors.map(f=>f.d),levels);
  assert.equal(model.cuts.length,150);
  for(const f of model.floors){
    const net=sum(f.edges,e=>e.points)-sum(f.holes,c=>c.outline);
    near(net,sum([...f.faces,...f.changes],q=>q));
    assert.ok(f.holes.every(c=>c.margin>=0));
    if(['C','D','E','F','G'].includes(f.d))for(const [x,y,z] of f.edges[0].points)near(Math.abs(y),halfBreadth(x,z));
  }
  assert.deepEqual(model.issues,[]);
  assert.equal(model.links.length,123);
  assert.ok(model.links.every(l=>l.x>0&&l.y>0));
  assert.equal(model.supports.length,4);
  assert.ok(model.supports.every(s=>s.count>100&&s.margin>=-.001));
});

test('Use C once, keep opposite rim and stop after cargo openings at G',()=>{
  const cuts=model.cuts.filter(c=>c.name==='No. 2 hatch');
  for(const c of cuts){
    near(c.a,currentFrame.station('C'));
    near(c.a-c.reading,.03632,.00001);
    near(c.b,report.cuts.find(t=>t.deck===c.deck&&t.name===c.name).b);
  }
  for(const n of [5,6])assert.deepEqual(model.cuts.filter(c=>c.name==='No. '+n+' hatch').map(c=>c.deck).sort(),['C','D','E','F','G']);
  const platform=model.floors[1].strips[0];
  near(platform.a,report.passage.a);
  near(platform.width(platform.a),-report.passage.run[4][1]);
});

test('Check stair ends against cut faces, including both returns and the lowered F foot',()=>{
  assert.equal(report.climbs.length,27);
  assert.equal(model.contacts.length,61);
  assert.ok(model.contacts.every(c=>c.gap<.001));
  const c=model.contacts.find(t=>t.name==='grand'&&t.deck==='F');
  near(currentFrame.level('F',c.x)-c.height,report.floorDrop);
  const broken=structuredClone(report);
  broken.climbs[0].flights[0].finish[1]=50;
  assert.ok(compileEnvelope(broken).issues.some(o=>o.reason==='No floor at stair end'));
});

test('A new deck datum rebuilds the roof, invalid limits and oversized openings fail by axis',()=>{
  const base=macroFrame(),frame=sternFrame(macroFrame({level:(d,x)=>base.level(d,x)+(d==='orlop'?.09:0)}));
  const alt=compileEnvelope(report,{frame});
  assert.notDeepEqual(alt.floors[2].edges,model.floors[2].edges);
  assert.deepEqual(alt.floors[7].edges,model.floors[7].edges);
  assert.throws(()=>compileEnvelope(report,{profile:{...PROFILE,bridgeStart:25}}),/Well decks · X/);
  const broken=structuredClone(report);
  broken.cuts.find(c=>c.name==='No. 2 hatch').hi=30;
  assert.throws(()=>compileEnvelope(broken),/No. 2 hatch · Y/);
});

test('One physical set of outlines round trips through all sheet fits without hiding residuals',()=>{
  assert.equal(Object.keys(report.lines).length,15);
  for(const [d,s] of Object.entries(report.sheets)){
    assert.ok(s.det>0&&s.after.bend<.05&&s.after.bend<s.before.bend);
    for(const path of report.lines[d]){
      assert.equal(path.points.length,path.old.length);
      for(const p of path.points){
        const q=project(s.fit,native(s.fit,p));
        near(q[0],p[0]);near(q[1],p[1]);
      }
    }
  }
  for(const k of ['boat','a','b','c'])assert.equal(report.sheets['nara-'+k].fit.lift.used,['boat','a'].includes(k));
  assert.equal(report.checks.filter(t=>Math.abs(t.errors[1])>.25).length,73);
  assert.equal(report.wallCount,7);
});
test('Nine review decisions point to eighteen full-resolution scan windows',()=>{
  assert.equal(envelopeSource(process.cwd()).revision,report.revision);
  assert.equal(envelopeChecks.length,9);
  assert.equal(Object.keys(envelopeSources).length,18);
  for(const q of envelopeChecks)for(const [id,,,,,p] of q.panels){
    const {path,window:[x,y,w,h]}=envelopeSources[id];
    const bytes=readFileSync('evidence/'+path);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[w,h]);
    for(const [u,v] of p.trace)assert.ok(x<=u&&u<x+w&&y<=v&&v<y+h);
  }
});