import {test} from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {destinations} from '../src/walk/places.js';
import {bunkerThroat} from '../src/ship/tankPlan.js';
import {stokeholdPlates} from '../src/ship/steamPlant.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';

const {model:m,nav,panels}=await compileWalk(spec);
const tank=m.houses.tankTop;
const stops=destinations(m,nav);
function walk(path,d){
  let p=nav.at(path[0][0],path[0][1],d);
  assert.equal(nav.reason(p),'');
  for(const [x,y,z] of path){
    p=nav.move(p,x-p.x,y-p.y,false);
    assert.ok(Math.hypot(p.x-x,p.y-y)<.0001,'Stopped at '+p.x+' / '+p.y+' before '+x+' / '+y);
    if(z!=null)assert.ok(Math.abs(p.z-z)<.0001);
  }
  return p;
}
test('twelve low doors on eleven divisions include the extra D end door and five remote bunker doors',()=>{
  assert.deepEqual(tank.missing,[]);
  assert.deepEqual(tank.outfit.conflicts,[]);
  const gates=panels.filter(t=>t.d==='tankTop'&&t.door&&!t.door.transit);
  assert.equal(gates.length,12);
  assert.equal(gates.map(q=>q.door.ref).sort().join(''),'DDEFGHJKLMNO');
  assert.equal(gates.filter(q=>q.door.remote).length,6);
  assert.ok(panels.find(q=>q.d==='tankTop'&&q.id==='Bulkhead C'&&q.door?.transit));
  for(const r of tank.rooms)assert.ok(r.purpose&&r.status&&r.source);
  for(const q of tank.doors)walk([[q.x-(q.x===tank.fire.entry?1.34:.25),q.y],[q.x+.25,q.y]],'tankTop');
});
test('both firemen’s winders reach the actual floor on D in both directions over 94 risers each',()=>{
  for(const r of tank.runs){
    assert.equal(r.steps.length,95);
    assert.equal(walk(r.path,'tankTop').d,'D');
    assert.equal(walk(r.path.slice().reverse(),'D').d,'tankTop');
    assert.equal(stops.filter(t=>t.spiral===r).length,2);
  }
  const path=[[tank.fire.entry-1.62,0],[tank.fire.q.a+.41,0]];
  walk(path,'tankTop');walk(path.reverse(),'tankTop');
});
test('the raised plates meet D, the firing alleys and bunker doors, with a step at the engine room',()=>{
  const {fire,plant,throats}=tank,t=throats[0];
  for(const bank of plant.banks)for(const s of bank.ends)for(const shell of bank.shells){
    const p=nav.at(s>0?bank.b+.92:bank.a-.92,shell.y,'tankTop');
    assert.equal(p.z,fire.floor);
    assert.ok(shell.axis-shell.radius-p.z>0&&shell.axis-shell.radius-p.z<.15);
  }
  for(const q of throats){
    assert.equal(tank.doors.find(d=>d.ref===q.ref).base,fire.floor);
    assert.equal(nav.at(q.x,q.y,'tankTop').z,fire.floor);
  }
  const compile=dy=>stokeholdPlates({...tank,doors:tank.doors.map(d=>({...d,y:d.y+dy}))},plant.banks);
  assert.equal(compile(.2)[0].ring[0][1],plant.plates[0].ring[0][1]+.2);
  assert.throws(()=>stokeholdPlates({...tank,fire:{...fire,floor:fire.floor+.51}},plant.banks),LayoutConflict);
  assert.throws(()=>bunkerThroat(t.ref,t.a+.37,t.mark,t.floor),LayoutConflict);
});

import {bankFromPlate} from '../src/ship/steamPlant.js';
const {plant}=tank;
test('29 supported boilers and 159 furnace fronts follow the evidence, retain worker access and follow their parents',()=>{
  assert.equal(plant.shells.length,29);
  assert.equal(plant.sleeves.length,53);
  assert.equal(plant.fronts.length*3,159);
  for(const q of plant.shells)assert.ok(q.margin>.4&&q.gap<.34);
  const path=[[tank.div.K-.51,-2.781],[tank.div.K+.411,-2.781]];
  for(const t of plant.banks){
    const y=t.count===5?-t.pitch/2:0;
    path.push([t.a-.839,-2.91],[t.a-.839,y],[t.b+.866,y]);
    if(t.room<6)path.push([t.b+.89,-2.91]);
    const {p}=stops.find(q=>q.id===t.id);
    walk([[t.b+.89,y],[t.b+.89,p.y],[p.x,p.y]],'tankTop');
  }
  path.push([tank.fire.q.a,0]);
  walk(path,'tankTop');walk(path.reverse(),'tankTop');
  const shift=dx=>bankFromPlate(m,{...tank,details:tank.details.map(q=>({...q,x:q.x+dx}))},plant.vi,4);
  const moved=shift(.057);
  assert.ok(Math.abs(moved.shells[0].feet[0].x-plant.banks[3].shells[0].feet[0].x-.057)<.00001);
  assert.throws(()=>shift(1),LayoutConflict);
});
test('no open seams from the individual mouths to the three distinct top rims',()=>{
  for(const d of plant.ducts){
    const edges=new Map();
    for(const tri of [...d.faces,...d.pipe.faces])for(const [j,p] of tri.entries()){
      const [a,b]=[p,tri[(j+1)%3]].map(v=>v.map(q=>Math.round(1e6*q)).join(','));
      const key=[a,b].sort().join('/');
      const pair=edges.get(key)??[0,0];pair[a<b?0:1]++;edges.set(key,pair);
    }
    const open=[...edges.values()].filter(([a,b])=>a!==1||b!==1);
    assert.ok(open.every(([a,b])=>a+b===1));
    assert.equal(open.length,d.pipe.ring.length);
  }
});
import {Vector3,Ray,Box3} from 'three';
function hits(A,B){
const hit=(T,U)=>{
  for(let j=0;j<3;j++){
    const v=T[j],d=T[(j+1)%3].clone().sub(v),l=d.length();if(l<1e-7)continue;
    const n=U[0].clone().sub(U[1]).cross(U[2].clone().sub(U[1])).normalize();
    if(Math.abs(n.dot(d))<l*1e-7)continue;
    const p=new Ray(v,d.normalize()).intersectTriangle(...U,false,new Vector3());
    if(p&&v.distanceTo(p)>1e-6&&v.distanceTo(p)<l-1e-6)return p;
  }
};
return hit(A,B)||hit(B,A);
}
const tri=face=>{const v=face.map(t=>new Vector3(...t));return {v,b:new Box3().setFromPoints(v)};};
function obstacles(m){
const out=[];
const check=(faces,tag)=>{for(const p of faces){
 if(p.some(t=>t[0]>102&&t[0]<200&&t[2]>5&&t[2]<32)){
  for(let i=2;i<p.length;i++)out.push({...tri([p[0],p[i-1],p[i]]),tag});
 }
}}
for(const span of m.ship.spans.filter(t=>t.name==='Boilers'||t.name.startsWith('Uptake'))){check(span.walls,span.from+' walls');check(span.trunks,span.from+' trunks');}
for(const f of m.ship.floors.filter(t=>['G','F','E','D','C','B','A','boat'].includes(t.d)))check(f.faces,f.d+' deck');
return out;
}
test('all three collectors clear the standing casing and deck triangles through the funnel foot',()=>{
const obs=obstacles(m);
for(const duct of plant.ducts){
 const fails={};
 function error(k,v){fails[k]??={n:0,pt:v.toArray().map(q=>+q.toFixed(2))};fails[k].n++}
 const pieces=duct.faces.concat(duct.pipe.faces).map(tri);
 for(const [i,t] of pieces.entries()){
  for(const u of obs)if(u.b.intersectsBox(t.b)){
    const p=hits(t.v,u.v);if(p)error(u.tag,p)
  }
  for(let j=0;j<i;j++)if(pieces[j].b.intersectsBox(t.b)){
   const p=hits(t.v,pieces[j].v);if(p)error("self",p)
  }
 }
 assert.deepEqual(fails,{});
}
});

import {drive,engineRulers,titanicDrive} from '../src/ship/drive.js';
import {apertureRange} from '../src/walk/plating.js';
import {reach} from '../src/walk/reach.js';
import {furnishedPlan} from '../src/walk/atlas.js';

test('engine controls between M, L and K preserve the two independent shaft lines and 75 inch throws',()=>{
  const q=tank.drive;
  assert.equal(q.sets.length,4);
  for(const t of q.engines){
    assert.deepEqual(t.cylinders.map(p=>p.type),['LP','IP','HP','LP']);
    for(const c of t.cylinders){
      assert.ok(c.delta<.107&&Math.abs(c.profile[0]-c.x)<.08);
      assert.equal(c.stroke,75*.0254);
      assert.equal(t.shaft.at(c.x)[1],c.y);
    }
  }
  for(const plate of ['plant','br12']){
    const map=furnishedPlan(m,plate);
    for(const p of [[78,-5],[93,11],[121,-7]]){
      const q=map.world(map.pixel(p));
      assert.ok(Math.hypot(q[0]-p[0],q[1]-p[1])<1e-6);
    }
  }
  assert.deepEqual(q.withheld.map(t=>t.id),['evaporators-2']);
  for(const t of q.gear)for(const p of t.ring)assert.ok(nav.at(...p,'tankTop'));
  assert.equal(q.comparisons.length,7);
  assert.ok(q.comparisons.filter(t=>Math.hypot(...t.errors.slice(0,2))>.5).length>=4);
  const {K,L}=tank.div;
  const moved=drive(tank,{...tank.div,K:K+.2});
  const head=t=>t.engines[0].cylinders.at(-1);
  assert.ok(head(moved).x-head(q).x>.16);
  assert.equal(head(moved).bore,head(q).bore);
  assert.throws(()=>drive(tank,{...tank.div,K:L+5}),LayoutConflict);
  assert.throws(()=>engineRulers({...tank.div,K:L}),LayoutConflict);
});

test('three developed propellers clear the deadwood, keel and wing brackets',()=>{
  const q=tank.drive;
  assert.deepEqual(q.screwData.map(p=>p.surfaces.length),[3,3,3]);
  for(const t of q.screwData){
    assert.ok(t.margin>.15);
    for(const blade of t.surfaces)for(const row of blade)for(const [x,y,z] of row){
      assert.ok(Number.isFinite(x+y+z)&&z>0);
      if(t.shaft.s===0){
        const [l,h]=apertureRange(x);
        assert.ok(l<z&&h>z);
      }
    }
  }
  const a=titanicDrive;
  assert.throws(()=>drive(tank,tank.div,{...a,centrePropeller:{...a.centrePropeller,diameter:6.4}}),LayoutConflict);
});
test('the real walking graph connects aft tunnel, electric, turbine, both main engines, six stokeholds and both forward winders',()=>{
  const field=reach(nav,'tankTop',.153);
  const main=stops.filter(t=>t.d==='tankTop'&&t.p.x<=tank.div.B&&!/cargo|no2-hold/.test(t.id));
  field.flood(main.find(t=>t.id==='tank-aft-tunnel').p,'aft');
  assert.ok(main.length>=14);
  for(const t of main)assert.equal(field.label(t.p),'aft',t.id);
});

import {engineeringFlight} from '../src/walk/engineStair.js';
import {windingExit,windingPath} from '../src/walk/crewWindings.js';
import {height} from '../src/walk/structure.js';

test('crew winding trials reach every proposed landing on the approved treads',()=>{
  for(const r of tank.runs){
    const levels=['tankTop','G','F','E','D'];
    assert.equal(r.gates.length,3);
    for(const from of levels)for(const to of levels){
      if(from===to)continue;
      const path=windingPath(r,from,to);
      assert.equal(walk(path,from).d,to);
    }
    const exit=r.gates[0];
    const shifted=windingExit(r,'G',(x,y)=>height(m,'G',x,y)+.016);
    assert.ok(Math.abs(shifted.z-exit.z-.016)<.00001);
    assert.throws(()=>windingExit(r,'F',()=>-1),LayoutConflict);
  }
});

test('engineers can walk past LP and climb inside the raked casing without crossing a WT division',()=>{
  const t=m.engineStair,[f,e]=t.gates,y=(t.wall+t.edge)/2;
  const path=[[f.x,f.y-.469],[f.x,y],[t.side,y],[t.side,t.finish+.435],[e.x,t.finish+.435],[e.x,e.y-.49]];
  assert.equal(walk(path,'F').d,'E');
  assert.equal(walk(path.reverse(),'E').d,'F');
  const cut=d=>m.ship.floors.find(q=>q.d===d).holes.find(q=>q.name==='engine casing');
  const run=(l,head)=>engineeringFlight({...cut('F'),a:l},{...cut('E'),a:l},head,(d,x)=>height(m,d,x));
  const old=cut('F').a;
  const rebuilt=run(old-.06,t.head);
  assert.ok(Math.abs(rebuilt.side-t.side+.06)<.00001);
  assert.equal(rebuilt.climb.flights[0].treads.length,13);
  assert.throws(()=>run(old,{...t.head,y:t.head.y-.35}),LayoutConflict);
  assert.throws(()=>run(old,{...t.head,top:t.head.top+.6}),LayoutConflict);
});
