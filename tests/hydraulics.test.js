import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,MeshBasicMaterial,Raycaster,Vector3,DoubleSide} from 'three';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {hydroHull} from '../src/ship/floodHydro.js';
import {floodLayout,clearFraction} from '../src/ship/floodDoors.js';
import {hydraulicMap} from '../src/walk/hydraulicMap.js';
import {hydraulicRun,atTime,hydraulicInput} from '../src/ship/hydraulicRun.js';
import {ledger,upstream} from '../src/walk/waterInspector.js';
import {waterMesh} from '../src/walk/shipWater.js';
import {floodField} from '../src/walk/floodField.js';

const {model,panels}=await compileWalk(spec);
const hull=hydroHull({layout:floodLayout(model,panels)});
const map=hydraulicMap(model,panels,hull);
const {cells,links,faces,gates}=map;
const run=hydraulicRun(hull,map,{limit:3600});
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const room=(id,m=map)=>[...new Set(m.faces.filter(f=>f.room?.id===id).map(f=>f.cell.i))];
const gate=links.find(e=>e.gate?.ref==='E'&&e.d==='tankTop');
const berth='g-forward-CB-16';

test('only designated breaches and exposed edges face the sea, every plate has its full aperture',()=>{
  assert.equal(map.decks.size,11);
  assert.equal(gates.length,32);
  assert.deepEqual(map.issues,[]);
  assert.ok(faces.length>cells.length&&cells.length>5000);
  assert.equal(links.filter(e=>e.kind==='breach').length,6);
  for(const e of links){
    assert.ok(e.a!==e.b&&e.width>0&&Number.isFinite(e.sill));
    if(e.a<0)assert.ok(e.kind==='rim'||e.kind==='breach');
    else if(e.vertical)assert.notEqual(cells[e.a].d,cells[e.b].d);
    else assert.equal(cells[e.a].d,cells[e.b].d);
    if(e.kind==='cargo'){
      const hatch=model.cargo.hatches.find(t=>t.path===e.d+'/'+e.label);
      assert.ok(hatch&&!hatch.upper&&e.lid);
    }
  }
  for(const g of gates)near(links.filter(e=>e.gate===g).reduce((s,e)=>s+e.width,0),g.width);
});

test('every first arrival traces back in time to an actual sea opening',()=>{
  assert.ok(run.active.length>200);
  for(const i of run.active){
    const chain=upstream(map,run,i);
    assert.equal(chain.at(-1)?.i,i);
    assert.equal(chain[0].edge.a,-1);
    assert.ok(map.audit.reached.has(i));
    assert.equal(atTime(run,run.birth[i]-1).load(i),0);
  }
  const first=id=>Math.min(...room(id).map(i=>run.birth[i]));
  assert.ok(first('orlop-mail')<first('g-post-office'));
  const chain=upstream(map,run,room(berth).sort((a,b)=>run.birth[a]-run.birth[b])[0]);
  assert.equal(chain.at(-1).edge.kind,'door');
  assert.equal(chain.at(-1).edge.door.owner.id,berth);
});

test('transfers balance for individual cells, the hull and the replay ledger',()=>{
  assert.ok(run.peakError<1e-7);
  assert.ok(run.frames.at(-1).sx>0&&run.frames.at(-1).d>run.frames[0].d);
  assert.ok(run.frames[30].sy<0);
  for(let t=1;t<=run.end;t+=17){
    const before=atTime(run,t-1),now=atTime(run,t);
    let sum=0;
    for(const i of run.active){
      const {incoming,outgoing,volume}=ledger(map,now,i);
      assert.ok(volume>=0&&volume<=cells[i].cap+.0001);
      near(volume-before.load(i),incoming-outgoing,.00006);
      sum+=volume;
    }
    near(sum,now.v,.002);near(now.v-before.v,now.rate);
    near(now.volumes.reduce((a,b)=>a+b,0),now.v);
  }
  assert.ok(links.some(e=>e.kind==='floor'&&run.total[e.i]<0));
});

test('seating E separates wet and dry sides, the later bunker failure has a distinct route',()=>{
  const g=run.gates[gates.indexOf(gate.gate)];
  const p=atTime(run,600);
  assert.equal(clearFraction(g,600),0);
  assert.ok(p.load(gate.b)>0);
  assert.equal(p.load(gate.a),0);
  assert.equal(g.exchange,0);
  const port=links.find(e=>e.burst);
  const t=run.burst[port.i];
  assert.ok(t>3000&&t<3600);
  assert.equal(atTime(run,t-1).discharge(port.i),0);
  assert.ok(atTime(run,t).discharge(port.i)>0);
  assert.equal(run.parent[port.b],port.i);
});

test('sealing the only cabin threshold keeps every floor cell dry beside a flooded passage',()=>{
  const closed=hydraulicMap(model,panels,hull,'ship',{sealed:new Set([berth])});
  const trial=hydraulicRun(hull,closed,{limit:1300});
  const ids=room(berth,closed);
  assert.ok(ids.length>0&&room(berth).every(i=>run.birth[i]<1300));
  assert.ok(ids.every(i=>trial.birth[i]===Infinity&&!closed.audit.reached.has(i)));
  const e=links.find(e=>e.door?.owner.id===berth);
  assert.ok(atTime(trial,1300).load(ids.includes(e.a)?e.b:e.a)>0);
  const shut=hydraulicMap(model,panels,hull,'ship',{shut:new Set([berth])});
  const gap=shut.links.find(e=>e.door?.owner.id===berth);
  assert.equal(gap.kind,'gap');
  assert.ok(gap.h>=0&&gap.h<e.h*.05);
});

test('triangulated wet fronts begin at the aperture, conserve the load and survive seeking',()=>{
  const field=floodField(map,run);
  const ordered=room(berth).sort((a,b)=>run.birth[a]-run.birth[b]);
  const i=ordered[0],start=run.birth[i];
  function sample(t){
    const p=atTime(run,t);field.seek(p);
    const patch=field.state(i,true);
    near(patch.nodes.reduce((n,k)=>n+k.depth*k.w,0),p.load(i),1e-7);
    return patch.nodes.map(k=>k.depth);
  }
  const first=sample(start-.45);
  assert.ok(first.some(h=>h>0)&&first.some(h=>h===0));
  const later=sample(start+35);
  assert.ok(later.filter(h=>h>0).length>first.filter(h=>h>0).length);
  assert.deepEqual(sample(start-.45),first);
  field.seek(atTime(run,0));assert.equal(field.state(i,true),null);
});

test('drawn water and depth sampling stop at the same closed steel plate',()=>{
  const {x,y,sill}=gate;
  const field=floodField(map,run),sim={pose:atTime(run,600)};
  field.seek(sim.pose);
  const view={state:{mode:'walk',cut:'tankTop'},camera:{position:{x,y:sill+1.5,z:-y}}};
  const skin=waterMesh(view,map,run,sim,field);
  const mesh=new Mesh(skin.geometry,new MeshBasicMaterial({side:DoubleSide}));
  for(const camera of [x,40,x+4]){
    view.camera.position.x=camera;skin.update();
    for(const u of [x-.14,x+.14]){
      assert.equal(field.water('tankTop',u,y,sill)>sill,u>x);
      if(camera===40)continue;
      const ray=new Raycaster(new Vector3(u,y,sill+4),new Vector3(0,0,-1));
      assert.equal(ray.intersectObject(mesh).some(h=>h.point.z>sill),u>x);
    }
  }
  mesh.material.dispose();skin.geometry.dispose();
});

test('worker input is transferable, a half-step solve retains early mass and trim',()=>{
  const input=structuredClone(hydraulicInput(hull,map));
  const half=hydraulicRun(...input,{limit:1800,dt:.5});
  assert.ok(half.peakError<1e-7);
  for(const t of [300,600,1200,1800]){
    const a=atTime(run,t),b=atTime(half,t);
    near(a.v/b.v,1,.025);near(a.sx,b.sx,.001);
  }
});
