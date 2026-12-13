import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acceptedDecks} from '../alignment/published-envelope.mjs';
import {currentFrame} from '../alignment/published-electric.mjs';
import report from '../data/evidence/envelope.json' with {type:'json'};
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import decision from '../data/accepted/interdeck.json' with {type:'json'};
import {survey} from '../src/ship/interdeckSurvey.js';
import {notebookScope} from '../src/review/interdeckFeedback.js';
import {escapeStudy,upperDivisions} from '../src/ship/escapeStudy.js';
import {cards,fitViews} from '../src/review/escapeCases.js';
import {escapeFits} from '../src/ship/escapeFits.js';
import {divisions} from '../src/ship/bays.js';

const ship=acceptedDecks(),s=survey(ship,report,spec);
const journal=await notebookScope(spec.structuralReadings.envelope.approval,s);
const parent=journal.identity('tower'),study=escapeStudy(s,report,parent);
const get=id=>study.cases.find(i=>i.id===id);
test('all five bays and six escape groups descend from the accepted inventory',()=>{
  assert.deepEqual(study.cases.map(c=>c.id).sort(),[...decision.unassignedStartsFtoE,...decision.openEscapePaths].sort());
  assert.throws(()=>escapeStudy(s,report,{...parent,scope:'other'}),/Parent changed/);
  const items=cards(study);
  assert.equal(items.length,11);
  for(const c of items){
    assert.match(c.question,/\?$/);
    for(const g of c.groups){
      assert.equal(g.panels.length,2);
      for(const p of g.panels){
        assert.ok(p.sheet==='plateVI'||s.maps[p.sheet]);
        assert.ok(p.width>0&&p.marks.some(m=>!m.ref));
        assert.ok([...p.at,...p.marks.flatMap(m=>m.p.flat())].every(Number.isFinite));
      }
    }
  }
});
test('trial steps leave the lower tunnel, accepted contacts, areas and stair ends in place',()=>{
  const ref=(d,w)=>divisions(d).find(v=>v.id===w).x;
  assert.equal(study.wall('B','orlop'),ref('orlop','B'));
  assert.equal(study.wall('A','lowerOrlop'),ref('lowerOrlop','A'));
  assert.equal(study.wall('B','D'),ref('D','B'));
  assert.ok(get('B-A').maxError<.07);
  assert.ok(get('B-A').clearance>.89);
  assert.ok(get('A-bow').maxError>.48);
  for(const d of ['G','F','E']){
    const cell=study.net.cells.find(c=>c.id==='B-A/'+d);
    assert.equal(cell.holes.filter(h=>h.name.startsWith('engineer bow')).length,2);
    assert.ok(!s.net.cells.find(c=>c.id===cell.id).holes.some(h=>h.name.startsWith('engineer bow')));
  }
  for(const {d} of ship.floors){
    const area=net=>net.cells.filter(c=>c.d===d).reduce((n,c)=>n+c.area,0);
    assert.ok(Math.abs(area(study.net)-area(s.preview.net))<1e-5);
  }
  assert.deepEqual(study.net.routes,s.preview.net.routes);
  assert.deepEqual(study.ship.contacts,s.preview.ship.contacts);
  assert.deepEqual(ship.cuts,acceptedDecks().cuts);
});
test('upper returns follow their parents and an impossible B location stops the study',()=>{
  const frame=delta=>({station:id=>currentFrame.station(id)+(id==='B'?delta:0)});
  assert.ok(Math.abs(upperDivisions('F',frame(.25)).find(w=>w.id==='B').x-study.wall('B')-.25)<1e-6);
  assert.throws(()=>escapeStudy(s,report,parent,frame(1.2)),/Escape study.*B.*X/);
});
test('opposing runs hit H, D has separate rail and tread constraints',()=>{
  const h=get('H-G'),d=get('E-D');
  assert.equal(h.width,6.096);
  assert.ok(h.approaches.every(a=>a.supported));
  assert.deepEqual(h.approaches.map(a=>a.bay),['J-H','H-G']);
  assert.ok(h.clashes.length===2&&h.clashes.every(c=>c.fraction>0&&c.fraction<1));
  assert.ok(d.margins.every(m=>m>0)&&d.approaches.every(Boolean));
  assert.ok(d.reverseMargin<0&&d.railGap<0&&d.observedMargins[1]>.22&&d.shift>.35);
  assert.ok(get('stern-P').drift>1.6);
});
test('each boiler room has one E witness and independent Boat and working passage endpoints',()=>{
  const boilers=study.cases.filter(c=>c.routes),routes=boilers.flatMap(c=>c.routes);
  assert.deepEqual(routes.map(q=>q.room),[1,2,3,4,5,6]);
  for(const q of routes){
    assert.ok(q.floor&&Math.abs(q.gap)<.04&&q.overlap>0);
    assert.equal(q.slices.length,8);
    assert.deepEqual(study.links.filter(l=>l.from==='Boiler room '+q.room).map(l=>l.to),['Boat','E passage']);
    assert.ok(q.walk.segments.slice(0,2).every(p=>!p.missing&&!p.crosses.length));
    assert.ok(q.walk.segments[2].missing>0);
    assert.ok(q.alternate.segments.every(p=>!p.missing&&!p.crosses.length));
  }
  assert.deepEqual(boilers.map(c=>c.detail.length),[4,0,0]);
  assert.ok(boilers[0].detail.every(q=>q.top>q.bottom));
});
test('source contours round-trip to the strip, with one model per feature and signed gaps for both fits',()=>{
  for(const [id,fit] of Object.entries(study.fits)){
    const views=fitViews(cards(study).find(c=>c.id===id),fit);
    const [left,right]=views.groups[0].panels;
    assert.deepEqual(left.projection,right.projection);
    assert.notDeepEqual(left.marks,right.marks);
    for(const [j,r] of fit.readings.entries()){
      const panel=views.groups[0].panels[j];
      for(const m of r.points){
        const p=s.maps[r.sheet].pixel(m.p);
        assert.ok(Math.hypot(p[0]-m.raw[0],p[1]-m.raw[1])<.016);
        assert.ok(panel.marks.some(q=>q.p.includes(m.p)));
        assert.ok(m.native.every(Number.isFinite));
      }
      assert.ok(r.errors.every(e=>Number.isFinite(e.delta)&&Number.isFinite(e.prior)));
    }
  }
});
test('rail frame follows D, independently of fixed paper sightings and the final tread',()=>{
  const f=study.fits['E-D'],bank=get('E-D');
  assert.ok(f.overhang>.04&&f.overhang<.06);
  assert.ok(f.readings.every(r=>Math.abs(r.errors[1].delta)<.03));
  assert.ok(f.readings[0].errors[3].delta>.15&&f.readings[1].errors[3].delta<-.26);
  assert.ok(f.nearby[1].p[1]-f.nearby[2].p[1]<.16);
  assert.equal(f.model[6][0],bank.band[1]);
  const frame={station:id=>currentFrame.station(id)+(id==='D'?.15:0)};
  const moved=escapeStudy(s,report,parent,frame).fits['E-D'];
  assert.deepEqual(moved.readings[0].points,f.readings[0].points);
  for(const [j,p] of f.model.entries())assert.ok(Math.abs(moved.model[j][0]-p[0]-.15)<1e-6);
  assert.throws(()=>escapeFits([{...bank,band:[bank.x,bank.x+5]}],study.ship),/Port bank.*XY/);
});
test('Boat fit keeps the profile and stair clearance independent of both observed pockets',()=>{
  const f=study.fits.Turbine;
  assert.deepEqual(f.model,study.ship.cuts.find(c=>c.deck==='boat'&&c.name==='Turbine').outline);
  assert.deepEqual(f.readings.map(r=>Math.round(r.errors[1].delta*100)),[33,25]);
  assert.deepEqual(f.readings.map(r=>Math.round(r.errors[1].prior*100)),[15,12]);
  assert.deepEqual(f.readings[0].points[0].raw,[2637,567]);
  assert.equal(f.readings[1].points[3].raw[1],440);
  assert.ok(f.clearance>.10&&f.intrusions.every(x=>x>.05));
  assert.ok(Math.abs(f.profileGap)<.06&&f.checks.find(c=>c.deck==='B').delta<.01);
});
test('published turbine stops at D, tunnel sightings never generate a traversable link',()=>{
  assert.equal(study.links.length,20);
  assert.ok(study.links.every(l=>!l.traversable));
  assert.ok(!get('Turbine').published.includes('C'));
  for(const id of ['Turbine','engine casing']){
    const c=get(id);assert.equal(c.rings.length,8);assert.ok(c.b>c.a);
  }
  const [o,n,d]=get('Firemen’s passage').trunks;
  assert.deepEqual([o,n,d].map(t=>t.marks.length),[4,4,3]);
  assert.ok(o.maxX<.03&&n.maxX<.13&&d.spread>.7);
  assert.deepEqual(d.support,[false,true,true]);
  assert.ok(study.links.some(l=>l.to==='Steering gear house'));
});
