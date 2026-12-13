import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acceptedDecks} from '../alignment/published-envelope.mjs';
import report from '../data/evidence/envelope.json' with {type:'json'};
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import receipt from '../data/accepted/escapes.json' with {type:'json'};
import {accessRuns} from '../src/ship/accessRuns.js';
import {accessExport} from '../src/ship/accessExport.js';
import {accessAssembly,flight,crossesRun,connectedFlights} from '../src/ship/access.js';
import {workingAccess,verifyAcceptance} from '../src/review/accessParent.js';
import {verifyStudy} from '../src/ship/acceptedAccess.js';
import {questions,assessment,notebook} from '../src/review/accessReview.js';
import {planSheets,adjacent,thirdPlan,planView} from '../src/review/accessPlans.js';
import {accessFrame} from '../src/review/accessScene.js';
import {planArea} from '../src/ship/bays.js';
import {surfaceIndex,footprint} from '../src/ship/surfaceFit.js';

const parent={...spec.structuralReadings.envelope.approval,promoted:true};
const event=(action,id='n',fields={})=>({id,text:JSON.stringify({action,parent:receipt.parent,scope:receipt.scope,...fields})});
const signed=event('accept',receipt.acceptance.id);
const model=await workingAccess(report,spec,parent,[signed]);
const {ship,study,net,runs,walks,areas,s,checks}=model;
const get=id=>runs.find(q=>q.id===id);
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);

test('archived assembly verifies signed parents independently of new paper observations',async()=>{
  const {receipt}=await verifyStudy(model);
  assert.equal(receipt.decisions.length,43);
  await assert.rejects(verifyStudy(model,{...receipt,decisions:receipt.decisions.slice(1)}),/Incomplete/);
  await assert.rejects(verifyStudy({...model,scope:'different'}),/changed/);
  const q=model.observed.find(q=>q.id==='fire-p'),m=q.readings[1];
  assert.equal(m.supersedes,get(q.id).readings[1]);
  assert.equal(q.c,get(q.id).c);
  assert.deepEqual(m.raw[0],[7202.5,370.5]);
  assert.deepEqual(m.raw[2],[7280,410]);
  near(m.native[0][1],9472,.2);near(m.native[2][1],9525,.4);
  near(m.gap,.2114,.001);
  assert.ok(m.shift<.05);
});

test('plans step through physical decks, keeping alternate sources distinct from readings',()=>{
  const sheets=planSheets(s.maps);
  assert.equal(sheets.length,15);
  assert.equal(adjacent(sheets,'nara-c',1),'nara-b');
  assert.equal(adjacent(sheets,'nara-c',-1),'D');
  assert.equal(adjacent(sheets,'C',1),'B');
  assert.equal(adjacent(sheets,'nara-boat',1),undefined);
  assert.equal(adjacent(sheets,'tankTop',-1),undefined);
  assert.equal(thirdPlan(sheets,get('second-g')),'E');
  for(const q of runs){
    assert.ok(sheets.includes(thirdPlan(sheets,q)));
    assert.ok(!q.readings.some(m=>m.sheet===thirdPlan(sheets,q)));
    for(const sheet of sheets){
      const view=planView(q,sheet),m=q.readings.find(r=>r.sheet===sheet);
      assert.deepEqual(view.at,[q.x,q.y]);
      const map=s.maps[sheet],xy=map.world(map.pixel(view.at));
      assert.ok(xy&&Math.hypot(xy[0]-q.x,xy[1]-q.y)<.002,q.id+' '+sheet);
      if(m){
        assert.ok(!view.context);
        assert.deepEqual(view.marks[0].p.slice(0,-1),m.trace??m.p);
      }else{
        assert.ok(view.context&&view.marks.every(mark=>mark.ref));
        assert.deepEqual(view.marks[0].p.slice(0,-1),q.corners);
      }
    }
  }
});

test('working access requires the exact accepted study and a live deck parent',async()=>{
  assert.equal(receipt.observations.length,13);
  for(const notes of [[],[event('accept')],[signed,event('flag')],[signed,event('reopen')]])
    assert.throws(()=>verifyAcceptance(notes,receipt.scope),/changed or reopened/);
  assert.throws(()=>verifyAcceptance([signed],'other'),/changed or reopened/);
  await assert.rejects(workingAccess(report,spec,{...parent,promoted:false},[signed]),/published deck/);
  assert.deepEqual(acceptedDecks().cuts,acceptedDecks().cuts.filter(c=>!get(c.name)));
  assert.ok(!report.climbs.some(c=>get(c.name)));
  assert.ok(ship.cuts.some(c=>c.name==='Squash court')&&ship.cuts.some(c=>c.name==='Turbine'&&c.deck==='boat'));
  assert.equal(net.cells.length,study.net.cells.length);
  assert.deepEqual(net.routes.slice(0,study.net.routes.length),study.net.routes);
});
test('all 43 flights, including the seven edge ladders, have supported ends and fully clear openings',()=>{
  assert.equal(runs.length,43);
  assert.equal(net.routes.length,70);
  assert.equal(runs.filter(q=>q.edge).length,7);
  assert.equal(runs.reduce((n,q)=>n+q.c.flights[0].treads.length,0),545);
  assert.deepEqual(model.conflicts,[]);
  assert.deepEqual(ship.issues,[]);
  assert.equal(ship.contacts.length,study.ship.contacts.length+2*runs.length);
  assert.ok(ship.contacts.every(c=>c.gap<.001));
  assert.ok(checks.every(c=>c.overlap===0&&(c.min==null||c.min>2)));
  assert.ok(model.samples.every(c=>!c.missing&&!c.blocked));
  const floor=d=>ship.floors.find(f=>f.d===d);
  for(const q of runs){
    assert.ok(q.route&&q.approaches.length===2&&q.approaches.every(p=>p.clear));
    assert.equal(floor(q.to).holes.some(c=>c.name===q.id),!q.edge);
    const {start,finish,treads}=q.c.flights[0];
    near(Math.hypot(...start.map((x,j)=>x-finish[j])),q.length);
    near(treads.reduce((n,t)=>n+planArea(t.polygon),0),q.width*q.length);
    near(treads.at(-1).z+q.riser,q.c.top);
    assert.equal(treads.length,q.count-1);
    for(const p of q.approaches){
      const fit=footprint(surfaceIndex(net.cells.filter(c=>c.d===p.d).flatMap(c=>c.faces)),p.p,q.id);
      near(fit.covered,.6*q.width);
    }
  }
  near(areas.reduce((n,a)=>n+a.removed,0),89.8835);
  for(const a of areas)near(a.before+a.shellDelta-a.removed,a.after);
});
test('same strip in both fits, no local control, no duplicated passage, court or baggage flight',()=>{
  for(const q of runs){
    assert.equal(q.readings.length,2);
    for(const m of q.readings){
      assert.ok([m.shift,m.before,m.gap,...m.native.flat(),...m.prior.flat()].every(Number.isFinite));
      for(const [i,p] of m.p.entries()){
        const [x,y]=s.maps[m.sheet].pixel(p);
        assert.ok(Math.hypot(x-m.raw[i][0],y-m.raw[i][1])<.016);
      }
    }
  }
  assert.ok(Object.keys(questions).every(get));
  assert.equal(model.remaining.length,9);
  assert.ok(['baggage','dining','port-bank','cross-m'].every(id=>model.remaining.some(i=>i.id===id)));
  assert.equal(runs.filter(q=>q.group==='Promenade'&&q.from==='F').length,1);
  assert.equal(runs.filter(q=>q.key==='open-p').length,2);
  assert.ok(get('gallery').b<study.wall('D','F'));
  near(get('bridge-aft-p').y,-get('bridge-aft-s').y);
  near(get('bridge-low-0').a-get('bridge-up-0').b,1.21);
});
test('connected cutaways retain complete rises, landings and approaches throughout an orbit',()=>{
  const aft=get('second-g'),full=accessFrame(model,aft,true);
  assert.deepEqual(full.range,['G','F','E']);
  const upper=full.rises.find(c=>c.name==='aftSecond');
  assert.equal(upper.flights.length,2);
  assert.ok(upper.landing.length&&full.returnView);
  assert.deepEqual(accessFrame(model,aft,false).range,['G','F']);
  for(const q of runs)for(const stack of [false,true]){
    const {x,y,z,dx,dy,size,rises}=accessFrame(model,q,stack);
    const inside=([a,b],h)=>{
      assert.ok(Math.abs(a-x)<dx&&Math.abs(b-y)<dy,q.id+' clip planes');
      assert.ok(Math.hypot(a-x,b-y,h-z)<size/2,q.id+' orbit');
    };
    for(const t of stack?connectedFlights(runs,q):[q]){
      assert.ok(rises.includes(t.c));
      for(const p of [...t.approaches,...(t.reverse?.approaches??[])])
        for(const pt of p.p)inside(pt,p.d===t.from?t.c.bottom:t.c.top);
    }
    for(const c of rises){
      for(const f of c.flights)for(const t of f.treads)for(const pt of t.polygon)inside(pt,t.z);
      for(const pt of c.landing??[])inside(pt,c.z);
    }
  }
});
test('opposite rises expose conflicts with the published return, a stacked tread and transverse walls',()=>{
  const aft=get('second-g');
  near(aft.head,3.28432,.001);near(aft.reverse.head,1.43384,.001);
  for(const id of ['second-g','wing-1','wing-2','court-side','open-f','stores-o','stewards-boat']){
    assert.equal(assessment(get(id),false).blocked,false);
    assert.equal(assessment(get(id),true).blocked,true);
  }
  assert.equal(assessment(get('mail-f'),true).blocked,false);
  assert.ok(crossesRun([0,0],[5,0],{a:1,b:2,lo:-1,hi:1}));
  assert.ok(!crossesRun([0,1],[5,1],{a:1,b:2,lo:-1,hi:1}));
});
test('the five service rises share one axis and six complete approach bands clear the recalculated E floor',()=>{
  const bank=runs.filter(q=>q.key==='stewards');
  assert.equal(bank.length,5);
  for(const q of bank){
    assert.deepEqual(q.corners,bank[0].corners);
    assert.ok(q.across&&q.c.flights[0].start[1]>q.c.flights[0].finish[1]);
    const rim=ship.cuts.find(c=>c.deck===q.from&&c.name==='Uptake 3');
    assert.ok(q.b<rim.a);
  }
  assert.equal(walks.length,18);
  assert.equal(walks.filter(w=>w.d==='E'&&w.id.startsWith('Boiler room')).length,6);
  assert.ok(walks.every(w=>w.clear&&w.width===.70&&w.parts.every(p=>p.loss<1e-6)));
  assert.equal(study.links.filter(l=>l.traversable).length,0);
});
test('changed parents move dependent landings, fixed sizes survive and impossible fits fail',()=>{
  const moved={...study,wall:(id,d)=>study.wall(id,d)+(id==='D'?.08:0)};
  const next=accessRuns(s,moved,report);
  const old=get('bridge-up-0'),q=next.find(i=>i.id===old.id);
  near(q.x-old.x,.08);
  near(q.length,old.length);
  assert.deepEqual(q.readings[0].raw,old.readings[0].raw);
  const revised=flight(ship,q);
  assert.equal(revised.flights[0].treads.length,old.count-1);
  near(revised.flights[0].start[0]-old.c.flights[0].start[0],.08);
  assert.throws(()=>flight(ship,{...q,a:q.b}),/bridge-up-0.*XY/);
  assert.throws(()=>flight(ship,{...q,from:q.to,to:q.from}),/bridge-up-0.*Z/);
  assert.throws(()=>accessAssembly(s,study,report,[q,q]),/Duplicate/);
  assert.throws(()=>accessAssembly(s,study,report,[{...q,edge:true}]),/coverage/);
});
test('working notes, flags and approval are scoped separately from the accepted inventory',()=>{
  const events=[],read=()=>notebook(events,'p','v',['x']);
  const append=(action,id='x',rest={})=>events.push(event(action,String(events.length),{id,parent:'p',scope:'v',unit:'access',...rest}));
  append('yes','x',{scope:'old'});append('yes','x',{unit:'interdeck'});
  assert.equal(read().done('x'),false);
  append('yes');append('accept');assert.ok(read().accepted);
  append('flag','other');assert.ok(!read().accepted);
  append('resolve','other',{ref:'4'});assert.ok(!read().accepted);
  append('accept');assert.ok(read().accepted);
  append('reopen');assert.ok(!read().accepted);
  const old=[event('yes','earlier',{id:'x',unit:'access',scope:'old',parent:'p',fingerprint:'same'})];
  assert.ok(notebook(old,'p','v',['x'],{x:'same'}).done('x'));
  assert.ok(!notebook(old,'p','v',['x'],{x:'changed'}).done('x'));
});
test('working export carries geometry, published contacts and unresolved readings separately',()=>{
  const out=JSON.parse(JSON.stringify(accessExport(model)));
  assert.equal(out.publication,false);
  assert.equal(out.scope,model.scope);
  assert.ok(out.documentaryLinks.every(l=>!l.traversable));
  assert.equal(out.parents.cells.length,net.cells.length);
  for(const q of out.proposals)assert.deepEqual(out.climbs[q.climb],get(q.id).c);
  assert.equal(out.remaining.length,9);
});
