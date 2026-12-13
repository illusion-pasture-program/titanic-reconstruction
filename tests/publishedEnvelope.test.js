import {titanicB} from '../src/ship/titanicB.js';
import {seat,auditSurfaces,stairClearance} from '../src/ship/surfaceFit.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {approvedEnvelope} from '../alignment/envelope-source.mjs';
import {applyEnvelope,acceptedDecks} from '../alignment/published-envelope.mjs';
import {currentFrame} from '../alignment/published-electric.mjs';
import {compileBays,surfaceAt,divisions,planArea,lineAt,bayIndex} from '../src/ship/bays.js';
import {compileEnvelope} from '../src/ship/envelope.js';
import report from '../data/evidence/envelope.json' with {type:'json'};
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {approvedStairs} from '../alignment/stair-source.mjs';
import {approvedAft} from '../alignment/aft-source.mjs';
import {approvedFire} from '../alignment/fire-source.mjs';
import {approvedStructures} from '../alignment/structure-source.mjs';
import {fullAlignment} from '../alignment/published-electric.mjs';
let state; const root=process.cwd();
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const decisions=approvedStructures(root);
const live=fullAlignment(state,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits),
  Object.fromEntries(Object.entries(decisions).map(([k,r])=>[k,r.edits])));
const receipt=approvedEnvelope(root),ship=acceptedDecks(),net=compileBays(ship,report);
test('publication requires the decision and its actual parent',()=>{
  assert.ok(receipt?.promoted);
  for(const bad of [null,{...receipt,promoted:false},{...receipt,revision:0},{...receipt,confirmed:[]}])
    assert.equal(applyEnvelope(live,state,bad),live);
  const parent={...live,structuralReadings:{}};
  assert.equal(applyEnvelope(parent,state,receipt),parent);
});
test('only the aft edge at C changes. Ink, paper registration and other solids survive',()=>{
  const s=applyEnvelope(live,state,receipt),name='No. 2 hatch',x=currentFrame.station('C');
  assert.equal(s.reconciliation,live.reconciliation);
  assert.equal(s.consensus[name].x[0],x);
  assert.ok(Math.abs(x-live.consensus[name].x[0]-.03632)<.0001);
  assert.equal(s.consensus[name].x[1],live.consensus[name].x[1]);
  const changed=state.observations.filter(o=>JSON.stringify(s.geometry[o.id])!==JSON.stringify(live.geometry[o.id]));
  assert.equal(changed.length,7);
  for(const o of changed)assert.equal(o.feature,name);
  const traces=s.structuralReadings.traces.slice(live.structuralReadings.traces.length);
  assert.equal(traces.length,18);
  assert.ok(traces.every(t=>t.xyz.flat().every(Number.isFinite)&&t.raw.flat().every(Number.isFinite)));
  assert.ok(traces.some(t=>t.sheet.startsWith('nara-')));
  assert.deepEqual(spec.structuralReadings.envelope,JSON.parse(JSON.stringify(s.structuralReadings.envelope)));
  for(const f of ship.floors)assert.deepEqual(spec.decks[f.d].openings.map(o=>o.outline),f.holes.map(o=>o.outline));
  assert.equal(ship.cuts.filter(c=>c.name===name&&c.a===x).length,6);
});
test('bay parents partition real floor faces including steps without filling the wells',()=>{
  assert.equal(net.cells.length,139);
  assert.deepEqual(spec.layout,JSON.parse(JSON.stringify(bayIndex(net))));
  for(const f of ship.floors){
    const cells=net.cells.filter(c=>c.d===f.d);
    const covered=cells.reduce((n,c)=>n+c.area,0);
    const original=[...f.faces,...f.changes].reduce((n,q)=>n+planArea(q),0);
    assert.ok(Math.abs(covered-original)<1e-5);
    for(const c of cells)for(const p of c.faces)for(const [x,y] of p){
      assert.ok(x>=lineAt(c.aft,y)-1e-6&&x<=lineAt(c.fore,y)+1e-6,c.id);
    }
  }
  const g=net.cells.find(c=>c.id==='C-B/G');
  assert.equal(surfaceAt(g,218,0),null);
  assert.ok(surfaceAt(g,218,5)>0);
  const m=divisions('tankTop').find(b=>b.id==='M');
  assert.ok(lineAt(m,5)>lineAt(m,0)+1);
  assert.equal(divisions('E').find(b=>b.id==='G').active,false);
  assert.equal(divisions('F').find(b=>b.id==='G').x,currentFrame.station('G')-.84);
});
test('every stair links both approach decks. Detect an obstruction through a tread',()=>{
  assert.equal(net.routes.length,27);
  for(const r of net.routes)for(const id of [...r.from,...r.to])
    assert.ok(net.cells.find(c=>c.id===id).routes.includes(r.id));
  const copy=structuredClone(report.climbs[3]);
  const x=currentFrame.station('C');
  copy.flights[0].treads[0].polygon=[[x-1,0],[x+1,0],[x+1,1],[x-1,1]];
  assert.throws(()=>compileBays(ship,{climbs:[copy]}),/crosses a standing bulkhead/);
});
test('changing a named station recompiles the floor and parent. Impossible spans fail with a path',()=>{
  const frame={...currentFrame,station:id=>currentFrame.station(id)+(id==='C'?.02:0)};
  const moved=compileBays(compileEnvelope(report,{frame}),report,frame);
  const c=moved.cells.find(t=>t.id==='C-B/G');
  assert.equal(c.aft.x,frame.station('C'));
  assert.equal(c.holes.find(h=>h.name==='No. 2 hatch').a,c.aft.x);
  assert.throws(()=>compileBays(ship,report,{...frame,station:id=>id==='C'?frame.station('B')+1:frame.station(id)}),/C-B\/tankTop · X/);
});

test('a cut inside a footprint fails even when all four corners have support',()=>{
  const cell=net.cells.find(c=>c.id==='C-B/G');
  const p=[[229.8,.3],[231.32,.3],[231.32,2.4],[229.8,2.4]];
  assert.ok(p.every(([x,y])=>surfaceAt(cell,x,y)!=null));
  assert.throws(()=>seat(cell,'across shaft',p,1),/C-B\/G\/across shaft · XY/);
  const q=[[226,1],[228,1],[228,2],[226,2]];
  assert.throws(()=>seat(cell,'rigid',q),/rigid · Z/);
  assert.ok(seat(cell,'adjusted',q,.2).covered>1.9999);
});
test('complete stair polygons, narrow tread overlaps and all generator bases',()=>{
  const result=auditSurfaces(ship,report,net);
  assert.deepEqual(spec.support,result);
  assert.equal(result.beds.length,4);
  const rows=result.stairs;
  assert.equal(rows.reduce((n,c)=>n+c.parts,0),490);
  const min=rows.filter(c=>c.min!=null).sort((a,b)=>a.min-b.min)[0];
  assert.equal(min.from,'G');assert.equal(min.name,'forward-third');
  assert.ok(Math.abs(min.min-(15.0903671-12.8599177))<1e-6);
  const climb=structuredClone(report.climbs.find(c=>c.from==='G'&&c.name==='forward-third'));
  climb.flights[0].treads[0].polygon[0][0]+=.04;
  assert.ok(stairClearance(ship,{climbs:[climb]})[0].overlap>0);
});

test('1912 Fig. 2 stays a pair of independent witnesses with the stairs held out',()=>{
  const f=titanicB(ship,report);
  assert.ok(f.overlap>4.8&&f.overlap<4.9);
  assert.ok(Math.abs(f.bowNote-f.end)<.18);
  for(const p of [f.aft,f.fore]){
    for(const u of [0,500,2450,3000])assert.ok(Math.abs(p.pixel([p.station(u),0])[0]-u)<1e-7);
    assert.ok(p.sx>p.sy);
  }
  const check=name=>f.fore.checks.find(c=>c.name===name).gap;
  assert.ok(Math.abs(check('Turn post'))<.07);
  assert.ok(Math.abs(check('Lift bank · aft'))<.07);
  assert.ok(check('Foot post')>.49);
  assert.ok(check('Forward room face')<-.68);
  const climbs=structuredClone(report.climbs);
  climbs.find(c=>c.name==='grand'&&c.from==='B').flights[0].start[0]++;
  const changed=titanicB(ship,{climbs}).fore;
  assert.deepEqual(changed.x,f.fore.x);
  assert.ok(changed.checks[0].gap<-.49);
});
