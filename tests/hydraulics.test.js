import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Mesh,MeshBasicMaterial,Raycaster,Vector3,DoubleSide} from 'three';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {floodLeaves,doorThrust} from '../src/walk/floodLeaves.js';
import {hydroHull} from '../src/ship/floodHydro.js';
import {floodLayout,clearFraction} from '../src/ship/floodDoors.js';
import {hydraulicMap} from '../src/walk/hydraulicMap.js';
import {hydraulicRun,atTime,hydraulicInput} from '../src/ship/hydraulicRun.js';
import {ledger,upstream} from '../src/walk/waterInspector.js';
import {promenadeGuards} from '../src/walk/core.js';
import {shipTime,bookmarkTime,dialMinutes} from '../src/ship/sinkingTimeline.js';
import {line,mid} from '../src/ship/floodHydro.js';
import {deckZ} from '../src/ship/hull.js';
import {waterMesh,deckContact} from '../src/walk/shipWater.js';
import {floodField} from '../src/walk/floodField.js';
import {liningBreadth} from '../src/walk/roomTrim.js';

const {model,panels}=await compileWalk(spec);
const hull=hydroHull({layout:floodLayout(model,panels)});
const map=hydraulicMap(model,panels,hull);
const {cells,links,faces,gates}=map;
const run=hydraulicRun(hull,map);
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
    if(e.a<0)assert.ok(['rim','breach','sidelight'].includes(e.kind));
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
  const half=hydraulicRun(...input,{limit:1800,dt:run.step/2});
  assert.ok(half.peakError<1e-7);
  for(const t of [300,600,1200,1500,1710,1799,1800]){
    const a=atTime(run,t),b=atTime(half,t);
    near(a.v/b.v,1,.025);near(a.sx,b.sx,.001);
  }
});

test('a listing stokehold wets the plate edge gradually without losing underfloor volume',()=>{
  // The upslope edge is partly awash at this load in the calibrated run.
  const field=floodField(map,run),pose=atTime(run,108);
  field.seek(pose);
  const tank=model.houses.tankTop;
  const view={state:{mode:'walk',cut:'tankTop'},camera:{position:{x:187.4,y:3.9,z:-2.6}}};
  const skin=waterMesh(view,map,run,{pose},field,tank.plant.plates);
  const cell=map.locate('tankTop',187.9,-2.8).cell;
  const before=pose.load(cell.i);
  skin.update();
  const {position:p,flow}=skin.geometry.attributes;
  let wet=0,dry=0;
  for(let i=0;i<p.count;i++){
    if(Math.abs(p.getX(i)-187.9)>.4||Math.abs(p.getY(i)+2)>.95)continue;
    const film=p.getZ(i)-tank.fire.floor;
    near(flow.getX(i),film);
    if(film>0)wet++;
    else dry++;
  }
  assert.ok(wet&&dry);
  near(pose.load(cell.i),before);
  skin.geometry.dispose();
});

test('the surface below the mail landing remains visible until the opening fills',()=>{
  const field=floodField(map,run),sim={};
  const view={state:{mode:'walk',cut:'G'},camera:{position:{x:208,y:11,z:5.2}}};
  const skin=waterMesh(view,map,run,sim,field);
  const mesh=new Mesh(skin.geometry,new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(new Vector3(205.1,-5.18,11),new Vector3(0,0,-1));
  let prior,previousLip;
  for(let i=0;i<192;i++){
    const t=1693+18*i/191;
    sim.pose=atTime(run,t);field.seek(sim.pose);skin.update();
    const level=skin.level(view.camera);
    assert.ok(level>9.7&&level<10.3,'reflection missing at '+t);
    if(prior)assert.ok(Math.abs(prior-level)<.04,'reflection step at '+t+' '+prior+' -> '+level);
    prior=level;
    if(i>=102){
      const lip=skin.water('G',206.32,-5.18,10.8);
      if(previousLip!=null)near(lip,previousLip,.01);
      previousLip=lip;
    }
    if(i>=123){
      // The aft end crosses the junction of two lower mail-room cells.
      // An exposed lower vertex used to poke 31 cm above its neighbour
      // for a few frames even though the centre ray stayed level.
      const p=skin.geometry.attributes.position,idx=skin.geometry.index;
      for(let j=0;j<skin.geometry.drawRange.count;j++){
        const k=idx.getX(j),x=p.getX(k),y=p.getY(k);
        if(x<203.96||x>204.25||y<-5.56||y>-4.8)continue;
        const z=p.getZ(k);
        if(z>9.7&&z<11)assert.ok(z<10.04,'mail stair spike '+z+' at '+t);
      }
    }
  }
  for(const t of [1689,1695,1698,1700,1701,1702,1703,1705,1708,1699]){
    sim.pose=atTime(run,t);field.seek(sim.pose);skin.update();
    const hit=ray.intersectObject(mesh).find(h=>h.point.z>9.6);
    assert.ok(hit,'missing surface at '+t);
    const flow=skin.geometry.attributes.flow;
    assert.ok([hit.face.a,hit.face.b,hit.face.c].some(j=>flow.getX(j)>.7),'shallow optical column at '+t);
  }
  mesh.material.dispose();skin.geometry.dispose();
});

test('the D service stair retains its optical column across both lower cells',()=>{
  const field=floodField(map,run),sim={};
  const view={state:{mode:'walk',cut:'D'},camera:{position:{x:198.43,y:18.78,z:4.97}}};
  const skin=waterMesh(view,map,run,sim,field);
  const mesh=new Mesh(skin.geometry,new MeshBasicMaterial({side:DoubleSide}));
  for(const t of [7901,7906,7910,7918,7925,7930,7945,7901]){
    sim.pose=atTime(run,t);field.seek(sim.pose);skin.update();
    for(const x of [195.82,197.03,197.92]){
      const ray=new Raycaster(new Vector3(x,-4.98,18.5),new Vector3(0,0,-1));
      const hit=ray.intersectObject(mesh).find(h=>h.point.z>17);
      assert.ok(hit,'missing water '+x+' at '+t);
      const flow=skin.geometry.attributes.flow;
      assert.ok([hit.face.a,hit.face.b,hit.face.c].every(k=>flow.getX(k)>1),'broken column '+x+' at '+t);
    }
  }
  mesh.material.dispose();skin.geometry.dispose();
});

test('G and D cabin inflow remains visible under a shut visual leaf',()=>{
  for(const [id,t] of [[berth,595],['cabin-d-7',8000]]){
    const leaves=floodLeaves(map),field=floodField(map,run,leaves);
    const e=links.find(e=>e.door?.owner.id===id),pose=atTime(run,t);
    field.seek(pose);
    assert.equal(leaves.fraction(e),0);
    const q=pose.discharge(e.i);
    assert.ok(Math.abs(q)>.0001);
    const view={state:{mode:'walk',cut:e.d},camera:{position:{x:e.x,y:e.sill+1,z:-e.y}}};
    const skin=waterMesh(view,map,run,{pose},field,[],leaves);
    skin.update();
    const {position,drift,flow}=skin.geometry.attributes;
    const wet=skin.geometry.index.array.subarray(0,skin.geometry.drawRange.count).some(i=>{
      const dx=position.getX(i)-e.x,dy=position.getY(i)-e.y;
      const along=(dx*e.nx+dy*e.ny)*Math.sign(q);
      return along>.02&&along<.2&&Math.abs(dy*e.nx-dx*e.ny)<e.width/2&&
        Math.abs(position.getZ(i)-e.sill)<.18&&flow.getX(i)>.002&&flow.getY(i)>.4&&
        (drift.getX(i)*e.nx-drift.getY(i)*e.ny)*Math.sign(q)>.01;
    });
    assert.ok(wet,id);
    assert.equal(pose.discharge(e.i),q);
    skin.geometry.dispose();
  }
});

test('the flooded mail stair meets both the landing and the bare side at a common level',()=>{
  const field=floodField(map,run),pose=atTime(run,1831.6101);
  field.seek(pose);
  const view={state:{mode:'walk',cut:'G'},camera:{position:{x:207.58,y:11.56,z:4.94}}};
  const skin=waterMesh(view,map,run,{pose},field);
  skin.update();
  const well=map.locate('G',205.1,-5.18).cell;
  const p=skin.geometry.attributes.position;
  assert.ok(well.rims.some(e=>e.nx)&&well.rims.some(e=>e.ny));
  const lip=well.rims.find(r=>r.nx),side=well.rims.find(r=>r.ny);
  const front=cells[lip.other],back=cells[side.other];
  assert.ok(field.state(well.i).level-field.state(front.i).level>.09);
  for(const e of well.rims){
    let count=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(z<10||z>11.5||Math.abs((x-e.x)*e.nx+(y-e.y)*e.ny)>.00002||
        Math.abs((x-e.x)*e.ny-(y-e.y)*e.nx)>e.width/2+.00002)continue;
      const u=(lip.x-x)/side.width;
      near(z,field.levelAt(front,x,y,0)*(1-u)+field.levelAt(back,x,y,0)*u,.00001);
      count++;
    }
    assert.ok(count>4);
  }
  const middle=skin.water('G',205.1,-5.18,10);
  assert.ok(middle<field.levelAt(well,205.1,-5.18,10)-.13);
  assert.equal(middle,field.water('G',205.1,-5.18,10));
  // A second stair opens at the opposite end, with a single surrounding pool.
  const other=map.locate('F',223.35,-5.25).cell;
  const rim=other.rims.find(r=>r.nx);
  near(skin.water('F',rim.x+.0001,rim.y,13),field.levelAt(cells[rim.other],rim.x+.0001,rim.y,0),.0001);
  skin.geometry.dispose();
});

test('the baggage leaf stays open under inward head only after approach, without changing the run',()=>{
  const leaves=floodLeaves(map),field=floodField(map,run,leaves);
  const t=[...map.held.keys()].find(t=>t.d==='G'&&Math.hypot(t.cx-209.38,t.cy+3.891)<.01);
  const edges=links.filter(e=>e.door===t.o);
  assert.equal(edges.length,2);
  const pose=atTime(run,1842.32);
  field.seek(pose);
  const before=edges.map(e=>pose.discharge(e.i));
  const force=doorThrust(t,edges,cells,field);
  assert.ok(force>70);
  near(doorThrust({...t,nx:-t.nx,ny:-t.ny},edges,cells,field),-force);
  const step=(dist,time,seconds=pose.time)=>leaves.update(field,seconds,'G',{
    position:{x:t.cx-dist,y:t.z+1.62,z:-t.cy},rotation:{y:-Math.PI/2}
  },time);
  const initial=field.resolve();
  // A point three metres from the baggage door is already in range
  // of neighbouring leaves. Test the deck change away from all doors.
  for(const d of ['F','G']){
    leaves.update(field,pose.time,d,{position:{x:300,y:12,z:0},rotation:{y:0}},0);
    assert.ok(initial===field.resolve(),'changing deck alone cannot rebuild the water');
  }
  step(3,0);
  const beforeApproach=field.resolve();
  assert.equal(leaves.fraction(edges[0]),0);
  assert.ok(leaves.blocked.includes(t));
  step(1.25,.05);
  assert.ok(beforeApproach!==field.resolve(),'a moving leaf must invalidate the common frame');
  assert.ok(leaves.fraction(edges[0])>0&&leaves.fraction(edges[0])<1);
  const view={state:{mode:'walk',cut:'G'},camera:{position:{x:210,y:11.56,z:4}}};
  const mesh=waterMesh(view,map,run,{pose},field,[],leaves);
  mesh.update();
  const pos=mesh.geometry.attributes.position;
  for(const y of [t.cy-t.width/2,t.cy+t.width/2]){
    const levels=[];
    for(let i=0;i<pos.count;i++){
      if(Math.abs(pos.getX(i)-t.cx)<.00002&&Math.abs(pos.getY(i)-y)<.00002&&Math.abs(pos.getZ(i)-t.low)<1)
        levels.push(pos.getZ(i));
    }
    assert.equal(levels.length,2);
    near(levels[0],levels[1],.00001);
  }
  mesh.geometry.dispose();
  step(.25,.1);
  for(let j=2;j<=14;j++)step(3,j/10);
  step(3,1.5,pose.time+3);
  assert.equal(leaves.fraction(edges[1]),1);
  assert.ok(!leaves.blocked.includes(t));
  assert.deepEqual(edges.map(e=>pose.discharge(e.i)),before);
  field.seek(atTime(run,0));
  step(3,2,0);
  assert.equal(leaves.positions.get(t),0);
  step(.25,2.1,0);
  for(let j=22;j<=34;j++)step(3,j/10,0);
  assert.equal(leaves.positions.get(t),0);
  assert.equal(map.held.get(t),1);
});

test('analogue dials and ship time agree through midnight, blackout and rewind',()=>{
  for(const t of [0,1199,1200,1693,9480,60]){
    const [h,m,s]=shipTime(t).split(':').map(Number);
    const lag=((h%12)*60+m+s/60-dialMinutes(t))*60;
    assert.ok(lag>=-1e-7&&lag<3);
  }
});

test('every second stays continuous in heave, fore and aft draft, pitch and list',()=>{
  const degrees=s=>Math.atan(s)*180/Math.PI;
  // Bounds catch visually abrupt steps. They never limit the solver.
  for(const [name,value,speed,acc] of [
    ['bow',f=>line(f,2*mid,0),.06,.008],
    ['stern',f=>line(f,0,0),.03,.004],
    ['midship',f=>f.d,.02,.004],
    ['pitch',f=>degrees(f.sx),.02,.005],
    ['list',f=>degrees(f.sy),.065,.015]
  ]){
    let prev=0;
    for(let t=1;t<=run.end;t++){
      const delta=value(run.frames[t])-value(run.frames[t-1]);
      assert.ok(Math.abs(delta)<speed&&Math.abs(delta-prev)<acc,name+' at '+t+' s, change '+delta);
      prev=delta;
    }
  }
  assert.ok(line(atTime(run,1845),2*mid,0)-line(atTime(run,1710),2*mid,0)<.7);
});

test('the ship clock cannot sink an intact hull or impose a list',()=>{
  const dry=hydraulicMap(model,panels,hull,'ship',{damage:{}});
  const still=hydraulicRun(hull,dry);
  assert.equal(still.end,run.end);
  for(const t of [1800,6000,8700,run.end]){
    const f=atTime(still,t);
    near(f.d,run.frames[0].d);near(f.sx,0);near(f.sy,0);near(f.v,0);
  }
  const shell=links.filter(e=>e.kind==='sidelight');
  assert.ok(shell.length>0&&shell.every(e=>e.d==='E'&&e.inferred&&e.a<0));
  for(const e of links.filter(e=>e.a<0&&Number.isFinite(run.arrivals[e.i]))){
    const f=atTime(run,run.arrivals[e.i]-run.step);
    // Allow for interpolation between the two saved frames.
    if(run.total[e.i]>0&&e.sill>line(f,e.x,e.y)+.04)
      assert.ok(f.load(e.b)>0,'dry opening above the sea '+e.i);
  }
  assert.ok(run.frames.at(-1).carried<run.frames.at(-1).v);
});

test('ship clock crosses midnight, preserves the earlier pins and stops at structural failure',()=>{
  assert.equal(run.end,9480);
  assert.equal(run.reason,'Structural failure');
  assert.deepEqual([0,1199,1200,9420,run.end].map(shipTime),
    ['23:40:00','23:59:59','00:00:00','02:17:00','02:18:00']);
  assert.equal(bookmarkTime(1939),1939);
  assert.ok(bookmarkTime(16633,run)>7500&&bookmarkTime(16832,run)<run.end);
  assert.ok(atTime(run,2400).sy<0&&atTime(run,6000).sy>0);
  assert.ok(run.frames.every(f=>Math.abs(f.sy)<=Math.tan(12*Math.PI/180)));
  const first=id=>Math.min(...room(id).map(i=>run.birth[i]));
  assert.ok(first('g-post-office')>=1500&&first('g-post-office')<=1800);
  const hatch=cells.filter(c=>c.d==='E'&&c.name==='No. 2 hatch');
  // The account concerns a cabin in the hold, not the hatch itself.
  assert.ok(hatch.length&&hatch.every(c=>atTime(run,3000).load(c.i)>0));
  assert.ok(Math.abs(first('boiler-room-4')-6000)<180);
  for(const n of [1,2,3])assert.ok(first('boiler-room-'+n)>6000);
  const sea=(minutes,x,y=0)=>line(atTime(run,minutes*60),x,y);
  assert.ok(sea(115,244)<deckZ('B',244)&&sea(145,244,5)>deckZ('B',244));
  // The centreline follows as the bow settles further.
  assert.ok(sea(146,244)>deckZ('B',244));
  assert.ok(sea(145,217)>deckZ('C',217));
  assert.ok(sea(153,207,10)>deckZ('A',207));
  assert.ok(sea(153,209)<deckZ('boat',209)&&sea(158,209)>deckZ('boat',209));
  assert.equal(atTime(run,9600).time,9480);
  assert.ok(sea(158,0)<deckZ('B',0));
  const control=hydraulicMap(model,panels,hull,'aft');
  assert.equal(hydraulicInput(hull,control)[1].historical,false);
  assert.ok(!control.links.some(e=>e.kind==='bilge'));
});

test('water reaches the port crane through the rim before covering the deck, in either view',()=>{
  const field=floodField(map,run),mask=deckContact(map,field);
  const {x,y,d}=model.cargo.gear.find(q=>q.kind==='crane'&&q.n===3&&q.y>0);
  const f=map.locate(d,x,y),bed=field.bedAt(f,x,y);
  const offset=Math.floor((x+12)*8)+2304*Math.floor((y+16)*8);
  // Probe the actual runout after the pumps have changed the approach.
  const spreading=run.birth[f.cell.i]+10;
  assert.ok(spreading>8490&&spreading<8700);
  for(const time of [8490,8609,spreading,9000,8490]){
    const p=atTime(run,time);field.seek(p);mask.update(p);
    assert.ok(line(p,x,y)>bed);
    const mark=mask.texture.image.data[offset];
    const level=field.water(d,x,y,bed);
    if(time===8490||time===8609){
      assert.equal(p.load(f.cell.i),0);assert.ok(level<0&&mark<0);
    }else if(time===spreading){
      assert.ok(level>bed&&level<line(p,x,y)-.1);
      near(level,line(p,x,y,mark),.002);
    }else{
      assert.equal(mark,0);near(level,line(p,x,y));
    }
  }
  mask.dispose();
});

test('rising water reaches the flared D deck lining on both sides of the bow',()=>{
  const field=floodField(map,run),sim={pose:atTime(run,6740)};
  const view={state:{mode:'walk',cut:'D'},camera:{position:{x:236,y:20,z:-3}}};
  field.seek(sim.pose);
  const skin=waterMesh(view,map,run,sim,field);
  skin.update();
  const mesh=new Mesh(skin.geometry,new MeshBasicMaterial({side:DoubleSide}));
  for(const side of [-1,1]){
    const x=238,bed=map.locate('D',x,side*5).bed;
    const z=field.water('D',x,side*5,bed);
    assert.ok(z>bed+.3,'water above sole '+side+' '+z);
    const y=side*(liningBreadth(x,z)-.08);
    const ray=new Raycaster(new Vector3(x,y,21.5),new Vector3(0,0,-1));
    assert.ok(ray.intersectObject(mesh).some(h=>Math.abs(h.point.z-z)<.24),'water missing at lining '+side);
  }
  mesh.material.dispose();skin.geometry.dispose();
});

test('No. 1 hatch shows its port spill as the stream crosses the firemen’s doorway',()=>{
  const field=floodField(map,run),sim={pose:atTime(run,6040)};
  field.seek(sim.pose);
  const view={state:{mode:'walk',cut:'D'},camera:{position:{x:232,y:20,z:-2.2}}};
  const skin=waterMesh(view,map,run,sim,field);
  skin.update();
  const hatch=map.locate('D',235,2.03),passage=map.locate('D',232.58,2.55);
  const watch=map.locate('D',234.45,3.09);
  assert.ok(hatch.hole?.kind==='cargo');
  assert.ok(ledger(map,sim.pose,hatch.cell.i).edges.some(({e,flow})=>e.lid&&flow>0));
  assert.ok(ledger(map,sim.pose,passage.cell.i).edges.some(({e,other,flow})=>
    e.kind==='coaming'&&other===hatch.cell.i&&flow>0));
  assert.ok(ledger(map,sim.pose,watch.cell.i).edges.some(({e,other,flow})=>
    e.kind==='door'&&other===passage.cell.i&&flow>0));
  const z=skin.water('D',235,2.03,20);
  assert.ok(z>field.bedAt(hatch,235,2.03)+.025);
  skin.geometry.dispose();
});

test('both engineer spirals exchange water at the head and guarded landings only',()=>{
  const shafts=cells.filter(c=>c.name.startsWith('engineer bow stairs'));
  assert.equal(shafts.length,12);
  for(const c of shafts){
    const rim=c.edges.filter(e=>e.kind==='winding');
    if(['orlop','lowerOrlop'].includes(c.d)){
      assert.equal(rim.length,0);
      continue;
    }
    assert.equal(rim.filter(e=>!e.curb).length,1);
    assert.ok(rim.some(e=>e.curb));
    for(const e of rim){
      assert.equal(e.a,c.i);
      assert.equal(cells[e.b].d,c.d);
      assert.equal(cells[e.b].faces[0].hole,undefined);
      assert.ok(c.rims.some(r=>r.other===e.b&&r.x===e.x&&r.y===e.y));
    }
  }
});

test('the open spiral mouth and deck have one free surface as water rises from below',()=>{
  const field=floodField(map,run);
  const wells=cells.filter(c=>c.d==='D'&&c.name.startsWith('engineer bow stairs'));
  assert.equal(wells.length,2);
  // Frames at 02:15 and 02:16 of the film, the opposite side filling,
  // then rewind. Compare actual triangle samples on both sides of the rim.
  for(const time of [5912,6009.35,6055,6100,5912]){
    const p=atTime(run,time);
    field.seek(p);
    for(const c of wells){
      const lip=c.edges.find(e=>e.kind==='winding'&&!e.curb);
      if(c.y<0&&time<=6009.35){
        assert.equal(p.load(c.i),0);
        assert.equal(field.water('D',c.x,c.y,c.bed),-60);
        continue;
      }
      assert.ok(p.discharge(lip.i)>0&&p.load(lip.b)>0);
      const probe=(e,u)=>field.water('D',e.x+e.nx*u,e.y+e.ny*u,c.bed);
      assert.ok(probe(lip,.015)>lip.sill);
      near(probe(lip,-.015),probe(lip,.015),.005);
      if(c.y>0&&time>=6009){
        for(const e of c.edges.filter(e=>e.curb)){
          assert.ok(probe(e,.015)>e.sill);
          near(probe(e,-.015),probe(e,.015),.005);
        }
      }
    }
  }
});

// Probe the same incoming front even when a new route changes its arrival.
// Interpolated loads begin on the interval before the first wet sample.
const cornerArrival=run.birth[map.locate('A',175.5,11.5).cell.i];
const approach=cornerArrival-10;

test('promenade waterways cover the deck below and fill from the same patch as the planks',()=>{
  const field=floodField(map,run),sim={};
  const view={state:{mode:'walk',cut:'A'},camera:{position:{x:178,y:26.8,z:-10.23}}};
  const skin=waterMesh(view,map,run,sim,field);
  const mesh=new Mesh(skin.geometry,new MeshBasicMaterial({side:DoubleSide}));
  for(const s of [-1,1])for(const x of [122,171.68,170]){
    for(const d of ['boat','A']){
      const edge=model.weather[d],f=map.locate(d,x,s*(edge.lip-.005));
      assert.ok(f);
      assert.equal(f.cell,map.locate(d,x,s*(edge.inner-.01)).cell);
    }
    const below=map.locate('B',x,s*13.91);
    assert.ok(below.roof&&!below.weather);
  }
  const mask=deckContact(map,field);
  for(const time of [cornerArrival-3,cornerArrival-1,cornerArrival+1,cornerArrival+20]){
    sim.pose=atTime(run,time);field.seek(sim.pose);skin.update();
    skin.geometry.boundingSphere=null;
    mask.update(sim.pose);
    if(time===cornerArrival-1){
      // The ocean also reached beyond the hull cut, under the screen.
      for(const y of [14.04,14.13,14.28]){
        const texel=Math.floor((171.46+12)*8)+2304*Math.floor((y+16)*8);
        assert.ok(mask.texture.image.data[texel]<0);
        assert.equal(mask.texture.image.data[texel+2304*5],0);
      }
    }
    for(const [x,y] of [[171.15,13.9],[171.68,13.65],[171.75,14.01]]){
      const upper=map.locate('A',x,y),lower=map.locate('B',x,y);
      const bed=field.bedAt(upper,x,y);
      assert.ok(sim.pose.load(lower.cell.i)>0);
      const ray=new Raycaster(new Vector3(x,y,28),new Vector3(0,0,-1));
      const hits=ray.intersectObject(mesh);
      if(time<cornerArrival+8){
        assert.equal(sim.pose.load(upper.cell.i),0);
        assert.ok(hits.every(h=>h.point.z<bed-.01),'lower pool piercing A deck at '+time);
      }else{
        assert.ok(sim.pose.load(upper.cell.i)>0);
        assert.ok(hits.some(h=>h.point.z>bed));
      }
    }
  }
  mask.dispose();mesh.material.dispose();skin.geometry.dispose();
});

test('B deck pressure cannot draw a triangular pool through the dry A promenade',()=>{
  const field=floodField(map,run),sim={pose:atTime(run,cornerArrival-1)};
  const view={state:{mode:'walk',cut:'A'},camera:{position:{x:178,y:26.8,z:-10.23}}};
  field.seek(sim.pose);
  const skin=waterMesh(view,map,run,sim,field);
  skin.update();
  const mesh=new Mesh(skin.geometry,new MeshBasicMaterial({side:DoubleSide}));
  for(const [x,y] of [[175.803,11.855],[175.685,11.913],[175.957,11.649]]){
    const f=map.locate('A',x,y),floor=field.bedAt(f,x,y);
    assert.equal(sim.pose.load(f.cell.i),0);
    assert.ok(field.levelAt(map.locate('B',x,y).cell,x,y,24)>floor);
    assert.ok(field.water('B',x,y,24)<floor-.01);
    const hits=new Raycaster(new Vector3(x,y,27),new Vector3(0,0,-1)).intersectObject(mesh);
    assert.ok(hits.length&&hits.every(h=>h.point.z<floor-.01));
  }
  mesh.material.dispose();skin.geometry.dispose();
});

test('a four-way promenade join carries one continuous front as the dry corner fills',()=>{
  const field=floodField(map,run),sim={};
  const view={state:{mode:'walk',cut:'A'},camera:{position:{x:178,y:26.8,z:-10.23}}};
  const skin=waterMesh(view,map,run,sim,field);
  const mesh=new Mesh(skin.geometry,new MeshBasicMaterial({side:DoubleSide}));
  function depth(x,y){
    const ray=new Raycaster(new Vector3(x,y,27),new Vector3(0,0,-1));
    const bed=field.bedAt(map.locate('A',x,y),x,y);
    const hit=ray.intersectObject(mesh).find(h=>h.point.z>=bed-.001);
    return hit?hit.point.z-bed:0;
  }
  const corner=map.locate('A',175.5,11.5).cell;
  for(const time of [approach,cornerArrival-1,cornerArrival,cornerArrival+1]){
    sim.pose=atTime(run,time);field.seek(sim.pose);skin.update();
    skin.geometry.boundingSphere=null;
    const dry=sim.pose.load(corner.i)===0;
    assert.equal(dry,time<cornerArrival);
    if(dry)assert.ok(depth(176.1,12.0001)<.003);
    if(time===cornerArrival-1){
      // At the opposite end the *wet* section projects between
      // two dry ones. Water wraps the tip without a square corner.
      assert.ok(depth(172.5,13.2)>.04&&depth(173.2,12.5)>.04);
      assert.ok(depth(172.5,12.5)<.003);
      assert.ok(depth(172.8,12.8)>.08);
    }
    assert.ok(depth(176.65,12.0001)>.1);
    for(const r of [.24,.35,.5,.65,.8]){
      const h=depth(176+r,12.0001);
      near(h,depth(176+r,11.9999),.005);
      const bed=field.bedAt(map.locate('A',176+r,12.0001),176+r,12.0001);
      near(skin.water('A',176+r,12.0001,26.8),bed+h,.0001);
      // Along the diagonal, distance to the dry corner is radial.
      // Allow for deck camber and the changing list across this arc.
      if(dry)near(h,depth(176+r*Math.SQRT1_2,12+r*Math.SQRT1_2),.04);
    }
  }
  mesh.material.dispose();skin.geometry.dispose();
});

test('an already wet promenade tile cannot leave a vertical water edge across the dry aisle',()=>{
  const field=floodField(map,run),sim={pose:atTime(run,approach)};
  field.seek(sim.pose);
  const view={state:{mode:'walk',cut:'A'},camera:{position:{x:178,y:26.8,z:-10.23}}};
  const c=map.locate('A',178,10.2).cell;
  const edge=c.edges.find(e=>e.kind==='floor'&&e.nx&&e.x<c.x);
  assert.ok(sim.pose.load(c.i)>0&&!sim.pose.load(edge.a===c.i?edge.b:edge.a));
  const skin=waterMesh(view,map,run,sim,field);skin.update();
  const {position,flow}=skin.geometry.attributes;
  let count=0;
  for(let i=0;i<position.count;i++){
    // The B-deck pool directly below is also in the walking mesh.
    const floor=field.bedAt(c.faces[0],edge.x,position.getY(i));
    if(Math.abs(position.getX(i)-edge.x)>.0001||position.getZ(i)<floor-.001||position.getZ(i)>c.bed+1||
       Math.abs(position.getY(i)-edge.y)>=edge.width*.48)continue;
    assert.ok(flow.getX(i)<.003,'standing seam at '+position.getY(i));
    count++;
  }
  assert.ok(count>1);
  skin.geometry.dispose();
});

test('the narrow forecastle edge and broad forward tile meet beside the rail',()=>{
  const time=run.birth[map.locate('B',239,8.2).cell.i]+4;
  assert.ok(time>8500&&time<8700);
  const field=floodField(map,run),sim={pose:atTime(run,time)};
  const view={state:{mode:'walk',cut:'B'},camera:{position:{x:239,y:25.4,z:-6.4}}};
  field.seek(sim.pose);
  const skin=waterMesh(view,map,run,sim,field);
  skin.update();
  const edge=map.locate('B',239,8.2).cell.edges.find(e=>e.kind==='floor'&&e.x===240);
  const {position}=skin.geometry.attributes;
  const heights=[];
  for(let i=0;i<position.count;i++){
    if(Math.abs(position.getX(i)-edge.x)<.0001&&Math.abs(position.getY(i)-edge.y-edge.width/2)<.0001&&
       position.getZ(i)>24.6)heights.push(position.getZ(i));
  }
  assert.ok(heights.length>=2);
  assert.ok(Math.max(...heights)-Math.min(...heights)<.015,heights.join(','));
  skin.geometry.dispose();
});

test('one solution serves the ocean, shoes, eyes and plan even when the camera leaves the deck',()=>{
  const field=floodField(map,run),mask=deckContact(map,field),sim={};
  const view={state:{mode:'walk',cut:'A'},camera:{position:{x:178,y:26.8,z:-10.23}}};
  const skin=waterMesh(view,map,run,sim,field);
  const mesh=new Mesh(skin.geometry,new MeshBasicMaterial({side:DoubleSide}));
  const times=[approach,cornerArrival-1.1,8609.5,8647.5,0,approach];
  const dry=-60;
  let saved;
  for(const time of times){
    const pose=sim.pose=atTime(run,time);
    field.seek(pose);
    // Gameplay can ask before the first draw, even after a backwards seek.
    const x=176.0625,y=12.0625;
    const before=field.water('A',x,y,26.8);
    const frame=field.resolve(),carried=pose.carried;
    mask.update(pose);
    const d=time===8609.5||time===8647.5?'B':'A';
    if(time===approach){
      const f=map.locate(d,x,y);
      assert.ok(field.levelAt(f.cell,x,y,field.bedAt(f,x,y))>0);
      assert.equal(before,dry);
      assert.equal(mask.at(x,y),dry);
      const h=field.water(d,x+.75,y,26.8);
      assert.ok(h>0);
      near(h,mask.at(x+.75,y),.00001);
      if(saved)near(saved,h);
      saved=h;
    }else if(d==='B'){
      // Compare every protected texel in partly wetted forecastle
      // cells, not just one sounding in the middle of a deep pool.
      const marks=new Map();
      for(let a=236.0625;a<255;a+=.125)for(let b=-10.9375;b<11;b+=.125){
        const c=map.locate(d,a,b)?.cell;
        if(!c?.weather||!frame.parts.has(c.i))continue;
        const datum=mask.at(a,b);
        if(!datum)continue;
        const h=field.water(d,a,b,c.bed);
        near(datum,h,.00001);
        marks.set(c.i,(marks.get(c.i)??0)|(h===dry?1:2));
      }
      assert.ok([...marks.values()].filter(m=>m===3).length>=2);
    }else if(time){
      // The original outer-strip mask left the inboard walkway
      // open to the ocean, creating a black polygon across the planks.
      for(const a of [175.0625,177.0625])for(const b of [10.5625,11.5625]){
        assert.ok(!map.locate(d,a,b).cell.waterway);
        const h=field.water(d,a,b,26.8);
        assert.ok(mask.at(a,b)!==0);
        near(mask.at(a,b),h,.00001);
      }
    }
    for(const mode of ['outside','slice','walk']){
      Object.assign(view.state,{mode,cut:d});
      view.camera.position.x=mode==='walk'?30:178;
      skin.update();
      assert.equal(field.resolve(),frame);
      assert.equal(skin.water('A',x,y,26.8),before);
      assert.equal(pose.carried,carried);
      if(mode==='slice'&&time===approach){
        const wet=a=>new Raycaster(new Vector3(a,y,30),new Vector3(0,0,-1)).intersectObject(mesh).length>0;
        assert.ok(!wet(x)&&wet(x+.75));
      }else if(mode!=='slice'){
        assert.equal(skin.geometry.attributes.position,frame.pos);
        assert.equal(skin.geometry.attributes.flow,frame.flow);
      }
      if(!time)assert.equal(skin.geometry.drawRange.count,0);
    }
  }
  mask.dispose();mesh.material.dispose();skin.geometry.dispose();
});

test('forecastle surface and immersion agree across a camera change',()=>{
  const time=run.birth[map.locate('B',244,6).cell.i]+15;
  assert.ok(time>8500&&time<8700);
  const field=floodField(map,run),sim={pose:atTime(run,time)};
  const view={state:{mode:'outside',cut:'boat'},camera:{position:{x:251,y:62,z:52}}};
  field.seek(sim.pose);
  const skin=waterMesh(view,map,run,sim,field);
  const mesh=new Mesh(skin.geometry,new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(new Vector3(244,6,26),new Vector3(0,0,-1));
  let previous;
  for(const mode of ['outside','walk','outside']){
    Object.assign(view.state,{mode,cut:mode==='walk'?'B':'boat'});
    view.camera.position=mode==='walk'?{x:239,y:25.45,z:-6.4}:{x:251,y:62,z:52};
    skin.update();skin.geometry.boundingSphere=null;
    const hit=ray.intersectObject(mesh).find(h=>h.point.z>24.8);
    assert.ok(hit);
    near(skin.water('B',244,6,25.4),hit.point.z,.0001);
    if(previous)near(hit.point.z,previous,.0001);
    previous=hit.point.z;
  }
  mesh.material.dispose();skin.geometry.dispose();
});

test('uncovered decks meet the ocean on either side without exposing enclosed rooms',()=>{
  const field=floodField(map,run),sim={pose:atTime(run,8730)};
  const view={state:{mode:'outside',cut:'boat'},camera:{position:{x:251,y:62,z:52}}};
  field.seek(sim.pose);
  const skin=waterMesh(view,map,run,sim,field),wash=skin.geometry;
  skin.update();
  assert.ok(wash.drawRange.count>0);
  assert.ok(wash.index.count>0);
  assert.ok(wash.attributes.position.array.every(Number.isFinite));
  for(const [d,x,y] of [['B',245,3],['B',245,-3],['C',217,9]]){
    const f=map.locate(d,x,y);
    assert.ok(f.weather);
    field.seek(atTime(run,0));assert.ok(field.water(d,x,y,f.bed)<0);
    const pose=atTime(run,9000);field.seek(pose);
    near(field.water(d,x,y,f.bed),line(pose,x,y));
  }
  assert.ok(!map.locate('G',210,-3.8).weather);
  wash.dispose();
});

test('the F landing meets the court and both D stair pairs have open forward mouths',()=>{
  const plan=model.houses.F,room=plan.ids.get('f-third-racquet-perimeter-starboard-inner-middle');
  const edge=model.ship.floors.find(f=>f.d==='F').holes.find(h=>h.name==='Squash court');
  assert.ok(plan.walls.some(w=>w.owner===room&&Math.abs(w.p[0]-room.a)<.0001&&Math.abs(w.q[1]-edge.lo)<.0001));
  const deck=model.ship.floors.find(f=>f.d==='D'),guards=promenadeGuards(deck);
  assert.equal(guards.length,8);
  for(const h of deck.holes.filter(h=>/^open-[ps]\//.test(h.name))){
    assert.ok(!guards.some(([a,b])=>a[0]===h.b&&b[0]===h.b));
  }
  const bank=deck.holes.filter(h=>h.name.startsWith('open-s/'));
  const moved=bank.map(h=>({...h,a:h.a+1,b:h.b+1}));
  near(promenadeGuards({holes:moved})[0][0][0],bank[0].a+1);
  moved[0].b+=1;
  assert.throws(()=>promenadeGuards({holes:moved}),/divider/);
});

test('integrated service ledger, cooling air and hull loads are seekable',async()=>{
  const {atmosphere,escapedAir}=await import('../src/ship/ventilation.js');
  const dry=atTime(run,0),end=atTime(run,run.end),hot=atTime(run,530);
  const c=cells.find(c=>c.name==='Boiler room 6'&&c.d==='tankTop');
  assert.ok(c&&hot.systems.heat[5]>end.systems.heat[5]);
  assert.ok(hot.systems.relief>0&&end.systems.relief===0);
  assert.ok(dry.systems.bus===1&&end.systems.bus===0&&end.systems.safety===0);
  const total=run.frames.reduce((v,f)=>v+f.services.rates.reduce((s,r)=>s+r*run.dt,0),0);
  near(total,end.systems.pumped,.001);
  assert.ok(total>0);
  assert.ok(Math.abs(dry.stress(mid).mpa)<.001&&Math.abs(end.stress(mid).mpa)>10);
  const a=atmosphere(run,dry,c),b=atmosphere(run,end,c);
  assert.ok(b.humidity>a.humidity&&a.temperature>b.temperature);
  assert.deepEqual(atmosphere(run,atTime(run,0),c),a);
  const j=run.air.bubbles.findIndex(v=>v>0);
  assert.ok(j>=0);
  const port=j%run.air.ports.length;
  assert.ok(['sidelight','breach'].includes(links[run.air.ports[port]].kind));
  assert.ok(escapedAir(run.air,Math.floor(j/run.air.ports.length)*run.air.step,port)>0);
});

test('open weather stairs stay immersed on either navigation support without flooding a roofed room',()=>{
  const field=floodField(map,run);
  const p=atTime(run,9480);
  field.seek(p);
  for(const [x,y,z] of [[205.602,3.547,24.086],[220.181,-5.188,24.718],[206.246,3.562,23.185]]){
    for(const d of ['B','C']){
      const h=field.water(d,x,y,z);
      assert.ok(h>z);
      near(h,line(p,x,y),.002);
    }
  }
  assert.equal(field.water('B',163.919,-4.731,24.37),-60);
  field.seek(atTime(run,7648));
  assert.equal(field.water('C',216.167,8.441,21.17),-60);
});

test('the open C deck by the forward stair has one level across the ocean handoff',()=>{
  const field=floodField(map,run);
  // The curved return beside the forecastle now limits the first spill.
  // Check both sides during arrival as well as the covered surface.
  const first=[Infinity,Infinity];
  for(let t=8545;t<=8555;t++){
    field.seek(atTime(run,t));
    for(const [i,x] of [215.998,216.002].entries())
      if(field.water('C',x,8.441,21.17)>21.17)first[i]=Math.min(first[i],t);
  }
  assert.ok(Math.max(...first)<=8553&&Math.abs(first[0]-first[1])<=1);
  for(const t of [8553,8555,8560,8570,8600,8620,8630,8640,8650]){
    field.seek(atTime(run,t));
    const left=field.water('C',215.998,8.441,21.17);
    assert.ok(left>21.17);
    near(field.water('C',216.002,8.441,21.17),left,.002);
  }
});

test('open stair lips discharge over the edge and do not support a floating sheet',()=>{
  const field=floodField(map,run);
  for(const [t,d] of [[7407,'E'],[9480,'B'],[9480,'C']]){
    const c=map.locate(d,165,2).cell,p=atTime(run,t);
    field.seek(p);
    const r=field.resolve(),part=r.parts.get(c.i);
    if(t===7407)assert.ok(r.impacts.some(a=>a.reach===0&&a.fall>1&&Math.abs(a.x-165)<1&&a.z>12&&a.z<14));
    assert.ok(c.rims.length&&p.load(c.i)>0&&part.falling);
    assert.equal(part.first,part.end);
    assert.ok(c.edges.some(e=>e.vertical&&e.b===c.i&&p.discharge(e.i)<0));
    assert.ok(r.jets.some(({e})=>c.edges.includes(e)));
  }
  for(const name of ['grand','aftGrand']){
    const curbs=links.filter(e=>e.curb&&e.kind==='landing'&&[e.a,e.b].some(i=>cells[i].name===name));
    for(const side of [-1,1])assert.ok(curbs.some(e=>e.y*side>0));
  }
  field.seek(atTime(run,8255));
  const h=field.water('E',165,2,15);
  assert.ok(h>15);
  near(h,field.water('F',165,2,13));
});

test('interactive water culling preserves contact heights on exposed and enclosed decks',()=>{
  const field=floodField(map,run);
  for(const [d,x,y,z,t] of [['A',176.8125,12.0625,26,approach],['E',165,2,14,8255],['C',206.246,3.562,23.185,9480]]){
    const p=atTime(run,t);
    field.seek(p);field.offshore(false);
    const h=field.water(d,x,y,z);
    field.offshore(false,{x,y:z});
    near(field.water(d,x,y,z),h,.0001);
    field.offshore(true);
    near(field.water(d,x,y,z),h,.0001);
  }
});

test('turning around on the promenade keeps the same pool and deck contact underfoot',()=>{
  const field=floodField(map,run),mask=deckContact(map,field);
  const camera=new PerspectiveCamera(69,1376/850,.084,1000);
  const p=atTime(run,9370);
  camera.position.set(178.08,26.84,-10.23);
  field.seek(p);
  function samples(){
    mask.update(p);
    return [176.8125,178.0625,179.1875].flatMap(x=>
      [9.9375,10.1875,12.0625].flatMap(y=>[field.water('A',x,y,26),mask.at(x,y)]));
  }
  field.offshore(false,camera.position,'A');
  const ref=samples(),count=field.resolve().count;
  assert.ok(ref.some(z=>z>25));
  let least=count;
  for(const yaw of [Math.PI,0,3.67,-1.2]){
    camera.rotation.set(-.36,yaw-Math.PI/2,0,'YXZ');
    field.offshore(false,camera.position,'A',camera);
    least=Math.min(least,field.resolve().count);
    samples().forEach((z,i)=>near(z,ref[i],.0001));
  }
  assert.ok(least<count);
  camera.userData.capturePixels=1376;
  field.offshore(false,camera.position,'A',camera);
  assert.equal(field.resolve().count,count);
  mask.dispose();
});
