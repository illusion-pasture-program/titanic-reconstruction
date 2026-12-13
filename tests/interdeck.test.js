import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acceptedDecks} from '../alignment/published-envelope.mjs';
import report from '../data/evidence/envelope.json' with {type:'json'};
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {levels} from '../src/ship/envelope.js';
import {survey} from '../src/ship/interdeckSurvey.js';
import {courtLimits,trial} from '../src/ship/interdeckTrial.js';
import {wellLadders} from '../src/ship/wellLadders.js';
import {notebookScope,followUp} from '../src/review/interdeckFeedback.js';
import {surfaceAt,planArea} from '../src/ship/bays.js';

const ship=acceptedDecks(),s=survey(ship,report,spec),get=id=>s.items.get(id);
test('C return, stair and 3D walls use the same geometry without moving D',()=>{
  const {tower,ship:model,spiral}=s.preview;
  const [D,C]=tower;
  assert.deepEqual(D.corner,ship.cuts.find(c=>c.name==='Turbine'&&c.deck==='D').corner);
  const pockets=get('tower').pockets.filter(p=>p.sheet.startsWith('nara-'));
  const c=pockets.find(p=>p.sheet==='nara-c');
  assert.ok(c.wallError<.01&&c.axisError<.16);
  assert.ok(Math.abs(C.corner.x-D.corner.x+.36)<1e-6);
  for(const j of [0,1]){
    const mean=pockets.reduce((n,p)=>n+p.hub.p[0][j],0)/pockets.length;
    assert.ok(Math.abs(spiral.centre[j]-mean)<.005);
  }
  const shafts=model.cuts.filter(c=>c.name===spiral.name);
  assert.equal(shafts.length,4);
  for(const cut of shafts)assert.deepEqual(cut.outline,get('tower').shaft);
  for(const span of model.spans.filter(t=>t.trial&&t.name==='Turbine'&&[t.from,t.to].includes('C'))){
    assert.deepEqual(span.walls[3][span.from==='C'?0:3].slice(0,2),C.outline[3]);
  }
  const cuts=report.cuts.map(c=>c.name==='Turbine'&&c.deck==='D'?{...c,corner:{...c.corner,x:80}}:c);
  assert.throws(()=>trial({...report,cuts}),/Turbine/);
});
test('court projection follows the compiled E surface and both original profiles rise',()=>{
  const {profile,checks}=get('court'),e=profile.E;
  assert.equal(e[0][0],s.preview.court.cut.a);
  assert.equal(e.at(-1)[0],s.preview.court.cut.b);
  const rise=e.at(-1)[1]-e[0][1];
  assert.ok(Math.abs(rise-.23411)<.0001);
  for(const [x,z] of e){
    const strip=ship.floors.find(f=>f.d==='E').strips.find(t=>x>=t.a&&x<=t.b);
    assert.equal(z,strip.z(x,0));
  }
  assert.deepEqual(checks.map(c=>Math.round(c.rise*100)),[29,18]);
  for(const {sheet} of checks){
    const map=s.maps[sheet];
    assert.ok(map.pixel(e[0])[1]-map.pixel(e.at(-1))[1]>4);
  }
});
test('G access is settled separately from flight geometry and the remaining checks',()=>{
  assert.deepEqual(followUp,['tower','court']);
  const {parent,from,to,geometry}=get('second-g').connection;
  assert.deepEqual([parent,from,to,geometry],['aftSecond','F','G',null]);
  assert.equal(get('second-g').status,'Access accepted');
  assert.ok(!s.preview.ship.cuts.some(c=>c.name===parent&&c.deck==='G'));
});
test('review carries forward answers without approving a changed placement or batch',async()=>{
  const receipt=spec.structuralReadings.envelope.approval;
  const current=await notebookScope(receipt,s);
  const legacy='d613575ffa7069db88ab86ad1bfad46b9cbbd252f97b601dc30bfd0604a1cb3a';
  const event=(id,action,identity={scope:legacy})=>({text:JSON.stringify({...identity,id,action})});
  const rows=[event('bridge-fore','agree'),event('bridge-aft-p','agree'),event('restaurant','agree'),
    event('tower','comment'),event('tower','accept')];
  assert.deepEqual(current.parse(rows).map(e=>e.action),['agree','route','route','comment']);
  const changed=await notebookScope(receipt,{...s,list:s.list.map(i=>i.id==='tower'?{...i,why:'Revised'}:i)});
  const more=[event('tower','agree',current.identity('tower')),event('tower','comment',current.identity('tower')),
    event('court','agree',current.identity('court')),event('court','accept',current.identity('court'))];
  assert.deepEqual(changed.parse(more).map(e=>[e.id,e.action]),[['tower','comment'],['court','agree']]);
});
test('every accepted cut, published rise and original stair lead is accounted for',()=>{
  const all=s.list.flatMap(i=>i.marks);
  assert.equal(all.filter(m=>m.role==='cut').length,ship.cuts.length);
  assert.equal(s.net.routes.length,report.climbs.length);
  assert.equal(s.leadCount,141);
  assert.equal(s.coverage.length,16);
  assert.deepEqual(s.coverage.filter(c=>!c.runs.length&&!c.possible.length).map(c=>c.bay),['stern-P','H-G','E-D','B-A','A-bow']);
  for(const i of s.list){
    assert.ok(i.decks.length&&i.decks.every(d=>levels.includes(d)));
    assert.ok(i.xy.every(Number.isFinite));
    for(const m of [...i.marks,...i.refs??[]]){
      if(m.role!=='reading')continue;
      const xy=s.maps[m.sheet].pixel(m.p[0]);
      assert.ok(Math.hypot(xy[0]-m.raw[0],xy[1]-m.raw[1])<.016,i.id);
    }
  }
});
test('distinguish offsets, passage ends, non-passenger marks and actual route gaps',()=>{
  for(const j of [0,1]){
    const low=get('bridge-low-'+j),high=get('bridge-up-'+j);
    assert.deepEqual(low.decks,['B','A']);
    assert.deepEqual(high.decks,['A','boat']);
    assert.ok(low.x-high.x>2.5);
  }
  assert.deepEqual(get('stewards').decks,['E','D','C','B','A','boat']);
  assert.ok(!get('aftSecond').decks.includes('G'));
  assert.deepEqual(get('second-g').decks,['G','F']);
  assert.ok(get('mail-f').xy[1]-get('mail-o').xy[1]>1);
  assert.ok(get('stores-e').xy[1]-get('stores-g').xy[1]>.7);
  assert.ok(get('hospital').delta>1.4);
  assert.equal(get('ash-Starboard').status,'Unplaced');
  assert.ok(get('recess').warnings.some(w=>w.includes('engine casing')));
});
test('trial leaves the accepted ship untouched, every existing landing attached, and the floor below the court intact',()=>{
  const {ship:model,court,net,tower}=s.preview;
  assert.equal(model.cuts.length,ship.cuts.length+5);
  assert.equal(model.links.length,ship.links.length+4);
  assert.deepEqual(model.issues,[]);
  // Cutting new mesh strips changes barycentric gap estimates by fractions
  // of a micron. Landing positions, heights and identities must stay exact.
  const anchors=a=>a.map(({gap,...contact})=>contact);
  assert.deepEqual(anchors(model.contacts),anchors(ship.contacts));
  model.contacts.forEach((c,j)=>assert.ok(Math.abs(c.gap-ship.contacts[j].gap)<1e-6));
  assert.deepEqual(net.routes,s.net.routes);
  assert.equal(model.spans.filter(t=>t.trial&&t.name==='Turbine').length,4);
  const {spiral}=s.preview;
  assert.deepEqual([spiral.from,spiral.to],['D','C']);
  assert.equal(spiral.walls.length,48);
  assert.ok(!model.cuts.some(c=>c.deck==='D'&&c.name===spiral.name));
  for(const [x,y,z] of [spiral.centre,...spiral.base]){
    assert.ok(net.cells.some(c=>c.d==='D'&&surfaceAt(c,x,y)===z));
  }
  assert.deepEqual(tower.map(c=>c.deck),['D','C','B','A','boat']);
  assert.equal(report.cuts.filter(c=>c.name==='Turbine').length,4);
  assert.ok(Math.abs(court.residual+.016034)<.00001);
  function floor(net,d,x,y){return net.cells.some(c=>c.d===d&&surfaceAt(c,x,y)!=null);}
  for(const d of ['C','B','A','boat']){
    assert.ok(floor(s.net,d,78,0));assert.ok(!floor(net,d,78,0));
    assert.ok(floor(net,d,79.95,2.1),'corner at '+d);
  }
  assert.ok(floor(s.net,'F',205,0));assert.ok(!floor(net,'F',205,0));assert.ok(floor(net,'G',205,0));
  const area=network=>network.cells.reduce((a,c)=>a+c.area,0);
  const removed=model.cuts.filter(c=>c.name==='Squash court'||tower.slice(1).includes(c)).reduce((a,c)=>a+planArea(c.outline),0);
  assert.ok(Math.abs(area(s.net)-area(net)-removed)<.001);
});
test('the preview follows a changed parent and reports impossible fits',()=>{
  const cuts=report.cuts.map(c=>c.name==='Turbine'&&c.deck==='D'?{...c,a:c.a+.1}:c);
  const other=trial({...report,cuts});
  for(const [i,c] of other.tower.entries())assert.ok(Math.abs(c.a-s.preview.tower[i].a-.1)<1e-6);
  assert.throws(()=>courtLimits(200,208),/Court/);
  assert.throws(()=>trial({...report,cuts:cuts.map(c=>c.name==='Turbine'&&c.deck==='D'?{...c,hi:28}:c)}),/Turbine/);
});
test('well deck runs meet a named B edge, and the mirrored pair retains both source differences',()=>{
  const runs=wellLadders(ship,s.net,s.maps);
  assert.equal(runs.length,7);
  for(const run of runs){
    const [low,high]=run.up;
    assert.ok(low[2]<high[2]);
    const edge=ship.floors.find(f=>f.d==='B').strips.find(t=>t.name===run.parent);
    assert.ok(high[0]===edge.a||high[0]===edge.b);
    assert.ok(run.width>.5&&run.length>1);
  }
  const starboard=get('bridge-aft-s').run;
  assert.equal(starboard.aligned,false);
  const port=get('bridge-aft-p').run;
  assert.ok(Math.abs(starboard.reads[0].y-starboard.reads[1].y)>1.49);
  assert.ok(Math.abs(starboard.y+10.596)<.002);
  assert.equal(starboard.y,-port.y);
  for(const k of ['width','length','topX','footX'])assert.equal(starboard[k],port[k]);
  for(const run of [port,starboard])for(const q of run.reads){
    assert.deepEqual(s.maps[q.sheet].world(q.raw),[q.lip,q.y]);
  }
  const move=dx=>({...ship,floors:ship.floors.map(f=>f.d!=='B'?f:{...f,
    strips:f.strips.map(t=>t.name!=='Bridge deck'?t:{...t,a:t.a+dx})})});
  const moved=wellLadders(move(.2),s.net,s.maps).find(q=>q.id===starboard.id);
  assert.ok(Math.abs(moved.footX-starboard.footX-.2)<.00001);
  assert.throws(()=>wellLadders(move(-10),s.net,s.maps),/Unsupported ladder end/);
});
