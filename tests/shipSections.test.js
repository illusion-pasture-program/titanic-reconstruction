import {test} from 'node:test';
import assert from 'node:assert/strict';
import {envelopeReport} from '../src/review/envelopeView.js';
import {sectionAt,connections,stairSurvey} from '../src/ship/shipSections.js';
import {wingEdge,envelopeChecks} from '../src/review/envelopeChecks.js';
import {project} from '../alignment/deck-fit.mjs';
import {envelopeSource,resumeChecks} from '../alignment/envelope-source.mjs';
import {createHash} from 'node:crypto';
import data from '../data/evidence/envelope.json' with {type:'json'};
const r=envelopeReport(data);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' / '+b);

test('Only unchanged envelope readings carry over from each known draft',()=>{
  const original='af19b7de76b20ee7575c12fcbc99e9c1b7da18fdca51a9a146804606a48c403b';
  const current=envelopeSource(process.cwd()).scope;
  const unchanged=envelopeChecks.filter(q=>resumeChecks(original,current,q.id));
  assert.deepEqual(unchanged.map(q=>q.id),['wall','apron','seam','entrance','terrace','boatEnd']);
  assert.deepEqual(unchanged.map(q=>createHash('sha256').update(JSON.stringify(q)).digest('hex').slice(0,16)),
    ['87f7d8bce5109cad','c05c773900f3823b','48f2ba583b3189dc','66fc7f26b80dc725','e10e7e018ab20ead','39707da07e3d9789']);
  const corrected='c2627af5f9271aa620f8cc557a84192d9c0f13561b3c44a8500638353abbb1e9';
  const retained=envelopeChecks.filter(q=>resumeChecks(corrected,current,q.id));
  assert.deepEqual(retained.map(q=>q.id),['wall','apron','gallery','seam','entrance','terrace','boatEnd','wings']);
  assert.deepEqual(retained.filter(q=>!unchanged.includes(q)).map(q=>
    createHash('sha256').update(JSON.stringify(q)).digest('hex').slice(0,16)),['1baf3ed20027f015','1b9f8be61ea93143']);
  assert.ok(!resumeChecks('other',current,'wall')&&!resumeChecks(original,'other','wall'));
});

test('Measured wing curve crosses the same stations on both sides of the model',()=>{
  const wing=r.model.floors.at(-1).strips.at(-1),f=r.sheets.boat.fit;
  for(const [u,v] of wingEdge){
    const x=project(f,[u,f.centre[0][1]])[0],y=project(f,[u,v])[1];
    near(wing.width(x),y);
  }
  const cut=sectionAt(r,201).segments.filter(t=>t.kind==='floor'&&t.name==='boat');
  near(cut[0].pts[0][0],-wing.width(201));near(cut.at(-1).pts[1][0],wing.width(201));
});

test('Trial carries casing stages, shaft boundaries and lift feet, leaving unsupported connections open',()=>{
  assert.equal(r.spans.length,81);
  assert.equal(r.spans.filter(s=>s.kind==='machinery').length,10);
  assert.ok(r.spans.some(s=>s.name==='bow elevator'&&s.from==='E'&&s.to==='D'));
  assert.ok(r.spans.every(s=>s.walls.length&&s.walls.flat(2).every(Number.isFinite)));
  assert.ok(!r.spans.some(s=>s.name==='No. 5 hatch'&&s.from==='orlop'));
  const model={...r.model,cuts:r.model.cuts.map(c=>c.name==='No. 5 hatch'&&c.deck==='F'?
    {...c,outline:c.outline.map(([x,y])=>[x,y+.08])}:c)};
  assert.throws(()=>connections(r,model),/No. 5 hatch.*vertical continuity/);
});

test('Five samples on every tread, floor in front of both ends and overlap of stacked flights',()=>{
  const total=k=>r.survey.reduce((s,v)=>s+v[k],0);
  assert.equal(total('approaches'),915);
  assert.equal(total('samples'),2360);
  assert.equal(total('blocked')+total('missing'),0);
  assert.equal(r.survey.filter(q=>Number.isFinite(q.min)).length,20);
  near(Math.min(...r.survey.map(q=>q.min)),2.405407);
  const floors=r.model.floors.map(f=>f.d==='A'?{...f,holes:[]}:f);
  assert.ok(stairSurvey(r,{floors}).some(q=>q.blocked>0));
});

test('Cross sections retain floor holes and follow the bottom through the keel',()=>{
  for(const x of [-6,4,15,23.5,34,47,58.3,69,90,118,144,164.7,199,210,230.6,248,258]){
    const {segments}=sectionAt(r,x);
    assert.ok(segments.length);
    for(const s of segments)assert.ok(s.pts.flat().every(Number.isFinite));
    if(x===144){
      assert.ok(segments.some(s=>s.name==='Boilers'));
      for(const s of segments.filter(s=>s.kind==='shell'))near(s.pts[0][0],0);
      const f=segments.filter(s=>s.kind==='floor'&&s.name==='F');
      assert.ok(f.length===2&&f.every(t=>t.pts[0][0]*t.pts[1][0]>0));
    }
    if(x===164.7)assert.ok(segments.some(s=>s.name==='grand'));
    if(x===230.6)assert.ok(segments.some(s=>s.name==='Spiral'));
  }
});