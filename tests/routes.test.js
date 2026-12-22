import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {generateGrid,packGrid,unpackGrid} from '../src/walk/routeGrid.js';
import {network,distance} from '../src/walk/routes.js';
import {itinerary,tours} from '../src/walk/journey.js';
import {destinations} from '../src/walk/places.js';
import {navigation} from '../src/walk/navigation.js';
import {inventory} from '../src/walk/shipLog.js';
import {weatherLighting,wingLamp,mastFittings,brightCabin,beamCount} from '../src/walk/weatherLights.js';
import {height} from '../src/walk/structure.js';

const {model,nav}=await compileWalk(spec);
const list=destinations(model,nav),by=id=>list.find(t=>t.id===id);
const cache=JSON.parse(gunzipSync(readFileSync(new URL('../data/walk-grid.gz',import.meta.url))));
const grid=unpackGrid(nav,cache);
assert.ok(grid,'Stale route cache. Rebuild with node tools/walk-grid.mjs');
const graph=network(model,nav,grid,list);

test('exterior lamps follow their beams, cab roofs and the raked poles',()=>{
  const {walk,wings,poles}=model.weatherLights;
  const {boat}=model.weather;
  assert.equal(walk.length,46);
  for(const q of walk){
    const k=(q.x-boat.a)*beamCount(boat)/(boat.b-boat.a);
    assert.ok(Math.abs(k-Math.round(k))<1e-6);
    assert.ok(q.z-height(model,'A',q.x,q.y)>2.15);
    assert.ok(nav.at(q.x,q.y,'A'));
  }
  assert.deepEqual(wings.map(q=>q.kind),['starLamp','portLamp']);
  const n=model.houses.B.openings.filter(brightCabin);
  assert.ok(n.length>40&&n.length<148);
  const c=model.houses.boat.cabs[0];
  assert.ok(Math.abs(wingLamp(model,{...c,rise:c.rise+.24}).z-wings[0].z-.24)<1e-6);
  assert.throws(()=>wingLamp(model,{...c,lo:c.y}),/Off wing roof/);
  const before=poles.find(q=>q.kind==='electric');
  const t=before.post;
  const after=mastFittings({...t,station:z=>t.station(z)+.21});
  assert.ok(Math.abs(after.x-before.x-.21)<1e-7);
  assert.throws(()=>mastFittings({...t,upper:t.hounds}),/No bracket height/);
  assert.throws(()=>weatherLighting({...model,weather:{...model.weather,boat:{...boat,b:boat.a+1}}}),/No supported run/);
});

test('ship log accounts for every space and clearance exception on its own deck',()=>{
  const log=inventory(model,list,graph);
  const rooms=log.rows.flatMap(q=>q.plan.rooms);
  const fittings=log.rows.flatMap(q=>q.plan.outfit.items);
  for(const rows of [list,rooms,fittings])assert.equal(new Set(rows.map(q=>q.id)).size,rows.length);
  for(const q of fittings)assert.ok(model.houses[q.d].ids.has(q.parent),q.id);
  for(const q of list)assert.equal(nav.reason(q.p),'',q.id);
  assert.equal(log.reachable+log.isolated.length,list.length);
  assert.ok(log.reachable>=1915);
  assert.ok(log.isolated.some(t=>t.id==='orlop-chain-locker'));
  assert.ok(log.fit>=3151&&log.fit<=log.asked);
  assert.equal(log.spaces,Object.values(model.houses).flatMap(q=>q.rooms).length);
  for(const row of log.rows){
    assert.equal(row.blocked.length,row.plan.joinery.unresolved.length);
    assert.equal(row.omitted.length,new Set(row.plan.outfit.conflicts.map(q=>q.path.split('/')[1])).size);
    for(const q of [...row.spaces,...row.blocked,...row.missing,...row.omitted]){
      assert.equal(q.room.d,row.d);
      assert.ok(q.title&&q.summary&&q.room.source);
      if(q.stop)assert.equal(q.stop.d,row.d);
    }
  }
});

test('measured companionways and the Grand Staircase connect both ways',()=>{
  assert.deepEqual(graph.issues,[]);
  const a=graph.search(by('grand-A').p);
  for(const id of ['boat-marconi','boat-silent','boat-wireless-bedroom','c-purser-s-office','c-enquiry-office','cabin-c-55','cabin-c-57']){
    const place=by(id);
    assert.ok(place.room.period&&a.reaches(place.p),id);
    assert.ok(!model.doors.unresolved.some(t=>t.o.shared.includes(id)),id);
  }
  const reachable=list.filter(t=>a.reaches(t.p));
  assert.ok(reachable.length>=1865,reachable.length+' connected');
  assert.ok(a.path(by('stern').p).some(t=>t.via?.id?.startsWith('poop-')));
  assert.equal(a.path(by('bow').p),undefined,'do not skip the breakwater');
  assert.equal(a.path(by('orlop-chain-locker').p),undefined);
  for(const id of ['boat','f-swimming','lookout','boiler-room-1','reciprocating-engine-room']){
    const trip=itinerary(model,nav,a.path(by(id).p));
    assert.ok(trip.metres>7);
    assert.ok(distance(trip.look(trip.duration).p,by(id).p)<1e-5);
    for(let t=0;t<trip.duration;t+=.14){
      const {x,y,z,yaw,pitch}=trip.look(t);
      assert.ok([x,y,z,yaw,pitch].every(Number.isFinite));
    }
  }
});

test('walk the entire featured programme including all intermediate approaches',()=>{
  for(const [id,title,description,...stops] of tours)for(let i=1;i<stops.length;i++){
    const p=by(stops[i-1]).p,q=by(stops[i]).p;
    const route=graph.search(p).path(q);
    assert.ok(route,id+' '+stops[i]);
    const trip=itinerary(model,nav,route);
    if(id==='cabin'){
      const via=new Set(trip.samples.map(q=>q.via?.name).filter(Boolean));
      assert.deepEqual([...via],stops[i]==='d-reception'?['Grand Staircase']:[]);
    }
    assert.ok(trip.duration>1);
    assert.equal(trip.samples[0].p,p);
    assert.ok(distance(trip.samples.at(-1).p,q)<.0001);
    for(const t of trip.samples)if(!t.via||t.via.kind==='stairs')assert.equal(nav.reason(t.p),'');
  }
});

test('a moved parent wall invalidates the index and a closed bay has no route',()=>{
  const unit={ship:{floors:[]},report:{climbs:[]}};
  const n=navigation(unit);
  n.surface([[8,1],[11,1],[11,4],[8,4]],'B','floor','bay',10);
  const p=n.at(8.5,2,'B'),q=n.at(10.5,2,'B');
  function build(){
    const it=generateGrid(n,['B']);
    for(;;){const s=it.next();if(s.done)return s.value;}
  }
  const original=packGrid(n,build());
  assert.ok(network(unit,n,unpackGrid(n,original),[]).search(p).path(q));
  n.barrier([9.5,1],[9.5,4],10,12,'bay wall');
  assert.equal(unpackGrid(n,original),undefined);
  assert.equal(network(unit,n,build(),[]).search(p).path(q),undefined);
});

import {fidleyAxes} from '../src/ship/fidley.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';

test('each E escape cuts a real casing opening to an assisted route, including both raised exits',()=>{
  assert.deepEqual(model.fidleys.map(t=>t.room),[1,2,3,4,5,6]);
  const gates=model.houses.boat.openings.filter(t=>t.fidley);
  assert.equal(gates.length,6);
  assert.deepEqual(gates.filter(t=>t.sill>.87).map(t=>t.fidley),[2,3]);
  for(const t of model.fidleys){
    const a=by(t.id),b=by(t.id+'-boat');
    assert.equal(nav.reason(a.p),'');assert.equal(nav.reason(b.p),'');
    assert.ok(t.under?.startsWith('Uptake'),'straight drop conflicts with a duct');
    const {x,y,z}=t.door;
    assert.ok(!nav.blocked(t.foot[0],y,z));
    assert.equal(nav.blocked(x+.44,y,z),'Boilers');
    assert.ok(!nav.blocked(t.exit,y,b.p.z));
    assert.equal(t.runs.length,3);assert.equal(t.floors.length,4);
    for(const reverse of [false,true]){
      const [p,q]=reverse?[b.p,a.p]:[a.p,b.p];
      const trip=itinerary(model,nav,[{p},{p:q,via:{kind:'fidley',reverse,route:t}}]);
      for(let i=1;i<trip.samples.length;i++)assert.ok(distance(trip.samples[i-1].p,trip.samples[i].p)<.04);
      assert.equal(trip.look(trip.duration).p,q);
    }
  }
});
test('unmeasured ladders move with the fan trunk and stop if the parent bay closes',()=>{
  const group=model.study.cases.find(t=>t.id==='Uptake 2');
  const changed={...group,core:group.core.map(([x,y])=>[x+.09,y])};
  const derive=g=>fidleyAxes({...model,study:{cases:[g]}});
  const old=derive(group),next=derive(changed);
  for(let i=0;i<2;i++){
    assert.ok(Math.abs(next[i].exit-old[i].exit-.09)<1e-6);
    assert.equal(next[i].door.x,old[i].door.x);
  }
  assert.throws(()=>derive({...group,routes:group.routes.map(r=>({...r,b:r.a+.4}))}),LayoutConflict);
});

import {letterShell} from '../src/walk/shellMarks.js';
import {shellMarks,bowStation,paint} from '../src/ship/shellMarks.js';
import {Batch} from '../src/walk/batch.js';
import {skin} from '../src/walk/plating.js';

test('lettering, draught and freeboard marks cover the actual shell once, even across the counter',()=>{
  const b=new Batch();
  skin(b,model.ports);
  const {coverage,layout,b:ink}=letterShell(b,model.ports);
  const uv=ink.groups.get('letters').uv.subarray();
  for(let j=0;j<uv.length;j+=6){
    const [a,b,c,d,e,f]=uv.slice(j,j+6);
    assert.ok((c-a)*(f-b)>(e-a)*(d-b),'shell mark faces outwards');
  }
  const totals={forward:2,after:2,name:3,registry:1,bar:8,port:1,starboard:1};
  for(const [k,n] of Object.entries(totals))assert.ok(Math.abs(coverage.get(k)-n)<.0001,k);
  assert.equal(layout.bowName.h,paint.name);
  assert.equal(layout.bowScale.length,30);
  assert.equal(layout.aftScale.length,24);
  assert.ok(Math.abs(layout.bow-245.67)<.02);
  const moved=shellMarks(model.ports.map(t=>({...t,x:t.x+.06})));
  assert.ok(Math.abs(moved.bow-layout.bow-.06)<1e-6);
  assert.equal(moved.registry.h,layout.registry.h);
  assert.throws(()=>bowStation(model.ports,5000),LayoutConflict);
});

import {groundTackle} from '../src/ship/hawse.js';
import {shellBreadth} from '../src/ship/sidelights.js';
import {Vector3} from 'three';
test('curved plating either side of the bow lights follows the hull before shading',()=>{
  const batch=new Batch();
  skin(batch,model.ports.concat(model.groundTackle.sides));
  const ports=model.ports.filter(t=>t.d==='C'&&t.photoU>=3450);
  const start=Math.min(...ports.map(t=>t.x-t.rx)),end=Math.max(...ports.map(t=>t.x+t.rx));
  assert.ok(start<end);
  for(const key of ['ivory','black']){
    // Check the actual Float32 triangle planes, independent of the
    // smoothing normals that could hide a fold in a shaded preview.
    const p=batch.groups.get(key).pos.subarray(),sides=new Set();
    for(let i=0;i<p.length;i+=9){
      const x=(p[i]+p[i+3]+p[i+6])/3,z=(p[i+2]+p[i+5]+p[i+8])/3;
      if(x<start||x>end)continue;
      const [a,b,c]=[0,3,6].map(j=>new Vector3().fromArray(p,i+j));
      const face=b.sub(a).cross(c.sub(a));
      if(face.length()<.0002)continue; // below one square centimetre
      const h=.048,s=Math.sign(a.y);
      const normal=new Vector3(shellBreadth(x-h,z)-shellBreadth(x+h,z),2*h*s,
        shellBreadth(x,z-h)-shellBreadth(x,z+h));
      const angle=face.angleTo(normal)*180/Math.PI;
      assert.ok(angle<20,key+' at '+x+', '+z+' deviates by '+angle+' degrees');
      sides.add(s);
    }
    assert.equal(sides.size,2);
  }
});

test('stowed bowers agree with both profile symbols and recompile from the chain ends',()=>{
  const {sides,checks}=model.groundTackle;
  assert.equal(sides.length,2);
  for(const s of sides){
    for(const q of checks){
      assert.ok(Math.abs(s.x-q.x)<.12);
      assert.ok(Math.abs(s.z-q.z)<.012);
    }
    for(const [x,y,z] of s.rim())assert.equal(y,s.side*shellBreadth(x,z));
  }
  const move=dx=>groundTackle({...model.moorings,items:model.moorings.items.map(p=>({...p,x:p.x+dx}))},model.ports);
  assert.ok(Math.abs(move(.11).sides[0].x-sides[0].x-.11)<1e-7);
  assert.throws(()=>move(4),LayoutConflict);
});

import {frameOf,candidate,swept,doorPoint} from '../src/walk/doorStudy.js';
import {pose} from '../src/walk/doors.js';

test('stateroom plates, inferred swings and clear frames all refer to real openings',()=>{
  const {signs,passages,leaves,unresolved}=model.doors;
  const all=Object.values(model.houses).flatMap(t=>t.openings.filter(o=>o.type==='door'));
  const used=[...leaves,...unresolved].map(t=>t.o).concat(passages);
  assert.equal(used.length,all.length);
  assert.equal(new Set(used).size,all.length);
  assert.ok(used.every(t=>all.includes(t)));
  assert.equal(signs.length,414);
  assert.equal(new Set(signs.map(t=>t.label)).size,414);
  assert.ok(signs.every(t=>t.o.owner.name.includes(t.label)));
  assert.equal(leaves.length,1870);
  assert.equal(unresolved.length,6);
  assert.equal(leaves.filter(t=>t.id.startsWith('b-service-vestibule-')).length,
    model.doors.frames.filter(t=>t.id.startsWith('b-service-vestibule-')).length);
  assert.ok(unresolved.some(t=>t.hits.includes('mainmast')));
  assert.ok(leaves.every(t=>t.travel>=85*Math.PI/180));
  // A low dressing screen is a gate. Check the clear opening above
  // the walker independently of the height of its moving panel.
  for(const t of leaves){
    if(!t.o.dressingScreen){assert.ok(t.h>1.85,t.id);continue}
    assert.ok(t.o.shared.includes('f-swimming')&&t.room.dressingScreen);
    assert.ok(t.h>1.74&&t.h<1.76,t.id);
    assert.ok(t.o.height-t.dz/2-.008>1.78,t.id);
  }
});

test('sweep the actual handles and panels on a separate angle grid',()=>{
  for(const t of model.doors.leaves){
    assert.equal(pose(t,t.cx,t.cy,0),1);
    assert.equal(pose(t,t.cx+3,t.cy+3,1),0);
    for(let j=0;j<=35;j++){
      for(const u of [.003,.05,.12,.20,.32,.46,.6,.75,.88,.95,1]){
        // Reconstruct the physical leaf centreline from the rendered
        // 27 mm butt-hinge throw independently of the plan projection.
        const angle=t.bearing+t.sign*j*t.travel/35;
        const x=t.x+t.span*u*Math.cos(angle)+.027*t.sign*Math.sin(angle);
        const y=t.y+t.span*u*Math.sin(angle)-.027*t.sign*Math.cos(angle);
        const [px,py]=doorPoint(t,j/35,t.span*u);
        assert.ok(Math.hypot(x-px,y-py)<1e-6);
        assert.equal(nav.blocked(x,y,t.low,.009,.022,t.h),null,t.id);
        if(u===.88)for(const s of [-1,1]){
          const a=t.bearing+t.sign*j*t.travel/35;
          assert.equal(nav.blocked(x-s*.081*Math.sin(a),y+s*.081*Math.cos(a),t.low+.492*t.h-.036,0,.034,.072),null,t.id);
        }
      }
    }
  }
});

test('a doorway moves with its room and rejects a blocked quarter sweep',()=>{
  const original=model.doors.signs.find(t=>t.label==='B-51').o;
  const move=([x,y])=>[x+.22,y+.15];
  const o={...original,p:move(original.p),q:move(original.q),owner:{...original.owner,ring:original.owner.ring.map(move)}};
  const floor=()=>12;
  const a=candidate(frameOf(original,floor),1),b=candidate(frameOf(o,floor),1);
  assert.ok(distance({x:a.x+.22,y:a.y+.15,z:0},{x:b.x,y:b.y,z:0})<.000001);
  assert.equal(b.span,a.span);
  assert.equal(a.sign,b.sign);
  assert.ok(swept(b,()=>null,floor).h>1.9);
  const [x,y]=doorPoint(b,.5);
  assert.equal(swept(b,(u,v)=>Math.hypot(x-u,y-v)<.06?'desk':null,floor).hit,'desk');
  assert.throws(()=>frameOf({...o,q:o.p},floor),LayoutConflict);
});

import {runner} from '../src/walk/passages.js';
test('passage finishes derive from both facings and stop at unsupported spans',()=>{
  const paths=Object.values(model.houses).flatMap(t=>t.alleyFinishes);
  assert.equal(paths.length,182);
  assert.equal(paths.flatMap(t=>t.lamps).length,296);
  const q=paths.find(t=>t.d==='C'&&t.k>7&&t.a<100&&t.b>100);
  const moved=runner({...q,high:q.high+.15});
  assert.ok(Math.abs(moved.k-q.k-.075)<1e-6);
  assert.equal(q.w,moved.w);
  assert.throws(()=>runner({...q,low:q.high-.45}),LayoutConflict);
  for(const t of paths){
    for(const v of [-.48,.48,0])for(let u=t.start;u<t.end;u+=.047){
      const [x,y]=t.at(u,t.w*v),p=nav.at(x,y,t.d);
      assert.ok(p);
      assert.equal(nav.blocked(x,y,p.z,.08,.02),null);
    }
  }
});

import {davitFeet} from '../src/walk/boats.js';
import {approachLength} from '../src/walk/muster.js';

test('crew approaches to every numbered boat remain on supported clear deck',()=>{
  let ends=0;
  for(const p of model.boats.filter(b=>b.kind!=='collapsible'))for(const sign of [-1,1]){
    const [winch]=davitFeet(p,sign),distance=approachLength(nav,winch,p.side);
    assert.ok(distance>=0,p.id+' '+sign);
    for(let i=0;i<=48;i++){
      const x=winch[0],y=winch[1]-p.side*(.49+distance*i/48);
      const foot=nav.at(x,y,'boat');
      assert.equal(nav.reason(foot),'',p.id+' '+sign+' step '+i);
      assert.ok(Math.abs(height(model,'boat',x,y)-foot.z)<.025);
    }
    ends++;
  }
  assert.equal(ends,32);
});
